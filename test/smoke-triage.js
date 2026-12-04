/* Sprint and Triage (src/ext/triage.js): locked until three jobs are solved; a run shows a board whose readings
   leave one part; a right tap scores by step, speed and streak and moves up; a wrong tap costs time and a step and
   shows the part; the clock, leaving and End run bank the run; saved data is read defensively. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');

const EXT = 'window.__t = { app: app, board: triBoard, points: triPoints, data: triData, LEVEL: TRI_LEVEL };';
const solved = n => { const jobs = {}; for (let i = 0; i < n; i++) jobs['j' + i] = { stars: 2, total: 3, verdict: 'proven' }; return { 'kaput.v1': JSON.stringify({ x: { signal: { jobs } } }) }; };
const root = T => T.els.app.className;

/* ---------- locked, then open ---------- */
{
  const L = boot({ hash: '#sprint', ext: EXT });
  L.expect(/<h1>Sprint<\/h1>/.test(L.html()) && /Opens once you have solved 3 jobs/.test(L.html()) && !/data-act="tri-start"/.test(L.html()), 'with nothing solved, Sprint says what opens it and offers no start');
  L.click('tri-start');
  L.expect(!L.sandbox.__t.app.tri, 'a start pressed anyway does nothing');
  L.sane('sprint locked');
  L.hash('#work'); L.click('shell-sub', { sec: 'work', sub: 'Challenges' });
  const two = boot({ hash: '#sprint', store: solved(2) });
  two.expect(/You have 2\./.test(two.html()), 'two solved jobs are counted and still locked');
}

/* ---------- boards: fair, one suspect, bigger with the step ---------- */
{
  const T = boot({ hash: '#sprint', store: solved(3), ext: EXT });
  const X = T.sandbox.__t;
  const sizes = {};
  for (let step = 1; step <= 5; step++) for (let i = 0; i < 6; i++) {
    const b = X.board(4242, i, step);
    T.expect(!!b, 'step ' + step + ' round ' + i + ' has a board');
    if (!b) continue;
    const sus = S.suspectParts(b.G.C, b.G.H);
    T.expect(sus.length === 1 && sus[0] === b.cul && !b.G.solved && !b.G.failed, 'step ' + step + ' round ' + i + ': the readings leave exactly the faulty part');
    (sizes[step] = sizes[step] || []).push(b.rig.parts.length);
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  T.expect(avg(sizes[5]) > avg(sizes[3]) && avg(sizes[3]) > avg(sizes[1]), 'boards grow with the step: ' + [1, 3, 5].map(s => avg(sizes[s]).toFixed(1)).join(' < '));
  const a = X.board(77, 0, 1), b = X.board(77, 0, 1);
  T.expect(JSON.stringify(a.rig) === JSON.stringify(b.rig) && a.cul === b.cul, 'the same seed, round and step give the same board');

  /* points */
  T.expect(X.points(1, 0, 0) === 200 && X.points(1, 3000, 0) === 200 && X.points(1, 12000, 0) === 100 && X.points(1, 60000, 0) === 100, 'speed doubles a tap at three seconds and adds nothing from twelve');
  T.expect(X.points(3, 12000, 0) === 300 && X.points(1, 12000, 5) === 150 && X.points(1, 12000, 99) === 200, 'the step multiplies, the streak adds a tenth a tap up to ten');
  T.expect(X.points(2, 7500, 2) > X.points(2, 9000, 2), 'a faster tap is worth more');

  /* ---------- a run ---------- */
  T.expect(/data-act="tri-start"/.test(T.html()) && /No runs yet/.test(T.html()), 'three solved jobs open the start');
  T.click('tri-start');
  const r = X.app.tri;
  let h = T.html();
  T.expect(r && r.active && /class="tri-run/.test(h) && /Which part failed\?/.test(h) && /id="tri-clock">75</.test(h), 'the run starts on a board with 75 seconds');
  T.expect(!/class="top"/.test(h) && /data-act="tri-end"/.test(h), 'the run screen is the board and its figures, with a way out');
  T.expect((h.match(/data-act="tri-tap"/g) || []).length >= r.b.rig.parts.length && !/data-act="sig-sel"/.test(h), 'every part can be tapped, with Triage\'s own act');
  // A board whose proof is all switches and looks has no instrument reading to draw: the run's board is random.
  const read = r.b.G.steps.filter(s => s.k === 'meter' || s.k === 'scope').length;
  T.expect(read ? /chip-read/.test(h) : true, 'the readings taken are on the board (' + read + ' instrument readings)');
  let seen = 0;
  for (let i = 0; i < 12 && !seen; i++) { const b = X.board(900 + i, 0, 1); if (b && b.G.steps.some(s => s.k === 'meter' || s.k === 'scope')) seen = 1; }
  T.expect(seen === 1, 'boards with instrument readings come up');
  T.expect(!/sig-culprit/.test(h), 'nothing marks the faulty part');
  T.sane('triage run');
  T.expect(T.saved().x.tri.runs === 1, 'the run is counted when it starts');

  /* a right tap */
  let cul = r.b.cul;
  T.click('tri-tap', { s: 'p' + cul });
  T.expect(r.right === 1 && r.streak === 1 && r.score >= 100 && r.score <= 200 && r.i === 1 && r.step === 1, 'a right tap scores and brings the next board: ' + r.score);
  T.expect(/class="tri-run is-ok is-new"/.test(T.html()) && /tri-gain">\+\d+</.test(T.html()), 'the gain shows');
  T.click('tri-tap', { s: 'p' + r.b.cul });
  T.expect(r.step === 2 && r.streak === 2 && r.topStep === 2, 'two in a row move up a step');
  const before = r.score;

  /* taps that are not parts */
  T.click('tri-tap', { s: 'm0' }); T.click('tri-tap', { s: 'p999' }); T.click('tri-tap', { s: '__proto__' }); T.click('tri-tap', {});
  T.expect(r.score === before && r.wrong === 0 && r.i === 2, 'a tap on nothing counts for nothing');

  /* a wrong tap */
  const ends = r.endsAt, wrongP = r.b.rig.parts.findIndex((p, i) => i !== r.b.cul);
  cul = r.b.cul;
  T.click('tri-tap', { s: 'p' + wrongP });
  h = T.html();
  T.expect(r.wrong === 1 && r.streak === 0 && r.step === 1 && r.endsAt === ends - 5000 && r.score === before, 'a wrong tap costs five seconds, the streak and a step');
  T.expect(/class="tri-run is-no"/.test(h) && /It was <b>/.test(h) && /sig-culprit fixed/.test(h) && !/data-act="tri-tap"/.test(h), 'the part is shown, and the board cannot be tapped meanwhile');
  T.click('tri-tap', { s: 'p' + cul });
  T.expect(r.right === 2, 'a tap during the reveal is ignored');
  T.runTimers();
  T.expect(r.active && r.i === 3 && !r.lock && /Which part failed\?/.test(T.html()), 'then the next board comes');
  T.click('tri-tap', { s: 'p' + r.b.rig.parts.findIndex((p, i) => i !== r.b.cul) });
  T.expect(r.step === 1, 'the step never drops below one');
  T.runTimers();

  /* the clock ends it */
  T.click('tri-tap', { s: 'p' + r.b.cul });
  const score = r.score;
  r.endsAt = Date.now() - 1;
  T.runTimers();
  h = T.html();
  T.expect(!r.active && /Triage · that run/.test(h) && h.includes('>' + score + '<') && /New best/.test(h), 'time up shows the run, a first score being the best');
  T.expect(T.saved().x.tri.best === score && T.saved().x.tri.last.score === score && T.saved().x.tri.right === r.right, 'and banks it');
  T.expect(/Boards right<\/dt><dd>3</.test(h) && /Wrong taps<\/dt><dd>2</.test(h), 'with its figures');
  T.sane('triage done');
  T.click('tri-tap', { s: 'p0' });
  T.expect(r.score === score, 'a tap after the end does nothing');

  /* again; leaving banks it; End run banks it */
  T.click('tri-start');
  const r2 = X.app.tri;
  T.expect(r2 !== r && r2.active && r2.score === 0 && T.saved().x.tri.runs === 2, 'Run again starts a fresh run');
  T.hash('#work'); T.runTimers();
  T.expect(!r2.active && T.saved().x.tri.best === score, 'leaving the screen ends the run and keeps the best');
  T.hash('#sprint');
  T.expect(/Triage · that run/.test(T.html()) && !/New best/.test(T.html()) && T.html().includes('Best ' + score), 'coming back shows that run against the best');
  T.click('tri-start'); T.click('tri-end');
  T.expect(!X.app.tri.active && /Run again/.test(T.html()), 'End run ends it');
  T.runTimers();
  T.expect(/Run again/.test(T.html()), 'and a late tick changes nothing');

  /* the card on Work */
  T.hash('#work');
  T.expect(T.index().includes('data-to="sprint"'), 'Work links to Sprint');
}

/* ---------- time already gone when a tap lands; damaged saved data ---------- */
{
  const T = boot({ hash: '#sprint', store: solved(5), ext: EXT });
  T.click('tri-start');
  const r = T.sandbox.__t.app.tri;
  r.endsAt = Date.now() - 1;
  T.click('tri-tap', { s: 'p' + r.b.cul });
  T.expect(!r.active && r.score === 0, 'a tap after time is up ends the run and scores nothing');
  const B = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: { a: { stars: 3 }, b: { stars: 1 }, c: { stars: 1 }, __proto__: { stars: 3 } } }, tri: { best: -5, runs: 'many', right: [1], last: { score: '<script>', step: 99 } } } }) }, ext: EXT });
  const d = B.sandbox.__t.data();
  B.expect(d.best === 0 && d.runs === 0 && d.right === 0 && d.last.score === 0 && d.last.step === 5, 'damaged saved data is cleaned');
  B.expect(!/<script>/.test(B.html()), 'and none of it reaches the page');
  B.sane('triage damaged');
  const N = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify({ x: { signal: 'junk', tri: 'junk' } }) } });
  N.expect(/Opens once you have solved/.test(N.html()), 'junk for the job records reads as nothing solved');
}
require('./harness.js').boot({}).done('triage');