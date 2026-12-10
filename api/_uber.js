// Shared helpers for the Uber Direct endpoints. Files starting with "_" are not exposed as routes.
const crypto = require('crypto');

const AUTH_URL = 'https://auth.uber.com/oauth/v2/token';
const API_BASE = 'https://api.uber.com/v1/customers';

// Test mode is the default. A real driver is only ever requested when UBER_LIVE=1.
const isLive = () => process.env.UBER_LIVE === '1';

const PICKUP = {
  name: process.env.PICKUP_NAME || 'Paris Banh Mi Lincoln',
  // Placeholder number until the owner confirms the real handoff phone.
  phone: process.env.PICKUP_PHONE || '+14025550100',
  address: {
    street_address: [process.env.PICKUP_STREET || '1701 Pine Lake Rd', process.env.PICKUP_UNIT || 'Suite 7'],
    city: process.env.PICKUP_CITY || 'Lincoln',
    state: process.env.PICKUP_STATE || 'NE',
    zip_code: process.env.PICKUP_ZIP || '68512',
    country: 'US',
  },
};

function httpError(status, message, detail) {
  const e = new Error(message);
  e.status = status;
  e.detail = detail;
  return e;
}

function setting(name) {
  const v = (process.env[name] || '').trim().replace(/^["']|["']$/g, '');
  if (!v) throw httpError(500, 'Server setting missing: ' + name);
  return v;
}

let cached = { token: null, exp: 0 };
async function getToken() {
  if (cached.token && Date.now() < cached.exp - 60000) return cached.token;
  const ask = async scope => {
    const f = { client_id: setting('UBER_CLIENT_ID'), client_secret: setting('UBER_CLIENT_SECRET'), grant_type: 'client_credentials' };
    if (scope) f.scope = scope;
    const r = await fetch(AUTH_URL, { method: 'POST', body: new URLSearchParams(f) });
    return { r, j: await r.json().catch(() => ({})) };
  };
  // Documented scope first. If this app is rejected for it, retry once with no scope to see what Uber allows.
  let { r, j } = await ask(process.env.UBER_SCOPE || 'eats.deliveries');
  let retried = false;
  if (!j.access_token && j.error === 'invalid_scope') { retried = true; ({ r, j } = await ask('')); }
  if (!r.ok || !j.access_token) {
    throw httpError(502, 'Uber sign-in failed', { status: r.status, error: j.error, message: j.error_description || j.message, retriedWithoutScope: retried });
  }
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000, scope: j.scope };
  return cached.token;
}

async function uber(path, { method = 'GET', body } = {}) {
  const token = await getToken();
  const url = API_BASE + '/' + encodeURIComponent(setting('UBER_CUSTOMER_ID')) + path;
  const r = await fetch(url, {
    method,
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw httpError(r.status >= 500 ? 502 : r.status, j.message || 'Uber request failed', j);
  return j;
}

// Staff-only actions (sending or cancelling a driver). Set STAFF_PIN in Vercel.
// With no PIN set, only test mode is allowed through.
function requireStaff(req) {
  const pin = process.env.STAFF_PIN;
  if (!pin) {
    if (isLive()) throw httpError(503, 'STAFF_PIN must be set before live deliveries');
    return;
  }
  const given = String(req.headers['x-staff-pin'] || '');
  const a = Buffer.from(given), b = Buffer.from(pin);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw httpError(401, 'Wrong staff PIN');
}

const clean = (v, max = 120) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function phone(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length === 10) return '+1' + d;
  if (d.length === 11 && d[0] === '1') return '+' + d;
  return '';
}

function dropoffAddress(a) {
  const street = clean(a && a.street), city = clean(a && a.city, 60), state = clean(a && a.state, 2).toUpperCase();
  const zip = clean(a && a.zip, 10), unit = clean(a && a.unit, 30);
  if (!street || !city || !/^[A-Z]{2}$/.test(state) || !/^\d{5}(-\d{4})?$/.test(zip)) {
    throw httpError(400, 'Enter street, city, 2-letter state and 5-digit ZIP');
  }
  return JSON.stringify({ street_address: unit ? [street, unit] : [street], city, state, zip_code: zip, country: 'US' });
}

function send(res, status, data) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(data);
}

// Wraps a handler: method check, JSON errors, no stack traces to the browser.
function route(methods, fn) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) {
        res.setHeader('Allow', methods.join(', '));
        throw httpError(405, 'Method not allowed');
      }
      await fn(req, res);
    } catch (e) {
      send(res, e.status || 500, { error: e.message, detail: e.detail });
    }
  };
}

module.exports = { PICKUP, isLive, uber, requireStaff, clean, phone, dropoffAddress, send, route, httpError };
