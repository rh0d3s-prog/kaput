/* Appliance repair (src/sigpacks/a-appliance.js), a Wave B shop at grades 1 to 4 (docs/plan-shops.md; sheet
   docs/shops/appliance.md): pinned pars, every job has a planned grade and the grades climb with the set (one Trainee,
   four each of Apprentice and Practitioner, three Senior), each grade is ordered by par, a greedy player proves each
   job within par + 3, the par line and the fix prove it at par, validate is quick enough for the browser, the customer
   names a herring that is not the culprit, a decoy swap is a wrong fix, the comebacks come back, no bench text names
   the answer, the story's claims are true, the manual keeps its rules, the set spreads its moves, and every job has a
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
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|corrosion|chafed)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst)\b/i;

const IDS = ['ap-micro', 'ap-disposal', 'ap-washer', 'ap-dryer', 'ap-oven', 'ap-garage', 'ap-defrost', 'ap-front', 'ap-nuke', 'ap-dish', 'ap-high', 'ap-lock'];
// Par is part of each job's identity: a change to the engine or a rig that moves it should be noticed.
const PARS = { 'ap-micro': 1, 'ap-disposal': 3, 'ap-washer': 3, 'ap-dryer': 3, 'ap-oven': 3, 'ap-garage': 3, 'ap-defrost': 3, 'ap-front': 4, 'ap-nuke': 6,
  'ap-dish': 4, 'ap-high': 5, 'ap-lock': 6 };

const set = SC.sets().find(s => s.id === 'appliance'), raw = RAW.appliance;
ok(!!set, 'the appliance set is registered');
if (set) {
  ok(set.title === 'Appliance repair' && set.area === 'Around the house' && set.shop === 'appliance', 'Appliance repair sits in Around the house and names its shop');
  ok(raw.blurb && raw.blurb.length > 10 && /unplug/i.test(raw.blurb), 'the blurb says to unplug before opening anything');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(IDS), 'job ids are the stable list ' + IDS.join(', '));
  const count = { 1: 0, 2: 0, 3: 0, 4: 0 }, moves = {};
  let last = 0, lastPar = 0, deep = 0, herrings = 0, comebacks = 0;
  set.jobs.forEach((j, k) => {
    const tag = j.id, rig = j.rig, R = raw.jobs[k];
    ok(/^ap-[a-z0-9-]{1,20}$/.test(j.id), tag + ': id is short and plain');
    ok([1, 2, 3, 4].indexOf(j.grade) >= 0, tag + ': grade 1 to 4 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    if (j.grade !== last) lastPar = 0;
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = 1;
    ok(j.skin === 'electric' && rig.skin === 'electric' && !SC.isTreeJob(j), tag + ': a flat job on the electric skin');
    const t0 = Date.now(), v = S.validate(rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par (' + v.errors.join(' ') + ')');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': each grade is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (k >= 2) ok(v.par >= 2, tag + ': after the first two jobs, par is at least 2');
    const C = v.C, cu = S.culprit(C), cp = rig.parts[cu.p], cn = cp.n, mode = S.MODES[cu.mode];
    ok(cu.p === R.rig.fault[0] && mode === R.rig.fault[1], tag + ': the fault survives the registry as authored');
    ok(S.newGame(C).H.length >= 2, tag + ': the opening evidence leaves more than one suspect');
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
    R.rig.modules.forEach((m, i) => {
      ok(rig.modules[i].name === m.name && m.name.length <= S.LIMITS2.mname && m.name.split(' ').length <= 3, tag + ': short module name kept: ' + m.name);
      ok(m.id.length <= S.LIMITS2.mid && m.line && m.line.length <= S.LIMITS2.mline && rig.modules[i].line === m.line, tag + ': module id and line fit: ' + m.id);
    });
    ok(JSON.stringify(rig.manual) === JSON.stringify(R.rig.manual), tag + ': the manual is kept as authored');

    // The story: true claims, at least one real symptom.
    const rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
    ok(rig.story === R.rig.story && rig.story.length > 20 && rig.story.length <= S.LIMITS2.story, tag + ': story length ' + rig.story.length);
    let off = false;
    (j.says || []).forEach(c => {
      const pt = rig.parts.find(q => q.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': claim is about a load or gauge the story mentions: ' + c[0]);
      ok(pt && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1]);
      if (pt && at[c[0]] !== S.coarse(C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)])) off = true;
    });
    ok(off, tag + ': the story states a symptom that is really off');
    rd.free.forEach(x => {
      const nm = rig.parts[x.p].n;
      if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, nm)) ok(j.says.some(c => c[0] === nm), tag + ': a symptom the story names is listed: ' + nm);
    });

    // The herring the customer names, and the decoy swap.
    if (j.herring) {
      const hp = rig.parts.findIndex(q => q.n === j.herring), hm = rig.modules.findIndex(m => m.name === j.herring);
      ok((hp >= 0 || hm >= 0) && has(rig.story, j.herring), tag + ': the customer names a herring (' + j.herring + ')');
      ok(hp !== cu.p && (hm < 0 || C.modOf[cu.p] !== hm), tag + ': the herring is not where the fault is');
      herrings++;
    }
    if (j.decoy) {
      const mi = rig.modules.findIndex(m => m.id === j.decoy), Gd = S.newGame(C), sw = S.doSwap(Gd, { k: 'swap', m: mi });
      const back2 = sw && sw.comeback;
      ok(mi >= 0 && C.modOf[cu.p] !== mi && sw && (back2 ? Gd.verdict === 'comeback' : !sw.ok && !Gd.solved), tag + ': swapping the decoy ' + j.decoy + ' does not fix it');
    }
    // A comeback: replacing what the root fault killed closes the job as a comeback, never as a repair.
    if (R.rig.kills) {
      const kl = R.rig.kills[0], Gk = S.newGame(C);
      if (kl.p !== undefined) {
        for (let m = 0; m < C.nM && !S.canFix(Gk, kl.p); m++) if (S.canOpen(Gk, m)) S.act(Gk, { k: 'open', m });
        S.act(Gk, { k: 'fix', p: kl.p, mode: S.modesFor(rig.parts[kl.p].t, rig)[0] });
      } else S.act(Gk, { k: 'swap', m: kl.m });
      ok(Gk.solved && Gk.verdict === 'comeback' && S.stars(Gk, v.par) === 1, tag + ': replacing the victim is a comeback (' + Gk.verdict + ')');
      ok(j.grade >= 4, tag + ': a comeback is a Senior job');
      comebacks++;
    }

    // Nothing on the bench names the answer: scene, story, title, questions, manual notes and the theory of operation.
    ok(typeof j.scene === 'string' && j.scene.length >= 120 && j.scene.length <= 700 && sentences(j.scene).length >= 3, tag + ': a scene of three sentences or more (' + (j.scene || '').length + ')');
    const bench = [j.scene, rig.story, rig.title, rig.manual.system].concat(rig.manual.notes, (j.questions || []).map(x => x.q + ' ' + x.a));
    bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 40) + '"'));
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');
    ok(j.questions && j.questions.length >= 2 && S.questionsOf(rig) === j.questions.length, tag + ': the customer can be asked two questions or more');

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
    texts.forEach(t => sentences(t).forEach(s => { if (has(s, cn)) ok(!FAULT_WORDS.test(s) && !has(s, mode), tag + ': manual never pairs ' + cn + ' with a fault word: "' + s + '"'); }));
    [rig.title, rig.story, j.scene].concat(texts, rig.modules.map(m => m.name + ' ' + m.line), (j.questions || []).map(x => x.q + ' ' + x.a)).forEach(t => {
      ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': plain ASCII, US spelling, no shouting: ' + t.slice(0, 40));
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
      ok(t.indexOf('!') < 0 && t.indexOf(EM_DASH) < 0 && t.indexOf(EN_DASH) < 0 && !/\bsimply\b/i.test(t) && !/ {2}/.test(t), tag + ': the card keeps the text rules');
    });
  });
  ok(count[1] === 1 && count[2] === 4 && count[3] === 4 && count[4] === 3, 'one grade 1, four each of grades 2 and 3, three of grade 4 (' + JSON.stringify(count) + ')');
  ok(deep * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + deep + ')');
  ok(herrings * 2 >= set.jobs.length, 'a herring in half the jobs or more (' + herrings + ')');
  ok(comebacks >= 1, 'at least one comeback (' + comebacks + ')');
  ok(Object.keys(moves).length >= 10, 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
}

const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) ok(fs.readFileSync(bundle, 'utf8').indexOf("id: 'appliance'") >= 0, 'dist/bundle.js includes the appliance set');

console.log((fails ? fails + ' of ' : 'all ') + checks + ' appliance checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
