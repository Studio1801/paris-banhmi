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


  // big script titles: each letter hops in, like the menu's
  Array.prototype.forEach.call(document.querySelectorAll('[data-vt]'), function (h) {
    var i = 0, txt = h.textContent;
    h.setAttribute('aria-label', txt);
    h.innerHTML = txt.split(' ').map(function (w) {
      return '<span class="vw" aria-hidden="true">' + Array.from(w).map(function (c) { return '<span class="vc" style="--i:' + (i++) + '">' + c + '</span>'; }).join('') + '</span>';
    }).join(' ');
  });

  // category photos float up as each section arrives; the menu re-renders, so remember what was seen
  var seen = {}, items = document.getElementById('items');
  if (items) {
    var cio = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { seen[e.target.id] = 1; e.target.classList.add('seen'); cio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -15% 0px' }) : null;
    var watch = function () {
      Array.prototype.forEach.call(items.querySelectorAll('.cat-block'), function (b) {
        Array.prototype.forEach.call(b.querySelectorAll('.mr'), function (m, k) { m.style.setProperty('--k', Math.min(k, 6)); });
        if (seen[b.id] || !cio) b.classList.add('seen'); else cio.observe(b);
      });
    };
    new MutationObserver(watch).observe(items, { childList: true }); watch();
  }

  var secs = document.querySelectorAll('.board,.cater,.visit,.talk');
  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(secs, function (s) { s.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -22% 0px' });
    Array.prototype.forEach.call(secs, function (s) { io.observe(s); });
  }

  // where-we-are: today's row lights up, and the green starburst says whether we are open
  var P = window.PBM, on = document.getElementById('openNow');
  if (on) on.classList.toggle('is-open', /^Open/.test(on.textContent));
  if (P && P.nowParts) {
    var n = P.nowParts(), h = P.HOURS[n.day], isOpen = n.min >= h[0] * 60 && n.min < h[1] * 60;
    Array.prototype.forEach.call(document.querySelectorAll('#hours [data-d]'), function (r) {
      r.classList.toggle('today', (',' + r.getAttribute('data-d') + ',').indexOf(',' + n.day + ',') > -1);
    });
    var vo = document.getElementById('vOpen');
    if (vo) vo.innerHTML = isOpen ? 'Open<br>till ' + P.fmt(h[1] * 60).replace(':00', '') : 'Opens<br>' + P.fmt(P.HOURS[(n.min >= h[1] * 60 ? (n.day + 1) % 7 : n.day)][0] * 60).replace(':00', '');
  }
})();
