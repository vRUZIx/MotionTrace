'use strict';
const { check, validText } = require('../../shared/validation.cjs');
function validateProgram(p) {
  if (p === null) return null;
  const date = (d) =>
    typeof d === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d;
  check(validText(p?.title, 80) && date(p.start) && date(p.end) && p.start <= p.end);
  check(
    Array.isArray(p.days) &&
      p.days.length &&
      p.days.length <= 7 &&
      p.days.every((n) => Number.isInteger(n) && n >= 0 && n <= 6),
  );
  check(Array.isArray(p.items) && p.items.length && p.items.length <= 12);
  const items = p.items.map((x) => {
    check(
      validText(x?.name, 65) &&
        ['left', 'right', 'both'].includes(x.side) &&
        ['reps', 'seconds', 'minutes'].includes(x.unit),
    );
    check(
      Number.isInteger(x.sets) &&
        x.sets >= 1 &&
        x.sets <= 99 &&
        Number.isInteger(x.amount) &&
        x.amount >= 1 &&
        x.amount <= 9999,
    );
    check(typeof x.note === 'string' && x.note.length <= 400);
    if (x.motion) {
      check(
        [
          'Knee',
          'Elbow',
          'Squat',
          'SideSquat',
          'Lunge',
          'Lateral',
          'Forward',
          'March',
          'LegFront',
          'LegSide',
          'KneeCurl',
          'ArmSide',
        ].includes(x.motion),
      );
      check(['Squat', 'Lateral'].includes(x.motion) === (x.side === 'both') && x.unit === 'reps');
    }
    return {
      ...(x.motion ? { motion: x.motion } : {}),
      name: x.name.trim(),
      side: x.side,
      sets: x.sets,
      amount: x.amount,
      unit: x.unit,
      note: x.note.trim(),
    };
  });
  return { title: p.title.trim(), start: p.start, end: p.end, days: [...new Set(p.days)], items };
}
module.exports = validateProgram;
