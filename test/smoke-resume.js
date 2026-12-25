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
  T.expect(T.saved().x.dlive && JSON.stringify(T.saved().x.dlive.acts) === JSON.stringify(kept.x.dlive.acts), 'picked up, the kept list is still the whole try (a second reload is no clean board): ' + (T.saved().x.dlive && T.saved().x.dlive.acts.length));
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
// ---- a job from a shop's list keeps its bench too (v89) ----
{
  const SC = require('../src/signal-content.js');
  const fs = require('fs'), path = require('path');
  const dir = path.join(__dirname, '..', 'src', 'sigpacks');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
  const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), c2 = S.culprit(v.C);
  const T = boot({ ext: EXT, store: store({}) }), R = T.sandbox.__r, doAct = player(T);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.runTimers();
  T.expect(T.saved().x.blive === undefined, 'a job with nothing done yet keeps nothing');
  T.click('sig-drawer', { d: 'brief' });
  let wf = null;
  for (let p = 0; p < R.sig().rig.parts.length && !wf; p++) {
    if (p === c2.p || !S.canFix(R.sig().G, p)) continue;
    const modes = S.modesFor(R.sig().rig.parts[p].t, R.sig().rig, (R.sig().rig.parts[p].i || []).length);
    if (modes.length) wf = { k: 'fix', p, mode: modes[0] };
  }
  if (wf) doAct(wf);
  v.line.slice(0, Math.max(1, v.line.length - 1)).forEach(doAct);
  T.runTimers();
  const was = snap(R.sig().G), keptJob = JSON.parse(JSON.stringify(T.saved()));
  T.expect(keptJob.x.blive && keptJob.x.blive['garage/g-crank'] && keptJob.x.blive['garage/g-crank'].acts.length === R.sig().G.steps.length, 'a job under way is kept under its set and id');
  // Opening it again in the same visit used to be a new game: now it is the same bench.
  T.click('sig-leave'); T.click('sig-job', { set: 'garage', id: 'g-crank' });
  T.expect(snap(R.sig().G) === was, 'left and opened again: the same tests and wrong fixes, not a clean start');
  // And after a reload.
  const U = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(keptJob) } }), RU = U.sandbox.__r, doU = player(U);
  U.hash('#service'); U.click('sig-job', { set: 'garage', id: 'g-crank' }); const said = toastText(U); U.runTimers();
  U.expect(snap(RU.sig().G) === was && /Back where you left this job\./.test(said) && RU.sig().drawer === '', 'after a reload the job opens where it was, and says so: ' + said);
  U.sane('a set job, rebuilt');
  v.line.slice(Math.max(1, v.line.length - 1)).concat([{ k: 'fix', p: c2.p, mode: c2.mode }]).forEach(doU);
  U.runTimers();
  U.expect(RU.sig().G.solved && (!wf || RU.sig().G.wrong === 1) && U.saved().x.blive === undefined, 'finished, with the wrong fix from before still counted; nothing is kept');
  // Another job is untouched by it; a list that will not replay gives a new game.
  const V = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(keptJob) } });
  V.hash('#service'); V.click('sig-job', { set: 'garage', id: 'g-lamp' });
  V.expect(V.sandbox.__r.sig().G.steps.length === 0 && V.saved().x.blive['garage/g-crank'], 'another job starts clean and the kept one stays kept');
  const bad = JSON.parse(JSON.stringify(keptJob)); bad.x.blive['garage/g-crank'].acts = [{ k: 'fix', p: 999, mode: 0 }]; bad.x.blive['garage/g-crank'].at = 5e12;
  const W = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(bad) } });
  W.hash('#service'); W.click('sig-job', { set: 'garage', id: 'g-crank' });
  W.expect(W.sandbox.__r.sig().G.steps.length === 0 && W.saved().x.blive === undefined && W.sandbox.__r.screen() === 'sigplay', 'a list that will not replay is dropped and the job is a new game');
  for (const blive of [null, 7, 'x', [], { 'garage/g-crank': null }, { 'garage/g-crank': { acts: 'x' } }, { 'garage/g-crank': { acts: [null] } }, { __proto__: { x: 1 }, 'garage/g-crank': { acts: new Array(5000).fill({ k: 'meter', p: 0 }) } }]) {
    const b2 = JSON.parse(JSON.stringify(keptJob)); b2.x.blive = blive;
    const X = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(b2) } });
    X.hash('#service'); X.click('sig-job', { set: 'garage', id: 'g-crank' });
    X.expect(!!X.sandbox.__r.sig() && X.sandbox.__r.sig().G.steps.length === 0, 'damaged kept benches, the job still opens clean: ' + JSON.stringify(blive).slice(0, 50));
    X.sane('job, damaged kept benches');
  }
  // What lives beside the steps comes back too: calls made and suspects crossed off; hostile extras are dropped.
  const ex = JSON.parse(JSON.stringify(keptJob));
  ex.x.blive['garage/g-crank'].x = { calls: { 1: { v: 2, right: true }, '__proto__': { v: 1 }, abc: { v: 1 }, 2: { v: 'x' } }, sus: { x: { 3: 1, hasOwnProperty: 1, p3: 1, ['k'.repeat(99)]: 1, bad: '<script>' }, right: 2, wrong: 1e9 } };
  const Z = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(ex) } }), gz = () => Z.sandbox.__r.sig();
  Z.hash('#service'); Z.click('sig-job', { set: 'garage', id: 'g-crank' });
  Z.expect(snap(gz().G) === was && JSON.stringify(gz().calls) === JSON.stringify({ 1: { v: 2, right: gz().G.steps.find(s => s.n === 1).val === 2 } }) && JSON.stringify(gz().frSus.x) === '{"3":1}' && gz().frSus.right === 2 && gz().frSus.wrong === 99, 'calls and cross-offs come back, cleaned, a call judged again against its reading: ' + JSON.stringify([gz().calls, gz().frSus]));
  Z.sane('a set job, rebuilt with extras');
  // The Coach turned on before any test is kept, so leaving does not un-coach the bench.
  const Cc = boot({ ext: EXT, store: store({}) });
  Cc.hash('#service'); Cc.click('sig-job', { set: 'garage', id: 'g-crank' });
  Cc.sandbox.__r.sig().coach = true; Cc.sandbox.__r.sig().coached = true; Cc.click('sig-drawer', { d: 'brief' });
  Cc.expect(Cc.saved().x.blive && Cc.saved().x.blive['garage/g-crank'].co === 1 && Cc.saved().x.blive['garage/g-crank'].acts.length === 0, 'a coached bench with no test yet is kept');
  Cc.click('sig-leave'); Cc.click('sig-job', { set: 'garage', id: 'g-crank' });
  const saidC = toastText(Cc);
  Cc.expect(Cc.sandbox.__r.sig().coached === true && Cc.sandbox.__r.sig().G.steps.length === 0, 'and comes back coached');
  Cc.expect(Cc.sandbox.__r.sig().drawer === 'brief' && !/Back where/.test(saidC), 'with the briefing open and no word about coming back, as nothing was done: ' + saidC);
  // A comeback waiting for its second visit has not ended: a reload there is no clean start.
  {
    const kj = { s: { id: 'garage' }, j: job('g-bulbs') };       // a job whose fault kills a part (rig.kills)
    if (!(kj.j && Array.isArray(kj.j.rig.kills) && typeof kj.j.rig.kills[0].p === 'number')) boot({}).expect(false, 'g-bulbs no longer kills a part: pick another job for this test');
    else {
      const Q = boot({ ext: EXT, store: store({}) }), gq = () => Q.sandbox.__r.sig(), doQ = player(Q);
      Q.hash('#service'); Q.click('sig-job', { set: kj.s.id, id: kj.j.id }); Q.click('sig-drawer', { d: 'brief' });
      const kp = kj.j.rig.kills[0].p, km = S.modesFor(gq().rig.parts[kp].t, gq().rig, (gq().rig.parts[kp].i || []).length);
      doQ({ k: 'fix', p: kp, mode: km[0] }); Q.runTimers();
      if (gq().G.verdict === 'comeback' && !gq().recorded) {
        const sv = JSON.stringify(Q.saved()), wasQ = snap(gq().G);
        Q.expect(!!JSON.parse(sv).x.blive[kj.s.id + '/' + kj.j.id], 'a pending comeback is still kept (' + kj.j.id + ')');
        const Q2 = boot({ ext: EXT, store: { 'kaput.v1': sv } });
        Q2.hash('#service'); Q2.click('sig-job', { set: kj.s.id, id: kj.j.id });
        Q2.expect(snap(Q2.sandbox.__r.sig().G) === wasQ && Q2.sandbox.__r.sig().G.verdict === 'comeback', 'and a reload opens it at the comeback, not clean');
        Q2.sane('a comeback, rebuilt');
        const kk = kj.s.id + '/' + kj.j.id;
        Q2.click('sig-leave');
        Q2.expect(!(Q2.saved().x.blive && Q2.saved().x.blive[kk]) && Q2.saved().x.signal.jobs[kj.j.id].verdict === 'comeback', 'Leave records the comeback and the kept bench goes');
        const n1 = Q2.saved().x.signal.jobs[kj.j.id].played;
        Q2.click('sig-job', { set: kj.s.id, id: kj.j.id });
        Q2.expect(Q2.sandbox.__r.sig().G.steps.length === 0 && !Q2.sandbox.__r.sig().recorded, 'opened again it is a new game, not the comeback once more');
        Q2.click('sig-leave');
        Q2.expect(Q2.saved().x.signal.jobs[kj.j.id].played === n1, 'and it is not recorded a second time');
      } else Q.expect(false, 'no pending comeback reached on ' + kj.j.id + ' (skipped)');
    }
  }
  // No more than five hundred are kept, the newest first.
  const many = JSON.parse(JSON.stringify(keptJob));
  for (let i = 0; i < 700; i++) many.x.blive['garage/x' + i] = { acts: [{ k: 'meter', p: 0 }], co: 0, at: 1000 + i };
  const Y = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify(many) } }), doY = player(Y);
  Y.hash('#service'); Y.click('sig-job', { set: 'garage', id: 'g-lamp' }); Y.click('sig-drawer', { d: 'brief' });
  const vl = S.validate(job('g-lamp').rig, 400000);
  if (vl.line.length) doY(vl.line[0]);
  const keys = Object.keys(Y.saved().x.blive || {});
  Y.expect(keys.length <= 500 && keys.length > 40 && keys.includes('garage/g-lamp') && keys.includes('garage/g-crank'), 'at most five hundred benches are kept, the one just played among them: ' + keys.length);
}
// ---- a deep system keeps its bench too (v91): the level engine's action list, moves between boards included ----
{
  const L = require('../src/levels.js'), SC2 = require('../src/signal-content.js');
  require('../src/sigpacks/9-pc.js');
  const pj = SC2.sets().find(s => s.id === 'pc').jobs.find(j => j.id === 'pc-restart');
  const v = L.validate(pj.tree, 200000), NAMES = v.T.B.map(b => b.name);
  const EXT2 = EXT + 'window.__t = function () { return app.tree; };';
  const here = T => (/aria-current="location">([^<]*)</.exec(T.html()) || [])[1];
  const pick = (T, s) => { T.click('tree-unsel'); T.click('tree-sel', { s }); };
  const play = (T, a) => {
    if (here(T) !== NAMES[a.b]) T.click('tree-go', { b: a.b });
    if (a.k === 'enter') { pick(T, 'p' + a.box); T.click('tree-enter'); return; }
    if (a.k === 'open') { pick(T, 'm' + a.m); T.click('tree-open'); return; }
    pick(T, 'p' + a.p);
    T.click(a.k === 'meter' ? 'tree-meter' : a.k === 'scope' ? 'tree-scope' : 'tree-flip');
  };
  const tsnap = G => JSON.stringify({ t: G.tests, w: G.wrong, h: G.hints, cur: G.cur, vis: G.vis, cfg: G.cfg, opn: G.opn, H: G.H, solved: !!G.solved, failed: !!G.failed, bill: G.bill ? G.bill.total : 0 });
  const st = { 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'pc' }, shell: { seen: 1 } } }) };
  const T = boot({ ext: EXT2, store: st, manAll: true }), g = () => T.sandbox.__t();
  T.expect(v.ok && v.line.length >= 3, 'the PC system has a line to follow');
  T.click('go', { to: 'jobs-pc' }); T.click('sig-job', { set: 'pc', id: 'pc-restart' }); T.key('Escape');
  T.expect(!!g() && T.saved().x.blive === undefined, 'a deep system just opened keeps nothing');
  v.line.slice(0, v.line.length - 1).forEach(a => play(T, a));
  T.runTimers();
  const was = tsnap(g().G), kept2 = JSON.stringify(T.saved());
  T.expect(g().G.actions.length > 0 && JSON.parse(kept2).x.blive && JSON.parse(kept2).x.blive['pc/pc-restart'].acts.length === g().G.steps.filter(s => s.k !== 'up' && !(s.k === 'enter' && s.free)).length && JSON.parse(kept2).x.blive['pc/pc-restart'].cur === g().G.cur, 'a deep system under way is kept: what changed the job, and the board on screen');
  T.click('tree-leave'); T.click('sig-job', { set: 'pc', id: 'pc-restart' });
  T.expect(!!g() && tsnap(g().G) === was, 'left and opened again: the same board, tests and boards opened');
  const U = boot({ ext: EXT2, store: { 'kaput.v1': kept2 }, manAll: true }), gu = () => U.sandbox.__t();
  U.click('go', { to: 'jobs-pc' }); U.click('sig-job', { set: 'pc', id: 'pc-restart' }); const saidT = toastText(U);
  U.expect(!!gu() && tsnap(gu().G) === was && /Back where you left this job\./.test(saidT) && gu().drawer === '', 'after a reload the deep system opens where it was, and says so: ' + saidT);
  U.sane('a deep system, rebuilt');
  play(U, v.line[v.line.length - 1]);
  const cu = L.culprit(v.T);
  if (here(U) !== NAMES[cu.b]) U.click('tree-go', { b: cu.b });
  pick(U, 'p' + cu.p); U.click('tree-fix'); if (U.has('tree-mode')) U.click('tree-mode', { mode: cu.mode }); U.click('tree-fix-yes');
  U.runTimers();
  U.expect(gu().G.solved && !(U.saved().x.blive && U.saved().x.blive['pc/pc-restart']), 'finished: nothing is kept');
  // Walking up and down adds nothing to the kept list, so it cannot be filled to hide a later wrong fix.
  {
    const N = boot({ ext: EXT2, store: { 'kaput.v1': kept2 }, manAll: true }), gn = () => N.sandbox.__t();
    N.click('go', { to: 'jobs-pc' }); N.click('sig-job', { set: 'pc', id: 'pc-restart' });
    const deep = gn().G.cur, n0 = N.saved().x.blive['pc/pc-restart'].acts.length;
    for (let i = 0; i < 200; i++) { N.click('tree-go', { b: 0 }); N.click('tree-go', { b: deep }); }
    N.expect(gn().G.actions.length > 300 && N.saved().x.blive['pc/pc-restart'].acts.length === n0, 'four hundred free moves: the kept list has not grown (' + gn().G.actions.length + ' engine actions)');
    const cu2 = L.culprit(v.T), bd = v.T.B[gn().G.cur];
    let wp = -1;
    for (let p = 0; p < bd.parts.length && wp < 0; p++) if (!(gn().G.cur === cu2.b && p === cu2.p) && !/^(box|port|in)$/.test(bd.parts[p].t)) wp = p;
    pick(N, 'p' + wp); N.click('tree-fix'); if (N.has('tree-mode')) N.click('tree-mode', { mode: 0 }); N.click('tree-fix-yes'); N.runTimers();
    const w1 = gn().G.wrong, s1 = tsnap(gn().G);
    N.click('tree-leave'); N.click('sig-job', { set: 'pc', id: 'pc-restart' });
    N.expect(w1 >= 1 && tsnap(gn().G) === s1, 'a wrong fix made after all that walking is still there on reopening: wrong ' + w1 + ' then ' + gn().G.wrong);
  }
  const bad = JSON.parse(kept2); bad.x.blive['pc/pc-restart'].acts = [{ k: 'enter', b: 0, box: 999 }];
  const W = boot({ ext: EXT2, store: { 'kaput.v1': JSON.stringify(bad) }, manAll: true });
  W.click('go', { to: 'jobs-pc' }); W.click('sig-job', { set: 'pc', id: 'pc-restart' });
  W.expect(!!W.sandbox.__t() && W.sandbox.__t().G.actions.length === 0 && W.saved().x.blive === undefined && W.sandbox.__r.screen() === 'treeplay', 'a deep list that will not replay is dropped and the system opens new');
  W.sane('a deep system, damaged list');
}
boot({}).done('resume');
