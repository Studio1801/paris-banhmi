/* Delivery tab: price, send, track and cancel an Uber Direct driver through /api. */
(function () {
  var P = window.PBM, $ = function (s) { return document.querySelector(s); };
  var quote = null, busy = false, armed = null;
  var STEPS = ['pending', 'pickup', 'pickup_complete', 'dropoff', 'delivered'];
  var LABEL = { pending: 'Finding a driver', pickup: 'Driver heading to the store', pickup_complete: 'Picked up', dropoff: 'Almost at the door', delivered: 'Delivered', canceled: 'Cancelled', returned: 'Returned to the store' };
  var ENDED = ['delivered', 'canceled', 'returned'];
  var ADDRESS = ['dlStreet', 'dlUnit', 'dlCity', 'dlState', 'dlZip', 'dlPhone'];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function val(id) { return $('#' + id).value.trim(); }
  function say(id, text, bad) { var el = $(id); el.textContent = text || ''; el.classList.toggle('bad', !!bad); }
  function dollars(c) { return typeof c === 'number' ? '$' + (c / 100).toFixed(2) : ''; }
  function list(s) { return s.deliveries || (s.deliveries = []); }
  function running(no) { return list(P.load()).some(function (d) { return d.orderNo === no && ENDED.indexOf(d.status) < 0; }); }

  function api(path, body, pin) {
    var opts = body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {};
    if (pin) opts.headers['x-staff-pin'] = pin;
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok) return j;
        var e = new Error(j.error || 'Delivery is not connected here (error ' + r.status + ').');
        e.status = r.status; throw e;
      });
    });
  }

  function address() { return { street: val('dlStreet'), unit: val('dlUnit'), city: val('dlCity'), state: val('dlState'), zip: val('dlZip'), phone: val('dlPhone') }; }
  function dropQuote() { quote = null; $('#dlQuote').hidden = true; say('#dlSendMsg', ''); }

  /* tickets */
  function ticket() { var no = +$('#dlTicket').value; return P.load().orders.filter(function (o) { return o.no === no; })[0]; }
  function fillTickets() {
    var sel = $('#dlTicket'), keep = sel.value;
    sel.innerHTML = '<option value="">No ticket, phone order</option>' + P.load().orders.filter(function (o) { return o.status !== 'done' && o.status !== 'canceled'; }).map(function (o) {
      return '<option value="' + o.no + '">#' + o.no + ' ' + esc(o.name) + '</option>';
    }).join('');
    sel.value = keep;
    if (sel.selectedIndex < 0) sel.value = '';
  }
  function useTicket() {
    var o = ticket(); dropQuote(); say('#dlMsg', '');
    $('#dlName').value = o && !o.sample ? o.name : '';
    $('#dlPhone').value = o ? o.phone : '';
    $('#dlBag').value = o ? o.items.map(function (l) { return l.qty + ' ' + l.name; }).join(', ') : '';
  }
  $('#dlTicket').addEventListener('change', useTicket);

  /* price */
  ADDRESS.forEach(function (id) { $('#' + id).addEventListener('input', function () { dropQuote(); say('#dlMsg', ''); }); });
  $('#dlForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    dropQuote();
    var a = address();
    if (!a.street || !a.city || a.state.length !== 2 || !/^\d{5}(-\d{4})?$/.test(a.zip)) { say('#dlMsg', 'Add the street, city, state and 5 digit ZIP.', true); return; }
    busy = true; $('#dlQuoteBtn').disabled = true; say('#dlMsg', 'Asking Uber for a price');
    var asked = JSON.stringify(a);
    api('/api/quote', a).then(function (q) {
      if (JSON.stringify(address()) !== asked) { say('#dlMsg', 'The address changed. Check the price again.'); return; }
      quote = q; say('#dlMsg', '');
      $('#dlFee').textContent = dollars(q.feeCents);
      $('#dlEta').textContent = 'About ' + q.etaMinutes + ' minutes to the door. This price lasts a few minutes.';
      var live = q.mode === 'live';
      $('#dlMode').textContent = live ? 'Live: a real driver comes and the store is charged.' : 'Practice mode: Uber plays a pretend driver. Nobody comes and nothing is charged.';
      $('#dlMode').classList.toggle('live', live);
      $('#dlSend').textContent = live ? 'Send driver, charge ' + dollars(q.feeCents) : 'Send practice driver';
      $('#dlSend').disabled = false;
      $('#dlQuote').hidden = false;
    }).catch(function (err) { say('#dlMsg', err.message, true); })
      .then(function () { busy = false; $('#dlQuoteBtn').disabled = false; });
  });

  /* send */
  $('#dlSend').addEventListener('click', function () {
    if (busy || !quote) return;
    var name = val('dlName'), phone = val('dlPhone'), o = ticket();
    if (!name || phone.replace(/\D/g, '').length < 10) { say('#dlSendMsg', 'Add the customer name and a 10 digit phone number.', true); return; }
    if (o && running(o.no)) { say('#dlSendMsg', 'Ticket #' + o.no + ' already has a driver.', true); return; }
    var drop = address(); drop.name = name; drop.notes = val('dlNotes');
    var items = o ? o.items.map(function (l) { return { name: l.name, quantity: l.qty }; }) : [{ name: val('dlBag') || 'Food order', quantity: 1 }];
    var bag = val('dlBag');
    busy = true; $('#dlSend').disabled = true; $('#dlQuoteBtn').disabled = true; say('#dlSendMsg', 'Sending');
    api('/api/dispatch', { quoteId: quote.quoteId, orderRef: (o ? 'T' + o.no : 'PHONE') + '-' + Date.now().toString(36).toUpperCase(), dropoff: drop, items: items }, val('dlPin'))
      .then(function (r) {
        var s = P.load();
        list(s).unshift({ id: r.deliveryId, mode: r.mode, status: r.status, trackingUrl: r.trackingUrl, feeCents: r.feeCents, orderNo: o ? o.no : null, name: name, address: drop.street + (drop.unit ? ', ' + drop.unit : '') + ', ' + drop.city, bag: bag, at: Date.now() });
        P.save(s);
        ['dlName', 'dlPhone', 'dlStreet', 'dlUnit', 'dlZip', 'dlBag', 'dlNotes'].forEach(function (id) { $('#' + id).value = ''; });
        $('#dlTicket').value = ''; dropQuote();
        say('#dlMsg', 'Driver requested for ' + name + '.');
      })
      .catch(function (err) {
        // A dropped connection or server fault can happen after Uber already accepted the job.
        var unsure = !err.status || (err.status >= 500 && err.status !== 503);
        say('#dlSendMsg', err.message + (unsure ? ' Check your Uber Direct dashboard before sending again.' : ''), true);
        $('#dlSend').disabled = false;
      })
      .then(function () { busy = false; $('#dlQuoteBtn').disabled = false; });
  });

  /* list and tracking */
  function renderList() {
    var rows = list(P.load());
    $('#dlList').innerHTML = rows.length ? rows.map(function (d) {
      var at = STEPS.indexOf(d.status), open = ENDED.indexOf(d.status) < 0;
      return '<article class="card dl"><div class="tk-top"><p class="dl-st">' + esc(LABEL[d.status] || d.status) + '</p><span class="chip ' + (d.status === 'delivered' ? 'g' : open ? 'a' : 's') + '">' + (d.mode === 'live' ? 'Live' : 'Practice') + '</span></div>' +
        '<p><b>' + (d.orderNo ? '#' + d.orderNo + '  ' : '') + esc(d.name) + '</b>, ' + esc(d.address) + '</p>' +
        '<p class="s">' + [d.bag && esc(d.bag), dollars(d.feeCents), new Date(d.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })].filter(Boolean).join(', ') + '</p>' +
        (d.courier ? '<p>Driver: ' + esc(d.courier) + '</p>' : '') +
        (at > -1 ? '<div class="dl-bar" aria-hidden="true">' + STEPS.map(function (x, i) { return '<i class="' + (i <= at ? 'on' : '') + '"></i>'; }).join('') + '</div>' : '') +
        (d.note ? '<p class="msg bad">' + esc(d.note) + '</p>' : '') +
        '<div class="tk-acts">' + (/^https:\/\//.test(d.trackingUrl || '') ? '<a class="mini" href="' + esc(d.trackingUrl) + '" target="_blank" rel="noopener">Track on map</a>' : '') +
        (open ? '<button class="mini x" type="button" data-cancel="' + esc(d.id) + '">' + (armed === d.id ? 'Tap again to cancel' : 'Cancel driver') + '</button>' : '') + '</div></article>';
    }).join('') : '<p class="card none">No drivers yet today. Pick a ticket on the left, or tap Deliver on any order.</p>';
    $('#dlCount').textContent = rows.filter(function (d) { return ENDED.indexOf(d.status) < 0; }).length;
  }

  function apply(id, r) {
    var s = P.load(), changed = false;
    list(s).forEach(function (d) {
      if (d.id !== id) return;
      var courier = r.courier ? r.courier.name + (r.courier.vehicle ? ' (' + r.courier.vehicle + ')' : '') : d.courier;
      if (d.status === r.status && d.courier === courier && !d.note) return;
      d.status = r.status; d.courier = courier; d.note = ''; if (r.trackingUrl) d.trackingUrl = r.trackingUrl;
      if (r.status === 'delivered') s.orders.forEach(function (o) { if (o.no === d.orderNo) o.status = 'done'; });
      changed = true;
    });
    if (changed) P.save(s);
  }
  function poll() {
    if (document.hidden) return;
    list(P.load()).filter(function (d) { return ENDED.indexOf(d.status) < 0; }).forEach(function (d) {
      api('/api/delivery?id=' + encodeURIComponent(d.id)).then(function (r) { apply(d.id, r); }).catch(function () {});
    });
  }

  function openTab() { document.querySelector('.side [data-tab="delivery"]').click(); }
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-deliver]'))) {
      fillTickets(); $('#dlTicket').value = t.getAttribute('data-deliver'); useTicket(); openTab(); $('#dlStreet').focus(); return;
    }
    if ((t = e.target.closest('[data-cancel]'))) {
      var id = t.getAttribute('data-cancel');
      if (armed !== id) { armed = id; renderList(); setTimeout(function () { if (armed === id) { armed = null; renderList(); } }, 4000); return; }
      armed = null;
      api('/api/delivery', { id: id, action: 'cancel' }, val('dlPin')).then(function (r) { apply(id, r); }).catch(function (err) {
        var s = P.load(); list(s).forEach(function (d) { if (d.id === id) d.note = 'Not cancelled. ' + err.message + (err.status === 401 ? ' Type the PIN in the Staff PIN box.' : ''); }); P.save(s);
      });
    }
  });

  function render() { fillTickets(); renderList(); }
  window.addEventListener('pbm:change', render);
  render();
  if (location.hash === '#delivery') openTab();
  setInterval(poll, 8000);
  poll();
})();
