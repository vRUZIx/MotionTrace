# MotionTrace backend

One Node.js process and one PostgreSQL pool. Run from the repository root. The public server factory remains create(db, origin, testMailer). The HTTP adapter keeps the HTML pages and health check separate from the JSON dispatcher.

## Parallel work

Use a separate branch or worktree for each concurrent change. Keep feature code and its *.test.cjs files together under modules/. Include a synthetic test for each changed behavior. The coordinator owns integration files and runs the full suite on the combined changes.

| Module | Responsibility |
| --- | --- |
| auth | Sessions, login, registration, verification, recovery and password updates |
| admin | Owner resolution, specialist applications, reviews and suspension |
| links | Invitation codes, consent flags, replies and unlinking |
| programs | Exercise validation and assignment with revision checks |
| diary | Patient records, revision and assignment guards |
| dashboard | Initial load and subsequent patient and specialist views |
| reports | PDF access and rendering |
| subscriptions | Free trial activation |

## Integration points

- server.cjs constructs dependencies once per server. Register features in backend/modules/index.cjs. Each routes.cjs exports a factory returning [path, policy, handler] entries. The request body is ctx.a. Use ctx.send for JSON responses and await asynchronous work.
- http/router.cjs enforces session and account matching, with the existing /init exception. Public routes bypass those checks. Specialist routes require approval. Patient routes require a patient. The linked policy permits either role and requires approval for specialists. The handler must check link ownership in the query. Session routes still enforce their own specific permissions such as admin status.
- Shared policies live in shared/. In particular, reports and dashboard must both use the same privacy projection. Cross-feature imports are checked in contracts.test.cjs. Inject dependencies through the composition root rather than importing a sibling feature.
- Coordinate changes to contracts.test.cjs, database.cjs, shared/, http/, mail.cjs and the registry. Keep migration order stable. Preserve the shared password gate across authentication and admin actions. Root admin.cjs and report.cjs remain compatibility exports.
- Run node backend/test.cjs for parallel unit and route tests. Run npm run test:cloud for the complete local API suite, npm test for the client, and node team/check.cjs Product for Pages and queue checks. Do not run multiple builds into the same generated files in one checkout.

## Panel updates

GET /events uses the existing session cookie. Only ready, changed and pulse signals travel on the stream. A change triggers a fresh permission-checked POST /state. Notifications are sent after successful writes, including to both former participants on unlink. The browser resynchronizes after reconnect, periodically while connected and every six seconds during fallback. Hidden tabs disconnect.

The hub is local to one Node process. Keep a single instance for instant delivery. Before scaling to multiple processes, bridge invalidations with PostgreSQL LISTEN/NOTIFY or another shared channel and retain reconnect reconciliation. Never include patient data in event payloads.
