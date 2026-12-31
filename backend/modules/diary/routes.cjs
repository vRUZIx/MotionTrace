'use strict';
const { check, validText } = require('../../shared/validation.cjs');
module.exports = function diaryRoutes({ query, events }) {
  async function save({ a, id, send }) {
    const d = a.diary;
    check(
      d?.version === 1 &&
        Array.isArray(d.records) &&
        Array.isArray(d.plans) &&
        d.records.every(
          (r) =>
            validText(r.exercise, 65) &&
            /^\d{4}-\d\d-\d\d$/.test(r.day) &&
            ['left', 'right', 'both'].includes(r.limb) &&
            typeof r.note === 'string' &&
            r.note.length <= 400 &&
            [r.minutes, r.pain, r.reps].every((v) => v === null || Number.isFinite(v)),
        ),
    );
    const params = [JSON.stringify(d), id, a.rev];
    let guard = '';
    if (a.assignment) {
      const { link, revision } = a.assignment;
      guard =
        " AND EXISTS (SELECT 1 FROM links WHERE patient=$2 AND id=$4 AND program_rev=$5 AND program IS NOT NULL AND EXISTS(SELECT 1 FROM members owner WHERE owner.id=links.specialist AND owner.review_state='approved' AND NOT owner.suspended))";
      params.push(link, revision);
    }
    const [result] = await query(
      'UPDATE members SET diary=$1,rev=rev+1 WHERE id=$2 AND rev=$3' + guard + ' RETURNING rev, (SELECT specialist FROM links WHERE patient=$2) AS specialist',
      ...params,
    );
    check(result, 409, 'Gündəlik başqa cihazda dəyişib. Səhifəni yenilə.');
    events.changed(id, result.specialist);
    return send({rev:result.rev});
  }
  return [['/save', 'patient', save]];
};
