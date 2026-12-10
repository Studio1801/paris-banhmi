/* Homepage sections below the showcase: headlines rise letter by letter through a mask,
   and each panel's content and hairlines come in once it scrolls into view.
   Same motion language as the hero. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // split "Lunch for|the whole floor." into lines, words and letters
  Array.prototype.forEach.call(document.querySelectorAll('[data-split]'), function (h) {
    var i = 0;
    h.setAttribute('aria-label', h.textContent.replace(/\|/g, ' '));
    h.innerHTML = h.textContent.split('|').map(function (line) {
      return '<span class="ln" aria-hidden="true">' + line.trim().split(' ').map(function (w) {
        return '<span class="w">' + Array.from(w.normalize('NFC')).map(function (c) {
          return '<span class="c" style="--i:' + (i++) + '">' + c + '</span>';
        }).join('') + '</span>';
      }).join(' ') + '</span>';
    }).join('');
  });


  // category photos float up as each section arrives; the menu re-renders, so remember what was seen
  var seen = {}, items = document.getElementById('items');
  if (items) {
    var cio = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { seen[e.target.id] = 1; e.target.classList.add('seen'); cio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -15% 0px' }) : null;
    var watch = function () {
      Array.prototype.forEach.call(items.querySelectorAll('.cat-block'), function (b) {
        Array.prototype.forEach.call(b.querySelectorAll('.mi'), function (m, k) { m.style.setProperty('--k', Math.min(k, 6)); });
        if (seen[b.id] || !cio) b.classList.add('seen'); else cio.observe(b);
      });
    };
    new MutationObserver(watch).observe(items, { childList: true }); watch();
  }

  var secs = document.querySelectorAll('.board,.trays,.story,.visit');
  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(secs, function (s) { s.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -22% 0px' });
    Array.prototype.forEach.call(secs, function (s) { io.observe(s); });
  }

  // trays slider: the track fills to the value, and a notch marks every six people (one tray)
  var heads = document.getElementById('heads'), ticks = document.getElementById('rgTicks'), tt = document.getElementById('rgTrays');
  if (heads && ticks) {
    var min = +heads.min, max = +heads.max, last = 0;
    for (var v = 12; v < max; v += 6) ticks.insertAdjacentHTML('beforeend', '<i data-v="' + v + '" style="left:' + ((v - min) / (max - min) * 100) + '%"></i>');
    var sync = function () {
      var n = +heads.value, t = Math.ceil(n / 6);
      heads.parentNode.style.setProperty('--p', ((n - min) / (max - min) * 100) + '%');
      Array.prototype.forEach.call(ticks.children, function (i) { i.classList.toggle('on', +i.getAttribute('data-v') <= n); });
      if (tt) {
        tt.textContent = t + (t === 1 ? ' tray' : ' trays');
        if (last && t !== last) { tt.classList.remove('bump'); void tt.offsetWidth; tt.classList.add('bump'); }
      }
      last = t;
    };
    heads.addEventListener('input', sync); sync();
  }

  // tray table: one real tray per six people drops onto the table as the headcount changes
  var table = document.getElementById('tbTable');
  if (heads && table) {
    var MAX = Math.ceil(+heads.max / 6), shown = 0, price = 0, P = window.PBM;
    var rot = [-2.5, 1.8, -1, 2.6, -1.8, .8, -2.2, 1.4, -.6, 2.1, -1.4, 1, -2.8, .4, 1.9];
    for (var i = 0; i < MAX; i++) {
      var r = Math.floor(i / 3), c = i % 3;
      table.insertAdjacentHTML('beforeend', '<span class="tb-t" style="--c:' + c + ';--r:' + r + ';--o:' + (r % 2 ? 3 : 0) + '%;--rr:' + rot[i] + 'deg;z-index:' + (i + 1) + '"><img src="assets/img/tray-c.webp" alt="" loading="lazy" decoding="async"></span>');
    }
    var slots = Array.prototype.slice.call(table.children);
    var tot = document.getElementById('tbTotal'), tt2 = document.getElementById('tbTrays'), ts = document.getElementById('tbSand'), tf = document.getElementById('tbFree');
    var raf2 = 0;
    var roll = function (to) {
      var from = price, t0 = performance.now(); cancelAnimationFrame(raf2);
      var step = function (t) {
        var k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 3);
        price = from + (to - from) * e; tot.textContent = P.money(price);
        if (k < 1) raf2 = requestAnimationFrame(step); else price = to;
      };
      if (reduce) { price = to; tot.textContent = P.money(to); } else raf2 = requestAnimationFrame(step);
    };
    var lay = function () {
      var n = Math.ceil(+heads.value / 6);
      slots.forEach(function (s, i) {
        var on = i < n;
        if (on && !s.classList.contains('on')) s.style.setProperty('--dl', Math.max(0, i - shown) * 70 + 'ms');
        s.classList.toggle('on', on);
      });
      shown = n;
      tt2.textContent = n; ts.textContent = n * 6; tf.textContent = n;
      roll(n * P.TRAY_PRICE);
      Array.prototype.forEach.call(document.querySelectorAll('.rg-q button'), function (b) { b.classList.toggle('on', +b.getAttribute('data-h') === +heads.value); });
    };
    heads.addEventListener('input', lay);
    Array.prototype.forEach.call(document.querySelectorAll('.rg-q button'), function (b) {
      b.addEventListener('click', function () { heads.value = b.getAttribute('data-h'); heads.dispatchEvent(new Event('input', { bubbles: true })); });
    });
    // trays start dropping only once the section is on screen
    var started = false, go = function () { if (started) return; started = true; lay(); };
    if ('IntersectionObserver' in window && !reduce) {
      var tio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { setTimeout(go, 500); tio.disconnect(); } }, { rootMargin: '0px 0px -25% 0px' });
      tio.observe(table);
    } else go();
    heads.addEventListener('input', function () { started = true; });
  }

  // a live dot beside the open-now line, like the hero's
  var on = document.getElementById('openNow');
  if (on) on.classList.toggle('is-open', /^Open/.test(on.textContent));
})();
