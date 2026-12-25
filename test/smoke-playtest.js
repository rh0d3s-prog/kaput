/* The playtest record and report (src/ext/playtest.js): every finished play, the customer's answer, starts and jobs
   left unfinished are kept on this device; #playtest sums them up; Copy report gives plain text with no names.
   Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

let clock = 1e12;
Date.now = () => clock;
function sel(T) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(T, s) { if (sel(T) !== s) T.click('sig-sel', { s }); }
function doAct(T, a) {
  if (a.k === 'open') { pick(T, 'm' + a.m); T.click('sig-open'); return; }
  if (a.k === 'fix') { pick(T, 'p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(T, a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick(T, 'p' + a.p); T.click('sig-' + a.k);
}
const T = boot({ explain: 'manual' });
T.hash('#playtest');
T.expect(T.html().includes('Playtest report') && T.html().includes('No plays yet'), 'an empty report says so');
T.sane('empty report');
const set = SC.sets().find(s => s.id === 'plumbing'), jb = set.jobs[2], v = S.validate(jb.rig, 200000), cul = S.culprit(v.C);

// A first try along the par line, answered right, takes 90 seconds.
T.hash('#jobs-plumbing'); T.click('sig-job', { set: 'plumbing', id: jb.id });
const st = T.saved().x.pt;
T.expect(st && st.st[jb.id] === 1, 'a start is counted');
clock += 90000;
v.line.forEach(a => doAct(T, a)); doAct(T, { k: 'fix', p: cul.p, mode: cul.mode });
let pt = T.saved().x.pt, r = pt.plays[pt.plays.length - 1];
T.expect(r && r.id === jb.id && r.k === 'job' && r.g === jb.grade && r.f === 1 && r.s === 1 && r.v === 'proven' && r.t === v.par && r.p === v.par && r.d === 90, 'the play is recorded: job, grade, first try, solved, tests, par, seconds');
T.expect(r.ex === -1, 'the answer is not known yet');
T.explain(true);
pt = T.saved().x.pt; r = pt.plays[pt.plays.length - 1];
T.expect(r.ex === 1, 'the right answer is recorded on the play');

// Run it again: not a first try; skipped.
T.click('sig-again');
v.line.forEach(a => doAct(T, a)); doAct(T, { k: 'fix', p: cul.p, mode: cul.mode });
T.click('fr-ex-skip');
pt = T.saved().x.pt; r = pt.plays[pt.plays.length - 1];
T.expect(pt.plays.length === 2 && r.f === 0 && r.ex === 2, 'a second play is not a first try, and a skip is recorded as one');

// Left unfinished: a quit, with how far it got.
const jb2 = set.jobs[5], v2 = S.validate(jb2.rig, 200000);
T.hash('#jobs-plumbing'); T.click('sig-job', { set: 'plumbing', id: jb2.id });
doAct(T, v2.line[0]);
T.click('sig-leave');
pt = T.saved().x.pt;
T.expect(pt.quits.length === 1 && pt.quits[0].id === jb2.id && pt.quits[0].n === 1 && pt.quits[0].t >= 1, 'leaving a job open is recorded as a quit, after one step');
// Going home and back is not a quit.
T.click('sig-job', { set: 'plumbing', id: jb2.id });
T.click('go', { to: 'home' }); T.click('go', { to: 'sigplay' });
T.expect(T.saved().x.pt.quits.length === 1, 'stepping away and back is not a quit');

// The report.
T.hash('#playtest');
const h = T.html();
T.expect(h.includes('Solved first try') && h.includes('100%') && h.includes('Left unfinished'), 'the report shows the figures');
T.expect(h.includes(jb.id) && h.includes(jb2.id) && h.includes('data-act="pt-copy"'), 'it lists the jobs and offers Copy report');
{
  // Send report: a link to a new issue on the public repository, with the report as its text. It is only a link.
  const m = /<a class="btn tool pt-send" href="([^"]+)" target="_blank" rel="noopener">Send report<\/a>/.exec(h), url = m ? m[1].replace(/&amp;/g, '&') : '';
  T.expect(/^https:\/\/github\.com\/rh0d3s-prog\/kaput\/issues\/new\?title=Playtest%20report%2C%20\d{4}-\d{2}-\d{2}&body=/.test(url), 'Send report opens a new issue on the public repository');
  const body = url ? decodeURIComponent(url.split('&body=')[1]) : '';
  T.expect(body.includes('Kaput playtest report') && body.includes(jb.id) && url.length < 8000, 'with the report in it, short enough for a link (' + url.length + ')');
  T.expect(!/[A-Za-z]:\\|@|localhost|kaput\.v1/.test(body), 'and nothing in it but the report');
}
T.sane('report');
let copied = '';
const U = boot({ explain: 'manual', store: T.store, globals: { navigator: { clipboard: { writeText: s => { copied = s; return Promise.resolve(); } } } } });
U.hash('#playtest'); U.click('pt-copy');
const sameG = jb.grade === jb2.grade;
T.expect(/^Kaput playtest report, [^\n]*, build v\d+\nShop: [^\n]+\. Academy: \d+ of \d+ lessons\.\n/.test(copied) && copied.includes('grade ' + jb.grade + ': 1 of ' + (sameG ? 2 : 1) + ' first tries solved') && copied.includes('quit ' + jb2.id), 'the copied text has the grade line and the quit');
T.expect(!/@|undefined|NaN/.test(copied), 'no names, no junk in the copied text');
T.expect(copied.includes('first tries 2, solved first try 50%') && copied.includes(jb2.id + ' g' + jb2.grade + ' 0 left'), 'a job left unfinished on its first try counts as a first try not solved');
{
  // A job whose first try has dropped off the record (only a replay is left, f 0) counts in no first-try figure.
  let text = '';
  const plays = [{ id: 'aged', k: 'job', g: 2, at: 5, s: 1, v: 'proven', t: 2, p: 2, f: 0 }, { id: 'kept', k: 'job', g: 2, at: 6, s: 1, v: 'proven', t: 2, p: 2, f: 1 }];
  const W = boot({ store: { 'kaput.v1': JSON.stringify({ x: { pt: { v: 1, plays, quits: [], st: {} } } }) }, globals: { navigator: { clipboard: { writeText: s => { text = s; return Promise.resolve(); } } } } });
  W.hash('#playtest'); W.click('pt-copy');
  T.expect(text.includes('first tries 1, solved first try 100%') && text.includes('  aged g2 1 - 2/2') && text.includes('  kept g2 1 solved 2/2'), 'a replay whose first try is off the record is not counted as a first try');
  T.expect(!W.html().includes('undefined'), 'and the report still draws');
}
{
  // Full jobs are not benches: what the save keeps of them is on the report, and a save with only them is not empty.
  let text = '';
  const full = { jobs: { 'fj-ck-steak': { stars: 3, q: 5, money: 0, verdict: 'served', n: 2 }, nope: { stars: 3, n: 9 } } };
  const F = boot({ store: { 'kaput.v1': JSON.stringify({ x: { full } }) }, globals: { navigator: { clipboard: { writeText: s => { text = s; return Promise.resolve(); } } } } });
  F.hash('#playtest'); F.sane('report with full jobs only');
  T.expect(!F.html().includes('No plays yet') && F.html().includes('Full jobs and Master class: 1 played, 2 plays in all, 1 at three stars.') && F.html().includes('data-act="pt-copy"'), 'a save with only full jobs has a report to send');
  F.click('pt-copy');
  T.expect(text.includes('Full jobs and Master class: 1 played, 2 plays in all, 1 at three stars.') && text.includes('  full fj-ck-steak 3 stars served 2 plays') && !text.includes('nope'), 'the copied text has the full jobs line and each full job');
  T.expect(!copied.includes('Full jobs and Master class'), 'a report with no full job has no line about them');
}
{
  // Send report on a long record: the link is cut to a length a browser and GitHub take, and says so.
  const plays = [];
  for (let i = 0; i < 400; i++) plays.push({ id: ('job-' + i + '-').padEnd(80, 'abcdefghij'), k: 'job', g: 1 + i % 5, at: 1000 + i, d: 60, s: 1, v: 'proven', t: 3, p: 2, f: 1 });
  let text = '';
  const W = boot({ store: { 'kaput.v1': JSON.stringify({ x: { pt: { v: 1, plays, quits: [], st: {} } } }) }, globals: { navigator: { clipboard: { writeText: s => { text = s; return Promise.resolve(); } } } } });
  W.hash('#playtest'); W.sane('a long report');
  const m = /class="btn tool pt-send" href="([^"]+)"/.exec(W.html()), url = m ? m[1].replace(/&amp;/g, '&') : '', body = url ? decodeURIComponent(url.split('&body=')[1]) : '';
  W.click('pt-copy');
  T.expect(text.length > 30000 && plays.every(r => text.includes('  ' + r.id + ' g')), 'the copied report of 400 jobs is whole (' + text.length + ' characters)');
  T.expect(url.length > 4000 && url.length < 8000, 'its Send report link is cut short enough for a link (' + url.length + ')');
  T.expect(body.endsWith('\n(cut here: Copy report has the whole of it)\n```\n') && body.includes('Kaput playtest report') && body.includes(plays[0].id), 'and the cut says where the whole report is');
}
{
  // Half of a character pair in a saved id (a damaged save, or a cut through one) must not stop the report drawing.
  const lone = 'pump \ud83d', pair = 'pump \ud83d\ude00';
  const plays = [{ id: lone, k: 'job', g: 2, at: 5, s: 1, v: 'proven', t: 2, p: 2, f: 1 }, { id: pair, k: 'job', g: 2, at: 6, s: 1, v: 'proven', t: 2, p: 2, f: 1 }];
  const W = boot({ store: { 'kaput.v1': JSON.stringify({ x: { pt: { v: 1, plays, quits: [], st: {} } } }) } });
  let threw = '';
  try { W.hash('#playtest'); } catch (e) { threw = String(e && e.message); }
  T.expect(!threw && W.html().includes('Playtest report') && W.html().includes('Solved first try'), 'a saved id ending in half a character pair still draws the report' + (threw ? ': ' + threw : ''));
  const m = /class="btn tool pt-send" href="([^"]+)"/.exec(W.html());
  let body = '';
  try { body = m ? decodeURIComponent(m[1].replace(/&amp;/g, '&').split('&body=')[1]) : ''; } catch (e) { body = ''; }
  T.expect(body.includes('pump \ufffd g2') && body.includes(pair + ' g2'), 'the link carries a stand-in for the broken half, and a whole pair as it is');
}
{
  // Jobs that are not written jobs: each kind has its own id, and drawn jobs are one row per shop and size or level.
  const K = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'plumbing' }, shell: { seen: 1 } } }) } });
  const st = () => (K.saved().x.pt || { st: {} }).st;
  // A draw can come up empty ("Try again"): press until the job starts.
  const got = id => Object.keys(st()).filter(k => (id instanceof RegExp ? id.test(k) : k === id));
  const start = (id, act, attrs, timers) => { for (let i = 0; i < 40 && !got(id).length; i++) { clock += 1000; K.click(act, attrs); if (timers) K.runTimers(); } return got(id).length === 1 && st()[got(id)[0]] === 1; };
  T.expect(start('walk-in plumbing m', 'shp-walk-go', { shop: 'plumbing', size: 'm' }), 'a Plumbing walk-in has its own id: ' + Object.keys(st()).join(' | '));
  T.expect(start('walk-in bikes m', 'shp-walk-go', { shop: 'bikes', size: 'm' }), 'a Bicycles walk-in has another: ' + Object.keys(st()).join(' | '));
  T.expect(start('walk-in bikes s', 'shp-walk-go', { shop: 'bikes', size: 's' }), 'and a small one another again');
  T.expect(start('checkup plumbing', 'shp-check', { shop: 'plumbing' }), 'a checkup is named by its shop');
  T.expect(start(/^shop daily plumbing \d{4}-\d\d-\d\d$/, 'shp-day', { shop: 'plumbing' }), 'a shop’s daily by its shop and day: ' + Object.keys(st()).join(' | '));
  T.expect(start('inspect easy', 'sig-inspect', { level: 0 }, true), 'an inspection is not a random job');
  T.expect(start('random easy', 'sig-random', { level: 0 }) && start('random hard', 'sig-random', { level: 2 }), 'a random job by its level');
  T.expect(start(/^daily \d{4}-\d\d-\d\d$/, 'sig-daily'), 'the job of the day by its day: ' + Object.keys(st()).join(' | '));
  const pt = K.saved().x.pt, q = pt.quits.map(r => r.id + '/' + r.k);
  T.expect(q.includes('walk-in plumbing m/shpwalk') && q.includes('walk-in bikes m/shpwalk') && q.includes('inspect easy/random') && q.includes('checkup plumbing/shpcheck'), 'each job replaced while open is a quit under the same id, with its kind: ' + q.join(' | '));
  K.hash('#playtest'); K.sane('report of jobs that are not written jobs');
  T.expect(K.html().includes('title="walk-in plumbing m"') && K.html().includes('title="inspect easy"'), 'and the report lists them');
}
{
  // Seconds on a job are seconds with the page in view: ten minutes behind a locked phone are not play.
  const H = boot({ hash: '#home' });
  H.hash('#jobs-plumbing'); H.click('sig-job', { set: 'plumbing', id: jb.id });
  const doc = H.sandbox.document;
  doc.hidden = true; H.handlers.visibilitychange();
  clock += 600000;
  doc.hidden = false; H.handlers.visibilitychange();
  clock += 30000;
  v.line.forEach(a => doAct(H, a)); doAct(H, { k: 'fix', p: cul.p, mode: cul.mode });
  const hp = H.saved().x.pt, hr = hp.plays[hp.plays.length - 1];
  T.expect(hr && hr.id === jb.id && hr.d === 30, 'time with the page hidden is not counted: ' + (hr && hr.d) + ' s');
  // Hidden when the job is finished: the time away so far is left out too.
  H.click('sig-again');
  clock += 20000;
  doc.hidden = true; H.handlers.visibilitychange();
  clock += 300000;
  v.line.forEach(a => doAct(H, a)); doAct(H, { k: 'fix', p: cul.p, mode: cul.mode });
  const hr2 = H.saved().x.pt.plays[H.saved().x.pt.plays.length - 1];
  T.expect(H.saved().x.pt.plays.length === 2 && hr2.d === 20, 'nor time hidden that has not ended yet: ' + hr2.d + ' s');
  doc.hidden = false; H.handlers.visibilitychange();
}
// Junk in the save is read safely.
const V = boot({ store: { 'kaput.v1': JSON.stringify({ x: { pt: { plays: [{ id: '__proto__' }, { id: 'a', t: -1, ex: 9, v: 'nope' }, 5], quits: 'x', st: [] } } }) } });
V.hash('#playtest'); V.sane('report from junk');
T.done('playtest');
