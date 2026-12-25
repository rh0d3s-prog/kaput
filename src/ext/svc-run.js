/* svc-run: full jobs, grades 4 and 5, and Master class, grade 6 (docs/design-full-jobs.md, docs/design-master-class.md;
   engine src/run.js, KaputRun; jobs src/runs/*.js). A shop's Master class jobs open once a grade 4 and a
   grade 5 full job of the shop are proven at par (three stars). Its tests may be run again, their results may vary, and the job ends when you hand it back.
   You do the whole job on the clock: start steps on their lanes, look and test, buy new stock, wait. Judged on the
   shop's own goal (Taste, Comfort, the customer, fees), then money.
   Screens: #full-<shop> (a shop's full jobs, a card on the shop's page), #runplay (one job, state app.run).
   Saved: save.x.full = { jobs: { id: { stars, q, money, verdict, n } } }: the best result per job (stars, then q,
   then less money), and n, how many times it was finished. */
// What a full job is scored on, as a sentence: the shop's goal first, then money (a money job is money alone).
var RUN_JUDGED = { Customer: 'how happy the customer is', Safety: 'how safe the work is', Taste: 'how good it tastes', Ride: 'how well the bike rides',
  Patient: 'how well the patient does', Harvest: 'how good the harvest is', Clarity: 'how clear the writing is', Comfort: 'how comfortable the house is', Uptime: 'how long things stay running' };
function runJudged(C) {
  if (C.goal.money) return 'You are scored on how little it costs: the fewer fees and losses, the better.';
  var own = Object.prototype.hasOwnProperty.call(RUN_JUDGED, C.goal.name) ? RUN_JUDGED[C.goal.name] : esc(C.goal.name.toLowerCase());
  return 'You are scored on ' + own + ' first, then on how little you spend.';
}
var KR = window.KaputRun;
var RUN_VERDICT = { served: 'Done right', lucky: 'Got lucky', late: 'Not finished', short: 'Done, with slips', back: 'It came back' };
var RUN_PAR = {};                 // par per job id, worked out once a session (it takes a moment)

/* ---------- saved data ---------- */
function runRec(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  function n(v, lo, hi) { v = Number(v); return v >= lo && v <= hi ? Math.floor(v) : lo; }
  return { stars: n(r.stars, 0, 3), q: n(r.q, -99999, 99999), money: n(r.money, 0, 99999), verdict: RUN_VERDICT.hasOwnProperty(r.verdict) ? r.verdict : 'short', n: n(r.n, 0, 1e6) };
}
function runData() {
  var x = save.x.full, out = { jobs: {} };
  if (!x || typeof x !== 'object' || !x.jobs || typeof x.jobs !== 'object' || Array.isArray(x.jobs)) return out;
  Object.keys(x.jobs).forEach(function (id) { if (badKey(id) || id.length > 60 || !KR || !KR.find(id)) return; var r = runRec(x.jobs[id]); if (r) out.jobs[id] = r; });
  return out;
}
function runBest(a, b) {       // is result a better than b?
  if (!b) return true;
  if (a.stars !== b.stars) return a.stars > b.stars;
  if (a.q !== b.q) return a.q > b.q;
  return a.money < b.money;
}
function runShops() {
  var out = [];
  if (!KR) return out;
  SHELL_SHOPS.forEach(function (p) { if (KR.jobs(p.id).length) out.push(p.id); });
  return out;
}

// Is job j open? Master class (grade 6) opens once one grade 4 and one grade 5 full job of its shop have three stars,
// so a shop that gains full jobs never locks a Master class a player had already opened.
function runOpen(j, d) {
  if (!j || j.C.grade < 6) return true;
  d = d || runData();
  return [4, 5].every(function (g) { return KR.jobs(j.shop).some(function (x) { var r = d.jobs[x.id]; return x.C.grade === g && r && r.stars >= 3; }); });
}

/* ---------- a shop's full jobs ---------- */
function runListView(shop) {
  return function () {
    var p = shellShopOf(shop), d = runData(), jobs = KR ? KR.jobs(shop) : [];
    if (!p) return SCREENS.trades();
    var C0 = jobs[0] && jobs[0].C, h = topBar() + '<div class="shell-sec run-list" data-sec="work"><header class="section"><h1>' + esc(p.name) + ': full jobs</h1>' +
      '<p class="lede">The whole job, start to finish, on the clock. ' + (C0 ? runJudged(C0) : '') + '</p></header><div class="cards fit-fill">';
    jobs.forEach(function (j) {
      var r = d.jobs[j.id] || null;
      if (!runOpen(j, d)) {
        h += '<div class="row run-locked" aria-disabled="true"><span class="row-title">' + esc(j.C.title) + '</span><span class="row-desc">Opens when a grade 4 and a grade 5 job here have three stars.</span>' +
          '<span class="row-meta">' + shellGrade(j) + 'Locked</span></div>';
        return;
      }
      h += '<button class="row" data-act="run-start" data-id="' + esc(j.id) + '"><span class="row-title">' + esc(j.C.title) + '</span><span class="row-desc">' + esc(j.C.story) + '</span>' +
        '<span class="row-meta">' + (r ? shellStars(r.stars) + ' ' : '') + shellGrade(j) + esc(plural(j.C.steps.length, 'step', 'steps')) + '</span></button>';
    });
    return h + '</div></div>';
  };
}
if (KR && typeof SHELL_SHOPS !== 'undefined') {
  runShops().forEach(function (id) {
    var p = shellShopOf(id);
    SCREENS['full-' + id] = runListView(id);
    if (typeof SHELL_OWNER !== 'undefined') SHELL_OWNER['full-' + id] = 'today';
    BACK_TO['full-' + id] = ['shop-' + id, p.name];
    ROW_ICON['full-' + id] = 'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 7v5l3.500 2';
    HOME_ROWS.push({ section: 'trades', group: p.name, order: 40, html: function () {
      var d = runData(), jobs = KR.jobs(id), n = 0;
      jobs.forEach(function (j) { var r = d.jobs[j.id]; if (r && r.stars > 0) n++; });
      return rowButton('full-' + id, 'Full jobs', 'The whole job on the clock: grades 4 and 5' + (jobs.some(function (j) { return j.C.grade === 6; }) ? ', then Master class.' : '.'), n ? n + '/' + jobs.length + ' done' : plural(jobs.length, 'job', 'jobs'));
    } });
  });
}

/* ---------- play ---------- */
function runStart(id, h) {
  var j = KR && KR.find(id);
  if (!j) { toast('That job is not here.'); return false; }
  if (!runOpen(j)) { toast('Prove a grade 4 and a grade 5 full job of this shop at par first.'); return false; }
  var C = j.C, n = C.cases.length;
  if (!(h >= 0 && h < n)) h = Math.floor(Math.random() * n);
  app.run = { id: id, C: C, G: KR.newGame(C, h), sheet: '', cardPg: 0, last: [], hint: '', recorded: false, res: null, master: null };
  go('runplay');
  return true;
}
ACT['run-start'] = function (el) { var id = el && el.getAttribute('data-id'); if (typeof id === 'string') runStart(id); };
function runLive() { var r = app.run; return r && r.G && !r.G.over ? r : null; }
function runSpan(C, n) { return KR.span(C, n); }
function runLanes(C, on) { return on.length ? on.map(function (l) { return C.lanes[l].name; }).join(' and ') : 'nothing: it takes care of itself'; }

// Apply an action, keep what was seen, and finish the job when it is over.
function runDo(a, ev) {
  var r = runLive();
  if (!r) return;
  var res = KR.act(r.G, a);
  if (!res.ok) { toast(res.why || 'Not now.'); return; }
  if (res.seen && res.seen.length) r.last = res.seen.slice();
  else if (a.k === 'wait') r.last = [];
  r.hint = '';
  if (a.k === 'start') runTap.start = runEvT(ev);
  if (r.G.over) { runFinish(r); runTap.over = runEvT(ev); }
  render();
}
/* The second tap of a double tap lands on whatever the redraw put under the finger: a started step leaves the list,
   so the next one moves into its place, and the tap that ends the job puts the result's buttons where Wait was.
   A start cannot be undone. So a start within RUN_TAP_GRACE ms of the last start is passed by, and so are the
   result's buttons right after the job ended. Only real events carry a time: nothing changes where there is none. */
var RUN_TAP_GRACE = 400, runTap = { start: null, over: null };
function runEvT(ev) { var t = ev ? ev.timeStamp : null; return typeof t === 'number' && isFinite(t) ? t : null; }
function runTooSoon(at, ev) { var t = runEvT(ev); return at !== null && t !== null && t >= at && t - at < RUN_TAP_GRACE; }
ACT['run-step'] = function (el, ev) {
  var s = Number(el && el.getAttribute('data-s')), r = runLive();
  if (!(s >= 0) || runTooSoon(runTap.start, ev)) return;
  if (r && r.sheet === 'fix') r.sheet = '';
  runDo({ k: 'start', s: s }, ev);
};
// Master class: the steps that repair a cause live on the Repairs sheet, not on the bench
function runIsFix(C, i) { return !!C.mc && C.faults.some(function (F) { return F.k === 'cause' && F.fix.indexOf(i) >= 0; }); }
ACT['run-check'] = function (el, ev) { var c = Number(el && el.getAttribute('data-c')); if (c >= 0) { var r = runLive(); if (r) r.sheet = ''; runDo({ k: 'check', c: c }, ev); } };
ACT['run-fresh'] = function (el) {
  var s = Number(el && el.getAttribute('data-s')), r = runLive();
  if (!r || !(s >= 0 && s < r.C.stock.length)) return;
  r.sheet = '';
  toast('Bought new: ' + r.C.stock[s].name + ', $' + r.C.stock[s].fresh + '.');
  runDo({ k: 'fresh', s: s });
};
ACT['run-wait'] = function (el, ev) { runDo({ k: 'wait' }, ev); };
// Wait until something under way finishes (or the clock runs out).
ACT['run-skip'] = function (el, ev) {
  var r = runLive();
  if (!r || !KR.anyRunning(r.G)) return;
  var G = r.G, before = G.en.join() + '|' + G.cd.join() + '|' + G.reads.length, seen = [], guard = 0;
  while (!G.over && guard++ < 40) {
    var res = KR.act(G, { k: 'wait' });
    if (!res.ok) break;
    if (res.seen && res.seen.length) seen = seen.concat(res.seen);
    if (G.en.join() + '|' + G.cd.join() + '|' + G.reads.length !== before || !KR.anyRunning(G)) break;
  }
  r.last = seen; r.hint = '';
  if (G.over) { runFinish(r); runTap.over = runEvT(ev); }
  render();
};
ACT['run-sheet'] = function (el, ev) {
  var r = app.run, s = el && el.getAttribute('data-s');
  if (!r || ['card', 'stock', 'checks', 'reads', 'fix', 'how', 'master', 'lost'].indexOf(s) < 0) return;
  if (r.G && r.G.over && runTooSoon(runTap.over, ev)) return;   // a tap meant for Wait, landing on the result
  r.sheet = s; r.cardPg = 0;
  if (s === 'master' && !r.master) r.master = KR.master(r.C, r.G.h);
  render();
};
ACT['run-close'] = function () { if (app.run && app.run.sheet) { app.run.sheet = ''; render(); } };
// A sheet belongs to the job's screen: left open and walked away from by Back, it is closed (ui4.js dropPanels:
// a panel left open on one screen must not come back open on the next visit). The job itself stays as it was.
AFTER_RENDER.push(function () { if (app.run && app.run.sheet && app.screen !== 'runplay') app.run.sheet = ''; });
// How much can be wrong at once, and what a free glance is worth: said on the job card, so nobody has to find out.
function runOdds(C) {
  var most = 0, look = C.checks.some(function (c) { return !c.dur && !c.cost; });
  (C.cases || []).forEach(function (cs) { most = Math.max(most, cs.length); });
  return (most > 1 ? 'Up to ' + (most === 2 ? 'two' : most === 3 ? 'three' : most) + ' things can be wrong at once here.' : 'At most one thing is wrong here.') + (look ? ' A look is free, but looking fine is not proof.' : '');
}
ACT['run-card-pg'] = function (el) { var r = app.run, p = Number(el && el.getAttribute('data-p')); if (r && p >= 0 && p <= 9 && p === Math.floor(p)) { r.cardPg = p; render(); } };
var RUN_PER = 4;          // steps on one page of the card, so the card never scrolls on a phone
function runTabs(tabs, cur) {
  return '<div class="man-tabs">' + tabs.map(function (t, i) { return '<button class="man-tab" data-act="run-card-pg" data-p="' + i + '" aria-pressed="' + (i === cur) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
}
ACT['run-hint'] = function () {
  var r = runLive();
  if (!r || r.C.grade >= 5) return;
  var b = KR.best(r.G);
  if (!b) { toast('No hint now.'); return; }
  r.G.hints++;
  r.hint = runActName(r.C, b.a);
  render();
};
ACT['run-leave'] = function () {
  var r = app.run, shop = r && r.C.shop;
  app.run = null;
  go(shop && SCREENS['full-' + shop] ? 'full-' + shop : 'home');
};
ACT['run-again'] = function (el, ev) { var r = app.run; if (r && !runTooSoon(runTap.over, ev)) runStart(r.id); };
function runActName(C, a) {
  if (a.k === 'start') return 'Start: ' + C.steps[a.s].name + '.';
  if (a.k === 'check') return C.checks[a.c].name + '.';
  if (a.k === 'fresh') return 'Buy new: ' + C.stock[a.s].name + '.';
  return 'Wait.';
}

/* ---------- the result ---------- */
function runParOf(r) {
  if (RUN_PARS.hasOwnProperty(r.id)) return RUN_PARS[r.id];
  if (!RUN_PAR.hasOwnProperty(r.id)) { var p = KR.par(r.C); RUN_PAR[r.id] = p.exact ? p.value : null; }
  return RUN_PAR[r.id];
}
function runFinish(r) {
  if (r.recorded) return;
  r.recorded = true;
  var C = r.C, res = KR.result(r.G), par = runParOf(r), sure = res.sure;
  var stars = par === null ? (res.finished ? 2 : 0) : KR.stars(C, sure, par, r.G.hints > 0);
  var verdict = !res.finished ? 'late' : res.lucky ? 'lucky' : res.sureLosses.some(function (l) { return l.k === 'back'; }) ? 'back' : res.sureLosses.length ? 'short' : 'served';
  var sp = KR.split(C, sure);
  r.res = { res: res, par: par, stars: stars, verdict: verdict };
  var rec = { stars: stars, q: C.goal.money ? -sp.money : sp.q, money: res.money, verdict: verdict, n: 1 };
  if (!save.x.full || typeof save.x.full !== 'object' || Array.isArray(save.x.full)) save.x.full = {};
  if (!save.x.full.jobs || typeof save.x.full.jobs !== 'object' || Array.isArray(save.x.full.jobs)) save.x.full.jobs = {};
  var old = runRec(save.x.full.jobs[r.id]);
  rec.n = (old ? old.n : 0) + 1;
  if (old && !runBest(rec, old)) { old.n = rec.n; rec = old; }
  save.x.full.jobs[r.id] = rec;
  persist();
}
function runScore(C, v) {
  var s = KR.split(C, v);
  return C.goal.money ? '$' + s.money + ' lost' : esc(C.goal.name) + ' ' + s.q + '/' + C.goal.max + (s.money ? ', $' + s.money + ' extra' : '');
}
function runResultHTML(r) {
  var C = r.C, o = r.res, res = o.res, h = '<div class="run-result" role="status">';
  h += '<p class="run-verdict">' + shellStars(o.stars) + ' <b>' + esc(RUN_VERDICT[o.verdict]) + '</b></p>';
  h += '<p class="run-big">' + (C.goal.money ? esc(C.goal.name) + ' <b>$' + KR.split(C, res.sure).money + '</b>' : esc(C.goal.name) + ' <b>' + KR.split(C, res.sure).q + '</b>/' + C.goal.max) +
    ' <span class="muted">· spent $' + res.money + (C.base ? ' on top of $' + C.base : '') + '</span></p>';   // a job with no stock has nothing to be on top of
  h += '<p><span class="eyebrow">The truth</span> ' + esc(KR.caseName(C, r.G.h)) + '.' + runTryNote(C, r.G.h) + '</p>';
  if (o.verdict === 'lucky') h += '<p class="run-note">Not ruled out: <b>' + esc(runLow(KR.caseName(C, res.sureCase))) + '</b>. Scored as if so; ' + (runLongClock(C) ? 'as it turned out, ' : 'on the day, ') + runScore(C, res.value) + '.</p>';
  var ls = res.sureLosses, lost = ls.reduce(function (a, l) { return a + l.loss; }, 0);
  h += '<p class="muted">' + (ls.length ? (C.goal.money ? '$' + lost + ' lost' : plural(lost, 'point', 'points') + ' lost') + ' in ' + plural(ls.length, 'place', 'places') + '. ' : 'Nothing lost on the way. ') +
    (o.par !== null ? 'The best a careful worker can be sure of: ' + runScore(C, o.par) + '.' : '') +
    // A hint caps the job at two stars (KR.stars): said where it is the hint, and nothing else, that kept the third.
    (o.par !== null && r.G.hints > 0 && o.stars === 2 && KR.stars(C, res.sure, o.par, false) === 3 ? ' The hint took the third star.' : '') + '</p>';
  h += '<div class="actions"><button class="btn small tool" data-act="run-again">Again</button>' + (ls.length ? '<button class="btn small" data-act="run-sheet" data-s="lost">Where it went</button>' : '') +
    '<button class="btn small" data-act="run-sheet" data-s="master">Master\'s way</button>' +
    (C.how ? '<button class="btn small" data-act="run-sheet" data-s="how">How it works</button>' : '') + '</div>';
  return h + '</div>';
}

// Master class: when a cause in case h first showed, if not on the first try under its condition.
var RUN_NTH = ['', 'first', 'second', 'third'];
function runTryNote(C, h) {
  var v = C.vari && C.vari[h], out = '';
  if (!v) return '';
  C.cases[h].forEach(function (f) { var F = C.faults[f]; if (F.k === 'cause' && v[f] > 1) out += ' It showed only from the ' + RUN_NTH[v[f]] + ' try' + (F.when ? ' under its condition' : '') + '.'; });
  return esc(out);
}
function runCondNames(C, m) { return C.conds.filter(function (k, i) { return (m >> i) & 1; }).map(function (k) { return runLow(k.name); }); }

/* ---------- drawing ---------- */
// The timeline: a row per lane (and one for steps that need no lane), a column per tick, steps and checks as blocks.
function runBoardHTML(r, G) {
  var C = r.C, n = C.ticks, rows = C.lanes.map(function (l, i) { return { name: l.name, lane: i, blocks: [] }; }), free = { name: 'On its own', lane: -1, blocks: [] };
  C.steps.forEach(function (st, i) {
    if (G.st[i] < 0) return;
    var end = G.en[i] >= 0 ? G.en[i] : Math.max(G.t, G.st[i] + st.dur), b = { a: G.st[i], b: end, name: st.name, cls: G.en[i] >= 0 ? 'done' : G.t - G.st[i] >= st.dur ? 'long' : 'run' };
    if (st.on.length) st.on.forEach(function (l) { rows[l].blocks.push(b); }); else free.blocks.push(b);
  });
  if (C.mc) (G.log || []).forEach(function (e) {
    var ck = C.checks[e.c];
    if (e.k !== 'check' || !ck.on.length || !ck.dur) return;
    var b = { a: e.t, b: e.t + ck.dur, name: ck.name, cls: 'check' };
    ck.on.forEach(function (l) { rows[l].blocks.push(b); });
  });
  else C.checks.forEach(function (ck, c) {
    if (G.ck[c] < 0 || !ck.on.length) return;
    var b = { a: G.ck[c], b: G.cd[c] ? G.ck[c] + ck.dur : G.ck[c] + ck.dur, name: ck.name, cls: 'check' };
    ck.on.forEach(function (l) { rows[l].blocks.push(b); });
  });
  // Steps that need no lane can run at the same time: each goes on the first line where it is clear of the others.
  if (C.steps.some(function (st) { return !st.on.length; })) {
    var lines = [free], all = free.blocks; free.blocks = [];
    all.sort(function (x, y) { return x.a - y.a; }).forEach(function (b) {
      var l = lines.filter(function (q) { return q.blocks.every(function (x) { return Math.max(x.b, x.a + 1) <= b.a; }); })[0];
      if (!l) lines.push(l = { name: '', lane: -1, blocks: [] });
      l.blocks.push(b);
    });
    rows = rows.concat(lines);
  }
  // The board is one picture to a screen reader, so its name says what the picture shows: every lane's steps and
  // tests with their state, and what is due when. Only what the blocks themselves show.
  var said = rows.filter(function (row) { return row.blocks.length; }).map(function (row) {
    return (row.name || 'On its own') + ': ' + row.blocks.map(function (b) {
      return b.name + ', ' + (b.cls === 'done' ? 'done at ' + KR.clock(C, b.b) : b.cls === 'long' ? 'under way, past its time' : b.cls === 'run' ? 'under way' : b.b <= G.t ? 'test, done' : 'test, under way');
    }).join('; ') + '.';
  }).join(' ');
  var dueSaid = C.rules.filter(function (ru) { return ru.k === 'by' && ru.t < n; }).map(function (ru) { return runRuleText(C, ru); }).join(' ');
  var h = '<div class="run-board" style="--n:' + n + '" role="img" aria-label="Timeline: ' + esc(KR.clock(C, G.t)) + ' now. ' + esc(said || 'Nothing started yet.') + (dueSaid ? ' Due: ' + esc(dueSaid) : '') + '">';
  h += '<span class="run-lane run-axis"></span>';
  var dues = C.rules.filter(function (ru) { return ru.k === 'by' && ru.t < n; }).map(function (ru) { return ru.t; });   // two times due close together share one word
  var word = dues.filter(function (d, i) { return dues.indexOf(d) === i && !dues.some(function (x) { return x < d && d - x < 3; }); });
  // A long label (Week 11) on a long timeline needs four columns on a phone, not two.
  // A clock that runs more than twelve hours keeps am and pm on the axis (6 am, 6 pm), or two ticks would share a label.
  var half = (C.time.unit === 'min' || C.time.unit === 'hour') && C.ticks * C.time.step * (C.time.unit === 'hour' ? 60 : 1) > 720;
  var lab = function (t) { var s = KR.clock(C, t).replace(/( next day|, day \d+)$/, ''); return half ? s.replace(':00 ', ' ') : s.replace(/ (am|pm)$/, ''); }, every = sgPhone() && lab(n - 1).length * n > 110 ? 4 : 2;
  for (var t = 0; t < n; t++) h += '<span class="run-tick' + (word.some(function (d) { return Math.abs(d - t) < 2; }) ? ' by-due' : '') + (t === G.t ? ' now' : '') + (t < G.t ? ' past' : '') + '" style="grid-column:' + (t + 2) + '">' + (t % every === 0 ? esc(lab(t)) : '') + '</span>';
  rows.forEach(function (row, ri) {
    var gr = ri + 2;
    h += '<span class="run-lane" style="grid-row:' + gr + '">' + esc(row.name) + '</span>';
    h += '<span class="run-track" style="grid-row:' + gr + ';grid-column:2 / span ' + n + '"></span>';
    row.blocks.forEach(function (b) {
      var a = Math.min(b.a, n - 1), e = Math.min(Math.max(b.b, b.a + 1), n);
      var tiny = e - a < 2 && n > 9 && (sgPhone() || window.innerWidth < 1000);   // one narrow column: a mark, not two cut letters
      h += '<span class="run-blk ' + b.cls + (tiny ? ' run-tiny' : '') + '" style="grid-row:' + gr + ';grid-column:' + (a + 2) + ' / ' + (e + 2) + '" title="' + esc(b.name) + (b.cls === 'long' ? ' (past its time)' : '') + '">' + (tiny ? '<span aria-hidden="true">' + (/check/.test(b.cls) ? '?' : /done/.test(b.cls) ? '✓' : b.cls === 'long' ? '!' : '…') + '</span><span class="sr-only">' + esc(b.name) + '</span>' : '<span class="run-nm">' + (b.cls === 'long' ? '! ' : '') + esc(b.name) + '</span>') + '</span>';   // past its time: a mark, not the colour alone
    });
  });
  C.rules.forEach(function (ru) { if (ru.k === 'by' && ru.t < n) h += '<span class="run-due" style="grid-row:1 / span ' + (rows.length + 1) + ';grid-column:' + (ru.t + 2) + '" title="' + esc(runRuleText(C, ru)) + '">' + (word.indexOf(ru.t) < 0 ? '' : '<i>Due</i>') + '</span>'; word = word.filter(function (d) { return d !== ru.t; }); });
  h += '<span class="run-now" style="grid-row:1 / span ' + (rows.length + 1) + ';grid-column:' + (Math.min(G.t, n - 1) + 2) + '" aria-hidden="true"></span>';
  return h + '</div>';
}
function runStepBtns(r, G) {
  var C = r.C, out = '';
  C.steps.forEach(function (st, i) {
    if (G.st[i] >= 0 || st.after.some(function (j) { return G.en[j] < 0; }) || runIsFix(C, i)) return;
    var ok = KR.stepReady(G, i), why = ok ? '' : KR.whyNot(G, i);
    // Why it cannot start is written on the button: a title never shows on a phone, by keyboard or to a screen reader.
    out += '<button class="btn small run-go" data-act="run-step" data-s="' + i + '"' + (ok ? '' : ' disabled title="' + esc(why) + '"') + '><b>' + esc(st.name) + '</b><span>' +
      (ok ? '' : esc(why.replace(/\.$/, '')) + ' · ') + esc(runSpan(C, st.dur)) + (st.cost ? ' · $' + st.cost : '') + (st.on.length ? ' · ' + esc(st.on.map(function (l) { return C.lanes[l].name; }).join(', ')) : '') + (st.opt ? ' · optional' : '') + '</span></button>';
  });
  return out || '<p class="muted">Nothing to start until something under way is done.</p>';
}
function runCardSheet(r) {
  var C = r.C, n = Math.ceil(C.steps.length / RUN_PER), tabs = [];
  for (var i = 0; i < n; i++) { var lo = i * RUN_PER + 1, hi = Math.min(C.steps.length, i * RUN_PER + RUN_PER); tabs.push(n === 1 ? 'Steps' : lo === hi ? 'Step ' + lo : 'Steps ' + lo + '–' + hi); }
  tabs.push('Timing');
  var pg = Math.min(r.cardPg, n), body = runTabs(tabs, pg);
  if (pg === 0) body += '<p class="run-story">' + esc(C.story) + '</p>';   // the ticket cuts a long story on a phone
  if (pg < n) body += '<ol class="run-card" start="' + (pg * RUN_PER + 1) + '">' + C.steps.slice(pg * RUN_PER, pg * RUN_PER + RUN_PER).map(function (st) {
    var need = st.after.map(function (j) { return C.steps[j].name; }), uses = st.uses.map(function (k) { return C.stock[k].name; });
    return '<li><b>' + esc(st.name) + '</b>' + (st.opt ? ' <span class="chip">optional</span>' : '') + '<br><span class="muted">' + esc(runSpan(C, st.dur)) + (st.cost ? ', $' + st.cost : '') + ', ' + esc(runLanes(C, st.on)) +
      (need.length ? '. After: ' + esc(need.join(', ')) : '') + (uses.length ? '. Uses: ' + esc(uses.join(', ')) : '') + '.</span></li>';
  }).join('') + '</ol>';
  else body += '<ul class="run-card">' + C.rules.map(function (ru) { return '<li>' + esc(runRuleText(C, ru)) + '</li>'; }).join('') + '</ul><p class="run-odds">' + esc(runOdds(C)) + '</p><p class="muted">Clock: ' + esc(KR.clock(C, 0)) + ' to ' + esc(KR.clock(C, C.ticks)) + '. ' + (C.mc ? 'The job is over when you hand it back, or when the clock runs out. Whatever is not fixed by then comes back.' : 'The job is over when every step is done, or when the clock runs out.') + '</p>';
  return fitSheet('run-close', esc(C.words.card), body, 'run-sheet');
}
// A name inside a sentence: only its first letter drops, so the SSD and the USB plug keep their capitals.
function runLow(s) { s = String(s); return /^[A-Z][^A-Z]/.test(s) && !/^[A-Z]{2}/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
// A lane inside a sentence: the same, but a person's name keeps its capital (Mr. Abel, Leo). A lane named after a
// person without a title goes in RUN_LANE_NAMES.
var RUN_LANE_NAMES = { Leo: 1 };
function runLaneLow(s) { s = String(s); return /^(Mr|Mrs|Ms|Dr)\.? /.test(s) || RUN_LANE_NAMES.hasOwnProperty(s.split(/[ ,]/)[0]) ? s : runLow(s); }
// A clock that counts days or weeks: the job is not "a day", so the result does not call it one.
function runLongClock(C) { return C.time.unit === 'day' || C.time.unit === 'week'; }
// Steps are named as orders ("Shut off the water"), so a rule quotes them instead of bending them into a sentence.
function runRuleText(C, ru) {
  var q = function (i) { return '“' + C.steps[i].name + '”'; }, a = q(ru.a), b = ru.b >= 0 ? q(ru.b) : '';
  if (ru.k === 'gap') return ru.max === 0 ? b + ' starts as soon as ' + a + ' is done.' : b + ' starts within ' + runSpan(C, ru.max) + ' of ' + a + ' being done.';
  if (ru.k === 'together') return a + ' and ' + b + ' finish ' + (ru.max === 0 ? 'at the same time.' : 'within ' + runSpan(C, ru.max) + ' of each other.');
  if (ru.k === 'by') return a + ' is done by ' + KR.clock(C, ru.t) + '.';
  return 'First ' + a + ', then ' + b + '.';
}function runStockSheet(r, G) {
  var C = r.C, live = !G.over, body = '<ul class="run-items">' + C.stock.map(function (k, s) {
    var rep = (G.rep >> s) & 1;
    return '<li><b>' + esc(k.name) + '</b> <span class="muted">$' + k.cost + (k.line ? ' · ' + esc(k.line) : '') + '</span>' +
      (rep ? ' <span class="chip">New</span>' : live ? ' <button class="btn small" data-act="run-fresh" data-s="' + s + '">Buy new, $' + k.fresh + '</button>' : '') + '</li>';
  }).join('') + '</ul>';
  return fitSheet('run-close', esc(C.words.stock), body, 'run-sheet');
}
// Why a test cannot start now, in words beside its greyed button: the lanes it needs that are held.
function runBusy(C, G, on) { var b = on.filter(function (l) { return KR.laneBusy(G, l); }).map(function (l) { return C.lanes[l].name; }); return b.length ? 'Busy: ' + b.join(', ') + '.' : 'Not now.'; }
var RUN_CK_PER = 3;     // tests on one page of the sheet: more than three are paged, never scrolled
var RUN_CK_PER_MC = 2;   // Master class tests carry their last reading under them: two a page fit a 360x640 phone
function runChecksSheet(r, G) {
  var C = r.C, per = C.mc ? RUN_CK_PER_MC : RUN_CK_PER, np = Math.ceil(C.checks.length / per), pg = Math.min(r.cardPg, np - 1), tabs = [];
  for (var t = 0; t < np; t++) { var lo = t * per + 1, hi = Math.min(C.checks.length, t * per + per); tabs.push(lo === hi ? 'Test ' + lo : 'Tests ' + lo + '–' + hi); }
  var body = (np > 1 ? runTabs(tabs, pg) : '') + '<ul class="run-items">' + C.checks.map(function (ck, c) {
    if (np > 1 && (c < pg * per || c >= pg * per + per)) return '';
    var cost = (ck.dur ? runSpan(C, ck.dur) + (ck.on.length ? ' of ' + ck.on.map(function (l) { return runLaneLow(C.lanes[l].name); }).join(' and ') : '') : 'a moment') + (ck.cost ? ', $' + ck.cost : '');
    var state, ready = KR.checkReady(G, c), why = ready ? '' : runBusy(C, G, ck.on), off = ready ? '' : ' disabled title="' + esc(why) + '"', told = ready ? '' : ' <span class="muted">' + esc(why) + '</span>';
    if (C.mc) {
      // a check that may be run again: how many tries are left, and the latest reading (the rest are under Readings)
      var n = G.nk[c], under = G.ck[c] >= 0 && !G.cd[c];
      if (ck.again > 1) cost += ', up to ' + ck.again + ' times';
      state = (under ? ' <span class="chip">Under way</span>' : !G.over && n < ck.again ? ' <button class="btn small" data-act="run-check" data-c="' + c + '"' + off + '>' + (n ? 'Again' : 'Do it') + '</button>' + told : '') +
        (n ? '<br><span class="run-read">' + (ck.again > 1 ? 'Try ' + n + ': ' : '') + esc(G.seen[c]) + '</span>' : '');
    } else state = G.cd[c] ? '<br><span class="run-read">' + esc(G.seen[c]) + '</span>' : G.ck[c] >= 0 ? ' <span class="chip">Under way</span>' :
      !G.over ? ' <button class="btn small" data-act="run-check" data-c="' + c + '"' + off + '>Do it</button>' + told : '';
    return '<li><b>' + esc(ck.name) + '</b> <span class="muted">' + esc(cost) + (ck.line ? ' · ' + esc(ck.line) : '') + '</span>' + state + '</li>';
  }).join('') + '</ul>';
  return fitSheet('run-close', esc(C.words.checks), body, 'run-sheet');
}
// Master class: the repairs, each with its time and price, done or under way or ready to start.
function runFixSheet(r, G) {
  var C = r.C, body = '<ul class="run-items">' + C.steps.map(function (st, i) {
    if (!runIsFix(C, i)) return '';
    var why = G.over || KR.stepReady(G, i) ? '' : KR.whyNot(G, i);
    var state = G.en[i] >= 0 ? ' <span class="chip">Done</span>' : G.st[i] >= 0 ? ' <span class="chip">Under way</span>' :
      !G.over ? ' <button class="btn small" data-act="run-step" data-s="' + i + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>Do it</button>' + (why ? ' <span class="muted">' + esc(why) + '</span>' : '') : '';
    return '<li><b>' + esc(st.name) + '</b> <span class="muted">' + esc(runSpan(C, st.dur)) + ', $' + st.cost + (st.line ? ' · ' + esc(st.line) : '') + '</span>' + state + '</li>';
  }).join('') + '</ul>';
  return fitSheet('run-close', 'Repairs', body, 'run-sheet');
}
// Master class: every reading so far, in order, with the conditions it was taken under. Paged, never scrolled.
var RUN_READS_PER = 3;
function runReadsSheet(r, G) {
  var C = r.C, all = G.reads || [], n = Math.max(1, Math.ceil(all.length / RUN_READS_PER)), pg = Math.min(r.cardPg, n - 1), tabs = [];
  for (var i = 0; i < n; i++) { var lo = i * RUN_READS_PER + 1, hi = Math.min(all.length, i * RUN_READS_PER + RUN_READS_PER); tabs.push(n === 1 ? 'All' : lo === hi ? String(lo) : lo + '–' + hi); }
  var body = (n > 1 ? runTabs(tabs, pg) : '') + (all.length ? '<ol class="run-card run-reads" start="' + (pg * RUN_READS_PER + 1) + '">' + all.slice(pg * RUN_READS_PER, pg * RUN_READS_PER + RUN_READS_PER).map(function (x) {
    var cn = runCondNames(C, x.m);
    return '<li><span class="run-at">' + esc(KR.clock(C, x.t)) + '</span> <b>' + esc(C.checks[x.c].name) + '</b>' + (cn.length ? ' <span class="muted">(' + esc(cn.join(', ')) + ')</span>' : '') + '<br><span class="run-read">' + esc(x.r) + '</span></li>';
  }).join('') + '</ol>' : '<p class="muted">No readings yet.</p>') + '<p class="muted">Results may vary. A clean reading is not proof: test again, or under other conditions.</p>';
  return fitSheet('run-close', 'Readings', body, 'run-sheet');
}
function runMasterSheet(r) {
  var C = r.C, M = r.master, rs = KR.result(M), lines = [], nth = C.checks.map(function () { return 0; });
  M.log.forEach(function (e) {
    if (e.k === 'wait') return;
    var said = '';
    if (e.k === 'check') {
      if (C.mc) { var mine = (M.reads || []).filter(function (x) { return x.c === e.c; }); said = mine[nth[e.c]] ? mine[nth[e.c]].r : ''; nth[e.c]++; } else said = M.seen[e.c];
    }
    lines.push('<li><span class="run-at">' + esc(KR.clock(C, e.t)) + '</span> ' + (e.k === 'start' ? esc(C.steps[e.s].name) : e.k === 'fresh' ? 'Buy new: ' + esc(C.stock[e.s].name) : esc(C.checks[e.c].name) + ': <i>' + esc(said) + '</i>') + '</li>');
  });
  var pg = r.cardPg ? 1 : 0, body = runTabs(['Timeline', 'Step by step'], pg) + '<p class="muted">The same ' + (runLongClock(C) ? 'job' : 'day') + ', worked by someone who plans for every case: ' + runScore(C, rs.value) + ', done at ' + esc(KR.clock(C, M.t)) + '.</p>' +
    (pg === 0 ? runBoardHTML({ C: C }, M) : '<ol class="run-card run-master">' + lines.join('') + '</ol>');
  return fitSheet('run-close', 'The master\'s way', body, 'run-sheet run-sheet-wide');
}
SCREENS.runplay = function () {
  var r = app.run;
  if (!r || !r.G) return SCREENS.home();
  var C = r.C, G = r.G, over = G.over, grade = '<span class="chip">' + (C.grade === 6 ? 'Master class' : 'Grade ' + C.grade) + '</span>';
  var on = C.mc ? runCondNames(C, G.cond) : [];
  var h = topBar() + '<div class="run-play th th-' + esc(C.shop) + (over ? ' is-over' : '') + (C.mc ? ' run-mc' : '') + '"><div class="ticket run-ticket"><div class="ticket-top"><button class="link" data-act="run-leave">← Leave</button><span>' + (C.grade === 6 ? 'Hardest job' : 'Full job') + '</span>' + grade + '</div>' +
    '<h1>' + esc(C.title) + '</h1><p class="complaint">' + esc(C.story) + '</p>' +
    (C.mc && !over ? '<p class="run-vary">Results may vary: a clean reading is not proof.' + (on.length ? ' On now: ' + esc(on.join(', ')) + '.' : '') + '</p>' : '') +
    '<p class="run-status"><b class="run-clock">' + esc(KR.clock(C, G.t)) + '</b><span>Scored on <b>' + esc(C.goal.name.toLowerCase()) + '</b></span><span>Spent <b>$' + G.money + '</b></span></p></div>';
  h += runBoardHTML(r, G);
  if (over) h += runResultHTML(r);
  else {
    var run = KR.anyRunning(G);
    h += '<div class="run-ctl"><p class="eyebrow">Start now</p><div class="run-steps">' + runStepBtns(r, G) + '</div>' +
      (r.last.length ? '<p class="run-read" role="status">' + r.last.map(esc).join(' ') + '</p>' : '') + (r.hint ? '<p class="run-hint" role="status">Hint: ' + esc(r.hint) + '</p>' : '') +
      '<div class="actions run-tools"><button class="btn small tool" data-act="run-wait">Wait ' + esc(runSpan(C, 1)) + '</button>' +
      (run ? '<button class="btn small" data-act="run-skip">Until done</button>' : '') +
      '<button class="btn small" data-act="run-sheet" data-s="checks">' + esc(C.words.checks) + '</button>' + (C.mc ? '<button class="btn small" data-act="run-sheet" data-s="fix">Repairs</button>' : '') + (C.mc ? '<button class="btn small" data-act="run-sheet" data-s="reads">Readings' + (G.reads.length ? ' (' + G.reads.length + ')' : '') + '</button>' : '') +
      (C.stock.length ? '<button class="btn small" data-act="run-sheet" data-s="stock">' + esc(C.words.stock) + '</button>' : '') +
      '<button class="btn small" data-act="run-sheet" data-s="card">' + esc(C.words.card) + '</button>' + (C.grade < 5 ? '<button class="btn small quiet" data-act="run-hint" title="Caps this job at two stars">Hint · no third star</button>' : '') + '</div></div>';
  }
  if (r.sheet === 'card') h += runCardSheet(r);
  else if (r.sheet === 'stock') h += runStockSheet(r, G);
  else if (r.sheet === 'checks') h += runChecksSheet(r, G);
  else if (r.sheet === 'reads' && C.mc) h += runReadsSheet(r, G);
  else if (r.sheet === 'fix' && C.mc) h += runFixSheet(r, G);
  else if (r.sheet === 'master' && r.master) h += runMasterSheet(r);
  else if (r.sheet === 'lost' && G.over) h += fitSheet('run-close', 'Where it went', '<ul class="run-losses">' + r.res.res.sureLosses.map(function (l) { return '<li><b>−' + (C.goal.money ? '$' : '') + l.loss + '</b> ' + esc(l.why) + '</li>'; }).join('') + '</ul>', 'run-sheet');
  else if (r.sheet === 'how' && C.how) h += fitSheet('run-close', esc(C.how[0]), '<p>' + esc(C.how[1]) + '</p>', 'run-sheet');
  return h + '</div>';
};
