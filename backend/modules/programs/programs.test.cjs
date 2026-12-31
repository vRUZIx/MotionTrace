'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const validate = require('./validate.cjs');
test('Preserve plan units, side checks and duplicate weekday normalization', () => {
  const item = {
    motion: 'Squat',
    name: ' Squat ',
    unit: 'reps',
    side: 'both',
    sets: 2,
    amount: 10,
    note: '',
  };
  const plan = { title: 'Test', start: '2026-01-01', end: '2026-01-31', days: [1, 1, 3], items: [item] };
  assert.deepEqual(validate(plan).days, [1, 3]);
  assert.equal(validate(plan).items[0].name, 'Squat');
  assert.throws(() => validate({ ...plan, items: [{ ...item, side: 'left' }] }), { status: 400 });
  assert.equal(validate(null), null);
});
test('Program edits fail on a stale revision', async () => {
  const [[, , assign]] = require('./routes.cjs')({ query: async () => [] });
  await assert.rejects(assign({ id: 'specialist', a: { program: null, rev: 1, link: 'L' } }), {
    status: 409,
  });
});
