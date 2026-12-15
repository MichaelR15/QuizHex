# V41 — Presentation & Immersion (Batch 8)

Source recovered from V40 production deployment `dpl_5xvv6fJXaSgjEQKacBiFQYYxxcZm`. All 153 original source files verified against deployment SHA-1 values. No production environment variables or databases recovered or modified.

The V41 integration runs after the original build/test pipeline. `v41-assets/` contains the separate presentation module, actual V40 lifecycle adapters, scoped styles, app icons and offline page. `patch-v41.cjs` applies idempotent anchors to the generated client and keeps all existing server scoring and state rules. The legacy V40 source files remain intact except package scripts; the new build generates the updated browser assets and roadmap entry.

## Feature status
- 69: Classic introduction uses the existing first-question opening window; Conquest, Arcade and Interactive have animated lobby lineups instead of adding a timing delay to an active round. No scoring timer changes.
- 70: Result cards for verified state winners in Classic, Conquest, Arcade and Interactive, including joint winners. Correct answer counts when exposed; unavailable rank/achievement data is not invented. Ghost and solo Interactive results retain their original results UI.
- 71–72: Five environment options, four seasonal choices plus automatic seasonal accents; scoped to presentation surfaces rather than map tiles/answers.
- 73: Four localized local-practice tutorials, covering representative mechanics, not every mode or question format.
- 74–75: Existing header language/theme controls grouped, four main tabs preserved, settings and results responsive. No full redesign of existing game screens.
- 76: Existing SVG brand retained, 192/512 PNG and maskable icons added, offline-only service worker and browser installation option. No offline multiplayer or account caching.
- 77: Optional synthesized background music, default off; legacy profile sound effects remain authoritative. No autoplay without user activation.
- 78: Animated loading states for real room connection/create/join operations and module menu/lobby actions. Existing errors and deadlines preserved.

## Verification
Local Chromium at 390×844, reduced motion, loaded the generated V40 app with V41 integration, inline scripts and mocked browser storage/API responses. Passed navigation/theme controls, presentation setting, all four tutorial paths, and actual Arcade controller answer/result flow. No page errors. V36 Arcade engine and V39 rewards tests passed. Patch ran twice without duplication and all new JavaScript files passed syntax checks. Missing npm packages and DNS restriction blocked the full V40 regression build, generated geographic assets, production deployment and actual authenticated/networked sessions in the local environment. `test-presentation-v41.mjs` adds a standard browser test to the build for use with installed dependencies. No claim of full multiplayer or real-device testing.

## Build
Use Node 24, run `npm install` and `npm run build`. All historical test commands run before V41 finalisation. Vercel preview first; do not replace production until the preview and authentication checks pass. No deferred/rejected roadmap items enabled.
