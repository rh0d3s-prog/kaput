/* Signal set: Final proof (the Grammar and editing shop's hard set; docs/shops/grammar.md, real cases in
   docs/research/master-class/precision.md). Six sentences at grades 3 and 4 on the text skin, checked by
   test/test-hard-sets.js with its pars in test/fixtures/hard/grammar.json. Laid out as in b-grammar.js: the part names
   are the sentence, in reading order by column. Each is copy that has passed two readers: a verb after "or", a word
   that could belong to either side, commas that let everyone in, a list that loses its step, a praise line that says
   the opposite, and a sentence that looks wrong and is right. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'hgr-either': 'A notice for the lobby of a small apartment house in Elmport. The laundry room is locked now, and three neighbors look after it. The manager wrote one sentence to say who to ask. Two tenants read it before it went to the copy shop, and both told her it sounded a little off without being able to say where.',
    'hgr-often': 'A price sign for the town harbor, painted on a board by the ramp. Last season two boat owners argued with the harbor office about who gets the lower price. The office reworded the price and had the board painted again. This season a third owner is at the window with the same argument, and he is reading the sign out loud.',
    'hgr-tenants': 'One line from the house rules of a rooming house with nine tenants. The owner wants a charge for people who miss the first of the month, and nobody else. Two friends read the page and passed it. Then a tenant who has never missed a day asked him, quite politely, why he owed the house money.',
    'hgr-blurb': 'The back cover of a cookbook, due at the printer tonight. A radio host sent in a line of praise over the phone, and an assistant typed it up. Six people at the publisher have read the cover, and every one of them smiled at the line. The last proof is on your desk because the author has a funny feeling and cannot say why.',
    'hgr-number': 'The opening lines of a transit report that goes to the Elmport town council in the morning. It is a template: one phrase about the season and one closing line are switched off until they are needed. A council member who likes rules has already penciled two question marks in the margin. The writer has read it so many times that nothing looks right to her now.',
    'hgr-list': 'A help wanted card for the front desk of a dentist in Elmport. It went up on the notice board at the college, and a writing teacher walked past it twice a day. She sent the office a kind note saying that the card trips her every time. The office manager read it again and can find nothing misspelled.'
  };
  var MOVES = { 'hgr-either': 'hidden', 'hgr-often': 'neighbor', 'hgr-tenants': 'shape', 'hgr-blurb': 'flip', 'hgr-number': 'every', 'hgr-list': 'compare' };
  var GRADES = { 'hgr-either': 3, 'hgr-often': 3, 'hgr-tenants': 3, 'hgr-blurb': 4, 'hgr-number': 4, 'hgr-list': 4 };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'hgr-either': ['With or, the verb follows the nearer name',
      'Join two subjects with "and" and the verb is plural: the twins and Dana carry the key. Join them with "or" and the verb follows whichever one stands nearer to it. Here that is Dana, so it is "carries", even though the twins are two people.\n\n' +
      'The manager checked the verb against the first name she had written, and it agreed with that one. The phrase after the names reads right with either of them, so it hid which one the verb was answering to.\n\n' +
      'If the right form sounds odd, turn the names around: Dana or the twins next door carry the key. The plural now stands beside the verb, and nobody trips. Editors read the last name before the verb, and then the verb.'],
    'hgr-often': ['The word that looks both ways',
      'A describing word set between two things can belong to either of them. Boats docked here often: is that a boat that comes often? Often pay half: or is it a price that applies most of the time? Editors call it a squinting modifier, since it looks both ways at once.\n\n' +
      'The office rewrote the price, because that was what people argued about. The price was never the trouble. The word before it gave two rules at the same time, so the new sign started the same argument.\n\n' +
      'The repair is to move the word until it can touch only one thing: boats that often dock here pay half the rate. Then read the sentence as the person who wants the lower price.'],
    'hgr-tenants': ['Two commas that let everyone in',
      'A phrase between a pair of commas is an aside. Lift it out and the sentence still says the same thing about the same people. So "Tenants, paying late, owe ten dollars a day" says that tenants owe ten dollars a day, and by the way, that they all pay late.\n\n' +
      'Without the commas the phrase picks people out: tenants paying late owe ten dollars a day. Only those tenants owe it. Every word is the same, the spelling is perfect, and the two versions charge different people.\n\n' +
      'The editor\'s test is to take the phrase out and read what is left. If that is not what the writer means, the commas have to go.'],
    'hgr-blurb': ['The praise that says the opposite',
      'If a book is impossible to overrate, no praise is too high for it. If it is impossible to underrate, no rating is too low. The host meant the first and said the second, and on paper it looks like a compliment.\n\n' +
      'It happens to careful people. A real book went on sale with a line of praise saying that it never fails to disappoint, after six proofreaders had passed it. The words come in a familiar shape, so the mind fills in the meaning it expects and stops reading.\n\n' +
      'Take away what comes before a stock phrase and it still seems to make sense, which is the warning. When a sentence holds two negatives, like impossible and under, say it again with none: you cannot praise this book too much.'],
    'hgr-number': ['The number is, a number are',
      'Two phrases that look like twins follow different rules. "The number of riders" is about one thing, a number, so it takes "is". "A number of routes" means several routes, so it takes "are". This report used both, one after the other, and both were right.\n\n' +
      'The question marks in the margin came from a reader who had learned one half of the rule. Changing either verb to match the other would have put a mistake into clean copy. The writer had stared at it so long that right looked wrong.\n\n' +
      'A proofreader has two jobs: to find what is wrong, and to leave alone what is not. Every phrase that can be switched on has to be read, because an unread line is not a clean one.'],
    'hgr-list': ['A list has to keep its step',
      'The things in a list share one opening, and each must fit it the same way. "You need to type, to file, and greet the guests" starts two of them with "to" and drops it from the third, so the reader misses a step.\n\n' +
      'Either version of the pattern works. Say it every time: to type, to file, and to greet. Or say it once for all three: to type, file, and greet. What trips people is starting one way and finishing the other. The two good ones showed what the third was missing.\n\n' +
      'Editors stack a list in a column and read only the first words. The odd one out shows at once.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'text'; rig.modules = [];
    var j = { id: id, skin: 'text', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
    if (more) for (var k in more) j[k] = more[k];
    if (j.questions) { j.questions = j.questions.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    rig.manual.modules = {};
    return j;
  }
  SC.addSet({ id: 'hard-grammar', shop: 'grammar', area: 'Office and money', title: 'Final proof', blurb: 'Copy that has passed two readers. Something in it still says the wrong thing.', jobs: [

    // 1. The phrase after the names reads right with either of them, so nothing free says which name the verb answers to.
    job('hgr-either', [['End reader', 'dim']], { title: 'The laundry room notice',
      story: 'The End reader finds my lobby notice off. I checked the verb against the names when I wrote it. One tenant wants "The twins" changed to their real names.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 0, 'The twins', [0]), p('wire', 1, 2, 'or Dana', [0]), p('or', 2, 1, 'next door', [1, 2]), p('wire', 3, 1, 'carry', [3]), p('wire', 4, 1, 'the key', [4]),
        p('wire', 5, 1, 'every day', [5]), p('wire', 6, 1, 'until June.', [6]), p('load', 7, 1, 'End reader', [7])],
      fault: [4, 'weak'],
      manual: {
        system: 'The sentence names two possible subjects and joins them with or. The phrase after them says where to find them, and it reads right as long as one of the two names does. Then comes the verb, and after it what the neighbor has and when. A reader at the end notices whether the whole notice reads right.',
        parts: { 0: 'Meaning: what the manager means to tell the tenants.', 1: 'The twins: the first possible subject.', 2: 'or Dana: the second possible subject, and the word that joins them.', 3: 'next door: says where they live, and fits either name.',
          4: 'carry: the verb.', 5: 'the key: what they have.', 6: 'every day: says when.', 7: 'until June.: says for how long.', 8: 'End reader: a reader at the end of the notice.' },
        notes: ['Tip: a phrase that fits either of two words can hide which one the sentence is following. Read each side on its own.',
          'Symptom: the notice reads wrong at the end. Read each name, then each word group after them.'] } },
      { herring: 'The twins' }),

    // 2. The price reads wrong as a victim, and rewording it has been tried: the word before it drags what they share.
    job('hgr-often', [['End reader', 'dim']], { title: 'The sign by the boat ramp',
      story: 'The End reader at the harbor window finds our price sign off again. Last year we reworded the price, "pay half", and painted a new board. I think it needs to say "half price".',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Boats', [0]), p('wire', 2, 1, 'docked here', [1]), p('wire', 3, 0, 'often', [2]), p('switch', 4, 0, 'in summer', [3], { on: 0 }), p('load', 5, 0, 'Boat owner', [4]),
        p('wire', 5, 1, 'pay half', [2]), p('wire', 6, 1, 'the rate.', [6]), p('load', 7, 1, 'End reader', [7])],
      fault: [3, 'short'], kills: [{ p: 6 }],
      manual: {
        system: 'The sign says which boats it is about, then what they pay. Two things hang on the opening: a side phrase that says when, and the price. A summer line can be hung on the side phrase, and it is off for now. A reader at the end notices whether the price reads right, and a boat owner reads the side phrase when the summer line is on.',
        parts: { 0: 'Meaning: what the harbor office means to charge.', 1: 'Boats: what the sign is about.', 2: 'docked here: picks out which boats.', 3: 'often: says how much of the time.',
          4: 'in summer: an extra line for the season, off for now.', 5: 'Boat owner: reads the side phrase once the summer line is on.', 6: 'pay half: what those boats are charged.', 7: 'the rate.: what it is half of.',
          8: 'End reader: a reader at the end of the sign.' },
        notes: ['Tip: two phrases that hang on the same words share trouble. The one that reads badly may be fine, and the other one to blame.',
          'Symptom: the price reads wrong, and rewording it did not help. Read what stands before it, and what else hangs there.'] } },
      { herring: 'pay half' }),

    // 3. The sense is at the right level all along; only a close reading finds where the flow breaks, at the comma pair.
    job('hgr-tenants', [['First reader', 'flickering'], ['End reader', 'flickering']], { title: 'The charge in the house rules',
      story: 'The First reader and the End reader both stumble over one line in my house rules. Spell check says it is perfect. It is one sentence about a ten dollar charge.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Tenants,', [0]), p('filter', 2, 1, 'paying late,', [1]), p('wire', 3, 1, 'owe ten', [2]), p('wire', 4, 1, 'dollars', [3]), p('load', 5, 0, 'First reader', [4]),
        p('wire', 5, 1, 'a day.', [4]), p('load', 6, 1, 'End reader', [6])],
      fault: [2, 'noisy'],
      manual: {
        system: 'The line opens with the people it is about, says something more about them, and then says what they owe. The second word group is set off by a pair of commas. A pair like that normally smooths out an uneven opening, so what follows it reads plain. One reader stops after the amount and one at the end.',
        parts: { 0: 'Meaning: what the owner means to charge, and whom.', 1: 'Tenants,: the subject.', 2: 'paying late,: says more about the tenants, between a pair of commas.', 3: 'owe ten: the verb and the figure.',
          4: 'dollars: the rest of the amount.', 5: 'First reader: a reader who stops after the amount.', 6: 'a day.: says how the charge adds up.', 7: 'End reader: a reader at the end of the line.' },
        notes: ['Tip: when every word is right and readers still stumble, a quick reading says nothing. Read closely for the flow.',
          'Symptom: the sense arrives and both readers stumble. Look before the place where the first one stops.'] } },
      { questions: [['Who do you mean to charge?', 'Just the ones who miss the first of the month. Most of them never do.'], ['Is the amount right?', 'Yes. Ten dollars for each day.']] }),

    // 4. A last proof with a fault: the stock phrase reads right whatever stands before it. Take the words away and see.
    job('hgr-blurb', [['Cover reader', 'steady']], { title: 'The line on the back cover',
      story: 'The Cover reader loves the radio host\'s line. Six of us have passed it. Read it once more before it goes to the printer tonight, please.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'Rosa\'s', [0]), p('switch', 2, 1, 'new cookbook', [1], { on: 1 }), p('wire', 3, 1, 'is impossible', [2]), p('buffer', 4, 1, 'to underrate', [3]), p('load', 5, 0, 'Cover reader', [4]),
        p('switch', 5, 1, 'for cooks', [4], { on: 0 }), p('wire', 6, 1, 'on weeknights.', [6]), p('load', 7, 1, 'End reader', [7])],
      fault: [4, 'stuck'], inspect: 1, limit: { min: 32 },
      manual: {
        system: 'The line names the book, then says what the host thinks of it. Every word group leans on the ones before it, so with the book taken out nothing after it has anything to say. One reader stops where the line on this cover stops. The longer version adds who the book is for; it is off on this cover, and the paperback will use it.',
        parts: { 0: 'Meaning: what the radio host means to say.', 1: 'Rosa\'s: says whose book it is.', 2: 'new cookbook: the book itself. You can take it out to test the line.', 3: 'is impossible: the verb of the line.',
          4: 'to underrate: what the host says about rating the book.', 5: 'Cover reader: a reader at the end of the line on the cover.', 6: 'for cooks: opens the longer version, off on this cover.', 7: 'on weeknights.: the end of the longer version.',
          8: 'End reader: a reader at the end of the longer version.' },
        notes: ['Tip: take away the words a phrase leans on. If it still seems to read right, it never depended on them.',
          'Approve the text only when nothing is left in it that could still be wrong, in the long version too.'] } }),

    // 5. A last proof of clean copy that looks wrong: every line that can be switched on has to be read.
    job('hgr-number', [['First reader', 'steady']], { title: 'Two question marks in the margin',
      story: 'My First reader is fine with the opening. A council member has marked both verbs. Please tell me whether this can go out in the morning, with either of the extra lines switched on.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'The number', [0]), p('wire', 2, 1, 'of riders', [1]), p('switch', 3, 0, 'this spring', [2], { on: 0 }), p('load', 4, 0, 'Board reader', [3]),
        p('wire', 3, 1, 'is up;', [2]), p('load', 4, 2, 'First reader', [5]), p('switch', 4, 1, 'a number', [5], { on: 0 }), p('wire', 5, 1, 'of routes', [7]), p('wire', 6, 1, 'are late.', [8]), p('load', 7, 1, 'End reader', [9])],
      fault: null, inspect: 1, limit: { min: 32 },
      manual: {
        system: 'The opening tells the council how ridership is doing. A phrase about the season can be switched on, and it hangs on the subject. A second clause can be switched on after the first, and it tells them about the routes. Each verb follows its own subject. With a line switched off, its reader sees nothing, whether the line is right or wrong.',
        parts: { 0: 'Meaning: what the writer means to tell the council.', 1: 'The number: the subject of the first clause.', 2: 'of riders: says what is being counted.', 3: 'this spring: the season, off until it is needed.', 4: 'Board reader: reads the phrase about the season.',
          5: 'is up;: the verb of the first clause, and the mark that ends it.', 6: 'First reader: a reader at the end of the first clause.', 7: 'a number: opens the second clause, off until it is needed.', 8: 'of routes: says which things the second clause is about.',
          9: 'are late.: the verb of the second clause.', 10: 'End reader: a reader at the end of the second clause.' },
        notes: ['Tip: a reader who reads right clears only the words that reached them. Switch each line on and see it read.',
          'Approve the text only when nothing is left in it that could still be wrong. A mark in the margin is a question, not a finding.'] } }),

    // 6. Three things in one list: two of them keep step, and they show what the third is doing.
    job('hgr-list', [['End reader', 'flickering']], { title: 'The help wanted card',
      story: 'The End reader, a writing teacher, stumbles over our card every time. Every word is spelled right. My guess is that the last part, about the doors, makes it too long.',
      parts: [p('supply', 0, 1, 'Meaning'), p('wire', 1, 1, 'You need', [0]), p('wire', 2, 0, 'to type,', [1]), p('wire', 2, 1, 'to file,', [1]), p('wire', 2, 2, 'and greet', [1]), p('wire', 3, 2, 'the guests,', [4]),
        p('and', 4, 0, 'all before', [2, 3]), p('and', 5, 1, 'the doors', [6, 5]), p('wire', 6, 1, 'open.', [7]), p('load', 7, 1, 'End reader', [8])],
      fault: [4, 'gappy'],
      manual: {
        system: 'The card opens with a few words that three duties share. Each duty hangs on that opening on its own, side by side with the other two. The closing words say when all of them have to be done, so they need every duty to read right. A reader at the end notices whether the card reads smooth or stumbling.',
        parts: { 0: 'Meaning: what the office wants done.', 1: 'You need: the opening all three duties share.', 2: 'to type,: the first duty.', 3: 'to file,: the second duty.', 4: 'and greet: the third duty.', 5: 'the guests,: who the third duty is for.',
          6: 'all before: opens the closing words, and needs the first two duties.', 7: 'the doors: what will open. It needs the third duty too.', 8: 'open.: the end of the sentence.', 9: 'End reader: a reader at the end of the card.' },
        notes: ['Tip: things in a list are built alike, so each one is a test of the others. Read them against one another.',
          'Symptom: the sense arrives and the reader stumbles. One of several matching word groups may be out of step.'] } })
  ] });
})(typeof self !== 'undefined' ? self : this);
