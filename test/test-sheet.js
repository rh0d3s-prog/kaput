/* Scenario files (src/sheet.js): a scenario written as text or JSON becomes an ordinary job. The template reads and
   is fair; every authored job that a sheet can say survives job -> sheet -> job with the same par, suspects and
   fault, flat boards and deep systems alike; the JSON form says the same; mistakes are answered in plain words with
   the line; hostile input does no harm. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), L = require('../src/levels.js'), K = require('../src/sheet.js');
const SC = require('../src/signal-content.js');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
let checks = 0, fails = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const says = r => r.errors.map(e => (e.line ? 'line ' + e.line + ': ' : '') + e.msg).join(' / ');

/* ---------- the texts ---------- */
ok(K.TEMPLATE.length > 400 && K.SPEC.length > 1500 && K.PROMPT.indexOf(K.SPEC.split('\n\n').slice(1).join('\n\n')) > 0 && K.PROMPT.indexOf(K.TEMPLATE) > 0, 'a template, a spec, and a prompt that holds both');
ok([K.TEMPLATE, K.SPEC, K.PROMPT].every(t => /^[\x20-\x7e\n]*$/.test(t)), 'the three texts are plain ASCII, so they survive any editor or chat');
{
  const r = K.read(K.TEMPLATE);
  ok(r.ok && r.kind === 'rig' && r.v.par >= 2 && r.v.exact, 'the template is a fair job, par ' + (r.v && r.v.par) + ' ' + says(r));
  ok(r.rig.skin === 'electric' && r.rig.parts.length === 9 && r.rig.title === 'Garage fridge runs warm' && r.meta.ask.length === 1, 'with its title, parts, shop look and question');
  ok(r.rig.manual && /panel feeds the garage outlet/.test(r.rig.manual.system) && /thin extension cord/.test(r.rig.manual.parts[4]), 'its system text and notes become the manual');
  ok(r.meta.how && r.meta.how.h === 'Why a fridge needs a good outlet' && r.meta.scene.length > 20, 'and the scene and how card come along');
  const xs = r.rig.parts.map(p => p.x), cells = new Set(r.rig.parts.map(p => p.x + ',' + p.y));
  ok(Math.max(...xs) < S.LIMITS2.cols && cells.size === r.rig.parts.length && r.rig.parts.every(p => p.i.every(q => r.rig.parts[q].x < p.x)), 'the board is laid out: every part in its own cell, right of its feeds');
  const j = K.read(K.toJSON(r.doc));
  ok(j.ok && j.v.par === r.v.par && JSON.stringify(j.rig.parts.map(p => [p.t, p.n, p.i])) === JSON.stringify(r.rig.parts.map(p => [p.t, p.n, p.i])), 'the JSON form of the template is the same job');
}

/* ---------- every authored job: job -> sheet -> job ---------- */
function strip(rig) {               // what a sheet can say about a flat rig
  const r = { v: 2, title: rig.title, story: rig.story, cols: 8, rows: 6, skin: rig.skin, fault: rig.fault,
    parts: rig.parts.map(p => { const q = { t: p.t, x: p.x, y: p.y, n: p.n, i: p.i.slice() }; ['on', 'max', 's', 'b', 'u'].forEach(k => { if (p[k] !== undefined) q[k] = p[k]; }); return q; }),
    modules: (rig.modules || []).map(m => ({ id: m.id, name: m.name, line: m.line, parts: m.parts.slice() })) };
  if (rig.inspect) r.inspect = 1;
  if (rig.modes2) r.modes2 = 1;
  if (rig.modes3) r.modes3 = 1;
  return r;
}
let flat = 0, flatSkip = {}, deep = 0, deepSkip = {};
for (const set of SC.sets()) for (const j of set.jobs) {
  const tag = set.id + '/' + j.id;
  if (j.tree) {
    const names = {}; let dup = false;
    j.tree.boards.forEach(b => b.parts.forEach(p => { if (p.t !== 'port') { const k = p.n.toLowerCase(); if (names[k]) dup = true; names[k] = 1; } }));
    if (dup) { deepSkip['a name used twice'] = (deepSkip['a name used twice'] || 0) + 1; continue; }
    const v0 = L.validate(j.tree, 200000), w = K.write(j.tree, { scene: j.scene, how: j.how }), r = K.read(w.text);
    ok(r.ok && r.kind === 'tree', tag + ': its sheet reads as a deep system ' + says(r));
    if (!r.ok) continue;
    deep++;
    ok(r.v.par === v0.par && r.v.kind === v0.kind && r.v.hyps0 === v0.hyps0 && r.v.suspects0 === v0.suspects0, tag + ': same par, opening hypotheses and suspects (' + r.v.par + ' ' + r.v.hyps0 + ' ' + r.v.suspects0 + ' against ' + v0.par + ' ' + v0.hyps0 + ' ' + v0.suspects0 + ')');
    ok(r.tree.boards.length === j.tree.boards.length && r.tree.title === L.sanitize(j.tree).title, tag + ': same boards and title');
    continue;
  }
  const rig = j.rig;
  let why = '';
  if (rig.skin === 'text') why = 'the sentence bench';
  else if (new Set(rig.parts.map(p => p.n.toLowerCase())).size !== rig.parts.length) why = 'a name used twice';
  else if (rig.parts.some(p => /[=,;|]/.test(p.n))) why = 'a name with punctuation';
  else if ((rig.modules || []).some(m => m.sub && m.sub.length)) why = 'a box inside a box';
  if (why) { flatSkip[why] = (flatSkip[why] || 0) + 1; continue; }
  const base = S.sanitize2(strip(rig)), v0 = S.validate(base, 200000);
  if (!v0.ok) { flatSkip['needs a rule a sheet cannot say (senses, comebacks)'] = (flatSkip['needs a rule a sheet cannot say (senses, comebacks)'] || 0) + 1; continue; }
  const w = K.write(rig, { scene: j.scene, how: j.how, ask: j.questions }), r = K.read(w.text);
  ok(r.ok && r.kind === 'rig', tag + ': its sheet reads ' + says(r));
  if (!r.ok) continue;
  flat++;
  const C0 = v0.C, C1 = r.v.C, c0 = S.culprit(C0), c1 = S.culprit(C1);
  ok(r.v.par === v0.par && r.v.exact === v0.exact && C1.hyps.length === C0.hyps.length, tag + ': same par and hypotheses (' + r.v.par + '/' + C1.hyps.length + ' against ' + v0.par + '/' + C0.hyps.length + ')');
  ok((!c0 && !c1) || (c0 && c1 && base.parts[c0.p].n === r.rig.parts[c1.p].n && c0.mode === c1.mode), tag + ': same fault');
  ok(JSON.stringify(r.rig.parts.map(p => [p.t, p.n, p.i.map(q => r.rig.parts[q].n), p.on, p.max, p.s, p.b, p.u])) === JSON.stringify(base.parts.map(p => [p.t, p.n, p.i.map(q => base.parts[q].n), p.on, p.max, p.s, p.b, p.u])), tag + ': same parts, feeds and options');
  ok(r.rig.title === base.title && r.rig.story === base.story && r.rig.skin === (rig.skin || 'electric'), tag + ': same title, story and look (' + r.rig.skin + ' against ' + rig.skin + ')');
  if (flat % 9 === 0) { const jr = K.read(K.toJSON(r.doc)); ok(jr.ok && jr.v.par === r.v.par, tag + ': the JSON form gives the same par'); }
}
ok(flat >= 200, flat + ' flat jobs survive job -> sheet -> job (skipped: ' + JSON.stringify(flatSkip) + ')');
ok(deep >= 10, deep + ' deep systems survive it too (skipped: ' + JSON.stringify(deepSkip) + ')');

/* ---------- a whole machine, written by hand ---------- */
const MACHINE = `KAPUT SCENARIO
title: Pump will not run
shop: Home plumbing
story: The pump does not run and the tap is dry. The power lamp is lit.
parts:
  Mains = power source
  Power lamp = light, fed by Mains
  Float = switch (on), fed by Mains
  Pump unit = unit, fed by Mains, Float
  Tap = output, fed by Flow
board Pump unit:
  in: Unit power, Run signal
  Start relay = needs both, fed by Unit power and Run signal
  Motor lead = wire, fed by Start relay
  Pump motor = driver, fed by Motor lead
  Flow = pipe, fed by Pump motor
  out: Flow
fault: Motor lead, broken
`;
{
  ok(K.read(K.EXAMPLE).ok && K.PROMPT.indexOf(K.EXAMPLE) > 0, 'the whole-machine example is fair, and the prompt shows it');
  const r = K.read(MACHINE);
  ok(r.ok && r.kind === 'tree' && r.tree.boards.length === 2 && r.v.par >= 2, 'a hand-written machine with a unit is a fair deep system, par ' + (r.v && r.v.par) + ' ' + says(r));
  ok(r.ok && r.tree.skin === 'plumbing' && r.tree.fault[0] === 1, 'with its look, and the fault on the inner board');
  const back = K.write(r.tree, {}), r2 = K.read(back.text);
  ok(r2.ok && r2.v.par === r.v.par, 'and it writes back out and reads the same');
}

/* ---------- mistakes get plain answers ---------- */
function bad(text, re, msg) { const r = K.read(text); ok(!r.ok && re.test(says(r)), msg + ' -> ' + says(r).slice(0, 160)); }
const T = K.TEMPLATE;
bad('', /nothing to read/, 'an empty file');
bad('hello there', /cannot read this line|no parts/, 'not a scenario');
bad(T.replace('= breaker', '= flux capacitor'), /line 12: I do not know the kind "flux capacitor"/, 'an unknown kind, with its line');
bad(T.replace('fed by Breaker 3', 'fed by Breaker 9'), /fed by "Breaker 9", but no part has that name/, 'a feed that does not exist');
bad(T.replace('Shop light   =', 'Panel        ='), /Two parts are called "Panel"/, 'a name used twice');
bad(T.replace('Compressor   =', 'The big compressor motor ='), /too long/, 'a name too long for a tile');
bad(T.replace('fault: Ext cord, bad connection', 'fault: Ext cord, haunted'), /I do not know the fault "haunted". Use one of: broken, weak/, 'an unknown fault lists the ones that fit');
bad(T.replace('fault: Ext cord, bad connection', 'fault: Thermostat, broken'), /no part has that name/, 'a fault on a part that is not there');
bad(T.replace(/fault:.*\n/, ''), /There is no fault/, 'no fault at all');
bad(T.replace('fault: Ext cord, bad connection', 'fault: Panel, reads low'), /Panel cannot fail as "reads low". It can fail as: broken, weak/, 'a fault the part cannot have lists the ones it can');
bad(T.replace('= power source', '= power source, fed by Compressor'), /circle|takes no input|could not be built|nothing can be fed by it/, 'a loop');
bad(MACHINE.replace('  in: Unit power, Run signal\n', '  in: Unit power\n'), /needs "in:" with 2 names/, 'a unit whose board has the wrong number of inputs');
bad(MACHINE.replace('  out: Flow\n', ''), /gives nothing out/, 'a unit with no output');
bad(MACHINE.replace('board Pump unit:', 'board Pump house:'), /needs its own board|belongs to no unit/, 'a unit without its board');
bad(T.replace('shop: Appliance repair', 'shop: Underwater basket weaving'), /I do not know the shop/, 'an unknown shop');
bad('{ "kaput": 1, "title": "x" ', /does not parse/, 'broken JSON');
bad('{ "kaput": 1, "title": "x" }', /no boards/, 'JSON with no boards');
// What the engine refuses without a word is said here, with its line (qa20).
bad('parts:\n  Panel = power source\nfault: Panel, broken', /The board has one part\. It needs at least two/, 'a board of one part');
bad(T.replace('\nfault:', 'box Cover:\n\nfault:'), /line 20: The box Cover covers no parts/, 'a box that covers nothing');
bad(T.replace('\nfault:', 'box Front: Ext cord, Compressor\nbox Back: Compressor\n\nfault:'), /line 21: Compressor is under two boxes, Front and Back/, 'a part under two boxes');
{
  // A part whose name begins with "Box" and whose note holds a colon is a part, not a cover.
  const r = K.read(T.replace('  Shop light   = light, fed by Garage outlet', '  Box fan      = fan, fed by Garage outlet -- runs when hot: always loud'));
  ok(r.ok && r.rig.parts.some(p => p.n === 'Box fan' && p.t === 'load') && !(r.rig.modules || []).length, 'a part called Box fan with a colon in its note is read as a part ' + says(r));
  const b = K.read(T.replace('\nfault:', 'box Fridge back: Cold control, Compressor\n\nfault:'));
  ok(b.ok && b.rig.modules.length === 1 && b.rig.modules[0].name === 'Fridge back' && b.rig.modules[0].parts.length === 2, 'and a box line is still a box ' + says(b));
}
// An unfair job is refused by the engine's own words.
bad(T.replace('  Shop light   = light, fed by Garage outlet\n', '').replace(/  Door switch[^\n]*\n  Fridge light[^\n]*\n/, '').replace('  Compressor   = motor, fed by Cold control\n', '  Compressor   = wire, fed by Cold control\n'), /./, 'a board with nothing to see is refused');

/* ---------- hostile and odd input ---------- */
{
  const junk = ['<script>alert(1)</script>', '__proto__: x', 'parts:\n  __proto__ = wire\nfault: __proto__, broken', '\u0000\u0001\u0002', 'a'.repeat(70000), 'parts:\n' + '  X = wire\n'.repeat(500),
    '{"boards":[{"parts":"nope"}]}', '{"boards":[{"parts":[{"name":{"a":1},"kind":5,"from":"x"}]}],"fault":7}', '[]', 'null', 'title: x\nparts:\n  A = power source, fed by A\nfault: A, broken'];
  let threw = 0, okd = 0;
  for (const t of junk) { try { const r = K.read(t); if (r.ok) okd++; if (!Array.isArray(r.errors)) threw++; } catch (e) { threw++; } }
  ok(threw === 0 && okd === 0, 'junk never throws and never passes (' + threw + ' threw, ' + okd + ' passed)');
  ok(({}).polluted === undefined && Object.prototype.wire === undefined, 'and nothing is added to every object');
  const t0 = Date.now(); K.read(K.TEMPLATE); K.read(MACHINE);
  ok(Date.now() - t0 < 1500, 'reading and checking is quick (' + (Date.now() - t0) + ' ms)');
}
// "and" inside a name is not a separator; commas are.
{
  const r = K.read(T.replace('Breaker 3    = breaker, fed by Panel', 'Hook and eye = breaker, fed by Panel').replace('fed by Breaker 3', 'fed by Hook and eye'));
  ok(r.ok && r.rig.parts[1].n === 'Hook and eye', 'a name may hold the word and ' + says(r));
}
// A name the JSON form takes and a line of text would misread (a comment, a key line, a note) is written so that the
// text reads back as the same board: nothing is dropped without a word.
{
  for (const name of ['#2 wire', 'Note: fuse', 'Pump -- old', 'in:x', 'box a: b', 'Fuse 2: main']) {
    const j = JSON.stringify({ kaput: 1, title: 'Lamp out', shop: 'Home electrical', story: 'A lamp is out and the other lamp is lit as it should be.', boards: [{ name: '', parts: [
      { name: 'Batt', kind: 'power source' }, { name: name, kind: 'wire', from: ['Batt'] }, { name: 'Lamp', kind: 'light', from: [name] }, { name: 'Other', kind: 'light', from: ['Batt'] }] }], fault: { part: name, how: 'broken' } });
    const a = K.read(j), w = a.rig ? K.write(a.rig, {}) : null, b = w ? K.read(w.text) : null;
    ok(a.ok && b && b.ok && b.rig.parts.length === 4 && b.rig.fault[0] === a.rig.fault[0] && b.v.par === a.v.par, 'the name "' + name + '" survives job -> sheet -> job ' + (b ? says(b) : says(a)));
    if (name === 'Fuse 2: main') ok(b && b.rig.parts[1].n === name, 'and a name the text reads as it is stays as it is');
  }
}
console.log('sheet: ' + flat +' flat and ' + deep + ' deep jobs through a file; ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
