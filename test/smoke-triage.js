/* Sprint and Triage (src/ext/triage.js): open from the first visit, with a card on Today; a run shows a board whose readings
   leave one part; a right tap scores by step, speed and streak and moves up; a wrong tap costs time and a step and
   shows the part; the clock, leaving and End run bank the run; saved data is read defensively. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');

const EXT = 'window.__t = { app: app, board: triBoard, points: triPoints, data: triData, why: sbWhy };';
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
  const tc = (/<button class="pl-tile[^>]*data-act="tri-open"[\s\S]*?<\/button>/.exec(L.html()) || [''])[0];
  L.expect(/Sprint<[\s\S]*\d+ seconds/.test(tc), 'Play shows a Sprint tile to a brand new player, leading to the run of the day');
  L.click('go', { to: 'sprint' });
  L.expect(/<h1>Sprint<\/h1>/.test(L.html()), 'and its button opens Sprint');
  L.click('tri-start', { daily: '1' });
  L.expect(!!L.sandbox.__t.app.tri && L.sandbox.__t.app.tri.active, 'a new player can start the run');
  L.click('tri-end'); L.hash('#home');
  const tc2 = (/<button class="pl-tile[^>]*data-act="tri-open"[\s\S]*?<\/button>/.exec(L.html()) || [''])[0];
  L.expect(/\d+ points/.test(tc2), 'once the run of the day is played the tile shows its score');
  L.sane('today with the sprint card');
  L.hash('#jobs-garage'); L.click('sig-job', { set: 'garage', id: 'g-lamp' }); L.hash('#home');
  L.expect(/pl-hero-cont/.test(L.html()), 'a job in progress leads Play');
  const old = boot({ hash: '#sprint', store: solved(2) });
  old.expect(!/No runs yet\. New/.test(old.html()) && /No runs yet\./.test(old.html()), 'a player with jobs solved is not sent to the Academy');
}

/* ---------- boards: built for Sprint, fair, one suspect, bigger with the step ---------- */
{
  const T = boot({ hash: '#sprint', store: solved(3), ext: EXT });
  const X = T.sandbox.__t;
  const sizes = {}, kinds = { first: 0, between: 0, off: 0 };
  let total = 0;
  for (let step = 1; step <= 5; step++) for (let i = 0; i < 14; i++) {
    const b = X.board(4242, i, step);
    T.expect(!!b, 'step ' + step + ' round ' + i + ' has a board');
    if (!b) continue;
    total++;
    const P = b.rig.parts, sus = S.suspectParts(b.G.C, b.G.H), st = {};
    b.G.steps.forEach(s => { st[s.p] = s; });
    T.expect(sus.length === 1 && sus[0] === b.cul && !b.G.solved && !b.G.failed, 'step ' + step + ' round ' + i + ': the readings leave exactly the faulty part');
    T.expect(b.G.steps.every(s => s.k === 'meter') && !(b.rig.modules || []).length && P.every(p => p.t !== 'clock'), 'step ' + step + ' round ' + i + ': meter readings only, no covers, no clocks');
    const probes = P.filter(p => p.t !== 'load' && p.t !== 'meter').length;
    if (step <= 2) T.expect(b.G.steps.length === probes, 'step ' + step + ' round ' + i + ': every part carries its reading');
    else T.expect(b.G.steps.length < probes && b.G.steps.length >= 1, 'step ' + step + ' round ' + i + ': some readings are withheld (' + b.G.steps.length + ' of ' + probes + ')');
    T.expect(P.length <= 16 && Math.max(...P.map(p => p.x)) <= 5 && Math.max(...P.map(p => p.y)) <= 5 && P.every(p => p.n.length <= 16), 'step ' + step + ' round ' + i + ': at most six columns, so a phone can show a reading over every part; names short enough');
    if (st[b.cul] && st[b.cul].val !== st[b.cul].exp) kinds.first++; else kinds.between++;
    if (Object.keys(st).some(p => st[p].val === st[p].exp && st[p].exp !== 2)) kinds.off++;
    (sizes[step] = sizes[step] || []).push(P.length);
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  T.expect(avg(sizes[5]) > avg(sizes[3]) && avg(sizes[3]) > avg(sizes[1]), 'boards grow with the step: ' + [1, 3, 5].map(s => avg(sizes[s]).toFixed(1)).join(' < '));
  T.expect(kinds.first >= total * 0.3 && kinds.between >= total * 0.15 && kinds.off >= total * 0.1, 'the boards vary: the fault\'s own reading gives it away on some, it has to be placed between readings on others, and some readings are nothing and fine: ' + JSON.stringify(kinds) + ' of ' + total);
  const a = X.board(77, 0, 1), b = X.board(77, 0, 1);
  T.expect(JSON.stringify(a.rig) === JSON.stringify(b.rig) && a.cul === b.cul, 'the same seed, round and step give the same board');
  T.expect(JSON.stringify(X.board(77, 1, 1).rig) !== JSON.stringify(a.rig), 'and the next round another');
  const why = X.why(a, a.rig.parts.findIndex((p, k) => k !== a.cul));
  T.expect(why.indexOf('It was <b>' + a.rig.parts[a.cul].n + '</b>') === 0 && !/<script/.test(why), 'a miss is explained by naming the part: ' + why.replace(/<[^>]+>/g, ''));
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
  T.expect(/chip-read/.test(h) && /data-act="tri-skip">Skip</.test(h), 'the readings are on the board, and there is a Skip');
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
  T.expect(r.wrong === 1 && r.streak === 0 && r.step === 2 && r.endsAt === ends - 5000 && r.score === before, 'a wrong tap costs five seconds and the streak; from step 2 it cannot drop back into the warm-up');
  T.expect(/class="tri-run is-no"/.test(h) && /It was <b>/.test(h) && /sig-culprit fixed/.test(h) && !/data-act="tri-tap"/.test(h) && !/data-act="tri-skip"/.test(h) && !/tri-why/.test(h), 'the part is shown for a moment, with no explanation while the clock runs');
  T.expect(r.log.length === 1 && r.log[0].kind === 'miss' && r.log[0].tapped === wrongP && r.log[0].why.indexOf('It was <b>') === 0, 'the miss is kept for the review');
  T.click('tri-tap', { s: 'p' + cul }); T.click('tri-skip');
  T.expect(r.right === 2 && r.skipped === 0, 'a tap or a skip during the reveal is ignored');
  T.runTimers();
  T.expect(r.active && r.i === 3 && !r.lock && r.endsAt === ends - 5000 && /Which part failed\?/.test(T.html()), 'then the next board comes, with no time given back');  /* skip */
  const e2 = r.endsAt; r.streak = 3; r.step = 2;
  T.click('tri-skip');
  T.expect(r.skipped === 1 && r.i === 4 && r.streak === 0 && r.step === 2 && r.endsAt === e2 - 2000 && r.wrong === 1 && r.skips === -1, 'Skip costs two seconds and the streak, not a step, and a free run has no limit');
  T.expect(/tri-loss">−2 s</.test(T.html()) && r.log.length === 2 && r.log[1].kind === 'skip', 'it shows what it cost, and the board is kept for the review');
  r.step = 4;
  T.click('tri-tap', { s: 'p' + r.b.rig.parts.findIndex((p, i) => i !== r.b.cul) });
  T.expect(r.step === 3, 'higher up a wrong tap costs a step');
  T.runTimers();
  T.expect(!r.lock && r.i === 5 && r.log.length === 3, 'and the run goes on');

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
  /* the review */
  T.expect(/data-act="tri-review" data-i="0">Review 3 boards</.test(h), 'the result offers a review of the three boards missed or skipped');
  T.click('tri-review', { i: '0' });
  h = T.html();
  T.expect(/Review · 1 of 3 · Triage, step \d/.test(h) && /class="tri-ask tri-why"[^>]*>It was <b>/.test(h) && /You tapped /.test(h) && /sig-culprit fixed/.test(h) && !/data-act="tri-tap"/.test(h), 'the first page shows the board, what was tapped, the part and why');
  T.expect(/data-i="-1" disabled|data-act="tri-review" data-i="-1"/.test(h) && /data-i="-1"[^>]*>Previous|>Previous</.test(h) && /<button id="tri-rev-prev" class="btn small" data-act="tri-review" data-i="-1" disabled>Previous/.test(h), 'Previous is off on the first page');
  // Previous and the way forward are found again by id after a page turn (a keyboard player's focus stays on the button pressed).
  T.expect(/<button id="tri-rev-next" class="btn small tool" data-act="tri-review" data-i="1">Next</.test(h) && (h.match(/id="tri-rev-next"/g) || []).length === 1 && !/id="tri-rev-next"[^>]*>Done</.test(h), 'Next carries the id of the way forward while there is a next page');
  T.sane('review, page 1');
  T.click('tri-review', { i: '1' });
  T.expect(/Review · 2 of 3/.test(T.html()) && /class="tri-yours">Skipped</.test(T.html()), 'the skipped board says so');
  T.click('tri-review', { i: '99' });
  T.expect(/Review · 3 of 3/.test(T.html()) && /data-i="3" disabled>Next/.test(T.html()) && /<button id="tri-rev-next" class="btn small tool" data-act="tri-review" data-i="-1">Done</.test(T.html()), 'a page past the end is the last page, where Next is off and Done is the way forward');
  T.click('tri-review', { i: 'x' }); T.click('tri-review', {});
  T.expect(/Review · 3 of 3/.test(T.html()), 'junk leaves the page where it is');
  const sv = JSON.stringify(T.saved().x.tri);
  T.click('tri-review', { i: '-1' });
  h = T.html();
  T.expect(/Triage · that run/.test(h) && h.includes('>' + score + '<') && JSON.stringify(T.saved().x.tri) === sv, 'Done goes back to the result, and the review saved nothing');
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
  const H = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify({ x: { tri: { best: 5e12, last: { score: 5e12, right: 5e12, wrong: 5e12, streak: 5e12, step: 2, at: 5e12 } } } }) }, ext: EXT });
  const dh = H.sandbox.__t.data();
  H.expect(dh.best === 1e6 && dh.last.score === 1e6 && dh.last.right === 1e6 && dh.last.wrong === 1e6 && dh.last.streak === 1e6 && dh.last.at === 5e12, 'the last run’s score and counts are read under the same limit as the best; its time is a time');
  const N = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify({ x: { signal: 'junk', tri: 'junk' } }) } });
  N.expect(/<h1>Sprint<\/h1>/.test(N.html()) && /The Academy teaches them/.test(N.html()), 'junk for the job records reads as nothing solved, and Sprint still opens');
}

/* ---------- Half-split and Call it ---------- */
{
  const T = boot({ hash: '#sprint', ext: EXT });
  const X = T.sandbox.__t;
  T.expect(['tri', 'half', 'call'].every(t => new RegExp('data-act="tri-type" data-t="' + t + '"').test(T.html())) && /data-t="tri" aria-pressed="true"/.test(T.html()), 'Sprint offers three rounds, Triage first');
  // boards: every half-split board has a best first reading and a worse one; a call board is proven exactly when one part is left,
  // and the count of readings on show does not say which
  let halves = 0, calls = 0, proven = 0;
  for (let i = 0; i < 12; i++) {
    const h = X.board(4242, i, 1 + (i % 5), 'half');
    if (h) { halves++; const qs = Object.keys(h.qs).map(k => h.qs[k]); const stp = 1 + (i % 5), line = h.rig.parts.filter(p => p.t === 'fuse' || p.t === 'switch').length; T.expect(h.G.steps.length === (stp === 3 || stp === 5 ? 1 : 0) && h.qs[h.cul] === 'sharp' && qs.some(q => q !== 'sharp') && S.suspectParts(h.G.C, h.G.H).length >= 3 && line >= 5 && !h.rig.parts.some(p => p.t === 'load'), 'half-split board ' + i + ': a line of fuses and switches ending in a gauge, at most one point measured, a best reading and a worse one'); }
    const c = X.board(4242, i, 1 + (i % 5), 'call');
    if (c) { calls++; if (c.proven) proven++; T.expect(c.proven === (S.suspectParts(c.G.C, c.G.H).length === 1) && c.left === S.suspectParts(c.G.C, c.G.H).length && !c.G.solved, 'call board ' + i + ': proven exactly when one part is left'); }
  }
  T.expect(halves >= 8 && calls >= 10 && proven >= 2 && proven <= calls - 2, 'both rounds find boards, and Call it mixes proven with not yet: ' + halves + ' ' + calls + ' ' + proven);
  {
    const cnt = { y: [], n: [] };
    for (let i = 0; i < 240; i++) { const c = X.board(808, i, 1 + (i % 5), 'call'); if (c) { cnt[c.proven ? 'y' : 'n'].push(c.G.steps.length); T.expect(c.proven || (c.left >= 2 && c.left <= 3), 'call board ' + i + ': not yet means two or three parts fit'); } }
    const av = a => a.reduce((x, y) => x + y, 0) / a.length;
    T.expect(cnt.y.length >= 80 && cnt.n.length >= 80 && Math.abs(av(cnt.y) - av(cnt.n)) < 0.35, 'proven and not-yet boards show the same number of readings on average: ' + av(cnt.y).toFixed(2) + ' and ' + av(cnt.n).toFixed(2));
    // the middle of the line is a right answer on a plain half-split line
    let mid = 0, n = 0;
    for (let i = 0; i < 30; i++) { const h = X.board(909, i, 1 + (i % 2), 'half'); if (!h) continue; n++; const line = h.rig.parts.map((p, k) => k).filter(k => h.rig.parts[k].t === 'fuse' || h.rig.parts[k].t === 'switch'); if (h.qs[line[Math.floor((line.length - 1) / 2)]] === 'sharp' || h.qs[line[Math.ceil((line.length - 1) / 2)]] === 'sharp') mid++; }
    T.expect(n >= 25 && mid === n, 'on a plain line the middle is always a right answer: ' + mid + ' of ' + n);
  }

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
    T.expect(r.wrong === 1 && r.lock && /Best first reading: <b>/.test(T.html()) && r.log.length === 1, 'a poor reading is wrong, the best one is shown, and it is kept for the review');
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
  T.expect(r.wrong === 1 && r.lock && (was ? /It was proven\./ : /Not yet: \d parts fit\./).test(T.html()) && (was ? /It was proven: only <b>/ : /Not yet: <b>\d+ parts<\/b> still fit/).test(r.log[r.log.length - 1].why), 'the wrong call says how it stood, and the review will say more');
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
  const dr = X.app.tri;
  T.expect(dr.skips === 3 && /data-act="tri-skip">Skip \(3\)</.test(T.html()), 'the run of the day has three skips');
  T.click('tri-skip'); T.click('tri-skip'); T.click('tri-skip');
  T.expect(dr.skips === 0 && dr.skipped === 3 && !/data-act="tri-skip"/.test(T.html()), 'after three the button is gone');
  const at = dr.i; T.click('tri-skip');
  T.expect(dr.i === at && dr.skipped === 3, 'and a fourth skip does nothing');
  T.sane('daily run, skips used');
  T.click('tri-end');
}

/* ---------- a board in every shop's dress; the complaint; device words and arrows; mastery ---------- */
{
  const EXT2 = 'window.__d = { app: app, board: triBoard, ids: sbShopIds, dress: sbDress, say: sbSay, lines: sbPartLines, data: triData, tier: triTier, shops: triShops, svg: sigBoardSVG };';
  const mk = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shell: { seen: 1 } }, x) }) });
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'plumbing' } }), ext: EXT2 });
  const X = T.sandbox.__d, ids = X.ids();
  T.expect(ids.length === 19 && X.shops().every(id => ids.includes(id)) && X.shops().length >= 15, 'every shop the game has is dressed: ' + ids.length);
  const shape = b => JSON.stringify([b.rig.parts.map(p => [p.t, p.x, p.y, p.i, p.on, p.u]), b.cul, b.shown, b.rig.fault]);
  let relays = 0, gateNames = 0;
  for (let k = 0; k < 6; k++) {
    const step = 1 + (k % 5), base = X.board(31, k, step, 'tri', 'field');
    ids.forEach(id => {
      const b = X.board(31, k, step, 'tri', id), D = X.dress(id);
      T.expect(!!b && shape(b) === shape(base) && b.shop === id, id + ' board ' + k + ': the same wiring, fault and readings as in any other shop');
      T.expect(b.rig.parts.every(p => p.n.length <= 16 && !/<|>/.test(p.n)) && (b.rig.skin || 'electric') === D.skin, id + ' board ' + k + ': names fit and the skin is the shop\'s');
      if (id !== 'logic' && b.rig.parts.some(p => /AND gate|OR gate|Inverter|NAND/.test(p.n))) gateNames++;
      if (b.rig.parts.some(p => p.u)) relays++;
    });
  }
  T.expect(gateNames === 0, 'gate names appear only in the Logic shop');
  // a name held by one part carries no number, whatever number it was given; a shared name is numbered 1, 2, 3
  let oddNames = [];
  for (let k = 0; k < 30; k++) ['garden', 'electrical', 'field'].forEach(id => {
    const b = X.board(47, k, 1 + (k % 5), 'tri', id);
    if (!b) return;
    const by = {};
    b.rig.parts.forEach(p => { const m = /^(.*) (\d+)$/.exec(p.n); if (m) (by[m[1]] = by[m[1]] || []).push(+m[2]); });
    Object.keys(by).forEach(nm => { if (by[nm].length < 2 || by[nm].some((v, j) => v !== j + 1) || b.rig.parts.some(p => p.n === nm)) oddNames.push(id + ' ' + k + ': ' + nm + ' ' + by[nm].join(',')); });
    if (new Set(b.rig.parts.map(p => p.n)).size !== b.rig.parts.length) oddNames.push(id + ' ' + k + ': a name twice');
  });
  T.expect(oddNames.length === 0, 'the only part of its name has no number, and shared names count from 1: ' + oddNames.slice(0, 3).join('; '));
  const lg = [0, 1, 2, 3, 4, 5, 6, 7].map(k => X.board(77, k, 5, 'tri', 'logic')).filter(b => b && b.rig.parts.some(p => /AND gate|OR gate|Inverter/.test(p.n)));
  T.expect(lg.length >= 3, 'and they do appear there');
  let rl = 0, either = 0, stuck = 0;
  for (let k = 0; k < 40; k++) { const b = X.board(63, k, 3 + (k % 3), 'tri', 'auto'); if (!b) continue; if (b.rig.parts.some(p => p.u)) rl++; if (b.rig.parts.some(p => p.t === 'or')) either++; if (b.rig.fault[1] === 1) stuck++; }
  T.expect(rl >= 8 && either >= 8 && stuck >= 2, 'from step 3 boards hold relays with a control line, either-feeds, and now and then a part stuck on: ' + rl + ' ' + either + ' ' + stuck);
  // one of a kind carries no number; a junction feeds every branch
  const b4 = X.board(31, 3, 4, 'tri', 'auto'), P4 = b4.rig.parts;
  T.expect(P4[0].n === 'Battery' && P4.filter(p => (p.i || [])[0] === P4.findIndex(q => /^Junction/.test(q.n))).length >= 3, 'the only battery has no number, and the junction feeds three branches: ' + P4.map(p => p.n).join(', '));
  // the complaint names devices that are not as they should be, in the shop's words, and nothing else
  const bp = X.board(31, 3, 4, 'tri', 'plumbing'), say = X.say(bp);
  T.expect(/ (is|are) (dry|weak|full|gushing), and should be (dry|weak|full|gushing)\.$/.test(say) && !bp.rig.parts.filter(p => p.t !== 'load').some(p => say.includes(p.n)), 'the complaint is about what comes out at the end, in plumbing\'s words: ' + say);
  let quiet = 0, n = 0;
  for (let k = 0; k < 20; k++) { const b = X.board(55, k, 3, 'tri', 'auto'); if (!b) continue; const st = b.rig.parts.map((p, i) => i).filter(i => b.rig.parts[i].t === 'load'); n++; if (st.some(i => !X.say(b).includes(b.rig.parts[i].n))) quiet++; }
  T.expect(n >= 15 && quiet >= 5, 'a device that is fine as it is (off behind a switch that is off) is not complained of: ' + quiet + ' of ' + n);
  // the words and the arrows are drawn only when asked for
  const plain = X.svg({ rig: bp.rig, G: bp.G, layer: '' }, { reveal: true }), rich = X.svg({ rig: bp.rig, G: bp.G, layer: '' }, { reveal: true, dev: true, arrows: true });
  T.expect(!/sig-chip-dev|marker-end/.test(plain) && /class="sig-chip sig-chip-dev[^"]*"[^>]*aria-label="[^"]+: (dry|weak|full|gushing)"/.test(rich) && /marker-end="url\(#sigarr\d+\)"/.test(rich), 'device words and arrowheads are Sprint\'s, off everywhere else');
  T.expect(X.lines(X.dress('plumbing')).length === 8 && X.lines(X.dress('plumbing')).some(l => /^Valve$/.test(l[0])) && X.lines(X.dress('logic')).some(l => l[0] === 'AND gate'), 'what the parts do is told in the shop\'s names');

  // the start screen: your shop or every shop, the parts sheet, mastery
  let h = T.html();
  T.expect(/data-act="tri-dress" data-d="mine" aria-pressed="true">Your shop</.test(h) && /data-d="all" aria-pressed="false">Every shop</.test(h) && /<b>Home plumbing<\/b> 0 read right · 15 to Bronze\./.test(h), 'Sprint starts dressed in your shop, with its mastery');
  T.click('tri-parts');
  T.expect(/data-dismissible="tri-parts-close"/.test(T.html()) && /<dt>Valve<\/dt>/.test(T.html()) && /As they are called in Home plumbing/.test(T.html()), 'The parts opens a sheet in the shop\'s names');
  T.sane('sprint, parts sheet');
  T.click('tri-parts-close');
  T.expect(!/tri-parts-sheet/.test(T.html()), 'and it closes');
  T.click('tri-start');
  let r = X.app.tri;
  T.expect(r.dress === 'mine' && r.b.shop === 'plumbing' && r.b.rig.skin === 'plumbing' && /class="tri-say"><b>Home plumbing<\/b> /.test(T.html()) && /sig-chip-dev/.test(T.html()) && /marker-end=/.test(T.html()), 'a run in your shop shows its name, the complaint, device words and arrows');
  T.sane('run in a shop');
  T.click('tri-tap', { s: 'p' + r.b.cul });
  T.expect(X.data().shops.plumbing === 1, 'a board read right counts toward that shop');
  T.click('tri-tap', { s: 'p' + r.b.rig.parts.findIndex((p, i) => i !== r.b.cul) }); T.runTimers();
  T.expect(X.data().shops.plumbing === 1, 'a miss does not');
  T.click('tri-end');
  T.expect(T.saved().x.tri.shops.plumbing === 1, 'and it is saved with the run');
  T.click('tri-type', { t: 'tri' }); T.click('tri-dress', { d: 'all' });
  T.expect(/data-d="all" aria-pressed="true"/.test(T.html()) && /<b>Every shop<\/b>/.test(T.html()), 'Every shop can be chosen');
  T.click('tri-start');
  r = X.app.tri;
  const seenShops = {};
  for (let k = 0; k < 14 && r.active; k++) { seenShops[r.b.shop] = 1; T.click('tri-skip'); }
  T.expect(r.dress === 'all' && Object.keys(seenShops).length >= 5, 'an Every shop run goes from shop to shop: ' + Object.keys(seenShops).join(', '));
  T.click('tri-end');
  T.expect(X.tier(0).name === '' && X.tier(14).next === 15 && X.tier(15).name === 'Bronze' && X.tier(50).name === 'Silver' && X.tier(150).name === 'Gold' && X.tier(150).next === 0, 'fifteen right is Bronze, fifty Silver, a hundred and fifty Gold');

  const N = boot({ hash: '#sprint', store: mk({}), ext: EXT2 });
  N.expect(!/data-d="mine"/.test(N.html()) && /data-d="all" aria-pressed="true"/.test(N.html()), 'with no shop picked there is only Every shop');
  N.click('tri-start');
  N.expect(N.sandbox.__d.app.tri.dress === 'all', 'and its run is one');
  N.click('tri-end');
  [{ tri: { shops: 's' } }, { tri: { shops: ['auto'] } }, { tri: { shops: { auto: '<b>', plumbing: -3, '__proto__': 9, 'nosuchshop': 40, logic: 1e99, cooking: 60.7 } } }].forEach((x, i) => {
    const Dm = boot({ hash: '#sprint', store: mk(Object.assign({ shop: { id: 'cooking' } }, x)), ext: EXT2 });
    Dm.sane('damaged mastery ' + i);
    const sh = Dm.sandbox.__d.data().shops;
    Dm.expect(!sh.auto && !sh.plumbing && sh.nosuchshop === undefined && ({}).auto === undefined && (i < 2 || (sh.logic === 1e6 && sh.cooking === 60)), 'damaged mastery ' + i + ' reads as counts of real shops only');
  });
}
/* ---------- what a right answer earns is written down at once ---------- */
{
  const T = boot({ hash: '#sprint', store: solved(3), ext: EXT + 'window.__setTri = function (v) { save.x.tri = v; };' });
  const X = T.sandbox.__t;
  T.click('tri-start', { daily: '1' });
  const r = X.app.tri, shop = r.b.shop;
  T.click('tri-tap', { s: 'p' + r.b.cul });
  let sv = T.saved().x.tri;
  T.expect(r.active && sv.right === 1 && sv.days[r.daily].right === 1 && sv.days[r.daily].score === r.score && r.score > 0, 'mid-run, the board read right and the day’s score so far are already saved');
  T.expect(sv.shops[shop] === 1, 'and so is the shop’s count');
  T.expect(sv.best === r.score && sv.last && sv.last.score === r.score && sv.last.right === 1, 'and the best and the last run, so a run cut off by a reload still sets them');
  // Another tab's save comes in mid-run (what is in storage replaces what is in memory): nothing already written drops,
  // and nothing is counted twice.
  T.sandbox.__setTri(JSON.parse(JSON.stringify(sv)));
  T.click('tri-tap', { s: 'p' + r.b.cul });
  T.click('tri-end');
  sv = T.saved().x.tri;
  T.expect(sv.right === 2 && sv.days[r.daily].right === 2 && sv.days[r.daily].score === r.score, 'the end of the run counts no board twice');
  T.expect(sv.shops[shop] >= 1 && Object.keys(sv.shops).reduce((n, k) => n + sv.shops[k], 0) === 2, 'and the shops’ counts neither drop nor double when the save was replaced mid-run');
  T.expect(sv.best === r.score && sv.last.score === r.score && r.isBest && /New best/.test(T.html()), 'a best written mid-run is still told as a new best at the end');
}
/* ---------- a double tap does not answer the board it brought up ---------- */
{
  const T = boot({ hash: '#sprint', store: solved(3), ext: EXT });
  const X = T.sandbox.__t;
  // A click as the browser sends it, with the event's own time (T.click sends none, and is never held back).
  const tap = (act, attrs, t) => {
    const target = { disabled: false, getAttribute: k => (k === 'data-act' ? act : (attrs[k.replace('data-', '')] !== undefined ? String(attrs[k.replace('data-', '')]) : null)) };
    T.handlers.click({ timeStamp: t, target: { closest: () => target } });
  };
  const other = r => r.b.rig.parts.findIndex((p, i) => i !== r.b.cul);
  tap('tri-start', { daily: '1' }, 1000);
  const r = X.app.tri;
  T.expect(r && r.active && r.skips === 3, 'the run of the day starts');
  tap('tri-skip', {}, 1150); tap('tri-tap', { s: 'p' + other(r) }, 1200);
  T.expect(r.i === 0 && r.skips === 3 && r.wrong === 0, 'the second tap of a double tap on Start touches nothing on the first board');
  tap('tri-skip', {}, 1400);
  T.expect(r.i === 1 && r.skips === 2 && r.skipped === 1, 'a skip in its own time is taken');
  tap('tri-skip', {}, 1550); tap('tri-tap', { s: 'p' + other(r) }, 1600);
  T.expect(r.i === 1 && r.skips === 2 && r.skipped === 1 && r.wrong === 0 && r.log.length === 1, 'a double tap on Skip skips one board, not two');
  tap('tri-tap', { s: 'p' + r.b.cul }, 1800);
  T.expect(r.right === 1 && r.i === 2, 'the next answer, a moment later, counts');
  tap('tri-tap', { s: 'p' + other(r) }, 1900); tap('tri-skip', {}, 1950);
  T.expect(r.wrong === 0 && r.skips === 2 && r.i === 2 && r.streak === 1, 'the second tap of a right answer is not an answer to the next board');
  tap('tri-tap', { s: 'p' + r.b.cul }, 2200);
  T.expect(r.right === 2 && r.i === 3, 'and the board is answered when it has been seen');
  T.click('tri-end'); T.click('tri-type', { t: 'call' });
  tap('tri-start', {}, 5000);
  const c = X.app.tri;
  tap('tri-call', { v: c.b.proven ? '1' : '0' }, 5400);
  const was = c.b.proven;
  tap('tri-call', { v: was ? '0' : '1' }, 5500);
  T.expect(c.type === 'call' && c.right === 1 && c.wrong === 0 && c.i === 1, 'Call it: a double tap on Proven or Not yet answers one board');
  tap('tri-call', { v: was ? '1' : '0' }, 5800);
  T.expect(c.right === 2, 'and the next call counts');
  T.click('tri-end');
}
/* ---------- the run's clock only goes forward: a clock set back or a sleeping device buys no time ---------- */
{
  // A wall clock (Date) and a steady clock (performance.now) the test moves by hand.
  const c = { w: Date.now(), p: 5000 };
  const FD = class extends Date { constructor(...a) { if (a.length) super(...a); else super(c.w); } static now() { return c.w; } };
  const T = boot({ hash: '#sprint', store: solved(3), ext: EXT, globals: { Date: FD, performance: { now: () => c.p } } });
  const X = T.sandbox.__t;
  T.click('tri-start');
  const r = X.app.tri;
  T.expect(r && r.active, 'a run starts with a steady clock beside the wall clock');
  c.w -= 60000; c.p += 80000;                                // the device clock is set back a minute while 80 seconds really pass
  T.runTimers();
  T.expect(!r.active && /Triage · that run/.test(T.html()), 'a clock set back mid-run buys no time: the run ends when its 75 seconds have really passed');
  T.click('tri-start');
  const r2 = X.app.tri;
  T.expect(r2 !== r && r2.active, 'another run starts');
  c.w += 80000;                                              // the device sleeps: the steady clock stands still, the wall clock moves on
  T.runTimers();
  T.expect(!r2.active, 'a device put to sleep buys no time either');
  T.click('tri-start');
  const r3 = X.app.tri;
  c.w -= 60000; c.p += 20000;                                // set back again, 20 seconds really gone
  T.click('tri-tap', { s: 'p' + r3.b.cul });
  T.expect(r3.active && r3.right === 1 && r3.score === X.points(1, 20000, 0) && r3.score < X.points(1, 0, 0), 'a right tap after the clock was set back earns what the real time earns, with no speed bonus: ' + r3.score);
  T.click('tri-end');
}require('./harness.js').boot({}).done('triage');