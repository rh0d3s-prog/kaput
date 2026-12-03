/* The gate family (see LOGIC in src/signal.js): NAND, NOR, XOR, selector, voter, compare, AND and OR with up to four
   inputs, and the input faults (ignores an input, bridged inputs). The rules are checked against a model written here
   that does not use the engine's xferN, on every input and on random boards; old rigs must not gain a suspect. */
'use strict';
const S = require('../src/signal.js'), L = require('../src/levels.js');
let checks = 0, fails = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }
const lv = c => c >> 3, sh = c => c & 7, mk = (l, s) => (l <= 0 ? 0 : l * 8 + s);
const RANK = [0, 1, 3, 4, 5, 2], NORMAL = 16;
const CODES = S.CODES;

/* ---------- append only ---------- */
ok(S.TYPES2.slice(0, 16).join() === 'supply,clock,wire,switch,fuse,regulator,buffer,filter,divider,and,or,not,load,meter,limit,sensor', 'the first sixteen types keep their places');
ok(S.TYPES2.slice(16).join() === 'nand,nor,xor,sel,vote,cmp' && S.LOGIC_TYPES === 16, 'the gate family is appended');
ok(S.MODES.slice(0, 11).join() === 'dead,stuck,weak,noisy,gappy,rounded,slow,short,high,trips,drift', 'the first eleven modes keep their places');
ok(S.MODES.slice(11).join() === 'deaf1,deaf2,deaf3,deaf4,bridge' && S.LOGIC_MODES === 11 && S.MODES.length <= S.HKEY && S.HKEY === 64, 'the input faults are appended, and modes fit the hypothesis key with room to grow');
ok(S.INS2.and === 2 && S.INSMAX.and === 4 && S.INS2.or === 2 && S.INSMAX.or === 4 && S.INSMAX.nand === 4 && S.INSMAX.nor === 4, 'AND, OR, NAND, NOR take two to four inputs');
ok(S.INS2.sel === 3 && S.INSMAX.sel === 3 && S.INS2.vote === 3 && S.INS2.xor === 2 && S.INSMAX.xor === 2 && S.INS2.cmp === 2, 'selector and voter take three, XOR and compare two');
ok(S.TYPES2.every(t => S.INSMAX[t] >= S.INS2[t]) && ['wire', 'switch', 'not', 'load', 'limit'].every(t => S.INSMAX[t] === 1), 'every other type keeps its one input');
for (const t of S.TYPES2.slice(16)) {
  ok(S.PARTS2[t] && S.PARTS2[t].name && S.PARTS2[t].line.length > 20, t + ' has a name and a line');
  ok(S.typeName('plumbing', t) && S.typeLine('plumbing', t).length > 20 && !/[{}]/.test(S.typeLine('plumbing', t)), t + ' has words in a skin');
}
for (const m of S.MODES.slice(11)) ok(S.MODE_LINES[m] && S.modeName('car', m) && S.modeLine('car', m) && S.modePast('car', m), m + ' has words');

/* ---------- the model: written from the rules, not from the engine ---------- */
function worst(list) { let s = 0; for (const x of list) if (RANK[x] >= RANK[s]) s = x; return s; }
function mAnd(c) { if (c.some(x => !x)) return 0; return mk(Math.min(...c.map(lv)), worst(c.map(sh))); }
function mOr(c) { const top = Math.max(...c.map(lv)); if (!top) return 0; return mk(top, worst(c.filter(x => lv(x) === top).map(sh))); }
function model(t, c, fault) {
  c = c.slice();
  if (fault && /^deaf/.test(fault)) {
    const k = +fault.slice(4) - 1;
    if (k < c.length) { if (['and', 'or', 'nand', 'nor'].includes(t)) c.splice(k, 1); else c[k] = 0; }
  }
  if (fault === 'bridge' && c.length >= 2) { const b = mOr([c[0], c[1]]); c[0] = b; c[1] = b; }
  switch (t) {
    case 'and': return mAnd(c);
    case 'or': return mOr(c);
    case 'nand': return mAnd(c) ? 0 : NORMAL;
    case 'nor': return mOr(c) ? 0 : NORMAL;
    case 'xor': return (c[0] !== 0) !== (c[1] !== 0) ? NORMAL : 0;
    case 'sel': return c[2] ? c[1] : c[0];
    case 'vote': { const s = c.map(lv).sort((a, b) => a - b)[1]; return s ? mk(s, worst(c.filter(x => lv(x) === s).map(sh))) : 0; }
    case 'cmp': return lv(c[0]) > lv(c[1]) ? NORMAL : 0;
  }
  return null;
}
function tuples(n, pool) { let out = [[]]; for (let i = 0; i < n; i++) { const nx = []; for (const a of out) for (const b of pool) nx.push(a.concat([b])); out = nx; } return out; }
const SMALL = [0, 8, 9, 16, 17, 19, 20, 26, 28];       // a spread of codes for the wide gates
const FAULTS = [null, 'deaf1', 'deaf2', 'deaf3', 'deaf4', 'bridge'];
let cases = 0;
for (const t of ['and', 'or', 'nand', 'nor', 'xor', 'sel', 'vote', 'cmp']) {
  for (let n = S.INS2[t]; n <= S.INSMAX[t]; n++) {
    for (const c of tuples(n, n <= 2 ? CODES : SMALL)) for (const f of FAULTS) {
      const fm = f ? S.MODES.indexOf(f) : -1;
      if (f && !S.modeOk(t, fm, { modes3: 1, parts: [] }, n)) continue;
      const want = model(t, c, f), got = S.xferN(t, c, 0, undefined, fm);
      cases++;
      if (want !== got) ok(false, t + ' ' + JSON.stringify(c) + ' ' + f + ': model ' + want + ', engine ' + got);
    }
  }
}
ok(cases > 20000, 'the model and the engine agree on ' + cases + ' cases');
// Two inputs and no input fault: xferN is xfer, for every type and every pair of codes.
let twoOk = true;
for (const t of S.TYPES2) for (const a of CODES) for (const b of CODES) for (const on of [0, 1]) {
  const n = S.INS2[t], c = n === 0 ? [] : n === 1 ? [a] : n === 2 ? [a, b] : null;
  if (c && S.xferN(t, c, on, 2, -1) !== S.xfer(t, a, n > 1 ? b : 0, on, 2)) twoOk = false;
}
ok(twoOk, 'with at most two inputs and no input fault, xferN is xfer');
// The order of the inputs of AND, OR, NAND and NOR does not matter.
let orderOk = true;
for (const t of ['and', 'or', 'nand', 'nor']) for (const c of tuples(3, SMALL)) {
  const r = S.xferN(t, c, 0, undefined, -1);
  if (S.xferN(t, [c[2], c[0], c[1]], 0, undefined, -1) !== r || S.xferN(t, [c[1], c[2], c[0]], 0, undefined, -1) !== r) orderOk = false;
}
ok(orderOk, 'the order of the inputs does not change a wide gate');
// The words say what the rule does.
ok(S.xfer('nand', 16, 16) === 0 && S.xfer('nand', 16, 0) === NORMAL && S.xfer('nor', 0, 0) === NORMAL && S.xfer('nor', 8, 0) === 0, 'NAND and NOR as their lines say');
ok(S.xfer('xor', 16, 0) === NORMAL && S.xfer('xor', 16, 9) === 0 && S.xfer('xor', 0, 0) === 0, 'XOR as its line says');
ok(S.xferN('sel', [9, 26, 0]) === 9 && S.xferN('sel', [9, 26, 8]) === 26, 'the selector passes its first input, or its second with the select line up');
ok(S.xferN('vote', [16, 16, 0]) === 16 && S.xferN('vote', [24, 8, 16]) === 16 && S.xferN('vote', [16, 0, 0]) === 0, 'the voter gives the middle level');
ok(S.xfer('cmp', 24, 16) === NORMAL && S.xfer('cmp', 16, 16) === 0 && S.xfer('cmp', 8, 0) === NORMAL && S.xfer('cmp', 0, 0) === 0, 'compare as its line says');

/* ---------- which fault where ---------- */
const plain = { parts: [{ t: 'supply' }, { t: 'and', i: [0, 0] }] }, m3 = { modes3: 1, parts: [] }, ext = { modes2: 1, parts: [] };
const D1 = 11, D2 = 12, D3 = 13, D4 = 14, BR = 15;
ok(!S.logic(plain) && !S.logic(ext) && !S.logic(null) && S.logic(m3) && S.logic({ parts: [{ t: 'xor' }] }) && S.logic({ parts: [{ t: 'or', i: [0, 1, 2] }] }), 'a logic rig: modes3, a family part, or a wide gate');
ok(!S.modeOk('and', D1, plain) && !S.modeOk('and', D1, ext) && !S.modeOk('or', D2) && !S.modeOk('and', BR, plain), 'no input fault on AND or OR outside a logic rig');
ok(S.modeOk('and', D1, m3) && S.modeOk('and', D2, m3) && !S.modeOk('and', D3, m3) && S.modeOk('and', D3, m3, 3) && !S.modeOk('and', D4, m3, 3) && S.modeOk('and', D4, m3, 4), 'an ignored input must exist');
ok(S.modeOk('nand', D1) && S.modeOk('xor', D2) && !S.modeOk('xor', D3, m3, 2) && S.modeOk('sel', D3) && !S.modeOk('sel', D1) && !S.modeOk('sel', D2), 'the family has its input faults everywhere; the selector can only lose its select line');
ok(S.modeOk('cmp', D2) && !S.modeOk('cmp', D1) && S.modeOk('vote', D1) && S.modeOk('vote', D3) && !S.modeOk('vote', D4, m3, 3), 'compare and voter');
ok(S.modeOk('and', BR, m3) && S.modeOk('sel', BR) && S.modeOk('vote', BR) && !S.modeOk('or', BR, m3) && !S.modeOk('xor', BR) && !S.modeOk('cmp', BR), 'bridged inputs only where they change something');
ok(['wire', 'switch', 'buffer', 'load', 'not', 'limit'].every(t => [D1, D2, D3, D4, BR].every(m => !S.modeOk(t, m, m3, 4))), 'no input fault on a part with one input');
ok(S.modesFor('and', plain).join() === '0,1' && S.modesFor('or', ext).join() === '0,1' && S.modesFor('and', m3).join() === '0,1,11,12,15' && S.modesFor('and', m3, 4).join() === '0,1,11,12,13,14,15', 'the modes of an AND gate, old and new');

/* ---------- boards ---------- */
function P(t, x, y, n, i, o) { return Object.assign({ t, x, y, n, i: i || [] }, o || {}); }
const interlock = { v: 2, title: 'Press guard', story: 'The yearly safety check on the press.', cols: 4, rows: 3, inspect: 1, fault: [4, D2], parts: [
  P('supply', 0, 1, 'Feed'), P('switch', 1, 0, 'Guard', [0], { on: 1 }), P('switch', 1, 1, 'Door', [0], { on: 1 }), P('switch', 1, 2, 'Key', [0], { on: 1 }),
  P('and', 2, 1, 'Interlock', [1, 2, 3]), P('load', 3, 1, 'Motor', [4])] };
const transfer = { v: 2, title: 'Backup light', story: 'Test the emergency light.', cols: 5, rows: 3, inspect: 1, fault: [4, D3], parts: [
  P('supply', 0, 0, 'Mains'), P('supply', 0, 2, 'Battery'), P('switch', 1, 0, 'Mains switch', [0], { on: 1 }), P('not', 2, 1, 'Mains sense', [2]),
  P('sel', 3, 1, 'Transfer', [2, 1, 3]), P('load', 4, 1, 'Lamp', [4])] };
const voter = { v: 2, title: 'Three probes', story: 'The reading is wrong.', cols: 5, rows: 3, fault: [7, 1], parts: [
  P('supply', 0, 1, 'Process'), P('switch', 1, 0, 'Probe A', [0], { on: 1 }), P('switch', 1, 1, 'Probe B', [0], { on: 1 }), P('switch', 1, 2, 'Probe C', [0], { on: 0 }),
  P('vote', 2, 1, 'Voter', [1, 2, 3]), P('meter', 3, 1, 'Display', [4]), P('xor', 2, 0, 'Mismatch', [1, 3]), P('nor', 3, 0, 'All clear', [6, 3]), P('load', 4, 0, 'OK lamp', [7])] };
const BOARDS = { interlock, transfer, voter };

// The engine's whole table against the model: every hypothesis, every setting, every part.
function simulate(rig, cfg, fp, fm) {
  const Pp = rig.parts, n = Pp.length, v = new Array(n).fill(0);
  const order = Pp.map((_, i) => i).sort((a, b) => (Pp[a].x - Pp[b].x) || (a - b));
  const sws = Pp.map((p, i) => (p.t === 'switch' ? i : -1)).filter(i => i >= 0);
  const mode = fm >= 0 ? S.MODES[fm] : null;
  const dragged = mode === 'short' && Pp[fp].i.length ? Pp[fp].i[0] : -1;
  for (const i of order) {
    const p = Pp[i], c = p.i.map(s => v[s]), mine = i === fp;
    const on = p.t === 'switch' ? (cfg >> sws.indexOf(i)) & 1 : 0;
    let out = model(p.t, c, mine && fm >= 11 ? mode : null);
    if (out === null) out = S.xfer(p.t, c[0] || 0, c[1] || 0, on, p.t === 'limit' ? (p.max || 2) - (mine && mode === 'trips' ? 1 : 0) : undefined);
    if (mine) out = S.hurt(fm, out);
    if (i === dragged) out = S.drag(out);
    v[i] = out;
  }
  return v;
}
function tablesAgree(rig, name) {
  const C = S.compile(rig), n = rig.parts.length, nCfg = C.nCfg;
  let bad = 0;
  const all = [{ p: -1, m: -1, sig: C.healthy }].concat(C.hyps.filter(h => !h.none));
  for (const h of all) for (let cfg = 0; cfg < nCfg; cfg++) {
    const v = simulate(rig, cfg, h.p, h.m);
    for (let i = 0; i < n; i++) if (h.sig[cfg * n + i] !== v[i]) bad++;
  }
  ok(bad === 0, name + ': the engine table is the model table (' + all.length + ' hypotheses, ' + nCfg + ' settings)');
  return C;
}
for (const name of Object.keys(BOARDS)) {
  const raw = BOARDS[name], rig = S.sanitize2(raw);
  ok(!!rig, name + ': sanitize2 takes it');
  if (!rig) continue;
  const v = S.validate(rig);
  ok(v.ok && v.par >= 1, name + ': valid, par ' + v.par + ' ' + JSON.stringify(v.errors || []));
  const C = tablesAgree(rig, name);
  const wide = rig.parts.filter(p => p.i.length > 2).length;
  ok(wide >= 1, name + ': has a part with three inputs');
  // share code both ways
  const code = S.encode2(rig), back = S.decode2(code);
  ok(back && JSON.stringify(back) === JSON.stringify(rig) && S.encode2(back) === code, name + ': the share code goes both ways');
  // the level engine agrees
  const tr = L.fromRig(rig), tv = L.validate(tr, { engine: 'tree' });
  ok(tv.ok && tv.par === v.par, name + ': the level engine gives the same par (' + tv.par + ')');
  // play the proof: the hint line ends proven at par
  const G = S.newGame(v.C);
  for (const a of v.line || []) S.act(G, a);
  const sure = S.sure(G);
  if (sure) S.act(G, sure.none ? { k: 'signoff' } : { k: 'fix', p: sure.p, mode: sure.mode });
  ok(G.solved && (G.verdict === 'proven' || G.verdict === 'cleared') && G.tests <= v.par, name + ': the par line proves it (' + G.verdict + ', ' + G.tests + ' tests, par ' + v.par + ')');
  ok(C.trueH >= 0, name + ': the fault is a hypothesis');
}
// The interlock's fault hides until the door is opened: the motor runs either way in normal use.
(function () {
  const rig = S.sanitize2(interlock), C = S.compile(rig), n = rig.parts.length, h = C.hyps[C.trueH];
  ok(h.sig[C.cfg0 * n + 5] === C.healthy[C.cfg0 * n + 5], 'a bypassed interlock looks healthy with every guard closed');
  const doorOpen = C.cfg0 & ~2;
  ok(C.healthy[doorOpen * n + 5] === 0 && h.sig[doorOpen * n + 5] === 16, 'and runs the motor with the door open');
  ok(S.modesFor('and', rig, 3).join() === '0,1,11,12,13,15', 'a three-input AND can ignore each of its three inputs');
})();

/* ---------- refusals ---------- */
function refuse(change, re, msg) {
  const r = JSON.parse(JSON.stringify(interlock)); change(r);
  const s = S.sanitize2(r);
  if (!s) { ok(re === null, msg + ' (sanitize refuses)'); return; }
  const v = S.validate(s);
  ok(!v.ok && (re === null || v.errors.some(e => re.test(e))), msg + ': ' + JSON.stringify(v.errors));
}
refuse(r => { r.parts[4].i = [1, 2, 3, 0, 1]; }, null, 'five inputs');
refuse(r => { r.parts[4].i = [1]; }, /two to four input wires/, 'an AND with one input');
refuse(r => { r.parts[4].i = [1, 2, 2]; }, /two inputs wired to the same part/, 'the same feed twice');
refuse(r => { r.parts[4].t = 'sel'; r.parts[4].i = [1, 2]; r.fault = [4, 0]; }, /three input wires/, 'a selector with two inputs');
ok(S.sanitize2(Object.assign(JSON.parse(JSON.stringify(interlock)), { fault: [4, D4] })).fault === null && !S.validate(Object.assign(S.sanitize2(interlock), { fault: [4, D4] })).ok, 'ignoring a fourth input that is not there is no fault');
refuse(r => { r.parts[4].t = 'wire'; r.parts[4].i = [1, 2]; }, null, 'a wire with two inputs');
ok(S.sanitize2(Object.assign(JSON.parse(JSON.stringify(interlock)), { modes3: 1 })).modes3 === 1 && S.sanitize2(interlock).modes3 === undefined, 'modes3 is kept only when set');

/* ---------- old rigs gain nothing ---------- */
(function () {
  const old = S.sanitize2({ v: 2, title: 'Old', story: 's', cols: 4, rows: 2, fault: [3, 0], parts: [
    P('supply', 0, 0, 'A'), P('supply', 0, 1, 'B'), P('switch', 1, 1, 'Sw', [1], { on: 1 }), P('and', 2, 0, 'Relay', [0, 2]), P('load', 3, 0, 'Lamp', [3])] });
  const C = S.compile(old);
  ok(C.hyps.every(h => h.m < 11), 'a rig from before has no input fault among its suspects');
  ok(S.encode2(old).length > 10 && S.decode2(S.encode2(old)).modes3 === undefined, 'and its code carries no logic flag');
  const withFlag = S.sanitize2(Object.assign(JSON.parse(JSON.stringify(old)), { modes3: 1 }));
  const C3 = S.compile(withFlag);
  ok(C3.hyps.some(h => h.m >= 11) && C3.hyps.length > C.hyps.length, 'the same rig with modes3 gains them');
  const back = S.decode2(S.encode2(withFlag));
  ok(back.modes3 === 1 && !back.modes2 && JSON.stringify(back) === JSON.stringify(withFlag), 'modes3 rides in the code');
  const both = S.sanitize2(Object.assign(JSON.parse(JSON.stringify(old)), { modes3: 1, modes2: 1 })), b2 = S.decode2(S.encode2(both));
  ok(b2.modes3 === 1 && b2.modes2 === 1, 'with modes2 beside it');
})();

/* ---------- random boards: the engine against the model ---------- */
(function () {
  let seed = 12345;
  const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const MID = ['wire', 'buffer', 'not', 'and', 'or', 'nand', 'nor', 'xor', 'sel', 'vote', 'cmp', 'regulator', 'and', 'or'];
  let made = 0, t0 = Date.now();
  for (let k = 0; k < 150; k++) {
    const parts = [P('supply', 0, 0, 'S0'), P('supply', 0, 1, 'S1'), P('clock', 0, 2, 'Ck'), P('switch', 1, 0, 'W0', [0], { on: rnd(2) }), P('switch', 1, 1, 'W1', [1], { on: rnd(2) }), P('switch', 1, 2, 'W2', [2], { on: rnd(2) })];
    for (let x = 2; x <= 4; x++) for (let y = 0; y < 3; y++) {
      const t = MID[rnd(MID.length)], prev = parts.map((p, i) => i).filter(i => parts[i].x < x);
      let n = S.INS2[t] + (S.INSMAX[t] > S.INS2[t] ? rnd(S.INSMAX[t] - S.INS2[t] + 1) : 0);
      const ins = [];
      while (ins.length < n) { const s = prev[rnd(prev.length)]; if (!ins.includes(s)) ins.push(s); }
      parts.push(P(t, x, y, t + x + y, ins));
    }
    for (let y = 0; y < 3; y++) parts.push(P('load', 5, y, 'L' + y, [parts.length - 3 - y + y]));
    const rig = S.sanitize2({ v: 2, title: 'R' + k, story: 's', cols: 6, rows: 3, parts, fault: null, inspect: 1 });
    if (!rig) continue;
    made++;
    const C = S.compile(rig), n = rig.parts.length;
    let bad = 0;
    for (const h of [{ p: -1, m: -1, sig: C.healthy }].concat(C.hyps.filter(h => !h.none))) for (let cfg = 0; cfg < C.nCfg; cfg++) {
      const v = simulate(rig, cfg, h.p, h.m);
      for (let i = 0; i < n; i++) if (h.sig[cfg * n + i] !== v[i]) bad++;
    }
    if (bad) ok(false, 'random board ' + k + ': ' + bad + ' cells differ');
    // the level engine's table for the same rig
    const T = L.compile(L.fromRig(rig), { engine: 'tree' });
    if (T.hyps.length !== C.hyps.filter(h => !h.none).length) ok(false, 'random board ' + k + ': the level engine has ' + T.hyps.length + ' hypotheses, the board engine ' + C.hyps.length);
  }
  ok(made >= 140, made + ' random logic boards agree with the model, in both engines (' + (Date.now() - t0) + ' ms)');
})();

/* ---------- timing ---------- */
(function () {
  const parts = [P('supply', 0, 0, 'S')];
  for (let y = 0; y < 6; y++) parts.push(P('switch', 1, y, 'W' + y, [0], { on: 1 }));
  parts.push(P('and', 2, 0, 'A', [1, 2, 3, 4]), P('nor', 2, 1, 'B', [3, 4, 5, 6]), P('vote', 2, 2, 'C', [1, 5, 6]), P('sel', 3, 0, 'D', [7, 8, 9]), P('xor', 3, 1, 'E', [8, 9]), P('load', 4, 0, 'L1', [10]), P('load', 4, 1, 'L2', [11]));
  const rig = S.sanitize2({ v: 2, title: 'Wide', story: 's', cols: 5, rows: 6, parts, fault: [7, D3] });
  const t0 = Date.now(), v = S.validate(rig), ms = Date.now() - t0;
  ok(!!rig && (v.ok || v.errors.length > 0) && ms < 1500, 'six switches and wide gates validate in ' + ms + ' ms (ok ' + v.ok + ', par ' + v.par + ')');
})();

console.log('signal logic: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
