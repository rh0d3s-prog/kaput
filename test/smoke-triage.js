/* Sprint and Triage (src/ext/triage.js): open from the first visit, with a card on Today; a run shows a board whose readings
   leave one part; a right tap scores by step, speed and streak and moves up; a wrong tap costs time and a step and
   shows the part; the clock, leaving and End run bank the run; saved data is read defensively. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');

const EXT = 'window.__t = { app: app, board: triBoard, points: triPoints, data: triData, LEVEL: TRI_LEVEL };';
const solved = n => { const jobs = {}; for (let i = 0; i < n; i++) jobs['j' + i] = { stars: 2, total: 3, verdict: 'proven' }; return { 'kaput.v1': JSON.stringify({ x: { signal: { jobs } } }) }; };
const root = T => T.els.app.className;

/* ---------- open from the first visit, and on Today ---------- */
{
  const L = boot({ hash: '#sprint', ext: EXT });
  L.expect(/<h1>Sprint<\/h1>/.test(L.html()) && !/Opens once/.test(L.html()) && /data-act="tri-start" data-daily="1">Today’s run</.test(L.html()) && /The Academy teaches them/.test(L.html()), 'with nothing solved, Sprint is open and points a newcomer at the Academy');
  L.sane('sprint, new player');
  L.hash('#work'); L.click('shell-sub', { sec: 'work', sub: 'Challenges' });
  L.expect(/Sprint/.test(L.html()) && !/After 3 jobs/.test(L.html()), 'its row on Work carries no lock');
  L.hash('#home');
  const tc = (/<section class="tcard tcard-small tcard-sprint">[\s\S]*?<\/section>/.exec(L.html()) || [''])[0];
  L.expect(/Sprint · the fast game/.test(tc) && /Triage: tap the part that failed/.test(tc) && /data-act="go" data-to="sprint">Today’s run</.test(tc), 'Today shows a Sprint card to a brand new player, leading to the run of the day');
  L.expect(L.html().indexOf('tcard-sprint') > L.html().indexOf('tcard-job') && L.html().indexOf('tcard-sprint') < L.html().indexOf('tcard-next'), 'it sits right under the job of the day');
  L.click('go', { to: 'sprint' });
  L.expect(/<h1>Sprint<\/h1>/.test(L.html()), 'and its button opens Sprint');
  L.click('tri-start', { daily: '1' });
  L.expect(!!L.sandbox.__t.app.tri && L.sandbox.__t.app.tri.active, 'a new player can start the run');
  L.click('tri-end'); L.hash('#home');
  const tc2 = (/<section class="tcard tcard-small tcard-sprint">[\s\S]*?<\/section>/.exec(L.html()) || [''])[0];
  L.expect(/Today’s run: <b>\d+<\/b>/.test(tc2) && />Free run</.test(tc2), 'once the run of the day is played the card shows its score and offers a free run');
  L.sane('today with the sprint card');
  const zp = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'ext', 'z-phone.css'), 'utf8');
  L.expect(/\.today\.has-gd \.tcard-next \{ display: none; \}/.test(zp) && /\.today\.has-gd\.has-cont \.tcard-deep \{ display: none; \}/.test(zp) && /\.today\.has-cont \.tcard-next \{ display: none; \}/.test(zp), 'on a phone the Sprint card takes the place of the least needed card, so Today still fits');
  L.hash('#jobs-garage'); L.click('sig-job', { set: 'garage', id: 'g-lamp' }); L.hash('#home');
  L.expect(/class="shell-sec today[^"]* has-cont"/.test(L.html()) && /tcard-cont/.test(L.html()), 'Today marks a job in progress, which those rules read');
  const old = boot({ hash: '#sprint', store: solved(2) });
  old.expect(!/No runs yet\. New/.test(old.html()) && /No runs yet\./.test(old.html()), 'a player with jobs solved is not sent to the Academy');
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
  N.expect(/<h1>Sprint<\/h1>/.test(N.html()) && /The Academy teaches them/.test(N.html()), 'junk for the job records reads as nothing solved, and Sprint still opens');
}

/* ---------- Half-split and Call it ---------- */
{
  const T = boot({ hash: '#sprint', ext: EXT });
  const X = T.sandbox.__t;
  T.expect(['tri', 'half', 'call'].every(t => new RegExp('data-act="tri-type" data-t="' + t + '"').test(T.html())) && /data-t="tri" aria-pressed="true"/.test(T.html()), 'Sprint offers three rounds, Triage first');
  // boards: every half-split board has a best first reading and a worse one; a call board is proven exactly when one part is left
  let halves = 0, calls = 0, proven = 0;
  for (let i = 0; i < 12; i++) {
    const h = X.board(4242, i, 1 + (i % 5), 'half');
    if (h) { halves++; const qs = Object.keys(h.qs).map(k => h.qs[k]); T.expect(h.G.steps.length === 0 && h.qs[h.cul] === 'sharp' && qs.some(q => q !== 'sharp') && S.suspectParts(h.G.C, h.G.H).length >= 3, 'half-split board ' + i + ': nothing measured, three or more suspects, a best reading and a worse one'); }
    const c = X.board(4242, i, 1 + (i % 5), 'call');
    if (c) { calls++; if (c.proven) proven++; T.expect(c.proven === (S.suspectParts(c.G.C, c.G.H).length === 1) && c.left === S.suspectParts(c.G.C, c.G.H).length && !c.G.solved, 'call board ' + i + ': proven exactly when one part is left'); }
  }
  T.expect(halves >= 8 && calls >= 10 && proven >= 2 && proven <= calls - 2, 'both rounds find boards, and Call it mixes proven with not yet: ' + halves + ' ' + calls + ' ' + proven);

  T.click('tri-type', { t: 'half' });
  T.expect(/data-t="half" aria-pressed="true"/.test(T.html()) && /Tap where you would measure first/.test(T.html()) && !/data-daily/.test(T.html()) && />Start</.test(T.html()), 'Half-split is a free run with its own rules');
  T.sane('sprint, half-split chosen');
  T.click('tri-start');
  let r = X.app.tri;
  T.expect(r && r.active && r.type === 'half' && r.daily === '' && /Where do you measure first\?/.test(T.html()), 'its run asks where to measure first');
  T.sane('half-split run');
  const noq = r.b.rig.parts.findIndex((p, i) => !(i in r.b.qs));
  if (noq >= 0) { T.click('tri-tap', { s: 'p' + noq }); T.expect(r.right === 0 && r.wrong === 0, 'a part that cannot be measured is not an answer'); }
  T.click('tri-tap', { s: 'p' + r.b.cul });
  T.expect(r.right === 1 && r.score > 0 && r.i === 1, 'the best reading scores');
  const bad = Object.keys(r.b.qs).find(k => r.b.qs[k] !== 'sharp' && r.b.qs[k] !== 'solid');
  if (bad !== undefined) {
    T.click('tri-tap', { s: 'p' + bad });
    T.expect(r.wrong === 1 && r.lock && /Best first reading: <b>/.test(T.html()), 'a poor reading is wrong, and the best one is shown');
    T.runTimers();
  }
  T.click('tri-end');
  T.expect(X.data().bestH === r.score && X.data().best === 0 && /Half-split · that run/.test(T.html()), 'its best is kept apart from Triage’s');
  T.sane('half-split done');
  T.click('tri-type', { t: 'call' });
  T.expect(/Proven, or not yet\?/.test(T.html()), 'Rounds goes back to the picker');
  T.click('tri-start');
  r = X.app.tri;
  T.expect(r.type === 'call' && /data-act="tri-call" data-v="1">Proven</.test(T.html()) && /data-act="tri-call" data-v="0">Not yet</.test(T.html()) && !/data-act="tri-tap"/.test(T.html()), 'Call it shows two answers and no part to tap');
  T.sane('call it run');
  T.click('tri-call', { v: r.b.proven ? '1' : '0' });
  T.expect(r.right === 1 && r.i === 1, 'the right call scores');
  const was = r.b.proven;
  T.click('tri-call', { v: was ? '0' : '1' });
  T.expect(r.wrong === 1 && r.lock && (was ? /It was proven: only <b>/ : /Not yet: <b>\d+ parts<\/b> still fit/).test(T.html()), 'the wrong call says how it stood');
  T.click('tri-call', { v: '1' });
  T.expect(r.wrong === 1 && r.right === 1, 'no answer counts while the board is shown');
  T.runTimers();
  T.click('tri-call', { v: 'x' }); T.click('tri-tap', { s: 'p0' });
  T.expect(r.right + r.wrong === 2, 'junk answers and taps on a part do nothing');
  T.click('tri-end');
  T.expect(X.data().bestC === r.score && T.saved().x.tri.bestH === X.data().bestH, 'and its best is saved too');
  T.click('tri-type', { t: '__proto__' });
  T.expect(/data-t="tri" aria-pressed="true"/.test(T.html()), 'an unknown round falls back to Triage');
  T.click('tri-start', { daily: '1' });
  T.expect(X.app.tri.type === 'tri' && X.app.tri.daily !== '', 'today’s run is always Triage');
  T.click('tri-end');
}
require('./harness.js').boot({}).done('triage');