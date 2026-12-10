/* Hero + opening act.
   1. Curtain: the wordmark rises and a baguette draws itself, then the curtain lifts.
   2. The hero builds in: headline lines slide up, the bánh mì springs out of the band, the badge spins in.
   3. Scrolling pulls the hero bánh mì apart (exploded view) while the type drifts away. */
(function () {
  var hero = document.getElementById('hero'), dish = document.getElementById('heroDish'), intro = document.getElementById('intro');
  if (!hero || !window.PBM_ART) return;
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the dish, drawn with its own gradient ids
  dish.innerHTML = '<div class="drp"><div class="bobh"><img class="hph hph-w" src="assets/img/grilled-pork-w.webp" alt="" fetchpriority="high"><img class="hph hph-x" src="assets/img/grilled-pork-x.webp" alt=""></div></div>';

  // headline lines get an inner span so they can slide up out of a mask
  hero.querySelectorAll('.hero-h .hl').forEach(function (l) { l.innerHTML = '<span class="hli">' + l.innerHTML + '</span>'; });

  // scalloped badge edge
  (function () {
    var d = '', i, steps = 240;
    for (i = 0; i <= steps; i++) {
      var t = i / steps * Math.PI * 2, r = 86 + 6 * Math.sin(t * 11);
      d += (i ? 'L' : 'M') + (100 + r * Math.cos(t)).toFixed(2) + ' ' + (100 + r * Math.sin(t)).toFixed(2);
    }
    var sc = hero.querySelector('.hb-scallop'); sc.setAttribute('d', d + 'Z');
    var ring = hero.querySelector('.hb-ring');
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('class', 'hb-ringg');
    ring.parentNode.insertBefore(g, ring); g.appendChild(ring);
  })();

  /* scroll: hero progress 0..1 drives the explode and the parallax */
  var ticking = false;
  function onScroll() {
    var h = hero.offsetHeight, p = Math.max(0, Math.min(1, window.scrollY / (h * .85)));
    var ex = p < .08 ? 0 : Math.min(1, (p - .08) / .6); ex = 1 - Math.pow(1 - ex, 3);
    hero.style.setProperty('--p', p.toFixed(4));
    dish.style.setProperty('--ex', ex.toFixed(4));
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onScroll(); }); } }, { passive: true });
  onScroll();

  /* opening act */
  var ended = false, tids = [];
  function lock(on) { root.style.overflow = on ? 'hidden' : ''; }
  function finish() {
    if (ended) return; ended = true;
    tids.forEach(clearTimeout);
    root.classList.add('intro-a', 'intro-b');
    hero.classList.add('in');
    lock(false);
    setTimeout(function () { if (intro) intro.setAttribute('hidden', ''); }, 1100);
  }
  if (!intro || reduce || window.scrollY > 40) { if (intro) intro.setAttribute('hidden', ''); hero.classList.add('in'); return; }

  var i = 0;
  intro.querySelector('.intro-wm').innerHTML = 'Paris Bánh Mì'.split(' ').map(function (w) {
    return '<span class="w">' + Array.from(w).map(function (ch) { return '<span class="c" style="--i:' + (i++) + '">' + ch + '</span>'; }).join('') + '</span>';
  }).join(' ');
  intro.querySelector('.intro-bread').innerHTML = window.PBM_ART.outline;
  lock(true);
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('intro-a'); }); });
  tids.push(setTimeout(function () { root.classList.add('intro-b'); }, 1700));
  tids.push(setTimeout(function () { hero.classList.add('in'); }, 1950));
  tids.push(setTimeout(function () { ended = true; lock(false); if (intro) intro.setAttribute('hidden', ''); }, 3000));
  intro.addEventListener('click', finish);
  document.addEventListener('keydown', function once() { document.removeEventListener('keydown', once); if (!ended) finish(); });
})();
