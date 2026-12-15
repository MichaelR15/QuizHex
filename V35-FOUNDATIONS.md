# QuizHex V35 foundations

Batch 1: 121, 122, 123, 125, 126, 127, 129, 130, 131, 132. The project keeps the previous 34.4 major announcement to avoid replaying it during a maintenance release.

New separate support UI and server support library. Existing /api/health compatibility preserved; ?detail=1 performs a Redis PING and reports configuration separately. Feedback stored for up to 30 days, maximum 500 retained, eight reports per IP/day, 250 total/day. Diagnostics opt in, no error strings or account identifiers. For report review set QUIZHEX_ADMIN_IDS in Vercel to comma-separated verified Discord user IDs; then a signed-in allowlisted admin may GET /api/health?admin=1. Until configured this returns 403 to everyone. Do not expose report text publicly.

The engine benchmark is an in-process test, not a production concurrency estimate. Remaining foundations include full multi-browser network tests, broader engine modularisation and an admin UI, actual Redis/network load tests, and comprehensive accessibility auditing. Preview deployment before production promotion. See ROADMAP.json for exact approved, deferred and undecided items.
