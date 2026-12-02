/* svc-rush: Rush on service jobs (#svc-rush). A run of quick generated jobs, each allowing par plus one tests. Proven
   scores a point. A hunch, a wrong diagnosis on the right part, or a module swap that fixes it scores nothing. A wrong
   part or a wrong swap is a strike and ends that job. Three strikes end the run; in the ten-minute run the clock ends
   it too, and a job still open at zero does not count. Leaving the job screen ends the run.
   The run lives in app.srush; best scores and totals in save.x.srush = { best: { clock, survival }, runs, proven, last }.
   Jobs are played on the service screen as kind 'srush'. */
var SRUSH_MS = 10 * 60 * 1000, SRUSH_STRIKES = 3, SRUSH_PAGE = 4;
var SRUSH_MODE = { clock: 'Ten minutes', survival: 'Survival' };
var srushChain = 0, srushPending = 0;        // the clock: one live chain at a time; srushPending counts queued ticks

function srushNow() { return Date.now(); }
function srushNum(v) { var n = Number(v); return isFinite(n) && n > 0 ? Math.floor(n) : 0; }
// The level of the i-th job of a run: three easy, five medium, then hard.
function srushLevel(i) { return i < 3 ? 0 : i < 8 ? 1 : 2; }
function srushClockText(ms) {
  var s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + pad2(s % 60);
}
function srushFig(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
function srushData() {
  var raw = save.x.srush, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  var b = r.best && typeof r.best === 'object' && !Array.isArray(r.best) ? r.best : {}, l = r.last && typeof r.last === 'object' && !Array.isArray(r.last) ? r.last : null;
  var d = { best: { clock: srushNum(b.clock), survival: srushNum(b.survival) }, runs: srushNum(r.runs), proven: srushNum(r.proven), last: null };
  if (l && typeof l.mode === 'string' && Object.prototype.hasOwnProperty.call(SRUSH_MODE, l.mode)) {
    d.last = { mode: l.mode, score: srushNum(l.score), strikes: Math.min(SRUSH_STRIKES, srushNum(l.strikes)), at: srushNum(l.at) };
  }
  save.x.srush = d;
  return d;
}
// The job of a run: seeded by the run and the job's place in it, the level rising along the run.
function srushRig(seed, i) { return KS.generate2(hashStr('kaput-svc-rush-' + seed + '-' + i), srushLevel(i)); }
// The run, if g is its current job and it is still going.
function srushLive(g) { var r = app.srush; return r && r.active && g && g.src === r.src ? r : null; }
function srushSaveLast(r) {
  var d = srushData();
  d.last = { mode: r.mode, score: r.score, strikes: r.strikes, at: srushNow() };
  if (r.score > d.best[r.mode]) d.best[r.mode] = r.score;
}

/* ---------- the run ---------- */
function srushStart(mode) {
  if (typeof mode !== 'string' || !Object.prototype.hasOwnProperty.call(SRUSH_MODE, mode)) return;
  if (app.srush && app.srush.active) srushEnd(false);
  var seed = ((Math.floor(Math.random() * 0x7fffffff) ^ srushNow()) >>> 0) % 1000000000;
  var r = { mode: mode, seed: seed, i: 0, score: 0, strikes: 0, endsAt: mode === 'clock' ? srushNow() + SRUSH_MS : 0, results: [], note: '', active: true, g: null, src: null };
  app.srush = r;
  srushData().runs++;
  srushSaveLast(r);
  persist();
  if (!srushOpen(r)) return;
  if (mode === 'clock') srushArm();
}
function srushOpen(r) {
  var ok = false;
  r.g = null;
  r.src = { kind: 'srush', i: r.i };     // matched by identity, so a stale job is never the run's
  try { ok = sigStart(srushRig(r.seed, r.i), r.src); } catch (e) { ok = false; }
  if (!ok) { srushEnd(true); return false; }
  r.g = app.sig;
  return true;
}
// What broke on a finished job, in its skin's words: "Relay 2 stuck open".
function srushBroke(g) {
  var c = g.cul;
  return c ? g.rig.parts[c.p].n + ' ' + sigModePastFor(g.rig.skin, KS.MODES[c.mode], g.rig.parts[c.p]) : 'Nothing';
}
function srushRow(g, out) { return { title: String(g.rig.title || 'Job'), out: out, tests: g.G.tests, par: g.par, broke: srushBroke(g) }; }
// End the run. nav: go to the Rush screen. A job still open counts as not finished.
function srushEnd(nav) {
  var r = app.srush;
  if (!r || !r.active) return;
  r.active = false;
  srushChain++;
  if (r.g && r.results.length <= r.i) r.results.push(srushRow(r.g, 'open'));
  srushSaveLast(r);
  persist();
  if (app.sig && app.sig.src === r.src) app.sig = null;
  r.g = null;
  if (nav) go('svc-rush');
}
function srushTimeUp(r) { return r.mode === 'clock' && srushNow() >= r.endsAt; }
function srushArm() {
  var id = ++srushChain;
  function tick() {
    srushPending--;
    var r = app.srush;
    if (id !== srushChain || !r || !r.active) return;
    if (!srushOnJob()) { srushEnd(false); return; }     // the player went elsewhere
    if (srushTimeUp(r)) { srushEnd(true); toast('Time. ' + plural(r.score, 'job', 'jobs') + ' proven.'); return; }
    var el = document.getElementById('srush-clock');
    if (el) el.textContent = srushClockText(r.endsAt - srushNow());
    queue();
  }
  function queue() {
    var r = app.srush, left = r ? r.endsAt - srushNow() : 1000, wait = left % 1000 || 1000;
    srushPending++;
    setTimeout(tick, Math.max(20, wait));
  }
  queue();
}
var SRUSH_SAY = { proven: 'Proven', hunch: 'Hunch', misdiagnosed: 'Wrong diagnosis', repaired: 'Module swapped' };
// After a job ends and the screen is drawn: score it, then open the next one (or end the run).
function srushAfterEnd(g) {
  var r = srushLive(g);
  if (!r) return;
  if (srushTimeUp(r)) { srushEnd(true); toast('Time. That last job did not count.'); return; }
  var v = g.G.verdict, broke = srushBroke(g), out;
  if (v === 'proven') {
    out = 'proven'; r.score++;
    srushData().proven++;
    r.note = 'Proven. On the last job, ' + broke + '.';
  } else if (v === 'hunch' || v === 'misdiagnosed' || v === 'repaired') {
    out = v;
    r.note = (v === 'hunch' ? 'Hunch, so no point. Other faults still fit when you fixed it.' : v === 'misdiagnosed' ? 'Right part, wrong diagnosis, so no point.'
      : 'The new module fixed it, but you never found the part, so no point.') + ' On the last job, ' + broke + '.';
  } else {
    out = 'wrong'; r.strikes++;
    r.note = 'Strike. On the last job, ' + broke + '.';
  }
  r.results.push(srushRow(g, out));
  srushSaveLast(r);
  persist();
  if (r.strikes >= SRUSH_STRIKES) { srushEnd(true); toast('Third strike. The run is over.'); return; }
  toast(out === 'wrong' ? 'Strike ' + r.strikes + ' of ' + SRUSH_STRIKES + '. Next job.' : SRUSH_SAY[out] + '. ' + r.score + ' so far. Next job.');
  r.i++;
  srushOpen(r);
}
/* Leaving the job screen ends the run, whichever way the player went (a tab, the address bar, Leave). The job's own
   manual page (#manual) is part of the job. The run must end before the next screen is drawn, or Today and the
   service list would still offer "Back to the job": so once every screen is registered (the first draw), each view
   but the job's is wrapped to check first. */
var SRUSH_ON = { sigplay: 1, manual: 1 }, srushWrapped = false;
function srushOnJob() { return !!SRUSH_ON[app.screen] && !!srushLive(app.sig); }
function srushCheck() { var r = app.srush; if (r && r.active && !srushOnJob()) srushEnd(false); }
AFTER_RENDER.push(function () {
  if (!srushWrapped) {
    srushWrapped = true;
    Object.keys(SCREENS).forEach(function (k) {
      var f = SCREENS[k];
      if (SRUSH_ON[k] || typeof f !== 'function') return;
      SCREENS[k] = function () { srushCheck(); return f.apply(this, arguments); };
    });
  }
  srushCheck();
});

/* ---------- the kind ---------- */
function srushBanner(g) {
  var r = srushLive(g);
  if (!r) return '';
  var marks = '', k;
  for (k = 0; k < SRUSH_STRIKES; k++) marks += '<i class="rush-mark' + (k < r.strikes ? ' on' : '') + '"></i>';
  var h = '<div class="rush-strip srush-strip"><span class="rush-cell"><small>Job</small><b>' + (r.i + 1) + '</b></span>' +
    '<span class="rush-cell"><small>Score</small><b>' + r.score + '</b></span>' +
    '<span class="rush-cell"><small>Strikes</small><span class="rush-marks" role="img" aria-label="' + r.strikes + ' of ' + SRUSH_STRIKES + ' strikes">' + marks + '</span></span>' +
    '<span class="rush-cell"><small>Tests left</small><b>' + Math.max(0, g.par + 1 - g.G.tests) + '</b></span>' +
    (r.mode === 'clock' ? '<span class="rush-cell"><small>Time</small><b id="srush-clock">' + srushClockText(r.endsAt - srushNow()) + '</b></span>' : '') + '</div>';
  if (r.note) h += '<p class="rush-note srush-note">' + esc(r.note) + '</p>';
  return h;
}
SIG_KINDS.srush = {
  label: function () { var r = app.srush; return 'Rush' + (r && r.active ? ' · ' + SRUSH_MODE[r.mode].toLowerCase() : ''); },
  logId: function () { return 'Rush service job'; },
  leave: 'svc-rush', coach: false, hints: false, again: false, wrongEnds: true, explain: false,
  budget: function (g) { return g.par + 1; },
  banner: srushBanner,
  afterEnd: srushAfterEnd
};

/* ---------- the screen ---------- */
var SRUSH_OUT = { proven: ['Proven', 'sharp'], hunch: ['Hunch', 'soft'], misdiagnosed: ['Wrong diagnosis', 'soft'], repaired: ['Module swapped', 'soft'], wrong: ['Strike', 'miss'], open: ['Not finished', 'soft'] };
var SRUSH_SQ = { proven: '🟩', hunch: '🟨', misdiagnosed: '🟧', repaired: '🟦', wrong: '🟥', open: '⬜' };
function srushShare(r) {
  var sq = '';
  r.results.forEach(function (x) { sq += SRUSH_SQ[x.out] || ''; });
  return 'Kaput service rush, ' + SRUSH_MODE[r.mode].toLowerCase() + '\n' + r.score + ' proven, ' + plural(r.strikes, 'strike', 'strikes') + '\n' + sq;
}
function srushSummary(r) {
  var h = '<section class="section rush-sum"><h2>That run</h2><dl class="rush-figs">' + srushFig('Mode', SRUSH_MODE[r.mode]) + srushFig('Score', r.score) +
    srushFig('Strikes', r.strikes + ' of ' + SRUSH_STRIKES) + srushFig('Jobs', r.results.length) + '</dl>';
  // One screen: the jobs of the run, SRUSH_PAGE to a page (all in the markup, the other pages hidden).
  var n = r.results.length, pages = Math.max(1, Math.ceil(n / SRUSH_PAGE)), names = [], i;
  for (i = 0; i < pages; i++) names.push('p' + i);
  var pg = fitCur('svc-rush-run', names, 'p0'), pn = names.indexOf(pg);
  if (n) {
    if (pages > 1) h += '<div class="fit-seg rush-pager"><button class="btn small" data-act="fit-tab" data-view="svc-rush-run" data-tab="p' + (pn - 1) + '"' + (pn <= 0 ? ' disabled' : '') + '>Earlier</button>' +
      '<span class="chip">' + (pn * SRUSH_PAGE + 1) + '–' + Math.min(n, pn * SRUSH_PAGE + SRUSH_PAGE) + ' of ' + n + '</span><button class="btn small" data-act="fit-tab" data-view="svc-rush-run" data-tab="p' + (pn + 1) + '"' + (pn >= pages - 1 ? ' disabled' : '') + '>Later</button></div>';
    for (var p = 0; p < pages; p++) {
      var rows = '';
      r.results.slice(p * SRUSH_PAGE, p * SRUSH_PAGE + SRUSH_PAGE).forEach(function (x, k) {
        var o = SRUSH_OUT[x.out] || SRUSH_OUT.open;
        rows += '<li><span class="n">' + (p * SRUSH_PAGE + k + 1) + '</span><span><b>' + esc(x.title) + '</b></span><span class="q ' + o[1] + '">' + o[0] + '</span>' +
          '<span class="sub">' + plural(x.tests, 'test', 'tests') + ', par ' + x.par + '. ' + esc(x.broke) + '.</span></li>';
      });
      h += fitPanel('svc-rush-run', 'p' + p, '<ol class="steps rush-rows">' + rows + '</ol>', pg);
    }
  }
  return h + '<div class="actions"><button class="btn" data-act="srush-copy">Share result</button></div></section>';
}
function viewSvcRush() {
  var r = app.srush;
  if (r && r.active) srushEnd(false);      // drawn mid-run, so the job is not on screen: end the run and bank it
  var d = srushData(), again = r && !r.active;
  var h = topBar() + '<header class="section fit-head"><h1>Rush</h1><p class="lede fit-lede">Quick jobs, one after another. Each job allows par plus one test, with no Coach and no hints. Prove the fault to score a point. A wrong part or a wrong swap is a strike and ends that job. Three strikes end the run.</p></header>';
  // One screen: after a run, the run and a new start are two tabs; the run is shown first.
  var cur = again ? fitCur('svc-rush', ['run', 'start'], 'run') : 'start';
  if (again) h += fitTabs('svc-rush', [['run', 'That run'], ['start', 'Run again']], cur, 'Rush') + fitPanel('svc-rush', 'run', srushSummary(r), cur);
  var st = '<section class="section"><h2>' + (again ? 'Run again' : 'Start a run') + '</h2><div class="rush-modes">' +
    '<div class="rush-mode"><button class="btn tool" data-act="srush-start" data-mode="clock">Ten minutes</button><p class="muted">The clock ends the run. A job still open at zero does not count. Best ' + d.best.clock + '.</p></div>' +
    '<div class="rush-mode"><button class="btn tool" data-act="srush-start" data-mode="survival">Survival</button><p class="muted">No clock. Go until the third strike. Best ' + d.best.survival + '.</p></div></div>';
  st += '<p class="muted">' + (d.runs ? plural(d.runs, 'run', 'runs') + ' played, ' + d.proven + ' proven in all.' : 'No runs yet.') +
    (!again && d.last ? ' Last run: ' + SRUSH_MODE[d.last.mode].toLowerCase() + ', ' + d.last.score + ' proven, ' + plural(d.last.strikes, 'strike', 'strikes') + '.' : '') + '</p></section>';
  return h + (again ? fitPanel('svc-rush', 'start', st, cur) : st);
}
SCREENS['svc-rush'] = viewSvcRush;
ACT['srush-start'] = function (el) { srushStart(el.getAttribute('data-mode')); };
ACT['srush-copy'] = function () { var r = app.srush; if (r && !r.active) shareText(srushShare(r)); };
HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 7, html: function () {
  var d = srushData(), top = Math.max(d.best.clock, d.best.survival);
  return rowButton('svc-rush', 'Rush', 'Quick jobs, one after another, with a few tests each.', d.runs ? 'Best ' + top : 'New');
} });
