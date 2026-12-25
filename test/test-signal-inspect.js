/* Inspections (rig.inspect) and time limits (rig.limit): jobs where nothing may be wrong, against the clock.
   Checked here: healthy and faulty inspection rigs played to every verdict (cleared, cleared-hunch, missed,
   false-alarm, and the old ones on a faulty rig) with score, stars and bill; the fairness refusals (a fault that never
   shows, a limit below what a full check needs, kills on a healthy rig, a bad limit); par and parBill with the no-fault
   hypothesis against an independent minimax that shares no code with the engine (the brute-force rules of
   test-signal-bill.js, written again, with no-fault and the signoff added); time limits refusing actions, canAfford and
   timeLeft; sanitize2 and the share codes; the words; and generate2(seed, level, { inspect: true }) on 300 seeds per
   level: deterministic, fair, its limit, the share of healthy rigs and of quiet faults, timing.
   The compatibility with the engine before inspections is test/compat-inspect.js (it needs git). */
'use strict';
const S = require('../src/signal.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = x => JSON.parse(JSON.stringify(x));

/* ---------- the rules, again (as test-signal-bill.js writes them), with no-fault ---------- */
const RATE = 90, TIME = { meter: 2, scope: 5, flip: 1, reach: 5 }, OPEN = 10;
const FIX = { supply: [15, 40], clock: [15, 40], wire: [10, 5], switch: [10, 15], fuse: [2, 2], regulator: [15, 40], buffer: [15, 40],
  filter: [15, 30], divider: [15, 30], and: [10, 20], or: [10, 20], not: [10, 15], load: [20, 60], meter: [10, 35], limit: [10, 25], sensor: [10, 30] };
const whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
function costsOf(rig) {
  const rate = rig.shop && whole(rig.shop.rate, 1, 1000) ? rig.shop.rate : RATE, t = rig.time || {}, time = {};
  for (const k of Object.keys(TIME)) time[k] = whole(t[k], k === 'reach' ? 0 : 1, 120) ? t[k] : TIME[k];
  const fix = rig.parts.map(p => { const f = p.fix || {}; return [whole(f.min, 0, 600) ? f.min : FIX[p.t][0], whole(f.usd, 0, 100000) ? f.usd : FIX[p.t][1]]; });
  const open = (rig.modules || []).map(m => (m.open && whole(m.open.min, 1, 600) ? m.open.min : OPEN));
  return { rate, time, fix, open };
}
const NONE = { l: 0, s: 'steady' };
const sig = (l, s) => (l <= 0 ? NONE : { l: Math.min(3, l), s });
const BAD = ['steady', 'clock', 'slow', 'rounded', 'noisy', 'gappy'];
const worst = (a, b) => (BAD.indexOf(a) > BAD.indexOf(b) ? a : b);
const SHAPE_NO = { steady: 0, clock: 1, rounded: 2, noisy: 3, gappy: 4, slow: 5 };
const num = x => (x.l === 0 ? 0 : x.l * 8 + SHAPE_NO[x.s]);
const coarseOf = x => (x.l === 0 ? 'none' : x.l + (x.s === 'steady' ? 's' : 'f'));
function transfer(t, A, B, on, setting) {
  if (t === 'limit') return A.l > setting ? sig(A.l, 'gappy') : A;
  if (t === 'sensor') return sig(A.l, 'steady');
  if (t === 'supply') return sig(2, 'steady');
  if (t === 'clock') return sig(2, 'clock');
  if (t === 'wire' || t === 'fuse' || t === 'load' || t === 'meter') return A;
  if (t === 'switch') return on ? A : NONE;
  if (t === 'not') return A.l === 0 ? sig(2, 'steady') : NONE;
  if (A.l === 0 && t !== 'or') return NONE;
  if (t === 'regulator') return sig(2, A.s === 'noisy' ? 'steady' : A.s);
  if (t === 'buffer') return sig(2, A.s);
  if (t === 'filter') return sig(A.l, A.s === 'noisy' ? 'steady' : A.s === 'clock' ? 'rounded' : A.s);
  if (t === 'divider') return sig(A.l, A.s === 'clock' || A.s === 'rounded' ? 'slow' : A.s);
  if (t === 'and') {
    if (B.l === 0) return NONE;
    const l = Math.min(A.l, B.l);
    if (A.s === 'steady') return sig(l, B.s);
    if (B.s === 'steady') return sig(l, A.s);
    return sig(l, worst(A.s, B.s));
  }
  if (t === 'or') {
    if (A.l === 0 && B.l === 0) return NONE;
    if (A.l > B.l) return A;
    if (B.l > A.l) return B;
    return sig(A.l, worst(A.s, B.s));
  }
  throw new Error('unknown type ' + t);
}
const VALID = {
  dead: () => true,
  stuck: t => ['switch', 'buffer', 'regulator', 'and', 'or', 'not', 'divider'].includes(t),
  weak: t => ['supply', 'clock', 'wire', 'regulator', 'buffer'].includes(t),
  noisy: t => ['supply', 'regulator', 'filter', 'wire'].includes(t),
  gappy: t => ['wire', 'switch', 'fuse'].includes(t),
  rounded: t => ['buffer', 'wire', 'filter'].includes(t),
  slow: t => t === 'clock',
  short: t => ['load', 'buffer', 'regulator', 'filter', 'wire'].includes(t),
  high: (t, ext) => t === 'sensor' || (ext && ['supply', 'regulator', 'buffer', 'wire'].includes(t)),
  trips: t => t === 'limit',
  drift: t => t === 'sensor'
};
const MODE_NAMES = ['dead', 'stuck', 'weak', 'noisy', 'gappy', 'rounded', 'slow', 'short', 'high', 'trips', 'drift'];
const isExt = rig => !!rig.modes2 || rig.parts.some(p => p.t === 'limit' || p.t === 'sensor');
function broken(mode, X) {
  if (mode === 'trips') return X;
  if (mode === 'dead' || mode === 'short') return NONE;
  if (mode === 'high') return X.l === 0 ? NONE : sig(Math.min(3, X.l + 1), X.s);
  if (mode === 'drift') return X.l <= 1 ? NONE : sig(X.l - 1, X.s);
  if (mode === 'stuck') return sig(2, 'steady');
  if (X.l === 0) return NONE;
  if (mode === 'weak') return sig(Math.max(1, X.l - 1), X.s);
  if (mode === 'noisy') return sig(X.l, 'noisy');
  if (mode === 'gappy') return sig(X.l, 'gappy');
  if (mode === 'rounded') return X.s === 'clock' ? sig(X.l, 'rounded') : X;
  if (mode === 'slow') return X.s === 'clock' ? sig(X.l, 'slow') : X;
}
function run(rig, pos, fault) {
  const P = rig.parts, out = new Array(P.length);
  const idx = P.map((_, i) => i).sort((a, b) => P[a].x - P[b].x || a - b);
  const pulled = fault && fault.mode === 'short' ? P[fault.p].i[0] : -1;
  for (const i of idx) {
    const p = P[i];
    const setting = (p.max === undefined ? 2 : p.max) - (fault && fault.p === i && fault.mode === 'trips' ? 1 : 0);
    let o = transfer(p.t, p.i.length ? out[p.i[0]] : NONE, p.i.length > 1 ? out[p.i[1]] : NONE, p.t === 'switch' ? pos[i] : 0, setting);
    if (fault && fault.p === i) o = broken(fault.mode, o);
    if (i === pulled) o = o.l <= 1 ? NONE : sig(o.l - 1, o.s);
    out[i] = o;
  }
  return out;
}
const isOutput = t => t === 'load' || t === 'meter';
// The world: every fault that changes something somewhere, and, in an inspection, no-fault (p -1), last.
function world(rig) {
  const P = rig.parts, switches = P.map((p, i) => (p.t === 'switch' ? i : -1)).filter(i => i >= 0);
  const settings = [];
  for (let c = 0; c < 1 << switches.length; c++) { const pos = {}; switches.forEach((s, b) => { pos[s] = (c >> b) & 1; }); settings.push(pos); }
  const healthy = settings.map(pos => run(rig, pos, null)), ext = isExt(rig), faults = [], sims = [];
  P.forEach((p, i) => MODE_NAMES.forEach((m, mi) => {
    if (!VALID[m](p.t, ext)) return;
    const s = settings.map(pos => run(rig, pos, { p: i, mode: m }));
    if (s.every((row, c) => row.every((x, j) => num(x) === num(healthy[c][j])))) return;   // changes nothing: no fault
    faults.push({ p: i, mode: m, mi }); sims.push(s);
  }));
  if (rig.inspect) { faults.push({ p: -1, mode: 'none', mi: -1 }); sims.push(healthy); }
  const RM = rig.modules || [], parentOf = RM.map((_, k) => RM.findIndex(o => (o.sub || []).includes(k)));
  const holds = k => RM[k].parts.concat(...(RM[k].sub || []).map(holds));
  const mods = RM.map((m, k) => {
    const inside = new Set(holds(k)), portSet = new Set();
    for (const q of inside) {
      if (isOutput(P[q].t)) portSet.add(q);
      P.forEach((r, j) => { if (!inside.has(j) && r.i.includes(q)) portSet.add(q); });
    }
    const around = [];
    let a = parentOf[k];
    while (a >= 0) { around.push(a); a = parentOf[a]; }
    return { inside, ports: portSet, parent: parentOf[k], around };
  });
  return { switches, settings, faults, sims, mods };
}
const cfgOf = (W, pos) => W.switches.reduce((c, s, b) => c | (pos[s] << b), 0);
function canProbe(rig, W, open, p) {
  if (rig.parts[p].s && !isOutput(rig.parts[p].t)) return false;
  const around = W.mods.map((m, k) => k).filter(k => W.mods[k].inside.has(p));
  if (around.every(k => open.has(k))) return true;
  return around.some(k => W.mods[k].ports.has(p) && W.mods[k].around.every(a => open.has(a)));
}
const canFix = (W, open, p) => W.mods.every((m, k) => open.has(k) || !m.inside.has(p));
const canReach = (W, open, m) => W.mods[m].parent < 0 || open.has(W.mods[m].parent);
function view(rig, W, sim, cfg, metered, scoped) {
  const v = [];
  rig.parts.forEach((p, i) => { if (isOutput(p.t)) v.push('c' + i + coarseOf(sim[cfg][i])); });
  for (const i of [...scoped].sort((a, b) => a - b)) v.push('s' + i + num(sim[cfg][i]));
  for (const i of [...metered].sort((a, b) => a - b)) if (!scoped.has(i)) v.push('m' + i + sim[cfg][i].l);
  return v.join(' ');
}
// One exhaustive minimax for both pars: cost(kind, p) prices a test, leaf(h) the final call (0 for a signoff).
function minimax(rig, W, H0, cfg0, cost, leaf, cap) {
  const P = rig.parts, memo = new Map();
  let nodes = 0;
  const final = h => W.faults[h].p < 0 || false;
  function val(H, cfg, met, sco, open, seen) {
    if (H.length === 1 && (final(H[0]) || canFix(W, open, W.faults[H[0]].p))) return leaf(H[0]);
    const key = [H.join(','), cfg, [...met].sort().join(','), [...sco].sort().join(','), [...open].sort().join(','), [...seen].sort().join(',')].join('|');
    if (memo.has(key)) return memo.get(key);
    if (++nodes > cap) throw new Error('cap');
    let best = Infinity;
    const worstOf = (groups, ...rest) => Math.max(...groups.map(g => val(g, ...rest)));
    for (let p = 0; p < P.length; p++) {
      if (!canProbe(rig, W, open, p) || sco.has(p)) continue;
      for (const kind of met.has(p) ? ['scope'] : ['meter', 'scope']) {
        const by = new Map();
        for (const h of H) { const r = W.sims[h][cfg][p], k2 = kind === 'meter' ? r.l : num(r); if (!by.has(k2)) by.set(k2, []); by.get(k2).push(h); }
        if (by.size < 2) continue;
        const nm = new Set(met), ns = new Set(sco);
        if (kind === 'meter') nm.add(p); else { ns.add(p); nm.delete(p); }
        best = Math.min(best, cost(kind, p) + worstOf([...by.values()], cfg, nm, ns, open, new Set([cfg])));
      }
    }
    for (let b = 0; b < W.switches.length; b++) {
      const nc = cfg ^ (1 << b);
      if (seen.has(nc)) continue;
      const by = new Map();
      for (const h of H) { const k2 = view(rig, W, W.sims[h], nc, met, sco); if (!by.has(k2)) by.set(k2, []); by.get(k2).push(h); }
      if (by.size > 1) best = Math.min(best, cost('flip') + worstOf([...by.values()], nc, met, sco, open, new Set([nc])));
      else best = Math.min(best, cost('flip') + val(H, nc, met, sco, open, new Set([...seen, nc])));
    }
    for (let m = 0; m < W.mods.length; m++) {
      if (open.has(m) || !canReach(W, open, m)) continue;
      const no = new Set(open); no.add(m);
      best = Math.min(best, cost('open', m) + val(H, cfg, met, sco, no, seen));
    }
    memo.set(key, best);
    return best;
  }
  return val(H0, cfg0, new Set(), new Set(), new Set(), new Set([cfg0]));
}
function startH(rig, W) {
  const pos0 = {}; W.switches.forEach(s => { pos0[s] = rig.parts[s].on ? 1 : 0; });
  const cfg0 = cfgOf(W, pos0);
  const t = rig.fault ? W.faults.findIndex(f => f.p === rig.fault[0] && f.mi === rig.fault[1]) : W.faults.findIndex(f => f.p < 0);
  const seen = view(rig, W, W.sims[t], cfg0, new Set(), new Set());
  return { cfg0, t, H: W.faults.map((f, i) => i).filter(i => view(rig, W, W.sims[i], cfg0, new Set(), new Set()) === seen) };
}
let bruteChecked = 0, bruteSkipped = 0, bruteHealthy = 0, bruteQuiet = 0;
function brute(rig, label, cap) {
  const v = S.validate(rig, 400000);
  ok(v.ok, label + ': validates (' + v.errors.join(' ') + ')');
  if (!v.ok) return null;
  const W = world(rig), K = costsOf(rig), st = startH(rig, W), P = rig.parts;
  ok(st.H.length === v.hyps0, label + ': the same opening hypotheses (' + st.H.length + ' vs ' + v.hyps0 + ')');
  const tests = (kind, p) => (kind === 'meter' ? 1 : kind === 'scope' ? 2 : 1) + ((kind === 'meter' || kind === 'scope') && P[p].b && !P[p].s ? 1 : 0);
  const U = (min, usd) => 60 * usd + K.rate * min;
  const bill = (kind, p) => (kind === 'meter' || kind === 'scope' ? U(K.time[kind] + (P[p].b && !P[p].s ? K.time.reach : 0), 0) : kind === 'flip' ? U(K.time.flip, 0) : U(K.open[p], 0));
  const fixU = h => (W.faults[h].p < 0 ? 0 : U(K.fix[W.faults[h].p][0], K.fix[W.faults[h].p][1]));
  try {
    const par = minimax(rig, W, st.H, st.cfg0, tests, () => 0, cap || 300000);
    if (v.exact) ok(par === v.par, label + ': par ' + v.par + ' matches the brute force (' + par + ')');
    const pb = minimax(rig, W, st.H, st.cfg0, bill, fixU, cap || 300000);
    if (v.parBill.exact) ok(pb === 60 * v.parBill.usd + K.rate * v.parBill.min, label + ': parBill matches the brute force (' + pb + ' vs ' + (60 * v.parBill.usd + K.rate * v.parBill.min) + ' dollar-minutes)');
    bruteChecked++;
    if (!rig.fault) bruteHealthy++;
    else if (st.H.some(h => W.faults[h].p < 0)) bruteQuiet++;
  } catch (e) { if (e.message !== 'cap') throw e; bruteSkipped++; }
  return v;
}

/* ---------- hand-built rigs ---------- */
// A supply feeds two switches. A (on) feeds W1 and the lamp; B (off) feeds W2 and the gauge. W1 and W2 sit on a board.
// With B off, nothing behind it shows at the start: a fault on W2 is quiet.
const base = { title: 'Hangar panel', parts: [
  { t: 'supply', x: 0, y: 0, n: 'Bus', i: [] },
  { t: 'switch', x: 1, y: 0, n: 'Switch A', i: [0], on: 1 }, { t: 'switch', x: 1, y: 1, n: 'Switch B', i: [0], on: 0 },
  { t: 'wire', x: 2, y: 0, n: 'W1', i: [1] }, { t: 'wire', x: 2, y: 1, n: 'W2', i: [2] },
  { t: 'load', x: 3, y: 0, n: 'Lamp', i: [3] }, { t: 'meter', x: 3, y: 1, n: 'Gauge', i: [4] }],
  modules: [{ id: 'M1', name: 'Wiring board', line: '', parts: [3, 4] }], fault: null, inspect: 1 };
const healthyRig = S.sanitize2(base);
const quietRig = S.sanitize2(Object.assign(clone(base), { fault: [4, 0] }));          // W2 dead, behind the off switch
const loudRig = S.sanitize2(Object.assign(clone(base), { fault: [3, 0] }));           // W1 dead: the lamp is dark
const plainRig = S.sanitize2(Object.assign(clone(base), { fault: [3, 0], inspect: 0 }));
ok(healthyRig && healthyRig.inspect === 1 && healthyRig.fault === null, 'sanitize2 keeps inspect and a null fault');
ok(plainRig && plainRig.inspect === undefined, 'sanitize2 adds no inspect field when it is not set');

const vH = S.validate(healthyRig, 400000), vQ = S.validate(quietRig, 400000), vL = S.validate(loudRig, 400000), vP = S.validate(plainRig, 400000);
ok(vH.ok && vQ.ok && vL.ok && vP.ok, 'the four hand-built rigs validate (' + [vH, vQ, vL, vP].map(v => v.errors.join(' ')).join(' | ') + ')');
ok(S.healthy(vH.C) && !S.healthy(vQ.C) && !S.healthy(vP.C) && S.culprit(vH.C) === null && eq(S.culprit(vQ.C), { p: 4, mode: 0 }), 'healthy() and culprit()');
ok(vH.C.none === vH.C.hyps.length - 1 && vH.C.hyps[vH.C.none].p === -1 && vH.C.trueH === vH.C.none && vP.C.none === -1, 'no-fault is the last hypothesis, the truth of a healthy rig, absent without inspect');
ok(vH.C.hyps.length === vP.C.hyps.length + 1, 'an inspection adds exactly one hypothesis');
ok(eq(vH.C.hyps.slice(0, -1).map(h => [h.p, h.m]), vP.C.hyps.map(h => [h.p, h.m])), 'the fault hypotheses are those of the plain rig');
// The opening hypotheses: quiet and healthy share them, no-fault among them; the loud fault rules no-fault out.
{
  const gH = S.newGame(vH.C), gQ = S.newGame(vQ.C), gL = S.newGame(vL.C);
  ok(eq(gH.H, gQ.H) && gH.H.indexOf(vH.C.none) >= 0, 'a quiet fault opens on the same hypotheses as the healthy rig, no-fault included');
  ok(gL.H.indexOf(vL.C.none) < 0, 'a fault that shows at the start rules no-fault out');
  ok(vH.par === vQ.par && eq(vH.parBill.min, vQ.parBill.min) && vH.parBill.total === vQ.parBill.total, 'par and parBill are the same for the healthy and the quiet rig (' + vH.par + ', $' + vH.parBill.total + ')');
  ok(vL.par === vP.par && eq(vL.parBill, Object.assign({}, vP.parBill, { needMin: vL.parBill.needMin })), 'a loud fault: par and parBill as on the plain rig');
  ok(S.hypsLeft(gH).some(h => h.none && h.p === -1 && h.mode === -1), 'hypsLeft shows no-fault as { p: -1, mode: -1, none: true }');
  ok(vH.parBill.line[vH.parBill.line.length - 1].k === 'signoff', 'the healthy rig\'s parBill line ends with a signoff');
  ok(vQ.parBill.line[vQ.parBill.line.length - 1].k === 'fix', 'the quiet rig\'s parBill line ends with the fix');
  ok(vH.needMin === vH.parBill.needMin && vH.needMin >= vH.parBill.min && vP.needMin === undefined && vP.parBill.needMin === undefined, 'needMin on inspections, absent elsewhere');
}

/* ---------- verdicts ---------- */
{
  const C = vH.C;
  // Proven: the par line, then the signoff.
  let G = S.replay(C, vH.line);
  ok(G.H.length === 1 && G.H[0] === C.none && eq(S.sure(G), { p: -1, mode: -1, none: true }), 'healthy: the par line leaves only no-fault (sure says so)');
  let st = S.act(G, { k: 'signoff' });
  ok(st && st.ok && st.verdict === 'cleared' && G.verdict === 'cleared' && G.solved && G.proven && !G.failed, 'healthy: a signoff after the full check is cleared, proven');
  ok(S.stars(G, vH.par) === 3 && S.score(G) === G.tests && G.tests <= vH.par, 'cleared within par: 3 stars, score = tests (' + S.score(G) + ' of par ' + vH.par + ')');
  ok(S.stars(Object.assign({}, G, { tests: vH.par + 1 }), vH.par) === 2, 'cleared over par: 2 stars');
  ok(eq(st.cost, { min: 0, usd: 0 }) && G.bill.min === S.billOf(C, vH.line).min, 'the signoff costs nothing on the bill');
  ok(S.act(G, { k: 'meter', p: 3 }) === null && S.act(G, { k: 'signoff' }) === null, 'nothing more after the signoff');
  const pb = S.billOf(C, vH.parBill.line);
  ok(pb.verdict === 'cleared' && pb.total <= vH.parBill.total, 'healthy: the parBill line clears it within parBill ($' + pb.total + ')');
  // A hunch: sign it off at once.
  G = S.newGame(C);
  st = S.act(G, { k: 'signoff' });
  ok(st.verdict === 'cleared-hunch' && G.solved && !G.proven && S.stars(G, vH.par) === 2 && S.score(G) === 0, 'healthy: an early signoff is a hunch, 2 stars, score 0');
  // False alarms: a fix, then a swap.
  G = S.newGame(C);
  S.act(G, { k: 'open', m: 0 });
  st = S.act(G, { k: 'fix', p: 4, mode: 'dead' });
  ok(st && !st.ok && st.verdict === 'false-alarm' && st.falseAlarm && G.verdict === 'false-alarm' && G.solved && G.wrong === 1, 'healthy: a fix is a false alarm, a wrong fix, and the job ends');
  ok(S.score(G) === 1 + S.WRONG_COST && S.stars(G, vH.par) === 1, 'false alarm: score = tests + WRONG_COST, 1 star (' + S.score(G) + ')');
  ok(G.bill.min === 10 + 10 && G.bill.usd === 5 && eq(st.cost, { min: 10, usd: 5 }), 'false alarm: the fix is charged (open 10 min, wire 10 min and $5)');
  ok(S.act(G, { k: 'signoff' }) === null && S.act(G, { k: 'fix', p: 3, mode: 0 }) === null, 'false alarm: the job is over');
  G = S.newGame(C);
  st = S.act(G, { k: 'swap', m: 0 });
  ok(st && st.verdict === 'false-alarm' && G.wrong === 1 && G.solved && !G.repaired && G.bill.usd === 200, 'healthy: a swap is a false alarm too, charged');
  ok(S.score(G) === S.WRONG_COST && S.stars(G, vH.par) === 1, 'false alarm by swap: score WRONG_COST, 1 star');
}
{
  const C = vQ.C;
  let G = S.newGame(C), st = S.act(G, { k: 'signoff' });
  ok(st && !st.ok && st.verdict === 'missed' && G.verdict === 'missed' && G.failed && !G.solved && st.trueP === 4 && st.trueMode === 0, 'quiet fault: a signoff is missed, the job failed');
  ok(S.stars(G, vQ.par) === 0 && S.score(G) === S.MISS_COST && st.penalty === S.MISS_COST && S.MISS_COST > S.WRONG_COST * S.MAX_WRONG, 'missed: 0 stars, MISS_COST (' + S.MISS_COST + ') on the score, worse than failing');
  ok(S.act(G, { k: 'meter', p: 4 }) === null, 'missed: the job is over');
  // Missed after testing, too: some tests, then sign off.
  G = S.newGame(C); S.act(G, { k: 'meter', p: 3 }); S.act(G, { k: 'signoff' });
  ok(G.verdict === 'missed' && S.score(G) === 1 + S.MISS_COST, 'missed after a test: score tests + MISS_COST');
  // The fix works as always.
  G = S.replay(C, vQ.line);
  ok(G.H.length === 1 && G.H[0] === C.trueH, 'quiet fault: the par line proves W2');
  S.act(G, { k: 'open', m: 0 });
  st = S.act(G, { k: 'fix', p: 4, mode: 0 });
  ok(st && st.ok && G.verdict === 'proven', 'quiet fault: the fix is proven');
  ok(S.billOf(C, vQ.parBill.line).verdict === 'proven', 'quiet fault: the parBill line proves it');
  // A hunch while no-fault is still in: the right fix at once.
  G = S.newGame(C); S.act(G, { k: 'open', m: 0 }); st = S.act(G, { k: 'fix', p: 4, mode: 0 });
  ok(G.verdict === 'hunch' && !st.modeUnproven, 'quiet fault: a fix before ruling no-fault out is a hunch (no-fault is not on the part)');
  // A wrong fix on a faulty inspection rig: as always, and no-fault is not removed by it.
  G = S.newGame(C); S.act(G, { k: 'open', m: 0 }); st = S.act(G, { k: 'fix', p: 3, mode: 0 });
  ok(st && !st.ok && G.wrong === 1 && !G.solved && G.H.indexOf(C.none) >= 0 && G.verdict === null, 'quiet fault: a wrong fix is a wrong fix, no-fault stays');
  ok(S.suspectParts(C, G.H).indexOf(-1) < 0, 'suspectParts never lists no-fault');
  // The swap that holds the fault repairs it.
  G = S.newGame(C); st = S.act(G, { k: 'swap', m: 0 });
  ok(G.verdict === 'repaired', 'quiet fault: swapping its board repairs it');
}
{
  const G = S.newGame(vP.C);
  ok(S.act(G, { k: 'signoff' }) === null && S.doSignoff(G) === null && G.steps.length === 0 && G.actions.length === 0, 'no signoff on a rig that is not an inspection');
  const L = S.newGame(vL.C), st = S.act(L, { k: 'signoff' });
  ok(st.verdict === 'missed', 'loud fault: a signoff is missed too');
}
// Suggestions and hints work with no-fault in play.
{
  const G = S.newGame(vH.C);
  let guard = 0;
  while (S.suggest(G) && guard++ < 20) S.act(G, S.suggest(G));
  ok(G.H.length === 1 && G.H[0] === vH.C.none && S.suggest(G) === null, 'following the suggestions narrows a healthy rig to no-fault');
}

/* ---------- fairness ---------- */
{
  // A sealed wire's noise, steadied by a filter: it changes the wire, but nothing a test can see.
  const hidden = { parts: [
    { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'wire', x: 1, y: 0, n: 'Hidden', i: [0], s: 1 },
    { t: 'filter', x: 2, y: 0, n: 'F', i: [1] }, { t: 'load', x: 3, y: 0, n: 'L', i: [2] }], fault: null, inspect: 1 };
  const v = S.validate(hidden);
  ok(!v.ok && /Hidden \(noisy\) never shows anywhere a test can look/.test(v.errors[0]), 'a fault that never shows is refused (' + v.errors[0] + ')');
  const vf = S.validate(Object.assign(clone(hidden), { fault: [0, 3] }));
  ok(!vf.ok && /never shows/.test(vf.errors[0]), 'the same with a quiet fault in the rig: the hidden one is still an opening hypothesis (' + vf.errors[0] + ')');
  ok(S.validate(Object.assign(clone(hidden), { fault: [1, 3], inspect: 0 })).errors[0] === 'Nothing looks wrong at the start. Set the switches so a load or a meter shows the problem.', 'without inspect, the start rule stands');
  // No symptom needed at the start in an inspection.
  ok(vQ.ok, 'a quiet fault is fine in an inspection');
  ok(S.validate(Object.assign(clone(base), { fault: [4, 0], inspect: 0 })).errors[0].indexOf('Nothing looks wrong') === 0, 'the same quiet fault without inspect is refused, as before');
  // Two quiet faults that cannot be told apart from each other.
  const twin = { parts: [
    { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'switch', x: 1, y: 0, n: 'Sw', i: [0], on: 0 },
    { t: 'wire', x: 2, y: 0, n: 'A', i: [1], s: 1 }, { t: 'wire', x: 3, y: 0, n: 'B', i: [2], s: 1 }, { t: 'load', x: 4, y: 0, n: 'L', i: [3] }], fault: null, inspect: 1 };
  const vt = S.validate(twin);
  ok(!vt.ok && /could never be told apart/.test(vt.errors[0]), 'two faults that read the same everywhere are still refused (' + vt.errors[0] + ')');
  ok(S.validate(Object.assign(clone(base), { inspect: 0 })).errors[0] === 'Choose which part is broken, and how.', 'no fault without inspect: the old error');
  ok(S.validate(Object.assign(clone(base), { fault: [3, 6] })).errors[0] === 'That part cannot fail that way.', 'a fault the part cannot have is refused in an inspection');
  ok(/Remove the comeback links/.test(S.validate(Object.assign(clone(base), { kills: [{ p: 5 }] })).errors[0]), 'a healthy rig takes no comeback links');
  ok(S.validate(Object.assign(clone(base), { fault: [3, 0], kills: [{ p: 5 }] })).ok, 'a faulty inspection rig takes comeback links by the old rules');
  ok(/does not come after the fault/.test(S.validate(Object.assign(clone(base), { fault: [3, 0], kills: [{ p: 6 }] })).errors[0]), 'and refuses the ones the old rules refuse');
}

/* ---------- time limits ---------- */
{
  const need = vH.needMin;
  const tight = Object.assign(clone(healthyRig), { limit: { min: need } }), short = Object.assign(clone(healthyRig), { limit: { min: need - 1 } });
  const vt = S.validate(tight, 400000), vs = S.validate(short, 400000);
  ok(vt.ok && vt.needMin === need && vt.par === vH.par && vt.parBill.total === vH.parBill.total, 'a limit equal to needMin (' + need + ' min) is fair, par unchanged');
  ok(!vs.ok && /shorter than a full check needs/.test(vs.errors[0]) && vs.parBill === null, 'a limit one minute short is refused (' + vs.errors[0] + ')');
  ok(need >= vH.parBill.min, 'needMin covers parBill.min');
  ok(/whole minutes/.test(S.validate(Object.assign(clone(healthyRig), { limit: { min: 0 } })).errors[0]) && /whole minutes/.test(S.validate(Object.assign(clone(healthyRig), { limit: { min: 2.5 } })).errors[0]), 'a limit that is not whole minutes from 1 is refused');
  ok(S.limitOf(tight) === need && S.limitOf(healthyRig) === null && S.limitOf({ limit: { min: S.LIMIT_MAX + 1 } }) === null, 'limitOf');
  // A timed plain rig: the limit works on any rig.
  const vpt = S.validate(Object.assign(clone(plainRig), { limit: { min: 200 } }), 400000);
  ok(vpt.ok && vpt.needMin >= vpt.parBill.min && vpt.par === vP.par, 'a time limit on a rig that is not an inspection');
  ok(!S.validate(Object.assign(clone(plainRig), { limit: { min: 1 } }), 400000).ok, 'and its refusal');
  // Play against the clock: scope everything until the minutes run out.
  const C = vt.C, G = S.newGame(C);
  ok(S.timeLeft(G) === need && S.canAfford(G, { k: 'scope', p: 5 }), 'timeLeft starts at the limit');
  let refusedAt = null;
  for (let i = 0; i < 40 && refusedAt === null; i++) {
    const a = [{ k: 'scope', p: 5 }, { k: 'scope', p: 6 }, { k: 'flip', p: 1 }, { k: 'flip', p: 2 }, { k: 'scope', p: 3 }][i % 5];
    const can = S.canAfford(G, a), cost = S.billCost(C, a).min, before = JSON.stringify([G.bill, G.steps.length, G.cfg, G.sco]);
    const st = S.act(G, a);
    if (!can) {
      refusedAt = i;
      ok(st === null && before === JSON.stringify([G.bill, G.steps.length, G.cfg, G.sco]), 'a refused action changes nothing');
      ok(G.bill.min + cost > C.limit && S.timeLeft(G) < cost, 'it was refused because its ' + cost + ' min would pass the limit (' + S.timeLeft(G) + ' left)');
    } else if (st) ok(G.bill.min <= C.limit && S.timeLeft(G) === C.limit - G.bill.min, 'an affordable action is taken, timeLeft follows the bill');
  }
  ok(refusedAt !== null, 'the clock runs out (at action ' + refusedAt + ')');
  ok(G.bill.min <= C.limit, 'the bill never passes the limit');
  // Fixes and swaps are refused the same way; the signoff never is (it is free).
  const F = S.newGame(Object.assign({}, C));
  const G2 = S.replay(C, []);
  G2.bill.min = C.limit - 5;                                       // five minutes left
  ok(!S.canAfford(G2, { k: 'swap', m: 0 }) && S.act(G2, { k: 'swap', m: 0 }) === null, 'a swap past the limit is refused');
  ok(!S.canAfford(G2, { k: 'open', m: 0 }) && S.act(G2, { k: 'open', m: 0 }) === null, 'an open past the limit is refused');
  ok(S.canAfford(G2, { k: 'meter', p: 5 }) && S.act(G2, { k: 'meter', p: 5 }), 'a meter that fits is taken');
  ok(S.canAfford(G2, { k: 'signoff' }) && S.canAfford(G2, { k: 'hint' }), 'signoff and hints always fit');
  const G3 = S.replay(S.validate(Object.assign(clone(quietRig), { limit: { min: 200 } })).C, [{ k: 'open', m: 0 }]);
  G3.bill.min = 195;
  ok(S.act(G3, { k: 'fix', p: 4, mode: 0 }) === null && !G3.solved, 'a fix past the limit is refused');
  G3.bill.min = 190;
  ok(S.act(G3, { k: 'fix', p: 4, mode: 0 }) && G3.solved && G3.bill.min === 200, 'a fix that fits exactly is taken');
  ok(F && S.timeLeft(S.newGame(vH.C)) === null && S.canAfford(S.newGame(vH.C), { k: 'swap', m: 0 }), 'without a limit: timeLeft null, everything affordable');
  ok(S.canAfford(null, { k: 'meter', p: 0 }) === false && S.timeLeft(null) === null, 'canAfford and timeLeft on nothing');
  // The par-bill line of a timed rig fits the limit.
  ok(S.billOf(C, vt.parBill.line).min <= C.limit && S.billOf(C, vt.parBill.line).verdict === 'cleared', 'the parBill line of the tight rig is cleared within the limit');
  ok(S.manual(C).limit === need && S.manual(C).inspect === true && S.manual(vP.C).limit === undefined && S.manual(vP.C).inspect === undefined, 'manual: inspect and limit, only when set');
}

/* ---------- sanitize2 and the share codes ---------- */
{
  const j = s => JSON.parse(Buffer.from(s.slice(5).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  const codes = [healthyRig, quietRig, Object.assign(clone(healthyRig), { limit: { min: 90 } }), Object.assign(clone(plainRig), { limit: { min: 300 } }),
    Object.assign(clone(quietRig), { kills: [] }), S.sanitize2(Object.assign(clone(base), { fault: [3, 0], kills: [{ p: 5 }], shop: { rate: 120 }, modes2: 1 }))];
  codes.forEach((r, i) => {
    const c = S.encode2(r), d = S.decode2(c), arr = j(c);
    ok(eq(d, S.sanitize2(r)), 'code ' + i + ': decodes to the same rig');
    ok(arr.length === 12 && Array.isArray(arr[10]) && (arr[11].i === 1) === !!r.inspect && arr[11].l === (r.limit ? r.limit.min : undefined), 'code ' + i + ': the twelfth element ' + JSON.stringify(arr[11]));
    ok(S.encode2(d) === c, 'code ' + i + ': encodes again byte for byte');
  });
  const pc = j(S.encode2(plainRig));
  ok(pc.length === 8, 'a rig without inspect or limit has no new element (' + pc.length + ')');
  const bad = S.encode2(healthyRig).slice(5), arr = j('KSG1.' + bad);
  const enc = a => 'KSG1.' + Buffer.from(JSON.stringify(a)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  ok(S.decode2(enc(arr.slice(0, 11).concat([5]))) === null, 'a twelfth element that is not an object refuses the code');
  ok(S.decode2(enc(arr.slice(0, 11).concat([{ i: 1, l: 0 }]))).limit === undefined, 'a bad limit in a code is dropped');
  ok(S.decode2(enc(arr.slice(0, 11).concat([{ i: 2 }]))).inspect === undefined, 'inspect must be 1');
  ok(S.sanitize2(Object.assign(clone(base), { limit: { min: '45' } })).limit.min === 45 && S.sanitize2(Object.assign(clone(base), { limit: { min: -3 } })).limit === undefined && S.sanitize2(Object.assign(clone(base), { limit: 7 })).limit === undefined, 'sanitize2: a limit as a numeric string is read, a bad one dropped');
  ok(S.sanitize2(Object.assign(clone(base), { inspect: 'yes' })).inspect === 1, 'sanitize2: inspect is a flag');
}

/* ---------- words ---------- */
{
  const ELECTRIC = /\b(voltage|ripple|clock|edges|scope)\b/i;
  const want = { aircraft: 'Sign the logbook', car: 'Release the car', electric: 'Sign it off', plumbing: 'Sign off the system', network: 'Clear the change', process: 'Approve the process',
    phone: 'Hand it back working', kitchen: 'Send it out', hvac: 'Close out the call', clinic: 'Clear the patient', garden: 'Pass the garden', bike: 'Hand the bike back', text: 'Approve the text' };
  for (const sk of Object.keys(S.SKIN_WORDS)) {
    const W = S.SKIN_WORDS[sk];
    ok(S.signoffWord(sk) === want[sk], sk + ': signoff is "' + S.signoffWord(sk) + '"');
    ok(['cleared', 'cleared-hunch', 'missed', 'false-alarm'].every(v => S.verdictWord(sk, v).length > 3 && S.verdictLine(sk, v).length > 10 && W.verdicts[v].length === 2), sk + ': every new verdict has a label and a line');
    const words = [W.signoff].concat(...Object.values(W.verdicts)).join(' | ');
    if (!S.ELECTRICAL_SKINS[sk]) ok(!ELECTRIC.test(words), sk + ': no electric word in the inspection words');
    ok(!/!/.test(words), sk + ': no exclamation marks');
  }
  ok(S.verdictWord('nonsense', 'missed') === S.verdictWord('electric', 'missed') && S.verdictWord('car', 'proven') === '' && S.verdictWord('car', '__proto__') === '', 'unknown skins read as electric, unknown verdicts give nothing');
  ok(/car/.test(S.verdictLine('car', 'missed')), 'the car speaks of the car');
}

/* ---------- the brute force: hand-built and generated inspection rigs ---------- */
brute(healthyRig, 'healthy hangar panel');
brute(quietRig, 'quiet hangar panel');
brute(loudRig, 'loud hangar panel');
brute(Object.assign(clone(healthyRig), { time: { meter: 9, scope: 2, flip: 4 }, shop: { rate: 150 } }), 'healthy panel, custom costs');
{
  const buried = clone(base); buried.parts[4].b = 1; buried.modules = [];
  brute(S.sanitize2(buried), 'healthy panel, W2 buried, no board');
  buried.fault = [4, 3];
  brute(S.sanitize2(buried), 'buried W2 noisy');
}
let genBrute = 0;
for (let s = 0; s < 400 && genBrute < 40; s++) {
  const lv = s % 3 === 2 ? 1 : 0, r = S.generate2(5000 + s, lv, { inspect: true });
  if (r.parts.length > 9 && lv === 1) continue;
  genBrute++;
  brute(r, 'generated inspection level ' + lv + ' seed ' + (5000 + s), 400000);
}
ok(bruteChecked >= 40 && bruteHealthy >= 8 && bruteQuiet >= 8, 'the brute force ran on ' + bruteChecked + ' rigs (' + bruteHealthy + ' healthy, ' + bruteQuiet + ' quiet faults, skipped ' + bruteSkipped + ')');

/* ---------- generate2(seed, level, { inspect: true }) ---------- */
// 60 seeds per level in the everyday suite; pass a number (node test/test-signal-inspect.js 300) for the full sweep.
const PER = +process.argv[2] || 60;
const gen = [];
for (let lv = 0; lv <= 3; lv++) {
  const opt = lv === 3 ? { inspect: true, nest: true } : { inspect: true };
  let healthy = 0, quiet = 0, faulty = 0, tGen = 0, tMax = 0, fair = 0, parSum = 0, limSum = 0;
  for (let s = 0; s < PER; s++) {
    const seed = 60000 + lv * 1000 + s, t0 = Date.now(), r = S.generate2(seed, lv, opt), dt = Date.now() - t0;
    tGen += dt; if (dt > tMax) tMax = dt;
    if (s < 20) ok(eq(r, S.generate2(seed, lv, opt)), 'level ' + lv + ' seed ' + seed + ': deterministic');
    if (s < 10) ok(eq(S.generate2(seed, lv, lv === 3 ? { nest: true } : undefined), S.generate2(seed, lv, lv === 3 ? { nest: true, inspect: false } : { inspect: false })), 'level ' + lv + ' seed ' + seed + ': { inspect: false } changes nothing');
    const v = S.validate(r, 12000);
    if (v.ok && v.exact && v.par >= 1 && r.inspect === 1 && r.limit && r.limit.min === Math.ceil(v.needMin * (1 + S.INSPECT_MARGIN[lv])) && r.limit.min >= v.parBill.min) fair++;
    else ok(false, 'level ' + lv + ' seed ' + seed + ': fair, exact, a par of 1 or more, with its limit (' + v.errors.join(' ') + ', par ' + v.par + ', limit ' + JSON.stringify(r.limit) + ', need ' + v.needMin + ')');
    if (!v.ok) continue;
    parSum += v.par; limSum += r.limit.min;
    if (!r.fault) healthy++;
    else { faulty++; if (S.newGame(v.C).H.indexOf(v.C.none) >= 0) quiet++; }
    if (s < 30) {
      // The parBill line plays to the right verdict within the limit.
      const b = S.billOf(v.C, v.parBill.line);
      ok(b.verdict === (r.fault ? 'proven' : 'cleared') && b.min <= r.limit.min, 'level ' + lv + ' seed ' + seed + ': the parBill line ends ' + b.verdict + ' in ' + b.min + ' of ' + r.limit.min + ' min');
      ok(S.decode2(S.encode2(r)) && eq(S.decode2(S.encode2(r)), S.sanitize2(r)), 'level ' + lv + ' seed ' + seed + ': share code round trip');
    }
  }
  const hs = healthy / PER, qs = faulty ? quiet / faulty : 0;
  ok(fair === PER, 'level ' + lv + ': every rig fair (' + fair + ' of ' + PER + ')');
  ok(hs > 0.25 && hs < 0.42, 'level ' + lv + ': about a third healthy (' + healthy + ' of ' + PER + ')');
  ok(qs >= 0.5, 'level ' + lv + ': the start shows nothing on at least half the faulty rigs (' + quiet + ' of ' + faulty + ')');
  gen.push('level ' + lv + ': ' + healthy + ' healthy, ' + quiet + '/' + faulty + ' quiet, mean par ' + (parSum / PER).toFixed(1) + ', mean limit ' + (limSum / PER).toFixed(0) + ' min, ' +
    (tGen / PER).toFixed(0) + ' ms mean, ' + tMax + ' ms max');
}
console.log(gen.join('\n'));
console.log('signal inspect: brute force on ' + bruteChecked + ' rigs (' + bruteHealthy + ' healthy, ' + bruteQuiet + ' quiet, skipped ' + bruteSkipped + '), ' + (4 * PER) +
  ' generated inspections, ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
