# QuizHex V60 release candidate

## Scope
The rebuilt interface is available at /v60.html. The original / route and V57.3 fallback remain unchanged. Preserve all established game engines, server contracts, account authority, cosmetic ownership, map geometry and progression rules.

## Implemented
- Five main destinations, responsive layout, consistent themes, staged onboarding and direct room creation.
- Game catalogue, quiz library, studio/editor, friends, voting, map selection, match summaries, career, locker and settings.
- Stable profile updates, local avatars, reduced-motion preference, skip navigation, room dialog focus restoration and theme contrast regression checks.

## Release gates
- Full regression run on an isolated rc/ branch (68 suites; no smoke-only environment).
- Verify latest commit, deployment logs, and any failing test before marking the candidate ready.
- Inspect real rendered screens at desktop, tablet and mobile sizes, including long German labels and all theme variants.
- Test actual signed-in Discord OAuth, account settings, persistence and a two-client multiplayer session on an approved environment. Mocked API tests are not a substitute for this.
- Confirm real production deployment and fallback strategy with the owner; never promote a preview automatically.

## Evidence prior to this commit
V60.23 (98c673179ed727d21a948714818a22edeeaa8dec) passed all focused checks. The V60.24 checks and full release regression must be verified against their own commit.
