// GET  /api/notify                -> { ready, reason } whether automatic customer texts can be sent
// POST /api/notify (staff only)   { to, kind, name, url } -> sends one fixed delivery text through Twilio
//
// Only three fixed messages can be sent, so this endpoint cannot be used to text anything else.
// Needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM and STAFF_PIN set in Vercel.
const { requireStaff, clean, phone, send, route, httpError } = require('./_uber');

const STORE = process.env.PICKUP_NAME_SHORT || 'Paris Bánh Mì';
const TEXTS = {
  onway: (n, u) => `Hi ${n}, your ${STORE} order is on the way.${u ? ' Track it: ' + u : ''}`,
  arriving: (n) => `Hi ${n}, your ${STORE} driver is almost at your door.`,
  delivered: (n) => `Hi ${n}, your ${STORE} order was delivered. Enjoy! Problem with it? Call us at ${process.env.PICKUP_PHONE_DISPLAY || '(531) 350-6021'}.`,
};

function ready() {
  const miss = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM'].filter(k => !process.env[k]);
  if (miss.length) return { ready: false, reason: 'Text messages are not connected yet.' };
  if (!process.env.STAFF_PIN) return { ready: false, reason: 'Set a staff PIN before texts can be sent.' };
  return { ready: true };
}

module.exports = route(['GET', 'POST'], async (req, res) => {
  const r = ready();
  if (req.method === 'GET') return send(res, 200, r);
  if (!r.ready) throw httpError(501, r.reason);
  requireStaff(req);
  const b = req.body || {};
  const to = phone(b.to);
  const make = TEXTS[b.kind];
  if (!to || !make) throw httpError(400, 'Send { to, kind: onway | arriving | delivered, name }');
  const first = clean(b.name, 40).split(' ')[0] || 'there';
  const url = /^https:\/\/([\w-]+\.)*(uber|ubereats)\.com\//.test(String(b.url || '')) ? clean(b.url, 300) : '';
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const t = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(sid + ':' + process.env.TWILIO_AUTH_TOKEN).toString('base64') },
    body: new URLSearchParams({ To: to, From: process.env.TWILIO_FROM, Body: make(first, url) }),
  });
  const j = await t.json().catch(() => ({}));
  if (!t.ok) throw httpError(502, 'The text did not send', { code: j.code, message: j.message });
  send(res, 200, { sent: true, kind: b.kind });
});
