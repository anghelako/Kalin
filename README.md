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

<div align="center">

## Screenshots

Captured locally with synthetic demo data. Select an image to see it at full size.

### Home overview

<p align="center">
  <a href="images/screenshots/home-desktop.png"><img src="images/screenshots/home-desktop.png" width="480" alt="Desktop Home with attention items, progress and next shifts"></a>
</p>

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top">
      <p><strong>Care circle</strong></p>
      <a href="images/screenshots/circle-desktop.png"><img src="images/screenshots/circle-desktop.png" width="260" alt="Circle duty, medication, tasks, shifts and Care Chat"></a>
    </td>
    <td width="50%" align="center" valign="top">
      <p><strong>Calendar</strong></p>
      <a href="images/screenshots/calendar.png"><img src="images/screenshots/calendar.png" width="260" alt="Weekly calendar with shift times and assignment controls"></a>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <p><strong>Virtual pharmacy</strong></p>
      <a href="images/screenshots/pharmacy.png"><img src="images/screenshots/pharmacy.png" width="260" alt="Medicine inventory with stock and expiry indicators"></a>
    </td>
    <td width="50%" align="center" valign="top">
      <p><strong>Circle directory</strong></p>
      <a href="images/screenshots/circles.png"><img src="images/screenshots/circles.png" width="260" alt="Care-circle directory and membership controls"></a>
    </td>
  </tr>
</table>

<details>
<summary>Mobile Home preview</summary>

<p align="center">
  <a href="images/screenshots/home-mobile.png"><img src="images/screenshots/home-mobile.png" width="180" alt="Home overview with bottom navigation on a mobile viewport"></a>
</p>

</details>

</div>

## Features

**Care coordination**

- Create circles, join with an invite code and review requests as the owner.
- Volunteer for open shifts or release your assignment before its start.
- Create, edit and delete shifts as owner, including previews for bulk deletion.
- Set specific shift times, including shifts that continue past midnight.
- See who is on duty now, using assignment-name snapshots where available.
- Add one-off or recurring tasks, tick individual repeating time slots, and filter Today, Week or All.
- Prepare care notes through Care Chat and save them after confirmation.
- Edit circle details and control optional AI consent as the owner.

**Medication and inventory**

- Create medication schedules, mark doses taken and undo dose records.
- Track stock, low-stock and expiry indicators, adjustments and movement history.
- Keep inventory changes in controlled database functions and a stock ledger.

**Home and interface**

- Review Needs attention, daily progress, next shifts and recent activity.
- Read a locally assembled Home brief; it does not call an AI provider.
- Use shared Asia/Manila date and shift-boundary helpers.
- Switch between light and dark themes; the initial choice follows the device setting.
- Use responsive layouts, labeled dialogs, live status regions and keyboard-operated menus.

Optional Care Chat supports circle lookups and confirmed actions for notes, doses, tasks, shifts, inventory and medication schedules. Owner actions still require owner permissions. Saved summaries and handoff drafts are separate from Home’s local brief. Both Edge Functions require explicit deployment flags and per-circle consent; the source defaults to disabled.

## How it works

Static pages use a shared Supabase client. Table policies and controlled functions govern access in the supplied schema; live configuration still requires independent verification.

```mermaid
flowchart LR
  Browser[Static browser pages] --> Auth[Supabase Auth]
  Browser --> DB[Postgres with RLS]
  Browser --> RPC[Controlled RPC functions]
  RPC --> DB
  Optional[Optional Care Chat and drafts] --> Edge[Edge Functions]
  Edge --> DB
  Edge --> Provider[Gemini]
```

- **Join:** `request_to_join` records a request; owner approval adds membership.
- **Claim:** `claim_shift` locks and checks membership, availability and the Manila start cutoff; the UI reloads after a result.
- **Record:** `mark_dose_taken` records a dose and stock movement; `undo_dose` restores the recorded deduction and writes its reversal.

## Roles and permissions

The creator is the circle owner. The supplied ownership guards prevent transferring the creator or removing the owner membership while the circle exists.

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

Leaving releases assignments whose Manila end time has not passed, including overnight shifts. Completed shift-name snapshots and care history remain in the circle. See [database rules](#database-rules) and the [custom-time migration](supabase/migrations/20261128090000_shift_custom_times.sql) for the implemented departure behavior.

## Tech stack

| Layer | Implementation |
|---|---|
| Frontend | HTML, CSS and vanilla JavaScript; classic scripts |
| Backend | Supabase/PostgreSQL, RLS policies and RPC functions |
| Authentication | Supabase JS `2.45.4`, pinned in page CDN URLs |
| Optional backend | Deno Edge Functions with Gemini; disabled by default |
| Hosting | Static files; no build step |
| Tests | Node.js built-in test runner with mocks; separate browser harnesses |
| Fonts | Figtree and Inter from Google Fonts |

## Getting started

### Prerequisites and clone

Use your own Supabase project and a static server such as VS Code Live Server. Node.js is needed for local checks. The static app has no build step. Local test scripts use Node.js built-ins and require no dependency installation.

```sh
git clone https://github.com/anghelako/Kalin.git
cd Kalin
```

### Set up Supabase

> [!NOTE]
> The baseline header describes a structure-only snapshot targeting a fresh Supabase PostgreSQL 17 environment. It explicitly says it has not been tested on a fresh database. Existing projects must retain their migration history.

Review [deploy and operations](#deploy-and-operations), back up the target environment and rehearse in a disposable project. Run applicable files one at a time in the SQL Editor in filename order. Stop on errors. Do not rerun the baseline over an existing database.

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

Manual validation/rollback scripts in [supabase/migrations/manual](supabase/migrations/manual) are separate from forward migrations. Review dependencies and recoverability before rollback; reverse the original batches C, B, then A only when applicable. Migration comments are historical records, not evidence of this checkout's live deployment state.

1. Create your own project and review the applicable schema sources.
2. Replace the project URL and public publishable/anon key in [js/supabase.js](js/supabase.js). Never put a privileged or service-role key in browser code.
3. Check email confirmation and the backend password policy against the app's eight-character signup/reset minimum.
4. Configure Auth Site URL and allowed redirects for your local and hosted origins, including [dashboard.html](dashboard.html) and [reset-password.html](reset-password.html).
5. Keep provider credentials server-side. Leave optional handoff generation disabled unless separately reviewed and authorized.

### Run locally

Serve the repo root with Live Server at `http://127.0.0.1:5500`. [index.html](index.html) redirects to [login.html](login.html), with a plain link fallback. Never use `file://` URLs.

### Run checks

Run syntax checks and the test suites:

```sh
npm run check
npm test
```

The scripts in [package.json](package.json) check JavaScript syntax and run every pure-JavaScript frontend and Edge Function suite. No package installation is needed.

The [browser harness](supabase/tests/batch_c_browser.mjs) uses synthetic data and blocks external requests. Run `npm run test:browser` with an existing Playwright/Chromium installation; `BATCH_C_PLAYWRIGHT_JS` and `BATCH_C_CHROMIUM` can point to those installations. It checks pages, dialogs, task/dose actions and disabled chat consent, themes and mobile layouts. These checks do not validate hosted services or real accounts.

## Project structure

```text
.
├── README.md             # Overview and setup
├── package.json          # Dependency-free test commands
├── scripts/              # JavaScript syntax checker
├── index.html            # Static sign-in redirect
├── login.html            # Sign-in and signup entry point
├── reset-password.html   # Password recovery
├── dashboard.html        # Home overview
├── circles.html          # Circle directory
├── circle.html           # One care circle
├── calendar.html         # Weekly shifts
├── pharmacies.html       # Pharmacy directory
├── pharmacy.html         # Circle inventory
├── js/                   # Browser scripts and shared helpers
├── css/                  # Shared and page styles
├── images/               # Logo and favicon
├── tests/                # Frontend/task/theme tests and browser harness
└── supabase/             # Migrations, functions and handoff tests
```

<details>
<summary>Script and style map</summary>

| Files | Responsibility |
|---|---|
| [js/login.js](js/login.js), [js/reset-password.js](js/reset-password.js), [js/supabase.js](js/supabase.js) | Auth forms and public client configuration |
| [js/dashboard.js](js/dashboard.js), [js/shell.js](js/shell.js) | Shared bootstrap, account/navigation controls and circle mutations |
| [js/home.js](js/home.js), [js/circles.js](js/circles.js), [js/pharmacies.js](js/pharmacies.js) | Home overview and directories |
| [js/circle.js](js/circle.js), [js/todo.js](js/todo.js), [js/calendar.js](js/calendar.js) | Circle panels, recurring tasks and shifts |
| [js/pharmacy-core.js](js/pharmacy-core.js), [js/pharmacy.js](js/pharmacy.js), [js/medication.js](js/medication.js) | Inventory, schedules and doses |
| [js/confirm.js](js/confirm.js), [css/confirm.css](css/confirm.css) | Shared confirmation and notice dialogs |
| [js/kalin-time.js](js/kalin-time.js), [js/theme.js](js/theme.js), [js/motion.js](js/motion.js) | Manila dates/clock, theme and motion |
| [css/login.css](css/login.css), [css/dashboard.css](css/dashboard.css), [css/app-ui.css](css/app-ui.css) | Shared tokens, forms, layout and app components |
| [css/circle.css](css/circle.css), [css/calendar.css](css/calendar.css), [css/pharmacy.css](css/pharmacy.css) | Page and medication styles |
| [css/dark.css](css/dark.css), [css/app-glass.css](css/app-glass.css), [css/app-motion.css](css/app-motion.css) | Dark theme, glass surfaces and motion |

</details>

## Database rules

The supplied SQL enables RLS on the tables below. These are source-defined permissions, not a live audit. Member includes the owner and means a current circle member.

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

Chat reservations allow up to 50 messages per member per Manila day, with a two-second per-circle cooldown. Chat confirmations expire after five minutes; they are not stored as single-use actions.

Main browser RPCs include `request_to_join`, `respond_to_join_request`, `claim_shift`, `release_shift`, `create_pharmacy_item`, `adjust_pharmacy_stock`, `mark_dose_taken` and `undo_dose`. Authenticated clients cannot directly update stock balances; dose/stock functions maintain the ledger. See [Smoke test](#smoke-test) before rollout.

Manila dates and shift boundaries use [js/kalin-time.js](js/kalin-time.js) and matching SQL helpers. Custom shifts may cross midnight; an end time earlier than the start ends the next day. The server rejects claim/release at or after the start and rejects edits once a shift has started. The old morning/evening slots are migration conversion defaults, not fixed current scheduling limits.

<details>
<summary>Stable database error messages</summary>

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

Additional ownership guards emit `circle_owner_must_be_creator`, `circle_creator_must_be_owner` and `circle_owner_invariant_violation`. See [Batch B](supabase/migrations/20261123100000_batch_b_behavior.sql) for their conditions and [js/pharmacy-core.js](js/pharmacy-core.js) for customer-facing mappings.

</details>

## Security and privacy

- Only your project's public key belongs in browser configuration; provider and privileged credentials stay server-side.
- RLS is enabled in the baseline for its application tables, in the task-completion migration for completion records, and in Batch C and the Care Chat migration for private reservations. This is source verification, not a live-policy audit.
- Controlled stock/shift functions use caller checks and fixed search paths; review their privileged execution mode, grants and revoked public access when changing them.
- Shared DOM helpers use `textContent` and element creation; keep user content out of `innerHTML`.
- [.gitignore](.gitignore) excludes environment files, local Supabase state, dependencies and common export artifacts. This is not proof of a secret-free history.

Not verified here: live RLS with real accounts, fresh-database migration execution, hosting headers/CSP, provider configuration or regulatory requirements. Do not report vulnerabilities in public issues; contact the maintainer privately through the [GitHub profile](https://github.com/anghelako).

## Deploy and operations

Host static files from the repo root, for example with GitHub Pages, with [index.html](index.html) as the entry point. Add the hosted origin and exact auth redirects to Supabase Auth URL Configuration; remove development localhost/wildcard entries from production settings. Static hosting does not deploy database migrations or Edge Functions. Optional backend configuration uses `HANDOFF_BRIEF_ENABLED` and `CARE_CHAT_ENABLED`, exact allowed-origin lists, `GEMINI_API_KEY` and `GEMINI_MODEL`; chat also requires a server-only `CARE_CHAT_ACTION_SECRET` of at least 32 characters. Keep all provider and action secrets in Edge Function settings. Back up affected schema/data and verify recovery before a separately authorized backend rollout; protect exports outside Git.

## Smoke test

Use a disposable, authorized environment and synthetic owner/member/outsider accounts. These checks have not been run against the live project.

- [ ] Verify signup confirmation, sign-in/sign-out, reset redirects, invite approval and outsider denial.
- [ ] Claim/release before a Manila shift starts; verify stale actions and started edits are rejected, including with a device in another timezone.
- [ ] Have two members claim one open shift; check that only one succeeds. Verify custom/overnight times and bulk-deletion previews.
- [ ] Add one-off/recurring tasks, tick individual slots, and check date filters.
- [ ] Mark a dose, check duplicate handling/stock history, undo, and verify member/owner undo rules.
- [ ] Leave as a member; check eligible shifts reopen, completed names/history remain and circle access is lost. Check that an owner cannot leave.
- [ ] Save a confirmed care note through chat; verify Home progress/attention, themes and the browser console.
- [ ] Verify circle consent, disabled-deployment errors, chat confirmations and owner-only chat actions.
- [ ] Verify RLS across the data tables with all three roles, including loss of access after departure.

## Status and roadmap

| Status | Scope |
|---|---|
| Implemented | Circles/invites/departure, Home overview, custom/overnight shifts, owner shift edits and bulk deletion, recurring tasks, medications, inventory, confirmed care notes, Care Chat and themes |
| Optional backend | Consent-gated Care Chat, summary/handoff generation; retired `home-digest` endpoint returns 410 |
| Not built yet | Ownership transfer, shift swaps and a standalone note list/delete UI |
| Known limitations | Baseline untested on a fresh database; live policies, hosting and provider behavior not verified here; chat confirmations lack single-use enforcement; note minimization is not guaranteed de-identification |

## Contributing

Keep changes focused and preserve existing element IDs/helpers. Prefix page-specific globals because classic scripts share scope. Use [js/kalin-time.js](js/kalin-time.js) for shift and dose dates. Never insert user text through `innerHTML` or put privileged credentials in browser code. New tables need RLS and explicit grants; new functions must revoke execution from PUBLIC and grant only intended roles. Do not edit applied migration history. Run local checks before a pull request.

<div align="center">

## Creators

<p align="center">
  <strong>Myk Angelo Tosino</strong><br>
  <strong>Earl Leobert Quijaro</strong><br>
  <strong>Ian Gabriel Sayson</strong>
</p>

</div>

<div align="center">

## License

All rights reserved. No license file is supplied.

Credits: Figtree and Inter fonts, and Supabase.

</div>
