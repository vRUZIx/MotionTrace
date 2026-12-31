'use strict';
// Optional integration test. Run npm run test:sync with playwright-core and Chrome installed.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { PGlite } = require('@electric-sql/pglite');
const create = require('./server.cjs');
const { once } = require('node:events');
const origin = 'http://127.0.0.1:19247';
async function test() {
  const db = new PGlite();
  let server, browser;
  try {
    server = await create(db, origin, async () => {});
    server.listen(19247, '127.0.0.1');
    await once(server, 'listening');
    browser = await chromium.launch({ channel: 'chrome' });
    const errors = [];
    assert.equal((await fetch(origin + '/events')).status, 401);
    const streams = new Set();
    const signals = new Set();
    let loads = 0;
    async function open(role, label) {
      const context = await browser.newContext();
      const res = await context.request.post(origin + '/register', {
        headers: { origin },
        data: { role, label, email: role + '@example.test', password: 'example-pass-test-2026' },
      });
      assert.equal(res.status(), 200);
      if (role === 'specialist')
        await db.query(
          "UPDATE members SET review_state='approved',verified=true WHERE role='specialist'",
        );
      const page = await context.newPage();
      page.on('response', (response) => {
        if (
          response.url() === origin + '/events' &&
          response.status() === 200 &&
          response.headers()['content-type']?.startsWith('text/event-stream')
        )
          streams.add(role);
      });
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      cdp.on('Network.eventSourceMessageReceived', (event) => {
        if (event.data === 'changed') signals.add(role);
      });
      page.on('pageerror', (err) => {
        console.error(err.message);
        errors.push(err.message);
      });
      page.on('load', () => loads++);
      page.setDefaultTimeout(15500);
      await page.goto(origin);
      await page.locator('#netName').filter({ hasText: label }).waitFor({ state: 'attached' });
      return page;
    }
    const m = await open('specialist', 'DemoPro'),
      p = await open('patient', 'DemoPatient');
    await m.click('#newCode');
    await m.waitForFunction(() => /[A-F0-9]{12}/.test(document.querySelector('#codeOut').textContent));
    await p.fill('#inviteCode', await m.innerText('#codeOut'));
    await p.click('#lookup');
    await p.check('#painOpt');
    await p.click('#acceptNet');
    await m.click('#rxEdit');
    await m.fill('#rxTitle', 'DemoPlan');
    await m.fill('#rxEnd', await m.inputValue('#rxStart'));
    for (const day of await m.locator('#rxDays input').all()) await day.check();
    await m.fill('#rxItems [name=name]', 'DemoExercise');
    await m.fill('#rxItems [name=sets]', '1');
    await m.fill('#rxItems [name=amount]', '10');
    await m.selectOption('#rxItems [name=unit]', 'reps');
    await m.click('#rxSubmit');
    await p.locator('#rxPatient').getByText('DemoPlan').waitFor();
    console.log('PASS link and program delivery');
    await p.click('#rxPatient summary');
    const fields = p.locator('#rxPatient details select');
    await fields.nth(0).selectOption({ index: 1 });
    await fields.nth(1).selectOption('3');
    await p.click('#rxPatient details button');
    await m.locator('.netLog').getByText('Ağrı 3/10').waitFor();
    assert.match(await m.innerText('#netView'), /10 təkrar/);
    assert.match(await m.innerText('#netView'), /100%/);
    await p.uncheck('#painOpt');
    await p.click('#acceptNet');
    await m.locator('.netLog').getByText('Ağrı 3/10').waitFor({ state: 'detached' });
    assert.match(await m.innerText('.netLog'), /10 təkrar/);
    console.log('PASS 10/10, 100%, pain sharing and withdrawal');
    await m.fill('#netText', 'DemoDraft');
    await m.click('#rxEdit');
    await m.locator('#rxDialog[open]').waitFor();
    p.once('dialog', (dialog) => dialog.accept());
    await p.click('#removeNet');
    await m.locator('#netList').getByText('Bağlantı gözlənilir.').waitFor({ state: 'attached' });
    assert.equal(await m.locator('#rxDialog[open]').count(), 0, 'Stale program editor after unlink');
    assert.equal(await m.inputValue('#rxTitle'), '');
    assert.equal(await m.inputValue('#netText'), '');
    assert.equal(await m.locator('#rxItems fieldset').count(), 0);
    assert.doesNotMatch(await m.textContent('body'), /DemoPatient|DemoPlan|DemoExercise/);
    assert.deepEqual(errors, []);
    assert.equal(loads, 2);
    assert.equal(streams.size, 2);
    assert.equal(signals.size, 2);
    console.log('PASS both roles received live SSE invalidations');
    console.log('PASS unlink cleared patient, editor and draft without reload');
  } finally {
    await browser?.close();
    server?.closeAllConnections();
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    await db.close();
  }
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
