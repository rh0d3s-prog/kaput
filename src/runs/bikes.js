/* Full jobs: Bike shop (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the ride.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a shop tune before an event: hydraulic bleed with a bleed block in place of the pads, new pads, cassette in the parts washer, new chain checked against the cassette's speed, test ride.
  R.add({
    id: 'fj-bi-raceprep', shop: 'bikes', grade: 4,
    title: 'Race-day prep before the group ride',
    story: 'A road bike in for a brake bleed, new pads, a clean drivetrain and a new chain. The rider picks it up at 9:00 for the group ride.',
    scene: 'The shop at 7:00, before opening. One repair stand, a heated parts bath, and you. The bottle of brake fluid on the bench was left with its cap loose last week. The new chain came from a bulk box someone else sorted.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 10, unit: 'min', start: 420 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Look and measure' },
    lanes: [{ id: 'stand', name: 'Repair stand' }, { id: 'bath', name: 'Parts bath' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'fluid', name: 'Brake fluid', cost: 6, fresh: 12, line: 'The bottle with the loose cap.' },
      { id: 'chain', name: 'New chain', cost: 30, fresh: 35, line: 'From the bulk box.' },
      { id: 'pads', name: 'Brake pads', cost: 18, fresh: 18 }
    ],
    steps: [
      { id: 'strip', name: 'Strip the drivetrain', on: ['stand', 'you'], dur: 1, line: 'Old chain off, cassette off.' },
      { id: 'soak', name: 'Soak the cassette', on: ['bath'], dur: 3, after: ['strip'], line: 'In the warm degreaser. It looks after itself.' },
      { id: 'pads', name: 'Fit the new pads', on: ['stand', 'you'], dur: 1, uses: ['pads'], line: 'Old pads out, new pads in, spring clip back.' },
      { id: 'bleed', name: 'Bleed the rear brake', on: ['stand', 'you'], dur: 2, uses: ['fluid'], line: 'Syringe at the caliper, bleed cup at the lever.' },
      { id: 'refit', name: 'Refit cassette and chain', on: ['stand', 'you'], dur: 2, after: ['soak', 'strip'], uses: ['chain'], line: 'Rinse, dry, torque the lockring, size and join the chain.' },
      { id: 'ride', name: 'Index and test ride', on: ['you'], dur: 1, after: ['refit', 'bleed', 'pads'], line: 'Barrel adjuster, then a lap of the lot with hard stops.' }
    ],
    rules: [
      { k: 'first', a: 'bleed', b: 'pads', loss: 3, why: 'You bleed with a block in the caliper, not the pads. Fluid that drips on new pads soaks in, and an oily pad never bites again.' },
      { k: 'gap', a: 'soak', b: 'refit', max: 1, loss: 2, why: 'A cassette left wet out of the bath gathers grit and spots with rust. Rinse, dry and fit it straight away.' },
      { k: 'by', a: 'ride', t: 12, loss: 3, why: 'The rider was promised the bike at 9:00 for the group ride.' }
    ],
    faults: [
      { id: 'wet', name: 'The fluid had taken on water', k: 'bad', stock: 'fluid', loss: 4, why: 'This kind of brake fluid draws water from the air through a loose cap. Wet fluid boils on a long descent and the lever sinks to the bar.' },
      { id: 'wide', name: 'The chain was for fewer gears', k: 'bad', stock: 'chain', loss: 3, why: 'A chain made for fewer cogs is a little too wide. It rubs the next cog and skips under a hard push.' },
      { id: 'cold', name: 'The bath heater had failed', k: 'slow', lane: 'bath', add: 2, why: 'Cold degreaser cuts old grease far more slowly, so the soak runs long.' }
    ],
    checks: [
      { id: 'strip', name: 'Dip a test strip in the fluid', dur: 0, cost: 0, line: 'A paper strip that changes color with water content.', reads: { '': 'The strip stays pale.', wet: 'The strip turns dark brown.' } },
      { id: 'width', name: 'Measure the chain width', dur: 1, cost: 0, line: 'Calipers across the outer plates, against the spec sheet.', reads: { '': 'Matches the sheet for this cassette.', wide: 'Half a millimeter over the sheet for this cassette.' } },
      { id: 'feel', name: 'Put a hand on the bath', dur: 0, cost: 0, line: 'Feel the side of the tank.', reads: { '': 'Warm to the touch.', cold: 'Cool to the touch.' } }
    ],
    how: ['Why brake fluid goes bad on the shelf', 'Many hydraulic brakes use a fluid that pulls water out of the air. A cap left loose lets it soak up water for days. Water lowers the boiling point, so on a long descent the fluid boils, makes bubbles, and the lever sinks to the bar. A cheap test strip shows the water long before the brake does.']
  });

  // Real procedure: gluing tubulars: true the wheel, glue coats on the rim with drying between (hours to a day), a coat on the base tape, mount on a tacky last coat, pre-stretch on a dry rim, leave inflated to bond.
  R.add({
    id: 'fj-bi-tubular', shop: 'bikes', grade: 5,
    title: 'Glue tubulars for the race',
    story: 'Race wheels in at 6:00 am on Saturday: glue on new tubular tires and fit the wheels. The team van leaves for the race at 4:00 am Sunday.',
    scene: 'The shop on a damp Saturday. A truing stand and a drying rack by the window. The tin of rim glue was opened at the start of the season. The two tubulars came in a box that sat in the back for a while. Nobody turned the heat on last night.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 2, unit: 'hour', start: 360 }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Look and measure' },
    lanes: [{ id: 'true', name: 'Truing stand' }, { id: 'rack', name: 'Drying rack' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'glue', name: 'Rim glue', cost: 8, fresh: 14, line: 'The tin opened in spring.' },
      { id: 'tires', name: 'Two tubular tires', cost: 120, fresh: 130, line: 'The box from the back.' }
    ],
    steps: [
      { id: 'true', name: 'True the wheels', on: ['true', 'you'], dur: 1, line: 'Spoke key, a quarter turn at a time.' },
      { id: 'coat1', name: 'First coat of glue', on: ['you'], dur: 1, uses: ['glue'], line: 'A thin coat on each rim bed.' },
      { id: 'dry', name: 'Let the first coat dry', on: ['rack'], dur: 3, after: ['coat1'], line: 'Six hours on the rack in a warm shop. It looks after itself.' },
      { id: 'coat2', name: 'Second coat, rim and tire', on: ['you'], dur: 1, after: ['dry'], uses: ['glue'], line: 'Rim and tire base tape both.' },
      { id: 'mount', name: 'Stretch and mount the tires', on: ['you'], dur: 1, after: ['coat2'], uses: ['tires'], line: 'Valve first, roll the tire on, center it.' },
      { id: 'cure', name: 'Pump up and let cure', on: [], dur: 3, after: ['mount'], line: 'Hard pressure, hung up for the bond to set. It looks after itself.' },
      { id: 'fit', name: 'Fit wheels, set brakes', on: ['you'], dur: 1, after: ['cure'], line: 'Wheels in, brake pads to the new rims.' }
    ],
    rules: [
      { k: 'gap', a: 'coat2', b: 'mount', max: 0, loss: 4, why: 'The last coat must still be tacky when the tire goes on. Once it skins over, the tire sits on a dry film and can roll off in a hard corner.' },
      { k: 'by', a: 'fit', t: 11, loss: 3, why: 'The team van leaves at 4:00 am with or without the wheels.' }
    ],
    faults: [
      { id: 'glue', name: 'The glue had thickened in the tin', k: 'bad', stock: 'glue', loss: 4, why: 'Glue in a tin opened months ago loses its solvent. It goes on in lumps and never grips the base tape.' },
      { id: 'tape', name: 'One tire had a lifting base tape', k: 'bad', stock: 'tires', loss: 3, why: 'Old stock can have a base tape that peels from the tire. The glue holds the tape and the tire rolls off the tape.' },
      { id: 'damp', name: 'The shop was cold and damp', k: 'slow', lane: 'rack', add: 1, why: 'Glue dries by losing solvent. In a cold, damp room it gives it up slowly, so the first coat takes longer on the rack.' }
    ],
    cases: [[], ['glue'], ['tape'], ['damp'], ['damp', 'glue'], ['damp', 'tape']],
    checks: [
      { id: 'look', name: 'Look over the tin and the box', dur: 0, cost: 0, line: 'Lid off, box open, a quick look.', reads: { '': 'A tin half full, two tires folded in plastic.', glue: 'A tin half full, two tires folded in plastic.', tape: 'A tin half full, two tires folded in plastic.' } },
      { id: 'stir', name: 'Stir the glue', dur: 0, cost: 0, line: 'A stick to the bottom of the tin, then lift it.', reads: { '': 'Runs off the stick in a smooth ribbon.', glue: 'Hangs off the stick in thick strings.' } },
      { id: 'stretch', name: 'Stretch a tire on a spare rim', on: ['you'], dur: 1, cost: 0, line: 'Work it onto a dry rim, pump it hard, leave it a while and look along the seam.', reads: { '': 'The tape lies flat along the seam.', tape: 'The tape stands off the seam in one place.' } },
      { id: 'hygro', name: 'Read the wall gauge', dur: 0, cost: 0, line: 'The temperature and humidity dial by the door.', reads: { '': 'Room warm, the air dry.', damp: 'Room cold, the air heavy and damp.' } }
    ],
    how: ['How a tubular stays on', 'A tubular tire has no bead: glue holds it to the rim. The glue is built in coats, and the last coat must be tacky, not dry, when the tire goes on, so it bonds to the base tape. Old glue and a peeling base tape both look fine until the tire rolls in a corner. Cold, damp air slows every coat. Shops like days for the whole job; with one day, a wet one can push it past the van.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
