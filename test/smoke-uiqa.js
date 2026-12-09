// The UI QA pass of 2026-12-08 (words that overlap or are cut), the checks a headless run can make: Today shows a
// half-played daily job once, not again as a Continue card; another job left half done still gets its Continue card;
// How to troubleshoot says Wrong diagnosis in plain case; a module's name sits on its outline's edge, clear of its
// parts' names. The layout fixes themselves (job cards, sheets, module names) are measured in the browser with
// tools/ui-audit.js, which now reports overlapping and cut words.
'use strict';
const H = require('./harness.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

let checks = 0, fails = 0;
function expect(ok, what) { checks++; if (!ok) { fails++; console.log('  FAIL: ' + what); } }
const count = (h, re) => (h.match(re) || []).length;

// 1. Today's job left half done: its own card says Back to the job, and there is no second Continue card for it.
{
  const T = H.boot({ hash: '#home' });
  T.click('sig-daily');
  T.click('go', { to: 'home' });
  const h = T.html();
  expect(/data-act="sig-daily">Back to the job</.test(h), 'the daily card offers Back to the job');
  expect(!/tcard-cont/.test(h), 'no Continue card repeats the same job');
  expect(count(h, /Back to the job/g) === 1, 'Back to the job is on Today once');
}
// 2. Another job left half done keeps its Continue card.
{
  const T = H.boot({ hash: '#home' });
  const set = SC.sets().find(s => s.id === 'plumbing');
  T.hash('#jobs-plumbing');
  T.click('sig-job', { set: 'plumbing', id: set.jobs[0].id });
  T.click('go', { to: 'home' });
  expect(/tcard-cont/.test(T.html()) && T.html().includes(set.jobs[0].rig.title), 'a set job left half done still shows Continue');
}
// 3. How to troubleshoot: the verdict is written in plain case.
{
  const T = H.boot({ hash: '#service-guide' });
  T.click('fit-topic', { view: 'svc-guide', tab: 't9' });
  const h = T.html();
  expect(/Wrong diagnosis\./.test(h) && !/dIAGNOSIS/.test(h), 'no stray capitals in Wrong diagnosis');
}
// 5. The copy box (outside #app) closes when the screen changes, so it cannot take the next screen's Escape.
{
  const T = H.boot({ hash: '#write' });
  T.click('ws-copy', { k: 'prompt' });
  expect(T.els.copybox && T.els.copybox.hidden === false, 'the AI prompt opens in the copy box');
  T.hash('#remix');
  expect(T.els.copybox.hidden === true, 'going to another screen closes it');
}
// 4. A module's name is drawn on the bottom edge of its outline or block, below its parts' names.
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'signal-board.js'), 'utf8');
  expect(/SG_H \+ 4 - ins2/.test(src) && /\(c\.y1 \+ 1\) \* SG_H \+ 1/.test(src), 'open and closed module names sit on the edge');
}

console.log('smoke-uiqa: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
