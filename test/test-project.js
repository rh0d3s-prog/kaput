/* Shop projects, the engine (src/project.js) and every authored kind (src/projects/*.js): each kind is clean and
   fair (opening and choosing matter), a roll is fixed by its seed, the budget and days never depend on the hidden
   conditions, no lazy plan matches the master, the par is exact against a brute-force search on small machines, the
   master never does worse than par, and player text and codes round-trip and refuse junk. */
'use strict';
const P = require('../src/project.js');
const fs = require('fs'), path = require('path');
fs.readdirSync(path.join(__dirname, '..', 'src', 'projects')).filter(f => f.endsWith('.js')).sort().forEach(f => require(path.join(__dirname, '..', 'src', 'projects', f)));
let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }

const SHOPS = ['auto', 'plumbing', 'electrical', 'cooking', 'hvac', 'appliance', 'baking', 'computers', 'clinical', 'money', 'grammar', 'garden', 'engines', 'bikes',
  'motorcycles', 'electronics', 'logic', 'aviation', 'field'];
const kinds = P.kinds();
ok(kinds.length >= 12, 'at least twelve kinds');
ok(P.kinds('motorcycles').length >= 1 && P.kinds('auto').length >= 1, 'motorcycles and auto have a restoration');
for (const K of kinds) {
  ok(SHOPS.includes(K.shop), K.id + ': a real shop');
  const r = P.check(JSON.parse(JSON.stringify(K)));
  ok(!!r.K, K.id + ': fair to play: ' + r.errors.join('; '));
  K.systems.forEach(s => {
    ok(s.devices.length === 4, K.id + '/' + s.id + ': four devices');
    s.devices.forEach(d => ok(d.length <= 16, K.id + ': device name fits under a part: ' + d));
    s.looks.forEach((a, j) => a.forEach(t => ok(!/\b(fine|tired|bad|wrecked)\b/i.test(t), K.id + '/' + s.id + ' look ' + j + ' names a state: ' + t)));
  });
  let lazy = 0, t0 = Date.now(), N = 30;
  for (let seed = 0; seed < N; seed++) {
    const R1 = P.roll(K, seed), R2 = P.roll(K, seed);
    ok(JSON.stringify(R1) === JSON.stringify(R2), K.id + ': a seed is one machine');
    ok(R1.cond.filter(c => c > 0).length >= 2, K.id + ': at least two systems need work');
    R1.look.forEach((k, i) => ok(P.pairOf(k).includes(R1.cond[i]), K.id + ': the look fits the truth'));
    const S = P.solve(K, R1);
    ok(S.master.net >= S.par - 1, K.id + ' seed ' + seed + ': the master does at least par (' + S.master.net + ' vs ' + S.par + ')');
    ok(S.master.spent <= R1.budget && S.master.days <= R1.days, K.id + ': the master keeps to the money and the days');
    const none = P.result(K, R1, [], 0).net;
    ok(S.master.net > none, K.id + ' seed ' + seed + ': the master beats doing nothing');
    if (R1.t < 39) lazy += 0; else lazy++;
  }
  ok(lazy <= 2, K.id + ': rolls almost always find a machine no lazy plan solves (' + lazy + ' gave up)');
  ok((Date.now() - t0) / N < 120, K.id + ': a roll is quick enough for a phone (' + ((Date.now() - t0) / N).toFixed(0) + ' ms)');
}

// The budget and days come from the kind and machine alone.
{
  const K = P.find('mc-barn-find'), seen = {};
  for (let s = 0; s < 60; s++) { const R = P.roll(K, s); const key = R.machine; seen[key] = seen[key] || new Set(); seen[key].add(R.budget + '|' + R.days); }
  Object.values(seen).forEach(v => ok(v.size === 1, 'budget and days do not depend on the conditions'));
}

// Par is exact: a brute force over every strategy (open or leave, then the way per revealed state), with the
// worse state chosen after each opening, on a cut-down three-system machine.
{
  const K0 = JSON.parse(JSON.stringify(P.find('mc-barn-find')));
  K0.id = 'brute'; K0.systems = K0.systems.slice(0, 3);
  const K = P.clean(K0).K;
  for (let seed = 0; seed < 25; seed++) {
    const R = P.roll(K, seed), S = P.solve(K, R);
    function best(i, m, d) {
      if (i === K.systems.length) return 0;
      const pr = P.pairOf(R.look[i]), s = K.systems[i];
      let v = P.worth(K, R, i, pr[1], '', 0) + best(i + 1, m, d);
      if (d >= 1) {
        const o = Math.min(...pr.map(c => {
          let b = P.worth(K, R, i, c, '', 0) + best(i + 1, m, d - 1);
          if (c > 0) for (const w of P.WAYS) { const x = P.cost(s, c, w); if (x.m <= m && x.d <= d - 1) b = Math.max(b, P.worth(K, R, i, c, w, 3) - x.m + best(i + 1, m - x.m, d - 1 - x.d)); }
          return b;
        }));
        v = Math.max(v, o);
      }
      return v;
    }
    ok(Math.abs(Math.round(R.base + best(0, R.budget, R.days)) - S.par) <= 1, 'par is exact on seed ' + seed);
  }
}

// Player text: the template reads, round-trips, and junk is refused with plain reasons.
{
  const r = P.parseText(P.TEMPLATE, SHOPS);
  ok(!!r.K, 'the template reads: ' + r.errors.join('; '));
  if (r.K) {
    const again = P.parseText(P.toText(r.K), SHOPS);
    ok(again.K && JSON.stringify(again.K.systems) === JSON.stringify(r.K.systems), 'text round-trips');
    const c = P.fromCode(P.toCode(r.K));
    ok(c.K && c.K.title === r.K.title, 'a code round-trips');
    ok(/^my-/.test(r.K.id), 'a player kind has a my- id');
  }
  ok(!P.parseText('hello world', SHOPS).K, 'junk text is refused');
  ok(!P.parseText(P.TEMPLATE.replace('Shop: motorcycles', 'Shop: moon'), SHOPS).K, 'an unknown shop is refused');
  ok(!P.fromCode('KPJ1.' + Buffer.from('{"__proto__":{"x":1},"title":"<script>"}').toString('base64')).K, 'a hostile code is refused');
  ok(!P.fromCode('nonsense').K && !P.fromCode('KPJ1.@@@@').K, 'a bad code is refused');
  const big = P.parseText(P.TEMPLATE.replace('Story: ', 'Story: ' + 'x'.repeat(5000)), SHOPS);
  ok(!big.K || big.K.story.length <= 240, 'long text is cut');
  // A project where fixing never pays is refused.
  const dull = P.parseText(P.TEMPLATE.replace(/\| 9000 \|/, '| 500 |').replace(/\| 180$/m, '| 9000').replace(/\| 140$/m, '| 9000').replace(/\| 90$/m, '| 9000'), SHOPS);
  ok(!dull.K, 'a project where fixing never pays is refused');
}

console.log(fails ? fails + ' of ' + checks + ' checks failed' : 'test-project: all ' + checks + ' checks passed');
process.exit(fails ? 1 : 0);
