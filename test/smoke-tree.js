/* The level screen (src/ext/tree.js): a deep system played one board at a time, through the real UI code.
   It plays the four PC jobs along their par lines to PROVEN, and checks the moves between boards (look inside, up,
   the breadcrumb, the map), carried readings, what a first look inside costs, hints, wrong fixes, swapping a unit,
   the manual's pages, Coach, the keys, that every panel closes three ways without committing, that nothing on the
   bench says what a reading should be, and a deep system that has no flat rig at all. */
'use strict';
const H = require('./harness.js'), boot = o => H.boot(Object.assign({ manAll: true }, o || {}));
const L = require('../src/levels.js'), S = require('../src/signal.js'), SC = require('../src/signal-content.js');
require('../src/sigpacks/9-pc.js');
const pc = SC.sets().find(s => s.id === 'pc');
const job = id => pc.jobs.find(j => j.id === id);
const outside = T => T.handlers.click({ target: { closest: () => null } });
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const tray = T => (/<section class="tray[^"]*"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
// Naming the fault happens in a sheet over the screen.
const fixSheet = T => (/<section class="fit-sheet sig-fix-sheet"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
const crumbs = T => text((/<nav class="tree-crumbs"[\s\S]*?<\/nav>/.exec(T.html()) || [''])[0]);
const here = T => (/aria-current="location">([^<]*)</.exec(T.html()) || [])[1];
const hud = T => { const m = /<div class="hud sig-hud[^"]*"><div><b>(\d+)<\/b><span>tests?<\/span><\/div><div[^>]*><b>(\d+)<\/b><span>par<\/span><\/div><div[^>]*><b>(\d+)\/3<\/b>/.exec(T.html()); return m ? { tests: +m[1], par: +m[2], wrong: +m[3] } : null; };
const bill = T => Number((/class="sig-billhud"><b>\$([\d,]+)</.exec(T.html()) || [0, '0'])[1].replace(/,/g, ''));
const open = (T, id) => { T.click('go', { to: 'jobs-pc' }); T.click('sig-job', { set: 'pc', id }); T.key('Escape'); };
const pick = (T, s) => { T.click('tree-unsel'); T.click('tree-sel', { s }); };
const NAMES = ['PC', 'Motherboard', 'Power stage'];
// Carry out one action of a par line through the buttons, on the board it names.
function play(T, a) {
  if (here(T) !== NAMES[a.b]) T.click('tree-go', { b: a.b });
  T.expect(here(T) === NAMES[a.b], 'the screen is on ' + NAMES[a.b] + ' for the next step');
  if (a.k === 'enter') { pick(T, 'p' + a.box); T.click('tree-enter'); return; }
  if (a.k === 'open') { pick(T, 'm' + a.m); T.click('tree-open'); return; }
  pick(T, 'p' + a.p);
  T.click(a.k === 'meter' ? 'tree-meter' : a.k === 'scope' ? 'tree-scope' : 'tree-flip');
}
function fix(T, b, p, mode) {
  if (here(T) !== NAMES[b]) T.click('tree-go', { b });
  pick(T, 'p' + p); T.click('tree-fix'); T.click('tree-mode', { mode }); T.click('tree-fix-yes');
}

{
  // The list, and the start of a job.
  const T = boot({ hash: '#jobs-pc' });
  T.expect((T.html().match(/data-act="sig-job"/g) || []).length === 4 && /3 levels/.test(T.html()), 'the PC list shows four systems, each three levels deep');
  T.click('sig-job', { set: 'pc', id: 'pc-restart' });
  T.expect(/^wrap screen-treeplay( |$)/.test(T.els.app.className) && /class="play sig-play tree-play/.test(T.html()), 'a deep system opens on the level screen');
  T.sane('start');
  T.expect(here(T) === 'PC' && /Level 1 of 3/.test(crumbs(T)) && /data-act="tree-up" disabled/.test(T.html()), 'it starts on the top board: PC, level 1 of 3, nowhere to go up');
  T.expect(/role="dialog" aria-label="Briefing" data-dismissible="tree-drawer-close"/.test(T.html()) && /3 boards, 3 levels deep/.test(T.html()), 'the briefing is open and says how deep the system is');
  T.expect(/class="sig-part t-box tree-box"/.test(T.html()) && !/tree-box entered/.test(T.html()), 'the motherboard is drawn as a unit, not opened');
  T.expect((T.html().match(/sig-port-g tree-port/g) || []).length === 3, 'its three ports are on the board');
  // The briefing closes three ways.
  for (const how of ['x', 'outside', 'Escape']) {
    if (!/aria-label="Briefing"/.test(T.html())) T.click('tree-drawer', { d: 'brief' });
    T.expect(/aria-label="Briefing"/.test(T.html()), 'the briefing opens (' + how + ')');
    if (how === 'x') T.click('tree-drawer-close'); else if (how === 'outside') outside(T); else T.key('Escape');
    T.expect(!/aria-label="Briefing"/.test(T.html()) && /^wrap screen-treeplay( |$)/.test(T.els.app.className), 'the briefing closes by ' + how + ', and the job stays');
  }
  // Nothing spent yet.
  T.expect(hud(T).tests === 0 && bill(T) === 0, 'opening and closing panels spends nothing');

  // A unit: what it says, what looking inside costs, and that the tray closes three ways.
  for (const how of ['x', 'outside', 'Escape']) {
    T.click('tree-sel', { s: 'p3' });
    T.expect(/data-dismissible="tree-unsel"/.test(tray(T)) && /<h2>Motherboard<\/h2><span class="chip">Unit<\/span><span class="chip">Not opened<\/span>/.test(tray(T)), 'the unit is picked (' + how + ')');
    if (how === 'x') T.click('tree-unsel'); else if (how === 'outside') outside(T); else T.key('Escape');
    T.expect(!/class="tray live"/.test(T.html()) && here(T) === 'PC', 'the tray closes by ' + how + ' and nothing else happens');
  }
  T.click('tree-sel', { s: 'p3' });
  T.expect(/You can test what leaves it on this board: CPU start, Slot power and Fan power/.test(tray(T)) && /Look inside · 1 test<span class="sig-price"> · \d+ min<\/span>/.test(tray(T)), 'the unit lists its ports and the price of a first look inside');
  T.expect(!/tree-meter|tree-scope|tree-fix"/.test(tray(T)), 'a unit has no reading of its own and cannot be fixed, only looked into or swapped');
  // A reading outside, then inside: it is carried.
  pick(T, 'p1'); T.click('tree-meter');
  T.expect(hud(T).tests === 1 && /Your meter reads/.test(tray(T)) && /chip-read sig-chip-meter/.test(T.html()), 'a meter on the power button costs one test and shows a chip');
  const b0 = bill(T);
  pick(T, 'p3'); T.click('tree-enter');
  T.sane('inside the motherboard');
  T.expect(here(T) === 'Motherboard' && /Level 2 of 3/.test(crumbs(T)) && /PC\s+Motherboard/.test(crumbs(T)), 'looking inside goes down a level: PC, Motherboard');
  T.expect(hud(T).tests === 2 && bill(T) > b0, 'the first look inside costs a test and time on the bill');
  T.expect(/chip-carried sig-chip-meter/.test(T.html()), 'the reading taken on the power button shows on the input inside, as a carried reading');
  pick(T, 'p0');
  T.expect(/<span class="chip">Input<\/span>/.test(tray(T)) && /Read at Power button on PC: it is the same point/.test(tray(T)), 'the input says where its reading was taken');
  T.expect(/It is the same point as Power button on PC/.test(tray(T)) && !/tree-meter/.test(tray(T)) && /tree-scope/.test(tray(T)), 'a metered point offers only the scope, here as there');
  // Up and back in: free.
  const t1 = hud(T).tests, b1 = bill(T);
  T.click('tree-up');
  T.expect(here(T) === 'PC' && /tree-box entered/.test(T.html()), 'Up goes back to the PC, and the unit now shows as opened');
  pick(T, 'p3');
  T.expect(/<span class="chip">Opened<\/span>/.test(tray(T)) && /Look inside · free/.test(tray(T)), 'going back in is free');
  T.click('tree-enter');
  T.expect(here(T) === 'Motherboard' && hud(T).tests === t1 && bill(T) === b1, 'and it costs nothing');
  // The breadcrumb goes up; an unopened board cannot be jumped to.
  T.click('tree-go', { b: 2 });
  T.expect(here(T) === 'Motherboard', 'a board not opened yet cannot be jumped to');
  T.click('tree-go', { b: 0 });
  T.expect(here(T) === 'PC', 'the breadcrumb goes straight back to the top');
  // The map.
  T.click('tree-drawer', { d: 'map' });
  T.expect(/aria-label="Map" data-dismissible="tree-drawer-close"/.test(T.html()) && /You are here/.test(T.html()) && /Not opened/.test(T.html()) && /data-act="tree-go" data-b="1"/.test(T.html()) && !/data-act="tree-go" data-b="2"/.test(T.html()),
    'the map shows every board, where you are, and a way only to boards already opened');
  T.sane('map');
  T.click('tree-go', { b: 1 });
  T.expect(here(T) === 'Motherboard' && !/aria-label="Map"/.test(T.html()), 'the map takes you there and closes');
  // Escape with nothing open goes up a level; at the top it leaves to the list and keeps the job.
  T.key('Escape');
  T.expect(here(T) === 'PC', 'Escape with nothing open goes up a level');
  T.key('Escape');
  T.expect(T.els.app.className.indexOf('screen-jobs-pc') >= 0, 'Escape at the top leaves to the list');
  T.click('go', { to: 'home' });
  T.expect(/data-act="go" data-to="treeplay">Back to the job/.test(T.html()), 'Today offers the way back to the job');
  T.click('go', { to: 'treeplay' });
  T.expect(here(T) === 'PC' && hud(T).tests === t1, 'and the job is as it was left');
}

{
  // Every PC job, along its par line, through the buttons: proven, three stars, recorded.
  for (const j of pc.jobs) {
    const T = boot({ hash: '#jobs-pc' }), v = L.validate(j.tree, 200000), c = L.culprit(v.T);
    open(T, j.id);
    T.expect(hud(T).par === v.par, j.id + ': the screen shows par ' + v.par);
    v.line.forEach(a => play(T, a));
    T.sane(j.id + ' before the fix');
    // Par is the worst case over every fault that fits; the line for the real fault may be shorter.
    const spent = hud(T).tests;
    T.expect(spent > 0 && spent <= v.par, j.id + ': the line for the real fault spends no more than par (' + spent + ' of ' + v.par + ')');
    T.expect(!/healthy system reads|should (read|show|be)/i.test(tray(T)), j.id + ': nothing on the bench says what a reading should be');
    fix(T, c.b, c.p, c.mode);
    T.sane(j.id + ' result');
    T.expect(/class="stamp proven[^"]*">Proven</.test(T.html()) && /aria-label="3 of 3 stars"/.test(T.html()), j.id + ': the par line and the right fix are stamped Proven with three stars');
    const rec = (T.saved().x.signal.jobs || {})[j.id];
    T.expect(rec && rec.verdict === 'proven' && rec.stars === 3 && rec.total === spent && rec.par === v.par, j.id + ': the result is recorded with the service jobs');
    T.expect(/It sits in PC/.test(T.html()) && /class="sig-bill"/.test(T.html()) && /The shortest sure way to solve this job/.test(T.html()), j.id + ': the result says where the fault sat, shows the bill and the perfect line');
    T.expect(/sig-culprit fixed/.test(T.html()), j.id + ': the board marks the culprit, or the unit that leads to it');
    // After the job every board can be looked at, opened or not.
    T.click('tree-go', { b: 2 });
    T.expect(here(T) === 'Power stage', j.id + ': once the job is over, any board can be looked at');
    T.sane(j.id + ' looking at the power stage');
    T.click('tree-go', { b: 0 });
    if (c.b !== 0) {
      T.expect(/data-act="tree-show"/.test(T.html()), j.id + ': away from the culprit, the result offers to show it');
      T.click('tree-show');
      T.expect(here(T) === NAMES[c.b], j.id + ': and goes to its board');
    }
    T.click('go', { to: 'jobs-pc' });
    T.expect(new RegExp('data-id="' + j.id + '"[\\s\\S]{0,400}?class="stars"').test(T.html()), j.id + ': the list shows its stars');
  }
  console.log('  four PC jobs proven along their par lines');
}

{
  // Hints, a wrong fix, the fault modes, and a fix that is only cancelled by closing.
  const T = boot({ hash: '#jobs-pc' }), j = job('pc-restart'), v = L.validate(j.tree, 200000), c = L.culprit(v.T);
  open(T, j.id);
  T.click('tree-hint');
  T.expect(hud(T).tests === 1 && /class="tip">Hint: /.test(tray(T)) && /class="[^"]*\bsel\b/.test(T.html()), 'a hint costs a test, picks the point and says what to do there');
  T.sane('hint');
  // Fixing: the mode list, then the confirm; closing never commits.
  pick(T, 'p7'); T.click('tree-fix');
  T.expect(/class="fit-sheet sig-fix-sheet" data-dismissible="tree-fix-no"/.test(T.html()) && /class="sig-modes"/.test(fixSheet(T)), 'Fix asks what is wrong with the part, in a sheet');
  const modes = [...fixSheet(T).matchAll(/data-act="tree-mode" data-mode="(\d+)"/g)].map(m => +m[1]);
  T.expect(modes.length >= 2 && modes.join() === S.modesFor('buffer', { modes2: 0, parts: [] }).join(), 'with the fault modes of that kind of part');
  for (const how of ['x', 'outside', 'Escape']) {
    if (!/data-act="tree-fix-yes"/.test(fixSheet(T))) { pick(T, 'p7'); T.click('tree-fix'); T.click('tree-mode', { mode: modes[0] }); }
    else T.click('tree-mode', { mode: modes[0] });
    T.expect(/class="confirm"/.test(fixSheet(T)) && /data-act="tree-fix-yes"/.test(fixSheet(T)), 'the fix asks to confirm (' + how + ')');
    if (how === 'x') T.click('tree-fix-no'); else if (how === 'outside') outside(T); else T.key('Escape');
    T.expect(hud(T).wrong === 0 && !/class="stamp/.test(T.html()) && !/data-act="tree-fix-yes"/.test(T.html()), 'closing by ' + how + ' cancels the fix: nothing is committed');
  }
  // A wrong fix.
  fix(T, 0, 7, modes[0]);
  T.expect(hud(T).wrong === 1 && !/class="stamp/.test(T.html()), 'fixing a healthy part is a wrong fix, and the job goes on');
  // Three wrong fixes end it.
  fix(T, 0, 8, S.modesFor('wire', { modes2: 0, parts: [] })[0]);
  fix(T, 0, 9, S.modesFor('wire', { modes2: 0, parts: [] })[0]);
  T.sane('out of spares');
  T.expect(/class="stamp bust[^"]*">Out of spares</.test(T.html()) && /VRM|Capacitors/.test(T.html()), 'three wrong fixes end the job, and the result says what was broken');
  T.expect(!/data-act="tree-sel"/.test(T.html()) && /data-act="tree-again"/.test(T.html()), 'the board can no longer be worked on, and the job can be run again');
  T.click('tree-again'); T.key('Escape');
  T.expect(hud(T).tests === 0 && hud(T).wrong === 0 && here(T) === 'PC', 'Run it again starts the job fresh');

  // Swapping a unit: the confirm closes three ways without swapping; the swap itself fixes it without an answer.
  for (const how of ['x', 'outside', 'Escape']) {
    pick(T, 'p3'); T.click('tree-swap');
    T.expect(/class="confirm" data-dismissible="tree-swap-no"/.test(tray(T)) && /counts as 4 tests/.test(tray(T)), 'swapping the unit asks first, and says what it costs (' + how + ')');
    if (how === 'x') T.click('tree-swap-no'); else if (how === 'outside') outside(T); else T.key('Escape');
    T.expect(!/class="stamp/.test(T.html()) && !/data-act="tree-swap-yes"/.test(T.html()) && bill(T) === 0, 'closing by ' + how + ' swaps nothing');
  }
  pick(T, 'p3'); T.click('tree-swap'); T.click('tree-swap-yes');
  T.sane('swapped');
  T.expect(/class="stamp hunch[^"]*">Unit swapped</.test(T.html()) && /the swap counts as 4 tests/.test(T.html()), 'swapping the unit that holds the fault repairs it, at the price of four tests');
  const rec = T.saved().x.signal.jobs[j.id];
  T.expect(rec && rec.verdict === 'repaired' && rec.stars === 1 && rec.total === 4, 'and it is recorded as a swap, one star');
  T.expect(hud(T).tests === rec.total, 'the count at the top agrees with the total once the swap has ended the job');
  T.expect(c.b === 2, 'the fault was two levels down, inside the unit swapped');
}

{
  // The manual: a page per board, readable before a board is opened; and Coach.
  const T = boot({ hash: '#jobs-pc' }), j = job('pc-picture');
  open(T, j.id);
  T.click('tree-manual');
  T.sane('manual');
  T.expect(/aria-label="Service manual" data-dismissible="tree-drawer-close"/.test(T.html()) && (T.html().match(/data-act="tree-man" data-b="\d"[^>]*>(PC|Motherboard|Power stage)</g) || []).length >= 3, 'the manual opens with a page for every board');
  T.expect(/<h3>Test point table<\/h3>/.test(T.html()) && /<h3>Units on this board<\/h3>/.test(T.html()) && /<h3>Part reference<\/h3>/.test(T.html()) && /Power supply: turns wall power/.test(T.html()), 'the top page has the units, the part reference with the authored lines, and the test point table');
  T.click('tree-man', { b: 2 });
  T.expect(/class="eyebrow">PC › Motherboard › Power stage</.test(T.html()) && /VRM: the voltage regulator/.test(T.html()) && /comes from Motherboard|comes from PSU in on Motherboard/.test(T.html()), 'the page of a board not opened yet can be read: what it is, its parts, what comes in');
  T.expect(here(T) === 'PC' && hud(T).tests === 0, 'reading the manual moves nothing and costs nothing');
  for (const how of ['x', 'outside', 'Escape']) {
    if (!/aria-label="Service manual"/.test(T.html())) T.click('tree-manual');
    if (how === 'x') T.click('tree-drawer-close'); else if (how === 'outside') outside(T); else T.key('Escape');
    T.expect(!/aria-label="Service manual"/.test(T.html()) && here(T) === 'PC', 'the manual closes by ' + how);
  }
  // Bench against manual: the tray never says what a point should read; the manual does.
  pick(T, 'p4'); T.click('tree-scope');
  T.expect(/<span class="chip">Port<\/span><span class="chip">Motherboard<\/span>/.test(tray(T)) && /One output of Motherboard: what Firmware inside it gives/.test(tray(T)), 'a port says which unit it belongs to and what is behind it');
  T.expect(/Your scope reads/.test(tray(T)) && /What this tells you/.test(tray(T)) && !/healthy|should/i.test(tray(T)), 'the tray gives the reading and what it means, never what it should be');
  // About this part.
  pick(T, 'p7'); T.click('tree-info');
  T.expect(/class="sig-info" aria-label="About CPU"/.test(tray(T)) && /In this system/.test(tray(T)) && /How it can fail/.test(tray(T)) && /is in the manual/.test(tray(T)), 'About explains the part and points to the manual for its healthy reading');
  T.click('tree-info');
  // Coach.
  T.expect(!/class="sig-hyps"/.test(T.html()), 'without Coach the count of hypotheses is not shown');
  T.change('tree-coach', { checked: true });
  T.sane('coach');
  T.expect(/class="sig-hyps"><b>\d+<\/b>/.test(T.html()) && /sig-cleared/.test(T.html()) && /With Coach: a healthy system reads/.test((pick(T, 'p4'), tray(T))), 'Coach shows the hypotheses left, dims what is cleared, and adds the healthy reading at measured points');
  T.expect(/<g class="[^"]*sig-cleared[^>]*aria-label="[^"]*, (ruled out|crossed off)"/.test(T.html()), 'a dimmed part says so in its label too, not by dimming alone');
  T.click('tree-drawer', { d: 'map' });
  // Read in the map drawer only: the board behind it has the class sig-cleared on its dimmed parts.
  T.expect(/class="sig-drawer tree-mapdrawer"[\s\S]*<span class="chip">(suspects inside|cleared)<\/span>/.test(T.html()), 'with Coach the map says where suspects are left');
  T.key('Escape');
  T.click('tree-drawer', { d: 'log' });
  T.expect(/class="log sig-log" data-dismissible="tree-drawer-close"/.test(T.html()) && /Possible causes \d+ → \d+/.test(T.html()), 'the log lists each step, and with Coach how far it cut the hypotheses');
  T.key('Escape');
}

{
  // The keys: arrows, M, S, I, U, X, H; a held key spends nothing.
  const T = boot({ hash: '#jobs-pc' });
  open(T, 'pc-hot');
  T.key('ArrowRight');
  T.expect(/class="[^"]*\bsel\b[^"]*" data-act="tree-sel" data-s="p0"/.test(T.html()), 'an arrow key picks the first part');
  T.key('ArrowRight');
  T.expect(/class="[^"]*\bsel\b[^"]*" data-act="tree-sel" data-s="p1"/.test(T.html()), 'and moves along the board');
  T.key('m');
  T.expect(hud(T).tests === 1, 'M uses the meter');
  T.key('m', { repeat: true }); T.key('s', { repeat: true });
  T.expect(hud(T).tests === 1, 'a held key spends nothing');
  T.key('s');
  T.expect(hud(T).tests === 3, 'S uses the scope');
  T.click('tree-sel', { s: 'p3' });
  T.key('i');
  T.expect(here(T) === 'Motherboard' && hud(T).tests === 4, 'I looks inside the picked unit');
  T.key('u');
  T.expect(here(T) === 'PC' && hud(T).tests === 4, 'U goes up, for free');
  T.click('tree-sel', { s: 'p7' });
  T.key('x');
  T.expect(/class="sig-modes"/.test(fixSheet(T)), 'X opens the fix');
  T.key('Escape');
  T.key('h');
  T.expect(hud(T).tests === 5 && /class="tip">Hint: /.test(tray(T)), 'H buys a hint');
  T.sane('keys');
}

const PEEK = 'window.__peek = { tree: function () { return app.tree; }, toast: function () { return String(app.toast || ""); } };';

{
  // Keys under a panel: a letter or an arrow pressed while the manual, the map, the suspects or the fix sheet is open,
  // or while the swap question waits, spends nothing, moves nothing and closes nothing.
  const T = boot({ hash: '#jobs-pc', ext: PEEK }), g = () => T.sandbox.__peek.tree(), said = () => T.sandbox.__peek.toast();
  open(T, 'pc-hot');
  T.key('ArrowRight'); T.key('ArrowRight');
  T.expect(g().sel === 'p1' && hud(T).tests === 0, 'a part is picked and nothing is spent yet');
  T.click('tree-manual');
  T.key('m'); T.key('ArrowRight');
  T.expect(hud(T).tests === 0 && g().sel === 'p1' && /aria-label="Service manual"/.test(T.html()), 'under the manual, M and an arrow spend nothing, move nothing and leave it open');
  T.expect(said().indexOf('Close the panel first.') >= 0, 'and the player is told why: ' + said());
  T.click('tree-drawer', { d: 'map' });
  T.key('s'); T.key('ArrowRight');
  T.expect(hud(T).tests === 0 && g().sel === 'p1' && /aria-label="Map"/.test(T.html()), 'the same under the map');
  T.click('tree-drawer', { d: 'sus' });
  T.key('m'); T.key('ArrowRight');
  T.expect(hud(T).tests === 0 && g().sel === 'p1' && g().drawer === 'sus', 'and under the suspects');
  T.click('tree-drawer-close');
  T.click('tree-sel', { s: 'p7' }); T.key('x');
  T.expect(/class="sig-modes"/.test(fixSheet(T)), 'the fix sheet is open');
  T.key('m'); T.key('h'); T.key('ArrowLeft');
  T.expect(hud(T).tests === 0 && g().sel === 'p7' && g().fixing === true && /class="sig-modes"/.test(fixSheet(T)), 'under the fix sheet, M, H and an arrow spend nothing and the sheet stays on its part');
  T.click('tree-fix-no');
  pick(T, 'p3'); T.click('tree-swap');
  T.expect(/data-act="tree-swap-yes"/.test(tray(T)), 'the swap question is open');
  T.key('h'); T.key('i'); T.key('u');
  T.expect(hud(T).tests === 0 && here(T) === 'PC' && /data-act="tree-swap-yes"/.test(tray(T)), 'while the swap question waits, H, I and U spend nothing and the question stays');
  T.expect(said().indexOf('Answer the question first.') >= 0, 'and the player is told to answer it: ' + said());
  T.click('tree-swap-no');
  T.key('h');
  T.expect(hud(T).tests === 1, 'with nothing open the keys work again');
  T.sane('keys under panels');
}

{
  // Keys on the result: a digit answers the customer only with nothing over the question, and N opens the next job
  // only with nothing over the result. Played on the first PC job that asks.
  let T = null, asked = false;
  for (const j of pc.jobs) {
    T = boot({ hash: '#jobs-pc', explain: 'manual', ext: PEEK });
    const v = L.validate(j.tree, 200000), c = L.culprit(v.T), g = () => T.sandbox.__peek.tree();
    open(T, j.id);
    v.line.forEach(a => play(T, a));
    fix(T, c.b, c.p, c.mode);
    if (!T.asking()) continue;
    asked = true;
    T.click('tree-manual'); T.key('1');
    T.expect(T.asking() && g().manual === true, j.id + ': a digit pressed under the manual answers nothing');
    T.click('tree-drawer', { d: 'map' }); T.key('1');
    T.expect(T.asking() && g().drawer === 'map', j.id + ': nor under the map');
    T.click('tree-drawer', { d: 'log' }); T.key('1');
    T.expect(T.asking() && g().drawer === 'log', j.id + ': nor under the bench log');
    T.click('tree-drawer-close'); T.key('1');
    T.expect(!T.asking() && g().job.id === j.id, j.id + ': with nothing over it, 1 answers the question');
    T.click('tree-details'); T.key('n');
    T.expect(g().job.id === j.id && g().details === true && /class="stamp /.test(T.html()), j.id + ': N under Details starts nothing');
    T.click('tree-details-close');
    T.click('tree-manual'); T.key('n');
    T.expect(g().job.id === j.id && g().manual === true, j.id + ': nor under the manual');
    T.click('tree-drawer', { d: 'map' }); T.key('n');
    T.expect(g().job.id === j.id && g().drawer === 'map', j.id + ': nor under the map');
    T.click('tree-drawer-close'); T.key('n');
    T.expect(g().job.id !== j.id && here(T) === 'PC' && !/class="stamp /.test(T.html()), j.id + ': with nothing over the result, N opens the next job');
    break;
  }
  T.expect(asked, 'a PC job asks the customer\'s question');
}

{
  // Played twice: a worse second result takes nothing away, and Run it again is marked as a job played again.
  const j = job('pc-restart'), v = L.validate(j.tree, 200000), c = L.culprit(v.T);
  const T = boot({ hash: '#jobs-pc', ext: PEEK }), g = () => T.sandbox.__peek.tree();
  open(T, j.id);
  v.line.forEach(a => play(T, a));
  fix(T, c.b, c.p, c.mode);
  const first = T.saved().x.signal.jobs[j.id], log1 = (T.saved().log || []).filter(x => x && x.k === 'service');
  T.expect(first && first.verdict === 'proven' && first.stars === 3, 'the first play is a proof with three stars');
  T.expect(log1.length === 1 && log1[0].id === j.id && log1[0].p === 1 && log1[0].st === 3 && log1[0].co === 0, 'logged as a proof without Coach');
  T.expect(!!((T.saved().x.train || {}).clean || {})[j.id], 'and it counts as a clean proof on the training record');
  T.click('tree-again'); T.key('Escape');
  T.expect(g().src.again === true && g().src.id === j.id && hud(T).tests === 0, 'Run it again starts the same job, marked as played again');
  pick(T, 'p3'); T.click('tree-swap'); T.click('tree-swap-yes');
  T.expect(/class="stamp hunch[^"]*">Unit swapped</.test(T.html()), 'the second play ends with the unit swapped');
  const rec = T.saved().x.signal.jobs[j.id], log2 = (T.saved().log || []).filter(x => x && x.k === 'service');
  T.expect(rec.verdict === 'proven' && rec.stars === 3 && rec.total === first.total, 'the proof and its three stars stay on the record: nothing earned is taken away');
  T.expect(log2.length === 2 && log2[1].p === 0 && log2[1].st === 1, 'and the swap is logged as it went');

  // With Coach on, the proof is logged as coached and is not a clean proof.
  const C = boot({ hash: '#jobs-pc' });
  open(C, j.id);
  C.change('tree-coach', { checked: true });
  v.line.forEach(a => play(C, a));
  fix(C, c.b, c.p, c.mode);
  const cl = (C.saved().log || []).filter(x => x && x.k === 'service');
  C.expect(/class="stamp proven/.test(C.html()) && cl.length === 1 && cl[0].id === j.id && cl[0].p === 1 && cl[0].co === 1, 'a deep system proven with Coach on is logged as coached');
  C.expect(!((C.saved().x.train || {}).clean || {})[j.id], 'so it is not a clean proof on the training record');
}

{
  // A deep system with no flat rig (as a whole car will be): listed, opened and played from its tree alone.
  const tree = JSON.stringify(job('pc-hot').tree);
  const T = boot({ hash: '#service', ext: 'window.KaputSignalContent.addSet({ id: "zz", title: "Tree only", blurb: "", jobs: [{ id: "zz-1", skin: "electric", scene: "A test.", tree: ' + tree + ' }] });' });
  T.sane('service list with a tree-only job');
  T.expect(/data-to="jobs-zz"/.test(T.html()), 'its trade has a tile on the service list');
  T.hash('#jobs-zz');
  T.sane('the trade page with a tree-only job');
  T.expect(/data-set="zz" data-id="zz-1"><span class="row-title">Slow and hot<\/span>/.test(T.html()) && /3 levels/.test(T.html()), 'a system with no flat rig is listed from its tree: title and levels');
  T.click('sig-job', { set: 'zz', id: 'zz-1' });
  T.expect(/^wrap screen-treeplay( |$)/.test(T.els.app.className) && here(T) === 'PC', 'and it opens on the level screen');
  T.key('Escape');
  const v = L.validate(JSON.parse(tree), 200000), c = L.culprit(v.T);
  v.line.forEach(a => play(T, a));
  fix(T, c.b, c.p, c.mode);
  T.expect(/class="stamp proven/.test(T.html()) && T.saved().x.signal.jobs['zz-1'].verdict === 'proven', 'it plays to Proven and is recorded');
  T.click('tree-leave');
  T.expect(T.els.app.className.indexOf('screen-jobs-zz') >= 0, 'Leave goes back to the list it came from');
  // With no job on the bench, #treeplay shows the list instead of an empty screen.
  T.hash('#treeplay');
  T.sane('treeplay with no job');
  T.expect(!/<h1>Service jobs<\/h1>/.test(T.html()) && /aria-current="page"[^>]*>[\s\S]{0,400}?Play/.test(T.html()), '#treeplay with no job open (a reload) opens Play, not the old list');
  T.done('tree');
}
