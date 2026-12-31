'use strict';
const fs = require('node:fs'),
  crypto = require('node:crypto');
const source = {
  bundle: 'vision_bundle.mjs',
  loader: 'wasm/vision_wasm_internal.js',
  wasm: 'wasm/vision_wasm_internal.wasm',
  model: 'pose.task',
  human: 'athlete.glb',
  three: 'three.min.js',
};
const types = {
  js: 'text/javascript',
  mjs: 'text/javascript',
  wasm: 'application/wasm',
  glb: 'model/gltf-binary',
};
const urls = {},
  files = new Map();
for (const [key, path] of Object.entries(source)) {
  const file = __dirname + '/vendor/' + path;
  const ext = path.split('.').pop();
  const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
  const url = 'assets/' + key + '-' + hash + '.' + ext;
  urls[key] = './' + url;
  files.set('/' + url, { file, type: types[ext] || 'application/octet-stream' });
}
function serve(req, res) {
  const item = files.get(req.url.split('?')[0]);
  if (!item || !['GET', 'HEAD'].includes(req.method)) return false;
  res.writeHead(200, {
    'Content-Type': item.type,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Content-Length': fs.statSync(item.file).size,
  });
  if (req.method === 'HEAD') res.end();
  else
    fs.createReadStream(item.file)
      .on('error', () => res.destroy())
      .pipe(res);
  return true;
}
module.exports = { urls, files, serve, source };
