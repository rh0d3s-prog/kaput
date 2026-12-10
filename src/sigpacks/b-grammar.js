/* Signal set: Grammar and editing (docs/plan-shops.md rank 11, Wave A; design sheet docs/shops/grammar.md), on the
   text skin. The text bench (sigTextBoard in src/ext/signal-board.js) draws each rig as its sentence: every part but
   the supply and the readers is a word group, laid out in reading order by column; readers (loads) sit where a reader
   would notice something, usually at the end of a clause. A word group passes the sense on to the next; agreement
   parts need both their inputs. Faults use the text skin's modes (Wrong form, Dangling, Dropped word, Choppy...).
   Each job is { id, skin, says, rig, herring?, scene, move, grade, questions?, how }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'gr-their': 'A quick email from the office manager of a small dental practice, sent to the whole staff just before lunch. The office is moving across town this week, and everyone is waiting to hear when the truck will arrive. The manager typed the email on a phone between calls. A hygienist read it twice and replied with a single question mark.',
    'gr-whom': 'A history essay for a high school English class, due on Friday. The student wrote about a poet the critics ignored for most of her life, and one long sentence sums up the whole essay. The teacher marked that sentence with a small check and a question mark in the margin. The student wants it right before the final copy is printed.',
    'gr-tense': 'The night shift log at a small warehouse, written by the shift lead at the end of a twelve hour shift. The day manager reads it every morning before the first trucks arrive. Most entries are a line or two, and nobody worries much about style. This one made the day manager read it twice.',
    'gr-box': 'A note taped to the door of a shared workshop, written by the shop manager at the end of a long day. The members read it on their way in each morning. One of them, a retired teacher, says the sentence makes her wince, but she will not say why. The manager wants it fixed before the new members start on Monday.',
    'gr-its': 'A one-year lease for a ground floor apartment with a small fenced yard. The landlord typed up a list of repairs the tenant can count on, and one clause covers the yard gate. The tenant is reading the lease at the kitchen table before signing it. A friend in law school offered to look it over, but the tenant wants to find the trouble first.',
    'gr-pronoun': 'A kitchen newsletter for a busy downtown restaurant, pinned by the back door every Monday. This week it welcomes a new baker to the pastry station, and one sentence tells how the first day began. The owner wrote it late at night after closing. Two cooks read it over coffee and came away with different pictures of the morning.',
    'gr-dropped': 'A form letter that an online tea shop prints and tucks into every box it ships. The letter is a template: one optional line about a gift card is switched on only for holiday orders, and this month it is switched off. The owner trimmed the letter last week to save space on the page. A regular customer wrote back to say the letter reads as if a machine wrote it.',
    'gr-dangle': 'Minutes from the monthly meeting of a neighborhood housing board, typed up by the volunteer secretary. The minutes go out by email to every member and get read aloud at the next meeting. One sentence explains how the board settled a long dispute over a parking space. A member asked at the door whether anyone had proofread it.',
    'gr-splice': 'A printed sign taped inside the glass door of a small town library. The new branch manager made it on the office computer and put it up on Saturday. A retired English teacher reads it every morning while waiting for the doors to open. She has not said what bothers her, only that it makes her pause every time.',
    'gr-redund': 'A memo from the human resources office of a mid-sized insurance company, sent to every department head. The office changed its benefits forms this year and wants every old one turned in. The memo went out on Monday, and two department heads have already replied with a joke about the wording. The director wants a clean copy sent before the end of the week.',
    'gr-runon': 'A recipe card for a family pound cake, written out by a grandmother decades ago and typed up by her grandson for a family cookbook. The card is a single paragraph with almost no punctuation. The grandson wants to keep her voice but make the steps easy to follow. His cousin tried the recipe last week and lost her place halfway through.',
    'gr-only': 'A sign by the gate of a neighborhood swimming pool, printed by the pool committee over the winter. The pool opens for the season next week, and the sign will hang there all summer. The committee spent a whole meeting on the rules for guests. A lifeguard read the sign and asked the committee chair what it actually allows.'
  };
  var MOVES = { 'gr-their': 'free', 'gr-whom': 'guess', 'gr-tense': 'compare', 'gr-box': 'walk', 'gr-its': 'split', 'gr-pronoun': 'twoneeds',
    'gr-dropped': 'flip', 'gr-dangle': 'neighbor', 'gr-splice': 'shape', 'gr-redund': 'hidden', 'gr-runon': 'split', 'gr-only': 'guess' };
  var GRADES = { 'gr-their': 1, 'gr-whom': 2, 'gr-tense': 2, 'gr-box': 2, 'gr-its': 2, 'gr-pronoun': 3, 'gr-redund': 3, 'gr-only': 3,
    'gr-dangle': 3, 'gr-dropped': 4, 'gr-splice': 4, 'gr-runon': 4 };
  // What the writer can be asked, and what they answer.
  var QUESTIONS = {
    'gr-their': [['When will the movers get here?', 'Later than we planned. They called from the road.'], ['Is the email for everyone?', 'Yes. The whole staff needs to plan the afternoon.']],
    'gr-whom': [['Did the critics ignore the poet, or the other way around?', 'The critics ignored her, for years.'], ['What is the main point of the sentence?', 'That she won the prize in the end.']],
    'gr-tense': [['When did all this happen?', 'Last night, during my shift.'], ['Did the crew do anything else?', 'No. Just the truck, and the cleanup after it, done before the sun came up.']],
    'gr-box': [['What did you mean to say?', 'That the box is on the bench. The box with the spare parts in it.'], ['Is it one box or several?', 'Just the one box.']],
    'gr-its': [['What does the landlord mean to promise?', 'To fix the gate when the latch on it breaks.'], ['Has the gate been fixed before?', 'Not that I know of.']],
    'gr-pronoun': [['Who handed over the apron?', 'The chef did. It was the first thing on the first day.'], ['Who got the apron?', 'The new baker.']],
    'gr-dropped': [['Has anyone else said anything?', 'One customer said it reads like a machine wrote it.'], ['Does the gift line ever go out?', 'Only on holiday orders. It is off right now.']],
    'gr-dangle': [['Is the date right?', 'Yes. The vote was last week.'], ['What did the board look at?', 'The file on the parking space, before the vote.']],
    'gr-splice': [['Are the hours right?', 'Yes. Those are our weekday hours.'], ['Is this the whole sign?', 'That one line, in big letters.']],
    'gr-redund': [['What do you want people to do?', 'Turn in the old forms to our office by Friday.'], ['Is this the usual deadline?', 'Yes. It is the same every year.']],
    'gr-runon': [['How many steps are there?', 'Three, I think, from the mixing bowl to the oven.'], ['Do you want to keep it as one paragraph?', 'Yes, but people need to follow it.']],
    'gr-only': [['What is the rule meant to be?', 'Members can bring guests, but just on weekends.'], ['Can members swim on weekdays?', 'Of course. Every day the pool is open.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'gr-their': ['Their, there and they\'re',
      'Three words sound the same and do three jobs. "Their" shows belonging: their truck. "There" points to a place or opens a sentence: over there, there is a truck. "They\'re" is a contraction of "they are".\n\n' +
      'Here the movers are the ones running late, so the clause needs "they are": they\'re running late. The first clause read right, so the trouble had to be after the comma, and a reading at each word group found where it went off.\n\n' +
      'The editor\'s test is to say "they are" out loud in place of the word. If the sentence still makes sense, write "they\'re".'],
    'gr-whom': ['Who and whom: answer with he or him',
      'Who is a subject, like he or she. Whom is an object, like him or her. In a clause that describes someone, the case depends on the job the word does inside that clause, not in the main sentence.\n\n' +
      'Inside "who critics ignored", the critics do the ignoring, and the poet is the one ignored. Turn it into a plain sentence: critics ignored her. Her is an object, so the word is whom. The main clause read right, so the trouble was between the commas, and the friend\'s guess about "critics" had to be tested like any other idea.\n\n' +
      'The editor\'s test: answer the clause with he or him. If him fits, write whom.'],
    'gr-tense': ['Keep the tense steady',
      'A tense tells when something happens. Within one sentence, or one account of events, the verbs keep the same tense unless the time really changes.\n\n' +
      'The log is about last night, and "unloaded" is in the past. Then "sweeps" jumps to the present, so the reader feels the time slip. The first action read right, which cleared the subject the two actions share and showed how a verb in this log reads. Only the second action was left, and a reading near its middle halved it. The fix is the past tense: swept.\n\n' +
      'Editors read only the verbs of a passage, in order, to hear a tense shift.'],
    'gr-box': ['Subjects and verbs agree, whatever stands between them',
      'A verb takes its number from its subject, the word the sentence is about. A phrase that sits between them, like "of parts", describes the subject; it is never the subject itself.\n\n' +
      'Here the ear hears "parts are" and is happy, because "parts" is the nearest noun. Strip the phrase out and read the core: "The box are on the bench." Now the mismatch is plain. The box is one thing, so the verb is "is".\n\n' +
      'Editors call this a proximity error. The fix is to find the true subject first, then read the subject and the verb side by side.'],
    'gr-its': ['Its and it\'s',
      'Its, with no apostrophe, shows belonging, like his or her: the gate and its latch. It\'s, with an apostrophe, is a contraction of it is or it has: it\'s raining.\n\n' +
      'Here the latch belongs to the gate, so the word is its. With one reader at the very end, nothing free narrowed it down, so the fastest way was to read up to the middle of the sentence and halve what was left each time.\n\n' +
      'The editor\'s test: read it\'s as it is. "If it is latch breaks" makes no sense, so write its.'],
    'gr-pronoun': ['A pronoun needs one clear referent',
      'A pronoun stands in for a noun said earlier, its referent. When two nouns before it could both fit, the reader cannot tell which one is meant, and the sense of the whole clause is lost.\n\n' +
      'Here the chef and the baker could each be "she". The first reader had the chef clear, and a reading on the baker came through right, so both people were named well. The pronoun needs both of them and a clear choice between them, so with its feeds good and nothing coming out, the pronoun was the word to rewrite: the chef handed the new baker an apron.\n\n' +
      'Editors circle every pronoun and draw a line to its referent. A pronoun with two lines is the one to fix.'],
    'gr-dropped': ['Small words that go missing',
      'Little words like the, a, your and of carry little meaning alone, so the eye skips them, and so does a writer cutting a line to fit. When one goes missing, the sense still arrives, but in jumps, and readers feel the text stumble.\n\n' +
      'The opening had lost its "your": thank you for order. Turning on the gift line, which reads on from the opening, was the cheap test. It stumbled too, so the trouble was in the shared opening, not in the shipping line.\n\n' +
      'Editors read a brief text backward, word by word, to catch a missing or doubled small word.'],
    'gr-dangle': ['A modifier needs someone to hang on',
      'A phrase like "after reviewing the file" describes someone doing something, and the reader looks for that someone in the clause. In a passive clause like "the decision was made", nobody is named, so the phrase hangs on nothing, and it drags down the verb it is attached to.\n\n' +
      'A reading on "last week" came out low, and the secretary blamed it, but that phrase was a victim: everything fed from the verb read one step worse. The verb read low too, and the phrase after it gave nothing at all. The fix names who did it: the board made the decision after reviewing the file and the bids.\n\n' +
      'Editors ask of every -ing phrase: who is doing this?'],
    'gr-splice': ['Two sentences joined by a comma',
      'A comma splice joins two complete sentences with only a comma: the library opens at nine, it closes at six. Each half could stand alone, and a comma is not enough to hold them together, so the reader stumbles at the seam.\n\n' +
      'The sense arrived at the right level everywhere, so a quick reading said nothing. Only a close reading showed where the rhythm broke: smooth up to "opens", stumbling from "at nine," on. The fix is a period, a semicolon, or a joining word: the library opens at nine and closes at six.\n\n' +
      'Editors stop at every comma that has a full sentence on each side.'],
    'gr-redund': ['Saying it twice',
      'Redundancy says the same thing twice: return back, past history, free gift. Each word is correct and the sentence still works, but the reader feels it is padded.\n\n' +
      'Return already means go back, so "will return back" says too much, and every word group after it carried the excess. The reader after "as usual," looked fine because a set phrase like that reads right whatever comes before it, so it cleared nothing. Readings before the set phrase found the extra sense and where it started.\n\n' +
      'Editors cut any word that repeats what another word already says.'],
    'gr-runon': ['When a sentence runs on',
      'Strictly, a run-on is two sentences fused with nothing between them. Editors also use the word for a sentence like this one, which strings clause after clause together with and or then. Each clause is fine, but the reader has no place to rest, and somewhere past the second or third clause loses the thread.\n\n' +
      'The card broke at "and then bake": that is where the sentence passed its limit, and from there on the reader kept stopping and starting. The level of sense was right all the way, so the readings that mattered were close readings on each side of the limit. The fix ends the sentence before it: stir in the milk. Then bake for an hour.\n\n' +
      'Editors read a long sentence aloud. Where they run out of breath, a period belongs.'],
    'gr-only': ['Put only next to what it limits',
      'Only limits the word or phrase right after it. Moved one place, it limits something else: only members bring guests, members only bring guests, members bring guests only on weekends. All three are grammatical, and they make three different rules.\n\n' +
      'The committee meant to limit the days. Placed before "bring", only limits the bringing, as if members could do nothing else with guests. The reading went off at the word itself, so the committee\'s guess about the members had to be tested before anyone rewrote the start.\n\n' +
      'Editors move only through the sentence one place at a time and ask what each version allows.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'text'; var j = { id: id, skin: 'text', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  SC.addSet({ id: 'grammar', shop: 'grammar', area: 'Office and money', title: 'Grammar and editing', blurb: 'Sentences that read wrong. Find the word group that breaks it before you rewrite the whole sentence.', jobs: [

    // 1. Free first: the first reader clears everything before the comma.
    job('gr-their', [['First reader', 'steady'], ['End reader', 'dim']], { title: 'The email about the movers',
      story: 'My first reader got through the start of my email fine. The end reader, our hygienist, found the end off. I typed it on my phone in a rush.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The movers', [0]), p('wire', 2, 1, 'called,', [1]), p('load', 3, 0, 'First reader', [2]),
        p('wire', 3, 1, 'and', [2]), p('wire', 4, 1, 'their', [4]), p('wire', 5, 1, 'running late.', [5]), p('load', 6, 1, 'End reader', [6])],
      fault: [5, 'weak'],
      manual: {
        system: 'The writer means one thing, and the sentence carries that meaning from word group to word group, left to right. The first clause tells who called. After the comma, the second clause says what the movers told the office. A reader sits at the end of each clause and notices whether it reads right.',
        parts: { 0: 'Meaning: what the office manager means to tell the staff.', 1: 'The movers: the subject of the first clause.', 2: 'called,: the verb of the first clause, and its comma.',
          3: 'First reader: a reader at the end of the first clause.', 4: 'and: joins the second clause to the first.', 5: 'their: stands for the movers and opens the second clause.',
          6: 'running late.: the rest of the second clause.', 7: 'End reader: a reader at the end of the sentence.' },
        notes: ['Tip: read what is free first. A reader that reads right clears everything before it.',
          'Symptom: the first clause reads right, the second does not. Check the word groups after the comma.'] } }),

    // 2. The friend blames a word inside the clause between the commas; the main clause clears the subject.
    job('gr-whom', [['Reader', 'dim'], ['End reader', 'steady']], { title: 'The poet in the essay',
      story: 'A reader finds my essay sentence off in the middle, between the commas. The end reader is fine. My friend thinks "critics" needs a "the" in front of it.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The poet,', [0]), p('wire', 2, 0, 'who', [1]), p('wire', 3, 0, 'critics', [2]),
        p('wire', 4, 0, 'ignored,', [3]), p('load', 5, 0, 'Reader', [4]), p('wire', 5, 1, 'won the prize.', [1]), p('load', 6, 1, 'End reader', [6])],
      fault: [2, 'weak'],
      manual: {
        system: 'The main clause is the core of the sentence: the poet won the prize. Between the commas sits a clause that describes the poet, on its own branch, so it never feeds the verb. A reader at the end of that clause notices whether it reads right. The end reader reads the main clause.',
        parts: { 0: 'Meaning: what the student means to say about the poet.', 1: 'The poet,: the subject of the main clause, and the opening comma.',
          2: 'who: the word that opens the describing clause and stands for the poet.', 3: 'critics: a noun in the describing clause.',
          4: 'ignored,: the verb of the describing clause, and the closing comma.', 5: 'Reader: a reader at the end of the describing clause.',
          6: 'won the prize.: the verb and the rest of the main clause.', 7: 'End reader: a reader at the end of the sentence.' },
        notes: ['Tip: the writer\'s guess is a lead, not a fact. Read up to it before you change it.',
          'Symptom: the clause between the commas reads off, the main clause reads right.'] } },
      { herring: 'critics' }),

    // 3. Two actions share one subject: the first reads right, so look only at the second, and halve it.
    job('gr-tense', [['First reader', 'steady'], ['End reader', 'dim']], { title: 'The night shift log',
      story: 'The day manager, my end reader, says the second half of my log entry is off. A first reader had no trouble with the start. I wrote it at the end of a long night.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The crew', [0]), p('wire', 2, 0, 'unloaded a truck', [1]),
        p('load', 3, 0, 'First reader', [2]), p('wire', 3, 1, 'and then', [1]), p('wire', 4, 1, 'sweeps', [4]), p('wire', 5, 1, 'the dock', [5]),
        p('wire', 6, 1, 'before sunrise.', [6]), p('load', 7, 1, 'End reader', [7])],
      fault: [5, 'weak'],
      manual: {
        system: 'The subject comes first, and the sentence splits into two actions that share it. The first action ends at a reader of its own. The second action runs after the first and goes on to say when it was done, up to the end reader. Both actions tell what the crew did on the same night.',
        parts: { 0: 'Meaning: what the shift lead means to report.', 1: 'The crew: the subject both actions share.', 2: 'unloaded a truck: the first action, verb and all.',
          3: 'First reader: a reader at the end of the first action.', 4: 'and then: joins the second action to the first.',
          5: 'sweeps: the verb of the second action.', 6: 'the dock: what the crew cleaned.', 7: 'before sunrise.: says when the second action was done.',
          8: 'End reader: a reader at the end of the sentence.' },
        notes: ['Tip: when one of two matching parts reads right, everything they share is cleared, and it gives a good reading to set the other one against.',
          'Symptom: the first action reads right, the second reads off. Check what the second has to itself.'] } }),
    // 4. The nearest noun is the herring: read up to the phrase (fine), then up to the verb (off).
    job('gr-box', [['Reader', 'dim']], { title: 'The note on the workshop door',
      story: 'A reader finds the note on our workshop door off, and nobody can say why. One member blames "of parts" and wants it cut.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The box', [0]), p('wire', 2, 1, 'of parts', [1]), p('wire', 3, 1, 'are', [2]),
        p('wire', 4, 1, 'on the bench.', [3]), p('load', 5, 1, 'Reader', [4])],
      fault: [3, 'weak'],
      manual: {
        system: 'A sentence passes its sense from word group to word group, left to right. The subject comes first, then a phrase that describes it, then the verb and the rest. The phrase describes the subject; it is never the subject itself. A reader at the end of the sentence notices whether it reads right.',
        parts: { 0: 'Meaning: what the manager means to say about the box.', 1: 'The box: the subject, what the sentence is about.',
          2: 'of parts: a phrase that describes the box.', 3: 'are: the verb.', 4: 'on the bench.: where the box is.', 5: 'Reader: a reader at the end of the sentence.' },
        notes: ['Tip: walk the sentence in reading order. The trouble sits between the last word group that reads right and the first that does not.',
          'Symptom: the whole sentence reads off at the end. Any word group can be the cause.'] } },
      { herring: 'of parts' }),

    // 5. One long line and one reader at the end: read the middle and halve it.
    job('gr-its', [['Reader', 'dim']], { title: 'The gate clause in the lease',
      story: 'A reader finds the gate clause in my lease off at the end. The clause is one sentence and spell check finds nothing, so I cannot see the problem.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The landlord', [0]), p('wire', 2, 1, 'will repair', [1]), p('wire', 3, 1, 'the gate', [2]),
        p('wire', 4, 1, 'if', [3]), p('wire', 5, 1, 'it\'s', [4]), p('wire', 6, 1, 'latch breaks.', [5]), p('load', 7, 1, 'Reader', [6])],
      fault: [5, 'weak'],
      manual: {
        system: 'The clause is one sentence that runs in a single line from the landlord to the latch. Each word group passes the sense on to the next. The second half says when the repair happens. A reader at the end of the sentence notices whether it reads right.',
        parts: { 0: 'Meaning: what the landlord means to promise.', 1: 'The landlord: the subject.', 2: 'will repair: the verb.', 3: 'the gate: what gets repaired.',
          4: 'if: opens the second half, the condition.', 5: 'it\'s: stands for the gate.', 6: 'latch breaks.: the end of the condition.',
          7: 'Reader: a reader at the end of the clause.' },
        notes: ['Tip: on a long line with one reader at the end, read up to the middle. Each reading clears half of what is left.',
          'Symptom: the clause reads off at the end. Any word group in it can be the cause.'] } }),

    // 6. The pronoun needs both people; the first reader clears only the chef, so the other feed has to be read.
    job('gr-pronoun', [['First reader', 'steady'], ['End reader', 'dark']], { title: 'The new baker',
      story: 'The first reader follows the opening of my newsletter sentence. The end reader is lost by the end. I think "an apron" needs to be "her apron".',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'When the chef', [0]), p('load', 2, 0, 'First reader', [1]), p('wire', 2, 1, 'met the baker,', [1]),
        p('and', 3, 1, 'she', [1, 3]), p('wire', 4, 1, 'handed over', [4]), p('wire', 5, 1, 'an apron', [5]), p('wire', 6, 1, 'and a tour.', [6]),
        p('load', 7, 1, 'End reader', [7])],
      fault: [4, 'dead'],
      manual: {
        system: 'The opening clause names two people: the chef and the baker. The main clause starts with a pronoun that needs both of them, and a clear choice between them, before it can pass the sense on. Then comes what was handed over. One reader stops as soon as the chef is named, and one reads to the end of the sentence.',
        parts: { 0: 'Meaning: what the owner means to say about the first day.', 1: 'When the chef: opens the sentence and names the chef.',
          2: 'First reader: a reader who stops once the chef is named.', 3: 'met the baker,: names the baker and ends the opening clause.',
          4: 'she: the pronoun that opens the main clause.', 5: 'handed over: the verb.', 6: 'an apron: the first thing given.',
          7: 'and a tour.: the second thing given.', 8: 'End reader: a reader at the end of the sentence.' },
        notes: ['Tip: a word that needs two things passes nothing on when either feed brings nothing. Check both of its feeds.',
          'Symptom: the opening reads right, nothing gets through to the end.'] } },
      { herring: 'an apron' }),
    // 7. The set phrase reads right whatever comes in, so the reader after it clears nothing before it.
    job('gr-redund', [['Reader', 'steady']], { title: 'The memo about the forms',
      story: 'A reader gets through my memo fine up to "as usual,". The end reader says the memo goes on too long. My boss wants "by Friday." cut.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Starting today,', [0]), p('wire', 2, 1, 'staff', [1]), p('wire', 3, 1, 'will return back', [2]),
        p('wire', 4, 1, 'the old forms', [3]), p('regulator', 5, 0, 'as usual,', [4]), p('load', 6, 0, 'Reader', [5]), p('wire', 5, 1, 'by Friday.', [4]),
        p('load', 6, 1, 'End reader', [7])],
      fault: [3, 'high'], modes2: 1,
      manual: {
        system: 'The memo is one sentence that says who does what, and when. After the forms, a set phrase hangs on its own branch and reads right whatever comes before it. The deadline runs on to the end. A reader sits after the set phrase and at the end.',
        parts: { 0: 'Meaning: what the office means to ask for.', 1: 'Starting today,: says from when.', 2: 'staff: the subject.', 3: 'will return back: the verb.',
          4: 'the old forms: what goes back.', 5: 'as usual,: a set phrase.', 6: 'Reader: a reader after the set phrase.', 7: 'by Friday.: the deadline.',
          8: 'End reader: a reader at the end of the memo.' },
        notes: ['Tip: a set phrase reads right whatever comes before it. A good reading after it says nothing about what feeds it.',
          'Symptom: the memo says too much at the end, and reads right after the set phrase.'] } },
      { herring: 'by Friday.' }),

    // 8. The committee blames the start; read up to it, then halve the rest of the line.
    job('gr-only', [['Reader', 'dim']], { title: 'The pool sign',
      story: 'A reader finds the pool sign off. The chair thinks "Members" is wrong and the sign needs to say "Pool members".',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Members', [0]), p('wire', 2, 1, 'only', [1]), p('wire', 3, 1, 'bring', [2]),
        p('wire', 4, 1, 'guests', [3]), p('wire', 5, 1, 'to the pool', [4]), p('wire', 6, 1, 'on weekends.', [5]), p('load', 7, 1, 'Reader', [6])],
      fault: [2, 'weak'],
      manual: {
        system: 'The sign is one sentence, a rule about guests. Each word group passes the sense on to the next. One word limits whatever comes right after it. A reader at the end notices whether it reads right.',
        parts: { 0: 'Meaning: what the committee means the rule to be.', 1: 'Members: the subject.', 2: 'only: a limiting word.', 3: 'bring: the verb.',
          4: 'guests: who is brought.', 5: 'to the pool: where.', 6: 'on weekends.: when.', 7: 'Reader: a reader at the end of the sign.' },
        notes: ['Tip: the writer\'s guess is a lead, not a fact. Read the words it names before you change them.',
          'Symptom: the sign reads off at the end. Any word group can be the cause.'] } },
      { herring: 'Members' }),

    // 9. The phrase that says when reads low as a victim; the closing phrase drags the verb they share.
    job('gr-dangle', [['End reader', 'dark']], { title: 'The board minutes',
      story: 'The end reader is lost by the end of the parking sentence in our minutes. I think "last week" is in the wrong place.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The decision', [0]), p('wire', 2, 1, 'was made', [1]), p('wire', 3, 0, 'last week', [2]),
        p('wire', 3, 1, 'after reviewing', [2]), p('wire', 4, 1, 'the file', [4]), p('wire', 5, 1, 'and the bids,', [5]), p('and', 6, 1, 'and it stands.', [3, 6]),
        p('load', 7, 1, 'End reader', [7])],
      fault: [4, 'short'],
      manual: {
        system: 'The sentence says what happened and when, then that it holds. The subject and the verb come first. Two phrases hang on the verb: one says when, the other says what came before. The closing clause agrees with both, so it needs both to pass the sense on.',
        parts: { 0: 'Meaning: what the secretary means to record.', 1: 'The decision: the subject.', 2: 'was made: the verb.', 3: 'last week: says when.',
          4: 'after reviewing: opens the phrase that says what came before.', 5: 'the file: the first thing looked at.', 6: 'and the bids,: the second thing looked at.',
          7: 'and it stands.: the closing clause, which needs both phrases.', 8: 'End reader: a reader at the end of the sentence.' },
        notes: ['Tip: on a shared word, the phrase that reads low may be the victim. Read the word they hang on, then each phrase.',
          'Symptom: nothing reaches the end. Any word group can be the cause, or something dragging a word others hang on.'] } },
      { herring: 'last week' }),

    // 10. The gift line is off: turn it on, and it tells whether the shared opening is at fault.
    job('gr-dropped', [['End reader', 'flickering']], { title: 'The letter in every box',
      story: 'The end reader stumbles over the letter in every box. The gift line is off this month, so nobody has read it.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Thank you', [0]), p('wire', 2, 1, 'for order.', [1]), p('switch', 3, 0, 'A gift card', [2], { on: 0 }),
        p('wire', 4, 0, 'is enclosed.', [3]), p('load', 5, 0, 'Gift reader', [4]), p('wire', 5, 1, 'It ships', [2]), p('wire', 6, 1, 'by Monday.', [6]),
        p('load', 7, 1, 'End reader', [7])],
      fault: [2, 'gappy'],
      manual: {
        system: 'The letter opens with a thank you. After it, an optional line about a gift card can be switched on or off; it reads on from the opening and has a reader of its own. The main text then says when the box ships. A reader sits at the end of each line.',
        parts: { 0: 'Meaning: what the shop owner means to tell the customer.', 1: 'Thank you: opens the letter.', 2: 'for order.: ends the opening line.',
          3: 'A gift card: the optional gift line, off this month.', 4: 'is enclosed.: the rest of the gift line.', 5: 'Gift reader: a reader at the end of the gift line.',
          6: 'It ships: opens the shipping line.', 7: 'by Monday.: when the box ships.', 8: 'End reader: a reader at the end of the letter.' },
        notes: ['Tip: when two lines share an opening, switch the other one on. If it reads right, everything they share is cleared.',
          'Symptom: the letter stumbles at the end, the gift line untried. Any word group on the way can be the cause.'] } }),

    // 11. The level is right everywhere; only a close reading shows where the rhythm breaks.
    job('gr-splice', [['Reader', 'flickering']], { title: 'The sign on the library door',
      story: 'The reader stumbles every time on the sign by our door. The hours on it are correct, and spell check finds nothing.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The library', [0]), p('wire', 2, 1, 'opens', [1]), p('wire', 3, 1, 'at nine,', [2]),
        p('wire', 4, 1, 'it closes', [3]), p('wire', 5, 1, 'at six.', [4]), p('load', 6, 1, 'Reader', [5])],
      fault: [3, 'noisy'],
      manual: {
        system: 'The sign is one sentence with two clauses: when the library opens and when it closes. Each word group passes the sense on to the next. A reader at the end notices whether it reads right, and whether it reads smooth or stumbling.',
        parts: { 0: 'Meaning: what the branch manager means to tell visitors.', 1: 'The library: the subject of the first clause.', 2: 'opens: the verb of the first clause.',
          3: 'at nine,: the opening hour, and a comma.', 4: 'it closes: the subject and verb of the second clause.', 5: 'at six.: the closing hour.',
          6: 'Reader: a reader at the end of the sign.' },
        notes: ['Tip: when the sense arrives but the reading stumbles, a quick reading says nothing. Read closely for the rhythm.',
          'Symptom: the sign stumbles at the end. Any word group can be the cause.'] } }),

    // 12. A long line that breaks at its limit: close readings on each side of the limit.
    job('gr-runon', [['Reader', 'flickering']], { title: 'The pound cake card',
      story: 'The reader stumbles through the steps on the recipe card. My cousin thinks "and the eggs" is where it goes wrong.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Mix the flour', [0]), p('wire', 2, 1, 'and the eggs', [1]), p('wire', 3, 1, 'and then stir', [2]),
        p('wire', 4, 1, 'in the milk', [3]), p('limit', 5, 1, 'and then bake', [4]), p('wire', 6, 1, 'for an hour.', [5]), p('load', 7, 1, 'Reader', [6])],
      fault: [5, 'trips'],
      manual: {
        system: 'The card gives the steps in one long sentence, joined by and. Each word group passes the sense on to the next. One word group carries a length limit: past it, the sentence breaks there and keeps stopping and starting. A reader at the end notices whether it reads right, and smooth or stumbling.',
        parts: { 0: 'Meaning: what the grandmother means to teach.', 1: 'Mix the flour: the first step.', 2: 'and the eggs: the rest of the first step.',
          3: 'and then stir: opens the second step.', 4: 'in the milk: the rest of the second step.', 5: 'and then bake: opens the third step, with a length limit.',
          6: 'for an hour.: the rest of the third step.', 7: 'Reader: a reader at the end of the card.' },
        notes: ['Tip: when the sense arrives but the reading stumbles, read closely on each side of the parts that change the rhythm.',
          'Symptom: the card stumbles at the end. Any word group can be the cause.'] } },
      { herring: 'and the eggs' })
  ] });
})(typeof self !== 'undefined' ? self : this);
