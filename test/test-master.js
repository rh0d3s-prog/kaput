/* Master class engine rules (src/run.js, docs/design-master-class.md): conditions, causes that show only under a
   condition and from a try on, tests run again, watches, step costs, and the comeback when a cause is not fixed.
   Readings are checked against an independent model that follows the game's log, not the engine's own state. */
'use strict';
const R = require('../src/run.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'runs');
fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => require(path.join(dir, f)));
let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
function rnd(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// A small job that uses every feature: a step that heats, one that cools, a cause that shows hot from try 1 or 2,
// a cause that shows any time, a test run again, a watch, and a hand-back.
const MOWER = {
  id: 'fj-tm-mower', shop: 'engines', grade: 6, title: 'Dies when hot', story: 'Runs, then quits, then starts again next day.',
  goal: { name: 'Customer', max: 10 }, time: { step: 10, unit: 'min', start: 480 }, ticks: 12,
  lanes: [{ id: 'you', name: 'Your hands' }, { id: 'eng', name: 'Engine' }],
  conds: [{ id: 'hot', name: 'Hot' }],
  stock: [],
  steps: [
    { id: 'run', name: 'Run it hard', on: ['eng'], dur: 2, opt: true, sets: ['hot'] },
    { id: 'cool', name: 'Let it cool', on: [], dur: 2, opt: true, clears: ['hot'] },
    { id: 'coil', name: 'Fit a new coil', on: ['you'], dur: 1, opt: true, cost: 40 },
    { id: 'plug', name: 'Fit a new plug', on: ['you'], dur: 1, opt: true, cost: 5 },
    { id: 'back', name: 'Hand it back', on: ['you'], dur: 1 }
  ],
  rules: [],
  faults: [
    { id: 'coilf', name: 'Coil fails hot', k: 'cause', when: ['hot'], tries: 2, fix: ['coil'], loss: 8, why: 'It quits again.' },
    { id: 'plugf', name: 'Fouled plug', k: 'cause', fix: ['plug'], loss: 8, why: 'It misfires again.' },
    { id: 'gapf', name: 'Gap set wide', k: 'cause', fix: ['coil', 'plug'], loss: 3, why: 'Either part comes with a set gap.' }
  ],
  cases: [['coilf'], ['plugf'], ['gapf']],
  checks: [
    { id: 'spark', name: 'Spark test', dur: 1, cost: 2, again: 3, reads: { '': 'Strong blue spark.', coilf: 'No spark.', plugf: 'Weak orange spark.', gapf: 'Weak orange spark.' } },
    { id: 'log', name: 'Leave a logger on', on: ['eng'], dur: 3, cost: 4, watch: true, reads: { '': 'Steady the whole time.', coilf: 'Spark drops out for seconds.' } },
    { id: 'look', name: 'Pull and read the plug', dur: 0, cost: 0, reads: { '': 'Clean, tan tip.', plugf: 'Black, wet tip.' } }
  ]
};

// compile
{
  const c = R.compile(MOWER);
  ok(!!c.C, 'the mower job compiles: ' + c.errors.join('; '));
  const C = c.C;
  ok(C.mc, 'a job with conditions and causes is Master class');
  ok(C.cases.length === 4, 'the hot coil case splits in two by try, the others stay one (' + C.cases.length + ')');
  ok(C.vari.filter(v => v[0] > 0).map(v => v[0]).join() === '1,2', 'the coil case shows from try 1 or from try 2');
  ok(C.grade === 6, 'grade 6 is allowed');
}
function bad(mut, why) {
  const s = JSON.parse(JSON.stringify(MOWER)); mut(s);
  const c = R.compile(s);
  ok(!c.C, 'refused: ' + why);
}
bad(s => { delete s.faults[0].fix; }, 'a cause with no fix');
bad(s => { s.faults[0].fix = ['nope']; }, 'a fix that names no step');
bad(s => { s.faults[0].when = ['cold']; }, 'a condition that does not exist');
bad(s => { s.faults[0].tries = 4; }, 'more than three tries');
bad(s => { s.checks[2].again = 2; }, 'a zero-time test run again');
bad(s => { s.steps[0].clears = ['hot']; }, 'a step that sets and clears the same condition');
bad(s => { s.faults.push({ id: 'x', name: 'X', k: 'bad', stock: 'y', loss: 1, when: ['hot'] }); }, 'when on a fault that is not a cause');
bad(s => { s.faults.forEach(f => { f.k = 'cause'; f.tries = 3; f.when = ['hot']; f.fix = ['coil']; f.loss = 1; }); s.cases = [['coilf', 'plugf', 'gapf']]; }, 'too many cases once split by try (27)');
// a job with no Master class field is not Master class
{
  const j = R.jobs().find(x => x.C.grade === 4);
  ok(j && !j.C.mc && j.C.conds.length === 0, 'a grade 4 job has no Master class features');
}

// The independent model: from the log alone, what each test should read in case h.
function model(C, h, G, upto) {
  // replay the log: conditions change when steps end; the engine's end times are G.en (a step's end is a fact of the
  // timeline, the same in every case of this job, so reading it is fair)
  const reads = [];
  const tries = C.checks.map(() => []);
  const log = G.log.slice(0, upto);
  const checkStarts = log.filter(e => e.k === 'check');
  let cond = 0;
  const ends = [];
  C.steps.forEach((st, i) => { if (G.en[i] >= 0) ends.push({ t: G.en[i], i }); });
  ends.sort((a, b) => a.t - b.t);
  function condAt(t) {   // conditions on at tick t, after every step that ended by t
    let m = 0;
    ends.forEach(e => { if (e.t <= t) m = (m | C.steps[e.i].sets) & ~C.steps[e.i].clears; });
    return m;
  }
  // readings come in the order tests finish: at one tick, timed tests (in list order) before zero-time ones (in the order done)
  const order = checkStarts.map((e, i) => ({ e, i, end: e.t + C.checks[e.c].dur, zero: C.checks[e.c].dur === 0 }));
  order.sort((x, y) => x.end - y.end || (x.zero - y.zero) || (x.zero ? x.i - y.i : x.e.c - y.e.c));
  order.map(o => o.e).forEach(e => {
    const ck = C.checks[e.c], m = condAt(e.t) | ck.adds, tEnd = e.t + ck.dur;
    let r = ck.normal;
    for (const f of C.cases[h]) {
      if (ck.reads[f] === undefined) continue;
      const F = C.faults[f];
      if (F.k === 'cause') {
        const fixedBy = F.fix.some(s => G.en[s] >= 0 && G.en[s] <= tEnd);
        if (fixedBy || (m & F.when) !== F.when) continue;
        if (!ck.watch) {
          let n = 1;
          C.checks.forEach((k2, c2) => { if (k2.reads[f] !== undefined && !k2.watch) tries[c2].forEach(x => { if ((x.m & F.when) === F.when && x.end <= tEnd) n++; }); });
          if (n < C.vari[h][f]) continue;
        }
      }
      r = ck.reads[f]; break;
    }
    tries[e.c].push({ m, end: tEnd });
    reads.push({ c: e.c, r, end: tEnd });
  });
  return { reads, cond: condAt(G.t) };
}

// random games: the engine's readings match the model's, in order
function playRandom(C, seed, n) {
  const r = rnd(seed);
  let games = 0;
  for (let g = 0; g < n; g++) {
    const h = Math.floor(r() * C.cases.length), G = R.newGame(C, h);
    let guard = 0;
    while (!G.over && guard++ < 100) {
      const acts = R.actions(G, false);
      if (!acts.length) break;
      const a = acts[Math.floor(r() * acts.length)];
      R.act(G, a);
    }
    games++;
    const m = model(C, h, G, G.log.length);
    const mine = m.reads.filter(x => x.end <= G.t);
    ok(mine.length === G.reads.length, C.id + ' g' + g + ': as many readings as tests finished (' + mine.length + ' / ' + G.reads.length + ')');
    mine.forEach((x, i) => ok(G.reads[i] && G.reads[i].c === x.c && G.reads[i].r === x.r, C.id + ' g' + g + ' reading ' + i + ': model says "' + x.r + '", engine "' + (G.reads[i] && G.reads[i].r) + '"'));
    ok(m.cond === G.cond, C.id + ' g' + g + ': conditions agree');
    ok((G.H >> h) & 1, C.id + ' g' + g + ': the true case is never ruled out');
  }
  return games;
}
const Cm = R.compile(MOWER).C;
const Ccan = R.find('fj-au-canbus').C;
playRandom(Cm, 11, 300);
playRandom(Ccan, 12, 300);

// the coil case, try 2: one hot spark test reads clean, the second shows it
{
  const h = Cm.cases.findIndex((c, i) => c[0] === 0 && Cm.vari[i][0] === 2), G = R.newGame(Cm, h);
  R.act(G, { k: 'start', s: 0 });
  R.act(G, { k: 'wait' }); R.act(G, { k: 'wait' });
  ok(G.cond === 1, 'running it hard turns on hot');
  R.act(G, { k: 'check', c: 0 }); R.act(G, { k: 'wait' });
  ok(G.reads[0].r === 'Strong blue spark.', 'first hot spark test: clean (try 2 case)');
  ok(R.checkReady(G, 0), 'the spark test can be run again');
  R.act(G, { k: 'check', c: 0 }); R.act(G, { k: 'wait' });
  ok(G.reads[1].r === 'No spark.', 'second hot spark test: it shows');
  ok(G.nk[0] === 2, 'two tries counted');
  // fix and prove
  R.act(G, { k: 'start', s: 2 }); R.act(G, { k: 'wait' });
  ok(G.money === 2 + 2 + 40, 'the coil cost is paid when the step starts');
  R.act(G, { k: 'check', c: 0 }); R.act(G, { k: 'wait' });
  ok(G.reads[2].r === 'Strong blue spark.', 'after the fix, the hot spark test reads clean');
  ok(!R.checkReady(G, 0), 'three tries and no more');
  R.act(G, { k: 'start', s: 4 }); R.act(G, { k: 'wait' });
  ok(G.over, 'handing it back ends the job');
  ok(R.losses(G, h).length === 0, 'fixed: nothing comes back');
}
// handing back unfixed: the cause comes back, in every case it is in
{
  const G = R.newGame(Cm, 0);
  R.act(G, { k: 'start', s: 4 }); R.act(G, { k: 'wait' });
  ok(G.over, 'over at once');
  Cm.cases.forEach((c, h) => { const l = R.losses(G, h); ok(l.some(x => x.k === 'back'), 'case ' + h + ': unfixed comes back'); });
}
// one fix step covers a cause with two fixes
{
  const h = Cm.cases.findIndex(c => c[0] === 2), G = R.newGame(Cm, h);
  R.act(G, { k: 'start', s: 3 }); R.act(G, { k: 'wait' });
  R.act(G, { k: 'start', s: 4 }); R.act(G, { k: 'wait' });
  ok(R.losses(G, h).every(x => x.k !== 'back'), 'the gap is fixed by a new plug as well as a coil');
}
// a watch catches the hot coil whatever its try, and only hot
{
  const h = Cm.cases.findIndex((c, i) => c[0] === 0 && Cm.vari[i][0] === 2), G = R.newGame(Cm, h);
  R.act(G, { k: 'check', c: 1 }); for (let i = 0; i < 3; i++) R.act(G, { k: 'wait' });
  ok(G.reads[0].r === 'Steady the whole time.', 'a cold watch sees nothing');
  const G2 = R.newGame(Cm, h);
  R.act(G2, { k: 'start', s: 0 }); R.act(G2, { k: 'wait' }); R.act(G2, { k: 'wait' });
  R.act(G2, { k: 'check', c: 1 }); for (let i = 0; i < 3; i++) R.act(G2, { k: 'wait' });
  ok(G2.reads[0].r === 'Spark drops out for seconds.', 'a hot watch catches it on its first try');
}

// par: exact, beats a blind plan, the master is sure of it in every case, quick
for (const spec of [MOWER, R.find('fj-au-canbus').spec]) {
  const t0 = Date.now(), v = R.validate(spec), ms = Date.now() - t0;
  ok(v.ok, spec.id + ' validates: ' + v.errors.join('; '));
  ok(v.exact, spec.id + ': par is exact');
  ok(v.blind < v.par, spec.id + ': a blind plan is worse than par');
  ok(ms < 10000, spec.id + ': validates in ' + ms + ' ms');
  const C = v.C;
  C.cases.forEach((c, h) => {
    const G = R.master(C, h), res = R.result(G);
    ok(res.sure >= v.par, spec.id + ' case ' + h + ': the master is sure of par');
    ok(res.losses.every(l => l.k !== 'back'), spec.id + ' case ' + h + ': the master fixes it');
  });
}
// the CAN job: a hasty plan (one clean press, then hand back) is scored on the case it skipped
{
  const C = Ccan, h = C.cases.findIndex((c, i) => C.faults[c[0]].id === 'dashw' && C.vari[i][c[0]] === 2), G = R.newGame(C, h);
  const press = C.checks.findIndex(k => k.id === 'press'), dash = C.steps.findIndex(s => s.id === 'dash'), back = C.steps.findIndex(s => s.id === 'back');
  R.act(G, { k: 'check', c: press }); R.act(G, { k: 'wait' });
  ok(/Clean/.test(G.reads[0].r), 'CAN, rubbed wire from try 2: the first press reads clean');
  R.act(G, { k: 'start', s: back }); R.act(G, { k: 'wait' });
  const res = R.result(G);
  ok(res.sureLosses.some(l => l.k === 'back'), 'handing back after one clean press: scored as a comeback');
  // the swapper: a new door module first, as the last shop did
  const G2 = R.newGame(C, h), door = C.steps.findIndex(s => s.id === 'door');
  R.act(G2, { k: 'start', s: door }); R.act(G2, { k: 'wait' }); R.act(G2, { k: 'wait' });
  R.act(G2, { k: 'start', s: back }); R.act(G2, { k: 'wait' });
  ok(R.result(G2).losses.some(l => l.k === 'back'), 'swapping the door module leaves the wire: it comes back');
  ok(dash >= 0, 'the dash repair exists');
}
console.log('test-master: ' + checks + ' checks' + (fails ? ', ' + fails + ' failed' : ', all passed'));
process.exit(fails ? 1 : 0);
