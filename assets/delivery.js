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
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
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
  var filter = 'all', selKey = null;
  // status light: red pulse = needs a driver, amber blink = finding a driver or booked, green = driver on the way, still = finished
  function light(x) {
    var c = x.problem && x.stage !== 'need' ? 'red still' : x.stage === 'need' ? 'red' + (Date.now() - x.t > 10 * M ? ' urgent' : '') : x.stage === 'later' ? 'amber slow' : x.stage === 'done' ? 'green still' : x.run && x.run.status === 'pending' ? 'amber' : 'green';
    return '<span class="beacon ' + c + '" aria-hidden="true"><i></i><i class="i2"></i><b></b></span>';
  }
  function agoTxt(t) { var m = Math.round((Date.now() - t) / M); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.floor(m / 60) + ' hr ago'; }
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
    var set = ds(s), tip = o.tip || 0, over = q.quoteId && q.fee > set.cap;
    var cost = q.quoteId ? q.fee + tip : 0;
    var sendLabel = !q.quoteId ? 'Send driver' : armedSend === o.no ? 'Tap again: ' + money(cost) + ' is over your ' + money(set.cap) + ' limit' : (q.mode === 'live' ? 'Send driver, ' + money(cost) : 'Send test driver, ' + money(cost));
    var tipRow = '<p class="s paid">' + (tip ? 'Customer added a <b>' + money(tip) + '</b> tip for the driver. It goes to Uber with the trip.' : 'No driver tip from the customer.') + '</p>';
    return '<article class="job" id="job-' + o.no + '">' +
      '<div class="job-top"><span class="tk-no">' + light({ stage: isLater(o) ? 'later' : 'need', t: o.at }) + '#' + o.no + '<em class="wait">' + (isLater(o) ? 'Booked for ' + clock(o.scheduledFor) : 'Waiting ' + agoTxt(o.at).replace(' ago', '')) + '</em></span><div class="job-chips">' + (o.scheduledFor ? '<span class="chip red-s">For ' + clock(o.scheduledFor) + (P.lincolnYmd(o.scheduledFor) !== P.lincolnYmd(Date.now()) ? ' ' + new Date(o.scheduledFor).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'America/Chicago' }) : '') + '</span>' : '') + k.chip + '<span class="chip s">' + (o.source === 'phone' ? 'Phone order' : o.sample ? 'Sample' : o.test ? 'Test, from website' : 'From website') + '</span></div></div>' +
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
      '<p class="msg bad" id="jobMsg-' + o.no + '">' + esc(jobMsg[o.no] || '') + '</p>' + notesBox(o.no, o, s) + '</article>';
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
  function visible(el) { return el && el.offsetWidth > 40 && el.offsetHeight > 40; }
  function initMap() {
    if (map) return;
    if (!window.L) { $('#mapOff').hidden = false; return; }
    var el = document.getElementById('liveMap');
    if (!visible(el)) return; // drawing into a hidden or zero-size box is what showed the whole world in one corner
    map = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, minZoom: 9, maxBounds: [[40.45, -97.15], [41.10, -96.30]], maxBoundsViscosity: 0.8 });
    // keep the map filling its box whenever the page layout changes
    if (window.ResizeObserver) new ResizeObserver(function () { if (visible(el)) { map.invalidateSize(false); lastFit = ''; refit(); } }).observe(el);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    layer = L.layerGroup().addTo(map);
    map.setView(STORE_LL, 12);
    map.on('click', function () { $('#liveMap').focus && 0; map.scrollWheelZoom.enable(); });
  }
  var fitPts = null, fitStore = null;
  function refit() {
    if (!map || !fitStore || !visible(document.getElementById('liveMap'))) return;
    if (fitPts && fitPts.length > 1) map.fitBounds(L.latLngBounds(fitPts), { padding: [70, 70], maxZoom: 15, animate: false });
    else map.setView(fitStore, 12, { animate: false });
  }
  var icon = function (cls, html) { return L.divIcon({ className: '', html: '<div class="' + cls + '">' + html + '</div>', iconSize: [34, 34], iconAnchor: [17, 17] }); };
  var LOGO = 'https://images.squarespace-cdn.com/content/v1/6aadbc1f047f6c06495e6b21/494f2d9a-bf83-4a7b-ba03-4f45711fdffc/44250_Logo.png?format=100w';
  function label(m, text, cls) { m.bindTooltip(text, { permanent: true, direction: 'right', offset: [14, 0], className: 'mk-lbl' + (cls ? ' ' + cls : '') }); return m; }
  // Road routes come from the public OSRM router (free, best effort). Until one arrives, or if it fails, a gentle arc stands in.
  var routes = {};
  function rkey(a, b) { return a.map(function (v) { return v.toFixed(4); }).join(',') + '>' + b.map(function (v) { return v.toFixed(4); }).join(','); }
  function arc(a, b) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[1] - a[1], dy = b[0] - a[0], k = 0.18;
    var c = [mx - dx * k, my + dy * k], out = [];
    for (var t = 0; t <= 1.0001; t += 0.05) out.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]);
    return out;
  }
  function roadPath(a, b) {
    var k = rkey(a, b), r = routes[k];
    if (r) return r.pts || arc(a, b);
    routes[k] = { loading: true };
    fetch('https://router.project-osrm.org/route/v1/driving/' + a[1] + ',' + a[0] + ';' + b[1] + ',' + b[0] + '?overview=full&geometries=geojson')
      .then(function (x) { return x.json(); })
      .then(function (j) { var rt = j.routes && j.routes[0]; routes[k] = rt ? { pts: rt.geometry.coordinates.map(function (c) { return [c[1], c[0]]; }), miles: rt.distance / 1609.34, mins: rt.duration / 60 } : { fail: true }; paint(); })
      .catch(function () { routes[k] = { fail: true }; });
    return arc(a, b);
  }
  function tripInfo(a, b) {
    var r = routes[rkey(a, b)]; if (r && r.miles) return r;
    if (!r) roadPath(a, b);
    var R = 3958.8, la = a[0] * Math.PI / 180, lb = b[0] * Math.PI / 180, dl = (b[0] - a[0]) * Math.PI / 180, dn = (b[1] - a[1]) * Math.PI / 180;
    var mi = 2 * R * Math.asin(Math.sqrt(Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(la) * Math.cos(lb) * Math.sin(dn / 2) * Math.sin(dn / 2))) * 1.3;
    return { miles: mi, mins: Math.max(3, mi / 25 * 60), guess: true };
  }
  function route(a, b, on, faint) {
    var pts = roadPath(a, b);
    if (on) { L.polyline(pts, { color: '#fff', weight: 7, opacity: .95, lineCap: 'round', lineJoin: 'round' }).addTo(layer); L.polyline(pts, { color: '#E5412A', weight: 3.5, opacity: 1, lineCap: 'round', lineJoin: 'round' }).addTo(layer); }
    else L.polyline(pts, { color: '#28141A', weight: 2.5, opacity: faint ? .18 : .32, lineCap: 'round', lineJoin: 'round', dashArray: faint ? '1 6' : null }).addTo(layer);
  }
  function drawMap(road, s, focus) {
    if (focus && road.indexOf(focus) < 0) road = road.concat([focus]);
    initMap(); if (!map) return;
    var tabOpen = visible(document.getElementById('liveMap'));
    if (tabOpen) map.invalidateSize(false);
    layer.clearLayers();
    if (focus && !sel) sel = focus.id;
    var store = storeLL(s), pts = [store];
    label(L.marker(store, { icon: L.divIcon({ className: '', html: '<div class="mk-store"><img src="' + LOGO + '" alt=""></div>', iconSize: [38, 38], iconAnchor: [19, 19] }), zIndexOffset: 500, keyboard: false }).addTo(layer), 'Paris Bánh Mì', 'store');
    road.forEach(function (d, i) {
      var g = geo(d, s), on = d.id === sel, n = i + 1, ended = ENDED.indexOf(d.status) > -1;
      var toStore = ['pending', 'pickup'].indexOf(d.status) > -1;
      if (g.drop) route(store, g.drop, on && (ended || !toStore), !on && toStore);
      if (g.car && !ended && toStore) route(g.car, store, on);
      if (g.drop) label(L.marker(g.drop, { icon: L.divIcon({ className: '', html: '<div class="mk-home' + (on ? ' on' : '') + '"><span></span></div>', iconSize: [28, 34], iconAnchor: [14, 32] }), zIndexOffset: on ? 900 : 100, keyboard: false }).addTo(layer), esc(first(d.name)), on ? 'on' : '');
      if (g.car && !ended) {
        label(L.marker(g.car, { icon: L.divIcon({ className: '', html: '<div class="mk-car' + (on ? ' on' : '') + '">' + ICON.car + '</div>', iconSize: [34, 34], iconAnchor: [17, 17] }), zIndexOffset: on ? 1000 : 300, keyboard: false }).addTo(layer)
          .on('click', function () { selKey = 'r' + d.id; paint(); }), esc((d.courier && d.courier.name) || 'Driver'), 'car' + (on ? ' on' : ''));
      }
      if (!sel || on) { if (g.drop) pts.push(g.drop); if (g.car) pts.push(g.car); }
    });
    var key = sel + '|' + road.length + '|' + tabOpen;
    fitPts = pts; fitStore = store;
    if (tabOpen && key !== lastFit) { lastFit = key; refit(); }
  }

  function steps(d) {
    var at = -1; STEPS.forEach(function (x, i) { if (x[0] === d.status) at = i; });
    var gone = d.status === 'canceled' || d.status === 'returned';
    return '<ol class="tl">' + STEPS.map(function (x, i) {
      var t = d.history && d.history[x[0]], cls = at === 4 || i < at ? 'done' : i === at ? 'now' : '';
      return '<li class="' + cls + '"><span>' + x[1] + '</span><time>' + (t ? clock(t) : i === 4 && d.dropoffEta && at < 4 && !gone ? 'about ' + clock(d.dropoffEta) : '') + '</time></li>';
    }).join('') + (gone ? '<li class="stop"><span>' + LABEL[d.status] + '</span><time>' + (d.history && d.history[d.status] ? clock(d.history[d.status]) : '') + '</time></li>' : '') + '</ol>';
  }

  /* ---------- detail panel for a driver on the road or finished ---------- */
  function late(d) { if (!d.firstEta || !d.dropoffEta || ENDED.indexOf(d.status) > -1) return 0; var m = Math.round((d.dropoffEta - d.firstEta) / M); return m >= 10 ? m : 0; }
  function hm(ms) { var m = Math.round(ms / M); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr ' + (m % 60) + ' min'; }
  function stepper(d) {
    var at = -1; STEPS.forEach(function (x, i) { if (x[0] === d.status) at = i; });
    var gone = d.status === 'canceled' || d.status === 'returned', prev = null;
    return '<ol class="stp' + (gone ? ' gone' : '') + '" style="--p:' + (Math.max(0, at) / 4 * 100) + '%">' + STEPS.map(function (x, i) {
      var t = d.history && d.history[x[0]], cls = at === 4 || i < at ? 'done' : i === at ? 'now' : '';
      var gap = t && prev ? '+' + hm(t - prev) : ''; if (t) prev = t;
      var when = t ? clock(t) : i === 4 && d.dropoffEta && at < 4 && !gone ? 'about ' + clock(d.dropoffEta) : '';
      return '<li class="' + cls + '"><i></i><b>' + x[1] + '</b><time>' + when + '</time>' + (gap ? '<small>' + gap + '</small>' : '') + '</li>';
    }).join('') + '</ol>' + (gone ? '<p class="stp-stop">' + LABEL[d.status] + (d.history && d.history[d.status] ? ' at ' + clock(d.history[d.status]) : '') + (d.cancelledByUs ? ' by you.' : ' by Uber.') + '</p>' : '');
  }
  function activity(d) {
    var ev = [{ t: d.at, x: (d.auto ? 'Sent to Uber on its own' : 'Sent to Uber') + (d.mode === 'live' ? '' : ' (test mode)') + (d.feeCents ? ', ' + money(d.feeCents / 100) : '') }];
    var said = { pickup: 'Driver accepted and is heading to the counter', pickup_complete: 'Driver picked up the bag', dropoff: 'Driver is almost at the door', delivered: 'Delivered', canceled: 'Delivery cancelled', returned: 'Bag returned to the store' };
    Object.keys(d.history || {}).forEach(function (k) { if (said[k] && d.history[k] !== d.at) ev.push({ t: d.history[k], x: said[k] + (k === 'pickup' && d.courier && d.courier.name ? ': ' + d.courier.name : '') }); });
    Object.keys(d.texts || {}).forEach(function (k) { var t = d.texts[k]; if (t.st === 'sent' || t.st === 'done') ev.push({ t: t.at, x: 'Customer texted: ' + TXT[k][0].toLowerCase() }); });
    (d.issues || []).forEach(function (i) { ev.push({ t: i.at, x: 'Problem reported: ' + i.type.toLowerCase(), bad: true }); });
    ev.sort(function (a, b) { return a.t - b.t; });
    return '<ul class="log">' + ev.map(function (e) { return '<li' + (e.bad ? ' class="bad"' : '') + '><time>' + clock(e.t) + '</time><span>' + esc(e.x) + '</span></li>'; }).join('') + '</ul>';
  }
  function rowInfo(o, d, s) {
    var bits = [], n = 0, items = o && o.items ? o.items : null;
    if (items) items.forEach(function (l) { n += l.qty || 1; }); else if (d && d.items) n = d.items.length;
    if (n) bits.push(n + (n === 1 ? ' item' : ' items') + (o && o.total ? ', ' + money(o.total) : ''));
    if (d && d.courier && d.courier.name) bits.push('Driver ' + d.courier.name);
    else if (d && d.status === 'pending') bits.push('Finding a driver');
    if (d && d.feeCents) bits.push('Uber ' + money(d.feeCents / 100));
    else if (!d && quotes[o.no] && quotes[o.no].fee) bits.push('Uber ' + money(quotes[o.no].fee));
    var tip = d ? (d.tipCents || 0) / 100 : (o && o.tip) || 0;
    if (tip) bits.push(money(tip) + ' tip');
    var no = o ? o.no : d && d.orderNo, team = ((s.dnotes || {})[no] || {}).text;
    return { bits: bits, cust: o && o.notes ? o.notes : '', team: team || '' };
  }
  function notesBox(no, o, s) {
    var n = (s.dnotes || {})[no] || {};
    return '<div class="notes"><div><h4>From the customer</h4><p class="' + (o && o.notes ? '' : 'none') + '">' + (o && o.notes ? esc(o.notes) : 'No note left at checkout.') + '</p></div>' +
      '<div><h4>Team notes' + (n.at ? '<span>Saved ' + clock(n.at) + '</span>' : '') + '</h4><textarea rows="2" data-dnote="' + no + '" placeholder="Add a note for your team. For example: called the customer, gate code 1234.">' + esc(n.text || '') + '</textarea></div></div>';
  }
  function runPanel(d, s, n) {
    var o = s.orders.filter(function (x) { return x.no === d.orderNo; })[0];
    var tel = digits(d.phone || (o && o.phone)), c = d.courier || {}, eta = d.dropoffEta || d.pickupEta, ended = ENDED.indexOf(d.status) > -1;
    var dt = d.history && d.history.delivered, pu = d.history && d.history.pickup_complete;
    var fee = (d.feeCents || 0) / 100, tip = (d.tipCents || 0) / 100, paid = d.customerFee || 0, mine = Math.max(0, fee - paid);
    var g = geo(d, s), trip = g.drop ? tripInfo(g.store, g.drop) : null;
    var smsBody = 'Hi ' + first(d.name) + ', your Paris Bánh Mì order is on the way.' + (d.trackingUrl ? ' Track it: ' + d.trackingUrl : '');
    var tone = d.status === 'delivered' ? 'ok' : (d.status === 'canceled' || d.status === 'returned') ? 'bad' : d.status === 'pending' ? 'wait' : 'go';
    var facts = [
      ['Sent', clock(d.at)],
      ['Picked up', pu ? clock(pu) : d.status === 'delivered' ? 'Not reported' : ended ? 'None' : 'Not yet'],
      [ended ? 'Delivered' : 'Arrives', dt ? clock(dt) : eta && !ended ? clock(eta) : 'None'],
      ['Door time', dt ? hm(dt - d.at) : ended ? 'None' : hm(Date.now() - d.at) + ' so far'],
      ['Trip', trip ? trip.miles.toFixed(1) + ' mi, ' + Math.round(trip.mins) + ' min' : 'None']
    ];
    var lines = o ? o.items : (d.items || []).map(function (x) { return { name: x, qty: 0 }; });
    return '<div class="pn">' +
      '<header class="pn-h"><div>' +
        '<p class="pn-meta"><span class="tag ' + tone + '">' + esc(LABEL[d.status] || d.status) + '</span>Order #' + d.orderNo + (d.sample ? ', sample run' : d.mode === 'live' ? '' : ', Uber test mode') + (late(d) ? '<b class="late">' + late(d) + ' min late</b>' : '') + '</p>' +
        '<h3 class="pn-st">' + esc(d.name) + '</h3><p class="pn-to">' + esc(d.address) + '</p></div>' +
        (!ended && eta ? '<div class="pn-eta"><span>Arrives</span><b>' + clock(eta) + '</b><small>' + inMin(eta) + '</small></div>' : dt ? '<div class="pn-eta"><span>Delivered</span><b>' + clock(dt) + '</b><small class="ok">' + hm(dt - d.at) + ' door time</small></div>' : '') +
      '</header>' +
      stepper(d) +
      '<dl class="facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="sheet">' +
        '<section class="sh-col"><h4>Driver</h4><div class="drv">' + (c.photo && /^https:\/\//.test(c.photo) ? '<img src="' + esc(c.photo) + '" alt="">' : '<span class="ph">' + (c.name ? initials(c.name) : ICON.car) + '</span>') +
            '<div><b>' + esc(c.name || (d.status === 'pending' ? 'Matching a driver' : 'Not shared yet')) + (c.rating ? '<em>★ ' + esc(c.rating) + '</em>' : '') + '</b><span>' + esc(c.vehicle || (d.status === 'pending' ? 'Uber usually finds one in a minute or two' : '')) + '</span></div>' +
            (c.phone && !ended ? '<a class="call" href="tel:' + digits(c.phone) + '" aria-label="Call the driver">' + ICON.call + '</a>' : '') + '</div>' +
          '<h4 class="h-gap">Customer</h4><dl class="fields"><div><dt>Name</dt><dd>' + esc(d.name) + '</dd></div>' + (tel ? '<div><dt>Phone</dt><dd><a href="tel:' + tel + '">' + esc(d.phone || (o && o.phone)) + '</a></dd></div>' : '') + '<div class="wide"><dt>Drop-off</dt><dd>' + esc(d.address) + '</dd></div></dl></section>' +
        '<section class="sh-col"><h4>Order<span>' + lines.reduce(function (t, l) { return t + (l.qty || 1); }, 0) + ' items</span></h4><ul class="items">' + lines.map(function (l) { return '<li><span class="q">' + (l.qty || '') + '</span><span class="nm">' + esc(l.name) + '</span><b>' + (l.price ? money(l.price * l.qty) : '') + '</b></li>'; }).join('') + '</ul>' +
          (o ? '<div class="items-tot"><span>Food total</span><b>' + money(o.total) + '</b></div>' : '') + '</section>' +
        '<section class="sh-col"><h4>Delivery money</h4><dl class="rcpt">' +
          '<div><dt>Uber charged you</dt><dd>' + (fee ? money(fee) : 'None') + '</dd></div>' +
          '<div><dt>Customer paid for delivery</dt><dd>' + (paid ? '−' + money(paid) : '$0.00') + '</dd></div>' +
          '<div class="tot"><dt>Your delivery cost</dt><dd>' + money(mine) + '</dd></div></dl>' +
          '<p class="sh-fine">' + (tip ? 'The customer also tipped the driver ' + money(tip) + '. It goes straight to the driver.' : 'No driver tip on this order.') + (paid ? '' : ' Delivery was free for the customer, so you covered the fee.') + '</p></section>' +
      '</div>' +
      notesBox(d.orderNo, o, s) +
      (['pending', 'pickup'].indexOf(d.status) > -1 && d.items ? '<div class="bagcheck"><span class="lbl">Bag check before the driver arrives</span>' + d.items.map(function (it, k) { var ok = (d.packed || []).indexOf(k) > -1; return '<label><input type="checkbox" data-pack="' + esc(d.id) + ':' + k + '"' + (ok ? ' checked' : '') + '>' + esc(it) + '</label>'; }).join('') + '</div>' : '') +
      '<div class="pn-log"><h4>Activity</h4>' + activity(d) + textsLine(d) + '</div>' +
      (d.note ? '<p class="msg bad">' + esc(d.note) + '</p>' : '') +
      '<div class="pn-acts">' +
        (/^https:\/\//.test(d.trackingUrl || '') && !ended ? '<a class="b b-ink" href="' + esc(d.trackingUrl) + '" target="_blank" rel="noopener">Open Uber tracking</a><button class="mini" type="button" data-copy="' + esc(d.trackingUrl) + '">Copy link</button>' : '') +
        (tel && !ended ? '<a class="mini" href="sms:' + tel + '?&body=' + encodeURIComponent(smsBody) + '">' + ICON.text + 'Text customer</a>' : '') +
        (d.proof && /^https:\/\//.test(d.proof) ? '<a class="mini" href="' + esc(d.proof) + '" target="_blank" rel="noopener">Photo at the door</a>' : '') +
        '<span class="sp"></span>' +
        (d.sample ? '' : '<button class="mini" type="button" data-issue="' + esc(d.id) + '">Report a problem</button>') +
        (!d.sample && !ended ? '<button class="mini x" type="button" data-cancel="' + esc(d.id) + '">' + (armed === d.id ? 'Tap again to cancel' : 'Cancel driver') + '</button>' : '') + '</div>' +
    '</div>';
  }
  /* ---------- alerts that show on every tab ---------- */
  function alerts(s, all) {
    var out = [];
    // pending summary: orders with no driver yet, and drivers Uber is still matching
    var wait = queue(s).filter(function (o) { return !isLater(o) && !o.sample; }).sort(function (a, b) { return a.at - b.at; });
    var finding = all.filter(function (d) { return d.status === 'pending' && !d.sample; });
    var dp = document.getElementById('p-delivery'), onDl = dp && !dp.hidden;
    if ((wait.length || finding.length) && !onDl) {
      var o0 = wait[0], parts = [];
      if (wait.length) parts.push('<b>' + wait.length + (wait.length === 1 ? ' delivery needs' : ' deliveries need') + ' a driver.</b> ' + esc(o0.name) + (Date.now() - o0.at < M ? ' just ordered.' : ' has waited ' + agoTxt(o0.at).replace(' ago', '') + '.'));
      if (finding.length) parts.push((wait.length ? '' : '<b>') + 'Uber is finding ' + (finding.length === 1 ? 'a driver' : finding.length + ' drivers') + ' for ' + finding.map(function (d) { return esc(first(d.name)); }).join(', ') + '.' + (wait.length ? '' : '</b>'));
      out.push({ id: 'pend', cls: 'pend', key: 'p' + wait.length, quiet: !wait.length, text: light({ stage: wait.length ? 'need' : 'road', t: o0 ? o0.at : Date.now(), run: wait.length ? null : { status: 'pending' } }) + '<span>' + parts.join(' ') + '</span>',
        act: '<button class="b b-red" type="button" data-pendgo="' + (wait.length ? 'need' : 'road') + '">' + (wait.length ? (wait.length === 1 ? 'Send the driver' : 'See them') : 'Watch') + '</button>' });
    }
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
    out.forEach(function (a) { if (!a.quiet && !rang[a.id + a.key]) { rang[a.id + a.key] = 1; if (a.id !== 'pend' || first.seen) ding(); } });
    first.seen = true;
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
    var spent = list.reduce(function (t, d) { return t + cost(d); }, 0), got = list.reduce(function (t, d) { return t + (d.status === 'delivered' ? (d.customerFee || 0) + (d.tipCents || 0) / 100 : 0); }, 0);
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
    var paidToday = today.reduce(function (t, d) { return t + (d.status === 'canceled' || d.sample ? 0 : (d.customerFee || 0)); }, 0);
    var oldest = nowQ.slice().sort(function (a, b) { return a.at - b.at; })[0];
    var nextEta = road.map(function (d) { return d.dropoffEta; }).filter(Boolean).sort()[0];
    var lastDone = door.map(function (d) { return d.history.delivered; }).sort().pop();
    var fastest = door.length ? Math.min.apply(null, door.map(function (d) { return Math.round((d.history.delivered - d.at) / M); })) : null;
    var unit = function (n, u) { return n + '<small>' + u + '</small>'; };
    var st = function (l, v, sub, hot) { return '<div class="stat' + (hot ? ' hot' : '') + '"><span class="lbl">' + (hot ? '<i class="pip"></i>' : '') + l + '</span><span class="v">' + v + '</span><span class="sub">' + sub + '</span>' + (hot ? '<button class="band-go" type="button" data-pendgo="need">Send the driver</button>' : '') + '</div>'; };
    $('#dStats').innerHTML =
      st('Needs a driver', nowQ.length, oldest ? esc(first(oldest.name)) + ' waiting ' + (Date.now() - oldest.at < M ? 'just now' : agoTxt(oldest.at).replace(' ago', '')) : 'Every order is sent', nowQ.length > 0) +
      st('On the road', road.length, nextEta ? 'Next at the door ' + clock(nextEta) : 'No drivers out') +
      st('Delivered today', done.length, lastDone ? 'Last one at ' + clock(lastDone) : 'None yet') +
      st('Average door time', avg == null ? 'None' : unit(avg, 'min'), fastest != null && door.length > 1 ? 'Fastest ' + fastest + ' min' : 'From order to door') +
      st('Uber fees today', money(fees), 'Customers paid ' + money(paidToday));
    $('#syncLine').textContent = 'Synced with website orders' + (lastMode === 'live' ? '' : lastMode ? ', Uber test mode' : '');
    var items = [], n = 0;
    q.forEach(function (o) {
      var later = isLater(o), qq = quotes[o.no] || {};
      items.push({ key: 'o' + o.no, stage: later ? 'later' : 'need', t: later ? o.scheduledFor : o.at, name: o.name, no: o.no, street: addrLine(o.address),
        right: later ? 'For ' + clock(o.scheduledFor) : qq.quoteId ? money(qq.fee + (o.tip || 0)) : '',
        status: later ? 'Scheduled, driver goes about ' + clock(sendAt(o)) : (o.scheduledFor ? 'Send now for ' + clock(o.scheduledFor) : 'Needs a driver'), wait: later ? 0 : Math.max(0, Math.round((Date.now() - o.at) / M)), problem: false , info: rowInfo(o, null, s) });
    });
    var nums = {};
    road.forEach(function (d) { nums[d.id] = ++n; });
    all.filter(function (d) { return isToday(d.at) || ENDED.indexOf(d.status) < 0; }).forEach(function (d) {
      var ended = ENDED.indexOf(d.status) > -1, eta = d.dropoffEta || d.pickupEta, dt = d.history && d.history.delivered;
      var prob = (d.issues && d.issues.length > 0) || ((d.status === 'canceled' || d.status === 'returned') && !d.cancelledByUs);
      items.push({ key: 'r' + d.id, run: d, stage: ended ? 'done' : 'road', t: d.at, name: d.name, no: d.orderNo, street: String(d.address || '').split(',')[0], n: nums[d.id],
        right: ended ? (dt ? clock(dt) : '') : eta ? clock(eta) : '', late: late(d),
        status: ended ? (d.status === 'delivered' ? 'Delivered' + (dt ? ', ' + Math.round((dt - d.at) / M) + ' min' : '') : LABEL[d.status]) + (d.issues && d.issues.length ? ', ' + d.issues[d.issues.length - 1].type.toLowerCase() : '') : LABEL[d.status] + (eta ? ', ' + inMin(eta) : ''), problem: prob, sample: d.sample, info: rowInfo(s.orders.filter(function (o) { return o.no === d.orderNo; })[0], d, s) });
    });
    var order = { need: 0, road: 1, later: 2, done: 3 };
    items.sort(function (a, b) { return order[a.stage] - order[b.stage] || (a.stage === 'done' ? b.t - a.t : a.t - b.t); });
    var count = { all: items.length, need: 0, later: 0, road: 0, done: 0, problem: 0 };
    items.forEach(function (x) { count[x.stage]++; if (x.problem) count.problem++; });
    var F = [['all', 'All'], ['need', 'Needs a driver'], ['road', 'On the road'], ['later', 'Scheduled'], ['done', 'Done'], ['problem', 'Problems']];
    $('#cmdFilters').innerHTML = F.filter(function (f) { return f[0] === 'all' || f[0] === 'need' || f[0] === 'road' || count[f[0]]; }).map(function (f) {
      return '<button type="button" role="tab" data-filter="' + f[0] + '" aria-selected="' + (filter === f[0]) + '" class="' + (f[0] === 'need' && count.need ? 'hot' : '') + '">' + f[1] + '<span>' + count[f[0]] + '</span></button>';
    }).join('');
    var find = $('#cmdFind').value.trim().toLowerCase();
    var shown = items.filter(function (x) { return (filter === 'all' || (filter === 'problem' ? x.problem : x.stage === filter)) && (!find || (x.name + ' ' + x.street + ' #' + x.no).toLowerCase().indexOf(find) > -1); });
    if (!selKey || !items.some(function (x) { return x.key === selKey; })) selKey = (items.filter(function (x) { return x.stage === 'need'; })[0] || items.filter(function (x) { return x.stage === 'road'; })[0] || items[0] || {}).key || null;
    var group = null;
    var GT = { need: 'Needs a driver', road: 'On the road', later: 'Scheduled', done: 'Done today' };
    $('#cmdRows').innerHTML = shown.length ? shown.map(function (x) {
      var g = filter === 'all' && x.stage !== group ? '<p class="cr-g">' + GT[x.stage] + '</p>' : ''; group = x.stage;
      return g + '<button type="button" class="cr st-' + x.stage + (x.stage === 'need' ? (Date.now() - x.t > 10 * M ? ' beat hard' : ' beat') : '') + (x.key === selKey ? ' on' : '') + (x.problem ? ' prob' : '') + '" data-key="' + esc(x.key) + '">' +
        light(x) +
        '<span class="cr-m"><span class="cr-top"><b>' + esc(x.name) + '</b><span class="cr-time' + (x.late ? ' late' : '') + '">' + esc(x.right) + '</span></span>' +
        '<span class="cr-sub">#' + x.no + '  ·  ' + esc(x.street) + (x.sample ? '  ·  sample' : '') + '</span>' +
        '<span class="cr-st">' + esc(x.status) + (x.stage === 'need' ? '<span class="wait' + (x.wait >= 10 ? ' long' : '') + '">' + (x.wait < 1 ? 'Just now' : x.wait + ' min waiting') + '</span>' : '') + '</span>' +
        (x.info && x.info.bits.length ? '<span class="cr-info">' + x.info.bits.map(esc).join('<i>·</i>') + '</span>' : '') +
        (x.info && (x.info.cust || x.info.team) ? '<span class="cr-notes">' + (x.info.cust ? '<span><b>Customer:</b> ' + esc(x.info.cust) + '</span>' : '') + (x.info.team ? '<span><b>Team:</b> ' + esc(x.info.team) + '</span>' : '') + '</span>' : '') +
        '</span></button>';
    }).join('') : '<p class="none">' + (find ? 'Nothing matches that.' : filter === 'need' ? 'No deliveries waiting. Website delivery orders appear here on their own.' : 'Nothing here right now.') + '</p>';

    var cur = items.filter(function (x) { return x.key === selKey; })[0];
    sel = cur && cur.run && cur.stage === 'road' ? cur.run.id : null;
    var box = $('#cmdDetail');
    if (!(box.contains(document.activeElement) && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName))) {
      if (!cur) box.innerHTML = '<div class="pn-empty">' + ICON.car + '<b>No deliveries yet today</b><span>When a customer picks Delivery on your website, the order shows up here with a live Uber price. Phone orders can be added by hand.</span><button class="b b-ink" type="button" id="dlAdd2">Add a phone delivery</button></div>';
      else if (cur.run) box.innerHTML = runPanel(cur.run, s, cur.n);
      else { var o = s.orders.filter(function (x) { return 'o' + x.no === cur.key; })[0]; box.innerHTML = o ? jobCard(o, s) : ''; }
    }
    drawMap(road, s, cur && cur.run);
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
    var tip = o.tip || 0; // the customer's own tip from checkout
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
      if (selKey === 'o' + no) selKey = 'r' + r.deliveryId; // keep watching the order you just sent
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
    var sent = Object.keys(TXT).filter(function (k) { var t = d.texts && d.texts[k]; return t && (t.st === 'sent' || t.st === 'done'); });
    var due = Object.keys(TXT).filter(function (k) { var t = d.texts && d.texts[k]; return t && (t.st === 'manual' || t.st === 'failed'); }).pop();
    if (!sent.length && !due) return '';
    return '<p class="txline">' + (sent.length ? 'Texted the customer: ' + sent.map(function (k) { return TXT[k][0].toLowerCase(); }).join(', ') + '.' : '') +
      (due ? ' <a class="mini" href="sms:' + tel + '?&body=' + encodeURIComponent(TXT[due][1](first(d.name), d.trackingUrl)) + '" data-textdone="' + esc(d.id) + '|' + due + '">' + ICON.text + 'Text "' + TXT[due][0].toLowerCase() + '" from your phone</a>' : '') + '</p>';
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
    s.orders.unshift({ no: s.seq, test: true, tip: [0, 2, 3][s.seq % 3], type: 'delivery', name: c[0], phone: c[1], slot: 'Delivery, ASAP', address: { street: c[2], unit: '', city: 'Lincoln', state: 'NE', zip: c[3] }, items: lines, total: Math.round(lines.reduce(function (t, l) { return t + l.qty * l.price; }, 0) * 100) / 100, status: 'new', at: Date.now() });
    P.save(s); toast('Test order #' + s.seq + ' from ' + c[0] + ' arrived from the website');
  }

  function openNew(o) {
    convert = o ? o.no : null;
    fillFrom();
    $('#dlNew').hidden = false;
    $('#dlNewT').textContent = o ? 'Deliver ticket #' + o.no : 'Phone delivery';
    $('#nName').value = o && !o.sample ? o.name : ''; $('#nPhone').value = o ? o.phone : '';
    ['nStreet', 'nUnit', 'nZip', 'nNote', 'nBag', 'nTotal', 'nWhen'].forEach(function (id) { $('#' + id).value = ''; });
    $('#nTip').value = '0';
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
      s.orders.forEach(function (o) { if (o.no === convert) { o.tip = +$('#nTip').value || 0; o.type = 'delivery'; o.address = address; o.notes = $('#nNote').value.trim(); o.name = name; o.phone = phone; o.slot = 'Delivery, ASAP'; if (when) o.scheduledFor = when; } });
    } else {
      s.seq += 1;
      var total = Math.max(0, parseFloat($('#nTotal').value) || 0);
      var fromTray = trayFrom;
      s.orders.unshift({ no: s.seq, tip: +$('#nTip').value || 0, source: fromTray != null ? 'tray' : 'phone', scheduledFor: when || undefined, trayIndex: fromTray != null ? fromTray : undefined, type: 'delivery', name: name, phone: phone, address: address, notes: $('#nNote').value.trim(), slot: 'Delivery, ASAP', items: [{ id: 'PHONE', name: $('#nBag').value.trim() || 'Phone order', qty: 1, price: total }], total: total, status: 'making', startedAt: Date.now(), at: Date.now() });
    }
    if (trayFrom != null && s.trays[trayFrom]) s.trays[trayFrom].deliveryNo = s.seq;
    trayFrom = null;
    P.save(s); $('#dlNew').hidden = true; toast(when ? 'Delivery booked for ' + clock(when) + '.' : 'Delivery added. Requesting a price from Uber.');
  });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.side [data-tab]')) setTimeout(function () { try { paint(); } catch (x) {} }, 0); });
  document.addEventListener('change', function (e) {
    var t = e.target, s = P.load();
    if (t.hasAttribute('data-isitem') && issue) { var ik = +t.getAttribute('data-isitem'), ii = issue.items.indexOf(ik); if (t.checked && ii < 0) issue.items.push(ik); if (!t.checked && ii > -1) issue.items.splice(ii, 1); issueAmount(); return; }
    if (t.hasAttribute('data-dnote')) { s.dnotes = s.dnotes || {}; var v = t.value.trim(), no = t.getAttribute('data-dnote'); if (v) s.dnotes[no] = { text: v, at: Date.now() }; else delete s.dnotes[no]; P.save(s); toast(v ? 'Note saved' : 'Note cleared'); return; }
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
    if (t.hasAttribute('data-key')) { selKey = t.getAttribute('data-key'); lastFit = ''; paint(); if (innerWidth < 1180) $('#cmdDetail').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (t.hasAttribute('data-pendgo')) { filter = t.getAttribute('data-pendgo'); dview = 'live'; selKey = null; document.querySelectorAll('[data-dview]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-dview') === 'live')); }); openTab(); setTimeout(function () { paint(); var c = document.querySelector('.cmd'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); return; }
    if (t.hasAttribute('data-filter')) { filter = t.getAttribute('data-filter'); paint(); return; }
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
      if (ord && ord.type === 'delivery') { var rr = runFor(P.load(), n); selKey = rr ? 'r' + rr.id : 'o' + n; filter = 'all'; dview = 'live'; lastFit = ''; paint(); }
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
  $('#cmdFind').addEventListener('input', paint);
  window.addEventListener('pbm:change', paint);
  paint();
  setInterval(poll, 8000);
  setInterval(function () { if (!document.hidden) paint(); }, 5000); // keeps sample drivers and ETAs moving
  poll();
})();
