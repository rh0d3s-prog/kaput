/* v98: the shop hand (src/ext/z-hand.js). A bubble that asks after a while with nothing done, one sheet with a
   thought on method and the helps the game already has, a medal, a setting. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const store = x => ({ 'kaput.v1': JSON.stringify({ sound: false, x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x || {}) }) });
const EXT = 'window.__r = { sig: function () { return app.sig; }, tree: function () { return app.tree; }, screen: function () { return app.screen; }, hand: function () { return app.hand; }, skew: function (ms) { HD_SKEW += ms; } };';
const jb = SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === 'g-crank'), null), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
const bub = T => /class="hd-bub/.test(T.html());
const sheet = T => /data-dismissible="hd-close"/.test(T.html());
const idle = (T, ms) => { T.sandbox.__r.skew(ms); T.runTimers(); T.runTimers(); };
const outside = T => T.handlers.click({ target: { closest: () => null } });
const start = T => { T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.click('sig-drawer', { d: 'brief' }); };
const sel = T => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
const pick = (T, s) => { if (sel(T) !== s) T.click('sig-sel', { s }); };
function solve(T) {
  v.line.forEach(a => { pick(T, 'p' + a.p); T.click('sig-' + a.k); });
  pick(T, 'p' + cul.p); T.click('sig-fix'); T.click('sig-mode', { mode: cul.mode }); T.click('sig-fix-yes'); T.runTimers();
  let guard = 0;
  while (T.asking() && guard++ < 6) { T.explain(true); T.runTimers(); }
}

/* ---------- the bubble: only after a while, gone when the player acts, three a job at most ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T);
  const g = () => T.sandbox.__r.sig();
  T.expect(g() && !g().drawer && !bub(T), 'a job just opened: no bubble');
  T.runTimers(); T.runTimers();
  T.expect(!bub(T), 'timers alone do not bring it: time has to pass');
  idle(T, 20000);
  T.expect(!bub(T), 'twenty seconds: not yet');
  idle(T, 21000);
  T.expect(bub(T) && /data-act="hd-open"/.test(T.html()) && />Need a hand\?</.test(T.html()), 'forty seconds with nothing done: the bubble asks');
  T.expect(!sheet(T) && g().G.steps.length === 0, 'the bubble opens nothing and does nothing by itself');
  T.sane('bench with the bubble');
  T.click('sig-sel', { s: 'p0' });
  T.expect(!bub(T), 'picking a part sends it away');
  idle(T, 41000);
  T.expect(bub(T) && /Still stuck\?/.test(T.html()) && /hd-up/.test(T.html()), 'idle again: it asks a second time, out of the part panel’s way');
  T.click('hd-no');
  T.expect(!bub(T) && g().hdJ.no === 1, 'No thanks closes it');
  idle(T, 41000);
  T.expect(!bub(T), 'after a no the wait is twice as long');
  idle(T, 41000);
  T.expect(bub(T), 'and then it asks a third time');
  T.click('hd-no'); idle(T, 900000);
  T.expect(!bub(T) && g().hdJ.n === 3, 'three offers a job, no more');
  T.expect(T.saved().x.hand === undefined, 'nothing is saved by being asked');
}

/* ---------- the sheet: a thought and the game's own helps; closes three ways and changes nothing ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T); idle(T, 41000);
  const g = () => T.sandbox.__r.sig(), same = () => g().G.steps.length === 0 && !g().coach && !g().coached && !g().manual && !g().drawer && !(g().G.hints > 0);
  T.click('hd-open');
  let h = T.html();
  T.expect(sheet(T) && !bub(T), 'the bubble opens the sheet and goes');
  T.expect(/class="hd-say">Start with the thing the customer says is wrong/.test(h), 'no readings yet: where to start');
  const ks = [...h.matchAll(/data-act="hd-do" data-k="([a-z]+)"/g)].map(m => m[1]);
  T.expect(ks.join(',') === 'brief,manual,coach,hint,quiet,off', 'the helps the game already has, then the two ways to be left alone: ' + ks.join(','));
  T.expect(/Costs 1 test and ends a clean run/.test(h) && /will not add to a clean run/.test(h) && (h.match(/<span>Free<\/span>/g) || []).length === 2, 'each help says what it costs');
  const say = /class="hd-say">([^<]*)</.exec(h)[1];
  T.expect(g().rig.parts.every(p => !say.includes(p.n)), 'the thought names no part');
  T.sane('the helper sheet');
  T.click('hd-close'); T.expect(!sheet(T) && same(), 'the x closes it, nothing changed');
  // keyDown marks a handled key as a browser does: the Escape that closed the sheet must not also leave the job
  // (with the plain key() it did, and every check after it ran on the job list, with no sheet to test).
  idle(T, 41000); T.click('hd-open'); T.expect(sheet(T), 'open again');
  T.keyDown('Escape'); T.expect(!sheet(T) && same() && T.sandbox.__r.screen() === 'sigplay', 'Escape closes it, nothing changed, and the job stays open');
  idle(T, 41000); T.click('hd-open'); T.expect(sheet(T), 'and again');
  outside(T); T.expect(!sheet(T) && same() && T.sandbox.__r.screen() === 'sigplay', 'a click outside closes it, nothing changed');
  for (const bad of ['__proto__', 'constructor', 'zzz', '']) {
    g().hdJ.n = 0; idle(T, 400000); T.click('hd-open'); T.click('hd-do', { k: bad });
    T.expect(!sheet(T) && same(), 'a help that is not one only closes the sheet: ' + JSON.stringify(bad));
  }
  T.click('hd-do', { k: 'hint' });
  T.expect(same(), 'a help asked for with the sheet closed does nothing');
}

/* ---------- each help does what the game's own button does ---------- */
function opened(k) {
  const T = boot({ ext: EXT, store: store() });
  start(T); idle(T, 41000); T.click('hd-open'); T.click('hd-do', { k });
  return T;
}
{
  let T = opened('brief'), g = T.sandbox.__r.sig();
  T.expect(g.drawer === 'brief' && !sheet(T), 'Read the briefing again opens the briefing');
  T = opened('manual'); g = T.sandbox.__r.sig();
  T.expect(g.manual && !sheet(T), 'Open the manual opens the manual');
  T = opened('coach'); g = T.sandbox.__r.sig();
  T.expect(g.coach && g.coached && !sheet(T), 'Turn on the Coach turns it on, and the job is marked coached');
  idle(T, 41000); T.click('hd-open');
  T.expect(sheet(T) && !/data-k="coach"/.test(T.html()), 'with the Coach on, the sheet no longer offers it');
  T = opened('hint'); g = T.sandbox.__r.sig();
  T.expect(g.G.hints === 1 && !sheet(T), 'Show the best next step is the hint, at its usual cost');
  T = opened('quiet'); g = T.sandbox.__r.sig();
  idle(T, 900000);
  T.expect(g.hdJ.mute === 1 && !bub(T) && T.saved().x.hand === undefined, 'Not on this job: no more offers here, nothing saved');
  T = opened('off');
  T.expect(T.saved().x.hand.off === 1, 'Stop offering is saved');
  idle(T, 900000);
  T.expect(!bub(T), 'and it stops');
  T.hash('#settings');
  T.expect(/data-act="hd-toggle" aria-pressed="false">Off</.test(T.html()), 'Settings shows it off');
  T.sane('settings with the helper row');
  T.click('hd-toggle');
  T.expect(T.saved().x.hand.off === 0 && /data-act="hd-toggle" aria-pressed="true">On</.test(T.html()), 'and turns it back on');
}

/* ---------- the thought follows the job; sooner after two wrong fixes ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T);
  const g = () => T.sandbox.__r.sig(), a = v.line[0];
  pick(T, 'p' + a.p); T.click('sig-' + a.k); T.click('sig-unsel');
  idle(T, 41000); T.click('hd-open');
  T.expect(/class="hd-say">Look for the join/.test(T.html()), 'with a reading taken: look for the join');
  T.click('hd-close');
  // Parts that can be replaced in vain: not the fault, and not one whose replacement brings a comeback. A part
  // replaced once has no fix sheet any more, so the second wrong fix is made on another part.
  const spare = g().rig.parts.map((p, i) => i).filter(i => i !== cul.p && S.canFix(g().G, i) && !((v.C.killP >> i) & 1) && S.modesFor(g().rig.parts[i].t, g().rig, S.mainIns(g().rig.parts[i])).length > 0);
  const wrongPart = spare[0];
  const wrong = i => { pick(T, 'p' + i); T.click('sig-fix'); const m = /data-act="sig-mode" data-mode="(\d+)"/.exec(T.html()); if (m) T.click('sig-mode', { mode: m[1] }); T.click('sig-fix-yes'); T.runTimers(); if (sel(T)) T.click('sig-unsel'); };
  T.expect(spare.length >= 2, 'the job has two parts to replace in vain: ' + spare.length);
  wrong(wrongPart);
  T.expect(g().G.wrong === 1, 'a wrong fix was made');
  g().hdJ.n = 0; idle(T, 41000); T.click('hd-open');
  T.expect(/class="hd-say">A fix that changed nothing/.test(T.html()), 'after a wrong fix: what it told you');
  T.click('hd-close');
  wrong(wrongPart);
  T.expect(g().G.wrong === 1, 'the same part cannot be replaced in vain twice');
  wrong(spare[1]);
  T.expect(g().G.wrong === 2 && !g().G.failed && !g().G.solved, 'a second wrong fix, on another part, and the job is still open');
  g().hdJ.n = 0; g().hdJ.no = 0;
  idle(T, 11000);
  T.expect(!bub(T), 'two wrong fixes, eleven seconds: not yet');
  idle(T, 2000);
  T.expect(bub(T) && /Two wrong fixes\. Need a hand\?/.test(T.html()), 'two wrong fixes: it asks after twelve seconds');
}

/* ---------- the bench's keys are held while the sheet is open ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T);
  const g = () => T.sandbox.__r.sig(), a = v.line[0], at = 'p' + a.p;
  pick(T, at); T.click('hd-open');
  T.expect(sheet(T) && sel(T) === at && (a.k === 'meter' || a.k === 'scope'), 'the sheet is open over a picked part that can be measured');
  const held = ['h', 'H', 'm', 's', 'x', 'f', 'o', '1', 'ArrowRight', 'ArrowDown'].map(k => T.keyDown(k));
  T.expect(g().G.steps.length === 0 && !(g().G.hints > 0) && !g().fixing && sel(T) === at && sheet(T), 'H, M, S, X, F, O, a digit and the arrows do nothing to the job under the sheet');
  T.expect(held.every(e => e.defaultPrevented === true), 'each is marked handled before the bench hears it');
  const ctrl = T.keyDown('h', { ctrlKey: true });
  T.expect(!ctrl.defaultPrevented && !(g().G.hints > 0) && sheet(T), 'a key with Ctrl is left to the browser');
  T.click('hd-close');
  const after = T.keyDown(a.k === 'scope' ? 's' : 'm');
  T.expect(!sheet(T) && g().G.steps.length === 1 && g().G.steps[0].k === a.k && after.defaultPrevented === true, 'with the sheet closed the same key takes the reading, as before');
}

/* ---------- what a help costs follows the job; the sheet stays with the visit it was opened in ---------- */
{
  const T = boot({ ext: EXT, store: store({ signal: { jobs: { 'g-crank': { verdict: 'proven', stars: 3, total: 2, par: 2 } } } }) });
  start(T); T.click('hd-open');
  const h = T.html(), from = Math.max(0, h.indexOf('data-dismissible="hd-close"')), tail = h.slice(from, h.indexOf('</section>', from));   // the sheet alone
  T.expect(sheet(T) && /data-k="coach"/.test(tail) && /data-k="hint"/.test(tail), 'a job proven before: the sheet opens with the same helps');
  T.expect(/<span>Dims what your readings rule out\.<\/span>/.test(tail) && /<span>A hint\. Costs 1 test\.<\/span>/.test(tail) && !/clean run/.test(tail), 'the clean run is not at stake there, and the sheet does not say it is');
  T.sane('the helper sheet, job proven before');
  const U = boot({ ext: EXT, store: store() });
  start(U); U.click('hd-open');
  const g0 = U.sandbox.__r.sig();
  U.expect(sheet(U) && U.sandbox.__r.hand().open === true, 'the sheet is open on a job');
  U.click('go', { to: 'home' });                               // by the tab bar: the job stays on the bench
  U.expect(U.sandbox.__r.screen() === 'home' && U.sandbox.__r.sig() === g0 && !sheet(U) && U.sandbox.__r.hand().open === false, 'away from the job the sheet is closed');
  U.click('sig-back');
  U.expect(U.sandbox.__r.screen() === 'sigplay' && U.sandbox.__r.sig() === g0 && !sheet(U), 'and it does not come up unasked when the player goes back to the job');
  U.expect(g0.G.steps.length === 0 && !(g0.G.hints > 0) && !g0.coached, 'nothing was bought on the way');
}

/* ---------- where it stays away ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  T.click('acad-lesson', { i: 2 }); T.click('sig-drawer-close');
  idle(T, 900000);
  T.expect(T.sandbox.__r.screen() === 'sigplay' && !bub(T), 'a lesson has its guide: no helper');
  const U = boot({ ext: EXT, store: store() });
  start(U); U.click('sig-manual'); idle(U, 900000);
  U.expect(!bub(U), 'not while the manual is open');
  U.click('sig-manual'); U.click('sig-drawer', { d: 'log' }); idle(U, 900000);
  U.expect(!bub(U), 'not while a drawer is open');
  U.click('sig-drawer-close');
  solve(U); idle(U, 900000);
  U.expect(U.sandbox.__r.sig().G.solved && !bub(U), 'not on a finished job');
  const W = boot({ ext: EXT + '\nHD_FORCE = \'off\';', store: store() });
  start(W); idle(W, 900000);
  W.expect(!bub(W), 'HD_FORCE off turns it off');
}

/* ---------- the medal ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T); idle(T, 41000);
  T.expect(bub(T), 'offered');
  solve(T);
  const A = T.saved().x.ach;
  T.expect(T.sandbox.__r.sig().G.solved && A && A.n.own === 1 && A.got['worked-it-out'], 'proved after the offer with no hint and no Coach: Worked it out');
  const U = boot({ ext: EXT, store: store() });
  start(U); solve(U);
  U.expect(!((U.saved().x.ach || { n: {} }).n.own), 'never offered: no medal');
  const W = boot({ ext: EXT, store: store() });
  start(W); idle(W, 41000); W.click('hd-open'); W.click('hd-do', { k: 'coach' }); solve(W);
  W.expect(W.sandbox.__r.sig().G.solved && !((W.saved().x.ach || { n: {} }).n.own), 'with the Coach: no medal');
  W.hash('#achievements');
  W.sane('achievements with the new medal');
}

/* ---------- Play: points at the big card, once ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  T.expect(T.sandbox.__r.screen() === 'home' && !bub(T), 'Play, just opened: no bubble');
  idle(T, 31000);
  T.expect(bub(T) && /data-act="hd-go"/.test(T.html()) && /Not sure what to play\? Start here\./.test(T.html()), 'half a minute on Play: it points at the next job');
  T.sane('Play with the bubble');
  T.click('hd-no'); idle(T, 900000);
  T.expect(!bub(T), 'a no on Play is a no for the visit');
  const U = boot({ ext: EXT, store: store() });
  idle(U, 31000);
  const lead = /<section class="pl-hero[\s\S]*?<button class="btn tool" data-act="([a-z-]+)"/.exec(U.html());
  U.click('hd-go');
  U.expect(lead && !bub(U) && (U.sandbox.__r.screen() !== 'home' || lead[1] === 'go'), 'tapping it presses the big card’s own button (' + (lead && lead[1]) + ')');
  U.sane('after the bubble’s tap');
  const W = boot({ ext: EXT, store: store() });
  W.click('pl-day'); idle(W, 900000);
  W.expect(!bub(W), 'not while a sheet is open on Play');
}

/* ---------- a deep system has it too ---------- */
{
  let found = null;
  SC.sets().forEach(s => s.jobs.forEach(j => { if (!found && j.tree) found = [s.id, j.id]; }));
  if (found) {
    const T = boot({ ext: EXT, store: store() });
    T.hash('#service'); T.click('sig-job', { set: found[0], id: found[1] });
    if (T.sandbox.__r.tree() && T.sandbox.__r.tree().drawer) T.click('tree-drawer-close');
    T.expect(T.sandbox.__r.screen() === 'treeplay', 'a deep system opened: ' + found.join('/'));
    idle(T, 41000);
    T.expect(bub(T), 'the bubble asks there too');
    T.click('hd-open');
    T.expect(sheet(T) && /built of units/.test(T.html()), 'with its own first thought');
    T.sane('deep system, helper sheet');
    T.click('hd-do', { k: 'manual' });
    T.expect(T.sandbox.__r.tree().manual && !sheet(T), 'its manual opens from the sheet');
  } else console.log('  (no deep system found to test)');
}

/* ---------- a promise holds when you leave the job and come back; a swap confirm is left alone ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T); idle(T, 41000); T.click('hd-open'); T.click('hd-do', { k: 'quiet' });
  T.click('sig-leave'); start(T);
  if (T.sandbox.__r.sig().drawer) T.click('sig-drawer-close');
  idle(T, 900000);
  T.expect(T.sandbox.__r.screen() === 'sigplay' && !bub(T), 'Not on this job still holds after leaving and coming back');
  const U = boot({ ext: EXT, store: store() });
  start(U); idle(U, 41000); U.click('hd-open');
  U.sandbox.__r.sig().G.failed = true; U.click('hd-do', { k: 'hint' });
  U.expect(!sheet(U) && !(U.sandbox.__r.sig().G.hints > 0), 'a job that ended under the sheet: the sheet goes and nothing is bought');
  const W = boot({ ext: EXT, store: store() });
  start(W); W.click('hd-close');
  W.sane('hd-close with no sheet');
  W.sandbox.__r.sig().swapArm = 0; idle(W, 900000);
  W.expect(!bub(W), 'not over a swap that is waiting for a yes');
}

/* ---------- damaged saved data ---------- */
for (const bad of ['x', 7, [], null, { off: '__proto__' }, { off: [] }, { __proto__: { off: 1 } }]) {
  const T = boot({ ext: EXT, store: store({ hand: bad }) });
  T.sane('Play with hand = ' + JSON.stringify(bad));
  start(T); idle(T, 41000);
  T.sane('bench with hand = ' + JSON.stringify(bad));
  T.hash('#settings'); T.sane('settings with hand = ' + JSON.stringify(bad));
}
require('./harness.js'); // keep the tally
boot({}).done('smoke-hand');
