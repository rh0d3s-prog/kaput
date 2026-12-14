/* Comebacks: a fault upstream kills the replacement of a part or module downstream (rig.kills), so replacing it
   seems to fix the job and the customer comes back.

   Checked here: the verdict on a fix and on a swap of a killed target, the bill charged, score and stars, reopen()
   keeping what was learned and dropping the killed target's hypotheses, a proven root fix with no comeback, validate
   refusing bad links (upstream, the broken part itself, a module holding it, missing targets, repeats), swapBill's
   comeback, after and both, sanitize2 and the share codes, the generator option (determinism and fairness on 200
   seeds), and reopen's remaining hypotheses against a brute force that shares no code with the engine (its rules are
   copied from test-signal-bill.js, with the comeback rules written again from the brief) in random play on 40 rigs. */
'use strict';
const S = require('../src/signal.js');

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 30) console.log('  FAIL: ' + msg); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = x => JSON.parse(JSON.stringify(x));

/* ---------- a bench rig: a shorted lamp ---------- */
// The Lamp shorts: it gives nothing and drags down Wire A, which feeds it. The suspects at the start: the Lamp
// (dead or short) and Wire A (dead). The short kills a new Wire A, alone (a part link) or in its harness (a module).
const BENCH = { v: 2, title: 'Bench', parts: [
  { t: 'supply', x: 0, y: 0, n: 'Supply', i: [] }, { t: 'regulator', x: 1, y: 0, n: 'Regulator', i: [0] },
  { t: 'wire', x: 2, y: 0, n: 'Wire A', i: [1] }, { t: 'wire', x: 2, y: 1, n: 'Wire B', i: [1] },
  { t: 'load', x: 3, y: 0, n: 'Lamp', i: [2] }, { t: 'load', x: 3, y: 1, n: 'Motor', i: [3] }],
  modules: [{ id: 'P', name: 'Power board', line: '', parts: [1] }, { id: 'H', name: 'Lamp harness', line: '', parts: [2] },
    { id: 'B', name: 'Motor harness', line: '', parts: [3] }, { id: 'L', name: 'Lamp unit', line: '', parts: [4] }],
  fault: [4, 7], kills: [{ m: 1 }, { p: 2 }] };
const PLAIN = clone(BENCH); delete PLAIN.kills;
const v = S.validate(BENCH), v0 = S.validate(PLAIN), C = v.C;
ok(v.ok && v0.ok, 'the bench validates with and without kills');
ok(eq(S.stressed(BENCH, 4, 'short'), [2]), 'a short stresses the part driving the dragged node (and what that node feeds), not itself');
ok(eq(S.stressed(BENCH, 3, 'short'), [1, 2, 4, 5]), 'a short on Wire B stresses the Regulator, its rail and both loads');
ok(eq(S.stressed(BENCH, 1, 'dead'), [2, 3, 4, 5]), 'any other fault stresses what its output feeds');
ok(v.par === v0.par && eq(v.line, v0.line) && eq(v.parBill, v0.parBill) && v.hyps0 === v0.hyps0, 'kills change neither par, its line nor parBill');
const isA = h => C.hyps[h].p === 2;

// A fix on the killed Wire A: closed, looks fine, pending.
let G = S.newGame(C);
ok(G.H.some(isA) && G.H.length === 3, 'Wire A is a suspect at the start');
S.act(G, { k: 'open', m: 1 });
let st = S.act(G, { k: 'fix', p: 2, mode: 'dead' });
ok(st && st.ok && st.comeback && st.pending && st.verdict === 'comeback', 'a fix on a killed part looks like success, verdict comeback, pending');
ok(G.solved && !G.failed && G.verdict === 'comeback' && G.wrong === 0 && !G.proven && !G.repaired, 'the case closes as a comeback, not a wrong fix');
ok(eq(G.comeback, { at: 2, target: { p: 2 } }) && G.comebacks.length === 1, 'G.comeback names the step and the target');
ok(eq(st.cost, { min: 10, usd: 5 }) && eq(G.bill, { min: 20, usd: 5, total: 35 }), 'the open and the new wire are charged: 20 min, $5, total $35');
ok(S.score(G) === 1 + 3 && st.penalty === 3, 'score: a fix comeback costs a wrong fix (3)');
ok(S.stars(G, v.par) === 1, 'stars: 1 while pending');
ok(S.act(G, { k: 'meter', p: 2 }) === null && S.suggest(G) === null, 'a closed comeback takes no more actions');
let R = S.reopen(G);
ok(G.verdict === 'comeback' && G.solved && !G.reopened && G.steps.length === 2, 'reopen leaves the closed case as it was');
ok(R && !R.solved && R.verdict === null && R.reopened === true, 'reopen: open again, flagged');
ok(eq(R.H, G.H.filter(h => !isA(h))) && R.H.length === 2, 'reopen drops Wire A\'s hypothesis and keeps the Lamp\'s two');
ok(R.H.every(h => !R.alibi[h]) && G.H.filter(isA).every(h => R.alibi[h] && R.alibi[h].comeback && R.alibi[h].step === 2) && !G.alibi[G.H.filter(isA)[0]],
  'the dropped one gets a comeback alibi (in the copy only)');
ok(eq(R.bill, G.bill) && R.bill !== G.bill && R.opn === G.opn, 'the bill and the open harness stay');
const rs = R.steps[R.steps.length - 1];
ok(rs.k === 'reopen' && rs.n === 3 && rs.at === 2 && eq(rs.target, { p: 2 }) && rs.p === 2 && rs.before === 3 && rs.after === 2 && eq(rs.cost, { min: 0, usd: 0 }), 'the reopen step');
ok(eq(R.actions[R.actions.length - 1], { k: 'reopen' }), 'the reopen action is recorded');
ok(S.reopen(R) === null && S.reopen(S.newGame(C)) === null && S.reopen(null) === null, 'nothing to reopen unless the verdict is comeback');
const RR = S.replay(C, R.actions);
ok(eq(RR.H, R.H) && eq(RR.bill, R.bill) && RR.reopened && eq(RR.steps, R.steps), 'replay reproduces a reopened case');
// Finish it properly.
for (let i = 0; i < 20 && !S.sure(R); i++) S.act(R, S.suggest(R));
const h1 = S.sure(R);
ok(h1 && h1.p === 4 && h1.mode === 7, 'the reopened case can still be proven');
if (h1) { S.act(R, { k: 'open', m: 3 }); st = S.act(R, { k: 'fix', p: 4, mode: 7 }); }
ok(R.solved && R.verdict === 'proven' && S.score(R) === R.tests + 3, 'proven after the comeback, the comeback still on the score');
ok(S.stars(R, 99) === 2, 'a reopened case never gets 3 stars');
// A second comeback on the same case, then reopen again.
G = S.replay(C, [{ k: 'open', m: 1 }, { k: 'fix', p: 2, mode: 0 }, { k: 'reopen' }, { k: 'fix', p: 2, mode: 0 }]);
ok(G.verdict === 'comeback' && G.comebacks.length === 2 && S.score(G) === 1 + 6, 'a second comeback adds up');

// A swap of the killed harness.
G = S.newGame(C);
st = S.act(G, { k: 'swap', m: 1 });
ok(st && st.ok && st.comeback && G.verdict === 'comeback' && eq(G.comeback, { at: 1, target: { m: 1 } }), 'a swap of a killed module: comeback');
ok(eq(G.bill, { min: 30, usd: 200, total: 245 }) && S.score(G) === 3 + 4 && st.penalty === 7, 'charged the swap; score a wrong fix plus the swap penalty');
ok(S.stars(G, 99) === 1, 'stars 1');
R = S.reopen(G);
ok(eq(R.H, G.H.filter(h => !isA(h))) && R.steps[1].m === 1 && eq(R.steps[1].target, { m: 1 }), 'reopen drops every hypothesis inside the swapped module');
// Other swaps and fixes are as before.
G = S.newGame(C); st = S.act(G, { k: 'swap', m: 0 });
ok(!st.ok && G.wrong === 1 && !G.solved && !G.comeback, 'a swap of a module that is not killed and does not hold the fault: a wrong swap');
G = S.newGame(C); st = S.act(G, { k: 'swap', m: 3 });
ok(G.verdict === 'repaired' && !G.comeback, 'a swap of the module holding the fault: repaired');
G = S.newGame(C); S.act(G, { k: 'open', m: 2 }); st = S.act(G, { k: 'fix', p: 3, mode: 0 });
ok(!st.ok && G.wrong === 1 && !st.comeback, 'a fix on a part that is not killed: a wrong fix');
G = S.replay(C, v.line.concat([{ k: 'fix', p: 4, mode: 7 }]));
ok(G.verdict === 'proven' && !G.comeback && S.stars(G, v.par) === 3, 'the proven root fix: no comeback, 3 stars');
G = S.replay(C, [{ k: 'open', m: 3 }, { k: 'fix', p: 4, mode: 7 }]);
ok(G.verdict === 'hunch' && !G.comeback, 'a hunch on the root: no comeback');
// A killed module inside a swapped one.
const NEST = clone(BENCH);
NEST.modules = [{ id: 'P', name: 'Power board', line: '', parts: [1] }, { id: 'H', name: 'Loom', line: '', parts: [3], sub: [2] },
  { id: 'A', name: 'Lamp harness', line: '', parts: [2] }, { id: 'L', name: 'Lamp unit', line: '', parts: [4] }];
NEST.kills = [{ m: 2 }];
const vn = S.validate(NEST);
ok(vn.ok, 'nested bench validates');
if (vn.ok) {
  G = S.newGame(vn.C); S.act(G, { k: 'swap', m: 1 });
  ok(G.verdict === 'comeback' && eq(G.comeback.target, { m: 1 }), 'swapping a module holding a killed module: comeback');
  ok(S.reopen(G).H.every(h => [2, 3].indexOf(vn.C.hyps[h].p) < 0), 'its reopen drops everything inside it');
  G = S.newGame(vn.C); S.act(G, { k: 'swap', m: 3 });
  ok(G.verdict === 'repaired', 'the module with the fault: repaired');
  ok(vn.swapBill.m === 2 && eq(vn.swapBill.line, [{ k: 'open', m: 1 }, { k: 'swap', m: 2 }]) && vn.swapBill.min === 10 + 23 && vn.swapBill.usd === 150,
    'nested swapBill opens the loom and swaps the inner harness (depth 2 prices)');
}
// A killed part inside a swapped module.
const KP = clone(BENCH); KP.kills = [{ p: 2 }];
const vk = S.validate(KP);
G = S.newGame(vk.C); S.act(G, { k: 'swap', m: 1 });
ok(G.verdict === 'comeback' && S.reopen(G).H.every(h => vk.C.hyps[h].p !== 2), 'swapping a module holding a killed part: comeback');

/* ---------- validate refuses bad links ---------- */
function refused(kills, what, rx) {
  const r = clone(BENCH); r.kills = kills;
  const x = S.validate(r);
  ok(!x.ok && x.parBill === null && x.swapBill === null && x.errors.length === 1 && rx.test(x.errors[0]), 'validate refuses ' + what + ' (' + x.errors.join(' / ') + ')');
}
refused([{ p: 0 }], 'a part upstream of the fault', /Supply does not come after the fault/);
refused([{ p: 1 }], 'the regulator, upstream of the dragged node', /Regulator does not come after the fault/);
refused([{ p: 5 }], 'a load on another branch', /Motor does not come after the fault/);
refused([{ m: 0 }], 'a module upstream', /Power board does not come after the fault/);
refused([{ m: 2 }], 'a module on another branch', /Motor harness does not come after the fault/);
refused([{ p: 4 }], 'the broken part itself', /Lamp is the broken part itself/);
refused([{ m: 3 }], 'the module holding the broken part', /Lamp unit holds the broken part/);
refused([{ p: 9 }], 'a missing part', /part that does not exist/);
refused([{ m: 4 }], 'a missing module', /module that does not exist/);
refused([{ p: 2, m: 1 }], 'a link naming both', /one part or one module/);
refused([{}], 'an empty link', /one part or one module/);
refused([null], 'a null link', /one part or one module/);
refused({ p: 2 }, 'kills that are not a list', /must be a list/);
refused([{ p: 2 }, { p: 2 }], 'a repeated link', /repeats/);
refused([{ p: 2 }, { m: 1 }, { p: 2 }, { m: 1 }, { p: 2 }, { m: 1 }, { p: 2 }, { m: 1 }, { p: 2 }], 'too many links', /Too many comeback links/);
const UP = clone(BENCH); UP.fault = [2, 0]; UP.kills = [{ m: 1 }];
ok(!S.validate(UP).ok && /holds the broken part/.test(S.validate(UP).errors[0]), 'validate refuses a module that holds the dead wire');
const UP2 = clone(BENCH); UP2.fault = [3, 7]; UP2.kills = [{ p: 4 }, { m: 0 }];  // a short on Wire B drags the rail: the Lamp and the Regulator
ok(!S.validate(UP2).errors.some(e => /come after|broken part|comeback/i.test(e)), 'a short stresses its sibling\'s load and the rail\'s driver');
ok(eq(S.validate(clone(Object.assign({}, BENCH, { kills: [] }))).par, v.par), 'an empty kills list is fine');

/* ---------- swapBill ---------- */
const sb = v.swapBill;
ok(sb.comeback === true && sb.m === 1 && eq(sb.line, [{ k: 'swap', m: 1 }]) && sb.total === 245, 'swapBill: the tempting swap of the Lamp harness, $245');
ok(eq(sb.root, v0.swapBill) && sb.root.m === 3, 'swapBill.root is the swap of the culprit\'s module, as without kills');
ok(sb.after && sb.after.exact && sb.after.total === 108 && eq(sb.after.line, [{ k: 'meter', p: 2 }, { k: 'open', m: 3 }, { k: 'fix', p: 4, mode: 7 }]),
  'swapBill.after: the return visit, meter the wire, open the unit, fix the lamp, $108');
ok(eq(sb.both, { min: 62, usd: 260, total: 353 }), 'swapBill.both: two visits, $353');
const ba = S.billOf(C, sb.line.concat([{ k: 'reopen' }], sb.after.line));
ok(ba.verdict === 'proven' && ba.total === sb.both.total, 'playing the swap, the reopen and the return visit costs swapBill.both');
ok(eq(S.swapBill(BENCH), sb), 'S.swapBill agrees with validate');
ok(vk.swapBill.comeback === undefined && eq(vk.swapBill, v0.swapBill), 'part kills alone leave swapBill as it was');

/* ---------- sanitize2 and share codes ---------- */
const sz = S.sanitize2(BENCH);
ok(eq(sz.kills, [{ m: 1 }, { p: 2 }]), 'sanitize2 keeps kills');
ok(eq(S.decode2(S.encode2(sz)), sz), 'share code round trip with kills');
ok(eq(S.sanitize2(Object.assign(clone(BENCH), { kills: [{ p: '5' }, { m: 0 }, { p: 5 }] })).kills, [{ p: 5 }, { m: 0 }]), 'numeric strings read, repeats dropped');
ok(S.sanitize2(Object.assign(clone(BENCH), { kills: [] })).kills === undefined, 'an empty list is dropped');
[[{ p: 'x' }], [{ p: 6 }], [{ m: 4 }], [{ p: 1, m: 0 }], [{}], [3], 'p5', [{ p: 1.5 }], new Array(9).fill({ p: 5 })].forEach((k, i) =>
  ok(S.sanitize2(Object.assign(clone(BENCH), { kills: k })) === null, 'sanitize2 refuses malformed kills ' + i));
const pz = S.sanitize2(PLAIN), codeP = S.encode2(pz);
ok(JSON.parse(Buffer.from(codeP.slice(5), 'base64').toString()).length === 8 && eq(S.decode2(codeP), pz), 'a rig without kills: the code is as before');
const ext = Object.assign(clone(sz), { modes2: 1 }), withBill = Object.assign(clone(sz), { shop: { rate: 120 } });
ok(eq(S.decode2(S.encode2(ext)), S.sanitize2(ext)) && eq(S.decode2(S.encode2(withBill)), S.sanitize2(withBill)), 'round trip with modes2 and with bill fields');
const arr = JSON.parse(Buffer.from(S.encode2(sz).slice(5), 'base64').toString());
ok(arr.length === 11 && arr[8] === 0 && arr[9] === 0 && eq(arr[10], [-2, 2]),'kills ride in an eleventh element: a module m as -(m + 1)');
function codeOf(a) { return 'KSG1.' + Buffer.from(JSON.stringify(a)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
ok(S.decode2(codeOf(arr.slice(0, 10).concat([7]))) === null && S.decode2(codeOf(arr.slice(0, 10).concat([['a']]))) === null && S.decode2(codeOf(arr.slice(0, 10).concat([[-9]]))) === null,
  'bad kills in a code are refused');

/* ---------- the generator option ---------- */
let gen = 0, genKills = 0;
for (let s = 0; s < 200; s++) {
  const level = s % 4, opt = level === 3 ? { nest: true, comebacks: true } : { comebacks: true }, seed = 31000 + s;
  const a = S.generate2(seed, level, opt), b = S.generate2(seed, level, opt);
  ok(eq(a, b), 'generate2 with comebacks is deterministic, seed ' + seed);
  gen++;
  if (!a.kills) continue;
  genKills++;
  const tag = 'generated comeback rig ' + seed + ' level ' + level;
  ok(a.kills.length === 1 && a.kills[0].m !== undefined && (a.fault[1] === 7 || a.fault[1] === 8), tag + ': one module link on a short or a high');
  const va = S.validate(a, 400000);
  ok(va.ok && va.exact, tag + ': validates exactly');
  if (!va.ok) continue;
  const pl = S.replay(va.C, va.line), cu = S.culprit(va.C);
  ok(pl.H.length === 1 && !pl.comeback, tag + ': the par line still proves the culprit');
  const fin = S.billOf(va.C, va.parBill.line);
  ok(fin.verdict === 'proven', tag + ': parBill line proven, no comeback');
  const w = va.swapBill;
  ok(w && w.comeback && w.m === a.kills[0].m && w.after && w.both, tag + ': swapBill shows the comeback and the return visit');
  const g = S.replay(va.C, w.line);
  ok(g.verdict === 'comeback', tag + ': the tempting swap closes as a comeback');
  const r = S.reopen(g);
  ok(r && r.H.indexOf(va.C.trueH) >= 0 && !r.solved, tag + ': reopened with the culprit still a suspect');
  const done = S.billOf(va.C, w.line.concat([{ k: 'reopen' }], w.after.line));
  ok(done.verdict === 'proven' && done.total <= w.both.total, tag + ': the return visit proves the culprit within swapBill.both');
  ok(cu && S.sanitize2(a) && eq(S.decode2(S.encode2(S.sanitize2(a))), S.sanitize2(a)), tag + ': code round trip');
}
ok(genKills >= 40, 'the option adds a comeback on at least 40 of 200 seeds (' + genKills + ')');
ok(eq(S.generate2(4242, 1), S.generate2(4242, 1, {})), 'without the option, as before');

/* ---------- brute force: reopen's remaining hypotheses in random play ---------- */
// The rules, again (copied from test-signal-bill.js).
const NONE = { l: 0, s: 'steady' };
const sig = (l, s) => (l <= 0 ? NONE : { l: Math.min(3, l), s });
const BAD = ['steady', 'clock', 'slow', 'rounded', 'noisy', 'gappy'];
const worst = (a, b) => (BAD.indexOf(a) > BAD.indexOf(b) ? a : b);
const SHAPE_NO = { steady: 0, clock: 1, rounded: 2, noisy: 3, gappy: 4, slow: 5 };
const num = x => (x.l === 0 ? 0 : x.l * 8 + SHAPE_NO[x.s]);
const coarseOf = x => (x.l === 0 ? 'none' : x.l + (x.s === 'steady' ? 's' : 'f'));
function transfer(t, A, B, on, setting) {
  if (t === 'limit') return A.l > setting ? sig(A.l, 'gappy') : A;
  if (t === 'sensor') return sig(A.l, 'steady');
  if (t === 'supply') return sig(2, 'steady');
  if (t === 'clock') return sig(2, 'clock');
  if (t === 'wire' || t === 'fuse' || t === 'load' || t === 'meter') return A;
  if (t === 'switch') return on ? A : NONE;
  if (t === 'not') return A.l === 0 ? sig(2, 'steady') : NONE;
  if (A.l === 0 && t !== 'or') return NONE;
  if (t === 'regulator') return sig(2, A.s === 'noisy' ? 'steady' : A.s);
  if (t === 'buffer') return sig(2, A.s);
  if (t === 'filter') return sig(A.l, A.s === 'noisy' ? 'steady' : A.s === 'clock' ? 'rounded' : A.s);
  if (t === 'divider') return sig(A.l, A.s === 'clock' || A.s === 'rounded' ? 'slow' : A.s);
  if (t === 'and') {
    if (B.l === 0) return NONE;
    const l = Math.min(A.l, B.l);
    if (A.s === 'steady') return sig(l, B.s);
    if (B.s === 'steady') return sig(l, A.s);
    return sig(l, worst(A.s, B.s));
  }
  if (t === 'or') {
    if (A.l === 0 && B.l === 0) return NONE;
    if (A.l > B.l) return A;
    if (B.l > A.l) return B;
    return sig(A.l, worst(A.s, B.s));
  }
  throw new Error('unknown type ' + t);
}
const VALID = {
  dead: () => true,
  stuck: t => ['switch', 'buffer', 'regulator', 'and', 'or', 'not', 'divider'].includes(t),
  weak: t => ['supply', 'clock', 'wire', 'regulator', 'buffer'].includes(t),
  noisy: t => ['supply', 'regulator', 'filter', 'wire'].includes(t),
  gappy: t => ['wire', 'switch', 'fuse'].includes(t),
  rounded: t => ['buffer', 'wire', 'filter'].includes(t),
  slow: t => t === 'clock',
  short: t => ['load', 'buffer', 'regulator', 'filter', 'wire'].includes(t),
  high: (t, ext) => t === 'sensor' || (ext && ['supply', 'regulator', 'buffer', 'wire'].includes(t)),
  trips: t => t === 'limit',
  drift: t => t === 'sensor'
};
const MODE_NAMES = ['dead', 'stuck', 'weak', 'noisy', 'gappy', 'rounded', 'slow', 'short', 'high', 'trips', 'drift'];
const isExt = rig => !!rig.modes2 || rig.parts.some(p => p.t === 'limit' || p.t === 'sensor');
function broken(mode, X) {
  if (mode === 'trips') return X;
  if (mode === 'dead' || mode === 'short') return NONE;
  if (mode === 'high') return X.l === 0 ? NONE : sig(Math.min(3, X.l + 1), X.s);
  if (mode === 'drift') return X.l <= 1 ? NONE : sig(X.l - 1, X.s);
  if (mode === 'stuck') return sig(2, 'steady');
  if (X.l === 0) return NONE;
  if (mode === 'weak') return sig(Math.max(1, X.l - 1), X.s);
  if (mode === 'noisy') return sig(X.l, 'noisy');
  if (mode === 'gappy') return sig(X.l, 'gappy');
  if (mode === 'rounded') return X.s === 'clock' ? sig(X.l, 'rounded') : X;
  if (mode === 'slow') return X.s === 'clock' ? sig(X.l, 'slow') : X;
}
function run(rig, pos, fault) {
  const P = rig.parts, out = new Array(P.length);
  const idx = P.map((_, i) => i).sort((a, b) => P[a].x - P[b].x || a - b);
  const pulled = fault && fault.mode === 'short' ? P[fault.p].i[0] : -1;
  for (const i of idx) {
    const p = P[i];
    const setting = (p.max === undefined ? 2 : p.max) - (fault && fault.p === i && fault.mode === 'trips' ? 1 : 0);
    let o = transfer(p.t, p.i.length ? out[p.i[0]] : NONE, p.i.length > 1 ? out[p.i[1]] : NONE, p.t === 'switch' ? pos[i] : 0, setting);
    if (fault && fault.p === i) o = broken(fault.mode, o);
    if (i === pulled) o = o.l <= 1 ? NONE : sig(o.l - 1, o.s);
    out[i] = o;
  }
  return out;
}
const isOutput = t => t === 'load' || t === 'meter';
function world(rig) {
  const P = rig.parts, switches = P.map((p, i) => (p.t === 'switch' ? i : -1)).filter(i => i >= 0);
  const settings = [];
  for (let c = 0; c < 1 << switches.length; c++) { const pos = {}; switches.forEach((s, b) => { pos[s] = (c >> b) & 1; }); settings.push(pos); }
  const faults = [], ext = isExt(rig);
  P.forEach((p, i) => MODE_NAMES.forEach((m, mi) => { if (VALID[m](p.t, ext)) faults.push({ p: i, mode: m, mi }); }));
  const sims = faults.map(f => settings.map(pos => run(rig, pos, f)));
  const RM = rig.modules || [], parentOf = RM.map((_, k) => RM.findIndex(o => (o.sub || []).includes(k)));
  const holds = k => RM[k].parts.concat(...(RM[k].sub || []).map(holds));
  const mods = RM.map((m, k) => {
    const inside = new Set(holds(k)), portSet = new Set();
    for (const q of inside) {
      if (isOutput(P[q].t)) portSet.add(q);
      P.forEach((r, j) => { if (!inside.has(j) && r.i.includes(q)) portSet.add(q); });
    }
    let depth = 1, a = parentOf[k];
    const around = [];
    while (a >= 0) { depth++; around.push(a); a = parentOf[a]; }
    return { inside, ports: portSet, parent: parentOf[k], depth, around };
  });
  return { switches, settings, faults, sims, mods };
}
const cfgOf = (W, pos) => W.switches.reduce((c, s, b) => c | (pos[s] << b), 0);
function view(rig, W, sim, cfg, metered, scoped) {
  const v2 = [];
  rig.parts.forEach((p, i) => { if (isOutput(p.t)) v2.push('c' + i + coarseOf(sim[cfg][i])); });
  for (const i of [...scoped].sort((a, b) => a - b)) v2.push('s' + i + num(sim[cfg][i]));
  for (const i of [...metered].sort((a, b) => a - b)) if (!scoped.has(i)) v2.push('m' + i + sim[cfg][i].l);
  return v2.join(' ');
}
// The comeback rules, written again from the brief: a fix on a killed part, or a swap of a module without the
// fault that is killed, holds a killed part or holds a killed module, closes as a comeback; reopening drops the
// replaced target's suspects.
function brutePlay(rig, seed, tag) {
  const W = world(rig), va = S.validate(rig, 400000);
  if (!va.ok) return false;
  const Cc = va.C, f = { p: rig.fault[0], mi: rig.fault[1] }, t = W.faults.findIndex(x => x.p === f.p && x.mi === f.mi);
  const kp = new Set(rig.kills.filter(k => k.p !== undefined).map(k => k.p)), km = rig.kills.filter(k => k.m !== undefined).map(k => k.m);
  const swapComes = m => !W.mods[m].inside.has(f.p) && (km.includes(m) || [...kp].some(p => W.mods[m].inside.has(p)) || km.some(k => W.mods[k].around.includes(m)));
  const pos0 = {}; W.switches.forEach(s => { pos0[s] = rig.parts[s].on ? 1 : 0; });
  let cfg = cfgOf(W, pos0), met = new Set(), sco = new Set(), dropped = new Set();
  const snaps = [];
  const snap = () => snaps.push({ cfg, met: new Set(met), sco: new Set(sco) });
  const mine = () => W.faults.map((x, i) => i).filter(i => !dropped.has(W.faults[i].p) &&
    snaps.every(z => view(rig, W, W.sims[i], z.cfg, z.met, z.sco) === view(rig, W, W.sims[t], z.cfg, z.met, z.sco))).map(i => W.faults[i].p + ':' + W.faults[i].mi).sort();
  const theirs = G2 => S.hypsLeft(G2).map(h => h.p + ':' + h.mode).sort();
  snap();
  const Rn = S.rng(seed);
  let G2 = S.newGame(Cc), reopens = 0;
  for (let i = 0; i < 40 && !G2.failed; i++) {
    const r = Rn(), n = rig.parts.length, M = W.mods.length;
    let a;
    if (r < 0.12) {                                              // replace a killed target
      const k = rig.kills[Math.floor(Rn() * rig.kills.length)];
      if (k.m !== undefined) a = { k: 'swap', m: k.m };
      else a = { k: 'fix', p: k.p, mode: S.modesFor(rig.parts[k.p].t, rig)[0] };
    } else if (r < 0.17 && M) a = { k: 'swap', m: Math.floor(Rn() * M) };
    else if (r < 0.22) { const p = Math.floor(Rn() * n), ms = S.modesFor(rig.parts[p].t, rig); a = { k: 'fix', p, mode: ms[Math.floor(Rn() * ms.length)] }; }
    else if (r < 0.35) a = { k: 'flip', p: Math.floor(Rn() * n) };
    else if (r < 0.5 && M) a = { k: 'open', m: Math.floor(Rn() * M) };
    else a = { k: Rn() < 0.5 ? 'meter' : 'scope', p: Math.floor(Rn() * n) };
    if (a.k === 'fix' && a.p === f.p) continue;                 // keep the case going
    if (a.k === 'swap' && W.mods[a.m].inside.has(f.p)) continue;
    const stp = S.act(G2, a);
    if (!stp) continue;
    if (a.k === 'meter') met.add(a.p);
    else if (a.k === 'scope') { sco.add(a.p); met.delete(a.p); }
    else if (a.k === 'flip') cfg ^= 1 << W.switches.indexOf(a.p);
    if (a.k === 'fix' || a.k === 'swap') {
      const comes = a.k === 'fix' ? kp.has(a.p) : swapComes(a.m);
      ok(comes === (G2.verdict === 'comeback'), tag + ': step ' + stp.n + ' ' + a.k + ' comeback is ' + comes);
      const gone = a.k === 'fix' ? [a.p] : [...W.mods[a.m].inside];
      gone.forEach(p => dropped.add(p));
      if (comes) {
        const before = theirs(G2);
        G2 = S.reopen(G2);
        reopens++;
        ok(eq(theirs(G2), mine()), tag + ': after reopen ' + reopens + ' the suspects agree (' + theirs(G2).length + ' vs ' + mine().length + ')');
        ok(theirs(G2).length <= before.length && theirs(G2).indexOf(f.p + ':' + f.mi) >= 0, tag + ': reopen keeps the culprit');
        continue;
      }
    }
    snap();
    ok(eq(theirs(G2), mine()), tag + ': step ' + stp.n + ' suspects agree');
  }
  return reopens > 0;
}
let bruteRigs = 0, bruteReopened = 0;
for (let s = 0; bruteRigs < 40 && s < 400; s++) {
  const level = s % 4, rig = S.generate2(52000 + s, level, level === 3 ? { nest: true, comebacks: true } : { comebacks: true });
  if (!rig.kills) continue;
  // Some rigs get a part link too: a stressed part outside the killed module.
  const down = S.stressed(rig, rig.fault[0], rig.fault[1]);
  if (s % 2 && down.length) rig.kills.push({ p: down[s % down.length] });
  if (!S.validate(rig).ok) { ok(false, 'brute rig ' + s + ' validates'); continue; }
  bruteRigs++;
  for (let g = 0; g < 3; g++) if (brutePlay(rig, 900 + s * 3 + g, 'brute rig ' + (52000 + s) + ' game ' + g)) bruteReopened++;
}
ok(bruteRigs === 40, 'brute force on 40 rigs with kills (' + bruteRigs + ')');
ok(bruteReopened >= 60, 'at least 60 of the 120 random games reopened a comeback (' + bruteReopened + ')');

console.log('signal comeback: ' + genKills + ' of ' + gen + ' generated rigs with a comeback, brute force on ' + bruteRigs + ' rigs (' + bruteReopened +
  ' games reopened), ' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed'));
process.exit(fails ? 1 : 0);
