/* welcome back (v92): a player who returns after three days or more is met on Play, once that day, with what is
   still theirs and one button into today's job. It gives nothing: no points, no streak repair. It only says where
   things stand, so the way back in is one tap and not a hunt.

   The last day played is read from the shift's days (src/ext/shift.js), so nothing new is kept but the day the sheet
   was last shown: save.x.wb = '2026-12-23'. It opens by itself, so closing it starts nothing. */
var WB_GAP = 3;
function wbLast(today) {
  var d = shData(), sd = sigData(), last = '';
  Object.keys(d.days).forEach(function (k) { if (k < today && k > last && shActive(d, sd, k)) last = k; });
  return last;
}
function wbGap(today) {
  var last = wbLast(today);
  if (!last) return 0;
  var a = keyParts(last), b = keyParts(today), n = Math.round((new Date(b[0], b[1], b[2]).getTime() - new Date(a[0], a[1], a[2]).getTime()) / 864e5);
  return n >= WB_GAP && n < 100000 ? n : 0;
}
// Decided once a visit, the first time Play is drawn: after that the sheet is open or it is not.
function wbFirst() {
  if (app.wb !== undefined) return;
  app.wb = 0;
  try {
    var today = todayKey();
    if (save.x.wb === today || app.walk || app.shopPick || app.plDay || (typeof walkWants === 'function' && walkWants())) return;
    if (shActive(shData(), sigData(), today)) return;           // already at work today
    app.wb = wbGap(today);
    if (app.wb) { save.x.wb = today; persist(); }
  } catch (e) { app.wb = 0; }
}
function wbSheet() {
  if (!app.wb) return '';
  var d = shData(), rk = shRank(shPts(d)), n = 0, key = todayKey(), day = null, h;
  try { var m = rsJobs(); n = Object.keys(m).filter(function (k) { return m[k].acts.length > 0; }).length; } catch (e) { n = 0; }
  try { day = sigDailyFor(key); } catch (e) { day = null; }
  h = '<p class="wb-lead">' + plural(app.wb, 'day', 'days') + ' away. Everything is where you left it.</p><ul class="wb-list">' +
    '<li><b>' + esc(rk.name) + '</b>' + (rk.next ? ' · ' + rk.left + ' points to ' + esc(rk.next) : '') + '</li>' +
    (n ? '<li>' + plural(n, 'job', 'jobs') + ' half done on your bench, kept as you left ' + (n === 1 ? 'it' : 'them') + '</li>' : '') +
    '<li>Today’s job is waiting' + (day && LEVELS[day.level] ? ': ' + esc(LEVELS[day.level].toLowerCase()) : '') + '</li></ul>' +
    '<div class="actions"><button class="btn tool" data-act="wb-go">Play today’s job</button></div>';
  return fitSheet('wb-close', 'Welcome back', h, 'wb-sheet');
}
ACT['wb-close'] = function () { if (app.wb) { app.wb = 0; render(); } };
ACT['wb-go'] = function () { app.wb = 0; ACT['sig-daily'](null); };
(function () {
  var home = SCREENS.home;
  SCREENS.home = function () { wbFirst(); return home() + wbSheet(); };
})();
