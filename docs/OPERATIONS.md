# Kalin operations

These are owner runbooks. Use a disposable Supabase project first and use synthetic accounts and care data. Hosted settings below distinguish the desired configuration from the last recorded audit.

## Apply or roll back a migration

1. Verify the intended project and its migration history. Export a recoverable backup before risky changes. Rehearse on a disposable project with the relevant Supabase extensions.
2. For an empty environment, start with the baseline. For an existing project, apply only missing forward migrations, in A → B → C order. The files and the historical application evidence are in [Database](DATABASE.md).
3. Open the Supabase SQL Editor. Review and run the full contents of one migration file at a time. Each forward file contains its own `BEGIN` and `COMMIT`. Stop on the first error, check the transaction outcome, and resolve the cause before continuing.
4. Confirm the intended schema, RLS policies, and grants. Run the relevant tests in the disposable environment and do the authorized smoke test before a rollout.

The manual scripts currently live in [supabase/migrations/manual/](../supabase/migrations/manual/). Earlier cleanup considered these files for archiving and kept them in the repo. If moved later, retrieve them from the recorded archive.

| Script | Purpose |
| --- | --- |
| [batch_a_validate.sql](../supabase/migrations/manual/batch_a_validate.sql) | Validates both schedule checks. Review existing data first. Circle checks are separate. |
| [batch_c_rollback.sql](../supabase/migrations/manual/batch_c_rollback.sql) | Restores Batch B AI insert access and removes consent, reservations, and provenance. Disable generation before rolling back. |
| [batch_b_rollback.sql](../supabase/migrations/manual/batch_b_rollback.sql) | Restores Batch A behavior and removes shift-name snapshots. |
| [batch_a_rollback.sql](../supabase/migrations/manual/batch_a_rollback.sql) | Restores the pre-Batch A policies, defaults, and routine bodies. |

If rolling back multiple batches, work C → B → A and coordinate the frontend version. Rollback SQL changes the schema and behavior. Recover historical data from backup when needed.

## Deploy Edge Functions

From the repo root, the owner runs the linked-project deployment workflow. Confirm the target before deploying. [Supabase deployment guide](https://supabase.com/docs/guides/functions/deploy)

```sh
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy handoff-brief
supabase functions deploy care-chat
supabase functions deploy home-digest
```

Keep gateway JWT verification enabled for all functions. Omit `--no-verify-jwt`. Append `--use-api` to the deploy commands if Docker is unavailable. Deploy Handoff with its [entry point](../supabase/functions/handoff-brief/index.ts), [handler](../supabase/functions/handoff-brief/handler.mjs), and [shared minimizer](../supabase/functions/_shared/handoff-content.mjs). Deploy Care Chat with its [entry point](../supabase/functions/care-chat/index.ts) and [handler](../supabase/functions/care-chat/handler.mjs). Care Chat uses the caller's JWT and anon key; it does not need the service-role key. [Supabase CLI reference](https://supabase.com/docs/reference/cli/supabase-functions-deploy)

The 2026-11-23 audit found both endpoints deployed with JWT verification enabled. The [Home Digest stub](../supabase/functions/home-digest/index.ts) returns HTTP 410. Verify actual gateway behavior as part of an authorized smoke test.

## Edge settings and later AI rollout

- Set `ALLOWED_ORIGINS` to the exact origins of the intended site. Match scheme, host, and port, with no trailing slash or wildcard. Keep dev origins separate from production.
- Care Chat can use `CARE_CHAT_ALLOWED_ORIGINS` as a separate exact-origin list; when set, it overrides `ALLOWED_ORIGINS` for Care Chat only. Use this for local synthetic testing without replacing Handoff's shared allowlist.
- The intended disabled configuration leaves `GEMINI_API_KEY`, `HANDOFF_BRIEF_ENABLED`, and `CARE_CHAT_ENABLED` unset. The archived audit could not confirm the hosted secret inventory or actual CORS allowlist.
- `GEMINI_MODEL` is required when enabling generation. Care Chat also needs a random `CARE_CHAT_ACTION_SECRET` of at least 32 characters to sign short-lived write confirmations. Both functions use the Edge runtime's `SUPABASE_URL` and `SUPABASE_ANON_KEY`; Handoff additionally uses `SUPABASE_SERVICE_ROLE_KEY` for verified draft writes. Keep all secrets in the function runtime.

1. Review the paid Gemini terms, billing, data handling, and retention before configuring a paid key. Agree on consent and what data may be sent. Use only synthetic notes during rollout testing. [Gemini API terms](https://ai.google.dev/gemini-api/terms)
2. Apply [the Care Chat migration](../supabase/migrations/20261130100000_care_chat.sql), then [the owner-edit grant migration](../supabase/migrations/20261203090000_care_chat_owner_edits.sql), to a disposable project first. Configure the Gemini key/model, action-signing secret, and exact allowlist. Deploy both functions with JWT verification; enable `HANDOFF_BRIEF_ENABLED` and `CARE_CHAT_ENABLED` only for an authorized synthetic test.
3. In a synthetic circle, the owner selects **Enable AI features** in Circle settings. Verify the consent text, test off-topic and medical-advice refusal, record a synthetic note and dose with confirmation/cancellation, query last-dose history, and test owner-only shift, Pharmacy item, and schedule changes. Also test outsider/member access, rate limits, and expired/tampered confirmations.
4. If the test or review fails, disable both deployment flags and turn off circle consent. Opting out stops new requests; it cannot recall a request already sent.

## Auth and backups

- In the Auth dashboard, verify email confirmation is on and check the minimum password length against the app's eight-character signup and reset minimum. The live password and confirmation settings were not verified. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)
- Set the production Site URL and exact allowed redirect URLs for the deployed Auth flow, including password recovery. Exclude localhost and wildcard URLs from production. Configure local redirects only in a test project. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- Leaked-password protection is a paid-plan feature. The 2026-11-23 advisor reported it off. Verify the plan and setting before rollout. [Supabase password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
- Free projects do not have automatic daily backups. Before risky changes, have the owner export a backup to protected storage outside Git and verify a restore in a disposable environment. Dumps may contain sensitive data. [Supabase backups](https://supabase.com/docs/guides/platform/backups)

## Owner smoke test

- [ ] Use separate owner, member, and outsider accounts. Confirm join approval creates membership and personal session behavior works on sign-out and sign-in.
- [ ] Before a Manila slot starts, claim and release it. At or after start, check the UI and server denial of a stale claim or release. Repeat with a device in another time zone.
- [ ] Have two eligible people claim one open shift at the same time. Exactly one should win.
- [ ] Mark a synthetic dose, check duplicate handling and stock history, then undo. Check the member's 15-minute limit and the owner's authorized Undo.
- [ ] Leave as the member. Check that eligible unfinished assignments become open, completed shift names remain, and the former member loses access while care history stays in the circle. Check that an owner cannot leave.
- [ ] With circle consent off, verify chat input and AI generation controls are disabled while saved summaries remain readable. With consent on, verify Care Chat only uses the supported actions and requires confirmation for note/dose writes. If deployment is off, verify safe errors and no writes.
- [ ] Verify the notification feed, Home time rollover, and an error-free browser console for the tested flows.

## Before onboarding real families

- [ ] Complete a three-account RLS matrix in an authorized environment. Verify owner-only mutations, member reads and permitted writes, outsider denial, and loss of access after departure across circles, membership, join requests, shifts, notes, tasks, pharmacy, doses, and saved drafts. Check profile visibility and own-only legacy digests separately.
- [ ] Decide retention and account-erasure rules, resolve the open items in [Database](DATABASE.md), and confirm backup ownership and recovery.
- [ ] Confirm Gemini billing and provider terms and obtain care-data consent before considering real-note AI use. Review minimization limits with the owner. Make no compliance claims.
