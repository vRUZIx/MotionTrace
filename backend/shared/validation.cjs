'use strict';
const check = (ok, status = 400, msg = 'Məlumatları yoxla.') => {
  if (!ok) throw Object.assign(Error(msg), { status });
};
const validText = (v, n) => typeof v === 'string' && v.trim().length > 0 && v.length <= n;
module.exports = { check, validText };
