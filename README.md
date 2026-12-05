<p align="center">
  <img src="images/kalin-logo.png" width="96" alt="Kalin logo">
</p>
<h1 align="center">Kalin</h1>
<p align="center">Shared care, organized around one person.</p>
<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat" alt="JavaScript">
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat" alt="Supabase">
  <img src="https://img.shields.io/badge/Build-none-555555?style=flat" alt="No build step">
  <img src="https://img.shields.io/badge/License-All_rights_reserved-555555?style=flat" alt="All rights reserved">
</p>
<p align="center">
  <a href="#features">Features</a> · <a href="#screenshots">Screenshots</a> · <a href="#getting-started">Getting started</a> · <a href="#security-and-privacy">Security</a> · <a href="#status-and-roadmap">Roadmap</a> · <a href="#creators">Creators</a>
</p>

<p align="center">Kalin helps families and caregivers coordinate care for one person through a care circle. It brings together shifts, medication, inventory, tasks and notes in static browser pages. This is a prototype; checked-in policies and local tests do not establish that a hosted deployment is correctly configured.</p>

> [!WARNING]
> Do not store sensitive care data until access rules have been independently reviewed and tested. Evaluate changes in a separately authorized environment with synthetic data.

<h2 align="center">Screenshots</h2>

<p align="center">Captured from the current app using synthetic demo data. Select a preview to open the full image.</p>

<p align="center"><strong>Home overview</strong><br>Attention items, daily progress and upcoming shifts.</p>
<p align="center"><a href="images/screenshots/home-desktop.png"><img src="images/screenshots/home-desktop.png" width="480" alt="Home with the daily brief, attention items, progress and upcoming shifts"></a></p>

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top"><strong>Care circle</strong><br><a href="images/screenshots/circle-desktop.png"><img src="images/screenshots/circle-desktop.png" width="260" alt="Care circle showing on-duty status, medication, recurring tasks, open shifts and Care Chat"></a><br>Daily care and shared tasks in one place.</td>
    <td width="50%" align="center" valign="top"><strong>Calendar</strong><br><a href="images/screenshots/calendar.png"><img src="images/screenshots/calendar.png" width="260" alt="Weekly calendar showing shift times and caregiver assignments"></a><br>Shift times, assignments and open slots.</td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><strong>Virtual pharmacy</strong><br><a href="images/screenshots/pharmacy.png"><img src="images/screenshots/pharmacy.png" width="260" alt="Medicine inventory with stock counts, expiry dates and adjustment controls"></a><br>Inventory, stock alerts and expiry tracking.</td>
    <td width="50%" align="center" valign="top"><strong>Circle directory</strong><br><a href="images/screenshots/circles.png"><img src="images/screenshots/circles.png" width="260" alt="Directory of synthetic care circles"></a><br>Find and open your care circles.</td>
  </tr>
</table>

<div align="center">

<details><summary>Mobile Home preview</summary>

<p align="center"><a href="images/screenshots/home-mobile.png"><img src="images/screenshots/home-mobile.png" width="180" alt="Home on a phone, with attention items and bottom navigation"></a><br>The same care overview in a narrow-screen layout.</p>

</details>

</div>

<h2 align="center">Features</h2>

- Care circles with invite codes, owner approval, editable details and member departure.
- Custom and overnight shifts, volunteering, release, owner editing and bulk deletion.
- On-duty status, recurring tasks with individual time slots, and Today/Week/All filters.
- Medication schedules, dose recording and undo, stock adjustments and movement history.
- Home attention items, daily progress, upcoming shifts and a locally assembled brief.
- Light/dark themes, responsive layouts, keyboard menus and shared confirmation dialogs.
- Optional Care Chat for lookups and confirmed notes, doses, tasks, shifts, inventory and schedule actions. Owner actions still require owner permissions.

Care Chat and summary/handoff drafts require explicit deployment flags and per-circle consent; the source defaults to disabled. Home’s local brief does not call an AI provider.

<h2 align="center">Roles and permissions</h2>

| Action | Owner | Member |
|---|---|---|
| Read circle panels; add notes and tasks | Yes | Yes, while a member |
| Edit/complete shared tasks | Yes | Yes |
| Delete tasks | Any task | Own task |
| Approve join requests | Yes | No |
| Create/edit/delete shifts | Yes; edits stop at shift start | No |
| Claim/release own shift | Before start | Before start |
| Manage inventory and schedules | Yes | No |
| Record doses | Yes | Yes |
| Undo doses | Any authorized dose | Own dose within 15 minutes |
| Leave circle | Delete the circle instead | Yes |

The creator remains the owner. Owners delete the circle instead of leaving. Member departure releases shifts whose Manila end time has not passed, including overnight shifts; completed name snapshots and care history remain.

<h2 align="center">Getting started</h2>

Kalin uses static HTML, CSS and vanilla JavaScript, Supabase/PostgreSQL, and Supabase JS `2.45.4`. There is no build step or dependency installation for the app and Node test suites. Fonts are Figtree and Inter.

```sh
git clone https://github.com/anghelako/Kalin.git
cd Kalin
```

1. Create your own Supabase project. Review the migrations below and rehearse in a disposable environment.
2. Apply applicable SQL files one at a time in filename order using the SQL Editor. Stop on errors; never rerun the baseline over an existing database.
3. Set your project URL and public publishable/anon key in [js/supabase.js](js/supabase.js). Keep privileged and provider keys server-side.
4. Check email confirmation, the backend password policy, Auth Site URL, and local/hosted redirects for [dashboard.html](dashboard.html) and [reset-password.html](reset-password.html). The forms require at least eight password characters.
5. Serve the repository root with Live Server at `http://127.0.0.1:5500`. [index.html](index.html) redirects to sign-in. Never open pages through `file://`.

> [!NOTE]
> The baseline is a structure-only snapshot targeting a fresh Supabase PostgreSQL 17 environment. Its header says fresh-database execution has not been tested. Preserve existing migration history.

<details><summary>Migration order and purpose</summary>

| File | Purpose |
|---|---|
| [0000_baseline.sql](supabase/migrations/0000_baseline.sql) | Fresh-environment schema snapshot and platform dependencies |
| [20261123090000_batch_a_hardening.sql](supabase/migrations/20261123090000_batch_a_hardening.sql) | Policy, grant, helper and input-constraint hardening |
| [20261123100000_batch_b_behavior.sql](supabase/migrations/20261123100000_batch_b_behavior.sql) | Ownership guards, Manila cutoffs, dose/stock rules and error contracts |
| [20261123110000_batch_c_ai_privacy.sql](supabase/migrations/20261123110000_batch_c_ai_privacy.sql) | Default-off circle consent and controlled handoff generation writes |
| [20261126090000_task_schedule.sql](supabase/migrations/20261126090000_task_schedule.sql) | Task recurrence, dates, times and instructions |
| [20261126110000_task_completions.sql](supabase/migrations/20261126110000_task_completions.sql) | Per-date/time completion records for recurring tasks |
| [20261128090000_shift_custom_times.sql](supabase/migrations/20261128090000_shift_custom_times.sql) | Specific and overnight shift times, cutoffs and departure handling |
| [20261128110000_edit_shifts.sql](supabase/migrations/20261128110000_edit_shifts.sql) | Owner shift edits with start-time and past-date guards |
| [20261130100000_care_chat.sql](supabase/migrations/20261130100000_care_chat.sql) | Private chat reservations and per-member rate limits |
| [20261203090000_care_chat_owner_edits.sql](supabase/migrations/20261203090000_care_chat_owner_edits.sql) | Owner update grants for medication schedule fields |

[Manual validation and rollback scripts](supabase/migrations/manual) are separate from forward migrations. Review dependencies and recovery before using them.

</details>

<h3 align="center">Local checks</h3>

```sh
npm run check
npm test
```

These commands check JavaScript syntax and run the frontend and Edge Function tests with mocks. The [offline browser harness](supabase/tests/batch_c_browser.mjs) runs with `npm run test:browser` and an existing Playwright/Chromium installation. Set `BATCH_C_PLAYWRIGHT_JS` and `BATCH_C_CHROMIUM` when needed. It uses synthetic data and blocks external requests; it does not verify hosted services or real accounts.

<h2 align="center">Project structure</h2>

| Path | Purpose |
|---|---|
| [index.html](index.html), [login.html](login.html), [reset-password.html](reset-password.html) | Entry and authentication |
| [dashboard.html](dashboard.html), [circles.html](circles.html), [circle.html](circle.html) | Home, directory and care circle |
| [calendar.html](calendar.html), [pharmacies.html](pharmacies.html), [pharmacy.html](pharmacy.html) | Shifts and inventory |
| [js/](js/), [css/](css/) | Browser behavior, shared helpers, themes and page styles |
| [images/](images/) | Logo, favicon and README screenshots |
| [supabase/migrations/](supabase/migrations/), [supabase/functions/](supabase/functions/) | Database history and optional Edge Functions |
| [tests/](tests/), [supabase/tests/](supabase/tests/) | Frontend, backend-handler and browser checks |
| [package.json](package.json), [scripts/check-js.cjs](scripts/check-js.cjs) | Dependency-free local check commands |

<h2 align="center">Database rules</h2>

The supplied SQL enables RLS for application tables and private reservation tables. These are source-defined rules, not a live-policy audit. “Members” includes the owner.

<details><summary>Tables and access</summary>

| Table | Read | Write |
|---|---|---|
| `profiles` | Self/shared-circle profiles | Signup trigger; update own name |
| `circles` | Creator/members | Signed-in creation; creator update/delete |
| `circle_members` | Members | Creation/approved join adds; non-owner may leave |
| `circle_join_requests` | Requester/creator | Join and approval RPCs |
| `shifts` | Members | Owner create/edit/delete; claim/release RPCs |
| `care_notes` | Members | Add as self; author deletion while still a member |
| `circle_tasks` | Members | Add/update; creator or owner deletes |
| `circle_task_completions` | Members | Members add their completion slots and remove circle completion slots |
| `pharmacy_items` | Members | Owner metadata writes; stock changes through functions |
| `medication_schedules` | Members | Owner adds, edits allowed fields or stops schedules |
| `medication_doses` | Members | Mark/undo RPCs |
| `stock_movements` | Members | Inventory/dose functions |
| `ai_log` | Members | Controlled generation writer; no direct browser insert |
| `home_digests` | Legacy cache | Home now assembles its brief locally; retired endpoint returns 410 |
| `private.ai_generation_reservations` | No direct browser access | Controlled generation routines |
| `private.care_chat_reservations` | No direct browser access | Membership/consent-checked chat quota RPC |

</details>

Join requests and approvals use `request_to_join` and `respond_to_join_request`. Shift claims/releases use `claim_shift` and `release_shift`. Inventory and doses use `create_pharmacy_item`, `adjust_pharmacy_stock`, `mark_dose_taken` and `undo_dose`; stock balances and ledger entries stay inside controlled functions.

[js/kalin-time.js](js/kalin-time.js) and SQL helpers use Asia/Manila dates and shift boundaries. An end time earlier than the start ends the next day. Claim, release and owner edits stop at shift start.

<details><summary>Stable database error messages</summary>

| Message | Meaning |
|---|---|
| `not_a_member` | Caller no longer has circle access |
| `shift_taken` | Assignment is no longer available to change |
| `shift_started` | Shift start cutoff has passed |
| `shift_in_past` | Shift date is before Manila today |
| `schedule_inactive` / `item_inactive` | Medication schedule or medicine is unavailable |
| `invalid_dose_slot` / `dose_slot_in_future` | Dose slot is invalid or on a future Manila date |
| `invalid_stock_amount` / `invalid_stock_threshold` | Stock value fails supported precision/range rules |
| `stock_limit_exceeded` | Adjustment exceeds the stock range |
| `circle_creator_immutable` / `circle_owner_immutable` | Ownership cannot be transferred or changed |
| `circle_owner_cannot_leave` | Owner must delete the circle instead |

Ownership guards also include `circle_owner_must_be_creator`, `circle_creator_must_be_owner` and `circle_owner_invariant_violation`. See [Batch B](supabase/migrations/20261123100000_batch_b_behavior.sql) and [customer-facing mappings](js/pharmacy-core.js).

</details>

<h2 align="center">Security and privacy</h2>

- Keep only public client credentials in browser code; never commit privileged or provider secrets.
- Review RLS, function caller checks, grants and fixed search paths before backend changes.
- Build user content with `textContent` and element creation; keep it out of `innerHTML`.
- [.gitignore](.gitignore) excludes environment files, local backend state, dependencies and backups.
- Chat confirmations expire after five minutes and lack single-use enforcement. Note minimization is not guaranteed de-identification.

Live account/RLS tests, fresh-database migration execution, hosting headers and provider configuration remain unverified. Report vulnerabilities privately through the [maintainer’s GitHub profile](https://github.com/anghelako).

<h2 align="center">Deploy and operations</h2>

Host static files from the repository root using [index.html](index.html). Add the hosted origin and exact redirects to Supabase Auth URL Configuration; remove development entries from production settings. Static hosting does not deploy migrations or Edge Functions. Back up affected data/schema before an authorized backend rollout.

Optional backend settings include `HANDOFF_BRIEF_ENABLED`, `CARE_CHAT_ENABLED`, exact allowed-origin lists, `GEMINI_API_KEY` and `GEMINI_MODEL`. Chat also requires a server-only `CARE_CHAT_ACTION_SECRET` of at least 32 characters. Keep these secrets in Edge Function settings. The retired `home-digest` endpoint returns 410.

<h2 align="center">Smoke test</h2>

Use synthetic owner, member and outsider accounts in an authorized disposable environment.

- [ ] Sign up, confirm email, sign in/out, reset a password, and approve an invite; deny outsider access.
- [ ] Create/edit an overnight shift; check Manila cutoffs, concurrent claims and bulk deletion.
- [ ] Tick recurring task slots; record and undo doses; verify stock and movement history.
- [ ] Check departure releases eligible shifts, retains history and removes access; owners cannot leave.
- [ ] Check optional AI consent, disabled-deployment errors, confirmed writes and owner-only actions.
- [ ] Check Home progress, light/dark themes, mobile layouts and browser errors.

<h2 align="center">Status and roadmap</h2>

Core circles, shifts, tasks, medication and inventory flows are implemented. Care Chat and draft generation are optional. Ownership transfer, shift swaps and a standalone note list/delete UI are not built. Source and mocked checks do not establish that a hosted deployment is correctly configured.

<h2 align="center">Contributing</h2>

Preserve element IDs and shared helpers; prefix page-specific globals because classic scripts share scope. Use the shared Manila-time helpers. New tables need RLS and explicit grants; new functions must revoke public execution and grant only intended roles. Preserve applied migrations and run local checks before a pull request.

<h2 align="center">Creators</h2>

<p align="center">
  <strong>Myk Angelo Tosino</strong><br>
  <strong>Earl Leobert Quijaro</strong><br>
  <strong>Ian Gabriel Sayson</strong>
</p>

<h2 align="center">License</h2>

<p align="center">All rights reserved. No license file is supplied. Credits: Figtree, Inter and Supabase.</p>
