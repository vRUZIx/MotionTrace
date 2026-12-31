'use strict';
const { check } = require('../shared/validation.cjs');
module.exports = function limits() {
  const rates = new Map();
  function limit(key, max) {
    const t = Date.now();
    for (const [k, v] of rates) if (v.until < t) rates.delete(k);
    let v = rates.get(key) || { until: t + 600000, n: 0 };
    rates.set(key, v);
    check(++v.n <= max, 429, 'Çox sayda cəhd. Bir az sonra yenidən yoxla.');
  }
  return limit;
};
