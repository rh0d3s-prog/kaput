/* The written answers to "So what was it?" (src/whys.js, docs/why-answers.md): every written job with a fault has
   them, they name the part really at fault, and they keep to the rules a phone screen and a plain reader need.
   node test/test-whys.js [src/whys file name, e.g. cooking.js]  checks one file's jobs only, while it is being written. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js'), L = require('../src/levels.js'), W = require('../src/whys.js');
const at = d => path.join(__dirname, '..', 'src', d);
for (const f of fs.readdirSync(at('sigpacks')).filter(f => f.endsWith('.js')).sort()) require(path.join(at('sigpacks'), f));
const only = process.argv[2];
for (const f of fs.readdirSync(at('whys')).filter(f => f.endsWith('.js') && (!only || f === only)).sort()) require(path.join(at('whys'), f));
let fails = 0, checks = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 80) console.log('  FAIL: ' + msg); } }
// Words that belong to the engine or to a classroom, and phrasings the owner found confusing.
const BAD = /—|!|\bsimply\b|got (more|less) than it should|passed that on|\bupstream\b|\bdownstream\b|culprit|symptom|hypothes|\b(NAND|XOR|NOR)\b/i;
const LIM = { q: 120, yes: 170, no: 150, why: 170 };
const jobs = {};
let withFault = 0, longest = 0;
for (const s of SC.sets()) for (const jb of s.jobs) {
  const tree = SC.isTreeJob(jb), rig = tree ? jb.tree : jb.rig;
  const c = tree ? L.culprit(L.validate(jb.tree, 200000).T) : S.culprit(S.validate(jb.rig, 200000).C);
  jobs[jb.id] = { s: s.id, part: !c ? null : tree ? rig.boards[c.b].parts[c.p].n : rig.parts[c.p].n, skin: rig.skin };
  if (c) withFault++;
  if (!only && c) ok(!!W.get(jb.id), s.id + '/' + jb.id + ': has its written answers');
}
let rightLongest = 0, n = 0;
W.ids().forEach(id => {
  const w = W.get(id), j = jobs[id];
  ok(!!j, id + ': is a written job');
  if (!j) return;
  const t = j.s + '/' + id + ': ';
  ok(j.part !== null, t + 'has a fault to ask about');
  ok(w.part === j.part, t + 'names the part at fault (' + w.part + ', the board says ' + j.part + ')');
  ok(Array.isArray(w.no) && w.no.length === 2 && w.no.every(x => Array.isArray(x) && x.length === 2), t + 'has two wrong answers, each with why');
  ok(typeof w.q === 'string' && /\?$/.test(w.q), t + 'asks a question');
  // `was` finishes "Part ..." on the result, in place of the fault's general words.
  ok(w.was === undefined || typeof w.was === 'string' && /^[a-z][^<>&'!]{4,44}$/.test(w.was) && !/[.,]$/.test(w.was), t + 'says in a few words what the part had done: ' + w.was);
  const all = [['q', w.q], ['yes', w.yes]]; w.no.forEach(x => { all.push(['no', x[0]], ['why', x[1]]); });
  all.forEach(([k, v]) => {
    ok(typeof v === 'string' && v.length >= 12 && v === v.trim(), t + k + ' is text');
    ok(v.length <= LIM[k], t + k + ' is at most ' + LIM[k] + ' characters (' + v.length + '): ' + v);
    ok(/[.?]$/.test(v), t + k + ' ends like a sentence: ' + v);
    ok(/^[A-Z0-9“]/.test(v), t + k + ' starts with a capital: ' + v);
    ok(!/[<>&]/.test(v) && !/'/.test(v), t + k + ' is plain text with curly apostrophes: ' + v);
    const b = j.skin === 'text' || /^logic|^hard-logic/.test(j.s) ? null : BAD.exec(v);
    ok(!b, t + k + ' avoids "' + (b && b[0]) + '": ' + v);
    longest = Math.max(longest, v.length);
  });
  ok(new Set([w.yes, w.no[0][0], w.no[1][0]]).size === 3, t + 'has three different answers');
  if (w.yes.length > Math.max(w.no[0][0].length, w.no[1][0].length)) rightLongest++;
  n++;
});
// The right answer must not be the one with the most words every time.
if (n >= 10) ok(rightLongest / n <= 0.65, 'the right answer is the longest in at most 65 of 100 jobs (' + Math.round(100 * rightLongest / n) + ')');
console.log(fails ? fails + ' of ' + checks + ' why checks FAILED' : 'whys: ' + n + ' jobs written of ' + withFault + ' with a fault, longest ' + longest + ' characters, ' + checks + ' checks passed');
process.exit(fails ? 1 : 0);
