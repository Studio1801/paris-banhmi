/* More owner sections, in the same spirit as the Don Jose panel:
   Reviews, Rewards, Gift cards, Marketing, Payments, Staff, Integrations, Settings.
   Rewards, Staff and Settings keep their state in the shared store; Settings
   switches delivery off on the website. Anything that needs an outside account
   says so plainly instead of pretending to work. */
(function () {
  var P = window.PBM, $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var money = function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); };
  var digits = function (s) { return String(s || '').replace(/\D/g, ''); };
  var LDAY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric' });
  var isToday = function (t) { return LDAY.format(new Date(t)) === LDAY.format(new Date()); };
  var SETUP = 'mailto:hello@1801.studio?subject=' + encodeURIComponent('Paris Bánh Mì owner panel setup');
  function stat(l, v, hot) { return '<div class="card stat' + (hot ? ' hot' : '') + '"><span class="lbl">' + l + '</span><span class="v' + (/^[A-Za-z]/.test(String(v)) ? ' sm' : '') + '">' + v + '</span></div>'; }
  function toggle(key, on, label, sub) { return '<label class="set-row"><span><b>' + label + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="tg"><input type="checkbox" data-more="' + key + '"' + (on ? ' checked' : '') + '></span></label>'; }
  function cfg(s) {
    s.more = s.more || {};
    var m = s.more;
    m.rewards = m.rewards || { on: true, need: 10, reward: 'A free bánh mì of their choice' };
    m.reviews = m.reviews || { ask: true, delay: 60 };
    m.gift = m.gift || { on: false, amounts: [25, 50, 100] };
    m.staff = m.staff || [{ name: 'Owner', role: 'Owner', you: true }];
    s.settings = s.settings || {};
    var st = s.settings;
    if (st.delivery == null) st.delivery = true;
    if (st.pickup == null) st.pickup = true;
    if (st.tax == null) st.tax = 7.25;
    if (st.alertEmail == null) st.alertEmail = '';
    if (st.alertPhone == null) st.alertPhone = '';
    return s;
  }
  function people(s) {
    var by = {};
    s.orders.filter(function (o) { return o.status !== 'canceled' && !o.test; }).forEach(function (o) {
      var k = digits(o.phone) || o.name.toLowerCase();
      var c = by[k] || (by[k] = { name: o.name, phone: o.phone, banhmi: 0, n: 0, spent: 0, last: 0, sample: o.sample, delivery: false });
      c.n++; c.spent += o.total; c.last = Math.max(c.last, o.at); if (o.type === 'delivery') c.delivery = true;
      o.items.forEach(function (l) { var it = P.item(l.id); if (it && it.cat === 'banhmi') c.banhmi += l.qty; });
    });
    return Object.keys(by).map(function (k) { return by[k]; });
  }

  var META = {
    reviews: ['Reviews', 'Ask happy customers for a Google review after they pick up.'],
    rewards: ['Rewards', 'A stamp card that lives in the customer’s phone number. No app, no plastic cards.'],
    gift: ['Gift cards', 'Sell digital gift cards on your website and check balances at the counter.'],
    marketing: ['Marketing', 'Text your regulars about specials, new items and slow days.'],
    payments: ['Payments', 'Card payments on your website and where the money goes.'],
    staff: ['Staff', 'Who can open this panel, and what each person can change.'],
    integrations: ['Integrations', 'The services this panel connects to.'],
    settings: ['Settings', 'How ordering works on your website, and where alerts go.']
  };

  function rewards(s) {
    var r = s.more.rewards, list = people(s).filter(function (c) { return c.phone; }).sort(function (a, b) { return b.banhmi - a.banhmi; });
    var earned = list.reduce(function (t, c) { return t + Math.floor(c.banhmi / r.need); }, 0);
    var close = list.filter(function (c) { return c.banhmi % r.need >= r.need - 2; }).length;
    return '<div class="stats">' + stat('Members', list.length) + stat('Free bánh mì earned', earned) + stat('One or two away', close) + stat('Program', r.on ? 'On' : 'Off') + '</div>' +
      '<div class="two"><div class="card pad"><h3>How it works</h3>' +
        toggle('rewards.on', r.on, 'Rewards program', 'Customers collect a stamp for every bánh mì, matched by phone number.') +
        '<div class="set-row"><span><b>Stamps for a reward</b><small>Bánh mì bought before one is free</small></span><span class="step"><button type="button" data-rw="-1" aria-label="Fewer">−</button><output>' + r.need + '</output><button type="button" data-rw="1" aria-label="More">+</button></span></div>' +
        '<label class="f" style="margin-top:14px"><span>The reward</span><input data-more-text="rewards.reward" value="' + esc(r.reward) + '"></label>' +
        '<div class="stamp-card"><b>Paris Bánh Mì stamp card</b><div class="stamps">' + Array.apply(null, Array(r.need)).map(function (x, i) { return '<i class="' + (i < 6 ? 'on' : '') + '">' + (i === r.need - 1 ? 'Free' : '') + '</i>'; }).join('') + '</div><small>What a customer with 6 stamps sees on their receipt</small></div>' +
      '</div><div class="card list"><div class="row ohead2"><b>Members</b><span class="s">Sorted by bánh mì bought</span></div>' +
        (list.length ? list.slice(0, 12).map(function (c) {
          var have = c.banhmi % r.need;
          return '<div class="row"><div><div class="t">' + esc(c.name) + (c.sample ? ' <span class="chip s">Sample</span>' : '') + '</div><div class="s">' + esc(c.phone) + ', ' + c.banhmi + ' bánh mì, ' + Math.floor(c.banhmi / r.need) + ' free earned</div><div class="meter mm"><i style="width:' + have / r.need * 100 + '%"></i></div></div><div class="acts"><span class="chip ' + (have >= r.need - 2 ? 'a' : 's') + '">' + (r.need - have) + ' to go</span></div></div>';
        }).join('') : '<p class="none">Members appear after their first order.</p>') + '</div></div>';
  }

  function reviews(s) {
    var r = s.more.reviews;
    var due = s.orders.filter(function (o) { return o.status === 'done' && o.phone && isToday(o.at) && !o.test; }).slice(0, 8);
    return '<div class="stats">' + stat('Google rating', 'Not connected') + stat('Review requests today', r.ask ? due.length : 0) + stat('Ask after', r.delay + ' min') + '</div>' +
      '<div class="two"><div class="card pad"><h3>Google Business Profile</h3><p class="s big-s">Connect your profile to see your rating and new reviews here, and reply to them without leaving this panel.</p><a class="b b-ink" href="' + SETUP + '">Ask Studio 1801 to connect it</a></div>' +
      '<div class="card pad"><h3>Ask for a review</h3>' + toggle('reviews.ask', r.ask, 'Text a review link after pickup', 'Sent once per customer, never to someone who complained.') +
        '<div class="set-row"><span><b>Wait before asking</b></span><select data-more-sel="reviews.delay">' + [30, 60, 120, 240].map(function (m) { return '<option value="' + m + '"' + (m === r.delay ? ' selected' : '') + '>' + (m < 60 ? m + ' minutes' : m / 60 + (m === 60 ? ' hour' : ' hours')) + '</option>'; }).join('') + '</select></div>' +
        '<div class="bubble">Thanks for coming to Paris Bánh Mì today! If you enjoyed it, a quick Google review helps us a lot: [your review link]</div></div></div>' +
      '<div class="sec-h"><h3>Who gets asked today</h3><span class="cnt">' + (r.ask ? due.length : 0) + '</span></div><div class="card list">' +
        (r.ask && due.length ? due.map(function (o) { return '<div class="row"><div><div class="t">' + esc(o.name) + '</div><div class="s">' + esc(o.phone) + ', order #' + o.no + '</div></div><div class="acts"><span class="chip s">Texts at launch</span></div></div>'; }).join('') : '<p class="none">' + (r.ask ? 'Customers show here after they pick up.' : 'Review requests are off.') + '</p>') + '</div>';
  }

  function gift(s) {
    var g = s.more.gift;
    return '<div class="stats">' + stat('Sold', '$0.00') + stat('Still to spend', '$0.00') + stat('Redeemed', '$0.00') + stat('On your website', g.on ? 'On' : 'Off') + '</div>' +
      '<div class="two"><div class="card pad"><h3>Selling gift cards</h3>' + toggle('gift.on', g.on, 'Sell gift cards on the website', 'Needs card payments switched on first (see Payments).') +
        '<div class="set-row"><span><b>Amounts offered</b></span><span class="amts">' + g.amounts.map(function (a) { return '<span class="chip s">$' + a + '</span>'; }).join('') + '</span></div>' +
        '<div class="gc"><span>Paris Bánh Mì</span><b>$50</b><small>Gift card, Lincoln store</small></div></div>' +
      '<div class="card pad"><h3>Check a balance</h3><label class="f"><span>Gift card code</span><input id="gcCode" placeholder="PBM-XXXX-XXXX" autocomplete="off"></label><button class="b b-ink" type="button" id="gcCheck">Check balance</button><p class="msg" id="gcMsg"></p></div></div>';
  }

  function marketing(s) {
    var all = people(s).filter(function (c) { return c.phone; });
    var month = all.filter(function (c) { return Date.now() - c.last > 30 * 864e5; }), dl = all.filter(function (c) { return c.delivery; });
    return '<div class="stats">' + stat('Customers with a phone', all.length) + stat('Not back in 30 days', month.length) + stat('Ordered delivery', dl.length) + '</div>' +
      '<div class="two"><div class="card pad"><h3>New text message</h3>' +
        '<label class="f"><span>Send to</span><select id="mkTo"><option value="' + all.length + '">Everyone (' + all.length + ')</option><option value="' + month.length + '">Not back in 30 days (' + month.length + ')</option><option value="' + dl.length + '">Delivery customers (' + dl.length + ')</option></select></label>' +
        '<label class="f"><span>Message</span><textarea id="mkMsg" rows="4" maxlength="300">Paris Bánh Mì: 2 grilled pork bánh mì + 2 milk teas for $40 this Friday only. Order ahead at our website. Reply STOP to opt out.</textarea></label>' +
        '<p class="s" id="mkCount"></p><button class="b b-red" type="button" disabled>Send text</button><p class="fine">Texting turns on at launch. Customers must agree to marketing texts when they order, and every message includes how to opt out.</p></div>' +
      '<div class="card pad"><h3>Preview</h3><div class="phone-mini"><div class="bubble in" id="mkPrev"></div></div></div></div>';
  }

  function payments(s) {
    var today = s.orders.filter(function (o) { return isToday(o.at) && o.status !== 'canceled'; });
    var pay = today.reduce(function (t, o) { return t + o.total; }, 0), fees = (s.deliveries || []).filter(function (d) { return isToday(d.at) && !d.sample && d.status !== 'canceled'; }).reduce(function (t, d) { return t + (d.feeCents || 0); }, 0) / 100;
    return '<div class="stats">' + stat('Paid at the counter today', money(pay)) + stat('Paid online today', '$0.00') + stat('Uber delivery fees today', money(fees)) + stat('Card payments', 'Not set up') + '</div>' +
      '<div class="two"><div class="card pad"><h3>Take cards on your website</h3><p class="s big-s">Right now customers pay at pickup. Card payments go through your own account, so the money lands in your bank, usually within two business days, and the processor charges its own fee.</p>' +
        '<div class="kv"><div><span>Processor</span><b>Not connected</b></div><div><span>Payouts</span><b>Not connected</b></div><div><span>Tips at checkout</span><b>Off</b></div></div><a class="b b-ink" href="' + SETUP + '" style="margin-top:16px">Set up card payments</a></div>' +
      '<div class="card pad"><h3>Sales tax</h3><div class="kv"><div><span>Rate used on receipts</span><b>' + s.settings.tax.toFixed(2) + '%</b></div><div><span>Change it in</span><b>Settings</b></div></div><p class="fine">Confirm the rate with your accountant before launch.</p></div></div>';
  }

  var ROLES = { Owner: 'Everything', Manager: 'Orders, delivery, menu, stock, reports', Counter: 'Orders, delivery and stock', Kitchen: 'Orders only' };
  function staff(s) {
    var list = s.more.staff;
    return '<div class="two"><div class="card list">' + list.map(function (p, i) {
        return '<div class="row"><div><div class="t">' + esc(p.name) + (p.you ? ' <span class="chip s">You</span>' : '') + '</div><div class="s">' + esc(p.role) + ': ' + ROLES[p.role] + '</div></div><div class="acts">' + (p.you ? '' : '<button class="mini x" type="button" data-staff-del="' + i + '">Remove</button>') + '</div></div>';
      }).join('') + '</div>' +
      '<form class="card pad" id="staffAdd"><h3>Add a person</h3><label class="f"><span>Name</span><input id="stName" autocomplete="off"></label>' +
        '<label class="f"><span>Role</span><select id="stRole">' + Object.keys(ROLES).filter(function (r) { return r !== 'Owner'; }).map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select></label>' +
        '<p class="s" id="stWhat"></p><button class="b b-red" type="submit">Add</button><p class="fine">At launch each person signs in with their own code, and the panel only shows what their role allows.</p></form></div>';
  }

  function integrations(s) {
    var tiles = [
      ['Uber Direct', 'Delivery drivers, priced and tracked from the Delivery tab.', 'Connected', 'g'],
      ['Google Business Profile', 'Rating, reviews and hours on Google Maps.', 'Not connected', 's'],
      ['DoorDash', 'Keep the DoorDash menu and sold-out items in step with this one.', 'Not connected', 's'],
      ['Card payments', 'Square or Stripe, paid into your own bank account.', 'Not connected', 's'],
      ['Text messages', 'Order-ready texts, review requests and marketing texts.', 'Not connected', 's'],
      ['Email receipts', 'A receipt in the customer’s inbox for every order.', 'Not connected', 's']
    ];
    return '<div class="tiles">' + tiles.map(function (t) {
      return '<div class="card pad tile"><div class="tile-h"><h3>' + t[0] + '</h3><span class="chip ' + t[3] + '">' + t[2] + '</span></div><p class="s big-s">' + t[1] + '</p>' + (t[3] === 'g' ? '<a class="mini" href="#delivery" data-go="delivery">Open Delivery</a>' : '<a class="mini" href="' + SETUP + '">Request setup</a>') + '</div>';
    }).join('') + '</div>';
  }

  function settings(s) {
    var st = s.settings;
    return '<div class="two"><div class="card pad"><h3>Ordering on your website</h3>' +
        toggle('settings.pickup', st.pickup, 'Pickup orders', 'Use Pause on Online orders to stop orders for a short while.') +
        toggle('settings.delivery', st.delivery, 'Delivery orders', 'Turning this off hides Delivery at checkout right away.') +
        '<div class="set-row"><span><b>Sales tax</b><small>Lincoln, NE</small></span><span class="price" style="width:110px"><input inputmode="decimal" data-more-num="settings.tax" value="' + st.tax.toFixed(2) + '"><span>%</span></span></div></div>' +
      '<div class="card pad"><h3>New order alerts</h3><label class="f"><span>Email</span><input type="email" data-more-text="settings.alertEmail" value="' + esc(st.alertEmail) + '" placeholder="you@example.com"></label>' +
        '<label class="f"><span>Mobile for text alerts</span><input type="tel" data-more-text="settings.alertPhone" value="' + esc(st.alertPhone) + '" placeholder="(531) 000-0000"></label><p class="fine">Saved here now. Alerts start sending at launch.</p></div></div>';
  }

  var R = { reviews: reviews, rewards: rewards, gift: gift, marketing: marketing, payments: payments, staff: staff, integrations: integrations, settings: settings };
  function render(s, tab) {
    if (!R[tab]) return;
    var box = document.getElementById('m-' + tab);
    if (box.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    box.innerHTML = R[tab](cfg(s));
    if (tab === 'marketing') preview();
    if (tab === 'staff') staffWhat();
  }
  function preview() { var m = $('#mkMsg'); if (!m) return; $('#mkPrev').textContent = m.value; $('#mkCount').textContent = m.value.length + ' characters, ' + (m.value.length > 160 ? 2 : 1) + ' text' + (m.value.length > 160 ? 's' : '') + ' per person. Going to ' + $('#mkTo').value + ' people.'; }
  function staffWhat() { var r = $('#stRole'); if (r) $('#stWhat').textContent = 'Can use: ' + ROLES[r.value] + '.'; }

  function setPath(s, path, v) { var k = path.split('.'), o = k[0] === 'settings' ? s.settings : s.more[k[0]]; o[k[k.length - 1]] = v; }
  function save(fn) { var s = cfg(P.load()); fn(s); P.save(s); }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-more')) save(function (s) { setPath(s, t.getAttribute('data-more'), t.checked); });
    if (t.hasAttribute('data-more-sel')) save(function (s) { setPath(s, t.getAttribute('data-more-sel'), +t.value); });
    if (t.hasAttribute('data-more-text')) save(function (s) { setPath(s, t.getAttribute('data-more-text'), t.value.trim()); });
    if (t.hasAttribute('data-more-num')) { var v = parseFloat(t.value); if (v >= 0 && v < 20) save(function (s) { setPath(s, t.getAttribute('data-more-num'), Math.round(v * 100) / 100); }); }
    if (t.id === 'mkTo') preview();
    if (t.id === 'stRole') staffWhat();
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'mkMsg') preview(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button,a'); if (!t) return;
    if (t.hasAttribute('data-rw')) save(function (s) { s.more.rewards.need = Math.max(4, Math.min(15, s.more.rewards.need + +t.getAttribute('data-rw'))); });
    if (t.hasAttribute('data-staff-del')) save(function (s) { s.more.staff.splice(+t.getAttribute('data-staff-del'), 1); });
    if (t.id === 'gcCheck') { var c = $('#gcCode').value.trim(); $('#gcMsg').textContent = c ? 'No gift card found with that code. None have been sold yet.' : 'Type the code from the card.'; }
    if (t.hasAttribute('data-go')) { e.preventDefault(); document.querySelector('.side [data-tab="' + t.getAttribute('data-go') + '"]').click(); }
  });
  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'staffAdd') return;
    e.preventDefault();
    var n = $('#stName').value.trim(); if (!n) { $('#stName').focus(); return; }
    var role = $('#stRole').value;
    save(function (s) { s.more.staff.push({ name: n, role: role }); });
  });

  window.PBMMORE = { META: META, render: render };
})();
