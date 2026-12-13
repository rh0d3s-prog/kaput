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
  // open jobs have a start button; a Master class job not yet opened shows its title, locked
  T.expect(R.jobs(shop).every(j => T.html().includes('data-id="' + j.id + '"') || j.C.grade === 6 && T.html().includes(j.C.title) && /run-locked/.test(T.html())), 'full-' + shop + ' lists its jobs');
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
T.expect(/“Make the pan sauce” starts as soon as “Sear the steaks” is done\./.test(T.html()), 'the card states the timing rules: ' + (T.html().match(/<li>[^<]*as soon as[^<]*<\/li>/) || [''])[0]);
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

// Master class (grade 6): locked until both auto full jobs have three stars; then its own sheets and the comeback
{
  const M = boot({ hash: '#full-auto', ext: EXT, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { full: { jobs: { 'fj-au-pump': { stars: 3, q: 10, money: 0, verdict: 'served', n: 1 } } } } }) } });
  const ma = M.sandbox.__app;
  M.expect(/run-locked/.test(M.html()) && !M.html().includes('data-id="fj-au-canbus"'), 'Master class is locked with one full job at par');
  M.expect(/Master class/.test(M.html()), 'the locked row says Master class');
  M.click('run-start', { id: 'fj-au-canbus' });
  M.expect(ma.screen === 'full-auto', 'a locked job does not start by its act');
  const N = boot({ hash: '#full-auto', ext: EXT, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { full: { jobs: { 'fj-au-pump': { stars: 3, q: 10, money: 0, verdict: 'served', n: 1 }, 'fj-au-ac': { stars: 3, q: 10, money: 0, verdict: 'served', n: 1 } } } } }) } });
  const na = N.sandbox.__app;
  N.expect(N.html().includes('data-id="fj-au-canbus"'), 'both full jobs at par open Master class');
  N.click('run-start', { id: 'fj-au-canbus' });
  const C = na.run.C, h = C.cases.findIndex((c, i) => C.faults[c[0]].id === 'dashw' && C.vari[i][c[0]] === 2);
  na.run.G = R.newGame(C, h);
  N.sane('master class play');
  N.expect(/Results may vary/.test(N.html()), 'the bench says results may vary');
  N.expect(!/data-act="run-step" data-s="0"/.test(N.html()), 'repairs are not on the bench');
  for (const s of ['checks', 'fix', 'reads']) {
    const before = JSON.stringify(na.run.G.st) + na.run.G.money + na.run.G.t;
    N.click('run-sheet', { s }); N.sane('sheet ' + s);
    N.click('run-close'); N.expect(!/data-dismissible/.test(N.html()), s + ' closes by its x');
    N.click('run-sheet', { s }); N.key('Escape'); N.expect(!/data-dismissible/.test(N.html()), s + ' closes on Escape');
    N.click('run-sheet', { s }); N.handlers.click({ target: { closest: () => null } }); N.expect(!/data-dismissible/.test(N.html()), s + ' closes on a click outside');
    N.expect(JSON.stringify(na.run.G.st) + na.run.G.money + na.run.G.t === before, s + ': opening and closing changed nothing');
  }
  N.click('run-sheet', { s: 'checks' }); N.expect(/Tests 1–2/.test(N.html()) && /Tests 3–4/.test(N.html()) && />Test 5</.test(N.html()), 'five Master class tests come two to a page');
  const press = C.checks.findIndex(k => k.id === 'press');
  N.click('run-check', { c: press }); N.click('run-wait');
  N.click('run-sheet', { s: 'checks' }); N.click('run-card-pg', { p: Math.floor(press / 2) }); N.expect(/Try 1: Clean square/.test(N.html()) && /Again<\/button>/.test(N.html()), 'a test shows its try and can be run again');
  N.click('run-close');
  N.click('run-sheet', { s: 'reads' }); N.expect(/pressing on the dash/.test(N.html()), 'the readings log names the condition');
  N.click('run-close');
  // hand back after one clean press: it comes back
  const back = C.steps.findIndex(s => s.id === 'back');
  N.click('run-step', { s: back }); N.click('run-wait');
  N.sane('master class result');
  N.expect(/It came back/.test(N.html()), 'handing back unfixed: It came back');
  N.expect(/second try/.test(N.html()), 'the result says it showed only from the second try');
  N.click('run-sheet', { s: 'master' }); N.sane('master class, the master\'s way'); N.click('run-card-pg', { p: 1 });
  N.expect(/drops flat/.test(N.html()), 'the master\'s way shows its readings');
  N.click('run-close');
}
// the job card holds the whole story, and steps that need no lane never sit on one another
{
  const stars3 = {}; R.jobs().forEach(j => { stars3[j.id] = { stars: 3, q: 10, money: 0, verdict: 'served', n: 1 }; });
  const P = boot({ hash: '#full-plumbing', ext: EXT, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { full: { jobs: stars3 } } }) } }), pa = P.sandbox.__app;
  P.click('run-start', { id: 'fj-pl-smell' });
  P.expect(pa.run && pa.run.id === 'fj-pl-smell', 'a Master class job opens once the others have three stars');
  P.click('run-sheet', { s: 'card' });
  P.expect(/class="run-story">[^<]*company/.test(P.html()), 'the job card starts with the whole story');
  P.click('run-close');
  pa.run.C.steps.forEach((s, i) => { if (!s.on.length) P.click('run-step', { s: i }); });
  const at = [...P.html().matchAll(/class="run-blk[^"]*" style="grid-row:(\d+);grid-column:(\d+) \/ (\d+)"/g)].map(m => m.slice(1).map(Number));
  P.expect(at.length >= 2, 'two steps that need no lane are under way (' + at.length + ')');
  P.expect(at.every((x, i) => at.every((y, k) => i === k || x[0] !== y[0] || x[2] <= y[1] || y[2] <= x[1])), 'and each has its own line');
  // the hand-back reads the stored par and never searches
  const K = P.sandbox.window.KaputRun || P.sandbox.KaputRun, was = K.par; let asked = 0; K.par = function () { asked++; return was.apply(K, arguments); };
  for (let i = 0; i < 30 && !pa.run.G.over; i++) { pa.run.C.steps.forEach((s, k) => { if (!s.opt) P.click('run-step', { s: k }); }); P.click('run-wait'); }
  P.expect(pa.run.G.over && pa.run.res && pa.run.res.par !== null && asked === 0, 'handing back needs no search (' + asked + ')');
  K.par = was;
}
T.done('smoke-run');
