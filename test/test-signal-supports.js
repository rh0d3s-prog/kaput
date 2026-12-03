/* Supports (see SUPPORTS in src/signal.js): a part that also needs power, an enable or a clock. The rule is checked
   against a model written here on every pair of codes and on random boards, in both engines; a rig without supports
   is untouched; refusals, the share code, the input faults of a gate with supports. */
'use strict';
const S = require('../src/signal.js'), L = require('../src/levels.js');
let checks = 0, fails = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }
const lv = c => c >> 3, sh = c => c & 7, mk = (l, s) => (l <= 0 ? 0 : l * 8 + s);
function P(t, x, y, n, i, o) { return Object.assign({ t, x, y, n, i: i || [] }, o || {}); }

/* ---------- the constants ---------- */
ok(S.SUPPORT_KINDS.join() === 'power,enable,clock' && S.MAX_SUPPORTS === 3, 'three kinds of support, at most three on a part');
ok(S.nSup({ i: [0, 1], u: [0] }) === 1 && S.mainIns({ i: [0, 1], u: [0] }) === 1 && S.mainIns({ i: [0, 1] }) === 2 && S.nSup({}) === 0 && S.mainIns(null) === 0, 'mainIns leaves the supports out');

/* ---------- the rule, against a model ---------- */
function mGate(o, s, u) {
  if (o === 0 || s.some(x => x === 0)) return 0;
  const power = s.filter((x, k) => u[k] === 0).map(lv);
  return mk(Math.min(lv(o), ...power), sh(o));
}
let cases = 0, bad = 0;
for (const o of S.CODES) for (const a of S.CODES) for (const b of S.CODES) for (const u of [[0], [1], [2], [0, 1], [1, 0], [0, 0], [2, 1]]) {
  const s = u.length === 1 ? [a] : [a, b];
  cases++;
  if (S.gate(o, s, u) !== mGate(o, s, u)) bad++;
}
ok(bad === 0 && cases > 30000, 'gate() is the model on ' + cases + ' cases');
ok(S.gate(16, [0], [0]) === 0 && S.gate(16, [0], [1]) === 0 && S.gate(16, [0], [2]) === 0, 'any missing support gives none');
ok(S.gate(16, [8], [0]) === 8 && S.gate(17, [8], [0]) === 9 && S.gate(16, [24], [0]) === 16, 'a weak supply gives a weak output with its shape; a high supply does not raise it');
ok(S.gate(16, [8], [1]) === 16 && S.gate(16, [9], [2]) === 16 && S.gate(16, [19], [0]) === 16, 'an enable or a clock only has to be present; a supply passes no shape');
ok(S.gate(0, [16], [0]) === 0, 'nothing in, nothing out');

/* ---------- boards ---------- */
// A controller needs its signal, power and an enable; the lamp needs its feed and power.
const board = { v: 2, title: 'Pump controller', story: 'The pump will not run.', cols: 5, rows: 3, fault: [3, 0], parts: [
  P('supply', 0, 0, 'Rail'), P('supply', 0, 2, 'Sensor feed'), P('switch', 1, 0, 'Isolator', [0], { on: 1 }), P('wire', 1, 1, 'Enable lead', [0]),
  P('switch', 1, 2, 'Float', [1], { on: 1 }), P('buffer', 2, 1, 'Controller', [4, 2, 3], { u: ['power', 'enable'] }),
  P('and', 3, 1, 'Run relay', [5, 4, 2], { u: [0] }), P('load', 4, 1, 'Pump', [6]), P('load', 2, 0, 'Rail lamp', [2])] };
function simulate(rig, cfg, fp, fm) {
  const Pp = rig.parts, n = Pp.length, v = new Array(n).fill(0);
  const order = Pp.map((_, i) => i).sort((a, b) => (Pp[a].x - Pp[b].x) || (a - b));
  const sws = Pp.map((p, i) => (p.t === 'switch' ? i : -1)).filter(i => i >= 0);
  const mode = fm >= 0 ? S.MODES[fm] : null, dragged = mode === 'short' && Pp[fp].i.length ? Pp[fp].i[0] : -1;
  for (const i of order) {
    const p = Pp[i], u = p.u || [], nm = p.i.length - u.length, c = p.i.slice(0, nm).map(s => v[s]), s = p.i.slice(nm).map(x => v[x]), mine = i === fp;
    const on = p.t === 'switch' ? (cfg >> sws.indexOf(i)) & 1 : 0;
    let out = S.xferN(p.t, c, on, p.t === 'limit' ? (p.max || 2) - (mine && mode === 'trips' ? 1 : 0) : undefined, mine ? fm : -1);
    if (mine) out = S.hurt(fm, out);
    if (u.length) out = mGate(out, s, u);
    if (i === dragged) out = S.drag(out);
    v[i] = out;
  }
  return v;
}
function agree(rig, name) {
  const C = S.compile(rig), n = rig.parts.length;
  let wrong = 0;
  const all = [{ p: -1, m: -1, sig: C.healthy }].concat(C.hyps.filter(h => !h.none));
  for (const h of all) for (let cfg = 0; cfg < C.nCfg; cfg++) { const v = simulate(rig, cfg, h.p, h.m); for (let i = 0; i < n; i++) if (h.sig[cfg * n + i] !== v[i]) wrong++; }
  if (wrong || name) ok(wrong === 0, (name || 'a board') + ': the engine table is the model table (' + all.length + ' hypotheses)');
  return C;
}
(function () {
  const rig = S.sanitize2(board);
  ok(!!rig && JSON.stringify(rig.parts[5].u) === '[0,1]' && JSON.stringify(rig.parts[6].u) === '[0]', 'sanitize2 keeps supports as kind indexes, by name or number');
  const v = S.validate(rig);
  ok(v.ok && v.par >= 1, 'the board is valid, par ' + v.par + ' ' + JSON.stringify(v.errors || []));
  const C = agree(rig, 'pump controller'), n = rig.parts.length, at = (cfg, i) => C.healthy[cfg * n + i];
  ok(at(C.cfg0, 7) === 16, 'healthy and all on: the pump runs');
  const isoBit = 1, floatBit = 2;                         // switches in index order: Isolator, Float
  ok(at(C.cfg0 & ~isoBit, 5) === 0 && at(C.cfg0 & ~isoBit, 7) === 0, 'with the isolator off the controller has no power and gives nothing');
  ok(at(C.cfg0 & ~floatBit, 5) === 0, 'with the float off the controller has no signal');
  // a stuck controller needs power to be stuck on
  const stuck = C.hyps[C.hi[5 * S.HKEY + 1]];
  ok(stuck && stuck.sig[(C.cfg0 & ~floatBit) * n + 5] === 16 && stuck.sig[(C.cfg0 & ~isoBit) * n + 5] === 0, 'a stuck part is on without its signal, and off without its power');
  // a weak rail weakens what it powers
  const weakRail = C.hyps[C.hi[0 * S.HKEY + 2]];
  ok(weakRail && weakRail.sig[C.cfg0 * n + 5] === 8 && weakRail.sig[C.cfg0 * n + 7] === 8, 'a weak supply gives a weak controller and a weak pump');
  // the gate with a support: two ordinary inputs, so it can ignore the first or the second, never a third
  ok(S.modesFor('and', rig, S.mainIns(rig.parts[6])).join() === '0,1' && S.mainIns(rig.parts[6]) === 2 && !S.logic(rig), 'a two-input AND with a support is still a plain AND: supports do not make a logic rig');
  const lr = S.sanitize2(Object.assign(JSON.parse(JSON.stringify(board)), { modes3: 1 }));
  ok(S.modesFor('and', lr, S.mainIns(lr.parts[6])).join() === '0,1,11,12,15' && S.compile(lr).hyps.every(h => h.m !== 13), 'with modes3 it can ignore either ordinary input, and never its support');
  // share code
  const code = S.encode2(rig), back = S.decode2(code);
  ok(back && JSON.stringify(S.sanitize2(back)) === JSON.stringify(rig) && S.encode2(S.sanitize2(back)) === code, 'the share code carries the supports both ways');
  ok(JSON.parse(Buffer.from(code.slice(5), 'base64url').toString()).length === 15, 'in a fifteenth element');
  // the level engine
  const tv = L.validate(L.fromRig(rig), { engine: 'tree' });
  ok(tv.ok && tv.par === v.par, 'the level engine gives the same par (' + tv.par + ')');
  // the par line proves it
  const G = S.newGame(v.C);
  for (const a of v.line) S.act(G, a);
  const sure = S.sure(G);
  if (sure) S.act(G, { k: 'fix', p: sure.p, mode: sure.mode });
  ok(G.solved && G.verdict === 'proven' && G.tests <= v.par, 'the par line proves it (' + G.tests + ', par ' + v.par + ')');
  // a module: a part outside fed only through a support makes its feeder a port
  const withMod = S.sanitize2(Object.assign(JSON.parse(JSON.stringify(board)), { modules: [{ id: 'psu', name: 'Power unit', line: 'The rail and its isolator.', parts: [0, 2] }] }));
  ok(S.ports(withMod, 0).indexOf(2) >= 0, 'a part that feeds a support outside its module is a port of the module');
})();

/* ---------- refusals ---------- */
function bad2(change, re, msg) {
  const r = JSON.parse(JSON.stringify(board)); change(r);
  const s = S.sanitize2(r);
  if (!s) { ok(re === null, msg + ' (sanitize refuses)'); return; }
  const v = S.validate(s);
  ok(!v.ok && re !== null && v.errors.some(e => re.test(e)), msg + ': ' + JSON.stringify(v.errors));
}
bad2(r => { r.parts[5].u = ['power', 'enable', 'clock', 'power']; }, null, 'four supports');
bad2(r => { r.parts[5].u = ['steam']; }, null, 'an unknown kind');
bad2(r => { r.parts[5].u = 'power'; }, null, 'supports that are not a list');
bad2(r => { r.parts[5].i = [4, 2, 2]; }, /support wired to a part that already feeds it/, 'the same feed as support twice');
bad2(r => { r.parts[5].i = [2, 3]; }, /needs one input wire/, 'supports only, no ordinary input');
bad2(r => { r.parts[5].i = [4, 6, 3]; }, null, 'a support from a part to its right');
bad2(r => { r.parts[0].i = [1]; r.parts[0].u = [0]; }, null, 'a supply with a support');
ok(!S.validate({ parts: [P('supply', 0, 0, 'A'), P('supply', 1, 0, 'B', [0], { u: [0] }), P('load', 2, 0, 'L', [1])], fault: null }).ok, 'validate refuses a supply with a support too');
ok(S.sanitize2(board).parts.filter(p => p.u).length === 2 && S.sanitize2(Object.assign(JSON.parse(JSON.stringify(board)), {})).parts[0].u === undefined, 'u is kept only on parts that set it');

/* ---------- a rig without supports is untouched ---------- */
(function () {
  const old = S.sanitize2({ v: 2, title: 'Old', story: 's', cols: 4, rows: 2, fault: [3, 0], parts: [
    P('supply', 0, 0, 'A'), P('supply', 0, 1, 'B'), P('switch', 1, 1, 'Sw', [1], { on: 1 }), P('and', 2, 0, 'Relay', [0, 2]), P('load', 3, 0, 'Lamp', [3])] });
  ok(old.parts.every(p => p.u === undefined), 'no part gains a u field');
  ok(JSON.parse(Buffer.from(S.encode2(old).slice(5), 'base64url').toString()).length === 8, 'and its code has no extra element');
  agree(old, 'an old board');
})();

/* ---------- random boards, both engines ---------- */
(function () {
  let seed = 4242;
  const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const MID = ['wire', 'buffer', 'not', 'and', 'or', 'nand', 'xor', 'sel', 'regulator', 'fuse', 'filter', 'sensor'];
  let made = 0, withSup = 0;
  for (let k = 0; k < 150; k++) {
    const parts = [P('supply', 0, 0, 'S0'), P('supply', 0, 1, 'S1'), P('clock', 0, 2, 'Ck'), P('switch', 1, 0, 'W0', [0], { on: rnd(2) }), P('switch', 1, 1, 'W1', [1], { on: rnd(2) }), P('switch', 1, 2, 'W2', [2], { on: rnd(2) })];
    for (let x = 2; x <= 4; x++) for (let y = 0; y < 3; y++) {
      const t = MID[rnd(MID.length)], prev = parts.map((p, i) => i).filter(i => parts[i].x < x);
      const n = S.INS2[t] + (S.INSMAX[t] > S.INS2[t] ? rnd(S.INSMAX[t] - S.INS2[t] + 1) : 0), ns = rnd(3), ins = [], u = [];
      while (ins.length < n + ns) { const s = prev[rnd(prev.length)]; if (!ins.includes(s)) ins.push(s); }
      for (let q = 0; q < ns; q++) u.push(rnd(3));
      parts.push(P(t, x, y, t + x + y, ins, ns ? { u } : {}));
    }
    for (let y = 0; y < 3; y++) parts.push(P('load', 5, y, 'L' + y, [parts.length - 3], y === 0 ? { u: [0], i: [parts.length - 3, 3] } : {}));
    const rig = S.sanitize2({ v: 2, title: 'R' + k, story: 's', cols: 6, rows: 3, parts, fault: null, inspect: 1 });
    if (!rig) continue;
    made++; if (rig.parts.some(p => p.u)) withSup++;
    const C = agree(rig, '');
    const T = L.compile(L.fromRig(rig), { engine: 'tree' });
    let diff = T.hyps.length !== C.hyps.filter(h => !h.none).length ? 1 : 0;
    if (!diff) for (let h = 0; h < T.hyps.length && !diff; h++) { const a = T.hyps[h], b = C.hyps[C.hi[a.p * S.HKEY + a.m]]; if (!b) { diff = 1; break; } for (let z = 0; z < b.sig.length; z++) if (a.sig[z] !== b.sig[z]) { diff = 1; break; } }
    if (diff) ok(false, 'random board ' + k + ': the level engine and the board engine differ');
  }
  ok(made >= 140 && withSup >= 120, made + ' random boards (' + withSup + ' with supports) agree with the model, in both engines');
})();

console.log('signal supports: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
