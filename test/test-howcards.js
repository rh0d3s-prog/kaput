/* The how-it-works cards (job.how = { h, b }): every job in every set has one, shown in the Field manual once the job
   is solved. h is a short plain title; b is plain text of 2 or 3 short paragraphs split by a blank line, with no HTML,
   no em dash, no exclamation mark and no "simply". Prints how many cards were checked, per set. */
'use strict';
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));

let fails = 0, checks = 0, cards = 0;
function ok(cond, msg) { checks++; if (!cond) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const EM = String.fromCharCode(0x2014);

const sets = SC.sets();
ok(sets.length >= 10, 'the sigpacks register their sets (' + sets.length + ')');
const per = [];
sets.forEach(s => {
  let n = 0;
  s.jobs.forEach(j => {
    const at = s.id + '/' + j.id + ': ';
    const how = j.how;
    ok(how && typeof how === 'object', at + 'has a how card');
    if (!how || typeof how !== 'object') return;
    const h = how.h, b = how.b;
    ok(typeof h === 'string' && h.trim().length > 0 && h.length <= 60, at + 'title is 1 to 60 characters (' + (h && h.length) + ')');
    ok(typeof b === 'string' && b.length >= 60 && b.length <= 900, at + 'body is 60 to 900 characters (' + (b && b.length) + ')');
    if (typeof h !== 'string' || typeof b !== 'string') return;
    const paras = b.split('\n\n');
    ok(paras.length >= 2 && paras.length <= 3, at + 'body has 2 or 3 paragraphs (' + paras.length + ')');
    ok(paras.every(p => p.trim().length > 0 && p === p.trim()), at + 'no empty or padded paragraph');
    const all = h + '\n' + b;
    ok(!/[<>]/.test(all), at + 'no HTML tags');
    ok(all.indexOf(EM) < 0, at + 'no em dash');
    ok(all.indexOf('!') < 0, at + 'no exclamation mark');
    ok(!/\bsimply\b/i.test(all), at + 'no "simply"');
    n++; cards++;
  });
  per.push(s.id + ' ' + n);
});
console.log('  cards per set: ' + per.join(', '));
console.log(fails ? fails + ' of ' + checks + ' how card checks FAILED' : 'how cards: ' + cards + ' cards checked, ' + checks + ' checks passed');
process.exit(fails ? 1 : 0);
