// GET  /api/delivery?id=...            -> live status, courier, tracking link
// POST /api/delivery { id, action:"cancel" }  (staff only) -> cancels the delivery
const { isLive, uber, requireStaff, clean, send, route, httpError } = require('./_uber');

const shape = r => ({
  mode: isLive() ? 'live' : 'test',
  deliveryId: r.id,
  status: r.status,
  complete: !!r.complete,
  trackingUrl: r.tracking_url,
  feeCents: r.fee,
  pickupEta: r.pickup_eta,
  dropoffEta: r.dropoff_eta,
  pickupLoc: r.pickup && r.pickup.location && r.pickup.location.lat ? r.pickup.location : null,
  dropoffLoc: r.dropoff && r.dropoff.location && r.dropoff.location.lat ? r.dropoff.location : null,
  imminent: !!r.courier_imminent,
  proof: (r.dropoff && r.dropoff.verification && ((r.dropoff.verification.picture && r.dropoff.verification.picture.image_url) || (r.dropoff.verification.signature && r.dropoff.verification.signature.image_url))) || null,
  courier: r.courier ? { name: r.courier.name, vehicle: [r.courier.vehicle_color, r.courier.vehicle_make, r.courier.vehicle_model].filter(Boolean).join(' ') || r.courier.vehicle_type, phone: r.courier.phone_number, photo: r.courier.img_href, rating: r.courier.rating, location: r.courier.location } : null,
});

module.exports = route(['GET', 'POST'], async (req, res) => {
  if (req.method === 'GET') {
    const id = clean(req.query && req.query.id, 100);
    if (!id) throw httpError(400, 'Missing delivery id');
    return send(res, 200, shape(await uber('/deliveries/' + encodeURIComponent(id))));
  }
  requireStaff(req);
  const b = req.body || {};
  const id = clean(b.id, 100);
  if (!id || b.action !== 'cancel') throw httpError(400, 'Send { id, action: "cancel" }');
  send(res, 200, shape(await uber('/deliveries/' + encodeURIComponent(id) + '/cancel', { method: 'POST' })));
});
