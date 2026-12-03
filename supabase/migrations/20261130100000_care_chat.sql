BEGIN;

CREATE TABLE private.care_chat_reservations (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  circle_id uuid REFERENCES public.circles(id) ON DELETE SET NULL,
  reserved_at timestamp with time zone NOT NULL
);
ALTER TABLE private.care_chat_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.care_chat_reservations FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON SEQUENCE private.care_chat_reservations_id_seq FROM PUBLIC, anon, authenticated, service_role;
CREATE INDEX care_chat_reservations_user_at
  ON private.care_chat_reservations (user_id, reserved_at);
CREATE INDEX care_chat_reservations_circle_at
  ON private.care_chat_reservations (circle_id, reserved_at);

CREATE OR REPLACE FUNCTION public.reserve_care_chat(p_circle_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  caller uuid := auth.uid();
  circle_enabled boolean;
  reserved_time timestamp with time zone;
  day_start timestamp with time zone;
BEGIN
  IF caller IS NULL THEN RETURN 'unauthorized'; END IF;
  IF p_circle_id IS NULL OR NOT public.is_circle_member(p_circle_id) THEN
    RETURN 'not_a_member';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(114513, pg_catalog.hashtext(caller::text));
  PERFORM pg_catalog.pg_advisory_xact_lock(114514, pg_catalog.hashtext(p_circle_id::text));

  SELECT c.ai_enabled AND c.is_active INTO circle_enabled
  FROM public.circles c WHERE c.id = p_circle_id FOR SHARE OF c;
  IF NOT FOUND THEN RETURN 'not_a_member'; END IF;

  PERFORM 1 FROM public.circle_members m
  WHERE m.circle_id = p_circle_id AND m.user_id = caller FOR KEY SHARE OF m;
  IF NOT FOUND THEN RETURN 'not_a_member'; END IF;
  IF NOT circle_enabled THEN RETURN 'ai_disabled'; END IF;

  reserved_time := pg_catalog.clock_timestamp();
  day_start := pg_catalog.date_trunc('day', reserved_time, 'Asia/Manila');

  IF (SELECT count(*) FROM private.care_chat_reservations r
      WHERE r.user_id = caller AND r.reserved_at >= day_start) >= 50 THEN
    RETURN 'daily_limit';
  END IF;
  IF EXISTS (
    SELECT 1 FROM private.care_chat_reservations r
    WHERE r.user_id = caller AND r.circle_id = p_circle_id
      AND r.reserved_at > reserved_time - interval '2 seconds'
  ) THEN
    RETURN 'cooldown';
  END IF;

  DELETE FROM private.care_chat_reservations r
  WHERE r.user_id = caller AND r.reserved_at < least(day_start, reserved_time - interval '2 seconds');
  INSERT INTO private.care_chat_reservations (user_id, circle_id, reserved_at)
  VALUES (caller, p_circle_id, reserved_time);
  RETURN 'ok';
END;
$function$;

REVOKE ALL ON FUNCTION public.reserve_care_chat(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reserve_care_chat(uuid) TO authenticated;

COMMIT;
