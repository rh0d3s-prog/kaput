/* The shift: what a day of Kaput is. Shown in the Today sheet on Play (shCard, called by src/ext/play.js).

   A shift is up to three tasks:
     Job     today's service job (the daily, the same for everyone)
     Triage  today's Triage run (src/ext/triage.js), once Sprint has opened
     Shop    any one job from a set, solved today (an Academy lesson counts)
   Each task done is 10 points, a whole shift 20 more. Points only ever add up, and they make the rank:
   Trainee, Apprentice, Technician, Journeyman, Senior tech, Master, Foreman, Chief tech, Legend.

   The streak is days in a row with at least one task done. One missed day in any seven is forgiven (the freeze), as
   long as the day before it was worked; an unplayed today never breaks it.

   Saved in save.x.shift = { pts, seeded, days: { 'YYYY-MM-DD': { j, t, s, f } } } (1 when that task, or the whole
   shift f, has been paid). The last 4000 days worked are kept, as far back as the streak is ever walked, so a long run
   of days never shrinks because its early days aged out. A save from before the shift is paid once for the daily jobs
   it already holds (seeded). Nothing here touches a job, a daily or a result. */
var SH_TASK = 10, SH_FULL = 20, SH_KEEP = 4000, SH_KEY = /^\d{4}-\d{2}-\d{2}$/;
var SH_RANKS = [[0, 'Trainee'], [50, 'Apprentice'], [150, 'Technician'], [400, 'Journeyman'], [800, 'Senior tech'], [1500, 'Master'], [3000, 'Foreman'], [5500, 'Chief tech'], [9000, 'Legend']];
function shNum(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.floor(v) : 0; }
function shBit(v) { return v === 1 || v === true ? 1 : 0; }
function shData() {
  var raw = save.x.shift, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  var d = { pts: Math.min(shNum(r.pts), 1e7), seeded: shBit(r.seeded), days: {} };
  var ds = r.days && typeof r.days === 'object' && !Array.isArray(r.days) ? r.days : {};
  // The latest days up to today are kept first, so keys dated after today (a damaged or imported save, a clock set
  // back) can never push today's record out; whatever room is left goes to the nearest later days.
  var tk = todayKey(), dk = Object.keys(ds).filter(function (k) { return SH_KEY.test(k) && ds[k] && typeof ds[k] === 'object'; }).sort();
  var dPast = dk.filter(function (k) { return k <= tk; }).slice(-SH_KEEP), dLater = dk.filter(function (k) { return k > tk; });
  dPast.concat(dLater.slice(0, SH_KEEP - dPast.length)).forEach(function (k) {
    // a: turned up (played something that day) without earning a task: it keeps the streak and pays nothing.
    d.days[k] = { j: shBit(ds[k].j), t: shBit(ds[k].t), s: shBit(ds[k].s), f: shBit(ds[k].f), a: shBit(ds[k].a) };
  });
  if (!d.seeded) {
    d.seeded = 1;
    var n = 0;
    try { Object.keys(sigData().daily).forEach(function (k) { if (SH_KEY.test(k)) { n++; shDay(d, k).j = 1; } }); } catch (e) { n = 0; }
    d.pts += SH_TASK * Math.min(n, 4000);
  }
  // rk: the rank last announced. A save from before it existed takes the rank it holds now, without a toast.
  d.rk = typeof r.rk === 'number' && r.rk >= 0 && r.rk < SH_RANKS.length ? Math.floor(r.rk) : shRank(shPts(d)).i;
  // seen: the points last shown to the player (-1 before the first look, so an old save is not paid in a toast).
  // mile: the longest streak mark already celebrated.
  // A save with no shift at all is a new player: nothing has been shown, so the first points are news.
  d.seen = typeof r.seen === 'number' && isFinite(r.seen) && r.seen >= 0 ? Math.floor(r.seen) : (r.pts === undefined && r.days === undefined ? 0 : -1);
  // sv: what a star was worth when the points were last shown, so a change of SH_STAR is said as what it is.
  // A save with no shift at all is new: nothing to say, and nothing written for it (Erase leaves nothing behind).
  d.sv = r.sv === SH_STAR || (r.pts === undefined && r.days === undefined) ? SH_STAR : 0;
  d.mile = SH_MILES.some(function (m) { return m[0] === r.mile; }) ? r.mile : 0;
  // mileAt: the day each mark was last paid, so a clock set forward and back cannot be paid for the same days twice.
  d.mileAt = {};
  var ma = r.mileAt && typeof r.mileAt === 'object' && !Array.isArray(r.mileAt) ? r.mileAt : {};
  SH_MILES.forEach(function (m) { var v = shHas(ma, String(m[0])) ? ma[String(m[0])] : null; if (typeof v === 'string' && SH_KEY.test(v)) d.mileAt[String(m[0])] = v; });
  // A save from before the days were noted holds a mark already paid: it is taken as paid today.
  if (r.mileAt === undefined && d.mile > 0) d.mileAt[String(d.mile)] = todayKey();
  d.runBest = Math.max(Math.min(shNum(r.runBest), 9999), Math.min(shNum(r.run), 9999));   // the longest clean run ever
  d.run = Math.min(shNum(r.run), 9999);        // jobs proven in a row with no wrong fix and no hint (shRun)
  save.x.shift = d;
  return d;
}
/* One ladder (2026-12-23). The rank counts everything a player does: the shift's points (saved) and SH_STAR points for
   every star held on a job from a set (worked out from the results, so nothing new is saved and a replay that earns
   no new star pays nothing). */
var SH_STAR = 5, shStarMemo = { at: null, n: 0 };
function shStars() {
  var n = 0, seen = {}, jobs = null;
  try { jobs = sigData().jobs; } catch (e) { return 0; }
  if (shStarMemo.at === jobs && shStarMemo.len === Object.keys(jobs).length && shStarMemo.tick === app.shTick) return shStarMemo.n;
  try {
    shellTradeSets().forEach(function (s) {
      (s.jobs || []).forEach(function (j) {
        if (!j || typeof j.id !== 'string' || badKey(j.id) || seen['$' + j.id]) return;
        seen['$' + j.id] = 1;
        var r = sigGet(jobs, j.id);
        if (shellJobDone(r)) n += Math.max(0, Math.min(3, shNum(r.stars)));
      });
    });
  } catch (e) { n = 0; }
  shStarMemo = { at: jobs, len: Object.keys(jobs).length, tick: app.shTick, n: n };
  return n;
}
function shPts(d) { return d.pts + SH_STAR * shStars(); }
// Streak marks: [days in a row, points]. Each is celebrated once per run of days (save.x.shift.mile).
var SH_MILES = [[3, 10], [7, 20], [14, 30], [30, 60], [50, 100], [100, 200], [200, 300], [365, 500]];
function shMileNext(n) { for (var i = 0; i < SH_MILES.length; i++) if (SH_MILES[i][0] > n) return SH_MILES[i][0]; return 0; }
// Pays the mark the streak has just reached. Returns '7 days in a row.' or ''.
function shMile() {
  var d = shData(), n = shStreak(d, sigData(), todayKey()).n, top = 0, pay = 0;
  SH_MILES.forEach(function (m) { if (n >= m[0]) { top = m[0]; pay = m[1]; } });
  if (top === d.mile) return '';
  if (top < d.mile) { d.mile = top; persist(); return ''; }      // the run ended: its marks can be earned again
  // A mark pays again only after as many days as it stands for have really passed since it last paid.
  var key = todayKey(), last = d.mileAt[String(top)], gap = top;
  try { if (last) { var a = keyParts(last), b = keyParts(key); gap = Math.round((new Date(b[0], b[1], b[2]) - new Date(a[0], a[1], a[2])) / 86400000); } } catch (e) { gap = 0; }
  d.mile = top;
  if (gap < top) { if (gap < 0) d.mileAt[String(top)] = key; persist(); return ''; }   // a day noted in the future is brought back to today
  d.mileAt[String(top)] = key; d.pts += pay; persist();
  return top + ' days in a row.';
}
/* The clean run: jobs proven one after another with no wrong fix and no hint. It is the game's own skill, counted.
   A set job or the day's real try counts; a practice run or any other kind of job neither adds nor ends it. From the
   second job on, a clean job that earned something new (a star, or the day's job) pays SH_RUN points for each job in
   the run, up to five, so replaying a job already mastered keeps the run but pays nothing.
   Returns the words for the toast, or ''. grew: this result raised the stars held. */
var SH_RUN = 2, shStarsLast = -1, shPrevSig = null;   // shPrevSig: the flat bench at the last draw
function shAsking(g) { try { return typeof frAsking === 'function' && frAsking(g); } catch (e) { return false; } }
function shRun(g, grew) {
  if (!g || !g.recorded || g.runSeen || !g.G || !g.src) return '';
  var daily = g.src.kind === 'daily' && !g.src.practice;
  // A job already done and played again neither adds to the run nor ends it, even when it earns a new star: the
  // first pass showed the answer (v89; before, a sloppy first pass and a clean second one grew the run).
  if (!daily && g.src.kind === 'job' && (g.shOld || g.shHad || g.src.again)) {
    g.runSeen = 1;
    // Started over with no result yet (v92): it cannot add to the run, but a wrong fix, a hint or handing it back
    // still ends it, or Start over before the mess would be a shield.
    if (g.src.again && !g.shOld && !g.shHad) {
      var G0 = g.G, d0 = shData(), was0 = d0.run;
      if (was0 > 0 && !(G0.solved && (G0.verdict === 'proven' || G0.verdict === 'cleared') && !(G0.wrong > 0) && !(G0.hints > 0))) { d0.run = 0; persist(); return was0 >= 3 ? 'Clean run ended at ' + was0 + '.' : ''; }
    }
    return '';
  }
  g.runSeen = 1;
  if (!(g.src.kind === 'job' || daily)) return '';
  var G = g.G, v = G.verdict, clean = !!G.solved && (v === 'proven' || v === 'cleared') && !(G.wrong > 0) && !(G.hints > 0), d = shData(), was = d.run, st = 3;
  if (!clean) { d.run = 0; persist(); return was >= 3 ? 'Clean run ended at ' + was + '.' : ''; }
  // Proven, but with more tests or a bigger bill than it needed: the run holds where it is.
  try { if (typeof g.par === 'number') st = g.T ? KL.stars(G, g.par) : sigStarsOf(g); } catch (e) { st = 3; }
  // Nor does a job the Coach marked up add to it: the run is your own work. (A wrong fix or a hint still ends it,
  // Coach or no Coach: the Coach is no shield.)
  if (st < 3 || g.coached) return '';
  d.run = was + 1;
  if (d.run > d.runBest) d.runBest = d.run;
  if (d.run >= 2 && (grew || daily)) d.pts += SH_RUN * Math.min(d.run, 5);
  persist();
  return d.run >= 2 ? 'Clean run of ' + d.run + '.' : '';
}
function shHas(map, k) { return Object.prototype.hasOwnProperty.call(map, k); }
function shDay(d, key) { if (!shHas(d.days, key)) d.days[key] = { j: 0, t: 0, s: 0, f: 0, a: 0 }; return d.days[key]; }
function shTriOpen() { try { return typeof triOpen === 'function' && triOpen(); } catch (e) { return false; } }
// Today's tasks and whether each is done. Triage is left out until Sprint has opened.
function shTasks(d, key) {
  var day = shHas(d.days, key) ? d.days[key] : { j: 0, t: 0, s: 0, f: 0 }, out = [];
  var job = false, tri = false, jobPay = true, triPay = true;
  // A task is done by turning up; it pays only for something got right (the day's job fixed, one right call in Sprint).
  try { var jr = sigGet(sigData().daily, key); job = !!jr; if (jr) jobPay = shellJobDone(jr); } catch (e) { job = false; }
  try { tri = typeof triData === 'function' && shHas(triData().days, key); if (tri) { var tr = triData().days[key]; triPay = !!tr && (tr.right > 0 || tr.score > 0); } } catch (e) { tri = false; }
  out.push({ k: 'j', name: 'Job', done: job || !!day.j, pay: jobPay });
  if (shTriOpen() || tri) out.push({ k: 't', name: 'Triage', done: tri || !!day.t, pay: triPay });
  out.push({ k: 's', name: 'Shop', done: !!day.s });
  return out;
}
// Pay for what has been done today and not yet paid. Returns the points just earned. The shop job is paid where it
// is seen (shWatch): its bit is the only record that it was done.
function shSync() {
  var d = shData(), key = todayKey(), tasks = shTasks(d, key), got = 0, all = true, up = false;
  tasks.forEach(function (t) {
    if (!t.done) { all = false; return; }
    var day = shDay(d, key);
    // Done but not earned (a Sprint still running, or with nothing right; a lost daily): the day counts as worked
    // and the task stays open to be paid if it is earned later.
    if (!day[t.k]) { if (t.pay !== false) { day[t.k] = 1; got += SH_TASK; } else if (!day.a) { day.a = 1; up = true; } }
  });
  // The full shift is paid when every task was paid: a day of only turning up does not earn it.
  if (all && tasks.length && tasks.every(function (t) { return t.pay !== false; }) && !shDay(d, key).f) { d.days[key].f = 1; got += SH_FULL; }
  // A daily started before midnight and finished after it is saved under the day it started: pay its Job task there.
  // Yesterday is always looked at; a bench left open for longer (a phone keeps the page) is paid under the day of the
  // job on it, however old, once its result is recorded.
  try {
    var kp = keyParts(key), late = [keyOf(new Date(kp[0], kp[1], kp[2] - 1))], sdd = sigData().daily;
    [app.sig, app.tree].forEach(function (g) {
      var k = g && g.recorded && g.src && g.src.kind === 'daily' && !g.src.practice ? g.src.key : '';
      if (typeof k === 'string' && SH_KEY.test(k) && k < key && late.indexOf(k) < 0) late.push(k);
    });
    late.forEach(function (yk) {
      var yr = sigGet(sdd, yk);
      if (yr && !(shHas(d.days, yk) && d.days[yk].j)) { shDay(d, yk).j = 1; if (shellJobDone(yr)) got += SH_TASK; }
    });
  } catch (e) { /* no daily data */ }
  if (got) d.pts += got;
  if (got || up) persist();
  return got;
}
// A job from a set, solved: today's shop task. Seen once per job, after its result is recorded.
function shWatch(g, grew) {
  if (!g || !g.recorded || g.shSeen) return;
  g.shSeen = 1;
  // Today's job solved as practice because its one real try was spent (left, or lost to a reload): the day's result
  // stays unrecorded, but the shift's Job task is done, so a slip does not end the streak.
  if (g.G && g.G.solved && g.src && g.src.kind === 'daily' && g.src.practice && g.src.key === todayKey() && typeof sigDayStarted === 'function' && sigDayStarted('daily', g.src.key)) {
    // Not when the real try has a result (a lost daily showed what was broken; shSync has the day as worked), and
    // not for a practice run played again: that one is worked, never paid.
    var lost = true;
    try { lost = !!sigGet(sigData().daily, g.src.key); } catch (e) { lost = true; }
    if (lost) return;
    var dd = shData(), dj = shDay(dd, g.src.key);
    if (g.src.again) { if (!dj.j && !dj.a) { dj.a = 1; persist(); } return; }
    if (!dj.j) { dj.j = 1; dd.pts += SH_TASK; persist(); }
    return;
  }
  if (!(g.G && g.G.solved && g.src && g.src.kind === 'job')) return;
  // A job already done, played again for nothing new. The third star may still come with the customer's answer.
  if ((g.shOld || g.src.again) && !grew) {
    if (shAsking(g)) { g.shSeen = 0; return; }
    var d0 = shData(), y0 = shDay(d0, todayKey());
    if (!y0.a) { y0.a = 1; persist(); }                  // the day was worked, so the streak holds; nothing is paid
    return;
  }
  var d = shData(), day = shDay(d, todayKey());
  if (day.s) return;
  day.s = 1; d.pts += SH_TASK;
  persist();
}
AFTER_RENDER.push(function () {
  var was = shData().seen;                     // reads rk and seen before anything is paid in this render
  app.shTick = (app.shTick || 0) + 1;          // a result may have been saved since the last look: count the stars again
  // The stars held when this hook last ran (-1: not yet). Its own count: the result's strip reads the stars during the
  // draw, so the shared memo is already new by now.
  var s0 = shStarsLast, grew = s0 >= 0 && shStars() > s0;
  [app.sig, app.tree].forEach(function (g) {
    if (!g || !g.G || g.recorded || g.shOld !== undefined) return;
    try { g.shOld = !!(g.src && g.src.kind === 'job' && shellJobDone(sigGet(sigData().jobs, g.src.id))); } catch (e) { g.shOld = false; }
    // shHad: any result at all, a failure or a job handed back included. For the clean run only: handing a job back
    // after a good look is a first pass too.
    try { g.shHad = !!(g.src && g.src.kind === 'job' && (sigGet(sigData().jobs, g.src.id) || (typeof rsLessonSeen === 'function' && rsLessonSeen(g.src)))); } catch (e) { g.shHad = false; }
  });
  // A comeback left waiting is recorded on the way out (Leave, or another job opened over it: sigSettle in
  // src/ext/signal.js) and its bench is gone before this draw. It is seen here once, as it is when it stays on the
  // bench under a deep system.
  var gone = shPrevSig && shPrevSig !== app.sig && shPrevSig.recorded ? shPrevSig : null;
  shPrevSig = app.sig || null;
  shWatch(gone, grew);
  shWatch(app.sig, grew); shWatch(app.tree, grew);
  shSync();
  var run = [shRun(gone, grew), shRun(app.sig, grew), shRun(app.tree, grew)].filter(function (x) { return !!x; }).join(' ');
  var mile = [run, was >= 0 ? shMile() : ''].filter(function (x) { return !!x; }).join(' '), r = shAnnounce(), d = shData(), tot = shPts(d), k = shRank(tot), msg = mile;
  if (was < 0) { var top = 0, n0 = shStreak(d, sigData(), todayKey()).n; SH_MILES.forEach(function (m) { if (n0 >= m[0]) top = m[0]; }); d.mile = top; }
  else if (tot > was) msg += (msg ? ' ' : '') + (d.sv !== SH_STAR && shStars() > 0 ? 'A star now counts ' + SH_STAR + ' points. ' : '') + '+' + (tot - was) + ' points.' + (r || (k.next ? ' ' + k.left + ' to ' + k.next + '.' : ''));
  else if (r) msg += (msg ? ' ' : '') + r.trim();
  if (msg) { if (mile) (sfx.streak || sfx.chime)(); toast(msg.trim()); }
  if (d.seen !== tot || d.sv !== SH_STAR) { d.seen = tot; d.sv = SH_STAR; persist(); }
  shStarsLast = shStars();
});
// A rank is announced once, by whichever payment reaches it: compared with the rank last announced (save.x.shift.rk),
// never with the points at the start of one payer, so points paid by several hooks in one render (the shop task,
// then the job of the week) still announce the rank they reach. Returns ' Rank: <name>.' or ''.
function shAnnounce() {
  var d = shData(), k = shRank(shPts(d));
  if (k.i <= d.rk) { d.rk = k.i; return ''; }
  d.rk = k.i; persist(); (sfx.rank || sfx.chime)();
  return ' Rank: ' + k.name + '.';
}
// Points paid from outside the shift's own tasks (the job of the week, a callback closed), announced in the payer's
// own toast (one toast replaces another).
function shPay(n) {
  var d = shData(); d.pts += n;
  var r = shAnnounce();
  d = shData(); d.seen = shPts(d);             // the payer's own toast says the points (shData gives a fresh copy)
  return r;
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
  return !!(x && (x.j || x.t || x.s || x.a)) || !!sigGet(sd.daily, key);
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
  var act = t.k === 'j' ? 'data-act="sig-daily"' : t.k === 't' ? 'data-act="go" data-to="sprint"' : 'data-act="pl-shop-go"';
  return '<button class="shift-task" ' + act + '>' + t.name + '</button>';
}
// The card on Today, in the streak card's place.
function shCard() {
  shSync();
  var d = shData(), sd = sigData(), key = todayKey(), tasks = shTasks(d, key), st = shStreak(d, sd, key), rk = shRank(shPts(d)), nm = shMileNext(st.n);
  var done = tasks.filter(function (t) { return t.done; }).length;
  return '<section class="tcard tcard-small tcard-streak tcard-shift"><p class="eyebrow">Shift · ' + done + ' of ' + tasks.length + '</p>' +
    '<p class="shift-tasks">' + tasks.map(shTaskHTML).join('') + '</p>' +
    '<div class="shift-mid"><p class="shift-rank"><b>' + rk.name + '</b> <span class="muted">' + plural(st.n, 'day', 'days') + ' in a row</span></p>' + (done ? '<button class="shift-share" data-act="sh-share" aria-label="Share today" title="Share today"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7"/></svg></button>' : '') + '</div>' +
    '<p class="muted shift-note">' + (d.run >= 2 ? 'Clean run of ' + d.run + '. ' : '') + (rk.next ? rk.left + ' to ' + rk.next + '. ' : '') + (st.n ? (nm ? (nm - st.n) + ' more ' + (nm - st.n === 1 ? 'day' : 'days') + ' to ' + nm + ' in a row. ' : '') + (st.ready ? 'One missed day a week is forgiven.' : 'This week’s missed day is used.') : 'Do one task to start a streak.') + '</p>' +
    '<div class="shift-foot">' + shWeek(d, sd, key, st) + '<button class="link" data-act="pl-cal">Month</button></div></section>';
}

/* ---------- the day to share, and tomorrow ----------
   Share today: one text for the whole day (the shift, the streak, the rank, the job's result line and squares, the
   Triage score, the week) and where to play. It says how the day went, never an answer. */
function shSite() { try { var p = String(PT_REPO).split('/'); return p.length === 2 ? 'https://' + p[0] + '.github.io/' + p[1] + '/' : ''; } catch (e) { return ''; } }
function shShareText() {
  var d = shData(), sd = sigData(), key = todayKey(), tasks = shTasks(d, key), st = shStreak(d, sd, key), rk = shRank(shPts(d)), L = [];
  var done = tasks.filter(function (t) { return t.done; }).length, p = keyParts(key), wk = '';
  L.push('Kaput · ' + key);
  L.push('Shift ' + done + ' of ' + tasks.length + ' · ' + plural(st.n, 'day', 'days') + ' in a row · ' + rk.name + (typeof funTitle === 'function' && funTitle() ? ', ' + funTitle() : ''));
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

/* ---------- the month ----------
   A calendar of worked days, a month at a time, back as far as days are kept. Opens from the shift card (pl-cal,
   src/ext/play.js). off: months before this one (0 = this month). */
var SH_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function shCalMax() { return 12; }
// The longest run of worked days ever, counted the way the streak is (shStreak): one missed day is forgiven when the
// day before it was worked, and the forgiven day nearer the end of the run is at least seven days on. So a streak
// that used a forgiven day keeps its length here after it ends. One pass over the days, oldest first: run is the
// unbroken days up to this one, carry the worked days joined on before them across a forgiven day.
function shBest(d, sd) {
  var keys = {}, best = 0, run = 0, carry = 0;
  Object.keys(d.days).forEach(function (k) { if (shActive(d, sd, k)) keys[k] = 1; });
  try { Object.keys(sd.daily).forEach(function (k) { if (SH_KEY.test(k)) keys[k] = 1; }); } catch (e) { /* no dailies */ }
  Object.keys(keys).sort().forEach(function (k) {
    var p = keyParts(k);
    if (keyOf(new Date(p[0], p[1], p[2])) !== k) { if (best < 1) best = 1; return; }   // not a real date: a day alone
    if (shHas(keys, keyOf(new Date(p[0], p[1], p[2] - 1)))) run++;
    else {
      // The first day of a run. The run before it joins on when exactly one day was missed between them; what that
      // run carried comes too when it was six days or more (its two missed days are then seven apart).
      carry = run && shHas(keys, keyOf(new Date(p[0], p[1], p[2] - 2))) ? run + (run >= 6 ? carry : 0) : 0;
      run = 1;
    }
    if (run + carry > best) best = run + carry;
  });
  return best;
}
function shMonthHTML(off) {
  off = Math.max(0, Math.min(shCalMax(), shNum(off)));
  var d = shData(), sd = sigData(), key = todayKey(), p = keyParts(key), st = shStreak(d, sd, key), first = new Date(p[0], p[1] - off, 1);
  var y = first.getFullYear(), m = first.getMonth(), len = new Date(y, m + 1, 0).getDate(), h = '', n = 0;
  'SMTWTFS'.split('').forEach(function (c) { h += '<b aria-hidden="true">' + c + '</b>'; });
  for (var b = 0; b < first.getDay(); b++) h += '<i class="off"></i>';
  for (var day = 1; day <= len; day++) {
    var k = keyOf(new Date(y, m, day)), on = shActive(d, sd, k), ice = !on && shHas(st.ice, k);
    if (on) n++;
    h += '<i class="' + (on ? 'on' : ice ? 'ice' : '') + (k === key ? ' now' : '') + '">' + day + '</i>';
  }
  var best = Math.max(shBest(d, sd), st.n);
  return '<div class="cal-nav"><button class="btn small" data-act="pl-cal-go" data-off="' + (off + 1) + '"' + (off >= shCalMax() ? ' disabled' : '') + '>Previous</button><b>' + SH_MONTHS[m] + ' ' + y + '</b>' +
    '<button class="btn small" data-act="pl-cal-go" data-off="' + (off - 1) + '"' + (off <= 0 ? ' disabled' : '') + '>Next</button></div>' +
    '<div class="cal" role="img" aria-label="' + plural(n, 'day', 'days') + ' worked in ' + SH_MONTHS[m] + '">' + h + '</div>' +
    '<p class="muted cal-line">' + plural(n, 'day', 'days') + ' worked ' + (off ? 'in ' + SH_MONTHS[m] : 'this month') + ' · ' + plural(st.n, 'day', 'days') + ' in a row now · longest run ' + best + '</p>';
}