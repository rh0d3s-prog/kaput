/* Compatibility check for the gate family (not run by test/run.js: it needs the engine from before). A copy of
   compat-words.js that skips jobs without a flat rig (the car's deep system; compat-levels.js covers trees).
   Usage: node test/compat-logic.js <old signal.js> [rigs per level] */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
let oldPath = process.argv[2];
const PER = +process.argv[3] || 200;
if (!oldPath || oldPath === '-') {
  oldPath = path.join(os.tmpdir(), 'kaput-signal-741f03e.js');
  fs.writeFileSync(oldPath, execSync('git show 741f03e:src/signal.js', { cwd: path.join(__dirname, '..') }));
}
const A = require(path.resolve(oldPath)), B = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const RAW = [];
const addSet = SC.addSet;
SC.addSet = function (set) { set.jobs.forEach(j => { if (j.rig) RAW.push({ id: j.id, rig: JSON.parse(JSON.stringify(j.rig)) }); }); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function same(x, y, msg) { checks++; const a = JSON.stringify(x), b = JSON.stringify(y); if (a !== b) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg + '\n    old ' + String(a).slice(0, 300) + '\n    new ' + String(b).slice(0, 300)); } }
function vfields(v) { const o = {}; Object.keys(v).sort().forEach(k => { if (k !== 'C') o[k] = v[k]; }); return o; }
function cfields(C) {
  return { n: C.n, hyps: C.hyps.map(h => [h.p, h.m, Array.from(h.sig), h.sen ? Array.from(h.sen) : null]), trueH: C.trueH, healthy: Array.from(C.healthy),
    senHealthy: C.senHealthy ? Array.from(C.senHealthy) : null, cfg0: C.cfg0, free: C.free, freeS: C.freeS, killP: C.killP, killM: C.killM, none: C.none,
    limit: C.limit, bill: C.bill };
}
function game(S, C, seed) {
  const R = S.rng(seed), G = S.newGame(C), n = C.n, M = C.nM, refused = [];
  for (let i = 0; i < 25 && !G.solved && !G.failed; i++) {
    const r = R();
    let a;
    if (r < 0.08) a = { k: 'fix', p: Math.floor(R() * n), mode: Math.floor(R() * A.MODES.length) };   // the old engine's count, so both games draw the same
    else if (r < 0.12 && M) a = { k: 'swap', m: Math.floor(R() * M) };
    else if (r < 0.2 && G.H.length === 1) { const h = S.hypsLeft(G)[0]; a = h.none ? { k: 'signoff' } : { k: 'fix', p: h.p, mode: h.mode }; }
    else if (r < 0.24) a = { k: 'ask', q: Math.floor(R() * 3) };
    else if (r < 0.27) a = { k: 'compare' };
    else if (r < 0.3) a = { k: 'hint' };
    else if (r < 0.4) a = { k: 'flip', p: Math.floor(R() * n) };
    else if (r < 0.5 && M) a = { k: 'open', m: Math.floor(R() * M) };
    else if (r < 0.55 && C.senses) a = { k: 'sense', p: Math.floor(R() * n), s: Math.floor(R() * 4) };
    else if (r < 0.65) a = S.suggest(G) || { k: 'meter', p: 0 };
    else a = { k: R() < 0.5 ? 'meter' : 'scope', p: Math.floor(R() * n) };
    if (S.act(G, a) === null) refused.push(i);
    if (G.verdict === 'comeback' && R() < 0.5) S.act(G, { k: 'reopen' });
  }
  return { steps: G.steps, score: S.score(G), stars: S.stars(G, 5), H: G.H, hl: S.hypsLeft(G), sure: S.sure(G), verdict: G.verdict, tests: G.tests, wrong: G.wrong,
    solved: G.solved, failed: G.failed, proven: G.proven, repaired: G.repaired, actions: G.actions, bill: G.bill, alibi: G.alibi, refused,
    keys: Object.keys(G).sort(), readings: S.readings(G) };
}
let rigs = 0;
function compareRig(rigA, rigB, tag, seed) {
  rigs++;
  same(rigA, rigB, tag + ': rig');
  if (!rigA || !rigB) return;
  const va = A.validate(rigA, 400000), vb = B.validate(rigB, 400000);
  same(vfields(va), vfields(vb), tag + ': validate (every field)');
  same(A.encode2(rigA), B.encode2(rigB), tag + ': share code');
  same(A.decode2(A.encode2(rigA)), B.decode2(B.encode2(rigB)), tag + ': decoded share code');
  if (!va.C || !vb.C) return;
  same(cfields(va.C), cfields(vb.C), tag + ': compile');
  same(A.culprit(va.C), B.culprit(vb.C), tag + ': culprit');
  if (!va.ok || !vb.ok) return;
  same(A.manual(va.C), B.manual(vb.C), tag + ': manual');
  same(A.expected(va.C), B.expected(vb.C), tag + ': expected');
  const ga = A.replay(va.C, va.line), gb = B.replay(vb.C, vb.line);
  same([ga.steps, ga.bill, A.score(ga), A.stars(ga, va.par), Object.keys(ga).sort(), A.readings(ga)], [gb.steps, gb.bill, B.score(gb), B.stars(gb, vb.par), Object.keys(gb).sort(), B.readings(gb)], tag + ': par line');
  same(A.billOf(va.C, va.parBill.line), B.billOf(vb.C, vb.parBill.line), tag + ': billOf');
  same(A.swapBill(va.C, 200000), B.swapBill(vb.C, 200000), tag + ': swapBill');
  for (let g = 0; g < 3; g++) same(game(A, va.C, seed * 7 + g), game(B, vb.C, seed * 7 + g), tag + ': game ' + g);
}
const t0 = Date.now();
// A job the old engine cannot read (a part type or a flag it does not know) is new content, not a change: skip it.
const NEWJOBS = [];
RAW.forEach((j, i) => {
  const most = t => (A.INSMAX ? A.INSMAX[t] : A.INS2[t]);
  const isNew = !A.sanitize2(j.rig) || (j.rig.modes3 && !A.logic) || j.rig.parts.some(p => A.TYPES2.indexOf(p.t) < 0 || (p.u && !A.gate) || (p.i || []).length - (p.u ? p.u.length : 0) > most(p.t));
  if (isNew) { NEWJOBS.push(j.id); return; }
  compareRig(A.sanitize2(j.rig), B.sanitize2(j.rig), 'job ' + j.id, 100 + i);
});
console.log('  jobs the old engine cannot read, skipped: ' + (NEWJOBS.join(', ') || 'none'));
const OPTS = [undefined, { comebacks: true }, { senses: true }, { inspect: true }, { senses: true, inspect: true }];
for (let level = 0; level <= 3; level++) {
  for (let s = 0; s < PER; s++) {
    const seed = 61000 + level * 1000 + s, extra = level === 3 ? { nest: true } : {};
    const o = OPTS[s % OPTS.length], opt = o || level === 3 ? Object.assign({}, o || {}, extra) : undefined;
    compareRig(A.generate2(seed, level, opt), B.generate2(seed, level, opt), 'level ' + level + ' seed ' + seed + ' ' + JSON.stringify(opt || {}), seed);
  }
}
// The words: every existing skin keeps its mode words, verdicts, signoff and senses; only type lines may change.
// What the old engine had, as the new one has it: the new engine's value cut down to the old one's keys and (for the
// append-only lists) the old one's length. Used only on word tables and constants, never on a rig's results.
function oldPart(o, w) {
  if (Array.isArray(o) && Array.isArray(w)) return w.slice(0, o.length).map((x, i) => oldPart(o[i], x));
  if (o && w && typeof o === 'object' && typeof w === 'object') { const r = {}; Object.keys(o).forEach(k => { r[k] = oldPart(o[k], w[k]); }); return r; }
  return w;
}
const changed = [], kept = [];
for (const sk of Object.keys(A.SKIN_WORDS)) {
  const o = A.SKIN_WORDS[sk], w = B.SKIN_WORDS[sk];
  { const wm = {}; Object.keys(o.modes).forEach(k => { wm[k] = w.modes[k]; }); same(o.modes, wm, 'skin ' + sk + ': mode names, lines and pasts (the old modes)'); }
  same([o.signoff, o.verdicts], [w.signoff, w.verdicts], 'skin ' + sk + ': signoff and verdict words');
  same(o.senses, w.senses, 'skin ' + sk + ': sense words');
  Object.keys(o).filter(k => k !== 'lines').forEach(k => same(o[k], oldPart(o[k], w[k]), 'skin ' + sk + ': ' + k + ' (what the old engine had)'));
  for (const t of A.TYPES2) {
    same(A.typeName(sk, t), B.typeName(sk, t), 'skin ' + sk + ': type name ' + t);
    (A.typeLine(sk, t) === B.typeLine(sk, t) ? kept : changed).push(sk + '.' + t);
  }
  for (let m = 0; m < A.MODES.length; m++) same([A.modeName(sk, m), A.modeLine(sk, m), A.modePast(sk, m)], [B.modeName(sk, m), B.modeLine(sk, m), B.modePast(sk, m)], 'skin ' + sk + ': mode ' + m);
}
same(Object.keys(A.ELECTRICAL_SKINS).map(k => [k, A.ELECTRICAL_SKINS[k]]), Object.keys(A.ELECTRICAL_SKINS).map(k => [k, B.ELECTRICAL_SKINS[k]]), 'electrical skins kept');
const consts = S => Object.keys(A).filter(k => typeof A[k] !== 'function' && k !== 'SKIN_WORDS' && k !== 'ELECTRICAL_SKINS').map(k => [k, S[k]]);
same(consts(A), oldPart(consts(A), consts(B)), 'exported constants (what the old engine had; the lists only grow at the end)');
same(A.PARTS2, oldPart(A.PARTS2, B.PARTS2), 'PARTS2 (the manual\'s type lines) unchanged for the old types');
console.log('  type lines changed: ' + changed.length + ' of ' + (changed.length + kept.length) + (kept.length ? '; unchanged: ' + kept.join(', ') : ' (all of them)'));
console.log('compat-words: ' + RAW.length + ' authored jobs and ' + (4 * PER) + ' generated rigs, ' + checks + ' checks, ' +
  (fails ? fails + ' DIFFERENCES' : 'no change in any existing field') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
