(function () {
  var P = window.PBM, $ = function (s) { return document.querySelector(s); };
  var seen = {};
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; }

  // two clearly marked sample tickets, the first time the screen opens
  (function seed() {
    var s = P.load();
    if (s.seeded) return;
    s.seeded = true;
    s.orders.push(
      { no: 140, sample: true, name: 'Sample ticket', phone: '', slot: 'Today 12:15 PM', items: [{ id: 'B2', name: 'Grilled Pork', qty: 2, price: 13.90 }, { id: 'M4', name: 'Taro', qty: 1, price: 8.04 }], total: 35.84, status: 'making', at: Date.now() - 9 * 60000 },
      { no: 139, sample: true, name: 'Sample ticket', phone: '', slot: 'Today 11:45 AM', items: [{ id: 'P-T', name: 'Eye Round Steak', qty: 1, price: 19.08 }], total: 19.08, status: 'ready', at: Date.now() - 24 * 60000 }
    );
    P.save(s);
    Object.keys(seen).length || s.orders.forEach(function (o) { seen[o.no] = 1; });
  })();

  /* tabs */
  document.querySelectorAll('.tabs [data-tab]').forEach(function (b) {
    b.addEventListener('click', function () {
      document.querySelectorAll('.tabs [data-tab]').forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      document.querySelectorAll('.panel').forEach(function (p) { p.hidden = p.id !== 'p-' + b.getAttribute('data-tab'); });
    });
  });

  var NEXT = { 'new': ['making', 'Start making'], making: ['ready', 'Ready, text customer'], ready: ['done', 'Picked up'] };
  var LABEL = { 'new': 'New', making: 'Making', ready: 'Ready', done: 'Picked up' };

  function renderTickets(s) {
    var open = s.orders.filter(function (o) { return o.status !== 'done'; });
    var done = s.orders.filter(function (o) { return o.status === 'done'; });
    $('#tickets').innerHTML = open.length ? open.map(function (o) {
      var fresh = !seen[o.no]; seen[o.no] = 1;
      return '<article class="tk' + (fresh ? ' fresh' : '') + '">' +
        '<span class="tk-no">#' + o.no + '</span>' +
        '<div><div class="tk-who">' + esc(o.name) + '</div>' +
        '<div class="tk-meta">PICKUP ' + esc(o.slot).toUpperCase() + '  ·  ' + P.money(o.total) + '  ·  ' + ago(o.at) + (o.phone ? '  ·  ' + esc(o.phone) : '') + '</div>' +
        '<div class="tk-items">' + o.items.map(function (l) { return l.qty + ' × ' + esc(l.name); }).join(', ') + '</div></div>' +
        '<div class="tk-act"><span class="state ' + o.status + '">' + LABEL[o.status] + '</span><button class="pill" type="button" data-deliver="' + o.no + '">Deliver</button><button class="pill" type="button" data-adv="' + o.no + '">' + NEXT[o.status][1] + '</button></div></article>';
    }).join('') : '<p class="none">No open tickets. Place an order on the <a href="index.html" target="_blank" rel="noopener">website</a> and watch it land here.</p>';
    $('#doneList').innerHTML = done.length ? done.map(function (o) { return '<div class="tk"><span class="tk-no">#' + o.no + '</span><div><div class="tk-who">' + esc(o.name) + '</div><div class="tk-meta">' + P.money(o.total) + '</div></div></div>'; }).join('') : '<p class="none">Nothing picked up yet.</p>';
  }

  function renderStock(s) {
    $('#stock').innerHTML = P.STOCK.map(function (k) {
      var n = s.stock[k.key] || 0, st = n <= 0 ? 'out' : n < k.par ? 'low' : 'ok';
      return '<div class="st"><span class="st-name">' + esc(k.name) + '</span><span class="st-par">KEEP ' + k.par + ' ' + k.unit.toUpperCase() + '</span>' +
        '<span class="st-num"><button type="button" data-s="' + k.key + '" data-d="-1" aria-label="One less">−</button><input inputmode="numeric" value="' + n + '" data-set="' + k.key + '" aria-label="' + esc(k.name) + ' on hand"><button type="button" data-s="' + k.key + '" data-d="1" aria-label="One more">+</button></span>' +
        '<span class="st-flag ' + st + '">' + (st === 'out' ? 'Out, off the site' : st === 'low' ? 'Running low' : 'Good') + '</span></div>';
    }).join('');
    $('#switches').innerHTML = P.ITEMS.map(function (it) {
      var on = s.soldout.indexOf(it.id) < 0;
      return '<label class="sw"><span><span class="mono">' + (/^(B|K|D|M|S)\d/.test(it.id) ? it.id : '') + '</span>' + esc(it.name) + '</span><input type="checkbox" data-sw="' + it.id + '" ' + (on ? 'checked' : '') + ' aria-label="' + esc(it.name) + ' available today"></label>';
    }).join('');
  }

  function renderTrays(s) {
    $('#trays').innerHTML = s.trays.length ? s.trays.map(function (t, i) {
      return '<div class="tr"><div><div class="tr-big">' + t.trays + (t.trays === 1 ? ' tray' : ' trays') + ', ' + t.heads + ' people</div>' +
        '<div class="tk-meta">' + esc(t.date) + ' AT ' + esc(t.time) + '  ·  FROM ' + P.money(t.est) + '  ·  ' + esc(t.name) + (t.co ? ', ' + esc(t.co) : '') + '  ·  ' + esc(t.phone) + '</div></div>' +
        '<div class="tk-act"><span class="state ' + (t.status === 'new' ? 'new' : '') + '">' + (t.status === 'new' ? 'To confirm' : 'Confirmed') + '</span>' +
        (t.status === 'new' ? '<a class="pill" href="tel:' + esc(t.phone.replace(/[^\d+]/g, '')) + '">Call</a><button class="pill" type="button" data-tray="' + i + '">Mark confirmed</button>' : '') + '</div></div>';
    }).join('') : '<p class="none">No tray requests yet. Try the office tray form on the <a href="index.html#trays" target="_blank" rel="noopener">website</a>.</p>';
  }

  // Head office view: Lincoln shows its own live numbers, everything else stays redacted.
  // Store names are the Paris Banh Mi locations Kevin found on Instagram. No data from them is shown.
  var HQ_STORES = ['Lincoln, NE', 'Philadelphia, PA', 'New Jersey', 'Avondale', 'Altamonte Springs, FL'];
  var hqPick = 0;
  function red(w) { return '<span class="redact" style="width:' + w + 'ch" aria-label="Locked"></span>'; }
  function renderHQ(s, stats) {
    $('#hqStores').innerHTML = HQ_STORES.map(function (n, i) {
      return '<button type="button" class="pill' + (i ? ' locked' : '') + '" data-hq="' + i + '" aria-pressed="' + (i === hqPick) + '">' + esc(n) + (i ? '' : '<span class="hq-live">Live</span>') + '</button>';
    }).join('') + '<p class="hq-note" id="hqNote" role="status"></p>';
    var live = hqPick === 0;
    function v(val, w) { return live && val !== null ? esc(val) : red(w); }
    var weekSales = s.orders.reduce(function (t, o) { return t + (o.sample ? 0 : o.total); }, 0);
    $('#hq').innerHTML =
      '<div class="hq-box"><h3>Sales</h3>' +
        '<div class="hq-line"><span>Today</span><span class="hq-val">' + v(P.money(stats.sales), 7) + '</span></div>' +
        '<div class="hq-line"><span>This week</span><span class="hq-val">' + v(P.money(weekSales), 9) + '</span></div>' +
        '<div class="hq-line"><span>Compared with last week</span><span class="hq-val">' + red(5) + '</span></div>' +
        '<div class="hq-line"><span>Best seller</span><span class="hq-val">' + red(12) + '</span></div></div>' +
      '<div class="hq-box"><h3>Stock</h3>' + P.STOCK.map(function (k) {
          var n = s.stock[k.key] || 0;
          return '<div class="hq-line"><span>' + esc(k.name) + '</span><span class="hq-val">' + v(n + ' ' + k.unit + (n < k.par ? ', low' : ''), 8) + '</span></div>';
        }).join('') + '</div>' +
      '<div class="hq-box"><h3>Petty cash</h3>' +
        '<div class="hq-line"><span>Opening float</span><span class="hq-val">' + red(7) + '</span></div>' +
        '<div class="hq-line"><span>Paid out, with receipt photos</span><span class="hq-val">' + red(6) + '</span></div>' +
        '<div class="hq-line"><span>Counted at close</span><span class="hq-val">' + red(7) + '</span></div>' +
        '<div class="hq-line"><span>Over or short</span><span class="hq-val">' + red(5) + '</span></div></div>' +
      '<div class="hq-box"><h3>Daily checks, sent by the store</h3>' +
        '<div class="hq-line"><span>Opening stock count</span><span class="hq-val">' + red(8) + '</span></div>' +
        '<div class="hq-line"><span>Delivery received and checked</span><span class="hq-val">' + red(8) + '</span></div>' +
        '<div class="hq-line"><span>Fridge temperature log</span><span class="hq-val">' + red(8) + '</span></div>' +
        '<div class="hq-line"><span>Cash counted and signed off</span><span class="hq-val">' + red(8) + '</span></div></div>';
  }

  function render() {
    var s = P.load();
    var open = s.orders.filter(function (o) { return o.status !== 'done'; }).length;
    var sales = s.orders.reduce(function (t, o) { return t + (o.sample ? 0 : o.total); }, 0);
    var low = P.STOCK.filter(function (k) { return (s.stock[k.key] || 0) < k.par; }).length;
    var dd = document.querySelectorAll('#stats dd');
    dd[0].textContent = open; dd[1].textContent = P.money(sales); dd[2].textContent = low;
    dd.forEach(function (d) { d.classList.remove('sk-num'); });
    renderTickets(s); renderStock(s); renderTrays(s); renderHQ(s, { open: open, sales: sales, low: low });
  }

  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-adv]'))) {
      var s = P.load(), no = +t.getAttribute('data-adv');
      s.orders.forEach(function (o) { if (o.no === no) o.status = NEXT[o.status][0]; });
      P.save(s); return;
    }
    if ((t = e.target.closest('[data-s]'))) {
      var s2 = P.load(), k = t.getAttribute('data-s');
      s2.stock[k] = Math.max(0, (s2.stock[k] || 0) + parseInt(t.getAttribute('data-d'), 10));
      P.save(s2); return;
    }
    if ((t = e.target.closest('[data-hq]'))) {
      var i = +t.getAttribute('data-hq');
      if (i === 0) { hqPick = 0; render(); }
      else { $('#hqNote').textContent = HQ_STORES[i] + ' is locked in this preview. Every store becomes live with the multi-store plan.'; }
      return;
    }
    if ((t = e.target.closest('[data-tray]'))) {
      var s3 = P.load(); s3.trays[+t.getAttribute('data-tray')].status = 'confirmed'; P.save(s3);
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-set')) { var s = P.load(); s.stock[t.getAttribute('data-set')] = Math.max(0, parseInt(t.value, 10) || 0); P.save(s); }
    if (t.hasAttribute('data-sw')) {
      var s2 = P.load(), id = t.getAttribute('data-sw'), i = s2.soldout.indexOf(id);
      if (t.checked && i > -1) s2.soldout.splice(i, 1);
      if (!t.checked && i < 0) s2.soldout.push(id);
      P.save(s2);
    }
  });

  /* app fee estimate */
  function fees() {
    var o = Math.max(0, +$('#fOrders').value || 0), a = Math.max(0, +$('#fAvg').value || 0), r = +$('#fRate').value, sh = +$('#fShare').value / 100;
    var year = o * 52 * a * r, keep = o * sh * 52 * a * Math.max(0, r - 0.03);
    $('#fShareOut').textContent = Math.round(sh * 100) + '%';
    $('#fYear').textContent = '$' + Math.round(year).toLocaleString('en-US');
    $('#fKeep').textContent = '$' + Math.round(keep).toLocaleString('en-US');
  }
  ['#fOrders', '#fAvg', '#fRate', '#fShare'].forEach(function (id) { $(id).addEventListener('input', fees); });
  fees();

  // A real driver still on the road stays on screen even after a reset.
  $('#reset').addEventListener('click', function () {
    var keep = (P.load().deliveries || []).filter(function (d) { return d.mode === 'live' && ['delivered', 'canceled', 'returned'].indexOf(d.status) < 0; });
    P.reset(); var s = P.load(); s.deliveries = keep; s.seeded = true; seen = {}; P.save(s);
  });

  window.addEventListener('pbm:change', render);
  setInterval(render, 30000); // refresh the "min ago" labels
  setTimeout(render, 400);
})();
