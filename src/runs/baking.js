/* Full jobs: Baking (grades 4 to 6; docs/design-full-jobs.md, engine src/run.js). Judged on taste.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: bakery cinnamon rolls: mix and knead, bulk rise about an hour, roll, fill and cut, final proof in
  // a proof box, bake about 25 minutes, cream cheese icing spread while the rolls are warm.
  R.add({
    id: 'fj-bk-rolls', shop: 'baking', grade: 4,
    title: 'Cinnamon rolls for the counter',
    story: 'A tray of cinnamon rolls with cream cheese icing, iced warm and on the counter when the bakery opens at 7:00.',
    scene: 'A small bakery before dawn: a mixer, a proof box and a deck oven that is already hot from the bread. The cream cheese is two tubs opened for Tuesday\'s bagels. The night baker left a note: "Oven baked slow on the bottom deck last night?"',
    goal: { name: 'Taste', max: 10 },
    time: { step: 15, unit: 'min', start: 225 }, ticks: 15,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'mixer', name: 'Mixer' }, { id: 'proof', name: 'Proof box' }, { id: 'oven', name: 'Deck oven' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'flour', name: 'Bread flour', cost: 5, fresh: 6 },
      { id: 'butter', name: 'Butter', cost: 4, fresh: 5, line: 'Soft, for the dough and the filling.' },
      { id: 'cheese', name: 'Cream cheese', cost: 6, fresh: 8, line: 'Two tubs, opened on Tuesday.' }
    ],
    steps: [
      { id: 'mix', name: 'Mix and knead the dough', on: ['mixer', 'you'], dur: 1, uses: ['flour', 'butter'], line: 'You feed the mixer and scrape the bowl until the dough is smooth.' },
      { id: 'rise', name: 'First rise', on: [], dur: 4, after: ['mix'], line: 'Covered, on the bench, for an hour.' },
      { id: 'shape', name: 'Roll, fill and cut', on: ['you'], dur: 1, after: ['rise'], line: 'Roll it out, butter and cinnamon sugar, roll up, cut into rolls.' },
      { id: 'proof', name: 'Final proof', on: ['proof'], dur: 3, after: ['shape'], line: 'In the warm, damp proof box until they are puffy.' },
      { id: 'bake', name: 'Bake the rolls', on: ['oven'], dur: 2, after: ['proof'], line: 'Until golden on top and done in the middle.' },
      { id: 'icing', name: 'Beat the icing', on: ['you'], dur: 1, uses: ['cheese'], line: 'Cream cheese, butter, sugar and vanilla, beaten smooth.' },
      { id: 'ice', name: 'Ice the warm rolls', on: ['you'], dur: 1, after: ['bake', 'icing'], line: 'Spread it on thick.' }
    ],
    rules: [
      { k: 'gap', a: 'rise', b: 'shape', max: 0, loss: 1, why: 'Dough left sitting after its rise keeps going: it turns slack and boozy and will not roll up tight.' },
      { k: 'gap', a: 'proof', b: 'bake', max: 0, loss: 2, why: 'Proofed rolls wait for nobody. Left out of the oven they over-proof, then sink and taste of yeast.' },
      { k: 'together', a: 'bake', b: 'icing', max: 0, loss: 2, why: 'Icing is beaten as the rolls finish. Beaten early, it stands on a warm bench, goes soft and runs off the rolls.' },
      { k: 'gap', a: 'bake', b: 'ice', max: 0, loss: 2, why: 'Icing goes on warm rolls so it melts into the swirls. On cold rolls it sits on top in a stiff, pasty layer.' },
      { k: 'by', a: 'ice', t: 13, loss: 3, why: 'The doors open at 7:00 and the rolls are the first thing people ask for.' }
    ],
    faults: [
      { id: 'sour', name: 'The cream cheese had turned', k: 'bad', stock: 'cheese', loss: 3, why: 'Opened cream cheese sours within a week or two, before it looks any different. The icing tastes sharp and bitter. A new tub would have been fine.' },
      { id: 'cool', name: 'The deck ran cool', k: 'slow', lane: 'oven', add: 1, why: 'A worn heating element on one deck runs well under the dial: the rolls need longer to bake through.' }
    ],
    checks: [
      { id: 'look', name: 'Look in the tubs', dur: 0, cost: 0, line: 'Peel back the lids.', reads: { '': 'Smooth and white, a little water on top.', sour: 'Smooth and white, a little water on top.' } },
      { id: 'taste', name: 'Taste the cream cheese', dur: 1, cost: 0, line: 'A spoonful from the middle of each tub.', reads: { '': 'Mild and tangy, clean finish.', sour: 'Sharp, with a bitter, stale finish.' } },
      { id: 'therm', name: 'Oven thermometer', on: [], dur: 1, cost: 0, line: 'Set it on the bottom deck and read it after fifteen minutes.', reads: { '': 'Within a few degrees of the dial.', cool: 'Twenty-five degrees under the dial.' } }
    ],
    how: ['Why the icing waits for the oven', 'Cream cheese icing is soft fat and sugar. On a warm roll it melts a little and runs into the swirls; left on a warm bench it slumps. So the baker times it off the oven, not the clock: if the deck runs cool, the rolls take longer and the icing should wait too. An oven thermometer tells you early; the dial does not.']
  });

  // Real procedure: a layer cake from scratch: mix, bake at once, cool and chill the layers, beat the frosting, fill and
  // frost, write on it. A recipe raised by baking soda leans on the acid in natural cocoa; Dutch-process cocoa has had
  // that acid taken out, so the layers hardly rise. Frosting on warm layers melts and slides.
  R.add({
    id: 'fj-bk-cake', shop: 'baking', grade: 4,
    title: 'Chocolate cake for a 2:00 party',
    story: 'A three-layer chocolate cake with frosting and a name on it, picked up at 2:00. The boy is turning six and has talked about it for a month.',
    scene: 'A small cake shop on a hot Saturday. The cocoa jar was empty yesterday, and the weekend helper filled it from a bag and threw the bag away. The cooler door has been open all morning, with people coming for wedding trays. The recipe is an old one: hot coffee, eggs, baking soda, and nothing else to make it rise.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 15, unit: 'min', start: 660 }, ticks: 13,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'mixer', name: 'Mixer' }, { id: 'oven', name: 'Oven' }, { id: 'cold', name: 'Cooler' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'cocoa', name: 'Cocoa powder', cost: 9, fresh: 14, line: 'A glass jar, filled yesterday.' },
      { id: 'butter', name: 'Butter and sugar', cost: 11, fresh: 12 }
    ],
    steps: [
      { id: 'mix', name: 'Mix the batter', on: ['mixer', 'you'], dur: 1, uses: ['cocoa'], line: 'Dry things first, then the hot coffee, until it is smooth and thin.' },
      { id: 'bake', name: 'Bake three layers', on: ['oven'], dur: 2, after: ['mix'], line: 'Until the middle springs back.' },
      { id: 'chill', name: 'Cool the layers', on: ['cold'], dur: 3, after: ['bake'], line: 'Out of the pans and into the cooler until they are cold right through.' },
      { id: 'beat', name: 'Beat the frosting', on: ['mixer', 'you'], dur: 1, uses: ['butter'], line: 'Butter and sugar, beaten until it is pale and fluffy.' },
      { id: 'frost', name: 'Fill and frost', on: ['you'], dur: 1, after: ['chill', 'beat'], line: 'Stack, fill, and smooth the sides.' },
      { id: 'write', name: 'Write the name', on: ['you'], dur: 1, after: ['frost'], line: 'In blue, with six stars. Then into the box.' }
    ],
    rules: [
      { k: 'gap', a: 'mix', b: 'bake', max: 0, loss: 2, why: 'Baking soda goes to work as soon as it is wet. Batter that waits for the oven loses its gas and bakes flat.' },
      { k: 'gap', a: 'beat', b: 'frost', max: 0, loss: 2, why: 'Fluffy frosting does not keep in a hot room. After fifteen minutes it goes soft and the layers slide.' },
      { k: 'gap', a: 'chill', b: 'frost', max: 1, loss: 1, why: 'Cut layers dry out at the edges in a cooler. Frosting is what seals them.' },
      { k: 'by', a: 'write', t: 12, loss: 3, why: 'The family came at 2:00, and the party had already started.' }
    ],
    faults: [
      { id: 'dutch', name: 'The jar held Dutch-process cocoa', k: 'bad', stock: 'cocoa', loss: 4, why: 'Dutch-process cocoa has had its acid removed. Baking soda needs that acid to make gas, so the layers came out low and dense with a soapy taste. In a recipe with baking powder it would have been fine.' },
      { id: 'warm', name: 'The cooler was running warm', k: 'slow', lane: 'cold', add: 2, why: 'With the door open all morning the cooler had climbed to 55 F. It still felt cool to the hand, and the layers took far longer to lose their heat.' }
    ],
    cases: [[], ['dutch'], ['warm']],
    checks: [
      { id: 'look', name: 'Look in jar and cooler', dur: 0, cost: 0, line: 'Lift the lid of the jar, and put a hand in the cooler.', reads: { '': 'Fine brown powder. Cool air.', dutch: 'Fine brown powder. Cool air.' } },
      { id: 'taste', name: 'Taste the dry cocoa', dur: 1, cost: 0, line: 'A pinch on the tongue, next to a pinch from a sealed tin of the usual kind.', reads: { '': 'Sharp and fruity, the same as the tin.', dutch: 'Smooth and mild. The tin is sharp.' } },
      { id: 'therm', name: 'Thermometer in a glass', on: [], dur: 1, cost: 0, line: 'A glass of water that has stood in the cooler all morning, with a thermometer in it.', reads: { '': '39 F.', warm: '55 F.' } }
    ],
    how: ['Two brown powders, one recipe', 'Natural cocoa is acid. Dutch-process cocoa has been treated until it is not. A recipe with baking soda counts on the acid for its lift, so the wrong jar gives a low, soapy cake, and you find out when it is baked. Taste a pinch first: natural is sharp. Frosting waits for cold layers, so the cooler sets the pace. If it runs warm, beat the frosting later.']
  });

  // Real procedure: an early bakery shift sharing one deck oven: scale, mix the bread, bulk rise, shape, proof, bake;
  // meanwhile laminate and cut croissants from dough made the night before, proof them warm (not hot), bake.
  R.add({
    id: 'fj-bk-cafe', shop: 'baking', grade: 5,
    title: 'Loaves and croissants for the cafe',
    story: 'One deck oven, two bakes: croissants by 6:40 for the cafe, sandwich loaves by 8:00 for the deli.',
    scene: 'A bakery at 4:00 am. The croissant dough was mixed last night and rests in the cooler; the butter to fold into it and the flour for the bread both came yesterday from a new supplier. The night baker made one test croissant from the delivery. The proof box has a dial that sticks.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 20, unit: 'min', start: 240 }, ticks: 12,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'mixer', name: 'Mixer' }, { id: 'proof', name: 'Proof box' }, { id: 'oven', name: 'Deck oven' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'flour', name: 'Bread flour', cost: 12, fresh: 15, line: 'A new sack from the new supplier.' },
      { id: 'butter', name: 'Laminating butter', cost: 18, fresh: 24, line: 'The new supplier\'s sheets, in the cooler.' }
    ],
    steps: [
      { id: 'scale', name: 'Scale the morning\'s bakes', on: ['you'], dur: 1, line: 'Weigh out the flour, water, salt and yeast, and set the butter out to soften a little.' },
      { id: 'mix', name: 'Mix the bread dough', on: ['mixer', 'you'], dur: 1, after: ['scale'], uses: ['flour'], line: 'You add the water a bit at a time and judge the dough by feel.' },
      { id: 'bulk', name: 'Bulk rise', on: [], dur: 3, after: ['mix'], line: 'In a tub on the bench for an hour.' },
      { id: 'shapel', name: 'Shape the loaves', on: ['you'], dur: 1, after: ['bulk'] },
      { id: 'proofl', name: 'Proof the loaves', on: [], dur: 2, after: ['shapel'], line: 'In their pans, on the warm shelf.' },
      { id: 'bakel', name: 'Bake the loaves', on: ['oven'], dur: 2, after: ['proofl'] },
      { id: 'lam', name: 'Laminate and cut croissants', on: ['you'], dur: 2, after: ['scale'], uses: ['butter'], line: 'Lock the butter into last night\'s dough, three folds, roll out, cut and roll up.' },
      { id: 'proofc', name: 'Proof the croissants', on: ['proof'], dur: 3, after: ['lam'], line: 'Warm but not hot, or the butter melts out.' },
      { id: 'bakec', name: 'Bake the croissants', on: ['oven'], dur: 1, after: ['proofc'] }
    ],
    rules: [
      { k: 'gap', a: 'bulk', b: 'shapel', max: 0, loss: 1, why: 'Bread dough left after its rise goes slack and sour; the loaves spread instead of standing up.' },
      { k: 'gap', a: 'proofl', b: 'bakel', max: 0, loss: 2, why: 'Proofed loaves left waiting for the oven collapse when they go in, with a dense, sour crumb.' },
      { k: 'gap', a: 'proofc', b: 'bakec', max: 0, loss: 2, why: 'Over-proofed croissants leak their butter in the oven and bake flat and greasy.' },
      { k: 'by', a: 'bakec', t: 8, loss: 3, why: 'The cafe opens at 6:40 and wants the croissants in the case, still warm.' },
      { k: 'by', a: 'bakel', t: 12, loss: 2, why: 'The deli picks up its loaves at 8:00 and needs them cool enough to slice by lunch.' }
    ],
    faults: [
      { id: 'soft', name: 'The sack was soft cake flour', k: 'bad', stock: 'flour', loss: 3, why: 'Cake flour has too little protein to hold a rise: the bread spreads and tears. The sack was mislabeled at the mill.' },
      { id: 'wet', name: 'The butter was a wet, low-fat blend', k: 'bad', stock: 'butter', loss: 3, why: 'Butter with extra water steams and tears the layers and goes soft in the folds: the croissants bake bready, not flaky.' },
      { id: 'cool', name: 'The proof box ran cool', k: 'slow', lane: 'proof', add: 1, why: 'The sticky dial had slipped down: in a cool proof box the dough rises slowly, so the croissants needed longer.' }
    ],
    cases: [[], ['soft'], ['wet'], ['cool'], ['cool', 'soft'], ['cool', 'wet']],
    checks: [
      { id: 'test', name: 'Look at the test croissant', dur: 0, cost: 0, line: 'The one the night baker made from the new delivery.', reads: { '': 'Tall, with open honeycomb layers.', soft: 'Squat, with a tight, bready middle.', wet: 'Squat, with a tight, bready middle.' } },
      { id: 'melt', name: 'Melt a pat of butter', on: [], dur: 1, cost: 0, line: 'Melt it in a glass on the oven top and let it settle.', reads: { '': 'Clear gold fat, a thin white layer at the bottom.', wet: 'A third of the glass is cloudy water.' } },
      { id: 'therm', name: 'Proof box thermometer', on: [], dur: 1, cost: 0, line: 'Hang it in the proof box for twenty minutes.', reads: { '': 'Right where the dial says.', cool: 'Ten degrees under the dial.' } }
    ],
    how: ['Two bakes, one oven', 'A bakery morning is planned backwards from the oven. Proofed dough cannot wait, so each bake has to find the oven free the moment its proof ends. Anything that slows one proof pushes its bake into the other\'s slot, so the slow one goes first. With new stock, a pro tests it before it goes into a dough: a test bake shows that something is off, and melting the butter shows whether there is extra water in it. If the butter is clean, it is the flour.']
  });

  // Real procedure: hearth loaves in a wood-fired oven: burn a fire in the oven, rake out the coals and let the heat even
  // out, then bake on the floor as it falls. Dough is timed to meet it. Flour from sprouted grain and an overdose of
  // active (diastatic) malt both carry too much of the enzyme that eats starch, and both give a gummy crumb. The check
  // is the idea behind the falling number test: a hot flour paste stays thick, or goes thin.
  R.add({
    id: 'fj-bk-hearth', shop: 'baking', grade: 5,
    title: 'Hearth loaves for the farm stand',
    story: 'Twenty loaves from the brick oven, on the farm stand when it opens at 10:00. People drive an hour for this bread, and the crumb has to be right.',
    scene: 'A farm bakery at 4:00 in the morning. The flour is new, from a neighbor who harvested after a wet week in August. The malt jar was refilled from a homebrew shop. The firewood was moved out of the shed on Monday, and it rained on Tuesday. One test loaf from last night, made with the new flour and the new malt, sits on the bench.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 30, unit: 'min', start: 240 }, ticks: 14,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'oven', name: 'Brick oven' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'flour', name: 'Bread flour', cost: 16, fresh: 24, line: 'The neighbor\'s new wheat.' },
      { id: 'malt', name: 'Barley malt', cost: 3, fresh: 6, line: 'A jar with the word malt on it.' }
    ],
    steps: [
      { id: 'fire', name: 'Burn the fire', on: ['oven'], dur: 5, line: 'A hot fire on the oven floor until the dome turns from black to white.' },
      { id: 'rake', name: 'Rake out and mop', on: ['oven', 'you'], dur: 1, after: ['fire'], line: 'Coals out, floor mopped, door shut while the heat evens out.' },
      { id: 'mix', name: 'Mix the dough', on: ['you'], dur: 1, uses: ['flour', 'malt'], line: 'Flour, water, salt, yeast and two spoons of malt for color.' },
      { id: 'rise', name: 'First rise', on: [], dur: 2, after: ['mix'], line: 'In the trough, under a cloth.' },
      { id: 'shape', name: 'Shape the loaves', on: ['you'], dur: 1, after: ['rise'], line: 'Twenty rounds, seam up in baskets.' },
      { id: 'proof', name: 'Second rise', on: [], dur: 2, after: ['shape'], line: 'On the rack, until a finger dent fills slowly.' },
      { id: 'bake', name: 'Bake on the bricks', on: ['oven'], dur: 2, after: ['rake', 'proof'], line: 'Straight on the floor, door shut.' },
      { id: 'cool', name: 'Cool and carry out', on: ['you'], dur: 1, after: ['bake'], line: 'Crusts crackle on the rack, then down to the stand.' }
    ],
    rules: [
      { k: 'gap', a: 'rake', b: 'bake', max: 1, loss: 2, why: 'With the coals gone, the bricks only lose heat. An hour later the floor is too cool to lift a loaf.' },
      { k: 'gap', a: 'rise', b: 'shape', max: 0, loss: 1, why: 'Dough left past its rise turns slack and will not hold a round.' },
      { k: 'gap', a: 'proof', b: 'bake', max: 0, loss: 2, why: 'Fully risen loaves cannot wait for an oven. They sag in the baskets and bake flat.' },
      { k: 'by', a: 'cool', t: 12, loss: 3, why: 'The stand opened at 10:00 and the first cars had left without bread.' }
    ],
    faults: [
      { id: 'sprout', name: 'The wheat had sprouted', k: 'bad', stock: 'flour', loss: 4, why: 'Rain at harvest made some of the grain begin to grow. A sprouting seed makes an enzyme that turns its starch to sugar, and it goes on working in the oven. The crumb comes out gummy however long you bake.' },
      { id: 'live', name: 'The malt was the active kind', k: 'bad', stock: 'malt', loss: 4, why: 'Some malt is only for flavor and color. The kind brewers use still has its enzymes, and two spoons of that eat enough starch to leave the crumb gummy.' },
      { id: 'damp', name: 'The firewood was damp', k: 'slow', lane: 'oven', add: 1, why: 'Damp wood spends its heat drying itself. The bricks took longer to come up, and they gave less back in the bake.' }
    ],
    cases: [[], ['sprout'], ['live'], ['damp'], ['sprout', 'damp'], ['live', 'damp']],
    checks: [
      { id: 'loaf', name: 'Cut last night\'s loaf', dur: 0, cost: 0, line: 'Cut it in half and press the middle with a thumb.', reads: { '': 'It springs back, and the knife is clean.', sprout: 'It stays dented, and the knife is gummy.', live: 'It stays dented, and the knife is gummy.' } },
      { id: 'paste', name: 'Hot flour and water', on: ['you'], dur: 1, cost: 0, line: 'Flour alone, cooked with water to a thick paste and kept hot for half an hour.', reads: { '': 'The spoon still stands up in it.', sprout: 'It has gone thin as soup.' } },
      { id: 'starch', name: 'Malt in cornstarch paste', on: ['you'], dur: 1, cost: 0, line: 'A pinch of malt stirred into warm cornstarch paste and left for half an hour.', reads: { '': 'Sweet, and still thick.', live: 'It runs off the spoon like water.' } },
      { id: 'knock', name: 'Weigh a piece of wood', dur: 1, cost: 0, line: 'One split from the pile on the flour scale, next to one the same size from beside the house stove.', reads: { '': 'The same, within an ounce.', damp: 'A pound heavier than the dry one.' } }
    ],
    how: ['Gummy bread that is fully baked', 'A gummy loaf looks underbaked, so people bake it longer, and it stays gummy. The trouble is an enzyme eating the starch that was meant to set the crumb. It can come from grain that sprouted in a wet field, or from active malt. A hot paste shows which: whatever carries the enzyme turns the paste thin. Then time the dough to the oven. A fire on damp wood runs late, so the dough starts later too.']
  });

  // Master class. Real case (docs/research/master-class/food-garden.md, Baking B2, the review "Ropiness in Bread"):
  // loaves fine at the bake go sticky and stringy a day or two later at the customer's, in warm weather, batch to
  // batch. Rope spores survive baking; they come in flour (more in wholemeal), and live on mixers and racks, so a
  // clean flour lot alone may not stop it; underbaked centres (below about 90 C) make it worse. Labs incubate slices
  // at 30 C for days. The misleading test is the one the notes name: the loaf looked perfect.
  R.add({
    id: 'fj-bk-rope', shop: 'baking', grade: 6,
    title: 'Bread goes stringy two days later',
    story: 'Customers bring loaves back: fine at first, then sticky inside with threads and a smell of overripe melon. Only since the hot weather. New whole wheat flour came in June.',
    scene: 'A small bakery with one deck oven, a spiral mixer and wooden cooling racks by the back door. The loaves look perfect when they leave. The shop is air-conditioned, and a loaf kept on its shelf for two days was fine. The night baker says nothing about the bake has changed. The market stall reopens in two weeks.',
    goal: { name: 'Taste', max: 10 },
    time: { unit: 'day' }, ticks: 14,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'room', name: 'Warm proof room' }],
    conds: [{ id: 'warm', name: 'Kept warm, like summer' }],
    stock: [],
    steps: [
      { id: 'lot', name: 'Change the flour lot', on: ['you'], dur: 1, opt: true, cost: 400, line: 'The pallet of whole wheat flour written off, and a new one bought from another mill, with its spore count on the spec sheet.' },
      { id: 'clean', name: 'Strip and clean the line', on: ['you'], dur: 2, opt: true, cost: 350, line: 'A cleaning firm strips the mixer, dough tubs and racks, scrubs and sanitizes them: two nights.' },
      { id: 'bake', name: 'Bake longer, cool apart', on: ['you'], dur: 1, opt: true, cost: 60, line: 'Ten more minutes in the oven, and loaves cooled apart on racks, never stacked warm.' },
      { id: 'back', name: 'Back to normal bakes', on: ['you'], dur: 1, line: 'The bread goes out to the shop and the stall again. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 13, loss: 2, why: 'The market stall reopens on day 14 and needs a full bake.' }
    ],
    faults: [
      { id: 'flour', name: 'Spores in the new flour lot', k: 'cause', when: ['warm'], tries: 2, fix: ['lot'], loss: 8,
        why: 'Rope bacteria ride in flour as spores that baking does not kill. A dirty lot seeds some batches more than others. Until it is changed, loaves go stringy in warm kitchens.' },
      { id: 'kit', name: 'Spores built up on the mixer and racks', k: 'cause', when: ['warm'], tries: 2, fix: ['clean'], loss: 8,
        why: 'Spores collect in dough left in the mixer and on wooden racks, and seed every batch. New flour does not help. Until the line is stripped and cleaned, it comes back.' },
      { id: 'core', name: 'The loaf centers are not baked through', k: 'cause', fix: ['bake'], loss: 8,
        why: 'Below about 90 C in the middle, the spores every flour carries wake up in a damp crumb. Loaves stacked warm stay damp longer. Until the bake is longer, it comes back.' }
    ],
    cases: [['flour'], ['kit'], ['core']],
    checks: [
      { id: 'hold', name: 'Hold a loaf in the warm room', on: ['room'], dur: 2, cost: 4, again: 3, adds: ['warm'], line: 'A loaf from today\'s bake, wrapped, two days at summer-kitchen heat.',
        reads: { '': 'Day two: soft crumb, smells of bread.', flour: 'Day two: sticky gray middle, threads when pulled apart, a smell of overripe melon.', kit: 'Day two: sticky gray middle, threads when pulled apart, a smell of overripe melon.', core: 'Day two: sticky gray middle, threads when pulled apart, a smell of overripe melon.' } },
      { id: 'probe', name: 'Probe a loaf from the oven', dur: 1, cost: 0, line: 'A probe thermometer into the middle of a loaf from the back of the deck, as it comes out.',
        reads: { '': '97 C in the middle.', core: '88 C in the middle.' } },
      { id: 'swap', name: 'Bake from a sealed sack, hold it', on: ['room'], dur: 2, cost: 25, adds: ['warm'], line: 'One batch from a sack from another mill, same mixer and racks, then two days in the warm room.',
        reads: { '': 'Day two: soft crumb, smells of bread.', kit: 'Day two: sticky gray middle, threads when pulled apart, a smell of overripe melon.', core: 'Day two: sticky gray middle, threads when pulled apart, a smell of overripe melon.' } },
      { id: 'lab', name: 'Send flour to the lab', on: [], dur: 5, cost: 120, watch: true, adds: ['warm'], line: 'The lab heat-shocks a sample and keeps bread slices at 30 C for days. Slow and costly, but it misses nothing.',
        reads: { '': 'Rope spore count: low, slices clean after five days.', flour: 'Rope spore count: high, slices sticky by day three.' } }
    ],
    how: ['Why good bread can go stringy later', 'Rope is a bacterium that lives in flour and on bakery equipment as spores. Baking does not kill a spore. In a warm kitchen, a day or two later, it wakes up in the crumb and turns it sticky, with threads and a melon smell. So a perfect loaf proves nothing. Keep one warm and wait, change one thing at a time (the flour, the equipment, the bake), and probe the middle: below about 90 C it stays damp enough to grow.']
  });

  // Master class. Real case pattern: pastry cream that is thick in the pot and thin the next day (baking forums such as
  // eGullet's "Pastry cream consistency troubleshooting"; America's Test Kitchen and King Arthur on the enzyme in egg
  // yolks). Yolk amylase goes on eating the starch unless the filling really boils for a minute or two, so thick and
  // 180 F off the stove is true and proves nothing. A starch gel that freezes and thaws also weeps, and one that is
  // beaten after it sets does not set again. All three are fine at night and loose by morning.
  R.add({
    id: 'fj-bk-cream', shop: 'baking', grade: 6,
    title: 'Cream pies run by morning',
    story: 'My cream pies are firm when I lock up, and some mornings they run off the pie server. It started in October, when we went from six pies a day to twenty.',
    scene: 'A pie shop on a main road. In October the cook moved to one big pot for the filling. He cools it, beats it smooth in the mixer and then fills the shells. The dial on the walk-in cooler was turned down the same week, to chill all the extra cream. The cook keeps a log, and every batch says the same: thick, 180 F off the stove. The holiday orders go out in two weeks.',
    goal: { name: 'Taste', max: 10 },
    time: { unit: 'day' }, ticks: 14,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'cold', name: 'Kitchen fridge' }],
    conds: [{ id: 'night', name: 'Left overnight' }],
    stock: [],
    steps: [
      { id: 'boil', name: 'Boil every batch longer', on: ['you'], dur: 1, opt: true, cost: 240, line: 'The pies on hand go in the trash. Two wide pots replace the big one, and each batch bubbles for two full minutes by a timer.' },
      { id: 'fridge', name: 'Overhaul the cooler', on: ['you'], dur: 2, opt: true, cost: 390, line: 'A service company puts in a new control and fan, and sets it. The pies on hand go in the trash.' },
      { id: 'pour', name: 'Fill the shells hot', on: ['you'], dur: 1, opt: true, cost: 130, line: 'The pies on hand go in the trash. The filling goes from the pot to the shell, and the mixer stays out of it.' },
      { id: 'back', name: 'Bake the holiday orders', on: ['you'], dur: 1, line: 'Sixty cream pies for pickup. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 13, loss: 2, why: 'The holiday pies were promised for day 13.' }
    ],
    faults: [
      { id: 'yolk', name: 'The filling never really boiled', k: 'cause', when: ['night'], tries: 2, fix: ['boil'], loss: 8,
        why: 'Egg yolk carries an enzyme that eats starch. Only a real boil stops it. The big pot thickened at 180 F and came off the stove, and on some batches enough enzyme lived to thin the filling overnight. Until it boils, it comes back.' },
      { id: 'ice', name: 'The cooler freezes at night', k: 'cause', when: ['night'], fix: ['fridge'], loss: 8,
        why: 'By day the door opens every few minutes and the cooler stays at 38 F. With the door shut all night it kept cooling to below freezing. Frozen starch lets go of its water when it thaws. Until the cooler is put right, the pies weep.' },
      { id: 'beat', name: 'The set filling is beaten', k: 'cause', when: ['night'], fix: ['pour'], loss: 8,
        why: 'Starch sets as it cools. Beat it after that and the set is broken. It looks smooth and holds for a few hours, then goes loose and lets out water. Until the shells are filled hot, it comes back.' }
    ],
    cases: [['yolk'], ['ice'], ['beat']],
    checks: [
      { id: 'air', name: 'Read the cooler at noon', dur: 1, cost: 0, again: 2, line: 'A thermometer on the pie shelf, in the middle of the working day.',
        reads: { '': '38 F.', ice: '24 F.' } },
      { id: 'pie', name: 'Keep a pie overnight', on: [], dur: 1, cost: 8, again: 2, adds: ['night'], line: 'One pie made just as the cook makes it, on the cooler shelf until morning.',
        reads: { '': 'Cuts clean and stands up.', yolk: 'Slumps off the pie server. The crust is wet.', ice: 'Slumps off the pie server. The crust is wet.', beat: 'Slumps off the pie server. The crust is wet.' } },
      { id: 'cup', name: 'A cup from the mixer', on: ['cold'], dur: 1, cost: 3, again: 2, adds: ['night'], line: 'A cup of filling out of the mixer bowl, overnight in the small kitchen fridge at a steady 38 F.',
        reads: { '': 'Holds its shape on a spoon.', yolk: 'Runs off the spoon.', beat: 'Runs off the spoon.' } },
      { id: 'pot', name: 'A cup from the pot', on: ['cold'], dur: 1, cost: 3, again: 3, adds: ['night'], line: 'A cup straight from the pot, not touched again, overnight in the same small fridge.',
        reads: { '': 'Holds its shape on a spoon.', yolk: 'Runs off the spoon.' } },
      { id: 'log', name: 'Leave a recorder inside', on: [], dur: 5, cost: 60, watch: true, adds: ['night'], line: 'A temperature recorder on the pie shelf for five nights. Slow, but it misses nothing.',
        reads: { '': 'Between 36 F and 40 F, day and night.', ice: '38 F by day, 24 F by four in the morning.' } }
    ],
    how: ['Firm tonight, soup tomorrow', 'A cream filling stands up because starch has swollen and set. Three things undo it in the dark. Egg yolk has an enzyme that eats starch unless the filling boils for a minute or two, so thick is not the same as done. Freezing squeezes the water out. Beating a filling that has set breaks it for good. Nothing shows at closing time. So keep samples overnight, and change one thing: a cup in another fridge, then a cup the mixer never touched.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
