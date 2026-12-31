'use strict';
const schema = [
  "ALTER TABLE members ADD COLUMN IF NOT EXISTS review_state text NOT NULL DEFAULT 'draft', ADD COLUMN IF NOT EXISTS application jsonb, ADD COLUMN IF NOT EXISTS review_note text, ADD COLUMN IF NOT EXISTS admin_version integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS suspended boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS applied_at timestamptz",
  'CREATE TABLE IF NOT EXISTS admin_events (event_id bigserial PRIMARY KEY,actor uuid NOT NULL,target uuid NOT NULL,decision text NOT NULL,reason text NOT NULL,created_at timestamptz NOT NULL DEFAULT now())',
];
async function manage(query, user, a, check) {
  if (a.action === 'list') {
    const [counts] =
      await query(`SELECT count(*) AS total,count(*) FILTER(WHERE role='patient') AS patients,
   count(*) FILTER(WHERE review_state='pending' AND NOT suspended) AS pending,
   count(*) FILTER(WHERE review_state='approved' AND NOT suspended) AS approved,
   count(*) FILTER(WHERE suspended) AS suspended,(SELECT count(*) FROM links) AS connections FROM members`);
    const filters = {
      all: 'true',
      patient: "role='patient'",
      specialist: "role='specialist'",
      pending: "review_state='pending' AND NOT suspended",
      approved: "review_state='approved' AND NOT suspended",
      rejected: "review_state='rejected'",
      suspended: 'suspended',
    };
    check(
      Object.hasOwn(filters, a.filter) &&
        typeof a.search === 'string' &&
        a.search.length <= 120 &&
        Number.isSafeInteger(a.offset) &&
        a.offset >= 0 &&
        a.offset <= 10000000,
    );
    const members = await query(
      `SELECT id,label,email,role,verified,review_state,application,applied_at,review_note,admin_version,suspended
    FROM members WHERE (${filters[a.filter]}) AND strpos(lower(label||' '||email),lower($1))>0
    ORDER BY applied_at DESC NULLS LAST,id LIMIT 21 OFFSET $2`,
      a.search.trim(),
      a.offset,
    );
    const events = await query(
      'SELECT m.label,m.id,e.decision,e.reason,e.created_at FROM admin_events e JOIN members m ON m.id=e.target ORDER BY e.event_id DESC LIMIT 25',
    );
    return { counts, members: members.slice(0, 20), more: members.length > 20, events };
  }
  const changes = {
    approve: [
      "review_state='approved'",
      "review_state='pending' AND role='specialist' AND NOT suspended",
    ],
    reject: [
      "review_state='rejected'",
      "review_state='pending' AND role='specialist' AND NOT suspended",
    ],
    revoke: [
      "review_state='rejected'",
      "review_state='approved' AND role='specialist' AND NOT suspended",
    ],
    suspend: ['suspended=true', 'NOT suspended'],
    restore: ['suspended=false', 'suspended'],
  };
  check(
    typeof a.target === 'string' && a.target.toLowerCase() !== user.id,
    403,
    'Öz hesabını dəyişə bilməzsən.',
  );
  check(
    Object.hasOwn(changes, a.action) &&
      Number.isInteger(a.version) &&
      typeof a.reason === 'string' &&
      a.reason.trim().length >= 3 &&
      a.reason.length <= 250,
  );
  const [change, condition] = changes[a.action];
  const rows = await query(
    `WITH changed AS (
  UPDATE members SET ${change},admin_version=admin_version+1,invite=NULL,until_at=NULL,
  review_note=CASE WHEN $4 IN ('approve','reject','revoke') THEN $5 ELSE review_note END
  WHERE id=$1 AND id<>$3 AND admin_version=$2 AND ${condition} RETURNING id
 ), revoked AS (DELETE FROM sessions WHERE member IN (SELECT id FROM changed) AND $4 IN ('suspend','revoke'))
 INSERT INTO admin_events(actor,target,decision,reason) SELECT $3,id,$4,$5 FROM changed RETURNING event_id`,
    a.target,
    a.version,
    user.id,
    a.action,
    a.reason.trim(),
  );
  check(rows.length, 409, 'Hesabın statusu dəyişib. Siyahını yenilə.');
  return { ok: true };
}
async function apply(query, user, a, check) {
  check(user.role === 'specialist', 403);
  const info = {};
  for (const key of ['name', 'field', 'workplace', 'reference']) {
    check(typeof a[key] === 'string' && a[key].trim().length >= 2 && a[key].length <= 120);
    info[key] = a[key].trim();
  }
  const rows = await query(
    "UPDATE members SET application=$1,review_state='pending',review_note=NULL,applied_at=now(),admin_version=admin_version+1 WHERE id=$2 AND NOT suspended AND review_state IN ('draft','rejected') RETURNING id",
    JSON.stringify(info),
    user.id,
  );
  check(rows.length, 409, 'Müraciət artıq göndərilib.');
  return { ok: true };
}
module.exports = { schema, apply, manage };
