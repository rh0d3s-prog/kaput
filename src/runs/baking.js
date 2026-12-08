/* Full jobs: Baking (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on taste.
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
      { id: 'sour', name: 'The cream cheese had turned', k: 'bad', stock: 'cheese', loss: 3, why: 'Opened cream cheese grows mold and sours in a few days. The icing tastes sharp and bitter. A new tub would have been fine.' },
      { id: 'cool', name: 'The deck ran cool', k: 'slow', lane: 'oven', add: 1, why: 'A worn heating element on one deck runs well under the dial: the rolls need longer to bake through.' }
    ],
    checks: [
      { id: 'look', name: 'Look in the tubs', dur: 0, cost: 0, line: 'Peel back the lids.', reads: { '': 'Smooth and white, a little water on top.', sour: 'Smooth and white, a little water on top.' } },
      { id: 'taste', name: 'Taste the cream cheese', dur: 1, cost: 0, line: 'A spoonful from the middle of each tub.', reads: { '': 'Mild and tangy, clean finish.', sour: 'Sharp, with a bitter, stale finish.' } },
      { id: 'therm', name: 'Oven thermometer', on: [], dur: 1, cost: 0, line: 'Set it on the bottom deck and read it after fifteen minutes.', reads: { '': 'Within a few degrees of the dial.', cool: 'Twenty-five degrees under the dial.' } }
    ],
    how: ['Why the icing waits for the oven', 'Cream cheese icing is soft fat and sugar. On a warm roll it melts a little and runs into the swirls; left on a warm bench it slumps. So the baker times it off the oven, not the clock: if the deck runs cool, the rolls take longer and the icing should wait too. An oven thermometer tells you early; the dial does not.']
  });

  // Real procedure: an early bakery shift sharing one deck oven: scale, mix the bread, bulk rise, shape, proof, bake;
  // meanwhile laminate and cut croissants from dough made the night before, proof them warm (not hot), bake.
  R.add({
    id: 'fj-bk-cafe', shop: 'baking', grade: 5,
    title: 'Loaves and croissants for the cafe',
    story: 'One deck oven, two bakes: croissants by 6:40 for the cafe, sandwich loaves by 8:00 for the deli. The flour and butter came from a new supplier.',
    scene: 'A bakery at 4:00 am. The croissant dough was mixed last night and rests in the cooler; the butter to laminate it and the flour for the bread both came yesterday from a new supplier. The night baker made one test croissant from the delivery. The proof box has a dial that sticks.',
    goal: { name: 'Taste', max: 10 },
    time: { step: 20, unit: 'min', start: 240 }, ticks: 12,
    words: { card: 'Bake sheet', stock: 'Pantry', checks: 'Look and test' },
    lanes: [{ id: 'mixer', name: 'Mixer' }, { id: 'proof', name: 'Proof box' }, { id: 'oven', name: 'Deck oven' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'flour', name: 'Bread flour', cost: 12, fresh: 15, line: 'A new sack from the new supplier.' },
      { id: 'butter', name: 'Laminating butter', cost: 18, fresh: 24, line: 'The new supplier\'s sheets, in the cooler.' }
    ],
    steps: [
      { id: 'scale', name: 'Scale the morning\'s bakes', on: ['you'], dur: 1, line: 'Weigh out the flour, water, salt and yeast, and set the butter out to temper.' },
      { id: 'mix', name: 'Mix the bread dough', on: ['mixer', 'you'], dur: 1, after: ['scale'], uses: ['flour'], line: 'You add the water a bit at a time and judge the dough by feel.' },
      { id: 'bulk', name: 'Bulk rise', on: [], dur: 3, after: ['mix'], line: 'In a tub on the bench for an hour.' },
      { id: 'shapel', name: 'Shape the loaves', on: ['you'], dur: 1, after: ['bulk'] },
      { id: 'proofl', name: 'Proof the loaves', on: [], dur: 2, after: ['shapel'], line: 'In their tins, on the warm shelf.' },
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
    how: ['Two bakes, one oven', 'A bakery morning is planned backwards from the oven. Proofed dough cannot wait, so each bake has to land on a free oven the moment its proof ends. Anything that slows one proof pushes its bake into the other\'s slot, so the slow one goes first. With new stock, a pro tests it before it goes into a dough: protein shows when you wash the starch out of flour, and water in butter shows when you melt it.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
