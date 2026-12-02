/* Clinic cases (src/sigpacks/a-clinic.js), the Clinical diagnosis shop at grades 1 to 4 (docs/plan-shops.md rank 9,
   design sheet docs/shops/clinical.md): pinned ids and pars, every job has a planned grade, the grades climb with the
   set, the set is ordered by par, a greedy player proves each job within par + 3, the par line and the fix prove it
   at par, validate is quick enough for the browser, the story's claims are true, no bench text names the answer, the
   manual keeps its rules, every scene and the blurb say these are practice cases and not medical advice, no electrical
   word anywhere, herrings and the decoy are wrong, the comeback comes back, the set spreads its moves, and every job
   has a how-it-works card for the Field manual. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const RAW = {};
const addSet = SC.addSet;
SC.addSet = function (set) { RAW[set.id] = JSON.parse(JSON.stringify(set)); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }
function stateOf(c) { return c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady')); }
const EM_DASH = String.fromCharCode(0x2014), EN_DASH = String.fromCharCode(0x2013);
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|corrosion|chafed)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|anaemia|haemoglobin|oesophagus|paediatric|oedema)\b/i;
// The clinic skin is not electrical: none of these words in anything a player reads.
const ELECTRIC = /\b(volts?|voltage|ripple|clock|edges|scope|power|circuit|wires?|wiring|current|battery|charger?|signals?|electric(al)?|amps?|fuse)\b/i;
const PRACTICE = 'This is a made-up practice case, not medical advice.';

const IDS = ['cl-thirst', 'cl-ear', 'cl-thyroid', 'cl-throat', 'cl-iron', 'cl-b12', 'cl-uti', 'cl-sugar', 'cl-allergy', 'cl-sleep', 'cl-nerve', 'cl-physical'];
// Par is part of each job's identity: a change to the engine or a rig that moves it should be noticed.
const PARS = { 'cl-thirst': 1, 'cl-ear': 2, 'cl-thyroid': 2, 'cl-throat': 2, 'cl-iron': 3, 'cl-b12': 3, 'cl-uti': 3, 'cl-sugar': 3, 'cl-allergy': 5,
  'cl-sleep': 6, 'cl-nerve': 6, 'cl-physical': 6 };

const set = SC.sets().find(s => s.id === 'clinic'), raw = RAW.clinic;
ok(!!set, 'the clinic set is registered');
if (set) {
  ok(set.title === 'Clinic cases' && set.shop === 'clinical' && typeof set.area === 'string' && set.area.length > 0, 'Clinic cases joins the clinical shop and names an area');
  ok(/practice/.test(set.blurb) && /not medical advice/.test(set.blurb), 'the blurb says these are practice cases, not medical advice');
  ok(ELECTRIC.test(set.blurb) === false && /^[ -~]*$/.test(set.blurb), 'the blurb is plain and not electrical');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(IDS), 'job ids are the stable list ' + IDS.join(', '));
  const ids = {};
  SC.sets().forEach(s => { if (s.id !== 'clinic') s.jobs.forEach(j => { ids[j.id] = 1; }); });
  ok(set.jobs.every(j => !ids[j.id]), 'no clinic job id is used by another set');
  const count = { 1: 0, 2: 0, 3: 0, 4: 0 }, moves = {};
  let last = 0, lastPar = 0, deep = 0, herrings = 0, decoys = 0, comebacks = 0, hidden4 = 0;
  set.jobs.forEach((j, k) => {
    const tag = j.id, rig = j.rig, R = raw.jobs[k];
    ok(/^cl-[a-z0-9-]{1,20}$/.test(j.id), tag + ': id is short and plain');
    ok(j.grade >= 1 && j.grade <= 4 && Number.isInteger(j.grade), tag + ': grade 1 to 4 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = 1;
    ok(j.skin === 'clinic' && rig.skin === 'clinic' && !SC.isTreeJob(j), tag + ': a flat job on the clinic skin');
    const t0 = Date.now(), v = S.validate(rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par (' + (v.errors || []).join(' ') + ')');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (k >= 2) ok(v.par >= 2, tag + ': after the first two jobs, par is at least 2');
    const C = v.C, cu = S.culprit(C), cp = rig.parts[cu.p], cn = cp.n, mode = S.MODES[cu.mode];
    ok(cu.p === R.rig.fault[0] && mode === R.rig.fault[1], tag + ': the fault survives the registry as authored');
    // A greedy player: the engine's suggestion until one explanation is left, then open what holds it and fix it.
    const G = S.newGame(C);
    let n = 0;
    while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
    for (let m = 0; m < C.nM && !S.canFix(G, cu.p); m++) if (S.canOpen(G, m)) S.act(G, { k: 'open', m });
    S.act(G, { k: 'fix', p: cu.p, mode: cu.mode });
    ok(G.solved && G.verdict === 'proven' && G.tests <= v.par + 3, tag + ': a greedy player proves it within par + 3 (' + G.tests + ', par ' + v.par + ')');
    const P = S.replay(C, v.line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
    ok(P.solved && P.verdict === 'proven' && P.tests <= v.par && S.stars(P, v.par) === 3, tag + ': the par line and the fix prove it at par, three stars');
    const back = S.decode2(S.encode2(rig)), vb = back && S.validate(back, 400000);
    ok(vb && vb.ok && vb.par === v.par, tag + ': survives a share code with the same par');

    // Labels.
    ok(rig.title === R.rig.title && rig.title.length <= S.LIMITS2.title, tag + ': title fits, unclipped');
    R.rig.parts.forEach((q, i) => ok(rig.parts[i].n === q.n && q.n.length <= S.LIMITS2.label && q.n.split(' ').length <= 2, tag + ': short label kept: ' + q.n));
    ok(new Set(rig.parts.map(q => q.n.toLowerCase())).size === rig.parts.length, tag + ': labels are unique');
    ok(JSON.stringify(rig.manual) === JSON.stringify(R.rig.manual), tag + ': the manual is kept as authored');

    // The story: true claims, and at least one real symptom unless the job hides at rest (an inspection).
    const rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
    ok(rig.story === R.rig.story && rig.story.length > 20 && rig.story.length <= S.LIMITS2.story, tag + ': story length ' + rig.story.length);
    let off = false;
    (j.says || []).forEach(c => {
      const pt = rig.parts.find(q => q.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': claim is about a sign or vital sign the story mentions: ' + c[0]);
      ok(pt && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1]);
      if (pt && at[c[0]] !== S.coarse(C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)])) off = true;
    });
    ok(off || rig.inspect, tag + ': the story states a symptom that is really off');
    rd.free.forEach(x => {
      const nm = rig.parts[x.p].n;
      if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, nm)) ok(j.says.some(c => c[0] === nm), tag + ': a symptom the story names is listed: ' + nm);
    });
    if (rig.inspect) {
      ok(rd.free.every(x => x.coarse === S.coarse(C.healthy[C.cfg0 * C.n + x.p])), tag + ': a checkup where nothing shows at rest');
      ok(rig.parts.some(q => q.t === 'switch' && !q.on), tag + ': something must be switched on to show the problem');
      if (rig.parts.some(q => q.t === 'switch' && !q.on)) hidden4++;
    }

    // The herring the patient names, the decoy and the comeback.
    if (j.herring) {
      const hp = rig.parts.findIndex(q => q.n === j.herring), hm = rig.modules.findIndex(m => m.name === j.herring);
      ok((hp >= 0 || hm >= 0) && has(rig.story, j.herring), tag + ': the patient names a herring (' + j.herring + ')');
      ok(hp !== cu.p && (hm < 0 || C.modOf[cu.p] !== hm), tag + ': the herring is not where the trouble is');
      herrings++;
    }
    if (j.decoy) {
      const mi = rig.modules.findIndex(m => m.id === j.decoy), Gd = S.newGame(C), sw = S.doSwap(Gd, { k: 'swap', m: mi });
      ok(mi >= 0 && C.modOf[cu.p] !== mi && sw && !sw.ok && !Gd.solved, tag + ': swapping the decoy ' + j.decoy + ' is a wrong fix');
      decoys++;
    }
    if (rig.kills) {
      rig.kills.forEach(kl => {
        const Gk = S.newGame(C);
        S.act(Gk, { k: 'fix', p: kl.p, mode: S.modesFor(rig.parts[kl.p].t, rig)[0] });
        ok(Gk.solved && Gk.verdict === 'comeback', tag + ': treating ' + rig.parts[kl.p].n + ' only brings the patient back');
      });
      comebacks++;
    }

    // Nothing on the bench names the answer: scene, story, title, questions, manual notes and the theory of operation.
    ok(typeof j.scene === 'string' && j.scene.length >= 120 && j.scene.length <= 700 && sentences(j.scene).length >= 3, tag + ': a scene of three sentences or more (' + (j.scene || '').length + ')');
    ok(j.scene.indexOf(PRACTICE) >= 0, tag + ': the scene says it is a practice case, not medical advice');
    const bench = [j.scene, rig.story, rig.title, rig.manual.system].concat(rig.manual.notes, (j.questions || []).map(x => x.q + ' ' + x.a));
    bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 40) + '"'));
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');
    ok(j.questions && j.questions.length >= 2 && S.questionsOf(rig) === j.questions.length, tag + ': the patient can be asked two questions or more');

    // The manual.
    const man = rig.manual, ns = sentences(man.system).length;
    ok(ns >= 3 && ns <= 6, tag + ': theory in three to six sentences (' + ns + ')');
    ok(JSON.stringify(Object.keys(man.modules).sort()) === JSON.stringify(rig.modules.map(m => m.id).sort()), tag + ': a manual line per module');
    Object.keys(man.modules).forEach(id => { const m = rig.modules.find(q => q.id === id); ok(m && man.modules[id].indexOf(m.name + ':') === 0, tag + ': module line starts with its name: ' + id); });
    ok(Object.keys(man.parts).length === rig.parts.length, tag + ': a datasheet line for every part');
    Object.keys(man.parts).forEach(i => ok(rig.parts[i] && man.parts[i].indexOf(rig.parts[i].n + ': ') === 0, tag + ': parts line starts with its part name: ' + i));
    ok(man.parts[cu.p] && !FAULT_WORDS.test(man.parts[cu.p]), tag + ': the culprit has a plain datasheet line');
    ok(man.notes.some(t => /^Tip: /.test(t)), tag + ': a tip says what the job teaches');
    const texts = [man.system].concat(Object.values(man.modules), Object.values(man.parts), man.notes);
    texts.forEach(t => sentences(t).forEach(s => { if (has(s, cn)) ok(!FAULT_WORDS.test(s), tag + ': manual never pairs ' + cn + ' with a fault word: "' + s + '"'); }));
    const all = [rig.title, rig.story, j.scene].concat(texts, rig.modules.map(m => m.name + ' ' + m.line), rig.parts.map(q => q.n), (j.questions || []).map(x => x.q + ' ' + x.a));
    all.forEach(t => {
      ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': plain ASCII, US spelling, no shouting: ' + t.slice(0, 40));
      ok(!ELECTRIC.test(t), tag + ': no electrical word in "' + t.slice(0, 40) + '"' + (ELECTRIC.test(t) ? ' (' + ELECTRIC.exec(t)[0] + ')' : ''));
    });

    // The how-it-works card, shown only after the solve, so it may name the cause.
    const how = j.how || {};
    ok(typeof how.h === 'string' && how.h.length >= 8 && how.h.length <= 60, tag + ': the card has a short heading (' + (how.h || '').length + ')');
    ok(typeof how.b === 'string' && how.b.length >= 60 && how.b.length <= 900, tag + ': the card body is 60 to 900 characters (' + (how.b || '').length + ')');
    const paras = String(how.b || '').split('\n\n');
    ok(paras.length >= 2 && paras.length <= 3 && paras.every(x => x.trim().length > 20 && x === x.trim()), tag + ': the card has two or three paragraphs');
    [how.h, how.b].forEach(t => {
      t = String(t || '');
      ok(/^[ -~\n]*$/.test(t) && !/[<>]/.test(t), tag + ': the card is plain ASCII text, no HTML');
      ok(t.indexOf('!') < 0 && t.indexOf(EM_DASH) < 0 && t.indexOf(EN_DASH) < 0 && !/\bsimply\b/i.test(t) && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': the card keeps the text rules');
      ok(!ELECTRIC.test(t), tag + ': no electrical word on the card' + (ELECTRIC.test(t) ? ' (' + ELECTRIC.exec(t)[0] + ')' : ''));
    });
  });
  ok(count[1] >= 1 && count[2] >= 4 && count[3] >= 4 && count[4] >= 3, 'one or more grade 1, four or more each of grades 2 and 3, three or more grade 4 (' + JSON.stringify(count) + ')');
  ok(deep * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + deep + ')');
  ok(herrings * 2 >= set.jobs.length, 'a herring in half the jobs or more (' + herrings + ')');
  ok(decoys >= 1 && comebacks >= 1 && hidden4 >= 1, 'a decoy, a comeback and a checkup that hides at rest (' + decoys + ', ' + comebacks + ', ' + hidden4 + ')');
  ok(Object.keys(moves).length >= 10, 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
}

const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) ok(fs.readFileSync(bundle, 'utf8').indexOf("id: 'clinic'") >= 0, 'dist/bundle.js includes the clinic set');

console.log((fails ? fails + ' of ' : 'all ') + checks + ' clinic checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
