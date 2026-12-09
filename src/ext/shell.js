/* shell: the app's frame. A start screen on the first visit (#start), five sections with a tab bar, and Today.
     Today  #home    today's service job, the Garage daily, the whole car, the shift (src/ext/shift.js), what is in progress, one next step
     Learn  #learn   Academy (src/ext/tutor.js); then Field notes, How to troubleshoot, How it works
     Work   #work    your shop's jobs, random jobs, challenges (Rated, Sprint)
     Community #make Play: Made by players, Your shared jobs; Build: Build a scenario, Remix a job (the id stays make)
     You    #you     record, achievements, settings, About (the start screen again)
   The cards of Learn, Work, Make and You come from HOME_ROWS (placed by src/ext/home.js). Every screen belongs to a
   section so its tab stays lit (SHELL_OWNER); a screen with no owner (sigplay, treeplay, manual, anything new) keeps
   the tab it was opened from. During a live job the tab bar steps aside on phones to keep the board large.
   Saved: save.x.shell = { seen: 1 } once the start screen has been shown. */
var SHELL_LABEL = { today: 'Today', learn: 'Learn', work: 'Work', make: 'Community', you: 'You', trades: 'All shops' };
var SHELL_TABS = [
  { sec: 'today', to: 'home', icon: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>' },
  { sec: 'learn', to: 'learn', icon: '<path d="M3 6c3-1.3 6-1.3 9 0v13c-3-1.3-6-1.3-9 0zM21 6c-3-1.3-6-1.3-9 0v13c3-1.3 6-1.3 9 0z"/>' },
  { sec: 'work', to: 'work', icon: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>' },
  { sec: 'make', to: 'make', icon: '<circle cx="9" cy="8.5" r="3"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5M16 6a3 3 0 0 1 0 5.5M17.5 14.5c1.9.6 3.1 2.1 3.5 4.5"/>' },
  { sec: 'you', to: 'you', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>' }
];
var SHELL_OWNER = {
  home: 'today', learn: 'learn', academy: 'learn', guide: 'learn', rules: 'learn', 'service-guide': 'learn',
  'jobs-academy': 'learn', 'jobs-basics': 'learn',
  work: 'work', trades: 'work', service: 'work',
  make: 'make', write: 'make', remix: 'make',
  you: 'you', record: 'you', achievements: 'you', settings: 'you'
};
var SHELL_BACK_SEC = { home: 'today', learn: 'learn', work: 'work', trades: 'work', make: 'make', you: 'you' };
var shellHash0 = '';
try { shellHash0 = String(location.hash || '').replace('#', ''); } catch (e) { shellHash0 = ''; }
var shellBooted = false;

function shellData() { var d = save.x.shell; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
function shellHasProgress() {
  if (save.log.length > 0) return true;
  var d = sigData();
  return Object.keys(d.jobs).length > 0 || Object.keys(d.daily).length > 0;
}
// Called by render() before a screen is drawn: may swap the very first screen for #start, and keeps the lit tab.
function shellBeforeRender(screen) {
  // A job lives only in memory: a reload (or an old link) on a play screen with nothing on the bench opens Today,
  // not the old every-set list the play views fall back to. Done first, so a first visit by such a link still gets
  // the start screen below, as a first visit with no address does.
  var dropped = false;
  if ((screen === 'sigplay' && !app.sig) || (screen === 'treeplay' && !app.tree)) {
    screen = 'home'; dropped = true;
    try { if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* the hash is optional */ }
  }
  if (!shellBooted) {
    shellBooted = true;
    if (screen === 'home' && (!shellHash0 || dropped) && !shellData().seen && !shellHasProgress()) screen = 'start';
  }
  if (SHELL_OWNER.hasOwnProperty(screen)) app.shellSec = SHELL_OWNER[screen];
  else if (/^(jobs|shop)-/.test(screen)) app.shellSec = 'work';
  else {
    // Any other screen lights the section its back arrow leads to (Field manual: Learn; Playtest report: You), so a
    // screen opened by its address or from another section does not keep the wrong tab lit. Made by players is
    // reached from Work and from Make: it keeps Make lit when the player came from there.
    var b = null;
    try { b = backOf(screen); } catch (e) { b = null; }
    var sec = b && SHELL_BACK_SEC.hasOwnProperty(b[0]) ? SHELL_BACK_SEC[b[0]] : '';
    if (sec && !(screen === 'players' && app.shellSec === 'make')) app.shellSec = sec;
    else if (!app.shellSec) app.shellSec = 'today';
  }
  return screen;
}
function shellLive() {
  if (app.screen === 'sigplay') return !!(app.sig && !(app.sig.G.solved || app.sig.G.failed));
  if (app.screen === 'treeplay') return !!(app.tree && !(app.tree.G.solved || app.tree.G.failed));
  return false;
}
function shellTabs() {
  var cur = app.shellSec || 'today';
  return '<nav class="tabs' + (shellLive() ? ' live' : '') + '" aria-label="Sections">' + SHELL_TABS.map(function (t) {
    return '<button class="tab" data-act="go" data-to="' + t.to + '"' + (t.sec === cur ? ' aria-current="page"' : '') + '>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + t.icon + '</svg><span>' + SHELL_LABEL[t.sec] + '</span></button>';
  }).join('') + '</nav>';
}
// Screens drawn without topBar() (the play screens, and any that build their own header) still get the tab bar.
AFTER_RENDER.push(function () {
  if (app.screen === 'start') return;
  var h = $app.innerHTML;
  if (h.indexOf('<nav class="tabs') < 0) $app.innerHTML = shellTabs() + h;
  if (!shellLive()) $app.className += ' has-tabs';
});

/* ---------- start ---------- */
// The start screen's opening shot: a battery feeds a lamp through a switch and a fuse, current runs down the wire, the
// lamp flickers and dies with a spark. Then it starts again. Pure CSS motion (z-wow.css); with less motion the lamp
// simply sits dark.
var START_RIG = '<svg class="start-rig" viewBox="0 0 320 84" aria-hidden="true" focusable="false">' +
  '<path class="sr-wire" d="M50 42H112M136 42H176M208 42H254"/><path class="sr-wire sr-ret" d="M24 54V72H268V56"/>' +
  '<path class="sr-live" d="M50 42H112M136 42H176M208 42H254"/>' +
  '<rect class="sr-part" x="18" y="30" width="32" height="24" rx="3"/><path class="sr-mark" d="M26 42h8M30 38v8M40 42h4"/>' +
  '<path class="sr-part" d="M112 42l22-10"/><circle class="sr-dot" cx="112" cy="42" r="3"/><circle class="sr-dot" cx="136" cy="42" r="3"/>' +
  '<rect class="sr-part" x="176" y="34" width="32" height="16" rx="3"/><path class="sr-mark" d="M182 42h20"/>' +
  '<circle class="sr-glow" cx="268" cy="42" r="22"/><circle class="sr-bulb" cx="268" cy="42" r="14"/><path class="sr-fil" d="M261 35l14 14M275 35l-14 14"/>' +
  '<path class="sr-spark" d="M284 24l8-8M288 34l11-2M280 18l2-10"/></svg>';
// The whole game in three steps, with the bench's own icons: what a first-time player needs before the first tap.
var START_STEPS = '<ol class="start-steps" aria-label="How it works">' +
  '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><b>Look</b><span>free</span></li>' +
  '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/></svg><b>Test</b><span>one at a time</span></li>' +
  '<li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/></svg><b>Fix</b><span>when you are sure</span></li></ol>';
function viewStart() {
  if (!shellData().seen) { save.x.shell = { seen: 1 }; persist(); }
  return '<div class="start">' + START_RIG + '<div class="start-mark logo" role="img" aria-label="Kaput">KAPUT</div>' +
    '<p class="start-promise">Something is broken. Find it and fix it.</p>' + START_STEPS +
    '<div class="start-choices">' +
    '<button class="start-choice" data-act="start-learn"><b><span class="start-go" aria-hidden="true">▶</span> Start here</b><span>Fix your first machine. Two minutes; a guide shows you every tap.</span></button>' +
    '<p class="start-or">Or jump in</p>' +
    '<button class="start-choice" data-act="start-job"><b>Today’s job</b><span>The same for everyone.</span></button>' +
    '<button class="start-choice" data-act="start-trade"><b>Pick a shop</b><span>Cars, kitchens and ' + (SHELL_SHOPS.length - 2) + ' more.</span></button>' +
    '</div>' + (SCREENS.alpha ? '<div class="start-foot"><button class="link start-skip" data-act="go" data-to="home">I have played before</button>' +
    '<button class="link start-skip" data-act="go" data-to="alpha">Alpha notes</button></div>' : '<button class="link start-skip" data-act="go" data-to="home">I have played before</button>') + '</div>';
}
ACT['start-learn'] = function () { acadStart(0); };
ACT['start-job'] = function () { ACT['sig-daily'](); };
ACT['start-trade'] = function () { app.shellSub = app.shellSub || {}; app.shellSub.work = 'Jobs'; go('work'); app.shopPick = true; render(); };   // opened after the move: go() drops panels left from another screen

/* ---------- Today ---------- */
function shellJobDone(rec) { return !!rec && rec.stars > 0; }
// One suggested next step, from progress: the Academy's next lesson (src/ext/tutor.js), then your shop's next job,
// then the field calls. A player who has picked a shop and solved a job in it is past the basics: the shop leads, and
// the Academy stays one press away.
function shellNext() {
  var d = sigData(), out = null, ai = acadNext(), aj = ai >= 0 ? acadJobs()[ai] : null, shop = shellShop(), inShop = false;
  shellShopSets(shop).forEach(function (s) { (s.jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) inShop = true; }); });
  if (aj && !(shop && inShop)) {
    return { what: ai === 0 ? 'Learn the basics' : 'Next in the Academy', title: 'Lesson ' + (ai + 1) + ': ' + (aj.idea || aj.rig.title),
      btn: '<button class="btn small" data-act="acad-lesson" data-i="' + ai + '">Start lesson ' + (ai + 1) + '</button><button class="btn small quiet" data-act="go" data-to="academy">Academy</button>' };
  }
  function nextIn(setId, what) {
    if (out) return;
    sigSets().forEach(function (s) {
      if (out || s.id !== setId) return;
      (s.jobs || []).forEach(function (j) {
        if (!out && !shellJobDone(sigGet(d.jobs, j.id))) out = { what: what, title: sigJobCard(j).title, btn: '<button class="btn small" data-act="sig-job" data-set="' + esc(s.id) + '" data-id="' + esc(j.id) + '">Next job</button>' };
      });
    });
  }
  // Your shop's sets first, in Work's order, then the field calls.
  shellShopSets(shop).forEach(function (s) { nextIn(s.id, 'Next in ' + (s.title || s.id)); });
  nextIn('field', 'Next field job');
  if (out && aj) out.btn += '<button class="btn small quiet" data-act="go" data-to="academy">Academy</button>';
  return out || { what: 'Next step', title: 'Rated jobs, matched to you', btn: '<button class="btn small" data-act="go" data-to="svc-rated">Open Rated</button>' };
}
function shellContinue() {
  var s = app.sig, t = app.tree;
  if (s && !(s.G.solved || s.G.failed)) return { title: s.rig.title, line: plural(s.G.tests, 'test', 'tests') + ' in', btn: '<button class="btn small tool" data-act="go" data-to="sigplay">Back to the job</button>' };
  if (t && !(t.G.solved || t.G.failed)) return { title: t.rig.title, line: plural(t.G.tests, 'test', 'tests') + ' in', btn: '<button class="btn small tool" data-act="go" data-to="treeplay">Back to the job</button>' };
  return null;
}
function viewToday() {
  var key = todayKey(), sd = sigData(), day = sigDailyFor(key), srec = sigGet(sd.daily, key);
  var cont = shellContinue(), nx = (typeof bkNext === 'function' && bkNext()) || shellNext();   // a callback that is due comes first (src/ext/svc-back.js)
  var trade = SKIN_LABEL.hasOwnProperty(day.rig.skin) ? SKIN_LABEL[day.rig.skin] : '';
  // The Garage daily card comes from src/ext/gdaily.js when it is installed (window.KaputGarageDaily.card()).
  var gd = '';
  // Shown when your shop is Automotive: it is a car a day.
  try { if (shellShop() === 'auto' && window.KaputGarageDaily && typeof window.KaputGarageDaily.card === 'function') gd = String(window.KaputGarageDaily.card() || ''); } catch (e) { gd = ''; }
  // A new player (src/ext/starter.js) is led by the next Academy lesson: it takes the big card, and today's job
  // waits beside the rest as a small one. Nothing else on Today changes.
  // A lesson left half done is still the lesson: it keeps the big card, with Continue, rather than giving way to
  // today's job and a small Continue card below it.
  var ai = typeof acadNext === 'function' ? acadNext() : -1, sg = app.sig, contAcad = !!(cont && sg && sg.src && sg.src.set === ACAD_SET && !(sg.G.solved || sg.G.failed) && !app.tree);
  if (contAcad) ai = acadIndex(sg.src.id);
  var lead = (!cont || contAcad) && !nx.back && ai >= 0 && typeof stNewcomer === 'function' && stNewcomer() ? acadJobs()[ai] : null;
  if (lead && contAcad) cont = null;
  // Today's job left half done already says Back to the job on its own big card: no second card for the same job.
  if (cont && !lead && typeof sigDayLive === 'function' && sigDayLive('daily', key)) cont = null;
  var h = topBar() + '<div class="shell-sec today' + (gd ? ' has-gd' : '') + (cont ? ' has-cont' : '') + (lead ? ' st-new' : '') + '" data-sec="today">';
  if (lead) {
    h += '<section class="tcard tcard-job tcard-learn">' + shellHeroArt(lead.rig, 'acad-' + ai) + '<p class="eyebrow">' + (contAcad ? 'In progress · lesson ' + (ai + 1) + ' of ' + acadJobs().length : ai === 0 ? 'Start here · about two minutes' : 'Next lesson · ' + (ai + 1) + ' of ' + acadJobs().length) + '</p><h2>' + esc(ai === 0 ? 'Fix your first machine' : lead.idea || lead.rig.title) + '</h2>' +
      '<p class="tcard-line">' + (ai === 0 ? 'A short job with a guide: find the part that failed, and fix it.' : 'A short job on one idea, with a guide.') + '</p>' +
      '<div class="actions">' + (contAcad ? '<button class="btn tool" data-act="go" data-to="sigplay">Continue lesson ' + (ai + 1) + '</button>' : '<button class="btn tool" data-act="acad-lesson" data-i="' + ai + '">Start lesson ' + (ai + 1) + '</button>') + '<button class="btn quiet" data-act="go" data-to="academy">All lessons</button></div></section>';
    h += '<section class="tcard tcard-small tcard-daymini"><p class="eyebrow">Today’s job</p><p class="tcard-title">' + esc(day.rig.title) + '</p>' +
      (srec ? '<p class="muted"><b>' + SIG_VERDICT[srec.verdict] + '</b> <span class="stars">' + starStr(srec.stars) + '</span></p><div class="actions"><button class="btn small" data-act="sig-share-daily">Share result</button></div>'
        : '<p class="muted">' + LEVELS[day.level] + ' · one a day, the same for everyone</p><div class="actions"><button class="btn small" data-act="sig-daily">' + sigDayBtn('Play it') + '</button></div>') + '</section>';
  } else {
  h += '<section class="tcard tcard-job">' + shellHeroArt(day.rig, 'day-' + key + (srec && srec.verdict !== 'failed' ? '-fixed' : ''), day.C, srec && srec.verdict !== 'failed') + '<p class="eyebrow">Today’s job · the same for everyone</p><h2>' + esc(day.rig.title) + '</h2>' +
    '<p class="chips"><span class="chip">' + LEVELS[day.level] + '</span>' +
    '<span class="chip">' + plural(day.rig.modules.length, 'module', 'modules') + '</span><span class="chip">par ' + day.par + '</span></p>';
  if (srec) {
    h += '<p class="tcard-line"><b>' + SIG_VERDICT[srec.verdict] + '</b> ' + sigRecLine(srec) + '. <span class="stars">' + starStr(srec.stars) + '</span></p>' +
      '<div class="actions"><button class="btn tool small" data-act="sig-share-daily">Share result</button><button class="btn small" data-act="sig-daily">Practice run</button></div>' +
      (typeof shTomorrowHTML === 'function' ? shTomorrowHTML() : '');
  } else {
    h += '<p class="tcard-line">' + esc(day.say || day.rig.story || 'The customer says it is not working.') + '</p><div class="actions"><button class="btn tool" data-act="sig-daily">' + sigDayBtn('Play today’s job') + '</button></div>';
  }
  h += '</section>';
  }
  if (typeof triCard === 'function') h += lead ? triCard().replace('Triage: tap the part', 'Tap the part').replace(/class="btn( small)? tool"/g, 'class="btn$1"') : triCard();   // one bright button: the lesson's
  // The job of the week, until it is done (src/ext/svc-week.js); then fresh boards from players, while some wait for testers (src/ext/svc-players.js);
  // then the big system, else your shop's next full job (src/ext/svc-run.js).
  h += gd + ((typeof wkCard === 'function' && wkCard()) || (!lead && typeof plyTodayCard === 'function' && plyTodayCard()) || shellDeepCard() ||
    (!lead && typeof pjTodayCard === 'function' ? pjTodayCard() : '') || (!lead && typeof runTodayCard === 'function' ? runTodayCard() : ''));
  var streak = shellServiceStreak(sd, key);
  // A new player with no shop and no streak is better served by picking a shop than by "0 days".
  if (!streak && !shellShop()) h += '<section class="tcard tcard-small tcard-streak tcard-shop"><p class="eyebrow">Your shop</p><p class="tcard-title">Pick what you work on</p><p class="muted">' + (lead ? 'Cars, kitchens, plumbing and more: your jobs come from it.' : 'Work and Today lead with its jobs.') + '</p><div class="actions"><button class="btn small" data-act="start-trade">Pick a shop</button></div></section>';
  else if (typeof shCard === 'function') h += shCard();
  else h += '<section class="tcard tcard-small tcard-streak"><p class="eyebrow">Streak</p><p class="tcard-big">' + plural(streak, 'day', 'days') + '</p><p class="muted">' + (streak ? 'Today’s job, days in a row' : 'Play today’s job to start one') + '</p>' + shellWeek(sd, key) + '</section>';
  if (cont) h += '<section class="tcard tcard-small tcard-cont"><p class="eyebrow">Continue</p><p class="tcard-title">' + esc(cont.title) + '</p><p class="muted">' + cont.line + '</p><div class="actions">' + cont.btn + '</div></section>';
  if (!lead) h += '<section class="tcard tcard-small tcard-next' + (nx.back ? ' tcard-back' : '') + '"><p class="eyebrow">' + nx.what + '</p><p class="tcard-title">' + esc(nx.title) + '</p><div class="actions">' + nx.btn + '</div></section>';
  return h + '</div>';
}
// The machine itself behind the big card's words: the board as the player will meet it on the bench (only what is
// free to see), drawn once a day and kept. Not a control: no acts, hidden from screen readers, never tabbable.
var shellHeroCache = { key: '', h: '' };
function shellHeroArt(rig, key, C, fixed) {   // fixed: drawn working again, once the job is done
  if (shellHeroCache.key === key) return shellHeroCache.h;
  var h = '';
  try {
    if (rig && typeof sigBoardSVG === 'function' && !(typeof sigIsText === 'function' && sigIsText(rig))) {
      if (!C) { var v = KS.validate(rig, 200000); C = v.ok ? v.C : null; }
      if (C) h = '<div class="tcard-art" aria-hidden="true">' + sigBoardSVG({ rig: rig, G: KS.newGame(C), sel: '' }, fixed ? { fixed: true } : {}).replace(/ data-act="[^"]*"/g, '').replace(/ tabindex="[^"]*"/g, '').replace(/ role="button"/g, '') + '</div>';
    }
  } catch (e) { h = ''; }
  shellHeroCache = { key: key, h: h };
  return h;
}
// The last seven days as dots, oldest first: filled when that day's job was played, ringed for today.
function shellWeek(sd, key) {
  var p = keyParts(key), h = '', n = 0;
  for (var i = 6; i >= 0; i--) {
    var t = new Date(p[0], p[1], p[2]); t.setDate(t.getDate() - i);
    var on = !!sigGet(sd.daily, keyOf(t));
    if (on) n++;
    h += '<i class="' + (on ? 'on' : '') + (i === 0 ? ' now' : '') + '">' + 'SMTWTFS'.charAt(t.getDay()) + '</i>';
  }
  return '<p class="week" role="img" aria-label="' + n + ' of the last 7 days played">' + h + '</p>';
}
// Days in a row with the service daily played (today counts once played; an unplayed today does not break it).
function shellServiceStreak(sd, key) {
  var n = 0, p = keyParts(key), t = new Date(p[0], p[1], p[2]);
  if (!sigGet(sd.daily, key)) t.setDate(t.getDate() - 1);
  for (var i = 0; i < 4000 && sigGet(sd.daily, keyOf(t)); i++) { n++; t.setDate(t.getDate() - 1); }
  return n;
}
// The deep system on Today: your shop's (the whole car, the PC), with how far the player has got through it. None
// when your shop has no deep system yet.
function shellDeepCard() {
  var set = null, d = sigData(), done = 0;
  shellShopSets(shellShop()).forEach(function (s) { if (!set && (s.jobs || []).length && SC_isTree(s)) set = s; });
  if (!set || !shellShop()) return '';
  (set.jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) done++; });
  return '<section class="tcard tcard-rig tcard-deep"><div class="tcard-body"><p class="eyebrow">Deep system · ' + done + '/' + set.jobs.length + ' done</p><h2>' + esc(set.title) + '</h2>' +
    '<p class="tcard-line">' + esc(set.blurb || '') + '</p><div class="actions"><button class="btn small" data-act="go" data-to="jobs-' + esc(set.id) + '">Open it</button></div></div></section>';
}
function SC_isTree(s) { try { return !!window.KaputSignalContent.isTreeJob(s.jobs[0]); } catch (e) { return false; } }
/* ---------- Learn, Work, Make, You ---------- */
function shellSection(sec) {
  return topBar() + '<div class="shell-sec" data-sec="' + sec + '"><h1 class="shell-title">' + SHELL_LABEL[sec] + '</h1>' + shellCardsHTML(sec) + '</div>';
}
SCREENS.start = viewStart;
SCREENS.home = viewToday;
SCREENS.learn = function () { return shellSection('learn'); };
SCREENS.work = function () {
  return shellSection('work').replace('</h1>', function (m) { return m + shellShopLine(); }) + shellShopSheet();
};
// All shops (#trades, the old route name kept so links and saves still work): a directory of shop tiles, each opening
// that shop's page (#shop-<id>) with its sets of jobs. Tiles, not tabs, so any number of shops fits one phone screen.
SCREENS.trades = function () {
  return topBar() + '<div class="shell-sec" data-sec="work"><h1 class="shell-title">All shops</h1>' + shellShopTiles('go') + '</div>';
};
// One shop: its sets (the rows HOME_ROWS places under the shop's name), and a button to make it your shop.
function shellShopView(id) {
  return function () {
    var p = shellShopOf(id), rows = '';
    if (!p) return SCREENS.trades();
    shellGroups('trades').forEach(function (gr) { if (gr.name === p.name) rows = gr.rows.map(shellCard).join(''); });
    var mine = shellShop() === id, nx = shellShopNext(id);
    return topBar() + '<div class="shell-sec" data-sec="work"><div class="th-hero">' + thArt(id) + '<header class="shell-head"><h1 class="shell-title">' + shellIcon(id) + esc(p.name) + '</h1>' + (mine ? '<span class="chip">Your shop</span>' : '') + shellShopDone(id) + '</header>' +
      '<p class="muted shell-blurb">' + esc(p.blurb) + '</p></div>' + (typeof shpStripHTML === 'function' ? shpStripHTML(id) : '') + '<div class="cards fit-fill">' + rows + '</div>' +
      '<div class="actions">' + (nx ? '<button class="btn' + (mine ? ' tool' : '') + '" data-act="sig-job" data-set="' + esc(nx.set) + '" data-id="' + esc(nx.id) + '">' + (nx.first ? 'Start: ' : 'Next: ') + esc(nx.title) + '</button>' : '') +
      (mine ? '' : '<button class="btn tool" data-act="shop-set" data-shop="' + esc(id) + '">Make it my shop</button>') +
      (ACT['primer-open'] ? '<button class="btn" data-act="primer-open" data-shop="' + esc(id) + '">How it works</button>' : '') + '</div></div>' +
      (typeof shpWalkSheet === 'function' ? shpWalkSheet() : '');
  };
}
// A shop's progress as a chip: "3/32 done" once a job in it is solved.
function shellShopDone(id) {
  var d = sigData(), n = 0, dn = 0;
  shellShopSets(id).forEach(function (s) { (s.jobs || []).forEach(function (j) { n++; if (shellJobDone(sigGet(d.jobs, j.id))) dn++; }); });
  return dn ? ' <span class="chip">' + dn + '/' + n + ' done</span>' : '';
}
// The first job not yet solved in a shop's sets, in order: { set, id, title, first } (first: nothing solved yet).
function shellShopNext(id) {
  var d = sigData(), out = null, any = false;
  shellShopSets(id).forEach(function (s) {
    (s.jobs || []).forEach(function (j) {
      if (!j || typeof j.id !== 'string') return;
      if (shellJobDone(sigGet(d.jobs, j.id))) { any = true; return; }
      if (!out) out = { set: s.id, id: j.id, title: sigJobCard(j).title };
    });
  });
  if (out) out.first = !any;
  return out;
}
// Compact tiles, so every shop fits one phone screen: the name and its job count; what a shop covers is in each
// tile's title (hover) and its accessible name. act 'go' opens the shop's page; 'shop-set' makes it your shop.
function shellShopTiles(act) {
  var cur = shellShop();
  return '<div class="shop-tiles">' + shellShops().map(function (id) {
    var p = shellShopOf(id), n = 0, dn = 0, d = sigData();
    shellShopSets(id).forEach(function (s) { (s.jobs || []).forEach(function (j) { n++; if (shellJobDone(sigGet(d.jobs, j.id))) dn++; }); });
    var does = act === 'go' ? 'data-act="go" data-to="shop-' + esc(id) + '"' : 'data-act="shop-set" data-shop="' + esc(id) + '" aria-pressed="' + (id === cur ? 'true' : 'false') + '"';
    return '<button class="shop-tile th-' + esc(id) + (id === cur ? ' on' : '') + '" ' + does + ' title="' + esc(p.blurb) + '" aria-label="' + esc(p.name + '. ' + p.blurb) + '">' +
      shellIcon(id) + '<span class="shop-tile-n">' + esc(p.name) + '</span><span class="shop-tile-m">' + (id === cur ? 'Your shop' : dn ? dn + '/' + n + ' done' : plural(n, 'job', 'jobs')) + '</span></button>';
  }).join('') + '</div>';
}
SCREENS.make = function () { return shellSection('make'); };
SCREENS.you = function () { return shellSection('you'); };

/* ---------- one set of jobs per screen: #jobs-garage, #jobs-field ... ---------- */
function shellTradeView(setId) {
  return function () {
    var set = null, d = sigData();
    sigSets().forEach(function (s) { if (s.id === setId) set = s; });
    if (!set) return SCREENS.service();
    var done = 0;
    (set.jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) done++; });
    var hero = thShopOfSet(set.id) || shellSetShops(set)[0];
    var h = topBar() + '<div class="shell-sec" data-sec="work"><div class="th-hero th-hero-set">' + thArt(hero) + '<header class="shell-head"><h1 class="shell-title">' + shellIcon(hero) + esc(set.title) + '</h1>' +
      '<span class="chip">' + done + '/' + (set.jobs || []).length + ' done</span>' + shellGradeRange(set) + '</header>' + (set.blurb ? '<p class="muted shell-blurb">' + esc(set.blurb) + '</p>' : '') + '</div><div class="cards jobs fit-fill">';
    // The first job not yet solved is marked Next, so a returning player sees where they left off.
    var next = '';
    (set.jobs || []).forEach(function (j) { if (!next && !shellJobDone(sigGet(d.jobs, j.id))) next = j.id; });
    if (!done) next = '';
    // A long set comes in pages where the window cannot hold it (twelve jobs on a 360x640 phone), never as a list
    // that scrolls inside. It opens on the page that holds the next job.
    var all = set.jobs || [], per = shellSetPer(all.length), pages = Math.max(1, Math.ceil(all.length / per)), page = 0;
    if (app.setPg && app.setPg.set === set.id) page = Number(app.setPg.page) || 0;
    else if (next) all.forEach(function (j, i) { if (j.id === next) page = Math.floor(i / per); });
    page = Math.max(0, Math.min(pages - 1, Math.floor(page)));
    app.setPg = { set: set.id, page: page };
    all.slice(page * per, page * per + per).forEach(function (j) {
      var r = sigGet(d.jobs, j.id), c = sigJobCard(j);
      h += '<button class="row' + (j.id === next ? ' row-next' : '') + '" data-act="sig-job" data-set="' + esc(set.id) + '" data-id="' + esc(j.id) + '"><span class="row-title">' + esc(c.title) + '</span><span class="row-desc">' + esc(c.story) + '</span>' +
        '<span class="row-meta">' + (j.id === next ? '<span class="chip chip-next">Next</span> ' : '') + (r ? '<span class="stars">' + starStr(r.stars) + '</span>' + (r.mark ? sigMarkHTML(true) : '') : shellGrade(j) + sigJobSize(c)) + '</span></button>';
    });
    h += '</div>';
    if (pages > 1) h += '<div class="fit-seg set-pager"><button class="btn small" data-act="set-page" data-d="-1"' + (page <= 0 ? ' disabled' : '') + '>Earlier</button>' +
      '<span class="chip">' + (page * per + 1) + '–' + Math.min(all.length, page * per + per) + ' of ' + all.length + '</span>' +
      '<button class="btn small" data-act="set-page" data-d="1"' + (page >= pages - 1 ? ' disabled' : '') + '>Later</button></div>';
    return h + '</div>';
  };
}
// How many job tiles one page of a set holds, from the window: two columns on a phone, three on a desktop, and as many
// rows as fit under the set's heading. Pages are kept even (thirteen jobs make 8 and 5, not 12 and 1). With no window
// to measure (the tests), the whole set is one page.
function shellSetPer(n) {
  var w = typeof window !== 'undefined' && Number(window.innerWidth), h = typeof window !== 'undefined' && Number(window.innerHeight);
  if (!(w > 0 && h > 0)) return Math.max(1, n);
  var phone = w < 900, cols = phone ? 2 : 3;
  var rows = Math.max(2, Math.floor((h - (phone ? 282 : 270)) / (phone ? 88 : 104))), per = rows * cols;
  if (n <= per) return Math.max(1, n);
  var pages = Math.ceil(n / per);
  return Math.ceil(Math.ceil(n / pages) / cols) * cols;
}
ACT['set-page'] = function (el) {
  var d = el && el.getAttribute('data-d') === '-1' ? -1 : 1;
  if (app.setPg && typeof app.setPg === 'object') { app.setPg = { set: app.setPg.set, page: (Number(app.setPg.page) || 0) + d }; render(); }
};
// The grades a set spans, as a chip: "Grades 1 to 4" (none when its jobs carry no grade).
function shellGradeRange(set) {
  var lo = 9, hi = 0;
  (set.jobs || []).forEach(function (j) { var g = Number(j && j.grade); if (g >= 1 && g <= 5 && g === Math.floor(g)) { lo = Math.min(lo, g); hi = Math.max(hi, g); } });
  return hi ? ' <span class="chip" title="' + esc(SHELL_GRADES[lo] + (hi > lo ? ' to ' + SHELL_GRADES[hi] : '')) + '">' + (hi > lo ? 'Grades ' + lo + ' to ' + hi : 'Grade ' + lo) + '</span>' : '';
}
// A written job's grade (docs/plan-shops.md §3), shown on its card before it is played.
// Grade 6 is Master class (src/run.js, docs/design-master-class.md): the hardest real jobs, opened per shop.
var SHELL_GRADES = ['', 'Trainee', 'Apprentice', 'Practitioner', 'Senior', 'Expert', 'Master'];
function shellGrade(j) {
  var g = Number(j && j.grade);
  if (g === 6) return '<span class="chip grade master" title="Grade 6: Master class">Master class</span> ';
  if (!(g >= 1 && g <= 5 && g === Math.floor(g))) return '';
  for (var i = 1, pips = ''; i <= 5; i++) pips += '<i' + (i <= g ? ' class="on"' : '') + '></i>';
  return '<span class="chip grade" title="Grade ' + g + ': ' + SHELL_GRADES[g] + '"><span class="sr-only">Grade ' + g + '</span>' + pips + '</span> ';
}
function shellTradeRow(setId, section, group, order, title) {
  HOME_ROWS.push({ section: section, group: group, order: order, when: function () { return !!SCREENS['jobs-' + setId]; }, html: function () {
    var set = null, d = sigData(), done = 0;
    sigSets().forEach(function (s) { if (s.id === setId) set = s; });
    if (!set) return '';
    (set.jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) done++; });
    return rowButton('jobs-' + setId, title, esc(set.blurb || ''), (done ? done + '/' + (set.jobs || []).length + ' done' : plural((set.jobs || []).length, 'job', 'jobs')));
  } });
}

/* ---------- shops ----------
   A shop is what the player works as: Automotive, Home plumbing, Cooking. Each holds sets of written jobs, listed
   here in the order Work shows them (a set may sit in two shops, as the mixed house calls do). A set no shop names goes
   to the shop its own `shop` field names, else to Field calls. The player picks a main shop: Work leads with its sets,
   Today suggests its next job and shows its deep system, All shops opens on it. Saved in save.x.shop = { id }. With
   none picked, Work leads with the field calls and asks for a pick, so no one shop is the front door. */
var SHELL_SHOPS = [
  { id: 'auto', name: 'Automotive', blurb: 'Cars: quick jobs, the garage, the whole car, buying inspections.', sets: ['garage2', 'garage', 'car', 'buy'] },
  { id: 'plumbing', name: 'Home plumbing', blurb: 'Water in, water out: leaks, pressure, drains, heaters.', sets: ['plumbing', 'home'] },
  { id: 'electrical', name: 'Home electrical', blurb: 'Breakers, outlets, switches and lights.', sets: ['electrical', 'home'] },
  { id: 'cooking', name: 'Cooking', blurb: 'Sauces, roasts, rice and stews that went wrong.', sets: ['cooking', 'kitchen'] },
  { id: 'hvac', name: 'Heating and cooling', blurb: 'Furnaces, air conditioners, heat pumps, thermostats.', sets: ['hvac'] },
  { id: 'appliance', name: 'Appliance repair', blurb: 'Washers, dryers, dishwashers, fridges, ovens.', sets: ['appliance'] },
  { id: 'baking', name: 'Baking and pastry', blurb: 'Bread that will not rise, cakes that sink, crusts that go tough.', sets: ['baking', 'kitchen'] },
  { id: 'computers', name: 'Computers and networks', blurb: 'Home Wi-Fi, printers, laptops, and a PC that will not boot.', sets: ['homenet', 'pc'] },
  { id: 'clinical', name: 'Clinical diagnosis', blurb: 'Made-up patients for practice: signs, vitals, tests. Not medical advice.', sets: ['clinic'] },
  { id: 'money', name: 'Money and paperwork', blurb: 'Budgets, bills and offices, in a made-up town.', sets: ['budget', 'money', 'forms'] },
  { id: 'grammar', name: 'Grammar and editing', blurb: 'Sentences that say the wrong thing.', sets: ['grammar'] },
  { id: 'garden', name: 'Gardening and plants', blurb: 'Lawns, beds, irrigation and sick plants.', sets: ['garden'] },
  { id: 'engines', name: 'Small engines', blurb: 'Mowers, trimmers, chainsaws, generators.', sets: ['engines'] },
  { id: 'bikes', name: 'Bicycles', blurb: 'Shifting, brakes, chains, hubs and creaks.', sets: ['bikes', 'bikecheck'] },
  { id: 'motorcycles', name: 'Motorcycles', blurb: 'Charging, starting, wiring, fuel and the clutch.', sets: ['motos', 'motobuy'] },
  { id: 'electronics', name: 'Phones and electronics', blurb: 'The repair counter: phones, chargers, screens.', sets: ['phone', 'tradein'] },
  { id: 'logic', name: 'Logic and controls', blurb: 'Permits, alarms, changeovers and voters: how inputs decide an output.', sets: ['logic'] },
  { id: 'aviation', name: 'Aviation', blurb: 'Inspections on the flight line.', sets: ['flight', 'annual'] },
  { id: 'field', name: 'Field calls', blurb: 'A bit of everything, out on call.', sets: ['field', 'movein'] }
];
/* Categories: a level above shops, for the day there are too many shops for one page (the owner, 2026-12-03: plan it
   in, even if it is not shown yet). Nothing on screen uses them today. Every shop has exactly one; a new shop must be
   added to SHELL_SHOP_CAT (test/smoke-logic.js checks it). shellShopCat(id) gives { id, name }. */
var SHELL_CATS = [
  { id: 'vehicles', name: 'Vehicles' }, { id: 'home', name: 'Home' }, { id: 'food', name: 'Food' }, { id: 'tech', name: 'Technology' },
  { id: 'science', name: 'Science and health' }, { id: 'office', name: 'Money and words' }, { id: 'mixed', name: 'Mixed' }
];
var SHELL_SHOP_CAT = { auto: 'vehicles', engines: 'vehicles', bikes: 'vehicles', motorcycles: 'vehicles', aviation: 'vehicles',
  plumbing: 'home', electrical: 'home', hvac: 'home', appliance: 'home', garden: 'home', cooking: 'food', baking: 'food',
  computers: 'tech', electronics: 'tech', logic: 'tech', clinical: 'science', money: 'office', grammar: 'office', field: 'mixed' };
function shellShopCat(id) {
  var c = Object.prototype.hasOwnProperty.call(SHELL_SHOP_CAT, id) ? SHELL_SHOP_CAT[id] : 'mixed';
  for (var i = 0; i < SHELL_CATS.length; i++) if (SHELL_CATS[i].id === c) return SHELL_CATS[i];
  return SHELL_CATS[SHELL_CATS.length - 1];
}
// A line icon per shop, 24 x 24 paths drawn in the current color (styles in src/ext/looks.css).
var SHELL_ICONS = {
  auto: 'M3 15l2-5h14l2 5v3h-2.2M7.2 18H3v-3M6.5 10l1.8-4h7.4l1.8 4M7 18a2 2 0 1 0 0 .01M17 18a2 2 0 1 0 0 .01',
  plumbing: 'M3 9h10a4 4 0 0 1 4 4v1M7 9V6h6v3M10 6V4M17 17.5c0 1-.8 1.8-1.5 1.8s-1.5-.8-1.5-1.8c0-.9 1.5-2.5 1.5-2.5s1.5 1.6 1.5 2.5z',
  electrical: 'M13 2L4 14h7l-1 8 9-12h-7z',
  cooking: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 11h20M9 7c0-1 1-1.2 1-2.4M14 7c0-1 1-1.2 1-2.4',
  hvac: 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v7M18 4v4M16 6h4',
  appliance: 'M5 3h14v18H5zM5 7h14M8 5h1M12 14m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  baking: 'M6 12h12l-2 8H8zM6 12a6 4.5 0 0 1 12 0M12 4v3',
  computers: 'M5 6h14v9H5zM3 18h18M10 18l.5-3h3l.5 3',
  clinical: 'M3 12h4l2-5 4 10 2-5h6',
  money: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 6.5v11M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5',
  grammar: 'M4 20l4-1 11-11-3-3L5 16zM14 7l3 3M4 20h16',
  garden: 'M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l8-8',
  engines: 'M14.5 6.5a4 4 0 0 0 5 5l-8 8a2.1 2.1 0 0 1-3-3l8-8zM14.5 6.5l3-3',
  bikes: 'M6 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M18 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 17l4-8h6l2 8M10 9l2 8M14 6h3',
  motorcycles: 'M5 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M19 17m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M5 17l3-5h5l2 2h4M8 12l1-3h5l2 3M14 6h2l1 3M10 17h5',
  electronics: 'M8 3h8v18H8zM11 18h2',
  logic: 'M6 5h6a7 7 0 0 1 0 14H6zM2 9h4M2 15h4M19 12h3',
  aviation: 'M2 13l8-2 4-8h2l-2 8 6-1 2 2-8 3 2 6h-2l-4-5-6 1z',
  field: 'M3 9h18v10H3zM9 9V6h6v3M3 13h18'
};
// The path of the picture a set of jobs wears: its first shop's.
function shellSetIcon(setId) {
  var set = null;
  shellTradeSets().forEach(function (s) { if (s.id === setId) set = s; });
  var id = set ? shellSetShops(set)[0] : '';
  return SHELL_ICONS.hasOwnProperty(id) ? SHELL_ICONS[id] : '';
}
// Where the back arrow leads from a shop's page (All shops) and from a set's page (its shop): [screen, name].
function shellBackOf(screen) {
  if (/^shop-[a-z0-9-]+$/.test(screen)) return ['trades', 'All shops'];
  // Screens with a card on Today and one under Work lead back to (and keep lit) the section they were opened from.
  if (screen === 'garage-daily' && (app.shellSec === 'work')) return ['work', 'Work'];
  if ((screen === 'sprint' || screen === 'week') && app.shellSec === 'home') return ['home', 'Today'];
  if (/^jobs-[a-z0-9-]+$/.test(screen)) {
    if (screen === 'jobs-academy' || screen === 'jobs-basics') return ['learn', 'Learn'];
    var set = null;
    sigSets().forEach(function (x) { if ('jobs-' + x.id === screen) set = x; });
    var p = set ? shellShopOf((typeof thShopOfSet === 'function' && thShopOfSet(set.id)) || shellSetShops(set)[0]) : null;   // a set two shops share goes back to the player's
    return p && SCREENS['shop-' + p.id] ? ['shop-' + p.id, p.name] : ['work', 'Work'];
  }
  return null;
}
function shellIcon(id) { return SHELL_ICONS.hasOwnProperty(id) ? '<svg class="shop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + SHELL_ICONS[id] + '"/></svg>' : ''; }
// Old saves named an area of the earlier All trades page.
var SHELL_SHOP_OLD = { 'Vehicles': 'auto', 'Around the house': 'plumbing', 'Kitchen': 'cooking', 'Machines and tech': 'electronics', 'Office and money': 'money', 'Field calls': 'field' };
function shellTradeSets() { var s = []; try { s = window.KaputSignalContent.sets(); } catch (e) { s = []; } return s.filter(function (x) { return x.id !== 'academy' && /^[a-z0-9-]+$/.test(x.id); }); }
function shellShopOf(id) { for (var i = 0; i < SHELL_SHOPS.length; i++) if (SHELL_SHOPS[i].id === id) return SHELL_SHOPS[i]; return null; }
// The ids of the shops a set belongs to.
function shellSetShops(s) {
  var out = [];
  SHELL_SHOPS.forEach(function (p) { if (p.sets.indexOf(s.id) >= 0) out.push(p.id); });
  if (!out.length) out.push(typeof s.shop === 'string' && shellShopOf(s.shop) ? s.shop : 'field');
  return out;
}
// A shop's sets, in its order, then any other set that names it.
function shellShopSets(id) {
  var p = shellShopOf(id || 'field'), all = shellTradeSets(), out = [];
  if (!p) return out;
  p.sets.forEach(function (sid) { all.forEach(function (s) { if (s.id === sid) out.push(s); }); });
  all.forEach(function (s) { if (out.indexOf(s) < 0 && shellSetShops(s).indexOf(p.id) >= 0) out.push(s); });
  return out;
}
// The shops that have jobs, in order.
function shellShops() { return SHELL_SHOPS.filter(function (p) { return shellShopSets(p.id).length > 0; }).map(function (p) { return p.id; }); }
function shellShop() {
  var x = save.x && save.x.shop, id = '';
  if (x && typeof x === 'object' && !Array.isArray(x)) {
    if (typeof x.id === 'string') id = x.id;
    else if (typeof x.area === 'string' && SHELL_SHOP_OLD.hasOwnProperty(x.area)) id = SHELL_SHOP_OLD[x.area];
  }
  return shellShops().indexOf(id) >= 0 ? id : '';
}
// Every set gets a card on All shops, under each shop it belongs to. The Academy is a lesson set: it lives in Learn.
(function () {
  var sets = [];
  try { sets = window.KaputSignalContent.sets(); } catch (e) { sets = []; }
  sets.forEach(function (s) { if (/^[a-z0-9-]+$/.test(s.id)) SCREENS['jobs-' + s.id] = shellTradeView(s.id); });
  shellTradeSets().forEach(function (s, i) {
    SHELL_SHOPS.forEach(function (p) {
      var o = p.sets.indexOf(s.id);
      if (shellSetShops(s).indexOf(p.id) >= 0) shellTradeRow(s.id, 'trades', p.name, o >= 0 ? 10 + o : 50 + i, esc(s.title || s.id));
    });
  });
})();
SHELL_GROUPS.trades = SHELL_SHOPS.map(function (p) { return p.name; });
// A page per shop (#shop-<id>), lit under Work.
SHELL_SHOPS.forEach(function (p) { SCREENS['shop-' + p.id] = shellShopView(p.id); SHELL_OWNER['shop-' + p.id] = 'work'; });
function shellShopRow(n) {
  HOME_ROWS.push({ section: 'work', group: 'Jobs', order: 10 + n, when: function () { return !!shellShopSets(shellShop())[n]; }, html: function () {
    var s = shellShopSets(shellShop())[n], d = sigData(), done = 0;
    if (!s) return '';
    (s.jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) done++; });
    return rowButton('jobs-' + s.id, esc(s.title || s.id), esc(s.blurb || ''), (done ? done + '/' + (s.jobs || []).length + ' done' : plural((s.jobs || []).length, 'job', 'jobs')));
  } });
}
// Work leads with three of the shop's sets; the rest are a tap away in All shops, so Work stays one screen.
[0, 1, 2].forEach(shellShopRow);
function shellShopLine() {
  var p = shellShopOf(shellShop());
  var nx = p ? shellShopNext(p.id) : null;
  return p ? '<p class="shop-line">' + shellIcon(p.id) + '<span class="sr-only">Your shop: </span><b>' + esc(p.name) + '</b> <button class="link" data-act="shop-pick">Change</button>' +
      (nx ? ' <button class="btn small tool" data-act="sig-job" data-set="' + esc(nx.set) + '" data-id="' + esc(nx.id) + '" title="' + esc(nx.title) + '">' + (nx.first ? 'Start' : 'Next job') + '</button>' : '') + '</p>'
    : '<p class="shop-line"><button class="btn small tool" data-act="shop-pick">Pick your shop</button> <span class="muted">Work opens on the shop you choose.</span></p>';
}
function shellShopSheet() {
  if (!app.shopPick) return '';
  var body = '<p class="muted">What you work as. Work leads with it and Today suggests its jobs.</p>' + shellShopTiles('shop-set');
  return fitSheet('shop-close', 'Your shop', body, 'shop-sheet');
}
ACT['shop-pick'] = function () { app.shopPick = true; render(); };
ACT['shop-close'] = function () { if (app.shopPick) { app.shopPick = false; render(); } };
ACT['shop-set'] = function (el) {
  var id = el && el.getAttribute('data-shop');
  if (typeof id !== 'string' || shellShops().indexOf(id) < 0) return;
  save.x.shop = { id: id }; persist();
  app.shopPick = false;
  app.shellSub = app.shellSub || {}; app.shellSub.work = 'Jobs'; app.shellSub.trades = shellShopOf(id).name;
  toast('Your shop: ' + shellShopOf(id).name + '.');
  render();
};
HOME_ROWS.push({ section: 'work', group: 'Jobs', order: 90, html: function () {
  return rowButton('trades', 'All shops', 'Every shop and its jobs.', plural(shellShops().length, 'shop', 'shops'));
} });
HOME_ROWS.push({ section: 'learn', group: 'Reference', order: 20, html: function () { return rowButton('service-guide', 'How to troubleshoot', 'Meters, scopes, covers and swaps.', 'Guide'); } });
LEVELS.forEach(function (l, i) {
  HOME_ROWS.push({ section: 'work', group: 'Random', order: 10 + i, html: function () {
    return '<button class="row" data-act="sig-random" data-level="' + i + '"><span class="row-title">' + l + ' job</span><span class="row-desc">A generated system, new every time.</span><span class="row-meta">Random</span><svg class="row-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5h14v14H5zM9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1"/></svg></button>';
  } });
});
// Service-job medals come from another file (src/ext/achieve.js, SCREENS.achievements); the card shows once it is there.
HOME_ROWS.push({ section: 'you', group: 'Record', order: 30, when: function () { return typeof SCREENS.achievements === 'function'; }, html: function () {
  var c = null;
  try { c = typeof achTally === 'function' ? achTally() : null; } catch (e) { c = null; }
  return rowButton('achievements', 'Achievements', 'Bronze, silver and gold medals.', c ? c.got + ' of ' + c.total : 'Medals');
} });
HOME_ROWS.push({ section: 'you', group: 'Settings', order: 20, html: function () { return rowButton('start', 'About', 'What Kaput is, and the three ways in.', 'Start'); } });

/* Escape steps back up the shops: a set's page to its shop, a shop's page to All shops, All shops to Work. Only when
   nothing else took the key (an open panel closes first, src/ui4.js) and no field has the focus. */
document.addEventListener('keydown', function (ev) {
  if (!ev || ev.key !== 'Escape' || ev.defaultPrevented) return;
  var t = ev.target || {}, tag = String(t.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
  var s = String(app.screen || ''), to = '';
  if (/^jobs-[a-z0-9-]+$/.test(s) && s !== 'jobs-academy' && s !== 'jobs-basics') {
    var set = null;
    sigSets().forEach(function (x) { if ('jobs-' + x.id === s) set = x; });
    var sh = set ? (typeof thShopOfSet === 'function' && thShopOfSet(set.id)) || shellSetShops(set)[0] : '';
    to = sh && SCREENS['shop-' + sh] ? 'shop-' + sh : 'work';
  } else if (/^shop-[a-z0-9-]+$/.test(s)) to = 'trades';
  else if (s === 'trades') to = 'work';
  if (!to) return;
  if (ev.preventDefault) ev.preventDefault();
  go(to);
});