# V51.0.1 — deployment repair

- Keep the full 51-suite release gate enabled. Check release announcement against package major version.
- Launch a fresh Chromium instance for each launch-card layout test.
- Ignore late Interactive Arena responses after the match dialog is dismissed; regression test deliberately holds an in-flight poll while opening the shop.

# Major release announcements

In public/core.js, update the Q30_RELEASE object for each major feature release: version (unique), ISO release date, bilingual title/subtitle and feature highlights. Set discord:false when the onboarding promotion is no longer relevant. Do not bump this record for minor fixes. On first visit, the dialog appears unless a live game or another important modal is open; closing or choosing sign-in acknowledges the release locally. Footer link reopens it. Update test-release.mjs expectations when the record changes. No background service or deployment automation required.

## V47.0.0 — Interface consolidation (candidate)
Grouped Play launch actions, moved career and rewards to Profile, introduced Discover pagination and topic filtering, corrected prefixed joining, reduced setup clutter, and refined responsive layouts, dialogs and accessibility. See V47-UI-AUDIT.md for measured before/after results and outstanding verification. Not deployed.

## V48.0.0 — Quality and Reliability (integration candidate)
See `V48-QUALITY-SWEEP.md` for fixes, test results, historical comparison and outstanding release gates. This release is not deployed.

## V49.0.0 — Consolidation (candidate)
See `V49-CONSOLIDATION.md` for architecture, shared completion, UI refinements, build instructions and release gates. Not deployed.

## V50.0.0 — Player experience (candidate)
Three primary tabs, unified profile/settings, visible authenticated wallet, career level and rank, direct shop and inventory, all-mode statistics, more discoverable community and creation actions. See V50-PLAYER-EXPERIENCE.md. Not deployed.

## V50 — Cumulative player catch-up (V10–V50)
The existing What’s new dialog now contains a single bilingual announcement from the room-chat release onward, with 14 themed highlights and collapsible milestone history and all 28 V43–V46 packs. See `V50-CATCH-UP.md`. The V47 on-demand behaviour is retained; no automatic interruption, no game rules changed. Not deployed.

## V51.0.0 — Shared room voting (candidate)
Default multiplayer room creation now opens a persistent voting lobby. All connected players vote on compatible game modes; Conquest winners trigger a map ballot. The host confirms the majority result, then creates the selected private match using the existing engine. The party keeps its original invitation code and provides a join action. The direct Classic and individual mode-hosting routes remain available. See `V51-ROOM-VOTING.md`. Not deployed.
