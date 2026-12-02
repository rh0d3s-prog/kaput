/* Calibration for service job ratings (src/ext/svc-rated.js, SVC_RATING_V = 1). Build first: node build.js
   Rates generated service jobs (KS.generate2 at levels 0, 1, 2, and 3 with nest) with the formula in the built
   bundle and prints:
     - the anchors the formula would want (median raw difficulty per level) next to the ones it uses
     - median, quartiles, interquartile range, min and max of the ratings per level, against 850, 1150, 1450
     - a rough histogram per level, and the largest share of jobs on a single rating (a spike)
     - mean rating by par and by opening suspects, to check that the rating rises with both
     - how long matchmaking takes (ten candidates and their ratings) at a few player ratings
     node tools/svc-rated-calibrate.js              300 jobs per level
     node tools/svc-rated-calibrate.js --n 600      more jobs
     node tools/svc-rated-calibrate.js --fixture    also rewrite test/fixtures/svc-rated-v1.json (only when SVC_RATING_V changes) */
'use strict';
const fs = require('fs'), path = require('path');
const { boot } = require('../test/harness.js');

function arg(name, dflt) { const i = process.argv.indexOf(name); return i >= 0 && process.argv[i + 1] !== undefined ? Number(process.argv[i + 1]) : dflt; }
const N = arg('--n', 300), TARGET = [850, 1150, 1450];
const T = boot();
const H = T.sandbox.KaputBlocks, KS = T.sandbox.KaputSignal, R = T.sandbox.KaputSvcRated;
const quant = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(q * (s.length - 1))] : 0; };
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const P = (s, n) => String(s).padStart(n);

console.log('Service job ratings, formula v' + R.V + ', ' + N + ' jobs per level\n');
const all = [], byLevel = [];
for (let level = 0; level < 4; level++) {
  const rows = [];
  for (let s = 1; s <= N; s++) {
    const rig = KS.generate2(H.hashStr('svc-rated-cal-' + level + '-' + s), level, level === 3 ? { nest: true } : {});
    const v = KS.validate(rig, 200000);
    if (!v.ok) continue;
    const raw = R.raw(rig, v), rr = R.rate(rig, v);
    if (raw === null) continue;
    rows.push({ level, raw, rr, par: v.par, s0: v.suspects0 });
  }
  byLevel.push(rows);
  if (level < 3) all.push.apply(all, rows);
}
console.log('anchors wanted (median raw per level 0, 1, 2): ' + byLevel.slice(0, 3).map(r => quant(r.map(x => x.raw), 0.5).toFixed(2)).join(', '));
console.log('anchors used:                                 ' + R.ANCHORS.map(a => a[0].toFixed(2)).join(', '));
console.log('\nlevel   jobs    p10    p25  median    p75    p90    IQR    min    max   mean  spike  target');
let ok = true;
byLevel.forEach((rows, level) => {
  const rr = rows.map(x => x.rr), p25 = quant(rr, 0.25), med = quant(rr, 0.5), p75 = quant(rr, 0.75);
  const cnt = {};
  rr.forEach(x => { cnt[x] = (cnt[x] || 0) + 1; });
  const spike = Math.max.apply(null, Object.values(cnt)) / rr.length;
  console.log(P(level === 3 ? '3n' : level, 5) + P(rows.length, 7) + P(quant(rr, 0.1), 7) + P(p25, 7) + P(med, 8) + P(p75, 7) + P(quant(rr, 0.9), 7) + P(p75 - p25, 7) +
    P(Math.min.apply(null, rr), 7) + P(Math.max.apply(null, rr), 7) + P(Math.round(mean(rr)), 7) + P((spike * 100).toFixed(0) + '%', 7) + P(level < 3 ? TARGET[level] : '-', 8));
  if (level < 3 && Math.abs(med - TARGET[level]) > 50) { ok = false; console.log('   median is more than 50 from the target'); }
  if (p75 - p25 < 120) { ok = false; console.log('   spread is below 120'); }
  if (spike > 0.1) { ok = false; console.log('   more than a tenth of the jobs share one rating'); }
});
const means = byLevel.map(r => mean(r.map(x => x.rr)));
for (let i = 1; i < means.length; i++) if (means[i] <= means[i - 1]) { ok = false; console.log('   mean rating does not rise from level ' + (i - 1) + ' to ' + i); }
console.log('\nhistogram (100-point buckets, one # per 2% of the level)');
byLevel.forEach((rows, level) => {
  const b = {};
  rows.forEach(x => { const k = Math.floor(x.rr / 100) * 100; b[k] = (b[k] || 0) + 1; });
  console.log('  level ' + (level === 3 ? '3n' : level));
  Object.keys(b).map(Number).sort((x, y) => x - y).forEach(k => console.log('    ' + P(k, 4) + ' ' + '#'.repeat(Math.round(b[k] / rows.length * 50)) + ' ' + b[k]));
});
function byKey(k) {
  const g = {};
  all.forEach(x => { (g[x[k]] = g[x[k]] || []).push(x.rr); });
  // Groups under 20 jobs are printed but not checked: their means are noise.
  const keys = Object.keys(g).map(Number).sort((a, b) => a - b).filter(key => g[key].length >= 5);
  console.log('\nmean rating by ' + k + ' (levels 0 to 2, groups of 5 or more jobs; groups of 20 or more must rise)');
  console.log(keys.map(key => '  ' + P(key, 2) + ': ' + P(Math.round(mean(g[key])), 5) + '  (' + g[key].length + ')').join('\n'));
  const big = keys.filter(key => g[key].length >= 20), ms = big.map(key => mean(g[key]));
  for (let i = 1; i < ms.length; i++) if (ms[i] <= ms[i - 1]) { ok = false; console.log('   not rising at ' + k + ' = ' + big[i]); }
}
byKey('par');
byKey('s0');

// Matchmaking cost: a full pick at a few ratings, Math.random as in the page.
console.log('\nmatchmaking (' + R.CANDIDATES.join(', ') + ' candidates at levels 0, 1, 2, 3n; nested modules from a target of ' + R.NEST + ')');
for (const r of [700, 900, 1100, 1300, 1500, 1700, 1900]) {
  const t = [], miss = [];
  for (let i = 0; i < 10; i++) { const p = R.pick(r); t.push(p.ms); miss.push(Math.abs(p.rr - p.target)); }
  console.log('  rating ' + P(r, 4) + ': median ' + P(quant(t, 0.5), 4) + ' ms, max ' + P(Math.max.apply(null, t), 4) + ' ms, median distance to target ' + quant(miss, 0.5));
}

if (process.argv.indexOf('--fixture') >= 0) {
  const pins = [];
  for (let level = 0; level < 3; level++) for (let i = 1; i <= 30; i++) {
    const seed = H.hashStr('svc-rated-pin-' + level + '-' + i);
    pins.push({ seed, level, rr: R.rate(KS.generate2(seed, level)) });
  }
  const file = path.join(__dirname, '..', 'test', 'fixtures', 'svc-rated-v' + R.V + '.json');
  fs.writeFileSync(file, JSON.stringify({ v: R.V, note: 'Service job ratings by seed and level: KS.generate2(seed, level), rated by src/ext/svc-rated.js.', pins }, null, 1) + '\n');
  console.log('\nwrote ' + file);
}
console.log('\n' + (ok ? 'calibration OK' : 'calibration needs attention'));
process.exit(ok ? 0 : 1);
