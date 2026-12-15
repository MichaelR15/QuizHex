# V51 layout hotfix

Reproduced the V40 desktop launch-card overflow (the live deployment at the time of diagnosis). Full-width buttons were shrinking the text track to zero and extending beyond cards. V51 normally moves these cards into grid sections, but the original launch-card rules were unsafe when cards were attached outside those sections.

Added scoped grid-based layouts with independent icon, content and action tracks, compact desktop cards, single-column narrow mobile mode/social cards and a readable high-contrast voting-room action. Preserves existing controls, callbacks, themes and game APIs.

Local Chromium evidence: V40 before/after and V51 before/after at 1440, 1024, 768, 390 and 320 pixels (English and German, light and midnight). Mock APIs and inlined static assets; no live authenticated testing. New regression checks actual card bounds, text width, action overlap and pointer hit targets. Full Vercel build still required.
