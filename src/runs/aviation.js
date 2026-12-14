/* Full jobs: Flight line (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on safety.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a winter preflight: engine preheat, start soon after the heater comes off, fuel, wait about 15 minutes for water to settle, then sump every drain; daily sump of the fuel truck.
  R.add({
    id: 'fj-av-coldstart', shop: 'aviation', grade: 4,
    title: 'Cold morning, early slot',
    story: 'The club trainer is booked for a 7:20 departure. Preheat, fuel, preflight and start, on a frosty ramp, and the engine started while it is still warm from the heater.',
    scene: 'A small field at 6:00 in the morning, frost on the wings. A portable engine heater, the fuel truck and you. The truck was filled from a delivery late yesterday, in the rain. The heater sat in the shed all winter.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 10, unit: 'min', start: 360 }, ticks: 10,
    words: { card: 'Checklist', stock: 'Supplies', checks: 'Look and test' },
    lanes: [{ id: 'heat', name: 'Engine heater' }, { id: 'truck', name: 'Fuel truck' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'fuel', name: 'Fuel from the truck', cost: 80, fresh: 140, line: 'Filled from yesterday\'s delivery.' },
      { id: 'oil', name: 'A quart of oil', cost: 9, fresh: 9 }
    ],
    steps: [
      { id: 'preheat', name: 'Preheat the engine', on: ['heat'], dur: 3, line: 'Warm air ducted into the cowling. It looks after itself.' },
      { id: 'fuel', name: 'Fuel the wing tanks', on: ['truck', 'you'], dur: 2, uses: ['fuel'], line: 'You on the ladder with the nozzle, the truck pumping.' },
      { id: 'settle', name: 'Let the fuel settle', on: [], dur: 2, after: ['fuel'], opt: true, line: 'Give any water time to sink to the drains.' },
      { id: 'sump', name: 'Sump the drains', on: ['you'], dur: 1, after: ['fuel'], line: 'A little fuel from each tank drain into a clear cup.' },
      { id: 'walk', name: 'Walkaround and oil', on: ['you'], dur: 2, uses: ['oil'], line: 'Frost off, controls free, oil topped up.' },
      { id: 'start', name: 'Start and run-up', on: ['you'], dur: 1, after: ['preheat', 'sump', 'walk'], line: 'Start, warm up, check both magnetos.' }
    ],
    rules: [
      { k: 'first', a: 'settle', b: 'sump', loss: 4, why: 'Water in new fuel is stirred through the tank. Sump straight away and the cup comes up clear while the water is still on its way down.' },
      { k: 'gap', a: 'preheat', b: 'start', max: 1, loss: 2, why: 'A preheated engine cools fast on a frosty ramp. Start it cold and the oil is thick: the bearings run dry for the first minute.' },
      { k: 'by', a: 'start', t: 8, loss: 3, why: 'The departure slot is 7:20. Late, the student pilot loses the lesson and flies rushed.' }
    ],
    faults: [
      { id: 'water', name: 'The truck fuel held water', k: 'bad', stock: 'fuel', loss: 6, why: 'A truck carrying water puts in more than the drains give back: some stays in the low corners of the tank and comes loose on the climb. Wet fuel is turned away at the truck, not sumped out at the wing.' },
      { id: 'weak', name: 'The heater ran weak', k: 'slow', lane: 'heat', add: 2, why: 'A heater with a burned-out element blows lukewarm air, so the engine takes much longer to warm through.' }
    ],
    cases: [[], ['water'], ['weak']],
    checks: [
      { id: 'jar', name: 'Draw a sample from the truck', dur: 1, cost: 0, line: 'A clear jar from the truck\'s own drain.', reads: { '': 'Clear blue fuel all the way down.', water: 'A clear bead sits under the blue at the bottom.' } },
      { id: 'look', name: 'Look at the truck gauge', dur: 0, cost: 0, line: 'The truck\'s level and filter gauge.', reads: { '': 'Nearly full, needle in the green.', water: 'Nearly full, needle in the green.' } },
      { id: 'outlet', name: 'Hand at the heater outlet', dur: 0, cost: 0, line: 'Switch it on for a moment and feel the air.', reads: { '': 'Hot air, too hot to hold a hand in.', weak: 'Warm air, easy to hold a hand in.' } }
    ],
    how: ['Why you wait before you sump', 'Water is heavier than fuel, so it sinks to the low drains, but not at once: new fuel is churned up by the hose. Sump straight after fueling and you may drain clear fuel while the water is still mixed in. Wait a few minutes, then sump each drain into a clear cup. Water shows as a clear bead under the blue fuel.']
  });

  // Real procedure: an oil and filter change on a light aircraft: run it warm, drain it hot so the dirt leaves with the
  // oil, cut the old filter open and look for metal, new filter safety-wired, then a run with someone watching for leaks
  // before the cowling is closed and the logbook signed.
  R.add({
    id: 'fj-av-oil', shop: 'aviation', grade: 4,
    title: 'Oil change before the afternoon flight',
    story: 'A four-seater is due its oil and filter, and it is booked out this afternoon. Change both, prove nothing leaks, and have it closed up and signed by 12:30.',
    scene: 'A small hangar at 11:00 in the morning. A filter has been on the shelf since the last owner of the shop. The case of oil came with yesterday\'s delivery, and the drain hose is whichever one was on the hook. The main tires are low as well. A student is here to help for the day.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 10, unit: 'min', start: 660 }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The student' }, { id: 'pan', name: 'The drain' }],
    stock: [
      { id: 'filter', name: 'Oil filter', cost: 20, fresh: 35, line: 'New: one from the parts house on the field, made this year.' },
      { id: 'oil', name: 'Case of oil', cost: 60, fresh: 75, line: 'New: a case from the flying school next door, the same as they put in this engine last time.' }
    ],
    steps: [
      { id: 'cowl', name: 'Open up the cowling', on: ['helper'], dur: 2, line: 'Thirty fasteners, the lower half onto a blanket, and the drain within reach.' },
      { id: 'warm', name: 'Run the engine warm', on: ['you'], dur: 1, line: 'Outside the hangar door until the oil is hot, then shut down.' },
      { id: 'drain', name: 'Drain the old oil', on: ['pan'], dur: 2, after: ['cowl', 'warm'], line: 'Hose on, valve open. It looks after itself.' },
      { id: 'tires', name: 'Air up the tires', on: ['you'], dur: 2, line: 'All three, with the gauge, and a look at the brakes while you are down there.' },
      { id: 'filter', name: 'Change the filter', on: ['you'], dur: 1, after: ['drain'], uses: ['filter'], line: 'A thin film of oil on the gasket, turned down to the torque, and safety-wired.' },
      { id: 'cut', name: 'Cut the old filter open', on: ['helper'], dur: 1, after: ['filter'], line: 'Pleats spread out under a lamp, looking for metal.' },
      { id: 'pour', name: 'Pour in the new oil', on: ['you'], dur: 1, after: ['filter'], uses: ['oil'], line: 'Drain closed first. Then eight quarts, and the dipstick.' },
      { id: 'leak', name: 'Run it and watch for leaks', on: ['you', 'helper'], dur: 1, after: ['pour'], opt: true, line: 'You at the controls, the student well off to the side with a flashlight.' },
      { id: 'close', name: 'Close up and sign', on: ['you'], dur: 1, after: ['pour', 'cut', 'tires'], line: 'Cowling on, and the logbook entry.' }
    ],
    rules: [
      { k: 'gap', a: 'warm', b: 'drain', max: 0, loss: 3, why: 'Hot oil carries the dirt out with it. Let it cool while you get ready and the dirt settles in the sump and stays there for the new oil to pick up.' },
      { k: 'first', a: 'leak', b: 'close', loss: 4, why: 'A filter that weeps shows it only with the engine running and the oil under pressure. Closed up and flown, it can empty the engine in minutes.' },
      { k: 'by', a: 'close', t: 9, loss: 3, why: 'The renter is booked for 12:30 and will be standing at the wing, hurrying you through the last part.' }
    ],
    faults: [
      { id: 'hard', name: 'The filter gasket had gone hard', k: 'bad', stock: 'filter', loss: 6, why: 'After years on a warm shelf the rubber no longer gave. It sealed on the first run and let go on the first long climb.' },
      { id: 'mineral', name: 'The oil was the wrong kind', k: 'bad', stock: 'oil', loss: 4, why: 'The case was plain mineral oil, which is for breaking in a new engine. This one has run for years on oil that carries dirt to the filter. The plain kind lets it settle inside.' },
      { id: 'slow', name: 'The drain hose ran slow', k: 'slow', lane: 'pan', add: 1, why: 'A long thin hose with a loop in it holds the oil back, so draining took one and a half times as long.' }
    ],
    checks: [
      { id: 'box', name: 'Look at the filter box', dur: 0, cost: 0, line: 'The part number against the one in the logbook.', reads: { '': 'The right part number, and the box is sealed.', hard: 'The right part number, and the box is sealed.' } },
      { id: 'nail', name: 'Press a nail in the gasket', on: ['helper'], dur: 1, cost: 0, line: 'Filter out of its box, a thumbnail in the rubber at four places.', reads: { '': 'The mark fills back in each time.', hard: 'The mark stays, with a fine crack beside it.' } },
      { id: 'label', name: 'Case label against the logbook', on: ['helper'], dur: 1, cost: 0, line: 'The student finds the last oil entry and reads both out.', reads: { '': '"Logbook, grade 100 ashless. Case, grade 100 ashless."', mineral: '"Logbook, grade 100 ashless. Case, grade 100 mineral."' } },
      { id: 'hose', name: 'Look at the drain hose', dur: 0, cost: 0, line: 'From the valve to the pan.', reads: { '': 'A short fat hose, straight down to the pan.', slow: 'A long thin hose, looped up over the nose strut.' } }
    ],
    how: ['Drain it hot, prove it dry', 'Oil carries dirt only while it is hot and moving, so have everything open and ready first, and start the drain as soon as the engine stops. The old filter is worth cutting open: metal in the pleats is the first news of a part wearing out. A rubber gasket ages in its box, and a sealed box tells you nothing about that. And the job is not finished when the oil is in. It is finished when the engine has run and somebody has looked underneath.']
  });

  // Real procedure: a ground de-ice in falling snow: preflight and engine start first, de-ice last, take off inside the fluid's holdover time; refractometer check of the fluid mix; sump for condensation water.
  R.add({
    id: 'fj-av-deice', shop: 'aviation', grade: 5,
    title: 'De-ice and go in falling snow',
    story: 'A light twin on a snowy morning, a charter that must be off by 9:10. Get it warm, clean and away before the snow gets heavier.',
    scene: 'Light snow on the ramp. An engine heater, a de-ice cart with its crew, and you. The tanks were left half full overnight, enough for the trip, and the night was cold. The crew mixed the de-ice fluid themselves this morning. The heater is the old one.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 10, unit: 'min', start: 480 }, ticks: 9,
    words: { card: 'Checklist', stock: 'Supplies', checks: 'Look and test' },
    lanes: [{ id: 'heat', name: 'Engine heater' }, { id: 'crew', name: 'De-ice crew' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'fuel', name: 'Fuel in the tanks', cost: 150, fresh: 170, line: 'Left half full last night. New means drain and refuel.' },
      { id: 'fluid', name: 'De-ice fluid', cost: 60, fresh: 45, line: 'Mixed by the crew this morning.' }
    ],
    steps: [
      { id: 'preheat', name: 'Preheat the engines', on: ['heat'], dur: 3, line: 'Warm air into both cowlings. It looks after itself.' },
      { id: 'walk', name: 'Walkaround, brush snow', on: ['you'], dur: 2, line: 'Snow off the tail and the props, controls free.' },
      { id: 'deice', name: 'De-ice the wings', on: ['crew', 'you'], dur: 1, after: ['walk'], uses: ['fluid'], line: 'The crew sprays, you watch the edges from the cart.' },
      { id: 'start', name: 'Start and run-up', on: ['you'], dur: 1, after: ['preheat', 'walk'], uses: ['fuel'], line: 'Both engines: warm them up, then check the magnetos and propellers.' },
      { id: 'go', name: 'Taxi and take off', on: ['you'], dur: 1, after: ['start', 'deice'], line: 'Short taxi, last look at the wings, go.' }
    ],
    rules: [
      { k: 'gap', a: 'deice', b: 'go', max: 1, loss: 5, why: 'De-ice fluid only holds off falling snow for a short time. Past it, ice builds again on the wing, and a wing with ice on it may not fly.' },
      { k: 'gap', a: 'preheat', b: 'start', max: 0, loss: 2, why: 'A preheated engine cools fast in falling snow. Start it the moment the heater comes off.' },
      { k: 'by', a: 'go', t: 7, loss: 3, why: 'The snow is forecast to get heavier after 9:10, past what the fluid can hold off.' }
    ],
    faults: [
      { id: 'water', name: 'Water had formed in the tanks', k: 'bad', stock: 'fuel', loss: 6, why: 'Half-full tanks on a cold night breathe in damp air, and water forms inside. It reaches the engines on the takeoff roll.' },
      { id: 'thin', name: 'The fluid was mixed too thin', k: 'bad', stock: 'fluid', loss: 5, why: 'Fluid mixed with too much water freezes on the wing in falling snow, long before its time is up.' },
      { id: 'weak', name: 'The heater ran weak', k: 'slow', lane: 'heat', add: 2, why: 'An old heater with a failing element blows lukewarm air: the engines take much longer to warm through.' }
    ],
    cases: [[], ['water'], ['thin'], ['weak'], ['weak', 'water'], ['weak', 'thin']],
    checks: [
      { id: 'look', name: 'Look at the drains and the cart', dur: 0, cost: 0, line: 'A glance under the wing and at the cart\'s tank.', reads: { '': 'No drips, the fluid a clear orange.', water: 'No drips, the fluid a clear orange.', thin: 'No drips, the fluid a clear orange.' } },
      { id: 'sump', name: 'Sump the drains into a cup', dur: 1, cost: 0, line: 'Each drain into a clear cup.', reads: { '': 'Clear blue fuel in every cup.', water: 'A clear bead under the blue in two cups.' } },
      { id: 'refract', name: 'Refractometer on the fluid', dur: 1, cost: 0, line: 'A drop from the nozzle on the glass, read the scale.', reads: { '': 'The line sits at the mark on the card.', thin: 'The line sits well short of the mark on the card.' } },
      { id: 'outlet', name: 'Hand at the heater outlet', on: ['heat'], dur: 1, cost: 0, line: 'Run it a few minutes and feel the air.', reads: { '': 'Hot air, too hot to hold a hand in.', weak: 'Warm air, easy to hold a hand in.' } }
    ],
    how: ['Holdover time', 'De-ice fluid melts the snow off the wing, then a film of it keeps new snow from freezing, but only for a while. That while, the holdover time, is short in falling snow and shorter still if the mix is weak. So the de-ice goes last: everything else is done, the engines warm, and you go as soon as the crew is clear.']
  });

  // Real procedure: a main tire, tube and brake linings on a light aircraft. Air the tube up before it goes in; aircraft
  // brakes of this kind use red mineral fluid, and car brake fluid ruins their seals; new organic linings are conditioned
  // with a few firm stops and then left to cool before they are trusted.
  R.add({
    id: 'fj-av-brakes', shop: 'aviation', grade: 5,
    title: 'Tire and brakes before a charter',
    story: 'A light twin has a worn right main tire and brake linings down to the rivets. New ones on, brakes bled and proven, and the aircraft back to the charter desk by 3:00.',
    scene: 'A charter hangar at 1:00 in the afternoon. The tire is new. The tube and the brake fluid come from a shelf that three shops share. A nitrogen bottle fills the tire, and nobody remembers when it was last changed. The strip this aircraft flies to tonight is short.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 10, unit: 'min', start: 780 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The helper' }, { id: 'gas', name: 'Nitrogen bottle' }],
    stock: [
      { id: 'tube', name: 'Inner tube', cost: 60, fresh: 95, line: 'New: one from the tire shop across the field, boxed this month.' },
      { id: 'fluid', name: 'Brake fluid', cost: 15, fresh: 30, line: 'New: a sealed quart from the parts counter.' }
    ],
    steps: [
      { id: 'jack', name: 'Jack it and pull the wheel', on: ['you', 'helper'], dur: 1, line: 'One on the jack, one steadying the wing.' },
      { id: 'tire', name: 'Build up the wheel', on: ['you'], dur: 2, after: ['jack'], uses: ['tube'], line: 'Old tire off, tube and new tire on, the wheel halves bolted to the torque.' },
      { id: 'line', name: 'Rivet the new linings', on: ['helper'], dur: 2, after: ['jack'], line: 'Old linings drilled off, new ones riveted on and checked for looseness.' },
      { id: 'fill', name: 'Fill the tire', on: ['gas'], dur: 1, after: ['tire'], line: 'Up to pressure, then down, then up again, so the tube settles without a fold.' },
      { id: 'mount', name: 'Wheel and brake back on', on: ['you', 'helper'], dur: 1, after: ['fill', 'line'], line: 'Bearings greased, nut set and pinned, caliper bolted up.' },
      { id: 'bleed', name: 'Bleed the brakes', on: ['you', 'helper'], dur: 1, after: ['mount'], uses: ['fluid'], line: 'Fluid pushed up from the wheel until it runs clear at the top.' },
      { id: 'bed', name: 'Condition the linings', on: ['you'], dur: 1, after: ['bleed'], opt: true, line: 'A taxi with a few firm stops, enough to heat them through.' },
      { id: 'cool', name: 'Let the brakes cool', on: [], dur: 1, after: ['bed'], opt: true, line: 'Chocks in, brakes off, hands off.' },
      { id: 'back', name: 'Sign off and hand it back', on: ['you'], dur: 1, after: ['bleed'], line: 'Logbook entry, and the keys to the charter desk.' }
    ],
    rules: [
      { k: 'first', a: 'bed', b: 'back', loss: 4, why: 'New linings do not grip fully until they have been heated once. The first hard stop would be tonight, on a short strip.' },
      { k: 'first', a: 'cool', b: 'back', loss: 2, why: 'The heat that conditions the linings has to leave again. Taken straight out, they start the takeoff roll hot and fade on the next stop.' },
      { k: 'by', a: 'back', t: 12, loss: 3, why: 'The charter passengers board at 3:00.' }
    ],
    faults: [
      { id: 'leak', name: 'The tube leaked at an old fold', k: 'bad', stock: 'tube', loss: 5, why: 'Years folded in its box had cracked the rubber along a crease. It held through the afternoon and was flat at the far end of the trip.' },
      { id: 'carfluid', name: 'The can held car brake fluid', k: 'bad', stock: 'fluid', loss: 6, why: 'These brakes use a red mineral fluid. Car brake fluid swells their rubber seals until they drag and then leak, and the pedal goes soft.' },
      { id: 'low', name: 'The nitrogen bottle was low', k: 'slow', lane: 'gas', add: 1, why: 'A nearly empty bottle creeps up to pressure, so filling the tire took twice as long.' }
    ],
    cases: [[], ['leak'], ['carfluid'], ['low'], ['leak', 'low'], ['carfluid', 'low']],
    checks: [
      { id: 'shelf', name: 'Look at what came off the shelf', dur: 0, cost: 0, line: 'The tube box and the can, before you take them to the bench.', reads: { '': 'Tape on the box and a seal on the can, neither one broken.', leak: 'The box has been opened before. So has the can.', carfluid: 'The box has been opened before. So has the can.' } },
      { id: 'tub', name: 'Air up the tube in a tub', on: ['helper'], dur: 1, cost: 0, line: 'Just enough air to round it out, then turned slowly under water.', reads: { '': 'Not one bubble, all the way around.', leak: 'A thin string of bubbles along one crease.' } },
      { id: 'drop', name: 'A drop of it in water', on: ['you'], dur: 1, cost: 0, line: 'One drop from the can in a clear cup of water.', reads: { '': 'A red bead that floats on top.', carfluid: 'A pale drop that mixes in and is gone.' } },
      { id: 'gauge', name: 'Read the bottle gauge', dur: 0, cost: 0, line: 'Valve open, regulator closed.', reads: { '': '1,900 psi.', low: '210 psi.' } }
    ],
    how: ['New parts still have to be proven', 'Light aircraft brakes mostly use a red mineral fluid, and car brake fluid destroys their rubber seals, so never trust a can that somebody else has opened. Mineral fluid floats on water and car fluid mixes into it. A tube ages folded in its box, and a minute under water shows it before the wheel is built. New linings need a few firm stops and then time to cool before anyone depends on them.']
  });

  // Master class. Real case (docs/research/master-class/precision.md, case A1, Mike Busch, Savvy Aviator #39): one
  // cylinder's exhaust ran hot only in the climb at high power. Every ground run-up passed and the plugs passed the
  // bench test; a new plug did nothing; the magneto was opened and found fine; a new harness cured it, proved by a
  // mag check in flight at high power. The twin is a magneto arcing inside under the same load (it reads the same on
  // the monitor), split by a known-good loaner magneto. The third, a part-blocked injector, was ruled out in the real
  // case by a head temperature that stayed normal. A watch is the owner flying a week with the monitor recording.
  R.add({
    id: 'fj-av-hotclimb', shop: 'aviation', grade: 6,
    title: 'Cylinder 5 runs hot in the climb',
    story: 'In the climb at full power, cylinder 5 runs hot now and then. On the ground it is perfect. The last shop installed a new plug. The owner flies to a wedding in eight days.',
    scene: 'A six-cylinder single in your hangar. Its engine monitor logs each cylinder\'s exhaust and head temperature. The last shop\'s note: "Rough in climb. Plugs bench-tested good, new bottom plug in 5. Ground run OK." The harness, the wires from the two magnetos (the engine\'s spark generators) to the plugs, is nearly 2,000 hours old. The bottom plugs fire from the left magneto. A loaner magneto sits on the shelf.',
    goal: { name: 'Safety', max: 10 },
    time: { unit: 'day' }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'plane', name: 'The aircraft' }],
    conds: [{ id: 'power', name: 'Climbing at full power' }],
    stock: [],
    steps: [
      { id: 'harness', name: 'Put in a new harness', on: ['you', 'plane'], dur: 2, opt: true, cost: 900, line: 'Every plug lead new and the magnetos retimed: six hours of work once the part arrives.' },
      { id: 'mag', name: 'Overhaul the left mag', on: ['you', 'plane'], dur: 3, opt: true, cost: 600, line: 'Off the engine and out to the magneto shop, back in three days.' },
      { id: 'inj', name: 'Clean 5\'s injector', on: ['you', 'plane'], dur: 1, opt: true, cost: 80, line: 'The nozzle out, soaked, blown through and its flow compared with the others.' },
      { id: 'back', name: 'Sign off and hand back', on: ['you'], dur: 1, line: 'A logbook entry for the work done, and the keys back to the owner. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 8, loss: 2, why: 'The owner flies to a family wedding in eight days and planned the trip around this plane.' }
    ],
    faults: [
      { id: 'lead', name: 'A plug lead breaking down inside', k: 'cause', when: ['power'], tries: 2, fix: ['harness'], loss: 8,
        why: 'One old lead arcs inside its sheath when the cylinder pressure is high, so its plug stops firing. It looks fine from outside. Until the harness is new, it comes back in the climb.' },
      { id: 'magd', name: 'The left magneto arcing inside', k: 'cause', when: ['power'], fix: ['mag'], loss: 8,
        why: 'Inside the magneto, the spark meant for cylinder 5 jumps to ground at high power. On the monitor it looks just like a bad lead. Until it is overhauled, it comes back.' },
      { id: 'inj', name: 'Grit in cylinder 5\'s injector', k: 'cause', when: ['power'], tries: 2, fix: ['inj'], loss: 6,
        why: 'A speck of grit moves about in the nozzle. Some climbs it blocks the spray and the cylinder runs lean and hot. Until it is cleaned, it comes back.' }
    ],
    cases: [['lead'], ['magd'], ['inj']],
    checks: [
      { id: 'ground', name: 'Run-up and mag check', on: ['you', 'plane'], dur: 1, cost: 20, again: 2, line: '1700 rpm on the ramp, each magneto alone.',
        reads: { '': 'Each mag drops about 60 rpm, smooth. All six exhausts rise together.', lead: 'Each mag drops about 60 rpm, smooth. All six exhausts rise together.', magd: 'Each mag drops about 60 rpm, smooth. All six exhausts rise together.', inj: 'Each mag drops about 60 rpm, smooth. All six exhausts rise together.' } },
      { id: 'fly', name: 'Full-power test climb', on: ['you', 'plane'], dur: 1, cost: 60, again: 3, adds: ['power'], line: 'Full power to 8,000 feet, then read the monitor.',
        reads: { '': 'All six exhausts climb together and level off. Smooth all the way.', lead: 'In the climb, 5\'s exhaust runs 150 F above the rest. Its head stays with the others.', magd: 'In the climb, 5\'s exhaust runs 150 F above the rest. Its head stays with the others.', inj: 'In the climb, 5\'s exhaust runs 100 F above the rest, and its head runs 40 F hotter too.' } },
      { id: 'loaner', name: 'Loaner mag, climb again', on: ['you', 'plane'], dur: 1, cost: 120, again: 2, adds: ['power'], line: 'The shop\'s good magneto for the left one, then the same climb.',
        reads: { '': 'All six exhausts climb together and level off. Smooth all the way.', lead: 'In the climb, 5\'s exhaust still runs 150 F above the rest. Its head stays with the others.', inj: 'In the climb, 5\'s exhaust runs 100 F above the rest, and its head runs 40 F hotter too.' } },
      { id: 'log', name: 'Owner flies a week, read the log', on: ['plane'], dur: 5, cost: 0, watch: true, adds: ['power'], line: 'Back to the owner for a week of trips with the monitor recording every climb. Slow, and the owner flies it as it is.',
        reads: { '': 'Every climb this week: all six exhausts together.', lead: 'Two climbs this week with 5\'s exhaust 150 F above the rest, head normal.', magd: 'Two climbs this week with 5\'s exhaust 150 F above the rest, head normal.', inj: 'Three climbs this week with 5\'s exhaust and head both running hot.' } }
    ],
    how: ['Why the ground run proves little', 'On the ground at 1700 rpm the pressure in each cylinder is low, and even a weak spark jumps the plug gap. In a full-power climb the pressure is far higher, and a spark with a weak path inside the lead or the magneto goes elsewhere. A cylinder that misfires runs a hot exhaust and a cooler head; a cylinder short of fuel runs both hot. Recreate the climb, read the monitor, and change one thing at a time.']
  });

  // Master class. After a real case (docs/research/master-class/precision.md, the short note under A3): a retractable
  // whose gear breaker kept popping, with wiring that checked fine until one small wire was found chafed to bare copper on
  // the side wall. The twins are a gear motor that draws too much against the air load, and a breaker that has grown
  // weak. An ammeter in the motor lead sees the motor's share and nothing of a short ahead of it.
  R.add({
    id: 'fj-av-gearpop', shop: 'aviation', grade: 6,
    title: 'The gear breaker pops in flight',
    story: 'Now and then the gear stops halfway up and its breaker is out. On jacks it has never done it. The owner leaves for a fly-in on the morning of day 7 and wants to trust it.',
    scene: 'A retractable single with an electric gear motor. The last shop put it on jacks, swung the gear twenty times and wrote: "Could not duplicate. Wiring looks good. Greased and returned to service." It popped again on the next trip. The harness runs from the breaker along the wall of the gear well to the relay, and from there to the motor. The hand crank works, and the field is quiet enough for test flights.',
    goal: { name: 'Safety', max: 10 },
    time: { unit: 'day' }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'plane', name: 'The aircraft' }],
    conds: [{ id: 'air', name: 'Gear pushing against the air' }, { id: 'shake', name: 'Harness shaking' }],
    stock: [],
    steps: [
      { id: 'wire', name: 'Rewire the gear well', on: ['you', 'plane'], dur: 2, opt: true, cost: 240, line: 'New wire from the breaker to the relay, sleeved and clamped clear of the wall.' },
      { id: 'motor', name: 'Overhaul the gear motor', on: ['you', 'plane'], dur: 3, opt: true, cost: 480, line: 'Off the aircraft and out to the motor shop, then the gear rigged again.' },
      { id: 'cb', name: 'Replace the breaker', on: ['you', 'plane'], dur: 1, opt: true, cost: 110, line: 'A new breaker of the same rating, behind the side panel.' },
      { id: 'back', name: 'Sign off and hand back', on: ['you'], dur: 1, line: 'A logbook entry for the work done, and the keys back to the owner. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 6, loss: 2, why: 'The owner leaves on the morning of day 7, and will go with the aircraft the way it is.' }
    ],
    faults: [
      { id: 'chafe', name: 'A wire rubbed bare in the gear well', k: 'cause', when: ['shake'], tries: 2, fix: ['wire'], loss: 8,
        why: 'One wire between the breaker and the relay has rubbed through to the copper. In flight it shakes, and when it touches the wall the breaker does its job. On jacks nothing shakes. Until it is replaced, it comes back, and it can start a fire.' },
      { id: 'drag', name: 'The gear motor drawing too much', k: 'cause', when: ['air'], fix: ['motor'], loss: 8,
        why: 'Worn brushes and dry bearings make the motor labor. On jacks the gear hangs free and it copes. Against the air it draws more than the breaker allows. Until it is overhauled, it comes back.' },
      { id: 'weak', name: 'A breaker that had grown weak', k: 'cause', when: ['air'], tries: 2, fix: ['cb'], loss: 8,
        why: 'Years of heat and trips have left it opening below its rating. An easy swing on jacks does not reach that point. Lifting the gear in flight does, some of the time. Until it is replaced, it comes back.' }
    ],
    cases: [['chafe'], ['drag'], ['weak']],
    checks: [
      { id: 'jacks', name: 'Ten swings on jacks', on: ['you', 'plane'], dur: 1, cost: 20, line: 'Ground power on, gear up and down ten times.',
        reads: { '': 'Ten up, ten down, seven seconds each. The breaker stays in.', chafe: 'Ten up, ten down, seven seconds each. The breaker stays in.', drag: 'Ten up, ten down, seven seconds each. The breaker stays in.', weak: 'Ten up, ten down, seven seconds each. The breaker stays in.' } },
      { id: 'amps', name: 'Fly it, ammeter on the motor', on: ['you', 'plane'], dur: 1, cost: 70, again: 3, adds: ['air', 'shake'], line: 'A recorder in the motor lead, and the gear up after takeoff. The breaker is rated at 30 amps.',
        reads: { '': 'Gear up in seven seconds. The motor draws a level 19 amps.', chafe: 'Level at 19 amps, then the breaker pops halfway up.', drag: 'Climbs from 19 to 38 amps, then the breaker pops halfway up.', weak: 'Level at 19 amps, then the breaker pops halfway up.' } },
      { id: 'loan', name: 'Loaner breaker, fly again', on: ['you', 'plane'], dur: 1, cost: 80, again: 3, adds: ['air', 'shake'], line: 'A breaker borrowed from a sister aircraft, proven good, then the same takeoff.',
        reads: { '': 'Gear up in seven seconds. The breaker stays in.', chafe: 'The breaker pops halfway up.', drag: 'The breaker pops halfway up.' } },
      { id: 'flex', name: 'Swing it, shake the harness', on: ['you', 'plane'], dur: 1, cost: 30, again: 3, adds: ['shake'], line: 'On jacks, one hand on the harness in the gear well while the gear moves.',
        reads: { '': 'Seven seconds each way. The breaker stays in.', chafe: 'The breaker pops with the harness pushed against the wall.' } }
    ],
    how: ['Could not duplicate', 'On jacks the gear hangs free, the air is still and nothing shakes, so a fault that needs load or shaking has no reason to show. A breaker pops for three reasons: the thing it feeds draws too much, a wire is touching metal, or the breaker is worn out. An ammeter tells you about the first and only the first. A borrowed breaker tells you about the last. A hand on the harness finds the one in between. A clean test under the wrong conditions is not a pass.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
