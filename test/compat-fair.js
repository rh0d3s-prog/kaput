/* compat-fair: the engine before the fair bill and the portions (an old src/signal.js given as a file) against today's,
   on every authored flat job. Not run by test/run.js.
     node test/compat-fair.js <old-signal.js>
   Compared field by field: sanitize2, share codes both ways, validate (every key but the compiled C; in parBill the
   new diag and fair are left out), the manual, and random games step by step (every step, the bill, the verdict, the
   stars). A rig without rig.portions must be identical. */
'use strict';
const path = require('path'), fs = require('fs');
const oldFile = process.argv[2];
if (!oldFile) { console.error('usage: node test/compat-fair.js <old-signal.js>'); process.exit(2); }
const NEW = require('../src/signal.js'), OLD = require(path.resolve(oldFile)), SC = require('../src/signal-content.js');
const sets = [], addSet = SC.addSet;
SC.addSet = function (set) { const r = addSet(set); sets.push(set); return r; };   // as registered (the registry fills in the rig)
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let checks = 0, fails = 0, jobs = 0, skipped = 0;
function same(a, b, msg) { checks++; if (JSON.stringify(a) !== JSON.stringify(b)) { fails++; if (fails <= 20) console.log('  DIFF: ' + msg); } }
function strip(v) {
  const o = {};
  Object.keys(v).forEach(k => { if (k !== 'C') o[k] = v[k]; });
  if (o.parBill) { o.parBill = Object.assign({}, o.parBill); delete o.parBill.diag; delete o.parBill.fair; }
  return o;
}
let seed = 7;
function rnd(n) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }
function play(S, rig, picks) {
  const v = S.validate(rig), G = S.newGame(v.C), out = [];
  for (let t = 0; t < picks.length && !G.solved && !G.failed; t++) {
    const C = G.C, k = picks[t], acts = [];
    for (let p = 0; p < C.n; p++) { acts.push({ k: 'meter', p: p }); acts.push({ k: 'scope', p: p }); acts.push({ k: 'flip', p: p }); }
    for (let m = 0; m < C.nM; m++) acts.push({ k: 'open', m: m });
    const st = S.act(G, acts[k % acts.length]);
    out.push(st ? [st.k, st.before, st.after, st.q, st.cost] : null);
  }
  const cul = S.culprit(v.C);
  if (!G.solved && !G.failed) { const st = S.act(G, cul ? { k: 'fix', p: cul.p, mode: cul.mode } : { k: 'signoff' }); out.push(st ? [st.k, st.ok, st.verdict] : null); }
  out.push([G.bill, G.verdict, G.tests, S.stars(G, v.par), S.score(G)]);
  return out;
}
for (const set of sets) for (const j of (set.jobs || [])) {
  if (!j.rig) { skipped++; continue; }
  if (j.rig.portions !== undefined) { skipped++; continue; }      // a new rule: nothing to compare with
  jobs++;
  const rig = j.rig, id = j.id;
  same(OLD.sanitize2(rig), NEW.sanitize2(rig), id + ' sanitize2');
  const co = OLD.encode2(rig), cn = NEW.encode2(rig);
  same(co, cn, id + ' share code');
  same(OLD.decode2(co), NEW.decode2(co), id + ' decode2');
  const vo = OLD.validate(rig), vn = NEW.validate(rig);
  same(strip(vo), strip(vn), id + ' validate');
  if (!vo.ok || !vn.ok) continue;
  same(OLD.manual(vo.C), NEW.manual(vn.C), id + ' manual');
  for (let g = 0; g < 6; g++) {
    const picks = []; for (let t = 0; t < 8; t++) picks.push(rnd(1000));
    same(play(OLD, rig, picks), play(NEW, rig, picks), id + ' game ' + g);
  }
}
console.log('compat-fair: ' + jobs + ' jobs (' + skipped + ' skipped), ' + checks + ' checks, ' + (fails ? fails + ' DIFFERENCES' : 'no difference'));
process.exit(fails ? 1 : 0);
