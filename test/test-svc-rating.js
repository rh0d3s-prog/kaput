/* Service job ratings (src/ext/svc-rated.js): the pin fixture, ratings rising with level, the outcome scores, the Elo
   rule, and a rated job left open counted as a loss exactly once. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const { boot } = require('./harness.js');
const S = require('../src/signal.js'), { hashStr } = require('../src/blocks.js');

const ext = 'window.__app = function () { return app; };';
let T = boot({ ext });
const R = T.sandbox.KaputSvcRated, RC = R;
const quant = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(q * (s.length - 1))]; };
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

/* ---------- the pin fixture ---------- */
{
  const fx = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'svc-rated-v1.json'), 'utf8'));
  T.expect(R.V === 1 && fx.v === 1, 'formula version 1, fixture version 1');
  T.expect(fx.pins.length === 90 && [0, 1, 2].every(l => fx.pins.filter(p => p.level === l).length === 30), 'the fixture pins 30 jobs per level');
  const changed = fx.pins.filter(p => R.rate(S.generate2(p.seed, p.level)) !== p.rr);
  T.expect(changed.length === 0, 'every pinned job keeps its rating' + (changed.length ? ' (changed: ' + changed.map(p => p.level + '/' + p.seed + ' ' + p.rr + ' -> ' + R.rate(S.generate2(p.seed, p.level))).join(', ') + ')' : ''));
  T.expect(fx.pins.every(p => p.rr >= 400 && p.rr <= 2400), 'pinned ratings are in range');
  // The rating is a function of the job alone: the bundle and the engine in Node agree, and a second call agrees.
  const p0 = fx.pins[45], rig = S.generate2(p0.seed, p0.level);
  T.expect(R.rate(rig) === R.rate(S.decode2(S.encode2(rig))) && R.rate(rig) === R.rate(rig), 'the same job, rated twice or after a share code, keeps its rating');
}

/* ---------- ratings rise with level, and spread within a level ---------- */
{
  const by = [0, 1, 2].map(lv => {
    const out = [];
    for (let i = 1; i <= 40; i++) { const r = R.rate(S.generate2(hashStr('svc-rating-test-' + lv + '-' + i), lv)); if (r !== null) out.push(r); }
    return out;
  });
  const m = by.map(mean);
  T.expect(by.every(a => a.length >= 38), 'nearly every generated job gets a rating');
  T.expect(m[0] < m[1] && m[1] < m[2], 'mean ratings rise with level: ' + m.map(Math.round).join(', '));
  T.expect(Math.abs(quant(by[0], 0.5) - 850) < 120 && Math.abs(quant(by[1], 0.5) - 1150) < 120 && Math.abs(quant(by[2], 0.5) - 1450) < 150, 'medians near the anchors: ' + by.map(a => quant(a, 0.5)).join(', '));
  by.forEach((a, lv) => {
    const iqr = quant(a, 0.75) - quant(a, 0.25), top = Math.max(...Object.values(a.reduce((c, x) => (c[x] = (c[x] || 0) + 1, c), {})));
    T.expect(iqr >= 100 && top <= a.length / 5, 'level ' + lv + ': a spread, not a spike (IQR ' + iqr + ', most on one rating ' + top + ')');
  });
  // Nested modules rate higher on average (matchmaking uses them for high targets).
  const nest = [];
  for (let i = 1; i <= 20; i++) nest.push(R.rate(S.generate2(hashStr('svc-rating-nest-' + i), 3, { nest: true })));
  T.expect(mean(nest) > m[2], 'jobs with nested modules rate higher than level 2 on average: ' + Math.round(mean(nest)));
  // Raw to rating: through the anchors, clamped.
  T.expect(R.fromRaw(R.ANCHORS[0][0]) === 850 && R.fromRaw(R.ANCHORS[1][0]) === 1150 && R.fromRaw(R.ANCHORS[2][0]) === 1450, 'the anchors map to 850, 1150, 1450');
  T.expect(R.fromRaw(-50) === 400 && R.fromRaw(50) === 2400 && R.fromRaw(R.ANCHORS[1][0] + 0.01) > 1150, 'clamped to 400..2400, rising');
  // Harder by construction: the same job with more par is rated higher (features add up with positive weights).
  T.expect(Object.keys(R.W).every(k => R.W[k] > 0), 'every weight is positive');
  T.expect(R.rate({ nonsense: 1 }) === null && R.rate({ v: 2, parts: [] }) === null, 'a job that is not fair gets no rating');
}

/* ---------- outcome scores ---------- */
{
  const par = 4;
  const G = (verdict, tests, wrong, extra) => Object.assign({ verdict, tests, wrong: wrong || 0, solved: verdict !== 'failed' && verdict !== 'gave-up', failed: verdict === 'failed' || verdict === 'gave-up' }, extra || {});
  const cases = [
    [G('proven', 4), 1, 'proven at par'], [G('proven', 3), 1, 'proven under par'], [G('proven', 5), 0.75, 'proven at par + 1'],
    [G('proven', 6), 0.6, 'proven at par + 2'], [G('proven', 9), 0.45, 'proven further over'], [G('proven', 1, 1), 0.75, 'proven at a total of par with a wrong fix (not 1)'],
    [G('proven', 2, 1), 0.75, 'proven with a wrong fix, total par + 1'],
    [G('hunch', 2), 0.3, 'hunch'], [G('misdiagnosed', 2), 0.2, 'misdiagnosed'], [G('repaired', 2, 0, { repaired: true, swapCost: 4 }), 0.2, 'module swapped'],
    [G('failed', 2, 3), 0, 'out of spares'], [G('gave-up', 2), 0, 'handed back']];
  cases.forEach(([g, want, what]) => {
    const got = R.score(g, par);
    T.expect(got === want, what + ': ' + want + ' (got ' + got + ')');
  });
}

/* ---------- the Elo rule moves the right way ---------- */
{
  T.expect(RC.next(1000, 1000, 1, 0) === 1020 && RC.next(1000, 1000, 0, 0) === 980, 'win and loss against an even job, K 40');
  T.expect(RC.next(1200, 1000, 0.3, 20) < 1200 && RC.next(1000, 1400, 0.45, 20) > 1000, 'a hunch on an easy job loses, a slow proof on a hard one gains');
  T.expect(RC.next(1000, 1150, 0.2, 0) < 1000 && RC.next(1000, 850, 0.75, 0) > 1000, 'a wrong diagnosis loses, a proof one over par on an easier job still gains');
}

/* ---------- a rated job left open is a loss, exactly once ---------- */
{
  T = boot({ ext });
  const sv = () => (T.saved().x || {}).srated;
  T.click('srated-play');
  const g = T.sandbox.__app().sig, p = sv().pending;
  T.expect(g && g.src.kind === 'srated' && p && p.id === g.src.id && p.rr === g.src.rr, 'a rated job is pending while open');
  T.click('sig-leave');
  let st = sv();
  T.expect(st.hist.length === 1 && st.hist[0].o === 'left' && st.hist[0].s === 0 && st.pending === null, 'leaving it is a loss');
  T.expect(st.hist[0].d === RC.next(1000, p.rr, 0, 0) - 1000 && st.r === 1000 + st.hist[0].d && st.n === 1, 'by the Elo rule');
  T.expect(T.sandbox.__app().sig === null, 'the job is gone');
  T.click('go', { to: 'home' }); T.click('go', { to: 'svc-rated' }); T.hash('#home'); T.hash('#svc-rated');
  st = sv();
  T.expect(st.hist.length === 1 && st.n === 1, 'counted once, however often the screen is drawn');
  // A pending job from an earlier visit is settled once, with the notice shown once.
  T = boot({ ext, store: { 'kaput.v1': JSON.stringify({ x: { srated: { v: 1, r: 1100, peak: 1100, n: 12, hist: [], pending: { rr: 1200, title: 'Old job', at: 5, id: 'p1' } } } }) } });
  T.click('go', { to: 'svc-rated' });
  st = sv();
  const d = RC.next(1100, 1200, 0, 12) - 1100;
  T.expect(st.hist.length === 1 && st.hist[0].d === d && st.r === 1100 + d && st.n === 13 && st.pending === null, 'a pending job from before is a loss, K 24');
  T.expect(T.html().includes('You left a rated job unfinished. It counted as a loss: ' + d + '.'), 'the notice is shown');
  T.click('go', { to: 'home' }); T.click('go', { to: 'svc-rated' });
  T.expect(!/You left a rated job unfinished/.test(T.html()) && sv().hist.length === 1, 'the notice is shown once and the loss counted once');
}
T.done('service ratings');
