/* Home electrical (src/sigpacks/6-electrical.js), the second Wave A shop at grades 1 to 3 (docs/plan-shops.md): every
   job has a planned grade, the grades climb with the set, the set is ordered by par, a greedy player proves each job
   within par + 3, the par line and the fix prove it at par, validate is quick enough for the browser, every job has a
   herring the customer names, no bench text names the answer, the set spreads its moves, and every job has a
   how-it-works card for the Field manual. Pars are pinned in test/test-sigpacks.js. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; console.log('  FAIL: ' + msg); } }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
const EM_DASH = String.fromCharCode(0x2014), EN_DASH = String.fromCharCode(0x2013);

const set = SC.sets().find(s => s.id === 'electrical');
ok(!!set, 'the electrical set is registered');
if (set) {
  ok(set.title === 'Home electrical' && set.area === 'Around the house', 'Home electrical sits in Around the house on #trades');
  ok(/licensed electrician/.test(set.blurb), 'the blurb says mains wiring is a job for a licensed electrician');
  ok(set.jobs.length >= 12, 'twelve or more jobs (' + set.jobs.length + ')');
  const count = { 1: 0, 2: 0, 3: 0 }, moves = {};
  let last = 0, lastPar = 0, deep = 0;
  set.jobs.forEach(j => {
    const tag = j.id;
    ok(j.grade >= 1 && j.grade <= 4 && j.grade === Math.floor(j.grade), tag + ': grade 1 to 4 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = 1;
    ok(j.skin === 'electric' && j.rig.skin === 'electric', tag + ': electric skin');
    const t0 = Date.now(), v = S.validate(j.rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par >= lastPar, tag + ': the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (j.grade >= 2) ok(v.par >= 2, tag + ': past the first lessons, par is at least 2');
    const C = v.C, cu = S.culprit(C), cn = j.rig.parts[cu.p].n, mode = S.MODES[cu.mode];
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
    // Nothing on the bench names the answer: scene, story, title, questions, manual notes and the theory of operation.
    const bench = [j.scene, j.rig.story, j.rig.title, j.rig.manual.system].concat(j.rig.manual.notes, (j.questions || []).map(x => x.q + ' ' + x.a));
    bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 40) + '"'));
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');
    // The how-it-works card, shown only after the solve, so it may name the cause.
    const how = j.how || {};
    ok(typeof how.h === 'string' && how.h.length >= 8 && how.h.length <= 60, tag + ': the card has a short heading (' + (how.h || '').length + ')');
    ok(typeof how.b === 'string' && how.b.length >= 60 && how.b.length <= 900, tag + ': the card body is 60 to 900 characters (' + (how.b || '').length + ')');
    const paras = String(how.b || '').split('\n\n');
    ok(paras.length >= 2 && paras.length <= 3 && paras.every(x => x.trim().length > 20 && x === x.trim()), tag + ': the card has two or three paragraphs');
    [how.h, how.b].forEach(t => {
      t = String(t || '');
      ok(/^[ -~\n]*$/.test(t) && !/[<>]/.test(t), tag + ': the card is plain ASCII text, no HTML');
      ok(t.indexOf('!') < 0 && t.indexOf(EM_DASH) < 0 && t.indexOf(EN_DASH) < 0 && !/\bsimply\b/i.test(t) && !/ {2}/.test(t), tag + ': the card keeps the text rules');
    });
  });
  ok(count[1] >= 2 && count[1] <= 3 && count[2] >= 4 && count[3] >= 4, 'two or three grade 1, four or more each of grades 2 and 3 (' + JSON.stringify(count) + ')');
  ok(deep * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + deep + ')');
  ok(Object.keys(moves).length >= 9, 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
}
console.log((fails ? fails + ' of ' : 'all ') + checks + ' electrical checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
