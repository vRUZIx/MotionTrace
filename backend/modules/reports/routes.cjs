'use strict';
const { check } = require('../../shared/validation.cjs');
const strip = require('../../shared/privacy.cjs');
module.exports = function reportsRoutes({ query, limit }) {
  async function progressPDF({ id, user, a, res }) {
    limit('pdf' + id, 30);
    check([7, 14, 30].includes(a.days) && typeof a.filter === 'string' && a.filter.length <= 500);
    check(
      typeof a.day === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(a.day) &&
        Math.abs(Date.parse(a.day) - Date.now()) < 2 * 86400000,
    );
    const [link] = await query(
      'SELECT l.id,l.program,l.program_rev,l.pain,l.span,m.label,m.diary FROM links l JOIN members m ON m.id=l.patient WHERE l.id=$1 AND l.specialist=$2 AND NOT m.suspended',
      a.link,
      id,
    );
    check(link, 403, 'Pasiyentlə aktiv əlaqə yoxdur.');
    const { diary, ...patient } = link;
    patient.rows = strip(diary, link);
    const stats = require('../../../progress.js')(patient, a.day, a.days, a.filter);
    check(
      !a.filter || stats.choices.has(a.filter),
      409,
      'Hərəkət siyahısı dəyişib. Filtri yenidən seç.',
    );
    const pdf = await require('./service.cjs')(patient, user.label, stats, a.filter);
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="MotionTrace-' + a.day + '.pdf"',
      'Content-Length': pdf.length,
    });
    return res.end(pdf);
  }
  return [['/progress.pdf', 'specialist', progressPDF]];
};
