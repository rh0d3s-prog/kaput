/* The garage set (src/sigpacks/3-garage.js): every job validates with an exact, pinned par, the set runs easiest
   first, stories state only true symptoms and never the answer, manuals never pair the culprit with a fault word,
   herrings and decoys are real and wrong, share codes carry each job, and each job really needs the move it
   teaches: the other side, a flip, the meter walk, reading a box's output before a swap, and the scope. */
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
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }

const IDS = ['g-lamp', 'g-radio', 'g-bulbs', 'g-crank', 'g-fan', 'g-nocrank', 'g-wipers', 'g-blower', 'g-fuelpump'];
const PARS = { 'g-lamp': 1, 'g-radio': 1, 'g-bulbs': 1, 'g-crank': 2, 'g-fan': 3, 'g-nocrank': 4, 'g-wipers': 6, 'g-blower': 2, 'g-fuelpump': 2 };
// The sense jobs come after the meter-and-scope jobs, ordered among themselves (a later chapter, easiest first again).
const SENSE_JOBS = ['g-blower', 'g-fuelpump'];
// The same rig with every sense taken away, for comparing pars.
function plainOf(rig) { const r = JSON.parse(JSON.stringify(rig)); delete r.senses; delete r.free; return r; }
const FAULT_WORDS = /\b(broken|break|breaks|dead|died|dies|short|shorted|shorts|shorting|weak|weakened|noisy|gappy|stuck|fail|failed|fails|failing|faulty|fault|bad|blown|worn|clogged|clog|leak|leaks|leaking|cracked|burnt|burned|loose|dirty|damaged|defective|culprit|guilty|corroded|corrosion|chafed)\b/i;
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|demister|bonnet|windscreen)\b/i;

function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function stateOf(c) { return c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady')); }
function textOf(man) { return [man.system || ''].concat(Object.values(man.modules || {}), Object.values(man.parts || {}), man.notes || []); }
function provenBy(C, line) { const G = S.replay(C, line), cu = S.culprit(C); return G.H.length === 1 && C.hyps[G.H[0]].p === cu.p && C.hyps[G.H[0]].m === cu.mode && S.canFix(G, cu.p); }
function cost(C, line) { return S.replay(C, line).tests; }
// Fewest-tests proof that uses none of the given action kinds, by breadth-first search over lines (the jobs are small).
function cheapestWithout(C, banned, cap) {
  const acts = [];
  for (let p = 0; p < C.n; p++) ['meter', 'scope', 'flip'].forEach(k => { if (banned.indexOf(k) < 0) acts.push({ k, p }); });
  for (let m = 0; m < C.nM; m++) if (banned.indexOf('open') < 0) acts.push({ k: 'open', m });
  let best = Infinity, frontier = [[]];
  for (let depth = 0; depth < 5 && frontier.length; depth++) {
    const next = [];
    for (const line of frontier) {
      if (provenBy(C, line)) { best = Math.min(best, cost(C, line)); continue; }
      for (const a of acts) {
        const l2 = line.concat([a]), G = S.replay(C, l2);
        if (G.tests > cap || G.steps.length < l2.length) continue;     // over budget, or the engine refused the action
        next.push(l2);
      }
    }
    frontier = next.length > 20000 ? next.slice(0, 20000) : next;
  }
  return best;
}

const set = SC.sets().find(s => s.id === 'garage');
ok(set && set.title === 'In the garage', 'the garage set is registered');
ok(set && JSON.stringify(set.jobs.map(j => j.id)) === JSON.stringify(IDS), 'job ids are the stable list ' + IDS.join(', '));
const raw = RAW.garage;
ok(raw && raw.blurb && raw.blurb.length > 10, 'the set has a blurb');

let lastPar = -1;
(set ? set.jobs : []).forEach((j, k) => {
  const R = raw.jobs[k], rig = j.rig, tag = j.id;
  ok(/^g-[a-z0-9-]{1,21}$/.test(j.id), tag + ': id is short and plain');
  const v = S.validate(rig, 400000);
  ok(v.ok, tag + ': validates (' + v.errors.join(' ') + ')');
  if (!v.ok) return;
  ok(v.exact && v.par === PARS[j.id], tag + ': par is exactly ' + PARS[j.id] + ' (now ' + v.par + ')');
  if (SENSE_JOBS.indexOf(j.id) === 0) lastPar = -1;
  ok(v.par >= lastPar, tag + ': set is ordered by par');
  ok(S.sensesOn(rig) === (SENSE_JOBS.indexOf(j.id) >= 0), tag + ': uses senses only if it is a sense job');
  ok(v.par <= 10, tag + ': not tedious (par ' + v.par + ')');
  lastPar = v.par;
  const C = v.C, cu = S.culprit(C), cp = rig.parts[cu.p], mode = S.MODES[cu.mode];
  ok(cu.p === R.rig.fault[0] && mode === R.rig.fault[1], tag + ': fault survives the registry as authored');
  ok(rig.title === R.rig.title && rig.story === R.rig.story && JSON.stringify(rig.manual) === JSON.stringify(R.rig.manual), tag + ': nothing clipped');
  rig.parts.forEach((p, i) => ok(p.n === R.rig.parts[i].n && p.n.length <= S.LIMITS2.label && p.n.split(' ').length <= 2, tag + ': short label kept: ' + R.rig.parts[i].n));
  ok(new Set(rig.parts.map(p => p.n.toLowerCase())).size === rig.parts.length, tag + ': labels are unique');
  ok(S.newGame(C).H.length >= 2, tag + ': the opening evidence leaves more than one suspect');

  // Story: true claims, at least one real symptom, never the culprit or its mode.
  const rd = S.readings(S.newGame(C)), at = {};
  rd.free.forEach(x => { at[rig.parts[x.p].n] = x.coarse; });
  ok(rig.story.length > 20 && rig.story.length <= S.LIMITS2.story, tag + ': story length');
  ok(!has(rig.story, cp.n) && !has(rig.story, mode) && !/\bshort/i.test(rig.story), tag + ': story does not give the answer');
  let off = false;
  j.says.forEach(c => {
    const pt = rig.parts.find(p => p.n === c[0]);
    ok(pt && (pt.t === 'load' || pt.t === 'meter') && has(rig.story, c[0]), tag + ': claim is about a load or gauge the story mentions: ' + c[0]);
    ok(pt && stateOf(at[c[0]]) === c[1], tag + ': ' + c[0] + ' really is ' + c[1]);
    if (pt && at[c[0]] !== S.coarse(C.healthy[C.cfg0 * C.n + rig.parts.indexOf(pt)])) off = true;
  });
  ok(off, tag + ': the story states a symptom that is really off');
  rd.free.forEach(x => {
    const n = rig.parts[x.p].n;
    if (x.coarse !== S.coarse(C.healthy[C.cfg0 * C.n + x.p]) && has(rig.story, n)) ok(j.says.some(c => c[0] === n), tag + ': a symptom the story names is listed: ' + n);
  });

  // The scene: what you find when you arrive. Richer than the story, and just as careful not to give the answer.
  ok(typeof j.scene === 'string' && j.scene.length >= 120 && j.scene.length <= 700, tag + ': has a scene of a few sentences (' + (j.scene || '').length + ')');
  if (j.scene) {
    ok(!has(j.scene, cp.n) && !has(j.scene, mode) && !/\bshort/i.test(j.scene), tag + ': the scene does not give the answer');
    ok(/^[ -~]*$/.test(j.scene) && j.scene.indexOf('!') < 0 && !/ {2}/.test(j.scene) && !BRITISH.test(j.scene), tag + ': the scene is plain ASCII, US spelling, no shouting');
    ok(sentences(j.scene).length >= 3, tag + ': the scene has at least three sentences');
  }

  // Manual.
  const man = rig.manual, ns = sentences(man.system).length;
  ok(ns >= 3 && ns <= 6, tag + ': theory in three to six sentences (' + ns + ')');
  ok(JSON.stringify(Object.keys(man.modules).sort()) === JSON.stringify(rig.modules.map(m => m.id).sort()), tag + ': a manual line per module');
  Object.keys(man.parts).forEach(i => ok(rig.parts[i] && man.parts[i].indexOf(rig.parts[i].n + ': ') === 0, tag + ': parts line starts with its part name: ' + i));
  ok(man.parts[cu.p] && !FAULT_WORDS.test(man.parts[cu.p]), tag + ': the culprit has a plain datasheet line');
  ok(man.notes.some(n => /^Tip: /.test(n)), tag + ': a tip says what the job teaches');
  textOf(man).forEach(t => sentences(t).forEach(s => { if (has(s, cp.n)) ok(!FAULT_WORDS.test(s), tag + ': manual never pairs ' + cp.n + ' with a fault word: "' + s + '"'); }));

  // Style.
  [rig.title, rig.story].concat(textOf(man), rig.modules.map(m => m.name + ' ' + m.line)).forEach(t => {
    ok(/^[ -~]*$/.test(t) && t.indexOf('!') < 0 && !/ {2}/.test(t) && !BRITISH.test(t), tag + ': plain ASCII, US spelling, no shouting: ' + t.slice(0, 40));
  });

  // Herring and decoy.
  if (j.herring) {
    const hp = rig.parts.findIndex(p => p.n === j.herring), hm = rig.modules.findIndex(m => m.name === j.herring);
    ok((hp >= 0 || hm >= 0) && has(rig.story, j.herring), tag + ': the customer names the herring ' + j.herring);
    ok(hp !== cu.p && (hm < 0 || C.modOf[cu.p] !== hm), tag + ': the herring is not where the fault is');
  }
  if (j.decoy) {
    const mi = rig.modules.findIndex(m => m.id === j.decoy), Gd = S.newGame(C), sw = S.doSwap(Gd, { k: 'swap', m: mi });
    ok(mi >= 0 && C.modOf[cu.p] !== mi && sw && !sw.ok && !Gd.solved, tag + ': swapping the decoy ' + j.decoy + ' is a wrong fix');
  }

  // Share code, and the engine's line proves it with three stars.
  const back = S.decode2(S.encode2(rig)), vb = back && S.validate(back, 400000);
  ok(vb && vb.ok && vb.par === v.par, tag + ': survives a share code');
  const G = S.replay(C, v.line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
  ok(G.solved && G.verdict === 'proven', tag + ': following the engine line and fixing is a proven repair');

  // The lesson of each job.
  const cap = v.par + 6;
  if (j.id === 'g-lamp') {
    const shared = [0, 1, 2].map(i => rig.parts[i].n);
    ok(S.newGame(C).H.every(h => shared.indexOf(rig.parts[C.hyps[h].p].n) < 0), tag + ': the working side clears everything shared, for free');
  }
  if (j.id === 'g-radio') {
    const flip = rig.parts.findIndex(p => p.t === 'switch');
    ok(provenBy(C, [{ k: 'flip', p: flip }]), tag + ': one flip of the other branch proves it');
    ok(cp.t === 'wire' && mode === 'short' && rig.parts.some((p, i) => i !== cu.p && p.i.indexOf(cp.i[0]) >= 0 && p.t !== 'meter'), tag + ': the short drags a feed another branch shares');
  }
  if (j.id === 'g-bulbs') {
    const lamp = rig.parts.findIndex(p => p.n === 'Left lamp'), Gc = S.newGame(C), st = S.act(Gc, { k: 'fix', p: lamp, mode: 0 });
    ok(st && st.comeback && Gc.verdict === 'comeback' && S.stars(Gc, v.par) === 1, tag + ': a new bulb seems to fix it, and closes as a pending comeback');
    S.act(Gc, { k: 'reopen' });
    ok(!Gc.solved && Gc.reopened && Gc.H.every(h => C.hyps[h].p !== lamp), tag + ': the customer comes back, and the dead bulb is cleared');
    const Gf = S.replay(C, v.line.concat([{ k: 'fix', p: cu.p, mode: cu.mode }]));
    ok(Gf.bill.total < Gc.bill.total + v.parBill.total, tag + ': finding the cause costs less than a bulb and a return visit');
    ok(Array.isArray(rig.kills) && rig.kills.length === 2, tag + ': both lamps die while the cause is there');
  }
  if (j.id === 'g-crank') {
    ok(v.line.length >= 2 && v.line.every(a => a.k === 'meter'), tag + ': the par line is a meter walk');
    ok(cheapestWithout(C, ['meter', 'scope'], cap) === Infinity, tag + ': nothing but a reading along the path can prove it');
  }
  if (j.id === 'g-fan' || j.id === 'g-nocrank') {
    const mi = rig.modules.findIndex(m => m.id === j.decoy), Gs = S.newGame(C);
    S.doSwap(Gs, { k: 'swap', m: mi });
    ok(!Gs.solved && Gs.wrong === 1 && S.score(Gs) === S.WRONG_COST, tag + ': the shop\'s swap costs a wrong fix and leaves the car broken');
    ok(v.line.some(a => a.k === 'meter' && C.modOf[a.p] !== mi && rig.parts[a.p].i.some(s => C.modOf[s] === mi || a.p === s)) ||
       v.line.some(a => a.k === 'meter' && C.modOf[a.p] < 0), tag + ': the line reads a wire outside the box');
  }
  if (j.id === 'g-blower') {
    // Listening is the clue: the relays sit in a closed cluster, nothing smells or looks wrong (the quick look shows it
    // for free), and the relay's missing click splits the two suspects; then the cover comes off.
    const relay = rig.parts.findIndex(p => p.n === 'Blower relay'), G0 = S.newGame(C), listen = { k: 'sense', p: relay, s: S.SENSES.indexOf('sound') };
    const smell = (S.readings(G0).sense || []).find(x => x.m === 0 && x.s === S.SENSES.indexOf('smell'));
    ok(smell && smell.free && smell.code === 0, tag + ': the quick look notices no smell from the cluster, for free');
    ok(!S.canSense(G0, { k: 'sense', m: 0, s: S.SENSES.indexOf('smell') }), tag + ': smell is never a paid test');
    ok(cu.p === relay && v.line[0].k === 'sense' && v.line[0].s === listen.s, tag + ': the par line starts by listening at the relay');
    ok(cheapestWithout(C, ['sense'], cap) > v.par, tag + ': without listening it costs more');
  }
  if (j.id === 'g-fuelpump') {
    // The free click at the relay is the healthy reading, the customer's suspect is fine, and acting on the guess is a
    // wrong fix. Read right, the click clears everything up to the relay: par 2 with it, 3 without.
    const relay = rig.parts.findIndex(p => p.n === j.herring), rd0 = S.readings(S.newGame(C)).sense, click = rd0.find(x => x.p === relay);
    const x = C.spIdx[relay * 4 + S.SENSES.indexOf('sound')];
    ok(click && click.free && click.code === S.SENSE_READS.sound.indexOf('clicking') && click.code === C.senHealthy[C.cfg0 * C.nSP + x], tag + ': the free sound at the relay is a click, the same as a healthy relay');
    const Gw = S.newGame(C), st = S.act(Gw, { k: 'fix', p: relay, mode: S.MODES.indexOf('dead') });
    ok(st && !st.ok && Gw.wrong === 1 && !Gw.solved, tag + ': fixing the relay the customer blames is a wrong fix');
    ok(S.newGame(C).H.every(h => [2, 3].indexOf(C.hyps[h].p) < 0), tag + ': the click clears the fuse and the relay');
    const noClick = JSON.parse(JSON.stringify(rig)); noClick.free = [{ p: 6, s: 'sound' }];
    const vn = S.validate(noClick, 400000);
    ok(vn.ok && vn.par >= v.par && v.par === 2, tag + ': the click never makes it harder (without it ' + vn.par + ', with it ' + v.par + ')');
  }
  if (j.id === 'g-wipers') {
    ok(cheapestWithout(C, ['scope'], cap) === Infinity, tag + ': no line without the scope can prove it');
    ok(v.line.some(a => a.k === 'scope'), tag + ': the par line uses the scope');
  }
});

const bundle = path.join(__dirname, '..', 'dist', 'bundle.js');
if (fs.existsSync(bundle)) ok(fs.readFileSync(bundle, 'utf8').indexOf("id: 'garage'") >= 0, 'dist/bundle.js includes the garage set');

console.log((fails ? fails + ' of ' : 'all ') + checks + ' garage checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
