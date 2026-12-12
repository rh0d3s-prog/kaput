/* theme: how the game looks. Two choices in Settings, Look, saved in save.x.ui:
   - bright: 'light' (the default since v77: the game is a bright one), 'dark', or 'auto' (follow the device, or the page
     Kaput is shown in).
   - palette: 'workshop' (the default: sky, white and indigo; shown as Bright), 'blueprint' (cool blue drawing paper) or 'contrast'
     (black on white or white on black, with fault and OK in orange and blue so they stay apart for colour-blind eyes).
   The page root carries the result: data-theme is set only for a chosen brightness (style.css and the rest already read
   it), data-kp-mode always holds the brightness in effect, and data-kp-palette the palette. theme.css keys off the last
   two. A host page that sets data-theme itself (the claude.ai viewer may) is what Auto follows. */
var THEME_BRIGHT = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
var THEME_PALETTE = [['workshop', 'Bright', 'Sky blue, white and indigo.'], ['blueprint', 'Blueprint', 'Cool blue drawing paper.'],
  ['contrast', 'High contrast', 'Plain black and white. Faults and OK in orange and blue, easy to tell apart.']];
var themeHost = null, themeHostRead = false, themeWatching = false, themeSetting = false;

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
  themeSetting = true;
  try {
    if (b !== 'auto') r.setAttribute('data-theme', b);
    else if (themeHost) r.setAttribute('data-theme', themeHost);
    else r.removeAttribute('data-theme');
    r.setAttribute('data-kp-mode', themeMode());
    r.setAttribute('data-kp-palette', themePalette());
  } finally { themeSetting = false; }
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
    if (typeof MutationObserver === 'function') new MutationObserver(function () {
      if (themeSetting) return;
      var now = r.getAttribute('data-theme');
      if (themeBright() === 'auto') { themeHost = now; themeApply(); }
      else if (now !== themeBright()) themeApply();
    }).observe(r, { attributes: true, attributeFilter: ['data-theme'] });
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
  var auto = b === 'auto' ? ' Now ' + themeMode() + ', following ' + (themeHost === 'light' || themeHost === 'dark' ? 'the page around the game.' : 'this device.') : '';
  return '<div class="set-row"><div><b>Brightness</b><p class="muted">Auto follows your device.' + auto + '</p></div>' +
    '<span class="ic-set" role="group" aria-label="Brightness">' + THEME_BRIGHT.map(function (o) {
      var on = o[0] === b;
      return '<button class="btn small' + (on ? ' on' : '') + '" data-act="th-bright" data-v="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>';
    }).join('') + '</span></div>' +
    '<div class="set-row th-row"><div><b>Colors</b><p class="muted">' + esc(THEME_PALETTE.filter(function (o) { return o[0] === p; })[0][2]) + '</p></div>' +
    '<span class="th-pick" role="group" aria-label="Colors">' + THEME_PALETTE.map(function (o) {
      var on = o[0] === p;
      return '<button class="th-sw th-sw-' + o[0] + (on ? ' on' : '') + '" data-act="th-palette" data-v="' + o[0] + '" aria-pressed="' + on + '">' +
        '<i aria-hidden="true"><s></s><s></s><s></s></i><span>' + o[1] + '</span></button>';
    }).join('') + '</span></div>';
}

themeApply();
