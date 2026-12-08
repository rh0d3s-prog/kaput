/* Prove the flat jobs of one set while writing them: node tools/prove-set.js <set id>
   For each job: par, whether it is exact, validate time, the fair bill, a greedy play, the par line, and the opening
   suspects by name. Read the suspects: they show whether the puzzle is the one you meant. A deep system (job.tree)
   prints its par, how the par was found, its size and its fair bill. Not a test: the set's own test/test-<set>.js pins what this prints. */
const path = require('path'), fs = require('fs');
const w = path.join(__dirname, '..'), id = process.argv[2];
const S = require(path.join(w, 'src/signal.js')), SC = require(path.join(w, 'src/signal-content.js'));
const dir = path.join(w, 'src/sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const set = SC.sets().find(s => s.id === id);
if (!set) { console.log('No set ' + id + '. Sets: ' + SC.sets().map(s => s.id).join(', ')); process.exit(1); }
for (const j of set.jobs) {
  if (j.tree) {
    const L = require(path.join(w, 'src/levels.js')), t1 = Date.now(), tv = L.validate(j.tree), tms = Date.now() - t1;
    if (!tv.ok) { console.log(j.id, 'NOT OK', JSON.stringify(tv.errors)); continue; }
    const F = j.tree.fault, fb = j.tree.boards[F[0]];
    console.log(j.id, 'deep: par', tv.par, tv.kind, tms + 'ms', 'boards', j.tree.boards.length, 'parts', j.tree.boards.reduce((n, b) => n + b.parts.length, 0), 'bill', tv.parBill && (tv.parBill.min + 'min $' + tv.parBill.usd), '| fault on', fb.name + ':', fb.parts[F[1]].n, typeof F[2] === 'number' ? S.MODES[F[2]] : F[2], '| opening suspects', tv.hyps0, 'on', tv.suspects0, 'parts');
    continue;
  }
  if (!j.rig) { console.log(j.id, 'no board, skipped'); continue; }
  const t0 = Date.now(), v = S.validate(j.rig, 400000), ms = Date.now() - t0;
  if (!v.ok) { console.log(j.id, 'NOT OK', JSON.stringify(v.errors)); continue; }
  const C = v.C, cu = S.culprit(C);
  const G = S.newGame(C); let n = 0;
  while (G.H.length > 1 && n++ < 40) { const a = S.suggest(G); if (!a) break; S.act(G, a); }
  // A healthy inspection has no culprit: the last step is the signoff.
  const end = cu ? { k: 'fix', p: cu.p, mode: cu.mode } : { k: 'signoff' };
  for (let m = 0; cu && m < C.nM && !S.canFix(G, cu.p); m++) if (S.canOpen(G, m)) S.act(G, { k: 'open', m });
  S.act(G, end);
  const P = S.replay(C, v.line.concat([end]));
  const h0 = S.hypsLeft(S.newGame(C)).map(h => h.none ? 'healthy' : j.rig.parts[h.p].n + ':' + S.MODES[h.mode]);
  console.log(j.id, 'par', v.par, 'exact', v.exact, ms + 'ms', 'bill', v.parBill && (v.parBill.min + 'min $' + v.parBill.usd), 'greedy', G.tests, G.verdict, 'line', P.tests, P.verdict, '|', v.line.map(a => a.k + (a.p !== undefined ? ':' + j.rig.parts[a.p].n : '')).join(', '));
  console.log('    suspects ' + h0.length + ': ' + h0.join('; '));
}
