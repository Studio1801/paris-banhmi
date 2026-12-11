/* Shared popup markup, used by the website and by the dashboard preview. */
(function () {
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var GO = { menu: 'Our menu', trays: 'Catering form', none: 'Just close it', url: 'A link' };
  function html(p, live) {
    var email = p.kind === 'news';
    return '<div class="pp pp-' + esc(p.pos || 'center') + ' pp-' + esc(p.theme || 'paper') + (live ? ' pp-live' : '') + '" role="dialog" aria-label="' + esc(p.title) + '">' +
      (p.pos === 'center' ? '<div class="pp-scrim" data-pp-close></div>' : '') +
      '<div class="pp-card"><button type="button" class="pp-x" data-pp-close aria-label="Close">' +
      '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<div class="pp-copy"><h3>' + esc(p.title) + '</h3>' + (p.body ? '<p>' + esc(p.body) + '</p>' : '') + '</div>' +
      '<div class="pp-act">' +
      (p.code ? '<div class="pp-code"><span>' + esc(p.code) + '</span><button type="button" data-pp-copy="' + esc(p.code) + '">Copy</button></div>' : '') +
      (email ? '<form class="pp-form" data-pp-form><input type="email" required placeholder="Your email" aria-label="Email address" autocomplete="email"><button type="submit" class="pp-btn">' + esc(p.btn || 'Sign up') + '</button></form>' :
        (p.btn ? '<a class="pp-btn" href="' + esc(p.go === 'trays' ? '#trays' : p.go === 'url' ? (p.url || '#') : '#menu') + '" data-pp-go="' + esc(p.go || 'menu') + '">' + esc(p.btn) + '</a>' : '')) +
      '<button type="button" class="pp-no" data-pp-close>No thanks</button></div></div></div>';
  }
  window.PBMPOP = { html: html, GO: GO, esc: esc };
})();
