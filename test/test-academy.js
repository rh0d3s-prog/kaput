/* The Academy (src/sigpacks/0-academy.js): fourteen lessons on the signal engine, one idea each. Every lesson is fair
   (validates, exact par), its par is pinned, its par line really uses the idea it teaches, the old Bench basics ids
   are kept as aliases, its texts follow the authored-job rules, and its guide never points at a fix or says what is
   wrong. Prints a table of the lessons. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const RAW = {};
const addSet = SC.addSet;
SC.addSet = function (set) { RAW[set.id] = JSON.parse(JSON.stringify(set)); return addSet(set); };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 60) console.log('  FAIL: ' + msg); } }

const IDS = ['L01', 'L02', 'L03', 'L04', 'L05', 'L06', 'L07', 'L08', 'L09', 'L10', 'L11', 'L12', 'L13', 'L14'];
const ALIAS = { L02: 'b-meter', L05: 'b-scope', L07: 'b-cover', L08: 'b-regulator', L09: 'b-short', L10: 'b-swap' };
const PARS = { L01: 1, L02: 1, L03: 3, L04: 2, L05: 2, L06: 1, L07: 3, L08: 3, L09: 3, L10: 3, L11: 3, L12: 1, L13: 3, L14: 2 };
const IDEAS = ['Read before you test', 'The meter', 'Half-split', 'Name the fault', 'The scope', 'Switches', 'Covers', 'Hidden trouble', 'Bad neighbors',
  'Swap or find', 'The bill', 'Comebacks', 'Inspections', 'Call your shot'];
const MOVES = ['free', 'walk', 'split', 'compare', 'shape', 'ports', 'hidden', 'neighbor', 'flip', 'upstream', 'twoneeds', 'every', 'guess'];
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|chafed)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst)\b/i;
const COACH_OFF = /\b(should|healthy|expected|ought)\b/i;

function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function stateOf(c) { return c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady')); }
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
function uses(line) { const u = { meter: 0, scope: 0, open: 0, flip: 0, swap: 0 }; line.forEach(a => { u[a.k] = (u[a.k] || 0) + 1; }); return u; }
const probes = a => a.k === 'meter' || a.k === 'scope';
// The reading an action gives under hypothesis h, as the engine would show it (a level for the meter).
function reading(C, h, a) { const c = C.hyps[h].sig[C.cfg0 * C.n + a.p]; return a.k === 'meter' ? S.lvl(c) : c; }

const set = SC.sets().find(s => s.id === 'academy');
ok(set && set.title === 'Academy' && RAW.academy.blurb.length > 10, 'the Academy set is registered, with a blurb');
ok(!SC.sets().some(s => s.id === 'basics'), 'Bench basics is no longer a set of its own');
ok(SC.sets()[0] === set, 'the Academy is the first set');
ok(set && JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(IDS), 'lesson ids are the stable list L01 to L14');
const rows = [];
(set ? set.jobs : []).forEach((j, k) => {
  const R = RAW.academy.jobs[k], rig = j.rig, tag = j.id;
  ok((j.alias || null) === (ALIAS[j.id] || null), tag + ': alias ' + (ALIAS[j.id] || 'none'));
  ok(j.idea === IDEAS[k], tag + ': teaches ' + IDEAS[k]);
  ok(MOVES.indexOf(j.move) >= 0, tag + ': names a thinking move');
  ok(j.note && typeof j.note.h === 'string' && j.note.h.length >= 5 && typeof j.note.b === 'string' && sentences(j.note.b).length >= 2 && j.note.b.length <= 300, tag + ': a field note, the idea stated plainly');
  ok(!!j.call === (j.id === 'L14'), tag + ': only Call your shot turns calls on');
  ok(rig.skin === 'electric', tag + ': on the bench (electric skin)');

  // Fair, exact, pinned.
  const v = S.validate(rig, 400000);
  ok(v.ok, tag + ': validates (' + v.errors.join(' ') + ')');
  if (!v.ok) return;
  ok(v.exact, tag + ': par is exact');
  ok(v.par === PARS[j.id], tag + ': par is still ' + PARS[j.id] + ' (now ' + v.par + ')');
  const C = v.C, cu = S.culprit(C), G0 = S.newGame(C), H0 = G0.H, rd = S.readings(G0), line = v.line, u = uses(line);
  const cp = cu ? rig.parts[cu.p] : null, mode = cu ? S.MODES[cu.mode] : null;
  if (cu) ok(cu.p === R.rig.fault[0] && mode === R.rig.fault[1], tag + ': the fault survives the registry as authored');
  ok(JSON.stringify(rig.manual) === JSON.stringify(R.rig.manual) && rig.title === R.rig.title && rig.story === R.rig.story, tag + ': text kept as authored');
  // The engine's line ends the job with proof and three stars.
  const end = cu ? [{ k: 'fix', p: cu.p, mode: cu.mode }] : [{ k: 'signoff' }];
  const Gp = S.replay(C, line.concat(end));
  ok(Gp.solved && (Gp.verdict === 'proven' || Gp.verdict === 'cleared') && S.stars(Gp, v.par) === 3 && S.score(Gp) <= v.par, tag + ': the par line proves it for three stars (' + Gp.verdict + ')');
  const back = S.decode2(S.encode2(rig)), vb = back && S.validate(back, 400000);
  ok(vb && vb.ok && vb.par === v.par, tag + ': survives a share code with the same par');

  // The story and the claims.
  const at = {};
  rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
  let abnormal = false;
  (j.says || []).forEach(c => {
    const pt = rig.parts.find(p => p.n === c[0]);
    ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': the story names ' + c[0] + ', a load or gauge');
    ok(at[c[0]] !== undefined && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1] + ' at the start');
    if (pt && at[c[0]] !== S.coarse(C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)])) abnormal = true;
  });
  ok(rig.inspect ? !abnormal : abnormal, tag + (rig.inspect ? ': an inspection starts with nothing showing wrong' : ': the story states at least one symptom that is really off'));
  rd.free.forEach(x => {
    const n = rig.parts[x.p].n;
    if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, n)) ok(j.says.some(c => c[0] === n), tag + ': a symptom named in the story is listed: ' + n);
  });

  // Text rules: nothing names the answer, plain ASCII, US spelling, no exclamation marks.
  const guideText = (j.guide || []).map(st => st.why + (st.go ? ' ' + st.go : '')).join(' ');
  const answerFree = [['story', rig.story], ['scene', j.scene], ['note', j.note.h + ' ' + j.note.b], ['guide', guideText]];
  answerFree.forEach(([w, t]) => {
    if (cp) ok(!has(t, cp.n) || (w === 'guide' && !FAULT_WORDS.test(t)), tag + ': the ' + w + ' does not give the answer (' + cp.n + ')');
    if (mode) ok(!has(t, mode) && !/\bshort(ed|s|ing)?\b/i.test(t), tag + ': the ' + w + ' does not name the fault mode');
  });
  ok(!FAULT_WORDS.test(guideText), tag + ': the guide uses no fault words');
  ok(!COACH_OFF.test(guideText), tag + ': the guide never says what a reading ought to be');
  const man = rig.manual;
  const ns = sentences(man.system).length;
  ok(ns >= 3 && ns <= 6, tag + ': theory in three to six sentences (' + ns + ')');
  ok(JSON.stringify(Object.keys(man.modules || {}).sort()) === JSON.stringify(rig.modules.map(m => m.id).sort()), tag + ': a manual line for each module');
  Object.keys(man.parts).forEach(q => ok(rig.parts[q] && man.parts[q].indexOf(rig.parts[q].n) === 0 && /^[^:]{1,24}: /.test(man.parts[q]), tag + ': parts line ' + q + ' starts with its name'));
  ok(man.notes.some(n => /^Tip: /.test(n)), tag + ': a technician\'s tip');
  if (cp) {
    ok(man.parts[cu.p] && !FAULT_WORDS.test(man.parts[cu.p]), tag + ': the faulty part has a plain datasheet line');
    [man.system].concat(Object.values(man.parts), Object.values(man.modules || {}), man.notes).forEach(t => sentences(t).forEach(s => {
      if (has(s, cp.n)) ok(!FAULT_WORDS.test(s) && !has(s, mode), tag + ': the manual never pairs ' + cp.n + ' with a fault word: ' + s.slice(0, 50));
    }));
  }
  const texts = [rig.title, rig.story, j.scene, j.note.h, j.note.b, guideText, j.idea].concat(Object.values(man.parts), man.system, man.notes, rig.parts.map(p => p.n));
  texts.forEach(t => ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': plain ASCII, US spelling, calm: ' + String(t).slice(0, 40)));
  ok(j.scene.length >= 120 && j.scene.length <= 700 && sentences(j.scene).length >= 3, tag + ': a scene of three sentences or more');
  rig.parts.forEach(p => ok(p.n.length <= S.LIMITS2.label && p.n.split(/\s+/).length <= 2, tag + ': short label ' + p.n));

  // The guide: real targets, known steps, never a fix; its test steps follow the par line, in order.
  ok(Array.isArray(j.guide) && j.guide.length >= 1 && j.guide.length <= 3, tag + ': a guide of one to three steps');
  let li = 0;
  (j.guide || []).forEach(st => {
    const m = /^([pm])(\d+)$/.exec(st.s), i = m ? Number(m[2]) : -1;
    ok(m && (m[1] === 'p' ? i < rig.parts.length : i < rig.modules.length), tag + ': guide target ' + st.s + ' exists');
    ok(['look', 'meter', 'scope', 'flip', 'open'].indexOf(st.k) >= 0, tag + ': guide step ' + st.k + ' is a look or a test, never a fix');
    ok(typeof st.why === 'string' && st.why.length > 10 && st.why.length <= 160 && (st.k === 'look' || (typeof st.go === 'string' && st.go.length <= 160)), tag + ': guide lines are short');
    if (st.k !== 'look') {
      const at2 = line.findIndex((a, n) => n >= li && a.k === st.k && (st.k === 'open' ? 'm' + a.m : 'p' + a.p) === st.s);
      ok(at2 >= 0, tag + ': guide step ' + st.k + ' ' + st.s + ' is on the par line');
      if (at2 >= 0) li = at2 + 1;
    } else ok(m && m[1] === 'p' && rd.free.some(x => x.p === i), tag + ': a look step points at a free reading');
  });

  /* ---------- the idea, used ---------- */
  const H = H0;
  if (j.id === 'L01') {
    ok(H.length * 4 <= C.hyps.length, tag + ': the free readings alone rule out three quarters of what could go wrong (' + H.length + ' of ' + C.hyps.length + ')');
    ok(S.suspectParts(C, H).length * 2 <= rig.parts.length && u.meter === 1 && line.length === 1, tag + ': fewer than half the parts are left, and one reading settles it');
  }
  if (j.id === 'L02' || j.id === 'L14') ok(u.meter >= 1 && u.scope === 0 && u.open === 0 && u.flip === 0, tag + ': solved with the meter alone');
  if (j.id === 'L03') {
    const a = line[0], groups = {};
    H.forEach(h => { const r = reading(C, h, a); groups[r] = (groups[r] || 0) + 1; });
    const big = Math.max(...Object.values(groups));
    ok(probes(a) && big <= Math.ceil(H.length / 2), tag + ': the first reading halves the suspects (' + big + ' of ' + H.length + ' left at worst)');
    ok(v.par < S.suspectParts(C, H).length - 1, tag + ': par ' + v.par + ' beats walking the chain (' + (S.suspectParts(C, H).length - 1) + ')');
  }
  if (j.id === 'L04') {
    const other = H.filter(h => C.hyps[h].p === cu.p && C.hyps[h].m !== cu.mode);
    ok(other.length >= 1, tag + ': the faulty part can be wrong in another way that fits the opening');
    const Gl = S.replay(C, line);
    ok(other.every(h => Gl.H.indexOf(h) < 0), tag + ': the par line rules the other way out');
    const Gw = S.replay(C, line.concat([{ k: 'fix', p: cu.p, mode: C.hyps[other[0]].m }]));
    ok(Gw.verdict === 'misdiagnosed', tag + ': the right part with the wrong fault is a wrong diagnosis');
  }
  if (j.id === 'L05') {
    ok(u.scope >= 1, tag + ': the par line uses the scope');
    let meterSplits = false;
    for (let q = 0; q < C.n; q++) if (new Set(H.map(h => S.lvl(C.hyps[h].sig[C.cfg0 * C.n + q]))).size > 1) meterSplits = true;
    ok(!meterSplits, tag + ': no meter reading anywhere tells the suspects apart; only the scope can');
    ok(rd.free.some(x => S.coarse(C.healthy[C.cfg0 * C.n + x.p]) === x.coarse && rig.parts[x.p].t === 'meter'), tag + ': a gauge reads fine at the start');
  }
  if (j.id === 'L06') {
    ok(u.flip === 1 && u.meter === 0 && u.scope === 0, tag + ': the par line is one flip');
    let meterSplits = false;
    for (let q = 0; q < C.n; q++) if (new Set(H.map(h => S.lvl(C.hyps[h].sig[C.cfg0 * C.n + q]))).size > 1) meterSplits = true;
    ok(!meterSplits && v.par < 2, tag + ': before the flip no meter can tell them apart, and the flip is cheaper than the scope');
  }
  if (j.id === 'L07') {
    const opens = line.filter(a => a.k === 'open'), firstOpen = line.findIndex(a => a.k === 'open');
    ok(rig.modules.length >= 2 && opens.length === 1 && opens[0].m === C.modOf[cu.p], tag + ': opens exactly one cover, the right one');
    ok(firstOpen > 0 && line.slice(0, firstOpen).some(a => probes(a) && S.ports(rig, opens[0].m).indexOf(a.p) >= 0), tag + ': probes a port before opening');
  }
  if (j.id === 'L08') {
    const regs = rig.parts.map((p, i) => i).filter(i => rig.parts[i].t === 'regulator' && above(rig, i).has(cu.p));
    ok(regs.length >= 1 && regs.some(r => C.hyps[C.trueH].sig[C.cfg0 * C.n + r] === C.healthy[C.cfg0 * C.n + r]), tag + ': the fault sits before a regulator whose output reads normal');
    ok(rd.free.some(x => below(rig, regs[0]).has(x.p) && x.coarse === S.coarse(C.healthy[C.cfg0 * C.n + x.p])), tag + ': a load after the regulator looks fine');
  }
  if (j.id === 'L09') {
    const feeder = cp.i[0], kids = rig.parts.map((p, i) => i).filter(i => i !== cu.p && rig.parts[i].i.indexOf(feeder) >= 0);
    ok(mode === 'short' && kids.some(kd => rd.free.some(x => below(rig, kd).has(x.p) && x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]))), tag + ': the part pulling the feed down makes a healthy neighbor look wrong');
    ok(rig.parts[cu.p].t === 'wire' && rig.parts.some((p, i) => p.t === 'switch' && p.i[0] === cu.p && !p.on), tag + ': and it sits before a switch that is off');
  }
  if (j.id === 'L10') {
    const m0 = C.modOf[C.hyps[H[0]].p];
    ok(m0 >= 0 && H.every(h => C.modOf[C.hyps[h].p] === m0), tag + ': every suspect sits on one module, so a swap is sure to work');
    const Gs = S.newGame(C); S.doSwap(Gs, { k: 'swap', m: m0 });
    ok(Gs.solved && Gs.verdict === 'repaired' && S.score(Gs) === S.SWAP_PENALTY && v.par < S.score(Gs), tag + ': the swap repairs it at ' + S.SWAP_PENALTY + ', more than par ' + v.par);
    ok(v.swapBill && v.parBill && v.swapBill.total > v.parBill.total, tag + ': and it costs more on the bill');
  }
  if (j.id === 'L11') {
    const hp = rig.parts.findIndex(p => p.n === j.herring), hm = H.map(h => C.hyps[h]).find(x => x.p === hp);
    ok(hp >= 0 && hp !== cu.p && has(rig.story, j.herring) && hm, tag + ': the customer names a part that is a suspect but not the fault');
    ok(C.bill.fix[hp].usd >= 100 * C.bill.fix[cu.p].usd, tag + ': and it is the dear part');
    const guess = S.replay(C, [{ k: 'fix', p: hp, mode: hm.m }].concat(line, end)), sure = S.replay(C, line.concat(end));
    ok(guess.bill.total > v.parBill.total && guess.bill.total >= 10 * sure.bill.total, tag + ': fitting it on a guess costs more than the par bill (' + guess.bill.total + ' against ' + v.parBill.total + ', measured ' + sure.bill.total + ')');
  }
  if (j.id === 'L12') {
    const victim = rig.parts.findIndex(p => p.n === j.herring);
    const Gc = S.replay(C, [{ k: 'fix', p: victim, mode: S.MODES.indexOf('dead') }]);
    ok(Gc.solved && Gc.verdict === 'comeback', tag + ': replacing what glares fixes it for now: a comeback');
    ok(above(rig, victim).has(cu.p), tag + ': the cause is upstream of the victim');
    const Gr = S.replay(C, [{ k: 'fix', p: victim, mode: S.MODES.indexOf('dead') }, { k: 'reopen' }].concat(line, end));
    ok(Gr.solved && Gr.verdict === 'proven' && S.stars(Gr, v.par) < 3, tag + ': after the return visit the cause can still be proven, for fewer stars');
  }
  if (j.id === 'L13') {
    ok(rig.inspect && !cu && rig.limit && rig.limit.min >= v.needMin, tag + ': a healthy inspection with room on the clock');
    ok(u.flip >= 1 && S.replay(C, [{ k: 'signoff' }]).verdict === 'cleared-hunch' && S.replay(C, line.concat(end)).verdict === 'cleared', tag + ': signing off before switching it on is a hunch; after the flip it is proof');
  }
  if (j.id === 'L14') {
    const E = S.expected(C);
    ok(line.filter(probes).every(a => E.points.indexOf(a.p) >= 0), tag + ': every reading on the par line is a test point the manual lists, so it can be called');
  }
  rows.push([j.id, j.idea, rig.title, v.par, cu ? cp.n + ' ' + mode : 'nothing wrong', line.map(a => a.k + (a.p !== undefined ? ' ' + rig.parts[a.p].n : ' ' + rig.modules[a.m].name)).join(', ')]);
});

const all = [['id', 'idea', 'title', 'par', 'fault', 'par line']].concat(rows), w = all[0].map((h, i) => Math.max.apply(null, all.map(r => String(r[i]).length)));
all.forEach(r => console.log('  ' + r.map((c, i) => String(c).padEnd(w[i])).join('  ')));
console.log((fails ? fails + ' of ' : '') + checks + ' academy checks' + (fails ? ' FAILED' : ' passed'));
process.exit(fails ? 1 : 0);
