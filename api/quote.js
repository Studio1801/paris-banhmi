// POST /api/quote  { street, unit?, city, state, zip, phone? }  ->  fee and ETA from Uber Direct. Free to call.
const { PICKUP, isLive, uber, phone, dropoffAddress, send, route } = require('./_uber');

module.exports = route(['POST'], async (req, res) => {
  const b = req.body || {};
  const q = await uber('/delivery_quotes', {
    method: 'POST',
    body: {
      pickup_address: JSON.stringify(PICKUP.address),
      dropoff_address: dropoffAddress(b),
      pickup_phone_number: PICKUP.phone,
      dropoff_phone_number: phone(b.phone) || undefined,
    },
  });
  send(res, 200, {
    mode: isLive() ? 'live' : 'test',
    quoteId: q.id,
    feeCents: q.fee,
    currency: q.currency_type || q.currency || 'USD',
    etaMinutes: q.duration,
    pickupEtaMinutes: q.pickup_duration,
    dropoffEta: q.dropoff_eta,
    expires: q.expires,
  });
});
