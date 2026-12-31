const http = require('http'),
  fs = require('fs'),
  assets = require('./assets.cjs');
http
  .createServer((req, res) => {
    if (assets.serve(req, res)) return;
    const path = req.url.split('?')[0],
      f = path === '/' ? 'index.html' : path.slice(1);
    if (!['index.html', 'sw.js', 'manifest.webmanifest', '180.png', '192.png', '512.png'].includes(f)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      'Content-Type':
        {
          'index.html': 'text/html',
          'sw.js': 'application/javascript',
          'manifest.webmanifest': 'application/manifest+json',
        }[f] || 'image/png',
    });
    fs.createReadStream(__dirname + '/pwa/' + f).pipe(res);
  })
  .listen(Number(process.env.MT_PREVIEW_PORT || 9003), '127.0.0.1', function () {
    process.send?.(this.address().port);
  });
setTimeout(() => process.exit(), 180000);
