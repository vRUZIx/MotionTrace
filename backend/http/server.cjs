'use strict';
const http = require('node:http'),
  fs = require('node:fs');
const { check } = require('../shared/validation.cjs');
const { digest } = require('../shared/credentials.cjs');
const staticAssets=require('../../assets.cjs');
const file = (n) => fs.readFileSync(n, 'utf8').replace(/\r/g, '');
module.exports = function httpServer({ origin, query, lookup, events }, dispatch) {
  const online = file('cloud.html').replace(
    'Gündəlik yalnız bu brauzerdə saxlanır. Video saxlanmır. Məlumatlar şifrələnməyib. Sayt məlumatlarını silsən, gündəlik itə bilər. Cihaz dəyişəndə həmin nüsxəni bərpa et.',
    'Hesab gündəliyi serverdə saxlanır. Video cihazda qalır. Test bazası müvəqqətidir.',
  );
  check(online.includes('id="netLink"') && !online.includes("const role=$('careRole')"));
  const login = file('login.html'),
    secure = origin.startsWith('https:'),
    cookie = secure ? '__Host-mt' : 'mt';
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    function send(x, status = 200, html = false) {
      res.writeHead(status, {
        'Content-Type': (html ? 'text/html' : 'application/json') + '; charset=utf-8',
      });
      res.end(html ? x : JSON.stringify(x));
    }
    const set = (val, age) =>
      res.setHeader(
        'Set-Cookie',
        cookie +
          '=' +
          val +
          '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
          age +
          (secure ? '; Secure' : ''),
      );
    try {
      if(staticAssets.serve(req,res))return;
      const path = req.url.split('?')[0];
      if (path === '/health') {
        await query('SELECT 1');
        return send({ ok: true });
      }
      const sid = digest(
        (req.headers.cookie || '')
          .split('; ')
          .find((c) => c.startsWith(cookie + '='))
          ?.split('=')[1] || '',
      );
      const user = await lookup(sid);
      if (req.method === 'GET' && path === '/events') {
        check(!req.headers.origin || req.headers.origin === origin, 403);
        check(user, 401);
        return events.subscribe(res, user.id, sid);
      }
      if (req.method === 'GET' && path === '/admin') {
        if (!user) return send(login, 200, true);
        check(user.admin, 403, 'Admin girişi tələb olunur.');
        return send(file('admin.html').replace('__OWNER_ID__', user.id), 200, true);
      }
      if (req.method === 'GET' && path === '/') return send(user ? online : login, 200, true);
      if (req.method === 'GET' && path === '/access') return send(login, 200, true);
      check(
        req.method === 'POST' &&
          req.headers.origin === origin &&
          req.headers['content-type'] === 'application/json',
        403,
      );
      let size = 0,
        parts = [];
      for await (const chunk of req) {
        size += chunk.length;
        check(size <= 2000000, 413, 'Gündəlik çox böyükdür.');
        parts.push(chunk);
      }
      const a = JSON.parse(Buffer.concat(parts).toString());
      check(a && typeof a === 'object');
      return await dispatch({ req, res, user, path, sid, a, set, send });
    } catch (e) {
      send({ error: e.status ? e.message : 'Əməliyyat tamamlanmadı.' }, e.status || 400);
    }
  });
};
