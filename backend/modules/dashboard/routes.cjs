'use strict';
const strip = require('../../shared/privacy.cjs');
module.exports = function dashboardRoutes({ query }) {
  async function read({ path, id, role, user, send }) {
    if (role === 'patient') {
      const [link] = await query(
        'SELECT l.id,l.program,l.program_rev,l.pain,l.span,l.notes,m.label,m.review_state,m.suspended FROM links l JOIN members m ON l.specialist=m.id WHERE l.patient=$1',
        id,
      );
      const replies = await query(
        'SELECT r.body,r.sent FROM replies r JOIN links l ON l.id=r.link WHERE l.patient=$1 ORDER BY r.sent DESC LIMIT 40',
        id,
      );
      const [data] =
        path === '/init' ? await query('SELECT diary,rev FROM members WHERE id=$1', id) : [];
      if (link && (link.suspended || link.review_state !== 'approved')) {
        link.program = null;
        link.inactive = true;
        return send({ user, link, replies: [], ...data });
      }
      return send({ user, link, replies, ...data });
    }
    if (user.review_state !== 'approved') return send({ user, patients: [] });
    const rows = await query(
      'SELECT l.id,l.program,l.program_rev,m.label,m.diary,l.pain,l.span,l.notes,m.rev,(SELECT body FROM replies WHERE link=l.id ORDER BY sent DESC LIMIT 1) AS last FROM links l JOIN members m ON l.patient=m.id WHERE l.specialist=$1 AND NOT m.suspended ORDER BY m.label,l.id',
      id,
    );
    return send({ user, patients: rows.map(({ diary, ...l }) => ({ ...l, rows: strip(diary, l) })) });
  }
  return [
    ['/init', 'session', read],
    ['/state', 'session', read],
  ];
};
