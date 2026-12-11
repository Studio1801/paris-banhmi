/* Chat button and promo popup for the customer site.
   PLACEHOLDER: everything is driven by CONFIG below and saved in this browser only.
   To connect the dashboard later, replace loadConfig() with a fetch of its settings and
   sendChat() / saveSignup() with calls to its endpoints. Nothing here leaves the device. */
(function () {
  var CONFIG = {
    chat: { enabled: true, greeting: 'Hi! Questions about the menu, a tray or pickup? Send us a note.', hoursNote: 'We reply during opening hours.', quick: ['Is the shop open?', 'Do you cater?', 'Any gluten-free?'] },
    popup: {
      enabled: true,
      kick: 'Welcome', title: 'Your first order is 10% off', body: 'Join the list and we will send you the code, plus new dishes and tray deals now and then.',
      code: 'WELCOME10',          // PLACEHOLDER offer: shown after signup. Checkout does not take codes yet.
      cta: 'Get my code', skip: 'No thanks',
      image: 'assets/img/hero/banhmi.webp',
      delaySec: 5, scrollPct: 0,  // show after a delay, or after this much scroll (0 = off)
      frequencyDays: 7,           // how long to stay quiet after it has been seen
      startDate: '', endDate: ''  // optional 'YYYY-MM-DD' window
    }
  };
  function loadConfig() { return CONFIG; } // CONNECT LATER
  var C = loadConfig(), d = document, S = window.localStorage;
  function get(k, f) { try { return JSON.parse(S.getItem(k)) || f; } catch (e) { return f; } }
  function put(k, v) { try { S.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function el(html) { var t = d.createElement('div'); t.innerHTML = html.trim(); return t.firstChild; }
  var root = d.documentElement;

  /* ---------- chat ---------- */
  if (C.chat.enabled) {
    var msgs = get('pbm-chat', []);
    var box = el('<div class="eg-chat" id="egChat"><button class="eg-fab" type="button" aria-expanded="false" aria-controls="egPanel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Chat</span></button>' +
      '<section class="eg-panel" id="egPanel" role="dialog" aria-label="Chat with Paris Bánh Mì" hidden>' +
      '<header><div><b>Paris Bánh Mì</b><small>' + esc(C.chat.hoursNote) + '</small></div><button type="button" class="eg-x" aria-label="Close chat">×</button></header>' +
      '<div class="eg-log" id="egLog" aria-live="polite"></div>' +
      '<div class="eg-quick" id="egQuick"></div>' +
      '<form class="eg-form" id="egForm"><input id="egName" placeholder="Your name" autocomplete="given-name" aria-label="Your name"><div class="eg-row"><input id="egMsg" placeholder="Type a message" autocomplete="off" aria-label="Message"><button type="submit" aria-label="Send">→</button></div></form>' +
      '</section></div>');
    d.body.appendChild(box);
    var fab = box.querySelector('.eg-fab'), panel = box.querySelector('.eg-panel'), log = box.querySelector('#egLog'), form = box.querySelector('#egForm'), nm = box.querySelector('#egName'), mg = box.querySelector('#egMsg');
    nm.value = get('pbm-chat-name', '');
    if (nm.value) nm.hidden = true;
    var draw = function () {
      log.innerHTML = '<p class="eg-b eg-in">' + esc(C.chat.greeting) + '</p>' + msgs.map(function (m) { return '<p class="eg-b ' + (m.me ? 'eg-me' : 'eg-in') + '">' + esc(m.t) + '</p>'; }).join('');
      log.scrollTop = log.scrollHeight;
    };
    var qk = box.querySelector('#egQuick');
    qk.innerHTML = C.chat.quick.map(function (q) { return '<button type="button">' + esc(q) + '</button>'; }).join('');
    var open = function (on) {
      panel.hidden = !on; box.classList.toggle('open', on); fab.setAttribute('aria-expanded', on);
      if (on) { draw(); setTimeout(function () { (nm.hidden ? mg : nm).focus(); }, 60); }
    };
    // CONNECT LATER: post to the dashboard here
    var sendChat = function (text) {
      var name = nm.value.trim() || 'Guest'; put('pbm-chat-name', name); nm.hidden = true;
      msgs.push({ t: text, me: 1, name: name, at: Date.now() }); put('pbm-chat', msgs); draw();
      setTimeout(function () { msgs.push({ t: 'Thanks ' + name + '! The counter will reply here soon. For anything urgent, call (531) 350-6021.', me: 0, at: Date.now() }); put('pbm-chat', msgs); draw(); }, 900);
    };
    fab.addEventListener('click', function () { open(panel.hidden); });
    box.querySelector('.eg-x').addEventListener('click', function () { open(false); fab.focus(); });
    qk.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) sendChat(b.textContent); });
    form.addEventListener('submit', function (e) { e.preventDefault(); var t = mg.value.trim(); if (!t) return; mg.value = ''; sendChat(t); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) open(false); });
  }

  /* ---------- popup ---------- */
  var P = C.popup;
  if (P.enabled) {
    var today = new Date().toISOString().slice(0, 10);
    var inWindow = (!P.startDate || today >= P.startDate) && (!P.endDate || today <= P.endDate);
    var seen = get('pbm-popup-seen', 0), quiet = P.frequencyDays * 86400000;
    var query = /[?&]popup=1/.test(location.search); // add ?popup=1 to the address to preview it any time
    if (query || (inWindow && Date.now() - seen > quiet)) {
      var pop = el('<div class="eg-modal" id="egPop" hidden><div class="eg-scrim"></div><div class="eg-card" role="dialog" aria-modal="true" aria-labelledby="egPopH">' +
        '<button type="button" class="eg-x" aria-label="Close">×</button>' +
        '<div class="eg-art" aria-hidden="true"><span class="eg-arch"></span><img src="' + esc(P.image) + '" alt=""></div>' +
        '<div class="eg-copy"><p class="eg-kick">' + esc(P.kick) + '</p><h2 id="egPopH">' + esc(P.title) + '</h2><p class="eg-body">' + esc(P.body) + '</p>' +
        '<form class="eg-su" id="egSu"><input type="email" id="egMail" placeholder="Your email" autocomplete="email" required aria-label="Email"><button type="submit">' + esc(P.cta) + '</button></form>' +
        '<button type="button" class="eg-skip">' + esc(P.skip) + '</button>' +
        '<div class="eg-ok" id="egOk" role="status" hidden></div></div></div></div>');
      d.body.appendChild(pop);
      var shown = false, busy = function () { return root.classList.contains('ticket-lock') || (typeof panel !== 'undefined' && !panel.hidden) || !!d.querySelector('#intro:not([hidden])'); };
      var show = function () {
        if (shown) return; if (busy() && !query) { setTimeout(show, 2000); return; }
        shown = true; pop.hidden = false; requestAnimationFrame(function () { pop.classList.add('on'); pop.querySelector('input').focus({ preventScroll: true }); }); put('pbm-popup-seen', Date.now());
      };
      var hide = function () { pop.classList.remove('on'); setTimeout(function () { pop.hidden = true; }, 450); };
      pop.querySelector('.eg-x').addEventListener('click', hide);
      pop.querySelector('.eg-skip').addEventListener('click', hide);
      pop.querySelector('.eg-scrim').addEventListener('click', hide);
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop.classList.contains('on')) hide(); });
      // CONNECT LATER: send the email to the dashboard's list here
      pop.querySelector('#egSu').addEventListener('submit', function (e) {
        e.preventDefault(); var list = get('pbm-signups', []); list.push({ email: pop.querySelector('#egMail').value.trim(), at: Date.now() }); put('pbm-signups', list);
        this.hidden = true; pop.querySelector('.eg-skip').hidden = true; var ok = pop.querySelector('#egOk'); ok.hidden = false;
        ok.innerHTML = '<p>You are on the list. Thank you!</p>' + (P.code ? '<p class="eg-code">' + esc(P.code) + '</p><p class="eg-fine">Show this code at the counter.</p>' : '') + '<button type="button" class="eg-go">Start browsing</button>'; ok.querySelector('.eg-go').addEventListener('click', hide);
      });
      if (P.scrollPct > 0) {
        var onScroll = function () { var h = d.documentElement; if (h.scrollTop / (h.scrollHeight - innerHeight) * 100 >= P.scrollPct) { removeEventListener('scroll', onScroll); show(); } };
        addEventListener('scroll', onScroll, { passive: true });
      } else setTimeout(show, query ? 1200 : P.delaySec * 1000);
    }
  }
})();
