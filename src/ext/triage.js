/* Sprint (#sprint): the fast game. Its first round type is Triage.

   Triage: a board comes up with its readings already taken (the engine's own shortest proof of the fault, played for
   you), so exactly one part can be at fault. Tap it. Seventy-five seconds. A right tap scores more the faster it
   comes and the longer the streak, and two in a row move up a step; a wrong tap shows the part, costs five seconds
   and drops a step. Five steps, of rising board size. It is not a job at speed: there is no bill, no tests to buy
   and nothing to fix. It trains one thing, reading a board.

   Boards are generated (KS.generate2), never authored jobs, so Triage cannot spoil a job. Each round is seeded by the
   run and its place in it. A board is used only if the engine validates it and its proof leaves one suspect part.

   Today's run: one run a day on boards seeded by the date, the same for everyone. The first run is the one that
   counts: it is written down when it starts (save.x.tri.days[key]), so leaving does not buy a second go. After it,
   Start gives free runs on random boards. Nobody stores the day's boards, so a later change to the generator moves
   no result already made.

   The run lives in app.tri; best and totals in save.x.tri = { best, runs, right, last, days }. Leaving the screen ends
   the run and banks it. Open from the first visit, with a card on Today (triCard). */
var TRI_MS = 75000, TRI_WRONG_MS = 5000, TRI_STEPS = 5, TRI_UP = 2, TRI_SHOW_MS = 900;
var TRI_LEVEL = [0, 0, 0, 1, 1, 2];                       // by step, 1 to 5
var TRI_DAYS = 60, TRI_KEY = /^\d{4}-\d{2}-\d{2}$/;
var triChain = 0;
function triNow() { return Date.now(); }
function triNum(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
function triData() {
  var raw = save.x.tri, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, l = r.last && typeof r.last === 'object' && !Array.isArray(r.last) ? r.last : null;
  var d = { best: triNum(r.best), runs: triNum(r.runs), right: triNum(r.right), last: null };
  if (l) d.last = { score: triNum(l.score), right: triNum(l.right), wrong: triNum(l.wrong), streak: triNum(l.streak), step: Math.max(1, Math.min(TRI_STEPS, triNum(l.step) || 1)), at: triNum(l.at) };
  d.days = {};
  var ds = r.days && typeof r.days === 'object' && !Array.isArray(r.days) ? r.days : {};
  Object.keys(ds).filter(function (k) { return TRI_KEY.test(k) && ds[k] && typeof ds[k] === 'object'; }).sort().slice(-TRI_DAYS).forEach(function (k) {
    var x = ds[k];
    d.days[k] = { score: triNum(x.score), right: triNum(x.right), wrong: triNum(x.wrong), streak: triNum(x.streak), step: Math.max(1, Math.min(TRI_STEPS, triNum(x.step) || 1)) };
  });
  save.x.tri = d;
  return d;
}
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
// The board of round i at a step: a generated rig with its proof played, or null when none of the tries is fair.
function triBoard(seed, i, step) {
  for (var t = 0; t < 8; t++) {
    try {
      var rig = KS.generate2(hashStr('kaput-triage-' + seed + '-' + i + '-' + t), TRI_LEVEL[step] || 0), v = KS.validate(rig, 200000);
      if (!v.ok || !v.line || !v.line.length) continue;
      var G = KS.replay(v.C, v.line), sus = KS.suspectParts(v.C, G.H), cul = KS.culprit(v.C);
      if (G.solved || G.failed || sus.length !== 1 || !cul || sus[0] !== cul.p) continue;
      return { rig: rig, G: G, cul: cul.p };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
// What a right tap is worth: the step, doubled at three seconds or less and falling to no bonus at twelve, then a
// tenth more for each tap of the streak before it (up to ten).
function triPoints(step, ms, streak) {
  var speed = Math.max(0, Math.min(1, (12000 - ms) / 9000));
  return Math.round(100 * step * (1 + speed) * (1 + 0.1 * Math.min(10, Math.max(0, streak))));
}

/* ---------- the run ---------- */
function triStart(daily) {
  if (!triOpen()) return;
  if (app.tri && app.tri.active) triEnd();
  var key = daily ? todayKey() : '', d0 = triData();
  if (key && triToday(d0)) return;                           // the day's run is spent
  var seed = key ? hashStr('kaput-triage-day-' + key) % 1000000000 : ((Math.floor(Math.random() * 0x7fffffff) ^ triNow()) >>> 0) % 1000000000;
  if (key) d0.days[key] = { score: 0, right: 0, wrong: 0, streak: 0, step: 1 };
  var r = { active: true, daily: key, seed: seed, i: 0, step: 1, up: 0, score: 0, streak: 0, top: 0, topStep: 1, right: 0, wrong: 0, endsAt: triNow() + TRI_MS, at: 0, b: null, lock: false, flash: '', gain: 0, isBest: false };
  app.tri = r;
  triData().runs++;
  persist();
  if (!triNext(r)) return;
  sfx.voice('sting-relay');
  triArm();
  render();
}
function triNext(r) {
  r.b = triBoard(r.seed, r.i, r.step);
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
  d.right += r.right;
  r.isBest = r.score > d.best;
  if (r.isBest) d.best = r.score;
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
ACT['tri-start'] = function (el) { triStart(!!el && el.getAttribute('data-daily') === '1'); };
ACT['tri-end'] = function () { var r = app.tri; if (r && r.active) { triEnd(); triBell(r); render(); } };
ACT['tri-tap'] = function (el) {
  var r = app.tri, s = el && el.getAttribute('data-s'), m = /^p(\d{1,3})$/.exec(String(s || ''));
  if (!r || !r.active || r.lock || !r.b || !m) return;
  if (triNow() >= r.endsAt) { triEnd(); render(); return; }
  var p = Number(m[1]);
  if (p >= r.b.rig.parts.length) return;
  if (p === r.b.cul) {
    r.gain = triPoints(r.step, triNow() - r.at, r.streak);
    r.score += r.gain; r.streak++; r.right++; r.up++;
    if (r.streak > r.top) r.top = r.streak;
    if (r.up >= TRI_UP && r.step < TRI_STEPS) { r.step++; r.up = 0; }
    if (r.step > r.topStep) r.topStep = r.step;
    r.flash = 'ok'; r.i++;
    sfx.voice('till');
    if (typeof fxBuzz === 'function') fxBuzz(20);
    triNext(r);
    render();
  } else {
    r.wrong++; r.streak = 0; r.up = 0; r.gain = 0;
    r.step = Math.max(1, r.step - 1);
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
  }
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
  var board = sigBoardSVG(g, { act: !r.lock, actName: 'tri-tap', reveal: true, culprit: r.lock ? b.cul : -1, culpritCls: 'fixed' });
  var mult = 1 + Math.min(10, r.streak) / 10;
  return '<div class="tri-run' + (r.flash ? ' is-' + r.flash : '') + (r.lock ? '' : ' is-new') + '">' +
    '<div class="tri-hud"><span class="tri-cell tri-time"><small>Time</small><b id="tri-clock">' + triClockText(left) + '</b></span>' +
    '<span class="tri-cell tri-score"><small>Score</small><b>' + r.score + '</b>' + (r.flash === 'ok' && r.gain ? '<em class="tri-gain">+' + r.gain + '</em>' : r.flash === 'no' ? '<em class="tri-gain tri-loss">−' + (TRI_WRONG_MS / 1000) + ' s</em>' : '') + '</span>' +
    '<span class="tri-cell"><small>Streak</small><b>' + r.streak + (r.streak ? ' <i class="tri-x">×' + mult.toFixed(1) + '</i>' : '') + '</b></span>' +
    '<span class="tri-cell"><small>Step</small>' + triPips(r.step) + '</span></div>' +
    '<div class="tri-bar" aria-hidden="true"><i style="width:' + (100 * left / TRI_MS).toFixed(1) + '%;animation-duration:' + Math.round(left) + 'ms"></i></div>' +
    '<p class="tri-ask" role="status">' + (r.lock ? 'It was <b>' + esc(b.rig.parts[b.cul].n) + '</b>. Next board.' : 'Which part failed? Tap it.') + '</p>' +
    '<div class="bench tri-bench">' + board + '</div>' +
    '<div class="actions tri-foot"><button class="btn small quiet" data-act="tri-end">End run</button></div></div>';
}
function triShare(r) {
  return 'Kaput Sprint, Triage' + (r.daily ? ', ' + r.daily : '') + '\n' + r.score + ' points\n' + plural(r.right, 'board', 'boards') + ' right, ' + plural(r.wrong, 'wrong tap', 'wrong taps') + ', best streak ' + r.top + ', step ' + r.topStep + ' of ' + TRI_STEPS;
}
function triDoneHTML(r, d) {
  return '<section class="section tri-done"><p class="eyebrow">Triage · ' + (r.daily ? 'today’s run' : 'that run') + '</p><div class="tri-total"><b class="tri-big">' + r.score + '</b>' +
    (r.isBest && r.score ? '<span class="chip tri-best">New best</span>' : '<span class="muted">Best ' + d.best + '</span>') + '</div>' +
    '<dl class="tri-figs">' + triFig('Boards right', r.right) + triFig('Wrong taps', r.wrong) + triFig('Best streak', r.top) + triFig('Top step', r.topStep + ' of ' + TRI_STEPS) + '</dl>' +
    '<div class="actions"><button class="btn tool" data-act="tri-start">' + (r.daily ? 'Free run' : 'Run again') + '</button><button class="btn" data-act="tri-copy">Share result</button></div></section>';
}
function triStartHTML(d) {
  var h = '<section class="section tri-start"><p class="eyebrow">Round one · Triage</p><h2>Tap the part that failed</h2>' +
    '<ul class="tri-rules"><li>A board comes up with its readings <b>already taken</b>. One part explains them all.</li>' +
    '<li><b>' + (TRI_MS / 1000) + ' seconds.</b> A fast answer and a streak score more. Two right in a row move you up a step.</li>' +
    '<li>A wrong tap shows you the part, costs ' + (TRI_WRONG_MS / 1000) + ' seconds and drops you a step.</li></ul>';
  var day = triToday(d);
  h += day ? '<div class="actions"><button class="btn tool tri-go" data-act="tri-start">Free run</button></div><p class="tri-day">Today’s run: <b>' + day.score + '</b>. A new one tomorrow.</p>'
    : '<div class="actions"><button class="btn tool tri-go" data-act="tri-start" data-daily="1">Today’s run</button><button class="btn" data-act="tri-start">Free run</button></div>' +
      '<p class="tri-day">Today’s run is the same boards for everyone. Your first go is the one that counts.</p>';
  h += '<p class="muted">' + (d.runs ? 'Best ' + d.best + '. ' + plural(d.runs, 'run', 'runs') + ', ' + plural(d.right, 'board', 'boards') + ' right in all.' : (triSolved() ? 'No runs yet.' : 'No runs yet. New to the readings? The Academy teaches them.')) +
    (d.last ? ' Last run: ' + d.last.score + '.' : '') + '</p></section>';
  return h;
}
function viewSprint() {
  var r = app.tri, d = triData();
  if (r && r.active && r.b) return triRunHTML(r);
  var h = topBar() + '<header class="section fit-head"><h1>Sprint</h1><p class="lede fit-lede">The fast game. No bill and nothing to buy: read the board and call it.</p></header>';
  return h + (r && !r.active ? triDoneHTML(r, d) : triStartHTML(d));
}
// The card on Today, right under the day's job: the run of the day until it is played, then its score and a free run.
function triCard() {
  var d = triData(), day = triToday(d);
  return '<section class="tcard tcard-small tcard-sprint"><p class="eyebrow">Sprint · the fast game</p><p class="tcard-title">Triage: tap the part that failed</p>' +
    '<p class="muted">' + (day ? 'Today’s run: <b>' + day.score + '</b>. A new one tomorrow.' : (TRI_MS / 1000) + ' seconds, the same boards for everyone.') + '</p>' +
    '<div class="actions"><button class="btn small tool" data-act="go" data-to="sprint">' + (day ? 'Free run' : 'Today’s run') + '</button></div></section>';
}
SCREENS.sprint = viewSprint;
BACK_TO.sprint = ['work', 'Work'];
ROW_ICON.sprint = 'M13 3L5 13.500h6L10 21l8-10.500h-6z';
ACT['tri-copy'] = function () { var r = app.tri; if (r && !r.active) shareText(triShare(r)); };
HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 5, html: function () {
  var d = triData();
  return rowButton('sprint', 'Sprint', 'Triage: the readings are taken. Tap the part that failed, against the clock.', !triToday(d) ? 'Today’s run' : 'Best ' + d.best);
} });
