'use strict';
module.exports = function session({ query, mail: { mailEnabled } }) {
  return async function lookup(sid) {
    const [user] = await query(
      'SELECT m.id,m.label,m.role,m.rev,m.email,m.verified,m.review_state,m.review_note,m.trial_until,' +
        'CASE WHEN m.trial_until>now() THEN 30 ELSE 3 END' +
        ' AS capacity FROM members m JOIN sessions s ON s.member=m.id WHERE s.id=$1 AND s.expires>now() AND NOT m.suspended',
      sid,
    );
    if (user) {
      user.mailReady = mailEnabled(user.email);
      user.admin = user.verified && user.id === process.env.ADMIN_MEMBER_ID;
    }
    return user;
  };
};
