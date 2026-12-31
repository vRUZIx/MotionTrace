'use strict';
const { check } = require('../../shared/validation.cjs');
const validateProgram = require('./validate.cjs');
module.exports = function programsRoutes({ query, events }) {
  async function assign({ id, a, send }) {
    const program = validateProgram(a.program);
    check(Number.isInteger(a.rev) && a.rev >= 0);
    const rows = await query(
      'UPDATE links SET program=$1,program_rev=program_rev+1 WHERE id=$2 AND specialist=$3 AND program_rev=$4 AND EXISTS(SELECT 1 FROM members WHERE id=links.patient AND NOT suspended) RETURNING program_rev, patient',
      program ? JSON.stringify(program) : null,
      a.link,
      id,
      a.rev,
    );
    check(rows.length, 409, 'Əlaqə və ya proqram dəyişib. Proqramı yenidən aç.');
    events.changed(id, rows[0].patient);
    return send({program_rev:rows[0].program_rev});
  }
  return [['/program', 'specialist', assign]];
};
