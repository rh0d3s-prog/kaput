/* Compatibility check for comebacks (not run by test/run.js: it needs the engine from before comebacks).
   Compares src/signal.js with an older engine on every authored job and on generated rigs, field by field: sanitize2,
   every field of validate (par, exact, line, nodes, hyps0, suspects0, errors, parBill, swapBill), generate2 output,
   share codes both ways, manual, expected, the par line and random games (every step with its cost, G.bill, score,
   stars, verdict, H, actions). Nothing is left out: rigs without kills must behave exactly as before.
   Also counts how often generate2 with { comebacks: true } adds a kills link.
   Usage: node test/compat-comeback.js [old signal.js, or - for the default] [rigs per level]
   Without a path it takes src/signal.js from commit bf01212 (the engine before comebacks) with git. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
let oldPath = process.argv[2];
const PER = +process.argv[3] || 300;
if (!oldPath || oldPath === '-') {
  oldPath = path.join(os.tmpdir(), 'kaput-signal-bf01212.js');
  fs.writeFileSync(oldPath, execSync('git show bf01212:src/signal.js', { cwd: path.join(__dirname, '..') }));
}
const A = require(path.resolve(oldPath)), B = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const RAW = [];
const addSet = SC.addSet;
SC.addSet = function (set) { set.jobs.forEach(j => RAW.push({ id: j.id, rig: JSON.parse(JSON.stringify(j.rig)) })); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0, withKills = 0;
function same(x, y, msg) { checks++; const a = JSON.stringify(x), b = JSON.stringify(y); if (a !== b) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg + '\n    old ' + String(a).slice(0, 300) + '\n    new ' + String(b).slice(0, 300)); } }
function vfields(v) { return { ok: v.ok, errors: v.errors, par: v.par, exact: v.exact, suspects0: v.suspects0, hyps0: v.hyps0, line: v.line, nodes: v.nodes, parBill: v.parBill, swapBill: v.swapBill }; }
function game(S, C, seed) {
  const R = S.rng(seed), G = S.newGame(C), n = C.n, M = C.nM;
  for (let i = 0; i < 25 && !G.solved && !G.failed; i++) {
    const r = R();
    let a;
    if (r < 0.08) a = { k: 'fix', p: Math.floor(R() * n), mode: Math.floor(R() * S.MODES.length) };
    else if (r < 0.12 && M) a = { k: 'swap', m: Math.floor(R() * M) };
    else if (r < 0.2 && G.H.length === 1) { const h = S.hypsLeft(G)[0]; a = { k: 'fix', p: h.p, mode: h.mode }; }
    else if (r < 0.3) a = { k: 'hint' };
    else if (r < 0.4) a = { k: 'flip', p: Math.floor(R() * n) };
    else if (r < 0.5 && M) a = { k: 'open', m: Math.floor(R() * M) };
    else if (r < 0.6) a = S.suggest(G) || { k: 'meter', p: 0 };
    else a = { k: R() < 0.5 ? 'meter' : 'scope', p: Math.floor(R() * n) };
    S.act(G, a);
  }
  return { steps: G.steps, score: S.score(G), stars: S.stars(G, 5), H: G.H, verdict: G.verdict, tests: G.tests, wrong: G.wrong, solved: G.solved,
    failed: G.failed, proven: G.proven, repaired: G.repaired, actions: G.actions, bill: G.bill, alibi: G.alibi, keys: Object.keys(G).sort() };
}
function compareRig(rigA, rigB, tag, seed) {
  same(rigA, rigB, tag + ': rig');
  const va = A.validate(rigA, 400000), vb = B.validate(rigB, 400000);
  same(vfields(va), vfields(vb), tag + ': validate');
  same(A.encode2(rigA), B.encode2(rigB), tag + ': share code');
  same(A.decode2(A.encode2(rigA)), B.decode2(B.encode2(rigB)), tag + ': decoded share code');
  if (!va.ok || !vb.ok) return;
  same(A.manual(va.C), B.manual(vb.C), tag + ': manual');
  same(A.expected(va.C), B.expected(vb.C), tag + ': expected');
  const ga = A.replay(va.C, va.line), gb = B.replay(vb.C, vb.line);
  same([ga.steps, ga.bill, A.score(ga), A.stars(ga, va.par)], [gb.steps, gb.bill, B.score(gb), B.stars(gb, vb.par)], tag + ': par line');
  same(A.billOf(va.C, va.parBill.line), B.billOf(vb.C, vb.parBill.line), tag + ': billOf');
  for (let g = 0; g < 3; g++) same(game(A, va.C, seed * 7 + g), game(B, vb.C, seed * 7 + g), tag + ': game ' + g);
}
let t0 = Date.now();
RAW.forEach((j, i) => compareRig(A.sanitize2(j.rig), B.sanitize2(j.rig), 'job ' + j.id, 100 + i));
for (let level = 0; level <= 3; level++) {
  for (let s = 0; s < PER; s++) {
    const seed = 70000 + level * 1000 + s, opt = level === 3 ? { nest: true } : undefined;
    const ra = A.generate2(seed, level, opt), rb = B.generate2(seed, level, opt);
    compareRig(ra, rb, 'level ' + level + ' seed ' + seed, seed);
    const rk = B.generate2(seed, level, Object.assign({ comebacks: true }, opt || {}));
    if (rk.kills) withKills++;
  }
}
console.log('compat-comeback: ' + RAW.length + ' authored jobs and ' + (4 * PER) + ' generated rigs (' + withKills + ' with kills under { comebacks: true }), ' +
  checks + ' checks, ' + (fails ? fails + ' DIFFERENCES' : 'no change in any existing field') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
