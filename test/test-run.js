/* The full-job engine (src/run.js): compile refuses what it should, play follows the rules, scoring catches luck,
   and the par search (memo, canonical order, upper bound) agrees with an independent brute-force model on hundreds
   of random small jobs. The model below shares no code with the engine: its own transition, its own scoring, every
   legal action at every point, memoised only on the whole raw state. */
'use strict';
const R = require('../src/run.js');
let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }

/* ---------- compile ---------- */
function base() {
  return { id: 'tj', shop: 'cooking', grade: 4, title: 'T', story: 'S', goal: { name: 'Taste', max: 10 }, ticks: 6,
    lanes: [{ id: 'a', name: 'A' }, { id: 'you', name: 'You' }],
    stock: [{ id: 'k', name: 'K', cost: 1, fresh: 2 }],
    steps: [{ id: 's1', name: 'One', on: ['a'], dur: 2, uses: ['k'] }, { id: 's2', name: 'Two', on: ['you'], dur: 1, after: ['s1'] }],
    rules: [{ k: 'gap', a: 's1', b: 's2', max: 0, loss: 2, why: 'w' }],
    faults: [{ id: 'bad', name: 'Bad K', k: 'bad', stock: 'k', loss: 3, why: 'w' }, { id: 'slow', name: 'Slow A', k: 'slow', lane: 'a', add: 1, why: 'w' }],
    checks: [{ id: 'c', name: 'Look', dur: 0, reads: { '': 'fine', bad: 'off' } }] };
}
ok(R.compile(base()).C, 'a good spec compiles: ' + R.compile(base()).errors.join('; '));
function refuses(mut, what) { const s = base(); mut(s); ok(!R.compile(s).C, 'refuses ' + what); }
refuses(s => { s.steps[0].after = ['s2']; }, 'steps that wait for each other');
refuses(s => { s.steps[0].on = ['nope']; }, 'a step on no lane');
refuses(s => { s.faults[0].stock = 'nope'; }, 'a fault on no stock');
refuses(s => { s.rules[0].k = 'sometime'; }, 'an unknown rule');
refuses(s => { s.rules[0].why = ''; }, 'a rule with no why');
refuses(s => { s.checks[0].reads = { '': 'x' }; }, 'a check that reads no fault');
refuses(s => { s.checks[0].reads = { bad: 'x' }; }, 'a check with no normal reading');
refuses(s => { s.ticks = 40; }, 'too many ticks');
refuses(s => { s.cases = [[]]; }, 'a single case');
refuses(s => { s.cases = [['bad'], ['bad']]; }, 'a case listed twice');
refuses(s => { s.id = '__proto__'; }, 'a bad id');
refuses(s => { s.goal = { name: 'Fees', money: true }; }, 'a money job with no fail cost');
refuses(s => { s.stock.push({ id: 'x', name: 'X', cost: 1, fresh: 1 }); }, 'stock no step uses');
refuses(s => { s.steps.forEach(st => { st.opt = true; }); }, 'a job with only optional steps');

/* ---------- play ---------- */
{
  const C = R.compile(base()).C;
  // cases: 0 none, 1 bad, 2 slow
  const G = R.newGame(C, 2);
  ok(!R.act(G, { k: 'start', s: 1 }).ok, 'a step waits for the steps it needs');
  ok(R.act(G, { k: 'start', s: 0 }).ok, 'a ready step starts');
  ok(!R.act(G, { k: 'start', s: 0 }).ok, 'a step starts once');
  R.act(G, { k: 'wait' }); R.act(G, { k: 'wait' });
  ok(G.en[0] < 0, 'a slow lane makes the step late');
  ok(G.H === 1 << 2, 'seeing it late rules out every case but the slow one (H ' + G.H + ')');
  R.act(G, { k: 'wait' });
  ok(G.en[0] === 3, 'the slow step ends a tick late');
  R.act(G, { k: 'start', s: 1 }); R.act(G, { k: 'wait' });
  ok(G.over && R.finished(G), 'the job ends when every step is done');
  const r = R.result(G);
  ok(r.q === 10 && r.sure === 10 * R.W && !r.lucky, 'a clean job scores full marks');
}
{
  // luck: case 0 (nothing wrong), never checked, never bought new: scored as if the stock had been bad
  const C = R.compile(base()).C, G = R.newGame(C, 0);
  R.act(G, { k: 'start', s: 0 }); R.act(G, { k: 'wait' }); R.act(G, { k: 'wait' }); R.act(G, { k: 'start', s: 1 }); R.act(G, { k: 'wait' });
  const r = R.result(G);
  ok(r.q === 10 && r.lucky && r.sureQ === 7, 'skipping the look is scored on the bad case (' + JSON.stringify([r.q, r.sureQ, r.lucky]) + ')');
  // the same with the look: sure
  const G2 = R.newGame(C, 0);
  R.act(G2, { k: 'check', c: 0 }); R.act(G2, { k: 'start', s: 0 }); R.act(G2, { k: 'wait' }); R.act(G2, { k: 'wait' }); R.act(G2, { k: 'start', s: 1 }); R.act(G2, { k: 'wait' });
  const r2 = R.result(G2);
  ok(r2.sureQ === 10 && !r2.lucky, 'a look that rules the bad case out makes the result sure');
}
{
  // horizon: nothing started, the clock runs out
  const C = R.compile(base()).C, G = R.newGame(C, 0);
  for (let i = 0; i < 10; i++) R.act(G, { k: 'wait' });
  ok(G.over && !R.finished(G) && R.result(G).q === 0, 'the job is over at the horizon, unfinished scores nothing');
  ok(!R.act(G, { k: 'wait' }).ok, 'nothing more after it is over');
}
{
  // words
  const C = R.compile(Object.assign(base(), { time: { step: 5, unit: 'min', start: 1110 } })).C;
  ok(R.clock(C, 0) === '6:30 pm' && R.clock(C, 6) === '7:00 pm', 'the clock reads like a clock (' + R.clock(C, 6) + ')');
  ok(R.span(C, 2) === '10 min', 'a span in minutes');
  const L = R.compile(Object.assign(base(), { time: { step: 2, unit: 'hour', start: 360 } })).C;
  ok(R.clock(L, 0) === '6:00 am' && R.clock(L, 8) === '10:00 pm' && R.clock(L, 9) === '12:00 am next day' && R.clock(L, 11) === '4:00 am next day' && R.clock(L, 24) === '6:00 am, day 3', 'past midnight the clock names the day (' + R.clock(L, 11) + ')');
}
{
  // a gap rule whose late step is optional is not lost when its window passes: the step can still be left out
  const C = R.compile({ id: 'x-optgap', shop: 'engines', grade: 4, title: 'T', story: 'S', goal: { name: 'Q', max: 10 }, time: { step: 5, unit: 'min', start: 480 }, ticks: 12,
    lanes: [{ id: 'you', name: 'You' }, { id: 'oven', name: 'Oven' }], stock: [{ id: 'k', name: 'K', cost: 0, fresh: 5 }],
    steps: [{ id: 'a', name: 'A', on: ['you'], dur: 1, uses: ['k'] }, { id: 'd', name: 'D', on: ['you'], dur: 1, after: ['a'] }, { id: 'c', name: 'C', on: ['oven'], dur: 4, after: ['a'] },
      { id: 'b', name: 'B', on: ['you'], dur: 1, after: ['d'], opt: true }],
    rules: [{ k: 'gap', a: 'a', b: 'b', max: 0, loss: 5, why: 'w' }],
    faults: [{ id: 'f', name: 'F', k: 'bad', stock: 'k', loss: 5, why: 'w' }],
    checks: [{ id: 'look', name: 'Look', dur: 0, cost: 0, reads: { '': 'ok', f: 'bad' } }] }).C;
  const p = C ? R.par(C) : { value: -1 };
  ok(!!C && p.exact && p.value === 10 * R.W - 5, 'par does not charge a rule an optional step never has to break (' + p.value + ')');
}

/* ---------- the independent model ---------- */
function brute(C) {
  const nS = C.steps.length, nC = C.checks.length, nK = C.stock.length, memo = new Map();
  const slowOf = h => { const a = C.lanes.map(() => 0); C.cases[h].forEach(f => { const F = C.faults[f]; if (F.k === 'slow') a[F.lane] += F.add; }); return a; };
  const dur = (i, h) => C.steps[i].dur + C.steps[i].on.reduce((s, l) => s + slowOf(h)[l], 0);
  const read = (c, h) => { for (const f of C.cases[h]) if (C.checks[c].reads[f] !== undefined) return C.checks[c].reads[f]; return C.checks[c].normal; };
  function done(s) { return C.steps.every((st, i) => st.opt || s.en[i] >= 0); }
  function busy(s, l) {
    for (let i = 0; i < nS; i++) if (s.st[i] >= 0 && s.en[i] < 0 && C.steps[i].on.includes(l)) return true;
    for (let c = 0; c < nC; c++) if (s.ck[c] >= 0 && !s.cd[c] && C.checks[c].on.includes(l)) return true;
    return false;
  }
  function score(s, h) {
    let loss = 0;
    if (!done(s)) loss += C.goal.money ? C.goal.fail : C.goal.max;
    for (const r of C.rules) {
      const sa = s.st[r.a], ea = s.en[r.a], sb = r.b >= 0 ? s.st[r.b] : -1, eb = r.b >= 0 ? s.en[r.b] : -1;
      let bad = false;
      if (r.k === 'gap') bad = sb >= 0 && ea >= 0 && sb - ea > r.max;
      if (r.k === 'together') bad = ea >= 0 && eb >= 0 && Math.abs(ea - eb) > r.max;
      if (r.k === 'by') bad = !(ea >= 0 && ea <= r.t);
      if (r.k === 'first') bad = sb >= 0 && !(ea >= 0 && ea <= sb);
      if (bad) loss += r.loss;
    }
    for (const f of C.cases[h]) { const F = C.faults[f]; if (F.k === 'bad' && s.dirty.includes(F.stock)) loss += F.loss; }
    return (C.goal.money ? -loss : Math.max(0, C.goal.max - loss)) * C.W;
  }
  function V(s) {
    const key = JSON.stringify(s);
    if (memo.has(key)) return memo.get(key);
    let out;
    if (s.over) out = Math.min(...s.H.map(h => score(s, h))) - s.money;
    else {
      out = -Infinity;
      const opts = [];
      C.steps.forEach((st, i) => { if (s.st[i] < 0 && st.after.every(j => s.en[j] >= 0) && st.on.every(l => !busy(s, l))) opts.push(['start', i]); });
      C.checks.forEach((ck, c) => { if (s.ck[c] < 0 && ck.on.every(l => !busy(s, l))) opts.push(['check', c]); });
      C.stock.forEach((k, i) => { if (!s.rep.includes(i)) opts.push(['fresh', i]); });
      if (s.t < C.ticks) opts.push(['wait']);
      for (const o of opts) {
        // each case gives a next state and what is seen; group cases by what they see
        const groups = new Map();
        for (const h of s.H) {
          const n = JSON.parse(JSON.stringify(s)); let seen = '';
          if (o[0] === 'start') { n.st[o[1]] = n.t; C.steps[o[1]].uses.forEach(k => { if (!n.rep.includes(k) && !n.dirty.includes(k)) n.dirty.push(k); }); n.dirty.sort(); }
          if (o[0] === 'fresh') { n.rep.push(o[1]); n.rep.sort(); n.money += C.stock[o[1]].fresh; }
          if (o[0] === 'check') { n.ck[o[1]] = n.t; n.money += C.checks[o[1]].cost; if (C.checks[o[1]].dur === 0) { n.cd[o[1]] = 1; seen = read(o[1], h); } }
          if (o[0] === 'wait') {
            n.t++;
            for (let i = 0; i < nS; i++) if (n.st[i] >= 0 && n.en[i] < 0 && n.t - n.st[i] >= dur(i, h)) { n.en[i] = n.t; seen += 'e' + i; }
            for (let c = 0; c < nC; c++) if (n.ck[c] >= 0 && !n.cd[c] && n.t - n.ck[c] >= C.checks[c].dur) { n.cd[c] = 1; seen += '|' + read(c, h); }
          }
          if (done(n) || n.t >= C.ticks) n.over = true;
          const k = seen + '#' + JSON.stringify([n.st, n.en, n.ck, n.cd]);
          if (!groups.has(k)) groups.set(k, { n, H: [] });
          groups.get(k).H.push(h);
        }
        let worst = Infinity;
        for (const g of groups.values()) { g.n.H = g.H; const v = V(g.n); if (v < worst) worst = v; }
        if (worst > out) out = worst;
      }
    }
    memo.set(key, out);
    return out;
  }
  return V({ t: 0, st: Array(nS).fill(-1), en: Array(nS).fill(-1), ck: Array(nC).fill(-1), cd: Array(nC).fill(0), rep: [], dirty: [], money: 0, H: C.cases.map((c, h) => h), over: false });
}
// A small random job, seeded.
function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function randJob(seed) {
  const r = rng(seed), pick = a => a[Math.floor(r() * a.length)], n = 2 + Math.floor(r() * 2), money = r() < 0.25;
  const lanes = [{ id: 'a', name: 'A' }, { id: 'you', name: 'You' }];
  const stock = [{ id: 'k0', name: 'K0', cost: 1, fresh: 1 + Math.floor(r() * 3) }, { id: 'k1', name: 'K1', cost: 1, fresh: 1 + Math.floor(r() * 3) }];
  const steps = [];
  for (let i = 0; i < n; i++) {
    const on = pick([['a'], ['you'], ['a', 'you'], []]), st = { id: 's' + i, name: 'S' + i, on, dur: 1 + Math.floor(r() * 2), uses: [] };
    if (i > 0 && r() < 0.6) st.after = ['s' + Math.floor(r() * i)];
    steps.push(st);
  }
  steps[0].uses = ['k0']; steps[n - 1].uses.push('k1');
  const rules = [];
  const kinds = ['gap', 'together', 'by', 'first'];
  for (let i = 0; i < 1 + Math.floor(r() * 2); i++) {
    const k = pick(kinds), a = Math.floor(r() * n); let b = Math.floor(r() * n); if (b === a) b = (a + 1) % n;
    rules.push({ k, a: 's' + a, b: 's' + b, max: Math.floor(r() * 2), t: 2 + Math.floor(r() * 3), loss: 1 + Math.floor(r() * 4), why: 'w' });
  }
  const faults = [{ id: 'f0', name: 'F0', k: 'bad', stock: pick(['k0', 'k1']), loss: 1 + Math.floor(r() * 5), why: 'w' }, { id: 'f1', name: 'F1', k: 'slow', lane: pick(['a', 'you']), add: 1, why: 'w' }];
  const checks = [{ id: 'c0', name: 'C0', dur: pick([0, 1]), cost: Math.floor(r() * 2), reads: { '': 'n', f0: 'x' } }];
  if (r() < 0.5) checks.push({ id: 'c1', name: 'C1', dur: pick([0, 1]), on: pick([['a'], ['you'], []]), cost: 0, reads: { '': 'n', f1: 'y', f0: r() < 0.5 ? 'y' : 'n' } });
  const spec = { id: 'rj', shop: 'x', grade: 4, title: 'T', story: 'S', goal: money ? { name: 'Fees', money: true, fail: 20 } : { name: 'Q', max: 8 }, ticks: 4 + Math.floor(r() * 2),
    lanes, stock, steps, rules, faults, checks };
  if (r() < 0.4) spec.cases = [[], ['f0'], ['f1'], ['f0', 'f1']];
  return spec;
}
let compared = 0, t0 = Date.now();
for (let seed = 1; seed <= 240; seed++) {
  const cr = R.compile(randJob(seed));
  if (!cr.C) continue;
  const p = R.par(cr.C, 2e6), b = brute(cr.C);
  compared++;
  ok(p.exact && p.value === b, 'seed ' + seed + ': engine par ' + p.value + ' = model ' + b);
  // the master, played for each case, never scores below par on its sure result
  if (seed % 10 === 0) cr.C.cases.forEach((c, h) => { const G = R.master(cr.C, h); ok(R.result(G).sure >= p.value, 'seed ' + seed + ' case ' + h + ': the master is sure of par'); });
}
ok(compared > 180, 'compared ' + compared + ' random jobs');
console.log('  compared ' + compared + ' random jobs with the model in ' + (Date.now() - t0) + ' ms');

/* ---------- hints ---------- */
{
  const C = R.compile(base()).C, G = R.newGame(C, 1), b = R.best(G);
  ok(b && b.value === R.par(C).value, 'the hint at the start is worth par');
}
/* ---------- stars against par ---------- */
{
  // A goal job: three at par, two within two points of it, one for anything else that scored, none for no points.
  const W = R.W, Cq = { goal: { name: 'Taste', max: 10 }, W: W }, par = 10 * W - 3;      // par: 10 of 10, $3 spent
  ok(R.stars(Cq, par, par, false) === 3 && R.stars(Cq, par + 1, par, false) === 3, 'at par or better: three stars');
  ok(R.stars(Cq, par - 1, par, false) === 2, 'a dollar more than par: two stars');
  ok(R.stars(Cq, 8 * W - 40, par, false) === 2, 'two points under par: two stars');
  ok(R.stars(Cq, 7 * W, par, false) === 1 && R.stars(Cq, 7 * W - 40, par, false) === 1, 'three points under par: one star');
  ok(R.stars(Cq, W - 90, par, false) === 1, 'one point left: one star');
  ok(R.stars(Cq, 0, par, false) === 0 && R.stars(Cq, -40, par, false) === 0, 'no points: no stars');
  ok(R.stars(Cq, W, 2 * W, false) === 2 && R.stars(Cq, 0, 2 * W, false) === 0, 'a low par: within two points still needs a point');
  ok(R.stars(Cq, par, par, true) === 2 && R.stars(Cq, 8 * W, par, true) === 2 && R.stars(Cq, 7 * W, par, true) === 1 && R.stars(Cq, 0, par, true) === 0, 'a hint takes the third star and no other');
  // A money job (a value is minus the dollars lost): three at par, two within a quarter and $10 of it, none at the fail cost.
  const Cm = { goal: { name: 'Fees', money: true, fail: 500 }, W: W };
  ok(R.stars(Cm, -100, -100, false) === 3 && R.stars(Cm, -90, -100, false) === 3, 'money: at par or better, three stars');
  ok(R.stars(Cm, -101, -100, false) === 2 && R.stars(Cm, -135, -100, false) === 2, 'money: within a quarter and $10 of par, two stars');
  ok(R.stars(Cm, -136, -100, false) === 1 && R.stars(Cm, -499, -100, false) === 1, 'money: further off, one star');
  ok(R.stars(Cm, -500, -100, false) === 0 && R.stars(Cm, -900, -100, false) === 0, 'money: the fail cost or worse, no stars');
  ok(R.stars(Cm, -100, -100, true) === 2 && R.stars(Cm, -500, -100, true) === 0, 'money: a hint takes the third star and no other');
  ok(JSON.stringify(R.split(Cq, par)) === JSON.stringify({ q: 10, money: 3 }) && JSON.stringify(R.split(Cm, -135)) === JSON.stringify({ q: 0, money: 135 }), 'a value splits into points and dollars');
}
console.log('test-run: ' + checks + ' checks' + (fails ? ', ' + fails + ' failed' : ', all passed'));
process.exit(fails ? 1 : 0);
