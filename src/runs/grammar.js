/* Full jobs: Grammar and editing (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on clarity:
   what the reader gets. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a newsletter's press day. Edit, query the writer, the writer revises, lay out, then proof aloud with
  // a partner following the copy (copyholding), check a paid ad against its signed order, and send it to the printer.
  R.add({
    id: 'fj-gr-news', shop: 'grammar', grade: 4,
    title: 'The newsletter goes to press',
    story: 'A neighborhood newsletter: a lead story from a volunteer writer, three pages of notices, one paid ad. The mailing house collects the printed copies at 6 pm.',
    scene: 'The editor\'s spare room, with a laptop and a phone. The writer is on call all day. The print shop down the road prints the issue and hands it to the mailing house. The hardware store emailed its ad last week, as it does every month.',
    goal: { name: 'Clarity', max: 10 },
    time: { step: 1, unit: 'hour', start: 480 }, ticks: 11,
    words: { card: 'Production list', stock: 'Copy in', checks: 'Read and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }, { id: 'writer', name: 'The writer' }, { id: 'press', name: 'Print shop' }],
    stock: [
      { id: 'ad', name: 'Hardware store ad', cost: 0, fresh: 25, line: 'New: the designer rebuilds the ad from the signed order, for a rush fee.' }
    ],
    steps: [
      { id: 'layout', name: 'Lay out the notice pages', on: ['you'], dur: 2, uses: ['ad'], line: 'Three pages of notices, and the ad on page four.' },
      { id: 'edit', name: 'Edit the lead story', on: ['you'], dur: 2, line: 'Cut it to length, mark the questions.' },
      { id: 'query', name: 'Queries with the writer', on: ['you', 'writer'], dur: 1, after: ['edit'], line: 'On the phone, line by line.' },
      { id: 'revise', name: 'Writer revises', on: ['writer'], dur: 2, after: ['query'], line: 'The writer answers the questions in the text.' },
      { id: 'fit', name: 'Fit the lead story', on: ['you'], dur: 1, after: ['revise', 'layout'], line: 'Pour it into page one and fix the breaks.' },
      { id: 'aloud', name: 'Proof aloud with the writer', on: ['you', 'writer'], dur: 1, after: ['fit'], opt: true, line: 'One reads the page, the other follows the copy.' },
      { id: 'print', name: 'Print run', on: ['press'], dur: 2, after: ['fit'], line: 'The shop prints, folds and boxes the copies.' }
    ],
    rules: [
      { k: 'first', a: 'aloud', b: 'print', loss: 2, why: 'The editor has read the story too often to see it. Read aloud against the copy, a dropped word or a wrong name stands out; skipped, it goes to every house on the street.' },
      { k: 'by', a: 'print', t: 10, loss: 3, why: 'The mailing house collects at 6 pm. Copies not boxed by then miss this week\'s mail.' }
    ],
    faults: [
      { id: 'oldad', name: 'The ad was last month\'s copy', k: 'bad', stock: 'ad', loss: 3, why: 'The store sent last month\'s file by mistake. Its sale dates were over, and readers came in for a sale that had ended.' },
      { id: 'slowpress', name: 'The print shop was backed up', k: 'slow', lane: 'press', add: 2, why: 'A big job was on the press ahead of the newsletter, so the run started two hours later than promised.' }
    ],
    checks: [
      { id: 'glance', name: 'Glance at the ad', dur: 0, cost: 0, line: 'Open the file and look.', reads: { '': 'A tool sale, the dates in bold, the store\'s logo.', oldad: 'A tool sale, the dates in bold, the store\'s logo.' } },
      { id: 'order', name: 'Read the ad against the order', on: ['you'], dur: 1, cost: 0, line: 'Every date and price against the order the store signed.', reads: { '': 'Dates and prices match the order.', oldad: 'The sale dates are a month before the order\'s.' } },
      { id: 'shop', name: 'Call the print shop', dur: 0, cost: 0, line: 'Ask when the run can start.', reads: { '': 'They can start as soon as the file comes in.', slowpress: 'There is a long job on the press ahead of yours.' } }
    ],
    how: ['Why editors read it aloud, and check the ad against the order', 'Reading silently, the eye fills in what it expects: a missing "not", a name spelled the old way. Reading aloud against the copy forces every word through. A paid ad is checked against the signed order, not by eye: last month\'s ad looks just like this month\'s. On deadline day, ask the printer early: if the press is late, the steps you can drop are the ones that cost the least.']
  });
  // Real procedure: producing a printed voter guide. Edit the candidates' answers without changing their meaning, confirm
  // every polling site by phone during office hours, check maps and names against the source, then a final proof and print.
  R.add({
    id: 'fj-gr-ballot', shop: 'grammar', grade: 5,
    title: 'The school vote guide',
    story: 'A voter guide for a school board vote: each candidate\'s answers, edited, and a page of polling places on a district map. It goes to the mailing house at 6 pm.',
    scene: 'The district office\'s small press room. A part-time fact-checker calls each polling site; the sites answer the phone only in the morning. The writer who took down the answers is around today. The folder of files was put together from last year\'s guide.',
    goal: { name: 'Clarity', max: 10 },
    time: { step: 1, unit: 'hour', start: 480 }, ticks: 11,
    words: { card: 'Production list', stock: 'Files', checks: 'Read and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }, { id: 'writer', name: 'The writer' }, { id: 'checker', name: 'Fact-checker' }, { id: 'press', name: 'Print shop' }],
    stock: [
      { id: 'map', name: 'District map', cost: 0, fresh: 30, line: 'New: the county mapping office sends a fresh file, for a fee.' },
      { id: 'style', name: 'House style sheet', cost: 0, fresh: 10, line: 'New: the district office prints this year\'s sheet, for a small charge.' }
    ],
    steps: [
      { id: 'answers', name: 'Edit the candidate answers', on: ['you'], dur: 2, uses: ['style'], line: 'Trim each answer to length; keep the candidate\'s words.' },
      { id: 'query', name: 'Queries with the writer', on: ['you', 'writer'], dur: 1, after: ['answers'], line: 'Every cut that might change a meaning, read back.' },
      { id: 'revise', name: 'Writer checks the cuts', on: ['writer'], dur: 2, after: ['query'], line: 'Against the notes from the interviews.' },
      { id: 'places', name: 'Set the polling-place page', on: ['you'], dur: 1, uses: ['map'], line: 'The map, and each site\'s name and door.' },
      { id: 'sites', name: 'Call each polling site', on: ['checker'], dur: 3, after: ['places'], line: 'The fact-checker confirms every address and door on the page.' },
      { id: 'proof', name: 'Proof the whole guide', on: ['you'], dur: 1, after: ['revise', 'sites'], opt: true, line: 'One last read of every page, start to end.' },
      { id: 'print', name: 'Print run', on: ['press'], dur: 2, after: ['revise', 'sites'], line: 'The shop prints, folds and boxes the guides.' }
    ],
    rules: [
      { k: 'by', a: 'sites', t: 4, loss: 2, why: 'The polling sites are schools and halls; their offices answer the phone only until noon. A site not reached is printed unconfirmed.' },
      { k: 'first', a: 'proof', b: 'print', loss: 2, why: 'Changes made late in the day are where errors hide. Printed without a last read, a doubled word or a broken line goes to every voter.' },
      { k: 'by', a: 'print', t: 10, loss: 3, why: 'The mailing house collects at 6 pm. A guide that misses it reaches voters after many have voted early.' }
    ],
    faults: [
      { id: 'oldmap', name: 'The map had last year\'s lines', k: 'bad', stock: 'map', loss: 5, why: 'The district lines moved this year. Printed with the old map, part of one street was sent to the wrong polling place.' },
      { id: 'oldstyle', name: 'The style sheet was out of date', k: 'bad', stock: 'style', loss: 2, why: 'Two schools were renamed last year. The old sheet gave their old names, and the answers used them.' },
      { id: 'slowwr', name: 'The writer was tied up', k: 'slow', lane: 'writer', add: 1, why: 'The writer was covering a long meeting and could check the cuts only between items.' }
    ],
    cases: [[], ['oldmap'], ['oldstyle'], ['slowwr'], ['oldmap', 'slowwr'], ['oldstyle', 'slowwr']],
    checks: [
      { id: 'folder', name: 'Look at the file dates', dur: 0, cost: 0, line: 'The folder, sorted by date saved.', reads: { '': 'Every file was saved this month.', oldmap: 'One file was saved last year.', oldstyle: 'One file was saved last year.' } },
      { id: 'county', name: 'Lay the map over the county\'s', on: ['you'], dur: 1, cost: 0, line: 'The district lines, street by street.', reads: { '': 'The lines match.', oldmap: 'A line near Elm Street sits a block off.' } }
    ],
    how: ['Old files in a new guide', 'A guide built from last year\'s folder carries last year\'s facts: district lines, school names, sites. A file\'s date tells you something is old, not what is wrong in it; only a check against the source does. On a tight day, start whatever has a hard window first (calls that must be made by noon), and move the writer\'s work earlier if the writer is short of time.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
