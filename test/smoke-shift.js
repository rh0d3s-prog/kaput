/* The shift, the rank and the streak (src/ext/shift.js), and today's Triage run (src/ext/triage.js): the card on
   Today and its tasks; points paid once; ranks; a streak that forgives one missed day in seven; the day's run is the
   same boards for everyone and can be played once; saved data read defensively. Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__s = { app: app, data: shData, rank: shRank, streak: shStreak, watch: shWatch, sync: shSync, sig: sigData, tri: triData, RANKS: SH_RANKS };';
const keyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return keyOf(d); };
const KEY = ago(0);
const jobs = n => { const j = {}; for (let i = 0; i < n; i++) j['j' + i] = { stars: 2, total: 3, verdict: 'proven' }; return j; };
const rec = { verdict: 'proven', stars: 3, total: 2, par: 2 };
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });
const card = T => { T.click('pl-day'); const m = (/<section class="tcard[^"]*tcard-shift"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0]; T.click('pl-day-close'); return m; };

/* ---------- the card ---------- */
{
  const T = boot({ hash: '#home', store: store({}), ext: EXT });
  const c = card(T);
  T.expect(/Shift · 0 of 3</.test(c) && /0 days in a row/.test(c) && /data-act="sig-daily">Job</.test(c) && /data-act="pl-shop-go">Shop</.test(c) && /data-to="sprint">Triage</.test(c), 'a new player with a shop: three tasks, Triage among them from the first day');
  T.expect(/<b>Trainee<\/b> <span class="muted">0 days in a row<\/span>/.test(c) && /50 to Apprentice\. /.test(c) && /Do one task to start a streak/.test(c), 'the rank and what the next one needs');
  T.expect(/aria-label="0 of the last 7 days worked"/.test(c), 'the week, empty');
  T.sane('today, new');
  const N = boot({ hash: '#home', ext: EXT });
  N.expect(/data-act="shop-pick">Pick a shop</.test(N.html()), 'with no shop, Play asks for one');
}
{
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: {} } }), ext: EXT });
  const c = card(T);
  T.expect(/Shift · 0 of 3/.test(c) && /data-act="go" data-to="sprint">Triage</.test(c), 'once Sprint is open, Triage is the third task');
  T.click('go', { to: 'sprint' });
  T.expect(/<h1>Sprint<\/h1>/.test(T.html()), 'its chip opens Sprint');
}

/* ---------- points, paid once ---------- */
{
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: { [KEY]: rec, [ago(1)]: rec, 'junk': rec } } }), ext: EXT });
  const X = T.sandbox.__s;
  let d = X.data();
  T.expect(d.pts === 20 && d.seeded === 1 && d.days[KEY].j === 1 && d.days[ago(1)].j === 1, 'an older save is paid once for the daily jobs it holds: ' + d.pts);
  T.hash('#work'); T.hash('#home');
  T.expect(X.data().pts === 20, 'drawing Today again pays nothing');
  T.expect(/Shift · 1 of 3</.test(card(T)) && /2 days in a row/.test(card(T)) && /class="shift-task on"><i aria-hidden="true">✓<\/i>Job/.test(card(T)), 'the job is ticked and the streak counts both days');
  X.watch({ recorded: true, G: { solved: true }, src: { kind: 'random' } });
  T.expect(X.sync() === 0, 'a random job is not a shop job');
  X.watch({ recorded: true, G: { solved: false }, src: { kind: 'job' } });
  T.expect(X.sync() === 0, 'nor is a set job that was not solved');
  const g = { recorded: true, G: { solved: true }, src: { kind: 'job' } };
  X.watch(g);
  T.expect(X.data().pts === 30 && X.data().days[KEY].s === 1, 'a set job solved is today’s shop job: ten points');
  X.watch(g); X.watch({ recorded: true, G: { solved: true }, src: { kind: 'job' } });
  T.expect(X.sync() === 0 && X.data().pts === 30, 'the same job is seen once, and a second job the same day pays nothing more');
  T.hash('#work'); T.hash('#home');
  T.expect(/Shift · 2 of 3/.test(card(T)), 'two of three');
}
{
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: { [KEY]: rec } }, tri: { days: { [KEY]: { score: 400, right: 3 } } }, shift: { seeded: 1, pts: 0, days: { [KEY]: { s: 1 } } } }), ext: EXT });
  const X = T.sandbox.__s, d = X.data();
  T.expect(d.pts === 40 && d.days[KEY].f === 1 && d.days[KEY].j === 1 && d.days[KEY].t === 1, 'a whole shift: the two tasks not yet paid, and twenty for the shift (the shop job was paid before): ' + d.pts);
  T.expect(/Shift · 3 of 3/.test(card(T)) && !/<button class="shift-task"/.test(card(T)), 'all three ticked, none a button');
  T.sane('today, shift done');
  T.expect(T.saved().x.shift.pts === 40, 'it is saved');
}
{
  // A bench left open for days: the job of the day proven late is saved under the day it was started, and paid there.
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: { [ago(3)]: rec, [ago(5)]: rec } }, shift: { seeded: 1, pts: 0, days: {} } }), ext: EXT });
  const X = T.sandbox.__s;
  T.expect(X.data().pts === 0, 'a day’s job from days ago, with no bench open, pays nothing by itself');
  const was = X.app.sig;
  X.app.sig = { recorded: true, G: { solved: true }, src: { kind: 'daily', key: ago(5), practice: true } };
  T.expect(X.sync() === 0, 'a practice run of an old day pays nothing');
  X.app.sig = { recorded: true, G: { solved: true }, src: { kind: 'daily', key: ago(3) } };
  T.expect(X.sync() === 10 && X.data().days[ago(3)].j === 1 && X.data().pts === 10, 'the day’s job started three days ago and proven now pays its Job task under its own day');
  T.expect(X.sync() === 0 && X.data().pts === 10 && !(X.data().days[ago(5)] && X.data().days[ago(5)].j), 'once, and no other old day with it');
  X.app.sig = was;
}

/* ---------- share today, and tomorrow's job ---------- */
{
  const N = boot({ hash: '#home', store: store({}), ext: EXT });
  N.expect(!/data-act="sh-share"/.test(N.html()) && !/tcard-tom/.test(N.html()), 'nothing done: nothing to share, and no word of tomorrow yet');
  const share = 'Kaput service daily ' + KEY + '\nPROVEN ★★★  2 vs par 2\n🟩🟩✅';
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: { [KEY]: Object.assign({ share }, rec), [ago(1)]: rec } }, tri: { days: { [KEY]: { score: 400, right: 3, streak: 3 } } } }), ext: EXT + 'window.__sh = { text: shShareText, tom: shTomorrow };' });
  T.expect(/data-act="sh-share" aria-label="Share today"/.test(card(T)), 'a day with a task done can be shared');
  const text = T.sandbox.__sh.text(), lines = text.split('\n');
  T.expect(lines[0] === 'Kaput · ' + KEY && /^Shift 2 of 3 · 2 days in a row · Trainee$/.test(lines[1]), 'it leads with the day, the shift, the streak and the rank: ' + lines[1]);
  T.expect(lines[2] === 'Job: PROVEN ★★★  2 vs par 2' && lines[3] === '🟩🟩✅' && lines[4] === 'Sprint: 400 points, best streak 3', 'the job line, its squares and the Sprint score');
  T.expect(/^Week: (🟩|🟦|⬜){7}$/u.test(lines[5]) && /🟩🟩$/u.test(lines[5]) && /^https:\/\/[\w-]+\.github\.io\/[\w-]+\/$/.test(lines[6]), 'the week and where to play: ' + lines[5]);
  const tm = T.sandbox.__sh.tom();
  T.expect(tm && tm.title && text.indexOf(tm.title) < 0, 'the text says nothing of tomorrow');
  T.click('pl-day');
  T.expect(/class="muted tcard-tom">Tomorrow: <b>/.test(T.html()), 'with today’s job done, the day\'s sheet names tomorrow’s');
  T.click('sh-share');
  T.expect(T.sandbox.document.getElementById('copybox-text').value === text, 'Share today opens the copy box with it');
  T.sane('today, share open');
  const O = boot({ hash: '#home', store: store({ signal: { daily: { [KEY]: { verdict: '<script>', stars: 99, share: 7 } } } }), ext: 'window.__sh = { text: shShareText };' });
  O.expect(/^Kaput · /.test(O.sandbox.__sh.text()) && !/script/.test(O.sandbox.__sh.text()), 'a damaged record still gives a plain text: ' + O.sandbox.__sh.text().split('\n')[2]);
  O.sane('today, damaged daily record');
}

/* ---------- ranks ---------- */
{
  const T = boot({ hash: '#home', store: store({}), ext: EXT });
  const X = T.sandbox.__s;
  T.expect(X.rank(0).name === 'Trainee' && X.rank(49).name === 'Trainee' && X.rank(50).name === 'Apprentice' && X.rank(149).left === 1 && X.rank(150).name === 'Technician', 'ranks start at their thresholds');
  T.expect(X.rank(1500).name === 'Master' && X.rank(1e7).next === '' && X.rank(1e7).left === 0, 'Master at 1500; the top has no next');
  T.expect(X.RANKS.length === 9 && X.rank(1500).next === 'Foreman' && X.rank(8999).name === 'Chief tech' && X.rank(9000).name === 'Legend' && X.RANKS.every((r, i) => i === 0 || r[0] > X.RANKS[i - 1][0]), 'nine ranks, rising; three above Master');
  const M = boot({ hash: '#home', store: store({ shift: { seeded: 1, pts: 99999 } }) });
  M.expect(/<b>Legend<\/b>/.test(card(M)) && !/ to [A-Z][a-z]+\. /.test(card(M)), 'the top rank shows no next');
}

/* ---------- the streak and its freeze ---------- */
{
  const T = boot({ hash: '#home', store: store({}), ext: EXT });
  const X = T.sandbox.__s;
  const run = offs => { const days = {}; offs.forEach(n => { days[ago(n)] = { j: 0, t: 0, s: 1, f: 0 }; }); return X.streak({ days }, { daily: {} }, KEY); };
  T.expect(run([]).n === 0 && run([]).ready, 'no days, no streak');
  T.expect(run([0, 1, 2]).n === 3 && run([1, 2]).n === 2, 'days in a row; an unplayed today does not break it');
  let s = run([0, 1, 3, 4]);
  T.expect(s.n === 4 && s.ice[ago(2)] === 1 && !s.ready, 'one missed day is forgiven, and the freeze is then used');
  T.expect(run([0, 1, 4, 5]).n === 2, 'two missed days in a row end it');
  T.expect(run([0, 2, 4, 5]).n === 2, 'a second miss inside seven days ends it');
  s = run([0, 1, 2, 3, 4, 5, 6, 7, 9, 10]);
  T.expect(s.n === 10 && s.ready, 'a freeze used more than a week ago is ready again');
  s = run([0, 2, 3, 4, 5, 6, 7, 8, 10, 11]);
  T.expect(s.n === 10 && Object.keys(s.ice).length === 2, 'misses a week apart are both forgiven');
  T.expect(run([2, 3]).n === 2 && run([2, 3]).ice[ago(1)] === 1, 'yesterday missed, today not yet played: the freeze holds it');
  T.expect(run([3, 4]).n === 0, 'two days away and it is gone');
  T.expect(X.streak({ days: {} }, { daily: { [KEY]: rec, [ago(1)]: rec } }, KEY).n === 2, 'the daily job alone keeps a streak, as before');
  const W = boot({ hash: '#home', store: store({ shift: { seeded: 1, days: { [KEY]: { s: 1 }, [ago(1)]: { t: 1 }, [ago(3)]: { j: 1 } } } }) });
  W.expect(/3 days in a row/.test(card(W)) && /This week’s missed day is used/.test(card(W)) && /<i class="ice">/.test(card(W)) && /aria-label="3 of the last 7 days worked"/.test(card(W)), 'the card shows the frozen day');
  W.sane('today, frozen day');
}

/* ---------- today's Triage run ---------- */
{
  const st = () => store({ signal: { jobs: jobs(3), daily: {} } });
  const T = boot({ hash: '#sprint', store: st(), ext: EXT });
  const X = T.sandbox.__s;
  T.expect(/data-act="tri-start" data-daily="1">Today’s run</.test(T.html()) && /data-act="tri-start">Free run</.test(T.html()), 'Sprint offers today’s run and a free run');
  T.click('tri-start', { daily: '1' });
  const r = X.app.tri;
  T.expect(r && r.active && r.daily === KEY && X.tri().days[KEY].score === 0, 'starting it writes the day down at once');
  const first = JSON.stringify(r.b.rig);
  T.click('tri-tap', { s: 'p' + r.b.cul });
  T.expect(r.score > 0 && r.right === 1, 'a right tap scores');
  T.click('tri-end');
  T.expect(X.tri().days[KEY].score === r.score && X.tri().days[KEY].right === 1, 'the run is banked under the day');
  T.expect(/Triage · today’s run/.test(T.html()) && />Free run</.test(T.html()), 'the result names it');
  T.click('tri-start', { daily: '1' });
  T.expect(X.app.tri === r && !r.active, 'the day’s run cannot be started twice');
  const A = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify(T.saved()) } });
  A.expect(!/data-daily/.test(A.html()) && new RegExp('Today’s run: <b>' + r.score + '</b>').test(A.html()), 'afterwards Sprint shows the score and offers only free runs');
  A.sane('sprint, day played');
  T.click('tri-start');
  T.expect(X.app.tri.active && X.app.tri.daily === '' && X.app.tri !== r, 'a free run is not the day’s');
  T.click('tri-end');
  T.expect(X.tri().days[KEY].score === r.score, 'and leaves the day’s result alone');
  T.hash('#home');
  T.expect(/class="shift-task on"><i aria-hidden="true">✓<\/i>Triage/.test(card(T)) && X.data().days[KEY].t === 1, 'the shift ticks Triage');

  const U = boot({ hash: '#sprint', store: st(), ext: EXT });
  U.click('tri-start', { daily: '1' });
  U.expect(JSON.stringify(U.sandbox.__s.app.tri.b.rig) === first, 'another player gets the same first board');
  U.hash('#work');
  U.runTimers();
  const V = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify(U.saved()) } });
  V.expect(!/data-daily/.test(V.html()), 'leaving mid-run spends the day’s run');
}

/* ---------- which days are kept: today's run is never pushed out by keys dated after today ---------- */
{
  const day = { score: 100, right: 1, wrong: 0, streak: 1, step: 1 };
  const days = { [KEY]: { score: 500, right: 3, wrong: 0, streak: 3, step: 2 } };
  for (let n = 1; n <= 70; n++) days[ago(n)] = day;
  for (let n = 1; n <= 60; n++) days[ago(-n)] = day;         // an imported save, or a clock that was ahead
  const T = boot({ hash: '#sprint', store: store({ signal: { jobs: jobs(3), daily: {} }, tri: { days } }), ext: EXT });
  const kept = T.sandbox.__s.tri().days;
  T.expect(!!kept[KEY] && kept[KEY].score === 500, 'with sixty keys dated after today in the save, today’s run is still there');
  T.expect(!/data-daily/.test(T.html()) && /Today’s run: <b>500<\/b>/.test(T.html()), 'so the day’s run is not offered a second time');
  T.expect(Object.keys(kept).length <= 60 && !!kept[ago(1)] && !!kept[ago(-1)] && !kept[ago(70)], 'at most sixty days are kept: the latest up to today, and the nearest after it');
  T.sane('sprint, days after today in the save');
  const d2 = {};
  for (let n = 0; n <= 59; n++) d2[ago(n)] = day;
  d2[ago(-1)] = { score: 700, right: 4, wrong: 0, streak: 4, step: 3 };   // played, then the clock or time zone stepped back a day
  const U = boot({ hash: '#sprint', store: store({ signal: { jobs: jobs(3), daily: {} }, tri: { days: d2 } }), ext: EXT });
  const k2 = U.sandbox.__s.tri().days;
  U.expect(!!k2[ago(-1)] && k2[ago(-1)].score === 700 && !!k2[KEY] && Object.keys(k2).length === 60 && !k2[ago(59)], 'with sixty days up to today, tomorrow’s run keeps its place and the oldest day makes room');
}

/* ---------- the shift's own days: today's record is never pushed out by keys dated after today ---------- */
{
  const days = { [KEY]: { j: 1 }, [ago(1)]: { s: 1 } };
  for (let n = 1; n <= 4000; n++) days[ago(-n)] = { s: 1 };  // an imported save, or a clock that was far ahead
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: { [KEY]: rec } }, shift: { seeded: 1, pts: 10, days } }), ext: EXT });
  const X = T.sandbox.__s;
  let d = X.data();
  T.expect(!!d.days[KEY] && d.days[KEY].j === 1 && d.pts === 10, 'with four thousand keys dated after today in the save, today’s record is still there and its job is not paid again: ' + d.pts);
  T.hash('#work'); T.hash('#home');
  d = X.data();
  T.expect(!!d.days[KEY] && d.days[KEY].j === 1 && d.pts === 10 && X.sync() === 0 && T.saved().x.shift.pts === 10, 'two more draws pay nothing: ' + d.pts);
  T.expect(Object.keys(d.days).length <= 4000 && !!d.days[ago(1)] && !!d.days[ago(-1)] && !d.days[ago(-4000)], 'at most four thousand days are kept: the latest up to today, then the nearest after it');
  T.expect(/class="shift-task on"><i aria-hidden="true">✓<\/i>Job/.test(card(T)), 'and the card still ticks the job');
}

/* ---------- a set job recorded on the way out (a comeback left waiting) is seen by the shift, once ---------- */
{
  const T = boot({ hash: '#home', store: store({ shift: { seeded: 1, pts: 0, run: 3, days: {} } }), ext: EXT + 'window.__j = sigFindJob;' });
  const X = T.sandbox.__s, jb = T.sandbox.__j('garage', 'g-bulbs').job, lamp = jb.rig.parts.findIndex(p => p.n === 'Left lamp');
  T.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  T.click('sig-sel', { s: 'p' + lamp }); T.click('sig-fix');
  if (T.has('sig-mode')) T.click('sig-mode', { mode: 0 });
  T.click('sig-fix-yes');
  const g = X.app.sig;
  T.expect(!!g && g.G.verdict === 'comeback' && !g.recorded && X.data().run === 3 && X.data().pts === 0, 'a fix that only holds for now: nothing is recorded yet, and the clean run of 3 stands');
  T.click('sig-leave');
  T.expect(g.recorded && !X.app.sig && T.saved().x.signal.jobs['g-bulbs'].verdict === 'comeback', 'leaving records the comeback and clears the bench');
  T.expect(X.data().run === 0 && X.data().runBest === 3, 'the shift sees the job that left: the comeback ends the clean run, and the best is kept');
  T.expect(X.data().pts === 10 && X.data().days[KEY].s === 1, 'and it is today’s shop job, as it is when it stays on the bench: ' + X.data().pts);
  T.hash('#work'); T.hash('#home');
  T.expect(X.data().pts === 10 && X.data().run === 0 && T.saved().x.shift.pts === 10, 'the same bench is not counted again on later draws: ' + X.data().pts);
}

/* ---------- damaged data ---------- */
[{ shift: 's', tri: { days: 'd' } }, { shift: { pts: '<b>', seeded: 'x', days: [1] } }, { shift: { pts: -5, days: { junk: { j: 1 }, [KEY]: 7, [ago(1)]: { j: '<i>', s: 1e9 } } }, tri: { days: { [KEY]: { score: '<script>', step: 99 }, junk: {}, [ago(2)]: null } } }].forEach((x, i) => {
  const T = boot({ hash: '#home', store: store(Object.assign({ signal: { jobs: jobs(3), daily: {} } }, x)), ext: EXT });
  T.sane('damaged shift data ' + i);
  T.expect(!!card(T), 'damaged shift data ' + i + ': the card still draws');
  T.hash('#sprint'); T.sane('damaged day data ' + i + ', sprint');
  T.hash('#playtest'); T.sane('damaged shift data ' + i + ', report');
});
{
  const T = boot({ hash: '#home', store: { 'kaput.v1': '{"x": {"shop": {"id": "logic"}, "shift": {"__proto__": {"pts": 9}, "days": {"__proto__": {"j": 1}}}, "tri": {"days": {"__proto__": {"score": 5}}}}}' }, ext: EXT });
  T.sane('shift data keyed __proto__');
  T.expect(T.sandbox.__s.data().pts === 0 && ({}).pts === undefined, 'a __proto__ key pays nothing and pollutes nothing');
}
{
  const T = boot({ hash: '#home', store: store({ signal: { jobs: jobs(3), daily: {} }, srush: { best: { clock: 4, survival: 2 }, runs: 3, proven: 6 } }) });
  T.hash('#svc-rush');
  T.expect(T.els.app.className.indexOf('screen-home') >= 0 || /pl-today/.test(T.html()), 'Rush is gone: its address falls back to Today');
  T.expect(T.saved().x.srush.runs === 3, 'and what a player saved there is kept');
  T.hash('#work'); T.click('shell-sub', { sec: 'work', sub: 'Challenges' });
  T.expect(!/svc-rush|>Rush</.test(T.html()) && /data-to="sprint"/.test(T.html()), 'Challenges holds Sprint, not Rush');
}
boot({}).done('shift');
