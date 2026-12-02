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
// Junk in the save is read safely.
const V = boot({ store: { 'kaput.v1': JSON.stringify({ x: { pt: { plays: [{ id: '__proto__' }, { id: 'a', t: -1, ex: 9, v: 'nope' }, 5], quits: 'x', st: [] } } }) } });
V.hash('#playtest'); V.sane('report from junk');
T.done('playtest');
