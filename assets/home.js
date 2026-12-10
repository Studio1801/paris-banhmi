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

  // the menu sentence rises word by word
  Array.prototype.forEach.call(document.querySelectorAll('.menu-lede .w'), function (w, i) { w.style.setProperty('--i', i); });

  // category photos float up as each section arrives; the menu re-renders, so remember what was seen
  var seen = {}, items = document.getElementById('items');
  if (items) {
    var cio = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { seen[e.target.id] = 1; e.target.classList.add('seen'); cio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -15% 0px' }) : null;
    var watch = function () {
      Array.prototype.forEach.call(items.querySelectorAll('.cat-block'), function (b) {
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

  // a live dot beside the open-now line, like the hero's
  var on = document.getElementById('openNow');
  if (on) on.classList.toggle('is-open', /^Open/.test(on.textContent));
})();
