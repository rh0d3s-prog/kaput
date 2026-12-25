/* Keep it safe (v99). Progress lives in one browser, and a phone's browser may clear a site's storage when the site
   has not been visited for a while (Safari does after seven days of use without a visit). A player who has put some
   work in is told so once, on Play, with the two things that help: the progress code (Settings has had it all along)
   and the home-screen icon (src/ext/install.js), where it can work.

   Who sees it: KP_MIN finished jobs or more, on Play, with no other panel up. Once; then again only after KP_DAYS
   days and KP_MORE more jobs, because a code goes stale. It opens by itself, so closing it does nothing.
   Tapping either button also asks the browser to keep this site's storage (navigator.storage.persist), where the
   browser has that; it is asked from a tap, never by itself.
   Saved: save.x.keep = { at: ms it was last shown, n: jobs finished then }, read defensively. KP_FORCE = 'off'
   turns it off (the harness leaves it on; tests that count sheets on Play have fewer than KP_MIN jobs). */
var KP_FORCE = null, KP_MIN = 5, KP_DAYS = 30, KP_MORE = 10;
function kpData() {
  var r = save.x.keep, d = { at: 0, n: 0 };
  if (r && typeof r === 'object' && !Array.isArray(r)) {
    if (typeof r.at === 'number' && r.at > 0 && r.at < 1e15) d.at = Math.floor(r.at);
    if (typeof r.n === 'number' && r.n > 0 && r.n < 1e7) d.n = Math.floor(r.n);
  }
  return d;
}
function kpCount() {
  function n(o) { return Object.keys(o || {}).filter(function (k) { var r = o[k]; return !badKey(k) && r && typeof r === 'object' && r.stars > 0; }).length; }
  try { var d = sigData(); return n(d.jobs) + n(d.daily); } catch (e) { return 0; }
}
// Decided once a visit, the first time Play is drawn with nothing else in the way.
function kpFirst() {
  if (app.keep !== undefined) return;
  app.keep = 0;
  try {
    if (KP_FORCE === 'off') return;
    // Something else is up (Welcome back, the look around, a picker): not decided yet, look again on the next draw.
    if (app.wb || app.walk || app.shopPick || app.plDay || app.shpWalk || (typeof walkWants === 'function' && walkWants())) { app.keep = undefined; return; }
    var n = kpCount(), d = kpData(), now = Date.now();
    if (n < KP_MIN) { app.keep = undefined; return; }             // not yet: look again on the next draw
    // A stamp well after now, or a count above the real one (a damaged or imported save, a clock that was set ahead),
    // is not a showing: read as not valid, or the sheet would never come back.
    if (d.at > now + 864e5) d.at = 0;
    if (d.n > n) d.n = 0;
    if (d.at && !(now - d.at >= KP_DAYS * 864e5 && n - d.n >= KP_MORE)) return;
    app.keep = n;
    save.x.keep = { at: now, n: n };
    persist();
  } catch (e) { app.keep = 0; }
}
function kpSheet() {
  if (!app.keep) return '';
  var can = false, h;
  try { can = typeof instCan === 'function' && instCan(); } catch (e) { can = false; }
  h = '<p class="kp-lead">Your ' + plural(app.keep, 'job', 'jobs') + ', your rank and your shop are saved in this browser and nowhere else. A phone may clear that when you have not visited for a while, and it does not follow you to another device.</p>' +
    '<div class="actions kp-acts"><button class="btn tool" data-act="kp-copy">Copy my progress code</button>' + (can ? '<button class="btn" data-act="kp-home">Put Kaput on my home screen</button>' : '') + '</div>' +
    '<p class="muted kp-note">Paste the code somewhere you keep things. Settings, Progress brings it back' + (can ? '. From its own icon, Kaput keeps its place better.' : '.') + '</p>';
  return fitSheet('kp-close', 'Keep your progress safe', h, 'kp-sheet');
}
function kpPersist() {
  try { if (navigator.storage && typeof navigator.storage.persist === 'function') { var p = navigator.storage.persist(); if (p && typeof p.catch === 'function') p.catch(function () { /* the browser said no */ }); } } catch (e) { /* not offered here */ }
}
ACT['kp-close'] = function () { app.keep = 0; render(); };
ACT['kp-copy'] = function () {
  if (!app.keep) return;
  app.keep = 0; kpPersist();
  render();
  var code = typeof progressCodeSafe === 'function' ? progressCodeSafe() : progressCode();
  if (!code) { toast('Your progress is too large to fit in a code.'); return; }
  copyText(code, 'Progress code copied. Paste it somewhere safe.');
};
ACT['kp-home'] = function () {
  if (!app.keep) return;
  app.keep = 0; kpPersist();
  render();
  if (typeof ACT['inst-open'] === 'function') ACT['inst-open'](null);
};
// Left open and walked away from (Back, the hash, a tab): it is closed, not waiting on the next visit to Play.
var kpDrawn = false;
AFTER_RENDER.push(function () { if (!kpDrawn && app.keep) app.keep = 0; kpDrawn = false; });
(function () {
  var home = SCREENS.home;
  SCREENS.home = function () { kpDrawn = true; var h = home(); kpFirst(); return h + kpSheet(); };
})();
