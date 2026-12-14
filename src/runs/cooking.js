/* Full jobs: Cooking (grades 4 to 6; docs/design-full-jobs.md, engine src/run.js). Judged on taste.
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
      { id: 'sour', name: 'The cream had turned', k: 'bad', stock: 'cream', loss: 4, why: 'Cream that is starting to sour splits in a hot pan and tastes sharp. Bought fresh, it would have been fine.' },
      { id: 'slowback', name: 'The back burner was running low', k: 'slow', lane: 'back', add: 2, why: 'A half-blocked burner ring gives a small flame: the pot takes longer to boil and to cook.' }
    ],
    checks: [
      { id: 'flame', name: 'Look at the back flame', dur: 0, cost: 0, line: 'A glance at the burner.', reads: { '': 'A ring of blue flame all the way round.', slowback: 'Blue flame on one side only, yellow tips.' } },
      { id: 'smell', name: 'Smell the cream', dur: 0, cost: 0, line: 'Open it and sniff.', reads: { '': 'Smells of cream.', sour: 'Smells of cream.' } },
      { id: 'heat', name: 'Heat a spoon of cream', on: ['front', 'you'], dur: 1, cost: 0, line: 'A splash in the skillet before the steaks go in.', reads: { '': 'It bubbles and stays smooth.', sour: 'It breaks into little white flecks.' } }
    ],
    how: ['Why a cream sauce splits', 'Cream is fat held in water by milk proteins. As cream ages, bacteria make acid, and acid plus heat makes those proteins clump: the sauce breaks into flecks and grease. A spoonful heated in the pan shows it before it ruins the dish; a sniff often does not, because the acid builds before the smell does.']
  });
  // Real procedure: battered fish tacos on a truck. Oil heats first; batter with baking powder goes in soon after mixing;
  // fried fish is served at once. A propane tank running low cannot make vapor fast enough to feed a big burner, and
  // hot water poured down its side shows the level: the metal stays cold where there is liquid behind it.
  R.add({
    id: 'fj-ck-truck', shop: 'cooking', grade: 4,
    title: 'Fish tacos for the noon line',
    story: 'Forty fish tacos, crisp and hot, when the factory lets out at noon. The fish is battered and fried to order, and nothing on this truck keeps well.',
    scene: 'A food truck outside a factory gate. The fryer burns propane from its own tank, and nobody wrote down when that tank was last filled. The batter mix has flour and baking powder in it, and lives in an open tub by the sink. The flat top for the tortillas runs on a second tank, filled yesterday.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 5, unit: 'min', start: 660 }, ticks: 13,
    words: { card: 'Recipe card', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'fryer', name: 'Fryer' }, { id: 'top', name: 'Flat top' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'fish', name: 'Cod fillets', cost: 52, fresh: 58, line: 'Off the boat this morning, on ice.' },
      { id: 'mix', name: 'Batter mix', cost: 5, fresh: 9, line: 'An open tub by the sink.' },
      { id: 'slaw', name: 'Cabbage and lime', cost: 8, fresh: 9 },
      { id: 'tort', name: 'Corn tortillas', cost: 7, fresh: 8 }
    ],
    steps: [
      { id: 'heat', name: 'Heat the fryer oil', on: ['fryer'], dur: 4, line: 'Up to 360 F. It looks after itself.' },
      { id: 'salsa', name: 'Char the salsa', on: ['top', 'you'], dur: 2, line: 'Tomatoes and chilies on the steel, turned until they blister.' },
      { id: 'batter', name: 'Whisk the batter', on: ['you'], dur: 1, uses: ['mix'], line: 'The mix and ice-cold water, just until it comes together.' },
      { id: 'fry', name: 'Batter and fry the fish', on: ['fryer', 'you'], dur: 2, after: ['heat', 'batter'], uses: ['fish'], line: 'In small batches, so the oil stays hot.' },
      { id: 'slaw', name: 'Dress the slaw', on: ['you'], dur: 1, uses: ['slaw'], line: 'Lime, salt and a little oil.' },
      { id: 'warm', name: 'Warm the tortillas', on: ['top'], dur: 1, after: ['salsa'], uses: ['tort'], line: 'On the steel, then into a towel.' },
      { id: 'build', name: 'Build and hand out', on: ['you'], dur: 1, after: ['fry', 'salsa', 'slaw', 'warm'], line: 'Tortilla, fish, slaw, salsa, out of the window.' }
    ],
    rules: [
      { k: 'gap', a: 'batter', b: 'fry', max: 0, loss: 2, why: 'Baking powder starts working the moment it is wet. Batter left to sit loses its bubbles and fries up heavy.' },
      { k: 'gap', a: 'fry', b: 'build', max: 0, loss: 2, why: 'Fried fish steams inside its own crust. Five minutes in a pan and the crunch is gone.' },
      { k: 'together', a: 'warm', b: 'fry', max: 1, loss: 2, why: 'A warm corn tortilla folds. Once it cools it cracks down the middle.' },
      { k: 'gap', a: 'slaw', b: 'build', max: 5, loss: 1, why: 'Salt pulls water out of cabbage. Dressed too early, the slaw goes limp and drips.' },
      { k: 'by', a: 'build', t: 12, loss: 3, why: 'The factory lets out at noon and the line has half an hour to eat.' }
    ],
    faults: [
      { id: 'flat', name: 'The baking powder in the mix was spent', k: 'bad', stock: 'mix', loss: 4, why: 'Steam from the sink had set off the baking powder in the open tub, a little every day. With no gas left in it, the batter fried up like a thick leather coat.' },
      { id: 'low', name: 'The fryer tank was almost empty', k: 'slow', lane: 'fryer', add: 2, why: 'Propane boils off inside the tank to feed the burner. With only a little liquid left it cannot keep up, so the flame sags and the oil heats and recovers slowly.' }
    ],
    cases: [[], ['flat'], ['low']],
    checks: [
      { id: 'look', name: 'Glance at tub and flame', dur: 0, cost: 0, line: 'The tub by the sink and the fryer burner, just lit.', reads: { '': 'Dry white powder, blue flame.', flat: 'Dry white powder, blue flame.' } },
      { id: 'fizz', name: 'Hot water on the mix', dur: 1, cost: 0, line: 'A spoon of the mix in a cup, hot water on top.', reads: { '': 'It foams up over the spoon at once.', flat: 'A few slow bubbles, then paste.' } },
      { id: 'tank', name: 'Hot water down the tank', dur: 1, cost: 0, line: 'Pour a jug down the side of the fryer tank and run your hand down it.', reads: { '': 'Warm at the top, then cold metal from the shoulder down.', low: 'Warm nearly all the way down, cold only in the last inch.' } }
    ],
    how: ['Two cups of hot water tell you a lot', 'Baking powder has to make gas in the fryer, so ask it to make gas in a cup first. A propane tank has a trick of its own: hot water warms the empty part of the wall, while the liquid behind the rest keeps it cold, so your hand finds the level. With a low tank, the oil goes on first and everything else waits for it. With a full one, starting the salsa late is fine, but batter never waits.']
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
      { k: 'gap', a: 'roast', b: 'gravy', max: 1, loss: 2, why: 'The juices set into fat and a sticky skin in a cold roasting pan. Gravy wants them warm, straight from the oven.' },
      { k: 'together', a: 'mash', b: 'gravy', max: 1, loss: 2, why: 'Mash left standing turns gluey and cold; it should come off the ring as the gravy is ready.' },
      { k: 'gap', a: 'rest', b: 'plate', max: 1, loss: 2, why: 'A rested bird left too long goes cold on the board.' },
      { k: 'by', a: 'plate', t: 14, loss: 3, why: 'Six people sat down at 6:50.' }
    ],
    faults: [
      { id: 'cold', name: 'The oven ran cold', k: 'slow', lane: 'oven', add: 1, why: 'An oven element going weak runs well below the dial: everything in it takes longer.' },
      { id: 'broth', name: 'The broth had gone off', k: 'bad', stock: 'broth', loss: 4, why: 'Opened broth sours in the fridge within days; it makes the gravy taste sharp and sour.' },
      { id: 'spuds', name: 'The potatoes had gone bad', k: 'bad', stock: 'spuds', loss: 3, why: 'Old potatoes with green flesh taste bitter, and the mash goes gray.' }
    ],
    cases: [[], ['cold'], ['broth'], ['spuds'], ['cold', 'broth'], ['cold', 'spuds']],
    checks: [
      { id: 'therm', name: 'Oven thermometer', on: [], dur: 1, cost: 0, line: 'Hang it on the rack and give it ten minutes.', reads: { '': 'Close to what the dial says.', cold: 'Well under what the dial says.' } },
      { id: 'look', name: 'Look over the pantry', dur: 0, cost: 0, line: 'A quick look at the sack and the carton.', reads: { '': 'Firm potatoes, a carton in date.', spuds: 'Firm potatoes, a carton in date.', broth: 'Firm potatoes, a carton in date.' } },
      { id: 'taste', name: 'Taste the broth', dur: 0, cost: 0, line: 'A spoonful, cold.', reads: { '': 'Plain and savory.', broth: 'Sharp and sour.' } },
      { id: 'cut', name: 'Cut a potato open', on: ['you'], dur: 1, cost: 0, line: 'Peel one and cut it in half.', reads: { '': 'White all the way through.', spuds: 'Green under the skin.' } }
    ],
    how: ['Why a cold oven upsets the whole meal', 'Everything else in a roast dinner is timed off the bird. If the oven runs cold, the bird is late, so the gravy (which needs its juices) is late, and anything you started by the clock sits waiting. Find out early, with a thermometer, and start the potatoes by the bird, not by the clock.']
  });

  // Real procedure: a brisket over charcoal and oak: light the pit, smoke until the bark is set, wrap, finish, rest, slice
  // across the grain. A cool, smothered fire and unseasoned wood both make thick white smoke, which tastes harsh. Some
  // packed meat is sold with a salt solution already in it, and the small print says so. (The pit is small and hot, so
  // the hours are fewer than for a low, slow pit.)
  R.add({
    id: 'fj-ck-brisket', shop: 'cooking', grade: 5,
    title: 'Brisket for the block party',
    story: 'One big brisket, smoked, wrapped and rested, with cornbread and slaw. The street sits down at 7:00, and there is only one brisket.',
    scene: 'A back yard at 5:00 in the morning. The pit is borrowed, with a thermometer screwed into the lid a foot above the rack. The oak came from a neighbor who took a tree down, nobody is sure when. The brisket was on sale, packed in a bag. A handful of coals with a piece of the same oak is already going in the pit, as a trial.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 60, unit: 'min', start: 300 }, ticks: 15,
    words: { card: 'Recipe card', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'pit', name: 'Smoker' }, { id: 'oven', name: 'Kitchen stove' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'meat', name: 'Whole brisket', cost: 68, fresh: 90, line: 'On sale, in a sealed bag.' },
      { id: 'wood', name: 'Oak splits', cost: 0, fresh: 30, line: 'From the neighbor\'s tree.' },
      { id: 'meal', name: 'Cornmeal and buttermilk', cost: 6, fresh: 7 }
    ],
    steps: [
      { id: 'light', name: 'Light the pit', on: ['pit'], dur: 1, line: 'A full chimney of charcoal, vents open, until it settles.' },
      { id: 'smoke', name: 'Smoke the brisket', on: ['pit'], dur: 4, after: ['light'], uses: ['meat', 'wood'], line: 'Salt, pepper and oak smoke until the crust, or bark, is dark and dry.' },
      { id: 'wrap', name: 'Wrap it at the pit', on: ['pit', 'you'], dur: 1, after: ['smoke'], line: 'Out, into paper, seam down, back on, and the fire fed.' },
      { id: 'finish', name: 'Finish it wrapped', on: ['pit'], dur: 2, after: ['wrap'], line: 'Until a skewer slides in like butter.' },
      { id: 'rest', name: 'Rest it in a cooler', on: [], dur: 1, after: ['finish'], line: 'Wrapped in towels, lid shut.' },
      { id: 'bread', name: 'Bake the cornbread', on: ['oven'], dur: 1, uses: ['meal'], line: 'In a hot iron skillet.' },
      { id: 'slaw', name: 'Cut and dress the slaw', on: ['you'], dur: 1, line: 'Cabbage, carrot, vinegar.' },
      { id: 'slice', name: 'Slice and serve', on: ['you'], dur: 1, after: ['rest', 'bread', 'slaw'], line: 'Across the grain, thin.' }
    ],
    rules: [
      { k: 'gap', a: 'smoke', b: 'wrap', max: 0, loss: 2, why: 'Once the bark is set, more time bare in the smoke only dries the meat and turns the crust bitter.' },
      { k: 'gap', a: 'rest', b: 'slice', max: 1, loss: 2, why: 'A brisket holds its juice while it is warm. Let it go cold and the fat sets like candle wax.' },
      { k: 'together', a: 'rest', b: 'bread', max: 1, loss: 2, why: 'Cornbread is at its best for an hour. After that it is dry crumbs.' },
      { k: 'gap', a: 'slaw', b: 'slice', max: 2, loss: 1, why: 'Dressed slaw lets out water. After two hours in the heat it is swimming.' },
      { k: 'by', a: 'slice', t: 14, loss: 3, why: 'Thirty neighbors sat down at 7:00 with plates in their hands.' }
    ],
    faults: [
      { id: 'cool', name: 'The pit ran cool at the rack', k: 'slow', lane: 'pit', add: 1, why: 'The lid thermometer sat in the hot air at the top. Down at the rack it was fifty degrees cooler, with the fire half smothered, so every stage took longer.' },
      { id: 'green', name: 'The oak was freshly cut', k: 'bad', stock: 'wood', loss: 4, why: 'Wood needs months to dry. Fresh wood spends its heat boiling off its own water, smolders, and coats the meat with harsh, bitter smoke.' },
      { id: 'salty', name: 'The brisket was already salted', k: 'bad', stock: 'meat', loss: 4, why: 'Some packed meat is sold with a salt solution pumped in. Rub that with a normal amount of salt and nobody can finish a slice.' }
    ],
    cases: [[], ['cool'], ['green'], ['salty'], ['cool', 'green'], ['cool', 'salty']],
    checks: [
      { id: 'look', name: 'Watch the trial smoke', dur: 0, cost: 0, line: 'What comes out of the stack from the little fire.', reads: { '': 'A thin blue haze.', cool: 'Thick, white and rolling.', green: 'Thick, white and rolling.' } },
      { id: 'rack', name: 'Thermometer at the rack', on: [], dur: 1, cost: 0, line: 'Clip one where the meat will sit and give it an hour.', reads: { '': 'Within ten degrees of the lid.', cool: 'Fifty degrees under the lid.' } },
      { id: 'split', name: 'Knock two splits together', dur: 1, cost: 0, line: 'Pick two from the middle of the pile, knock them, and look at the ends.', reads: { '': 'A sharp crack. Gray ends with deep cracks.', green: 'A dull thud. Smooth, pale ends.' } },
      { id: 'trim', name: 'Fry a trimming plain', on: ['oven', 'you'], dur: 1, cost: 0, line: 'A scrap off the edge, no rub, in a dry pan.', reads: { '': 'Beefy, and it wants salt.', salty: 'Tastes like ham.' } }
    ],
    how: ['White smoke has two causes', 'Clean smoke comes from a fire hot enough to burn its own smoke. Wet wood cannot do that, and neither can a fire that is starved and cool, so both send up the same white cloud. Look at the wood itself and measure where the meat sits, not a foot above it. And cook a scrap of the meat before you salt the rest: a brisket takes all day, and a scrap takes two minutes.']
  });

  // Master class. Real case (docs/research/master-class/food-garden.md, Cooking C1): fries dark outside and raw inside
  // from potatoes held below about 42 F (cold-induced sweetening), which varies tuber to tuber, so one test fry can pass
  // and the next fail; the oil temperature checked first and read normal. Broken-down oil browns food fast too, and
  // equipment that cycles and drifts (the notes' "equipment cycles and drifts") reads right at the dial and wrong later.
  R.add({
    id: 'fj-ck-fries', shop: 'cooking', grade: 6,
    title: 'Fries dark outside, raw inside',
    story: 'Since Monday the fries go brown in two minutes and stay raw in the middle. Same fryer, same recipe, says the cook. Some baskets are worse than others. Service is at 5.',
    scene: 'A busy diner kitchen with one deep fryer. The potatoes come twice a week on the supplier\'s refrigerated truck and sit in sacks in the cool room. The oil man came the same day. The oil was changed last week and is filtered every night. Between rushes the fryer sits idle, heating, for half an hour or more. The cook already turned the dial down from 350 to 325 and it did not help.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 15, unit: 'min', start: 780 }, ticks: 16,
    words: { card: 'Recipe card', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'fryer', name: 'Fryer' }],
    conds: [{ id: 'idle', name: 'Fryer left idling' }],
    stock: [],
    steps: [
      { id: 'oil', name: 'Change the fryer oil', on: ['you', 'fryer'], dur: 3, opt: true, cost: 80, line: 'Drain it, scrub the pot, fifty pounds of fresh oil in and back up to heat: forty-five minutes.' },
      { id: 'lot', name: 'Switch potato lots', on: ['you'], dur: 2, opt: true, cost: 250, line: 'The week\'s sacks written off, new ones kept at room temperature bought from another supplier, fetched and cut.' },
      { id: 'stat', name: 'Put in a new thermostat', on: ['fryer'], dur: 4, opt: true, cost: 320, line: 'A service tech comes out the same day and fits it: the visit, the part, an hour with the fryer off.' },
      { id: 'back', name: 'Open for dinner', on: ['you'], dur: 1, line: 'The first orders go out. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'Dinner service opens at 5:00.' }
    ],
    faults: [
      { id: 'cold', name: 'The potatoes were stored too cold', k: 'cause', tries: 2, fix: ['lot'], loss: 8,
        why: 'Below about 42 F a potato turns starch into sugar, and sugar browns long before the middle cooks. Some potatoes carry more than others. Until the lot is changed, the fries stay dark.' },
      { id: 'oil', name: 'The oil had broken down', k: 'cause', fix: ['oil'], loss: 8,
        why: 'Oil used too long breaks down: it browns food fast, before the inside is done, and every basket comes out dark. Until it is changed, the fries stay dark.' },
      { id: 'stat', name: 'The fryer thermostat sticks', k: 'cause', when: ['idle'], tries: 2, fix: ['stat'], loss: 8,
        why: 'A worn thermostat now and then sticks on while the fryer idles, and the oil climbs far past the dial. The first basket after a quiet spell burns. Until it is replaced, it keeps happening.' }
    ],
    cases: [['cold'], ['oil'], ['stat']],
    checks: [
      { id: 'probe', name: 'Probe the oil', dur: 1, cost: 0, line: 'A probe thermometer in the oil, held off the bottom, while the fryer is in use.',
        reads: { '': '350 F on the probe, the same as the dial.', stat: '390 F and still climbing; the dial says 350.' } },
      { id: 'fry', name: 'Fry a test basket', on: ['you', 'fryer'], dur: 1, cost: 6, again: 3, line: 'A basket from the sacks, cooked by the card and cut open.',
        reads: { '': 'Golden in four minutes and soft all through.', cold: 'Brown in two minutes, still hard and raw in the middle.', oil: 'Brown in two minutes, still hard and raw in the middle.', stat: 'Brown in two minutes, still hard and raw in the middle.' } },
      { id: 'idle', name: 'Let it idle, then probe', on: ['fryer'], dur: 2, cost: 0, again: 2, adds: ['idle'], line: 'Half an hour with nothing in the oil, as between rushes, then the probe in.',
        reads: { '': '352 F on the probe, the dial says 350.', stat: '390 F and still climbing; the dial says 350.' } },
      { id: 'swap', name: 'Fry a bag from another lot', on: ['you', 'fryer'], dur: 1, cost: 10, line: 'Potatoes from the shop next door, kept in a dry store, cut and fried by the card.',
        reads: { '': 'Golden in four minutes and soft all through.', oil: 'Brown in two minutes, still hard and raw in the middle.' } },
      { id: 'log', name: 'Log the oil all afternoon', on: ['fryer'], dur: 6, cost: 0, watch: true, adds: ['idle'], line: 'A logging probe clipped in the oil through the quiet hours. Slow, but it misses nothing.',
        reads: { '': 'The trace sits near 350 F all afternoon.', stat: 'The trace climbs to 390 F twice while the fryer sits idle.' } }
    ],
    how: ['Why a dark fry can come from the potato', 'Fries go dark when the outside browns before the middle cooks. Too-hot oil does that, and so does old oil. So does sugar in the potato: stored below about 42 F, potatoes turn starch to sugar, and sugar browns early. It varies from potato to potato, so one good basket proves little. Fry a few, fry from another lot, and probe the oil when it has sat idle, not just when it is busy.']
  });

  // Master class. Real case pattern: beans that stay hard after hours of cooking (reader threads such as Food52's "white
  // beans that I have been cooking for 3 days"; America's Test Kitchen on acid and on water). Three causes look the
  // same in the pot: old beans, hard water, and acid from tomatoes going in early. Old and new beans are often mixed in
  // one sack. A water softener that is used up lets hard water through late in a heavy day and tests fine in the
  // morning: a true reading at the wrong time.
  R.add({
    id: 'fj-ck-beans', shop: 'cooking', grade: 6,
    title: 'Chili beans that stay hard',
    story: 'Since we moved to the new building, some pots of chili have beans like gravel, even after hours. Other pots are perfect. Same card, same cook, new sacks.',
    scene: 'A chili house three weeks into a new building. The beans go on in the afternoon for the next day, once the lunch dishes are washed. The sacks come from a new supplier, with this spring\'s packing date on them. The cook now puts the tomatoes in at the start, to save a trip. There is a water softener in the basement, and a strip of test paper taped to it that says the water is soft.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 60, unit: 'min', start: 600 }, ticks: 13,
    words: { card: 'Recipe card', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'stove', name: 'Stove' }, { id: 'you', name: 'Your hands' }],
    conds: [{ id: 'rush', name: 'Dish machine run hard' }],
    stock: [],
    steps: [
      { id: 'run', name: 'Run thirty racks', on: ['you'], dur: 1, opt: true, sets: ['rush'], line: 'Every dish in the house through the machine, back to back, as after a full lunch.' },
      { id: 'soft', name: 'Overhaul the softener', on: ['you'], dur: 3, opt: true, cost: 420, line: 'A water company comes out: new resin, a new control head, and it is set for what this kitchen uses.' },
      { id: 'lot', name: 'Replace all the beans', on: ['you'], dur: 2, opt: true, cost: 340, line: 'Nine sacks written off, and new ones fetched from a grower who puts the harvest year on the label.' },
      { id: 'card', name: 'Tomatoes in last', on: ['you'], dur: 1, opt: true, cost: 130, line: 'The pots already started go in the trash, the card is rewritten, and tomatoes wait until a bean crushes easily.' },
      { id: 'back', name: 'Put tomorrow\'s chili on', on: ['you'], dur: 1, line: 'Six big pots for tomorrow. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 12, loss: 2, why: 'The kitchen closes at 10:00, and chili for tomorrow has to be on by then.' }
    ],
    faults: [
      { id: 'hard', name: 'The softener runs out by afternoon', k: 'cause', when: ['rush'], tries: 2, fix: ['soft'], loss: 8,
        why: 'A softener can only treat so much water before it has to renew itself. A lunch of dishes uses it up, and hard water comes through. The calcium in it toughens the skins of the beans, and they stay firm. Until the softener is put right, it happens on busy days.' },
      { id: 'old', name: 'Old beans mixed into the sacks', k: 'cause', tries: 2, fix: ['lot'], loss: 8,
        why: 'The date on the sack is when it was packed, not when the beans were picked. Beans kept for years in a warm store change inside and may never soften. Until the lot is replaced, some pots stay hard.' },
      { id: 'acid', name: 'The tomatoes go in too early', k: 'cause', fix: ['card'], loss: 8,
        why: 'Acid holds the walls of a bean together, so beans simmered in tomato from the start soften very slowly. Until the tomatoes go in last, the pots stay hard.' }
    ],
    cases: [['hard'], ['old'], ['acid']],
    checks: [
      { id: 'strip', name: 'Test paper at the faucet', dur: 1, cost: 1, again: 2, line: 'A strip under the kitchen faucet, as the water is right now.',
        reads: { '': 'Green: 1 grain, soft water.', hard: 'Deep red: 20 grains, hard water.' } },
      { id: 'pot', name: 'A pot by the card', on: ['stove'], dur: 2, cost: 6, again: 2, adds: ['rush'], line: 'Soaked beans and tomatoes, after a full run of dishes, simmered two hours as the cook does it.',
        reads: { '': 'Creamy all the way through.', hard: 'Skins tight, chalky in the middle.', old: 'Skins tight, chalky in the middle.', acid: 'Skins tight, chalky in the middle.' } },
      { id: 'plain', name: 'A pot with no tomatoes', on: ['stove'], dur: 2, cost: 5, again: 2, adds: ['rush'], line: 'The same beans and faucet water, after a full run of dishes, nothing else in the pot.',
        reads: { '': 'Creamy all the way through.', hard: 'Skins tight, chalky in the middle.', old: 'Skins tight, chalky in the middle.' } },
      { id: 'bottle', name: 'A pot in bottled water', on: ['stove'], dur: 2, cost: 14, line: 'The same beans from several sacks, no tomatoes, in distilled water from the store.',
        reads: { '': 'Creamy all the way through.', old: 'Skins tight, chalky in the middle.' } }
    ],
    how: ['Three ways to keep a bean hard', 'A bean softens when the glue between its cells dissolves. Calcium from hard water stiffens that glue, acid from tomatoes protects it, and years in a warm store change it for good. The pot looks the same every time. So change one thing at a time: leave out the tomatoes, then change the water. A test in the morning is only true for the morning. Test the water at the hour you fill the pot, and cook beans from more than one sack.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
