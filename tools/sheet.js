/* Scenario files from the command line (src/sheet.js is the reader the game uses).
     node tools/sheet.js read <file>           check a scenario file: what is wrong in plain words, or its par and bill
     node tools/sheet.js write <set> <job id>  print an authored job as a scenario file (a model to copy from)
     node tools/sheet.js prompt | template | example | spec    print the texts the Make screen offers
   Use read on a file the owner hands over before building anything from it. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const K = require(path.join(root, 'src/sheet.js'));
const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'read' && a) {
  const r = K.read(fs.readFileSync(a, 'utf8'));
  if (!r.ok) { console.log((r.stage === 'check' ? 'It reads, but it is not a fair job yet:' : 'Not readable yet:')); r.errors.forEach(e => console.log('  ' + (e.line ? 'line ' + e.line + ': ' : '') + e.msg)); process.exit(1); }
  const v = r.v, title = r.kind === 'tree' ? r.tree.title : r.rig.title;
  console.log(title + ': fair. ' + (r.kind === 'tree' ? 'A whole machine of ' + r.tree.boards.length + ' boards' : 'One board of ' + r.rig.parts.length + ' parts') + ', par ' + v.par + (v.parBill ? ', fair bill ' + v.parBill.min + ' min $' + v.parBill.usd : '') + ', look ' + r.skin + '.');
} else if (cmd === 'write' && a && b) {
  const SC = require(path.join(root, 'src/signal-content.js')), dir = path.join(root, 'src/sigpacks');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
  const set = SC.sets().find(s => s.id === a), job = set && set.jobs.find(j => j.id === b);
  if (!job) { console.log('No job ' + b + ' in set ' + a + '.'); process.exit(1); }
  const w = K.write(job.tree || job.rig, { scene: job.scene, how: job.how, ask: job.questions });
  process.stdout.write(w.text);
  if (w.lost.length) console.error('# a sheet cannot say: ' + w.lost.join(', '));
} else if (['prompt', 'template', 'example', 'spec'].indexOf(cmd) >= 0) process.stdout.write(K[cmd.toUpperCase()] + '\n');
else { console.log('usage: node tools/sheet.js read <file> | write <set> <job id> | prompt | template | example | spec'); process.exit(2); }