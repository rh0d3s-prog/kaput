/* Sprint's training brief: before a round is played, the player is shown what the screen is saying and how to work a
   board out, on a real board from that round's own maker, in the dress they have chosen.

   It is a few pages, one board and one caption each, and the player turns them: Next and Previous, or it turns by itself.
   What is on the pages came from a trial (2026-12-05): readers who had never seen the game were given the same
   fourteen boards under different briefs. With no brief, or with only a worked example, they picked the dead reading
   nearest the device instead of the first one from the supply, and all of them asked what the words mean and whether
   a blank is a bad sign. So the brief says, in this order:
     1. the machine when it works (what a working lamp or motor looks like here, and which way things run);
     2. the same machine now, and that the complaint names only what is wrong;
     3. what the words over the parts are, and that no word means not measured;
     4. the parts that may give nothing and be fine;
     5. the method: walk back from the complaint to where right turns to wrong, the first wrong from the supply;
     6. the answer on this board, and that a device fed properly has itself failed;
     7. one fault explains everything: when two sides are dead, look for what both depend on.
   Half-split and Call it open on the same first page and then tell their own method.

   Its own pace, not the job briefing's: a page turns by itself after TD_BASE seconds plus one per TD_CPS characters
   (quicker than a briefing, because Next is always there), and stops turning by itself once the player has turned
   one. Start is on every page. Replay goes back to the first. The x, a click outside and Escape only close.

   It opens by itself the first time a round is looked at (save.x.tri.demo, kept by triData) and from "Show me how"
   on Sprint's first screen after that. The board is from its own seed, never a board of the day: its answer is told. */
var TD_SEED = 20261205, TD_TYPES = { tri: 1, half: 1, call: 1 }, TD_BASE = 0.8, TD_CPS = 26, TD_MAX = 9;
var tdTimer = 0;
function tdOk(t) { return typeof t === 'string' && Object.prototype.hasOwnProperty.call(TD_TYPES, t); }
function tdSecs(text) { return Math.round(Math.min(TD_MAX, TD_BASE + String(text || '').length / TD_CPS) * 10) / 10; }
function tdMask(P, keep) { var m = 0; for (var i = 0; i < P.length && i < 30; i++) if (!keep[i]) m |= (1 << i); return m; }
function tdAnc(P, i, out) { out = out || {}; if (out[i]) return out; out[i] = 1; (P[i].i || []).forEach(function (j) { tdAnc(P, j, out); }); return out; }
function tdNames(list) { return list.length > 1 ? list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1] : list[0] || ''; }
// The example board of a round in a shop: the first from the example seed that shows what the pages talk about.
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
// The pages of a round's brief: [{ h (a two or three word heading), cap (HTML), opt (what sigBoardSVG picks out) }].
function tdBeats(type, b) {
  var P = b.rig.parts, now = sigReadMap(b.G).free, ok = sigFixedMap(b.G).free, bad = [], sym = {}, i, W = KS.skinWords(b.rig.skin);
  for (i = 0; i < P.length; i++) if ((P[i].t === 'load' || P[i].t === 'meter') && now[i] !== undefined && ok[i] !== undefined && now[i] !== ok[i]) { bad.push(i); sym[i] = 1; }
  var nm = function (k) { return '<b>' + esc(P[k].n) + '</b>'; }, up = function (s) { return '<b>' + esc(String(s).toUpperCase()) + '</b>'; };
  var chip = W.chip || ['none', 'low', 'normal', 'high'], glow = W.glow || ['off', 'weak', 'working', 'too strong'];
  var hasDev = P.some(function (p) { return p.t === 'load'; });
  // The words the devices on THIS board carry (sigDevWord, as the board and the complaint have them): a wiper is
  // "running" and a horn "sounding" where the skin's own word is "working". Those that fit pick(i), or every device.
  var devWords = function (map, pick, lv, dflt) {
    var out = [], all = [], add = function (list, w) { if (w && list.indexOf(w) < 0) list.push(w); };
    P.forEach(function (p, k) {
      if (p.t !== 'load') return;
      add(all, sigDevWord(b.rig.skin, p, lv));
      if (map[k] !== undefined && ((map[k] | 0) >> 1) === (lv >> 1) && pick(k)) add(out, sigDevWord(b.rig.skin, p, map[k]));
    });
    return out.length ? out : all.length ? all : [dflt];
  };
  var orList = function (list) { return list.length > 1 ? list.slice(0, -1).join(', ') + ' or ' + list[list.length - 1] : list[0]; };
  var well = devWords(ok, function () { return true; }, 4, glow[2]);
  var idle = devWords(now, function (k) { return !sym[k]; }, 0, glow[0]);
  var first = { h: 'When it works', cap: 'This is the machine with nothing wrong. Follow the arrows: that is the way it runs. ' + (hasDev ? 'Each device at the end says what it is doing: ' + orList(well.map(up)) + ' is a healthy one.' : 'The ' + esc(String(sbDress(b.shop).w.meter).toLowerCase()) + ' at the end reads ' + up(chip[2]) + '.'), opt: { fixed: true } };
  var words = { h: 'The words', cap: 'The word over a part is what comes out of it: ' + up(chip[2]) + ', ' + up(chip[1]) + ' or ' + up(chip[0]) + '. No word means nobody measured there. It is not a bad sign.', opt: {} };
  if (type === 'half') {
    var sus = {}, end = -1;
    KS.suspectParts(b.G.C, b.G.H).forEach(function (p) { sus[p] = 1; });
    for (i = 0; i < P.length; i++) if (P[i].t === 'meter' && sym[i]) end = i;
    if (end >= 0) sus[end] = 1;
    return [first,
      { h: 'Now it is broken', cap: (end >= 0 ? nm(end) + ' at the end shows ' + up(chip[0]) : 'The end of the line shows nothing') + ', and nothing has been measured yet. Any part on the line could be the fault.', opt: { sym: sym, cleared: tdMask(P, sus) } },
      { h: 'Halve it', cap: 'One reading will not find the fault, but it can rule out half the line. So measure in the middle, at ' + nm(b.cul) + '.', opt: { culprit: b.cul, culpritCls: 'fixed' } },
      { h: 'Why the middle', cap: 'If it reads right there, the fault is after it. If it reads wrong, the fault is that part or before it. Either way half are cleared.', opt: { culprit: b.cul, culpritCls: 'fixed' } },
      { h: 'Your turn', cap: 'Tap where you would measure first. Later a reading is already there, or a branch works: the middle is then the middle of what can still be at fault.', opt: {} }
    ];
  }
  if (type === 'call') {
    var fit = {};
    KS.suspectParts(b.G.C, b.G.H).forEach(function (p) { fit[p] = 1; });
    var fl = Object.keys(fit).map(Number), way = {};
    bad.forEach(function (d) { tdAnc(P, d, way); });
    return [first,
      { h: 'Now it is broken', cap: 'The complaint names only what is wrong: ' + sbSay(b), opt: { sym: sym } },
      words,
      { h: 'Walk back', cap: 'Follow the arrows back from the complaint and find where the readings stop being right.', opt: { sym: sym, cleared: tdMask(P, way) } },
      { h: 'Not yet', cap: 'Here ' + tdNames(fl.map(nm)) + ' both fit what is shown, and no reading tells them apart. That is <b>Not yet</b>.', opt: { cleared: tdMask(P, fit) } },
      { h: 'Proven', cap: 'Had only one part fitted, it would be <b>Proven</b>. Both kinds show the same number of readings, so look for the gap, not the count.', opt: { cleared: tdMask(P, fit) } }
    ];
  }
  var path = {};
  bad.forEach(function (d) { tdAnc(P, d, path); });
  var keepOff = {}, o = b.tdOff, D = sbDress(b.shop).w;
  keepOff[o] = 1;
  P.forEach(function (p, k) { if ((p.i || []).indexOf(o) >= 0) keepOff[k] = 1; });
  // Page two names the idle devices' own words; where that would run past what a phone shows, the first of them.
  var say2 = function (w) { return 'The complaint names only what is wrong: ' + sbSay(b) + ' A device that is ' + esc(w) + ' and not in the complaint is meant to be.'; };
  var cap2 = say2(orList(idle));
  if (cap2.replace(/<[^>]*>/g, '').length > 215) cap2 = say2(idle[0]);
  return [first,
    { h: 'Now it is broken', cap: cap2, opt: { sym: sym, cleared: tdMask(P, sym) } },
    words,
    { h: 'Nothing, and fine', cap: nm(o) + ' gives ' + up(chip[0]) + ', and that is right: it is off. ' + tdUp1(tdA(D.not, 'backup')) + ', and a part waiting on a second feed or a dashed line, can do the same. <b>The parts</b> lists them.', opt: { sel: 'p' + o, cleared: tdMask(P, keepOff) } },
    { h: 'How to find it', cap: 'Walk back from the complaint. The fault is where right turns to wrong: fed properly, gives the wrong thing. Take the first wrong reading from the supply, not the one nearest the device.', opt: { sym: sym, cleared: tdMask(P, path) } },
    { h: 'This one', cap: nm(b.cul) + ' is fed ' + up(chip[2]) + ' and gives ' + up(chip[0]) + ': tap it. If every reading on the way is right, the device itself has failed.', opt: { sym: sym, culprit: b.cul, culpritCls: 'fixed', cleared: tdMask(P, path) } },
    { h: 'Harder boards', cap: 'One fault explains all that is wrong. If ' + tdA(D.or, 'part that takes either feed') + ' gives nothing, both sides are dead: find the part both depend on. If ' + tdA(D.and, 'part that needs both feeds') + ' or ' + tdA(D.relay, 'relay') + ' gives nothing, one dead feed is enough.', opt: {} }
  ];
}
// "an interlock", "a sign-off": a shop's name for a part, lower case, with its article.
// (An "AND gate" keeps its capitals.)
// A shop whose name for the part is "Needs both" gets the plain words: "a needs both gives nothing" does not read.
// A name that takes no article ("Either pan", "Extra heat", "Backup heat", "Combine") is given as it is on the board,
// in bold: "an either pan gives nothing" and "a combine or an extra heat" do not read.
function tdA(name, plain) { var w = String(name && !/^needs both$/i.test(name) ? name : plain); if (/^either |heat$|^combine$/i.test(w)) return '<b>' + esc(w) + '</b>'; if (!/[A-Z]{2}/.test(w)) w = w.toLowerCase(); return (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + esc(w); }
function tdUp1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function tdShop() { return triDress() === 'mine' ? triMine() : 'field'; }
function tdMoving() { return typeof fxMotionOK === 'function' && fxMotionOK(); }
function tdPages(dm) { var b = dm && tdOk(dm.type) ? tdBoard(dm.type, tdShop()) : null; return b ? { b: b, beats: tdBeats(dm.type, b) } : null; }
function triDemoHTML() {
  var dm = app.triDemo, S = tdPages(dm);
  if (!S) return '';
  var type = dm.type, n = S.beats.length, i = Math.max(0, Math.min(n - 1, dm.i | 0)), bt = S.beats[i], last = i === n - 1;
  var o = { act: false, reveal: true, dev: true, arrows: true, up: 330 };
  Object.keys(bt.opt).forEach(function (k) { o[k] = bt.opt[k]; });
  var secs = tdSecs(String(bt.cap).replace(/<[^>]*>/g, '')), auto = !!dm.auto && tdMoving() && !last;
  var daily = type === 'tri' && !triToday(triData()), dots = '';
  dm.daily = daily;                                             // what the button says, for the press (tri-demo-start)
  for (var k = 0; k < n; k++) dots += '<button class="td-dot' + (k === i ? ' on' : '') + '" data-act="tri-demo-go" data-i="' + k + '" aria-label="Page ' + (k + 1) + ' of ' + n + '"' + (k === i ? ' aria-current="step"' : '') + '></button>';
  return '<aside class="sig-drawer fx-intro tri-demo" role="dialog" aria-label="How ' + TRI_TYPES[type].name + ' works" data-dismissible="tri-demo-close" data-n="' + (dm.n | 0) + '" data-i="' + i + '" style="--fx-d0:0s;--fx-t1:' + secs + 's;--fx-t2:0s">' +
    '<div class="tray-head"><h3>' + TRI_TYPES[type].name + ' · ' + esc(bt.h) + '</h3>' + closeX('tri-demo-close') + '</div>' +
    '<div class="fx-stage" aria-hidden="true"><div class="fx-b td-b">' + triBoardSVG({ rig: S.b.rig, G: S.b.G, layer: '' }, o) + '</div></div>' +
    '<div class="fx-caps td-caps"><p class="fx-cap td-c" role="status">' + bt.cap + '</p></div>' +
    '<div class="td-nav"><div class="td-dots" role="group" aria-label="Pages">' + dots + '</div>' + (auto ? '<div class="fx-prog" aria-hidden="true"><i></i></div>' : '') + '</div>' +
    // Previous and Next carry an id: the keyboard focus is found again by it after the page turns. Without one it was
    // looked up by data-act and data-i, which the dot of the page just opened also carries, and the dots come first.
    '<div class="actions"><button id="td-prev" class="btn small" data-act="tri-demo-go" data-i="' + (i - 1) + '"' + (i ? '' : ' disabled') + '>Previous</button>' +
    (last ? '<button class="btn small" data-act="tri-demo" data-t="' + type + '">Replay</button>' : '<button id="td-next" class="btn small tool" data-act="tri-demo-go" data-i="' + (i + 1) + '">Next</button>') +
    '<button class="btn' + (last ? ' tool' : '') + ' td-start" data-act="tri-demo-start">' + (daily ? 'Today’s run' : 'Start') + '</button></div></aside>';
}
// Turn the page by itself after its reading time, until the player turns one.
function tdArm() {
  clearTimeout(tdTimer);
  var dm = app.triDemo, S = tdPages(dm);
  if (!S || !dm.auto || !tdMoving() || (dm.i | 0) >= S.beats.length - 1) return;
  var n = dm.n, i = dm.i | 0, ms = tdSecs(String(S.beats[i].cap).replace(/<[^>]*>/g, '')) * 1000;
  tdTimer = setTimeout(function () {
    var d2 = app.triDemo;
    if (!d2 || d2 !== dm || d2.n !== n || (d2.i | 0) !== i || !d2.auto) return;
    if (app.screen !== 'sprint') { d2.auto = false; return; }   // the player is elsewhere: stop turning, so the page does not show as turning when they are back
    if (tdHidden()) { d2.away = true; return; }                 // the tab or app is out of sight: the page waits, and is given its time again on the way back (below)
    d2.i = i + 1;
    render();
    tdArm();
  }, ms);
}
function tdHidden() { try { return typeof document !== 'undefined' && document.hidden === true; } catch (e) { return false; } }
// Back in sight: a page that waited starts its reading time again, bar and all.
try {
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', function () {
    var dm = app.triDemo;
    if (!dm || !dm.away || tdHidden()) return;
    dm.away = false;
    if (app.screen !== 'sprint') { dm.auto = false; return; }
    if (dm.auto) { render(); tdArm(); }
  });
} catch (e) { /* no page to listen to */ }
// The first look at a round opens its brief once. Called by viewSprint for the round on show.
function triDemoFirst(type) {
  if (!tdOk(type) || app.triDemo) return;
  var d = triData();
  if (d.demo[type]) return;
  d.demo[type] = 1;
  persist();
  if (tdBoard(type, tdShop())) { app.triDemo = { type: type, n: 0, i: 0, auto: true }; tdArm(); }
}
ACT['tri-demo'] = function (el) {
  var r = app.tri, t = el && el.getAttribute('data-t');
  if ((r && r.active) || !tdOk(t)) return;
  app.triParts = false;
  app.triDemo = { type: t, n: ((app.triDemo && app.triDemo.n) | 0) + 1, i: 0, auto: true };
  render();
  tdArm();
};
ACT['tri-demo-go'] = function (el) {
  var dm = app.triDemo, v = String((el && el.getAttribute('data-i')) || ''), S = tdPages(dm);
  if (!S || !/^\d{1,2}$/.test(v)) return;
  dm.i = Math.max(0, Math.min(S.beats.length - 1, Number(v)));
  dm.auto = false;                                              // the player is turning the pages now
  clearTimeout(tdTimer);
  render();
};
ACT['tri-demo-close'] = function () { clearTimeout(tdTimer); app.triDemo = null; render(); };
ACT['tri-demo-start'] = function (el, ev) {
  var dm = app.triDemo, type = dm && tdOk(dm.type) ? dm.type : '';
  clearTimeout(tdTimer);
  app.triDemo = null;
  if (!type) { render(); return; }
  app.triType = type;
  // The run that counts starts only from a button that said so. A brief drawn after the day's run says Start; left
  // open over midnight, its Start is still a free run, and the new day's run waits on the first screen.
  triStart(type === 'tri' && dm.daily !== false && !triToday(triData()), type);
  if (typeof triStamp === 'function') triStamp(ev);
};
