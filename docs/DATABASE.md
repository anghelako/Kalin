# Database reference

The [baseline](../supabase/migrations/0000_baseline.sql) is a schema-only capture of the pre-batch hosted project. Apply it only when bootstrapping a fresh compatible Supabase environment. Forward order is [Batch A](../supabase/migrations/20261123090000_batch_a_hardening.sql), [Batch B](../supabase/migrations/20261123100000_batch_b_behavior.sql), [Batch C](../supabase/migrations/20261123110000_batch_c_ai_privacy.sql), [Care Chat](../supabase/migrations/20261130100000_care_chat.sql), then [Care Chat owner edits](../supabase/migrations/20261203090000_care_chat_owner_edits.sql). The archived 2026-11-23 catalog check found A–C in place on the hosted project; neither Care Chat migration has been run there. See [Operations](OPERATIONS.md) before running a migration.

## Tables and effective browser access

RLS is enabled on all listed tables. “Member” includes the owner and means a current circle member. This table summarizes authenticated client permissions after table and column grants. Privileged database routines and the Edge writer have separate access. Anonymous clients have no app-table access.

| Table | Key columns | Read | Write |
| --- | --- | --- | --- |
| `profiles` | `id` (Auth user ID), `full_name` | Self and shared-circle members | Auth signup trigger inserts. Users can update their own name. |
| `circles` | `id`, `name`, `description`, `created_by`, `is_active`, `invite_code`, `ai_enabled` | Creator and members. The grant includes the invite code. | Signed-in user can create. Creator can update permitted fields and delete. Only the consent RPC changes `ai_enabled`. |
| `circle_members` | `circle_id`, `user_id`, `role`, `color`, `joined_at` | Members | Circle creation or owner-approved join adds a membership. A non-owner can delete their own membership. |
| `circle_join_requests` | `id`, `circle_id`, `user_id`, requester and circle snapshots, `status`, `decided_at` | Requester or circle creator | Join and review RPCs only for browser clients. |
| `shifts` | `id`, `circle_id`, `shift_date`, `slot`, `assigned_to`, `assigned_name` | Members | Owner creates open shifts or deletes shifts. Claim/release RPCs and the departure trigger manage assignment. |
| `care_notes` | `id`, `circle_id`, `author_id`, `body`, `created_at` | Members | Member adds as self. Author can delete their own note while still a member. |
| `circle_tasks` | `id`, `circle_id`, `title`, `due_date`, `is_done`, `created_by` | Members | Members add and update allowed columns. A current member who created the task or owns the circle can delete it. |
| `pharmacy_items` | `id`, `circle_id`, `name`, `stock`, `low_stock_threshold`, `expires_on`, `is_active` | Members | Owner creates through RPC and updates metadata directly. Stock changes use controlled functions. |
| `medication_schedules` | `id`, `circle_id`, `item_id`, `dose_amount`, `frequency`, `days_of_week`, `interval_days`, `times`, `start_date`, `end_date`, `instructions`, `is_active` | Members | Owner adds against an active item in the same circle and can update `is_active`. The owner-edit migration also grants updates to dose, frequency, days, interval, times, dates, and instructions. |
| `medication_doses` | `id`, `circle_id`, `schedule_id`, `item_id`, `slot_date`, `slot_time`, `status`, actor and stock snapshots | Members | Mark and Undo RPCs. |
| `stock_movements` | `id`, `circle_id`, `item_id`, `change`, `balance_after`, `reason`, `dose_id`, actor snapshot | Members | Inventory and dose functions write the ledger. |
| `ai_log` | `id`, `circle_id`, `kind`, `body`, `created_by`, `created_at`, `verified_generation` | Members, including when generation is off | Only the Edge Function writes new app drafts, using a separate server-side writer. Historical rows default to unverified. |
| `home_digests` | `id`, `user_id`, `body`, `created_at` | User reads own legacy rows | User may insert their own row, subject to the cooldown trigger. Current Home does not use this table. |
| `private.ai_generation_reservations` | `id`, `user_id`, `circle_id`, `reserved_at` | No direct client access | Reservation RPC only for browser clients. RLS has no policies and direct grants are revoked. |
| `private.care_chat_reservations` | `id`, `user_id`, `circle_id`, `reserved_at` | No direct client access | `reserve_care_chat` only. RLS has no policies and direct grants are revoked. |

## Public routines

For the rows marked **signed-in**, the migrations grant `EXECUTE` to `authenticated` and `service_role`. The routine's caller checks still apply. AI RPCs grant only `authenticated`. The service-only helpers are listed separately. Every new function must revoke `EXECUTE` from `PUBLIC` in the same migration and grant only to its intended roles. Use explicit schema qualification and a fixed search path for privileged code.

| Routine | Intended caller and purpose | Stable messages or results |
| --- | --- | --- |
| `create_circle` | Signed-in. Creates a circle and returns owner membership details. The current UI also uses the direct insert grant. | `Sign in before creating a circle.`, `Circle name must be between 1 and 60 characters.`, `Circle description must be 120 characters or fewer.` |
| `generate_invite_code` | Signed-in/default expression. Generates an eight-character uppercase hex code. | Text code. |
| `request_to_join` | Signed-in. Normalizes a code and creates or reads a join request. | `invalid`, `member`, `pending`, `denied` statuses, or `Not signed in` exception. |
| `request_to_join_circle` | Signed-in. Compatibility wrapper returning the circle name for a pending request. | `You are already a member of this circle.`, `Your previous request was declined.`, `Invalid or inactive invite code.` |
| `respond_to_join_request`, `review_circle_join_request` | Signed-in circle creator. Approves or denies a pending request. The second name is a compatibility wrapper. | `Choose whether to approve the request.`, `This request is no longer pending or you cannot review it.` |
| `claim_shift`, `release_shift` | Signed-in member. Claim an open slot or release one's own assignment before start. | `not_a_member`, `shift_taken`, `shift_started`. |
| `create_pharmacy_item` | Signed-in owner. Adds medicine and records opening stock if positive. | `Only the circle owner can add medicines`, `That medicine is already in the pharmacy`, `invalid_stock_amount`, `invalid_stock_threshold`. |
| `adjust_pharmacy_stock` | Signed-in owner. Adds, removes, or corrects stock and writes the movement. | `Medicine not found`, `Only the circle owner can change stock`, `invalid_stock_amount`, `stock_limit_exceeded`, `You can’t remove more than the current stock (%)` (substitutes stock), `Add a short note explaining the correction`, `Unknown stock change`. |
| `mark_dose_taken` | Signed-in member. Records scheduled or as-needed dose with stock and ledger updates. | `Schedule not found`, `not_a_member`, `schedule_inactive`, `item_inactive`, `As-needed doses don’t have a time slot`, `invalid_dose_slot`, `dose_slot_in_future`. Duplicate scheduled success returns `already_taken`. |
| `undo_dose` | Signed-in owner or the current member who recorded it. The member has 15 minutes. Restores recorded stock removed and logs the reversal. | `Dose not found`, `not_a_member`, `This dose was already undone`, `You can only undo doses you recorded`, `The 15-minute undo window has passed. Ask the circle owner to undo it`. |
| `set_circle_ai_enabled` | Authenticated creator. Changes consent. | `ok`, `unauthorized`, `invalid_request`, `not_owner`. |
| `reserve_ai_generation` | Authenticated current member. Reserves one generation for an active, opted-in circle before the provider call. | `ok`, `unauthorized`, `not_a_member`, `ai_disabled`, `cooldown`, `daily_limit`. |
| `reserve_care_chat` | Authenticated current member. Reserves a Care Chat request for an active, opted-in circle. Limits each member to 50 requests per Manila day and enforces a two-second per-circle cooldown. | `ok`, `unauthorized`, `not_a_member`, `ai_disabled`, `cooldown`, `daily_limit`. |
| `manila_today`, `manila_now` | Signed-in. Return current Manila date and wall time, respectively. | Date and timestamp without time zone. |
| `is_circle_member`, `shares_circle_with` | Signed-in policy helpers for membership and shared-circle checks. | Boolean. |
| `is_circle_owner`, `owns_circle`, `pharmacy_is_owner` | Signed-in policy helpers for owner checks. First two check creator. Pharmacy checks the owner membership. | Boolean. |
| `add_circle_owner`, `add_circle_owner_membership`, `assign_member_color`, `handle_new_user`, `enforce_home_digest_cooldown` | Trigger helpers with service-only grants. Owner-row creation (including a legacy helper), membership coloring, profile creation, and legacy digest cooldown. | The digest trigger can raise `Home brief cooldown` with SQLSTATE `P0429`. |
| `next_circle_color`, `pharmacy_actor_name` | Service-only helpers. Choose a member color and derive the stock or dose actor label. | Palette color or actor label with `Member` fallback. |

### Batch B error contract

These PostgreSQL exception messages use SQLSTATE `P0001`. Match known values exactly and show a safe fallback for other failures.

| Message | Emitted by | Suggested customer-facing copy or handling |
|---|---|---|
| `shift_started` | Claim or release at or after the slot start. | This shift has already started. |
| `not_a_member` | Claim or release without a current membership for the shift, or mark/undo without a current membership for the dose’s circle. | You’re no longer a member of this circle. Refresh the circle or return to Home. |
| `shift_taken` | Claim when the shift is assigned, release when the caller no longer holds it, or the shift disappears after membership was checked. | This shift is no longer available to change. |
| `shift_in_past` | Inserting a shift dated before Manila today. | Pick today or a later date. |
| `schedule_inactive` | Marking a dose on a stopped schedule. | This medication schedule has been stopped. |
| `item_inactive` | Marking a dose when the medicine is inactive or the schedule’s item is unavailable in that circle. | This medicine is inactive or unavailable. |
| `invalid_dose_slot` | Marking a scheduled dose with missing, unsupported, or unconfigured date/time fields. | This time is no longer part of the schedule. |
| `dose_slot_in_future` | Marking a scheduled dose after the current Manila calendar day. | You can’t record a dose for a future date. |
| `invalid_stock_amount` | Opening stock or an adjustment amount fails its scale, range, or positivity rule. | Enter a valid stock amount with up to two decimal places. |
| `invalid_stock_threshold` | The opening low-stock threshold fails the scale or range rule. | Enter a valid threshold with up to two decimal places. |
| `stock_limit_exceeded` | An adjustment would exceed the supported stock range, or the stored balance is outside that range. | This change is outside the supported stock range. |
| `circle_creator_immutable` | Updating a circle’s creator. | Circle ownership cannot be transferred. |
| `circle_owner_immutable` | Updating an existing owner membership. | The owner membership cannot be changed. |
| `circle_owner_must_be_creator` | Assigning owner to a non-creator. | Only the creator can own this circle. |
| `circle_creator_must_be_owner` | Assigning a member role to the creator. | The creator must remain the owner. |
| `circle_owner_cannot_leave` | Removing an owner while the circle exists, including a membership truncate. The app’s RLS continues to hide the owner row from self-service leave. | Owners must delete the circle to remove their ownership. |
| `circle_owner_invariant_violation` | The migration finds an existing circle with a missing or mismatched owner. | Operator review is required before retrying the migration. |

### Batch C Edge error contract

The Handoff handler returns JSON with a fixed code and safe message. The browser supplies its own display copy for known codes, including “AI drafts aren't available yet.” for `ai_disabled`. Edge errors are distinct from RPC text results.

| Code | HTTP | Edge message |
| --- | ---: | --- |
| `origin_denied` | 403 | This site is not allowed to use AI. |
| `method_not_allowed` | 405 | Use POST to request an AI draft. |
| `unauthorized` | 401 | Please sign in again. |
| `invalid_request` | 400 | Close this preview and try again. |
| `body_too_large` | 413 | The preview is too large to send. |
| `ai_disabled` | 403 | AI is disabled for this circle or this deployment. |
| `not_a_member` | 403 | You no longer have access to this circle. |
| `no_notes` | 404 | Add a care note before requesting a draft. |
| `preview_unavailable` | 503 | Couldn’t load the preview. Try again later. |
| `preview_changed` | 409 | The notes changed. Open a new preview before sending. |
| `cooldown` | 429 | Wait a minute before requesting another draft for this circle. |
| `daily_limit` | 429 | You’ve reached today’s limit of 10 AI drafts. |
| `provider_busy` | 429 | The AI service is busy. Try again later. |
| `provider_unavailable` | 503 | The AI service is unavailable. Try again later. |
| `timeout` | 504 | The AI service took too long. Try again later. |
| `unsafe_output` | 502 | The draft could not be shown safely. Review the care notes instead. |
| `save_failed` | 500 | Couldn’t save the draft. Try again later. |
| `service_unavailable` | 503 | AI is unavailable for this deployment. |

Care Chat also returns only fixed error codes/messages. The UI never displays provider or database errors verbatim.

| Code | HTTP | Customer-facing handling |
| --- | ---: | --- |
| `origin_denied` | 403 | This site is not allowed to use Care Chat. |
| `unauthorized` | 401 | Please sign in again. |
| `invalid_request` | 400 | Enter a short message and try again. |
| `body_too_large` | 413 | That message is too long. |
| `ai_disabled` | 403 | AI is disabled for this circle or deployment. |
| `not_a_member` | 403 | The caller no longer has circle access. |
| `cooldown` | 429 | Wait briefly before sending another message. |
| `daily_limit` | 429 | The member has reached the 50-message daily limit. |
| `confirmation_expired` | 409 | The user must submit the request again and review a new confirmation. |
| `invalid_confirmation` | 400 | The confirmation is invalid; no write is made. |
| `schedule_inactive`, `item_inactive`, `invalid_dose_slot`, `dose_slot_in_future` | 409 | The dose record is rejected with a safe schedule-specific message. |
| `provider_busy`, `provider_unavailable`, `timeout`, `unsafe_output`, `service_unavailable`, `write_failed` | 429/5xx | Show safe fallback copy; never show provider/database details. |

## Behavior and triggers

- The Auth signup trigger creates a profile. Circle insert creates the owner membership. Membership insert assigns its color. The legacy digest insert trigger enforces its cooldown.
- The creator is the sole owner. Batch B guards block creator changes, invalid owner roles, owner membership changes or removal, and membership truncation when owners exist. An owner must delete the circle to give up ownership.
- Deleting a non-owner membership releases that person's assignments for Manila today or later whose slots have yet to end. Completed slots retain `assigned_name`. Leaving keeps notes, doses, tasks, and saved AI drafts in the circle. Circle deletion and account deletion have separate FK effects.
- Morning is 07:00–15:00 and evening is 15:00–22:00 Manila time. Owners cannot create shifts dated before Manila today. Claim and release are allowed only before the slot start. `manila_today` uses the statement clock. `manila_now` is deliberately VOLATILE so shift RPCs sample actual wall time after locks. The browser clock lives in [js/kalin-time.js](../js/kalin-time.js).
- Stock changes go through functions. Mark and Undo update the ledger atomically. A partial unique index allows one taken scheduled dose per slot. Authenticated clients have no direct write grant for stock balances.
- AI consent defaults to false. Handoff uses the caller's RLS context to rebuild a minimized preview before the provider call. Its reservation enforces 60 seconds per circle and 10 attempts per user per Manila day across circles. Care Chat uses the same circle consent and a separate reservation that enforces 2 seconds per member/circle and 50 attempts per member per Manila day. Clear read-only lookups are routed directly in the Edge Function; other requests send only the user's bounded message to Gemini. The classifier's free-form output is never shown or executed, and circle records are not sent to Gemini. Lookups use the caller's RLS context and the selected current circle. Care Chat supports circle-scoped lookups, confirmed care notes and scheduled dose records, shift claim/release, task create/title-edit/complete/reopen, and owner-only shift, Pharmacy item, stock, and medication schedule changes. Schedule changes require an active same-circle Pharmacy item and user-supplied values; missing details prompt a follow-up instead of a fixed command-format warning. Signed, five-minute confirmations gate every chat write. Neither transcript nor user chat messages are stored as a conversation.

## Known advisor findings and Batch D

- The 2026-11-23 advisory snapshot reported 16 authenticated `SECURITY DEFINER` warnings. The project accepts the current caller-checked RPC and policy-helper access for these workflows, with no `PUBLIC` or anonymous execute grant. Review exposure when changing a routine, especially helper RPCs. The private reservation table's RLS-with-no-policies finding is expected because clients use the RPC.
- The same snapshot reported leaked-password protection off, 11 per-row Auth policy warnings, 15 foreign keys without covering indexes, and three unused-index advisories. These are historical findings. See [Operations](OPERATIONS.md) for the Auth owner check.
- Batch D backlog covers join-code format checks and per-user throttling, uniform denial messages for missing or inaccessible objects, and invite-code/name visibility before or after approval. Circle member select currently exposes `invite_code` through the grant.
- Review authorization before privileged FK lookups and locks, especially stock adjustment, and review same-circle composite FK coverage. Decide account-erasure and care-retention rules before changing cascades. The baseline cascades creator account deletion through their circles and author account deletion to authored notes and saved drafts.
- Evaluate `(select auth.uid())` initplan wrapping for fixed-per-statement policy checks and add covering FK indexes where justified. Review the four staged `NOT VALID` constraints for circle name/description and schedule weekdays/times before validation. The manual validation script covers the schedule constraints.
