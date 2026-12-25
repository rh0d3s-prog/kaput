/* v92 (src/ext/svc-resume.js, z-welcome.js): the shop daily and the Garage daily keep their try, Start over in the
   briefing, a bench that is behind another tab's is put down, cross-offs on a deep system come back, the hint just
   asked for comes back, and the welcome back sheet. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');

const EXT = 'window.__r = { sig: function () { return app.sig; }, tree: function () { return app.tree; }, key: todayKey, screen: function () { return app.screen; }, ' +
  'day: function (n) { return gdShift(todayKey(), n); }, can: function (g) { return rsDayCan(g, todayKey()); }, car: function () { return gdCache[todayKey()]; }, wb: function () { return app.wb; } };';
const store = x => ({ 'kaput.v1': JSON.stringify({ sound: false, x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const snap = G => JSON.stringify({ t: G.tests, w: G.wrong, met: G.met, sco: G.sco, H: G.H, cfg: G.cfg, n: G.steps.length, solved: !!G.solved, failed: !!G.failed, bill: G.bill ? G.bill.total : 0 });
function player(T) {
  const sel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  return a => {
    if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
    if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
    if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
    pick('p' + a.p); T.click('sig-' + a.k);
  };
}
const wrongOf = (g, cul) => {
  for (let p = 0; p < g.rig.parts.length; p++) {
    if (p === cul.p || !S.canFix(g.G, p)) continue;
    const modes = S.modesFor(g.rig.parts[p].t, g.rig, (g.rig.parts[p].i || []).length);
    if (modes.length) return { k: 'fix', p, mode: modes[0] };
  }
  return null;
};
// Play a wrong fix and all but the last step of the sure line; return what is needed to go on.
function partWay(T, R) {
  const v = S.validate(R.sig().rig, 400000), cul = S.culprit(v.C), doAct = player(T);
  T.click('sig-drawer', { d: 'brief' });
  const wf = wrongOf(R.sig(), cul);
  if (wf) doAct(wf);
  v.line.slice(0, Math.max(1, v.line.length - 1)).forEach(doAct);
  T.runTimers();
  return { v, cul, wf, rest: v.line.slice(Math.max(1, v.line.length - 1)).concat([{ k: 'fix', p: cul.p, mode: cul.mode }]) };
}

// ---- a shop's daily keeps its one try ----
{
  const T = boot({ ext: EXT, hash: '#home', store: store({}) }), R = T.sandbox.__r, gate = 'shpday-logic';
  T.click('shp-day', { shop: 'logic' }); T.runTimers();
  T.expect(R.sig() && R.sig().src.kind === 'shpday' && R.sig().src.practice === false, 'the shop daily opens as the real try');
  T.expect(T.saved().x.dlive2 && T.saved().x.dlive2[gate] && T.saved().x.dlive2[gate].key === R.key() && T.saved().x.dlive2[gate].acts.length === 0, 'and the try is written down at once');
  const P = partWay(T, R), was = snap(R.sig().G), kept = JSON.stringify(T.saved());
  T.expect(!R.sig().G.solved && !R.sig().G.failed && JSON.parse(kept).x.dlive2[gate].acts.length === R.sig().G.steps.length, 'under way: every step kept (' + R.sig().G.steps.length + ')');
  T.click('sig-leave');
  T.expect(R.can(gate) && /In progress/.test(T.html()), 'left: the shop page says the daily is in progress');
  T.sane('shop page, daily in progress');
  T.click('shp-day', { shop: 'logic' });
  T.expect(snap(R.sig().G) === was && R.sig().src.practice === false, 'opened again in the same visit: the same try');
  // A new page.
  const U = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': kept } }), RU = U.sandbox.__r, doU = player(U);
  U.expect(/In progress/.test(U.html()) && RU.can(gate), 'after a reload Play says so too');
  U.click('shp-day', { shop: 'logic' }); const said = toastText(U); U.runTimers();
  U.expect(snap(RU.sig().G) === was && RU.sig().src.practice === false && RU.sig().src.kind === 'shpday' && RU.sig().drawer === '', 'the try is rebuilt: same tests, same wrong fix, on the board');
  U.expect(/Back to today’s job, where you left it\./.test(said), 'and it says so: ' + said);
  U.expect(U.saved().x.dlive2 && U.saved().x.dlive2[gate] && JSON.stringify(U.saved().x.dlive2[gate].acts) === JSON.stringify(JSON.parse(kept).x.dlive2[gate].acts), 'picked up, the kept list is still the whole try');
  U.sane('shop daily, rebuilt');
  P.rest.forEach(doU); U.runTimers();
  let guard = 0;
  while (U.asking() && guard++ < 6) { const m = /data-act="(fr-[a-z-]+)"([^>]*)/.exec(U.html()); if (!m) break; const at = {}; (m[2].match(/data-([a-z]+)="([^"]*)"/g) || []).forEach(x => { const q = /data-([a-z]+)="([^"]*)"/.exec(x); at[q[1]] = q[2]; }); U.click(m[1], at); U.runTimers(); }
  const rec = U.saved().x.shpday && U.saved().x.shpday.logic && U.saved().x.shpday.logic[RU.key()];
  U.expect(RU.sig().G.solved && !!rec && (!P.wf || RU.sig().G.wrong === 1), 'finished: the day’s result is the real one, the wrong fix counted: ' + JSON.stringify(rec));
  U.click('sig-leave');
  U.expect(!(U.saved().x.dlive2 && U.saved().x.dlive2[gate]), 'and the kept try is gone');
  // The try spent with nothing kept (an old save, a damaged list): practice, as before.
  for (const bad of [undefined, null, 7, [], { [gate]: null }, { [gate]: { key: 'x', acts: [] } }, { [gate]: { key: RU.key(), acts: [{ k: 'fix', p: 999, mode: 0 }] } }, { '__proto__': { a: 1 }, 'evil<script>': { key: RU.key(), acts: [] } }]) {
    const k2 = JSON.parse(kept); if (bad === undefined) delete k2.x.dlive2; else k2.x.dlive2 = bad;
    const V = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(k2) } });
    V.click('shp-day', { shop: 'logic' }); V.runTimers();
    V.expect(V.sandbox.__r.sig() && V.sandbox.__r.sig().src.practice === true && V.sandbox.__r.sig().G.steps.length === 0, 'nothing usable kept: a practice run, clean: ' + JSON.stringify(bad === undefined ? 'none' : bad).slice(0, 60));
    V.sane('shop daily, damaged kept try');
  }
  // Yesterday's kept try is dropped.
  const old = JSON.parse(kept); old.x.dlive2[gate].key = RU.day(-1); old.x.dstart = {};
  const O = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(old) } });
  O.click('go', { to: 'you' }); O.click('go', { to: 'home' });
  O.click('shp-day', { shop: 'logic' });
  O.expect(O.sandbox.__r.sig().src.practice === false && O.sandbox.__r.sig().G.steps.length === 0, 'a try kept from another day is not picked up: today starts clean and real');
}

// ---- the Garage daily too ----
{
  const st = store({ shop: { id: 'auto' } });
  const T = boot({ ext: EXT, hash: '#garage-daily', store: st }), R = T.sandbox.__r;
  for (let i = 0; i < 40 && !R.car(); i++) T.runTimers();
  if (!R.car() || R.car().none) T.expect(!!R.car(), 'today’s car was built (none today: nothing to test)');
  else {
    T.click('go', { to: 'home' }); T.click('go', { to: 'garage-daily' });
    T.expect(/Take today’s car/.test(T.html()), 'the car waits');
    T.click('gd-play', { key: R.key() }); T.runTimers();
    T.expect(R.sig() && R.sig().src.kind === 'gdaily' && R.sig().src.practice === false, 'today’s car opens as the real try');
    const P = partWay(T, R), was = snap(R.sig().G), kept = JSON.stringify(T.saved());
    T.expect(JSON.parse(kept).x.dlive2 && JSON.parse(kept).x.dlive2.gdaily.acts.length === R.sig().G.steps.length, 'the car’s try is kept');
    const U = boot({ ext: EXT, hash: '#garage-daily', store: { 'kaput.v1': kept } }), RU = U.sandbox.__r;
    for (let i = 0; i < 40 && !RU.car(); i++) U.runTimers();
    U.click('go', { to: 'home' });
    U.expect(/In progress/.test(U.html()), 'Play shows the car in progress');
    U.click('go', { to: 'garage-daily' });
    U.expect(/Back to the job/.test(U.html()) && !/Take today’s car/.test(U.html()), 'the Garage daily page offers the way back');
    U.sane('garage daily, try kept');
    U.click('gd-play', { key: RU.key() }); U.runTimers();
    U.expect(snap(RU.sig().G) === was && RU.sig().src.practice === false, 'and the car is rebuilt as it was left');
    U.sane('garage daily, rebuilt');
    // A past day is practice, as ever, whatever is kept.
    U.click('sig-leave');
  }
}

// ---- Start over, from the briefing of a set job ----
{
  const SC = require('../src/signal-content.js');
  const fs = require('fs'), path = require('path');
  const dir = path.join(__dirname, '..', 'src', 'sigpacks');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
  const T = boot({ ext: EXT, store: store({}) }), R = T.sandbox.__r;
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.runTimers();
  T.expect(!T.has('rs-over'), 'nothing done yet: the briefing has no Start over');
  const P = partWay(T, R), was = snap(R.sig().G);
  T.expect(!T.has('rs-over'), 'not on the bench either, only in the briefing');
  T.click('sig-drawer', { d: 'brief' });
  T.expect(T.has('rs-over') && /Back to the bench/.test(T.html()), 'something done: the briefing offers Start over under its own button');
  T.sane('briefing with Start over');
  // The question closes three ways and changes nothing.
  T.click('rs-over');
  T.expect(T.has('rs-over-yes') && T.has('rs-over-no') && !/Back to the bench/.test(T.html()) && /counts as a job played again/.test(T.html()), 'asked first, the question in place of the button row');
  T.sane('Start over, asked');
  T.click('rs-over-no');
  T.expect(!T.has('rs-over-yes') && snap(R.sig().G) === was, 'Keep going: nothing changed');
  T.click('rs-over'); T.key('Escape');
  T.expect(R.sig().drawer === '' && snap(R.sig().G) === was && !R.sig().rsOver, 'Escape closes the briefing and starts nothing');
  T.click('sig-drawer', { d: 'brief' });
  T.expect(T.has('rs-over') && !T.has('rs-over-yes'), 'opened again, the question is not still armed');
  T.click('rs-over'); T.click('sig-drawer-close');
  T.expect(snap(R.sig().G) === was, 'the x closes it and starts nothing');
  T.click('rs-over-yes');
  T.expect(snap(R.sig().G) === was, 'yes without the question does nothing');
  T.click('sig-drawer', { d: 'brief' }); T.click('rs-over'); T.click('rs-over-yes'); const said = toastText(T); T.runTimers();
  const g = R.sig();
  T.expect(g.G.steps.length === 0 && g.G.wrong === 0 && g.src.again === true && g.src.id === 'g-crank' && R.screen() === 'sigplay', 'yes: a clean bench of the same job, marked as played again');
  T.expect(/played again/.test(said), 'and it says so: ' + said);
  const e = T.saved().x.blive && T.saved().x.blive['garage/g-crank'];
  T.expect(!!e && e.ag === 1 && e.acts.length === 0, 'the mark is kept with the bench, though nothing is done yet: ' + JSON.stringify(e));
  T.sane('started over');
  T.click('sig-leave'); T.click('sig-job', { set: 'garage', id: 'g-crank' });
  T.expect(R.sig().src.again === true && R.sig().G.steps.length === 0, 'left and opened again: still a job played again');
  const U = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(T.saved()) } });
  U.hash('#service'); U.click('sig-job', { set: 'garage', id: 'g-crank' });
  U.expect(U.sandbox.__r.sig().src.again === true && U.sandbox.__r.sig().drawer === 'brief', 'and after a reload, with the briefing open as on a first look');
  // Finished clean after a Start over: stars, and nothing on the clean run.
  const doU = player(U);
  U.click('sig-drawer', { d: 'brief' });
  P.v.line.concat([{ k: 'fix', p: P.cul.p, mode: P.cul.mode }]).forEach(doU); U.runTimers();
  const sh = U.saved().x.shift || {};
  U.expect(U.sandbox.__r.sig().G.solved && U.saved().x.signal.jobs['g-crank'].stars >= 1 && !(sh.run > 0), 'proven after starting over: the stars count, the clean run does not grow: ' + JSON.stringify({ run: sh.run, stars: U.saved().x.signal.jobs['g-crank'].stars }));
  U.expect(!(U.saved().x.blive && U.saved().x.blive['garage/g-crank']), 'and nothing is kept');
  // Not on a daily: there the one try is the point.
  const D = boot({ ext: EXT, hash: '#home', store: store({}) }), RD = D.sandbox.__r;
  D.click('sig-daily'); D.runTimers(); partWay(D, RD);
  if (!RD.sig().G.solved && !RD.sig().G.failed) { D.click('sig-drawer', { d: 'brief' }); D.expect(!D.has('rs-over') && /Back to the bench/.test(D.html()), 'the job of the day has no Start over'); }
  // The hint just asked for is shown again after a reload.
  const H = boot({ ext: EXT, store: store({}) }), RH = H.sandbox.__r;
  H.hash('#service'); H.click('sig-job', { set: 'garage', id: 'g-lamp' }); H.click('sig-drawer', { d: 'brief' }); H.click('sig-hint'); H.runTimers();
  if (RH.sig().hint) {
    const hint = JSON.stringify(RH.sig().hint);
    const H2 = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(H.saved()) } });
    H2.hash('#service'); H2.click('sig-job', { set: 'garage', id: 'g-lamp' });
    H2.expect(JSON.stringify(H2.sandbox.__r.sig().hint) === hint && H2.sandbox.__r.sig().G.hints === RH.sig().G.hints, 'a hint asked for is still shown, and still counted: ' + hint);
    H2.sane('rebuilt with its hint');
  } else H.expect(false, 'g-lamp gave no hint to test with');
}

// ---- two tabs: a bench behind what is kept is put down ----
{
  const send = (to, from) => { const s = JSON.stringify(from.saved()); to.store['kaput.v1'] = s; to.handlers['w:storage']({ key: 'kaput.v1', newValue: s }); };
  const A = boot({ ext: EXT, store: store({}) }), B = boot({ ext: EXT, store: store({}) }), RA = A.sandbox.__r, RB = B.sandbox.__r;
  B.hash('#service'); B.click('sig-job', { set: 'garage', id: 'g-crank' });          // B opens first: a clean bench in memory
  A.hash('#service'); A.click('sig-job', { set: 'garage', id: 'g-crank' });
  partWay(A, RA);
  const was = snap(RA.sig().G);
  send(B, A);
  const said = toastText(B);
  B.expect(RB.sig() === null && RB.screen() !== 'sigplay' && /another tab/.test(said), 'the other tab tested: this tab’s clean bench is put down, and it says why: ' + said);
  B.sane('after the other tab moved on');
  B.click('sig-job', { set: 'garage', id: 'g-crank' });
  B.expect(snap(RB.sig().G) === was, 'opening the job here gives the tested bench, not a clean one');
  send(A, B);
  A.expect(RA.sig() !== null && snap(RA.sig().G) === was && RA.screen() === 'sigplay', 'a save that says the same leaves the bench alone');
  // The job of the day, the same way.
  const C = boot({ ext: EXT, hash: '#home', store: store({}) }), D = boot({ ext: EXT, hash: '#home', store: store({}) }), RC = C.sandbox.__r, RD = D.sandbox.__r;
  D.click('sig-daily');
  send(C, D);                                              // C learns the day's try is started
  C.click('sig-daily');
  C.expect(RC.sig() && RC.sig().src.practice === false && RC.sig().G.steps.length === 0, 'a second tab picks up the same untouched try');
  partWay(D, RD);
  if (!RD.sig().G.solved && !RD.sig().G.failed) {
    const wd = snap(RD.sig().G);
    send(C, D);
    C.expect(RC.sig() === null, 'the first tab tested: the second tab’s clean copy of the day’s try is put down');
    C.click('sig-daily');
    C.expect(RC.sig() && snap(RC.sig().G) === wd && RC.sig().src.practice === false, 'and opens as the try that was tested');
  }
}

// ---- cross-offs on a deep system come back on the step they named ----
{
  const L = require('../src/levels.js'), SC2 = require('../src/signal-content.js');
  const pj = SC2.sets().find(s => s.id === 'pc').jobs.find(j => j.id === 'pc-restart');
  const v = L.validate(pj.tree, 200000), NAMES = v.T.B.map(b => b.name);
  const here = T => (/aria-current="location">([^<]*)</.exec(T.html()) || [])[1];
  const pick = (T, s) => { T.click('tree-unsel'); T.click('tree-sel', { s }); };
  const play = (T, a) => {
    if (here(T) !== NAMES[a.b]) T.click('tree-go', { b: a.b });
    if (a.k === 'enter') { pick(T, 'p' + a.box); T.click('tree-enter'); return; }
    if (a.k === 'open') { pick(T, 'm' + a.m); T.click('tree-open'); return; }
    pick(T, 'p' + a.p);
    T.click(a.k === 'meter' ? 'tree-meter' : a.k === 'scope' ? 'tree-scope' : 'tree-flip');
  };
  const st = { 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'pc' }, shell: { seen: 1 } } }) };
  const T = boot({ ext: EXT, store: st, manAll: true }), g = () => T.sandbox.__r.tree();
  T.click('go', { to: 'jobs-pc' }); T.click('sig-job', { set: 'pc', id: 'pc-restart' }); T.key('Escape');
  v.line.slice(0, v.line.length - 1).forEach(a => play(T, a));
  for (let i = 0; i < 5; i++) { T.click('tree-go', { b: 0 }); T.click('tree-go', { b: v.line[v.line.length - 2].b }); }   // free moves: the numbers run ahead
  play(T, v.line[v.line.length - 1]);
  const freeOf = s => s.k === 'up' || (s.k === 'enter' && s.free);
  const steps = g().G.steps, lastS = steps[steps.length - 1], keptN = steps.filter(s => !freeOf(s)).length;
  g().frSus = { x: { '0:1': lastS.n, '0:2': steps.find(freeOf).n }, right: 1, wrong: 2, pick: '' };
  T.click('tree-drawer', { d: 'brief' });
  T.expect(T.has('rs-over'), 'a deep system’s briefing offers Start over too');
  T.sane('deep briefing with Start over');
  const e = T.saved().x.blive['pc/pc-restart'];
  T.expect(lastS.n > keptN && e.x.sus.x['0:1'] === keptN && e.x.sus.x['0:2'] === undefined && e.x.sus.right === 1 && e.x.sus.wrong === 2, 'a cross-off is kept as the place of its step among the kept ones; one on a free move is dropped: ' + JSON.stringify(e.x.sus));
  const U = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(T.saved()) }, manAll: true }), gu = () => U.sandbox.__r.tree();
  U.click('go', { to: 'jobs-pc' }); U.click('sig-job', { set: 'pc', id: 'pc-restart' });
  const s2 = gu().G.steps.find(s => s.n === gu().frSus.x['0:1']);
  U.expect(!!s2 && s2.k === lastS.k && s2.b === lastS.b && s2.p === lastS.p && gu().frSus.right === 1 && gu().frSus.wrong === 2, 'after a reload it names the same step under its new number: ' + JSON.stringify([lastS.n, gu().frSus.x]));
  U.sane('a deep system, rebuilt with a cross-off');
  // Start over on a deep system.
  U.click('tree-drawer', { d: 'brief' }); U.click('rs-over'); U.sane('deep Start over, asked'); U.click('rs-over-yes');
  U.expect(gu().G.actions.length === 0 && gu().src.again === true && U.sandbox.__r.screen() === 'treeplay', 'Start over gives the system clean, as a job played again');
  U.expect(U.saved().x.blive['pc/pc-restart'].ag === 1 && U.saved().x.blive['pc/pc-restart'].acts.length === 0, 'kept so');
  U.click('tree-leave'); U.click('sig-job', { set: 'pc', id: 'pc-restart' });
  U.expect(gu().src.again === true && gu().G.actions.length === 0, 'and it stays so when left and opened again');
}

// ---- what the reviewers found (v92, second pass) ----
{
  const send = (to, s) => { to.store['kaput.v1'] = s; to.handlers['w:storage']({ key: 'kaput.v1', newValue: s }); };
  // A tab that is ahead keeps its bench when an older save arrives, and writes it again.
  const A = boot({ ext: EXT, store: store({}) }), RA = A.sandbox.__r, doA = player(A);
  A.hash('#service'); A.click('sig-job', { set: 'garage', id: 'g-crank' }); A.click('sig-drawer', { d: 'brief' });
  const v = S.validate(RA.sig().rig, 400000), cul = S.culprit(v.C);
  doA(v.line[0]);
  const early = JSON.stringify(A.saved());
  const wf = wrongOf(RA.sig(), cul); if (wf) doA(wf);
  const was = snap(RA.sig().G);
  send(A, early);
  A.expect(RA.sig() && snap(RA.sig().G) === was && RA.screen() === 'sigplay', 'an older save arriving does not put down the bench that is ahead of it');
  A.expect(A.saved().x.blive['garage/g-crank'].acts.length === RA.sig().G.steps.length, 'and the bench is written again, wrong fix included');
  // The Coach turned on in another tab counts in this one.
  const B = boot({ ext: EXT, store: store({}) }), RB = B.sandbox.__r;
  B.hash('#service'); B.click('sig-job', { set: 'garage', id: 'g-lamp' });
  const co = JSON.parse(JSON.stringify(B.saved())); co.x.blive = { 'garage/g-lamp': { acts: [], co: 1, at: 9 } };
  send(B, JSON.stringify(co));
  B.expect(RB.sig() && RB.sig().coached === true, 'the Coach turned on in another tab marks this tab’s bench too');
  // Start over after a wrong fix ends the clean run, and says so first.
  const C = boot({ ext: EXT, store: store({ shift: { pts: 100, seeded: 1, sv: 5, run: 4, runBest: 4, days: {} } }) }), RC = C.sandbox.__r, doC = player(C);
  C.hash('#service'); C.click('sig-job', { set: 'garage', id: 'g-crank' }); C.click('sig-drawer', { d: 'brief' });
  doC(v.line[0]); C.click('sig-drawer', { d: 'brief' }); C.click('rs-over');
  C.expect(!/clean run ends/.test(C.html()), 'a clean bench started over: no word about the run');
  C.click('rs-over-no'); C.click('sig-drawer-close');
  if (wf) {
    doC(wf); C.click('sig-drawer', { d: 'brief' }); C.click('rs-over');
    C.expect(/Your clean run ends here\./.test(C.html()) && C.saved().x.shift.run === 4, 'after a wrong fix the question says the run ends, and nothing has ended yet');
    C.sane('Start over, run at stake');
    C.click('rs-over-yes');
    C.expect(C.saved().x.shift.run === 0 && C.saved().x.shift.runBest === 4, 'yes: the run ends, as it would have when the job did; the best stays');
  }
  // A cross-off key that is a method name, or anything not a part or board:part, is dropped; the bench draws.
  const bad = JSON.parse(early); bad.x.blive['garage/g-crank'].x = { sus: { x: { hasOwnProperty: 1, toString: 2, 'x<b>': 1, 2: 1, '1:3': 2 }, right: 1, wrong: 0 } };
  const D = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(bad) } });
  D.hash('#service'); D.click('sig-job', { set: 'garage', id: 'g-crank' });
  D.expect(JSON.stringify(D.sandbox.__r.sig().frSus.x) === '{"2":1,"1:3":2}', 'only part and board:part keys are taken: ' + JSON.stringify(D.sandbox.__r.sig().frSus.x));
  D.click('sig-drawer', { d: 'sus' }); D.sane('suspects, after hostile keys');
  // The clock set ahead: a later day's try started means today's is practice, and the later try is not thrown away.
  const E0 = boot({ ext: EXT, store: store({}) }), tomorrow = E0.sandbox.__r.day(1);
  const E = boot({ ext: EXT, hash: '#home', store: store({ dstart: { daily: tomorrow }, dlive: { key: tomorrow, acts: [{ k: 'meter', p: 0 }], co: 0 } }) });
  E.click('sig-daily'); const saidE = toastText(E);
  E.expect(E.sandbox.__r.sig().src.practice === true && /later day/.test(saidE), 'a later day’s try already started: today is practice: ' + saidE);
  E.click('sig-leave');
  E.expect(E.saved().x.dstart.daily === tomorrow && E.saved().x.dlive && E.saved().x.dlive.key === tomorrow, 'the mark is not moved back and the later try is still kept');
  // Past the cap a daily's list is not cut short: the try is marked spent.
  const F = boot({ ext: EXT, hash: '#home', store: store({}) }), RF = F.sandbox.__r;
  F.click('shp-day', { shop: 'logic' }); F.click('sig-drawer', { d: 'brief' });
  const st0 = RF.sig().G.steps;
  for (let i = 0; i < 305; i++) st0.push({ n: st0.length + 1, k: 'flip', p: 0 });
  F.click('sig-drawer', { d: 'brief' }); F.click('sig-drawer-close');
  const fe = F.saved().x.dlive2['shpday-logic'];
  F.expect(fe.full === 1 && fe.acts.length === 0, 'more than 300 steps: the entry says only that the try is spent');
  const F2 = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(F.saved()) } });
  F2.click('shp-day', { shop: 'logic' });
  F2.expect(F2.sandbox.__r.sig().src.practice === true && F2.sandbox.__r.sig().G.steps.length === 0, 'and a reload then gives practice, not the try with its late wrong fixes forgotten');
  F.runTimers();
  F.expect(RF.sig().G.failed && RF.sig().G.verdict === 'gave-up' && !!(F.saved().x.shpday && F.saved().x.shpday.logic && F.saved().x.shpday.logic[RF.key()]), 'in the page itself the job is out of time and handed back, so the day has its result');
  // Start over before the mess is no shield: a wrong fix on the started-over bench still ends the run.
  const G = boot({ ext: EXT, store: store({ shift: { pts: 100, seeded: 1, sv: 5, run: 4, runBest: 4, days: {} } }) }), RG = G.sandbox.__r, doG = player(G);
  G.hash('#service'); G.click('sig-job', { set: 'garage', id: 'g-crank' }); G.click('sig-drawer', { d: 'brief' });
  doG(v.line[0]); G.click('sig-drawer', { d: 'brief' }); G.click('rs-over'); G.click('rs-over-yes'); G.click('sig-drawer-close');
  G.expect(RG.sig().src.again === true && G.saved().x.shift.run === 4, 'started over while clean: the run stands');
  if (wf) doG(wf);
  G.click('sig-unsel'); G.click('sig-giveup'); G.click('sig-giveup-yes'); G.runTimers();
  G.expect(RG.sig().G.failed && G.saved().x.shift.run === 0, 'then a wrong fix and handing it back: the run ends all the same: ' + JSON.stringify(G.saved().x.shift.run));
  // A car played as a past day while the clock was ahead gets no real try on its own day.
  const H0 = boot({ ext: EXT, hash: '#garage-daily', store: store({ shop: { id: 'auto' }, gseen: E0.sandbox.__r.key() }) }), RH = H0.sandbox.__r;
  for (let i = 0; i < 40 && !RH.car(); i++) H0.runTimers();
  if (RH.car() && !RH.car().none) {
    H0.click('gd-play', { key: RH.key() });
    H0.expect(RH.sig() && RH.sig().src.practice === true, 'today’s car was already played as a past day: practice only');
  }
  {
    const P0 = boot({ ext: EXT, hash: '#garage-daily', store: store({ shop: { id: 'auto' } }) });
    for (let i = 0; i < 60; i++) P0.runTimers();
    const yk = P0.sandbox.__r.day(-1);
    if (P0.has('gd-play') && new RegExp('data-key="' + yk + '"(?! disabled)').test(P0.html())) { P0.click('gd-play', { key: yk }); P0.expect(P0.saved().x.gseen === yk && P0.sandbox.__r.sig().src.practice === true, 'a past day played for practice is noted'); }
  }
  const H1 = boot({ ext: EXT, hash: '#garage-daily', store: store({ shop: { id: 'auto' }, gseen: '9999-99-99' }) });
  for (let i = 0; i < 40 && !H1.sandbox.__r.car(); i++) H1.runTimers();
  if (H1.sandbox.__r.car() && !H1.sandbox.__r.car().none) { H1.click('gd-play', { key: H1.sandbox.__r.key() }); H1.expect(H1.sandbox.__r.sig().src.practice === false, 'a damaged note of it locks nothing'); }
  const E2 = boot({ ext: EXT, hash: '#home', store: store({ dstart: { daily: '2031-01-01' } }) });
  E2.click('sig-daily');
  E2.expect(E2.sandbox.__r.sig().src.practice === false, 'a mark years ahead is written over: the day’s try is real');
  // A lesson with a step made in it is noted, and opened again it is a job seen before.
  const L = boot({ ext: EXT, hash: '#home', store: store({}) }), RL = L.sandbox.__r;
  L.click('acad-lesson', { i: 0 }); L.runTimers();
  if (RL.sig() && RL.sig().src.set === 'academy') {
    const id = RL.sig().src.id;
    L.expect(RL.sig().shHad === false && L.saved().x.lseen === undefined, 'a lesson first opened is new');
    RL.sig().G.steps.length || S.act(RL.sig().G, S.validate(RL.sig().rig, 400000).line[0] || { k: 'hint' });
    L.click('sig-drawer', { d: 'brief' });
    L.expect(L.saved().x.lseen && L.saved().x.lseen[id] === 1, 'a step made in it: the lesson is noted');
    L.click('sig-leave'); L.click('acad-lesson', { i: 0 }); L.runTimers();
    L.expect(RL.sig().G.steps.length === 0 && RL.sig().shHad === true, 'opened again it starts clean, as lessons do, but as a job seen before (no clean run from it)');
    L.sane('a lesson, seen before');
  } else L.expect(false, 'lesson 1 did not open');
}

// ---- welcome back ----
{
  const mk = (gap, x) => { const B0 = boot({ ext: EXT, store: store({}) }); const d = {}; d[B0.sandbox.__r.day(-gap)] = { j: 1 }; return store(Object.assign({ shift: { pts: 200, seeded: 1, days: d } }, x || {})); };
  const T = boot({ ext: EXT, hash: '#home', store: mk(5) }), R = T.sandbox.__r;
  T.expect(/Welcome back/.test(T.html()) && /5 days away/.test(T.html()) && T.has('wb-go') && T.saved().x.wb === R.key(), 'five days away: Play opens with the welcome back sheet, and notes the day');
  T.expect(/Technician/.test(T.html()) && !/half done/.test(T.html()), 'it shows the rank, and no bench line when none is kept');
  T.sane('welcome back');
  const pts = T.saved().x.shift.pts;
  T.click('wb-close');
  T.expect(!/Welcome back/.test(T.html()) && R.screen() === 'home' && !R.sig() && T.saved().x.shift.pts === pts, 'closing it starts nothing and gives nothing');
  T.click('go', { to: 'you' }); T.click('go', { to: 'home' });
  T.expect(!/Welcome back/.test(T.html()), 'it does not come back in the same visit');
  const U = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(T.saved()) } });
  U.expect(!/Welcome back/.test(U.html()), 'nor after a reload the same day');
  const L = boot({ ext: EXT, hash: '#home', store: mk(5) });
  L.click('go', { to: 'you' }); L.click('go', { to: 'home' });
  L.expect(!/Welcome back/.test(L.html()) && !L.sandbox.__r.wb(), 'left open and walked away from: closed, not open again on the next visit to Play');
  const E = boot({ ext: EXT, hash: '#home', store: mk(5) });
  E.key('Escape');
  E.expect(!/Welcome back/.test(E.html()) && !E.sandbox.__r.sig(), 'Escape closes it');
  const G2 = boot({ ext: EXT, hash: '#home', store: mk(5, { blive: { 'garage/g-crank': { acts: [{ k: 'meter', p: 0 }], co: 0, at: 5 } } }) });
  G2.expect(/1 job half done on your bench, kept as you left it/.test(G2.html()), 'a kept bench is named');
  G2.click('wb-go'); G2.runTimers();
  G2.expect(G2.sandbox.__r.screen() === 'sigplay' && G2.sandbox.__r.sig().src.kind === 'daily' && !G2.sandbox.__r.wb(), 'its button opens today’s job');
  for (const gap of [1, 2]) { const N = boot({ ext: EXT, hash: '#home', store: mk(gap) }); N.expect(!/Welcome back/.test(N.html()) && N.saved().x.wb === undefined, gap + ' day(s) away: no sheet'); }
  { const B0 = boot({ ext: EXT, store: store({}) }), d = {}; d[B0.sandbox.__r.day(-5)] = { j: 1 }; d[B0.sandbox.__r.day(1)] = { j: 1 };
    const A = boot({ ext: EXT, hash: '#home', store: store({ shift: { pts: 200, seeded: 1, days: d } }) });
    A.expect(!/Welcome back/.test(A.html()) && A.saved().x.wb === undefined, 'a worked day dated after today (a trip west, a clock set back): not away, no sheet'); }
  // A page kept alive across the days away (a phone tab, a home-screen app): decided again on the new day.
  { const c = { w: new Date(2026, 5, 10, 12).getTime() };
    const FD = class extends Date { constructor(...a) { if (a.length) super(...a); else super(c.w); } static now() { return c.w; } };
    const K = boot({ ext: EXT, hash: '#home', globals: { Date: FD }, store: store({ shift: { pts: 200, seeded: 1, days: { '2026-06-10': { j: 1 } } } }) });
    K.expect(K.sandbox.__r.key() === '2026-06-10' && !/Welcome back/.test(K.html()) && K.saved().x.wb === undefined, 'drawn on a day already worked: no sheet');
    c.w += 4 * 864e5;                                          // the tab stays open; the player is back four days on
    K.click('go', { to: 'you' }); K.click('go', { to: 'home' });
    K.expect(K.sandbox.__r.key() === '2026-06-14' && /Welcome back/.test(K.html()) && /4 days away/.test(K.html()), 'the same page four days on: Play decides again and welcomes the player back');
    K.expect(K.saved().x.wb === '2026-06-14', 'and notes the new day');
    K.sane('welcome back, a page kept open');
    K.click('wb-close'); K.click('go', { to: 'you' }); K.click('go', { to: 'home' });
    K.expect(!/Welcome back/.test(K.html()), 'once that day, as on any other'); }
  const F = boot({ ext: EXT, hash: '#home', store: store({}) });
  F.expect(!/Welcome back/.test(F.html()) && F.saved().x.wb === undefined, 'a first visit: no sheet, nothing written');
  for (const wb of [7, null, {}, '<script>', []]) { const W = boot({ ext: EXT, hash: '#home', store: mk(4, { wb }) }); W.expect(/Welcome back/.test(W.html()), 'a damaged note of the day: the sheet still opens'); W.sane('welcome back, damaged note'); }
}
boot({}).done('smoke-resume2');
