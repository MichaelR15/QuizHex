# V43 — Creator Tools & Quiz Packs

Batch 10 (IDs 89–98). Integrated development candidate. V40 production remains unchanged.

## Features

- 89: Cloud draft version history stores up to five previous revisions, capped to approximately 300 KB of snapshots per draft (one large valid snapshot is retained). Server-side optimistic revision check; only the owner can restore; restoration creates a new revision rather than discarding history. Existing draft permissions apply to history. No published-quiz version history yet.
- 90: Advanced editor accessible from Studio review: drag-and-drop order, keyboard-friendly up/down buttons, add/delete, reverse order, append a file of questions, editable English and German fields, answer preview, and optional HTTPS source per question.
- 91: JSON and quoted CSV import/export, CSV template, validation and 1 MB file / 200-question limits. JSON is the preferred lossless interchange format. First answer is correct in both languages. CSV formula-leading cells are escaped. Public multiplayer/publishing remains limited to 10–40 questions by the pre-existing implementation.
- 92: Source / further reading links are exposed in Classic reveal/result, solo practice and daily review; links are not sent to Classic players during the question. User source URLs are validated as absolute HTTPS without embedded credentials; links are not fetched by the server. Not integrated into all game families. References for new official content are topic-level reference pages, not individually fact-checked citations.
- 93–98: 240 new bilingual questions (40 each): football, Premier League, aviation, maritime and shipping, British railways, London Underground. Shared standard bank and catalogue, Classic/practice/Arcade and Conquest/account pack IDs. No new question mechanics. Factual checks remain necessary before public launch; 40 per pack is below the original target of 100–200.

## Verification

Passed locally: all JavaScript module syntax checks; V42 validation; V43 question-bank structure and 24 pack/difficulty combinations, bilingual answer alignment, Arcade pool compatibility, JSON/CSV interchange, source validation and history request validation; mobile Chromium mocked API flows for import/editor/preview/export/history restore/practice source reveal (test-creator-browser-v43.py); Arcade, rewards, AI and bilingual legacy tests. Browser tests use mock backend responses. History Lua was inspected and request validation tested, not run on a live Redis instance. Geography-dependent tests are blocked because generated geography data and npm dependencies are unavailable locally. Full build, authenticated multiplayer, API persistence, source fact-checking, accessibility and Vercel preview/production deployment remain outstanding.

Run `npm install` and `npm run build` in a dependency-capable environment before deployment. Build applies the V43 integration after historical tests. `npm run test:creator` runs the new dependency-light tests against the integrated files. Python Playwright + system Chromium are required for the additional browser test.

## References used as further reading

- IFAB Laws of the Game: https://www.theifab.com/laws-of-the-game/
- Premier League records and competition overview: https://www.premierleague.com/en/stats/records and https://www.premierleague.com/en/premier-league-explained
- FAA Pilot's Handbook of Aeronautical Knowledge: https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak
- UK MCA navigation safety guidance: https://www.gov.uk/guidance/navigation-safety-for-uk-seafarers and IMO COLREGs: https://www.imo.org/en/about/conventions/pages/colreg.aspx
- National Railway Museum: https://www.railwaymuseum.org.uk/
- TfL Tube map: https://tfl.gov.uk/maps/track/tube

## Next batch

99–108: German railways; computer science and IT; cybersecurity; science and technology; emergency services; medicine and human biology; flags of the world; world capitals; guess the country; Frankfurt.
