'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const routes = require('./routes.cjs');
test('Only shared fields and the current program reach the specialist', async () => {
  const record = {
    pain: 5,
    span: 12,
    note: 'private',
    assignment: { index: 0, link: 'L', revision: 2 },
  };
  const link = {
    id: 'L',
    program_rev: 3,
    pain: true,
    notes: false,
    span: false,
    diary: { records: [record] },
  };
  const [[, , read]] = routes({ query: async () => [link] });
  const load = async () =>
    (await read({ role: 'specialist', user: { review_state: 'approved' }, send: (x) => x })).patients[0];
  const patient = await load();
  assert(!('diary' in patient));
  assert.equal(patient.rows[0].pain, 5);
  for (const field of ['note', 'span', 'item']) assert(!(field in patient.rows[0]));
  link.pain = false;
  link.program_rev = 2;
  const updated = await load();
  assert(!('pain' in updated.rows[0]));
  assert.equal(updated.rows[0].item, 0);
});
