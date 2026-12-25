/* Kaput levels: deep systems as a tree of small boards, on the signal engine (src/signal.js). Pure logic, no DOM.
   Runs in the browser (window.KaputLevels) and in Node (module.exports). Loaded after src/signal.js and src/blocks.js.
   Nothing here changes a rule of src/signal.js: a one-level tree is an ordinary rig and every call on it is handed to
   KaputSignal unchanged (see ONE LEVEL).

   THE FORMAT. A tree is { v: 3, title, story, author, skin?, shop?, time?, modes2?, fault: [board, part, mode] or
     null, boards: [board, ...] }. boards[0] is the top level (the whole machine). A board is
       { id, name, line?, cols, rows, parts: [...], modules?: [...], outs?: [part, ...], open?: { min }, swap?: { min, usd },
         manual? }
     Parts are signal parts (src/signal.js PARTS2: t, x, y, n, i, on, max, s, b, fix) plus three level parts:
       { t: 'box', b: child, i: [feeds] }  a black box: the child board child. Its inputs (any number up to MAX_INS) are
                                           the child's inputs, in order. A box has no reading of its own.
       { t: 'port', i: [box], k }          output k of that box: the child's outs[k]. Its x is right of the box's.
       { t: 'in', k }                      on a child board: input k, the code its box receives (a source).
     board.outs (child boards only) lists the parts whose outputs leave the board: output k is outs[k], read above by
     the box's port k. Each child board belongs to exactly one box; levels go MAX_LEVELS (4) deep; at most MAX_BOARDS
     boards, LIMITS2.parts parts on a board, MAX_SWITCHES switches in the whole tree. A board may have its own modules
     (src/signal.js MODULES without nesting: { id, name, line, parts, open?, swap? }); nesting is done with boxes.
     The fault is one (part, mode) on a REAL part (any signal part: not a box, port or in) of some board.
   NODES. Every real part is one node. A port is the same node as the child part it reads, an in the same node as the
     parent part that feeds it (followed through further ports and ins), so a reading at a box's port taken above is
     the reading of the child's out part inside, and a reading at the part feeding a box is the child's input reading:
     readings are CARRIED DOWN (and up) because they are one node.
   THE BOX ABSTRACTION. compile() computes every board's codes by running the board: a box runs its child board with
     the codes at the box's inputs and gives its outs to its ports (recursively), so a fault deep down shows correctly
     at every level above. A short drags the node feeding the shorted part, wherever that node lives (a short inside a
     box drags the rail outside it). Hypotheses are (node, mode) across the whole tree, kept when they change any code
     under any switch setting; each hypothesis's table is indexed by node, and each board lists its points (its parts'
     nodes), so a level's observation reads only that level's points.
   PLAY. A game G holds: cur (the board on screen), vis (a mask of the boards visited: the top, and every box entered),
     pr (per node: 0 unread, 1 metered, 2 scoped), opn (per board, the mask of its own modules opened), cfg (every
     switch), H (hypotheses left), the bill, tests, steps and actions. Every action may name its board b (default cur);
     a visited board can be acted on directly (moving between visited boards is free) and acting there makes it cur.
       { k: 'meter' | 'scope', p }  as in src/signal.js, at part p of the board (a port or an in reads its node).
       { k: 'flip', p }             a switch on a visited board.
       { k: 'open', m }             one of the board's own modules (1 test, its open minutes).
       { k: 'enter', box }          go down into box part `box`: the first time it costs 1 test and the child board's
                                    open minutes (like a cover) and shows the child's free loads and gauges from then on;
                                    later it is free. The box must not be inside a closed module of its board.
       { k: 'up' }                  back to the parent board, free.
       { k: 'fix', p, mode }        at the board holding the part (visited, and its own module open), verdicts as in
                                    src/signal.js (proven, hunch, misdiagnosed, wrong fix).
       { k: 'swap', box } or { k: 'swap', m }   replace a box (its whole subtree) or one of the board's modules. Fault
                                    inside: 'repaired', penalty LEVEL_SWAP by the level of the board (4, 3, 2, 2 for levels
                                    1 to 4); else a wrong fix.
       { k: 'hint' }                as in src/signal.js.
     Free readings: every load and gauge on every visited board. Probed nodes stay visible and are re-read after every
     flip. score() and stars() are src/signal.js's.
   PAR. par is the exact minimax over every action (meter, scope, flip, open, enter) of the whole tree, to one hypothesis
     left whose part can be fixed (IDA* with a lower bound: the closed enters and opens on the way to each hypothesis's
     part). When the node budget runs out it falls back to the LEVEL PAR: the same exact minimax over the strategies that
     enter at most one box per board, unless the hypotheses left in every box already entered there are gone (the
     evidence demands another one). That is a subset of all strategies, so the level par is an upper bound on the par,
     and its lines are played and checked. Last resort: the greedy tester's depth. par.kind says which: 'exact',
     'level' or 'greedy'. parBill is the same over dollar-minutes, the fix included (as src/signal.js's parBill).
   VALIDATE (fairness across levels). Sound boards and tree; a valid fault that changes something; a free symptom on
     the top board at the start; every two opening hypotheses told apart by some test somewhere in the tree (every
     board can be entered, so every probeable node and every free reading, under every setting); a par.
   CODES. 'KSL1.' + base64url of the sanitized tree's JSON (manual text left out). A one-level tree's code is its rig's
     KSG1 code, byte for byte; decode() reads both.
   ONE LEVEL. fromRig(rig) is the one-level tree of a rig (it keeps the rig); toRig(tree) gives it back. validate,
     encode, newGame, act, replay, par, parBill, expected and manual on a one-level tree are src/signal.js's calls on the
     rig (byte for byte: see test/compat-levels.js). Pass { engine: 'tree' } to compile() or validate() to run the
     level engine on it instead (the tests check that both agree).
   FLAT. flatten(tree) writes a tree as one src/signal.js rig, each box a module (nested as the levels are) and each
     board's own modules inside it, laid out by signal depth; null when it does not fit (24 parts, 8 columns, 6 rows,
     modules three deep). For a tree with loads, gauges and switches only on the top board it plays the same game
     (enter = open), which the tests use as a cross-check; authored tree jobs carry it as job.rig so the board screen
     can play them today. */
(function (root) {
  'use strict';
  var S = (typeof module !== 'undefined' && module.exports) ? require('./signal.js') : root.KaputSignal;
  var MAX_LEVELS = 4, MAX_BOARDS = 16, MAX_INS = 4, MAX_OUTS = 6, MAX_SWITCHES = 6, LEVEL_SWAP = [4, 3, 2, 2];
  var LIMITS = S.LIMITS2, SHORT = 7, BUDGET = {};
  var LEVEL_PARTS = {
    box: { name: 'Box', line: 'A unit with its own board inside. Its ports give what its board puts out for what comes in.' },
    port: { name: 'Port', line: 'One output of a box: what that output of the board inside gives.' },
    'in': { name: 'Input', line: 'What comes into this board from the level above.' }
  };
  function isInt(x, lo, hi) { return typeof x === 'number' && x === Math.floor(x) && x >= lo && x < hi; }
  function inRange(x, lo, hi) { return typeof x === 'number' && x === Math.floor(x) && x >= lo && x <= hi; }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : null; }
  function isOut(t) { return t === 'load' || t === 'meter'; }
  function isLevelPart(t) { return t === 'box' || t === 'port' || t === 'in'; }
  function isTree(x) { return !!x && typeof x === 'object' && Array.isArray(x.boards); }
  function hasLevelParts(bd) { for (var i = 0; i < (bd.parts || []).length; i++) if (bd.parts[i] && isLevelPart(bd.parts[i].t)) return true; return false; }
  function oneLevel(t) { return isTree(t) && t.boards.length === 1 && !hasLevelParts(t.boards[0]); }
  function nm(bd, i) { return (bd.parts[i] && bd.parts[i].n) || ('Part ' + (i + 1)); }

  /* ---------- one level ---------- */
  var RIG_KEYS = ['title', 'story', 'author', 'skin', 'shop', 'time', 'modes2', 'modes3'];
  function fromRig(rig) {
    if (!rig || !Array.isArray(rig.parts)) return null;
    var t = { v: 3, boards: [rig], fault: rig.fault ? [0, rig.fault[0], rig.fault[1]] : null, flat: rig };
    for (var i = 0; i < RIG_KEYS.length; i++) if (rig[RIG_KEYS[i]] !== undefined) t[RIG_KEYS[i]] = rig[RIG_KEYS[i]];
    return t;
  }
  function toRig(t) {
    if (!oneLevel(t)) return null;
    if (t.flat) return t.flat;
    var r = {}, k, bd = t.boards[0];
    for (k in bd) if (Object.prototype.hasOwnProperty.call(bd, k)) r[k] = bd[k];
    for (var i = 0; i < RIG_KEYS.length; i++) if (t[RIG_KEYS[i]] !== undefined) r[RIG_KEYS[i]] = t[RIG_KEYS[i]];
    r.fault = t.fault ? [t.fault[1], t.fault[2]] : null;
    return r;
  }
  function logicTree(t) {
    if (t.modes3) return true;
    for (var b = 0; b < t.boards.length; b++) for (var i = 0; i < t.boards[b].parts.length; i++) { var p = t.boards[b].parts[i]; if (isLevelPart(p.t)) continue; if (S.TYPES2.indexOf(p.t) >= S.LOGIC_TYPES || S.mainIns(p) > 2) return true; }
    return false;
  }
  function modeRigOf(ext, lg) { return { modes2: ext ? 1 : 0, modes3: lg ? 1 : 0, parts: [] }; }
  function extendedTree(t) {
    if (t.modes2) return true;
    for (var b = 0; b < t.boards.length; b++) for (var i = 0; i < t.boards[b].parts.length; i++) { var x = t.boards[b].parts[i].t; if (x === 'limit' || x === 'sensor') return true; }
    return false;
  }

  /* ---------- structure ---------- */
  // The tree's shape: each board's parent board and box, depth (1 at the top) and children; null fields when unsound.
  function shape(t) {
    var B = t.boards, nB = B.length, parent = [], boxAt = [], depth = [], kids = [], err = null, b, q;
    for (b = 0; b < nB; b++) { parent.push(-1); boxAt.push(-1); depth.push(0); kids.push([]); }
    for (b = 0; b < nB && !err; b++) for (q = 0; q < B[b].parts.length; q++) {
      var p = B[b].parts[q];
      if (p.t !== 'box') continue;
      if (!isInt(p.b, 1, nB)) { err = nm(B[b], q) + ' holds a board that does not exist.'; break; }
      if (parent[p.b] >= 0) { err = 'Board ' + (B[p.b].name || p.b) + ' is inside two boxes.'; break; }
      parent[p.b] = b; boxAt[p.b] = q; kids[b].push(p.b);
    }
    if (!err) for (b = 1; b < nB; b++) {
      var d = 1, a = b;
      while (a > 0 && d <= nB) { if (parent[a] < 0) { err = 'Board ' + (B[b].name || b) + ' is not inside any box.'; break; } a = parent[a]; d++; }
      if (err) break;
      if (a !== 0) { err = 'Boards hold each other in a circle.'; break; }
      depth[b] = d;
      if (d > MAX_LEVELS) { err = 'Board ' + (B[b].name || b) + ' is nested too deep. Four levels is the limit.'; break; }
    }
    depth[0] = 1;
    return { parent: parent, boxAt: boxAt, depth: depth, kids: kids, err: err };
  }
  function structureTree(t) {
    var errs = [];
    if (!isTree(t) || !t.boards.length) return ['A system needs boards.'];
    var B = t.boards, nB = B.length, b, q, j, sw = 0;
    if (nB > MAX_BOARDS) return ['Too many boards. The limit is ' + MAX_BOARDS + '.'];
    for (b = 0; b < nB; b++) if (!B[b] || !Array.isArray(B[b].parts) || !B[b].parts.length) return ['Board ' + (b + 1) + ' has no parts.'];
    var sh = shape(t);
    if (sh.err) return [sh.err];
    var srcTop = 0, outsTop = 0;
    for (b = 0; b < nB; b++) {
      var bd = B[b], P = bd.parts, used = {}, nIn = 0, ks = {}, outs = bd.outs || [];
      if (P.length > LIMITS.parts) errs.push((bd.name || 'Board ' + (b + 1)) + ' has too many parts. The limit is ' + LIMITS.parts + '.');
      if (b === 0 && outs.length) errs.push('The top board has no outputs.');
      for (j = 0; j < outs.length; j++) {
        if (!isInt(outs[j], 0, P.length) || isOut(P[outs[j]].t) || P[outs[j]].t === 'box') errs.push((bd.name || 'Board ' + (b + 1)) + ' lists an output that cannot leave it.');
        else used[outs[j]] = 1;
      }
      for (q = 0; q < P.length; q++) {
        var p = P[q], ins = p.i || [], t2 = p.t;
        if (S.TYPES2.indexOf(t2) < 0 && !isLevelPart(t2)) { errs.push(nm(bd, q) + ' is not a known kind of part.'); continue; }
        if (t2 === 'supply' || t2 === 'clock') { if (b === 0) srcTop++; }
        if (isOut(t2) && b === 0) outsTop++;
        if (t2 === 'switch') sw++;
        if (t2 === 'in') {
          if (b === 0) errs.push('The top board takes no input.');
          if (!isInt(p.k, 0, MAX_INS) || ks[p.k]) errs.push(nm(bd, q) + ' needs its own input number.');
          ks[p.k] = 1; nIn++;
          if (ins.length) errs.push(nm(bd, q) + ' takes no input wire.');
          continue;
        }
        if (t2 === 'box') {
          var child = B[p.b], cin = 0;
          for (j = 0; j < child.parts.length; j++) if (child.parts[j].t === 'in') cin++;
          if (ins.length !== cin) errs.push(nm(bd, q) + ' needs ' + cin + ' input wire' + (cin === 1 ? '' : 's') + ', one for each input of its board.');
        } else if (t2 === 'port') {
          var bx = ins.length === 1 && isInt(ins[0], 0, P.length) ? P[ins[0]] : null;
          if (!bx || bx.t !== 'box') { errs.push(nm(bd, q) + ' must be wired to a box.'); continue; }
          if (!isInt(p.k, 0, (B[bx.b].outs || []).length)) errs.push(nm(bd, q) + ' names an output its box does not have.');
          if (!(P[ins[0]].x < p.x)) errs.push(nm(bd, q) + ' must sit right of its box.');
          used[ins[0]] = 1;
          continue;
        } else {
          // Supports (SUPPORTS in src/signal.js) are the last entries of the input list; the type's count is judged on the rest.
          var nsu = S.nSup(p), mi = ins.slice(0, Math.max(0, ins.length - nsu));
          if (nsu) {
            if (nsu > S.MAX_SUPPORTS || nsu > ins.length || S.INS2[t2] === 0) errs.push(nm(bd, q) + ' cannot take those supports.');
            else for (j = ins.length - nsu; j < ins.length; j++) if (ins.indexOf(ins[j]) !== j) { errs.push(nm(bd, q) + ' has a support wired to a part that already feeds it.'); break; }
          }
          if (S.INSMAX[t2] > 2) {
            if (mi.length < S.INS2[t2] || mi.length > S.INSMAX[t2]) errs.push(nm(bd, q) + (S.INS2[t2] === S.INSMAX[t2] ? ' needs three input wires.' : ' needs two to four input wires.'));
            else for (j = 0; j < mi.length; j++) if (mi.indexOf(mi[j]) !== j) { errs.push(nm(bd, q) + (mi.length === 2 ? ' has both inputs wired to the same part.' : ' has two inputs wired to the same part.')); break; }
          } else {
            if (mi.length !== S.INS2[t2]) errs.push(nm(bd, q) + (S.INS2[t2] === 2 ? ' needs two input wires.' : S.INS2[t2] ? ' needs one input wire.' : ' takes no input.'));
            if (mi.length === 2 && mi[0] === mi[1]) errs.push(nm(bd, q) + ' has both inputs wired to the same part.');
          }
        }
        for (j = 0; j < ins.length; j++) {
          var s = ins[j];
          if (!isInt(s, 0, P.length) || isOut(P[s].t) || P[s].t === 'box' || !(P[s].x < p.x)) errs.push(nm(bd, q) + ' is wired to something it cannot take a feed from.');
          else used[s] = 1;
        }
        if (t2 === 'limit' && p.max !== undefined && !isInt(p.max, 1, 4)) errs.push(nm(bd, q) + ' needs a setting from weak to high.');
      }
      for (j = 0; j < nIn; j++) if (!ks[j]) errs.push((bd.name || 'Board ' + (b + 1)) + ' is missing input ' + (j + 1) + '.');
      for (q = 0; q < P.length; q++) {
        var pq = P[q];
        if (isOut(pq.t) || used[q]) continue;
        if (pq.t === 'box') { if (!boardHasOuts(t, pq.b)) continue; errs.push(nm(bd, q) + ' has outputs nobody reads. Wire a port from it, or delete it.'); continue; }
        errs.push(nm(bd, q) + ' feeds nothing. Wire its output onward, or delete it.');
      }
      if (b > 0) {
        // Every output of a child board is read by a port of its box.
        var pb = B[sh.parent[b]], bq = sh.boxAt[b], read = {};
        for (j = 0; j < pb.parts.length; j++) if (pb.parts[j].t === 'port' && pb.parts[j].i[0] === bq) read[pb.parts[j].k] = 1;
        for (j = 0; j < outs.length; j++) if (!read[j]) errs.push((bd.name || 'Board ' + (b + 1)) + ' output ' + (j + 1) + ' is not read above. Add a port for it.');
      }
      var M = bd.modules || [], inMod = {};
      if (M.length > LIMITS.modules) errs.push('Too many modules on ' + (bd.name || 'board ' + (b + 1)) + '.');
      for (j = 0; j < M.length; j++) {
        if (!M[j] || !Array.isArray(M[j].parts) || !M[j].parts.length) { errs.push('Module ' + (j + 1) + ' holds no parts.'); continue; }
        if (M[j].sub && M[j].sub.length) errs.push('Modules on a board do not nest: use a box.');
        for (var z = 0; z < M[j].parts.length; z++) {
          var mq = M[j].parts[z];
          if (!isInt(mq, 0, P.length)) errs.push('Module ' + (M[j].name || j + 1) + ' names a part that does not exist.');
          else if (inMod[mq] !== undefined) errs.push(nm(bd, mq) + ' is in two modules.');
          else inMod[mq] = j;
        }
      }
    }
    if (sw > MAX_SWITCHES) errs.unshift('Too many switches. The limit is ' + MAX_SWITCHES + ' in the whole system.');
    if (!outsTop) errs.unshift('Add a load or a meter on the top board. Solvers need something to watch.');
    if (!srcTop) errs.unshift('Add a supply or a clock on the top board. Nothing flows without one.');
    return errs;
  }
  function boardHasOuts(t, b) { return !!(t.boards[b].outs && t.boards[b].outs.length); }

  /* ---------- compile ---------- */
  function compile(tree, opt) {
    if (oneLevel(tree) && !(opt && opt.engine === 'tree')) return S.compile(toRig(tree));
    var B = tree.boards, nB = B.length, sh = shape(tree), b, q, j, k;
    var nodeOf = [], nodes = [], order = [];
    for (b = 0; b < nB; b++) {
      var row = [];
      for (q = 0; q < B[b].parts.length; q++) {
        if (isLevelPart(B[b].parts[q].t)) row.push(-2);
        else { row.push(nodes.length); nodes.push({ b: b, p: q, t: B[b].parts[q].t, part: B[b].parts[q], ins: [], pts: [] }); }
      }
      nodeOf.push(row);
      var ord = []; for (q = 0; q < B[b].parts.length; q++) ord.push(q);
      (function (P) { ord.sort(function (x, y) { return (P[x].x - P[y].x) || (x - y); }); })(B[b].parts);
      order.push(ord);
    }
    function resolve(bb, qq, guard) {
      if (guard > 64) return -1;
      var v = nodeOf[bb][qq];
      if (v !== -2) return v;
      var p = B[bb].parts[qq], r = -1;
      if (p.t === 'in') { var pa = sh.parent[bb]; r = pa < 0 ? -1 : resolve(pa, B[pa].parts[sh.boxAt[bb]].i[p.k], guard + 1); }
      else if (p.t === 'port') { var bx = B[bb].parts[p.i[0]], o = (B[bx.b].outs || [])[p.k]; r = o === undefined ? -1 : resolve(bx.b, o, guard + 1); }
      nodeOf[bb][qq] = r;
      return r;
    }
    for (b = 0; b < nB; b++) for (q = 0; q < B[b].parts.length; q++) resolve(b, q, 0);
    var nN = nodes.length;
    for (j = 0; j < nN; j++) { var nd = nodes[j]; nd.ins = (nd.part.i || []).map(function (s) { return nodeOf[nd.b][s]; }); }
    // Each board's points: its parts' nodes; each node's alias points.
    for (b = 0; b < nB; b++) for (q = 0; q < B[b].parts.length; q++) if (nodeOf[b][q] >= 0) nodes[nodeOf[b][q]].pts.push({ b: b, p: q });
    var sw = [], swBit = {}, cfg0 = 0;
    for (j = 0; j < nN; j++) if (nodes[j].t === 'switch' && sw.length < MAX_SWITCHES) { swBit[j] = sw.length; if (nodes[j].part.on) cfg0 |= 1 << sw.length; sw.push(j); }
    var nCfg = 1 << sw.length;
    // Free readings: the loads and gauges of each board; boards in each subtree.
    var freeOf = [], subtree = [];
    for (b = 0; b < nB; b++) { var fl = []; for (q = 0; q < B[b].parts.length; q++) if (isOut(B[b].parts[q].t)) fl.push(nodeOf[b][q]); freeOf.push(fl); }
    for (b = 0; b < nB; b++) { var st = [b], z = 0; while (z < st.length) { st = st.concat(sh.kids[st[z]]); z++; } subtree.push(st); }
    // Own modules: owner module of each part, ports (parts that can be probed through a closed module).
    var modOf = [], mports = [], mmask = [];
    for (b = 0; b < nB; b++) {
      var P = B[b].parts, M = B[b].modules || [], mo = [], pm = [], mm = [];
      for (q = 0; q < P.length; q++) mo.push(-1);
      for (k = 0; k < M.length; k++) for (j = 0; j < M[k].parts.length; j++) mo[M[k].parts[j]] = k;
      var outsB = B[b].outs || [];
      for (k = 0; k < M.length; k++) {
        var ports = {}, mask = M[k].parts.slice();
        for (q = 0; q < P.length; q++) {
          if (mo[q] === k && (isOut(P[q].t) || outsB.indexOf(q) >= 0)) ports[q] = 1;
          var ins = P[q].i || [];
          for (j = 0; j < ins.length; j++) if (mo[ins[j]] === k && mo[q] !== k) ports[ins[j]] = 1;
        }
        pm.push(ports); mm.push(mask);
      }
      modOf.push(mo); mports.push(pm); mmask.push(mm);
    }
    var ext = extendedTree(tree), lg = logicTree(tree), modeRig = modeRigOf(ext, lg);
    function sim(cfg, fn, fm) {
      var v = new Uint8Array(nN), dragged = (fm === SHORT && fn >= 0 && nodes[fn].ins.length) ? nodes[fn].ins[0] : -1;
      function run(bb, inCodes) {
        var P = B[bb].parts, val = [], bo = {}, ord = order[bb];
        for (var zz = 0; zz < ord.length; zz++) {
          var qq = ord[zz], p = P[qq], t = p.t, out;
          if (t === 'in') out = inCodes[p.k] | 0;
          else if (t === 'box') { var xs = []; for (var y = 0; y < p.i.length; y++) xs.push(val[p.i[y]] | 0); bo[qq] = run(p.b, xs); out = 0; }
          else if (t === 'port') out = (bo[p.i[0]] || [])[p.k] | 0;
          else {
            var n = nodeOf[bb][qq], ins = p.i || [], ns = S.nSup(p), nm2 = ins.length - ns, a = nm2 > 0 ? val[ins[0]] | 0 : 0, c = nm2 > 1 ? val[ins[1]] | 0 : 0;
            var on = t === 'switch' ? (swBit[n] === undefined ? (p.on ? 1 : 0) : ((cfg >> swBit[n]) & 1)) : 0;
            var mx = t === 'limit' ? (p.max || 2) - (n === fn && fm === 9 ? 1 : 0) : undefined;
            if (S.needsN(p, n === fn, fm)) { var cs = []; for (var w = 0; w < nm2; w++) cs.push(val[ins[w]] | 0); out = S.xferN(t, cs, on, mx, n === fn ? fm : -1); }
            else out = S.xfer(t, a, c, on, mx);
            if (n === fn) out = S.hurt(fm, out);
            if (ns) { var sv = []; for (var w2 = nm2; w2 < ins.length; w2++) sv.push(val[ins[w2]] | 0); out = S.gate(out, sv, p.u); }
            if (n === dragged) out = S.drag(out);
            v[n] = out;
          }
          val[qq] = out;
        }
        return (B[bb].outs || []).map(function (o) { return val[o] | 0; });
      }
      run(0, []);
      return v;
    }
    function table(fn, fm) { var s = new Uint8Array(nCfg * nN); for (var c = 0; c < nCfg; c++) s.set(sim(c, fn, fm), c * nN); return s; }
    var healthy = table(-1, 0), hyps = [], hi = {};
    for (j = 0; j < nN; j++) {
      var ms = S.modesFor(nodes[j].t, modeRig, S.mainIns(nodes[j].part));
      for (k = 0; k < ms.length; k++) {
        var sg = table(j, ms[k]), differs = false;
        for (var x = 0; x < sg.length && !differs; x++) if (sg[x] !== healthy[x]) differs = true;
        if (!differs) continue;
        hi[j * S.HKEY + ms[k]] = hyps.length;
        hyps.push({ n: j, b: nodes[j].b, p: nodes[j].p, m: ms[k], sig: sg });
      }
    }
    var trueH = -1, F = tree.fault;
    if (F && isInt(F[0], 0, nB) && isInt(F[1], 0, B[F[0]].parts.length) && nodeOf[F[0]][F[1]] >= 0 && B[F[0]].parts[F[1]] === nodes[nodeOf[F[0]][F[1]]].part) {
      var th = hi[nodeOf[F[0]][F[1]] * S.HKEY + modeIdx(F[2])];
      if (th !== undefined) trueH = th;
    }
    var T = { tree: tree, levels: true, nB: nB, B: B, parent: sh.parent, boxAt: sh.boxAt, depth: sh.depth, kids: sh.kids, subtree: subtree,
      nodes: nodes, nodeOf: nodeOf, nN: nN, sw: sw, swBit: swBit, nCfg: nCfg, cfg0: cfg0, freeOf: freeOf, modOf: modOf, mports: mports, mmask: mmask,
      healthy: healthy, hyps: hyps, hi: hi, trueH: trueH, sim: sim, ext: ext, lg: lg };
    T.bill = billTables(T);
    return T;
  }
  function modeIdx(x) { if (typeof x === 'string') return S.MODES.indexOf(x); return isInt(x, 0, S.MODES.length) ? x : -1; }
  function asT(x, opt) { return x && x.levels ? x : (x && x.hyps ? x : compile(x, opt)); }

  /* ---------- the bill ---------- */
  function billTables(T) {
    var tr = T.tree, sh = obj(tr.shop), tm = obj(tr.time) || {}, D = S.TIME_DEFAULTS, k, b, q;
    var R = { rate: sh && inRange(sh.rate, 1, S.BILL_LIMITS.rate) ? sh.rate : S.SHOP_DEFAULT.rate, time: {}, fix: [], fixU: [], enter: [], swapBox: [], open: [], swapMod: [] };
    for (k in D) R.time[k] = inRange(tm[k], k === 'reach' ? 0 : 1, S.BILL_LIMITS.act) ? tm[k] : D[k];
    for (var n = 0; n < T.nN; n++) {
      var p = T.nodes[n].part, d = S.FIX_DEFAULTS[p.t] || { min: 10, usd: 10 }, f = obj(p.fix) || {};
      var fx = { min: inRange(f.min, 0, S.BILL_LIMITS.min) ? f.min : d.min, usd: inRange(f.usd, 0, S.BILL_LIMITS.usd) ? f.usd : d.usd };
      R.fix.push(fx); R.fixU.push(60 * fx.usd + R.rate * fx.min);
    }
    function swapOf(w, depth) {
      w = obj(w) || {};
      var sc = LEVEL_SWAP[Math.min(MAX_LEVELS, depth) - 1] / LEVEL_SWAP[0];
      return { min: inRange(w.min, 0, S.BILL_LIMITS.min) ? w.min : Math.round(S.SWAP_DEFAULT.min * sc),
        usd: inRange(w.usd, 0, S.BILL_LIMITS.usd) ? w.usd : Math.round(S.SWAP_DEFAULT.usd * sc) };
    }
    for (b = 0; b < T.nB; b++) {
      var bd = T.B[b], o = obj(bd.open) || {};
      R.enter.push(inRange(o.min, 1, S.BILL_LIMITS.min) ? o.min : S.OPEN_DEFAULT);
      R.swapBox.push(b > 0 ? swapOf(bd.swap, T.depth[T.parent[b]]) : null);
      var M = bd.modules || [], op = [], sw = [];
      for (q = 0; q < M.length; q++) { var mo = obj(M[q].open) || {}; op.push(inRange(mo.min, 1, S.BILL_LIMITS.min) ? mo.min : S.OPEN_DEFAULT); sw.push(swapOf(M[q].swap, T.depth[b])); }
      R.open.push(op); R.swapMod.push(sw);
    }
    return R;
  }
  function billTotal(min, usd, rate) { return usd + Math.round(min * rate / 60); }

  /* ---------- state and actions ---------- */
  // A state: { cfg, pr (string, one digit per node), vis (mask of boards), opn (array: each board's open modules) }.
  function st0(T) { var pr = ''; for (var i = 0; i < T.nN; i++) pr += '0'; var o = []; for (var b = 0; b < T.nB; b++) o.push(0); return { cfg: T.cfg0, pr: pr, vis: 1, opn: o }; }
  function stKey(st) { return st.cfg + '|' + st.pr + '|' + st.vis + '|' + st.opn.join('.'); }
  function visited(st, b) { return !!((st.vis >> b) & 1); }
  // Is part q of board b hidden in a closed module of its board (interior: not a port)?
  function closedAt(T, st, b, q) { var m = T.modOf[b][q]; return m >= 0 && !((st.opn[b] >> m) & 1); }
  function pointOk(T, st, b, q) {
    var n = T.nodeOf[b][q];
    if (n < 0 || !visited(st, b)) return false;
    var p = T.nodes[n].part;
    if (p.s && !isOut(p.t)) return false;
    return !(closedAt(T, st, b, q) && !T.mports[b][T.modOf[b][q]][q]);
  }
  function nodeOk(T, st, n) { var pts = T.nodes[n].pts; for (var i = 0; i < pts.length; i++) if (pointOk(T, st, pts[i].b, pts[i].p)) return true; return false; }
  function fixableNode(T, st, n) { var nd = T.nodes[n]; return visited(st, nd.b) && !closedAt(T, st, nd.b, nd.p); }
  function done(T, H, st) { return H.length === 1 && fixableNode(T, st, T.hyps[H[0]].n); }
  function enterable(T, st, b, q) { var p = T.B[b].parts[q]; return !!p && p.t === 'box' && visited(st, b) && !visited(st, p.b) && !closedAt(T, st, b, q); }
  function extra(T, n) { var p = T.nodes[n].part; return p.b && !p.s ? 1 : 0; }
  function actCost(T, a) { if (a.k === 'meter') return 1 + extra(T, a.n); if (a.k === 'scope') return 2 + extra(T, a.n); return 1; }
  function billCost(T, a) {
    var R = T.bill, Tm = R.time;
    if (!a) return { min: 0, usd: 0 };
    if (a.k === 'meter') return { min: Tm.meter + (extra(T, a.n) ? Tm.reach : 0), usd: 0 };
    if (a.k === 'scope') return { min: Tm.scope + (extra(T, a.n) ? Tm.reach : 0), usd: 0 };
    if (a.k === 'flip') return { min: Tm.flip, usd: 0 };
    if (a.k === 'enter') return { min: R.enter[a.c], usd: 0 };
    if (a.k === 'open') return { min: R.open[a.b][a.m], usd: 0 };
    if (a.k === 'fix') return { min: R.fix[a.n].min, usd: R.fix[a.n].usd };
    if (a.k === 'swap') { var w = a.box !== undefined ? R.swapBox[T.B[a.b].parts[a.box].b] : R.swapMod[a.b][a.m]; return { min: w.min, usd: w.usd }; }
    return { min: 0, usd: 0 };
  }
  function billU(T, a) { var c = billCost(T, a); return 60 * c.usd + T.bill.rate * c.min; }
  // Search actions are global: probes and flips name the node (n) and a board where it can be done (b, p); enters
  // name the board and the box part, opens the board and the module.
  function listActions(T, st, H, level) {
    var out = [], n, b, q, pts, i;
    for (n = 0; n < T.nN; n++) {
      var r = st.pr.charCodeAt(n) - 48;
      if (r === 2) continue;
      pts = T.nodes[n].pts;
      for (i = 0; i < pts.length; i++) if (pointOk(T, st, pts[i].b, pts[i].p)) break;
      if (i === pts.length) continue;
      if (r === 0) out.push({ k: 'meter', n: n, b: pts[i].b, p: pts[i].p });
      out.push({ k: 'scope', n: n, b: pts[i].b, p: pts[i].p });
    }
    for (i = 0; i < T.sw.length; i++) { var sn = T.nodes[T.sw[i]]; if (visited(st, sn.b)) out.push({ k: 'flip', n: T.sw[i], b: sn.b, p: sn.p }); }
    for (b = 0; b < T.nB; b++) {
      if (!visited(st, b)) continue;
      var P = T.B[b].parts, M = T.B[b].modules || [];
      for (q = 0; q < P.length; q++) if (P[q].t === 'box' && enterable(T, st, b, q) && (!level || levelOk(T, st, H, b))) out.push({ k: 'enter', b: b, box: q, c: P[q].b });
      for (q = 0; q < M.length; q++) if (!((st.opn[b] >> q) & 1)) out.push({ k: 'open', b: b, m: q });
    }
    return out;
  }
  // LEVEL PAR: a box on board b may be entered when every box already entered on b holds no hypothesis left.
  function levelOk(T, st, H, b) {
    var kids = T.kids[b];
    for (var i = 0; i < kids.length; i++) {
      if (!visited(st, kids[i])) continue;
      var sub = T.subtree[kids[i]];
      for (var h = 0; h < H.length; h++) if (sub.indexOf(T.hyps[H[h]].b) >= 0) return false;
    }
    return true;
  }
  function after(T, st, a) {
    var ns = { cfg: st.cfg, pr: st.pr, vis: st.vis, opn: st.opn };
    if (a.k === 'meter') ns.pr = st.pr.slice(0, a.n) + '1' + st.pr.slice(a.n + 1);
    else if (a.k === 'scope') ns.pr = st.pr.slice(0, a.n) + '2' + st.pr.slice(a.n + 1);
    else if (a.k === 'flip') ns.cfg = st.cfg ^ (1 << T.swBit[a.n]);
    else if (a.k === 'enter') ns.vis = st.vis | (1 << a.c);
    else if (a.k === 'open') { ns.opn = st.opn.slice(); ns.opn[a.b] |= 1 << a.m; }
    return ns;
  }
  function isProbe(a) { return a.k === 'meter' || a.k === 'scope'; }
  // Everything visible on hypothesis h's system in state st, as a string.
  function viewKey(T, h, st) {
    var s = h < 0 ? T.healthy : T.hyps[h].sig, base = st.cfg * T.nN, out = '', b, i;
    for (b = 0; b < T.nB; b++) if (visited(st, b)) { var f = T.freeOf[b]; for (i = 0; i < f.length; i++) out += String.fromCharCode(65 + S.coarse(s[base + f[i]])); }
    for (i = 0; i < T.nN; i++) {
      var r = st.pr.charCodeAt(i) - 48;
      if (r === 2) out += String.fromCharCode(97 + s[base + i]);
      else if (r === 1) out += String.fromCharCode(48 + S.lvl(s[base + i]));
    }
    return out;
  }
  function splitH(T, H, st, a, ns) {
    if (a.k === 'open') return [H.slice()];
    var m = {}, cls = [], i, key, at = st.cfg * T.nN + (a.n || 0);
    for (i = 0; i < H.length; i++) {
      var s = T.hyps[H[i]].sig;
      if (a.k === 'meter') key = S.lvl(s[at]);
      else if (a.k === 'scope') key = s[at];
      else if (a.k === 'enter') { key = ''; var f = T.freeOf[a.c]; for (var z = 0; z < f.length; z++) key += String.fromCharCode(65 + S.coarse(s[ns.cfg * T.nN + f[z]])); }
      else key = viewKey(T, H[i], ns);
      var bk = m[key];
      if (!bk) { bk = []; m[key] = bk; cls.push(bk); }
      bk.push(H[i]);
    }
    return cls;
  }
  function evalAction(T, H, st, a) {
    var ns = after(T, st, a), cls = splitH(T, H, st, a, ns), exp = 0, worst = 0;
    for (var i = 0; i < cls.length; i++) { exp += cls[i].length * cls[i].length / H.length; if (cls[i].length > worst) worst = cls[i].length; }
    return { a: a, ns: ns, cls: cls, exp: exp, worst: worst, splits: cls.length > 1, c: actCost(T, a) };
  }
  // The steps still needed before hypothesis h's part can be fixed: the enters on its path and its own module.
  function closedSteps(T, st, h, bill) {
    var nd = T.nodes[T.hyps[h].n], b = nd.b, c = 0;
    if (closedAt(T, st, b, nd.p)) c += bill ? T.bill.rate * T.bill.open[b][T.modOf[b][nd.p]] : 1;
    while (b > 0 && !visited(st, b)) { c += bill ? T.bill.rate * T.bill.enter[b] : 1; b = T.parent[b]; }
    return c;
  }
  function nextStep(T, st, h) {
    var nd = T.nodes[T.hyps[h].n], b = nd.b, chain = [];
    while (b > 0 && !visited(st, b)) { chain.unshift(b); b = T.parent[b]; }
    if (chain.length) {
      // A box under a closed cover cannot be entered yet (see enterable): the cover comes off first.
      var c = chain[0], pb = T.parent[c], bq = T.boxAt[c];
      if (closedAt(T, st, pb, bq)) return { k: 'open', b: pb, m: T.modOf[pb][bq] };
      return { k: 'enter', b: pb, box: bq, c: c };
    }
    if (closedAt(T, st, nd.b, nd.p)) return { k: 'open', b: nd.b, m: T.modOf[nd.b][nd.p] };
    return null;
  }
  function bestAction(T, H, st) {
    var acts = listActions(T, st, H, false), best = null;
    for (var i = 0; i < acts.length; i++) {
      var e = evalAction(T, H, st, acts[i]);
      if (!e.splits) continue;
      e.score = (H.length - e.exp) / e.c;
      if (!best || e.score > best.score + 1e-9 || (Math.abs(e.score - best.score) < 1e-9 && e.worst < best.worst)) best = e;
    }
    return best;
  }
  function greedyPick(T, H, st) {
    if (done(T, H, st)) return null;
    if (H.length === 1) return nextStep(T, st, H[0]);
    var b = bestAction(T, H, st);
    if (b) return b.a;
    var seen = {}; seen[stKey(st)] = 1;
    var q = [{ st: st, first: null }];
    while (q.length) {
      var cur = q.shift(), moves = listActions(T, cur.st, H, false).filter(function (a) { return !isProbe(a); });
      for (var i = 0; i < moves.length; i++) {
        var ns = after(T, cur.st, moves[i]), ky = stKey(ns);
        if (seen[ky]) continue;
        seen[ky] = 1;
        var first = cur.first || moves[i];
        if (evalAction(T, H, cur.st, moves[i]).splits || bestAction(T, H, ns)) return first;
        q.push({ st: ns, first: first });
      }
    }
    return null;
  }

  /* ---------- par and par bill: one minimax ---------- */
  // IDA* over the cost (tests, or dollar-minutes with the fix as the leaf), as src/signal.js's billSolve. opt.level
  // restricts enters (see LEVEL PAR).
  function search(T, H0, s0, opt) {
    var bill = !!opt.bill, level = !!opt.level, nodes = 0, memo = {}, limit = opt.budget || 60000;
    function cost(a) { return bill ? billU(T, a) : actCost(T, a); }
    function leaf(H) { return bill ? T.bill.fixU[T.hyps[H[0]].n] : 0; }
    function lb(H, st) {
      var m = 0;
      for (var i = 0; i < H.length; i++) { var c = closedSteps(T, st, H[i], bill) + (bill ? T.bill.fixU[T.hyps[H[i]].n] : 0); if (c > m) m = c; }
      return bill ? m : Math.max(m, H.length > 1 ? 1 : 0);
    }
    function key(H, st) { return stKey(st) + '|' + H.join(','); }
    function rec(H, st, k) {
      if (done(T, H, st)) { var f = leaf(H); return f <= k ? k : f; }
      var h0 = lb(H, st);
      if (h0 > k) return h0;
      var ky = key(H, st), e = memo[ky];
      if (e) { if (e.t <= k) return k; if (k < e.lb) return e.lb; }
      else { e = { t: Infinity, lb: 0, a: null }; memo[ky] = e; }
      if (++nodes > limit) throw BUDGET;
      var acts = listActions(T, st, H, level), cands = [], next = Infinity, i, j;
      for (i = 0; i < acts.length; i++) {
        var c = cost(acts[i]);
        if (c > k) { if (c < next) next = c; continue; }
        var ev = evalAction(T, H, st, acts[i]);
        if (!ev.splits && isProbe(acts[i])) continue;    // it can wait for the flip or the enter that needs it
        ev.u = c;
        cands.push(ev);
      }
      cands.sort(function (x, y) { return ((y.splits ? 1 : 0) - (x.splits ? 1 : 0)) || (x.worst - y.worst) || (x.u - y.u) || (x.exp - y.exp); });
      for (i = 0; i < cands.length; i++) {
        var cd = cands[i], ok = true;
        cd.cls.sort(function (x, y) { return y.length - x.length; });
        for (j = 0; j < cd.cls.length; j++) {
          var r = rec(cd.cls[j], cd.ns, k - cd.u);
          if (r > k - cd.u) { ok = false; if (cd.u + r < next) next = cd.u + r; break; }
        }
        if (ok) { if (k < e.t) { e.t = k; e.a = cd.a; } return k; }
      }
      if (next > e.lb) e.lb = next;
      return next;
    }
    var value = -1, exact = true, k = lb(H0, s0), guard = 0, cap = bill ? Infinity : 90;
    try {
      while (k < cap && guard++ < 100000) { var r0 = rec(H0, s0, k); if (r0 <= k) { value = k; break; } k = r0; }
    } catch (err) { if (err !== BUDGET) throw err; exact = false; }
    if (value < 0) exact = false;
    function walk(h) {
      var H = H0.slice(), st = s0, out = [], g = 0;
      while (!done(T, H, st) && g++ < 60) {
        var e = exact ? memo[key(H, st)] : null, a = e && e.a ? e.a : greedyPick(T, H, st);
        if (!a) return null;
        var ev = evalAction(T, H, st, a);
        out.push(a);
        for (var i = 0; i < ev.cls.length; i++) if (ev.cls[i].indexOf(h) >= 0) H = ev.cls[i];
        st = ev.ns;
      }
      return done(T, H, st) ? out : null;
    }
    return { value: value, exact: exact, nodes: nodes, walk: walk };
  }
  function greedyDepth(T, H0, s0) {
    var memo = {};
    function rec(H, st, d) {
      if (done(T, H, st)) return 0;
      if (d > 40) return 99;
      var ky = stKey(st) + '|' + H.join(',');
      if (memo[ky] !== undefined) return memo[ky];
      memo[ky] = 99;
      var a = greedyPick(T, H, st), r = 99;
      if (a) { var ev = evalAction(T, H, st, a), w = 0; for (var i = 0; i < ev.cls.length; i++) { var x = rec(ev.cls[i], ev.ns, d + 1); if (x > w) w = x; } r = Math.min(99, ev.c + w); }
      memo[ky] = r;
      return r;
    }
    return rec(H0, s0, 0);
  }
  function allH(T) { var H = [], G = newGameT(T); for (var i = 0; i < G.H.length; i++) H.push(G.H[i]); return H; }
  // The par of a compiled tree: { par, exact, kind, nodes, ms, walk(h) }. opt.budget, opt.kind ('level' forces it).
  function parOf(T, opt) {
    opt = opt || {};
    var t0 = Date.now(), H0 = allH(T), s0 = st0(T), r = null, kind = 'exact';
    if (opt.kind !== 'level') r = search(T, H0, s0, { budget: opt.budget });
    if (!r || !r.exact) { kind = 'level'; r = search(T, H0, s0, { budget: opt.budget, level: true }); }
    var out = { par: r.value, exact: kind === 'exact' && r.exact, kind: r.exact ? kind : 'greedy', nodes: r.nodes, walk: r.walk };
    if (!r.exact) { out.par = greedyDepth(T, H0, s0); out.walk = function (h) { return walkGreedy(T, H0, s0, h); }; }
    out.ms = Date.now() - t0;
    return out;
  }
  function walkGreedy(T, H0, s0, h) {
    var H = H0.slice(), st = s0, out = [], g = 0;
    while (!done(T, H, st) && g++ < 60) {
      var a = greedyPick(T, H, st);
      if (!a) return null;
      var ev = evalAction(T, H, st, a);
      out.push(a);
      for (var i = 0; i < ev.cls.length; i++) if (ev.cls[i].indexOf(h) >= 0) H = ev.cls[i];
      st = ev.ns;
    }
    return done(T, H, st) ? out : null;
  }
  // The cheapest bill that guarantees a proven fix, the fix included: { min, usd, total, exact, kind, line, nodes, ms }.
  function parBillOf(T, opt) {
    opt = opt || {};
    var t0 = Date.now(), H0 = allH(T), s0 = st0(T), kind = 'exact', r = null;
    if (opt.kind !== 'level') r = search(T, H0, s0, { bill: true, budget: opt.budget });
    if (!r || !r.exact) { kind = 'level'; r = search(T, H0, s0, { bill: true, budget: opt.budget, level: true }); }
    var walk = r.exact ? r.walk : function (h) { return walkGreedy(T, H0, s0, h); };
    var worst = null;
    for (var i = 0; i < H0.length; i++) {
      var ln = walk(H0[i]);
      if (!ln) { worst = null; break; }
      var pr = priceLine(T, ln.concat([fixAction(T, H0[i])]));
      if (!worst || pr.u > worst.u) worst = pr;
    }
    if (!worst) return null;
    var tl = T.trueH >= 0 ? walk(T.trueH) : null;
    return { min: worst.min, usd: worst.usd, total: billTotal(worst.min, worst.usd, T.bill.rate), exact: r.exact && worst.u === r.value && kind === 'exact',
      kind: r.exact ? kind : 'greedy', line: tl ? tl.concat([fixAction(T, T.trueH)]).map(function (a) { return playable(T, a); }) : [], nodes: r.nodes, ms: Date.now() - t0 };
  }
  function fixAction(T, h) { var y = T.hyps[h]; return { k: 'fix', n: y.n, b: y.b, p: y.p, mode: y.m }; }
  function priceLine(T, ln) { var min = 0, usd = 0; for (var i = 0; i < ln.length; i++) { var c = billCost(T, ln[i]); min += c.min; usd += c.usd; } return { min: min, usd: usd, u: 60 * usd + T.bill.rate * min }; }
  // A search action as a play action (board-tagged, see PLAY).
  function playable(T, a) {
    if (a.k === 'enter') return { k: 'enter', b: a.b, box: a.box };
    if (a.k === 'open') return { k: 'open', b: a.b, m: a.m };
    if (a.k === 'fix') return { k: 'fix', b: a.b, p: a.p, mode: a.mode };
    return { k: a.k, b: a.b, p: a.p };
  }
  // swapBill: enter down to the board that holds the culprit's innermost box (or module) and swap it.
  function swapBillOf(T) {
    if (T.trueH < 0) return null;
    var y = T.hyps[T.trueH], b = y.b, line = [], target;
    var mo = T.modOf[b][y.p];
    if (mo >= 0) target = { k: 'swap', b: b, m: mo };
    else if (b > 0) { target = { k: 'swap', b: T.parent[b], box: T.boxAt[b] }; b = T.parent[b]; }
    else return null;
    var chain = [];
    while (b > 0) { chain.unshift(b); b = T.parent[b]; }
    // A box inside a module of its board is behind that module's cover: the cover comes off before the box can be
    // entered or swapped (actT and doSwap refuse it otherwise), and its minutes are on the bill.
    function cover(bb, q) { var m = T.modOf[bb][q]; if (m >= 0) line.push({ k: 'open', b: bb, m: m }); }
    for (var i = 0; i < chain.length; i++) { cover(T.parent[chain[i]], T.boxAt[chain[i]]); line.push({ k: 'enter', b: T.parent[chain[i]], box: T.boxAt[chain[i]], c: chain[i] }); }
    if (target.box !== undefined) cover(target.b, target.box);
    line.push(target);
    var pr = priceLine(T, line);
    return { min: pr.min, usd: pr.usd, total: billTotal(pr.min, pr.usd, T.bill.rate), line: line.map(function (a) { return a.k === 'swap' ? a : playable(T, a); }) };
  }

  /* ---------- a case in progress ---------- */
  function newGameT(T) {
    var H = [];
    for (var i = 0; i < T.hyps.length; i++) H.push(i);
    var s = st0(T);
    var G = { T: T, levels: true, cur: 0, cfg: s.cfg, pr: s.pr, vis: s.vis, opn: s.opn, H: H, tests: 0, wrong: 0, hints: 0, steps: [], alibi: {}, actions: [],
      solved: false, failed: false, proven: false, repaired: false, verdict: null, tH: T.trueH, bill: { min: 0, usd: 0, total: 0 } };
    observe(G, 0);
    G.hyps0 = G.H.length;
    return G;
  }
  function stOf(G) { return { cfg: G.cfg, pr: G.pr, vis: G.vis, opn: G.opn }; }
  function truth(G) { return G.tH >= 0 ? G.T.hyps[G.tH].sig : G.T.healthy; }
  function observe(G, stepNo) {
    var T = G.T, base = G.cfg * T.nN, tr = truth(G), pts = [], keep = [], b, i, j;
    for (b = 0; b < T.nB; b++) if ((G.vis >> b) & 1) for (i = 0; i < T.freeOf[b].length; i++) pts.push({ n: T.freeOf[b][i], kind: 'coarse' });
    for (i = 0; i < T.nN; i++) { var r = G.pr.charCodeAt(i) - 48; if (r) pts.push({ n: i, kind: r === 2 ? 'scope' : 'meter' }); }
    function val(c, kind) { return kind === 'coarse' ? S.coarse(c) : (kind === 'meter' ? S.lvl(c) : c); }
    for (i = 0; i < G.H.length; i++) {
      var h = G.H[i], s = T.hyps[h].sig, bad = null;
      for (j = 0; j < pts.length && !bad; j++) {
        var w = val(s[base + pts[j].n], pts[j].kind), was = val(tr[base + pts[j].n], pts[j].kind);
        if (w !== was) bad = { step: stepNo, b: T.nodes[pts[j].n].b, point: T.nodes[pts[j].n].p, kind: pts[j].kind, would: w, was: was, cfg: G.cfg };
      }
      if (bad) G.alibi[h] = bad; else keep.push(h);
    }
    G.H = keep;
  }
  function charge(G, c) { G.bill.min += c.min; G.bill.usd += c.usd; G.bill.total = billTotal(G.bill.min, G.bill.usd, G.T.bill.rate); return c; }
  function boardOf(G, a) { var b = a.b === undefined || a.b === null ? G.cur : a.b; return isInt(b, 0, G.T.nB) && ((G.vis >> b) & 1) ? b : -1; }
  function actT(G, a) {
    if (!G || !a || typeof a !== 'object') return null;
    if (a.k === 'up') return doUp(G);
    if (a.k === 'hint') return doHint(G);
    if (G.solved || G.failed) return null;
    var T = G.T, b = boardOf(G, a), st = stOf(G), n, sa, step;
    if (b < 0) return null;
    var P = T.B[b].parts;
    if (a.k === 'meter' || a.k === 'scope') {
      if (!isInt(a.p, 0, P.length) || !pointOk(T, st, b, a.p)) return null;
      n = T.nodeOf[b][a.p];
      var r = G.pr.charCodeAt(n) - 48;
      if (r === 2 || (a.k === 'meter' && r === 1)) return null;
      sa = { k: a.k, n: n, b: b, p: a.p };
    } else if (a.k === 'flip') {
      if (!isInt(a.p, 0, P.length) || T.nodeOf[b][a.p] < 0 || T.swBit[T.nodeOf[b][a.p]] === undefined || T.nodes[T.nodeOf[b][a.p]].b !== b) return null;
      n = T.nodeOf[b][a.p]; sa = { k: 'flip', n: n, b: b, p: a.p };
    } else if (a.k === 'open') {
      if (!isInt(a.m, 0, (T.B[b].modules || []).length) || ((G.opn[b] >> a.m) & 1)) return null;
      sa = { k: 'open', b: b, m: a.m };
    } else if (a.k === 'enter') {
      if (!isInt(a.box, 0, P.length) || P[a.box].t !== 'box' || closedAt(T, st, b, a.box)) return null;
      var c = P[a.box].b;
      if ((G.vis >> c) & 1) {
        G.cur = c;
        step = { n: G.steps.length + 1, k: 'enter', b: b, box: a.box, to: c, c: 0, free: true, before: G.H.length, after: G.H.length, cost: { min: 0, usd: 0 } };
        G.steps.push(step); G.actions.push({ k: 'enter', b: b, box: a.box });
        return step;
      }
      sa = { k: 'enter', b: b, box: a.box, c: c };
    } else if (a.k === 'fix') return doFix(G, a, b);
    else if (a.k === 'swap') return doSwap(G, a, b);
    else return null;
    var hb = G.H.length, ev = evalAction(T, G.H, st, sa), best = bestAction(T, G.H, st);
    G.cfg = ev.ns.cfg; G.pr = ev.ns.pr; G.vis = ev.ns.vis; G.opn = ev.ns.opn; G.tests += ev.c;
    G.cur = sa.k === 'enter' ? sa.c : b;
    var no = G.steps.length + 1;
    observe(G, no);
    step = { n: no, k: sa.k, b: b, cfg: G.cfg, before: hb, after: G.H.length, c: ev.c, best: best ? playable(T, best.a) : null, cost: charge(G, billCost(T, sa)) };
    if (sa.k === 'open') step.m = sa.m; else if (sa.k === 'enter') { step.box = sa.box; step.to = sa.c; } else step.p = sa.p;
    var at = G.cfg * T.nN + (n || 0);
    if (sa.k === 'meter') { step.val = S.lvl(truth(G)[at]); step.exp = S.lvl(T.healthy[at]); }
    if (sa.k === 'scope') { step.val = truth(G)[at]; step.exp = T.healthy[at]; }
    if (sa.k === 'flip') step.on = (G.cfg >> T.swBit[n]) & 1;
    G.steps.push(step);
    G.actions.push(playable(T, sa));
    return step;
  }
  function doUp(G) {
    if (!G || G.T.parent[G.cur] < 0) return null;
    var from = G.cur;
    G.cur = G.T.parent[G.cur];
    var step = { n: G.steps.length + 1, k: 'up', from: from, to: G.cur, c: 0, before: G.H.length, after: G.H.length, cost: { min: 0, usd: 0 } };
    G.steps.push(step); G.actions.push({ k: 'up' });
    return step;
  }
  function doFix(G, a, b) {
    var T = G.T, m = modeIdx(a.mode), P = T.B[b].parts;
    if (!isInt(a.p, 0, P.length) || T.nodeOf[b][a.p] < 0 || T.nodes[T.nodeOf[b][a.p]].b !== b || T.trueH < 0) return null;
    var n = T.nodeOf[b][a.p];
    if (m < 0 || !S.modeOk(T.nodes[n].t, m, modeRigOf(T.ext, T.lg), S.mainIns(T.nodes[n].part)) || !fixableNode(T, stOf(G), n)) return null;
    var t = T.hyps[T.trueH], no = G.steps.length + 1, hb = G.H.length, step;
    G.cur = b;
    G.actions.push({ k: 'fix', b: b, p: a.p, mode: m });
    if (n === t.n) {
      G.solved = true;
      var onPart = true;
      for (var i = 0; i < G.H.length; i++) if (T.hyps[G.H[i]].n !== n) onPart = false;
      if (m === t.m) { G.proven = hb === 1; G.verdict = G.proven ? 'proven' : 'hunch'; } else G.verdict = 'misdiagnosed';
      step = { n: no, k: 'fix', b: b, p: a.p, mode: m, ok: true, rightMode: m === t.m, trueMode: t.m, proven: G.proven, verdict: G.verdict, before: hb, modeUnproven: m === t.m && hb > 1 && onPart };
    } else {
      G.wrong++;
      var keep = [];
      for (var j = 0; j < G.H.length; j++) { if (T.hyps[G.H[j]].n === n) G.alibi[G.H[j]] = { step: no, fix: true }; else keep.push(G.H[j]); }
      G.H = keep;
      step = { n: no, k: 'fix', b: b, p: a.p, mode: m, ok: false, before: hb, after: G.H.length };
      if (G.wrong >= S.MAX_WRONG) { G.failed = true; G.verdict = 'failed'; }
    }
    step.cost = charge(G, billCost(T, { k: 'fix', n: n }));
    G.steps.push(step);
    return step;
  }
  // The nodes inside a box (its whole subtree) or one of a board's modules (its parts and the subtrees of its boxes).
  function swapNodes(T, b, a) {
    var boards = [], parts = [], out = {}, i, q;
    if (a.box !== undefined) boards = T.subtree[T.B[b].parts[a.box].b];
    else {
      var M = T.B[b].modules[a.m];
      for (i = 0; i < M.parts.length; i++) { var p = T.B[b].parts[M.parts[i]]; if (p.t === 'box') boards = boards.concat(T.subtree[p.b]); else parts.push(M.parts[i]); }
      for (i = 0; i < parts.length; i++) if (T.nodeOf[b][parts[i]] >= 0 && T.nodes[T.nodeOf[b][parts[i]]].b === b) out[T.nodeOf[b][parts[i]]] = 1;
    }
    for (i = 0; i < boards.length; i++) for (q = 0; q < T.B[boards[i]].parts.length; q++) { var n = T.nodeOf[boards[i]][q]; if (n >= 0 && T.nodes[n].b === boards[i]) out[n] = 1; }
    return out;
  }
  function doSwap(G, a, b) {
    var T = G.T, P = T.B[b].parts, sa, depth = T.depth[b];
    if (a.box !== undefined && a.box !== null) {
      if (!isInt(a.box, 0, P.length) || P[a.box].t !== 'box' || closedAt(T, stOf(G), b, a.box)) return null;
      sa = { k: 'swap', b: b, box: a.box };
    } else if (isInt(a.m, 0, (T.B[b].modules || []).length)) sa = { k: 'swap', b: b, m: a.m };
    else return null;
    if (T.trueH < 0) return null;
    var inside = swapNodes(T, b, sa), no = G.steps.length + 1, hb = G.H.length, step;
    G.cur = b;
    G.actions.push(sa.box !== undefined ? { k: 'swap', b: b, box: sa.box } : { k: 'swap', b: b, m: sa.m });
    if (inside[T.hyps[T.trueH].n]) {
      G.solved = true; G.repaired = true; G.verdict = 'repaired'; G.swapCost = LEVEL_SWAP[depth - 1];
      step = { n: no, k: 'swap', b: b, ok: true, verdict: 'repaired', before: hb, penalty: G.swapCost };
    } else {
      G.wrong++;
      var keep = [];
      for (var j = 0; j < G.H.length; j++) { if (inside[T.hyps[G.H[j]].n]) G.alibi[G.H[j]] = { step: no, swap: true }; else keep.push(G.H[j]); }
      G.H = keep;
      step = { n: no, k: 'swap', b: b, ok: false, before: hb, after: G.H.length };
      if (G.wrong >= S.MAX_WRONG) { G.failed = true; G.verdict = 'failed'; }
    }
    if (sa.box !== undefined) step.box = sa.box; else step.m = sa.m;
    step.cost = charge(G, billCost(T, sa));
    G.steps.push(step);
    return step;
  }
  function suggestT(G) { if (G.solved || G.failed) return null; var a = greedyPick(G.T, G.H, stOf(G)); return a ? playable(G.T, a) : null; }
  function doHint(G) {
    if (G.solved || G.failed) return null;
    var a = suggestT(G);
    if (a) G.tests += 1;
    G.hints++;
    var step = { n: G.steps.length + 1, k: 'hint', a: a, c: a ? 1 : 0, before: G.H.length, after: G.H.length, cost: { min: 0, usd: 0 } };
    G.steps.push(step); G.actions.push({ k: 'hint' });
    return step;
  }
  // What the player sees on board b (default cur): free loads and gauges, and every point whose node has been read
  // (here or on another board: carried readings name the board where the node lives in `from`).
  function readingsT(G, b) {
    var T = G.T, tr = truth(G), base = G.cfg * T.nN, out = { b: b, free: [], meter: [], scope: [] }, q;
    if (b === undefined || b === null) b = G.cur;
    out.b = b;
    if (!((G.vis >> b) & 1)) return out;
    var P = T.B[b].parts;
    for (q = 0; q < P.length; q++) {
      var n = T.nodeOf[b][q];
      if (n < 0) continue;
      if (isOut(P[q].t)) out.free.push({ p: q, coarse: S.coarse(tr[base + n]) });
      var r = G.pr.charCodeAt(n) - 48;
      if (!r) continue;
      var e = r === 2 ? { p: q, code: tr[base + n] } : { p: q, level: S.lvl(tr[base + n]) };
      if (T.nodes[n].b !== b) e.from = T.nodes[n].b;
      (r === 2 ? out.scope : out.meter).push(e);
    }
    return out;
  }
  function hypsLeftT(G) { return G.H.map(function (h) { var y = G.T.hyps[h]; return { b: y.b, p: y.p, mode: y.m }; }); }

  /* ---------- the dispatching API (see ONE LEVEL) ---------- */
  function newGame(x) { var C = x && (x.levels || x.hyps) ? x : compile(x); return C.levels ? newGameT(C) : S.newGame(C); }
  function act(G, a) { return G && G.levels ? actT(G, a) : S.act(G, a); }
  function replay(x, actions) { var G = newGame(x); for (var i = 0; i < (actions || []).length; i++) act(G, actions[i]); return G; }
  function readings(G, b) { return G.levels ? readingsT(G, b) : S.readings(G); }
  function hypsLeft(G) { return G.levels ? hypsLeftT(G) : S.hypsLeft(G); }
  function sure(G) { return (!G.solved && !G.failed && G.H.length === 1) ? hypsLeft(G)[0] : null; }
  function suggest(G) { return G.levels ? suggestT(G) : S.suggest(G); }
  function culprit(x) {
    var T = asT(x);
    if (!T.levels) return S.culprit(T);
    return T.trueH < 0 ? null : { b: T.hyps[T.trueH].b, p: T.hyps[T.trueH].p, mode: T.hyps[T.trueH].m };
  }
  function par(x, opt) {
    var T = asT(x, opt);
    if (!T.levels) { var C = T, G = S.newGame(C), r = S.solve(C, G.H, { cfg: C.cfg0, met: 0, sco: 0, opn: 0, sen: G.sen }, opt && opt.budget); return { par: r.par, exact: r.exact, kind: r.exact ? 'exact' : 'greedy', nodes: r.nodes, line: r.line(C.trueH) }; }
    var r2 = parOf(T, opt), ln = T.trueH >= 0 ? r2.walk(T.trueH) : null;
    return { par: r2.par, exact: r2.exact, kind: r2.kind, nodes: r2.nodes, ms: r2.ms, line: ln ? ln.map(function (a) { return playable(T, a); }) : [], walk: r2.walk };
  }
  function parBill(x, opt) { var T = asT(x, opt); return T.levels ? parBillOf(T, opt) : S.billPar(T, opt && opt.budget); }
  function swapBill(x) { var T = asT(x); return T.levels ? swapBillOf(T) : S.swapBill(T); }
  function showsFree(T, h) {
    var s = T.hyps[h].sig, b0 = T.cfg0 * T.nN, f = T.freeOf[0];
    for (var i = 0; i < f.length; i++) if (S.coarse(s[b0 + f[i]]) !== S.coarse(T.healthy[b0 + f[i]])) return true;
    return false;
  }
  // Every reading some test can make somewhere in the tree, under every setting: the signature of a hypothesis.
  function obsSignature(T, h) {
    var s = T.hyps[h].sig, out = '', c, n;
    for (c = 0; c < T.nCfg; c++) for (n = 0; n < T.nN; n++) if (T.probe[n] || T.freeAny[n]) out += String.fromCharCode(48 + s[c * T.nN + n]);
    return out;
  }
  function validate(tree, budget, opt) {
    if (!isTree(tree)) return S.validate(tree, budget);
    if (oneLevel(tree) && !(opt && opt.engine === 'tree')) return S.validate(toRig(tree), budget);
    var t0 = Date.now(), res = { ok: false, levels: true, errors: structureTree(tree), par: null, exact: true, kind: null, hyps0: 0, suspects0: 0, T: null, line: [], nodes: 0 };
    if (res.errors.length) return res;
    var F = tree.fault, B = tree.boards;
    if (!F) { res.errors.push('Choose which part is broken, and how.'); return res; }
    if (!Array.isArray(F) || !isInt(F[0], 0, B.length) || !isInt(F[1], 0, B[F[0]].parts.length) || isLevelPart(B[F[0]].parts[F[1]].t) ||
      !S.modeOk(B[F[0]].parts[F[1]].t, modeIdx(F[2]), modeRigOf(extendedTree(tree), logicTree(tree)), S.mainIns(B[F[0]].parts[F[1]]))) { res.errors.push('That part cannot fail that way.'); return res; }
    var T = compile(tree, { engine: 'tree' });
    res.T = T;
    if (T.trueH < 0) { res.errors.push('That fault could never change anything here. Break a different part, or break it another way.'); return res; }
    if (!showsFree(T, T.trueH)) { res.errors.push('Nothing looks wrong at the start. Set the switches so a load or a meter on the top board shows the problem.'); return res; }
    // Every node that some test can read once every box and module is open.
    var all = { cfg: T.cfg0, pr: st0(T).pr, vis: (1 << T.nB) - 1, opn: T.B.map(function () { return 255; }) }, n;
    T.probe = []; T.freeAny = [];
    for (n = 0; n < T.nN; n++) { T.probe.push(nodeOk(T, all, n) ? 1 : 0); T.freeAny.push(isOut(T.nodes[n].t) ? 1 : 0); }
    var G = newGameT(T), groups = {};
    res.hyps0 = G.H.length;
    var seen = {};
    G.H.forEach(function (h) { seen[T.hyps[h].n] = 1; });
    res.suspects0 = Object.keys(seen).length;
    for (var i = 0; i < G.H.length; i++) {
      var sg = obsSignature(T, G.H[i]);
      if (groups[sg] !== undefined) {
        var x = T.hyps[groups[sg]], y = T.hyps[G.H[i]];
        res.errors.push(nm(B[x.b], x.p) + ' (' + S.MODES[x.m] + ') and ' + nm(B[y.b], y.p) + ' (' + S.MODES[y.m] + ') could never be told apart. Unseal a part, or add a meter that separates them.');
        return res;
      }
      groups[sg] = G.H[i];
    }
    var pr = par(T, { budget: budget });
    res.par = pr.par; res.exact = pr.exact; res.kind = pr.kind; res.nodes = pr.nodes; res.line = pr.line; res.parMs = pr.ms;
    // Par 0 has an empty line and is sound: what shows at the start already proves a part that can be fixed there (the
    // one-level engine accepts it too). An empty line with any other par means no line was found.
    res.ok = pr.par < 90 && (pr.par === 0 || !!pr.line.length);
    if (!res.ok) { res.errors.push('This system is too tangled to solve. Simplify it.'); return res; }
    res.parBill = parBillOf(T, { budget: budget });
    res.swapBill = swapBillOf(T);
    res.ms = Date.now() - t0;
    return res;
  }

  /* ---------- the manual, per board ---------- */
  function boardInfo(x, b) {
    var T = asT(x);
    if (!T.levels) return { b: 0, name: (T.rig && T.rig.title) || '', depth: 1, parent: -1, path: [0], boxes: [] };
    var path = [], a = b;
    while (a >= 0) { path.unshift(a); a = T.parent[a]; }
    var boxes = [];
    T.B[b].parts.forEach(function (p, q) { if (p.t === 'box') boxes.push({ p: q, board: p.b, name: T.B[p.b].name || p.n }); });
    return { b: b, name: T.B[b].name || '', line: T.B[b].line || '', depth: T.depth[b], parent: T.parent[b], path: path, boxes: boxes, outs: (T.B[b].outs || []).slice() };
  }
  // The test point table of board b: the healthy code at every part of the board under every switch setting (0 at a
  // box), the switches as { b, p }, the points that can be probed, and what to do before each can be (needs).
  function expected(x, b) {
    var T = asT(x);
    if (!T.levels) return S.expected(T);
    b = b || 0;
    var P = T.B[b].parts, out = { b: b, switches: T.sw.map(function (n) { return { b: T.nodes[n].b, p: T.nodes[n].p }; }), points: [], settings: [], needs: [] }, q, c;
    for (q = 0; q < P.length; q++) { var n0 = T.nodeOf[b][q]; if (n0 >= 0 && (!T.nodes[n0].part.s || isOut(T.nodes[n0].t))) out.points.push(q); }
    for (c = 0; c < T.nCfg; c++) {
      var on = [], codes = [];
      for (var s = 0; s < T.sw.length; s++) on.push((c >> s) & 1);
      for (q = 0; q < P.length; q++) codes.push(T.nodeOf[b][q] >= 0 ? T.healthy[c * T.nN + T.nodeOf[b][q]] : 0);
      out.settings.push({ cfg: c, on: on, start: c === T.cfg0, codes: codes });
    }
    var path = boardInfo(T, b).path, enters = [];
    for (var i = 1; i < path.length; i++) enters.push({ k: 'enter', b: path[i - 1], box: T.boxAt[path[i]] });
    for (q = 0; q < P.length; q++) {
      var nd = enters.slice(), mo = T.modOf[b][q];
      if (mo >= 0 && !T.mports[b][mo][q]) nd.push({ k: 'open', b: b, m: mo });
      out.needs.push(nd);
    }
    return out;
  }
  function manual(x, b) {
    var T = asT(x);
    if (!T.levels) return S.manual(T);
    b = b || 0;
    var bd = T.B[b], info = boardInfo(T, b), out = { title: T.tree.title || '', story: T.tree.story || '', board: info, parts: [], modules: [] }, q;
    for (q = 0; q < bd.parts.length; q++) {
      var p = bd.parts[q], n = T.nodeOf[b][q], e = { i: q, name: p.n, type: p.t };
      if (isLevelPart(p.t)) { e.typeName = LEVEL_PARTS[p.t].name; e.typeLine = LEVEL_PARTS[p.t].line; }
      else { e.typeName = S.PARTS2[p.t].name; e.typeLine = S.PARTS2[p.t].line; }
      if (p.t === 'box') e.box = { board: p.b, name: T.B[p.b].name || '', open: T.bill.enter[p.b], swap: T.bill.swapBox[p.b], penalty: LEVEL_SWAP[T.depth[b] - 1] };
      if (n >= 0) {
        e.expected = T.healthy[T.cfg0 * T.nN + n]; e.expectedName = S.sigName(e.expected);
        if (T.nodes[n].b !== b) e.node = { b: T.nodes[n].b, p: T.nodes[n].p };
        else { e.modes = S.modesFor(p.t, modeRigOf(T.ext, T.lg), S.mainIns(p)).map(function (m) { return S.MODES[m]; }); e.fix = T.bill.fix[n]; }
      }
      out.parts.push(e);
    }
    (bd.modules || []).forEach(function (m, k) { out.modules.push({ id: m.id, name: m.name, line: m.line || '', parts: m.parts.slice(), ports: Object.keys(T.mports[b][k]).map(Number), open: T.bill.open[b][k], swap: T.bill.swapMod[b][k], penalty: LEVEL_SWAP[T.depth[b] - 1] }); });
    out.bill = { rate: T.bill.rate, time: T.bill.time };
    return out;
  }

  /* ---------- sanitize and share codes ---------- */
  function str(s, max) { return typeof s === 'string' ? s.replace(/[^ -~]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : ''; }
  function costFields(x, ranges) {
    if (!obj(x)) return null;
    var out = null;
    for (var k in ranges) { if (x[k] === undefined || x[k] === null || x[k] === '') continue; var v = Number(x[k]); if (inRange(v, ranges[k][0], ranges[k][1])) { if (!out) out = {}; out[k] = v; } }
    return out;
  }
  var TIME_RANGES = { meter: [1, 120], scope: [1, 120], flip: [1, 120], reach: [0, 120] };
  function sanitizeTree(t) {
    try {
      if (!isTree(t) || !t.boards.length || t.boards.length > MAX_BOARDS) return null;
      if (oneLevel(t)) { var r = S.sanitize2(toRig(t)); return r ? fromRig(r) : null; }
      var nB = t.boards.length, boards = [], b, i, j;
      for (b = 0; b < nB; b++) {
        var bd = t.boards[b];
        if (!obj(bd) || !Array.isArray(bd.parts) || !bd.parts.length || bd.parts.length > LIMITS.parts) return null;
        var n = bd.parts.length, parts = [], seen = {}, maxX = 0, maxY = 0;
        for (i = 0; i < n; i++) {
          var p = bd.parts[i];
          if (!obj(p) || typeof p.t !== 'string' || (S.TYPES2.indexOf(p.t) < 0 && !isLevelPart(p.t))) return null;
          var x = Number(p.x), y = Number(p.y);
          if (!isInt(x, 0, LIMITS.cols) || !isInt(y, 0, LIMITS.rows) || seen[x + ',' + y]) return null;
          seen[x + ',' + y] = 1;
          if (p.i !== undefined && !Array.isArray(p.i)) return null;
          var ins = Array.isArray(p.i) ? p.i.map(Number) : [];
          var nameD = isLevelPart(p.t) ? LEVEL_PARTS[p.t].name : S.PARTS2[p.t].name;
          var q = { t: p.t, x: x, y: y, n: str(p.n, LIMITS.label) || nameD, i: ins };
          if (p.t === 'in') { q.k = Number(p.k); if (!isInt(q.k, 0, MAX_INS) || ins.length) return null; }
          else if (p.t === 'box') { q.b = Number(p.b); if (!isInt(q.b, 1, nB) || ins.length > MAX_INS) return null; }
          else if (p.t === 'port') { q.k = Number(p.k); if (!isInt(q.k, 0, MAX_OUTS) || ins.length !== 1) return null; }
          else {
            var su = null;
            if (p.u !== undefined && p.u !== null) {
              if (!Array.isArray(p.u) || p.u.length > S.MAX_SUPPORTS || p.u.length > ins.length) return null;
              su = p.u.map(function (k) { return typeof k === 'string' ? S.SUPPORT_KINDS.indexOf(k) : Number(k); });
              for (var ui = 0; ui < su.length; ui++) if (!isInt(su[ui], 0, S.SUPPORT_KINDS.length)) return null;
              if (su.length) q.u = su;
            }
            if (ins.length - (q.u ? q.u.length : 0) > S.INSMAX[p.t]) return null;
            if (p.t === 'switch') q.on = p.on ? 1 : 0;
            if (p.t === 'limit') { if (p.max === undefined || p.max === null) q.max = 2; else { q.max = Number(p.max); if (!isInt(q.max, 1, 4)) return null; } }
            if (p.s && !isOut(p.t)) q.s = 1;
            if (p.b && !isOut(p.t) && !q.s) q.b = 1;
            var pf = costFields(p.fix, { min: [0, S.BILL_LIMITS.min], usd: [0, S.BILL_LIMITS.usd] });
            if (pf) q.fix = pf;
          }
          parts.push(q);
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
        for (i = 0; i < n; i++) for (j = 0; j < parts[i].i.length; j++) {
          var s = parts[i].i[j];
          if (!isInt(s, 0, n) || isOut(parts[s].t) || parts[s].x >= parts[i].x) return null;
          if ((parts[s].t === 'box') !== (parts[i].t === 'port')) return null;   // only a port reads a box, and only a box
        }
        var nb = { id: str(bd.id, LIMITS.mid) || ('B' + (b + 1)), name: str(bd.name, LIMITS.mname) || ('Board ' + (b + 1)), cols: maxX + 1, rows: maxY + 1, parts: parts };
        var line = str(bd.line, LIMITS.mline);
        if (line) nb.line = line;
        if (b > 0) {
          if (!Array.isArray(bd.outs) || bd.outs.length > MAX_OUTS) return null;
          nb.outs = bd.outs.map(Number);
          for (j = 0; j < nb.outs.length; j++) if (!isInt(nb.outs[j], 0, n)) return null;
        }
        var op = costFields(bd.open, { min: [1, S.BILL_LIMITS.min] }), sw = costFields(bd.swap, { min: [0, S.BILL_LIMITS.min], usd: [0, S.BILL_LIMITS.usd] });
        if (op) nb.open = op;
        if (sw) nb.swap = sw;
        var mods = [];
        if (bd.modules !== undefined && bd.modules !== null) {
          if (!Array.isArray(bd.modules) || bd.modules.length > LIMITS.modules) return null;
          var owner = {}, ids = Object.create(null);   // no inherited names: a module may be called toString
          for (i = 0; i < bd.modules.length; i++) {
            var M = bd.modules[i];
            if (!obj(M) || !Array.isArray(M.parts) || !M.parts.length || (M.sub && M.sub.length)) return null;
            var mp = [];
            for (j = 0; j < M.parts.length; j++) { var k = Number(M.parts[j]); if (!isInt(k, 0, n) || owner[k] !== undefined) return null; owner[k] = i; mp.push(k); }
            mp.sort(function (u, v) { return u - v; });
            var id = str(M.id, LIMITS.mid) || ('M' + (i + 1));
            if (ids[id]) return null;
            ids[id] = 1;
            var mo = { id: id, name: str(M.name, LIMITS.mname) || ('Module ' + (i + 1)), line: str(M.line, LIMITS.mline), parts: mp };
            var mOp = costFields(M.open, { min: [1, S.BILL_LIMITS.min] }), mSw = costFields(M.swap, { min: [0, S.BILL_LIMITS.min], usd: [0, S.BILL_LIMITS.usd] });
            if (mOp) mo.open = mOp;
            if (mSw) mo.swap = mSw;
            mods.push(mo);
          }
        }
        nb.modules = mods;
        boards.push(nb);
      }
      var out = { v: 3, title: str(t.title, LIMITS.title) || 'Untitled system', story: str(t.story, LIMITS.story), author: str(t.author, LIMITS.author), boards: boards, fault: null };
      if (typeof t.skin === 'string' && /^[a-z]{1,16}$/.test(t.skin)) out.skin = t.skin;
      if (t.modes2) out.modes2 = 1;
      if (t.modes3) out.modes3 = 1;
      var shop = costFields(t.shop, { rate: [1, S.BILL_LIMITS.rate] }), time = costFields(t.time, TIME_RANGES);
      if (shop) out.shop = shop;
      if (time) out.time = time;
      var sh = shape(out);
      if (sh.err) return null;                         // a board in two boxes, a circle, an orphan, more than four levels
      var F = t.fault;
      if (Array.isArray(F) && F.length === 3) {
        var fb = Number(F[0]), fp = Number(F[1]), fm = modeIdx(typeof F[2] === 'string' ? F[2] : Number(F[2]));
        if (isInt(fb, 0, nB) && isInt(fp, 0, boards[fb].parts.length) && !isLevelPart(boards[fb].parts[fp].t) && fm >= 0 &&
          S.modeOk(boards[fb].parts[fp].t, fm, modeRigOf(extendedTree(out), logicTree(out)), S.mainIns(boards[fb].parts[fp]))) out.fault = [fb, fp, fm];
      }
      return out;
    } catch (e) { return null; }
  }
  function b64u(s) {
    var bytes = new TextEncoder().encode(s), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function encode(tree) {
    if (oneLevel(tree)) return S.encode2(toRig(tree));
    var c = sanitizeTree(tree);
    return c ? 'KSL1.' + b64u(JSON.stringify(c)) : null;
  }
  function decode(code) {
    try {
      // The same length the screens hand out and take (PLY_CODE_MAX, src/ext/svc-players.js): a code they let through is read.
      if (typeof code !== 'string' || code.length > 64000) return null;
      var mt = code.match(/KSL1\.([A-Za-z0-9_-]+)/);
      if (mt) return sanitizeTree(JSON.parse(unb64u(mt[1])));
      var r = S.decode2(code);
      return r ? fromRig(r) : null;
    } catch (e) { return null; }
  }

  /* ---------- flat form (see FLAT) ---------- */
  function flatten(tree) {
    var T = compile(tree, { engine: 'tree' }), n, i, b, q;
    if (T.nN > LIMITS.parts) return null;
    var depth = [], memo = {};
    function dep(x) { if (memo[x] !== undefined) return memo[x]; var d = 0, ins = T.nodes[x].ins; for (var z = 0; z < ins.length; z++) { if (ins[z] < 0) return 99; d = Math.max(d, dep(ins[z]) + 1); } memo[x] = d; return d; }
    for (n = 0; n < T.nN; n++) depth.push(dep(n));
    var cols = 0, rowsAt = {}, parts = [];
    for (n = 0; n < T.nN; n++) {
      if (depth[n] >= LIMITS.cols) return null;
      var y = rowsAt[depth[n]] || 0;
      if (y >= LIMITS.rows) return null;
      rowsAt[depth[n]] = y + 1;
      var src = T.nodes[n].part, p = { t: src.t, x: depth[n], y: y, n: src.n, i: T.nodes[n].ins.slice() };
      ['on', 'max', 's', 'b', 'fix', 'u'].forEach(function (k) { if (src[k] !== undefined) p[k] = src[k]; });
      if (src.t !== 'switch') delete p.on;
      parts.push(p);
      if (depth[n] + 1 > cols) cols = depth[n] + 1;
    }
    var mods = [], modOfBoard = [], own = [];
    for (b = 0; b < T.nB; b++) { modOfBoard.push(-1); own.push([]); }
    for (b = 1; b < T.nB; b++) { modOfBoard[b] = mods.length; mods.push({ id: T.B[b].id, name: T.B[b].name, line: T.B[b].line || '', parts: [] }); if (T.B[b].open) mods[mods.length - 1].open = T.B[b].open; if (T.B[b].swap) mods[mods.length - 1].swap = T.B[b].swap; }
    for (b = 0; b < T.nB; b++) (T.B[b].modules || []).forEach(function (m) { own[b].push(mods.length); var e = { id: m.id + '.' + b, name: m.name, line: m.line || '', parts: [] }; if (m.open) e.open = m.open; if (m.swap) e.swap = m.swap; mods.push(e); });
    for (n = 0; n < T.nN; n++) {
      var nd = T.nodes[n], mo = T.modOf[nd.b][nd.p];
      if (mo >= 0) mods[own[nd.b][mo]].parts.push(n);
      else if (nd.b > 0) mods[modOfBoard[nd.b]].parts.push(n);
    }
    // Nesting: a box's module holds its board's own modules and the modules of the boxes on that board.
    for (b = 0; b < T.nB; b++) {
      var P = T.B[b].parts;
      for (q = 0; q < P.length; q++) if (P[q].t === 'box') {
        var mo2 = T.modOf[b][q], holder = mo2 >= 0 ? own[b][mo2] : (b > 0 ? modOfBoard[b] : -1);
        if (holder >= 0) (mods[holder].sub = mods[holder].sub || []).push(modOfBoard[P[q].b]);
      }
      if (b > 0) for (i = 0; i < own[b].length; i++) (mods[modOfBoard[b]].sub = mods[modOfBoard[b]].sub || []).push(own[b][i]);
    }
    var rig = { v: 2, title: tree.title || '', story: tree.story || '', author: tree.author || '', cols: cols, rows: 1, parts: parts, modules: mods, fault: null };
    for (q in rowsAt) if (rowsAt[q] > rig.rows) rig.rows = rowsAt[q];
    if (tree.modes2 || T.ext) rig.modes2 = 1;
    if (tree.modes3) rig.modes3 = 1;
    if (tree.shop) rig.shop = tree.shop;
    if (tree.time) rig.time = tree.time;
    if (tree.fault) { var fnode = T.nodeOf[tree.fault[0]][tree.fault[1]]; if (fnode >= 0) rig.fault = [fnode, modeIdx(tree.fault[2])]; }
    if (S.structure(rig).length) return null;
    return { rig: rig, node: T.nodeOf, T: T };
  }

  /* ---------- a seeded generator of trees (for tests and random play) ---------- */
  // generateTree(seed, { depth 2 to 4, top: true (loads, gauges and switches only on the top board, flat-sized),
  // budget }): a tree that validates, or null after the tries.
  function generateTree(seed, opt) {
    opt = opt || {};
    var R = S.rng((seed ^ 0x1E7E15) >>> 0), maxD = Math.max(2, Math.min(MAX_LEVELS, opt.depth || 3)), topOnly = !!opt.top;
    function ri(a, c) { return a + Math.floor(R() * (c - a + 1)); }
    var MID = ['wire', 'wire', 'switch', 'fuse', 'buffer', 'regulator', 'filter', 'divider', 'wire'];
    for (var attempt = 0; attempt < 60; attempt++) {
      var boards = [], swCount = { n: 0 };
      var made = makeBoard(0, 1, 0, 0);
      if (made < 0) continue;
      // Drop the boards of boxes that were pruned, and renumber.
      var keepB = [0], bmap = {}, zz;
      bmap[0] = 0;
      for (zz = 0; zz < keepB.length; zz++) boards[keepB[zz]].parts.forEach(function (p) { if (p.t === 'box' && bmap[p.b] === undefined) { bmap[p.b] = keepB.length; keepB.push(p.b); } });
      boards = keepB.map(function (ob) { return boards[ob]; });
      boards.forEach(function (bd) { bd.parts.forEach(function (p) { if (p.t === 'box') p.b = bmap[p.b]; }); });
      if (boards.length < 2) continue;
      var tree = { v: 3, title: 'Generated system', story: 'Something is off.', author: 'Kaput', boards: boards, fault: null };
      if (structureTree(tree).length) { if (opt.debug) console.log(structureTree(tree)); continue; }
      if (topOnly && !flatten(tree)) continue;
      var T = compile(tree, { engine: 'tree' }), cands = [];
      for (var h = 0; h < T.hyps.length; h++) if (showsFree(T, h)) cands.push(h);
      for (var z = cands.length - 1; z > 0; z--) { var w = Math.floor(R() * (z + 1)), tmp = cands[z]; cands[z] = cands[w]; cands[w] = tmp; }
      // Prefer a fault below the top.
      cands.sort(function (u, v) { return T.depth[T.hyps[v].b] - T.depth[T.hyps[u].b]; });
      for (var c = 0; c < cands.length && c < 4; c++) {
        var y = T.hyps[cands[c]];
        tree.fault = [y.b, y.p, y.m];
        var v = validate(tree, opt.budget || 20000);
        if (v.ok) return tree;
      }
    }
    return null;
    function makeBoard(level, nIns, nOuts, slot) {
      var b = boards.length, parts = [], cols = level === 0 ? ri(4, 6) : ri(3, 4), byCol = [], x, i, k;
      boards.push(null);
      for (x = 0; x < cols; x++) byCol.push([]);
      if (level === 0) { parts.push({ t: 'supply', x: 0, y: 0, n: 'Supply 1', i: [] }); byCol[0].push(0); if (R() < 0.4) { parts.push({ t: 'clock', x: 0, y: 1, n: 'Clock 1', i: [] }); byCol[0].push(1); } }
      else for (k = 0; k < nIns; k++) { parts.push({ t: 'in', k: k, x: 0, y: k, n: 'In ' + (k + 1), i: [] }); byCol[0].push(parts.length - 1); }
      var boxes = 0, lastMid = cols - (level === 0 ? 2 : 1);
      for (x = 1; x <= lastMid; x++) {
        var cnt = ri(1, 3), y = 0;
        for (i = 0; i < cnt && y < LIMITS.rows; i++) {
          var prev = byCol[x - 1].filter(function (q) { return parts[q].t !== 'box' && !isOut(parts[q].t); });
          if (!prev.length) break;
          var feed = prev[Math.floor(R() * prev.length)];
          var canBox = level + 1 < maxD && boxes < 2 && x < lastMid && x + 1 <= lastMid && R() < 0.5;
          if (canBox) {
            var nI = prev.length > 1 && R() < 0.3 ? 2 : 1, feeds = nI === 2 ? prev.slice(0, 2) : [feed], nO = ri(1, 2);
            var bq = parts.length;
            parts.push({ t: 'box', x: x, y: y++, n: 'Unit ' + (b + 1) + '.' + (boxes + 1), i: feeds, b: -1 });
            byCol[x].push(bq);
            var child = makeBoard(level + 1, nI, nO, bq);
            if (child < 0) return -1;
            parts[bq].b = child;
            for (k = 0; k < nO && y < LIMITS.rows; k++) { parts.push({ t: 'port', x: x + 1, y: 4 + k, n: 'Port ' + (b + 1) + '.' + (boxes + 1) + '.' + (k + 1), i: [bq], k: k }); byCol[x + 1].push(parts.length - 1); }
            boxes++;
            continue;
          }
          var t = MID[Math.floor(R() * MID.length)];
          if (t === 'switch' && (level > 0 && topOnly || swCount.n >= 3)) t = 'wire';
          if (t === 'switch') swCount.n++;
          var pp = { t: t, x: x, y: y++, n: S.PARTS2[t].name + ' ' + (b + 1) + '.' + parts.length, i: [feed] };
          if (t === 'switch') pp.on = R() < 0.8 ? 1 : 0;
          if (prev.length > 1 && R() < 0.2) { pp.t = R() < 0.5 ? 'and' : 'or'; pp.i = [prev[0], prev[1]]; pp.n = S.PARTS2[pp.t].name + ' ' + (b + 1) + '.' + parts.length; }
          parts.push(pp); byCol[x].push(parts.length - 1);
        }
        // Dedupe rows: ports were placed at rows 4 and 5.
      }
      var lastCol = byCol[lastMid].filter(function (q) { return parts[q].t !== 'box' && !isOut(parts[q].t); });
      if (!lastCol.length) return -1;
      var outs = [];
      if (level === 0 || (!topOnly && R() < 0.4)) {
        var nL = level === 0 ? ri(2, 3) : 1;
        for (k = 0; k < nL; k++) { var fq = lastCol[k % lastCol.length]; parts.push({ t: R() < 0.3 ? 'meter' : 'load', x: lastMid + 1, y: k, n: (level === 0 ? 'Lamp ' : 'Led ') + (b + 1) + '.' + (k + 1), i: [fq] }); }
      }
      if (level > 0) for (k = 0; k < nOuts; k++) outs.push(lastCol[k % lastCol.length]);
      if (level > 0 && nOuts > lastCol.length) return -1;
      // Prune what feeds nothing (repeat), keeping boxes whose ports are read.
      var alive = parts.map(function () { return true; }), changed = true;
      while (changed) {
        changed = false;
        var used = {};
        parts.forEach(function (p, q) { if (alive[q]) p.i.forEach(function (s) { used[s] = 1; }); });
        outs.forEach(function (o) { used[o] = 1; });
        parts.forEach(function (p, q) { if (alive[q] && !isOut(p.t) && p.t !== 'in' && !used[q]) { alive[q] = false; changed = true; } });
      }
      // An unread port means its child output is unread: keep only boards whose every output is read.
      var map = {}, out = [];
      parts.forEach(function (p, q) { if (alive[q]) { map[q] = out.length; out.push(p); } });
      out.forEach(function (p) { p.i = p.i.map(function (s) { return map[s]; }); });
      for (i = 0; i < out.length; i++) if (out[i].t === 'box') {
        var read = {};
        out.forEach(function (p) { if (p.t === 'port' && p.i[0] === i) read[p.k] = 1; });
        var cb = boards[out[i].b];
        if (!cb) return -1;
        var keepO = [], remap = {};
        cb.outs.forEach(function (o, k2) { if (read[k2]) { remap[k2] = keepO.length; keepO.push(o); } });
        if (!keepO.length) return -1;
        cb.outs = keepO;
        out.forEach(function (p) { if (p.t === 'port' && p.i[0] === i) p.k = remap[p.k]; });
      }
      // Rows: give each column its own rows from 0.
      var rowAt = {};
      out.forEach(function (p) { rowAt[p.x] = rowAt[p.x] || 0; p.y = rowAt[p.x]++; });
      for (x in rowAt) if (rowAt[x] > LIMITS.rows) return -1;
      if (out.length > LIMITS.parts) return -1;
      var bd = { id: 'B' + (b + 1), name: level === 0 ? 'System' : 'Unit ' + b, parts: out, modules: [] };
      if (level > 0) bd.outs = outs.map(function (o) { return map[o]; });
      if (level > 0 && bd.outs.some(function (o) { return o === undefined; })) return -1;
      boards[b] = bd;
      return b;
    }
  }

  var api = { modeRigOf: modeRigOf, MAX_LEVELS: MAX_LEVELS, MAX_BOARDS: MAX_BOARDS, MAX_INS: MAX_INS, MAX_OUTS: MAX_OUTS, MAX_SWITCHES: MAX_SWITCHES, LEVEL_SWAP: LEVEL_SWAP, LEVEL_PARTS: LEVEL_PARTS,
    isTree: isTree, oneLevel: oneLevel, fromRig: fromRig, toRig: toRig, structure: structureTree, compile: compile, validate: validate,
    newGame: newGame, act: act, replay: replay, readings: readings, hypsLeft: hypsLeft, sure: sure, suggest: suggest, culprit: culprit,
    score: function (G) { return S.score(G); }, stars: function (G, p) { return S.stars(G, p); },
    par: par, parBill: parBill, swapBill: swapBill, expected: expected, manual: manual, board: boardInfo,
    sanitize: sanitizeTree, encode: encode, decode: decode, flatten: flatten, generate: generateTree,
    canEnter: function (G, box, b) { b = b === undefined ? G.cur : b; return !G.solved && !G.failed && !!((G.vis >> b) & 1) && isInt(box, 0, G.T.B[b].parts.length) && G.T.B[b].parts[box].t === 'box' && !closedAt(G.T, stOf(G), b, box); },
    canProbe: function (G, p, b) { b = b === undefined ? G.cur : b; return isInt(b, 0, G.T.nB) && isInt(p, 0, G.T.B[b].parts.length) && pointOk(G.T, stOf(G), b, p); },
    canFix: function (G, p, b) { b = b === undefined ? G.cur : b; var n = G.T.nodeOf[b] ? G.T.nodeOf[b][p] : -1; return n >= 0 && G.T.nodes[n].b === b && fixableNode(G.T, stOf(G), n); },
    // Internals for the tests.
    _: { search: search, listActions: listActions, done: done, st0: st0, after: after, evalAction: evalAction, playable: playable, priceLine: priceLine, billCost: billCost, fixAction: fixAction, allH: allH } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputLevels = api;
})(typeof window !== 'undefined' ? window : globalThis);
