/* Compatibility check for levels 3 and 4 and the trade daily (not run by test/run.js: it needs the code from before them).
   Nothing existing may change. This script checks, against the old commit:
   - src/signal.js and build.js are unchanged, byte for byte;
   - every old export of src/blocks.js is still there, every exported constant is the same, the block library is the same;
   - assemble on every block's bench, with and without each declared fault: the same result;
   - breakIn on every bench with a few seeds: the same rig, fault, tries and rejections, and every validate field but C;
   - generateSystem(trade, seed, level) for levels 0 to 2, every trade, with and without options: the same rig (and so
     the same share code), spec, fault, tries and variants, and every validate field but C;
   - draftStory(C) without options: the same story.
   Usage: node test/compat-daily.js [old commit, default a5d8a52] [seeds per trade and level, default 150] */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const OLD = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : 'a5d8a52';
const PER = +process.argv[3] || 150;
const git = f => execSync('git show ' + OLD + ':' + f, { cwd: ROOT, maxBuffer: 64 << 20 }).toString('utf8');
const dir = path.join(os.tmpdir(), 'kaput-daily-' + OLD);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'signal.js'), git('src/signal.js'));
fs.writeFileSync(path.join(dir, 'blocks.js'), git('src/blocks.js'));
const SA = require(path.join(dir, 'signal.js')), A = require(path.join(dir, 'blocks.js'));
const SB = require('../src/signal.js'), B = require('../src/blocks.js');

let fails = 0, checks = 0;
function same(x, y, msg) { checks++; const a = JSON.stringify(x), b = JSON.stringify(y); if (a !== b) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg + '\n    old ' + String(a).slice(0, 300) + '\n    new ' + String(b).slice(0, 300)); } }
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 20) console.log('  FAIL: ' + msg); } }
const t0 = Date.now();

ok(git('src/signal.js') === fs.readFileSync(path.join(ROOT, 'src/signal.js'), 'utf8'), 'src/signal.js is unchanged');
ok(git('build.js') === fs.readFileSync(path.join(ROOT, 'build.js'), 'utf8'), 'build.js is unchanged');
same(Object.keys(A).filter(k => !(k in B)), [], 'every old export of the blocks is still there');
Object.keys(A).forEach(k => { if (typeof A[k] !== 'function') same(A[k], B[k], 'constant ' + k); else ok(typeof B[k] === 'function', 'function ' + k); });
same(A.BLOCKS, B.BLOCKS, 'the block library');

function vfields(v) { const o = {}; if (!v) return v; Object.keys(v).sort().forEach(k => { if (k !== 'C') o[k] = v[k]; }); return o; }
function gfields(g) { const o = {}; Object.keys(g).sort().forEach(k => { o[k] = k === 'v' ? vfields(g[k]) : g[k]; }); return o; }
let benches = 0, breaks = 0, gens = 0;
for (const blk of A.BLOCKS) {
  for (const trade of blk.trade === 'any' ? ['car', 'home', 'network', 'process'] : [blk.trade]) {
    const spA = A.bench(blk.id, { trade }), spB = B.bench(blk.id, { trade });
    same(spA, spB, blk.id + ' ' + trade + ': bench spec');
    if (!spA) continue;
    const a = A.assemble(spA), b = B.assemble(spB);
    same(a, b, blk.id + ' ' + trade + ': assemble');
    benches++;
    (a.faults || []).forEach(f => {
      const fa = JSON.parse(JSON.stringify(spA)); fa.fault = { block: f.block, fault: f.index };
      same(A.assemble(fa), B.assemble(JSON.parse(JSON.stringify(fa))), blk.id + ': assemble with ' + f.words);
    });
    for (let s = 0; s < 4; s++) {
      const ra = A.breakIn(spA, 11 + s), rb = B.breakIn(spB, 11 + s);
      same(gfields(ra), gfields(rb), blk.id + ' ' + trade + ' seed ' + s + ': breakIn');
      if (ra.ok && rb.ok) same(SA.encode2(ra.rig), SB.encode2(rb.rig), blk.id + ': breakIn share code');
      if (ra.ok && rb.ok) same(A.draftStory(ra.v.C), B.draftStory(rb.v.C), blk.id + ': draftStory');
      breaks++;
    }
  }
}
const OPTS = [undefined, { minPar: 2 }, { minPar: 0, budget: 5000 }];
for (const trade of ['car', 'home', 'network', 'process', 'electric']) {
  for (let level = 0; level <= 2; level++) {
    for (let s = 0; s < PER; s++) {
      const seed = 20000 + s * 13, opt = s % 10 === 0 ? OPTS[(s / 10) % 3] : undefined;
      const ga = A.generateSystem(trade, seed, level, opt), gb = B.generateSystem(trade, seed, level, opt);
      same(gfields(ga), gfields(gb), trade + ' level ' + level + ' seed ' + seed + ': generateSystem');
      if (ga.ok && gb.ok) {
        same(SA.encode2(ga.rig), SB.encode2(gb.rig), trade + ' level ' + level + ' seed ' + seed + ': share code');
        same(A.draftStory(ga.v.C), B.draftStory(gb.v.C), trade + ' level ' + level + ' seed ' + seed + ': draftStory');
      }
      gens++;
    }
  }
}
// Odd levels below 3 still clamp as before (negative, fractional, not a number).
[-1, 1.5, NaN, '2', undefined].forEach(l => same(gfields(A.generateSystem('car', 5, l)), gfields(B.generateSystem('car', 5, l)), 'level ' + l));
console.log('compat-daily: against ' + OLD + ', ' + benches + ' benches, ' + breaks + ' breakIns, ' + gens + ' generated systems, ' + checks + ' checks, ' +
  (fails ? fails + ' DIFFERENCES' : 'no change in anything existing') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
