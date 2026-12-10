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
      return '<a href="#c-' + c.cat + '">' + esc(c.name) + '</a>';
    }).join('');
    box.innerHTML = P.MENU.map(function (c) {
      var rows = P.ITEMS.filter(function (i) { return i.cat === c.cat; }).map(function (it) {
        var left = P.available(s, it), out = left <= 0;
        var codeIsReal = /^(B|K|D|M|S)\d/.test(it.id);
        return '<div class="row' + (out ? ' out' : '') + (cart[it.id] ? ' in-cart' : '') + '" data-id="' + it.id + '">' +
          '<span class="code" aria-hidden="true">' + (codeIsReal ? it.id : '') + '</span>' +
          '<div class="txt"><span class="nm">' + esc(it.name) + (it.star ? '<span class="tag">Most liked</span>' : '') + (out ? '<span class="flag">Sold out today</span>' : '') + '</span>' +
            '<span class="vi">' + esc(it.vi) + '</span>' + (it.desc ? '<span class="ds">' + esc(it.desc.replace(/ Number one most liked on the store’s DoorDash page\./, '')) + '</span>' : '') + '</div>' +
          '<span class="pr">' + P.money(it.price) + '</span>' +
          '<div class="ctl">' +
            '<button class="add" type="button" data-add="' + it.id + '" ' + (out ? 'disabled aria-disabled="true"' : '') + ' aria-label="Add ' + esc(it.name) + ' to your order"><span>Add</span><i aria-hidden="true"></i></button>' +
            '<span class="step" role="group" aria-label="' + esc(it.name) + ' quantity"><button type="button" data-q="' + it.id + '" data-d="-1" aria-label="One less">−</button><b>' + (cart[it.id] || 0) + '</b><button type="button" data-q="' + it.id + '" data-d="1" aria-label="One more">+</button></span>' +
          '</div>' +
          '</div>';
      }).join('');
      var i = P.MENU.indexOf(c) + 1;
      return '<section class="cat-block" id="c-' + c.cat + '" aria-label="' + esc(c.name) + '">' +
        '<header class="cat-side"><span class="cat-no">' + (i < 10 ? '0' : '') + i + '</span><h3 class="cat-name">' + esc(c.name) + '</h3>' + (c.note ? '<p>' + esc(c.note) + '</p>' : '') +
        '<figure class="cat-ph" aria-hidden="true"><img src="assets/img/cat-' + c.cat + '.webp" alt="" loading="lazy" decoding="async"></figure></header>' +
        '<div class="cat-rows">' + rows + '</div></section>';
    }).join('');
    spy();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]');
    if (a) { add(a.getAttribute('data-add'), 1); return; }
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
    wrap.classList.toggle('has', n > 0 || !$('#done').hidden);
    Array.prototype.forEach.call(document.querySelectorAll('#items .row'), function (r) {
      var q = cart[r.getAttribute('data-id')] || 0; r.classList.toggle('in-cart', q > 0); var b = r.querySelector('.step b'); if (b) b.textContent = q;
    });
  }

  function fillSlots() {
    var sel = $('#slot'), sl = P.slots();
    sel.innerHTML = sl.map(function (x) { return '<option>' + x.label + '</option>'; }).join('');
  }

  $('#send').addEventListener('click', function () {
    var name = $('#cname'), phone = $('#cphone');
    [name, phone].forEach(function (i) { i.classList.add('touched'); });
    if (!name.value.trim() || phone.value.replace(/\D/g, '').length < 10) { (name.value.trim() ? phone : name).focus(); return; }
    var s = P.load();
    // re-check stock at the moment of sending
    var short = Object.keys(cart).filter(function (id) { return P.available(s, P.item(id)) < cart[id]; });
    if (short.length) { renderMenu(); flash('Sorry, ' + P.item(short[0]).name + ' just ran low. Adjust the ticket and send again.'); return; }
    s.seq += 1;
    var order = { no: s.seq, name: name.value.trim(), phone: phone.value.trim(), slot: $('#slot').value, items: Object.keys(cart).map(function (id) { return { id: id, name: P.item(id).name, qty: cart[id], price: P.item(id).price }; }), total: Math.round(total() * 100) / 100, status: 'new', at: Date.now() };
    order.items.forEach(function (l) { var k = P.item(l.id).stock; s.stock[k] = Math.max(0, (s.stock[k] || 0) - l.qty); });
    s.orders.unshift(order); P.save(s);
    cart = {}; keepCart(); renderTicket();
    $('#empty').hidden = true; $('#sum').hidden = true;
    var d = $('#done'); d.hidden = false; wrap.classList.add('has');
    d.innerHTML = '<p class="label">Sent to the counter</p><p class="tn">No. ' + order.no + '</p><p>Thanks, ' + esc(order.name) + '. Pickup ' + esc(order.slot) + '. We text you when it is ready.</p>' +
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

  window.addEventListener('pbm:change', renderMenu);
  // brief skeleton while the board loads (at launch it loads from the shop's live menu)
  setTimeout(function () { renderMenu(); renderTicket(); fillSlots(); }, 450);
})();
