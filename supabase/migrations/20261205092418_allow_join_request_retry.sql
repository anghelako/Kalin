-- Allow declined applicants to submit another request; owner approval is still required.
-- Existing pending requests remain idempotent. Preserve the row lock and caller checks.

CREATE OR REPLACE FUNCTION public.request_to_join(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  uid uuid := auth.uid();
  c record;
  existing record;
  meta jsonb := coalesce(auth.jwt() -> 'user_metadata', '{}'::jsonb);
  display_name text;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;

  select id, name into c
  from public.circles
  where is_active
    and invite_code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));

  if not found then
    return jsonb_build_object('status', 'invalid');
  end if;

  if exists (
    select 1 from public.circle_members
    where circle_id = c.id and user_id = uid
  ) then
    return jsonb_build_object('status', 'member', 'circle_name', c.name);
  end if;

  select * into existing
  from public.circle_join_requests
  where circle_id = c.id and user_id = uid
  for update;

  if found then
    if existing.status = 'pending' then
      return jsonb_build_object('status', existing.status, 'circle_name', c.name);
    end if;

    -- Declined, or approved earlier but no longer a member: ask again
    update public.circle_join_requests
    set status = 'pending', decided_at = null, circle_name = c.name, created_at = now()
    where id = existing.id;

    return jsonb_build_object('status', 'pending', 'circle_name', c.name);
  end if;

  display_name := coalesce(
    nullif(trim(meta ->> 'full_name'), ''),
    'Member'
  );

  insert into public.circle_join_requests (circle_id, user_id, circle_name, requester_name, requester_email)
  values (c.id, uid, c.name, display_name, auth.jwt() ->> 'email')
  on conflict (circle_id, user_id) do nothing;

  select r.status into existing from public.circle_join_requests r
  where r.circle_id = c.id and r.user_id = uid;
  return jsonb_build_object('status', coalesce(existing.status, 'pending'), 'circle_name', c.name);
end;
$function$;

REVOKE ALL ON FUNCTION public.request_to_join(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_to_join(text) TO authenticated, service_role;

;
