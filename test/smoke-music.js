/* Music (src/ext/music.js): which track plays where, the Sound switch and the Music setting, a missing file, a hidden
   tab, damaged settings, and a browser with no audio at all. Audio is faked: nothing here makes a sound. */
'use strict';
const { boot } = require('./harness.js');

function fakeAudio(made) {
  function A() { this.paused = true; this.volume = 1; this.src = ''; this.ev = {}; this.plays = 0; this.currentTime = 0; made.push(this); }
  A.prototype.play = function () { this.paused = false; this.plays++; return Promise.resolve(); };
  A.prototype.pause = function () { this.paused = true; };
  A.prototype.load = function () {};
  A.prototype.addEventListener = function (t, f) { (this.ev[t] = this.ev[t] || []).push(f); };
  A.prototype.removeAttribute = function (n) { if (n === 'src') this.src = ''; };
  A.prototype.fire = function (t) { (this.ev[t] || []).forEach(f => f({})); };
  return A;
}
const EXT = 'window.__mus = function () { return mus; }; window.__save = function () { return save; };' +
  'window.__hide = function (h) { document.hidden = h; musicSync(); };';

const made = [];
const T = boot({ hash: '#home', globals: { Audio: fakeAudio(made) }, ext: EXT });
const S = T.sandbox, mus = () => S.__mus(), track = () => mus().id;
const settle = () => { for (let i = 0; i < 60; i++) T.runTimers(); };
const live = () => made.filter(a => a.src && !a.paused);

T.expect(S.__save().sound === true, 'sound starts on');
T.expect(track() === 'main', 'home plays the main theme, got ' + track());
T.expect(mus().el && /music\/main\.mp3$/.test(mus().el.src), 'it loads music/main.mp3 beside the page');
settle();
T.expect(Math.abs(mus().el.volume - 0.12) < 0.001, 'the main theme fades in to the Normal level, where a new player starts, got ' + mus().el.volume);

// A shop's page, its set and its job keep one track playing, without restarting it.
T.click('go', { to: 'shop-auto' });
T.expect(track() === 'auto', 'Automotive plays its own track, got ' + track());
const autoEl = mus().el, m = /data-to="(jobs-[a-z0-9-]+)"/.exec(T.html());
T.expect(!!m, 'the Automotive page lists a set');
if (m) { T.click('go', { to: m[1] }); T.expect(track() === 'auto' && mus().el === autoEl, 'a set of the shop keeps the same track playing'); }
settle();
T.expect(live().length === 1, 'only one track plays at a time, got ' + live().length);

T.click('go', { to: 'sprint' });
T.expect(track() === 'sprint', 'Sprint plays the shift track, got ' + track());
T.click('go', { to: 'shop-cooking' });
T.expect(track() === 'cooking', 'Cooking plays its own track');
const cookEl = mus().el;
T.click('go', { to: 'settings' });
T.expect(track() === 'cooking' && mus().el === cookEl, 'a screen with no shop keeps the track playing, got ' + track());
T.click('go', { to: 'home' });
T.expect(track() === 'main', 'back home with no shop picked is the main theme again');
T.click('go', { to: 'sprint' }); T.click('go', { to: 'settings' });
T.expect(track() === 'main', 'leaving Sprint for a screen with no shop goes back to the main theme, got ' + track());
T.click('go', { to: 'home' });

// With a shop picked, Today and Work lead with it, and so does the music.
const made4 = [];
const T4 = boot({ hash: '#home', globals: { Audio: fakeAudio(made4) }, ext: EXT });
T4.sandbox.__save().x.shop = { id: 'plumbing' };
T4.click('go', { to: 'work' });
T4.expect(T4.sandbox.__mus().id === 'plumbing', 'Work with Home plumbing picked plays its track, got ' + T4.sandbox.__mus().id);
T4.click('go', { to: 'home' });
T4.expect(T4.sandbox.__mus().id === 'plumbing', 'and so does Today');

// A missing file: the shop falls back to the main theme for the rest of the visit.
T.click('go', { to: 'shop-hvac' });
T.expect(track() === 'hvac', 'Heating and cooling asks for its track first');
mus().el.fire('error');
T.expect(track() === 'main', 'a track that will not load gives way to the main theme, got ' + track());
T.click('go', { to: 'home' }); T.click('go', { to: 'shop-hvac' });
T.expect(track() === 'main', 'and is not asked for again');
S.__mus().bad.main = 1; S.__hide(false);
T.expect(track() === '', 'with the main theme missing too, the game is silent');
delete S.__mus().bad.main; S.__hide(false);
T.expect(track() === 'main', 'and plays again once main is back');

// The Sound switch stops the music and brings it back.
T.click('sound');
T.expect(S.__save().sound === false && track() === '', 'Sound off stops the music');
settle();
T.expect(live().length === 0, 'nothing is left playing after the fade');
T.click('sound');
T.expect(track() === 'main', 'Sound on starts it again');

// The Music setting: Off, Low, Normal, High; hostile values read as Normal.
T.click('go', { to: 'settings' });
T.expect(/<b>Music<\/b>/.test(T.html()) && T.has('music-level'), 'Settings has a Music row');
T.sane('settings with music');
T.click('music-level', { v: 'off' });
T.expect(S.__save().x.ui.music === 'off' && track() === '', 'Music Off stops it, and is saved');
T.expect(T.saved().x.ui.music === 'off', 'Off is persisted');
T.expect(S.__save().sound === true, 'Music Off leaves Sound on for the effects');
T.click('music-level', { v: 'normal' });
settle();
T.expect(track() === 'main' && Math.abs(mus().el.volume - 0.12) < 0.001, 'Normal plays at its level, got ' + (mus().el && mus().el.volume));
T.click('music-level', { v: 'high' }); settle();
T.expect(S.__save().x.ui.music === 'high' && Math.abs(mus().el.volume - 0.22) < 0.001, 'High is what Low used to be, got ' + mus().el.volume);
T.click('music-level', { v: 'low' }); settle();
T.expect(Math.abs(mus().el.volume - 0.06) < 0.001, 'Low is the quietest, got ' + mus().el.volume);
T.click('music-level', { v: 'normal' }); settle();
T.click('music-level', { v: '<script>alert(1)</script>' });
T.click('music-level', { v: '__proto__' });
T.expect(S.__save().x.ui.music === 'normal', 'a bad level changes nothing');
S.__save().x.ui.music = { evil: 1 }; T.click('go', { to: 'settings' });
T.expect(/data-v="normal" aria-pressed="true"/.test(T.html()) && /data-v="high"/.test(T.html()), 'a damaged setting reads as Normal, and High is offered');
T.sane('settings, damaged music setting');

// A hidden tab pauses; showing it again resumes the same track where it was.
T.click('go', { to: 'shop-bikes' });
const bikes = mus().el; bikes.currentTime = 42;
S.__hide(true);
T.expect(track() === '', 'a hidden tab stops the music');
S.__hide(false);
T.expect(track() === 'bikes' && mus().el !== bikes, 'the tab back starts the track again');
mus().el.fire('loadedmetadata');
T.expect(mus().el.currentTime === 42, 'and resumes where it left off, got ' + mus().el.currentTime);

// A refused play (no tap yet) is retried on the next tap.
mus().el.paused = true;
T.handlers.pointerdown && T.handlers.pointerdown({});
T.expect(mus().el.paused === false, 'a tap starts a play the browser refused');

// A damaged save from disk: still boots and picks a track.
const made2 = [];
const T2 = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: 'junk' } }) }, globals: { Audio: fakeAudio(made2) }, ext: EXT });
T2.expect(T2.sandbox.__mus().id === 'main', 'a junk ui setting still plays the main theme at Low');
T2.sane('home, junk ui');

// A browser with no audio: nothing breaks.
const T3 = boot({ hash: '#home', ext: EXT });
T3.click('go', { to: 'shop-auto' }); T3.click('go', { to: 'settings' });
T3.expect(T3.sandbox.__mus().id === '', 'no Audio, no music, no error');
T3.sane('settings without audio');

T.done('music');
