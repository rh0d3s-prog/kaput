/* Levels (src/levels.js): the tree format, carried readings, enter and up, fix and swap at every level, elimination
   checked against an independent brute force that simulates the whole tree flat, the level engine against
   src/signal.js on flattened trees and on one-level rigs, par (exact and level par: an upper bound, achievable), share
   codes, and the four PC jobs (src/sigpacks/9-pc.js) with pinned pars. */
'use strict';
const S = require('../src/signal.js');
const L = require('../src/levels.js');
const SC = require('../src/signal-content.js');
require('../src/sigpacks/0-academy.js');
require('../src/sigpacks/9-pc.js');

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const t0 = Date.now();

/* ---------- an independent flat simulator of a tree (not using src/levels.js) ---------- */
function flatModel(tree) {
  const B = tree.boards, parentOf = {}, nodes = [], id = {};
  B.forEach((bd, b) => bd.parts.forEach((p, q) => { if (p.t === 'box') parentOf[p.b] = { b, q }; }));
  B.forEach((bd, b) => bd.parts.forEach((p, q) => { if (!['in', 'box', 'port'].includes(p.t)) { id[b + ':' + q] = nodes.length; nodes.push({ b, q, p }); } }));
  function canon(b, q) {
    const p = B[b].parts[q];
    if (p.t === 'in') { const up = parentOf[b]; return canon(up.b, B[up.b].parts[up.q].i[p.k]); }
    if (p.t === 'port') { const bx = B[b].parts[p.i[0]]; return canon(bx.b, B[bx.b].outs[p.k]); }
    return id[b + ':' + q];
  }
  nodes.forEach(n => { n.ins = n.p.i.map(s => canon(n.b, s)); });
  const sw = nodes.map((n, i) => i).filter(i => nodes[i].p.t === 'switch');
  function sim(cfg, fn, fm) {
    const v = new Array(nodes.length), drag = fm === 7 && fn >= 0 && nodes[fn].ins.length ? nodes[fn].ins[0] : -1;
    function val(i) {
      if (v[i] !== undefined) return v[i];
      const n = nodes[i], a = n.ins.length ? val(n.ins[0]) : 0, c = n.ins.length > 1 ? val(n.ins[1]) : 0;
      const on = n.p.t === 'switch' ? (cfg >> sw.indexOf(i)) & 1 : 0;
      const mx = n.p.t === 'limit' ? (n.p.max || 2) - (i === fn && fm === 9 ? 1 : 0) : undefined;
      let o = S.xfer(n.p.t, a, c, on, mx);
      if (i === fn) o = S.hurt(fm, o);
      if (i === drag) o = S.drag(o);
      return (v[i] = o);
    }
    return nodes.map((n, i) => val(i));
  }
  const ext = tree.modes2 || nodes.some(n => n.p.t === 'limit' || n.p.t === 'sensor');
  const healthy = []; for (let c = 0; c < 1 << sw.length; c++) healthy.push(sim(c, -1, 0));
  const hyps = [];
  nodes.forEach((n, i) => S.modesFor(n.p.t, { modes2: ext ? 1 : 0, parts: [] }).forEach(m => {
    const tab = []; let diff = false;
    for (let c = 0; c < 1 << sw.length; c++) { const s = sim(c, i, m); tab.push(s); if (s.some((x, k) => x !== healthy[c][k])) diff = true; }
    if (diff) hyps.push({ n: i, b: n.b, p: n.q, m, tab });
  }));
  return { nodes, sw, hyps, healthy, canon, id };
}
// The brute-force hypothesis set after a game: every hypothesis that agrees with every observation recorded so far
// and was not removed by a wrong fix or swap.
function bruteH(F, obs, removed) {
  return F.hyps.filter(h => !removed.has(h.n) && obs.every(o => { const x = h.tab[o.cfg][o.n]; return (o.kind === 'c' ? S.coarse(x) : o.kind === 'm' ? S.lvl(x) : x) === o.v; }))
    .map(h => h.b + ':' + h.p + ':' + h.m).sort().join(' ');
}
function engineH(G) { return L.hypsLeft(G).map(h => h.b + ':' + h.p + ':' + h.mode).sort().join(' '); }
// What is visible in G, recorded as observations with the brute force's own codes for the truth.
function record(F, G, truth, obs) {
  const T = G.T, cfgF = cfgOf(F, G);
  for (let b = 0; b < T.nB; b++) if ((G.vis >> b) & 1) T.B[b].parts.forEach((p, q) => { if (p.t === 'load' || p.t === 'meter') { const n = F.id[b + ':' + q]; obs.push({ cfg: cfgF, n, kind: 'c', v: S.coarse(truth[cfgF][n]) }); } });
  for (let i = 0; i < T.nN; i++) {
    const r = G.pr.charCodeAt(i) - 48;
    if (!r) continue;
    const nd = T.nodes[i], n = F.id[nd.b + ':' + nd.p];
    obs.push({ cfg: cfgF, n, kind: r === 2 ? 's' : 'm', v: r === 2 ? truth[cfgF][n] : S.lvl(truth[cfgF][n]) });
  }
}
// The switch setting in the brute force's own switch order.
function cfgOf(F, G) { let c = 0; F.sw.forEach((n, k) => { const nd = F.nodes[n], tn = G.T.nodeOf[nd.b][nd.q]; if ((G.cfg >> G.T.swBit[tn]) & 1) c |= 1 << k; }); return c; }

function randomAction(R, G) {
  const T = G.T, b = G.cur, P = T.B[b].parts, r = R();
  const pick = () => Math.floor(R() * P.length);
  if (r < 0.06) return { k: 'up' };
  if (r < 0.2) { const bx = P.map((p, q) => q).filter(q => P[q].t === 'box'); if (bx.length) return { k: 'enter', box: bx[Math.floor(R() * bx.length)] }; }
  if (r < 0.25) return { k: 'flip', p: pick() };
  if (r < 0.3) return { k: 'fix', p: pick(), mode: Math.floor(R() * S.MODES.length) };
  if (r < 0.33) { const bx = P.map((p, q) => q).filter(q => P[q].t === 'box'); if (bx.length) return { k: 'swap', box: bx[0] }; }
  if (r < 0.4) return L.suggest(G) || { k: 'meter', p: 0 };
  if (r < 0.45 && G.H.length === 1) { const h = L.hypsLeft(G)[0]; return { k: 'fix', b: h.b, p: h.p, mode: h.mode }; }
  return { k: R() < 0.6 ? 'meter' : 'scope', p: pick() };
}
function playBrute(tree, seed, steps) {
  const T = L.compile(tree, { engine: 'tree' }), F = flatModel(tree), R = S.rng(seed), G = L.newGame(T), obs = [], removed = new Set();
  const fh = F.hyps.find(h => h.b === tree.fault[0] && h.p === tree.fault[1] && h.m === S.MODES.indexOf(S.MODES[tree.fault[2]]));
  const truth = fh ? fh.tab : F.healthy;
  ok(F.hyps.length === T.hyps.length, 'brute force and engine have the same hypotheses (' + F.hyps.length + ' vs ' + T.hyps.length + ')');
  record(F, G, truth, obs);
  let agree = true, acted = 0;
  for (let i = 0; i < steps && !G.solved && !G.failed; i++) {
    const a = randomAction(R, G), before = G.H.slice(), st = L.act(G, a);
    if (!st) continue;
    acted++;
    if ((a.k === 'fix' || a.k === 'swap') && st.ok === false) before.filter(h => !G.H.includes(h)).forEach(h => removed.add(F.id[T.hyps[h].b + ':' + T.hyps[h].p]));
    if (a.k === 'swap' && st.ok === false) { /* a swap removes whole nodes too: covered above */ }
    record(F, G, truth, obs);
    if (G.solved) break;
    if (bruteH(F, obs, removed) !== engineH(G)) { agree = false; break; }
  }
  ok(agree, 'elimination agrees with the flat brute force at every step (seed ' + seed + ')');
  return acted;
}

/* ---------- format and structure ---------- */
const pcSet = SC.sets().find(s => s.id === 'pc');
ok(pcSet && pcSet.area === 'Machines and tech' && pcSet.jobs.length === 4, 'the PC set is registered in Machines and tech with four jobs');
const pc = pcSet.jobs.find(j => j.id === 'pc-picture').tree;
ok(L.structure(pc).length === 0, 'the PC tree is sound');
const bad = JSON.parse(JSON.stringify(pc)); bad.boards[1].parts[1].b = 1;
ok(L.sanitize(bad) === null, 'a board inside its own box is refused');
const bad2 = JSON.parse(JSON.stringify(pc)); bad2.boards[0].parts[3].i = [];
ok(L.structure(bad2).some(e => /input wire/.test(e)), 'a box with the wrong number of inputs is an error');
const bad3 = JSON.parse(JSON.stringify(pc)); bad3.boards[0].parts.splice(6, 1); bad3.boards[0].parts[9].i = [5];
ok(L.structure(bad3).some(e => /not read above/.test(e)), 'a board output nobody reads is an error');
const deep = { v: 3, title: 'Deep', story: '', boards: [], fault: null };
for (let b = 0; b < 6; b++) deep.boards.push({ id: 'B' + b, name: 'B' + b, outs: b ? [1] : undefined, parts: b === 0
  ? [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'box', x: 1, y: 0, n: 'X', i: [0], b: 1 }, { t: 'port', x: 2, y: 0, n: 'P', i: [1], k: 0 }, { t: 'load', x: 3, y: 0, n: 'L', i: [2] }]
  : b < 5 ? [{ t: 'in', k: 0, x: 0, y: 0, n: 'I', i: [] }, { t: 'box', x: 1, y: 0, n: 'X', i: [0], b: b + 1 }, { t: 'port', x: 2, y: 0, n: 'P', i: [1], k: 0 }]
    : [{ t: 'in', k: 0, x: 0, y: 0, n: 'I', i: [] }, { t: 'wire', x: 1, y: 0, n: 'W', i: [0] }] });
deep.boards.forEach((bd, b) => { if (b > 0 && b < 5) bd.outs = [2]; if (b === 5) bd.outs = [1]; });
ok(L.sanitize(deep) === null && L.structure(deep).some(e => /too deep/.test(e)), 'five levels are refused (four is the limit)');
{
  // Par 0 across boards: what shows at the start already proves a part on the open board. It is a sound system, not a tangled one.
  const two = { v: 3, title: 'Two', story: '', fault: [0, 1, 0], boards: [
    { id: 'T', name: 'Top', parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'load', x: 3, y: 0, n: 'Lamp A', i: [0] }, { t: 'box', x: 1, y: 1, n: 'X', i: [0], b: 1 },
      { t: 'port', x: 2, y: 1, n: 'P', i: [2], k: 0 }, { t: 'load', x: 3, y: 1, n: 'Lamp B', i: [3] }] },
    { id: 'C', name: 'Child', outs: [1], parts: [{ t: 'in', k: 0, x: 0, y: 0, n: 'I', i: [] }, { t: 'wire', x: 1, y: 0, n: 'W', i: [0] }] }] };
  const v0 = L.validate(two, 200000, { engine: 'tree' });
  ok(v0.ok && v0.par === 0 && v0.line.length === 0 && !v0.errors.length && !!v0.parBill, 'a system of boards whose par is 0 is accepted, with an empty par line');
  const G0 = L.newGame(v0.T), c0 = L.culprit(v0.T);
  L.act(G0, { k: 'fix', b: c0.b, p: c0.p, mode: c0.mode });
  ok(G0.verdict === 'proven' && L.score(G0) === 0, 'and fixing it straight away is proven at par');
}

/* ---------- codes ---------- */
const code = L.encode(pc);
ok(/^KSL1\./.test(code), 'a tree has a KSL1 code');
ok(JSON.stringify(L.decode(code)) === JSON.stringify(L.sanitize(pc)), 'a tree code decodes to the sanitized tree');
ok(L.encode(L.decode(code)) === code, 'codes are stable');
ok(L.decode('KSL1.@@@') === null && L.decode('KSL1.' + Buffer.from('[1,2]').toString('base64')) === null && L.decode(42) === null, 'damaged codes decode to null');
{
  /* The longest code that is read: 64000 characters, the length the screens hand out and take (PLY_CODE_MAX in
     src/ext/svc-players.js). A sound system of sixteen boards with every module described comes close to it. */
  const bigTree = len => {
    const top = { id: 'T', name: 'Top', parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }] }, boards = [top];
    const inner = (b, child) => {
      const parts = [{ t: 'in', k: 0, x: 0, y: 0, n: 'In', i: [] }, { t: 'wire', x: 1, y: 0, n: 'Wire 1', i: [0] }];
      if (child) parts.push({ t: 'box', x: 2, y: 0, n: 'Box', i: [1], b: child }, { t: 'port', x: 3, y: 0, n: 'Out', i: [2], k: 0 });
      else parts.push({ t: 'wire', x: 2, y: 0, n: 'Wire 2', i: [1] }, { t: 'wire', x: 3, y: 0, n: 'Wire 3', i: [2] });
      for (let x = 4; x < 8; x++) parts.push({ t: 'wire', x, y: 0, n: 'Wire ' + x, i: [x - 1] });
      for (let y = 1; y < 3; y++) for (let x = 1; x < 8; x++) parts.push({ t: 'load', x, y, n: ('Lamp ' + b + ' ' + y + x + ' ').padEnd(16, 'x'), i: [parts[x - 1].t === 'box' ? x - 2 : x - 1] });
      const own = parts.map((p, q) => q).filter(q => parts[q].t === 'wire' || parts[q].t === 'load').slice(0, 8);
      const modules = own.map((q, m) => ({ id: 'm' + m, name: 'Module ' + m, line: ('Board ' + b + ', module ' + m + '. ').padEnd(len, 'what it does '), parts: [q] }));
      return { id: 'B' + b, name: 'Board ' + b, line: ('Board ' + b + '. ').padEnd(len, 'what it is for '), outs: [7], parts, modules };
    };
    for (let k = 0; k < 5; k++) {
      const q = top.parts.length, b = 1 + 3 * k;
      top.parts.push({ t: 'box', x: 1, y: k, n: 'Box ' + (k + 1), i: [0], b }, { t: 'port', x: 2, y: k, n: 'Out ' + (k + 1), i: [q], k: 0 }, { t: 'load', x: 3, y: k, n: 'Lamp ' + (k + 1), i: [q + 1] });
      boards.push(inner(b, b + 1), inner(b + 1, b + 2), inner(b + 2, 0));
    }
    return { v: 3, title: 'A long system', story: 'x'.repeat(200), boards, fault: [3, 1, 0] };
  };
  const long = bigTree(150), longCode = L.encode(long), over = bigTree(200), overCode = L.encode(over);
  ok(L.structure(long).length === 0 && typeof longCode === 'string' && longCode.length > 60000 && longCode.length <= 64000, 'a sound system of sixteen boards has a code between 60001 and 64000 characters (' + (longCode && longCode.length) + ')');
  ok(JSON.stringify(L.decode(longCode)) === JSON.stringify(L.sanitize(long)) && L.decode(longCode).boards.length === 16, 'a code that long decodes to its sanitized tree');
  ok(L.sanitize(over) !== null && typeof overCode === 'string' && overCode.length > 64000 && L.decode(overCode) === null, 'a code over 64000 characters is not read (' + (overCode && overCode.length) + ')');
  // The limit itself, to the character: the same code inside pasted text of exactly 64000 characters, and of one more.
  ok(L.decode(longCode.padEnd(64000, ' ')) !== null && L.decode(longCode.padEnd(64001, ' ')) === null, 'text of 64000 characters is read, of 64001 is not');
}
const plain = SC.sets().find(s => s.id === 'academy').jobs.find(j => j.id === 'b-meter' || j.alias === 'b-meter' || /meter/i.test(j.id)).rig;
ok(L.encode(L.fromRig(plain)) === S.encode2(plain), 'a one-level tree keeps its rig\'s KSG1 code');
ok(JSON.stringify(L.toRig(L.decode(S.encode2(plain)))) === JSON.stringify(S.decode2(S.encode2(plain))), 'a KSG1 code decodes to the one-level tree of its rig');

/* ---------- play: carried readings, enter, up, fix, swap ---------- */
{
  const T = L.compile(pc), G = L.newGame(T);
  ok(T.levels && T.nB === 3 && T.depth.join() === '1,2,3', 'the PC compiles as three levels');
  ok(L.act(G, { k: 'fix', b: 1, p: 5, mode: 'dead' }) === null, 'no fix on a board not entered yet');
  ok(L.act(G, { k: 'meter', p: 2, b: 1 }) === null, 'no probe on a board not entered yet');
  const s1 = L.act(G, { k: 'meter', p: 4 });
  ok(s1 && s1.val === 0 && G.tests === 1, 'the CPU start port reads at the top');
  const r0 = L.readings(G, 0).meter.find(x => x.p === 4);
  ok(r0 && r0.level === 0 && r0.from === 1, 'the port reading is the node inside the motherboard (from board 1)');
  const s2 = L.act(G, { k: 'enter', box: 3 });
  ok(s2 && s2.c === 1 && G.cur === 1 && G.tests === 2 && G.bill.min === 2 + 10, 'enter costs 1 test and the open minutes');
  const r1 = L.readings(G, 1).meter.find(x => x.p === 5);
  ok(r1 && r1.level === 0 && r1.from === undefined, 'the reading taken above is carried down onto the board inside');
  ok(L.act(G, { k: 'meter', p: 5 }) === null, 'a carried reading is not read twice');
  ok(L.act(G, { k: 'up' }) && G.cur === 0 && G.tests === 2, 'up is free');
  const s3 = L.act(G, { k: 'enter', box: 3 });
  ok(s3 && s3.free && G.tests === 2 && G.bill.min === 12, 'entering again is free');
  ok(L.act(G, { k: 'meter', p: 0 }) && L.readings(G, 0).meter.some(x => x.p === 1), 'the input of the board inside is the wire outside (carried up)');
  L.act(G, { k: 'meter', p: 2 });
  ok(L.sure(G) && L.sure(G).b === 1 && L.sure(G).p === 5, 'one hypothesis left: Firmware on the motherboard');
  const f = L.act(G, { k: 'fix', p: 5, mode: 'dead' });
  ok(f && f.ok && G.verdict === 'proven' && L.stars(G, 5) === 3, 'the fix at the board holding the part is proven');
}
{
  const T = L.compile(pcSet.jobs.find(j => j.id === 'pc-restart').tree), G = L.newGame(T);
  ok(L.act(G, { k: 'swap', box: 3 }).verdict === 'repaired' && G.swapCost === 4, 'swapping the motherboard at the top repairs a fault two levels down (penalty 4)');
  const G2 = L.newGame(T); L.act(G2, { k: 'enter', box: 3 });
  const sw = L.act(G2, { k: 'swap', box: 1 });
  ok(sw.verdict === 'repaired' && G2.swapCost === 3 && G2.bill.usd === 150, 'swapping the power stage on the motherboard: penalty 3, a smaller bill');
  const T2 = L.compile(pcSet.jobs.find(j => j.id === 'pc-power').tree), G3 = L.newGame(T2);
  const w = L.act(G3, { k: 'swap', box: 3 });
  ok(w && w.ok === false && G3.wrong === 1 && G3.H.length === 2, 'a swap of a box that does not hold the fault is a wrong fix');
  const G4 = L.newGame(T); L.act(G4, { k: 'enter', box: 3 }); L.act(G4, { k: 'enter', box: 1 });
  ok(G4.cur === 2 && L.board(T, 2).path.join() === '0,1,2' && L.act(G4, { k: 'fix', p: 2, mode: 'noisy' }).verdict === 'hunch', 'a fix three levels down, before the proof, is a hunch');
}

/* ---------- the four PC jobs: pinned pars, lines, manuals per board ---------- */
const PINS = { 'pc-power': [1, 66, 'b0'], 'pc-hot': [3, 81, 'b1'], 'pc-restart': [4, 90, 'b2'], 'pc-picture': [5, 99, 'b1'] };
const table = [];
for (const j of pcSet.jobs) {
  const ts = Date.now(), v = L.validate(j.tree, 200000), vf = S.validate(j.rig, 400000), pin = PINS[j.id];
  ok(v.ok && v.exact && v.kind === 'exact', j.id + ': validates with an exact par');
  ok(v.par === pin[0] && v.parBill.total === pin[1] && v.parBill.exact, j.id + ': par ' + v.par + ' and par bill ' + (v.parBill && v.parBill.total) + ' as pinned');
  ok(vf.ok && vf.par === v.par && vf.parBill.total === v.parBill.total, j.id + ': the flat board form has the same par and par bill');
  const cu = L.culprit(v.T);
  ok('b' + cu.b === pin[2], j.id + ': the culprit is on board ' + cu.b);
  const G = L.replay(v.T, v.parBill.line);
  ok(G.solved && G.verdict === 'proven' && G.bill.total <= v.parBill.total, j.id + ': the par-bill line proves the fix within the par bill');
  const H = L.replay(v.T, v.line);
  ok(L.sure(H) && L.sure(H).b === cu.b && L.sure(H).p === cu.p && H.tests <= v.par, j.id + ': the par line leaves only the culprit');
  for (let b = 0; b < v.T.nB; b++) {
    const e = L.expected(v.T, b), m = L.manual(v.T, b);
    ok(e.settings.length === 2 && e.settings[0].codes.length === v.T.B[b].parts.length && m.parts.length === v.T.B[b].parts.length, j.id + ': board ' + b + ' has its own test point table and manual');
  }
  table.push(j.id + ' par ' + v.par + ' $' + v.parBill.total + ' culprit ' + v.T.B[cu.b].parts[cu.p].n + ' (' + S.MODES[cu.mode] + ') on ' + L.board(v.T, cu.b).path.map(b => v.T.B[b].name).join(' > ') + ' ' + (Date.now() - ts) + ' ms');
}

/* ---------- generated trees: brute force, cross-checks, par ---------- */
let gen = 0, steps = 0, crossed = 0, levelChecked = 0, maxMs = 0, sumMs = 0, levelGap = 0;
for (let s = 0; s < 60; s++) {
  const top = s % 2 === 0, tree = L.generate(5000 + s, top ? { depth: 3, top: true } : { depth: 4 });
  if (!tree) continue;
  gen++;
  for (let g = 0; g < 3; g++) steps += playBrute(tree, 900 + s * 10 + g, 30);
  const ts = Date.now(), v = L.validate(tree, 60000), ms = Date.now() - ts;
  sumMs += ms; if (ms > maxMs) maxMs = ms;
  ok(v.ok, 'generated tree ' + s + ' validates');
  if (!v.ok) continue;
  // Level par: an upper bound on the exact par, and every hypothesis's line reaches a fixable proof within it.
  const T = v.T, lp = L.par(T, { kind: 'level' });
  ok(lp.par >= v.par, 'tree ' + s + ': level par ' + lp.par + ' >= par ' + v.par);
  if (lp.par > v.par) levelGap++;
  const H0 = L._.allH(T), st = L._.st0(T);
  let all = true;
  H0.forEach(h => {
    const ln = lp.walk(h);
    if (!ln) { all = false; return; }
    let Hs = H0.slice(), x = st, cost = 0;
    ln.forEach(a => { const ev = L._.evalAction(T, Hs, x, a); cost += ev.c; Hs = ev.cls.find(c => c.includes(h)); x = ev.ns; });
    if (!L._.done(T, Hs, x) || cost > lp.par) all = false;
  });
  ok(all, 'tree ' + s + ': the level par is achieved by every hypothesis\'s line');
  levelChecked++;
  if (top) {
    // The same game on the flattened board: par, par bill and every hypothesis set along a random game.
    const F = L.flatten(tree), vf = S.validate(F.rig, 400000);
    ok(vf.ok && vf.par === v.par && vf.parBill.total === v.parBill.total, 'tree ' + s + ': flat par ' + vf.par + ' / ' + (vf.parBill && vf.parBill.total) + ' = tree ' + v.par + ' / ' + v.parBill.total);
    const R = S.rng(77 + s), G = L.newGame(T), C = vf.C, Gf = S.newGame(C);
    let same = true;
    for (let i = 0; i < 25 && !G.solved && !G.failed; i++) {
      const a = randomAction(R, G), st2 = L.act(G, a);
      if (!st2) continue;
      const last = G.actions[G.actions.length - 1];
      let fa = null;
      if (last.k === 'meter' || last.k === 'scope' || last.k === 'flip') fa = { k: last.k, p: T.nodeOf[last.b][last.p] };
      else if (last.k === 'enter' && !st2.free) fa = { k: 'open', m: T.B[last.b].parts[last.box].b - 1 };
      else if (last.k === 'fix') fa = { k: 'fix', p: T.nodeOf[last.b][last.p], mode: last.mode };
      else if (last.k === 'swap') fa = { k: 'swap', m: T.B[last.b].parts[last.box].b - 1 };
      if (fa) { const sf = S.act(Gf, fa); if (!sf) { same = false; break; } }
      const hf = S.hypsLeft(Gf).map(h => T.nodes[h.p].b + ':' + T.nodes[h.p].p + ':' + h.mode).sort().join(' ');
      if (hf !== engineH(G) || G.tests !== Gf.tests || G.bill.total !== Gf.bill.total || G.verdict !== Gf.verdict) { same = false; break; }
    }
    ok(same, 'tree ' + s + ': the level game and the flat board game agree step by step');
    crossed++;
  }
}
ok(gen >= 50, 'enough generated trees (' + gen + ')');

/* ---------- the level engine on one-level rigs agrees with src/signal.js ---------- */
let one = 0;
for (let s = 0; s < 40; s++) {
  const rig = S.generate2(7000 + s, s % 3), tree = L.fromRig(rig), va = S.validate(rig, 200000), vb = L.validate(tree, 200000, { engine: 'tree' });
  ok(L.validate(tree, 200000).par === va.par, 'one-level rig ' + s + ': the default path is src/signal.js');
  ok(vb.ok === va.ok && vb.par === va.par && (!va.ok || vb.parBill.total === va.parBill.total), 'one-level rig ' + s + ': level engine par ' + vb.par + ' = ' + va.par);
  if (!va.ok) continue;
  const T = vb.T, G = L.newGame(T), Gs = S.newGame(va.C), R = S.rng(s);
  let same = true;
  for (let i = 0; i < 20 && !G.solved && !G.failed; i++) {
    const p = Math.floor(R() * rig.parts.length), r = R();
    const a = r < 0.15 ? { k: 'flip', p } : r < 0.3 && rig.modules.length ? { k: 'open', m: 0 } : { k: r < 0.7 ? 'meter' : 'scope', p };
    const x = L.act(G, a), y = S.act(Gs, a);
    if (!!x !== !!y || engineH(G) !== S.hypsLeft(Gs).map(h => '0:' + h.p + ':' + h.mode).sort().join(' ')) { same = false; break; }
  }
  ok(same, 'one-level rig ' + s + ': the same hypotheses step by step');
  one++;
}

console.log('  PC jobs:\n    ' + table.join('\n    '));
console.log('levels: ' + gen + ' generated trees (' + steps + ' brute-force steps, ' + crossed + ' cross-checked flat, level par on ' + levelChecked + ', above par on ' + levelGap +
  '), validate mean ' + (sumMs / Math.max(1, gen)).toFixed(1) + ' ms max ' + maxMs + ' ms, ' + one + ' one-level rigs, ' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed') + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
