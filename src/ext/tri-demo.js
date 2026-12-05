/* Sprint's example run-throughs: before a round is played, a board is worked through in front of the player.

   One example for each round (Triage, Half-split, Call it), on a real board from that round's own maker, in the dress
   the player has chosen. It is told in beats: the same board drawn once a beat with something picked out (the device
   complained of, the way back from it, a reading that is nothing and fine, the part at fault), each with a caption.
   A beat lasts as long as its caption takes to read (fxReadS in src/ext/feel.js, the pace of the animated briefing),
   nothing moves for the first FX_D0 seconds, and a bar shows how far along it is. Replay runs it again from the top.
   Start (or Today's run) does what the screen's own first button does; the x, a click outside and Escape only close.

   It opens by itself the first time a round is looked at (save.x.tri.demo, kept by triData) and from "Show me an
   example" on Sprint's first screen after that. With Motion on Less, or a device asking for less motion, the beats
   are a numbered list beside the finished board. The example is a board like any other, but its answer is given away,
   so it is never a board of the run of the day: it comes from its own seed. */
var TD_SEED = 20261205, TD_TYPES = { tri: 1, half: 1, call: 1 };
function tdOk(t) { return typeof t === 'string' && Object.prototype.hasOwnProperty.call(TD_TYPES, t); }
function tdMask(P, keep) { var m = 0; for (var i = 0; i < P.length && i < 30; i++) if (!keep[i]) m |= (1 << i); return m; }
function tdAnc(P, i, out) { out = out || {}; if (out[i]) return out; out[i] = 1; (P[i].i || []).forEach(function (j) { tdAnc(P, j, out); }); return out; }
function tdNames(list) { return list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0] || ''; }
// The example board of a round in a shop: the first from the example seed that shows what the captions talk about.
var tdCache = {};
function tdBoard(type, shop) {
  var key = type + '|' + shop;
  if (Object.prototype.hasOwnProperty.call(tdCache, key)) return tdCache[key];
  var found = null;
  for (var i = 0; i < 60 && !found; i++) {
    var b = null;
    try { b = triBoard(TD_SEED, i, type === 'half' ? 1 : 2, type, shop); } catch (e) { b = null; }
    if (!b) continue;
    var P = b.rig.parts;
    if (type === 'tri') {
      var st = {}, off = -1;
      b.G.steps.forEach(function (s) { if (s.k === 'meter') st[s.p] = s; });
      Object.keys(st).forEach(function (p) { if (off < 0 && st[p].val === st[p].exp && st[p].val === 0) off = Number(p); });
      if (P[b.cul].t === 'load' || !(P[b.cul].i || []).length || !st[b.cul] || st[b.cul].val === st[b.cul].exp || off < 0 || !sbSay(b)) continue;
      b.tdOff = off;
    } else if (type === 'call') {
      if (b.proven || b.left !== 2) continue;
    }
    found = b;
  }
  tdCache[key] = found;
  return found;
}
// The beats of a round's example: [{ cap (HTML), opt (what sigBoardSVG picks out) }].
function tdBeats(type, b) {
  var P = b.rig.parts, now = sigReadMap(b.G).free, ok = sigFixedMap(b.G).free, bad = [], sym = {}, all = {}, i;
  for (i = 0; i < P.length; i++) { all[i] = 1; if ((P[i].t === 'load' || P[i].t === 'meter') && now[i] !== undefined && ok[i] !== undefined && now[i] !== ok[i]) { bad.push(i); sym[i] = 1; } }
  var nm = function (k) { return '<b>' + esc(P[k].n) + '</b>'; };
  if (type === 'half') {
    var sus = {}, end = -1;
    KS.suspectParts(b.G.C, b.G.H).forEach(function (p) { sus[p] = 1; });
    for (i = 0; i < P.length; i++) if (P[i].t === 'meter' && sym[i]) end = i;
    if (end >= 0) sus[end] = 1;
    return [
      { cap: 'One line of parts. ' + (end >= 0 ? nm(end) + ' at the end shows nothing' : 'The end of it shows nothing') + ', and nothing has been measured yet.', opt: { sym: sym } },
      { cap: 'Any part on the line could be the fault. One reading will not find it, but it can rule out half of them.', opt: { cleared: tdMask(P, sus) } },
      { cap: 'So measure in the middle, at ' + nm(b.cul) + '. Right there, and the fault is after it. Wrong there, and it is that part or before it.', opt: { culprit: b.cul, culpritCls: 'fixed' } },
      { cap: 'Tap where you would measure first. Later a reading is already there, or a branch works: the middle is then the middle of what is left.', opt: { culprit: b.cul, culpritCls: 'fixed' } }
    ];
  }
  if (type === 'call') {
    var fit = {};
    KS.suspectParts(b.G.C, b.G.H).forEach(function (p) { fit[p] = 1; });
    var fl = Object.keys(fit).map(Number), way = {};
    bad.forEach(function (d) { tdAnc(P, d, way); });
    return [
      { cap: 'Some parts carry a reading and some do not. ' + sbSay(b), opt: { sym: sym } },
      { cap: 'Follow the arrows back from the complaint and find where the readings stop being right.', opt: { sym: sym, cleared: tdMask(P, way) } },
      { cap: 'Here ' + tdNames(fl.map(nm)) + ' both fit what is shown, and no reading tells them apart. That is <b>Not yet</b>.', opt: { cleared: tdMask(P, fit) } },
      { cap: 'Had only one part fitted, it would be <b>Proven</b>. Both kinds show the same number of readings, so look for the gap, not the count.', opt: { cleared: tdMask(P, fit) } }
    ];
  }
  var path = {};
  bad.forEach(function (d) { tdAnc(P, d, path); });
  var keepOff = {}, o = b.tdOff;
  keepOff[o] = 1;
  P.forEach(function (p, k) { if ((p.i || []).indexOf(o) >= 0) keepOff[k] = 1; });
  return [
    { cap: 'A board comes up with a reading on its parts. Nothing is marked good or bad.', opt: {} },
    { cap: 'The line under the question is the complaint: ' + sbSay(b), opt: { sym: sym, cleared: tdMask(P, sym) } },
    { cap: 'Follow the arrows back from it. Each reading should follow from what feeds that part.', opt: { sym: sym, cleared: tdMask(P, path) } },
    { cap: nm(o) + ' gives nothing, and that is right for what it is. What it feeds is not in the complaint.', opt: { sel: 'p' + o, cleared: tdMask(P, keepOff) } },
    { cap: nm(b.cul) + ' is fed properly and does not give what it should. That is the fault: tap it. Faster scores more; a miss costs 5 seconds, a skip 2.', opt: { sym: sym, culprit: b.cul, culpritCls: 'fixed', cleared: tdMask(P, path) } }
  ];
}
function tdShop() { return triDress() === 'mine' ? triMine() : 'field'; }
function triDemoHTML() {
  var dm = app.triDemo, type = dm && tdOk(dm.type) ? dm.type : '';
  if (!type) return '';
  var b = tdBoard(type, tdShop());
  if (!b) return '';
  var beats = tdBeats(type, b), g = { rig: b.rig, G: b.G, layer: '' }, moving = typeof fxMotionOK === 'function' && fxMotionOK(), d0 = typeof FX_D0 === 'number' ? FX_D0 : 1.2, at = d0, stage = '', caps = '', n = beats.length;
  var daily = type === 'tri' && !triToday(triData());
  beats.forEach(function (bt, i) {
    var plain = String(bt.cap).replace(/<[^>]*>/g, ''), t = typeof fxReadS === 'function' ? fxReadS(plain) : 6, last = i === n - 1;
    var o = { act: false, reveal: true, dev: true, arrows: true };
    Object.keys(bt.opt).forEach(function (k) { o[k] = bt.opt[k]; });
    var style = ' style="--d:' + at.toFixed(1) + 's;--t:' + t + 's"';
    if (moving || last) stage += '<div class="fx-b td-b' + (last ? ' td-last' : '') + '"' + style + '>' + sigBoardSVG(g, o) + '</div>';
    caps += moving ? '<p class="fx-cap td-c' + (last ? ' td-last' : '') + '"' + style + '><span class="td-n">' + (i + 1) + ' of ' + n + '</span> ' + bt.cap + '</p>' : '<li>' + bt.cap + '</li>';
    at += t;
  });
  var total = Math.round((at - d0) * 10) / 10;
  return '<aside class="sig-drawer fx-intro tri-demo' + (moving ? '' : ' tri-demo-still') + '" role="dialog" aria-label="An example of ' + TRI_TYPES[type].name + '" data-dismissible="tri-demo-close" data-n="' + (dm.n | 0) + '" style="--fx-d0:' + d0 + 's;--fx-t1:' + total + 's;--fx-t2:0s">' +
    '<div class="tray-head"><h3>' + TRI_TYPES[type].name + ': an example</h3>' + closeX('tri-demo-close') + '</div>' +
    '<div class="fx-stage" aria-hidden="true">' + stage + '</div>' +
    (moving ? '<div class="fx-caps td-caps">' + caps + '</div><div class="fx-prog" aria-hidden="true"><i></i></div>' : '<ol class="td-list">' + caps + '</ol>') +
    '<div class="actions"><button class="btn tool" data-act="tri-demo-start">' + (daily ? 'Today’s run' : 'Start') + '</button>' +
    (moving ? '<button class="btn" data-act="tri-demo" data-t="' + type + '">Replay</button>' : '') + '<button class="btn quiet" data-act="tri-demo-close">Not yet</button></div></aside>';
}
// The first look at a round opens its example once. Called by viewSprint for the round on show.
function triDemoFirst(type) {
  if (!tdOk(type) || app.triDemo) return;
  var d = triData();
  if (d.demo[type]) return;
  d.demo[type] = 1;
  persist();
  if (tdBoard(type, tdShop())) app.triDemo = { type: type, n: 0 };
}
ACT['tri-demo'] = function (el) {
  var r = app.tri, t = el && el.getAttribute('data-t');
  if ((r && r.active) || !tdOk(t)) return;
  app.triDemo = { type: t, n: ((app.triDemo && app.triDemo.n) | 0) + 1 };
  render();
};
ACT['tri-demo-close'] = function () { app.triDemo = null; render(); };
ACT['tri-demo-start'] = function () {
  var dm = app.triDemo, type = dm && tdOk(dm.type) ? dm.type : '';
  app.triDemo = null;
  if (!type) { render(); return; }
  app.triType = type;
  triStart(type === 'tri' && !triToday(triData()), type);
};
