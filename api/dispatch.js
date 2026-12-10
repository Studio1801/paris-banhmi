// POST /api/dispatch  (staff only)  { quoteId, orderRef, dropoff:{name, phone, street, unit?, city, state, zip, notes?}, items:[{name, quantity}] }
const { PICKUP, isLive, uber, requireStaff, clean, phone, dropoffAddress, send, route, httpError } = require('./_uber');

module.exports = route(['POST'], async (req, res) => {
  requireStaff(req);
  const b = req.body || {};
  const d = b.dropoff || {};
  const quoteId = clean(b.quoteId, 100);
  const dropPhone = phone(d.phone);
  if (!quoteId) throw httpError(400, 'Get a quote first');
  if (!clean(d.name, 80)) throw httpError(400, 'Customer name is required');
  if (!dropPhone) throw httpError(400, 'Enter a 10-digit customer phone number');
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 30).map(i => ({
    name: clean(i && i.name, 80) || 'Item',
    quantity: Math.max(1, Math.min(99, parseInt(i && i.quantity, 10) || 1)),
    size: 'small',
  }));
  if (!items.length) throw httpError(400, 'Add at least one item');

  const body = {
    quote_id: quoteId,
    pickup_name: PICKUP.name,
    pickup_address: JSON.stringify(PICKUP.address),
    pickup_phone_number: PICKUP.phone,
    dropoff_name: clean(d.name, 80),
    dropoff_address: dropoffAddress(d),
    dropoff_phone_number: dropPhone,
    dropoff_notes: clean(d.notes, 200) || undefined,
    manifest_items: items,
    manifest_reference: clean(b.orderRef, 60) || undefined,
    external_id: clean(b.orderRef, 60) || undefined,
  };
  const tip = Math.max(0, Math.min(2000, parseInt(b.tipCents, 10) || 0));
  if (tip) body.tip = tip; // cents, paid to the courier
  if (b.photoProof) body.dropoff_verification = { picture: true };
  // Test mode: Uber's Robo Courier plays the driver. No real driver, no charge.
  if (!isLive()) body.test_specifications = { robo_courier_specification: { mode: 'auto' } };

  let r;
  try {
    r = await uber('/deliveries', { method: 'POST', body });
  } catch (e) {
    if (!isLive() && /test_specifications/.test(JSON.stringify(e.detail || ''))) {
      throw httpError(409, 'Uber treats these keys as production, so a fake test driver is not available. Nothing was sent or charged. Set UBER_LIVE=1 only when you really want a paid driver.');
    }
    throw e;
  }
  send(res, 200, {
    mode: isLive() ? 'live' : 'test',
    deliveryId: r.id,
    status: r.status,
    trackingUrl: r.tracking_url,
    feeCents: r.fee,
  });
});
