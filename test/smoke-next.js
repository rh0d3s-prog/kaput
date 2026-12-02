/* Next job on the result of a written job (sigNextJob in src/ext/signal.js): it opens the next unsolved job of the
   same set, it is missing at the end of a finished set and on jobs that are not from a set. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

function sel(T) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(T, s) { if (sel(T) !== s) T.click('sig-sel', { s }); }
function doAct(T, a) {
  if (a.k === 'open') { pick(T, 'm' + a.m); T.click('sig-open'); return; }
  if (a.k === 'fix') { pick(T, 'p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'signoff') { T.click('sig-signoff'); T.click('sig-signoff-yes'); return; }
  if (a.k === 'sense') { pick(T, a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick(T, 'p' + a.p); T.click('sig-' + a.k);
}
function solve(T, jb) {
  const v = S.validate(jb.rig, 200000), cul = S.culprit(v.C);
  if (/id="sig-call" checked/.test(T.html())) T.change('sig-call', { checked: false });
  v.line.forEach(a => doAct(T, a));
  doAct(T, cul ? { k: 'fix', p: cul.p, mode: cul.mode } : { k: 'signoff' });
  if (T.sandbox.__frPeek && T.sandbox.__frPeek()) T.explain(true);
}
const set = SC.sets().find(s => s.id === 'plumbing'), jobs = set.jobs;
const T = boot({});
T.hash('#jobs-plumbing');
T.click('sig-job', { set: 'plumbing', id: jobs[0].id });
solve(T, jobs[0]);
let h = T.html();
T.expect(h.includes('data-act="sig-job" data-set="plumbing" data-id="' + jobs[1].id + '"') && h.includes('>Next job</button>'), 'the result offers the next job of the set');
T.sane('result with next');
T.click('sig-job', { set: 'plumbing', id: jobs[1].id });
T.expect(T.html().includes(jobs[1].rig.title), 'Next job opens it');
solve(T, jobs[1]);
T.expect(T.html().includes('data-id="' + jobs[2].id + '"'), 'and the one after that');
T.key('n');
T.expect(T.html().includes(jobs[2].rig.title) && /Verdict: open/.test(T.html()), 'N on the result opens the next job');
solve(T, jobs[2]);

// The set's list marks the first unsolved job as Next, and links back to the shop.
T.click('sig-leave');
T.hash('#jobs-plumbing');
T.expect(new RegExp('class="row row-next" data-act="sig-job" data-set="plumbing" data-id="' + jobs[3].id + '"').test(T.html()) && (T.html().match(/row-next/g) || []).length === 1, 'the list marks the next job');
T.expect(T.html().includes('data-to="shop-plumbing"'), 'the list links back to its shop');
T.sane('list with next');
T.hash('#record');
T.click('fit-tab', { view: 'record', tab: 'shop' });
T.expect(/data-tab="shop"[^>]*>Shops</.test(T.html()) && /<th scope="row">Home plumbing<\/th><td>3 of 20<\/td>/.test(T.html()), 'Record has a Shops tab with the jobs done in each shop');
T.sane('record by shop');
T.hash('#shop-plumbing');
T.expect(T.html().includes('data-act="sig-job" data-set="plumbing" data-id="' + jobs[3].id + '">Next: '), 'the shop page offers its next job');
const T0 = boot({ hash: '#jobs-plumbing' });
T0.hash('#shop-clinical');
T0.expect(/data-act="sig-job" data-set="clinic" data-id="[^"]+">Start: /.test(T0.html()), 'a new shop page offers Start');
T0.hash('#jobs-plumbing');
T0.expect(!T0.html().includes('row-next'), 'a set not started marks nothing');
T0.expect(/<span class="chip" title="Trainee to Practitioner">Grades 1 to 3<\/span>/.test(T0.html()), 'a set says the grades it spans');
T0.hash('#jobs-electrical');
T0.expect(T0.html().includes('>Grades 1 to 4</span>'), 'Home electrical now reaches grade 4');

// Solved jobs are skipped: with job 3 solved, job 2's result points at job 4.
const T2 = boot({});
T2.click('sig-job', { set: 'plumbing', id: jobs[2].id }); solve(T2, jobs[2]); T2.click('sig-leave');
T2.click('sig-job', { set: 'plumbing', id: jobs[1].id }); solve(T2, jobs[1]);
T2.expect(T2.html().includes('data-id="' + jobs[3].id + '"') && !/data-act="sig-job"[^>]*data-id="/.test(T2.html().replace('data-id="' + jobs[3].id + '"', '')), 'a solved job is skipped');

// The last job of a set that is all done: no Next job.
const store = { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: Object.fromEntries(jobs.map(j => [j.id, { stars: 3, total: 1, par: 1, verdict: 'proven' }])) } } }) };
const T3 = boot({ store });
const last = jobs[jobs.length - 1];
T3.click('sig-job', { set: 'plumbing', id: last.id }); solve(T3, last);
T3.expect(!T3.html().includes('>Next job</button>'), 'no Next job after the last job of a finished set');
T3.expect(/class="sig-setdone"><b>Set done\.<\/b> Every job in Home plumbing is fixed\. All of them proven/.test(T3.html()), 'the last job of a finished set says the set is done');
T.expect(!/sig-setdone/.test(T.html()), 'a set with jobs left says nothing of the kind');

// Today: with a shop picked and a job solved in it, the shop's next job leads, and the Academy is one press away.
const T5 = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'plumbing' }, signal: { jobs: { [jobs[0].id]: { stars: 3, total: 1, par: 1, verdict: 'proven' } } } } }) } });
T5.expect(new RegExp('tcard-next[\\s\\S]*Next in Home plumbing[\\s\\S]*data-id="' + jobs[1].id + '"').test(T5.html()), 'Today leads with the shop once a shop job is solved');
T5.expect(/tcard-next[\s\S]*data-to="academy"/.test(T5.html()), 'and keeps the Academy one press away');
T5.hash('#work');
T5.expect(new RegExp('shop-line[\\s\\S]*data-id="' + jobs[1].id + '"[^>]*>Next job<').test(T5.html()), 'Work offers the next job of your shop beside its name');
T5.hash('#trades');
T5.expect(/1\/\d+ done/.test(T5.html()) || /Your shop/.test(T5.html()), 'a shop tile shows progress once started');
const T6 = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'plumbing' } } }) } });
T6.expect(/tcard-next[\s\S]*Start lesson 1/.test(T6.html()), 'a shop with nothing solved still starts with the Academy');

// A random job is not from a set: no Next job.
const T4 = boot({});
T4.click('sig-random', { level: '0' });
T4.expect(!T4.html().includes('>Next job</button>'), 'a random job has no Next job');
T4.expect(!/Something is off: check/.test(T4.html()), 'a random job tells its story in the customer words');
// Escape steps back up: a set to its shop, a shop to All shops, All shops to Work.
const T7 = boot({ hash: '#jobs-plumbing' });
T7.key('Escape'); T7.expect(T7.sandbox.location.hash === '#shop-plumbing' || /Make it my shop|shop-line|shell-blurb/.test(T7.html()) && T7.html().includes('Home plumbing'), 'Escape on a set goes to its shop');
T7.key('Escape'); T7.expect(T7.html().includes('>All shops</h1>'), 'Escape on a shop goes to All shops');
T7.key('Escape'); T7.expect(/<h1 class="shell-title">Work<\/h1>/.test(T7.html()), 'Escape on All shops goes to Work');
// Make: Your shared jobs opens the players' page on its Your jobs tab.
const T8 = boot({ hash: '#make' });
T8.click('make-shared');
T8.expect(/data-tab="mine" aria-controls="[^"]+" aria-pressed="true"/.test(T8.html()), 'Your shared jobs opens on Your jobs');
// An Academy lesson keeps its own Next lesson and gets no second Next job button.
const T9 = boot({});
T9.click('acad-lesson', { i: '0' });
const L1 = SC.sets().find(s => s.id === 'academy').jobs[0];
solve(T9, L1);
T9.expect(T9.html().includes('data-act="acad-next"') && !T9.html().includes('>Next job</button>'), 'a lesson result has Next lesson and no Next job');
// The field manual lists your shop's sets first.
const TA = boot({ hash: '#fieldmanual', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'grammar' } } }) } });
TA.expect(/<select id="fm-set"><optgroup label="Grammar and editing">/.test(TA.html()), 'the field manual lists your shop first');
T.done('next');
