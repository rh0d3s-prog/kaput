/* Compatibility check for senses (not run by test/run.js: it needs the engine from before them).
   Compares src/signal.js with an older engine on every authored job and on generated rigs (each level, nested at level
   3, with { comebacks: true } and { inspect: true } now and then), field by field: sanitize2, every field of validate
   (all of its keys but the compiled C), generate2 output, share codes both ways, manual, expected, compile (every
   hypothesis, the true one, the healthy table), the bill's tables, the par line, billOf, swapBill, culprit, and random
   games (every step with its cost, every key of G, score, stars, readings), with sense actions thrown in now and then
   (refused on every rig without senses). Every word and constant the old engine had is unchanged.
   Rigs without senses and free must behave exactly as before.
   Usage: node test/compat-sense.js [old signal.js, or - for the default] [rigs per level]
   Without a path it takes src/signal.js from commit 3ae4c8f (the engine before senses) with git. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
let oldPath = process.argv[2];
const PER = +process.argv[3] || 300;
if (!oldPath || oldPath === '-') {
  oldPath = path.join(os.tmpdir(), 'kaput-signal-3ae4c8f.js');
  fs.writeFileSync(oldPath, execSync('git show 3ae4c8f:src/signal.js', { cwd: path.join(__dirname, '..') }));
}
const A = require(path.resolve(oldPath)), B = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const RAW = [];
const addSet = SC.addSet;
SC.addSet = function (set) { set.jobs.forEach(j => RAW.push({ id: j.id, rig: JSON.parse(JSON.stringify(j.rig)) })); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function same(x, y, msg) { checks++; const a = JSON.stringify(x), b = JSON.stringify(y); if (a !== b) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg + '\n    old ' + String(a).slice(0, 300) + '\n    new ' + String(b).slice(0, 300)); } }
function vfields(v) { const o = {}; Object.keys(v).sort().forEach(k => { if (k !== 'C') o[k] = v[k]; }); return o; }
function cfields(C) {
  return { n: C.n, hyps: C.hyps.map(h => [h.p, h.m, Array.from(h.sig), Object.keys(h).sort()]), trueH: C.trueH, healthy: Array.from(C.healthy), cfg0: C.cfg0,
    free: C.free, killP: C.killP, killM: C.killM, none: C.none, bill: C.bill };
}
function game(S, C, seed) {
  const R = S.rng(seed), G = S.newGame(C), n = C.n, M = C.nM, refused = [], hints = [];
  for (let i = 0; i < 25 && !G.solved && !G.failed; i++) {
    const r = R();
    let a;
    if (r < 0.08) a = { k: 'fix', p: Math.floor(R() * n), mode: Math.floor(R() * S.MODES.length) };
    else if (r < 0.12 && M) a = { k: 'swap', m: Math.floor(R() * M) };
    else if (r < 0.2 && G.H.length === 1) { const h = S.hypsLeft(G)[0]; a = h.none ? { k: 'signoff' } : { k: 'fix', p: h.p, mode: h.mode }; }
    else if (r < 0.24) a = { k: 'signoff' };
    else if (r < 0.3) a = { k: 'sense', p: Math.floor(R() * n), s: Math.floor(R() * 4) };
    else if (r < 0.32 && M) a = { k: 'sense', m: Math.floor(R() * M), s: R() < 0.5 ? 'heat' : 'smell' };
    else if (r < 0.36) a = { k: 'hint' };
    else if (r < 0.44) a = { k: 'flip', p: Math.floor(R() * n) };
    else if (r < 0.52 && M) a = { k: 'open', m: Math.floor(R() * M) };
    else if (r < 0.62) { a = S.suggest(G) || { k: 'meter', p: 0 }; hints.push(a); }
    else a = { k: R() < 0.5 ? 'meter' : 'scope', p: Math.floor(R() * n) };
    if (S.act(G, a) === null) refused.push(i);
    if (G.verdict === 'comeback' && R() < 0.5) S.act(G, { k: 'reopen' });
  }
  return { steps: G.steps, score: S.score(G), stars: S.stars(G, 5), H: G.H, hl: S.hypsLeft(G), sure: S.sure(G), verdict: G.verdict, tests: G.tests, wrong: G.wrong,
    solved: G.solved, failed: G.failed, proven: G.proven, repaired: G.repaired, actions: G.actions, bill: G.bill, alibi: G.alibi, refused, hints,
    keys: Object.keys(G).sort(), readings: S.readings(G), left: S.timeLeft(G) };
}
function compareRig(rigA, rigB, tag, seed) {
  same(rigA, rigB, tag + ': rig');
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
  same([ga.steps, ga.bill, A.score(ga), A.stars(ga, va.par), Object.keys(ga).sort()], [gb.steps, gb.bill, B.score(gb), B.stars(gb, vb.par), Object.keys(gb).sort()], tag + ': par line');
  if (va.parBill) same(A.billOf(va.C, va.parBill.line), B.billOf(vb.C, vb.parBill.line), tag + ': billOf');
  for (let g = 0; g < 3; g++) same(game(A, va.C, seed * 7 + g), game(B, vb.C, seed * 7 + g), tag + ': game ' + g);
}
const t0 = Date.now();
let nComeback = 0, nInspect = 0;
RAW.forEach((j, i) => compareRig(A.sanitize2(j.rig), B.sanitize2(j.rig), 'job ' + j.id, 100 + i));
for (let level = 0; level <= 3; level++) {
  for (let s = 0; s < PER; s++) {
    const seed = 90000 + level * 1000 + s, opt = level === 3 ? { nest: true } : undefined;
    compareRig(A.generate2(seed, level, opt), B.generate2(seed, level, opt), 'level ' + level + ' seed ' + seed, seed);
    if (s % 5 === 0) {
      const ok = Object.assign({ comebacks: true }, opt || {});
      compareRig(A.generate2(seed, level, ok), B.generate2(seed, level, ok), 'comebacks level ' + level + ' seed ' + seed, seed + 1);
      nComeback++;
    }
    if (s % 10 === 3) {
      const oi = Object.assign({ inspect: true }, opt || {});
      compareRig(A.generate2(seed, level, oi), B.generate2(seed, level, oi), 'inspect level ' + level + ' seed ' + seed, seed + 2);
      nInspect++;
    }
  }
}
// The words: every key the old tables had keeps its value.
for (const sk of Object.keys(A.SKIN_WORDS)) {
  const o = A.SKIN_WORDS[sk], w = B.SKIN_WORDS[sk], sub = {};
  Object.keys(o).forEach(k => { sub[k] = w[k]; });
  same(o, sub, 'skin ' + sk + ': old words');
}
same(Object.keys(A).filter(k => typeof A[k] !== 'function').map(k => [k, A[k]]), Object.keys(A).filter(k => typeof A[k] !== 'function').map(k => [k, k === 'SKIN_WORDS' ? A[k] : B[k]]), 'exported constants');
same(Object.keys(A).filter(k => !(k in B)), [], 'every old export is still there');
console.log('compat-sense: ' + RAW.length + ' authored jobs and ' + (4 * PER) + ' generated rigs (+' + nComeback + ' with comebacks, +' + nInspect + ' inspections), ' +
  checks + ' checks, ' + (fails ? fails + ' DIFFERENCES' : 'no change in any existing field') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
