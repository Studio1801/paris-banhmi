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
