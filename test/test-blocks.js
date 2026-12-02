/* The block library and the assembler (src/blocks.js): every block is well formed; every block alone on a test bench
   assembles and validates with each of its declared faults (fair, exact par); every declared fault changes a reading
   somewhere (an independent simulation, not the engine's compile); port kinds and refusals; determinism; five Garage
   jobs rebuilt from blocks with the same free readings and the same culprit; breakIn draws by likelihood;
   generateSystem fairness, par spread and timing on a sample.
   Usage: node test/test-blocks.js [seeds per level for the generator sweep, default 25] */
'use strict';
const S = require('../src/signal.js');
const K = require('../src/blocks.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const PER = +process.argv[2] || 100;

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const copy = x => JSON.parse(JSON.stringify(x));
const T0 = Date.now();

/* ---------- the library is well formed ---------- */
const car = K.BLOCKS.filter(b => b.trade === 'car'), generic = K.BLOCKS.filter(b => b.trade === 'any');
ok(car.length >= 12, 'at least 12 Garage blocks (' + car.length + ')');
ok(['feed', 'branch', 'approval', 'gauge'].every(id => K.block(id) && K.block(id).trade === 'any'), 'the four generic blocks');
for (const B of K.BLOCKS) {
  ok(B.id && B.name && B.line && B.label && B.trade, B.id + ': id, name, line, label, trade');
  const keys = {};
  B.parts.forEach(p => {
    ok(S.TYPES2.indexOf(p.t) >= 0, B.id + '.' + p.key + ': a known type');
    ok(!keys[p.key], B.id + '.' + p.key + ': unique key');
    p.i.forEach(x => ok(keys[x] || B.ports.in.some(q => q.name === x), B.id + '.' + p.key + ': input ' + x + ' is an earlier part or an in port'));
    ok(p.i.length === S.INS2[p.t], B.id + '.' + p.key + ': ' + S.INS2[p.t] + ' inputs');
    keys[p.key] = 1;
  });
  B.ports.in.concat(B.ports.out).forEach(q => ok(K.KINDS.indexOf(q.kind) >= 0 || q.kind === '*', B.id + '.' + q.name + ': a known kind'));
  B.ports.out.forEach(q => ok(keys[q.from] && !/load|meter/.test(B.parts.find(p => p.key === q.from).t), B.id + '.' + q.name + ': gives a part that can feed'));
  B.ports.in.forEach(q => ok(B.parts.some(p => p.i.indexOf(q.name) >= 0), B.id + '.' + q.name + ': some part takes it'));
  ok(B.faults.length >= 1, B.id + ': has faults');
  B.faults.forEach((f, i) => {
    const p = B.parts.find(x => x.key === f.part);
    ok(p && S.modeOk(p.t, S.MODES.indexOf(f.mode), { modes2: 1 }), B.id + ' fault ' + i + ': ' + f.mode + ' is a mode of its part');
    ok(typeof f.words === 'string' && f.words.length > 8 && f.likely > 0, B.id + ' fault ' + i + ': words and a likelihood');
  });
}

/* ---------- each block alone, with each declared fault ---------- */
// The engine's rules, written out again on their own (one pass in grid order, the fault applied, a short drags its
// feeder): every declared fault must change some reading under some switch setting.
function simulate(rig, fault, cfg) {
  const P = rig.parts, n = P.length, order = P.map((_, i) => i).sort((a, b) => P[a].x - P[b].x || a - b), v = new Array(n).fill(0);
  const SHORT = S.MODES.indexOf('short'), TRIPS = S.MODES.indexOf('trips');
  const dragged = fault && fault[1] === SHORT ? P[fault[0]].i[0] : -1;
  const sws = P.map((p, i) => i).filter(i => P[i].t === 'switch');
  for (const i of order) {
    const p = P[i], a = p.i.length ? v[p.i[0]] : 0, b = p.i.length > 1 ? v[p.i[1]] : 0;
    const on = p.t === 'switch' ? (cfg >> sws.indexOf(i)) & 1 : 0;
    const mx = p.t === 'limit' ? (p.max || 2) - (fault && fault[0] === i && fault[1] === TRIPS ? 1 : 0) : undefined;
    let o = S.xfer(p.t, a, b, on, mx);
    if (fault && fault[0] === i) o = S.hurt(fault[1], o);
    if (i === dragged) o = S.drag(o);
    v[i] = o;
  }
  return { v, nsw: sws.length };
}
function changesSomething(rig, fault) {
  const n0 = simulate(rig, null, 0).nsw;
  for (let c = 0; c < (1 << n0); c++) {
    const h = simulate(rig, null, c).v, f = simulate(rig, fault, c).v;
    if (h.some((x, i) => x !== f[i])) return true;
  }
  return false;
}
function validateLikeBreakIn(rig) {
  let v = S.validate(rig), flipped = null;
  if (!v.ok && /Nothing looks wrong at the start/.test(v.errors[0] || '')) {
    for (let p = 0; p < rig.parts.length && !v.ok; p++) {
      if (rig.parts[p].t !== 'switch') continue;
      const r2 = copy(rig); r2.parts[p].on ^= 1;
      const v2 = S.validate(r2);
      if (v2.ok) { v = v2; flipped = rig.parts[p].n; }
    }
  }
  return { v, flipped };
}
let benchFaults = 0, benchFlip = [], benchPars = [];
for (const B of K.BLOCKS) {
  const sp = K.bench(B.id), A = K.assemble(sp);
  ok(A.ok, B.id + ': assembles on the bench (' + A.errors + ')');
  if (!A.ok) continue;
  const bare = copy(A.rig); delete bare.skin;
  ok(JSON.stringify(S.sanitize2(bare)) === JSON.stringify(bare), B.id + ': the rig is already sanitized');
  ok(A.faults.filter(f => f.block === 'x').length === B.faults.length, B.id + ': every declared fault is available on the bench');
  B.faults.forEach((f, i) => {
    const s2 = copy(sp); s2.fault = { block: 'x', fault: i };
    const R = K.assemble(s2);
    ok(R.ok && R.fault && R.fault.index === i, B.id + ' fault ' + i + ': assembles');
    if (!R.ok) return;
    ok(changesSomething(R.rig, R.rig.fault), B.id + ' fault ' + i + ' (' + R.fault.words + '): changes a reading somewhere');
    const { v, flipped } = validateLikeBreakIn(R.rig);
    ok(v.ok, B.id + ' fault ' + i + ' (' + R.fault.words + '): fair on the bench: ' + v.errors.join(' '));
    ok(!v.ok || v.exact, B.id + ' fault ' + i + ': exact par');
    benchFaults++;
    if (v.ok) benchPars.push(v.par);
    if (flipped) benchFlip.push(B.id + ': ' + R.fault.words + ' (with ' + flipped + ' off)');
    // Words are filled in: no template left.
    ok(!/[{}%]/.test(R.fault.words), B.id + ' fault ' + i + ': words are filled in');
  });
}
// The stuck faults show only with a switch the other way at the start (the customer's setting when they noticed it).
ok(benchFlip.length === K.BLOCKS.reduce((n, B) => n + B.faults.filter(f => f.mode === 'stuck').length, 0), 'only the stuck faults need a switch the other way: ' + benchFlip.join('; '));

/* ---------- port kinds and refusals ---------- */
function refuse(spec, re, msg) { const A = K.assemble(spec); ok(!A.ok && re.test(A.errors[0] || ''), msg + ': ' + (A.ok ? 'accepted' : A.errors[0])); }
const base = () => ({ trade: 'car', title: 'Test', blocks: [{ id: 'bat', block: 'battery' }, { id: 'L', block: 'lamp', label: 'Left' }], wires: [{ from: 'bat.pos', to: 'L.feed' }] });
ok(K.assemble(base()).ok, 'a battery and a lamp assemble');
refuse(Object.assign(base(), { blocks: base().blocks.concat([{ id: 'z', block: 'flux' }]) }), /no block called 'flux'/, 'unknown block');
refuse(Object.assign(base(), { wires: [{ from: 'bat.neg', to: 'L.feed' }] }), /no output called 'neg'/, 'unknown port');
refuse(Object.assign(base(), { wires: [{ from: 'L.feed', to: 'bat.pos' }] }), /is an input/, 'a wire starting at an input');
refuse(Object.assign(base(), { wires: [] }), /nothing wired to its feed input/, 'an unwired input');
refuse({ trade: 'car', blocks: [{ id: 'bat', block: 'battery' }, { id: 'k', block: 'ignition' }, { id: 'L', block: 'lamp' }],
  wires: [{ from: 'bat.pos', to: 'k.feed' }, { from: 'k.start', to: 'L.feed' }] }, /gives signal at start, but .* takes power/, 'a signal into a power input');
refuse({ trade: 'car', blocks: [{ id: 'bat', block: 'battery' }, { id: 'k', block: 'ignition' }], wires: [{ from: 'bat.pos', to: 'k.feed' }] }, /start output goes nowhere/, 'an output that must go somewhere');
refuse(Object.assign(base(), { blocks: [{ id: 'bat', block: 'battery', at: { x: 0, y: 0 } }, { id: 'L', block: 'lamp', at: { x: 1, y: 0 } }] }), /overlaps Battery \(bat\) at column 2, row 1/, 'overlapping blocks');
refuse(Object.assign(base(), { blocks: [{ id: 'bat', block: 'battery' }, { id: 'L', block: 'lamp', at: { x: 6, y: 0 } }] }), /too big for the bench: .*column 9/, 'a block off the bench');
refuse(Object.assign(base(), { blocks: [{ id: 'bat', block: 'battery', at: { x: 3, y: 0 } }, { id: 'L', block: 'lamp', at: { x: 0, y: 1 } }] }), /must sit to the right of Battery/, 'a block left of its feed');
refuse(Object.assign(base(), { blocks: base().blocks.concat([{ id: 'bat', block: 'gauge' }]) }), /Two blocks are called bat/, 'two blocks with one id');
refuse(Object.assign(base(), { trade: 'home' }), /is a car block; this is a home system/, 'a car block in a home system');
refuse(Object.assign(base(), { fault: { block: 'L', fault: 'the lamp is purple' } }), /has no such fault/, 'an unknown fault');
refuse(Object.assign(base(), { fault: { block: 'Q', fault: 0 } }), /not in the system: 'Q'/, 'a fault on a missing block');
refuse({ trade: 'car', blocks: [{ id: 'bat', block: 'battery' }, { id: 'fb', block: 'fusebox' }, { id: 'L', block: 'lamp' }],
  wires: [{ from: 'bat.pos', to: 'fb.in' }, { from: 'fb.f1', to: 'L.feed' }], fault: { block: 'fb', fault: 1 } }, /cannot happen here: that part is not used/, 'a fault on a pruned fuse');
refuse(Object.assign(base(), { wires: [{ from: 'bat.pos', to: 'L.feed' }, { from: 'bat.pos', to: 'L.feed' }] }), /has two wires/, 'an input with two wires');
refuse({ trade: 'car', blocks: [{ id: 'a', block: 'wire' }, { id: 'b', block: 'wire' }, { id: 'g', block: 'gauge' }],
  wires: [{ from: 'a.out', to: 'b.in' }, { from: 'b.out', to: 'a.in' }, { from: 'b.out', to: 'g.in' }] }, /round in a circle/, 'a wiring loop');
refuse({ trade: 'car', blocks: [{ id: 'bat', block: 'battery' }, { id: 'fb', block: 'fusebox' }], wires: [{ from: 'bat.pos', to: 'fb.in' }] }, /does nothing in this system/, 'a fuse box feeding nothing');
const many = { trade: 'car', blocks: [{ id: 'bat', block: 'battery' }], wires: [] };
for (let i = 0; i < 6; i++) { many.blocks.push({ id: 'L' + i, block: 'lamp', label: 'L' + i }); many.wires.push({ from: 'bat.pos', to: 'L' + i + '.feed' }); }
ok(K.assemble(many).ok && K.assemble(many).rig.parts.every(p => p.x <= 4), 'six lamps fit the six rows');
many.blocks.push({ id: 'L6', block: 'lamp' }); many.wires.push({ from: 'bat.pos', to: 'L6.feed' });
const seven = K.assemble(many);
ok(seven.ok && seven.rig.parts[seven.index['L6.lead']].x === 5 && seven.rig.parts[seven.index['L6.lead']].y === 0, 'a seventh lamp goes to the next free column, top row');
for (let i = 7; i < 13; i++) { many.blocks.push({ id: 'L' + i, block: 'lamp' }); many.wires.push({ from: 'bat.pos', to: 'L' + i + '.feed' }); }
refuse(many, /too big for the bench: there is no room left/, 'a thirteenth lamp');
// Generic kinds: a flow feed cannot drive a power input; a '*' block takes the kind of what feeds it.
refuse({ trade: 'process', blocks: [{ id: 'f', block: 'feed', kind: 'flow' }, { id: 'g', block: 'gauge', kind: 'data' }], wires: [{ from: 'f.out', to: 'g.in' }] }, /gives flow at out, but .* takes data/, 'flow into data');
const gen = K.assemble({ trade: 'process', blocks: [{ id: 'f', block: 'feed', kind: 'flow' }, { id: 'br', block: 'branch' }, { id: 'g1', block: 'gauge' }, { id: 'g2', block: 'gauge' }],
  wires: [{ from: 'f.out', to: 'br.in' }, { from: 'br.a', to: 'g1.in' }, { from: 'br.b', to: 'g2.in' }] });
ok(gen.ok && gen.rig.skin === 'process', 'a generic process system assembles with the process look');

/* ---------- layout, names, boxes, extras ---------- */
const alt = K.assemble({ trade: 'car', blocks: [{ id: 'alt', block: 'alternator' }, { id: 'v', block: 'gauge', names: { g: 'Volt gauge' } }], wires: [{ from: 'alt.bplus', to: 'v.in' }] });
ok(alt.ok && alt.rig.modules.length === 3 && alt.rig.modules[0].sub && alt.rig.modules[0].sub.length === 2, 'the alternator nests its regulator and rectifier');
ok(alt.ok && JSON.stringify(alt.rig.parts.map(p => [p.x, p.y])) === '[[0,0],[1,0],[2,0],[3,0]]', 'parts laid out left to right');
ok(alt.ok && alt.rig.modules[0].swap.usd === 320 && alt.rig.parts[1].fix.usd === 60, 'costs carried');
const twoL = K.assemble({ trade: 'car', blocks: [{ id: 'bat', block: 'battery' }, { id: 'a', block: 'lamp' }, { id: 'b', block: 'lamp' }], wires: [{ from: 'bat.pos', to: 'a.feed' }, { from: 'bat.pos', to: 'b.feed' }] });
ok(twoL.ok && twoL.rig.parts.filter(p => /^Tail lamp/.test(p.n)).length === 2 && new Set(twoL.rig.parts.map(p => p.n)).size === twoL.rig.parts.length, 'repeated names are numbered: ' + (twoL.ok && twoL.rig.parts.map(p => p.n)));
const regHigh = K.assemble({ trade: 'car', blocks: [{ id: 'alt', block: 'alternator' }, { id: 'L', block: 'lamp', label: 'Left' }, { id: 'R', block: 'lamp', label: 'Right' }],
  wires: [{ from: 'alt.bplus', to: 'L.feed' }, { from: 'alt.bplus', to: 'R.feed' }], fault: { block: 'alt', fault: 'the voltage regulator overcharges' } });
ok(regHigh.ok && regHigh.rig.modes2 === 1 && JSON.stringify(regHigh.rig.kills.map(k => regHigh.rig.parts[k.p].n)) === '["Left lamp","Right lamp"]', 'an overcharging regulator: extended modes and the lamps it kills');
ok(regHigh.ok && S.validate(regHigh.rig).ok, 'and it validates');
const shortS = K.assemble({ trade: 'car', blocks: [{ id: 'bat', block: 'battery' }, { id: 'L', block: 'lamp' }], wires: [{ from: 'bat.pos', to: 'L.feed' }], fault: { block: 'L', fault: 4 } });
ok(shortS.ok && shortS.rig.senses === 1, 'a shorted socket brings senses');
const ex = K.assemble(Object.assign(base(), { fault: { block: 'L', fault: 0 }, extras: { limit: { min: 200 }, shop: { rate: 120 }, kills: [], free: [{ part: 'L.lamp', s: 'sound' }] } }));
ok(ex.ok && ex.rig.limit.min === 200 && ex.rig.shop.rate === 120 && ex.rig.free[0].p === ex.index['L.lamp'], 'extras carried');
ok(K.assemble(Object.assign(base(), { blocks: [{ id: 'bat', block: 'battery' }, { id: 'L', block: 'lamp', on: {} }], fault: { block: 'bat', fault: 'the {clamp} is corroded' } })).fault.words === 'the battery clamp is corroded', 'a fault named by its template words');

/* ---------- determinism ---------- */
for (const id of ['starter', 'alternator', 'fusebox', 'sensorref']) ok(JSON.stringify(K.assemble(K.bench(id))) === JSON.stringify(K.assemble(K.bench(id))), id + ': assemble is deterministic');
ok(JSON.stringify(K.generateSystem('car', 7, 2)) === JSON.stringify(K.generateSystem('car', 7, 2)), 'generateSystem is deterministic');
ok(JSON.stringify(K.breakIn(base(), 11).rig) === JSON.stringify(K.breakIn(base(), 11).rig), 'breakIn is deterministic');

/* ---------- the draw follows the likelihoods ---------- */
const fl = K.assemble(K.bench('lamp')).faults, tot = fl.reduce((n, f) => n + f.likely, 0), cnt = {};
for (let s = 0; s < 4000; s++) { const f = K.pickOrder(fl, s)[0]; cnt[f.words] = (cnt[f.words] || 0) + 1; }
fl.forEach(f => ok(Math.abs((cnt[f.words] || 0) / 4000 - f.likely / tot) < 0.03, 'first draw of ' + f.words + ': ' + ((cnt[f.words] || 0) / 40).toFixed(1) + '% against ' + (100 * f.likely / tot).toFixed(1) + '%'));
ok(K.pickOrder(fl, 3).length === fl.length && new Set(K.pickOrder(fl, 3)).size === fl.length, 'the draw takes every fault once');

/* ---------- Garage jobs rebuilt from blocks ---------- */
const JOBS = {};
const addSet = SC.addSet;
SC.addSet = function (set) { set.jobs.forEach(j => { JOBS[j.id] = copy(j.rig); }); return addSet(set); };
require(path.join(__dirname, '..', 'src', 'sigpacks', '3-garage.js'));
SC.addSet = addSet;
const W = (from, to) => ({ from, to });
const REBUILDS = {
  'g-lamp': { trade: 'car', title: 'One dim headlight', blocks: [{ id: 'bat', block: 'battery' }, { id: 'ls', block: 'lightswitch' }, { id: 'fb', block: 'fusebox', names: { f1: 'Lamp fuse' } },
    { id: 'L', block: 'lamp', label: 'Left' }, { id: 'R', block: 'lamp', label: 'Right' }],
    wires: [W('bat.pos', 'ls.feed'), W('ls.out', 'fb.in'), W('fb.f1', 'L.feed'), W('fb.f1', 'R.feed')], fault: { block: 'L', fault: 'the {gnd} is corroded' } },
  'g-crank': { trade: 'car', title: 'Slow crank', blocks: [{ id: 'bat', block: 'battery' }, { id: 'dash', block: 'gauge', names: { g: 'Dash lights' } }, { id: 'main', block: 'cable' },
    { id: 'key', block: 'ignition' }, { id: 'sc', block: 'cable', label: 'Starter' }, { id: 'gnd', block: 'ground' }, { id: 'st', block: 'starter' }],
    wires: [W('bat.pos', 'dash.in'), W('bat.pos', 'main.feed'), W('main.out', 'key.feed'), W('main.out', 'sc.feed'), W('sc.out', 'gnd.feed'), W('gnd.out', 'st.batt'), W('key.start', 'st.trigger')],
    fault: { block: 'gnd', fault: 0 } },
  'g-nocrank': { trade: 'car', title: 'Key turns, nothing happens', blocks: [{ id: 'bat', block: 'battery' }, { id: 'dash', block: 'gauge', names: { g: 'Dash lights' } }, { id: 'main', block: 'cable' },
    { id: 'fb', block: 'fusebox', names: { f1: 'Start fuse' } }, { id: 'key', block: 'ignition' }, { id: 'srel', block: 'startrelay' }, { id: 'trig', block: 'wire', names: { w: 'Trigger wire' } },
    { id: 'st', block: 'starter' }],
    wires: [W('bat.pos', 'dash.in'), W('bat.pos', 'main.feed'), W('main.out', 'fb.in'), W('main.out', 'key.feed'), W('fb.f1', 'srel.feed'), W('key.start', 'srel.coil'),
      W('srel.out', 'trig.in'), W('trig.out', 'st.trigger'), W('main.out', 'st.batt')], fault: { block: 'trig', fault: 'the {w} is chafed through' } },
  'g-wipers': { trade: 'car', title: 'Wipers stutter', blocks: [{ id: 'bat', block: 'battery' }, { id: 'dash', block: 'gauge', names: { g: 'Dash lights' } }, { id: 'fb', block: 'fusebox', names: { f1: 'Wiper fuse' } },
    { id: 'wf', block: 'wire', kind: 'power', names: { w: 'Wiper feed' } }, { id: 'stalk', block: 'switch', label: 'Wiper' }, { id: 'wip', block: 'wiper' }],
    wires: [W('bat.pos', 'dash.in'), W('bat.pos', 'fb.in'), W('fb.f1', 'wf.in'), W('wf.out', 'stalk.feed'), W('wf.out', 'wip.feed'), W('stalk.out', 'wip.sw')], fault: { block: 'wf', fault: 'the {w} plug is loose' } },
  'g-fan': { trade: 'car', title: 'Runs hot in traffic', blocks: [{ id: 'bat', block: 'battery' }, { id: 'fb', block: 'fusebox', names: { f1: 'Fan fuse' } }, { id: 'ts', block: 'tempsensor' },
    { id: 'tg', block: 'gauge', names: { g: 'Temp gauge' } }, { id: 'ecu', block: 'ecufan' }, { id: 'cmd', block: 'wire', names: { w: 'Fan command' } }, { id: 'fan', block: 'fan' }],
    wires: [W('bat.pos', 'fb.in'), W('bat.pos', 'ts.feed'), W('ts.temp', 'tg.in'), W('ts.temp', 'ecu.temp'), W('ecu.cmd', 'cmd.in'), W('cmd.out', 'fan.cmd'), W('fb.f1', 'fan.feed')],
    fault: { block: 'cmd', fault: 0 } },
  'g-bulbs': { trade: 'car', title: 'Third set of bulbs', blocks: [{ id: 'alt', block: 'alternator' }, { id: 'cl', block: 'cable', names: { w: 'Charge lead' } }, { id: 'vg', block: 'gauge', names: { g: 'Volt gauge' } },
    { id: 'L', block: 'lamp', label: 'Left' }, { id: 'R', block: 'lamp', label: 'Right' }],
    wires: [W('alt.bplus', 'cl.feed'), W('cl.out', 'vg.in'), W('cl.out', 'L.feed'), W('cl.out', 'R.feed')], fault: { block: 'alt', fault: 'the voltage regulator overcharges' } }
};
function freeAtStart(rig) {
  const v = S.validate(rig), C = v.C, out = {};
  if (!C || C.trueH < 0) return { v, out };
  const T = C.hyps[C.trueH].sig, b = C.cfg0 * C.n;
  C.free.forEach(p => { out[rig.parts[p].n] = S.coarse(T[b + p]); });
  return { v, out };
}
const rebuildRows = [];
for (const id of Object.keys(REBUILDS)) {
  const job = S.sanitize2(JOBS[id]), A = K.assemble(REBUILDS[id]);
  ok(A.ok, id + ': rebuilt from blocks (' + A.errors + ')');
  if (!A.ok) continue;
  const J = freeAtStart(job), M = freeAtStart(A.rig);
  ok(M.v.ok, id + ': the rebuild validates (' + M.v.errors + ')');
  const same = Object.keys(J.out).every(n => M.out[n] === J.out[n]);
  ok(same, id + ': same free readings at the start: job ' + JSON.stringify(J.out) + ', blocks ' + JSON.stringify(M.out));
  const jc = job.parts[job.fault[0]].n + ' ' + S.MODES[job.fault[1]], mc = A.rig.parts[A.rig.fault[0]].n + ' ' + S.MODES[A.rig.fault[1]];
  ok(jc === mc, id + ': same culprit: ' + jc + ' / ' + mc);
  if (id === 'g-bulbs') ok(JSON.stringify(A.rig.kills) !== undefined && A.rig.kills.length === 2, id + ': the lamps come back');
  rebuildRows.push(id + ': ' + Object.keys(J.out).length + ' free readings match, culprit "' + A.fault.words + '", par ' + J.v.par + ' -> ' + M.v.par +
    ', parts ' + job.parts.length + ' -> ' + A.rig.parts.length + ', boxes ' + job.modules.length + ' -> ' + A.rig.modules.length);
}

/* ---------- generated systems ---------- */
const genRows = [];
for (const trade of ['car', 'process']) for (let level = 0; level <= 2; level++) {
  const t0 = Date.now(), pars = {}, n = trade === 'car' ? PER : Math.max(5, Math.floor(PER / 5));
  let good = 0, first = 0, exact = 0, worst = 0, flips = 0, kinds = {};
  for (let s = 0; s < n; s++) {
    const t1 = Date.now(), g = K.generateSystem(trade, 5000 + s, level);
    worst = Math.max(worst, Date.now() - t1);
    if (!g.ok) continue;
    good++;
    if (g.tries === 1 && g.variants === 1) first++;
    if (g.v.exact) exact++;
    pars[g.v.par] = (pars[g.v.par] || 0) + 1;
    const clean = S.sanitize2(g.rig);
    ok(clean && S.validate(clean).ok, trade + ' level ' + level + ' seed ' + s + ': the rig survives sanitize2 and validates');
    ok(g.v.par >= 1, trade + ' level ' + level + ' seed ' + s + ': not solved by the free readings alone');
    ok(g.rig.story && g.rig.story.length > 10, trade + ' level ' + level + ' seed ' + s + ': a drafted story');
    kinds[g.fault.words.split(' ').slice(0, 3).join(' ')] = 1;
  }
  ok(good === n, trade + ' level ' + level + ': every seed gives a fair system (' + good + '/' + n + ')');
  genRows.push(trade + ' level ' + level + ': ' + good + '/' + n + ' fair, ' + first + ' on the first draw, ' + exact + ' exact; par ' +
    Object.keys(pars).sort((a, b) => a - b).map(p => p + ':' + pars[p]).join(' ') + '; ' + Object.keys(kinds).length + ' kinds of fault; ' +
    ((Date.now() - t0) / n).toFixed(0) + ' ms each, worst ' + worst + ' ms');
}

console.log('bench: ' + K.BLOCKS.length + ' blocks, ' + benchFaults + ' declared faults, all fair with exact par; par ' + Math.min(...benchPars) + ' to ' + Math.max(...benchPars) +
  '; fair only with a switch the other way at the start: ' + benchFlip.length);
benchFlip.forEach(r => console.log('  ' + r));
rebuildRows.forEach(r => console.log('  ' + r));
genRows.forEach(r => console.log('  ' + r));
console.log('test-blocks: ' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed') + ' (' + ((Date.now() - T0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
