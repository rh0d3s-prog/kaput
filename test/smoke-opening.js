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
T.expect(['look', 'test1', 'test2', 'you'].indexOf(beat(T)) >= 0 || beat(T) === 'look', 'stray timers never jump past the call');
for (const bad of [{ open: 'x' }, { open: [1] }, { open: { done: '<script>' } }, { open: null }]) {
  const B = boot({ opening: true, store: { 'kaput.v1': JSON.stringify({ v: 1, x: bad }) } });
  B.sane('opening with a damaged save ' + JSON.stringify(bad));
}
/* ---------- the harness default: off ---------- */
T = boot();
T.expect(/class="start"/.test(T.html()) && !/class="op /.test(T.html()), 'other tests still open on the start screen');
T.done('opening');
