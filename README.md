# Kalin

Kalin is a care coordination app for families. Signed-in members share care tasks, shift coverage, notes, medication schedules, and pharmacy inventory within a circle.

## Run locally

Open the repo in VS Code and serve it with Live Server on [http://127.0.0.1:5500](http://127.0.0.1:5500). Open [login.html](login.html) through the server. Never open the pages with the file URL scheme. There is no build step.

The frontend uses static HTML, CSS, vanilla JavaScript, and the pinned Supabase JS client loaded from a CDN. Supabase provides Auth, Postgres with row-level security (RLS), and Deno Edge Functions. Opening the app can connect to the Supabase project configured in the browser client. Use an approved test environment and synthetic accounts for interactive testing.

## File map

| Area | Files |
| --- | --- |
| Auth | [login.html](login.html), [reset-password.html](reset-password.html), [js/login.js](js/login.js), [js/reset-password.js](js/reset-password.js), [js/supabase.js](js/supabase.js) |
| Home and shared app shell | [dashboard.html](dashboard.html), [js/dashboard.js](js/dashboard.js) for session, circles, joins and shared helpers, [js/shell.js](js/shell.js) for navigation details, [js/home.js](js/home.js) for Home and the notification feed, [js/kalin-time.js](js/kalin-time.js) for the shared clock |
| Circles and schedule | [circles.html](circles.html) and [js/circles.js](js/circles.js) for the list, [circle.html](circle.html) and [js/circle.js](js/circle.js) for circle detail, [js/todo.js](js/todo.js) for tasks, [calendar.html](calendar.html) and [js/calendar.js](js/calendar.js) for shifts |
| Pharmacy | [pharmacies.html](pharmacies.html) and [js/pharmacies.js](js/pharmacies.js) for the circle picker, [pharmacy.html](pharmacy.html) and [js/pharmacy.js](js/pharmacy.js) for per-circle inventory, [js/pharmacy-core.js](js/pharmacy-core.js) and [js/medication.js](js/medication.js) for shared care logic and the circle medication panel |
| Styles | [css/app-ui.css](css/app-ui.css) layers the shared app layout over the page-specific styles in [css/](css/) |
| Database and Edge | [Migrations](supabase/migrations/), [handoff-brief](supabase/functions/handoff-brief/), [shared preview module](supabase/functions/_shared/handoff-content.mjs), and the retired [home-digest](supabase/functions/home-digest/index.ts) endpoint, which returns HTTP 410 |
| Tests | [Frontend](tests/batch-b-frontend.test.cjs), [mock Edge](supabase/tests/batch_c_handoff.test.mjs), and [mock browser](supabase/tests/batch_c_browser.mjs) |

## Current status

- Auth supports sign-up, sign-in, sign-out, and password reset. Owners can share invite codes and approve or decline join requests. Members can leave and owners can delete their circles.
- Home shows Today’s brief, care alerts, progress, activity, and join requests. The bell opens an in-app notification feed. The brief is computed from care data in the browser. Time-sensitive Home sections update on the Manila clock.
- Owners can create and delete calendar shifts. Members can claim or release a shift before it starts. Circles show on-duty and open shifts. Tasks and Add note are available from circle detail.
- Per-circle pharmacy supports medicine inventory, stock adjustments, and history. The circle medication panel supports schedules, dose recording, and Undo subject to server permissions.
- The AI log shows saved drafts. Handoff brief and Generate summary require circle consent and deployment enablement. The user reviews the minimized notes before sending. Keep the deployment off until the owner completes the rollout checklist.
- Still missing are a standalone notes list and delete UI, shift editing and swaps, push notifications, ownership transfer, and a reachable Edit circle action. The owner edit handler and dialog exist without a live opener. Per-circle pharmacy polish is unfinished.

## Known risks and unverified behavior

- The retained Node suites use mocks. The browser harness also uses a mock client and requires Playwright and Chromium. Production Auth, CORS, RLS behavior with real accounts, provider billing, and AI secret presence need owner verification.
- Notes may still contain identifying details after minimization. The AI output filter can miss indirect advice. Keep rollout tests synthetic and review the full preview.
- The Circle tab links to [circles.html](circles.html). The Pharmacy tab links to [pharmacies.html](pharmacies.html) where enabled. Home and Calendar still show a disabled Pharmacy tab.

## Rules and Gotchas

- Never expose service-role credentials or any secret in browser code. Render user text with `textContent` and use `createElement` or the existing `el()` helper. Use HTML insertion only for fixed markup.
- Enable RLS for every new table and add explicit policies and grants. Revoke function `EXECUTE` from `PUBLIC` in the same migration and grant only the intended roles.
- Classic scripts on a page share a global scope. Prefix new globals and wrap page code in an IIFE where practical. Reuse `client`, `currentUser`, `window.kalinReady`, `el`, `colorFor`, `loadCircles`, and `circles` from the shared bootstrap. Wait for `window.kalinReady` before making authenticated page requests.
- Dialog CSS and JavaScript depend on element IDs. Preserve script-used IDs and check ID-based selectors before renaming markup.
- Use `colorFor` for circle colors. Keep `CIRCLE_PALETTE` in the same order as the database palette in `next_circle_color`.
- Use [js/kalin-time.js](js/kalin-time.js) for browser shift and dose time decisions. It uses the shared Manila clock with one background server offset measurement per authenticated page load. Database rules remain authoritative.
- Serve [the shared Handoff preview module](supabase/functions/_shared/handoff-content.mjs) at its existing relative path with a JavaScript content type when publishing the static site.

## Verification and operations

```sh
node --test tests/batch-b-frontend.test.cjs supabase/tests/batch_c_handoff.test.mjs
```

Run `node --check` for each changed JavaScript file. See [Database](docs/DATABASE.md) for schema, RLS, and RPC contracts and [Operations](docs/OPERATIONS.md) for migrations, deployment, and owner smoke tests.
