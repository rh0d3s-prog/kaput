/* settings: play preferences, and moving progress between browsers with a code. There are no accounts, so
   progress lives in one browser; a progress code is the whole save, packed as text. */
var PROGRESS_PREFIX = 'KPS1.', PROGRESS_MAX = 600000;   // the longest code body (characters after the prefix) that is read back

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
// The code, or '' when it is longer than readProgressCode takes back: every place that hands a code out asks here.
function progressCodeSafe() { var code = progressCode(); return code.length - PROGRESS_PREFIX.length > PROGRESS_MAX ? '' : code; }

// A code is untrusted text. It is read by the same rule as the save at startup (cleanSave, src/ui1.js).
function cleanProgress(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return cleanSave(raw);
}
function readProgressCode(text) {
  var m = String(text).match(/KPS1\.([A-Za-z0-9_-]+)/);
  if (!m) return { error: 'That is not a progress code. Progress codes start with KPS1.' };
  if (m[1].length > PROGRESS_MAX) return { error: 'That is too large to be a progress code.' };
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
  benchPutDown();
  benchRejudge();
}
/* A finished bench still in memory belongs to the save that has just gone: its "So what was it?" question, the field
   manual card held back while that question is open (FR_WAIT, src/ext/framing.js) and its result would otherwise be
   written into the new save afterwards (an erased save got a card and a three-star result for a job never played in
   it). Such a bench is put down and the held cards are dropped. A bench still being worked is left to benchRejudge. */
function benchPutDown() {
  try { if (typeof FR_WAIT !== 'undefined') FR_WAIT = []; } catch (e) { /* no question was waiting */ }
  ['sig', 'tree'].forEach(function (k, slot) {
    var g = app[k];
    if (!g || !g.recorded) return;
    app[k] = null;
    // Not a bench left by the player: the watch in src/ext/svc-resume.js must not clear the new save's kept bench for it.
    try { if (typeof rsJobPrev2 !== 'undefined' && rsJobPrev2[slot] === g) { rsJobPrev2[slot] = null; rsJobLast2[slot] = ''; } } catch (e) { /* a courtesy */ }
  });
}
/* A bench left in memory (app.sig, app.tree) was opened against the save that has just been replaced. It is judged
   again against the new one, as it is when another tab's save arrives (takeSave, src/ui4.js; the rule is in
   src/ext/svc-resume.js): a bench behind what the new save keeps is put down. Then, for what still stands: a day's
   try whose day already has a result is a practice run, and a job that already has a result is a job seen before
   (g.shHad, g.shOld, src/ext/shift.js). Without this, a job opened fresh and finished after restoring a code that
   holds its result was paid as a first pass again. It only ever takes a first pass away, never gives one. */
function benchRejudge() {
  if (typeof ON_STORAGE !== 'undefined') ON_STORAGE.forEach(function (f) { try { f(); } catch (e) { /* a courtesy */ } });
  [app.sig, app.tree].forEach(function (g) {
    try {
      if (!g || !g.G || g.recorded || !g.src || typeof g.src !== 'object') return;
      var s = g.src, d = sigData(), r, gate;
      if (s.kind === 'job') {
        r = sigGet(d.jobs, s.id);
        if (r) { g.shHad = true; if (typeof shellJobDone === 'function' && shellJobDone(r)) g.shOld = true; }
      } else if (!s.practice && typeof s.key === 'string') {
        if (s.kind === 'daily') { if (sigGet(d.daily, s.key)) s.practice = true; }
        else if (typeof rsGate === 'function' && (gate = rsGate(s)) && rsDayDone(gate, s.key)) s.practice = true;
      }
    } catch (e) { /* the bench stays as it was */ }
  });
}
// What a save holds, in words: jobs done and daily results (read as defensively as sigData reads them). Jobs are the
// written jobs and the full jobs (x.full.jobs); daily results are the job of the day, the Garage daily (x.gdaily.days)
// and each shop's daily (x.shpday.<shop>), so a save whose results are all of the newer kinds never reads as empty.
function progressSummary(p) {
  function obj(m) { return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; }
  function count(m) { return Object.keys(obj(m)).filter(function (k) { return !badKey(k); }).length; }
  var x = obj(p && p.x), sg = obj(x.signal), sd = obj(x.shpday), days = count(sg.daily) + count(obj(x.gdaily).days);
  Object.keys(sd).forEach(function (s) { if (!badKey(s)) days += count(sd[s]); });
  return plural(count(sg.jobs) + count(obj(x.full).jobs), 'job', 'jobs') + ' and ' + plural(days, 'daily result', 'daily results');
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
    (typeof fxSettingHTML === 'function' ? fxSettingHTML() : '') + (typeof icSettingHTML === 'function' ? icSettingHTML() : '') + (typeof stSettingHTML === 'function' ? stSettingHTML() : '') + (typeof hdSettingHTML === 'function' ? hdSettingHTML() : '') + '</div></section>';
  // The speaker at the top mutes everything; these say what plays when it is not muted.
  snd += '<section class="section"><h2 class="sr-only">Sound</h2>' +
    '<p class="muted set-mute-note">' + (save.sound ? 'What plays while the speaker at the top is on.' : 'Muted now. The speaker at the top turns these back on.') + '</p><div class="set-list">' +
    '<div class="set-row"><div><b>Sound effects</b><p class="muted">Clicks, tools and the machines you test.</p></div>' +
    '<button class="btn small' + (sfxOn() ? ' on' : '') + '" aria-label="Sound effects: ' + (sfxOn() ? 'On' : 'Off') + '" data-act="sfx" aria-pressed="' + sfxOn() + '">' + (sfxOn() ? 'On' : 'Off') + '</button></div>' +
    (typeof musicSettingHTML === 'function' ? musicSettingHTML() : '') + '</div></section>';
  // The status line is drawn where the player is: under Start over for an erase, under Progress for the rest.
  // It arrives with the redraw, already filled, which a screen reader does not announce as a change; so the control
  // the focus comes back to (the field, Restore, Copy progress code, Erase progress) is described by it and reads it.
  var msgOver = s.msgAt === 'over' && !!s.msg, said = s.msg && !msgOver ? ' aria-describedby="set-msg"' : '';
  prog += '<section class="section"><h2>Move your progress</h2><p class="lede">There are no accounts. Progress lives in this browser: ' + progressSummary(save) + ' so far. To carry it to another device, copy the code here and restore it there.</p>' +
    '<div class="actions"><button class="btn tool" data-act="set-export"' + said + '>Copy progress code</button></div>' +
    '<form class="inline-form" id="restore-form"><label for="restore-code">Restore from a code</label><input type="text" id="restore-code" placeholder="KPS1." autocomplete="off" spellcheck="false"' + said + '><button class="btn" type="submit" id="restore-go"' + said + '>Restore</button></form>';
  prog += '<p class="set-msg" id="set-msg" role="status">' + esc(msgOver ? '' : s.msg) + '</p></section>';
  over += '<section class="section"><h2>Start over</h2><p class="muted">Erases everything in this browser: jobs, daily results, rating, medals, skills, field manual cards, the playtest report and drafts.</p>' +
    '<div class="actions"><button class="btn quiet"' + (msgOver ? ' aria-describedby="set-msg-over"' : '') + ' data-act="set-erase">Erase progress</button></div>' + (msgOver ? '<p class="set-msg" id="set-msg-over" role="status">' + esc(s.msg) + '</p>' : '') + '</section>';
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
// A code longer than readProgressCode takes back is never handed out as if it would work.
ACT['set-export'] = function () {
  var code = progressCodeSafe();
  if (!code) {
    (app.settings || (app.settings = { msg: '', pending: null })).msg = 'Your progress is too large to fit in a code.';
    app.settings.msgAt = '';
    render();
    return;
  }
  copyText(code, 'Progress code copied. Restore it on the other device.');
};
ACT['set-restore-yes'] = function () {
  var s = app.settings;
  if (!s || !s.pending) return;
  applyProgress(s.pending);
  s.pending = null;
  s.msg = 'Progress restored.'; s.msgAt = '';
  render();
};
ACT['set-restore-no'] = function () { if (app.settings) { app.settings.pending = null; app.settings.msg = 'Nothing was changed.'; app.settings.msgAt = ''; render(); } };
ACT['set-erase'] = function () {
  if (app.armed !== 'erase') { app.armed = 'erase'; render(); return; }
  app.armed = '';
  // Progress goes; the switches on Settings stay: sound, motion, labels, music and look (x.ui), and the helper
  // switched off (x.hand, src/ext/z-hand.js), kept only as the one flag it saves.
  var keep = { ui: save.x.ui }, hd = save.x.hand;
  if (hd && typeof hd === 'object' && !Array.isArray(hd) && (hd.off === 1 || hd.off === true)) keep.hand = { off: 1 };
  applyProgress(cleanSave({ sound: save.sound, x: keep }));
  if (app.settings) { app.settings.msg = 'Progress erased.'; app.settings.msgAt = 'over'; }
  render();
};
KEEP_ARMED['set-erase'] = 1;
ON_SUBMIT['restore-form'] = function () {
  var el = document.getElementById('restore-code'), got = readProgressCode(el ? el.value : '');
  var s = app.settings || (app.settings = { msg: '', pending: null });
  s.msgAt = '';
  if (got.error) { s.msg = got.error; s.pending = null; } else { s.msg = ''; s.pending = got.progress; }
  render();
};
SCREENS.settings = viewSettings;
