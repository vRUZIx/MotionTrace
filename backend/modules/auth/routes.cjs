'use strict';
const { check, validText } = require('../../shared/validation.cjs');
const crypto = require('node:crypto');
const { token, digest, uid, password } = require('../../shared/credentials.cjs');
module.exports = function authRoutes({
  query,
  limit,
  hashGate,
  mail: { mailer, mailEnabled, issue, queue },
}) {
  async function forgot({ req, a, send }) {
    check(mailer, 503, 'Poçt xidməti hələ qoşulmayıb.');
    const email = String(a.email || '')
      .trim()
      .toLowerCase();
    check(validText(email, 254));
    limit('forgot' + email, 4);
    limit(
      'recovery' + (req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').at(-1),
      25,
    );
    check(mailEnabled(email), 503, 'Sınaq rejimində bu ünvan üçün poçt xidməti bağlıdır.');
    queue(email, 'reset');
    return send({ ok: true });
  }
  async function recover({ path, a, set, send }) {
    check(typeof a.key === 'string' && /^[a-f0-9]{64}$/.test(a.key));
    const key = digest(a.key),
      invalid = 'Keçid etibarsızdır və ya vaxtı bitib.';
    if (path === '/verify') {
      const rows = await query(
        'UPDATE members SET verified=true,verify_key=NULL WHERE verify_key=$1 AND verify_until>now() RETURNING id',
        key,
      );
      check(rows.length, 400, invalid);
      return send({ ok: true });
    }
    check(validText(a.password, 128) && a.password.length >= 12);
    check(!hashGate.busy, 429, 'Yenidən sına.');
    hashGate.busy = true;
    try {
      const found = await query('SELECT id FROM members WHERE reset_key=$1 AND reset_until>now()', key);
      check(found.length, 400, invalid);
      const salt = token(),
        hash = (await password(a.password, salt)).toString('hex');
      const rows = await query(
        'WITH changed AS (UPDATE members SET salt=$1,hash=$2,verified=true,verify_key=NULL,reset_key=NULL,invite=NULL WHERE reset_key=$3 AND reset_until>now() RETURNING id), revoked AS (DELETE FROM sessions WHERE member IN (SELECT id FROM changed)) SELECT id FROM changed',
        salt,
        hash,
        key,
      );
      check(rows.length, 400, invalid);
      set('', 0);
      return send({ ok: true });
    } finally {
      hashGate.busy = false;
    }
  }
  async function authenticate({ path, req, a, sid, set, send }) {
    const email = String(a.email || '')
      .trim()
      .toLowerCase();
    check(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
        email.length <= 254 &&
        validText(a.password, 128) &&
        a.password.length >= 12,
    );
    limit('email' + email, 15);
    limit('auth' + (req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').at(-1), 60);
    check(!hashGate.busy, 429, 'Giriş xidməti məşğuldur. Yenidən sına.');
    hashGate.busy = true;
    try {
      const [m] = await query('SELECT id,salt,hash,suspended FROM members WHERE email=$1', email);
      const salt = m?.salt || token(),
        hash = await password(a.password, salt);
      let id = m?.id;
      if (path === '/register') {
        check(!m, 409, 'Qeydiyyat alınmadı. Giriş etməyi sına.');
        check(validText(a.label, 42) && ['patient', 'specialist'].includes(a.role));
        id = uid();
        await query(
          'INSERT INTO members (id,email,label,role,salt,hash) VALUES($1,$2,$3,$4,$5,$6)',
          id,
          email,
          a.label.trim(),
          a.role,
          salt,
          hash.toString('hex'),
        );
        if (mailer) queue(email, 'verify');
      } else
        check(
          m && crypto.timingSafeEqual(hash, Buffer.from(m.hash, 'hex')),
          401,
          'E-poçt və ya şifrə yanlışdır.',
        );
      check(!m?.suspended, 403, 'Hesab dayandırılıb.');
      const key = token();
      await query('DELETE FROM sessions WHERE expires<=now() OR id=$1', sid);
      await query("INSERT INTO sessions VALUES($1,$2,now()+interval '12 hours')", digest(key), id);
      set(key, 43200);
      return send({ ok: true });
    } finally {
      hashGate.busy = false;
    }
  }
  async function resend({ id, user, send }) {
    check(user.mailReady, 503, 'Poçt xidməti hələ qoşulmayıb.');
    check(!user.verified);
    limit('verify' + id, 4);
    try {
      await issue(user.email, 'verify');
    } catch {
      check(false, 503, 'Məktub göndərilmədi. Bir dəqiqədən sonra yenidən sına.');
    }
    return send({ ok: true });
  }
  async function logoutAll({ id, set, send }) {
    await query('DELETE FROM sessions WHERE member=$1', id);
    set('', 0);
    return send({ ok: true });
  }
  async function changePassword({ id, a, sid, set, send }) {
    check(
      validText(a.current, 128) && validText(a.next, 128) && a.next.length >= 12 && a.current !== a.next,
      400,
      'Yeni şifrə ən azı 12 simvol olmalı və əvvəlkindən fərqlənməlidir.',
    );
    limit('password' + id, 8);
    check(!hashGate.busy, 429, 'Yenidən sına.');
    hashGate.busy = true;
    try {
      const [m] = await query('SELECT salt,hash FROM members WHERE id=$1', id);
      check(
        m && crypto.timingSafeEqual(await password(a.current, m.salt), Buffer.from(m.hash, 'hex')),
        403,
        'Cari şifrə yanlışdır.',
      );
      const salt = token(),
        hash = (await password(a.next, salt)).toString('hex');
      const [updated] = await query(
        'WITH changed AS (UPDATE members SET salt=$1,hash=$2,reset_key=NULL WHERE id=$3 AND hash=$4 AND EXISTS (SELECT 1 FROM sessions WHERE id=$5 AND member=$3 AND expires>now()) RETURNING id), revoked AS (DELETE FROM sessions WHERE member IN (SELECT id FROM changed)) SELECT id FROM changed',
        salt,
        hash,
        id,
        m.hash,
        sid,
      );
      check(updated, 401);
      set('', 0);
      return send({ ok: true });
    } finally {
      hashGate.busy = false;
    }
  }
  async function logout({ sid, set, send }) {
    await query('DELETE FROM sessions WHERE id=$1', sid);
    set('', 0);
    return send({ ok: true });
  }
  return [
    ['/forgot', 'public', forgot],
    ['/verify', 'public', recover],
    ['/reset', 'public', recover],
    ['/register', 'public', authenticate],
    ['/login', 'public', authenticate],
    ['/resend', 'session', resend],
    ['/logoutAll', 'session', logoutAll],
    ['/password', 'session', changePassword],
    ['/logout', 'session', logout],
  ];
};
