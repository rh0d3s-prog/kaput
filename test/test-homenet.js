/* Home networks and computers (src/sigpacks/a-computers.js), the Computers shop at grades 1 to 4 (docs/plan-shops.md,
   Wave B rank 8; design sheet docs/shops/computers.md): the set names its shop and area, the job ids are the stable
   list with pinned pars, every job has a planned grade and the grades climb with the set (one grade 1, four each of
   grades 2 and 3, three of grade 4), the set is ordered by par, after the first two jobs par is at least 2 and about a
   third of the set is at par 4 or more, a greedy player proves each job within par + 3, the par line and the fix prove
   it at par with three stars, validate is quick enough for the browser, the customer names a herring that is not the
   culprit, a decoy swap is a wrong fix, the comeback kills only what it should, no bench text names the answer, the
   story's claims are true, the manual keeps its rules, the set spreads its moves, the network skin keeps its words,
   and every job has a how-it-works card for the Field manual. */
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
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|demister|bonnet|windscreen)\b/i;
// The network skin is not electrical: no electric word anywhere on the bench (smoke-signal checks the screens too).
const ELECTRIC = /\b(voltage|volts?|ripple|clock|edges|scope|amps?)\b/i;

const IDS = ['hn-printer', 'hn-dns', 'hn-mesh', 'hn-poe', 'hn-splitter', 'hn-speed', 'hn-vpn', 'hn-gigabit', 'hn-stream', 'hn-loop', 'hn-multicast', 'hn-modem'];
const PARS = { 'hn-printer': 1, 'hn-dns': 2, 'hn-mesh': 2, 'hn-poe': 3, 'hn-splitter': 3, 'hn-speed': 3, 'hn-vpn': 3, 'hn-gigabit': 4, 'hn-stream': 4,
  'hn-loop': 4, 'hn-multicast': 4, 'hn-modem': 7 };
const set = SC.sets().find(s => s.id === 'homenet'), raw = RAW.homenet;
ok(!!set, 'the homenet set is registered');
if (set) {
  ok(set.title === 'Home networks and computers' && set.area === 'Machines and tech', 'Home networks and computers sits in Machines and tech');
  ok(set.shop === 'computers', 'the set names the Computers shop');
  ok(raw.blurb && raw.blurb.length > 10 && /^[ -~]*$/.test(raw.blurb), 'the set has a plain blurb');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(IDS), 'job ids are the stable list ' + IDS.join(', '));
  const others = {};
  SC.sets().forEach(s => { if (s.id !== 'homenet') s.jobs.forEach(j => { others[j.id] = 1; }); });
  const count = { 1: 0, 2: 0, 3: 0, 4: 0 }, moves = {};
  let last = 0, lastPar = 0, par4 = 0, herrings = 0;
  set.jobs.forEach((j, k) => {
    const tag = j.id, rig = j.rig, R = raw.jobs[k];
    ok(/^hn-[a-z0-9-]{1,20}$/.test(j.id) && !others[j.id], tag + ': id is short, plain and unique across sets');
    ok(j.grade >= 1 && j.grade <= 4 && Number.isInteger(j.grade), tag + ': grade 1 to 4 (' + j.grade + ')');
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; count[j.grade] = (count[j.grade] || 0) + 1; moves[j.move] = 1;
    ok(j.skin === 'network' && rig.skin === 'network' && !SC.isTreeJob(j), tag + ': a flat job on the network skin');
    const t0 = Date.now(), v = S.validate(rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par (' + v.errors.join(' ') + ')');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) par4++;
    if (k >= 2) ok(v.par >= 2, tag + ': past the first two jobs, par is at least 2');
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
    ok(JSON.stringify(rig.manual) === JSON.stringify(R.rig.manual), tag + ': the manual is kept as authored');

    // The story: true claims, at least one real symptom, every named symptom listed.
    const rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
    ok(rig.story === R.rig.story && rig.story.length > 20 && rig.story.length <= S.LIMITS2.story, tag + ': story length ' + rig.story.length);
    let off = false;
    (j.says || []).forEach(c => {
      const pt = rig.parts.find(q => q.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': claim is about a load or monitor the story mentions: ' + c[0]);
      ok(pt && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1]);
      if (pt && at[c[0]] !== S.coarse(C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)])) off = true;
    });
    ok(off, tag + ': the story states a symptom that is really off');
    rd.free.forEach(x => {
      const nm = rig.parts[x.p].n;
      if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, nm)) ok(j.says.some(c => c[0] === nm), tag + ': a symptom the story names is listed: ' + nm);
    });

    // The herring the customer names, the decoy swap, and the comeback.
    const hp = rig.parts.findIndex(q => q.n === j.herring), hm = rig.modules.findIndex(m => m.name === j.herring);
    ok((hp >= 0 || hm >= 0) && has(rig.story, j.herring), tag + ': the customer names a herring (' + j.herring + ')');
    ok(hp !== cu.p && (hm < 0 || C.modOf[cu.p] !== hm), tag + ': the herring is not where the fault is');
    if (j.herring) herrings++;
    if (j.decoy) {
      const mi = rig.modules.findIndex(m => m.id === j.decoy), Gd = S.newGame(C), sw = S.doSwap(Gd, { k: 'swap', m: mi });
      ok(mi >= 0 && C.modOf[cu.p] !== mi && sw && !sw.ok && !Gd.solved, tag + ': swapping the decoy ' + j.decoy + ' is a wrong fix');
    }
    if (rig.kills) {
      rig.kills.forEach(kl => {
        const Gk = S.newGame(C), hit = rig.parts[kl.p];
        S.act(Gk, { k: 'fix', p: kl.p, mode: S.modesFor(hit.t, rig)[0] });
        ok(Gk.solved && Gk.verdict === 'comeback', tag + ': replacing ' + hit.n + ' seems to work and the customer comes back');
      });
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
    texts.forEach(t => sentences(t).forEach(s => { if (has(s, cn)) ok(!FAULT_WORDS.test(s), tag + ': manual never pairs ' + cn + ' with a fault word: "' + s + '"'); }));
    [rig.title, rig.story, j.scene].concat(texts, rig.modules.map(m => m.name + ' ' + m.line), (j.questions || []).map(x => x.q + ' ' + x.a), rig.parts.map(q => q.n)).forEach(t => {
      ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': plain ASCII, US spelling, no shouting: ' + t.slice(0, 40));
      ok(!ELECTRIC.test(t), tag + ': no electric word on a network job: ' + t.slice(0, 40));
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
      ok(!ELECTRIC.test(t), tag + ': the card uses no electric word');
    });
  });
  ok(set.jobs.length === 12, 'twelve jobs (' + set.jobs.length + ')');
  ok(count[1] === 1 && count[2] === 4 && count[3] === 4 && count[4] === 3, 'one grade 1, four each of grades 2 and 3, three of grade 4 (' + JSON.stringify(count) + ')');
  ok(par4 * 3 >= set.jobs.length, 'about a third of the set at par 4 or more (' + par4 + ')');
  ok(herrings * 2 >= set.jobs.length, 'a herring in half the set or more (' + herrings + ')');
  ok(Object.keys(moves).length >= 10, 'the set spreads its moves (' + Object.keys(moves).join(', ') + ')');
}

const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) ok(fs.readFileSync(bundle, 'utf8').indexOf("id: 'homenet'") >= 0, 'dist/bundle.js includes the homenet set');

console.log((fails ? fails + ' of ' : 'all ') + checks + ' home network checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
