/* Signal set: Before dawn (2026-12-13). Six hard boards for the Baking shop, grades 3 and 4, on the kitchen skin: a
   second batch on a hot sheet, dough with the salt left out, a sleepy starter that baker's yeast covers for, fresh
   pineapple that undoes every batch of gelatin, streaky molded chocolate, and a new oven that is in good order. None
   repeats a fault of a-baking.js or 8-kitchen.js. Checked by test/test-hard-sets.js. Job ids are stable: saved
   progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, scene, rig, how, questions, herring) {
    rig.skin = 'kitchen';
    var j = { id: id, skin: 'kitchen', says: says, rig: rig, scene: scene, move: move, grade: grade, how: { h: how[0], b: how[1] } };
    if (questions) { j.questions = questions.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = questions.length; }
    if (herring) j.herring = herring;
    return j;
  }

  SC.addSet({ id: 'hard-baking', shop: 'baking', area: 'Kitchen', title: 'Before dawn', blurb: 'Yesterday it worked. Same oven, same flour, and something has changed.', jobs: [

    // 1. One bowl of dough, two batches. The second goes onto a pan straight from the oven.
    job('hbk-tray', 3, 'compare', [['First batch', 'steady'], ['Second batch', 'steady']],
      'A home baker selling cookies at a Saturday market. Yesterday she baked one batch and it was perfect. Today she doubled the dough, so she bakes two batches one after the other on her only good pan. While the first bakes, the rest of the dough sits in the bowl at the far end of the counter. The first batch is thick and chewy, and the second is thin as lace.',
      { title: 'Second batch spreads flat',
        story: 'One bowl of dough. The first batch comes out thick and chewy. The second batch spreads into thin, dark lace. The same oven, the same minutes. I think the dough gets too soft while it waits.',
        modes2: 1,
        parts: [p('supply', 0, 2, 'Dough bowl'), p('wire', 1, 1, 'First scoop', [0]), p('wire', 2, 1, 'First bake', [1]), p('load', 3, 1, 'First batch', [2]),
          p('wire', 1, 3, 'Bowl wait', [0]), p('wire', 2, 3, 'Second scoop', [4]), p('wire', 3, 3, 'Baking sheet', [5]), p('wire', 4, 3, 'Second bake', [6]), p('wire', 5, 3, 'Cooling rack', [7]), p('load', 6, 3, 'Second batch', [8])],
        modules: [], fault: [6, 'high'],
        manual: {
          system: 'One bowl of dough makes two batches. The first is scooped and baked at once. The rest waits in the bowl for twelve minutes, then it is scooped onto the same pan and baked for the same time. Each batch cools on a rack, and whatever warms the dough early shows in every step after it.',
          modules: {},
          parts: { 0: 'Dough bowl: one double batch of chocolate chip dough.', 1: 'First scoop: the first dozen, onto the pan.', 2: 'First bake: eleven minutes.', 3: 'First batch: as they cool.',
            4: 'Bowl wait: twelve minutes on the counter.', 5: 'Second scoop: the second dozen, portioned with the same scoop.', 6: 'Baking sheet: the good heavy pan, used for both batches.', 7: 'Second bake: eleven minutes.', 8: 'Cooling rack: where the cookies cool.', 9: 'Second batch: as they cool.' },
          notes: ['Tip: compare two batches from one bowl. The good one rules out whatever they share, so look at what only the other one went through.',
            'Symptom: the second batch spreads. Causes: anything that came between the first batch and the second.'] } },
      ['Why cookies spread on a hot pan',
        'A cookie keeps its shape if the outside sets before the butter inside melts. On a cool pan the dough warms slowly and has time to set. On a pan straight from the oven the butter starts to melt at once, before the oven has done anything, and the cookie runs.\n\n' +
        'The first batch came from the same bowl and the same oven and was right, so both were ruled out. The dough was still right after its wait, and right on the scoop. It went too far the moment it touched the pan. Waiting in the bowl was not the trouble.\n\n' +
        'Use two pans and let one cool while the other bakes. With one pan, leave it until you can lay your palm on it, or chill it in the cooler for a few minutes first.'],
      [['How many pans do you have?', 'One good one. The others are thin and burn things.'], ['Is the dough softer after the wait?', 'I did not check. I was in a hurry to get them in.']], 'Bowl wait'),

    // 2. Nothing holds the yeast back. The rolls come from another bowl and clear the flour.
    job('hbk-salt', 3, 'split', [['White loaves', 'steady'], ['Rolls', 'steady']],
      'A village bakery at five in the morning. The night baker left early, sick, and a student from the weekend shift finished weighing out the white dough from a list on the wall. By the time the owner came in, the dough was pushing the lid off its tub. The loaves went in tall and came out wrinkled and pale, with big holes under the crust. The rolls come from a separate bowl the night baker had already done.',
      { title: 'Dough raced and fell in',
        story: 'The white loaves rose like mad, then fell in the oven. They are pale, wrinkled and they taste of nothing. The rolls from the other bowl are right. It was a warm night, so I blame the bulk rise.',
        modes2: 1,
        parts: [p('supply', 0, 2, 'Flour'), p('wire', 1, 0, 'Roll dough', [0]), p('wire', 2, 0, 'Roll bake', [1]), p('load', 3, 0, 'Rolls', [2]),
          p('wire', 1, 3, 'Weighed yeast', [0]), p('wire', 2, 3, 'Weighed salt', [4]), p('wire', 3, 3, 'Knead', [5]), p('wire', 4, 3, 'Bulk rise', [6]), p('wire', 5, 3, 'Shape', [7]), p('wire', 6, 3, 'Pan proof', [8]), p('load', 7, 3, 'White loaves', [9])],
        modules: [], fault: [5, 'high'],
        manual: {
          system: 'Both doughs start from one bin of flour. For the white dough, the yeast and then the salt are scaled (weighed) and added, and the mixer kneads it smooth. It rises in a tub, then it is shaped, left to rise again in pans, and baked. Each step hands on a dough that is behind, on time or ahead, and the next step carries that along.',
          modules: {},
          parts: { 0: 'Flour: one bin of white flour for both doughs.', 1: 'Roll dough: mixed in its own bowl.', 2: 'Roll bake: fifteen minutes on the top deck.', 3: 'Rolls: as they are sold.', 4: 'Weighed yeast: weighed from the list on the wall.',
            5: 'Weighed salt: weighed from the same list, two percent of the flour.', 6: 'Knead: eight minutes in the mixer.', 7: 'Bulk rise: an hour in the tub.', 8: 'Shape: cut, rounded and set in pans.', 9: 'Pan proof: forty minutes in the pans.', 10: 'White loaves: as they come out.' },
          notes: ['Tip: the step where you first notice trouble is only where it got big enough to see. Check the middle of the line, then halve what is left.',
            'Symptom: dough that runs ahead of the timer and falls in. Causes: anything from the scale to the pans.'] } },
      ['What salt does besides taste',
        'Salt slows yeast down and tightens the gluten that holds the gas. Leave it out and the dough races, turns slack, and has no strength left when it meets the oven. The crust stays pale as well, because the yeast has eaten the sugar that would have browned.\n\n' +
        'A warm night speeds dough up too, so the bulk rise looked guilty. But the dough was already running ahead when it left the mixer, before it ever sat in the tub. It was right after the yeast and wrong after the next line on the list, the salt. The loaves that tasted of nothing were the other clue.\n\n' +
        'Taste a pinch of every dough as it leaves the mixer. If the salt is missing, you can still knead it in, up to the moment you shape.'],
      [['Who weighed out the dough?', 'The student, from the list. He was careful, he says.'], ['Was the room hot?', 'Warm. The rolls sat in the same room and they are fine.']], 'Bulk rise'),

    // 3. The rolls use the starter and packaged yeast, so the packaged yeast covers for a sleepy starter.
    job('hbk-levain', 4, 'hidden', [['Sourdough', 'dim'], ['Pan rolls', 'steady']],
      'A bakery that has kept one sourdough starter alive for nineteen years. The owner is away, and for ten days the starter has been looked after by a helper working from a note on the fridge. The pan rolls have a scoop of starter for flavor and a spoon of packaged yeast. The sourdough has only the starter. On Monday the rolls were as high as ever, and the sourdough came out like a paving stone.',
      { title: 'Sourdough like a stone',
        story: 'The sourdough is flat and dense, three days running. The pan rolls have the same starter in them and are as high as ever. I think it is the new stone floor in the oven.',
        parts: [p('supply', 0, 2, 'Starter jar'), p('wire', 1, 2, 'Feeding', [0]), p('wire', 2, 2, 'Levain', [1]), p('supply', 2, 0, 'Baker yeast'), p('or', 3, 1, 'Roll dough', [2, 3]), p('wire', 4, 1, 'Roll bake', [4]), p('load', 5, 1, 'Pan rolls', [5]),
          p('supply', 0, 4, 'Whole wheat'), p('wire', 1, 4, 'Flour soak', [7]), p('and', 3, 3, 'Dough mix', [2, 8]), p('wire', 4, 3, 'Stretch', [9]), p('wire', 5, 3, 'Overnight rise', [10]), p('wire', 6, 3, 'Stone bake', [11]), p('load', 7, 3, 'Sourdough', [12])],
        modules: [], fault: [1, 'weak'],
        manual: {
          system: 'The starter is fed with flour and water, and a part of it is grown overnight into a levain. The sourdough rises on the levain alone. The pan rolls get some levain and some packaged yeast, and they rise on whichever of the two is stronger. The sourdough also takes whole wheat flour that has soaked in water, and it needs both. It is stretched, held cool overnight and baked on stone.',
          modules: {},
          parts: { 0: 'Starter jar: nineteen years old, kept on the shelf by the door.', 1: 'Feeding: flour and water, by the note on the fridge.', 2: 'Levain: a big bowl grown from the jar overnight.', 3: 'Baker yeast: packaged yeast, for the rolls only.', 4: 'Roll dough: takes either the levain or the packaged yeast.',
            5: 'Roll bake: twenty minutes in pans.', 6: 'Pan rolls: as they are sold.', 7: 'Whole wheat: a fresh sack, for the sourdough only.', 8: 'Flour soak: an hour in water before mixing.', 9: 'Dough mix: needs both the levain and the soaked flour.', 10: 'Stretch: four rounds by hand.', 11: 'Overnight rise: in baskets in the cooler.', 12: 'Stone bake: on the new stone floor.', 13: 'Sourdough: as it is sold.' },
          notes: ['Tip: where two things can do the same job, a good result proves neither of them. Ask which one did the work.',
            'Symptom: one bread flat, another from the same kitchen fine. Check what the good one had to help it.'] } },
      ['When packaged yeast covers for a starter',
        'A starter is a living mix of wild yeast and bacteria. It needs fresh flour often enough to stay strong. Fed too little or too seldom, it turns sour and slow. It can still bubble and smell right while it has too little lift to raise a loaf alone.\n\n' +
        'The rolls were high, and that seemed to clear the starter. But the rolls had packaged yeast in them, and the yeast did all the work. The levain read low before any of it reached the sourdough, the jar itself was sound, and that left the feeding. The note said a scoop, and the helper had used the small one.\n\n' +
        'Mark the jar with a rubber band after each feeding. A strong starter about doubles within six hours or so. Give a tired one several days of regular feeding before you trust it.'],
      [['Who has been looking after the jar?', 'The helper, every day. He has a note.'], ['What is new in the oven?', 'A stone floor on the bottom deck, put in last week.']], 'Stone bake'),

    // 4. Every fresh batch of gelatin fails the same way. The strawberry mousse from the same box is fine.
    job('hbk-mousse', 4, 'upstream', [['Gold mousse', 'dim'], ['Berry mousse', 'steady']],
      'A hotel pastry kitchen with two mousse cakes on the weekend menu. One is strawberry and the other is a gold one, with tropical fruit. Both are held up by gelatin from one box. On Friday the fruit man had none of the usual cans and brought a crate of ripe fruit, and everyone was pleased. Since then the gold cakes slump when the ring comes off. The pastry cook has thrown out three batches.',
      { title: 'Mousse will not hold its shape',
        story: 'The gold mousse will not stand, however long it chills. The berry mousse next to it is fine. I have melted fresh gelatin for it three times now. Is the box too old?',
        parts: [p('supply', 0, 0, 'Strawberries'), p('wire', 1, 0, 'Berry puree', [0]), p('supply', 0, 2, 'Gelatin box'), p('wire', 1, 2, 'Gelatin melt', [2]), p('and', 2, 1, 'Berry mix', [1, 3]), p('wire', 3, 1, 'Berry chill', [4]), p('load', 4, 1, 'Berry mousse', [5]),
          p('supply', 0, 4, 'Pineapple'), p('wire', 1, 4, 'Peeling', [7]), p('wire', 2, 4, 'Gold puree', [8]), p('wire', 3, 4, 'Sugar syrup', [9]), p('and', 4, 3, 'Gelatin mix', [3, 10]), p('wire', 5, 3, 'Extra gelatin', [11]), p('wire', 6, 3, 'Ring chill', [12]), p('load', 7, 3, 'Gold mousse', [13])],
        modules: [{ id: 'prep', name: 'Fruit room', line: 'Downstairs, where the fruit comes in and is made into puree. Go down to check it there.', parts: [7, 8, 9] }], fault: [7, 'weak'], kills: [{ p: 12 }],
        manual: {
          system: 'One bowl of gelatin is soaked and melted for both cakes. Each fruit is blended to a puree, and the gold one is sweetened with a syrup. The melted gelatin goes into the fruit with whipped cream, and the mousse chills in a ring until it stands by itself. For the gold one, the cook now adds a further dose of gelatin. A mousse sets only as well as the weaker of its two parts, the gelatin and the fruit base.',
          modules: { prep: 'Fruit room: downstairs. What it sends up can be checked once the syrup is in.' },
          parts: { 0: 'Strawberries: frozen, thawed overnight.', 1: 'Berry puree: blended and strained.', 2: 'Gelatin box: sheets, from one box for both cakes.', 3: 'Gelatin melt: softened in cold water, then melted.', 4: 'Berry mix: needs both the puree and the gelatin.', 5: 'Berry chill: four hours in a ring.', 6: 'Berry mousse: as it is cut.',
            7: 'Pineapple: ripe, delivered on Friday.', 8: 'Peeling: by hand, downstairs.', 9: 'Gold puree: blended and strained.', 10: 'Sugar syrup: stirred in cold.', 11: 'Gelatin mix: needs both the gelatin and the fruit base.', 12: 'Extra gelatin: one more dose, melted and stirred in.', 13: 'Ring chill: four hours in a ring.', 14: 'Gold mousse: as it is cut.' },
          notes: ['Tip: when a fresh batch goes wrong the same way as the last one, look at what it is being put into.',
            'Symptom: one mousse stands and the other slumps. Check only what the two do not share.'] } },
      ['Why fresh pineapple will not set',
        'Gelatin is a protein. Fresh pineapple holds an enzyme, bromelain, that cuts protein into pieces too small to hold anything up. Canned pineapple has been heated, and heat destroys the enzyme. Kiwi, papaya and fresh figs play the same trick.\n\n' +
        'The strawberry mousse came from the same gelatin and stood up, so the box was good. Every new batch of gelatin for the gold mousse was ruined by the fruit it went into, and adding more only gave the enzyme more to cut. The trouble was already in the fruit, before the blender.\n\n' +
        'Simmer fresh pineapple for a few minutes and let it cool before the gelatin goes in. Canned pineapple works too. Agar, which is not a protein, sets even with raw pineapple.'],
      [['What changed on Friday?', 'Only the fruit man. He had to bring a different crate.'], ['Is there enough gelatin in it?', 'Double what the card says by now. It made no difference.']], 'Extra gelatin'),

    // 5. Every step tastes right. Only watching the chocolate set shows where the streaks begin.
    job('hbk-bloom', 4, 'shape', [['Chocolate shells', 'flickering'], ['Ganache', 'steady']],
      'A chocolate shop in the back of a bakery, three days before a holiday. Molded shells are filled with ganache, and both start from one melting tank of dark chocolate. Since yesterday the shells come out with gray streaks, shiny in one place and dull in the next. They taste as good as ever. The molds are new, and a cold snap has left the workroom chilly. The ganache is silky.',
      { title: 'Streaks on the chocolate shells',
        story: 'The chocolate shells come out streaked, part glossy and part dull. The ganache from the same tank is silky. They taste perfect. I think the new molds have a film on them.',
        parts: [p('supply', 0, 1, 'Dark chocolate'), p('wire', 1, 1, 'Melting tank', [0]), p('wire', 2, 0, 'Warm cream', [1]), p('wire', 3, 0, 'Blend', [2]), p('load', 4, 0, 'Ganache', [3]),
          p('wire', 2, 2, 'Solid chocolate', [1]), p('wire', 3, 2, 'Fill molds', [5]), p('wire', 4, 2, 'Tap out', [6]), p('wire', 5, 2, 'Cold room', [7]), p('wire', 6, 2, 'Unmold', [8]), p('load', 7, 2, 'Chocolate shells', [9])],
        modules: [], fault: [5, 'gappy'],
        manual: {
          system: 'One tank of dark chocolate feeds both products. For ganache, hot cream is blended in until smooth. For shells, more chocolate in hard pieces is stirred into the melted chocolate as it cools, until it is ready to mold. It is poured into molds, tapped out to leave a thin wall, set in a cold room and turned out. A taste tells you about flavor, and only a close look over time shows how evenly it sets.',
          modules: {},
          parts: { 0: 'Dark chocolate: blocks, one lot for everything.', 1: 'Melting tank: holds it melted and clean.', 2: 'Warm cream: for the ganache.', 3: 'Blend: the ganache worked smooth.', 4: 'Ganache: as it goes into the shells.', 5: 'Solid chocolate: hard pieces stirred in while the melted chocolate cools.',
            6: 'Fill molds: poured to the top, in the new molds.', 7: 'Tap out: turned over and tapped, so a thin wall stays.', 8: 'Cold room: twenty minutes to set.', 9: 'Unmold: turned out onto a tray.', 10: 'Chocolate shells: as they are sold.' },
          notes: ['Tip: when every step tastes right and the result is still off, a taste has nothing left to tell you. Set a little aside from each step and watch it.',
            'Symptom: shells with streaks, ganache smooth. Causes: anything the shells go through alone.'] } },
      ['What makes chocolate set glossy',
        'Cocoa butter can harden into several kinds of crystal, and only one of them is glossy and snaps. Tempering fills the melted chocolate with that kind, often by stirring in solid chocolate as a seed while it cools. If the seed is not stirred through evenly, some patches set well and others set dull and gray.\n\n' +
        'The ganache was smooth, so the chocolate in the tank was sound. Ganache needs no tempering, so it could say nothing about the rest. A smear set aside after the solid pieces went in was already streaked, before it touched a mold. In the chilly room the chocolate had cooled fast along the side of the bowl, and the seed was not stirred in there. The new molds were clean.\n\n' +
        'Dip the tip of a knife and wait five minutes. If it sets shiny and even, pour. If it is streaked, stir and wait, and test again.'],
      [['Did you wash the new molds?', 'Twice, and I wiped them with cotton.'], ['Is the workroom colder than usual?', 'By ten degrees. The tank keeps its own heat, though.']], 'Fill molds'),

    // 6. A new oven before its first Saturday. Everything is off, and everything turns out to be right.
    job('hbk-deck', 4, 'every', [['Deck gauge', 'steady']],
      'A bakery has a new two-deck oven, its first in thirty years. It was put in on Thursday. Tomorrow is Saturday, the biggest bake of the week. The night baker does not trust it and says the first test bread was odd, though he cannot say how. Both decks are off now and the steam is shut. The installer is on the phone and wants a yes or a no before he drives home.',
      { title: 'First Saturday on the new oven',
        story: 'The deck gauge reads normal, and that is all I can see. My night baker says this oven is not right. Go over all of it and tell me if the installer has to come back.',
        inspect: 1, limit: { min: 45 },
        parts: [p('supply', 0, 2, 'Gas'), p('wire', 1, 2, 'Oven main', [0]), p('meter', 2, 4, 'Deck gauge', [1]),
          p('switch', 2, 0, 'Top dial', [1], { on: 0 }), p('wire', 3, 0, 'Top stone', [3]), p('load', 4, 0, 'Top loaf', [4]),
          p('switch', 2, 2, 'Low dial', [1], { on: 0 }), p('wire', 3, 2, 'Low stone', [6]), p('load', 4, 2, 'Low loaf', [7]),
          p('supply', 2, 1, 'Water tank'), p('switch', 3, 1, 'Steam button', [9], { on: 0 }), p('load', 5, 1, 'Steam jet', [10])],
        modules: [{ id: 'works', name: 'Oven works', line: 'Behind the side panel: the main and both stones. Take the panel off to reach them.', parts: [1, 4, 7] }],
        fault: null,
        manual: {
          system: 'Gas feeds the oven main, and the gauge on the front reads it. Each deck has its own dial and heats its own stone, and bread on that deck bakes from the stone up. The steam is separate: a button lets water from a tank onto hot metal at the start of a bake. With a dial or the button off, nothing after it shows anything, good or not.',
          modules: { works: 'Oven works: behind the side panel. What reaches each loaf can be seen without opening it.' },
          parts: { 0: 'Gas: the supply to the oven.', 1: 'Oven main: feeds both decks.', 2: 'Deck gauge: reads the oven main.', 3: 'Top dial: the upper deck, off.', 4: 'Top stone: the floor of the upper deck.', 5: 'Top loaf: a test loaf on the upper deck.',
            6: 'Low dial: the lower deck, off.', 7: 'Low stone: the floor of the lower deck.', 8: 'Low loaf: a test loaf on the lower deck.', 9: 'Water tank: feeds the steam.', 10: 'Steam button: off.', 11: 'Steam jet: what comes out when the button is held.' },
          notes: ['Tip: somebody\'s bad feeling is a reason to look, but it proves nothing. Turn on each thing in turn and see what it does.',
            'Send it out only when nothing is left that could still be wrong.'] } },
      ['How to say yes to an oven',
        'A new oven is accepted by using it. Heat each deck by itself, bake something plain on it, and work the steam. The gauge on the front proves only that the oven has its supply.\n\n' +
        'Nothing was wrong here. Both decks baked an even loaf and the steam came when it was called. A close look at each one found nothing hidden. The night baker had thirty years on the old oven and knew its faults by heart. A new oven browns differently, and different had felt like broken.\n\n' +
        'Run a tray of plain white bread on each deck and keep the slices. If someone says later that the oven has changed, you have something to hold next to the new ones.'],
      [['What was odd about the first bread?', 'It was not like ours. He could not say more.'], ['Did the installer test it?', 'He says so. Nobody was here to watch.']])
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
