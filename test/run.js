/* Runs every test file: every test-*.js and smoke-*.js. Build first: node build.js
   Files run in parallel, four at a time by default (set KAPUT_JOBS=1 to run them one by one). Results are printed in
   file order with each file's time, so the output reads the same however the work was scheduled. */
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const files = fs.readdirSync(__dirname).filter(f => /^(test|smoke)-.+\.js$/.test(f)).sort();
const jobs = Math.max(1, Math.min(files.length, Number(process.env.KAPUT_JOBS) || Math.min(4, os.cpus().length)));

function runOne(f) {
  return new Promise(resolve => {
    const t0 = Date.now(), out = [], err = [];
    const c = spawn(process.execPath, [path.join(__dirname, f)], { stdio: ['ignore', 'pipe', 'pipe'] });
    c.stdout.on('data', d => out.push(d));
    c.stderr.on('data', d => err.push(d));
    c.on('close', code => resolve({ f, code, secs: (Date.now() - t0) / 1000, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') }));
  });
}

(async () => {
  const T0 = Date.now(), results = new Array(files.length);
  let next = 0;
  async function worker() { while (next < files.length) { const i = next++; results[i] = await runOne(files[i]); } }
  await Promise.all(Array.from({ length: jobs }, worker));
  let bad = 0;
  for (const r of results) {
    const lines = r.stdout.trim().split('\n');
    console.log((r.code === 0 ? 'PASS  ' : 'FAIL  ') + r.f.padEnd(26) + (r.secs.toFixed(1) + 's').padStart(7) + '  ' + (lines[lines.length - 1] || ''));
    if (r.code !== 0) {
      bad++;
      console.log(lines.filter(l => /FAIL|rror/.test(l)).slice(0, 25).join('\n'));
      if (r.stderr) console.log(r.stderr.split('\n').slice(0, 20).join('\n'));
    }
  }
  console.log(files.length + ' files, ' + jobs + ' at a time, ' + ((Date.now() - T0) / 1000).toFixed(0) + 's');
  console.log(bad ? bad + ' test file(s) failed' : 'ALL TEST FILES PASSED');
  process.exit(bad ? 1 : 0);
})();
