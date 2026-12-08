/* Prove full jobs (src/run.js): node tools/prove-run.js [shop or job id or file] [--plans]
   Prints, per job: valid or the errors, par (goal score and money), the search size, the blind plan's value, and per
   case the best with the problem known against starting everything at once. --plans adds the master's timeline for
   every case. */
'use strict';
const path = require('path'), fs = require('fs');
const R = require('../src/run.js');
const dir = path.join(__dirname, '..', 'src', 'runs');
fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().forEach(f => require(path.join(dir, f)));
const arg = process.argv[2] || '', plans = process.argv.indexOf('--plans') > 0;
let list = R.jobs();
if (arg && !arg.startsWith('--')) list = list.filter(j => j.id === arg || j.shop === arg || ('src/runs/' + j.shop + '.js').endsWith(arg));
let bad = 0;
function fmt(C, v) { const s = R.split(C, v); return C.goal.money ? '$' + s.money + ' lost' : C.goal.name + ' ' + s.q + '/' + C.goal.max + ', $' + s.money; }
function timeline(G) {
  const C = G.C, out = [];
  G.log.forEach(e => {
    if (e.k === 'wait') return;
    const what = e.k === 'start' ? C.steps[e.s].name : e.k === 'check' ? 'check: ' + C.checks[e.c].name + ' -> ' + G.seen[e.c] : 'fresh: ' + C.stock[e.s].name;
    out.push('t' + e.t + ' ' + what);
  });
  return out;
}
for (const j of list) {
  const t0 = Date.now(), v = R.validate(j.spec);
  const ms = Date.now() - t0;
  if (!v.ok) bad++;
  console.log((v.ok ? 'ok   ' : 'FAIL ') + j.id + ' (grade ' + j.grade + ', ' + j.shop + ') ' + ms + ' ms' + (v.errors.length ? '\n     ' + v.errors.join('\n     ') : ''));
  if (!v.C) continue;
  const C = v.C;
  console.log('     par: ' + fmt(C, v.par) + '; nodes ' + v.nodes + '; blind plan: ' + (v.blind === null ? '-' : fmt(C, v.blind)));
  (v.cases || []).forEach(c => console.log('     case ' + R.caseName(C, c.h) + ': best known ' + fmt(C, c.best) + ', all at once ' + fmt(C, c.asap)));
  if (plans) C.cases.forEach((cs, h) => {
    const G = R.master(C, h), r = R.result(G);
    console.log('     master, ' + R.caseName(C, h) + ': ' + fmt(C, r.value) + ' sure ' + fmt(C, r.sure) + ' done t' + G.t);
    timeline(G).forEach(l => console.log('        ' + l));
  });
}
console.log(list.length + ' full jobs, ' + bad + ' failing');
process.exitCode = bad ? 1 : 0;
