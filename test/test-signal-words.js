/* Words and the two opt-in actions (see ASK and COMPARE, and the skin tables, in src/signal.js).

   Checked here: every skin's table is complete (levels, shapes, chips, glow, tools, every mode with a name, a line and
   a past, every part type with a name and a line, every sense with one phrase per reading of SENSE_READS, every
   verdict, the signoff, the ask and compare labels); the phone skin counts as electrical and the kitchen skin uses no
   electric word anywhere; every type line, in every skin, is checked claim by claim against xfer() for every input
   (each sentence's claim is a table of what it promises, and the template must say it); and ask and compare: costs on
   the step and the bill, the first free ask, refusals, readings, replay, reopen, time limits, share codes, sanitize2,
   and that hypotheses, par, parBill and the par line are the same with and without them.
   Usage: node test/test-signal-words.js [generated rigs per level, default 6] */
'use strict';
const S = require('../src/signal.js');
const PER = +process.argv[2] || 6;
let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = x => JSON.parse(JSON.stringify(x));
const t00 = Date.now();
const SKINS = ['electric', 'plumbing', 'network', 'process', 'car', 'aircraft', 'phone', 'kitchen', 'hvac', 'clinic', 'garden', 'bike', 'text'];
const ELECTRIC = /\b(voltage|volts?|ripple|clock|edges|scope|DC|power|circuit|current|amps?)\b/i;
const vals = x => (typeof x === 'string' ? [x] : Object.keys(x).reduce((a, k) => a.concat(vals(x[k])), []));

/* ---------- 1. the tables ---------- */
ok(eq(Object.keys(S.SKIN_WORDS).sort(), SKINS.slice().sort()), 'the eight skins: ' + Object.keys(S.SKIN_WORDS).join());
ok(S.ELECTRICAL_SKINS.phone && !S.ELECTRICAL_SKINS.kitchen, 'phone is electrical, kitchen is not');
for (const sk of SKINS) {
  const W = S.SKIN_WORDS[sk];
  ok(W.levels.length === 4 && W.shapes.length === 6 && W.chip.length === 4 && W.glow.length === 4, sk + ': levels, shapes, chips, glow');
  ok(['unit', 'meter', 'scope', 'outs', 'steady', 'flicker', 'signoff'].every(k => typeof W[k] === 'string' && W[k].length > 1), sk + ': tools, unit, outs, steady, flicker, signoff');
  ok(S.MODES.every(m => W.modes[m] && W.modes[m].length === 3 && W.modes[m].every(x => typeof x === 'string' && x.length > 2)), sk + ': every mode has a name, a line and a past');
  ok(S.MODES.every((m, i) => S.modeName(sk, i) === W.modes[m][0] && S.modeLine(sk, m) === W.modes[m][1] && S.modePast(sk, i) === W.modes[m][2]), sk + ': mode lookups');
  ok(S.TYPES2.every(t => S.typeName(sk, t) && S.typeLine(sk, t) && !/[{}]/.test(S.typeLine(sk, t))), sk + ': every part type has a name and a filled line');
  for (const sn of S.SENSES) {
    const w = W.senses[sn];
    ok(w && typeof w[0] === 'string' && w[0] && w[1].length === S.SENSE_READS[sn].length && w[1].every(x => typeof x === 'string' && x), sk + ': sense ' + sn + ' has an action and ' + S.SENSE_READS[sn].length + ' phrases');
    ok(S.senseName(sk, sn) === w[0] && w[1].every((x, c) => S.senseWord(sk, sn, c) === x), sk + ': senseName and senseWord for ' + sn);
  }
  ok(['cleared', 'cleared-hunch', 'missed', 'false-alarm'].every(v => W.verdicts[v].length === 2 && S.verdictWord(sk, v).length > 3 && S.verdictLine(sk, v).length > 10), sk + ': every verdict has a label and a line');
  ok(S.askWord(sk).length > 3 && S.askLine(sk).length > 10 && S.compareWord(sk).length > 3 && S.compareLine(sk).length > 10, sk + ': ask and compare words');
  const words = vals(W).join(' | ') + ' | ' + S.TYPES2.map(t => S.typeLine(sk, t)).join(' | ');
  ok(!/!/.test(words), sk + ': no exclamation marks');
  ok(!/\b(colour|behaviour|centre|metre|tyre|programme|grey|aluminium|organis|realis|analys(?!is))/i.test(words), sk + ': US spelling');
  ok(!/[^\x20-\x7e]/.test(words), sk + ': plain ASCII text');
  if (!S.ELECTRICAL_SKINS[sk]) {
    const m = ELECTRIC.exec(words);
    ok(!m, sk + ': no electric word anywhere in its table or lines' + (m ? ' -> ' + words.slice(Math.max(0, m.index - 40), m.index + 20) : ''));
  }
}
{
  const P = S.SKIN_WORDS.phone, K = S.SKIN_WORDS.kitchen;
  ok(P.meter === 'multimeter' && P.scope === 'scope' && P.outs === 'screens, lights and speakers' && P.flicker === 'flickering', 'phone: tools and outs');
  ok(eq(P.levels, ['no power', 'low power', 'normal power', 'too much power']) && eq(P.glow, ['off', 'dim', 'working', 'too hot']) && eq(P.shapes, S.SKIN_WORDS.electric.shapes), 'phone: levels, glow, shapes as electric');
  ok(eq(S.MODES.slice(0, 11).map(m => P.modes[m][0]), ['Open', 'Stuck on', 'Weak', 'Noisy', 'Intermittent', 'Soft pulses', 'Slow', 'Shorted', 'Overvoltage', 'Cuts out early', 'Reads low']), 'phone: mode names');
  ok(eq(S.TYPES2.slice(0, 16).map(t => P.types[t]), ['Charger', 'Clock crystal', 'Trace', 'Button', 'Fuse', 'Power chip', 'Driver chip', 'Filter', 'Divider', 'Logic gate', 'Either-source', 'Inverter', 'Screen, speaker or radio', 'Indicator', 'Thermal cutoff', 'Sensor']), 'phone: type names');
  ok(P.signoff === 'Hand it back working' && eq(['cleared', 'cleared-hunch', 'missed', 'false-alarm'].map(v => P.verdicts[v][0]), ['Passed the check', 'Passed on a hunch', 'Missed fault', 'Replaced a good part']), 'phone: signoff and verdicts');
  ok(/whine/.test(P.senses.sound[1].join()) && /click/.test(P.senses.sound[1].join()) && /burnt/.test(P.senses.smell[1][1]) && /water/.test(P.senses.look[1][1]) && /pin/.test(P.senses.look[1][2]) && /fuse/.test(P.senses.look[1][3]), 'phone: a repair tech\'s senses');
  ok(K.meter === 'taste' && K.scope === 'close look' && K.outs === 'dishes and timers' && K.steady === 'even' && K.flicker === 'uneven', 'kitchen: tools and outs');
  ok(eq(K.levels, ['nothing', 'underdone', 'just right', 'overdone']) && eq(K.shapes, ['even', 'in batches', 'late', 'lumpy', 'patchy', 'slow to set']) && eq(K.glow, ['raw', 'pale', 'just right', 'burnt']), 'kitchen: levels, shapes, glow');
  ok(eq(S.MODES.slice(0, 11).map(m => K.modes[m][0]), ['Missing', 'Always on', 'Under-done', 'Lumpy', 'Patchy', 'Slow to set', 'Slow', 'Boiled over', 'Over-done', 'Cuts out early', 'Reads low']), 'kitchen: mode names');
  ok(/burner it shares/.test(K.modes.short[1]), 'kitchen: a pot that boils over starves the burner it shares');
  ok(eq(S.TYPES2.slice(0, 16).map(t => K.types[t]), ['Pantry', 'Timer', 'Step', 'Burner', 'Food safety check', 'Thermostat', 'Extra heat', 'Sieve', 'Portioning', 'Combine', 'Either pan', 'Resting step', 'Dish', 'Thermometer', 'Overflow', 'Probe']), 'kitchen: type names');
  ok(K.signoff === 'Send it out' && eq(['cleared', 'cleared-hunch', 'missed', 'false-alarm'].map(v => K.verdicts[v][0]), ['Sent out right', 'Sent out on a hunch', 'Sent out wrong', 'Remade a good dish']), 'kitchen: signoff and verdicts');
  ok(/sizzle/.test(K.senses.sound[1].join()) && /boil/.test(K.senses.sound[1].join()) && K.senses.sound[1][0] === 'silence' && K.senses.smell[1][1] === 'burnt', 'kitchen: a cook\'s senses');
  ok(S.askWord('car') === 'Ask the owner' && S.compareWord('car') === 'Bring in a known-good car' && S.askWord('kitchen') === 'Ask the cook' && S.compareWord('kitchen') === 'Taste a dish made right', 'ask and compare labels: car and kitchen');
  ok(S.askWord('nonsense') === S.askWord('electric') && S.compareWord('__proto__') === S.compareWord('electric'), 'unknown skins read as electric');
}

/* ---------- 2. type lines: every claim against xfer() ---------- */
const L = c => c >> 3, H = c => c & 7, SIG = S.SIG;
const RANK = { 0: 0, 1: 1, 5: 2, 2: 3, 3: 4, 4: 5 };          // steady < clock < slow < rounded < noisy < gappy
const worse = (x, y) => (RANK[x] >= RANK[y] ? x : y);
// For each type: [phrases (any one must be in the template), keys (placeholders it must use), holds(a, b, on, max, out)].
const CLAIMS = {
  supply: [[['puts out {normal}, {steady}'], ['normal', 'steady'], (a, b, on, mx, o) => o === 16]],
  clock: [[['puts out {normal} in this pattern: {clock}'], ['normal', 'clock'], (a, b, on, mx, o) => o === 17]],
  wire: [[['exactly what went in'], [], (a, b, on, mx, o) => o === a]],
  'switch': [[['On, it passes on what it gets, unchanged'], [], (a, b, on, mx, o) => !on || o === a],
    [['off, it gives {none}'], ['none'], (a, b, on, mx, o) => on || o === 0]],
  fuse: [[['While it is good it passes on what it gets, unchanged'], [], (a, b, on, mx, o) => o === a],
    [['when it fails it gives {none}', 'when it blows it gives {none}'], ['none'], (a, b, on, mx, o) => S.hurt(0, o) === 0]],
  regulator: [[['Holds its output at {normal} whatever level comes in'], ['normal'], (a, b, on, mx, o) => !a || L(o) === 2],
    [['turns {noisy} into {steady}'], ['noisy', 'steady'], (a, b, on, mx, o) => !a || H(a) !== 3 || H(o) === 0],
    [['Other patterns pass'], [], (a, b, on, mx, o) => !a || H(a) === 3 || H(o) === H(a)],
    [['{none} in still gives {none}'], ['none'], (a, b, on, mx, o) => a || o === 0],
    [['look fine while its feed is {weak} or {high}'], ['weak', 'high'], (a, b, on, mx, o) => (L(a) !== 1 && L(a) !== 3) || L(o) === 2]],
  buffer: [[['Gives {normal} even from {weak} or {high}, with the same pattern', 'back to {normal}, keeping the pattern', '{normal} goes out with the same pattern'], ['normal'], (a, b, on, mx, o) => !a || o === SIG(2, H(a))],
    [['{none} in still gives {none}'], ['none'], (a, b, on, mx, o) => a || o === 0],
    [['a bad feed before it can look fine after it', 'a {weak} feed before it looks fine after it'], ['weak'], (a, b, on, mx, o) => (L(a) !== 1 && L(a) !== 3) || L(o) === 2]],
  filter: [[['{noisy} becomes {steady}', '{noisy} comes out {steady}'], ['noisy', 'steady'], (a, b, on, mx, o) => !a || H(a) !== 3 || o === SIG(L(a), 0)],
    [['{clock} becomes {rounded}', '{clock} comes out {rounded}'], ['clock', 'rounded'], (a, b, on, mx, o) => !a || H(a) !== 1 || o === SIG(L(a), 2)],
    [['at the same level', 'just as done as before'], [], (a, b, on, mx, o) => L(o) === L(a)],
    [['Anything else passes unchanged'], [], (a, b, on, mx, o) => (a && (H(a) === 3 || H(a) === 1)) || o === a]],
  divider: [[['{clock} or {rounded} comes out {slow}', 'done {clock} or coming out {rounded} ends up {slow}'], ['clock', 'rounded', 'slow'], (a, b, on, mx, o) => !a || (H(a) !== 1 && H(a) !== 2) || o === SIG(L(a), 5)],
    [['at the same level', 'just as done as before'], [], (a, b, on, mx, o) => L(o) === L(a)],
    [['Anything else passes unchanged'], [], (a, b, on, mx, o) => (a && (H(a) === 1 || H(a) === 2)) || o === a]],
  and: [[['if either has {none}, it gives {none}'], ['none'], (a, b, on, mx, o) => (a && b) || o === 0],
    [['the lower level of the two'], [], (a, b, on, mx, o) => !a || !b || L(o) === Math.min(L(a), L(b))],
    [['if one input is {steady}, the other one\'s pattern gets through'], ['steady'], (a, b, on, mx, o) => !a || !b || ((H(a) !== 0 || H(o) === H(b)) && (H(b) !== 0 || H(o) === H(a)))],
    [['two patterns give the worse one'], [], (a, b, on, mx, o) => !a || !b || !H(a) || !H(b) || H(o) === worse(H(a), H(b))]],
  or: [[['it gives {none} only when both inputs have {none}'], ['none'], (a, b, on, mx, o) => (o === 0) === (a === 0 && b === 0)],
    [['passes on the input with the higher level'], [], (a, b, on, mx, o) => (L(a) > L(b) ? o === a : L(b) > L(a) ? o === b : true)],
    [['on a tie it gives the worse pattern of the two'], [], (a, b, on, mx, o) => L(a) !== L(b) || !a || o === SIG(L(a), worse(H(a), H(b)))]],
  not: [[['{none} in gives {normal}, {steady} out'], ['none', 'normal', 'steady'], (a, b, on, mx, o) => a || o === 16],
    [['anything else in gives {none}'], ['none'], (a, b, on, mx, o) => !a || o === 0]],
  load: [[['Looking is free'], [], (a, b, on, mx, o) => o === a],
    [['roughly'], [], (a, b, on, mx, o) => S.coarse(o) === (a ? L(a) * 2 + (H(a) ? 1 : 0) : 0)]],
  limit: [[['At or below the setting it passes on what it gets, unchanged'], [], (a, b, on, mx, o) => L(a) > mx || o === a],
    [['trips and resets', 'keeps the same level but with this pattern: {gappy}'], ['gappy'], (a, b, on, mx, o) => L(a) <= mx || o === SIG(L(a), 4)]],
  sensor: [[['always {steady}, so the pattern never gets through'], ['steady'], (a, b, on, mx, o) => H(o) === 0 && L(o) === L(a)],
    [['{none} in gives {none}'], ['none'], (a, b, on, mx, o) => a || o === 0]],
  // The gate family (see LOGIC). The selector and the voter take three inputs: their claims are checked over every third input.
  nand: [[['Gives {none} only while every one of its inputs has something'], ['none'], (a, b, on, mx, o) => (o === 0) === (a !== 0 && b !== 0)],
    [['If any input has {none}, it gives {normal}, {steady}'], ['none', 'normal', 'steady'], (a, b, on, mx, o) => (a && b) || o === 16]],
  nor: [[['Gives {normal}, {steady} only while every one of its inputs has {none}'], ['none', 'normal', 'steady'], (a, b, on, mx, o) => (o === 16) === (!a && !b)],
    [['If any input has something, it gives {none}'], ['none'], (a, b, on, mx, o) => (!a && !b) || o === 0]],
  xor: [[['Gives {normal}, {steady} while exactly one of its two inputs has something'], ['normal', 'steady'], (a, b, on, mx, o) => ((a !== 0) === (b !== 0)) || o === 16],
    [['When both do, or neither does, it gives {none}'], ['none'], (a, b, on, mx, o) => ((a !== 0) !== (b !== 0)) || o === 0]],
  sel: [[['While its third input, the select line, has {none}, it passes its first input on unchanged'], ['none'], (a, b) => S.xferN('sel', [a, b, 0]) === a],
    [['with anything on the select line it passes its second input instead'], [], (a, b) => S.CODES.every(c => !c || S.xferN('sel', [a, b, c]) === b)]],
  vote: [[['gives the middle level of the three'], [], (a, b) => S.CODES.every(c => L(S.xferN('vote', [a, b, c])) === [L(a), L(b), L(c)].sort((x, y) => x - y)[1])],
    [['Where inputs tie at that level it takes the worst pattern among them'], [], (a, b) => S.CODES.every(c => { const o = S.xferN('vote', [a, b, c]); return !o || H(o) === [a, b, c].filter(x => L(x) === L(o)).map(H).reduce((p, q) => worse(p, q), 0); })]],
  cmp: [[['It gives {normal}, {steady} while its first input is at a higher level than its second'], ['normal', 'steady'], (a, b, on, mx, o) => L(a) <= L(b) || o === 16],
    [['and {none} otherwise'], ['none'], (a, b, on, mx, o) => L(a) > L(b) || o === 0]]
};
CLAIMS.meter = CLAIMS.load;
let truthChecks = 0;
for (const t of S.TYPES2) {
  ok(CLAIMS[t], t + ': has a claim table');
  for (const [phrases, , holds] of CLAIMS[t] || []) {
    let bad = null;
    for (const a of S.CODES) for (const b of S.CODES) for (const on of [0, 1]) for (const mx of [1, 2, 3]) {
      const o = S.xfer(t, a, b, on, t === 'limit' ? mx : undefined), mm = t === 'limit' ? mx : 2;
      truthChecks++;
      if (!bad && !holds(a, b, on, mm, o)) bad = [a, b, on, mx, o];
    }
    ok(!bad, t + ': "' + phrases[0] + '" holds for every input' + (bad ? ' (fails at ' + bad.join(',') + ')' : ''));
  }
}
// Every skin's line says every claim of its type: some phrasing of it, filled with that skin's own words, is in the
// filled line (so a skin may write a word out instead of using its placeholder, and still has to say the same thing).
const FILL = {};
['none', 'weak', 'normal', 'high'].forEach((k, i) => { FILL[k] = sk => (S.SKIN_WORDS[sk].say || S.SKIN_WORDS[sk].levels)[i]; });   // say: the level as a noun
['steady', 'clock', 'rounded', 'noisy', 'gappy', 'slow'].forEach((k, i) => { FILL[k] = sk => S.SKIN_WORDS[sk].shapes[i]; });
const fillIn = (sk, ph) => ph.replace(/\{(\w+)\}/g, (m, k) => FILL[k](sk)).toLowerCase();
const changedLines = [];
for (const sk of SKINS) for (const t of S.TYPES2) {
  const own = S.SKIN_WORDS[sk].lines[t], tpl = own || S.TYPE_LINES[t], line = S.typeLine(sk, t);
  ok(typeof tpl === 'string' && tpl.length > 20, sk + ' ' + t + ': has a template');
  if (!tpl) continue;
  for (const [phrases, keys] of CLAIMS[t]) {
    ok(phrases.some(ph => line.toLowerCase().includes(fillIn(sk, ph))), sk + ' ' + t + ': says "' + phrases[0] + '" (line: ' + line + ')');
    for (const k of keys) ok(line.toLowerCase().includes(FILL[k](sk).toLowerCase()), sk + ' ' + t + ': the line names ' + k + ' as "' + FILL[k](sk) + '"');
  }
  const sentences = line.split(/[.] /).length;
  ok(sentences <= 3 && line.length <= 240, sk + ' ' + t + ': short (' + sentences + ' sentences, ' + line.length + ' characters)');
  ok(/^[A-Z]/.test(line) && /[.]$/.test(line), sk + ' ' + t + ': a sentence, capitalized');
  changedLines.push(sk + ' ' + t);
}
// The old regulator line read like a rule; the new one leads with what the part does.
ok(/^Holds its output at normal voltage whatever level comes in, and turns ripple into steady/.test(S.typeLine('electric', 'regulator')), 'electric regulator line: ' + S.typeLine('electric', 'regulator'));
ok(/trips and resets/.test(S.typeLine('electric', 'limit')) && /sputtering/.test(S.typeLine('plumbing', 'limit')), 'the limit line says it cycles, in the skin\'s shape word');

/* ---------- 3. ask and compare ---------- */
const base = S.generate2(4242, 1);
function withAC(r, q, c) { const x = clone(r); if (q !== undefined) x.questions = q; if (c) x.compare = 1; return S.sanitize2(x); }
{
  const r0 = S.sanitize2(clone(base)), r1 = withAC(base, 3, 1);
  ok(r1.questions === 3 && r1.compare === 1 && r0.questions === undefined && r0.compare === undefined, 'sanitize2 keeps questions and compare, adds nothing otherwise');
  [0, 13, -1, 2.5, 'x', null, true].forEach(q => ok(withAC(base, q).questions === undefined, 'sanitize2 drops questions ' + JSON.stringify(q)));
  ok(withAC(base, '4').questions === 4 && withAC(base, 12).questions === 12 && withAC(base, 1).questions === 1, 'sanitize2: questions 1 to 12, a numeric string read');
  ok(S.sanitize2(Object.assign(clone(base), { compare: 'yes' })).compare === 1, 'sanitize2: compare is a flag');
  ok(S.sanitize2(Object.assign(clone(base), { time: { ask: 0, compare: 30 } })).time.ask === 0 && S.sanitize2(Object.assign(clone(base), { time: { ask: 121, compare: 0 } })).time === undefined, 'sanitize2: ask 0 to 120, compare 1 to 120 minutes');
}
function sameSearch(ra, rb, tag) {
  const va = S.validate(ra, 400000), vb = S.validate(rb, 400000);
  ok(va.ok === vb.ok && va.par === vb.par && eq(va.line, vb.line) && eq(va.parBill, vb.parBill), tag + ': par, line and parBill unchanged');
  if (va.C && vb.C) ok(eq(va.C.hyps.map(h => [h.p, h.m, Array.from(h.sig)]), vb.C.hyps.map(h => [h.p, h.m, Array.from(h.sig)])) && va.C.trueH === vb.C.trueH, tag + ': the same hypotheses');
  return [va, vb];
}
let acRigs = 0, acSteps = 0;
for (let level = 0; level <= 3; level++) for (let s = 0; s < PER; s++) {
  const seed = 5100 + level * 100 + s, opt = s % 3 === 0 ? { senses: true } : s % 3 === 1 ? { inspect: true } : undefined;
  const r0 = S.generate2(seed, level, opt), r1 = withAC(r0, 1 + (s % 12), 1);
  for (const k of ['skin', 'manual']) if (r0[k] !== undefined) r1[k] = r0[k];
  const [v0, v1] = sameSearch(r0, r1, 'level ' + level + ' seed ' + seed);
  if (!v0.ok || !v1.ok) continue;
  acRigs++;
  ok(eq(S.listActions(v0.C, { cfg: v0.C.cfg0, met: 0, sco: 0, opn: 0, sen: v0.C.senses ? [] : undefined }), S.listActions(v1.C, { cfg: v1.C.cfg0, met: 0, sco: 0, opn: 0, sen: v1.C.senses ? [] : undefined })), seed + ': ask and compare are not search actions');
  // Play the par line with asks and a compare woven in: the same hypotheses after every step, the same verdict.
  const G0 = S.newGame(v0.C), G1 = S.newGame(v1.C), T = v1.C.bill.time;
  ok(eq(G1.asked, []) && G1.compared === false && G0.asked === undefined && G0.compared === undefined, seed + ': the new keys only on rigs that have them');
  ok(S.act(G0, { k: 'ask', q: 0 }) === null && S.act(G0, { k: 'compare' }) === null, seed + ': refused on a rig without them');
  let asks = 0, minutes = 0, tests = 0, extra = 0;
  const line = v1.line.slice();
  for (let i = 0; i <= Math.max(line.length, 2); i++) {
    if (i === 1 || i === line.length - 1) {
      const q = asks % r1.questions, can = S.canAsk(G1, q), cost = S.askCost(G1), hb = G1.H.slice();
      const st = S.act(G1, { k: 'ask', q });
      if (asks < r1.questions) {
        ok(can && st && st.k === 'ask' && st.q === q && st.c === 0 && st.free === (asks === 0) && eq(st.cost, { min: asks ? T.ask : 0, usd: 0 }) && eq(cost, st.cost), seed + ': ask ' + asks + ' costs ' + (asks ? T.ask : 0) + ' minutes');
        ok(eq(G1.H, hb), seed + ': an ask changes no hypothesis');
        minutes += st.cost.min; extra += st.cost.min; asks++; acSteps++;
      } else ok(!can && st === null, seed + ': a repeated question is refused');
      ok(S.act(G1, { k: 'ask', q: asks ? (asks - 1) % r1.questions : 0 }) === null || asks === 0, seed + ': asking the same question again is refused');
    }
    if (i === 2) {
      const hb = G1.H.slice(), st = S.act(G1, { k: 'compare' });
      ok(st && st.k === 'compare' && st.c === 1 && eq(st.cost, { min: T.compare, usd: 0 }) && G1.compared === true, seed + ': compare costs 1 test and ' + T.compare + ' minutes');
      ok(eq(G1.H, hb), seed + ': a compare changes no hypothesis');
      ok(S.act(G1, { k: 'compare' }) === null && !S.canCompare(G1), seed + ': once per job');
      minutes += T.compare; extra += T.compare; tests += 1; acSteps++;
    }
    if (i < line.length) {
      const a = S.act(G0, line[i]), b = S.act(G1, line[i]);
      ok(!!a === !!b && eq(G0.H, G1.H), seed + ': step ' + i + ' eliminates the same');
      if (b) minutes += b.cost.min;
      // After the compare, readings carry the healthy code at every probed point, under the current setting.
      if (G1.compared) {
        const R = S.readings(G1), C = v1.C, want = [];
        for (let p = 0; p < C.n; p++) if (((G1.met | G1.sco) >> p) & 1) want.push({ p, code: C.healthy[G1.cfg * C.n + p] });
        ok(eq(R.compare, want), seed + ': readings.compare after step ' + i);
        if (C.senses) {
          const sp = C.freeS.concat(G1.sen), wantS = sp.map(x => { const pt = C.spts[x], e = pt.m >= 0 ? { m: pt.m } : { p: pt.p }; e.s = pt.s; e.code = C.senHealthy[G1.cfg * C.nSP + x]; return e; });
          ok(eq(R.compareSense, wantS), seed + ': readings.compareSense after step ' + i);
        } else ok(R.compareSense === undefined, seed + ': no compareSense without senses');
      } else ok(S.readings(G1).compare === undefined, seed + ': no compare readings before the compare');
    }
  }
  ok(G1.tests === G0.tests + tests, seed + ': tests: ' + G1.tests + ' = ' + G0.tests + ' + ' + tests);
  ok(G1.bill.min === minutes, seed + ': the bill is the sum of the step costs');
  ok(G1.bill.min - G0.bill.min === extra && G1.bill.usd === G0.bill.usd, seed + ': bill difference is the paid asks and the compare');
  ok(G1.verdict === G0.verdict && G1.solved === G0.solved && G1.proven === G0.proven, seed + ': the same verdict (' + G1.verdict + ')');
  ok(eq(G1.asked, Array.from({ length: asks }, (x, k) => k)), seed + ': G.asked lists the questions');
  // Replay reproduces it, and a share code carries the fields.
  const G2 = S.replay(v1.C, G1.actions);
  ok(eq(G2.steps, G1.steps) && eq(G2.bill, G1.bill) && G2.tests === G1.tests && eq(G2.asked, G1.asked), seed + ': replay reproduces asks and compare');
  const code = S.encode2(r1), back = S.decode2(code);
  ok(back && back.questions === r1.questions && back.compare === 1 && S.encode2(back) === code, seed + ': share code round trip');
  ok(S.encode2(r0) === S.encode2(S.decode2(S.encode2(r0))) && S.decode2(S.encode2(r0)).questions === undefined, seed + ': a code without them has none');
  ok(S.score(G1) === S.score(G0) + tests, seed + ': score adds the compare test only');
  if (G1.solved) ok(S.act(G1, { k: 'ask', q: r1.questions - 1 }) === null && S.act(G1, { k: 'compare' }) === null, seed + ': refused on a closed job');
}
ok(acRigs >= PER * 2, 'ask and compare played on ' + acRigs + ' rigs');
{
  // Refusals and the first free ask in detail; a time limit; codes for each field alone; reopen.
  const r = withAC(base, 2, 1), C = S.compile(r), G = S.newGame(C);
  [-1, 2, 1.5, '0', null, undefined].forEach(q => ok(S.act(G, { k: 'ask', q }) === null, 'ask q ' + JSON.stringify(q) + ' refused'));
  ok(eq(S.askCost(G), { min: 0, usd: 0 }), 'the first ask is free');
  S.act(G, { k: 'ask', q: 1 });
  ok(eq(S.askCost(G), { min: 1, usd: 0 }) && G.bill.min === 0, 'then one minute each by default');
  ok(S.act(G, { k: 'ask', q: 1 }) === null, 'a repeat is refused');
  ok(S.act(G, { k: 'ask', q: 0 }).cost.min === 1 && G.bill.min === 1 && S.act(G, { k: 'ask', q: 0 }) === null, 'the second question costs a minute; both asked, nothing left');
  ok(S.askCost(S.newGame(S.compile(S.sanitize2(clone(base))))) === null && !S.canAsk(null, 0) && !S.canCompare(null), 'askCost null without questions; null games refused');
  const rt = withAC(base, 2, 1); rt.time = Object.assign({}, rt.time || {}, { ask: 7, compare: 25 });
  const Gt = S.newGame(S.compile(rt));
  ok(S.act(Gt, { k: 'ask', q: 0 }).cost.min === 0 && S.act(Gt, { k: 'ask', q: 1 }).cost.min === 7 && S.act(Gt, { k: 'compare' }).cost.min === 25, 'rig.time.ask and rig.time.compare are used');
  ok(S.manual(rt).questions === 2 && S.manual(rt).compare === true && S.manual(rt).bill.time.ask === 7 && S.manual(rt).bill.time.compare === 25, 'manual: questions, compare and their minutes');
  ok(S.manual(S.sanitize2(clone(base))).questions === undefined && S.manual(S.sanitize2(clone(base))).bill.time.ask === undefined, 'manual: nothing without them');
  const rl = withAC(base, 2, 1); rl.limit = { min: 9 };
  const Gl = S.newGame(S.compile(rl));
  ok(!S.canCompare(Gl) && S.act(Gl, { k: 'compare' }) === null, 'a compare past the time limit is refused');
  rl.limit = { min: 10 };
  const Gl2 = S.newGame(S.compile(rl));
  ok(S.act(Gl2, { k: 'ask', q: 0 }) && S.act(Gl2, { k: 'compare' }) && S.act(Gl2, { k: 'ask', q: 1 }) === null && !S.canAsk(Gl2, 1), 'the first ask fits in any limit; a paid one past it is refused');
  const qOnly = withAC(base, 5), cOnly = withAC(base, undefined, 1);
  ok(S.decode2(S.encode2(qOnly)).questions === 5 && S.decode2(S.encode2(qOnly)).compare === undefined, 'a code with questions only');
  ok(S.decode2(S.encode2(cOnly)).compare === 1 && S.decode2(S.encode2(cOnly)).questions === undefined, 'a code with compare only');
  const arr = JSON.parse(Buffer.from(S.encode2(qOnly).slice(5).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  ok(arr.length === 14 && eq(arr[13], { q: 5 }), 'the fourteenth element of a code: ' + JSON.stringify(arr.slice(8)));
  const bad = arr.slice(); bad[13] = 7;
  const enc = s => 'KSG1.' + Buffer.from(JSON.stringify(s), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  ok(S.decode2(enc(bad)) === null, 'a malformed fourteenth element refuses the code');
  const big = arr.slice(); big[13] = { q: 40, c: 2 };
  ok(S.decode2(enc(big)).questions === undefined && S.decode2(enc(big)).compare === undefined, 'out of range values are dropped');
  // Inspections take them too, and an ask or a compare never closes the job.
  const ri = withAC(S.generate2(777, 1, { inspect: true }), 3, 1), Gi = S.newGame(S.compile(ri));
  ok(S.act(Gi, { k: 'ask', q: 2 }) && S.act(Gi, { k: 'compare' }) && !Gi.solved && !Gi.failed && Gi.verdict === null, 'on an inspection, neither closes the job');
  ok(eq(S.readings(Gi).compare, []), 'nothing probed yet: an empty compare list');
}
{
  // Reopen after a comeback keeps the asks.
  let found = false;
  for (let seed = 9000; seed < 9600 && !found; seed++) {
    const r = S.generate2(seed, 2, { comebacks: true });
    if (!r.kills || !r.kills.length || r.kills[0].m === undefined) continue;
    const rq = withAC(r, 2, 1), C = S.compile(rq), G = S.newGame(C), km = r.kills[0].m;
    C.mods[km].anc.slice().reverse().forEach(m => S.act(G, { k: 'open', m }));
    S.act(G, { k: 'ask', q: 0 });
    const st = S.act(G, { k: 'swap', m: km });
    if (!st || G.verdict !== 'comeback') continue;
    const R = S.reopen(G);
    found = true;
    ok(eq(R.asked, [0]) && R.asked !== G.asked && S.act(R, { k: 'ask', q: 0 }) === null && S.act(R, { k: 'ask', q: 1 }).cost.min === 1, 'reopen keeps the asks (a copy), the next costs a minute');
  }
  ok(found, 'found a comeback rig for reopen');
}

console.log('signal words: ' + SKINS.length + ' skins, ' + changedLines.length + ' type lines, ' + truthChecks + ' claim checks against xfer, ask and compare on ' + acRigs + ' rigs (' + acSteps + ' steps), ' +
  checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed') + ' (' + ((Date.now() - t00) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
