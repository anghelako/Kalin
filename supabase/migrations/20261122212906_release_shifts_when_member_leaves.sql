-- Run after the circles and shifts setup. Membership deletion uses the existing RLS policy.
create schema if not exists private;

create or replace function private.release_departing_member_shifts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Circle deletion already cascades to its shifts.
  if exists (select 1 from public.circles where id = old.circle_id) then
    update public.shifts
    set assigned_to = null
    where circle_id = old.circle_id
      and assigned_to = old.user_id;
  end if;
  return null;
end;
$$;

revoke execute on function private.release_departing_member_shifts() from public, anon, authenticated;

create or replace trigger release_departing_member_shifts
after delete on public.circle_members
for each row
when (old.role = 'member')
execute function private.release_departing_member_shifts();

create or replace function public.claim_shift(shift_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  claimant uuid := auth.uid();
begin
  -- Lock the membership before the shift so claiming and leaving serialize.
  perform 1
  from public.circle_members m
  join public.shifts s on s.circle_id = m.circle_id
  where s.id = shift_id
    and m.user_id = claimant
  for key share of m;

  if not found then
    raise exception 'This shift is no longer available.';
  end if;

  update public.shifts s
  set assigned_to = claimant
  where s.id = shift_id
    and s.assigned_to is null;

  if not found then
    raise exception 'This shift is no longer available.';
  end if;
end;
$$;
;
