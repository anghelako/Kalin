# Kalin approved release edits — verification

Date: 2026-12-05 (Asia/Manila). Branch: main. Only recommended items were approved. No commit, push, tag, merge, rebase, branch/ref change or live service operation was performed.

## Completed and deferred

Completed FIN-01, FIN-02, FIN-03, FIN-05, FIN-06, FIN-07 and FIN-11 to the extent possible offline. FIN-09 and FIN-10 required no changes. FIN-04 (package/test command) and FIN-08 (source recovery) were ASK items and remain deferred. No package manifest, dependencies, lockfile, tests, migrations or AI source were added.

No files were moved or deleted. Backup: ../KALIN_ARCHIVE_20261205/ contains README.md and .gitignore as they stood before Phase 2. Two files were verified by count, byte size and SHA-256 before edits. .gitignore includes the Phase 1 .finalize exclusion in that backup. Untracked Supabase CLI metadata remains on disk and is now ignored.

## Tests and release checks

- JavaScript syntax: 10/10 files passed node --check. No application JavaScript was edited.
- Retained suites: attempted required command; exit 1, both files absent. No other pure-JS suites exist. npm test is unavailable until approved authoritative test recovery.
- Page metadata: 7/7 passed (lang, title, charset, viewport, favicon).
- Local HTML/CSS/Markdown file links: 138 checked, 0 missing. External URLs and dynamic runtime paths were not exercised.
- AGENTS.md: 23 lines. README.md, AGENTS.md and docs/DATABASE.md are not ignored.
- index.html contains only static metadata and fallback link; no scripts. Auth pages, auth JavaScript, css/login.css, AI and all application code have no Git diff.
- No archived/removed paths need reference cleanup because nothing was archived or removed. Existing browser hints naming absent SQL remain unchanged and are documented as historical. Test-path references are intentionally retained and explicitly marked absent.
- Existing text files were not mass-normalized. New text and edited README/.gitignore use LF; .gitattributes governs future Git normalization.
- No migrations exist in this checkout. Docs explicitly describe browser expectations, not certified schema/policies or applied history.

## Final privacy scan

Text scans of the final publication tree used the Phase 1 secret/privacy categories. Values are not included. Binary media was not OCR-inspected. Names/phone patterns are heuristic. Ignored CLI metadata was scanned during Phase 1 and was not changed. All-ref scan results remain in PLAN.md: 47 commits, 340 unique blobs; refs were unchanged.

| Location | Category | Count |
|---|---|---:|
| js/supabase.js:4 | browser service_role | 1 |
| login.html:51 | email candidate | 1 |
| login.html:151 | email candidate | 2 |
| login.html:160 | email candidate | 2 |

Allowed public publishable key: js/supabase.js:7, count 1.

The service_role browser match is a prohibition in a source comment, not a credential. Email matches are login UI examples, with values withheld. No secret-key prefix, JWT-shaped token, AIza key, private-key marker, configured phone pattern or token-bearing URL was detected. .env files in publication tree: 0. Historical name/email candidates need owner review; no history rewrite or auth placeholder changes were performed.

## Final publication tree

30 files; 362231 bytes. The tree below includes tracked files and proposed new untracked publication files. It excludes .git, ignored CLI state and .finalize audit material. Nothing has been staged or committed.

| Path | Bytes |
|---|---:|
| .gitattributes | 72 |
| .gitignore | 148 |
| AGENTS.md | 1930 |
| README.md | 6945 |
| calendar.html | 6914 |
| circle.html | 11039 |
| css/calendar.css | 11444 |
| css/circle.css | 10970 |
| css/dashboard.css | 19230 |
| css/login.css | 13710 |
| css/pharmacy.css | 9786 |
| dashboard.html | 7287 |
| docs/DATABASE.md | 5296 |
| docs/OPERATIONS.md | 5074 |
| images/favicon.png | 14391 |
| images/kalin-logo.png | 64270 |
| index.html | 382 |
| js/calendar.js | 24005 |
| js/circle.js | 28115 |
| js/dashboard.js | 27171 |
| js/login.js | 8273 |
| js/medication.js | 21244 |
| js/pharmacy-core.js | 7061 |
| js/pharmacy.js | 20876 |
| js/reset-password.js | 3608 |
| js/supabase.js | 863 |
| js/todo.js | 9207 |
| login.html | 8293 |
| pharmacy.html | 9892 |
| reset-password.html | 4735 |

Largest files: images/kalin-logo.png (64270 bytes); js/circle.js (28115 bytes); js/dashboard.js (27171 bytes); js/calendar.js (24005 bytes); js/medication.js (21244 bytes).

## Remaining limits

Regression coverage is unavailable and backend source is missing. Browser behavior/layout, live database/RLS/grants, RPC concurrency and stock accounting, AI/provider processing, hosting, auth redirects and external CDN availability were not tested. Static checks do not establish release readiness for real care data. See README.md and docs/ for the same limitations.

## Owner Git commands

These commands were not run. Review unresolved source/test/privacy gaps before publishing. origin exists and no v1.0.0 tag exists locally. main is already the release branch; no Forge merge is proposed. A remote tag collision or non-fast-forward push is not checked; do not force either operation.

```sh
git add -- .gitignore .gitattributes index.html README.md AGENTS.md docs/DATABASE.md docs/OPERATIONS.md
git commit -m "Prepare static release files and document verification gaps"
git push origin main
git tag v1.0.0
git push origin v1.0.0
```
