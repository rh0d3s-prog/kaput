/* Every authored full job (src/runs/*.js, docs/design-full-jobs.md): valid and fair (validate: an exact par, a blind
   plan worse than par, timing that matters), quick enough for a browser, written to the house rules (nothing on the
   bench names the answer), and every shop has a grade 4 and a grade 5, judged on one goal per shop. */
'use strict';
const R = require('../src/run.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'runs');
fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => require(path.join(dir, f)));
let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }

// The shops (src/ext/shell.js SHELL_SHOPS) and the goal each is judged on.
const GOALS = { auto: 'Customer', plumbing: 'Customer', electrical: 'Safety', cooking: 'Taste', hvac: 'Comfort', appliance: 'Customer', baking: 'Taste',
  computers: 'Customer', clinical: 'Patient', money: 'Fees', grammar: 'Clarity', garden: 'Harvest', engines: 'Customer', bikes: 'Ride', motorcycles: 'Customer',
  electronics: 'Customer', logic: 'Uptime', aviation: 'Safety', field: 'Customer' };
// node test/test-runs.js <shop> checks one shop's jobs while they are being written.
const ONLY = process.argv[2] || '';
const jobs = R.jobs().filter(j => !ONLY || j.shop === ONLY);
ok(jobs.length >= 2, 'there are full jobs');
// Each shop has its own two-letter id prefix (fj-xx-), so an id names its shop.
const PREFIX = {};
for (const j of jobs) {
  const m = /^fj-([a-z]{2})-/.exec(j.id), p = m ? m[1] : '?';
  ok(!!m, j.id + ': id is fj-<two letters>-<name>');
  ok(!PREFIX[p] || PREFIX[p] === j.C.shop, j.id + ': prefix ' + p + ' is also used by ' + PREFIX[p]);
  PREFIX[p] = PREFIX[p] || j.C.shop;
}
// The pars the game ships (src/ext/svc-run-pars.js): one per job, each the number the search finds today.
const PARS = new Function(fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'svc-run-pars.js'), 'utf8') + '\nreturn RUN_PARS;')();
Object.keys(PARS).forEach(id => ok(R.jobs().some(j => j.id === id), id + ': a stored par for a job that is gone (run node tools/run-pars.js)'));
for (const j of jobs) {
  const tag = j.id, C = j.C, t0 = Date.now(), v = R.validate(j.spec), ms = Date.now() - t0;
  ok(v.ok, tag + ': ' + v.errors.join('; '));
  ok(PARS[j.id] === v.par, tag + ': the stored par is ' + PARS[j.id] + ', the search says ' + v.par + ' (run node tools/run-pars.js)');
  // A guard against a runaway search, not a speed target: a loaded machine took 6.6 s for the outboard.
  ok(ms < 10000, tag + ': validates in ' + ms + ' ms (under 10 s)');
  ok(/^fj-[a-z0-9-]+$/.test(j.id), tag + ': id starts fj-');
  ok(GOALS.hasOwnProperty(C.shop), tag + ': a real shop (' + C.shop + ')');
  ok(C.goal.name === GOALS[C.shop], tag + ': judged on ' + GOALS[C.shop] + ' (says ' + C.goal.name + ')');
  ok(C.goal.money === (C.shop === 'money'), tag + ': only money jobs are judged on money alone');
  ok(C.grade >= 4 && C.grade <= 6, tag + ': grade 4, 5 or 6');
  ok((C.grade === 6) === !!C.mc, tag + ': Master class features belong to grade 6 and grade 6 uses them');
  ok(C.title.length <= 40, tag + ': title at most 40 letters');
  ok(C.story.length <= 180, tag + ': story at most 180 letters, so the ticket fits 360x640 (' + C.story.length + ')');
  ok(C.scene.length >= 60, tag + ': a scene');
  ok(C.how && C.how[0] && C.how[1].length > 80, tag + ': a how-it-works card');
  ok(C.steps.length >= 4, tag + ': at least four steps');
  ok(C.lanes.some(l => l.id === 'you'), tag + ': a lane for your hands (id you)');
  if (C.grade === 6) {
    // Master class: a cause that hides on the first try, a test you can run again, a test under a condition, a hand-back
    ok(C.faults.some(F => F.k === 'cause' && F.tries > 1), tag + ': a cause that may not show on the first try');
    ok(C.checks.some(ck => ck.again > 1), tag + ': a test that can be run again');
    ok(C.checks.some(ck => ck.adds) || C.steps.some(st => st.sets), tag + ': a test or step that makes a condition');
    ok(C.checks.length >= 4, tag + ': at least four tests');
    // fixing everything without testing is clearly worse than par: a point (or $300), or $100 in a money job
    if (v.ok) ok(v.par - v.blind >= (C.goal.money ? 100 : 300), tag + ': fixing everything blind is clearly worse than par (' + (v.par - v.blind) + ')');
    ok(C.faults.filter(F => F.k === 'cause').length >= 3, tag + ': at least three possible causes');
    ok(C.steps.filter(st => !st.opt).length === 1, tag + ': one needed step, the hand-back, so you choose when the job ends');
    // two causes that read the same on some test, so one reading is not enough
    ok(C.checks.some(ck => { const t = Object.keys(ck.reads).map(k => ck.reads[k]); return t.length > new Set(t).size; }), tag + ': two causes that look alike on one test');
  } else {
    ok(C.rules.length >= 2, tag + ': at least two timing rules');
    ok(C.steps.some(st => st.on.length >= 2), tag + ': a step that holds two lanes at once (do this while doing that)');
    if (C.grade === 5) ok(C.cases.some(c => c.length >= 2), tag + ': grade 5 has a case with two problems at once');
    else ok(C.cases.length >= 3, tag + ': grade 4 has at least three cases');
  }
  // nothing names the answer
  const names = C.faults.map(f => f.name.toLowerCase().replace(/^the /, ''));
  for (const ck of C.checks) [ck.normal].concat(Object.values(ck.reads)).forEach(t => names.forEach(n => ok(t.toLowerCase().indexOf(n) < 0, tag + ': the check ' + ck.id + ' does not read out "' + n + '"')));
  names.forEach(n => ok(C.story.toLowerCase().indexOf(n) < 0 && C.title.toLowerCase().indexOf(n) < 0, tag + ': the story does not name "' + n + '"'));
  // nor does anything else on screen while the job is open: a test's name and line, stock, a step, a lane, a condition
  const shown = [];
  C.checks.forEach(ck => shown.push(['test ' + ck.id, ck.name], ['test ' + ck.id + ', its line', ck.line]));
  C.stock.forEach(k => shown.push(['stock ' + k.id, k.name], ['stock ' + k.id + ', its line', k.line]));
  C.steps.forEach(st => shown.push(['step ' + st.id, st.name], ['step ' + st.id + ', its line', st.line]));
  C.lanes.forEach(l => shown.push(['lane ' + l.id, l.name]));
  (C.conds || []).forEach(k => shown.push(['condition ' + k.id, k.name]));
  shown.forEach(([what, t]) => names.forEach(n => ok(String(t || '').toLowerCase().indexOf(n) < 0, tag + ': ' + what + ' does not name "' + n + '"')));
  // every fault can be met, and a check reads each fault or the play shows it (a slow lane shows when a step runs late)
  C.faults.forEach((F, f) => {
    const read = C.checks.some(ck => ck.reads[f] !== undefined && ck.reads[f] !== ck.normal);
    ok(read || F.k === 'slow', tag + ': a check can tell ' + F.id + ' from normal');
  });
  if (v.ok) C.cases.forEach((c, h) => { const G = R.master(C, h); ok(R.result(G).sure >= v.par, tag + ': the master is sure of par in case ' + h); });
}
for (const shop of Object.keys(GOALS).filter(s => !ONLY || s === ONLY)) {
  const mine = jobs.filter(j => j.shop === shop);
  [4, 5, 6].forEach(g => ok(mine.filter(j => j.grade === g).length >= 2, shop + ': two grade ' + g + ' full jobs or more'));
}
console.log('test-runs: ' + jobs.length + ' full jobs, ' + checks + ' checks' + (fails ? ', ' + fails + ' failed' : ', all passed'));
process.exit(fails ? 1 : 0);
