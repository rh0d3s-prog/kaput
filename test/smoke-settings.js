/* Settings: preferences, and carrying progress to another browser with a code. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);
const key = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const PROGRESS = {
  x: { signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' }, 'g-lamp': { stars: 2, total: 3, par: 1, verdict: 'hunch' } }, daily: { [key]: { stars: 3, total: 4, par: 4, verdict: 'proven', share: 'y' } }, played: 3, solved: 3, proven: 2 },
    srated: { v: 1, r: 1040, peak: 1040, n: 1, hist: [], pending: null, notice: '' } },
  log: [{ k: 'service', id: 'L01', at: 1, s: 1, p: 1, c: 1, par: 1, st: 3, co: 1, h: 0 }, { k: 'service', id: 'g-lamp', at: 2, s: 1, p: 0, c: 3, par: 1, st: 2, co: 0, h: 1 }],
  camp: { a01: { stars: 3, total: 2 } }          // an older version's field: it travels with the code too
};

// Browser A: some progress, change preferences, copy the code.
let A = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify(PROGRESS) } }), code = '';
A.sandbox.navigator.clipboard = { writeText: t => { code = t; return Promise.resolve(); } };
A.expect(A.where('data-to="settings"') === 'you/Record', 'You links to settings');
A.click('go', { to: 'settings' }); A.sane('settings');
A.expect(/2 jobs and 1 daily result/.test(A.html()), 'settings says what is saved here');
A.expect(!/data-act="set-coach"/.test(A.html()), 'no lamp-game preferences');
A.click('sound'); A.expect(A.saved().sound === false && /title="Unmute"/.test(A.html()) && /Muted now/.test(A.html()), 'the speaker mutes everything, and Settings says so');
{ const M = boot({ hash: '#settings', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 0 } } }) } }); M.click('sfx'); M.click('sound'); M.click('sound');
  M.expect(M.saved().sound === true && M.saved().x.ui.sfx === false && /both off in Settings/.test((M.els.toast && M.els.toast.textContent) || ''), 'unmuting with effects and music both off says why nothing plays'); }
A.click('set-export');
A.expect(/^KPS1\.[A-Za-z0-9_-]+$/.test(code), 'a progress code is copied');

// Browser B: empty, restore from the code.
let B = boot({ hash: '#home' });
B.click('go', { to: 'settings' });
B.expect(/0 jobs and 0 daily results/.test(B.html()), 'a fresh browser has nothing');
B.els['restore-code'] = { value: 'hello' }; B.submit('restore-form');
B.expect(/not a progress code/.test(B.html()) && !B.has('set-restore-yes'), 'junk is refused with a reason');
B.els['restore-code'] = { value: 'KPS1.!!!' }; B.submit('restore-form');
B.expect(/not a progress code/.test(B.html()), 'a code with bad characters is refused');
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from('{not json').toString('base64url') }; B.submit('restore-form');
B.expect(/damaged/.test(B.html()), 'a damaged code is refused');
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from('[1,2]').toString('base64url') }; B.submit('restore-form');
B.expect(/does not hold any progress/.test(B.html()), 'a code that is not a save is refused');
B.els['restore-code'] = { value: '  here it is: ' + code + '  ' }; B.submit('restore-form'); B.sane('confirm restore');
B.expect(/That code holds 2 jobs and 1 daily result/.test(B.html()) && B.has('set-restore-yes'), 'a good code asks before replacing');
B.expect(!(B.saved().x || {}).signal, 'nothing changes before the confirmation');
B.click('set-restore-no'); B.expect(/Nothing was changed/.test(B.html()) && !B.has('set-restore-yes'), 'declining keeps the current progress');
B.els['restore-code'] = { value: code }; B.submit('restore-form'); B.click('set-restore-yes'); B.sane('restored');
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, k2) => (o[k2] = x[k2], o), {}) : x);
B.expect(/Progress restored/.test(B.html()) && canon(B.saved()) === canon(A.saved()) && B.saved().sound === false, 'the code round-trips: the restored save is the saved one, preferences and old fields included');
B.click('go', { to: 'home' }); B.click('pl-day');
B.expect(/Proven<\/b> in 4 tests against par 4/.test(B.html()) && B.index().includes('data-to="record"') && /data-to="record"[\s\S]*?50% proven/.test(B.index()), 'restored progress shows on Today and in the sections');

// Hostile shapes are reduced to safe defaults; the rest is kept as data, never read.
const evil = { x: [], log: [null, 3, { k: 'service' }, [1]], sound: 'loud', camp: [1, 2] };
B.click('go', { to: 'settings' });
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from(JSON.stringify(evil)).toString('base64url') }; B.submit('restore-form'); B.click('set-restore-yes'); B.sane('restored odd shapes');
const s = B.saved();
B.expect(!Array.isArray(s.x) && typeof s.x === 'object' && s.log.length === 1 && s.sound === true && JSON.stringify(s.camp) === '[1,2]' && !(s.x.signal), 'odd shapes are reduced to safe defaults, and nothing of the old save is left');
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from('{"__proto__": {"polluted": 1}, "x": {"__proto__": {"signal": 1}}}').toString('base64url') }; B.submit('restore-form'); B.click('set-restore-yes');
B.expect(({}).polluted === undefined && require('vm').runInContext('({}).polluted === undefined', B.sandbox), 'a code with __proto__ keys pollutes nothing');
['home', 'academy', 'service', 'record', 'svc-rated', 'sprint', 'achievements', 'settings'].forEach(sc => { B.click('go', { to: sc }); B.sane('after odd restore: ' + sc); });

// Erase is two-step, and leaves nothing behind.
B.els['restore-code'] = { value: code }; B.submit('restore-form'); B.click('set-restore-yes');
B.click('fit-tab', { view: 'settings', tab: 'over' });
B.expect(/Erases everything in this browser: jobs, daily results, rating, medals/.test(B.html()) && !/\brigs?\b/i.test(B.html().replace(/<[^>]*>/g, ' ')), 'Start over says what goes, and speaks of no rigs');
B.click('set-erase'); B.expect(/Really erase everything\?/.test(B.html()) && B.saved().x.signal, 'erase asks first');
B.click('sound'); B.expect(!/Really erase everything\?/.test(B.html()), 'pressing anything else disarms it');
B.click('set-erase'); B.click('set-erase');
const e = B.saved();
B.expect(/Progress erased/.test(B.html()) && Object.keys(e).sort().join() === 'log,sound,x' && Object.keys(e.x).length === 0 && e.log.length === 0, 'erase clears progress, old fields included');
/* ---------- a job on the bench when the save is replaced (benchRejudge, benchPutDown) ---------- */
{
  const sel = T => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
  const pick = (T, s) => { if (sel(T) !== s) T.click('sig-sel', { s }); };
  const doAct = (T, a) => {
    if (a.k === 'open') { pick(T, 'm' + a.m); T.click('sig-open'); return; }
    if (a.k === 'fix') { pick(T, 'p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
    if (a.k === 'sense') { pick(T, a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
    pick(T, 'p' + a.p); T.click('sig-' + a.k);
  };
  const jb = SC.sets().find(s => s.id === 'plumbing').jobs[2], v = S.validate(jb.rig, 200000), cul = S.culprit(v.C);
  const open = T => { T.hash('#jobs-plumbing'); T.click('sig-job', { set: 'plumbing', id: jb.id }); };
  const finish = T => { v.line.forEach(a => doAct(T, a)); doAct(T, { k: 'fix', p: cul.p, mode: cul.mode }); };
  const codeOf = s => 'KPS1.' + Buffer.from(JSON.stringify(s)).toString('base64url');
  const restore = (T, s) => { T.click('go', { to: 'settings' }); T.els['restore-code'] = { value: codeOf(s) }; T.submit('restore-form'); T.click('set-restore-yes'); };
  const base = () => ({ shop: { id: 'plumbing' }, shell: { seen: 1 }, shift: { seeded: 1, pts: 0, days: {} } });
  const pts = T => Number((T.saved().x.shift || {}).pts) || 0;
  // The yardstick: the code holds no result for the job, so finishing it afterwards is a first pass and is paid.
  const C = boot({ hash: '#home' });
  open(C); restore(C, { x: base() });
  const c0 = pts(C);
  C.click('go', { to: 'sigplay' }); finish(C);
  C.expect(C.saved().x.signal.jobs[jb.id].stars === 3 && pts(C) > c0, 'a job opened, a code without its result restored, the job finished: a first pass, paid (' + c0 + ' to ' + pts(C) + ')');
  // The same, with a code that already holds the job's result: a job seen before, and nothing is paid for it again.
  const R = boot({ hash: '#home' });
  open(R);
  restore(R, { x: Object.assign(base(), { signal: { jobs: { [jb.id]: { stars: 3, total: v.par, par: v.par, verdict: 'proven' } }, daily: {} } }) });
  const r0 = pts(R);
  R.click('go', { to: 'sigplay' });
  R.expect(/class="bench sig-bench"/.test(R.html()), 'the open job is still on the bench after the restore');
  finish(R);
  R.expect(pts(R) === r0, 'a job opened fresh and finished after restoring a code that holds its result is not paid as a first pass (' + r0 + ' to ' + pts(R) + ')');
  R.sane('finished after a restore');
  // Erase with "So what was it?" still open: the answer belongs to the save that went, and writes nothing into the new one.
  const E = boot({ hash: '#home', explain: 'manual' });
  open(E); finish(E);
  E.expect(E.asking() && E.saved().x.signal.jobs[jb.id], 'a finished job with its question still open');
  E.click('go', { to: 'settings' }); E.click('fit-tab', { view: 'settings', tab: 'over' }); E.click('set-erase'); E.click('set-erase');
  E.expect(/Progress erased/.test(E.html()) && E.saved().x.signal === undefined, 'erased');
  E.click('go', { to: 'sigplay' }); E.explain(true); E.click('go', { to: 'home' }); E.runTimers();
  const es = E.saved().x;
  E.expect(es.signal === undefined || !Object.keys(es.signal.jobs || {}).length, 'answering after the erase writes no result into the erased save');
  E.expect(es.frame === undefined || !Object.keys(es.frame.fm || {}).length, 'and no field manual card');
  E.sane('after erase with the question open');
}

/* ---------- the size limit of a progress code, both ways ---------- */
{
  const body = c => c.slice(5).length;
  const mk = n => { let c = ''; const T = boot({ hash: '#settings', store: { 'kaput.v1': JSON.stringify({ draft: 'x'.repeat(n), x: { signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' } }, daily: {} } } }) } });
    T.sandbox.navigator.clipboard = { writeText: t => { c = t; return Promise.resolve(); } }; T.click('set-export'); return { T, code: () => c }; };
  const big = mk(460000);
  big.T.expect(big.code() === '' && /Your progress is too large to fit in a code\./.test(big.T.html()), 'a save too large for a code copies nothing and says so');
  big.T.sane('progress too large');
  const fit = mk(446000), code = fit.code();
  fit.T.expect(/^KPS1\.[A-Za-z0-9_-]+$/.test(code) && body(code) > 590000 && body(code) <= 600000 && !/too large/.test(fit.T.html()), 'a save just under the limit still copies a code (' + body(code) + ' characters)');
  const N = boot({ hash: '#settings' });
  N.els['restore-code'] = { value: code }; N.submit('restore-form');
  N.expect(N.has('set-restore-yes') && !/too large/.test(N.html()), 'which the other browser accepts');
  N.click('set-restore-yes');
  N.expect(/Progress restored/.test(N.html()) && N.saved().draft === 'x'.repeat(446000) && JSON.stringify(N.saved().x.signal) === JSON.stringify(fit.T.saved().x.signal), 'and restores what it held, the long old field included');
  const at = boot({ hash: '#settings' });
  at.els['restore-code'] = { value: 'KPS1.' + 'A'.repeat(600001) }; at.submit('restore-form');
  at.expect(/That is too large to be a progress code\./.test(at.html()) && !at.has('set-restore-yes'), 'a code one character over the limit is refused as too large, with no question asked');
  at.els['restore-code'] = { value: 'KPS1.' + 'A'.repeat(600000) }; at.submit('restore-form');
  at.expect(!/too large/.test(at.html()), 'one of exactly the limit is not refused for its size');
}

/* ---------- erase keeps the helper switched off, and only that of it ---------- */
{
  const erased = hand => { const T = boot({ hash: '#settings', store: { 'kaput.v1': JSON.stringify({ x: { hand, signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' } }, daily: {} } } }) } });
    T.click('fit-tab', { view: 'settings', tab: 'over' }); T.click('set-erase'); T.click('set-erase');
    T.expect(/Progress erased/.test(T.html()) && T.saved().x.signal === undefined, 'progress is erased (' + JSON.stringify(hand) + ')'); return T.saved().x; };
  B.expect(JSON.stringify(erased({ off: 1, seen: 9 }).hand) === '{"off":1}', 'erase keeps Offer a hand switched off, as the one flag');
  B.expect(JSON.stringify(erased({ off: true }).hand) === '{"off":1}', 'a switch saved as true is kept too');
  [{ off: 0, seen: 4 }, 'x', [1], null].forEach(h => B.expect(!('hand' in erased(h)), 'nothing of the helper is kept when it was not switched off: ' + JSON.stringify(h)));
}
B.done('settings');
