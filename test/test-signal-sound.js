/* Soundness of the signal engine against a brute force that shares no code with it.

   Everything below is written again from the rules in the brief: its own signal model (objects with a level and a
   shape), its own transfers and faults, its own short spill-over, its own module ports, its own list of every
   (part, mode) a rig could have. It plays random cases on generated rigs and, after every step, rebuilds the set
   of (part, mode) that fit everything seen so far and compares it with the engine's. It checks that the real fault
   is never ruled out, that no fix is stamped PROVEN while another (part, mode) still fits, that the engine's
   readings match its own, and, on small rigs, that par equals its own exhaustive minimax. */
'use strict';
const S = require('../src/signal.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 15) console.log('  FAIL: ' + msg); } }

/* ---------- the rules, again ---------- */
const NONE = { l: 0, s: 'steady' };
const sig = (l, s) => (l <= 0 ? NONE : { l: Math.min(3, l), s });
const BAD = ['steady', 'clock', 'slow', 'rounded', 'noisy', 'gappy'];
const worst = (a, b) => (BAD.indexOf(a) > BAD.indexOf(b) ? a : b);
const SHAPE_NO = { steady: 0, clock: 1, rounded: 2, noisy: 3, gappy: 4, slow: 5 };
const num = x => (x.l === 0 ? 0 : x.l * 8 + SHAPE_NO[x.s]);
const coarseOf = x => (x.l === 0 ? 'none' : x.l + (x.s === 'steady' ? 's' : 'f'));
const engineCoarse = k => (k === 0 ? 'none' : (k >> 1) + (k & 1 ? 'f' : 's'));

function transfer(t, A, B, on, setting) {
  if (t === 'limit') return A.l > setting ? sig(A.l, 'gappy') : A;      // over the setting: trips and resets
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
  // the extended modes: on limit and sensor always, on the old types only in a rig marked modes2 or holding a limit or sensor
  high: (t, ext) => t === 'sensor' || (ext && ['supply', 'regulator', 'buffer', 'wire'].includes(t)),
  trips: t => t === 'limit',
  drift: t => t === 'sensor'
};
const MODE_NAMES = ['dead', 'stuck', 'weak', 'noisy', 'gappy', 'rounded', 'slow', 'short', 'high', 'trips', 'drift'];
const isExt = rig => !!rig.modes2 || rig.parts.some(p => p.t === 'limit' || p.t === 'sensor');
function broken(mode, X) {
  if (mode === 'trips') return X;               // handled by lowering the setting in run()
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
// One rig, one setting (switch positions by part index), one fault or none: every part's signal.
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
  // Nesting: a module's parent is the module whose sub lists it; what it holds is its own parts and, recursively,
  // what its children hold.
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
// Probe: every module around the part is open, or the part is a port of some module around it whose own
// surrounding modules are all open (the system counts as always open).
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

/* ---------- an exhaustive minimax of its own ---------- */
function myPar(rig, W, H0, cfg0, cap) {
  const P = rig.parts, n = P.length, nM = W.mods.length, memo = new Map();
  let nodes = 0;
  function cost(k, p) { return (k === 'meter' ? 1 : 2) + (P[p].b && !P[p].s ? 1 : 0); }
  function can(H, cfg, met, sco, open, k) {
    if (H.length === 1 && canFix(W, open, W.faults[H[0]].p)) return true;
    if (k <= 0) return false;
    const key = [cfg, [...met].sort().join(','), [...sco].sort().join(','), [...open].sort().join(','), H.join(','), k].join('|');
    if (memo.has(key)) return memo.get(key);
    if (++nodes > cap) throw new Error('cap');
    let res = false;
    const tryClasses = (groups, ncfg, nmet, nsco, nopen, c) => {
      if (c > k) return false;
      for (const g of groups) if (!can(g, ncfg, nmet, nsco, nopen, k - c)) return false;
      return true;
    };
    for (let p = 0; p < n && !res; p++) {
      if (!canProbe(rig, W, open, p) || sco.has(p)) continue;
      for (const kind of met.has(p) ? ['scope'] : ['meter', 'scope']) {
        const by = new Map();
        for (const h of H) { const r = W.sims[h][cfg][p], key2 = kind === 'meter' ? r.l : num(r); if (!by.has(key2)) by.set(key2, []); by.get(key2).push(h); }
        if (by.size < 2) continue;                  // a probe that splits nothing can be taken later at the same cost
        const nm = new Set(met), ns = new Set(sco);
        if (kind === 'meter') nm.add(p); else ns.add(p);
        if (tryClasses([...by.values()], cfg, nm, ns, open, cost(kind, p))) { res = true; break; }
      }
    }
    for (let b = 0; b < W.switches.length && !res; b++) {
      const nc = cfg ^ (1 << b), by = new Map();
      for (const h of H) { const key2 = view(rig, W, W.sims[h], nc, met, sco); if (!by.has(key2)) by.set(key2, []); by.get(key2).push(h); }
      if (tryClasses([...by.values()], nc, met, sco, open, 1)) res = true;
    }
    for (let m = 0; m < nM && !res; m++) {
      if (open.has(m) || !canReach(W, open, m)) continue;
      const no = new Set(open); no.add(m);
      if (tryClasses([H], cfg, met, sco, no, 1)) res = true;
    }
    memo.set(key, res);
    return res;
  }
  for (let k = 0; k <= 14; k++) if (can(H0, cfg0, new Set(), new Set(), new Set(), k)) return { par: k, nodes };
  return { par: -1, nodes };
}

/* ---------- random play ---------- */
const R = S.rng(424242);
const ri = k => Math.floor(R() * k);
let rigs = 0, steps = 0, proofs = 0, parChecked = 0, parSkipped = 0, fixesChecked = 0, swaps = 0;
function play(rig, label, games, checkPar) {
  const v = S.validate(rig);
  ok(v.ok, label + ' is fair');
  if (!v.ok) return;
  rigs++;
  const C = v.C, W = world(rig), P = rig.parts, n = P.length;
  const truthIdx = W.faults.findIndex(f => f.p === rig.fault[0] && f.mi === rig.fault[1]);
  const pos0 = {}; W.switches.forEach(s => { pos0[s] = P[s].on ? 1 : 0; });
  const cfg0 = cfgOf(W, pos0);
  ok(cfg0 === C.cfg0, label + ': same starting setting');
  // Its own readings of the true fault match the engine's, everywhere.
  for (let c = 0; c < W.settings.length; c++) for (let p = 0; p < n; p++) {
    const mine = num(W.sims[truthIdx][c][p]), theirs = C.hyps[C.trueH].sig[c * n + p], healthy = num(run(rig, W.settings[c], null)[p]);
    if (mine !== theirs) ok(false, label + ': the true fault reads ' + theirs + ' at part ' + p + ' in setting ' + c + ', the rules say ' + mine);
    if (healthy !== C.healthy[c * n + p]) ok(false, label + ': healthy reading differs at part ' + p);
  }
  const fits = (hist, fixedOut) => W.faults.map((f, i) => i).filter(i => !fixedOut.has(W.faults[i].p) &&
    hist.every(h => view(rig, W, W.sims[i], h.cfg, h.met, h.sco) === h.seen));
  const keyOf = i => W.faults[i].p + ':' + W.faults[i].mi;
  if (checkPar && v.exact) {
    const G0 = S.newGame(C);
    const start = fits([{ cfg: cfg0, met: new Set(), sco: new Set(), seen: view(rig, W, W.sims[truthIdx], cfg0, new Set(), new Set()) }], new Set());
    try {
      const mp = myPar(rig, W, start, cfg0, 400000);
      ok(mp.par === v.par, label + ': par ' + v.par + ' matches an independent minimax (' + mp.par + ')');
      parChecked++;
    } catch (e) { if (e.message !== 'cap') throw e; parSkipped++; }
    void G0;
  }
  for (let g = 0; g < games; g++) {
    const G = S.newGame(C), met = new Set(), sco = new Set(), open = new Set(), out = new Set(), pos = Object.assign({}, pos0);
    const hist = [];
    const note = () => hist.push({ cfg: cfgOf(W, pos), met: new Set(met), sco: new Set(sco), seen: view(rig, W, W.sims[truthIdx], cfgOf(W, pos), met, sco) });
    note();
    const compare = (where) => {
      const mine = fits(hist, out).map(keyOf).sort().join(' ');
      const theirs = S.hypsLeft(G).map(h => h.p + ':' + h.mode).sort().join(' ');
      ok(mine === theirs, label + ', game ' + g + ', ' + where + ': engine and brute force agree on what still fits (' + theirs + ' vs ' + mine + ')');
      ok(G.H.indexOf(C.trueH) >= 0, label + ', game ' + g + ': the true fault is never removed');
    };
    compare('opening');
    for (let step = 0; step < 30 && !G.solved && !G.failed; step++) {
      const roll = R();
      let a;
      if (roll < 0.06) a = { k: 'fix', p: ri(n), mode: MODE_NAMES[ri(MODE_NAMES.length)] };
      else if (roll < 0.1 && W.mods.length) a = { k: 'swap', m: ri(W.mods.length) };
      else if (roll < 0.18 && G.H.length === 1) { const h = S.hypsLeft(G)[0]; a = { k: 'fix', p: h.p, mode: MODE_NAMES[h.mode] }; }
      else if (roll < 0.3 && W.switches.length) a = { k: 'flip', p: W.switches[ri(W.switches.length)] };
      else if (roll < 0.4 && W.mods.length) a = { k: 'open', m: ri(W.mods.length) };
      else if (roll < 0.47) { const h = S.suggest(G); a = h || { k: 'meter', p: ri(n) }; }
      else a = { k: R() < 0.5 ? 'meter' : 'scope', p: ri(n) };
      const hb = fits(hist, out);
      // Its own idea of whether the action is allowed.
      let allowed;
      if (a.k === 'meter') allowed = canProbe(rig, W, open, a.p) && !met.has(a.p) && !sco.has(a.p);
      else if (a.k === 'scope') allowed = canProbe(rig, W, open, a.p) && !sco.has(a.p);
      else if (a.k === 'flip') allowed = true;
      else if (a.k === 'open') allowed = !open.has(a.m) && canReach(W, open, a.m);
      else if (a.k === 'swap') allowed = canReach(W, open, a.m);
      else allowed = canFix(W, open, a.p) && VALID[a.mode](P[a.p].t, isExt(rig));
      const st = S.act(G, a);
      ok(!!st === allowed, label + ', game ' + g + ': ' + JSON.stringify(a) + ' should be ' + (allowed ? 'allowed' : 'refused'));
      if (!st) continue;
      steps++;
      if (a.k === 'meter') { met.add(a.p); }
      else if (a.k === 'scope') { sco.add(a.p); met.delete(a.p); }
      else if (a.k === 'flip') pos[a.p] ^= 1;
      else if (a.k === 'open') open.add(a.m);
      if (a.k === 'meter' || a.k === 'scope') {
        const r = W.sims[truthIdx][cfgOf(W, pos)][a.p];
        ok(st.val === (a.k === 'meter' ? r.l : num(r)), label + ': the engine reads what the rules say at a probe');
      }
      if (a.k === 'meter' || a.k === 'scope' || a.k === 'flip' || a.k === 'open') note();
      if (a.k === 'fix') {
        fixesChecked++;
        const t = W.faults[truthIdx];
        ok(st.ok === (a.p === t.p), label + ': a fix is right exactly when it names the broken part');
        if (st.ok) {
          const exact = hb.length === 1 && hb[0] === truthIdx && t.mode === a.mode;
          ok(st.proven === exact, label + ', game ' + g + ': proven only when one (part, mode) fits, and it is the one named (' + hb.map(keyOf).join(' ') + ')');
          if (st.proven) proofs++;
          ok(st.rightMode === (t.mode === a.mode), label + ': right mode is reported truly');
        } else out.add(a.p);
      }
      if (a.k === 'swap') {
        const inside = W.mods[a.m].inside.has(W.faults[truthIdx].p);
        ok(st.ok === inside && (!inside || G.verdict === 'repaired'), label + ': a swap repairs exactly when the fault is on that board');
        if (inside) { swaps++; ok(S.score(G) === G.tests + 3 * G.wrong + [4, 3, 2][W.mods[a.m].depth - 1], label + ': a swap at depth ' + W.mods[a.m].depth + ' costs ' + [4, 3, 2][W.mods[a.m].depth - 1]); }
        if (!inside) for (const q of W.mods[a.m].inside) out.add(q);
      }
      if (!G.solved && !G.failed) compare('step ' + step + ' ' + a.k);
    }
  }
}
let small = 0;
for (let s = 0; s < 40; s++) { const rig = S.generate2(9000 + s, 0); play(rig, 'level 0 rig ' + (9000 + s), 6, true); small++; }
for (let s = 0; s < 25; s++) { const rig = S.generate2(9100 + s, 1); play(rig, 'level 1 rig ' + (9100 + s), 6, true); }
for (let s = 0; s < 15; s++) { const rig = S.generate2(9200 + s, 2); play(rig, 'level 2 rig ' + (9200 + s), 5, true); }
ok(rigs >= 60, 'enough rigs (' + rigs + ')');
ok(parChecked >= 40, 'enough par checks (' + parChecked + ')');
ok(proofs > 30, 'enough proven fixes to mean something (' + proofs + ')');
const firstRigs = rigs, firstPar = parChecked;

/* ---------- nested modules, limits, sensors and the extended modes ---------- */
// Hand rigs written from the brief: a three-deep cabinet, a short-cycling furnace, an overcharging alternator.
const handRigs = [
  ['three-deep cabinet', { parts: [
    { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'switch', x: 1, y: 0, n: 'A', i: [0], on: 1 }, { t: 'wire', x: 2, y: 0, n: 'W1', i: [1] },
    { t: 'buffer', x: 3, y: 0, n: 'D', i: [2] }, { t: 'wire', x: 4, y: 0, n: 'W2', i: [3] }, { t: 'wire', x: 5, y: 0, n: 'W3', i: [4] },
    { t: 'wire', x: 5, y: 1, n: 'W4', i: [4] }, { t: 'load', x: 6, y: 0, n: 'L1', i: [5] }, { t: 'load', x: 6, y: 1, n: 'L2', i: [6] }],
    modules: [{ id: 'O', name: 'O', parts: [2], sub: [1] }, { id: 'M', name: 'M', parts: [3, 6], sub: [2] }, { id: 'I', name: 'I', parts: [4, 5] }], fault: [4, 0] }],
  ['furnace', { parts: [
    { t: 'supply', x: 0, y: 0, n: 'Gas', i: [] }, { t: 'switch', x: 1, y: 0, n: 'Stat', i: [0], on: 1 }, { t: 'wire', x: 2, y: 0, n: 'Burner', i: [1] },
    { t: 'wire', x: 3, y: 0, n: 'Filter', i: [2] }, { t: 'limit', x: 4, y: 0, n: 'Limit', i: [3], max: 2 }, { t: 'sensor', x: 4, y: 1, n: 'Duct', i: [3] },
    { t: 'load', x: 5, y: 0, n: 'Vents', i: [4] }, { t: 'meter', x: 5, y: 1, n: 'Gauge', i: [5] }],
    modules: [{ id: 'C', name: 'C', parts: [2], sub: [1] }, { id: 'B', name: 'B', parts: [3, 4] }], fault: [3, 8] }],
  ['overcharge', { parts: [
    { t: 'supply', x: 0, y: 0, n: 'Alt', i: [] }, { t: 'regulator', x: 1, y: 0, n: 'Reg', i: [0] }, { t: 'wire', x: 2, y: 0, n: 'Lead', i: [1] },
    { t: 'limit', x: 2, y: 1, n: 'Relay', i: [1], max: 2 }, { t: 'sensor', x: 3, y: 2, n: 'Sense', i: [2] }, { t: 'load', x: 3, y: 0, n: 'Battery', i: [2] },
    { t: 'load', x: 3, y: 1, n: 'Lamp', i: [3] }, { t: 'meter', x: 4, y: 2, n: 'Gauge', i: [4] }], fault: [1, 8] }],
  ['early relay', { parts: [
    { t: 'supply', x: 0, y: 0, n: 'Alt', i: [] }, { t: 'switch', x: 1, y: 0, n: 'Key', i: [0], on: 1 }, { t: 'limit', x: 2, y: 0, n: 'Relay', i: [1], max: 3 },
    { t: 'limit', x: 2, y: 1, n: 'Cap', i: [1], max: 2 }, { t: 'load', x: 3, y: 0, n: 'Lamp', i: [2] }, { t: 'load', x: 3, y: 1, n: 'Horn', i: [3] }],
    modules: [{ id: 'P', name: 'P', parts: [2, 3] }], fault: [3, 9] }]
];
for (const [name, r] of handRigs) {
  // the brief's readings, from its own simulation
  const W = world(r), pos = {}; W.switches.forEach(s => { pos[s] = r.parts[s].on ? 1 : 0; });
  const f = W.faults.find(x => x.p === r.fault[0] && x.mi === r.fault[1]);
  const seen = run(r, pos, f);
  if (name === 'furnace') ok(seen[6].l === 3 && seen[6].s === 'gappy' && seen[7].l === 3 && seen[7].s === 'steady', 'furnace: the vents cycle high, the duct reads high');
  if (name === 'overcharge') ok(seen[5].l === 3 && seen[6].l === 3 && seen[6].s === 'gappy', 'overcharge: battery high, the relay on the same feed trips');
  play(r, name, 10, true);
}
let nestedRigs = 0, threshRigs = 0;
for (let s = 0; s < 45; s++) {
  const rig = S.generate2(9300 + s, 3, { nest: true });
  if (rig.modules.some(m => m.sub && m.sub.length)) nestedRigs++;
  if (rig.parts.some(p => p.t === 'limit' || p.t === 'sensor') || rig.fault[1] >= 8) threshRigs++;
  play(rig, 'nested rig ' + (9300 + s), 5, true);
}
ok(rigs - firstRigs >= 45, 'at least 40 nested or threshold rigs played (' + (rigs - firstRigs) + ')');
ok(nestedRigs >= 40, 'generated nested rigs (' + nestedRigs + ')');
ok(parChecked - firstPar >= 25, 'par checked against the independent minimax on nested and threshold rigs (' + (parChecked - firstPar) + ')');
ok(swaps > 10, 'enough right swaps to check their cost (' + swaps + ')');
console.log('signal sound: ' + rigs + ' rigs (' + (rigs - firstRigs) + ' nested or threshold: ' + nestedRigs + ' nested generated, ' + threshRigs + ' with limits, sensors or new modes, 4 by hand), ' +
  steps + ' steps, ' + fixesChecked + ' fixes, ' + proofs + ' proofs, ' + swaps + ' swaps, par checked on ' + parChecked + ' (' + (parChecked - firstPar) + ' new; skipped ' + parSkipped + '), ' +
  checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
