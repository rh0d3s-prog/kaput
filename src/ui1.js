/* ui1: shared helpers, saved progress, the toast, sound, the daily key, and part labels on a board. */
var $app = document.getElementById('app');
var uidSeq = 0;
var LEVELS = ['Easy', 'Medium', 'Hard'];
var SKIN_LABEL = { electric: 'Electric', plumbing: 'Plumbing', network: 'Network', process: 'Process' };

/* Registries. A feature file (src/ext/*.js) plugs in by adding entries here; no core file needs editing.
   SCREENS   name -> function returning the screen's HTML. The name is also its #hash.
   ACT       data-act name -> handler(el, event). Any element with data-act="name" triggers it on click.
   HOME_ROWS { section, group, order, when, html() } cards of the section screens (Learn, Work, Make, You). See
             the top of src/ext/home.js; a row with only an order number is placed by that number.
   ON_CHANGE / ON_INPUT / ON_SUBMIT   element id -> handler(target) for those DOM events.
   KEEP_ARMED  action names that are two-step ("Really erase?") and must not disarm app.armed themselves.
   Persistent data for a feature goes in save.x.<feature> (call persist() after changing it).
   Useful core functions: render(), go(screen), toast(msg), esc(s), topBar(), rowButton(to, title, desc, meta),
   copyText(text, okMsg), persist(), plural(n, one, many), closeX(act), fitSheet(...), fitTabs(...), fitPanel(...). */
var SCREENS = {}, ACT = {}, HOME_ROWS = [], ON_CHANGE = {}, ON_INPUT = {}, ON_SUBMIT = {}, KEEP_ARMED = {};

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function onoff(v) { return v ? 'ON' : 'OFF'; }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function starStr(n) { return '★★★'.slice(0, n) + '<i>' + '★★★'.slice(0, 3 - n) + '</i>'; }
// A better result: more stars, or as many for a lower total. Where results carry a verdict, a proven one always beats
// one that is not, so a lucky guess never replaces a proof (sets, medals and Record count proofs).
function proofOf(r) { return !!r && (r.verdict === 'proven' || r.verdict === 'cleared'); }
function better(prev, r) {
  if (prev && r && typeof prev.verdict === 'string' && typeof r.verdict === 'string' && proofOf(prev) !== proofOf(r)) return proofOf(r);
  return !prev || r.stars > prev.stars || (r.stars === prev.stars && r.total < prev.total);
}
// FNV-1a over a string's UTF-16 code units: the seed of every dated and run job. The same function as
// KaputBlocks.hashStr (src/blocks.js); daily jobs pinned in test/fixtures depend on it never changing.
function hashStr(s) {
  var h = 2166136261 >>> 0;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

var app = { screen: 'home', toast: '', toastT: 0, armed: '' };

/* ---------- saved progress: this browser only ----------
   The game reads x (each feature's own data, read defensively by that feature), sound and log (one line per
   finished job, newest last; the Record screen reads it). Fields an older version wrote (camp, cases, daily, quick,
   local, draft, name, coach...) are kept as they were and never read. */
var SAVE_KEY = 'kaput.v1';
// Keys that must never be used as names in a map built from data: on a plain object they reach Object.prototype.
function badKey(k) { return k === '__proto__' || k === 'constructor' || k === 'prototype'; }
// The one rule for saved progress and a pasted progress code alike. Returns a new object.
function cleanSave(raw) {
  var s = { x: {}, sound: true, log: [] };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return s;
  Object.keys(raw).forEach(function (k) { if (!badKey(k) && !Object.prototype.hasOwnProperty.call(s, k)) s[k] = raw[k]; });
  if (raw.x && typeof raw.x === 'object' && !Array.isArray(raw.x)) s.x = raw.x;
  if (typeof raw.sound === 'boolean') s.sound = raw.sound;
  if (Array.isArray(raw.log)) s.log = raw.log.filter(function (r) { return r && typeof r === 'object' && !Array.isArray(r); }).slice(-400);
  return s;
}
var save = (function () {
  try { return cleanSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch (e) { return cleanSave(null); }      // storage can be blocked; the game works without it
})();
// persistLost: the last write did not reach storage (full, or blocked), so the copy in memory is the only one that
// holds this visit's progress. A page brought back by the Back button must then not read the older stored save over it.
var persistLost = false;
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); persistLost = false; } catch (e) { persistLost = true; } }

function toast(msg) {
  // One finish can earn a medal, a rank and callback points in the same moment: keep all of them on screen.
  var now = Date.now();
  if (app.toast && msg && now - (app.toastAt || 0) < 400 && app.toast.indexOf(msg) < 0) msg = app.toast + ' ' + msg;
  app.toastAt = now;
  app.toast = msg;
  clearTimeout(app.toastT);
  showToast();
  app.toastT = setTimeout(function () { app.toast = ''; showToast(); }, 4200);
}
function showToast() {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = app.toast;
  el.hidden = !app.toast;
}

/* ---------- sound: every sound is a formula in src/synth.js, played only after a tap ---------- */
var SYNTH = window.KaputSynth;
// Sound (save.sound, the speaker) is everything; Sound effects (save.x.ui.sfx, false to turn them off) and Music
// (src/ext/music.js) can each be turned off on their own in Settings.
function sfxOn() { var u = save.x && save.x.ui; return !(u && typeof u === 'object' && !Array.isArray(u) && u.sfx === false); }
if (SYNTH) SYNTH.gate(function () { return !!save.sound && sfxOn(); });
function sfxPlay(name) { return function (code) { return SYNTH ? SYNTH.play(name, code) : 0; }; }
// Game sounds, plus sfx.voice(name, code) for a voice driven by a reading (a car cranking weak, an idle misfiring).
var sfx = {
  probe: sfxPlay('probe'), flip: sfxPlay('flip'), wrong: sfxPlay('wrong'), proven: sfxPlay('proven'), hunch: sfxPlay('hunch'),
  open: sfxPlay('open'), swap: sfxPlay('swap'), phone: sfxPlay('phone'), chime: sfxPlay('chime'),
  voice: function (name, code) { return SYNTH ? SYNTH.play(name, code) : 0; }
};

/* ---------- dates: daily jobs are keyed by the local date, 'YYYY-MM-DD' ---------- */
function keyOf(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function todayKey() { return keyOf(new Date()); }
function keyParts(key) { var p = key.split('-'); return [Number(p[0]), Number(p[1]) - 1, Number(p[2])]; }

/* ---------- part labels on a board (src/ext/signal-board.js, tree.js): two lines under the part ---------- */
var HALF = 25;
function wrapLabel(name) {
  var words = String(name).split(' '), l1 = '', l2 = '';
  for (var i = 0; i < words.length; i++) {
    if (!l2 && (!l1 || (l1 + ' ' + words[i]).length <= 11)) l1 += (l1 ? ' ' : '') + words[i];   // a long first word has line one to itself
    else l2 += (l2 ? ' ' : '') + words[i];
  }
  if (!l1) { l1 = l2; l2 = ''; }
  return l2 ? [l1, l2] : [l1];
}
function labelSVG(name) {
  var lines = wrapLabel(name), out = '<text class="lbl" y="' + (HALF + 16) + '">';
  for (var i = 0; i < lines.length; i++) {
    out += '<tspan x="0" dy="' + (i ? '1em' : 0) + '"' + (lines[i].length > 12 ? ' textLength="80" lengthAdjust="spacingAndGlyphs"' : '') + '>' + esc(lines[i]) + '</tspan>';
  }
  return out + '</text>';
}
