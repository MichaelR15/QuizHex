# V44 — Quiz Library Expansion

Batch 11, IDs 99–108. Integrated development candidate based on the V43 source archive. Production has not been changed.

| ID | Pack ID | English name | Questions |
|---|---|---|---:|
|99|german-railways|German railways|40|
|100|computer-science|Computer science & IT|40|
|101|cybersecurity|Cybersecurity|40|
|102|science-technology|Science & technology|40|
|103|emergency-services|Emergency services|40|
|104|medicine-biology|Medicine & human biology|40|
|105|world-flags|Flags of the world|110|
|106|world-capitals|World capitals|110|
|107|guess-country|Guess the country|110|
|108|frankfurt|Frankfurt|40|
| | |Total|610|

All questions have four aligned English/German answers, one correct answer, a difficulty tag and a further-reading link. The seven specialist packs have 40 starter questions, short of the 100–200 original target. The three geography packs use 110 curated countries, with distinct flag, capital and landmark prompts, and deterministic region-based distractors. Switzerland, South Africa, the Netherlands and Malaysia have qualified capital questions. The emergency services pack distinguishes UK and German contexts; medicine is factual anatomy and physiology, not clinical guidance. Cybersecurity is defensive education. Questions are newly written, not an independently verified reference bank; some distractors are deliberately simple and some topic-level citations are broad rather than precise citations. Difficulty classifications are editorial, not player-calibrated.

## Integration

- `data/official-v44.json` and `data/official-v44-meta.json` are the committed runtime question and catalogue data. `data/v44/*.txt` and optional `build-v44-bank.py` are editable authoring sources; regenerating requires Python and Babel but production does not.
- `patch-v44.cjs` integrates the shared game bank, bilingual labels, pack discovery and artwork colours, account statistics IDs and Conquest pack IDs. It runs after the V43 patch and resets before it; the tested V44 reset/reapply cycle is byte-identical for the four patched integration files.
- Existing Classic, practice, Arcade, Conquest and other shared-bank callers can use the new standard multiple-choice packs. Interactive Arena retains its separate format system. Runtime compatibility is not equivalent to a live multiplayer test.
- Flags use Unicode regional indicators rendered through the existing Twemoji mechanism, with text fallback. `packs-v44.js` enlarges flag prompts; actual generated SVG artwork requires the npm build. All 110 flag asset keys exist in the existing icon manifest.
- `npm run test:packs` runs the dependency-light V44 tests against an integrated source tree. Python Playwright/system Chromium are needed for the separate mobile test.

## Verification

Passed: V44 validation of 610 bilingual rows, 40 pack/difficulty combinations, full pool selection without duplicate questions, Arcade normalization, account and Conquest registration; V43 creator tests; V42 studio validation; V36 Arcade; V39 rewards; V27 bilingual and AI tests; V44 mobile Chromium with mocked API, EN/DE catalogue labels, flag DOM/asset path, answer reveal/source link and dialog width. No uncaught page errors in that mobile test. V44 reset/reapply checksum test passed. Actual flag graphics not loaded in the mocked browser test. Full build and V41 npm browser test blocked by missing dependencies, including @sparticuz/chromium. npm registry DNS check returned EAI_AGAIN. No authenticated live multiplayer, deployment, or independent factual audit was performed.

## Further-reading references

- Deutsche Bahn local and long-distance trains: https://int.bahn.de/en/trains/local-transport and https://int.bahn.de/en/trains/long-distance-trains
- IBM technology topics: https://www.ibm.com/think/topics
- NIST glossary: https://csrc.nist.gov/glossary; NCSC account/device guidance: https://www.ncsc.gov.uk/collection/top-tips-for-staying-secure-online
- OpenStax science and anatomy/physiology: https://openstax.org/subjects/science and https://openstax.org/details/books/anatomy-and-physiology-2e
- UK emergency numbers: https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers; JESIP: https://www.jesip.org.uk/doctrine/; German civil protection: https://www.bbk.bund.de/
- Flags of the World: https://www.crwflags.com/fotw/flags/; UN demographic yearbook: https://unstats.un.org/unsd/demographic-social/products/dyb/; UNESCO heritage list: https://whc.unesco.org/en/list/ (topic-level references, not all landmarks are UNESCO properties)
- City of Frankfurt sightseeing: https://frankfurt.de/english/discover-and-experience/sightseeing

Next: Batch 12, IDs 109–118 (Hamburg, Scotland, video games, Roblox, music, films and television, food and drink, space and astronomy, animals and nature, internet culture).
