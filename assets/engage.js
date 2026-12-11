/* Dashboard: Chat with customers, and Popups. */
(function () {
  var P = window.PBM, U = window.PBMPOP, TZ = 'America/Chicago';
  var META = {
    chat: ['Chat', 'Talk to customers who message you from the website. Replies show up in their chat right away.'],
    popups: ['Popups', 'Offers, announcements and email signups that appear on your website. You choose when, how often and to whom.']
  };
  function $(q, r) { return (r || document).querySelector(q); }
  function esc(v) { return U.esc(v); }
  function toast(m) { var t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }
  function clock(ts) { return new Date(ts).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }); }
  function when(ts) { var d = Date.now() - ts; if (d < 60000) return 'now'; if (d < 3600000) return Math.round(d / 60000) + ' min'; if (d < 86400000) return clock(ts); if (d < 172800000) return 'Yesterday'; return new Date(ts).toLocaleDateString('en-US', { timeZone: TZ, month: 'short', day: 'numeric' }); }
  function first(n) { return String(n || '').trim().split(' ')[0] || 'there'; }
  var HUES = ['#1B3A8C', '#2F6A3E', '#9A5B1E', '#7A2E5C', '#3B5B66', '#8C2F2F'];
  function hue(n) { var h = 0; String(n).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; }); return HUES[h % HUES.length]; }
  function avatar(n) { return '<span class="av" style="background:' + hue(n) + '">' + esc((n || '?').trim().charAt(0).toUpperCase()) + '</span>'; }

  /* ---------- sample data ---------- */
  function seed(s) {
    if (s.engSeed) return s; var now = Date.now(), M = 60000;
    s.chatOn = true; s.chatGreeting = 'Hi, this is Paris Bánh Mì. Ask us anything about the menu, an order or catering.';
    s.chats = (s.chats || []).concat([
      { id: 'cs1', sample: true, name: 'Maria Lopez', phone: '402-555-0142', src: 'Website', unread: 2, at: now - 4 * M, custSeen: now - 3 * M, msgs: [
        { from: 'cust', t: 'Hi, do you have anything without pork? Ordering for 6 people.', at: now - 9 * M },
        { from: 'shop', t: 'Hi Maria. Yes, the chicken, tofu and the veggie bánh mì have no pork. The phở is beef.', at: now - 7 * M },
        { from: 'cust', t: 'Perfect. Can I get it ready by 12:15?', at: now - 5 * M },
        { from: 'cust', t: 'It is under Maria, 402 number', at: now - 4 * M }] },
      { id: 'cs2', sample: true, name: 'Devon', phone: '', src: 'Website', unread: 1, at: now - 52 * M, custSeen: now - 50 * M, msgs: [
        { from: 'cust', t: 'Are you open on Sunday?', at: now - 52 * M }] },
      { id: 'cs3', sample: true, name: 'Priya Shah', phone: '402-555-0188', src: 'Catering', unread: 0, at: now - 26 * 60 * M, custSeen: now - 25 * 60 * M, msgs: [
        { from: 'cust', t: 'Thanks for confirming the trays for Friday.', at: now - 27 * 60 * M },
        { from: 'shop', t: 'Our pleasure. We will have them ready at 11:00.', at: now - 26 * 60 * M }] }]);
    s.popups = (s.popups || []).concat([
      { id: 'pp1', name: 'Welcome offer', kind: 'discount', title: '10% off your first online order', body: 'Order directly from us and skip the app fees. Use this code at checkout or tell the counter.', code: 'WELCOME10', btn: 'See the menu', go: 'menu', url: '', theme: 'paper', pos: 'center', trig: { type: 'delay', sec: 8, pct: 50 }, freq: { type: 'once', days: 7 }, aud: 'new', start: '', end: '', on: true, stats: { shown: 412, clicks: 61, signups: 0 } },
      { id: 'pp2', name: 'Newsletter', kind: 'news', title: 'Get the weekly special first', body: 'One short email a week. New items, holiday hours, nothing else.', code: '', btn: 'Sign me up', go: 'none', url: '', theme: 'ink', pos: 'corner', trig: { type: 'scroll', sec: 5, pct: 60 }, freq: { type: 'days', days: 14 }, aud: 'all', start: '', end: '', on: true, stats: { shown: 268, clicks: 0, signups: 23 } },
      { id: 'pp3', name: 'Lunch combo bar', kind: 'promo', title: 'Lunch combo, $11.', body: 'Any bánh mì with a drink, weekdays until 2 PM.', code: '', btn: 'Order lunch', go: 'menu', url: '', theme: 'chili', pos: 'bar', trig: { type: 'delay', sec: 2, pct: 50 }, freq: { type: 'session', days: 1 }, aud: 'all', start: '', end: '', on: false, stats: { shown: 0, clicks: 0, signups: 0 } }]);
    s.subs = (s.subs || []); s.engSeed = true; return s;
  }
  function data() {
    var s = P.load(), dirty = false; if (!s.engSeed) { s = seed(s); dirty = true; }
    if (!s.orders.some(function (o) { return o.phone === '402-555-0142'; })) { s.orders.push({ no: 137, sample: true, name: 'Maria L.', phone: '402-555-0142', slot: 'Pickup', items: [{ id: 'B4', name: 'Shredded Chicken', qty: 2, price: 13.90 }, { id: 'D1', name: 'Paris by Night', qty: 1, price: 8.04 }], total: 35.84, status: 'done', at: Date.now() - 6 * 86400000 }); dirty = true; }
    if (dirty) P.save(s); return s;
  }

  /* ---------- CHAT ---------- */
  var cid = null, chatBuilt = false, lastUnread = null, resetTimer = null;
  var QUICK = ['Yes, we can do that.', 'Your order is ready.', 'Ten more minutes.', 'We open at 10 AM.', 'Thank you!'];
  function unreadN(s) { return (s.chats || []).reduce(function (n, c) { return n + (c.unread || 0); }, 0); }
  var sideFor = null;
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function chatShell(s) {
    $('#chatRoot').innerHTML = '<div class="stats band" id="chStats"></div>' +
      '<div class="chset"><label class="tg"><input type="checkbox" id="chOn"><i></i><span>Chat is on for your website</span></label><label class="chgreet"><span>First thing customers see</span><input id="chGreet" maxlength="160"></label></div>' +
      '<div class="chat"><aside class="chlist" id="chList" aria-label="Conversations"></aside><section class="chthread"><header id="chHead"></header><div class="chmsgs" id="chMsgs"></div>' +
      '<div class="chquick" id="chQuick"><span>Saved replies</span></div>' +
      '<form class="chform" id="chForm"><textarea id="chText" rows="1" placeholder="Write a reply" aria-label="Reply"></textarea><button class="b b-red" type="submit">Send</button></form></section><aside class="chside" id="chSide"></aside></div>';
    $('#chOn').checked = s.chatOn !== false; $('#chGreet').value = s.chatGreeting || '';
    $('#chQuick').insertAdjacentHTML('beforeend', QUICK.map(function (q) { return '<button type="button" data-eg="quick">' + esc(q) + '</button>'; }).join(''));
    chatBuilt = true;
  }
  function firstReply(chats) {
    var gaps = []; chats.forEach(function (c) { var f = c.msgs.filter(function (m) { return m.from === 'cust'; })[0], r = c.msgs.filter(function (m) { return m.from === 'shop'; })[0]; if (f && r && r.at > f.at) gaps.push(r.at - f.at); });
    if (!gaps.length) return 'None yet'; var m = Math.round(gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length / 60000); return (m || 1) + ' min';
  }
  function chatDraw(s) {
    if (!$('#chatRoot')) return; if (!chatBuilt) chatShell(s);
    var chats = (s.chats || []).slice().sort(function (a, b) { return b.at - a.at; });
    if (!cid || !chats.some(function (c) { return c.id === cid; })) cid = chats[0] && chats[0].id;
    var un = unreadN(s), week = chats.filter(function (c) { return Date.now() - c.at < 7 * 86400000; }).length;
    function st(l, v, sub, hot) { return '<div class="stat' + (hot ? ' hot' : '') + '"><span class="lbl">' + (hot ? '<i class="pip"></i>' : '') + l + '</span><span class="v">' + v + '</span><span class="sub">' + sub + '</span></div>'; }
    var waiting = chats.filter(function (c) { return c.unread; }).length;
    $('#chStats').innerHTML = st('Waiting on you', waiting, waiting ? un + (un === 1 ? ' new message' : ' new messages') : 'All answered', waiting > 0) + st('Conversations', chats.length, week + ' active this week') + st('Usual first reply', firstReply(chats), 'From their first message') + st('Chat on site', s.chatOn === false ? 'Hidden' : 'On', s.chatOn === false ? 'Customers cannot see it' : 'Bottom left of every page');
    $('#chList').innerHTML = chats.length ? chats.map(function (c) {
      var last = c.msgs[c.msgs.length - 1] || { t: '' };
      return '<button type="button" class="chrow' + (c.id === cid ? ' on' : '') + (c.unread ? ' new' : '') + '" data-eg="open" data-id="' + c.id + '"><span class="chtop"><b>' + esc(c.name) + '</b><time>' + when(c.at) + '</time></span>' +
        '<span class="chprev">' + (last.from === 'shop' ? '<em>You</em> ' : '') + esc(last.t) + '</span><span class="chtag">' + esc(c.src || 'Website') + (c.unread ? '<i>' + c.unread + ' new</i>' : '') + '</span></button>';
    }).join('') : '<p class="none">No chats yet. Messages from your website show up here.</p>';
    var c = chats.filter(function (x) { return x.id === cid; })[0];
    if (!c) { $('#chHead').innerHTML = ''; $('#chMsgs').innerHTML = '<p class="none">Pick a chat on the left.</p>'; $('#chSide').innerHTML = ''; return; }
    if (c.unread && tab() === 'chat') { c.unread = 0; P.save(s); return; }
    $('#chHead').innerHTML = '<div class="chwho"><b>' + esc(c.name) + '</b><small>' + esc(c.src || 'Website') + (c.phone ? ', ' + esc(c.phone) : ', no number yet') + (c.sample ? ', sample' : '') + '</small></div><span class="sp"></span>' +
      (c.phone ? '<a class="tl" href="sms:' + digits(c.phone) + '">Text instead</a><a class="tl" href="tel:' + digits(c.phone) + '">Call</a>' : '');
    var day = '', html = '';
    c.msgs.forEach(function (m) {
      var d = new Date(m.at).toLocaleDateString('en-US', { timeZone: TZ, weekday: 'long', month: 'short', day: 'numeric' });
      if (d !== day) { day = d; html += '<div class="chday"><span>' + d + '</span></div>'; }
      html += '<div class="chm ' + (m.from === 'shop' ? 'me' : 'them') + '"><small>' + (m.from === 'shop' ? 'You' : esc(first(c.name))) + ', ' + clock(m.at) + '</small><p>' + esc(m.t) + '</p></div>';
    });
    var box = $('#chMsgs'), atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 60 || box.dataset.id !== c.id;
    box.innerHTML = html; box.dataset.id = c.id; if (atEnd) box.scrollTop = box.scrollHeight;
    sideDraw(s, c);
  }
  function sideDraw(s, c) {
    var ds = digits(c.phone), orders = ds ? (s.orders || []).filter(function (o) { return digits(o.phone) === ds; }).sort(function (a, b) { return b.at - a.at; }) : [];
    var spent = orders.reduce(function (n, o) { return n + (o.total || 0); }, 0);
    var ol = orders.length ? orders.slice(0, 4).map(function (o) { return '<div class="so"><span><b>#' + o.no + '</b> ' + esc((o.items || []).map(function (i) { return i.qty + ' ' + i.name; }).join(', ')) + '</span><em>' + P.money(o.total || 0) + '</em><small>' + when(o.at) + ', ' + esc(o.status || '') + '</small></div>'; }).join('') : '<p class="fine">' + (ds ? 'No orders from this number yet.' : 'Add their number to see their orders.') + '</p>';
    var head = '<section><h5>Orders</h5>' + (orders.length ? '<p class="sum">' + orders.length + (orders.length === 1 ? ' order' : ' orders') + ', ' + P.money(spent) + ' in all</p>' : '') + '<div id="soList">' + ol + '</div></section>';
    if (sideFor !== c.id) {
      $('#chSide').innerHTML = '<section><h5>Who</h5><dl><div><dt>Name</dt><dd>' + esc(c.name) + '</dd></div><div><dt>Number</dt><dd>' + (c.phone ? esc(c.phone) : 'Not given') + '</dd></div><div><dt>Started</dt><dd>' + when(c.msgs[0] ? c.msgs[0].at : c.at) + '</dd></div></dl></section><div id="soWrap">' + head + '</div>' +
        '<section><h5>Private note</h5><textarea id="chNote" rows="3" placeholder="Only you can see this. Allergies, regular order, anything." data-id="' + c.id + '">' + esc(c.note || '') + '</textarea></section>';
      sideFor = c.id;
    } else $('#soWrap').innerHTML = head;
  }
  function tab() { var a = document.querySelector('.side [aria-current]'); return a ? a.getAttribute('data-tab') : ''; }
  function sendReply(txt) {
    var s = P.load(), c = (s.chats || []).filter(function (x) { return x.id === cid; })[0]; if (!c || !txt.trim()) return;
    c.msgs.push({ from: 'shop', t: txt.trim(), at: Date.now() }); c.at = Date.now(); c.unread = 0; P.save(s);
  }

  /* ---------- POPUPS ---------- */
  var edId = null, edBuilt = null;
  var KINDS = { discount: 'Discount', promo: 'Promotion', news: 'Newsletter', notice: 'Announcement' };
  var PRESET = {
    discount: { title: '10% off your next order', body: 'Show this code at the counter or use it online.', code: 'SAVE10', btn: 'See the menu', go: 'menu' },
    promo: { title: 'Today only', body: 'Add the details of your special here.', code: '', btn: 'Order now', go: 'menu' },
    news: { title: 'Get the weekly special first', body: 'One short email a week. No spam.', code: '', btn: 'Sign me up', go: 'none' },
    notice: { title: 'Holiday hours', body: 'We close at 3 PM on Christmas Eve and reopen on the 26th.', code: '', btn: '', go: 'none' }
  };
  function sumTrig(p) { var t = p.trig || {}; return t.type === 'exit' ? 'When they go to leave' : t.type === 'scroll' ? 'After they scroll ' + (t.pct || 50) + '%' : (t.sec ? 'After ' + t.sec + ' sec' : 'Right away'); }
  function sumFreq(p) { var f = p.freq || {}; return f.type === 'once' ? 'Only once per visitor' : f.type === 'session' ? 'Once per visit' : f.type === 'days' ? 'Every ' + (f.days || 1) + (f.days === 1 ? ' day' : ' days') : 'Every page load'; }
  function sumAud(p) { return p.aud === 'new' ? 'New visitors' : p.aud === 'return' ? 'Returning visitors' : 'Everyone'; }
  function rate(p) { var st = p.stats || {}; if (!st.shown) return 'Not shown yet'; var a = st.signups || st.clicks || 0; return st.shown + ' shown, ' + Math.round(a / st.shown * 100) + '% ' + (p.kind === 'news' ? 'signed up' : 'clicked'); }
  function popShell(s) {
    $('#popRoot').innerHTML = '<div class="stats band" id="popStats"></div><div class="sec-h"><h3>Your popups</h3><span class="sp"></span><button class="b b-red" type="button" data-eg="new">New popup</button></div><div class="pplist" id="popList"></div><div id="popEd"></div><div class="sec-h"><h3>Newsletter list</h3><span class="chip" id="subN"></span><span class="sp"></span><button class="mini" type="button" data-eg="csv">Download list</button></div><div id="subList"></div>';
  }
  function popDraw(s) {
    if (!$('#popRoot')) return; if (!$('#popStats')) popShell(s);
    var ps = s.popups || [], live = ps.filter(function (p) { return p.on; }).length, sh = 0, cl = 0, su = 0;
    ps.forEach(function (p) { var t = p.stats || {}; sh += t.shown || 0; cl += t.clicks || 0; su += t.signups || 0; });
    function st(l, v, sub, hot) { return '<div class="stat' + (hot ? ' hot' : '') + '"><span class="lbl">' + l + '</span><span class="v">' + v + '</span><span class="sub">' + sub + '</span></div>'; }
    $('#popStats').innerHTML = st('Live on your site', live, ps.length + ' made in all', live > 0) + st('Times shown', sh, 'All popups together') + st('Clicks', cl, sh ? Math.round(cl / sh * 100) + '% of views' : 'None yet') + st('Email signups', (s.subs || []).length, su + ' from popups');
    if (!edId || !ps.some(function (p) { return p.id === edId; })) edId = ps[0] && ps[0].id;
    $('#popList').innerHTML = ps.map(function (p) {
      return '<div class="ppitem' + (p.id === edId ? ' on' : '') + '"><button type="button" class="ppsel" data-eg="pick" data-id="' + p.id + '"><b>' + esc(p.name) + '</b><small>' + esc(KINDS[p.kind]) + ', ' + sumTrig(p).toLowerCase() + '</small><small>' + sumFreq(p) + ', ' + sumAud(p).toLowerCase() + '</small><em>' + rate(p) + '</em></button>' +
        '<label class="tg" title="' + (p.on ? 'Live' : 'Off') + '"><input type="checkbox" data-eg="toggle" data-id="' + p.id + '"' + (p.on ? ' checked' : '') + '><i></i><span>' + (p.on ? 'Live' : 'Off') + '</span></label></div>';
    }).join('') || '<p class="none card">No popups yet. Make your first one.</p>';
    if (edBuilt !== edId) edDraw(s);
    var subs = (s.subs || []).slice().reverse();
    $('#subN').textContent = subs.length; $('#subList').innerHTML = subs.length ? '<div class="sublist">' + subs.slice(0, 12).map(function (x) { return '<div><span>' + esc(x.email) + '</span><small>' + esc(x.src || '') + '</small><time>' + when(x.at) + '</time></div>'; }).join('') + '</div>' : '<p class="none card">No signups yet. Turn on the newsletter popup to collect emails.</p>';
  }
  function fld(l, inner, cls) { return '<label class="ef ' + (cls || '') + '"><span>' + l + '</span>' + inner + '</label>'; }
  function opt(v, cur, l) { return '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + l + '</option>'; }
  function seg(f, cur, o) { return '<div class="seg" role="radiogroup">' + o.map(function (x) { return '<button type="button" role="radio" aria-checked="' + (x[0] === cur) + '" data-eg="seg" data-f="' + f + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  function edDraw(s) {
    var p = (s.popups || []).filter(function (x) { return x.id === edId; })[0], root = $('#popEd'); edBuilt = edId; if (!p) { root.innerHTML = ''; return; }
    var t = p.trig || {}, f = p.freq || {};
    root.innerHTML = '<div class="ped"><div class="ped-f">' +
      '<div class="ped-h"><input class="ped-name" data-f="name" value="' + esc(p.name) + '" aria-label="Popup name" maxlength="40"><span class="sp"></span><button class="mini" type="button" data-eg="test">Preview on your site</button><button class="mini" type="button" data-eg="dup">Duplicate</button><button class="mini x" type="button" data-eg="del">Delete</button></div>' +
      '<h4>What it says</h4>' + fld('Type', seg('kind', p.kind, [['discount', 'Discount'], ['promo', 'Promotion'], ['news', 'Newsletter'], ['notice', 'Announcement']])) +
      fld('Headline', '<input data-f="title" maxlength="60" value="' + esc(p.title) + '">') + fld('Message', '<textarea data-f="body" rows="3" maxlength="200">' + esc(p.body) + '</textarea>') +
      '<div class="ef2">' + fld('Offer code (optional)', '<input data-f="code" maxlength="20" value="' + esc(p.code) + '" placeholder="No code">') + fld('Button text', '<input data-f="btn" maxlength="24" value="' + esc(p.btn) + '">') + '</div>' +
      fld('Button goes to', '<select data-f="go">' + opt('menu', p.go, 'The menu') + opt('trays', p.go, 'The catering form') + opt('none', p.go, 'Nowhere, just closes') + opt('url', p.go, 'A link I type') + '</select>', 'go-f') + fld('Link', '<input data-f="url" value="' + esc(p.url) + '" placeholder="https://">', 'url-f') +
      '<h4>How it looks</h4>' + fld('Style', seg('theme', p.theme, [['paper', 'Paper'], ['ink', 'Dark'], ['chili', 'Red'], ['blue', 'Blue']])) + fld('Where it appears', seg('pos', p.pos, [['center', 'Middle of the page'], ['corner', 'Bottom corner'], ['bar', 'Top bar']])) +
      '<h4>When it appears</h4>' + fld('Show it', '<select data-f="trig.type">' + opt('delay', t.type, 'After a delay') + opt('scroll', t.type, 'After they scroll') + opt('exit', t.type, 'When they go to leave the page') + '</select>') +
      fld('Wait', '<span class="rng"><input type="range" min="0" max="60" step="1" data-f="trig.sec" value="' + (t.sec || 0) + '"><b data-out="sec">' + (t.sec || 0) + ' sec</b></span>', 'sec-f') + fld('Scrolled down', '<span class="rng"><input type="range" min="10" max="90" step="5" data-f="trig.pct" value="' + (t.pct || 50) + '"><b data-out="pct">' + (t.pct || 50) + '%</b></span>', 'pct-f') +
      '<h4>How often and who sees it</h4>' + fld('How often', '<select data-f="freq.type">' + opt('always', f.type, 'Every page load') + opt('session', f.type, 'Once per visit') + opt('days', f.type, 'Once every few days') + opt('once', f.type, 'Only once per visitor') + '</select>') +
      fld('Days between', '<span class="rng"><input type="range" min="1" max="60" step="1" data-f="freq.days" value="' + (f.days || 7) + '"><b data-out="days">' + (f.days || 7) + ' days</b></span>', 'days-f') +
      fld('Who sees it', '<select data-f="aud">' + opt('all', p.aud, 'Everyone') + opt('new', p.aud, 'New visitors only') + opt('return', p.aud, 'Returning visitors only') + '</select>') +
      '<div class="ef2">' + fld('Starts (optional)', '<input type="date" data-f="start" value="' + esc(p.start) + '">') + fld('Ends (optional)', '<input type="date" data-f="end" value="' + esc(p.end) + '">') + '</div>' +
      '<p class="fine">Codes are shown to the customer and given at the counter or by phone. Checkout entry for codes is not connected yet.</p></div>' +
      '<div class="ped-p"><div class="ped-ph"><b>Preview</b><small id="pedSum"></small></div><div class="ppview" id="pedView"></div></div></div>';
    edCond(); edPrev();
  }
  function edCond() {
    var p = (P.load().popups || []).filter(function (x) { return x.id === edId; })[0]; if (!p) return; var r = $('#popEd');
    function sh(c, on) { var e = $(c, r); if (e) e.hidden = !on; }
    sh('.sec-f', p.trig.type === 'delay'); sh('.pct-f', p.trig.type === 'scroll'); sh('.days-f', p.freq.type === 'days'); sh('.url-f', p.go === 'url' && p.kind !== 'news'); sh('.go-f', p.kind !== 'news');
  }
  function edPrev() {
    var p = (P.load().popups || []).filter(function (x) { return x.id === edId; })[0]; if (!p || !$('#pedView')) return;
    $('#pedView').innerHTML = U.html(p, false); $('#pedSum').textContent = sumTrig(p) + '. ' + sumFreq(p) + '. ' + sumAud(p) + '.';
  }
  function setPath(o, path, v) { var k = path.split('.'); while (k.length > 1) { var n = k.shift(); o[n] = o[n] || {}; o = o[n]; } o[k[0]] = v; }
  function edit(path, v, rebuild) {
    var s = P.load(), p = (s.popups || []).filter(function (x) { return x.id === edId; })[0]; if (!p) return;
    setPath(p, path, v); if (path === 'kind') { var pr = PRESET[v]; ['title', 'body', 'code', 'btn', 'go'].forEach(function (k) { var stock = Object.keys(PRESET).some(function (x) { return PRESET[x][k] === p[k]; }); if (!p[k] || stock) p[k] = pr[k]; }); if (v === 'news') p.go = 'none'; }
    P.save(s); if (rebuild) { edBuilt = null; return; } edCond(); edPrev();
  }
  function newPopup() {
    var s = P.load(), pr = PRESET.promo, p = { id: 'pp' + Date.now(), name: 'New popup', kind: 'promo', title: pr.title, body: pr.body, code: '', btn: pr.btn, go: 'menu', url: '', theme: 'paper', pos: 'center', trig: { type: 'delay', sec: 5, pct: 50 }, freq: { type: 'session', days: 7 }, aud: 'all', start: '', end: '', on: false, stats: { shown: 0, clicks: 0, signups: 0 } };
    s.popups.push(p); edId = p.id; edBuilt = null; P.save(s);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-eg]'); if (!b || !b.closest('#p-chat,#p-popups')) return; var a = b.getAttribute('data-eg'), s;
    if (a === 'open') { cid = b.getAttribute('data-id'); s = P.load(); var c = s.chats.filter(function (x) { return x.id === cid; })[0]; if (c) c.unread = 0; P.save(s); return; }
    if (a === 'quick') { var ta = $('#chText'); ta.value = (ta.value ? ta.value + ' ' : '') + b.textContent; ta.focus(); return; }
    if (a === 'new') { newPopup(); return; }
    if (a === 'pick') { edId = b.getAttribute('data-id'); edBuilt = null; popDraw(P.load()); return; }
    if (a === 'seg') { edit(b.getAttribute('data-f'), b.getAttribute('data-v'), true); popDraw(P.load()); return; }
    if (a === 'test') { var w = open('index.html?popup=' + edId, '_blank'); if (!w) toast('Allow pop-ups to preview'); return; }
    if (a === 'dup') { s = P.load(); var p = s.popups.filter(function (x) { return x.id === edId; })[0]; var q = JSON.parse(JSON.stringify(p)); q.id = 'pp' + Date.now(); q.name = p.name + ' copy'; q.on = false; q.stats = { shown: 0, clicks: 0, signups: 0 }; s.popups.push(q); edId = q.id; edBuilt = null; P.save(s); toast('Copy made, it is off until you turn it on'); return; }
    if (a === 'del') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Click again'; setTimeout(function () { b.dataset.sure = ''; b.textContent = 'Delete'; }, 3000); return; } s = P.load(); s.popups = s.popups.filter(function (x) { return x.id !== edId; }); edId = null; edBuilt = null; P.save(s); return; }
    if (a === 'csv') { s = P.load(); var rows = ['email,signed_up,source'].concat((s.subs || []).map(function (x) { return [x.email, new Date(x.at).toISOString(), x.src || ''].join(','); })); var l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); l.download = 'newsletter-list.csv'; l.click(); return; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.id === 'chOn') { var s = P.load(); s.chatOn = t.checked; P.save(s); toast(t.checked ? 'Chat is on' : 'Chat is hidden on your website'); return; }
    if (t.getAttribute('data-eg') === 'toggle') { var s2 = P.load(), p = s2.popups.filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (p) { p.on = t.checked; P.save(s2); toast(p.on ? p.name + ' is live' : p.name + ' is off'); } return; }
    if (t.hasAttribute('data-f') && t.closest('#popEd') && (t.tagName === 'SELECT' || t.type === 'date')) { edit(t.getAttribute('data-f'), t.value, false); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.closest) return;
    if (t.id === 'chNote') { var sn = P.load(), cn = (sn.chats || []).filter(function (x) { return x.id === t.getAttribute('data-id'); })[0]; if (cn) { cn.note = t.value; P.save(sn); } return; }
    if (t.id === 'chGreet') { var s = P.load(); s.chatGreeting = t.value; P.save(s); return; }
    if (t.hasAttribute && t.hasAttribute('data-f') && t.closest('#popEd') && t.tagName !== 'SELECT' && t.type !== 'date') {
      var path = t.getAttribute('data-f'), v = t.type === 'range' ? +t.value : t.value; var o = t.parentNode.querySelector('[data-out]'); if (o) o.textContent = path === 'trig.pct' ? v + '%' : path === 'freq.days' ? v + (v === 1 ? ' day' : ' days') : v + ' sec';
      edit(path, v, false); if (path === 'name') popDrawList();
    }
  });
  function popDrawList() { var s = P.load(); var el = document.querySelector('.ppitem.on .ppsel b'); var p = s.popups.filter(function (x) { return x.id === edId; })[0]; if (el && p) el.textContent = p.name; }
  document.addEventListener('submit', function (e) { if (e.target.id === 'chForm') { e.preventDefault(); var ta = $('#chText'); sendReply(ta.value); ta.value = ''; } });
  document.addEventListener('keydown', function (e) { if (e.target.id === 'chText' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#chForm').requestSubmit(); } });

  function render(s0, tabName) {
    var s = data(), n = unreadN(s);
    var nb = $('#nChat'); if (nb) nb.textContent = n || '';
    if (lastUnread !== null && n > lastUnread) toast('New chat message'); lastUnread = n;
    if (tabName === 'chat') chatDraw(s); if (tabName === 'popups') popDraw(s);
  }
  window.PBMENG = { META: META, render: render };
})();
