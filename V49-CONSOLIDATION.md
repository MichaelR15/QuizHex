# QuizHex V49 — Consolidation and integration

Status: development candidate, not deployed. The V48 feature set, six themes, bilingual content, purple-and-gold styling and flat Conquest tiles are retained. No new paid functionality or game modes are introduced.

## Architecture
- `public/index.html` is a 4,955-byte shell; `public/core.css` and `public/core.js` hold the existing styles and core client logic. Existing mode-specific assets remain separate. This makes static resources independently cacheable; it is not a claim that total first-visit bytes fell by 99%. Further decomposition of the core client remains desirable.
- `api/game.js` is 34,510 bytes; original legacy question data is now in dedicated JSON files, alongside the existing official question-bank files. Original question and pack ordering is retained. This separates content maintenance from gameplay logic.
- `scripts/build.mjs` builds assets from the current source without replaying historical patches. Archived patch scripts are historical reference only. `scripts/test-all.mjs` runs the existing JavaScript regression suites plus the V49 consolidation test. Old tests needing the inline page use `test-fixtures/current-html.mjs`.
- Missing generated real-world geography is explicitly rejected; fictional and custom maps can still be used without inventing geographical boundaries. The production build requires the full generated assets.

## Shared gameplay infrastructure
- `lib/match-completion.js` centralises server-authoritative completion, account-generation validation, receipt idempotency, eligible career and reward recording across Classic, Arcade, Conquest and Interactive Arena. Eligible rewards share a five-match daily cap; Classic's existing statistics are not counted twice.
- Completion is attempted from persisted finished-room state, including retry opportunities on finished state requests. Existing manual career claims remain a recovery path. Old room records without account links cannot always be automatically migrated. There is no background worker; a match must be authoritatively completed by the server.
- Conquest distinguishes attempted and missed questions; idle matches cannot earn progression. Shared bounded command parsing and room/identity helpers reduce duplicated validation. Exact HTTPS preview origins can be configured with `QUIZHEX_ALLOWED_ORIGINS` (no wildcards).
- Existing distinct game-rule engines are deliberately retained. The shared services do not constitute a full rewrite or universal question-format integration.

## UI
The V47 navigation and catalogue structure are retained, with improved coarse-pointer settings controls and clearer signed-in progression information. Guest-only irrelevant claim prompts are suppressed. English/German strings remain supported.

## Verification
- 23 of 48 JavaScript suites passed; 25 blocked by missing npm packages or generated geography. No assertion failures in the runnable JavaScript suites. Targeted V49 tests cover all four game families, concurrent duplicate claims, legacy receipts, missed/idle participation, rematches, shared daily cap, generation checks, request parsing and explicit preview origins.
- 64 layout checks across 16 screens and four configurations passed with no overflow above 2 px and no uncaught page errors. Chromium harness inlines current separated assets and mocks network APIs; it does not establish production caching or authenticated integration.
- Syntax checks: 112 active JavaScript files passed (before final small map change, which was separately syntax checked). V46 Python browser pack smoke test passed. Historical pack tests that assumed older packs would always remain the final catalogue entries have been corrected to check relative order; not all have been rerun.
- The full production build failed closed because npm dependencies could not be retrieved in this environment. The release cannot be certified or deployed from these tests alone.

## Build and release instructions
Use Node 24 in a clean checkout. Run `npm install`, then `npm run check`. This generates geographical and vendor assets and runs the complete JavaScript regression list. Do not run archived patch scripts. A dependency lockfile should be generated and retained after the first successful install. Deploy to an isolated preview only after the checks succeed, with separate test storage and appropriately configured authentication; do not load-test live production without authorisation. Production remains unchanged.

## Remaining release gates
Dependency-enabled build and complete regression suite; real authenticated multi-device concurrency and reconnects; preview OAuth; real-world geography and WebGL; full accessibility and contrast review; load testing; source-by-source verification of questions and independent German translation review; further modularisation of legacy client/game rules. No claim is made that every bug has been fixed or all partial roadmap features are finished.
