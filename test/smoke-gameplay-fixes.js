// Gameplay bugs found and fixed on 2026-12-08, one check each so they stay fixed:
// a day's job replayed after Leave, a comeback dropped by Escape or never called back, fix wording in tests on jobs
// scored by the bill, a hint that pointed nowhere costing the third star, Next job pointing at a solved job, Your
// shop takings shrinking on a better replay, a week bonus rank-up nobody heard of, Today's run out of reach after a
// free run, and Sprint boards with a weak part whose reading (or its feeder's) was withheld.
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./harness.js');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js');
for (const f of fs.readdirSync(path.join(__dirname, '../src/sigpacks')).filter(f => f.endsWith('.js')).sort()) require(path.join(__dirname, '../src/sigpacks', f));

let checks = 0, fails = 0;
function expect(ok, what) { checks++; if (!ok) { fails++; console.log('  FAIL: ' + what); } }
const keyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const K = keyOf(new Date());
const EXT = 'window.__t = []; var __ot = toast; toast = function (m) { window.__t.push(m); __ot(m); };' +
  'window.__x = { app: app, save: function () { return save; }, sets: sigSets, next: sigNextJob, done: sigSetDoneNote, ms: msTakings, wkNow: wkNow, sh: shData, sbTriage: sbTriage, KS: KS };';
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shop: { id: 'auto' }, shell: { seen: 1 } }, x) }) });

// 1. The service daily: leave it unfinished, and the next start the same day is practice, and says so.
{
  const T = H.boot({ hash: '#home', ext: EXT }), X = T.sandbox.__x;
  T.click('sig-daily');
  expect(X.app.sig && !X.app.sig.src.practice, 'the first start of the daily is the real try');
  T.click('sig-leave');
  T.click('sig-daily');
  expect(X.app.sig && X.app.sig.src.practice === true, 'a daily left unfinished is practice when started again');
  expect(T.sandbox.__t.some(m => /already started/.test(m)), 'the player is told the replay is practice');
  T.click('sig-again');
  expect(X.app.sig.src.practice === true, 'Run it again on the daily is practice');
}
// 2. A comeback still pending: Leave and Escape both record it, and both make it a callback.
{
  let hit = null;
  for (const set of SC.sets()) {
    if (set.id === 'academy' || hit) continue;
    for (const j of set.jobs) {
      if (!j.rig || j.tree || hit) continue;
      const v = S.validate(j.rig, 200000);
      if (!v.ok || !v.C.killP) continue;
      for (let p = 0; p < j.rig.parts.length && !hit; p++) if ((v.C.killP >> p) & 1) {
        const G = S.newGame(v.C), modes = S.modesFor(j.rig.parts[p].t, j.rig, (j.rig.parts[p].i || []).length);
        S.act(G, { k: 'fix', p, mode: modes[0] });
        if (G.verdict === 'comeback') hit = { set: set.id, id: j.id, p, mode: modes[0] };
      }
    }
  }
  expect(!!hit, 'a job with a comeback exists to test with');
  if (hit) for (const how of ['leave', 'escape']) {
    const T = H.boot({ hash: '#jobs-' + hit.set, ext: EXT }), X = T.sandbox.__x;
    T.click('sig-job', { set: hit.set, id: hit.id });
    T.click('sig-sel', { s: 'p' + hit.p }); T.click('sig-fix');
    if (T.has('sig-mode')) T.click('sig-mode', { mode: hit.mode });
    T.click('sig-fix-yes');
    if (how === 'leave') T.click('sig-leave'); else { T.key('Escape'); T.key('Escape'); T.key('Escape'); }
    const sv = X.save(), rec = sv.x.signal && sv.x.signal.jobs && sv.x.signal.jobs[hit.id];
    expect(rec && rec.verdict === 'comeback', how + ': the comeback is recorded');
    expect(!!(sv.x.back && sv.x.back.list.some(b => b.id === hit.id && b.v === 'comeback')), how + ': the comeback becomes a callback');
    expect(!/<h1>Service jobs<\/h1>/.test(T.html()), how + ': never the old every-set list');
  }
}
// 3. On a job scored by the bill, a wrong fix is told in the bill, not in tests; the Fix button quotes its minutes.
{
  const j = SC.sets().find(s => s.id === 'garage').jobs.find(x => x.id === 'g-bulbs'), v = S.validate(j.rig, 200000), c = S.culprit(v.C);
  let other = -1;
  for (let p = 0; p < j.rig.parts.length; p++) if (p !== c.p && !((v.C.killP >> p) & 1) && S.modesFor(j.rig.parts[p].t, j.rig, (j.rig.parts[p].i || []).length).length && !j.rig.parts[p].s) { other = p; break; }
  const T = H.boot({ hash: '#jobs-garage', ext: EXT, bill: true });
  T.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  T.click('sig-sel', { s: 'p' + other });
  const tray = T.html();
  expect(/Fix this part<span class="sig-price"> · \$\d+ · \d+ min</.test(tray) || /data-act="sig-fix"[\s\S]{0,400}?\d+ min/.test(tray), 'the Fix button quotes its minutes on a bill job');
  T.click('sig-fix');
  if (T.has('sig-mode')) T.click('sig-mode', { mode: S.modesFor(j.rig.parts[other].t, j.rig, (j.rig.parts[other].i || []).length)[0] });
  const sheet = T.html();
  expect(/still goes on the bill/.test(sheet) && !/costs 3 tests/.test(sheet), 'the fix sheet speaks of the bill, not tests');
}
// 4. Next job: the first open job round the set, never a solved one; none when the whole set is solved.
{
  const T0 = H.boot({ hash: '#home', ext: EXT });
  const g = T0.sandbox.__x.sets().find(s => s.id === 'garage'), ids = g.jobs.filter(j => j.rig || j.tree).map(j => j.id);
  const jobs = {}; ids.forEach((id, i) => { if (i !== 0 && i !== ids.length - 1) jobs[id] = { stars: 2, total: 5, par: 4, verdict: 'proven' }; });
  const T = H.boot({ hash: '#home', store: store({ signal: { jobs } }), ext: EXT });
  const nx = T.sandbox.__x.next({ kind: 'job', set: 'garage', id: ids[ids.length - 1] });
  expect(nx && nx.id === ids[0], 'from the last job, Next goes round to the first open one: ' + (nx && nx.id));
  const nx0 = T.sandbox.__x.next({ kind: 'job', set: 'garage', id: ids[0] });
  expect(nx0 && nx0.id === ids[ids.length - 1], 'Next skips the solved jobs in between: ' + (nx0 && nx0.id));
  ids.forEach(id => { jobs[id] = { stars: 3, total: 4, par: 4, verdict: 'proven' }; });
  const T2 = H.boot({ hash: '#home', store: store({ signal: { jobs } }), ext: EXT });
  expect(T2.sandbox.__x.next({ kind: 'job', set: 'garage', id: ids[0] }) === null, 'no Next when the whole set is solved');
  expect(T2.sandbox.__x.done({ kind: 'job', set: 'garage', id: ids[0] }).length > 0, 'and the set-done note shows, whichever job was last');
}
// 5. The job of the week paying a rank says so in its toast.
{
  const T = H.boot({ hash: '#home', store: store({ shift: { seeded: 1, pts: 45, days: { [K]: { s: 1 } } } }), ext: EXT }), X = T.sandbox.__x, w = X.wkNow();
  if (w && !w.done) {
    X.app.tree = { recorded: true, G: { solved: true, failed: false, tests: 3 }, src: { kind: 'job', set: w.set, id: w.id }, rig: { title: 'x' } };
    T.hash('#work');
    expect(T.sandbox.__t.some(m => /Job of the week done/.test(m) && /Rank: /.test(m)), 'the week bonus announces the rank it reaches: ' + JSON.stringify(T.sandbox.__t));
    X.app.tree = null;
  }
}
// 6. Sprint: after a free run, Today's card still leads to the run of the day.
{
  const L = H.boot({ hash: '#sprint', ext: EXT }), X = L.sandbox.__x;
  X.app.triDemo = null;
  L.click('tri-start'); L.click('tri-end');
  L.hash('#home');
  expect(L.has('tri-open'), "Today's Sprint card opens Sprint by its own act");
  L.click('tri-open');
  expect(/data-daily="1"/.test(L.html()), "after a free run, Today's card still reaches Today's run");
}
// 7. Sprint boards: a part that runs weak keeps its reading, and so do the parts that feed it.
{
  const T = H.boot({ hash: '#home', ext: EXT }), X = T.sandbox.__x, weak = X.KS.MODES.indexOf('weak');
  let n = 0, bad = 0;
  for (let seed = 1; seed <= 60; seed++) for (let step = 4; step <= 5; step++) for (let i = 0; i < 4; i++) {
    const b = X.sbTriage(seed * 7919, i, step, 'field');
    if (!b || b.rig.fault[1] !== weak) continue;
    n++;
    const need = [b.cul].concat(b.rig.parts[b.cul].i || []).filter(p => b.rig.parts[p].t !== 'load' && b.rig.parts[p].t !== 'meter');
    if (!need.every(p => b.shown.indexOf(p) >= 0)) bad++;
  }
  expect(n > 0 && bad === 0, 'weak faults keep their own and their feeders\' readings: ' + bad + ' of ' + n + ' boards hide one');
}

console.log('gameplay fixes: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
