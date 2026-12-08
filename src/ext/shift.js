/* The shift: what a day of Kaput is. Shown as one card on Today (shCard, called by src/ext/shell.js).

   A shift is up to three tasks:
     Job     today's service job (the daily, the same for everyone)
     Triage  today's Triage run (src/ext/triage.js), once Sprint has opened
     Shop    any one job from a set, solved today (an Academy lesson counts)
   Each task done is 10 points, a whole shift 20 more. Points only ever add up, and they make the rank:
   Trainee, Apprentice, Technician, Journeyman, Senior tech, Master.

   The streak is days in a row with at least one task done. One missed day in any seven is forgiven (the freeze), as
   long as the day before it was worked; an unplayed today never breaks it.

   Saved in save.x.shift = { pts, seeded, days: { 'YYYY-MM-DD': { j, t, s, f } } } (1 when that task, or the whole
   shift f, has been paid). Days are kept for 400 days. A save from before the shift is paid once for the daily jobs
   it already holds (seeded). Nothing here touches a job, a daily or a result. */
var SH_TASK = 10, SH_FULL = 20, SH_KEEP = 400, SH_KEY = /^\d{4}-\d{2}-\d{2}$/;
var SH_RANKS = [[0, 'Trainee'], [50, 'Apprentice'], [150, 'Technician'], [400, 'Journeyman'], [800, 'Senior tech'], [1500, 'Master']];
function shNum(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
function shBit(v) { return v === 1 || v === true ? 1 : 0; }
function shData() {
  var raw = save.x.shift, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  var d = { pts: Math.min(shNum(r.pts), 1e7), seeded: shBit(r.seeded), days: {} };
  var ds = r.days && typeof r.days === 'object' && !Array.isArray(r.days) ? r.days : {};
  Object.keys(ds).filter(function (k) { return SH_KEY.test(k) && ds[k] && typeof ds[k] === 'object'; }).sort().slice(-SH_KEEP).forEach(function (k) {
    d.days[k] = { j: shBit(ds[k].j), t: shBit(ds[k].t), s: shBit(ds[k].s), f: shBit(ds[k].f) };
  });
  if (!d.seeded) {
    d.seeded = 1;
    var n = 0;
    try { Object.keys(sigData().daily).forEach(function (k) { if (SH_KEY.test(k)) { n++; shDay(d, k).j = 1; } }); } catch (e) { n = 0; }
    d.pts += SH_TASK * Math.min(n, 4000);
  }
  // rk: the rank last announced. A save from before it existed takes the rank it holds now, without a toast.
  d.rk = typeof r.rk === 'number' && r.rk >= 0 && r.rk < SH_RANKS.length ? Math.floor(r.rk) : shRank(d.pts).i;
  save.x.shift = d;
  return d;
}
function shHas(map, k) { return Object.prototype.hasOwnProperty.call(map, k); }
function shDay(d, key) { if (!shHas(d.days, key)) d.days[key] = { j: 0, t: 0, s: 0, f: 0 }; return d.days[key]; }
function shTriOpen() { try { return typeof triOpen === 'function' && triOpen(); } catch (e) { return false; } }
// Today's tasks and whether each is done. Triage is left out until Sprint has opened.
function shTasks(d, key) {
  var day = shHas(d.days, key) ? d.days[key] : { j: 0, t: 0, s: 0, f: 0 }, out = [];
  var job = false, tri = false;
  try { job = !!sigGet(sigData().daily, key); } catch (e) { job = false; }
  try { tri = typeof triData === 'function' && shHas(triData().days, key); } catch (e) { tri = false; }
  out.push({ k: 'j', name: 'Job', done: job || !!day.j });
  if (shTriOpen() || tri) out.push({ k: 't', name: 'Triage', done: tri || !!day.t });
  out.push({ k: 's', name: 'Shop', done: !!day.s });
  return out;
}
// Pay for what has been done today and not yet paid. Returns the points just earned. The shop job is paid where it
// is seen (shWatch): its bit is the only record that it was done.
function shSync() {
  var d = shData(), key = todayKey(), tasks = shTasks(d, key), got = 0, all = true;
  tasks.forEach(function (t) {
    if (!t.done) { all = false; return; }
    var day = shDay(d, key);
    if (!day[t.k]) { day[t.k] = 1; got += SH_TASK; }
  });
  if (all && tasks.length && !shDay(d, key).f) { d.days[key].f = 1; got += SH_FULL; }
  // A daily started before midnight and finished after it is saved under the day it started: pay its Job task there.
  try {
    var kp = keyParts(key), yk = keyOf(new Date(kp[0], kp[1], kp[2] - 1));
    if (sigGet(sigData().daily, yk) && !(shHas(d.days, yk) && d.days[yk].j)) { shDay(d, yk).j = 1; got += SH_TASK; }
  } catch (e) { /* no daily data */ }
  if (got) { d.pts += got; persist(); }
  return got;
}
// A job from a set, solved: today's shop task. Seen once per job, after its result is recorded.
function shWatch(g) {
  if (!g || !g.recorded || g.shSeen) return;
  g.shSeen = 1;
  // Today's job solved as practice because its one real try was spent (left, or lost to a reload): the day's result
  // stays unrecorded, but the shift's Job task is done, so a slip does not end the streak.
  if (g.G && g.G.solved && g.src && g.src.kind === 'daily' && g.src.practice && g.src.key === todayKey() && typeof sigDayStarted === 'function' && sigDayStarted('daily', g.src.key)) {
    var dd = shData(), dj = shDay(dd, g.src.key);
    if (!dj.j) { dj.j = 1; dd.pts += SH_TASK; persist(); }
    return;
  }
  if (!(g.G && g.G.solved && g.src && g.src.kind === 'job')) return;
  var d = shData(), day = shDay(d, todayKey());
  if (day.s) return;
  day.s = 1; d.pts += SH_TASK;
  persist();
}
AFTER_RENDER.push(function () {
  shData();                                    // reads rk before anything is paid in this render
  shWatch(app.sig); shWatch(app.tree);
  shSync();
  var r = shAnnounce();
  if (r) toast(r.trim());
});
// A rank is announced once, by whichever payment reaches it: compared with the rank last announced (save.x.shift.rk),
// never with the points at the start of one payer, so points paid by several hooks in one render (the shop task,
// then the job of the week) still announce the rank they reach. Returns ' Rank: <name>.' or ''.
function shAnnounce() {
  var d = shData(), k = shRank(d.pts);
  if (k.i <= d.rk) { d.rk = k.i; return ''; }
  d.rk = k.i; persist(); sfx.chime();
  return ' Rank: ' + k.name + '.';
}
// Points paid from outside the shift's own tasks (the job of the week, a callback closed), announced in the payer's
// own toast (one toast replaces another).
function shPay(n) {
  shData().pts += n;
  return shAnnounce();
}
function shRank(pts) {
  var i = 0;
  for (var k = 0; k < SH_RANKS.length; k++) if (pts >= SH_RANKS[k][0]) i = k;
  var next = SH_RANKS[i + 1] || null;
  return { i: i, name: SH_RANKS[i][1], next: next ? next[1] : '', left: next ? next[0] - pts : 0 };
}
// A day counts when any task was done on it.
function shActive(d, sd, key) {
  var x = shHas(d.days, key) ? d.days[key] : null;
  return !!(x && (x.j || x.t || x.s)) || !!sigGet(sd.daily, key);
}
// The streak, walking back from today. ice: the days a freeze covered. ready: no freeze used in the last seven days.
function shStreak(d, sd, key) {
  var p = keyParts(key), t = new Date(p[0], p[1], p[2]), n = 0, ice = {}, last = -99, i = 0, ready = true;
  function back() { t.setDate(t.getDate() - 1); i++; }
  if (!shActive(d, sd, key)) back();
  for (var guard = 0; guard < 4000; guard++) {
    var k = keyOf(t);
    if (shActive(d, sd, k)) { n++; back(); continue; }
    if (i - last < 7) break;                                 // the freeze is spent for this stretch
    var y = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1);
    if (!shActive(d, sd, keyOf(y))) break;                    // a freeze only bridges: the day before must be worked
    ice[k] = 1; last = i;
    if (i < 7) ready = false;
    back();
  }
  if (!n) { ice = {}; ready = true; }
  return { n: n, ice: ice, ready: ready };
}
// The last seven days as dots, oldest first: filled when worked, hatched when frozen, ringed for today.
function shWeek(d, sd, key, st) {
  var p = keyParts(key), h = '', n = 0;
  for (var i = 6; i >= 0; i--) {
    var t = new Date(p[0], p[1], p[2]); t.setDate(t.getDate() - i);
    var k = keyOf(t), on = shActive(d, sd, k), ice = !on && shHas(st.ice, k);
    if (on) n++;
    h += '<i class="' + (on ? 'on' : ice ? 'ice' : '') + (i === 0 ? ' now' : '') + '">' + 'SMTWTFS'.charAt(t.getDay()) + '</i>';
  }
  return '<p class="week" role="img" aria-label="' + n + ' of the last 7 days worked">' + h + '</p>';
}
function shTaskHTML(t) {
  if (t.done) return '<span class="shift-task on"><i aria-hidden="true">✓</i>' + t.name + '<span class="sr"> done</span></span>';
  var act = t.k === 'j' ? 'data-act="sig-daily"' : t.k === 't' ? 'data-act="go" data-to="sprint"' : 'data-act="go" data-to="work"';
  return '<button class="shift-task" ' + act + '>' + t.name + '</button>';
}
// The card on Today, in the streak card's place.
function shCard() {
  shSync();
  var d = shData(), sd = sigData(), key = todayKey(), tasks = shTasks(d, key), st = shStreak(d, sd, key), rk = shRank(d.pts);
  var done = tasks.filter(function (t) { return t.done; }).length;
  return '<section class="tcard tcard-small tcard-streak tcard-shift"><p class="eyebrow">Shift · ' + done + ' of ' + tasks.length + '</p>' +
    '<p class="shift-tasks">' + tasks.map(shTaskHTML).join('') + '</p>' +
    '<div class="shift-mid"><p class="shift-rank"><b>' + rk.name + '</b> <span class="muted">' + plural(st.n, 'day', 'days') + ' in a row</span></p>' + (done ? '<button class="shift-share" data-act="sh-share" aria-label="Share today" title="Share today"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/></svg></button>' : '') + '</div>' +
    '<p class="muted shift-note">' + (rk.next ? rk.left + ' to ' + rk.next + '. ' : '') + (st.n ? (st.ready ? 'One missed day a week is forgiven.' : 'This week’s missed day is used.') : 'Do one task to start a streak.') + '</p>' +
    shWeek(d, sd, key, st) + '</section>';
}

/* ---------- the day to share, and tomorrow ----------
   Share today: one text for the whole day (the shift, the streak, the rank, the job's result line and squares, the
   Triage score, the week) and where to play. It says how the day went, never an answer. */
function shSite() { try { var p = String(PT_REPO).split('/'); return p.length === 2 ? 'https://' + p[0] + '.github.io/' + p[1] + '/' : ''; } catch (e) { return ''; } }
function shShareText() {
  var d = shData(), sd = sigData(), key = todayKey(), tasks = shTasks(d, key), st = shStreak(d, sd, key), rk = shRank(d.pts), L = [];
  var done = tasks.filter(function (t) { return t.done; }).length, p = keyParts(key), wk = '';
  L.push('Kaput · ' + key);
  L.push('Shift ' + done + ' of ' + tasks.length + ' · ' + plural(st.n, 'day', 'days') + ' in a row · ' + rk.name);
  var rec = null, tri = null;
  try { rec = sigGet(sd.daily, key); } catch (e) { rec = null; }
  if (rec) {
    var own = typeof rec.share === 'string' ? rec.share.split('\n').slice(1, 3).filter(function (s) { return !!s; }) : [];
    if (own.length) { L.push('Job: ' + own[0].slice(0, 200)); if (own[1]) L.push(own[1].slice(0, 200)); }
    else { var n = Math.max(0, Math.min(3, shNum(rec.stars))); L.push('Job: ' + String(SIG_VERDICT[rec.verdict] || 'Done') + ' ' + '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n)); }
  }
  try { tri = typeof triData === 'function' ? triToday(triData()) : null; } catch (e) { tri = null; }
  if (tri) L.push('Sprint: ' + tri.score + ' points, best streak ' + tri.streak);
  if (shHas(d.days, key) && d.days[key].s) L.push('Shop job: done');
  for (var i = 6; i >= 0; i--) {
    var t = new Date(p[0], p[1], p[2]); t.setDate(t.getDate() - i);
    var k = keyOf(t);
    wk += shActive(d, sd, k) ? '🟩' : shHas(st.ice, k) ? '🟦' : '⬜';
  }
  L.push('Week: ' + wk);
  var site = shSite();
  if (site) L.push(site);
  return L.join('\n');
}
ACT['sh-share'] = function () { shareText(shShareText(), 'Share today'); };
// Tomorrow's job, for the line under today's result: its title and level. Nothing a player could not read on
// tomorrow's card. Empty when the job cannot be drawn.
function shTomorrow() {
  try {
    var p = keyParts(todayKey()), t = new Date(p[0], p[1], p[2] + 1), day = sigDailyFor(keyOf(t));
    return day && day.rig && day.rig.title ? { title: String(day.rig.title), level: String(LEVELS[day.level] || ''), say: String(day.say || '') } : null;
  } catch (e) { return null; }
}
function shTomorrowHTML() {
  var tm = shTomorrow();
  return tm ? '<p class="muted tcard-tom">Tomorrow: <b>' + esc(tm.title) + '</b>' + (tm.level ? ' · ' + esc(tm.level) : '') + '</p>' : '';
}
