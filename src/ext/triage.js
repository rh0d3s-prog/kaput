/* Sprint (#sprint): the fast game. Three rounds: Triage, Half-split and Call it.

   Triage: a board comes up with a plain reading on its parts, nothing marked good or bad, and exactly one part
   that does not do what it should with what reaches it. Tap it. Seventy-five seconds. A right tap scores more the
   faster it comes and the longer the streak, and two in a row move up a step. A wrong tap costs five seconds and a
   step (never back to step 1, the warm-up, once it is passed) and shows the part for a moment; nothing is explained
   while the clock runs. When the run is over, Review goes through the boards missed and skipped, one at a time,
   each with a line of why. Skip passes a
   board for two seconds and the streak, without losing a step (three skips in the run of the day). It is not a job
   at speed: there is no bill, no tests to buy and nothing to fix. It trains one thing, reading a board.

   Boards are built for Sprint (src/ext/tri-boards.js) and checked by the engine, never authored jobs, so Sprint
   cannot spoil a job. A board is one puzzle in every shop: a run is dressed in the player's own shop (its parts, its
   words) or, with Every shop, each board in a different one. Every device at the end of a branch says what it shows,
   a line under the question says what the customer would complain of, and wires carry arrowheads. Each board read
   right counts toward that shop's mastery (save.x.tri.shops), bronze, silver and gold. Each board is decided by the run's seed, its place in the run and the step.

   Today's run: one run a day on boards seeded by the date, the same for everyone. The first run is the one that
   counts: it is written down when it starts (save.x.tri.days[key]), so leaving does not buy a second go. After it,
   Start gives free runs on random boards. Nobody stores the day's boards, so a later change to the board maker moves
   no result already made.

   The run lives in app.tri; best and totals in save.x.tri = { best, runs, right, last, days }. Leaving the screen ends
   the run and banks it. Open from the first visit, with a card on Today (triCard). */
var TRI_MS = 75000, TRI_WRONG_MS = 5000, TRI_STEPS = 5, TRI_UP = 2, TRI_SKIP_MS = 2000, TRI_SKIPS = 3, TRI_SHOW_MS = 700, TRI_LOG = 24;
var TRI_TIERS = [[150, 'Gold', 'g'], [50, 'Silver', 's'], [15, 'Bronze', 'b']];   // boards read right in a shop
var TRI_DAYS = 60, TRI_KEY = /^\d{4}-\d{2}-\d{2}$/;
/* Round types. Triage is the run of the day. Half-split and Call it are free runs with their own best:
     half  one line of parts, dead at the end, nothing (or one point) measured: tap where the first reading tells you
           most. The engine grades the reading as it does on a job (sharp is right, solid is right for half the
           points, anything else wrong).
     call  a board with some of its readings: does only one part fit them, or do several? Proven or Not yet. Both
           kinds show the same number of readings, so counting them says nothing. */
var TRI_TYPES = {
  tri: { name: 'Triage', h2: 'Tap the part that failed', ask: 'Which part failed? Tap it.', best: 'best',
    rules: ['Every reading is shown, and <b>nothing is marked</b> good or bad. One part does not do what it should with what reaches it.',
      'A part that is switched off, a backup or a part waiting on another line can read nothing and be fine. Higher steps hide some readings.'] },
  half: { name: 'Half-split', h2: 'Tap where you would measure first', ask: 'Where do you measure first? Tap it.', best: 'bestH',
    rules: ['A line of parts is dead at the end. Tap where <b>one reading</b> rules out the most.',
      'A reading already there, or a branch that works, changes where the middle is.'] },
  call: { name: 'Call it', h2: 'Proven, or not yet?', ask: 'Is it proven?', best: 'bestC',
    rules: ['Some readings are shown. <b>Proven</b> if only one part fits them, <b>Not yet</b> if several do.',
      'Look for the gap: two parts in a row with no reading between a right one and a wrong one.'] }
};function triType(t) { return typeof t === 'string' && Object.prototype.hasOwnProperty.call(TRI_TYPES, t) ? t : 'tri'; }
var triChain = 0;
function triNow() { return Date.now(); }
function triNum(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(Math.min(v, 1e13)) : 0; }   // a saved number, clamped (timestamps fit under 1e13)
function triData() {
  var raw = save.x.tri, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, l = r.last && typeof r.last === 'object' && !Array.isArray(r.last) ? r.last : null;
  var cnt = function (v) { return Math.min(triNum(v), 1e6); };   // scores and counts: a damaged save cannot show 1e+300
  var d = { best: cnt(r.best), bestH: cnt(r.bestH), bestC: cnt(r.bestC), runs: cnt(r.runs), right: cnt(r.right), last: null };
  if (l) d.last = { score: triNum(l.score), right: triNum(l.right), wrong: triNum(l.wrong), streak: triNum(l.streak), step: Math.max(1, Math.min(TRI_STEPS, triNum(l.step) || 1)), at: triNum(l.at) };
  d.days = {};
  var ds = r.days && typeof r.days === 'object' && !Array.isArray(r.days) ? r.days : {};
  Object.keys(ds).filter(function (k) { return TRI_KEY.test(k) && ds[k] && typeof ds[k] === 'object'; }).sort().slice(-TRI_DAYS).forEach(function (k) {
    var x = ds[k];
    d.days[k] = { score: triNum(x.score), right: triNum(x.right), wrong: triNum(x.wrong), streak: triNum(x.streak), step: Math.max(1, Math.min(TRI_STEPS, triNum(x.step) || 1)) };
  });
  d.demo = {};
  var dm = r.demo && typeof r.demo === 'object' && !Array.isArray(r.demo) ? r.demo : {};
  ['tri', 'half', 'call'].forEach(function (k) { if (dm[k] === 1 || dm[k] === true) d.demo[k] = 1; });   // the rounds whose example has been shown (src/ext/tri-demo.js)
  d.shops = {};
  var sh = r.shops && typeof r.shops === 'object' && !Array.isArray(r.shops) ? r.shops : {};
  Object.keys(sh).forEach(function (k) { if (sbShopOk(k)) d.shops[k] = Math.min(1e6, triNum(sh[k])); });
  save.x.tri = d;
  return d;
}
// Mastery of a shop: how many of its boards have been read right, and the tier that earns.
function triTier(n) { for (var i = 0; i < TRI_TIERS.length; i++) if (n >= TRI_TIERS[i][0]) return { name: TRI_TIERS[i][1], cls: TRI_TIERS[i][2], next: i ? TRI_TIERS[i - 1][0] : 0 }; return { name: '', cls: '', next: TRI_TIERS[TRI_TIERS.length - 1][0] }; }
function triShopName(id) { var p = typeof shellShopOf === 'function' ? shellShopOf(id) : null; return p ? p.name : 'Field calls'; }
// The shops a run can be dressed in: the ones the game has jobs for, in its own order.
function triShops() { var out = []; try { out = shellShops().filter(sbShopOk); } catch (e) { out = []; } return out.length ? out : ['field']; }
// 'mine' (the player's own shop) or 'all'. With no shop picked there is only Every shop.
function triDress() { return app.triDress === 'all' || !triMine() ? 'all' : 'mine'; }
// The player's own shop, or the shop whose page opened Sprint (app.triVisit, src/ext/workshop.js).
function triMine() { if (app.triVisit && sbShopOk(app.triVisit)) return app.triVisit; try { var m = shellShop(); return sbShopOk(m) ? m : ''; } catch (e) { return ''; } }
// Jobs solved so far, of any kind that keeps a record by id.
function triSolved() {
  var jobs = sigData().jobs, n = 0;
  if (jobs && typeof jobs === 'object') Object.keys(jobs).forEach(function (k) { var r = !badKey(k) && jobs[k]; if (r && r.stars > 0) n++; });
  return n;
}
// Sprint is open from the first visit (it was locked until three jobs were solved, and nobody found it).
function triOpen() { return true; }
// Today's run, once started (null before).
function triToday(d) { var k = todayKey(); return Object.prototype.hasOwnProperty.call(d.days, k) ? d.days[k] : null; }
function triClockText(ms) { return String(Math.max(0, Math.ceil(ms / 1000))); }
// The board of round i at a step, built for Sprint (src/ext/tri-boards.js) and checked by the engine, or null when
// none of the tries is fair.
function triBoard(seed, i, step, type, shop) {
  step = Math.max(1, Math.min(TRI_STEPS, step | 0));
  return type === 'half' ? sbHalf(seed, i, step, shop) : type === 'call' ? sbCall(seed, i, step, shop) : sbTriage(seed, i, step, shop);
}
// The shop board i of a run is dressed in: the player's own, or with Every shop one picked by the run and the round.
function triShopAt(r) {
  if (r.dress !== 'all') return r.shop;
  var all = triShops();
  return all[hashStr('kaput-sprint-shop-' + r.seed + '-' + r.i) % all.length];
}
// What a right tap is worth: the step, doubled at three seconds or less and falling to no bonus at twelve, then a
// tenth more for each tap of the streak before it (up to ten).
function triPoints(step, ms, streak) {
  var speed = Math.max(0, Math.min(1, (12000 - ms) / 9000));
  return Math.round(100 * step * (1 + speed) * (1 + 0.1 * Math.min(10, Math.max(0, streak))));
}

/* ---------- the run ---------- */
function triStart(daily, type) {
  type = daily ? 'tri' : triType(type);
  if (!triOpen()) return;
  if (app.tri && app.tri.active) triEnd();
  var key = daily ? todayKey() : '', d0 = triData();
  if (key && triToday(d0)) return;                           // the day's run is spent
  var seed = key ? hashStr('kaput-triage-day-' + key) % 1000000000 : ((Math.floor(Math.random() * 0x7fffffff) ^ triNow()) >>> 0) % 1000000000;
  if (key) d0.days[key] = { score: 0, right: 0, wrong: 0, streak: 0, step: 1 };
  var r = { active: true, type: type, dress: triDress(), shop: triMine() || 'field', daily: key, seed: seed, i: 0, step: 1, up: 0, score: 0, streak: 0, top: 0, topStep: 1, right: 0, wrong: 0, skipped: 0, skips: key ? TRI_SKIPS : -1, endsAt: triNow() + TRI_MS, at: 0, b: null, lock: false, log: [], rev: -1, flash: '', gain: 0, isBest: false };
  app.tri = r;
  triData().runs++;
  persist();
  if (!triNext(r)) return;
  sfx.voice('sting-relay');
  triArm();
  render();
}
function triNext(r) {
  r.b = triBoard(r.seed, r.i, r.step, r.type, triShopAt(r));
  r.at = triNow();
  r.lock = false;
  if (!r.b) { triEnd(); toast('No fair board came up. The run is banked.'); return false; }
  return true;
}
function triEnd() {
  var r = app.tri;
  if (!r || !r.active) return;
  r.active = false; r.lock = false; r.b = null;
  triChain++;
  var d = triData();
  d.right += r.right; r.dirty = false;
  var bk = TRI_TYPES[triType(r.type)].best;
  r.isBest = r.score > d[bk];
  if (r.isBest) d[bk] = r.score;
  d.last = { score: r.score, right: r.right, wrong: r.wrong, streak: r.top, step: r.topStep, at: triNow() };
  if (r.daily) d.days[r.daily] = { score: r.score, right: r.right, wrong: r.wrong, streak: r.top, step: r.topStep };
  persist();
}
function triArm() {
  var id = ++triChain;
  function tick() {
    var r = app.tri;
    if (id !== triChain || !r || !r.active) return;
    if (app.screen !== 'sprint') { triEnd(); return; }             // the player went elsewhere: bank it
    if (triNow() >= r.endsAt) { if (r.lock) { setTimeout(tick, 100); return; } triEnd(); triBell(r); render(); return; }
    var el = document.getElementById('tri-clock');
    if (el) el.textContent = triClockText(r.endsAt - triNow());
    setTimeout(tick, 200);
  }
  setTimeout(tick, 200);
}
// The end of a run the player sees: a new best gets the fanfare, any other run the bell.
function triBell(r) { if (r.isBest && r.score) { sfx.voice('win-relay'); if (typeof fxBuzz === 'function') fxBuzz([30, 60, 30, 60, 90]); } else sfx.chime(); }
ACT['tri-start'] = function (el) { triStart(!!el && el.getAttribute('data-daily') === '1', app.triType); };
ACT['tri-dress'] = function (el) { var r = app.tri; if (r && r.active) return; app.triDress = el && el.getAttribute('data-d') === 'all' ? 'all' : 'mine'; render(); };
ACT['tri-parts'] = function () { var r = app.tri; if (r && r.active) return; app.triDemo = null; app.triParts = !app.triParts; render(); };
ACT['tri-parts-close'] = function () { app.triParts = false; render(); };
ACT['tri-type'] = function (el) { var r = app.tri; if (r && r.active) return; app.triType = triType(el && el.getAttribute('data-t')); app.tri = null; render(); };
ACT['tri-end'] = function () { var r = app.tri; if (r && r.active) { triEnd(); triBell(r); render(); } };
// A right answer (part: the share of the points it earns) and a wrong one, for every round type.
function triRight(r, part) {
  r.gain = Math.round(triPoints(r.step, triNow() - r.at, r.streak) * part);
  r.score += r.gain; r.streak++; r.right++; r.up++;
  if (r.b && sbShopOk(r.b.shop)) { var td = triData(); td.shops[r.b.shop] = (td.shops[r.b.shop] || 0) + 1; r.dirty = true; }
  if (r.streak > r.top) r.top = r.streak;
  if (r.up >= TRI_UP && r.step < TRI_STEPS) { r.step++; r.up = 0; }
  if (r.step > r.topStep) r.topStep = r.step;
  r.flash = 'ok'; r.i++;
  sfx.voice('till');
  if (typeof fxBuzz === 'function') fxBuzz(20);
  triNext(r);
  render();
}
// What a board's review says: which part, and why. Kept with the board for the end of the run (triLog).
function triWhy(b, type, tapped) {
  var ty = triType(type), nm = '<b>' + esc(b.rig.parts[b.cul].n) + '</b>';
  return ty === 'half' ? 'Best first reading: ' + nm + '. It leaves about half the line either way.'
    : ty === 'call' ? (b.proven ? 'It was proven: only ' + nm + ' fits these readings.' : 'Not yet: <b>' + b.left + ' parts</b> still fit these readings.')
    : sbWhy(b, tapped);
}
function triLog(r, kind, tapped) {
  if (r.log.length >= TRI_LOG || !r.b) return;
  var t = typeof tapped === 'number' ? tapped : -1;
  r.log.push({ kind: kind, b: r.b, type: r.type, step: r.step, tapped: t, why: triWhy(r.b, r.type, t) });
}
// A miss: five seconds and a step. The part shows for a moment and the run goes on; the why waits for the review.
function triWrong(r, tapped) {
  triLog(r, 'miss', tapped);
  r.wrong++; r.streak = 0; r.up = 0; r.gain = 0;
  r.step = Math.max(r.topStep >= 2 ? 2 : 1, r.step - 1);            // step 1 is the warm-up: once past it, a miss never drops back into it
  r.endsAt -= TRI_WRONG_MS;
  r.flash = 'no'; r.lock = true;
  sfx.wrong();
  if (typeof fxBuzz === 'function') fxBuzz(90);
  var id = triChain;
  setTimeout(function () {
    if (id !== triChain || app.tri !== r || !r.active) return;
    r.flash = ''; r.i++;
    if (triNow() >= r.endsAt) { triEnd(); triBell(r); } else triNext(r);
    render();
  }, TRI_SHOW_MS);
  render();
}// Skip: two seconds and the streak, no step lost. The run of the day has TRI_SKIPS of them.
ACT['tri-skip'] = function () {
  var r = app.tri;
  if (!r || !r.active || r.lock || !r.b || r.skips === 0) return;
  if (triNow() >= r.endsAt) { triEnd(); render(); return; }
  if (r.skips > 0) r.skips--;
  triLog(r, 'skip', -1);
  r.skipped++; r.streak = 0; r.up = 0; r.gain = 0;
  r.endsAt -= TRI_SKIP_MS;
  r.flash = 'skip'; r.i++;
  triNext(r);
  render();
};ACT['tri-tap'] = function (el) {
  var r = app.tri, s = el && el.getAttribute('data-s'), m = /^p(\d{1,3})$/.exec(String(s || ''));
  if (!r || !r.active || r.lock || !r.b || !m || r.type === 'call') return;
  if (triNow() >= r.endsAt) { triEnd(); render(); return; }
  var p = Number(m[1]);
  if (p >= r.b.rig.parts.length) return;
  if (r.type === 'half') {
    if (!Object.prototype.hasOwnProperty.call(r.b.qs, p)) return;        // nothing to measure there
    if (r.b.qs[p] === 'sharp') triRight(r, 1); else if (r.b.qs[p] === 'solid') triRight(r, 0.5); else triWrong(r, p);
    return;
  }
  if (p === r.b.cul) triRight(r, 1); else triWrong(r, p);
};
ACT['tri-call'] = function (el) {
  var r = app.tri, v = el && el.getAttribute('data-v');
  if (!r || !r.active || r.lock || !r.b || r.type !== 'call' || (v !== '1' && v !== '0')) return;
  if (triNow() >= r.endsAt) { triEnd(); render(); return; }
  if ((v === '1') === !!r.b.proven) triRight(r, 1); else triWrong(r);
};
/* ---------- the screen ---------- */
function triFig(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
function triPips(step) {
  var h = '';
  for (var i = 1; i <= TRI_STEPS; i++) h += '<i class="tri-pip' + (i <= step ? ' on' : '') + '"></i>';
  return '<span class="tri-pips" role="img" aria-label="Step ' + step + ' of ' + TRI_STEPS + '">' + h + '</span>';
}
function triRunHTML(r) {
  var left = Math.max(0, r.endsAt - triNow()), b = r.b, g = { rig: b.rig, G: b.G, layer: '' };
  var ty = triType(r.type), call = ty === 'call';
  var board = sigBoardSVG(g, { act: !r.lock && !call, actName: 'tri-tap', reveal: true, dev: true, arrows: true, culprit: r.lock && !(call && !b.proven) ? b.cul : -1, culpritCls: 'fixed' });
  var mult = 1 + Math.min(10, r.streak) / 10;
  var skip = r.skips === 0 ? '' : '<button class="btn small tri-skipb" data-act="tri-skip">Skip' + (r.skips > 0 ? ' (' + r.skips + ')' : '') + '</button>';
  var told = ty === 'half' ? 'Best first reading: <b>' + esc(b.rig.parts[b.cul].n) + '</b>.' : call ? (b.proven ? 'It was proven.' : 'Not yet: ' + b.left + ' parts fit.') : 'It was <b>' + esc(b.rig.parts[b.cul].n) + '</b>.';
  var foot = r.lock ? ''
    : (call ? '<button class="btn tool tri-callb" data-act="tri-call" data-v="1">Proven</button><button class="btn tri-callb" data-act="tri-call" data-v="0">Not yet</button>' : '') + skip;
  return '<div class="tri-run' + (r.flash ? ' is-' + r.flash : '') + (r.lock ? '' : ' is-new') + '">' +
    '<div class="tri-hud"><span class="tri-cell tri-time"><small>Time</small><b id="tri-clock">' + triClockText(left) + '</b></span>' +
    '<span class="tri-cell tri-score"><small>Score</small><b>' + r.score + '</b>' + (r.flash === 'ok' && r.gain ? '<em class="tri-gain">+' + r.gain + '</em>' : r.flash === 'no' ? '<em class="tri-gain tri-loss">−' + (TRI_WRONG_MS / 1000) + ' s</em>' : r.flash === 'skip' ? '<em class="tri-gain tri-loss">−' + (TRI_SKIP_MS / 1000) + ' s</em>' : '') + '</span>' +
    '<span class="tri-cell"><small>Streak</small><b>' + r.streak + (r.streak ? ' <i class="tri-x">×' + mult.toFixed(1) + '</i>' : '') + '</b></span>' +
    '<span class="tri-cell"><small>Step</small>' + triPips(r.step) + '</span></div>' +
    '<div class="tri-bar" aria-hidden="true"><i style="width:' + (100 * left / TRI_MS).toFixed(1) + '%;animation-duration:' + Math.round(left) + 'ms"></i></div>' +
    '<p class="tri-ask" role="status">' + (r.lock ? told : TRI_TYPES[ty].ask) + '</p>' +
    '<p class="tri-say"><b>' + esc(triShopName(b.shop)) + '</b> ' + sbSay(b) + '</p>' +
    '<div class="bench tri-bench">' + board + '</div>' +
    '<div class="actions tri-foot">' + foot + '<button class="btn small quiet" data-act="tri-end">End run</button>' + sndBtn('play-snd') + '</div></div>';
}function triShare(r) {
  return 'Kaput Sprint, ' + TRI_TYPES[triType(r.type)].name + (r.daily ? ', ' + r.daily : '') + '\n' + r.score + ' points\n' + plural(r.right, 'board', 'boards') + ' right, ' + plural(r.wrong, 'wrong tap', 'wrong taps') + ', best streak ' + r.top + ', step ' + r.topStep + ' of ' + TRI_STEPS;
}
function triDoneHTML(r, d) {
  return '<section class="section tri-done"><p class="eyebrow">' + TRI_TYPES[triType(r.type)].name + ' · ' + (r.daily ? 'today’s run' : 'that run') + '</p><div class="tri-total"><b class="tri-big">' + r.score + '</b>' +
    (r.isBest && r.score ? '<span class="chip tri-best">New best</span>' : '<span class="muted">Best ' + d[TRI_TYPES[triType(r.type)].best] + '</span>') + '</div>' +
    '<dl class="tri-figs">' + triFig('Boards right', r.right) + triFig('Wrong taps', r.wrong) + triFig('Best streak', r.top) + triFig('Top step', r.topStep + ' of ' + TRI_STEPS) + '</dl>' +
    (r.log && r.log.length ? '<p class="tri-revline"><button class="btn" data-act="tri-review" data-i="0">Review ' + plural(r.log.length, 'board', 'boards') + '</button><span class="muted">What you missed or skipped, and why.</span></p>' : '') +
    '<div class="actions"><button class="btn tool" data-act="tri-start">' + (r.daily ? 'Free run' : 'Run again') + '</button><button class="btn" data-act="tri-copy">Share result</button><button class="btn quiet" data-act="tri-type" data-t="' + triType(r.type) + '">Rounds</button></div></section>';
}
/* The review, after a run: the boards missed and skipped, in order, one a page. Each is drawn as it was, with the
   answer marked and a line of why (triWhy). Nothing here scores or saves anything. */
function triReviewHTML(r) {
  var n = r.log.length, i = Math.max(0, Math.min(n - 1, r.rev | 0)), e = r.log[i], b = e.b, ty = triType(e.type);
  var board = sigBoardSVG({ rig: b.rig, G: b.G, layer: '' }, { act: false, reveal: true, dev: true, arrows: true, culprit: ty === 'call' && !b.proven ? -1 : b.cul, culpritCls: 'fixed' });
  var yours = e.kind === 'skip' ? 'Skipped' : ty === 'call' ? 'You said ' + (b.proven ? 'Not yet' : 'Proven') : e.tapped >= 0 && e.tapped < b.rig.parts.length ? 'You tapped ' + esc(b.rig.parts[e.tapped].n) : 'Missed';
  return '<div class="tri-run tri-rev"><div class="tri-revhead"><p class="eyebrow">Review · ' + (i + 1) + ' of ' + n + ' · ' + TRI_TYPES[ty].name + ', step ' + e.step + '</p><p class="tri-yours">' + yours + '</p></div>' +
    '<p class="tri-ask tri-why" role="status">' + e.why + '</p>' +
    '<p class="tri-say"><b>' + esc(triShopName(b.shop)) + '</b> ' + sbSay(b) + '</p>' +
    '<div class="bench tri-bench">' + board + '</div>' +
    '<div class="actions tri-foot"><button class="btn small" data-act="tri-review" data-i="' + (i - 1) + '"' + (i ? '' : ' disabled') + '>Previous</button>' +
    '<button class="btn small' + (i < n - 1 ? ' tool' : '') + '" data-act="tri-review" data-i="' + (i + 1) + '"' + (i < n - 1 ? '' : ' disabled') + '>Next</button>' +
    '<button class="btn small' + (i < n - 1 ? ' quiet' : ' tool') + '" data-act="tri-review" data-i="-1">Done</button></div></div>';
}
ACT['tri-review'] = function (el) {
  var r = app.tri, v = String((el && el.getAttribute('data-i')) || ''), i = Number(v);
  if (!r || r.active || !r.log || !r.log.length || !/^-?\d{1,4}$/.test(v)) return;
  r.rev = i < 0 ? -1 : Math.min(r.log.length - 1, Math.floor(i));
  render();
};// Which shop a run is dressed in, that shop's mastery, and what its parts do.
function triDressHTML(d) {
  var mine = triMine(), dr = triDress(), h = '<div class="tri-dress"><div class="tri-types" role="group" aria-label="Boards from">';
  if (mine) h += '<button class="chip-btn' + (dr === 'mine' ? ' on' : '') + '" data-act="tri-dress" data-d="mine" aria-pressed="' + (dr === 'mine') + '">' + (app.triVisit ? esc(triShopName(mine)) : 'Your shop') + '</button>';
  h += '<button class="chip-btn' + (dr === 'all' ? ' on' : '') + '" data-act="tri-dress" data-d="all" aria-pressed="' + (dr === 'all') + '">Every shop</button>' +
    '<button class="chip-btn tri-partsb" data-act="tri-parts" aria-label="What the parts do">The parts</button></div>';
  var shops = triShops(), got = { g: 0, s: 0, b: 0 }, any = 0;
  shops.forEach(function (id) { var t = triTier(d.shops[id] || 0); if (t.cls) { got[t.cls]++; any++; } });
  var line = '';
  if (dr === 'mine') { var n = d.shops[mine] || 0, t = triTier(n); line = '<b>' + esc(triShopName(mine)) + '</b> ' + n + ' read right' + (t.name ? ' · ' + t.name : '') + (t.next ? ' · ' + (t.next - n) + ' to ' + (t.name === 'Silver' ? 'Gold' : t.name === 'Bronze' ? 'Silver' : 'Bronze') : '') + '.'; }
  else line = '<b>Every shop</b> ' + (any ? any + ' of ' + shops.length + ' at Bronze or better' + (got.g ? ', ' + got.g + ' Gold' : '') + '.' : TRI_TIERS[TRI_TIERS.length - 1][0] + ' boards read right in a shop is Bronze.');
  return h + '<p class="tri-mast">' + line + '</p></div>';
}
function triPartsSheet() {
  var dr = triDress(), D = sbDress(dr === 'mine' ? triMine() : 'field');
  var body = '<p class="muted">' + (dr === 'mine' ? 'As they are called in ' + esc(triShopName(D.shop)) + '.' : 'Every shop has its own names for these; this is how they read on a plain board.') + '</p><dl class="tri-parts">' +
    sbPartLines(D).map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
    '<p class="muted tri-parts-more">The device at the end of a branch says what it shows. The line under the question is what the customer would complain of.</p>';
  return fitSheet('tri-parts-close', 'What the parts do', body, 'tri-parts-sheet');
}
function triStartHTML(d) {
  var ty = triType(app.triType), Y = TRI_TYPES[ty], day = triToday(d);
  var h = '<section class="section tri-start"><div class="tri-types" role="group" aria-label="Round">' + Object.keys(TRI_TYPES).map(function (k) {
    return '<button class="chip-btn' + (k === ty ? ' on' : '') + '" data-act="tri-type" data-t="' + k + '" aria-pressed="' + (k === ty ? 'true' : 'false') + '">' + TRI_TYPES[k].name + '</button>';
  }).join('') + '</div>' + triDressHTML(d) + '<h2>' + Y.h2 + '</h2>' +
    '<ul class="tri-rules">' + Y.rules.map(function (x) { return '<li>' + x + '</li>'; }).join('') +
    '<li class="tri-showme"><button class="link" data-act="tri-demo" data-t="' + ty + '">Show me how</button></li>' +
    '<li><b>' + (TRI_MS / 1000) + ' seconds.</b> A fast answer and a streak score more. Two right in a row move you up a step.</li>' +
    '<li>A wrong answer costs ' + (TRI_WRONG_MS / 1000) + ' seconds and a step. <b>Skip</b> costs ' + (TRI_SKIP_MS / 1000) + ' seconds and your streak. Both are explained in a review after the run.</li></ul>';
  if (ty !== 'tri') h += '<div class="actions"><button class="btn tool tri-go" data-act="tri-start">Start</button></div><p class="tri-day tri-free">A free run on random boards. Today’s run is in Triage.</p>';
  else h += day ? '<div class="actions"><button class="btn tool tri-go" data-act="tri-start">Free run</button></div><p class="tri-day">Today’s run: <b>' + day.score + '</b>. A new one tomorrow.</p>'
    : '<div class="actions"><button class="btn tool tri-go" data-act="tri-start" data-daily="1">Today’s run</button><button class="btn" data-act="tri-start">Free run</button></div>' +
      '<p class="tri-day">Today’s run is the same boards for everyone. Your first go is the one that counts.</p>';
  h += '<p class="muted">' + (d.runs ? 'Best ' + d[Y.best] + '. ' + plural(d.runs, 'run', 'runs') + ', ' + plural(d.right, 'board', 'boards') + ' right in all.' : (triSolved() ? 'No runs yet.' : 'No runs yet. New to the readings? The Academy teaches them.')) +
    (d.last && ty === 'tri' ? ' Last run: ' + d.last.score + '.' : '') + '</p></section>';
  return h;
}function viewSprint() {
  var r = app.tri, d = triData();
  if (r && r.active && r.b) return triRunHTML(r);
  if (r && !r.active && r.log && r.log.length && r.rev >= 0) return triReviewHTML(r);
  var h = topBar() + '<header class="section fit-head"><h1>Sprint</h1><p class="lede fit-lede">The fast game. No bill and nothing to buy: read the board and call it.</p></header>';
  if (r && !r.active) return h + triDoneHTML(r, d);
  if (typeof triDemoFirst === 'function') triDemoFirst(triType(app.triType));   // a round's first look opens its example, once
  return h + triStartHTML(d) + (app.triParts ? triPartsSheet() : '') + (app.triDemo && typeof triDemoHTML === 'function' ? triDemoHTML() : '');
}
// The card on Today, right under the day's job: the run of the day until it is played, then its score and a free run.
function triCard() {
  var d = triData(), day = triToday(d);
  return '<section class="tcard tcard-small tcard-sprint"><p class="eyebrow">Sprint · the fast game</p><p class="tcard-title">Triage: tap the part that failed</p>' +
    '<p class="muted">' + (day ? 'Today’s run: <b>' + day.score + '</b>. A new one tomorrow.' : (TRI_MS / 1000) + ' seconds, the same boards for everyone.') + '</p>' +
    '<div class="actions"><button class="btn small tool" data-act="tri-open">' + (day ? 'Free run' : 'Today’s run') + '</button></div></section>';
}
// From Today's card: Triage's first screen, where the card's button is. A finished run left in memory would open on
// its end screen instead, whose only button starts a free run: the day's run could not be reached from Today.
// The same for every other way in (the shift's Sprint task, the Challenges row on Work, the address): a finished run
// is forgotten once the player is elsewhere, so Sprint always opens on its first screen. A run still going is kept
// (triArm banks it when it notices).
AFTER_RENDER.push(function () { var r = app.tri; if (app.screen !== 'sprint' && r && !r.active) app.tri = null; });
ACT['tri-open'] = function () { var r = app.tri; if (r && !r.active) app.tri = null; app.triType = 'tri'; app.triVisit = ''; go('sprint'); };
SCREENS.sprint = viewSprint;
BACK_TO.sprint = ['work', 'Work'];
ROW_ICON.sprint = 'M13 3L5 13.500h6L10 21l8-10.500h-6z';
ACT['tri-copy'] = function () { var r = app.tri; if (r && !r.active) shareText(triShare(r)); };
HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 5, html: function () {
  var d = triData();
  return rowButton('sprint', 'Sprint', 'Three fast rounds against the clock: Triage, Half-split and Call it.', !triToday(d) ? 'Today’s run' : 'Best ' + d.best);
} });
