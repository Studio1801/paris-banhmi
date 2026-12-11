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

/* ---------- dashboard previews: a real iPhone and a real browser window, side by side or alone, as big as the screen allows ---------- */
(function () {
  var firsts = [].slice.call(document.querySelectorAll('.pv-frame')); if (!firsts.length || !window.ResizeObserver) return;
  var clock = function () { var d = new Date(); var h = d.getHours() % 12 || 12, m = d.getMinutes(); return h + ':' + (m < 10 ? '0' : '') + m; };
  var STATUS = '<div class="pv-status" aria-hidden="true"><span class="pv-time"></span><span class="pv-island"></span><span class="pv-icons">' +
    '<svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>' +
    '<svg viewBox="0 0 16 12"><path d="M8 11.5 10.6 8.7a3.7 3.7 0 0 0-5.2 0zM3.6 6.9a6.3 6.3 0 0 1 8.8 0l1.4-1.5a8.4 8.4 0 0 0-11.6 0zM.8 4a10.4 10.4 0 0 1 14.4 0L16 3.1A11.8 11.8 0 0 0 0 3.1z"/></svg>' +
    '<i class="pv-bat"><b></b></i></span></div><span class="pv-home" aria-hidden="true"></span>';
  var BAR = '<i class="pv-dot r"></i><i class="pv-dot y"></i><i class="pv-dot g"></i><span class="pv-url"><svg viewBox="0 0 12 14"><rect x="1" y="6" width="10" height="7.5" rx="2"/><path d="M3.5 6V4.2a2.5 2.5 0 0 1 5 0V6" fill="none"/></svg>parisbanhmi.com</span>';
  var PH = 844, PW = 390, SB = 47, DW = 1440, DH = 900, CH = 40;

  function size(fr, w) { // draw one device at a given outer width
    var ifr = fr.querySelector('iframe'), desk = fr.classList.contains('desk');
    var W = desk ? DW : PW, H = desk ? DH : PH, s = w / W, top = desk ? CH : Math.round(SB * s);
    fr.style.setProperty('width', w + 'px', 'important');
    var st = fr.querySelector('.pv-status'); if (st) st.style.height = top + 'px';
    ifr.style.cssText = 'position:absolute!important;left:0!important;top:' + top + 'px!important;width:' + W + 'px!important;height:' + H + 'px!important;transform:scale(' + s + ')!important;transform-origin:0 0!important;max-width:none!important;border:0!important;margin:0!important';
    fr.style.height = Math.round(H * s + top) + 'px';
    fr.style.setProperty('--s', s);
    return Math.round(H * s + top);
  }

  firsts.forEach(function (phone) {
    var box = phone.parentNode, ifrA = phone.querySelector('iframe');
    phone.classList.remove('desk');
    var chromeA = phone.querySelector('.pv-chrome'); if (chromeA) chromeA.remove();
    phone.insertAdjacentHTML('afterbegin', STATUS);
    var desk = document.createElement('div'); desk.className = 'pv-frame desk';
    desk.innerHTML = '<div class="pv-chrome" aria-hidden="true">' + BAR + '</div><iframe title="Your website on a laptop" tabindex="-1"></iframe>';
    var ifrB = desk.querySelector('iframe');
    var stage = document.createElement('div'); stage.className = 'pv-stage mode-phone';
    box.insertBefore(stage, phone);
    var pdev = document.createElement('div'); pdev.className = 'pv-dev pv-dev-phone';
    ['a', 'b', 'c', 'd'].forEach(function (c) { var i = document.createElement('i'); i.className = 'pv-btn ' + c; pdev.appendChild(i); });
    pdev.insertBefore(phone, pdev.firstChild);
    var ddev = document.createElement('div'); ddev.className = 'pv-dev pv-dev-desk'; ddev.appendChild(desk);
    stage.appendChild(ddev); stage.appendChild(pdev);
    // keep the laptop showing the same page as the phone
    var sync = function () { var src = ifrA.getAttribute('src'); if (src && ifrB.getAttribute('src') !== src) ifrB.setAttribute('src', src); };
    new MutationObserver(sync).observe(ifrA, { attributes: true, attributeFilter: ['src'] }); sync();
    var t = phone.querySelector('.pv-time'); t.textContent = clock(); setInterval(function () { t.textContent = clock(); }, 30000);

    // Both / Phone / Desktop
    var seg = box.querySelector('.seg');
    if (seg) {
      seg.innerHTML = '<button type="button" data-mode="phone" aria-pressed="true">Phone</button><button type="button" data-mode="desk" aria-pressed="false">Desktop</button>';
      seg.addEventListener('click', function (e) {
        var b = e.target.closest('[data-mode]'); if (!b) return; e.stopPropagation();
        seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        stage.className = 'pv-stage mode-' + b.getAttribute('data-mode'); lay();
      });
    }

    function lay() {
      var W = stage.clientWidth; if (!W) return;
      var wide = innerWidth > 1180, top = stage.getBoundingClientRect().top - (box.getBoundingClientRect().top) ;
      var Hmax = wide ? innerHeight - 84 - 16 - top : 9999;
      var pad = 28, w = W - pad * 2, mode = stage.className.match(/mode-(\w+)/)[1];
      var H;
      if (mode === 'phone') {
        var pw = Math.min(w, Math.max(260, Math.min(390, Math.floor(w * .62))));
        H = size(phone, pw) + pad * 2;
        pdev.style.cssText = 'left:' + Math.round((W - pw) / 2) + 'px;top:' + pad + 'px';
      } else if (mode === 'desk') {
        var dw = Math.min(w, Math.floor((Math.min(Hmax, 760) - pad * 2 - CH) * DW / DH));
        H = size(desk, dw) + pad * 2;
        ddev.style.cssText = 'left:' + Math.round((W - dw) / 2) + 'px;top:' + pad + 'px';
      } else {
        // laptop behind on the left, phone in front on the right
        var avail = Math.min(Hmax, 900) - pad * 2;
        var dw2 = Math.floor(w * .9), dh2 = Math.round(dw2 * DH / DW + CH);
        var ph2 = Math.min(avail, Math.round(dh2 * 1.32)), pw2 = Math.floor(ph2 * PW / (PH + SB));
        if (pw2 > w * .38) { pw2 = Math.floor(w * .38); ph2 = Math.round(pw2 * (PH + SB) / PW); }
        if (dh2 + ph2 * .32 > avail) { var k = avail / (dh2 + ph2 * .32); dw2 = Math.floor(dw2 * k); dh2 = Math.round(dw2 * DH / DW + CH); pw2 = Math.floor(pw2 * k); ph2 = Math.round(pw2 * (PH + SB) / PW); }
        size(desk, dw2); var realPh = size(phone, pw2);
        var dTop = pad, pTop = Math.max(pad, dTop + dh2 - realPh * .68);
        H = Math.max(dTop + dh2, pTop + realPh) + pad;
        var lw = dw2 + pw2 * .4, x0 = Math.max(16, Math.round((W - lw) / 2)); if (x0 + dw2 - pw2 * .6 + pw2 > W - 22) x0 = W - 22 - (dw2 + pw2 * .4);
        ddev.style.cssText = 'left:' + x0 + 'px;top:' + dTop + 'px';
        pdev.style.cssText = 'left:' + Math.round(x0 + dw2 - pw2 * .6) + 'px;top:' + Math.round(pTop) + 'px';
      }
      stage.style.height = Math.round(H) + 'px';
      // if the device is taller than the screen, let it scroll with the page instead of pinning it
      var pin = box.closest('.ws-side') || box;
      pin.classList.toggle('pv-free', wide && (H + 140 > innerHeight));
    }
    new ResizeObserver(lay).observe(stage); addEventListener('resize', lay);
    setTimeout(lay, 50);
  });
})();
