/* Grammar and editing (src/sigpacks/b-grammar.js), the text skin's first shop (docs/shops/grammar.md, plan-shops rank
   11): twelve jobs at grades 1 to 4, the grades climb with the set, the set is ordered by par and the pars are pinned
   here, a greedy player proves each job within par + 3, the par line and the fix prove it at par, validate is quick
   enough for the browser, every rig fits the text bench (word groups in reading order, readers as loads, no modules),
   no bench text names the faulty word group or its fault mode (the engine's name or the text skin's), the story's
   claims use the shared words and name the reader, herrings are real and wrong, the set spreads its moves, and every
   job has a how-it-works card for the Field manual. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; console.log('  FAIL: ' + msg); } }
// A name as a whole phrase, also when it starts or ends with punctuation (word groups like "on the bench." do).
function has(text, name) { return new RegExp('(^|[^A-Za-z0-9])' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])', 'i').test(String(text)); }
const EM_DASH = String.fromCharCode(0x2014), EN_DASH = String.fromCharCode(0x2013);
const st = c => c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady'));

const PARS = { 'gr-their': 2, 'gr-whom': 2, 'gr-tense': 2, 'gr-box': 3, 'gr-its': 3, 'gr-pronoun': 3, 'gr-redund': 3, 'gr-only': 3,
  'gr-dangle': 4, 'gr-dropped': 5, 'gr-splice': 6, 'gr-runon': 6 };
const FAULTS = { 'gr-their': 'weak', 'gr-whom': 'weak', 'gr-tense': 'weak', 'gr-box': 'weak', 'gr-its': 'weak', 'gr-pronoun': 'dead',
  'gr-redund': 'high', 'gr-only': 'weak', 'gr-dangle': 'short', 'gr-dropped': 'gappy', 'gr-splice': 'noisy', 'gr-runon': 'trips' };

const set = SC.sets().find(s => s.id === 'grammar');
ok(!!set, 'the grammar set is registered');
if (set) {
  ok(set.title === 'Grammar and editing' && set.shop === 'grammar' && set.area === 'Office and money', 'Grammar and editing is in its shop and in Office and money');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(Object.keys(PARS)), 'the job ids are the stable list (' + set.jobs.map(j => j.id).join(', ') + ')');
  const count = { 1: 0, 2: 0, 3: 0, 4: 0 }, moves = {}, sentences = {};
  let last = 0, lastPar = 0, deep = 0, herrings = 0;
  set.jobs.forEach((j, k) => {
    const tag = j.id, rig = j.rig, P = rig.parts;
    ok([1, 2, 3, 4].indexOf(j.grade) >= 0, tag + ': grade 1 to 4 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = (moves[j.move] || 0) + 1;
    ok(j.skin === 'text' && rig.skin === 'text', tag + ': text skin');
    // The text bench draws the rig as its sentence: no modules, readers are loads, word groups are short and unique.
    ok(!(rig.modules || []).length, tag + ': no modules, so the bench draws the sentence');
    ok(P.filter(q => q.t === 'supply').length === 1 && P.some(q => q.t === 'load'), tag + ': one meaning and at least one reader');
    const names = {};
    P.forEach(q => { ok(!names[q.n.toLowerCase()], tag + ': part names are unique: ' + q.n); names[q.n.toLowerCase()] = 1; ok(q.n.length <= S.LIMITS2.label, tag + ': name fits: ' + q.n); });
    const words = P.filter(q => q.t !== 'supply' && q.t !== 'load' && q.t !== 'meter').sort((a, b) => a.x - b.x || a.y - b.y).map(q => q.n).join(' ');
    ok(!sentences[words], tag + ': a sentence of its own (' + words + ')');
    sentences[words] = 1;
    const t0 = Date.now(), v = S.validate(rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par (' + (v.errors || []).join(' ') + ')');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (k >= 2) ok(v.par >= 2, tag + ': after the first two jobs, par is at least 2');
    const C = v.C, cu = S.culprit(C), cn = P[cu.p].n, mode = S.MODES[cu.mode], skinMode = S.modeName('text', cu.mode);
    ok(mode === FAULTS[j.id], tag + ': the fault is ' + FAULTS[j.id] + ' (' + mode + ')');
    ok(P[cu.p].t !== 'supply' && P[cu.p].t !== 'load', tag + ': the fault is in a word group');
    // A greedy player: the engine's suggestion until one explanation is left, then the fix.
    const G = S.newGame(C);
    let n = 0;
    while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
    S.act(G, { k: 'fix', p: cu.p, mode: cu.mode });
    ok(G.solved && G.verdict === 'proven' && G.tests <= v.par + 3, tag + ': a greedy player proves it within par + 3 (' + G.tests + ', par ' + v.par + ')');
    const R = S.replay(C, v.line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
    ok(R.solved && R.verdict === 'proven' && R.tests <= v.par, tag + ': the par line and the fix prove it at par');
    // The story's claims: the shared words, about a reader the story names, true at the start.
    const rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[P[x.p].n] = x.coarse; });
    ok(Array.isArray(j.says) && j.says.length >= 1, tag + ': lists what the story claims');
    (j.says || []).forEach(c => {
      ok(['dark', 'dim', 'steady', 'flickering'].indexOf(c[1]) >= 0, tag + ': the claim uses a shared word (' + c[1] + ')');
      ok(has(rig.story, c[0]) && at[c[0]] !== undefined && st(at[c[0]]) === c[1], tag + ': the story names ' + c[0] + ' and it really is ' + c[1]);
    });
    // The herring: a word group the writer or a friend names, not where the fault is.
    if (j.herring) {
      herrings++;
      const hp = P.findIndex(q => q.n === j.herring);
      ok(hp >= 0 && hp !== cu.p && has(rig.story, j.herring), tag + ': the story names a herring that is not the fault (' + j.herring + ')');
    }
    // Nothing on the bench names the answer: scene, story, title, theory, notes and questions never hold the faulty
    // word group's words or its mode, in the engine's name or the skin's.
    const man = rig.manual || {};
    const bench = [j.scene, rig.story, rig.title, man.system].concat(man.notes || [], (j.questions || []).map(x => x.q + ' ' + x.a));
    bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !has(t, skinMode) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 40) + '"'));
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');
    ok(Array.isArray(man.notes) && man.notes.length >= 1 && man.parts && Object.keys(man.parts).length === P.length, tag + ': the manual has notes and a line for every part');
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
  ok(set.jobs.length === 12, 'twelve jobs (' + set.jobs.length + ')');
  ok(count[1] === 1 && count[2] === 4 && count[3] === 4 && count[4] === 3, 'one grade 1, four each of grades 2 and 3, three grade 4 (' + JSON.stringify(count) + ')');
  ok(deep * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + deep + ')');
  ok(herrings * 2 >= set.jobs.length - 1 && herrings * 3 <= set.jobs.length * 2, 'a herring in about half the jobs (' + herrings + ')');
  ok(Object.keys(moves).length >= 9 && Object.values(moves).every(m => m <= 2), 'the set spreads its moves (' + JSON.stringify(moves) + ')');
}
console.log((fails ? fails + ' of ' : 'all ') + checks + ' grammar checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
