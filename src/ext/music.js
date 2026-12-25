/* music: one background track at a time, picked by where the player is. These are the game's only recorded sounds:
   the sound effects stay formulas in src/synth.js, and the tracks are made from the prompts in music/suno/.

   Which track
     sprint              the Sprint screen (Triage, the daily run, and its lobby)
     <shop id>           a screen that takes a shop's look (thShopFor in src/ext/svc-themes.js): the shop's page,
                         its sets and jobs, and Today and Work, which lead with the player's own shop
     main                Today, Work and the job screens with no shop (none picked yet, the Academy), and any shop
                         whose track is missing
     (no change)         a screen with no shop of its own (Settings, Learn, You) keeps the track already playing, so
                         moving between tabs never cuts the music; after Sprint it is main
   The files are music/<id>.mp3 next to the page. build.js copies them from music/tracks/. A track that fails to load
   (missing, or a page with no files beside it, as the claude.ai artifact) is marked bad and the next
   choice is main. If main fails too, the game is silent and nothing else changes. The marks last until the tab is
   next come back to or the device is back on line, when each track is asked for once more; after a second
   failure a track counts as missing for the rest of the visit.

   Rules
   - Music plays only while Sound is on (save.sound) and the Music setting is not Off (save.x.ui.music, a number
     from 0, off, to 100; see MUSIC_MAX). A new player starts at 20, very quiet. Sound effects have their own switch (sfxOn).
   - Nothing loads until it is wanted: a track is fetched when it first plays, never inlined into the page.
   - Browsers allow sound only after a tap or key. A play that is refused is retried on the next one.
   - The same track carries on across screens; a change fades out over about a second and fades the next one in.
     Each track resumes where it left off during the visit.
   - A hidden tab pauses the music; it resumes when the tab comes back.
   - The Music style setting swaps the recordings for the chip synth (below); the same rules hold for both. */
var MUSIC_BASE = 'music/';
// The Music setting is a slider, 0 (off) to 100, saved as a number in save.x.ui.music. The volume follows the square
// of it, so the lower half of the slider is the fine half: 50 plays at 0.11, 70 at 0.22 (the first build's Low, which
// the owner found a little loud), 100 at 0.45. A setting saved as a word by an earlier build reads as its place on
// the slider; anything else reads as MUSIC_DEFAULT. A new player starts at 20 (0.018): on, but very quiet, so it
// never annoys anyone; they turn it up or off in Settings (owner, 2026-12-09; before that music started off).
var MUSIC_MAX = 0.45, MUSIC_DEFAULT = 20, MUSIC_WORDS = { off: 0, low: 35, normal: 50, high: 70 };
function musicClamp(n) { return Math.max(0, Math.min(100, Math.round(n))); }
var MUSIC_FADE_MS = 900, MUSIC_STEP_MS = 60;
// keep: the track the last screen asked for. It outlives a moment of silence (volume 0, Sound off, a hidden tab),
// which clears id, so a screen with no shop of its own still knows which track to carry on with.
// out: tracks let go and still fading out, so a tab that hides in that second can stop them at once.
// miss: how many times each track has failed to load this visit (see musicForgive).
var mus = { el: null, id: '', kind: '', bad: {}, miss: {}, pos: {}, keep: '', out: [] };

/* Music style (a trial): 'chip' plays the game's own chiptune (chip.js, chip-songs.js) where the browser has Web Audio;
   anything else plays the recorded tracks. Saved in save.x.ui.musicStyle; recorded is the default. */
function musicStyle() {
  var x = save.x && save.x.ui;
  return x && typeof x === 'object' && !Array.isArray(x) && x.musicStyle === 'chip' ? 'chip' : 'rec';
}
function musicKind() {
  if (musicStyle() !== 'chip' || typeof chipCan !== 'function') return 'rec';
  return chipCan(musicCtx()) ? 'chip' : 'rec';
}
function musicPosKey(id, kind) { return (kind === 'chip' ? 'chip:' : '') + id; }

function musicPref() {
  var x = save.x && save.x.ui, v = x && typeof x === 'object' && !Array.isArray(x) ? x.music : '';
  if (typeof v === 'number' && isFinite(v)) return musicClamp(v);
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(MUSIC_WORDS, v) ? MUSIC_WORDS[v] : MUSIC_DEFAULT;
}
function musicLevel(n) { return Math.round(MUSIC_MAX * (n / 100) * (n / 100) * 1000) / 1000; }
function musicVolume() { return save.sound ? musicLevel(musicPref()) : 0; }
function musicIsShop(id) {
  if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || typeof SHELL_SHOPS === 'undefined') return false;
  for (var i = 0; i < SHELL_SHOPS.length; i++) if (SHELL_SHOPS[i].id === id) return true;
  return false;
}
// The track this screen wants, before a missing file is taken into account.
var MUSIC_FRONT = { home: 1, work: 1, start: 1, trades: 1, sigplay: 1, treeplay: 1 };
function musicWant() {
  var sc = String(app.screen || ''), id = '';
  if (sc === 'sprint') return (mus.keep = 'sprint');
  try { id = typeof thShopFor === 'function' ? thShopFor() : ''; } catch (e) { id = ''; }
  if (musicIsShop(id)) return (mus.keep = id);
  if (Object.prototype.hasOwnProperty.call(MUSIC_FRONT, sc) || /^(shop|jobs)-/.test(sc)) return (mus.keep = 'main');
  var was = mus.id || mus.keep;
  return (mus.keep = was && was !== 'sprint' ? was : 'main');
}
// A missing file counts only against the recordings: the chip synth needs no files and has a song for every screen
// (chipSongFor, src/ext/chip.js), so it plays what the screen wants whatever failed to load.
function musicPick(kind) {
  var id = musicWant();
  if (kind === 'chip') return id;
  if (mus.bad[id]) id = 'main';
  return mus.bad[id] ? '' : id;
}
function musicHidden() { try { return !!(typeof document !== 'undefined' && document.hidden); } catch (e) { return false; } }

/* Volume on phones. iOS ignores an audio element's volume: it always reads 1, so a fade never ends, a retired track
   never pauses and the next one plays over it at full volume. There the track goes through a Web Audio gain on the
   synth's context instead (same-origin files only: a cross-origin track through Web Audio would be silent). Where
   neither works the track still plays and stops, without a fade. */
var musVolOK = null;
function musicVolWorks() {
  if (musVolOK === null) {
    try { var t = new Audio(); t.volume = 0.5; musVolOK = Math.abs(+t.volume - 0.5) < 0.01; } catch (e) { musVolOK = false; }
  }
  return musVolOK;
}
function musicCtx() { try { return window.KaputSynth && window.KaputSynth.context ? window.KaputSynth.context() : null; } catch (e) { return null; } }
function musicRoute(el, url) {
  if (musicVolWorks()) return;
  try {
    if (new URL(url, location.href).origin !== location.origin) return;
    var c = musicCtx();
    if (!c || !c.createMediaElementSource) return;
    var g = c.createGain();
    g.gain.value = 0;
    var s = c.createMediaElementSource(el);
    s.connect(g); g.connect(c.destination);
    el.__musGain = g; el.__musSrc = s;
  } catch (e) { el.__musGain = null; }
}
function musicGetVol(el) { return el.__musGain ? el.__musGain.gain.value : +el.volume || 0; }
// Sets the volume and returns what it is now (iOS keeps an element at 1 whatever is asked).
function musicSetVol(el, v) {
  v = Math.max(0, Math.min(1, v));
  if (el.__musGain) { try { el.__musGain.gain.value = v; } catch (e) { /* kept */ } return musicGetVol(el); }
  try { el.volume = v; } catch (e) { /* some players refuse a volume */ }
  return +el.volume;
}
function musicStop(el) {
  try { el.pause(); el.removeAttribute('src'); if (typeof el.load === 'function') el.load(); } catch (e) { /* gone */ }
  try { if (el.__musSrc) el.__musSrc.disconnect(); if (el.__musGain) el.__musGain.disconnect(); } catch (e) { /* gone */ }
  el.__musSrc = el.__musGain = null;
}

// Moves an element's volume to `to` in small steps, then calls done. One fade per element at a time.
function musicFade(el, to, done) {
  el.__musTo = to;
  if (el.__musFading) { el.__musDone = done || el.__musDone; return; }
  el.__musFading = true; el.__musDone = done;
  var step = Math.max(0.01, MUSIC_MAX * MUSIC_STEP_MS / MUSIC_FADE_MS);
  (function tick() {
    var was = musicGetVol(el), t = el.__musTo, v = was < t ? Math.min(t, was + step) : Math.max(t, was - step);
    var got = musicSetVol(el, v);
    if (Math.abs(got - v) > 0.001) v = t;          // the volume will not move: finish now rather than forever
    if (Math.abs(v - t) < 0.001) {
      el.__musFading = false;
      var d = el.__musDone; el.__musDone = null;
      if (typeof d === 'function') d();
      return;
    }
    setTimeout(tick, MUSIC_STEP_MS);
  })();
}
function musicPlay(el) {
  try {
    var p = el.play();
    if (p && typeof p.catch === 'function') p.catch(function () { /* refused until a tap: retried by musicNudge */ });
  } catch (e) { /* no audio here */ }
}
// A hidden page stops at once: timers are slowed or frozen behind it, so a fade could leave the track playing there.
function musicRetire(el, key, now) {
  // A track let go before it loaded has not jumped to its saved place yet: its 0 must not replace that place.
  try { if (key && !el.__musPend && isFinite(el.currentTime)) mus.pos[key] = el.currentTime; } catch (e) { /* position is a courtesy */ }
  if (now) { el.__musTo = 0; el.__musDone = null; musicStop(el); return; }
  mus.out.push(el);
  musicFade(el, 0, function () { var i = mus.out.indexOf(el); if (i >= 0) mus.out.splice(i, 1); musicStop(el); });
}
// The tracks still fading out stop now (the tab has gone behind another, where their fade would take many seconds).
function musicCut() {
  var o = mus.out;
  mus.out = [];
  for (var i = 0; i < o.length; i++) { o[i].__musTo = 0; o[i].__musDone = null; musicStop(o[i]); }
}
function musicStart(id, vol, kind) {
  var el;
  if (kind === 'chip') {
    el = chipPlayer(musicCtx(), id, mus.pos[musicPosKey(id, 'chip')] || 0);
    if (el) { mus.el = el; mus.id = id; mus.kind = 'chip'; musicPlay(el); musicFade(el, vol); return; }
    if (mus.bad[id]) return;                               // no chip song and no file either: silent, not asked for again
  }
  // The same recording, let go a moment ago and still fading out, is taken up again where it is: a second copy
  // started over it would be heard twice (main, when the shop's own track is asked for again and is still missing).
  for (var i = 0; i < mus.out.length; i++) {
    var o = mus.out[i];
    if (o.__musId !== id || o.error) continue;
    mus.out.splice(i, 1);
    o.__musDone = null;
    mus.el = o; mus.id = id; mus.kind = 'rec';
    if (o.paused) musicPlay(o);
    musicFade(o, vol);
    return;
  }
  try { el = new Audio(); } catch (e) { return; }
  el.loop = true; el.preload = 'auto'; el.volume = 0;
  var resume = mus.pos[id] || 0;
  try {
    el.addEventListener('error', function () {
      if (mus.el !== el) return;
      mus.bad[id] = 1; mus.miss[id] = (mus.miss[id] | 0) + 1; mus.el = null; mus.id = ''; mus.kind = '';
      musicStop(el);
      musicSync();
    });
    if (resume) {
      el.addEventListener('loadedmetadata', function () { el.__musPend = false; try { el.currentTime = resume; } catch (e) { /* start over */ } });
      el.__musPend = true;
    }
  } catch (e) { /* a player without events still plays */ }
  el.__musId = id;
  el.src = MUSIC_BASE + id + '.mp3';
  musicRoute(el, el.src);
  mus.el = el; mus.id = id; mus.kind = 'rec';
  musicPlay(el);
  musicFade(el, vol);
}
// Brings what is playing in line with the screen and the settings. Safe to call at any time, as often as wanted.
function musicSync() {
  if (typeof Audio !== 'function') return;
  if (musicHidden()) musicCut();
  // The screen's track is worked out even while silent, so mus.keep follows the screens passed in silence too.
  // The style is asked for only when something will play: asking makes the synth's audio context.
  musicWant();
  var vol = musicVolume(), on = !!vol && !musicHidden(), kind = on ? musicKind() : '', id = on ? musicPick(kind) : '';
  if (!id) kind = '';
  if (id && id === mus.id && kind === mus.kind && mus.el) {
    if (mus.el.paused) musicPlay(mus.el);
    musicFade(mus.el, vol);
    return;
  }
  if (mus.el) musicRetire(mus.el, musicPosKey(mus.id, mus.kind), musicHidden());
  mus.el = null; mus.id = ''; mus.kind = '';
  if (id) musicStart(id, vol, kind);
}
// After a tap or a key: a play the browser refused before can start now, and a track routed through Web Audio needs
// its context running (iOS suspends it after a call or a trip to the home screen). On a touch screen only touchend,
// pointerup and click count as a tap for this; pointerdown counts for a mouse.
function musicNudge() {
  if (!mus.el || !musicVolume() || musicHidden()) return;
  if (mus.el.__musGain) { try { var c = musicCtx(); if (c && c.state !== 'running' && c.resume) { var p = c.resume(); if (p && p.catch) p.catch(function () {}); } } catch (e) { /* next tap */ } }
  if (mus.el.paused) musicPlay(mus.el);
}
function musicForgive() {
  for (var k in mus.bad) if (Object.prototype.hasOwnProperty.call(mus.bad, k) && (mus.miss[k] | 0) < 2) delete mus.bad[k];
}
AFTER_RENDER.push(musicSync);
try {
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (t) { document.addEventListener(t, musicNudge, true); });
  // A track marked bad may only have met a moment without signal. Coming back to the tab, or back on line, asks for
  // each once more; a file that really is missing fails again and gives way to main as before. A track that has
  // failed twice in the visit is taken as missing and not asked for again (two shops have no recording).
  document.addEventListener('visibilitychange', function () { if (!musicHidden()) musicForgive(); musicSync(); musicNudge(); });
  window.addEventListener('online', function () { musicForgive(); musicSync(); });
} catch (e) { /* no document events here */ }

/* ---------- Settings, Play: Music ---------- */
function musicWord(n) { return n ? String(n) : 'Off'; }
function musicSettingHTML() {
  var cur = musicPref(), chip = musicStyle() === 'chip';
  return '<div class="set-row mus-row"><div><b>Music</b><p class="muted">' + (chip ? 'Each shop has its own tune.' : 'Most shops have their own tune.') + ' Starts quiet; slide to turn it up or off.</p></div>' +
    '<span class="mus-set"><input type="range" id="music-vol" class="mus-range" min="0" max="100" step="5" value="' + cur + '" aria-label="Music volume">' +
    '<output id="music-vol-n" class="mus-n" for="music-vol">' + musicWord(cur) + '</output></span></div>' +
    '<div class="set-row"><div><b>Music style</b><p class="muted">Trial: a chip song per shop.</p></div>' +
    '<button class="btn small' + (chip ? ' on' : '') + '" data-act="music-style" aria-label="Music style: ' + (chip ? 'Chiptune' : 'Recorded') + '">' + (chip ? 'Chiptune' : 'Recorded') + '</button></div>';
}
ACT['music-style'] = function () {
  var x = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : (save.x.ui = {});
  x.musicStyle = musicStyle() === 'chip' ? 'rec' : 'chip';
  persist(); render();
}
function musicSet(t, keep) {
  var n = Number(t && t.value);
  if (!isFinite(n)) return;
  n = musicClamp(n);
  var x = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : {};
  x.music = n;
  save.x.ui = x;
  try { var o = document.getElementById('music-vol-n'); if (o) o.textContent = musicWord(n); } catch (e) { /* the number is a courtesy */ }
  if (keep) persist();
  musicSync();
}
// While the slider moves the music follows it at once (the screen is not redrawn, so the drag is never broken);
// letting go saves it.
ON_INPUT['music-vol'] = function (t) { musicSet(t, false); };
ON_CHANGE['music-vol'] = function (t) { musicSet(t, true); };