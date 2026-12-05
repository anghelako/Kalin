
revoke all privileges on table public.ai_log, public.care_notes, public.circle_join_requests,
 public.circle_members, public.circles, public.medication_doses, public.medication_schedules,
 public.pharmacy_items, public.profiles, public.shifts, public.stock_movements
 from public, anon, authenticated;
grant select on table public.ai_log, public.care_notes, public.circle_join_requests,
 public.circle_members, public.circles, public.medication_doses, public.medication_schedules,
 public.pharmacy_items, public.profiles, public.shifts, public.stock_movements to authenticated;
grant insert (name, description), update (name, description, is_active), delete on public.circles to authenticated;
grant delete on public.circle_members to authenticated;
grant insert (circle_id, body), delete on public.care_notes to authenticated;
grant insert (circle_id, kind, body, created_by) on public.ai_log to authenticated;
grant insert (circle_id, shift_date, slot), delete on public.shifts to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant update (name, strength, form, unit, low_stock_threshold, expires_on, notes, is_active)
 on public.pharmacy_items to authenticated;
grant insert (circle_id, item_id, dose_amount, frequency, days_of_week, interval_days, times,
 start_date, end_date, instructions), update (is_active) on public.medication_schedules to authenticated;

create or replace function public.create_circle(p_name text, p_description text)
returns table(id uuid, name text, description text, created_by uuid, created_at timestamptz, color text, invite_code text)
language plpgsql security definer set search_path = ''
as $fn$
declare
  v_user uuid := auth.uid();
  v_circle uuid;
begin
  if v_user is null then raise exception 'Sign in before creating a circle.'; end if;
  if p_name is null or char_length(trim(p_name)) not between 1 and 60 then
    raise exception 'Circle name must be between 1 and 60 characters.';
  end if;
  if char_length(coalesce(p_description, '')) > 120 then
    raise exception 'Circle description must be 120 characters or fewer.';
  end if;
  insert into public.circles as c (name, description, created_by)
  values (trim(p_name), nullif(trim(p_description), ''), v_user)
  returning c.id into v_circle;

  return query select c.id, c.name, c.description, c.created_by, c.created_at, m.color, c.invite_code
  from public.circles c join public.circle_members m on m.circle_id = c.id and m.user_id = v_user
  where c.id = v_circle;
end;
$fn$;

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
    if existing.status in ('pending', 'denied') then
      return jsonb_build_object('status', existing.status, 'circle_name', c.name);
    end if;

    -- Approved earlier but no longer a member: ask again
    update public.circle_join_requests
    set status = 'pending', decided_at = null, circle_name = c.name
    where id = existing.id;

    return jsonb_build_object('status', 'pending', 'circle_name', c.name);
  end if;

  display_name := coalesce(
    nullif(trim(meta ->> 'full_name'), ''),
    nullif(split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), ''),
    'Someone'
  );

  insert into public.circle_join_requests (circle_id, user_id, circle_name, requester_name, requester_email)
  values (c.id, uid, c.name, display_name, auth.jwt() ->> 'email')
  on conflict (circle_id, user_id) do nothing;

  select r.status into existing from public.circle_join_requests r
  where r.circle_id = c.id and r.user_id = uid;
  return jsonb_build_object('status', coalesce(existing.status, 'pending'), 'circle_name', c.name);
end;
$function$;

create or replace function public.respond_to_join_request(p_request uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = ''
as $fn$
declare
  r public.circle_join_requests%rowtype;
begin
  if p_approve is null then raise exception 'Choose whether to approve the request.'; end if;
  select q.* into r from public.circle_join_requests q
  where q.id = p_request and q.status = 'pending'
  and exists (select 1 from public.circles c where c.id = q.circle_id and c.created_by = auth.uid())
  for update of q;
  if not found then raise exception 'This request is no longer pending or you cannot review it.'; end if;

  if p_approve then
    insert into public.circle_members (circle_id, user_id, role)
    values (r.circle_id, r.user_id, 'member')
    on conflict (circle_id, user_id) do nothing;
  end if;

  update public.circle_join_requests
  set status = case when p_approve then 'approved' else 'denied' end, decided_at = now()
  where id = r.id;
end;
$fn$;

create or replace function public.request_to_join_circle(p_invite_code text)
returns table(circle_name text) language plpgsql security invoker set search_path = ''
as $fn$
declare
  outcome jsonb := public.request_to_join(p_invite_code);
begin
  case outcome ->> 'status'
    when 'pending' then return query select outcome ->> 'circle_name';
    when 'member' then raise exception 'You are already a member of this circle.';
    when 'denied' then raise exception 'Your previous request was declined.';
    else raise exception 'Invalid or inactive invite code.';
  end case;
end;
$fn$;

create or replace function public.review_circle_join_request(p_request_id uuid, p_approve boolean)
returns void language sql security invoker set search_path = ''
as $fn$ select public.respond_to_join_request(p_request_id, p_approve) $fn$;

revoke execute on function public.add_circle_owner(), public.add_circle_owner_membership(),
 public.enforce_home_digest_cooldown() from public, anon, authenticated;
revoke execute on function public.create_circle(text,text), public.request_to_join_circle(text),
 public.review_circle_join_request(uuid,boolean), public.is_circle_member(uuid),
 public.is_circle_owner(uuid), public.owns_circle(uuid), public.shares_circle_with(uuid) from public, anon;
grant execute on function public.create_circle(text,text), public.request_to_join_circle(text),
 public.review_circle_join_request(uuid,boolean), public.is_circle_member(uuid),
 public.is_circle_owner(uuid), public.owns_circle(uuid), public.shares_circle_with(uuid) to authenticated;
;
