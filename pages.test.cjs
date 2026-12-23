const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync('pwa/' + file, 'utf8');
const html = read('index.html');
assert.doesNotMatch(html, /__(APP|CORE|ASSETS|LICENSE)__/);
for (const id of ['orbit', 'angles', 'entry', 'camera', 'routine', 'voiceToggle', 'goHistory']) {
  assert.ok(html.includes('id="' + id + '"'), 'Missing control: ' + id);
}
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length, 3);
for (const [, code] of scripts) new Function(code);
assert.ok(html.includes(fs.readFileSync('vendor/pose.task').toString('base64')));
const manifest = JSON.parse(read('manifest.webmanifest'));
assert.equal(manifest.scope, './');
assert.equal(manifest.start_url, './');
for (const {src} of manifest.icons) assert.ok(fs.existsSync('pwa/' + src));
assert.match(read('sw.js'), /-v[a-f0-9]{16}/);
assert.ok(html.includes("register('./sw.js')"));
console.log('Pages build verified');
