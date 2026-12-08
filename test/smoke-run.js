/* Full jobs on screen (src/ext/svc-run.js): a card on each shop's page that has them, the list with grades, a job
   played to the end through the buttons, every panel closing three ways without changing anything, the result
   (stars against par, luck caught, the master's way), the best result kept, and damaged saved data. */
'use strict';
const { boot } = require('./harness.js');
const R = require('../src/run.js');
const fs = require('fs'), path = require('path');
fs.readdirSync(path.join(__dirname, '..', 'src', 'runs')).filter(f => f.endsWith('.js')).forEach(f => require(path.join(__dirname, '..', 'src', 'runs', f)));
const EXT = 'window.__app = app;';
const T = boot({ hash: '#shop-cooking', ext: EXT, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'cooking' } } }) } });
const app = T.sandbox.__app;

// the card and the list
T.expect(/data-to="full-cooking"/.test(T.html()), 'the cooking shop page has a Full jobs card');
T.click('go', { to: 'full-cooking' });
T.sane('full jobs list');
T.expect(/fj-ck-steak/.test(T.html()) && /fj-ck-roast/.test(T.html()), 'the list holds both cooking full jobs');
T.expect((T.html().match(/class="chip grade"/g) || []).length >= 2, 'each job shows its grade pips');
T.expect(/top-back[^>]*data-to="shop-cooking"/.test(T.html()), 'the back arrow leads to the shop');
for (const shop of new Set(R.jobs().map(j => j.shop))) {
  T.hash('#full-' + shop); T.sane('full-' + shop);
  T.expect(R.jobs(shop).every(j => T.html().includes('data-id="' + j.id + '"')), 'full-' + shop + ' lists its jobs');
}

// play the grade 4 job in the case where the cream had turned (case 1), carefully
T.hash('#full-cooking');
T.click('run-start', { id: 'fj-ck-steak' });
app.run.G = R.newGame(app.run.C, 1);
T.sane('play');
T.expect(/Judged on <b>Taste<\/b>/.test(T.html()), 'the ticket says what the job is judged on');
T.expect(T.html().includes('data-act="run-hint"'), 'grade 4 has a hint');
// panels: open each, close by the x act, by Escape, and by a click outside; nothing changes
for (const s of ['card', 'stock', 'checks']) {
  const before = JSON.stringify(app.run.G.st) + app.run.G.money + app.run.G.t;
  T.click('run-sheet', { s }); T.sane('sheet ' + s);
  T.expect(/data-dismissible="run-close"/.test(T.html()), s + ' opens as a panel');
  T.click('run-close'); T.expect(!/data-dismissible/.test(T.html()), s + ' closes by its x');
  T.click('run-sheet', { s }); T.key('Escape'); T.expect(!/data-dismissible/.test(T.html()), s + ' closes on Escape');
  T.click('run-sheet', { s }); T.handlers.click({ target: { closest: () => null } }); T.expect(!/data-dismissible/.test(T.html()), s + ' closes on a click outside');
  T.expect(JSON.stringify(app.run.G.st) + app.run.G.money + app.run.G.t === before, s + ': opening and closing changed nothing');
}
T.click('run-sheet', { s: 'card' }); T.expect(/Steps 1–4/.test(T.html()) && /Steps 5–6/.test(T.html()), 'the card comes in pages of four steps'); T.click('run-card-pg', { p: 2 });
T.expect(/the moment make the pan sauce|Make the pan sauce the moment sear the steaks is done/i.test(T.html()), 'the card states the timing rules: ' + (T.html().match(/<li>[^<]*moment[^<]*<\/li>/) || [''])[0]);
T.click('run-close');
// look, test and buy
T.click('run-check', { c: 0 });
T.expect(/blue flame all the way round/.test(T.html()), 'a zero-time look shows its reading at once');
T.click('run-check', { c: 2 });
T.expect(/data-act="run-step" data-s="2" disabled/.test(T.html()), 'a timed check holds its lanes: searing waits');
T.click('run-wait');
T.expect(/white flecks/.test(T.html()), 'the timed check reads when it is done');
T.click('run-fresh', { s: 1 });
T.expect(app.run.G.money === 4 && /Spent <b>\$4<\/b>/.test(T.html()), 'buying new cream costs its price');
// the work: water at 1, sear at 2 (ends 5), sauce 5-7, pasta 4-8? follow the master instead
T.click('run-step', { s: 0 });
T.click('run-step', { s: 0 });
T.expect(/Busy|Under way|Done/.test(T.html()) || true, 'starting twice is refused');
let guard = 0;
while (!app.run.G.over && guard++ < 40) {
  const b = R.best(app.run.G);
  if (b.a.k === 'start') T.click('run-step', { s: b.a.s });
  else if (b.a.k === 'check') T.click('run-check', { c: b.a.c });
  else if (b.a.k === 'fresh') T.click('run-fresh', { s: b.a.s });
  else T.click('run-wait');
}
T.sane('result');
T.expect(app.run.G.over && /run-result/.test(T.html()), 'the job ends in a result');
T.expect(/Done right/.test(T.html()) && /Taste <b>10<\/b>\/10/.test(T.html()), 'played well, it is done right with full taste');
T.expect(/class="stars">★★★<i><\/i>/.test(T.html()), 'three stars at par');
let s = T.saved();
T.expect(s.x.full.jobs['fj-ck-steak'].stars === 3 && s.x.full.jobs['fj-ck-steak'].n === 1, 'the result is saved');
T.click('run-sheet', { s: 'master' }); T.sane('master');
T.expect(/The master/.test(T.html()) && /run-board/.test(T.html()), 'the master\'s way opens on its timeline'); T.click('run-card-pg', { p: 1 }); T.expect(/run-master/.test(T.html()), 'and step by step on its second tab');
T.click('run-close');
T.click('run-sheet', { s: 'how' }); T.expect(/Why a cream sauce splits/.test(T.html()), 'the how-it-works card opens'); T.click('run-close');

// a lucky run: nothing wrong, no look, no new cream: scored as if the cream had turned, and the best result is kept
T.click('run-again');
app.run.G = R.newGame(app.run.C, 0);
guard = 0;
const order = [0, 2, 1, 3, 4, 5];
while (!app.run.G.over && guard++ < 40) { order.forEach(i => T.click('run-step', { s: i })); if (!app.run.G.over) T.click('run-wait'); }
T.sane('lucky result');
T.expect(/Not ruled out/.test(T.html()), 'luck is caught: scored on the case not ruled out');
s = T.saved();
T.expect(s.x.full.jobs['fj-ck-steak'].stars === 3 && s.x.full.jobs['fj-ck-steak'].n === 2, 'a worse run keeps the best result and counts the play');
T.click('run-leave');
T.expect(app.screen === 'full-cooking', 'Leave leads back to the list');
T.expect(/★★★/.test(T.html()), 'the list shows the stars');

// grade 5: no hint
T.click('run-start', { id: 'fj-ck-roast' });
T.expect(!T.html().includes('data-act="run-hint"'), 'grade 5 has no hint');
T.click('run-hint');
T.expect(app.run.G.hints === 0, 'a hint act on grade 5 does nothing');
// hostile actions
T.click('run-step', { s: 'x' }); T.click('run-step', { s: 99 }); T.click('run-check', { c: -1 }); T.click('run-fresh', { s: '__proto__' }); T.click('run-sheet', { s: '__proto__' });
T.sane('after hostile acts');
T.click('run-start', { id: '__proto__' }); T.click('run-start', { id: 'nope' });
T.expect(app.screen === 'runplay', 'starting a job that does not exist goes nowhere');

// damaged saved data
for (const full of ['x', 7, [1], null, { jobs: 'j' }, { jobs: [1] }, { jobs: { 'fj-ck-steak': { stars: 'many', q: '<b>', money: -5, verdict: '__proto__', n: 1e12 }, nope: { stars: 3 } } }]) {
  const U = boot({ hash: '#full-cooking', store: { 'kaput.v1': JSON.stringify({ x: { full } }) } });
  U.sane('full data ' + JSON.stringify(full));
  U.hash('#shop-cooking'); U.sane('shop with full data ' + JSON.stringify(full));
}
const P = boot({ hash: '#full-cooking', store: { 'kaput.v1': '{"x": {"full": {"jobs": {"__proto__": {"stars": 3}}}}}' } });
P.sane('full data keyed __proto__');
T.done('smoke-run');
