/* The second sets of the thin shops (2026-12-08): hand-written inspections modeled on Before you buy
   (src/sigpacks/4-inspect.js), one set per shop that had only one: Hangar annual (Aviation), Trade-in checks (Phones and
   electronics), Used bike checks (Motorcycles), Safety checks (Bicycles) and Move-in checks (Field calls). For each set:
   it is listed by its shop in SHELL_SHOPS beside the shop's first set, ids are stable and pars pinned, every job is an
   inspection with a fair time limit a little over what a full check needs, the set holds healthy and faulty jobs,
   grades climb and pars are ordered within a grade, validate is quick, a greedy player proves a fault within par + 3 and
   clears a healthy job, the par line plus the fix (or the signoff) earns three stars, nothing on the bench names the
   answer, the story's claims are true, the manual keeps the house rules, the text is plain, a non-electrical skin uses
   no electric word, the moves are spread, and every job has a how-it-works card. */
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
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 60) console.log('  FAIL: ' + msg); } }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }
function stateOf(c) { return c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady')); }
const EM_DASH = String.fromCharCode(0x2014), EN_DASH = String.fromCharCode(0x2013);
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|corrosion|chafed|seized|slack|stretched|bent|snapped|frayed|rusted|rusty|overcharging)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|tyres|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|petrol|mudguard|mobile)\b/i;
const ELECTRIC = /\b(voltage|volts?|ripple|clock|edges|scope|wire|wires|wiring|circuit|current|electric|electrical|battery|spark|ignition|fuse)\b/i;
const MOVES = ['free', 'walk', 'split', 'compare', 'shape', 'ports', 'hidden', 'neighbor', 'flip', 'upstream', 'twoneeds', 'every', 'guess', 'inputs'];
const ELECTRICAL = S.ELECTRICAL_SKINS;

// Each set: its shop, the id prefix, and the stable ids with their pinned pars, in set order.
const SETS = {
  annual: { shop: 'aviation', first: 'flight', prefix: 'an-', pars: { 'an-club': 7, 'an-flaps': 7, 'an-pump': 7, 'an-twin': 8, 'an-cabin': 5, 'an-gear': 7 } },
  tradein: { shop: 'electronics', first: 'phone', prefix: 'ti-', pars: { 'ti-clean': 5, 'ti-torch': 5, 'ti-stereo': 4, 'ti-cam': 6, 'ti-charge': 8, 'ti-face': 6 } },
  motobuy: { shop: 'motorcycles', first: 'motos', prefix: 'um-', pars: { 'um-clean': 5, 'um-pedal': 5, 'um-tail': 3, 'um-lead': 5, 'um-turn': 7, 'um-charge': 5 } },
  bikecheck: { shop: 'bikes', first: 'bikes', prefix: 'bc-', pars: { 'bc-clean': 7, 'bc-rear': 7, 'bc-drag': 6, 'bc-front': 7, 'bc-grind': 7, 'bc-hub': 9 } },
  movein: { shop: 'field', first: 'field', prefix: 'mi-', pars: { 'mi-house': 6, 'mi-fan': 6, 'mi-taps': 4, 'mi-spigot': 4, 'mi-hvac': 5, 'mi-garage': 7 } }
};

const shell = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'shell.js'), 'utf8');
const others = {};
SC.sets().forEach(s => { if (!SETS[s.id]) s.jobs.forEach(j => { others[j.id] = 1; }); });

Object.keys(SETS).forEach(id => {
  const want = SETS[id], set = SC.sets().find(s => s.id === id), raw = RAW[id];
  ok(!!set, id + ': the set is registered');
  if (!set) return;
  const line = shell.split('\n').find(l => l.indexOf("id: '" + want.shop + "'") >= 0) || '';
  ok(line.indexOf("'" + id + "'") >= 0 && line.indexOf("'" + want.first + "'") >= 0, id + ': listed by the ' + want.shop + ' shop beside ' + want.first);
  ok(typeof raw.blurb === 'string' && raw.blurb.length > 20 && typeof set.area === 'string', id + ': a blurb and an area');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(Object.keys(want.pars)), id + ': job ids are the stable list ' + Object.keys(want.pars).join(', '));
  ok(set.jobs.length >= 6 && set.jobs.length <= 8, id + ': six to eight jobs');
  const moves = {};
  let last = 0, lastPar = 0, deep = 0, healthy = 0, faulty = 0;
  set.jobs.forEach((j, k) => {
    const tag = id + '/' + j.id, R = raw.jobs[k], rig = j.rig, elec = !!ELECTRICAL[j.skin];
    ok(!others[j.id] && j.id.indexOf(want.prefix) === 0 && /^[a-z]+-[a-z]{2,20}$/.test(j.id), tag + ': id is unique across sets and in the set\'s style');
    ok(Number.isInteger(j.grade) && j.grade >= 1 && j.grade <= 4, tag + ': grade 1 to 4 (' + j.grade + ')');
    if (j.grade > last) lastPar = 0;
    ok(j.grade >= last, tag + ': grades climb through the set');
    last = j.grade; moves[j.move] = (moves[j.move] || 0) + 1;
    ok(MOVES.indexOf(j.move) >= 0, tag + ': teaches a known move (' + j.move + ')');
    ok(rig.skin === j.skin && rig.inspect === 1 && !SC.isTreeJob(j), tag + ': a flat inspection in its skin');
    const t0 = Date.now(), v = S.validate(rig, 400000), ms = Date.now() - t0;
    ok(v.ok && v.exact, tag + ': validates with an exact par (' + (v.errors || []).join(' ') + ')');
    if (!v.ok) return;
    ok(ms < 1500, tag + ': validates in ' + ms + ' ms');
    ok(v.par === want.pars[j.id], tag + ': par is still ' + want.pars[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': within its grade, the set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    if (v.par >= 4) deep++;
    if (k >= 2) ok(v.par >= 2, tag + ': past the first two jobs, par is at least 2');
    ok(rig.limit && rig.limit.min >= v.needMin && rig.limit.min <= Math.ceil(v.needMin * 1.5), tag + ': a fair limit a little over a full check (' + (rig.limit && rig.limit.min) + ' for ' + v.needMin + ' min)');
    const C = v.C, cu = S.culprit(C);
    if (cu) faulty++; else healthy++;
    ok(cu ? (cu.p === R.rig.fault[0] && S.MODES[cu.mode] === R.rig.fault[1]) : R.rig.fault === null, tag + ': the fault survives the registry as authored');
    ok(S.newGame(C).H.length >= 2, tag + ': the opening evidence leaves more than one suspect');
    const end = cu ? { k: 'fix', p: cu.p, mode: cu.mode } : { k: 'signoff' }, good = cu ? 'proven' : 'cleared';
    const G = S.newGame(C);
    let n = 0;
    while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
    for (let m = 0; cu && m < C.nM && !S.canFix(G, cu.p); m++) if (S.canOpen(G, m)) S.act(G, { k: 'open', m });
    S.act(G, end);
    ok(G.solved && G.verdict === good && G.tests <= v.par + 3, tag + ': a greedy player ends ' + good + ' within par + 3 (' + G.verdict + ' ' + G.tests + ', par ' + v.par + ')');
    const P = S.replay(C, v.line.concat([end]));
    ok(P.solved && P.verdict === good && P.tests <= v.par && S.stars(P, v.par) === 3, tag + ': the par line and the ' + end.k + ' end ' + good + ' at par, three stars');
    const back = S.decode2(S.encode2(rig)), vb = back && S.validate(back, 400000);
    ok(vb && vb.ok && vb.par === v.par, tag + ': survives a share code with the same par');

    // Nothing on the bench names the answer: not the part, not the engine's mode, not the skin's word for it.
    const bench = [j.scene, rig.story, rig.title, rig.manual.system].concat(rig.manual.notes, (j.questions || []).map(x => x.q + ' ' + x.a));
    if (cu) {
      const cn = rig.parts[cu.p].n, mode = S.MODES[cu.mode], bw = S.skinWords(j.skin).modes[mode][0].toLowerCase();
      const bwords = [bw, bw.replace(/-/g, '')];
      bench.forEach(t => ok(!has(t, cn) && !has(t, mode) && !bwords.some(w => has(t, w)) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': no answer in "' + String(t).slice(0, 50) + '"'));
      ok(!FAULT_WORDS.test(rig.manual.parts[cu.p] || ''), tag + ': the culprit has a plain datasheet line');
      [rig.manual.system].concat(Object.values(rig.manual.parts), Object.values(rig.manual.modules || {}), rig.manual.notes).forEach(t => sentences(t).forEach(s => {
        if (has(s, cn)) ok(!FAULT_WORDS.test(s) && !has(s, mode), tag + ': the manual never pairs ' + cn + ' with a fault word: "' + s + '"');
      }));
    }
    ok(!/\bshould\b/i.test(bench.join(' ')), tag + ': nothing on the bench says what a reading should be');

    // The story: its claims are true at the start, and any symptom it names is claimed.
    const rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
    ok(rig.story === R.rig.story && rig.story.length > 20 && rig.story.length <= S.LIMITS2.story, tag + ': story length ' + rig.story.length);
    ok(Array.isArray(j.says) && j.says.length >= 1, tag + ': lists what the story claims');
    (j.says || []).forEach(c => {
      const pt = rig.parts.find(q => q.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': the story names a reading it claims: ' + c[0]);
      ok(at[c[0]] !== undefined && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1] + ' at the start');
    });
    rd.free.forEach(x => {
      const nm = rig.parts[x.p].n;
      if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, nm)) ok(j.says.some(c => c[0] === nm), tag + ': a symptom named in the story is listed: ' + nm);
    });

    // The scene.
    ok(typeof j.scene === 'string' && j.scene.length >= 120 && j.scene.length <= 700 && sentences(j.scene).length >= 3, tag + ': a scene of three or more sentences, 120 to 700 characters (' + (j.scene || '').length + ')');

    // The manual: theory in three to six sentences, a line per part keyed to its name.
    const man = rig.manual, ns = sentences(man.system).length;
    ok(JSON.stringify(man) === JSON.stringify(R.rig.manual), tag + ': the manual is kept as authored');
    ok(ns >= 3 && ns <= 6, tag + ': theory of operation in three to six sentences (' + ns + ')');
    ok(JSON.stringify(Object.keys(man.modules || {}).sort()) === JSON.stringify(rig.modules.map(m => m.id).sort()), tag + ': a manual line for each module');
    Object.keys(man.modules || {}).forEach(mid => { const m = rig.modules.find(q => q.id === mid); ok(m && man.modules[mid].indexOf(m.name + ':') === 0, tag + ': module line starts with its name: ' + mid); });
    ok(Object.keys(man.parts).length === rig.parts.length, tag + ': every part has a datasheet line');
    Object.keys(man.parts).forEach(key => ok(rig.parts[key] && man.parts[key].indexOf(rig.parts[key].n + ': ') === 0, tag + ': parts line ' + key + ' starts with its part name'));
    ok(man.notes.some(t => /^Tip: /.test(t)), tag + ': a tip says what the job teaches');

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
      if (!elec) ok(!ELECTRIC.test(t), tag + ': no electric word on the ' + j.skin + ' skin: ' + t.slice(0, 40));
    });

    // The how-it-works card, shown only after the solve, so it may name the cause.
    const how = j.how || {};
    ok(typeof how.h === 'string' && how.h.length >= 8 && how.h.length <= 60, tag + ': the card has a short heading (' + (how.h || '').length + ')');
    ok(typeof how.b === 'string' && how.b.length >= 60 && how.b.length <= 900, tag + ': the card body is 60 to 900 characters (' + (how.b || '').length + ')');
    const paras = String(how.b || '').split('\n\n');
    ok(paras.length >= 2 && paras.length <= 3 && paras.every(x => x.trim().length > 20 && x === x.trim()), tag + ': the card has two or three paragraphs');
    [how.h, how.b].forEach(t => {
      t = String(t || '');
      ok(/^[ -~\n]*$/.test(t) && !/[<>]/.test(t) && !BRITISH.test(t) && (elec || !ELECTRIC.test(t)), tag + ': the card is plain ASCII text in its skin\'s words, no HTML');
      ok(t.indexOf('!') < 0 && t.indexOf(EM_DASH) < 0 && t.indexOf(EN_DASH) < 0 && !/\bsimply\b/i.test(t) && !/ {2}/.test(t), tag + ': the card keeps the text rules');
    });
  });
  ok(healthy >= 1 && faulty >= healthy, id + ': some jobs are healthy, most are not (' + healthy + ' healthy, ' + faulty + ' faulty)');
  ok(deep * 3 >= set.jobs.length, id + ': about a third of the set at par 4 or more (' + deep + ')');
  ok(Object.keys(moves).length >= 4 && Object.keys(moves).every(m => moves[m] <= 3), id + ': the set spreads its moves (' + JSON.stringify(moves) + ')');
});

// The built page carries the sets, when it has been built.
const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) { const b = fs.readFileSync(bundle, 'utf8'); Object.keys(SETS).forEach(id => ok(b.indexOf("id: '" + id + "'") >= 0, 'dist/bundle.js includes the ' + id + ' set')); }
console.log((fails ? fails + ' of ' : 'all ') + checks + ' inspection set checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
