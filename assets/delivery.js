/* Delivery dispatch board.
   Website orders marked "Delivery" land in "Needs a driver" with the customer's
   name, phone, address and bag already filled in. Each one is priced live with
   Uber Direct, sent with one tap, then tracked step by step until the door. */
(function () {
  var P = window.PBM, $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
  var digits = function (s) { return String(s || '').replace(/\D/g, ''); };
  var M = 60000, ENDED = ['delivered', 'canceled', 'returned'];
  var STEPS = [['pending', 'Requested'], ['pickup', 'Driver on the way'], ['pickup_complete', 'Picked up'], ['dropoff', 'Almost there'], ['delivered', 'Delivered']];
  var LABEL = { pending: 'Finding a driver', pickup: 'Driver heading to the counter', pickup_complete: 'Picked up', dropoff: 'Almost at the door', delivered: 'Delivered', canceled: 'Cancelled', returned: 'Returned to the store' };
  var STORE = '1701 Pine Lake Rd';
  var ICON = {
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    call: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    text: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    map: '<svg viewBox="0 0 24 24"><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    car: '<svg viewBox="0 0 24 24"><path d="M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16M4 16h16v3H4zM7 19v1M17 19v1"/><circle cx="8" cy="16.5" r=".6"/><circle cx="16" cy="16.5" r=".6"/></svg>',
    redo: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M5 4h14v12l-4 4H5zM15 20v-4h4"/></svg>'
  };
  function clock(t) { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }); }
  function inMin(t) { var m = Math.round((t - Date.now()) / M); return m <= 0 ? 'any minute' : 'in ' + m + ' min'; }
  var LDAY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric' });
  function isToday(t) { return LDAY.format(new Date(t)) === LDAY.format(new Date()); } // the store's own day, Lincoln time
  function bag(o) { return o.items.map(function (l) { return l.id === 'PHONE' ? l.name : l.qty + '× ' + l.name; }).join(', '); }
  function addrLine(a) { return a ? a.street + (a.unit ? ', ' + a.unit : '') : ''; }
  function initials(n) { return String(n || '?').split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); }
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2800); }
  function ds(s) { return P.dset(s); }
  var tips = {}, armedSend = null, dview = 'live', histRange = 'today';
  var pin = ''; try { pin = sessionStorage.getItem('pbm.pin') || ''; } catch (e) {}

  function api(path, body) {
    var opts = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    if (body && pin) opts.headers['x-staff-pin'] = pin;
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        var e = new Error(j.error || 'Delivery is not connected here (error ' + r.status + ').'); e.status = r.status; throw e;
      });
    });
  }

  /* ---------- sample runs, so the board shows how it moves before the first real order ---------- */
  var SIM = [0, 1.5, 9, 13, 24];
  function sim(d) {
    if (!d.sample) return d;
    var el = (Date.now() - d.at) / M, st = 'pending', h = {};
    SIM.forEach(function (m, i) { if (el >= m) { st = STEPS[i][0]; h[st] = d.at + m * M; } });
    return Object.assign({}, d, { status: st, history: h, dropoffEta: d.at + 24 * M, pickupEta: d.at + 9 * M });
  }

  /* ---------- who is waiting ---------- */
  function runFor(s, no) { return (s.deliveries || []).filter(function (d) { return d.orderNo === no && d.status !== 'canceled' && d.status !== 'returned'; })[0]; }
  function lastCancel(s, no) { return (s.deliveries || []).some(function (d) { return d.orderNo === no && d.status === 'canceled'; }); }
  function queue(s) { return s.orders.filter(function (o) { return o.type === 'delivery' && o.status !== 'canceled' && !(o.status === 'done' && !runFor(s, o.no)) && !runFor(s, o.no); }); }
  function runs(s) { return (s.deliveries || []).map(sim); }
  // when to send a driver for a scheduled order: door time minus the trip time Uber quoted (or 35 min)
  function sendAt(o) { var q = quotes[o.no]; return o.scheduledFor ? o.scheduledFor - ((q && q.eta) || 35) * M : 0; }
  function isLater(o) { return o.scheduledFor && sendAt(o) - Date.now() > 2 * M; }
  function fromTray(i) {
    var t = P.load().trays[i]; if (!t) return;
    openTab(); openNew(null); trayFrom = i;
    $('#dlNewT').textContent = 'Deliver the tray order for ' + t.name;
    $('#nName').value = t.name; $('#nPhone').value = t.phone || '';
    $('#nBag').value = t.trays + ' office trays, ' + t.trays * 6 + ' bánh mì' + (t.co ? ' for ' + t.co : '');
    $('#nTotal').value = (t.est || 0).toFixed(2);
    $('#nNote').value = t.co ? 'Office order: ' + t.co : '';
    var m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t.time || ''), mins = m ? (+m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + +m[2] : 11 * 60 + 30;
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
    $('#nWhen').value = t.date + 'T' + p2(Math.floor(mins / 60)) + ':' + p2(mins % 60);
    setTimeout(function () { $('#nStreet').focus(); }, 320);
  }
  window.PBMDL_fromTray = fromTray;
  window.PBMDL = { badge: function (s) { return queue(s).filter(function (o) { return !isLater(o); }).length + runs(s).filter(function (d) { return ENDED.indexOf(d.status) < 0; }).length; } };

  /* ---------- live Uber prices for every waiting order ---------- */
  var quotes = {}, busy = {}, armed = null;
  function fresh(q) { return q && q.quoteId && Date.now() - q.at < 4.5 * M; }
  function price(o, force) {
    var q = quotes[o.no];
    if (!o.address || busy['q' + o.no]) return;
    if (o.scheduledFor && sendAt(o) - Date.now() > 45 * M && !force) return;
    if (!force && q && (q.quoteId ? fresh(q) : Date.now() - q.at < 60000)) return;
    busy['q' + o.no] = true; quotes[o.no] = Object.assign({}, q, { loading: true }); paint();
    var a = o.address;
    api('/api/quote', { street: a.street, unit: a.unit, city: a.city, state: a.state, zip: a.zip, phone: o.phone })
      .then(function (r) { quotes[o.no] = { quoteId: r.quoteId, fee: r.feeCents / 100, eta: r.etaMinutes, pickupMin: r.pickupEtaMinutes, dropoffEta: r.dropoffEta ? Date.parse(r.dropoffEta) : null, mode: r.mode, at: Date.now() }; lastMode = r.mode; })
      .catch(function (e) { quotes[o.no] = { err: e.message, at: Date.now() }; })
      .then(function () { busy['q' + o.no] = false; paint(); });
  }
  var lastMode = null;

  function kitchen(o, s) {
    var rm = (s.readyMin || 15) * M;
    if (o.status === 'ready') return { chip: '<span class="chip g">Ready at the counter</span>', at: Date.now() };
    if (o.status === 'making') { var t = (o.startedAt || o.at) + rm; return { chip: '<span class="chip a">Making, ready ' + clock(t) + '</span>', at: t }; }
    if (o.status === 'done') return { chip: '<span class="chip s">Handed over</span>', at: Date.now() };
    return { chip: '<span class="chip r">Not started yet</span>', at: Date.now() + rm };
  }
  function advice(o, s, q) {
    if (o.scheduledFor) {
      var at = sendAt(o), cook = at + (q.pickupMin || 10) * M - (s.readyMin || 15) * M;
      return at - Date.now() > 60000 ? '<p class="tip wait">Booked for <b>' + clock(o.scheduledFor) + '</b> at the door. Start making it by <b>' + clock(cook) + '</b>; the driver goes at <b>' + clock(at) + '</b>' + (ds(s).auto ? ' on their own.' : '. You will get a reminder.') + '</p>'
        : '<p class="tip go">Send now to reach the door around <b>' + clock(o.scheduledFor) + '</b>.</p>';
    }
    var food = kitchen(o, s).at, driver = Date.now() + (q.pickupMin || 10) * M, wait = Math.round((food - driver) / M);
    if (wait > 2) return '<p class="tip wait">Food is ready around <b>' + clock(food) + '</b>. A driver sent now would wait ' + wait + ' min, so send in about ' + wait + ' min.</p>';
    return '<p class="tip go">Send now. The driver reaches the counter around <b>' + clock(driver) + '</b>, food is ready around <b>' + clock(Math.max(food, Date.now())) + '</b>.</p>';
  }

  /* ---------- cards ---------- */
  function jobCard(o, s) {
    var q = quotes[o.no] || {}, k = kitchen(o, s), tel = digits(o.phone), a = o.address || {};
    var quoteBox;
    if (q.loading && !q.quoteId) quoteBox = '<div class="qbox loading"><span class="spin"></span>Getting a live price from Uber</div>';
    else if (q.err) quoteBox = '<div class="qbox bad"><b>Uber could not price this trip.</b><span>' + esc(q.err) + '</span><button class="mini" type="button" data-requote="' + o.no + '">' + ICON.redo + 'Try again</button></div>';
    else if (q.quoteId) quoteBox = '<div class="qbox"><div class="q-fig"><span class="lbl">Uber fee</span><b>' + money(q.fee) + '</b></div><div class="q-fig"><span class="lbl">Driver at counter</span><b>' + (q.pickupMin || '?') + ' min</b></div><div class="q-fig"><span class="lbl">At the door</span><b>' + (q.dropoffEta ? clock(q.dropoffEta) : q.eta + ' min') + '</b></div></div>' + advice(o, s, q);
    else quoteBox = '<div class="qbox loading"><span class="spin"></span>Getting a live price from Uber</div>';
    var set = ds(s), tip = tips[o.no] != null ? tips[o.no] : set.tip, over = q.quoteId && q.fee > set.cap;
    var cost = q.quoteId ? q.fee + tip : 0;
    var sendLabel = !q.quoteId ? 'Send driver' : armedSend === o.no ? 'Tap again: ' + money(cost) + ' is over your ' + money(set.cap) + ' limit' : (q.mode === 'live' ? 'Send driver, ' + money(cost) : 'Send test driver, ' + money(cost));
    var tipRow = '<div class="tiprow"><span class="lbl">Tip for the driver</span>' + [0, 2, 3, 5].map(function (t) { return '<button type="button" class="tipb" data-tip="' + o.no + ':' + t + '" aria-pressed="' + (tip === t) + '">' + (t ? '$' + t : 'No tip') + '</button>'; }).join('') + '</div>';
    return '<article class="card job' + (seenJob[o.no] ? '' : ' fresh') + '" id="job-' + o.no + '">' +
      '<div class="job-top"><span class="tk-no">#' + o.no + '</span><div class="job-chips">' + (o.scheduledFor ? '<span class="chip red-s">For ' + clock(o.scheduledFor) + (P.lincolnYmd(o.scheduledFor) !== P.lincolnYmd(Date.now()) ? ' ' + new Date(o.scheduledFor).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/Chicago' }) : '') + '</span>' : '') + k.chip + '<span class="chip s">' + (o.source === 'phone' ? 'Phone order' : o.sample ? 'Sample' : o.test ? 'Test, from website' : 'From website') + '</span></div></div>' +
      '<div class="job-who"><b>' + esc(o.name) + '</b>' + (tel ? '<a href="tel:' + tel + '">' + esc(o.phone) + '</a>' : '<span class="s">No phone</span>') + '</div>' +
      '<div class="job-addr">' + ICON.pin + '<div><b>' + esc(addrLine(a)) + '</b><span>' + esc(a.city) + ', ' + esc(a.state) + ' ' + esc(a.zip) + '</span></div></div>' +
      (o.notes ? '<p class="job-note"><b>Note for driver:</b> ' + esc(o.notes) + '</p>' : '') +
      '<p class="job-bag"><span>' + esc(bag(o)) + '</span><b>' + money(o.total) + '</b></p>' +
      (o.deliveryFee ? '<p class="s paid">Customer paid ' + money(o.deliveryFee) + ' for delivery.</p>' : o.uberQuote ? '<p class="s paid">Free delivery for the customer. You cover the Uber fee.</p>' : '') +
      (s.credits && s.credits[digits(o.phone)] ? '<p class="s paid"><b>' + money(s.credits[digits(o.phone)]) + ' credit</b> waiting for this customer from an earlier problem.</p>' : '') +
      (o.remakeOf ? '<p class="s paid"><b>Remake</b> of order #' + o.remakeOf + '. No charge to the customer.</p>' : '') +
      (lastCancel(s, o.no) ? '<p class="msg bad">The last driver was cancelled. Send a new one when ready.</p>' : '') +
      quoteBox + (q.quoteId ? tipRow + (over ? '<p class="msg bad">This trip costs more than your ' + money(set.cap) + ' limit, so it will not send on its own.</p>' : '') : '') +
      '<div class="job-act"><button class="b b-red" type="button" data-send="' + o.no + '"' + (q.quoteId && !busy['s' + o.no] ? '' : ' disabled') + '>' + (busy['s' + o.no] ? 'Sending' : sendLabel) + '</button>' +
        (tel ? '<a class="mini" href="tel:' + tel + '">' + ICON.call + 'Call</a>' : '') +
        '<button class="mini" type="button" data-requote="' + o.no + '">' + ICON.redo + 'New price</button></div>' +
      '<p class="msg bad" id="jobMsg-' + o.no + '">' + esc(jobMsg[o.no] || '') + '</p></article>';
  }
  var jobMsg = {}, seenJob = {};

  /* ---------- live map ---------- */
  // Store pin until Uber reports its own pickup coordinates for the store.
  var STORE_LL = [40.737556, -96.69655]; // as Uber geocodes 1701 Pine Lake Rd
  // Sample runs use rough coordinates for public Lincoln addresses.
  var SAMPLE_LL = { '1300 O St': [40.8133, -96.7028], '440 N 8th St': [40.8172, -96.7108], '1400 R St': [40.8176, -96.7004], '1445 K St': [40.808628, -96.699394], '136 S 14th St': [40.812813, -96.70055], '400 Pinnacle Arena Dr': [40.81853, -96.71246] };
  function ll(p) { return p && typeof p.lat === 'number' && (p.lat || p.lng) ? [p.lat, p.lng] : null; }
  function storeLL(s) { return s.storeLoc ? [s.storeLoc.lat, s.storeLoc.lng] : STORE_LL; }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
  function geo(d, s) {
    var store = ll(d.pickupLoc) || storeLL(s), drop = ll(d.dropoffLoc) || SAMPLE_LL[String(d.address).split(',')[0]] || null, car = ll(d.courier && d.courier.location);
    if (d.sample && drop) {
      var el = (Date.now() - d.at) / M, spawn = [store[0] + 0.018, store[1] - 0.022];
      car = el < 1.5 ? null : el < 9 ? lerp(spawn, store, (el - 1.5) / 7.5) : el < 13 ? store : lerp(store, drop, Math.min(1, (el - 13) / 11));
    }
    return { store: store, drop: drop, car: car };
  }
  var map = null, layer = null, sel = null, lastFit = '';
  function initMap() {
    if (map || !window.L) { if (!window.L) $('#mapOff').hidden = false; return; }
    map = L.map('liveMap', { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    layer = L.layerGroup().addTo(map);
    map.setView(STORE_LL, 12);
    map.on('click', function () { $('#liveMap').focus && 0; map.scrollWheelZoom.enable(); });
  }
  var icon = function (cls, html) { return L.divIcon({ className: '', html: '<div class="' + cls + '">' + html + '</div>', iconSize: [34, 34], iconAnchor: [17, 17] }); };
  function drawMap(road, s) {
    initMap(); if (!map) return;
    var tabOpen = !document.getElementById('p-delivery').hidden;
    if (tabOpen) map.invalidateSize();
    layer.clearLayers();
    var store = storeLL(s), pts = [store];
    L.marker(store, { icon: icon('mk-store', ICON.bag), zIndexOffset: 500, title: 'Paris Bánh Mì' }).addTo(layer).bindTooltip('Paris Bánh Mì, ' + STORE, { direction: 'top', offset: [0, -16] });
    road.forEach(function (d, i) {
      var g = geo(d, s), on = d.id === sel, n = i + 1;
      if (g.drop) { L.marker(g.drop, { icon: icon('mk-home' + (on ? ' on' : ''), n), zIndexOffset: on ? 900 : 100, title: d.name }).addTo(layer).bindTooltip(esc(d.name) + ', ' + esc(d.address), { direction: 'top', offset: [0, -16] }); }
      if (g.car) {
        var to = ['pending', 'pickup'].indexOf(d.status) > -1 ? store : g.drop;
        if (to) L.polyline([g.car, to], { color: on ? '#EF4124' : '#28141A', weight: on ? 4 : 2, opacity: on ? .9 : .35, dashArray: '6 8' }).addTo(layer);
        L.marker(g.car, { icon: icon('mk-car' + (on ? ' on' : ''), ICON.car + '<b>' + n + '</b>'), zIndexOffset: on ? 1000 : 300, title: (d.courier && d.courier.name) || 'Driver' }).addTo(layer)
          .on('click', function () { sel = d.id; paint(); });
      } else if (g.drop) L.polyline([store, g.drop], { color: '#28141A', weight: 2, opacity: .18, dashArray: '2 8' }).addTo(layer);
      if (!sel || on) { if (g.drop) pts.push(g.drop); if (g.car) pts.push(g.car); }
    });
    var key = sel + '|' + road.length + '|' + tabOpen;
    if (tabOpen && key !== lastFit) { lastFit = key; if (pts.length > 1) map.fitBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 15 }); else map.setView(store, 13); }
  }

  /* ---------- driver list beside the map ---------- */
  function steps(d) {
    var at = -1; STEPS.forEach(function (x, i) { if (x[0] === d.status) at = i; });
    return '<ol class="vsteps">' + STEPS.map(function (x, i) {
      var t = d.history && d.history[x[0]];
      return '<li class="' + (i < at ? 'done' : i === at ? 'now' : '') + '"><i></i><span>' + x[1] + '</span><time>' + (t ? clock(t) : i === 4 && d.dropoffEta ? 'about ' + clock(d.dropoffEta) : '') + '</time></li>';
    }).join('') + '</ol>';
  }
  function runRow(d, s, n) {
    var o = s.orders.filter(function (x) { return x.no === d.orderNo; })[0];
    var tel = digits(d.phone || (o && o.phone)), c = d.courier || {}, on = d.id === sel;
    var at = 0; STEPS.forEach(function (x, i) { if (x[0] === d.status) at = i; });
    var eta = d.dropoffEta || d.pickupEta;
    var smsBody = 'Hi ' + String(d.name || '').split(' ')[0] + ', your Paris Bánh Mì order is on the way.' + (d.trackingUrl ? ' Track it here: ' + d.trackingUrl : '');
    var head = '<button type="button" class="lr' + (on ? ' on' : '') + '" data-run="' + esc(d.id) + '" aria-expanded="' + on + '">' +
      '<span class="lr-n">' + n + '</span><span class="lr-main"><span class="lr-top"><b>' + esc(d.name) + '</b><span class="lr-eta">' + (eta ? clock(eta) : '') + '</span></span>' +
      '<span class="lr-st">' + esc(LABEL[d.status] || d.status) + (d.orderNo ? ', #' + d.orderNo : '') + (eta ? '<em class="' + (late(d) ? 'late' : '') + '">' + (late(d) ? late(d) + ' min late' : inMin(eta)) + '</em>' : '') + '</span>' +
      '<span class="lr-bar">' + STEPS.map(function (x, i) { return '<i class="' + (i <= at ? 'on' : '') + '"></i>'; }).join('') + '</span></span></button>';
    if (!on) return '<div class="lr-wrap">' + head + '</div>';
    return '<div class="lr-wrap open">' + head + '<div class="lr-detail">' +
      '<div class="lr-cols"><div>' + steps(d) + '</div><div>' +
        '<div class="who-line">' + (c.photo && /^https:\/\//.test(c.photo) ? '<img src="' + esc(c.photo) + '" alt="">' : '<span class="av' + (c.name ? '' : ' empty') + '">' + (c.name ? initials(c.name) : ICON.car) + '</span>') +
          '<div><span class="lbl">Driver</span><b>' + esc(c.name || (d.status === 'pending' ? 'Uber is matching a driver' : 'Details coming')) + '</b><span class="s">' + esc([c.vehicle, c.rating ? c.rating + ' stars' : ''].filter(Boolean).join(', ')) + '</span></div>' +
          (c.phone ? '<a class="mini" href="tel:' + digits(c.phone) + '">' + ICON.call + 'Call</a>' : '') + '</div>' +
        '<div class="who-line"><span class="av cust">' + initials(d.name) + '</span><div><span class="lbl">Customer</span><b>' + esc(d.name) + '</b><span class="s">' + esc(d.address) + '</span><span class="s">' + esc(d.bag || '') + '</span></div>' +
          (tel ? '<a class="mini" href="tel:' + tel + '">' + ICON.call + 'Call</a>' : '') + '</div>' +
      '</div></div>' +
      (['pending', 'pickup'].indexOf(d.status) > -1 && d.items ? '<div class="bagcheck"><span class="lbl">Bag check before the driver arrives</span>' + d.items.map(function (it, k) { var ok = (d.packed || []).indexOf(k) > -1; return '<label><input type="checkbox" data-pack="' + esc(d.id) + ':' + k + '"' + (ok ? ' checked' : '') + '>' + esc(it) + '</label>'; }).join('') + '</div>' : '') +
      textsLine(d) +
      (d.note ? '<p class="msg bad">' + esc(d.note) + '</p>' : '') +
      '<div class="tk-acts">' +
        (d.sample ? '' : '<button class="mini" type="button" data-issue="' + esc(d.id) + '">Report a problem</button>') +
        (/^https:\/\//.test(d.trackingUrl || '') ? '<a class="mini" href="' + esc(d.trackingUrl) + '" target="_blank" rel="noopener">' + ICON.map + 'Uber tracking page</a><button class="mini" type="button" data-copy="' + esc(d.trackingUrl) + '">Copy link</button>' : '') +
        (tel ? '<a class="mini" href="sms:' + tel + '?&body=' + encodeURIComponent(smsBody) + '">' + ICON.text + 'Text customer</a>' : '') +
        (!d.sample ? '<button class="mini x" type="button" data-cancel="' + esc(d.id) + '">' + ICON.x + (armed === d.id ? 'Tap again to cancel' : 'Cancel driver') + '</button>' : '') + '</div>' +
      '<p class="s lr-fee">' + [d.sample ? 'Sample run' : d.mode === 'live' ? 'Live' : 'Uber test mode', d.feeCents ? 'Uber fee ' + money(d.feeCents / 100) : '', d.tipCents ? 'tip ' + money(d.tipCents / 100) : '', d.auto ? 'sent on its own at ' + clock(d.at) : 'sent ' + clock(d.at)].filter(Boolean).join(', ') + '</p>' +
    '</div></div>';
  }

  function late(d) { if (!d.firstEta || !d.dropoffEta || ENDED.indexOf(d.status) > -1) return 0; var m = Math.round((d.dropoffEta - d.firstEta) / M); return m >= 10 ? m : 0; }

  /* ---------- alerts that show on every tab ---------- */
  function alerts(s, all) {
    var out = [];
    if (!ds(s).auto) queue(s).forEach(function (o) {
      if (o.scheduledFor && !isLater(o) && !o.sample && !o.ackSend) out.push({ id: 'o' + o.no, cls: 'go', key: 'due', text: '<b>Time to send the driver for #' + o.no + ' (' + esc(o.name) + ').</b> It is booked for ' + clock(o.scheduledFor) + ' at the door.', act: '<button class="b b-red" type="button" data-sendnow="' + o.no + '">Send driver</button><button class="mini" type="button" data-acksend="' + o.no + '">Later</button>' });
    });
    all.forEach(function (d) {
      if (d.sample || d.ackA) return;
      var soon = d.status === 'pickup' && (d.imminent || (d.pickupEta && d.pickupEta - Date.now() < 3 * M));
      if (soon) out.push({ id: d.id, cls: 'go', text: '<b>' + esc((d.courier && d.courier.name) || 'The driver') + ' is about to arrive for #' + d.orderNo + '.</b> ' + esc(d.name) + "'s bag: " + esc(d.bag || ''), act: '<button class="b b-ink" type="button" data-ack="' + esc(d.id) + '">Bag is ready</button>', key: 'arr' });
      if ((d.status === 'canceled' || d.status === 'returned') && !d.cancelledByUs && isToday(d.at)) out.push({ id: d.id, cls: 'bad', text: '<b>Uber ' + (d.status === 'returned' ? 'returned' : 'cancelled') + ' the delivery for #' + d.orderNo + ' (' + esc(d.name) + ').</b> The order is back in Needs a driver.', act: '<button class="b b-red" type="button" data-resend="' + esc(d.id) + '">Send a new driver</button><button class="mini" type="button" data-ack="' + esc(d.id) + '">Dismiss</button>', key: 'bad' });
    });
    $('#dlAlerts').innerHTML = out.map(function (a) { return '<div class="alert ' + a.cls + '"><p>' + a.text + '</p><div class="acts">' + a.act + '</div></div>'; }).join('');
    out.forEach(function (a) { if (!rang[a.id + a.key]) { rang[a.id + a.key] = 1; ding(); } });
  }
  var rang = {};
  function ding() { try { if (localStorage.getItem('pbm.sound') === 'off') return; var C = window.AudioContext || window.webkitAudioContext, c = ding.c || (ding.c = new C()); [660, 990].forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.55); }); } catch (e) {} }

  /* ---------- problems: record it and make it right for the customer ---------- */
  var ISSUES = ['Late', 'Missing item', 'Wrong order', 'Spilled or damaged', 'Never arrived', 'Driver problem'];
  var UBER_ISSUE = ['Spilled or damaged', 'Never arrived', 'Driver problem', 'Late'];
  var issue = null;
  function openIssue(id) {
    var s = P.load(), d = runs(s).filter(function (x) { return x.id === id; })[0]; if (!d || d.sample) return;
    var o = s.orders.filter(function (x) { return x.no === d.orderNo; })[0];
    issue = { id: id, type: null, fix: 'refund', items: [], lines: o ? o.items : [], order: o };
    $('#issueBox').innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="isT"><div class="card pad"><div class="dl-new-h"><h3 id="isT">Problem with #' + d.orderNo + ', ' + esc(d.name) + '</h3><button class="mini" type="button" id="isX">Close</button></div>' +
      '<span class="lbl">What went wrong</span><div class="chips is-types">' + ISSUES.map(function (t) { return '<button type="button" data-istype="' + t + '" aria-pressed="false">' + t + '</button>'; }).join('') + '</div>' +
      (issue.lines.length ? '<span class="lbl">Which items (optional)</span><div class="bagcheck">' + issue.lines.map(function (l, k) { return '<label><input type="checkbox" data-isitem="' + k + '">' + l.qty + '× ' + esc(l.name) + ' <span class="s">' + money(l.price * l.qty) + '</span></label>'; }).join('') + '</div>' : '') +
      '<span class="lbl" style="margin-top:14px">How to make it right</span><div class="chips">' + [['refund', 'Refund'], ['remake', 'Remake and send again'], ['credit', 'Credit for next order'], ['none', 'No action']].map(function (f) { return '<button type="button" data-isfix="' + f[0] + '" aria-pressed="' + (f[0] === 'refund') + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<label class="f" id="isAmtRow"><span>Amount</span><input id="isAmt" inputmode="decimal" value="' + (o ? o.total.toFixed(2) : '0.00') + '"></label>' +
      '<label class="f"><span>Note</span><input id="isNote" maxlength="200" placeholder="What the customer said"></label>' +
      '<label class="set-row"><span><b>Also report it to Uber</b><small>Opens your Uber Direct dashboard so you can ask Uber for the delivery fee back.</small></span><span class="tg"><input type="checkbox" id="isUber"></span></label>' +
      '<button class="b b-red" type="button" id="isSave">Save</button><p class="msg bad" id="isMsg"></p></div></div>';
    $('#issueBox').hidden = false;
  }
  function issueAmount() {
    if (!issue || !issue.order) return;
    var sum = issue.items.reduce(function (t, k) { var l = issue.lines[k]; return t + l.price * l.qty; }, 0);
    $('#isAmt').value = (issue.items.length ? sum : issue.order.total).toFixed(2);
  }
  function saveIssue() {
    if (!issue.type) { $('#isMsg').textContent = 'Pick what went wrong.'; return; }
    var amt = Math.max(0, parseFloat($('#isAmt').value) || 0), s = P.load(), d = (s.deliveries || []).filter(function (x) { return x.id === issue.id; })[0];
    if (!d) return;
    var o = s.orders.filter(function (x) { return x.no === d.orderNo; })[0];
    var rec = { type: issue.type, items: issue.items.map(function (k) { return issue.lines[k].qty + '× ' + issue.lines[k].name; }), fix: issue.fix, amount: issue.fix === 'refund' || issue.fix === 'credit' ? amt : 0, note: $('#isNote').value.trim(), at: Date.now(), uber: $('#isUber').checked };
    d.issues = d.issues || []; d.issues.push(rec);
    var msg = 'Problem saved';
    if (issue.fix === 'refund' && o) { o.refunded = Math.round(((o.refunded || 0) + amt) * 100) / 100; msg = 'Refund of ' + money(amt) + ' recorded. Give the money back in your card system too.'; }
    if (issue.fix === 'credit' && o) { s.credits = s.credits || {}; var k = digits(o.phone); s.credits[k] = Math.round(((s.credits[k] || 0) + amt) * 100) / 100; msg = money(amt) + ' credit saved for ' + o.name + "'s next order."; }
    if (issue.fix === 'remake' && o) {
      var items = issue.items.length ? issue.items.map(function (k) { return issue.lines[k]; }) : o.items;
      s.seq += 1;
      s.orders.unshift({ no: s.seq, type: 'delivery', source: 'remake', remakeOf: o.no, name: o.name, phone: o.phone, address: o.address, notes: (o.notes ? o.notes + '. ' : '') + 'Remake of #' + o.no, slot: 'Delivery, ASAP', items: items.map(function (l) { return { id: l.id, name: l.name, qty: l.qty, price: l.price }; }), total: 0, status: 'making', startedAt: Date.now(), at: Date.now() });
      msg = 'Remake #' + s.seq + ' is in the kitchen and on the board.';
    }
    P.save(s);
    if (rec.uber) window.open('https://direct.uber.com', '_blank', 'noopener');
    $('#issueBox').hidden = true; issue = null; toast(msg);
  }

  /* ---------- history ---------- */
  function history(s) {
    var all = runs(s).filter(function (d) { return ENDED.indexOf(d.status) > -1; });
    var cut = histRange === 'today' ? null : histRange === 'week' ? Date.now() - 7 * 864e5 : 0;
    var list = all.filter(function (d) { return cut === null ? isToday(d.at) : d.at >= cut; }).sort(function (a, b) { return b.at - a.at; });
    var done = list.filter(function (d) { return d.status === 'delivered'; });
    var cost = function (d) { return d.status === 'canceled' && !d.courier ? 0 : ((d.feeCents || 0) + (d.tipCents || 0)) / 100; };
    var spent = list.reduce(function (t, d) { return t + cost(d); }, 0), got = list.reduce(function (t, d) { return t + (d.status === 'delivered' ? d.customerFee || 0 : 0); }, 0);
    var door = done.filter(function (d) { return d.history && d.history.delivered; });
    var avg = door.length ? Math.round(door.reduce(function (t, d) { return t + (d.history.delivered - d.at); }, 0) / door.length / M) : null;
    var probs = list.filter(function (d) { return d.issues && d.issues.length; }).length;
    var refunds = list.reduce(function (t, d) { return t + (d.issues || []).reduce(function (a, i) { return a + (i.fix === 'refund' ? i.amount : 0); }, 0); }, 0);
    var ontime = door.length ? Math.round(door.filter(function (d) { return !d.firstEta || d.history.delivered <= d.firstEta + 10 * M; }).length / door.length * 100) : null;
    var st = function (l, v) { return '<div class="card stat"><span class="lbl">' + l + '</span><span class="v' + (/^[A-Za-z]/.test(v) ? ' sm' : '') + '">' + v + '</span></div>'; };
    return '<div class="viewbar"><span class="seg">' + [['today', 'Today'], ['week', 'Last 7 days'], ['all', 'Everything']].map(function (r) { return '<button type="button" data-hrange="' + r[0] + '" aria-pressed="' + (histRange === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</span><button class="mini" type="button" id="dlCsv">Download as spreadsheet</button></div>' +
      '<div class="stats">' + st('Deliveries', done.length) + st('On time', ontime == null ? 'None yet' : ontime + '%') + st('Avg. door time', avg == null ? 'None yet' : avg + ' min') + st('Paid to Uber', money(spent)) + st('Customers paid', money(got)) + st('Your cost', money(Math.max(0, spent - got))) + st('Problems', probs) + st('Refunded', money(refunds)) + '</div>' +
      '<div class="card list otable">' + (list.length ? '<div class="hrow ohead"><span>Sent</span><span>Order</span><span>Customer</span><span>Driver</span><span>Door time</span><span class="r">Uber + tip</span><span class="r">Customer paid</span><span>Status</span><span>Problem</span></div>' + list.map(function (d) {
        var t = d.history && d.history.delivered;
        return '<div class="hrow"><span>' + clock(d.at) + '</span><span class="ob">#' + (d.orderNo || '') + '</span><span><b>' + esc(d.name) + '</b><small>' + esc(d.address) + '</small></span><span>' + esc((d.courier && d.courier.name) || '') + '</span><span>' + (t ? Math.round((t - d.at) / M) + ' min' : '') + '</span><span class="r">' + money(cost(d)) + '</span><span class="r">' + (d.customerFee ? money(d.customerFee) : '') + '</span>' +
          '<span><span class="chip ' + (d.status === 'delivered' ? 'g">Delivered' : 'r">' + esc(LABEL[d.status])) + '</span>' + (d.sample ? ' <span class="chip s">Sample</span>' : '') + '</span><span>' + (d.issues && d.issues.length ? '<span class="chip r">' + esc(d.issues[d.issues.length - 1].type) + '</span>' : (d.sample ? '' : '<button class="mini" type="button" data-issue="' + esc(d.id) + '">Report</button>')) + (d.proof && /^https:\/\//.test(d.proof) ? ' <a class="mini" href="' + esc(d.proof) + '" target="_blank" rel="noopener">Photo</a>' : '') + '</span></div>';
      }).join('') : '<p class="none">No finished deliveries in this range.</p>') + '</div>';
  }
  function histCsv() {
    var s = P.load(), rows = [['Sent', 'Order', 'Customer', 'Address', 'Driver', 'Status', 'Uber fee', 'Tip', 'Customer paid', 'Door minutes']];
    runs(s).filter(function (d) { return !d.sample; }).forEach(function (d) { var t = d.history && d.history.delivered; rows.push([new Date(d.at).toLocaleString('en-US'), d.orderNo, d.name, d.address, (d.courier && d.courier.name) || '', d.status, ((d.feeCents || 0) / 100).toFixed(2), ((d.tipCents || 0) / 100).toFixed(2), (d.customerFee || 0).toFixed(2), t ? Math.round((t - d.at) / M) : '']); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n')], { type: 'text/csv' })); a.download = 'paris-banh-mi-deliveries.csv'; a.click();
  }

  /* ---------- delivery settings ---------- */
  function settingsView(s) {
    var d = ds(s);
    var row = function (k, on, t, sub) { return '<label class="set-row"><span><b>' + t + '</b><small>' + sub + '</small></span><span class="tg"><input type="checkbox" data-ds="' + k + '"' + (on ? ' checked' : '') + '></span></label>'; };
    return '<div class="two"><div class="card pad"><h3>Sending drivers</h3>' +
      row('auto', d.auto, 'Send drivers on their own', 'When a delivery order is being made and a driver would arrive about when the food is ready, the driver is sent without a tap. Trips over your limit always wait for you.') +
      '<div class="set-row"><span><b>Ask me first above</b><small>Trips that cost more than this need a second tap</small></span><span class="price" style="width:110px"><span>$</span><input inputmode="decimal" data-dsnum="cap" value="' + d.cap.toFixed(2) + '"></span></div>' +
      '<div class="set-row"><span><b>Usual tip for drivers</b><small>You can change it on each order</small></span><select data-dssel="tip">' + [0, 2, 3, 5].map(function (t) { return '<option value="' + t + '"' + (t === d.tip ? ' selected' : '') + '>' + (t ? '$' + t : 'No tip') + '</option>'; }).join('') + '</select></div>' +
      row('photo', d.photo, 'Photo at the door', 'The driver takes a photo when they drop the bag. It shows in History.') +
      '</div><div class="card pad"><h3>Free delivery</h3>' +
      '<div class="set-row"><span><b>Free delivery on orders over</b><small>Set 0 to turn it off. You pay the Uber fee on these orders.</small></span><span class="price" style="width:110px"><span>$</span><input inputmode="decimal" data-dsnum="freeOver" value="' + d.freeOver.toFixed(2) + '"></span></div>' +
      '<p class="fine">' + (d.freeOver > 0 ? 'On. Customers see how much more to add for free delivery at checkout.' : 'Off. Customers pay the Uber fee shown at checkout.') + '</p>' +
      '</div><div class="card pad"><h3>Delivery area</h3>' +
      '<label class="f"><span>ZIP codes you deliver to (empty means any)</span><input data-dstext="zips" value="' + esc(d.zips) + '" placeholder="68508, 68510, 68512, 68516"></label>' +
      '<div class="set-row"><span><b>Most a trip can cost</b><small>Addresses that cost Uber more are turned away at checkout</small></span><span class="price" style="width:110px"><span>$</span><input inputmode="decimal" data-dsnum="maxFee" value="' + d.maxFee.toFixed(2) + '"></span></div>' +
      '<div class="set-row"><span><b>Longest trip</b><small>Minutes from the counter to the door</small></span><span class="price" style="width:110px"><input inputmode="numeric" data-dsnum="maxMin" value="' + d.maxMin + '"><span>min</span></span></div>' +
      '</div><div class="card pad"><h3>Texts to customers</h3>' +
      row('texts', d.texts, 'Text customers on their own', 'On the way with the tracking link, almost there, and delivered.') +
      '<p class="fine">' + (textState.ready ? 'Connected. Texts send automatically.' : esc(textState.reason || 'Checking.') + ' Until then, each text is one tap from your phone on the driver card.') + '</p>' +
      Object.keys(TXT).map(function (k) { return '<div class="bubble">' + esc(TXT[k][1]('Jordan', 'https://www.ubereats.com/orders/...')) + '</div>'; }).join('') +
      '</div><div class="card pad"><h3>How delivery works</h3><ol class="howlist"><li><b>Customer orders.</b> They pick Delivery on your website and see the Uber fee before they pay.</li><li><b>It lands here.</b> Name, phone, address and bag show up under Needs a driver with a live Uber price.</li><li><b>Send the driver.</b> One tap, or on its own if you switch that on. Orders booked for a later time go at the right moment. The customer gets texts with the tracking link.</li><li><b>Watch it on the map.</b> You get an alert when the driver is about to arrive, with a bag check.</li><li><b>Done.</b> History keeps the door time, cost, photo and any problem for every delivery. A problem can be refunded, remade or turned into credit in one step.</li></ol></div></div>';
  }

  /* ---------- paint the board ---------- */
  function paint() {
    var s = P.load(), q = queue(s), all = runs(s), nowQ = q.filter(function (o) { return !isLater(o); });
    var road = all.filter(function (d) { return ENDED.indexOf(d.status) < 0; });
    var today = all.filter(function (d) { return isToday(d.at); });
    var done = today.filter(function (d) { return d.status === 'delivered'; });
    var door = done.filter(function (d) { return d.history && d.history.delivered; });
    var avg = door.length ? Math.round(door.reduce(function (t, d) { return t + (d.history.delivered - d.at); }, 0) / door.length / M) : null;
    var fees = today.reduce(function (t, d) { return t + (d.status === 'canceled' || d.sample ? 0 : (d.feeCents || 0)); }, 0) / 100;
    var st = function (l, v, hot) { return '<div class="card stat' + (hot ? ' hot' : '') + '"><span class="lbl">' + l + '</span><span class="v' + (/^[A-Za-z]/.test(v) ? ' sm' : '') + '">' + v + '</span></div>'; };
    $('#dStats').innerHTML = st('Needs a driver', nowQ.length, nowQ.length > 0) + st('On the road', road.length) + st('Delivered today', done.length) + st('Avg. door time', avg == null ? 'None yet' : avg + ' min') + st('Uber fees today', money(fees));
    $('#rN').textContent = road.length; $('#doneN').textContent = done.length;
    $('#syncLine').textContent = 'Synced with website orders' + (lastMode === 'live' ? '' : lastMode ? ', Uber test mode' : '');

    var later = q.filter(isLater).sort(function (a, b) { return a.scheduledFor - b.scheduledFor; });
    q = q.filter(function (o) { return !isLater(o); });
    $('#qN').textContent = q.length;
    $('#laterBox').hidden = !later.length; $('#laterN').textContent = later.length;
    $('#later').innerHTML = later.map(function (o) {
      var a = o.address || {};
      return '<div class="row"><div><div class="t">' + clock(o.scheduledFor) + (P.lincolnYmd(o.scheduledFor) !== P.lincolnYmd(Date.now()) ? ', ' + new Date(o.scheduledFor).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'America/Chicago' }) : '') + '  ·  #' + o.no + ' ' + esc(o.name) + '</div><div class="s">' + esc(addrLine(a)) + '. ' + esc(bag(o)) + '</div></div>' +
        '<div class="acts"><span class="chip a">Driver goes about ' + clock(sendAt(o)) + '</span><button class="mini" type="button" data-sendnow="' + o.no + '">Send now instead</button></div></div>';
    }).join('');
    if (!(document.activeElement && $('#queue').contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) {
      $('#queue').innerHTML = q.length ? q.map(function (o) { var h = jobCard(o, s); seenJob[o.no] = 1; return h; }).join('') :
        '<div class="card q-empty">' + ICON.pin + '<span><b>No deliveries waiting.</b> Website delivery orders appear here on their own, with name, phone and address filled in.</span><button class="mini" type="button" id="dlAdd2">Add a phone delivery</button></div>';
    }
    if (sel && !road.some(function (d) { return d.id === sel; })) sel = null;
    if (!sel && road.length) sel = road[0].id;
    $('#road').innerHTML = road.length ? road.map(function (d, i) { return runRow(d, s, i + 1); }).join('') :
      '<div class="road-empty">' + ICON.car + '<b>No drivers on the road</b><span>Drivers you send appear on the map and in this list until the bag reaches the door.</span></div>';
    drawMap(road, s);
    var ended = today.filter(function (d) { return ENDED.indexOf(d.status) > -1; }).sort(function (a, b) { return b.at - a.at; });
    $('#doneDl').innerHTML = ended.length ? ended.map(function (d) {
      var t = d.history && d.history.delivered, mins = t ? Math.round((t - d.at) / M) : null;
      return '<div class="row"><div><div class="t">' + (d.orderNo ? '#' + d.orderNo + '  ' : '') + esc(d.name) + '</div><div class="s">' + esc(d.address) + '. Sent ' + clock(d.at) + (t ? ', delivered ' + clock(t) + ', ' + mins + ' min door time' : '') + '</div></div>' +
        '<div class="acts">' + (d.issues && d.issues.length ? '<span class="chip r">' + esc(d.issues[d.issues.length - 1].type) + '</span>' : !d.sample ? '<button class="mini" type="button" data-issue="' + esc(d.id) + '">Report a problem</button>' : '') + (d.feeCents && !d.sample ? '<b>' + money(d.feeCents / 100) + '</b>' : '') + '<span class="chip ' + (d.status === 'delivered' ? 'g">Delivered' : 'r">' + esc(LABEL[d.status])) + '</span>' + (d.sample ? '<span class="chip s">Sample</span>' : '') + '</div></div>';
    }).join('') : '<p class="none">Finished deliveries show here with their door time.</p>';
    $('#modeNote').textContent = lastMode === 'live'
      ? 'Live mode: sending a driver books a real Uber courier and charges the store the fee shown.'
      : 'Prices come live from Uber Direct. In test mode Uber simulates the driver; no courier is sent and nothing is charged.';
    alerts(s, all);
    $('#dLive').hidden = dview !== 'live'; $('#dHist').hidden = dview !== 'history'; $('#dSet').hidden = dview !== 'settings';
    if (dview === 'history') $('#dHist').innerHTML = history(s);
    if (dview === 'settings' && !$('#dSet').contains(document.activeElement)) $('#dSet').innerHTML = settingsView(s);
    var set = ds(s);
    if (set.auto) q.forEach(function (o) {
      var qq = quotes[o.no];
      if (o.sample || !fresh(qq) || busy['s' + o.no] || jobMsg[o.no] || qq.fee > set.cap || (!o.scheduledFor && ['making', 'ready'].indexOf(o.status) < 0) || !o.name || digits(o.phone).length < 10) return;
      if (o.scheduledFor) { if (Date.now() >= sendAt(o) - 60000) send(o.no, true); return; }
      var wait = Math.round((kitchen(o, s).at - (Date.now() + (qq.pickupMin || 10) * M)) / M);
      if (wait <= 2) send(o.no, true);
    });
    var badge = document.getElementById('nDelivery'); if (badge) badge.textContent = window.PBMDL.badge(s) || '';
    queue(s).forEach(function (o) { price(o); });
  }

  /* ---------- send ---------- */
  function send(no, auto) {
    var s = P.load(), o = s.orders.filter(function (x) { return x.no === no; })[0], q = quotes[no], set = ds(s);
    if (!o || busy['s' + no]) return;
    jobMsg[no] = '';
    var tip = tips[no] != null ? tips[no] : set.tip;
    if (!auto && q && q.quoteId && q.fee > set.cap && armedSend !== no) { armedSend = no; paint(); setTimeout(function () { if (armedSend === no) { armedSend = null; paint(); } }, 5000); return; }
    armedSend = null;
    if (!o.name || digits(o.phone).length < 10) { jobMsg[no] = 'Uber needs the customer name and a 10 digit phone number.'; paint(); return; }
    if (!fresh(q)) { jobMsg[no] = 'That price expired. Getting a new one, then tap Send again.'; price(o, true); return; }
    busy['s' + no] = true; paint();
    var a = o.address;
    api('/api/dispatch', {
      quoteId: q.quoteId, orderRef: 'PBM-' + o.no + '-' + Date.now().toString(36).toUpperCase(),
      dropoff: { name: o.name, phone: o.phone, street: a.street, unit: a.unit, city: a.city, state: a.state, zip: a.zip, notes: o.notes },
      items: o.items.map(function (l) { return { name: l.name, quantity: l.qty }; }),
      tipCents: Math.round(tip * 100), photoProof: set.photo
    }).then(function (r) {
      var s2 = P.load(); s2.deliveries = s2.deliveries || [];
      var h = {}; h[r.status || 'pending'] = Date.now();
      s2.deliveries.unshift({ id: r.deliveryId, mode: r.mode, status: r.status || 'pending', trackingUrl: r.trackingUrl, feeCents: r.feeCents, orderNo: o.no, name: o.name, phone: o.phone, address: addrLine(a) + ', ' + a.city, bag: bag(o), items: o.items.map(function (l) { return l.qty + '× ' + l.name; }), at: Date.now(), history: h, dropoffEta: q.dropoffEta, firstEta: q.dropoffEta, pickupEta: Date.now() + (q.pickupMin || 10) * M, tipCents: Math.round(tip * 100), customerFee: o.deliveryFee || 0, auto: !!auto });
      P.save(s2); delete quotes[no]; toast((auto ? 'Sent on its own: driver requested for ' : 'Driver requested for ') + o.name);
    }).catch(function (e) {
      if (e.status === 401) { $('#pinRow').hidden = false; $('#dlPin').focus(); }
      var unsure = !e.status || (e.status >= 500 && e.status !== 503);
      jobMsg[no] = e.message + (unsure ? ' Check your Uber Direct dashboard before sending again.' : '');
    }).then(function () { busy['s' + no] = false; paint(); });
  }

  /* ---------- automatic customer texts ---------- */
  var textState = { ready: null, reason: '' };
  fetch('/api/notify').then(function (r) { return r.json(); }).then(function (j) { textState = { ready: !!j.ready, reason: j.reason || '' }; paint(); }).catch(function () { textState = { ready: false, reason: 'Text messages are not connected yet.' }; });
  var TXT = {
    onway: ['On the way', function (n, u) { return 'Hi ' + n + ', your Paris Bánh Mì order is on the way.' + (u ? ' Track it: ' + u : ''); }],
    arriving: ['Almost there', function (n) { return 'Hi ' + n + ', your Paris Bánh Mì driver is almost at your door.'; }],
    delivered: ['Delivered', function (n) { return 'Hi ' + n + ', your Paris Bánh Mì order was delivered. Enjoy! Problem with it? Call us at (531) 350-6021.'; }]
  };
  function first(n) { return String(n || '').split(' ')[0] || 'there'; }
  function textFor(kind, st) { return kind === 'onway' && st === 'pickup_complete' || kind === 'arriving' && st === 'dropoff' || kind === 'delivered' && st === 'delivered'; }
  function notify(id, kind) {
    var s = P.load(), d = (s.deliveries || []).filter(function (x) { return x.id === id; })[0];
    if (!d || d.sample || !ds(s).texts || !digits(d.phone) || (d.texts && d.texts[kind])) return;
    d.texts = d.texts || {}; d.texts[kind] = { st: textState.ready ? 'sending' : 'manual', at: Date.now() }; P.save(s);
    if (!textState.ready) return;
    api('/api/notify', { to: d.phone, kind: kind, name: d.name, url: d.trackingUrl }).then(function () { mark(id, kind, 'sent'); }).catch(function (e) { mark(id, kind, e.status === 501 ? 'manual' : 'failed'); });
  }
  function mark(id, kind, st) { var s = P.load(); (s.deliveries || []).forEach(function (d) { if (d.id === id && d.texts) d.texts[kind] = { st: st, at: Date.now() }; }); P.save(s); }
  function textsLine(d) {
    if (d.sample) return '';
    var tel = digits(d.phone); if (!tel) return '';
    return '<div class="texts"><span class="lbl">Texts to the customer</span>' + Object.keys(TXT).map(function (k) {
      var t = d.texts && d.texts[k], body = TXT[k][1](first(d.name), d.trackingUrl);
      if (t && t.st === 'sent') return '<span class="chip g">' + TXT[k][0] + ', sent ' + clock(t.at) + '</span>';
      if (t && t.st === 'done') return '<span class="chip g">' + TXT[k][0] + ', sent from your phone</span>';
      if (t && (t.st === 'manual' || t.st === 'failed')) return '<a class="mini" href="sms:' + tel + '?&body=' + encodeURIComponent(body) + '" data-textdone="' + esc(d.id) + '|' + k + '">' + ICON.text + 'Send "' + TXT[k][0] + '" from your phone</a>';
      return '<span class="chip s">' + TXT[k][0] + ', waiting</span>';
    }).join('') + '</div>';
  }

  /* ---------- tracking ---------- */
  function apply(id, r) {
    var s = P.load(), changed = false;
    (s.deliveries || []).forEach(function (d) {
      if (d.id !== id) return;
      d.history = d.history || {};
      if (r.status && !d.history[r.status]) { d.history[r.status] = Date.now(); changed = true; }
      if (r.status && d.status !== r.status) { d.status = r.status; changed = true; Object.keys(TXT).forEach(function (k) { if (textFor(k, r.status)) setTimeout(function () { notify(id, k); }, 0); }); }
      if (r.courier && r.courier.name && (!d.courier || d.courier.name !== r.courier.name)) { d.courier = { name: r.courier.name, vehicle: r.courier.vehicle, phone: r.courier.phone, photo: r.courier.photo, rating: r.courier.rating, location: d.courier && d.courier.location }; changed = true; }
      if (r.trackingUrl && r.trackingUrl !== d.trackingUrl) { d.trackingUrl = r.trackingUrl; changed = true; }
      var eta = r.dropoffEta ? Date.parse(r.dropoffEta) : null; if (eta && eta !== d.dropoffEta) { d.dropoffEta = eta; changed = true; }
      if (r.proof && r.proof !== d.proof) { d.proof = r.proof; changed = true; }
      if (r.imminent && !d.imminent) { d.imminent = true; changed = true; }
      if (r.pickupLoc && !d.pickupLoc) { d.pickupLoc = r.pickupLoc; s.storeLoc = r.pickupLoc; changed = true; }
      if (r.dropoffLoc && !d.dropoffLoc) { d.dropoffLoc = r.dropoffLoc; changed = true; }
      if (r.courier && r.courier.location && r.courier.location.lat) { var cl = d.courier && d.courier.location; if (!cl || cl.lat !== r.courier.location.lat || cl.lng !== r.courier.location.lng) { d.courier = d.courier || {}; d.courier.location = r.courier.location; changed = true; } }
      if (d.note) { d.note = ''; changed = true; }
      if (r.status === 'delivered') s.orders.forEach(function (o) { if (o.no === d.orderNo) o.status = 'done'; });
    });
    if (changed) P.save(s);
  }
  function poll() {
    if (document.hidden) return;
    (P.load().deliveries || []).filter(function (d) { return !d.sample && ENDED.indexOf(d.status) < 0; }).forEach(function (d) {
      api('/api/delivery?id=' + encodeURIComponent(d.id)).then(function (r) { apply(d.id, r); }).catch(function () {});
    });
  }

  /* ---------- phone delivery, or turning a pickup ticket into a delivery ---------- */
  var convert = null, trayFrom = null;
  function fillFrom() {
    var s = P.load(), sel = $('#nFrom');
    sel.innerHTML = '<option value="">None, new phone order</option>' + s.orders.filter(function (o) { return o.type !== 'delivery' && ['new', 'making', 'ready'].indexOf(o.status) > -1; }).map(function (o) {
      return '<option value="' + o.no + '">#' + o.no + '  ' + esc(o.name) + ', ' + esc(bag(o)) + '</option>';
    }).join('');
    sel.value = convert != null ? String(convert) : '';
  }
  $('#nFrom').addEventListener('change', function () {
    var no = +this.value, o = P.load().orders.filter(function (x) { return x.no === no; })[0];
    convert = o ? o.no : null;
    $('#dlNewT').textContent = o ? 'Deliver online order #' + o.no : 'Phone delivery';
    $('#nName').value = o ? o.name : ''; $('#nPhone').value = o ? o.phone : '';
    $('#nBagRow').hidden = !!o;
    if (o) $('#nStreet').focus();
  });

  /* a pretend customer checking out with Delivery on the website, to show the sync */
  var TEST = [['Jordan M.', '402-555-0151', '1445 K St', '68508'], ['Priya S.', '402-555-0152', '136 S 14th St', '68508'], ['Chris W.', '402-555-0153', '400 Pinnacle Arena Dr', '68508']];
  function testWebOrder() {
    var s = P.load(), pick = P.ITEMS.filter(function (it) { return P.available(s, it) > 0; });
    if (!pick.length) { toast('Everything is sold out'); return; }
    var c = TEST[(s.seq || 0) % TEST.length], lines = [], used = {};
    for (var i = 0; i < 3; i++) { var it = pick[Math.floor(Math.random() * pick.length)]; if (used[it.id]) continue; used[it.id] = 1; lines.push({ id: it.id, name: it.name, qty: 1 + Math.floor(Math.random() * 2), price: it.price }); }
    lines.forEach(function (l) { var k = P.item(l.id).stock; s.stock[k] = Math.max(0, (s.stock[k] || 0) - l.qty); });
    s.seq += 1;
    s.orders.unshift({ no: s.seq, test: true, type: 'delivery', name: c[0], phone: c[1], slot: 'Delivery, ASAP', address: { street: c[2], unit: '', city: 'Lincoln', state: 'NE', zip: c[3] }, items: lines, total: Math.round(lines.reduce(function (t, l) { return t + l.qty * l.price; }, 0) * 100) / 100, status: 'new', at: Date.now() });
    P.save(s); toast('Test order #' + s.seq + ' from ' + c[0] + ' arrived from the website');
  }

  function openNew(o) {
    convert = o ? o.no : null;
    fillFrom();
    $('#dlNew').hidden = false;
    $('#dlNewT').textContent = o ? 'Deliver ticket #' + o.no : 'Phone delivery';
    $('#nName').value = o && !o.sample ? o.name : ''; $('#nPhone').value = o ? o.phone : '';
    ['nStreet', 'nUnit', 'nZip', 'nNote', 'nBag', 'nTotal', 'nWhen'].forEach(function (id) { $('#' + id).value = ''; });
    trayFrom = null;
    $('#nBagRow').hidden = !!o; $('#nMsg').textContent = '';
    $('#dlNew').scrollIntoView({ block: 'start', behavior: 'smooth' });
    setTimeout(function () { (o && o.name ? $('#nStreet') : $('#nName')).focus(); }, 300);
  }
  $('#dlNewX').addEventListener('click', function () { $('#dlNew').hidden = true; });
  $('#dlNew').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#nName').value.trim(), phone = $('#nPhone').value.trim(), street = $('#nStreet').value.trim(), zip = $('#nZip').value.trim();
    var bad = !name ? 'Add the customer name.' : digits(phone).length < 10 ? 'Add a 10 digit phone number. Uber texts the customer.' : !street ? 'Add the street address.' : !/^\d{5}$/.test(zip) ? 'Add the 5 digit ZIP.' : '';
    if (bad) { $('#nMsg').textContent = bad; $('#nMsg').className = 'msg bad'; return; }
    var s = P.load(), address = { street: street, unit: $('#nUnit').value.trim(), city: 'Lincoln', state: 'NE', zip: zip };
    var wv = $('#nWhen').value, when = wv ? P.lincolnTime(wv.slice(0, 10), +wv.slice(11, 13) * 60 + +wv.slice(14, 16)) : null;
    if (when && when < Date.now() + 15 * M) { $('#nMsg').textContent = 'Pick a time at least 15 minutes from now, or leave it empty.'; $('#nMsg').className = 'msg bad'; return; }
    if (convert != null) {
      s.orders.forEach(function (o) { if (o.no === convert) { o.type = 'delivery'; o.address = address; o.notes = $('#nNote').value.trim(); o.name = name; o.phone = phone; o.slot = 'Delivery, ASAP'; if (when) o.scheduledFor = when; } });
    } else {
      s.seq += 1;
      var total = Math.max(0, parseFloat($('#nTotal').value) || 0);
      var fromTray = trayFrom;
      s.orders.unshift({ no: s.seq, source: fromTray != null ? 'tray' : 'phone', scheduledFor: when || undefined, trayIndex: fromTray != null ? fromTray : undefined, type: 'delivery', name: name, phone: phone, address: address, notes: $('#nNote').value.trim(), slot: 'Delivery, ASAP', items: [{ id: 'PHONE', name: $('#nBag').value.trim() || 'Phone order', qty: 1, price: total }], total: total, status: 'making', startedAt: Date.now(), at: Date.now() });
    }
    if (trayFrom != null && s.trays[trayFrom]) s.trays[trayFrom].deliveryNo = s.seq;
    trayFrom = null;
    P.save(s); $('#dlNew').hidden = true; toast(when ? 'Delivery booked for ' + clock(when) + '.' : 'Delivery added. Requesting a price from Uber.');
  });
  document.addEventListener('change', function (e) {
    var t = e.target, s = P.load();
    if (t.hasAttribute('data-isitem') && issue) { var ik = +t.getAttribute('data-isitem'), ii = issue.items.indexOf(ik); if (t.checked && ii < 0) issue.items.push(ik); if (!t.checked && ii > -1) issue.items.splice(ii, 1); issueAmount(); return; }
    if (t.hasAttribute('data-pack')) { var pk = t.getAttribute('data-pack').split(':'), k = +pk[pk.length - 1], id = pk.slice(0, -1).join(':'); (s.deliveries || []).forEach(function (d) { if (d.id !== id) return; d.packed = d.packed || []; var i = d.packed.indexOf(k); if (t.checked && i < 0) d.packed.push(k); if (!t.checked && i > -1) d.packed.splice(i, 1); }); P.save(s); return; }
    if (!(t.hasAttribute('data-ds') || t.hasAttribute('data-dssel') || t.hasAttribute('data-dsnum') || t.hasAttribute('data-dstext'))) return;
    s.dsettings = ds(s);
    if (t.hasAttribute('data-ds')) s.dsettings[t.getAttribute('data-ds')] = t.checked;
    if (t.hasAttribute('data-dssel')) s.dsettings[t.getAttribute('data-dssel')] = +t.value;
    if (t.hasAttribute('data-dsnum')) { var v = parseFloat(t.value), key = t.getAttribute('data-dsnum'); if (v >= 0 && v < 500 && (v > 0 || key === 'freeOver')) s.dsettings[key] = Math.round(v * 100) / 100; }
    if (t.hasAttribute('data-dstext')) s.dsettings[t.getAttribute('data-dstext')] = t.value.replace(/[^\d,\s]/g, '').trim();
    t.blur(); P.save(s); toast('Delivery settings saved');
  });
  $('#pinSave').addEventListener('click', function () { pin = $('#dlPin').value.trim(); try { sessionStorage.setItem('pbm.pin', pin); } catch (x) {} $('#pinRow').hidden = true; toast('PIN saved for this visit'); });

  document.querySelector('.side').addEventListener('click', function (e) { var b = e.target.closest('[data-tab="delivery"]'); if (b) setTimeout(function () { lastFit = ''; paint(); }, 30); });
  function openTab() { document.querySelector('.side [data-tab="delivery"]').click(); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    if (t.id === 'dlAdd' || t.id === 'dlAdd2') { openNew(null); return; }
    if (t.id === 'dlTest') { testWebOrder(); return; }
    if (t.hasAttribute('data-issue')) { openIssue(t.getAttribute('data-issue')); return; }
    if (t.id === 'isX') { $('#issueBox').hidden = true; issue = null; return; }
    if (t.hasAttribute('data-istype')) { issue.type = t.getAttribute('data-istype'); document.querySelectorAll('[data-istype]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); $('#isUber').checked = UBER_ISSUE.indexOf(issue.type) > -1; return; }
    if (t.hasAttribute('data-isfix')) { issue.fix = t.getAttribute('data-isfix'); document.querySelectorAll('[data-isfix]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); $('#isAmtRow').hidden = ['refund', 'credit'].indexOf(issue.fix) < 0; return; }
    if (t.id === 'isSave') { saveIssue(); return; }
    if (t.hasAttribute('data-textdone')) { var td = t.getAttribute('data-textdone').split('|'); setTimeout(function () { mark(td[0], td[1], 'done'); }, 400); return; }
    if (t.hasAttribute('data-sendnow')) { var sn = +t.getAttribute('data-sendnow'), so = P.load().orders.filter(function (x) { return x.no === sn; })[0]; if (so) { if (fresh(quotes[sn])) send(sn); else { price(so, true); toast('Getting a price from Uber. Tap Send when it shows.'); } } openTab(); return; }
    if (t.hasAttribute('data-acksend')) { var an = +t.getAttribute('data-acksend'), s6 = P.load(); s6.orders.forEach(function (o) { if (o.no === an) o.ackSend = true; }); P.save(s6); return; }
    if (t.hasAttribute('data-run')) { sel = t.getAttribute('data-run'); paint(); return; }
    if (t.hasAttribute('data-dview')) { dview = t.getAttribute('data-dview'); document.querySelectorAll('[data-dview]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); }); lastFit = ''; paint(); return; }
    if (t.hasAttribute('data-hrange')) { histRange = t.getAttribute('data-hrange'); paint(); return; }
    if (t.id === 'dlCsv') { histCsv(); return; }
    if (t.hasAttribute('data-tip')) { var tp = t.getAttribute('data-tip').split(':'); tips[+tp[0]] = +tp[1]; armedSend = null; paint(); return; }
    if (t.hasAttribute('data-copy')) { try { navigator.clipboard.writeText(t.getAttribute('data-copy')); toast('Tracking link copied'); } catch (x) {} return; }
    if (t.hasAttribute('data-ack')) { var aid = t.getAttribute('data-ack'), s3 = P.load(); (s3.deliveries || []).forEach(function (d) { if (d.id === aid) d.ackA = true; }); P.save(s3); return; }
    if (t.hasAttribute('data-resend')) { var rid = t.getAttribute('data-resend'), s4 = P.load(); (s4.deliveries || []).forEach(function (d) { if (d.id === rid) d.ackA = true; }); P.save(s4); openTab(); dview = 'live'; paint(); return; }
    if (t.hasAttribute('data-send')) { send(+t.getAttribute('data-send')); return; }
    if (t.hasAttribute('data-requote')) { var no = +t.getAttribute('data-requote'), o = P.load().orders.filter(function (x) { return x.no === no; })[0]; jobMsg[no] = ''; if (o) price(o, true); return; }
    if (t.hasAttribute('data-deliver')) {
      var n = +t.getAttribute('data-deliver'), ord = P.load().orders.filter(function (x) { return x.no === n; })[0];
      openTab();
      if (ord && ord.type === 'delivery') { var card = document.getElementById('job-' + n); if (card) { card.scrollIntoView({ block: 'center', behavior: 'smooth' }); card.classList.add('flash'); setTimeout(function () { card.classList.remove('flash'); }, 1600); } }
      else openNew(ord);
      return;
    }
    if (t.hasAttribute('data-cancel')) {
      var id = t.getAttribute('data-cancel');
      if (armed !== id) { armed = id; paint(); setTimeout(function () { if (armed === id) { armed = null; paint(); } }, 4000); return; }
      armed = null;
      var s5 = P.load(); (s5.deliveries || []).forEach(function (d) { if (d.id === id) d.cancelledByUs = true; }); P.save(s5);
      api('/api/delivery', { id: id, action: 'cancel' }).then(function (r) { apply(id, r); toast('Driver cancelled'); }).catch(function (err) {
        if (err.status === 401) $('#pinRow').hidden = false;
        var s = P.load(); (s.deliveries || []).forEach(function (d) { if (d.id === id) d.note = 'Not cancelled. ' + err.message; }); P.save(s);
      });
    }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && issue) { $('#issueBox').hidden = true; issue = null; } });
  window.addEventListener('pbm:change', paint);
  paint();
  setInterval(poll, 8000);
  setInterval(function () { if (!document.hidden) paint(); }, 5000); // keeps sample drivers and ETAs moving
  poll();
})();
