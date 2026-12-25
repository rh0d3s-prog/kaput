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

// Stars: the share of the master's gain (over leaving it all alone) that was made: three from 97 in 100, two from 85,
// one from 60. The master's own result is three stars, doing nothing is none.
{
  const K = P.find('mc-barn-find');
  for (let seed = 0; seed < 10; seed++) {
    const R = P.roll(K, seed), S = P.solve(K, R), none = P.result(K, R, [], 0).net, at = gain => ({ net: none + gain });
    ok(P.stars(K, R, S.master.net, S.master) === 3 && P.share(K, R, S.master.net, S.master) === 1, 'seed ' + seed + ': the master\'s own result is three stars');
    ok(P.stars(K, R, none, S.master) === 0 && P.share(K, R, none, S.master) === 0, 'seed ' + seed + ': doing nothing is no stars');
    ok(P.stars(K, R, none - 500, S.master) === 0 && P.share(K, R, none - 500, S.master) === 0, 'seed ' + seed + ': worse than doing nothing is no stars, and no share below nothing');
    ok(P.stars(K, R, S.master.net + 500, S.master) === 3, 'seed ' + seed + ': better than the master is three stars');
    // a master who gained exactly 1000: the edges of each star, to the dollar
    [[1000, 3], [970, 3], [969, 2], [850, 2], [849, 1], [600, 1], [599, 0], [0, 0]].forEach(([g, n]) =>
      ok(P.stars(K, R, none + g, at(1000)) === n, 'seed ' + seed + ': ' + g + ' of 1000 gained is ' + n + ' stars (got ' + P.stars(K, R, none + g, at(1000)) + ')'));
    // a machine the master could not better: matching it is three stars, less is none
    ok(P.stars(K, R, none, at(0)) === 3 && P.stars(K, R, none - 1, at(0)) === 0, 'seed ' + seed + ': with nothing to gain, matching the master is three stars');
  }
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

// Large prices that are not round (a damaged save reaches roll() through clean() alone): the page is not held up,
// and the par is still the exact one, checked against the same brute force on three systems.
{
  const big = (n, value) => P.clean({ id: 'my-big' + n, shop: 'auto', model: 'restore', title: 't', story: 's', machines: [{ name: 'm', value: value }],
    systems: Array.from({ length: n }, (_, i) => ({ name: 'n' + i, weight: 5, part: 49990 - i * 130, devices: ['a', 'b'], looks: ['x', 'y', 'z'] })) }).K;
  let t0 = Date.now();
  P.roll(big(6, 500), 1);
  ok(Date.now() - t0 < 2000, 'a kind with large prices that are not round rolls without holding the page (' + (Date.now() - t0) + ' ms)');
  t0 = Date.now();
  ok(!P.check(big(6, 500)).K && Date.now() - t0 < 5000, 'and is checked, and refused, without holding the page (' + (Date.now() - t0) + ' ms)');
  const K = big(3, 400000);
  for (let seed = 0; seed < 10; seed++) {
    const R = P.roll(K, seed), S = P.solve(K, R);
    const best = (i, m, d) => {
      if (i === K.systems.length) return 0;
      const pr = P.pairOf(R.look[i]), s = K.systems[i];
      let v = P.worth(K, R, i, pr[1], '', 0) + best(i + 1, m, d);
      if (d >= 1) v = Math.max(v, Math.min(...pr.map(c => {
        let b = P.worth(K, R, i, c, '', 0) + best(i + 1, m, d - 1);
        if (c > 0) for (const w of P.WAYS) { const x = P.cost(s, c, w); if (x.m <= m && x.d <= d - 1) b = Math.max(b, P.worth(K, R, i, c, w, 3) - x.m + best(i + 1, m - x.m, d - 1 - x.d)); }
        return b;
      })));
      return v;
    };
    ok(Math.abs(Math.round(R.base + best(0, R.budget, R.days)) - S.par) <= 1, 'par is exact with large prices on seed ' + seed);
    ok(S.master.spent <= R.budget && S.master.days <= R.days && S.master.net >= S.par - 1, 'the master keeps to the money and days with large prices on seed ' + seed);
  }
}

// Saved text of any size is cut before it is worked on: reading it is quick, and gives what the short text gives.
{
  const kind = (story, look) => ({ id: 'my-long', shop: 'auto', model: 'restore', title: 't', story: story, machines: [{ name: 'm', value: 9000 }],
    systems: [1, 2, 3].map(i => ({ name: 'n' + i, weight: i, part: 100 * i, devices: ['a', 'b'], looks: [look, 'y', 'z'] })) });
  const t0 = Date.now(), r = P.clean(kind('A  story. ' + 'x '.repeat(2e6), new Array(100000).fill('A look.')));
  ok(Date.now() - t0 < 1000, 'oversized saved text is read quickly (' + (Date.now() - t0) + ' ms)');
  ok(r.K && r.K.story.length === 240 && r.K.story.indexOf('A story. x x') === 0 && r.K.systems[0].looks[0].length === 4, 'and cut as before');
  ok(JSON.stringify(P.clean(kind('  A   story.  ', ['', ' A look. ', 5, 'Another.'])).K) === JSON.stringify(P.clean(kind('A story.', ['A look.', 'Another.'])).K), 'ordinary text reads as it did');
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
  ok(!big.K && /The story is too long: keep it to 240 characters\./.test(big.errors.join(' ')), 'a story past 240 characters is refused with a reason, not cut quietly: ' + big.errors.join('; '));
  // What would be cut is said, not cut quietly: a long Look line, a seventh machine, a fifth line for one look.
  const longLook = P.parseText(P.TEMPLATE.replace('Look B: The points are pitted', 'Look B: ' + 'The points are pitted and worn. '.repeat(4) + 'The points are pitted'), SHOPS);
  ok(!longLook.K && /Look B line is too long: keep it to 90 characters/.test(longLook.errors.join(' ')), 'a Look line past 90 characters is refused with a reason: ' + longLook.errors.join('; '));
  const seven = P.parseText(P.TEMPLATE + '\nMachine: Another one | 9000 | A line.'.repeat(6), SHOPS);
  ok(!seven.K && /Machines: 6 at most/.test(seven.errors.join(' ')), 'a seventh machine is refused with a reason: ' + seven.errors.join('; '));
  const five = P.parseText(P.TEMPLATE + '\nLook C: The loom is gone.'.repeat(4), SHOPS);
  ok(!five.K && /Look C lines: 4 at most/.test(five.errors.join(' ')), 'a fifth line for one look is refused with a reason: ' + five.errors.join('; '));
  // A machine's line keeps a | written in it; a fourth field on a System line is said, not dropped.
  const barLine = P.parseText(P.TEMPLATE.replace('Thirty years in a barn.', 'Thirty years in a barn | seized | no title'), SHOPS);
  ok(barLine.K && barLine.K.machines[0].line === 'Thirty years in a barn | seized | no title', 'a machine line keeps its | : ' + barLine.errors.join('; '));
  const four = P.parseText(P.TEMPLATE.replace('System: Ignition | 3 | 180', 'System: Ignition | 3 | 180 | 9'), SHOPS);
  ok(!four.K && /a System line has three parts/.test(four.errors.join(' ')), 'a fourth field on a System line is refused with a reason: ' + four.errors.join('; '));
  // A project from a code with | or , in its names comes back from Edit as it went in.
  if (r.K) {
    const odd = JSON.parse(JSON.stringify(r.K));
    odd.machines[0].name = 'CB750 | K2'; odd.machines[0].line = 'Seized | no title';
    odd.systems[0].name = 'Ign | spark\\'; odd.systems[0].devices = ['Nuts, bolts', 'Coil', 'A\\B', 'Plug'];
    const oc = P.fromCode(P.toCode(odd));
    ok(!!oc.K, 'a code with separators in its names reads: ' + oc.errors.join('; '));
    if (oc.K) {
      const back = P.parseText(P.toText(oc.K), SHOPS);
      ok(back.K && JSON.stringify(back.K.machines) === JSON.stringify(oc.K.machines) && JSON.stringify(back.K.systems) === JSON.stringify(oc.K.systems),
        'names with | and , round-trip through the text: ' + back.errors.join('; '));
    }
  }
  // A project where fixing never pays is refused.
  const dull = P.parseText(P.TEMPLATE.replace(/\| 9000 \|/, '| 500 |').replace(/\| 180$/m, '| 9000').replace(/\| 140$/m, '| 9000').replace(/\| 90$/m, '| 9000'), SHOPS);
  ok(!dull.K, 'a project where fixing never pays is refused');
}

console.log(fails ? fails + ' of ' + checks + ' checks failed' : 'test-project: all ' + checks + ' checks passed');
process.exit(fails ? 1 : 0);
