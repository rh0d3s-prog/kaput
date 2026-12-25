/* The first-visit opening (src/ext/svc-opening.js): it plays in place of #start once, beat by beat; the player makes
   the call on its own tiny board (a wrong part says why, the right one fixes the sign); it ends on the goal and goes
   into lesson 1; Skip and Escape leave it for the start screen; it never comes back on its own, and the start
   screen offers it again. Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');
const saved = T => { try { return JSON.parse(T.store['kaput.v1'] || '{}').x || {}; } catch (e) { return {}; } };
const beat = T => (/class="op op-([a-z0-9]+)/.exec(T.html()) || [])[1] || '';

/* ---------- a first visit ---------- */
let T = boot({ opening: true });
T.sane('opening, first beat');
T.expect(beat(T) === 'dark', 'a first visit opens on the opening, not the start screen');
T.expect(/class="op-stamp op-kaput logo"[^>]*>KAPUT</.test(T.html()), 'KAPUT stamps across the dead sign');
T.expect(/data-act="op-skip">Skip</.test(T.html()), 'Skip is there from the first beat');
T.expect(!/<nav class="tabs/.test(T.html()), 'no tab bar over the scene');
T.expect(!saved(T).open, 'nothing is saved before the end');

const order = ['call', 'look', 'test1', 'test2', 'you'];
order.forEach(b => { T.click('op-next'); T.sane('opening, ' + b); T.expect(beat(T) === b, 'Next moves on to ' + b); });
let h = T.html();
T.expect(/120 V/.test(h) && /0 V/.test(h), 'both readings are on the board');
T.expect((h.match(/data-act="op-pick"/g) || []).length === 4, 'the player can tap any of the four parts');
T.expect(!/data-act="op-next"/.test(h), 'the call never moves on by itself or by Next');
T.expect(/<svg class="op-svg"[^>]*role="group" aria-label="The parts"/.test(h) && !/<svg class="op-svg"[^>]*aria-hidden/.test(h) && /role="button" tabindex="0" aria-label="Transformer"/.test(h), 'the parts to pick are named buttons, not inside a hidden drawing');
T.click('op-next');
T.expect(beat(T) === 'you', 'Next does nothing while it is the player’s call');

// A wrong pick says why, in plain words, and stays on the call.
T.click('op-pick', { p: '1' });
T.expect(beat(T) === 'you' && /class="op-msg">Not the switch/.test(T.html()), 'a wrong part says why it is not that one');
T.click('op-pick', { p: '3' });
T.expect(/Not the sign/.test(T.html()) && /op-p2 op-hint/.test(T.html()), 'after two misses the right part is hinted');
T.click('op-pick', { p: '__proto__' });
T.click('op-pick', { p: '9' });
T.expect(beat(T) === 'you', 'a bad part number changes nothing');

T.click('op-pick', { p: '2' });
T.sane('opening, fixed');
h = T.html();
T.expect(beat(T) === 'fixed' && /op-fixed"[^>]*>FIXED</.test(h) && /\+\$40/.test(h), 'the right part: FIXED, stars and the pay');
T.click('op-next');
T.sane('opening, goal');
h = T.html();
T.expect(beat(T) === 'goal' && /Grow your shop/.test(h) && /A bench in the shed/.test(h) && /The shop everyone sends to/.test(h), 'it ends on the goal: grow the shop');
T.expect(/data-act="op-play"[^>]*>[\s\S]*?Fix your first machine/.test(h) && /data-act="op-skip">Look around first/.test(h), 'one big way into a job, and a way to look around');
T.expect(saved(T).open && saved(T).open.done === 1, 'seen once it reaches the goal');

T.click('op-again');
T.expect(beat(T) === 'dark', 'Watch again plays it from the top');
T.runTimers(); T.runTimers();
T.click('op-skip');
T.expect(/class="start"/.test(T.html()) && !/class="op /.test(T.html()), 'Skip goes to the start screen');
T.expect(/data-act="op-replay"[^>]*>Intro</.test(T.html()), 'the start screen offers the intro again');

/* ---------- the big button goes into lesson 1 ---------- */
T = boot({ opening: true });
['call', 'look', 'test1', 'test2', 'you'].forEach(() => T.click('op-next'));
T.click('op-pick', { p: '2' }); T.click('op-next');
T.click('op-play');
T.expect(/screen-sigplay|sig-|class="bench/.test(T.html()) && !/class="op /.test(T.html()), 'Fix your first machine opens lesson 1');
T.expect(saved(T).shell && saved(T).shell.seen === 1, 'and the start screen counts as seen');

/* ---------- Escape, and it does not come back ---------- */
T = boot({ opening: true });
T.key('Escape');
T.expect(/class="start"/.test(T.html()) && saved(T).open && saved(T).open.done === 1, 'Escape skips to the start screen and is remembered');
const store = T.store;
T = boot({ opening: true, store });
T.expect(!/class="op /.test(T.html()), 'a later visit never plays it on its own');
T.click('op-replay');
T.expect(beat(T) === 'dark', 'Watch the intro plays it');
T.click('go', { to: 'home' });
T.expect(!/class="op /.test(T.html()), 'leaving the start screen ends it');

/* ---------- timers do not outlive their beat; damaged saves ---------- */
T = boot({ opening: true });
T.click('op-next'); T.click('op-next');
T.runTimers(); T.runTimers();
T.expect(beat(T) === 'look', 'with no motion a beat waits for Next: timers left by earlier beats move nothing');

/* ---------- with motion allowed it plays itself, one beat a timer ---------- */
{
  const MOTION = { matchMedia: () => ({ matches: false }) };
  let M = boot({ opening: true, globals: MOTION });
  M.expect(beat(M) === 'dark' && /class="op op-dark op-move"/.test(M.html()), 'with motion allowed the scene is marked as moving');
  M.expect(/class="link op-tap" data-act="op-next">Tap to go on</.test(M.html()) && !/>Next</.test(M.html()), 'and offers a tap to go on, not Next');
  ['call', 'look', 'test1', 'test2', 'you'].forEach(b => { M.runTimers(); M.expect(beat(M) === b, 'it moves on to ' + b + ' by itself'); });
  M.runTimers(); M.runTimers();
  M.expect(beat(M) === 'you' && /op-p2 op-hint/.test(M.html()), 'the player’s call never moves on by itself: it waits, and in time hints');
  M.sane('opening, self-playing, the call');
  // A tap moves on sooner; the timer of the beat that was left does not move the next one on as well.
  M = boot({ opening: true, globals: MOTION });
  M.click('op-next');
  M.runTimers();
  M.expect(beat(M) === 'look', 'after a tap, one round of timers moves one beat, not two');
  // Skip, then Intro: the timers left by the run that was skipped do not act on the new run.
  M = boot({ opening: true, globals: MOTION });
  M.click('op-next'); M.click('op-skip');
  M.expect(/class="start"/.test(M.html()), 'skipped part way');
  M.click('op-replay');
  M.expect(beat(M) === 'dark', 'Intro starts it over');
  M.runTimers();
  M.expect(beat(M) === 'call', 'the skipped run’s timers move nothing: the new run is one beat on, not two or three');
  // A page nobody is looking at (a background tab) holds its beat, and plays it again once it is shown.
  M = boot({ opening: true, globals: MOTION });
  M.sandbox.document.removeEventListener = () => {};
  M.sandbox.document.hidden = true;
  for (let k = 0; k < 4; k++) M.runTimers();
  M.expect(beat(M) === 'dark', 'with the page hidden the scene does not play on');
  M.sandbox.document.hidden = false;
  if (M.handlers.visibilitychange) M.handlers.visibilitychange({});
  M.expect(beat(M) === 'dark', 'shown again, it is still on the beat it held');
  M.runTimers();
  M.expect(beat(M) === 'call', 'and then it plays on as before');
}
for (const bad of [{ open: 'x' }, { open: [1] }, { open: { done: '<script>' } }, { open: null }]) {
  const B = boot({ opening: true, store: { 'kaput.v1': JSON.stringify({ v: 1, x: bad }) } });
  B.sane('opening with a damaged save ' + JSON.stringify(bad));
}
/* ---------- only a first visit: a played save with no open.done gets the start screen from About ---------- */
for (const x of [{ shell: { seen: 1 } }, { signal: { jobs: { 'g-lamp': { stars: 2, total: 3, par: 3, verdict: 'proven' } } } }]) {
  const P = boot({ opening: true, hash: '#you', store: { 'kaput.v1': JSON.stringify({ v: 1, x }) } });
  P.click('go', { to: 'start' });
  P.expect(/class="start"/.test(P.html()) && !/class="op /.test(P.html()), 'no opening for a save that is not new: ' + Object.keys(x)[0]);
  P.expect(/data-act="op-replay"[^>]*>Intro</.test(P.html()), 'the start screen still offers the intro');
  P.click('op-replay');
  P.expect(beat(P) === 'dark', 'and Intro plays it');
}
/* ---------- the harness default: off ---------- */
T = boot();
T.expect(/class="start"/.test(T.html()) && !/class="op /.test(T.html()), 'other tests still open on the start screen');
T.done('opening');
