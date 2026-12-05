-- Run with a database administrator connection. All fixtures are rolled back.
BEGIN;

DO $test$
DECLARE
  owner_id uuid := gen_random_uuid();
  applicant_id uuid := gen_random_uuid();
  target_circle_id uuid := gen_random_uuid();
  request_id uuid;
  code text;
  result jsonb;
  request_row public.circle_join_requests%rowtype;
BEGIN
  INSERT INTO auth.users (id, email, raw_user_meta_data)
  VALUES (owner_id, owner_id || '@example.invalid', '{"full_name":"Retry test owner"}'),
         (applicant_id, applicant_id || '@example.invalid', '{"full_name":"Retry test applicant"}');

  PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
  INSERT INTO public.circles (id, name, created_by)
  VALUES (target_circle_id, 'Join request retry regression', owner_id)
  RETURNING invite_code INTO code;

  PERFORM set_config('request.jwt.claim.sub', applicant_id::text, true);
  result := public.request_to_join(code);
  IF result ->> 'status' IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'Initial request must be pending: %', result;
  END IF;
  SELECT id INTO STRICT request_id FROM public.circle_join_requests
  WHERE circle_join_requests.circle_id = target_circle_id AND user_id = applicant_id;

  PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
  PERFORM public.respond_to_join_request(request_id, false);
  -- Use an old timestamp to verify the reopened request gets a fresh date.
  UPDATE public.circle_join_requests SET created_at = now() - interval '1 day'
  WHERE id = request_id;

  PERFORM set_config('request.jwt.claim.sub', applicant_id::text, true);
  result := public.request_to_join(lower(substr(code, 1, 4) || '-' || substr(code, 5)));
  IF result ->> 'status' IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'Declined applicant must be able to request again: %', result;
  END IF;
  SELECT * INTO STRICT request_row FROM public.circle_join_requests WHERE id = request_id;
  IF request_row.status <> 'pending' OR request_row.decided_at IS NOT NULL
     OR request_row.created_at <> now() THEN
    RAISE EXCEPTION 'Retry must reset decision and request timestamp';
  END IF;
  IF EXISTS (SELECT 1 FROM public.circle_members m
             WHERE m.circle_id = target_circle_id AND m.user_id = applicant_id) THEN
    RAISE EXCEPTION 'Retry must still require owner approval';
  END IF;

  result := public.request_to_join(code);
  IF result ->> 'status' IS DISTINCT FROM 'pending'
     OR (SELECT count(*) FROM public.circle_join_requests r
         WHERE r.circle_id = target_circle_id AND r.user_id = applicant_id) <> 1 THEN
    RAISE EXCEPTION 'Repeated pending submissions must not create duplicates';
  END IF;
  BEGIN
    PERFORM public.respond_to_join_request(request_id, true);
    RAISE EXCEPTION 'Applicant must not approve their own request';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'This request is no longer pending or you cannot review it.' THEN RAISE; END IF;
  END;

  -- Another rejection can be followed by another retry, including the legacy RPC.
  PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
  PERFORM public.respond_to_join_request(request_id, false);
  PERFORM set_config('request.jwt.claim.sub', applicant_id::text, true);
  PERFORM public.request_to_join_circle(code);
  SELECT * INTO STRICT request_row FROM public.circle_join_requests WHERE id = request_id;
  IF request_row.status <> 'pending' OR request_row.decided_at IS NOT NULL THEN
    RAISE EXCEPTION 'Legacy RPC must also reopen declined requests';
  END IF;

  PERFORM set_config('request.jwt.claim.sub', owner_id::text, true);
  PERFORM public.respond_to_join_request(request_id, true);
  PERFORM set_config('request.jwt.claim.sub', applicant_id::text, true);
  result := public.request_to_join(code);
  IF result ->> 'status' IS DISTINCT FROM 'member' THEN
    RAISE EXCEPTION 'Approved applicant must become a member: %', result;
  END IF;

  result := public.request_to_join('INVALID-CODE');
  IF result ->> 'status' IS DISTINCT FROM 'invalid' THEN
    RAISE EXCEPTION 'Invalid code must stay invalid';
  END IF;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  BEGIN
    PERFORM public.request_to_join(code);
    RAISE EXCEPTION 'Signed-out requests must fail';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Not signed in' THEN RAISE; END IF;
  END;
END;
$test$;

ROLLBACK;
