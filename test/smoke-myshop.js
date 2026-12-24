/* Your shop (src/ext/svc-myshop.js): takings from the bills of solved set jobs, the shop's size, a plaque per trade;
   worked out from saved results and the most each job has paid (save.x.paid); damaged results read defensively. Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__m = { fairOf: function (id) { var f = null; sigSets().forEach(function (s) { (s.jobs || []).forEach(function (j) { if (j.id === id) f = j; }); }); return msFairOf(f); }, takings: msTakings, level: msLevel, plaque: msPlaque, LEVELS: MS_LEVELS, ids: function (shop) { var o = []; shellShopSets(shop).forEach(function (s) { (s.jobs || []).forEach(function (j) { o.push(j.id); }); }); return o; } };';
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });

{
  const T = boot({ hash: '#myshop', store: store({}), ext: EXT });
  const M = T.sandbox.__m, ids = M.ids('logic');
  T.expect(/<h1 class="shell-title">Your shop<\/h1>/.test(T.html()) && /A bench in the shed/.test(T.html()) && /\$0 earned · \$150 more to a stall at the market/.test(T.html()), 'a new player has a bench in the shed and sees what the next step needs');
  T.expect(M.takings().sum === 0 && !/ms-[bsg]"/.test(T.html()) && (T.html().match(/class="shop-tile /g) || []).length >= 15, 'no takings, no plaques, every shop on the wall');
  T.sane('your shop, new');
  T.expect(M.level(0).i === 0 && M.level(149).i === 0 && M.level(150).i === 1 && M.level(9000).next === '' && M.LEVELS.every((l, i) => i === 0 || l[0] > M.LEVELS[i - 1][0]), 'six sizes, rising');
  T.expect(ids.length >= 8, 'the Logic shop has jobs: ' + ids.length);
  const jobs = {};
  ids.forEach((id, i) => { jobs[id] = i === 0 ? { stars: 3, total: 2, verdict: 'proven', bill: 60, fair: 60 } : i === 1 ? { stars: 2, total: 3, verdict: 'hunch' } : i === 2 ? { stars: 0, total: 9, verdict: 'failed', bill: 500, fair: 60 } : { stars: 1, total: 4, verdict: 'proven', bill: 100, fair: 60 }; });
  jobs['not-a-job'] = { stars: 3, bill: 9999 };
  const F = boot({ hash: '#myshop', store: store({ signal: { jobs } }), ext: EXT });
  // A result saved before bills (ids[1]) counts its job's own fair bill, the same a replay would save (2026-12-08 QA).
  const own = F.sandbox.__m.fairOf(ids[1]);
  F.expect(own > 0, 'a job with no bill on record has a fair bill of its own: ' + own);
  const want = 60 + own + (ids.length - 3) * 60;       // a bill run up past the fair one counts as the fair one
  F.expect(F.sandbox.__m.takings().sum === want && F.sandbox.__m.takings().jobs === ids.length - 1, 'each solved job counts its fair bill, never a bill run up past it; no bill counts its own fair bill; an unsolved job and an unknown id count nothing: ' + F.sandbox.__m.takings().sum);
  // A cheaper replay is the better result and replaces the saved bill: the most a job ever counted is kept in
  // save.x.paid, so the shop never shrinks (2026-12-08).
  const saved = F.saved(), jobs2 = JSON.parse(JSON.stringify(jobs)); jobs2[ids[3]] = { stars: 3, total: 2, verdict: 'proven', bill: 40, fair: 60 };
  saved.x.signal.jobs = jobs2;
  const F2 = boot({ hash: '#myshop', store: { 'kaput.v1': JSON.stringify(saved) }, ext: EXT });
  F2.expect(!!saved.x.paid && F2.sandbox.__m.takings().sum === want, 'a cheaper replay leaves the takings as they were: ' + F2.sandbox.__m.takings().sum);
  const F3 = boot({ hash: '#myshop', store: store({ signal: { jobs: jobs2 }, paid: { [ids[3]]: 'x', __proto__: null } }), ext: EXT });
  F3.expect(F3.sandbox.__m.takings().sum === want, 'without a record of what was paid, a job counts its fair bill whatever its bill; a bad record is ignored: ' + F3.sandbox.__m.takings().sum);
  const q = F.sandbox.__m.plaque('logic');
  F.expect(q.cls === 's' && q.name === 'Silver' && /class="shop-tile th-logic on ms-s"/.test(F.html()) && new RegExp('Silver · ' + (ids.length - 1) + '/' + ids.length).test(F.html()), 'most of a shop done: a silver plaque');
  F.sane('your shop, in work');
  jobs[ids[2]] = { stars: 1, total: 9, verdict: 'proven', bill: 30, fair: 30 };
  const G = boot({ hash: '#myshop', store: store({ signal: { jobs } }), ext: EXT });
  G.expect(G.sandbox.__m.plaque('logic').cls === 'g' && /ms-g"/.test(G.html()), 'every job done: gold');
  G.click('go', { to: 'shop-logic' });
  G.expect(/Logic/.test(G.html()) && G.els.app.className.indexOf('screen-shop-logic') >= 0, 'a plaque opens its shop');
  G.hash('#you');
  G.expect(/data-to="myshop"/.test(G.html()), 'You opens it from the big card');
  G.sane('you');
}
[{ signal: 's' }, { signal: { jobs: [1] } }, { signal: { jobs: { 'lg-start': { stars: 3, bill: '<script>' }, 'lg-drive': { stars: 2, bill: -5 }, '__proto__': { stars: 3, bill: 1e99 } } } }].forEach((x, i) => {
  const T = boot({ hash: '#myshop', store: store(x), ext: EXT });
  T.sane('damaged results ' + i);
  T.expect(T.sandbox.__m.takings().sum <= 80 && !/script>/.test(T.html().replace(/<script[\s\S]*?<\/script>/g, '')), 'damaged results ' + i + ': takings stay sane: ' + T.sandbox.__m.takings().sum);
});
boot({}).done('myshop');
