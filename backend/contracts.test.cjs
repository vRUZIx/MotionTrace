'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const router = require('./http/router.cjs');
const modules = require('./modules/index.cjs');
const entries = modules.flatMap((register) => register({ mail: {} }));
const expected = {
  public: 'forgot verify reset register login',
  session: 'resend logoutAll password logout apply admin/api trial init state',
  specialist: 'progress.pdf program invite reply',
  patient: 'save lookup link privacy',
  linked: 'unlink',
};
const contracts = Object.entries(expected).flatMap(([policy, paths]) =>
  paths.split(' ').map((p) => ['/' + p, policy]),
);
assert.deepEqual(entries.map(([p, g]) => [p, g]).sort(), contracts.sort());
assert.throws(() => router([...entries, entries[0]]), /duplicate/);
assert.throws(() => router([['/bad', 'unknown', () => {}]]), /Invalid/);
assert.equal(require('../admin.cjs'), require('./modules/admin/service.cjs'));
assert.equal(require('../report.cjs'), require('./modules/reports/service.cjs'));
// Catch direct imports of another feature's implementation, including lazy imports.
const root = path.join(__dirname, 'modules');
for (const dir of fs.readdirSync(root, { withFileTypes: true }).filter((f) => f.isDirectory())) {
  const base = path.join(root, dir.name);
  assert(modules.includes(require(path.join(base, 'routes.cjs'))), dir.name + ' not registered');
  for (const file of fs.readdirSync(base, { recursive: true }).filter((f) => f.endsWith('.cjs'))) {
    const full = path.join(base, file);
    for (const [, spec] of fs
      .readFileSync(full, 'utf8')
      .matchAll(/require\(\s*['"](\.[^'"]+)['"]\s*\)/g)) {
      const target = require.resolve(path.resolve(path.dirname(full), spec));
      assert(
        target.startsWith(base + path.sep) ||
          target.startsWith(path.join(__dirname, 'shared') + path.sep) ||
          target === path.resolve(__dirname, '../progress.js'),
        file + ' imports ' + spec,
      );
    }
  }
}
async function exercise() {
  const dispatch = router(entries.map(([p, g]) => [p, g, () => 200]));
  const call = async (path, user, account = 'a') => {
    try {
      return await dispatch({ path, user, a: { account }, send: (_, code) => code });
    } catch (e) {
      if (!e.status) throw e;
      return e.status;
    }
  };
  const patient = { id: 'a', role: 'patient' };
  const pending = { id: 'a', role: 'specialist', review_state: 'pending' };
  const approved = { ...pending, review_state: 'approved' };
  for (const [p, g] of contracts) {
    assert.equal(await call(p, null), g === 'public' ? 200 : 401, p);
    assert.equal(await call(p, patient, 'b'), g === 'public' || p === '/init' ? 200 : 401, p);
    assert.equal(await call(p, patient), g === 'specialist' ? 403 : 200, p);
    assert.equal(await call(p, pending), ['session', 'public'].includes(g) ? 200 : 403, p);
    assert.equal(await call(p, approved), g === 'patient' ? 403 : 200, p);
  }
  assert.equal(await call('/unknown', patient), 403);
  console.log(
    'PASS: module boundaries, ' + entries.length + ' POST routes and five access scenarios per route',
  );
}
exercise().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
