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
    story: 'A rider leaves on a two-week tour tomorrow and rode in for the major service: oil, and the valve clearances checked and set. Done and test-ridden by 10:40.',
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
      { id: 'cool', name: 'Let the engine cool', on: [], dur: 3, line: 'Half an hour with a fan on it.' },
      { id: 'valves', name: 'Measure and shim the valves', on: ['you'], dur: 2, after: ['strip'], uses: ['shims'], line: 'Feeler gauges, then the cams out to swap shims where it is tight.' },
      { id: 'cover', name: 'Valve cover on', on: ['you'], dur: 1, after: ['valves'], uses: ['gasket'] },
      { id: 'fill', name: 'New filter and oil', on: ['you'], dur: 1, after: ['drain'], uses: ['oil'] },
      { id: 'sync', name: 'Warm up, sync the throttles', on: ['you', 'eng'], dur: 1, after: ['cover', 'fill'], line: 'Gauges on each intake, you turning the balance screw.' },
      { id: 'ride', name: 'Test ride', on: ['you'], dur: 2, after: ['sync'] }
    ],
    rules: [
      { k: 'by', a: 'drain', t: 2, loss: 1, why: 'Warm oil runs out thin and carries the grit with it. Let it cool and the dirty oil clings to the inside.' },
      { k: 'first', a: 'cool', b: 'valves', loss: 3, why: 'Clearances are set cold. A hot engine is bigger: set it hot and the gap closes up as it cools, and a valve that does not shut burns.' },
      { k: 'by', a: 'ride', t: 10, loss: 2, why: 'The rider was promised the bike at 10:40 to pack for the tour.' }
    ],
    faults: [
      { id: 'shim', name: 'A shim was marked wrong', k: 'bad', stock: 'shims', loss: 4, why: 'One shim in the kit was thicker than its number. Fitted, that valve is too tight, and on a long tour it starts to burn.' },
      { id: 'gasket', name: 'The gasket was for another model', k: 'bad', stock: 'gasket', loss: 3, why: 'A gasket that does not sit in the groove weeps oil down the hot engine within a day.' }
    ],
    checks: [
      { id: 'bags', name: 'Read the parts bags', dur: 0, cost: 0, line: 'A glance at the labels.', reads: { '': 'The numbers on the bags match the order.', gasket: 'The numbers on the bags match the order.', shim: 'The numbers on the bags match the order.' } },
      { id: 'mic', name: 'Mic the new shims', dur: 1, cost: 0, line: 'Every shim you might use, under the micrometer.', reads: { '': 'Each one measures what is etched on it.', shim: 'One measures thicker than what is etched on it.' } },
      { id: 'lay', name: 'Lay the gasket in the cover', dur: 1, cost: 0, line: 'Press it into the groove before it goes on.', reads: { '': 'It sits in the groove all the way round.', gasket: 'It stands out of the groove at one end.' } }
    ],
    how: ['Why valves are set cold', 'A valve must close fully to pass its heat into the head. The small gap in the valve train makes sure it does, and the book gives that gap for a cold engine, because metal grows as it warms. Measure hot and the gap looks bigger than it is: set to it and the valve is held open when cold, and burns. The oil wants the opposite: it drains best hot. So the oil comes out first, and the valves wait for the engine to cool.']
  });

  // Real procedures: activating a dry-charged battery (fill with its acid, stand 20 to 60 minutes, then a full charge)
  // while a tubeless tire gets an inside patch (buff, cement, let it flash dry, patch, mount, balance).
  R.add({
    id: 'fj-mc-flat', shop: 'motorcycles', grade: 5,
    title: 'Flat and a dead battery, mid-tour',
    story: 'A touring rider limped in with a nail in the rear tire and a battery that died at the gas station. Patch the tire, fit a new battery, and get them back on the road by 3:30.',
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
      { id: 'cem', name: 'The cement had thickened', k: 'bad', stock: 'kit', loss: 4, why: 'Old cement does not vulcanize the patch to the tire. It holds in the shop and peels at highway speed.' },
      { id: 'slow', name: 'The old charger was slow', k: 'slow', lane: 'chg', add: 2, why: 'An old charger with no boost puts in a trickle: the charge runs long.' }
    ],
    cases: [[], ['cell'], ['cem'], ['slow'], ['cell', 'slow'], ['cem', 'slow']],
    checks: [
      { id: 'look', name: 'Look over the box and kit', dur: 0, cost: 0, line: 'A quick look at both.', reads: { '': 'The box is crushed at a corner. The kit is all there.', cell: 'The box is crushed at a corner. The kit is all there.', cem: 'The box is crushed at a corner. The kit is all there.' } },
      { id: 'case', name: 'Inspect the battery case', dur: 1, cost: 0, line: 'Out of the box, under a light, every face.', reads: { '': 'Clean, square, no marks.', cell: 'A hairline line runs down one end.' } },
      { id: 'squeeze', name: 'Squeeze out some cement', dur: 1, cost: 0, line: 'A dab on a scrap of rubber.', reads: { '': 'Thin and wet, it spreads easily.', cem: 'Thick and stringy, it drags.' } }
    ],
    how: ['Why a new battery waits', 'A battery shipped dry has plates that have never seen acid. Filled, they need a while to soak it up before any current goes in, or the plates never take a full charge and the battery dies early. A patch is the same kind of wait: the cement must flash dry first, but not sit long. The trick is to start the slow things first: fill the battery before the wheel comes out, so it stands and charges while you patch.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
