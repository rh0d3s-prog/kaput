/* tree: the level screen. A deep system (src/levels.js, KaputLevels) is played one board at a time. The top board is
   the whole machine; a unit on it (a "box") has its own board inside, and so on down. The breadcrumb says where you
   are (Car > Starting system > Starter relay circuit) and takes you back up. A reading belongs to its point, and a
   point can be seen from two boards: what you read on the part feeding a unit shows on the unit's input inside, and
   a reading at a port is the reading of the part behind it. Those show as carried readings.
   Screen #treeplay, state app.tree, started by treeStart(job, src) from ACT['sig-job'] (src/ext/signal.js) for a job
   with a tree. It is the service play screen (src/ext/signal*.js) with levels: it reuses that screen's drawing,
   words, layout and CSS, and records results in the same place (save.x.signal.jobs), so lists, stars and medals
   treat a deep system like any other job.
   Moving between boards goes through the engine ({ k: 'enter' }, { k: 'up' }), so the action list replays to the same
   place. Looking inside a unit the first time costs a test and its opening minutes; after that, moving is free.
   Nothing on the bench says what a reading should be: that is in the manual, one page per board.
   Not here yet (the level engine does not have them): senses, comebacks, inspections, questions, Call your shot.
   The framing (src/ext/framing.js) is: the customer's question after a solve, the Suspects drawer (the board on
   screen), skills and the field manual card. */
var KL = window.KaputLevels;
var TREE_UP = 330;   // the height in px that a phone's level screen takes around the board
var TREE_MIN_COLS = 4, TREE_MIN_ROWS = 2;        // a tiny board keeps this much room, so three parts are not drawn huge

/* ---------- the job on screen ---------- */
function treeLive() { var g = app.tree; return g && !g.G.solved && !g.G.failed ? g : null; }
function treeOver(g) { return !!(g.G.solved || g.G.failed); }
// The board on screen: the engine's while the job is open. Once it is over, every board can be looked at.
function treeCur(g) { return treeOver(g) ? g.view : g.G.cur; }
function treeBName(g, b) { return String(g.T.B[b].name || ('Board ' + (b + 1))); }
function treePath(g, b) { var out = [], a = b, n = 0; while (a >= 0 && n++ < 8) { out.unshift(a); a = g.T.parent[a]; } return out; }
function treePathText(g, b) { return treePath(g, b).map(function (x) { return treeBName(g, x); }).join(' › '); }
function treeVisited(g, b) { return !!((g.G.vis >> b) & 1); }
function treeModeRig(g) { return KL.modeRigOf(g.T.ext, g.T.lg); }
function treeSel(g) { var m = /^([pm])(\d+)$/.exec(g.sel || ''); return m ? { k: m[1], i: Number(m[2]) } : null; }
function treeIsLevelPart(t) { return t === 'box' || t === 'port' || t === 'in'; }
function treeOnOff(v) { return v ? 'on' : 'off'; }
function treeStart(job, src) {
  var tree = job && job.tree, v = null;
  if (!tree || !KL) return false;
  if (typeof sigSettle === 'function') sigSettle();            // a comeback pending on the flat bench is recorded first
  if (KL.oneLevel(tree)) return sigStart(KL.toRig(tree), src);        // one board: the ordinary job screen plays it
  try { v = KL.validate(tree, 200000); } catch (e) { v = null; }
  if (!v || !v.ok || !v.T) { toast('That system is broken and cannot be opened. ' + ((v && v.errors && v.errors[0]) || '')); return false; }
  var T = v.T, skin = typeof tree.skin === 'string' && SKIN_LABEL.hasOwnProperty(tree.skin) && /^[a-z]+$/.test(tree.skin) ? tree.skin : 'electric';
  app.tree = { job: job, tree: tree, src: src, T: T, G: KL.newGame(T), par: v.par, parKind: v.kind || 'exact', line: v.line || [], parBill: v.parBill || null, swapBill: v.swapBill || null,
    cul: KL.culprit(T), depth: Math.max.apply(null, T.depth), rig: { title: String(tree.title || ''), story: String(tree.story || ''), skin: skin }, calls: {},
    sel: '', fixing: false, mode: -1, swapArm: false, drawer: 'brief', manual: false, manB: 0, info: false, coach: false, coached: false, hint: null,
    recorded: false, stamped: false, view: 0, scene: typeof job.scene === 'string' ? job.scene.slice(0, 700) : '' };
  go('treeplay');
  return true;
}
// Move to board b. While the job is open this goes through the engine (up, then free enters), and only a board
// already opened can be reached; once it is over any board can be looked at.
function treeNav(g, b) {
  var G = g.G, T = g.T;
  if (!(b >= 0 && b < T.nB && b === Math.floor(b))) return false;
  if (treeOver(g)) { g.view = b; return true; }
  if (!treeVisited(g, b)) return false;
  var want = treePath(g, b), guard = 0;
  while (want.indexOf(G.cur) < 0 && guard++ < 8) KL.act(G, { k: 'up' });
  for (var i = want.indexOf(G.cur) + 1; i > 0 && i < want.length; i++) KL.act(G, { k: 'enter', b: want[i - 1], box: T.boxAt[want[i]] });
  return G.cur === b;
}
function treeClearPick(g) { g.sel = ''; g.fixing = false; g.mode = -1; g.swapArm = false; g.info = false; }

/* ---------- what can be seen ---------- */
// On board b, keyed by part: free rough readings, meter levels, scope codes. carried[q] = { b, p } when the reading
// at q was taken at another point of the same wire (on another board, or at the other end of a port).
function treeReadMap(g, b) {
  var G = g.G, T = g.T, r = KL.readings(G, b), out = { free: {}, meter: {}, scope: {}, carried: {} }, taken = {};
  r.free.forEach(function (x) { out.free[x.p] = x.coarse; });
  r.meter.forEach(function (x) { out.meter[x.p] = x.level; });
  r.scope.forEach(function (x) { out.scope[x.p] = x.code; });
  // A board never opened, looked at after the job: its loads and gauges show what they were showing.
  if (treeOver(g) && !treeVisited(g, b)) {
    var sig = G.tH >= 0 ? T.hyps[G.tH].sig : T.healthy, base = G.cfg * T.nN;
    T.B[b].parts.forEach(function (p, q) { if (sigIsOut(p.t) && T.nodeOf[b][q] >= 0) out.free[q] = KS.coarse(sig[base + T.nodeOf[b][q]]); });
  }
  G.steps.forEach(function (s) { if (s.k === 'meter' || s.k === 'scope') taken[T.nodeOf[s.b][s.p]] = { b: s.b, p: s.p }; });
  Object.keys(out.meter).concat(Object.keys(out.scope)).forEach(function (q) {
    var t = taken[T.nodeOf[b][q]];
    if (t && (t.b !== b || t.p !== Number(q))) out.carried[q] = t;
  });
  return out;
}
// How part q of board b shows: 'full', 'port' (a test point on a closed module of this board) or 'hidden'.
function treeVis(g, b, q, reveal) {
  var T = g.T, m = T.modOf[b][q], p = T.B[b].parts[q];
  if (reveal || m < 0 || ((g.G.opn[b] >> m) & 1)) return 'full';
  if (p.t === 'switch' || sigIsOut(p.t)) return 'full';
  if (p.t === 'box') return 'hidden';
  return T.mports[b][m][q] ? 'port' : 'hidden';
}
// The nodes and boards that still hold a suspect.
function treeSuspects(g) {
  var T = g.T, nodes = {}, boards = {};
  g.G.H.forEach(function (h) { var y = T.hyps[h]; nodes[y.n] = 1; boards[y.b] = 1; });
  return { nodes: nodes, boards: boards };
}
function treeBoxSuspect(g, S, child) { return g.T.subtree[child].some(function (x) { return !!S.boards[x]; }); }
// The price of a tool at part q of board b, in tests: a buried point costs one more.
function treeCost(g, b, q, k) {
  var n = g.T.nodeOf[b][q], part = n >= 0 ? g.T.nodes[n].part : {};
  return (k === 'scope' ? KS.SCOPE_COST : 1) + (part.b && !part.s ? KS.BURY_EXTRA : 0);
}
// A level part's other end: the part behind a port (inside its unit), the part feeding an input (on the board above).
function treeBehind(g, b, q) {
  var T = g.T, p = T.B[b].parts[q];
  if (p.t === 'port') { var bx = T.B[b].parts[p.i[0]], o = (T.B[bx.b].outs || [])[p.k]; return o === undefined ? null : { b: bx.b, p: o, box: p.i[0] }; }
  if (p.t === 'in') { var pb = T.parent[b]; if (pb < 0) return null; var f = T.B[pb].parts[T.boxAt[b]].i[p.k]; return f === undefined ? null : { b: pb, p: f, box: T.boxAt[b] }; }
  return null;
}
function treeModCells(bd, k) {
  var P = bd.parts, x0 = 99, x1 = -1, y0 = 99, y1 = -1, inside = bd.modules[k].parts;
  inside.forEach(function (i) { var p = P[i]; x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
  return { x0: x0, x1: x1, y0: y0, y1: y1, rect: (x1 - x0 + 1) * (y1 - y0 + 1) === inside.length, cells: inside.map(function (i) { return P[i]; }) };
}
function treePartAria(g, b, i, R) {
  var T = g.T, p = T.B[b].parts[i], sk = g.rig.skin, n = T.nodeOf[b][i], s = esc(p.n), bh = treeBehind(g, b, i);
  if (p.t === 'box') return s + ', unit, ' + (treeVisited(g, p.b) ? 'opened' : 'not opened');
  if (p.t === 'port') s += ', port of ' + esc(T.B[b].parts[p.i[0]].n);
  else if (p.t === 'in') s += ', input' + (bh ? ' from ' + esc(treeBName(g, bh.b)) : '');
  else s += ', ' + sigTypeName(sk, p.t, p).toLowerCase();
  if (p.t === 'switch' && n >= 0) s += ', switched ' + treeOnOff((g.G.cfg >> T.swBit[n]) & 1);
  if (R.free[i] !== undefined) s += ', shows ' + sigWords('free', R.free[i], sk, p);
  if (R.scope[i] !== undefined) s += ', ' + sigTool(sk, 'scope', p) + ' reads ' + sigWords('scope', R.scope[i], sk, p);
  else if (R.meter[i] !== undefined) s += ', ' + sigTool(sk, 'meter', p) + ' reads ' + sigWords('meter', R.meter[i], sk, p);
  if (R.carried[i]) s += ', carried from ' + esc(T.B[R.carried[i].b].parts[R.carried[i].p].n);
  if (!treeIsLevelPart(p.t)) { if (p.s) s += ', sealed'; else if (p.b) s += ', buried'; }
  return s;
}

/* ---------- the board ---------- */
/* o: sel ('p3' or 'm1'), act (parts can be picked), reveal (every cover drawn open: the job is over), cleared (map of
   parts to dim: 1 ruled out, 2 crossed off by the player; the label says so too), culprit (part index to mark on this board), culBox (the unit on this board that holds the culprit),
   culpritCls. Everything that can be picked carries data-act="tree-sel" and data-s. */
function treeBoardSVG(g, b, o) {
  o = o || {};
  // On a phone the board stands upright when that shows all of it at a readable size (sgUpright, signal-board.js);
  // a board too big for that lies down and pans, as before.
  var x0 = 99, x1 = -1, y0 = 99, y1 = -1;
  g.T.B[b].parts.forEach(function (q) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
  var up = sgUpright(Math.max(x1 - x0 + 1, 3), y1 - y0 + 1, { up: TREE_UP }, g.T.B[b]);
  if (up && up.s < .52) up = null;
  if (!up) return treeBoardDraw(g, b, o);
  SG_UP = up;
  try { return treeBoardDraw(g, b, o); } finally { SG_UP = null; }
}
function treeBoardDraw(g, b, o) {
  var T = g.T, G = g.G, bd = T.B[b], P = bd.parts, M = bd.modules || [], sk = g.rig.skin, R = treeReadMap(g, b), s = [], i, j, k;
  var hid = 'treehatch' + (++uidSeq), vis = [], outs = bd.outs || [];
  for (i = 0; i < P.length; i++) vis.push(treeVis(g, b, i, o.reveal));
  function closed(k2) { return !o.reveal && !((G.opn[b] >> k2) & 1); }
  function under(q) { var m = T.modOf[b][q]; return m >= 0 && closed(m) ? m : -1; }
  var x0 = 99, x1 = -1, y0 = 99, y1 = -1;
  P.forEach(function (q) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); });
  var bw = x1 - x0 + 1, bh = y1 - y0 + 1, vw = Math.max(bw, TREE_MIN_COLS), vh = Math.max(bh, TREE_MIN_ROWS), up = SG_UP, ur = up ? sgRect(x0, y0, x1, y1) : null;
  if (up) s.push('<svg class="board sig-board tree-board sig-up' + (up.side ? ' sig-up-side' : '') + '" viewBox="' + ur.x + ' ' + ur.y + ' ' + ur.w + ' ' + ur.h + '" style="max-width:' + Math.ceil(ur.w * up.s) + 'px" role="group" aria-label="' + esc(treeBName(g, b)) + '">');
  else s.push('<svg class="board sig-board tree-board" viewBox="' + sgn(x0 * SG_W - (vw - bw) * SG_W / 2) + ' ' + sgn(y0 * SG_H - (vh - bh) * SG_H / 2) + ' ' + (vw * SG_W) + ' ' + (vh * SG_H) +
    '" style="--tmin:' + (vw * 62) + 'px;min-width:' + (vw * 62) + 'px;max-width:' + (vw * 128) + 'px" role="group" aria-label="' + esc(treeBName(g, b)) + '">');
  s.push('<defs><pattern id="' + hid + '" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="hatch-line" width="2.4" height="7"/></pattern></defs>');
  // Open modules of this board: a labelled dashed outline under their parts.
  for (k = 0; k < M.length; k++) {
    if (closed(k)) continue;
    var ob = treeModCells(bd, k), or = sgRect(ob.x0, ob.y0, ob.x1, ob.y1);
    s.push('<g class="sig-mod open d1' + (o.sel === 'm' + k ? ' sel' : '') + '"' + (o.act ? ' data-act="tree-sel" data-s="m' + k + '" tabindex="0" role="button"' : '') + ' aria-label="' + esc(M[k].name) + ', open module">' +
      '<rect class="sig-mod-open" x="' + (or.x + 3) + '" y="' + (or.y + 3) + '" width="' + (or.w - 6) + '" height="' + (or.h - 6) + '" rx="8"/>' +
      '<text class="sig-mod-name" x="' + (or.x + or.w / 2) + '" y="' + (or.y + or.h + 1) + '">' + esc(M[k].name) + '</text></g>');
  }
  // Wires, except those running entirely inside one closed module. A unit takes its feeds on its left edge; a port
  // hangs off the right edge of its unit.
  function edgeOut(q) { return vis[q] === 'port' || P[q].t === 'port' || P[q].t === 'in' ? 9 : P[q].t === 'box' ? 29 : SG_HALF; }
  function edgeIn(q) { return vis[q] === 'port' || P[q].t === 'port' ? 9 : P[q].t === 'box' ? 29 : P[q].t === 'load' ? 21 : SG_HALF; }
  // Routed at right angles on their own tracks, with hops and dots, by sgRoute (src/ext/signal-board.js).
  var wjobs = [], wocc = {}, wmaxRow = 0;
  P.forEach(function (q) { wocc[q.x + ',' + q.y] = 1; if (q.y > wmaxRow) wmaxRow = q.y; });
  for (i = 0; i < P.length; i++) {
    var ins = P[i].i || [];
    for (j = 0; j < ins.length; j++) {
      var a = P[ins[j]];
      if (!a || vis[i] === 'hidden' && vis[ins[j]] === 'hidden') continue;
      var ma = under(ins[j]), mb = under(i);
      if (ma >= 0 && ma === mb) continue;
      var wx1 = sgx(a) + edgeOut(ins[j]), wy1 = sgy(a), wx2 = sgx(P[i]) - edgeIn(i), wy2 = sgy(P[i]);
      if (vis[i] === 'full' && P[i].t === 'box') wy2 += (j - (ins.length - 1) / 2) * 13;
      else if (vis[i] === 'full' && !KL.LEVEL_PARTS[P[i].t]) wy2 += sigInY(P[i], j);
      if (up) {
        // Down the screen: x is the way the flow runs, y is across it (sgRoute turns them back).
        wx1 = sgy(a) + (edgeOut(ins[j]) === 9 && up.side ? 9 : up.side ? edgeOut(ins[j]) : up.gap); wy1 = sgx(a);
        wy2 += sgx(P[i]) - sgy(P[i]); wx2 = sgy(P[i]) - edgeIn(i);
      }
      var supw = !up && !KL.LEVEL_PARTS[P[i].t] ? sigSupWire(P[i], j, wx1, wy1, sgx(P[i]), sgy(P[i]), vis[i] === 'full') : '';
      if (supw) { s.push(supw); continue; }
      wjobs.push({ net: ins[j], to: i, ca: a.x, ra: a.y, cb: P[i].x, rb: P[i].y, x1: wx1, y1: wy1, x2: wx2, y2: wy2, cls: P[i].t === 'port' ? ' tree-portwire' : '', fx: Math.max(0, P[i].x - x0) });
    }
  }
  var wr = sgRoute(wjobs, wocc, wmaxRow);
  wjobs.forEach(function (q, k2) { s.push('<path class="wire' + q.cls + '" data-n="' + q.net + '" data-to="' + q.to + '" style="--fx-i:' + q.fx + '" d="' + wr.d[k2] + '"/>'); });
  wr.dots.forEach(function (q) { s.push('<circle class="wire-dot" cx="' + q.x + '" cy="' + q.y + '" r="3.4"/>'); });
  // Closed modules: one block over the cells they cover, name along the bottom.
  for (k = 0; k < M.length; k++) {
    if (!closed(k)) continue;
    var c = treeModCells(bd, k), body = '', nPorts = Object.keys(T.mports[b][k]).length;
    if (c.rect) {
      var cr = sgRect(c.x0, c.y0, c.x1, c.y1), rx = cr.x + 4, ry = cr.y + 4, rw = cr.w - 8, rh = cr.h - 8;
      body = '<rect class="hit" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '"/><rect class="sig-mod-body" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="9"/>' +
        '<rect class="hatch" x="' + rx + '" y="' + ry + '" width="' + rw + '" height="' + rh + '" rx="9" fill="url(#' + hid + ')"/>';
    } else {
      c.cells.forEach(function (p) {
        var pr = sgRect(p.x, p.y, p.x, p.y), cx = pr.x + 2, cy = pr.y + 2, at = '" width="' + (pr.w - 4) + '" height="' + (pr.h - 4) + '" rx="6"';
        body += '<rect class="sig-mod-cell" x="' + cx + '" y="' + cy + at + '/><rect class="hatch" x="' + cx + '" y="' + cy + at + ' fill="url(#' + hid + ')"/>';
      });
    }
    var nb = c.rect ? sgRect(c.x0, c.y0, c.x1, c.y1) : sgRect(c.cells[0].x, c.cells[0].y, c.cells[0].x, c.cells[0].y);
    var lx = c.rect || up ? nb.x + nb.w / 2 : sgx(c.cells[0]), ly = nb.y + nb.h + (c.rect ? (up && up.side ? -9 : 1) : 3);   // on the block's bottom edge, clear of its ports' names
    s.push('<g class="sig-mod closed' + (o.sel === 'm' + k ? ' sel' : '') + '"' + (o.act ? ' data-act="tree-sel" data-s="m' + k + '" tabindex="0" role="button"' : '') +
      ' aria-label="' + esc(M[k].name) + ', closed module, ' + plural(nPorts, 'port', 'ports') + '">' + body + '<text class="sig-mod-name" x="' + lx + '" y="' + ly + '">' + esc(M[k].name) + '</text></g>');
  }
  // Parts, units, ports and inputs.
  for (i = 0; i < P.length; i++) {
    if (vis[i] === 'hidden') continue;
    var p = P[i], n = T.nodeOf[b][i], sel = o.sel === 'p' + i, on = p.t === 'switch' && n >= 0 ? (G.cfg >> T.swBit[n]) & 1 : 0;
    var cul = o.culprit === i || o.culBox === i;
    var cls = (o.cleared && o.cleared[i] ? ' sig-cleared' : '') + (sel ? ' sel' : '') + (cul ? ' sig-culprit ' + (o.culpritCls || '') : '');
    var kind = vis[i] === 'port' ? 'sig-port-g' : p.t === 'port' ? 'sig-port-g tree-port' : p.t === 'in' ? 'sig-port-g tree-in' :
      'sig-part t-' + p.t + (p.t === 'box' ? ' tree-box' + (treeVisited(g, p.b) || o.reveal ? ' entered' : '') : '');
    var gg = '<g class="' + kind + cls + '"' + (o.act ? ' data-act="tree-sel" data-s="p' + i + '" tabindex="0" role="button"' : '') + ' aria-label="' + treePartAria(g, b, i, R) +
      (vis[i] === 'port' ? ', port of ' + esc(M[T.modOf[b][i]].name) : '') + (o.cleared && o.cleared[i] ? (o.cleared[i] === 2 ? ', crossed off' : ', ruled out') : '') + '" transform="translate(' + sgx(p) + ' ' + sgy(p) + ')" style="--fx-i:' + Math.max(0, p.x - x0) + ';--fx-x:' + sgx(p) + 'px;--fx-y:' + sgy(p) + 'px">';
    gg += up ? '<rect class="hit" x="' + (-up.tx) + '" y="' + (-up.ty) + '" width="' + up.w + '" height="' + up.h + '"/>' : '<rect class="hit" x="' + (-SG_W / 2) + '" y="' + (-SG_TY) + '" width="' + SG_W + '" height="' + SG_H + '"/>';
    if (sel) gg += p.t === 'box' && vis[i] === 'full' ? '<rect class="selbox" x="-35" y="-35" width="70" height="70" rx="13"/>' : '<rect class="selbox" x="-31" y="-31" width="62" height="62" rx="11"/>';
    if (vis[i] === 'port' || p.t === 'port') gg += '<circle class="sig-port" r="9"/><circle class="gl-dot" r="2.6"/>';
    else if (p.t === 'in') gg += '<path class="tree-arrow" d="M-27 0 H-12 M-17 -5 L-12 0 L-17 5"/><circle class="sig-port" r="9"/><circle class="gl-dot" r="2.6"/>';
    else if (p.t === 'box') {
      // A unit: a heavier tile with a small board drawn in it. Dashed inside once it has been opened.
      gg += '<rect class="tile tree-box-tile" x="-29" y="-29" width="58" height="58" rx="9"/><rect class="tree-box-inner" x="-23" y="-23" width="46" height="46" rx="6"/>' +
        '<rect class="gl thin" x="-15" y="-4" width="8" height="8" rx="1.5"/><rect class="gl thin" x="7" y="-13" width="8" height="8" rx="1.5"/><rect class="gl thin" x="7" y="5" width="8" height="8" rx="1.5"/>' +
        '<path class="gl thin" d="M-7 0 H0 M0 -9 V9 M0 -9 H7 M0 9 H7"/>';
    } else if (p.t === 'load') {
      var lk = R.free[i] | 0;
      gg += '<circle class="sig-lamp k' + (lk >> 1) + '" r="21"/>' + sigLoadIcon(sk, p) + ((lk & 1) ? sigFlick() : '');
    } else {
      gg += '<rect class="tile" x="-25" y="-25" width="50" height="50" rx="7"/>';
      if (p.s) gg += '<rect class="hatch" x="-25" y="-25" width="50" height="50" rx="7" fill="url(#' + hid + ')"/>';
      gg += sigPartIcon(p.t, on, R.free[i], sk, p);
      if (p.b && !p.s) gg += '<g class="cost-badge" transform="translate(26 -25)"><circle r="8"/><text y="4">+' + KS.BURY_EXTRA + '</text></g>';
    }
    // A part whose output leaves this board, up to a port of its unit: an arrow off its top right corner.
    if (vis[i] === 'full' && outs.indexOf(i) >= 0) gg += '<path class="tree-arrow tree-outmark" d="M22 -22 L33 -33 M26 -33 H33 V-26"/>';
    gg += (up ? sgUpLabel(p.n, R.scope[i] !== undefined || R.meter[i] !== undefined) : labelSVG(p.n)) + '</g>';
    s.push(gg);
  }
  // Instrument chips at the points that have a reading. A carried reading is drawn dashed.
  for (i = 0; i < P.length; i++) {
    if (vis[i] === 'hidden') continue;
    var cx2 = up && up.side ? sgx(P[i]) + 31 : sgx(P[i]) - 30, cy2 = up ? (up.side ? sgy(P[i]) + 5 : Math.max(0, sgy(P[i]) - 45)) : P[i].y * SG_H + 3, cc = R.carried[i] ? 'chip-carried' : 'chip-read', from = R.carried[i] ? ', carried from ' + T.B[R.carried[i].b].parts[R.carried[i].p].n : '';
    if (R.scope[i] !== undefined) s.push(sigChipG('scope', R.scope[i], cx2, cy2, sigCap(sigTool(sk, 'scope', P[i])) + ' on ' + P[i].n + ': ' + sigWords('scope', R.scope[i], sk, P[i]) + from, cc, sk));
    else if (R.meter[i] !== undefined) s.push(sigChipG('meter', R.meter[i], cx2, cy2, sigCap(sigTool(sk, 'meter', P[i])) + ' on ' + P[i].n + ': ' + sigWords('meter', R.meter[i], sk, P[i]) + from, cc, sk));
  }
  s.push('</svg>');
  return s.join('');
}
function treeLegendHTML(g) {
  var sk = g.rig.skin, P = (g.T.B[treeCur(g)] || g.T.B[g.G.cur]).parts, mt = sigToolWords({ skin: sk, parts: P }, 'meter'), sc = sigToolWords({ skin: sk, parts: P }, 'scope');
  return '<div class="legend sig-legend">' +
    '<span>' + sigChipSVG('meter', 2, 'Example ' + mt + ' chip: ' + sigWords('meter', 2, sk), 'chip-key', sk) + esc(mt) + ': level</span>' +
    '<span>' + sigChipSVG('scope', 17, 'Example ' + sc + ' chip: ' + sigWords('scope', 17, sk), 'chip-key', sk) + esc(sc) + ': level and pattern</span>' +
    '<span><svg viewBox="0 0 26 14" aria-hidden="true"><rect class="tile tree-box-tile" x="6" y="1" width="14" height="12" rx="2.5"/><rect class="tree-box-inner" x="9" y="3.5" width="8" height="7" rx="1.5"/></svg>unit: has its own board inside</span>' +
    '<span><svg viewBox="0 0 26 10" aria-hidden="true"><circle class="sig-port" cx="13" cy="5" r="4.5"/></svg>port: a test point on the outside of a unit</span>' +
    '<span>' + sigChipSVG('meter', 2, 'Example carried reading', 'chip-key chip-carried', sk) + 'dashed: read at the other end of the same point</span></div>';
}

/* ---------- the top of the screen ---------- */
// A kind with its own ticket text (Your scenario, Made by players) says it here as it does on a flat job.
function treeLabel(g) { var K = sigKind(g.src); if (K.label) return esc(K.label(g.src)); return esc(g.src && g.src.setTitle ? g.src.setTitle : 'Service job'); }
function treeHudHTML(g) {
  var G = g.G, show = g.coach || treeOver(g), b = G.bill || { min: 0, usd: 0, total: 0 };
  // A swap that ended the job counts as tests too, so the count agrees with the result's Total and the share text.
  var n = sigCount(G) + (G.repaired ? (G.swapCost || KS.SWAP_PENALTY) : 0);
  return '<div class="hud sig-hud' + (show ? '' : ' sig-hud3') + '"><div><b>' + n + '</b><span>' + (n === 1 ? 'test' : 'tests') + '</span></div><div title="Par: the fewest tests that prove the fault however the readings fall"><b>' + g.par + '</b><span>par</span></div>' +
    '<div title="Each wrong fix uses a spare. Three and the job is over."><b>' + G.wrong + '/' + KS.MAX_WRONG + '</b><span>wrong fixes</span></div>' +
    '<div class="sig-billhud"><b>' + sigMoney(b.total) + '</b><span>bill · ' + sigMins(b.min) + '</span></div>' +
    (show ? '<div class="sig-hyps"><b>' + G.H.length + '</b><span>' + (G.H.length === 1 ? 'cause left' : 'causes left') + '</span></div>' : '') + '</div>';
}
// Where you are: Up, the path from the top (each board above is a way back), and the level.
function treeCrumbsHTML(g) {
  var b = treeCur(g), path = treePath(g, b), h = '<nav class="tree-crumbs" aria-label="Where you are">';
  h += '<button class="btn small tree-up" data-act="tree-up"' + (path.length > 1 ? ' aria-label="Up to ' + esc(treeBName(g, path[path.length - 2])) + '"' : ' disabled aria-label="Up: this is the top"') + '>↑ Up</button><ol>';
  path.forEach(function (x, i) {
    h += '<li>' + (i < path.length - 1 ? '<button class="link" data-act="tree-go" data-b="' + x + '">' + esc(treeBName(g, x)) + '</button>' : '<b aria-current="location">' + esc(treeBName(g, x)) + '</b>') + '</li>';
  });
  return h + '</ol><span class="chip tree-level">Level ' + path.length + ' of ' + g.depth + '</span></nav>';
}

/* ---------- the tray ---------- */
function treeHintTip(g, sel) {
  var a = g.hint;
  if (!a || !sel || a.b !== g.G.cur) return '';
  var at = a.k === 'open' ? (sel.k === 'm' && sel.i === a.m) : (sel.k === 'p' && sel.i === (a.k === 'enter' ? a.box : a.p));
  if (!at) return '';
  var what = a.k === 'flip' ? 'flip this switch' : a.k === 'open' ? 'open this cover' : a.k === 'enter' ? 'look inside this unit' : esc(sigTool(g.rig.skin, a.k, g.T.B[a.b] && g.T.B[a.b].parts[a.p])) + ' is the test to do here';
  return '<p class="tip">Hint: ' + what + '. No other step tells you more right now.</p>';
}
// The reading at part i of board b, in words. Never what it should be: that is in the manual.
function treeReadingHTML(g, b, i, R) {
  var T = g.T, p = T.B[b].parts[i], sk = g.rig.skin, W = sigW(sk), n = T.nodeOf[b][i], t = '';
  var has = R.scope[i] !== undefined || R.meter[i] !== undefined, sealed = n >= 0 && T.nodes[n].part.s && !sigIsOut(T.nodes[n].t);
  if (R.scope[i] !== undefined) t = 'Your ' + esc(sigTool(sk, 'scope', p)) + ' reads ' + sigWords('scope', R.scope[i], sk, p) + '.';
  else if (R.meter[i] !== undefined) t = 'Your ' + esc(sigTool(sk, 'meter', p)) + ' reads ' + sigWords('meter', R.meter[i], sk, p) + '.';
  else if (sealed) t = 'Sealed. It cannot be measured, so test around it.';
  else t = 'Not measured yet.';
  if (has && R.carried[i]) t += ' Read at ' + esc(T.B[R.carried[i].b].parts[R.carried[i].p].n) + ' on ' + esc(treeBName(g, R.carried[i].b)) + ': it is the same point.';
  if (R.free[i] !== undefined) t = 'It shows ' + sigWords('free', R.free[i], sk, g.T.B[b].parts[i]) + '. ' + (has ? t : '');
  if (p.t === 'switch' && n >= 0) t = 'It is ' + treeOnOff((g.G.cfg >> T.swBit[n]) & 1) + '. ' + t;
  return '<p class="reading">' + t + '</p>';
}
function treeMeansHTML(g, b, i, R) {
  var sk = g.rig.skin, P = g.T.B[b].parts, out = sigIsOut(P[i].t), t = '', M = sigMeansFor(sk, P[i], P);
  if (R.scope[i] !== undefined) t = out ? sigMeansCode(sk, R.scope[i], P[i], P) : sigMeansPoint(sk, R.scope[i] >> 3, g.T.B[b].parts[i]) + (R.scope[i] >> 3 ? ' ' + M.shapes[R.scope[i] & 7] : '');
  else if (R.meter[i] !== undefined) t = (out ? M.levels[R.meter[i]] : sigMeansPoint(sk, R.meter[i], g.T.B[b].parts[i])) + (R.meter[i] ? ' The ' + esc(sigTool(sk, 'meter', g.T.B[b].parts[i])) + ' shows only the level, not the pattern.' : '');
  else if (R.free[i] !== undefined) t = sigMeansFree(sk, R.free[i], P[i], P);
  return t ? '<p class="sig-means"><b>What this tells you.</b> ' + esc(t) + '</p>' : '';
}
// With Coach on, a measured point also says what a healthy system reads there. Coach off: the manual has it.
function treeKnownGood(g, b, i, R) {
  var T = g.T, n = T.nodeOf[b][i], sk = g.rig.skin;
  if (!g.coach || n < 0 || (R.meter[i] === undefined && R.scope[i] === undefined)) return '';
  var code = T.healthy[g.G.cfg * T.nN + n];
  return '<p class="sig-known">With Coach: a healthy system reads ' + (R.scope[i] !== undefined ? sigWords('scope', code, sk, T.B[b].parts[i]) : sigWords('meter', code >> 3, sk, T.B[b].parts[i])) + ' here.</p>';
}
function treeToolButtons(g, b, i, R) {
  var W = sigW(g.rig.skin), h = '';
  if (!KL.canProbe(g.G, i, b) || R.scope[i] !== undefined) return '';
  if (R.meter[i] === undefined) h += '<button class="btn tool" data-act="tree-meter">' + esc(sigCap(sigTool(g.rig.skin, 'meter', g.T.B[b].parts[i]))) + ' · ' + plural(treeCost(g, b, i, 'meter'), 'test', 'tests') + '</button>';
  return h + '<button class="btn tool" data-act="tree-scope">' + esc(sigCap(sigTool(g.rig.skin, 'scope', g.T.B[b].parts[i]))) + ' · ' + plural(treeCost(g, b, i, 'scope'), 'test', 'tests') + '</button>';
}
// The words authored for a board: board.manual = { system, parts: { index: text } }, read defensively.
function treeManExtra(bd) {
  var m = bd && bd.manual, out = { system: '', parts: {} };
  if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
  out.system = sigText(m.system, 1500);
  if (m.parts && typeof m.parts === 'object' && !Array.isArray(m.parts)) Object.keys(m.parts).forEach(function (id) { if (!badKey(id) && typeof m.parts[id] === 'string') out.parts[id] = sigText(m.parts[id], 600); });
  return out;
}
// About this part: what it is, what it is for here, how it behaves, how it can fail. Never whether it is the one.
function treeAboutHTML(g, b, i) {
  var T = g.T, bd = T.B[b], p = bd.parts[i], sk = g.rig.skin, X = treeManExtra(bd), here = sigOwn(X.parts, String(i));
  var h = '<section class="sig-info" aria-label="About ' + esc(p.n) + '"><div class="tray-head"><h3>About ' + esc(p.n) + '</h3><button class="btn small quiet" data-act="tree-info">Close</button></div>';
  if (p.t === 'box') {
    var cb = T.B[p.b], cx = treeManExtra(cb), sw = T.bill.swapBox[p.b];
    h += '<p class="sig-info-k">What it is</p><p>A unit with its own board inside. From out here you can read what goes in and what comes out at its ports. Swapping the whole unit is fast and certain if the fault is inside it, but it costs far more than one part, and you learn nothing about what failed.</p>';
    if (cx.system || cb.line) h += '<p class="sig-info-k">In this system</p><p>' + esc(cx.system || cb.line) + '</p>';
    h += '<p class="sig-info-k">What it costs</p><p>Looking inside the first time: 1 test and ' + T.bill.enter[p.b] + ' minutes. A new one: ' + sigMoney(sw.usd) + ' in parts and ' + sw.min + ' minutes to fit.</p>';
    return h + '</section>';
  }
  var real = sigInfoText(sk, p.t, p, g.T.B[b].parts);
  if (real) h += '<p class="sig-info-k">What it is</p><p>' + esc(real) + '</p>';
  if (here) h += '<p class="sig-info-k">In this system</p><p>' + esc(here) + '</p>';
  h += '<p class="sig-info-k">How it behaves</p><p>' + esc(sigTypeLineFor(sk, p.t, p)) + '</p>' +
    '<p class="sig-info-k">Healthy reading</p><p>The healthy reading at every test point is in the manual. Comparing is your job.</p>' +
    (g.manual ? '' : '<p><button class="btn small" data-act="tree-manual">Open the manual page</button></p>');
  h += '<p class="sig-info-k">How it can fail</p><ul class="sig-fails">' + KS.modesFor(p.t, treeModeRig(g), (p.i || []).length).map(function (m) { return '<li><b>' + esc(sigModeName(sk, m, p)) + '.</b> ' + esc(sigModeLineFor(sk, m, p)) + '</li>'; }).join('') + '</ul>';
  if (p.s) h += '<p class="muted">Sealed: it cannot be measured, so test the points around it.</p>';
  else if (p.b) h += '<p class="muted">Buried: hard to reach, so each tool costs one more test here.</p>';
  return h + '</section>';
}
function treeSpares(g) { var left = KS.MAX_WRONG - g.G.wrong; return left === 1 ? 'your last spare.' : 'one of your ' + left + ' spares.'; }
function treeSwapConfirm(name, pen, sw, g) {
  return '<div class="confirm" data-dismissible="tree-swap-no"><div><p>Swap <b>' + esc(name) + '</b>? It counts as ' + pen + ' tests, and adds ' + sigMoney(sw.usd) + ' in parts and ' + sw.min + ' minutes to the bill. If the fault is outside it, it is a wrong fix: ' +
    KS.WRONG_COST + ' tests instead, the new one is still charged, and it uses ' + treeSpares(g) + '</p>' +
    '<div class="actions"><button class="btn tool" data-act="tree-swap-yes">Yes, swap it</button><button class="btn" data-act="tree-swap-no">Not yet</button></div></div></div>';
}
// The question takes the whole panel, as on the bench (sigTrayHTML).
function treeSwapAsk(name, pen, sw, g) { return '<section class="tray live asks"><div class="tray-head"><h2>' + esc(name) + '</h2></div>' + treeSwapConfirm(name, pen, sw, g) + '</section>'; }
function treeTrayHTML(g) {
  var G = g.G, T = g.T, b = G.cur, bd = T.B[b], P = bd.parts, M = bd.modules || [], sel = treeSel(g), sk = g.rig.skin, W = sigW(sk), R = treeReadMap(g, b), S = treeSuspects(g), h;
  var pen = KL.LEVEL_SWAP[T.depth[b] - 1];
  var coachLine = g.coach ? '<p class="tip sig-coachline">' + plural(G.H.length, 'possible cause still fits', 'possible causes still fit') + ', on ' + plural(Object.keys(S.nodes).length, 'part', 'parts') + '. Dimmed parts and units are ruled out.</p>' : '';
  if (!sel) {
    return '<section class="tray"><p class="eyebrow">Bench</p><h2>Pick a part, a port or a unit</h2>' + coachLine +
      '<p>' + sigCap(W.outs) + ' are free to look at, and show roughly what they are getting. ' + esc(sigCap(sigToolWords({ skin: sk, parts: P }, 'meter'))) + ': the level at one point. ' + esc(sigCap(sigToolWords({ skin: sk, parts: P }, 'scope'))) + ': the level and the pattern. Compare what you read with the manual. Nothing here tells you what is wrong.</p>' +
      '<p>A unit has its own board inside. Read its ports first, and look inside when they point there. What you read outside is still there when you go in.</p>' +
      '<div class="actions"><button class="btn quiet" data-act="tree-hint">Hint · 1 test</button><button class="btn" data-act="tree-manual">' + (g.manual ? 'Close the manual' : 'Manual') + '</button></div></section>';
  }
  if (sel.k === 'm') {
    var m = M[sel.i], isOpen = (G.opn[b] >> sel.i) & 1, ports = Object.keys(T.mports[b][sel.i]).map(function (q) { return esc(P[q].n); }), msw = T.bill.swapMod[b][sel.i];
    h = '<section class="tray live"><div class="tray-head"><h2>' + esc(m.name) + '</h2><span class="chip">Module</span><span class="chip">' + (isOpen ? 'Open' : 'Closed') + '</span></div>' + treeHintTip(g, sel) +
      (m.line ? '<p>' + esc(m.line) + '</p>' : '') + '<p class="reading">' + (isOpen ? 'The cover is off. Every part inside can be measured and fixed.' : ports.length ? 'With the cover on you can test: ' + ports.join(', ') + '.' : 'Nothing in it can be tested with the cover on.') + '</p>';
    if (g.swapArm) return treeSwapAsk(m.name, pen, msw, g);
    h += '<div class="actions">';
    if (!isOpen) h += '<button class="btn tool" data-act="tree-open">Open the cover · 1 test<span class="sig-price"> · ' + T.bill.open[b][sel.i] + ' min</span></button>';
    h += '<button class="btn" data-act="tree-swap">Swap the module · counts as ' + pen + '<span class="sig-price"> · ' + sigMoney(msw.usd) + '</span></button></div>' +
      '<p class="muted">A new module fixes the system if the fault is inside it, but you will not know which part it was.</p>';
    return h + '</section>';
  }
  var i = sel.i, p = P[i], n = T.nodeOf[b][i], mi = T.modOf[b][i], bh = treeBehind(g, b, i);
  var about = g.info ? treeAboutHTML(g, b, i) : '<p class="sig-about"><button class="link" data-act="tree-info">About this ' + (p.t === 'box' ? 'unit' : 'part') + '</button></p>';
  if (p.t === 'box') {
    var cb = T.B[p.b], opened = treeVisited(g, p.b), bsw = T.bill.swapBox[p.b], portNames = [], feeds = (p.i || []).map(function (q) { return esc(P[q].n); });
    P.forEach(function (q) { if (q.t === 'port' && q.i[0] === i) portNames.push(esc(q.n)); });
    h = '<section class="tray live"><div class="tray-head"><h2>' + esc(p.n) + '</h2><span class="chip">Unit</span><span class="chip">' + (opened ? 'Opened' : 'Not opened') + '</span></div>' + treeHintTip(g, sel) +
      (cb.line ? '<p>' + esc(cb.line) + '</p>' : '') +
      '<p class="reading">' + (feeds.length ? 'Fed by ' + sigAnd(feeds) + '. ' : '') + (portNames.length ? 'You can test what leaves it on this board: ' + sigAnd(portNames) + '.' : 'Nothing that leaves it can be tested on this board.') + '</p>' + about;
    if (g.swapArm) return treeSwapAsk(p.n, pen, bsw, g);
    h += '<div class="actions">';
    if (KL.canEnter(G, i, b)) h += '<button class="btn tool" data-act="tree-enter">Look inside' + (opened ? ' · free' : ' · 1 test<span class="sig-price"> · ' + T.bill.enter[p.b] + ' min</span>') + '</button>';
    else if (mi >= 0) h += '<button class="btn" data-act="tree-open">Open ' + esc(M[mi].name) + ' · 1 test</button>';
    h += '<button class="btn" data-act="tree-swap">Swap the unit · counts as ' + pen + '<span class="sig-price"> · ' + sigMoney(bsw.usd) + '</span></button></div>' +
      '<p class="muted">' + (opened ? 'You have been inside. Going back in is free.' : 'Read its ports before you look inside. A new unit fixes the system if the fault is inside it, but you will not know which part it was.') + '</p>';
    if (g.coach) h += treeBoxSuspect(g, S, p.b) ? '<div class="status sus"><p>Something inside is still a suspect</p></div>' : '<div class="status clr"><p>Everything inside is ruled out</p></div>';
    return h + '</section>';
  }
  if (p.t === 'port' || p.t === 'in') {
    var boxName = p.t === 'port' ? P[p.i[0]].n : '', other = bh ? T.B[bh.b].parts[bh.p].n : '';
    h = '<section class="tray live"><div class="tray-head"><h2>' + esc(p.n) + '</h2><span class="chip">' + (p.t === 'port' ? 'Port' : 'Input') + '</span>' + (boxName ? '<span class="chip">' + esc(boxName) + '</span>' : '') + '</div>' + treeHintTip(g, sel) +
      '<p>' + (p.t === 'port' ? 'One output of ' + esc(boxName) + (other ? ': what ' + esc(other) + ' inside it gives.' : '.')
        : 'What comes into ' + esc(treeBName(g, b)) + (bh ? ' from ' + esc(treeBName(g, bh.b)) + ': the output of ' + esc(other) + '.' : '.')) + '</p>' +
      treeReadingHTML(g, b, i, R) + treeKnownGood(g, b, i, R) + treeMeansHTML(g, b, i, R) + '<div class="actions">' + treeToolButtons(g, b, i, R) + '</div>' +
      '<p class="muted">' + (p.t === 'port' ? 'A port is a test point on the outside of a unit. To fix what is behind it, look inside ' + esc(boxName) + '.'
        : bh ? 'It is the same point as ' + esc(other) + ' on ' + esc(treeBName(g, bh.b)) + ': a reading taken there shows here too. To fix that part, go up.' : '') + '</p>';
    return h + '</section>';
  }
  // A part already fixed in vain is known healthy: fixing it again would only spend another spare.
  var triedFix = G.steps.some(function (s) { return s.k === 'fix' && !s.ok && s.b === b && s.p === i; });
  var fixable = KL.canFix(G, i, b) && !triedFix, isSw = p.t === 'switch' && n >= 0, modes = KS.modesFor(p.t, treeModeRig(g), (p.i || []).length);
  h = '<section class="tray live"><div class="tray-head"><h2>' + esc(p.n) + '</h2><span class="chip">' + esc(sigTypeName(sk, p.t, p)) + '</span>' +
    (p.s ? '<span class="chip">Sealed</span>' : p.b ? '<span class="chip">Buried</span>' : '') + (mi >= 0 ? '<span class="chip">' + esc(M[mi].name) + '</span>' : '') + '</div>' + treeHintTip(g, sel) +
    '<p>' + esc(sigTypeLineFor(sk, p.t, p)) + '</p>' + treeReadingHTML(g, b, i, R) + treeKnownGood(g, b, i, R) + treeMeansHTML(g, b, i, R) + about;
  // While the fault is being named, the choice is a sheet over the screen (treeFixSheetHTML), not a list in the tray.
  h += '<div class="actions">' + treeToolButtons(g, b, i, R);
  if (isSw) h += '<button class="btn tool" data-act="tree-flip">Switch it ' + treeOnOff(!((G.cfg >> T.swBit[n]) & 1)) + ' · 1 test</button>';
  if (fixable) h += '<button class="btn" data-act="tree-fix">Fix this part<span class="sig-price"> · ' + sigMoney(T.bill.fix[n].usd) + '</span></button>';
  else if (mi >= 0 && !((G.opn[b] >> mi) & 1)) h += '<button class="btn" data-act="tree-open">Open ' + esc(M[mi].name) + ' · 1 test</button>';
  h += '</div>';
  if (triedFix) h += '<p class="muted">You already replaced this part, and it was not the fault. It is healthy.</p>';
  else if (!fixable && mi >= 0) h += '<p class="muted">It sits inside ' + esc(M[mi].name) + ', which is closed. Open the cover to fix a part in it, or swap the whole module.</p>';
  if (g.coach) h += S.nodes[n] ? '<div class="status sus"><p>Still a suspect</p></div>' : '<div class="status clr"><p>Ruled out by your readings</p></div>';
  return h + '</section>';
}

// Naming the fault: a sheet over the screen, as on a flat job (sigFixSheetHTML). Closes three ways, never committing.
function treeFixSheetHTML(g) {
  var G = g.G, sel = treeSel(g), b = G.cur;
  if (!g.fixing || !sel || sel.k !== 'p' || !treeLive()) return '';
  var i = sel.i, p = g.T.B[b].parts[i], sk = g.rig.skin;
  var triedFix = G.steps.some(function (s) { return s.k === 'fix' && !s.ok && s.b === b && s.p === i; });
  if (!p || !KL.canFix(G, i, b) || triedFix) return '';
  // Once a fault is picked, the choices shrink to their names so the confirm fits under them on a small phone.
  var h = '<div class="sig-modes' + (g.mode >= 0 ? ' picked' : '') + '" role="group" aria-label="What is wrong with it">';
  KS.modesFor(p.t, treeModeRig(g), (p.i || []).length).forEach(function (m2) {
    h += '<button class="btn sig-mode' + (g.mode === m2 ? ' on' : '') + '" data-act="tree-mode" data-mode="' + m2 + '" aria-pressed="' + (g.mode === m2 ? 'true' : 'false') + '"><b>' + esc(sigModeName(sk, m2, p)) + '</b><span>' + esc(sigModeLineFor(sk, m2, p)) + '</span></button>';
  });
  h += '</div>';
  if (g.mode >= 0) {
    h += '<div class="confirm"><div><p>Fix <b>' + esc(p.n) + '</b> as <b>' + esc(sigModeName(sk, g.mode, p).toLowerCase()) + '</b>? If it is the wrong part, that costs ' + KS.WRONG_COST + ' tests and ' + treeSpares(g) + '</p>' +
      '<div class="actions"><button class="btn tool" data-act="tree-fix-yes">Yes, fix it</button><button class="btn" data-act="tree-fix-no">Not yet</button></div></div></div>';
  } else h += '<p class="muted sig-fix-pick">Pick what is wrong with it. You confirm next.</p>';
  return fitSheet('tree-fix-no', 'What is wrong with ' + esc(p.n) + '?', h, 'sig-fix-sheet');
}

/* ---------- the log ---------- */
function treeOn(g, b) { return ' <span class="muted">on ' + esc(treeBName(g, b)) + '</span>'; }
function treeActText(g, a) {
  var T = g.T, b = a.b === undefined || a.b === null ? treeCur(g) : a.b, bd = T.B[b], P = bd.parts, sk = g.rig.skin;
  if (a.k === 'enter') return 'look inside ' + esc(P[a.box].n);
  if (a.k === 'up') return 'go up';
  if (a.k === 'open') return 'open the cover of ' + esc(bd.modules[a.m].name) + treeOn(g, b);
  if (a.k === 'swap') return 'swap ' + esc(a.box !== undefined && a.box !== null ? P[a.box].n : bd.modules[a.m].name);
  if (a.k === 'flip') return 'flip ' + esc(P[a.p].n);
  if (a.k === 'fix') return 'fix ' + esc(P[a.p].n) + ' (' + esc(sigModeName(sk, a.mode, P[a.p]).toLowerCase()) + ')';
  return esc(sigTool(sk, a.k, P[a.p])) + ' on ' + esc(P[a.p].n) + treeOn(g, b);
}
// How much a step told you: by how far it cut the hypotheses.
function treeGrade(s) {
  if (s.before === undefined || s.after === undefined) return 'none';
  if (s.after < s.before) { var cut = (s.before - s.after) / s.before; return cut >= 0.5 ? 'sharp' : cut >= 0.25 ? 'solid' : 'soft'; }
  if (s.k === 'flip' || s.k === 'open' || s.k === 'enter') return 'setup';
  return s.before <= 1 ? 'extra' : 'none';
}
// The grade as the log and the share text word it. One cause was left before a flip: the proof was already there, and
// a flip brings no part within reach (a cover opened or a first look inside still may, so those stay a setup).
// treeGrade itself is left as it was: the skills earned (frGains, src/ext/framing.js) are counted from it.
function treeGradeShown(s) {
  var q = treeGrade(s);
  return q === 'setup' && s.k === 'flip' && s.before <= 1 ? 'extra' : q;
}
function treeStepText(g, s) {
  var T = g.T, sk = g.rig.skin, bd = s.b !== undefined ? T.B[s.b] : null, P = bd ? bd.parts : [], nm = s.p !== undefined && P[s.p] ? '<b>' + esc(P[s.p].n) + '</b>' : '';
  var cost = s.c > (s.k === 'scope' ? KS.SCOPE_COST : 1) ? ' for ' + s.c + ' tests' : '', tgt;
  switch (s.k) {
    case 'meter': return esc(sigCap(sigTool(sk, 'meter', P[s.p]))) + ' on ' + nm + treeOn(g, s.b) + cost + ': ' + sigWords('meter', s.val, sk, P[s.p]) + '.';
    case 'scope': return esc(sigCap(sigTool(sk, 'scope', P[s.p]))) + ' on ' + nm + treeOn(g, s.b) + cost + ': ' + sigWords('scope', s.val, sk, P[s.p]) + '.';
    case 'flip': return 'Switched ' + nm + ' ' + treeOnOff(s.on) + '.';
    case 'open': return 'Opened <b>' + esc(bd.modules[s.m].name) + '</b>' + treeOn(g, s.b) + '.';
    case 'enter': return 'Looked inside <b>' + esc(P[s.box].n) + '</b>.';
    case 'hint': return s.a ? 'Bought a hint: ' + treeActText(g, s.a) + '.' : 'Asked for a hint. Your readings already point to one fault.';
    case 'swap':
      tgt = s.box !== undefined ? P[s.box].n : bd.modules[s.m].name;
      return 'Swapped <b>' + esc(tgt) + '</b>. ' + (s.ok ? 'The system works again.' : 'The fault is not in it. +' + KS.WRONG_COST + ' tests.');
    case 'fix':
      var mw = esc(sigModeName(sk, s.mode, P[s.p]).toLowerCase());
      if (!s.ok) return 'Fixed ' + nm + ' (' + mw + '), but it was not broken. +' + KS.WRONG_COST + ' tests.';
      if (!s.rightMode) return 'Fixed ' + nm + ' (' + mw + '). Right part, but it ' + esc(sigModePastFor(sk, s.trueMode, P[s.p])) + '.';
      return 'Fixed ' + nm + ' (' + mw + '). ' + (s.verdict === 'proven' ? 'It was the only explanation left.' : 'Other explanations still fit.');
  }
  return '';
}
// Free moves between boards are not steps worth a line: only what cost something or told you something is listed.
function treeLogSteps(g) { return g.G.steps.filter(function (s) { return s.k !== 'up' && !(s.k === 'enter' && s.free); }); }
function treeLogHTML(g, review) {
  var G = g.G, show = review || g.coach, W = sigW(g.rig.skin), h = '<ol class="steps">', n = 0;
  h += '<li><span class="n">0</span><span>' + (show ? 'At the start: <b>' + G.hyps0 + '</b> possible faults could explain what the ' + W.outs + ' show.'
    : 'The job is on the bench. ' + sigCap(W.outs) + ' show what they are getting. Compare them with the manual before you spend a test.') + '</span><span></span></li>';
  treeLogSteps(g).forEach(function (s) {
    var tag = '', sub = '';
    if (show) {
      if (s.k === 'fix') tag = !s.ok ? '<span class="q miss">Wrong part</span>' : !s.rightMode ? '<span class="q miss">Wrong diagnosis</span>' : '<span class="q ' + (s.verdict === 'proven' ? 'sharp' : 'soft') + '">' + esc(SIG_VERDICT[s.verdict] || '') + '</span>';
      else if (s.k === 'swap') tag = s.ok ? '<span class="q soft">Swapped</span>' : '<span class="q miss">' + (s.box !== undefined ? 'Wrong unit' : 'Wrong module') + '</span>';
      else if (s.k === 'hint') tag = '<span class="q soft">Hint</span>';
      else {
        var q = treeGradeShown(s);
        tag = '<span class="q ' + q + '">' + QLABEL[q] + '</span>';
        sub = 'Possible causes ' + s.before + ' → ' + s.after + '.';
        if (q === 'none') sub += ' Every fault still possible gives this same reading, so it could not tell them apart.';
        if (q === 'extra') sub += ' You already had proof before this test.';
        if (q === 'setup') sub += ' No news by itself, but it opened a better test.';
        if ((q === 'none' || q === 'soft') && s.best && review) sub += ' Sharper: ' + treeActText(g, s.best) + '.';
      }
    }
    h += '<li><span class="n">' + (++n) + '</span><span>' + treeStepText(g, s) + '</span>' + (tag || '<span></span>') + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</li>';
  });
  return h + '</ol>';
}

/* ---------- the result ---------- */
// The verdict in words. A swap that fixed the job says what was swapped: a unit (a board inside) or a module (a cover).
function treeVerdictWord(g) {
  var G = g.G, S = G.steps || [], i;
  if (G.verdict === 'repaired') for (i = S.length - 1; i >= 0; i--) if (S[i].k === 'swap' && S[i].ok) return S[i].box !== undefined ? 'Unit swapped' : SIG_VERDICT.repaired;
  return SIG_VERDICT[G.verdict] || SIG_VERDICT.failed;
}
function treeShare(g) {
  var G = g.G, st = frStars(g), sq = '';
  treeLogSteps(g).forEach(function (s) {
    if (s.k === 'fix') sq += s.ok ? (s.verdict === 'proven' ? '✅' : '🎲') : '❌';
    else if (s.k === 'swap') sq += s.ok ? '🔁' : '❌';
    else if (s.k === 'hint') sq += '💡';
    else if (s.k === 'enter') sq += '🔽';
    else sq += { sharp: '🟩', solid: '🟨', soft: '🟧', setup: '🟦', none: '⬜', extra: '⬜' }[treeGradeShown(s)] || '⬜';
  });
  return 'Kaput: ' + g.rig.title + '\n' + treeVerdictWord(g).toUpperCase() + ' ' + '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) + '  ' + KL.score(G) + ' vs par ' + g.par +
    (g.coached ? '' : '  (no coach)') + '\n' + sq;
}
function treeFinish(g) {
  if (g.recorded || !treeOver(g)) return;
  g.recorded = true;
  var G = g.G, s = g.src || {}, d = sigData();
  var res = { stars: KL.stars(G, g.par), total: KL.score(G), par: g.par, verdict: G.verdict || 'failed', share: '', cm: 0, cr: 0, mark: 0 };
  // The customer's question, the skills and the field manual (src/ext/framing.js): the third star may wait.
  if (typeof frOnFinish === 'function') { try { frOnFinish(g, res); } catch (e) { /* framing must never block a result */ } }
  g.recRes = JSON.parse(JSON.stringify(res));
  d.played++;
  if (G.solved) d.solved++;
  if (G.verdict === 'proven') d.proven++;
  if (s.kind === 'job' && !badKey(String(s.id))) {
    var prev = sigGet(d.jobs, s.id);
    if (better(prev, res)) {
      if (prev && prev.mark) res.mark = 1;
      // A proof replaces a result without one whatever its stars: the stars already held for the job stay (as sigFinish).
      var keep = res;
      if (prev && typeof prev.stars === 'number' && prev.stars > res.stars && prev.stars <= 3) { keep = JSON.parse(JSON.stringify(res)); keep.stars = prev.stars; }
      d.jobs[s.id] = keep;
    }
  }
  save.x.signal = d;
  save.log.push({ k: 'service', id: String(sigKind(s).logId ? sigKind(s).logId(g) : s.kind === 'job' ? s.id : g.rig.title), at: Date.now(), s: G.solved ? 1 : 0, p: G.verdict === 'proven' ? 1 : 0, c: res.total, par: g.par, st: res.stars,
    co: g.coached ? 1 : 0, h: G.hints || 0 });
  if (save.log.length > 400) save.log = save.log.slice(-400);
  g.recLog = save.log.length - 1; g.recAt = save.log[g.recLog].at;
  // A job made by players (src/ext/svc-players.js) also goes on the shared record.
  if (s.kind === 'player' && typeof plyFinish === 'function') { try { plyFinish(g, res); } catch (e) { /* a feature must never block a result */ } }
  persist();
  sigAchHook('finish', g);
}
// What was broken, in words, where it sits, and what it did to the loads and gauges of the top board.
function treeBrokenHTML(g) {
  var T = g.T, c = g.cul, sk = g.rig.skin;
  if (!c) return '<h2>Nothing was wrong.</h2>';
  var P = T.B[c.b].parts, mode = KS.MODES[c.mode], t = sigSubject({ skin: sk, parts: P }, P[c.p].n, { written: !!frFieldJob(g), cap: true }) + ' ' + esc(sigCulpritPast(g, mode, P[c.p]));
  if (mode === 'short') { var f = (P[c.p].i || [])[0]; t += ', dragging ' + (f >= 0 && P[f] ? esc(P[f].n) : 'its feed') + ' down'; }
  var sig = T.hyps[T.trueH].sig, base = T.cfg0 * T.nN, sym = [];
  T.freeOf[0].forEach(function (n) {
    var a = KS.coarse(sig[base + n]), h = KS.coarse(T.healthy[base + n]);
    if (a !== h) sym.push(esc(T.nodes[n].part.n) + ' showed ' + sigWords('free', a, sk, T.nodes[n].part) + '. With nothing wrong: ' + sigWords('free', h, sk, T.nodes[n].part));
  });
  return '<h2>' + t + '.</h2><p class="sig-faultline"><b>' + esc(sigModeName(sk, mode, P[c.p])) + '.</b> ' + esc(sigModeLineFor(sk, mode, P[c.p])) + '</p>' +
    '<p>' + (sym.length ? sym.join('. ') + '. ' : '') + 'It sits in ' + esc(treePathText(g, c.b)) + '.</p>';
}
// After the job: what the fault changed on its way through the system.
function treeWhyHTML(g) {
  var T = g.T, c = g.cul;
  if (!c || T.trueH < 0) return '';
  var sig = T.hyps[T.trueH].sig, base = T.cfg0 * T.nN, cn = T.nodeOf[c.b][c.p], changed = [];
  for (var n = 0; n < T.nN; n++) if (n !== cn && sig[base + n] !== T.healthy[base + n]) changed.push(esc(T.nodes[n].part.n));
  if (!changed.length) return '';
  var name = '<b>' + esc(T.B[c.b].parts[c.p].n) + '</b>', more = changed.length > 8 ? ' and ' + (changed.length - 8) + ' more' : '';
  return '<section class="sig-why"><h3>What else it affected</h3><p>' + (KS.MODES[c.mode] === 'short' ? name + ' dragged down the line that feeds it, and everything else on that line: '
    : name + ' was the only bad part. These read wrong because of it: ') + (more ? changed.slice(0, 8).join(', ') + more : sigAnd(changed)) + '.</p></section>';
}
function treeBillHTML(g) {
  var G = g.G, T = g.T, b = G.bill, pb = g.parBill, sw = g.swapBill, labor = b.total - b.usd, f = sigFace(g);
  var h = '<section class="sig-bill" aria-label="The bill"><div class="sig-bill-head"><span class="sig-face" aria-hidden="true">' + f.face + '</span><div><b>' + f.word + '</b><p class="muted">' + esc(f.line) + '</p></div></div>' +
    '<table class="sig-bill-t"><tbody>' +
    '<tr><td>Labor · ' + sigMins(b.min) + ' at ' + sigMoney(T.bill.rate) + ' an hour</td><td>' + sigMoney(labor) + '</td></tr>' +
    '<tr><td>Parts</td><td>' + sigMoney(b.usd) + '</td></tr>' +
    '<tr class="sum"><td>Total</td><td>' + sigMoney(b.total) + '</td></tr>';
  if (pb) h += '<tr class="par"><td>Par bill: the cheapest that guarantees proof</td><td>' + sigMoney(pb.total) + '</td></tr>';
  var last = sw && sw.line && sw.line.length ? sw.line[sw.line.length - 1] : null;
  if (last && last.k === 'swap') h += '<tr class="par"><td>Swapping ' + esc(last.box !== undefined ? T.B[last.b].parts[last.box].n : T.B[last.b].modules[last.m].name) + ' instead</td><td>' + sigMoney(sw.total) + '</td></tr>';
  return h + '</tbody></table></section>';
}
// The par line without a switch flipped and flipped straight back.
function treeCleanLine(g) {
  var line = g.line.slice(), changed = true, i;
  while (changed) {
    changed = false;
    for (i = 0; i + 1 < line.length && !changed; i++) if (line[i].k === 'flip' && line[i + 1].k === 'flip' && line[i].b === line[i + 1].b && line[i].p === line[i + 1].p) { line.splice(i, 2); changed = true; }
  }
  return line;
}
function treeResultHTML(g) {
  var G = g.G, st = frStars(g), v = G.verdict || 'failed', last = G.steps[G.steps.length - 1] || {};
  var cls = v === 'proven' ? 'proven' : v === 'failed' || v === 'misdiagnosed' ? 'bust' : 'hunch';
  var h = '<section class="result sig-result"><div class="result-top"><div class="stamp ' + cls + (g.stamped ? '' : ' in') + '">' + esc(treeVerdictWord(g)) + '</div>';
  g.stamped = true;
  if (G.solved) h += '<p class="stars" role="img" aria-label="' + st + ' of 3 stars">' + fxStarStr(st) + '</p>';
  // The customer asks first; nothing about the fault shows until the answer (src/ext/framing.js).
  if (frAsking(g)) return h + '</div>' + frAskHTML(g) + '</section>';
  var br = treeBrokenHTML(g), cut = br.indexOf('</h2>') + 5, lead = br.slice(cut), say;
  h += '</div>' + br.slice(0, cut) + frAfterHTML(g) + (typeof earnWhy === 'function' ? earnWhy(g) : '');
  if (v === 'proven') say = '<p>When you fixed it, no other fault still fit what you had measured. That is proof.</p>';
  else if (v === 'hunch') say = '<p>Right part, right fault. But ' + plural(Math.max(1, (last.before || 2) - 1), 'other explanation', 'other explanations') + ' still fit when you made the call. You guessed well. You did not know.</p>';
  else if (v === 'misdiagnosed') say = '<p>You found the right part but named the wrong fault. The system works again, but the diagnosis on the ticket is wrong.</p>';
  else if (v === 'repaired') say = '<p>The new one fixed it. You never found out which part failed, and the swap counts as ' + (G.swapCost || KS.SWAP_PENALTY) + ' tests.</p>';
  else say = '<p>Three wrong fixes and the spares are gone. The review shows what each reading was telling you.</p>';
  var fc = sigFace(g);
  h += '<p class="sig-billline">Bill <b>' + sigMoney(G.bill.total) + '</b>' + (g.parBill ? ' · par bill ' + sigMoney(g.parBill.total) : '') + ' · ' + fc.face + ' ' + esc(fc.word) + '</p>';
  var more = treeWhyHTML(g) + '<dl class="score"><div><dt>Tests</dt><dd>' + G.tests + '</dd></div><div><dt>Wrong fixes</dt><dd>' + G.wrong + '</dd></div><div><dt>Total</dt><dd>' + KL.score(G) + '</dd></div><div><dt>Par</dt><dd>' + g.par + '</dd></div></dl>' + treeBillHTML(g);
  var fix = g.cul ? treeActText(g, { k: 'fix', b: g.cul.b, p: g.cul.p, mode: g.cul.mode }) : '', line = treeCleanLine(g);
  more += '<p class="muted sig-perfect">The shortest sure way to solve this job: ' + (line.length ? line.map(function (a) { return treeActText(g, a); }).join(', then ') + ', then ' + fix : fix + ' straight away') +
    '. Par is the number of tests that is always enough to be sure, whatever the readings turn out to be' + (g.parKind === 'exact' ? '' : g.parKind === 'level' ? ', looking inside one unit at a time' : ', as a careful player would') + '.</p>';
  if (typeof earnHTML === 'function') h += earnHTML(g);
  h += '<div class="actions">' + (g.src && g.src.kind === 'player' && typeof plyVoteHTML === 'function' ? plyVoteHTML(g) : '') +
    (typeof sigNextButton === 'function' ? sigNextButton(g.src) : '') + frCardButton(g) + '<button class="btn" data-act="tree-share">Share result</button><button class="btn" data-act="tree-again">Run it again</button>' +
    (g.cul && g.view !== g.cul.b ? '<button class="btn" data-act="tree-show">Show where it was</button>' : '') +
    '<button class="btn" data-act="tree-manual">Manual</button><button class="btn quiet" data-act="tree-leave">Leave</button></div>' +
    (g.src && g.src.kind === 'player' && typeof plyNoteHTML === 'function' ? plyNoteHTML(g) || '' : '') + (typeof sigSetDoneNote === 'function' ? sigSetDoneNote(g.src) : '');
  h += '<p class="sig-more"><button class="btn small" data-act="tree-details">Details</button></p>';
  h += sigClosedSheet(fitSheet('tree-details-close', 'Details', sigDetailPages(g, say + lead, sigMoveHTML(g), more), 'sig-details-sheet'), g.details) + frCardSheet(g);
  return h + '</section>';
}

/* ---------- the manual: one page per board ---------- */
function treeSwitchLine(g, cfg) {
  var T = g.T;
  if (!T.sw.length) return 'This system has no switches.';
  return 'Switch setting: ' + T.sw.map(function (n) { return esc(T.nodes[n].part.n) + ' ' + treeOnOff((cfg >> T.swBit[n]) & 1); }).join(', ') + '.';
}
// Every board as a button, indented by level: the manual covers the whole machine, opened or not.
function treePagesHTML(g, cur, act) {
  var T = g.T, h = '<div class="tree-pages" role="group" aria-label="Pages">';
  (function walk(b, d) {
    h += '<button class="btn small tree-page d' + d + '" data-act="' + act + '" data-b="' + b + '"' + (b === cur ? ' aria-current="page"' : '') + '>' + esc(treeBName(g, b)) + '</button>';
    T.kids[b].forEach(function (c) { walk(c, d + 1); });
  })(0, 1);
  return h + '</div>';
}
// The deep system manual, one board at a time, in pages like the flat manual (SIG_MAN_PAGED): a board picker, then a
// tab each for How it works, Units, Parts (one part at a time) and Test points (SIG_MAN_ROWS rows at a time).
function treeManState(g) { if (!g.tman || typeof g.tman !== 'object') g.tman = { tab: 'overview', part: 0, tp: 0 }; return g.tman; }
function treeBoardPick(g, cur) {
  var T = g.T, h = '<label class="fm-pick tree-man-pick" for="tree-man-b"><span>Board</span><select id="tree-man-b">';
  (function walk(b, d) {
    h += '<option value="' + b + '"' + (b === cur ? ' selected' : '') + '>' + new Array(d).join(' ') + esc(treeBName(g, b)) + '</option>';
    T.kids[b].forEach(function (c) { walk(c, d + 1); });
  })(0, 1);
  return h + '</select></label>';
}
function treeManualHTML(g, b) {
  var T = g.T, sk = g.rig.skin, W = sigW(sk), bd = T.B[b], P = bd.parts, M = bd.modules || [], man = KL.manual(T, b), ex = KL.expected(T, b), X = treeManExtra(bd), cfg = g.G.cfg;
  var ST = SIG_MAN_PAGED ? treeManState(g) : null, pages = [];
  function sec(title, body, cls) { return '<section class="section sig-man ' + (cls || '') + '"><h3>' + title + '</h3>' + body + '</section>'; }
  function page(id, label, html) { pages.push({ id: id, label: label, html: html }); }
  // Paged, the board's summary opens How it works rather than sitting above every page.
  var lede = bd.line ? '<p class="lede">' + esc(bd.line) + '</p>' : '';
  var head = (ST ? treeBoardPick(g, b) : treePagesHTML(g, b, 'tree-man')) +
    '<section class="section sig-man tree-man-head"><p class="eyebrow">' + esc(treePathText(g, b)) + '</p>' + (ST ? '' : lede) + '</section>';
  // How it works: the authored text, then what comes in and what goes out.
  var how = X.system && X.system !== bd.line ? '<p>' + esc(X.system) + '</p>' : '';
  var insL = [], outsL = [];
  P.forEach(function (p, q) {
    var bh = treeBehind(g, b, q);
    if (p.t === 'in' && bh) insL.push('<li><b>' + esc(p.n) + '</b> comes from ' + esc(T.B[bh.b].parts[bh.p].n) + ' on ' + esc(treeBName(g, bh.b)) + '.</li>');
  });
  if (b > 0) {
    var pb = T.parent[b], PP = T.B[pb].parts;
    (bd.outs || []).forEach(function (o, k) {
      var port = '';
      PP.forEach(function (q) { if (q.t === 'port' && q.i[0] === T.boxAt[b] && q.k === k) port = q.n; });
      outsL.push('<li><b>' + esc(P[o].n) + '</b> goes out' + (port ? ' as ' + esc(port) + ' on ' + esc(treeBName(g, pb)) : '') + '.</li>');
    });
  }
  // What comes in, what goes out and the switches as delivered: on a page of its own when the manual is paged, so
  // How it works stays short enough for a phone.
  var links = '';
  if (insL.length) links += '<p class="muted">Comes in:</p><ul class="sig-fails">' + insL.join('') + '</ul>';
  if (outsL.length) links += '<p class="muted">Goes out:</p><ul class="sig-fails">' + outsL.join('') + '</ul>';
  links += '<p>' + treeSwitchLine(g, T.cfg0).replace('Switch setting:', 'As delivered, the switches are set:') + '</p>';
  if (ST) {
    page('overview', 'How it works', sec('How it works', lede + how, 'sig-man-theory'));
    page('notes', 'Connections', sec('Connections', links, 'sig-man-theory'));
  } else page('overview', 'How it works', sec('How it works', how + links, 'sig-man-theory'));
  // Units on this board, each with its own page.
  var units = '', unitList = man.parts.filter(function (q) { return !!q.box; }), ui = ST && ST.unit >= 0 && ST.unit < unitList.length ? ST.unit : 0;
  if (ST && unitList.length > 1) units += '<div class="man-chips" role="group" aria-label="Units">' + unitList.map(function (q, n) {
    return '<button class="man-chip' + (n === ui ? ' on' : '') + '" data-act="tree-man-unit" data-i="' + n + '" aria-pressed="' + (n === ui ? 'true' : 'false') + '">' + esc(q.name) + '</button>';
  }).join('') + '</div>';
  man.parts.forEach(function (q) {
    if (!q.box || (ST && q !== unitList[ui])) return;
    var cb = T.B[q.box.board];
    units += '<div class="sig-block"><h3>' + esc(q.name) + '</h3>' + (cb.line ? '<p>' + esc(cb.line) + '</p>' : '') +
      '<dl class="sig-kv"><div><dt>Inside</dt><dd>Looking inside the first time: 1 test, ' + q.box.open + ' min.</dd></div><div><dt>Swap</dt><dd>' + sigMoney(q.box.swap.usd) + ' and ' + q.box.swap.min + ' min. Counts as ' + q.box.penalty + ' tests.</dd></div></dl>' +
      '<p><button class="btn small" data-act="tree-man" data-b="' + q.box.board + '">Its page</button></p></div>';
  });
  if (units) page('blocks', 'Units', sec('Units on this board', '<p class="man-aside">A unit has its own board inside, and its own page here. Its ports are the test points you can reach from outside.</p>' + units, 'sig-man-blocks'));
  // Part reference: the real parts of this board.
  var real = man.parts.filter(function (q) { return !treeIsLevelPart(q.type); });
  function entry(q) {
    var extra = sigOwn(X.parts, String(q.i)), flags = [], mi = T.modOf[b][q.i];
    if (mi >= 0) flags.push('in ' + esc(M[mi].name));
    if (P[q.i].s) flags.push('sealed'); else if (P[q.i].b) flags.push('buried');
    return '<li class="sig-ref"><p><b>' + esc(q.name) + '</b> <span class="chip">' + esc(sigTypeName(sk, q.type, P[q.i])) + '</span>' + (flags.length ? ' <span class="muted">' + flags.join(', ') + '</span>' : '') + '</p>' +
      (extra ? '<p>' + esc(extra) + '</p>' : '') + '<p>' + esc(sigTypeLineFor(sk, q.type, P[q.i])) + '</p>' +
      '<p class="muted">Can fail as:</p><ul class="sig-fails">' + (q.modes || []).map(function (m) { return '<li><b>' + esc(sigModeName(sk, m, P[q.i])) + '.</b> <span class="sig-fail-line">' + esc(sigModeLineFor(sk, m, P[q.i])) + '</span></li>'; }).join('') + '</ul></li>';
  }
  if (real.length) {
    if (ST) {
      var pi = ST.part >= 0 && ST.part < real.length ? ST.part : 0;
      page('parts', 'Parts', sec('Part reference', '<div class="man-chips" role="group" aria-label="Parts">' + real.map(function (q, n) {
        return '<button class="man-chip' + (n === pi ? ' on' : '') + '" data-act="tree-man-part" data-i="' + n + '" aria-pressed="' + (n === pi ? 'true' : 'false') + '">' + esc(q.name) + '</button>';
      }).join('') + '</div><ul class="sig-refs">' + entry(real[pi]) + '</ul>', 'sig-man-parts'));
    } else page('parts', 'Parts', sec('Part reference', '<ul class="sig-refs">' + real.map(entry).join('') + '</ul>', 'sig-man-parts'));
  }
  // Test point table: the healthy reading at the switch setting now, and what each switch changes.
  var set = ex.settings[cfg] || ex.settings[T.cfg0], rows = [];
  ex.points.forEach(function (q) {
    var code = set.codes[q], notes = [], mi = T.modOf[b][q], bh = treeBehind(g, b, q);
    for (var k = 0; k < T.sw.length; k++) {
      var alt = ex.settings[cfg ^ (1 << k)];
      if (alt && alt.codes[q] !== code) notes.push('With ' + esc(T.nodes[T.sw[k]].part.n) + ' ' + treeOnOff(!((cfg >> k) & 1)) + ': ' + sigWords('scope', alt.codes[q], sk, P[q]) + '.');
    }
    if (bh) notes.push('The same point as ' + esc(T.B[bh.b].parts[bh.p].n) + ' on ' + esc(treeBName(g, bh.b)) + '.');
    if (mi >= 0 && !T.mports[b][mi][q] && !sigIsOut(P[q].t)) notes.push('Behind the cover of ' + esc(M[mi].name) + '.');
    if (P[q].b && !treeIsLevelPart(P[q].t)) notes.push('Buried: each tool costs one more.');
    var words = sigWords('scope', code, sk, P[q]) + (sigIsOut(P[q].t) ? '. On the bench: “' + sigDevWord(sk, P[q], KS.coarse(code)) + '”' : '');
    rows.push('<tr data-tp="' + q + '"><th scope="row">' + esc(P[q].n) + '</th>' +
      '<td class="sig-exp">' + sigChipSVG('scope', code, 'Expected at ' + P[q].n + ': ' + sigWords('scope', code, sk, P[q]), 'chip-exp', sk) + ' <span>' + words + '</span></td><td>' + notes.join(' ') + '</td></tr>');
  });
  var NR = sigManRows(), tpN = Math.max(1, Math.ceil(rows.length / NR)), tp = ST ? Math.min(Math.max(0, ST.tp | 0), tpN - 1) : 0, shown = ST ? rows.slice(tp * NR, tp * NR + NR) : rows;
  var pager = ST && tpN > 1 ? '<div class="man-pager"><button class="btn small" data-act="tree-man-tp" data-p="' + (tp - 1) + '"' + (tp ? '' : ' disabled') + '>Previous</button><span class="muted">Rows ' + (tp * NR + 1) + ' to ' +
    Math.min(rows.length, tp * NR + NR) + ' of ' + rows.length + '</span><button class="btn small" data-act="tree-man-tp" data-p="' + (tp + 1) + '"' + (tp < tpN - 1 ? '' : ' disabled') + '>Next</button></div>' : '';
  page('tp', 'Test points', sec('Test point table', '<p>' + treeSwitchLine(g, cfg) + '<span class="man-aside"> What every test point on this board reads when nothing is wrong' + (g.T.sw.length ? ', with the switches set like this' : '') + '.</span></p>' +
    '<div class="sig-tablewrap"><table class="sig-tp tree-tp"><thead><tr><th scope="col">Test point</th><th scope="col">Healthy reading</th><th scope="col">Note</th></tr></thead><tbody>' + shown.join('') + '</tbody></table></div>' + pager, 'sig-man-tp'));
  if (!ST) return head + pages.map(function (p) { return p.html; }).join('');
  var cur = pages.filter(function (p) { return p.id === ST.tab; })[0] || pages[0];
  return head + '<div class="man-tabs" role="group" aria-label="Manual pages">' + pages.map(function (p) {
    return '<button class="man-tab' + (p === cur ? ' on' : '') + '" data-act="tree-man-tab" data-tab="' + p.id + '" aria-pressed="' + (p === cur ? 'true' : 'false') + '">' + p.label + '</button>';
  }).join('') + '</div><div class="man-page">' + cur.html + '</div>';
}
ACT['tree-man-tab'] = function (el) { var g = app.tree, t = el && el.getAttribute('data-tab'); if (g && sigManTab(t)) { treeManState(g).tab = t; render(); } };
ACT['tree-man-unit'] = function (el) { var g = app.tree, n = Number(el && el.getAttribute('data-i')); if (g && n >= 0 && n < 64 && n === Math.floor(n)) { treeManState(g).unit = n; render(); } };
ACT['tree-man-part'] = function (el) { var g = app.tree, n = Number(el && el.getAttribute('data-i')); if (g && n >= 0 && n < 64 && n === Math.floor(n)) { treeManState(g).part = n; render(); } };
ACT['tree-man-tp'] = function (el) { var g = app.tree, n = Number(el && el.getAttribute('data-p')); if (g && n >= 0 && n < 64 && n === Math.floor(n)) { treeManState(g).tp = n; render(); } };
// A new board starts its parts and its table at the top.
ON_CHANGE['tree-man-b'] = function (t) { var g = app.tree, b = Number(t && t.value); if (g && b >= 0 && b < g.T.nB && b === Math.floor(b)) { g.manB = b; g.manual = true; var S = treeManState(g); S.part = 0; S.tp = 0; S.unit = 0; render(); } };

/* ---------- the map and the briefing ---------- */
// The map drawer: the boards, and the key to the symbols, as two pages (whole when SIG_MAN_PAGED is off).
function treeMapPages(g) {
  if (!SIG_MAN_PAGED) return treeMapHTML(g) + '<h3>Key</h3>' + treeLegendHTML(g);
  var t = g.mapTab === 'key' ? 'key' : 'map';
  function tab(id, label) { return '<button class="man-tab' + (t === id ? ' on' : '') + '" data-act="tree-map-tab" data-tab="' + id + '" aria-pressed="' + (t === id ? 'true' : 'false') + '">' + label + '</button>'; }
  return '<div class="man-tabs" role="group" aria-label="Map pages">' + tab('map', 'Boards') + tab('key', 'Key') + '</div>' + (t === 'map' ? treeMapHTML(g) : treeLegendHTML(g));
}
ACT['tree-map-tab'] = function (el) { var g = app.tree, t = el && el.getAttribute('data-tab'); if (g && (t === 'map' || t === 'key')) { g.mapTab = t; render(); } };
function treeMapHTML(g) {
  var T = g.T, cur = treeCur(g), over = treeOver(g), S = treeSuspects(g), h = '<ul class="tree-map">';
  (function walk(b, d) {
    var can = (over || treeVisited(g, b)) && b !== cur, name = esc(treeBName(g, b));
    h += '<li class="d' + d + (b === cur ? ' here' : '') + '">' + (can ? '<button class="link" data-act="tree-go" data-b="' + b + '">' + name + '</button>' : '<b>' + name + '</b>') +
      ' <span class="chip">' + (b === cur ? 'You are here' : treeVisited(g, b) ? 'Opened' : 'Not opened') + '</span>' +
      (g.coach && !over ? ' <span class="chip">' + (treeBoxSuspect(g, S, b) ? 'suspects inside' : 'cleared') + '</span>' : '') +
      (T.B[b].line ? '<span class="muted">' + esc(T.B[b].line) + '</span>' : '') + '</li>';
    T.kids[b].forEach(function (c) { walk(c, d + 1); });
  })(0, 1);
  return h + '</ul><p class="muted">' + (over ? 'The job is over: every board can be looked at.' : 'A board you have opened can be visited again for free. An unopened one is reached through its unit, on the board above it.') + '</p>';
}
// What anyone can see from the outside: the loads and gauges of the top board, in words.
function treeNowHTML(g) {
  var T = g.T, sk = g.rig.skin, W = sigW(sk), R = treeReadMap(g, 0), rows = '';
  T.B[0].parts.forEach(function (p, q) {
    var k = R.free[q];
    if (k === undefined) return;
    var word = (p.t === 'meter' ? 'reads ' : '') + sigDevWord(sk, p, k);
    var F = sigLook(sk, p), odd = F && F.dish && k === 5 ? '' : F && F.odd ? F.odd : W.flicker;
    rows += '<li><b>' + esc(p.n) + '</b> <span class="chip">' + esc(word) + ((k >> 1) && (k & 1) && odd ? ', ' + esc(odd) : '') + '</span> <span class="muted">' + esc(sigMeansFree(sk, k, p, T.B[0].parts)) + '</span></li>';
  });
  return rows ? '<section class="sig-now"><h4>On the bench now: what you can see</h4><ul>' + rows + '</ul></section>' : '';
}

/* ---------- the screen ---------- */
function viewTreePlay() {
  var g = app.tree;
  if (!g) { app.screen = 'home'; $app.className = 'wrap screen-home'; return SCREENS.home(); }
  var G = g.G, T = g.T, over = treeOver(g), b = treeCur(g), S = treeSuspects(g), cleared = {}, P = T.B[b].parts, c = g.cul, culBox = -1;
  if (g.coach && !over) P.forEach(function (p, q) {
    var n = T.nodeOf[b][q];
    if (p.t === 'box') { if (!treeBoxSuspect(g, S, p.b)) cleared[q] = 1; }
    else if (!treeIsLevelPart(p.t) && n >= 0 && !S.nodes[n]) cleared[q] = 1;
  });
  if (!over) { var xo = frCrossedOn(g); Object.keys(xo).forEach(function (q) { if (!cleared[q]) cleared[q] = 2; }); }   // the suspects the player crossed off (2: the board's label says which)
  // After the job, the culprit is marked on its board, and the unit that leads to it on every board above.
  // While the customer's question is open, nothing is revealed yet.
  var shown = over && !frAsking(g);
  if (shown && c && c.b !== b) { var path = treePath(g, c.b), at = path.indexOf(b); if (at >= 0 && at + 1 < path.length) culBox = T.boxAt[path[at + 1]]; }
  var board = treeBoardSVG(g, b, { sel: over ? '' : g.sel, act: !over, reveal: shown, cleared: cleared, culprit: shown && c && c.b === b ? c.p : -1, culBox: culBox, culpritCls: G.solved ? 'fixed' : 'bust' });
  var cls = (g.sel && !over ? ' has-sel' : '') + (over ? ' is-done' : '') + (g.drawer === 'log' ? ' log-open' : '');
  var h = '<div class="play sig-play tree-play skin-' + g.rig.skin + cls + '"><div class="play-main"><div class="sheetstack"><div class="ticket sig-ticket"><div class="ticket-top">' +
    '<button class="link" data-act="tree-leave">← Leave</button><span>' + treeLabel(g) + '</span>' +
    '<label class="coach" for="tree-coach"><input type="checkbox" id="tree-coach"' + (g.coach ? ' checked' : '') + (over ? ' disabled' : '') + '> Coach</label>' + sndBtn('play-snd') + '</div>' +
    '<h1>' + esc(g.rig.title) + '</h1>' + (g.rig.story ? '<p class="complaint sig-complaint">' + esc(g.rig.story) + '</p>' : '') +
    '<p class="sig-verdict">' + (over ? 'Verdict: <b>' + esc(treeVerdictWord(g)) + '</b>' : 'Not solved yet. When you are sure, fix the part and say what was wrong with it.') + '</p>' +
    '<div class="actions sig-bar">' + (over ? '' : '<button class="btn small" data-act="tree-drawer" data-d="brief" aria-expanded="' + (g.drawer === 'brief' ? 'true' : 'false') + '">Briefing</button>' + frSusButton(g, 'tree-drawer')) +
    '<button class="btn small" data-act="tree-manual" aria-expanded="' + (g.manual ? 'true' : 'false') + '">Manual</button>' +
    '<button class="btn small" data-act="tree-drawer" data-d="map" aria-expanded="' + (g.drawer === 'map' ? 'true' : 'false') + '">Map</button>' +
    '<button class="btn small sig-logbtn" data-act="tree-drawer" data-d="log" aria-expanded="' + (g.drawer === 'log' ? 'true' : 'false') + '">Bench log</button>' +
    (over ? '' : '<button class="btn small quiet" data-act="tree-hint">Hint · 1 test</button>') + '</div></div>';
  h += treeCrumbsHTML(g) + treeHudHTML(g) + '<div class="bench sig-bench" data-sel="' + esc(over ? '' : g.sel) + '"><div class="sig-scroll">' + board + '</div></div></div>' + treeLegendHTML(g) + '</div><div class="play-side">';
  var tray = over ? treeResultHTML(g) : treeTrayHTML(g);
  if (!over && g.sel) tray = tray.replace('<section class="tray live">', '<section class="tray live" data-dismissible="tree-unsel">').replace('<div class="tray-head">', '<div class="tray-head">' + closeX('tree-unsel'));
  h += tray;
  h += '<section class="log sig-log"' + (g.drawer === 'log' ? ' data-dismissible="tree-drawer-close"' : '') + '><h3>' + (over ? 'Job review' : 'Bench log') + (g.drawer === 'log' ? '<span class="sig-log-x">' + closeX('tree-drawer-close') + '</span>' : '') + '</h3>' + treeLogHTML(g, over) + '</section>';
  h += '</div>';
  // Drawers: the briefing, the map and the manual. Each closes with its x, a click outside it, or Escape.
  if (g.drawer === 'brief' && !over) {
    h += '<aside class="sig-drawer sig-brief" role="dialog" aria-label="Briefing" data-dismissible="tree-drawer-close"><div class="tray-head"><h3>Briefing</h3>' + closeX('tree-drawer-close') + '</div>' +
      sigBriefPages(g, (g.rig.story ? '<p class="complaint">' + esc(g.rig.story) + '</p>' : '') + (g.scene ? '<p class="sig-scene">' + esc(g.scene) + '</p>' : '') +
      '<p class="muted">This system is ' + plural(T.nB, 'board', 'boards') + ', ' + plural(g.depth, 'level', 'levels') + ' deep. You start at the top: ' + esc(treeBName(g, 0)) + '. A unit has its own board inside. Read its ports before you look inside.</p>', treeNowHTML(g)) + (typeof rsBriefGo === 'function' ? rsBriefGo(g, '') : '') + '</aside>';
  }
  if (g.drawer === 'sus' && !over) h += frSusHTML(g, 'tree-drawer-close');
  h += treeFixSheetHTML(g);
  if (g.drawer === 'map') {
    h += '<aside class="sig-drawer tree-mapdrawer" role="dialog" aria-label="Map" data-dismissible="tree-drawer-close"><div class="tray-head"><h3>Map of the system</h3>' + closeX('tree-drawer-close') + '</div>' + treeMapPages(g) + '</aside>';
  }
  if (g.manual) {
    h += '<aside class="sig-drawer" role="dialog" aria-label="Service manual" data-dismissible="tree-drawer-close"><section class="sig-manual-panel"><div class="tray-head"><h3>Service manual</h3>' +
      closeX('tree-drawer-close') + '</div>' + treeManualHTML(g, g.manB >= 0 && g.manB < T.nB ? g.manB : b) + '</section></aside>';
  }
  return h + '</div>';
}
SCREENS.treeplay = viewTreePlay;

/* ---------- actions ---------- */
function treeDo(a, sound) {
  var g = treeLive();
  if (!g) return null;
  if (g.drawer === 'brief') g.drawer = '';
  var st = KL.act(g.G, a);
  if (!st) return null;
  g.hint = null; g.fixing = false; g.mode = -1; g.swapArm = false;
  if (treeOver(g)) {
    g.view = g.G.cur; g.sel = ''; g.info = false;
    if (g.drawer === 'sus') g.drawer = '';      // the suspects drawer is not drawn on the result: do not leave it open unseen
    treeFinish(g);
    (g.G.verdict === 'proven' ? sfx.proven : g.G.solved ? sfx.hunch : sfx.wrong)();
  } else if (sound) sound();
  return st;
}
function treeReveal() {
  try {
    var g = app.tree, el = g && g.sel && typeof document.querySelector === 'function' ? document.querySelector('[data-s="' + g.sel + '"]') : null;
    if (el && el.focus) el.focus({ preventScroll: false });
  } catch (e) { /* focus is a courtesy */ }
}
ACT['tree-sel'] = function (el) {
  var g = treeLive(), s = (el && el.getAttribute('data-s')) || '', m = /^([pm])(\d+)$/.exec(s);
  if (!g || !m) return;
  var b = g.G.cur, i = Number(m[2]), bd = g.T.B[b];
  if (m[1] === 'p' ? !(i < bd.parts.length && treeVis(g, b, i) !== 'hidden') : !(i < (bd.modules || []).length)) return;
  var same = g.sel === s;
  treeClearPick(g);
  g.sel = same ? '' : s;
  if (g.drawer === 'brief') g.drawer = '';
  render();
};
function treeProbe(k) {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel || sel.k !== 'p' || !KL.canProbe(g.G, sel.i, g.G.cur)) return;
  if (treeDo({ k: k, b: g.G.cur, p: sel.i }, sfx.probe)) render();
}
ACT['tree-meter'] = function () { treeProbe('meter'); };
ACT['tree-scope'] = function () { treeProbe('scope'); };
ACT['tree-flip'] = function () {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel || sel.k !== 'p' || g.T.B[g.G.cur].parts[sel.i].t !== 'switch') return;
  if (treeDo({ k: 'flip', b: g.G.cur, p: sel.i }, sfx.flip)) render();
};
// Look inside the picked unit: the first time it is a test, after that it is only a move.
ACT['tree-enter'] = function () {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel || sel.k !== 'p' || !KL.canEnter(g.G, sel.i, g.G.cur)) return;
  var first = !treeVisited(g, g.T.B[g.G.cur].parts[sel.i].b);
  if (!treeDo({ k: 'enter', b: g.G.cur, box: sel.i }, first ? sfx.open : null)) return;
  treeClearPick(g);
  render();
};
ACT['tree-up'] = function () {
  var g = app.tree;
  if (!g) return;
  var b = treeCur(g), pb = g.T.parent[b];
  if (pb < 0) return;
  if (treeOver(g)) g.view = pb; else KL.act(g.G, { k: 'up' });
  treeClearPick(g); g.hint = null;
  render();
};
ACT['tree-go'] = function (el) {
  var g = app.tree, b = Number(el && el.getAttribute('data-b'));
  if (!g || !treeNav(g, b)) return;
  treeClearPick(g); g.hint = null;
  if (g.drawer === 'map') g.drawer = '';
  render();
};
ACT['tree-open'] = function () {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel) return;
  var b = g.G.cur, m = sel.k === 'm' ? sel.i : g.T.modOf[b][sel.i];
  if (!(m >= 0) || ((g.G.opn[b] >> m) & 1)) return;
  if (treeDo({ k: 'open', b: b, m: m }, sfx.open)) render();
};
ACT['tree-swap'] = function () {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel || (sel.k === 'p' && g.T.B[g.G.cur].parts[sel.i].t !== 'box')) return;
  g.swapArm = true; g.fixing = false; g.mode = -1;
  render();
  // Asked by keyboard, the pressed button is gone and the focus falls on the first button of the question, which is
  // Yes: a held or doubled Enter would swap. It goes to "Not yet" instead, as a sheet parks it on Close.
  try {
    var a = document.activeElement, no = a && a.getAttribute && a.getAttribute('data-act') === 'tree-swap-yes' ? $app.querySelector('[data-act="tree-swap-no"]') : null;
    if (no && typeof no.focus === 'function') no.focus({ preventScroll: true });
  } catch (e) { /* focus is a courtesy */ }
};
ACT['tree-swap-no'] = function () { var g = treeLive(); if (g) { g.swapArm = false; render(); } };
ACT['tree-swap-yes'] = function () {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel || !g.swapArm) return;
  var b = g.G.cur, st = treeDo(sel.k === 'm' ? { k: 'swap', b: b, m: sel.i } : { k: 'swap', b: b, box: sel.i }, sfx.swap);
  if (st && !st.ok && !g.G.failed) { sfx.wrong(); toast('The fault was not in it. That cost ' + KS.WRONG_COST + ' tests.'); }
  render();
};
// A part already fixed in vain has no Fix button and no sheet (treeTrayHTML, treeFixSheetHTML): the act refuses it too.
function treeTriedFix(g, b, i) { return g.G.steps.some(function (s) { return s.k === 'fix' && !s.ok && s.b === b && s.p === i; }); }
ACT['tree-fix'] = function () { var g = treeLive(), sel = g && treeSel(g); if (sel && sel.k === 'p' && KL.canFix(g.G, sel.i, g.G.cur) && !treeTriedFix(g, g.G.cur, sel.i)) { g.fixing = true; g.mode = -1; g.swapArm = false; render(); } };
ACT['tree-mode'] = function (el) {
  var g = treeLive(), sel = g && treeSel(g), m = Number(el && el.getAttribute('data-mode'));
  if (!sel || sel.k !== 'p' || !g.fixing || KS.modesFor(g.T.B[g.G.cur].parts[sel.i].t, treeModeRig(g), (g.T.B[g.G.cur].parts[sel.i].i || []).length).indexOf(m) < 0) return;
  g.mode = m;
  render();
};
ACT['tree-fix-no'] = function () { var g = treeLive(); if (g) { g.fixing = false; g.mode = -1; render(); } };
ACT['tree-fix-yes'] = function () {
  var g = treeLive(), sel = g && treeSel(g);
  if (!sel || sel.k !== 'p' || g.mode < 0) return;
  var b = g.G.cur, name = g.T.B[b].parts[sel.i].n, st = treeDo({ k: 'fix', b: b, p: sel.i, mode: g.mode });
  if (st && !st.ok && !g.G.failed) { sfx.wrong(); toast(name + ' was fine. That cost ' + KS.WRONG_COST + ' tests.'); }
  render();
};
// A hint names the sharpest step. If it is on another board, the screen goes there (always one already opened).
ACT['tree-hint'] = function () {
  var g = treeLive();
  if (!g) return;
  var st = treeDo({ k: 'hint' });
  if (!st) return;
  if (st.a) {
    var a = st.a;
    treeNav(g, a.b);
    treeClearPick(g);
    g.hint = a;
    g.sel = a.k === 'open' ? 'm' + a.m : 'p' + (a.k === 'enter' ? a.box : a.p);
    sfx.probe();
  } else toast('Your readings already point to one fault. Fix it.');
  render();
  treeReveal();
};
/* A double tap must not spend tests twice. The button that was pressed is redrawn under the finger: "Switch it on"
   becomes "Switch it off", the second tool takes the first one's place, Hint stays where it is. So for TREE_TAP_MS
   after a press on one of these, a second press on any of them is dropped (as Sprint does, TRI_TAP_MS in triage.js).
   Only presses that carry a time count (real clicks): the keys call the acts bare and refuse a held key themselves.
   The time is kept here, not on the job, so nothing is added to what is saved. */
var TREE_TAP_MS = 300, treeTap = { g: null, t: null };
function treeEvT(ev) { var t = ev ? ev.timeStamp : null; return typeof t === 'number' && isFinite(t) ? t : null; }
['tree-meter', 'tree-scope', 'tree-flip', 'tree-open', 'tree-enter', 'tree-hint'].forEach(function (name) {
  var f = ACT[name];
  ACT[name] = function (el, ev) {
    var g = treeLive(), t = treeEvT(ev);
    if (g && t !== null && treeTap.g === g && typeof treeTap.t === 'number' && t >= treeTap.t && t - treeTap.t < TREE_TAP_MS) return;
    if (g) treeTap = { g: g, t: t };
    return f(el, ev);
  };
});
ACT['tree-info'] = function () { var g = app.tree; if (g) { g.info = !g.info; render(); } };
ACT['tree-manual'] = function () {
  var g = app.tree;
  if (!g) return;
  g.manual = !g.manual;
  if (g.manual) { g.manB = treeCur(g); g.drawer = ''; if (treeLive()) sigAchHook('manual', g); }
  render();
};
ACT['tree-man'] = function (el) { var g = app.tree, b = Number(el && el.getAttribute('data-b')); if (g && b >= 0 && b < g.T.nB && b === Math.floor(b)) { g.manB = b; g.manual = true; var S = treeManState(g); S.part = 0; S.tp = 0; S.unit = 0; render(); } };
ACT['tree-drawer'] = function (el) {
  var g = app.tree, d = el && el.getAttribute('data-d');
  if (!g || ['brief', 'log', 'map', 'sus'].indexOf(d) < 0) return;
  if (g.frSus) g.frSus.pick = '';
  g.drawer = g.drawer === d ? '' : d; g.manual = false;
  render();
};
ACT['tree-drawer-close'] = function () { var g = app.tree; if (g) { g.drawer = ''; g.manual = false; render(); } };
ACT['tree-unsel'] = function () { var g = app.tree; if (g) { treeClearPick(g); render(); } };
ACT['tree-show'] = function () { var g = app.tree; if (g && treeOver(g) && g.cul) { g.view = g.cul.b; render(); } };
function treeListScreen(g) { var K = sigKind(g && g.src); if (K.leave) return K.leave; if (g && g.src && g.src.kind === 'player') return 'players'; return g && g.src && g.src.kind === 'job' && g.src.set && SCREENS['jobs-' + g.src.set] ? 'jobs-' + g.src.set : 'home'; }
ACT['tree-leave'] = function () { var back = treeListScreen(app.tree); app.tree = null; go(back); };
ACT['tree-again'] = function () {
  var g = app.tree;
  if (!g) return;
  var src = JSON.parse(JSON.stringify(g.src || {}));
  src.again = true;                                       // played again: practice, as ACT['sig-again'] (a Surprise run neither grows nor ends)
  treeStart(g.job, src);
};
ACT['tree-details'] = function () { var g = app.tree; if (g) { g.details = !g.details; render(); } };
ACT['tree-details-close'] = function () { var g = app.tree; if (g && g.details) { g.details = false; render(); } };
ACT['tree-share'] = function () { if (app.tree) shareText(treeShare(app.tree)); };
ON_CHANGE['tree-coach'] = function (t) {
  var g = treeLive();
  if (!g) return;
  g.coach = !!t.checked;
  if (g.coach) g.coached = true;
  render();
};

/* ---------- keyboard ---------- */
// Everything an arrow can land on, on the board on screen: parts, ports, units, and closed modules.
function treeTargets(g) {
  var b = g.G.cur, bd = g.T.B[b], out = [], i;
  for (i = 0; i < bd.parts.length; i++) if (treeVis(g, b, i) !== 'hidden') out.push({ s: 'p' + i, x: bd.parts[i].x, y: bd.parts[i].y });
  for (i = 0; i < (bd.modules || []).length; i++) {
    if ((g.G.opn[b] >> i) & 1) continue;
    var c = treeModCells(bd, i);
    out.push({ s: 'm' + i, x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 + 0.01 });
  }
  return out;
}
function treeMove(g, dir) {
  if (g.drawer === 'brief') g.drawer = '';
  var L = treeTargets(g), cur = null, best = null, bk = null, i;
  for (i = 0; i < L.length; i++) if (L[i].s === g.sel) cur = L[i];
  if (!cur) {
    for (i = 0; i < L.length; i++) if (!best || L[i].x < best.x || (L[i].x === best.x && L[i].y < best.y)) best = L[i];
    return best ? best.s : '';
  }
  var across = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
  for (i = 0; i < L.length; i++) {
    if (L[i] === cur) continue;
    var a = across ? (L[i].x - cur.x) * sign : (L[i].y - cur.y) * sign, d = across ? Math.abs(L[i].y - cur.y) : Math.abs(L[i].x - cur.x);
    if (a <= 0.001) continue;
    var key = across ? [a, d] : [d, a];
    if (!bk || key[0] < bk[0] - 1e-9 || (Math.abs(key[0] - bk[0]) < 1e-9 && key[1] < bk[1])) { best = L[i]; bk = key; }
  }
  return best ? best.s : cur.s;
}
/* Keys: arrows move between parts; M meter, S scope, F flip, X fix, O open a cover, I look inside, U up, H hint.
   Escape closes what is open (the shared helper in src/ui4.js does that); with nothing open it goes up a level, and
   at the top it leaves to the list, keeping the job. */
var treeDismissed = false;
function treeKeys(ev) {
  // The shared helper closed a panel on this Escape (and marked it handled): forget that now, or the next Escape is lost.
  if (ev && ev.key === 'Escape' && treeDismissed) { treeDismissed = false; if (ev.preventDefault) ev.preventDefault(); return; }
  if (!ev || ev.defaultPrevented || ev.isComposing || ev.ctrlKey || ev.altKey || ev.metaKey) return;
  if (app.screen !== 'treeplay' || !app.tree) return;
  var t = ev.target || {}, tag = String(t.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
  var key = String(ev.key || ''), k = key.length === 1 ? key.toLowerCase() : key, g = app.tree, live = treeLive();
  function used() { if (ev.preventDefault) ev.preventDefault(); }
  if (key === 'Escape') {
    used();
    if (treeDismissed) { treeDismissed = false; return; }       // the shared helper already closed a panel on this Escape
    if (g.drawer || g.manual) { g.drawer = ''; g.manual = false; render(); }
    else if (live && (g.sel || g.fixing || g.swapArm)) { treeClearPick(g); render(); }
    else if (g.T.parent[treeCur(g)] >= 0) ACT['tree-up']();
    else go(treeListScreen(g));
    return;
  }
  // The customer's question: 1 to 3 pick a chain.
  // Not while the manual, the map or the bench log is open over it: a key pressed in a panel must not commit an answer.
  if (!live && frAsking(g) && !g.manual && g.drawer !== 'map' && g.drawer !== 'log' && /^[1-9]$/.test(key) && Number(key) <= g.ex.opts.length) { used(); if (!ev.repeat) ACT['fr-ex']({ getAttribute: function () { return String(Number(key) - 1); } }); return; }
  // On the result, N opens the next job of the set (the Next job button, src/ext/signal.js).
  // Not while the copy box (Share result) is open over it: it sits outside #app and would stay up over the next job.
  if (!live && !frAsking(g) && String(key).toLowerCase() === 'n' && !g.drawer && !g.manual && !g.details && !g.frCard && !(typeof copyBoxOpen === 'function' && copyBoxOpen()) && typeof sigNextJob === 'function') {
    var nx = sigNextJob(g.src);
    if (nx) { used(); if (!ev.repeat) ACT['sig-job']({ getAttribute: function (a) { return a === 'data-set' ? nx.set : a === 'data-id' ? nx.id : null; } }); }
    return;
  }
  if (!live) return;
  var dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[key];
  // Not while the manual, the map, the suspects or the fault sheet is open over the board: a key pressed in a panel
  // must not spend a test or move the board behind it. (The bench log is left out: on a wide screen it is no overlay.)
  var panel = g.manual || g.drawer === 'map' || g.drawer === 'sus' || g.fixing;
  if (dir) {
    used();
    if (panel) { if (!ev.repeat) toast('Close the panel first.'); return; }   // an arrow must not close the sheet or move the pick behind it
    var next = treeMove(g, dir);
    if (next !== g.sel) { treeClearPick(g); g.sel = next; render(); treeReveal(); }
    return;
  }
  if ('msfxoiuh'.indexOf(k) < 0 || k.length !== 1) return;
  if (ev.repeat) return;                        // a held key must not spend tests
  used();
  if (panel) { toast('Close the panel first.'); return; }
  // The swap question is open in the tray: a key must not spend a test or drop the question (as on a flat job, sigKeys).
  if (g.swapArm) { toast('Answer the question first.'); return; }
  if (k === 'h') { ACT['tree-hint'](); return; }
  if (k === 'u') { if (g.T.parent[g.G.cur] >= 0) ACT['tree-up'](); else toast('This is the top board.'); return; }
  var sel = treeSel(g), b = g.G.cur, P = g.T.B[b].parts;
  if (!sel) { toast('Pick a part first. The arrow keys move between parts, ports and units.'); return; }
  if (k === 'o') {
    var m = sel.k === 'm' ? sel.i : g.T.modOf[b][sel.i];
    if (!(m >= 0)) toast('That is not in a module.');
    else if ((g.G.opn[b] >> m) & 1) toast('That cover is already off.');
    else ACT['tree-open']();
    return;
  }
  if (sel.k === 'm') { toast(k === 'x' ? 'A module is swapped, not fixed. Open the cover to fix a part inside.' : 'Pick a part or a port for that.'); return; }
  var p = P[sel.i], R = treeReadMap(g, b);
  if (k === 'i') {
    if (p.t !== 'box') toast(p.n + ' is not a unit. Only a unit has a board inside.');
    else ACT['tree-enter']();
  } else if (k === 'm' || k === 's') {
    if (p.t === 'box') toast('A unit is read at its ports. Pick a port, or look inside.');
    else if (!KL.canProbe(g.G, sel.i, b)) toast(p.s ? p.n + ' is sealed. It cannot be measured.' : p.n + ' is behind a cover.');
    else if (R.scope[sel.i] !== undefined) toast(p.n + ' already has ' + sigArt(sigTool(g.rig.skin, 'scope', p)) + ' reading.');
    else if (k === 'm' && R.meter[sel.i] !== undefined) toast(p.n + ' already has ' + sigArt(sigTool(g.rig.skin, 'meter', p)) + ' reading. The ' + sigTool(g.rig.skin, 'scope', p) + ' shows its pattern too.');
    else ACT[k === 'm' ? 'tree-meter' : 'tree-scope']();
  } else if (k === 'f') {
    if (p.t !== 'switch') toast(p.n + ' is not a switch.');
    else ACT['tree-flip']();
  } else if (k === 'x') {
    if (p.t === 'box') toast('A unit is swapped, not fixed. Look inside to fix a part in it.');
    else if (treeIsLevelPart(p.t)) toast('The part behind ' + p.n + ' is on another board.');
    else if (!KL.canFix(g.G, sel.i, b)) toast(p.n + ' is behind a closed cover. Open it first.');
    else if (treeTriedFix(g, b, sel.i)) toast('You already replaced ' + p.n + ', and it was not the fault.');
    else ACT['tree-fix']();
  }
}
document.addEventListener('keydown', treeKeys);
// The shared close helper (src/ui4.js) calls these acts with null on Escape or a click outside. Note when it did, so
// the same Escape is not handled again by this screen's own keys.
['tree-unsel', 'tree-drawer-close', 'tree-fix-no', 'tree-swap-no', 'tree-details-close'].forEach(function (name) {
  var f = ACT[name];
  ACT[name] = function (el) { if (el === null) treeDismissed = true; return f(el); };
});
document.addEventListener('click', function () { treeDismissed = false; });
// On both job screens the log scrolls by itself: after each step it shows the newest line, unless the job is over
// (the review then opens at its start).
AFTER_RENDER.push(function () {
  if (app.screen !== 'sigplay' && app.screen !== 'treeplay') return;
  var g = app.screen === 'sigplay' ? app.sig : app.tree, el = typeof document.querySelector === 'function' ? document.querySelector('.play-side > .sig-log') : null;
  if (!el || !g) return;
  el.scrollTop = g.G.solved || g.G.failed ? 0 : el.scrollHeight;
});
// A phone turned on its side (or back) draws this board the other way round too: the listener in signal-board.js
// redraws only the flat job screen, and treeBoardSVG chooses upright or lying down when it draws.
try {
  var treeWasPhone = sgPhone();
  window.addEventListener('resize', function () {
    var now = sgPhone();
    if (now !== treeWasPhone) { treeWasPhone = now; if (app.screen === 'treeplay' && app.tree) render(); }
  });
} catch (e) { /* no window to watch */ }
/* A machine's board is bigger than a phone and pans in its own box, both ways. Every press draws the page again, which put
   the board back at its corner and the part just tapped off the edge: the pan is kept per board, and the picked part
   is brought inside. */
var treePan = { g: null, b: -1, x: 0, y: 0 };
function treePanFor(left, width, inner, a, z) {       // the pan nearest to left that shows a..z (board px), 8px clear
  var x = Math.max(0, Math.min(left, inner - width));
  if (a === undefined) return x;
  if (z + 8 > x + width) x = z + 8 - width;
  if (a - 8 < x) x = a - 8;
  return Math.max(0, Math.min(x, Math.max(0, inner - width)));
}
AFTER_RENDER.push(function () {
  if (app.screen !== 'treeplay' || !app.tree || typeof document.querySelector !== 'function') return;
  var box = document.querySelector('.tree-play .sig-scroll');
  if (!box || !box.addEventListener || !box.getBoundingClientRect) return;
  var g = app.tree, b = treeCur(g);
  if (treePan.g !== g || treePan.b !== b) treePan = { g: g, b: b, x: 0, y: 0 };
  box.scrollLeft = treePan.x; box.scrollTop = treePan.y;
  var sel = box.querySelector('.tree-board .sel'), at = box.getBoundingClientRect();
  if (sel) {
    var r = sel.getBoundingClientRect(), x0 = r.left - at.left + box.scrollLeft, y0 = r.top - at.top + box.scrollTop;
    box.scrollLeft = treePanFor(box.scrollLeft, box.clientWidth, box.scrollWidth, x0, x0 + r.width);
    box.scrollTop = treePanFor(box.scrollTop, box.clientHeight, box.scrollHeight, y0, y0 + r.height);
  }
  treePan.x = box.scrollLeft; treePan.y = box.scrollTop;
  box.addEventListener('scroll', function () { if (treePan.g === g && treePan.b === b) { treePan.x = box.scrollLeft; treePan.y = box.scrollTop; } }, { passive: true });
});
