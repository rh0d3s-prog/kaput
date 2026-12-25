/* The first-time look around (src/ext/walk.js): it starts once for a new player on Today, steps through five parts,
   closes three ways and stays closed, ends when the player leaves Today, never shows for a player past the basics,
   and plays again from You, Settings.
   Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');
const card = T => (/<section class="walk-card"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
const saved = T => { try { return JSON.parse(T.store['kaput.v1'] || '{}').x || {}; } catch (e) { return {}; } };

/* ---------- a new player on Today ---------- */
let T = boot({ starter: true, walk: true, hash: '#home' });
T.sane('today, the look around');
let c = card(T);
T.expect(!!c, 'a new player gets the look around on Today');
T.expect(/data-dismissible="walk-close"/.test(c) && /class="x-close" data-act="walk-close"/.test(c), 'it is a panel with an x');
T.expect(/role="dialog" aria-modal="true" aria-labelledby="walk-h" tabindex="-1"/.test(c), 'it is a dialog that can take the focus by keyboard');
T.expect(/A quick look around · 1 of 5/.test(c) && /<h2 id="walk-h">Play<\/h2>/.test(c), 'it opens on Play, step 1 of 5');
T.expect(/data-act="walk-close">Skip/.test(c) && /data-act="walk-next">Next/.test(c), 'Skip and Next');
T.expect(/class="walk-back"/.test(T.html()), 'the page behind is covered, so a click outside closes it');

const names = ['Play', 'Your shop', 'Learn', 'Community', 'You'];
for (let i = 1; i < names.length; i++) {
  T.click('walk-next');
  c = card(T);
  T.expect(new RegExp('<h2 id="walk-h">' + names[i] + '</h2>').test(c) && new RegExp((i + 1) + ' of 5').test(c), 'step ' + (i + 1) + ' is ' + names[i]);
}
T.expect(!/data-act="walk-next"/.test(c), 'the last step has no Next');
T.expect(/data-act="walk-back">Back/.test(c) && /data-act="walk-again">Replay/.test(c), 'it keeps Back, and has Replay');
T.expect(/data-act="walk-close">Exit/.test(c) && /data-act="walk-start">Start lesson 1</.test(c), 'Exit, and Start with the big card\'s own words');
T.click('walk-back');
T.expect(/<h2 id="walk-h">Community<\/h2>/.test(card(T)), 'Back goes back a step');
T.click('walk-next');
T.click('walk-again');
c = card(T);
T.expect(/<h2 id="walk-h">Play<\/h2>/.test(c) && /1 of 5/.test(c), 'Replay starts it again from step 1');
for (let i = 1; i < 5; i++) T.click('walk-next');
T.click('walk-close');
T.expect(!card(T) && /class="shell-sec pl/.test(T.html()), 'Exit ends it and stays on Today');
T.expect(saved(T).walk && saved(T).walk.done === 1, 'and it is saved as done');
T.sane('today after the look around');

// It does not come back on its own: not on a new render, not after a reload of the same save.
T.click('go', { to: 'learn' }); T.click('go', { to: 'home' });
T.expect(!card(T), 'it does not come back on Today');
let T2 = boot({ starter: true, walk: true, hash: '#home', store: T.store });
T.expect(!card(T2), 'nor after a reload');

/* ---------- Start: the big card's button, pressed for the player ---------- */
T = boot({ starter: true, walk: true, hash: '#home' });
for (let i = 1; i < 5; i++) T.click('walk-next');
T.click('walk-start');
T.expect(!card(T) && /class="play sig-play/.test(T.html()), 'Start opens lesson 1');
T.expect(saved(T).walk && saved(T).walk.done === 1, 'and the look around is done');

/* ---------- closing ---------- */
T = boot({ starter: true, walk: true, hash: '#home' });
T.click('walk-close');
T.expect(!card(T) && saved(T).walk && saved(T).walk.done === 1, 'its x closes it for good');
T = boot({ starter: true, walk: true, hash: '#home' });
T.key('Escape');
T.expect(!card(T) && saved(T).walk && saved(T).walk.done === 1, 'so does Escape');
T = boot({ starter: true, walk: true, hash: '#home' });
T.click('walk-next');
T.click('go', { to: 'work' });
T.expect(!card(T) && saved(T).walk && saved(T).walk.done === 1, 'pressing a tab leaves Today and ends it');
T.click('go', { to: 'home' });
T.expect(!card(T), 'and it stays ended');

/* ---------- again, from You ---------- */
T.click('go', { to: 'you' }); T.click('shell-sub', { sec: 'you', sub: 'Settings' });
T.expect(/data-act="walk-replay"><span class="row-title">Show me around/.test(T.html()), 'You has Show me around');
T.click('walk-replay');
c = card(T);
T.expect(/class="shell-sec pl/.test(T.html()), 'it goes to Today');
T.expect(!!c && /1 of 5/.test(c) && !/A quick look around/.test(c), 'and plays it from the start');
T.sane('the look around again');

/* ---------- who never gets it ---------- */
T = boot({ walk: true, hash: '#home' });   // starter off: a player past the basics, as far as the game knows
T.expect(!card(T), 'a player past the basics does not get it');
T = boot({ starter: true, hash: '#home' });
T.expect(!card(T), 'and the older tests never see it');
T = boot({ starter: true, walk: true });
T.expect(!card(T), 'the start screen comes first, without it');
T.click('go', { to: 'home' });
T.expect(!!card(T), 'and it starts on the first Today after it');
// Pick a shop on the start screen: the picker the player asked for comes alone; the look around waits for it to close.
T = boot({ starter: true, walk: true });
T.click('start-trade');
T.expect(!card(T) && T.html().includes('data-act="shop-set"'), 'Pick a shop opens the picker with no look around over it');
T.click('shop-close');
T.expect(!!card(T) && !T.html().includes('data-act="shop-set"'), 'and the look around starts once the picker is closed');

T.done();
