# V45 — Further Quiz Library Expansion

Batch 12, IDs 109–118. Integrated candidate based on the V44 archive. No production deployment or database changes.

| ID | Pack key | Pack | Questions |
|---|---|---|---:|
|109|hamburg|Hamburg|40|
|110|scotland|Scotland|40|
|111|video-games|Video games|40|
|112|roblox|Roblox|40|
|113|music|Music|40|
|114|films-television|Films & television|40|
|115|food-drink|Food & drink|40|
|116|space-astronomy|Space & astronomy|40|
|117|animals-nature|Animals & nature|40|
|118|internet-culture|Internet culture|40|
| | |Total|400|

## Integration and authoring

- 400 newly authored English/German questions (four aligned choices each, 14 easy, 14 medium, 12 hard per pack). Historical and conceptual questions prioritised over rapidly changing rankings or platform statistics. Answers and source/further-reading links use the existing shared schema.
- Editable files in `data/v45/`; `python build-v45-bank.py` regenerates committed JSON using only Python's standard library. When editing bank JSON in an already patched project, run `node patch-v45.cjs reset` BEFORE regenerating it, then `node patch-v45.cjs`.
- `patch-v45.cjs` registers question data and catalogue metadata in the shared bank, account packs and Conquest pack list. It is reversible and idempotent against the recovered V44 snapshot. Existing build order retained; V45 patch and tests run after V44. No game engine or backend scoring rules rewritten.
- Roblox covers player vocabulary plus Studio, Luau, datatypes, common services and client/server concepts. Internet culture covers memes, slang, online communities and web history. No images or external game assets were introduced.

## Verification performed

- V45 Node tests: 400 unique questions within their packs in both languages, four distinct answers each, correct option index and bilingual shuffling alignment, short selection at requested difficulties plus 40 full-pack/difficulty combinations, pack metadata, account/Conquest registration, Arcade normalization, and source preservation.
- Python Playwright/system Chromium at 390×844, reduced motion: all ten pack names in English/German, 20 practice questions shown, answer reveals and source links, no dialog overflow or uncaught page errors. API responses mocked; not a live multiplayer test.
- V44/V43/V42 content and creator tests plus Arcade, rewards, bilingual and AI unit tests passed. JavaScript syntax checks passed. Reset restored the six integration files byte-for-byte to V44; repeated application produced identical hashes.
- npm registry ping still fails with DNS EAI_AGAIN. Full npm build and authenticated live multiplayer not verified. Historical V34 major release announcement retained by the existing build chain; should be refreshed during consolidation before launch. Production remains V40 according to prior deployment verification.

## Further reading and quality limitations

Reference links in the bank are further-reading resources, not a claim that every answer was checked individually. Some sources are broad topic pages. Primary resources consulted for selected content include Hamburg's official visitor site, VisitScotland, MoMA's video game collection overview, Roblox Creator Hub, MusicTheory.net, BFI, Academy Awards, NASA Science, Natural History Museum, and CERN's web history. Further reading for food and music includes Britannica and for memes Know Your Meme. Questions are original wording; no lyrics, movie dialogue or copyrighted artwork included. Some distractors are intentionally easy; difficulty is editorial rather than player-calibrated. All ten packs are below the original 100–200 question target. Interactive Arena remains a separate question system, as in V44.

Next: Batch 13, IDs 119, 120 and 133 (Everyday practical knowledge, Extremely difficult general knowledge, QuizHex Free structure). Paid features remain deferred.
