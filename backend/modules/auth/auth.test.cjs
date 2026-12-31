'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const register = require('./routes.cjs');
test('Concurrent password operations share a gate and release it on rejection', async () => {
  const hashGate = { busy: false };
  let resume;
  const pending = new Promise((resolve) => {
    resume = resolve;
  });
  const routes = register({ query: () => pending, hashGate, mail: {}, limit: () => {} });
  const reset = routes.find(([p]) => p === '/reset')[2];
  const ctx = { path: '/reset', a: { key: 'a'.repeat(64), password: 'synthetic-only' } };
  const first = reset(ctx);
  await assert.rejects(reset(ctx), { status: 429 });
  resume([]);
  await assert.rejects(first, { status: 400 });
  assert.equal(hashGate.busy, false);
});
