/* The bill: every action costs minutes and dollars, a case ends with a bill, and parBill is the cheapest bill that
   guarantees a proven fix, the fix included.

   Checked here: the defaults and every override (and that bad values fall back), every action's cost on the step
   record and on G.bill, wrong fixes and swaps charged and not refunded, the total's arithmetic, billOf on par lines,
   swapBill, sanitize2 and the share codes, and parBill against a brute force that shares no code with the engine:
   its own signal model and fault rules (as in test-signal-sound.js), its own cost table written from the brief, and
   its own exhaustive minimax over the bill (no bounds, no iterative deepening; flips inside one set of suspects never
   come back to a setting already visited). It runs on generated rigs of every level, nested ones, rigs with random
   custom costs, and rigs built so the cheapest bill and the fewest tests part ways. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- the brief's costs, written again ---------- */
const RATE = 90, TIME = { meter: 2, scope: 5, flip: 1, reach: 5 }, OPEN = 10;
const FIX = { supply: [15, 40], clock: [15, 40], wire: [10, 5], switch: [10, 15], fuse: [2, 2], regulator: [15, 40], buffer: [15, 40],
  filter: [15, 30], divider: [15, 30], and: [10, 20], or: [10, 20], not: [10, 15], load: [20, 60], meter: [10, 35], limit: [10, 25], sensor: [10, 30],
  nand: [10, 20], nor: [10, 20], xor: [10, 20], sel: [15, 30], vote: [15, 45], cmp: [10, 30] };
const SWAP = [[30, 200], [23, 150], [15, 100]];              // 30 min and $200 scaled by 4 : 3 : 2, rounded
const whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
function costsOf(rig, W) {
  const rate = rig.shop && whole(rig.shop.rate, 1, 1000) ? rig.shop.rate : RATE, t = rig.time || {}, time = {};
  for (const k of Object.keys(TIME)) time[k] = whole(t[k], k === 'reach' ? 0 : 1, 120) ? t[k] : TIME[k];
  const fix = rig.parts.map(p => {
    const f = p.fix || {};
    return [whole(f.min, 0, 600) ? f.min : FIX[p.t][0], whole(f.usd, 0, 100000) ? f.usd : FIX[p.t][1]];
  });
  const mods = rig.modules || [];
  const open = mods.map(m => (m.open && whole(m.open.min, 1, 600) ? m.open.min : OPEN));
  const swap = mods.map((m, k) => {
    const w = m.swap || {}, d = W ? W.mods[k].depth : 1;
    return [whole(w.min, 0, 600) ? w.min : SWAP[d - 1][0], whole(w.usd, 0, 100000) ? w.usd : SWAP[d - 1][1]];
  });
  return { rate, time, fix, open, swap };
}
const totalOf = (min, usd, rate) => usd + Math.round(min * rate / 60);

/* ---------- the rules, again (as test-signal-sound.js writes them) ---------- */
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
function world(rig) {
  const P = rig.parts, switches = P.map((p, i) => (p.t === 'switch' ? i : -1)).filter(i => i >= 0);
  const settings = [];
  for (let c = 0; c < 1 << switches.length; c++) { const pos = {}; switches.forEach((s, b) => { pos[s] = (c >> b) & 1; }); settings.push(pos); }
  const faults = [], ext = isExt(rig);
  P.forEach((p, i) => MODE_NAMES.forEach((m, mi) => { if (VALID[m](p.t, ext)) faults.push({ p: i, mode: m, mi }); }));
  const sims = faults.map(f => settings.map(pos => run(rig, pos, f)));
  const RM = rig.modules || [], parentOf = RM.map((_, k) => RM.findIndex(o => (o.sub || []).includes(k)));
  const holds = k => RM[k].parts.concat(...(RM[k].sub || []).map(holds));
  const mods = RM.map((m, k) => {
    const inside = new Set(holds(k)), portSet = new Set();
    for (const q of inside) {
      if (isOutput(P[q].t)) portSet.add(q);
      P.forEach((r, j) => { if (!inside.has(j) && r.i.includes(q)) portSet.add(q); });
    }
    let depth = 1, a = parentOf[k];
    const around = [];
    while (a >= 0) { depth++; around.push(a); a = parentOf[a]; }
    return { inside, ports: portSet, parent: parentOf[k], depth, around };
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

/* ---------- its own exhaustive minimax over the bill ---------- */
// In dollar-minutes (60 * usd + rate * min), which add up, and whose worst case divided by 60 and rounded is the
// bill's total, since usd + round(rate * min / 60) = round((60 * usd + rate * min) / 60) for whole dollars.
function myBill(rig, W, K, H0, cfg0, cap) {
  const P = rig.parts, memo = new Map();
  const U = (min, usd) => 60 * usd + K.rate * min;
  const probeU = (kind, p) => U(K.time[kind] + (P[p].b && !P[p].s ? K.time.reach : 0), 0);
  let nodes = 0;
  function val(H, cfg, met, sco, open, seen) {
    if (H.length === 1 && canFix(W, open, W.faults[H[0]].p)) { const f = K.fix[W.faults[H[0]].p]; return U(f[0], f[1]); }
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
        if (by.size < 2) continue;                  // a probe that splits nothing can be taken later at the same cost
        const nm = new Set(met), ns = new Set(sco);
        if (kind === 'meter') nm.add(p); else { ns.add(p); nm.delete(p); }
        best = Math.min(best, probeU(kind, p) + worstOf([...by.values()], cfg, nm, ns, open, new Set([cfg])));
      }
    }
    for (let b = 0; b < W.switches.length; b++) {
      const nc = cfg ^ (1 << b);
      if (seen.has(nc)) continue;                   // back to a setting already seen with the same suspects: a wasted loop
      const by = new Map();
      for (const h of H) { const k2 = view(rig, W, W.sims[h], nc, met, sco); if (!by.has(k2)) by.set(k2, []); by.get(k2).push(h); }
      const c = U(K.time.flip, 0);
      if (by.size > 1) best = Math.min(best, c + worstOf([...by.values()], nc, met, sco, open, new Set([nc])));
      else best = Math.min(best, c + val(H, nc, met, sco, open, new Set([...seen, nc])));
    }
    for (let m = 0; m < W.mods.length; m++) {
      if (open.has(m) || !canReach(W, open, m)) continue;
      const no = new Set(open); no.add(m);
      best = Math.min(best, U(K.open[m], 0) + val(H, cfg, met, sco, no, seen));
    }
    memo.set(key, best);
    return best;
  }
  return { u: val(H0, cfg0, new Set(), new Set(), new Set(), new Set([cfg0])), nodes };
}
function startH(rig, W) {
  const pos0 = {}; W.switches.forEach(s => { pos0[s] = rig.parts[s].on ? 1 : 0; });
  const cfg0 = cfgOf(W, pos0), t = W.faults.findIndex(f => f.p === rig.fault[0] && f.mi === rig.fault[1]);
  const seen = view(rig, W, W.sims[t], cfg0, new Set(), new Set());
  return { cfg0, H: W.faults.map((f, i) => i).filter(i => view(rig, W, W.sims[i], cfg0, new Set(), new Set()) === seen) };
}
let bruteChecked = 0, bruteSkipped = 0, nestedChecked = 0, customChecked = 0;
function brute(rig, label, cap) {
  const v = S.validate(rig, 400000);
  ok(v.ok && v.parBill, label + ': validates with a parBill');
  if (!v.ok || !v.parBill) return null;
  const b = v.parBill, W = world(rig), K = costsOf(rig, W);
  ok(b.total === totalOf(b.min, b.usd, K.rate), label + ': parBill total is usd + round(min * rate / 60)');
  // The line proves the culprit and costs no more than par.
  const pl = S.billOf(v.C, b.line);
  ok(pl.solved && pl.verdict === 'proven' && pl.total <= b.total, label + ': parBill line proves the culprit (' + pl.verdict + ') for ' + pl.total + ' <= ' + b.total);
  if (!b.exact) return v;
  const st = startH(rig, W);
  try {
    const mine = myBill(rig, W, K, st.H, st.cfg0, cap || 300000);
    const theirs = 60 * b.usd + K.rate * b.min;
    ok(mine.u === theirs, label + ': parBill ' + b.total + ' ($' + b.usd + ', ' + b.min + ' min) matches the brute force (' + Math.round(mine.u / 60) + ', ' + mine.u + ' vs ' + theirs + ' dollar-minutes)');
    bruteChecked++;
    if (rig.modules && rig.modules.some(m => m.sub && m.sub.length)) nestedChecked++;
    if (rig.shop || rig.time || rig.parts.some(p => p.fix) || (rig.modules || []).some(m => m.open || m.swap)) customChecked++;
  } catch (e) { if (e.message !== 'cap') throw e; bruteSkipped++; }
  return v;
}

/* ---------- defaults and overrides ---------- */
const plain = S.generate2(4242, 1);
const T0 = S.billTables(plain), W0 = world(plain), K0 = costsOf(plain, W0);
ok(T0.rate === 90 && eq(T0.time, { meter: 2, scope: 5, flip: 1, reach: 5 }), 'default rate 90 and minutes per action');
ok(S.TYPES2.every(t => S.FIX_DEFAULTS[t] && Number.isInteger(S.FIX_DEFAULTS[t].min) && Number.isInteger(S.FIX_DEFAULTS[t].usd)), 'FIX_DEFAULTS covers every part type with whole numbers');
ok(S.TYPES2.every(t => S.FIX_DEFAULTS[t].min === FIX[t][0] && S.FIX_DEFAULTS[t].usd === FIX[t][1]), 'FIX_DEFAULTS is the table in the brief');
ok(eq(S.FIX_DEFAULTS.fuse, { min: 2, usd: 2 }) && eq(S.FIX_DEFAULTS.wire, { min: 10, usd: 5 }) && eq(S.FIX_DEFAULTS.load, { min: 20, usd: 60 }), 'fuse, wire and load defaults as agreed');
ok(eq(T0.fix, K0.fix.map(f => ({ min: f[0], usd: f[1] }))) && eq(T0.open, K0.open) && eq(T0.swap, K0.swap.map(f => ({ min: f[0], usd: f[1] }))), 'tables of a plain rig are the defaults');
const nestedRig = S.generate2(9311, 3, { nest: true });
const TN = S.billTables(nestedRig), WN = world(nestedRig);
ok(TN.swap.every((w, k) => eq([w.min, w.usd], SWAP[WN.mods[k].depth - 1])) && WN.mods.some(m => m.depth >= 2), 'swap defaults scale with depth: 30/200, 23/150, 15/100');
ok(TN.open.every(o => o === 10), 'open defaults to 10 minutes at every depth');
const custom = JSON.parse(JSON.stringify(plain));
custom.shop = { rate: 120 }; custom.time = { meter: 4, scope: 3, flip: 2, reach: 0 };
custom.parts[1].fix = { min: 7, usd: 300 }; custom.parts[2].fix = { usd: 9 };
custom.modules[0].open = { min: 25 }; custom.modules[0].swap = { min: 12 };
const TC = S.billTables(custom);
ok(TC.rate === 120 && eq(TC.time, custom.time), 'rate and minutes overridden');
ok(eq(TC.fix[1], { min: 7, usd: 300 }) && eq(TC.fix[2], { min: S.FIX_DEFAULTS[custom.parts[2].t].min, usd: 9 }), 'part fix overridden, a missing field keeps its default');
ok(TC.open[0] === 25 && eq(TC.swap[0], { min: 12, usd: 200 }), 'module open and swap overridden field by field');
const junk = JSON.parse(JSON.stringify(plain));
junk.shop = { rate: 0 }; junk.time = { meter: 2.5, scope: -1, flip: 'x', reach: 999 }; junk.parts[1].fix = { min: -3, usd: 1e9 };
junk.modules[0].open = { min: 0 }; junk.modules[0].swap = 'cheap';
const TJ = S.billTables(junk);
ok(eq(TJ, T0), 'bad values fall back to the defaults');

/* ---------- every action's cost, G.bill, wrong fixes and swaps ---------- */
// A supply, a switch, a buried wire inside a two-deep cabinet, a fuse, a load and a gauge.
const shop = { title: 'Bench', parts: [
  { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'switch', x: 1, y: 0, n: 'A', i: [0], on: 1 },
  { t: 'wire', x: 2, y: 0, n: 'W', i: [1], b: 1, fix: { min: 11, usd: 7 } }, { t: 'fuse', x: 3, y: 0, n: 'F', i: [2] },
  { t: 'wire', x: 3, y: 1, n: 'V', i: [2] }, { t: 'load', x: 4, y: 0, n: 'L', i: [3] }, { t: 'meter', x: 4, y: 1, n: 'G', i: [4] }],
  modules: [{ id: 'O', name: 'Outer', parts: [2], sub: [1], open: { min: 12 } }, { id: 'I', name: 'Inner', parts: [3, 4], swap: { min: 9, usd: 55 } }],
  fault: [3, 0], shop: { rate: 75 }, time: { meter: 3, scope: 6, flip: 2, reach: 4 } };
const vs = S.validate(shop, 400000);
ok(vs.ok, 'bench rig validates (' + vs.errors.join(' ') + ')');
{
  const C = vs.C, G = S.newGame(C);
  ok(eq(G.bill, { min: 0, usd: 0, total: 0 }), 'a new case has an empty bill');
  const want = [];
  function step(a, cost, what) {
    const st = S.act(G, a);
    ok(st && eq(st.cost, cost), what + ' costs ' + JSON.stringify(cost) + ' (got ' + JSON.stringify(st && st.cost) + ')');
    if (st) want.push(cost);
    ok(eq(S.billCost(C, a), cost) || a.k === 'hint', what + ': billCost agrees');
  }
  step({ k: 'meter', p: 6 }, { min: 3, usd: 0 }, 'a meter');
  step({ k: 'scope', p: 5 }, { min: 6, usd: 0 }, 'a scope');
  step({ k: 'flip', p: 1 }, { min: 2, usd: 0 }, 'a flip');
  step({ k: 'flip', p: 1 }, { min: 2, usd: 0 }, 'a flip back');
  step({ k: 'hint' }, { min: 0, usd: 0 }, 'a hint');
  step({ k: 'open', m: 0 }, { min: 12, usd: 0 }, 'opening the outer cover (set to 12)');
  step({ k: 'meter', p: 2 }, { min: 3 + 4, usd: 0 }, 'a meter on the buried wire (reach 4)');
  step({ k: 'open', m: 1 }, { min: 10, usd: 0 }, 'opening the inner board (default 10)');
  step({ k: 'fix', p: 2, mode: 'dead' }, { min: 11, usd: 7 }, 'a wrong fix on the wire (its own part)');
  const sumMin = want.reduce((s, c) => s + c.min, 0), sumUsd = want.reduce((s, c) => s + c.usd, 0);
  ok(G.bill.min === sumMin && G.bill.usd === sumUsd && G.bill.total === sumUsd + Math.round(sumMin * 75 / 60), 'G.bill adds every step: ' + JSON.stringify(G.bill));
  step({ k: 'fix', p: 3, mode: 'dead' }, { min: 2, usd: 2 }, 'the right fix (a fuse at its default)');
  ok(G.solved && G.wrong === 1, 'solved after one wrong fix');
  const m2 = sumMin + 2, u2 = sumUsd + 2;
  ok(eq(G.bill, { min: m2, usd: u2, total: u2 + Math.round(m2 * 75 / 60) }), 'the wrong fix stays on the bill, the right one is added');
  ok(S.score(G) === G.tests + 3 * G.wrong, 'score() is untouched by the bill');
}
{
  const C = vs.C, G = S.newGame(C);
  ok(S.act(G, { k: 'swap', m: 1 }) === null, 'the inner board cannot be swapped while the cabinet is closed');
  S.act(G, { k: 'open', m: 0 });
  const st = S.act(G, { k: 'swap', m: 1 });
  ok(st && st.ok && eq(st.cost, { min: 9, usd: 55 }), 'a right swap charges the module swap');
  ok(eq(G.bill, { min: 21, usd: 55, total: 55 + Math.round(21 * 75 / 60) }), 'open plus swap on the bill');
  const sb = vs.swapBill;
  ok(sb && sb.m === 1 && sb.min === 21 && sb.usd === 55 && sb.total === G.bill.total && eq(sb.line, [{ k: 'open', m: 0 }, { k: 'swap', m: 1 }]), 'swapBill: open the cabinet, swap the inner board (' + JSON.stringify(sb) + ')');
  ok(eq(S.billOf(C, sb.line), { min: 21, usd: 55, total: sb.total, solved: true, verdict: 'repaired' }), 'billOf prices the swap line');
}
{
  const r = JSON.parse(JSON.stringify(shop));
  r.fault = [5, 0];                                          // the load: no module holds it
  const v = S.validate(r, 400000);
  ok(v.ok && v.swapBill === null, 'swapBill is null when no module holds the culprit');
  const C = v.C, G = S.newGame(C);
  S.act(G, { k: 'open', m: 0 });
  const st = S.act(G, { k: 'swap', m: 0 });
  ok(st && !st.ok && eq(st.cost, { min: 30, usd: 200 }) && G.bill.usd === 200, 'a wrong swap charges its swap (outer cabinet at its default) and keeps it');
}
ok(S.validate({ parts: [] }).parBill === null && S.validate({ parts: [] }).swapBill === null, 'parBill and swapBill are null on a rig that does not validate');

/* ---------- sanitize2 and share codes ---------- */
{
  const clean = S.sanitize2(shop);
  ok(clean && eq(clean.shop, { rate: 75 }) && eq(clean.time, shop.time) && eq(clean.parts[2].fix, { min: 11, usd: 7 }) &&
    eq(clean.modules[0].open, { min: 12 }) && eq(clean.modules[1].swap, { min: 9, usd: 55 }), 'sanitize2 keeps the bill fields');
  const back = S.decode2(S.encode2(clean));
  ok(eq(back, clean), 'a share code carries the bill fields both ways');
  ok(S.validate(back, 400000).parBill.total === vs.parBill.total, 'and the decoded rig has the same parBill');
  const j2 = JSON.parse(JSON.stringify(junk));
  const cj = S.sanitize2(j2);
  ok(cj && !cj.shop && !cj.time && !cj.parts[1].fix && !cj.modules[0].open && !cj.modules[0].swap, 'sanitize2 drops bad bill values and keeps the rig');
  const half = S.sanitize2(Object.assign({}, plain, { time: { meter: '4', scope: 0, flip: 3 } }));
  ok(eq(half.time, { meter: 4, flip: 3 }), 'numeric strings are read, out of range values dropped field by field');
  const code = S.encode2(plain), arr = JSON.parse(Buffer.from(code.slice(5).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  ok(arr.length === 8 && eq(S.decode2(code), S.sanitize2(plain)), 'a rig without bill fields has the old eight-element code');
  // An untrusted tenth element: wrong types, prototype keys, indices out of range.
  const bad = JSON.parse(JSON.stringify(arr));
  bad.push(0, { s: 'x', t: [1, 2], f: { '__proto__': { min: 1 }, 99: { min: 1 }, 1: { min: 5, usd: 'lots' } }, o: 7, w: { 0: null } });
  const dec = S.decode2('KSG1.' + Buffer.from(JSON.stringify(bad)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
  ok(dec && !dec.shop && !dec.time && eq(dec.parts[1].fix, { min: 5 }) && !({}).min, 'a damaged bill element decodes safely');
}

/* ---------- the brute force: generated rigs, nested ones, random custom costs ---------- */
const R = S.rng(77001);
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
function randomCosts(rig) {
  const r = JSON.parse(JSON.stringify(rig));
  if (R() < 0.7) r.shop = { rate: [30, 60, 90, 120, 150][ri(0, 4)] };
  if (R() < 0.7) r.time = { meter: ri(1, 12), scope: ri(1, 12), flip: ri(1, 8), reach: ri(0, 10) };
  r.parts.forEach(p => { if (R() < 0.4) p.fix = { min: ri(0, 40), usd: [0, 2, 15, 80, 400, 1200][ri(0, 5)] }; });
  (r.modules || []).forEach(m => { if (R() < 0.5) m.open = { min: ri(1, 40) }; if (R() < 0.3) m.swap = { min: ri(0, 60), usd: ri(0, 500) }; });
  return S.sanitize2(r);
}
for (let s = 0; s < 25; s++) brute(S.generate2(9000 + s, 0), 'level 0 rig ' + (9000 + s));
for (let s = 0; s < 15; s++) brute(S.generate2(9100 + s, 1), 'level 1 rig ' + (9100 + s));
for (let s = 0; s < 6; s++) brute(S.generate2(9200 + s, 2), 'level 2 rig ' + (9200 + s));
for (let s = 0; s < 15; s++) brute(S.generate2(9300 + s, 3, { nest: true }), 'nested rig ' + (9300 + s));
for (let s = 0; s < 20; s++) brute(randomCosts(S.generate2(9400 + s, s % 2)), 'custom-cost rig ' + (9400 + s));
for (let s = 0; s < 10; s++) brute(randomCosts(S.generate2(9500 + s, 3, { nest: true })), 'custom-cost nested rig ' + (9500 + s));

/* ---------- built on purpose: the cheapest bill and the fewest tests part ways ---------- */
// 1. Meters are slow and scopes quick here: par (tests) meters, parBill scopes.
const chain = { parts: [
  { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'wire', x: 1, y: 0, n: 'A', i: [0] }, { t: 'wire', x: 2, y: 0, n: 'B', i: [1] },
  { t: 'wire', x: 3, y: 0, n: 'C', i: [2] }, { t: 'load', x: 4, y: 0, n: 'L', i: [3] }], fault: [2, 0], time: { meter: 30, scope: 1 } };
{
  const v = brute(chain, 'slow meters');
  ok(v && v.line.every(a => a.k === 'meter') && v.parBill.line.slice(0, -1).every(a => a.k === 'scope'), 'slow meters: par meters, parBill scopes');
  ok(v && !eq(v.line, v.parBill.line.slice(0, -1)), 'slow meters: parBill line differs from par line (' + JSON.stringify(v && v.line) + ' vs ' + JSON.stringify(v && v.parBill.line) + ')');
}
// 2. An expensive part that a cheap test rules out: the line probes before it fixes the cheap fuse.
const dear = { parts: [
  { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'regulator', x: 1, y: 0, n: 'Reg', i: [0], fix: { min: 60, usd: 900 } },
  { t: 'fuse', x: 2, y: 0, n: 'F', i: [1] }, { t: 'load', x: 3, y: 0, n: 'L', i: [2] }], fault: [2, 0] };
{
  const v = brute(dear, 'dear regulator');
  const b = v && v.parBill;
  ok(b && b.line[b.line.length - 1].p === 2 && b.line.some(a => a.k === 'meter' || a.k === 'scope'), 'dear regulator: the line tests, then fixes the fuse');
  ok(b && b.total >= 900 && S.billOf(v.C, b.line).total < 100, 'dear regulator: par bill pays for the worst case (the regulator), the real case is cheap (' + (b && b.total) + ', ' + (b && S.billOf(v.C, b.line).total) + ')');
}
// 3. A cheap swap that beats a long search: slow probes, a board that is quick and cheap to swap.
const long = { parts: [
  { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'wire', x: 1, y: 0, n: 'A', i: [0] }, { t: 'wire', x: 2, y: 0, n: 'B', i: [1] },
  { t: 'wire', x: 3, y: 0, n: 'C', i: [2] }, { t: 'wire', x: 4, y: 0, n: 'D', i: [3] }, { t: 'load', x: 5, y: 0, n: 'L', i: [4] }],
  modules: [{ id: 'M', name: 'Board', parts: [1, 2, 3, 4], swap: { min: 5, usd: 10 } }], fault: [3, 0], time: { meter: 40, scope: 60 } };
{
  const v = brute(long, 'cheap swap');
  ok(v && v.swapBill && v.swapBill.total < v.parBill.total, 'cheap swap: swapBill ' + (v && v.swapBill && v.swapBill.total) + ' beats parBill ' + (v && v.parBill.total));
}
// 4. A rate that makes time dear: the same rig at two rates, totals follow the arithmetic.
{
  const a = S.validate(Object.assign({}, chain, { shop: { rate: 60 } })).parBill, b = S.validate(Object.assign({}, chain, { shop: { rate: 240 } })).parBill;
  ok(a.total === a.usd + a.min && b.total === b.usd + 4 * b.min, 'rate 60 and 240: total = usd + min * rate / 60');
}

/* ---------- billOf on the par lines of the authored jobs, and how par and parBill order them ---------- */
let inversions = 0, pairs = 0, jobs = 0, exactJobs = 0;
const table = [];
for (const set of SC.sets()) {
  const rows = [];
  for (const j of set.jobs) {
    if (!j.rig) {
      // A deep system with no flat rig (a whole car): its bill is the level engine's, over the whole tree.
      const L = require('../src/levels.js'), v = L.validate(j.tree, 200000), b = v.parBill;
      jobs++;
      if (b && b.exact) exactJobs++;
      ok(v.ok && b && b.exact, j.id + ': exact parBill (level engine)');
      if (!b) continue;
      const cu = L.culprit(v.T), G = L.replay(v.T, v.line.concat([{ k: 'fix', b: cu.b, p: cu.p, mode: cu.mode }]));
      const pr = L._.priceLine(v.T, v.line.map(a => Object.assign({}, a, { n: v.T.nodeOf[a.b] ? v.T.nodeOf[a.b][a.p] : undefined, c: a.k === 'enter' ? v.T.B[a.b].parts[a.box].b : undefined })).concat([{ k: 'fix', n: v.T.nodeOf[cu.b][cu.p] }]));
      ok(G.solved && G.verdict === 'proven' && G.bill.min === pr.min && G.bill.usd === pr.usd && G.bill.total === totalOf(pr.min, pr.usd, v.T.bill.rate), j.id + ': the bill prices the par line and its fix ($' + G.bill.total + ')');
      const P = L.replay(v.T, b.line);
      ok(P.verdict === 'proven' && P.bill.total <= b.total, j.id + ': the parBill line proves it within parBill');
      ok(b.total === totalOf(b.min, b.usd, v.T.bill.rate), j.id + ': parBill arithmetic');
      rows.push([v.par, b.total]);
      table.push(j.id + ' ' + v.par + '/$' + b.total);
      continue;
    }
    const v = S.validate(j.rig, 400000), b = v.parBill;
    jobs++;
    if (b && b.exact) exactJobs++;
    ok(v.ok && b && b.exact, j.id + ': exact parBill');
    if (!b) continue;
    // A healthy inspection has no culprit: its par line ends in a signoff instead of a fix.
    const C = v.C, cu = S.culprit(C), last = v.line[v.line.length - 1];
    const finish = cu ? [{ k: 'fix', p: cu.p, mode: cu.mode }] : (last && last.k === 'signoff' ? [] : [{ k: 'signoff' }]);
    const withFix = v.line.concat(finish);
    const pb = S.billOf(C, withFix);
    let m = 0, u = 0;
    withFix.forEach(a => { const c = S.billCost(C, a); m += c.min; u += c.usd; });
    ok(pb.solved && pb.min === m && pb.usd === u && pb.total === totalOf(m, u, 90), j.id + ': billOf prices the par line and its fix ($' + pb.total + ')');
    const lb = S.billOf(C, b.line);
    ok(lb.verdict === (cu ? 'proven' : 'cleared') && lb.total <= b.total, j.id + ': the parBill line ' + (cu ? 'proves it' : 'clears it') + ' within parBill');
    ok(b.total === totalOf(b.min, b.usd, 90), j.id + ': parBill arithmetic');
    rows.push([v.par, b.total]);
    table.push(j.id + ' ' + v.par + '/$' + b.total);
  }
  for (let a = 0; a < rows.length; a++) for (let c = a + 1; c < rows.length; c++) { pairs++; if ((rows[a][0] - rows[c][0]) * (rows[a][1] - rows[c][1]) < 0) inversions++; }
}
ok(jobs >= 19 && exactJobs === jobs, 'every authored job has an exact parBill (' + exactJobs + ' of ' + jobs + ')');

ok(bruteChecked >= 60, 'parBill checked against the brute force on at least 60 rigs (' + bruteChecked + ', skipped ' + bruteSkipped + ')');
ok(nestedChecked >= 10, 'nested rigs among them (' + nestedChecked + ')');
ok(customChecked >= 20, 'rigs with custom costs among them (' + customChecked + ')');
console.log('authored par/parBill: ' + table.join(', '));
console.log('signal bill: brute force agrees on ' + bruteChecked + ' rigs (' + nestedChecked + ' nested, ' + customChecked + ' custom costs, skipped ' + bruteSkipped + '), ' +
  jobs + ' authored jobs exact, par and parBill disagree on ' + inversions + ' of ' + pairs + ' pairs in a set, ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
