/* Full jobs: Yard and garden (grades 4 to 6; docs/design-full-jobs.md, engine src/run.js). Judged on the harvest.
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

  // Real procedure: planting a container shade tree: find the flare where the trunk meets the roots and keep it at grade,
  // dig wide and no deeper than the root ball, soak a dry ball first, backfill with the soil that came out, water in,
  // mulch in a ring that stays off the trunk. Roots that circle the pot go on circling in the ground.
  R.add({
    id: 'fj-gd-tree', shop: 'garden', grade: 4,
    title: 'A shade tree by lunchtime',
    story: 'A twelve-foot maple in a pot goes into the front yard today. The family wants shade on the porch, and a tree that outlives them.',
    scene: 'The tree came from the end of a nursery row, marked down, and rode here in the sun. The utility marks are painted and the spot is clear of them. A small digger is rented until 11:30. You have a helper with a strong back, one garden hose, and a truckload of wood chips. The lawn is dry and nobody has dug in it since the house was built.',
    goal: { name: 'Harvest', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 14,
    words: { card: 'Planting plan', stock: 'Shed', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'You' }, { id: 'help', name: 'Your helper' }, { id: 'digger', name: 'Rented digger' }, { id: 'hose', name: 'Garden hose' }],
    stock: [
      { id: 'tree', name: 'The maple', cost: 90, fresh: 160, line: 'Marked down, from the end of the row. The nursery can send another one over this morning.' }
    ],
    steps: [
      { id: 'dig', name: 'Dig the hole', on: ['digger', 'you'], dur: 2, line: 'Three times as wide as the pot, and no deeper than the roots.' },
      { id: 'soak', name: 'Soak the pot', on: ['hose'], dur: 1, line: 'A slow trickle until the water runs out of the bottom.' },
      { id: 'flare', name: 'Pot off, trunk cleared', on: ['help'], dur: 1, after: ['soak'], line: 'The pot comes off, and the top soil is brushed away to where the trunk widens into roots.' },
      { id: 'set', name: 'Set the tree', on: ['you', 'help'], dur: 1, after: ['dig', 'flare'], uses: ['tree'], line: 'Straight, with the wide part of the trunk just above the lawn.' },
      { id: 'fill', name: 'Fill in around it', on: ['help'], dur: 1, after: ['set'], line: 'With the same soil that came out.' },
      { id: 'water', name: 'Water it in', on: ['hose'], dur: 2, after: ['fill'], line: 'Slowly, so it settles the soil around the roots.' },
      { id: 'chips', name: 'Spread the wood chips', on: ['help'], dur: 1, after: ['water'], line: 'A wide ring, three inches deep, kept off the trunk.' }
    ],
    rules: [
      { k: 'gap', a: 'flare', b: 'set', max: 0, loss: 3, why: 'Out of the pot, the fine roots on the outside dry out in minutes of sun and wind. They are the ones that drink.' },
      { k: 'gap', a: 'fill', b: 'water', max: 0, loss: 2, why: 'Loose fill leaves pockets of air around the roots. Water closes them, and it has to come before they dry.' },
      { k: 'by', a: 'dig', t: 7, loss: 2, why: 'The digger goes back at 11:30. After that it is shovels, and the hole ends up too narrow.' },
      { k: 'by', a: 'chips', t: 11, loss: 2, why: 'By 1:30 the sun is full on the front yard. A tree that is not watered and mulched by then loses its leaves.' }
    ],
    faults: [
      { id: 'ring', name: 'Roots wound around the pot', k: 'bad', stock: 'tree', loss: 5, why: 'The tree sat in its pot for years, and thick roots went around and around the wall. In the ground they keep circling, and as they thicken they choke the trunk. It looks fine for years, then it fails. A few thin ones can be cut; this was a solid ring.' },
      { id: 'clay', name: 'Hard clay under the lawn', k: 'slow', lane: 'digger', add: 1, why: 'Under four inches of good soil lay clay packed down by the trucks that built the house. The digger only scraped at it, and the sides had to be roughed up so roots can get in.' },
      { id: 'dry', name: 'The root ball had dried right out', k: 'slow', lane: 'hose', add: 1, why: 'Potting mix that dries out completely sheds water. The first trickle ran down between the soil and the pot and out of the bottom, so every soak had to go slower.' }
    ],
    checks: [
      { id: 'shake', name: 'Shake the trunk', dur: 0, cost: 0, line: 'A hand at chest height, back and forth.', reads: { '': 'Firm. Trunk and pot move as one.', ring: 'Firm. Trunk and pot move as one.' } },
      { id: 'slide', name: 'Slide the pot down', on: ['you', 'help'], dur: 1, cost: 0, line: 'Tip it, ease the pot halfway off, look, and slide it back on.', reads: { '': 'Pencil-thin roots, pointing out and down. Soil shows between them.', ring: 'Roots as thick as a thumb run right around the wall, three times. Hardly any soil shows.' } },
      { id: 'rod', name: 'Push a steel rod in', dur: 0, cost: 0, line: 'Where the hole will go, leaning on it with your weight.', reads: { '': 'It goes in two feet.', clay: 'It goes in four inches and stops dead.' } },
      { id: 'lift', name: 'Tip the pot to feel its weight', dur: 0, cost: 0, line: 'One hand on the rim.', reads: { '': 'Too heavy to tip with one hand.', dry: 'One hand tips it easily.' } }
    ],
    how: ['The part of a tree you are buying', 'A young tree is mostly its roots, and they are the one part the nursery row does not show. Roots that have met the wall of a pot turn and follow it, and they keep that shape in the ground. A firm trunk says nothing about it, so slide the pot down before you plant. Then count back from the hole. The roots come out of the pot only when the hole is ready, so hard digging means a later soak, and dry soil means an earlier one.']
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

  // Real procedure: the first freeze: water the beds in the afternoon (damp soil holds and gives back more heat), carry
  // pots in, cover before sunset so the day's heat is trapped, pin the covers to the ground, heat a tunnel if there is a
  // heater made for it, and drain the hose and spigot. A propane bottle is checked by weight against the empty weight
  // stamped on its collar (about 17 pounds for the common 20-pound size).
  R.add({
    id: 'fj-gd-frost', shop: 'garden', grade: 5,
    title: 'First freeze, tonight',
    story: 'The forecast says 26 degrees by dawn, two weeks early. The late peppers and lettuce in the long tunnel need one more week to make the last market.',
    scene: 'It is 1:30 in the afternoon and still mild. The tunnel is hoops over two beds, with plant covers that go over them and a small propane heater made for greenhouses, which shuts itself off if it tips or the air gets poor. You tried the whole thing out last night, when it was only cool, with a thermometer inside that remembers its lowest. The covers are in their fourth season. The propane bottle is whatever was under the grill. The hose runs off the house well.',
    goal: { name: 'Harvest', max: 10 },
    time: { step: 30, unit: 'min', start: 810 }, ticks: 13,
    words: { card: 'Evening plan', stock: 'Shed', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'You' }, { id: 'help', name: 'Your neighbor' }, { id: 'hose', name: 'The hose' }],
    stock: [
      { id: 'covers', name: 'Plant covers', cost: 0, fresh: 70, line: 'Four seasons old. The farm store has a new roll.' },
      { id: 'gas', name: 'Propane bottle', cost: 0, fresh: 22, line: 'From under the grill. The gas station swaps them.' }
    ],
    steps: [
      { id: 'water', name: 'Soak the beds', on: ['hose'], dur: 2, line: 'Damp soil holds more of the day\'s heat and gives it back at night.' },
      { id: 'jugs', name: 'Fill the water jugs', on: ['hose', 'you'], dur: 1, line: 'Twenty jugs along the beds. They give back heat too.' },
      { id: 'drain', name: 'Drain hose and spigot', on: ['hose', 'help'], dur: 1, after: ['water', 'jugs'], line: 'Off at the house, and the hose emptied, so nothing splits tonight.' },
      { id: 'pots', name: 'Carry in the pots', on: ['help'], dur: 2, line: 'Herbs and a lemon tree, into the garage.' },
      { id: 'pick', name: 'Pick what is ripe', on: ['you'], dur: 2, line: 'Anything ready comes in now.' },
      { id: 'cover', name: 'Pull the covers on', on: ['you', 'help'], dur: 1, after: ['water', 'jugs', 'pick'], uses: ['covers'], line: 'Over the hoops and down to the ground on both sides.' },
      { id: 'pin', name: 'Pin down the sides', on: ['help'], dur: 1, after: ['cover'], line: 'Boards and bricks all the way around.' },
      { id: 'heat', name: 'Light the heater', on: ['you'], dur: 1, after: ['cover'], uses: ['gas'], line: 'On its stand, clear of the covers. The bottle stays outside, and the end flap stays open a hand for air.' }
    ],
    rules: [
      { k: 'by', a: 'cover', t: 8, loss: 4, why: 'The sun is down by 5:30. Covers trap the heat that is in the soil, and once the sun is gone a clear sky starts taking it.' },
      { k: 'gap', a: 'water', b: 'cover', max: 1, loss: 2, why: 'Wet soil left open to the wind dries, and drying cools it. The soak helps only if the covers follow soon after it.' },
      { k: 'gap', a: 'cover', b: 'pin', max: 0, loss: 2, why: 'A cover that is open at the sides lets the warm air out underneath, and the evening wind takes it off the hoops.' },
      { k: 'gap', a: 'cover', b: 'heat', max: 1, loss: 2, why: 'The heater holds the warmth that the covers have caught. Lit late, it has to make all of it from nothing.' },
      { k: 'by', a: 'drain', t: 9, loss: 2, why: 'It is dark at 6, and a hose left full splits the spigot by morning.' }
    ],
    faults: [
      { id: 'thin', name: 'The covers had worn too thin', k: 'bad', stock: 'covers', loss: 4, why: 'Sun breaks plant cloth down. After four seasons it was more holes than cloth, and the heat went straight through it.' },
      { id: 'empty', name: 'The bottle was nearly empty', k: 'bad', stock: 'gas', loss: 4, why: 'It had a summer of cookouts behind it. The heater lit and burned well, then went out before midnight, hours ahead of the coldest part of the night.' },
      { id: 'well', name: 'The well was running slow', k: 'slow', lane: 'hose', add: 1, why: 'After a dry fall the well gave half its usual flow, so everything done with the hose took longer.' }
    ],
    cases: [[], ['thin'], ['empty'], ['well'], ['well', 'thin'], ['well', 'empty']],
    checks: [
      { id: 'trial', name: 'Read last night\'s lowest', dur: 0, cost: 0, line: 'Two thermometers: one in the tunnel, one on the fence.', reads: { '': 'Lowest in the tunnel 48. Lowest on the fence 37.', thin: 'Lowest in the tunnel 39. Lowest on the fence 37.', empty: 'Lowest in the tunnel 39. Lowest on the fence 37.' } },
      { id: 'weigh', name: 'Weigh the bottle', on: ['you'], dur: 1, cost: 0, line: 'On the bathroom scale, next to the empty weight stamped on its collar.', reads: { '': 'The scale says 33 pounds. The collar says 17.', empty: 'The scale says 18 pounds. The collar says 17.' } },
      { id: 'bucket', name: 'Time a bucket at the spigot', dur: 0, cost: 0, line: 'One five-gallon bucket and a watch.', reads: { '': 'Full in 45 seconds.', well: 'Full in a minute and a half.' } }
    ],
    how: ['Keep the heat you already have', 'On a clear night the soil is the heater. It soaked up sun all day, and covers put on before sunset keep that warmth around the plants. So plan the evening backward from sunset, with the soak just before the covers. When the well is slow, the jugs get filled first. Last night\'s trial showed that the tunnel lost its heat, but thin cloth and an empty bottle leave the same low number. A scale splits them in minutes, since a bottle weighs little more than its stamp when the gas is gone.']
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
      { id: 'rake', name: 'Strip straw and top soil', on: ['you'], dur: 1, opt: true, cost: 40, line: 'Bag the straw and the top two inches under it for the dump, top up with clean mix and mulch with bought wood chips.' },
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
      { id: 'clinic', name: 'Send leaves to the plant clinic', on: [], dur: 3, cost: 90, line: 'Twisted leaves mailed to the university plant clinic for a virus test. Three weeks and a fee.',
        reads: { '': 'No virus found in the leaves.', virus: 'Curly top virus found in the leaves.' } }
    ],
    how: ['Why a clean soil test proves nothing here', 'Some weedkillers used on hay last for years and twist tomatoes at a few parts per billion, far below what a soil test looks for. They travel in manure, compost and straw, and lawn spray drift and the curly top virus give the same leaves. The test is a bean test: beans in pots of the suspect soil beside pots of clean mix. The weedkiller sits in patches, so take many cores from deep down, and do not trust one clean set.']
  });

  // Master class. Real case (docs/research/master-class/food-garden.md, Gardening G3): after spring rains one zone ran
  // about 30 seconds, stopped and came back, while the timer showed it running. The thread never confirmed the cause.
  // The notes' trap is used: a nicked wire or a poor splice can work for months, fail only when the soil is wet, and
  // read normal on a meter at rest. Moving the zone to a known-good terminal shows whether the trouble follows the wire.
  // The other two causes (a coil that lets water in, a tired timer output) are the notes' other candidates.
  R.add({
    id: 'fj-gd-zone', shop: 'garden', grade: 6,
    title: 'The zone that quits after rain',
    story: 'One flowerbed zone waters for half a minute, quits, and starts again. It began with the spring rains. The timer says it is running the whole time.',
    scene: 'Six zones on one timer in the garage, and five of them never miss. The owner has filmed the sixth one doing it, always on a wet day. It has been dry for a week and this morning you ran it for two minutes without a hitch. Its wire runs a hundred feet under the lawn, with a joint somewhere along it, to a valve in a box in the lowest corner of the yard. The valve was replaced last summer. The flowers have until tonight before three hot days.',
    goal: { name: 'Harvest', max: 10 },
    time: { step: 60, unit: 'min', start: 480 }, ticks: 12,
    words: { card: 'Work plan', stock: 'Shed', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'You' }, { id: 'zone', name: 'The flowerbed zone' }],
    conds: [{ id: 'wet', name: 'Ground soaked' }],
    stock: [],
    steps: [
      { id: 'joint', name: 'Dig up and remake the joint', on: ['you'], dur: 2, opt: true, cost: 170, line: 'Trace the wire, dig to the joint, and remake it with gel-filled connectors.' },
      { id: 'coil', name: 'Put a new coil on the valve', on: ['you'], dur: 2, opt: true, cost: 150, line: 'Bail out the valve box, screw a new coil on, and raise its connections out of the water.' },
      { id: 'timer', name: 'Replace the timer', on: ['you'], dur: 2, opt: true, cost: 360, line: 'A new six-zone timer, with every program set up again.' },
      { id: 'back', name: 'Set the program, hand back', on: ['you', 'zone'], dur: 1, line: 'The evening watering goes back on. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 9, loss: 2, why: 'The evening watering starts at 5. Miss it, and the bed goes into three hot days dry.' }
    ],
    faults: [
      { id: 'splice', name: 'Water in the buried joint', k: 'cause', when: ['wet'], tries: 2, fix: ['joint'], loss: 8,
        why: 'The joint had been twisted together and taped. In wet ground, water creeps under the tape and lets the power bleed off into the soil, so the valve drops out. When the ground dries, the joint works again, and the meter sees nothing.' },
      { id: 'coil', name: 'A coil that lets water in', k: 'cause', when: ['wet'], tries: 2, fix: ['coil'], loss: 8,
        why: 'The coil on the valve has a hairline crack in its shell. When rain fills the box, water gets in, the coil warms up and lets go. Dry, it measures like a new one. It was new last summer, which is why nobody looked at it.' },
      { id: 'output', name: 'A tired output in the timer', k: 'cause', fix: ['timer'], loss: 8,
        why: 'The part in the timer that switches this one zone cuts out once it has been on for a few minutes and is warm. The screen shows what the timer wants and not what it sends. Damp air in the garage made it worse, so it looked like the rain.' }
    ],
    cases: [['splice'], ['coil'], ['output']],
    checks: [
      { id: 'ohms', name: 'Measure the zone at the timer', on: ['you'], dur: 1, cost: 0, line: 'A meter across this zone\'s two wires, with everything switched off.',
        reads: { '': '38 ohms, steady. The other five zones read 36 to 41.', output: '38 ohms, steady. The other five zones read 36 to 41.' } },
      { id: 'soak', name: 'Soak the yard and run it', on: ['you', 'zone'], dur: 1, cost: 10, again: 3, adds: ['wet'], line: 'A hose on the whole run and into the valve box, then the zone on its own terminal for ten minutes.',
        reads: { '': 'It waters for the whole ten minutes.', splice: 'A few minutes in it starts to quit: half a minute on, then off, then on.', coil: 'A few minutes in it starts to quit: half a minute on, then off, then on.', output: 'A few minutes in it starts to quit: half a minute on, then off, then on.' } },
      { id: 'swap', name: 'Trade terminals with zone 2', on: ['you', 'zone'], dur: 1, cost: 0, line: 'Zone 2\'s wire on this terminal and this wire on zone 2\'s. No water on the ground.',
        reads: { '': 'Both zones water for the whole ten minutes.', output: 'The flowerbeds run on. A few minutes in, zone 2 starts to quit: half a minute on, then off, then on.' } },
      { id: 'over', name: 'New wire laid over the grass', on: ['you', 'zone'], dur: 1, cost: 15, again: 3, adds: ['wet'], line: 'The box flooded with the hose, and a loose pair of wires from zone 2\'s terminal straight to the valve, so nothing in the ground is used.',
        reads: { '': 'It waters for the whole ten minutes.', coil: 'A few minutes in it starts to quit: half a minute on, then off, then on.' } }
    ],
    how: ['Make it rain, then take out one piece at a time', 'A fault that needs wet ground hides on a dry day. The meter was right that morning: the wire and the coil really were good, dry. So bring the conditions back before you test, and do not trust one clean run. Then take pieces out. Another terminal leaves out the timer. A wire over the grass leaves out everything buried. If it still quits with both of those out of the way, only the valve is left.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
