/* playtest: what each play shows about a job, kept on this device for the real-player pass (docs/plan-shops.md §6).
   Nothing is sent anywhere by the game. #playtest sums it up; Send report opens a filled-in issue on the public repository
   (the tester submits it there), and Copy report gives a plain text a tester can paste anywhere.
   Recorded: every finished play (from frOnFinish in src/ext/framing.js), the customer's answer (ptOnExplain), every
   start and every job left unfinished (an AFTER_RENDER watch on app.sig and app.tree).
   save.x.pt = { v: 1, plays: [rec], quits: [rec], st: { id: starts } }, at most PT_MAX plays and quits, oldest dropped.
   A play: { id, k, g, at, d, v, s, t, p, w, h, c, cm, cr, ex, xo, xr, f, cb }: job id, kind, grade (0 unknown), when,
   seconds, verdict, solved, tests, par, wrong fixes, hints, Coach, calls made and right, explanation (-1 not asked,
   0 wrong, 1 right, 2 skipped), cross-offs made and right, first try, came back. A quit: { id, k, g, at, d, t, n }. */
var PT_MAX = 400;
function ptData() {
  var d = save.x.pt, out = { v: 1, plays: [], quits: [], st: {} };
  if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
  function n(x, hi) { x = Number(x); return x >= 0 && x < (hi || 1e9) ? Math.floor(x) : 0; }
  function id(x) { x = typeof x === 'string' ? x.slice(0, 80) : ''; return badKey(x) ? '' : x; }
  function play(r) {
    if (!r || typeof r !== 'object' || !id(r.id)) return null;
    return { id: id(r.id), k: id(r.k), g: n(r.g, 6), at: n(r.at, 1e14), d: n(r.d, 1e6), v: SIG_VERDICT.hasOwnProperty(r.v) ? r.v : 'failed', s: r.s ? 1 : 0,
      t: n(r.t, 1e4), p: n(r.p, 1e4), w: n(r.w, 10), h: n(r.h, 100), c: r.c ? 1 : 0, cm: n(r.cm, 1e4), cr: Math.min(n(r.cr, 1e4), n(r.cm, 1e4)),
      ex: [0, 1, 2].indexOf(r.ex) >= 0 ? r.ex : -1, xo: n(r.xo, 1e4), xr: Math.min(n(r.xr, 1e4), n(r.xo, 1e4)), f: r.f ? 1 : 0, cb: r.cb ? 1 : 0 };
  }
  function quit(r) {
    if (!r || typeof r !== 'object' || !id(r.id)) return null;
    return { id: id(r.id), k: id(r.k), g: n(r.g, 6), at: n(r.at, 1e14), d: n(r.d, 1e6), t: n(r.t, 1e4), n: n(r.n, 1e4) };
  }
  if (Array.isArray(d.plays)) d.plays.slice(-PT_MAX).forEach(function (r) { var x = play(r); if (x) out.plays.push(x); });
  if (Array.isArray(d.quits)) d.quits.slice(-PT_MAX).forEach(function (r) { var x = quit(r); if (x) out.quits.push(x); });
  if (d.st && typeof d.st === 'object' && !Array.isArray(d.st)) Object.keys(d.st).slice(0, 2000).forEach(function (k) { if (id(k)) out.st[k] = n(d.st[k]); });
  return out;
}
function ptStore(d) {
  if (d.plays.length > PT_MAX) d.plays = d.plays.slice(-PT_MAX);
  if (d.quits.length > PT_MAX) d.quits = d.quits.slice(-PT_MAX);
  save.x.pt = d;
}
// Which job a play is: a written job by its id; other kinds by what they are.
function ptId(g) {
  var s = g.src || {};
  if (s.kind === 'job') return String(s.id || '');
  if (s.kind === 'daily') return 'daily ' + s.key;
  if (s.kind === 'gdaily') return 'garage daily ' + s.key;
  if (s.kind === 'random' || s.kind === 'inspect') return s.kind + ' ' + (LEVELS[s.level] || '').toLowerCase();
  if (s.kind === 'player') return 'player ' + String(s.key || 'code').slice(0, 40);
  return String(s.kind || 'job');
}
function ptGrade(g) {
  var s = g.src || {}, f = s.kind === 'job' ? sigFindJob(s.set, s.id) : null, gr = f && f.job ? Number(f.job.grade) : 0;
  return gr >= 1 && gr <= 5 ? Math.floor(gr) : 0;
}
// Seen before: a finished play or a quit of the same job already on record.
function ptSeen(d, id) {
  return d.plays.some(function (r) { return r.id === id; }) || d.quits.some(function (r) { return r.id === id; });
}
function ptOnFinish(g, res) {
  var d = ptData(), G = g.G, id = ptId(g);
  if (!id || g.ptDone) return;
  var cs = g.calls && typeof sigCallStats === 'function' ? sigCallStats(g) : { made: 0, right: 0 };
  var rec = { id: id, k: String((g.src || {}).kind || ''), g: ptGrade(g), at: Date.now(), d: g.t0 ? Math.round((Date.now() - g.t0) / 1000) : 0,
    v: res.verdict, s: G.solved ? 1 : 0, t: G.tests || 0, p: g.par || 0, w: G.wrong || 0, h: G.hints || 0, c: g.coached ? 1 : 0,
    cm: cs.made, cr: cs.right, ex: -1, xo: g.frSus ? g.frSus.right + g.frSus.wrong : 0, xr: g.frSus ? g.frSus.right : 0,
    f: ptSeen(d, id) ? 0 : 1, cb: G.reopened || G.verdict === 'comeback' ? 1 : 0 };
  d.plays.push(rec);
  g.ptDone = true; g.ptAt = rec.at;
  ptStore(d);
}
// The customer's answer, once given: onto the play it belongs to.
function ptOnExplain(g) {
  if (!g || !g.ptAt || !g.ex) return;
  var d = ptData(), r = null;
  d.plays.forEach(function (x) { if (x.at === g.ptAt && x.id === ptId(g)) r = x; });
  if (!r) return;
  r.ex = g.ex.skip ? 2 : g.ex.ok ? 1 : 0;
  ptStore(d);
}
// Starts and quits: the job on screen is watched after every render. A job replaced or left while still open is a quit.
var PT_WATCH = null;
AFTER_RENDER.push(function () {
  var g = app.tree || app.sig || null;
  if (g && !g.t0) {
    g.t0 = Date.now();
    var d = ptData(), id = ptId(g);
    if (id) { d.st[id] = (d.st[id] || 0) + 1; ptStore(d); persist(); }
  }
  var w = PT_WATCH;
  if (w && w !== app.sig && w !== app.tree && !w.ptDone && !(w.G.solved || w.G.failed)) {
    var q = ptData();
    q.quits.push({ id: ptId(w), k: String((w.src || {}).kind || ''), g: ptGrade(w), at: Date.now(), d: Math.round((Date.now() - (w.t0 || Date.now())) / 1000),
      t: w.G.tests || 0, n: (w.G.steps || []).length });
    w.ptDone = true;
    ptStore(q); persist();
  }
  PT_WATCH = g;
});

/* ---------- the report ---------- */
function ptPct(a, b) { return b ? Math.round(100 * a / b) + '%' : 'n/a'; }
function ptMedian(xs) { if (!xs.length) return 0; var s = xs.slice().sort(function (a, b) { return a - b; }); return s[Math.floor(s.length / 2)]; }
// A job's title for the list on screen (the copied report keeps the id): the id itself when no set holds the job.
function ptJobTitle(id) {
  var t = '';
  try { sigSets().forEach(function (s) { (s.jobs || []).forEach(function (j) { if (!t && j && j.id === id) t = String(sigJobCard(j).title || ''); }); }); } catch (e) { t = ''; }
  return t || String(id);
}
function ptSum(d) {
  var P = d.plays, byG, cm = 0, cr = 0, exN = 0, exR = 0, exS = 0, ratio = [], times = [], xo = 0, xr = 0;
  P.forEach(function (r) {
    cm += r.cm; cr += r.cr; xo += r.xo; xr += r.xr;
    if (r.ex === 0 || r.ex === 1) { exN++; if (r.ex === 1) exR++; }
    if (r.ex === 2) exS++;
    if (r.s && r.p > 0) ratio.push(r.t / r.p);
    if (r.d > 0) times.push(r.d);
  });
  // Each job's first try is its earliest record: a play (solved or missed) or a job left unfinished (2).
  var jobs = {}, early = {};
  P.forEach(function (r) { if (!early[r.id] || r.at < early[r.id].at) early[r.id] = { at: r.at, v: r.s && !r.cb ? 1 : 0 }; });
  d.quits.forEach(function (r) { if (!early[r.id] || r.at < early[r.id].at) early[r.id] = { at: r.at, v: 2 }; });
  P.forEach(function (r) { var j = jobs[r.id] = jobs[r.id] || { id: r.id, g: r.g, n: 0, first: -1, t: 0, p: 0, ex: '', q: 0 }; j.n++; j.t += r.t; j.p += r.p; if (r.ex === 1) j.ex += 'y'; if (r.ex === 0) j.ex += 'n'; });
  d.quits.forEach(function (r) { var j = jobs[r.id] = jobs[r.id] || { id: r.id, g: r.g, n: 0, first: -1, t: 0, p: 0, ex: '', q: 0 }; j.q++; });
  Object.keys(jobs).forEach(function (k) { jobs[k].first = early[k] ? early[k].v : -1; });
  // First tries, by grade: a job left unfinished on its first try counts as not solved.
  var nFirst = 0, nSolved = 0;
  byG = {};
  Object.keys(jobs).forEach(function (k) {
    var j = jobs[k];
    if (j.first < 0) return;
    nFirst++; if (j.first === 1) nSolved++;
    var b = byG[j.g || 0] = byG[j.g || 0] || { n: 0, s: 0 }; b.n++; if (j.first === 1) b.s++;
  });
  return { plays: P.length, first: nFirst, firstSolved: nSolved, byG: byG, cm: cm, cr: cr, exN: exN, exR: exR, exS: exS,
    ratio: ratio.length ? ratio.reduce(function (a, b) { return a + b; }, 0) / ratio.length : 0, time: ptMedian(times), cb: P.filter(function (r) { return r.cb; }).length,
    quits: d.quits.length, xo: xo, xr: xr, jobs: Object.keys(jobs).map(function (k) { return jobs[k]; }) };
}
function ptReportText(d) {
  var S = ptSum(d), L = [];
  L.push('Kaput playtest report, ' + todayKey() + (typeof AL_CHANGES !== 'undefined' && AL_CHANGES[0] ? ', build ' + AL_CHANGES[0][0] : ''));
  // The player's shop and how far through the Academy they are: context for reading the numbers below.
  var shop = typeof shellShop === 'function' && shellShopOf(shellShop()), acad = typeof acadJobs === 'function' ? acadJobs() : [], an = 0;
  try { var sd = sigData(); acad.forEach(function (j) { if (acadDone(j, sd)) an++; }); } catch (e) { an = 0; }
  L.push('Shop: ' + (shop ? shop.name : 'none picked') + '. Academy: ' + an + ' of ' + acad.length + ' lessons.');
  L.push('Plays ' + S.plays + ', first tries ' + S.first + ', solved first try ' + ptPct(S.firstSolved, S.first));
  [1, 2, 3, 4, 5].forEach(function (g) { var b = S.byG[g]; if (b) L.push('  grade ' + g + ': ' + b.s + ' of ' + b.n + ' first tries solved (' + ptPct(b.s, b.n) + ')'); });
  L.push('Tests vs par (solved): ' + (S.ratio ? S.ratio.toFixed(2) + 'x' : 'n/a') + '. Median time ' + (S.time ? S.time + ' s' : 'n/a') + '.');
  L.push('Calls right ' + S.cr + ' of ' + S.cm + ' (' + ptPct(S.cr, S.cm) + '). Explained right ' + S.exR + ' of ' + S.exN + ' (' + ptPct(S.exR, S.exN) + '), skipped ' + S.exS + '.');
  L.push('Cross-offs right ' + S.xr + ' of ' + S.xo + '. Came back ' + S.cb + '. Left unfinished ' + S.quits + '.');
  // Sprint (src/ext/triage.js) and the shift (src/ext/shift.js), when installed.
  try {
    if (typeof triData === 'function') { var td = triData(); L.push('Sprint: ' + td.runs + ' runs, best ' + td.best + ', ' + td.right + ' boards right, ' + Object.keys(td.days).length + ' daily runs.'); }
    if (typeof shData === 'function') { var hd = shData(), hs = shStreak(hd, sigData(), todayKey()); L.push('Shift: ' + shRank(hd.pts).name + ', ' + hd.pts + ' points, streak ' + hs.n + '.'); }
  } catch (e) { /* the report never fails on a feature */ }
  L.push('Per job: id grade plays first-try tests/par explained quits');
  S.jobs.sort(function (a, b) { return a.id < b.id ? -1 : 1; }).forEach(function (j) {
    L.push('  ' + j.id + ' g' + (j.g || '?') + ' ' + j.n + ' ' + (j.first === 1 ? 'solved' : j.first === 0 ? 'missed' : j.first === 2 ? 'left' : '-') + ' ' + j.t + '/' + j.p + ' ' + (j.ex || '-') + ' ' + j.q);
  });
  d.quits.slice(-20).forEach(function (q) { L.push('  quit ' + q.id + ' after ' + q.n + ' steps, ' + q.t + ' tests, ' + q.d + ' s'); });
  return L.join('\n');
}
/* Send report: a link that opens a new issue on the game's public repository with the report filled in. Nothing is
   sent until the tester submits the issue there. A link has a length limit, so a long report is cut and says so. */
var PT_REPO = 'rh0d3s-prog/kaput', PT_SEND_MAX = 4500;
function ptSendUrl(d) {
  var text = ptReportText(d), cut = text.length > PT_SEND_MAX;
  if (cut) text = text.slice(0, PT_SEND_MAX) + '\n(cut here: Copy report has the whole of it)';
  var body = 'What confused you, what felt unfair, and what would you play next?\n\n\n\n```\n' + text + '\n```\n';
  return 'https://github.com/' + PT_REPO + '/issues/new?title=' + encodeURIComponent('Playtest report, ' + todayKey()) + '&body=' + encodeURIComponent(body);
}
function viewPlaytest() {
  var d = ptData(), S = ptSum(d), h = topBar() + '<header class="section"><h1>Playtest report</h1><p class="lede">How each job went. It stays on this device until you send it.</p></header>';
  if (!S.plays && !S.quits) return h + '<section class="section"><p>No plays yet. Finish a job and it shows here.</p><div class="actions"><button class="btn" data-act="go" data-to="work">Find a job</button></div></section>';
  // Two tabs, so the list of jobs has the window to itself and comes in pages instead of scrolling inside.
  var cur = fitCur('pt', ['sum', 'jobs'], 'sum');
  h += fitTabs('pt', [['sum', 'Summary'], ['jobs', 'By job']], cur, 'Playtest report');
  var sum = '<section class="section"><dl class="sig-figs pt-figs">' +
    sigFig('Plays', S.plays) + sigFig('Solved first try', ptPct(S.firstSolved, S.first)) + sigFig('Tests vs par', S.ratio ? S.ratio.toFixed(2) + '×' : 'n/a') +
    sigFig('Calls right', ptPct(S.cr, S.cm)) + sigFig('Explained right', ptPct(S.exR, S.exN)) + sigFig('Left unfinished', S.quits) + '</dl>';
  sum += '<div class="actions"><a class="btn tool pt-send" href="' + esc(ptSendUrl(d)) + '" target="_blank" rel="noopener">Send report</a><button class="btn" data-act="pt-copy">Copy report</button></div></section>';
  var all = S.jobs.sort(function (a, b) { return b.n + b.q - a.n - a.q; }), per = ptPer() || Math.max(1, all.length), pages = Math.max(1, Math.ceil(all.length / per));
  var page = Math.max(0, Math.min(pages - 1, Math.floor(Number(app.ptPage) || 0)));
  app.ptPage = page;
  var rows = all.slice(page * per, page * per + per).map(function (j) {
    return '<li><span class="pt-id" title="' + esc(j.id) + '">' + esc(ptJobTitle(j.id)) + (j.g ? ' <span class="chip">grade ' + j.g + '</span>' : '') + '</span><span class="muted">' + plural(j.n, 'play', 'plays') +
      (j.first === 1 ? ' · first try solved' : j.first === 0 ? ' · first try missed' : j.first === 2 ? ' · first try left unfinished' : '') + (j.p ? ' · ' + plural(j.t, 'test', 'tests') + ' for par ' + j.p : '') + (j.q ? ' · left ' + j.q : '') + '</span></li>';
  }).join('');
  var jobs = '<section class="section"><div class="fit-fill"><ul class="pt-jobs">' + rows + '</ul></div>' +
    (pages > 1 ? '<div class="fit-seg pt-pager"><button class="btn small" data-act="pt-page" data-d="-1"' + (page <= 0 ? ' disabled' : '') + '>Earlier</button>' +
      '<span class="chip">' + (page * per + 1) + '–' + Math.min(all.length, page * per + per) + ' of ' + all.length + '</span>' +
      '<button class="btn small" data-act="pt-page" data-d="1"' + (page >= pages - 1 ? ' disabled' : '') + '>Later</button></div>' : '') + '</section>';
  return h + fitPanel('pt', 'sum', sum, cur) + fitPanel('pt', 'jobs', jobs, cur);
}
// Rows of the By job list one page holds, from the window's height; 0 (the whole list) with no window to measure.
function ptPer() {
  var w = typeof window !== 'undefined' && Number(window.innerWidth), h = typeof window !== 'undefined' && Number(window.innerHeight);
  if (!(w > 0 && h > 0)) return 0;
  return w < 900 ? (h < 700 ? 5 : h < 900 ? 8 : 11) : (h < 800 ? 7 : 10);
}
ACT['pt-page'] = function (el) { app.ptPage = (Number(app.ptPage) || 0) + (el && el.getAttribute('data-d') === '-1' ? -1 : 1); render(); };
ACT['pt-copy'] = function () { copyText(ptReportText(ptData()), 'Report copied. Paste it into an issue on GitHub, or a message to the makers.'); };
SCREENS.playtest = viewPlaytest;
HOME_ROWS.push({ section: 'you', group: 'Record', order: 40, html: function () {
  var n = ptData().plays.length;
  return rowButton('playtest', 'Playtest report', 'How each job went, to copy and share. Stays on this device.', n ? plural(n, 'play', 'plays') : 'Empty');
} });
