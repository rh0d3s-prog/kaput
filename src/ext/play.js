/* play: the three front pages with a drawing of their own (the owner, 2026-12-10: four tabs, one Play).
     Play  #home   one big next step (plNext), your shop and its jobs, Today's four quick things, All shops, More ways
     Learn #learn  the next lesson, the lessons as a path of numbered dots, then the reference shelf (HOME_ROWS)
     You   #you    who you are in the game: the shop's size, rank, three figures; then the cards; Settings behind the gear
   Play took in what used to be two tabs, Today and Work. What is left of Work, the random jobs and the challenges, is
   #work, "More ways to play", one tap from Play (src/ext/shell.js keeps the route, so old links hold).
   Nothing here is saved, and no job, star or score is touched. Styles in src/ext/z-new.css. */
var PL_ICON = {
  day: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4', sprint: 'M13 3L5 13.500h6L10 21l8-10.500h-6z', walk: 'M6 21V4h10v17M3 21h18M13 12v1M16 7l3 1v13',
  dice: 'M5 5h14v14H5zM9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1', car: 'M3 15l2-5h14l2 5v3h-2.200M7.200 18H3v-3M6.500 10l1.800-4h7.400l1.800 4M7 18a2 2 0 1 0 0 .01M17 18a2 2 0 1 0 0 .01',
  shop: 'M4 10l1.500-5h13L20 10M4 10v10h16V10M4 10h16M9 20v-6h6v6', more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
  full: 'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 7v5l3.500 2', proj: 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6',
  gear: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100'
};
function plSvg(d, cls) { return '<svg class="' + (cls || 'pl-ic') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; }
// A tile: a picture, a name, one short line. attrs is the button's data- attributes; tint picks its color (z-new.css).
function plTile(attrs, icon, title, sub, tint) {
  return '<button class="pl-tile' + (tint ? ' pl-' + tint : '') + '" ' + attrs + '><span class="pl-pic">' + plSvg(icon) + '</span><span class="pl-t">' + title + '</span><span class="pl-s">' + sub + '</span></button>';
}

/* ---------- the one big step ---------- */
// What to do next, best first: the lesson or job left half done, the customer who is back, the next lesson for a new
// player, then the next job (shellNext). { kind, eyebrow, title, line, rig, key, act, label, alt }
function plNext() {
  var sg = app.sig, cont = shellContinue(), ai = acadNext(), bk = null;
  if (cont && sg && !app.tree && sg.src && sg.src.set === ACAD_SET && !(sg.G.solved || sg.G.failed)) return plLesson(acadIndex(sg.src.id), true);
  if (cont) return { kind: 'cont', eyebrow: 'In progress · ' + cont.line, title: cont.title, line: cont.story, rig: cont.rig, key: 'cont-' + cont.title, act: 'data-act="go" data-to="' + cont.to + '"', label: 'Back to the job' };
  try { bk = bkNext(); } catch (e) { bk = null; }
  if (bk) return bk;
  if (ai >= 0 && typeof stNewcomer === 'function' && stNewcomer()) return plLesson(ai, false);
  return shellNext();
}
function plLesson(i, live) {
  var js = acadJobs(), j = js[i], first = i === 0 && !live;
  return { kind: 'lesson', eyebrow: live ? 'In progress · lesson ' + (i + 1) + ' of ' + js.length : first ? 'Start here · about two minutes' : 'Next lesson · ' + (i + 1) + ' of ' + js.length,
    title: first ? 'Fix your first machine' : j.idea || j.rig.title, line: first ? 'A guide shows you every tap.' : 'One idea, with a guide.', rig: j.rig, key: 'acad-' + i,
    act: live ? 'data-act="go" data-to="sigplay"' : 'data-act="acad-lesson" data-i="' + i + '"', label: live ? 'Continue lesson ' + (i + 1) : 'Start lesson ' + (i + 1) };
}
function plHero(n) {
  return '<section class="pl-hero pl-hero-' + n.kind + '">' + (n.rig ? shellHeroArt(n.rig, n.key) : '') + '<div class="pl-hero-words"><p class="eyebrow">' + n.eyebrow + '</p><h2>' + esc(n.title) + '</h2>' +
    (n.line ? '<p class="pl-line">' + esc(n.line) + '</p>' : '') + '</div><div class="actions"><button class="btn tool" ' + n.act + '>' + esc(n.label) + '</button>' + (n.alt || '') + '</div></section>';
}

/* ---------- a newcomer's Play (v99) ----------
   Until a player has finished three jobs of any kind (and while the starter bench is on, src/ext/starter.js), Play keeps to one goal: the
   big card, the shop's jobs and a walk-in, and today's job. The things on a clock (Sprint, full jobs), the other
   dailies, projects and the streak chip wait; a line says when they come. Nothing is locked: every one of them is
   still on the shop's page and under More ways to play. */
// Counted here: any finished job with a star, lessons too, so a player who follows the big card through the lessons
// gets the whole page after three.
// A walk-in keeps no result, so the ones fixed are added from the log (stWalks, src/ext/starter.js).
function plNewDone() { try { return (typeof kpCount === 'function' ? kpCount() : 0) + (typeof stWalks === 'function' ? stWalks() : 0); } catch (e) { return 0; } }
function plNew() { try { return typeof stNewcomer === 'function' && stNewcomer() && plNewDone() < 3; } catch (e) { return false; } }
function plNewLeft() { return Math.max(1, 3 - plNewDone()); }

/* ---------- your shop ---------- */
function plCount(jobs, d) { var n = 0; (jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) n++; }); return n; }
function plShop() {
  var id = shellShop(), p = id ? shellShopOf(id) : null, d = sigData(), all = 0, done = 0, tiles = '', fresh = plNew();
  if (!p) return '<section class="pl-shop pl-noshop"><span class="pl-pic">' + plSvg(PL_ICON.shop) + '</span><div><h2>Pick your shop</h2><p>Cars, kitchens, plumbing and more. Your jobs come from it.</p></div>' +
    '<button class="btn" data-act="shop-pick">Pick a shop</button></section>';
  var sets = shellShopSets(id);
  sets.forEach(function (s) { all += (s.jobs || []).length; done += plCount(s.jobs, d); });
  // One set: straight to its jobs. More: the shop's page lists them.
  tiles += plTile('data-act="go" data-to="' + esc(sets.length === 1 ? 'jobs-' + sets[0].id : 'shop-' + id) + '"', SHELL_ICONS[id], 'Jobs', done + '/' + all + ' done', 'shopt');
  if (fresh) tiles += plTile('data-act="shp-walk" data-shop="' + esc(id) + '"', PL_ICON.walk, 'Walk-in', 'Any time', 'shopt');
  if (!fresh && SCREENS['full-' + id]) tiles += plTile('data-act="go" data-to="full-' + esc(id) + '"', PL_ICON.full, 'Full jobs', 'On the clock', 'shopt');
  if (!fresh && SCREENS['proj-' + id]) {
    var o = null;
    try { o = pjCur(id); } catch (e) { o = null; }
    tiles += plTile('data-act="go" data-to="proj-' + esc(id) + '"', PL_ICON.proj, 'Projects', o && !o.c.done ? 'In progress' : 'Start one', 'shopt');
  }
  return '<section class="pl-shop th-' + esc(id) + '"><div class="pl-shop-head"><button class="pl-shop-name" data-act="go" data-to="shop-' + esc(id) + '"><span class="sr-only">Your shop: </span>' + shellIcon(id) + '<b>' + esc(p.name) + '</b>' + plSvg('M9 5l7 7-7 7', 'pl-go') + '</button>' +
    '<button class="link" data-act="shop-pick">Change</button></div><p class="pl-bar" role="img" aria-label="' + done + ' of ' + all + ' jobs done"><i style="width:' + Math.round(100 * done / Math.max(1, all)) + '%"></i></p>' +
    '<div class="pl-tiles">' + tiles + '</div></section>';
}

/* ---------- Today ---------- */
// The one ladder and the money in hand, in a line: the rank with its bar (to You) and what there is to spend (to Your
// shop). Shown once there is anything to show, so a first visit stays bare.
function plRank() {
  var d = shData(), tot = shPts(d), rk = shRank(tot), base = SH_RANKS[rk.i][0], span = rk.next ? SH_RANKS[rk.i + 1][0] - base : 1, bal = 0;
  try { bal = msBalance().left; } catch (e) { bal = 0; }
  if (!tot && !bal) return '';
  return '<div class="pl-rank-row"><button class="pl-rank" data-act="go" data-to="you" aria-label="Rank: ' + esc(rk.name) + (rk.next ? ', ' + plural(rk.left, 'point', 'points') + ' to ' + esc(rk.next) : '') + '"><b>' + esc(rk.name) + '</b>' +
    '<span class="pl-bar" aria-hidden="true"><i style="width:' + (rk.next ? Math.round(100 * (tot - base) / span) : 100) + '%"></i></span><span class="pl-rank-n">' + (rk.next ? plural(rk.left, 'point', 'points') + ' to ' + esc(rk.next) : 'Top rank') + '</span></button>' +
    '<button class="pl-coin" data-act="go" data-to="myshop" aria-label="' + sigMoney(bal) + ' to spend on your shop">' + sigMoney(bal) + '</button></div>';
}
// Today leads with one thing, the job of the day (the same job for everyone, one real try), and the streak beside it.
// The other quick things sit under it as extras.
function plToday() {
  var key = todayKey(), sd = sigData(), day = sigDailyFor(key), rec = sigGet(sd.daily, key), shop = shellShop(), h = '', tri = null, d = shData(), tasks = shTasks(d, key), st = shStreak(d, sd, key);
  var live = (typeof sigDayLive === 'function' && sigDayLive('daily', key)) || (typeof rsCan === 'function' && rsCan(key)), done = tasks.filter(function (t) { return t.done; }).length;
  // Hours to the next local midnight, counted from the clock and not as 24 minus the hour, so it holds on the days the clocks change.
  var now = new Date(), left = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime()) / 36e5)), risk = st.n > 0 && !shActive(d, sd, key);
  try { tri = triToday(triData()); } catch (e) { tri = null; }
  var sub = rec ? shellStars(rec.stars) + ' · next in ' + left + ' h' : live ? 'In progress' : typeof sigDayStarted === 'function' && sigDayStarted('daily', key) ? 'Practice run' : LEVELS[day.level] + ' · the same for everyone';
  var main = '<div class="pl-main-row"><button class="pl-main pl-sky" ' + (rec ? 'data-act="pl-day"' : 'data-act="sig-daily"') + '><span class="pl-pic">' + plSvg(PL_ICON.day) + '</span><span class="pl-main-w"><b>Today’s job</b><span>' + sub + '</span></span></button>' +
    (plNew() && !st.n && !done ? '' : '<button class="pl-streak' + (risk ? ' risk' : '') + '" data-act="pl-day" aria-label="' + done + ' of ' + tasks.length + ' done today, ' + plural(st.n, 'day', 'days') + ' in a row"><b>' + (st.n ? plural(st.n, 'day', 'days') : 'Day 1') + '</b><span>' + (risk ? 'Play to keep it' : st.n ? 'in a row' : done ? 'done' : 'starts today') + '</span></button>') + '</div>';
  if (plNew()) {
    var left = plNewLeft();
    return '<section class="pl-today pl-today-new" aria-labelledby="pl-today-h"><h2 id="pl-today-h" class="sr-only">Today</h2>' + plRank() + main +
      '<p class="pl-later">Finish ' + plural(left, 'more job', 'more jobs') + ' and more ways to play join this page.</p></section>';
  }
  h += plTile('data-act="tri-open"', PL_ICON.sprint, 'Sprint', tri ? tri.score + ' points' : (TRI_MS / 1000) + ' seconds', 'sun');
  if (shop) {
    h += plTile('data-act="shp-walk" data-shop="' + esc(shop) + '"', PL_ICON.walk, 'Walk-in', 'Any time', 'mint');
    if (shop === 'auto') { var g = null; try { g = gdData().days[key]; } catch (e) { g = null; } h += plTile('data-act="go" data-to="garage-daily"', PL_ICON.car, 'Garage daily', g ? shellStars(g.stars) :shpDayState('gdaily') || 'A car a day', 'rose'); }
    else { var r = shpToday(shop); h += plTile('data-act="shp-day" data-shop="' + esc(shop) + '"', SHELL_ICONS[shop], 'Shop daily', r ? shellStars(r.stars) : shpDayState('shpday-' + shop) || shpSizeOf(shpDayStep(key)), 'rose'); }
  } else h += plTile('data-act="sig-random" data-level="0"', PL_ICON.dice, 'Random', 'Any time', 'mint');
  return '<section class="pl-today" aria-labelledby="pl-today-h"><h2 id="pl-today-h" class="sr-only">Today</h2>' + plRank() + main +
    '<div class="pl-tiles pl-quick">' + h + '</div></section>';
}// The day in one sheet: today's result and its share, then the shift with its streak, rank and week (shCard).
function plDaySheet() {
  if (!app.plDay) return '';
  if (app.plDay === 'inst') return fitSheet('pl-day-close', 'On your home screen', instHTML(), 'pl-day-sheet pl-inst-sheet');
  if (app.plDay === 'cal') return fitSheet('pl-day-close', 'Your days', shMonthHTML(app.plCal || 0), 'pl-day-sheet pl-cal-sheet');
  var key = todayKey(), rec = sigGet(sigData().daily, key), h = '';
  if (rec) h += '<div class="pl-res"><p><b>' + SIG_VERDICT[rec.verdict] + '</b> ' + sigRecLine(rec) + '. ' + shellStars(rec.stars) + '</p><div class="actions"><button class="btn tool small" data-act="sig-share-daily">Share result</button>' +
    '<button class="btn small" data-act="sig-daily">Practice run</button></div>' + shTomorrowHTML() + '</div>';
  return fitSheet('pl-day-close', 'Today', h + shCard() + (typeof instRow === 'function' ? instRow() : ''), 'pl-day-sheet');
}
ACT['pl-day'] = function () { app.plDay = true; render(); };
ACT['pl-cal'] = function () { app.plDay = 'cal'; app.plCal = 0; render(); };
ACT['pl-cal-go'] = function (el) { var n = Number(el.getAttribute('data-off')); app.plDay = 'cal'; app.plCal = isFinite(n) ? Math.max(0, Math.min(shCalMax(), Math.floor(n))) : 0; render(); };
ACT['pl-day-close'] = function () { if (app.plDay) { app.plDay = false; render(); } };

// The shift's shop task: the shop's page, or the picker while there is no shop.
ACT['pl-shop-go'] = function () { var id = shellShop(); if (id) go('shop-' + id); else { app.plDay = false; app.shopPick = true; render(); } };

function viewPlay() {
  var n = plNext();
  return topBar() + '<div class="shell-sec pl' + (n.kind === 'lesson' ? ' pl-new' : '') + '" data-sec="today"><h1 class="sr-only">Play</h1>' + plHero(n) + plShop() + plToday() +
    '<div class="pl-foot"><button class="btn" data-act="go" data-to="trades">' + plSvg(PL_ICON.shop) + 'All ' + shellShops().length + ' shops</button><button class="btn" data-act="go" data-to="work">' + plSvg(PL_ICON.more) + 'More ways to play</button></div></div>' +
    shellShopSheet() + (typeof shpWalkSheet === 'function' ? shpWalkSheet() : '') + plDaySheet();
}
SCREENS.home = viewPlay;

/* ---------- Learn ---------- */
function plCards(sec, skip) {
  return shellGroups(sec).filter(function (g) { return skip.indexOf(g.name) < 0; }).map(function (g) {
    return '<section class="shell-group"><h2>' + esc(g.name === 'Reference' ? 'Look it up' : g.name) + '</h2><div class="cards" data-group="' + esc(g.name) + '">' + g.rows.map(shellCard).join('') + '</div></section>';
  }).join('');
}
SCREENS.learn = function () {
  acadMigrate();
  var js = acadJobs(), pr = acadProgress(), d = sigData(), nx = acadNext(), sg = app.sig;
  var live = !!(sg && sg.src && sg.src.set === ACAD_SET && !(sg.G.solved || sg.G.failed));
  var hero = live ? plLesson(acadIndex(sg.src.id), true) : nx >= 0 ? plLesson(nx, false)
    : { kind: 'lesson', eyebrow: 'All ' + js.length + ' lessons done', title: 'Put it to work', line: 'Real jobs wait in your shop.', act: 'data-act="go" data-to="home"', label: 'Go to Play' };
  return topBar() + '<div class="shell-sec lr" data-sec="learn"><h1 class="sr-only">Learn</h1>' + plHero(hero) +
    '<section class="lr-path" data-group="Path" aria-labelledby="lr-h"><div class="pl-head"><h2 id="lr-h">Lessons</h2><button class="link" data-act="go" data-to="academy">' + pr.done + ' of ' + pr.of + ' done · see the list</button></div><div class="lr-dots">' +
    js.map(function (j, i) {
      var r = acadRec(j, d), ok = !!(r && r.stars > 0);
      return '<button class="lr-dot' + (ok ? ' on' : '') + '" data-act="acad-lesson" data-i="' + i + '"' + (i === nx ? ' aria-current="step"' : '') + ' title="' + esc(j.idea || j.rig.title) + '" aria-label="Lesson ' + (i + 1) + ': ' + esc(j.idea || j.rig.title) + (ok ? ', ' + plural(r.stars, 'star', 'stars') : '') + '"><b class="lr-n">' + (i + 1) + '</b><span class="stars" aria-hidden="true">' + (ok ? starStr(r.stars) : '') + '</span></button>';
    }).join('') + '</div></section>' + plCards('learn', []) + '</div>';
};

/* ---------- You ---------- */
SCREENS.you = function () {
  var t = msTakings(), lv = msLevel(t.sum), d = shData(), rk = shRank(shPts(d)), st = shStreak(d, sigData(), todayKey()), f = recSummary(), span = lv.next ? MS_LEVELS[lv.i + 1][0] - MS_LEVELS[lv.i][0] : 1;
  var at = lv.next ? Math.round(100 * (t.sum - MS_LEVELS[lv.i][0]) / span) : 100, set = '';
  shellGroups('you').forEach(function (g) { if (g.name === 'Settings') set = g.rows.map(shellCard).join(''); });
  return topBar() + '<div class="shell-sec yo" data-sec="you"><h1 class="sr-only">You</h1><section class="yo-card" data-group="Record"><button class="yo-who" data-act="go" data-to="myshop"><span class="pl-pic">' + plSvg(ROW_ICON.myshop) + '</span>' +
    '<span class="yo-words"><b class="yo-name">' + esc(rk.name) + (typeof funTitle === 'function' && funTitle() ? ' <i class="yo-title">' + esc(funTitle()) + '</i>' : '') + '</b><span class="yo-shop">' + esc(lv.name) + ' · ' + sigMoney(t.sum) + '</span><span class="pl-bar" aria-hidden="true"><i style="width:' + at + '%"></i></span>' +
    '<span class="yo-left">' + (rk.next ? plural(rk.left, 'point', 'points') + ' to ' + esc(rk.next) + ' · ' : '') + (lv.next ? sigMoney(lv.left) + ' to ' + esc(lv.next.charAt(0).toLowerCase() + lv.next.slice(1)) : 'The top of the trade') + '</span></span></button>' +
    '<button class="yo-gear" data-act="go" data-to="settings" aria-label="Settings" title="Settings">' + plSvg(PL_ICON.gear) + '<span>Settings</span></button></section>' +
    '<dl class="yo-figs"><div><dd>' + f.solved + '</dd><dt>' + (f.solved === 1 ? 'job' : 'jobs') + ' fixed</dt></div><div><dd>' + f.proven + '</dd><dt>with proof</dt></div><div><dd>' + st.n + '</dd><dt>' + (st.n === 1 ? 'day' : 'days') + ' in a row</dt></div></dl>' +
    plCards('you', ['Settings']) + '<div class="yo-links" data-group="Settings">' + set + '</div></div>';
};
