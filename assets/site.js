(function () {
  var P = window.PBM, $ = function (s) { return document.querySelector(s); };
  var cart = {}; // id -> qty
  var lastAdded = null;
  try { cart = JSON.parse(sessionStorage.getItem('pbm.cart') || '{}'); } catch (e) {}
  function keepCart() { try { sessionStorage.setItem('pbm.cart', JSON.stringify(cart)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* photos: drop the skeleton once each image arrives */
  document.querySelectorAll('.sk img').forEach(function (img) {
    var box = img.closest('.sk');
    function ok() { box.classList.add('ok'); }
    if (img.complete && img.naturalWidth) ok(); else { img.addEventListener('load', ok); img.addEventListener('error', function () { box.classList.add('bad'); }); }
  });

  /* menu board */
  function renderMenu() {
    var s = P.load(), cats = $('#cats'), box = $('#items');
    cats.innerHTML = P.MENU.map(function (c) {
      var n = P.ITEMS.filter(function (i) { return i.cat === c.cat; }).length;
      return '<a href="#c-' + c.cat + '">' + esc(c.name) + '<span>' + n + '</span></a>';
    }).join('');
    box.innerHTML = P.MENU.map(function (c) {
      var rows = P.ITEMS.filter(function (i) { return i.cat === c.cat; }).map(function (it) {
        var left = P.available(s, it), out = left <= 0;
        var codeIsReal = /^(B|K|D|M|S)\d/.test(it.id);
        return '<div class="row' + (out ? ' out' : '') + '" data-id="' + it.id + '">' +
          (codeIsReal ? '<span class="code" aria-hidden="true">' + it.id + '</span>' : '<span class="code" aria-hidden="true"></span>') +
          '<div><span class="nm">' + esc(it.name) + (out ? '<span class="flag">Sold out today</span>' : '') + '</span><span class="vi">' + esc(it.vi) + '</span>' + (it.desc ? '<span class="ds">' + esc(it.desc) + '</span>' : '') + '</div>' +
          '<span class="pr">' + P.money(it.price) + '</span>' +
          '<button class="pill add" type="button" data-add="' + it.id + '" ' + (out ? 'disabled aria-disabled="true"' : '') + ' aria-label="Add ' + esc(it.name) + ' to ticket">Add</button>' +
          '</div>';
      }).join('');
      return '<section class="cat-block" id="c-' + c.cat + '" aria-label="' + esc(c.name) + '">' +
        '<div class="cat-head"><div class="plaque" aria-hidden="true"><span class="plaque-small">Rue du</span><span class="plaque-name">' + esc(c.name) + '</span></div>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') + '</div>' + rows + '</section>';
    }).join('');
    spy();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]');
    if (a) { add(a.getAttribute('data-add'), 1); return; }
    var q = e.target.closest('[data-q]');
    if (q) { add(q.getAttribute('data-q'), parseInt(q.getAttribute('data-d'), 10)); }
  });

  function add(id, d) {
    var s = P.load(), it = P.item(id), have = cart[id] || 0, left = P.available(s, it);
    var same = 0; Object.keys(cart).forEach(function (k) { if (k !== id && P.item(k).stock === it.stock) same += cart[k]; });
    var next = Math.max(0, have + d);
    if (d > 0 && next + same > left) { flash('Only ' + Math.max(0, left - same) + ' left today for ' + it.name + '.'); return; }
    if (next === 0) delete cart[id]; else cart[id] = next;
    lastAdded = d > 0 && have === 0 ? id : null;
    keepCart(); renderTicket();
  }

  function flash(msg) { var el = $('#empty'); var keep = el.hidden; el.hidden = false; el.textContent = msg; setTimeout(function () { el.textContent = 'Nothing on the ticket yet. Tap Add on anything from the board.'; el.hidden = keep && Object.keys(cart).length > 0; }, 2400); }

  var how = 'pickup', dQuote = null, qTimer = null, qSeq = 0, tipC = 0;
  function dAddr() { return { street: $('#dStreet').value.trim(), unit: $('#dUnit').value.trim(), city: 'Lincoln', state: 'NE', zip: $('#dZip').value.trim(), phone: $('#cphone').value.trim() }; }
  function setFee(msg, bad) { var el = $('#dFee'); el.textContent = msg; el.classList.toggle('bad', !!bad); }
  function askQuote() {
    dQuote = null; renderTicket();
    var a = dAddr();
    if (!a.street || !/^\d{5}$/.test(a.zip)) { setFee('Add your street and ZIP to see the delivery fee.'); return; }
    var mine = ++qSeq; setFee('Checking the delivery fee');
    fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(a) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'No quote'); return j; }); })
      .then(function (q) {
        if (mine !== qSeq) return;
        var set = P.dset(P.load()), zips = set.zips.split(/[\s,]+/).filter(Boolean), fee = q.feeCents / 100;
        if ((zips.length && zips.indexOf(a.zip) < 0) || fee > set.maxFee || q.etaMinutes > set.maxMin) {
          dQuote = null; renderTicket();
          setFee('Sorry, that address is outside our delivery area. Choose pickup, or call (531) 350-6021.', true); return;
        }
        dQuote = { fee: fee, eta: q.etaMinutes }; renderTicket();
      })
      .catch(function () { if (mine !== qSeq) return; setFee('We could not price delivery to that address. Check it, or choose pickup.', true); });
  }
  document.addEventListener('click', function (e) {
    var tb = e.target.closest('[data-tipc]');
    if (tb) { tipC = +tb.getAttribute('data-tipc'); document.querySelectorAll('[data-tipc]').forEach(function (x) { x.setAttribute('aria-checked', String(x === tb)); }); renderTicket(); return; }
    var b = e.target.closest('[data-how]'); if (!b) return;
    how = b.getAttribute('data-how');
    document.querySelectorAll('[data-how]').forEach(function (x) { x.setAttribute('aria-checked', String(x === b)); });
    $('#deliv').hidden = how !== 'delivery';
    $('#slotLabel').textContent = how === 'delivery' ? 'Delivery time' : 'Pickup time';
    $('#slot').value = ''; fillSlots(); $('#slot').selectedIndex = 0;
    $('#send').textContent = how === 'delivery' ? 'Send for delivery' : 'Send to the counter';
    if (how === 'delivery' && !dQuote) askQuote(); else renderTicket();
  });
  ['#dStreet', '#dZip'].forEach(function (id) { $(id).addEventListener('input', function () { clearTimeout(qTimer); qTimer = setTimeout(askQuote, 700); }); });

  // what the customer pays for delivery after any free-delivery rule
  function feeShown() {
    if (!dQuote) return 0;
    var set = P.dset(P.load());
    return set.freeOver > 0 && total() >= set.freeOver ? 0 : dQuote.fee;
  }
  function feeLine() {
    if (how !== 'delivery' || !dQuote) return;
    var set = P.dset(P.load()), f = feeShown(), more = set.freeOver - total();
    setFee(f === 0 ? 'Free delivery on orders over ' + P.money(set.freeOver) + '. About ' + dQuote.eta + ' min once it leaves the counter.'
      : 'Delivery by Uber ' + P.money(f) + ', about ' + dQuote.eta + ' min once it leaves the counter.' + (set.freeOver > 0 && more > 0 ? ' Add ' + P.money(more) + ' more for free delivery.' : ''));
  }
  function total() { return Object.keys(cart).reduce(function (t, id) { return t + P.item(id).price * cart[id]; }, 0); }
  function count() { return Object.keys(cart).reduce(function (t, id) { return t + cart[id]; }, 0); }

  function renderTicket() {
    var ids = Object.keys(cart), lines = $('#lines');
    $('#done').hidden = true;
    lines.innerHTML = ids.map(function (id) {
      var it = P.item(id);
      return '<li class="' + (id === lastAdded ? 'new' : '') + '"><span>' + (/^(B|K|D|M|S)\d/.test(id) ? id : '') + '</span><span>' + esc(it.name) + '</span>' +
        '<span class="qty"><button type="button" data-q="' + id + '" data-d="-1" aria-label="One less ' + esc(it.name) + '">−</button>' + cart[id] +
        '<button type="button" data-q="' + id + '" data-d="1" aria-label="One more ' + esc(it.name) + '">+</button></span></li>';
    }).join('');
    var n = count();
    $('#empty').hidden = n > 0;
    $('#sum').hidden = n === 0;
    $('#subtotal').textContent = P.money(total());
    $('#barCount').textContent = n ? 'Your ticket, ' + n + (n === 1 ? ' item' : ' items') : 'Ticket is empty';
    $('#barTotal').textContent = n ? P.money(total()) + '  View' : '';
    var withFee = how === 'delivery' && dQuote;
    $('#totalRow').hidden = !withFee || n === 0;
    if (withFee) $('#grand').textContent = P.money(total() + feeShown() + tipC);
    feeLine();
  }

  function fillSlots() {
    var sel = $('#slot'), sl = P.slots();
    var keep = sel.value;
    sel.innerHTML = (how === 'delivery' ? '<option>As soon as possible</option>' : '') + sl.map(function (x) { return '<option>' + x.label + '</option>'; }).join('');
    if ([].some.call(sel.options, function (o) { return o.value === keep; })) sel.value = keep;
  }

  $('#send').addEventListener('click', function () {
    var name = $('#cname'), phone = $('#cphone');
    [name, phone].forEach(function (i) { i.classList.add('touched'); });
    if (!name.value.trim() || phone.value.replace(/\D/g, '').length < 10) { (name.value.trim() ? phone : name).focus(); return; }
    if (how === 'delivery' && !dQuote) { $('#dStreet').focus(); askQuote(); return; }
    var s = P.load();
    if (s.paused) { flash('The counter has paused online orders for a moment. Please call (531) 350-6021.'); return; }
    // re-check stock at the moment of sending
    var short = Object.keys(cart).filter(function (id) { return P.available(s, P.item(id)) < cart[id]; });
    if (short.length) { renderMenu(); flash('Sorry, ' + P.item(short[0]).name + ' just ran low. Adjust the ticket and send again.'); return; }
    s.seq += 1;
    var order = { no: s.seq, name: name.value.trim(), phone: phone.value.trim(), slot: $('#slot').value, items: Object.keys(cart).map(function (id) { return { id: id, name: P.item(id).name, qty: cart[id], price: P.item(id).price }; }), total: Math.round(total() * 100) / 100, status: 'new', at: Date.now() };
    if (how === 'delivery') { var a = dAddr(); order.type = 'delivery'; order.address = { street: a.street, unit: a.unit, city: a.city, state: a.state, zip: a.zip }; order.notes = $('#dNote').value.trim(); order.deliveryFee = feeShown(); order.uberQuote = dQuote.fee; order.tip = tipC; var at = P.slotTime(order.slot); if (at) order.scheduledFor = at; else order.slot = 'Delivery, ASAP'; }
    order.items.forEach(function (l) { var k = P.item(l.id).stock; s.stock[k] = Math.max(0, (s.stock[k] || 0) - l.qty); });
    s.orders.unshift(order); P.save(s);
    cart = {}; keepCart(); renderTicket();
    $('#empty').hidden = true; $('#sum').hidden = true;
    var d = $('#done'); d.hidden = false;
    var note = order.type === 'delivery' ? 'Delivery to ' + esc(order.address.street) + ', ' + esc(order.slot) + '. We text you when the driver leaves the counter.' : 'Pickup ' + esc(order.slot) + '. Usually ready in about ' + (s.readyMin || 15) + ' minutes, and we text you when it is.';
    d.innerHTML = '<p class="label">Sent to the counter</p><p class="tn">#' + order.no + '</p><p>Thanks, ' + esc(order.name) + '. ' + note + '</p>' +
      '<p><a class="textlink" href="owner.html" target="_blank" rel="noopener">See it arrive on the owner screen</a></p>';
    renderMenu();
  });

  /* mobile ticket sheet */
  var wrap = $('#ticketWrap');
  $('#ticketBar').addEventListener('click', function () { wrap.classList.add('open'); this.setAttribute('aria-expanded', 'true'); });
  $('#ticketClose').addEventListener('click', function () { wrap.classList.remove('open'); $('#ticketBar').setAttribute('aria-expanded', 'false'); });

  /* category highlight while scrolling */
  var io;
  function spy() {
    if (!('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) {
          document.querySelectorAll('.cats a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id); });
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('.cat-block').forEach(function (b) { io.observe(b); });
  }

  /* office trays */
  var heads = $('#heads');
  function est() {
    var n = parseInt(heads.value, 10), trays = Math.ceil(n / 6);
    $('#headsOut').textContent = n;
    $('#trayEst').textContent = trays + (trays === 1 ? ' tray' : ' trays') + ' of 6 bánh mì, ' + (trays * 6) + ' sandwiches. From ' + P.money(trays * P.TRAY_PRICE) + ' before tax. The counter confirms the final price.';
  }
  heads.addEventListener('input', est); est();
  (function () {
    var t = new Date(Date.now() + 86400000), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    $('#tdate').value = t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    $('#tdate').min = $('#tdate').value;
    var opts = []; for (var m = 10 * 60 + 30; m <= 17 * 60 + 30; m += 30) opts.push('<option' + (m === 11 * 60 + 30 ? ' selected' : '') + '>' + P.fmt(m) + '</option>');
    $('#ttime').innerHTML = opts.join('');
  })();
  $('#trayForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var nm = $('#tname'), ph = $('#tphone');
    [nm, ph].forEach(function (i) { i.classList.add('touched'); });
    if (!nm.value.trim() || ph.value.replace(/\D/g, '').length < 10) { $('#trayMsg').textContent = 'Add a name and a 10 digit phone number so the counter can confirm.'; return; }
    var s = P.load(), n = parseInt(heads.value, 10), trays = Math.ceil(n / 6);
    s.trays.unshift({ heads: n, trays: trays, est: trays * P.TRAY_PRICE, date: $('#tdate').value, time: $('#ttime').value, name: nm.value.trim(), phone: ph.value.trim(), co: $('#tco').value.trim(), status: 'new', at: Date.now() });
    P.save(s);
    this.reset(); est();
    $('#trayMsg').textContent = 'Request sent. The counter calls you to confirm within business hours.';
  });

  /* open now line, in Lincoln time */
  (function () {
    var n = P.nowParts(), h = P.HOURS[n.day], open = n.min >= h[0] * 60 && n.min < h[1] * 60;
    $('#openNow').textContent = open ? 'Open now, until ' + P.fmt(h[1] * 60) + ' Lincoln time' : 'Closed now. Opens ' + P.fmt(P.HOURS[(n.min >= h[1] * 60 ? (n.day + 1) % 7 : n.day)][0] * 60) + ' Lincoln time';
  })();

  $('#yr').textContent = new Date().getFullYear();

  function offerDelivery() {
    var on = !(P.load().settings && P.load().settings.delivery === false), btn = document.querySelector('[data-how=delivery]');
    if (!btn) return;
    btn.hidden = !on; document.querySelector('.howget').classList.toggle('one', !on);
    if (!on && how === 'delivery') document.querySelector('[data-how=pickup]').click();
  }
  offerDelivery();
  window.addEventListener('pbm:change', offerDelivery);
  window.addEventListener('pbm:change', renderMenu);
  // brief skeleton while the board loads (at launch it loads from the shop's live menu)
  setTimeout(function () { renderMenu(); renderTicket(); fillSlots(); }, 450);
})();
