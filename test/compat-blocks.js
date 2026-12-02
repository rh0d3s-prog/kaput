/* Compatibility check for blocks (not run by test/run.js: it needs the engine from before them).
   The blocks add src/blocks.js and one line in build.js; nothing existing may change. This script checks:
   - build.js differs from the old one only by src/blocks.js in the logic list, right after src/signal.js;
   - loading src/blocks.js after the engine in one page (as the bundle does) adds window.KaputBlocks and nothing else,
     and leaves every export of KaputSignal as it was (the same functions, the same constants);
   - src/signal.js against the old engine, field by field as test/compat-sense.js does: every authored job and generated
     rigs (each level, nested at level 3, with comebacks, inspections and senses now and then): sanitize2, every field
     of validate but the compiled C, share codes both ways, compile, culprit, manual, expected, the par line, billOf
     and random games; every exported constant and every old export.
   Usage: node test/compat-blocks.js [old commit, default 94c13a4] [rigs per level, default 150] */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OLD = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : '94c13a4';
const PER = +process.argv[3] || 150;
const git = f => execSync('git show ' + OLD + ':' + f, { cwd: ROOT }).toString('utf8');
const oldPath = path.join(os.tmpdir(), 'kaput-signal-' + OLD + '.js');
fs.writeFileSync(oldPath, git('src/signal.js'));
const A = require(oldPath), B = require('../src/signal.js');
const SC = require('../src/signal-content.js');

let fails = 0, checks = 0;
function same(x, y, msg) { checks++; const a = JSON.stringify(x), b = JSON.stringify(y); if (a !== b) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg + '\n    old ' + String(a).slice(0, 300) + '\n    new ' + String(b).slice(0, 300)); } }
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 20) console.log('  FAIL: ' + msg); } }

// build.js: one line differs, and only by the new file in the logic list.
const ob = git('build.js').split('\n'), nb = fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8').split('\n');
const diffs = [];
for (let i = 0; i < Math.max(ob.length, nb.length); i++) if (ob[i] !== nb[i]) diffs.push(i);
ok(diffs.length === 1 && nb[diffs[0]] === ob[diffs[0]].replace("'src/signal.js', ", "'src/signal.js', 'src/blocks.js', "), 'build.js: only src/blocks.js added after src/signal.js (' + diffs.length + ' lines differ)');

// One page: the engine, then the blocks, as in the bundle.
const ctx = { console, TextEncoder, TextDecoder, btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary') };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/signal.js'), 'utf8'), ctx, { filename: 'signal.js' });
const before = Object.keys(ctx).sort(), sig = ctx.KaputSignal, exp = {};
Object.keys(sig).forEach(k => { exp[k] = sig[k]; });
const constants = JSON.stringify(Object.keys(sig).filter(k => typeof sig[k] !== 'function').map(k => [k, sig[k]]));
vm.runInContext(fs.readFileSync(path.join(ROOT, 'src/blocks.js'), 'utf8'), ctx, { filename: 'blocks.js' });
const added = Object.keys(ctx).sort().filter(k => before.indexOf(k) < 0);
same(added, ['KaputBlocks'], 'globals added by src/blocks.js');
ok(ctx.KaputSignal === sig && Object.keys(sig).length === Object.keys(exp).length && Object.keys(exp).every(k => sig[k] === exp[k]), 'KaputSignal: the same exports after the blocks load');
same(JSON.stringify(Object.keys(sig).filter(k => typeof sig[k] !== 'function').map(k => [k, sig[k]])), constants, 'KaputSignal constants after the blocks load');
ok(ctx.KaputBlocks && ctx.KaputBlocks.assemble(ctx.KaputBlocks.bench('starter')).ok, 'KaputBlocks works in the page');
// Requiring the blocks in Node leaves the engine module as it was too.
const keysB = Object.keys(B).join(','), constB = JSON.stringify(Object.keys(B).filter(k => typeof B[k] !== 'function').map(k => [k, B[k]]));
require('../src/blocks.js');
same([Object.keys(B).join(','), JSON.stringify(Object.keys(B).filter(k => typeof B[k] !== 'function').map(k => [k, B[k]]))], [keysB, constB], 'the engine module after require(blocks)');

// The engine, field by field.
const RAW = [];
const addSet = SC.addSet;
SC.addSet = function (set) { set.jobs.forEach(j => RAW.push({ id: j.id, rig: JSON.parse(JSON.stringify(j.rig)) })); return addSet(set); };
const dir = path.join(ROOT, 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;
function vfields(v) { const o = {}; Object.keys(v).sort().forEach(k => { if (k !== 'C') o[k] = v[k]; }); return o; }
function cfields(C) {
  return { n: C.n, hyps: C.hyps.map(h => [h.p, h.m, Array.from(h.sig), h.sen ? Array.from(h.sen) : null]), trueH: C.trueH, healthy: Array.from(C.healthy), cfg0: C.cfg0,
    free: C.free, killP: C.killP, killM: C.killM, none: C.none, bill: C.bill, freeS: C.freeS };
}
function game(S, C, seed) {
  const R = S.rng(seed), G = S.newGame(C), n = C.n, M = C.nM, refused = [];
  for (let i = 0; i < 25 && !G.solved && !G.failed; i++) {
    const r = R();
    let a;
    if (r < 0.08) a = { k: 'fix', p: Math.floor(R() * n), mode: Math.floor(R() * S.MODES.length) };
    else if (r < 0.12 && M) a = { k: 'swap', m: Math.floor(R() * M) };
    else if (r < 0.2 && G.H.length === 1) { const h = S.hypsLeft(G)[0]; a = h.none ? { k: 'signoff' } : { k: 'fix', p: h.p, mode: h.mode }; }
    else if (r < 0.24) a = { k: 'signoff' };
    else if (r < 0.3) a = { k: 'sense', p: Math.floor(R() * n), s: Math.floor(R() * 4) };
    else if (r < 0.36) a = { k: 'hint' };
    else if (r < 0.44) a = { k: 'flip', p: Math.floor(R() * n) };
    else if (r < 0.52 && M) a = { k: 'open', m: Math.floor(R() * M) };
    else if (r < 0.62) a = S.suggest(G) || { k: 'meter', p: 0 };
    else a = { k: R() < 0.5 ? 'meter' : 'scope', p: Math.floor(R() * n) };
    if (S.act(G, a) === null) refused.push(i);
    if (G.verdict === 'comeback' && R() < 0.5) S.act(G, { k: 'reopen' });
  }
  return { steps: G.steps, score: S.score(G), stars: S.stars(G, 5), H: G.H, verdict: G.verdict, tests: G.tests, wrong: G.wrong, solved: G.solved, failed: G.failed,
    actions: G.actions, bill: G.bill, refused, keys: Object.keys(G).sort(), readings: S.readings(G), left: S.timeLeft(G) };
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
  same([ga.steps, ga.bill, A.score(ga), A.stars(ga, va.par)], [gb.steps, gb.bill, B.score(gb), B.stars(gb, vb.par)], tag + ': par line');
  if (va.parBill) same(A.billOf(va.C, va.parBill.line), B.billOf(vb.C, vb.parBill.line), tag + ': billOf');
  for (let g = 0; g < 2; g++) same(game(A, va.C, seed * 7 + g), game(B, vb.C, seed * 7 + g), tag + ': game ' + g);
}
const t0 = Date.now();
let extra = 0;
RAW.forEach((j, i) => compareRig(A.sanitize2(j.rig), B.sanitize2(j.rig), 'job ' + j.id, 100 + i));
for (let level = 0; level <= 3; level++) {
  for (let s = 0; s < PER; s++) {
    const seed = 70000 + level * 1000 + s, opt = level === 3 ? { nest: true } : undefined;
    compareRig(A.generate2(seed, level, opt), B.generate2(seed, level, opt), 'level ' + level + ' seed ' + seed, seed);
    if (s % 5 === 0) {
      const more = [{ comebacks: true }, { inspect: true }, { senses: true }][(s / 5) % 3];
      const o = Object.assign({}, more, opt || {});
      compareRig(A.generate2(seed, level, o), B.generate2(seed, level, o), JSON.stringify(o) + ' level ' + level + ' seed ' + seed, seed + 1);
      extra++;
    }
  }
}
same(Object.keys(A).filter(k => typeof A[k] !== 'function').map(k => [k, A[k]]), Object.keys(A).filter(k => typeof A[k] !== 'function').map(k => [k, B[k]]), 'exported constants');
same(Object.keys(A).filter(k => !(k in B)), [], 'every old export is still there');
console.log('compat-blocks: against ' + OLD + ', ' + RAW.length + ' authored jobs and ' + (4 * PER + extra) + ' generated rigs, ' + checks + ' checks, ' +
  (fails ? fails + ' DIFFERENCES' : 'no change in any existing field') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
