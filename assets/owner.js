/* Paris Bánh Mì owner panel. Same structure as the Don Jose owner panel:
   sidebar sections, a greeting, a big title, stat cards and working boards.
   Reads and writes the shared store in assets/store.js. */
(function () {
  var P = window.PBM, $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
  var whole = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  function mins(t) { return Math.max(0, Math.round((Date.now() - t) / 60000)); }
  function ago(t) { var m = mins(t); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.floor(m / 60) + ' hr ago'; }
  function clock(t) { return new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }); }
  var LDAY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric' });
  function isToday(t) { return LDAY.format(new Date(t)) === LDAY.format(new Date()); } // the store's own day, Lincoln time
  function ymd(d) { var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function plusDays(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
  function digits(s) { return String(s || '').replace(/[^\d+]/g, ''); }
  var ICON = {
    call: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    text: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
    print: '<svg viewBox="0 0 24 24"><path d="M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z"/></svg>',
    car: '<svg viewBox="0 0 24 24"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M6 7h12l-1 13H7zM9 7a3 3 0 0 1 6 0"/></svg>'
  };

  /* ---------- sample data, clearly marked, the first time the panel opens ---------- */
  function seed() {
    var s = P.load();
    if (s.seed5) return;
    var now = Date.now(), M = 60000;
    s.orders = s.orders.filter(function (o) { return !o.sample; });
    s.orders.push(
      { no: 141, sample: true, name: 'Hannah K.', phone: '402-555-0141', slot: 'Today, ASAP', items: [{ id: 'B2', name: 'Grilled Pork', qty: 2, price: 13.90 }, { id: 'M4', name: 'Taro', qty: 2, price: 8.04 }], total: 43.88, status: 'new', at: now - 2 * M },
      { no: 140, sample: true, name: 'Marcus T.', phone: '402-555-0140', slot: 'Today, ASAP', items: [{ id: 'B10', name: 'Korean Beef Bulgogi', qty: 1, price: 15.05 }, { id: 'A-ER', name: 'Pork Egg Rolls', qty: 1, price: 6.31 }], total: 21.36, status: 'making', at: now - 11 * M, startedAt: now - 8 * M },
      { no: 139, sample: true, name: 'Linh N.', phone: '402-555-0139', slot: 'Today, ASAP', items: [{ id: 'P-T', name: 'Eye Round Steak', qty: 1, price: 19.08 }, { id: 'D1', name: 'Paris by Night', qty: 1, price: 8.04 }], total: 27.12, status: 'ready', at: now - 27 * M, startedAt: now - 24 * M, readyAt: now - 9 * M },
      { no: 138, sample: true, name: 'Jordan P.', phone: '402-555-0138', slot: 'Today, ASAP', items: [{ id: 'B1', name: 'Special Combination', qty: 1, price: 15.05 }], total: 15.05, status: 'done', at: now - 70 * M, doneAt: now - 52 * M }
    );
    var A = { city: 'Lincoln', state: 'NE' };
    s.orders.push(
      { no: 143, sample: true, type: 'delivery', name: 'Grace L.', phone: '402-555-0143', slot: 'Delivery, ASAP', address: Object.assign({ street: '1400 R St', unit: '', zip: '68588' }, A), notes: 'Front desk of the Nebraska Union', deliveryFee: 8.99, items: [{ id: 'B1', name: 'Special Combination', qty: 2, price: 15.05 }, { id: 'S5', name: 'Peach', qty: 1, price: 8.61 }], total: 38.71, status: 'making', at: now - 6 * M, startedAt: now - 4 * M },
      { no: 142, sample: true, type: 'delivery', name: 'Daniel R.', phone: '402-555-0142', slot: 'Delivery, ASAP', address: Object.assign({ street: '1300 O St', unit: '', zip: '68508' }, A), deliveryFee: 8.99, items: [{ id: 'B9', name: 'Lemongrass Grilled Beef', qty: 1, price: 15.05 }, { id: 'M1', name: 'Milk Tea', qty: 1, price: 8.04 }], total: 23.09, status: 'done', at: now - 16 * M, startedAt: now - 15 * M, readyAt: now - 7 * M, doneAt: now - 5 * M },
      { no: 137, sample: true, type: 'delivery', name: 'Ava M.', phone: '402-555-0137', slot: 'Delivery, ASAP', address: Object.assign({ street: '440 N 8th St', unit: '', zip: '68508' }, A), items: [{ id: 'P-DB', name: 'Special', qty: 2, price: 19.65 }], total: 39.30, status: 'done', at: now - 52 * M }
    );
    s.deliveries = (s.deliveries || []).filter(function (d) { return !d.sample; });
    s.deliveries.push(
      { sample: true, id: 'sample-142', mode: 'test', orderNo: 142, name: 'Daniel R.', phone: '402-555-0142', address: '1300 O St, Lincoln', bag: '1× Lemongrass Grilled Beef, 1× Milk Tea', feeCents: 899, at: now - 7 * M, courier: { name: 'Marisol P.', vehicle: 'Silver Toyota Corolla', rating: 4.9 } },
      { sample: true, id: 'sample-137', mode: 'test', orderNo: 137, name: 'Ava M.', phone: '402-555-0137', address: '440 N 8th St, Lincoln', bag: '2× Special', feeCents: 799, at: now - 40 * M, courier: { name: 'Kevin O.', vehicle: 'Black Honda Civic' } }
    );
    s.orders.sort(function (a, b) { return b.no - a.no; });
    s.trays = s.trays.filter(function (t) { return !t.sample; });
    s.trays.push(
      { sample: true, heads: 40, trays: 7, est: 7 * P.TRAY_PRICE, date: ymd(plusDays(2)), time: '11:30 AM', name: 'Erin Walsh', co: 'Bryan Health, 3rd floor', phone: '402-555-0170', status: 'new', at: now - 20 * 60 * M },
      { sample: true, heads: 18, trays: 3, est: 3 * P.TRAY_PRICE, date: ymd(plusDays(4)), time: '12:00 PM', name: 'Sam Ortiz', co: 'Hudl team lunch', phone: '402-555-0171', status: 'new', at: now - 5 * 60 * M },
      { sample: true, heads: 24, trays: 4, est: 4 * P.TRAY_PRICE, date: ymd(plusDays(1)), time: '11:00 AM', name: 'Priya Shah', co: 'Lincoln Public Schools office', phone: '402-555-0172', status: 'confirmed', at: now - 50 * 60 * M }
    );
    (function () {
      var H = 36e5, D = 864e5, list = [
        ['Marcus Bell', 'State Farm, Lincoln', '402-555-0181', 'marcus.bell@example.com', 30, 5, '11:45 AM', -3, 'confirmed', 'text', 5 * 5 * 15.1],
        ['Dana Kowalski', 'Nebraska Medicine', '402-555-0182', 'dkowalski@example.com', 60, 10, '12:00 PM', -6, 'confirmed', 'email', 10 * 5 * 15.1],
        ['Josh Pham', 'UNL Engineering open house', '402-555-0183', '', 90, 15, '11:30 AM', -9, 'confirmed', 'text', 15 * 5 * 15.1],
        ['Linda Reyes', 'Cornhusker Bank', '402-555-0184', 'linda.r@example.com', 12, 2, '12:15 PM', -12, 'declined', 'email', 0],
        ['Tom Anders', 'Hudl, Haymarket', '402-555-0185', 'tanders@example.com', 36, 6, '11:30 AM', -16, 'confirmed', 'text', 6 * 5 * 15.1],
        ['Aisha Grant', 'Lincoln Public Schools', '402-555-0186', '', 48, 8, '11:00 AM', -21, 'confirmed', 'text', 8 * 5 * 15.1],
        ['Rob Hale', 'Kiewit, Omaha', '402-555-0187', 'rhale@example.com', 24, 4, '12:00 PM', -27, 'declined', 'text', 0],
        ['Mei Tan', 'Bryan Health', '402-555-0188', 'mei.tan@example.com', 42, 7, '11:30 AM', -34, 'confirmed', 'email', 7 * 5 * 15.1]
      ];
      list.forEach(function (r) {
        var ask = now + r[7] * D - 3 * D, ok = r[8] === 'confirmed', ans = ask + (2 + (r[4] % 5)) * H;
        var tr = { sample: true, heads: r[4], trays: r[5], est: r[5] * P.TRAY_PRICE, date: ymd(plusDays(r[7])), time: r[6], name: r[0], co: r[1], phone: r[2], email: r[3], status: r[8], at: ask,
          log: [{ at: ask, x: 'Request sent from the website' }, { at: ans, x: (ok ? 'Confirmed' : 'Declined') + ', ' + (r[9] === 'text' ? 'text opened' : 'email sent') }] };
        if (ok) { tr.final = Math.round(r[5] * P.TRAY_PRICE * 100) / 100; tr.deliveryNo = r[7] % 2 ? 0 : 1000 + Math.abs(r[7]); }
        s.trays.push(tr);
      });
    })();
    s.seq = Math.max(s.seq || 0, 143);
    // sample history for the last 13 days, so the week view has something to show
    var seedN = 7, rnd = function () { seedN = (seedN * 9301 + 49297) % 233280; return seedN / 233280; };
    var NAMES = ['Alex', 'Bao', 'Carmen', 'Dee', 'Eli', 'Fatima', 'Gabe', 'Hoa', 'Isaac', 'June', 'Kim', 'Luis', 'Mai', 'Nate', 'Omar', 'Phuong'];
    var hist = [], hno = 1000;
    for (var day = 1; day <= 13; day++) {
      var n = 6 + Math.floor(rnd() * 9) + ([5, 6].indexOf(new Date(now - day * 864e5).getDay()) > -1 ? 5 : 0);
      for (var k = 0; k < n; k++) {
        var it1 = P.ITEMS[Math.floor(rnd() * P.ITEMS.length)], it2 = P.ITEMS[Math.floor(rnd() * P.ITEMS.length)], q1 = 1 + Math.floor(rnd() * 2);
        var lines = [{ id: it1.id, name: it1.name, qty: q1, price: it1.price }]; if (it2.id !== it1.id) lines.push({ id: it2.id, name: it2.name, qty: 1, price: it2.price });
        var d0 = new Date(now - day * 864e5); d0.setHours(10, 30, 0, 0);
        var at = d0.getTime() + Math.floor(rnd() * 9.5 * 60) * M, dl = rnd() < 0.3;
        hist.push({ no: hno++, sample: true, name: NAMES[Math.floor(rnd() * NAMES.length)] + ' ' + 'ABCDGHKLMNPRST'[Math.floor(rnd() * 14)] + '.', phone: '', slot: dl ? 'Delivery' : 'Pickup', type: dl ? 'delivery' : undefined, items: lines, total: Math.round(lines.reduce(function (t, l) { return t + l.qty * l.price; }, 0) * 100) / 100, status: 'done', at: at, doneAt: at + 18 * M });
      }
    }
    hist.sort(function (a, b) { return a.at - b.at; }).forEach(function (o, i) { o.no = 1001 + i; });
    s.orders = s.orders.concat(hist);
    s.seeded = true; s.seed2 = true; s.seed3 = true; s.seed5 = true;
    P.save(s);
  }

  /* ---------- tabs ---------- */
  var META = {
    orders: ['Online orders', 'Pickup and delivery orders from your website, from arrival to handoff.'],
    delivery: ['Delivery', 'Delivery orders from your website, priced and dispatched through Uber Direct.'],
    trays: ['Catering', 'Tray requests from your website and the phone. Confirm each one by text or email, and track every request here.'],
    menu: ['Menu', 'Edit prices and mark items sold out. Changes appear on your website immediately.'],
    stock: ['Stock', 'Current counts. Items that reach zero are marked sold out on your website.'],
    hours: ['Website', 'The words, hours and details customers see on your site.'],
    customers: ['Customers', 'Everyone who ordered online, with their number one tap away.'],
    reports: ['Reports', 'Sales, best sellers and where orders come from.'],
    fees: ['App fees', 'What the delivery apps keep, and what you keep when customers order direct.'],
    hq: ['Head office', 'Head office switches between stores and sees what each one is doing right now.']
  };
  if (window.PBMMORE) { Object.assign(META, window.PBMMORE.META); }
  if (window.PBMENG) { Object.assign(META, window.PBMENG.META); }
  var tab = 'orders';
  function setTab(t, quiet) {
    if (!META[t]) t = 'orders';
    tab = t;
    document.querySelectorAll('.side [data-tab]').forEach(function (b) { if (b.getAttribute('data-tab') === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    document.querySelectorAll('.panel').forEach(function (p) { p.hidden = p.id !== 'p-' + t; });
    $('#ptitle').textContent = META[t][0];
    $('#psub').textContent = META[t][1];
    $('#pact').innerHTML = ACT[t] || '';
    if (!quiet) { try { history.replaceState(null, '', '#' + t); } catch (e) {} window.scrollTo(0, 0); }
    if (t === 'menu' && !$('#pv').src) $('#pv').src = 'index.html?preview=menu';
    var a = document.querySelector('.side [aria-current]'); if (a && a.scrollIntoView && innerWidth < 860) a.scrollIntoView({ inline: 'center', block: 'nearest' });
    render();
  }
  var ACT = {
    orders: '<button class="b b-ink" type="button" id="testOrder">' + 'Send a test order</button>',
    delivery: '<button class="b b-soft" type="button" id="dlTest" style="min-height:46px">Send a test website order</button><button class="b b-red" type="button" id="dlAdd">Add a phone delivery</button>',
    trays: '<button class="b b-red" type="button" id="addTray">Add a phone request</button>',
    reports: '<button class="b b-red" type="button" id="csv">Download orders</button>'
  };
  document.querySelector('.side').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (b) setTab(b.getAttribute('data-tab'));
  });

  function greet() {
    var h = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', hour12: false }).format(new Date()) % 24;
        var d = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
    $('#hi').textContent = d + '  ·  Lincoln store';
  }

  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function stat(label, v, cls) { return '<div class="card stat' + (cls ? ' ' + cls : '') + '"><span class="lbl">' + label + '</span><span class="v' + (String(v).length > 12 || /^[A-Za-z]/.test(String(v)) ? ' sm' : '') + '">' + v + '</span></div>'; }

  /* ---------- online orders ---------- */
  var seen = null, armedCancel = null;
  var soundOn = true; try { soundOn = localStorage.getItem('pbm.sound') !== 'off'; } catch (e) {}
  function chime() {
    if (!soundOn) return;
    try {
      var C = window.AudioContext || window.webkitAudioContext, c = chime.c || (chime.c = new C());
      [880, 1175].forEach(function (f, i) {
        var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.16;
        o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.55);
      });
    } catch (e) {}
  }
  function itemsCount(o) { return o.items.reduce(function (n, l) { return n + l.qty; }, 0); }
  function orderCard(o, fresh, readyMin) {
    var chip, bar = '';
    if (o.status === 'new') chip = '<span class="chip r">New, ' + ago(o.at) + '</span>';
    else if (o.status === 'making') {
      var due = (o.startedAt || o.at) + readyMin * 60000, left = Math.round((due - Date.now()) / 60000);
      chip = left >= 0 ? '<span class="chip a">Ready by ' + clock(due) + ', ' + left + ' min</span>' : '<span class="chip r">' + (-left) + ' min late</span>';
      bar = '<div class="bar"><i style="width:' + Math.min(100, Math.max(4, 100 * (Date.now() - (o.startedAt || o.at)) / (readyMin * 60000))) + '%"></i></div>';
    } else chip = '<span class="chip g">Ready ' + ago(o.readyAt || o.at) + '</span>';
    var next = { 'new': ['making', 'Start making', 'b-red'], making: ['ready', 'Mark ready', 'b-red'], ready: ['done', o.type === 'delivery' ? 'Handed to driver' : 'Picked up', 'b-ink'] }[o.status];
    var tel = digits(o.phone);
    return '<article class="tk' + (fresh ? ' fresh' : '') + '" data-drag="' + o.no + '">' +
      '<div class="tk-top"><span class="tk-no">#' + o.no + '</span>' + chip + '</div>' +
      '<p class="tk-meta">' + (o.type === 'delivery' ? '<span class="chip red-s">Delivery</span> to <b>' + esc(o.address ? o.address.street : '') + '</b>' : 'Pickup <b>' + esc(o.slot) + '</b>') + '  ·  placed ' + ago(o.at) + (o.sample ? '  ·  sample' : '') + '</p>' + bar +
      '<div class="tk-who">' + esc(o.name) + '</div>' +
      '<ul class="tk-items">' + o.items.map(function (l) { return '<li><b>' + l.qty + '×</b>' + esc(l.name) + (l.note ? '<em class="tk-note">' + esc(l.note) + '</em>' : '') + '</li>'; }).join('') + '</ul>' + (o.note ? '<p class="tk-onote"><b>Note</b>' + esc(o.note) + '</p>' : '') +
      '<div class="tk-acts">' + (tel ? '<a class="mini" href="tel:' + tel + '">' + ICON.call + 'Call</a><a class="mini" href="sms:' + tel + '">' + ICON.text + 'Text</a>' : '') +
        '<button class="mini" type="button" data-print="' + o.no + '">' + ICON.print + 'Print</button>' +
        (o.type === 'delivery' ? '<button class="mini" type="button" data-deliver="' + o.no + '">' + ICON.car + 'Track delivery</button>' : '') +
        '<button class="mini x" type="button" data-cancel-order="' + o.no + '">' + ICON.x + (armedCancel === o.no ? 'Tap again' : 'Cancel') + '</button></div>' +
      '<div class="tk-foot"><div class="tk-sum"><b>' + money(o.total) + '</b><small>' + itemsCount(o) + (itemsCount(o) === 1 ? ' item' : ' items') + (o.type === 'delivery' ? ', delivery' : ', pay at pickup') + '</small></div>' +
        '<button class="b ' + next[2] + '" type="button" data-adv="' + o.no + '">' + next[1] + '</button></div></article>';
  }
  function renderOrders(s) {
    var today = s.orders.filter(function (o) { return isToday(o.at) && o.status !== 'canceled'; });
    var sales = today.reduce(function (t, o) { return t + o.total; }, 0);
    var nNew = s.orders.filter(function (o) { return o.status === 'new'; }).length;
    var ready = s.orders.filter(function (o) { return o.readyAt && o.startedAt && isToday(o.at); });
    var avgReady = ready.length ? Math.round(ready.reduce(function (t, o) { return t + (o.readyAt - o.startedAt); }, 0) / ready.length / 60000) : null;
    $('#oStats').innerHTML = stat('New orders', nNew, nNew ? 'hot' : '') + stat('Orders today', today.length) + stat('Sales today', whole(sales)) + stat('Avg. time to ready', avgReady == null ? 'None yet' : avgReady + ' min');
    $('#takingDot').classList.toggle('off', !!s.paused);
    $('#takingT').textContent = s.paused ? 'Orders paused' : 'Taking orders';
    $('#takingS').textContent = s.paused ? 'The website asks customers to call' : 'Customers can order now';
    $('#pauseBtn').textContent = s.paused ? 'Resume' : 'Pause';
    $('#readyMin').textContent = (s.readyMin || 15) + ' min';
    $('#soundS').textContent = soundOn ? 'Chimes on new orders' : 'Silent';
    $('#soundBtn').textContent = soundOn ? 'Turn off' : 'Turn on';

    var first = seen === null; if (first) seen = {};
    var rang = false;
    var lane = function (st, title, cls, empty) {
      var list = s.orders.filter(function (o) { return o.status === st; });
      return '<div class="lane ' + cls + '" data-lane="' + st + '"><div class="lane-h"><h3>' + title + '</h3><span class="cnt' + (st === 'new' && list.length ? ' red' : '') + '">' + list.length + '</span></div>' +
        (list.length ? list.map(function (o) {
          var fresh = !first && !seen[o.no]; seen[o.no] = 1;
          if (fresh && st === 'new' && !o.sample) rang = true;
          return orderCard(o, fresh, s.readyMin || 15);
        }).join('') : '<div class="lane-empty">' + (st === 'new' ? ICON.bag : '') + empty + '</div>') + '</div>';
    };
    if (drag) return;
    $('#lanes').innerHTML = lane('new', 'New', 'new', 'New orders appear here') + lane('making', 'Making', 'making', 'No orders in progress') + lane('ready', 'Ready for pickup', 'ready', 'No orders waiting');
    s.orders.forEach(function (o) { seen[o.no] = 1; });
    if (rang) { chime(); toast('New order just came in'); }
    var done = s.orders.filter(function (o) { return (o.status === 'done' || o.status === 'canceled') && isToday(o.at); });
    $('#doneList').innerHTML = done.length ? '<div class="card list">' + done.map(function (o) {
      return '<div class="row"><div><div class="t">#' + o.no + '  ' + esc(o.name) + '</div><div class="s">' + o.items.map(function (l) { return l.qty + ' ' + esc(l.name); }).join(', ') + '</div></div><div class="acts"><span class="chip ' + (o.status === 'canceled' ? 'r">Cancelled' : 'g">Picked up') + '</span><b>' + money(o.total) + '</b></div></div>';
    }).join('') + '</div>' : '<p class="none">Nothing picked up yet today.</p>';
  }
  function printTicket(o) {
    var w = window.open('', '_blank', 'width=360,height=560'); if (!w) { toast('Allow pop-ups to print tickets'); return; }
    w.document.write('<title>Ticket #' + o.no + '</title><body style="font:14px/1.5 monospace;padding:18px;max-width:300px"><b style="font-size:22px">PARIS BÁNH MÌ</b><br>Lincoln, NE<hr>' +
      '<b style="font-size:28px">#' + o.no + '</b><br>' + esc(o.name) + '<br>' + esc(o.phone) + '<br>Pickup ' + esc(o.slot) + '<hr>' +
      o.items.map(function (l) { return l.qty + ' x ' + esc(l.name) + '<span style="float:right">' + money(l.price * l.qty) + '</span>' + (l.note ? '<br><i>  ' + esc(l.note) + '</i>' : ''); }).join('<br>') + (o.note ? '<br><br><b>Note:</b> ' + esc(o.note) : '') +
      '<hr><b>Total<span style="float:right">' + money(o.total) + '</span></b><br>Pay at pickup</body>');
    w.document.close(); w.focus(); w.print();
  }
  function testOrder() {
    var s = P.load(), pick = P.ITEMS.filter(function (it) { return P.available(s, it) > 0; });
    if (!pick.length) { toast('Everything is sold out'); return; }
    var lines = [], used = {};
    for (var i = 0; i < 2; i++) { var it = pick[Math.floor(Math.random() * pick.length)]; if (used[it.id]) continue; used[it.id] = 1; lines.push({ id: it.id, name: it.name, qty: 1 + Math.floor(Math.random() * 2), price: it.price }); }
    s.seq += 1;
    var o = { no: s.seq, test: true, name: 'Test order', phone: '', slot: 'Today, ASAP', items: lines, total: Math.round(lines.reduce(function (t, l) { return t + l.qty * l.price; }, 0) * 100) / 100, status: 'new', at: Date.now() };
    lines.forEach(function (l) { var k = P.item(l.id).stock; s.stock[k] = Math.max(0, (s.stock[k] || 0) - l.qty); });
    s.orders.unshift(o); P.save(s);
    chime();
  }

  /* ---------- delivery stats (the form and list live in delivery.js) ---------- */
  var ENDED = ['delivered', 'canceled', 'returned'];
  /* ---------- moving orders: buttons and drag and drop share this ---------- */
  var NAMES_ST = { 'new': 'New', making: 'Making', ready: 'Ready', done: 'Picked up' };
  function moveOrder(no, to) {
    var s = P.load(), now = Date.now(), msg = '';
    s.orders.forEach(function (o) {
      if (o.no !== no || o.status === to) return;
      if (to === 'new') { delete o.startedAt; delete o.readyAt; }
      if (to === 'making') { o.startedAt = o.startedAt && o.status !== 'new' ? o.startedAt : now; delete o.readyAt; }
      if (to === 'ready') { o.startedAt = o.startedAt || now; o.readyAt = now; msg = 'Marked ready.' + (o.phone ? ' ' + o.name + ' gets a text at launch.' : ''); }
      if (to === 'done') { o.doneAt = now; msg = '#' + o.no + (o.type === 'delivery' ? ' handed to the driver' : ' picked up'); }
      o.status = to;
    });
    P.save(s); if (msg) toast(msg);
  }
  var drag = null;
  function laneAt(x, y) {
    var el = document.elementFromPoint(x, y);
    var z = el && el.closest('[data-lane],#doneZone');
    return z ? (z.id === 'doneZone' ? 'done' : z.getAttribute('data-lane')) : null;
  }
  function startDrag(card, e) {
    var r = card.getBoundingClientRect(), no = +card.getAttribute('data-drag');
    var o = P.load().orders.filter(function (x) { return x.no === no; })[0]; if (!o) return;
    var clone = card.cloneNode(true); clone.className = 'tk drag-clone'; clone.style.width = r.width + 'px';
    document.body.appendChild(clone); card.classList.add('ghost');
    drag = { no: no, from: o.status, card: card, clone: clone, dx: e.clientX - r.left, dy: e.clientY - r.top, over: null };
    $('#doneZone').hidden = false; document.body.classList.add('dragging');
    moveDrag(e);
  }
  function moveDrag(e) {
    drag.clone.style.left = (e.clientX - drag.dx) + 'px'; drag.clone.style.top = (e.clientY - drag.dy) + 'px';
    var over = laneAt(e.clientX, e.clientY);
    if (over !== drag.over) {
      document.querySelectorAll('.lane.over,#doneZone.over').forEach(function (z) { z.classList.remove('over'); });
      var z = over === 'done' ? $('#doneZone') : over ? document.querySelector('[data-lane="' + over + '"]') : null;
      if (z && over !== drag.from) z.classList.add('over');
      drag.over = over;
    }
    var edge = 70; if (e.clientY < edge) window.scrollBy(0, -12); else if (e.clientY > innerHeight - edge) window.scrollBy(0, 12);
  }
  function endDrag(e) {
    var d = drag; drag = null;
    d.clone.remove(); d.card.classList.remove('ghost'); $('#doneZone').hidden = true; document.body.classList.remove('dragging');
    document.querySelectorAll('.lane.over,#doneZone.over').forEach(function (z) { z.classList.remove('over'); });
    var to = e ? d.over : null; // read before the drop bar was hidden
    if (to && to !== d.from) moveOrder(d.no, to); else render();
  }
  document.body.appendChild($('#doneZone')); // a fixed bar must not sit inside the animated panel
  (function () {
    var press = null;
    $('#lanes').addEventListener('pointerdown', function (e) {
      var card = e.target.closest('[data-drag]');
      if (!card || e.target.closest('button,a') || e.button > 0) return;
      press = { card: card, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', t: null, id: e.pointerId };
      if (press.touch) press.t = setTimeout(function () { if (press) { startDrag(press.card, { clientX: press.x, clientY: press.y }); if (navigator.vibrate) navigator.vibrate(15); } }, 280);
    });
    document.addEventListener('pointermove', function (e) {
      if (drag) { e.preventDefault(); moveDrag(e); return; }
      if (!press) return;
      var far = Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) > 8;
      if (press.touch) { if (far) { clearTimeout(press.t); press = null; } return; }
      if (far) { e.preventDefault(); startDrag(press.card, e); press = null; }
    });
    document.addEventListener('pointerup', function (e) { if (press) { clearTimeout(press.t); press = null; } if (drag) endDrag(e); });
    document.addEventListener('pointercancel', function () { if (press) { clearTimeout(press.t); press = null; } if (drag) endDrag(null); });
    document.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drag) endDrag(null); });
  })();

  /* ---------- week view ---------- */
  var oView = 'day', wkOff = 0, wkPick = null;
  var WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function lincolnDow() { return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short' }).format(new Date())); }
  function weekDays() {
    var dow = lincolnDow(), out = [];
    for (var i = 0; i < 7; i++) { var t = Date.now() + ((i - dow) + wkOff * 7) * 86400000; out.push({ key: LDAY.format(new Date(t)), t: t, label: WD[i] }); }
    return out;
  }
  function renderWeek(s) {
    var days = weekDays(), todayKey = LDAY.format(new Date());
    if (!wkPick || !days.some(function (d) { return d.key === wkPick; })) wkPick = days.some(function (d) { return d.key === todayKey; }) ? todayKey : days[0].key;
    var by = {}; days.forEach(function (d) { by[d.key] = []; });
    s.orders.forEach(function (o) { var k = LDAY.format(new Date(o.at)); if (by[k] && o.status !== 'canceled') by[k].push(o); });
    var sum = function (l) { return l.reduce(function (t, o) { return t + o.total; }, 0); };
    var all = [].concat.apply([], days.map(function (d) { return by[d.key]; }));
    var best = days.slice().sort(function (a, b) { return sum(by[b.key]) - sum(by[a.key]); })[0];
    var md = function (t) { return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' }); };
    $('#wkLabel').textContent = md(days[0].t) + ' to ' + md(days[6].t);
    $('#wStats').innerHTML = stat('Orders this week', all.length) + stat('Sales this week', whole(sum(all))) + stat('Avg. ticket', all.length ? money(sum(all) / all.length) : '$0') + stat('Busiest day', all.length ? best.label + ', ' + whole(sum(by[best.key])) : 'None yet') + stat('Delivery share', all.length ? Math.round(all.filter(function (o) { return o.type === 'delivery'; }).length / all.length * 100) + '%' : '0%');
    var max = Math.max.apply(null, days.map(function (d) { return sum(by[d.key]); }).concat([1]));
    $('#wDays').innerHTML = days.map(function (d) {
      var l = by[d.key], future = d.t > Date.now() && d.key !== todayKey;
      return '<button type="button" class="wday' + (d.key === wkPick ? ' on' : '') + (d.key === todayKey ? ' today' : '') + '" data-wday="' + d.key + '"' + (future ? ' disabled' : '') + '>' +
        '<span class="wd-n">' + (d.key === todayKey ? 'Today' : d.label) + '</span><span class="wd-d">' + md(d.t) + '</span>' +
        '<b>' + (future ? '' : whole(sum(l))) + '</b><span class="wd-o">' + (future ? 'Upcoming' : l.length + (l.length === 1 ? ' order' : ' orders')) + '</span>' +
        '<span class="wd-bar"><i style="width:' + (sum(l) / max * 100) + '%"></i></span></button>';
    }).join('');
    var pickDay = days.filter(function (d) { return d.key === wkPick; })[0], list = by[wkPick].slice().sort(function (a, b) { return b.at - a.at; });
    $('#wDayT').textContent = (wkPick === todayKey ? 'Today' : new Date(pickDay.t).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' })) + ', ' + whole(sum(list));
    $('#wDayN').textContent = list.length;
    var ST = { 'new': 'r">New', making: 'a">Making', ready: 'g">Ready', done: 's">Completed' };
    $('#wDayList').innerHTML = list.length ? '<div class="orow ohead"><span>Time</span><span>Order</span><span>Customer</span><span>Items</span><span>Type</span><span>Status</span><span class="r">Total</span></div>' + list.map(function (o) {
      return '<div class="orow"><span>' + clock(o.at) + '</span><span class="ob">#' + o.no + '</span><span class="ob">' + esc(o.name) + '</span><span class="it">' + o.items.map(function (l) { return l.qty + '× ' + esc(l.name); }).join(', ') + '</span><span>' + (o.type === 'delivery' ? 'Delivery' : 'Pickup') + '</span><span><span class="chip ' + (ST[o.status] || 's">' + esc(o.status)) + '</span></span><span class="r ob">' + money(o.total) + '</span></div>';
    }).join('') : '<p class="none">No orders on this day.</p>';
  }

  /* ---------- office trays ---------- */
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function trayDate(t) { var p = String(t.date).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function renderTrays(s) {
    if (window.PBMCAT) return window.PBMCAT.render(s);
    var need = s.trays.map(function (t, i) { return [t, i]; }).filter(function (x) { return x[0].status === 'new'; });
    $('#trayNeedN').textContent = need.length;
    $('#trayNeed').innerHTML = need.length ? need.map(function (x) {
      var t = x[0], d = trayDate(t), w = mins(t.at), wait = w < 60 ? w + ' min' : w < 1440 ? Math.floor(w / 60) + ' hr' : Math.floor(w / 1440) + (Math.floor(w / 1440) === 1 ? ' day' : ' days');
      return '<div class="card need"><div class="need-in"><div class="date"><small>' + MON[d.getMonth()] + '</small><b>' + d.getDate() + '</b><span>' + DAYS[d.getDay()] + '</span></div><div>' +
        '<span class="chip ' + (w > 720 ? 'r' : 'a') + '">Waiting ' + wait + '</span>' + (t.sample ? ' <span class="chip s">Sample</span>' : '') +
        '<h4>' + esc(t.name) + '</h4><p>' + esc(t.co || 'Office order') + '</p><p>' + t.trays + (t.trays === 1 ? ' tray' : ' trays') + ', ' + t.heads + ' people at ' + esc(t.time) + '. From <b>' + money(t.est) + '</b></p></div></div>' +
        '<div class="tk-acts"><button class="b b-red" type="button" data-tray-ok="' + x[1] + '">Confirm</button>' + (digits(t.phone) ? '<a class="mini" href="tel:' + digits(t.phone) + '">' + ICON.call + 'Call</a>' : '') + '<button class="mini x" type="button" data-tray-no="' + x[1] + '">' + ICON.x + 'Decline</button></div></div>';
    }).join('') : '<p class="card none">All caught up. New tray requests show here.</p>';
    var week = '';
    for (var i = 0; i < 7; i++) {
      var day = plusDays(i), key = ymd(day), on = s.trays.filter(function (t) { return t.date === key && t.status !== 'declined'; });
      var sw = on.reduce(function (n, t) { return n + t.trays * 6; }, 0);
      week += '<div class="day' + (i ? '' : ' today') + '"><small>' + (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[day.getDay()]) + '</small><b>' + day.getDate() + '</b><span>' + (on.length ? on.length + (on.length === 1 ? ' tray order' : ' tray orders') + '<br>' + sw + ' bánh mì' : 'Free') + '</span><div class="fill"><i style="width:' + Math.min(100, sw / 60 * 100) + '%"></i></div></div>';
    }
    $('#trayWeek').innerHTML = week;
    $('#trayList').innerHTML = s.trays.length ? s.trays.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (t) {
      var d = trayDate(t);
      return '<div class="row"><div><div class="t">' + DAYS[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate() + ', ' + esc(t.time) + '  ·  ' + esc(t.name) + '</div><div class="s">' + esc(t.co || 'Office order') + ', ' + t.trays + ' trays for ' + t.heads + ', from ' + money(t.est) + (t.sample ? ', sample' : '') + '</div></div>' +
        '<div class="acts"><span class="chip ' + ({ 'new': 'a">To confirm', confirmed: 'g">Confirmed', declined: 's">Declined' }[t.status] || 's">' + esc(t.status)) + '</span>' + (t.status === 'confirmed' ? (t.deliveryNo ? '<span class="chip s">Delivery booked, #' + t.deliveryNo + '</span>' : '<button class="mini" type="button" data-traydl="' + s.trays.indexOf(t) + '">Schedule delivery</button>') : '') + '</div></div>';
    }).join('') : '<p class="none">No tray requests yet.</p>';
  }
  function addTrayForm() {
    var box = $('#trayAdd');
    if (box) { box.remove(); return; }
    box = document.createElement('form'); box.id = 'trayAdd'; box.className = 'card pad'; box.style.marginBottom = '18px';
    box.innerHTML = '<h3>Phone request</h3><div class="f2"><label class="f"><span>Name</span><input id="taName" required></label><label class="f"><span>Phone</span><input id="taPhone" type="tel"></label></div>' +
      '<div class="f3"><label class="f"><span>Company</span><input id="taCo"></label><label class="f"><span>People</span><input id="taHeads" type="number" min="6" value="24"></label><label class="f"><span>Date</span><input id="taDate" type="date" value="' + ymd(plusDays(1)) + '"></label></div>' +
      '<label class="f"><span>Time</span><input id="taTime" value="11:30 AM"></label><button class="b b-red" type="submit">Add as confirmed</button>';
    $('#p-trays').insertBefore(box, $('#p-trays').firstChild);
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = Math.max(6, parseInt($('#taHeads').value, 10) || 6), tr = Math.ceil(n / 6);
      if (!$('#taName').value.trim()) { $('#taName').focus(); return; }
      var s = P.load();
      s.trays.unshift({ heads: n, trays: tr, est: tr * P.TRAY_PRICE, date: $('#taDate').value, time: $('#taTime').value.trim() || '11:30 AM', name: $('#taName').value.trim(), co: $('#taCo').value.trim(), phone: $('#taPhone').value.trim(), status: 'confirmed', at: Date.now() });
      P.save(s); box.remove(); toast('Tray order added');
    });
    $('#taName').focus();
  }

  /* ---------- menu ---------- */
  var mCat = 'all';
  function renderMenu(s) {
    var out = P.ITEMS.filter(function (it) { return P.available(s, it) <= 0; }).length;
    var changed = Object.keys(s.prices || {}).length; var hn = (s.hidden || []).length; var rb = $('#mRestore'); if (rb) { rb.hidden = !hn; rb.textContent = 'Bring back ' + hn + ' removed ' + (hn === 1 ? 'dish' : 'dishes'); }
    $('#mStats').innerHTML = stat('Items on the menu', P.ITEMS.length) + stat('Sold out right now', out, out ? 'hot' : '') + stat('Prices changed', changed) + stat('Last change', s.lastChange ? esc(s.lastChange) : 'No changes yet');
    if (document.activeElement && $('#mItems').contains(document.activeElement)) return;
    $('#mCats').innerHTML = '<button type="button" data-mcat="all" aria-pressed="' + (mCat === 'all') + '">Everything<span>' + P.ITEMS.length + '</span></button>' + P.MENU.map(function (c) {
      return '<button type="button" data-mcat="' + c.cat + '" aria-pressed="' + (mCat === c.cat) + '">' + esc(c.name) + '<span>' + P.ITEMS.filter(function (i) { return i.cat === c.cat; }).length + '</span></button>';
    }).join('');
    var q = $('#mFind').value.trim().toLowerCase();
    $('#mItems').innerHTML = P.MENU.filter(function (c) { return mCat === 'all' || c.cat === mCat; }).map(function (c) {
      var rows = P.ITEMS.filter(function (it) { return it.cat === c.cat && (!q || (it.name + ' ' + it.vi + ' ' + it.id).toLowerCase().indexOf(q) > -1); });
      if (!rows.length) return '';
      var outN = rows.filter(function (it) { return P.available(s, it) <= 0; }).length;
      return '<section class="mgroup"><header class="mg-h"><h3>' + esc(c.name) + '</h3><span>' + rows.length + (rows.length === 1 ? ' dish' : ' dishes') + (outN ? ', ' + outN + ' sold out' : '') + '</span></header><div class="mg-list">' + rows.map(function (it) {
        var off = s.soldout.indexOf(it.id) > -1, gone = P.available(s, it) <= 0, mine = s.prices && typeof s.prices[it.id] === 'number';
        var code = /^(B|K|D|M|S)\d/.test(it.id) ? 'No. ' + it.id : '';
        var ph = P.photo(it.id), has = s.photos && s.photos[it.id], nm = esc(it.name);
        return '<div class="mrow' + (gone ? ' gone' : '') + '">' +
          '<label class="mph-w" title="Change photo"><img class="mph" src="' + esc(ph) + '" alt="" loading="lazy" decoding="async" onerror="this.style.visibility=\'hidden\'"><span>' + (has || !/^(B|K|D|M|S|P)/.test(it.id) ? 'Change' : 'Change') + '</span><input type="file" accept="image/*" data-photo="' + esc(it.id) + '" hidden></label>' +
          '<div class="mnm"><input class="mname" data-ed="names" data-id="' + esc(it.id) + '" maxlength="48" value="' + nm + '" aria-label="Dish name">' +
            '<input class="mvi" data-ed="vis" data-id="' + esc(it.id) + '" maxlength="48" value="' + esc(it.vi || '') + '" placeholder="Vietnamese name" aria-label="Vietnamese name">' +
            '<input class="mdesc" data-desc="' + esc(it.id) + '" maxlength="140" value="' + esc(it.desc || '') + '" placeholder="Add a short description" aria-label="' + nm + ' description">' +
            (gone && !off ? '<em class="mwhy">Out of ' + esc(((P.STOCK.filter(function (k) { return k.key === it.stock; })[0]) || {}).name || 'stock').toLowerCase() + '</em>' : '') + '</div>' +
          '<div class="mpr' + (mine ? ' changed' : '') + '"><label><span>$</span><input inputmode="decimal" data-price="' + it.id + '" value="' + it.price.toFixed(2) + '" aria-label="' + nm + ' price"></label>' +
            (mine ? '<button type="button" class="mwas" data-mreset="' + it.id + '" title="Back to ' + money(P.BASE[it.id]) + '">was ' + money(P.BASE[it.id]) + '</button>' : '') +
            '<select class="msec" data-ed="cats" data-id="' + esc(it.id) + '" aria-label="Section">' + P.MENU.map(function (c2) { return '<option value="' + c2.cat + '"' + (c2.cat === it.cat ? ' selected' : '') + '>' + esc(c2.name) + '</option>'; }).join('') + '</select></div>' +
          '<div class="mside"><label class="mav"><input type="checkbox" data-avail="' + it.id + '"' + (off ? '' : ' checked') + ' aria-label="' + nm + ' available"><span class="sw"></span><span class="on">Available</span><span class="off">Sold out</span></label>' +
            '<button type="button" class="mdel" data-mdel="' + esc(it.id) + '">Remove</button></div>' +
        '</div>';
      }).join('') + '</div></section>';
    }).join('') || '<p class="none">No dish matches that.</p>';
  }
  function stamp(s, what) { s.lastChange = what + ', ' + clock(Date.now()); }

  /* ---------- stock ---------- */
  function renderStock(s) {
    var low = 0, out = 0;
    var X = window.PBMSTOCK, worth = 0;
    $('#stock').innerHTML = '<div class="sk-h"><span>Item</span><span>Uses a day</span><span>Lasts</span><span>On hand</span><span>Status</span></div>' + P.STOCK.map(function (k) {
      var n = s.stock[k.key] || 0, st = n <= 0 ? 'out' : n < k.par ? 'low' : 'ok', f = X ? X.facts(k, n) : null;
      if (st === 'low') low++; if (st === 'out') out++; if (f) worth += f.value;
      var uses = P.ITEMS.filter(function (it) { return it.stock === k.key; }).length;
      return '<div class="st sk ' + st + '"><div class="sk-n"><b>' + esc(k.name) + '</b><small>' + (f && f.sup ? esc(f.sup) + ', next ' + esc(f.next.replace(/^Tomorrow/, 'tomorrow').replace(/^Prep/, 'prep')) : 'Par ' + k.par + ' ' + k.unit) + '</small>' +
          '<div class="meter"><i style="width:' + Math.min(100, n / Math.max(k.start, k.par * 1.4) * 100) + '%"></i><em style="left:' + Math.min(100, k.par / Math.max(k.start, k.par * 1.4) * 100) + '%" title="Par ' + k.par + '"></em></div><small class="sk-u">Par ' + k.par + ' ' + k.unit + ', used by ' + uses + (uses === 1 ? ' dish' : ' dishes') + '</small></div>' +
        '<span class="sk-c">' + (f ? f.use + ' ' + k.unit : '') + '</span>' +
        '<span class="sk-c' + (f && f.short ? ' warn' : '') + '">' + (f ? f.lasts : '') + '</span>' +
        '<span class="num"><button type="button" data-s="' + k.key + '" data-d="-1" aria-label="One less">−</button><input inputmode="numeric" value="' + n + '" data-set="' + k.key + '" aria-label="' + esc(k.name) + ' on hand"><button type="button" data-s="' + k.key + '" data-d="1" aria-label="One more">+</button></span>' +
        '<span class="chip ' + (st === 'out' ? 'r">Out, off the website' : st === 'low' ? 'a">Below par' : 'g">Good') + '</span></div>';
    }).join('');
    $('#sStats').innerHTML = stat('Items tracked', P.STOCK.length) + stat('Below par', low, low ? 'hot' : '') + stat('Out', out) + stat('Stock on hand', money(worth)) + stat('Next delivery', X ? X.facts(P.STOCK[0], 1).next.replace(':00 ', ' ').replace(', ', ' ') : 'None');
    return low + out;
  }

  /* ---------- hours ---------- */
  function renderHours() {
    var n = P.nowParts(), names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    $('#hoursList').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (d) {
      var h = P.HOURS[d]; return '<div' + (d === n.day ? ' class="today"' : '') + '><span>' + names[d] + (d === n.day ? ', today' : '') + '</span><b>' + P.fmt(h[0] * 60) + ' to ' + P.fmt(h[1] * 60) + '</b></div>';
    }).join('');
    var h = P.HOURS[n.day], open = n.min >= h[0] * 60 && n.min < h[1] * 60;
    $('#openNow').textContent = open ? 'Open now, until ' + P.fmt(h[1] * 60) + ' Lincoln time.' : 'Closed now. Opens ' + P.fmt(P.HOURS[n.min >= h[1] * 60 ? (n.day + 1) % 7 : n.day][0] * 60) + ' Lincoln time.';
  }

  /* ---------- customers ---------- */
  function renderCustomers(s) {
    var by = {};
    s.orders.filter(function (o) { return o.status !== 'canceled' && !o.test; }).forEach(function (o) {
      var k = digits(o.phone) || o.name.toLowerCase();
      var c = by[k] || (by[k] = { name: o.name, phone: o.phone, n: 0, spent: 0, last: 0, sample: o.sample });
      c.n++; c.spent += o.total; if (o.at > c.last) { c.last = o.at; c.name = o.name; }
    });
    var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.last - a.last; });
    var spent = list.reduce(function (t, c) { return t + c.spent; }, 0);
    $('#cStats').innerHTML = stat('Customers', list.length) + stat('Came back', list.filter(function (c) { return c.n > 1; }).length) + stat('Avg. spend', list.length ? money(spent / list.length) : '$0');
    $('#custList').innerHTML = list.length ? list.map(function (c) {
      var tel = digits(c.phone);
      return '<div class="row"><div><div class="t">' + esc(c.name) + (c.sample ? ' <span class="chip s">Sample</span>' : '') + '</div><div class="s">' + (c.phone ? esc(c.phone) + ', ' : '') + c.n + (c.n === 1 ? ' order' : ' orders') + ', ' + money(c.spent) + ', last ' + ago(c.last) + '</div></div>' +
        '<div class="acts">' + (tel ? '<a class="mini" href="tel:' + tel + '">' + ICON.call + 'Call</a><a class="mini" href="sms:' + tel + '">' + ICON.text + 'Text</a>' : '') + '</div></div>';
    }).join('') : '<p class="none">Customers show here after their first online order.</p>';
  }

  /* ---------- reports ---------- */
  function renderReports(s) {
    var ok = s.orders.filter(function (o) { return o.status !== 'canceled'; });
    var today = ok.filter(function (o) { return isToday(o.at); });
    var sales = today.reduce(function (t, o) { return t + o.total; }, 0);
    var trays = s.trays.filter(function (t) { return t.status === 'confirmed'; }).reduce(function (t, x) { return t + x.est; }, 0);
    $('#rStats').innerHTML = stat('Sales today', whole(sales)) + stat('Orders today', today.length) + stat('Avg. ticket', today.length ? money(sales / today.length) : '$0') + stat('Confirmed trays', whole(trays));
    var q = {};
    ok.forEach(function (o) { o.items.forEach(function (l) { q[l.name] = (q[l.name] || 0) + l.qty; }); });
    var top = Object.keys(q).sort(function (a, b) { return q[b] - q[a]; }).slice(0, 6), max = top.length ? q[top[0]] : 1;
    $('#bestList').innerHTML = top.length ? top.map(function (n, i) { return '<div class="best"><i>' + (i + 1) + '</i><span>' + esc(n) + '</span><b>' + q[n] + ' sold</b><div class="meter"><b style="width:' + q[n] / max * 100 + '%"></b></div></div>'; }).join('') : '<p class="none">Best sellers show after the first orders.</p>';
    var dl = (s.deliveries || []).filter(function (d) { return d.status !== 'canceled'; }).length;
    $('#mixList').innerHTML = '<div><span>Pickup orders on your site</span><b>' + ok.length + '</b></div><div><span>Sent out with Uber</span><b>' + dl + '</b></div><div><span>Office tray requests</span><b>' + s.trays.length + '</b></div><div><span>Includes sample orders</span><b>' + (ok.some(function (o) { return o.sample; }) ? 'Yes, marked as samples' : 'No') + '</b></div>';
  }
  function csv() {
    var s = P.load(), rows = [['Order', 'Placed', 'Name', 'Phone', 'Pickup', 'Items', 'Total', 'Status']];
    s.orders.forEach(function (o) { rows.push(['#' + o.no, new Date(o.at).toLocaleString('en-US'), o.name, o.phone, o.slot, o.items.map(function (l) { return l.qty + ' ' + l.name; }).join('; '), o.total.toFixed(2), o.status]); });
    var text = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = 'paris-banh-mi-orders.csv'; a.click();
  }

  /* ---------- head office ---------- */
  var HQ_STORES = ['Lincoln, NE', 'Philadelphia, PA', 'New Jersey', 'Avondale', 'Altamonte Springs, FL'];
  function red(w) { return '<span class="redact" style="width:' + w + 'ch" aria-label="Locked"></span>'; }
  function renderHQ(s) {
    $('#hqStores').innerHTML = HQ_STORES.map(function (n, i) { return '<button type="button" data-hq="' + i + '" aria-pressed="' + (i === 0) + '"' + (i ? ' class="locked"' : '') + '>' + esc(n) + (i ? '' : '<span>live</span>') + '</button>'; }).join('');
    var sales = s.orders.filter(function (o) { return isToday(o.at) && o.status !== 'canceled'; }).reduce(function (t, o) { return t + o.total; }, 0);
    var box = function (h, lines) { return '<div class="card hq-box"><h3>' + h + '</h3>' + lines.map(function (l) { return '<div class="hq-line"><span>' + l[0] + '</span><span class="hq-val">' + l[1] + '</span></div>'; }).join('') + '</div>'; };
    $('#hq').innerHTML = box('Sales', [['Today', money(sales)], ['This week', red(8)], ['Compared with last week', red(5)], ['Best seller', red(12)]]) +
      box('Stock', P.STOCK.map(function (k) { var n = s.stock[k.key] || 0; return [esc(k.name), n + ' ' + k.unit + (n < k.par ? ', low' : '')]; })) +
      box('Petty cash', [['Opening float', red(7)], ['Paid out, with receipt photos', red(6)], ['Counted at close', red(7)], ['Over or short', red(5)]]) +
      box('Daily checks, sent by the store', [['Opening stock count', red(8)], ['Delivery received and checked', red(8)], ['Fridge temperature log', red(8)], ['Cash counted and signed off', red(8)]]);
  }

  /* ---------- fees ---------- */
  function fees() {
    var o = Math.max(0, +$('#fOrders').value || 0), a = Math.max(0, +$('#fAvg').value || 0), r = +$('#fRate').value, sh = +$('#fShare').value / 100;
    $('#fShareOut').textContent = Math.round(sh * 100) + '%';
    $('#fYear').textContent = whole(o * 52 * a * r);
    $('#fKeep').textContent = whole(o * sh * 52 * a * Math.max(0, r - 0.03));
  }
  ['#fOrders', '#fAvg', '#fRate', '#fShare'].forEach(function (id) { $(id).addEventListener('input', fees); });

  /* ---------- render everything ---------- */
  function render() {
    var s = P.load();
    greet();
    renderOrders(s); renderWeek(s); renderTrays(s); renderMenu(s); var lowN = renderStock(s);
    renderHours(); renderCustomers(s); renderReports(s); renderHQ(s);
    if (window.PBMMORE) window.PBMMORE.render(s, tab);
    if (window.PBMENG) window.PBMENG.render(s, tab);
    $('#nOrders').textContent = s.orders.filter(function (o) { return o.status === 'new'; }).length || '';
    $('#nTrays').textContent = s.trays.filter(function (t) { return t.status === 'new'; }).length || '';
    $('#nStock').textContent = lowN || '';
    $('#nDelivery').textContent = window.PBMDL ? window.PBMDL.badge(s) || '' : '';
    document.title = (s.orders.some(function (o) { return o.status === 'new'; }) ? '(' + $('#nOrders').textContent + ') ' : '') + 'Owner panel | Paris Bánh Mì Lincoln';
  }

  /* ---------- actions ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    var s, i;
    if (t.id === 'testOrder') { testOrder(); return; }
    if (t.hasAttribute('data-oview')) {
      oView = t.getAttribute('data-oview');
      document.querySelectorAll('[data-oview]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      $('#weekView').hidden = oView !== 'week'; $('#dayView').hidden = oView === 'week'; $('#wkNav').hidden = oView !== 'week'; return;
    }
    if (t.hasAttribute('data-wk')) { wkOff = Math.min(0, wkOff + +t.getAttribute('data-wk')); wkPick = null; renderWeek(P.load()); return; }
    if (t.hasAttribute('data-wday')) { wkPick = t.getAttribute('data-wday'); renderWeek(P.load()); return; }
    if (t.id === 'addTray') { addTrayForm(); return; }
    if (t.id === 'csv') { csv(); return; }
    if (t.id === 'pauseBtn') { s = P.load(); s.paused = !s.paused; P.save(s); toast(s.paused ? 'Online orders paused' : 'Taking orders again'); return; }
    if (t.id === 'soundBtn') { soundOn = !soundOn; try { localStorage.setItem('pbm.sound', soundOn ? 'on' : 'off'); } catch (x) {} if (soundOn) chime(); render(); return; }
    if (t.hasAttribute('data-ready')) { s = P.load(); s.readyMin = Math.min(60, Math.max(5, (s.readyMin || 15) + +t.getAttribute('data-ready'))); P.save(s); return; }
    if (t.hasAttribute('data-adv')) {
      var no = +t.getAttribute('data-adv'), cur = P.load().orders.filter(function (o) { return o.no === no; })[0];
      if (cur) moveOrder(no, { 'new': 'making', making: 'ready', ready: 'done' }[cur.status]);
      return;
    }
    if (t.hasAttribute('data-cancel-order')) {
      var cn = +t.getAttribute('data-cancel-order');
      if (armedCancel !== cn) { armedCancel = cn; render(); setTimeout(function () { if (armedCancel === cn) { armedCancel = null; render(); } }, 3500); return; }
      armedCancel = null; s = P.load();
      s.orders.forEach(function (o) {
        if (o.no !== cn || o.status === 'canceled') return;
        o.status = 'canceled';
        o.items.forEach(function (l) { var it = P.item(l.id); if (it) s.stock[it.stock] = (s.stock[it.stock] || 0) + l.qty; });
      });
      P.save(s); toast('Order #' + cn + ' cancelled, stock put back'); return;
    }
    if (t.hasAttribute('data-print')) { s = P.load(); var po = s.orders.filter(function (o) { return o.no === +t.getAttribute('data-print'); })[0]; if (po) printTicket(po); return; }
    if (t.hasAttribute('data-tray-ok') || t.hasAttribute('data-tray-no')) {
      s = P.load(); i = +(t.getAttribute('data-tray-ok') || t.getAttribute('data-tray-no'));
      if (s.trays[i]) { s.trays[i].status = t.hasAttribute('data-tray-ok') ? 'confirmed' : 'declined'; P.save(s); toast(t.hasAttribute('data-tray-ok') ? 'Tray order confirmed' : 'Request declined'); }
      return;
    }
    if (t.hasAttribute('data-traydl')) { if (window.PBMDL_fromTray) window.PBMDL_fromTray(+t.getAttribute('data-traydl')); return; }
    if (t.hasAttribute('data-mdel')) { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Sure?'; setTimeout(function () { t.dataset.sure = ''; t.textContent = 'Remove'; }, 3000); return; } var ds = P.load(), did2 = t.getAttribute('data-mdel'), it2 = P.item(did2); if (it2 && it2.custom) ds.custom = (ds.custom || []).filter(function (c) { return c.id !== did2; }); else { ds.hidden = ds.hidden || []; if (ds.hidden.indexOf(did2) < 0) ds.hidden.push(did2); } stamp(ds, (it2 ? it2.name : 'Dish') + ' removed'); P.save(ds); toast('Removed from the menu'); return; }
    if (t.hasAttribute('data-mreset')) { var ms = P.load(), mid = t.getAttribute('data-mreset'); if (ms.prices) delete ms.prices[mid]; stamp(ms, P.item(mid).name + ' back to ' + money(P.BASE[mid])); P.save(ms); toast('Price reset'); return; }
    if (t.hasAttribute('data-mcat')) { mCat = t.getAttribute('data-mcat'); renderMenu(P.load()); return; }
    if (t.hasAttribute('data-pv')) {
      document.querySelectorAll('[data-pv]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === t)); });
      $('#pvFrame').classList.toggle('desk', t.getAttribute('data-pv') === 'desk'); return;
    }
    if (t.hasAttribute('data-s')) { s = P.load(); var k = t.getAttribute('data-s'); s.stock[k] = Math.max(0, (s.stock[k] || 0) + +t.getAttribute('data-d')); P.save(s); return; }
    if (t.hasAttribute('data-hq')) { var h = +t.getAttribute('data-hq'); $('#hqNote').textContent = h ? HQ_STORES[h] + ' is locked in this preview. Every store goes live with the multi-store plan.' : ''; return; }
    if (t.id === 'resetBtn') { $('#resetAsk').hidden = false; t.hidden = true; return; }
    if (t.id === 'resetNo') { $('#resetAsk').hidden = true; $('#resetBtn').hidden = false; return; }
    if (t.id === 'resetYes') {
      var keep = (P.load().deliveries || []).filter(function (d) { return d.mode === 'live' && ENDED.indexOf(d.status) < 0; });
      P.reset(); s = P.load(); s.deliveries = keep; P.save(s); seen = null; seed();
      $('#resetAsk').hidden = true; $('#resetBtn').hidden = false; toast('Demo data reset'); return;
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, s;
    if (t.hasAttribute('data-set')) { s = P.load(); s.stock[t.getAttribute('data-set')] = Math.max(0, parseInt(t.value, 10) || 0); P.save(s); }
    if (t.hasAttribute('data-avail')) {
      s = P.load(); var aid = t.getAttribute('data-avail'), ai = s.soldout.indexOf(aid);
      if (!t.checked && ai < 0) s.soldout.push(aid);
      if (t.checked && ai > -1) s.soldout.splice(ai, 1);
      stamp(s, P.item(aid).name + (t.checked ? ' back on' : ' sold out')); t.blur(); P.save(s); toast(t.checked ? P.item(aid).name + ' is back on the website' : P.item(aid).name + ' shows as sold out');
    }
    if (t.hasAttribute('data-sold')) {
      s = P.load(); var id = t.getAttribute('data-sold'), i = s.soldout.indexOf(id);
      if (t.checked && i < 0) s.soldout.push(id);
      if (!t.checked && i > -1) s.soldout.splice(i, 1);
      stamp(s, P.item(id).name + (t.checked ? ' sold out' : ' back on')); t.blur(); P.save(s);
    }
    if (t.hasAttribute('data-ed')) {
      s = P.load(); var map = t.getAttribute('data-ed'), eid = t.getAttribute('data-id'), ev = t.value.trim(); s[map] = s[map] || {};
      var base = { names: P.BASEN, vis: P.BASEV, cats: P.BASEC }[map][eid];
      if (map === 'names' && !ev) { t.value = P.item(eid).name; return; }
      if (ev === base) delete s[map][eid]; else s[map][eid] = ev;
      stamp(s, (map === 'names' ? ev : P.item(eid).name) + ' updated'); t.blur(); P.save(s); toast('Updated on the website'); return;
    }
    if (t.hasAttribute('data-photo')) {
      var file = t.files && t.files[0], pid2 = t.getAttribute('data-photo'); if (!file) return;
      var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () {
        var k = Math.min(1, 640 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        var ps = P.load(); ps.photos = ps.photos || {}; ps.photos[pid2] = cv.toDataURL('image/jpeg', 0.82); stamp(ps, 'Photo changed'); P.save(ps); toast('Photo updated on the website'); }; im.src = fr.result; };
      fr.readAsDataURL(file); return;
    }
    if (t.hasAttribute('data-desc')) {
      s = P.load(); var did = t.getAttribute('data-desc'), dv = t.value.trim(); s.descs = s.descs || {};
      if (dv === P.BASED[did]) delete s.descs[did]; else s.descs[did] = dv;
      stamp(s, P.item(did).name + ' description'); t.blur(); P.save(s); toast('Description updated on the website'); return;
    }
    if (t.hasAttribute('data-price')) {
      s = P.load(); var pid = t.getAttribute('data-price'), v = Math.round(parseFloat(t.value) * 100) / 100;
      if (!(v > 0 && v < 1000)) { t.value = P.item(pid).price.toFixed(2); return; }
      s.prices = s.prices || {};
      if (v === P.BASE[pid]) delete s.prices[pid]; else s.prices[pid] = v;
      stamp(s, P.item(pid).name + ' now ' + money(v)); t.blur(); P.save(s); toast('Price updated on the website');
    }
  });
  $('#mRestore').addEventListener('click', function () { var s = P.load(); s.hidden = []; P.save(s); toast('Dishes are back on the menu'); });
  $('#mAdd').addEventListener('click', function () { var f = $('#mNew'); $('#mdCat').innerHTML = P.MENU.map(function (c) { return '<option value="' + c.cat + '">' + esc(c.name) + '</option>'; }).join(''); f.hidden = !f.hidden; if (!f.hidden) $('#mdName').focus(); });
  $('#nCancel').addEventListener('click', function () { $('#mNew').hidden = true; });
  $('#mNew').addEventListener('submit', function (e) {
    e.preventDefault(); var pr = Math.round(parseFloat($('#mdPrice').value) * 100) / 100, nm = $('#mdName').value.trim();
    if (!nm || !(pr > 0 && pr < 1000)) { toast('Add a name and a price'); return; }
    var s = P.load(); s.custom = s.custom || []; var id = 'X' + Date.now().toString(36).toUpperCase();
    s.custom.push({ id: id, cat: $('#mdCat').value, name: nm, vi: $('#mdVi').value.trim(), desc: $('#mdDesc').value.trim(), price: pr });
    stamp(s, nm + ' added'); this.reset(); this.hidden = true; P.save(s); toast(nm + ' is on the website');
  });
  $('#mFind').addEventListener('input', function () { renderMenu(P.load()); });

  window.addEventListener('pbm:change', render);
  setInterval(render, 30000);
  seed();
  fees();
  setTab((location.hash || '').slice(1), true);
})();
