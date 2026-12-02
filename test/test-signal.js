/* The signal engine (src/signal.js): transfers, faults, the short spill-over, modules, tools, observation, replay,
   share codes against hostile input, and the generator's determinism, fairness and speed. */
'use strict';
const S = require('../src/signal.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 25) console.log('  FAIL: ' + msg); } }
const N = S.SIG(2, 0), CK = S.SIG(2, 1);

/* ---------- signals ---------- */
ok(S.CODES.length === 19, 'there are 19 signal codes');
for (let s = 0; s < 6; s++) ok(S.SIG(0, s) === 0, 'level 0 normalises to shape 0');
ok(S.SIG(1, 3) === 11 && S.lvl(11) === 1 && S.shp(11) === 3, 'code = level * 8 + shape');
ok(S.sigName(S.SIG(1, 3)) === 'weak, noisy' && S.sigName(0) === 'none', 'signal names in plain words');
ok(S.LEVELS.length === 4 && S.SHAPES.length === 6, 'level and shape name lists');

/* ---------- transfers, exhaustively, against the rules written out again ---------- */
const order = [0, 1, 5, 2, 3, 4];   // steady < clock < slow < rounded < noisy < gappy
const worse = (a, b) => order.indexOf(a) >= order.indexOf(b) ? a : b;
const L = c => c >> 3, H = c => c & 7, mk = (l, s) => l <= 0 ? 0 : l * 8 + s;
function want(t, a, b, on) {
  switch (t) {
    case 'supply': return N;
    case 'clock': return CK;
    case 'wire': case 'fuse': case 'load': case 'meter': return a;
    case 'switch': return on ? a : 0;
    case 'regulator': return a === 0 ? 0 : mk(2, H(a) === 3 ? 0 : H(a));
    case 'buffer': return a === 0 ? 0 : mk(2, H(a));
    case 'filter': return a === 0 ? 0 : H(a) === 3 ? mk(L(a), 0) : H(a) === 1 ? mk(L(a), 2) : a;
    case 'divider': return a === 0 ? 0 : (H(a) === 1 || H(a) === 2) ? mk(L(a), 5) : a;
    case 'and': {
      if (!a || !b) return 0;
      const l = Math.min(L(a), L(b));
      if (H(a) === 0 && H(b) !== 0) return mk(l, H(b));
      if (H(b) === 0 && H(a) !== 0) return mk(l, H(a));
      return mk(l, worse(H(a), H(b)));
    }
    case 'or': {
      if (!a && !b) return 0;
      if (L(a) !== L(b)) return L(a) > L(b) ? a : b;
      return mk(L(a), worse(H(a), H(b)));
    }
    case 'not': return a ? 0 : N;
  }
}
let xferChecks = 0;
const OLD_T = S.TYPES2.slice(0, S.OLD_TYPES);   // the first version's types; the appended ones are tested in test-signal2.js
for (const t of OLD_T) {
  ok(S.PARTS2[t] && typeof S.PARTS2[t].line === 'string' && S.PARTS2[t].line.length > 10 && S.PARTS2[t].ins === S.INS2[t], t + ' has a manual entry');
  for (const a of S.CODES) for (const b of S.CODES) for (const on of [0, 1]) {
    const got = S.xfer(t, a, b, on), w = want(t, a, b, on);
    xferChecks++;
    if (got !== w) ok(false, t + '(' + S.sigName(a) + ', ' + S.sigName(b) + ', ' + on + ') gave ' + S.sigName(got) + ', rules say ' + S.sigName(w));
    if (S.CODES.indexOf(got) < 0) ok(false, t + ' produced a code that is not a signal: ' + got);
  }
}
ok(xferChecks === 14 * 19 * 19 * 2, 'every transfer checked over every input code (' + xferChecks + ')');
ok(S.xfer('and', N, CK, 0) === CK && S.xfer('and', S.SIG(1, 0), CK, 0) === S.SIG(1, 1), 'a steady input gates a clock at the lower level');
ok(S.xfer('or', S.SIG(1, 1), N, 0) === N && S.xfer('or', S.SIG(2, 3), S.SIG(2, 4), 0) === S.SIG(2, 4), 'or: higher level wins, a tie takes the worse shape');

/* ---------- fault modes: the table and the effect of each on each type ---------- */
const table = { dead: S.TYPES2, stuck: ['switch', 'buffer', 'regulator', 'and', 'or', 'not', 'divider'], weak: ['supply', 'clock', 'wire', 'regulator', 'buffer'],
  noisy: ['supply', 'regulator', 'filter', 'wire'], gappy: ['wire', 'switch', 'fuse'], rounded: ['buffer', 'wire', 'filter'], slow: ['clock'],
  short: ['load', 'buffer', 'regulator', 'filter', 'wire'] };
for (let m = 0; m < S.OLD_MODES; m++) for (const t of OLD_T) ok(S.modeOk(t, m) === table[S.MODES[m]].includes(t), S.MODES[m] + ' on ' + t + ' validity');
function hurtWant(mode, o) {
  switch (mode) {
    case 'dead': case 'short': return 0;
    case 'stuck': return N;
    case 'weak': return o ? mk(Math.max(1, L(o) - 1), H(o)) : 0;
    case 'noisy': return o ? mk(L(o), 3) : 0;
    case 'gappy': return o ? mk(L(o), 4) : 0;
    case 'rounded': return H(o) === 1 ? mk(L(o), 2) : o;
    case 'slow': return H(o) === 1 ? mk(L(o), 5) : o;
  }
}
for (let m = 0; m < 8; m++) for (const c of S.CODES) ok(S.hurt(m, c) === hurtWant(S.MODES[m], c), S.MODES[m] + ' applied to ' + S.sigName(c));
for (const c of S.CODES) ok(S.drag(c) === (L(c) <= 1 ? 0 : mk(L(c) - 1, H(c))), 'drag of ' + S.sigName(c));
// In a rig: each type fed by a supply and a clock (both inputs for gates), each valid mode, checked at the part and its load.
let faultRigs = 0;
for (const t of OLD_T) {
  for (const feed of [N, CK]) {
    const parts = [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'clock', x: 0, y: 1, n: 'K', i: [] }];
    let X;
    if (t === 'supply' || t === 'clock') { parts.push({ t: t, x: 1, y: 0, n: 'X', i: [] }); X = 2; }
    else if (S.INS2[t] === 2) { parts.push({ t: t, x: 1, y: 0, n: 'X', i: [0, 1] }); X = 2; }
    else { parts.push({ t: t, x: 1, y: 0, n: 'X', i: [feed === N ? 0 : 1], on: 1 }); X = 2; }
    const isOut = t === 'load' || t === 'meter';
    parts.push({ t: 'wire', x: 1, y: 1, n: 'Sib', i: [parts[X].i[0] !== undefined ? parts[X].i[0] : 0] });
    parts.push({ t: 'load', x: 2, y: 1, n: 'LS', i: [3] });
    if (!isOut) parts.push({ t: 'load', x: 2, y: 0, n: 'LX', i: [X] });
    parts.push({ t: 'load', x: 3, y: 2, n: 'LK', i: [1] });
    const rig = { parts };
    const healthyX = S.compile(rig).healthy[1 * parts.length + X];   // switch is index 2 when t is switch; cfg 1 = ON
    for (const m of S.modesFor(t)) {
      rig.fault = [X, m];
      const C = S.compile(rig);
      const cfg = C.sw.length ? 1 : 0, row = Array.from(C.sim(cfg, X, m));
      const inX = t === 'switch' ? row[parts[X].i[0]] : null;
      const healthyOut = C.healthy[cfg * parts.length + X];
      if (S.MODES[m] === 'short') {
        const src = parts[X].i[0], h0 = C.healthy[cfg * parts.length + src];
        ok(row[X] === 0 && row[src] === S.drag(h0) && row[3] === S.drag(h0), 'short on ' + t + ' gives none and drags its feeder for the sibling too');
      } else ok(row[X] === S.hurt(m, healthyOut), S.MODES[m] + ' on ' + t + ' fed ' + S.sigName(feed) + ': ' + S.sigName(row[X]));
      faultRigs++;
      void inX; void healthyX;
    }
  }
}
ok(faultRigs > 60, 'every mode on every type it is valid for, in a rig (' + faultRigs + ')');

/* ---------- the short spill-over ---------- */
{
  const rig = { title: 'Spill', parts: [
    { t: 'supply', x: 0, y: 0, n: 'Supply', i: [] }, { t: 'wire', x: 1, y: 0, n: 'Feed', i: [0] },
    { t: 'wire', x: 2, y: 0, n: 'Branch A', i: [1] }, { t: 'wire', x: 2, y: 1, n: 'Branch B', i: [1] },
    { t: 'load', x: 3, y: 0, n: 'Motor', i: [2] }, { t: 'load', x: 3, y: 1, n: 'Lamp', i: [3] }], fault: [2, 7] };
  const C = S.compile(rig), G = S.newGame(C), r = S.readings(G);
  ok(r.free.find(x => x.p === 4).coarse === 0, 'the shorted branch shows none on its motor');
  ok(r.free.find(x => x.p === 5).coarse === S.coarse(S.SIG(1, 0)), 'the sibling lamp reads weak: the short made it look faulty');
  const st = S.doTest(G, { k: 'meter', p: 1 });
  ok(st && st.val === 1 && st.exp === 2, 'a meter on the shared node reads weak where the manual says normal');
  ok(G.H.some(h => C.hyps[h].p === 2 && C.hyps[h].m === 7), 'the short is still a suspect');
  ok(!G.H.some(h => C.hyps[h].p === 3 && C.hyps[h].m === 2), 'the sibling being weak by itself is ruled out by the dragged feed');
  // Shorted straight off a supply: the supply itself becomes weak.
  const rig2 = { parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'buffer', x: 1, y: 0, n: 'D', i: [0] }, { t: 'wire', x: 1, y: 1, n: 'W', i: [0] },
    { t: 'load', x: 2, y: 0, n: 'L1', i: [1] }, { t: 'load', x: 2, y: 1, n: 'L2', i: [2] }], fault: [1, 7] };
  const row = S.compile(rig2).sim(0, 1, 7);
  ok(row[0] === S.SIG(1, 0) && row[2] === S.SIG(1, 0) && row[4] === S.SIG(1, 0) && row[1] === 0, 'a shorted driver drags its supply to weak');
}

/* ---------- modules: ports, closed rules, open, swap ---------- */
const modRig = { title: 'Boards', parts: [
  { t: 'supply', x: 0, y: 0, n: 'Supply', i: [] },            // 0
  { t: 'switch', x: 1, y: 0, n: 'Switch A', i: [0], on: 1 },   // 1
  { t: 'wire', x: 2, y: 0, n: 'In', i: [1] },                  // 2  module
  { t: 'buffer', x: 3, y: 0, n: 'Driver', i: [2] },            // 3  module (interior)
  { t: 'wire', x: 4, y: 0, n: 'Out', i: [3] },                 // 4  module port (feeds outside)
  { t: 'wire', x: 3, y: 1, n: 'Tap', i: [2] },                 // 5  module interior
  { t: 'meter', x: 4, y: 1, n: 'Gauge', i: [5] },              // 6  module port (a meter)
  { t: 'load', x: 5, y: 0, n: 'Motor', i: [4] }],              // 7
  modules: [{ id: 'M1', name: 'Driver card', line: 'Drives the motor.', parts: [2, 3, 4, 5, 6] }], fault: [3, 0] };
{
  ok(JSON.stringify(S.ports(modRig, 0)) === '[4,6]', 'ports: a part feeding outside and a meter (' + JSON.stringify(S.ports(modRig, 0)) + ')');
  const v = S.validate(modRig);
  ok(v.ok, 'the module rig is fair: ' + v.errors.join(' '));
  const C = v.C, G = S.newGame(C);
  ok(S.doTest(G, { k: 'meter', p: 3 }) === null && S.doTest(G, { k: 'scope', p: 5 }) === null, 'a closed module\'s interior cannot be probed');
  ok(S.doFix(G, { k: 'fix', p: 3, mode: 'dead' }) === null, 'nor fixed');
  ok(!S.canProbe(G, 3) && S.canProbe(G, 4) && !S.canFix(G, 4), 'ports can be probed while closed, but not fixed');
  const t0 = G.tests, op = S.doTest(G, { k: 'open', m: 0 });
  ok(op && G.tests === t0 + 1 && op.before === op.after, 'opening costs one and reveals nothing by itself');
  ok(S.doTest(G, { k: 'open', m: 0 }) === null, 'a module opens once');
  ok(S.doTest(G, { k: 'meter', p: 3 }) !== null, 'after opening, the interior can be probed');
  // Swap: inside is a module-level repair, outside is a wrong fix.
  const G2 = S.newGame(C), sw = S.doSwap(G2, { k: 'swap', m: 0 });
  ok(sw.ok && G2.solved && G2.verdict === 'repaired' && S.score(G2) === S.SWAP_PENALTY, 'swapping the board with the fault: repaired, penalty ' + S.SWAP_PENALTY);
  const rigOut = JSON.parse(JSON.stringify(modRig)); rigOut.fault = [0, 2];
  const v3 = S.validate(rigOut);
  ok(v3.ok, 'weak supply on the module rig is fair: ' + v3.errors.join(' '));
  const G3 = S.newGame(v3.C), sw3 = S.doSwap(G3, { k: 'swap', m: 0 });
  ok(!sw3.ok && G3.wrong === 1 && S.score(G3) === S.WRONG_COST && !G3.H.some(h => v3.C.hyps[h].p >= 2 && v3.C.hyps[h].p <= 6), 'a wrong swap costs a wrong fix and clears the board');
  ok(S.doSwap(G3, { k: 'swap', m: 5 }) === null && S.doSwap(G3, { k: 'swap', m: -1 }) === null, 'swap refuses a module that does not exist');
}

/* ---------- tools, costs, coarse vs meter vs scope ---------- */
{
  const rig = { parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'wire', x: 1, y: 0, n: 'W', i: [0], b: 1 }, { t: 'wire', x: 2, y: 0, n: 'V', i: [1] },
    { t: 'wire', x: 2, y: 1, n: 'Sealed', i: [1], s: 1 }, { t: 'load', x: 3, y: 0, n: 'L', i: [2] }, { t: 'load', x: 3, y: 1, n: 'L2', i: [3] }], fault: [2, 3] };
  const C = S.compile(rig), G = S.newGame(C);
  ok(S.readings(G).free.find(x => x.p === 4).coarse === S.coarse(S.SIG(2, 3)) && S.coarse(S.SIG(2, 3)) === 5, 'coarse: a noisy normal signal shows as normal, flickering');
  const m = S.doTest(G, { k: 'meter', p: 2 });
  ok(m.c === 1 && m.val === 2, 'meter: cost 1, level only');
  const sc = S.doTest(G, { k: 'scope', p: 2 });
  ok(sc.c === 2 && sc.val === S.SIG(2, 3), 'scope: cost 2, level and shape, also after a meter');
  ok(S.doTest(G, { k: 'meter', p: 2 }) === null && S.doTest(G, { k: 'scope', p: 2 }) === null, 'a scoped point needs no more probing');
  const b = S.doTest(G, { k: 'meter', p: 1 }), b2 = S.doTest(G, { k: 'scope', p: 1 });
  ok(b.c === 2 && b2.c === 3, 'buried: one more for either tool');
  ok(S.doTest(G, { k: 'meter', p: 3 }) === null, 'sealed parts cannot be probed');
  ok(G.tests === 1 + 2 + 2 + 3, 'tests add up (' + G.tests + ')');
  const r = S.readings(G);
  ok(r.scope.length === 2 && r.meter.length === 0 && r.free.length === 2, 'readings stay visible; a scoped point is listed as scoped');
  ok(S.doTest(G, { k: 'flip', p: 1 }) === null && S.doTest(G, { k: 'warp', p: 1 }) === null && S.doTest(G, { k: 'meter', p: 99 }) === null, 'bad actions are refused');
  // Fix verdicts on this rig: the noisy wire V. Every other hypothesis is out after the scope.
  const Gp = S.replay(C, [{ k: 'scope', p: 2 }]);
  ok(Gp.H.length === 1, 'one hypothesis left after the scope (' + Gp.H.length + ')');
  ok(S.doFix(Gp, { k: 'fix', p: 2, mode: 'slow' }) === null, 'a mode the part cannot have is refused');
  const f = S.doFix(Gp, { k: 'fix', p: 2, mode: 'noisy' });
  ok(f.ok && f.proven && Gp.verdict === 'proven', 'right part, right mode, nothing else standing: proven');
  const Gm = S.replay(C, [{ k: 'scope', p: 2 }]), fm = S.doFix(Gm, { k: 'fix', p: 2, mode: 'dead' });
  ok(fm.ok && !fm.rightMode && Gm.verdict === 'misdiagnosed' && !Gm.proven, 'right part, wrong mode: right part, wrong diagnosis');
  const Gh = S.newGame(C), fh = S.doFix(Gh, { k: 'fix', p: 2, mode: 3 });
  ok(fh.ok && Gh.verdict === 'hunch', 'right answer with others standing: a hunch (' + Gh.verdict + ')');
  const Gw = S.newGame(C);
  [0, 4, 5].forEach(p => S.doFix(Gw, { k: 'fix', p, mode: 'dead' }));
  ok(Gw.failed && Gw.wrong === 3 && S.score(Gw) === Gw.tests + 9, 'three wrong fixes end the case');
}
// Right part, mode unproven: a fuse that is dead or gappy, told apart only by the scope.
{
  const rig = { parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'switch', x: 1, y: 0, n: 'A', i: [0], on: 1 }, { t: 'wire', x: 2, y: 0, n: 'W', i: [1] },
    { t: 'load', x: 3, y: 0, n: 'L', i: [2] }], fault: [2, 4] };
  const C = S.compile(rig), G = S.replay(C, [{ k: 'scope', p: 1 }]);
  const left = S.hypsLeft(G);
  ok(left.length >= 2 && left.every(h => h.p === 2), 'only the wire is left, in more than one mode (' + JSON.stringify(left) + ')');
  const f = S.doFix(G, { k: 'fix', p: 2, mode: 'gappy' });
  ok(f.ok && f.modeUnproven && G.verdict === 'hunch', 'right part, mode unproven');
}

/* ---------- expected readings and the manual ---------- */
{
  const ex = S.expected(modRig);
  ok(ex.settings.length === 2 && ex.switches[0] === 1, 'expected: every switch setting');
  ok(ex.settings[1].codes[7] === N && ex.settings[0].codes[7] === 0 && ex.settings[1].start, 'expected: the motor gets normal steady with the switch ON, none with it OFF');
  ok(ex.points.length === 8, 'expected: every unsealed part is a test point');
  const man = S.manual(modRig);
  ok(man.title === 'Boards' && man.modules[0].name === 'Driver card' && man.modules[0].ports.length === 2, 'manual: modules with names, lines and ports');
  ok(man.parts[3].typeName === 'Driver' && man.parts[3].typeLine === S.PARTS2.buffer.line && man.parts[3].expectedName === 'normal, steady' && man.parts[3].module === 0, 'manual: parts with type lines and expected readings');
}

/* ---------- replay determinism and random play sanity ---------- */
{
  const R = S.rng(77);
  for (let s = 0; s < 25; s++) {
    const rig = S.generate2(500 + s, s % 3), v = S.validate(rig), C = v.C, G = S.newGame(C);
    for (let k = 0; k < 30 && !G.solved && !G.failed; k++) {
      const acts = S.listActions(C, { cfg: G.cfg, met: G.met, sco: G.sco, opn: G.opn });
      if (R() < 0.1) { const p = Math.floor(R() * C.n); S.act(G, { k: 'fix', p, mode: S.modesFor(rig.parts[p].t)[0] }); }
      else if (R() < 0.1) S.act(G, { k: 'hint' });
      else S.act(G, acts[Math.floor(R() * acts.length)]);
      if (!G.solved && !G.failed) ok(G.H.indexOf(C.trueH) >= 0, 'the truth is never removed');
      const sg = S.suggest(G);
      if (sg && sg.k !== 'fix') ok(S.listActions(C, { cfg: G.cfg, met: G.met, sco: G.sco, opn: G.opn }).some(a => a.k === sg.k && a.p === sg.p && a.m === sg.m), 'a suggestion is an available action');
    }
    const G2 = S.replay(C, G.actions);
    ok(JSON.stringify([G2.H, G2.tests, G2.wrong, G2.verdict, G2.steps]) === JSON.stringify([G.H, G.tests, G.wrong, G.verdict, G.steps]), 'replay reproduces the case exactly (seed ' + (500 + s) + ')');
    // The par line, played on the true fault, ends with exactly one hypothesis that can be fixed.
    const Gl = S.replay(C, v.line);
    ok(Gl.H.length === 1 && Gl.H[0] === C.trueH && S.canFix(Gl, C.hyps[C.trueH].p) && (Gl.tests <= v.par || !v.exact), 'the par line proves the fault within par (' + Gl.tests + ' vs ' + v.par + ')');
  }
}

/* ---------- sanitize, encode, decode ---------- */
{
  for (let s = 0; s < 60; s++) {
    const rig = S.generate2(s * 7 + 3, s % 3), code = S.encode2(rig), back = S.decode2(code);
    ok(back && code.indexOf('KSG1.') === 0, 'a code decodes');
    ok(back && S.encode2(back) === code, 'round trip is exact (seed ' + s + ')');
    ok(back && JSON.stringify(back) === JSON.stringify(S.sanitize2(rig)), 'decode equals sanitize');
    ok(back && JSON.stringify(back.fault) === JSON.stringify(rig.fault) && back.modules.length === rig.modules.length, 'fault and modules survive');
  }
  const good = JSON.parse(JSON.stringify(modRig));
  ok(S.sanitize2(good) !== null, 'the module rig sanitizes');
  const bad = [];
  const mut = f => { const r = JSON.parse(JSON.stringify(modRig)); f(r); return r; };
  bad.push(['unknown type', mut(r => { r.parts[3].t = 'flux'; })]);
  bad.push(['prototype type', mut(r => { r.parts[3].t = 'constructor'; })]);
  bad.push(['wired backwards', mut(r => { r.parts[2].i = [7]; })]);
  bad.push(['wired to itself', mut(r => { r.parts[2].i = [2]; })]);
  bad.push(['fed by a load', mut(r => { r.parts.push({ t: 'wire', x: 6, y: 0, i: [7] }); })]);
  bad.push(['too many inputs', mut(r => { r.parts[2].i = [1, 0]; })]);
  bad.push(['missing part index', mut(r => { r.parts[2].i = [40]; })]);
  bad.push(['fractional index', mut(r => { r.parts[2].i = [0.5]; })]);
  bad.push(['two parts in one cell', mut(r => { r.parts[5].y = 0; })]);
  bad.push(['off the grid', mut(r => { r.parts[7].x = 99; })]);
  bad.push(['modules overlap', mut(r => { r.modules.push({ id: 'M2', name: 'x', parts: [3] }); })]);
  bad.push(['module names a missing part', mut(r => { r.modules[0].parts.push(31); })]);
  bad.push(['module with no parts', mut(r => { r.modules[0].parts = []; })]);
  bad.push(['module is not an object', mut(r => { r.modules = ['x']; })]);
  bad.push(['modules not a list', mut(r => { r.modules = { 0: 1 }; })]);
  bad.push(['duplicate module ids', mut(r => { r.modules[0].parts = [2, 3]; r.modules.push({ id: 'M1', parts: [4] }); })]);
  bad.push(['too many modules', mut(r => { r.modules = []; for (let i = 0; i < 8; i++) r.modules.push({ id: 'a' + i, parts: [i] }); r.modules.push({ id: 'z', parts: [] }); })]);
  bad.push(['too many parts', mut(r => { for (let i = 0; i < 20; i++) r.parts.push({ t: 'supply', x: 7, y: i % 6 + (i > 5 ? 10 : 0), i: [] }); })]);
  bad.push(['parts not a list', mut(r => { r.parts = 'abc'; })]);
  bad.push(['inputs not a list', mut(r => { r.parts[2].i = '1'; })]);
  for (const [why, r] of bad) ok(S.sanitize2(r) === null, 'sanitize2 refuses: ' + why);
  ok(S.sanitize2(null) === null && S.sanitize2(5) === null && S.sanitize2({}) === null, 'sanitize2 refuses non-rigs');
  const junk = mut(r => { r.fault = [3, 'slow']; });
  ok(S.sanitize2(junk).fault === null, 'a mode the part cannot have becomes no fault');
  ok(S.sanitize2(mut(r => { r.fault = [3, 99]; })).fault === null && S.sanitize2(mut(r => { r.fault = [99, 0]; })).fault === null && S.sanitize2(mut(r => { r.fault = 'x'; })).fault === null, 'junk faults are dropped');
  ok(JSON.stringify(S.sanitize2(mut(r => { r.fault = [3, 'stuck']; })).fault) === '[3,1]', 'a mode may be given by name');
  const txt = S.sanitize2(mut(r => { r.title = 'A‮evil​name\u0007' + 'x'.repeat(80); r.parts[0].n = '<b>' + 'y'.repeat(40); r.modules[0].name = 5; r.modules[0].wings = [{ parts: [0] }]; r.parts[7].s = 1; r.parts[0].b = 1; r.parts[0].s = 1; }));
  ok(txt.title.indexOf('‮') < 0 && txt.title.indexOf('​') < 0 && txt.title.length <= S.LIMITS2.title, 'text is tidied and clipped');
  ok(txt.parts[0].n.length <= 16 && txt.modules[0].name === 'Module 1' && txt.modules[0].wings === undefined && txt.modules[0].sub === undefined, 'labels clipped, junk names replaced, unknown fields dropped');
  ok(S.sanitize2(mut(r => { r.modules[0].sub = [{ parts: [0] }]; })) === null, 'a module listing junk as inner modules is refused');
  ok(!txt.parts[7].s && txt.parts[0].s === 1 && !txt.parts[0].b, 'loads cannot be sealed, and sealed beats buried');
  ['', 'KSG1.', 'KSG1.!!!', 'KSG1.' + Buffer.from('[2]').toString('base64url'), 'KSG1.' + Buffer.from('{"a":1}').toString('base64url'),
    'KSG1.' + Buffer.from('[1,"t","s","a",0,0,[[99,0,0,"x",0]],[]]').toString('base64url'),
    'KSG1.' + Buffer.from('[1,"t","s","a",0,0,[[0,0,0,"x",0],[12,1,0,"l",0,0]],[["M","n","l",[0,0]]]]').toString('base64url'),
    'KPT1.abc', null, 42, {}, 'KSG1.' + 'A'.repeat(30000)].forEach(c => ok(S.decode2(c) === null, 'decode2 refuses ' + String(c).slice(0, 40)));
  const tiny = S.decode2('KSG1.' + Buffer.from('[1,"t","s","a",1,0,[[0,0,0,"x",0],[12,1,0,"l",0,0]],[]]').toString('base64url'));
  ok(tiny && tiny.parts.length === 2 && tiny.fault[0] === 1, 'decode2 reads a minimal code');
  // Random byte noise: never throws, and anything accepted is a clean rig.
  const R = S.rng(9);
  for (let i = 0; i < 300; i++) {
    const code = S.encode2(S.generate2(i % 20, i % 3));
    const arr = code.split(''), at = 5 + Math.floor(R() * (arr.length - 5));
    arr[at] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[Math.floor(R() * 64)];
    let got;
    try { got = S.decode2(arr.join('')); } catch (e) { got = 'threw'; }
    ok(got !== 'threw', 'decode2 never throws');
    if (got && got !== 'threw') ok(S.sanitize2(got) && JSON.stringify(S.sanitize2(got)) === JSON.stringify(got), 'anything decoded is already clean');
  }
  ok(S.validate({ parts: [] }).ok === false && S.validate(mut(r => { r.fault = null; })).ok === false, 'validate refuses rigs with no fault or parts');
  const unfair = { parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'wire', x: 1, y: 0, n: 'W1', i: [0], s: 1 }, { t: 'wire', x: 2, y: 0, n: 'W2', i: [1], s: 1 },
    { t: 'load', x: 3, y: 0, n: 'L', i: [2] }], fault: [1, 0] };
  const uv = S.validate(unfair);
  ok(!uv.ok && /could never be told apart/.test(uv.errors[0]) && /W1|W2|S/.test(uv.errors[0]), 'two sealed wires in a row are refused, naming them: ' + uv.errors[0]);
  const hiddenStart = JSON.parse(JSON.stringify(modRig)); hiddenStart.parts[1].on = 0;
  ok(!S.validate(hiddenStart).ok, 'a fault that shows nothing at the start is refused');
  const big = { parts: [] }; for (let i = 0; i < 25; i++) big.parts.push({ t: 'supply', x: 0, y: i, i: [] });
  ok(/Too many parts/.test(S.validate(big).errors[0]), 'more than 24 parts is refused');
}

/* ---------- generator: determinism, fairness, timing on 300 seeds per level ---------- */
const report = [];
for (let level = 0; level < 3; level++) {
  let worstV = 0, worstG = 0, exact = 0, sum = 0, uses = { open: 0, scope: 0, flip: 0, meter: 0 }, shorts = 0, allFour = 0, parTot = 0;
  for (let s = 0; s < 300; s++) {
    const seed = 20000 + s * 13;
    const t0 = Date.now(), rig = S.generate2(seed, level), tg = Date.now() - t0;
    if (s < 30) ok(JSON.stringify(S.generate2(seed, level)) === JSON.stringify(rig), 'same seed, same rig (level ' + level + ', seed ' + seed + ')');
    const t1 = Date.now(), v = S.validate(rig), tv = Date.now() - t1;
    worstV = Math.max(worstV, tv); worstG = Math.max(worstG, tg); sum += tg;
    ok(v.ok, 'generated rig is fair (level ' + level + ', seed ' + seed + '): ' + v.errors.join(' '));
    ok(rig.modules.length >= 1 && rig.modules.length <= 4, 'one to four modules');
    ok(S.sanitize2(rig) && JSON.stringify(S.decode2(S.encode2(rig))) === JSON.stringify(S.sanitize2(rig)), 'generated rig survives a code');
    if (v.exact) exact++;
    parTot += v.par;
    const k = {}; v.line.forEach(a => { k[a.k] = 1; });
    for (const q in uses) if (k[q]) uses[q]++;
    if (k.open && k.scope && k.flip && k.meter) allFour++;
    if (rig.fault[1] === 7) shorts++;
  }
  report.push('level ' + level + ': worst validate ' + worstV + ' ms, worst generate ' + worstG + ' ms, mean generate ' + (sum / 300).toFixed(1) + ' ms, par exact ' + exact + '/300, mean par ' + (parTot / 300).toFixed(2) +
    ', par lines using open ' + uses.open + ', scope ' + uses.scope + ', flip ' + uses.flip + ', meter ' + uses.meter + ', all four ' + allFour + ', short faults ' + shorts);
  if (level === 2) { ok(uses.open > 150 && uses.scope > 150 && uses.flip > 100, 'level 2 regularly needs a module, the scope and a flip'); ok(shorts > 20, 'level 2 includes short faults (' + shorts + ')'); }
}
report.forEach(l => console.log('  ' + l));
console.log('signal: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
