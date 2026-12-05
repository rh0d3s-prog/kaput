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
   (missing, or a page with no files beside it, as the claude.ai artifact) is marked bad for the visit and the next
   choice is main. If main fails too, the game is silent and nothing else changes.

   Rules
   - Music plays only while Sound is on (save.sound) and the Music setting is not Off (save.x.ui.music: off, low,
     normal, high; anything else reads as normal).
   - Nothing loads until it is wanted: a track is fetched when it first plays, never inlined into the page.
   - Browsers allow sound only after a tap or key. A play that is refused is retried on the next one.
   - The same track carries on across screens; a change fades out over about a second and fades the next one in.
     Each track resumes where it left off during the visit.
   - A hidden tab pauses the music; it resumes when the tab comes back. */
var MUSIC_BASE = 'music/';
// The owner found the first Low (0.22) a little loud: it is now High, with Normal and Low under it. A saved 'low' or
// 'normal' from before plays at the new, quieter level of that name.
var MUSIC_LEVELS = { off: 0, low: 0.06, normal: 0.12, high: 0.22 };
function musicIsLevel(v) { return typeof v === 'string' && Object.prototype.hasOwnProperty.call(MUSIC_LEVELS, v); }
var MUSIC_FADE_MS = 900, MUSIC_STEP_MS = 60;
var mus = { el: null, id: '', bad: {}, pos: {} };

function musicPref() {
  var x = save.x && save.x.ui, v = x && typeof x === 'object' && !Array.isArray(x) ? x.music : '';
  return musicIsLevel(v) ? v : 'normal';
}
function musicVolume() { return save.sound ? MUSIC_LEVELS[musicPref()] : 0; }
function musicIsShop(id) {
  if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || typeof SHELL_SHOPS === 'undefined') return false;
  for (var i = 0; i < SHELL_SHOPS.length; i++) if (SHELL_SHOPS[i].id === id) return true;
  return false;
}
// The track this screen wants, before a missing file is taken into account.
var MUSIC_FRONT = { home: 1, work: 1, start: 1, trades: 1, sigplay: 1, treeplay: 1 };
function musicWant() {
  var sc = String(app.screen || ''), id = '';
  if (sc === 'sprint') return 'sprint';
  try { id = typeof thShopFor === 'function' ? thShopFor() : ''; } catch (e) { id = ''; }
  if (musicIsShop(id)) return id;
  if (Object.prototype.hasOwnProperty.call(MUSIC_FRONT, sc) || /^(shop|jobs)-/.test(sc)) return 'main';
  return mus.id && mus.id !== 'sprint' ? mus.id : 'main';
}
function musicPick() {
  var id = musicWant();
  if (mus.bad[id]) id = 'main';
  return mus.bad[id] ? '' : id;
}
function musicHidden() { try { return !!(typeof document !== 'undefined' && document.hidden); } catch (e) { return false; } }

// Moves an element's volume to `to` in small steps, then calls done. One fade per element at a time.
function musicFade(el, to, done) {
  el.__musTo = to;
  if (el.__musFading) { el.__musDone = done || el.__musDone; return; }
  el.__musFading = true; el.__musDone = done;
  var step = Math.max(0.01, MUSIC_LEVELS.high * MUSIC_STEP_MS / MUSIC_FADE_MS);
  (function tick() {
    var v = +el.volume || 0, t = el.__musTo;
    v = v < t ? Math.min(t, v + step) : Math.max(t, v - step);
    try { el.volume = Math.max(0, Math.min(1, v)); } catch (e) { /* some players refuse a volume */ }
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
function musicRetire(el, id) {
  try { if (id && isFinite(el.currentTime)) mus.pos[id] = el.currentTime; } catch (e) { /* position is a courtesy */ }
  musicFade(el, 0, function () { try { el.pause(); el.removeAttribute('src'); if (typeof el.load === 'function') el.load(); } catch (e) { /* gone */ } });
}
function musicStart(id, vol) {
  var el;
  try { el = new Audio(); } catch (e) { return; }
  el.loop = true; el.preload = 'auto'; el.volume = 0;
  var resume = mus.pos[id] || 0;
  try {
    el.addEventListener('error', function () {
      if (mus.el !== el) return;
      mus.bad[id] = 1; mus.el = null; mus.id = '';
      try { el.pause(); el.removeAttribute('src'); } catch (e) { /* already gone */ }
      musicSync();
    });
    if (resume) el.addEventListener('loadedmetadata', function () { try { el.currentTime = resume; } catch (e) { /* start over */ } });
  } catch (e) { /* a player without events still plays */ }
  el.src = MUSIC_BASE + id + '.mp3';
  mus.el = el; mus.id = id;
  musicPlay(el);
  musicFade(el, vol);
}
// Brings what is playing in line with the screen and the settings. Safe to call at any time, as often as wanted.
function musicSync() {
  if (typeof Audio !== 'function') return;
  var vol = musicVolume(), id = vol && !musicHidden() ? musicPick() : '';
  if (id && id === mus.id && mus.el) {
    if (mus.el.paused) musicPlay(mus.el);
    musicFade(mus.el, vol);
    return;
  }
  if (mus.el) musicRetire(mus.el, mus.id);
  mus.el = null; mus.id = '';
  if (id) musicStart(id, vol);
}
// After a tap or a key: a play the browser refused before can start now.
function musicNudge() { if (mus.el && mus.el.paused && musicVolume() && !musicHidden()) musicPlay(mus.el); }
AFTER_RENDER.push(musicSync);
try {
  document.addEventListener('pointerdown', musicNudge, true);
  document.addEventListener('keydown', musicNudge, true);
  document.addEventListener('visibilitychange', musicSync);
} catch (e) { /* no document events here */ }

/* ---------- Settings, Play: Music ---------- */
function musicSettingHTML() {
  var cur = musicPref(), opts = [['off', 'Off'], ['low', 'Low'], ['normal', 'Normal'], ['high', 'High']];
  return '<div class="set-row"><div><b>Music</b><p class="muted">Each shop has its own tune. Plays while Sound is on.</p></div>' +
    '<span class="ic-set" role="group" aria-label="Music">' + opts.map(function (o) {
      var on = o[0] === cur;
      return '<button class="btn small' + (on ? ' on' : '') + '" data-act="music-level" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>';
    }).join('') + '</span></div>';
}
ACT['music-level'] = function (el) {
  var v = el && el.getAttribute('data-v');
  if (!musicIsLevel(v)) return;
  var x = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : {};
  x.music = v;
  save.x.ui = x;
  persist();
  render();
};
