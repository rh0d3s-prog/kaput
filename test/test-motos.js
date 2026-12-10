/* Motorcycle shop (src/sigpacks/a-motos.js), split from the bike shop on 2026-12-01 (design sheet
   docs/shops/motorcycles.md): the set joins the motorcycles shop in Vehicles, the job ids are stable and their pars pinned
   here (the clutch keeps its old id bk-clutch), every job has a planned grade (one Trainee, three Apprentice, two
   Practitioner, two Senior) climbing through the set and ordered by par within each grade, a greedy player proves each
   job within par + 3, the par line and the fix prove it at par, validate is quick enough for the browser, the rider names
   a herring in every job, the decoy swap is a wrong fix, a new battery comes back when the charging fault is left, no
   bench text names the answer, the story's claims are true, the manual follows the house rules, wiring and fuel jobs are
   on the car skin and the clutch on the bike skin (with no electric word), the set spreads its moves, and every job has a
   how-it-works card. */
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
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|corrosion|chafed|seized|slack|stretched|bent|snapped|frayed|rusted|rusty|overcharging|chattering)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|tyres|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|petrol|mudguard)\b/i;
const ELECTRIC = /\b(voltage|volts?|ripple|clock|edges|scope|wire|wires|wiring|circuit|current|electric|electrical|battery|spark|ignition|fuse)\b/i;
const MOVES = ['free', 'walk', 'split', 'compare', 'shape', 'ports', 'hidden', 'neighbor', 'flip', 'upstream', 'twoneeds', 'every', 'guess'];

// Stable ids and pinned pars, in set order.
const PARS = { 'mc-brake': 2, 'mc-crank': 2, 'mc-reserve': 2, 'mc-charge': 3, 'mc-stand': 3, 'mc-flicker': 6, 'bk-clutch': 6, 'mc-pump': 7 };

const set = SC.sets().find(s => s.id === 'motos');
ok(!!set, 'the motos set is registered');
if (set) {
  const raw = RAW.motos;
  ok(set.title === 'Motorcycles on the lift' && set.area === 'Vehicles' && set.shop === 'motorcycles', 'Motorcycle shop sits in Vehicles and joins the motorcycles shop');
  ok(typeof set.blurb === 'string' && set.blurb.length > 10 && /mechanic/.test(set.blurb), 'the blurb says to have a mechanic check your own brakes');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(Object.keys(PARS)), 'job ids are the stable list ' + Object.keys(PARS).join(', '));
  ok(!SC.sets().some(s => s.id !== 'motos' && s.jobs.some(j => j.id === 'bk-clutch')), 'the clutch job moved here and is in no other set');
  const count = { 1: 0, 2: 0, 3: 0, 4: 0 }, moves = {}, ids = {};
  SC.sets().forEach(s => { if (s.id !== 'motos') s.jobs.forEach(j => { ids[j.id] = 1; }); });
  let last = 0, lastPar = 0, deep = 0, herrings = 0, decoys = 0, comebacks = 0;
  set.jobs.forEach((j, k) => {
    const tag = j.id, R = raw.jobs[k], rig = j.rig;
    ok(!ids[j.id] && (/^mc-[a-z]{2,20}$/.test(j.id) || j.id === 'bk-clutch'), tag + ': id is unique across sets and in the set\'s style');
    ok(j.grade >= 1 && j.grade <= 4 && Number.isInteger(j.grade), tag + ': grade 1 to 4 (' + j.grade + ')');
    if (j.grade > last) lastPar = 0;
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = (moves[j.move] || 0) + 1;
    ok(MOVES.indexOf(j.move) >= 0, tag + ': teaches a known move (' + j.move + ')');
    const bike = j.skin === 'bike';
    ok((j.skin === 'car' || bike) && rig.skin === j.skin && !SC.isTreeJob(j), tag + ': a flat job on the car or the bike skin');
    ok(!rig.senses && !rig.free, tag + ': no sense clues, so nothing is given away by a free look or smell');
    const t0 = Date.now(), v = S.validate(rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par (' + (v.errors || []).join(' ') + ')');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': within its grade, the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (k >= 2) ok(v.par >= 2, tag + ': past the first two jobs, par is at least 2');
    const C = v.C, cu = S.culprit(C), cn = rig.parts[cu.p].n, mode = S.MODES[cu.mode];
    ok(cu.p === R.rig.fault[0] && mode === R.rig.fault[1], tag + ': the fault survives the registry as authored');
    ok(S.newGame(C).H.length >= 2, tag + ': the opening evidence leaves more than one suspect');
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

    // The herring the rider names, the decoy swap, and the battery that comes back.
    const hp = rig.parts.findIndex(q => q.n === j.herring), hm = rig.modules.findIndex(m => m.name === j.herring);
    if (j.herring) {
      herrings++;
      ok((hp >= 0 || hm >= 0) && has(rig.story, j.herring), tag + ': the rider names a herring that is a real part or box (' + j.herring + ')');
      ok(hp !== cu.p && (hm < 0 || C.modOf[cu.p] !== hm), tag + ': the herring is not where the fault is');
    }
    if (j.decoy) {
      decoys++;
      const mi = rig.modules.findIndex(m => m.id === j.decoy), Gd = S.newGame(C), sw = S.doSwap(Gd, { k: 'swap', m: mi });
      ok(mi >= 0 && C.modOf[cu.p] !== mi && sw && !sw.ok && !Gd.solved, tag + ': swapping the decoy ' + j.decoy + ' is a wrong fix');
    }
    (rig.kills || []).forEach(kl => {
      comebacks++;
      const Gk = S.newGame(C);
      S.act(Gk, { k: 'fix', p: kl.p, mode: S.MODES.indexOf('weak') });
      ok(Gk.solved && Gk.verdict === 'comeback', tag + ': replacing ' + rig.parts[kl.p].n + ' seems to work, and the rider comes back');
    });

    // Nothing on the bench names the answer: not the part, not the engine's mode, not the skin's word for it.
    const bw = S.skinWords(j.skin).modes[mode][0].toLowerCase(), bwords = [bw, bw.replace(/-/g, '')];
    const bench = [j.scene, rig.story, rig.title, rig.manual.system].concat(rig.manual.notes, (j.questions || []).map(x => x.q + ' ' + x.a));
    bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !bwords.some(w => has(t, w)) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 40) + '"'));
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');

    // The story: true symptoms only, and every symptom it names is claimed.
    const rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
    ok(rig.story === R.rig.story && rig.story.length > 20 && rig.story.length <= S.LIMITS2.story, tag + ': story length ' + rig.story.length);
    let abnormal = false;
    (j.says || []).forEach(c => {
      const pt = rig.parts.find(q => q.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': the story names a reading it claims: ' + c[0]);
      ok(at[c[0]] !== undefined && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1] + ' at the start');
      if (pt && at[c[0]] !== S.coarse(C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)])) abnormal = true;
    });
    ok(abnormal, tag + ': the story states at least one symptom that is really off');
    rd.free.forEach(x => {
      const nm = rig.parts[x.p].n;
      if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, nm)) ok(j.says.some(c => c[0] === nm), tag + ': a symptom named in the story is listed: ' + nm);
    });

    // The scene and the work order.
    ok(typeof j.scene === 'string' && j.scene.length >= 120 && j.scene.length <= 700 && sentences(j.scene).length >= 3, tag + ': a scene of three or more sentences, 120 to 700 characters');
    ok(Array.isArray(j.questions) && j.questions.length >= 2 && S.questionsOf(rig) === j.questions.length, tag + ': two or more questions for the rider, and the rig allows exactly those');

    // The manual: theory in three to six sentences, a line per part keyed to its name, the culprit's line plain.
    const man = rig.manual, ns = sentences(man.system).length;
    ok(JSON.stringify(man) === JSON.stringify(R.rig.manual), tag + ': the manual is kept as authored');
    ok(ns >= 3 && ns <= 6, tag + ': theory of operation in three to six sentences (' + ns + ')');
    ok(JSON.stringify(Object.keys(man.modules || {}).sort()) === JSON.stringify(rig.modules.map(m => m.id).sort()), tag + ': a manual line for each module');
    Object.keys(man.modules || {}).forEach(id => { const m = rig.modules.find(q => q.id === id); ok(m && man.modules[id].indexOf(m.name + ':') === 0, tag + ': module line starts with its name: ' + id); });
    ok(Object.keys(man.parts).length === rig.parts.length, tag + ': every part has a datasheet line');
    Object.keys(man.parts).forEach(key => ok(rig.parts[key] && man.parts[key].indexOf(rig.parts[key].n + ': ') === 0, tag + ': parts line ' + key + ' starts with its part name'));
    ok(!FAULT_WORDS.test(man.parts[cu.p] || ''), tag + ': the culprit has a plain datasheet line');
    ok(man.notes.some(t => /^Tip: /.test(t)), tag + ': a tip says what the job teaches');
    [man.system].concat(Object.values(man.parts), Object.values(man.modules || {}), man.notes).forEach(t => sentences(t).forEach(s => {
      if (has(s, cn)) ok(!FAULT_WORDS.test(s) && !has(s, mode), tag + ': the manual never pairs ' + cn + ' with a fault word: "' + s + '"');
    }));

    // Labels and text style.
    ok(rig.title === R.rig.title && rig.title.length <= S.LIMITS2.title, tag + ': title fits, unclipped');
    const names = {};
    R.rig.parts.forEach((q, i) => {
      ok(rig.parts[i].n === q.n && q.n.length <= S.LIMITS2.label && q.n.split(/\s+/).length <= 2 && !names[q.n.toLowerCase()], tag + ': a short, unique label: ' + q.n);
      names[q.n.toLowerCase()] = 1;
    });
    R.rig.modules.forEach(m => ok(m.name.length <= S.LIMITS2.mname && m.id.length <= S.LIMITS2.mid && m.line.length <= S.LIMITS2.mline, tag + ': module fits: ' + m.id));
    const texts = [rig.title, rig.story, j.scene].concat(Object.values(man.parts), Object.values(man.modules || {}), man.system, man.notes,
      rig.modules.map(m => m.name + ' ' + m.line), rig.parts.map(q => q.n), (j.questions || []).map(x => x.q + ' ' + x.a));
    texts.forEach(t => {
      ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': plain ASCII, US spelling, no shouting: ' + t.slice(0, 40));
      if (bike) ok(!ELECTRIC.test(t), tag + ': no electric word on the bike skin: ' + t.slice(0, 40));
    });

    // The how-it-works card, shown only after the solve, so it may name the cause.
    const how = j.how || {};
    ok(typeof how.h === 'string' && how.h.length >= 8 && how.h.length <= 60, tag + ': the card has a short heading (' + (how.h || '').length + ')');
    ok(typeof how.b === 'string' && how.b.length >= 60 && how.b.length <= 900, tag + ': the card body is 60 to 900 characters (' + (how.b || '').length + ')');
    const paras = String(how.b || '').split('\n\n');
    ok(paras.length >= 2 && paras.length <= 3 && paras.every(x => x.trim().length > 20 && x === x.trim()), tag + ': the card has two or three paragraphs');
    [how.h, how.b].forEach(t => {
      t = String(t || '');
      ok(/^[ -~\n]*$/.test(t) && !/[<>]/.test(t) && !BRITISH.test(t) && (!bike || !ELECTRIC.test(t)), tag + ': the card is plain ASCII text in its skin\'s words, no HTML');
      ok(t.indexOf('!') < 0 && t.indexOf(EM_DASH) < 0 && t.indexOf(EN_DASH) < 0 && !/\bsimply\b/i.test(t) && !/ {2}/.test(t), tag + ': the card keeps the text rules');
    });
  });
  ok(count[1] === 1 && count[2] === 3 && count[3] === 2 && count[4] === 2, 'one Trainee, three Apprentice, two Practitioner and two Senior jobs (' + JSON.stringify(count) + ')');
  ok(deep * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + deep + ')');
  ok(herrings === set.jobs.length && decoys >= 1 && comebacks >= 1, 'a herring in every job, a decoy swap and a comeback (' + herrings + ', ' + decoys + ', ' + comebacks + ')');
  ok(Object.keys(moves).length >= 6 && Object.keys(moves).every(m => moves[m] <= 2), 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
}
// The built page carries the set, when it has been built.
const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) ok(fs.readFileSync(bundle, 'utf8').indexOf("id: 'motos'") >= 0, 'dist/bundle.js includes the motos set');
console.log((fails ? fails + ' of ' : 'all ') + checks + ' motorcycle checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
