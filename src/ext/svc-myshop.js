/* Your shop (#myshop, on You): what the work has built.

   Takings are what the set jobs a player has solved paid: for each job the most it has ever counted, the larger of
   its best result's bill and its fair bill (a result saved before bills uses the job's own fair bill, msFairOf), or for
   a job with no bill at all such as a deep system a flat MS_FLAT call-out. That most is kept per job in save.x.paid, so a cheaper replay (the better result, which replaces the
   saved bill) never shrinks the shop, and no player sees less than v60 (bill) or v61 (fair bill) showed them. They
   only ever grow, and they set the size of the shop: from a bench in the shed to the shop everyone sends to. Under
   it, one plaque per trade: bronze at a quarter of that shop's jobs solved, silver at three fifths, gold when every
   one is done.

   Worked out from the results saved (save.x.signal.jobs) and save.x.paid: nothing is spent, and no job, star or
   score changes. */
var MS_FLAT = 40;
var MS_LEVELS = [[0, 'A bench in the shed'], [150, 'A stall at the market'], [600, 'A rented bay'], [1800, 'Your own workshop'], [4500, 'Two bays and a van'], [9000, 'The shop everyone sends to']];
var MS_PLAQUE = [[1, 'Gold', 'g'], [0.6, 'Silver', 's'], [0.25, 'Bronze', 'b']];
function msPaid() {
  var m = save.x.paid;
  if (!m || typeof m !== 'object' || Array.isArray(m)) m = save.x.paid = {};
  return m;
}
var msFairCache = {};
function msFairOf(j) {
  if (!j || !j.rig || j.tree) return 0;
  if (!Object.prototype.hasOwnProperty.call(msFairCache, j.id)) {
    var t = 0;
    try { var v = KS.validate(j.rig, 200000); t = v && v.ok && v.parBill && v.parBill.fair ? v.parBill.fair.total : 0; } catch (e) { t = 0; }
    msFairCache[j.id] = t;
  }
  return msFairCache[j.id];
}
function msTakings() {
  var d = sigData(), sum = 0, n = 0, seen = {}, paid = msPaid(), grew = false;
  var pay = function (v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(100000, Math.floor(v)) : 0; };
  shellTradeSets().forEach(function (s) {
    (s.jobs || []).forEach(function (j) {
      if (!j || typeof j.id !== 'string' || badKey(j.id) || seen['$' + j.id]) return;
      seen['$' + j.id] = 1;
      var r = sigGet(d.jobs, j.id);
      if (!shellJobDone(r)) return;
      // A result saved before bills has no fair bill: the job's own is worked out, once (msFairOf), so a better
      // replay (which saves it) pays the same. The most a job ever counted is kept, so the takings never shrink.
      var b = Math.max(pay(r.bill), pay(r.fair) || pay(msFairOf(j))) || MS_FLAT, kept = pay(paid[j.id]);
      if (b > kept) { paid[j.id] = b; grew = true; } else b = kept;
      sum += b; n++;
    });
  });
  if (grew) persist();
  return { sum: sum, jobs: n };
}
function msLevel(sum) {
  var i = 0;
  for (var k = 0; k < MS_LEVELS.length; k++) if (sum >= MS_LEVELS[k][0]) i = k;
  var next = MS_LEVELS[i + 1] || null;
  return { i: i, name: MS_LEVELS[i][1], next: next ? next[1] : '', left: next ? next[0] - sum : 0 };
}
// A shop's plaque: { n, done, name, cls } (name '' below bronze).
function msPlaque(id) {
  var d = sigData(), n = 0, dn = 0, out = { n: 0, done: 0, name: '', cls: '' };
  shellShopSets(id).forEach(function (s) { (s.jobs || []).forEach(function (j) { n++; if (shellJobDone(sigGet(d.jobs, j.id))) dn++; }); });
  out.n = n; out.done = dn;
  for (var i = 0; i < MS_PLAQUE.length && n; i++) if (dn / n >= MS_PLAQUE[i][0]) { out.name = MS_PLAQUE[i][1]; out.cls = MS_PLAQUE[i][2]; break; }
  return out;
}
function msPlaques() {
  var c = { g: 0, s: 0, b: 0 };
  shellShops().forEach(function (id) { var p = msPlaque(id); if (p.cls) c[p.cls]++; });
  return c;
}
SCREENS.myshop = function () {
  var t = msTakings(), lv = msLevel(t.sum), cur = shellShop(), c = msPlaques();
  var wall = [c.g ? c.g + ' gold' : '', c.s ? c.s + ' silver' : '', c.b ? c.b + ' bronze' : ''].filter(function (x) { return !!x; }).join(', ');
  var h = topBar() + '<div class="shell-sec ms" data-sec="you"><h1 class="shell-title">Your shop</h1>' +
    '<p class="ms-line"><b>' + esc(lv.name) + '</b><span>' + sigMoney(t.sum) + ' in bills' + (lv.next ? ' · ' + sigMoney(lv.left) + ' to ' + esc(lv.next.charAt(0).toLowerCase() + lv.next.slice(1)) : '') + (wall ? ' · ' + wall : '') + '</span></p>' +
    '<div class="ms-steps" role="img" aria-label="Step ' + (lv.i + 1) + ' of ' + MS_LEVELS.length + '">' + MS_LEVELS.map(function (x, i) { return '<i class="' + (i <= lv.i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
    '<div class="shop-tiles ms-tiles">';
  shellShops().forEach(function (id) {
    var p = shellShopOf(id), q = msPlaque(id);
    h += '<button class="shop-tile th-' + esc(id) + (id === cur ? ' on' : '') + (q.cls ? ' ms-' + q.cls : '') + '" data-act="go" data-to="shop-' + esc(id) + '" aria-label="' + esc(p.name + ': ' + (q.name ? q.name + ' plaque, ' : '') + q.done + ' of ' + q.n + ' jobs done') + '">' +
      shellIcon(id) + '<span class="shop-tile-n">' + (q.cls ? '<i class="ms-badge" aria-hidden="true"></i>' : '') + esc(p.name) + '</span><span class="shop-tile-m">' + (q.name ? q.name + ' · ' : '') + q.done + '/' + q.n + '</span></button>';
  });
  return h + '</div></div>';
};
BACK_TO.myshop = ['you', 'You'];
ROW_ICON.myshop = 'M3 10l9-6 9 6v10H3zM9 20v-6h6v6M3 10h18';
HOME_ROWS.push({ section: 'you', group: 'Record', order: 5, html: function () {
  var t = msTakings(), lv = msLevel(t.sum), c = msPlaques(), pl = c.g + c.s + c.b;
  return rowButton('myshop', 'Your shop', esc(lv.name) + '. ' + sigMoney(t.sum) + ' in bills' + (pl ? ', ' + plural(pl, 'plaque', 'plaques') + ' on the wall.' : '.'), (lv.i + 1) + ' of ' + MS_LEVELS.length);
} });
