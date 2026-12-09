/* settings: play preferences, and moving progress between browsers with a code. There are no accounts, so
   progress lives in one browser; a progress code is the whole save, packed as text. */
var PROGRESS_PREFIX = 'KPS1.';

function packText(s) {
  var bytes = new TextEncoder().encode(s), bin = '';
  for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpackText(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  var bin = atob(s), bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function progressCode() { return PROGRESS_PREFIX + packText(JSON.stringify(save)); }

// A code is untrusted text. It is read by the same rule as the save at startup (cleanSave, src/ui1.js).
function cleanProgress(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return cleanSave(raw);
}
function readProgressCode(text) {
  var m = String(text).match(/KPS1\.([A-Za-z0-9_-]+)/);
  if (!m) return { error: 'That is not a progress code. Progress codes start with KPS1.' };
  if (m[1].length > 600000) return { error: 'That is too large to be a progress code.' };
  var raw;
  try { raw = JSON.parse(unpackText(m[1])); } catch (e) { return { error: 'That code is damaged. Copy it again from the other browser.' }; }
  var clean = cleanProgress(raw);
  return clean ? { progress: clean } : { error: 'That code does not hold any progress.' };
}
// The save becomes exactly the restored one: nothing of the old save is left over.
function applyProgress(clean) {
  Object.keys(save).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(clean, k)) delete save[k]; });
  Object.keys(clean).forEach(function (k) { save[k] = clean[k]; });
  persist();
}
// What a save holds, in words: service jobs done and daily results (read as defensively as sigData reads them).
function progressSummary(p) {
  var sg = p && p.x && typeof p.x.signal === 'object' && p.x.signal && !Array.isArray(p.x.signal) ? p.x.signal : {};
  function count(m) { return m && typeof m === 'object' && !Array.isArray(m) ? Object.keys(m).filter(function (k) { return !badKey(k); }).length : 0; }
  return plural(count(sg.jobs), 'job', 'jobs') + ' and ' + plural(count(sg.daily), 'daily result', 'daily results');
}

function viewSettings() {
  var s = app.settings || (app.settings = { msg: '', pending: null });
  var cur = fitCur('settings', ['play', 'look', 'sound', 'progress', 'over'], s.pending ? 'progress' : 'play');
  if (s.pending) cur = 'progress';
  var h = topBar() + '<header class="section fit-head"><h1>Settings</h1></header>' +
    fitTabs('settings', [['play', 'Play'], ['look', 'Look'], ['sound', 'Sound'], ['progress', 'Progress'], ['over', 'Start over']], cur, 'Settings');
  var play = '', look = '', snd = '', prog = '', over = '';
  look += '<section class="section"><h2 class="sr-only">Look</h2><div class="set-list">' + (typeof themeSettingHTML === 'function' ? themeSettingHTML() : '') + '</div></section>';
  play += '<section class="section"><h2 class="sr-only">Play</h2><div class="set-list">' +
    (typeof fxSettingHTML === 'function' ? fxSettingHTML() : '') + (typeof icSettingHTML === 'function' ? icSettingHTML() : '') + (typeof stSettingHTML === 'function' ? stSettingHTML() : '') + '</div></section>';
  // The speaker at the top mutes everything; these say what plays when it is not muted.
  snd += '<section class="section"><h2 class="sr-only">Sound</h2>' +
    '<p class="muted set-mute-note">' + (save.sound ? 'What plays while the speaker at the top is on.' : 'Muted now. The speaker at the top turns these back on.') + '</p><div class="set-list">' +
    '<div class="set-row"><div><b>Sound effects</b><p class="muted">Clicks, tools and the machines you test.</p></div>' +
    '<button class="btn small' + (sfxOn() ? ' on' : '') + '" data-act="sfx" aria-pressed="' + sfxOn() + '">' + (sfxOn() ? 'On' : 'Off') + '</button></div>' +
    (typeof musicSettingHTML === 'function' ? musicSettingHTML() : '') + '</div></section>';
  prog += '<section class="section"><h2>Move your progress</h2><p class="lede">There are no accounts. Progress lives in this browser: ' + progressSummary(save) + ' so far. To carry it to another device, copy the code here and restore it there.</p>' +
    '<div class="actions"><button class="btn tool" data-act="set-export">Copy progress code</button></div>' +
    '<form class="inline-form" id="restore-form"><label for="restore-code">Restore from a code</label><input type="text" id="restore-code" placeholder="KPS1." autocomplete="off" spellcheck="false"><button class="btn" type="submit">Restore</button></form>';
  prog += '<p class="set-msg" role="status">' + esc(s.msg) + '</p></section>';
  over += '<section class="section"><h2>Start over</h2><p class="muted">Erases everything in this browser: jobs, daily results, rating, medals, skills, field manual cards, the playtest report and drafts.</p>' +
    '<div class="actions"><button class="btn quiet" data-act="set-erase">Erase progress</button></div></section>';
  h += fitPanel('settings', 'play', play, cur) + fitPanel('settings', 'look', look, cur) + fitPanel('settings', 'sound', snd, cur) + fitPanel('settings', 'progress', prog, cur) + fitPanel('settings', 'over', over, cur);
  if (s.pending) {
    h += fitSheet('set-restore-no', 'Restore this progress?', '<p class="set-confirm">That code holds ' + progressSummary(s.pending) + '. Restoring it replaces what is saved in this browser.</p>' +
      '<div class="actions"><button class="btn tool" data-act="set-restore-yes">Replace mine</button><button class="btn" data-act="set-restore-no">Keep mine</button></div>');
  } else if (app.armed === 'erase') {
    h += fitSheet('set-erase-no', 'Really erase everything?', '<p>Everything in this browser goes: jobs, daily results, rating, medals, skills, field manual cards, the playtest report and drafts. This cannot be undone.</p>' +
      '<div class="actions"><button class="btn hot" data-act="set-erase">Erase everything</button><button class="btn" data-act="set-erase-no">Keep it</button></div>');
  }
  return h;
}
ACT['set-erase-no'] = function () { app.armed = ''; render(); };
ACT['set-export'] = function () { copyText(progressCode(), 'Progress code copied. Restore it on the other device.'); };
ACT['set-restore-yes'] = function () {
  var s = app.settings;
  if (!s || !s.pending) return;
  applyProgress(s.pending);
  s.pending = null;
  s.msg = 'Progress restored.';
  render();
};
ACT['set-restore-no'] = function () { if (app.settings) { app.settings.pending = null; app.settings.msg = 'Nothing was changed.'; render(); } };
ACT['set-erase'] = function () {
  if (app.armed !== 'erase') { app.armed = 'erase'; render(); return; }
  app.armed = '';
  applyProgress(cleanSave({ sound: save.sound, x: { ui: save.x.ui } }));   // progress goes; sound, motion, labels, music and look stay
  if (app.settings) app.settings.msg = 'Progress erased.';
  render();
};
KEEP_ARMED['set-erase'] = 1;
ON_SUBMIT['restore-form'] = function () {
  var el = document.getElementById('restore-code'), got = readProgressCode(el ? el.value : '');
  var s = app.settings || (app.settings = { msg: '', pending: null });
  if (got.error) { s.msg = got.error; s.pending = null; } else { s.msg = ''; s.pending = got.progress; }
  render();
};
SCREENS.settings = viewSettings;
HOME_ROWS.push({ section: 'you', group: 'Settings', order: 10, html: function () { return rowButton('settings', 'Settings', 'Sound, music, light or dark, and moving your save.', ''); } });
