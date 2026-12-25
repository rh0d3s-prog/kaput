/* The opening: a short self-playing scene the very first time someone opens Kaput, in place of the start screen.

   Your shop's OPEN sign dies with a spark and KAPUT stamps across the screen. A tiny board of its own (wall plug,
   switch, transformer, sign: no job in the game uses it, so it gives no lesson's answer away) plays the method by
   itself: a free look, a test after the switch (power there), a test after the transformer (nothing). Then the
   player makes the call: they tap the part that failed. The sign blazes back on, FIXED, three stars, the pay. Last,
   the goal: grow a bench in the shed into the shop everyone sends to (the levels of Your shop, svc-myshop.js), and
   one big button into lesson 1.

   - Who sees it: a first visit that would open on #start (shell.js), with no open.done in the save. Skip (top
     corner, and Escape) goes to the start screen as before. The start screen gains "Watch the intro" to see it again.
   - Beats move on by themselves when motion is allowed (fxMotionOK); a tap on the scene moves on sooner. With less
     motion, or in the test harness, each beat waits for Next. The player's own pick never moves on by itself.
   - Nothing in a job, a result or the takings changes; the $40 is the scene's own.
   Saved: save.x.open = { done: 1 }, read defensively. The harness sets OPEN_FORCE = 'off' unless boot({ opening: true }). */
var OPEN_FORCE = null;
var OP_BEATS = ['dark', 'call', 'look', 'test1', 'test2', 'you', 'fixed', 'goal'];
var OP_MS = { dark: 3600, call: 3400, look: 3200, test1: 3000, test2: 3200, fixed: 4200 };
var OP_PARTS = ['Wall plug', 'Switch', 'Transformer', 'Sign'];
var OP_FAULT = 2;
var OP_WRONG = [
  'Not the plug. The meter read 120 V after the switch, so power got past the plug.',
  'Not the switch. 120 V came out of it: it is passing power on.',
  '',
  'Not the sign. It gets 0 V, so it has nothing to light with. Look just before it.'
];
var OP_CAP = {
  dark: ['', 'Something broke.'],
  call: ['Day one', 'Your shop’s sign is dead. Nobody can find you.'],
  look: ['Look · free', 'Look first. It costs nothing: the switch is on, the sign is dark.'],
  test1: ['Test · one at a time', 'Test after the switch: 120 V. Power gets that far.'],
  test2: ['Test · one at a time', 'Test after the transformer: 0 V. Power goes in, nothing comes out.'],
  you: ['Fix · when you are sure', 'Your call. Which part failed? Tap it.'],
  fixed: ['', 'You found it. You fixed it. You got paid.']
};
function opData() { var d = save.x.open; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
// A first visit only (the shell's own test for it): a save from before the opening, or one restored from a code, has
// been played, and its player opening About gets the start screen, with "Intro" there to watch it.
function opWants() { return OPEN_FORCE !== 'off' && !opData().done && !shellData().seen && !shellHasProgress(); }
function opMark() { if (!opData().done) { save.x.open = { done: 1 }; persist(); } }
function opMotion() { return typeof fxMotionOK === 'function' && fxMotionOK(); }
function opSnd(name) { try { if (sfx && typeof sfx[name] === 'function') sfx[name](); else if (SYNTH) SYNTH.play(name); } catch (e) { /* sound is a courtesy */ } }
// Leaving the start screen any way (a link, the hash, Back) ends the scene; coming back starts it over.
AFTER_RENDER.push(function () { if (app.screen !== 'start' && app.open) opLeave(); });

// One beat at a time. A timer moves an auto beat on, unless the player has moved it already (the token).
// The token counts up across runs, not within one: a timer left by a run that was skipped must not act on the next.
var opTok = 0;
function opSet(b, quiet) {
  var o = app.open;
  if (!o) return;
  o.b = b; o.t = ++opTok; o.msg = ''; o.hint = 0;
  if (b === 'goal') opMark();
  var tok = o.t;
  // The page is big: on a first visit the first beat would play out before anything is painted. Start it over once
  // the page has loaded, so the sign dies on screen.
  try {
    if (b === 'dark' && document.readyState && document.readyState !== 'complete' && window.addEventListener) {
      window.addEventListener('load', function () { setTimeout(function () { if (app.open && app.open.t === tok && app.screen === 'start') opSet('dark'); }, 150); });
      if (!quiet) render();
      return;
    }
  } catch (e) { /* no document here: play on */ }
  if (b === 'test1' || b === 'test2') opSnd('probe');
  if (b === 'fixed') { opSnd('swap'); opLater(tok, 700, function () { opSnd('proven'); }); opLater(tok, 1900, function () { opSnd('till'); }); }
  if (b === 'dark') opLater(tok, 1500, function () { opSnd('wrong'); });
  if (b === 'you') opLater(tok, 9000, function () { app.open.hint = 1; render(); });
  if (OP_MS[b] && opMotion()) opLater(tok, OP_MS[b], function () { opNext(); });
  if (!quiet) render();
}
// Timers still fire in a tab nobody is looking at (a link opened in the background). A beat whose timer comes due
// while the page is hidden holds, and plays again from its start once the page is shown; the player's own beat
// keeps what they did and only waits its time again.
function opLater(tok, ms, fn) {
  setTimeout(function () {
    if (!(app.open && app.open.t === tok && app.screen === 'start')) return;
    var held = false;
    try {
      if (document.hidden && document.addEventListener) {
        var shown = function () {
          if (document.hidden) return;
          document.removeEventListener('visibilitychange', shown);
          if (!(app.open && app.open.t === tok && app.screen === 'start')) return;
          if (OP_MS[app.open.b]) opSet(app.open.b); else opLater(tok, ms, fn);
        };
        document.addEventListener('visibilitychange', shown);
        held = true;
      }
    } catch (e) { held = false; /* no document here: play on */ }
    if (!held) fn();
  }, ms);
}
function opNext() {
  var o = app.open;
  if (!o || o.b === 'you' || o.b === 'goal') return;
  opSet(OP_BEATS[OP_BEATS.indexOf(o.b) + 1] || 'goal');
}
function opStart(again, quiet) { app.open = { b: 'dark', t: 0, again: again ? 1 : 0 }; opSet('dark', quiet); }
function opLeave() { app.open = null; opMark(); }

ACT['op-next'] = function () { opNext(); };
ACT['op-skip'] = function () { if (app.open) { opLeave(); render(); } };
ACT['op-again'] = function () { opStart(true); };
ACT['op-replay'] = function () { if (app.screen !== 'start') go('start'); opStart(true); };
ACT['op-pick'] = function (el) {
  var o = app.open, p = Number(el && el.getAttribute('data-p'));
  if (!o || o.b !== 'you' || !(p >= 0 && p < OP_PARTS.length) || p !== Math.floor(p)) return;
  if (p === OP_FAULT) { opSet('fixed'); return; }
  o.msg = OP_WRONG[p]; o.wrong = (o.wrong | 0) + 1; if (o.wrong >= 2) o.hint = 1;
  opSnd('wrong'); render();
};
ACT['op-play'] = function () {
  opLeave();
  if (!shellData().seen) { save.x.shell = { seen: 1 }; persist(); }
  if (typeof acadStart === 'function' && acadJobs().length) acadStart(0); else go('home');
};
try {
  document.addEventListener('keydown', function (ev) {
    if (!ev || ev.key !== 'Escape' || ev.defaultPrevented || !(app.screen === 'start' && app.open)) return;
    ACT['op-skip'](); if (ev.preventDefault) ev.preventDefault();
  });
} catch (e) { /* no document events here */ }

/* ---------- drawing ---------- */
var OP_X = [52, 136, 220, 304];
function opGlyph(i, x) {
  if (i === 0) return '<path class="op-g" d="M' + (x - 9) + ' 196h18v12a9 9 0 0 1-18 0z M' + (x - 5) + ' 196v-6 M' + (x + 5) + ' 196v-6"/>';
  if (i === 1) return '<circle class="op-g" cx="' + (x - 10) + '" cy="210" r="3"/><circle class="op-g" cx="' + (x + 10) + '" cy="210" r="3"/><path class="op-g" d="M' + (x - 8) + ' 208l17-10"/>';
  if (i === 2) return '<circle class="op-g" cx="' + (x - 5) + '" cy="205" r="9"/><circle class="op-g" cx="' + (x + 5) + '" cy="205" r="9"/>';
  return '<rect class="op-g" x="' + (x - 16) + '" y="196" width="32" height="18" rx="4"/><text class="op-gt" x="' + x + '" y="209">OPEN</text>';
}
function opBoard(o) {
  var b = o.b, pick = b === 'you', h = '<g class="op-board">' +
    '<rect class="op-paper" x="8" y="152" width="344" height="132" rx="10"/>' +
    '<path class="op-w op-w1" d="M80 205H108"/><path class="op-w op-w2" d="M164 205H192"/><path class="op-w op-w3" d="M248 205H276"/>';
  OP_PARTS.forEach(function (name, i) {
    var x = OP_X[i];
    // The hint is a pulse (svc-opening.css). With less motion the pulse is off, so the box is drawn lit instead.
    var hint = o.hint && i === OP_FAULT, lit = hint && !opMotion() ? ' style="stroke:var(--good);stroke-width:4"' : '';
    h += '<g class="op-part op-p' + i + (hint ? ' op-hint' : '') + '"' + (pick ? ' data-act="op-pick" data-p="' + i + '" role="button" tabindex="0" aria-label="' + name + (hint ? '. Hint: look at this one' : '') + '"' : '') + '>' +
      '<rect class="op-box"' + lit + ' x="' + (x - 30) + '" y="184" width="60" height="42" rx="7"/>' + opGlyph(i, x) +
      '<text class="op-lbl" x="' + x + '" y="244">' + name + '</text></g>';
  });
  // What the look found (free), then the two readings, each where it was taken.
  // On the player's beat the drawing is not hidden from a screen reader (opScene): the four parts are its buttons,
  // and these loose words stay out of it (the caption and the wrong-pick lines say them in full).
  var hid = pick ? ' aria-hidden="true"' : '';
  h += '<g class="op-tag op-tag1"' + hid + '><rect x="' + (OP_X[1] - 18) + '" y="254" width="36" height="18" rx="9"/><text x="' + OP_X[1] + '" y="267">on</text></g>' +
    '<g class="op-tag op-tag3"' + hid + '><rect x="' + (OP_X[3] - 22) + '" y="254" width="44" height="18" rx="9"/><text x="' + OP_X[3] + '" y="267">dark</text></g>' +
    '<g class="op-read op-r1"' + hid + '><path d="M178 205V176"/><circle cx="178" cy="205" r="4"/><rect x="152" y="156" width="52" height="20" rx="5"/><text x="178" y="170">120 V</text></g>' +
    '<g class="op-read op-r2 op-bad"' + hid + '><path d="M262 205V176"/><circle cx="262" cy="205" r="4"/><rect x="242" y="156" width="40" height="20" rx="5"/><text x="262" y="170">0 V</text></g>' +
    '<path class="op-hand" d="M0 0l0 18 5-5 4 9 4-2-4-9 7 0z"/></g>';
  return h;
}
function opScene(o) {
  // A picture, hidden from a screen reader, except on the player's beat: its four parts are buttons then, and a
  // button inside a hidden drawing has no name. There the drawing is a named group and only the shop front is hidden.
  var pick = o.b === 'you';
  return '<svg class="op-svg" viewBox="0 0 360 ' + (o.b === 'goal' ? '146' : '290') + '" ' + (pick ? 'role="group" aria-label="The parts"' : 'aria-hidden="true"') + ' focusable="false">' +
    '<defs><filter id="op-glow" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
    '<g class="op-front"' + (pick ? ' aria-hidden="true"' : '') + '><rect class="op-wall" x="20" y="8" width="320" height="130" rx="4"/>' +
    '<path class="op-awn" d="M20 8h320v20H20z"/><path class="op-stripe" d="M40 8v20M80 8v20M120 8v20M160 8v20M200 8v20M240 8v20M280 8v20M320 8v20"/>' +
    '<text class="op-fascia" x="180" y="44">YOUR SHOP</text>' +
    '<rect class="op-win" x="34" y="52" width="170" height="82" rx="3"/><rect class="op-spill" x="34" y="52" width="170" height="82" rx="3"/>' +
    '<rect class="op-door" x="256" y="56" width="62" height="82" rx="3"/><circle class="op-knob" cx="308" cy="98" r="3"/>' +
    '<rect class="op-frame" x="62" y="66" width="114" height="46" rx="10"/>' +
    '<text class="op-neon" x="119" y="101">OPEN</text>' +
    '<path class="op-spark" d="M176 62l10-10M180 72l14-2M170 56l2-12"/></g>' +
    (o.b === 'dark' ? '' : opBoard(o)) + '</svg>';
}
function opSteps(b) {
  var on = b === 'look' ? 0 : b === 'test1' || b === 'test2' ? 1 : b === 'you' || b === 'fixed' ? 2 : -1;
  return '<ol class="op-steps" aria-hidden="true">' + ['Look', 'Test', 'Fix'].map(function (s, i) { return '<li' + (i === on ? ' class="on"' : i < on ? ' class="done"' : '') + '>' + s + '</li>'; }).join('') + '</ol>';
}
function opLadder() {
  var L = typeof MS_LEVELS !== 'undefined' ? MS_LEVELS : [[0, 'A bench in the shed'], [0, ''], [0, ''], [0, ''], [0, ''], [0, 'The shop everyone sends to']];
  var n = L.length, h = '<div class="op-ladder" role="img" aria-label="' + esc('From ' + L[0][1].toLowerCase() + ' to ' + L[n - 1][1].toLowerCase()) + '"><svg viewBox="0 0 300 70" aria-hidden="true" focusable="false"><path class="op-lpath" d="M20 62H280"/>';
  for (var i = 0; i < n; i++) {
    var x = 20 + i * (260 / (n - 1)), s = 10 + i * 6;
    h += '<g class="op-bld op-l' + i + (i === 0 ? ' here' : '') + '"><path d="M' + (x - s / 2) + ' 62V' + (62 - s) + 'l' + (s / 2) + ' -' + (s / 3 + 2) + 'l' + (s / 2) + ' ' + (s / 3 + 2) + 'V62z"/></g>';
  }
  return h + '</svg><p><span class="here">You: ' + esc(L[0][1]) + '</span><span>Goal: ' + esc(L[n - 1][1]) + '</span></p></div>';
}
function opGoal() {
  var shops = typeof SHELL_SHOPS !== 'undefined' && SHELL_SHOPS.length ? SHELL_SHOPS.length : 19;
  return '<section class="op-goal" aria-labelledby="op-goal-h"><p class="op-eye">Your goal</p><h2 id="op-goal-h">Grow your shop</h2>' +
    '<p class="op-line">The jobs on a shop’s list pay. The pay grows your shop.</p>' + opLadder() +
    '<p class="op-line op-small">' + shops + ' shops to work in: cars, kitchens, computers, plumbing and more.</p>' +
    '<div class="op-go"><button class="btn tool op-big" data-act="op-play"><span aria-hidden="true">▶</span> Fix your first machine</button>' +
    '<button class="btn quiet" data-act="op-skip">Look around first</button></div>' +
    '<button class="link op-again" data-act="op-again">Watch again</button></section>';
}
function opHTML() {
  var o = app.open, b = o.b, cap = OP_CAP[b] || ['', ''], auto = opMotion() && !!OP_MS[b];
  var h = '<div class="op op-' + b + (opMotion() ? ' op-move' : ' op-still') + '" role="region" aria-label="Kaput: the opening"><h1 class="sr-only">Kaput</h1>' +
    '<div class="op-top">' + (b === 'goal' ? '' : '<button class="link op-skip" data-act="op-skip">Skip</button>') + '</div>';
  if (b === 'goal') return h + '<div class="op-stage op-stage-goal">' + opScene({ b: 'goal' }) + '</div>' + opGoal() + '</div>';
  h += '<div class="op-stage"' + (OP_MS[b] ? ' data-act="op-next"' : '') + '>' + opScene(o) +
    '<div class="op-stamp op-kaput logo" aria-hidden="true">KAPUT</div>' +
    (b === 'fixed' ? '<div class="op-stamp op-fixed" aria-hidden="true">FIXED</div>' : '') +
    '</div>';
  h += '<div class="op-foot">' + (b === 'fixed' ? '<div class="op-pay"><span class="op-stars" aria-label="Three stars"><i>★</i><i>★</i><i>★</i></span><b>+' + (typeof sigMoney === 'function' ? sigMoney(40) : '$40') + '</b></div>' : opSteps(b)) + (cap[0] ? '<p class="op-eye">' + cap[0] + '</p>' : '') +
    '<p class="op-cap" aria-live="polite">' + (o.msg ? '<span class="op-msg">' + esc(o.msg) + '</span>' : cap[1]) + '</p>' +
    '<div class="op-acts">' + (OP_MS[b] && !auto ? '<button class="btn tool" data-act="op-next">Next</button>' : '') +
    (auto ? '<button class="link op-tap" data-act="op-next">Tap to go on</button>' : '') + '</div></div>';
  return h + '</div>';
}

// The start screen: the opening the first time; afterwards the start screen as before, with a way to see it again.
var opStartView = SCREENS.start;
SCREENS.start = function () {
  if (app.open) return opHTML();
  if (opWants()) { opStart(false, true); return opHTML(); }   // drawn by this render, not another
  var h = opStartView(), link = '<button class="link start-skip" data-act="op-replay" aria-label="Watch the intro">Intro</button>';
  return h.indexOf('<div class="start-foot">') >= 0 ? h.replace('<div class="start-foot">', '<div class="start-foot">' + link) : h.replace(/<\/div>$/, link + '</div>');
};
