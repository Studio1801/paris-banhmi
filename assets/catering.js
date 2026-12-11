/* Catering: requests, replies by text or email, and a history that opens up. */
(function () {
  var P = window.PBM, TZ = 'America/Chicago', PHONE = '(531) 350-6021';
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var open = {}, filter = 'all', query = '', draft = null, emailReady = null;

  function $(q) { return document.querySelector(q); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); }
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function first(n) { return String(n || '').trim().split(' ')[0] || 'there'; }
  function key(t) { return String(t.at); }
  function dateOf(t) { var p = String(t.date).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function dayStr(t) { var d = dateOf(t); return DAYS[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); }
  function stamp(ts) { return new Date(ts).toLocaleString('en-US', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function ymd(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function plus(n) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
  function waited(t) { var m = Math.max(0, Math.round((Date.now() - t.at) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min' : m < 1440 ? Math.floor(m / 60) + ' hr' : Math.floor(m / 1440) + (m < 2880 ? ' day' : ' days'); }
  function price(t) { return typeof t.final === 'number' ? t.final : t.est; }
  function logOf(t) { return (t.log && t.log.length) ? t.log : [{ at: t.at, x: 'Request received' }].concat(t.status === 'confirmed' ? [{ at: t.at, x: 'Confirmed' }] : t.status === 'declined' ? [{ at: t.at, x: 'Declined' }] : []); }
  function answeredAt(t) { var l = (t.log || []).filter(function (e) { return /^(Confirmed|Declined)/.test(e.x); })[0]; return l ? l.at : 0; }

  function confirmMsg(t, p) { return 'Hi ' + first(t.name) + ', this is Paris Bánh Mì in Lincoln. Your catering order is confirmed: ' + t.trays + (t.trays === 1 ? ' tray' : ' trays') + ' (' + (t.trays * 6) + ' sandwiches) for ' + t.heads + ' people on ' + dayStr(t) + ' at ' + t.time + '. Total ' + money(p) + ' before tax. Reply here if anything changes.'; }
  function declineMsg(t) { return 'Hi ' + first(t.name) + ', thanks for thinking of Paris Bánh Mì. We can\'t take the catering order for ' + dayStr(t) + ' at ' + t.time + '. Call us at ' + PHONE + ' and we will find another way to help.'; }
  function subject(t, ok) { return ok ? 'Your Paris Bánh Mì catering order for ' + dayStr(t) : 'About your catering request for ' + dayStr(t); }

  function chip(st) { return '<span class="cchip ' + st + '">' + ({ 'new': 'To confirm', confirmed: 'Confirmed', declined: 'Declined' }[st] || esc(st)) + '</span>'; }
  function dateBlock(t, small) { var d = dateOf(t); return '<div class="cdate' + (small ? ' sm' : '') + '"><small>' + MON[d.getMonth()] + '</small><b>' + d.getDate() + '</b></div>'; }
  function stat(l, v, sub, hot) { return '<div class="stat' + (hot ? ' hot' : '') + '"><span class="lbl">' + (hot ? '<i class="pip"></i>' : '') + l + '</span><span class="v">' + v + '</span><span class="sub">' + sub + '</span></div>'; }

  /* ---------- sending ---------- */
  function openLink(href) { var a = document.createElement('a'); a.href = href; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
  function pin() { try { return sessionStorage.getItem('pbm.pin') || ''; } catch (e) { return ''; } }
  function checkEmail() { if (emailReady !== null) return; emailReady = false; fetch('/api/email').then(function (r) { return r.json(); }).then(function (j) { emailReady = !!j.ready; render(P.load()); }).catch(function () {}); }
  function sendEmail(to, sub, body) {
    var h = { 'Content-Type': 'application/json' }; if (pin()) h['x-staff-pin'] = pin();
    return fetch('/api/email', { method: 'POST', headers: h, body: JSON.stringify({ to: to, subject: sub, body: body }) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'failed'); return j; }); });
  }
  function toast(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  function apply(k, ok, via, msg, price_, email) {
    var s = P.load(), t = s.trays.filter(function (x) { return key(x) === k; })[0]; if (!t) return;
    t.status = ok ? 'confirmed' : 'declined'; if (ok && price_ > 0) t.final = price_; if (email) t.email = email;
    t.log = logOf(t).slice(); t.log.push({ at: Date.now(), x: (ok ? 'Confirmed' : 'Declined') + (via === 'text' ? ', text opened in Messages' : via === 'email' ? ', email sent' : via === 'mailto' ? ', email opened in your mail app' : ', no message sent') });
    if (via !== 'none') t.last = { via: via, msg: msg };
    draft = null; P.save(s);
  }
  function go(k, via) {
    var s = P.load(), t = s.trays.filter(function (x) { return key(x) === k; })[0]; if (!t || !draft || draft.k !== k) return;
    var ok = draft.mode === 'ok', p = parseFloat(draft.price), msg = draft.msg, em = (draft.email || t.email || '').trim();
    if (ok && !(p > 0)) { toast('Add the final price first'); return; }
    if (via === 'text') { if (!digits(t.phone)) { toast('No phone number on this request'); return; } apply(k, ok, 'text', msg, p); openLink('sms:' + digits(t.phone) + '?&body=' + encodeURIComponent(msg)); toast('Opened in Messages. Press send there.'); return; }
    if (via === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { toast('Add a valid email address first'); return; }
      if (emailReady) { sendEmail(em, subject(t, ok), msg).then(function () { apply(k, ok, 'email', msg, p, em); toast('Email sent to ' + em); }).catch(function () { apply(k, ok, 'mailto', msg, p, em); openLink('mailto:' + em + '?subject=' + encodeURIComponent(subject(t, ok)) + '&body=' + encodeURIComponent(msg)); toast('Could not send from here. Opened your mail app.'); }); return; }
      apply(k, ok, 'mailto', msg, p, em); openLink('mailto:' + em + '?subject=' + encodeURIComponent(subject(t, ok)) + '&body=' + encodeURIComponent(msg)); toast('Opened in your mail app. Press send there.'); return;
    }
    apply(k, ok, 'none', '', p, em); toast(ok ? 'Confirmed, no message sent' : 'Declined, no message sent');
  }

  /* ---------- views ---------- */
  function sheet(t) {
    var ok = draft.mode === 'ok', hasEm = !!(t.email || '').trim(), emailBtn = emailReady ? 'Send email' : 'Open email';
    return '<div class="rsheet" data-k="' + key(t) + '"><div class="rs-h"><b>' + (ok ? 'Confirm and reply' : 'Decline and reply') + '</b><button type="button" class="cx" data-ca="close" aria-label="Close">Close</button></div>' +
      (ok ? '<label class="rs-f"><span>Final price before tax</span><span class="rs-p"><i>$</i><input inputmode="decimal" data-cprice value="' + esc(draft.price) + '"></span></label>' : '') +
      '<label class="rs-f"><span>Message to ' + esc(first(t.name)) + '</span><textarea data-cmsg rows="4">' + esc(draft.msg) + '</textarea></label>' +
      (hasEm ? '' : '<label class="rs-f"><span>Email address (not on the request)</span><input data-cemail type="email" placeholder="name@company.com" value="' + esc(draft.email || '') + '"></label>') +
      '<div class="rs-b"><button type="button" class="b b-red" data-ca="text">Text ' + esc(first(t.name)) + '</button><button type="button" class="b b-ink" data-ca="email">' + emailBtn + (hasEm ? ' to ' + esc(t.email) : '') + '</button><button type="button" class="mini" data-ca="plain">' + (ok ? 'Confirm' : 'Decline') + ' without a message</button></div>' +
      '<p class="rs-n">Text opens Messages on this device with the note ready and the number filled in. ' + (emailReady ? 'Email sends from the website.' : 'Email opens your mail app with the note ready.') + '</p></div>';
  }
  function needCard(t) {
    var k = key(t), on = draft && draft.k === k;
    return '<article class="ncard' + (on ? ' open' : '') + '"><div class="nc-top">' + dateBlock(t) + '<div class="nc-main"><div class="nc-line"><span class="wait' + (Date.now() - t.at > 720 * 60000 ? ' late' : '') + '">Waiting ' + waited(t) + '</span>' + (t.sample ? '<span class="cchip s">Sample</span>' : '') + '</div>' +
      '<h4>' + esc(t.co || 'Office order') + '</h4><p class="nc-who">' + esc(t.name) + '</p></div><div class="nc-price"><small>From</small><b>' + money(t.est) + '</b></div></div>' +
      '<dl class="nc-facts"><div><dt>People</dt><dd>' + t.heads + '</dd></div><div><dt>Trays</dt><dd>' + t.trays + '</dd></div><div><dt>When</dt><dd>' + esc(DAYS[dateOf(t).getDay()].slice(0, 3)) + ' ' + esc(t.time) + '</dd></div></dl>' +
      '<div class="nc-contact">' + (digits(t.phone) ? '<a href="tel:' + digits(t.phone) + '">' + esc(t.phone) + '</a>' : '') + (t.email ? '<a href="mailto:' + esc(t.email) + '">' + esc(t.email) + '</a>' : '') + '</div>' +
      (on ? sheet(t) : '<div class="nc-acts"><button type="button" class="b b-red" data-ca="confirm" data-k="' + k + '">Confirm</button><button type="button" class="mini x" data-ca="decline" data-k="' + k + '">Decline</button></div>') + '</article>';
  }
  function timeline(t) { return '<ol class="tl2">' + logOf(t).map(function (e) { return '<li><time>' + stamp(e.at) + '</time><span>' + esc(e.x) + '</span></li>'; }).join('') + '</ol>'; }
  function expanded(t, s) {
    var k = key(t), past = dateOf(t) < plus(0) && ymd(dateOf(t)) < ymd(plus(0));
    return '<div class="rx"><div class="rx-g"><section><h5>Event</h5><dl><div><dt>Date</dt><dd>' + esc(dayStr(t)) + ', ' + esc(t.time) + '</dd></div><div><dt>Headcount</dt><dd>' + t.heads + ' people</dd></div><div><dt>Order</dt><dd>' + t.trays + (t.trays === 1 ? ' tray, ' : ' trays, ') + (t.trays * 6) + ' sandwiches</dd></div><div><dt>' + (typeof t.final === 'number' ? 'Final price' : 'Estimate') + '</dt><dd>' + money(price(t)) + ' before tax</dd></div></dl></section>' +
      '<section><h5>Contact</h5><dl><div><dt>Name</dt><dd>' + esc(t.name) + '</dd></div><div><dt>Company</dt><dd>' + esc(t.co || 'Not given') + '</dd></div><div><dt>Phone</dt><dd>' + (digits(t.phone) ? '<a href="tel:' + digits(t.phone) + '">' + esc(t.phone) + '</a>' : 'Not given') + '</dd></div><div><dt>Email</dt><dd>' + (t.email ? '<a href="mailto:' + esc(t.email) + '">' + esc(t.email) + '</a>' : 'Not given') + '</dd></div></dl></section>' +
      '<section><h5>History</h5>' + timeline(t) + '</section></div>' +
      '<div class="rx-a">' + (t.status === 'confirmed' && !past ? (t.deliveryNo ? '<span class="cchip s">Delivery booked, #' + t.deliveryNo + '</span>' : '<button class="mini" type="button" data-traydl="' + s.trays.indexOf(t) + '">Schedule delivery</button>') : '') +
      (t.status !== 'new' && digits(t.phone) ? '<a class="mini" href="sms:' + digits(t.phone) + '?&body=' + encodeURIComponent(t.status === 'confirmed' ? confirmMsg(t, price(t)) : declineMsg(t)) + '">Text ' + esc(first(t.name)) + ' again</a>' : '') +
      (t.status !== 'new' && t.email ? '<a class="mini" href="mailto:' + esc(t.email) + '?subject=' + encodeURIComponent(subject(t, t.status === 'confirmed')) + '&body=' + encodeURIComponent(t.status === 'confirmed' ? confirmMsg(t, price(t)) : declineMsg(t)) + '">Email again</a>' : '') +
      (digits(t.phone) ? '<a class="mini" href="tel:' + digits(t.phone) + '">Call</a>' : '') + '<span class="sp"></span>' +
      (t.status === 'declined' ? '<button class="mini" type="button" data-ca="reopen" data-k="' + k + '">Move back to To confirm</button>' : '') + '</div></div>';
  }
  function history(s) {
    var all = s.trays.slice(), cnt = { all: all.length, 'new': 0, confirmed: 0, declined: 0 };
    all.forEach(function (t) { if (cnt[t.status] != null) cnt[t.status]++; });
    var q = query.trim().toLowerCase();
    var rows = all.filter(function (t) { return (filter === 'all' || t.status === filter) && (!q || (t.name + ' ' + (t.co || '') + ' ' + (t.email || '') + ' ' + (t.phone || '')).toLowerCase().indexOf(q) > -1); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var tabs = [['all', 'Everything'], ['new', 'To confirm'], ['confirmed', 'Confirmed'], ['declined', 'Declined']].map(function (f) { return '<button type="button" data-ca="filter" data-f="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + f[1] + '<span>' + cnt[f[0]] + '</span></button>'; }).join('');
    var groups = [], seen = {};
    rows.forEach(function (t) { var d = dateOf(t), g = d.getFullYear() * 12 + d.getMonth(); if (!seen[g]) { seen[g] = { name: MONL[d.getMonth()] + ' ' + d.getFullYear(), rows: [] }; groups.push(seen[g]); } seen[g].rows.push(t); });
    var body = groups.map(function (g) {
      var sum = g.rows.filter(function (t) { return t.status === 'confirmed'; }).reduce(function (n, t) { return n + price(t); }, 0);
      return '<section class="hgrp"><header><h4>' + g.name + '</h4><span>' + g.rows.length + (g.rows.length === 1 ? ' request' : ' requests') + (sum ? ', ' + money(sum) + ' confirmed' : '') + '</span></header><div class="hlist">' + g.rows.map(function (t) {
        var k = key(t), on = !!open[k];
        return '<div class="crow' + (on ? ' on' : '') + '"><button type="button" class="hsum" data-ca="toggle" data-k="' + k + '" aria-expanded="' + on + '">' + dateBlock(t, true) +
          '<span class="hn"><b>' + esc(t.co || t.name) + '</b><small>' + (t.co ? esc(t.name) + ', ' : '') + t.heads + ' people, ' + t.trays + ' trays</small></span><span class="hp">' + (t.status === 'declined' ? '<small>Declined</small>' : money(price(t))) + '</span>' + chip(t.status) + '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' + (on ? expanded(t, s) : '') + '</div>';
      }).join('') + '</div></section>';
    }).join('') || '<p class="none">No requests match.</p>';
    return '<div class="hbar"><div class="htabs">' + tabs + '</div><label class="hfind"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="catFind" placeholder="Find a name or company" value="' + esc(query) + '" autocomplete="off"></label></div>' + body;
  }
  function week(s) {
    var out = '';
    for (var i = 0; i < 7; i++) {
      var d = plus(i), k = ymd(d), on = s.trays.filter(function (t) { return t.date === k && t.status !== 'declined'; }), n = on.reduce(function (a, t) { return a + t.trays; }, 0), pend = on.filter(function (t) { return t.status === 'new'; }).length;
      out += '<div class="cd' + (i ? '' : ' today') + (on.length ? ' has' : '') + '"><div class="cd-h"><small>' + (i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[d.getDay()].slice(0, 3)) + '</small><b>' + d.getDate() + '</b></div>' +
        (on.length ? '<div class="cd-n">' + n + (n === 1 ? ' tray' : ' trays') + '</div>' + on.slice(0, 2).map(function (t) { return '<div class="cd-i' + (t.status === 'new' ? ' q' : '') + '"><b>' + esc(t.time) + '</b> ' + esc(t.co || t.name) + '</div>'; }).join('') + (on.length > 2 ? '<div class="cd-m">+' + (on.length - 2) + ' more</div>' : '') + (pend ? '<div class="cd-q">' + pend + ' to confirm</div>' : '') : '<div class="cd-e">Nothing booked</div>') + '</div>';
    }
    return out;
  }
  function render(s) {
    if (!$('#catStats')) return; checkEmail();
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && $('#p-trays').contains(a) && a.id !== 'catFind') return;
    var today = ymd(plus(0)), need = s.trays.filter(function (t) { return t.status === 'new'; }).sort(function (x, y) { return x.date < y.date ? -1 : 1; });
    var next = s.trays.filter(function (t) { return t.status === 'confirmed' && t.date >= today; }), wk = s.trays.filter(function (t) { return t.status === 'confirmed' && t.date >= today && t.date <= ymd(plus(6)); });
    var ans = s.trays.filter(answeredAt), avg = ans.length ? ans.reduce(function (n, t) { return n + (answeredAt(t) - t.at); }, 0) / ans.length / 3600000 : null;
    var oldest = need.slice().sort(function (x, y) { return x.at - y.at; })[0], month = s.trays.filter(function (t) { return t.status === 'confirmed' && t.date.slice(0, 7) === today.slice(0, 7); }).reduce(function (n, t) { return n + price(t); }, 0);
    $('#catStats').innerHTML = stat('To confirm', need.length, oldest ? esc(first(oldest.name)) + ' waiting ' + waited(oldest) : 'All answered', need.length > 0) +
      stat('Booked ahead', next.length, next.length ? 'Next on ' + esc(dayStr(next.sort(function (x, y) { return x.date < y.date ? -1 : 1; })[0])) : 'Nothing yet') +
      stat('Trays this week', wk.reduce(function (n, t) { return n + t.trays; }, 0), wk.length + (wk.length === 1 ? ' order' : ' orders') + ' in 7 days') +
      stat('Confirmed this month', money(month), 'Before tax') +
      stat('Average reply', avg == null ? 'None' : (avg < 1 ? Math.max(1, Math.round(avg * 60)) + '<small>min</small>' : avg.toFixed(avg < 10 ? 1 : 0) + '<small>hr</small>'), 'From request to answer');
    $('#trayNeedN').textContent = need.length;
    $('#trayNeed').innerHTML = need.length ? need.map(needCard).join('') : '<p class="card none">All caught up. New requests from the website show here.</p>';
    $('#trayWeek').innerHTML = week(s);
    $('#trayList').innerHTML = history(s);
    var nt = $('#nTrays'); if (nt) nt.textContent = need.length || '';
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#p-trays [data-ca]'); if (!b) return;
    var act = b.getAttribute('data-ca'), k = b.getAttribute('data-k'), s = P.load(), t;
    if (act === 'toggle') { if (open[k]) delete open[k]; else open[k] = 1; render(s); return; }
    if (act === 'filter') { filter = b.getAttribute('data-f'); render(s); return; }
    if (act === 'close') { draft = null; render(s); return; }
    if (act === 'confirm' || act === 'decline') {
      t = s.trays.filter(function (x) { return key(x) === k; })[0]; if (!t) return;
      draft = { k: k, mode: act === 'confirm' ? 'ok' : 'no', price: t.est.toFixed(2), msg: act === 'confirm' ? confirmMsg(t, t.est) : declineMsg(t), email: '', edited: false }; render(s); return;
    }
    if (act === 'reopen') { t = s.trays.filter(function (x) { return key(x) === k; })[0]; if (t) { t.status = 'new'; t.log = logOf(t).slice(); t.log.push({ at: Date.now(), x: 'Moved back to To confirm' }); P.save(s); } return; }
    if (act === 'text' || act === 'email' || act === 'plain') { var sh = b.closest('.rsheet'); go(sh.getAttribute('data-k'), act === 'plain' ? 'none' : act); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!draft || !t.closest || !t.closest('.rsheet')) return;
    if (t.hasAttribute('data-cmsg')) { draft.msg = t.value; draft.edited = true; }
    if (t.hasAttribute('data-cemail')) draft.email = t.value;
    if (t.hasAttribute('data-cprice')) {
      draft.price = t.value; var s = P.load(), tr = s.trays.filter(function (x) { return key(x) === draft.k; })[0], v = parseFloat(t.value);
      if (tr && !draft.edited && v > 0) { draft.msg = confirmMsg(tr, v); var ta = t.closest('.rsheet').querySelector('[data-cmsg]'); if (ta) ta.value = draft.msg; }
    }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'catFind') { query = e.target.value; var pos = e.target.selectionStart; render(P.load()); var f = $('#catFind'); if (f) { f.focus(); f.setSelectionRange(pos, pos); } } });
  window.PBMCAT = { render: render };
})();
