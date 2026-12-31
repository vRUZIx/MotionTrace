'use strict';
const { digest } = require('../../shared/credentials.cjs');
module.exports = async function configureOwner(query) {
  if (process.env.ADMIN_EMAIL && !process.env.ADMIN_MEMBER_ID) {
    const [owner] = await query(
      'SELECT id,verified,suspended FROM members WHERE email=$1',
      process.env.ADMIN_EMAIL.trim().toLowerCase(),
    );
    if (owner) process.env.ADMIN_MEMBER_ID = owner.id;
    // Stage a single externally delivered verification link for the configured owner.
    const [hash, recipient] = String(process.env.OWNER_MAIL_DIGEST || '').split('.');
    if (
      owner &&
      !owner.verified &&
      !owner.suspended &&
      /^[a-f0-9]{64}$/.test(hash) &&
      recipient === digest(process.env.ADMIN_EMAIL)
    ) {
      const rows = await query(
        "UPDATE members SET verify_key=$1,verify_until=now()+interval '20 minutes' WHERE id=$2 AND NOT verified AND NOT suspended AND verify_key IS DISTINCT FROM $1 AND (verify_until IS NULL OR verify_until<now()) RETURNING id",
        hash,
        owner.id,
      );
      console.log('Owner link staged:', rows.length === 1);
    }
    console.log(
      'Admin account:',
      !owner
        ? 'missing'
        : owner.suspended
          ? 'disabled'
          : owner.verified
            ? 'verified'
            : 'verification required',
    );
  }
};
