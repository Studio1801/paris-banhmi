/* Paris Bánh Mì illustrations, drawn in code (no photos).
   Every dish is built from layers (<g class="ly">) so the Reveal can pull it apart:
   each layer carries --dx/--dy/--dr/--dl for its exploded position and delay. */
(function () {
  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  function ly(name, dy, dr, dl, inner, dx) {
    return '<g class="ly ly-' + name + '" style="--dy:' + dy + 'px;--dx:' + (dx || 0) + 'px;--dr:' + (dr || 0) + 'deg;--dl:' + (dl || 0) + 'ms">' + inner + '</g>';
  }

  /* shared bread gradients */
  function breadDefs(p) {
    return '<linearGradient id="' + p + 'cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7CB7A"/><stop offset=".42" stop-color="#E49A43"/><stop offset="1" stop-color="#B05C1C"/></linearGradient>' +
      '<linearGradient id="' + p + 'cb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9A44E"/><stop offset="1" stop-color="#9C4F17"/></linearGradient>' +
      '<linearGradient id="' + p + 'cm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1D2"/><stop offset="1" stop-color="#F0CF92"/></linearGradient>' +
      '<radialGradient id="' + p + 'hl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + p + 'pk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2763A"/><stop offset="1" stop-color="#7E3216"/></linearGradient>' +
      '<linearGradient id="' + p + 'bf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A4424"/><stop offset="1" stop-color="#3D190B"/></linearGradient>' +
      '<linearGradient id="' + p + 'cu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FAE4F"/><stop offset="1" stop-color="#386E2A"/></linearGradient>';
  }

  function topBread(p) {
    var slash = '', i;
    for (i = 0; i < 5; i++) {
      var cx = 150 + i * 85, cy = 80 + Math.pow((cx - 320) / 280, 2) * 34;
      slash += '<g transform="rotate(-20 ' + cx + ' ' + cy + ')"><ellipse cx="' + cx + '" cy="' + (cy + 3) + '" rx="34" ry="8" fill="#A8571B" opacity=".45"/><ellipse cx="' + cx + '" cy="' + cy + '" rx="32" ry="7" fill="#F9DA9B"/></g>';
    }
    return '<path d="M48 150C44 96 126 64 320 62C514 60 600 92 594 146C592 162 556 168 320 168C84 168 52 164 48 150Z" fill="url(#' + p + 'cr)"/>' + slash +
      '<ellipse cx="270" cy="80" rx="150" ry="13" fill="url(#' + p + 'hl)"/>' +
      '<path d="M64 157C150 168 492 168 578 156" stroke="#FBE6BA" stroke-width="8" fill="none" stroke-linecap="round"/>';
  }
  function bottomBread(p) {
    return '<path d="M48 230C46 208 90 202 320 202C550 202 594 208 592 230C590 260 548 276 320 276C92 276 50 260 48 230Z" fill="url(#' + p + 'cb)"/>' +
      '<path d="M60 214C76 204 124 202 320 202C516 202 566 204 580 214C560 224 516 226 320 226C124 226 80 224 60 214Z" fill="url(#' + p + 'cm)"/>' +
      '<path d="M84 262C170 272 470 272 556 262" stroke="#7E3A10" stroke-opacity=".3" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M76 212C160 206 480 206 566 212" stroke="#F2DFB4" stroke-width="5" fill="none" stroke-linecap="round"/>';
  }
  function cucumber(p) {
    return '<g transform="rotate(-2 180 198)"><rect x="26" y="190" width="300" height="18" rx="9" fill="url(#' + p + 'cu)"/><rect x="34" y="194" width="286" height="8" rx="4" fill="#D9EEB3"/></g>' +
      '<g transform="rotate(1.6 460 198)"><rect x="300" y="192" width="314" height="18" rx="9" fill="url(#' + p + 'cu)"/><rect x="308" y="196" width="298" height="8" rx="4" fill="#D9EEB3"/></g>';
  }
  function pork(p) {
    var r = rnd(7), s = '', i;
    for (i = 0; i < 12; i++) {
      var x = 64 + i * 44 + r() * 10, y = 170 + r() * 8, w = 58 + r() * 22, h = 26 + r() * 6, rot = -10 + r() * 20;
      var d = 'M' + (x - w / 2) + ' ' + (y + h * .6) + 'C' + (x - w / 2) + ' ' + y + ' ' + (x - w / 5) + ' ' + (y - 3) + ' ' + x + ' ' + (y + 2) +
        'C' + (x + w / 4) + ' ' + (y - 4) + ' ' + (x + w / 2) + ' ' + (y + 2) + ' ' + (x + w / 2) + ' ' + (y + h * .55) +
        'C' + (x + w / 2) + ' ' + (y + h) + ' ' + (x - w / 2) + ' ' + (y + h + 2) + ' ' + (x - w / 2) + ' ' + (y + h * .6) + 'Z';
      s += '<g transform="rotate(' + rot.toFixed(1) + ' ' + x + ' ' + y + ')"><path d="' + d + '" fill="url(#' + p + 'pk)"/>' +
        '<path d="M' + (x - w / 3) + ' ' + (y + 7) + 'l12 9M' + (x - 4) + ' ' + (y + 5) + 'l13 10M' + (x + w / 5) + ' ' + (y + 6) + 'l10 8" stroke="#3B1608" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>' +
        '<path d="M' + (x - w / 2 + 8) + ' ' + (y + 5) + 'Q' + x + ' ' + (y - 1) + ' ' + (x + w / 2 - 8) + ' ' + (y + 5) + '" stroke="#F3A86C" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/></g>';
    }
    return s;
  }
  function beef(p) {
    var r = rnd(19), s = '', i;
    for (i = 0; i < 13; i++) {
      var x = 60 + i * 40 + r() * 8, y = 184 + r() * 10;
      s += '<path d="M' + x + ' ' + y + 'c14 -12 28 8 44 -2s22 6 28 2" stroke="url(#' + p + 'bf)" stroke-width="15" fill="none" stroke-linecap="round"/>' +
        '<path d="M' + (x + 4) + ' ' + (y - 4) + 'c10 -6 18 2 26 -1" stroke="#B5683C" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>';
    }
    for (i = 0; i < 26; i++) s += '<ellipse cx="' + (70 + r() * 500).toFixed(0) + '" cy="' + (172 + r() * 22).toFixed(0) + '" rx="3.4" ry="1.8" fill="#FBEFD3"/>';
    for (i = 0; i < 9; i++) s += '<circle cx="' + (90 + r() * 460).toFixed(0) + '" cy="' + (168 + r() * 12).toFixed(0) + '" r="6.5" fill="none" stroke="#6DB04B" stroke-width="3.4"/>';
    return s;
  }
  function pickles() {
    var r = rnd(3), s = '', i;
    for (i = 0; i < 22; i++) {
      var x = 50 + r() * 510, y = 166 + r() * 16, len = 60 + r() * 80, c = (r() - .5) * 20;
      s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + 'q' + (len / 2).toFixed(0) + ' ' + c.toFixed(0) + ' ' + len.toFixed(0) + ' ' + (c / 2).toFixed(0) + '" stroke="#F0892B" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
    }
    for (i = 0; i < 12; i++) {
      var x2 = 60 + r() * 500, y2 = 168 + r() * 14, l2 = 50 + r() * 60, c2 = (r() - .5) * 16;
      var d = 'M' + x2.toFixed(0) + ' ' + y2.toFixed(0) + 'q' + (l2 / 2).toFixed(0) + ' ' + c2.toFixed(0) + ' ' + l2.toFixed(0) + ' ' + (c2 / 2).toFixed(0);
      s += '<path d="' + d + '" stroke="#E2CDA8" stroke-width="9" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="#FFFAF0" stroke-width="6" fill="none" stroke-linecap="round"/>';
    }
    // sticking out of the ends
    s += '<path d="M44 178q-24 -4 -36 8" stroke="#F0892B" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M598 174q24 -2 34 12" stroke="#F0892B" stroke-width="5.5" fill="none" stroke-linecap="round"/>';
    return s;
  }
  function leaf(x, y, sc, rot, dark) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + sc + ')"><path d="M0 0C-7-10-3-21 6-23C10-32 23-30 23-19C32-17 32-4 21 0C14 7 4 7 0 0Z" fill="' + (dark ? '#3B8437' : '#5AAE4A') + '"/><path d="M2-2C6-8 11-14 16-19" stroke="#B9E08F" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/></g>';
  }
  function herbs(withJalapeno) {
    var r = rnd(11), s = '', i;
    for (i = 0; i < 9; i++) {
      var x = 70 + i * 60 + r() * 16, y = 176 + r() * 6;
      s += '<path d="M' + x + ' ' + (y + 6) + 'q4 -16 ' + (r() * 16 - 8).toFixed(0) + ' -30" stroke="#6BA84A" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        leaf(x - 6, y - 14, .9 + r() * .4, -40 + r() * 80, i % 2) + leaf(x + 8, y - 6, .7 + r() * .3, 30 + r() * 60, !(i % 2));
    }
    if (withJalapeno) for (i = 0; i < 5; i++) {
      var jx = 110 + i * 96 + r() * 20, jy = 178 + r() * 6;
      s += '<g transform="rotate(' + (r() * 40 - 20).toFixed(0) + ' ' + jx + ' ' + jy + ')"><ellipse cx="' + jx + '" cy="' + jy + '" rx="15" ry="13" fill="#8CC85A" stroke="#2F6F25" stroke-width="4"/><circle cx="' + (jx - 4) + '" cy="' + (jy - 2) + '" r="2.4" fill="#F1F8D8"/><circle cx="' + (jx + 4) + '" cy="' + (jy + 2) + '" r="2.4" fill="#F1F8D8"/><circle cx="' + (jx + 3) + '" cy="' + (jy - 5) + '" r="2" fill="#F1F8D8"/></g>';
    }
    return s;
  }

  function sandwich(p, kind) {
    var meat = kind === 'beef' ? beef(p) : pork(p);
    return '<svg viewBox="0 0 640 320" class="art" aria-hidden="true"><defs>' + breadDefs(p) + '</defs><g transform="translate(0 -14) rotate(' + (kind === 'beef' ? 6 : -8) + ' 320 170)">' +
      ly('bot', 46, 2, 0, bottomBread(p)) +
      ly('cuc', 18, 0, 40, cucumber(p)) +
      ly('meat', -4, 0, 80, meat) +
      ly('pk', -32, -1, 120, pickles()) +
      ly('top', -110, -4, 200, topBread(p)) +
      ly('herb', -64, 0, 160, herbs(kind !== 'beef')) +
      '</g></svg>';
  }

  function cup(x, tilt, tea, teaDark, straw, label) {
    var X = function (n) { return x + n; };
    var body = 'M' + X(30) + ' 150L' + X(170) + ' 150L' + X(156) + ' 420Q' + X(155) + ' 434 ' + X(142) + ' 434L' + X(58) + ' 434Q' + X(45) + ' 434 ' + X(44) + ' 420Z';
    var pearls = '', r = rnd(x + 5), i;
    for (i = 0; i < 16; i++) {
      var px = X(58 + r() * 84), py = 404 + r() * 24;
      pearls += '<circle cx="' + px.toFixed(0) + '" cy="' + py.toFixed(0) + '" r="9.5" fill="#2A1810"/><circle cx="' + (px - 3).toFixed(0) + '" cy="' + (py - 3).toFixed(0) + '" r="2.6" fill="#fff" opacity=".45"/>';
    }
    var ice = '';
    for (i = 0; i < 3; i++) ice += '<rect x="' + X(60 + i * 30 + r() * 10).toFixed(0) + '" y="' + (190 + r() * 40).toFixed(0) + '" width="30" height="30" rx="7" fill="#fff" opacity=".28" transform="rotate(' + (r() * 30 - 15).toFixed(0) + ')" style="transform-box:fill-box;transform-origin:center"/>';
    var g = 'g' + x;
    return '<defs><linearGradient id="' + g + 't" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + tea + '"/><stop offset="1" stop-color="' + teaDark + '"/></linearGradient></defs>' +
      '<g transform="rotate(' + tilt + ' ' + X(100) + ' 300)">' +
      ly('straw', -96, 4, 160, '<rect x="' + X(108) + '" y="24" width="20" height="380" rx="10" fill="' + straw + '" transform="rotate(9 ' + X(118) + ' 200)"/><rect x="' + X(112) + '" y="28" width="5" height="370" rx="2.5" fill="#fff" opacity=".35" transform="rotate(9 ' + X(118) + ' 200)"/>') +
      ly('cup', 12, 0, 0,
        '<path d="' + body + '" fill="url(#' + g + 't)" opacity=".94"/>' +
        '<path d="M' + X(31) + ' 150L' + X(169) + ' 150L' + X(167) + ' 176Q' + X(100) + ' 186 ' + X(33) + ' 176Z" fill="#FFF3DE" opacity=".55"/>' + ice +
        '<path d="' + body + '" fill="#fff" fill-opacity=".06" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>' +
        '<path d="M' + X(44) + ' 168L' + X(56) + ' 410" stroke="#fff" stroke-opacity=".5" stroke-width="9" stroke-linecap="round"/>' +
        '<g transform="translate(' + X(100) + ' 300)"><circle r="36" fill="' + label + '"/><circle r="30" fill="none" stroke="#FFF4DC" stroke-width="1.6" opacity=".8"/>' +
        '<path d="M0-22L4 4L11 20H5L0 11L-5 20H-11L-4 4Z" fill="#FFF4DC"/><path d="M-6-4h12M-8 8h16" stroke="' + label + '" stroke-width="2.4"/></g>') +
      ly('pearls', -30, 0, 60, pearls) +
      ly('lid', -66, -6, 120, '<path d="M' + X(24) + ' 150Q' + X(100) + ' 84 ' + X(176) + ' 150Z" fill="#fff" fill-opacity=".45" stroke="#fff" stroke-width="3"/><rect x="' + X(18) + '" y="142" width="164" height="14" rx="7" fill="#F7F1E8"/><path d="M' + X(60) + ' 128Q' + X(80) + ' 112 ' + X(104) + ' 108" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>') +
      '</g>';
  }
  function drinks() {
    return '<svg viewBox="0 0 420 470" class="art" aria-hidden="true">' +
      cup(190, 7, '#CDB6EA', '#8E6CC1', '#D9372A', '#6C4AA3') +
      cup(30, -5, '#EBB77E', '#B06C31', '#1B3A8C', '#1B3A8C') + '</svg>';
  }

  function tray(p) {
    var mini = function (x, y, rot, s, dy, dx, dl) {
      return ly('b' + dl, dy, rot > 0 ? 4 : -4, dl, '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ') scale(' + s + ') translate(-320 -175)">' +
        bottomBread(p) + cucumber(p) + pork(p) + pickles() + topBread(p) + herbs(true) + '</g>', dx);
    };
    return '<svg viewBox="0 0 640 420" class="art" aria-hidden="true"><defs>' + breadDefs(p) +
      '<linearGradient id="' + p + 'kr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDB274"/><stop offset="1" stop-color="#A8783C"/></linearGradient></defs>' +
      ly('tray', 30, 0, 0, '<path d="M40 150L600 150L628 350Q630 372 608 372L32 372Q10 372 12 350Z" fill="url(#' + p + 'kr)"/>' +
        '<path d="M58 164L582 164L604 344L36 344Z" fill="#EFD3A3"/><path d="M70 176h500l18 156H52Z" fill="#FFF9EC"/>' +
        '<path d="M70 176h500" stroke="#E6D2AE" stroke-width="3" stroke-dasharray="10 8"/>') +
      mini(210, 214, -8, .5, -70, -26, 60) + mini(430, 210, -8, .5, -90, 26, 120) +
      mini(200, 292, -8, .5, -40, -40, 180) + mini(420, 288, -8, .5, -56, 34, 240) +
      ly('tag', -40, 10, 300, '<g transform="translate(560 140) rotate(12)"><circle r="40" fill="#14204A"/><circle r="33" fill="none" stroke="#F7F3C9" stroke-width="1.5" stroke-dasharray="3 4"/><text text-anchor="middle" y="9" font-family="Archivo Black,Arial Black,sans-serif" font-size="27" fill="#F7F3C9">×6</text></g>') +
      '</svg>';
  }

  window.PBM_ART = {
    'grilled-pork': function () { return sandwich('gp', 'pork'); },
    'bulgogi': function () { return sandwich('bg', 'beef'); },
    'milk-tea': drinks,
    'tray': function () { return tray('tr'); },
    sandwich: sandwich,
    // outline baguette for the opening act
    outline: '<svg viewBox="0 0 640 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" transform="rotate(-6 320 100)">' +
      '<path pathLength="1" d="M44 110C40 58 120 30 320 28C520 26 602 56 598 106C596 122 560 128 320 128C80 128 46 124 44 110Z"/>' +
      '<path pathLength="1" d="M48 140C46 120 90 126 320 126C550 126 594 120 592 140C590 166 548 184 320 184C92 184 50 166 48 140Z"/>' +
      '<path pathLength="1" d="M128 56l52 -18M214 46l52 -16M300 42l52 -14M386 44l52 -14M466 52l48 -14"/></g></svg>'
  };
})();
