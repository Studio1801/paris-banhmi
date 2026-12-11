// GET  /api/email              -> { ready, reason } whether the website can send customer emails itself
// POST /api/email (staff only) { to, subject, body, replyTo? } -> sends one plain text email through Resend
//
// Used for catering confirmations. Needs RESEND_API_KEY and EMAIL_FROM (for example
// "Paris Banh Mi <orders@yourdomain.com>") set in Vercel, plus STAFF_PIN.
// Until those exist the dashboard opens the owner's own email app with the message filled in.
const { requireStaff, clean, send, route, httpError } = require('./_uber');

function ready() {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return { ready: false, reason: 'Email sending is not connected yet.' };
  if (!process.env.STAFF_PIN) return { ready: false, reason: 'Set a staff PIN before emails can be sent.' };
  return { ready: true };
}

module.exports = route(['GET', 'POST'], async (req, res) => {
  const r = ready();
  if (req.method === 'GET') return send(res, 200, r);
  if (!r.ready) throw httpError(501, r.reason);
  requireStaff(req);
  const b = req.body || {};
  const to = clean(b.to, 160);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(to)) throw httpError(400, 'That email address does not look right');
  const subject = clean(b.subject, 140).replace(/[\r\n]+/g, ' ');
  const body = clean(b.body, 1600);
  if (!subject || !body) throw httpError(400, 'Add a subject and a message');
  const payload = { from: process.env.EMAIL_FROM, to: [to], subject, text: body };
  const reply = process.env.EMAIL_REPLY_TO;
  if (reply) payload.reply_to = reply;
  const t = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const j = await t.json().catch(() => ({}));
  if (!t.ok) throw httpError(502, 'The email did not send', { message: j.message });
  send(res, 200, { sent: true });
});
