/* Senses: sound, heat, smell and a close look as evidence the engine reasons about (see SENSES in src/signal.js).

   Checked here: the sense table exhaustively (every sense, type, mode and pair of input and output codes) against a
   copy written again from the brief; every compiled sense reading of every hypothesis under every setting against an
   independent simulator; free and paid senses, their costs on the step and the bill, and every refusal; a hand-built
   car where smelling the burnt part beats metering, and an inspection where only heat can find a supply running high;
   elimination in random play on generated sense rigs against an independent brute force that shares no code with the
   engine (its own signal model, sense rules, access rules and view), with legality of every action; par and parBill
   against an independent exhaustive minimax on small rigs; share codes; manual and expected; hints; inspections and
   comebacks with senses; the generator's determinism, fairness, timing and the share of jobs a sense solves cheaper.
   Usage: node test/test-signal-sense.js [generated rigs per level for the generator sweep, default 10] */
'use strict';
const S = require('../src/signal.js');
const PER = +process.argv[2] || 10;
let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = x => JSON.parse(JSON.stringify(x));
const t00 = Date.now();

/* ---------- the rules, again (as test-signal-bill.js writes them) ---------- */
const NONE = { l: 0, s: 'steady' };
const sig = (l, s) => (l <= 0 ? NONE : { l: Math.min(3, l), s });
const BAD = ['steady', 'clock', 'slow', 'rounded', 'noisy', 'gappy'];
const worst = (a, b) => (BAD.indexOf(a) > BAD.indexOf(b) ? a : b);
const SHAPE_NO = { steady: 0, clock: 1, rounded: 2, noisy: 3, gappy: 4, slow: 5 };
const SHAPE_OF = ['steady', 'clock', 'rounded', 'noisy', 'gappy', 'slow'];
const num = x => (x.l === 0 ? 0 : x.l * 8 + SHAPE_NO[x.s]);
const fromNum = c => (c >> 3 === 0 ? NONE : { l: c >> 3, s: SHAPE_OF[c & 7] });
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

/* ---------- the senses, again, from the brief ---------- */
const POWER = ['supply', 'wire', 'switch', 'fuse', 'regulator', 'buffer', 'load', 'limit'];
const APPLIES = { sound: ['load', 'buffer'], heat: POWER, smell: POWER, look: ['wire', 'switch', 'fuse'] };
const SENSE_NAMES = ['sound', 'heat', 'smell', 'look'];
const READS = { sound: ['quiet', 'steady', 'pulsing', 'buzzing', 'stuttering', 'clicking'], heat: ['cold', 'warm', 'hot'], smell: ['nothing', 'burnt'], look: ['clean', 'corroded', 'loose', 'blown'] };
// What a technician notices at a part of type t, broken with mode (a name, or null when healthy), input A, output O.
function feel(t, sense, mode, A, O) {
  if (!APPLIES[sense].includes(t)) return null;
  if (sense === 'sound') {
    if (t === 'load') return O.l === 0 ? 'quiet' : { steady: 'steady', clock: 'pulsing', rounded: 'pulsing', slow: 'pulsing', noisy: 'buzzing', gappy: 'stuttering' }[O.s];
    if (A.l === 0 || mode === 'dead' || mode === 'stuck' || mode === 'short') return 'quiet';
    return A.s === 'gappy' ? 'stuttering' : 'clicking';
  }
  if (sense === 'heat') {
    if (mode === 'short') return A.l > 0 ? 'hot' : 'cold';
    if (O.l === 3) return 'warm';
    if (mode === 'high' && O.l > 0) return 'warm';
    if (t === 'regulator' && A.l === 3) return 'warm';
    return 'cold';
  }
  if (sense === 'smell') return mode === 'short' ? 'burnt' : 'nothing';
  if (mode === 'gappy') return 'loose';
  if (mode === 'weak' && t === 'wire') return 'corroded';
  if (mode === 'dead' && t === 'fuse') return 'blown';
  return 'clean';
}

/* ---------- 1. the table, exhaustively ---------- */
let tableChecks = 0;
ok(eq(S.SENSES, SENSE_NAMES), 'SENSES are sound, heat, smell, look');
ok(eq(S.SENSE_READS, READS), 'SENSE_READS as in the brief');
ok(S.SENSE_TIME === 2 && eq(S.MODULE_SENSES, [1, 2]), 'a paid sense takes 2 minutes; heat and smell work on a module');
for (let si = 0; si < 4; si++) {
  const sn = SENSE_NAMES[si];
  for (const t of S.TYPES2) {
    ok(S.senseOk(t, si) === APPLIES[sn].includes(t) && S.senseOk(t, sn) === S.senseOk(t, si), sn + ' applies to ' + t + ': ' + APPLIES[sn].includes(t));
    const modes = [null].concat(MODE_NAMES.filter(m => VALID[m](t, true)));
    for (const m of modes) for (const a of S.CODES) for (const o of S.CODES) {
      const mine = feel(t, sn, m, fromNum(a), fromNum(o)), theirs = S.senseRead(t, si, m === null ? -1 : MODE_NAMES.indexOf(m), a, o);
      tableChecks++;
      if ((mine === null ? -1 : READS[sn].indexOf(mine)) !== theirs) ok(false, sn + ' at ' + t + ' ' + m + ' in ' + a + ' out ' + o + ': ' + mine + ' vs ' + theirs);
      if (sn === 'sound' && t === 'load') {
        // Never against the coarse reading (src/synth.js plays the load's code): quiet exactly when none, steady exactly when steady.
        const c = S.coarse(o);
        if ((theirs === 0) !== (c === 0) || (theirs === 1) !== (c > 0 && !(c & 1))) ok(false, 'load sound ' + theirs + ' contradicts coarse ' + c);
      }
    }
  }
}
ok(S.senseRead('load', 'look', -1, 16, 16) === -1 && S.senseRead('and', 1, -1, 16, 16) === -1 && S.senseRead('wire', 9, -1, 16, 16) === -1, 'senseRead is -1 where the sense does not apply');
ok(S.senseIndex('heat') === 1 && S.senseIndex(3) === 3 && S.senseIndex(4) === -1 && S.senseIndex('taste') === -1, 'senseIndex');

/* ---------- the independent world of a rig, senses included ---------- */
function world(rig) {
  const P = rig.parts, switches = P.map((p, i) => (p.t === 'switch' ? i : -1)).filter(i => i >= 0);
  const settings = [];
  for (let c = 0; c < 1 << switches.length; c++) { const pos = {}; switches.forEach((s, b) => { pos[s] = (c >> b) & 1; }); settings.push(pos); }
  const RM = rig.modules || [], parentOf = RM.map((_, k) => RM.findIndex(o => (o.sub || []).includes(k)));
  const holds = k => RM[k].parts.concat(...(RM[k].sub || []).map(holds));
  const mods = RM.map((m, k) => {
    const inside = new Set(holds(k)), ports = new Set();
    for (const q of inside) {
      if (isOutput(P[q].t)) ports.add(q);
      P.forEach((r, j) => { if (!inside.has(j) && r.i.includes(q)) ports.add(q); });
    }
    return { inside, ports, parent: parentOf[k] };
  });
  // Sense points: parts first (part order, then sense order), then heat and smell on modules.
  const points = [];
  P.forEach((p, i) => SENSE_NAMES.forEach((sn, si) => { if (APPLIES[sn].includes(p.t)) points.push({ p: i, s: si }); }));
  mods.forEach((m, k) => [1, 2].forEach(si => { if ([...m.inside].some(q => APPLIES[SENSE_NAMES[si]].includes(P[q].t))) points.push({ m: k, s: si }); }));
  const ptKey = pt => (pt.m !== undefined ? 'm' + pt.m : 'p' + pt.p) + ':' + pt.s;
  const free = new Set();
  if (Array.isArray(rig.free)) rig.free.forEach(f => { const si = typeof f.s === 'string' ? SENSE_NAMES.indexOf(f.s) : f.s; if (APPLIES[SENSE_NAMES[si]] && APPLIES[SENSE_NAMES[si]].includes(P[f.p].t)) free.add('p' + f.p + ':' + si); });
  else P.forEach((p, i) => { if (p.t === 'load') free.add('p' + i + ':0'); });
  function senseOf(fault, out, pt) {
    const one = q => { const r = feel(P[q].t, SENSE_NAMES[pt.s], fault && fault.p === q ? fault.mode : null, P[q].i.length ? out[P[q].i[0]] : NONE, out[q]); return READS[SENSE_NAMES[pt.s]].indexOf(r); };
    if (pt.m === undefined) return one(pt.p);
    let best = 0;
    for (const q of mods[pt.m].inside) if (APPLIES[SENSE_NAMES[pt.s]].includes(P[q].t)) best = Math.max(best, one(q));
    return best;
  }
  function picture(fault) {
    return settings.map(pos => { const out = run(rig, pos, fault); return { out, sen: points.map(pt => senseOf(fault, out, pt)) }; });
  }
  const healthy = picture(null), ext = isExt(rig), faults = [];
  P.forEach((p, i) => MODE_NAMES.forEach((m, mi) => {
    if (!VALID[m](p.t, ext)) return;
    const f = { p: i, mode: m, mi }, pic = picture(f);
    if (pic.some((c, ci) => c.out.some((x, j) => num(x) !== num(healthy[ci].out[j])) || c.sen.some((x, j) => x !== healthy[ci].sen[j]))) { f.pic = pic; faults.push(f); }
  }));
  if (rig.inspect) faults.push({ p: -1, mode: 'none', mi: -1, pic: healthy });
  return { switches, settings, mods, points, ptKey, free, faults, healthy };
}
const cfgOf = (W, pos) => W.switches.reduce((c, s, b) => c | (pos[s] << b), 0);
const closedAround = (W, open, p) => W.mods.map((m, k) => k).filter(k => W.mods[k].inside.has(p) && !open.has(k));
const probeOk = (rig, W, open, p) => !(rig.parts[p].s && !isOutput(rig.parts[p].t)) && closedAround(W, open, p).every(k => W.mods[k].ports.has(p));
const fixOk = (W, open, p) => p < 0 || closedAround(W, open, p).length === 0;
const reachOk = (W, open, m) => W.mods[m].parent < 0 || open.has(W.mods[m].parent);
// QUICK LOOK: smell (2) and look (3) are never bought; every one in reach is perceived for free (quickAdd).
function senseOk(rig, W, st, pt) { return pt.s !== 2 && pt.s !== 3 && senseReach(rig, W, st, pt); }
function withQuick(rig, W, st) { const ns = Object.assign({}, st, { sen: new Set(st.sen) }); quickAdd(rig, W, ns); return ns; }
// A part is noticed only in plain view (no closed module around it, ports included); a module's smell from outside.
function quickAdd(rig, W, st) { W.points.forEach(pt => { if ((pt.s === 2 || pt.s === 3) && senseReach(rig, W, st, pt) && (pt.m !== undefined || closedAround(W, st.open, pt.p).length === 0)) st.sen.add(W.ptKey(pt)); }); }
function senseReach(rig, W, st, pt) {
  const key = W.ptKey(pt);
  if (!W.points.some(q => W.ptKey(q) === key) || W.free.has(key) || st.sen.has(key)) return false;
  if (pt.m !== undefined) return !st.open.has(pt.m) && (pt.s === 2 || reachOk(W, st.open, pt.m));
  return closedAround(W, st.open, pt.p).every(k => W.mods[k].ports.has(pt.p));
}
function view(rig, W, f, st) {
  const c = f.pic[st.cfg], v = [];
  rig.parts.forEach((p, i) => { if (isOutput(p.t)) v.push('c' + i + coarseOf(c.out[i])); });
  rig.parts.forEach((p, i) => { if (st.sco.has(i)) v.push('s' + i + num(c.out[i])); else if (st.met.has(i)) v.push('m' + i + c.out[i].l); });
  W.points.forEach((pt, j) => { const k = W.ptKey(pt); if (W.free.has(k) || st.sen.has(k)) v.push(k + '=' + c.sen[j]); });
  return v.join(' ');
}
const hname = f => (f.p < 0 ? 'none' : f.p + ':' + f.mi);
const engineNames = (C, H) => H.map(h => (C.hyps[h].p < 0 ? 'none' : C.hyps[h].p + ':' + C.hyps[h].m)).sort();

/* ---------- 2. every compiled reading against the independent world ---------- */
const seenTriples = new Set();
function compareCompiled(rig, tag) {
  const C = S.compile(rig), W = world(rig);
  const eKey = pt => (pt.m >= 0 ? 'm' + pt.m : 'p' + pt.p) + ':' + pt.s;
  ok(C.senses && C.nSP === W.points.length && eq(C.spts.map(eKey), W.points.map(W.ptKey)), tag + ': the sense points');
  ok(eq(C.freeS.map(x => eKey(C.spts[x])).sort(), [...W.free].sort()), tag + ': the free senses');
  ok(eq(C.hyps.map(h => (h.p < 0 ? 'none' : h.p + ':' + h.m)).sort(), W.faults.map(hname).sort()), tag + ': the hypotheses (a fault counts when a signal or a sense changes)');
  const byName = {};
  W.faults.forEach(f => { byName[hname(f)] = f; });
  let bad = 0;
  C.hyps.forEach(h => {
    const f = byName[h.p < 0 ? 'none' : h.p + ':' + h.m];
    if (!f) return;
    for (let c = 0; c < C.nCfg; c++) for (let j = 0; j < C.nSP; j++) {
      if (h.sen[c * C.nSP + j] !== f.pic[c].sen[j]) bad++;
      const pt = C.spts[j];
      if (pt.m < 0 && f.p === pt.p && h.sen[c * C.nSP + j] !== C.senHealthy[c * C.nSP + j]) seenTriples.add(SENSE_NAMES[pt.s] + ' ' + rig.parts[pt.p].t + ' ' + f.mode);
    }
  });
  ok(bad === 0, tag + ': every sense reading of every hypothesis under every setting (' + bad + ' differ)');
  return { C, W };
}

/* ---------- 3. free and paid senses, costs and refusals ---------- */
// A supply, a switch, a fuse, a sealed relay inside a module (with a nested board holding a wire), a load and a gauge.
const bench = { title: 'Bench', senses: 1, parts: [
  { t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'switch', x: 1, y: 0, n: 'K', i: [0], on: 1 },
  { t: 'fuse', x: 2, y: 0, n: 'F', i: [1] }, { t: 'buffer', x: 3, y: 0, n: 'R', i: [2], s: 1 },
  { t: 'wire', x: 4, y: 0, n: 'W', i: [3] }, { t: 'wire', x: 4, y: 1, n: 'V', i: [3], b: 1 },
  { t: 'load', x: 5, y: 0, n: 'L', i: [4] }, { t: 'meter', x: 5, y: 1, n: 'G', i: [5] }],
  modules: [{ id: 'O', name: 'Outer', parts: [3], sub: [1] }, { id: 'I', name: 'Inner', parts: [4, 5] }], fault: [2, 4] };
const vb = S.validate(bench, 400000);
ok(vb.ok, 'the bench validates: ' + vb.errors.join(' '));
compareCompiled(bench, 'bench');
{
  const C = vb.C, G = S.newGame(C);
  // QUICK LOOK: every smell and look point in reach is perceived from the start, for free; sound at the load is free by default.
  const rd = S.readings(G).sense, quick = rd.filter(r => r.s === 2 || r.s === 3);
  ok(G.sen.length > 0 && G.sen.every(x => C.spts[x].s === 2 || C.spts[x].s === 3) && rd.every(r => r.free), 'smell and look in reach are noticed for free, with the load heard for free');
  ok(rd.some(r => r.p === 6 && r.s === 0), 'the load is heard for free');
  ok(S.readings(G).sense.find(r => r.p === 6 && r.s === 0).code === 4, 'a gappy fuse: the load stutters');
  ok(!quick.some(r => r.p === 3) && quick.some(r => r.m === 1 && r.s === 2), 'the sealed relay behind a cover is not in reach; a smell from the nested module carries through the covers');
  const lookF = quick.find(r => r.p === 2 && r.s === 3);
  ok(lookF && lookF.code === 2, 'the loose fuse stands out at once (' + (lookF && lookF.code) + ')');
  ok(G.tests === 0 && G.bill.min === 0, 'noticing costs nothing');
  ok(S.act(G, { k: 'sense', p: 6, s: 'sound' }) === null, 'refused: sound at the load is free already');
  ok(S.act(G, { k: 'sense', p: 2, s: 'look' }) === null && S.act(G, { k: 'sense', m: 1, s: 'smell' }) === null, 'refused: smell and look are never paid tests');
  ok(S.act(G, { k: 'sense', p: 0, s: 'sound' }) === null, 'refused: a supply cannot be heard');
  ok(S.act(G, { k: 'sense', p: 2, s: 'taste' }) === null && S.act(G, { k: 'sense', p: 99, s: 1 }) === null && S.act(G, { k: 'sense', s: 1 }) === null, 'refused: an unknown sense or part');
  ok(S.act(G, { k: 'sense', p: 3, s: 'heat' }) === null, 'refused: the relay is inside a closed module (not a port)');
  ok(S.act(G, { k: 'sense', m: 0, s: 'sound' }) === null, 'refused: sound on a module');
  ok(S.act(G, { k: 'sense', m: 1, s: 'heat' }) === null, 'refused: heat on a nested module behind a closed one');
  ok(S.canSense(G, { p: 2, s: 'heat' }) && !S.canSense(G, { p: 4, s: 'look' }) && !S.canSense(G, { m: 1, s: 'smell' }) && !S.canSense(G, { p: 3, s: 'heat' }), 'canSense: heat can be bought; smell and look never');
  const st = S.act(G, { k: 'sense', p: 2, s: 'heat' });
  ok(st && st.k === 'sense' && st.p === 2 && st.s === 1 && st.c === 1 && eq(st.cost, { min: 2, usd: 0 }), 'a paid feel at the fuse: 1 test, 2 minutes');
  ok(G.tests === 1 && G.bill.min === 2 && G.sen.indexOf(C.spIdx[2 * 4 + 1]) >= 0, 'tests and bill count it; it is remembered');
  ok(S.act(G, { k: 'sense', p: 2, s: 'heat' }) === null, 'refused: read already');
  ok(S.sure(G) && S.sure(G).p === 2 && S.sure(G).mode === 4, 'the loose look proves the gappy fuse (' + G.H.length + ' left)');
  const before = G.sen.length;
  ok(S.act(G, { k: 'open', m: 0 }) && G.sen.length > before && G.sen.indexOf(C.spIdx[3 * 4 + 2]) >= 0, 'opening the outer cover brings the relay in reach: its smell is noticed at once');
  ok(S.act(G, { k: 'sense', p: 3, s: 0 }) && S.act(G, { k: 'open', m: 1 }), 'hear the relay, open the inner');
  ok(S.act(G, { k: 'sense', m: 0, s: 'heat' }) === null, 'refused: a module sense on an open module');
  const fl = S.act(G, { k: 'flip', p: 1 });
  const rs = S.readings(G).sense;
  ok(fl && rs.every(r => (r.p === 2 && r.s === 3 ? r.code === 2 : r.code === 0)), 'after the flip every sense is re-read: the switch is off, all quiet, and the fuse still looks loose');
  const fx = S.act(G, { k: 'fix', p: 2, mode: 'gappy' });
  ok(fx && fx.ok && G.verdict === 'proven', 'fix: proven (' + G.verdict + ')');
  // Custom minutes for a sense, in the bill tables, the manual and the code.
  const r2 = clone(bench);
  r2.time = { sense: 7 };
  const C2 = S.compile(S.sanitize2(r2)), G2 = S.newGame(C2);
  ok(S.billTables(C2).time.sense === 7 && S.act(G2, { k: 'sense', p: 2, s: 'heat' }).cost.min === 7 && S.manual(C2).bill.time.sense === 7, 'rig.time.sense sets the minutes');
  ok(S.billTables(clone(Object.assign(clone(bench), { senses: 0 }))).time.sense === undefined, 'a rig without senses has no sense minutes');
  // A free list replaces the default; an empty list makes nothing free.
  const r3 = Object.assign(clone(bench), { free: [{ p: 2, s: 'look' }] });
  const G3 = S.newGame(S.compile(S.sanitize2(r3)));
  ok(!S.readings(G3).sense.some(r => r.s === 0) && S.readings(G3).sense.some(r => r.p === 2 && r.s === 3) && G3.H.length === 1, 'a free look at the fuse: proven at once, and the load is no longer heard');
  const r4 = Object.assign(clone(bench), { free: [] });
  delete r4.senses;
  const C4 = S.compile(S.sanitize2(r4));
  ok(C4.senses && C4.freeS.length === 0 && S.readings(S.newGame(C4)).sense.every(r => r.s === 2 || r.s === 3), 'free: [] alone is a sense rig with nothing free but the quick look');
  ok(!S.validate(Object.assign(clone(bench), { free: [{ p: 0, s: 'look' }] })).ok, 'validate refuses a free sense that does not apply');
  ok(!S.validate(Object.assign(clone(bench), { free: 'all' })).ok && !S.validate(Object.assign(clone(bench), { free: [{ p: 40, s: 1 }] })).ok, 'validate refuses a malformed free list');
  // A rig without senses refuses every sense action and shows no sense readings.
  const plain = clone(bench); delete plain.senses;
  const GP = S.newGame(S.compile(plain));
  ok(S.act(GP, { k: 'sense', p: 2, s: 'look' }) === null && !('sense' in S.readings(GP)) && !('sen' in GP) && !S.canSense(GP, { p: 2, s: 3 }), 'no senses without the field');
  ok(!S.listActions(S.compile(plain), { cfg: 1, met: 0, sco: 0, opn: 0 }).some(a => a.k === 'sense'), 'no sense actions are listed without the field');
}

/* ---------- 4. the car: smelling the burnt part beats metering ---------- */
// The starter is dead. The relay and the starter cable sit in a starter circuit inside the engine bay; the fuse and
// the relay are buried, so a meter on them takes longer. The relay has shorted.
const car = { title: 'No crank', story: 'Turn the key: nothing.', senses: 1, parts: [
  { t: 'supply', x: 0, y: 0, n: 'Battery', i: [] }, { t: 'fuse', x: 1, y: 0, n: 'Starter fuse', i: [0], b: 1 },
  { t: 'wire', x: 1, y: 1, n: 'Dash feed', i: [0] }, { t: 'buffer', x: 2, y: 0, n: 'Starter relay', i: [1], b: 1 },
  { t: 'wire', x: 3, y: 0, n: 'Starter cable', i: [3] }, { t: 'load', x: 4, y: 0, n: 'Starter', i: [4] },
  { t: 'load', x: 2, y: 1, n: 'Dash lamp', i: [2] }],
  modules: [{ id: 'EB', name: 'Engine bay', parts: [1], sub: [1] }, { id: 'SC', name: 'Starter circuit', parts: [3, 4] }], fault: [3, 7] };
{
  const plainCar = clone(car); delete plainCar.senses;
  const vs = S.validate(car, 400000), vp = S.validate(plainCar, 400000);
  ok(vs.ok && vp.ok && vs.exact && vp.exact && vs.par < vp.par, 'car: par with senses ' + vs.par + ' is lower than with meter and scope alone ' + vp.par);
  ok(vs.parBill.total < vp.parBill.total, 'car: the par bill is lower too ($' + vs.parBill.total + ' vs $' + vp.parBill.total + ')');
  compareCompiled(car, 'car');
  // The quick look: the burnt smell from the starter circuit carries through both covers and is noticed at once, for
  // free. Opening the covers brings the cable in reach, and it smells of nothing: it is the relay.
  const G = S.newGame(vs.C), sm = S.readings(G).sense.find(r => r.m === 1 && r.s === 2);
  ok(sm && sm.free && sm.code === 1 && G.tests === 0, 'car: the starter circuit smells burnt, noticed for free');
  S.act(G, { k: 'open', m: 0 }); S.act(G, { k: 'open', m: 1 });
  const cable = S.readings(G).sense.find(r => r.p === 4 && r.s === 2);
  ok(cable && cable.code === 0 && S.sure(G) && S.sure(G).p === 3 && S.sure(G).mode === 7, 'car: with the covers off the cable smells of nothing: the relay has shorted');
  const f = S.act(G, { k: 'fix', p: 3, mode: 'short' });
  ok(f && G.verdict === 'proven' && G.tests === 2 && G.tests < vp.par && S.stars(G, vs.par) === 3, 'car: proven by noticing, in ' + G.tests + ' tests (the covers), fewer than the meter par ' + vp.par);
  ok(S.senseName('car', 'smell') === 'Smell' && S.senseWord('car', 'smell', 1) === 'burnt insulation', 'car words: smell, burnt insulation');
}

/* ---------- 5. heat finds a supply running high ---------- */
// A sealed supply feeds a lamp through a wire and a second lamp through a regulator. The first lamp is too bright:
// the supply runs high, or the wire does. The regulator hides the supply from the second lamp and the supply cannot
// be metered, so without senses the two can never be told apart; with them, the regulator is warm (it burns off the
// excess) only when the supply runs high.
const hot = { title: 'Bench supply', modes2: 1, senses: 1, free: [], parts: [
  { t: 'supply', x: 0, y: 0, n: 'Supply', i: [], s: 1 }, { t: 'wire', x: 1, y: 0, n: 'Wire', i: [0] },
  { t: 'regulator', x: 1, y: 1, n: 'Regulator', i: [0] }, { t: 'load', x: 2, y: 0, n: 'Lamp', i: [1] },
  { t: 'load', x: 2, y: 1, n: 'Panel lamp', i: [2] }], modules: [], fault: [0, 8] };
{
  const p = clone(hot); delete p.senses; delete p.free;
  const vp = S.validate(p, 400000), vh = S.validate(hot, 400000);
  ok(!vp.ok && /told apart/.test(vp.errors.join(' ')), 'heat rig without senses: refused, supply and wire running high cannot be told apart');
  ok(vh.ok && vh.exact && vh.par === 1, 'heat rig with senses: fair, par 1 (' + vh.errors.join(' ') + ', par ' + vh.par + ')');
  compareCompiled(hot, 'heat rig');
  const G = S.newGame(vh.C);
  const st = S.act(G, { k: 'sense', p: 2, s: 'heat' });
  ok(st && st.val === 1 && st.exp === 0 && S.sure(G) && S.sure(G).p === 0 && S.sure(G).mode === 8, 'the regulator is warm, it should be cold: the supply runs high');
  ok(vh.line.length === 1 && vh.line[0].k === 'sense' && vh.line[0].s === 1, 'the par line feels for heat');
  const wireHot = Object.assign(clone(hot), { fault: [1, 8] }), vw = S.validate(wireHot, 400000), GW = S.newGame(vw.C);
  ok(vw.ok && S.act(GW, { k: 'sense', p: 1, s: 'heat' }).val === 1 && S.act(GW, { k: 'sense', p: 2, s: 'heat' }).val === 0 && S.sure(GW).p === 1, 'a wire running high is warm, the regulator stays cold');
}

/* ---------- 6. elimination and legality in random play, against the brute force ---------- */
let bruteRigs = 0, bruteSteps = 0, senseSteps = 0, refusals = 0, hintSense = 0;
function randomPlay(rig, tag, seed) {
  const { C, W } = compareCompiled(rig, tag);
  const R = S.rng(seed), G = S.newGame(C);
  const P = rig.parts, pos0 = {};
  W.switches.forEach(s => { pos0[s] = P[s].on ? 1 : 0; });
  const st = { cfg: cfgOf(W, pos0), met: new Set(), sco: new Set(), open: new Set(), sen: new Set() };
  quickAdd(rig, W, st);
  const truth = W.faults.find(f => (rig.fault ? f.p === rig.fault[0] && f.mi === rig.fault[1] : f.p < 0));
  let alive = W.faults.filter(f => view(rig, W, f, st) === view(rig, W, truth, st));
  let minutes = 0;
  const limit = rig.limit ? rig.limit.min : Infinity;
  const MIN = { meter: 2, scope: 5, flip: 1, sense: 2 };
  ok(eq(engineNames(C, G.H), alive.map(hname).sort()), tag + ': the opening hypotheses');
  for (let i = 0; i < 30 && alive.length > 1; i++) {
    const r = R();
    let a;
    if (r < 0.35) { const pt = W.points[Math.floor(R() * W.points.length)]; a = Object.assign({ k: 'sense' }, pt); if (R() < 0.3) a.s = SENSE_NAMES[a.s]; }
    else if (r < 0.45) a = { k: 'sense', p: Math.floor(R() * P.length), s: Math.floor(R() * 5) };
    else if (r < 0.55 && W.mods.length) a = { k: 'open', m: Math.floor(R() * W.mods.length) };
    else if (r < 0.65 && W.switches.length) a = { k: 'flip', p: W.switches[Math.floor(R() * W.switches.length)] };
    else if (r < 0.8) { a = S.suggest(G); if (a && a.k === 'sense') hintSense++; if (!a) continue; }
    else a = { k: R() < 0.6 ? 'meter' : 'scope', p: Math.floor(R() * P.length) };
    // Is it legal by the brief?
    let legal, cost = 0, next = null;
    if (a.k === 'sense') {
      const si = typeof a.s === 'string' ? SENSE_NAMES.indexOf(a.s) : a.s, pt = a.m !== undefined ? { m: a.m, s: si } : { p: a.p, s: si };
      legal = si >= 0 && si < 4 && senseOk(rig, W, st, pt);
      cost = MIN.sense;
      next = () => st.sen.add(W.ptKey(pt));
    } else if (a.k === 'open') { legal = !st.open.has(a.m) && reachOk(W, st.open, a.m); cost = (rig.modules[a.m].open && rig.modules[a.m].open.min) || 10; next = () => st.open.add(a.m); }
    else if (a.k === 'flip') { legal = true; cost = MIN.flip; next = () => { st.cfg ^= 1 << W.switches.indexOf(a.p); }; }
    else {
      legal = probeOk(rig, W, st.open, a.p) && !st.sco.has(a.p) && !(a.k === 'meter' && st.met.has(a.p));
      cost = MIN[a.k] + (P[a.p].b && !P[a.p].s ? 5 : 0);
      next = () => { if (a.k === 'meter') st.met.add(a.p); else { st.sco.add(a.p); st.met.delete(a.p); } };
    }
    if (legal && minutes + cost > limit) legal = false;
    const step = S.act(G, a);
    ok(!!step === legal, tag + ': ' + JSON.stringify(a) + (legal ? ' should be allowed' : ' should be refused'));
    if (!step) { refusals++; continue; }
    if (!legal) break;
    next(); quickAdd(rig, W, st); minutes += cost; bruteSteps++;
    if (a.k === 'sense') senseSteps++;
    const seen = view(rig, W, truth, st);
    alive = alive.filter(f => view(rig, W, f, st) === seen);
    ok(eq(engineNames(C, G.H), alive.map(hname).sort()), tag + ': hypotheses after step ' + (i + 1) + ' (' + a.k + ')');
    ok(G.bill.min === minutes, tag + ': minutes on the bill');
    // The readings the engine shows are the truth's.
    const rs = S.readings(G).sense, want = W.points.map((pt, j) => [W.ptKey(pt), truth.pic[st.cfg].sen[j]]).filter(x => W.free.has(x[0]) || st.sen.has(x[0])).sort();
    ok(eq(rs.map(x => [(x.m !== undefined ? 'm' + x.m : 'p' + x.p) + ':' + x.s, x.code]).sort(), want), tag + ': sense readings shown');
  }
  bruteRigs++;
}
const bruteSet = [];
for (let s = 0; s < 12; s++) bruteSet.push([S.generate2(5100 + s, 0, { senses: true }), 'L0 ' + s]);
for (let s = 0; s < 12; s++) bruteSet.push([S.generate2(5200 + s, 1, { senses: true }), 'L1 ' + s]);
for (let s = 0; s < 8; s++) bruteSet.push([S.generate2(5300 + s, 2, { senses: true }), 'L2 ' + s]);
for (let s = 0; s < 8; s++) bruteSet.push([S.generate2(5400 + s, 3, { senses: true, nest: true }), 'L3 ' + s]);
for (let s = 0; s < 6; s++) bruteSet.push([S.generate2(5500 + s, s % 3, { senses: true, inspect: true }), 'inspect ' + s]);
// Custom free lists: every look and heat on wires and fuses free, or nothing free.
for (let s = 0; s < 4; s++) {
  const r = S.generate2(5600 + s, 1, { senses: true });
  r.free = s % 2 ? [] : r.parts.map((p, i) => (p.t === 'wire' || p.t === 'fuse' ? { p: i, s: s < 2 ? 'look' : 'heat' } : null)).filter(Boolean);
  if (S.validate(r, 400000).ok) bruteSet.push([r, 'free ' + s]);
}
bruteSet.push([bench, 'bench'], [car, 'car'], [hot, 'heat rig']);
bruteSet.forEach(([rig, tag], i) => {
  ok(S.sensesOn(rig), tag + ': a sense rig');
  for (let g = 0; g < 3; g++) randomPlay(rig, tag + ' game ' + g, 700 + i * 13 + g);
});
ok(bruteRigs >= 40 * 3, 'brute force on at least 40 rigs (' + bruteSet.length + ')');

/* ---------- 7. par and parBill against an independent minimax ---------- */
const RATE = 90;
function myPar(rig, W, H0, cfg0, capNodes) {
  const P = rig.parts;
  let nodes = 0;
  const fail = new Map();
  function done(H, open) { return H.length === 1 && fixOk(W, open, H[0].p); }
  function keyOf(H, st, seen) { return [H.map(hname).join(','), st.cfg, [...st.met].sort().join(','), [...st.sco].sort().join(','), [...st.open].sort().join(','), [...st.sen].sort().join(','), [...seen].sort().join(',')].join('|'); }
  function split(H, st) { const by = new Map(); for (const f of H) { const k = view(rig, W, f, st); if (!by.has(k)) by.set(k, []); by.get(k).push(f); } return [...by.values()]; }
  function can(H, st, seen, k) {
    if (done(H, st.open)) return true;
    if (k <= 0) return false;
    const key = keyOf(H, st, seen), f0 = fail.get(key);
    if (f0 !== undefined && f0 >= k) return false;
    if (++nodes > capNodes) throw new Error('cap');
    const moves = [];
    for (let p = 0; p < P.length; p++) {
      if (!probeOk(rig, W, st.open, p) || st.sco.has(p)) continue;
      const extra = P[p].b ? 1 : 0;
      if (!st.met.has(p)) moves.push([1 + extra, Object.assign({}, st, { met: new Set([...st.met, p]) }), true]);
      const ns = new Set(st.met); ns.delete(p);
      moves.push([2 + extra, Object.assign({}, st, { met: ns, sco: new Set([...st.sco, p]) }), true]);
    }
    W.points.forEach(pt => { if (senseOk(rig, W, st, pt)) moves.push([1, Object.assign({}, st, { sen: new Set([...st.sen, W.ptKey(pt)]) }), true]); });
    W.switches.forEach((s, b) => moves.push([1, Object.assign({}, st, { cfg: st.cfg ^ (1 << b) }), false]));
    W.mods.forEach((m, j) => { if (!st.open.has(j) && reachOk(W, st.open, j)) moves.push([1, withQuick(rig, W, Object.assign({}, st, { open: new Set([...st.open, j]) })), false, true]); });
    for (const [c, ns, probe, isOpen] of moves) {
      if (c > k) continue;
      const groups = split(H, ns);
      if (groups.length < 2) {
        if (probe) continue;                              // a probe that splits nothing can wait at the same cost
        if (!isOpen && seen.has(ns.cfg)) continue;        // back to a setting seen with the same suspects
        if (can(H, ns, isOpen ? seen : new Set([...seen, ns.cfg]), k - c)) return true;
        continue;
      }
      if (groups.every(g => can(g, ns, new Set([ns.cfg]), k - c))) return true;
    }
    fail.set(key, Math.max(k, f0 || 0));
    return false;
  }
  const st0 = withQuick(rig, W, { cfg: cfg0, met: new Set(), sco: new Set(), open: new Set(), sen: new Set() });
  for (let k = 0; k <= 14; k++) if (can(H0, st0, new Set([cfg0]), k)) return k;
  return -1;
}
const FIX = { supply: [15, 40], clock: [15, 40], wire: [10, 5], switch: [10, 15], fuse: [2, 2], regulator: [15, 40], buffer: [15, 40],
  filter: [15, 30], divider: [15, 30], and: [10, 20], or: [10, 20], not: [10, 15], load: [20, 60], meter: [10, 35], limit: [10, 25], sensor: [10, 30] };
function myBill(rig, W, H0, cfg0, capNodes) {
  const P = rig.parts, memo = new Map(), U = min => RATE * min;
  let nodes = 0;
  function split(H, st) { const by = new Map(); for (const f of H) { const k = view(rig, W, f, st); if (!by.has(k)) by.set(k, []); by.get(k).push(f); } return [...by.values()]; }
  function val(H, st, seen) {
    if (H.length === 1 && fixOk(W, st.open, H[0].p)) return H[0].p < 0 ? 0 : 60 * FIX[P[H[0].p].t][1] + U(FIX[P[H[0].p].t][0]);
    const key = [H.map(hname).join(','), st.cfg, [...st.met].sort().join(','), [...st.sco].sort().join(','), [...st.open].sort().join(','), [...st.sen].sort().join(','), [...seen].sort().join(',')].join('|');
    if (memo.has(key)) return memo.get(key);
    if (++nodes > capNodes) throw new Error('cap');
    memo.set(key, Infinity);
    let best = Infinity;
    const after = (c, ns, probe, isOpen) => {
      const groups = split(H, ns);
      if (groups.length < 2) {
        if (probe) return;
        if (!isOpen && seen.has(ns.cfg)) return;
        best = Math.min(best, c + val(H, ns, isOpen ? seen : new Set([...seen, ns.cfg])));
        return;
      }
      best = Math.min(best, c + Math.max(...groups.map(g => val(g, ns, new Set([ns.cfg])))));
    };
    for (let p = 0; p < P.length; p++) {
      if (!probeOk(rig, W, st.open, p) || st.sco.has(p)) continue;
      const extra = P[p].b ? 5 : 0;
      if (!st.met.has(p)) after(U(2 + extra), Object.assign({}, st, { met: new Set([...st.met, p]) }), true);
      const nm = new Set(st.met); nm.delete(p);
      after(U(5 + extra), Object.assign({}, st, { met: nm, sco: new Set([...st.sco, p]) }), true);
    }
    W.points.forEach(pt => { if (senseOk(rig, W, st, pt)) after(U(2), Object.assign({}, st, { sen: new Set([...st.sen, W.ptKey(pt)]) }), true); });
    W.switches.forEach((s, b) => after(U(1), Object.assign({}, st, { cfg: st.cfg ^ (1 << b) }), false));
    W.mods.forEach((m, j) => { if (!st.open.has(j) && reachOk(W, st.open, j)) after(U(10), withQuick(rig, W, Object.assign({}, st, { open: new Set([...st.open, j]) })), false, true); });
    memo.set(key, best);
    return best;
  }
  return val(H0, withQuick(rig, W, { cfg: cfg0, met: new Set(), sco: new Set(), open: new Set(), sen: new Set() }), new Set([cfg0]));
}
let parChecked = 0, billChecked = 0, parSkipped = 0;
function checkPar(rig, tag) {
  const v = S.validate(rig, 400000);
  ok(v.ok, tag + ': validates');
  if (!v.ok || !v.exact) { parSkipped++; return; }
  const W = world(rig), P = rig.parts, pos0 = {};
  W.switches.forEach(s => { pos0[s] = P[s].on ? 1 : 0; });
  const cfg0 = cfgOf(W, pos0), st0 = withQuick(rig, W, { cfg: cfg0, met: new Set(), sco: new Set(), open: new Set(), sen: new Set() });
  const truth = W.faults.find(f => (rig.fault ? f.p === rig.fault[0] && f.mi === rig.fault[1] : f.p < 0));
  const H0 = W.faults.filter(f => view(rig, W, f, st0) === view(rig, W, truth, st0));
  try {
    const mine = myPar(rig, W, H0, cfg0, 400000);
    ok(mine === v.par, tag + ': par ' + v.par + ' matches the minimax (' + mine + ')');
    parChecked++;
  } catch (e) { if (e.message !== 'cap') throw e; parSkipped++; }
  if (v.parBill && v.parBill.exact && !rig.shop && !rig.time && !P.some(p => p.fix) && !(rig.modules || []).some(m => m.open || m.swap)) {
    try {
      const u = myBill(rig, W, H0, cfg0, 300000);
      ok(u === 60 * v.parBill.usd + RATE * v.parBill.min, tag + ': parBill $' + v.parBill.total + ' matches the minimax ($' + Math.round(u / 60) + ')');
      billChecked++;
    } catch (e) { if (e.message !== 'cap') throw e; }
  }
  // The par line proves the culprit in par tests.
  const R = S.replay(v.C, v.line.concat(rig.fault ? [{ k: 'fix', p: rig.fault[0], mode: rig.fault[1] }] : [{ k: 'signoff' }]));
  ok((R.verdict === 'proven' || R.verdict === 'cleared') && R.tests <= v.par, tag + ': the par line proves it within par (' + R.verdict + ', ' + R.tests + ' <= ' + v.par + ')');
}
for (let s = 0; s < 14; s++) checkPar(S.generate2(6100 + s, 0, { senses: true }), 'par L0 ' + s);
for (let s = 0; s < 6; s++) checkPar(S.generate2(6200 + s, 1, { senses: true }), 'par L1 ' + s);
for (let s = 0; s < 4; s++) checkPar(S.generate2(6300 + s, 0, { senses: true, inspect: true }), 'par inspect ' + s);
[[bench, 'bench'], [car, 'car'], [hot, 'heat rig'], [Object.assign(clone(hot), { fault: [1, 8] }), 'heat rig, the wire']].forEach(([r, t]) => checkPar(r, 'par ' + t));
ok(parChecked >= 20 && billChecked >= 15, 'par checked on ' + parChecked + ' rigs, parBill on ' + billChecked + ' (skipped ' + parSkipped + ')');

/* ---------- 8. share codes ---------- */
{
  const rigs = [bench, car, hot, Object.assign(clone(bench), { free: [{ p: 2, s: 'look' }, { p: 2, s: 3 }, { p: 6, s: 0 }] }), Object.assign(clone(bench), { free: [] }),
    Object.assign(clone(bench), { time: { sense: 9, meter: 3 } }), S.generate2(7001, 2, { senses: true }), S.generate2(7002, 1, { senses: true, inspect: true })];
  rigs.forEach((r, i) => {
    const sz = S.sanitize2(r), code = S.encode2(sz), back = S.decode2(code);
    ok(eq(back, sz), 'code ' + i + ': round trip');
    ok(eq(S.encode2(back), code), 'code ' + i + ': stable');
    const arr = JSON.parse(Buffer.from(code.slice(5).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    ok(arr.length === 13 && typeof arr[12] === 'object', 'code ' + i + ': senses in the thirteenth element');
  });
  const s3 = S.sanitize2(rigs[3]);
  ok(eq(s3.free, [{ p: 2, s: 3 }, { p: 6, s: 0 }]), 'sanitize2 keeps a sense as its index and drops repeats');
  ok(S.sanitize2(Object.assign(clone(bench), { free: [{ p: 2 }] })) === null && S.sanitize2(Object.assign(clone(bench), { free: [{ p: 2, s: 'taste' }] })) === null &&
    S.sanitize2(Object.assign(clone(bench), { free: {} })) === null && S.sanitize2(Object.assign(clone(bench), { free: [null] })) === null, 'sanitize2 refuses a malformed free list');
  ok(S.sanitize2(Object.assign(clone(bench), { senses: 'yes' })).senses === 1 && !('senses' in S.sanitize2(Object.assign(clone(bench), { senses: 0 }))), 'sanitize2 keeps the flag as 1');
  const p0 = clone(bench); delete p0.senses;
  const arr0 = JSON.parse(Buffer.from(S.encode2(S.sanitize2(p0)).slice(5).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  ok(arr0.length === 8, 'a rig without senses codes as before (no extra elements)');
  // Garbage in the thirteenth element.
  const bad = arr => 'KSG1.' + Buffer.from(JSON.stringify(arr)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const base = JSON.parse(Buffer.from(S.encode2(S.sanitize2(bench)).slice(5).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  ok(S.decode2(bad(base.slice(0, 12).concat([5]))) === null && S.decode2(bad(base.slice(0, 12).concat([{ s: 1, f: 'x' }]))) === null &&
    S.decode2(bad(base.slice(0, 12).concat([{ s: 1, f: [[99, 1]] }]))) === null && S.decode2(bad(base.slice(0, 12).concat([{ f: [[2]] }]))) === null, 'decode2 refuses a bad senses element');
  ok(S.decode2(bad(base.slice(0, 12).concat([{ s: 2 }]))).senses === undefined, 'decode2 ignores an unknown flag value');
}

/* ---------- 9. manual, expected, hints, inspections, comebacks ---------- */
{
  const C = S.compile(car), E = S.expected(C), M = S.manual(C);
  ok(E.sensePoints.length === C.nSP && E.settings.every(s => s.senses.length === C.nSP) && eq(E.free, C.freeS), 'expected: every sense point with its healthy reading in every setting');
  ok(eq(E.settings[0].senses, Array.from(C.senHealthy.slice(0, C.nSP))), 'expected: the healthy readings');
  ok(M.senses === true && M.parts[3].senses.some(x => x.s === 0 && x.code === 5) && M.parts[5].senses.some(x => x.s === 0 && x.free), 'manual: the relay clicks, the starter is heard for free');
  ok(M.modules[1].senses.length === 2 && M.parts[0].senses.length === 2 && !M.parts[6].senses.some(x => x.s === 3), 'manual: module heat and smell; a supply can be felt and sniffed; a lamp cannot be looked at');
  const PM = S.manual(S.compile(Object.assign(clone(car), { senses: 0 })));
  ok(!('senses' in PM) && !PM.parts.some(p => 'senses' in p) && !('sense' in PM.bill.time), 'manual without senses: nothing new');
}
ok(hintSense > 0, 'hints suggest a sense now and then (' + hintSense + ' times in random play)');
{
  // Comebacks with senses: a generated comeback rig made a sense rig keeps its links; the tempting swap comes back,
  // the reopened case keeps what was sensed.
  let tried = 0, reopened = 0;
  for (let s = 0; s < 40 && reopened < 3; s++) {
    const r = S.generate2(8100 + s, 2, { comebacks: true });
    if (!r.kills) continue;
    r.senses = 1;
    const v = S.validate(r, 400000);
    if (!v.ok) continue;
    tried++;
    const sw = v.swapBill;
    ok(!!sw, 'comeback ' + s + ': a swap bill');
    if (!sw || !sw.comeback) continue;
    const G = S.newGame(v.C), pt = v.C.spts.findIndex((q, x) => S.canSense(G, q.m >= 0 ? { m: q.m, s: q.s } : { p: q.p, s: q.s }));
    if (pt >= 0) S.act(G, v.C.spts[pt].m >= 0 ? { k: 'sense', m: v.C.spts[pt].m, s: v.C.spts[pt].s } : { k: 'sense', p: v.C.spts[pt].p, s: v.C.spts[pt].s });
    sw.line.forEach(a => S.act(G, a));
    ok(G.verdict === 'comeback', 'comeback ' + s + ': the tempting swap comes back (' + G.verdict + ')');
    const R2 = S.reopen(G);
    ok(R2 && !R2.solved && eq(R2.sen, G.sen) && R2.sen !== G.sen, 'comeback ' + s + ': reopened with the senses kept');
    const sug = S.suggest(R2);
    ok(sug !== null || S.sure(R2), 'comeback ' + s + ': the reopened case can go on');
    reopened++;
  }
  ok(reopened >= 2, 'comebacks with senses played (' + reopened + ' of ' + tried + ')');
}

/* ---------- 10. the generator ---------- */
{
  const stats = [];
  for (let lv = 0; lv <= 3; lv++) {
    let better = 0, fair = 0, senseRigs = 0, maxMs = 0, sumMs = 0, sumPar = 0, inPar = 0;
    for (let s = 0; s < PER; s++) {
      const seed = 9000 + lv * 500 + s, opt = lv === 3 ? { senses: true, nest: true } : { senses: true };
      const t0 = Date.now(), r = S.generate2(seed, lv, opt), ms = Date.now() - t0;
      maxMs = Math.max(maxMs, ms); sumMs += ms;
      if (s < 3) ok(eq(S.generate2(seed, lv, opt), r), 'generator L' + lv + ' seed ' + seed + ': deterministic');
      if (r.senses) senseRigs++;
      const v = S.validate(r, 400000);
      if (v.ok && v.exact) fair++;
      sumPar += v.par || 0;
      if (v.par >= [1, 2, 3, 3][lv]) inPar++;
      const p = clone(r); delete p.senses;
      const w = S.validate(p, 400000);
      if (v.ok && (!w.ok || w.par > v.par)) better++;
    }
    ok(senseRigs === PER && fair === PER, 'generator L' + lv + ': every rig a fair sense rig (' + fair + '/' + PER + ')');
    ok(better >= PER * 0.5, 'generator L' + lv + ': most jobs are solved cheaper with a sense (' + better + '/' + PER + ')');
    ok(maxMs < 3000, 'generator L' + lv + ': worst ' + maxMs + ' ms');
    ok(inPar >= PER * 0.5, 'generator L' + lv + ': most pars reach the level\'s range (' + inPar + '/' + PER + ')');
    stats.push('L' + lv + ' ' + better + '/' + PER + ' cheaper with a sense, ' + inPar + ' at the level\'s par, mean par ' + (sumPar / PER).toFixed(1) + ', mean ' + (sumMs / PER).toFixed(0) + ' ms, worst ' + maxMs + ' ms');
  }
  const gi = S.generate2(9901, 1, { senses: true, inspect: true }), vi = S.validate(gi, 400000);
  ok(gi.senses && gi.inspect && gi.limit && vi.ok, 'generator: an inspection with senses');
  const gp = S.generate2(9902, 1);
  ok(!S.sensesOn(gp), 'generator: without the option, no senses');
  console.log('  generator: ' + stats.join('; '));
}

/* ---------- 11. words ---------- */
for (const sk of Object.keys(S.SKIN_WORDS)) {
  const w = S.SKIN_WORDS[sk].senses;
  ok(w && SENSE_NAMES.every(sn => Array.isArray(w[sn]) && typeof w[sn][0] === 'string' && w[sn][0] && w[sn][1].length === READS[sn].length && w[sn][1].every(x => typeof x === 'string' && x)), 'skin ' + sk + ': words for every sense and reading');
  ok(S.senseName(sk, 0) === w.sound[0] && S.senseWord(sk, 'look', 3) === w.look[1][3], 'skin ' + sk + ': senseName and senseWord');
}
ok(S.senseName('nope', 'heat') === S.senseName('electric', 'heat') && S.senseWord('car', 'taste', 0) === '', 'unknown skin reads as electric; unknown sense gives nothing');

console.log('  covered ' + seenTriples.size + ' (sense, type, mode) traces in compiled rigs, ' + tableChecks + ' table entries');
console.log('signal sense: ' + bruteSet.length + ' rigs in random play (' + bruteSteps + ' steps, ' + senseSteps + ' senses, ' + refusals + ' refused), par on ' + parChecked +
  ', parBill on ' + billChecked + ', ' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed') + ' (' + ((Date.now() - t00) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
