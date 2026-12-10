/* Homepage showcase. Panels slide left and right; "Reveal" floods the active
   panel, splits the dish open and drops in a receipt with the real menu price. */
(function () {
  var P = window.PBM, stage = document.getElementById('stage');
  if (!stage || !P) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var SANDWICH = ['Crackly baguette', 'Pickled daikon & carrot', 'Cucumber', 'Cilantro', 'Jalapeño', 'Mayo'];
  var PANELS = [
    { key: 'grilled-pork', ar: 2, item: 'B2', title: 'Grilled pork|bánh mì', bg: '#EBA9A3', ink: '#4A1A16', 
      stamp: 'Most liked in Lincoln · ', head: 'The build', lines: ['Char-grilled pork'].concat(SANDWICH),
      say: 'Char-grilled pork, cold pickles and a crust that shatters. The one Lincoln orders most.' },
    { key: 'bulgogi', ar: 2, item: 'B10', title: 'Korean beef|bulgogi', bg: '#BAC79A', ink: '#243116', 
      stamp: 'Seoul by way of Saigon · ', head: 'The build', lines: ['Sweet soy beef'].concat(SANDWICH),
      say: 'Sweet soy beef, bright pickles, fresh herbs. Seoul by way of Saigon.' },
    { key: 'milk-tea', ar: .9, item: 'M1', title: 'Milk tea|& boba', bg: '#F2C28C', ink: '#4D2A0F', hi: '#FFFBF0', 
      stamp: 'Shaken at the counter · ', head: 'The drinks', drinks: ['M1', 'M4', 'D1', 'D10', 'S5', 'S6'],
      say: 'Milk tea, taro, matcha and fruit teas, made at the counter. Add a bánh mì and lunch is done.',
      sub: { href: '#c-drinks', text: 'See every drink' }, act: 'Add a milk tea' },
    { key: 'tray', ar: 1.52, title: 'Office|trays', bg: '#E9D68A', ink: '#3F3410', hi: '#3F3410', 
      stamp: 'Buy five get one free · ', head: 'The tray', lines: ['Six bánh mì per tray', 'Buy five, the sixth is free', 'Mix the fillings', 'The counter confirms by phone'],
      price: 'From ' + P.money(P.TRAY_PRICE), say: 'Lunch for the whole floor. Tell us the headcount and the time.',
      link: { href: '#trays', text: 'Plan a tray' } }
  ];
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

  function panelHTML(p, idx) {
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
        '<div class="dish" style="--ar:' + p.ar + '"><div class="drop"><div class="par"><div class="bob" role="img" aria-label="Illustration of ' + plain(p.title) + '">' + window.PBM_ART[p.key]() + '</div></div></div><span class="shd"></span></div>' +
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

  // the dish leans a little toward the pointer
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var r = stage.getBoundingClientRect();
    stage.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
    stage.style.setProperty('--my', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
  });
  stage.addEventListener('pointerleave', function () { stage.style.setProperty('--mx', 0); stage.style.setProperty('--my', 0); });

  /* geometry: offset 0 is the wide centre panel, -1 and +1 are slivers, the rest wait off screen */
  function sideW() { return parseFloat(getComputedStyle(stage.parentNode).getPropertyValue('--side')) || 21; }
  function geo(off) {
    var s = sideW(), a = 100 - 2 * s;
    if (open && off === 0) return [0, 100];
    if (open) return off < 0 ? [-s - 2, s] : [102, s];
    if (off === 0) return [s, a];
    if (off === -1) return [0, s];
    if (off === 1) return [s + a, s];
    return off < 0 ? [-s - 1, s] : [101, s];
  }
  function setPos(el, off, jump) {
    var g = geo(off);
    if (jump) el.style.transition = 'none';
    el.style.left = g[0] + '%'; el.style.width = g[1] + '%';
    if (jump) { void el.offsetWidth; el.style.transition = ''; }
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
      else setPos(el, now, was === undefined);
      el._off = now;
      el.classList.toggle('is-on', now === 0);
      el.setAttribute('aria-hidden', now === 0 ? 'false' : 'true');
      el.querySelectorAll('.rv-btn').forEach(function (b) { b.tabIndex = now === 0 ? 0 : -1; });
    });
    dotEls.forEach(function (d, i) { d.setAttribute('aria-current', i === active ? 'true' : 'false'); });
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
  function next() { go(active + 1, 1); }
  function prev() { go(active - 1, -1); }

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
    if (g) { touched = true; var i = els.indexOf(g.parentNode); go(i, els[i]._off > 0 ? 1 : -1); }
  });
  dots.addEventListener('click', function (e) {
    var i = dotEls.indexOf(e.target); if (i < 0) return;
    touched = true; go(i, i > active ? 1 : -1);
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

  // gentle auto-advance until someone interacts
  function stop() { clearInterval(timer); timer = null; }
  function start() {
    if (reduce || timer) return;
    timer = setInterval(function () {
      if (touched || open || document.hidden || stage.matches(':hover')) return;
      next();
    }, 6500);
  }

  window.addEventListener('resize', sizePins);
  sizePins(); layout(0);

  /* ---------- opening act ----------
     wordmark rises and a baguette draws itself, then the card opens from the
     centre and the dishes drop in one after another */
  var show = stage.closest('.show'), intro = document.getElementById('intro'), ended = false, tids = [];
  function finish() {
    if (ended) return; ended = true;
    tids.forEach(clearTimeout);
    show.classList.remove('is-intro', 'intro-a', 'intro-b');
    show.classList.add('intro-done');
    if (intro) intro.setAttribute('hidden', '');
    els[active].classList.add('fresh');
    start();
  }
  if (!intro || reduce) { finish(); return; }
  intro.querySelector('.intro-wm').innerHTML = letters('Paris Bánh Mì');
  intro.querySelector('.intro-bread').innerHTML = window.PBM_ART.outline;
  els.forEach(function (el, i) { el.style.setProperty('--k', (els[i]._off + 1)); });
  requestAnimationFrame(function () { requestAnimationFrame(function () { show.classList.add('intro-a'); }); });
  tids.push(setTimeout(function () { show.classList.add('intro-b'); }, 1450));
  tids.push(setTimeout(function () { els[active].classList.add('fresh'); }, 2150));
  tids.push(setTimeout(finish, 3300));
  intro.addEventListener('click', finish);
  document.addEventListener('keydown', function once() { document.removeEventListener('keydown', once); if (!ended) finish(); });
})();
