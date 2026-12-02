/* Compatibility check for the phone and kitchen skins, the plain type lines, and ask and compare (not run by
   test/run.js: it needs the engine from before them). Compares src/signal.js with an older engine on every authored
   job and on generated rigs (plain, nested, with comebacks, senses and inspections), field by field: sanitize2, every
   field of validate (all of its keys but the compiled C), share codes both ways, compile (every hypothesis with its
   signal and sense tables, the true one, the healthy tables), culprit, manual, expected, the par line, billOf,
   swapBill, and random games (every step with its cost, every key of G, score, stars, readings), with asks and
   compares thrown in now and then (refused on every rig without questions or compare). Words: every existing skin's
   mode names, lines and pasts, verdict words, signoff and sense words are unchanged; only type lines may differ, and
   the ones that did are listed. Every exported constant but the word tables is unchanged.
   Usage: node test/compat-words.js [old signal.js, or - for the default] [rigs per level]
   Without a path it takes src/signal.js from commit 741f03e (the engine before these changes) with git. */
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
SC.addSet = function (set) { set.jobs.forEach(j => RAW.push({ id: j.id, rig: JSON.parse(JSON.stringify(j.rig)) })); return addSet(set); };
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
    if (r < 0.08) a = { k: 'fix', p: Math.floor(R() * n), mode: Math.floor(R() * S.MODES.length) };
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
RAW.forEach((j, i) => compareRig(A.sanitize2(j.rig), B.sanitize2(j.rig), 'job ' + j.id, 100 + i));
const OPTS = [undefined, { comebacks: true }, { senses: true }, { inspect: true }, { senses: true, inspect: true }];
for (let level = 0; level <= 3; level++) {
  for (let s = 0; s < PER; s++) {
    const seed = 61000 + level * 1000 + s, extra = level === 3 ? { nest: true } : {};
    const o = OPTS[s % OPTS.length], opt = o || level === 3 ? Object.assign({}, o || {}, extra) : undefined;
    compareRig(A.generate2(seed, level, opt), B.generate2(seed, level, opt), 'level ' + level + ' seed ' + seed + ' ' + JSON.stringify(opt || {}), seed);
  }
}
// The words: every existing skin keeps its mode words, verdicts, signoff and senses; only type lines may change.
const changed = [], kept = [];
for (const sk of Object.keys(A.SKIN_WORDS)) {
  const o = A.SKIN_WORDS[sk], w = B.SKIN_WORDS[sk];
  same(o.modes, w.modes, 'skin ' + sk + ': mode names, lines and pasts');
  same([o.signoff, o.verdicts], [w.signoff, w.verdicts], 'skin ' + sk + ': signoff and verdict words');
  same(o.senses, w.senses, 'skin ' + sk + ': sense words');
  Object.keys(o).filter(k => k !== 'lines').forEach(k => same(o[k], w[k], 'skin ' + sk + ': ' + k));
  for (const t of A.TYPES2) {
    same(A.typeName(sk, t), B.typeName(sk, t), 'skin ' + sk + ': type name ' + t);
    (A.typeLine(sk, t) === B.typeLine(sk, t) ? kept : changed).push(sk + '.' + t);
  }
  for (let m = 0; m < A.MODES.length; m++) same([A.modeName(sk, m), A.modeLine(sk, m), A.modePast(sk, m)], [B.modeName(sk, m), B.modeLine(sk, m), B.modePast(sk, m)], 'skin ' + sk + ': mode ' + m);
}
same(Object.keys(A.ELECTRICAL_SKINS).map(k => [k, A.ELECTRICAL_SKINS[k]]), Object.keys(A.ELECTRICAL_SKINS).map(k => [k, B.ELECTRICAL_SKINS[k]]), 'electrical skins kept');
const consts = S => Object.keys(A).filter(k => typeof A[k] !== 'function' && k !== 'SKIN_WORDS' && k !== 'ELECTRICAL_SKINS').map(k => [k, S[k]]);
same(consts(A), consts(B), 'exported constants');
same(A.PARTS2, B.PARTS2, 'PARTS2 (the manual\'s type lines) unchanged');
console.log('  type lines changed: ' + changed.length + ' of ' + (changed.length + kept.length) + (kept.length ? '; unchanged: ' + kept.join(', ') : ' (all of them)'));
console.log('compat-words: ' + RAW.length + ' authored jobs and ' + (4 * PER) + ' generated rigs, ' + checks + ' checks, ' +
  (fails ? fails + ' DIFFERENCES' : 'no change in any existing field') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
