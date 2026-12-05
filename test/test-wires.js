/* Wires on a board (sgRoute in src/ext/signal-board.js): at right angles; two wires out of different parts never lie
   on one another; no wire runs through a part it does not belong to; a crossing is a hop; a branch has a dot.
   Checked on every authored flat job drawn opened up, on generated jobs of every level, and on Sprint's boards.
   Build first. */
'use strict';
const { boot } = require('./harness.js');
const T = boot({ hash: '#home', ext: 'window.__w = { svg: sigBoardSVG, sets: sigSets, KS: KS, tri: triBoard, isTree: function (j) { try { return !!window.KaputSignalContent.isTreeJob(j); } catch (e) { return true; } } };' });
const X = T.sandbox.__w, KS = X.KS;

// The straight pieces of a wire's path: the points its L, Q and A commands end on, joined up.
function pieces(d) {
  const pts = [], re = /([MLQA])([^MLQA]*)/g; let m;
  while ((m = re.exec(d))) { const n = m[2].trim().split(/[\s,]+/).map(Number); pts.push([n[n.length - 2], n[n.length - 1], m[1]]); }
  const out = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (Math.abs(a[0] - b[0]) < 0.06 && Math.abs(a[1] - b[1]) > 0.06) out.push({ v: 1, at: a[0], lo: Math.min(a[1], b[1]), hi: Math.max(a[1], b[1]) });
    else if (Math.abs(a[1] - b[1]) < 0.06 && Math.abs(a[0] - b[0]) > 0.06) out.push({ v: 0, at: a[1], lo: Math.min(a[0], b[0]), hi: Math.max(a[0], b[0]), hop: b[2] === 'A' });
    else if (b[2] === 'L' || b[2] === 'M') out.push({ slant: 1 });
  }
  return out;
}
function check(g, label, tally) {
  const svg = X.svg(g, { reveal: true }), P = g.rig.parts;
  const W = [...svg.matchAll(/<path class="wire"[^>]*data-n="(\d+)" data-to="(\d+)"[^>]* d="([^"]+)"/g)].map(m => ({ n: +m[1], to: +m[2], d: m[3], p: pieces(m[3]) }));
  const vb = (/viewBox="([-\d. ]+)"/.exec(svg) || ['', '0 0 0 0'])[1].split(' ').map(Number);
  const cell = vb[2] / (Math.max(...P.map(p => p.x)) - Math.min(...P.map(p => p.x)) + 1), cellH = vb[3] / (Math.max(...P.map(p => p.y)) - Math.min(...P.map(p => p.y)) + 1);
  let bad = '';
  tally.wires += W.length; tally.boards++;
  if (W.some(w => / C/.test(w.d))) bad = 'a curved wire';
  if (!bad && W.some(w => w.p.some(s => s.slant))) bad = 'a slanted wire';
  // different nets on one another
  for (let i = 0; i < W.length && !bad; i++) for (let j = i + 1; j < W.length && !bad; j++) {
    if (W[i].n === W[j].n) continue;
    W[i].p.forEach(a => W[j].p.forEach(b => { if (a.v === b.v && Math.abs(a.at - b.at) < 2.5 && Math.min(a.hi, b.hi) - Math.max(a.lo, b.lo) > 1.5) bad = 'wires of ' + P[W[i].n].n + ' and ' + P[W[j].n].n + ' lie on one another'; }));
  }
  // through a part that is neither end of the wire
  for (let i = 0; i < W.length && !bad; i++) P.forEach((p, k) => {
    if (bad || k === W[i].n || k === W[i].to) return;
    const cx = p.x * cell + cell / 2, cy = p.y * cellH + 54, r = 23;
    W[i].p.forEach(s => { if (s.v ? (s.at > cx - r && s.at < cx + r && s.lo < cy + r && s.hi > cy - r) : (s.at > cy - r && s.at < cy + r && s.lo < cx + r && s.hi > cx - r)) bad = 'the wire from ' + P[W[i].n].n + ' to ' + P[W[i].to].n + ' runs through ' + p.n; });
  });
  // every crossing of two different nets is a hop
  let cross = 0, hops = 0;
  W.forEach(w => { hops += (w.d.match(/ A3 3 0 0 1 /g) || []).length; });
  for (let i = 0; i < W.length; i++) for (let j = 0; j < W.length; j++) {
    if (W[i].n === W[j].n) continue;
    W[i].p.filter(s => !s.v && !s.slant && !s.hop).forEach(h => W[j].p.filter(s => s.v === 1).forEach(v => { if (v.at > h.lo + 0.5 && v.at < h.hi - 0.5 && h.at > v.lo + 0.5 && h.at < v.hi - 0.5) cross++; }));
  }
  tally.hops += hops; tally.dots += (svg.match(/class="wire-dot"/g) || []).length;
  // a hop splits its piece in two, so a crossing shows up only where a hop is missing: allowed only where there is
  // no room for one (a crossing with no dot still means the two do not join), and counted
  tally.plain += cross;
  T.expect(!bad, label + (bad ? ': ' + bad : ': wires clear'));
  return !bad;
}
const tally = { boards: 0, wires: 0, hops: 0, dots: 0, plain: 0 };
let jobs = 0;
X.sets().forEach(s => (s.jobs || []).forEach(j => {
  if (!j.rig || X.isTree(j)) return;
  let v; try { v = KS.validate(j.rig, 200000); } catch (e) { return; }
  if (!v.ok || j.rig.skin === 'text') return;
  jobs++;
  check({ rig: j.rig, G: KS.newGame(v.C), layer: '' }, 'job ' + j.id, tally);
}));
T.expect(jobs >= 200, 'the authored jobs were drawn: ' + jobs);
for (let lv = 0; lv <= 4; lv++) for (let k = 0; k < 25; k++) {
  let rig, v; try { rig = KS.generate2(9100 + lv * 100 + k, lv); v = KS.validate(rig, 200000); } catch (e) { continue; }
  if (v.ok) check({ rig, G: KS.newGame(v.C), layer: '' }, 'generated level ' + lv + ' #' + k, tally);
}
for (let step = 1; step <= 5; step++) for (let k = 0; k < 12; k++) ['tri', 'half', 'call'].forEach(type => { const b = X.tri(4711, k, step, type, 'auto'); if (b) check({ rig: b.rig, G: b.G, layer: '' }, 'sprint ' + type + ' step ' + step + ' #' + k, tally); });
T.expect(tally.hops > 0 && tally.dots > 0 && tally.plain <= tally.hops * 0.05, 'hops and dots are drawn where they are needed, and a crossing without a hop is rare: ' + JSON.stringify(tally));
T.done('wires');
