/* Reasons to come back (2026-12-23): one ladder that counts every star (src/ext/shift.js), streak marks and the month,
   the job of the day in front on Play (src/ext/play.js), things to buy for Your shop (src/ext/svc-myshop.js) and the
   way onto a home screen (src/ext/install.js). Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__e = { pts: function () { return shPts(shData()); }, rank: function () { return shRank(shPts(shData())).name; }, stars: shStars, bal: msBalance, kit: msKit, items: MS_ITEMS, miles: SH_MILES, ids: function (shop) { var o = []; shellShopSets(shop).forEach(function (s) { (s.jobs || []).forEach(function (j) { o.push(j.id); }); }); return o; }, key: todayKey, keyBack: function (n) { var p = keyParts(todayKey()); return keyOf(new Date(p[0], p[1], p[2] - n)); }, can: instCan, run: shRun, data: shData, tip: function (g) { app.screen = "sigplay"; app.sig = g; return msTipWatch(g); }, save: function () { return save; } };';
const store = x => ({ 'kaput.v1': JSON.stringify({ sound: false, x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const ids = boot({ ext: EXT }).sandbox.__e.ids('logic');
const keyBack = n => boot({ ext: EXT }).sandbox.__e.keyBack(n);

// ---- one ladder: every star on a set job counts, worked out from the results ----
{
  const jobs = {};
  ids.slice(0, 4).forEach((id, i) => { jobs[id] = { stars: 3 - (i % 2), total: 3, verdict: 'proven', bill: 100, fair: 100 }; });
  jobs[ids[4]] = { stars: 0, total: 9, verdict: 'failed' };
  jobs['not-a-job'] = { stars: 3 };
  const T = boot({ hash: '#home', store: store({ signal: { jobs }, shift: { pts: 30, seeded: 1, rk: 0, seen: 30 } }), ext: EXT });
  const E = T.sandbox.__e;
  T.expect(E.stars() === 10 && E.pts() === 30 + 5 * 10, 'the rank counts the shift’s points and five for every star held: ' + E.pts());
  T.expect(E.rank() === 'Apprentice' && /Rank: Apprentice/.test(toastText(T)) && /A star now counts 5 points\. \+50 points/.test(toastText(T)), 'points not yet shown are said once, with the rank they reach: ' + toastText(T));
  T.expect(T.saved().x.shift.pts === 30 && T.saved().x.shift.seen === 80, 'the stars are not saved as points; what was shown is');
  T.expect(/class="pl-rank"[^>]*aria-label="Rank: Apprentice, 70 points to Technician"/.test(T.html()) && /class="pl-coin"[^>]*>\$420</.test(T.html()), 'Play shows the rank, what the next one needs and the money in hand');
  T.sane('play with a rank');
  const U = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify(T.saved()) }, ext: EXT });
  U.expect(!/points/.test(toastText(U)), 'nothing new: nothing said again');
  U.hash('#you');
  U.expect(/class="yo-name">Apprentice</.test(U.html()) && /70 points to Technician/.test(U.html()), 'You shows the same rank');
  U.sane('you with a rank');
}
// A save from before: no toast for points it already held, and no streak mark paid for old days.
{
  const days = {};
  for (let i = 1; i <= 9; i++) days[keyBack(i)] = { j: 1, t: 0, s: 0, f: 0 };
  const T = boot({ hash: '#home', store: store({ shift: { pts: 90, seeded: 1, days } }), ext: EXT });
  T.expect(!/points|in a row\./.test(toastText(T)) && T.saved().x.shift.pts === 90 && T.saved().x.shift.mile === 7, 'an old save is told nothing and paid nothing; its streak mark is noted: ' + JSON.stringify(T.saved().x.shift.mile));
  T.expect(/class="pl-streak risk"/.test(T.html()) && /9 days<\/b><span>Play to keep it/.test(T.html()), 'a streak with nothing done today says so');
}
// ---- streak marks ----
{
  const days = {};
  days[keyBack(0)] = { j: 0, t: 0, s: 1, f: 0 };
  days[keyBack(1)] = { j: 0, t: 0, s: 1, f: 0 }; days[keyBack(2)] = { j: 0, t: 0, s: 1, f: 0 };
  const T = boot({ hash: '#home', store: store({ shift: { pts: 30, seeded: 1, days, rk: 0, seen: 30, mile: 0 } }), ext: EXT });
  T.expect(/3 days in a row\. \+10 points\./.test(toastText(T)) && T.saved().x.shift.pts === 40 && T.saved().x.shift.mile === 3, 'the third day in a row is marked and paid once: ' + toastText(T));
  const U = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify(T.saved()) }, ext: EXT });
  U.expect(U.saved().x.shift.pts === 40 && !/in a row\./.test(toastText(U)), 'never twice');
  U.expect(/3 days<\/b><span>in a row/.test(U.html()), 'the streak sits beside the job of the day');
  // the Today sheet, the month, and closing
  U.click('pl-day');
  U.expect(/data-dismissible="pl-day-close"/.test(U.html()) && /4 more days to 7 in a row/.test(U.html()) && /data-act="pl-cal"/.test(U.html()), 'the Today sheet says what the next mark needs and offers the month');
  U.click('pl-cal');
  U.expect(/class="cal"/.test(U.html()) && (U.html().match(/<i class="on/g) || []).length >= 1 && /longest run 3/.test(U.html()) && /data-off="-1" disabled/.test(U.html()), 'the month shows the days worked and the longest run; no month after this one');
  U.sane('the month');
  U.click('pl-cal-go', { off: '1' });
  U.expect(/data-off="0"/.test(U.html()) && /class="cal"/.test(U.html()), 'Previous goes a month back');
  U.click('pl-cal-go', { off: '<script>' }); U.click('pl-cal-go', { off: '999' });
  U.expect(/data-off="13" disabled/.test(U.html()), 'a month that is not a number or too far back is held to the range');
  U.click('pl-day-close');
  U.expect(!/class="cal"/.test(U.html()) && !/pl-day-sheet/.test(U.html()), 'the x closes it');
  U.click('pl-cal'); escape(U);
  U.expect(!/class="cal"/.test(U.html()), 'and Escape');
  U.expect(U.saved().x.shift.pts === 40, 'looking changed nothing');
}
// A run that ended: its marks can be earned again.
{
  const T = boot({ hash: '#home', store: store({ shift: { pts: 30, seeded: 1, days: {}, rk: 0, seen: 30, mile: 30 } }), ext: EXT });
  T.expect(T.saved().x.shift.mile === 0 && T.saved().x.shift.pts === 30, 'no streak, no mark held');
}
// ---- the job of the day leads Play ----
{
  const T = boot({ hash: '#home', store: store({}), ext: EXT });
  T.expect(/class="pl-main pl-sky" data-act="sig-daily"/.test(T.html()) && /Today’s job<\/b><span>[^<]+ · the same for everyone/.test(T.html()), 'one job of the day in front, the same for everyone');
  T.expect((T.html().match(/class="pl-tile pl-(sun|mint|rose)"/g) || []).length === 3 && !/class="pl-rank"/.test(T.html()), 'three extras under it; no rank line before there is anything to show');
  T.sane('play, new');
}
// ---- things for the shop ----
{
  const jobs = {};
  ids.slice(0, 3).forEach(id => { jobs[id] = { stars: 3, total: 2, verdict: 'proven', bill: 100, fair: 100 }; });
  const T = boot({ hash: '#home', store: store({ signal: { jobs }, shift: { pts: 0, seeded: 1, rk: 0, seen: 27 } }), ext: EXT });
  const E = T.sandbox.__e;
  T.expect(E.bal().left === 330 && E.bal().tips === 30 && /You can afford the bench lamp\. See Your shop\./.test(toastText(T)) && T.saved().x.shopkit.told === 'lamp', 'on Play, the first thing within reach is said once');
  T.hash('#myshop');
  T.expect(/class="ms-scene"/.test(T.html()) && /with 0 of 10 things in it/.test(T.html()) && /<b>\$330<\/b> to spend · \$30 came as tips/.test(T.html()) && (T.html().match(/class="ms-item can"/g) || []).length === 3, 'Your shop opens on the drawing, the money and the things; three are within reach');
  T.expect(/id="fp-myshop-wall" data-panel="wall" hidden/.test(T.html()), 'the plaques are the other tab');
  T.sane('your shop, the store');
  T.click('ms-item', { id: 'van' });
  T.expect(/data-dismissible="ms-item-close"/.test(T.html()) && /You need \$2,670 more/.test(T.html()) && !/data-act="ms-buy"/.test(T.html()), 'a thing out of reach says what is missing and cannot be bought');
  T.click('ms-buy', { id: 'van' });
  T.expect(!E.kit().own.van && E.bal().left === 330, 'a forged press buys nothing');
  T.click('ms-item-close');
  T.expect(!/ms-item-sheet/.test(T.html()), 'the x closes the thing');
  T.click('ms-item', { id: 'radio' }); escape(T);
  T.expect(!/ms-item-sheet/.test(T.html()) && E.bal().left === 330 && !E.kit().own.radio, 'Escape closes it and buys nothing');
  T.click('ms-item', { id: '__proto__' }); T.click('ms-item', { id: '<script>' });
  T.expect(!/ms-item-sheet/.test(T.html()), 'an unknown thing opens nothing');
  T.click('ms-item', { id: 'radio' }); T.hash('#you'); T.hash('#myshop');
  T.expect(!/ms-item-sheet/.test(T.html()), 'a thing left open is closed by leaving: it is not open on the next visit');
  T.click('ms-item', { id: 'radio' });
  T.expect(/Buy for \$250/.test(T.html()), 'a thing within reach can be bought');
  T.click('ms-buy', { id: 'radio' });
  T.expect(E.kit().own.radio === 1 && E.bal().left === 80 && E.bal().sum === 300 && T.saved().x.shopkit.own.radio === 1 && /Radio bought/.test(toastText(T)), 'buying takes the price from what is left to spend, never from the takings, and is saved');
  T.expect(/with 1 of 10 things in it/.test(T.html()) && /data-id="radio"><b>Radio<\/b><span>✓ Yours/.test(T.html()) && !/ms-item-sheet/.test(T.html()), 'it shows in the shop and on its tile');
  T.click('ms-buy', { id: 'radio' }); T.click('ms-buy', { id: 'board' });
  T.expect(E.bal().left === 80 && !E.kit().own.board, 'not twice, and nothing the money does not cover');
  T.click('fit-tab', { view: 'myshop', tab: 'wall' });
  T.expect(/id="fp-myshop-wall" data-panel="wall">/.test(T.html()), 'the plaques open');
  T.sane('your shop, plaques');
}
[{ shopkit: 's' }, { shopkit: { own: ['van'], told: 5 } }, { shopkit: { own: { van: 1, '<script>': 1, __proto__: { cat: 1 } }, told: '<b>' } }, { shift: { pts: 'x', seen: -4, mile: '7', days: 3 } }, { shift: { seen: 1e99, mile: 8 } }].forEach((x, i) => {
  const T = boot({ hash: '#myshop', store: store(x), ext: EXT });
  T.sane('damaged ' + i);
  const b = T.sandbox.__e.bal();
  T.expect(b.left === 0 && b.sum === 0 && isFinite(T.sandbox.__e.pts()) && !/script>/.test(T.html().replace(/<script[\s\S]*?<\/script>/g, '')), 'damaged ' + i + ': money and points stay sane');
  T.hash('#home'); T.sane('damaged ' + i + ', play');
});
// ---- the clean run: proofs in a row, counted and paid ----
{
  const T = boot({ hash: '#home', store: store({ shift: { pts: 0, seeded: 1, rk: 0, seen: 0 } }), ext: EXT });
  const E = T.sandbox.__e, job = (o, src) => ({ recorded: true, G: Object.assign({ solved: true, verdict: 'proven', wrong: 0, hints: 0 }, o || {}), src: src || { kind: 'job' } });
  T.expect(E.run(job(), true) === '' && E.data().run === 1 && E.data().pts === 0, 'one clean job starts a run and pays nothing yet');
  const g2 = job();
  T.expect(E.run(g2, true) === 'Clean run of 2.' && E.data().pts === 4, 'the second pays two points a job in the run');
  T.expect(E.run(g2, true) === '' && E.data().run === 2, 'a job is counted once');
  T.expect(E.run(job(), false) === 'Clean run of 3.' && E.data().pts === 4, 'a replay that earned nothing new keeps the run and pays nothing');
  T.expect(E.run(job({}, { kind: 'random' }), true) === '' && E.run(job({}, { kind: 'daily', practice: true }), true) === '' && E.data().run === 3, 'a random job or a practice run neither adds nor ends it');
  T.expect(E.run(job({}, { kind: 'daily' }), false) === 'Clean run of 4.' && E.data().pts === 12, 'the day’s real try counts and pays');
  for (let i = 0; i < 3; i++) E.run(job(), true);
  T.expect(E.data().run === 7 && E.data().pts === 12 + 10 * 3, 'the pay stops rising at five jobs');
  T.expect(E.run(job({ verdict: 'hunch' }), true) === 'Clean run ended at 7.' && E.data().run === 0, 'a hunch ends it, and says so');
  E.run(job(), true);
  T.expect(E.run(job({ wrong: 1 }), true) === '' && E.data().run === 0 && E.run(job({ hints: 1 }), true) === '', 'so does a wrong fix or a hint; a short run ends quietly');
  T.expect(E.run(null, true) === '' && E.run({ recorded: true }, true) === '', 'nothing to count: nothing said');
}
// ---- tips: three stars leave a tenth, said once ----
{
  const jobs = { [ids[0]]: { stars: 3, total: 2, verdict: 'proven', bill: 100, fair: 100 }, [ids[1]]: { stars: 2, total: 4, verdict: 'proven', bill: 220, fair: 200 } };
  const T = boot({ hash: '#home', store: store({ signal: { jobs }, shift: { pts: 0, seeded: 1, rk: 0, seen: 15 } }), ext: EXT });
  const E = T.sandbox.__e;
  T.expect(E.bal().tips === 10 && E.bal().sum === 300 && E.bal().left === 310 && !/tipped/.test(toastText(T)), 'a three-star job leaves a tenth of its fair bill; two stars leave nothing; a bill run up counts as the fair one; old tips are not news');
  E.save().x.signal.jobs[ids[1]] = { stars: 3, total: 2, verdict: 'proven', bill: 200, fair: 200 };
  const g = { recorded: true };
  E.tip(g);
  T.expect(/Three stars: the customer tipped \$20\./.test(toastText(T)) && E.kit().tipn === 30, 'a new one is said, with the sum: ' + toastText(T));
  E.tip(g); E.tip({ recorded: true }); E.tip(g);
  T.expect(E.kit().tipn === 30 && E.bal().left === 330, 'once');
  // The third star can come a draw later (the customer's question): the same finished job is looked at again.
  E.save().x.signal.jobs[ids[2]] = { stars: 2, total: 2, verdict: 'proven', bill: 50, fair: 50 };
  const late = { recorded: true };
  E.tip(late);
  E.save().x.signal.jobs[ids[2]].stars = 3;
  E.tip(late);
  T.expect(/tipped \$5\./.test(toastText(T)) && E.kit().tipn === 35, 'a tip that comes with the answer is said then, on the job that earned it: ' + toastText(T));
}
// ---- onto the home screen: only on a page of its own ----
{
  const T = boot({ hash: '#home', store: store({}), ext: EXT });
  T.click('pl-day');
  T.expect(!T.sandbox.__e.can() && !/inst-open/.test(T.html()), 'no offer where the page cannot be installed');
  const loc = { hash: '#home', pathname: '/', search: '', protocol: 'https:' };
  const U = boot({ hash: '#home', store: store({}), ext: EXT, globals: { location: loc } });
  U.click('pl-day');
  U.expect(U.sandbox.__e.can() && /data-act="inst-open"/.test(U.html()), 'on a page of its own, the Today sheet offers it');
  U.click('inst-open');
  U.expect(/Add to Home Screen/.test(U.html()) && /data-dismissible="pl-day-close"/.test(U.html()), 'with no prompt from the browser, a sheet says where to find it');
  U.sane('install sheet');
  escape(U);
  U.expect(!/pl-inst-sheet/.test(U.html()), 'Escape closes it');
  const V = boot({ hash: '#home', store: store({}), ext: EXT, globals: { location: loc, top: {} } });
  V.click('pl-day');
  V.expect(!/inst-open/.test(V.html()), 'never inside another page');
}
boot({}).done('engage');
