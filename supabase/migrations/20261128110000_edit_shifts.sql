-- Circle owners can edit a shift's date and times from the calendar.
-- Run AFTER 20261128090000_shift_custom_times.sql (which also makes the overlap check apply to edits).
-- Safe to run more than once.

DROP POLICY IF EXISTS "Owners can edit shifts" ON public.shifts;
CREATE POLICY "Owners can edit shifts" ON public.shifts
  AS PERMISSIVE FOR UPDATE TO authenticated
  USING (public.is_circle_owner(circle_id))
  WITH CHECK (public.is_circle_owner(circle_id));

-- Only the date and times can be edited. Volunteering and releasing still go through
-- claim_shift / release_shift, so assigned_to can't be changed directly.
GRANT UPDATE (shift_date, starts_at, ends_at) ON TABLE public.shifts TO authenticated;

-- Same cutoff as volunteering: a shift that has started can't be changed, and a shift can't be moved to a past date.
CREATE OR REPLACE FUNCTION private.shift_edit_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER
SET search_path TO ''
AS $function$
BEGIN
  IF public.manila_now() >= OLD.shift_date + OLD.starts_at THEN
    RAISE EXCEPTION 'shift_started';
  END IF;
  IF NEW.shift_date < public.manila_today() THEN
    RAISE EXCEPTION 'shift_in_past';
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.shift_edit_guard() FROM PUBLIC, anon, authenticated, service_role;

DROP TRIGGER IF EXISTS shift_edit_guard ON public.shifts;
CREATE TRIGGER shift_edit_guard
  BEFORE UPDATE OF shift_date, starts_at, ends_at ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION private.shift_edit_guard();
