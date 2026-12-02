/* blockmaker: make a service job from blocks (docs/design-trades.md, section 8), built on src/blocks.js.
   Five steps on one screen: start from a template, shape it (add, remove, wire and name blocks), break it (a
   realistic fault in plain words, or Surprise me), write the complaint (with a draft from what the customer would
   see), then check it (fair, par, par bill, too easy, too tedious) and playtest it blind.
   State: app.bm = { spec, sel, fault, title, story, checked, sheet, lab } (sheet: the open panel on phones; lab: a block
   name typed but not yet kept by Rename). Drafts: save.x.bmaker = { drafts: [{ at, spec, title, story, fault }] },
   at most 6, read defensively. Nothing here changes the engine or the blocks; every job it makes is an ordinary rig. */
var KB = window.KaputBlocks;
var BM_MAX_DRAFTS = 6;
var BM_TEMPLATES = [
  { id: 'nostart', name: 'A car that will not start', spec: { trade: 'car', blocks: [
      { id: 'bat', block: 'battery' }, { id: 'main', block: 'cable' }, { id: 'fb', block: 'fusebox' }, { id: 'key', block: 'ignition' },
      { id: 'rel', block: 'startrelay' }, { id: 'st', block: 'starter' }, { id: 'dash', block: 'gauge', label: 'Dash', names: { g: 'Dash lights' } }],
    wires: [{ from: 'bat.pos', to: 'main.feed' }, { from: 'bat.pos', to: 'dash.in' }, { from: 'main.out', to: 'fb.in' }, { from: 'fb.f1', to: 'key.feed' },
      { from: 'fb.f2', to: 'rel.feed' }, { from: 'key.start', to: 'rel.coil' }, { from: 'main.out', to: 'st.batt' }, { from: 'rel.out', to: 'st.trigger' }] } },
  { id: 'lights', name: 'Headlights', spec: { trade: 'car', blocks: [
      { id: 'bat', block: 'battery' }, { id: 'fb', block: 'fusebox' }, { id: 'sw', block: 'lightswitch' },
      { id: 'left', block: 'lamp', label: 'Left' }, { id: 'right', block: 'lamp', label: 'Right' }, { id: 'dash', block: 'gauge', label: 'Dash', names: { g: 'Dash lights' } }],
    wires: [{ from: 'bat.pos', to: 'fb.in' }, { from: 'bat.pos', to: 'dash.in' }, { from: 'fb.f1', to: 'sw.feed' }, { from: 'sw.out', to: 'left.feed' }, { from: 'sw.out', to: 'right.feed' }] } },
  { id: 'cooling', name: 'Cooling fan', spec: { trade: 'car', blocks: [
      { id: 'bat', block: 'battery' }, { id: 'fb', block: 'fusebox' }, { id: 'temp', block: 'tempsensor' }, { id: 'ecu', block: 'ecufan' },
      { id: 'fan', block: 'fan' }, { id: 'tg', block: 'gauge', label: 'Temp', names: { g: 'Temp gauge' } }],
    wires: [{ from: 'bat.pos', to: 'fb.in' }, { from: 'fb.f1', to: 'fan.feed' }, { from: 'fb.f2', to: 'temp.feed' }, { from: 'temp.temp', to: 'ecu.temp' },
      { from: 'temp.temp', to: 'tg.in' }, { from: 'ecu.cmd', to: 'fan.cmd' }] } },
  { id: 'charging', name: 'Charging system', spec: { trade: 'car', blocks: [
      { id: 'alt', block: 'alternator' }, { id: 'volts', block: 'gauge', label: 'Volt', names: { g: 'Volt gauge' } }, { id: 'fb', block: 'fusebox' },
      { id: 'left', block: 'lamp', label: 'Left' }, { id: 'right', block: 'lamp', label: 'Right' }],
    wires: [{ from: 'alt.bplus', to: 'volts.in' }, { from: 'alt.bplus', to: 'fb.in' }, { from: 'fb.f1', to: 'left.feed' }, { from: 'fb.f2', to: 'right.feed' }] } }
];
function bmCopy(x) { return JSON.parse(JSON.stringify(x)); }
function bmState() {
  if (!app.bm) app.bm = { spec: null, sel: '', fault: null, title: '', story: '', checked: null, from: '', sheet: '', lab: null };
  return app.bm;
}
function bmDrafts() {
  var x = save.x.bmaker, out = [];
  if (!x || typeof x !== 'object' || !Array.isArray(x.drafts)) return out;
  x.drafts.forEach(function (d) { if (d && typeof d === 'object' && d.spec && typeof d.spec === 'object' && Array.isArray(d.spec.blocks)) out.push(d); });
  return out.slice(0, BM_MAX_DRAFTS);
}
// The spec as assembled now: { ok, errors, rig, index, faults, fault }. Cached per render.
function bmAssemble(st) {
  var sp = bmCopy(st.spec);
  if (st.fault) sp.fault = st.fault;
  sp.title = st.title || 'Untitled job';
  sp.story = st.story || '';
  try { return KB.assemble(sp); } catch (e) { return { ok: false, errors: ['That system could not be built.'], faults: [] }; }
}
function bmBlockName(st, id) { var b = st.spec.blocks.find(function (x) { return x.id === id; }), B = b && KB.block(b.block); return b ? (b.label || (B && B.label) || id) + ' ' + (B ? B.name.toLowerCase() : '') : id; }
// Every wire into this block's input, and the outputs elsewhere that could feed it.
function bmPorts(st, b) {
  var B = KB.block(b.block), ins = (B && B.ports['in']) || [], out = [];
  ins.forEach(function (pt) {
    var to = b.id + '.' + pt.name, w = st.spec.wires.find(function (x) { return x.to === to; }), cands = [];
    if (!w) st.spec.blocks.forEach(function (o) {
      if (o.id === b.id) return;
      var OB = KB.block(o.block);
      ((OB && OB.ports.out) || []).forEach(function (op) { if (op.kind === pt.kind || op.kind === '*' || pt.kind === '*') cands.push(o.id + '.' + op.name); });
    });
    out.push({ name: pt.name, kind: pt.kind, to: to, from: w ? w.from : '', cands: cands });
  });
  return out;
}
function bmPortName(st, ref) { var m = /^([^.]+)\.(.+)$/.exec(ref); return m ? bmBlockName(st, m[1]) + ' (' + m[2] + ')' : ref; }

/* ---------- the screen ----------
   One screen. Phones: a header with three open buttons (Blocks, Fault,
   Check), the board taking what is left, a status line and the actions. Blocks, Fault and Check are bottom sheets
   (st.sheet). From 1040px: blocks on the left, the board in the middle, fault, complaint and checker on the right.
   A block's own settings are a sheet on every size (st.sel), over the blocks sheet when that is open, so Escape
   closes it first. Every sheet closes three ways (its x, a click outside, Escape) and closing commits nothing: a name
   typed for a block is kept only by Rename. Panels are always in the markup, so the fields keep their values. */
function bmPanel(st, key, title, body, head) {
  var open = st.sheet === key;
  return (open ? '<div class="bm-back"></div>' : '') + '<section class="bm-panel bm-p-' + key + (open ? ' open' : '') + '" id="bm-' + key + '"' +
    (open ? ' data-dismissible="bm-sheet-close" role="dialog" aria-labelledby="bm-' + key + '-h"' : '') + '><div class="bm-panel-head"><h2 id="bm-' + key + '-h">' + title + '</h2>' +
    (head || '') + (open ? closeX('bm-sheet-close') : '') + '</div>' + body + '</section>';
}
function bmOpener(st, key, label, extra) {
  return '<button class="btn small bm-open bm-open-' + key + '" data-act="bm-sheet" data-k="' + key + '" aria-haspopup="dialog" aria-expanded="' + (st.sheet === key) + '" aria-controls="bm-' + key + '">' + label + (extra || '') + '</button>';
}
function bmStartHTML() {
  var h = '<section class="section bm-start"><h2>1. Start from a template</h2><div class="bm-cards">';
  BM_TEMPLATES.forEach(function (t) { h += '<button class="btn bm-card" data-act="bm-template" data-id="' + esc(t.id) + '">' + esc(t.name) + '</button>'; });
  h += '<button class="btn bm-card quiet" data-act="bm-surprise">Surprise me: a random car system</button></div>';
  var dr = bmDrafts();
  if (dr.length) {
    h += '<h3>Your drafts</h3><div class="bm-cards">';
    dr.forEach(function (d, i) { h += '<button class="btn bm-card" data-act="bm-open" data-i="' + i + '">' + esc(d.title || 'Untitled job') + '</button>'; });
    h += '</div>';
  }
  return h + '</section>';
}
// A block's own settings: its name (kept by Rename), its inputs and what feeds them, its switches, and Remove.
function bmBlockSheet(st, sel) {
  var SB = KB.block(sel.block), name = typeof st.lab === 'string' ? st.lab : (sel.label || (SB && SB.label) || '');
  var h = '<p class="muted">' + esc(SB ? SB.line : '') + '</p>' +
    '<div class="field bm-rename"><label for="bm-label">Its name</label><span class="bm-rename-row"><input id="bm-label" maxlength="10" value="' + esc(name) + '">' +
    '<button class="btn small" data-act="bm-rename" data-id="' + esc(sel.id) + '">Rename</button></span></div>';
  bmPorts(st, sel).forEach(function (pt) {
    h += '<div class="bm-port"><b>' + esc(pt.name) + '</b> <span class="muted">(' + esc(pt.kind === '*' ? 'any' : pt.kind) + ')</span> ';
    if (pt.from) h += 'fed by ' + esc(bmPortName(st, pt.from)) + ' <button class="btn small quiet" data-act="bm-unwire" data-to="' + esc(pt.to) + '">Unplug</button>';
    else if (pt.cands.length) h += pt.cands.map(function (c) { return '<button class="btn small" data-act="bm-wire" data-from="' + esc(c) + '" data-to="' + esc(pt.to) + '">' + esc(bmPortName(st, c)) + '</button>'; }).join(' ');
    else h += '<span class="muted">Nothing here can feed it yet.</span>';
    h += '</div>';
  });
  // Switches: where each one starts. A fault that hides behind a switch needs it set the way the customer had it.
  ((SB && SB.parts) || []).filter(function (q) { return q.t === 'switch'; }).forEach(function (q) {
    var on = sel.on && typeof sel.on === 'object' && Object.prototype.hasOwnProperty.call(sel.on, q.key) ? !!sel.on[q.key] : !!q.on;
    h += '<div class="bm-port"><b>' + esc(String(q.n).replace('%', sel.label || SB.label)) + '</b> starts ' + (on ? 'on' : 'off') +
      ' <button class="btn small" data-act="bm-switch" data-id="' + esc(sel.id) + '" data-key="' + esc(q.key) + '">Start it ' + (on ? 'off' : 'on') + '</button></div>';
  });
  h += '<div class="actions"><button class="btn quiet" data-act="bm-remove" data-id="' + esc(sel.id) + '">Remove this block</button></div>';
  return fitSheet('bm-unpick', esc(bmBlockName(st, sel.id)), h, 'bm-block-sheet');
}
function viewBlockmaker() {
  var st = bmState(), h = topBar() + '<div class="bm-shop' + (st.spec ? ' bm-live' : '') + '">';
  if (!st.spec) {
    return h + '<header class="section fit-head bm-head"><h1>Make a job</h1><p class="lede fit-lede">Build a system from ready-made blocks, break it the way real things break, and see if it makes a fair puzzle.</p></header>' +
      bmStartHTML() + '</div>';
  }
  if (st.sheet && ['blocks', 'job', 'check'].indexOf(st.sheet) < 0) st.sheet = '';
  var A = bmAssemble(st), sel = st.spec.blocks.find(function (b) { return b.id === st.sel; });
  if (!sel) st.lab = null;
  var nOpen = 0;
  // 2. Shape it: the blocks.
  var blocks = '<ul class="bm-blocks">';
  st.spec.blocks.forEach(function (b) {
    var ports = bmPorts(st, b), open = ports.some(function (p) { return !p.from; });
    if (open) nOpen++;
    blocks += '<li class="bm-block' + (b.id === st.sel ? ' sel' : '') + (open ? ' open' : '') + '"><button class="link" data-act="bm-pick" data-id="' + esc(b.id) + '" aria-haspopup="dialog">' + esc(bmBlockName(st, b.id)) + '</button>' + (open ? ' <span class="chip">needs a wire</span>' : '') + '</li>';
  });
  blocks += '</ul><div class="field bm-add"><label for="bm-add-sel">Add a block</label><select id="bm-add-sel"><option value="">Choose a block…</option>';
  KB.BLOCKS.filter(function (B) { return B.trade === 'car' || B.trade === 'any'; }).forEach(function (B) {
    blocks += '<option value="' + esc(B.id) + '">' + esc(B.name) + '</option>';
  });
  blocks += '</select></div>';
  // The board, or why there is none yet. Before a fault is picked the system is drawn as a healthy inspection, the one
  // kind of rig with no fault. The checker's verdict is worked out once and shared by the status line and the panel.
  var board = '', v = null, fw = '';
  if (!A.ok) board = '<div class="bm-board bm-board-err"><h2>The system</h2><ul class="bm-errors">' + (A.errors || []).slice(0, 6).map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul></div>';
  else {
    var pr = bmCopy(A.rig);
    if (!st.fault) { pr.inspect = 1; pr.fault = null; }
    var v0 = KS.validate(pr, 200000), C = v0.C || null;
    board = '<div class="bm-board skin-' + esc(A.rig.skin || 'electric') + '">' + (C ? sigBoardSVG({ rig: pr, G: KS.newGame(C), src: { kind: 'maker' } }, { act: false, reveal: true }) : '') + '</div>';
    if (st.fault) v = KS.validate(A.rig, 200000);
    (A.faults || []).forEach(function (f) { if (st.fault && st.fault.block === f.block && st.fault.fault === f.index) fw = f.words; });
  }
  // 3. Break it, and 4. the complaint.
  var job;
  if (!A.ok) job = '<p class="muted">Wire every block first.</p>';
  else {
    job = '<div class="bm-faults"><label class="sr" for="bm-fault-sel">The fault</label><select id="bm-fault-sel"><option value="">Choose what is wrong…</option>';
    (A.faults || []).forEach(function (f) {
      var on = st.fault && st.fault.block === f.block && st.fault.fault === f.index;
      job += '<option value="' + esc(f.block + '|' + f.index) + '"' + (on ? ' selected' : '') + '>' + esc(f.words) + '</option>';
    });
    job += '</select><button class="btn small quiet" data-act="bm-break">Surprise me</button></div>' +
      '<h3>4. The complaint</h3><div class="field"><label for="bm-title">Title</label><input id="bm-title" maxlength="40" value="' + esc(st.title) + '"></div>' +
      '<div class="field"><label for="bm-story">What the customer says</label><textarea id="bm-story" maxlength="200" rows="3">' + esc(st.story) + '</textarea></div>' +
      '<div class="actions"><button class="btn small" data-act="bm-draft"' + (st.fault ? '' : ' disabled') + '>Draft it from what they would see</button></div>';
  }
  var good = !!(v && v.ok), dot = good ? '✓' : st.fault ? '!' : '';
  h += '<header class="section fit-head bm-head"><div class="fit-head-row"><h1>Make a job</h1><span class="bm-opens">' +
    bmOpener(st, 'blocks', 'Blocks', nOpen ? ' <span class="bm-dot" aria-label="' + nOpen + ' need a wire">' + nOpen + '</span>' : '') +
    bmOpener(st, 'job', 'Fault', st.fault ? '' : ' <span class="bm-dot" aria-label="none yet">!</span>') +
    bmOpener(st, 'check', good ? 'Fair' : 'Check', dot ? ' <span class="bm-dot' + (good ? ' ok' : '') + '" aria-hidden="true">' + dot + '</span>' : '') + '</span></div>' +
    '<p class="lede fit-lede bm-lede">Shape the system, break one part, and the checker says whether it makes a fair puzzle.</p></header>';
  h += '<div class="bm-main"><div class="bm-side bm-side-l">' + bmPanel(st, 'blocks', '2. Shape it', blocks, '<button class="btn small quiet bm-reset" data-act="bm-reset">Start again</button>') + '</div>';
  h += '<div class="bm-benchcol">' + board +
    '<p class="bm-status" role="status">' + (!A.ok ? 'The system is not whole yet.' : st.fault ? '<b>Fault:</b> ' + esc(fw) + (good ? ' · par ' + v.par : '') : 'No fault yet. Open Fault to break it.') + '</p>' +
    '<div class="actions bm-actions"><button class="btn tool" data-act="bm-play"' + (st.fault ? '' : ' disabled') + '>Playtest it blind</button><button class="btn" data-act="bm-save">Save draft</button>' +
    '<button class="btn" data-act="bm-code"' + (st.fault && A.ok ? '' : ' disabled') + '>Copy its code</button>' +
    (typeof plyShareButton === 'function' ? plyShareButton(st, A, v) : '') + '</div></div>';
  h += '<div class="bm-side bm-side-r">' + bmPanel(st, 'job', '3. Break it', job) + bmPanel(st, 'check', '5. Check it', A.ok ? bmCheckHTML(st, A, v) : '<p class="muted">Wire every block first.</p>') + '</div></div>';
  if (sel) h += bmBlockSheet(st, sel);
  else if (typeof plyShareSheet === 'function') h += plyShareSheet(st, A, v);      // Share with players (src/ext/svc-players.js)
  return h + '</div>';
}
// The checker: fair or not, par, the par bill, and the two warnings.
function bmCheckHTML(st, A, v) {
  if (!st.fault) return '<p class="muted">Pick a fault first.</p>';
  v = v || KS.validate(A.rig, 200000);
  if (!v.ok) return '<ul class="bm-errors">' + v.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>';
  var notes = [];
  if (v.par <= 1) notes.push('<li class="warn"><b>Too easy.</b> The readings anyone can see nearly give it away (par ' + v.par + '). Hide the symptom behind a switch, or break a part further from the loads.</li>');
  if (v.par > 10) notes.push('<li class="warn"><b>Too tedious.</b> Par is ' + v.par + ' tests. Put some parts in a box, or remove blocks the fault does not need.</li>');
  if (!st.story) notes.push('<li class="warn"><b>No complaint yet.</b> Write what the customer says, or draft it.</li>');
  return '<dl class="sig-kv bm-check"><div><dt>Fair</dt><dd>Yes: every suspect can be told apart.</dd></div><div><dt>Par</dt><dd>' + plural(v.par, 'test', 'tests') + '</dd></div>' +
    (v.parBill ? '<div><dt>Par bill</dt><dd>' + sigMoney(v.parBill.total) + '</dd></div>' : '') +
    '<div><dt>Suspects at the start</dt><dd>' + v.suspects0 + '</dd></div></dl>' + (notes.length ? '<ul class="bm-notes">' + notes.join('') + '</ul>' : '<p class="bm-ok">Ready to play.</p>');
}
SCREENS.blockmaker = viewBlockmaker;
HOME_ROWS.push({ section: 'make', order: 41, html: function () {
  var n = bmDrafts().length;
  return rowButton('blockmaker', 'Make a job', 'Build a system from blocks, break it, and test that it is fair.', n ? n + (n === 1 ? ' draft' : ' drafts') : 'New');
} });
HOME_ROWS.push({ section: 'make', order: 45, when: function () { return typeof SCREENS.players === 'function'; }, html: function () {
  return '<button class="row" data-act="make-shared"><span class="row-title">Your shared jobs</span><span class="row-desc">The jobs you have shared with players, and a job to play from a code.</span><span class="row-meta">Players</span></button>';
} });
// From Make, the players' page opens on Your jobs (src/ext/svc-players.js keeps its tab in app.fitTab.players).
ACT['make-shared'] = function () { app.fitTab = app.fitTab || {}; app.fitTab.players = 'mine'; go('players'); };

/* ---------- actions ---------- */
function bmFresh(spec, from) { var st = bmState(); st.spec = bmCopy(spec); st.sel = ''; st.fault = null; st.title = ''; st.story = ''; st.from = from || ''; st.sheet = ''; st.lab = null; }
// The panels: open one (a second press shuts it), and the close acts, which only close.
ACT['bm-sheet'] = function (el) {
  var st = bmState(), k = el && el.getAttribute('data-k');
  if (!st.spec || ['blocks', 'job', 'check'].indexOf(k) < 0) return;
  st.sheet = st.sheet === k ? '' : k;
  render();
};
ACT['bm-sheet-close'] = function () { var st = bmState(); st.sheet = ''; render(); };
ACT['bm-unpick'] = function () { var st = bmState(); st.sel = ''; st.lab = null; render(); };
ACT['bm-rename'] = function (el) {
  var st = bmState(), b = st.spec && st.spec.blocks.find(function (x) { return x.id === (el && el.getAttribute('data-id')); });
  if (!b || typeof st.lab !== 'string') return;
  b.label = st.lab.slice(0, 10);
  st.lab = null;
  render();
};
ON_INPUT['bm-label'] = function (t) { bmState().lab = String(t.value || '').slice(0, 10); };
ACT['bm-template'] = function (el) { var t = BM_TEMPLATES.find(function (x) { return x.id === el.getAttribute('data-id'); }); if (t) { bmFresh(t.spec, t.id); bmState().title = t.name; render(); } };
ACT['bm-surprise'] = function () {
  var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0, R = KB.generateSystem('car', seed, 1);
  if (!R.ok) { toast('Nothing came out of that roll. Try again.'); return; }
  bmFresh(R.spec, 'surprise');
  var st = bmState();
  if (R.fault) st.fault = { block: R.fault.block, fault: R.fault.index };
  st.title = R.rig.title || 'A random job';
  render();
};
ACT['bm-reset'] = function () { app.bm = null; render(); };
ACT['bm-pick'] = function (el) { var st = bmState(), id = el.getAttribute('data-id'); st.sel = st.sel === id ? '' : id; st.lab = null; render(); };
ACT['bm-add'] = function (el) {
  var st = bmState(), B = KB.block(el.getAttribute('data-block'));
  if (!st.spec || !B) return;
  if (st.spec.blocks.length >= 12) { toast('That is as many blocks as one bench takes.'); return; }
  var n = 1, id;
  do { id = B.id.slice(0, 6) + n++; } while (st.spec.blocks.some(function (b) { return b.id === id; }));
  st.spec.blocks.push({ id: id, block: B.id });
  st.sel = id; st.lab = null; st.fault = null;
  render();
};
ACT['bm-remove'] = function (el) {
  var st = bmState(), id = el.getAttribute('data-id');
  st.spec.blocks = st.spec.blocks.filter(function (b) { return b.id !== id; });
  st.spec.wires = st.spec.wires.filter(function (w) { return w.from.split('.')[0] !== id && w.to.split('.')[0] !== id; });
  st.sel = ''; st.lab = null; st.fault = null;
  render();
};
ACT['bm-wire'] = function (el) {
  var st = bmState(), from = el.getAttribute('data-from'), to = el.getAttribute('data-to');
  if (!st.spec || st.spec.wires.some(function (w) { return w.to === to; })) return;
  st.spec.wires.push({ from: from, to: to }); st.fault = null;
  render();
};
ACT['bm-switch'] = function (el) {
  var st = bmState(), b = st.spec && st.spec.blocks.find(function (x) { return x.id === el.getAttribute('data-id'); }), key = el.getAttribute('data-key');
  var B = b && KB.block(b.block), q = B && B.parts.find(function (x) { return x.key === key && x.t === 'switch'; });
  if (!q) return;
  b.on = b.on && typeof b.on === 'object' ? b.on : {};
  var now = Object.prototype.hasOwnProperty.call(b.on, key) ? !!b.on[key] : !!q.on;
  b.on[key] = now ? 0 : 1;
  render();
};
ACT['bm-unwire'] = function (el) { var st = bmState(), to = el.getAttribute('data-to'); st.spec.wires = st.spec.wires.filter(function (w) { return w.to !== to; }); st.fault = null; render(); };
ON_CHANGE['bm-fault-sel'] = function (t) { var st = bmState(), m = /^(.+)\|(\d+)$/.exec(String(t.value || '')); st.fault = m ? { block: m[1], fault: Number(m[2]) } : null; render(); };
ON_CHANGE['bm-add-sel'] = function (t) { if (t.value) ACT['bm-add']({ getAttribute: function () { return String(t.value); } }); };
ACT['bm-break'] = function () {
  var st = bmState(), sp = bmCopy(st.spec); sp.title = st.title || 'Untitled job'; sp.story = st.story;
  var R = KB.breakIn(sp, (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0, { minPar: 1 });
  if (!R.ok) { toast('No fault in this system makes a fair job. Add a gauge or a switch, then try again.'); return; }
  st.fault = { block: R.fault.block, fault: R.fault.index };
  // breakIn may have set a switch the other way, to where the customer noticed the fault: keep that setting.
  var base = KB.assemble(sp);
  if (base.ok && R.rig) Object.keys(base.index || {}).forEach(function (ref) {
    var i = base.index[ref], a = base.rig.parts[i], b = R.rig.parts[i], m = /^([^.]+)\.(.+)$/.exec(ref);
    if (!m || !a || !b || a.t !== 'switch' || !!a.on === !!b.on) return;
    var blk = st.spec.blocks.find(function (x) { return x.id === m[1]; });
    if (blk) { blk.on = blk.on && typeof blk.on === 'object' ? blk.on : {}; blk.on[m[2]] = b.on ? 1 : 0; }
  });
  render();
};
ACT['bm-draft'] = function () {
  var st = bmState(), A = bmAssemble(st);
  if (!A.ok || !st.fault) return;
  var v = KS.validate(A.rig, 200000);
  if (v.C) { st.story = KB.draftStory(v.C, { fresh: true }); render(); }
};
ON_INPUT['bm-title'] = function (t) { bmState().title = String(t.value || '').slice(0, 40); };
ON_INPUT['bm-story'] = function (t) { bmState().story = String(t.value || '').slice(0, 200); };
ACT['bm-play'] = function () {
  var st = bmState(), A = bmAssemble(st);
  if (!A.ok || !st.fault) return;
  sigStart(A.rig, { kind: 'random', level: 1, maker: true });
};
ACT['bm-save'] = function () {
  var st = bmState();
  if (!st.spec) return;
  var x = save.x.bmaker && typeof save.x.bmaker === 'object' ? save.x.bmaker : {}, dr = bmDrafts();
  dr.unshift({ at: Date.now(), spec: bmCopy(st.spec), title: st.title, story: st.story, fault: st.fault });
  x.drafts = dr.slice(0, BM_MAX_DRAFTS);
  save.x.bmaker = x;
  persist();
  toast('Draft saved.');
};
ACT['bm-open'] = function (el) {
  var d = bmDrafts()[Number(el.getAttribute('data-i'))];
  if (!d) return;
  bmFresh(d.spec, 'draft');
  var st = bmState();
  st.title = typeof d.title === 'string' ? d.title.slice(0, 40) : '';
  st.story = typeof d.story === 'string' ? d.story.slice(0, 200) : '';
  st.fault = d.fault && typeof d.fault === 'object' ? { block: String(d.fault.block), fault: Number(d.fault.fault) } : null;
  render();
};
ACT['bm-code'] = function () { var A = bmAssemble(bmState()); if (A.ok) copyText(KS.encode2(A.rig), 'Code copied. Anyone can play it from the code.'); };
