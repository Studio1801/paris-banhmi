/* Stock: inventory views. "On hand" is live; the other views show sample figures
   so the owner can see where the inventory module goes. */
(function () {
  var P = window.PBM;
  function $(q) { return document.querySelector(q); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); }

  // per stock item: average use a day, unit cost, supplier, delivery days (0 = Sunday)
  var INFO = {
    baguette:   { use: 52, cost: 0.62, sup: 'prairie', lead: 'Daily, 6:00 AM' },
    broth:      { use: 21, cost: 1.10, sup: 'house',   lead: 'Made each morning' },
    vermicelli: { use: 11, cost: 0.38, sup: 'saigon',  lead: 'Tue and Fri' },
    corndog:    { use: 14, cost: 0.85, sup: 'heart',   lead: 'Mon and Thu' },
    pearls:     { use: 33, cost: 0.22, sup: 'saigon',  lead: 'Tue and Fri' },
    eggroll:    { use: 24, cost: 0.41, sup: 'saigon',  lead: 'Tue and Fri' }
  };
  var SUP = {
    prairie: { name: 'Prairie Hearth Bakery', who: 'Bread', days: [0, 1, 2, 3, 4, 5, 6], at: '6:00 AM', cut: '8:00 PM the night before', terms: 'Net 7' },
    saigon:  { name: 'Saigon Wholesale Foods', who: 'Dry goods, frozen, drinks', days: [2, 5], at: '10:00 AM', cut: '2:00 PM the day before', terms: 'Net 14' },
    heart:   { name: 'Heartland Foodservice', who: 'Frozen and paper goods', days: [1, 4], at: '9:00 AM', cut: '5:00 PM the day before', terms: 'Net 30' },
    house:   { name: 'Made in house', who: 'Prep list', days: [], at: '', cut: '', terms: '' }
  };
  // weekday demand, relative to an average day (Sun..Sat)
  var DOW = [0.86, 0.78, 0.84, 0.92, 1.04, 1.31, 1.25];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function today() { return P.nowParts ? P.nowParts().day : new Date().getDay(); }
  function nextDelivery(sup) {
    var s = SUP[sup]; if (!s || !s.days.length) return 'Prep in the morning';
    var d = today();
    for (var i = 1; i <= 7; i++) { var k = (d + i) % 7; if (s.days.indexOf(k) > -1) return (i === 1 ? 'Tomorrow' : DAYS[k].slice(0, 3)) + ', ' + s.at; }
    return '';
  }
  function seeded(i, j) { var x = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return x - Math.floor(x); }
  function spark(vals, hi) {
    var w = 84, h = 22, max = Math.max.apply(null, vals) || 1, n = vals.length;
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + vals.map(function (v, i) {
      var bh = Math.max(2, v / max * (h - 2)), bw = w / n - 2;
      return '<rect x="' + (i * w / n + 1).toFixed(1) + '" y="' + (h - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1.5"' + (i === hi ? ' class="hi"' : '') + '/>';
    }).join('') + '</svg>';
  }
  function soon(label) { return '<button class="mini pv-act" type="button" aria-disabled="true" title="Part of the full inventory module">' + label + '</button>'; }
  function foot(t) { return '<p class="pv-foot">' + t + '</p>'; }

  /* ---------- extra facts for the live On hand list ---------- */
  function rowFacts(k, n) {
    var i = INFO[k.key] || {}, use = i.use || 1, lasts = n / use;
    return { use: use, lasts: lasts <= 0 ? 'Out' : lasts < 1 ? Math.max(1, Math.round(lasts * 10)) + ' hr' : lasts.toFixed(1) + ' days', short: lasts < 1.2, next: nextDelivery(i.sup), sup: (SUP[i.sup] || {}).name || '', value: n * (i.cost || 0) };
  }

  /* ---------- prep forecast ---------- */
  function forecast(s) {
    var d = (today() + 1) % 7, f = DOW[d];
    var orders = Math.round(142 * f), base = Math.round(142 * DOW[d] * 0.93);
    var rows = P.STOCK.map(function (k, ix) {
      var i = INFO[k.key], need = Math.round(i.use * f * 1.08), have = s.stock[k.key] || 0, gap = Math.max(0, need - have + Math.round(k.par * 0.25));
      var hist = DOW.map(function (m, j) { return Math.round(i.use * m * (0.9 + seeded(ix, j) * 0.2)); });
      return '<tr><td><b>' + esc(k.name) + '</b><small>' + esc((SUP[i.sup] || {}).name) + '</small></td><td>' + spark(hist, d) + '</td><td class="n">' + need + ' ' + k.unit + '</td><td class="n">' + have + '</td><td class="n ' + (gap ? 'warn' : 'ok') + '">' + (gap ? (i.sup === 'house' ? 'Prep ' : 'Order ') + gap : 'Covered') + '</td><td class="n mute">±' + Math.max(2, Math.round(need * 0.07)) + '</td></tr>';
    }).join('');
    return '<div class="pv-head"><div><h3>' + DAYS[d] + ' forecast</h3><p>About <b>' + orders + ' orders</b>, ' + (orders >= base ? Math.round((orders / base - 1) * 100) + '% above' : Math.round((1 - orders / base) * 100) + '% below') + ' a usual ' + DAYS[d] + '. Built from the last 8 ' + DAYS[d] + 's, weather and local events.</p></div>' +
      '<div class="pv-kpis"><span><small>Confidence</small><b>88%</b></span><span><small>Peak hour</small><b>12 to 1 PM</b></span><span><small>Prep start</small><b>8:15 AM</b></span></div></div>' +
      '<table class="pv-t"><thead><tr><th>Item</th><th>Last 7 days</th><th class="n">Expected use</th><th class="n">On hand</th><th class="n">To do</th><th class="n">Range</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="pv-bar">' + soon('Print prep list') + soon('Add to supplier orders') + '</div>' +
      foot('Sample forecast. It sharpens as real orders come in through the website.');
  }

  /* ---------- suppliers ---------- */
  function suppliers(s) {
    return '<div class="sup-grid">' + ['prairie', 'saigon', 'heart'].map(function (id) {
      var sp = SUP[id], lines = P.STOCK.filter(function (k) { return INFO[k.key].sup === id; }).map(function (k) {
        var i = INFO[k.key], have = s.stock[k.key] || 0, q = Math.max(0, Math.round(i.use * 2.6 + k.par * 0.3 - have));
        if (id === 'prairie') q = Math.max(q, Math.round(i.use * 1.1));
        return { k: k, q: q, c: q * i.cost * (id === 'prairie' ? 1 : 12) };
      });
      if (id === 'heart') lines.push({ k: { name: 'To-go boxes, 9 in', unit: 'cases' }, q: 2, c: 58.4 }, { k: { name: 'Napkins', unit: 'cases' }, q: 1, c: 22.75 });
      var tot = lines.reduce(function (t, l) { return t + l.c; }, 0);
      return '<article class="sup"><header><div><b>' + sp.name + '</b><small>' + sp.who + ', ' + sp.terms + '</small></div><span class="sup-next"><small>Next delivery</small>' + nextDelivery(id) + '</span></header>' +
        '<table class="pv-t sm"><tbody>' + lines.map(function (l) { return '<tr><td>' + esc(l.k.name) + '</td><td class="n">' + l.q + ' ' + (id === 'prairie' ? 'pcs' : l.q === 1 ? 'case' : 'cases') + '</td><td class="n">' + money(l.c) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<footer><span>Order by ' + sp.cut + '</span><b>' + money(tot) + '</b></footer>' + soon('Review and send') + '</article>';
    }).join('') + '</div>' +
    '<div class="pv-sub"><h4>Price watch</h4><div class="pw">' +
      '<div><span>Baguettes</span><b>$0.62</b><em class="up">+4% since Oct</em></div>' +
      '<div><span>Beef, sliced</span><b>$7.85/lb</b><em class="up">+9% since Oct</em></div>' +
      '<div><span>Tapioca pearls</span><b>$2.64/case</b><em class="down">−3% since Oct</em></div>' +
      '<div><span>To-go boxes</span><b>$29.20/case</b><em>No change</em></div></div></div>' +
    foot('Draft orders are built from par levels and the forecast. Sample supplier prices.');
  }

  /* ---------- food cost ---------- */
  function foodCost() {
    var COST = { banhmi: 0.29, pho: 0.31, drinks: 0.19, snacks: 0.27 }, rows = P.ITEMS.slice(0, 12).map(function (it, ix) {
      var pct = (COST[it.cat] || 0.28) + (seeded(ix, 3) - 0.5) * 0.08, cost = it.price * pct;
      return { it: it, pct: pct, cost: cost };
    });
    var avg = rows.reduce(function (t, r) { return t + r.pct; }, 0) / rows.length;
    return '<div class="pv-head"><div><h3>Food cost by dish</h3><p>What each dish costs to make against its menu price. Target is 30%.</p></div>' +
      '<div class="pv-kpis"><span><small>Average</small><b>' + Math.round(avg * 100) + '%</b></span><span><small>Over target</small><b>' + rows.filter(function (r) { return r.pct > 0.3; }).length + ' dishes</b></span><span><small>This month</small><b class="warn">+1.4 pts</b></span></div></div>' +
      '<table class="pv-t"><thead><tr><th>Dish</th><th class="n">Price</th><th class="n">Cost to make</th><th class="n">Margin</th><th>Food cost</th></tr></thead><tbody>' + rows.map(function (r) {
        return '<tr><td><b>' + esc(r.it.name) + '</b><small>' + esc(r.it.vi || '') + '</small></td><td class="n">' + money(r.it.price) + '</td><td class="n">' + money(r.cost) + '</td><td class="n">' + money(r.it.price - r.cost) + '</td><td><span class="fc' + (r.pct > 0.3 ? ' over' : '') + '"><i style="width:' + Math.min(100, r.pct / 0.45 * 100).toFixed(0) + '%"></i><em style="left:' + (0.3 / 0.45 * 100).toFixed(1) + '%"></em></span><b class="fcn' + (r.pct > 0.3 ? ' warn' : '') + '">' + Math.round(r.pct * 100) + '%</b></td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="pv-bar">' + soon('Edit recipes') + soon('Export') + '</div>' +
      foot('Sample recipe costs. Real costs come from supplier invoices once they are connected.');
  }

  /* ---------- waste ---------- */
  function waste() {
    var R = [['Baguettes', '6 pcs', 'End of day, stale', 3.72], ['Phở broth', '2 bowls', 'Spilled at the line', 2.20], ['Lemongrass Grilled Beef', '1 sandwich', 'Remake, wrong order', 4.10], ['Tapioca pearls', '4 cups', 'Past 4 hour hold', 0.88], ['Egg rolls', '5 pcs', 'Overcooked', 2.05], ['Baguettes', '9 pcs', 'End of day, stale', 5.58], ['Milk tea', '2 cups', 'Remake, too sweet', 2.30]];
    var d = today(), tot = R.reduce(function (t, r) { return t + r[3]; }, 0);
    return '<div class="pv-head"><div><h3>Waste this week</h3><p>Logged by staff from the counter tablet. Most waste is day-old bread.</p></div>' +
      '<div class="pv-kpis"><span><small>This week</small><b>' + money(tot) + '</b></span><span><small>Of food sales</small><b>0.9%</b></span><span><small>Last week</small><b>' + money(tot * 1.18) + '</b></span></div></div>' +
      '<table class="pv-t"><thead><tr><th>Day</th><th>Item</th><th class="n">Amount</th><th>Reason</th><th class="n">Cost</th></tr></thead><tbody>' + R.map(function (r, i) {
        return '<tr><td class="mute">' + DAYS[(d - Math.floor(i / 1.4) + 7) % 7].slice(0, 3) + '</td><td><b>' + r[0] + '</b></td><td class="n">' + r[1] + '</td><td>' + r[2] + '</td><td class="n">' + money(r[3]) + '</td></tr>';
      }).join('') + '</tbody></table>' +
      '<div class="pv-tip"><b>Suggestion.</b> Bake 8 fewer baguettes after 6 PM on weekdays. That saves about $20 a week.</div>' +
      '<div class="pv-bar">' + soon('Log waste') + '</div>' +
      foot('Sample entries.');
  }

  var VIEWS = [['hand', 'On hand'], ['prep', 'Prep forecast'], ['sup', 'Suppliers'], ['cost', 'Food cost'], ['waste', 'Waste']], view = 'hand';
  function mount() {
    var panel = $('#p-stock'); if (!panel || $('#stockViews')) return;
    var bar = document.createElement('div'); bar.className = 'viewbar'; bar.id = 'stockViews';
    bar.innerHTML = '<span class="seg big-seg" aria-label="Stock view">' + VIEWS.map(function (v) { return '<button type="button" data-sview="' + v[0] + '" aria-pressed="' + (v[0] === view) + '">' + v[1] + '</button>'; }).join('') + '</span>';
    var box = document.createElement('div'); box.id = 'stockPv'; box.className = 'card pv'; box.hidden = true;
    var list = $('#stock'); panel.insertBefore(bar, list); panel.insertBefore(box, list);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-sview]'); if (!b) return;
      view = b.getAttribute('data-sview');
      bar.querySelectorAll('[data-sview]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      render();
    });
    window.addEventListener('pbm:change', function () { if (view !== 'hand') render(); });
  }
  function render() {
    var s = P.load(), box = $('#stockPv'), list = $('#stock'); if (!box) return;
    list.hidden = view !== 'hand'; box.hidden = view === 'hand';
    if (view === 'prep') box.innerHTML = forecast(s);
    if (view === 'sup') box.innerHTML = suppliers(s);
    if (view === 'cost') box.innerHTML = foodCost();
    if (view === 'waste') box.innerHTML = waste();
  }
  window.PBMSTOCK = { facts: rowFacts, mount: mount };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
