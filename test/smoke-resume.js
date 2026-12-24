/* The day's one real try survives a reload (src/ext/svc-resume.js): it is kept as the actions made, rebuilt by
   replaying them, and dropped when the day has a result or the list cannot be replayed. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');

const EXT = 'window.__r = { sig: function () { return app.sig; }, save: function () { return save; }, can: function () { return rsCan(todayKey()); }, key: todayKey, rig: function () { return sigDailyFor(todayKey()).rig; }, act: rsAct, read: rsRead, screen: function () { return app.screen; } };';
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

// ---- a try in progress is written down, and a new page picks it up where it was ----
let kept = null, before = '', line = null, cul = null, wrongFix = null;
{
  const T = boot({ ext: EXT, hash: '#home', store: store({}) });
  const R = T.sandbox.__r, doAct = player(T);
  const v = S.validate(R.rig(), 400000);
  line = v.line; cul = S.culprit(v.C);
  T.expect(!R.can() && /the same for everyone/.test(T.html()), 'nothing to go back to before the job is opened');
  T.click('sig-daily'); T.runTimers();
  T.expect(R.sig() && R.sig().src.kind === 'daily' && !R.sig().src.practice && T.saved().x.dlive && T.saved().x.dlive.key === R.key() && T.saved().x.dlive.acts.length === 0, 'opening the day’s job writes the try down, with nothing done yet');
  T.click('sig-drawer', { d: 'brief' });
  // One wrong fix on a part that is not the culprit, then the first steps of the sure line.
  const n = R.sig().rig.parts.length;
  for (let p = 0; p < n && !wrongFix; p++) {
    if (p === cul.p || !S.canFix(R.sig().G, p)) continue;
    const modes = S.modesFor(R.sig().rig.parts[p].t, R.sig().rig, (R.sig().rig.parts[p].i || []).length);
    if (modes.length) wrongFix = { k: 'fix', p, mode: modes[0] };
  }
  if (wrongFix) doAct(wrongFix);
  line.slice(0, Math.max(1, line.length - 1)).forEach(doAct);
  T.runTimers();
  const G = R.sig().G;
  T.expect(!G.solved && !G.failed && G.steps.length >= 1, 'the try is under way: ' + G.steps.length + ' steps, ' + G.wrong + ' wrong');
  kept = JSON.parse(JSON.stringify(T.saved()));
  before = snap(G);
  T.expect(kept.x.dlive.acts.length === G.steps.length && kept.x.dlive.acts.every(a => typeof a.k === 'string'), 'every step is kept as its action: ' + JSON.stringify(kept.x.dlive.acts).slice(0, 140));
  // The engine gives the same game from the same actions.
  const G2 = S.replay(v.C, kept.x.dlive.acts);
  T.expect(snap(G2) === before, 'replaying the kept actions gives the same game');
  // Leaving the screen keeps the bench in memory: that path is unchanged.
  T.click('sig-leave');
  T.sane('home, the try kept');
}
{
  // A new page: no bench in memory, the try spent by the old rule.
  const T = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(kept) } });
  const R = T.sandbox.__r;
  T.expect(R.can() && /In progress/.test(T.html()) && !/Practice run/.test(T.html()), 'after a reload, Play says the job is in progress, not practice');
  T.click('sig-daily'); const said = toastText(T); T.runTimers();
  const g = R.sig();
  T.expect(g && g.src.kind === 'daily' && g.src.practice === false && snap(g.G) === before, 'opening it rebuilds the try: the same tests, wrong fixes and causes left');
  T.expect(/Back to today’s job, where you left it\./.test(said) && !/practice/i.test(said) && g.drawer === '', 'it says so, and opens on the board, not the briefing: ' + said);
  T.expect(R.screen() === 'sigplay' && !R.can(), 'the bench is on screen, so there is nothing more to pick up');
  T.sane('the try, rebuilt');
  // Finish it: the result is the day's real one, and the kept try is dropped.
  const doAct = player(T);
  line.slice(Math.max(1, line.length - 1)).concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  T.runTimers();
  let guard = 0;
  while (/data-act="fr-ex"/.test(T.html()) && guard++ < 3) { T.click('fr-ex', { i: '0' }); T.runTimers(); }
  const rec = T.saved().x.signal.daily[R.key()];
  T.expect(rec && rec.stars >= 1 && T.saved().x.dlive === undefined, 'finished, it is the day’s recorded result and nothing is kept: ' + JSON.stringify(rec && { stars: rec.stars, total: rec.total }));
  T.expect(!wrongFix || rec.total >= 3, 'the wrong fix made before the reload still counts: total ' + (rec && rec.total));
  T.sane('the day’s result after a rebuilt try');
}

// ---- what cannot be rebuilt is dropped, and the run is practice as before ----
for (const acts of [[{ k: 'fix', p: 999, mode: 0 }], [{ k: 'nonsense' }], [{ k: 'meter', p: -4 }]]) {
  const bad = JSON.parse(JSON.stringify(kept)); bad.x.dlive.acts = acts;
  const T = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(bad) } });
  T.click('sig-daily'); const said = toastText(T); T.runTimers();
  const g = T.sandbox.__r.sig();
  T.expect(g && g.src.practice === true && T.saved().x.dlive === undefined && /practice/i.test(said), 'a list that will not replay is dropped; the run is practice: ' + JSON.stringify(acts));
  T.sane('practice after a bad list');
}
// A list that ends the job is not a try in progress.
{
  const fin = JSON.parse(JSON.stringify(kept)); fin.x.dlive.acts = line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]);
  const T = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(fin) } });
  T.click('sig-daily'); T.runTimers();
  T.expect(T.sandbox.__r.sig().src.practice === true && !T.saved().x.signal?.daily?.[T.sandbox.__r.key()], 'a kept list that would finish the job records nothing: it cannot be used to write a result');
}
// Damaged and hostile saved data.
for (const dlive of [null, 7, 'x', [], {}, { key: 5, acts: [] }, { key: '<b>', acts: [] }, { key: kept.x.dlive.key, acts: 'x' }, { key: kept.x.dlive.key, acts: [null] }, { key: kept.x.dlive.key, acts: [[1, 2]] },
  { key: kept.x.dlive.key, acts: new Array(5000).fill({ k: 'meter', p: 0 }) }, { key: kept.x.dlive.key, acts: [{ k: 'meter', p: 0, __proto__: { x: 1 }, big: 'y'.repeat(9999), o: { a: 1 } }] }, { key: '2020-01-01', acts: [] }]) {
  const bad = JSON.parse(JSON.stringify(kept)); bad.x.dlive = dlive;
  const T = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(bad) } });
  T.sane('home, damaged kept try');
  T.click('sig-daily'); T.runTimers();
  T.expect(!!T.sandbox.__r.sig() && T.sandbox.__r.screen() === 'sigplay', 'damaged kept try, the job still opens: ' + JSON.stringify(dlive).slice(0, 60));
  T.sane('job, damaged kept try');
}
// Yesterday's kept try is cleared on the first draw; a day with a result has nothing to pick up.
{
  const old = JSON.parse(JSON.stringify(kept)); old.x.dlive.key = '2020-01-01';
  const T = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(old) } });
  T.expect(T.saved().x.dlive === undefined && !T.sandbox.__r.can(), 'a try from another day is dropped');
  const done = JSON.parse(JSON.stringify(kept)); done.x.signal = done.x.signal || {}; done.x.signal.daily = { [kept.x.dlive.key]: { stars: 2, total: 4, verdict: 'hunch' } };
  const U = boot({ ext: EXT, hash: '#home', store: { 'kaput.v1': JSON.stringify(done) } });
  U.expect(U.saved().x.dlive === undefined && !U.sandbox.__r.can(), 'a day that has its result keeps no try');
}
// The action kept from a step: plain fields only.
{
  const T = boot({ ext: EXT, hash: '#home' }), A = T.sandbox.__r.act;
  const a = A({ k: 'meter', p: 3, ok: true, seen: [1, 2], o: { x: 1 }, s: 'y'.repeat(200) });
  T.expect(a.k === 'meter' && a.p === 3 && a.ok === true && a.seen === undefined && a.o === undefined && a.s === undefined, 'numbers, short words and yes/no are kept; lists, objects and long text are not');
  T.expect(A(null) === null && A([]) === null && A({ p: 1 }) === null && A('x') === null, 'a step with no kind is no action');
}
boot({}).done('resume');
