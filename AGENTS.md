# Working in Kalin

- Read [README Rules and Gotchas](README.md#rules-and-gotchas) before editing.
- Start with `rg` and `rg --files`. Read relevant line ranges, especially in [js/circle.js](js/circle.js), [js/dashboard.js](js/dashboard.js), and [js/home.js](js/home.js).
- Batch independent reads and shell checks. Use small patches and reuse existing helpers, IDs, and styles. Add features only when asked.
- Touch live Supabase only when the owner explicitly asks. Never read rows from application tables or print secrets. Use local mocks and synthetic data.
- Run `node --check` on every touched JavaScript file and run both retained test suites before reporting.

```sh
node --test tests/batch-b-frontend.test.cjs supabase/tests/batch_c_handoff.test.mjs
```

- Keep the report short. Include test results and what could not be tested.
