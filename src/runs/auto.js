/* Full jobs: Auto (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the customer: right first
   time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: water pump replacement with RTV sealant (cool down, drain, pull, clean faces, bead and fit within
  // the skin time, wait the label's cure time, vacuum-fill the cooling system, run to temperature and check for leaks).
  R.add({
    id: 'fj-au-pump', shop: 'auto', grade: 4,
    title: 'Water pump on a hot engine',
    story: 'A sedan came in running hot, coolant weeping from the water pump. Put in the new pump and have it back by 10:30 so the owner can drive to work.',
    scene: 'A one-bay shop with a shop-air vacuum coolant filler. The owner bought the pump online and dropped it off in a plain box. The tube of gasket sealant is from the shelf, opened some time last month. The engine is too hot to open when it rolls in.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 480 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'vac', name: 'Coolant filler' }],
    stock: [
      { id: 'pump', name: 'New water pump', cost: 60, fresh: 85, line: 'From an online seller. A known-good one from the parts counter costs more.' },
      { id: 'seal', name: 'Gasket sealant', cost: 8, fresh: 9, line: 'A tube from the shelf, opened last month.' },
      { id: 'coolant', name: 'Coolant', cost: 25, fresh: 25 }
    ],
    steps: [
      { id: 'cool', name: 'Let the engine cool', on: [], dur: 2, line: 'The cap stays on until it has cooled.' },
      { id: 'strip', name: 'Belt and covers off', on: ['you'], dur: 1, line: 'This part is fine on a warm engine.' },
      { id: 'drain', name: 'Drain the coolant', on: ['you'], dur: 1, after: ['cool', 'strip'] },
      { id: 'pull', name: 'Pull the old pump', on: ['you'], dur: 1, after: ['drain'] },
      { id: 'bead', name: 'Clean up, lay the bead', on: ['you'], dur: 1, after: ['pull'], uses: ['seal'], line: 'Scrape the old gasket off and run a bead of sealant.' },
      { id: 'fit', name: 'Bolt in the new pump', on: ['you'], dur: 1, after: ['bead'], uses: ['pump'] },
      { id: 'cure', name: 'Let the sealant cure', on: [], dur: 6, after: ['fit'], opt: true, line: 'The tube asks for an hour before coolant touches it.' },
      { id: 'vac', name: 'Pull a vacuum and hold', on: ['vac'], dur: 2, after: ['fit'], line: 'The filler pulls the system down and holds it. It looks after itself.' },
      { id: 'fill', name: 'Draw the coolant in', on: ['vac', 'you'], dur: 1, after: ['vac'], uses: ['coolant'], line: 'You open the valve and watch the jug.' },
      { id: 'run', name: 'Run it hot, look for leaks', on: ['you'], dur: 2, after: ['fill'] }
    ],
    rules: [
      { k: 'gap', a: 'bead', b: 'fit', max: 0, loss: 3, why: 'Sealant skins over in about ten minutes. Bolt the pump on after that and it does not bond: it seeps.' },
      { k: 'first', a: 'cure', b: 'fill', loss: 3, why: 'Coolant on soft sealant washes it out of the joint. It needs the hour on the tube to set first.' },
      { k: 'by', a: 'run', t: 15, loss: 2, why: 'The owner was promised the car at 10:30.' }
    ],
    faults: [
      { id: 'pump', name: 'The new pump had a rough bearing', k: 'bad', stock: 'pump', loss: 4, why: 'A cheap pump with a rough bearing whines and starts to weep within weeks. The car comes back.' },
      { id: 'seal', name: 'The sealant had gone stale', k: 'bad', stock: 'seal', loss: 3, why: 'Old sealant has started to set in the tube. It goes on lumpy and leaves a path for coolant: the car comes back with a drip.' }
    ],
    checks: [
      { id: 'tube', name: 'Read the sealant tube', dur: 0, cost: 0, line: 'Look for the date on the crimp.', reads: { '': 'The date on the crimp is worn away.', seal: 'The date on the crimp is worn away.' } },
      { id: 'spin', name: 'Bench-check the new pump', dur: 1, cost: 0, line: 'Spin the shaft, rock it for play, look at the weep hole.', reads: { '': 'Turns smooth and silent, no play.', pump: 'Turns with a faint gritty feel.' } },
      { id: 'test', name: 'Lay a test bead', dur: 1, cost: 1, line: 'A bead on a scrap of card, watched for a few minutes.', reads: { '': 'Smooth and glossy, skins over in a few minutes.', seal: 'Comes out lumpy, with dry bits in it.' } }
    ],
    how: ['Why sealant has two clocks', 'Gasket sealant cures from the air. First it skins over, in minutes: parts must go together before that, or the skin keeps it from bonding. Then it cures through, over an hour for a fast sealant and a day for the rest: coolant or oil on it before then washes it out of the joint. An old tube may have started to set already. A test bead on card shows it before it is on the engine.']
  });

  // Real procedure: a pressed-in wheel bearing (knuckle off, old bearing pressed out, bore cleaned and warmed, the new one
  // chilled and pressed in on its outer race, snap ring, hub, knuckle on, axle nut to torque, ABS read on a road test).
  // The magnetic ring the wheel speed sensor reads is part of the bearing, and a magnetic viewing card shows its stripes.
  R.add({
    id: 'fj-au-hub', shop: 'auto', grade: 4,
    title: 'A wheel bearing before lunch',
    story: 'A sedan growls from the front left at highway speed. Press in a new wheel bearing and have it ready by noon. The owner has to collect a child from school.',
    scene: 'One bay, an old hydraulic press, and a freezer in the break room. The bearing came out of a drawer that also holds the pickup magnets. Its rim carries a ring of tiny magnets that the wheel speed sensor counts. The snap ring came separately, in a bag with a handwritten number.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'press', name: 'Shop press' }],
    stock: [
      { id: 'bear', name: 'New wheel bearing', cost: 65, fresh: 95, line: 'From the drawer with the pickup magnets.' },
      { id: 'ring', name: 'Snap ring', cost: 4, fresh: 9, line: 'In a bag with a handwritten number.' }
    ],
    steps: [
      { id: 'chill', name: 'Chill the new bearing', on: [], dur: 2, uses: ['bear'], line: 'Half an hour in the freezer shrinks it a hair. It looks after itself.' },
      { id: 'off', name: 'Knuckle off the car', on: ['you'], dur: 2, line: 'Wheel, caliper, axle nut and ball joint.' },
      { id: 'out', name: 'Press out the old bearing', on: ['you', 'press'], dur: 1, after: ['off'] },
      { id: 'warm', name: 'Clean and warm the bore', on: ['you'], dur: 1, after: ['out'], line: 'Emery cloth, then a heat gun until it is hot to the touch.' },
      { id: 'in', name: 'Press in the new bearing', on: ['you', 'press'], dur: 1, after: ['warm', 'chill'], uses: ['bear'], line: 'Push on the outer race only.' },
      { id: 'hub', name: 'Snap ring and hub in', on: ['you', 'press'], dur: 1, after: ['in'], uses: ['ring'] },
      { id: 'on', name: 'Knuckle on, torque the nut', on: ['you'], dur: 2, after: ['hub'] },
      { id: 'drive', name: 'Road test, scan the ABS', on: ['you'], dur: 1, after: ['on'] }
    ],
    rules: [
      { k: 'gap', a: 'chill', b: 'in', max: 0, loss: 2, why: 'A cold bearing warms up on the bench and sweats. It goes in straight from the freezer, or it is full size again and wet.' },
      { k: 'gap', a: 'warm', b: 'in', max: 0, loss: 3, why: 'The warm bore is what lets the bearing slide home. Once it cools the press has to force it, and that dents the races.' },
      { k: 'by', a: 'drive', t: 12, loss: 3, why: 'The owner has to leave at noon to reach the school.' }
    ],
    faults: [
      { id: 'mag', name: 'The speed ring had a blank patch', k: 'bad', stock: 'bear', loss: 4, why: 'A magnet in the drawer wiped part of the ring. The wheel speed sensor loses count once a turn, and the ABS light brings the car back.' },
      { id: 'thin', name: 'The snap ring was too thin', k: 'bad', stock: 'ring', loss: 3, why: 'A thin ring lets the bearing creep in its bore. It clunks in turns within weeks.' },
      { id: 'slow', name: 'The press was low on oil', k: 'slow', lane: 'press', add: 1, why: 'Air in the pump makes every stroke a half stroke, so each pressing job takes twice as long.' }
    ],
    checks: [
      { id: 'bag', name: 'Read the labels', dur: 0, cost: 0, line: 'The box and the bag.', reads: { '': 'Both part numbers match the order.', mag: 'Both part numbers match the order.', thin: 'Both part numbers match the order.' } },
      { id: 'card', name: 'Lay a magnet card on it', dur: 1, cost: 0, line: 'A green card that shows magnetic stripes. Turn it all the way around.', reads: { '': 'Even stripes the whole way around.', mag: 'Even stripes, then a thumb-wide gap with none.' } },
      { id: 'mic', name: 'Measure the snap ring', dur: 0, cost: 0, line: 'Calipers across its thickness, against the one that comes out.', reads: { '': 'Two millimeters, the same as the old one.', thin: 'One and a half millimeters. The old one is two.' } },
      { id: 'pump', name: 'Pump the press, no load', dur: 0, cost: 0, line: 'Count the strokes to bring the ram down.', reads: { '': 'Twelve strokes to the table.', slow: 'Twenty-five strokes to the table, and spongy.' } }
    ],
    how: ['Why one part goes in cold and the other hot', 'A wheel bearing is slightly bigger than its hole, so it can never move. Metal shrinks when cold and grows when hot, so a chilled bearing and a warm bore buy a little room for a minute or two. Both have to be ready at the same moment. The edge of many bearings is also a ring of magnets that the ABS counts. A strong magnet can wipe it, and it looks perfect. A magnet card shows the stripes before it is in the car.']
  });

  // Real procedure: AC condenser replacement (recover the charge, bumper cover off, swap condenser and receiver drier
  // with oiled O-rings, evacuate at once, 30-minute vacuum hold for leaks, charge by weight, vent temperature test).
  R.add({
    id: 'fj-au-ac', shop: 'auto', grade: 5,
    title: 'AC condenser on a delivery van',
    story: 'A delivery van with no cold air: a stone put a hole in the AC condenser. Put in the new one, charge it, and have the van back to the driver by 3:20.',
    scene: 'Your bay, an apprentice, and the AC machine that recovers, vacuums and charges. The condenser came in a dented box. The bottle of compressor oil on the cart was opened last week, and the cap was found loose. The machine was slow to pull a vacuum on the last car, or so the apprentice says.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 780 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'help', name: 'Apprentice' }, { id: 'mach', name: 'AC machine' }],
    stock: [
      { id: 'cond', name: 'New condenser', cost: 140, fresh: 190, line: 'Came in a dented box.' },
      { id: 'drier', name: 'Receiver drier', cost: 30, fresh: 30, line: 'Capped and sealed in its bag.' },
      { id: 'oil', name: 'Compressor oil', cost: 6, fresh: 14, line: 'Opened last week. The cap was loose.' }
    ],
    steps: [
      { id: 'recover', name: 'Recover the old charge', on: ['mach'], dur: 1, line: 'The machine pulls out what is left. It looks after itself.' },
      { id: 'bumper', name: 'Bumper cover off', on: ['help'], dur: 1 },
      { id: 'pull', name: 'Lift out the old condenser', on: ['you', 'help'], dur: 1, after: ['recover', 'bumper'], line: 'A two-person lift past the radiator.' },
      { id: 'fit', name: 'Fit condenser and drier', on: ['you'], dur: 2, after: ['pull'], uses: ['cond', 'drier', 'oil'], line: 'Oil the new parts and the O-rings, uncap the drier last.' },
      { id: 'vac', name: 'Pull a deep vacuum', on: ['mach'], dur: 3, after: ['fit'], line: 'Boils the moisture out of the system.' },
      { id: 'refit', name: 'Bumper cover on', on: ['help'], dur: 2, after: ['fit'] },
      { id: 'charge', name: 'Charge by weight', on: ['mach', 'you'], dur: 1, after: ['vac'], line: 'You watch the gauges while the machine meters it in.' },
      { id: 'test', name: 'Vent temperature test', on: ['you'], dur: 1, after: ['charge', 'refit'] },
      { id: 'hold', name: 'Hold the vacuum', on: ['mach'], dur: 1, after: ['vac'], opt: true, line: 'Close the valves and watch the gauge for ten minutes.' }
    ],
    rules: [
      { k: 'gap', a: 'pull', b: 'fit', max: 1, loss: 1, why: 'Open AC lines take in damp air and grit. Cap them and put in the new parts within minutes, not after a break.' },
      { k: 'gap', a: 'fit', b: 'vac', max: 0, loss: 2, why: 'An uncapped drier soaks up water from the air. Get the vacuum on it straight away or it is full before it starts work.' },
      { k: 'first', a: 'hold', b: 'charge', loss: 2, why: 'A vacuum that creeps back up means a leak. Charge without watching it hold and the new gas leaks straight out.' },
      { k: 'by', a: 'test', t: 14, loss: 3, why: 'The driver has an evening route and comes back at 3:20.' }
    ],
    faults: [
      { id: 'cond', name: 'The new condenser had a pinhole', k: 'bad', stock: 'cond', loss: 4, why: 'A tube cracked in shipping leaks too slowly to show on a ten-minute vacuum hold, and the charge is gone in days: the van comes back warm.' },
      { id: 'oil', name: 'The oil had taken on water', k: 'bad', stock: 'oil', loss: 3, why: 'Compressor oil soaks water from the air. Wet oil makes acid in the system and shortens the compressor\'s life.' },
      { id: 'slow', name: 'The machine was pumping slowly', k: 'slow', lane: 'mach', add: 1, why: 'Spent oil in the machine\'s vacuum pump: every job on it runs long.' }
    ],
    cases: [[], ['cond'], ['oil'], ['slow'], ['cond', 'slow'], ['oil', 'slow']],
    checks: [
      { id: 'look', name: 'Look over the parts cart', dur: 0, cost: 0, line: 'The box, the fins, the oil bottle.', reads: { '': 'A few bent fins. The oil looks clear.', cond: 'A few bent fins. The oil looks clear.', oil: 'A few bent fins. The oil looks clear.' } },
      { id: 'press', name: 'Pressure-test the condenser', dur: 1, cost: 0, line: 'Cap it, fill it with dry nitrogen, watch the gauge.', reads: { '': 'The gauge holds steady.', cond: 'The gauge creeps down.' } },
      { id: 'strip', name: 'Moisture test on the oil', dur: 1, cost: 0, line: 'A drop of oil in the test vial, shaken, and ten minutes for the color.', reads: { '': 'The fluid stays blue.', oil: 'The fluid turns pink.' } }
    ],
    how: ['Why an open AC system is on the clock', 'An AC system must be dry inside. The drier is full of beads that soak up water, and it starts the moment it is uncapped. A deep vacuum boils the rest of the water out, but only if the pump is pulling well. Water left inside mixes with the oil and makes acid, which eats the compressor from the inside. That is why the oil bottle stays capped and the vacuum goes on right away.']
  });

  // Real procedure: filter and fluid on an automatic with no dipstick (drain, pan and filter, fill through the side, run it
  // through the gears, and set the level at the overflow plug while the fluid is inside a narrow temperature window).
  R.add({
    id: 'fj-au-gearbox', shop: 'auto', grade: 5,
    title: 'The transmission with no dipstick',
    story: 'A taxi shifts with a thump. It is due a transmission filter and fluid, with the level set by temperature. The night driver picks it up at 4:00.',
    scene: 'You, an apprentice, and a fluid pump on a cart. The fluid comes from a drum in the corner, and the last person to fill it did not write on it. The filter kit was opened and taped shut again. The pump has been heard sucking air. This transmission has no dipstick: you open a plug with the engine idling and stop when the flow thins to a drip.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 750 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'help', name: 'Apprentice' }, { id: 'pump', name: 'Fluid pump' }],
    stock: [
      { id: 'fluid', name: 'Transmission fluid', cost: 60, fresh: 110, line: 'From the drum in the corner. Sealed bottles cost more.' },
      { id: 'kit', name: 'Filter and pan gasket', cost: 35, fresh: 50, line: 'Opened and taped shut again.' }
    ],
    steps: [
      { id: 'drain', name: 'Drain and drop the pan', on: ['you', 'help'], dur: 2, line: 'One holds the pan level while the other takes the bolts out.' },
      { id: 'clean', name: 'Clean the pan and magnets', on: ['help'], dur: 1, after: ['drain'] },
      { id: 'fit', name: 'Filter in, pan back on', on: ['you'], dur: 2, after: ['clean'], uses: ['kit'], line: 'Bolts in a cross pattern, in two passes.' },
      { id: 'fill', name: 'Pump in the first fill', on: ['pump'], dur: 2, after: ['fit'], uses: ['fluid'], line: 'Through the side plug. It looks after itself.' },
      { id: 'gears', name: 'Set the cable, try every gear', on: ['you'], dur: 2, after: ['fill'], opt: true, line: 'Adjust the shift cable, then foot on the brake and a few seconds in each gear.' },
      { id: 'warm', name: 'Idle up to temperature', on: [], dur: 1, after: ['fill'], line: 'To about 100 F on the scan tool.' },
      { id: 'level', name: 'Set the level at the plug', on: ['you', 'pump'], dur: 1, after: ['warm'], line: 'Engine idling. Top up until it runs out, then wait for the drip.' },
      { id: 'drive', name: 'Road test', on: ['you'], dur: 2, after: ['level'] }
    ],
    rules: [
      { k: 'first', a: 'gears', b: 'level', loss: 3, why: 'Each gear has its own passages to fill. Skip them and the level looks right until the first drive empties the pan.' },
      { k: 'gap', a: 'warm', b: 'level', max: 0, loss: 3, why: 'Fluid swells as it heats. The book gives a narrow window of temperature: past it, good fluid runs out of the plug and the transmission ends up low.' },
      { k: 'by', a: 'drive', t: 14, loss: 3, why: 'The night driver starts at 4:00, and a taxi in the shop earns nothing.' }
    ],
    faults: [
      { id: 'wrong', name: 'The drum held a thicker fluid', k: 'bad', stock: 'fluid', loss: 4, why: 'This transmission is built for a thin fluid. An older, thicker type shifts harshly and late, and the taxi comes back with the same thump.' },
      { id: 'neck', name: 'The filter was for another model', k: 'bad', stock: 'kit', loss: 4, why: 'A filter neck that is too small for its port draws air. The transmission foams its fluid and slips when hot.' },
      { id: 'slow', name: 'The pump was drawing air', k: 'slow', lane: 'pump', add: 1, why: 'A split in the suction hose fills half of every stroke with air, so pumping takes far longer.' }
    ],
    cases: [[], ['wrong'], ['neck'], ['slow'], ['wrong', 'slow'], ['neck', 'slow']],
    checks: [
      { id: 'look', name: 'Look over the cart', dur: 0, cost: 0, line: 'The drum, the kit, the hoses.', reads: { '': 'Clear red fluid. The kit is complete.', wrong: 'Clear red fluid. The kit is complete.', neck: 'Clear red fluid. The kit is complete.' } },
      { id: 'run', name: 'Race two drops', dur: 1, cost: 0, line: 'A drop from the drum and a drop from a sealed bottle, side by side down a tilted glass.', reads: { '': 'They reach the bottom together.', wrong: 'The bottle wins by half the glass.' } },
      { id: 'neck', name: 'Measure the filter neck', on: ['help'], dur: 1, cost: 0, line: 'Calipers on the neck, against the drawing in the service data.', reads: { '': 'It matches the drawing.', neck: 'Three millimeters smaller than the drawing.' } },
      { id: 'prime', name: 'Pump into a jug', on: ['pump'], dur: 1, cost: 0, line: 'One minute into a marked jug, while you get on with something else.', reads: { '': 'A solid stream, two quarts.', slow: 'A spitting stream, under one quart.' } }
    ],
    how: ['Why a transmission level is set by temperature', 'Transmission fluid swells as it warms, so one amount can look low cold and high hot. Without a dipstick, the maker gives a plug at the right height and a narrow window of temperature. Engine idling, fluid in the window, plug out: when the stream thins to a drip, the level is right. Run through the gears first so every passage is full. Wait too long and good fluid pours out. The fluid itself matters as much: color tells you nothing about which kind it is.']
  });

  // Master class. Real cases (docs/research/master-class/vehicles.md): a Volvo XC60 whose mid-speed CAN wire rubbed
  // through on a bracket behind the radio, found only by pressing on the dash with a scope on the bus; a Malibu whose
  // CAN wire wore through at the battery tray, 62 ohms at the plug all along; and parts fitted by an earlier shop that
  // were never proven. A short on the bus takes every module off it, so every module logs lost communication.
  R.add({
    id: 'fj-au-canbus', shop: 'auto', grade: 6,
    title: 'Half the car goes dead',
    story: 'Radio, climate and windows quit now and then, then come back. The engine runs fine. The last shop installed a new door module. The owner needs it by noon.',
    scene: 'The scan tool shows lost-communication codes in nine modules: every module on the comfort network, the pair of wires they talk on (the bus), has lost every other one. The last shop\'s invoice is on the seat: a new left door module, installed and programmed last month, "fault not found". You have a scope, the wiring diagram and a morning.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 480 }, ticks: 16,
    words: { card: 'Repair order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'scope', name: 'Scope' }],
    conds: [{ id: 'press', name: 'Pressing on the dash' }, { id: 'road', name: 'On the rough road' }],
    stock: [],
    steps: [
      { id: 'dash', name: 'Repair the dash wiring', on: ['you'], dur: 4, opt: true, cost: 80, line: 'An hour: radio, vents and glovebox out to reach the harness behind them.' },
      { id: 'tray', name: 'Repair the tray harness', on: ['you'], dur: 2, opt: true, cost: 40, line: 'Battery and tray out, the loom along the tray edge repaired and padded.' },
      { id: 'radio', name: 'Swap the radio unit', on: ['you'], dur: 2, opt: true, cost: 300, line: 'A radio from the dealer, coded to the car.' },
      { id: 'door', name: 'Put in another door module', on: ['you'], dur: 2, opt: true, cost: 260, line: 'A new module from the dealer, installed and programmed.' },
      { id: 'back', name: 'Road test and hand back', on: ['you'], dur: 1, line: 'You drive it around the block and give back the keys. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'The owner was promised the car at noon.' }
    ],
    faults: [
      { id: 'dashw', name: 'A bus wire rubbed bare behind the radio', k: 'cause', when: ['press'], tries: 2, fix: ['dash'], loss: 8,
        why: 'A wire rubbed bare on a bracket touches metal when the dash flexes, and shorts the whole network. Until it is repaired and padded, the car comes back.' },
      { id: 'trayw', name: 'A bus wire worn through at the tray', k: 'cause', when: ['road'], tries: 2, fix: ['tray'], loss: 8,
        why: 'The loom rubs on the tray edge and wears through. It shorts the network over bumps. Until it is repaired, the car comes back.' },
      { id: 'radio', name: 'The radio shorts the bus inside', k: 'cause', when: ['press'], fix: ['radio'], loss: 8,
        why: 'A cracked joint inside the radio shorts its bus wires when the dash flexes. It looks just like a rubbed wire on the scope. Until the radio is swapped, the car comes back.' },
      { id: 'mod', name: 'The new door module drags the bus', k: 'cause', tries: 2, fix: ['door'], loss: 8,
        why: 'A module bad from new pulls the network low now and then, at rest or not. The last shop installed it and never proved it. Until it is swapped, the car comes back.' }
    ],
    cases: [['dashw'], ['trayw'], ['mod'], ['radio']],
    checks: [
      { id: 'ohms', name: 'Measure the bus at the plug', dur: 1, cost: 10, line: 'Key off, a meter across the two bus wires at the diagnostic plug.',
        reads: { '': '61 ohms: both end resistors are there.', mod: '61 ohms: both end resistors are there.' } },
      { id: 'rest', name: 'Scope the bus, hands off', on: ['you', 'scope'], dur: 1, cost: 10, again: 3, line: 'Key on, both bus wires on the scope, nothing touched.',
        reads: { '': 'Clean square bursts, high and low wires mirror each other.', mod: 'Clean bursts, then a stretch pulled low and ragged.' } },
      { id: 'press', name: 'Scope it, pressing on the dash', on: ['you', 'scope'], dur: 1, cost: 10, again: 3, adds: ['press'], line: 'The scope on the bus while you press along the dash, panel by panel.',
        reads: { '': 'Clean square bursts, high and low wires mirror each other.', dashw: 'The bus drops flat to 0 V while you press, and comes back when you let go.', radio: 'The bus drops flat to 0 V while you press, and comes back when you let go.', mod: 'Clean bursts, then a stretch pulled low and ragged.' } },
      { id: 'split', name: 'Unplug the radio, press again', on: ['you', 'scope'], dur: 1, cost: 10, again: 2, adds: ['press'], line: 'Radio unplugged, so it is off the bus. The scope on the bus while you press along the dash.',
        reads: { '': 'Clean square bursts, high and low wires mirror each other.', dashw: 'The bus drops flat to 0 V while you press, and comes back when you let go.', mod: 'Clean bursts, then a stretch pulled low and ragged.' } },
      { id: 'road', name: 'Scope it on the rough road', on: ['you', 'scope'], dur: 2, cost: 10, again: 2, adds: ['road'], line: 'Drive the rough road behind the shop, the scope on the seat recording.',
        reads: { '': 'Clean square bursts the whole way.', trayw: 'The bus drops flat to 0 V over the rail crossing.', mod: 'Clean bursts, then a stretch pulled low and ragged.' } }
    ],
    how: ['Why a network short points everywhere', 'The car\'s modules talk on two twisted wires, the bus. Each end has a 120-ohm resistor, so the pair reads about 60 ohms at the plug: that proves the resistors, not the wires. When one wire touches metal, nobody can talk, so every module logs that it lost the others. The codes point everywhere at once. The fault shows only when the wire touches: when the dash flexes, or over a bump. One clean reading proves little. Make it happen, watch it, and prove the fix the same way.']
  });

  // Master class. Real case (docs/research/master-class/vehicles.md): case A2, a Pontiac Grand Am that died at stops as if
  // the key was turned off, third visit, with a new ignition module and crank sensor already in it. No codes, fuel
  // pressure good, live data showing 12,000 rpm spikes that looked like a bad sensor. The cause was a sensor ground splice
  // held by a single strand, and the author says a voltage-drop test on that ground would have found it sooner. From the
  // same notes: a van whose stall outlived its crank sensor and was traced to a power relay.
  R.add({
    id: 'fj-au-stall', shop: 'auto', grade: 6,
    title: 'Quits at stop signs, third visit',
    story: 'The engine cuts out at stops as if the key was turned off. It may go a week between times. Two shops, two new parts. The owner leaves on a trip at 1:00.',
    scene: 'No codes stored. Fuel pressure is good. The invoices show a new ignition module, then a new crank sensor, which tells the computer how fast the engine turns. The last shop saved a recording: as it died, the engine speed on the scan tool jumped to 12,000 rpm. Their note says "sensor bad again?" The engine has had its top end apart, and the harness was moved to do it.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 645 }, ticks: 14,
    words: { card: 'Repair order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'scope', name: 'Scope' }],
    conds: [{ id: 'rock', name: 'Engine rocking' }, { id: 'hot', name: 'Fully hot' }],
    stock: [],
    steps: [
      { id: 'splice', name: 'Remake the ground splice', on: ['you'], dur: 3, opt: true, cost: 60, line: 'The harness opened behind the engine, the splice cut out and soldered, with slack added.' },
      { id: 'pins', name: 'New plug on the crank sensor', on: ['you'], dur: 3, opt: true, cost: 45, line: 'A new connector and terminals, reached from under the car.' },
      { id: 'sensor', name: 'Put in another crank sensor', on: ['you'], dur: 2, opt: true, cost: 190, line: 'From the dealer this time.' },
      { id: 'relay', name: 'New ignition relay', on: ['you'], dur: 1, opt: true, cost: 40, line: 'The relay that powers the engine controls, and its socket cleaned.' },
      { id: 'back', name: 'Road test and hand back', on: ['you'], dur: 1, line: 'Around the block, six full stops, and the keys go back. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 9, loss: 2, why: 'The owner was promised the car at 1:00, with three hundred miles to drive.' }
    ],
    faults: [
      { id: 'strand', name: 'The ground splice hung by a strand', k: 'cause', when: ['rock'], tries: 2, fix: ['splice'], loss: 8,
        why: 'The harness was pulled tight in the earlier work, and one strand was left to carry the sensor ground. When the engine rolls at a stop, the strand lets go and the signal is nonsense.' },
      { id: 'pin', name: 'A spread terminal at the crank sensor', k: 'cause', when: ['rock'], tries: 2, fix: ['pins'], loss: 8,
        why: 'A terminal opened up by a test probe grips its pin loosely. When the engine rolls at a stop, the signal drops out. Until the plug is replaced, it comes back.' },
      { id: 'new', name: 'The new crank sensor quits hot', k: 'cause', when: ['hot'], tries: 2, fix: ['sensor'], loss: 8,
        why: 'The new sensor has a cracked winding that opens when it gets fully hot. It was installed last month, and nobody tested it hot.' },
      { id: 'relay', name: 'The ignition relay opens hot', k: 'cause', when: ['hot'], fix: ['relay'], loss: 8,
        why: 'A cracked joint inside the relay opens with heat and takes the power away from the coils and the injectors together. No new sensor changes that.' }
    ],
    cases: [['strand'], ['pin'], ['new'], ['relay']],
    checks: [
      { id: 'ohms', name: 'Meter the crank sensor', dur: 1, cost: 10, line: 'Unplugged, engine off, a meter across its two terminals.',
        reads: { '': '870 ohms, the same as the old one in the box.', new: '870 ohms, the same as the old one in the box.' } },
      { id: 'rock', name: 'Scope the signal, rocking it', on: ['you', 'scope'], dur: 1, cost: 10, again: 3, adds: ['rock'], line: 'Brake held, from drive to reverse and back, so the engine rolls on its mounts. The scope on the sensor signal.',
        reads: { '': 'Even teeth, tall and clean, the whole time.', strand: 'The teeth break up into noise as the engine rolls, then come back.', pin: 'The teeth break up into noise as the engine rolls, then come back.' } },
      { id: 'drop', name: 'Scope its ground, rocking it', on: ['you', 'scope'], dur: 1, cost: 10, again: 2, adds: ['rock'], line: 'The same rocking, with the scope between the sensor ground wire at the plug and the battery post.',
        reads: { '': 'Flat on 0 V.', strand: 'Leaps to 3 V as the engine rolls.' } },
      { id: 'heat', name: 'Scope signal and power, hot', on: ['you', 'scope'], dur: 2, cost: 10, again: 2, adds: ['hot'], line: 'Half an hour at idle with the hood down. One lead on the sensor signal, the other on the relay output.',
        reads: { '': 'Even teeth. Power holds at 14 V.', new: 'The teeth shrink to nothing. Power holds at 14 V.', relay: 'Power falls to 0 V first, then the teeth stop.' } }
    ],
    how: ['Why a wild reading may not be a wild sensor', 'A sensor signal is measured against its ground. If the ground lifts, a perfect sensor looks insane: 12,000 rpm at a stop sign. So the spike says the signal was lost, not which part lost it. Two things on one wire can look the same on the scope: the plug and the splice behind it. The test that splits them is on the other side, a voltage drop from the sensor ground to the battery while it fails. Make it fail the way the road does: roll the engine, or soak it in heat. One clean try proves little.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
