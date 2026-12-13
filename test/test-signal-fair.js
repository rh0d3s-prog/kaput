/* The fair bill and the portions (src/signal.js: parBill.diag, parBill.fair, rig.portions).
   - diag and fair on every authored flat job, against an independent pricing of the strategy's lines: diag is the
     dearest line with its fix left out, fair adds the repair of the real fault, and playing parBill.line never
     bills more than fair.
   - Portions: refusals, the count in play, the share code round trip, validate's need, the hint, and that a rig
     without the field is untouched.
   - The Cooking shop's jobs carry portions that cover their need. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const sets = [], addSet = SC.addSet;
SC.addSet = function (set) { const r = addSet(set); sets.push(set); return r; };
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
SC.addSet = addSet;

let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const isProbe = a => a.k === 'meter' || a.k === 'scope';
const total = (C, min, usd) => usd + Math.round(min * C.bill.rate / 60);

/* ---------- the fair bill on every authored job ---------- */
let n = 0, cheaper = 0, t0 = Date.now();
for (const set of sets) for (const j of (set.jobs || [])) {
  if (!j.rig) continue;
  const v = S.validate(j.rig);
  if (!v.ok || !v.parBill) continue;
  n++;
  const C = v.C, pb = v.parBill, cul = S.culprit(C);
  ok(pb.diag && pb.fair, j.id + ': diag and fair are given');
  if (!pb.diag || !pb.fair) continue;
  ok(pb.diag.total === total(C, pb.diag.min, pb.diag.usd) && pb.fair.total === total(C, pb.fair.min, pb.fair.usd), j.id + ': totals follow the minutes and the dollars');
  // fair = diag + the repair of the real fault (nothing on a healthy rig).
  const fx = cul ? C.bill.fix[cul.p] : { min: 0, usd: 0 };
  ok(pb.fair.min === pb.diag.min + fx.min && pb.fair.usd === pb.diag.usd + fx.usd, j.id + ': fair is the proof budget and this repair');
  // The line for the real fault, priced step by step here, fits inside the proof budget, and its bill inside fair.
  let dMin = 0, dUsd = 0;
  pb.line.slice(0, -1).forEach(a => { const c = S.billCost(C, a); dMin += c.min; dUsd += c.usd; });
  ok(60 * dUsd + C.bill.rate * dMin <= 60 * pb.diag.usd + C.bill.rate * pb.diag.min, j.id + ': the real fault is proven within the proof budget');
  const b = S.billOf(C, pb.line);
  ok(b.solved && (b.verdict === 'proven' || b.verdict === 'cleared'), j.id + ': the line proves it');
  ok(b.total <= pb.fair.total, j.id + ': the line bills ' + b.total + ', within fair ' + pb.fair.total);
  // diag depends only on what is seen at the start: every other fault that fits the same first readings gives the
  // same proof budget, so showing it during play gives nothing away.
  if (n % 9 === 0 && cul) {
    const other = S.newGame(C).H.map(i => C.hyps[i]).find(h => h.p >= 0 && (h.p !== cul.p || h.m !== cul.mode));
    if (other) {
      const rig2 = JSON.parse(JSON.stringify(j.rig)); rig2.fault = [other.p, other.m];
      delete rig2.kills;
      const v2 = S.validate(rig2);
      if (v2.ok && v2.parBill && v2.parBill.diag && !j.rig.kills) ok(v2.parBill.diag.total === pb.diag.total, j.id + ': the proof budget is the same for another fault (' + v2.parBill.diag.total + ' and ' + pb.diag.total + ')');
    }
  }
  if (pb.fair.total < pb.total) cheaper++;
}
ok(n >= 250, 'the fair bill was checked on ' + n + ' jobs');
ok(cheaper > n / 2, 'on most jobs the fair bill is below the old worst case (' + cheaper + ' of ' + n + ')');

/* ---------- portions ---------- */
const kit = sets.find(s => s.id === 'kitchen'), loaf = kit.jobs.find(j => j.id === 'k-loaf');
const base = JSON.parse(JSON.stringify(loaf.rig)); delete base.portions;
const v0 = S.validate(base);
ok(v0.ok && v0.needPortions === undefined && v0.parBill.needPortions === undefined && v0.C.portions === null, 'a rig without portions has no need and no count');
ok(S.portionsLeft(S.newGame(v0.C)) === null, 'portionsLeft is null without the rule');
ok(S.manual(v0.C).portions === undefined, 'its manual has no portions');
const big = Object.assign(JSON.parse(JSON.stringify(base)), { portions: S.PORTIONS_MAX }), vb = S.validate(big);
ok(vb.ok && vb.needPortions >= 1 && vb.needPortions === vb.parBill.needPortions, 'validate gives the need: ' + vb.needPortions);
ok(vb.par === v0.par && vb.parBill.total === v0.parBill.total && vb.parBill.fair.total === v0.parBill.fair.total, 'portions that cover the need change no par and no bill');
const need = vb.needPortions;
// The need is the most probes on any line of the strategy: count them on the real fault's line.
ok(vb.parBill.line.filter(isProbe).length <= need, 'the real fault needs no more probes than the need');
const few = Object.assign(JSON.parse(JSON.stringify(base)), { portions: need - 1 });
if (need > 1) { const vf = S.validate(few); ok(!vf.ok && /too few portions/.test(vf.errors.join(' ')), 'too few portions are refused in a plain sentence'); }
[0, -1, 1.5, S.PORTIONS_MAX + 1, '3'].forEach(x => {
  const r = Object.assign(JSON.parse(JSON.stringify(base)), { portions: x }), vr = S.validate(r);
  ok(!vr.ok && /portions must be a whole number/.test(vr.errors.join(' ')), 'portions ' + JSON.stringify(x) + ' are refused');
  ok(S.sanitize2(r).portions === undefined, 'and dropped by sanitize2');
});
const tight = Object.assign(JSON.parse(JSON.stringify(base)), { portions: need });
// The share code: p rides in the twelfth element, only when set.
ok(!/"p":/.test(Buffer.from(S.encode2(base).split('.')[1], 'base64url').toString()) && /"p":/.test(Buffer.from(S.encode2(tight).split('.')[1], 'base64url').toString()), 'p is in the code only when the rig sets portions');
const back = S.decode2(S.encode2(tight));
ok(back && back.portions === need && S.encode2(back) === S.encode2(tight), 'the count round trips through the share code');
ok(S.decode2(S.encode2(base)).portions === undefined, 'no count comes out of a code without one');
ok(S.sanitize2(tight).portions === need, 'sanitize2 keeps a good count');
// In play: each probe uses one, the last one leaves none, and the next is refused; flips and the fix still work.
const vt = S.validate(tight), G = S.newGame(vt.C);
ok(S.portionsLeft(G) === need && S.manual(vt.C).portions === need, 'a new game has every portion, and the manual says how many');
let used = 0;
for (let p = 0; p < vt.C.n && used < need; p++) if (S.canProbe(G, p) && S.act(G, { k: 'meter', p })) { used++; ok(S.portionsLeft(G) === need - used, 'a probe uses one portion (' + (need - used) + ' left)'); }
ok(used === need && S.portionsLeft(G) === 0, 'all portions can be used');
let refused = true, tried = 0;
for (let p = 0; p < vt.C.n; p++) {
  if (!S.canProbe(G, p)) continue;
  tried++;
  if (S.canAfford(G, { k: 'meter', p }) || S.canAfford(G, { k: 'scope', p }) || S.act(G, { k: 'scope', p }) || S.act(G, { k: 'meter', p })) refused = false;
}
ok(tried > 0 && refused && S.portionsLeft(G) === 0, 'with none left every probe is refused (' + tried + ' tried)');
const tests = G.tests, hs = S.act(G, { k: 'hint' });
ok(hs && (!hs.a || !isProbe(hs.a)), 'a hint never points at a probe that cannot be taken');
const cu = S.culprit(vt.C), fs2 = S.act(G, { k: 'fix', p: cu.p, mode: cu.mode });
ok(fs2 && fs2.ok && G.solved, 'the fix still works with no portions left');
// The strategy's own line always fits.
const GL = S.replay(vt.C, vt.parBill.line);
ok(GL.solved && GL.verdict === 'proven' && S.portionsLeft(GL) >= 0 && GL.bill.total <= vt.parBill.fair.total, 'the par-bill line proves it inside the portions and the fair bill');
// Replay gives the same count as play.
ok(S.portionsLeft(S.replay(vt.C, G.actions)) === 0, 'a replay counts the same portions');

/* ---------- the Cooking shop ---------- */
let cook = 0;
const COOK = ['kitchen', 'cooking', 'hard-cooking'];
sets.filter(s => COOK.includes(s.id)).forEach(s => s.jobs.forEach(j => {
  if (j.rig.limit) { ok(j.id === 'hck-line' && j.rig.portions === undefined, j.id + ': the timed walk-through has a time limit in place of portions'); return; }
  const v = S.validate(j.rig);
  cook++;
  ok(v.ok && v.C.portions !== null, j.id + ': has portions and validates');
  if (!v.ok) return;
  const slack = v.C.portions - v.needPortions;
  ok(slack >= 0 && slack <= 1, j.id + ': ' + v.C.portions + ' portions for a need of ' + v.needPortions);
  ok(j.grade < 4 ? slack === 1 : slack === 0, j.id + ': one to spare below grade 4, none at grade 4');
}));
ok(cook === 25, 'all 25 Cooking jobs with portions were checked (' + cook + ')');
sets.filter(s => !COOK.includes(s.id)).forEach(s => (s.jobs || []).forEach(j => { if (j.rig) ok(j.rig.portions === undefined, j.id + ': no portions outside the Cooking shop'); }));

const ms = Date.now() - t0;
console.log('fair: ' + n + ' jobs, ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed') + ' (' + ms + ' ms)');
process.exit(fails ? 1 : 0);
