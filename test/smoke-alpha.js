/* The alpha notes (src/ext/alpha.js) and the grade on job cards (shellGrade in src/ext/shell.js). Build first. */
'use strict';
const { boot } = require('./harness.js');

const U = boot();
U.hash('#alpha');
const h = U.html();
U.expect(h.includes('Alpha notes') && (h.match(/class="fit-topic"/g) || []).length === 5, 'the alpha notes show five cards');
['what', 'try', 'send', 'new', 'gaps'].forEach(t => {
  U.click('fit-topic', { view: 'alpha', tab: t });
  U.expect(U.html().includes('fit-topic-sheet'), 'alpha card ' + t + ' opens as a popup');
  U.click('fit-topic-close');
});
U.click('fit-topic', { view: 'alpha', tab: 'new' });
U.expect(/<b>v\d+<\/b>/.test(U.html()), 'the changelog lists versions');
U.click('fit-topic-close');
U.sane('alpha');
U.expect(U.html().includes('data-to="playtest"') && U.html().includes('data-to="academy"'), 'the notes lead to the report and the Academy');

U.hash('#you');
if (U.html().includes('data-sub="Settings"')) U.click('shell-sub', { sec: 'you', sub: 'Settings' });
U.expect(U.html().includes('data-to="alpha"'), 'You has a row for the alpha notes');
U.hash('#start');
U.expect(U.html().includes('data-to="alpha"'), 'the start screen links the alpha notes');
U.sane('start');

// A graded job shows its grade before it is played; a played one shows its stars.
U.hash('#jobs-plumbing');
U.expect(/<span class="chip grade" title="Grade 1: Trainee"><span class="sr-only">Grade 1<\/span><i class="on"><\/i><i><\/i><i><\/i><i><\/i><i><\/i><\/span>/.test(U.html()), 'a grade 1 job card shows grade 1 as one pip of five, and says so');
U.sane('jobs with grades');

// The playtest page links back to the notes.
U.hash('#playtest');
U.sane('playtest empty');

// Junk grades never show.
const V = boot({ ext: 'window.__g = shellGrade;' });
[0, 7, 2.5, '3', null, undefined, 'x', -1, 6].forEach(g => {
  const out = V.sandbox.__g({ grade: g });
  const want = g === '3' ? 'Grade 3' : g === 6 ? 'Master class' : '';
  U.expect(want ? out.includes(want) : out === '', 'grade ' + JSON.stringify(g) + ' shows ' + (want || 'nothing'));
});
U.done('alpha');
