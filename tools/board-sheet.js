/* A review sheet for every authored board: node tools/board-sheet.js <out folder> [set id]
   One text file per set: for each job everything the player reads (story, scene, questions, manual, how card), the
   board as wired (parts, feeds, covers, what is free to see at the start), and what the engine says about it (par,
   the par line, a greedy play, the opening suspects). Plus index.tsv with one line a job and mechanical flags.
   Not a test: it is for reading a set as a whole when reviewing it. */
'use strict';
const path = require('path'), fs = require('fs');
const w = path.join(__dirname, '..'), out = process.argv[2], only = process.argv[3];
if (!out) { console.log('usage: node tools/board-sheet.js <out folder> [set id]'); process.exit(1); }
const S = require(path.join(w, 'src/signal.js')), SC = require(path.join(w, 'src/signal-content.js')), L = require(path.join(w, 'src/levels.js'));
const dir = path.join(w, 'src/sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
fs.mkdirSync(out, { recursive: true });
const index = ['set\tid\ttitle\tskin\tgrade\tmove\tkind\tparts\tpar\texact\tgreedy\tsuspects\tsuspectParts\tfault\tflags'];
const modeOf = m => typeof m === 'number' ? S.MODES[m] : String(m);

function partLine(P, p, i, mods) {
  const bits = [];
  if (p.i && p.i.length) bits.push('fed by ' + p.i.map(k => P[k] ? P[k].n : '?' + k).join(' + '));
  if (p.u) bits.push('supports: ' + p.u.map(k => S.SUPPORT_KINDS[k] || k).join(','));
  if (p.t === 'switch') bits.push(p.on ? 'ON' : 'OFF');
  if (p.b && p.t !== 'box') bits.push('buried');
  if (p.s) bits.push('sealed');
  if (p.max) bits.push('max ' + p.max);
  if (p.t === 'box') bits.push('-> board ' + p.b);
  if (p.t === 'port' || p.t === 'in') bits.push('k ' + (p.k || 0));
  const m = mods.find(mm => (mm.parts || []).indexOf(i) >= 0);
  if (m) bits.push('inside cover "' + m.name + '"');
  return '  ' + String(i).padStart(2) + ' ' + p.t.padEnd(9) + ' (' + p.x + ',' + p.y + ') ' + p.n + (bits.length ? '   [' + bits.join('; ') + ']' : '');
}
function manualText(man) {
  if (!man) return ['  (no manual)'];
  const o = [];
  if (man.system) o.push('  System: ' + man.system);
  const mm = man.modules || {}; Object.keys(mm).forEach(k => o.push('  Cover ' + k + ': ' + mm[k]));
  const pp = man.parts || {}; Object.keys(pp).forEach(k => o.push('  Part ' + k + ': ' + pp[k]));
  (man.notes || []).forEach(n => o.push('  Note: ' + n));
  return o;
}
function textOf(j, r) {
  const o = [];
  o.push('TITLE: ' + (r.title || ''));
  o.push('STORY (the customer): ' + (r.story || ''));
  if (j.says) o.push('SAYS (claims checked against free readings): ' + j.says.map(x => x[0] + ' = ' + x[1]).join('; '));
  if (j.scene) o.push('SCENE: ' + j.scene);
  if (j.questions) j.questions.forEach(q => o.push('ASK: ' + q.q + '  ->  ' + q.a));
  if (j.herring) o.push('HERRING (what the customer blames): ' + j.herring);
  if (j.decoy) o.push('DECOY: ' + JSON.stringify(j.decoy));
  if (j.voices) o.push('VOICES: ' + JSON.stringify(j.voices));
  if (j.guide) o.push('GUIDE: ' + JSON.stringify(j.guide));
  if (j.note) o.push('FIELD NOTE: ' + JSON.stringify(j.note));
  if (j.how) o.push('HOW CARD (shown after the solve): ' + j.how.h + ' :: ' + String(j.how.b).replace(/\n+/g, ' / '));
  return o;
}

function flat(set, j, nth) {
  const r = j.rig, o = [], flags = [];
  o.push.apply(o, textOf(j, r));
  const mods = r.modules || [];
  o.push('BOARD (' + r.parts.length + ' parts, ' + mods.length + ' covers' + (r.inspect ? ', INSPECTION' : '') + (r.kills ? ', COMEBACK ' + JSON.stringify(r.kills) : '') + (r.compare ? ', known-good unit to compare' : '') + (r.senses ? ', senses ' + JSON.stringify(r.senses) : '') + (r.limit ? ', limit ' + JSON.stringify(r.limit) : '') + (r.portions ? ', portions ' + r.portions : '') + '):');
  r.parts.forEach((p, i) => o.push(partLine(r.parts, p, i, mods)));
  mods.forEach(m => o.push('  cover "' + m.name + '": ' + (m.line || '') + ' holds ' + (m.parts || []).map(k => r.parts[k].n).join(', ')));
  o.push('MANUAL:'); o.push.apply(o, manualText(r.manual));
  const t0 = Date.now(), v = S.validate(r, 400000), ms = Date.now() - t0;
  if (!v.ok) { o.push('ENGINE: NOT OK ' + JSON.stringify(v.errors)); flags.push('INVALID'); return { o, row: [r.parts.length, '', '', '', '', '', 'INVALID'], flags }; }
  const C = v.C, cu = S.culprit(C), G0 = S.newGame(C);
  const rd = S.readings(G0);
  o.push('FREE AT THE START: ' + rd.free.map(f => r.parts[f.p].n + ' = ' + S.sayCoarse(r.skin, f.coarse)).join('; ') + (rd.sense && rd.sense.length ? ' | senses: ' + rd.sense.map(e => (e.m !== undefined ? 'cover ' + mods[e.m].name : r.parts[e.p].n) + ' ' + e.s + '=' + e.code).join('; ') : ''));
  const G = S.newGame(C); let n = 0;
  while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
  const h0 = S.hypsLeft(G0), sp = S.suspectParts(C, G0.H);
  const hs = h0.map(h => h.none ? 'healthy' : r.parts[h.p].n + ':' + S.MODES[h.mode]);
  const fault = cu ? r.parts[cu.p].n + ' : ' + S.MODES[cu.mode] + ' (shown as "' + S.modeName(r.skin, cu.mode) + '")' : 'none (healthy, signoff)';
  o.push('FAULT: ' + fault);
  o.push('ENGINE: par ' + v.par + (v.exact ? ' exact' : ' NOT EXACT') + ', validate ' + ms + ' ms, greedy play ' + G.tests + ' tests, par bill ' + (v.parBill ? v.parBill.min + ' min $' + v.parBill.usd : '-'));
  o.push('PAR LINE: ' + v.line.map(a => a.k + (a.p !== undefined ? ' ' + r.parts[a.p].n : a.m !== undefined ? ' cover ' + mods[a.m].name : '')).join(', '));
  o.push('OPENING SUSPECTS (' + h0.length + ' explanations on ' + sp.length + ' parts): ' + hs.join('; '));
  // Mechanical flags.
  if (!v.exact) flags.push('par-not-exact');
  if (ms > 1500) flags.push('slow-validate-' + ms);
  if (!r.inspect && nth >= 2 && v.par < 2) flags.push('par<2');
  if (!r.inspect && sp.length <= 2) flags.push('only-' + sp.length + '-suspect-parts');
  if (G.tests > v.par + 3) flags.push('greedy>par+3');
  const names = {}; r.parts.forEach(p => { names[p.n] = (names[p.n] || 0) + 1; });
  Object.keys(names).forEach(k => { if (names[k] > 1) flags.push('dup-name:' + k); });
  r.parts.forEach(p => { const ws = p.n.split(' '); if (ws.some(x => x.length > 11) || p.n.length > 22) flags.push('long-name:' + p.n); });
  if (cu && j.herring && j.herring === r.parts[cu.p].n) flags.push('herring-is-culprit');
  if (j.herring && !r.parts.some(p => p.n === j.herring) && !mods.some(m => m.name === j.herring)) flags.push('herring-not-a-part:' + j.herring);
  if (cu && j.herring) { const hp = r.parts.findIndex(p => p.n === j.herring); if (hp >= 0 && sp.indexOf(hp) < 0) flags.push('herring-cleared-at-start'); }
  if (!j.how) flags.push('no-how');
  if (!j.scene) flags.push('no-scene');
  if (!j.questions && set.id !== 'academy') flags.push('no-questions');
  const man = r.manual || {}; if (!man.system) flags.push('no-manual-system');
  if (man.parts) r.parts.forEach((p, i) => { const line = man.parts[i]; if (!line) flags.push('no-manual-line:' + p.n); else if (line.indexOf(p.n + ':') !== 0) flags.push('manual-line-name:' + p.n); });
  if (cu) { const firstFree = rd.free.length; if (!firstFree) flags.push('nothing-free'); }
  // A fault that sits right at the customer's herring-free obvious spot: the culprit is the only part between the
  // last good free reading and the bad one.
  return { o, flags, row: [r.parts.length, v.par, v.exact ? 1 : 0, G.tests, h0.length, sp.length, cu ? r.parts[cu.p].n + ':' + S.MODES[cu.mode] : 'healthy'] };
}

function deep(set, j) {
  const t = j.tree, o = [], flags = [];
  o.push.apply(o, textOf(j, t));
  if (t.manual) { o.push('MANUAL:'); o.push.apply(o, manualText(t.manual)); }
  t.boards.forEach((b, bi) => {
    o.push('BOARD ' + bi + ' "' + b.name + '"' + (b.line ? ' - ' + b.line : '') + (b.outs ? '  outs: ' + b.outs.map(k => b.parts[k].n).join(', ') : ''));
    b.parts.forEach((p, i) => o.push(partLine(b.parts, p, i, b.modules || [])));
    if (b.manual) o.push.apply(o, manualText(b.manual));
  });
  const t0 = Date.now(), v = L.validate(t), ms = Date.now() - t0;
  if (!v.ok) { o.push('ENGINE: NOT OK ' + JSON.stringify(v.errors)); return { o, flags: ['INVALID'], row: ['', '', '', '', '', '', 'INVALID'] }; }
  const F = t.fault, fb = t.boards[F[0]], n = t.boards.reduce((a, b) => a + b.parts.length, 0);
  o.push('FAULT: board "' + fb.name + '", ' + fb.parts[F[1]].n + ' : ' + modeOf(F[2]));
  o.push('ENGINE: par ' + v.par + ' (' + v.kind + '), ' + ms + ' ms, opening suspects ' + v.hyps0 + ' on ' + v.suspects0 + ' parts, par bill ' + (v.parBill ? v.parBill.min + ' min $' + v.parBill.usd : '-'));
  if (v.kind !== 'exact') flags.push('par-' + v.kind);
  return { o, flags, row: [n, v.par, v.kind === 'exact' ? 1 : 0, '', v.hyps0, v.suspects0, fb.name + '/' + fb.parts[F[1]].n + ':' + modeOf(F[2])] };
}

for (const set of SC.sets()) {
  if (only && set.id !== only) continue;
  const o = ['SET ' + set.id + ': ' + set.title + '  (shop ' + (set.shop || '-') + ', area ' + (set.area || '-') + ', ' + set.jobs.length + ' jobs)', 'BLURB: ' + (set.blurb || ''), ''];
  const moves = {}, faults = {};
  set.jobs.forEach((j, nth) => {
    const kind = j.tree ? 'deep' : (j.rig && j.rig.inspect ? 'inspect' : 'flat');
    o.push('==================== ' + (nth + 1) + '. ' + j.id + '   [' + kind + ', skin ' + (j.skin || (j.rig || j.tree).skin || '-') + ', grade ' + (j.grade || '-') + ', move ' + (j.move || '-') + '] ====================');
    let res;
    try { res = j.tree ? deep(set, j) : flat(set, j, nth); } catch (e) { res = { o: ['ERROR ' + e.message], flags: ['ERROR'], row: ['', '', '', '', '', '', 'ERROR'] }; }
    if (j.move) moves[j.move] = (moves[j.move] || 0) + 1;
    faults[res.row[6]] = 1;
    if (res.flags.length) res.o.push('FLAGS: ' + res.flags.join(', '));
    o.push.apply(o, res.o); o.push('');
    const r = j.rig || j.tree;
    index.push([set.id, j.id, r.title, j.skin || r.skin || '', j.grade || '', j.move || '', kind].concat(res.row).concat([res.flags.join(' ')]).join('\t'));
  });
  o.push('SET SUMMARY: moves ' + JSON.stringify(moves));
  fs.writeFileSync(path.join(out, set.id + '.txt'), o.join('\n') + '\n');
  console.log(set.id, set.jobs.length, 'jobs');
}
fs.writeFileSync(path.join(out, 'index.tsv'), index.join('\n') + '\n');
