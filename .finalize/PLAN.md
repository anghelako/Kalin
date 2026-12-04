# Kalin release readiness — Phase 1

Date: 2026-12-05 (Asia/Manila). Branch: main per explicit owner override. AI decision: keep-as-is. No live service contacted; no application files or Git refs changed.

## Baseline

25 tracked files. Only untracked file: supabase/.temp/linked-project.json, excluded from the inventory as requested and preserved. Contrary to the assumption, .temp is not currently ignored. Its contents were never printed. README.md is tracked but matches an existing README.md ignore rule. No tests/, docs/, supabase/migrations/, supabase/functions/, js/home.js or filesystem AGENTS.md exist. Supplied AGENTS instructions still apply.

## Complete inventory

| Path | Bytes | Git state | References (path:line, no content) | Verdict |
|---|---:|---|---|---|
| .gitignore | 78 | tracked | Root/project convention; no text references | PUBLISH |
| README.md | 18781 | tracked | Root/project convention; no text references | PUBLISH |
| calendar.html | 6914 | tracked | README.md:24, README.md:25, circle.html:29, dashboard.html:27, js/circle.js:56, js/circle.js:63, js/circle.js:616, pharmacy.html:29 | PUBLISH |
| circle.html | 11039 | tracked | README.md:24, README.md:26, README.md:28, README.md:64, css/pharmacy.css:2, js/dashboard.js:205, js/pharmacy-core.js:1, js/pharmacy.js:22, js/pharmacy.js:80 | PUBLISH |
| css/calendar.css | 11444 | tracked | README.md:25, calendar.html:13 | PUBLISH |
| css/circle.css | 10970 | tracked | README.md:26, README.md:27, README.md:146, circle.html:13, css/dashboard.css:748, css/pharmacy.css:2, pharmacy.html:13 | PUBLISH |
| css/dashboard.css | 19230 | tracked | README.md:23, README.md:103, README.md:146, calendar.html:12, circle.html:12, css/circle.css:1, css/pharmacy.css:2, dashboard.html:12, pharmacy.html:12 | PUBLISH |
| css/login.css | 13710 | tracked | README.md:20, README.md:113, calendar.html:11, circle.html:11, css/circle.css:1, css/dashboard.css:1, css/dashboard.css:586, css/pharmacy.css:2, dashboard.html:11, login.html:11, pharmacy.html:11, reset-password.html:11 | PUBLISH |
| css/pharmacy.css | 9786 | tracked | README.md:27, README.md:146, circle.html:14, pharmacy.html:14 | PUBLISH |
| dashboard.html | 7287 | tracked | README.md:23, README.md:104, calendar.html:18, calendar.html:24, circle.html:19, circle.html:25, circle.html:46, js/circle.js:24, js/circle.js:822, js/dashboard.js:69, js/dashboard.js:254, js/pharmacy.js:22, js/supabase.js:9, pharmacy.html:19, pharmacy.html:25, pharmacy.html:46 | PUBLISH |
| images/favicon.png | 14391 | tracked | calendar.html:7, circle.html:7, dashboard.html:7, login.html:7, pharmacy.html:7, reset-password.html:7 | PUBLISH |
| images/kalin-logo.png | 64270 | tracked | calendar.html:19, circle.html:20, dashboard.html:18, login.html:20, pharmacy.html:20, reset-password.html:20 | PUBLISH |
| js/calendar.js | 24005 | tracked | README.md:25, README.md:100, README.md:132, calendar.html:167, js/dashboard.js:89, js/dashboard.js:95, js/pharmacy-core.js:2 | PUBLISH |
| js/circle.js | 28115 | tracked | README.md:26, README.md:29, README.md:78, README.md:100, circle.html:270, js/dashboard.js:172, js/medication.js:3, js/medication.js:531, js/pharmacy-core.js:2 | PUBLISH |
| js/dashboard.js | 27171 | tracked | README.md:24, README.md:65, README.md:100, README.md:101, README.md:102, README.md:105, README.md:132, calendar.html:166, circle.html:266, dashboard.html:173, js/calendar.js:25, js/circle.js:1, js/medication.js:3, js/pharmacy-core.js:2, js/pharmacy-core.js:3, js/pharmacy.js:2, pharmacy.html:221 | PUBLISH |
| js/login.js | 8273 | tracked | README.md:20, login.html:171 | PUBLISH |
| js/medication.js | 21244 | tracked | README.md:29, circle.html:268, js/circle.js:637 | PUBLISH |
| js/pharmacy-core.js | 7061 | tracked | README.md:28, README.md:140, circle.html:267, js/medication.js:3, js/pharmacy.js:2, pharmacy.html:222 | PUBLISH |
| js/pharmacy.js | 20876 | tracked | README.md:27, pharmacy.html:242 | PUBLISH |
| js/reset-password.js | 3608 | tracked | README.md:21, reset-password.html:103 | PUBLISH |
| js/supabase.js | 863 | tracked | README.md:13, README.md:22, README.md:39, calendar.html:164, calendar.html:165, circle.html:264, circle.html:265, dashboard.html:171, dashboard.html:172, login.html:169, login.html:170, pharmacy.html:219, pharmacy.html:220, reset-password.html:101, reset-password.html:102 | PUBLISH |
| js/todo.js | 9207 | tracked | README.md:30, circle.html:269 | PUBLISH |
| login.html | 8293 | tracked | README.md:9, README.md:20, js/dashboard.js:9, js/dashboard.js:39, reset-password.html:52, reset-password.html:93 | PUBLISH |
| pharmacy.html | 9892 | tracked | README.md:27, README.md:28, css/pharmacy.css:2, js/medication.js:427, js/medication.js:546, js/pharmacy-core.js:1, js/pharmacy.js:1 | PUBLISH |
| reset-password.html | 4735 | tracked | README.md:21, js/supabase.js:10 | PUBLISH |

25 files; 361243 bytes. No ARCHIVE/DELETE candidates. SHA-256 exact duplicate groups: 0. Generated .finalize/PLAN.md is excluded from publication.

## Secrets and privacy

Text scans include working tree including CLI metadata, and every unique reachable Git blob via rev-list --all / rev-list --objects --all / cat-file --batch. No refs were mutated. No values are reproduced. JWT anon role was checked internally; allowed public browser key is classified separately. service_role in SQL/docs/Edge Function code is allowed. Names/phones are heuristic candidates, not proof; binaries were not OCR-scanned. Commit metadata was not treated as application data.

### Working tree

| Location | Category | Count | Classification |
|---|---|---:|---|
| js/supabase.js:4 | browser service_role | 1 | Review candidate; contents withheld |
| login.html:51 | email candidate | 1 | Review candidate; contents withheld |
| login.html:151 | email candidate | 2 | Review candidate; contents withheld |
| login.html:160 | email candidate | 2 | Review candidate; contents withheld |

### All Git refs

47 reachable commits; 340 unique blobs; 2 binary blobs skipped. Each historical row identifies one representative path and blob prefix; identical versions are not counted per commit.

| Location | Category | Count | Classification |
|---|---|---:|---|
| e43d87ed3d72 js/supabase.js:4 | browser service_role | 1 | Review candidate; contents withheld |
| 8dec6e651d97 login.html:51 | email candidate | 1 | Review candidate; contents withheld |
| 8dec6e651d97 login.html:151 | email candidate | 2 | Review candidate; contents withheld |
| 8dec6e651d97 login.html:160 | email candidate | 2 | Review candidate; contents withheld |
| 5efeaad6a71b login.html:51 | email candidate | 1 | Review candidate; contents withheld |
| 5efeaad6a71b login.html:151 | email candidate | 2 | Review candidate; contents withheld |
| 5efeaad6a71b login.html:160 | email candidate | 2 | Review candidate; contents withheld |
| 902c42a3ebb5 supabase/tests/batch_c_browser.mjs:29 | email candidate | 1 | Review candidate; contents withheld |
| 902c42a3ebb5 supabase/tests/batch_c_browser.mjs:54 | email candidate | 1 | Review candidate; contents withheld |
| 902c42a3ebb5 supabase/tests/batch_c_browser.mjs:18 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 902c42a3ebb5 supabase/tests/batch_c_browser.mjs:26 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 902c42a3ebb5 supabase/tests/batch_c_browser.mjs:55 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 6a0c1f5a4c22 supabase/tests/batch_c_handoff.test.mjs:12 | email candidate | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:224 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:266 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:306 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 78b26c7d591a tests/batch-b-frontend.test.cjs:473 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 3e21762e50f8 supabase/tests/batch_c_handoff.test.mjs:12 | email candidate | 1 | Review candidate; contents withheld |
| 416e5ca810ae js/supabase.js:4 | browser service_role | 1 | Review candidate; contents withheld |
| 2b78d79fe100 login.html:59 | email candidate | 1 | Review candidate; contents withheld |
| 2b78d79fe100 login.html:159 | email candidate | 2 | Review candidate; contents withheld |
| 2b78d79fe100 login.html:168 | email candidate | 2 | Review candidate; contents withheld |
| 367efe2e3608 supabase/tests/batch_c_browser.mjs:29 | email candidate | 1 | Review candidate; contents withheld |
| 367efe2e3608 supabase/tests/batch_c_browser.mjs:54 | email candidate | 1 | Review candidate; contents withheld |
| 367efe2e3608 supabase/tests/batch_c_browser.mjs:18 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 367efe2e3608 supabase/tests/batch_c_browser.mjs:26 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 367efe2e3608 supabase/tests/batch_c_browser.mjs:55 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:258 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:300 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:340 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:818 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e776f1b30751 tests/batch-b-frontend.test.cjs:971 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 705ad033a536 login.html:55 | email candidate | 1 | Review candidate; contents withheld |
| 705ad033a536 login.html:155 | email candidate | 2 | Review candidate; contents withheld |
| 705ad033a536 login.html:164 | email candidate | 2 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:233 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:275 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:315 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:482 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7ae8bd71b44 tests/batch-b-frontend.test.cjs:635 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:233 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:275 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:315 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:482 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc1455884b48 tests/batch-b-frontend.test.cjs:635 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:231 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:273 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:313 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:480 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1e79d3415f90 tests/batch-b-frontend.test.cjs:633 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 8fbcad27ada4 supabase/tests/batch_c_browser.mjs:29 | email candidate | 1 | Review candidate; contents withheld |
| 8fbcad27ada4 supabase/tests/batch_c_browser.mjs:54 | email candidate | 1 | Review candidate; contents withheld |
| 8fbcad27ada4 supabase/tests/batch_c_browser.mjs:18 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 8fbcad27ada4 supabase/tests/batch_c_browser.mjs:26 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 8fbcad27ada4 supabase/tests/batch_c_browser.mjs:55 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:223 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:265 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:305 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| bc4b44ff7b69 tests/batch-b-frontend.test.cjs:472 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e6d4c8f189f6 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e6d4c8f189f6 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e6d4c8f189f6 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e6d4c8f189f6 tests/batch-b-frontend.test.cjs:198 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e6d4c8f189f6 tests/batch-b-frontend.test.cjs:240 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| e6d4c8f189f6 tests/batch-b-frontend.test.cjs:280 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7b3ff47eee1 tests/batch-b-frontend.test.cjs:9 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7b3ff47eee1 tests/batch-b-frontend.test.cjs:10 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7b3ff47eee1 tests/batch-b-frontend.test.cjs:11 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7b3ff47eee1 tests/batch-b-frontend.test.cjs:187 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7b3ff47eee1 tests/batch-b-frontend.test.cjs:229 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| f7b3ff47eee1 tests/batch-b-frontend.test.cjs:269 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 7c24343e71e8 docs/VERIFY.md:191 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 7c24343e71e8 docs/VERIFY.md:193 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 7c24343e71e8 docs/VERIFY.md:194 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 0c15893b51a0 supabase/tests/batch_a_hardening.sql:281 | sample full-name candidate (heuristic) | 1 | Review candidate; contents withheld |
| 1bc75c74292c login.html:51 | email candidate | 1 | Review candidate; contents withheld |
| 1bc75c74292c login.html:151 | email candidate | 2 | Review candidate; contents withheld |
| 1bc75c74292c login.html:160 | email candidate | 2 | Review candidate; contents withheld |
| a42ec9d82485 login.html:47 | email candidate | 1 | Review candidate; contents withheld |
| a42ec9d82485 login.html:81 | email candidate | 1 | Review candidate; contents withheld |

Allowed publishable-key locations/counts: js/supabase.js:7 (1).

## Release checks

### Entry point and page metadata

- index.html: MISSING
- .gitattributes: MISSING
- package.json: MISSING

| Page | lang | title | charset | viewport | favicon |
|---|---|---|---|---|---|
| calendar.html | PASS | PASS | PASS | PASS | PASS |
| circle.html | PASS | PASS | PASS | PASS | PASS |
| dashboard.html | PASS | PASS | PASS | PASS | PASS |
| login.html | PASS | PASS | PASS | PASS | PASS |
| pharmacy.html | PASS | PASS | PASS | PASS | PASS |
| reset-password.html | PASS | PASS | PASS | PASS | PASS |

### Static paths

62 local HTML href/src and CSS url targets checked; 0 missing. 26 external targets not contacted; 1 fragment-only targets excluded from file checks. Dynamic URLs require runtime validation.

### Missing source and documentation references

- README.md:30 → supabase/todo_setup.sql
- README.md:31 → supabase/pharmacy_setup.sql
- README.md:32 → supabase/shifts_setup.sql
- README.md:33 → supabase/functions/handoff-brief/index.ts
- README.md:53 → supabase/shifts_setup.sql
- README.md:82 → supabase/functions/handoff-brief/index.ts
- README.md:88 → supabase/shifts_setup.sql
- README.md:116 → supabase/shifts_setup.sql
- README.md:123 → supabase/todo_setup.sql
- README.md:127 → supabase/circles_join_setup.sql
- README.md:137 → supabase/pharmacy_setup.sql
- js/calendar.js:123 → supabase/shifts_setup.sql
- js/dashboard.js:93 → supabase/circles_join_setup.sql
- js/dashboard.js:699 → supabase/circles_join_setup.sql
- js/pharmacy-core.js:22 → supabase/pharmacy_setup.sql
- js/pharmacy-core.js:165 → supabase/pharmacy_setup.sql
- js/todo.js:28 → supabase/todo_setup.sql

### Browser diagnostics and placeholders

| File | console.log | debugger | alert lines | confirm lines | prompt lines | TODO/FIXME lines |
|---|---:|---:|---|---|---|---|
| js/calendar.js | 0 | 0 | 0 | 218 | 0 | 0 |
| js/circle.js | 0 | 0 | 819 | 806 | 0 | 0 |
| js/dashboard.js | 0 | 0 | 72, 80 | 0 | 0 | 0 |
| js/login.js | 0 | 0 | 0 | 0 | 0 | 0 |
| js/medication.js | 0 | 0 | 0 | 143 | 0 | 0 |
| js/pharmacy-core.js | 0 | 0 | 0 | 0 | 0 | 0 |
| js/pharmacy.js | 0 | 0 | 270 | 255 | 0 | 0 |
| js/reset-password.js | 0 | 0 | 0 | 0 | 0 | 0 |
| js/supabase.js | 0 | 0 | 0 | 0 | 0 | 0 |
| js/todo.js | 0 | 0 | 0 | 106 | 0 | 0 |

TODO/FIXME outside browser JS: none.
Notifications/profile placeholders: js/dashboard.js:72 and :80. Other confirms guard destructive actions and alerts display errors; retain all under no behavior changes. js/circle.js:630–640 is the medication component fallback, not a missing implemented card.

### File sizes and line endings

| File | Bytes | Ending style |
|---|---:|---|
| .gitignore | 78 | CRLF |
| README.md | 18781 | CRLF |
| calendar.html | 6914 | CRLF |
| circle.html | 11039 | CRLF |
| css/calendar.css | 11444 | CRLF |
| css/circle.css | 10970 | CRLF |
| css/dashboard.css | 19230 | CRLF |
| css/login.css | 13710 | CRLF |
| css/pharmacy.css | 9786 | CRLF |
| dashboard.html | 7287 | CRLF |
| js/calendar.js | 24005 | CRLF |
| js/circle.js | 28115 | CRLF |
| js/dashboard.js | 27171 | CRLF |
| js/login.js | 8273 | CRLF |
| js/medication.js | 21244 | CRLF |
| js/pharmacy-core.js | 7061 | CRLF |
| js/pharmacy.js | 20876 | CRLF |
| js/reset-password.js | 3608 | CRLF |
| js/supabase.js | 863 | CRLF |
| js/todo.js | 9207 | CRLF |
| login.html | 8293 | CRLF |
| pharmacy.html | 9892 | CRLF |
| reset-password.html | 4735 | CRLF |

Files over 100 KB: none.

## Local verification

- node --check: 10/10 existing browser JS files passed. No JavaScript was changed.
- Required command attempted: node --test tests/batch-b-frontend.test.cjs supabase/tests/batch_c_handoff.test.mjs. Exit 1; both files are absent. Test suites could not run.
- No remaining pure-JS tests exist in this working tree. No packages installed.
- Not tested: browsers/layout, external CDN availability, live database, RLS/RPC correctness, Edge Functions/Gemini, hosting or deployed site.

## Scan classification and limitations

The working-tree service_role match at js/supabase.js:4 is a prohibition in a comment, not a credential. The same historical matches are comments. Email candidates in login.html:51, :151 and :160 are UI examples and require owner review only if they identify a real person; values are withheld. Auth files remain protected. Historical sample-name matches occur in test fixtures and docs; do not assume that every plausible name is a real person or that every fixture is synthetic. No privacy-driven history rewrite is authorized.

No matches were found for sb_secret_, JWT-shaped tokens, AIza keys, private-key markers, .env filenames, the configured phone pattern or token-bearing URLs in the scanned working tree or reachable blobs. This is pattern-based evidence, not a comprehensive guarantee. Public publishable keys are allowed. Binary media was inventoried but not OCR-inspected for personal data. Personal names in prose can evade field-based heuristics.

## AI inventory — keep as-is

- js/circle.js:184, :186, :198, :240–252: handoff/summary logic; functions.invoke at :241. :287–344 reads and renders the AI log and generates summaries. :347–390 handles the handoff dialog. :643–655 mounts aiLogCard.
- circle.html:53 is the handoff button; :107–122 contains the brief dialog and AI draft disclaimer.
- README.md:15 calls Gemini planned, while :33 and :67–90 describe browser AI and a backend. Browser AI exists, but supabase/functions/handoff-brief/index.ts is absent. No local home-digest, care-chat or Gemini backend exists in this checkout.
- Live deployment and configuration are unknown. Do not infer absence of deployed functionality from absent local files. Do not add, change or remove AI code.

## README claims and database/operations reconciliation

- README.md:25 describes circle placeholders, whereas js/circle.js:643–655 mounts To do, AI log, medication and open shifts. Correct the file map.
- README.md:15 conflicts with its implemented frontend AI description at :67–90. Correct wording only, keeping AI behavior frozen.
- README.md:30–33, :46–55, :82, :94 and :123–143 reference absent SQL/backend files. Distinguish missing local artifacts from unknown live state; do not fabricate applied migrations or claim they are deployed.
- README.md:75 says invites do not exist, but js/dashboard.js:436, :501–543 and :689–710 implements approval, invitation requests and membership; README.md:125–134 already documents that flow. Correct the stale bullet.
- README.md:65, :88–90 and :137 claim earlier mock/Postgres validation. No corresponding tests exist here; label historical results unreproducible from this checkout.
- README.md:88 asserts live setup/deployment state. It cannot be verified offline and conflicts with the owner's statement that live care data exists; use explicit unknown-state wording.
- README lacks release entry-point/deployment instructions, a repeatable npm test command, a license statement and links to docs/DATABASE.md and docs/OPERATIONS.md. Both docs are absent.
- No migration files exist in this working tree, including manual migrations. No task schedule, task completion, shift custom-time or shift-edit migrations exist locally to reconcile. Applied history cannot be certified here. Historical blobs include newer docs/tests; possible recovery requires a separately approved source/version. Never alter or reconstruct applied migration history from assumptions.
- No css/dark.css, js/theme.js, js/motion.js or js/home.js exist or are loaded. No stale references to those paths were found. Do not import features from earlier conversation snapshots.
- Error handling exists at js/dashboard.js:145–151 (missing relation/column), js/calendar.js:119–125 (missing setup/P0001), and js/pharmacy-core.js:162 (missing RPC). README has no complete error catalog; backend behavior cannot be certified without SQL sources. Do not invent it.
- Filesystem AGENTS.md is absent. The supplied instructions require two test suites that are also absent; restoring authoritative regression tests is separate from writing superficial cleanup tests.

## Dead code — report only

| Candidate | Classification | Static evidence / risk |
|---|---|---|
| dutyCard | SAFE candidate; retain | js/circle.js:49 is its only identifier occurrence. Render uses headerCard at :709 onward. |
| weekCard | SAFE candidate; retain | js/circle.js:60 is its only identifier occurrence. |
| membersCard | SAFE candidate; retain | js/circle.js:92 is its only identifier occurrence; it calls memberRow at :107. |
| settingsCard | SAFE candidate; retain | js/circle.js:112 is its only identifier occurrence; active UI uses settingsMenu at :139. |
| memberRow / memberName | RISKY to remove alone; retain | memberName at :67 is called at :79; memberRow at :77 is called at :107. Review the entire unreachable chain first. |
| openEdit / edit dialog | RISKY; retain | Listener at js/circle.js:119 references openEdit at :755; circle.html:73 has the dialog. |
| Schema fallbacks | RISKY; retain | js/dashboard.js:515 onward supports pre-invite schema; actual live state is unknown. |
| AI helpers | RISKY; freeze | Mounted at js/circle.js:643–655 and invokes a backend at :241. Explicit keep-as-is rule applies. |

SAFE is a static candidate classification, not permission to remove code. No dead code was removed.

## Proposed actions — approval required

Before every Phase 2 move, deletion or overwrite, copy affected existing files with relative paths into ../KALIN_ARCHIVE_20261205/ and verify counts and sizes. Stop if verification fails. This outside-workspace path may require filesystem approval. Preserve all untracked Supabase files. No Git operations, AI changes, database operations or application behavior changes are proposed.

| ID | Recommendation | Concrete proposed action |
|---|---|---|
| FIN-01 | Recommended | Extend .gitignore with all requested exclusions, including supabase/.temp/ and supabase/.branches/. Remove the README.md ignore entry; otherwise preserve existing entries. Ensure README.md, AGENTS.md and docs/DATABASE.md are not ignored. Keep CLI metadata intact. |
| FIN-02 | Recommended | Add .gitattributes with LF text normalization and binary png/jpg/ico rules. Do not mass-rewrite files or migrations. |
| FIN-03 | Recommended | Add root index.html redirect to login.html with a fallback link, no scripts, full metadata and favicon. |
| FIN-04 | ASK; blocked | Add private dependency-free package.json and optional check script only after authoritative pure-JS tests are restored. The requested node --test tests/ command would fail now; do not advertise an empty suite as passing. |
| FIN-05 | Recommended | Correct and shorten README to match this checkout, including historical test caveats, static hosting/auth URL configuration, public-key/RLS security note and All rights reserved. Preserve AI scope and code. Describe npm test as unavailable until FIN-04 is resolved. |
| FIN-06 | Recommended with limitation | Add docs/DATABASE.md and docs/OPERATIONS.md from evidenced code contracts. Explicitly mark missing SQL/migrations/backend, unreproducible tests and unknown live state. Do not fabricate migration coverage or deployment claims. |
| FIN-07 | Recommended | Add filesystem AGENTS.md reflecting supplied rules and release restrictions in about 40 lines. Preserve required test command and note missing suites. main is the release branch. |
| FIN-08 | ASK; authoritative source needed | Identify an owner-approved version/source for missing tests, SQL, migrations and backend. Read-only history contains newer artifacts, but no restoration is authorized. Applied migrations and AI remain protected. No live access or history rewrite. |
| FIN-09 | No action | All six pages pass required metadata checks. No broken static HTML/CSS paths, console.log or debugger statements. Keep auth files and css/login.css unchanged. |
| FIN-10 | No action | No archive/delete candidates. Preserve .temp and any later-discovered untracked Supabase work. |
| FIN-11 | Required after approved changes | Repeat syntax, restored pure-JS tests, static paths, redacted privacy scans, status/diff and final tree/size report. Clearly report absent suites and untested browsers/live database/hosting. |

Wait for approved: <IDs> or approve all recommended. ASK items are not covered by recommended approval. Phase 2 has not begun.

