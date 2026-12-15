# V46 — Roadmap Completion

Batch 13, IDs 119, 120 and 133. Integrated candidate based on the V45 source archive. The last scheduled batch of the immediate roadmap has been addressed; this does not mark partial implementations or unverified features as finished. No production deployment or database changes were made.

## New official packs

| ID | Pack key | Questions |
|---|---|---:|
|119|everyday-practical|50|
|120|extreme-general|50|
| |Total|100|

The everyday pack covers shopping, travel times, ratios, units, basic household tools, energy, maps and digital literacy. The extreme general knowledge pack covers world history, literature, music, arts, language, geography, mathematics, biology, chemistry, Earth science and physics. Difficulty is relative to each pool: 17 easy, 17 medium and 16 hard per pack, with the expert pack intended to be substantially more demanding than ordinary general knowledge.

Each question has English/German text, four aligned distinct answer choices, a difficulty label, correct answer and a further-reading URL. References include NIST SI units, NASA moon resources, public UK home fire safety guidance, UNESCO, National Gallery and JAXA. These are reference leads, not independently verified evidence for every individual answer. The 50-question size remains below the original 100–200 target. There are 1,350 additional official questions across 28 packs in V43–V46 (excluding V38/V39 interactive content).

Editable sources: `data/v46/`. Generate the JSON using `python build-v46-bank.py`. To change the bank in an already patched source tree, reset with the current bank before regenerating: `node patch-v46.cjs reset`, regenerate, then `node patch-v46.cjs`. The bank is integrated via the existing shared question engine, pack catalogue, account pack registration and Conquest pack registration. Interactive Arena remains separate.

## QuizHex Free

- Free is the sole offered tier. All standard game families, official quiz packs, ordinary multiplayer and manual creator tools remain available without payment. Existing authentication, service, room and creator limits still apply.
- `lib/free-plan.js` provides public, non-sensitive metadata at `GET /api/health?plan=1`; the endpoint needs neither sign-in nor database access. It reads the existing server AI quota constants, and does not change any authorization checks or quota enforcement. The existing 60-second cooldown is unchanged (checked against the reservation script in tests).
- A bilingual, keyboard-accessible footer dialog displays the free access model and fetches the quota policy, handling an unavailable response without implying unlimited AI usage. Current quotas: five AI requests per signed-in account per UTC month, 100 shared monthly requests and 60-second cooldown. These limits cover generation and AI review requests. No payment integration, subscriptions, real-money cosmetic sales, gift plans or paid entitlements were added. No artificial paywall or new login requirement was introduced.
- Release announcement refreshed at runtime to V46, preserving historic build test anchors and removing the old Discord onboarding promotion.

## Verification performed

- V46 bank tests passed: 100 bilingual question records, duplicate detection within each language, option alignment after shuffling, eight pack/difficulty combinations, short difficulty selection, complete pool selection, Arcade normalization, source retention and account/Conquest pack registration.
- Free policy tests passed: route returns only public plan metadata without touching account or storage, existing server quotas unchanged, no paid plan or purchases. The route unit test was run with a temporary empty generated geography module because this environment cannot generate the real maps; this stub was removed and is NOT shipped. V35 support tests ran with the same fixture and their engine simulation used fictional maps only.
- Mobile Chromium browser test passed at 390×844 with mocked API responses: both pack titles in both languages, four question/reveal flows with source links, free plan dialog in English/German, close/Escape behavior, no uncaught errors or horizontal overflow observed in those dialogs. This is not live multiplayer testing.
- V44, V45, V43, V42, Arcade, rewards, AI, bilingual and foundations unit tests passed in the available environment; all newly modified JavaScript files passed syntax checks.
- Re-applying the patch produced identical file hashes, and reset restored the seven patched V45 source files byte-for-byte. Build ordering and earlier patch logic preserved.
- `npm ping --fetch-retries=0 --fetch-timeout=4000` still fails with `EAI_AGAIN` resolving registry.npmjs.org. Full npm dependency installation/build, actual map generation, authenticated live multiplayer and Vercel preview/production verification remain outstanding. This archive is a candidate, not a released V46 deployment.

## Next recommended stage

V47 consolidation: prioritize executable build and deployment path, partial feature inventory, server-authoritative result finalization, cross-mode rewards and reliability; defer payment features. V48–V50 integration, security/accessibility/performance verification and beta remain proposed stages. Do not introduce deferred, rejected or undecided features without approval.
