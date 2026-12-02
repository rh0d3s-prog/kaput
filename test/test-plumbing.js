/* Home plumbing (src/sigpacks/6-plumbing.js), the first Wave A shop at grades 1 to 3 (docs/plan-shops.md): every job
   has a planned grade, the grades climb with the set, a greedy player proves each job within par + 3, the par line
   and the fix prove it at par, validate is quick enough for the browser, every job has a herring the customer names,
   and the set spreads its moves. Pars are pinned in test/test-sigpacks.js. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; console.log('  FAIL: ' + msg); } }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }

const set = SC.sets().find(s => s.id === 'plumbing');
ok(!!set, 'the plumbing set is registered');
if (set) {
  ok(set.title === 'Home plumbing' && set.area === 'Around the house', 'Home plumbing sits in Around the house on #trades');
  ok(set.jobs.length >= 12, 'twelve or more jobs (' + set.jobs.length + ')');
  const count = { 1: 0, 2: 0, 3: 0 }, moves = {};
  let last = 0, deep = 0;
  set.jobs.forEach(j => {
    const tag = j.id;
    ok(j.grade === 1 || j.grade === 2 || j.grade === 3, tag + ': grade 1 to 3 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = 1;
    ok(j.skin === 'plumbing' && j.rig.skin === 'plumbing', tag + ': plumbing skin');
    const t0 = Date.now(), v = S.validate(j.rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    if (v.par >= 4) deep++;
    if (j.grade >= 2) ok(v.par >= 2, tag + ': past the first lessons, par is at least 2');
    const C = v.C, cu = S.culprit(C);
    // A greedy player: the engine's suggestion until one explanation is left, then open what holds it and fix it.
    const G = S.newGame(C);
    let n = 0;
    while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
    for (let m = 0; m < C.nM && !S.canFix(G, cu.p); m++) if (S.canOpen(G, m)) S.act(G, { k: 'open', m });
    S.act(G, { k: 'fix', p: cu.p, mode: cu.mode });
    ok(G.solved && G.verdict === 'proven' && G.tests <= v.par + 3, tag + ': a greedy player proves it within par + 3 (' + G.tests + ', par ' + v.par + ')');
    const P = S.replay(C, v.line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
    ok(P.solved && P.verdict === 'proven' && P.tests <= v.par, tag + ': the par line and the fix prove it at par');
    // The herring: a part the customer names, not where the fault is.
    const hp = j.rig.parts.findIndex(q => q.n === j.herring);
    ok(hp >= 0 && hp !== cu.p && has(j.rig.story, j.herring), tag + ': the customer names a herring that is not the culprit (' + j.herring + ')');
    ok(!has(j.scene, j.rig.parts[cu.p].n), tag + ': the scene does not name the culprit');
  });
  ok(count[1] === 2 && count[2] >= 5 && count[3] >= 5, 'two grade 1, five or more each of grades 2 and 3 (' + JSON.stringify(count) + ')');
  ok(deep * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + deep + ')');
  ok(Object.keys(moves).length >= 9, 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
}
console.log((fails ? fails + ' of ' : 'all ') + checks + ' plumbing checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
