/* Page changes fade out before leaving; in-page links glide with room for the edge;
   pressing a button gives a light tap on phones that support it. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  // fade out when going to another page on this site
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var href = a.getAttribute('href');
    if (a.target === '_blank' || a.hasAttribute('download') || /^(#|mailto:|tel:|javascript:)/.test(href)) {
      if (href && href.length > 1 && href[0] === '#') {
        var t = document.getElementById(href.slice(1)); if (!t) return;
        e.preventDefault();
        var y = t.getBoundingClientRect().top + scrollY - 10;
        scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
        history.pushState(null, '', href);
      }
      return;
    }
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || reduce || (u.pathname === location.pathname && u.hash)) return;
    e.preventDefault(); root.classList.add('leaving');
    setTimeout(function () { location.href = a.href; }, 260);
  });
  // coming back with the back button: never stay faded
  addEventListener('pageshow', function () { root.classList.remove('leaving'); });
  // a light tap on press, on phones that allow it
  if (navigator.vibrate && matchMedia('(pointer:coarse)').matches) {
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-add],.mr,.qty button,.cm,#send,.cgo,[data-pp-go]')) { try { navigator.vibrate(8); } catch (x) {} }
    }, true);
  }
})();

/* ---------- toasts ---------- */
(function () {
  var box = document.createElement('div'); box.className = 'fx-toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
  window.PBMToast = function (msg, act, fn) {
    var t = document.createElement('div'); t.className = 'fx-toast';
    t.innerHTML = '<span></span>' + (act ? '<button type="button"></button>' : '');
    t.firstChild.textContent = msg; if (act) { t.lastChild.textContent = act; t.lastChild.onclick = function () { fn && fn(); kill(); }; }
    while (box.children.length > 1) box.firstChild.remove();
    box.appendChild(t); requestAnimationFrame(function () { t.classList.add('on'); });
    var kill = function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 400); };
    setTimeout(kill, act ? 3200 : 2600);
  };
})();

/* ---------- the site only ---------- */
(function () {
  var main = document.getElementById('top'); if (!main) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* sticky mini header: slides down once past the hero when scrolling up, and the nav follows the page */
  var bar = $('.show-bar'), show = $('.show');
  if (bar && show) {
    var mini = document.createElement('header'); mini.className = 'fx-mini'; mini.setAttribute('aria-hidden', 'true');
    mini.innerHTML = bar.innerHTML; mini.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; });
    document.body.appendChild(mini);
    var navs = [].slice.call(document.querySelectorAll('.show-bar nav a,.fx-mini nav a'));
    var secs = ['menu', 'catering', 'visit', 'reviews'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var lastY = scrollY, tick = false, cur = '';
    var run = function () {
      tick = false;
      var y = scrollY, past = show.getBoundingClientRect().bottom < 0, up = y < lastY - 2, down = y > lastY + 2;
      if (!past) mini.classList.remove('on'); else if (up) mini.classList.add('on'); else if (down) mini.classList.remove('on');
      var on = mini.classList.contains('on'); mini.setAttribute('aria-hidden', on ? 'false' : 'true');
      mini.querySelectorAll('a').forEach(function (a) { a.tabIndex = on ? 0 : -1; });
      lastY = y;
      var id = 'top'; secs.forEach(function (s) { if (s.getBoundingClientRect().top < innerHeight * .35) id = s.id; });
      if (id !== cur) { cur = id; navs.forEach(function (a) { var h = a.getAttribute('href'); if (h === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
    };
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true }); run();
  }

  /* menu tabs: the active pill always slides into view on phones */
  var cats = $('#cats');
  if (cats) new MutationObserver(function () {
    var a = cats.querySelector('a.on'); if (!a) return;
    var l = a.offsetLeft - (cats.clientWidth - a.offsetWidth) / 2;
    cats.scrollTo({ left: l, behavior: reduce ? 'auto' : 'smooth' });
  }).observe(cats, { subtree: true, attributes: true, attributeFilter: ['class'] });

  /* images fade in once loaded instead of popping */
  var fade = function (img) {
    if (img.complete && img.naturalWidth) return;
    img.classList.add('fx-ld'); img.addEventListener('load', function () { img.classList.add('fx-ok'); }, { once: true });
    img.addEventListener('error', function () { img.classList.add('fx-ok'); }, { once: true });
  };
  document.querySelectorAll('main img').forEach(fade);
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.tagName === 'IMG') fade(n); else n.querySelectorAll && n.querySelectorAll('img').forEach(fade); } }); }); })
    .observe(document.body, { childList: true, subtree: true });

  /* forms: a shake and a short reason when something is missing, a moment of "sending" before success */
  var shake = function (el) { el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake'); el.classList.add('touched'); };
  var digits = function (v) { return v.replace(/\D/g, '').length; };
  var busy = function (btn, ms, then) {
    btn.classList.add('fx-busy'); btn.setAttribute('aria-busy', 'true');
    setTimeout(function () { btn.classList.remove('fx-busy'); btn.removeAttribute('aria-busy'); then(); }, reduce ? 0 : ms);
  };
  var send = $('#send'), go = false;
  if (send) send.addEventListener('click', function (e) {
    if (go) { go = false; return; }
    var n = $('#cname'), ph = $('#cphone');
    if (!n.value.trim()) { shake(n); return; }
    if (digits(ph.value) < 10) { shake(ph); if (window.PBMToast) PBMToast('Add a 10 digit mobile so we can text you.'); return; }
    if (document.querySelector('[data-how=delivery][aria-checked=true]')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    busy(send, 650, function () { go = true; send.click(); });
  }, true);

  var tf = $('#trayForm'), tgo = false;
  if (tf) tf.addEventListener('submit', function (e) {
    if (tgo) { tgo = false; setTimeout(done, 0); return; }
    var n = $('#tname'), ph = $('#tphone');
    if (!n.value.trim()) { e.preventDefault(); e.stopImmediatePropagation(); shake(n); n.focus(); return; }
    if (digits(ph.value) < 10) { e.preventDefault(); e.stopImmediatePropagation(); shake(ph); ph.focus(); $('#trayMsg').textContent = 'Add a 10 digit phone number so the counter can confirm.'; return; }
    e.preventDefault(); e.stopImmediatePropagation();
    var b = tf.querySelector('[type=submit]'), snap = { heads: $('#heads').value, date: $('#tdate').value, time: $('#ttime').value, name: n.value.trim() };
    busy(b, 750, function () { tgo = true; tf.__snap = snap; tf.requestSubmit ? tf.requestSubmit() : tf.dispatchEvent(new Event('submit', { cancelable: true })); });
  }, true);
  function done() {
    if (!/^Request sent/.test($('#trayMsg').textContent)) return;
    var s = tf.__snap || {}, trays = Math.ceil((+s.heads || 6) / 6);
    var d = new Date((s.date || '') + 'T12:00:00'), day = isNaN(d) ? s.date : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    var ok = document.createElement('div'); ok.className = 'c-ok';
    ok.innerHTML = '<div class="dn-ck" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 14-16"/></svg></div>' +
      '<h3>Request sent</h3><p>Thanks, <b></b>. We have <b>' + trays + (trays === 1 ? ' tray' : ' trays') + '</b> for <b>' + (+s.heads) + ' people</b> on <b>' + day + '</b> at <b>' + s.time + '</b>.</p>' +
      '<p class="c-ok-n">The counter confirms by text or email, usually within a few hours.</p><button type="button" class="vbtn vbtn-red">Plan another</button>';
    ok.querySelector('h3 + p b').textContent = s.name || 'friend';
    tf.classList.add('sent'); tf.appendChild(ok);
    ok.querySelector('button').onclick = function () { tf.classList.remove('sent'); ok.remove(); $('#trayMsg').textContent = ''; };
  }

  /* back to top from the footer */
  var bot = $('.sf-bot');
  if (bot) { var t = document.createElement('a'); t.href = '#top'; t.className = 'totop'; t.innerHTML = 'Back to top <i aria-hidden="true">↑</i>'; bot.appendChild(t); }
})();

/* ---------- dashboard ---------- */
(function () {
  var side = document.querySelector('.side'); if (!side) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  side.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    // a new tab starts at its top, and on phones the chosen tab slides to the middle of the strip
    var top = function () { scrollTo({ top: 0, behavior: 'auto' }); };
    top(); setTimeout(top, 60); setTimeout(top, 400);
    if (side.scrollWidth > side.clientWidth + 4) side.scrollTo({ left: b.offsetLeft - (side.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  });
})();

/* inside the dashboard's live preview, the page never scrolls the dashboard around it */
(function () {
  if (window.self === window.top) return;
  Element.prototype.scrollIntoView = function () {
    var r = this.getBoundingClientRect(); window.scrollTo(0, Math.max(0, r.top + window.scrollY - 10));
  };
  var go = new URLSearchParams(location.search).get('preview');
  if (go) addEventListener('load', function () { var t = document.getElementById(go); if (t) t.scrollIntoView(); });
})();

/* ---------- dashboard previews: a real iPhone and a real browser window, showing the site at true size ---------- */
(function () {
  var frames = document.querySelectorAll('.pv-frame'); if (!frames.length || !window.ResizeObserver) return;
  var clock = function () { var d = new Date(); var h = d.getHours() % 12 || 12, m = d.getMinutes(); return h + ':' + (m < 10 ? '0' : '') + m; };
  var STATUS = '<div class="pv-status" aria-hidden="true"><span class="pv-time"></span><span class="pv-island"></span><span class="pv-icons">' +
    '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
    '<svg viewBox="0 0 16 12"><path d="M8 11.5 10.6 8.7a3.7 3.7 0 0 0-5.2 0zM3.6 6.9a6.3 6.3 0 0 1 8.8 0l1.4-1.5a8.4 8.4 0 0 0-11.6 0zM.8 4a10.4 10.4 0 0 1 14.4 0L16 3.1A11.8 11.8 0 0 0 0 3.1z"/></svg>' +
    '<i class="pv-bat"><b></b></i></span></div><span class="pv-home" aria-hidden="true"></span>';
  var BAR = '<i class="pv-dot r"></i><i class="pv-dot y"></i><i class="pv-dot g"></i><span class="pv-url"><svg viewBox="0 0 12 14"><rect x="1" y="6" width="10" height="7.5" rx="2"/><path d="M3.5 6V4.2a2.5 2.5 0 0 1 5 0V6" fill="none"/></svg>parisbanhmi.com</span><span class="pv-tabs"></span>';
  function fit(fr) {
    var ifr = fr.querySelector('iframe'); if (!ifr) return;
    var desk = fr.classList.contains('desk'), W = desk ? 1440 : 390, H = desk ? 900 : 844;
    var chrome = fr.querySelector('.pv-chrome'), st = fr.querySelector('.pv-status');
    if (!desk) {
      // the phone always fits on screen beside the form, so nothing gets cut off at the bottom
      var room = innerWidth > 1180 ? innerHeight - 290 : 9999;
      var want = Math.max(180, Math.min(340, Math.floor(room * 390 / (844 + 47))));
      if (Math.abs((parseFloat(fr.style.width) || 0) - want) > 1) fr.style.setProperty('width', want + 'px', 'important');
    } else fr.style.removeProperty('width');
    var w = fr.clientWidth; if (!w) return;
    var s = w / W, top = desk ? (chrome ? chrome.offsetHeight : 0) : Math.round(47 * s);
    if (st) st.style.height = top + 'px';
    ifr.style.cssText = 'position:absolute!important;left:0!important;top:' + top + 'px!important;width:' + W + 'px!important;height:' + H + 'px!important;transform:scale(' + s + ')!important;transform-origin:0 0!important;max-width:none!important;border:0!important;margin:0!important;inset:auto!important;left:0!important;top:' + top + 'px!important';
    fr.style.height = Math.round(H * s + top) + 'px';
    fr.style.setProperty('--s', s);
  }
  frames.forEach(function (fr) {
    var chrome = fr.querySelector('.pv-chrome'); if (chrome) chrome.innerHTML = BAR;
    fr.insertAdjacentHTML('afterbegin', STATUS);
    var wrap = document.createElement('div'); wrap.className = 'pv-stage'; fr.parentNode.insertBefore(wrap, fr);
    var dev = document.createElement('div'); dev.className = 'pv-dev'; wrap.appendChild(dev); dev.appendChild(fr);
    ['pv-btn a', 'pv-btn b', 'pv-btn c', 'pv-btn d'].forEach(function (c) { var i = document.createElement('i'); i.className = c; dev.appendChild(i); });
    var t = fr.querySelector('.pv-time'); t.textContent = clock(); setInterval(function () { t.textContent = clock(); }, 30000);
    new ResizeObserver(function () { fit(fr); }).observe(fr);
    addEventListener('resize', function () { fit(fr); });
    new MutationObserver(function () { wrap.classList.toggle('desk', fr.classList.contains('desk')); requestAnimationFrame(function () { fit(fr); }); }).observe(fr, { attributes: true, attributeFilter: ['class'] });
  });
})();
