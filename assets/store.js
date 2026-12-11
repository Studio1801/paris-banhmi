/* Paris Banh Mi Lincoln: shared menu, stock and order store.
   Preview build by Studio 1801. Everything is kept in this browser only
   (localStorage), so the website and the owner screen talk to each other
   when opened in the same browser. At launch this file is swapped for a
   real database so every phone and the counter tablet share one record. */
(function () {
  var KEY = 'pbm.lincoln.v1';
  var mem = null;

  // Prices copied from the Lincoln store's public DoorDash listing (Dec 2026).
  // Delivery apps usually mark prices up, so these are replaced with
  // counter prices before launch.
  var MENU = [
    { cat: 'banhmi', name: 'Bánh mì', note: 'Every bánh mì comes on a crackly baguette with pickled daikon and carrot, cucumber, cilantro, jalapeño and mayo.' },
    { cat: 'pho', name: 'Phở', note: 'Slow beef broth, rice noodles, herbs and lime on the side.' },
    { cat: 'bun', name: 'Bún', note: 'Cold vermicelli bowls with fresh herbs and fish sauce.' },
    { cat: 'corndog', name: 'Corn dogs', note: 'Korean-style, fried to order.' },
    { cat: 'drinks', name: 'Drinks', note: 'Milk tea, coffee and fruit drinks, made at the counter.' },
    { cat: 'side', name: 'On the side', note: '' }
  ];
  var ITEMS = [
    { id: 'B1', cat: 'banhmi', name: 'Special Combination', vi: 'Bánh Mì Đặc Biệt', desc: 'Pork roll, jambon and BBQ pork with pâté. The house classic.', price: 15.05, stock: 'baguette' },
    { id: 'B2', cat: 'banhmi', name: 'Grilled Pork', vi: 'Bánh Mì Thịt Nướng', desc: 'Char-grilled pork. Number one most liked on the store’s DoorDash page.', price: 13.90, stock: 'baguette', star: true },
    { id: 'B4', cat: 'banhmi', name: 'Shredded Chicken', vi: 'Bánh Mì Gà Xé', desc: 'Tender shredded chicken with the works.', price: 13.90, stock: 'baguette' },
    { id: 'B8', cat: 'banhmi', name: 'Vegetarian', vi: 'Bánh Mì Chay', desc: 'Tofu and vegetables.', price: 13.90, stock: 'baguette' },
    { id: 'B9', cat: 'banhmi', name: 'Lemongrass Grilled Beef', vi: 'Bánh Mì Bò Nướng Sả', desc: 'Beef marinated in lemongrass, then grilled.', price: 15.05, stock: 'baguette' },
    { id: 'B10', cat: 'banhmi', name: 'Korean Beef Bulgogi', vi: 'Bánh Mì Bulgogi', desc: 'Sweet soy beef, Seoul by way of Saigon.', price: 15.05, stock: 'baguette' },
    { id: 'P-DB', cat: 'pho', name: 'Special', vi: 'Phở Đặc Biệt', desc: 'The full bowl.', price: 19.65, stock: 'broth' },
    { id: 'P-T', cat: 'pho', name: 'Eye Round Steak', vi: 'Phở Tái', desc: 'Thin steak that cooks in the hot broth.', price: 19.08, stock: 'broth' },
    { id: 'P-BV', cat: 'pho', name: 'Beef Meatballs', vi: 'Phở Bò Viên', desc: 'Springy beef meatballs.', price: 19.08, stock: 'broth' },
    { id: 'P-G', cat: 'pho', name: 'Chicken', vi: 'Phở Gà', desc: 'Chicken in clear broth.', price: 18.50, stock: 'broth' },
    { id: 'V-TN', cat: 'bun', name: 'Grilled Pork & Egg Rolls', vi: 'Bún Thịt Nướng Chả Giò', desc: 'Grilled pork and crispy egg rolls over noodles.', price: 19.65, stock: 'vermicelli' },
    { id: 'K2', cat: 'corndog', name: 'Original', vi: 'Corn dog', desc: '', price: 8.04, stock: 'corndog' },
    { id: 'K5', cat: 'corndog', name: 'Potato', vi: 'Corn dog', desc: 'Rolled in potato cubes.', price: 8.61, stock: 'corndog' },
    { id: 'K8', cat: 'corndog', name: 'Hot Cheetos', vi: 'Corn dog', desc: 'Rolled in crushed Hot Cheetos.', price: 8.61, stock: 'corndog' },
    { id: 'D1', cat: 'drinks', name: 'Paris by Night', vi: 'Signature drink', desc: '', price: 8.04, stock: 'pearls' },
    { id: 'D10', cat: 'drinks', name: 'Crème Brûlée Matcha', vi: 'Signature drink', desc: '', price: 8.61, stock: 'pearls' },
    { id: 'M1', cat: 'drinks', name: 'Milk Tea', vi: 'Trà Sữa', desc: '', price: 8.04, stock: 'pearls' },
    { id: 'M4', cat: 'drinks', name: 'Taro', vi: 'Milk tea', desc: '', price: 8.04, stock: 'pearls' },
    { id: 'S5', cat: 'drinks', name: 'Peach', vi: 'Fruit drink', desc: '', price: 8.61, stock: 'pearls' },
    { id: 'S6', cat: 'drinks', name: 'Mango', vi: 'Fruit drink', desc: '', price: 8.61, stock: 'pearls' },
    { id: 'A-ER', cat: 'side', name: 'Pork Egg Rolls', vi: 'Chả Giò', desc: '', price: 6.31, stock: 'eggroll' }
  ];
  // Sample stock levels, in portions. The owner sets real ones.
  var STOCK = [
    { key: 'baguette', name: 'Baguettes', unit: 'pcs', par: 60, start: 84 },
    { key: 'broth', name: 'Phở broth', unit: 'bowls', par: 25, start: 40 },
    { key: 'vermicelli', name: 'Vermicelli', unit: 'bowls', par: 15, start: 22 },
    { key: 'corndog', name: 'Corn dogs', unit: 'pcs', par: 20, start: 18 },
    { key: 'pearls', name: 'Tapioca pearls', unit: 'cups', par: 40, start: 65 },
    { key: 'eggroll', name: 'Egg rolls', unit: 'pcs', par: 30, start: 48 }
  ];
  var TRAY_PRICE = 69.50; // "Buy 5 Get 1 FREE Bánh Mì Bundle (6 sandwiches)", from $69.50 on DoorDash

  function fresh() {
    var s = { stock: {}, soldout: [], orders: [], trays: [], seq: 141, seeded: false, prices: {}, paused: false, readyMin: 15 };
    STOCK.forEach(function (k) { s.stock[k.key] = k.start; });
    return s;
  }
  // Owner price edits are kept as overrides and applied to the shared menu on every read.
  var ALL = ITEMS.slice(), CUST = {}, BASE = {}, BASED = {}, BASEN = {}, BASEV = {}, BASEC = {};
  ALL.forEach(function (it) { BASE[it.id] = it.price; BASED[it.id] = it.desc || ''; BASEN[it.id] = it.name; BASEV[it.id] = it.vi || ''; BASEC[it.id] = it.cat; });
  function prices(s) {
    s = s || {}; var o = s.prices || {}, d = s.descs || {}, nm = s.names || {}, vi = s.vis || {}, ct = s.cats || {}, hid = s.hidden || [], cu = s.custom || [];
    var list = ALL.filter(function (it) { return hid.indexOf(it.id) < 0; });
    cu.forEach(function (c) {
      var it = CUST[c.id] || (CUST[c.id] = { id: c.id, custom: true, stock: '_open' });
      BASE[c.id] = c.price; BASED[c.id] = c.desc || ''; BASEN[c.id] = c.name; BASEV[c.id] = c.vi || ''; BASEC[c.id] = c.cat; list.push(it);
    });
    ITEMS.length = 0;
    list.forEach(function (it) {
      var id = it.id;
      it.price = typeof o[id] === 'number' ? o[id] : BASE[id];
      it.desc = typeof d[id] === 'string' ? d[id] : BASED[id];
      it.name = typeof nm[id] === 'string' && nm[id] ? nm[id] : BASEN[id];
      it.vi = typeof vi[id] === 'string' ? vi[id] : BASEV[id];
      it.cat = typeof ct[id] === 'string' ? ct[id] : BASEC[id];
      ITEMS.push(it);
    });
    return s;
  }
  function photo(id) { try { var s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s.photos && s.photos[id]) return s.photos[id]; } catch (e) {} return 'assets/img/menu/' + id + '.webp'; }
  var HOURS0 = JSON.parse(JSON.stringify(HOURS_DEFAULT()));
  function hoursFrom(s) { var o = (s && s.site && s.site.hours) || {}; for (var d = 0; d < 7; d++) HOURS[d] = o[d] ? o[d].slice() : HOURS0[d].slice(); return s; }
  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return hoursFrom(prices(JSON.parse(raw))); } catch (e) {}
    return hoursFrom(prices(mem || fresh()));
  }
  function save(s) {
    mem = s;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('pbm:change')); } catch (e) {}
  }
  function item(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }
  function available(s, it) {
    if (s.soldout.indexOf(it.id) > -1) return 0;
    if (it.custom) return 999;
    return Math.max(0, s.stock[it.stock] || 0);
  }
  function money(n) { var neg = n < 0, t = Math.abs(n).toFixed(2).split('.'); return (neg ? '-$' : '$') + t[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + t[1]; }

  // Lincoln, NE is on US Central time.
  var TZ = 'America/Chicago';
  function HOURS_DEFAULT() { return { 0: [10, 18], 1: [10, 20], 2: [10, 20], 3: [10, 20], 4: [10, 20], 5: [10, 20], 6: [10, 20] }; }
  var HOURS = HOURS_DEFAULT();
  function nowParts() {
    var f = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false });
    var p = {}; f.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { day: days[p.weekday], min: (parseInt(p.hour, 10) % 24) * 60 + parseInt(p.minute, 10) };
  }
  function fmt(min) {
    var h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'PM' : 'AM', hh = h % 12 || 12;
    return hh + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }
  // Pickup slots every 15 min, at least 15 min out, closing 10 min before close.
  function slots() {
    var n = nowParts(), out = [];
    for (var d = 0; d < 2 && out.length < 14; d++) {
      var day = (n.day + d) % 7, h = HOURS[day], open = h[0] * 60, close = h[1] * 60 - 10;
      var start = d === 0 ? Math.max(open, Math.ceil((n.min + 15) / 15) * 15) : open;
      for (var t = start; t <= close && out.length < 14; t += 15) {
        out.push({ label: (d === 0 ? 'Today ' : 'Tomorrow ') + fmt(t), value: (d === 0 ? 'Today ' : 'Tomorrow ') + fmt(t) });
      }
    }
    return out;
  }

  // Milliseconds for a Lincoln wall-clock time: ymd 'YYYY-MM-DD', minutes after midnight.
  function lincolnTime(ymd, minutes) {
    var p = ymd.split('-').map(Number), guess = Date.UTC(p[0], p[1] - 1, p[2], 0, minutes) + 6 * 36e5;
    for (var i = 0; i < 2; i++) {
      var f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date(guess));
      var g = {}; f.forEach(function (x) { g[x.type] = +x.value; });
      var shown = Date.UTC(g.year, g.month - 1, g.day, g.hour % 24, g.minute), want = Date.UTC(p[0], p[1] - 1, p[2], 0, minutes);
      guess += want - shown;
    }
    return guess;
  }
  function lincolnYmd(t) { var f = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }); return f.format(new Date(t)); }
  // "Today 12:15 PM" or "Tomorrow 10:00 AM" to milliseconds
  function slotTime(label) {
    var m = /^(Today|Tomorrow) (\d{1,2}):(\d{2}) (AM|PM)$/.exec(String(label || '')); if (!m) return null;
    var h = +m[2] % 12 + (m[4] === 'PM' ? 12 : 0), day = lincolnYmd(Date.now() + (m[1] === 'Tomorrow' ? 864e5 : 0));
    return lincolnTime(day, h * 60 + +m[3]);
  }
  function dset(s) {
    var d = (s && s.dsettings) || {};
    return { auto: !!d.auto, tip: typeof d.tip === 'number' ? d.tip : 0, cap: typeof d.cap === 'number' ? d.cap : 15, photo: !!d.photo,
      freeOver: typeof d.freeOver === 'number' ? d.freeOver : 0, zips: typeof d.zips === 'string' ? d.zips : '', maxFee: typeof d.maxFee === 'number' ? d.maxFee : 15,
      maxMin: typeof d.maxMin === 'number' ? d.maxMin : 60, texts: d.texts !== false };
  }

  window.PBM = {
    MENU: MENU, ITEMS: ITEMS, STOCK: STOCK, TRAY_PRICE: TRAY_PRICE,
    load: load, save: save, BASE: BASE, BASED: BASED, BASEN: BASEN, BASEV: BASEV, BASEC: BASEC, photo: photo, item: item, available: available, money: money,
    slots: slots, fmt: fmt, lincolnTime: lincolnTime, lincolnYmd: lincolnYmd, slotTime: slotTime, dset: dset, nowParts: nowParts, HOURS: HOURS,
    reset: function () { save(fresh()); },
    KEY: KEY
  };
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) { try { window.dispatchEvent(new CustomEvent('pbm:change')); } catch (x) {} }
  });
})();
