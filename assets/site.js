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

  /* menu: favourites up top, then every category as photo cards */
  var FAVS = [
    { id: 'B2', tag: 'Most liked', line: 'Char-grilled pork, cold pickles, a crust that shatters.' },
    { id: 'D1', tag: 'The house drink', line: 'The house iced coffee milk with chewy pearls.' },
    { id: 'P-DB', tag: 'For cold days', line: 'Rare steak, brisket and meatballs in slow beef broth.' }
  ];
  var TAGS = { B2: 'Most liked', D1: 'Signature', D10: 'Signature' };
  var query = '';
  function img(id) { return 'assets/img/menu/' + id + '.webp'; }
  function ctl(it, out) {
    return '<div class="ctl">' +
      '<button class="add" type="button" data-add="' + it.id + '" ' + (out ? 'disabled aria-disabled="true"' : '') + ' aria-label="Add ' + esc(it.name) + ' to your order"><i aria-hidden="true"></i></button>' +
      '<span class="step" role="group" aria-label="' + esc(it.name) + ' quantity"><button type="button" data-q="' + it.id + '" data-d="-1" aria-label="One less ' + esc(it.name) + '">−</button><b>' + (cart[it.id] || 0) + '</b><button type="button" data-q="' + it.id + '" data-d="1" aria-label="One more ' + esc(it.name) + '">+</button></span>' +
    '</div>';
  }
  function card(it, s) {
    var out = P.available(s, it) <= 0, tag = TAGS[it.id];
    var desc = (it.desc || '').replace(/ Number one most liked on the store’s DoorDash page\./, '');
    return '<article class="mi' + (out ? ' out' : '') + (cart[it.id] ? ' in-cart' : '') + '" data-id="' + it.id + '" data-q="' + esc((it.name + ' ' + it.vi + ' ' + desc).toLowerCase()) + '">' +
      '<figure class="mi-ph"><img src="' + img(it.id) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async"></figure>' +
      '<div class="mi-t">' +
        '<h4 class="nm">' + (/^(B|K|D|M|S)\d/.test(it.id) ? '<span class="cd">' + it.id + '</span>' : '') + esc(it.name) + '</h4>' +
        '<p class="vi">' + esc(it.vi) + '</p>' +
        (desc ? '<p class="ds">' + esc(desc) + '</p>' : '') +
        '<div class="mi-b"><span class="pr">' + P.money(it.price) + '</span>' + (tag ? '<span class="tag">' + tag + '</span>' : '') + (out ? '<span class="flag">Sold out today</span>' : '') + '</div>' +
      '</div>' + ctl(it, out) +
    '</article>';
  }
  function renderFavs(s) {
    var box = $('#favs'); if (!box) return;
    box.innerHTML = '<p class="favs-k">Lincoln favourites</p><div class="favs-row">' + FAVS.map(function (f, i) {
      var it = P.item(f.id), out = P.available(s, it) <= 0;
      return '<article class="fav' + (cart[it.id] ? ' in-cart' : '') + '" data-id="' + it.id + '" style="--i:' + i + '">' +
        '<figure class="fav-ph"><img src="' + img(it.id) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async"><span class="fav-tag">' + f.tag + '</span></figure>' +
        '<div class="fav-t"><h4>' + esc(it.name) + '</h4><p>' + esc(f.line) + '</p><div class="mi-b"><span class="pr">' + P.money(it.price) + '</span></div></div>' + ctl(it, out) +
      '</article>';
    }).join('') + '</div>';
  }
  function renderMenu() {
    var s = P.load(), cats = $('#cats'), box = $('#items');
    renderFavs(s);
    cats.innerHTML = P.MENU.map(function (c) {
      var n = P.ITEMS.filter(function (i) { return i.cat === c.cat; }).length;
      return '<a href="#c-' + c.cat + '">' + esc(c.name) + '<span>' + n + '</span></a>';
    }).join('');
    box.innerHTML = P.MENU.map(function (c) {
      var cards = P.ITEMS.filter(function (i) { return i.cat === c.cat; }).map(function (it) { return card(it, s); }).join('');
      return '<section class="cat-block" id="c-' + c.cat + '" aria-label="' + esc(c.name) + '">' +
        '<header class="cat-head"><h3 class="cat-name">' + esc(c.name) + '</h3>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') + '</header>' +
        '<div class="mgrid">' + cards + '</div></section>';
    }).join('') + '<p class="nomatch" id="nomatch" hidden>Nothing matches that. Try “pork”, “tea” or “phở”.</p>';
    filter();
    spy();
  }
  function fold(t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
  function filter() {
    var q = fold(query.trim().toLowerCase()), any = false;
    document.querySelectorAll('#items .cat-block').forEach(function (b) {
      var shown = 0;
      b.querySelectorAll('.mi').forEach(function (m) { var hit = !q || fold(m.getAttribute('data-q')).indexOf(q) > -1; m.hidden = !hit; if (hit) shown++; });
      b.hidden = !shown; if (shown) any = true;
    });
    var nm = $('#nomatch'); if (nm) nm.hidden = any;
    var fv = $('#favs'); if (fv) fv.hidden = !!q;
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

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]');
    if (a) { var had = count(); add(a.getAttribute('data-add'), 1); var c = a.closest('.mi,.fav'); if (c && count() > had) setTimeout(function () { fly(c.querySelector('img')); }, had ? 0 : 380); return; }
    var q = e.target.closest('[data-q]');
    if (q) { add(q.getAttribute('data-q'), parseInt(q.getAttribute('data-d'), 10)); }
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
  }

  function flash(msg) { var el = $('#empty'); var keep = el.hidden; el.hidden = false; el.textContent = msg; setTimeout(function () { el.textContent = 'Nothing here yet. Add anything from the menu.'; el.hidden = keep && Object.keys(cart).length > 0; }, 2400); }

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
      return '<li class="' + (id === lastAdded ? 'new' : '') + '">' +
        '<span class="qty"><button type="button" data-q="' + id + '" data-d="-1" aria-label="One less ' + esc(it.name) + '">−</button><b>' + cart[id] + '</b>' +
        '<button type="button" data-q="' + id + '" data-d="1" aria-label="One more ' + esc(it.name) + '">+</button></span>' +
        '<span class="ln-n">' + esc(it.name) + '<small>' + esc(it.vi) + '</small></span><span class="ln-p">' + P.money(it.price * cart[id]) + '</span></li>';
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
    Array.prototype.forEach.call(document.querySelectorAll('.mi,.fav'), function (r) {
      var q = cart[r.getAttribute('data-id')] || 0; r.classList.toggle('in-cart', q > 0); var b = r.querySelector('.step b'); if (b) b.textContent = q;
    });
  }

  function fillSlots() {
    var sel = $('#slot'), sl = P.slots();
    var pl = $('#pickupLine'); if (pl && sl.length) pl.textContent = 'Ready as soon as ' + sl[0].label.replace(/^Today (.*)/, '$1 today').replace(/^Tomorrow (.*)/, '$1 tomorrow');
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
    var d = $('#done'); d.hidden = false; wrap.classList.add('has');
    var note = order.type === 'delivery' ? 'Delivery to ' + esc(order.address.street) + ', ' + esc(order.slot) + '. We text you when the driver leaves the counter.' : 'Pickup ' + esc(order.slot) + '. Usually ready in about ' + (s.readyMin || 15) + ' minutes, and we text you when it is.';
    d.innerHTML = '<p class="label">Sent to the counter</p><p class="tn">No. ' + order.no + '</p><p>Thanks, ' + esc(order.name) + '. ' + note + '</p>' +
      '<p><a class="textlink" href="owner.html" target="_blank" rel="noopener">See it arrive on the owner screen</a></p>';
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
  function spy() {
    if (!('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) {
          document.querySelectorAll('.cats a').forEach(function (a) {
            var on = a.getAttribute('href') === '#' + en.target.id; a.classList.toggle('on', on);
            if (on) { var c = a.parentNode; c.scrollTo({ left: a.offsetLeft - c.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' }); }
          });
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
    s.trays.unshift({ heads: n, trays: trays, est: trays * P.TRAY_PRICE, date: $('#tdate').value, time: $('#ttime').value, name: nm.value.trim(), phone: ph.value.trim(), co: $('#tco').value.trim(), email: $('#temail').value.trim(), status: 'new', at: Date.now(), log: [{ at: Date.now(), x: 'Request sent from the website' }] });
    P.save(s);
    this.reset(); est();
    $('#trayMsg').textContent = 'Request sent. The counter confirms by text or email, usually within a few hours.';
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
