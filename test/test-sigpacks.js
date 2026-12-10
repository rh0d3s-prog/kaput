/* The authored signal jobs (src/sigpacks/): every job validates with an exact par, ids are unique and stable, sets are
   ordered by par, each basics job really needs what it teaches, stories state only true symptoms and never the answer,
   manuals never name the fault, labels are short, and the field set has its shorts, decoy swaps and red herrings.
   Prints a table of all jobs. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');

// Keep a copy of every set as authored, before the registry sanitizes it.
const RAW = {};
const addSet = SC.addSet;
SC.addSet = function (set) { RAW[set.id] = JSON.parse(JSON.stringify(set)); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }

const STABLE = {
  // Bench basics is folded into the Academy: test/test-academy.js pins those lessons.
  field: ['f-furnace', 'f-sensors', 'f-cache', 'f-water', 'f-payroll', 'f-boat', 'f-backup', 'f-alternator'],
  home: ['h-sockets', 'h-fridge', 'h-rads', 'h-heater', 'h-dryer', 'h-surge', 'h-wifi', 'h-garage'],
  plumbing: ['pl-aerator', 'pl-fill', 'pl-hot', 'pl-booster', 'pl-washer', 'pl-sewer', 'pl-vent', 'pl-filter', 'pl-zone', 'pl-well', 'pl-frozen', 'pl-tp'],
  electrical: ['el-bath', 'el-lamp', 'el-fan', 'el-chime', 'el-range', 'el-ups', 'el-garage', 'el-service', 'el-yard', 'el-chain', 'el-dimmer', 'el-can', 'el-porch'],
  phone: ['ph-water', 'ph-hot', 'ph-screen', 'ph-battery', 'ph-flash', 'ph-charge', 'ph-signal', 'ph-rear'],
  kitchen: ['k-loaf', 'k-pizza', 'k-custard', 'k-cookies', 'k-hob', 'k-sauce', 'k-rice', 'k-dough'],
  money: ['m-refund', 'm-debit', 'm-tax', 'm-overtime', 'm-cushion', 'm-save', 'm-card', 'm-loan', 'm-rent'],
  forms: ['o-passport', 'o-queue', 'o-claim', 'o-stamp', 'o-permit', 'o-name', 'o-mail', 'o-expense']
};
const PAR = { field: [3, 7], home: [1, 6], plumbing: [1, 6], electrical: [1, 6], phone: [1, 6], kitchen: [1, 6], money: [1, 6], forms: [1, 6] };
const SKINS = ['electric', 'plumbing', 'network', 'process', 'phone', 'kitchen'];
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst)\b/i;

const sets = SC.sets();
ok(sets.length >= 2, 'both signal sets are registered');
const byId = {};
sets.forEach(s => { byId[s.id] = s; });
// Bench basics became Academy lessons 2, 5, 7 to 10: test/test-academy.js checks them, and what each one teaches.
ok(byId.academy && byId.academy.title === 'Academy' && !byId.basics, 'set academy: Academy (Bench basics is folded into it)');
ok(byId.field && byId.field.title === 'Field jobs', 'set field: Field jobs');

/* ---------- helpers ---------- */
function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }
function textOf(man) {
  const out = [];
  if (man.system) out.push(man.system);
  Object.keys(man.modules || {}).forEach(k => out.push(man.modules[k]));
  Object.keys(man.parts || {}).forEach(k => out.push(man.parts[k]));
  (man.notes || []).forEach(n => out.push(n));
  return out;
}
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function stateOf(c) { return c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady')); }
// Every part downstream of part q (q included).
function below(rig, q) {
  const out = new Set([q]);
  let grew = true;
  while (grew) { grew = false; rig.parts.forEach((p, i) => { if (!out.has(i) && p.i.some(s => out.has(s))) { out.add(i); grew = true; } }); }
  return out;
}
function above(rig, q) {
  const out = new Set(), todo = [q];
  while (todo.length) { const x = todo.pop(); rig.parts[x].i.forEach(s => { if (!out.has(s)) { out.add(s); todo.push(s); } }); }
  return out;
}
// The engine's line for the true fault, with its wasted steps dropped. The solver's line can carry a flip that is
// flipped straight back, or an open of a cover nothing inside is probed under (an engine quirk: the memo keeps the
// first action that worked at a larger budget). Everything else in the line is kept as the engine chose it.
function provenBy(C, line) {
  const G = S.replay(C, line), cu = S.culprit(C);
  return G.H.length === 1 && C.hyps[G.H[0]].p === cu.p && C.hyps[G.H[0]].m === cu.mode && S.canFix(G, cu.p);
}
function tidy(C, line) {
  let cur = line.slice();
  for (let i = cur.length - 1; i >= 0; i--) {
    if (cur[i].k !== 'flip' && cur[i].k !== 'open') continue;          // probes are kept as the engine chose them
    const t = cur.slice(0, i).concat(cur.slice(i + 1));
    if (provenBy(C, t) && cost(C, t) < cost(C, cur)) cur = t;
  }
  return cur;
}
function cost(C, line) { return S.replay(C, line).tests; }
function uses(line) { const u = { meter: 0, scope: 0, open: 0, flip: 0, swap: 0 }; line.forEach(a => { u[a.k]++; }); return u; }

/* ---------- the detectors themselves catch what they should ---------- */
ok(has('Check the Air filter first.', 'Air filter') && !has('Check the filter first.', 'Air filter') && has('the 5V ref is low', '5V ref'), 'name finder matches whole names only');
ok(FAULT_WORDS.test('Driver: often dead after a surge.') && FAULT_WORDS.test('A shorted cord.') && !FAULT_WORDS.test('Driver: brings any live input up to normal level.'), 'fault word scan');
ok(BRITISH.test('the colour of the neighbour') && !BRITISH.test('the color of the neighbor'), 'US spelling scan');
ok(stateOf(0) === 'dark' && stateOf(2) === 'dim' && stateOf(3) === 'flickering' && stateOf(4) === 'steady' && stateOf(5) === 'flickering', 'coarse readings map to dark, dim, flickering, steady');
ok(sentences('One. Two? Three.').length === 3, 'sentence counter');

// Par is part of each job's identity: a change to the engine or a rig that moves it should be noticed.
const PARS = {
  'f-furnace': 3, 'f-sensors': 3, 'f-cache': 3, 'f-water': 3, 'f-payroll': 4, 'f-boat': 4, 'f-backup': 5, 'f-alternator': 5,
  'h-sockets': 1, 'h-rads': 2, 'h-heater': 2, 'h-fridge': 2, 'h-dryer': 3, 'h-surge': 4, 'h-wifi': 4, 'h-garage': 4,
  'pl-aerator': 1, 'pl-fill': 2, 'pl-hot': 2, 'pl-booster': 2, 'pl-washer': 2, 'pl-sewer': 3, 'pl-vent': 3, 'pl-filter': 3,
  'pl-zone': 4, 'pl-well': 4, 'pl-frozen': 5, 'pl-tp': 6,
  'el-bath': 1, 'el-lamp': 2, 'el-fan': 3, 'el-chime': 3, 'el-range': 3, 'el-ups': 3, 'el-garage': 3, 'el-service': 3,
  'el-yard': 4, 'el-chain': 4, 'el-dimmer': 4, 'el-can': 4, 'el-porch': 6,
  'ph-water': 1, 'ph-screen': 3, 'ph-battery': 3, 'ph-flash': 3, 'ph-hot': 3, 'ph-charge': 4, 'ph-signal': 5, 'ph-rear': 6,
  'k-loaf': 2, 'k-pizza': 2, 'k-custard': 2, 'k-cookies': 2, 'k-hob': 3, 'k-sauce': 5, 'k-rice': 5, 'k-dough': 6,
  'm-refund': 2, 'm-debit': 3, 'm-tax': 3, 'm-overtime': 3, 'm-cushion': 3, 'm-save': 4, 'm-card': 4, 'm-loan': 4, 'm-rent': 5,
  'o-passport': 2, 'o-queue': 2, 'o-claim': 3, 'o-stamp': 3, 'o-permit': 4, 'o-name': 4, 'o-mail': 6, 'o-expense': 6 };
// Money at home and Offices and forms happen in a made-up town, and say so.
['money', 'forms'].forEach(id => {
  const s = byId[id];
  ok(s && s.area === 'Office and money' && s.jobs.length >= 4, id + ': four or more jobs, in Office and money');
  ok(s && /Riverton/.test(s.blurb) && /made-up rules/.test(s.blurb) && /rules vary/.test(s.blurb), id + ': the blurb says the rules are made up and real rules vary');
  (s ? s.jobs : []).forEach(j => ok(j.skin === 'process' && /Riverton/.test(j.scene), id + '/' + j.id + ': process skin, set in Riverton'));
});

/* ---------- every job ---------- */
const rows = [], allIds = {};
const field = { shortNeighbor: 0, decoys: 0, herrings: 0, scope: 0, meter: 0, flip: 0, skins: {} };
for (const set of sets) {
  const want = STABLE[set.id];
  if (!want) continue;
  const raw = RAW[set.id];
  ok(raw && raw.blurb && raw.blurb.length > 10, set.id + ': has a blurb');
  ok(JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(want), set.id + ': job ids are the stable list ' + want.join(', '));
  if (set.id === 'field') ok(set.jobs.length >= 6 && set.jobs.length <= 8, 'field has six to eight jobs');
  let lastPar = -1;
  set.jobs.forEach((j, k) => {
    const R = raw.jobs[k], rig = j.rig, tag = j.id;
    ok(!allIds[j.id], tag + ': id unique');
    allIds[j.id] = 1;
    ok(/^[a-z][a-z0-9-]{1,23}$/.test(j.id), tag + ': id is short and plain');
    ok(SKINS.indexOf(R.rig.skin) >= 0 && j.skin === R.rig.skin, tag + ': skin ' + R.rig.skin);

    // Validates, exact par, in range, ordered.
    const v = S.validate(rig, 400000);
    ok(v.ok, tag + ': validates (' + v.errors.join(' ') + ')');
    if (!v.ok) return;
    ok(v.exact, tag + ': par is exact');
    ok(v.par >= PAR[set.id][0] && v.par <= PAR[set.id][1], tag + ': par ' + v.par + ' within ' + PAR[set.id].join(' to '));
    ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
    ok(v.par >= lastPar, tag + ': set is ordered by par (' + lastPar + ' then ' + v.par + ')');
    lastPar = v.par;
    const C = v.C, cu = S.culprit(C), cp = rig.parts[cu.p], mode = S.MODES[cu.mode];
    ok(cu.p === R.rig.fault[0] && mode === R.rig.fault[1], tag + ': fault survives the registry as authored');

    // The authored rig survives sanitizing untouched (nothing clipped).
    ok(rig.title === R.rig.title && rig.story === R.rig.story, tag + ': title and story unclipped');
    rig.parts.forEach((p, i) => ok(p.n === R.rig.parts[i].n, tag + ': label unclipped: ' + R.rig.parts[i].n));
    rig.modules.forEach((m, i) => ok(m.name === R.rig.modules[i].name && m.id === R.rig.modules[i].id && m.line === R.rig.modules[i].line, tag + ': module unclipped: ' + m.id));
    ok(JSON.stringify(rig.manual) === JSON.stringify(R.rig.manual), tag + ': manual kept as authored');

    // Engine line, tidied, still proves the culprit at or under par, and gets three stars when followed by the fix.
    const line = tidy(C, v.line), lc = cost(C, line);
    ok(provenBy(C, v.line), tag + ': the engine line proves the culprit');
    ok(provenBy(C, line) && lc <= v.par, tag + ': tidy line proves it at cost ' + lc + ' <= par ' + v.par);
    const G = S.replay(C, line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
    ok(G.solved && G.verdict === 'proven' && S.stars(G, v.par) === 3, tag + ': following the line and fixing earns a proven three-star repair');
    const u = uses(line);

    // Labels and names.
    ok(rig.title.length <= S.LIMITS2.title, tag + ': title fits');
    R.rig.parts.forEach(p => ok(p.n.length <= S.LIMITS2.label && p.n.trim().split(/\s+/).length <= 2, tag + ': short label: ' + p.n));
    R.rig.modules.forEach(m => {
      ok(m.name.length <= S.LIMITS2.mname && m.name.trim().split(/\s+/).length <= 3, tag + ': short module name: ' + m.name);
      ok(m.id.length <= S.LIMITS2.mid && m.line && m.line.length <= S.LIMITS2.mline, tag + ': module id and line fit: ' + m.id);
    });
    const names = {};
    R.rig.parts.forEach(p => { ok(!names[p.n.toLowerCase()], tag + ': labels are unique: ' + p.n); names[p.n.toLowerCase()] = 1; });

    // The story: true symptoms only, never the culprit or its mode.
    const story = rig.story, rd = S.readings(S.newGame(C)), at = {};
    rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
    ok(story.length > 20 && story.length <= S.LIMITS2.story, tag + ': story length ' + story.length);
    ok(!has(story, cp.n), tag + ': story does not name the culprit ' + cp.n);
    ok(!has(story, mode) && !/\bshort/i.test(story), tag + ': story does not name the mode ' + mode);
    ok(Array.isArray(j.says) && j.says.length >= 1, tag + ': lists what the story claims');
    let abnormalClaim = false;
    (j.says || []).forEach(c => {
      const pt = rig.parts.find(p => p.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter'), tag + ': claim is about a load or gauge: ' + c[0]);
      ok(has(story, c[0]), tag + ': story mentions ' + c[0]);
      ok(at[c[0]] !== undefined && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1] + ' at the start (it is ' + (at[c[0]] === undefined ? '?' : stateOf(at[c[0]])) + ')');
      const hi = C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)];
      if (at[c[0]] !== S.coarse(hi)) abnormalClaim = true;
    });
    ok(abnormalClaim, tag + ': the story states at least one symptom that is really off');
    // Every load or gauge that is off at the start and is named in the story must be claimed the way it reads.
    rd.free.forEach(x => {
      const n = rig.parts[x.p].n, hi = C.healthy[C.cfg0 * C.n + x.p];
      if (x.coarse !== S.coarse(hi) && has(story, n)) ok(j.says.some(c => c[0] === n), tag + ': a symptom named in the story is listed: ' + n);
    });

    // The manual: theory, a line per module, parts lines that start with the part name, notes; never the fault.
    const man = rig.manual || {};
    const ns = sentences(man.system || '').length;
    ok(ns >= 3 && ns <= 6, tag + ': theory of operation in three to six sentences (' + ns + ')');
    ok(JSON.stringify(Object.keys(man.modules || {}).sort()) === JSON.stringify(rig.modules.map(m => m.id).sort()), tag + ': a manual line for each module');
    Object.keys(man.modules || {}).forEach(id => { const m = rig.modules.find(q => q.id === id); ok(m && man.modules[id].indexOf(m.name + ':') === 0, tag + ': module line starts with its name: ' + id); });
    Object.keys(man.parts || {}).forEach(k => {
      const i = Number(k), pt = rig.parts[i];
      ok(pt && man.parts[k].indexOf(pt.n) === 0 && /^[^:]{1,24}: /.test(man.parts[k]), tag + ': parts line ' + k + ' is keyed to a real part and starts with its name');
    });
    ok(man.parts && man.parts[cu.p], tag + ': the culprit has a datasheet line like any other part');
    ok(Array.isArray(man.notes) && man.notes.length >= 1, tag + ': has notes');
    ok(!FAULT_WORDS.test((man.parts || {})[cu.p] || ''), tag + ': the culprit datasheet line uses no fault words');
    textOf(man).forEach(t => sentences(t).forEach(s => {
      if (has(s, cp.n)) ok(!FAULT_WORDS.test(s) && !has(s, mode), tag + ': manual never pairs ' + cp.n + ' with a fault word: "' + s + '"');
    }));

    // Text style: plain ASCII, no exclamation marks, no double spaces, US spelling.
    const texts = [rig.title, story].concat(textOf(man), rig.modules.map(m => m.name + ' ' + m.line), rig.parts.map(p => p.n));
    texts.forEach(t => {
      ok(/^[ -~]*$/.test(t), tag + ': plain ASCII text: ' + t.slice(0, 40));
      ok(t.indexOf('!') < 0, tag + ': no exclamation marks: ' + t.slice(0, 40));
      ok(!/ {2}/.test(t), tag + ': no double spaces: ' + t.slice(0, 40));
      ok(!BRITISH.test(t), tag + ': US spelling: ' + t.slice(0, 40));
    });

    // Share codes carry the job intact.
    const back = S.decode2(S.encode2(rig)), vb = back && S.validate(back, 400000);
    ok(vb && vb.ok && vb.par === v.par, tag + ': survives a share code with the same par');

    // The short spill-over: the shorted part's feeder has another child; does a reading off it show the symptom?
    let neighbor = false;
    if (mode === 'short') {
      const feeder = cp.i[0], mine = below(rig, cu.p);
      const kids = rig.parts.map((p, i) => i).filter(i => i !== cu.p && rig.parts[i].i.indexOf(feeder) >= 0);
      kids.forEach(kd => below(rig, kd).forEach(q => {
        if (mine.has(q)) return;
        const pt = rig.parts[q], fr = rd.free.find(x => x.p === q);
        if (fr && fr.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + q])) neighbor = true;
        if (line.some(a => a.p === q || a.p === kd)) neighbor = neighbor || !!pt;
      }));
    }

    // What each old Bench basics job teaches is checked on its Academy lesson in test/test-academy.js.

    /* ---------- field requirements ---------- */
    if (set.id === 'field') {
      ok(rig.modules.length >= 1, tag + ': has modules');
      field.skins[R.rig.skin] = 1;
      if (u.scope) field.scope++;
      if (u.meter) field.meter++;
      if (u.flip) field.flip++;
      if (mode === 'short' && neighbor) field.shortNeighbor++;
      if (j.decoy) {
        const mi = rig.modules.findIndex(m => m.id === j.decoy);
        ok(mi >= 0 && C.modOf[cu.p] !== mi, tag + ': decoy module ' + j.decoy + ' does not hold the culprit');
        ok(rd.free.some(x => C.modOf[x.p] === mi && x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p])), tag + ': the symptom shows on the decoy module');
        const Gd = S.newGame(C), sw = S.doSwap(Gd, { k: 'swap', m: mi });
        ok(sw && !sw.ok && !Gd.solved, tag + ': swapping the decoy is a wrong fix');
        field.decoys++;
      }
      if (j.herring) {
        const hp = rig.parts.findIndex(p => p.n === j.herring), hm = rig.modules.findIndex(m => m.name === j.herring);
        ok(hp >= 0 || hm >= 0, tag + ': the herring is a real part or module: ' + j.herring);
        ok(has(story, j.herring), tag + ': the customer names the herring');
        ok(hp !== cu.p && (hm < 0 || C.modOf[cu.p] !== hm), tag + ': the herring is not where the fault is');
        field.herrings++;
      }
    }

    rows.push([j.id, rig.title, R.rig.skin, rig.parts.length, rig.modules.length, v.par, cp.n + ' ' + mode,
      'm' + u.meter + ' s' + u.scope + ' o' + u.open + ' f' + u.flip + ' w' + u.swap + ' (' + lc + ')']);
  });
}
/* ---------- deep systems: the same story checks on every job with a tree, against the top board's free readings ---------- */
{
  const L = require('../src/levels.js');
  let treeJobs = 0;
  for (const set of sets) for (const j of set.jobs) {
    if (!SC.isTreeJob(j)) continue;
    const tag = j.id + ' (tree)', v = L.validate(j.tree, 200000);
    ok(v.ok, tag + ': the system tree validates (' + v.errors.join(' ') + ')');
    if (!v.ok) continue;
    treeJobs++;
    const T = v.T, cu = L.culprit(T), cp = T.B[cu.b].parts[cu.p], mode = S.MODES[cu.mode], story = j.tree.story;
    const rd = L.readings(L.newGame(T), 0), at = {}, hi = {};
    rd.free.forEach(x => { const n = T.B[0].parts[x.p].n; at[n] = x.coarse; hi[n] = S.coarse(T.healthy[T.cfg0 * T.nN + T.nodeOf[0][x.p]]); });
    ok(story.length > 20 && story.length <= S.LIMITS2.story, tag + ': story length ' + story.length);
    ok(!has(story, cp.n), tag + ': story does not name the culprit ' + cp.n);
    ok(!has(story, mode) && !/\bshort/i.test(story), tag + ': story does not name the mode ' + mode);
    ok(Array.isArray(j.says) && j.says.length >= 1, tag + ': lists what the story claims');
    let abnormalClaim = false;
    (j.says || []).forEach(c => {
      const pt = T.B[0].parts.find(p => p.n === c[0]);
      ok(pt && (pt.t === 'load' || pt.t === 'meter'), tag + ': claim is about a load or gauge on the top board: ' + c[0]);
      ok(has(story, c[0]), tag + ': story mentions ' + c[0]);
      ok(at[c[0]] !== undefined && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1] + ' at the start (it is ' + (at[c[0]] === undefined ? '?' : stateOf(at[c[0]])) + ')');
      if (at[c[0]] !== hi[c[0]]) abnormalClaim = true;
    });
    ok(abnormalClaim, tag + ': the story states at least one symptom that is really off');
    Object.keys(at).forEach(n => { if (at[n] !== hi[n] && has(story, n)) ok(j.says.some(c => c[0] === n), tag + ': a symptom named in the story is listed: ' + n); });
  }
  ok(treeJobs >= 12, 'every deep system job had its story checked (' + treeJobs + ')');
}

ok(field.shortNeighbor >= 3, 'field: at least three shorts whose symptom shows on a neighbor (' + field.shortNeighbor + ')');
ok(field.decoys >= 2, 'field: at least two jobs where the obvious module to swap is wrong (' + field.decoys + ')');
ok(field.herrings >= 1, 'field: at least one red herring in the customer\'s words (' + field.herrings + ')');
ok(field.scope >= 1 && field.meter >= 1 && field.flip >= 1, 'field: the par lines use the meter, the scope and a flip');
ok(Object.keys(field.skins).length >= 3, 'field: spans at least three skins');

// The built bundle carries the sets, when it has been built.
const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) {
  const b = fs.readFileSync(bundle, 'utf8');
  ok(b.indexOf("id: 'academy'") >= 0 && b.indexOf("id: 'field'") >= 0, 'dist/bundle.js includes both signal sets');
}

/* ---------- table ---------- */
const head = ['id', 'title', 'skin', 'parts', 'mods', 'par', 'culprit and mode', 'par line (meter scope open flip swap, cost)'];
const all = [head].concat(rows), w = head.map((h, i) => Math.max.apply(null, all.map(r => String(r[i]).length)));
all.forEach(r => console.log('  ' + r.map((c, i) => String(c).padEnd(w[i])).join('  ')));

console.log((fails ? fails + ' of ' : '') + checks + ' signal job checks' + (fails ? ' FAILED' : ' passed'));
process.exit(fails ? 1 : 0);
