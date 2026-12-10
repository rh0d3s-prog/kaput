/* Full jobs: Yard and garden (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the harvest.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: home tomato transplanting: harden seedlings off for about a week, work finished compost into the
  // bed, plant after the last frost (deep, watered in), cage and mulch at planting so later stakes do not cut roots.
  R.add({
    id: 'fj-gd-tomato', shop: 'garden', grade: 4,
    title: 'Plant out the tomato bed',
    story: 'Twelve tomato seedlings from the windowsill go into a new bed this spring. The owner wants a summer of tomatoes, planted early enough to ripen.',
    scene: 'A sunny back yard with a new raised bed and a tiller rented for the job. The seedlings are on the windowsill, ready to go outside. The compost came free from the town pile last week. An old neighbor says the frosts hang on some years.',
    goal: { name: 'Harvest', max: 10 },
    time: { unit: 'day' }, ticks: 13,
    words: { card: 'Planting plan', stock: 'Shed', checks: 'Look and test' },
    lanes: [{ id: 'sky', name: 'The weather' }, { id: 'tiller', name: 'Rented tiller' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'compost', name: 'Town compost', cost: 0, fresh: 45, line: 'A trailer load from the town pile, free.' },
      { id: 'plants', name: 'Tomato seedlings', cost: 0, fresh: 30, line: 'Grown from seed on the windowsill.' }
    ],
    steps: [
      { id: 'frost', name: 'Wait out the frosts', on: ['sky'], dur: 7, line: 'Around here the last frost is usually a week off.' },
      { id: 'harden', name: 'Harden off the seedlings', on: [], dur: 7, line: 'Out in the day, in at night, a little longer each day.' },
      { id: 'till', name: 'Till in the compost', on: ['tiller', 'you'], dur: 1, uses: ['compost'], line: 'You walk the tiller up and down the bed.' },
      { id: 'plant', name: 'Plant the tomatoes', on: ['you'], dur: 1, after: ['till', 'harden'], uses: ['plants'], line: 'Deep, up to the first leaves, and watered in.' },
      { id: 'cage', name: 'Cage and mulch', on: ['you'], dur: 1, after: ['plant'], line: 'A wire cage over each plant, straw on the soil.' }
    ],
    rules: [
      { k: 'first', a: 'frost', b: 'plant', loss: 4, why: 'A frost on new transplants blackens the leaves and sets them back for weeks.' },
      { k: 'gap', a: 'harden', b: 'plant', max: 1, loss: 2, why: 'Seedlings in small pots out in sun and wind dry out twice a day and stall. Once they are hardened, they go in the ground.' },
      { k: 'gap', a: 'plant', b: 'cage', max: 0, loss: 1, why: 'Cages pushed in later cut through the new roots, and bare soil dries out in the sun.' },
      { k: 'by', a: 'cage', t: 11, loss: 2, why: 'Tomatoes need a long summer. Planted later than this, the last of the fruit does not ripen before fall.' }
    ],
    faults: [
      { id: 'hot', name: 'The compost was not finished', k: 'bad', stock: 'compost', loss: 3, why: 'Half-rotted compost is still breaking down. It is hot and full of ammonia, and it burns young roots. Bagged, finished compost would have been fine.' },
      { id: 'snap', name: 'A cold, late spring', k: 'slow', lane: 'sky', add: 2, why: 'The ground was still close to freezing, and the frosts ran two days past the usual date.' }
    ],
    checks: [
      { id: 'look', name: 'Look at the compost', dur: 0, cost: 0, line: 'A glance at the heap by the bed.', reads: { '': 'Dark and crumbly on top.', hot: 'Dark and crumbly on top.' } },
      { id: 'dig', name: 'Dig into the compost', dur: 1, cost: 0, line: 'Dig a foot in with a fork and push a compost thermometer in.', reads: { '': 'Cool, about the same as the air. Smells of earth.', hot: 'Steaming a foot down, and a sharp smell of ammonia.' } },
      { id: 'soil', name: 'Soil thermometer at dawn', on: [], dur: 1, cost: 0, line: 'Leave it in the bed overnight and read it at first light.', reads: { '': 'Cool, but well above freezing.', snap: 'Barely above freezing, frost on the lid.' } }
    ],
    how: ['Hardening off, and the frost date', 'Seedlings grown indoors have soft leaves. A few days of sun and wind toughen them, and then they need to go straight in. So you count back from the day you plant, and that day is set by the last frost. A soil thermometer at dawn tells you more than the calendar. And compost that is still hot is still rotting: it burns roots, so dig in and feel before you use it.']
  });

  // Real procedure: a market-garden bed on drip: flush the drip line after winter, till in compost, direct-sow bush
  // beans and soak them, set out pepper transplants and water them in the same day, before hot dry weather.
  R.add({
    id: 'fj-gd-beans', shop: 'garden', grade: 5,
    title: 'Beans and peppers before the dry spell',
    story: 'A market garden bed: sow the bush beans and set out the pepper plants, all watered in before a hot, dry week starts on day 10.',
    scene: 'A plot on the drip line, with one zone for the whole bed. The bean seed was saved from last year and kept in the barn. The compost is from the farm\'s own pile, turned last month. The drip zone sat all winter. Last week someone sowed a test tray with the seed, in bed soil mixed with a scoop from the pile.',
    goal: { name: 'Harvest', max: 10 },
    time: { unit: 'day' }, ticks: 10,
    words: { card: 'Planting plan', stock: 'Shed', checks: 'Look and test' },
    lanes: [{ id: 'drip', name: 'Drip zone' }, { id: 'tiller', name: 'Walk-behind tiller' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'compost', name: 'Farm compost', cost: 0, fresh: 40, line: 'From the pile behind the barn.' },
      { id: 'seed', name: 'Bean seed', cost: 0, fresh: 9, line: 'Saved from last year, in a jar in the barn.' },
      { id: 'peppers', name: 'Pepper plants', cost: 18, fresh: 20 }
    ],
    steps: [
      { id: 'flush', name: 'Flush the drip line', on: ['drip'], dur: 1, line: 'Open the ends and let the zone run clear.' },
      { id: 'dig', name: 'Till compost into the bed', on: ['tiller', 'you'], dur: 2, uses: ['compost'], line: 'You walk the tiller up and down the bed.' },
      { id: 'sow', name: 'Sow the beans', on: ['you'], dur: 1, after: ['dig'], uses: ['seed'] },
      { id: 'soak', name: 'Soak the bean rows', on: ['drip'], dur: 2, after: ['sow', 'flush'], line: 'A long, slow soak so the seed takes up water.' },
      { id: 'plant', name: 'Set out the peppers', on: ['you'], dur: 1, after: ['dig'], uses: ['peppers'] },
      { id: 'wet', name: 'Water in the peppers', on: ['drip'], dur: 1, after: ['plant', 'flush'] }
    ],
    rules: [
      { k: 'gap', a: 'sow', b: 'soak', max: 0, loss: 2, why: 'Bean seed in dry soil takes up the first dew, starts to sprout and dries out. It needs a full soak the day it is sown.' },
      { k: 'gap', a: 'plant', b: 'wet', max: 0, loss: 2, why: 'Transplants lose their fine roots in dry soil within a day; they wilt and stall for weeks.' },
      { k: 'by', a: 'soak', t: 9, loss: 3, why: 'From day 10 it is hot and dry for a week. Beans not sown and soaked before it mostly fail.' },
      { k: 'by', a: 'wet', t: 9, loss: 2, why: 'Peppers set out in the heat wave scorch before their roots take hold.' }
    ],
    faults: [
      { id: 'hot', name: 'The compost pile was still hot', k: 'bad', stock: 'compost', loss: 3, why: 'The pile had not finished breaking down. Hot compost is full of ammonia and burns seed and roots. Bagged compost would have been fine.' },
      { id: 'old', name: 'The bean seed had gone weak', k: 'bad', stock: 'seed', loss: 3, why: 'The jar sat in a damp, warm barn. Seed kept warm and damp loses its life: few beans come up.' },
      { id: 'clog', name: 'The drip filter was clogged', k: 'slow', lane: 'drip', add: 1, why: 'A winter of sitting left silt in the screen filter. The zone gives half its flow, so every watering takes longer.' }
    ],
    cases: [[], ['hot'], ['old'], ['clog'], ['clog', 'hot'], ['clog', 'old']],
    checks: [
      { id: 'tray', name: 'Look at the test tray', dur: 0, cost: 0, line: 'Ten beans sown last week in bed soil mixed with the compost.', reads: { '': 'Nine of ten are up, green and strong.', hot: 'Three of ten are up, yellow and weak.', old: 'Three of ten are up, yellow and weak.' } },
      { id: 'pile', name: 'Dig into the pile', dur: 1, cost: 0, line: 'A fork a foot into the heap and a compost thermometer.', reads: { '': 'Cool and earthy all the way in.', hot: 'Steaming a foot down, with a sharp smell of ammonia.' } }
    ],
    how: ['One zone, two jobs', 'A drip zone waters one thing at a time, and both the sown beans and the new peppers need it the day they go in. So the order of the hand work is set by the water: whatever goes in, the zone must be free for it. A clogged filter makes every watering longer and changes that order. A test tray tells you something in the bed is wrong, but not what: hot compost and weak seed both give a thin, yellow tray.']
  });

  // Master class. Real case (docs/research/master-class/food-garden.md, Gardening G2, with G1's clean soil test):
  // tomatoes and beans twisted and cupped like a virus after manure went on the bed. A long-lasting weedkiller sprayed
  // on hay passes through the animal and survives composting; tomatoes react at a few parts per billion, below what a
  // soil test finds, and it sits patchy, so the notes say to take at least 20 samples from deep in the pile. Straw and
  // hay carry it too; the notes say it looks like disease or spray drift (here lawn drift and curly top virus). The test is a bioassay: beans in pots of the suspect
  // soil beside pots of clean mix, read after 2 to 3 weeks (tomatoes 5 to 7).
  R.add({
    id: 'fj-gd-curl', shop: 'garden', grade: 6,
    title: 'Tomatoes that came up twisted',
    story: 'Tomato and bean leaves came up cupped and twisted, stems bent. The soil test came back clean. Last fall the bed got horse manure from a farm; this spring, straw on top.',
    scene: 'A raised vegetable bed beside a fence. Next door the lawn gets sprayed for dandelions each spring, and a sugar beet field lies across the road. The extension soil test is on the table: calcium, pH and nutrients all in range, nothing flagged. You have pots, clean potting mix, bean seed and a sunny greenhouse bench. New tomato plants must go in by week 8 to ripen before frost.',
    goal: { name: 'Harvest', max: 10 },
    time: { unit: 'week' }, ticks: 10,
    words: { card: 'Planting plan', stock: 'Shed', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'bench', name: 'Greenhouse bench' }],
    conds: [{ id: 'deep', name: 'Soil from a spade deep' }],
    stock: [],
    steps: [
      { id: 'dig', name: 'Dig out the manured soil', on: ['you'], dur: 3, opt: true, cost: 260, line: 'The straw raked aside, a spade deep of soil hauled away, a wait for the soil delivery, the bed refilled and the straw laid back.' },
      { id: 'rake', name: 'Strip straw and top soil', on: ['you'], dur: 1, opt: true, cost: 40, line: 'Bag the straw and the top two inches under it for the tip, top up with clean mix and mulch with bought wood chips.' },
      { id: 'screen', name: 'Screen the fence', on: ['you'], dur: 2, opt: true, cost: 60, line: 'A cloth screen along the fence, and a word next door about spraying on still days.' },
      { id: 'net', name: 'Net the new plants', on: ['you'], dur: 2, opt: true, cost: 150, line: 'Hoops and fine insect netting over the whole bed, so the new plants are kept from the bugs.' },
      { id: 'back', name: 'Replant the tomatoes', on: ['you'], dur: 1, line: 'New plants into the bed, watered in. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 8, loss: 3, why: 'Tomatoes planted after week 8 do not ripen before the first frost.' }
    ],
    faults: [
      { id: 'manure', name: 'Weedkiller in the dug-in manure', k: 'cause', when: ['deep'], tries: 2, fix: ['dig'], loss: 8,
        why: 'Hay sprayed with a long-lasting weedkiller passes through the horse and survives composting. A few parts per billion twist tomatoes. It sits a spade deep, in patches. Until that soil is out, new plants twist too.' },
      { id: 'straw', name: 'Weedkiller in the straw mulch', k: 'cause', fix: ['rake'], loss: 8,
        why: 'Straw from a sprayed field carries the same weedkiller, and rain washes it into the top of the bed. Until the straw is off, new plants twist too.' },
      { id: 'drift', name: 'Spray drifting from next door', k: 'cause', fix: ['screen'], loss: 8,
        why: 'Lawn weedkiller drifts on warm, breezy days and twists tomato leaves just the same. Nothing in the soil shows it. Until it is screened, the new plants twist too.' },
      { id: 'virus', name: 'A virus carried by leafhoppers', k: 'cause', fix: ['net'], loss: 8,
        why: 'Curly top virus rides in tiny leafhoppers from beet fields. It rolls and twists tomato and bean leaves much like weedkiller does, and the soil is clean. Unless the new plants are netted, they catch it too.' }
    ],
    cases: [['manure'], ['straw'], ['drift'], ['virus']],
    checks: [
      { id: 'top', name: 'Bean test: topsoil in pots', on: ['bench'], dur: 2, cost: 6, again: 2, line: 'Beans in the bed\'s top inches beside clean mix, two weeks.',
        reads: { '': 'Beans in bed soil and in clean mix look the same: flat green leaves.', straw: 'Beans in bed soil come up cupped and twisted. The clean-mix pots are fine.' } },
      { id: 'deep', name: 'Bean test: cores a spade deep', on: ['bench'], dur: 2, cost: 8, again: 2, adds: ['deep'], line: 'Twenty deep cores, mixed and potted with beans.',
        reads: { '': 'Beans in bed soil and in clean mix look the same: flat green leaves.', manure: 'Beans in bed soil come up cupped and twisted. The clean-mix pots are fine.', straw: 'Beans in bed soil come up cupped and twisted. The clean-mix pots are fine.' } },
      { id: 'fence', name: 'Clean-mix pots by the fence', on: [], dur: 2, cost: 4, line: 'Beans in clean mix, out by the fence for two weeks.',
        reads: { '': 'The beans come up flat and green.', drift: 'The beans come up cupped and twisted, though the mix is clean.' } },
      { id: 'clinic', name: 'Send leaves to the plant clinic', on: [], dur: 3, cost: 90, line: 'Twisted leaves posted to the university plant clinic for a virus test. Three weeks and a fee.',
        reads: { '': 'No virus found in the leaves.', virus: 'Curly top virus found in the leaves.' } }
    ],
    how: ['Why a clean soil test proves nothing here', 'Some weedkillers used on hay last for years and twist tomatoes at a few parts per billion, far below what a soil test looks for. They travel in manure, compost and straw, and lawn spray drift and the curly top virus give the same leaves. The test is a bean test: beans in pots of the suspect soil beside pots of clean mix. The weedkiller sits in patches, so take many cores from deep down, and do not trust one clean set.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
