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

// A new player: sound on, and the music on but very quiet (20 on the slider).
const made0 = [];
const T0 = boot({ hash: '#home', globals: { Audio: fakeAudio(made0) }, ext: EXT });
T0.expect(T0.sandbox.__save().sound === true && T0.sandbox.__mus().id === 'main', 'a new player starts with sound on and the main theme playing');
for (let i = 0; i < 60; i++) T0.runTimers();
T0.expect(Math.abs(T0.sandbox.__mus().el.volume - 0.018) < 0.002, 'and it fades in very quiet, got ' + T0.sandbox.__mus().el.volume);
T0.click('go', { to: 'settings' }); T0.click('fit-tab', { view: 'settings', tab: 'sound' });
T0.expect(/id="music-vol"[^>]*value="20"/.test(T0.html()) && />20<\/output>/.test(T0.html()), 'the Music slider starts at 20');
T0.expect(/data-act="sfx" aria-pressed="true">On/.test(T0.html()), 'Sound effects has its own switch, on');
T0.input('music-vol', '0');
T0.expect(T0.sandbox.__mus().id === '', 'sliding it to 0 stops the music');
T0.input('music-vol', '50');
T0.expect(T0.sandbox.__mus().id === 'main', 'sliding it up starts it again');
T0.click('sfx');
T0.expect(T0.saved().x.ui.sfx === false && T0.sandbox.__save().sound === true && T0.sandbox.__mus().id === 'main', 'effects off keeps Sound on and the music playing');
T0.expect(/data-act="sfx" aria-pressed="false">Off/.test(T0.html()), 'and shows Off');
T0.click('sfx');
T0.expect(T0.saved().x.ui.sfx === true, 'and turns back on');

// A volume the browser will not set (iOS reads every audio element's volume as 1): fades end, a retired track stops.
const madeI = [];
function IOSAudio() { const a = new (fakeAudio(madeI))(); Object.defineProperty(a, 'volume', { get: () => 1, set: () => {} }); return a; }
const TI = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 50 } } }) }, globals: { Audio: IOSAudio }, ext: EXT });
for (let i = 0; i < 60; i++) TI.runTimers();
TI.click('go', { to: 'shop-auto' });
for (let i = 0; i < 60; i++) TI.runTimers();
TI.expect(madeI.filter(a => a.src && !a.paused).length === 1, 'with a fixed volume, changing track still leaves one playing, got ' + madeI.filter(a => a.src && !a.paused).length);
TI.click('sound');
for (let i = 0; i < 5; i++) TI.runTimers();
TI.expect(madeI.filter(a => a.src && !a.paused).length === 0, 'and Sound off stops it');

const made = [];
const T = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 50 } } }) }, globals: { Audio: fakeAudio(made) }, ext: EXT });
const S = T.sandbox, mus = () => S.__mus(), track = () => mus().id;
const settle = () => { for (let i = 0; i < 60; i++) T.runTimers(); };
const live = () => made.filter(a => a.src && !a.paused);

T.expect(S.__save().sound === true, 'sound starts on');
T.expect(track() === 'main', 'home plays the main theme, got ' + track());
T.expect(mus().el && /music\/main\.mp3$/.test(mus().el.src), 'it loads music/main.mp3 beside the page');
settle();
T.expect(Math.abs(mus().el.volume - 0.1125) < 0.002, 'the main theme fades in to the middle of the slider, got ' + mus().el.volume);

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
T.input('music-vol', '0'); T.input('music-vol', '50');
T.expect(track() === 'cooking', 'and the slider to 0 and back does not swap it for the main theme, got ' + track());
T.click('go', { to: 'home' });
T.expect(track() === 'main', 'back home with no shop picked is the main theme again');
T.click('go', { to: 'sprint' }); T.click('go', { to: 'settings' });
T.expect(track() === 'main', 'leaving Sprint for a screen with no shop goes back to the main theme, got ' + track());
T.click('go', { to: 'home' });

// With a shop picked, Today and Work lead with it, and so does the music.
const made4 = [];
const T4 = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 50 } } }) }, globals: { Audio: fakeAudio(made4) }, ext: EXT });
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
// Coming back to the tab asks once more (the failure may have been a moment without signal); a file still missing fails again.
T.handlers.visibilitychange({});
T.expect(track() === 'hvac', 'coming back to the tab asks for the track once more, got ' + track());
mus().el.fire('error');
T.expect(track() === 'main', 'and a file still missing gives way to the main theme again, got ' + track());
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

// The Music setting: a slider from 0 (off) to 100. The music follows it as it moves; letting go saves it.
T.click('go', { to: 'settings' });
T.expect(/<b>Music<\/b>/.test(T.html()) && /<input type="range" id="music-vol"[^>]*min="0" max="100" step="5" value="50"/.test(T.html()) && />50<\/output>/.test(T.html()), 'Settings has a Music slider, here at 50');
T.sane('settings with music');
T.input('music-vol', '0');
T.expect(S.__save().x.ui.music === 0 && track() === '', 'the slider at 0 stops the music');
T.expect(S.__save().sound === true, 'and leaves Sound on for the effects');
T.change('music-vol', { value: '0' });
T.expect(T.saved().x.ui.music === 0, 'letting go saves it');
T.input('music-vol', '70'); settle();
T.expect(track() === 'main' && Math.abs(mus().el.volume - 0.2205) < 0.002, '70 is what Low was in the first build, got ' + (mus().el && mus().el.volume));
T.input('music-vol', '100'); settle();
T.expect(Math.abs(mus().el.volume - 0.45) < 0.002, '100 is the loudest, got ' + mus().el.volume);
T.input('music-vol', '20'); settle();
T.expect(Math.abs(mus().el.volume - 0.018) < 0.002, 'the low end is fine-grained, got ' + mus().el.volume);
T.input('music-vol', '<script>alert(1)</script>'); T.input('music-vol', 'NaN');
T.expect(S.__save().x.ui.music === 20, 'a value that is not a number changes nothing');
T.input('music-vol', '9999'); T.input('music-vol', '-40');
T.expect(S.__save().x.ui.music === 0, 'a number out of range is held to the ends');
[['off', 0], ['low', 35], ['normal', 50], ['high', 70], [{ evil: 1 }, 20], ['__proto__', 20], [1e99, 100], [62.4, 62]].forEach(([was, want]) => {
  S.__save().x.ui.music = was; T.click('go', { to: 'home' }); T.click('go', { to: 'settings' });
  T.expect(new RegExp('id="music-vol"[^>]*value="' + want + '"').test(T.html()), 'a setting saved as ' + JSON.stringify(was) + ' reads as ' + want);
});
T.sane('settings, odd music settings');
S.__save().x.ui.music = 50;
// A hidden tab pauses; showing it again resumes the same track where it was.
T.click('go', { to: 'shop-bikes' });
const bikes = mus().el; bikes.currentTime = 42;
S.__hide(true);
T.expect(track() === '', 'a hidden tab stops the music');
S.__hide(false);
T.expect(track() === 'bikes' && mus().el !== bikes, 'the tab back starts the track again');
mus().el.fire('loadedmetadata');
T.expect(mus().el.currentTime === 42, 'and resumes where it left off, got ' + mus().el.currentTime);
// Let go before it has loaded (currentTime still 0): the saved place is kept for the next visit.
S.__hide(true); S.__hide(false);
S.__hide(true);
T.expect(mus().pos.bikes === 42, 'a track let go before it loaded keeps its saved place, got ' + mus().pos.bikes);
S.__hide(false);
mus().el.fire('loadedmetadata');
T.expect(mus().el.currentTime === 42, 'and still resumes there, got ' + mus().el.currentTime);
// Hidden while the last track is still fading out: that one stops at once too (timers are slowed behind a tab).
settle();
T.click('go', { to: 'shop-cooking' }); settle();
T.click('go', { to: 'shop-bikes' });
T.expect(track() === 'bikes' && mus().out.length === 1 && live().length === 2, 'a change of track leaves the old one fading out for a moment, got ' + mus().out.length + ' fading, ' + live().length + ' playing');
S.__hide(true);
T.expect(live().length === 0 && mus().out.length === 0, 'a tab hidden during that fade stops both at once, got ' + live().length + ' playing, ' + mus().out.length + ' fading');
S.__hide(false);
T.expect(track() === 'bikes' && live().length === 1, 'and the tab back plays one track again, got ' + live().length);

// A refused play (no tap yet) is retried on the next tap.
mus().el.paused = true;
T.handlers.pointerdown && T.handlers.pointerdown({});
T.expect(mus().el.paused === false, 'a tap starts a play the browser refused');

// A damaged save from disk: still boots and picks a track.
const made2 = [];
const T2 = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: 'junk' } }) }, globals: { Audio: fakeAudio(made2) }, ext: EXT });
T2.expect(T2.sandbox.__mus().id === 'main', 'a junk ui setting reads as the quiet default');
T2.sane('home, junk ui');

// A browser with no audio: nothing breaks.
const T3 = boot({ hash: '#home', ext: EXT });
T3.click('go', { to: 'shop-auto' }); T3.click('go', { to: 'settings' });
T3.expect(T3.sandbox.__mus().id === '', 'no Audio, no music, no error');
T3.sane('settings without audio');

T.done('music');
