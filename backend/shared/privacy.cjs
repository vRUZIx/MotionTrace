'use strict';
const strip = (d, l) =>
  d.records.map((r) => ({
    day: r.day,
    exercise: r.exercise,
    limb: r.limb,
    reps: r.reps,
    minutes: r.minutes,
    ...(l.span && Number.isFinite(r.span) ? { span: r.span } : {}),
    ...(r.assignment?.link === l.id &&
    r.assignment.revision === l.program_rev &&
    Number.isInteger(r.assignment.index)
      ? { item: r.assignment.index }
      : {}),
    ...(l.pain ? { pain: r.pain } : {}),
    ...(l.notes ? { note: r.note } : {}),
  }));
module.exports = strip;
