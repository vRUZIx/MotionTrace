'use strict';
const { check, validText } = require('../../shared/validation.cjs');
const crypto = require('node:crypto');
const { password } = require('../../shared/credentials.cjs');
const admin = require('./service.cjs');
module.exports = function adminRoutes({ query, limit, hashGate }) {
  async function apply({ id, user, a, send }) {
    limit('apply' + id, 5);
    return send(await admin.apply(query, user, a, check));
  }
  async function manage({ id, user, a, send }) {
    check(user.admin, 403);
    limit('admin' + id, 180);
    if (a.action !== 'list') {
      limit('admin-pass' + id, 15);
      check(validText(a.password, 128) && !hashGate.busy, 403, 'Şifrəni yoxla və yenidən sına.');
      hashGate.busy = true;
      try {
        const [owner] = await query('SELECT salt,hash FROM members WHERE id=$1', id);
        check(
          crypto.timingSafeEqual(await password(a.password, owner.salt), Buffer.from(owner.hash, 'hex')),
          403,
          'Şifrə yanlışdır.',
        );
      } finally {
        hashGate.busy = false;
      }
    }
    return send(await admin.manage(query, user, a, check));
  }
  return [
    ['/apply', 'session', apply],
    ['/admin/api', 'session', manage],
  ];
};
