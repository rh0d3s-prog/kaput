/* The work order and the known-good unit on the service play screen: questions asked from the briefing (the first
   free, the next a minute each, each once), answers kept in the briefing and the log; comparing with a known-good
   unit costs a test and its minutes and shows its reading beside yours; with Coach on the healthy reading shows free. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const H = require('./harness.js'), boot = o => H.boot(Object.assign({ manAll: true }, o || {}));
const T = boot();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
const bill = () => /<b>\$(\d+)<\/b><span>bill · (\d+) min<\/span>/.exec(T.html());
const tests = () => Number(/<b>(\d+)<\/b><span>tests?<\/span>/.exec(T.html())[1]);
function sel() { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(s) { if (sel() !== s) T.click('sig-sel', { s }); }

const jb = job('g-crank');
T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' });
let h = T.html();
T.expect(h.includes('class="sig-ask"') && (h.match(/data-act="sig-ask"/g) || []).length === 3, 'the briefing offers the three questions');
T.expect(h.includes(esc(jb.questions[0].q) + ' · free</button>'), 'the first question is free');
T.click('sig-ask', { q: 0 });
h = T.html();
T.expect(h.includes(esc(jb.questions[0].a)) && tests() === 0 && bill()[2] === '0', 'the answer shows, for no test and no minutes');
T.expect(h.includes(esc(jb.questions[1].q) + ' · 1 min</button>'), 'the next question costs a minute');
T.click('sig-ask', { q: 1 });
T.expect(bill()[2] === '1' && tests() === 0, 'the second question costs a minute and no test');
T.click('sig-ask', { q: 1 });
T.expect(bill()[2] === '1', 'a question cannot be asked twice');
T.expect(T.html().includes('Asked: ' + esc(jb.questions[0].q)), 'the log keeps the answers');
// Compare with a known-good car.
T.expect(T.has('sig-compare') && /1 test · 10 min<\/button>/.test(T.html()), 'the briefing offers a known-good car for a test and ten minutes');
T.click('sig-compare');
T.expect(tests() === 1 && bill()[2] === '11' && !T.has('sig-compare'), 'comparing costs a test and ten minutes, once');
pick('p2'); T.click('sig-meter');
T.expect(/<p class="sig-known">The known-good one reads [^<]+ here\.<\/p>/.test(T.html()), 'after comparing, a reading shows the known-good one beside it');
T.sane('work order');
T.click('sig-leave');

// Coach on: the healthy reading shows free, without a compare.
T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-lamp' });
T.change('sig-coach', { checked: true });
pick('p3'); T.click('sig-meter');
T.expect(/<p class="sig-known">With Coach: a healthy system reads [^<]+ here\.<\/p>/.test(T.html()), 'with Coach on, a healthy reading shows beside yours for free');
T.change('sig-coach', { checked: false });
T.expect(!T.html().includes('class="sig-known"'), 'with Coach off and no compare, nothing says what it should be');
T.click('sig-leave');
T.done('workorder');
