/* Full jobs: Cooking (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on taste.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a skillet steak with a pan sauce (sear 3 to 4 minutes a side, deglaze and reduce in the same hot pan,
  // rest 5 to 10 minutes) while dried pasta cooks 10 to 12 minutes. Cream on the turn curdles when heated before it smells.
  R.add({
    id: 'fj-ck-steak', shop: 'cooking', grade: 4,
    title: 'Steak, pasta and a cream sauce',
    story: 'Two plates for a 7:06 table: seared steak, pasta, and a cream pan sauce. Everything hot and on the plate together.',
    scene: 'A small home kitchen with a gas stove: a front burner for the skillet and a back burner for the pasta pot. The cream has been open in the fridge since the weekend. The back burner was slow to light last night.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 3, unit: 'min', start: 1110 }, ticks: 14,
    words: { card: 'Recipe card', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'front', name: 'Front burner' }, { id: 'back', name: 'Back burner' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'steak', name: 'Two strip steaks', cost: 24, fresh: 26, line: 'Bought this morning.' },
      { id: 'cream', name: 'Heavy cream', cost: 3, fresh: 4, line: 'Opened on Saturday.' },
      { id: 'pasta', name: 'Dried pasta', cost: 2, fresh: 2 }
    ],
    steps: [
      { id: 'boil', name: 'Bring water to a boil', on: ['back'], dur: 3, line: 'The big pot on the back burner. It looks after itself.' },
      { id: 'pasta', name: 'Cook the pasta', on: ['back'], dur: 4, after: ['boil'], uses: ['pasta'], line: 'Twelve minutes at a rolling boil.' },
      { id: 'sear', name: 'Sear the steaks', on: ['front', 'you'], dur: 3, uses: ['steak'], line: 'The skillet, and you turning them.' },
      { id: 'rest', name: 'Rest the steaks', on: [], dur: 2, after: ['sear'], line: 'On a board, off the heat.' },
      { id: 'sauce', name: 'Make the pan sauce', on: ['front', 'you'], dur: 2, after: ['sear'], uses: ['cream'], line: 'Cream into the hot skillet, scraped and reduced.' },
      { id: 'plate', name: 'Plate up', on: ['you'], dur: 1, after: ['rest', 'sauce', 'pasta'], line: 'Pasta, steak sliced, sauce over.' }
    ],
    rules: [
      { k: 'gap', a: 'sear', b: 'sauce', max: 0, loss: 2, why: 'The sauce is built on the browned bits in the hot skillet. Let the pan sit and they burn on, and the sauce tastes bitter.' },
      { k: 'together', a: 'pasta', b: 'sauce', max: 1, loss: 2, why: 'Pasta left in the colander turns sticky, and a cream sauce left off the heat sets into a skin. They should finish together.' },
      { k: 'gap', a: 'rest', b: 'plate', max: 1, loss: 2, why: 'Rested steak goes cold on the board within a few minutes.' },
      { k: 'by', a: 'plate', t: 12, loss: 3, why: 'The table was promised 7:06.' }
    ],
    faults: [
      { id: 'sour', name: 'The cream had turned', k: 'bad', stock: 'cream', loss: 4, why: 'Cream on the turn splits in a hot pan and tastes sour. Bought fresh, it would have been fine.' },
      { id: 'slowback', name: 'The back burner was running low', k: 'slow', lane: 'back', add: 2, why: 'A half-blocked burner ring gives a small flame: the pot takes longer to boil and to cook.' }
    ],
    checks: [
      { id: 'flame', name: 'Look at the back flame', dur: 0, cost: 0, line: 'A glance at the burner.', reads: { '': 'A ring of blue flame all the way round.', slowback: 'Blue flame on one side only, yellow tips.' } },
      { id: 'smell', name: 'Smell the cream', dur: 0, cost: 0, line: 'Open it and sniff.', reads: { '': 'Smells of cream.', sour: 'Smells of cream.' } },
      { id: 'heat', name: 'Heat a spoon of cream', on: ['front', 'you'], dur: 1, cost: 0, line: 'A splash in the skillet before the steaks go in.', reads: { '': 'It bubbles and stays smooth.', sour: 'It breaks into little white flecks.' } }
    ],
    how: ['Why a cream sauce splits', 'Cream is fat held in water by milk proteins. As cream ages, bacteria make acid, and acid plus heat makes those proteins clump: the sauce breaks into flecks and grease. A spoonful heated in the pan shows it before it ruins the dish; a sniff often does not, because the acid builds before the smell does.']
  });
  // Real procedure: a Sunday roast chicken (preheat about 20 minutes, roughly an hour at high heat, rest 15 to 20 minutes,
  // gravy from the warm pan juices), boiled and mashed potatoes. Opened broth sours in days; green potatoes taste bitter.
  R.add({
    id: 'fj-ck-roast', shop: 'cooking', grade: 5,
    title: 'Sunday roast for six',
    story: 'Roast chicken, mash and gravy for six, on the table by 6:50. The gravy is made from the roasting juices, so it waits for the bird.',
    scene: 'A family kitchen with an old electric oven and two rings on top. The oven has been slow this winter, or so the family says. The potatoes are from the bottom of last month\'s sack, and the carton of chicken broth was opened for soup a while ago.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 10, unit: 'min', start: 990 }, ticks: 16,
    words: { card: 'Recipe card', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'oven', name: 'Oven' }, { id: 'ring', name: 'Front ring' }, { id: 'back', name: 'Back ring' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'bird', name: 'Whole chicken', cost: 14, fresh: 15 },
      { id: 'spuds', name: 'Potatoes', cost: 3, fresh: 4, line: 'From the bottom of the sack.' },
      { id: 'broth', name: 'Chicken broth', cost: 2, fresh: 3, line: 'Opened a while ago.' }
    ],
    steps: [
      { id: 'heat', name: 'Heat the oven', on: ['oven'], dur: 2 },
      { id: 'roast', name: 'Roast the chicken', on: ['oven'], dur: 6, after: ['heat'], uses: ['bird'], line: 'An hour at full heat.' },
      { id: 'rest', name: 'Rest the chicken', on: [], dur: 2, after: ['roast'], line: 'Under foil, off the heat.' },
      { id: 'boil', name: 'Boil the potatoes', on: ['ring'], dur: 3, uses: ['spuds'] },
      { id: 'mash', name: 'Mash with butter', on: ['ring', 'you'], dur: 1, after: ['boil'] },
      { id: 'gravy', name: 'Make the gravy', on: ['back', 'you'], dur: 2, after: ['roast'], uses: ['broth'], line: 'The roasting juices, flour and broth, stirred.' },
      { id: 'plate', name: 'Carve and plate', on: ['you'], dur: 1, after: ['rest', 'mash', 'gravy'] }
    ],
    rules: [
      { k: 'gap', a: 'roast', b: 'gravy', max: 1, loss: 2, why: 'The juices set into fat and a sticky skin in a cold roasting tin. Gravy wants them warm, straight from the oven.' },
      { k: 'together', a: 'mash', b: 'gravy', max: 1, loss: 2, why: 'Mash left standing turns gluey and cold; it should come off the ring as the gravy is ready.' },
      { k: 'gap', a: 'rest', b: 'plate', max: 1, loss: 2, why: 'A rested bird left too long goes cold on the board.' },
      { k: 'by', a: 'plate', t: 14, loss: 3, why: 'Six people sat down at 6:50.' }
    ],
    faults: [
      { id: 'cold', name: 'The oven ran cold', k: 'slow', lane: 'oven', add: 1, why: 'An oven element going weak runs well below the dial: everything in it takes longer.' },
      { id: 'broth', name: 'The broth had gone off', k: 'bad', stock: 'broth', loss: 4, why: 'Opened broth sours in the fridge within days; it makes a sharp, off gravy.' },
      { id: 'spuds', name: 'The potatoes had gone bad', k: 'bad', stock: 'spuds', loss: 3, why: 'Old potatoes with green flesh taste bitter, and the mash goes grey.' }
    ],
    cases: [[], ['cold'], ['broth'], ['spuds'], ['cold', 'broth'], ['cold', 'spuds']],
    checks: [
      { id: 'therm', name: 'Oven thermometer', on: [], dur: 1, cost: 0, line: 'Hang it on the rack and give it ten minutes.', reads: { '': 'Close to what the dial says.', cold: 'Well under what the dial says.' } },
      { id: 'look', name: 'Look over the pantry', dur: 0, cost: 0, line: 'A quick look at the sack and the carton.', reads: { '': 'Firm potatoes, a carton in date.', spuds: 'Firm potatoes, a carton in date.', broth: 'Firm potatoes, a carton in date.' } },
      { id: 'taste', name: 'Taste the broth', dur: 0, cost: 0, line: 'A spoonful, cold.', reads: { '': 'Plain and savoury.', broth: 'Sharp and sour.' } },
      { id: 'cut', name: 'Cut a potato open', on: ['you'], dur: 1, cost: 0, line: 'Peel one and cut it in half.', reads: { '': 'White all the way through.', spuds: 'Green under the skin.' } }
    ],
    how: ['Why a cold oven upsets the whole meal', 'Everything else in a roast dinner is timed off the bird. If the oven runs cold, the bird is late, so the gravy (which needs its juices) is late, and anything you started by the clock sits waiting. Find out early, with a thermometer, and start the potatoes by the bird, not by the clock.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
