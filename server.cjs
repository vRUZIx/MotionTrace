'use strict';
const database = require('./backend/database.cjs');
const configureOwner = require('./backend/modules/admin/owner.cjs');
const mail = require('./backend/mail.cjs');
const limits = require('./backend/http/limits.cjs');
const router = require('./backend/http/router.cjs');
const httpServer = require('./backend/http/server.cjs');
const modules = require('./backend/modules/index.cjs');
const eventHub = require('./backend/http/events.cjs');
const session = require('./backend/modules/auth/session.cjs');
async function create(db, origin, testMailer) {
  const query = await database(db);
  await configureOwner(query);
  // All password operations share one per-server memory budget.
  const services = {
    query,
    origin,
    limit: limits(),
    hashGate: { busy: false },
    mail: mail(query, origin, testMailer),
  };
  services.lookup = session(services);
  services.events = eventHub(services.lookup);
  const dispatch = router(modules.flatMap((register) => register(services)));
  return httpServer(services, dispatch);
}
module.exports = create;
if (require.main === module) {
  const port = Number(process.env.PORT || 9000),
    origin = process.env.RENDER_EXTERNAL_URL || 'http://localhost:' + port;
  if (!process.env.DATABASE_URL) throw Error('DATABASE_URL is required');
  create(new (require('pg').Pool)({ connectionString: process.env.DATABASE_URL, max: 4 }), origin)
    .then((s) => s.listen(port, '0.0.0.0'))
    .catch((e) => {
      console.error('Server startup failed', e.code || e.status);
      process.exit(1);
    });
}
