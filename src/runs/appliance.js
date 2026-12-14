/* Full jobs: Appliance repair (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the customer:
   right first time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a dishwasher replacement: water and power off, pull the old unit, set and connect the new one,
  // run the sink hot first, watch the first fill for leaks, a test cycle, then level and fit the kick plate.
  R.add({
    id: 'fj-ap-dish', shop: 'appliance', grade: 4,
    title: 'Dishwasher swap before lunch',
    story: 'Take out a dead dishwasher, put in the new one the customer bought, and prove it with a test cycle. Guests come at noon and the kitchen must be clear.',
    scene: 'A galley kitchen in an old house. The supply line is from the loose bin in the van, not a sealed bag. The city dug up the street main last week, and the customer has a pot of coffee on for you.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 20, unit: 'min', start: 440 }, ticks: 14,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'dw', name: 'New dishwasher' }, { id: 'water', name: 'Water supply' }],
    stock: [
      { id: 'line', name: 'Braided supply line', cost: 12, fresh: 15, line: 'From the loose bin in the van.' }
    ],
    steps: [
      { id: 'off', name: 'Shut off water and power', on: ['you'], dur: 1, opt: true, line: 'The valve under the sink and the breaker, then a tester on the wires.' },
      { id: 'pull', name: 'Pull out the old one', on: ['you'], dur: 2, line: 'Unscrew it from the counter, unhook it, slide it out.' },
      { id: 'haul', name: 'Haul the old one out', on: ['you'], dur: 1, after: ['pull'], line: 'On the dolly, out to the van.' },
      { id: 'lift', name: 'Set the new one in', on: ['you', 'dw'], dur: 1, after: ['pull'], line: 'Slid in, leveled and screwed to the counter, the hoses fed through.' },
      { id: 'hook', name: 'Connect water, drain, power', on: ['you', 'dw'], dur: 2, after: ['lift'], uses: ['line'], line: 'The supply line, the drain hose to the sink, the wires in the box.' },
      { id: 'hot', name: 'Run the sink tap until hot', on: ['you'], dur: 1, line: 'Draws the cold water out of the pipe.' },
      { id: 'fill', name: 'Start the first fill', on: ['dw', 'water'], dur: 1, after: ['hook', 'hot'], line: 'Valve and breaker back on. It fills while you get down on the floor.' },
      { id: 'drip', name: 'Look under it for drips', on: ['you'], dur: 1, after: ['fill'], line: 'A flashlight on every fitting while the water is in it.' },
      { id: 'cycle', name: 'Let the test cycle run', on: ['dw', 'water'], dur: 2, after: ['drip'], line: 'A quick wash and drain. It looks after itself.' },
      { id: 'trim', name: 'Put in the kick plate', on: ['you'], dur: 1, after: ['cycle'], line: 'A last wipe of the floor under it, then the plate on.' }
    ],
    rules: [
      { k: 'first', a: 'off', b: 'pull', loss: 3, why: 'The old one is plumbed to the hot line and wired to the house. Pull it with both on, and it sprays hot water and leaves a live wire bare.' },
      { k: 'gap', a: 'hot', b: 'fill', max: 0, loss: 2, why: 'The first fill draws from the pipe under the sink. Run the tap just before, or the machine fills cold and the test cycle runs long and dirty.' },
      { k: 'gap', a: 'fill', b: 'drip', max: 0, loss: 3, why: 'A weeping fitting shows in the first minutes of a fill. Look later and the water has soaked into the floor where you cannot see it.' },
      { k: 'by', a: 'trim', t: 14, loss: 3, why: 'The guests come at noon, and the customer wants the kitchen clear.' }
    ],
    faults: [
      { id: 'crack', name: 'The supply line had a cracked nut', k: 'bad', stock: 'line', loss: 5, why: 'A hairline crack in a nut holds through one cold fill and opens over days of hot cycles. It drips behind the kick plate for weeks and softens the floor: the customer calls back.' },
      { id: 'lowp', name: 'The house water pressure was low', k: 'slow', lane: 'water', add: 1, why: 'A street valve left half shut after the work on the main lets water in slowly, so the fill and the whole cycle take longer.' }
    ],
    checks: [
      { id: 'look', name: 'Look the line over', dur: 0, cost: 0, line: 'Turn it in the light.', reads: { '': 'Braid tight, nuts clean and shiny.', crack: 'Braid tight, nuts clean and shiny.' } },
      { id: 'bucket', name: 'Pressure-test the line', on: ['you'], dur: 1, cost: 0, line: 'On the sink tap, into a bucket, the far end capped.', reads: { '': 'Dry at both nuts after a full minute.', crack: 'A bead of water grows at one nut.' } },
      { id: 'tap', name: 'Open the kitchen tap full', dur: 0, cost: 0, line: 'Cold, full on, into the sink.', reads: { '': 'A hard, steady stream.', lowp: 'A thin stream that surges and sags.' } }
    ],
    how: ['Why you watch the first fill', 'A dishwasher fitting holds water only while the machine is filling or draining. Most leaks on a new install are at the supply nut or the drain clamp, and they show in the first fill. Later the water runs along the floor under the machine and soaks in, and the first sign is a soft floor weeks later. A line from a loose bin may have been dropped or overtightened before; pressure-test it before it goes in.']
  });

  // Real procedure: a glow-bar igniter in a gas oven: gas and power off, the oven let cool, floor out, igniter swapped,
  // the burner ports brushed, the joint soaped with the gas on, then the first light watched and the rack temperature read.
  // The igniter is in series with the gas valve: too few amps through it and the valve opens late or not at all.
  R.add({
    id: 'fj-ap-oven', shop: 'appliance', grade: 4,
    title: 'Gas oven before the bake sale',
    story: 'The oven takes an hour to get hot, if it lights at all. Put in a new igniter and prove it on the rack. Forty pies go in at 1:00.',
    scene: 'A church hall kitchen, with pies lined up on every flat surface. The oven is still hot from a failed first batch. The old igniter glowed, so the last man left it alone. The new one is a universal kind with no name on the bag. The oven door has been leaned on by a lot of children over the years.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 585 }, ticks: 15,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'oven', name: 'Oven' }],
    stock: [
      { id: 'ign', name: 'Universal igniter', cost: 28, fresh: 65, line: 'No name on the bag. The one made for this oven costs more.' }
    ],
    steps: [
      { id: 'off', name: 'Shut off gas and power', on: ['you'], dur: 1, opt: true, line: 'The valve behind the range, then the plug.' },
      { id: 'cool', name: 'Oven cools, door open', on: [], dur: 2, line: 'It looks after itself.' },
      { id: 'floor', name: 'Lift out racks and floor', on: ['you'], dur: 1, after: ['cool'], line: 'Two screws at the back, then the steel floor lifts out.' },
      { id: 'swap', name: 'Put in the new igniter', on: ['you'], dur: 2, after: ['floor'], uses: ['ign'], line: 'Two screws and a plug. Hold it by the base: the bar is brittle.' },
      { id: 'ports', name: 'Brush the burner ports', on: ['you'], dur: 1, after: ['floor'], line: 'A dry brush along the row of holes, on the bench.' },
      { id: 'soap', name: 'Gas on, soap the joint', on: ['you'], dur: 1, after: ['swap', 'ports'], line: 'Soapy water on every joint you moved, watching for bubbles.' },
      { id: 'light', name: 'Watch it light', on: ['you', 'oven'], dur: 1, after: ['soap'], line: 'On your knees with a flashlight until the whole burner is blue.' },
      { id: 'heat', name: 'Let it heat to 375', on: ['oven'], dur: 2, after: ['light'], line: 'It looks after itself.' },
      { id: 'foot', name: 'Screw down the floor bracket', on: ['you'], dur: 2, line: 'The steel foot that keeps a range from tipping. This one was never put in.' },
      { id: 'rack', name: 'Read the middle rack', on: ['you'], dur: 1, after: ['heat', 'foot'], line: 'Your own thermometer, through one full cut-out and relight.' }
    ],
    rules: [
      { k: 'first', a: 'off', b: 'floor', loss: 3, why: 'The igniter runs on house current and sits over an open burner. Work on it live and you risk a shock and a room full of gas.' },
      { k: 'gap', a: 'soap', b: 'light', max: 0, loss: 2, why: 'You soap the joint to know it is tight now. Leave it an hour in a busy kitchen, with the range being leaned on, and you are trusting an old test.' },
      { k: 'gap', a: 'heat', b: 'rack', max: 0, loss: 2, why: 'The cooks load it the minute it looks hot. Read the rack as it first reaches heat, or the pies go in on a guess.' },
      { k: 'by', a: 'rack', t: 13, loss: 3, why: 'Forty pies go in at 1:00, and the sale opens at 3:00.' }
    ],
    faults: [
      { id: 'amps', name: 'The new igniter drew too few amps', k: 'bad', stock: 'ign', loss: 5, why: 'The gas valve opens only when enough current flows through the igniter. This one glows and looks right, but the valve opens late, and after a few weeks not at all.' },
      { id: 'door', name: 'The oven door did not seal', k: 'slow', lane: 'oven', add: 1, why: 'Years of leaning had sprung the hinges. The top of the door stood half an inch off and let the heat out, so the oven took longer to light and longer to heat.' }
    ],
    checks: [
      { id: 'glow', name: 'Plug it in and watch it glow', dur: 0, cost: 0, line: 'On the bench, on a test cord.', reads: { '': 'Bright orange in half a minute.', amps: 'Bright orange in half a minute.' } },
      { id: 'clamp', name: 'Clamp a meter on its lead', on: ['you'], dur: 1, cost: 0, line: 'The test cord again, two minutes, with the number on the gas valve beside it.', reads: { '': '3.4 amps. The valve is stamped 3.2 to 3.6.', amps: '2.5 amps. The valve is stamped 3.2 to 3.6.' } },
      { id: 'paper', name: 'Shut the door on a dollar', dur: 0, cost: 0, line: 'At each corner, then pull the bill out.', reads: { '': 'It drags at all four corners.', door: 'It slides out free at the top two corners.' } }
    ],
    how: ['Why a glowing igniter can still be the problem', 'In many gas ovens the igniter has two jobs. It lights the gas, and it also decides when there is gas. It sits in line with the safety valve, and the valve opens only when enough current flows through both. As an igniter ages it still glows, but it passes less current, so the valve opens late or not at all. Your eyes cannot see amps. Clamp a meter on the lead and compare it with the number on the valve.']
  });

  // Real procedure: a washer drain pump swap and a dryer thermal fuse swap with a vent cleaning, each proved under load:
  // the pump watched at the drain-out of a spin, the dryer's exhaust read at the outside hood on high heat.
  R.add({
    id: 'fj-ap-laundry', shop: 'appliance', grade: 5,
    title: 'Washer and dryer in one visit',
    story: 'The washer will not drain and the dryer tumbles cold. Put in a new drain pump and a new thermal fuse, prove both machines, and be out by 11:45.',
    scene: 'A basement laundry. The pump and the fuse came from the parts counter this morning in a plain box and a plain bag. The dryer vent runs twenty feet to the outside wall. The customer says the washer has always been slow to fill.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 540 }, ticks: 11,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'washer', name: 'Washer' }, { id: 'dryer', name: 'Dryer' }],
    stock: [
      { id: 'pump', name: 'Drain pump', cost: 45, fresh: 60, line: 'From the counter, in a plain box.' },
      { id: 'fuse', name: 'Thermal fuse', cost: 8, fresh: 12, line: 'From the counter, in a plain bag.' }
    ],
    steps: [
      { id: 'pump', name: 'Put in the new drain pump', on: ['you'], dur: 2, uses: ['pump'], line: 'Front panel off, old pump out, new one in.' },
      { id: 'wash', name: 'Run a wash and spin', on: ['washer'], dur: 3, after: ['pump'], line: 'A short cycle with a towel load.' },
      { id: 'leak', name: 'Watch the pump drain out', on: ['you'], dur: 1, after: ['wash'], line: 'A flashlight on the pump as the spin pumps out.' },
      { id: 'vent', name: 'Brush out the dryer vent', on: ['you'], dur: 2, line: 'A brush on a drill, from the wall end in.' },
      { id: 'fuse', name: 'Put in the new thermal fuse', on: ['you', 'dryer'], dur: 1, uses: ['fuse'], line: 'Back panel off, two screws and two spade plugs.' },
      { id: 'heat', name: 'Run the dryer on high', on: ['dryer'], dur: 2, after: ['fuse'], line: 'Any damp load will do. It does not wait for the washer.' },
      { id: 'hood', name: 'Read the air at the hood', on: ['you'], dur: 1, after: ['heat'], line: 'A thermometer in the outside vent hood.' },
      { id: 'ticket', name: 'Show the customer', on: ['you'], dur: 1, after: ['leak', 'hood'], line: 'Both machines, the old parts, the bill.' }
    ],
    rules: [
      { k: 'first', a: 'vent', b: 'heat', loss: 4, why: 'Run full heat into a packed vent and the new fuse opens the same way the old one did. Clear the vent first, or you will be called back.' },
      { k: 'gap', a: 'wash', b: 'leak', max: 0, loss: 3, why: 'A new pump leaks only while it pumps. Miss the drain-out and the drip shows next week as a wet floor.' },
      { k: 'gap', a: 'heat', b: 'hood', max: 0, loss: 2, why: 'At the end of the run the heat cycles off. Read the hood while it is still on high, or the reading tells you nothing.' },
      { k: 'by', a: 'ticket', t: 11, loss: 3, why: 'The customer leaves for work at 11:45.' }
    ],
    faults: [
      { id: 'pump', name: 'The new pump was a poor copy', k: 'bad', stock: 'pump', loss: 5, why: 'A copy pump with a weak magnet hums and stalls on a full drum of water. It drains the test load and fails on the first real one.' },
      { id: 'fuse', name: 'The fuse was the wrong rating', k: 'bad', stock: 'fuse', loss: 4, why: 'A fuse rated lower than the old one opens on a normal hot run. The dryer is cold again within a week.' },
      { id: 'slow', name: 'The house water pressure was low', k: 'slow', lane: 'washer', add: 2, why: 'A street valve left half shut after work on the main lets water in at a trickle, so every fill, and the whole cycle, takes longer.' }
    ],
    cases: [[], ['slow'], ['pump'], ['fuse'], ['slow', 'pump'], ['slow', 'fuse']],
    checks: [
      { id: 'look', name: 'Look the new parts over', dur: 0, cost: 0, line: 'The box and the bag, before you open them.', reads: { '': 'Both sealed at the factory.', pump: 'One box was opened and taped shut again; both parts look clean.', fuse: 'One box was opened and taped shut again; both parts look clean.' } },
      { id: 'spin', name: 'Bench-run the pump', on: ['you'], dur: 1, cost: 0, line: 'On a test cord, with a cup of water in it.', reads: { '': 'Spins up at once and pushes the water out.', pump: 'Hums, stalls, then spins weakly.' } },
      { id: 'stamp', name: 'Match the fuse to the old one', on: ['you'], dur: 1, cost: 0, line: 'Pull the old one and read both stamps under a lens.', reads: { '': 'The same numbers on both.', fuse: 'The new one has a lower number stamped.' } }
    ],
    how: ['Why you watch both machines at the end', 'A repair is proved when the part does its work under load. A drain pump proves itself at the drain-out of a spin, and a dryer heat circuit proves itself at the hood while the heat is on. Both are short moments at the end of a run, so the order of work is set by when each run ends: start the slow one first, and do not be busy elsewhere when either one finishes.']
  });

  // Real procedure: a frosted-over reach-in freezer: food into coolers, the coil thawed, a new evaporator fan motor (they
  // come in both rotations), a new door gasket, the condenser brushed, a pull-down, and the food back while it is still hard.
  R.add({
    id: 'fj-ap-reachin', shop: 'appliance', grade: 5,
    title: 'Diner freezer, food in coolers',
    story: 'The reach-in freezer is a wall of frost. Thaw it, put in a new fan motor and a door gasket, and have the food back inside by 9:40, before lunch.',
    scene: 'A diner at 7:30, the grill already lit. The fan behind the frost quit on Sunday. The motor and the gasket came in the same carton from a supplier the cook found. The cook can spare a few minutes to carry boxes, and that is all. There is one set of coolers and one bag of ice.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 450 }, ticks: 15,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'cook', name: 'The cook' }, { id: 'box', name: 'Freezer' }],
    stock: [
      { id: 'fan', name: 'Fan motor', cost: 55, fresh: 80, line: 'From the carton. New: the parts house two streets over.' },
      { id: 'gask', name: 'Door gasket', cost: 40, fresh: 70, line: 'From the carton. New: the parts house two streets over.' }
    ],
    steps: [
      { id: 'out', name: 'Food into the coolers', on: ['you', 'cook'], dur: 1, line: 'Meat at the bottom, ice on top, lids taped.' },
      { id: 'brush', name: 'Brush out the condenser', on: ['you'], dur: 2, line: 'The coil under the freezer, gray with flour and grease.' },
      { id: 'thaw', name: 'Thaw the coil', on: [], dur: 3, after: ['out'], line: 'Power off, door open, pans of hot water inside. It looks after itself.' },
      { id: 'gask', name: 'Change the door gasket', on: ['you'], dur: 2, uses: ['gask'], line: 'The old one pulls out of its groove. The new one presses in, corners first.' },
      { id: 'fan', name: 'Put in the fan motor', on: ['you'], dur: 1, after: ['thaw'], uses: ['fan'], line: 'Four screws, a plug, and the old blade moved across.' },
      { id: 'pull', name: 'Pull down to zero', on: ['box'], dur: 3, after: ['fan', 'gask', 'brush'], line: 'Door shut, power on. It looks after itself.' },
      { id: 'in', name: 'Food back in', on: ['you', 'cook'], dur: 1, after: ['pull'], line: 'Probe a box from the middle of each cooler as it goes in.' }
    ],
    rules: [
      { k: 'gap', a: 'out', b: 'in', max: 9, loss: 4, why: 'Ice holds frozen food hard for about an hour and a half in a hot kitchen. After that the edges go soft, and the cook has to throw it out or cook it today.' },
      { k: 'gap', a: 'thaw', b: 'fan', max: 0, loss: 2, why: 'Meltwater sits in the fan housing. Get the motor in and the box cold while you can still wipe it dry, or it freezes around the blade.' },
      { k: 'by', a: 'in', t: 13, loss: 3, why: 'Lunch prep starts at 9:45, and the cook needs the freezer and the floor.' }
    ],
    faults: [
      { id: 'spin', name: 'The fan motor turned the wrong way', k: 'bad', stock: 'fan', loss: 5, why: 'The same motor is sold turning left and turning right. Backward, it moves a little air the wrong way around. The box gets cold, then the coil frosts over again in a week.' },
      { id: 'size', name: 'The gasket was for another door', k: 'bad', stock: 'gask', loss: 4, why: 'A gasket half an inch too long buckles at one corner. Damp kitchen air gets in there all day and turns to frost on the coil.' },
      { id: 'warm', name: 'The kitchen was too hot', k: 'slow', lane: 'box', add: 2, why: 'A freezer throws its heat into the room. With the grill lit and the hood off, the room was too hot to take it, and the freezer took much longer to get cold.' }
    ],
    cases: [[], ['warm'], ['spin'], ['size'], ['warm', 'spin'], ['warm', 'size']],
    checks: [
      { id: 'slip', name: 'Read the packing slip', dur: 0, cost: 0, line: 'Two lines, stuck to the carton.', reads: { '': 'Two typed part numbers.', spin: 'One typed number is crossed out, with "use this one" written in. The line is too smeared to say which.', size: 'One typed number is crossed out, with "use this one" written in. The line is too smeared to say which.' } },
      { id: 'bench', name: 'Run the motor on a test cord', on: ['you'], dur: 1, cost: 0, line: 'Beside the old one, with the arrow on its label facing you.', reads: { '': 'It turns with the arrow on the old label.', spin: 'It turns against the arrow on the old label.' } },
      { id: 'lay', name: 'Lay the gasket on the door', on: ['you'], dur: 1, cost: 0, line: 'Flat against the old one, corner to corner.', reads: { '': 'All four corners meet.', size: 'Three corners meet. The fourth hangs over by half an inch.' } },
      { id: 'air', name: 'Feel the air by the condenser', dur: 0, cost: 0, line: 'Your hand and a pocket thermometer down at the grille.', reads: { '': '78 degrees at the grille.', warm: '104 degrees at the grille, and the hood switch is off.' } }
    ],
    how: ['Why the same frost comes back', 'A freezer coil frosts over when damp air gets in or when the air inside stops moving. A bad door gasket does the first, and a bad fan does the second, so the frost looks the same either way. That is why a frosted freezer gets both checked. Motors are sold in both directions of turn. One that runs backward still makes noise and still blows a little, so it passes a quick look. Check the arrow before it goes in, because once the coil has frosted again you are back where you started, with the food in coolers.']
  });

  // Master class. Real cases (docs/research/master-class/building.md): A1, a dishwasher that froze with its lights
  // flashing; the keypad was blamed (unplugged, the drain ran; plugged, it failed) but grime in the board-end plug of
  // the ribbon bridged two pins, 500 k ohms swinging 20 k to 5 M as the cable flexed. A2, seven parts later, a small
  // sump leak, worse when hot, reaching a sensor plug. The board "assumed good because it sometimes works" is A1's.
  R.add({
    id: 'fj-ap-freeze', shop: 'appliance', grade: 6,
    title: 'Freezes mid-wash, lights flashing',
    story: 'The dishwasher stops mid-wash with its lights flashing and the buttons dead. Sometimes it comes back, sometimes only after a power cut. The owner blames the cracked keypad.',
    scene: 'A five-year-old dishwasher under the counter, and no service manual to be had. The keypad overlay is cracked at one corner. Its ribbon cable runs down the door to a plug on the control board, and bends every time the door opens. You have a meter and a flashlight.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'flex', name: 'Door cable flexed' }, { id: 'hot', name: 'Hot wash running' }],
    stock: [],
    steps: [
      { id: 'clean', name: 'Clean the board plug', on: ['you'], dur: 1, opt: true, cost: 15, line: 'Power off, the ribbon unplugged, plug and socket scrubbed with alcohol and dried.' },
      { id: 'pad', name: 'Put in a new keypad', on: ['you'], dur: 2, opt: true, cost: 210, line: 'The whole control panel from the maker, keypad and ribbon in one piece.' },
      { id: 'seal', name: 'Reseal sump, dry plugs', on: ['you'], dur: 2, opt: true, cost: 100, line: 'Machine pulled out from the counter, a new sump gasket, the crusted plugs under the tub cleaned and dried.' },
      { id: 'board', name: 'Put in a new control board', on: ['you'], dur: 1, opt: true, cost: 200, line: 'A new board from the parts counter, swapped behind the kick panel.' },
      { id: 'back', name: 'Run it and hand back', on: ['you'], dur: 1, line: 'A quick rinse cycle with the owner watching, then the bill. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'The owner has to leave at 1:00 and wants it working before then.' }
    ],
    faults: [
      { id: 'grime', name: 'Grime bridges two pins in the plug', k: 'cause', when: ['flex'], tries: 2, fix: ['clean'], loss: 8,
        why: 'Grease and damp work into the plug on the board and bridge two keypad lines. The board sees a button stuck and freezes. Until it is cleaned, it stops again.' },
      { id: 'pad', name: 'The keypad shorts inside', k: 'cause', when: ['flex'], fix: ['pad'], loss: 8,
        why: 'A worn keypad shorts two of its own lines when the door flexes it. Until it is replaced, the machine freezes again.' },
      { id: 'sump', name: 'A sump leak drips on a sensor plug', k: 'cause', when: ['hot'], tries: 2, fix: ['seal'], loss: 8,
        why: 'A worn gasket drips only when the water is hot, onto a sensor plug below. The board reads nonsense and stops. Until it is sealed, it freezes on hot washes.' },
      { id: 'brd', name: 'The control board fails now and then', k: 'cause', tries: 2, fix: ['board'], loss: 8,
        why: 'A cracked joint on the board opens and closes with heat and time. Until the board is replaced, it freezes again.' }
    ],
    cases: [['grime'], ['pad'], ['sump'], ['brd']],
    checks: [
      { id: 'flex', name: 'Flex the door cable, watch it', dur: 1, cost: 0, again: 3, adds: ['flex'], line: 'A cycle running while you work the door and the ribbon.',
        reads: { '': 'It keeps running and the buttons answer.', grime: 'The lights flash and the buttons go dead until the power is cut.', pad: 'The lights flash and the buttons go dead until the power is cut.', brd: 'The lights flash and the buttons go dead until the power is cut.' } },
      { id: 'unplug', name: 'Unplug the keypad, run it hot', dur: 2, cost: 0, again: 2, adds: ['hot'], line: 'Keypad unplugged, a hot wash run from test mode.',
        reads: { '': 'It heats, washes and drains normally.', sump: 'Halfway through the hot wash it stops and the lights flash.', brd: 'Halfway through the hot wash it stops and the lights flash.' } },
      { id: 'pins', name: 'Meter the board pins, flexing', dur: 1, cost: 0, again: 2, adds: ['flex'], line: 'The meter on the two keypad pins as you work the cable.',
        reads: { '': 'No connection: the meter shows nothing between the pins.', grime: 'About 500 k ohms, swinging from 20 k to 5 M as you work the cable.' } },
      { id: 'look', name: 'Run it hot, flashlight under the tub', dur: 2, cost: 0, again: 2, adds: ['hot'], line: 'Kick panel off, a hot wash running, a flashlight on the pump, the sump and the plugs below.',
        reads: { '': 'Dry under the tub.', sump: 'Green crust on a sensor plug and a drip off the sump gasket.' } }
    ],
    how: ['Why the part that looks broken is often not the fault', 'A board that freezes and flashes is saying it got a signal that made no sense. That signal can come from the keypad, from dirt in a plug, from water on a sensor or from the board itself. Unplugging a part and seeing it run says which path the trouble is on, not which part. Make it happen on purpose (flex the cable, run it hot), test it more than once, and measure the part before you buy one.']
  });

  // Master class. Real case: the gas dryer noted in docs/research/master-class/building.md ("Also seen", fixitnow.com:
  // valve coils "often fail intermittently, making diagnosis difficult"), with the owners' threads behind it: the coil
  // that opens only when hot, the first load that dries and the second that does not, coils that ohm out fine cold
  // (forum.appliancepartspros.com), and the glow that goes out with no flame, which points at the valve. Twin causes: the
  // valve body itself, which looks the same through the port, and a weak limit, which looks the same as a packed vent.
  R.add({
    id: 'fj-ap-second', shop: 'appliance', grade: 6,
    title: 'First load dry, second load wet',
    story: 'A gas dryer does one load fine, and the next comes out cold and damp. Two visits so far: a new igniter, then a new fuse. Both times it dried the test load and the tech went home.',
    scene: 'A family of six, with laundry up the basement stairs. The dryer is an old gas one with a small port to watch the burner through. You arrive at 9:00 and it is stone cold. The vent runs out through the wall behind it. You have a meter, a vent thermometer and a chair.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 20, unit: 'min', start: 540 }, ticks: 13,
    words: { card: 'Job card', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'hot', name: 'Hot from a full load' }],
    stock: [],
    steps: [
      { id: 'coils', name: 'Put in new valve coils', on: ['you'], dur: 1, opt: true, cost: 45, line: 'Gas off, two screws, two plugs. The valve body stays where it is.' },
      { id: 'valve', name: 'Put in a whole gas valve', on: ['you'], dur: 4, opt: true, cost: 210, line: 'Gas off, the burner out, a new valve with its own coils, every joint soaped.' },
      { id: 'limit', name: 'Put in a new high limit', on: ['you'], dur: 2, opt: true, cost: 40, line: 'The safety cutout on the burner housing: two screws, two plugs.' },
      { id: 'vent', name: 'Clear the whole vent', on: ['you'], dur: 3, opt: true, cost: 70, line: 'Dryer out, brushes through to the outside hood, the crushed hose behind it replaced.' },
      { id: 'back', name: 'Hand it back', on: ['you'], dur: 1, line: 'Pushed back, leveled, and the bill. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 9, loss: 2, why: 'You told the family you would be out by noon, and another customer is waiting.' }
    ],
    faults: [
      { id: 'coil', name: 'A valve coil cuts out when it is hot', k: 'cause', when: ['hot'], tries: 2, fix: ['coils', 'valve'], loss: 8,
        why: 'The wire inside one coil parts as it heats and closes as it cools. The first load dries. The next gets no gas, until the coils are changed.' },
      { id: 'body', name: 'The gas valve sticks when it is hot', k: 'cause', when: ['hot'], tries: 2, fix: ['valve'], loss: 8,
        why: 'The coils pull, but the plunger inside the valve binds once it is hot, and the gas stays shut off. New coils pull on the same stuck plunger.' },
      { id: 'lim', name: 'The high limit opens too soon', k: 'cause', when: ['hot'], tries: 2, fix: ['limit'], loss: 8,
        why: 'A tired limit opens at a heat the dryer reaches on any second load. It cuts off the whole burner circuit until the drum cools.' },
      { id: 'lint', name: 'The vent is nearly blocked', k: 'cause', when: ['hot'], fix: ['vent'], loss: 8,
        why: 'Packed lint and a crushed hose hold the heat in. By the second load the limit does its job and cuts the burner. Changing the limit changes nothing.' }
    ],
    cases: [['coil'], ['body'], ['lim'], ['lint']],
    checks: [
      { id: 'cold', name: 'Meter the valve coils, cold', dur: 1, cost: 0, line: 'Plugs off, the meter across each coil, the maker\'s sheet on your knee.',
        reads: { '': '1,365 and 560 ohms on one, 1,220 on the other. The same numbers as the sheet.', lint: '1,365 and 560 ohms on one, 1,220 on the other. The same numbers as the sheet.' } },
      { id: 'port', name: 'Second load, eye at the port', dur: 2, cost: 5, again: 2, adds: ['hot'], line: 'One full wet load to heat it through, then watch the burner during the next one.',
        reads: { '': 'A glow, a click, then blue flame, every time it calls.', coil: 'A glow. The glow goes out. No flame follows.', body: 'A glow. The glow goes out. No flame follows.', lim: 'The flame cuts off and nothing glows again while you watch.', lint: 'The flame cuts off and nothing glows again while you watch.' } },
      { id: 'ohm', name: 'Meter the coils, hot', dur: 1, cost: 0, again: 2, adds: ['hot'], line: 'Straight after a hot run, before anything cools.',
        reads: { '': 'The numbers sit a little above the cold ones and hold still.', coil: 'One coil reads 1,400 ohms, then nothing, then 1,400 again.' } },
      { id: 'hose', name: 'Run it with the vent off', dur: 1, cost: 0, again: 2, adds: ['hot'], line: 'The vent hose off the back and a hot load in the drum. Burner fumes come into the room, so the windows are open and you stay with it.',
        reads: { '': 'It blows hard at the back and the burner cycles on and off.', coil: 'It blows hard at the back, and the air goes cold.', body: 'It blows hard at the back, and the air goes cold.', lim: 'It blows hard at the back, and the air goes cold.' } }
    ],
    how: ['Why the second load tells the truth', 'A gas dryer lights its burner with a glowing igniter, then two coils pull the gas valve open. A coil can work cold and go open when it is hot, and so can a limit. So a cold meter reading and one good test load prove very little. Run a full load first. Then watch the burner: a glow that goes out with no flame says the igniter did its part and the gas did not come. No glow at all says something cut the power. Each has a twin, so test once more before you buy.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
