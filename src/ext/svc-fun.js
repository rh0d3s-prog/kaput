/* Fun things you earn (2026-12-23). Nothing here is paid for and nothing here makes a job easier.

   Awards    a new family of medals, Shop life, for showing up, clean work and a shop that fills up, plus a few more
             surprises. They live with the other medals (src/ext/achieve.js) and are worked out from what is already
             saved: the shift (src/ext/shift.js), the shop (src/ext/svc-myshop.js) and the results.
   Titles    every medal earned is a title you may wear. It shows under your rank on You and in what you share.
             Picked on the Achievements screen. Saved in save.x.fun = { title: medal id }.

   The paint for the shop's wall, which a rank unlocks, is in svc-myshop.js with the rest of the shop. */
function funData() {
  var raw = save.x.fun, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, d = { title: '' };
  if (typeof r.title === 'string' && r.title.length < 60 && !badKey(r.title)) d.title = r.title;
  save.x.fun = d;
  return d;
}
function funNum(f) { try { var v = f(); return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; } catch (e) { return 0; } }
// Figures the awards read. Each is safe on any save and never throws.
function funBestDays() { return funNum(function () { var d = shData(), sd = sigData(); return Math.max(shBest(d, sd), shStreak(d, sd, todayKey()).n); }); }
function funBestRun() { return funNum(function () { var d = shData(); return Math.max(d.run, d.runBest); }); }
function funOwned() { return funNum(function () { return Object.keys(msKit().own).length; }); }
function funTips() { return funNum(function () { msTakings(); return msTips(); }); }
function funFullShifts() { return funNum(function () { var d = shData(), n = 0; Object.keys(d.days).forEach(function (k) { if (d.days[k].f) n++; }); return n; }); }
function funDailyProofs() {
  return funNum(function () { var m = sigData().daily, n = 0; Object.keys(m).forEach(function (k) { var r = sigGet(m, k); if (r && (r.verdict === 'proven' || r.verdict === 'cleared')) n++; }); return n; });
}
function funShopsWorked() {
  return funNum(function () {
    var d = sigData(), n = 0;
    shellShops().forEach(function (id) { var any = false; shellShopSets(id).forEach(function (s) { (s.jobs || []).forEach(function (j) { if (!any && shellJobDone(sigGet(d.jobs, j.id))) any = true; }); }); if (any) n++; });
    return n;
  });
}
function funThreeStars() {
  return funNum(function () {
    var d = sigData(), n = 0, seen = {};
    shellTradeSets().forEach(function (s) { (s.jobs || []).forEach(function (j) { if (!j || seen['$' + j.id]) return; seen['$' + j.id] = 1; var r = sigGet(d.jobs, j.id); if (shellJobDone(r) && r.stars === 3) n++; }); });
    return n;
  });
}
function funHas(id) { return { n: funNum(function () { return msKit().own[id] ? 1 : 0; }), of: 1 }; }

ACH_FAMILIES.splice(ACH_FAMILIES.length - 1, 0, { id: 'life', name: 'Shop life', line: 'Showing up, clean work, and a shop that fills up.' });
(function () {
  var at = 0;
  ACH.forEach(function (a, i) { if (a.fam === 'learning') at = i + 1; });
  [
    { id: 'regular-hours', fam: 'life', title: 'Regular hours', how: 'Work days in a row. One missed day a week is forgiven.', tiers: [3, 14, 50], value: funBestDays },
    { id: 'full-shift', fam: 'life', title: 'Full shift', how: 'Do everything on the day’s shift.', tiers: [1, 7, 30], value: funFullShifts },
    { id: 'job-of-the-day', fam: 'life', title: 'Morning paper', how: 'Prove the job of the day.', tiers: [3, 15, 50], value: funDailyProofs },
    { id: 'on-a-roll', fam: 'life', title: 'On a roll', how: 'Job after job proven at par or for the fair bill, with no wrong fix and no hint (the clean run). A job proven with the Coach on does not add to it. A job played again does not count.', tiers: [3, 7, 15], value: funBestRun },
    { id: 'three-for-three', fam: 'life', title: 'Three for three', how: 'Hold three stars on written jobs.', tiers: [5, 40, 150], value: funThreeStars },
    { id: 'all-trades', fam: 'life', title: 'Jack of all trades', how: 'Fix a job in different shops.', tiers: [3, 8, 15], value: funShopsWorked },
    { id: 'keep-the-change', fam: 'life', title: 'Keep the change', how: 'Earn tips. A three-star job leaves one.', tiers: [50, 500, 2000], value: funTips },
    { id: 'home-from-home', fam: 'life', title: 'Home from home', how: 'Buy things for your shop.', tiers: [1, 5, 10], value: funOwned }
  ].forEach(function (a) { ACH.splice(at++, 0, a); });
  [
    { id: 'early-bird', fam: 'surprise', surprise: true, title: 'Early bird', hint: 'The first customer is waiting at the door.', how: 'Prove a job between five and seven in the morning.', value: function (A) { return { n: A.n.early ? 1 : 0, of: 1 }; } },
    { id: 'open-sign', fam: 'surprise', surprise: true, title: 'Open for business', hint: 'People have to find the place.', how: 'Hang the painted sign in your shop.', value: function () { return funHas('sign'); } },
    { id: 'supervisor', fam: 'surprise', surprise: true, title: 'Shop supervisor', hint: 'Somebody has to watch you work.', how: 'Take in the shop cat.', value: function () { return funHas('cat'); } },
    { id: 'house-calls', fam: 'surprise', surprise: true, title: 'House calls', hint: 'Some customers cannot come to you.', how: 'Buy the van.', value: function () { return funHas('van'); } }
  ].forEach(function (a) { ACH.push(a); });
})();

// A job that has just ended is looked at once: the early bird, then every medal (the clean run, the tips and the
// streak change after the play screen has reported, so they are checked here). Menu screens check too, so a thing
// bought for the shop earns its medal where the player is looking.
function funWatch(g) {
  if (!g || !g.recorded || g.funSeen) return false;
  g.funSeen = 1;
  try {
    var G = g.G || {}, h = new Date().getHours();
    if ((G.verdict === 'proven' || G.verdict === 'cleared') && h >= 5 && h < 7) { achStore().n.early = 1; persist(); }
  } catch (e) { /* medals are a courtesy */ }
  return true;
}
AFTER_RENDER.push(function () {
  var a = funWatch(app.sig), b = funWatch(app.tree), at = '';
  try { at = String(location.hash || ''); } catch (e) { at = ''; }
  if (!(a || b || at === '#myshop' || at === '#you' || at === '#home')) return;
  try { if (achAward().length) persist(); } catch (e) { /* never an error */ }
});

/* ---------- titles ---------- */
// The titles a player may wear: one per medal earned, in the medals' own order. [[id, title]]
function funTitles() {
  var A = achStore(), out = [];
  ACH.forEach(function (D) { if (A.got[D.id]) out.push([D.id, String(D.title)]); });
  return out;
}
// The title worn, or '' (none picked, or its medal is not in this save).
function funTitle() {
  var id = funData().title, t = '';
  if (id) funTitles().forEach(function (x) { if (x[0] === id) t = x[1]; });
  return t;
}
function funTitlePer() { var h = typeof window !== 'undefined' && Number(window.innerHeight); return h > 0 && h < 700 ? 6 : 8; }
// The line under the medal count, and the sheet it opens.
function funTitleRow() {
  var t = funTitle();
  return '<p class="fun-title-row">Your title: <button class="link" data-act="fun-title">' + (t ? esc(t) : 'none yet') + '</button></p>';
}
function funTitleSheet() {
  if (!app.funTitle) return '';
  var list = funTitles(), cur = funData().title, per = funTitlePer(), pages = Math.max(1, Math.ceil(list.length / per));
  var pg = Math.max(0, Math.min(pages - 1, Math.floor(Number(app.funTitlePg)) || 0)), h = '';
  if (!list.length) return fitSheet('fun-title-close', 'Your title', '<p>Every medal you earn is a title you can wear. It shows under your rank and in what you share.</p><p class="muted">No medals yet. The first ones come quickly.</p>', 'fun-title-sheet');
  h += '<p class="muted">Every medal you earn is a title. It shows under your rank and in what you share.</p><div class="fun-titles">';
  list.slice(pg * per, pg * per + per).forEach(function (x) {
    h += '<button class="fun-pick' + (x[0] === cur ? ' on' : '') + '" data-act="fun-title-pick" data-id="' + esc(x[0]) + '" aria-pressed="' + (x[0] === cur ? 'true' : 'false') + '">' + esc(x[1]) + '</button>';
  });
  h += '</div><div class="fit-seg fun-title-nav">' + (pages > 1 ? '<button class="btn small" data-act="fun-title-page" data-d="-1"' + (pg <= 0 ? ' disabled' : '') + '>Previous</button><span class="chip">' + (pg + 1) + ' of ' + pages + '</span>' +
    '<button class="btn small" data-act="fun-title-page" data-d="1"' + (pg >= pages - 1 ? ' disabled' : '') + '>Next</button>' : '') +
    (cur ? '<button class="btn small quiet" data-act="fun-title-pick" data-id="">Wear none</button>' : '') + '</div>';
  return fitSheet('fun-title-close', 'Your title', h, 'fun-title-sheet');
}
ACT['fun-title'] = function () { app.funTitle = true; app.funTitlePg = 0; render(); };
ACT['fun-title-close'] = function () { if (app.funTitle) { app.funTitle = false; render(); } };
// Left open and walked away from (the phone's Back button), the sheet must not be open on the next visit.
AFTER_RENDER.push(function () { if (app.funTitle && app.screen !== 'achievements') app.funTitle = false; });
// The step is taken from the page that is on the screen (the stored one can be past the end after the window grew
// and the pages got fewer), and the result is kept inside the pages there are.
ACT['fun-title-page'] = function (el) {
  var pages = Math.max(1, Math.ceil(funTitles().length / funTitlePer())), pg = Math.max(0, Math.min(pages - 1, Math.floor(Number(app.funTitlePg)) || 0));
  app.funTitlePg = Math.max(0, Math.min(pages - 1, pg + (el.getAttribute('data-d') === '-1' ? -1 : 1)));
  render();
};
ACT['fun-title-pick'] = function (el) {
  var id = el.getAttribute('data-id'), ok = id === '';
  if (typeof id !== 'string') return;
  funTitles().forEach(function (x) { if (x[0] === id) ok = true; });
  if (!ok) return;
  funData().title = id; persist();
  app.funTitle = false;
  toast(id ? 'Title: ' + funTitle() + '.' : 'No title worn.');
  render();
};
