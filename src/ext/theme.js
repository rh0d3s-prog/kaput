/* theme: how the game looks. Two choices in Settings, Look, saved in save.x.ui:
   - bright: 'light' (the default since v77: the game is a bright one), 'dark', or 'auto' (follow the device, or the page
     Kaput is shown in).
   - palette: 'workshop' (the default: sky, white and indigo; shown as Bright), 'blueprint' (cool blue drawing paper) or 'contrast'
     (black on white or white on black, with fault and OK in orange and blue so they stay apart for colour-blind eyes).
   The page root carries the result: data-theme is set only for a chosen brightness (style.css and the rest already read
   it), data-kp-mode always holds the brightness in effect, and data-kp-palette the palette. theme.css keys off the last
   two. A host page that sets data-theme itself (the claude.ai viewer may) is what Auto follows. */
var THEME_BRIGHT = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
// id, name, what it looks like in light, and in dark (the words under Colors follow the brightness in effect).
var THEME_PALETTE = [['workshop', 'Bright', 'Sky blue, white and indigo.', 'Deep indigo with bright colors.'],
  ['blueprint', 'Blueprint', 'Cool blue drawing paper.', 'A navy blueprint.'],
  ['contrast', 'High contrast', 'Plain black and white. Faults and OK in orange and blue, easy to tell apart.', 'Plain black and white. Faults and OK in orange and blue, easy to tell apart.']];
var themeHost = null, themeHostRead = false, themeWatching = false, themeObs = null;
// Writes data-theme only when it changes: a same-value write would still wake the observer below.
function themeAttr(r, v) {
  var cur = r.getAttribute('data-theme');
  if (v === null || v === undefined || v === '') { if (cur !== null) r.removeAttribute('data-theme'); }
  else if (cur !== v) r.setAttribute('data-theme', v);
}

function themeUi() { var x = save.x && save.x.ui; return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
function themeBright() { var v = themeUi().bright; return v === 'auto' || v === 'dark' ? v : 'light'; }
function themePalette() { var v = themeUi().palette; return v === 'blueprint' || v === 'contrast' ? v : 'workshop'; }
function themeRoot() { try { return document.documentElement || null; } catch (e) { return null; } }
function themeDeviceDark() {
  try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
}
// The brightness in effect: the player's choice, else the host page's, else the device's.
function themeMode() {
  var b = themeBright();
  if (b !== 'auto') return b;
  if (themeHost === 'light' || themeHost === 'dark') return themeHost;
  return themeDeviceDark() ? 'dark' : 'light';
}
function themeApply() {
  var r = themeRoot();
  if (!r || typeof r.setAttribute !== 'function') return;
  if (!themeHostRead) { themeHostRead = true; themeHost = r.getAttribute('data-theme'); }
  var b = themeBright();
  themeAttr(r, b !== 'auto' ? b : themeHost);
  r.setAttribute('data-kp-mode', themeMode());
  r.setAttribute('data-kp-palette', themePalette());
  // The game's own write is not the host's: drop its record, so the observer hears only the page around the game.
  // (The observer runs after this function has returned, so a flag set and cleared here could never tell it.)
  try { if (themeObs && typeof themeObs.takeRecords === 'function') themeObs.takeRecords(); } catch (e) { /* kept */ }
  themeWatch(r);
}
// Follow the device turning dark at sunset, and a host page changing data-theme; a chosen brightness is put back.
function themeWatch(r) {
  if (themeWatching) return;
  themeWatching = true;
  try {
    var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
    if (mq) { var f = function () { themeApply(); }; if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f); }
  } catch (e) { /* no media queries here */ }
  try {
    if (typeof MutationObserver === 'function') {
      themeObs = new MutationObserver(function () {
        var now = r.getAttribute('data-theme'), b = themeBright();
        if (b === 'auto') { if (now !== themeHost) { themeHost = now; themeApply(); } }
        // A chosen brightness is put back; what the host asked for is kept for a later Auto.
        else if (now !== b) { themeHost = now; themeApply(); }
      });
      themeObs.observe(r, { attributes: true, attributeFilter: ['data-theme'] });
    }
  } catch (e) { /* no observer here */ }
}
function themeSet(k, v) {
  var x = themeUi();
  x[k] = v;
  save.x.ui = x;
  persist();
  themeApply();
  render();
}
ACT['th-bright'] = function (el) { var v = el && el.getAttribute('data-v'); if (THEME_BRIGHT.some(function (o) { return o[0] === v; })) themeSet('bright', v); };
ACT['th-palette'] = function (el) { var v = el && el.getAttribute('data-v'); if (THEME_PALETTE.some(function (o) { return o[0] === v; })) themeSet('palette', v); };

function themeSettingHTML() {
  var b = themeBright(), p = themePalette();
  // What Auto follows is said once, and truly: the page around the game when it sets a look, else the device.
  var host = themeHost === 'light' || themeHost === 'dark', auto = b === 'auto' ? ' Now ' + themeMode() + '.' : '', dark = themeMode() === 'dark';
  return '<div class="set-row"><div><b>Brightness</b><p class="muted">Auto follows ' + (host ? 'the page around the game' : 'your device') + '.' + auto + '</p></div>' +
    '<span class="ic-set" role="group" aria-label="Brightness">' + THEME_BRIGHT.map(function (o) {
      var on = o[0] === b;
      return '<button class="btn small' + (on ? ' on' : '') + '" data-act="th-bright" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>';
    }).join('') + '</span></div>' +
    '<div class="set-row th-row"><div><b>Colors</b><p class="muted">' + esc(THEME_PALETTE.filter(function (o) { return o[0] === p; })[0][dark ? 3 : 2]) + '</p></div>' +
    '<span class="th-pick" role="group" aria-label="Colors">' + THEME_PALETTE.map(function (o) {
      var on = o[0] === p;
      return '<button class="th-sw th-sw-' + o[0] + (on ? ' on' : '') + '" data-act="th-palette" data-v="' + o[0] + '" aria-pressed="' + on + '">' +
        '<i aria-hidden="true"><s></s><s></s><s></s></i><span>' + o[1] + '</span></button>';
    }).join('') + '</span></div>';
}

// The save can be replaced from outside themeSet (another tab's save, a pasted progress code): every redraw checks the
// page still shows the saved look, and writes only when it does not.
AFTER_RENDER.push(function () {
  var r = themeRoot();
  if (!r || typeof r.getAttribute !== 'function' || typeof r.setAttribute !== 'function') return;
  var b = themeBright(), want = b !== 'auto' ? b : themeHost;
  if (want === undefined || want === '') want = null;
  if (!themeHostRead || r.getAttribute('data-theme') !== want || r.getAttribute('data-kp-mode') !== themeMode() ||
    r.getAttribute('data-kp-palette') !== themePalette()) themeApply();
});

themeApply();
