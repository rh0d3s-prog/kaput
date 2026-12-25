/* Sprint's own boards (used by src/ext/triage.js). Sprint used to borrow the job generator's boards with the engine's
   shortest proof played on them: about one and a half readings a board, and faults that need a scope, a flipped switch
   or a second visit. Half of those fell to "tap the leftmost bad reading" and over a third could not be solved from
   one picture at all. These boards are built for a picture puzzle instead.

   What a board is
     One supply, a trunk ending in a junction, one to three branches, a device at the end of each, at most six
     columns. From step 2 one branch starts with a switch that is OFF (from step 3, or with a backup, which gives
     only when its feed is nothing), so some readings are nothing when nothing is wrong. From step 3 a branch may
     hold a relay whose dashed control line comes from another branch, and two branches may meet in one device: an
     either-feed, mostly, when one side is off by design (the reading that is nothing on the way is then not the
     fault), else a needs-both. No covers, no clocks, nothing a meter cannot show.
   The dress
     The same seed is the same wiring, fault and readings in every shop (sbDress): only the names, the words of the
     readings and the pictures change.
   Faults
     dead (gives nothing); from step 3 a switch that is off or a backup may be stuck (gives a signal whatever comes
     in); from step 4 also weak (one level low). One fault a board, as everywhere in Kaput.
   Readings
     Every part that can be metered carries its reading, as a plain value: nothing is marked good or bad. The fault
     is the part whose reading does not follow from what feeds it, so the player has to know what each part does.
     From step 3 some readings are withheld (the faulty part's own first), as long as the engine still finds exactly
     one part that fits.
   What is said
     Each device shows its state in a word, and sbSay gives the customer's complaint: the devices that are not as
     they should be. Tracing back from a complaint to the first reading that is not normal finds the fault on every
     board of steps 1 and 2 and on about three in five after that (simulated); the rest need the parts understood.
   Three makers, all checked by the engine (KS.validate, KS.replay, KS.suspectParts), all decided by their seed:
     sbTriage  { rig, G, cul, shown }            the readings leave one part
     sbHalf    { rig, G, qs, cul }               one line of parts, dead at the end, nothing (or one point) measured:
                                                 qs[p] is the engine's own grade of a first meter reading at p
     sbCall    { rig, G, cul, proven, left }     the same count of readings either way: proven boards have one part
                                                 left, the others a gap two or three parts fit */
var SB_TRIES = 14, SB_PASS = ['wire', 'fuse', 'regulator'];
/* The dress: a board is the same puzzle in every shop, in that shop's parts and words. A dress names the engine's
   skin (the words of the readings and of what a device shows, and the pictures) and what each role is called there.
   Gate names (AND gate, OR gate, Inverter) are used only in the Logic shop; everywhere else a part is named for what
   it needs. Names are short: two lines of eleven letters under a part, sixteen with its number.
   Roles: supply, wire, fuse, switch, regulator, relay (passes its feed only while its dashed control line has
   something), junction (feeds every branch), and (needs both), or (either), not (gives only when its feed is
   nothing), meter (a gauge), and four devices a shop ends its branches with. */
var SB_SKINS = {
  electric: ['Supply', 'Wire', 'Fuse', 'Switch', 'Regulator', 'Relay', 'Junction', 'Interlock', 'Either feed', 'Backup', 'Gauge'],
  car: ['Battery', 'Wire', 'Fuse', 'Switch', 'Regulator', 'Relay', 'Junction', 'Interlock', 'Either feed', 'Backup', 'Gauge'],
  plumbing: ['Main', 'Pipe', 'Check valve', 'Valve', 'Regulator', 'Pump', 'Manifold', 'Interlock', 'Either line', 'Bypass', 'Gauge'],
  network: ['Modem', 'Link', 'Failsafe', 'Port', 'Shaper', 'Repeater', 'Hub', 'Join', 'Failover', 'Standby', 'Monitor'],
  process: ['Intake', 'Handoff', 'Checkpoint', 'Hold', 'Leveler', 'Expediter', 'Dispatch', 'Sign-off', 'Either route', 'Backup step', 'Tally'],
  aircraft: ['Battery', 'Wire', 'Breaker', 'Switch', 'Regulator', 'Relay', 'Bus', 'Interlock', 'Bus tie', 'Standby', 'Instrument'],
  phone: ['Charger', 'Trace', 'Fuse', 'Button', 'Power chip', 'Driver chip', 'Power rail', 'Needs both', 'Either feed', 'Backup', 'Indicator'],
  kitchen: ['Pantry', 'Step', 'Safety check', 'Burner', 'Thermostat', 'Extra heat', 'Prep station', 'Combine', 'Either pan', 'Resting step', 'Thermometer'],
  hvac: ['Supply', 'Line', 'Safety limit', 'Switch', 'Valve', 'Contactor', 'Plenum', 'Interlock', 'Either stage', 'Backup heat', 'Display'],
  clinic: ['Intake', 'Pathway', 'Safeguard', 'Trigger', 'Regulator', 'Booster', 'Branch', 'Needs both', 'Either route', 'Backup', 'Vital sign'],
  garden: ['Source', 'Line', 'Backflow', 'Valve', 'Regulator', 'Booster', 'Manifold', 'Needs both', 'Either source', 'Backup', 'Gauge'],
  bike: ['Drive', 'Cable', 'Shear pin', 'Lever', 'Tensioner', 'Booster', 'Splitter', 'Needs both', 'Either side', 'Return spring', 'Indicator']
};
var SB_ROLES = ['supply', 'wire', 'fuse', 'switch', 'regulator', 'relay', 'junction', 'and', 'or', 'not', 'meter'];
// shop id: [skin, the four devices, names that differ from the skin's (by role)]
var SB_SHOPS = {
  auto: ['car', ['Headlamp', 'Wiper', 'Blower', 'Horn']],
  plumbing: ['plumbing', ['Tap', 'Shower', 'Toilet', 'Hose']],
  electrical: ['electric', ['Lamp', 'Outlet', 'Fan', 'Heater']],
  cooking: ['kitchen', ['Soup', 'Roast', 'Rice', 'Sauce']],
  hvac: ['hvac', ['Vent', 'Coil', 'Blower', 'Radiator']],
  appliance: ['electric', ['Drum motor', 'Heater', 'Pump', 'Door lock']],
  baking: ['kitchen', ['Loaf', 'Cake', 'Pastry', 'Cookies'], { 'switch': 'Oven' }],
  computers: ['network', ['Laptop', 'Printer', 'Camera', 'TV']],
  clinical: ['clinic', ['Pulse', 'Reflex', 'Breathing', 'Balance']],
  money: ['process', ['Invoice', 'Payslip', 'Report', 'Order']],
  grammar: ['process', ['Chapter', 'Article', 'Caption', 'Headline'], { supply: 'Draft', wire: 'Pass', fuse: 'Check', 'switch': 'Hold', regulator: 'Style sheet', relay: 'Rewrite', junction: 'Desk', and: 'Sign-off', or: 'Either editor', not: 'Backup read', meter: 'Proof' }],
  garden: ['garden', ['Tomatoes', 'Lawn', 'Roses', 'Hedge']],
  engines: ['car', ['Starter', 'Coil', 'Fuel pump', 'Lamp']],
  bikes: ['bike', ['Rear wheel', 'Front brake', 'Rear brake', 'Gears']],
  motorcycles: ['car', ['Headlamp', 'Horn', 'Starter', 'Tail lamp']],
  electronics: ['phone', ['Screen', 'Speaker', 'Radio', 'Camera']],
  logic: ['electric', ['Lamp', 'Fan', 'Heater', 'Motor'], { relay: 'Driver', and: 'AND gate', or: 'OR gate', not: 'Inverter' }],
  aviation: ['aircraft', ['Nav light', 'Fuel pump', 'Strobe', 'Fan']],
  field: ['electric', ['Lamp', 'Fan', 'Heater', 'Motor']]
};
function sbShopOk(id) { return typeof id === 'string' && Object.prototype.hasOwnProperty.call(SB_SHOPS, id); }
function sbShopIds() { return Object.keys(SB_SHOPS); }
function sbDress(id) {
  var S = SB_SHOPS[sbShopOk(id) ? id : 'field'], base = SB_SKINS[S[0]], w = {};
  SB_ROLES.forEach(function (r, k) { w[r] = S[2] && Object.prototype.hasOwnProperty.call(S[2], r) ? S[2][r] : base[k]; });
  return { shop: sbShopOk(id) ? id : 'field', skin: S[0], w: w, loads: S[1] };
}
// What each role does, in a line, in a dress's own names (the Sprint start screen's "What the parts do").
function sbPartLines(D) {
  var w = D.w;
  return [[w.wire + ', ' + w.fuse, 'Passes on what it gets.'], [w['switch'], 'Passes when it is on. Off, it gives nothing, and that is right.'],
    [w.regulator, 'Whatever it gets, it gives a normal reading. Nothing in, nothing out.'], [w.junction, 'Feeds every branch the same.'],
    [w.relay, 'Passes its feed only while its dashed control line has something.'], [w.and, 'Gives only when both feeds give.'],
    [w.or, 'Gives when either feed gives.'], [w.not, 'Gives only when its feed is nothing.']];
}
function sbRng(seed) {
  var a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function sbInt(R, n) { return Math.floor(R() * n); }
function sbPick(R, a) { return a[sbInt(R, a.length)]; }
/* A board's parts, laid out left to right. opt: { chain: n } gives one line of n fuses and switches (Half-split);
   { dress } is the shop's dress. The wiring and the fault come from R alone, never from the dress, so one seed is one
   puzzle in every shop. Where a board forks, the part it forks from is a junction; from step 3 a branch may hold a
   relay whose control line comes from another branch, so one fault can show in two places. */
function sbRig(R, step, opt) {
  var P = [], cnt = {}, sw = 0, o = opt || {}, D = o.dress || sbDress('field');
  function add(role, x, y, ins, on) {
    var t = role === 'relay' ? 'buffer' : role === 'junction' ? 'wire' : role, n;
    if (role === 'switch') n = D.w['switch'] + ' ' + String.fromCharCode(65 + sw++);
    else if (role === 'load') { cnt.load = (cnt.load || 0) + 1; n = D.loads[sbInt(R, 4)] + ' ' + cnt.load; }
    else { cnt[role] = (cnt[role] || 0) + 1; n = D.w[role] + ' ' + cnt[role]; }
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
  var g3 = R();                                                    // drawn on every board, so the wiring never depends on what it is used for
  var rows = brN === 1 ? [0] : brN === 2 ? [0, 2] : [0, 2, 4], ty = brN === 1 ? 0 : brN === 2 ? 1 : 2;
  var gate = !chain && (step >= 4 || (step === 3 && brN === 3 && g3 < 0.6)), offJ = !chain && step >= 2 ? sbInt(R, brN) : -1;
  if (gate) trunkN = 1;                                             // supply, junction, two parts, the merge, the device: six columns
  var last = add('supply', 0, ty, []), x, j, k;
  for (x = 1; x <= trunkN; x++) {
    var tt = chain ? sbPick(R, ['fuse', 'switch']) : sbPick(R, step === 1 ? SB_PASS.concat(['switch']) : SB_PASS);
    last = add(brN > 1 && x === trunkN ? 'junction' : tt, x, ty, [last], 1);
  }
  var ends = [], endX = [], firsts = [], seconds = [];
  for (j = 0; j < brN; j++) {
    var len = chain ? (fork && j === 0 ? 1 : chain) : step === 1 ? 1 : step >= 5 ? 2 : 1 + sbInt(R, 2), prev = last;
    for (k = 0; k < len; k++) {
      var t = chain ? sbPick(R, ['fuse', 'switch']) : sbPick(R, SB_PASS.concat(['switch'])), on = 1;
      if (j === offJ && k === 0) { if (step === 2 || R() < 0.5) { t = 'switch'; on = 0; } else t = 'not'; }
      prev = add(t, trunkN + 1 + k, rows[j], [prev], on);
      if (k === 0) firsts[j] = prev;
      if (k === 1) seconds[j] = prev;
    }
    ends.push(prev); endX.push(trunkN + len);
  }
  // The relay: the second part of one branch becomes a relay, held in by the first part of another branch.
  if (!chain && step >= 3 && R() < 0.6) {
    var two = [];
    for (j = 0; j < brN; j++) if (seconds[j] !== undefined) two.push(j);
    if (two.length) {
      var jt = sbPick(R, two), others = [];
      for (j = 0; j < brN; j++) if (j !== jt) others.push(j);
      var js = sbPick(R, others), rp = P[seconds[jt]];
      cnt.relay = (cnt.relay || 0) + 1;
      rp.t = 'buffer'; rp.n = D.w.relay + ' ' + cnt.relay; delete rp.on;
      rp.i = [rp.i[0], firsts[js]]; rp.u = [KS.SUPPORT_KINDS.indexOf('enable')];
    }
  }
  var lx = Math.max.apply(null, endX) + 1;
  if (gate) {
    // Two feeds into one device. When one of them is off by design, it is mostly an either-feed: the device should
    // still work from the other side, so the reading that is nothing on its way is not the fault. The other side
    // is then where the fault most often is (rig.sbHot, read by sbBreak).
    var gk = sbPick(R, ['and', 'or']), gr = R(), hot = [];
    if ((offJ === 0 || offJ === 1) && gr < 0.9) { gk = 'or'; var oj = 1 - offJ; P.forEach(function (p, k2) { if (p.y === rows[oj] && p.x > trunkN) hot.push(k2); }); }
    var g = add(gk, lx, 1, [ends[0], ends[1]]);
    lx++;
    add('load', lx, 1, [g]);
    add('load', lx, rows[2], [ends[2]]);
  } else for (j = 0; j < brN; j++) add(chain ? 'meter' : 'load', lx, rows[j], [ends[j]]);   // a gauge can only fail one way, so a line weighs evenly
  // A part that is the only one of its name needs no number, whatever number it was given (devices share one count
  // across their names, and the relay takes its name after the numbers are given out); parts that share a name are
  // numbered 1, 2, 3 in the order they were laid. Names only: no draw from R, so the wiring is as it was.
  var seen = {}, nth = {};
  P.forEach(function (p) { var m = /^(.*) (\d+)$/.exec(p.n); if (m) seen[m[1]] = (seen[m[1]] || 0) + 1; });
  P.forEach(function (p) {
    var m = /^(.*) (\d+)$/.exec(p.n);
    if (!m) return;
    if (seen[m[1]] === 1) p.n = m[1];
    else { nth[m[1]] = (nth[m[1]] || 0) + 1; p.n = m[1] + ' ' + nth[m[1]]; }
  });
  var rig = { v: 2, title: 'Sprint board', story: '', author: 'Kaput', cols: lx + 1, rows: rows[rows.length - 1] + 1, parts: P, sbTrunk: trunkN, sbHot: typeof hot === 'undefined' ? [] : hot };
  if (D.skin !== 'electric') rig.skin = D.skin;
  return rig;
}// Break one part so that the board is fair. Returns the engine's verdict (v.ok) or null.
function sbBreak(R, rig, step, only) {
  var P = rig.parts, pool = [], i;
  // Past the first step a fault in the trunk is the easy kind (everything after it is wrong): the branches get three
  // chances to the trunk's one, so most faults sit beside readings that are nothing and fine.
  for (i = 0; i < P.length; i++) if (!only || only(i)) { pool.push(i); if (!only && step >= 2 && P[i].x > (rig.sbTrunk | 0)) pool.push(i, i); }
  if (!only) (rig.sbHot || []).forEach(function (k) { pool.push(k, k, k, k, k, k); });
  // A switch that is off, or a backup, may be stuck giving a signal: its own reading then looks like any good one.
  if (!only && step >= 3) P.forEach(function (p, k) { if ((p.t === 'switch' && !p.on) || p.t === 'not') pool.push(k, k, k); });
  for (var t = 0; t < 6 && pool.length; t++) {
    var p = sbPick(R, pool), mode = 'dead', r = R();
    if (!only && step >= 3 && ((P[p].t === 'switch' && !P[p].on) || P[p].t === 'not')) { if (r < 0.7) mode = 'stuck'; }
    else if (!only && step >= 4 && r < 0.25 && ['supply', 'wire', 'regulator', 'buffer'].indexOf(P[p].t) >= 0) mode = 'weak';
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
function sbBase(R, step, dress) {
  var rig = sbRig(R, step, { dress: dress }), v = sbBreak(R, rig, step);
  if (!v) return null;
  var cul = KS.culprit(v.C), all = sbProbes(rig), full = sbLeft(v.C, all);
  if (!cul || full.n !== 1) return null;
  return { rig: rig, C: v.C, cul: cul.p, all: all, shop: dress ? dress.shop : 'field', weak: rig.fault[1] === KS.MODES.indexOf('weak') };
}
// Take readings away while `keep(n)` still holds for the number of parts that fit; returns the readings left.
// A part that runs weak keeps its own reading: the engine lets only some kinds run weak, but the rules do not say
// which, so with its reading gone a player could fairly blame the next part along (an either-feed, a lamp) for
// running weak too, and two or three parts would fit (33 boards in 1,200 at steps 4 and 5 did, 2026-12-08). The
// random draws stay as they were, so every other board is unchanged.
function sbWithhold(R, B, want, first, keep) {
  var shown = B.all.slice(), order = sbShuffle(R, B.all.slice()), taken = 0;
  if (first >= 0 && order.indexOf(first) >= 0) { order.splice(order.indexOf(first), 1); order.unshift(first); }
  // So do the parts that feed it: with a feeder's reading gone, the feeder could be the one running weak.
  if (B.weak) [B.cul].concat(B.rig.parts[B.cul].i || []).forEach(function (p) { if (order.indexOf(p) >= 0) order.splice(order.indexOf(p), 1); });
  for (var k = 0; k < order.length && taken < want; k++) {
    var trial = shown.filter(function (p) { return p !== order[k]; });
    if (keep(sbLeft(B.C, trial).n)) { shown = trial; taken++; }
  }
  return { shown: shown, taken: taken };
}
// The parts still fitting, counting only the faults Sprint's rules tell the player about: stuck only on a switch that
// is off or a backup, weak only from step 4. The engine also keeps a regulator, relay or interlock stuck on: left in,
// a "Not yet" board could be one a player who follows the rules sees proven (61 boards in 1,006, 2026-12-08).
function sbRuleLeft(B, G, step) {
  var P = B.rig.parts, C = G.C, seen = {}, n = 0, stuck = KS.MODES.indexOf('stuck'), weak = KS.MODES.indexOf('weak');
  G.H.forEach(function (h) {
    var x = C.hyps[h], p = P[x.p];
    if (!p || seen[x.p]) return;
    if (x.m === stuck && !((p.t === 'switch' && !p.on) || p.t === 'not')) return;
    if (x.m === weak && step < 4) return;
    seen[x.p] = 1; n++;
  });
  return n;
}
function sbWant(step, n) { return step <= 2 ? 0 : step === 3 ? 1 : step === 4 ? Math.ceil(n / 3) : Math.ceil(n / 2); }
function sbTriage(seed, i, step, shop) {
  var dress = sbDress(shop);
  for (var t = 0; t < SB_TRIES; t++) {
    try {
      var R = sbRng(hashStr('kaput-sb-tri-' + seed + '-' + i + '-' + step + '-' + t)), B = sbBase(R, step, dress);
      if (!B) continue;
      // From step 3 the faulty part's own reading is the first to go, three boards in four.
      var w = sbWithhold(R, B, sbWant(step, B.all.length), step >= 3 && R() < 0.75 ? B.cul : -1, function (n) { return n === 1; });
      var L = sbLeft(B.C, w.shown);
      if (L.n !== 1) continue;
      return { rig: B.rig, G: L.G, cul: B.cul, shown: w.shown, shop: B.shop };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
function sbCall(seed, i, step, shop) {
  var dress = sbDress(shop);
  for (var t = 0; t < SB_TRIES * 2; t++) {
    try {
      var R = sbRng(hashStr('kaput-sb-call-' + seed + '-' + i + '-' + step + '-' + t)), B = sbBase(R, step, dress);
      if (!B) continue;
      // A board is used only if it can be shown both ways with the same number of readings taken away, and a coin
      // then picks the way: so neither the count of readings nor the size of the board says which it is.
      var proven = R() < 0.5, want = Math.max(2, sbWant(step, B.all.length));
      var wy = sbWithhold(R, B, want, -1, function (n) { return n === 1; });
      // Not yet: a gap is opened at the fault first (its own reading goes, then others), and never more than three parts fit.
      var wn = sbWithhold(R, B, want, B.cul, function (n) { return n >= 1 && n <= 3; });
      var Ly = sbLeft(B.C, wy.shown), Ln = sbLeft(B.C, wn.shown);
      if (wy.taken !== want || wn.taken !== want || Ly.n !== 1 || Ln.n < 2 || Ln.n > 3) continue;
      var rn = sbRuleLeft(B, Ln.G, step);
      if (rn < 2 || rn !== Ln.n) continue;                    // the same count by the rules as by the engine
      var w = proven ? wy : wn, L = proven ? Ly : Ln;      return { rig: B.rig, G: L.G, cul: B.cul, proven: proven, left: L.n, shown: w.shown, shop: B.shop };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
/* Half-split: one line of fuses and switches (each can only fail one way here, so every part weighs the same and
   the middle is the best place to look). Step 1 five parts, step 2 six; step 3 has one reading already taken;
   steps 4 and 5 hang the line off a trunk with a second branch that works, which clears the trunk; step 5 has a
   reading taken as well. The engine grades every first reading, as it does on a job. */
function sbHalf(seed, i, step, shop) {
  var dress = sbDress(shop);
  for (var t = 0; t < SB_TRIES; t++) {
    try {
      var R = sbRng(hashStr('kaput-sb-half-' + seed + '-' + i + '-' + step + '-' + t));
      var n = [0, 5, 6, 6, 5, 5][step] || 5, fork = step >= 4, rig = sbRig(R, step, { chain: n, fork: fork, dress: dress }), P = rig.parts;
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
      return { rig: rig, G: G0, qs: qs, cul: sharp[0], fault: cul.p, shop: dress.shop };
    } catch (e) { /* try the next seed */ }
  }
  return null;
}
/* What the customer would say: every device that is not as it should be, in the shop's words ("Tap 1 is dry, and
   should be full."). It names what is seen at the far end, never a reading or a part in between, so it tells which
   devices are fine as they are (a lamp that is off behind a switch that is off is not in it). */
function sbSay(b) {
  var P = b.rig.parts, now = sigReadMap(b.G).free, ok = sigFixedMap(b.G).free, groups = {}, order = [];
  P.forEach(function (p, i) {
    if ((p.t !== 'load' && p.t !== 'meter') || now[i] === undefined || ok[i] === undefined || now[i] === ok[i]) return;
    var k = sigDevWord(b.rig.skin, p, now[i]) + '|' + sigDevWord(b.rig.skin, p, ok[i]);
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(p.n);
  });
  return order.map(function (k) {
    var w = k.split('|'), n = groups[k], names = n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0];
    // A lone device whose name is a plural (it carries no number when it is the only one) takes "are" too.
    return esc(names) + (n.length > 1 || /^(Tomatoes|Roses|Cookies|Gears)$/.test(n[0]) ? ' are ' : ' is ') + esc(w[0]) + ', and should be ' + esc(w[1]) + '.';
  }).join(' ');
}/* Why, in a line, for a miss. It names the faulty part and says how the readings give it away; if the part tapped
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
