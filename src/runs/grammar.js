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

  // Real procedure: a restaurant menu reprint. Edit the dish lines, read them through with the chef before service, set the
  // allergy marks from the kitchen's key, leave the market price of the fish until just before printing, then print.
  R.add({
    id: 'fj-gr-menu', shop: 'grammar', grade: 4,
    title: 'New menu by dinner',
    story: 'A fish restaurant changes its menu today: twelve dishes, the prices and a small mark beside each dish for nuts, milk, egg and shellfish. The dining room opens at 5.',
    scene: 'A corner table in an empty dining room in Elmport, with a laptop and cold coffee. The chef is free in the morning and at the stove from noon. The key that says which dish gets which mark is taped inside a cupboard door. Two sauces are new this month. The fish is priced by the boat, and the price on the dock moves all day.',
    goal: { name: 'Clarity', max: 10 },
    time: { step: 1, unit: 'hour', start: 480 }, ticks: 11,
    words: { card: 'Production list', stock: 'Copy in', checks: 'Read and ask' },
    lanes: [{ id: 'you', name: 'Your table' }, { id: 'chef', name: 'The chef' }, { id: 'copy', name: 'Copy shop' }],
    stock: [
      { id: 'key', name: 'Allergy key', cost: 0, fresh: 40, line: 'New: the sous chef comes in early and writes the key again from the recipe cards.' }
    ],
    steps: [
      { id: 'fish', name: 'Get the fish price', on: ['you'], dur: 1, line: 'Call the dock and set today\'s figure in the fish line.' },
      { id: 'edit', name: 'Edit the dish lines', on: ['you'], dur: 2, line: 'Twelve dishes, two lines each, in plain words.' },
      { id: 'read', name: 'Read it with the chef', on: ['you', 'chef'], dur: 1, after: ['edit'], line: 'Aloud, dish by dish: is that what is on the plate?' },
      { id: 'marks', name: 'Set the allergy marks', on: ['you'], dur: 1, after: ['edit'], uses: ['key'], line: 'Every dish against the key on the cupboard door.' },
      { id: 'print', name: 'Print and trim', on: ['copy'], dur: 2, after: ['read', 'marks', 'fish'], line: 'Sixty menus on heavy paper, cut to size.' }
    ],
    rules: [
      { k: 'by', a: 'read', t: 4, loss: 2, why: 'The chef is at the stove from noon. If nobody in the kitchen has heard the lines, a dish goes out described the way it was made last year.' },
      { k: 'gap', a: 'fish', b: 'print', max: 1, loss: 2, why: 'The dock price moves all day. Set early, it is wrong by dinner, and every table hears the server explain it.' },
      { k: 'by', a: 'print', t: 8, loss: 3, why: 'The staff meets at 4 to learn the new menu. Without the printed copies they describe dishes they have never seen.' }
    ],
    faults: [
      { id: 'oldkey', name: 'The key was from before the new sauces', k: 'bad', stock: 'key', loss: 5, why: 'The green sauce is made with almonds now, and nobody had told the cupboard door. It went out with no nut mark, and a server caught it at the first table.' },
      { id: 'onepress', name: 'The copy shop was down to one machine', k: 'slow', lane: 'copy', add: 1, why: 'One of its two machines was out for repair, so every job took an hour longer.' }
    ],
    checks: [
      { id: 'door', name: 'Look at the key', dur: 0, cost: 0, line: 'Read it where it hangs.', reads: { '': 'Neat, typed, one line for each dish on the menu.', oldkey: 'Neat, typed, one line for each dish on the menu.' } },
      { id: 'cards', name: 'Read it against the recipes', on: ['you'], dur: 1, cost: 0, line: 'Each line of the key beside the card the cooks work from.', reads: { '': 'Every line has the same things on it as its card.', oldkey: 'The green sauce card lists almonds. Its line on the door does not.' } },
      { id: 'call', name: 'Call the copy shop', dur: 0, cost: 0, line: 'Ask how long sixty menus will take today.', reads: { '': '"Two hours from when we get the file."', onepress: '"Three hours from when we get the file."' } }
    ],
    how: ['Check the mark against the recipe, not the list', 'A menu is a small page where words matter a great deal. The marks for nuts, milk, egg and shellfish come from a key, and a key can look perfect and still be older than the recipe. Nothing on the page shows it. Only the card the cooks work from can. The order counts too: read with the chef before service starts, and leave the figure that keeps moving until the last hour before the file goes out.']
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
    how: ['Old files in a new guide', 'A guide built from last year\'s folder carries last year\'s facts: district lines, school names, sites. A file\'s date tells you something is old, not what is wrong in it; only a check against the source does. On a tight day, start whatever has a fixed deadline first (calls that must be made by noon), and move the writer\'s work earlier if the writer is short of time.']
  });

  // Real procedure: a museum audio guide. Cut the script to time, mark up the names for saying aloud, read through with the
  // narrator, record in a booked studio, then listen back against the script before it goes on the players. Two files
  // that disagree on the number of stops say that one is out of date, not which.
  R.add({
    id: 'fj-gr-audio', shop: 'grammar', grade: 5,
    title: 'The voice in the museum',
    story: 'Elmport\'s museum opens its harbor rooms tonight with a recorded guide, one short talk for each stop. You have the script, a list of how to say the names, and a narrator.',
    scene: 'A borrowed office behind the museum gift shop. The rooms were still being hung last week, and the script went through four people. The names are Norwegian, Portuguese and Basque, and some families will be in the audience. The narrator is an actor with a performance tonight and a cup of honey tea in her hand.',
    goal: { name: 'Clarity', max: 10 },
    time: { step: 1, unit: 'hour', start: 480 }, ticks: 11,
    words: { card: 'Production list', stock: 'Files', checks: 'Read and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }, { id: 'voice', name: 'The narrator' }, { id: 'booth', name: 'Recording booth' }],
    stock: [
      { id: 'script', name: 'Script file', cost: 0, fresh: 45, line: 'New: the curator comes in and exports the script she signed off.' },
      { id: 'names', name: 'List of names', cost: 0, fresh: 30, line: 'New: the families\' group sends a list with each name spelled the way it sounds.' }
    ],
    steps: [
      { id: 'mark', name: 'Mark how names are said', on: ['you'], dur: 1, uses: ['names'], line: 'Above each name in the script, the way it sounds.' },
      { id: 'cut', name: 'Cut the script to time', on: ['you'], dur: 2, uses: ['script'], line: 'Ninety seconds a stop, and no sentence too long for one breath.' },
      { id: 'walk', name: 'Read through together', on: ['you', 'voice'], dur: 1, after: ['cut', 'mark'], line: 'Once, out loud, stopping wherever her tongue does.' },
      { id: 'rec', name: 'Record every stop', on: ['voice', 'booth'], dur: 2, after: ['walk'], line: 'Two takes of each.' },
      { id: 'back', name: 'Listen back', on: ['you'], dur: 1, after: ['rec'], opt: true, line: 'The recording in your ears, the script under your finger.' },
      { id: 'load', name: 'Load the players', on: [], dur: 1, after: ['rec'], line: 'The museum\'s helper copies the files onto sixty players.' }
    ],
    rules: [
      { k: 'gap', a: 'walk', b: 'rec', max: 1, loss: 1, why: 'The notes from the read-through are fresh for an hour. After that she is sight-reading again.' },
      { k: 'by', a: 'rec', t: 8, loss: 3, why: 'She leaves for the theater at 4. Whatever is not recorded by then is read by whoever is left in the office.' },
      { k: 'first', a: 'back', b: 'load', loss: 2, why: 'In a script you can skip a line and never know. Listened to against the page, a missing sentence is a hole. Loaded unheard, it is found by the first visitor.' },
      { k: 'by', a: 'load', t: 9, loss: 2, why: 'The doors open at 5 and the players are handed out at the door.' }
    ],
    faults: [
      { id: 'draft', name: 'The script was an earlier draft', k: 'bad', stock: 'script', loss: 5, why: 'Two rooms had traded places since that draft was saved. Visitors stood in front of a whale oil lamp and heard about an anchor.' },
      { id: 'oldnames', name: 'The names were from another show', k: 'bad', stock: 'names', loss: 3, why: 'The list was made for last year\'s show. Three names were missing, the narrator guessed, and a family heard its own name said wrong.' },
      { id: 'voice', name: 'The narrator was losing her voice', k: 'slow', lane: 'voice', add: 1, why: 'She had a cold. She needed more takes and more tea, and everything with her in it took an hour longer.' }
    ],
    cases: [[], ['draft'], ['oldnames'], ['voice'], ['draft', 'voice'], ['oldnames', 'voice']],
    checks: [
      { id: 'count', name: 'Count the stops in both', dur: 0, cost: 0, line: 'The last stop number in each of the two files.', reads: { '': 'Both files end at stop 14.', draft: 'One file ends at stop 14 and the other at stop 13.', oldnames: 'One file ends at stop 14 and the other at stop 13.' } },
      { id: 'rooms', name: 'Walk the rooms with it', on: ['you'], dur: 1, cost: 0, line: 'Script in hand, from stop to stop, reading the first line at each.', reads: { '': 'At every stop the first line fits what is in front of you.', draft: 'At stop 9 the first line is about an anchor. You are looking at a lamp.' } },
      { id: 'hello', name: 'Talk to the narrator', dur: 0, cost: 0, line: 'Five minutes on the phone while she is on her way.', reads: { '': 'She chats the whole five minutes.', voice: 'She answers in a whisper and asks whether there is honey.' } }
    ],
    how: ['Two files that disagree', 'When two files that belong together do not match, one of them is out of date, and the mismatch does not say which. Take the one you can hold against the real thing, here the script against the rooms, and the answer tells you about the other. A script meant for the ear has its own rules: short sentences, names marked the way they sound, a read-through just before the recording, and somebody listening back with the page in hand.']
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
      { k: 'by', a: 'print', t: 7, loss: 2, why: 'The printer needs the file by 4 pm to have the rule printed and posted by 6. Any later, and nobody at the print shop has time to check it.' }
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

  // Master class. Real case (docs/research/master-class/precision.md, G3): a news site ran every story through an
  // automatic replace rule that was right for a word used as an adjective and wrong when the word was an athlete's
  // surname, so a sprinter was renamed in print, and an older story with another athlete's name was found only when
  // somebody searched the archive. Here the word is "rich", changed to "wealthy". Twin: a results file pulled in from the
  // league with the same change already in it; both read the same on a test page. A third cause sits before the site: the
  // reporter's own keyboard. The condition is the site itself: the page is right until it has been through it.
  R.add({
    id: 'fj-gr-rename', shop: 'grammar', grade: 6,
    title: 'A name that will not stay fixed',
    story: 'A high school sprinter named Dana Rich won twice on Saturday. Elmport\'s news site keeps calling her Dana Wealthy. The editor has fixed it three times, and it keeps coming back.',
    scene: 'The newsroom is two desks and a radiator. The reporter types his stories on his phone at the track. The site has a list of style changes it makes by itself, and it pulls in the county league\'s results through the day. Her mother has called twice, and a bigger paper wants to pick the story up at 3. The page is right at the moment. It was right at this time yesterday too.',
    goal: { name: 'Clarity', max: 10 },
    time: { step: 1, unit: 'hour', start: 480 }, ticks: 11,
    words: { card: 'The job', stock: 'Copy in', checks: 'Read and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }],
    conds: [{ id: 'site', name: 'Through the site' }],
    stock: [],
    steps: [
      { id: 'list', name: 'Take the word off the list', on: ['you'], dur: 3, opt: true, cost: 160, line: 'Strike it from the site\'s style changes, then search the old stories and put back every name it touched.' },
      { id: 'league', name: 'Have the league file redone', on: ['you'], dur: 3, opt: true, cost: 90, line: 'The league corrects its own results and sends them again, and you pull them in by hand.' },
      { id: 'phone', name: 'Clear the reporter\'s phone', on: ['you'], dur: 1, opt: true, cost: 40, line: 'Delete the word pair his keyboard has learned, and have him send the story again.' },
      { id: 'post', name: 'Post it and tell the family', on: ['you'], dur: 1, line: 'The corrected story goes up, and you call her mother. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'post', t: 7, loss: 2, why: 'The bigger paper copies the story at 3. Whatever her name is then is her name in forty towns.' }
    ],
    faults: [
      { id: 'swap', name: 'The site\'s own style rule changed it', k: 'cause', when: ['site'], tries: 2, fix: ['list'], loss: 8,
        why: 'Someone had told the site to print "wealthy" for "rich". That is fine for a rich man and wrong for a family called Rich. It works through the pages in batches, so a fix holds until the next one.' },
      { id: 'feed', name: 'The league\'s results brought it back', k: 'cause', when: ['site'], fix: ['league'], loss: 7,
        why: 'The league runs its own tidy-up on its results, and the name was already wrong when they arrived. Every time the site pulled them in, they were laid over the corrected page.' },
      { id: 'thumb', name: 'The reporter\'s phone typed it', k: 'cause', tries: 2, fix: ['phone'], loss: 6,
        why: 'His keyboard had learned the swap from an older story. It did not do it every time, but sooner or later an update from the track carried the wrong name in with it.' }
    ],
    cases: [['swap'], ['feed'], ['thumb']],
    checks: [
      { id: 'now', name: 'Look at the page now', dur: 0, cost: 0, line: 'The live story, on your own screen.',
        reads: { '': 'Dana Rich, four times out of four.', swap: 'Dana Rich, four times out of four.' } },
      { id: 'sent', name: 'Have him type it again', on: ['you'], dur: 1, cost: 10, again: 3, line: 'The reporter types a fresh update on the same phone and sends it straight to you. A phone keyboard does not guess the same way every time.',
        reads: { '': 'Dana Rich in every line.', thumb: 'Dana Rich in the first line. Dana Wealthy in the third.' } },
      { id: 'test', name: 'Post a test page', on: ['you'], dur: 1, cost: 15, again: 3, adds: ['site'], line: 'A hidden page with her name and her race results on it. Give it an hour on the site, then look.',
        reads: { '': 'Her name is still right after an hour.', swap: 'After an hour the page says Dana Wealthy.', feed: 'After an hour the page says Dana Wealthy.' } },
      { id: 'file', name: 'Read the league\'s results', on: ['you'], dur: 1, cost: 10, adds: ['site'], line: 'The results as the site received them, before they are laid out.',
        reads: { '': 'Lane 4: Rich, Dana.', feed: 'Lane 4: Wealthy, Dana.' } },
      { id: 'watch', name: 'Leave a page up and watch it', on: ['you'], dur: 5, cost: 30, watch: true, adds: ['site'], line: 'Check the hidden page every few minutes until the middle of the afternoon.',
        reads: { '': 'Her name is right the whole time.', swap: 'Right until early afternoon, then Dana Wealthy.', feed: 'Right until early afternoon, then Dana Wealthy.' } }
    ],
    how: ['When a correction will not hold', 'Fixing the page treats the place where a mistake shows, not the place it is made. If it comes back, something is making it again: a rule in the publishing tool, a file pulled in from outside, or the writer\'s own keyboard. A page that looks right now proves only that nothing has touched it yet. Send the name through each route on purpose and watch where it changes. And when a replace rule is to blame, search the archive, because it never changed only one page.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
