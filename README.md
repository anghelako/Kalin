# KALIN

A static HTML/CSS/JavaScript care-coordination prototype for families and caregivers. Auth and data use Supabase. No build step, no framework.

> **Note for AI assistants / new contributors:** read this whole file before changing anything. The "Current status", "Gotchas" and "Rules" sections matter most.

## Run locally
1. Serve the folder with a local web server (VS Code Live Server, usually `http://127.0.0.1:5500`). Do not open the HTML files with `file://`.
2. Open `login.html`, then sign in or create an account.

## Stack
- Plain HTML + CSS + vanilla JS (classic `<script>` tags, not ES modules).
- Supabase JS v2 loaded from a CDN (`@supabase/supabase-js@2.45.4`), client created in `js/supabase.js`.
- Fonts: Figtree (display) and Inter (body) from Google Fonts.
- Planned AI: Google Gemini (free tier) called from a Supabase Edge Function. Never from the browser.

## File map
| File | Purpose |
|---|---|
| `login.html`, `js/login.js`, `css/login.css` | Sign in, sign up, email confirmation. `login.css` also holds the shared design tokens (`--navy-*`, `--ink`, `--muted`, `--line`, `--field`, `--teal`, `--danger`, `--display`, `--body`) and form styles used by every page. |
| `reset-password.html`, `js/reset-password.js` | Password recovery. |
| `js/supabase.js` | Supabase URL + publishable key, `createKalinClient()`. |
| `dashboard.html`, `css/dashboard.css` | Home: circle cards, create-circle dialog, sidebar layout (shared by all app pages). |
| `js/dashboard.js` | **Shared app bootstrap for every app page** (session guard, sidebar Circles drawer, circle loading, create-circle dialog). Also loaded by `calendar.html` and `circle.html`. |
| `calendar.html`, `js/calendar.js`, `css/calendar.css` | Weekly shift calendar connected to Supabase: volunteer, release, owner-only create/delete shift dialog. |
| `circle.html`, `js/circle.js`, `css/circle.css` | A single circle's page (`circle.html?id=<uuid>`): header card, Care assistant, saved AI drafts, Handoff brief dialog, and placeholders. |
| `pharmacy.html`, `js/pharmacy.js`, `css/pharmacy.css` | **Virtual Pharmacy** for a circle (`pharmacy.html?id=<uuid>`): medicines, stock, low-stock/expiry chips, add/edit, adjust stock, stock history. `pharmacy.html` also loads `circle.css` for shared pieces (`.panel`, `.back-link`, `.page-state`). |
| `js/pharmacy-core.js` | `KalinRx`: shared helpers (forms/units, "1 tablet" text, date/time, due-today rule, stock/expiry status, chips, error text). Loaded by `pharmacy.html` and `circle.html`. |
| `js/medication.js` | The **Medication panel** on the circle page (today's doses, Mark taken / Undo, as-needed, owner's Add medication + schedules). Exposes `window.KalinMedication.card()`, called by `circle.js`. |
| `js/todo.js`, `supabase/todo_setup.sql` | Shared **To do** checklist on each circle page and its database setup. |
| `supabase/pharmacy_setup.sql` | Pharmacy inventory, schedules, doses, stock ledger + the four functions. Run once after the circles setup. |
| `supabase/shifts_setup.sql` | SQL for `profiles` + `shifts` + volunteer/release functions. Paste into the Supabase SQL Editor. |
| `supabase/functions/handoff-brief/index.ts` | Edge Function that calls Gemini. Deployed by pasting into the Supabase dashboard (not auto-deployed from this folder). |
| `supabase/functions/care-chat/` | Circle-scoped Care Chat Edge Function and handler. It supports approved lookups and confirmed actions; chat transcripts are not stored. |

## Supabase setup

### Auth
- Authentication → URL Configuration: Site URL `http://127.0.0.1:5500`, redirect URLs `http://127.0.0.1:5500/**` and `http://localhost:5500/**`. Add the deployed URL before going live.
- Never put a `service_role` key in browser code. The publishable key in `js/supabase.js` is the only key allowed there.

### Database (already run)
All tables are in `public`, with Row Level Security enabled and explicit grants to `authenticated`.

- `circles` (`id`, `name` ≤60 chars, `description` ≤120 chars, `is_active`, `created_by` default `auth.uid()`, `created_at`)
- `circle_members` (`circle_id`, `user_id`, `role` in `owner|member`, `joined_at`, PK `(circle_id, user_id)`)
- `public.is_circle_member(uuid)`: `security definer`, `set search_path = ''`, used by policies to avoid RLS recursion.
- `public.add_circle_owner()` trigger on `circles` insert: adds the creator to `circle_members` as `owner`.
- Policies: members read their circles and fellow members; users insert circles as themselves; only the owner updates or deletes a circle. There is intentionally **no insert policy on `circle_members`** (members must be added by a trigger or a server function, e.g. a future invite flow). There is no "leave circle" policy yet.
- `care_notes` (`id`, `circle_id`, `author_id` default `auth.uid()`, `body` 1–2000 chars, `created_at`) and `ai_log` (`id`, `circle_id`, `kind` in `handoff_brief|summary`, `body`, `created_by`, `created_at`). Members of the circle can read and insert. Authors can delete their own notes. **These two tables were written but the owner has not yet confirmed they ran or tested them** (see "Not verified").

- `profiles` (`id` → auth.users, `full_name`), filled by trigger `on_auth_user_created` and backfilled. A user can read their own profile and profiles of people who share a circle (`shares_circle_with()`).
- `shifts` (`id`, `circle_id`, `shift_date` date, `slot` `morning|evening`, `assigned_to` → profiles (null = OPEN), `created_by`, unique `(circle_id, shift_date, slot)`). Members read; only the circle owner inserts (open shifts only) and deletes. **No UPDATE policy/grant**: volunteering and releasing go through `claim_shift(shift_id)` / `release_shift(shift_id)` (security definer; claim is one atomic UPDATE where `assigned_to is null`, so two people can't take the same shift). Helpers: `is_circle_owner()`, `shares_circle_with()`.
- SQL lives in `supabase/shifts_setup.sql`. It must be run AFTER the circles setup. **Not yet confirmed run by the owner.**

### Idea not yet applied
Limit users to 5 active created circles with a `before insert` trigger on `circles` (counts `is_active` rows by `created_by`). Not run.

## Current status

### Working
- Sign in, sign up, confirmation, password reset.
- Home: lists the user's circles as cards, create-circle dialog, circle count badge.
- Sidebar: collapsible Circles list (state remembered in `localStorage`), round color dots, active circle highlighted.
- Circle page (`circle.html`): header card with "[Name]'s care circle", description (only if set), live **On duty** (green dot + name when the current shift, by the device's clock, is assigned; morning 7:00–15:00, evening 15:00–22:00; refreshed every minute), gear menu for the owner with **Delete circle**.
- **Calendar** (code written, tested only with a mock): real circles in the "Viewing" dropdown, shifts for the visible week with the volunteer's name (from `profiles`), Volunteer / Release buttons, owner-only **Create shift** dialog (circle, date, morning/evening/both, repeat none/daily/weekly for 1–12 weeks, existing shifts are skipped) and an × to delete a shift. Circle colors use the same hash as the sidebar (`colorFor` in `dashboard.js`, PALETTE order matches `CIRCLE_COLORS`).
- **Shift volunteering board** (circle page): open shifts in the next 14 days for that circle with a Volunteer button.
- **AI features**:
  - **Handoff brief** button (top bar) opens a dialog, calls the `handoff-brief` Edge Function with `kind: 'handoff_brief'`, shows the result with a Copy button and "AI-generated draft. Not medical advice."
  - **Care assistant** supports natural-language conversation about using the web app, lookups, and confirmed actions for circle records. Members can save care notes, record doses already given, manage tasks, and claim or release shifts; owners can manage shifts, Pharmacy items, stock, and medication schedules. It asks for missing details instead of requiring a command template and explains app features and limits naturally. Enter sends; Shift+Enter adds a line. Writes require confirmation and ambiguous records are not guessed.
  - The assistant redirects unrelated topics and cannot provide medical advice or execute arbitrary database actions. App-help responses and classification are sent to Gemini; circle records remain in the signed-in member's RLS context and are not sent to Gemini. Messages are temporary in the page and are not saved as chat history. Saved summaries remain available under **Saved summaries**.
  - AI features use the existing owner-controlled, per-circle consent. Clear read-only lookups stay in the app; other requests may be sent to Gemini. Circle history is queried through the signed-in member's RLS context and is not sent to Gemini. Errors are shown safely inline.
- **To do**: Circle members can add tasks with optional due dates, edit them, and mark them complete or reopen them. The task creator and circle owner can delete tasks. Tasks are saved in Supabase and shared with the circle.

### Not built yet
- Editing a shift in Calendar, assigning a shift to someone else, swapping shifts, shift notifications, time zones other than the device's own. (Owners can edit shifts through confirmed Care Chat actions.)
- Invites (there is still no way to add other members to a circle, so the volunteer flow can only be exercised end to end once invites exist or rows are added to `circle_members` by hand). Member names now come from `profiles` where they are displayed (calendar, on duty).
- Notifications.
- Edit circle name/description: the code (`openEdit`, `#edit-dialog`) still exists but no UI opens it.
- Unused-but-kept helpers in `js/circle.js`: `dutyCard`, `weekCard`, `membersCard`, `settingsCard`, `memberRow`.
- Viewing/deleting individual care notes (Care Chat can add notes).

### AI features: how they work
- Edge Function `handoff-brief` (`supabase/functions/handoff-brief/index.ts`): input `{ circle_id, kind }`, `kind` is `handoff_brief` or `summary`. It builds a Supabase client from the caller's `Authorization` header + anon key (RLS applies, no service-role key), refuses if the circle already generated an `ai_log` row in the last 60 s (429), reads the latest 50 `care_notes` (404 if none), calls Gemini `generateContent` (`x-goog-api-key`, model from `GEMINI_MODEL`), inserts the result into `ai_log`, and returns `{ id, body, created_at }`. Errors return `{ error }` with a safe message. Notes are treated as untrusted data in the prompt. The prompt forbids medical advice and dose suggestions.
- Edge Function `care-chat` (`supabase/functions/care-chat/index.ts`): uses the caller's JWT and anon key only. Gemini interprets natural-language requests and writes concise app-help replies; fixed server handlers perform current-circle lookups and supported actions. Requests unrelated to this web app are redirected, and medical-advice requests receive a safe boundary reply. The note and dose starter buttons pass a whitelisted user-selected intent directly to fixed handlers. Dose clarification remains multi-turn, and all writes require a five-minute signed confirmation. Owner-only actions include shift creation/editing, Pharmacy item add/edit and stock changes, and medication schedule create/edit/stop; members can claim/release shifts, manage tasks, save notes, and record scheduled doses already given. Schedule changes require user-supplied values and an active Pharmacy item; they do not give medical advice. Records are read in the caller's RLS context and never sent to Gemini; model output is never executed as a database command.
- Apply [the Care Chat migration](supabase/migrations/20261130100000_care_chat.sql) before enabling the function. Apply [the owner-edit grant migration](supabase/migrations/20261203090000_care_chat_owner_edits.sql) after the Care Chat migration and the pharmacy setup to permit owner edits to schedule configuration fields. `reserve_care_chat` allows each member 50 requests per Manila calendar day and enforces a two-second cooldown per circle. Requests are reserved before lookup or Gemini processing, so failed Gemini attempts also count; the daily quota resets at Manila midnight.
- Secrets (Edge Functions → Secrets): `GEMINI_API_KEY`, `GEMINI_MODEL` (stable Flash/Flash-Lite ID, not `preview`/`exp`), `CARE_CHAT_ENABLED=true`, and a random `CARE_CHAT_ACTION_SECRET` of at least 32 characters. Care Chat uses `CARE_CHAT_ALLOWED_ORIGINS` when set, otherwise it falls back to the shared `ALLOWED_ORIGINS`; use an exact-origin allowlist. Keep `HANDOFF_BRIEF_ENABLED` separate for Handoff.
- Deploy: deploy `care-chat` and `handoff-brief` with JWT verification enabled. Keep the function secrets out of browser code.
- Free tier: use made-up data only (Google may use free-tier prompts to improve products). Before real families use it, switch to a billing-enabled key and get consent.

### Not verified
- **Live Supabase:** `care-chat` is deployed (version 7, JWT verification enabled). Some read-only lookups have succeeded; Gemini reliability, database writes, migrations, and RLS still need verification. **`supabase/shifts_setup.sql` has not been confirmed as run.**
- **Automated tests use synthetic/mocked data.** No live table rows were inspected during this verification.
- **Not tested against the hosted project:** Gemini reliability, migration execution, PostgREST/RPC behavior, and live RLS. Review and test with synthetic accounts/data before trusting it.

### Manual checks to run after the SQL
1. `select to_regclass('public.profiles'), to_regclass('public.shifts'), to_regprocedure('public.claim_shift(uuid)');` returns three non-null values.
2. As the circle owner, create a shift in Calendar; a second account that is a member sees it and can volunteer; a third non-member account sees nothing.
3. Two members clicking Volunteer on the same open shift: only one succeeds, the other sees "This shift is no longer available."
4. A member cannot release someone else's shift or delete a shift (try from the browser console with `client.from('shifts').delete()`; it should affect 0 rows).
5. The person on the current shift shows as "On duty" on the circle page.

## Gotchas (read before editing)
- **All app pages share one global script scope.** `dashboard.js`, `calendar.js` and `circle.js` are classic scripts loaded on the same page, so top-level `function` names overwrite each other and top-level `const`/`let` redeclarations throw. This already caused a bug: `calendar.js` had its own `colorFor()` and `loadCircles()` which replaced the dashboard's and made the sidebar color dots disappear. They are now `calendarColorFor()` and `loadCalendarCircles()`. Prefix or wrap new page-specific code (`circle.js` is an IIFE) and check for collisions.
- `js/dashboard.js` exposes globals other pages rely on: `client`, `currentUser`, `window.kalinReady`, `el()`, `colorFor()`, `loadCircles()`, `circles`. Pages wait on `await window.kalinReady` before querying.
- The dashboard-specific code in `dashboard.js` is guarded with null checks so it is safe on pages without those elements. Keep it that way.
- Dialog styles in `dashboard.css` are keyed by id (`#circle-dialog`, `#edit-dialog`). A new dialog needs its id added to those selectors.
- The narrow-screen sidebar (≤860px) is icon-only; the Circles toggle there jumps to `dashboard.html#circles`.
- Calendar functions that would collide with dashboard.js are prefixed (`calendarColorFor`, `loadCalendarCircles`, `calFriendlyError`, `calSetStatus`).
- The sidebar Circles list hides its overflow during the open/close animation (`.animating` class) to avoid a flashing scrollbar.

## Rules
- Never put `service_role` or any secret (Gemini, etc.) in browser code or commit it.
- Build DOM with `textContent` / `createElement` (see `el()`); never put user-entered text (circle names, notes) into `innerHTML`.
- Every new table needs RLS enabled, explicit policies, and a `grant ... to authenticated`. Membership checks go through `public.is_circle_member()`.
- Don't store real sensitive care information until access rules have been reviewed and tested.
- Match the existing design: navy sidebar, white rounded cards (`border-radius: 20px`, `1px solid var(--line)`), pill/rounded buttons, the `--*` tokens in `login.css`. Round color dots for circles, not squares.

## Suggested next steps
1. Owner runs `supabase/shifts_setup.sql`, confirms with the check above, then runs the manual checks.
2. Confirm `care_notes` / `ai_log` exist, set the Gemini secrets, deploy `handoff-brief`, and test the AI flow.
3. Build invites (server-side function that adds `circle_members`), since volunteering needs more than one member.
4. Then: care notes list/delete, the 5-circles-per-user limit, Medication history in the handoff brief / AI log.

## To do setup

1. After the circles setup, run `supabase/todo_setup.sql` in the Supabase SQL Editor. It creates `public.circle_tasks` and configures access through circle membership.
2. Open a care circle and use **Add task**. Reopen the page to verify the task persisted. Sign in as another member to verify that the task is shared and can be edited or completed, and as a non-member to verify that the tasks are inaccessible.

## Circle colors, invite codes and join requests
- SQL: `supabase/circles_join_setup.sql` (run once, after the circles setup).
- `circles.invite_code` (8 hex characters, unique, shown as `XXXX-XXXX`). A member can read it through the API; the UI shows it only to the owner, and owner approval is what gates joining.
- `circle_members.color`: each person's own color for a circle. A `before insert` trigger fills it with `next_circle_color(user)`: the first of 12 palette colors not used in one of that person's active circles (the least-used one once all 12 are taken).
- `circle_join_requests` is select-only for clients. Writes go through `request_to_join(code)` and `respond_to_join_request(request, approve)` (security definer; only the circle owner can answer). A declined person cannot re-request.
- Flow: enter code on Home, owner approves on Home (or via the bell), membership row is added, color trigger runs.
- `CIRCLE_PALETTE` in `dashboard.js` must stay in the same order as the SQL palette. It is not called `PALETTE` because `calendar.js` owns that name.
- `colorFor(circle)` returns `circle.color` (personal) and only falls back to the old hash when a circle has none.
- `fetchMyCircles()` has a fallback for the state before the SQL is run. Delete it once the SQL has been run.

## Virtual Pharmacy (inventory -> schedules -> doses -> stock ledger)
- SQL: `supabase/pharmacy_setup.sql` (run once, after the circles setup). **Not run against the real project yet.** Tested on a local Postgres 16 with Supabase stand-ins (roles, `auth.uid()`, `auth.jwt()`); the PostgREST calls were only tested against a mocked client.
- Tables: `pharmacy_items`, `medication_schedules`, `medication_doses`, `stock_movements` (the ledger). All have RLS; members read, owners write.
- **Stock only changes through functions**: `create_pharmacy_item`, `adjust_pharmacy_stock` (add / remove / set), `mark_dose_taken`, `undo_dose`. `pharmacy_items.stock` is not in the column grants, and doses/ledger have no client write grants.
- Rules: creating a schedule never touches stock; Mark taken lowers it by the dose amount; Undo gives back exactly what that dose removed; stock never goes below 0. Marking a dose at 0 (or too little) stock is **allowed and flagged** (`medication_doses.flagged`, shown as "No stock on record"), not blocked, so a real dose is never unrecordable. Members undo their own dose within 15 minutes (`UNDO_MINUTES` in `pharmacy-core.js` and `interval '15 minutes'` in `undo_dose()` must match); owners can undo any dose. Two people tapping the same slot at once: one wins (partial unique index + row lock), the other gets "already recorded".
- Owners = `circle_members.role = 'owner'` (via `pharmacy_is_owner()`); there is no separate admin role yet.
- Slots are wall-clock (`slot_date` + `slot_time`), so they don't depend on the viewer's time zone, but "today", "Due now" and "Overdue" use the device's clock.
- Medicines are never typed into a schedule: the Add medication dialog only lists active pharmacy items. Deactivating a medicine pauses its schedules and keeps all history (there is no delete).
- Doses/stock are decimal (`numeric(10,2)`), so half tablets work.
- Not built: low-stock / overdue notifications through the bell, medication history inside the handoff brief and AI log, editing a schedule in the Medication panel (owners can update schedules through confirmed Care Chat actions), a separate admin role.
- Gotchas: `KalinRx` and `window.KalinMedication` are the only new globals. `#med-dialog`, `#item-dialog`, `#stock-dialog`, `#history-dialog` are registered in the `dashboard.css` dialog selectors. The Medication slot spans two grid columns (override in `pharmacy.css`, wrapped in `min-width: 901px` so the mobile layout in `circle.css` still wins).
