/* The second round of the signal engine: nested modules, the limit and sensor parts, and the high, trips and drift
   faults. Transfer tables exhaustively, each new mode on each allowed type, the nesting rules (visibility, open order,
   swap at each level and its cost), sanitize2 rejections, share codes old and new, expected() and manual() with depth,
   a short-cycling furnace and an overcharging alternator, and generate2 with { nest: true } at level 3. */
'use strict';
const S = require('../src/signal.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }
const L = c => c >> 3, H = c => c & 7, mk = (l, s) => (l <= 0 ? 0 : Math.min(3, l) * 8 + s);
const clone = x => JSON.parse(JSON.stringify(x));

/* ---------- lists are append-only ---------- */
ok(S.TYPES2.slice(0, 14).join() === 'supply,clock,wire,switch,fuse,regulator,buffer,filter,divider,and,or,not,load,meter', 'the first fourteen types keep their places');
ok(S.TYPES2[14] === 'limit' && S.TYPES2[15] === 'sensor' && S.OLD_TYPES === 14, 'limit and sensor are appended');
ok(S.MODES.slice(0, 8).join() === 'dead,stuck,weak,noisy,gappy,rounded,slow,short' && S.MODES.slice(8, 11).join() === 'high,trips,drift' && S.OLD_MODES === 8, 'high, trips and drift are appended');
ok(S.INS2.limit === 1 && S.INS2.sensor === 1, 'limit and sensor take one input');

/* ---------- transfer tables ---------- */
let xc = 0;
for (const a of S.CODES) for (const b of S.CODES) for (const on of [0, 1]) {
  for (const max of [1, 2, 3]) {
    const w = L(a) <= max ? a : mk(L(a), 4);
    ok(S.xfer('limit', a, b, on, max) === w, 'limit max ' + max + ' on ' + S.sigName(a)); xc++;
  }
  ok(S.xfer('limit', a, b, on) === (L(a) <= 2 ? a : mk(3, 4)), 'limit default max 2 on ' + S.sigName(a)); xc++;
  ok(S.xfer('sensor', a, b, on) === (a ? mk(L(a), 0) : 0), 'sensor on ' + S.sigName(a)); xc++;
}
ok(xc === 19 * 19 * 2 * 5, 'every limit and sensor input checked (' + xc + ')');
ok(S.xfer('limit', mk(3, 1), 0, 0, 2) === mk(3, 4) && S.xfer('limit', mk(2, 1), 0, 0, 2) === mk(2, 1), 'a high clock trips a normal limit, a normal clock passes');
ok(S.xfer('sensor', mk(1, 3), 0, 0) === mk(1, 0), 'a sensor reports a weak noisy feed as weak steady');
for (const c of S.CODES) {
  ok(S.hurt(8, c) === (c ? mk(Math.min(3, L(c) + 1), H(c)) : 0), 'high applied to ' + S.sigName(c));
  ok(S.hurt(9, c) === c, 'trips leaves the output to the simulation: ' + S.sigName(c));
  ok(S.hurt(10, c) === (c ? mk(L(c) - 1, H(c)) : 0), 'drift applied to ' + S.sigName(c));
}

/* ---------- validity, opt-in ---------- */
const NEWV = { high: ['supply', 'regulator', 'buffer', 'wire', 'sensor'], trips: ['limit'], drift: ['sensor'] };
const OLDV = { dead: S.TYPES2, stuck: ['switch', 'buffer', 'regulator', 'and', 'or', 'not', 'divider', 'nand', 'nor', 'xor', 'cmp'], weak: ['supply', 'clock', 'wire', 'regulator', 'buffer'],
  noisy: ['supply', 'regulator', 'filter', 'wire'], gappy: ['wire', 'switch', 'fuse'], rounded: ['buffer', 'wire', 'filter'], slow: ['clock'],
  short: ['load', 'buffer', 'regulator', 'filter', 'wire'] };
const extRig = { modes2: 1, parts: [] }, plainRig = { parts: [{ t: 'supply' }, { t: 'load' }] }, limRig = { parts: [{ t: 'supply' }, { t: 'limit' }] };
ok(S.extended(extRig) && S.extended(limRig) && S.extended({ parts: [{ t: 'sensor' }] }) && !S.extended(plainRig) && !S.extended(null), 'extended: modes2, or any limit or sensor');
// The gate family's own modes (11 and up) are pinned in test-signal-logic.js.
for (let m = 0; m < 11; m++) for (const t of S.TYPES2) {
  const name = S.MODES[m], isNewT = S.TYPES2.indexOf(t) >= 14;
  const typeOk = (OLDV[name] || NEWV[name]).includes(t);
  ok(S.modeOk(t, m, extRig) === typeOk, name + ' on ' + t + ' in an extended rig');
  ok(S.modeOk(t, m) === (typeOk && (m < 8 || isNewT)), name + ' on ' + t + ' without a rig');
  ok(S.modeOk(t, m, plainRig) === S.modeOk(t, m), name + ' on ' + t + ' in a plain rig is as without a rig');
}
ok(JSON.stringify(S.modesFor('supply')) === '[0,2,3]' && JSON.stringify(S.modesFor('supply', extRig)) === '[0,2,3,8]', 'high on a supply only in an extended rig');
ok(JSON.stringify(S.modesFor('limit')) === '[0,9]' && JSON.stringify(S.modesFor('sensor')) === '[0,8,10]', 'the new types always carry their modes');
ok(S.MODE_LINES.high && S.MODE_LINES.trips && S.MODE_LINES.drift, 'mode lines for the new modes');

/* ---------- each new mode on each allowed type, in a rig ---------- */
// A supply or a clock feeding X (fed weak, normal or high through a feed part), X feeding a load: the faulted
// output at X against the rule, and the load sees it.
let modeRigs = 0;
const FEEDS = [['weak', 'supply', 'weak'], ['normal', 'supply', null], ['high', 'supply', 'high'], ['clock', 'clock', null]];
for (const t of ['supply', 'regulator', 'buffer', 'wire', 'sensor', 'limit']) for (const max of t === 'limit' ? [1, 2, 3] : [2]) for (const [fname, srcT] of FEEDS) {
  // the feed level comes from the transfer of a known code, not from a second fault
  const inp = { weak: mk(1, 0), normal: 16, high: mk(3, 0), clock: 17 }[fname];
  for (const m of S.modesFor(t, { modes2: 1 }).filter(m => m >= 8)) {
    const healthy = t === 'supply' ? 16 : S.xfer(t, inp, 0, 0, max);
    const faulted = m === 9 ? S.xfer('limit', inp, 0, 0, max - 1) : S.hurt(m, healthy);
    const want = m === 9 ? (L(inp) <= max - 1 ? inp : mk(L(inp), 4))
      : m === 8 ? (healthy ? mk(Math.min(3, L(healthy) + 1), H(healthy)) : 0)
      : (healthy ? mk(L(healthy) - 1, H(healthy)) : 0);
    ok(faulted === want, S.MODES[m] + ' on ' + t + (t === 'limit' ? ' max ' + max : '') + ' fed ' + fname + ': ' + S.sigName(faulted) + ' vs ' + S.sigName(want));
    modeRigs++;
  }
  // in a rig, with the feed a real supply or clock (normal) or a clock (shape)
  if (fname !== 'normal' && fname !== 'clock') continue;
  const parts = [{ t: srcT, x: 0, y: 0, n: 'S', i: [] }];
  parts.push(t === 'supply' ? { t, x: 1, y: 1, n: 'X', i: [] } : { t, x: 1, y: 0, n: 'X', i: [0] });
  if (t === 'limit') parts[1].max = max;
  parts.push({ t: 'load', x: 2, y: 0, n: 'LX', i: [1] });
  if (t === 'supply') parts.push({ t: 'load', x: 2, y: 1, n: 'LS', i: [0] });
  const rig = { modes2: 1, parts };
  for (const m of S.modesFor(t, rig).filter(m => m >= 8)) {
    rig.fault = [1, m];
    const C = S.compile(rig), row = Array.from(C.sim(0, 1, m)), healthyX = C.healthy[1];
    const want = m === 9 ? S.xfer('limit', inp, 0, 0, max - 1) : S.hurt(m, healthyX);
    ok(row[1] === want && row[2] === want, S.MODES[m] + ' on ' + t + ' in a rig, fed ' + fname + ': ' + S.sigName(row[1]));
    ok((C.hi[1 * S.HKEY + m] !== undefined) === (want !== healthyX), S.MODES[m] + ' on ' + t + ' is a hypothesis exactly when it changes something');
    modeRigs++;
  }
}
ok(modeRigs >= 40, 'new modes tried on each allowed type and feed (' + modeRigs + ')');
// drift and high on a sensor, trips on a limit set to weak: a weak feed already trips nothing, a normal one trips.
{
  const r = { parts: [{ t: 'supply', x: 0, y: 0, n: 'S', i: [] }, { t: 'limit', x: 1, y: 0, n: 'Lim', i: [0], max: 1 }, { t: 'load', x: 2, y: 0, n: 'L', i: [1] }] };
  const C = S.compile(r);
  ok(C.healthy[1] === mk(2, 4), 'a limit set to weak trips on a normal feed: gappy at normal');
  ok(C.sim(0, 1, 9)[1] === mk(2, 4) && C.hi[1 * S.HKEY + 9] === undefined, 'trips on a limit already tripping changes nothing, so it is no hypothesis');
}

/* ---------- nesting: a three-deep rig ---------- */
const nestRig = {
  title: 'Nest', parts: [
    { t: 'supply', x: 0, y: 0, n: 'S', i: [] },            // 0
    { t: 'switch', x: 1, y: 0, n: 'A', i: [0], on: 1 },    // 1
    { t: 'wire', x: 2, y: 0, n: 'W1', i: [1] },            // 2 outer
    { t: 'buffer', x: 3, y: 0, n: 'D', i: [2] },           // 3 middle
    { t: 'wire', x: 4, y: 0, n: 'W2', i: [3] },            // 4 inner (port of inner: feeds W4)
    { t: 'wire', x: 5, y: 0, n: 'W3', i: [4] },            // 5 inner (port of all three: feeds L1)
    { t: 'wire', x: 5, y: 1, n: 'W4', i: [4] },            // 6 middle (port of outer and middle)
    { t: 'load', x: 6, y: 0, n: 'L1', i: [5] },            // 7
    { t: 'load', x: 6, y: 1, n: 'L2', i: [6] }],           // 8
  modules: [{ id: 'O', name: 'Cabinet', parts: [2], sub: [1] }, { id: 'M', name: 'Card', parts: [3, 6], sub: [2] }, { id: 'I', name: 'Chip', parts: [4, 5] }],
  fault: [4, 0]
};
{
  const v = S.validate(nestRig);
  ok(v.ok && v.exact, 'the nested rig is fair: ' + v.errors.join(' '));
  const C = v.C;
  ok(C.mods[0].depth === 1 && C.mods[1].depth === 2 && C.mods[2].depth === 3, 'depths 1, 2, 3');
  ok(C.mods[0].parent === -1 && C.mods[1].parent === 0 && C.mods[2].parent === 1, 'parents');
  ok(JSON.stringify(S.bits(C.mods[0].mask)) === '[2,3,4,5,6]' && JSON.stringify(S.bits(C.mods[1].mask)) === '[3,4,5,6]' && JSON.stringify(S.bits(C.mods[2].mask)) === '[4,5]', 'contents include nested modules');
  ok(JSON.stringify(S.bits(C.mods[0].ports)) === '[5,6]' && JSON.stringify(S.bits(C.mods[1].ports)) === '[5,6]' && JSON.stringify(S.bits(C.mods[2].ports)) === '[4,5]', 'ports on contents');
  ok(C.modOf[2] === 0 && C.modOf[3] === 1 && C.modOf[4] === 2 && C.modOf[6] === 1 && C.modOf[0] === -1, 'a part belongs to its innermost module');
  const G = S.newGame(C), vis = () => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(p => S.canProbe(G, p)).join(), fix = () => [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(p => S.canFix(G, p)).join();
  ok(vis() === '0,1,5,6,7,8' && fix() === '0,1,7,8', 'all closed: outside parts and top-level ports probe; nothing inside fixes (' + vis() + ' / ' + fix() + ')');
  ok(!S.canOpen(G, 1) && !S.canOpen(G, 2) && S.canOpen(G, 0), 'only the top level can be opened first');
  ok(S.act(G, { k: 'open', m: 2 }) === null && S.act(G, { k: 'open', m: 1 }) === null, 'opening an inner module before its parent is refused');
  ok(!S.canSwap(G, 1) && !S.canSwap(G, 2) && S.canSwap(G, 0), 'only a reachable module can be swapped');
  ok(S.act(G, { k: 'meter', p: 4 }) === null && S.act(G, { k: 'meter', p: 2 }) === null, 'probes behind a closed cover are refused');
  S.act(G, { k: 'open', m: 0 });
  ok(vis() === '0,1,2,5,6,7,8' && fix() === '0,1,2,7,8', 'outer open: its own part shows; the card still hides its interior (' + vis() + ')');
  S.act(G, { k: 'open', m: 1 });
  ok(vis() === '0,1,2,3,4,5,6,7,8' && fix() === '0,1,2,3,6,7,8', 'card open: the chip ports probe (W2 included), the chip interior does not fix (' + vis() + ' / ' + fix() + ')');
  ok(S.doFix(G, { p: 4, mode: 'dead' }) === null, 'a fix inside a closed chip is refused');
  S.act(G, { k: 'open', m: 2 });
  ok(fix() === '0,1,2,3,4,5,6,7,8', 'all open: everything fixes');
  ok(S.act(G, { k: 'open', m: 2 }) === null, 'a module opens once');
  // swap at each level, and its cost
  const costs = [0, 1, 2].map(m => S.swapCost(C, m));
  ok(JSON.stringify(costs) === '[4,3,2]' && JSON.stringify(S.SWAP_COSTS) === '[4,3,2]', 'swap costs by depth 4, 3, 2');
  for (const [m, opens] of [[0, []], [1, [0]], [2, [0, 1]]]) {
    const G2 = S.newGame(C);
    opens.forEach(o => S.act(G2, { k: 'open', m: o }));
    const st = S.act(G2, { k: 'swap', m });
    ok(st && st.ok && G2.verdict === 'repaired' && st.penalty === costs[m] && S.score(G2) === opens.length + costs[m], 'swap at depth ' + (m + 1) + ' repairs, penalty ' + costs[m] + ', score ' + S.score(G2));
    ok(S.stars(G2, v.par) === 1, 'a swap earns one star');
  }
  const G3 = S.newGame(C);
  ok(S.act(G3, { k: 'swap', m: 2 }) === null, 'swapping the chip with its covers closed is refused');
  // a wrong swap of an inner module clears its contents only
  const wr = clone(nestRig); wr.fault = [2, 0];
  const Cw = S.compile(wr), Gw = S.newGame(Cw);
  S.act(Gw, { k: 'open', m: 0 });
  const sw = S.act(Gw, { k: 'swap', m: 1 });
  ok(sw && !sw.ok && Gw.wrong === 1 && !Gw.H.some(h => [3, 4, 5, 6].includes(Cw.hyps[h].p)) && Gw.H.indexOf(Cw.trueH) >= 0, 'a wrong swap of the card clears the card and the chip, a wrong fix in cost');
  // par: the line reaches the chip opening outer to inner
  const line = v.line.map(a => a.k + (a.m !== undefined ? a.m : a.p)).join(' ');
  const opensInLine = v.line.filter(a => a.k === 'open').map(a => a.m);
  ok(JSON.stringify(opensInLine) === '[0,1,2]' || opensInLine.every((m, i) => C.mods[m].parent < 0 || opensInLine.slice(0, i).includes(C.mods[m].parent)), 'par line opens outer to inner: ' + line);
  const Gl = S.replay(C, v.line);
  ok(Gl.H.length === 1 && S.canFix(Gl, 4) && Gl.tests === v.par, 'the par line proves the fault at par ' + v.par + ' (' + line + ')');
  ok(S.doFix(Gl, { p: 4, mode: 'dead' }).verdict === 'proven', 'and the fix is proven');
  // expected and manual
  const ex = S.expected(C);
  ok(JSON.stringify(ex.needs) === JSON.stringify([[], [], [0], [0, 1], [0, 1], [], [], [], []]), 'expected: the covers to open before each point, outermost first: ' + JSON.stringify(ex.needs));
  const man = S.manual(C);
  ok(JSON.stringify(man.modules.map(m => [m.sub, m.parent, m.depth, m.swap, m.inside.length])) === '[[[1],-1,1,4,5],[[2],0,2,3,4],[[],1,3,2,2]]', 'manual: children, parent, depth, swap cost, contents');
  ok(man.parts[4].depth === 3 && man.parts[2].depth === 1 && man.parts[0].depth === 0 && man.parts[4].module === 2, 'manual: each part with its depth');
  // greedy suggestion when one hypothesis is left but its part is behind covers: open from the outside in
  const Gg = S.newGame(C);
  const sg = S.suggest(Gg);
  ok(sg && (sg.k !== 'open' || C.mods[sg.m].parent < 0), 'a suggestion never opens an unreachable module');
}

/* ---------- sanitize2 and structure on nesting ---------- */
{
  const base = S.sanitize2(nestRig);
  ok(base && JSON.stringify(base.modules.map(m => m.sub)) === '[[1],[2],null]'.replace('null', 'undefined') || (base && base.modules[2].sub === undefined && base.modules[0].sub[0] === 1), 'sanitize2 keeps sub, and only when non-empty');
  const mut = f => { const r = clone(nestRig); f(r); return r; };
  const bad = [
    ['a cycle', mut(r => { r.modules[2].sub = [0]; })],
    ['a module inside itself', mut(r => { r.modules[2].sub = [2]; })],
    ['a child in two parents', mut(r => { r.modules[0].sub = [1, 2]; })],
    ['a part in two modules', mut(r => { r.modules[0].parts = [2, 4]; })],
    ['depth four', mut(r => { r.modules[2].parts = [4]; r.modules.push({ id: 'X', parts: [5] }); r.modules[2].sub = [3]; })],
    ['a child that does not exist', mut(r => { r.modules[2].sub = [7]; })],
    ['sub not a list', mut(r => { r.modules[2].sub = 'abc'; })],
    ['sub of junk', mut(r => { r.modules[2].sub = [{}]; })],
    ['a limit set out of range', mut(r => { r.parts[2] = { t: 'limit', x: 2, y: 0, n: 'Lim', i: [1], max: 4 }; })],
    ['a limit set to none', mut(r => { r.parts[2] = { t: 'limit', x: 2, y: 0, n: 'Lim', i: [1], max: 0 }; })]
  ];
  for (const [why, r] of bad) {
    ok(S.sanitize2(r) === null, 'sanitize2 refuses ' + why);
    ok(S.structure(r).length > 0 || why === 'sub of junk' || why === 'sub not a list', 'structure refuses ' + why + ': ' + S.structure(r).join(' '));
  }
  ok(S.sanitize2(mut(r => { r.modules[0].parts = []; })) !== null, 'a module with children may hold no parts of its own');
  ok(S.sanitize2(mut(r => { r.modules[2].sub = []; })).modules[2].sub === undefined, 'an empty sub is dropped');
  const lim = S.sanitize2(mut(r => { r.parts[2] = { t: 'limit', x: 2, y: 0, n: 'Lim', i: [1] }; r.parts[3].max = 3; }));
  ok(lim.parts[2].max === 2 && lim.parts[3].max === undefined, 'a limit gets the default setting; other parts carry none');
  ok(S.sanitize2(mut(r => { r.fault = [2, 'high']; })).fault === null && JSON.stringify(S.sanitize2(mut(r => { r.fault = [2, 'high']; r.modes2 = 1; })).fault) === '[2,8]', 'high on a wire is a fault only in an extended rig');
}

/* ---------- share codes: new fields round trip, old codes decode as before ---------- */
{
  const furnaceLike = clone(nestRig);
  furnaceLike.parts[2] = { t: 'limit', x: 2, y: 0, n: 'Lim', i: [1], max: 3 };
  furnaceLike.parts[6] = { t: 'sensor', x: 5, y: 1, n: 'Sen', i: [4] };
  furnaceLike.modes2 = 1;
  furnaceLike.fault = [6, 'drift'];
  const clean = S.sanitize2(furnaceLike), code = S.encode2(clean), back = S.decode2(code);
  ok(JSON.stringify(back) === JSON.stringify(clean), 'nesting, limit setting, sensor and modes2 survive a code');
  ok(back.parts[2].max === 3 && back.modes2 === 1 && back.modules[0].sub[0] === 1 && back.fault[1] === 10, 'decoded fields');
  const def = clone(clean); def.parts[2].max = 2;
  ok(S.decode2(S.encode2(def)).parts[2].max === 2, 'the default limit setting is implied');
  // Old codes, written in the old format by hand: decode exactly as the first version did.
  const b64 = s => Buffer.from(s).toString('base64url');
  const old1 = 'KSG1.' + b64(JSON.stringify([1, 'Old', 'story', 'me', 2, 0, [[0, 0, 0, 'S', 0], [3, 1, 0, 'A', 1, 0], [2, 2, 0, 'W', 4, 1], [12, 3, 0, 'L', 0, 2]], [['M1', 'Box', 'line', [2]]]]));
  const d1 = S.decode2(old1);
  ok(JSON.stringify(d1) === '{"v":2,"title":"Old","story":"story","author":"me","cols":4,"rows":1,"parts":[{"t":"supply","x":0,"y":0,"n":"S","i":[]},{"t":"switch","x":1,"y":0,"n":"A","i":[0],"on":1},{"t":"wire","x":2,"y":0,"n":"W","i":[1],"b":1},{"t":"load","x":3,"y":0,"n":"L","i":[2]}],"modules":[{"id":"M1","name":"Box","line":"line","parts":[2]}],"fault":[2,0]}', 'an old code decodes to the same rig: ' + JSON.stringify(d1));
  ok(S.encode2(d1) === old1, 'and encodes back to the same code');
  let same = 0;
  for (let lv = 0; lv < 3; lv++) for (let s = 0; s < 40; s++) {
    const r = S.generate2(500 + s, lv), c = S.encode2(r), dd = S.decode2(c);
    if (JSON.stringify(dd) === JSON.stringify(S.sanitize2(r)) && S.encode2(dd) === c && c.indexOf('KSG1.') === 0 && JSON.parse(Buffer.from(c.slice(5), 'base64url')).length === 8) same++;
  }
  ok(same === 120, 'old-style rigs encode to eight-element codes and round trip (' + same + '/120)');
  ok(S.decode2('KSG1.' + b64(JSON.stringify([1, 't', 's', 'a', 1, 0, [[0, 0, 0, 'x', 64], [12, 1, 0, 'l', 0, 0]], []]))) === null, 'unknown flag bits are refused');
}

/* ---------- the short-cycling furnace ---------- */
// A clogged air filter: the air moves too little, so the heat reaching the high limit is one level high. The limit
// trips and resets, and the vents blow in fits: high and gappy. The duct sensor reads the heat as high, steady.
const furnace = {
  title: 'Short-cycling furnace', skin: 'plumbing', parts: [
    { t: 'supply', x: 0, y: 0, n: 'Gas valve', i: [] },               // 0
    { t: 'switch', x: 1, y: 0, n: 'Thermostat', i: [0], on: 1 },       // 1
    { t: 'wire', x: 2, y: 0, n: 'Burner', i: [1] },                    // 2 in the cabinet
    { t: 'wire', x: 3, y: 0, n: 'Air filter', i: [2] },                // 3 in the blower compartment
    { t: 'limit', x: 4, y: 0, n: 'High limit', i: [3], max: 2 },       // 4 in the blower compartment
    { t: 'sensor', x: 4, y: 1, n: 'Duct sensor', i: [3] },             // 5
    { t: 'load', x: 5, y: 0, n: 'Vents', i: [4] },                     // 6
    { t: 'meter', x: 5, y: 1, n: 'Duct gauge', i: [5] }],              // 7
  modules: [{ id: 'CAB', name: 'Furnace cabinet', parts: [2], sub: [1] }, { id: 'BLW', name: 'Blower compartment', parts: [3, 4] }],
  fault: [3, 8]
};
{
  const v = S.validate(furnace), C = v.C;
  ok(v.ok && v.exact, 'the furnace is fair with an exact par: ' + v.errors.join(' '));
  const T = C.hyps[C.trueH].sig, b = C.cfg0 * C.n;
  ok(T[b + 4] === mk(3, 4) && S.coarse(T[b + 6]) === 7, 'the limit trips: the vents read high and gappy (cycling)');
  ok(T[b + 5] === mk(3, 0) && C.healthy[b + 6] === mk(2, 0), 'the duct sensor reads high, steady; healthy vents read normal, steady');
  const G = S.newGame(C);
  ok(G.H.length === 3 && S.hypsLeft(G).every(h => h.mode === 8), 'from the free readings: a source, the burner or the filter running high (' + JSON.stringify(S.hypsLeft(G)) + ')');
  ok(v.par === 3, 'furnace par 3 (' + v.par + ')');
  const Gl = S.replay(C, v.line);
  const st = S.doFix(Gl, { p: 3, mode: 'high' });
  ok(st && st.verdict === 'proven' && Gl.tests === 3 && S.stars(Gl, v.par) === 3, 'the par line proves the clogged filter: PROVEN at 3 (' + v.line.map(a => a.k).join(' ') + ')');
  // trips-early on the same limit reads differently: normal and gappy at the vents
  const early = clone(furnace); early.fault = [4, 9];
  const ve = S.validate(early);
  ok(ve.ok && S.coarse(ve.C.hyps[ve.C.trueH].sig[ve.C.cfg0 * ve.C.n + 6]) === 5, 'a limit that trips early cycles at normal level, so it reads apart from the clogged filter');
}

/* ---------- the overcharging alternator: a regulator stuck high, a sibling relief trips ---------- */
const charge = {
  title: 'Overcharge', parts: [
    { t: 'supply', x: 0, y: 0, n: 'Alternator', i: [] },              // 0
    { t: 'regulator', x: 1, y: 0, n: 'Regulator', i: [0] },           // 1
    { t: 'wire', x: 2, y: 0, n: 'Charge lead', i: [1] },              // 2
    { t: 'limit', x: 2, y: 1, n: 'Overvolt relay', i: [1], max: 2 },  // 3
    { t: 'sensor', x: 3, y: 2, n: 'Charge sensor', i: [2] },          // 4
    { t: 'load', x: 3, y: 0, n: 'Battery', i: [2] },                  // 5
    { t: 'load', x: 3, y: 1, n: 'Warning lamp', i: [3] },             // 6
    { t: 'meter', x: 4, y: 2, n: 'Charge gauge', i: [4] }],           // 7
  fault: [1, 8]
};
{
  const v = S.validate(charge), C = v.C, b = C.cfg0 * C.n, T = C.hyps[C.trueH].sig;
  ok(v.ok && v.exact, 'the overcharge rig is fair: ' + v.errors.join(' '));
  ok(S.coarse(T[b + 5]) === 6 && S.coarse(T[b + 6]) === 7 && S.coarse(T[b + 7]) === 6, 'battery high, warning lamp high and cycling: the relay fed from the same node trips');
  ok(C.hi[0 * S.HKEY + 8] !== undefined && S.newGame(C).H.indexOf(C.hi[0 * S.HKEY + 8]) < 0, 'an alternator running high is hidden by the regulator: the free readings rule it out');
  const G = S.newGame(C);
  ok(G.H.length === 1 && v.par === 0, 'only the regulator fits what shows: par 0');
  ok(S.doFix(G, { p: 1, mode: 'high' }).verdict === 'proven', 'proven');
  const drift = clone(charge); drift.fault = [4, 10];
  const vd = S.validate(drift), Td = vd.C.hyps[vd.C.trueH].sig;
  ok(vd.ok && S.coarse(Td[vd.C.cfg0 * vd.C.n + 7]) === 2 && S.coarse(Td[vd.C.cfg0 * vd.C.n + 5]) === 4, 'a drifted charge sensor reads low while the battery is fine');
  const wl = clone(charge); wl.fault = [2, 8];
  const vw = S.validate(wl), Tw = vw.C.hyps[vw.C.trueH].sig;
  ok(vw.ok && S.coarse(Tw[vw.C.cfg0 * vw.C.n + 6]) === 4, 'a high charge lead does not reach the relay: it is not on the node the relay is fed from');
  const plain = clone(charge); plain.parts[3] = { t: 'wire', x: 2, y: 1, n: 'Lead 2', i: [1] }; plain.parts[4] = { t: 'wire', x: 3, y: 2, n: 'Lead 3', i: [2] };
  ok(!S.validate(plain).ok && S.validate(plain).errors[0] === 'That part cannot fail that way.', 'without a limit, sensor or modes2, high is not a fault');
  plain.modes2 = 1;
  ok(S.validate(plain).ok, 'with modes2 it is');
}

/* ---------- words ---------- */
for (const sk of ['electric', 'plumbing', 'network', 'process']) {
  const W = S.SKIN_WORDS[sk];
  ok(['high', 'trips', 'drift'].every(m => W.modes[m] && W.modes[m].length === 3 && W.modes[m].every(x => typeof x === 'string' && x.length > 2)), sk + ': the new modes have words');
  ok(['limit', 'sensor'].every(t => S.typeName(sk, t) && S.typeLine(sk, t) && !/[{}]/.test(S.typeLine(sk, t))), sk + ': the new types have names and lines');
  ok(S.modeName(sk, 8) && S.modeName(sk, 'trips') && S.modePast(sk, 10), sk + ': lookups by index and by name');
}
ok(S.typeName('plumbing', 'limit') === 'Relief valve' && S.typeName('network', 'limit') === 'Rate limiter' && S.typeName('process', 'limit') === 'Approval cap' && S.typeName('electric', 'limit') === 'Limit switch', 'limit names per skin');
ok(S.modeName('plumbing', 'high') === 'Overpressure' && S.modeName('process', 'high') === 'Surging', 'high names per skin');
ok(/trips and resets/.test(S.typeLine('electric', 'limit')) && /sputtering/.test(S.typeLine('plumbing', 'limit')), 'the limit line says it cycles, in the skin\'s shape word');
ok(S.manual(furnace).parts[4].max === 2 && S.manual(furnace).parts[4].modes.join() === 'dead,trips' && S.manual(furnace).parts[3].modes.join() === 'dead,weak,noisy,gappy,rounded,short,high', 'manual: the limit setting and the extended modes');

/* ---------- generate2 with nesting at level 3 ---------- */
{
  ok(JSON.stringify(S.generate2(77, 3)) === JSON.stringify(S.generate2(77, 2)), 'level 3 without { nest: true } is level 2, as before');
  ok(JSON.stringify(S.generate2(77, 1, { nest: true })) === JSON.stringify(S.generate2(77, 1)), '{ nest: true } below level 3 changes nothing');
  let worstG = 0, worstV = 0, sumG = 0, exact = 0, parTot = 0, deep3 = 0, deepFault = 0, newMode = 0, limits = 0, sensors = 0, deepOpen = 0, inPar = 0;
  for (let s = 0; s < 300; s++) {
    const seed = 40000 + s * 7;
    const t0 = Date.now(), rig = S.generate2(seed, 3, { nest: true }), tg = Date.now() - t0;
    if (s < 20) ok(JSON.stringify(S.generate2(seed, 3, { nest: true })) === JSON.stringify(rig), 'same seed, same nested rig (' + seed + ')');
    const t1 = Date.now(), v = S.validate(rig), tv = Date.now() - t1;
    worstG = Math.max(worstG, tg); worstV = Math.max(worstV, tv); sumG += tg;
    ok(v.ok, 'nested rig fair (seed ' + seed + '): ' + v.errors.join(' '));
    if (!v.ok) continue;
    if (v.exact) exact++;
    parTot += v.par;
    if (v.par >= 4 && v.par <= 10) inPar++;
    const C = v.C;
    ok(S.sanitize2(rig) && JSON.stringify(S.decode2(S.encode2(rig))) === JSON.stringify(S.sanitize2(rig)), 'nested rig survives a code');
    ok(rig.modes2 === 1 && rig.modules.some(m => m.sub && m.sub.length), 'level 3 is extended and nested');
    if (C.mods.some(m => m.depth === 3)) deep3++;
    const fm = C.modOf[rig.fault[0]];
    if (fm >= 0 && C.mods[fm].depth >= 2) deepFault++;
    if (rig.fault[1] >= 8) newMode++;
    if (rig.parts.some(p => p.t === 'limit')) limits++;
    if (rig.parts.some(p => p.t === 'sensor')) sensors++;
    if (v.line.some(a => a.k === 'open' && C.mods[a.m].depth >= 2)) deepOpen++;
    // the par line is played and proves the fault within par
    const Gl = S.replay(C, v.line);
    ok(Gl.H.length === 1 && Gl.H[0] === C.trueH && S.canFix(Gl, C.hyps[C.trueH].p) && Gl.tests <= v.par, 'the par line proves the nested fault within par (' + Gl.tests + ' vs ' + v.par + ')');
  }
  ok(exact === 300, 'every nested rig has an exact par (' + exact + '/300)');
  ok(deepOpen > 200, 'most par lines open a nested module (' + deepOpen + ')');
  ok(deep3 > 30, 'some rigs nest three deep (' + deep3 + ')');
  console.log('  level 3 (nest): worst generate ' + worstG + ' ms, mean generate ' + (sumG / 300).toFixed(1) + ' ms, worst validate ' + worstV + ' ms, exact ' + exact +
    '/300, mean par ' + (parTot / 300).toFixed(2) + ', par in 4..10 ' + inPar + ', three deep ' + deep3 + ', fault behind two covers ' + deepFault + ', new-mode faults ' + newMode +
    ', with a limit ' + limits + ', with a sensor ' + sensors + ', par lines opening a nested module ' + deepOpen);
}

console.log('signal2: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
