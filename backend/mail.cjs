'use strict';
const { token, digest } = require('./shared/credentials.cjs');
module.exports = function mail(query, origin, testMailer) {
  const deliver =
    process.env.RESEND_API_KEY && process.env.MAIL_FROM
      ? async (to, kind, key) => {
          const reset = kind === 'reset';
          const subject = reset ? 'MotionTrace · Şifrənin bərpası' : 'MotionTrace · E-poçtu təsdiqlə';
          const text =
            subject +
            '\n\nBu birdəfəlik keçidi 20 dəqiqə ərzində aç:\n' +
            origin +
            '/access#' +
            kind +
            '=' +
            key +
            '\n\nSorğunu sən göndərməmisənsə, məktubu nəzərə alma. Keçidi heç kimlə paylaşma.';
          const r = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            redirect: 'error',
            signal: AbortSignal.timeout(10000),
            headers: {
              Authorization: 'Bearer ' + process.env.RESEND_API_KEY,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }),
          });
          if (!r.ok) throw Error('Delivery failed');
        }
      : null;
  const mailer = testMailer || deliver;
  const testAddress = process.env.MAIL_TEST_TO?.trim().toLowerCase();
  const mailEnabled = (email) =>
    !!mailer &&
    (testAddress ? email === testAddress : !/@resend\.dev/i.test(process.env.MAIL_FROM || ''));

  async function issue(email, kind) {
    if (!mailEnabled(email)) return;
    const raw = token();
    const [m] = await query(
      `UPDATE members SET ${kind}_key=$1,${kind}_until=now()+interval '20 minutes' WHERE email=$2 AND (${kind}_until IS NULL OR ${kind}_until<now()+interval '19 minutes') RETURNING id`,
      digest(raw),
      email,
    );
    if (m) await mailer(email, kind, raw);
  }
  function queue(email, kind) {
    issue(email, kind).catch(() => console.error('Mail delivery failed', kind));
  }
  return { mailer, mailEnabled, issue, queue };
};
