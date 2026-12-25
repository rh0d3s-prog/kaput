/* feel: how a job looks and sounds as it opens, and as it is won or lost. Looks and sound only: no rule, score or
   saved result changes here.

   The motion set. Each motion has one meaning, and a job uses no other:
     ripple   the board has just opened: every part shimmies once, column by column, the way power reaches them.
     run      power runs down the wires. Only after the fix, on a board that shows everything.
     dance    the parts jump in a wave: the job was proven.
     pop      something arrives: a star, one at a time.
     shake    no: a wrong fix (the part you picked), a job lost (the board).
   Motion never marks a part before the player has fixed it: the ripple touches every part alike, and run, dance and
   the lamps waking happen only on a solved board.

   How it plugs in
   - The boards (src/ext/signal-board.js, tree.js) give every part and wire its column as `--fx-i`.
   - An AFTER_RENDER hook adds one class to the app's root for one draw: fx-in (the first draw of a job with its board in sight), fx-win (proven),
     fx-hunch (fixed, not proven), fx-bust (lost), fx-no (a wrong fix that did not end the job, or a false alarm, which does). src/ext/feel.css
     hangs every animation off those classes, behind prefers-reduced-motion. The next draw drops the class, so a
     redraw never replays a motion.
   - Sound: each shop has a sound family (src/synth.js, FAMILY). A job's board opens with the family's sting; a proven
     job plays the family's win in place of the plain fanfare. Both obey the Sound switch.
   - Settings, Play: Motion, Full or Less (save.x.ui.motion). Less stops every animation in the game, these and the
     older ones, and the short buzz on phones. */
var FX_SHOP = { auto: 'engine', engines: 'engine', motorcycles: 'engine', plumbing: 'water', garden: 'water', electrical: 'relay',
  cooking: 'flame', baking: 'flame', hvac: 'air', appliance: 'air', computers: 'chips', electronics: 'chips', logic: 'logic',
  clinical: 'pulse', money: 'till', grammar: 'keys', bikes: 'spokes', aviation: 'turbine', field: 'van' };
var FX_SKIN = { car: 'engine', plumbing: 'water', electric: 'relay', network: 'chips', phone: 'chips', process: 'till', aircraft: 'turbine',
  kitchen: 'flame', hvac: 'air', clinic: 'pulse', garden: 'water', bike: 'spokes', text: 'keys' };
function fxOwn(map, k) { return typeof k === 'string' && Object.prototype.hasOwnProperty.call(map, k) ? map[k] : ''; }
// The job on screen (flat or deep), or null.
function fxGame() { return app.screen === 'sigplay' ? app.sig || null : app.screen === 'treeplay' ? app.tree || null : null; }
// The sound family of the job on screen: its shop's, else its skin's, else none (the Academy has no shop sound).
function fxFamily() {
  var g = fxGame();
  if (!g) return '';
  if (g.src && g.src.kind === 'job' && g.src.set === ACAD_SET) return '';
  return fxOwn(FX_SHOP, typeof thShopFor === 'function' ? thShopFor() : '') || fxOwn(FX_SKIN, g.rig && g.rig.skin);
}
function fxLess() { var x = save.x && save.x.ui; return !!(x && typeof x === 'object' && x.motion === 'less'); }
function fxBuzz(pattern) {
  try { if (!fxLess() && typeof navigator !== 'undefined' && navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pattern); } catch (e) { /* a courtesy */ }
}
// Stars that can arrive one at a time: the same text as starStr, each earned star in its own box.
function fxStarStr(n) {
  n = Math.max(0, Math.min(3, n | 0));
  var h = '';
  for (var i = 0; i < n; i++) h += '<b class="fx-star" style="--fx-i:' + i + '">★</b>';
  return h + '<i>' + '★★★'.slice(0, 3 - n) + '</i>';
}
// The result is held back while the customer's question is open or a comeback is pending: the win waits with it.
function fxHidden(g) {
  try { return !!((typeof frAsking === 'function' && frAsking(g)) || (g === app.sig && typeof sigPending === 'function' && sigPending(g))); } catch (e) { return false; }
}
// A job with a voice of its own (a starter cranking) is heard as it opens: the shop's sting would talk over it.
function fxSting(g) {
  var fam = fxFamily();
  if (fam && !(typeof sigVoicesFor === 'function' && Object.keys(sigVoicesFor(g.src)).length)) sfx.voice('sting-' + fam);
}
// What this draw is to the job on screen: '' or one of in, win, hunch, bust, no. Each happens once per job
// (g.fx remembers), except no, which happens once per wrong fix.
function fxMoment(g) {
  if (!g || !g.G) return '';
  var G = g.G, f = g.fx && typeof g.fx === 'object' ? g.fx : (g.fx = { seen: 0, end: 0, wrong: G.wrong | 0 }), m = '';
  // A job met already finished (reopened on its result) plays nothing.
  if (!f.seen) { f.seen = 1; f.wrong = G.wrong | 0; f.end = G.solved || G.failed ? 1 : 0; f.rip = f.end; if (!f.end) fxSting(g); }
  // The ripple waits until the board is in sight: a job opens with its briefing over the board.
  // A bench picked up where it was left (src/ext/svc-resume.js) arrives with its old wrong fixes already made: they
  // are counted here as seen, so the next draw does not play one of them as new.
  if (!f.rip && !G.solved && !G.failed && g.drawer !== 'brief') { f.rip = 1; f.wrong = G.wrong | 0; return 'in'; }
  if ((G.solved || G.failed) && !f.end) {
    // A false alarm closes the job, but it is a wrong fix (charged, a good part replaced): it gets the wrong-fix
    // moment, never the stamp and confetti of a fix.
    var kind = G.solved ? (G.verdict === 'proven' || G.verdict === 'cleared' ? 'win' : G.verdict === 'false-alarm' ? 'no' : 'hunch') : 'bust';
    if (fxHidden(g)) {
      // The customer's question opens with the verdict already in sight: the big moment (src/ext/svc-impact.js)
      // lands now, and the board's own motion follows when the question closes. A pending comeback shows nothing yet.
      var pend = false;
      try { pend = g === app.sig && typeof sigPending === 'function' && !!sigPending(g); } catch (e) { pend = false; }
      if (!pend && !f.big && typeof fxBigMoment === 'function') { f.big = 1; fxBigMoment(kind, g); f.bigStars = typeof fxbStars === 'function' ? fxbStars() : 3; fxBuzz(FX_BUZZ[kind]); }
      return '';
    }
    // A closing wrong fix that already landed over the customer's question is not played a second time.
    f.end = 1; m = kind === 'no' && f.big ? '' : kind;
  }
  else if (!G.solved && !G.failed && (G.wrong | 0) > (f.wrong | 0)) m = 'no';
  f.wrong = G.wrong | 0;
  return m;
}
// One press can draw the screen more than once (a medal, a toast). The motion stays on the root for every draw of
// that press and is gone by the next one.
var fxHold = { m: '', g: null };
// The buzz on a phone: a win rolls, a wrong fix is one hard knock, a lost job knocks twice and drags.
var FX_BUZZ = { win: [30, 50, 70, 50, 130], hunch: 30, no: [110, 40, 60], bust: [120, 50, 120, 50, 260] };
AFTER_RENDER.push(function () {
  if (fxLess()) { $app.className += ' fx-less'; }
  var g = fxGame(), m = fxMoment(g);
  if (!m) { if (fxHold.m && fxHold.g === g && g && !fxLess()) $app.className += ' fx-' + fxHold.m; return; }
  if (!fxLess()) $app.className += ' fx-' + m;
  fxHold = { m: m, g: g };
  setTimeout(function () { fxHold = { m: '', g: null }; }, 0);
  if (m === 'in') return;
  if (typeof fxBigMoment === 'function' && !(g && g.fx && g.fx.big && m !== 'no')) fxBigMoment(m, g);
  if (!(g && g.fx && g.fx.big && m !== 'no')) fxBuzz(FX_BUZZ[m]);
  // The verdict landed while the customer's question was open, a star short. A right answer brings the third: the
  // full show plays now, once.
  else if (m === 'win' && g.fx.bigStars < 3 && typeof fxbStars === 'function' && fxbStars() >= 3 && typeof fxBig === 'function') { g.fx.bigStars = 3; fxBig('win', { stars: 3, word: 'Three stars' }); fxBuzz(FX_BUZZ.win); }
});
// A proven job sounds like its shop. Anything else that plays the fanfare (a right answer to the customer's
// question, off the bench) keeps the plain one.
// The shop's win is the verdict's own sound: only for a job that was proven (or an inspection cleared with proof),
// and once per job (g.fx.won), so the customer's question answered right on the same bench gets the plain one.
var fxPlainProven = sfx.proven, fxPlainHunch = sfx.hunch;
sfx.proven = function () {
  var fam = fxFamily(), g = fxGame(), G = g && g.G, f = g && g.fx && typeof g.fx === 'object' ? g.fx : null;
  var own = !!(fam && G && G.solved && (G.verdict === 'proven' || G.verdict === 'cleared') && !(f && f.won));
  if (f && G && G.solved) f.won = 1;
  return (own && sfx.voice('win-' + fam)) || fxPlainProven();
};
// The sound follows the moment (fxMoment): the benches play the not-proven chord for every solved job that is not
// 'proven'. An inspection cleared with proof is a win and sounds like one; a false alarm is a wrong fix, and its
// buzzer comes from the bench with the toast, so the chord of a fix that worked stays out of it.
sfx.hunch = function () {
  var g = fxGame(), v = g && g.G && g.G.solved ? g.G.verdict : '';
  return v === 'cleared' ? sfx.proven() : v === 'false-alarm' ? 0 : fxPlainHunch();
};

/* ---------- Settings, Play: Motion ---------- */
function fxSettingHTML() {
  var less = fxLess(), opts = [['full', 'Full'], ['less', 'Less']], dev = false;
  // A device that asks for less motion has already stopped the moving (the stylesheets sit behind that); the switch
  // still decides the buzz, and the row says so.
  try { dev = typeof window.matchMedia === 'function' && !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { dev = false; }
  return '<div class="set-row"><div><b>Motion</b><p class="muted">' + (dev ? 'This device keeps parts still. Less also stops the short buzz on a phone.' : 'Less stops parts moving and the short buzz on a phone.') + '</p></div>' +
    '<span class="ic-set" role="group" aria-label="Motion">' + opts.map(function (o) {
      var on = (o[0] === 'less') === less;
      return '<button class="btn small' + (on ? ' on' : '') + '" data-act="fx-motion" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>';
    }).join('') + '</span></div>';
}
ACT['fx-motion'] = function (el) {
  var v = el && el.getAttribute('data-v');
  if (v !== 'full' && v !== 'less') return;
  var x = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : {};
  x.motion = v;
  save.x.ui = x;
  persist();
  render();
};

/* ---------- the animated intro: a job opens by showing its system working, then the complaint ----------
   In place of the text briefing when a job opens (flat jobs; a deep job, a sentence and an Academy lesson keep the
   briefing). Two beats on a copy of the board that cannot be tapped:
     1. healthy: the parts arrive in the order power reaches them, power runs down the wires, the loads come alive.
     2. the complaint: the loads as the customer has them now; the ones that changed pulse (never on an inspection,
        where whether anything changed is the question). The story is the caption.
   It gives nothing away that the board and the manual do not: a gauge shows no needle, and in the complaint no wire
   runs, so nothing shows where the power stops. A system met before (same parts) opens on the complaint alone.
   Start, the x, a click outside and Escape all go to the board; Briefing opens the words; Replay runs the whole of
   it again from the top, and the briefing has a button to watch it again too.

   Pace. Nothing moves for FX_D0 seconds, so the eye has found the board and the first caption before it starts.
   Each beat then lasts as long as its caption takes to read: FX_BASE seconds to find the line plus one second per
   FX_CPS characters. Subtitles for adults are timed at about 17 characters a second when reading is all the viewer
   does; here the board is moving too, so it is 14. Beat 1 is never shorter than the power takes to cross the board
   (FX_COL seconds a column). The times go to the stylesheet as --fx-d0, --fx-col, --fx-t1 and --fx-t2, and a thin
   bar under the board shows how far along it is. The panel fills most of the window (src/ext/feel.css). Needs motion: with Motion on Less, or a device asking for less motion, the briefing
   opens as it always did. */
var FX_D0 = 1.2, FX_COL = 0.45, FX_CPS = 14, FX_BASE = 1.5, FX_READ_MAX = 20;
// Seconds a caption needs to be read once, with the board moving beside it.
function fxReadS(text) { return Math.round(Math.min(FX_READ_MAX, FX_BASE + String(text || '').length / FX_CPS) * 10) / 10; }
function fxMotionOK() {
  try { return !fxLess() && typeof window.matchMedia === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
}
function fxIntroKey(g) { return 's' + hashStr(g.rig.parts.map(function (p) { return p.t + ':' + p.n; }).join('|')).toString(36); }
function fxSeenMap() {
  var f = save.x && save.x.fx, s = f && typeof f === 'object' && !Array.isArray(f) ? f.seen : null;
  return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
}
function fxSeen(key) { return Object.prototype.hasOwnProperty.call(fxSeenMap(), key); }
function fxMarkSeen(key) {
  if (badKey(key) || fxSeen(key)) return;
  var s = fxSeenMap(), keys = Object.keys(s).filter(function (k) { return !badKey(k); }), out = {};
  keys.slice(-299).forEach(function (k) { out[k] = 1; });
  out[key] = 1;
  save.x.fx = { seen: out };
  persist();
}
function fxIntroCan(g) {
  return !!(g && g.rig && g.G && !g.G.solved && !g.G.failed && fxMotionOK() && !sigIsText(g.rig) && !(g.src && g.src.kind === 'job' && g.src.set === ACAD_SET));
}
// The intro is on screen: the briefing is open, and the intro has not been left (or was asked for again).
function fxIntroOn(g) { return fxIntroCan(g) && g.drawer === 'brief' && g.fxIntro !== 1 && (g.fxIntro === 'replay' || !g.G.tests); }
function fxNames(list, max) {
  var n = list.slice(0, max), more = list.length - n.length, s = n.length > 1 && !more ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n.join(', ');
  return more > 0 ? s + ' and ' + more + ' more' : s;
}
function fxIntroHTML(g) {
  var rig = g.rig, P = rig.parts, G = g.G, healthy = sigFixedMap(G).free, now = sigReadMap(G).free, R1 = { free: {}, meter: {}, scope: {}, sense: {} }, R2 = { free: {}, meter: {}, scope: {}, sense: {} }, sym = {}, i;
  for (i = 0; i < P.length; i++) {
    if (P[i].t !== 'load') continue;                                  // a gauge's value is the player's to read on the bench
    if (healthy[i] !== undefined) R1.free[i] = healthy[i];
    if (now[i] !== undefined) R2.free[i] = now[i];
    // An inspection asks whether anything is wrong at all: a pulse would answer it, so nothing is marked there.
    if (!G.C.inspect && healthy[i] !== undefined && now[i] !== undefined && healthy[i] !== now[i]) sym[i] = 1;
  }
  if (g.fxIntroFull === undefined) g.fxIntroFull = !fxSeen(fxIntroKey(g));
  var full = g.fxIntroFull !== false;
  var src = P.filter(function (p) { return !(p.i || []).length; }).map(function (p) { return p.n; }), loads = P.filter(function (p) { return (p.t === 'load' || p.t === 'meter') && (p.i || []).length; }).map(function (p) { return p.n; });
  // Where the power ends: the lamps and the gauges alike (a gauge is named, its reading stays the player's to take).
  var mid = P.length - src.length - loads.length;
  var c1 = 'Working as it should: from ' + fxNames(src, 2) + (mid > 0 ? ', through ' + plural(mid, 'part', 'parts') + (loads.length ? ',' : '') : '') + (loads.length ? ' to ' + fxNames(loads, 3) : '') + '.';
  var story = rig.story || 'Something is not right. Find it.', x0 = Infinity, x1 = -Infinity;
  for (i = 0; i < P.length; i++) { if (typeof P[i].x === 'number') { x0 = Math.min(x0, P[i].x); x1 = Math.max(x1, P[i].x); } }
  var cols = x1 >= x0 ? x1 - x0 + 1 : 1;
  var t1 = full ? Math.max(fxReadS(c1), Math.round((cols * FX_COL + 1.5) * 10) / 10) : 0, t2 = fxReadS(story);
  // A redraw while the intro is up (a phone turned on its side, a toast) builds it anew, and its animations with it.
  // Every delay in src/ext/feel.css starts from --fx-d0, so the time already played is taken off it: the new copy
  // carries on from where the old one was. Replay (a new fxIntroN) starts the clock again.
  var n = g.fxIntroN | 0, at = Date.now(), T = g.fxIntroT;
  if (!T || typeof T !== 'object' || T.n !== n || !(T.at <= at)) T = g.fxIntroT = { n: n, at: at };
  var d0 = Math.round(Math.max(-90, FX_D0 - (at - T.at) / 1000) * 100) / 100;
  var h = '<aside class="sig-drawer fx-intro' + (full ? '' : ' fx-short') + '" role="dialog" aria-label="' + (full ? 'How it works' : 'The complaint') + '" data-dismissible="sig-drawer-close" data-n="' + n + '" style="--fx-d0:' + d0 + 's;--fx-col:' + FX_COL + 's;--fx-t1:' + t1 + 's;--fx-t2:' + t2 + 's"><div class="tray-head"><h3>' + (full ? 'How it works' : 'The complaint') + '</h3>' + closeX('sig-drawer-close') + '</div>' +
    '<div class="fx-stage" aria-hidden="true">' + (full ? '<div class="fx-b fx-b1">' + sigBoardSVG(g, { up: 330, R: R1, wake: true }) + '</div>' : '') +
    '<div class="fx-b fx-b2">' + sigBoardSVG(g, { up: 330, R: R2, sym: sym }) + '</div></div>' +
    '<div class="fx-caps">' + (full ? '<p class="fx-cap fx-c1">' + esc(c1) + '</p>' : '') + '<p class="fx-cap fx-c2' + (story.length > 140 ? ' fx-long' : '') + '">' + esc(story) + '</p></div>' +
    '<div class="fx-prog" aria-hidden="true"><i></i></div>' +
    '<div class="actions"><button class="btn tool" data-act="sig-drawer-close">Start</button><button class="btn" data-act="fx-intro-replay">Replay</button><button class="btn" data-act="fx-intro-brief">Briefing</button></div></aside>';
  return h;
}
function fxIntroButton(g) { return fxIntroCan(g) ? '<button class="btn small quiet" data-act="fx-intro-replay">Watch it</button>' : ''; }
ACT['fx-intro-brief'] = function () { var g = app.sig; if (g) { g.fxIntro = 1; g.drawer = 'brief'; render(); } };
ACT['fx-intro-replay'] = function () { var g = app.sig; if (g && fxIntroCan(g)) { g.fxIntro = 'replay'; g.fxIntroFull = true; g.fxIntroN = (g.fxIntroN | 0) + 1; g.drawer = 'brief'; render(); } };
// Once the intro has been on screen its system counts as met; once the briefing is closed the intro is over.
AFTER_RENDER.push(function () {
  // Off the job's screen the intro is not on show, so its clock stops: come back to, it plays from the top.
  if (app.screen !== 'sigplay' && app.sig && app.sig.fxIntroT) app.sig.fxIntroT = null;
  var g = app.screen === 'sigplay' ? app.sig : null;
  if (!g || !g.rig) return;
  if (fxIntroOn(g)) fxMarkSeen(fxIntroKey(g));
  else if (g.drawer !== 'brief' && g.fxIntro !== 1) g.fxIntro = 1;
});
