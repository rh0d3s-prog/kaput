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
      { k: 'first', a: 'off', b: 'pull', loss: 3, why: 'The old one is plumbed to the hot line and wired to the house. Pulled live, it sprays hot water and leaves bare wire under the sink.' },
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
      { k: 'first', a: 'vent', b: 'heat', loss: 4, why: 'Run full heat into a packed vent and the new fuse opens the same way the old one did. A clear vent first, or it is a callback.' },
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
})(typeof window !== 'undefined' ? window : globalThis);
