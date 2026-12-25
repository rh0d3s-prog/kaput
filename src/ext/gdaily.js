/* gdaily: the Garage daily (KaputBlocks.dailyJob('car', key), version-pinned by test/fixtures/garage-daily.json from
   GD_FIRST). One car a day, the same for everyone; a streak; past days replay as practice. Building a day's job takes
   about half a second, so the screen says so first and builds it on a timer; each day is built once and cached.
   Saved as save.x.gdaily = { days: { key: { stars, total, par, verdict, bill, share } }, best }, read defensively.
   Play records itself through sigFinish (src/ext/signal.js), which calls gdRecord for kind 'gdaily'. */
var GD_FIRST = '2026-12-01', GD_SHOW_PAST = 6;
var gdCache = {};
var gdDrawn = '';   // the day the screen was last drawn for: its buttons carry that day's keys
function gdData() {
  var x = save.x.gdaily, out = { days: {}, best: 0 };
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  if (x.days && typeof x.days === 'object' && !Array.isArray(x.days)) Object.keys(x.days).forEach(function (k) {
    var r = x.days[k];
    if (badKey(k) || !/^\d{4}-\d{2}-\d{2}$/.test(k) || !r || typeof r !== 'object') return;
    var n = function (v) { v = Number(v); return v >= 0 && v < 1e7 ? Math.floor(v) : 0; };
    out.days[k] = { stars: Math.min(3, n(r.stars)), total: n(r.total), par: n(r.par), bill: n(r.bill), verdict: typeof r.verdict === 'string' && SIG_VERDICT.hasOwnProperty(r.verdict) ? r.verdict : 'failed',
      share: typeof r.share === 'string' ? r.share.slice(0, 1000) : '' };
  });
  out.best = Math.max(0, Math.min(10000, Number(x.best) | 0));
  return out;
}
function gdSolved(r) { return !!r && (r.verdict === 'proven' || r.verdict === 'hunch' || r.verdict === 'cleared' || r.verdict === 'cleared-hunch' || r.verdict === 'repaired' || r.verdict === 'misdiagnosed'); }
function gdShift(key, d) { var p = keyParts(key); return keyOf(new Date(p[0], p[1], p[2] + d)); }
// Days in a row solved, ending today (or yesterday, if today is not played yet).
function gdStreak(D, today) {
  if (D.days[today] && !gdSolved(D.days[today])) return 0;   // today was played and not solved: the run of days has ended
  var k = gdSolved(D.days[today]) ? today : gdShift(today, -1), n = 0;
  while (gdSolved(D.days[k]) && n < 10000) { n++; k = gdShift(k, -1); }
  return n;
}
function gdDay(key) {
  if (gdCache[key]) return gdCache[key];
  var d = null;
  try { d = window.KaputBlocks && window.KaputBlocks.dailyJob ? window.KaputBlocks.dailyJob('car', key) : null; } catch (e) { d = null; }
  gdCache[key] = d || { none: true };
  return gdCache[key];
}
// Build the days the screen needs, after it has said so: one day to a timer, in the order asked (today first), so
// today's car is on the screen after one build and a tap is taken between builds. One chain of timers at a time,
// however often the screen is drawn while it runs. The screen is drawn again when today is built and when the last
// day is.
var gdQueue = [], gdBusy = false;
function gdPrepare(keys) {
  var need = keys.filter(function (k) { return k >= GD_FIRST && !gdCache[k]; });
  if (!need.length) return false;
  if (typeof setTimeout !== 'function') { need.forEach(gdDay); if (app.screen === 'garage-daily' || app.screen === 'home') render(); return true; }
  gdQueue = need;
  if (gdBusy) return true;
  var run = function () {
    var q = gdQueue.filter(function (k) { return !gdCache[k]; }), built = q.length ? q[0] : '';
    if (built) gdDay(built);
    gdQueue = q.slice(1);
    gdBusy = gdQueue.length > 0;
    if (gdBusy) setTimeout(run, 30);
    if ((built === todayKey() || !gdBusy) && (app.screen === 'garage-daily' || app.screen === 'home')) render();
  };
  gdBusy = true;
  setTimeout(run, 30);
  return true;
}
// Called by sigFinish for a garage daily that is not practice.
function gdRecord(g, res) {
  var key = g.src.key, x = save.x.gdaily && typeof save.x.gdaily === 'object' && !Array.isArray(save.x.gdaily) ? save.x.gdaily : {};
  var D = gdData();
  if (D.days[key]) return;                                   // the first finish of the day counts
  D.days[key] = { stars: res.stars, total: res.total, par: res.par, bill: g.G.bill ? g.G.bill.total : 0, verdict: res.verdict, share: gdShare(g, res) };
  x.days = D.days;
  // The run of days ending on the day recorded counts too: a try finished days after it was started (key before today).
  // Such a try may also join the solved days before it to the solved days after it, so the run through its day is
  // counted on into the days that follow.
  var through = gdStreak(D, key), nk = gdShift(key, 1);
  while (through > 0 && gdSolved(D.days[nk]) && through < 10000) { through++; nk = gdShift(nk, 1); }
  x.best = Math.max(D.best, gdStreak(D, todayKey()), through);
  save.x.gdaily = x;
}
function gdShare(g, res) {
  var b = g.G.bill ? g.G.bill.total : 0;
  return 'Kaput Garage daily ' + g.src.key + '\n' + sigVerdictName(g, res.verdict).toUpperCase() + ' ' + '★★★'.slice(0, res.stars) + '☆☆☆'.slice(0, 3 - res.stars) +
    '  bill ' + sigMoney(b) + (g.parBill ? (g.parBill.fair ? ' vs fair ' : ' vs par ') + sigMoney(sigFairTotal(g)) : '') + '  total ' + res.total + ' vs par ' + res.par;   // total is the score (tests and penalties), not a count of tests
}
// A day's stars, with the count in words for a screen reader: the glyphs alone are always three (starStr).
function gdStars(n) { n = Math.max(0, Math.min(3, n | 0)); return '<span class="stars" role="img" aria-label="' + n + ' of 3 stars">' + starStr(n) + '</span>'; }
function viewGarageDaily() {
  var today = todayKey(), D = gdData(), h = topBar() + '<div class="shell-sec gd" data-sec="work"><header class="shell-head"><h1 class="shell-title">Garage daily</h1>';
  var streak = gdStreak(D, today);
  gdDrawn = today;
  h += '<span class="chip">' + (streak ? streak + (streak === 1 ? ' day' : ' days') + ' in a row' : D.best > 0 ? 'No streak' : 'No streak yet') + '</span>' + (D.best > 1 ? '<span class="chip">Best ' + D.best + '</span>' : '') + '</header>';
  if (today < GD_FIRST) {
    var p = keyParts(GD_FIRST);
    h += '<section class="tcard gd-today"><p class="eyebrow">The same car for everyone, every day</p><h2>Opens on ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][p[1]] + ' ' + p[2] + '</h2>' +
      '<p>Each day one car comes into the garage, the same for everyone, harder toward the weekend. Until then, take a random garage job.</p>' +
      '<div class="actions"><button class="btn tool" data-act="gd-random">A random garage job</button></div></section></div>';
    return h;
  }
  var keys = [today];
  for (var i = 1; i <= GD_SHOW_PAST; i++) { var k = gdShift(today, -i); if (k >= GD_FIRST) keys.push(k); }
  var waiting = gdPrepare(keys), day = gdCache[today], rec = D.days[today];
  h += '<section class="tcard tcard-job gd-today"><p class="eyebrow">Today · the same car for everyone</p>';
  if (!day) h += '<h2>Preparing today’s car…</h2><p class="muted">A moment while it comes into the bay.</p>';
  else if (day.none) h += '<h2>No car today</h2><p class="muted">Today’s job could not be built. Try a random one.</p><div class="actions"><button class="btn" data-act="gd-random">A random garage job</button></div>';
  else {
    h += '<h2>' + esc(day.rig.title || 'Today’s car') + '</h2><p class="chips"><span class="chip">' + LEVELS[Math.min(2, Math.max(0, day.level - 2))] + '</span><span class="chip">par ' + day.par + '</span></p>';
    if (rec) {
      // The same name the result screen and the share text give it (sigVerdictName): the car's own word on an inspection day.
      h += '<p><b>' + esc(sigVerdictName(day, rec.verdict)) + '</b> ' + gdStars(rec.stars) + ' · bill ' + sigMoney(rec.bill) + ' · total ' + rec.total + ' against par ' + rec.par + '</p>' +
        '<div class="actions"><button class="btn tool" data-act="gd-share">Share result</button><button class="btn" data-act="gd-play" data-key="' + today + '">Practice run</button></div>';
    } else h += '<p class="tcard-line">' + esc(day.rig.story || '') + '</p><div class="actions"><button class="btn tool" data-act="gd-play" data-key="' + today + '">' + (typeof rsDayWord === 'function' ? rsDayWord('gdaily', 'Take today’s car') : 'Take today’s car') + '</button></div>';
  }
  h += '</section>';
  // The past week: each day's result, and a practice run.
  if (keys.length > 1) {
    h += '<section class="gd-past"><h2>This week</h2><div class="cards">';
    keys.slice(1).forEach(function (k) {
      var r = D.days[k], dd = gdCache[k];
      h += '<button class="row" data-act="gd-play" data-key="' + k + '"' + (dd && !dd.none ? '' : ' disabled') + '><span class="row-title" title="' + esc(k) + '">' + gdDayName(k, today) + '</span><span class="row-desc">' + esc(dd && !dd.none ? dd.rig.title : waiting ? 'Preparing…' : '') + '</span>' +
        '<span class="row-meta">' + (r ? gdStars(r.stars) : 'Practice') + '</span></button>';
    });
    h += '</div></section>';
  }
  return h + '</div>';
}
SCREENS['garage-daily'] = viewGarageDaily;
// A past day by name: Yesterday, then the weekday.
function gdDayName(k, today) {
  if (k === gdShift(today, -1)) return 'Yesterday';
  var p = keyParts(k), d = new Date(p[0], p[1], p[2]);
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()] || esc(k);
}
ACT['gd-play'] = function (el) {
  var key = el && el.getAttribute('data-key'), today = todayKey(), d = key ? gdCache[key] : null;
  // The screen was drawn on an earlier day (left open over midnight): "today's car" on it is yesterday's, and would
  // open as practice with nothing said. Draw the new day's screen instead and say so; nothing is started.
  if (app.screen === 'garage-daily' && gdDrawn && gdDrawn !== today) { toast('A new day has started. Here is today’s car.'); render(); return; }
  if (!d || d.none || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
  if (sigDayLive('gdaily', key)) { go('sigplay'); return; }   // the day's try still on the bench: back to it
  var practice = key !== today || !!gdData().days[key];
  practice = sigDayGate('gdaily', key, practice);   // one real try a day, even when it is left (src/ext/signal.js)
  sigStart(JSON.parse(JSON.stringify(d.rig)), { kind: 'gdaily', key: key, practice: practice });
};
// The result shared is the one on the screen: the day it was drawn for (a screen left open over midnight still shares it).
ACT['gd-share'] = function () { var r = gdData().days[gdDrawn || todayKey()]; if (r && r.share) shareText(r.share); };
ACT['gd-random'] = function () {
  var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0, R = window.KaputBlocks ? window.KaputBlocks.generateSystem('car', seed, 2) : null;
  if (!R || !R.ok) { toast('No car came in on that roll. Try again.'); return; }
  sigStart(R.rig, { kind: 'random', level: 2, seed: seed });
};
// On the Automotive page it is the first tile of the shop's strip (src/ext/workshop.js). On Work only when your shop is Automotive (src/ext/shell.js); it is always listed under All shops, Automotive.
