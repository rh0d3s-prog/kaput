/* The job of the week (#week): one deep system a week, the same for everyone, Monday to Sunday.

   The pick is one job out of every deep system (the sets whose jobs have a tree), ordered by set and job id and
   chosen by the week's Monday. The first time a week is looked at its pick is written down, so new content landing
   mid-week does not move a player's job. Solving it during its week pays WK_PAY shift points, once. It is an
   ordinary set job: its own result, stars and record are untouched.

   On Work it is a row under Challenges. On Today it takes the deep-system card's place only when the system belongs
   to the player's own shop (the picked shop decides what Today leads with), until it is done.
   Saved in save.x.week = { weeks: { 'YYYY-MM-DD' (a Monday): { set, id, done } } }, the last WK_KEEP weeks. */
var WK_PAY = 30, WK_KEEP = 26, WK_KEY = /^\d{4}-\d{2}-\d{2}$/;
function wkMonday(key) {
  var p = keyParts(key), t = new Date(p[0], p[1], p[2]);
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return keyOf(t);
}
function wkDaysLeft(key) { var p = keyParts(key); return 7 - ((new Date(p[0], p[1], p[2]).getDay() + 6) % 7); }   // today counts
function wkData() {
  var raw = save.x.week, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, d = { weeks: {} };
  var ws = r.weeks && typeof r.weeks === 'object' && !Array.isArray(r.weeks) ? r.weeks : {};
  Object.keys(ws).filter(function (k) { var x = ws[k]; return WK_KEY.test(k) && x && typeof x === 'object' && typeof x.set === 'string' && typeof x.id === 'string' && x.set.length <= 80 && x.id.length <= 80 && !badKey(x.id); })
    .sort().slice(-WK_KEEP).forEach(function (k) { d.weeks[k] = { set: ws[k].set, id: ws[k].id, done: ws[k].done === 1 || ws[k].done === true ? 1 : 0 }; });
  save.x.week = d;
  return d;
}
function wkHas(d, k) { return Object.prototype.hasOwnProperty.call(d.weeks, k); }
function wkPool() {
  var out = [];
  sigSets().forEach(function (s) {
    (s.jobs || []).forEach(function (j) {
      var tree = false;
      try { tree = !!window.KaputSignalContent.isTreeJob(j); } catch (e) { tree = false; }
      if (tree && typeof j.id === 'string' && !badKey(j.id)) out.push({ set: s.id, id: j.id });
    });
  });
  return out.sort(function (a, b) { return a.set < b.set ? -1 : a.set > b.set ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0; });
}
// This week's job: { monday, set, id, done, f: { set, job } }, or null when there is no deep system to offer.
function wkNow() {
  var d = wkData(), mon = wkMonday(todayKey()), w = wkHas(d, mon) ? d.weeks[mon] : null, f = w ? sigFindJob(w.set, w.id) : null;
  if (!f) {
    var pool = wkPool();
    if (!pool.length) return null;
    var pick = pool[hashStr('kaput-week-' + mon) % pool.length];
    w = d.weeks[mon] = { set: pick.set, id: pick.id, done: 0 };
    f = sigFindJob(w.set, w.id);
    if (!f) return null;
  }
  return { monday: mon, set: w.set, id: w.id, done: !!w.done, f: f };
}
// A finished job, seen once: the week's job, solved in its week.
function wkWatch(g) {
  if (!g || !g.recorded || g.wkSeen) return;
  g.wkSeen = 1;
  if (!(g.G && g.G.solved && g.src && g.src.kind === 'job')) return;
  var w = null;
  try { w = wkNow(); } catch (e) { w = null; }
  if (!w || w.done || g.src.id !== w.id || g.src.set !== w.set) return;
  wkData().weeks[w.monday].done = 1;
  var rank = '';
  try { if (typeof shPay === 'function') rank = shPay(WK_PAY); } catch (e) { /* the shift is optional */ }
  persist();
  toast('Job of the week done. ' + WK_PAY + ' points.' + rank);
}
AFTER_RENDER.push(function () { wkWatch(app.tree); wkWatch(app.sig); });
function wkLeftText() { var n = wkDaysLeft(todayKey()); return n === 1 ? 'last day' : n + ' days left'; }
function wkStartBtn(w, cls) { return '<button class="btn ' + cls + '" data-act="sig-job" data-set="' + esc(w.set) + '" data-id="' + esc(w.id) + '">' + (w.done ? 'Play it again' : 'Take the job') + '</button>'; }
// The card on Today, in the deep-system card's place, until the week's job is done ('' then, and the shop's own card returns).
function wkCard() {
  var w = null;
  try { w = wkNow(); } catch (e) { w = null; }
  if (!w || w.done) return '';
  var mine = false;
  try { mine = !!shellShop() && shellShopSets(shellShop()).some(function (s) { return s.id === w.set; }); } catch (e) { mine = false; }
  if (!mine) return '';
  var c = sigJobCard(w.f.job);
  return '<section class="tcard tcard-rig tcard-deep tcard-week"><div class="tcard-body"><p class="eyebrow">Job of the week · ' + wkLeftText() + '</p><h2>' + esc(c.title) + '</h2>' +
    '<p class="tcard-line">' + esc(c.story || w.f.set.title || '') + '</p><div class="actions">' + wkStartBtn(w, 'small tool') + '</div></div></section>';
}
SCREENS.week = function () {
  var w = null, h = topBar() + '<header class="section fit-head"><h1>Job of the week</h1><p class="lede fit-lede">One big system a week, the same for everyone.</p></header>';
  try { w = wkNow(); } catch (e) { w = null; }
  if (!w) return h + '<section class="section"><p class="muted">No big system is ready yet.</p></section>';
  var c = sigJobCard(w.f.job), d = wkData(), past = 0;
  Object.keys(d.weeks).forEach(function (k) { if (d.weeks[k].done) past++; });
  return h + '<section class="section wk"><p class="eyebrow">' + esc(w.f.set.title || '') + ' · ' + (w.done ? 'done this week' : wkLeftText()) + '</p><h2>' + esc(c.title) + '</h2>' +
    '<p class="chips"><span class="chip">' + sigJobSize(c) + '</span>' + (c.boards > 1 ? '<span class="chip">' + plural(c.boards, 'board', 'boards') + '</span>' : '') + '<span class="chip">' + WK_PAY + ' points</span></p>' +
    '<p class="wk-story">' + esc(c.story || '') + '</p>' +
    '<div class="actions">' + wkStartBtn(w, 'tool') + '</div>' +
    '<p class="muted">' + (w.done ? 'Done. A new one on Monday. ' : 'Solve it before Monday for ' + WK_PAY + ' shift points. ') + plural(past, 'week', 'weeks') + ' done so far.</p></section>';
};
BACK_TO.week = ['work', 'Work'];
ROW_ICON.week = 'M5 4h14v16H5zM5 9h14M9 2v4M15 2v4M8.500 13h7M8.500 16.500h4';
HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 4, html: function () {
  var w = null;
  try { w = wkNow(); } catch (e) { w = null; }
  return rowButton('week', 'Job of the week', w ? esc(sigJobCard(w.f.job).title) + ': one big system, the same for everyone.' : 'One big system a week.', !w ? 'Soon' : w.done ? 'Done' : wkLeftText());
} });
