'use strict';
const { check, validText } = require('../../shared/validation.cjs');
const crypto = require('node:crypto');
const { uid, digest } = require('../../shared/credentials.cjs');
module.exports = function linksRoutes({ query, limit, events }) {
  async function invite({ id, user, send }) {
    const [usage] = await query('SELECT count(*) AS total FROM links WHERE specialist=$1', id);
    check(+usage.total < user.capacity, 409, 'Pasiyent limitinə çatmısan.');
    const code = crypto.randomBytes(6).toString('hex').toUpperCase();
    await query(
      "UPDATE members SET invite=$1,until_at=now()+interval '15 minutes' WHERE id=$2",
      digest(code),
      id,
    );
    return send({ code });
  }
  async function reply({ id, a, send }) {
    check(validText(a.body, 1500));
    limit('reply' + id, 120);
    const r = await query(
      'INSERT INTO replies(id,link,body) SELECT $1,id,$2 FROM links WHERE specialist=$3 AND id=$4 AND EXISTS(SELECT 1 FROM members WHERE id=links.patient AND NOT suspended) RETURNING (SELECT patient FROM links WHERE id=$4) AS patient',
      uid(),
      a.body.trim(),
      id,
      a.link,
    );
    check(r.length, 403);
    events.changed(id, r[0].patient);
    return send({ ok: true });
  }
  async function connect({ path, id, a, send }) {
    limit('link' + id, 30);
    const hash = digest(String(a.code).trim().toUpperCase());
    const [m] = await query(
      "SELECT label,id FROM members WHERE invite=$1 AND until_at>now() AND role='specialist' AND review_state='approved' AND NOT suspended",
      hash,
    );
    check(m, 400, 'Kod yanlışdır və ya vaxtı bitib.');
    if (path === '/lookup') return send(m);
    check(a.specialist === m.id && a.consent === true);
    const r = await query(
      "WITH used AS (UPDATE members SET invite=NULL WHERE id=$1 AND invite=$2 AND NOT suspended AND review_state='approved' AND until_at>now() AND (SELECT count(*) FROM links WHERE specialist=$1)<" +
        'CASE WHEN members.trial_until>now() THEN 30 ELSE 3 END' +
        ' RETURNING id) INSERT INTO links(id,patient,specialist,pain,notes,span) SELECT $3,$4,id,$5,$6,$7 FROM used RETURNING id',
      m.id,
      hash,
      uid(),
      id,
      a.pain === true,
      a.notes === true,
      a.span === true,
    );
    check(r.length, 409);
    events.changed(id, m.id);
    return send({ ok: true });
  }
  async function privacy({ id, a, send }) {
    const r = await query(
      'UPDATE links SET pain=$1,notes=$2,span=$5 WHERE patient=$3 AND id=$4 RETURNING specialist',
      a.pain === true,
      a.notes === true,
      id,
      a.link,
      a.span === true,
    );
    check(r.length, 403);
    events.changed(id, r[0].specialist);
    return send({ ok: true });
  }
  async function unlink({ a, id, send }) {
    const r = await query(
      'DELETE FROM links WHERE id=$1 AND (patient=$2 OR specialist=$2) RETURNING patient, specialist',
      a.link,
      id,
    );
    check(r.length, 403);
    events.changed(r[0].patient, r[0].specialist);
    return send({ ok: true });
  }
  return [
    ['/invite', 'specialist', invite],
    ['/reply', 'specialist', reply],
    ['/lookup', 'patient', connect],
    ['/link', 'patient', connect],
    ['/privacy', 'patient', privacy],
    ['/unlink', 'linked', unlink],
  ];
};
