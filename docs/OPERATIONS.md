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
| [batch_c_rollback.sql](../supabase/migrations/manual/batch_c_rollback.sql) | Reverses the Batch C migration. Review dependent services before rolling back. |
| [batch_b_rollback.sql](../supabase/migrations/manual/batch_b_rollback.sql) | Restores Batch A behavior and removes shift-name snapshots. |
| [batch_a_rollback.sql](../supabase/migrations/manual/batch_a_rollback.sql) | Restores the pre-Batch A policies, defaults, and routine bodies. |

If rolling back multiple batches, work C → B → A and coordinate the frontend version. Rollback SQL changes the schema and behavior. Recover historical data from backup when needed.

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
- [ ] Add a synthetic note. Verify the Notes card lists the five newest notes with Manila dates and author first names or a Member fallback.
- [ ] Verify the notification feed, Home time rollover, and an error-free browser console for the tested flows.

## Before onboarding real families

- [ ] Complete a three-account RLS matrix in an authorized environment. Verify owner-only mutations, member reads and permitted writes, outsider denial, and loss of access after departure across circles, membership, join requests, shifts, notes, tasks, pharmacy, and doses. Check profile visibility separately.
- [ ] Decide retention and account-erasure rules, resolve the open items in [Database](DATABASE.md), and confirm backup ownership and recovery.
