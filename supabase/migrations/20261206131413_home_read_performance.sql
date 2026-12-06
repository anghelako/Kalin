-- Home reads: preserve access rules and avoid repeated auth.uid() calls per row.
-- Tables are currently small; bound lock waits rather than queueing behind live writes.
SET lock_timeout = '3s';
SET statement_timeout = '30s';

CREATE INDEX IF NOT EXISTS circle_tasks_circle_due_idx
  ON public.circle_tasks (circle_id, due_date, id);
CREATE INDEX IF NOT EXISTS circle_tasks_circle_created_idx
  ON public.circle_tasks (circle_id, created_at DESC, id);
CREATE INDEX IF NOT EXISTS circle_join_requests_pending_user_idx
  ON public.circle_join_requests (user_id, created_at, id)
  WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS circle_join_requests_pending_circle_idx
  ON public.circle_join_requests (circle_id, created_at, id)
  WHERE status = 'pending';

ALTER POLICY "members read circles" ON public.circles
  USING (created_by = (SELECT auth.uid()) OR public.is_circle_member(id));
ALTER POLICY "Read own and circle-mates profiles" ON public.profiles
  USING (id = (SELECT auth.uid()) OR public.shares_circle_with(id));
ALTER POLICY "Requester or circle owner can view requests" ON public.circle_join_requests
  USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.circles c
      WHERE c.id = circle_join_requests.circle_id
        AND c.created_by = (SELECT auth.uid())
    )
  );
