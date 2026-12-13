/* run-pars: works out the par of every full job and writes src/ext/svc-run-pars.js. Run it in the worktree after adding
   or changing a full job: node tools/run-pars.js. The search takes up to seconds on a computer and far longer on a
   phone, so the game ships the numbers; test/test-runs.js works them out again and fails on one that is out of date. */
'use strict';
const fs = require('fs'), path = require('path'), at = f => path.join(__dirname, '..', f);
const R = require(at('src/run.js'));
fs.readdirSync(at('src/runs')).filter(f => f.endsWith('.js')).sort().forEach(f => require(at('src/runs/' + f)));
const lines = R.jobs().map(j => { const p = R.par(j.C); if (!p.exact) throw new Error(j.id + ': no exact par'); return "  '" + j.id + "': " + p.value; }).sort();
fs.writeFileSync(at('src/ext/svc-run-pars.js'), '/* The par of every full job, so a phone does not have to search for it when a job is handed back.\n' +
  '   Written by tools/run-pars.js; do not edit by hand. test/test-runs.js checks every number. */\nvar RUN_PARS = {\n' + lines.join(',\n') + '\n};\n');
console.log(lines.length + ' pars written');
