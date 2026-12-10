/* Homepage showcase. Panels slide left and right; "Reveal" floods the active
   panel, splits the dish open and drops in a receipt with the real menu price. */
(function () {
  var P = window.PBM, stage = document.getElementById('stage');
  if (!stage || !P) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SANDWICH = ['Crackly baguette', 'Pickled daikon & carrot', 'Cucumber', 'Cilantro', 'Jalapeño', 'Mayo'];
  var PANELS = [
    { key: 'hero', hero: true, title: 'Paris bread.|Saigon filling.', bg: '#EF4124', ink: '#FFF4E6' },
    { key: 'grilled-pork', ar: 1.462, item: 'B2', title: 'Grilled pork|bánh mì', bg: '#F6E7D2', ink: '#28141A', 
      stamp: 'Most liked in Lincoln · ', head: 'The build', lines: ['Char-grilled pork'].concat(SANDWICH),
      say: 'Char-grilled pork, cold pickles and a crust that shatters. The one Lincoln orders most.' },
    { key: 'bulgogi', ar: 1.461, item: 'B10', title: 'Korean beef|bulgogi', bg: '#E9A552', ink: '#28141A', 
      stamp: 'Seoul by way of Saigon · ', head: 'The build', lines: ['Sweet soy beef'].concat(SANDWICH),
      say: 'Sweet soy beef, bright pickles, fresh herbs. Seoul by way of Saigon.' },
    { key: 'milk-tea', ar: .898, item: 'M1', title: 'Milk tea|& boba', bg: '#D7B394', ink: '#28141A', 
      stamp: 'Shaken at the counter · ', head: 'The drinks', drinks: ['M1', 'M4', 'D1', 'D10', 'S5', 'S6'],
      say: 'Milk tea, taro, matcha and fruit teas, made at the counter. Add a bánh mì and lunch is done.',
      sub: { href: '#c-drinks', text: 'See every drink' }, act: 'Add a milk tea' },
    { key: 'tray', ar: 1.553, title: 'Office|trays', bg: '#C8976A', ink: '#28141A', 
      stamp: 'Buy five get one free · ', head: 'The tray', lines: ['Six bánh mì per tray', 'Buy five, the sixth is free', 'Mix the fillings', 'The counter confirms by phone'],
      price: 'From ' + P.money(P.TRAY_PRICE), say: 'Lunch for the whole floor. Tell us the headcount and the time.',
      link: { href: '#trays', text: 'Plan a tray' } }
  ];
  // Layers cut from each 'opened up' photo, bottom to top. dx/dy (% of the dish box) and r/s/o
  // describe where each layer sits when the dish is closed; on Reveal they spring apart to 0.
  var LAYERS = {"grilled-pork":[{"dx":2.9,"dy":25.09,"r":-5,"d":80,"f":"grilled-pork-Ltop.webp"},{"dx":1.1,"dy":13.69,"r":-2,"d":170,"f":"grilled-pork-Lherb.webp"},{"dx":0.72,"dy":3.53,"r":2,"d":230,"f":"grilled-pork-Lpick.webp"},{"dx":-0.78,"dy":-5.46,"r":-1.5,"d":280,"f":"grilled-pork-Lmeat.webp"},{"dx":-1.83,"dy":-13.74,"r":1.5,"d":300,"f":"grilled-pork-Lcuc.webp"},{"dx":-2.11,"dy":-23.1,"r":3,"d":120,"f":"grilled-pork-Lbot.webp"}],"bulgogi":[{"dx":3.65,"dy":24.28,"r":-5,"d":80,"f":"bulgogi-Ltop.webp"},{"dx":1.24,"dy":13.35,"r":-2,"d":170,"f":"bulgogi-Lherb.webp"},{"dx":0.34,"dy":4.03,"r":2,"d":230,"f":"bulgogi-Lpick.webp"},{"dx":-0.45,"dy":-5.25,"r":-1.5,"d":280,"f":"bulgogi-Lmeat.webp"},{"dx":-1.96,"dy":-13.9,"r":1.5,"d":300,"f":"bulgogi-Lcuc.webp"},{"dx":-2.83,"dy":-22.51,"r":3,"d":120,"f":"bulgogi-Lbot.webp"}],"milk-tea":[{"dx":0,"dy":0,"r":0,"d":0,"f":"milk-tea-Lcup.webp"},{"dx":-0.61,"dy":13.0,"r":0,"d":200,"s":0.35,"o":0,"f":"milk-tea-Lfloat.webp"},{"dx":-0.04,"dy":34.13,"r":6,"d":140,"f":"milk-tea-Lstraw.webp"},{"dx":-0.19,"dy":38.38,"r":0,"d":60,"f":"milk-tea-Llid.webp"}],"tray":[{"dx":0,"dy":0,"r":0,"d":0,"f":"tray-Ltray.webp"},{"dx":22.6,"dy":30.87,"r":15.0,"d":80,"s":0.8,"o":0,"f":"tray-Ls0.webp"},{"dx":13.42,"dy":38.6,"r":9.0,"d":140,"s":0.8,"o":0,"f":"tray-Ls1.webp"},{"dx":4.89,"dy":47.18,"r":3.0,"d":200,"s":0.8,"o":0,"f":"tray-Ls2.webp"},{"dx":-6.55,"dy":44.93,"r":-3.0,"d":260,"s":0.8,"o":0,"f":"tray-Ls3.webp"},{"dx":-15.45,"dy":39.57,"r":-9.0,"d":320,"s":0.8,"o":0,"f":"tray-Ls4.webp"},{"dx":-24.04,"dy":31.4,"r":-15.0,"d":380,"s":0.8,"o":0,"f":"tray-Ls5.webp"}]};
  var n = PANELS.length, active = 0, open = false, timer = null, touched = false;
  var today = new Date(), d2 = function (x) { return (x < 10 ? '0' : '') + x; };
  var dateStr = d2(today.getMonth() + 1) + '/' + d2(today.getDate()) + '/' + today.getFullYear();

  function letters(text, from) {
    var i = from || 0;
    return text.split('|').map(function (line) {
      return line.split(' ').map(function (w) {
        return '<span class="w">' + Array.from(w).map(function (ch) { return '<span class="c" style="--i:' + (i++) + '">' + ch + '</span>'; }).join('') + '</span>';
      }).join(' ');
    }).join('<br>');
  }
  function plain(t) { return t.replace('|', ' '); }

  function scallop() {
    var d = '', i, steps = 240;
    for (i = 0; i <= steps; i++) {
      var t = i / steps * Math.PI * 2, r = 86 + 6 * Math.sin(t * 11);
      d += (i ? 'L' : 'M') + (100 + r * Math.cos(t)).toFixed(1) + ' ' + (100 + r * Math.sin(t)).toFixed(1);
    }
    return d + 'Z';
  }
  function heroHTML(p, idx) {
    return '<article class="pnl pnl-hero" id="pnl-hero" style="--bg:' + p.bg + ';--ink2:' + p.ink + '" aria-roledescription="slide" aria-label="' + (idx + 1) + ' of ' + n + ': Paris Bánh Mì Lincoln">' +
      '<div class="pin">' +
        '<p class="kick">Bánh mì · Boba · Coffee · Bakery &nbsp;—&nbsp; Lincoln, Nebraska</p>' +
        '<h1 class="ttl hero-ttl">' + letters(p.title) + '</h1>' +
        '<div class="hero-acts"><a class="hx hx-dark" href="#menu">Explore the menu</a><a class="hx hx-light" href="#menu">Order pickup</a></div>' +
        '<div class="hero-badge" aria-hidden="true"><svg viewBox="0 0 200 200"><defs><path id="hbRing" d="M100,100 m-64,0 a64,64 0 1,1 128,0 a64,64 0 1,1 -128,0"/></defs>' +
          '<path class="hb-sc" d="' + scallop() + '"/><g class="hb-rg"><text class="hb-ring"><textPath href="#hbRing" textLength="398" lengthAdjust="spacing">1701 Pine Lake Rd · Lincoln NE ·</textPath></text></g>' +
          '<text class="hb-amp" x="100" y="127" text-anchor="middle">&amp;</text></svg></div>' +
        '<p class="hero-next" aria-hidden="true">Scroll to meet the signatures <i>→</i></p>' +
      '</div>' +
      '<button class="go" type="button" tabindex="-1" aria-label="Back to the start"></button>' +
    '</article>';
  }

  function panelHTML(p, idx) {
    if (p.hero) return heroHTML(p, idx);
    var it = p.item ? P.item(p.item) : null;
    var rows = p.drinks
      ? p.drinks.map(function (id) { var d = P.item(id); return '<li><span>' + d.name + '</span><span>' + P.money(d.price) + '</span></li>'; }).join('')
      : p.lines.map(function (l) { return '<li><span>' + l + '</span></li>'; }).join('');
    var price = p.price || (it ? P.money(it.price) : '');
    var action = p.link
      ? '<a class="act" href="' + p.link.href + '" data-close>' + p.link.text + '</a>'
      : '<button class="act" type="button" data-add="' + p.item + '" data-added>' + (p.act || 'Add to ticket') + '</button>';
    var stampTxt = p.stamp;
    return '<article class="pnl" id="pnl-' + p.key + '" style="--bg:' + p.bg + ';--ink2:' + p.ink + '' + (p.hi ? ';--hi:' + p.hi : '') + '" aria-roledescription="slide" aria-label="' + (idx + 1) + ' of ' + n + ': ' + plain(p.title) + '">' +
      '<div class="pin">' +
        '<h2 class="ttl">' + letters(p.title) + '</h2>' +
        '<p class="kick">' + (it && !p.drinks ? it.id + ' &nbsp;·&nbsp; ' + P.money(it.price) : p.drinks ? 'From ' + P.money(8.04) : 'Buy five, get one') + '</p>' +
        '<div class="dish" style="--ar:' + p.ar + '"><div class="drop"><div class="bob">' +
          '<img class="ph ph-w" src="assets/img/' + p.key + '-w.webp" alt="' + plain(p.title) + '" decoding="async"' + (idx ? ' loading="lazy"' : '') + '>' +
          '<div class="lys" aria-hidden="true">' + (LAYERS[p.key] || []).map(function (l) {
            return '<img class="ly" src="assets/img/' + l.f + '" alt="" decoding="async" loading="lazy" style="--dx:' + l.dx + '%;--dy:' + l.dy + '%;--r:' + l.r + 'deg;--d:' + l.d + 'ms;--s:' + (l.s || 1) + ';--o:' + (l.o === 0 ? 0 : 1) + '">';
          }).join('') + '</div>' +
        '</div></div><span class="shd"></span></div>' +
        '<button class="rv-btn" type="button" data-reveal>Reveal the ' + (p.drinks ? 'drinks' : p.key === 'tray' ? 'tray' : 'filling') + '</button>' +
        '<div class="rv" aria-hidden="true">' +
          '<p class="big" aria-hidden="true">' + letters(p.title) + '</p>' +
          '<div class="rv-in">' +
            '<div class="rcpt"><h3>' + p.head + '</h3><div class="meta"><span>' + dateStr + '</span><span>' + (p.item && !p.drinks ? 'No. ' + p.item : 'Lincoln NE') + '</span></div>' +
              '<ul>' + rows + '</ul>' +
              '<div class="tot"><span>' + (p.drinks ? 'From' : 'Total') + '</span><span>' + (p.drinks ? P.money(8.04) : price.replace('From ', '')) + '</span></div>' +
              '<p class="fine">Pickup at 1701 Pine Lake Rd, Suite 7</p></div>' +
            '<div class="side">' +
              '<svg class="stamp" viewBox="0 0 100 100" aria-hidden="true"><defs><path id="sp-' + p.key + '" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0"/></defs><circle cx="50" cy="50" r="28" fill="currentColor"/><text><textPath href="#sp-' + p.key + '" textLength="236" lengthAdjust="spacing">' + stampTxt + '</textPath></text><g transform="rotate(-24 50 50)" fill="none" stroke="var(--chip)" stroke-width="2.4" stroke-linecap="round"><rect x="34" y="44" width="32" height="12" rx="6"/><path d="M42 47l3 6M50 47l3 6M58 47l3 6"/></g></svg>' +
              '<p>' + p.say + '</p><p class="px">' + price + '</p>' + action +
              (p.sub ? '<a class="sub" href="' + p.sub.href + '" data-close>' + p.sub.text + '</a>' : '<a class="sub" href="#menu" data-close>See the whole menu</a>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<button class="go" type="button" tabindex="-1" aria-label="Show ' + plain(p.title) + '"></button>' +
    '</article>';
  }

  stage.insertAdjacentHTML('afterbegin', PANELS.map(panelHTML).join(''));
  var els = Array.prototype.slice.call(stage.querySelectorAll('.pnl'));
  var dots = document.getElementById('dots'), live = document.getElementById('showLive');
  dots.innerHTML = PANELS.map(function (p, i) { return '<button type="button" aria-label="Show ' + plain(p.title) + '"></button>'; }).join('');
  var dotEls = Array.prototype.slice.call(dots.children);

  // panel counter, 01 / 04
  var count = document.getElementById('showCount');
  function setCount() { if (count) count.innerHTML = '<b>' + d2(active + 1) + '</b> / ' + d2(n); }

  /* geometry: offset 0 is the wide centre panel, -1 and +1 are slivers, the rest wait off screen */
  function sideW() { return parseFloat(getComputedStyle(stage.parentNode).getPropertyValue('--side')) || 21; }
  function geo(off) {
    var s = sideW(), a = 100 - 2 * s;
    if (open && off === 0) return [0, 100];
    if (open) return off < 0 ? [-s, s] : [100, s];
    if (off === 0) return [s, a];
    if (off === -1) return [0, s];
    if (off === 1) return [s + a, s];
    return off < 0 ? [-s, s] : [100, s];
  }
  function pinLeft(el, off) {
    var W = stage.clientWidth, s = sideW() / 100, sw = W * s, aw = W - 2 * sw;
    if (open && off === 0) return W / 2;
    if (off === 0) return aw / 2;
    var d = el.querySelector('.dish'), dw = d ? d.offsetWidth : aw * .8;
    if (el.classList.contains('pnl-hero')) dw = aw * .82;
    return off > 0 ? dw / 2 + sw * .16 : sw - dw / 2 - sw * .16;
  }
  function setPos(el, off, jump) {
    var g = geo(off), pin = el.querySelector('.pin');
    if (jump) { el.style.transition = 'none'; pin.style.transition = 'none'; }
    el.style.left = g[0] + '%'; el.style.width = g[1] + '%';
    pin.style.left = pinLeft(el, off) + 'px';
    if (jump) { void el.offsetWidth; el.style.transition = ''; pin.style.transition = ''; }
  }
  function offOf(i, a) { var o = ((i - a) % n + n) % n; return o > n / 2 ? o - n : (o === n / 2 ? 2 : o); }
  function sizePins() {
    var s = sideW();
    stage.style.setProperty('--aw', Math.round(stage.clientWidth * (100 - 2 * s) / 100) + 'px');
  }

  function layout(dir) {
    els.forEach(function (el, i) {
      var was = el._off, now = offOf(i, active);
      if (dir === 1 && was === -1 && now > 1) { setPos(el, -2); setTimeout(function () { if (el._off === now) setPos(el, now, true); }, 1000); }
      else if (dir === -1 && was > 1 && now === -1) { setPos(el, -2, true); setPos(el, -1); }
      else setPos(el, now, was === undefined || Math.abs(now - was) > 1);
      el._off = now;
      el.classList.toggle('is-on', now === 0);
      el.setAttribute('aria-hidden', now === 0 ? 'false' : 'true');
      el.querySelectorAll('.rv-btn').forEach(function (b) { b.tabIndex = now === 0 ? 0 : -1; });
    });
    dotEls.forEach(function (d, i) { d.setAttribute('aria-current', i === active ? 'true' : 'false'); });
    stage.classList.toggle('at-hero', !!PANELS[active].hero);
    setCount();
  }
  function go(to, dir) {
    if (open || to === active) return;
    active = (to + n) % n;
    var el = els[active];
    el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh');
    layout(dir);
    live.textContent = plain(PANELS[active].title);
  }
  function next() { if (active < n - 1) scrollToIdx(active + 1); }
  function prev() { if (active > 0) scrollToIdx(active - 1); }

  function reveal() {
    if (open) return;
    open = true; stop();
    stage.classList.add('open');
    var el = els[active];
    el.querySelector('.rv').setAttribute('aria-hidden', 'false');
    layout(0);
    live.textContent = plain(PANELS[active].title) + ', opened';
    setTimeout(function () { var x = document.getElementById('showX'); if (x) x.focus({ preventScroll: true }); }, 50);
  }
  function close() {
    if (!open) return;
    open = false;
    stage.classList.remove('open');
    var el = els[active];
    el.querySelector('.rv').setAttribute('aria-hidden', 'true');
    layout(0);
    var b = el.querySelector('.rv-btn'); if (b) b.focus({ preventScroll: true });
  }

  /* events */
  stage.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-reveal]')) { touched = true; reveal(); return; }
    if (t.closest('#showX')) { close(); return; }
    if (t.closest('[data-close]')) { close(); return; }
    var add = t.closest('[data-added]');
    if (add) {
      // site.js adds it to the ticket (it listens for [data-add]); show that it worked
      setTimeout(function () {
        add.classList.add('done'); add.textContent = 'Added. View ticket';
        add.removeAttribute('data-add');
        add.onclick = function () { close(); location.hash = '#menu'; document.getElementById('menu').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
      }, 0);
      return;
    }
    var g = t.closest('.go');
    if (g) { touched = true; scrollToIdx(els.indexOf(g.parentNode)); }
  });
  dots.addEventListener('click', function (e) {
    var i = dotEls.indexOf(e.target); if (i < 0) return;
    touched = true; scrollToIdx(i);
  });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { touched = true; next(); }
    else if (e.key === 'ArrowLeft') { touched = true; prev(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // horizontal trackpad swipe (vertical scroll is left alone so the page still scrolls)
  var wheelLock = 0;
  stage.addEventListener('wheel', function (e) {
    if (open || Math.abs(e.deltaX) < 24 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (Date.now() < wheelLock) return;
    wheelLock = Date.now() + 900; touched = true;
    e.deltaX > 0 ? next() : prev();
  }, { passive: false });

  // touch swipe
  var sx = null, sy = null;
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (sx === null || open) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { touched = true; dx < 0 ? next() : prev(); }
    sx = null;
  });

  function stop() {}

  /* ---------- scroll drives the panels ----------
     the section is pinned; each slice of scrolling moves one panel across */
  var pin = document.getElementById('showPin'), lastIdx = 0, hint = document.getElementById('sbHint');
  function pinMetrics() { var r = pin.getBoundingClientRect(); return { top: r.top + window.scrollY, len: pin.offsetHeight - window.innerHeight }; }
  function onScroll() {
    if (!pin) return;
    var m = pinMetrics(), p = (window.scrollY - m.top) / m.len;
    if (p < -0.05 || p > 1.05) { if (open && (p < -0.3 || p > 1.3)) close(); return; }
    p = Math.max(0, Math.min(.999, p));
    var idx = Math.floor(p * n);
    if (hint) hint.classList.toggle('last', idx === n - 1);
    if (idx !== lastIdx) { if (open) close(); var dir = idx > lastIdx ? 1 : -1; lastIdx = idx; go(idx, dir); }
  }
  var ticking = false;
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  // clicks, keys and swipes scroll the page to the matching slice so the two stay in step
  function scrollToIdx(i) {
    if (!pin) return;
    var m = pinMetrics();
    window.scrollTo({ top: m.top + (i + .5) / n * m.len, behavior: reduce ? 'auto' : 'smooth' });
  }
  window.PBM_SHOW = { scrollToIdx: scrollToIdx };
  function placeSnaps() {
    if (!pin) return;
    pin.querySelectorAll('.snap').forEach(function (x) { x.remove(); });
    var len = pin.offsetHeight - window.innerHeight;
    for (var i = 0; i < n; i++) {
      var m = document.createElement('i'); m.className = 'snap'; m.setAttribute('aria-hidden', 'true');
      m.style.top = (i === 0 ? 0 : ((i + .5) / n * len)) + window.innerHeight / 2 + 'px';
      pin.appendChild(m);
    }
  }
  placeSnaps(); window.addEventListener('resize', placeSnaps);

  window.addEventListener('resize', function () { sizePins(); els.forEach(function (el) { setPos(el, el._off, true); }); });
  sizePins(); layout(0);

  /* ---------- opening act ----------
     a curtain: the wordmark rises, a baguette draws itself, then the curtain
     lifts and the panels slide in from the right */
  var root = document.documentElement, intro = document.getElementById('intro'), show = stage.closest('.show'), ended = false, tids = [];
  function lock(on) { root.style.overflow = on ? 'hidden' : ''; }
  function finish() {
    if (ended) return; ended = true;
    tids.forEach(clearTimeout);
    root.classList.add('intro-a', 'intro-b');
    show.classList.remove('is-intro');
    els[active].classList.add('fresh');
    lock(false);
    setTimeout(function () { if (intro) intro.setAttribute('hidden', ''); }, 1100);
  }
  if (!intro || reduce || window.scrollY > 40) { if (intro) intro.setAttribute('hidden', ''); show.classList.remove('is-intro'); els[active].classList.add('fresh'); return; }
  intro.querySelector('.intro-wm').innerHTML = letters('Paris Bánh Mì');
  if (window.PBM_ART) intro.querySelector('.intro-bread').innerHTML = window.PBM_ART.outline;
  lock(true);
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('intro-a'); }); });
  tids.push(setTimeout(function () { root.classList.add('intro-b'); }, 1700));
  tids.push(setTimeout(function () { show.classList.remove('is-intro'); }, 1850));
  tids.push(setTimeout(function () { els[active].classList.add('fresh'); }, 2500));
  tids.push(setTimeout(function () { ended = true; lock(false); if (intro) intro.setAttribute('hidden', ''); }, 3000));
  intro.addEventListener('click', finish);
  document.addEventListener('keydown', function once() { document.removeEventListener('keydown', once); if (!ended) finish(); });
})();
