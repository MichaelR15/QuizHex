# V51 — Shared room voting

## What changed
The Play screen now offers **Create room · vote together** as the main group-hosting action. It creates a private (or explicitly selected public) persistent party and shares a `P-` room code. The existing direct Classic hosting button and mode-specific menus remain available, including their existing password, approval and advanced settings. Existing parties can enable voting through their leader.

- Each connected member has one changeable vote. Server-side tallying is stored with the party and protected by the existing compare-and-set mechanism.
- Options are filtered by current party size: Classic (up to 20 engine seats; party limit 12), Hex Conquest and regular Arcade modes (4), Duel (2), Interactive Arena (8), knockout tournament (exactly 4 or 8). Ranked matchmaking, solo play and ghost races stay separate.
- The leader can confirm only when at least two connected players and every connected player have a valid vote. Ties are randomly resolved on the server.
- Hex Conquest triggers a second ballot over all 22 official maps. Other modes skip map voting. Conquest uses the normal shared-round rules; custom maps and other advanced Conquest configurations are still available through direct hosting.
- The leader creates the selected game, using the existing game controller, then the party provides **Join winning game**. No new invitation code must be sent to friends. Interactive Arena uses mixed interactive topics. Other games use a leader-selected normal quiz pack; Classic retains existing in-room pack voting. No scoring, currencies or account rules changed.
- The server checks the actual match record, its host token and the selected mode/map before publishing the game. New entrants are blocked after the final ballot locks; existing party members can return. The leader can start another ballot for the next game.
- Voting is bilingual, uses existing theme variables, shows live totals and progress, and polls every 3 seconds while the voting lobby is open.

## Verification
`node test-voting-v51.mjs`, `node test-party-v351.mjs`, `node test-consolidation-v49.mjs`, and `node test-sweep-v48.mjs` passed locally. The Python Chromium harness tested the voting UI at 1440, 390 and 320 px, with a mocked API/controller boundary. All 64 layout checks in the existing V49 UI harness passed. New Node server and browser suites are included in the normal release gate. The Node browser suite and full npm check require Vercel dependencies; the local browser does not permit navigation to external URLs, so local browser tests use inlined assets. No production or live authenticated multiplayer testing performed.

The preceding V50.0.1 preview returned 47/48 suites passed. A late-arriving Conquest card is now reconciled by the UI layout module, and the legacy layout test waits for the required cards before asserting their count. The fix must still pass on Vercel. The full regression gate remains enabled.
