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
      // A job counts for its fair bill, never for more: running the bill up earns nothing.
      var b = pay(r.fair) || pay(msFairOf(j)) || pay(r.bill) || MS_FLAT, kept = pay(paid[j.id]);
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
/* ---------- things for the shop (2026-12-23) ----------
   Takings can be spent. Each thing is bought once, shows in the drawing of the shop for good, and changes no job,
   star or score. What is left to spend is the takings less the prices of what is owned; the shop's size still goes
   by all the takings, so buying never shrinks it.
   Saved in save.x.shopkit = { own: { id: 1 }, told: id } (told: the thing last announced as affordable). */
var MS_ITEMS = [
  ['lamp', 'Bench lamp', 60, 'the bench lamp', 'Light where the work is.'],
  ['board', 'Tool board', 150, 'the tool board', 'Every tool on its hook, where you can see it.'],
  ['radio', 'Radio', 250, 'the radio', 'Something to hum along to.'],
  ['kettle', 'Kettle', 400, 'the kettle', 'A hot drink for you and for whoever is waiting.'],
  ['sign', 'Painted sign', 700, 'the painted sign', 'Now people can find the place.'],
  ['stool', 'Good stool', 1000, 'the good stool', 'Your back says thank you.'],
  ['chest', 'Tool chest', 1200, 'the tool chest', 'Drawers that roll. Room for the tools to come.'],
  ['plant', 'Plant', 1600, 'the plant', 'It lives on the light from the door.'],
  ['cat', 'Shop cat', 2200, 'the shop cat', 'Sleeps on the warm machines. Keeps the customers talking.'],
  ['van', 'Van', 3000, 'the van', 'Your name on the side. Now the shop comes to them.']
];
// Paint for the wall: not bought, earned. Each rank opens one. [id, name, color, rank index needed]
var MS_PAINTS = [['plain', 'Plain', '', 0], ['sky', 'Sky', '#CFE6FF', 1], ['mint', 'Mint', '#CDEFE3', 2], ['sun', 'Sun', '#FFE9B0', 3], ['rose', 'Rose', '#FFD6DE', 4], ['night', 'Night', '#2B3350', 5],
  ['copper', 'Copper', '#E8B58A', 6], ['teal', 'Teal', '#7CCFC4', 7], ['gold', 'Gold', '#F6C945', 8]];
function msPaint(id) { for (var i = 0; i < MS_PAINTS.length; i++) if (MS_PAINTS[i][0] === id) return MS_PAINTS[i]; return null; }
function msRankNow() { try { return shRank(shPts(shData())).i; } catch (e) { return 0; } }
function msItem(id) { for (var i = 0; i < MS_ITEMS.length; i++) if (MS_ITEMS[i][0] === id) return MS_ITEMS[i]; return null; }
function msKit() {
  var raw = save.x.shopkit, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, o = r.own && typeof r.own === 'object' && !Array.isArray(r.own) ? r.own : {}, k = { own: {}, told: '' };
  MS_ITEMS.forEach(function (it) { if (Object.prototype.hasOwnProperty.call(o, it[0]) && o[it[0]]) k.own[it[0]] = 1; });
  if (typeof r.told === 'string' && msItem(r.told)) k.told = r.told;
  k.paint = typeof r.paint === 'string' && msPaint(r.paint) ? r.paint : 'plain';
  k.tipn = typeof r.tipn === 'number' && isFinite(r.tipn) && r.tipn >= 0 ? Math.min(1e7, Math.floor(r.tipn)) : -1;   // the tips last announced
  save.x.shopkit = k;
  return k;
}
/* Tips: a customer whose job earned three stars leaves a tenth of what the job paid, to the nearest $5 and never
   under $5. Worked out from the results and save.x.paid, like the takings; they can be spent but do not grow the
   shop's size, which stays the plain sum of the bills. */
function msTips() {
  var d = sigData(), paid = msPaid(), sum = 0, seen = {};
  shellTradeSets().forEach(function (s) {
    (s.jobs || []).forEach(function (j) {
      if (!j || typeof j.id !== 'string' || badKey(j.id) || seen['$' + j.id]) return;
      seen['$' + j.id] = 1;
      var r = sigGet(d.jobs, j.id), p = paid[j.id];
      if (shellJobDone(r) && r.stars === 3 && typeof p === 'number' && isFinite(p) && p > 0) sum += Math.max(5, Math.round(Math.min(p, 100000) / 50) * 5);
    });
  });
  return sum;
}
function msBalance() {
  var t = msTakings(), tips = msTips(), k = msKit(), spent = 0;
  MS_ITEMS.forEach(function (it) { if (k.own[it[0]]) spent += it[2]; });
  return { sum: t.sum, tips: tips, spent: spent, left: Math.max(0, t.sum + tips - spent) };
}
// The shop as a drawing: the bench is always there; a thing owned is drawn in color, one not yet owned as a dashed
// outline, so the empty places show.
var MS_ART = {
  lamp: '<path d="M112 80v-16l10-8" fill="none" stroke="#3b4658" stroke-width="2.5"/><path d="M117 52l14 6-5 9-13-6z" fill="#F5B83D" stroke="#3b4658" stroke-width="1.5"/>',
  board: '<rect x="136" y="22" width="70" height="38" rx="3" fill="#E9D3A8" stroke="#3b4658" stroke-width="1.5"/><path d="M146 30v20M143 30h6M158 30v14l-3 6M170 30l8 16M170 46l8-16M190 30v20M186 30h8v6h-8" fill="none" stroke="#3b4658" stroke-width="2"/>',
  radio: '<rect x="186" y="66" width="26" height="14" rx="3" fill="#E4572E" stroke="#3b4658" stroke-width="1.5"/><circle cx="194" cy="73" r="3.5" fill="#fff" stroke="#3b4658"/><path d="M201 71h7M201 75h7M208 66l8-12" fill="none" stroke="#3b4658" stroke-width="1.5"/>',
  kettle: '<path d="M22 62h44" stroke="#3b4658" stroke-width="2.5"/><path d="M30 61v-10q7-7 14 0v10zM44 53l6-4M30 52q-6 3 0 7" fill="#8FD3C8" stroke="#3b4658" stroke-width="1.5"/><rect x="52" y="54" width="7" height="7" rx="1" fill="#fff" stroke="#3b4658" stroke-width="1.5"/>',
  sign: '<rect x="20" y="10" width="92" height="22" rx="4" fill="#2F7BF5" stroke="#3b4658" stroke-width="1.5"/><text x="66" y="26" text-anchor="middle" font-size="12" font-weight="700" fill="#fff" stroke="none">REPAIRS</text>',
  stool: '<rect x="142" y="94" width="22" height="5" rx="2" fill="#7A5C3E" stroke="#3b4658" stroke-width="1.5"/><path d="M146 99l-3 15M160 99l3 15M145 108h16" fill="none" stroke="#3b4658" stroke-width="2"/>',
  chest: '<rect x="232" y="68" width="42" height="42" rx="3" fill="#D8344A" stroke="#3b4658" stroke-width="1.5"/><path d="M232 82h42M232 96h42M248 75h10M248 89h10M248 103h10" fill="none" stroke="#3b4658" stroke-width="1.5"/><circle cx="240" cy="113" r="3" fill="#3b4658"/><circle cx="266" cy="113" r="3" fill="#3b4658"/>',
  plant: '<path d="M30 100h18l-3 14H33z" fill="#C7703F" stroke="#3b4658" stroke-width="1.5"/><path d="M39 100q-2-14-12-18q10 0 12 10q0-14 8-20q0 12-6 22q6-8 12-8q-4 8-14 14" fill="#4CAF6A" stroke="#3b4658" stroke-width="1.2"/>',
  cat: '<ellipse cx="80" cy="109" rx="13" ry="6.5" fill="#F0A04B" stroke="#3b4658" stroke-width="1.5"/><circle cx="68" cy="103" r="6" fill="#F0A04B" stroke="#3b4658" stroke-width="1.5"/><path d="M63 99l1-6 4 4M70 97l4-4 0 6M93 108q8-2 6-10" fill="#F0A04B" stroke="#3b4658" stroke-width="1.5"/>',
  van: '<path d="M292 112V84h34l14 12v16z" fill="#FFFFFF" stroke="#3b4658" stroke-width="1.5"/><path d="M326 88v9h13" fill="#BFE0FF" stroke="#3b4658" stroke-width="1.5"/><path d="M297 100h24" stroke="#2F7BF5" stroke-width="4"/><circle cx="302" cy="113" r="5" fill="#3b4658"/><circle cx="331" cy="113" r="5" fill="#3b4658"/>'
};
function msScene(k) {
  var h = '', n = 0;
  MS_ITEMS.forEach(function (it) { if (k.own[it[0]]) n++; h += '<g class="' + (k.own[it[0]] ? 'on' : 'gh') + '">' + MS_ART[it[0]] + '</g>'; });
  return '<svg class="ms-scene" viewBox="0 0 360 124" role="img" aria-label="Your shop, with ' + n + ' of ' + MS_ITEMS.length + ' things in it"><rect class="ms-wall" x="4" y="4" width="278" height="112" rx="8"' + (msPaint(k.paint) && msPaint(k.paint)[2] && msPaint(k.paint)[3] <= msRankNow() ? ' style="fill:' + msPaint(k.paint)[2] + '"' : '') + '/><path class="ms-floor" d="M0 118h360"/>' +
    '<g class="on"><rect x="100" y="80" width="124" height="7" rx="2" fill="#B98B5E" stroke="#3b4658" stroke-width="1.5"/><path d="M106 87v29M218 87v29M106 104h112" fill="none" stroke="#3b4658" stroke-width="2.5"/></g>' + h + '</svg>';
}
function msStore() {
  var k = msKit(), b = msBalance(), h = '';
  MS_ITEMS.forEach(function (it) {
    var own = !!k.own[it[0]], can = !own && b.left >= it[2];
    h += '<button class="ms-item' + (own ? ' on' : can ? ' can' : '') + '" data-act="ms-item" data-id="' + it[0] + '"><b>' + it[1] + '</b><span>' + (own ? '✓ Yours' : sigMoney(it[2])) + '</span></button>';
  });
  h += '<button class="ms-item ms-paint" data-act="ms-paint"><b>Paint</b><span>' + msPaint(k.paint)[1] + '</span></button>';
  return '<div class="ms-store">' + msScene(k) + '<div class="ms-side"><p class="ms-bal"><b>' + sigMoney(b.left) + '</b> to spend' + (b.tips ? ' · ' + sigMoney(b.tips) + ' came as tips' : '') + '</p><div class="ms-items">' + h + '</div></div></div>';
}
function msItemSheet() {
  var it = msItem(app.msItem);
  if (!it) return '';
  var k = msKit(), b = msBalance(), own = !!k.own[it[0]], h = '<p>' + it[4] + '</p>';
  if (own) h += '<p class="muted">It is in your shop.</p>';
  else if (b.left >= it[2]) h += '<p class="muted">' + sigMoney(it[2]) + '. You have ' + sigMoney(b.left) + ' to spend.</p><div class="actions"><button class="btn tool" data-act="ms-buy" data-id="' + it[0] + '">Buy for ' + sigMoney(it[2]) + '</button></div>';
  else h += '<p class="muted">' + sigMoney(it[2]) + '. You need ' + sigMoney(it[2] - b.left) + ' more. Every job you fix from a shop’s list pays its fair bill.</p>';
  return fitSheet('ms-item-close', it[1], h, 'ms-item-sheet');
}
function msPaintSheet() {
  if (!app.msPaint) return '';
  var k = msKit(), rk = msRankNow(), h = '<p class="muted">A color for the wall. Each rank opens one.</p><div class="ms-paints">';
  MS_PAINTS.forEach(function (p) {
    var open = p[3] <= rk;
    h += '<button class="ms-swatch' + (p[0] === k.paint ? ' on' : '') + '" data-act="ms-paint-pick" data-id="' + p[0] + '"' + (open ? '' : ' disabled') + ' aria-pressed="' + (p[0] === k.paint ? 'true' : 'false') + '"><i style="background:' + (p[2] || 'var(--sheet)') + '"></i><b>' + p[1] + '</b><span>' + (open ? (p[0] === k.paint ? 'On the wall' : 'Yours') : 'At ' + SH_RANKS[p[3]][1]) + '</span></button>';
  });
  return fitSheet('ms-paint-close', 'Paint', h + '</div>', 'ms-paint-sheet');
}
ACT['ms-paint'] = function () { app.msPaint = true; render(); };
ACT['ms-paint-close'] = function () { if (app.msPaint) { app.msPaint = false; render(); } };
ACT['ms-paint-pick'] = function (el) {
  var p = msPaint(el.getAttribute('data-id'));
  if (!p || p[3] > msRankNow()) return;
  var k = msKit(); k.paint = p[0]; app.msPaint = false; persist();
  toast(p[1] + ' is on the wall.');
  render();
};
ACT['ms-item'] = function (el) { var id = el.getAttribute('data-id'); if (typeof id === 'string' && msItem(id)) { app.msItem = id; render(); } };
ACT['ms-item-close'] = function () { if (app.msItem) { app.msItem = null; render(); } };
ACT['ms-buy'] = function (el) {
  // msKit gives a fresh copy each time it is read (msBalance reads it too): take it last, then write to it.
  var it = msItem(el.getAttribute('data-id')), left = msBalance().left, k = msKit();
  if (!it || k.own[it[0]] || left < it[2]) return;
  k.own[it[0]] = 1; app.msItem = null; persist(); (sfx.coin || sfx.chime)();
  toast(it[1] + ' bought. It is in your shop.');
  render();
};
// On Play, say once when the cheapest thing not yet owned comes within reach.
// A tip is said once, when a job that has just ended raised the tips.
function msTipWatch(g) {
  // Looked at on every draw of a finished job: the third star, and the tip with it, can come with the answer to the
  // customer's question, a draw or two after the result.
  if (!g || !g.recorded) return;
  try { if (typeof fxGame === 'function' && fxGame() !== g) return; } catch (e) { /* no bench on screen */ }   // only while its result is on screen
  var tips = msBalance().tips, k = msKit(), was = k.tipn;
  if (tips === was) return;
  k.tipn = tips; persist();
  if (was >= 0 && tips > was) toast('Three stars: the customer tipped ' + sigMoney(tips - was) + '.');
}
AFTER_RENDER.push(function () {
  // Before any job has ended in this visit: note the tips already held, so the next one is news and old ones are not.
  if (msKit().tipn < 0 && !(app.sig && app.sig.recorded) && !(app.tree && app.tree.recorded)) { msTakings(); var t0 = msTips(), k0 = msKit(); k0.tipn = t0; if (t0) persist(); }
  msTipWatch(app.sig); msTipWatch(app.tree);
  var at = '';
  try { at = String(location.hash || ''); } catch (e) { at = ''; }
  if (at !== '#home' && at !== '' && at !== '#') return;
  var left = msBalance().left, k = msKit(), next = null;
  MS_ITEMS.forEach(function (it) { if (!next && !k.own[it[0]]) next = it; });
  if (!next || k.told === next[0] || left < next[2]) return;
  k.told = next[0]; if (k.tipn < 0) k.tipn = msTips(); persist();
  toast('You can afford ' + next[3] + '. See Your shop.');
});

// A sheet left open and walked away from (Back, the hash, a tab) is closed, not waiting on the next visit.
var msDrawn = false;
AFTER_RENDER.push(function () { if (!msDrawn) { if (app.msItem) app.msItem = null; if (app.msPaint) app.msPaint = false; } msDrawn = false; });

SCREENS.myshop = function () {
  msDrawn = true;
  var t = msTakings(), lv = msLevel(t.sum), cur = shellShop(), c = msPlaques(), tab = fitCur('myshop', ['shop', 'wall'], 'shop');
  var wall = [c.g ? c.g + ' gold' : '', c.s ? c.s + ' silver' : '', c.b ? c.b + ' bronze' : ''].filter(function (x) { return !!x; }).join(', ');
  var h = topBar() + '<div class="shell-sec ms" data-sec="you"><h1 class="shell-title">Your shop</h1>' +
    '<p class="ms-line"><b>' + esc(lv.name) + '</b><span>' + sigMoney(t.sum) + ' earned' + (lv.next ? ' · ' + sigMoney(lv.left) + ' more to ' + esc(lv.next.charAt(0).toLowerCase() + lv.next.slice(1)) : '') + (wall ? ' · ' + wall : '') + '</span></p>' +
    '<div class="ms-steps" role="img" aria-label="Step ' + (lv.i + 1) + ' of ' + MS_LEVELS.length + '">' + MS_LEVELS.map(function (x, i) { return '<i class="' + (i <= lv.i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
    fitTabs('myshop', [['shop', 'Shop'], ['wall', 'Plaques']], tab, 'Your shop') + fitPanel('myshop', 'shop', msStore(), tab);
  var w = '<div class="shop-tiles ms-tiles">';
  shellShops().forEach(function (id) {
    var p = shellShopOf(id), q = msPlaque(id);
    w += '<button class="shop-tile th-' + esc(id) + (id === cur ? ' on' : '') + (q.cls ? ' ms-' + q.cls : '') + '" data-act="go" data-to="shop-' + esc(id) + '" aria-label="' + esc(p.name + ': ' + (q.name ? q.name + ' plaque, ' : '') + q.done + ' of ' + q.n + ' jobs done') + '">' +
      shellIcon(id) + '<span class="shop-tile-n">' + (q.cls ? '<i class="ms-badge" aria-hidden="true"></i>' : '') + esc(p.name) + '</span><span class="shop-tile-m">' + (q.name ? q.name + ' · ' : '') + q.done + '/' + q.n + '</span></button>';
  });
  return h + fitPanel('myshop', 'wall', w + '</div>', tab) + '</div>' + msItemSheet() + msPaintSheet();
};
BACK_TO.myshop = ['you', 'You'];
ROW_ICON.myshop = 'M3 10l9-6 9 6v10H3zM9 20v-6h6v6M3 10h18';
