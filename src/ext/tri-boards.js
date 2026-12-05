/* Sprint's own boards (used by src/ext/triage.js). Sprint used to borrow the job generator's boards with the engine's
   shortest proof played on them: about one and a half readings a board, and faults that need a scope, a flipped switch
   or a second visit. Half of those fell to "tap the leftmost bad reading" and over a third could not be solved from
   one picture at all. These boards are built for a picture puzzle instead.

   What a board is
     One supply, a trunk, one to three branches, a lamp or the like at the end of each. From step 2 one branch starts
     with a switch that is OFF (from step 3, or with an inverter), so some readings are nothing when nothing is wrong; from step 4
     two branches meet in an AND or an OR gate. No covers, no clocks, nothing a meter cannot show.
   Faults
     dead (gives nothing), and from step 4 also weak (one level low) and stuck (a switch or inverter that gives a
     signal whatever comes in). One fault a board, as everywhere in Kaput.
   Readings
     Every part that can be metered carries its reading, as a plain value: nothing is marked good or bad. The fault
     is the part whose reading does not follow from what feeds it, so the player has to know what each part does.
     From step 2 one branch reads nothing and is fine. From step 3 some readings are withheld (often the faulty part's own), as long as the engine still finds exactly
     one part that fits: the fault then has to be placed between a reading that is right and one that is wrong.

   Three makers, all checked by the engine (KS.validate, KS.replay, KS.suspectParts), all decided by their seed:
     sbTriage  { rig, G, cul, shown }            the readings leave one part
     sbHalf    { rig, G, qs, cul }               one line of parts, dead at the end, nothing (or one point) measured:
                                                 qs[p] is the engine's own grade of a first meter reading at p
     sbCall    { rig, G, cul, proven, left }     the same count of readings either way: proven boards have one part
                                                 left, the others a gap two or three parts fit */
var SB_TRIES = 14, SB_PASS = ['wire', 'fuse', 'buffer', 'regulator'], SB_LOADS = ['Lamp', 'Fan', 'Heater', 'Motor'];
var SB_NAME = { supply: 'Supply', wire: 'Wire', fuse: 'Fuse', buffer: 'Driver', regulator: 'Regulator', not: 'Inverter', and: 'AND gate', or: 'OR gate' };
function sbRng(seed) {
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function sbInt(R, n) { return Math.floor(R() * n); }
function sbPick(R, a) { return a[sbInt(R, a.length)]; }
// A board's parts, laid out left to right. opt: { chain: n } gives one line of n fuses and switches (Half-split).
function sbRig(R, step, opt) {
  var P = [], cnt = {}, sw = 0, o = opt || {};
  function add(t, x, y, ins, on) {
    var n;
    if (t === 'switch') n = 'Switch ' + String.fromCharCode(65 + sw++);
    else if (t === 'load') { cnt.load = (cnt.load || 0) + 1; n = sbPick(R, SB_LOADS) + ' ' + cnt.load; }
    else if (t === 'meter') { cnt.meter = (cnt.meter || 0) + 1; n = 'Gauge ' + cnt.meter; }
    else { cnt[t] = (cnt[t] || 0) + 1; n = SB_NAME[t] + ' ' + cnt[t]; }
    var p = { t: t, x: x, y: y, n: n, i: ins };
    if (t === 'switch') p.on = on ? 1 : 0;
    P.push(p);
    return P.length - 1;
  }
  var chain = o.chain | 0, fork = !!o.fork;
  // Never more than six columns (eight on a Half-split line, which carries at most one reading): a phone has to show
  // a reading over every part.
  var trunkN = chain ? (fork ? 1 : 0) : step === 1 ? 2 + sbInt(R, 2) : step >= 4 ? 1 : 1 + sbInt(R, 2);
  var brN = chain ? (fork ? 2 : 1) : step === 1 ? 1 : step === 2 ? 2 : step === 3 ? 2 + sbInt(R, 2) : 3;
  var rows = brN === 1 ? [0] : brN === 2 ? [0, 2] : [0, 2, 4], ty = brN === 1 ? 0 : brN === 2 ? 1 : 2;
  var gate = !chain && step >= 4, offJ = !chain && step >= 2 ? sbInt(R, brN) : -1;
  var last = add('supply', 0, ty, []), x, j, k;
  for (x = 1; x <= trunkN; x++) last = add(chain ? sbPick(R, ['fuse', 'switch']) : sbPick(R, step === 1 ? SB_PASS.concat(['switch']) : SB_PASS), x, ty, [last], 1);
  var ends = [], endX = [];
  for (j = 0; j < brN; j++) {
    var len = chain ? (fork && j === 0 ? 1 : chain) : step === 1 ? 1 : step >= 5 ? 2 : 1 + sbInt(R, 2), prev = last;
    for (k = 0; k < len; k++) {
      var t = chain ? sbPick(R, ['fuse', 'switch']) : sbPick(R, SB_PASS.concat(['switch'])), on = 1;
      if (j === offJ && k === 0) { if (step === 2 || R() < 0.5) { t = 'switch'; on = 0; } else t = 'not'; }
      prev = add(t, trunkN + 1 + k, rows[j], [prev], on);
    }
    ends.push(prev); endX.push(trunkN + len);
  }
  var lx = Math.max.apply(null, endX) + 1;
  if (gate) {
    var g = add(sbPick(R, ['and', 'or']), lx, 1, [ends[0], ends[1]]);
    lx++;
    add('load', lx, 1, [g]);
    add('load', lx, rows[2], [ends[2]]);
  } else for (j = 0; j < brN; j++) add(chain ? 'meter' : 'load', lx, rows[j], [ends[j]]);   // a gauge can only fail one way, so a line weighs evenly
  return { v: 2, title: 'Sprint board', story: '', author: 'Kaput', cols: lx + 1, rows: rows[rows.length - 1] + 1, parts: P, sbTrunk: trunkN };
}
// Break one part so that the board is fair. Returns the engine's verdict (v.ok) or null.
function sbBreak(R, rig, step, only) {
  var P = rig.parts, pool = [], i;
  // Past the first step a fault in the trunk is the easy kind (everything after it is wrong): the branches get three
  // chances to the trunk's one, so most faults sit beside readings that are nothing and fine.
  for (i = 0; i < P.length; i++) if (!only || only(i)) { pool.push(i); if (!only && step >= 2 && P[i].x > (rig.sbTrunk | 0)) pool.push(i, i); }
  for (var t = 0; t < 6 && pool.length; t++) {
    var p = sbPick(R, pool), mode = 'dead', r = R();
    if (step >= 4 && !only) {
      if (r < 0.25 && ['supply', 'wire', 'regulator', 'buffer'].indexOf(P[p].t) >= 0) mode = 'weak';
      else if (r < 0.45 && ((P[p].t === 'switch' && !P[p].on) || P[p].t === 'not')) mode = 'stuck';
    }
    rig.fault = [p, KS.MODES.indexOf(mode)];
    try { var v = KS.validate(rig, 200000); if (v.ok && v.C) return v; } catch (e) { /* try another part */ }
  }
  return null;
}
function sbMeters(list) { return list.map(function (p) { return { k: 'meter', p: p }; }); }
function sbLeft(C, list) { var G = KS.replay(C, sbMeters(list)); return { G: G, n: G.solved || G.failed ? 0 : KS.suspectParts(C, G.H).length }; }
function sbShuffle(R, a) { for (var i = a.length - 1; i > 0; i--) { var j = sbInt(R, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
// The parts a meter can be put on: everything but the lamps and gauges, which show themselves.
function sbProbes(rig) { var out = []; rig.parts.forEach(function (p, i) { if (p.t !== 'load' && p.t !== 'meter') out.push(i); }); return out; }
// A board with every reading on it and one part left, or null.
function sbBase(R, step) {
  var rig = sbRig(R, step), v = sbBreak(R, rig, step);
  if (!v) return null;
  var cul = KS.culprit(v.C), all = sbProbes(rig), full = sbLeft(v.C, all);
  if (!cul || full.n !== 1) return null;
  return { rig: rig, C: v.C, cul: cul.p, all: all };
}
// Take readings away while `keep(n)` still holds for the number of parts that fit; returns the readings left.
function sbWithhold(R, B, want, first, keep) {
  var shown = B.all.slice(), order = sbShuffle(R, B.all.slice()), taken = 0;
  if (first >= 0 && order.indexOf(first) >= 0) { order.splice(order.indexOf(first), 1); order.unshift(first); }
  for (var k = 0; k < order.length && taken < want; k++) {
    var trial = shown.filter(function (p) { return p !== order[k]; });
    if (keep(sbLeft(B.C, trial).n)) { shown = trial; taken++; }
  }
  return { shown: shown, taken: taken };
}
function sbWant(step, n) { return step <= 2 ? 0 : step === 3 ? 1 : step === 4 ? Math.ceil(n / 3) : Math.ceil(n / 2); }
function sbTriage(seed, i, step) {
  for (var t = 0; t < SB_TRIES; t++) {
    try {
      var R = sbRng(hashStr('kaput-sb-tri-' + seed + '-' + i + '-' + step + '-' + t)), B = sbBase(R, step);
      if (!B) continue;
      // From step 3 the faulty part's own reading is the first to go, three boards in four.
      var w = sbWithhold(R, B, sbWant(step, B.all.length), step >= 3 && R() < 0.75 ? B.cul : -1, function (n) { return n === 1; });
      var L = sbLeft(B.C, w.shown);
      if (L.n !== 1) continue;
      return { rig: B.rig, G: L.G, cul: B.cul, shown: w.shown };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
function sbCall(seed, i, step) {
  for (var t = 0; t < SB_TRIES * 2; t++) {
    try {
      var R = sbRng(hashStr('kaput-sb-call-' + seed + '-' + i + '-' + step + '-' + t)), B = sbBase(R, step);
      if (!B) continue;
      var proven = R() < 0.5, want = Math.max(2, sbWant(step, B.all.length)), w;
      if (proven) w = sbWithhold(R, B, want, -1, function (n) { return n === 1; });
      else {
        // Open a gap at the fault first (its own reading goes, then others), and never let more than three parts fit.
        w = sbWithhold(R, B, want, B.cul, function (n) { return n >= 1 && n <= 3; });
      }
      var L = sbLeft(B.C, w.shown);
      if (w.taken !== want || (proven ? L.n !== 1 : L.n < 2 || L.n > 3)) continue;
      return { rig: B.rig, G: L.G, cul: B.cul, proven: proven, left: L.n, shown: w.shown };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
/* Half-split: one line of fuses and switches (each can only fail one way here, so every part weighs the same and
   the middle is the best place to look). Step 1 five parts, step 2 six; step 3 has one reading already taken;
   steps 4 and 5 hang the line off a trunk with a second branch that works, which clears the trunk; step 5 has a
   reading taken as well. The engine grades every first reading, as it does on a job. */
function sbHalf(seed, i, step) {
  for (var t = 0; t < SB_TRIES; t++) {
    try {
      var R = sbRng(hashStr('kaput-sb-half-' + seed + '-' + i + '-' + step + '-' + t));
      var n = [0, 5, 6, 6, 5, 5][step] || 5, fork = step >= 4, rig = sbRig(R, step, { chain: n, fork: fork }), P = rig.parts;
      // the line: with a fork, the second branch; else every part but the lamp
      var line = [];
      P.forEach(function (p, k) { if (p.t !== 'load' && p.t !== 'meter' && p.t !== 'supply' && (!fork || p.y === 2)) line.push(k); });
      var v = sbBreak(R, rig, 1, function (k) { return line.indexOf(k) >= 0; });
      if (!v) continue;
      var cul = KS.culprit(v.C), pre = [];
      if (!cul) continue;
      if (step === 3 || step === 5) pre = [{ k: 'meter', p: line[1 + sbInt(R, line.length - 2)] }];
      var G0 = KS.replay(v.C, pre);
      if (G0.solved || G0.failed || G0.steps.length !== pre.length || KS.suspectParts(v.C, G0.H).length < 3) continue;
      var qs = {}, sharp = [], other = false;
      for (var p = 0; p < P.length; p++) {
        var T1 = KS.replay(v.C, pre.concat([{ k: 'meter', p: p }]));
        if (T1.steps.length !== pre.length + 1) continue;
        qs[p] = String(T1.steps[T1.steps.length - 1].q);
        if (qs[p] === 'sharp') sharp.push(p); else other = true;
      }
      if (!sharp.length || !other) continue;
      return { rig: rig, G: G0, qs: qs, cul: sharp[0], fault: cul.p };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
/* Why, in a line, for a miss. It names the faulty part and says how the readings give it away; if the part tapped
   reads exactly as it should, or reads wrong only because of what reaches it, it says that too. */
function sbWhy(b, tapped) {
  var P = b.rig.parts, st = {}, cul = b.cul;
  b.G.steps.forEach(function (s) { if (s.k === 'meter' && s.p !== undefined) st[s.p] = { val: s.val, exp: s.exp }; });
  var h = 'It was <b>' + esc(P[cul].n) + '</b>. ';
  if (!(P[cul].i || []).length) h += 'A supply should give a normal reading whatever else happens, and this one does not.';
  else if (P[cul].t === 'load') h += 'It is fed as it should be and still does not work.';
  else if (st[cul] && st[cul].val !== st[cul].exp) h += 'What feeds it is right, and what comes out of it is not.';
  else if (st[cul]) h += 'Its reading is right here; what it does wrong shows further on.';
  else h += 'Its own reading is not shown: what feeds it is right, and what it feeds is wrong.';
  if (tapped >= 0 && tapped !== cul && tapped < P.length) {
    var x = st[tapped];
    if (x && x.val === x.exp) h += ' <b>' + esc(P[tapped].n) + '</b> reads as it should' + ((P[tapped].i || []).length ? ' for what reaches it.' : '.');
    else if (x) h += ' <b>' + esc(P[tapped].n) + '</b> reads wrong only because of what reaches it.';
  }
  return h;
}
