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

  var secs = document.querySelectorAll('.board,.trays,.story,.visit');
  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(secs, function (s) { s.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: '0px 0px -22% 0px' });
    Array.prototype.forEach.call(secs, function (s) { io.observe(s); });
  }

  // a live dot beside the open-now line, like the hero's
  var on = document.getElementById('openNow');
  if (on) on.classList.toggle('is-open', /^Open/.test(on.textContent));
})();
