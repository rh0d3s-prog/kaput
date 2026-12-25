/* impact: the big moments (owner, 2026-12-23: "make winning and being wrong feel more epic or impactful").
   src/ext/feel.js decides what a draw is to the job on screen (win, hunch, bust, no) and moves the board. This file
   adds what happens over the whole screen and in the speaker, sized to what was earned:

     win    a proven job. A flash, rays behind a stamped word, confetti, and a fanfare that climbs one step per star.
            Three stars is the full show; one star is a smaller one.
     hunch  fixed without proof. A small stamp and a short sound: clearly less than a win, on purpose.
     no     a wrong fix. The screen edge flashes red, the word lands hard, a low thud under the buzzer.
     bust   the job is lost. The same, longer and heavier, and the board loses its color for a moment.

   Looks and sound only: no rule, score or saved result changes here, and nothing shown says where a fault is. The
   layer (#fx-layer in src/shell.html) takes no taps and is gone in under two seconds. Motion: Less and a device
   asking for less motion get the sound and no layer.

   Also here: a sound of its own for each reward (a rank, a streak mark, money, a medal), which all used one chime. */
(function () {
  if (!SYNTH || typeof SYNTH.addVoice !== 'function') return;
  // A voice's code arrives as parameters (src/synth.js params): the level, 1 to 3, carries the stars of a win.
  function n(p, dflt) { var v = p && p.level | 0; return v >= 1 && v <= 3 ? v : dflt; }
  SYNTH.addVoice('big-win', function (k, out, t, code) {
    var stars = n(code, 3), scale = [523, 659, 784, 1047, 1319, 1568], i;
    k.tone('sine', 110, t, 0.28, 0.5, out, { to: 55 });                      // the floor drops
    k.hiss('lowpass', 240, t, 0.16, 0.5, out);
    k.hiss('highpass', 5200, t + 0.05, 0.5, 0.07, out);                       // glitter
    for (i = 0; i < 3 + stars; i++) k.tone('triangle', scale[i], t + 0.1 + i * 0.075, 0.2, 0.1, out);
    for (i = 0; i < stars; i++) {                                           // one bell per star, as each star lands
      var at = t + 0.5 + i * 0.22, f = [1047, 1319, 1568][i];
      k.tone('sine', f, at, 0.34, 0.13, out);
      k.tone('sine', f * 2, at, 0.2, 0.05, out);
    }
    var end = t + 0.5 + stars * 0.22;
    if (stars === 3) {                                                      // the full chord, held
      [523, 659, 784, 1047].forEach(function (f) { k.tone('triangle', f, end, 0.7, 0.07, out, { vib: [5, 3] }); });
      k.hiss('highpass', 6500, end, 0.6, 0.06, out);
    }
    return end - t + (stars === 3 ? 0.85 : 0.3);
  });
  SYNTH.addVoice('big-hunch', function (k, out, t) {
    k.tone('sine', 150, t, 0.14, 0.25, out, { to: 90 });
    k.tone('triangle', 659, t + 0.12, 0.22, 0.07, out);
    return 0.45;
  });
  SYNTH.addVoice('big-no', function (k, out, t) {
    k.tone('sine', 95, t, 0.3, 0.6, out, { to: 38 });                        // thud
    k.hiss('lowpass', 160, t, 0.2, 0.7, out);
    k.tone('sawtooth', 196, t + 0.02, 0.26, 0.07, out, { to: 98 });
    k.tone('square', 139, t + 0.02, 0.22, 0.04, out, { to: 70 });
    return 0.5;
  });
  SYNTH.addVoice('big-bust', function (k, out, t) {
    k.tone('sine', 90, t, 0.45, 0.65, out, { to: 30 });
    k.hiss('lowpass', 150, t, 0.3, 0.8, out);
    [392, 330, 262, 196].forEach(function (f, i) { k.tone('sawtooth', f, t + 0.12 + i * 0.16, 0.24, 0.06, out, { to: f * 0.94 }); });
    k.tone('sine', 65, t + 0.8, 0.5, 0.4, out, { to: 32 });
    k.hiss('lowpass', 120, t + 0.8, 0.35, 0.5, out);
    return 1.5;
  });
  // Rewards.
  SYNTH.addVoice('rank-up', function (k, out, t) {
    k.tone('sine', 98, t, 0.2, 0.35, out, { to: 60 });
    [392, 523, 659, 784].forEach(function (f, i) { k.tone('triangle', f, t + 0.06 + i * 0.1, 0.22, 0.1, out); k.tone('sawtooth', f / 2, t + 0.06 + i * 0.1, 0.18, 0.025, out); });
    [784, 988, 1175].forEach(function (f) { k.tone('triangle', f, t + 0.5, 0.75, 0.07, out, { vib: [5, 3] }); });
    k.hiss('highpass', 6000, t + 0.5, 0.6, 0.05, out);
    return 1.4;
  });
  SYNTH.addVoice('streak', function (k, out, t) {
    [659, 784, 988, 1319].forEach(function (f, i) { k.tone('sine', f, t + i * 0.085, 0.3, 0.1, out); });
    k.hiss('highpass', 7000, t + 0.3, 0.3, 0.04, out);
    return 0.75;
  });
  SYNTH.addVoice('coin', function (k, out, t) {
    k.tone('square', 988, t, 0.06, 0.05, out);
    k.tone('square', 1319, t + 0.07, 0.3, 0.05, out);
    k.tone('sine', 2637, t + 0.07, 0.2, 0.03, out);
    return 0.45;
  });
  SYNTH.addVoice('medal', function (k, out, t) {
    k.hiss('bandpass', 3000, t, 0.05, 0.2, out, { q: 6 });                    // the ting of metal
    [880, 1109, 1319, 1760].forEach(function (f, i) { k.tone('sine', f, t + 0.04 + i * 0.07, 0.5, 0.08, out); });
    return 0.9;
  });
})();
sfx.rank = function () { return sfx.voice('rank-up') || sfx.chime(); };
sfx.streak = function () { return sfx.voice('streak') || sfx.chime(); };
sfx.coin = function () { return sfx.voice('coin') || sfx.chime(); };
sfx.medal = function () { return sfx.voice('medal') || sfx.chime(); };

var FXB_WORDS = { win: 'Proven', cleared: 'Cleared', hunch: 'Fixed', signed: 'Signed off', alarm: 'False alarm', no: 'Not it', bust: 'Job lost' };
var FXB_MS = { win: 2100, hunch: 1100, no: 800, bust: 1700, flash: 500 };
/* The held beat (v99). A fix is tried before it is judged: for FXB_HOLD ms the screen waits behind a veil with three
   dots and a short climbing tick, and everything that moves on the page stands still. Then the veil lifts on the
   verdict, whatever it is: the wait is the same for a right fix and a wrong one, so it says nothing. Only with
   motion on; with Motion on Less the verdict lands at once, as before. */
var FXB_HOLD = 650;
(function () {
  if (!SYNTH || typeof SYNTH.addVoice !== 'function') return;
  SYNTH.addVoice('big-hold', function (k, out, t) {
    for (var i = 0; i < 5; i++) k.tone('triangle', 196 * Math.pow(1.122, i), t + i * 0.115, 0.08, 0.045, out);
    return 0.62;
  });
})();
/* Nothing tells the verdict early. While a bench action runs (fxbGate, set in src/ext/z-beat.js) and while the
   screen is held, every sound, buzz and toast waits in a line and plays when the veil lifts. With no hold the line
   empties as the action returns, in order, so nothing changes. The tick of the wait itself passes (fxbPass). */
var fxbQ = [], fxbGate = 0, fxbHoldOn = false, fxbPass = 0;
function fxbDefer(fn) {
  return function () {
    if ((fxbGate || fxbHoldOn) && !fxbPass && fxbQ.length < 40) { fxbQ.push([fn, this, arguments]); return 1; }
    return fn.apply(this, arguments);
  };
}
function fxbFlush() {
  if (fxbGate || fxbHoldOn || !fxbQ.length) return;
  var q = fxbQ; fxbQ = [];
  q.forEach(function (c) { try { c[0].apply(c[1], c[2]); } catch (e) { /* one sound less */ } });
}
Object.keys(sfx).forEach(function (k) { if (typeof sfx[k] === 'function') sfx[k] = fxbDefer(sfx[k]); });
fxBuzz = fxbDefer(fxBuzz);
var fxbToast = toast;
toast = fxbDefer(toast);
// A wait the player walked away from: the sounds and the buzz in the line are let go, so none plays over the screen
// they went to. The toasts stay: what they say (a part billed, a medal) is still true and is not said anywhere else.
function fxbDropSound() { fxbQ = fxbQ.filter(function (c) { return c[0] === fxbToast; }); }
function fxbHolding(on) {
  fxbHoldOn = !!on;
  if (!on) fxbFlush();
  try { var r = document.documentElement; if (r && r.setAttribute) { if (on) r.setAttribute('data-fx-hold', '1'); else r.removeAttribute('data-fx-hold'); } } catch (e) { /* no root here */ }
}
var fxbT = 0;
// The job on screen (fxGame, src/ext/feel.js), or null.
function fxbJob() { try { return typeof fxGame === 'function' ? fxGame() : null; } catch (e) { return null; } }
/* The veil takes the taps of the wait (.fxl-hold, svc-impact.css); this takes its keys, so N, Escape or Enter cannot
   act on the page behind it. Heard on the window first, before any listener of the page. Keys with Ctrl, Alt or the
   command key, and Tab, stay the browser's. */
try {
  if (typeof window !== 'undefined' && window && typeof window.addEventListener === 'function') {
    var fxbKeyStop = function (ev) {
      if (!fxbHoldOn || !ev || ev.ctrlKey || ev.altKey || ev.metaKey) return;
      if (typeof ev.stopPropagation === 'function') ev.stopPropagation();
      if ((ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Escape') && typeof ev.preventDefault === 'function') ev.preventDefault();
    };
    window.addEventListener('keydown', fxbKeyStop, true);
    window.addEventListener('keyup', fxbKeyStop, true);
  }
} catch (e) { /* no window here */ }
function fxbLayer() { try { return typeof document !== 'undefined' && document.getElementById ? document.getElementById('fx-layer') : null; } catch (e) { return null; } }
function fxbRand(seed) { var s = seed % 2147483647 || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
// Confetti: n pieces thrown up and out from just above the middle, each with its own reach, turn and delay.
function fxbConfetti(n, seed) {
  var r = fxbRand(seed), h = '', i;
  for (i = 0; i < n; i++) {
    var ang = -Math.PI / 2 + (r() - 0.5) * 2.5, far = 28 + r() * 46;
    h += '<i class="fxl-c c' + (i % 5) + (i % 3 === 0 ? ' r' : '') + '" style="--dx:' + (Math.cos(ang) * far).toFixed(1) + 'vmin;--dy:' + (Math.sin(ang) * far).toFixed(1) + 'vmin;--rot:' + Math.round((r() - 0.5) * 1080) + 'deg;--d:' + Math.round(r() * 160) + 'ms"></i>';
  }
  return h;
}
/* The moment m ('win', 'hunch', 'no', 'bust', or 'flash' for a red edge with no word) over the whole screen.
   o.stars sizes a win; o.word replaces the stamped word. Returns what it did, for the tests: { m, stars, word }. */
function fxBig(m, o) {
  o = o || {};
  if (!Object.prototype.hasOwnProperty.call(FXB_MS, m)) return null;
  var stars = m === 'win' ? Math.max(1, Math.min(3, o.stars | 0 || 1)) : 0, word = m === 'flash' ? '' : String(o.word || FXB_WORDS[m]);
  var did = { m: m, stars: stars, word: word };
  app.fxBig = did;
  function sound() {
    if (m === 'win') sfx.voice('big-win', stars << 3);
    else if (m === 'hunch') sfx.voice('big-hunch');
    else if (m === 'bust') sfx.voice('big-bust');
    else sfx.voice('big-no');
  }
  var el = fxbLayer(), moving = !!el && !fxLess() && fxMotionOK(), hold = moving && o.hold > 0 ? Math.min(1500, o.hold) : 0;
  did.hold = hold;
  if (!hold) sound();
  if (!moving) return did;
  if (hold) {
    fxbPass++; try { sfx.voice('big-hold'); } finally { fxbPass--; }
    el.className = 'fxl fxl-hold';
    el.innerHTML = '<span class="fxl-wait"><i></i><i></i><i></i></span>';
    el.hidden = false;
    fxbHolding(true);
    clearTimeout(fxbT);
    // The verdict belongs to the screen and the job the wait began on. If the player is somewhere else when the wait
    // ends (the Back button, a key), the veil lifts and nothing is stamped or played over the new screen.
    var scr = app.screen, job = fxbJob();
    fxbT = setTimeout(function () {
      var gone = app.screen !== scr || fxbJob() !== job;
      if (gone) fxbDropSound();
      fxbHolding(false);
      if (gone) { el.hidden = true; el.innerHTML = ''; el.className = 'fxl'; return; }
      sound(); fxbShow(el, m, stars, word);
    }, hold);
    return did;
  }
  fxbShow(el, m, stars, word);
  return did;
}
function fxbShow(el, m, stars, word) {
  if (fxbHoldOn) fxbHolding(false);
  var h = '<b class="fxl-edge"></b>';
  if (m === 'win') h += (stars === 3 ? '<b class="fxl-rays"></b>' : '') + '<b class="fxl-ring"></b>' + fxbConfetti([0, 14, 26, 44][stars], Date.now());
  else if (m === 'hunch') h += fxbConfetti(6, Date.now());
  // A long word ("Three stars") is one line that must still fit a phone's width: it is stamped smaller (svc-impact.css).
  if (word) h += '<span class="fxl-word' + (word.length > 9 ? ' long' : '') + '"><b>' + esc(word) + '</b>' + (m === 'win' ? '<i>' + '★★★'.slice(0, stars) + '</i>' : '') + '</span>';
  el.className = 'fxl fxl-' + m + (stars ? ' s' + stars : '');
  el.innerHTML = h;
  el.hidden = false;
  clearTimeout(fxbT);
  fxbT = setTimeout(function () { el.hidden = true; el.innerHTML = ''; el.className = 'fxl'; }, FXB_MS[m]);
}
// The stars the result on screen shows now.
// Counted from the result's own elements: a player's title or story may hold the same words as text.
function fxbStars() {
  try {
    if ($app.querySelectorAll) return Math.min(3, $app.querySelectorAll('.stars .fx-star').length);
    return Math.min(3, ($app.innerHTML.match(/class="fx-star"/g) || []).length);
  } catch (e) { return 0; }
}
// feel.js calls this with the moment of the draw and the job on screen.
function fxBigMoment(m, g) {
  if (m !== 'win' && m !== 'hunch' && m !== 'no' && m !== 'bust') return null;
  var stars = 0, word = '';
  stars = fxbStars();
  if (m === 'win' && g && g.G && g.G.verdict === 'cleared') word = FXB_WORDS.cleared;
  // The word is true to the result under it: a sign-off on a hunch fixed nothing, and a false alarm is not a fix.
  else if (m === 'hunch' && g && g.G && g.G.verdict === 'cleared-hunch') word = FXB_WORDS.signed;
  else if (m === 'no' && g && g.G && g.G.solved && g.G.verdict === 'false-alarm') word = FXB_WORDS.alarm;
  return fxBig(m, { stars: stars, word: word, hold: FXB_HOLD });
}
