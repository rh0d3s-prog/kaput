/* The gas furnace (src/sigpacks/d-furnace.js, set 'furnace'): a deep system of seven boards, made with the
   make-scenario skill. A copy of test-car.js for this set: every job validates with a pinned par, par kind, opening
   hypotheses and suspects, fast enough for the browser; the par line plus the fix proves it at par; a greedy player
   proves it within par + 3; share codes carry it; the story's claims are true of the top board at the start; the
   story and the scene never give the answer; every board has its line and manual text. */
'use strict';
const S = require('../src/signal.js');
const L = require('../src/levels.js');
const SC = require('../src/signal-content.js');

const RAW = {};
const addSet = SC.addSet;
SC.addSet = function (set) { RAW[set.id] = JSON.parse(JSON.stringify(set)); return addSet(set); };
require('../src/sigpacks/d-furnace.js');
SC.addSet = addSet;

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }
const stateOf = c => c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady'));
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|chafed|drift|drifts)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|tyres|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|demister|bonnet|windscreen|boot|gearbox|petrol)\b/i;
const LEVEL = { box: 1, port: 1, 'in': 1 };

const set = SC.sets().find(s => s.id === 'furnace'), raw = RAW.furnace;
ok(set && set.title === 'The furnace that will not heat' && set.area === 'Around the house' && set.shop === 'hvac', 'the furnace set is registered in Around the house, in the heating and cooling shop');
ok(raw && raw.blurb && raw.blurb.length > 10 && sentences(raw.blurb).length <= 2, 'the set has a blurb of one or two sentences');
const IDS = ['fz-filter', 'fz-call', 'fz-gas', 'fz-inducer', 'fz-cap', 'fz-gasrelay'];
ok(set && JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(IDS), 'job ids are the stable list ' + IDS.join(', '));

// Pinned per job: par, par kind, opening hypotheses, suspects (parts), culprit board, par bill.
const PINS = {
  'fz-filter': [4, 'exact', 3, 3, 6, 96],
  'fz-call': [5, 'exact', 7, 5, 0, 74],
  'fz-gas': [5, 'exact', 5, 5, 0, 59],
  'fz-inducer': [5, 'exact', 7, 5, 3, 74],
  'fz-cap': [6, 'exact', 11, 8, 6, 99],
  'fz-gasrelay': [7, 'exact', 15, 12, 4, 80]
};

const rows = [], times = [], modes = {};
let deep2 = 0, lastPar = -1;
(set ? set.jobs : []).forEach((j, k) => {
  const tag = j.id, R = raw.jobs[k], tree = j.tree, pin = PINS[j.id];
  ok(/^fz-[a-z0-9-]{1,20}$/.test(j.id), tag + ': id is short, plain and starts with fz-');
  ok(j.skin === 'hvac' && tree.skin === 'hvac', tag + ': hvac skin');
  ok(SC.isTreeJob(j) && !j.rig && !L.flatten(tree), tag + ': a tree job with no rig (the furnace does not fit one board)');
  const cd = SC.card(j);
  ok(cd.tree && cd.boards === 7 && cd.levels === 3 && cd.title === tree.title && cd.skin === 'hvac', tag + ': its list card is a deep system of 7 boards, 3 levels');

  // Validate, timed, with everything pinned.
  const t0 = Date.now(), v = L.validate(tree, 200000), ms = Date.now() - t0;
  times.push(ms);
  ok(v.ok, tag + ': validates (' + v.errors.join(' ') + ')');
  if (!v.ok) return;
  const T = v.T, cu = L.culprit(T), cp = T.B[cu.b].parts[cu.p], mode = S.MODES[cu.mode];
  ok(v.par === pin[0] && v.kind === pin[1] && v.hyps0 === pin[2] && v.suspects0 === pin[3], tag + ': par ' + v.par + ' (' + v.kind + '), ' + v.hyps0 + ' opening hypotheses, ' + v.suspects0 + ' suspects, as pinned');
  ok(cu.b === pin[4] && v.parBill && v.parBill.total === pin[5], tag + ': culprit on board ' + cu.b + ', par bill ' + (v.parBill && v.parBill.total) + ', as pinned');
  ok(cu.b === R.tree.fault[0] && cu.p === R.tree.fault[1] && mode === R.tree.fault[2], tag + ': the fault is as authored');
  ok(v.par >= lastPar, tag + ': the set runs easiest first (' + lastPar + ' then ' + v.par + ')');
  lastPar = v.par;
  if (k >= 2) ok(v.par >= 3, tag + ': par at least 3 after the first two jobs');
  if (T.depth[cu.b] >= 3) deep2++;
  modes[mode] = 1;

  // The par line plus the fix proves it at par.
  const fix = { k: 'fix', b: cu.b, p: cu.p, mode: cu.mode };
  const G = L.replay(T, v.line.concat([fix]));
  ok(G.solved && G.verdict === 'proven' && L.score(G) <= v.par && G.tests <= v.par && L.stars(G, v.par) === 3, tag + ': the par line and the fix prove it at score ' + L.score(G) + ' <= par ' + v.par);
  const P = L.replay(T, v.parBill.line);
  ok(P.solved && P.verdict === 'proven' && P.bill.total <= v.parBill.total, tag + ': the par-bill line proves it within the par bill');

  // A greedy player: follow the suggestion until one hypothesis is left, then fix it.
  const Gg = L.newGame(T);
  for (let i = 0; i < 60 && !Gg.solved && !Gg.failed; i++) {
    const s = L.sure(Gg);
    if (s && L.canFix(Gg, s.p, s.b)) { L.act(Gg, { k: 'fix', b: s.b, p: s.p, mode: s.mode }); break; }
    const a = L.suggest(Gg);
    if (!a || !L.act(Gg, a)) break;
  }
  ok(Gg.solved && Gg.verdict === 'proven' && Gg.tests <= v.par + 3, tag + ': a greedy player proves it in ' + Gg.tests + ' tests (par ' + v.par + ' + 3)');

  // Share codes carry it.
  const code = L.encode(tree), back = code && L.decode(code), vb = back && L.validate(back, 200000);
  ok(/^KSL1\./.test(code || '') && vb && vb.ok && vb.par === v.par && vb.kind === v.kind && vb.hyps0 === v.hyps0, tag + ': survives a share code with the same par');
  const san = L.sanitize(tree);
  ok(san && san.title === tree.title && san.story === tree.story, tag + ': title and story unclipped');
  tree.boards.forEach((bd, b) => bd.parts.forEach((p, i) => ok(san && san.boards[b].parts[i].n === p.n && p.n.length <= S.LIMITS2.label, tag + ': label unclipped: ' + p.n)));
  tree.boards.forEach((bd, b) => ok(san && san.boards[b].name === bd.name && san.boards[b].line === bd.line, tag + ': board name and line unclipped: ' + bd.name));

  // The story: true of the top board at the start, never the answer.
  const G0 = L.newGame(T), rd = L.readings(G0, 0), at = {}, hi = {};
  rd.free.forEach(x => { const n = T.B[0].parts[x.p].n; at[n] = x.coarse; hi[n] = S.coarse(T.healthy[T.cfg0 * T.nN + T.nodeOf[0][x.p]]); });
  const story = tree.story;
  ok(tree.title.length <= S.LIMITS2.title && story.length > 20 && story.length <= S.LIMITS2.story, tag + ': title and story fit');
  ok(Array.isArray(j.says) && j.says.length >= 1, tag + ': lists what the story claims');
  let abnormal = false;
  (j.says || []).forEach(c => {
    const pt = T.B[0].parts.find(q => q.n === c[0]);
    ok(pt && (pt.t === 'load' || pt.t === 'meter'), tag + ': claim is about a load or gauge on the top board: ' + c[0]);
    ok(has(story, c[0]), tag + ': the story mentions ' + c[0]);
    ok(at[c[0]] !== undefined && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1] + ' at the start (it is ' + (at[c[0]] === undefined ? '?' : stateOf(at[c[0]])) + ')');
    if (at[c[0]] !== hi[c[0]]) abnormal = true;
  });
  ok(abnormal, tag + ': the story states at least one symptom that is really off');
  Object.keys(at).forEach(n => { if (at[n] !== hi[n] && has(story, n)) ok(j.says.some(c => c[0] === n), tag + ': a symptom named in the story is listed: ' + n); });
  [['story', story], ['scene', j.scene], ['title', tree.title]].forEach(([what, t]) => {
    ok(!has(t, cp.n), tag + ': the ' + what + ' does not name the culprit ' + cp.n);
    ok(!has(t, mode) && !/\bshort/i.test(t), tag + ': the ' + what + ' does not name the mode ' + mode);
    ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': the ' + what + ' is plain ASCII, US spelling, no shouting');
  });
  ok(typeof j.scene === 'string' && j.scene.length >= 120 && j.scene.length <= 700 && sentences(j.scene).length >= 3, tag + ': scene of 120 to 700 characters, three sentences or more');
  ok(['free', 'walk', 'split', 'compare', 'shape', 'ports', 'hidden', 'neighbor', 'flip', 'upstream', 'twoneeds', 'every', 'guess'].indexOf(j.move) >= 0, tag + ': names a move (' + j.move + ')');

  // Every board: a line, a manual of how it works, a line for every real part; never a fault word.
  const names = {};
  tree.boards.forEach((bd, b) => {
    const man = bd.manual || {}, ns = sentences(man.system || '').length;
    ok(bd.line && sentences(bd.line).length === 1 && bd.line.length <= S.LIMITS2.mline, tag + ': board ' + bd.name + ' has a one-sentence line');
    ok(ns >= 2 && ns <= 4, tag + ': board ' + bd.name + ' explains itself in two to four sentences (' + ns + ')');
    ok(bd.name.length <= S.LIMITS2.mname, tag + ': board name fits: ' + bd.name);
    bd.parts.forEach((p, i) => {
      ok(!names[p.n.toLowerCase()], tag + ': names are unique in the furnace: ' + p.n);
      names[p.n.toLowerCase()] = 1;
      if (LEVEL[p.t]) { ok(!(man.parts || {})[i], tag + ': no manual line on a level part: ' + p.n); return; }
      const ln = (man.parts || {})[i];
      ok(typeof ln === 'string' && ln.indexOf(p.n + ': ') === 0 && /^[^:]{1,24}: /.test(ln), tag + ': ' + bd.name + ' has a manual line for ' + p.n);
    });
    [man.system, bd.line].concat(Object.values(man.parts || {})).forEach(t => {
      ok(!FAULT_WORDS.test(t || '') && /^[ -~]*$/.test(t || '') && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': manual text is plain and never names a fault: ' + String(t).slice(0, 50));
    });
  });
  const L0 = L.manual(T, cu.b);
  ok(L0.parts[cu.p].name === cp.n && L0.board.path[0] === 0, tag + ': the level manual reaches the culprit board');

  rows.push([j.id, v.par, v.kind, v.hyps0, v.suspects0, Gg.tests, ms + ' ms', L.board(T, cu.b).path.map(b => T.B[b].name).join(' > '), cp.n + ' ' + mode, j.move]);
});
ok(deep2 >= 3, 'at least three jobs need two boxes entered (' + deep2 + ')');
// This set is about where the fault sits, not how the part went: two kinds of fault are enough (the car wants five).
ok(Object.keys(modes).length >= 2, 'the set uses at least two fault modes (' + Object.keys(modes).join(', ') + ')');

// The tree itself: depth, size and limits.
{
  const tree = set.jobs[0].tree, T = L.compile(tree, { engine: 'tree' });
  let sw = 0, three = {};
  tree.boards.forEach((bd, b) => {
    const real = bd.parts.filter(p => !LEVEL[p.t]).length;
    ok(bd.parts.length <= S.LIMITS2.parts && (b === 0 || ((real >= 4 || bd.parts.filter(p => p.t === 'box').length >= 3) && bd.parts.length <= 18)), 'board ' + bd.name + ' is small enough to read (' + bd.parts.length + ' parts)');
    bd.parts.forEach(p => { if (p.t === 'switch') sw++; });
    if (T.depth[b] === 3) three[L.board(T, b).path[1]] = 1;
  });
  ok(sw >= 2 && sw <= 4, 'two to four switches in the whole furnace (' + sw + ')');
  // The furnace has one deep branch (the cabinet) with four units inside it; control power is a single unit.
  ok(Object.keys(three).length >= 1 && T.depth.filter(d => d === 3).length >= 4, 'three levels, with four units on the third');
  ok(tree.boards.length >= 7 && tree.boards.length <= 10, 'seven to ten boards (' + tree.boards.length + ')');
}

const mean = times.reduce((a, b) => a + b, 0) / Math.max(1, times.length), max = Math.max.apply(null, times);
ok(max < 3000, 'every validate is under 3000 ms (max ' + max + ' ms)');
const head = ['id', 'par', 'kind', 'hyps', 'suspects', 'greedy', 'validate', 'board', 'culprit', 'move'];
const all = [head].concat(rows), w = head.map((h, i) => Math.max.apply(null, all.map(r => String(r[i]).length)));
all.forEach(r => console.log('  ' + r.map((c, i) => String(c).padEnd(w[i])).join('  ')));
console.log('furnace: validate mean ' + mean.toFixed(0) + ' ms, max ' + max + ' ms; ' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed'));
process.exit(fails ? 1 : 0);
