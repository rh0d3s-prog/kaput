/* Full jobs: Motorcycles (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the customer:
   right first time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: shim-under-bucket valve clearance check with an oil change (drain the oil hot, strip tank and
  // covers, let the engine cool, measure cold and swap shims, cover on, refill, sync the throttle bodies warm, ride).
  R.add({
    id: 'fj-mc-valves', shop: 'motorcycles', grade: 4,
    title: 'Valve check before a long tour',
    story: 'A rider leaves on a two-week tour tomorrow and rode in for the major service: oil, and the valve clearances checked and set. Done and test-ridden by 2:00.',
    scene: 'The bike rolls into the bay hot from the ride over. A shim kit and a valve cover gasket came from the parts counter this morning; the gasket bag was torn open on the shelf. The rider is waiting with a coffee.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 540 }, ticks: 12,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'eng', name: 'Engine running' }],
    stock: [
      { id: 'shims', name: 'Valve shims', cost: 30, fresh: 45, line: 'From a shim kit. Single shims from the dealer cost more.' },
      { id: 'gasket', name: 'Valve cover gasket', cost: 14, fresh: 16, line: 'The bag was torn open on the shelf.' },
      { id: 'oil', name: 'Oil and filter', cost: 40, fresh: 40 }
    ],
    steps: [
      { id: 'drain', name: 'Drain the oil', on: ['you'], dur: 1, line: 'It came in hot.' },
      { id: 'strip', name: 'Seat, tank and covers off', on: ['you'], dur: 1 },
      { id: 'cool', name: 'Let the engine cool', on: [], dur: 3, line: 'An hour and a half with a fan on it.' },
      { id: 'valves', name: 'Measure and shim the valves', on: ['you'], dur: 2, after: ['strip'], uses: ['shims'], line: 'Feeler gauges, then the cams out to swap shims where it is tight.' },
      { id: 'cover', name: 'Valve cover on', on: ['you'], dur: 1, after: ['valves'], uses: ['gasket'] },
      { id: 'fill', name: 'New filter and oil', on: ['you'], dur: 1, after: ['drain'], uses: ['oil'] },
      { id: 'sync', name: 'Warm up, sync the throttles', on: ['you', 'eng'], dur: 1, after: ['cover', 'fill'], line: 'Gauges on each intake, you turning the balance screw.' },
      { id: 'ride', name: 'Test ride', on: ['you'], dur: 2, after: ['sync'] }
    ],
    rules: [
      { k: 'by', a: 'drain', t: 2, loss: 1, why: 'Warm oil runs out thin and carries the grit with it. Let it cool and the dirty oil clings to the inside.' },
      { k: 'first', a: 'cool', b: 'valves', loss: 3, why: 'Clearances are set cold. A hot engine is bigger: set it hot and the gap closes up as it cools, and a valve that does not shut burns.' },
      { k: 'by', a: 'ride', t: 10, loss: 2, why: 'The rider was promised the bike at 2:00 to pack for the tour.' }
    ],
    faults: [
      { id: 'shim', name: 'A shim was marked wrong', k: 'bad', stock: 'shims', loss: 4, why: 'One shim in the kit was thicker than its number. Installed, that valve is too tight, and on a long tour it starts to burn.' },
      { id: 'gasket', name: 'The gasket was for another model', k: 'bad', stock: 'gasket', loss: 3, why: 'A gasket that does not sit in the groove weeps oil down the hot engine within a day.' }
    ],
    checks: [
      { id: 'bags', name: 'Read the parts bags', dur: 0, cost: 0, line: 'A glance at the labels.', reads: { '': 'The numbers on the bags match the order.', gasket: 'The numbers on the bags match the order.', shim: 'The numbers on the bags match the order.' } },
      { id: 'mic', name: 'Mic the new shims', dur: 1, cost: 0, line: 'Every shim you might use, under the micrometer.', reads: { '': 'Each one measures what is etched on it.', shim: 'One measures thicker than what is etched on it.' } },
      { id: 'lay', name: 'Lay the gasket in the cover', dur: 1, cost: 0, line: 'Press it into the groove before it goes on.', reads: { '': 'It sits in the groove all the way around.', gasket: 'It stands out of the groove at one end.' } }
    ],
    how: ['Why valves are set cold', 'A valve must close fully to pass its heat into the head. The small gap in the valve train makes sure it does, and the book gives that gap for a cold engine, because metal grows as it warms. Measure hot and the gap looks bigger than it is: set to it and the valve is held open when cold, and burns. The oil wants the opposite: it drains best hot. So the oil comes out first, and the valves wait for the engine to cool.']
  });

  // Real procedure: front brake overhaul with new braided hoses (pistons out, bores cleaned, new seals wetted with fluid,
  // hoses on new copper washers, vacuum fill, bleed, then the lever tied back for a while so the last bubbles climb).
  R.add({
    id: 'fj-mc-brakes', shop: 'motorcycles', grade: 4,
    title: 'New front brakes before the pass',
    story: 'A sport bike with sticky front calipers and old rubber hoses. New seals, braided hoses, bled and ridden by 12:30. The rider heads over the mountains after lunch.',
    scene: 'A small shop with a vacuum bleeder on the air line. The seal kit came from an online seller, and the bag says it fits many models. The copper washers for the hose bolts live in a jar on the shelf, with no lid and no label. The bleeder has been slow to pull a vacuum since the cold weather.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 540 }, ticks: 17,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'vac', name: 'Vacuum bleeder' }],
    stock: [
      { id: 'kit', name: 'Caliper seal kit', cost: 24, fresh: 48, line: 'From an online seller. The dealer kit costs twice as much.' },
      { id: 'wash', name: 'Copper washers', cost: 1, fresh: 8, line: 'From the jar on the shelf.' },
      { id: 'fluid', name: 'Brake fluid', cost: 9, fresh: 9, line: 'A sealed bottle.' }
    ],
    steps: [
      { id: 'strip', name: 'Calipers and old hoses off', on: ['you'], dur: 1, line: 'Covers on the paint: brake fluid strips it.' },
      { id: 'clean', name: 'Clean pistons and bores', on: ['you'], dur: 2, after: ['strip'], line: 'Pistons out, the seal grooves picked clean.' },
      { id: 'seals', name: 'New seals, pistons in', on: ['you'], dur: 1, after: ['clean'], uses: ['kit'], line: 'Wet with fresh fluid, pushed in square by hand.' },
      { id: 'hoses', name: 'Hang the new hoses', on: ['you'], dur: 1, after: ['strip'], uses: ['wash'], line: 'A washer on each side of every fitting.' },
      { id: 'mount', name: 'Calipers on, torque it all', on: ['you'], dur: 1, after: ['seals', 'hoses'] },
      { id: 'fill', name: 'Pull fluid through', on: ['vac'], dur: 2, after: ['mount'], uses: ['fluid'], line: 'Its own bottle keeps the reservoir full. It looks after itself.' },
      { id: 'bleed', name: 'Bleed each caliper', on: ['you', 'vac'], dur: 1, after: ['fill'] },
      { id: 'tie', name: 'Tie the lever back', on: [], dur: 2, after: ['bleed'], opt: true, line: 'A strap around the lever and the grip. It looks after itself.' },
      { id: 'ride', name: 'Bed the pads, test ride', on: ['you'], dur: 1, after: ['bleed'] }
    ],
    rules: [
      { k: 'gap', a: 'clean', b: 'seals', max: 0, loss: 2, why: 'A bare, clean bore picks up dust and lint in minutes, and one hair under a seal lets it weep. Seal it while it is clean.' },
      { k: 'first', a: 'tie', b: 'ride', loss: 3, why: 'New hoses hold tiny bubbles that no bleeding moves. Hold the lever back and they climb and gather at the top, then slip out into the reservoir when you let go. Skip it and the lever is soft on the first long descent.' },
      { k: 'by', a: 'ride', t: 14, loss: 3, why: 'The rider wants to be over the pass before the afternoon storms.' }
    ],
    faults: [
      { id: 'size', name: 'The seals were a size off', k: 'bad', stock: 'kit', loss: 4, why: 'A seal that is too thick grips its piston and will not let it back. The brake drags, gets hot and fades on the mountain.' },
      { id: 'used', name: 'A used washer was in the jar', k: 'bad', stock: 'wash', loss: 3, why: 'Copper seals by crushing once. A washer that has been crushed before is hard, so the joint weeps under a firm pull.' },
      { id: 'slow', name: 'The bleeder had a split hose', k: 'slow', lane: 'vac', add: 1, why: 'A split in its hose lets in air, so the bleeder pulls a poor vacuum and each job on it runs long.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the parts', dur: 0, cost: 0, line: 'The bag and the jar.', reads: { '': 'Four seals, two sizes. The copper is clean and bright.', size: 'Four seals, two sizes. The copper is clean and bright.', used: 'Four seals, two sizes. The copper is clean and bright.' } },
      { id: 'lay', name: 'Compare new and old seals', dur: 1, cost: 0, line: 'Calipers across each one, beside the one that came out or the book.', reads: { '': 'The same thickness, every one.', size: 'The new ones are a third of a millimeter thicker.' } },
      { id: 'face', name: 'Washers under a loupe', dur: 0, cost: 0, line: 'Both faces of each, under the bench light.', reads: { '': 'Flat, plain faces on all of them.', used: 'One has a ring pressed into its face.' } },
      { id: 'cap', name: 'Thumb over the bleeder hose', dur: 0, cost: 0, line: 'Air on, thumb on the end, watch the needle.', reads: { '': 'The needle snaps over and stays.', slow: 'The needle creeps halfway and hangs there.' } }
    ],
    how: ['Why a mechanic ties the brake lever back', 'Brake fluid does not squash, but air does, so a bubble makes the lever soft. A vacuum pulls most of the air out. The last tiny bubbles cling to the inside of new hoses. Hold the lever back for half an hour and tap the hoses, and many of them drift up to the master cylinder. Copper washers seal by being crushed, once. A used one looks fine but is already hard and flat. The ring pressed into its face is the giveaway.']
  });

  // Real procedures: activating a dry-charged battery (fill with its acid, stand 20 to 60 minutes, then a full charge)
  // while a tubeless tire gets an inside patch (buff, cement, let it flash dry, patch, mount, balance).
  R.add({
    id: 'fj-mc-flat', shop: 'motorcycles', grade: 5,
    title: 'Flat and a dead battery, mid-tour',
    story: 'A touring rider limped in with a nail in the rear tire and a battery that died at the gas station. Patch the tire, put in a new battery, and get them back on the road by 3:30.',
    scene: 'You and an apprentice. The new battery comes dry, with its acid pack in the box, and the box was crushed in shipping. The patch kit is from the drawer; its tube of cement was opened some time ago. The shop charger is an old one.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 840 }, ticks: 12,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'help', name: 'Apprentice' }, { id: 'chg', name: 'Charger' }],
    stock: [
      { id: 'batt', name: 'New battery', cost: 80, fresh: 95, line: 'Dry, with its acid pack. The box was crushed.' },
      { id: 'kit', name: 'Patch kit', cost: 6, fresh: 15, line: 'From the drawer. The cement was opened some time ago.' }
    ],
    steps: [
      { id: 'acid', name: 'Fill the new battery', on: ['help'], dur: 1, uses: ['batt'], line: 'Acid into each cell, carefully.' },
      { id: 'stand', name: 'Let the battery stand', on: [], dur: 2, after: ['acid'], opt: true, line: 'Twenty minutes for the plates to soak up the acid.' },
      { id: 'charge', name: 'Charge the battery', on: ['chg'], dur: 2, after: ['acid'], line: 'It looks after itself.' },
      { id: 'wheel', name: 'Rear wheel out', on: ['you', 'help'], dur: 1, line: 'A heavy tourer: one lifts, one pulls the axle.' },
      { id: 'cement', name: 'Tire off, buff and cement', on: ['you'], dur: 2, after: ['wheel'], uses: ['kit'], line: 'Find the hole, buff the inside around it, brush on the cement.' },
      { id: 'dry', name: 'Let the cement dry', on: [], dur: 1, after: ['cement'] },
      { id: 'patch', name: 'Patch, mount and balance', on: ['you'], dur: 2, after: ['dry'], uses: ['kit'] },
      { id: 'refit', name: 'Wheel and battery in', on: ['you', 'help'], dur: 1, after: ['patch', 'charge'] },
      { id: 'ride', name: 'Check it over, ride it', on: ['you'], dur: 1, after: ['refit'] }
    ],
    rules: [
      { k: 'first', a: 'stand', b: 'charge', loss: 2, why: 'A new battery charged the minute it is filled never takes up its full capacity: the plates need time in the acid first.' },
      { k: 'gap', a: 'dry', b: 'patch', max: 0, loss: 2, why: 'The patch goes on as soon as the cement is dry to the touch. Left longer, dust settles on it and the patch lifts at the edge.' },
      { k: 'by', a: 'ride', t: 9, loss: 3, why: 'The rider has a motel booked two hundred miles on and must leave by 3:30.' }
    ],
    faults: [
      { id: 'cell', name: 'The new battery was cracked', k: 'bad', stock: 'batt', loss: 4, why: 'A crack from the crushed box seeps acid. It fails within days, and the acid eats the frame under it.' },
      { id: 'cem', name: 'The cement had thickened', k: 'bad', stock: 'kit', loss: 4, why: 'Old cement does not bond the patch to the tire. It holds in the shop and peels at highway speed.' },
      { id: 'slow', name: 'The old charger was slow', k: 'slow', lane: 'chg', add: 2, why: 'An old charger with no boost puts in a trickle: the charge runs long.' }
    ],
    cases: [[], ['cell'], ['cem'], ['slow'], ['cell', 'slow'], ['cem', 'slow']],
    checks: [
      { id: 'look', name: 'Look over the box and kit', dur: 0, cost: 0, line: 'A quick look at both.', reads: { '': 'The box is crushed at a corner. The kit is all there.', cell: 'The box is crushed at a corner. The kit is all there.', cem: 'The box is crushed at a corner. The kit is all there.' } },
      { id: 'case', name: 'Inspect the battery case', dur: 1, cost: 0, line: 'Out of the box, under a light, every face.', reads: { '': 'Clean, square, no marks.', cell: 'A hairline runs down one end.' } },
      { id: 'squeeze', name: 'Squeeze out some cement', dur: 1, cost: 0, line: 'A dab on a scrap of rubber.', reads: { '': 'Thin and wet, it spreads easily.', cem: 'Thick and stringy, it drags.' } }
    ],
    how: ['Why a new battery waits', 'A battery shipped dry has plates that have never seen acid. Filled, they need a while to soak it up before any current goes in, or the plates never take a full charge and the battery dies early. A patch is the same kind of wait: the cement must flash dry first, but not sit long. The trick is to start the slow things first: fill the battery before the wheel comes out, so it stands and charges while you patch.']
  });

  // Real procedure: getting a road bike ready for a track day (glycol-free coolant, race wheels, safety wire, track pads,
  // the tech inspection, tire warmers for about an hour, pressures set hot and straight out).
  R.add({
    id: 'fj-mc-trackday', shop: 'motorcycles', grade: 5,
    title: 'First session at nine',
    story: 'A customer has booked a track day. At the circuit, get his street bike through inspection and out on hot tires for the first session at 9:10.',
    scene: 'A pit garage at 7:00, you and an apprentice. The race wheels came with a set of tires from the back of someone\'s trailer. The jug of track coolant was mixed at the shop by somebody who did not label it. The tire warmers are borrowed, and the lender said one of them "takes its time". The inspector shuts his table at 8:10.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 420 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'help', name: 'Apprentice' }, { id: 'warm', name: 'Tire warmers' }],
    stock: [
      { id: 'tires', name: 'Race tires', cost: 120, fresh: 260, line: 'Already on the wheels. The tire truck in the paddock sells and mounts new ones.' },
      { id: 'cool', name: 'Track coolant', cost: 4, fresh: 18, line: 'A jug from the shop with no label.' }
    ],
    steps: [
      { id: 'flush', name: 'Flush, fill with the jug', on: ['you'], dur: 2, uses: ['cool'], line: 'Road coolant out, two rinses, then the jug.' },
      { id: 'pads', name: 'Track pads in', on: ['help'], dur: 2 },
      { id: 'wheels', name: 'Race wheels on', on: ['you', 'help'], dur: 1, after: ['pads'], uses: ['tires'] },
      { id: 'wire', name: 'Safety wire the drain plug', on: ['you'], dur: 1, after: ['flush'] },
      { id: 'heat', name: 'Heat the tires', on: ['warm'], dur: 4, after: ['wheels'], line: 'Covers on, bike on its stands. It looks after itself.' },
      { id: 'tech', name: 'Through inspection', on: ['you', 'help', 'warm'], dur: 1, after: ['wheels', 'wire'], line: 'Covers off: he spins both wheels and squeezes everything.' },
      { id: 'press', name: 'Set the hot pressures', on: ['you'], dur: 1, after: ['heat', 'tech'], line: 'One cover off at a time, gauge, cover back on.' },
      { id: 'out', name: 'Warm it up and send him out', on: ['you', 'help'], dur: 1, after: ['press'] }
    ],
    rules: [
      { k: 'gap', a: 'heat', b: 'press', max: 0, loss: 3, why: 'Race rubber grips only when it is hot all the way through. Off the warmers it loses that in minutes, and the first corner is where a cold tire lets go.' },
      { k: 'by', a: 'tech', t: 7, loss: 3, why: 'The inspector shuts his table at 8:10. No sticker, no first session.' },
      { k: 'by', a: 'out', t: 13, loss: 3, why: 'The gate opens at 9:10 for twenty minutes, and a late bike waits an hour.' }
    ],
    faults: [
      { id: 'old', name: 'The tires had gone hard', k: 'bad', stock: 'tires', loss: 4, why: 'Race rubber hardens with age and with every heating. It looks new and slides like wood. He would find out at the first fast corner.' },
      { id: 'glycol', name: 'The jug held antifreeze', k: 'bad', stock: 'cool', loss: 4, why: 'Tracks ban antifreeze: it is slippery and will not wash off the pavement. One spill and the day stops for everyone, and he is sent home.' },
      { id: 'slow', name: 'One warmer was half dead', k: 'slow', lane: 'warm', add: 1, why: 'Half the element in one cover has burned out, so that tire takes longer to heat through.' }
    ],
    cases: [[], ['old'], ['glycol'], ['slow'], ['old', 'slow'], ['glycol', 'slow']],
    checks: [
      { id: 'look', name: 'Look it all over', dur: 0, cost: 0, line: 'The tread, the jug, the covers.', reads: { '': 'Plenty of tread. The jug is clear and pink.', old: 'Plenty of tread. The jug is clear and pink.', glycol: 'Plenty of tread. The jug is clear and pink.' } },
      { id: 'duro', name: 'Press a gauge in the rubber', on: ['help'], dur: 1, cost: 0, line: 'A hardness gauge, at four places on each tire.', reads: { '': 'Reads 55 all the way around.', old: 'Reads 74 all the way around.' } },
      { id: 'refr', name: 'A drop on the refractometer', dur: 0, cost: 0, line: 'The little telescope that reads a freezing point.', reads: { '': 'Freezes at 32 F, like water.', glycol: 'Freezes at 5 F below zero.' } },
      { id: 'plug', name: 'Plug in the empty warmers', on: ['warm'], dur: 1, cost: 0, line: 'Laid out on the bench for ten minutes, then a hand along each one.', reads: { '': 'Both hot from end to end.', slow: 'One is hot for half its length, then cool.' } }
    ],
    how: ['Why race tires get an electric blanket', 'Race rubber is made to grip hot. A cold one is slick, so teams wrap the tires in heated covers for most of an hour, until the heat reaches the cords. Pressure rises with heat, so it is set hot, right before the bike goes out. The rest is what inspectors look for: plugs wired so they cannot unscrew, and no antifreeze, because a spill stays slippery for hours. Tread tells you how worn a tire is. It says nothing about how hard the rubber has become.']
  });

  // Master class. Real cases (docs/research/master-class/vehicles.md): case M1, a freshly rebuilt Norton Commando that
  // died ten minutes into every ride and ran again after cooling, all new parts, fuel attacked first, the battery at
  // 12.57 V resting and 11.91 V with the lights; found as a cracked crimp in the new ignition kit's wiring. And the
  // recurring patterns from the same notes: a pickup coil that fails hot and tests fine cold (restarts after cooling),
  // and a blocked tank vent that cuts it out after a while. Spark at the moment it dies tells fuel from ignition.
  R.add({
    id: 'fj-mc-hotstall', shop: 'motorcycles', grade: 6,
    title: 'Dies ten minutes in, runs when cool',
    story: 'A freshly rebuilt twin sputters and dies about ten minutes into every ride, then starts again once it cools. The owner already cleaned the fuel system. He needs it by 5:00.',
    scene: 'Nearly every part is new: an electronic ignition kit, the coil, both carbs, the fuel lines. The owner cleaned the tank, screens and filters and put in fresh fuel; it ran ten minutes, then quit again. He is sure it is fuel. His note says the battery read 12.6 V at rest and 11.9 V with the lights on.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 940 }, ticks: 14,
    words: { card: 'Job card', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'hot', name: 'Hot from a ride' }],
    stock: [],
    steps: [
      { id: 'wire', name: 'Remake the kit wiring', on: ['you'], dur: 3, opt: true, cost: 30, line: 'Every crimp in the new ignition loom cut out, soldered and sleeved.' },
      { id: 'pickup', name: 'Put in a new pickup coil', on: ['you'], dur: 3, opt: true, cost: 150, line: 'The trigger behind the timing cover, then the timing set again.' },
      { id: 'vent', name: 'Clear the tank vent', on: ['you'], dur: 2, opt: true, cost: 10, line: 'The tank drained and off, the cap stripped, the vent hole blown through, a new seal.' },
      { id: 'back', name: 'Ride it and hand back', on: ['you'], dur: 1, line: 'Around the block, then the keys back to the owner. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 8, loss: 2, why: 'The owner was promised the bike at 5:00 to ride home.' }
    ],
    faults: [
      { id: 'crimp', name: 'A kit crimp parts when warm', k: 'cause', when: ['hot'], tries: 2, fix: ['wire'], loss: 8,
        why: 'A crimp in the new ignition loom is cracked through. Cold, the halves touch; as it warms they part and the spark stops. Until it is remade, the bike strands him again.' },
      { id: 'pick', name: 'The pickup coil opens when hot', k: 'cause', when: ['hot'], tries: 2, fix: ['pickup'], loss: 8,
        why: 'A winding inside the pickup opens as it warms, so the ignition never hears when to fire. Cold it meters fine. Until it is replaced, the bike comes back.' },
      { id: 'vent', name: 'The tank vent is blocked', k: 'cause', when: ['hot'], fix: ['vent'], loss: 8,
        why: 'Air cannot get into the tank, so a vacuum builds as fuel is used and the carbs run dry after a few miles. Until the vent is cleared, it comes back.' }
    ],
    cases: [['crimp'], ['pick'], ['vent']],
    checks: [
      { id: 'cold', name: 'Meter the pickup coil, cold', dur: 1, cost: 0, line: 'Engine cold, the pickup unplugged, a meter across its two wires.',
        reads: { '': '190 ohms: inside the book\'s 150 to 250.', pick: '190 ohms: inside the book\'s 150 to 250.' } },
      { id: 'ride', name: 'Ride till it quits, test spark', dur: 2, cost: 10, again: 3, adds: ['hot'], line: 'Twenty minutes around the block, a spark tester in your pocket for the moment it stops.',
        reads: { '': 'Ran the whole twenty minutes. A strong spark at the end.', crimp: 'Sputtered and died at eleven minutes. No spark at the plug.', pick: 'Sputtered and died at eleven minutes. No spark at the plug.', vent: 'Sputtered and died at eleven minutes. A strong spark at the plug.' } },
      { id: 'hot', name: 'Meter the pickup hot', dur: 2, cost: 10, again: 2, adds: ['hot'], line: 'Ride it twenty minutes, pull over, unplug the pickup and meter it right at its own plug.',
        reads: { '': '205 ohms: inside the book\'s 150 to 250.', pick: 'Open circuit: the meter shows nothing at all.' } },
      { id: 'idle', name: 'Run it an hour, spark light on', dur: 6, cost: 10, watch: true, adds: ['hot'], line: 'On the stand at a fast idle with a shop fan on it, an inline spark light clipped to a lead.',
        reads: { '': 'Idled the hour. The light flashed steady throughout.', crimp: 'Died at fourteen minutes; the spark light went dark first.', pick: 'Died at fourteen minutes; the spark light went dark first.', vent: 'Died at fourteen minutes; the light kept flashing as it slowed.' } }
    ],
    how: ['Why you test it the moment it dies', 'A stall that comes after ten minutes and goes away when the bike cools is heat, and fuel and spark fail the same way to the rider. So catch it in the act: a spark tester right when it quits tells fuel from ignition. A part that opens when hot often meters fine cold, and a crack may hold one ride and part the next. One clean ride proves little. Make it fail, test it hot, then prove the fix the same way.']
  });

  // Master class. Real case (docs/research/master-class/vehicles.md): case M3, a BMW HP2 with no fuel pressure whose known
  // weak part, the pump controller, was replaced first with no change, and whose pump ran normally in a bucket on 12 V,
  // which cleared it wrongly: it drew more than the controller allows. Plus the pattern from other owners of that family:
  // water stands in the controller's well, the pins corrode, and the bike stalls "after 1 to 50 miles".
  R.add({
    id: 'fj-mc-bucket', shop: 'motorcycles', grade: 6,
    title: 'The pump that passed its test',
    story: 'An adventure bike stalls anywhere from one to fifty miles out, then starts again later. It has a new pump controller. The rider sails on the 5:00 ferry.',
    scene: 'The fuel pump sits in the tank and is run by a small controller in a well on top of it, under the seat. Controllers on this model are known for trouble, so the last shop put in a new one. No change. Then they took the pump out, ran it in a bucket of fuel off a battery, and wrote "pump perfect, 4 A" on the ticket. The rider crossed two rivers and a week of rain to get here.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 20, unit: 'min', start: 820 }, ticks: 15,
    words: { card: 'Job card', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'load', name: 'Pump at full pressure' }, { id: 'wet', name: 'Water in the well' }],
    stock: [],
    steps: [
      { id: 'pump', name: 'Put in a new fuel pump', on: ['you'], dur: 4, opt: true, cost: 320, line: 'Tank drained, pump unit out, new pump and strainer in, sealed up and checked for drips.' },
      { id: 'ctrl', name: 'Put in another controller', on: ['you'], dur: 2, opt: true, cost: 240, line: 'From a different supplier than the last one.' },
      { id: 'pins', name: 'New pins, seal the well', on: ['you'], dur: 3, opt: true, cost: 45, line: 'Both plugs repinned, a fresh gasket, and the drain hole in the well cleared.' },
      { id: 'back', name: 'Ride it and hand back', on: ['you'], dur: 1, line: 'Up the coast road and back, then the keys. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 9, loss: 2, why: 'The ferry loads at 4:40, and the next one is on Thursday.' }
    ],
    faults: [
      { id: 'drag', name: 'The pump draws too much at pressure', k: 'cause', when: ['load'], tries: 2, fix: ['pump'], loss: 8,
        why: 'The pump is worn and binds when it has to push against pressure. It draws more than the controller allows, so the controller shuts it off to save itself. In a bucket it pushes against nothing.' },
      { id: 'early', name: 'The new controller cuts out early', k: 'cause', when: ['load'], tries: 2, fix: ['ctrl'], loss: 8,
        why: 'The replacement trips at a normal draw. It went in last week and was never proved, so everyone has treated it as the one part that must be good.' },
      { id: 'green', name: 'Corroded pins in the controller plug', k: 'cause', when: ['wet'], tries: 2, fix: ['pins'], loss: 8,
        why: 'Water stands in the well because its drain is blocked, and the pins have gone green. A splash is enough to drop the power to the pump. A new controller plugs into the same pins.' }
    ],
    cases: [['drag'], ['early'], ['green']],
    checks: [
      { id: 'bucket', name: 'Run the pump in a bucket', dur: 1, cost: 10, line: 'Pump out, hung in a bucket of fuel, wired straight to a battery with an ammeter.',
        reads: { '': 'It hums along at 4 A.', drag: 'It hums along at 4 A.' } },
      { id: 'tee', name: 'Run it with a gauge teed in', dur: 1, cost: 10, again: 3, adds: ['load'], line: 'Twenty minutes at a fast idle with hard twists of the throttle, a pressure gauge in the fuel line.',
        reads: { '': 'Holds 50 psi the whole time.', drag: 'Holds 50 psi, then drops to nothing and the engine dies.', early: 'Holds 50 psi, then drops to nothing and the engine dies.' } },
      { id: 'amps', name: 'Same run, pump on a bypass', dur: 1, cost: 10, again: 2, adds: ['load'], line: 'A fused lead from the battery feeds the pump around its controller, with an ammeter in it.',
        reads: { '': 'Holds 50 psi. The ammeter sits at 5 A.', drag: 'Holds 50 psi. The ammeter climbs from 5 A to 12 A.' } },
      { id: 'spray', name: 'Run it, spray the well', dur: 1, cost: 10, again: 3, adds: ['wet'], line: 'Engine idling, seat off, a garden sprayer on the well for twenty minutes.',
        reads: { '': 'Idles on as if nothing happened.', green: 'It stumbles twice, then dies. Dead fuel pump, live ignition.' } },
      { id: 'log', name: 'Two hours out with a logger', dur: 6, cost: 10, watch: true, adds: ['load', 'wet'], line: 'A logger on the pump feed, taped to the tank, up the pass and through the ford.',
        reads: { '': 'No cuts in the whole run.', drag: 'One cut, at mile 31, just after the draw passed 11 A.', early: 'One cut, at mile 31, with the draw at 5 A.', green: 'One cut, at mile 9, in the ford.' } }
    ],
    how: ['Why a good pump in a bucket proves little', 'A pump in a bucket pushes fuel against nothing. On the bike it pushes against 50 psi, and a tired one works so hard that it draws two or three times as much. The controller sees that and cuts it off. So the bucket test was true and answered the wrong question. Test a part where it lives, under its real load. A bypass lead takes the controller out of the picture: if the pump then runs at a normal draw, the pump is fine. And a part put in last week is a suspect like any other.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
