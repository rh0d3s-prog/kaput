/* Fun things you earn (2026-12-23): the Shop life medals and new surprises, titles (src/ext/svc-fun.js), paint for the
   shop's wall by rank (src/ext/svc-myshop.js) and the Deep dive tab of Record (src/ext/stats.js). Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__f = { ach: ACH, fams: ACH_FAMILIES, store: achStore, award: achAward, title: funTitle, titles: funTitles, kit: msKit, paints: MS_PAINTS, rank: msRankNow, data: shData, run: shRun, bestRun: funBestRun, bestDays: funBestDays, ids: function (shop) { var o = []; shellShopSets(shop).forEach(function (s) { (s.jobs || []).forEach(function (j) { o.push(j.id); }); }); return o; }, keyBack: function (n) { var p = keyParts(todayKey()); return keyOf(new Date(p[0], p[1], p[2] - n)); } };';
const store = (x, top) => ({ 'kaput.v1': JSON.stringify(Object.assign({ sound: false, x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }, top || {})) });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const B = boot({ ext: EXT }).sandbox.__f;
const ids = B.ids('logic'), keyBack = B.keyBack;
const days = n => { const d = {}; for (let i = 0; i < n; i++) d[keyBack(i)] = { j: 1, t: 1, s: 1, f: 1 }; return d; };
const got = T => T.saved().x.ach.got;

// ---- the list itself ----
{
  const seen = {};
  let dup = 0, bad = 0;
  B.ach.forEach(a => { if (seen[a.id]) dup++; seen[a.id] = 1; if (!a.title || !a.how || (a.surprise && !a.hint) || !B.fams.some(f => f.id === a.fam)) bad++; });
  const T = boot({ hash: '#achievements', ext: EXT });
  T.expect(!dup && !bad, 'every medal has its own id, a title, a way to earn it and a family');
  T.expect(B.ach.filter(a => a.fam === 'life').length === 8 && B.ach.filter(a => a.surprise).length === 8, 'eight Shop life medals and eight surprises');
  T.expect(T.html().includes('Range and shop life') && T.html().includes('<h2>Shop life</h2>') && T.html().includes('Regular hours'), 'Shop life is drawn with Range and learning');
  T.expect(!T.saved() || !T.saved().x || !T.saved().x.ach || !Object.keys(T.saved().x.ach.got || {}).length, 'a new player holds no medal');
  T.expect(/Your title: <button class="link" data-act="fun-title">none yet</.test(T.html()), 'Achievements says there is no title yet');
  T.sane('achievements, new');
  T.click('fun-title');
  T.expect(/No medals yet/.test(T.html()) && /data-dismissible="fun-title-close"/.test(T.html()), 'the title sheet opens and says how titles are earned');
  T.sane('title sheet, empty');
  escape(T);
  T.expect(!/data-dismissible="fun-title-close"/.test(T.html()), 'Escape closes it');
}

// ---- medals from the shift, the shop and the results ----
{
  const jobs = {};
  ids.slice(0, 6).forEach(id => { jobs[id] = { stars: 3, total: 3, verdict: 'proven', bill: 400, fair: 400 }; });
  const daily = {};
  for (let i = 0; i < 4; i++) daily[keyBack(i)] = { stars: 3, total: 3, verdict: 'proven' };
  const x = { signal: { jobs, daily }, shift: { pts: 200, seeded: 1, days: days(15), seen: 999, mile: 14, run: 2, runBest: 8 }, shopkit: { own: { lamp: 1, sign: 1 }, told: { lamp: 1 }, tipn: 240 } };
  const T = boot({ hash: '#you', store: store(x), ext: EXT });
  const g = got(T), F = T.sandbox.__f;
  T.expect(g['regular-hours'] && g['regular-hours'].t === 2, 'fifteen days in a row: silver Regular hours');
  T.expect(g['full-shift'] && g['full-shift'].t === 2, 'fifteen full shifts: silver Full shift');
  T.expect(g['job-of-the-day'] && g['job-of-the-day'].t === 1, 'four jobs of the day proven: bronze');
  T.expect(g['on-a-roll'] && g['on-a-roll'].t === 2 && F.bestRun() === 8, 'the best clean run counts, not only the one in hand');
  T.expect(g['three-for-three'] && g['three-for-three'].t === 1, 'six jobs at three stars: bronze');
  T.expect(g['keep-the-change'] && g['keep-the-change'].t === 1, 'tips earn Keep the change');
  T.expect(g['home-from-home'] && g['home-from-home'].t === 1 && g['open-sign'] && !g.supervisor && !g['house-calls'], 'the sign earns its surprise; the cat and the van do not');
  T.expect(!g['all-trades'], 'one shop is not all trades');
  T.expect(/^Medal: /.test(toastText(T)) && /Open for business/.test(toastText(T)), 'the medals are announced once: ' + toastText(T).slice(0, 80));
  T.sane('you, with medals');
  const U = boot({ hash: '#you', store: { 'kaput.v1': JSON.stringify(T.saved()) }, ext: EXT });
  U.expect(!/Medal/.test(toastText(U)), 'and not again');

  // titles
  U.hash('#achievements');
  U.click('fun-title');
  const n = (U.html().match(/class="fun-pick/g) || []).length;
  U.expect(n >= 6 && n <= 8 && /data-id="regular-hours"/.test(U.html()), 'the sheet offers the medals held as titles: ' + n);
  U.sane('title sheet');
  U.click('fun-title-close');
  U.expect(!/data-dismissible="fun-title-close"/.test(U.html()) && !U.saved().x.fun.title, 'the x closes it and picks nothing');
  U.click('fun-title');
  U.click('fun-title-pick', { id: 'never-earned' });
  U.click('fun-title-pick', { id: 'house-calls' });
  U.click('fun-title-pick', { id: '__proto__' });
  U.expect(!U.saved().x.fun.title, 'a title not earned cannot be worn');
  U.click('fun-title-pick', { id: 'regular-hours' });
  U.expect(U.saved().x.fun.title === 'regular-hours' && U.sandbox.__f.title() === 'Regular hours' && /Title: Regular hours\./.test(toastText(U)), 'a medal held can be');
  U.expect(/data-act="fun-title">Regular hours</.test(U.html()) && !/data-dismissible="fun-title-close"/.test(U.html()), 'Achievements shows it and the sheet has closed');
  U.hash('#you');
  U.expect(/class="yo-title">Regular hours</.test(U.html()), 'You shows the title beside the rank');
  U.sane('you, titled');
  U.hash('#achievements');
  U.click('fun-title');
  U.expect(/aria-pressed="true">Regular hours</.test(U.html()) && /Wear none/.test(U.html()), 'the worn title is marked, and can be taken off');
  U.click('fun-title-pick', { id: '' });
  U.expect(U.saved().x.fun.title === '' && U.sandbox.__f.title() === '', 'Wear none takes it off');
}

// ---- the longest run keeps a forgiven day after the streak has ended; a medal with no tiers is held once ----
{
  const d = {};
  for (let i = 2; i <= 14; i++) if (i !== 8) d[keyBack(i)] = { j: 1 };          // six days, one missed, six days, then two missed
  const T = boot({ hash: '#you', store: store({ shift: { pts: 120, seeded: 1, days: d, seen: 999 } }), ext: EXT });
  T.expect(T.sandbox.__f.bestDays() === 12, 'a run that used its forgiven day is still 12 long after it ends: ' + T.sandbox.__f.bestDays());
  const d2 = {};
  for (let i = 2; i <= 14; i++) if (i !== 8 && i !== 9) d2[keyBack(i)] = { j: 1 };  // two days missed in the middle: two runs
  const V = boot({ hash: '#you', store: store({ shift: { pts: 110, seeded: 1, days: d2, seen: 999 } }), ext: EXT });
  V.expect(V.sandbox.__f.bestDays() === 6, 'two missed days are not forgiven: ' + V.sandbox.__f.bestDays());
  const U = boot({ hash: '#achievements', store: store({ ach: { got: { 'came-back': { t: 3, at: 1 } } } }), ext: EXT });
  U.expect(U.sandbox.__f.store().got['came-back'].t === 1 && /class="ach-count">1 of /.test(U.html()), 'a medal with no tiers counts once, whatever the save says');
  U.sane('achievements, a one-tier medal saved as gold');
}

// ---- damaged and hostile saved data ----
{
  for (const fun of [null, 7, 'x', [], { title: '<script>alert(1)</script>' }, { title: '__proto__' }, { title: 'x'.repeat(5000) }, { title: { a: 1 } }, { title: 'regular-hours' }]) {
    const T = boot({ hash: '#you', store: store({ fun, shopkit: { own: 'no', paint: '<b>' }, shift: { runBest: 'many', run: -4, days: 9 } }), ext: EXT });
    T.expect(T.sandbox.__f.title() === '' && !/<script>alert/.test(T.html()), 'a damaged title is no title: ' + JSON.stringify(fun).slice(0, 30));
    T.sane('you, damaged fun');
    T.hash('#achievements'); T.sane('achievements, damaged fun');
    T.click('fun-title'); T.sane('title sheet, damaged fun');
    T.hash('#myshop'); T.sane('shop, damaged fun');
    T.expect(T.sandbox.__f.kit().paint === 'plain' && T.sandbox.__f.data().runBest === 0, 'bad paint is plain; a bad best run is none');
    T.hash('#record'); T.sane('record, damaged fun');
  }
}

// ---- the clean run remembers its best ----
{
  const T = boot({ hash: '#home', store: store({ shift: { pts: 0, seeded: 1, run: 4, seen: 0 } }), ext: EXT });
  const F = T.sandbox.__f;
  T.expect(F.data().runBest === 4, 'a save from before the best was kept starts from the run in hand');
  F.run({ recorded: 1, src: { kind: 'job' }, G: { solved: true, verdict: 'proven' } }, true);
  T.expect(F.data().run === 5 && F.data().runBest === 5, 'a clean job raises both');
  F.run({ recorded: 1, src: { kind: 'job' }, G: { solved: false, verdict: 'failed', wrong: 1 } }, false);
  T.expect(F.data().run === 0 && F.data().runBest === 5, 'a miss ends the run and keeps the best');
}

// ---- paint: opened by rank, never bought ----
{
  const T = boot({ hash: '#myshop', store: store({ shift: { pts: 160, seeded: 1, seen: 999 } }), ext: EXT });
  const F = T.sandbox.__f;
  T.expect(F.rank() === 2 && /data-act="ms-paint"/.test(T.html()) && !/class="ms-wall"[^>]*style=/.test(T.html()), 'a Technician has a Paint tile and a plain wall');
  T.click('ms-paint');
  const h = T.html();
  T.expect(/data-dismissible="ms-paint-close"/.test(h) && (h.match(/class="ms-swatch/g) || []).length === F.paints.length, 'the sheet shows every color');
  T.expect(/data-id="mint" aria-pressed="false"/.test(h) && /data-id="sun" disabled/.test(h) && /At Journeyman/.test(h), 'colors up to the rank are open; the next says which rank opens it');
  T.sane('paint sheet');
  T.click('ms-paint-pick', { id: 'night' });
  T.click('ms-paint-pick', { id: 'sun' });
  T.click('ms-paint-pick', { id: 'constructor' });
  T.expect(F.kit().paint === 'plain', 'a locked or unknown color cannot be picked');
  escape(T);
  T.expect(!/data-dismissible="ms-paint-close"/.test(T.html()) && F.kit().paint === 'plain', 'Escape closes and paints nothing');
  T.click('ms-paint'); T.click('ms-paint-close');
  T.expect(!/data-dismissible="ms-paint-close"/.test(T.html()) && F.kit().paint === 'plain', 'so does the x');
  T.click('ms-paint'); T.click('ms-paint-pick', { id: 'mint' });
  T.expect(T.saved().x.shopkit.paint === 'mint' && /class="ms-wall"[^>]*style="fill:#CDEFE3"/.test(T.html()) && /Mint is on the wall\./.test(toastText(T)), 'an open color goes on the wall and is saved');
  T.expect(T.saved().x.shift.pts === 160, 'paint costs nothing');
  T.sane('shop, painted');
  // A save that names a color above its rank keeps the name and draws plain.
  const U = boot({ hash: '#myshop', store: store({ shopkit: { paint: 'night' } }), ext: EXT });
  U.expect(!/class="ms-wall"[^>]*style=/.test(U.html()), 'a color above the rank is not drawn');
  U.sane('shop, color above rank');
}

// ---- Record: Deep dive ----
{
  const log = [];
  const at0 = new Date(2026, 5, 3, 14, 0, 0).getTime();          // a Wednesday afternoon
  for (let n = 0; n < 34; n++) log.push({ k: 'service', id: ids[0], at: at0 + n * 60000, s: n % 5 ? 1 : 0, p: n % 3 ? 1 : 0, c: 3, par: 3, st: n % 3 ? 3 : 2, co: 0, h: 0 });
  const jobs = {}; jobs[ids[0]] = { stars: 3, total: 3, verdict: 'proven', bill: 900, fair: 900 };
  const T = boot({ hash: '#record', store: store({ signal: { jobs, daily: {} }, shift: { pts: 420, seeded: 1, days: days(9), seen: 999, mile: 7, run: 4, runBest: 6 }, shopkit: { own: { lamp: 1 } } }, { log }), ext: EXT });
  T.expect((T.html().match(/data-act="fit-tab" data-view="record"/g) || []).length === 5 && />Deep dive</.test(T.html()), 'Record has a Deep dive tab, last');
  T.click('fit-tab', { view: 'record', tab: 'deep' });
  let h = T.html();
  T.expect(/<dt>Days worked<\/dt><dd>9</.test(h) && /<dt>Longest run<\/dt><dd>9</.test(h) && /<dt>Best clean run<\/dt><dd>6<\/dd><dd class="rec-sub">now at 4</.test(h), 'Habits: days, the longest run of days and the best clean run');
  T.expect(/<dt>You play most<\/dt><dd>Afternoons</.test(h) && /<dt>Busiest day<\/dt><dd>Wednesday</.test(h), 'and when you play');
  T.expect(/<dt>Three stars<\/dt><dd>67%<\/dd><dd class="rec-sub">18 of 27 fixed/.test(h), 'three stars as a share of the jobs fixed');
  T.sane('deep dive, habits');
  T.click('fit-tab', { view: 'rec-deep', tab: 'd1' });
  h = T.html();
  T.expect(/<dt>Points<\/dt><dd>435</.test(h) && /<dt>From stars<\/dt><dd>15</.test(h) && /<dt>From shifts<\/dt><dd>420</.test(h), 'Rank and money: where the points came from');
  T.expect(/<dt>Tips<\/dt><dd>\$90</.test(h) && /<dt>Spent<\/dt><dd>\$60<\/dd><dd class="rec-sub">1 thing for the shop/.test(h), 'and the money: tips and what was spent');
  T.sane('deep dive, money');
  T.click('fit-tab', { view: 'rec-deep', tab: 'd2' });
  h = T.html();
  T.expect((h.match(/data-tens="/g) || []).length === 3 && /Last 10/.test(h) && /21 to 30 back/.test(h), 'Proof: the log in tens, newest first');
  T.sane('deep dive, proof');
  // A short log and hostile lines.
  const bad = [{ k: 'service', id: '<img src=x onerror=1>', at: 'never', s: 1, p: 1, st: 99, c: -4, par: 1e99 }, { k: 'service', at: 8.64e15 * 2, s: 1 }, null, 7];
  const U = boot({ hash: '#record', store: store({ shift: 'x', shopkit: 4, signal: 9 }, { log: bad }), ext: EXT });
  U.click('fit-tab', { view: 'record', tab: 'deep' });
  U.expect(/<dt>You play most<\/dt><dd>–</.test(U.html()), 'no times, no favourite time');
  U.sane('deep dive, damaged');
  U.click('fit-tab', { view: 'rec-deep', tab: 'd2' });
  U.expect(/After ten jobs/.test(U.html()), 'under ten jobs, Proof says what will come');
  U.click('fit-tab', { view: 'rec-deep', tab: 'd1' });
  U.sane('deep dive, damaged money');
}
// The three ranks above Master each open a paint (v90).
{
  const T = boot({ hash: '#myshop', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, shift: { pts: 5600, seeded: 1, seen: 5600, rk: 7, sv: 5 } } }) }, ext: EXT });
  const F = T.sandbox.__f;
  T.expect(F.paints.length === 9 && F.paints.every((p, i) => p[3] === i), 'nine paints, one for each rank');
  T.click('ms-paint');
  const h = T.html();
  T.expect(F.rank() === 7 && /data-id="teal"(?![^>]*disabled)/.test(h) && /data-id="gold"[^>]*disabled[^>]*>[\s\S]*?At Legend/.test(h), 'a Chief tech has Teal; Gold waits at Legend');
  T.sane('paint sheet, nine paints');
  T.click('ms-paint-pick', { id: 'gold' });
  T.expect(F.kit().paint !== 'gold', 'a paint not yet earned cannot be picked');
  T.click('ms-paint-pick', { id: 'teal' });
  T.expect(F.kit().paint === 'teal' && /class="ms-wall"[^>]*style="fill:#7CCFC4"/.test(T.html()), 'Teal goes on the wall');
}
// ---- the title sheet in pages: more medals than one page holds ----
{
  const held = {};
  ['called-it', 'on-par', 'spring', 'fair-bill', 'no-comebacks', 'no-cannon', 'good-ear', 'reader', 'manual', 'came-back', 'lucky-read'].forEach(id => { held[id] = { t: 1, at: 1 }; });
  const T = boot({ hash: '#achievements', store: store({ ach: { got: held } }), ext: EXT + 'window.__app = app; window.__draw = render;' });
  const F = T.sandbox.__f, A = T.sandbox.__app, all = F.titles().length;
  const picks = () => [...T.html().matchAll(/class="fun-pick[^"]*" data-act="fun-title-pick" data-id="([^"]+)"/g)].map(m => m[1]);
  const chip = n => T.html().includes('<span class="chip">' + n + ' of 2</span>');
  T.expect(all > 8 && all <= 16, 'more titles than one page of eight, and no more than two pages: ' + all);
  T.click('fun-title');
  const p1 = picks();
  T.expect(p1.length === 8 && chip(1), 'the first page holds eight titles and says 1 of 2: ' + p1.length);
  T.expect(/data-act="fun-title-page" data-d="-1" disabled>Previous</.test(T.html()) && /data-act="fun-title-page" data-d="1">Next</.test(T.html()), 'on the first page Previous is off and Next is on');
  T.sane('title sheet, page 1 of 2');
  T.click('fun-title-page', { d: 1 });
  const p2 = picks();
  T.expect(p2.length === all - 8 && chip(2) && p2.every(id => p1.indexOf(id) < 0), 'Next shows the rest: ' + p2.join(','));
  T.expect(/data-act="fun-title-page" data-d="-1">Previous</.test(T.html()) && /data-act="fun-title-page" data-d="1" disabled>Next</.test(T.html()), 'on the last page Next is off and Previous is on');
  T.sane('title sheet, page 2 of 2');
  T.click('fun-title-page', { d: 1 });
  T.expect(chip(2) && A.funTitlePg === 1 && picks().join(',') === p2.join(','), 'Next on the last page stays there');
  T.click('fun-title-page', { d: -1 }); T.click('fun-title-page', { d: -1 }); T.click('fun-title-page', { d: -1 });
  T.expect(chip(1) && A.funTitlePg === 0 && picks().join(',') === p1.join(','), 'Previous goes back and stops at the first page');
  A.funTitlePg = 99; T.sandbox.__draw();
  T.expect(chip(2) && picks().join(',') === p2.join(','), 'a page number past the end draws the last page');
  T.click('fun-title-page', { d: -1 });
  T.expect(chip(1) && A.funTitlePg === 0, 'and a step from there is taken from the page on the screen');
  T.click('fun-title-page', { d: 1 }); T.click('fun-title-pick', { id: p2[0] });
  T.expect(T.saved().x.fun.title === p2[0] && F.title() !== '', 'a title on the second page can be worn');
}
boot({}).done('fun');

