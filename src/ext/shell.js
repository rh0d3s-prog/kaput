/* shell: the app's frame. A start screen on the first visit (#start), and four sections with a tab bar.
     Play      #home    one next step, your shop, Today's quick things (src/ext/play.js). All shops (#trades), a shop's
                        page (#shop-<id>), its sets (#jobs-<id>) and More ways to play (#work) belong to it
     Learn     #learn   the lessons as a path (src/ext/tutor.js), then the reference shelf (src/ext/play.js)
     Community #make    Play: Made by players, Your shared jobs; Build: Build a scenario, Remix a job (the id stays make)
     You       #you     your shop and rank, record, medals; Settings behind the gear (src/ext/play.js)
   The cards of Learn, More ways, Community and You come from HOME_ROWS (placed by src/ext/home.js). Every screen belongs
   to a section so its tab stays lit (SHELL_OWNER); a screen with no owner (sigplay, treeplay, manual, anything new) keeps
   the tab it was opened from. During a live job the tab bar steps aside on phones to keep the board large.
   Saved: save.x.shell = { seen: 1 } once the start screen has been shown. */
var SHELL_LABEL = { today: 'Play', learn: 'Learn', work: 'More ways to play', make: 'Community', you: 'You', trades: 'All shops' };
var SHELL_TABS = [
  { sec: 'today', to: 'home', icon: '<path d="M7 4.500l12 7.500-12 7.500z"/>' },
  { sec: 'learn', to: 'learn', icon: '<path d="M3 6c3-1.3 6-1.3 9 0v13c-3-1.3-6-1.3-9 0zM21 6c-3-1.3-6-1.3-9 0v13c3-1.3 6-1.3 9 0z"/>' },
  { sec: 'make', to: 'make', icon: '<circle cx="9" cy="8.5" r="3"/><path d="M3 19c.6-3.4 3-5 6-5s5.4 1.6 6 5M16 6a3 3 0 0 1 0 5.5M17.5 14.5c1.9.6 3.1 2.1 3.5 4.5"/>' },
  { sec: 'you', to: 'you', icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/>' }
];
var SHELL_OWNER = {
  home: 'today', learn: 'learn', academy: 'learn', guide: 'learn', rules: 'learn', 'service-guide': 'learn',
  'jobs-academy': 'learn', 'jobs-basics': 'learn',
  work: 'today', trades: 'today', service: 'today',
  make: 'make', write: 'make', remix: 'make',
  you: 'you', record: 'you', achievements: 'you', settings: 'you'
};
var SHELL_BACK_SEC = { home: 'today', learn: 'learn', work: 'today', trades: 'today', make: 'make', you: 'you' };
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
  // A job lives only in memory: a reload (or an old link) on a play screen with nothing on the bench opens Play,
  // not the old every-set list the play views fall back to. Done first, so a first visit by such a link still gets
  // the start screen below, as a first visit with no address does.
  var dropped = false;
  if ((screen === 'sigplay' && !app.sig) || (screen === 'treeplay' && !app.tree) || (screen === 'runplay' && !(app.run && app.run.G))) {
    screen = 'home'; dropped = true;
    try { if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* the hash is optional */ }
  }
  if (!shellBooted) {
    shellBooted = true;
    if (screen === 'home' && (!shellHash0 || dropped) && !shellData().seen && !shellHasProgress()) screen = 'start';
  }
  // A set's page is remembered while the player is on it; once they have been elsewhere it is checked again (shellTradeView).
  if (app.setPg && typeof app.setPg === 'object' && screen !== 'jobs-' + app.setPg.set) app.setPg.away = 1;
  if (SHELL_OWNER.hasOwnProperty(screen)) app.shellSec = SHELL_OWNER[screen];
  else if (/^(jobs|shop)-/.test(screen)) app.shellSec = 'today';
  else {
    // Any other screen lights the section its back arrow leads to (Field manual: Learn; Playtest report: You), so a
    // screen opened by its address or from another section does not keep the wrong tab lit. Made by players is
    // reached from Play and from Community: it keeps Community lit when the player came from there.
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
  return '<div class="start">' + START_RIG + '<div class="start-mark logo" role="heading" aria-level="1" aria-label="Kaput">KAPUT</div>' +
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
// One draw, with the picker already open: panels left from the start screen are dropped first (go() would drop the
// picker too), so nothing that opens by itself on Play (the look around, Welcome back, Keep it safe) lands on top of it.
ACT['start-trade'] = function () { dropPanels('home'); app.screen = 'home'; app.shopPick = true; go('home'); };

/* ---------- what comes next (the big card on Play, src/ext/play.js) ---------- */
function shellJobDone(rec) { return !!rec && rec.stars > 0; }
// One suggested next step, from progress: the Academy's next lesson (src/ext/tutor.js), then your shop's next job,
// then the field calls. A player who has picked a shop and solved a job in it is past the basics: the shop leads, and
// the Academy stays one press away.
function shellNext() {
  var d = sigData(), out = null, ai = acadNext(), aj = ai >= 0 ? acadJobs()[ai] : null, shop = shellShop(), inShop = false;
  shellShopSets(shop).forEach(function (s) { (s.jobs || []).forEach(function (j) { if (shellJobDone(sigGet(d.jobs, j.id))) inShop = true; }); });
  if (aj && !(shop && inShop)) {
    return plLesson(ai, false);
  }
  function nextIn(setId, what) {
    if (out) return;
    sigSets().forEach(function (s) {
      if (out || s.id !== setId) return;
      (s.jobs || []).forEach(function (j) {
        if (!out && !shellJobDone(sigGet(d.jobs, j.id))) { var c = sigJobCard(j); out = { kind: 'job', eyebrow: esc(what), title: c.title, line: c.story, rig: j.tree ? null : j.rig, key: 'job-' + j.id, act: 'data-act="sig-job" data-set="' + esc(s.id) + '" data-id="' + esc(j.id) + '"', label: 'Play' }; }
      });
    });
  }
  // Your shop's sets first, in the shop's order, then the field calls.
  shellShopSets(shop).forEach(function (s) { nextIn(s.id, 'Next in ' + (s.title || s.id)); });
  nextIn('field', 'Next field job');
  if (out && aj) out.alt = '<button class="btn quiet" data-act="acad-lesson" data-i="' + ai + '">Lesson ' + (ai + 1) + '</button>';
  return out || { kind: 'job', eyebrow: 'Every job here is done', title: 'Rated jobs, matched to you', act: 'data-act="go" data-to="svc-rated"', label: 'Open Rated' };
}
function shellContinue() {
  var s = app.sig, t = app.tree;
  if (s && !(s.G.solved || s.G.failed)) return { title: s.rig.title, line: plural(s.G.tests, 'test', 'tests') + ' in', story: s.rig.story, rig: s.rig, to: 'sigplay' };
  if (t && !(t.G.solved || t.G.failed)) return { title: t.rig.title, line: plural(t.G.tests, 'test', 'tests') + ' in', story: '', rig: null, to: 'treeplay' };
  return null;
}
// The machine itself behind the big card's words: the board as the player will meet it on the bench (only what is
// free to see), drawn once a day and kept. Not a control: no acts, hidden from screen readers, never tabbable.
var shellHeroCache = { key: '', h: '' };
function shellHeroArt(rig, key, C, fixed) {   // fixed: drawn working again, once the job is done
  // A job in progress is keyed by its title, and made-up jobs share titles (a walk-in's place): the same board too.
  if (shellHeroCache.key === key && (String(key).indexOf('cont-') !== 0 || shellHeroCache.rig === rig)) return shellHeroCache.h;
  var h = '';
  try {
    if (rig && typeof sigBoardSVG === 'function' && !(typeof sigIsText === 'function' && sigIsText(rig))) {
      if (!C) { var v = KS.validate(rig, 200000); C = v.ok ? v.C : null; }
      if (C) h = '<div class="pl-art" aria-hidden="true">' + sigBoardSVG({ rig: rig, G: KS.newGame(C), sel: '' }, fixed ? { fixed: true } : {}).replace(/ data-act="[^"]*"/g, '').replace(/ tabindex="[^"]*"/g, '').replace(/ role="button"/g, '') + '</div>';
    }
  } catch (e) { h = ''; }
  shellHeroCache = { key: key, h: h, rig: rig };
  return h;
}
// Days in a row with the service daily played (today counts once played; an unplayed today does not break it).
function shellServiceStreak(sd, key) {
  var n = 0, p = keyParts(key), t = new Date(p[0], p[1], p[2]);
  if (!sigGet(sd.daily, key)) t.setDate(t.getDate() - 1);
  for (var i = 0; i < 4000 && sigGet(sd.daily, keyOf(t)); i++) { n++; t.setDate(t.getDate() - 1); }
  return n;
}
function SC_isTree(s) { try { return !!window.KaputSignalContent.isTreeJob(s.jobs[0]); } catch (e) { return false; } }
/* ---------- More ways to play, All shops, a shop, Community ---------- */
function shellSection(sec) {
  return topBar() + '<div class="shell-sec" data-sec="' + sec + '"><h1 class="shell-title">' + SHELL_LABEL[sec] + '</h1>' + shellCardsHTML(sec) + '</div>';
}
SCREENS.start = viewStart;
SCREENS.work = function () { return shellSection('work'); };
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
// A result's stars, with the count in words: the glyphs alone are always three (starStr), the unearned ones only paler.
function shellStars(n) { n = Math.max(0, Math.min(3, n | 0)); return '<span class="stars" role="img" aria-label="' + n + ' of 3 stars">' + starStr(n) + '</span>'; }
function shellShopTiles(act) {
  var cur = shellShop();
  return '<div class="shop-tiles">' + shellShops().map(function (id) {
    var p = shellShopOf(id), n = 0, dn = 0, d = sigData();
    shellShopSets(id).forEach(function (s) { (s.jobs || []).forEach(function (j) { n++; if (shellJobDone(sigGet(d.jobs, j.id))) dn++; }); });
    var does = act === 'go' ? 'data-act="go" data-to="shop-' + esc(id) + '"' : 'data-act="shop-set" data-shop="' + esc(id) + '" aria-pressed="' + (id === cur ? 'true' : 'false') + '"';
    // The second line is in the accessible name too: the label replaces the tile's own text.
    var meta = id === cur ? 'Your shop' : dn ? dn + '/' + n + ' done' : plural(n, 'job', 'jobs');
    return '<button class="shop-tile th-' + esc(id) + (id === cur ? ' on' : '') + '" ' + does + ' title="' + esc(p.blurb) + '" aria-label="' + esc(p.name + '. ' + (id === cur ? 'Your shop' : dn ? dn + ' of ' + n + ' jobs done' : meta) + '. ' + p.blurb) + '">' +
      shellIcon(id) + '<span class="shop-tile-n">' + esc(p.name) + '</span><span class="shop-tile-m">' + meta + '</span></button>';
  }).join('') + '</div>';
}
SCREENS.make = function () { return shellSection('make'); };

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
    var pg = app.setPg && app.setPg.set === set.id ? app.setPg : null, nextPg = -1;
    if (next) all.forEach(function (j, i) { if (j.id === next) nextPg = Math.floor(i / per); });
    if (pg) page = Number(pg.page) || 0;
    else if (nextPg >= 0) page = nextPg;
    page = Math.max(0, Math.min(pages - 1, Math.floor(page)));
    // Back on the set after being elsewhere (the bench, Play): the page left stays while it still has a job to do;
    // with every job on it done, the page that holds the next job opens.
    if (pg && pg.away && nextPg >= 0 && !all.slice(page * per, page * per + per).some(function (j) { return !shellJobDone(sigGet(d.jobs, j.id)); })) page = Math.min(pages - 1, nextPg);
    app.setPg = { set: set.id, page: page };
    all.slice(page * per, page * per + per).forEach(function (j) {
      var r = sigGet(d.jobs, j.id), c = sigJobCard(j);
      h += '<button class="row' + (j.id === next ? ' row-next' : '') + '" data-act="sig-job" data-set="' + esc(set.id) + '" data-id="' + esc(j.id) + '"><span class="row-title">' + esc(c.title) + '</span><span class="row-desc">' + esc(c.story) + '</span>' +
        '<span class="row-meta">' + (j.id === next ? '<span class="chip chip-next">Next</span> ' : '') + (r ? shellStars(r.stars) + (r.mark ? sigMarkHTML(true) : '') : shellGrade(j) + sigJobSize(c)) + '</span></button>';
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
   here in the order Play shows them (a set may sit in two shops, as the mixed house calls do). A set no shop names goes
   to the shop its own `shop` field names, else to Field calls. The player picks a main shop: Play
   leads with its next job and its sets. Saved in save.x.shop = { id }. With
   none picked, Play asks for a pick, so no one shop is the front door. */
var SHELL_SHOPS = [
  { id: 'auto', name: 'Automotive', blurb: 'Cars: quick jobs, the garage, the whole car, buying inspections.', sets: ['garage2', 'garage', 'car', 'buy', 'hard-auto'] },
  { id: 'plumbing', name: 'Home plumbing', blurb: 'Water in, water out: leaks, pressure, drains, heaters.', sets: ['plumbing', 'home', 'hard-plumbing'] },
  { id: 'electrical', name: 'Home electrical', blurb: 'Breakers, outlets, switches and lights.', sets: ['electrical', 'home', 'hard-electrical'] },
  { id: 'cooking', name: 'Cooking', blurb: 'Sauces, roasts, rice and stews that went wrong.', sets: ['cooking', 'kitchen', 'hard-cooking'] },
  { id: 'hvac', name: 'Heating and cooling', blurb: 'Furnaces, air conditioners, heat pumps, thermostats.', sets: ['hvac', 'hard-hvac'] },
  { id: 'appliance', name: 'Appliance repair', blurb: 'Washers, dryers, dishwashers, fridges, ovens.', sets: ['appliance', 'hard-appliance'] },
  { id: 'baking', name: 'Baking and pastry', blurb: 'Bread that will not rise, cakes that sink, crusts that go tough.', sets: ['baking', 'kitchen', 'hard-baking'] },
  { id: 'computers', name: 'Computers and networks', blurb: 'Home Wi-Fi, printers, laptops, and a PC that will not boot.', sets: ['homenet', 'pc', 'hard-computers'] },
  { id: 'clinical', name: 'Clinical diagnosis', blurb: 'Made-up patients for practice: signs, vitals, tests. Not medical advice.', sets: ['clinic', 'hard-clinical'] },
  { id: 'money', name: 'Money and paperwork', blurb: 'Budgets, bills and offices, in a made-up town.', sets: ['budget', 'money', 'forms', 'hard-money'] },
  { id: 'grammar', name: 'Grammar and editing', blurb: 'Sentences that say the wrong thing.', sets: ['grammar', 'hard-grammar'] },
  { id: 'garden', name: 'Gardening and plants', blurb: 'Lawns, beds, irrigation and sick plants.', sets: ['garden', 'hard-garden'] },
  { id: 'engines', name: 'Small engines', blurb: 'Mowers, trimmers, chainsaws, generators.', sets: ['engines', 'hard-engines'] },
  { id: 'bikes', name: 'Bicycles', blurb: 'Shifting, brakes, chains, hubs and creaks.', sets: ['bikes', 'bikecheck', 'hard-bikes'] },
  { id: 'motorcycles', name: 'Motorcycles', blurb: 'Charging, starting, wiring, fuel and the clutch.', sets: ['motos', 'motobuy', 'hard-motorcycles'] },
  { id: 'electronics', name: 'Phones and electronics', blurb: 'The repair counter: phones, chargers, screens.', sets: ['phone', 'tradein', 'hard-electronics'] },
  { id: 'logic', name: 'Logic and controls', blurb: 'Permits, alarms, changeovers and voters: how inputs decide an output.', sets: ['logic', 'hard-logic'] },
  { id: 'aviation', name: 'Aviation', blurb: 'Inspections on the flight line.', sets: ['flight', 'annual', 'hard-aviation'] },
  { id: 'field', name: 'Field calls', blurb: 'A bit of everything, out on call.', sets: ['field', 'movein', 'hard-field'] }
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
  // Sprint is opened from Play and from More ways to play: it leads back to the one it was opened from (plFrom).
  if ((screen === 'sprint' || screen === 'week' || screen === 'svc-rated') && app.plFrom === 'work') return ['work', SHELL_LABEL.work];
  if (/^jobs-[a-z0-9-]+$/.test(screen)) {
    if (screen === 'jobs-academy' || screen === 'jobs-basics') return ['learn', 'Learn'];
    var set = null;
    sigSets().forEach(function (x) { if ('jobs-' + x.id === screen) set = x; });
    var p = set ? shellShopOf((typeof thShopOfSet === 'function' && thShopOfSet(set.id)) || shellSetShops(set)[0]) : null;   // a set two shops share goes back to the player's
    return p && SCREENS['shop-' + p.id] ? ['shop-' + p.id, p.name] : ['home', 'Play'];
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
// A page per shop (#shop-<id>), lit under Play.
SHELL_SHOPS.forEach(function (p) { SCREENS['shop-' + p.id] = shellShopView(p.id); SHELL_OWNER['shop-' + p.id] = 'today'; });
function shellShopSheet() {
  if (!app.shopPick) return '';
  var body = '<p class="muted">What you work as. Play leads with its jobs.</p>' + shellShopTiles('shop-set');
  return fitSheet('shop-close', 'Your shop', body, 'shop-sheet');
}
ACT['shop-pick'] = function () { app.shopPick = true; render(); };
ACT['shop-close'] = function () { if (app.shopPick) { app.shopPick = false; render(); } };
ACT['shop-set'] = function (el) {
  var id = el && el.getAttribute('data-shop');
  if (typeof id !== 'string' || shellShops().indexOf(id) < 0) return;
  save.x.shop = { id: id }; persist();
  app.shopPick = false;
  app.shellSub = app.shellSub || {}; app.shellSub.trades = shellShopOf(id).name;
  toast('Your shop: ' + shellShopOf(id).name + '.');
  render();
};
HOME_ROWS.push({ section: 'learn', group: 'Reference', order: 20, html: function () { return rowButton('service-guide', 'How to troubleshoot', 'Meters, scopes, covers and swaps.', 'Guide'); } });
LEVELS.forEach(function (l, i) {
  HOME_ROWS.push({ section: 'work', group: 'Random', order: 10 + i, html: function () {
    return '<button class="row" data-act="sig-random" data-level="' + i + '"><span class="row-title">' + l + ' job</span><span class="row-desc">A made-up system, new every time.</span><span class="row-meta">Random</span><svg class="row-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 5h14v14H5zM9 9v.1M15 9v.1M12 12v.1M9 15v.1M15 15v.1"/></svg></button>';
  } });
});
// Service-job medals come from another file (src/ext/achieve.js, SCREENS.achievements); the card shows once it is there.
HOME_ROWS.push({ section: 'you', group: 'Record', order: 30, when: function () { return typeof SCREENS.achievements === 'function'; }, html: function () {
  var c = null;
  try { c = typeof achTally === 'function' ? achTally() : null; } catch (e) { c = null; }
  return rowButton('achievements', 'Achievements', 'Bronze, silver and gold medals.', c ? c.got + ' of ' + c.total : 'Medals');
} });
HOME_ROWS.push({ section: 'you', group: 'Settings', order: 20, html: function () { return rowButton('start', 'About', 'What Kaput is.', 'Start'); } });

/* Escape steps back up the shops: a set's page to its shop, a shop's page to All shops, All shops to Play. Only when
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
    to = sh && SCREENS['shop-' + sh] ? 'shop-' + sh : 'home';
  } else if (/^shop-[a-z0-9-]+$/.test(s)) to = 'trades';
  else if (s === 'trades' || s === 'work') to = 'home';
  if (!to) return;
  if (ev.preventDefault) ev.preventDefault();
  go(to);
});