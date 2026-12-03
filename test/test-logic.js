/* The logic bench (src/sigpacks/c-logic.js, design sheet docs/shops/logic.md): the set joins the Logic and controls
   shop, ids are stable and pars pinned, grades climb and the set is ordered by par, a greedy player proves each job
   within par + 3 and the par line proves it at par, nothing on the bench names the answer, every job has a
   how-it-works card, the set uses every gate of the family, and a job turns on only what it uses. */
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
const PARS = { 'lg-start': 1, 'lg-door': 2, 'lg-drive': 2, 'lg-hall': 3, 'lg-backup': 3, 'lg-stairs': 3, 'lg-twohand': 3, 'lg-level': 3, 'lg-probes': 4, 'lg-press': 5, 'lg-guard': 6 };
const MOVES = ['free', 'walk', 'split', 'compare', 'shape', 'ports', 'hidden', 'neighbor', 'flip', 'upstream', 'twoneeds', 'every', 'guess', 'inputs'];

const set = SC.sets().find(s => s.id === 'logic');
ok(!!set, 'the logic set is registered');
if (set) {
  ok(set.title === 'The logic bench' && set.area === 'Machines and tech' && set.shop === 'logic', 'The logic bench sits in Machines and tech and joins the logic shop');
  ok(/qualified people/.test(set.blurb), 'the blurb says real safety circuits are tested by qualified people');
  ok(set.jobs.map(j => j.id).join() === Object.keys(PARS).join(), 'the job ids are stable and in order (' + set.jobs.map(j => j.id).join() + ')');
  const others = {};
  SC.sets().forEach(s => { if (s.id !== 'logic') s.jobs.forEach(j => { others[j.id] = 1; }); });
  ok(set.jobs.every(j => !others[j.id]), 'no id is used by another set');
  const count = {}, moves = {}, types = {}, culModes = {};
  let last = 0, lastPar = 0, deep = 0;
  set.jobs.forEach(j => {
    const tag = j.id;
    ok(j.grade >= 1 && j.grade <= 4 && j.grade === Math.floor(j.grade), tag + ': grade 1 to 4 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = 1;
    ok(MOVES.indexOf(j.move) >= 0, tag + ': names a move (' + j.move + ')');
    ok(j.skin === 'electric' && j.rig.skin === 'electric', tag + ': electric skin');
    j.rig.parts.forEach(q => { types[q.t] = 1; if (S.mainIns(q) > 2) types['wide-' + q.t] = 1; });
    const t0 = Date.now(), v = S.validate(j.rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par ' + JSON.stringify(v.errors || []));
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === PARS[j.id], tag + ': par ' + PARS[j.id] + ' (' + v.par + ')');
    ok(v.par >= lastPar, tag + ': the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (j.grade >= 2) ok(v.par >= 2, tag + ': past the first lessons, par is at least 2');
    const C = v.C, cu = S.culprit(C), cn = j.rig.parts[cu.p].n, mode = S.MODES[cu.mode];
    culModes[mode] = 1;
    // A greedy player: the engine's suggestion until one explanation is left, then the fix.
    const G = S.newGame(C);
    let n = 0;
    while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
    S.act(G, { k: 'fix', p: cu.p, mode: cu.mode });
    ok(G.solved && G.verdict === 'proven' && G.tests <= v.par + 3, tag + ': a greedy player proves it within par + 3 (' + G.tests + ', par ' + v.par + ')');
    const P = S.replay(C, v.line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
    ok(P.solved && P.verdict === 'proven' && P.tests <= v.par, tag + ': the par line and the fix prove it at par');
    // The herring: a part the customer names, not where the fault is. An inspection has no customer theory.
    if (j.rig.inspect) ok(!j.herring, tag + ': an inspection has no herring');
    else {
      const hp = j.rig.parts.findIndex(q => q.n === j.herring);
      ok(hp >= 0 && hp !== cu.p && has(j.rig.story, j.herring), tag + ': the customer names a herring that is not the culprit (' + j.herring + ')');
    }
    // Nothing on the bench names the answer: the culprit, its fault mode, or (for an input fault) the words of that fault.
    const bench = [j.scene, j.rig.story, j.rig.title, j.rig.manual.system].concat(j.rig.manual.notes);
    bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !/\bshort(ed|s|ing)?\b/i.test(t) && !/\b(ignor\w*|bridged?|stuck|dead|drift\w*)\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 40) + '"'));
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');
    j.says.forEach(c => ok(has(j.rig.story, c[0]), tag + ': the story names ' + c[0]));
    // Only what it uses: the input faults are among the suspects only where the board has a family gate, a wide gate or modes3.
    const logicRig = S.logic(j.rig), inputHyps = C.hyps.filter(h => h.m >= S.LOGIC_MODES).length;
    ok(logicRig || inputHyps === 0, tag + ': a plain board has no input fault among its suspects');
    if (j.rig.modes3) ok(j.rig.parts.every(q => S.TYPES2.indexOf(q.t) < S.LOGIC_TYPES && S.mainIns(q) <= 2), tag + ': modes3 is set only where nothing else turns the input faults on');
    // An input fault can only be exposed by changing inputs, so such a board has controls to change.
    if (inputHyps) ok(j.rig.parts.some(q => q.t === 'switch'), tag + ': a board with input faults has a control to set its inputs');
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
  ok(count[1] === 2 && count[2] >= 3 && count[3] >= 3 && count[4] >= 1, 'two grade 1 jobs, three or more each of grades 2 and 3, and a grade 4 (' + JSON.stringify(count) + ')');
  ok(deep >= 3, 'three or more jobs at par 4 or more (' + deep + ')');
  ok(Object.keys(moves).length >= 8, 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
  ok(['and', 'or', 'nand', 'xor', 'sel', 'vote', 'cmp', 'wide-and'].every(t => types[t]), 'the set uses AND, OR, NAND, XOR, the selector, the voter, compare and a wide AND (' + Object.keys(types).join(', ') + ')');
  ok(culModes.deaf2 && culModes.deaf3 && culModes.bridge && culModes.dead && culModes.drift, 'the faults include an ignored input, bridged inputs and ordinary ones (' + Object.keys(culModes).join(', ') + ')');
  ok(set.jobs.filter(j => j.rig.inspect).length === 1, 'one inspection');
  ok(set.jobs.filter(j => j.rig.parts.some(q => S.nSup(q))).map(j => j.id).join() === 'lg-drive', 'only the drive job has supports (a part that needs power and an enable)');
  ok(set.jobs.filter(j => j.rig.modes3).map(j => j.id).join() === 'lg-twohand', 'only the two-hand job needs modes3');
}
console.log((fails ? fails + ' of ' : 'all ') + checks + ' logic checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
