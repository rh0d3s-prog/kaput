/* Compatibility check for levels (not run by test/run.js: it needs the engine from main). Every existing rig is a
   one-level tree: through src/levels.js (fromRig, validate, encode, decode, newGame, act, replay, readings, par,
   parBill, swapBill, expected, manual) it must give exactly what main's src/signal.js gives on the rig: every field of
   validate (but the compiled C), share codes both ways, the par line, every step of random games, generated rigs.
   Usage: node test/compat-levels.js [old signal.js, or - for main's] [rigs per level] */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
let oldPath = process.argv[2];
const PER = +process.argv[3] || 100;
if (!oldPath || oldPath === '-') {
  oldPath = path.join(os.tmpdir(), 'kaput-signal-main.js');
  fs.writeFileSync(oldPath, execSync('git show main:src/signal.js', { cwd: path.join(__dirname, '..') }));
}
const A = require(path.resolve(oldPath)), B = require('../src/signal.js'), L = require('../src/levels.js');
const SC = require('../src/signal-content.js');
const RAW = [], addSet = SC.addSet;
SC.addSet = function (set) { set.jobs.forEach(j => { if (!j.tree) RAW.push({ id: j.id, rig: JSON.parse(JSON.stringify(j.rig)) }); }); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function same(x, y, msg) { checks++; const a = JSON.stringify(x), b = JSON.stringify(y); if (a !== b) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg + '\n    old ' + String(a).slice(0, 300) + '\n    new ' + String(b).slice(0, 300)); } }
function vfields(v) { const o = {}; Object.keys(v).sort().forEach(k => { if (k !== 'C') o[k] = v[k]; }); return o; }
function game(play, C, seed, R0) {
  const R = A.rng(seed), G = play.newGame(C), n = C.n, M = C.nM;
  for (let i = 0; i < 25 && !G.solved && !G.failed; i++) {
    const r = R();
    let a;
    if (r < 0.08) a = { k: 'fix', p: Math.floor(R() * n), mode: Math.floor(R() * A.MODES.length) };
    else if (r < 0.12 && M) a = { k: 'swap', m: Math.floor(R() * M) };
    else if (r < 0.2 && G.H.length === 1) { const h = play.hypsLeft(G)[0]; a = h.none ? { k: 'signoff' } : { k: 'fix', p: h.p, mode: h.mode }; }
    else if (r < 0.3) a = { k: 'hint' };
    else if (r < 0.4) a = { k: 'flip', p: Math.floor(R() * n) };
    else if (r < 0.5 && M) a = { k: 'open', m: Math.floor(R() * M) };
    else if (r < 0.55 && C.senses) a = { k: 'sense', p: Math.floor(R() * n), s: Math.floor(R() * 4) };
    else if (r < 0.65) a = play.suggest(G) || { k: 'meter', p: 0 };
    else a = { k: R() < 0.5 ? 'meter' : 'scope', p: Math.floor(R() * n) };
    play.act(G, a);
  }
  return { steps: G.steps, H: G.H, bill: G.bill, verdict: G.verdict, tests: G.tests, actions: G.actions, readings: play.readings(G), keys: Object.keys(G).sort() };
}
let rigs = 0;
function compareRig(rig, tag, seed) {
  rigs++;
  const tree = L.fromRig(rig), va = A.validate(rig, 400000), vb = L.validate(tree, 400000);
  same(vfields(va), vfields(vb), tag + ': validate');
  same(A.encode2(rig), L.encode(tree), tag + ': share code');
  same(A.decode2(A.encode2(rig)), L.toRig(L.decode(L.encode(tree))), tag + ': decoded code');
  if (!va.ok || !vb.ok) return;
  same(A.manual(va.C), L.manual(vb.C), tag + ': manual');
  same(A.expected(va.C), L.expected(vb.C), tag + ': expected');
  same(A.culprit(va.C), L.culprit(vb.C), tag + ': culprit');
  const ga = A.replay(va.C, va.line), gb = L.replay(vb.C, vb.line);
  same([ga.steps, ga.bill, A.score(ga), A.stars(ga, va.par)], [gb.steps, gb.bill, L.score(gb), L.stars(gb, vb.par)], tag + ': par line');
  same(A.billPar(va.C, 400000), L.parBill(vb.C, { budget: 400000 }), tag + ': parBill');
  same(A.swapBill(va.C), L.swapBill(vb.C), tag + ': swapBill');
  same(va.par, L.par(vb.C, { budget: 400000 }).par, tag + ': par');
  const play = { newGame: L.newGame, act: L.act, hypsLeft: L.hypsLeft, suggest: L.suggest, readings: L.readings };
  for (let g = 0; g < 2; g++) same(game(A, va.C, seed * 7 + g), game(play, vb.C, seed * 7 + g), tag + ': game ' + g);
}
const t0 = Date.now();
RAW.forEach((j, i) => compareRig(A.sanitize2(j.rig), 'job ' + j.id, 100 + i));
const OPTS = [undefined, { comebacks: true }, { senses: true }, { inspect: true }];
for (let level = 0; level <= 3; level++) for (let s = 0; s < PER; s++) {
  const seed = 81000 + level * 1000 + s, o = OPTS[s % OPTS.length], opt = level === 3 ? Object.assign({ nest: true }, o || {}) : o;
  const ra = A.generate2(seed, level, opt), rb = B.generate2(seed, level, opt);
  same(ra, rb, 'generated level ' + level + ' seed ' + seed);
  compareRig(rb, 'level ' + level + ' seed ' + seed, seed);
}
same(fs.readFileSync(path.resolve(oldPath), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'src', 'signal.js'), 'utf8'), 'src/signal.js unchanged');
console.log('compat-levels: ' + RAW.length + ' authored jobs and ' + (4 * PER) + ' generated rigs as one-level trees, ' + checks + ' checks, ' +
  (fails ? fails + ' DIFFERENCES' : 'no change') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
