'use strict';
// Run after node build.cjs. Uses only a synthetic camera and a temporary browser profile.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const server = spawn(process.execPath, ['host.cjs'], {
  env: { ...process.env, MT_PREVIEW_PORT: '0' },
  stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
});
async function run() {
  const [port] = await once(server, 'message');
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--enable-unsafe-swiftshader',
    ],
  });
  try {
    for (const portable of [false, true]) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      const errors = [],
        assets = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (r) => {
        if (r.url().includes('/assets/')) assets.push(r.url());
      });
      if (portable) await ctx.setOffline(true);
      await page.goto(
        portable
          ? pathToFileURL(path.resolve('MotionTrace_Rehab.html')).href
          : 'http://127.0.0.1:' + port + '/',
      );
      await page.waitForFunction(() => !!document.getElementById('goAnalyze')?.onclick);
      assert.equal(assets.length, 0);
      if (!portable) {
        const download = page.locator('#downloadModels');
        await download.waitFor({ state: 'attached' });
        await page.waitForFunction(() => !document.getElementById('downloadModels').hidden);
        await download.evaluate((b) => b.click());
        await page.waitForFunction(() =>
          document.getElementById('offline').textContent.includes('AI oflayn istifadəyə hazırdır'),
        );
        await ctx.setOffline(true);
        await page.reload();
      }
      await page.evaluate(() => document.querySelector('#goAnalyze').click());
      await page.waitForFunction(
        () =>
          document.querySelector('#orbit').getAttribute('data-engine') &&
          !document.querySelector('#orbit').hidden,
      );
      await page.evaluate(() => document.querySelector('#camera').click());
      await page.waitForFunction(() => document.querySelector('#video').currentTime > 0);
      assert.deepEqual(errors, []);
      console.log('PASS', portable ? 'Single-file' : 'PWA', 'offline 3D and virtual camera');
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.kill());
