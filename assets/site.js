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

  /* menu: a printed menu. Each line is a button: click adds it, the QTY box fills in,
     and on a mouse a photo of the dish follows the cursor */
  var TAGS = { B2: 'Most liked', B4: 'Fan favourite', D1: 'House drink', 'P-DB': 'Cold-day pick' };
  var query = '';
  function img(id) { return P.photo(id); }
  function row(it, s) {
    var out = P.available(s, it) <= 0, tag = TAGS[it.id], q = cart[it.id] || 0;
    var desc = (it.desc || '').replace(/ Number one most liked on the store’s DoorDash page\./, '');
    var code = /^(B|K|D|M|S)\d/.test(it.id) ? it.id : '';
    return '<article class="mr' + (out ? ' out' : '') + (q ? ' in-cart' : '') + '" data-add="' + it.id + '" data-id="' + it.id + '" data-s="' + esc((it.name + ' ' + it.vi + ' ' + desc).toLowerCase()) + '"' +
      ' role="button" tabindex="' + (out ? '-1' : '0') + '" aria-label="Add ' + esc(it.name) + ', ' + P.money(it.price) + (out ? ', sold out today' : '') + '"' + (out ? ' aria-disabled="true"' : '') + '>' +
      '<div class="mr-1">' +
        (code ? '<span class="cd">' + code + '</span>' : '') +
        '<h4 class="nm">' + esc(it.name) + '</h4>' +
        (tag ? '<span class="tag">' + tag + '</span>' : '') +
        '<i class="ld" aria-hidden="true"></i>' +
        '<span class="pr">' + (out ? 'Sold out' : P.money(it.price)) + '</span>' +
        '<span class="qb" aria-hidden="true"><b>' + (q || '') + '</b></span>' +
        '<button class="mr-less" type="button" data-q="' + it.id + '" data-d="-1" tabindex="-1" aria-label="One less ' + esc(it.name) + '">−</button>' +
      '</div>' +
      '<p class="vi">' + esc(it.vi) + (desc ? '<span> · ' + esc(desc) + '</span>' : '') + '</p>' +
    '</article>';
  }
  function renderMenu() {
    var s = P.load(), cats = $('#cats'), box = $('#items');
    cats.innerHTML = P.MENU.map(function (c) {
      return '<a href="#c-' + c.cat + '">' + esc(c.name) + '</a>';
    }).join('');
    box.innerHTML = P.MENU.map(function (c, ci) {
      var rows = P.ITEMS.filter(function (i) { return i.cat === c.cat; }).map(function (it) { return row(it, s); }).join('');
      return '<section class="cat-block" id="c-' + c.cat + '" aria-label="' + esc(c.name) + '" style="--ci:' + ci + '">' +
        '<header class="cat-head"><span class="cat-no">' + (ci < 9 ? '0' : '') + (ci + 1) + '</span><h3 class="cat-name">' + esc(c.name) + '</h3>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') + '</header>' +
        '<div class="mrows">' + rows + '</div></section>';
    }).join('') + '<p class="nomatch" id="nomatch" hidden>Nothing matches that. Try “pork”, “tea” or “phở”.</p>';
    filter();
    spy();
  }
  /* the cursor preview */
  var peek = $('#peek'), fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (peek && fine) {
    var pimg = peek.querySelector('img'), ps = peek.querySelector('.peek-s'), cur = null;
    var px = 0, py = 0, tx = 0, ty = 0, raf = 0, rot = 0, vx = 0;
    var tick = function () {
      var dx = tx - px; vx = dx; px += dx * .18; py += (ty - py) * .18;
      rot += ((Math.max(-12, Math.min(12, vx * .25))) - rot) * .15;
      peek.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0) rotate(' + (rot - 4).toFixed(2) + 'deg)';
      raf = (Math.abs(tx - px) + Math.abs(ty - py) > .3 || Math.abs(rot) > .05) ? requestAnimationFrame(tick) : 0;
    };
    var label = function (id) { var q = cart[id] || 0; ps.textContent = q ? '× ' + q : '+ Add'; peek.classList.toggle('has', q > 0); };
    var place = function (e) {
      var w = 210, h = 210, gx = 34, gy = 26;
      tx = e.clientX + (e.clientX + gx + w > innerWidth ? -(w + gx) : gx);
      ty = Math.min(innerHeight - h - 12, Math.max(12, e.clientY - h * .55 + gy));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    document.addEventListener('pointermove', function (e) {
      var r = e.target.closest && e.target.closest('#items .mr:not(.out)');
      if (r && !e.target.closest('.mr-less')) {
        var id = r.getAttribute('data-id');
        if (cur !== id) {
          if (!cur) { px = e.clientX + 28; py = e.clientY - 110; }
          cur = id; pimg.src = img(id); label(id);
          peek.classList.remove('swap'); void peek.offsetWidth; peek.classList.add('swap');
        }
        peek.classList.add('on'); place(e);
      } else if (cur) { cur = null; peek.classList.remove('on'); }
    }, { passive: true });
    window.addEventListener('scroll', function () { if (cur) { cur = null; peek.classList.remove('on'); } }, { passive: true });
    document.addEventListener('menu:changed', function (e) { if (cur === e.detail) { label(cur); peek.classList.remove('pop'); void peek.offsetWidth; peek.classList.add('pop'); } });
  }
  function fold(t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
  function filter() {
    var q = fold(query.trim().toLowerCase()), any = false;
    document.querySelectorAll('#items .cat-block').forEach(function (b) {
      var shown = 0;
      b.querySelectorAll('.mr').forEach(function (m) { var hit = !q || fold(m.getAttribute('data-s')).indexOf(q) > -1; m.hidden = !hit; if (hit) shown++; });
      b.hidden = !shown; if (shown) any = true;
    });
    var nm = $('#nomatch'); if (nm) nm.hidden = any;
  }
  var ms = $('#msearch');
  if (ms) ms.addEventListener('input', function () { query = ms.value; filter(); });

  /* the photo flies to the order bar when something is added */
  function fly(from) {
    var bar = $('#ticketBar'); if (!from || !bar || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var r = from.getBoundingClientRect(), t = bar.getBoundingClientRect();
    var g = document.createElement('img'); g.src = from.currentSrc || from.src; g.className = 'flyer';
    var sz = Math.min(r.width, 120);
    g.style.cssText = 'left:' + (r.left + r.width / 2 - sz / 2) + 'px;top:' + (r.top + r.height / 2 - sz / 2) + 'px;width:' + sz + 'px;height:' + sz + 'px';
    document.body.appendChild(g);
    var tx = (t.left + 30) - (r.left + r.width / 2), ty = (t.top + t.height / 2) - (r.top + r.height / 2);
    var an = g.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: 'translate(' + tx * .5 + 'px,' + (ty * .5 - 120) + 'px) scale(.6)', opacity: 1, offset: .5 },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.18)', opacity: .2 }
    ], { duration: 720, easing: 'cubic-bezier(.5,0,.2,1)' });
    an.onfinish = function () { g.remove(); };
  }

  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('mr')) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener('click', function (e) {
    var q = e.target.closest('[data-q]');
    if (q) { e.stopPropagation(); add(q.getAttribute('data-q'), parseInt(q.getAttribute('data-d'), 10)); return; }
    var a = e.target.closest('[data-add]');
    if (a && a.getAttribute('aria-disabled') !== 'true') {
      var had = count(), id = a.getAttribute('data-add'); add(id, 1);
      if (count() > had) {
        if (a.classList.contains('mr')) { a.classList.remove('hit'); void a.offsetWidth; a.classList.add('hit'); }
        var pk = document.getElementById('peek'), from = pk && pk.classList.contains('on') ? pk.querySelector('img') : null;
        if (from) setTimeout(function () { fly(from); }, had ? 0 : 380);
      }
    }
  });

  var wrap = $('#ticketWrap');
  function add(id, d) {
    var s = P.load(), it = P.item(id), have = cart[id] || 0, left = P.available(s, it);
    var same = 0; Object.keys(cart).forEach(function (k) { if (k !== id && P.item(k).stock === it.stock) same += cart[k]; });
    var next = Math.max(0, have + d);
    if (d > 0 && next + same > left) { flash('Only ' + Math.max(0, left - same) + ' left today for ' + it.name + '.'); return; }
    if (next === 0) delete cart[id]; else cart[id] = next;
    lastAdded = d > 0 && have === 0 ? id : null;
    keepCart(); renderTicket();
    if (d > 0) { wrap.classList.remove('bump'); void wrap.offsetWidth; wrap.classList.add('bump'); }
    document.dispatchEvent(new CustomEvent('menu:changed', { detail: id }));
    if (d > 0 && have === 0 && window.PBMToast && matchMedia('(hover:none)').matches && !wrap.classList.contains('open')) PBMToast('Added ' + it.name, 'View order', openTicket);
  }

  function flash(msg) { if (window.PBMToast && !wrap.classList.contains('open')) PBMToast(msg); var el = $('#empty'); var keep = el.hidden; el.hidden = false; el.textContent = msg; setTimeout(function () { el.textContent = 'Nothing here yet. Add anything from the menu.'; el.hidden = keep && Object.keys(cart).length > 0; }, 2400); }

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

  var notes = {};
  document.addEventListener('input', function (e) { var id = e.target.getAttribute && e.target.getAttribute('data-note'); if (id) notes[id] = e.target.value; });
  function renderTicket() {
    var ids = Object.keys(cart), lines = $('#lines');
    $('#done').hidden = true;
    lines.innerHTML = ids.map(function (id) {
      var it = P.item(id);
      return '<li class="' + (id === lastAdded ? 'new' : '') + '">' +
        '<span class="ln-i"><img src="' + P.photo(id) + '" alt="" onerror="this.remove()"></span>' +
        '<span class="ln-b"><span class="ln-n">' + esc(it.name) + '<small>' + esc(it.vi) + '</small></span>' +
        '<span class="qty"><button type="button" data-q="' + id + '" data-d="-1" aria-label="One less ' + esc(it.name) + '">−</button><b>' + cart[id] + '</b>' +
        '<button type="button" data-q="' + id + '" data-d="1" aria-label="One more ' + esc(it.name) + '">+</button></span>' +
        '<input class="ln-note" data-note="' + id + '" maxlength="120" placeholder="Add a note, like no cilantro or extra jalapeño" value="' + esc(notes[id] || '') + '" aria-label="Note for ' + esc(it.name) + '"></span>' +
        '<span class="ln-p">' + P.money(it.price * cart[id]) + '</span></li>';
    }).join('');
    var n = count();
    $('#empty').hidden = n > 0;
    $('#sum').hidden = n === 0;
    $('#subtotal').textContent = P.money(total());
    $('#barCount').textContent = n;
    $('#barTotal').textContent = n ? P.money(total()) : '';
    var withFee = how === 'delivery' && dQuote;
    $('#totalRow').hidden = !withFee || n === 0;
    if (withFee) $('#grand').textContent = P.money(total() + feeShown() + tipC);
    feeLine();
    wrap.classList.toggle('has', n > 0 || !$('#done').hidden);
    Array.prototype.forEach.call(document.querySelectorAll('.mr'), function (r) {
      var q = cart[r.getAttribute('data-id')] || 0; r.classList.toggle('in-cart', q > 0); var b = r.querySelector('.qb b'); if (b) b.textContent = q || '';
    });
  }

  function fillSlots() {
    var sel = $('#slot'), sl = P.slots();
    var pl = $('#pickupLine'); if (pl && sl.length) pl.innerHTML = 'Ready<br>' + sl[0].label.replace(/^Today /, '').replace(/^Tomorrow (.*)/, '$1<br>tomorrow');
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
    var order = { no: s.seq, name: name.value.trim(), phone: phone.value.trim(), slot: $('#slot').value, items: Object.keys(cart).map(function (id) { return { id: id, name: P.item(id).name, qty: cart[id], price: P.item(id).price, note: (notes[id] || '').trim() }; }), note: ($('#cnote') ? $('#cnote').value.trim() : ''), total: Math.round(total() * 100) / 100, status: 'new', at: Date.now() };
    if (how === 'delivery') { var a = dAddr(); order.type = 'delivery'; order.address = { street: a.street, unit: a.unit, city: a.city, state: a.state, zip: a.zip }; order.notes = $('#dNote').value.trim(); order.deliveryFee = feeShown(); order.uberQuote = dQuote.fee; order.tip = tipC; var at = P.slotTime(order.slot); if (at) order.scheduledFor = at; else order.slot = 'Delivery, ASAP'; }
    order.items.forEach(function (l) { var k = P.item(l.id).stock; s.stock[k] = Math.max(0, (s.stock[k] || 0) - l.qty); });
    s.orders.unshift(order); P.save(s);
    cart = {}; keepCart(); renderTicket();
    $('#empty').hidden = true; $('#sum').hidden = true;
    var d = $('#done'); d.hidden = false; wrap.classList.add('has');
    d.innerHTML = '<div class="dn-ck" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 14-16"/></svg></div>' +
      '<h3 class="dn-h">Order sent</h3><p class="dn-p">Thanks, ' + esc(order.name) + '. The counter has it and is getting started.</p>' +
      '<div class="dn-rc"><div class="dn-r1"><span>Order</span><b>No. ' + order.no + '</b></div>' +
      '<ul class="dn-li">' + order.items.map(function (l) { return '<li><span>' + l.qty + ' × ' + esc(l.name) + '</span><span>' + P.money(l.price * l.qty) + '</span></li>'; }).join('') + '</ul>' +
      '<div class="dn-tt"><span>Total, pay at pickup</span><b>' + P.money(order.total) + '</b></div></div>' +
      '<div class="dn-when"><div><span>' + (order.type === 'delivery' ? 'Delivery' : 'Pickup') + '</span><b>' + esc(order.slot) + '</b></div><div><span>' + (order.type === 'delivery' ? 'To' : 'Where') + '</span><b>' + (order.type === 'delivery' ? esc(order.address.street) : '1701 Pine Lake Rd, Suite 7') + '</b></div></div>' +
      '<p class="dn-nx">We text <b>' + esc(order.phone) + '</b> ' + (order.type === 'delivery' ? 'when the driver leaves the counter.' : 'when it is ready. Walk in and give your name.') + '</p>' +
      '<div class="dn-bt"><button type="button" class="dn-btn">Back to the menu</button><a class="dn-a" href="https://www.google.com/maps/search/?api=1&query=Paris+Banh+Mi+1701+Pine+Lake+Rd+Suite+7+Lincoln+NE+68512" target="_blank" rel="noopener">Get directions ↗</a></div>' +
      '<p class="dn-o"><a href="owner.html" target="_blank" rel="noopener">Preview: see it arrive on the owner screen ↗</a></p>';
    d.querySelector('.dn-btn').addEventListener('click', closeTicket);
    renderMenu();
  });

  /* the order: a bar that appears once something is added, opening into a drawer */
  function openTicket() { wrap.classList.add('open'); document.documentElement.classList.add('ticket-lock'); $('#ticketBar').setAttribute('aria-expanded', 'true'); setTimeout(function () { $('#ticketClose').focus(); }, 50); }
  function closeTicket() {
    wrap.classList.remove('open'); document.documentElement.classList.remove('ticket-lock'); $('#ticketBar').setAttribute('aria-expanded', 'false');
    if (!$('#done').hidden && !count()) { $('#done').hidden = true; renderTicket(); }
  }
  $('#ticketBar').addEventListener('click', openTicket);
  $('#ticketClose').addEventListener('click', closeTicket);
  $('#ticketScrim').addEventListener('click', closeTicket);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('open')) closeTicket(); });

  /* category highlight while scrolling */
  var io;
  /* the pill for the first category (in reading order) that sits in the middle band of the screen */
  var spyOn = false;
  function spy() {
    if (spyOn) return; spyOn = true;
    var ticking = false, last = '';
    var run = function () {
      ticking = false;
      var band = innerHeight * .35, best = null;
      document.querySelectorAll('#items .cat-block:not([hidden])').forEach(function (b) {
        if (best) return;
        var r = b.getBoundingClientRect(); if (r.top < band && r.bottom > 90) best = b.id;
      });
      if (!best || best === last) return; last = best;
      document.querySelectorAll('.cats a').forEach(function (a) {
        var on = a.getAttribute('href') === '#' + best; a.classList.toggle('on', on);
        if (on) { var c = a.parentNode; c.scrollTo({ left: a.offsetLeft - c.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); }
      });
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* catering trays */
  var heads = $('#heads');
  if (heads) {
    var est = function () {
      var n = Math.max(1, parseInt(heads.value, 10) || 0), trays = Math.ceil(n / 6);
      $('#trayEst').textContent = trays + (trays === 1 ? ' tray' : ' trays') + ', ' + (trays * 6) + ' sandwiches. From ' + P.money(trays * P.TRAY_PRICE) + ' before tax. The counter confirms the final price.';
      Array.prototype.forEach.call(document.querySelectorAll('.cq button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-h') === n); });
    };
    heads.addEventListener('input', est);
    Array.prototype.forEach.call(document.querySelectorAll('.cq button'), function (b) { b.addEventListener('click', function () { heads.value = b.getAttribute('data-h'); est(); }); });
    Array.prototype.forEach.call(document.querySelectorAll('.cm'), function (b) { b.addEventListener('click', function () { heads.value = Math.min(200, Math.max(6, (parseInt(heads.value, 10) || 6) + 6 * +b.getAttribute('data-step'))); est(); }); });
    est();
    var cf = $('#cFrom'); if (cf) cf.textContent = P.money(P.TRAY_PRICE);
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
      var s = P.load(), n = Math.max(1, parseInt(heads.value, 10) || 0), trays = Math.ceil(n / 6);
      s.trays.unshift({ heads: n, trays: trays, est: trays * P.TRAY_PRICE, date: $('#tdate').value, time: $('#ttime').value, name: nm.value.trim(), phone: ph.value.trim(), co: $('#tco').value.trim(), email: $('#temail').value.trim(), status: 'new', at: Date.now(), log: [{ at: Date.now(), x: 'Request sent from the website' }] });
      P.save(s);
      this.reset(); heads.value = 24; $('#tdate').value = $('#tdate').min; est();
      $('#trayMsg').textContent = 'Request sent. The counter confirms by text or email, usually within a few hours.';
    });
  }

  /* open now line, in Lincoln time */
  (function () {
    var n = P.nowParts(), h = P.HOURS[n.day], open = n.min >= h[0] * 60 && n.min < h[1] * 60;
    if ($('#openNow')) $('#openNow').textContent = open ? 'Open now, until ' + P.fmt(h[1] * 60) + ' Lincoln time' : 'Closed now. Opens ' + P.fmt(P.HOURS[(n.min >= h[1] * 60 ? (n.day + 1) % 7 : n.day)][0] * 60) + ' Lincoln time';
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
