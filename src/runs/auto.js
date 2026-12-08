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
    story: 'A sedan came in running hot, coolant weeping from the water pump. Fit the new pump and have it back by 10:30 so the owner can drive to work.',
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
      { id: 'cure', name: 'Let the sealant cure', on: [], dur: 6, after: ['fit'], opt: true, line: 'The tube asks for an hour before it sees coolant.' },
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
    how: ['Why sealant has two clocks', 'Gasket sealant cures from the air. First it skins over, in minutes: parts must go together before that, or the skin keeps it from bonding. Then it cures through, over an hour for a quick-return sealant and a day for the rest: coolant or oil on it before then washes it out of the joint. An old tube may have started to set already. A test bead on card shows it before it is on the engine.']
  });

  // Real procedure: AC condenser replacement (recover the charge, bumper cover off, swap condenser and receiver drier
  // with oiled O-rings, evacuate at once, 30-minute vacuum hold for leaks, charge by weight, vent temperature test).
  R.add({
    id: 'fj-au-ac', shop: 'auto', grade: 5,
    title: 'AC condenser on a delivery van',
    story: 'A delivery van with no cold air: a stone holed the AC condenser. Fit the new one, charge it, and have the van back to the driver by 3:20.',
    scene: 'Your bay, an apprentice, and the AC machine that recovers, vacuums and charges. The condenser came in a dented box. The bottle of compressor oil on the cart was opened last week, and the cap was found loose. The machine was slow to pull down on the last car, or so the apprentice says.',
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
      { k: 'gap', a: 'pull', b: 'fit', max: 1, loss: 1, why: 'Open AC lines take in damp air and grit. Cap them and fit the new parts within minutes, not after a break.' },
      { k: 'gap', a: 'fit', b: 'vac', max: 0, loss: 2, why: 'An uncapped drier soaks up water from the air. Get the vacuum on it straight away or it is full before it starts work.' },
      { k: 'first', a: 'hold', b: 'charge', loss: 2, why: 'A vacuum that creeps back up means a leak. Charge without watching it hold and the new gas leaks straight out.' },
      { k: 'by', a: 'test', t: 14, loss: 3, why: 'The driver has an evening route and comes back at 3:20.' }
    ],
    faults: [
      { id: 'cond', name: 'The new condenser had a pinhole', k: 'bad', stock: 'cond', loss: 4, why: 'A tube cracked in shipping leaks the charge out in days: the van comes back warm.' },
      { id: 'oil', name: 'The oil had taken on water', k: 'bad', stock: 'oil', loss: 3, why: 'Compressor oil soaks water from the air. Wet oil makes acid in the system and shortens the compressor\'s life.' },
      { id: 'slow', name: 'The machine was pulling down slowly', k: 'slow', lane: 'mach', add: 1, why: 'Spent oil in the machine\'s vacuum pump: every job on it runs long.' }
    ],
    cases: [[], ['cond'], ['oil'], ['slow'], ['cond', 'slow'], ['oil', 'slow']],
    checks: [
      { id: 'look', name: 'Look over the parts cart', dur: 0, cost: 0, line: 'The box, the fins, the oil bottle.', reads: { '': 'A few bent fins. The oil looks clear.', cond: 'A few bent fins. The oil looks clear.', oil: 'A few bent fins. The oil looks clear.' } },
      { id: 'press', name: 'Pressure-test the condenser', dur: 1, cost: 0, line: 'Cap it, fill it with dry nitrogen, watch the gauge.', reads: { '': 'The gauge holds steady.', cond: 'The gauge creeps down.' } },
      { id: 'strip', name: 'Moisture test on the oil', dur: 1, cost: 0, line: 'A drop of oil in the test vial, shaken, and ten minutes for the color.', reads: { '': 'The fluid stays blue.', oil: 'The fluid turns pink.' } }
    ],
    how: ['Why an open AC system is on the clock', 'An AC system must be dry inside. The drier holds a bead that soaks up water, and it starts the moment it is uncapped. A deep vacuum boils the rest of the water out, but only if the pump is pulling well. Water left inside mixes with the oil and makes acid, which eats the compressor from the inside. That is why the oil bottle stays capped and the vacuum goes on right away.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
