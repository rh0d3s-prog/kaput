/* svc-project: shop projects, restorations and renovations (docs/design-projects.md; engine src/project.js,
   KaputProject; kinds src/projects/*.js). The owner, 2026-12-08: shops need more to do than single jobs, "like auto
   and motorcycle might have restoration scenarios ... so shops have variations and activities they can do, plus
   players can add to those".
   Screens: #proj-<shop> (a shop's projects, a card on the shop page), #project (the one in progress in app.pjShop, else the
   last shop played; one project per shop).
   A project is a machine rolled from a kind: its systems' hidden conditions, a buyer, money and days. Each system is
   opened (a day), put right one of three ways, and fixed on the bench: a Sprint-style board in the system's own
   devices (tri-boards.js sbRig/sbBreak, as the shop strip's walk-ins), played on the normal bench (SIG_KINDS.proj).
   Players write their own kind as text (KaputProject.parseText) and pass it on as a code (KPJ1.).
   Saved: save.x.proj = { cur: { <shop>: { kind, mine?, seed, sys: [{ open, way, stars, verdict, bench, tries }],
     spent, used, done } }, best: { <kind id>: { stars, net, n } }, mine: [kind], played }. */
var KPJ = window.KaputProject || null;
var PJ_MINE_MAX = 12;
var pjRollCache = {};
function pjObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function pjShop(id) { return typeof id === 'string' && !!shellShopOf(id) && !badKey(id) ? id : ''; }
function pjN(v, hi) { v = Number(v); return v >= 0 && v <= hi ? Math.floor(v) : 0; }
// The count of bench visits picks the board, so it always moves on: at the top it starts over, it never stands still
// (a count that stood still would give the board already tested, again).
var PJ_TRIES = 999999;
function pjNextTry(n) { return n < PJ_TRIES ? n + 1 : 0; }

/* ---------- saved data ---------- */
function pjData() {
  var x = save.x.proj, out = { cur: {}, best: {}, mine: [], played: 0, seen: 0, last: '' };
  if (!pjObj(x) || !KPJ) return out;
  out.played = pjN(x.played, 1e6);
  out.seen = x.seen ? 1 : 0;
  out.last = pjShop(x.last) ? x.last : '';
  if (Array.isArray(x.mine)) x.mine.slice(0, PJ_MINE_MAX).forEach(function (k) {
    var r = KPJ.clean(k);
    if (r.K && /^my-/.test(r.K.id) && pjShop(r.K.shop) && !out.mine.some(function (m) { return m.id === r.K.id; })) out.mine.push(r.K);
  });
  if (pjObj(x.best)) Object.keys(x.best).forEach(function (id) {
    var b = x.best[id];
    if (badKey(id) || id.length > 50 || !pjObj(b)) return;
    out.best[id] = { stars: Math.min(3, pjN(b.stars, 3)), net: Math.max(-1e7, Math.min(1e7, Math.round(Number(b.net) || 0))), n: pjN(b.n, 1e6) };
  });
  if (pjObj(x.cur)) Object.keys(x.cur).forEach(function (shop) {
    var c = x.cur[shop];
    if (!pjShop(shop) || !pjObj(c)) return;
    var K = pjKindOf(c, out.mine);
    if (!K || K.shop !== shop) return;
    var n = K.systems.length, sys = [];
    for (var i = 0; i < n; i++) {
      var s = Array.isArray(c.sys) && pjObj(c.sys[i]) ? c.sys[i] : {};
      sys.push({ open: s.open ? 1 : 0, way: KPJ.WAYS.indexOf(s.way) >= 0 ? s.way : '', stars: Math.min(3, pjN(s.stars, 3)),
        verdict: typeof s.verdict === 'string' && SIG_VERDICT.hasOwnProperty(s.verdict) ? s.verdict : '', bench: s.bench ? 1 : 0, tries: pjN(s.tries, PJ_TRIES) });
    }
    out.cur[shop] = { kind: K.id, mine: /^my-/.test(K.id) ? K : null, seed: pjN(c.seed, 4294967295), sys: sys, spent: pjN(c.spent, 1e7), used: pjN(c.used, 99), done: c.done ? 1 : 0 };
  });
  return out;
}
function pjSave(d) { save.x.proj = d; persist(); }
// A built-in kind by id, else the player's own (kept in the project itself, so removing it from Yours keeps the game).
function pjKindOf(c, mine) {
  if (!KPJ || !c) return null;
  var K = KPJ.find(String(c.kind || ''));
  if (K) return K;
  if (/^my-/.test(String(c.kind || ''))) {
    var r = c.mine ? KPJ.clean(c.mine) : { K: null };
    if (r.K && r.K.id === c.kind) return r.K;
    for (var i = 0; i < (mine || []).length; i++) if (mine[i].id === c.kind) return mine[i];
  }
  return null;
}
// The machine as rolled, with its par and the master's plan (worked out once a session: the roll is fixed by seed).
function pjRoll(K, seed) {
  var key = K.id + '|' + seed + '|' + KPJ.hash(JSON.stringify(K));
  if (!pjRollCache[key]) { var P = KPJ.roll(K, seed); pjRollCache[key] = { P: P, S: KPJ.solve(K, P) }; }
  return pjRollCache[key];
}
function pjLeft(K, P, c) { return { money: P.budget - c.spent, days: P.days - c.used }; }
function pjModel(K) { return KPJ.MODELS[K.model]; }
function pjBuyer(K, P) { return pjModel(K).buyers[P.buyer]; }
function pjMoney(n) { return (n < 0 ? '−' : '') + sigMoney(Math.abs(Math.round(n))); }
function pjDays(n) { return plural(n, 'day', 'days'); }
function pjKinds(shop) {
  if (!KPJ) return [];
  return KPJ.kinds(shop).concat(pjData().mine.filter(function (K) { return K.shop === shop; }));
}

/* ---------- a project's life ---------- */
function pjStart(shop, K, seed) {
  var d = pjData();
  if (seed === undefined) seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  d.cur[shop] = { kind: K.id, mine: /^my-/.test(K.id) ? K : null, seed: seed >>> 0, sys: K.systems.map(function () { return { open: 0, way: '', stars: 0, verdict: '', bench: 0, tries: 0 }; }), spent: 0, used: 0, done: 0 };
  pjSave(d);
  app.pjSheet = ''; app.pjRes = null;
  pjGo(shop);
}
// Damaged saved data may say more was spent or used than this machine ever had: held to its own money and days.
function pjCur(shop) {
  var d = pjData(), c = d.cur[shop];
  if (!c) return null;
  var K = pjKindOf(c, d.mine);
  if (!K) return null;
  var R = pjRoll(K, c.seed);
  c.spent = Math.min(c.spent, R.P.budget); c.used = Math.min(c.used, R.P.days);
  return { d: d, c: c, K: K, R: R };
}
// What the buyer pays now, and the stars, as if sold now.
function pjScore(o) {
  var st = o.c.sys.map(function (s) { return { open: !!s.open, way: s.way && !s.bench ? s.way : '', stars: s.bench ? 0 : s.stars }; });
  var r = KPJ.result(o.K, o.R.P, st, o.c.spent);
  r.stars = KPJ.stars(o.K, o.R.P, r.net, o.R.S.master);
  r.share = KPJ.share(o.K, o.R.P, r.net, o.R.S.master);
  return r;
}

/* ---------- the bench job for one system ---------- */
// A board in the system's own devices, broken fairly, its size from the condition (and a rebuild is one bigger).
function pjRig(shop, K, P, i, way, tries) {
  var s = K.systems[i], c = P.cond[i], step = KPJ.benchStep(c, way), base = sbDress(shop), out = null, lim = (KS.LIMITS2 && KS.LIMITS2.story) || 200;
  var dress = { shop: base.shop, skin: base.skin, w: base.w, loads: [0, 1, 2, 3].map(function (k) { return s.devices[k % s.devices.length]; }) };
  for (var t = 0; t < 30 && !out; t++) {
    try {
      var R = sbRng(KPJ.hash('kaput-proj-bench-' + K.id + '-' + P.seed + '-' + i + '-' + tries + '-' + t)), rig = sbRig(R, step, { dress: dress }), v = sbBreak(R, rig, step);
      if (!v || !v.C || !(v.par >= 2)) continue;
      delete rig.sbTrunk; delete rig.sbHot;
      var names = sbShuffle(R, s.devices.slice()), k = 0;
      // A system may name two things and the board lay three: the names go round again, and devices that then share
      // a name are numbered (kept inside the 16 letters a part's name may have), so no two read the same.
      var loads = rig.parts.filter(function (p) { return p.t === 'load'; }), same = Object.create(null), nth = Object.create(null);
      loads.forEach(function (p) { p.n = names[k++ % names.length]; same[p.n] = (same[p.n] || 0) + 1; });
      // A number another device already reads as (a system that feeds 'Lamp' and 'Lamp 2') is passed over for the next.
      var used = Object.create(null);
      loads.forEach(function (p) { if (same[p.n] === 1) used[p.n] = 1; });
      loads.forEach(function (p) {
        if (!(same[p.n] > 1)) return;
        var b = p.n, nm;
        do { nth[b] = (nth[b] || 0) + 1; nm = b.slice(0, 14).trim() + ' ' + nth[b]; } while (used[nm] && nth[b] < 9);
        used[nm] = 1; p.n = nm;
      });
      shpParts(shop, rig);
      var say = shpSay(rig, KS.newGame(v.C));
      if (!say) continue;
      rig.title = (K.machines[P.machine].name + ': ' + s.name).slice(0, 60);
      while (say.length > lim && say.lastIndexOf('. ') > 0) say = say.slice(0, say.lastIndexOf('. ') + 1);
      rig.story = say.slice(0, lim);
      if (!KS.validate(rig, 200000).ok) continue;
      out = rig;
    } catch (e) { /* try the next seed */ }
  }
  return out;
}
SIG_KINDS.proj = {
  label: function (src) { return 'Project · ' + String(src.sysName || 'a system').slice(0, 40); },
  logId: function (g) { return 'Project ' + String(g.src.kindId || '') + ' ' + String(g.src.sysName || ''); },
  leave: function (src) { if (!pjShop(src && src.shop)) return 'home'; app.pjShop = src.shop; return 'project'; },
  again: false,
  finish: function (g, res) {
    var s = g.src, d = pjData(), c = d.cur[s.shop];
    if (!c || c.seed !== s.seed || c.kind !== s.kindId || c.done || !c.sys[s.sys] || !c.sys[s.sys].bench) return;
    c.sys[s.sys].bench = 0; c.sys[s.sys].stars = res.stars; c.sys[s.sys].verdict = res.verdict;
    pjSave(d);
  },
  buttons: function (g) { return pjShop(g.src.shop) ? '<button class="btn tool" data-act="pj-go" data-shop="' + esc(g.src.shop) + '">Back to the project</button>' : ''; }
};

/* ---------- acts ---------- */
function pjActShop(el) { return pjShop(el && el.getAttribute('data-shop')); }
function pjActSys(o, el) { var i = Number(el && el.getAttribute('data-i')); return o && i >= 0 && i < o.K.systems.length && i === Math.floor(i) ? i : -1; }
ACT['pj-new'] = function (el) {
  var shop = pjActShop(el), id = el && el.getAttribute('data-kind'), K = null;
  if (!shop || typeof id !== 'string') return;
  pjKinds(shop).forEach(function (k) { if (k.id === id) K = k; });
  var o = pjCur(shop);
  // The player's own kind, edited or removed from the list since: the game kept it, so Another one still has it.
  if (!K && o && o.K.id === id && o.K.shop === shop) K = o.K;
  if (!K) { toast('That project is not here.'); return; }
  if (o && !o.c.done) { app.pjSure = shop + '|' + id; render(); return; }   // only pj-sure-go answers the question
  app.pjSure = '';
  pjStart(shop, K);
};
// The question belongs to the shop's Projects page: left open and walked away from, it is closed (and answers nothing).
AFTER_RENDER.push(function () { if (app.pjSure && app.screen !== 'proj-' + String(app.pjSure).split('|')[0]) app.pjSure = ''; });
// The same for the project's sheets and the Projects page's two (ui4.js dropPanels: a panel left open on one screen
// must not come back open on the next visit). Left by Back, they close, and nothing in them is committed.
AFTER_RENDER.push(function () {
  if (app.pjSheet && app.screen !== 'project') app.pjSheet = '';
  if (app.pjWrite && app.screen !== 'proj-' + app.pjWrite.shop) app.pjWrite = null;
  if (app.pjCode && app.screen !== 'proj-' + app.pjCode.shop) app.pjCode = null;
  if (app.pjGone && app.screen !== 'proj-' + app.pjGone.shop) app.pjGone = null;
});
ACT['pj-sure-close'] =function () { if (app.pjSure) { app.pjSure = ''; render(); } };
ACT['pj-sure-go'] = function () {
  var p = String(app.pjSure || '').split('|'), shop = pjShop(p[0]), K = null;
  app.pjSure = '';
  if (!shop) { render(); return; }
  pjKinds(shop).forEach(function (k) { if (k.id === p[1]) K = k; });
  if (K) pjStart(shop, K); else render();
};
ACT['pj-sys'] = function (el) { var shop = pjActShop(el), o = pjCur(shop), i = pjActSys(o, el); if (i >= 0 && !o.c.done) { app.pjSheet = 'sys-' + i; render(); } };
ACT['pj-close'] = function () { if (app.pjSheet) { app.pjSheet = ''; render(); } };
ACT['pj-sheet'] = function (el) { var s = el && el.getAttribute('data-s'); if (['buyer', 'how', 'sell'].indexOf(s) >= 0) { app.pjSheet = s; app.pjHow = 0; render(); } };
ACT['pj-how-pg'] = function (el) { var p = Number(el && el.getAttribute('data-p')); if (p >= 0 && p <= 3 && p === Math.floor(p)) { app.pjHow = p; render(); } };
ACT['pj-open'] = function (el) {
  var shop = pjActShop(el), o = pjCur(shop), i = pjActSys(o, el);
  if (i < 0 || o.c.done || o.c.sys[i].open) return;
  if (pjLeft(o.K, o.R.P, o.c).days < 1) { toast('No days left to open it up.'); return; }
  o.c.sys[i].open = 1; o.c.used++;
  pjSave(o.d);
  render();
};
ACT['pj-way'] = function (el) {
  var shop = pjActShop(el), o = pjCur(shop), i = pjActSys(o, el), way = el && el.getAttribute('data-way');
  if (i < 0 || o.c.done || KPJ.WAYS.indexOf(way) < 0) return;
  var s = o.c.sys[i], c = o.R.P.cond[i];
  if (!s.open || !(c > 0) || s.way) return;
  var x = KPJ.cost(o.K.systems[i], c, way), left = pjLeft(o.K, o.R.P, o.c);
  if (x.m > left.money) { toast('Not enough money left for that.'); return; }
  if (x.d > left.days) { toast('Not enough days left for that.'); return; }
  s.way = way; s.bench = 1; o.c.spent += x.m; o.c.used += x.d;
  pjSave(o.d);
  render();
};
ACT['pj-bench'] = function (el) {
  var shop = pjActShop(el), o = pjCur(shop), i = pjActSys(o, el);
  if (i < 0 || o.c.done || !o.c.sys[i].bench) return;
  var rig = pjRig(shop, o.K, o.R.P, i, o.c.sys[i].way, o.c.sys[i].tries);
  // No fair board in this visit's seeds: the next press draws from new ones (the same seeds would fail the same way).
  if (!rig) { o.c.sys[i].tries = pjNextTry(o.c.sys[i].tries); pjSave(o.d); toast('That bench job did not come together. Try again.'); return; }
  app.pjSheet = '';
  // Every visit is its own board: a bench left unfinished and come back to is never the board already tested.
  // Saved before the bench opens, since opening it may first settle the job that was on it (SIG_KINDS.proj.finish).
  o.c.sys[i].tries = pjNextTry(o.c.sys[i].tries); pjSave(o.d);
  sigStart(rig, { kind: 'proj', shop: shop, kindId: o.K.id, seed: o.c.seed, sys: i, sysName: o.K.systems[i].name });
};
// A fix that did not take can be tried again, on a new board, for a day.
ACT['pj-retry'] = function (el) {
  var shop = pjActShop(el), o = pjCur(shop), i = pjActSys(o, el);
  if (i < 0 || o.c.done) return;
  var s = o.c.sys[i];
  if (!s.way || s.bench || s.stars > 0) return;
  if (pjLeft(o.K, o.R.P, o.c).days < 1) { toast('No days left to try again.'); return; }
  s.bench = 1; s.tries = pjNextTry(s.tries); o.c.used++;
  pjSave(o.d);
  render();
};
ACT['pj-sell'] = function (el) {
  var shop = pjActShop(el), o = pjCur(shop);
  if (!o || o.c.done) return;
  var r = pjScore(o), b = o.d.best[o.K.id];
  o.c.done = 1;
  o.d.played++;
  if (!b || r.stars > b.stars || (r.stars === b.stars && r.net > b.net)) o.d.best[o.K.id] = { stars: r.stars, net: r.net, n: (b ? b.n : 0) + 1 };
  else b.n++;
  pjSave(o.d);
  app.pjSheet = '';
  render();
};
ACT['pj-drop'] = function (el) {
  var shop = pjActShop(el), d = pjData();
  if (!shop || !d.cur[shop]) return;
  delete d.cur[shop];
  pjSave(d);
  app.pjSheet = '';
  go('proj-' + shop);
};

/* ---------- player-made projects ---------- */
function pjShopIds() { return typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS.map(function (p) { return p.id; }) : []; }
// What was typed and not saved is kept in memory (app.pjDraft, never in the save) when the sheet is closed: a tap
// outside or Escape must not throw a long text away. Closing still saves nothing; the same sheet reopens with the text.
// One kept text per sheet (the new-project sheet of a shop, and each project being edited), so closing or saving one
// sheet never throws away what was typed in another.
function pjDraftKey(shop, from) { return shop + '|' + (from || ''); }
function pjDraft(shop, from) { var t = app.pjDraft, k = pjDraftKey(shop, from); return t && typeof t === 'object' && Object.prototype.hasOwnProperty.call(t, k) && typeof t[k] === 'string' ? t[k] : null; }
ACT['pj-write'] = function (el) { var shop = pjActShop(el); if (!shop) return; var t = pjDraft(shop, ''); app.pjWrite = { shop: shop, text: t !== null ? t : KPJ.TEMPLATE.replace('Shop: motorcycles', 'Shop: ' + shop), errs: [] }; render(); };
ACT['pj-write-close'] = function () {
  var w = app.pjWrite, ta = document.getElementById('pj-text');
  if (!w) return;
  if (!app.pjDraft || typeof app.pjDraft !== 'object') app.pjDraft = {};
  app.pjDraft[pjDraftKey(w.shop, w.from)] = ta && typeof ta.value === 'string' ? ta.value.slice(0, 20000) : w.text;
  app.pjWrite = null;
  render();
};
// from: the id of the project this one is an edit of. The edit takes its place in the list and keeps its stars
// (new text gives a new id, so without this an edit would be a second copy and could push the last one out).
// A full list takes no new project: one more would push the oldest out unasked. Returns false, and saves nothing.
var PJ_FULL = 'You already keep ' + PJ_MINE_MAX + ' projects of your own, the most there is room for. Remove one, in any shop, and try again.';
function pjAddMine(K, from) {
  var d = pjData(), at = -1;
  d.mine = d.mine.filter(function (m) { return m.id !== K.id; });
  if (typeof from === 'string' && from !== K.id) d.mine.forEach(function (m, i) { if (m.id === from) at = i; });
  if (at >= 0) {
    d.mine[at] = K;
    if (d.best[from] && !d.best[K.id]) { d.best[K.id] = d.best[from]; delete d.best[from]; }
  } else if (d.mine.length >= PJ_MINE_MAX) return false;
  else d.mine.unshift(K);
  pjSave(d);
  return true;
}
ACT['pj-write-check'] = function () {
  var w = app.pjWrite, ta = document.getElementById('pj-text');
  if (!w) return;
  w.text = ta ? String(ta.value || '').slice(0, 20000) : w.text;
  var r = KPJ.parseText(w.text, pjShopIds());
  if (!r.K) { w.errs = r.errors; render(); return; }
  if (!pjAddMine(r.K, w.from)) { w.errs = [PJ_FULL]; render(); return; }
  if (app.pjDraft && typeof app.pjDraft === 'object') delete app.pjDraft[pjDraftKey(w.shop, w.from)];
  app.pjWrite = null;
  toast('Saved to your projects in ' + shellShopOf(r.K.shop).name + '.');
  go('proj-' + r.K.shop);
};
ACT['pj-code'] = function (el) { var shop = pjActShop(el); if (shop) { app.pjCode = { shop: shop, errs: [] }; render(); } };
ACT['pj-code-close'] = function () { if (app.pjCode) { app.pjCode = null; render(); } };
ACT['pj-code-go'] = function () {
  var c = app.pjCode, ta = document.getElementById('pj-code-text');
  if (!c) return;
  // What was pasted stays in the box when it is refused (in memory only, never in the save), to be put right in place.
  // The cut is well past the longest code fromCode reads (40000 characters after KPJ1.), with room for line breaks and
  // a greeting around it: a refused code must come back whole, or the next press would call it damaged.
  if (ta && typeof ta.value === 'string') c.text = ta.value.slice(0, 60000);
  var r = KPJ.fromCode(ta ? ta.value : '');
  if (r.K && !/^my-/.test(r.K.id)) r.K.id = 'my-' + (KPJ.hash(JSON.stringify(r.K)) % 1e8).toString(36);
  // A code that carries the id of a project kept here but is not that project (only a code edited by hand does) comes
  // in as a new one under an id of its own: the kept project stays, and its stars stay with it.
  if (r.K && pjData().mine.some(function (m) { return m.id === r.K.id && JSON.stringify(m) !== JSON.stringify(r.K); })) r.K.id = 'my-' + (KPJ.hash(JSON.stringify(r.K)) % 1e8).toString(36);
  if (r.K && !pjShop(r.K.shop)) r ={ K: null, errors: ['That project names a shop this page does not have.'] };
  if (!r.K) { c.errs = r.errors; render(); return; }
  if (!pjAddMine(r.K)) { c.errs = [PJ_FULL]; render(); return; }
  app.pjCode = null;
  // A project going in the code's own shop is asked about first, on that shop's page, as pj-new asks.
  var o = pjCur(r.K.shop);
  if (o && !o.c.done) { app.pjSure = r.K.shop + '|' + r.K.id; go('proj-' + r.K.shop); return; }
  pjStart(r.K.shop, r.K);
};
ACT['pj-share'] = function (el) {
  var id = el && el.getAttribute('data-kind'), K = null;
  pjData().mine.forEach(function (m) { if (m.id === id) K = m; });
  if (!K) return;
  copyBox(KPJ.toCode(K), 'Your project as a code', 'Anyone can play it: on a shop’s Projects page, Play a code, and paste this.');
};
ACT['pj-edit'] = function (el) {
  var id = el && el.getAttribute('data-kind'), K = null;
  pjData().mine.forEach(function (m) { if (m.id === id) K = m; });
  if (K) { var t = pjDraft(K.shop, K.id); app.pjWrite = { shop: K.shop, text: t !== null ? t : KPJ.toText(K), errs: [], from: K.id }; render(); }
};
// Remove asks first (app.pjGone, in memory only): the text cannot be got back, and the button sits beside Edit.
// Only pj-gone-go removes; closing the question keeps the project.
ACT['pj-remove'] = function (el) {
  var id = el && el.getAttribute('data-kind'), K = null;
  if (typeof id !== 'string') return;
  pjData().mine.forEach(function (m) { if (m.id === id) K = m; });
  if (!K) return;
  app.pjGone = { shop: K.shop, id: id };
  render();
};
ACT['pj-gone-close'] = function () { if (app.pjGone) { app.pjGone = null; render(); } };
ACT['pj-gone-go'] = function () {
  var g = app.pjGone, d = pjData();
  app.pjGone = null;
  if (pjObj(g) && typeof g.id === 'string') {
    d.mine = d.mine.filter(function (m) { return m.id !== g.id; });
    pjSave(d);
  }
  render();
};

/* ---------- a shop's projects ---------- */
// What a project is worked on, in a word: a renovation's "machines" are buildings.
function pjThing(K) { return K && K.model === 'renovate' ? 'building' : 'machine'; }
// "A new machine every time." for a list of kinds: the word they share, or "one" where a shop has both.
function pjNewLine(list) {
  var w = list.length ? pjThing(list[0]) : 'machine';
  return 'A new ' + (list.every(function (K) { return pjThing(K) === w; }) ? w : 'one') + ' every time.';
}
function pjListView(shop) {
  return function () {
    var p = shellShopOf(shop), d = pjData(), o = pjCur(shop), list = pjKinds(shop);
    if (!p || !KPJ) return SCREENS.trades();
    var h = topBar() + '<div class="shell-sec pj-list" data-sec="work"><header class="section"><h1>' + esc(p.name) + ': projects</h1>' +
      '<p class="lede">A bigger job over several days. ' + pjNewLine(list) + '</p></header><div class="cards fit-fill">';
    if (o && !o.c.done) {
      var P = o.R.P, left = pjLeft(o.K, P, o.c);
      h += '<button class="row pj-row-cur" data-act="pj-go" data-shop="' + esc(shop) + '"><span class="row-title">Carry on: ' + esc(o.K.machines[P.machine].name) + '</span><span class="row-desc">' + esc(o.K.title) + ' for ' + esc(pjBuyer(o.K, P).name.toLowerCase()) + '.</span>' +
        '<span class="row-meta">' + pjMoney(left.money) + ' and ' + pjDays(left.days) + ' left</span></button>';
    }
    list.forEach(function (K) {
      var b = d.best[K.id], mine = /^my-/.test(K.id);
      h += '<div class="pj-kind"><button class="row" data-act="pj-new" data-shop="' + esc(shop) + '" data-kind="' + esc(K.id) + '"><span class="row-title">' + esc(K.title) + (mine ? ' <span class="chip">Yours</span>' : '') + '</span>' +
        '<span class="row-desc">' + esc(K.story) + '</span><span class="row-meta">' + (b ? shellStars(b.stars) + ' ' + plural(b.n, 'done', 'done') + ' · ' : '') + esc(pjModel(K).name) + ' · ' + plural(K.machines.length, pjThing(K), pjThing(K) + 's') + '</span></button>' +
        (mine ? '<div class="pj-mine-tools"><button class="btn small quiet" data-act="pj-share" data-kind="' + esc(K.id) + '">Code</button><button class="btn small quiet" data-act="pj-edit" data-kind="' + esc(K.id) + '">Edit</button><button class="btn small quiet" data-act="pj-remove" data-kind="' + esc(K.id) + '">Remove</button></div>' : '') + '</div>';
    });
    if (!list.length) h += '<p class="muted">No project in this shop yet. Write the first.</p>';
    h += '</div><div class="actions pj-make"><button class="btn small" data-act="pj-write" data-shop="' + esc(shop) + '">Write your own</button><button class="btn small quiet" data-act="pj-code" data-shop="' + esc(shop) + '">Play a code</button></div></div>';
    if (app.pjSure && app.pjSure.split('|')[0] === shop) h += fitSheet('pj-sure-close', 'Start a new one?', '<p>You have a project going here. A new one puts it aside for good.</p><div class="actions"><button class="btn" data-act="pj-sure-go">Start the new one</button><button class="btn quiet" data-act="pj-sure-close">Keep the old one</button></div>');
    if (app.pjGone && app.pjGone.shop === shop) {
      var gone = d.mine.filter(function (m) { return m.id === app.pjGone.id; })[0];
      if (gone) h += fitSheet('pj-gone-close', 'Remove this project?', '<p>“' + esc(gone.title) + '” goes from your projects for good. A game of it already going stays.</p><div class="actions"><button class="btn" data-act="pj-gone-go">Remove it</button><button class="btn quiet" data-act="pj-gone-close">Keep it</button></div>');
    }
    if (app.pjWrite && app.pjWrite.shop === shop) h += pjWriteSheet();
    if (app.pjCode && app.pjCode.shop === shop) h += fitSheet('pj-code-close', 'Play a code', '<p class="muted">Paste a project code (it starts KPJ1.).</p><textarea id="pj-code-text" class="pj-code" rows="4" spellcheck="false" aria-label="Project code">' + esc(typeof app.pjCode.text === 'string' ? app.pjCode.text : '') + '</textarea>' +
      pjErrs(app.pjCode.errs) + '<div class="actions"><button class="btn" data-act="pj-code-go">Play it</button></div>');
    return h;
  };
}
function pjErrs(errs) { return errs && errs.length ? '<div role="alert"><ul class="pj-errs">' + errs.slice(0, 6).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>' : ''; }   // said aloud: nothing was saved
function pjWriteSheet() {
  var w = app.pjWrite, errs = w.errs && w.errs.length ? w.errs : null;
  // On a phone the sheet has no room for the introduction, the text and six reasons at once: while there are
  // reasons they take the introduction's place, the first three and a count of the rest (they come in line order).
  var tight = errs && typeof sgPhone === 'function' && sgPhone();
  if (tight && errs.length > 3) errs = errs.slice(0, 3).concat('And ' + (errs.length - 3) + ' more. Put these right first.');
  return fitSheet('pj-write-close', 'Write your own project', (tight ? '' : '<p class="muted">Edit the example. A Look line is what anyone sees for free: A could be fine or tired, B tired or bad, C bad or wrecked. Repeat a Look line for variety.</p>') +
    '<textarea id="pj-text" class="pj-text" rows="8" spellcheck="false" aria-label="Your project">' + esc(w.text) + '</textarea>' + pjErrs(errs) +
    '<div class="actions"><button class="btn" data-act="pj-write-check">Check and save</button></div>', 'pj-write-sheet');
}

/* ---------- the project ---------- */
function pjSysState(o, i) {
  var s = o.c.sys[i], c = o.R.P.cond[i], W = pjModel(o.K).ways;
  if (!s.open) return ['', 'Not opened'];
  if (c === 0) return ['ok', 'Fine'];
  if (!s.way) return ['open', KPJ.COND[c] + ': choose'];
  if (s.bench) return ['bench', 'To the bench'];
  if (s.stars > 0) return ['done', shellStars(s.stars)];
  return ['fail', 'Did not take'];
}
// The project screen shows app.pjShop's project; after a reload, the last shop played.
function pjGo(shop) { var d = pjData(); app.pjShop = shop; if (d.last !== shop) { d.last = shop; pjSave(d); } go('project'); }
ACT['pj-go'] = function (el) { var shop = pjActShop(el); if (shop && pjCur(shop)) pjGo(shop); };
function pjNow() { var s = pjShop(app.pjShop) || pjData().last; return pjShop(s) ? s : ''; }
SCREENS.project = function () {
  var shop = pjNow();
  BACK_TO.project = shop ? ['proj-' + shop, 'Projects'] : ['trades', 'Shops'];
  if (typeof SHELL_OWNER !== 'undefined') SHELL_OWNER.project = 'today';
  return shop && pjCur(shop) ? pjPlayView(shop)() : SCREENS.trades();
};
BACK_TO.project = ['trades', 'Shops'];
function pjPlayView(shop) {
  return function () {
    var o = pjCur(shop);
    if (!o || !KPJ) return SCREENS['proj-' + shop]();
    if (o.c.done) return pjDoneView(o, shop);
    pjFirst();
    var K = o.K, P = o.R.P, M = K.machines[P.machine], left = pjLeft(K, P, o.c), B = pjBuyer(K, P);
    var h = topBar() + '<div class="shell-sec pj-play" data-sec="work"><header class="pj-head"><p class="eyebrow">' + esc(K.title) + '</p><h1>' + esc(M.name) + '</h1>' +
      '<p class="pj-line">' + esc(M.line) + '</p></header>' +
      '<div class="pj-stats" role="group" aria-label="Where you stand"><button class="pj-stat" data-act="pj-sheet" data-s="buyer"><span class="pj-k">For</span><span class="pj-v">' + esc(B.name) + '</span></button>' +
      '<span class="pj-stat"><span class="pj-k">Money</span><span class="pj-v">' + pjMoney(left.money) + '</span></span>' +
      '<span class="pj-stat"><span class="pj-k">Days</span><span class="pj-v">' + left.days + ' of ' + P.days + '</span></span></div><div class="pj-sys">';
    K.systems.forEach(function (s, i) {
      var st = pjSysState(o, i);
      h += '<button class="pj-s pj-' + (st[0] || 'new') + '" data-act="pj-sys" data-shop="' + esc(shop) + '" data-i="' + i + '"><span class="pj-sn">' + esc(s.name) + '</span><span class="pj-st">' + st[1] + '</span>' +
        '<span class="pj-look">' + esc(P.lines[i]) + '</span></button>';
    });
    var any = o.c.sys.some(function (x) { return x.way && !x.bench; });
    h += '</div><div class="actions pj-acts"><button class="btn' + (any ? ' tool' : ' quiet') + '" data-act="pj-sheet" data-s="sell">' + esc(pjModel(K).done) + '</button><button class="btn small quiet" data-act="pj-sheet" data-s="how">How it works</button></div></div>';
    return h + pjSheetHTML(o, shop);
  };
}
function pjSheetHTML(o, shop) {
  var s = String(app.pjSheet || ''), K = o.K, P = o.R.P, Mo = pjModel(K), left = pjLeft(K, P, o.c), m;
  if (s === 'buyer') {
    var B = pjBuyer(K, P);
    return fitSheet('pj-close', esc(B.name), '<p>' + esc(B.line) + '</p><p class="muted">They pay for the whole thing: every system counts by how much it matters. Anything you never opened, they take to be as bad as its look allows.</p>');
  }
  if (s === 'how') return fitSheet('pj-close', 'How it works', pjHowPages(K, app.pjHow | 0));
  if (s === 'sell') {
    var bench = o.c.sys.filter(function (x) { return x.bench; }).length;
    return fitSheet('pj-close', esc(Mo.done) + '?', '<p>' + (bench ? plural(bench, 'system is', 'systems are') + ' still waiting for the bench and will count as not done. ' : '') + 'The buyer looks it over and makes an offer. That ends the project.</p>' +
      '<div class="actions"><button class="btn" data-act="pj-sell" data-shop="' + esc(shop) + '">' + esc(Mo.done) + '</button><button class="btn quiet" data-act="pj-close">Not yet</button></div>');
  }
  if ((m = /^sys-(\d)$/.exec(s)) && Number(m[1]) < K.systems.length) {
    var i = Number(m[1]), sy = K.systems[i], st = o.c.sys[i], c = P.cond[i], body = '<p class="pj-look-big">' + esc(P.lines[i]) + '</p>', A = ' data-shop="' + esc(shop) + '" data-i="' + i + '"';
    if (!st.open) body += '<p class="muted">Feeds: ' + esc(sy.devices.join(', ')) + '.</p><div class="actions"><button class="btn" data-act="pj-open"' + A + (left.days < 1 ? ' disabled' : '') + '>' + esc(Mo.open) + ' · 1 day</button></div>' + (left.days < 1 ? '<p class="muted">No days left to open it up.</p>' : '');   // a greyed button says why, in words
    else if (c === 0) body += '<p><b>It is fine.</b> Nothing to do here.</p>';
    else if (!st.way) {
      body += '<p><b>' + esc(KPJ.COND[c]) + '.</b> How will you put it right?</p><div class="pj-ways">';
      // A rebuild's bench job is one size up, except where the state alone already gives the biggest (KPJ.benchStep).
      var bigger = KPJ.benchStep(c, 'rebuild') > KPJ.benchStep(c, 'orig');
      KPJ.WAYS.forEach(function (w) {
        var x = KPJ.cost(sy, c, w), can = x.m <= left.money && x.d <= left.days;
        body += '<button class="row" data-act="pj-way" data-way="' + w + '"' + A + (can ? '' : ' disabled') + '><span class="row-title">' + esc(Mo.ways[w][0]) + '</span><span class="row-desc">' + esc(w === 'rebuild' && !bigger && Mo.ways[w][2] ? Mo.ways[w][2] : Mo.ways[w][1]) + '</span>' +
          '<span class="row-meta">' + pjMoney(x.m) + ' · ' + pjDays(x.d) + (!can ? ' · not enough ' + (x.m > left.money ? x.d > left.days ? 'money or days' : 'money' : 'days') + ' left' : w === 'rebuild' && bigger ? ' · bigger bench job' : '') + '</span></button>';
      });
      body += '</div><p class="muted">Or leave it as it is: close this.</p>';
    } else if (st.bench) body += '<p><b>' + esc(KPJ.COND[c]) + '.</b> You chose “' + esc(Mo.ways[st.way][0]) + '”. The parts are in. Now find what is wrong on ' + esc(Mo.place) + ' and fix it.</p><div class="actions"><button class="btn tool" data-act="pj-bench"' + A + '>To the bench</button></div>';
    else if (st.stars > 0) body += '<p><b>Done.</b> ' + esc(Mo.ways[st.way][0]) + ', ' + shellStars(st.stars) + ' on the bench.</p>';
    else body += '<p><b>The fix did not take.</b> The parts are in; the fault is still there. Try again on a new board for a day, or leave it.</p><div class="actions"><button class="btn" data-act="pj-retry"' + A + (left.days < 1 ? ' disabled' : '') + '>Try again · 1 day</button></div>' + (left.days < 1 ? '<p class="muted">No days left to try again.</p>' : '');
    return fitSheet('pj-close', esc(sy.name), body);
  }
  return '';
}
// The first project ever opens How it works by itself, once. Closing it starts nothing.
function pjFirst() {
  var d = pjData();
  if (d.seen) return;
  d.seen = 1; pjSave(d);
  app.pjSheet = 'how'; app.pjHow = 0;
}
function pjHowPages(K, pg) {
  var Mo = pjModel(K), pages = [
    ['The idea', '<p>You have money and days. Every system is in some state: fine, tired, bad or wrecked. You cannot see which until you open it.</p><p>When you are done, the buyer makes an offer. Your result is the offer less what you spent.</p>'],
    ['Looking', '<p>The line under each system is a free look. It always fits two states next to each other, never one.</p><p>' + esc(Mo.open) + ' to see the truth: it takes a day. A system you never open, the buyer takes to be as bad as its look allows.</p>'],
    ['Three ways', '<p><b>' + esc(Mo.ways.orig[0]) + '</b>: costly and quick. <b>' + esc(Mo.ways.pattern[0]) + '</b>: cheap, not like the original. <b>' + esc(Mo.ways.rebuild[0]) + '</b>: cheap and true to the original, a day longer, and a bigger bench job unless the system is wrecked.</p><p>The worse the state, the more each costs. What each is worth depends on the buyer.</p>'],
    ['Stars', '<p>Every fix ends on the bench: find the fault and fix it. Fewer bench stars, less paid for that system.</p><p>The stars compare what you made with what a master would have made from the same ' + pjThing(K) + ', knowing only what the looks told them.</p>']];
  pg = Math.max(0, Math.min(pages.length - 1, pg));
  return '<div class="man-tabs">' + pages.map(function (p, i) { return '<button class="man-tab" data-act="pj-how-pg" data-p="' + i + '" aria-pressed="' + (i === pg) + '">' + esc(p[0]) + '</button>'; }).join('') + '</div>' + pages[pg][1];
}
function pjWayWord(K, w) { return w ? pjModel(K).ways[w][0] : ''; }
function pjDoneView(o, shop) {
  var K = o.K, P = o.R.P, r = pjScore(o), Mm = o.R.S.master, mres = KPJ.result(K, P, Mm.plan.map(function (p) { return { open: p.open, way: p.way, stars: p.way ? 3 : 0 }; }), Mm.spent);
  var h = topBar() + '<div class="shell-sec pj-play pj-done" data-sec="work"><header class="pj-head"><p class="eyebrow">' + esc(K.title) + ' · ' + esc(pjModel(K).done) + '</p><h1>' + esc(K.machines[P.machine].name) + '</h1>' +
    '<p class="pj-res">' + shellStars(r.stars) + ' ' + esc(pjBuyer(K, P).name) + ' paid ' + pjMoney(r.offer) + '. You spent ' + pjMoney(r.spent) + ': <b>' + pjMoney(r.net) + '</b>. The master: ' + pjMoney(Mm.net) + '.</p></header>' +
    // A player's project can have six systems under long names: the table takes what the window has left (fitFill).
    '<div class="fit-fill"><table class="pj-tab"><thead><tr><th>System</th><th>Was</th><th>You</th><th>Master</th></tr></thead><tbody>';
  K.systems.forEach(function (s, i) {
    var x = r.rows[i], mp = Mm.plan[i], st = o.c.sys[i];
    var you = !x.open ? 'Not opened' : P.cond[i] === 0 ? 'Opened' : !st.way ? 'Left as it was' : st.bench ? 'Not done' : (pjWayWord(K, st.way) + (st.stars ? ' ' + '★★★'.slice(0, st.stars) : ' ✗'));
    var ms = !mp.open ? 'Not opened' : P.cond[i] === 0 ? 'Opened' : mp.way ? pjWayWord(K, mp.way) : 'Left as it was';
    h += '<tr><td>' + esc(s.name) + '</td><td>' + esc(KPJ.COND[P.cond[i]]) + '</td><td>' + esc(you) + ' <span class="muted">' + pjMoney(x.v) + '</span></td><td>' + esc(ms) + ' <span class="muted">' + pjMoney(mres.rows[i].v) + '</span></td></tr>';
  });
  h += '</tbody></table></div><div class="actions"><button class="btn tool" data-act="pj-new" data-shop="' + esc(shop) + '" data-kind="' + esc(K.id) + '">Another one</button>' +
    '<button class="btn quiet" data-act="pj-share-res" data-shop="' + esc(shop) + '">Share result</button><button class="btn quiet" data-act="go" data-to="proj-' + esc(shop) + '">All projects</button></div></div>';
  return h;
}
ACT['pj-share-res'] = function (el) {
  var shop = pjActShop(el), o = pjCur(shop);
  if (!o || !o.c.done) return;
  var r = pjScore(o), K = o.K, P = o.R.P;
  shareText('Kaput project: ' + K.title + ', ' + K.machines[P.machine].name + '\n' + '★★★'.slice(0, r.stars) + '☆☆☆'.slice(0, 3 - r.stars) + '  ' + pjMoney(r.net) + ' vs the master ' + pjMoney(o.R.S.master.net) + '\n' +
    o.c.sys.map(function (s) { return !s.open ? '⬜' : !s.way ? '🟩' : s.bench ? '⬛' : s.stars ? ['', '🟥', '🟧', '🟨'][s.stars] : '❌'; }).join(''));
};

/* ---------- on the shop's page ---------- */
if (KPJ && typeof SHELL_SHOPS !== 'undefined') {
  SHELL_SHOPS.forEach(function (p) {
    var id = p.id;
    SCREENS['proj-' + id] = pjListView(id);
    if (typeof SHELL_OWNER !== 'undefined') { SHELL_OWNER['proj-' + id] = 'today'; }
    BACK_TO['proj-' + id] = ['shop-' + id, p.name];
    ROW_ICON['proj-' + id] = 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6';
    HOME_ROWS.push({ section: 'trades', group: p.name, order: 38, html: function () {
      var o = pjCur(id), d = pjData(), ks = pjKinds(id), done = 0;
      if (!ks.length) return rowButton('proj-' + id, 'Projects', 'None here yet. Write the first one for this shop.', 'Write one');
      ks.forEach(function (K) { if (d.best[K.id] && d.best[K.id].stars > 0) done++; });
      return rowButton('proj-' + id, 'Projects', o && !o.c.done ? 'Carry on: ' + esc(o.K.machines[o.R.P.machine].name) + '.' : esc(ks.map(function (K) { return K.title; }).join(', ')) + '. ' + pjNewLine(ks),
        o && !o.c.done ? 'In progress' : done + '/' + ks.length + ' done');
    } });
  });
}
