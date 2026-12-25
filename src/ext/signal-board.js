/* signal-board: drawing for Service jobs (the signal engine, src/signal.js). Glyphs per part type, the waveform
   trace, instrument chips, and the board itself. Pure string building; signal.js owns state and actions.
   Geometry: a cell is SG_W x SG_H user units. The top strip of a cell holds instrument chips, the tile sits below
   it and the label under the tile. Readings are drawn at the point where they were taken. */
var KS = window.KaputSignal;
var SG_W = 96, SG_H = 124, SG_TY = 54, SG_HALF = 25;
var SIG_GLOW = ['dark', 'dim', 'bright', 'very bright'];
function sgx(p) { return SG_UP ? p.y * SG_UP.w + SG_UP.tx : p.x * SG_W + SG_W / 2; }
function sgy(p) { return SG_UP ? p.x * SG_UP.h + SG_UP.ty : p.y * SG_H + SG_TY; }
// The box on the board that covers the cells from column x0 to x1 and row y0 to y1 of the rig, whichever way it stands.
function sgRect(x0, y0, x1, y1) {
  return SG_UP ? { x: y0 * SG_UP.w, y: x0 * SG_UP.h, w: (y1 - y0 + 1) * SG_UP.w, h: (x1 - x0 + 1) * SG_UP.h }
    : { x: x0 * SG_W, y: y0 * SG_H, w: (x1 - x0 + 1) * SG_W, h: (y1 - y0 + 1) * SG_H };
}
function sgn(v) { return Math.round(v * 10) / 10; }
function sigIsOut(t) { return t === 'load' || t === 'meter'; }

/* The trace a scope shows for a signal code, as an SVG path in a w x h box. The height follows the level; the
   shape: flat for steady, crisp square for clock, rounded corners for rounded, jagged for noisy, missing pulses
   for gappy, a wider and slower square for slow. */
function sigWave(code, w, h) {
  var L = code >> 3, s = code & 7, base = h - 1.5, top = base - (h - 3) * L / 3, d, x, k, i;
  if (!L) return 'M0 ' + sgn(base) + ' H' + w;
  if (s === 0) return 'M0 ' + sgn(top) + ' H' + w;
  if (s === 3) {
    var jit = [1.8, -1.6, 0.9, -2, 1.4, -0.7, 2, -1.2], amp = Math.min(1, (base - top) / 4 + 0.5);
    d = 'M0 ' + sgn(top);
    for (x = 2, i = 0; x <= w; x += 2, i++) d += ' L' + x + ' ' + sgn(Math.max(1, Math.min(base, top + jit[i % jit.length] * amp)));
    return d;
  }
  var n = s === 5 ? 2 : s === 4 ? 5 : 4, P = w / n, half = P / 2, r = half * 0.55;
  d = 'M0 ' + sgn(base);
  for (k = 0; k < n; k++) {
    x = k * P;
    if (s === 4 && (k === 1 || k === 3)) { d += ' H' + sgn(x + P); continue; }      // a pulse that went missing
    if (s === 2) d += ' Q' + sgn(x) + ' ' + sgn(top) + ' ' + sgn(x + r) + ' ' + sgn(top) + ' H' + sgn(x + half) + ' Q' + sgn(x + half) + ' ' + sgn(base) + ' ' + sgn(Math.min(x + half + r, x + P)) + ' ' + sgn(base) + ' H' + sgn(x + P);
    else d += ' V' + sgn(top) + ' H' + sgn(x + half) + ' V' + sgn(base) + ' H' + sgn(x + P);
  }
  return d;
}
/* The words of a job's kind of system (KS.SKIN_WORDS): levels, shapes, fault modes, tools and part types. Every
   reading, chip, tray, log line, manual and result reads them from here, so a water job never talks about volts. */
function sigW(skin) { return KS.skinWords(skin); }
function sigCap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
// The words for a reading of each kind, used in chips' text alternatives, the tray and the log.
// A reading in words. With a part, a part that reads in its own terms says so (src/ext/signal-tools.js: a fuel line
// reads fuel pressure, not voltage); the pattern words stay the skin's.
function sigWords(kind, v, skin, part) {
  var L = part ? sigLevelWords(skin, part) : null;
  if (kind === 'meter') return L ? L[v] : KS.sayLevel(skin, v);
  // What an output shows for free, in its own terms where it has them: a drum is 'not running', never 'no voltage'.
  var F = kind === 'free' ? sigLook(skin, part) : null;
  if (F && F.dish) return v === 5 ? F.mixed : F.levels[v >> 1] + (v & 1 ? ', ' + F.odd : '');
  // A good level that is not steady is joined with "but": "just right but uneven".
  if (F) return F.levels[v >> 1] + (v === 0 ? '' : v === 5 ? ' but ' + F.odd : ', ' + (v & 1 ? F.odd : sigW(skin).steady));
  if (kind === 'free') return v === 5 ? (L || sigW(skin).levels)[2] + ' but ' + sigW(skin).flicker : !L ? KS.sayCoarse(skin, v) : v === 0 ? L[0] : L[v >> 1] + ', ' + (v & 1 ? sigW(skin).flicker : sigW(skin).steady);
  if (!L) return KS.sayCode(skin, v);
  var base = KS.sayCode(skin, v), lv = KS.sayLevel(skin, v >> 3);
  return base.indexOf(lv) === 0 ? L[v >> 3] + base.slice(lv.length) : base;
}
// The instrument's name, for this part when one is given (src/ext/signal-tools.js: you do not taste a burner).
function sigTool(skin, k, part) { return sigToolFor(skin, k, part); }
// A part type's name, for this part when one is given (src/ext/signal-tools.js: a fuel tank is not a battery).
function sigTypeName(skin, t, part) { return sigTypeWords(skin, t, part)[0]; }
// A fault's name, for this part when one is given (src/ext/signal-tools.js: a fuel line is never an open circuit).
function sigModeName(skin, m, part) { return sigModeWords(skin, m, part)[0]; }
/* An instrument chip, 60 x 22, drawn at the origin. kind: 'meter' (v is a level: bars and a short word), 'scope'
   (v is a code: a trace). cls marks where it came from. */
function sigChipInner(kind, v, skin) {
  var g = '<rect class="sig-chip-bg" width="60" height="22" rx="4"/>';
  if (kind === 'meter') {
    for (var b = 0; b < 3; b++) g += '<rect class="sig-bar' + (v > b ? ' on' : '') + '" x="' + (4 + b * 5) + '" y="' + (16 - 4 * (b + 1)) + '" width="3.6" height="' + (4 * (b + 1) + 2) + '"/>';
    return g + '<text class="sig-chip-word" x="21" y="14.5">' + esc(sigW(skin).chip[v] || sigW(skin).chip[0]) + '</text>';
  }
  return g + '<path class="sig-trace" transform="translate(4 3)" d="' + sigWave(v, 52, 16) + '"/>';
}
function sigChipG(kind, v, x, y, label, cls, skin) {
  return '<g class="sig-chip ' + cls + ' sig-chip-' + kind + '" transform="translate(' + x + ' ' + y + ')" style="--fx-x:' + (x + sgPivot()[0]) + 'px;--fx-y:' + (y + sgPivot()[1]) + 'px" role="img" aria-label="' + esc(label) + '">' + sigChipInner(kind, v, skin) + '</g>';
}
// The same chip as a standalone picture for HTML (the manual's test point table, the tray, the legend).
function sigChipSVG(kind, v, label, cls, skin) {
  return '<svg class="sig-chipsvg ' + (cls || '') + '" viewBox="0 0 60 22" role="img" aria-label="' + esc(label) + '">' + sigChipInner(kind, v, skin) + '</svg>';
}

/* ---------- glyphs ---------- */
// Where input wire j of a part meets its tile, as an offset from the tile's middle: two inputs sit 11 above and below
// (as the AND and OR symbols draw them), three or four spread over the same height. One input meets the middle.
function sigInY(p, j) {
  var n = KS.mainIns(p);
  if (n < 2 || !(KS.INSMAX[p.t] >= 2)) return 0;
  return Math.round((j - (n - 1) / 2) * (22 / (n - 1)) * 10) / 10;
}
/* A support wire (SUPPORTS in src/signal.js): input j of part p when it is one of the part's supports, else ''. Power
   comes in from below, an enable and a clock from above, each dashed its own way, so the signal path reads on its
   own. (x1, y1) is where the feed leaves its part, (cx, cy) the middle of p's tile. */
var SIG_LAYERS = ['', 'signal', 'support'], SIG_LAYER_WORDS = { '': 'all', signal: 'signal', support: 'supports' };
function sigSupWire(p, j, x1, y1, cx, cy, full) {
  var nm = KS.mainIns(p), k = j - nm;
  if (k < 0 || !p.u) return '';
  var kind = KS.SUPPORT_KINDS[p.u[k]] || 'power', below = kind === 'power';
  var x2 = cx + (full ? (k - (p.u.length - 1) / 2) * 12 : 0), y2 = cy + (full ? (below ? 25 : -25) : 0), d = Math.max(14, (x2 - x1) * 0.5), pull = full ? (below ? 34 : -34) : 0;
  return '<path class="wire sup sup-' + kind + '" d="M' + x1 + ' ' + y1 + ' C' + (x1 + d) + ' ' + y1 + ' ' + x2 + ' ' + (y2 + pull) + ' ' + x2 + ' ' + y2 + '"/>';
}
function sigHasSupports(rig) { return !!(rig && rig.parts && rig.parts.some(function (p) { return KS.nSup(p) > 0; })); }
// A gate of the wider family, drawn as its short name (see LOGIC in src/signal.js).
function sigGateWord(w) { return '<text class="gt gate' + (w.length > 3 ? ' gate-s' : '') + '" y="' + (w.length > 3 ? 5 : 6.5) + '">' + w + '</text>'; }
function sigFlick() { return '<path class="sig-flick" d="M12 -24 l3 4 l-3 3 l3 4"/>'; }
function sigGlyph(t, on, k) {
  switch (t) {
    case 'supply': return '<path class="gl" d="M-16 0 H-4 M4 0 H16"/><path class="gl" d="M-4 -11 V11"/><path class="gl" d="M4 -6 V6"/><path class="gl thin" d="M-13 -11 H-7 M-10 -14 V-8"/>';
    case 'clock': return '<path class="gl" d="M-15 6 H-10 V-6 H-3 V6 H4 V-6 H11 V6 H15"/>';
    case 'wire': return '<path class="gl" d="M-17 0 H17"/><circle class="gl-dot" cx="-17" cy="0" r="2.4"/><circle class="gl-dot" cx="17" cy="0" r="2.4"/>';
    case 'switch': return '<circle class="gl-dot" cx="-11" cy="1" r="2.8"/><circle class="gl-dot" cx="11" cy="1" r="2.8"/>' +
      '<path class="gl" d="M-11 1 L' + (on ? '11 1' : '7 -13') + '"/><text class="gt sw' + (on ? ' on' : '') + '" y="18">' + (on ? 'on' : 'off') + '</text>';
    case 'fuse': return '<path class="gl" d="M-18 0 H18"/><rect class="gl" x="-10" y="-5.5" width="20" height="11" rx="2"/>';
    case 'regulator': return '<rect class="gl thin" x="-16" y="-11" width="32" height="22" rx="2"/><text class="gt sig-gt" y="4.5">REG</text>';
    case 'buffer': return '<path class="gl" d="M-11 -12 L13 0 L-11 12 Z"/>';
    case 'filter': return '<path class="gl" d="M-17 0 H-3 M3 0 H17"/><path class="gl" d="M-3 -11 V11 M3 -11 V11"/>';
    case 'divider': return '<path class="gl thin" d="M-14 0 H14"/><circle class="gl-dot" cx="0" cy="-7" r="2.4"/><circle class="gl-dot" cx="0" cy="7" r="2.4"/>';
    case 'and': return '<path class="gl thin" d="M-25 -11 H-19 M-25 11 H-19"/><text class="gt gate" y="6.5">AND</text>';
    case 'or': return '<path class="gl thin" d="M-25 -11 H-19 M-25 11 H-19"/><text class="gt gate" y="6.5">OR</text>';
    case 'not': return '<text class="gt gate" y="6.5">NOT</text>';
    case 'nand': return sigGateWord('NAND');
    case 'nor': return sigGateWord('NOR');
    case 'xor': return sigGateWord('XOR');
    case 'sel': return sigGateWord('SEL');
    case 'vote': return sigGateWord('2 of 3');
    case 'cmp': return sigGateWord('A &gt; B');
    case 'meter':
      // A panel gauge: the needle sits at the level it receives, a zigzag marks a flickering signal.
      return '<path class="gl thin" d="M-16 7 A17 17 0 0 1 16 7"/><path class="sig-needle" transform="rotate(' + (-60 + 40 * ((k | 0) >> 1)) + ' 0 9)" d="M0 9 V-7"/><circle class="gl-dot" cx="0" cy="9" r="2.6"/>' + ((k & 1) ? sigFlick() : '');
  }
  return '';
}

/* ---------- the board ---------- */
// How part i shows: 'full' (drawn as itself), 'port' (a test point on a closed module), 'hidden' (inside a closed
// module). Switches are front-panel controls and loads and gauges are front-panel readouts: they always show.
// With nesting, a part sits in a chain of modules (innermost first). It is shown as a port only when it is a port of
// every closed module around it (the engine's probe rule); otherwise it is hidden under the outermost closed one.
function sigChain(C, i) { var m = C.modOf[i]; return m < 0 ? [] : [m].concat(C.mods[m].anc); }
function sigOuterClosed(G, chain) { var out = -1; chain.forEach(function (m) { if (!((G.opn >> m) & 1)) out = m; }); return out; }
function sigVis(g, i, reveal) {
  var G = g.G, C = G.C, P = g.rig.parts, chain = sigChain(C, i);
  if (reveal || sigOuterClosed(G, chain) < 0) return 'full';
  if (P[i].t === 'switch' || sigIsOut(P[i].t)) return 'full';
  return chain.every(function (m) { return ((G.opn >> m) & 1) || ((C.mods[m].ports >> i) & 1); }) ? 'port' : 'hidden';
}
// The first module to open on the way to part i (the outermost closed one around it), or -1.
function sigNextOpen(g, i) { return sigOuterClosed(g.G, sigChain(g.G.C, i)); }
// The cells a module covers: its own parts and everything nested in it.
function sigModCells(rig, k, C) {
  var P = rig.parts, x0 = 99, x1 = -1, y0 = 99, y1 = -1;
  var inside = C && C.mods[k] ? KS.bits(C.mods[k].mask) : rig.modules[k].parts;
  inside.forEach(function (i) { var p = P[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
  return { x0: x0, x1: x1, y0: y0, y1: y1, rect: (x1 - x0 + 1) * (y1 - y0 + 1) === inside.length, cells: inside.map(function (i) { return P[i]; }) };
}
function sigPartAria(g, i, R) {
  var p = g.rig.parts[i], C = g.G.C, sk = g.rig.skin, s = esc(p.n) + ', ' + sigTypeName(sk, p.t, p).toLowerCase();
  if (p.t === 'switch') s += ', switched ' + onoff((g.G.cfg >> C.swBit[i]) & 1).toLowerCase();
  if (R.free[i] !== undefined) s += ', shows ' + sigWords('free', R.free[i], sk, p);
  if (R.scope[i] !== undefined) s += ', ' + sigTool(sk, 'scope', p) + ' reads ' + sigWords('scope', R.scope[i], sk, p);
  else if (R.meter[i] !== undefined) s += ', ' + sigTool(sk, 'meter', p) + ' reads ' + sigWords('meter', R.meter[i], sk, p);
  (R.sense && R.sense['p' + i] || []).forEach(function (e) { s += ', ' + sigSenseName(sk, e.s).toLowerCase() + ': ' + sigSenseWord(sk, e.s, e.code); });
  if (p.s) s += ', sealed'; else if (p.b) s += ', buried';
  return s;
}
// What the player can see, keyed by part: free coarse readings, meter levels, scope codes. In a sense rig, sense is
// keyed 'p3' or 'm1': the sense readings shown there, [{ s, code, free }], free ones first.
// The system as it reads once it is fixed: every free reading at its healthy value in the current switch setting, and
// no probe chips (they were readings of the broken system; the bench log keeps them).
function sigFixedMap(G) {
  var C = G.C, out = { free: {}, meter: {}, scope: {}, sense: {} }, base = G.cfg * C.n;
  C.free.forEach(function (p) { out.free[p] = KS.coarse(C.healthy[base + p]); });
  return out;
}
function sigReadMap(G) {
  var r = KS.readings(G), out = { free: {}, meter: {}, scope: {}, sense: {} };
  r.free.forEach(function (x) { out.free[x.p] = x.coarse; });
  r.meter.forEach(function (x) { out.meter[x.p] = x.level; });
  r.scope.forEach(function (x) { out.scope[x.p] = x.code; });
  (r.sense || []).forEach(function (x) {
    // The quick look (smell and look) shows only what stands out: nothing unusual is simply not noticed.
    if ((x.s === 2 || x.s === 3) && !x.code) return;
    var k = x.m !== undefined ? 'm' + x.m : 'p' + x.p; (out.sense[k] = out.sense[k] || []).push({ s: x.s, code: x.code, free: !!x.free });
  });
  return out;
}

/* ---------- senses (see SENSES in src/signal.js) ---------- */
// The words of a sense: its action (Listen), its reading in the skin's words (a click as it pulls in), a short word
// for a chip (the skin's word when it is short, else the engine's: clicking), and the log's past tense.
function sigSenseName(skin, s) { return KS.senseName(skin, s) || sigCap(KS.SENSES[s] || ''); }
function sigSenseWord(skin, s, code) { return KS.senseWord(skin, s, code) || ((KS.SENSE_READS[KS.SENSES[s]] || [])[code] || ''); }
function sigSenseShort(skin, s, code) {
  var w = sigSenseWord(skin, s, code).replace(/^(a|an) /, '');
  return w.length <= 10 ? w : ((KS.SENSE_READS[KS.SENSES[s]] || [])[code] || w);
}
var SIG_SENSE_PAST = { Listen: 'Listened', 'Feel for heat': 'Felt for heat', Feel: 'Felt', 'Feel the pipe': 'Felt the pipe', Smell: 'Noticed a smell', Look: 'Noticed',
  'Watch the activity light': 'Watched the activity light', 'Check the load': 'Checked the load', 'Read the error log': 'Read the error log', 'Inspect the config': 'Inspected the config',
  'Overhear the floor': 'Overheard the floor', 'Gauge the pressure': 'Gauged the pressure', 'Sense the mood': 'Sensed the mood', 'Read the paperwork': 'Read the paperwork',
  'Listen with a stethoscope': 'Listened with a stethoscope', 'Feel the skin': 'Felt the skin', 'Notice any odor': 'Noticed an odor', 'Listen to the system': 'Listened',
  'Feel the soil': 'Felt the soil', 'Smell the soil': 'Smelled the soil', 'Look closely': 'Looked closely', 'Listen while it turns': 'Listened while it turned',
  'Read it aloud': 'Read it aloud', 'Feel the tone': 'Felt the tone', 'Scan the page': 'Scanned the page', 'Sense something off': 'Noticed' };
function sigSensePast(skin, s) { var n = sigSenseName(skin, s); return SIG_SENSE_PAST.hasOwnProperty(n) ? SIG_SENSE_PAST[n] : n; }
// A sense glyph, about 12 x 12 around the origin: a speaker, a heat wave, a nose, an eye.
function sigSenseGlyph(s) {
  switch (s) {
    case 0: return '<path class="sig-sg" d="M-5 -2 H-2.5 L1.5 -5.5 V5.5 L-2.5 2 H-5 Z"/><path class="sig-sg-l" d="M3.5 -3 Q5.5 0 3.5 3"/>';
    case 1: return '<path class="sig-sg-l" d="M-4 4 Q-6 1 -4 -1 Q-2 -3 -4 -5 M0 4 Q-2 1 0 -1 Q2 -3 0 -5 M4 4 Q2 1 4 -1 Q6 -3 4 -5"/>';
    case 2: return '<path class="sig-sg-l" d="M-1 -5.5 Q-1.5 -1 -4 2.5 Q-3.5 4.5 -1 4 Q0 5.5 1.5 4.2 Q3 4.6 3.2 3"/><path class="sig-sg-l thin" d="M2 -5 Q4 -3.5 2.5 -1.5"/>';
    case 3: return '<path class="sig-sg-l" d="M-6 0 Q0 -6 6 0 Q0 6 -6 0 Z"/><circle class="sig-sg" r="1.9"/>';
  }
  return '';
}
// A sense chip, 46 x 14 at (x, y): the glyph and the short word. It says what was found, never what is normal.
function sigSenseChipG(skin, e, x, y, where) {
  var wd = sigSenseShort(skin, e.s, e.code), label = sigSenseName(skin, e.s) + ' at ' + where + ': ' + sigSenseWord(skin, e.s, e.code) + (e.free ? ', free' : '');
  return '<g class="sig-chip sig-chip-sense' + (e.free ? ' free' : ' chip-read') + '" transform="translate(' + x + ' ' + y + ')" style="--fx-x:' + (x + 23) + 'px;--fx-y:' + (y + 14) + 'px" role="img" aria-label="' + esc(label) + '">' +
    '<rect class="sig-chip-bg" width="46" height="14" rx="7"/><g transform="translate(8 7)">' + sigSenseGlyph(e.s) + '</g>' +
    '<text class="sig-chip-word sig-sense-word" x="16" y="10"' + (wd.length > 6 ? ' textLength="27" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(wd) + '</text></g>';
}
// The sense chips of one point, two to a row, centred on cx, from y down.
function sigSenseChips(skin, list, cx, y, where) {
  var out = '';
  list.forEach(function (e, n) {
    var row = Math.floor(n / 2), inRow = Math.min(2, list.length - row * 2), col = n % 2;
    var x = inRow === 1 ? cx - 23 : cx - 47 + col * 48;
    out += sigSenseChipG(skin, e, x, y + row * 15, where);
  });
  return out;
}
/* Two options only Sprint turns on (src/ext/triage.js): o.dev writes over each load and gauge what it shows, in the
   skin's own word (off, weak, working), and o.arrows puts an arrowhead where each wire meets the part it feeds, so
   the direction of flow can be read without tracing. Neither is drawn anywhere else.
   o: sel ('p3' or 'm1'), reveal (draw every module open: the case is over), cleared (parts to dim), culprit (part
   index to mark), culpritCls. Every selectable thing carries data-act="sig-sel" and data-s. */
/* The text bench (docs/shops/grammar.md): a rig on the text skin is drawn as the sentence itself. Its word groups, in
   reading order (by column, then row), are the parts you can pick; readers (loads) and proofreaders (meters) sit
   under it with what they notice for free. The engine is the same, so par, fairness and every action carry over.
   Only a rig without modules is drawn this way; anything else falls back to the board. */
// The picked part, port or module says so to a screen reader: picking is a toggle (pressing it again unpicks it).
// Only where the press is a pick (sig-sel); a board with another act (a tap in Sprint) has no pressed state.
function sigPickAttr(o, s) { return o.actName ? '' : ' aria-pressed="' + (o.sel === s ? 'true' : 'false') + '"'; }
function sigIsText(rig) { return !!rig && rig.skin === 'text' && !(rig.modules || []).length; }
function sigTextBoard(g, o) {
  var rig = g.rig, P = rig.parts, G = g.G, R = o.fixed ? sigFixedMap(G) : sigReadMap(G), sk = rig.skin, words = [], outs = [];
  P.forEach(function (p, i) { if (sigIsOut(p.t)) outs.push(i); else if (p.t !== 'supply') words.push(i); });
  words.sort(function (a, b) { return P[a].x - P[b].x || P[a].y - P[b].y; });
  outs.sort(function (a, b) { return P[a].x - P[b].x || P[a].y - P[b].y; });
  function cls(i) { return (((o.cleared | 0) >> i) & 1 ? ' sig-cleared' : '') + (o.sel === 'p' + i ? ' sel' : '') + (o.culprit === i ? ' sig-culprit ' + (o.culpritCls || '') : ''); }
  function attrs(i) { return (o.act ? ' data-act="' + (o.actName || 'sig-sel') + '" data-s="p' + i + '" tabindex="0" role="button"' + sigPickAttr(o, 'p' + i) : '') + ' aria-label="' + sigPartAria(g, i, R) + '"'; }
  function chip(i) {
    if (R.scope[i] !== undefined) return '<span class="sig-wchip">' + sigChipSVG('scope', R.scope[i], sigCap(sigTool(sk, 'scope', P[i])) + ' on ' + P[i].n + ': ' + sigWords('scope', R.scope[i], sk, P[i]), 'chip-read', sk) + '</span>';
    if (R.meter[i] !== undefined) return '<span class="sig-wchip">' + sigChipSVG('meter', R.meter[i], sigCap(sigTool(sk, 'meter', P[i])) + ' on ' + P[i].n + ': ' + sigWords('meter', R.meter[i], sk, P[i]), 'chip-read', sk) + '</span>';
    return '';
  }
  var h = '<div class="sig-text-board' + (o.wake ? ' sig-wake' : '') + '" role="group" aria-label="' + esc(rig.title || 'Sentence') + '"><p class="sig-sentence">';
  words.forEach(function (i) { h += '<span class="sig-word t-' + P[i].t + cls(i) + '"' + attrs(i) + '><span class="sig-word-t">' + esc(P[i].n) + '</span>' + chip(i) + '</span> '; });
  h += '</p><div class="sig-readers">';
  outs.forEach(function (i) {
    var k = R.free[i], seen = k === undefined ? '' : sigWords('free', k, sk, P[i]);
    h += '<span class="sig-reader k' + ((k | 0) >> 1) + cls(i) + '"' + attrs(i) + '><b>' + esc(P[i].n) + '</b>' + (seen ? ' <span class="muted">' + esc(seen) + '</span>' : '') + chip(i) + '</span>';
  });
  return h + '</div></div>';
}
/* Wide boards on a phone. Half of all boards are seven or eight columns wide, and a phone draws those at under
   half size, with part names at 8px. A phone has height to spare, so on a phone such a board
   is drawn with narrower, taller cells (80 x 136 for seven columns, 72 x 136 for eight, instead of 96 x 124), which
   makes everything on it a fifth to a third larger. Names then wrap at eight or seven letters, on up to three lines. A board of five or six rows keeps its row height
   and two lines a name, so it still fits a short phone. Only the drawing changes: positions on the grid,
   wires and readings are the same. sgWith() sets the cell for one draw and puts it back. */
var SG_NARROW = 0;                               // 0, or the most lines a name may take on a narrow board
function sgPhone() { try { return !!(window.matchMedia && window.matchMedia('(max-width: 520px)').matches); } catch (e) { return false; } }
/* Upright boards. A phone is tall and a board is wide, so on a phone's bench a board stands up: what feeds comes from
   above, the rig's columns run down the screen and its rows run across. Two ways to stand, and each board takes the one
   that draws it largest: 'side' puts a part's name (and its reading) to the right of it, which suits long boards with
   few rows; 'under' keeps the name below, which suits boards with four rows or more. Over the 296 authored boards
   the middle one is drawn 45 percent larger than lying down on a 390 x 844 phone. Only the drawing changes: the rig, its
   wires and its readings are the same. SG_UP is null for a board lying down, else the cell: w and h (its size), tx and
   ty (the part's middle in it), gap (from the part's middle to where its wire starts). Set for one draw, then put back.
   Asked for with o.up: the height in px that the rest of the screen takes. A board with support wires stays lying down. */
var SG_UP = null;
// Where a chip grows from on a phone: the middle of its bottom edge, or its corner beside an upright part, so that it
// never grows over the part or the name above it.
function sgPivot() { return SG_UP && SG_UP.side ? [0, 0] : [30, 22]; }
function sgUpright(bw, bh, o, rig) {
  if (!o.up || !sgPhone() || bw < 3 || sigHasSupports(rig)) return null;
  var W = Number(window.innerWidth) - 22, H = Number(window.innerHeight) - Number(o.up);
  if (!(W > 0 && H > 120)) return null;
  var lie = Math.min(W / (bw * (bw >= 8 ? 72 : bw >= 7 ? 80 : SG_W)), H / (bh * SG_H)), best = null;
  [{ side: 1, w: 130, h: 84, tx: 30, ty: 28, gap: SG_HALF }, { side: 0, w: 88, h: 114, tx: 44, ty: 37, gap: SG_HALF + 37 }].forEach(function (u) {
    var s = Math.min(W / (u.w * bh), H / (u.h * bw), 1.3);
    if (!best || s > best.s) { best = u; best.s = s; }
  });
  if (best.s <= lie * 1.05) return null;
  // Room left over spreads the cells, so the board fills the bench instead of sitting in a corner of it.
  best.h = Math.max(best.h, Math.min(best.h * 1.45, Math.floor(H / (best.s * bw))));
  var w2 = Math.max(best.w, Math.min(best.w * 1.35, Math.floor(W / (best.s * bh))));
  best.tx += best.side ? Math.round((w2 - best.w) / 4) : (w2 - best.w) / 2; best.w = w2;
  return best;
}
// A name on an upright board: to the right of the part, or under it. Up to three lines of nine letters; with a reading
// beside the part (chip), the name moves up to make room.
function sgUpLabel(name, chip) {
  var words = String(name).split(' '), lines = [], cur = '', i, max = 9, n;
  for (i = 0; i < words.length; i++) {
    if (cur && (cur + ' ' + words[i]).length > max) { lines.push(cur); cur = words[i]; }
    else cur = cur ? cur + ' ' + words[i] : words[i];
  }
  if (cur) lines.push(cur);
  n = chip || !SG_UP.side ? 2 : 3;
  if (lines.length > n) lines = lines.slice(0, n - 1).concat(lines.slice(n - 1).join(' '));
  var side = SG_UP.side, x = side ? 31 : 0, y = side ? (chip ? (lines.length > 1 ? -17 : -5) : 6 - (lines.length - 1) * 8) : SG_HALF + 15, room = side ? 64 : SG_UP.w - 4, out = '<text class="lbl' + (side ? ' lbl-side' : '') + '" y="' + y + '">';
  for (i = 0; i < lines.length; i++) out += '<tspan x="' + x + '" dy="' + (i ? '1em' : 0) + '"' + (lines[i].length > (side ? 9 : 11) ? ' textLength="' + room + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(lines[i]) + '</tspan>';
  return out + '</text>';
}
function sgWith(bw, bh, draw) {
  if (!(bw >= 7 && sgPhone())) return draw();
  var w0 = SG_W, h0 = SG_H;
  SG_W = bw >= 8 ? 72 : 80; SG_H = bh <= 4 ? 136 : SG_H; SG_NARROW = bh <= 4 ? 3 : 2;
  try { return draw(); } finally { SG_W = w0; SG_H = h0; SG_NARROW = 0; }
}
function sgLabel(name) {
  if (!SG_NARROW) return labelSVG(name);
  var words = String(name).split(' '), lines = [], cur = '', i, max = SG_W < 80 ? 7 : 8;
  for (i = 0; i < words.length; i++) {
    if (cur && (cur + ' ' + words[i]).length > max) { lines.push(cur); cur = words[i]; }
    else cur = cur ? cur + ' ' + words[i] : words[i];
  }
  if (cur) lines.push(cur);
  if (lines.length > SG_NARROW) lines = lines.slice(0, SG_NARROW - 1).concat(lines.slice(SG_NARROW - 1).join(' '));
  var out = '<text class="lbl" y="' + (SG_HALF + 16) + '">';
  for (i = 0; i < lines.length; i++) out += '<tspan x="0" dy="' + (i ? '1em' : 0) + '"' + (lines[i].length > max ? ' textLength="' + (SG_W - 4) + '" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(lines[i]) + '</tspan>';
  return out + '</text>';
}
/* Routing the wires of a board at right angles.

   A wire leaves the right of the part that feeds it and enters the left of the part it feeds. Between two columns
   of parts there is a clear strip, a CHANNEL; between two rows there is a LANE under the names. A wire to the next
   column steps up or down in the channel between them. A wire that goes further runs along its own row or the row
   it is going to, if the cells on the way are empty; otherwise it drops into a lane, runs along it, and comes back
   out in the last channel.
   Every net (all the wires out of one part) has its own track in each channel and lane it uses, so wires of two
   different parts never run on top of one another; wires of the same part share their track and are meant to.
   Where a wire running across passes a wire of another part running up or down, it is drawn with a HOP over it,
   the usual sign that the two cross and do not join. Where one part's wire splits, a DOT marks the join.
   jobs: [{ net, ca, ra, cb, rb, x1, y1, x2, y2 }] (columns and rows of the two parts, and the two end points).
   occ: 'col,row' of every cell that holds a part. Returns { d: [a path for each job], dots: [{ x, y }] }. */
/* On an upright board the same routing runs with its two axes swapped: "across" is down the screen. Positions along the
   flow come from chanAt, positions across it from laneAt, and P writes a point the right way round. */
function sgRoute(jobs, occ, maxRow) {
  var up = SG_UP;
  function P(x, y) { return up ? y + ' ' + x : x + ' ' + y; }
  function chanAt(c) { return up ? [c * up.h + up.ty + up.gap + 3, (c + 1) * up.h + up.ty - SG_HALF - 5] : [c * SG_W + SG_W / 2 + SG_HALF + mL, (c + 1) * SG_W + SG_W / 2 - SG_HALF - mR]; }
  function laneAt(l, i) { return up ? (l + 1) * up.w - 3 - i * 4 : (l + 1) * SG_H - 5 - i * 5; }
  var tight = SG_W < 90, mL = tight ? 3 : 5, mR = tight ? 8 : 10, chan = {}, lane = {}, src = {};
  function free(r, c0, c1) { for (var c = c0; c <= c1; c++) if (occ[c + ',' + r]) return false; return true; }
  function use(map, k, net) { if (!map[k]) map[k] = []; if (map[k].indexOf(net) < 0) map[k].push(net); }
  function r1(v) { return Math.round(v * 10) / 10; }
  var srcAt = {}, exitY = {}, before = {};                   // the net leaving each cell, its height, and per channel [net that must be inside, net outside]
  jobs.forEach(function (w) { srcAt[w.ca + ',' + w.ra] = w.net; exitY[w.net] = w.y1; });
  jobs.forEach(function (w) {
    src[w.net] = [w.ra, w.ca];
    var flat = Math.abs(w.y1 - w.y2) < 0.5;
    if (w.cb <= w.ca) { w.kind = 'x'; return; }                                 // not left to right (a port beside its unit on a level board): drawn as a curve
    // Along the row it is going to, only if nothing leaves that row in the first channel; along its own row, only
    // if nothing is entered on that row in the last one. Otherwise two wires would share a line there.
    if (w.cb === w.ca + 1 || (free(w.rb, w.ca + 1, w.cb - 1) && (w.ra === w.rb || !occ[w.ca + ',' + w.rb]))) { w.kind = flat ? 's' : 'z'; w.c1 = w.ca; w.cz = w.ca; }
    else if (free(w.ra, w.ca + 1, w.cb - 1) && !occ[w.cb + ',' + w.ra]) { w.kind = 'z'; w.c1 = w.cb - 1; }
    else {
      w.kind = 'l'; w.c1 = w.ca; w.c2 = w.cb - 1;
      w.l = w.ra < w.rb ? w.rb - 1 : w.ra > w.rb ? w.rb : (w.rb < maxRow || w.rb === 0 ? w.rb : w.rb - 1);
      use(lane, w.l, w.net); use(chan, w.c2, w.net); w.cz = w.c2;
    }
    // A wire that leaves channel cz to the right along the line a part in that channel's own column leaves on must
    // have its track outside that part's track, or it would lie on the part's first stretch of wire.
    if (w.kind !== 's' && w.cz !== undefined && w.cb === w.cz + 1) {
      var local = srcAt[w.cz + ',' + w.rb];
      if (local !== undefined && local !== w.net && Math.abs(exitY[local] - w.y2) < 1) (before[w.cz] = before[w.cz] || []).push([local, w.net, w]);
    }
    if (w.kind === 'z' || w.kind === 'l') use(chan, w.c1, w.net);
  });
  function order(list) { return list.sort(function (p, q) { return (src[p][0] - src[q][0]) || (src[p][1] - src[q][1]) || (p - q); }); }
  Object.keys(lane).forEach(function (l) { order(lane[l]); });
  Object.keys(chan).forEach(function (c) {
    order(chan[c]);
    // Move each net that must be inside to just before the net it must be inside of; a few passes settle it.
    var rules = before[c] || [], list = chan[c];
    for (var pass = 0; pass < 6; pass++) rules.forEach(function (r) {
      var a = list.indexOf(r[0]), b = list.indexOf(r[1]);
      if (a >= 0 && b >= 0 && a > b) { list.splice(a, 1); list.splice(b, 0, r[0]); }
    });
    // Two wires that swap rows each want to be inside the other. The one still on the wrong side takes a dogleg:
    // down its own track to the lane beside the row it is going to, across to a second track outside all the
    // others, and in from there.
    rules.forEach(function (r) {
      var wd = r[2];
      if (list.indexOf(r[0]) < list.indexOf(r[1]) || wd.kind !== 'z' || wd.ra === wd.rb) return;
      wd.kind = 'd'; wd.l = wd.ra < wd.rb ? wd.rb - 1 : wd.rb;
      use(lane, wd.l, wd.net);
      if (list.indexOf('d' + wd.net) < 0) list.push('d' + wd.net);
    });
  });
  Object.keys(lane).forEach(function (l) { order(lane[l]); });                    // doglegs may have added to the lanes
  function X(c, net) { var e = chanAt(c), xl = e[0], xr = e[1], n = chan[c].length; return r1(xl + (chan[c].indexOf(net) + 1) * (xr - xl) / (n + 1)); }
  function Y(l, net) { return r1(laneAt(l, lane[l].indexOf(net))); }
  var segs = [];                                             // every straight piece: { net, a: [x, y], b: [x, y] }
  jobs.forEach(function (w) {
    var A = [w.x1, w.y1], B = [w.x2, w.y2], pts;
    if (w.kind === 'z') { var x = X(w.c1, w.net); pts = [A, [x, w.y1], [x, w.y2], B]; }
    else if (w.kind === 'l') { var xa = X(w.c1, w.net), xb = X(w.c2, w.net), y = Y(w.l, w.net); pts = [A, [xa, w.y1], [xa, y], [xb, y], [xb, w.y2], B]; }
    else if (w.kind === 'd') { var xi = X(w.c1, w.net), xo = X(w.c1, 'd' + w.net), yd = Y(w.l, w.net); pts = [A, [xi, w.y1], [xi, yd], [xo, yd], [xo, w.y2], B]; }
    else pts = [A, B];
    if (w.kind === 'x') { w.pts = []; return; }
    w.pts = pts.filter(function (p, k) { return !k || Math.abs(p[0] - pts[k - 1][0]) > 0.05 || Math.abs(p[1] - pts[k - 1][1]) > 0.05; });
    for (var k = 1; k < w.pts.length; k++) segs.push({ net: w.net, a: w.pts[k - 1], b: w.pts[k] });
  });
  var vert = segs.filter(function (g) { return Math.abs(g.a[0] - g.b[0]) < 0.05; });
  // Where a piece running across meets an up-and-down piece of another net, strictly inside both: a hop.
  function hops(net, y, xa, xb) {
    var out = [];
    vert.forEach(function (g) {
      var x = g.a[0], lo = Math.min(g.a[1], g.b[1]), hi = Math.max(g.a[1], g.b[1]);
      if (g.net !== net && x > xa + 3.4 && x < xb - 3.4 && y > lo + 0.5 && y < hi - 0.5 && !out.some(function (h) { return Math.abs(h - x) < 6.2; })) out.push(x);
    });
    return out.sort(function (p, q) { return p - q; });
  }
  var d = jobs.map(function (w) {
    if (w.kind === 'x') { var bz = Math.max(14, (w.x2 - w.x1) * 0.5); return 'M' + P(w.x1, w.y1) + ' C' + P(w.x1 + bz, w.y1) + ' ' + P(w.x2 - bz, w.y2) + ' ' + P(w.x2, w.y2); }   // not left to right: the old curve
    var p = w.pts, n = p.length - 1, cut = [0], k, out = 'M' + P(r1(p[0][0]), r1(p[0][1]));
    function len(u, v) { return Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]); }
    for (k = 1; k < n; k++) cut.push(Math.min(3, len(p[k], p[k - 1]) / 2, len(p[k + 1], p[k]) / 2));
    cut.push(0);
    for (k = 1; k <= n; k++) {
      var u = p[k - 1], v = p[k], L = len(u, v) || 1, dx = (v[0] - u[0]) / L, dy = (v[1] - u[1]) / L;
      var e = [v[0] - dx * cut[k], v[1] - dy * cut[k]];
      if (Math.abs(dy) < 0.01 && dx > 0) hops(w.net, u[1], u[0] + cut[k - 1], e[0]).forEach(function (hx) { out += ' L' + P(r1(hx - 3), r1(u[1])) + ' A3 3 0 0 ' + (up ? 0 : 1) + ' ' + P(r1(hx + 3), r1(u[1])); });
      out += ' L' + P(r1(e[0]), r1(e[1]));
      if (k < n) { var t = p[k + 1], L2 = len(v, t) || 1; out += ' Q' + P(r1(v[0]), r1(v[1])) + ' ' + P(r1(v[0] + (t[0] - v[0]) / L2 * cut[k]), r1(v[1] + (t[1] - v[1]) / L2 * cut[k])); }
    }
    return out;
  });
  // A dot where one net's pieces leave a point three ways or more.
  var dots = [], seen = {};
  segs.forEach(function (g) {
    [g.a, g.b].forEach(function (v) {
      var key = g.net + '|' + r1(v[0]) + '|' + r1(v[1]);
      if (seen[key]) return;
      seen[key] = 1;
      var dir = {};
      segs.forEach(function (h) {
        if (h.net !== g.net) return;
        var hz = Math.abs(h.a[1] - h.b[1]) < 0.05, lo, hi;
        if (hz) { if (Math.abs(h.a[1] - v[1]) > 0.05) return; lo = Math.min(h.a[0], h.b[0]); hi = Math.max(h.a[0], h.b[0]); if (v[0] < lo - 0.05 || v[0] > hi + 0.05) return; if (v[0] > lo + 0.05) dir.L = 1; if (v[0] < hi - 0.05) dir.R = 1; }
        else { if (Math.abs(h.a[0] - v[0]) > 0.05) return; lo = Math.min(h.a[1], h.b[1]); hi = Math.max(h.a[1], h.b[1]); if (v[1] < lo - 0.05 || v[1] > hi + 0.05) return; if (v[1] > lo + 0.05) dir.U = 1; if (v[1] < hi - 0.05) dir.D = 1; }
      });
      if (Object.keys(dir).length >= 3) dots.push(up ? { x: r1(v[1]), y: r1(v[0]) } : { x: r1(v[0]), y: r1(v[1]) });
    });
  });
  return { d: d, dots: dots };
}// What a load or a gauge shows, in the skin's word for it: a load glows (off, weak, working), a gauge reads a level.
function sigDevWord(skin, p, coarse) {
  var W = KS.skinWords(skin), F = sigLook(skin, p);
  if (F && F.dish) return (coarse | 0) === 5 ? F.mixedChip : F.chips[(coarse | 0) >> 1];
  var list = F && F.own ? F.levels : p.t === 'load' ? W.glow : W.chip;
  return String((list && list[(coarse | 0) >> 1]) || '');
}
function sigBoardSVG(g, o) {
  o = o || {};
  if (sigIsText(g.rig)) return sigTextBoard(g, o);
  var x0 = 99, x1 = -1, y0 = 99, y1 = -1;
  g.rig.parts.forEach(function (q) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
  var up = sgUpright(x1 - x0 + 1, y1 - y0 + 1, o, g.rig);
  if (up) { SG_UP = up; try { return sigBoardDraw(g, o); } finally { SG_UP = null; } }
  return sgWith(x1 - x0 + 1, y1 - y0 + 1, function () { return sigBoardDraw(g, o); });
}
function sigBoardDraw(g, o) {
  var rig = g.rig, P = rig.parts, G = g.G, C = G.C, M = rig.modules || [], s = [], i, k, R = o.R || (o.fixed ? sigFixedMap(G) : sigReadMap(G));
  var hid = 'sighatch' + (++uidSeq), vis = [];
  for (i = 0; i < P.length; i++) vis.push(sigVis(g, i, o.reveal));
  function closed(k2) { return !o.reveal && !((G.opn >> k2) & 1); }
  // A module is on view when every module around it is open (or the case is over).
  function shown(k2) { return o.reveal || C.mods[k2].anc.every(function (a) { return (G.opn >> a) & 1; }); }
  // The outermost closed module holding part q, or -1.
  function under(q) { return o.reveal ? -1 : sigOuterClosed(G, sigChain(C, q)); }
  var byDepth = M.map(function (m, k2) { return k2; }).sort(function (a2, b2) { return C.mods[a2].depth - C.mods[b2].depth || a2 - b2; });
  // The view covers only the columns and rows the parts use, so the board fills the space it has.
  var bx0 = rig.cols, bx1 = 0, by0 = rig.rows, by1 = 0;
  P.forEach(function (q) { bx0 = Math.min(bx0, q.x); bx1 = Math.max(bx1, q.x); by0 = Math.min(by0, q.y); by1 = Math.max(by1, q.y); });
  if (bx0 > bx1) { bx0 = 0; bx1 = rig.cols - 1; by0 = 0; by1 = rig.rows - 1; }
  var bw = bx1 - bx0 + 1, bh = by1 - by0 + 1;
  var vb = sgRect(bx0, by0, bx1, by1), up = SG_UP;
  s.push('<svg class="board sig-board' + (up ? ' sig-up' + (up.side ? ' sig-up-side' : '') + (up.s < .8 ? ' sig-tiny' : '') : '') + (SG_NARROW ? ' sig-narrow' : '') + (o.wake ? ' sig-wake' : '') + (o.layer ? ' ly-' + o.layer : '') + '" viewBox="' + vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h + '" style="' + (up ? 'max-width:' + Math.ceil(vb.w * up.s) + 'px' : 'min-width:' + (bw * 62) + 'px;max-width:' + (bw * 128) + 'px') + ';--d-face:url(#' + hid + 'f)" role="group" aria-label="' + esc(rig.title || 'System') + '">');
  var aid = o.arrows ? 'sigarr' + uidSeq : '';
  s.push('<defs><pattern id="' + hid + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="hatch-line" width="2.4" height="7"/></pattern>' +
    (aid ? '<marker id="' + aid + '" class="wire-arrow" viewBox="0 0 8 8" markerWidth="13" markerHeight="13" markerUnits="userSpaceOnUse" refX="7.5" refY="4" orient="auto"><path d="M0 0L8 4L0 8z"/></marker>' : '') +
    // the lit face of a part (z-depth.css): the stop colours come from the theme, and the svg's --d-face points at its own copy
    '<linearGradient id="' + hid + 'f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="d-face0"/><stop offset=".55" class="d-face1"/><stop offset="1" class="d-face2"/></linearGradient></defs>');
  // Where a unit's name goes: the first of the spots offered that is clear of the names already placed, and of the
  // parts on view and their names (beside the part on a tall board, under it otherwise); if none is, the one that
  // covers least. xs is the places along the unit, the middle first.
  var modNames = [];
  function modNameAt(name, xs, ys) {
    var half = String(name).length * (up ? 4.3 : 3.6) + 3, best = { x: xs[0], y: ys[0] }, least = Infinity;
    xs.forEach(function (x) { ys.forEach(function (y) {
      var n = 0;
      modNames.forEach(function (q) { if (Math.abs(q.x - x) < q.h + half && Math.abs(q.y - y) < 15) n += 1500; });
      P.forEach(function (q, i) {
        if (vis[i] === 'hidden') return;
        var dx = x - sgx(q), dy = y - sgy(q), side = up && up.side, over = function (x0, x1, y0, y1) { return Math.max(0, Math.min(dx + half, x1) - Math.max(dx - half, x0)) * Math.max(0, Math.min(dy + 3, y1) - Math.max(dy - 10, y0)); };
        n += over(-25, 25, -31, 25) + (q.n ? (side ? over(31, 88, -20, 22) : over(-28, 28, 30, String(q.n).length > 9 ? 58 : 44)) : 0);
      });
      if (n < least - 20 || (n === 0 && least > 0)) { least = n; best = { x: x, y: y }; }
    }); });
    modNames.push({ x: best.x, y: best.y, h: half });
    return best;
  }
  // The middle, then each end of the unit where the name fits inside it.
  function modNameXs(name, x, b) {
    var half = String(name).length * (up ? 4.3 : 3.6) + 3;
    return [x].concat(b.w > 2 * half + 16 ? [b.x + half + 4, b.x + b.w - half - 4] : []);
  }
  // Open modules: a labelled dashed outline under their parts, outermost first. A nested outline sits inset from its
  // parent's by a few pixels per level, so the boxes read as boxes inside boxes.
  byDepth.forEach(function (k2) {
    if (closed(k2) || !shown(k2)) return;
    var b = sigModCells(rig, k2, C), ins2 = 3 + (C.mods[k2].depth - 1) * 5, br = sgRect(b.x0, b.y0, b.x1, b.y1);
    var on = modNameAt(M[k2].name, modNameXs(M[k2].name, br.x + br.w / 2, br), [br.y + br.h + 4 - ins2, br.y + 6 + ins2, br.y + br.h + 19 - ins2]);
    s.push('<g class="sig-mod open d' + C.mods[k2].depth + (o.sel === 'm' + k2 ? ' sel' : '') + '"' + (o.act ? ' data-act="' + (o.actName || 'sig-sel') + '" data-s="m' + k2 + '" tabindex="0" role="button"' + sigPickAttr(o, 'm' + k2) : '') + ' aria-label="' + esc(M[k2].name) + ', open module">' +
      '<rect class="sig-mod-open" x="' + (br.x + ins2) + '" y="' + (br.y + ins2) + '" width="' + (br.w - 2 * ins2) + '" height="' + (br.h - 2 * ins2) + '" rx="8"/>' +
      // The name sits on the outline's bottom edge, like a legend: inside the box, a part's name of two or three lines
      // ran into it.
      '<text class="sig-mod-name" x="' + on.x + '" y="' + on.y + '">' + esc(M[k2].name) + '</text></g>');
  });
  // Wires, except those running entirely inside one closed module.
  // Wires. Supports keep their dashed curve; every other wire is routed at right angles (sgRoute), so wires from
  // different parts never lie on one another, a crossing is drawn as a hop, and a wire that branches gets a dot.
  var jobs = [], occ = {}, maxRow = 0;
  P.forEach(function (q) { occ[q.x + ',' + q.y] = 1; if (q.y > maxRow) maxRow = q.y; });
  for (i = 0; i < P.length; i++) {
    var ins = P[i].i || [];
    for (var j = 0; j < ins.length; j++) {
      var a = P[ins[j]];
      if (!a) continue;
      var ma = under(ins[j]), mb = under(i);
      if (ma >= 0 && ma === mb) continue;
      var x1 = sgx(a) + (vis[ins[j]] === 'port' ? 9 : SG_HALF), y1 = sgy(a);
      var x2 = sgx(P[i]) - (vis[i] === 'port' ? 9 : P[i].t === 'load' ? 21 : SG_HALF);
      var y2 = sgy(P[i]) + (vis[i] === 'full' ? sigInY(P[i], j) : 0);
      if (up) {
        // Down the screen: x is the way the flow runs, y is across it (sgRoute turns them back).
        x1 = sgy(a) + (vis[ins[j]] === 'port' ? (up.side ? 9 : up.gap) : up.gap); y1 = sgx(a);
        x2 = sgy(P[i]) - (vis[i] === 'port' ? 9 : P[i].t === 'load' ? 21 : SG_HALF); y2 = sgx(P[i]) + (vis[i] === 'full' ? sigInY(P[i], j) : 0);
      }
      var sup = up ? '' : sigSupWire(P[i], j, x1, y1, sgx(P[i]), sgy(P[i]), vis[i] === 'full');
      if (sup) { s.push(sup); continue; }
      jobs.push({ net: ins[j], to: i, ca: a.x, ra: a.y, cb: P[i].x, rb: P[i].y, x1: x1, y1: y1, x2: x2, y2: y2, fx: P[i].x - bx0 });
    }
  }
  var routed = sgRoute(jobs, occ, maxRow);
  jobs.forEach(function (w, k) { s.push('<path class="wire"' + (aid ? ' marker-end="url(#' + aid + ')"' : '') + ' data-n="' + w.net + '" data-to="' + w.to + '" style="--fx-i:' + w.fx + '" d="' + routed.d[k] + '"/>'); });
  routed.dots.forEach(function (q) { s.push('<circle class="wire-dot" cx="' + q.x + '" cy="' + q.y + '" r="3.4"/>'); });  // Closed modules on view: one block over the cells they cover (nested modules included), name along the bottom.
  for (k = 0; k < M.length; k++) {
    if (!closed(k) || !shown(k)) continue;
    var c = sigModCells(rig, k, C), body = '', nPorts = KS.bits(C.mods[k].ports).length;
    if (c.rect) {
      var cr = sgRect(c.x0, c.y0, c.x1, c.y1), rx = cr.x + 4, ry = cr.y + 4, rw = cr.w - 8, rh = cr.h - 8;
      body = '<rect class="hit" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '"/><rect class="sig-mod-body" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="9"/>' +
        '<rect class="hatch" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="9" fill="url(#' + hid + ')"/>';
    } else {
      c.cells.forEach(function (p) {
        var pr = sgRect(p.x, p.y, p.x, p.y), cx = pr.x + 2, cy = pr.y + 2, at = '" x="' + cx + '" y="' + cy + '" width="' + (pr.w - 4) + '" height="' + (pr.h - 4) + '" rx="6"';
        body += '<rect class="sig-mod-cell' + at + '/><rect class="hatch' + at + ' fill="url(#' + hid + ')"/>';
      });
    }
    var c0 = c.cells[0], nb = c.rect ? sgRect(c.x0, c.y0, c.x1, c.y1) : sgRect(c0.x, c0.y, c0.x, c0.y);
    var lx = c.rect || up ? nb.x + nb.w / 2 : sgx(c0), ly = nb.y + nb.h + (c.rect ? (up && up.side ? -9 : up ? 1 : 4) : 3);   // on the block's bottom edge, clear of its ports' names
    // Beside a port's two-line name rather than through it, where the block is wide enough to slide the name along.
    if (c.rect) {
      var low = c.cells.filter(function (q) { return (up ? q.x === c.x1 : q.y === c.y1) && q.n && vis[P.indexOf(q)] !== 'hidden'; }).map(sgx), hw = String(M[k].name).length * 2.9 + 3, bestL = lx, bestO = Infinity;
      [lx, nb.x + hw + 6, nb.x + nb.w - hw - 6].forEach(function (x) {
        if (x - hw < nb.x || x + hw > nb.x + nb.w) return;
        var ov = low.reduce(function (a, q) { return a + Math.max(0, Math.min(q + 27, x + hw) - Math.max(q - 27, x - hw)); }, 0);
        if (ov < bestO - 1) { bestO = ov; bestL = x; }
      });
      lx = bestL;
      if (bestO > 6) ly = nb.y + 8;                           // names all along the bottom: the block's name goes on its top edge
    }
    // Two closed blocks side by side: the second name steps clear of the first (the top edge, then a line lower).
    var cn = modNameAt(M[k].name, modNameXs(M[k].name, lx, nb), [ly, nb.y + 8, ly + 16, nb.y + 24]);
    lx = cn.x; ly = cn.y;
    s.push('<g class="sig-mod closed' + (o.sel === 'm' + k ? ' sel' : '') + (o.culMod === k ? ' sig-culprit' : '') + '"' + (o.act ? ' data-act="' + (o.actName || 'sig-sel') + '" data-s="m' + k + '" tabindex="0" role="button"' + sigPickAttr(o, 'm' + k) : '') +
      ' aria-label="' + esc(M[k].name) + ', closed module, ' + plural(nPorts, 'port', 'ports') + '">' + body + '<text class="sig-mod-name" x="' + lx + '" y="' + ly + '">' + esc(M[k].name) + '</text></g>');
  }
  // Parts and ports.
  for (i = 0; i < P.length; i++) {
    if (vis[i] === 'hidden') continue;
    var p = P[i], on = p.t === 'switch' ? (G.cfg >> C.swBit[i]) & 1 : 0, sel = o.sel === 'p' + i;
    var cls = (((o.cleared | 0) >> i) & 1 ? ' sig-cleared' : '') + (sel ? ' sel' : '') + (o.culprit === i ? ' sig-culprit ' + (o.culpritCls || '') : '') + (o.sym && o.sym[i] ? ' fx-sym' : '');
    // A port is named for the block drawn on the board: the outermost closed module around it, not the innermost.
    var pm = vis[i] === 'port' ? sigOuterClosed(G, sigChain(C, i)) : -1;
    var attrs = (o.act ? ' data-act="' + (o.actName || 'sig-sel') + '" data-s="p' + i + '" tabindex="0" role="button"' + sigPickAttr(o, 'p' + i) : '') + ' aria-label="' + sigPartAria(g, i, R) + (vis[i] === 'port' ? ', port of ' + esc(M[pm >= 0 ? pm : C.modOf[i]].name) : '') + '"';
    var gg = '<g class="' + (vis[i] === 'port' ? 'sig-port-g' : 'sig-part t-' + p.t) + cls + '"' + attrs + ' transform="translate(' + sgx(p) + ' ' + sgy(p) + ')" style="--fx-i:' + (p.x - bx0) + ';--fx-x:' + sgx(p) + 'px;--fx-y:' + sgy(p) + 'px">';
    gg += up ? '<rect class="hit" x="' + (-up.tx) + '" y="' + (-up.ty) + '" width="' + up.w + '" height="' + up.h + '"/>' : '<rect class="hit" x="' + (-SG_W / 2) + '" y="' + (-SG_TY) + '" width="' + SG_W + '" height="' + SG_H + '"/>';
    if (sel) gg += '<rect class="selbox" x="-31" y="-31" width="62" height="62" rx="11"/>';
    if (vis[i] === 'port') gg += '<circle class="sig-port" r="9"/><circle class="gl-dot" r="2.6"/>';
    else if (p.t === 'load') {
      var lk = R.free[i] | 0;
      gg += '<circle class="sig-lamp k' + (lk >> 1) + '" r="21"/>' + sigLoadIcon(rig.skin, p) + ((lk & 1) ? sigFlick() : '');
    } else {
      gg += '<rect class="tile" x="-25" y="-25" width="50" height="50" rx="7"/>';
      if (p.s) gg += '<rect class="hatch" x="-25" y="-25" width="50" height="50" rx="7" fill="url(#' + hid + ')"/>';
      gg += sigPartIcon(p.t, on, R.free[i], rig.skin, p);
      if (p.b && !p.s) gg += '<g class="cost-badge" transform="translate(26 -25)"><circle r="8"/><text y="4">+' + KS.BURY_EXTRA + '</text></g>';
    }
    var chipped = R.scope[i] !== undefined || R.meter[i] !== undefined || !!R.sense['p' + i] || (o.dev && sigIsOut(p.t) && R.free[i] !== undefined);
    gg += (up ? sgUpLabel(p.n, chipped) : sgLabel(p.n)) + '</g>';
    s.push(gg);
  }
  // Instrument chips at the points where readings were taken.
  for (i = 0; i < P.length; i++) {
    if (vis[i] === 'hidden') continue;
    var cx2 = up && up.side ? sgx(P[i]) + 31 : sgx(P[i]) - 30, cy2 = up ? (up.side ? sgy(P[i]) + 5 : Math.max(0, sgy(P[i]) - 45)) : P[i].y * SG_H + 3;   // clear of the picture and its word; the top row has no room above
    if (R.scope[i] !== undefined) s.push(sigChipG('scope', R.scope[i], cx2, cy2, sigCap(sigTool(rig.skin, 'scope', P[i])) + ' on ' + P[i].n + ': ' + sigWords('scope', R.scope[i], rig.skin, P[i]), 'chip-read', rig.skin));
    else if (R.meter[i] !== undefined) s.push(sigChipG('meter', R.meter[i], cx2, cy2, sigCap(sigTool(rig.skin, 'meter', P[i])) + ' on ' + P[i].n + ': ' + sigWords('meter', R.meter[i], rig.skin, P[i]), 'chip-read', rig.skin));
    else if (o.dev && (P[i].t === 'load' || P[i].t === 'meter') && R.free[i] !== undefined) {
      var dw = sigDevWord(rig.skin, P[i], R.free[i]);
      s.push('<g class="sig-chip sig-chip-dev' + (dw.length > 8 ? ' sig-chip-long' : dw.length > 6 ? ' sig-chip-mid' : '') + '" transform="translate(' + cx2 + ' ' + cy2 + ')" style="--fx-x:' + (cx2 + sgPivot()[0]) + 'px;--fx-y:' + (cy2 + sgPivot()[1]) + 'px" role="img" aria-label="' + esc(P[i].n + ': ' + dw) + '"><rect class="sig-chip-bg" width="60" height="22" rx="11"/><text class="sig-chip-word" x="30" y="14.5">' + esc(dw) + '</text></g>');
    }
  }
  // Sense chips (a sense rig): under the instrument chip if there is one, else in its place.
  for (i = 0; i < P.length; i++) {
    var sl = R.sense['p' + i];
    if (!sl || vis[i] === 'hidden') continue;
    var instr = R.scope[i] !== undefined || R.meter[i] !== undefined;
    if (up && up.side) sl.forEach(function (e, n) { s.push(sigSenseChipG(rig.skin, e, sgx(P[i]) + 31, sgy(P[i]) + (instr ? 29 : 7) + n * 15, P[i].n)); });
    else s.push(sigSenseChips(rig.skin, sl, sgx(P[i]), up ? sgy(P[i]) - 37 + (instr ? 23 : 0) : P[i].y * SG_H + (instr ? 26 : 5), P[i].n));
  }
  for (k = 0; k < M.length; k++) {
    var ml = R.sense['m' + k];
    if (!ml || !shown(k)) continue;
    var mc = sigModCells(rig, k, C), m0 = mc.cells[0], mr = mc.rect || !closed(k) ? sgRect(mc.x0, mc.y0, mc.x1, mc.y1) : sgRect(m0.x, m0.y, m0.x, m0.y), mx = mr.x + mr.w / 2, my = mr.y + (mc.rect ? 8 : 6);
    if (!closed(k)) { mx = mr.x + mr.w - 30; my = mr.y + mr.h - 22 - (ml.length > 2 ? 15 : 0); }
    s.push(sigSenseChips(rig.skin, ml, mx, my, M[k].name));
  }
  s.push('</svg>');
  return s.join('');
}
function sigLegend(rig) {
  var sk = rig && rig.skin, mt = rig ? sigToolWords(rig, 'meter') : sigTool(sk, 'meter'), sc = rig ? sigToolWords(rig, 'scope') : sigTool(sk, 'scope');
  var h = '<div class="legend sig-legend">' +
    '<span>' + sigChipSVG('meter', 2, 'Example ' + mt + ' chip: ' + sigWords('meter', 2, sk), 'chip-key', sk) + esc(mt) + ': level</span>' +
    '<span>' + sigChipSVG('scope', 17, 'Example ' + sc + ' chip: ' + sigWords('scope', 17, sk), 'chip-key', sk) + esc(sc) + ': level and pattern</span>' +
    // The port key only where the bench has a module to close (a rig with none never shows a port).
    (!rig || (rig.modules || []).length ? '<span><svg viewBox="0 0 26 10" aria-hidden="true"><circle class="sig-port" cx="13" cy="5" r="4.5"/></svg>port: a test point on a closed module</span>' : '');
  if (rig && KS.sensesOn(rig)) h += '<span class="sig-legend-senses"><svg viewBox="0 0 52 14" aria-hidden="true">' + [0, 1, 2, 3].map(function (s) { return '<g transform="translate(' + (7 + s * 13) + ' 7)">' + sigSenseGlyph(s) + '</g>'; }).join('') + '</svg>' +
    esc(sigSenseName(sk, 0) + ' and ' + sigSenseName(sk, 1).toLowerCase()) + ' are tests. A smell or a sight that stands out is noticed for free.</span>';
  if (rig && rig.parts.some(function (p) { return p.b && !p.s; })) h += '<span><svg viewBox="0 0 26 10" aria-hidden="true"><g class="cost-badge" transform="translate(13 5) scale(.62)"><circle r="8"/><text y="4">+1</text></g></svg>buried: each tool costs one more</span>';
  if (rig && rig.parts.some(function (p) { return p.s; })) h += '<span><svg viewBox="0 0 26 10" aria-hidden="true"><rect class="tile" x="8" y="0" width="10" height="10" rx="2"/><path class="gl thin" d="M9.5 8.5 L16.5 1.5 M9.5 4.5 L12.5 1.5 M13.5 8.5 L16.5 5.5"/></svg>sealed: cannot be measured</span>';
  return h + '</div>';
}

/* An upright board fills the bench, so the part panel that rises from the bottom can cover the part it is about. The
   board then slides up just far enough to show that part above the panel, and back when the panel goes. When the
   Academy guide points at another part (acad-target), that one comes first: it is the one to tap next, and the part
   already picked is named in the panel. Only for the player's eyes: no state, and nothing happens with no layout to
   measure (the tests). z-anchor calls it after the last hook that redraws, when the panel has its final height. */
var SIG_UP_BENCH = 206;                          // px the bench's ticket, bill strip and margins take on a phone
var sgShift = 0;
// The slide nearest to `by` that shows rect r whole between top and bottom; if it cannot fit, its top shows.
function sgSlide(by, r, top, bottom) { return Math.max(0, Math.min(Math.max(by, r.bottom + 10 - bottom), r.top - top - 4)); }
function sgReveal() {
  try {
    var svg = document.querySelector('.sig-play .sig-board.sig-up');
    if (!svg || !svg.getBoundingClientRect) { sgShift = 0; return; }
    var box = svg.parentElement.getBoundingClientRect(), part = svg.querySelector('.sel'), tray = document.querySelector('.sig-play .tray.live'), by = 0;
    if (part && tray) {
      svg.style.transition = 'none'; svg.style.translate = '0 0';
      var p = part.getBoundingClientRect(), t = tray.getBoundingClientRect(), goal = svg.querySelector('.acad-target');
      // The panel may still be growing from its bottom edge: its top is where it will rest.
      var top = tray.offsetHeight ? Math.min(t.top, t.bottom - tray.offsetHeight) : t.top;
      if (top > box.top && top < box.bottom) {
        by = sgSlide(0, p, box.top, top);
        if (goal) by = sgSlide(by, goal.getBoundingClientRect(), box.top, top);
      }
      by = Math.round(by);
    }
    if (by !== sgShift) {
      svg.style.transition = 'none'; svg.style.translate = '0 ' + (-sgShift) + 'px';
      svg.getBoundingClientRect();
      svg.style.transition = '';
    }
    svg.style.translate = by ? '0 ' + (-by) + 'px' : '';
    sgShift = by;
  } catch (e) { sgShift = 0; }
}
// A phone turned on its side (or back) draws its board the other way round.
try {
  var sgWas = sgPhone();
  window.addEventListener('resize', function () {
    var now = sgPhone();
    if (now !== sgWas) { sgWas = now; if (app.screen === 'sigplay' && app.sig) render(); }
  });
} catch (e) { /* no window to watch */ }
