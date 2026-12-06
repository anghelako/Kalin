<p align="center">
  <img src="images/kalin-logo.png" width="96" alt="Kalin logo">
</p>
<h1 align="center">Kalin</h1>
<p align="center">Shared care, organized around one person.</p>
<h2 align="center"><a href="https://kalin-azure.vercel.app">🌐 Open Kalin — Live Website</a></h2>
<p align="center"><strong><a href="https://kalin-azure.vercel.app">https://kalin-azure.vercel.app</a></strong></p>
<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square" height="20" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square" height="20" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square" height="20" alt="JavaScript">
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square" height="20" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square" height="20" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/No_build_step-555555?style=flat-square" height="20" alt="No build step">
  <img src="https://img.shields.io/badge/License-All_rights_reserved-555555?style=flat-square" height="20" alt="All rights reserved">
</p>
<p align="center"><a href="#features">Features</a> · <a href="#screenshots">Screenshots</a> · <a href="#how-it-works">How it works</a> · <a href="#getting-started">Getting started</a> · <a href="#security-and-privacy">Security</a> · <a href="#status-and-roadmap">Roadmap</a></p>

Kalin helps families and caregivers coordinate care for one person through a care circle. It brings together shifts, medication, inventory, tasks and notes in static browser pages.

> [!NOTE]
> This is a prototype; checked-in policies and local tests do not establish that a hosted deployment is correctly configured.

> [!WARNING]
> Do not store sensitive care data until access rules have been independently reviewed and tested. Evaluate changes in a separately authorized environment with synthetic data.

## Why Kalin

| When care involves… | Kalin brings together… |
|---|---|
| Several people sharing a routine | Care circles, owner-approved invitations and shared tasks |
| Changing caregiver availability | A shift calendar, open shifts and on-duty status |
| Medication and supplies to track | Dose records, inventory alerts and stock history |

## Screenshots

<p align="center">Captured with synthetic demo data. Select a preview to open the full image.</p>

<p align="center"><strong>Home overview</strong><br>Attention items, daily progress and upcoming shifts.</p>
<p align="center"><a href="images/screenshots/home-desktop.png"><img src="images/screenshots/home-desktop.png" width="760" alt="Home with the daily brief, attention items, progress and upcoming shifts"></a></p>

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top"><strong>Care circle</strong><br><a href="images/screenshots/circle-desktop.png"><img src="images/screenshots/circle-desktop.png" width="340" alt="Care circle showing on-duty status, medication, recurring tasks, open shifts and Care Chat"></a><br>Daily care and shared tasks in one place.</td>
    <td width="50%" align="center" valign="top"><strong>Calendar</strong><br><a href="images/screenshots/calendar.png"><img src="images/screenshots/calendar.png" width="340" alt="Weekly calendar showing shift times and caregiver assignments"></a><br>Shift times, assignments and open slots.</td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top"><strong>Virtual pharmacy</strong><br><a href="images/screenshots/pharmacy.png"><img src="images/screenshots/pharmacy.png" width="340" alt="Medicine inventory with stock counts, expiry dates and adjustment controls"></a><br>Inventory, stock alerts and expiry tracking.</td>
    <td width="50%" align="center" valign="top"><strong>Circle directory</strong><br><a href="images/screenshots/circles.png"><img src="images/screenshots/circles.png" width="340" alt="Directory of synthetic care circles"></a><br>Find and open your care circles.</td>
  </tr>
</table>

<details><summary>Mobile Home preview</summary>

<p align="center"><a href="images/screenshots/home-mobile.png"><img src="images/screenshots/home-mobile.png" width="180" alt="Home on a phone, with attention items and bottom navigation"></a><br>The same care overview in a narrow-screen layout.</p>

</details>

## Features

| | | |
|---|---|---|
| **👥 Care circles**<br>Invite codes and owner-approved membership. | **📅 Shift calendar**<br>Volunteer, release, create and edit in Manila time. | **💊 Medication**<br>Schedules, dose recording and undo. |
| **📦 Virtual pharmacy**<br>Stock ledger, low-stock and expiry indicators. | **☑ Shared tasks**<br>Recurring time slots and Today/Week/All filters. | **🏠 Home overview**<br>Attention items, progress and upcoming shifts. |

<details><summary>More about daily care</summary>

- Owners can edit circle details and preview bulk shift deletions; shifts may continue past midnight.
- On-duty status uses assignment-name snapshots where available.
- Task slots can be completed individually; medication and stock changes keep movement history.
- Light/dark themes, responsive layouts, keyboard menus and shared confirmation dialogs support the interface.
- Home assembles its brief locally without calling an AI provider.
- Optional Care Chat supports lookups and confirmed notes, doses, tasks, shifts, inventory and schedule actions. Owner actions still require owner permissions.
- Care Chat and summary/handoff drafts are wired into the circle page, off by default and owner-controlled through circle consent. Explicit deployment flags are also required.
- Notes can be saved through confirmed chat actions; a standalone note list/delete UI is not built.

</details>

## How it works

Static HTML, CSS and vanilla JavaScript pages use Supabase JS `2.45.4`, Supabase Auth, PostgreSQL Row Level Security (RLS), and controlled database functions (RPCs). Optional Edge Functions connect the circle page to Gemini.

```mermaid
flowchart LR
  Browser["Static browser pages"] --> Auth["Supabase Auth"]
  Browser --> DB["PostgreSQL with RLS"]
  Browser --> RPC["Controlled RPC functions"]
  RPC --> DB
  Browser --> Edge["Optional Edge Functions"]
  Edge --> DB
  Edge --> Gemini["Gemini"]
```

Volunteering uses `claim_shift`; membership, the Manila start cutoff and availability are checked inside the database.

```mermaid
sequenceDiagram
  participant Member
  participant Browser
  participant Database
  Member->>Browser: Select Volunteer
  Browser->>Database: claim_shift(shift_id)
  Database->>Database: Check membership and lock shift
  Database->>Database: Check Manila start cutoff
  Database->>Database: Assign only if still open
  Database-->>Browser: Success or fixed error
  Browser->>Database: Reload shifts
  Database-->>Browser: Current assignments
```

## Roles and permissions

| Action | Owner | Member |
|---|:---:|:---:|
| Read circle panels; add notes and tasks | ✅ | ✅ |
| Edit/complete shared tasks | ✅ | ✅ |
| Delete any task | ✅ | ❌ |
| Delete own task | ✅ | ✅ |
| Approve join requests; edit circle details | ✅ | ❌ |
| Create/edit/delete shifts | ✅ | ❌ |
| Claim/release own shift before its start | ✅ | ✅ |
| Manage inventory and medication schedules | ✅ | ❌ |
| Record doses | ✅ | ✅ |
| Undo own dose within 15 minutes | ✅ | ✅ |
| Undo another member’s authorized dose | ✅ | ❌ |
| Leave the circle | ❌ | ✅ |

The creator remains the owner. Owners delete the circle instead of leaving. Owners can undo any authorized dose; members can undo only their own within 15 minutes. Membership is required for circle access; owner shift edits stop at shift start. Member departure releases shifts whose Manila end time has not passed, including overnight shifts; completed name snapshots and care history remain.

## Getting started

1. **Prepare your tools.** Use your own Supabase project, a static server such as VS Code Live Server, and Node.js for checks. The app and pure-JavaScript suites need no dependency installation.
2. **Clone the repository.**

   ```sh
   git clone https://github.com/anghelako/Kalin.git
   cd Kalin
   ```

3. **Create your backend.** Review the migration order below, then apply applicable files one at a time in the Supabase SQL Editor. Stop on errors and rehearse in a disposable environment.
4. **Configure the browser client.** Set your project URL and public publishable/anon key in [js/supabase.js](js/supabase.js). Keep privileged and provider keys server-side.
5. **Run locally.** Serve the repository root with Live Server at `http://127.0.0.1:5500` and open [index.html](index.html), which introduces the project and links to sign-in. Never open pages through `file://`.
6. **Run the local checks.**

   ```sh
   npm run check
   npm test
   ```

> [!TIP]
> Set the Supabase Auth Site URL and allowed redirect URLs for local and hosted origins, including `dashboard.html` and `reset-password.html`. Check email confirmation and the backend password policy; the forms require at least eight password characters.

<details><summary>Migration order and baseline caveat</summary>

The baseline is a structure-only snapshot targeting a fresh Supabase PostgreSQL 17 environment. Its header says fresh-database execution has not been tested. Preserve existing migration history; never rerun the baseline over an existing database.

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
| [20261205092304_allow_join_request_retry.sql](supabase/migrations/20261205092304_allow_join_request_retry.sql) | Allow declined applicants to submit another pending request for owner approval |
| [20261206131413_home_read_performance.sql](supabase/migrations/20261206131413_home_read_performance.sql) | Task and pending-request indexes, with cached user lookups in Home read policies |

[Manual validation and rollback scripts](supabase/migrations/manual) are separate from forward migrations. Review dependencies and recovery before using them.

</details>

The [offline browser harness](supabase/tests/batch_c_browser.mjs) runs with `npm run test:browser` and an existing Playwright/Chromium installation. Set `BATCH_C_PLAYWRIGHT_JS` and `BATCH_C_CHROMIUM` when needed. It uses synthetic data and blocks external requests; it does not verify hosted services or real accounts.

For an authorized live brief read test, run `node scripts/load-test-brief.mjs` and open the printed local address. Sign in with a sample account in that tab, return to `/__load-test`, and run the test. It ramps through 1, 20, and 200 concurrent brief loads, stops increasing load on errors, and saves timings to `output/brief-load-test.json`. Credentials and returned care records are not saved. This tests one account's brief queries; it does not establish capacity for 200 distinct accounts, login bursts, writes, or full-page rendering. Stop the server with Ctrl+C when finished.

## Project structure

```text
.
├── index.html                      # Redirect to sign-in
├── login.html                      # Sign-in and signup
├── reset-password.html             # Password recovery
├── dashboard.html                  # Home overview
├── circles.html                    # Circle directory
├── circle.html                     # One care circle
├── calendar.html                   # Weekly shifts
├── pharmacies.html                 # Pharmacy directory
├── pharmacy.html                   # Circle inventory
├── js/                             # Browser scripts and helpers
├── css/                            # Shared and page styles
├── images/                         # Logo, favicon and screenshots
├── supabase/                       # Migrations, Edge Functions and tests
├── tests/                          # Frontend tests
├── scripts/                        # JavaScript syntax checker
├── package.json                    # Local check commands
├── .gitignore                      # Local-file exclusions
├── .gitattributes                  # Text line endings and binary assets
└── README.md                       # Setup and reference
```

<details><summary>Browser script and style map</summary>

| Files | Responsibility |
|---|---|
| [js/login.js](js/login.js), [js/reset-password.js](js/reset-password.js), [js/supabase.js](js/supabase.js) | Auth forms and public client configuration |
| [js/dashboard.js](js/dashboard.js), [js/shell.js](js/shell.js) | Shared bootstrap, navigation and circle actions |
| [js/home.js](js/home.js), [js/circles.js](js/circles.js), [js/pharmacies.js](js/pharmacies.js) | Home and directories |
| [js/circle.js](js/circle.js), [js/calendar.js](js/calendar.js), [js/todo.js](js/todo.js) | Care circle, shifts and recurring tasks |
| [js/pharmacy-core.js](js/pharmacy-core.js), [js/pharmacy.js](js/pharmacy.js), [js/medication.js](js/medication.js) | Inventory, schedules, doses and shared care helpers |
| [js/kalin-time.js](js/kalin-time.js), [js/theme.js](js/theme.js), [js/motion.js](js/motion.js), [js/confirm.js](js/confirm.js) | Manila time, themes, motion and dialogs |
| [css/login.css](css/login.css), [css/dashboard.css](css/dashboard.css), [css/app-ui.css](css/app-ui.css) | Tokens, forms, layout and shared components |
| [css/circle.css](css/circle.css), [css/calendar.css](css/calendar.css), [css/pharmacy.css](css/pharmacy.css) | Page styles |
| [css/dark.css](css/dark.css), [css/app-glass.css](css/app-glass.css), [css/app-motion.css](css/app-motion.css), [css/confirm.css](css/confirm.css) | Themes, surfaces, motion and dialogs |

</details>

## Database rules

<details><summary>Tables and access</summary>

SQL migrations enable RLS for application and private reservation tables. “Members” includes the owner.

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

Chat reservations allow up to 200 messages per member per Manila day, with a two-second per-circle cooldown. Chat confirmations expire after five minutes; they are not stored as single-use actions.


<details><summary>RPCs, Manila time and stock rules</summary>

Join requests and approvals use `request_to_join` and `respond_to_join_request`. Shift claims/releases use `claim_shift` and `release_shift`. Inventory and doses use `create_pharmacy_item`, `adjust_pharmacy_stock`, `mark_dose_taken` and `undo_dose`; stock balances and ledger entries stay inside controlled functions.

[js/kalin-time.js](js/kalin-time.js) and SQL helpers use Asia/Manila dates and shift boundaries. An end time earlier than the start ends the next day. Claim, release and owner edits stop at shift start. New functions must revoke `EXECUTE` from `PUBLIC` and grant execution only to intended roles.

</details>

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

## Security and privacy

- Keep only public client credentials in browser code; never commit privileged or provider secrets.
- Review RLS, function caller checks, grants and fixed search paths before backend changes.
- Build user content with `textContent` and element creation; keep it out of `innerHTML`.
- [.gitignore](.gitignore) excludes environment files, local backend state, dependencies and backups.
- Chat confirmations expire after five minutes and lack single-use enforcement. Note minimization is not guaranteed de-identification.

Live account/RLS tests, fresh-database migration execution, hosting headers and provider configuration remain unverified. Report vulnerabilities privately through the [maintainer’s GitHub profile](https://github.com/anghelako).

<details><summary>Deployment and optional backend settings</summary>

Host static files from the repository root using [index.html](index.html). Add the hosted origin and exact redirects to Supabase Auth URL Configuration; remove development entries from production settings. Static hosting does not deploy migrations or Edge Functions. Back up affected data/schema before an authorized backend rollout.

[vercel.json](vercel.json) sets browser security headers, including a Content Security Policy restricted to this site's assets, Google Fonts and the configured Supabase project. Update the policy if the backend URL changes. The pinned Supabase CDN script uses Subresource Integrity; recalculate its hash when changing the SDK version. These protections do not establish that access rules are correct or resolve a phishing classification by themselves.

Optional backend settings include `HANDOFF_BRIEF_ENABLED`, `CARE_CHAT_ENABLED`, exact allowed-origin lists, `GEMINI_API_KEY` and `GEMINI_MODEL`. Chat also requires a server-only `CARE_CHAT_ACTION_SECRET` of at least 32 characters. Keep these secrets in Edge Function settings. The retired `home-digest` endpoint returns 410.

</details>

<details><summary>Smoke-test checklist</summary>

Use synthetic owner, member and outsider accounts in an authorized disposable environment.

- [ ] Sign up, confirm email, sign in/out, reset a password, and approve an invite; deny outsider access.
- [ ] Create/edit an overnight shift; check Manila cutoffs, concurrent claims and bulk deletion.
- [ ] Tick recurring task slots; record and undo doses; verify stock and movement history.
- [ ] Check departure releases eligible shifts, retains history and removes access; owners cannot leave.
- [ ] Check optional AI consent, disabled-deployment errors, confirmed writes and owner-only actions.
- [ ] Check Home progress, light/dark themes, mobile layouts and browser errors.

</details>

## Status and roadmap

**Working**

- [x] Care circles, owner-approved invitations and member departure
- [x] Custom/overnight shifts, volunteering, owner editing and bulk deletion
- [x] Recurring tasks, medication records, pharmacy inventory and Home overview
- [x] Light/dark themes and responsive layouts
- [x] Optional owner-controlled Care Chat and summary/handoff drafts

**Not built yet**

- [ ] Ownership transfer
- [ ] Shift swaps
- [ ] A standalone note list/delete UI

## FAQ

<details><summary>Do I need a framework or build tool?</summary><p>No. The app uses static HTML, CSS and vanilla JavaScript with classic scripts. Node.js is needed for local check commands.</p></details>
<details><summary>Can I use real care data?</summary><p>Follow the prototype warning above: do not store sensitive care data until access rules have been independently reviewed and tested.</p></details>
<details><summary>How are shift times decided?</summary><p>Owners choose start and end times. The app and database use Asia/Manila boundaries, including overnight shifts; volunteering and release stop at shift start.</p></details>
<details><summary>How do I join a circle?</summary><p>Ask the owner for an invite code, submit a join request, and wait for owner approval.</p></details>
<details><summary>Can I run it locally or offline?</summary><p>Serve the repository with a local static server. Normal use still needs network access to Supabase and external assets; the browser test harness uses local synthetic records instead.</p></details>

## Contributing

Preserve element IDs and shared helpers; prefix page-specific globals because classic scripts share scope. Use the shared Manila-time helpers. New tables need RLS and explicit grants; new functions must revoke public execution and grant only intended roles. Preserve applied migrations and run local checks before a pull request.

<h2 align="center">Creators</h2>

<p align="center">
  <strong>Myk Angelo Tosino</strong><br>
  <strong>Earl Leobert Quijaro</strong><br>
  <strong>Ian Gabriel Sayson</strong>
</p>

<h2 align="center">License</h2>

<p align="center">All rights reserved. No license file is supplied. Credits: Figtree, Inter and Supabase.</p>

<p align="center"><a href="#kalin">Back to top</a></p>
