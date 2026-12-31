'use strict';
const { check } = require('../shared/validation.cjs');
const policies = new Set(['public', 'session', 'specialist', 'patient', 'linked']);
module.exports = function router(entries) {
  const routes = new Map();
  for (const [path, policy, handler] of entries) {
    if (
      !policies.has(policy) ||
      typeof handler !== 'function' ||
      !path.startsWith('/') ||
      routes.has(path)
    )
      throw Error('Invalid or duplicate route: ' + path);
    routes.set(path, { policy, handler });
  }
  return async function dispatch(ctx) {
    const { path, user, a, send } = ctx;
    const route = routes.get(path);
    if (route?.policy === 'public') return route.handler(ctx);
    check(user, 401, 'Sessiya bitdi.');
    const { id, role } = user;
    check(path === '/init' || a.account === id, 401);
    if (route?.policy !== 'session' && role === 'specialist') {
      check(user.review_state === 'approved', 403, 'Mütəxəssis təsdiqi tələb olunur.');
    }
    if (
      !route ||
      (!['session', 'linked'].includes(route.policy) &&
        (route.policy !== role || !['patient', 'specialist'].includes(role)))
    ) {
      return send({ error: 'İcazə yoxdur.' }, 403);
    }
    return route.handler({ ...ctx, id, role });
  };
};
