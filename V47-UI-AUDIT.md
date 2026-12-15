# QuizHex V47 — Interface consolidation

**Baseline:** V46.0.0 source archive. **Release:** V47.0.0 source candidate. **Deployment:** not performed.

## Scope and method

Reviewed the accumulated frontend HTML, CSS and UI modules, then compared the original and refined application in headless Chromium at 1440×900, 390×844 and 320×700. Each pass exercised 16 menu and dialog surfaces. APIs and storage were simulated for these UI tests, with actual frontend JavaScript and CSS loaded. A separate interaction pass exercised quiz library, Studio import and editing, map editor sharing, career and reward screens, Classic, Arcade and Interactive Arena, and German/light-theme layouts. This is a broad UI audit, not exhaustive testing of every possible game, account, theme, or network state.

## Findings and remedies

| Priority | Finding | Action |
|---|---|---|
| High | Play screen mixed game launch, career, rewards, creation, public-room and progress controls into one long page. | Separate game modes, multiplayer, solo/daily; relocate account progress to Profile and creation to Discover. Keep the existing action handlers. |
| High | Discover displayed all 41 official packs and 131 visible buttons at once; 127 were under 40px tall at 390px viewport. | Show 12 packs initially, expandable in batches of 12, topic category filter, retain existing search and pack selection, improve card actions and touch sizing. |
| High | Desktop Play exceeded the viewport horizontally by 71px. | Correct layout widths, min-width rules and responsive grids. |
| High | Main join field allowed six characters but mode-prefixed room codes require eight. | Allow optional prefixes, Enter-to-join, strip Classic prefix while preserving password, use existing hub resolver for other supported prefixes, include Interactive invites. |
| High | Conquest setup duplicated its heading and prominently presented specialist settings. | Compact main setup; fold advanced world, campaign, terrain, victory and room-browse controls. Preserve original options and renderers. |
| Medium | Mobile header, room tabs and forms had dense controls and avoidable wrapping. | Compact header Options, responsive tab layouts, consistent field and button widths. |
| Medium | Room quiz-pack voting grew with the entire library. | Bound the list height, make it scrollable without removing search or options. |
| Medium | Studio repeated generic Open controls. | Add a distinct accessible name for each tool. |
| Medium | Settings duplicated the Personalisation heading and had an unlabeled text-size select. | Rename duplicate heading Visual effects and label the select. Fold installation/tutorial tools. |
| Medium | Interactive Arena described nine formats after expansion to eleven. | Correct the description and fold the format catalogue. |
| Medium | Dialog sizes and headings differed between modules, and close controls lacked consistent names. | Shared responsive constraints, title associations, close labels, wrapping, focus styling, and touch sizing. |
| Medium | Release announcements interrupted navigation. | Make release information available on demand rather than automatically opening the release dialog. |
| Medium | Admin tab appeared for guests. | Hide guest admin entry; leave server access control intact. |
| Medium | Moving asynchronously attached career/reward cards could make older modules reinsert duplicates. | Guard attachment against the whole landing page and reconcile late arrivals. |
| Medium | New keyboard navigation conflicted with existing keyboard handler during development. | Retain the established handler, add tab/panel relationships and synchronized tab indices only. Verified single-step ArrowRight. |

Design decisions: retain the existing violet/gold arcade identity, existing themes, typography, illustrations, game engines and flat hex tiles. Avoid a new dashboard or extra screen. Prefer progressive disclosure and relocating controls to deleting features. Keep advanced controls available. No changes to monetisation, game rules, scoring, question banks or backend persistence. Existing role-based account access is not redesigned.

## Before and after measurements

All heights below are scroll heights in CSS pixels of the sampled home or dialog element, not the visible viewport height. Reduced motion and representative guest state were used. These are layout measurements, not page-load or FPS benchmarks.

| Surface | Viewport | Before | After |
|---|---:|---:|---:|
| Play | 1440px | 3247 | 1622 |
| Play | 390px | 3462 | 2096 |
| Discover | 1440px | 4881 | 1376 |
| Discover | 390px | 6643 | 1893 |
| Discover | 320px | 12013 | 2740 |
| Conquest setup | 390px | 1759 | 1166 |
| Discover visible buttons | 390px | 131 | 42 |
| Discover buttons below 40px tall | 390px | 127 | 0 |
| Horizontal overflow cases (over 2px) | 48 sampled layouts | 1 | 0 |
| Unlabeled visible input/select instances | 48 sampled layouts | 3 | 0 |

Profile grows intentionally because career and rewards now belong there. The initial library is shorter because of pagination, not because packs were removed.

## Verification

Menu sweep: Play, Discover, Profile, Settings, player settings, Conquest setup, Arcade catalogue, Interactive Arena setup, multiplayer hub, Quiz Studio, guest career, guest rewards, Help & feedback, map editor, presentation settings, Free plan. 16 × 3 viewport sizes = 48 layouts; all passed horizontal-fit check after refinement, no page errors in this sweep.

Additional interaction/layout pass (21 recorded screens): Studio source and editor; map editor; career Mastery/Ranks; reward Shop/Season; Classic lobby/Rules/Builder/question/results/review; Arcade duel question/results; Interactive question/reveal; German home/library; German light library/settings. Also verified pagination, category and search filtering, pack selection, keyboard tab navigation, actual local JSON import and editing, map share-code generation, prefixed Classic room join with mocked server, Arcade answer and Interactive answer/reveal. Zero page errors. Authenticated career/rewards state was simulated. No real multiplayer sessions or real database transactions took place.

- Modified JavaScript and new Node regression test: syntax checks passed.
- V47 patch reset/reapply and repeated apply: verified byte-identical output for main HTML, hub, career, progress and UI JS.
- Existing V36 Arcade engine and V39 progression suites passed.
- V40 career engine suite blocked by missing generated Conquest geography module.
- Added `test-ui-v47.mjs` to the normal build and `npm run test:ui`. Its equivalent local browser checks ran using system Chromium/Python Playwright. The npm-based test runner itself was not executed because its dependencies are unavailable.

## Remaining release blockers

- Complete npm install/build and all historical regression suites need to run in a dependency-enabled environment. Generated geography, emoji/icon and other asset verification is incomplete.
- Live authenticated accounts, real multiplayer, all Conquest gameplay/renderers, actual AI/website/PDF processing, offline/PWA installation and cross-device browser testing are not independently verified.
- Full accessibility/contrast audit across all six themes, screen readers, keyboard-only gameplay and physical touch devices remains outstanding.
- Full state-by-state audit of active Conquest, tournament, ghost, party, collaborative and administration flows remains outstanding. Existing partial feature limitations remain.
- No deployment or production modifications performed. Last known production release was V40.

## Files changed

`v47-assets/ui-v47.js`, `v47-assets/ui-v47.css`, `public/ui-v47.js`, `public/ui-v47.css`, `patch-v47.cjs`, `test-ui-v47.mjs`, `public/index.html`, `public/hub-v351.js`, `public/career-v40.js`, `public/progress-v39.js`, `public/support-v35.js`, `lib/support.js`, `package.json`, `ROADMAP.json`, release notes and this report. V47 intentionally remains a frontend consolidation patch, not a rewrite of the historical engines.
