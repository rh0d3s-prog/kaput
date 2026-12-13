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
      { id: 'fit', name: 'Place the lead story', on: ['you'], dur: 1, after: ['revise', 'layout'], line: 'Pour it into page one and fix the breaks.' },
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
    how: ['Why editors read aloud and check the ad against the order', 'Reading silently, the eye fills in what it expects: a missing "not", a name spelled the old way. Reading aloud against the copy forces every word through. A paid ad is checked against the signed order, not by eye: last month\'s ad looks just like this month\'s. On deadline day, ask the printer early: if the press is late, the steps you can drop are the ones that cost the least.']
  });
  // Real procedure: producing a printed voter guide. Edit the candidates' answers without changing their meaning, confirm
  // every polling site by phone during office hours, check maps and names against the source, then a final proof and print.
  R.add({
    id: 'fj-gr-ballot', shop: 'grammar', grade: 5,
    title: 'The school vote guide',
    story: 'A voter guide for a school board vote: each candidate\'s answers, edited, and a page of polling places on a district map. It goes to the mailing house at 6 pm.',
    scene: 'The district office\'s small press room. A part-time fact-checker calls each polling site; the sites answer the phone only in the morning. The writer who took down the answers is in the building, with a board meeting to cover at some point today. The folder of files was put together from last year\'s guide.',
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

  // Master class. Real cases (docs/research/master-class/precision.md): G1, Maine's overtime law, whose list
  // "packing for shipment or distribution of" read two ways for want of a serial comma, past its own drafting manual,
  // and cost a dairy $5 million; G3, an automatic replace rule that was right where its author looked and wrong
  // elsewhere (here a house-style macro that strips list commas, a twin of the drafter's own wording, split by the
  // drafter's file); and G2, a blurb that said the opposite of what was meant past six proofreaders. The condition
  // is the reader: an ambiguity shows only to someone reading for the other meaning, and not on every pass.
  R.add({
    id: 'fj-gr-twoways', shop: 'grammar', grade: 6,
    title: 'The overtime rule the clerk says is fine',
    story: 'Elmport\'s new overtime rule must be with the printer by 4 pm to be posted at 6. The clerk has read it ten times and says it reads fine. The drivers\' union has asked for a copy.',
    scene: 'The rule lists work that earns no overtime: "canning, processing, preserving, freezing, drying, marketing, storing, packing for shipment or distribution of" perishable food. Town style runs a macro over every page that trims commas the drafting manual dislikes. You have the drafter\'s own file, the clerk\'s copy and a day.',
    goal: { name: 'Clarity', max: 10 },
    time: { step: 1, unit: 'hour', start: 540 }, ticks: 9,
    words: { card: 'Production list', stock: 'Copy in', checks: 'Read and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }],
    conds: [{ id: 'other', name: 'Read as the other side' }],
    stock: [],
    steps: [
      { id: 'rewrite', name: 'Rewrite the list', on: ['you'], dur: 2, opt: true, cost: 150, line: 'Recast the last items so each reads one way only, and get the drafter and the town lawyer to sign off.' },
      { id: 'macro', name: 'Fix the macro and lists', on: ['you'], dur: 4, opt: true, cost: 250, line: 'Turn the comma rule off, restore every list from the drafter\'s file, and proof each one again.' },
      { id: 'neg', name: 'Fix the summary line', on: ['you'], dur: 1, opt: true, cost: 40, line: 'Say it plainly, with no stacked negatives, and read it back to the clerk.' },
      { id: 'print', name: 'Send it to the printer', on: ['you'], dur: 1, line: 'The final file to the print shop. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'print', t: 7, loss: 2, why: 'The printer needs the file by 4 pm to have the rule printed and posted by 6. Later, it goes out unchecked by the printer\'s proofer.' }
    ],
    faults: [
      { id: 'list', name: 'The drafter\'s list reads two ways', k: 'cause', when: ['other'], tries: 2, fix: ['rewrite'], loss: 8,
        why: 'The drafter wrote the last item with no comma before "or", so "distribution" can stand on its own. Until the list is rewritten, the drivers\' lawyer reads it their way, and the town pays.' },
      { id: 'mac', name: 'The style macro took the commas out', k: 'cause', fix: ['macro'], loss: 8,
        why: 'The drafter\'s file had the comma; the town\'s style macro took it out, here and in every list in the rule. Fix one sentence and the other lists still read two ways.' },
      { id: 'sum', name: 'A summary line says the opposite', k: 'cause', tries: 2, fix: ['neg'], loss: 5,
        why: 'The summary says "no driver shall fail to be denied overtime". It sounds like a stock phrase, so every reader fills in the meaning. Printed, it says the opposite of the rule.' }
    ],
    cases: [['list'], ['mac'], ['sum']],
    checks: [
      { id: 'spell', name: 'Spelling and grammar check', dur: 0, cost: 0, line: 'The word processor\'s own check, over the whole rule.',
        reads: { '': 'No errors found.', list: 'No errors found.', mac: 'No errors found.', sum: 'No errors found.' } },
      { id: 'aloud', name: 'Read it aloud, slowly', on: ['you'], dur: 1, cost: 20, again: 3, line: 'Every word out loud, a ruler under the line.',
        reads: { '': 'It reads smoothly, start to end.', sum: 'Out loud, the summary says no driver gets overtime at all: "shall fail to be denied".' } },
      { id: 'other', name: 'Read it as the drivers\' lawyer', on: ['you'], dur: 1, cost: 10, again: 3, adds: ['other'], line: 'Every list, item by item, asking what a driver who delivers but never packs would want it to mean.',
        reads: { '': 'Every item in every list covers one kind of work.', list: 'Section 3 can mean "packing, for shipment or distribution", or "distribution" on its own.', mac: 'Section 3 can mean "packing, for shipment or distribution", or "distribution" on its own.', sum: 'The summary line, read as written, denies drivers overtime outright.' } },
      { id: 'orig', name: 'Compare with the drafter\'s file', on: ['you'], dur: 1, cost: 10, line: 'The clerk\'s copy beside the drafter\'s file, line by line.',
        reads: { '': 'Word for word the same as the clerk\'s copy.', mac: 'The drafter\'s file has a comma before "or distribution", and in four other lists. The copy has none.' } },
      { id: 'panel', name: 'Send it to two outside readers', on: ['you'], dur: 4, cost: 60, watch: true, adds: ['other'], line: 'Two readers who never see each other\'s marks, each told to look for a second meaning. Back in four hours.',
        reads: { '': 'Neither reader marks anything.', list: 'Both readers mark section 3: is "distribution" on its own exempt?', mac: 'Both readers mark section 3: is "distribution" on its own exempt?', sum: 'One reader marks the summary: it seems to deny overtime to everyone.' } }
    ],
    how: ['Why a sentence that reads fine can still read two ways', 'Its writer, and everyone who knows what it should say, reads the meaning they expect. An ambiguity shows only to a reader who wants the other meaning, and not on every pass. A spell check cannot see it: every word is right. Read it as the other side would, read it aloud, ask fresh readers, and check whether the words on the page are the words that were written.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
