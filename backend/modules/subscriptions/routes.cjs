'use strict';
const { check } = require('../../shared/validation.cjs');
module.exports = function subscriptionsRoutes({ query }) {
  async function trial({ id, user, role, send }) {
    check(role === 'specialist' && user.verified, 403, 'Əvvəlcə e-poçtunu təsdiqlə.');
    const rows = await query(
      "UPDATE members SET trial_until=now()+interval '14 days' WHERE id=$1 AND trial_until IS NULL RETURNING id",
      id,
    );
    check(rows.length, 409, 'Sınaq artıq istifadə edilib.');
    return send({ ok: true });
  }
  return [
    ['/trial', 'session', trial],
  ];
};
