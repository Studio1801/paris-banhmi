/* Website side of Chat and Popups. Reads what the owner set up in the dashboard. */
(function () {
  var P = window.PBM, U = window.PBMPOP; if (!P || !U) return;
  var qs = new URLSearchParams(location.search), force = qs.get('popup');
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function esc(v) { return U.esc(v); }

  /* ---------------- popups ---------------- */
  var shown = null, returning = !!ls('pbm.seen');
  function bump(id, key) { if (force) return; var s = P.load(), p = (s.popups || []).filter(function (x) { return x.id === id; })[0]; if (!p) return; p.stats = p.stats || {}; p.stats[key] = (p.stats[key] || 0) + 1; P.save(s); }
  function close(id, why) {
    if (!shown) return; var el = shown; shown = null; el.remove();
    if (!force) { var r = ls('pbm.pp.' + id) || { n: 0 }; r.t = Date.now(); r.n = (r.n || 0) + 1; ls('pbm.pp.' + id, r); ss('pbm.pps.' + id, '1'); }
  }
  function show(p) {
    if (shown) return;
    var w = document.createElement('div'); w.innerHTML = U.html(p, true); var el = w.firstChild; document.body.appendChild(el); shown = el; bump(p.id, 'shown');
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-pp-close],[data-pp-copy],[data-pp-go]'); if (!t) return;
      if (t.hasAttribute('data-pp-copy')) { try { navigator.clipboard.writeText(t.getAttribute('data-pp-copy')); } catch (x) {} t.textContent = 'Copied'; bump(p.id, 'clicks'); return; }
      if (t.hasAttribute('data-pp-go')) { bump(p.id, 'clicks'); if (t.getAttribute('data-pp-go') === 'none') e.preventDefault(); close(p.id); return; }
      close(p.id);
    });
    var f = el.querySelector('[data-pp-form]');
    if (f) f.addEventListener('submit', function (e) {
      e.preventDefault(); var em = f.querySelector('input').value.trim(); if (!em) return;
      var s = P.load(); s.subs = s.subs || []; if (!s.subs.some(function (x) { return x.email === em; })) s.subs.push({ email: em, at: Date.now(), src: p.name }); P.save(s); bump(p.id, 'signups');
      var act = el.querySelector('.pp-act'); act.innerHTML = '<div class="pp-thanks">You are on the list. Thank you.</div>'; setTimeout(function () { close(p.id); }, 2200);
    });
  }
  function eligible(p) {
    if (!p.on) return false;
    var now = Date.now();
    if (p.start && now < new Date(p.start + 'T00:00:00').getTime()) return false;
    if (p.end && now > new Date(p.end + 'T23:59:59').getTime()) return false;
    if (p.aud === 'new' && returning) return false;
    if (p.aud === 'return' && !returning) return false;
    var r = ls('pbm.pp.' + p.id) || { n: 0 }, f = p.freq || {};
    if (f.type === 'once' && r.n > 0) return false;
    if (f.type === 'session' && ss('pbm.pps.' + p.id)) return false;
    if (f.type === 'days' && r.t && now - r.t < (f.days || 1) * 86400000) return false;
    return true;
  }
  function arm(p) {
    var t = p.trig || { type: 'delay', sec: 5 }, touch = matchMedia('(hover:none)').matches;
    if (t.type === 'exit' && !touch) {
      var fn = function (e) { if (e.clientY <= 0) { document.removeEventListener('mouseout', fn); show(p); } }; document.addEventListener('mouseout', fn);
    } else if (t.type === 'scroll') {
      var sf = function () { var h = document.documentElement.scrollHeight - innerHeight; if (h > 0 && scrollY / h * 100 >= (t.pct || 50)) { removeEventListener('scroll', sf); show(p); } }; addEventListener('scroll', sf, { passive: true });
    } else setTimeout(function () { show(p); }, (t.type === 'exit' ? 20 : (t.sec || 0)) * 1000);
  }
  function popups() {
    var list = P.load().popups || [];
    if (force) { var f = list.filter(function (x) { return x.id === force; })[0]; if (f) setTimeout(function () { show(f); }, 400); return; }
    var q = list.filter(eligible); if (!q.length) { ls('pbm.seen', 1); return; }
    q.slice(0, 3).forEach(arm); ls('pbm.seen', 1);
  }

  /* ---------------- chat ---------------- */
  var open = false, root, cid = ls('pbm.chatid');
  function mine(s) { return cid ? (s.chats || []).filter(function (c) { return c.id === cid; })[0] : null; }
  function isOpen() { var h = P.HOURS[P.nowParts().day], m = P.nowParts().min; return h && m >= h[0] * 60 && m < h[1] * 60; }
  function ago(ts) { return new Date(ts).toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }); }
  function unread(c) { return c ? (c.msgs || []).filter(function (m) { return m.from === 'shop' && m.at > (c.custSeen || 0); }).length : 0; }
  function chatDraw() {
    if (!root) return; var s = P.load();
    if (s.chatOn === false) { root.hidden = true; return; } root.hidden = false;
    var c = mine(s), n = open ? 0 : unread(c), box = root.querySelector('.cw-panel'), btn = root.querySelector('.cw-btn');
    btn.querySelector('.cw-n').textContent = n || ''; btn.querySelector('.cw-n').hidden = !n;
    box.hidden = !open; btn.setAttribute('aria-expanded', open);
    if (!open) return;
    if (c) { var seen = c.custSeen || 0; if ((c.msgs || []).some(function (m) { return m.from === 'shop' && m.at > seen; })) { c.custSeen = Date.now(); P.save(s); return; } }
    var greet = s.chatGreeting || 'Hi, this is Paris Bánh Mì. Ask us anything about the menu, an order or catering.';
    var msgs = [{ from: 'shop', t: greet, at: 0 }].concat(c ? c.msgs : []);
    root.querySelector('.cw-sub').textContent = isOpen() ? 'We usually answer within a few minutes' : 'We are closed now. Leave a message and we answer when we open.';
    var body = root.querySelector('.cw-body');
    body.innerHTML = msgs.map(function (m) { return '<div class="cw-m ' + (m.from === 'shop' ? 'in' : 'out') + '"><span>' + esc(m.t) + '</span>' + (m.at ? '<time>' + ago(m.at) + '</time>' : '') + '</div>'; }).join('');
    root.querySelector('.cw-name').hidden = !!c; body.scrollTop = body.scrollHeight;
  }
  function send(txt) {
    var s = P.load(), c = mine(s), nm = root.querySelector('.cw-name input').value.trim();
    if (!c) {
      if (!nm) { root.querySelector('.cw-name input').focus(); return; }
      cid = 'c' + Date.now(); ls('pbm.chatid', cid); c = { id: cid, name: nm, phone: '', src: 'Website', msgs: [], unread: 0, at: Date.now() }; s.chats = s.chats || []; s.chats.unshift(c);
    }
    c.msgs.push({ from: 'cust', t: txt, at: Date.now() }); c.unread = (c.unread || 0) + 1; c.at = Date.now(); c.custSeen = Date.now(); P.save(s);
  }
  function chat() {
    root = document.createElement('div'); root.className = 'cw'; root.hidden = true;
    root.innerHTML = '<div class="cw-panel" hidden role="dialog" aria-label="Chat with Paris Bánh Mì"><header><div><b>Chat with us</b><small class="cw-sub"></small></div><button type="button" class="cw-x" aria-label="Close chat"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="cw-body" aria-live="polite"></div><label class="cw-name"><span>Your name</span><input autocomplete="given-name" maxlength="40" placeholder="So we know who we are talking to"></label>' +
      '<form class="cw-form"><textarea rows="1" maxlength="400" placeholder="Write a message" aria-label="Message"></textarea><button type="submit">Send</button></form></div>' +
      '<button type="button" class="cw-btn" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg><span>Chat</span><i class="cw-n" hidden></i></button>';
    document.body.appendChild(root);
    var ta = root.querySelector('textarea'), f = root.querySelector('form');
    root.querySelector('.cw-btn').addEventListener('click', function () { open = !open; chatDraw(); if (open) setTimeout(function () { var el = mine(P.load()) ? ta : root.querySelector('.cw-name input'); el.focus(); }, 50); });
    root.querySelector('.cw-x').addEventListener('click', function () { open = false; chatDraw(); });
    f.addEventListener('submit', function (e) { e.preventDefault(); var v = ta.value.trim(); if (!v) return; send(v); ta.value = ''; });
    ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
    chatDraw(); addEventListener('pbm:change', chatDraw); addEventListener('storage', function () { chatDraw(); });
  }
  function go() { popups(); chat(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
