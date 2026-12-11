/* Website words the owner can change from the dashboard's Website tab.
   Each field names where it lives on the site. Leaving a field empty keeps the original words.
   A new line in a field becomes a line break on the site. */
(function () {
  var F = [
    // group, key, label, selector on the site, default, type
    ['Top of the site', 'announce', 'Announcement bar', null, '', 'line', 'A thin bar across the very top. Leave empty to hide it.'],
    ['Top of the site', 'introSub', 'Opening tagline', '.intro-sub', 'Bánh mì, phở and bún in Lincoln', 'line'],
    ['Top of the site', 'heroPill', 'Pink sticker on the first slide', '.h-pill', 'Order ahead,\nskip the line', 'text'],
    ['Top of the site', 'heroHint', 'Hint under the plates', '.h-hint', 'Swipe for the favourites', 'line'],

    ['Menu section', 'menuSub', 'Line under the Menu title', '.mh-sub', 'Tap anything to add it.', 'line'],
    ['Menu section', 'menuPill', 'Pink sticker', '.stk-pink', 'Order ahead\nskip the line', 'text'],

    ['Catering section', 'catTitle', 'Title', '#cater-h', 'Catering', 'line'],
    ['Catering section', 'catLead', 'Big line', '.cbig', 'Buy five bánh mì, the sixth is on the house.', 'text'],
    ['Catering section', 'catS1t', 'Step 1, bold part', '.csteps li:nth-child(1) strong', 'Six to a tray.', 'line'],
    ['Catering section', 'catS1', 'Step 1, the rest', '.csteps li:nth-child(1) .sx', 'A tray is six sandwiches, mix and match from the menu.', 'line'],
    ['Catering section', 'catS2t', 'Step 2, bold part', '.csteps li:nth-child(2) strong', 'Tell us the headcount.', 'line'],
    ['Catering section', 'catS2', 'Step 2, the rest', '.csteps li:nth-child(2) .sx', 'We work out the trays and the time.', 'line'],
    ['Catering section', 'catS3t', 'Step 3, bold part', '.csteps li:nth-child(3) strong', 'We confirm by text or email.', 'line'],
    ['Catering section', 'catS3', 'Step 3, the rest', '.csteps li:nth-child(3) .sx', 'Pick up hot and fresh, or ask about delivery.', 'line'],
    ['Catering section', 'catStar', 'Green starburst', '.cstk-star b', 'Sixth\nfree', 'text'],

    ['Visit section', 'visTitle', 'Title', '#visit-h', 'Come by!', 'line'],
    ['Visit section', 'address', 'Address', '.vinfo .vb:first-child .vbig', '1701 Pine Lake Rd, Suite 7\nLincoln, NE 68512', 'text'],
    ['Visit section', 'phone', 'Phone number', '.vinfo a[href^="tel:"]', '(531) 350-6021', 'phone'],
    ['Visit section', 'facebook', 'Facebook link', null, 'https://www.facebook.com/parisbanhmi.lincoln/', 'url'],

    ['Reviews section', 'revTitle', 'Title', '#talk-h', 'Word on the street', 'line'],
    ['Reviews section', 'rev1', 'Review 1', '.tc:nth-child(1) blockquote', 'Crackly baguette, pickles that snap, and the pork is properly charred. Worth the drive.', 'text'],
    ['Reviews section', 'rev1by', 'Review 1, who said it', '.tc:nth-child(1) figcaption', 'Sample review · swap in a real one', 'line'],
    ['Reviews section', 'rev2', 'Review 2', '.tc:nth-child(2) blockquote', 'Got the phở on a freezing day. Rich broth, fast service. Already planning the next one.', 'text'],
    ['Reviews section', 'rev2by', 'Review 2, who said it', '.tc:nth-child(2) figcaption', 'Sample review · swap in a real one', 'line'],
    ['Reviews section', 'rev3', 'Review 3', '.tc:nth-child(3) blockquote', 'We ordered trays for the whole office. Everyone asked where it was from.', 'text'],
    ['Reviews section', 'rev3by', 'Review 3, who said it', '.tc:nth-child(3) figcaption', 'Sample review · swap in a real one', 'line'],
    ['Reviews section', 'revLink', 'Google reviews link', null, 'https://www.google.com/search?q=Paris+Banh+Mi+1701+Pine+Lake+Rd+Lincoln+NE+reviews', 'url'],

    ['Footer', 'credit', 'Small credit line', '.sf-bot .credit', 'Proposal by Studio 1801', 'line']
  ];
  var SHOW = [['catering', 'Catering section'], ['reviews', 'Reviews section'], ['chatBtn', 'Chat button']];
  var FIELDS = F.map(function (f) { return { group: f[0], key: f[1], label: f[2], sel: f[3], def: f[4], type: f[5], help: f[6] || '' }; });
  window.PBM_CONTENT = { FIELDS: FIELDS, SHOW: SHOW };

  if (document.querySelector('.side')) return; // the dashboard only needs the list
  var P = window.PBM; if (!P || !document.getElementById('top')) return;
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var html = function (v) { return esc(v).replace(/\n/g, '<br>'); };
  var days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], short = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var t = function (h) { return P.fmt(Math.round(h * 60)).replace(':00', ''); };

  function hourGroups() {
    var out = [], order = [1, 2, 3, 4, 5, 6, 0];
    order.forEach(function (d) {
      var h = P.HOURS[d], last = out[out.length - 1], k = h[2] ? 'closed' : h[0] + '-' + h[1];
      if (last && last.k === k) last.days.push(d); else out.push({ k: k, h: h, days: [d] });
    });
    return out.map(function (g) {
      var a = g.days[0], b = g.days[g.days.length - 1];
      return { days: g.days, name: g.days.length === 1 ? days[a] : days[a] + ' to ' + days[b], shortName: g.days.length === 1 ? days[a] : short[a] + ' to ' + short[b], text: g.h[2] ? 'Closed' : t(g.h[0]) + ' to ' + t(g.h[1]) };
    });
  }

  var first = true;
  var override = null;
  function apply() {
    var s = P.load(), site = override || s.site || {}, txt = site.text || {}, show = site.show || {};
    FIELDS.forEach(function (f) {
      var v = typeof txt[f.key] === 'string' && txt[f.key].trim() ? txt[f.key] : null;
      if (!f.sel) return;
      document.querySelectorAll(f.sel).forEach(function (el) {
        if (!el.hasAttribute('data-orig')) el.setAttribute('data-orig', el.innerHTML);
        if (el.hasAttribute('data-vt') && !first) return; // big hopping titles change on the next visit
        el.innerHTML = v === null ? el.getAttribute('data-orig') : html(v);
      });
    });
    var phone = (txt.phone || '').trim(), dig = phone.replace(/\D/g, '');
    if (dig.length >= 10) document.querySelectorAll('a[href^="tel:"]').forEach(function (a) { a.href = 'tel:+1' + dig.slice(-10); if (/^\(?\d/.test(a.textContent.trim())) a.textContent = phone; });
    if ((txt.facebook || '').trim()) document.querySelectorAll('a[href*="facebook.com"]').forEach(function (a) { a.href = txt.facebook.trim(); });
    if ((txt.revLink || '').trim()) document.querySelectorAll('.tact a').forEach(function (a) { a.href = txt.revLink.trim(); });
    if (txt.address && txt.address.trim()) { var f = document.querySelector('.sf-cols > div:first-child > p:not(.sf-h)'); if (f) f.innerHTML = html(txt.address.trim()); }

    // announcement bar
    var bar = document.getElementById('annBar'), a = (txt.announce || '').trim();
    if (a && !bar) { bar = document.createElement('div'); bar.id = 'annBar'; bar.className = 'ann'; document.body.insertBefore(bar, document.body.firstChild); }
    if (bar) { bar.hidden = !a; bar.textContent = a; document.documentElement.classList.toggle('has-ann', !!a); }

    // sections on and off
    var sec = { catering: document.getElementById('catering'), reviews: document.getElementById('reviews') };
    Object.keys(sec).forEach(function (k) {
      if (!sec[k]) return; var off = show[k] === false; sec[k].hidden = off;
      document.querySelectorAll('a[href="#' + k + '"]').forEach(function (l) { l.hidden = off; });
    });
    document.documentElement.classList.toggle('no-chat', show.chatBtn === false);

    // hours everywhere they are written out
    var g = hourGroups(), n = P.nowParts();
    var dl = document.getElementById('hours');
    if (dl) dl.innerHTML = g.map(function (x) { return '<div data-d="' + x.days.join(',') + '"' + (x.days.indexOf(n.day) > -1 ? ' class="today"' : '') + '><dt>' + x.name + '</dt><dd>' + x.text + '</dd></div>'; }).join('');
    var fh = document.querySelector('.sf-cols > div:nth-child(2) > p:not(.sf-h)');
    if (fh) fh.innerHTML = g.map(function (x) { return x.shortName + ', ' + x.text; }).join('<br>');
    first = false;
  }
  apply();
  // the dashboard preview passes unsaved edits here
  window.PBM_PREVIEW = function (draft, focusSel) {
    override = draft; first = true; apply();
    if (focusSel) { var el = document.querySelector(focusSel); if (el) { var r = el.getBoundingClientRect(); scrollTo({ top: Math.max(0, r.top + scrollY - innerHeight / 3), behavior: 'smooth' }); el.classList.remove('pv-hit'); void el.offsetWidth; el.classList.add('pv-hit'); } }
  };
  window.addEventListener('pbm:change', apply);
  window.addEventListener('storage', function (e) { if (e.key === P.KEY || !e.key) { P.load(); apply(); } });
})();
