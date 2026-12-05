-- Allow circle owners to edit medication schedule details through the existing
-- owner-only RLS policy. Circle and pharmacy-item ownership cannot be changed.
-- Safe to run more than once.

GRANT UPDATE (
  dose_amount,
  frequency,
  days_of_week,
  interval_days,
  times,
  start_date,
  end_date,
  instructions
) ON TABLE public.medication_schedules TO authenticated;
