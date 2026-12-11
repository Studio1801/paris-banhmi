/* Dashboard: Website tab. Edits the words, hours and section switches that assets/content.js applies on the site. */
(function () {
  var P = window.PBM, C = window.PBM_CONTENT, root = document.getElementById('p-hours');
  if (!P || !C || !root) return;
  var $ = function (s) { return root.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], IDX = [1, 2, 3, 4, 5, 6, 0];
  var draft = null, dirty = false;

  function times(sel) {
    var o = ''; for (var h = 6; h <= 23.5; h += .5) o += '<option value="' + h + '"' + (h === sel ? ' selected' : '') + '>' + P.fmt(h * 60) + '</option>';
    return o;
  }
  function site(s) { s.site = s.site || {}; s.site.text = s.site.text || {}; s.site.show = s.site.show || {}; s.site.hours = s.site.hours || {}; return s.site; }

  function render() {
    var s = P.load(), st = site(s);
    draft = JSON.parse(JSON.stringify(st));
    var groups = {};
    C.FIELDS.forEach(function (f) { (groups[f.group] = groups[f.group] || []).push(f); });
    $('#wsFields').innerHTML = Object.keys(groups).map(function (g) {
      return '<div class="card pad ws-card"><h3>' + esc(g) + '</h3>' + groups[g].map(function (f) {
        var v = draft.text[f.key] || '', big = f.type === 'text';
        var input = big
          ? '<textarea rows="' + (f.def.length > 70 ? 3 : 2) + '" data-k="' + f.key + '" placeholder="' + esc(f.def) + '">' + esc(v) + '</textarea>'
          : '<input data-k="' + f.key + '" type="' + (f.type === 'url' ? 'url' : f.type === 'phone' ? 'tel' : 'text') + '" value="' + esc(v) + '" placeholder="' + esc(f.def) + '">';
        return '<label class="f ws-f"><span>' + esc(f.label) + (v ? '<em class="ws-ed">Edited</em><button type="button" class="ws-rs" data-reset="' + f.key + '">Reset</button>' : '') + '</span>' + input + (f.help ? '<small>' + esc(f.help) + '</small>' : '') + '</label>';
      }).join('') + '</div>';
    }).join('');
    $('#wsHours').innerHTML = IDX.map(function (d, i) {
      var h = (draft.hours[d] || P.HOURS[d]), closed = !!h[2];
      return '<div class="ws-h' + (closed ? ' off' : '') + '" data-d="' + d + '"><b>' + DAYS[i] + '</b>' +
        '<select data-h="open" aria-label="' + DAYS[i] + ' opens"' + (closed ? ' disabled' : '') + '>' + times(h[0]) + '</select><i>to</i>' +
        '<select data-h="close" aria-label="' + DAYS[i] + ' closes"' + (closed ? ' disabled' : '') + '>' + times(h[1]) + '</select>' +
        '<label class="tg ws-tg"><input type="checkbox" data-h="closed"' + (closed ? '' : ' checked') + '><i></i><span>' + (closed ? 'Closed' : 'Open') + '</span></label></div>';
    }).join('');
    $('#wsShow').innerHTML = C.SHOW.map(function (x) {
      var on = draft.show[x[0]] !== false;
      return '<div class="ws-sw"><span>' + esc(x[1]) + '</span><label class="tg"><input type="checkbox" data-show="' + x[0] + '"' + (on ? ' checked' : '') + '><i></i><span>' + (on ? 'Showing' : 'Hidden') + '</span></label></div>';
    }).join('');
    setDirty(false);
  }
  var frame = root.querySelector('#wsPv'), loaded = false, lastSel = null;
  function push(sel) { root.querySelectorAll('.pv-frame iframe').forEach(function (f) { try { if (f.contentWindow && f.contentWindow.PBM_PREVIEW) f.contentWindow.PBM_PREVIEW(draft, sel || null); } catch (e) {} }); }
  function loadFrame() { if (!frame.src) { root.addEventListener('load', function () { loaded = true; push(); }, true); frame.src = 'index.html?pv=1'; } }
  document.addEventListener('click', function (e) { if (e.target.closest('.side [data-tab="hours"]')) loadFrame(); });
  if (!root.hidden) loadFrame();
  new MutationObserver(function () { if (!root.hidden) loadFrame(); }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
  root.addEventListener('focusin', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-k'); if (!k) return;
    var f = C.FIELDS.filter(function (x) { return x.key === k; })[0]; if (!f) return;
    var sel = f.sel || (k === 'announce' ? '#annBar' : k === 'facebook' ? '.vinfo .vbtn-line' : k === 'revLink' ? '.tact' : null);
    if (k === 'phone') sel = '.vinfo a[href^="tel:"]';
    if (/^hero|introSub/.test(k)) sel = null;
    lastSel = sel; push(sel);
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-wpv]'); if (!b) return;
    root.querySelectorAll('[data-wpv]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    root.querySelector('#wsFrame').classList.toggle('desk', b.getAttribute('data-wpv') === 'desk');
  });
  function setDirty(d) { dirty = d; $('#wsSave').disabled = !d; $('#wsSt').textContent = d ? 'Unsaved changes' : ''; }

  root.addEventListener('input', function (e) {
    var k = e.target.getAttribute('data-k');
    if (k) { var v = e.target.value; if (v.trim()) draft.text[k] = v; else delete draft.text[k]; setDirty(true); clearTimeout(root.__t); root.__t = setTimeout(function () { push(null); }, 120); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target, row = t.closest('.ws-h');
    if (row) {
      var d = +row.getAttribute('data-d'), h = (draft.hours[d] || P.HOURS[d]).slice(0, 2), closed = row.querySelector('[data-h=closed]').checked === false;
      h[0] = +row.querySelector('[data-h=open]').value; h[1] = +row.querySelector('[data-h=close]').value;
      if (h[1] <= h[0]) { h[1] = Math.min(23.5, h[0] + 1); row.querySelector('[data-h=close]').value = h[1]; }
      draft.hours[d] = closed ? [h[0], h[1], 1] : h;
      row.classList.toggle('off', closed); row.querySelectorAll('select').forEach(function (s) { s.disabled = closed; });
      row.querySelector('.ws-tg span').textContent = closed ? 'Closed' : 'Open';
      setDirty(true); push('#hours');
    }
    var sh = t.getAttribute('data-show');
    if (sh) { draft.show[sh] = t.checked; t.parentNode.querySelector('span').textContent = t.checked ? 'Showing' : 'Hidden'; setDirty(true); push(sh === 'chatBtn' ? null : '#' + sh); }
  });
  root.addEventListener('click', function (e) {
    var r = e.target.closest('[data-reset]');
    if (r) { e.preventDefault(); var k = r.getAttribute('data-reset'), inp = root.querySelector('[data-k="' + k + '"]'); inp.value = ''; delete draft.text[k]; r.previousSibling && r.previousSibling.remove(); r.remove(); setDirty(true); push(null); }
  });
  $('#wsSave').addEventListener('click', function () {
    var s = P.load(); s.site = draft; P.save(s);
    render(); $('#wsSt').textContent = 'Saved. Your website is updated.';
    if (window.PBMToast) window.PBMToast('Website updated');
  });
  addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  render();
})();
