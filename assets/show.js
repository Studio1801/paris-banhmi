/* Homepage showcase. Panels slide left and right as you scroll; opening a dish
   takes over the stage, springs it apart layer by layer and labels each part. */
(function () {
  var P = window.PBM, stage = document.getElementById('stage');
  if (!stage || !P) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var PANELS = [
    { key: 'hero', hero: true, title: 'Paris Bánh Mì', bg: '#F2E3CC', ink: '#B9431E' },
    { key: 'grilled-pork', photo: true, ar: 1.462, item: 'B2', title: 'Grilled pork|bánh mì', bg: '#F7C3CC', arch: '#E98699', arc: 'GRILLED PORK ✦ BÁNH MÌ THỊT NƯỚNG ✦ B2 ✦', ink: '#3B1A14',
      say: 'Char-grilled pork, cold pickles and a crust that shatters. The one Lincoln orders most.' },
    { key: 'pho', photo: true, ar: 1.685, item: 'P-DB', title: 'Beef|phở', bg: '#C6D5A9', arch: '#94B27A', arc: 'BEEF PHỞ ✦ PHỞ ĐẶC BIỆT ✦ SLOW BROTH ✦', ink: '#3B1A14',
      say: 'Slow beef broth, rare steak and meatballs, herbs and lime on the side. Cold outside, warm in here.' },
    { key: 'bulgogi', photo: true, ar: 1.461, item: 'B10', title: 'Korean beef|bulgogi', bg: '#F6AE6A', arch: '#DE7E37', arc: 'KOREAN BEEF ✦ BÁNH MÌ BULGOGI ✦ B10 ✦', ink: '#3B1A14',
      say: 'Sweet soy beef, bright pickles, fresh herbs. Seoul by way of Saigon.' },
    { key: 'bun', photo: true, ar: 1.7, item: 'V-TN', title: 'Grilled pork|bún', bg: '#F8D0B0', arch: '#EE9F78', arc: 'GRILLED PORK BÚN ✦ BÚN THỊT NƯỚNG ✦', ink: '#3B1A14',
      say: 'Cold vermicelli, char-grilled pork and crispy egg rolls, with nước chấm to pour over.' },
    { key: 'tray', photo: true, ar: 2.279, title: 'Office|trays', bg: '#E6B37C', arch: '#C98A4C', arc: 'OFFICE TRAYS ✦ SIX TO A TRAY ✦ SIXTH FREE ✦', ink: '#3B1A14',
      price: 'From ' + P.money(P.TRAY_PRICE), say: 'Lunch for the whole floor. Tell us the headcount and the time.',
      link: { href: '#catering', text: 'Plan a tray' } }
  ];
  // Layers cut from each 'opened up' photo, bottom to top. dx/dy (% of the dish box) and r/s/o
  // describe where each layer sits when the dish is closed; on Reveal they spring apart to 0.
  var LAYERS = {"grilled-pork": [{"dx": 2.9, "dy": 25.09, "r": -5, "d": 80, "f": "grilled-pork-Ltop.webp"}, {"dx": 1.1, "dy": 13.69, "r": -2, "d": 170, "f": "grilled-pork-Lherb.webp"}, {"dx": 0.72, "dy": 3.53, "r": 2, "d": 230, "f": "grilled-pork-Lpick.webp"}, {"dx": -0.78, "dy": -5.46, "r": -1.5, "d": 280, "f": "grilled-pork-Lmeat.webp"}, {"dx": -1.83, "dy": -13.74, "r": 1.5, "d": 300, "f": "grilled-pork-Lcuc.webp"}, {"dx": -2.11, "dy": -23.1, "r": 3, "d": 120, "f": "grilled-pork-Lbot.webp"}], "bulgogi": [{"dx": 3.65, "dy": 24.28, "r": -5, "d": 80, "f": "bulgogi-Ltop.webp"}, {"dx": 1.24, "dy": 13.35, "r": -2, "d": 170, "f": "bulgogi-Lherb.webp"}, {"dx": 0.34, "dy": 4.03, "r": 2, "d": 230, "f": "bulgogi-Lpick.webp"}, {"dx": -0.45, "dy": -5.25, "r": -1.5, "d": 280, "f": "bulgogi-Lmeat.webp"}, {"dx": -1.96, "dy": -13.9, "r": 1.5, "d": 300, "f": "bulgogi-Lcuc.webp"}, {"dx": -2.83, "dy": -22.51, "r": 3, "d": 120, "f": "bulgogi-Lbot.webp"}], "milk-tea": [{"dx": -24.16, "dy": 33.93, "r": -11, "d": 90, "f": "milk-tea-Lstraw.webp"}, {"dx": -24.06, "dy": 33.71, "r": -11, "d": 90, "f": "milk-tea-Lheart.webp"}, {"dx": 1.48, "dy": 32.2, "r": 0, "d": 170, "f": "milk-tea-Lpearls.webp", "s": 0.8, "o": 0}, {"dx": 0.01, "dy": 0.0, "r": 0, "d": 0, "f": "milk-tea-Lcup.webp"}, {"dx": 20.29, "dy": 38.0, "r": 13, "d": 0, "f": "milk-tea-Llid.webp"}], "tray": [{"dx": 0.0, "dy": 0.0, "r": 0, "d": 0, "f": "tray-Ltray.webp"}, {"dx": 12.46, "dy": -40.16, "r": -46, "d": 60, "f": "tray-Ls0.webp", "s": 0.99}, {"dx": 13.43, "dy": -2.48, "r": -53, "d": 130, "f": "tray-Ls1.webp", "s": 0.99}, {"dx": 14.97, "dy": 26.88, "r": -59, "d": 200, "f": "tray-Ls2.webp", "s": 0.99}, {"dx": 16.17, "dy": 54.24, "r": -65, "d": 270, "f": "tray-Ls3.webp", "s": 0.99}, {"dx": 16.69, "dy": 80.9, "r": -71, "d": 340, "f": "tray-Ls4.webp", "s": 0.99}, {"dx": 17.1, "dy": 109.31, "r": -78, "d": 410, "f": "tray-Ls5.webp", "s": 0.99}, {"dx": 0.0, "dy": 0.0, "r": 0, "d": 0, "f": "tray-Lfront.webp"}], "pho": [{"dx": 0.0, "dy": -0.0, "r": 0, "d": 0, "f": "pho-Lbowl.webp"}, {"dx": 12.18, "dy": 22.82, "r": 6, "d": 40, "f": "pho-Lspr.webp", "s": 0.52}, {"dx": 11.53, "dy": 39.77, "r": 3, "d": 110, "f": "pho-Lmeat.webp", "s": 0.5}, {"dx": -1.7, "dy": 30.02, "r": 4, "d": 180, "f": "pho-Lherb.webp", "s": 0.42}, {"dx": -17.46, "dy": 27.69, "r": -6, "d": 120, "f": "pho-Ljal.webp", "s": 0.42}, {"dx": -0.0, "dy": 0.05, "r": 0, "d": 0, "f": "pho-Lfront.webp"}], "bun": [{"dx": 0.0, "dy": 0.01, "r": 0, "d": 0, "f": "bun-Lbowl.webp"}, {"dx": 13.65, "dy": 18.38, "r": 5, "d": 40, "f": "bun-Lpork.webp", "s": 0.62}, {"dx": 1.69, "dy": 27.12, "r": 2, "d": 180, "f": "bun-Lnut.webp", "s": 0.42}, {"dx": -1.5, "dy": 38.82, "r": 1, "d": 110, "f": "bun-Lroll.webp", "s": 0.55}, {"dx": -6.7, "dy": 17.17, "r": -14, "d": 120, "f": "bun-Lpick.webp", "s": 0.5}, {"dx": 0.0, "dy": 0.05, "r": 0, "d": 0, "f": "bun-Lfront.webp"}]};
  // how the closed stack is scaled and centred so it fills the dish box like a whole photo would
  var CLOSED = {"grilled-pork": {"cs": 1.384, "ox": 2.69, "oy": 1.74}, "bulgogi": {"cs": 1.45, "ox": 3.23, "oy": 2.02}, "milk-tea": {"cs": 1.1, "ox": -7.32, "oy": -11.76}, "tray": {"cs": 2.197, "ox": 0.05, "oy": -16.26}, "pho": {"cs": 3.1, "ox": -0.03, "oy": -29.84}, "bun": {"cs": 2.45, "ox": 0.63, "oy": -24.73}};
  // Exploded-view callouts: where each layer sits once it has sprung open (% of the dish box)
  var CALLOUTS = {"grilled-pork": [{"f": "Ltop", "s": "l", "x": 23.4, "y": 14.2, "t": "Crackly baguette"}, {"f": "Lherb", "s": "r", "x": 64.7, "y": 30.3, "t": "Cilantro & jalapeño"}, {"f": "Lpick", "s": "l", "x": 33.0, "y": 44.3, "t": "Pickled daikon & carrot"}, {"f": "Lmeat", "s": "r", "x": 66.8, "y": 57.0, "t": "Char-grilled pork"}, {"f": "Lcuc", "s": "l", "x": 38.2, "y": 68.3, "t": "Cool cucumber"}, {"f": "Lbot", "s": "r", "x": 71.1, "y": 81.7, "t": "Mayo on the base"}], "bulgogi": [{"f": "Ltop", "s": "l", "x": 25.0, "y": 15.6, "t": "Crackly baguette"}, {"f": "Lherb", "s": "r", "x": 62.4, "y": 31.0, "t": "Cilantro & jalapeño"}, {"f": "Lpick", "s": "l", "x": 37.0, "y": 44.0, "t": "Pickled daikon & carrot"}, {"f": "Lmeat", "s": "r", "x": 61.7, "y": 57.0, "t": "Sweet soy beef"}, {"f": "Lcuc", "s": "l", "x": 42.7, "y": 69.2, "t": "Cool cucumber"}, {"f": "Lbot", "s": "r", "x": 65.7, "y": 81.4, "t": "Mayo on the base"}], "milk-tea": [{"f": "Llid", "s": "l", "x": 5.2, "y": 15.1, "t": "Sealed lid"}, {"f": "Lheart", "s": "r", "x": 96.8, "y": 3.8, "t": "Wide straw, for the pearls"}, {"f": "Lpearls", "s": "l", "x": 42.8, "y": 36.8, "t": "Tapioca pearls & ice"}, {"f": "Lcup", "s": "r", "x": 75.6, "y": 71.7, "t": "Milk tea, made at the counter"}], "tray": [{"f": "Ls0", "s": "c", "x": 8.3, "y": 49.2, "t": "Special combination"}, {"f": "Ls1", "s": "c", "x": 25.0, "y": 30.6, "t": "Grilled pork"}, {"f": "Ls2", "s": "c", "x": 41.6, "y": 19.6, "t": "Shredded chicken"}, {"f": "Ls3", "s": "c", "x": 58.3, "y": 20.4, "t": "Lemongrass beef"}, {"f": "Ls4", "s": "c", "x": 74.9, "y": 30.5, "t": "Korean bulgogi"}, {"f": "Ls5", "s": "c", "x": 91.6, "y": 48.8, "t": "Vegetarian, and it’s free"}], "pho": [{"f": "Lspr", "s": "l", "x": 4.2, "y": 52.4, "t": "Bean sprouts & onion"}, {"f": "Lmeat", "s": "l", "x": 20.4, "y": 18.5, "t": "Rare steak & meatballs"}, {"f": "Lherb", "s": "r", "x": 83.7, "y": 18.2, "t": "Thai basil & cilantro"}, {"f": "Ljal", "s": "r", "x": 97.3, "y": 52.5, "t": "Jalapeño & green onion"}, {"f": "Lbowl", "s": "r", "x": 64.8, "y": 70.9, "t": "Slow beef broth, rice noodles"}], "bun": [{"f": "Lpork", "s": "l", "x": 2.4, "y": 46.1, "t": "Char-grilled pork"}, {"f": "Lnut", "s": "l", "x": 20.9, "y": 12.4, "t": "Roasted peanuts & mint"}, {"f": "Lroll", "s": "r", "x": 82.4, "y": 13.4, "t": "Egg rolls & chả lụa"}, {"f": "Lpick", "s": "r", "x": 96.7, "y": 46.2, "t": "Pickled daikon & carrot"}, {"f": "Lbowl", "s": "l", "x": 30.3, "y": 64.3, "t": "Vermicelli & lettuce"}]};
  // full-resolution closed photos, placed where the closed stack sits (% of the dish box)
  var PHOTO = {"pho": {"l": 33.835, "t": 61.406, "w": 32.468, "h": 36.982}, "bun": {"l": 28.779, "t": 49.785, "w": 41.24, "h": 50.0}, "tray": {"l": 21.058, "t": 34.088, "w": 57.786, "h": 64.35}};
  var n = PANELS.length, active = 0, open = false, timer = null, touched = false;
  var d2 = function (x) { return (x < 10 ? '0' : '') + x; };

  function letters(text, from) {
    var i = from || 0;
    return text.split('|').map(function (line) {
      return line.split(' ').map(function (w) {
        return '<span class="w">' + Array.from(w.normalize('NFC')).map(function (ch) { return '<span class="c" style="--i:' + (i++) + '">' + ch + '</span>'; }).join('') + '</span>';
      }).join(' ');
    }).join('<br>');
  }
  function plain(t) { return t.replace('|', ' '); }

  function openLine() {
    if (!P.nowParts) return '';
    var t = P.nowParts(), h = P.HOURS[t.day], f = function (m) { return P.fmt(m).replace(':00', ''); };
    if (t.min >= h[0] * 60 && t.min < h[1] * 60) return '<i class="on"></i>Open now, until ' + f(h[1] * 60);
    return '<i></i>Closed now, opens ' + f(P.HOURS[t.min >= h[1] * 60 ? (t.day + 1) % 7 : t.day][0] * 60);
  }
  var STAR = '<svg viewBox="0 0 200 200" aria-hidden="true"><polygon points="200.0,100.0 181.9,118.7 190.1,143.4 165.7,152.4 162.3,178.2 136.4,175.7 122.3,197.5 100.0,184.0 77.7,197.5 63.6,175.7 37.7,178.2 34.3,152.4 9.9,143.4 18.1,118.7 0.0,100.0 18.1,81.3 9.9,56.6 34.3,47.6 37.7,21.8 63.6,24.3 77.7,2.5 100.0,16.0 122.3,2.5 136.4,24.3 162.3,21.8 165.7,47.6 190.1,56.6 181.9,81.3"/></svg>';
  // the arch: a semicircle on a block, with words running round its edge (drawn once, never animated per frame)
  function arch(id, words, color, ink) {
    return '<svg class="arch" viewBox="0 0 1000 760" aria-hidden="true" style="--ac:' + color + ';--at:' + ink + '">' +
      '<path class="arch-b" d="M0 760V500A500 500 0 0 1 1000 500V760Z"/>' +
      '<path id="arc-' + id + '" d="M76 500A424 424 0 0 1 924 500" fill="none"/>' +
      '<text class="arch-t"><textPath href="#arc-' + id + '" startOffset="50%" text-anchor="middle" textLength="1300" lengthAdjust="spacing">' + words + '</textPath></text>' +
    '</svg>';
  }
  function openShort() {
    if (!P.nowParts) return 'Open daily';
    var t = P.nowParts(), h = P.HOURS[t.day], f = function (m) { return P.fmt(m).replace(':00', ''); };
    if (t.min >= h[0] * 60 && t.min < h[1] * 60) return 'Open<br>till ' + f(h[1] * 60);
    return 'Opens<br>' + f(P.HOURS[t.min >= h[1] * 60 ? (t.day + 1) % 7 : t.day][0] * 60);
  }
  function plate(img, to, label, cls) {
    return '<button class="plate ' + cls + '" type="button" data-to="' + to + '" aria-label="' + label + '">' +
      '<img src="assets/img/hero/' + img + '.webp" alt="" decoding="async"><span class="plate-l">' + label + '</span></button>';
  }
  function heroHTML(p, idx) {
    return '<article class="pnl pnl-hero" id="pnl-hero" style="--bg:' + p.bg + ';--ink2:' + p.ink + '" aria-roledescription="slide" aria-label="' + (idx + 1) + ' of ' + n + ': Paris Bánh Mì Lincoln">' +
      '<div class="pin">' +
        '<h1 class="hero-wm" aria-label="Paris Bánh Mì, Lincoln"><span class="hw">' + letters('Paris|Bánh Mì').replace('<br>', ' <br>') + '</span><span class="hw-tm" aria-hidden="true">Lincoln, NE</span></h1>' +
        '<svg class="arch arch-hero" viewBox="0 0 1000 540" aria-hidden="true" style="--ac:#5B2A21;--at:#F08A3E">' +
          '<path class="arch-b" d="M0 540V430A500 410 0 0 1 1000 430V540Z"/>' +
          '<path id="arc-hero" d="M62 430A438 350 0 0 1 938 430" fill="none"/>' +
          '<text class="arch-t"><textPath href="#arc-hero" startOffset="50%" text-anchor="middle" textLength="1180" lengthAdjust="spacing">BÁNH MÌ ✦ PHỞ ✦ BÚN ✦ CORN DOGS ✦ MILK TEA ✦ COFFEE</textPath></text>' +
        '</svg>' +
        '<div class="plates">' + plate('pho', 2, 'Beef phở', 'pl-l') + plate('banhmi', 1, 'Grilled pork bánh mì', 'pl-c') + plate('bun', 4, 'Grilled pork bún', 'pl-r') + '</div>' +
        '<span class="hstk h-pill" aria-hidden="true">Order ahead,<br>skip the line</span>' +
        '<span class="hstk h-star" aria-hidden="true">' + STAR + '<b>' + openShort() + '</b></span>' +
        '<p class="h-hint" aria-hidden="true">Swipe for the favourites <i>→</i></p>' +
      '</div>' +
      '<button class="go" type="button" tabindex="-1" aria-label="Back to the start"></button>' +
    '</article>';
  }
  function endHTML() {
    return '<a class="pnl-end" href="#menu" aria-label="See the full menu">' +
      '<span class="end-t">That’s the<br>highlights.</span><span class="end-s">See the full menu ↓</span>' +
      '<img class="end-p end-p1" src="assets/img/hero/eggroll.webp" alt="" loading="lazy"><img class="end-p end-p2" src="assets/img/hero/corndog.webp" alt="" loading="lazy">' +
    '</a>';
  }

  function calloutsHTML(key) {
    var ly = {}; (LAYERS[key] || []).forEach(function (l) { ly[l.f.replace(key + '-', '').replace('.webp', '')] = l.d; });
    return '<div class="cos" aria-hidden="true">' + (CALLOUTS[key] || []).map(function (c, i) {
      var lbl = '<span class="co-t"><span><b>' + d2(i + 1) + '</b>' + c.t + '</span></span>';
      if (c.s === 'c' && i === (CALLOUTS[key].length - 1) && key === 'tray') lbl = '<span class="co-t co-free"><span><b>' + d2(i + 1) + '</b>' + c.t + '</span></span>';
      return '<span class="co co-' + c.s + '" style="--x:' + c.x + '%;--y:' + c.y + '%;--cd:' + ((ly[c.f] || 0) + 820) + 'ms">' +
        (c.s === 'c' ? lbl : c.s === 'l' ? lbl + '<i class="co-ln"></i><i class="co-dot"></i>' : '<i class="co-dot"></i><i class="co-ln"></i>' + lbl) + '</span>';
    }).join('') + '</div>';
  }

  function panelHTML(p, idx) {
    if (p.hero) return heroHTML(p, idx);
    var it = p.item ? P.item(p.item) : null;
    var price = p.price || (it ? '<span data-pid="' + it.id + '">' + P.money(it.price) + '</span>' : '');
    if (p.drinks) price = 'From ' + P.money(8.04);
    var action = p.link
      ? '<a class="btn btn-solid act" href="' + p.link.href + '" data-close><span>' + p.link.text + '</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg></a>'
      : '<button class="btn btn-solid act" type="button" data-add="' + p.item + '" data-added><span>' + (p.act || 'Add to order') + '</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12"/></svg></button>';
    var verb = p.drinks ? 'Open the cup' : p.key === 'tray' ? 'Unpack the tray' : (p.key === 'pho' || p.key === 'bun') ? 'Lift the toppings' : 'See inside';
    var meta = p.key === 'tray' ? 'Buy five, the sixth is free' : it.vi;
    return '<article class="pnl" id="pnl-' + p.key + '" style="--bg:' + p.bg + ';--ink2:' + p.ink + '" aria-roledescription="slide" aria-label="' + (idx + 1) + ' of ' + n + ': ' + plain(p.title) + '">' +
      '<div class="pin">' +
        arch(p.key, p.arc, p.arch, '#3B1A14') +
        '<h2 class="ttl" style="--sh:' + p.arch + '">' + letters(p.title) + '</h2>' +
        '<p class="kick">' + meta + '</p>' +
        '<span class="pstar" aria-hidden="true">' + STAR + '<b>' + (p.key === 'tray' ? 'From<br>' + P.money(P.TRAY_PRICE).replace('.00', '') : '<span data-pid="' + it.id + '">' + P.money(it.price) + '</span>') + '</b></span>' +
        '<div class="dish' + (p.photo ? ' has-c' : '') + (p.ar < .8 ? ' tall' : '') + '" data-dish role="img" aria-label="' + plain(p.title) + '" style="--ar:' + p.ar + '"><div class="drop" style="--cs:' + CLOSED[p.key].cs + ';--ox:' + CLOSED[p.key].ox + '%;--oy:' + CLOSED[p.key].oy + '%"><div class="bob">' +
          (p.photo ? '<img class="ph-c" src="assets/img/' + p.key + '-c.webp" alt="" decoding="async"' + (idx > 1 ? ' loading="lazy"' : '') + (PHOTO[p.key] ? ' style="inset:auto;left:' + PHOTO[p.key].l + '%;top:' + PHOTO[p.key].t + '%;width:' + PHOTO[p.key].w + '%;height:' + PHOTO[p.key].h + '%"' : '') + '>' : '') +
          '<div class="lys" aria-hidden="true">' + (LAYERS[p.key] || []).map(function (l) {
            return '<img class="ly" src="assets/img/' + l.f + '" alt="" decoding="async"' + (idx > 1 ? ' loading="lazy"' : '') + ' style="--dx:' + l.dx + '%;--dy:' + l.dy + '%;--r:' + l.r + 'deg;--d:' + l.d + 'ms;--s:' + (l.s || 1) + ';--o:' + (l.o === 0 ? 0 : 1) + (l.c ? ';--c:' + l.c + '%' : '') + '">';
          }).join('') + '</div>' +
        '</div></div><span class="shd"></span>' + calloutsHTML(p.key) + '</div>' +
        '<button class="rv-btn" type="button" data-reveal><i aria-hidden="true"></i><span>' + verb + '</span></button>' +
        '<div class="rv" aria-hidden="true">' +
          '<div class="rfoot">' +
            '<p class="say">' + p.say + '</p>' +
            '<ol class="parts">' + (CALLOUTS[p.key] || []).map(function (c) { return '<li>' + c.t + '</li>'; }).join('') + '</ol>' +
            '<div class="buy"><p class="px">' + price + '</p>' + action +
              (p.sub ? '<a class="sub" href="' + p.sub.href + '" data-close>' + p.sub.text + '</a>' : '<a class="sub" href="#menu" data-close>Full menu</a>') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<button class="go" type="button" tabindex="-1" aria-label="Show ' + plain(p.title) + '"></button>' +
    '</article>';
  }

  stage.insertAdjacentHTML('afterbegin', '<div class="track" id="track">' + PANELS.map(panelHTML).join('') + '</div>');
  var track = document.getElementById('track');
  var els = Array.prototype.slice.call(track.querySelectorAll('.pnl'));
  var dots = document.getElementById('dots'), live = document.getElementById('showLive');
  dots.innerHTML = PANELS.map(function (p, i) { return '<button type="button" aria-label="Show ' + plain(p.title) + '"><i></i></button>'; }).join('');
  var dotEls = Array.prototype.slice.call(dots.children);
  /* ---------- the strip ----------
     one track holds every panel; moving between them is a single transform on the track,
     so nothing is re-laid out while it slides. The section is one screen tall: scrolling
     the page always goes straight past it. */
  var drag = 0;
  function pw() { return parseFloat(getComputedStyle(stage).getPropertyValue('--pw')) || .6; }
  function widthOf(i) { var W = stage.clientWidth; return PANELS[i].hero ? W : Math.round(W * pw()); }
  function place(instant) {
    var W = stage.clientWidth, L = 0;
    for (var i = 0; i < active; i++) L += widthOf(i);
    var w = open ? W : widthOf(active), T = 0;
    for (var j = 0; j < els.length; j++) T += (j === active && open) ? W : widthOf(j);
    var tx = Math.min(0, -L + (W - w) / 2);
    if (!open) tx = Math.max(tx, Math.min(0, W - T)); // the last slide sits against the right edge, no empty gap
    tx += drag;
    if (instant) track.classList.add('jump');
    track.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
    if (instant) { void track.offsetWidth; track.classList.remove('jump'); }
  }
  function sizePins() {
    var W = stage.clientWidth;
    stage.style.setProperty('--aw', Math.round(W * pw()) + 'px');
    stage.style.setProperty('--W', W + 'px');
  }
  function layout() {
    els.forEach(function (el, i) {
      var on = i === active;
      el.classList.toggle('is-on', on);
      el.classList.toggle('is-past', i < active);
      el.setAttribute('aria-hidden', on ? 'false' : 'true');
      el.querySelectorAll('.rv-btn,.plate').forEach(function (b) { b.tabIndex = on ? 0 : -1; });
    });
    dotEls.forEach(function (d, i) { d.setAttribute('aria-current', i === active ? 'true' : 'false'); });
    stage.classList.toggle('at-hero', !!PANELS[active].hero);
    stage.classList.toggle('at-end', active === n - 1);
    place();
  }
  function go(to) {
    to = Math.max(0, Math.min(n - 1, to));
    if (open || to === active) { place(); return; }
    active = to;
    var el = els[active];
    el.classList.remove('fresh'); void el.offsetWidth; el.classList.add('fresh');
    layout();
    live.textContent = plain(PANELS[active].title);
  }
  function next() { go(active + 1); }
  function prev() { go(active - 1); }
  function scrollToIdx(i) { go(i); }

  function openGeo(el) {
    var d = el.querySelector('.dish'); if (!d) return;
    var W = stage.clientWidth, H = stage.clientHeight, t = el.querySelector('.ttl'), f = el.querySelector('.rfoot');
    if (W <= 760) { d.style.removeProperty('--os'); d.style.removeProperty('--top'); return; }
    var top = t.offsetTop + t.offsetHeight * .6 + 22, bot = H - (H - f.offsetTop) - 22;
    var cos = d.querySelector('.cos'), col = W > 1080 && cos ? parseFloat(getComputedStyle(cos).getPropertyValue('--col')) / 100 : .04;
    var os = Math.min((bot - top) * .98 / d.offsetHeight, (W - 72) / (d.offsetWidth * (1 + 2 * col)));
    d.style.setProperty('--os', os.toFixed(3));
    d.style.setProperty('--top', ((top + bot) / 2).toFixed(1) + 'px');
  }
  function reveal() {
    if (open) return;
    openGeo(els[active]);
    open = true; stop();
    stage.classList.add('open');
    var el = els[active];
    el.querySelector('.rv').setAttribute('aria-hidden', 'false');
    place();
    live.textContent = plain(PANELS[active].title) + ', opened';
    setTimeout(function () { var x = document.getElementById('showX'); if (x) x.focus({ preventScroll: true }); }, 50);
  }
  function close() {
    if (!open) return;
    open = false;
    stage.classList.remove('open');
    var el = els[active];
    el.querySelector('.rv').setAttribute('aria-hidden', 'true');
    place();
    var b = el.querySelector('.rv-btn'); if (b) b.focus({ preventScroll: true });
  }

  /* events */
  stage.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-reveal]')) { touched = true; reveal(); return; }
    if (t.closest('.pnl.is-on [data-dish]')) { open ? close() : reveal(); return; }
    if (t.closest('#showX')) { close(); return; }
    if (t.closest('[data-close]')) { close(); return; }
    var add = t.closest('[data-added]');
    if (add) {
      // site.js adds it to the ticket (it listens for [data-add]); show that it worked
      setTimeout(function () {
        add.classList.add('done'); add.textContent = 'Added. View ticket';
        add.removeAttribute('data-add');
        add.onclick = function () { close(); location.hash = '#menu'; document.getElementById('menu').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
      }, 0);
      return;
    }
    var pl = t.closest('.plate');
    if (pl) { go(+pl.getAttribute('data-to')); return; }
    if (t.closest('[data-prev]')) { prev(); return; }
    if (t.closest('[data-next]')) { next(); return; }
    var g = t.closest('.go');
    if (g) { touched = true; go(els.indexOf(g.parentNode)); }
  });
  dots.addEventListener('click', function (e) {
    var i = dotEls.indexOf(e.target.closest('button')); if (i < 0) return;
    touched = true; go(i);
  });
  stage.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { touched = true; next(); }
    else if (e.key === 'ArrowLeft') { touched = true; prev(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // horizontal trackpad swipe moves the strip; vertical scrolling is left alone
  var wheelLock = 0;
  stage.addEventListener('wheel', function (e) {
    if (open || Math.abs(e.deltaX) < 20 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (Date.now() < wheelLock) return;
    wheelLock = Date.now() + 650;
    e.deltaX > 0 ? next() : prev();
  }, { passive: false });

  // touch: the strip follows the finger sideways; an up/down swipe scrolls the page as normal
  var t0 = null;
  stage.addEventListener('touchstart', function (e) {
    if (open || e.touches.length > 1) return;
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), lock: null };
  }, { passive: true });
  stage.addEventListener('touchmove', function (e) {
    if (!t0) return;
    var dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y;
    if (!t0.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) t0.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (t0.lock !== 'x') return;
    var edge = (active === 0 && dx > 0) || (active === n - 1 && dx < 0);
    drag = edge ? dx * .25 : dx;
    track.classList.add('dragging'); place();
  }, { passive: true });
  stage.addEventListener('touchend', function () {
    if (!t0) return;
    var was = t0; t0 = null;
    if (was.lock !== 'x') return;
    var dx = drag, fast = Math.abs(dx) / Math.max(1, Date.now() - was.t) > .45;
    drag = 0; track.classList.remove('dragging');
    if (Math.abs(dx) > stage.clientWidth * .18 || (fast && Math.abs(dx) > 30)) dx < 0 ? next() : prev(); else place();
  });
  stage.addEventListener('touchcancel', function () { t0 = null; drag = 0; track.classList.remove('dragging'); place(); });

  function stop() {}
  window.PBM_SHOW = { go: go };
  // live menu prices from the dashboard
  window.addEventListener('pbm:change', function () { P.load(); Array.prototype.forEach.call(document.querySelectorAll('[data-pid]'), function (el) { var it = P.item(el.getAttribute('data-pid')); if (it) el.textContent = P.money(it.price); }); });

  var rz = 0;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(function () { sizePins(); if (open) openGeo(els[active]); place(true); });
  });
  sizePins(); layout(); place(true);

  /* ---------- opening act ----------
     a curtain: the wordmark rises, a baguette draws itself, then the curtain
     lifts and the panels slide in from the right */
  var root = document.documentElement, intro = document.getElementById('intro'), show = stage.closest('.show'), ended = false, tids = [];
  function lock(on) { root.style.overflow = on ? 'hidden' : ''; }
  function finish() {
    if (ended) return; ended = true;
    tids.forEach(clearTimeout);
    root.classList.add('intro-a', 'intro-b');
    show.classList.remove('is-intro');
    els[active].classList.add('fresh');
    lock(false);
    setTimeout(function () { if (intro) intro.setAttribute('hidden', ''); }, 1100);
  }
  if (!intro || reduce || window.scrollY > 40 || window.self !== window.top) { if (intro) intro.setAttribute('hidden', ''); show.classList.remove('is-intro'); els[active].classList.add('fresh'); return; }
  intro.querySelector('.intro-wm').innerHTML = letters('Paris Bánh Mì');
  lock(true);
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('intro-a'); }); });
  tids.push(setTimeout(function () { root.classList.add('intro-b'); }, 2000));
  tids.push(setTimeout(function () { show.classList.remove('is-intro'); }, 2150));
  tids.push(setTimeout(function () { els[active].classList.add('fresh'); }, 2800));
  tids.push(setTimeout(function () { ended = true; lock(false); if (intro) intro.setAttribute('hidden', ''); }, 3300));
  intro.addEventListener('click', finish);
  document.addEventListener('keydown', function once() { document.removeEventListener('keydown', once); if (!ended) finish(); });
})();
