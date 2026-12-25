/* Chip music (src/ext/chip.js, chip-songs.js): every song compiles and stays in range, and the Music style setting
   swaps the recordings for the chip player and back. Audio is faked: nothing here makes a sound. */
'use strict';
const { boot } = require('./harness.js');

// A stand-in Web Audio context: every node takes any call, every parameter takes any value.
function fakeCtx(log) {
  const param = () => new Proxy({ value: 0 }, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const node = kind => {
    const n = { kind, connect() {}, disconnect() {}, start() { log.started++; }, stop() {}, setPeriodicWave() {}, getChannelData: () => new Float32Array(16) };
    return new Proxy(n, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? (t[k] = param()) : undefined), set: (t, k, v) => { t[k] = v; return true; } });
  };
  function C() { this.currentTime = 0; this.sampleRate = 8000; this.state = 'running'; this.destination = node('dest'); }
  ['createGain', 'createOscillator', 'createBiquadFilter', 'createDynamicsCompressor', 'createDelay', 'createBufferSource', 'createPeriodicWave', 'createMediaElementSource']
    .forEach(m => { C.prototype[m] = function () { return node(m); }; });
  C.prototype.createBuffer = function () { return node('buffer'); };
  C.prototype.resume = function () { return Promise.resolve(); };
  C.prototype.suspend = function () { return Promise.resolve(); };
  return C;
}
function fakeAudio(made) {
  function A() { this.paused = true; this.volume = 1; this.src = ''; this.currentTime = 0; made.push(this); }
  A.prototype.play = function () { this.paused = false; return Promise.resolve(); };
  A.prototype.pause = function () { this.paused = true; };
  A.prototype.load = function () {};
  A.prototype.addEventListener = function () {};
  A.prototype.removeAttribute = function (n) { if (n === 'src') this.src = ''; };
  return A;
}
const EXT = 'window.__mus = function () { return mus; }; window.__save = function () { return save; };' +
  'window.__chip = { compile: chipCompile, songs: CHIP_SONGS, chord: chipChord };' +
  'window.__shops = function () { return SHELL_SHOPS.map(function (s) { return s.id; }); };';

const log = { started: 0 }, made = [], Ctx = fakeCtx(log);
const T = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 50 } } }) },
  globals: { Audio: fakeAudio(made), AudioContext: Ctx }, ext: EXT });
const S = T.sandbox, mus = () => S.__mus(), K = S.__chip;

// Every song compiles: bars of 16 steps, known chords, a lead that fills its section, notes a speaker can play.
const SHOPS = T.sandbox.__shops();
T.expect(SHOPS.length >= 19, 'the shop list is there, ' + SHOPS.length + ' shops');
['main', 'sprint'].concat(SHOPS).forEach(id => T.expect(!!K.songs[id], 'there is a chip song for ' + id));
const tempos = Object.keys(K.songs).map(id => K.songs[id].bpm + ' ' + JSON.stringify(K.songs[id].sec).length);
T.expect(new Set(tempos).size === tempos.length, 'no two songs are the same');
Object.keys(K.songs).forEach(id => {
  let sc = null;
  try { sc = K.compile(K.songs[id]); } catch (e) { T.expect(false, id + ' compiles: ' + e.message); return; }
  const notes = sc.ev.filter(e => e.n !== undefined).map(e => e.n).concat(...sc.ev.filter(e => e.ns).map(e => e.ns));
  T.expect(notes.every(n => n >= 28 && n <= 96), id + ': every note is between E1 and C7');
  T.expect(sc.ev.every(e => e.ch === 'drums' || e.d > 0), id + ': every held note lasts');
  T.expect(sc.steps % 16 === 0 && sc.loopAt % 16 === 0 && sc.loopAt < sc.steps, id + ': whole bars, and a loop that starts on a bar');
  const secs = sc.steps * 15 / K.songs[id].bpm;
  T.expect(secs > 45, id + ' runs ' + Math.round(secs) + ' s before it repeats');
});
T.expect(K.chord('E7#9').iv.join() === '0,4,7,10,15' && K.chord('Am/C').bass === 0 && K.chord('Hm') === null, 'chords read right, and an unknown one is refused');
let threw = '';
try { K.compile({ bpm: 100, loop: 0, order: ['A'], sec: { A: { chords: ['Am'], lead: 'A4:15' } } }); } catch (e) { threw = e.message; }
T.expect(/fills 15 steps/.test(threw), 'a lead that does not fill its section is refused');
try { threw = ''; K.compile({ bpm: 100, loop: 0, order: ['A'], sec: { A: { chords: ['Am'], drums: 'k.h.' } } }); } catch (e) { threw = e.message; }
T.expect(/16 steps/.test(threw), 'a bar that is not 16 steps is refused');

// Recorded is the default.
T.expect(mus().kind === 'rec' && /music\/main\.mp3$/.test(mus().el.src), 'recorded music is the default');
T.click('go', { to: 'settings' }); T.click('fit-tab', { view: 'settings', tab: 'sound' });
T.expect(/data-act="music-style" aria-label="Music style: Recorded">Recorded/.test(T.html()), 'Settings shows the Music style, Recorded');

// Chiptune: the chip player takes over, the recording stops, and the setting is saved.
const recEl = mus().el;
T.click('music-style');
T.expect(T.saved().x.ui.musicStyle === 'chip', 'Chiptune is saved');
T.expect(/data-act="music-style" aria-label="Music style: Chiptune">Chiptune/.test(T.html()), 'and shown');
T.expect(mus().kind === 'chip' && mus().el.src === 'chip:main' && !mus().el.paused, 'the chip main theme plays, got ' + mus().kind + ' ' + (mus().el && mus().el.src));
for (let i = 0; i < 40; i++) T.runTimers();
T.expect(recEl.paused && !recEl.src, 'the recording is stopped');
T.expect(log.started > 0, 'the chip player schedules notes (the fake clock stands still, so only the first fifth of a second), ' + log.started + ' so far');
T.expect(Math.abs(mus().el.__musGain.gain.value - 0.1125) < 0.002, 'and fades in to the slider level, got ' + mus().el.__musGain.gain.value);
T.sane('settings, chiptune');

// Shops: Garden and Engines have their own songs; others play the chip theme.
T.click('go', { to: 'shop-garden' });
T.expect(mus().id === 'garden' && mus().el.src === 'chip:garden', 'Garden plays its chip song');
T.click('go', { to: 'shop-motorcycles' });
T.expect(mus().el.src === 'chip:motorcycles', 'Motorcycles plays its chip song');
T.click('go', { to: 'shop-plumbing' });
T.expect(mus().id === 'plumbing' && mus().el.src === 'chip:plumbing', 'Plumbing plays its own chip song');
T.click('go', { to: 'sprint' });
T.expect(mus().el.src === 'chip:sprint', 'Sprint plays its chip song');
// A recording that failed to load does not count against the chip synth, which needs no files.
mus().bad.hvac = 1; mus().bad.main = 1;
T.click('go', { to: 'shop-hvac' });
T.expect(mus().kind === 'chip' && mus().id === 'hvac' && mus().el.src === 'chip:hvac', 'a shop whose recording is missing still plays its chip song, got ' + mus().kind + ' ' + (mus().el && mus().el.src));
delete mus().bad.hvac; delete mus().bad.main;
T.click('go', { to: 'shop-plumbing' });
const pl = mus().el;
T.click('go', { to: 'settings' });
T.expect(mus().el === pl, 'a screen with no shop keeps it playing');

// Sound off stops it; the slider at 0 too; back to recorded swaps back.
T.click('sound');
for (let i = 0; i < 40; i++) T.runTimers();
T.expect(mus().id === '' && pl.paused, 'Sound off stops the chip music');
T.click('sound');
T.expect(mus().kind === 'chip', 'Sound on brings it back');
T.click('fit-tab', { view: 'settings', tab: 'sound' });
T.click('music-style');
T.expect(mus().kind === 'rec' && /\.mp3$/.test(mus().el.src), 'Recorded again plays the files');

// Damaged settings read as recorded; a browser with no Web Audio falls back to the recordings.
S.__save().x.ui.musicStyle = { evil: 1 }; T.click('go', { to: 'home' });
T.expect(mus().kind === 'rec', 'a junk style reads as recorded');
const made2 = [];
const T2 = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 50, musicStyle: 'chip' } } }) }, globals: { Audio: fakeAudio(made2) }, ext: EXT });
T2.expect(T2.sandbox.__mus().kind === 'rec' && T2.sandbox.__mus().id === 'main', 'chiptune without Web Audio plays the recordings');
T2.sane('home, chip without web audio');

T.done('chip');
