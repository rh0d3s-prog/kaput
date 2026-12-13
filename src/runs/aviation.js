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
      { id: 'sump', name: 'Sump the drains', on: ['you'], dur: 1, after: ['fuel'], line: 'A clear cup under each drain.' },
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
      { id: 'start', name: 'Start and run-up', on: ['you'], dur: 1, after: ['preheat', 'walk'], uses: ['fuel'], line: 'Both engines, warm up, mags and props.' },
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
      { id: 'inj', name: 'Clean 5\'s injector', on: ['you', 'plane'], dur: 1, opt: true, cost: 80, line: 'The nozzle out, soaked, blown through and flow-checked against the others.' },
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
})(typeof window !== 'undefined' ? window : globalThis);
