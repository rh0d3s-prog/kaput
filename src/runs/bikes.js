/* Full jobs: Bike shop (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the ride.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a shop tune before an event: hydraulic bleed with a bleed block in place of the pads, new pads, cassette in the parts washer, new chain checked against the cassette's speed, test ride.
  R.add({
    id: 'fj-bi-raceprep', shop: 'bikes', grade: 4,
    title: 'Tune-up before the group ride',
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
      { id: 'pads', name: 'Put in the new pads', on: ['stand', 'you'], dur: 1, uses: ['pads'], line: 'Old pads out, new pads in, spring clip back.' },
      { id: 'bleed', name: 'Bleed the rear brake', on: ['stand', 'you'], dur: 2, uses: ['fluid'], line: 'A syringe at the caliper and one at the lever, a bleed block where the pads go.' },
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
    story: 'Race wheels in at 6:00 am on Saturday: glue on new tubular tires and mount the wheels. The team van leaves for the race at 4:00 am Sunday.',
    scene: 'The shop on a damp Saturday. A truing stand and a drying rack by the window. The can of rim glue was opened at the start of the season. The two tubulars came in a box that sat in the back for a while. Nobody turned the heat on last night.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 2, unit: 'hour', start: 360 }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Look and measure' },
    lanes: [{ id: 'true', name: 'Truing stand' }, { id: 'rack', name: 'Drying rack' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'glue', name: 'Rim glue', cost: 8, fresh: 14, line: 'The can opened in spring.' },
      { id: 'tires', name: 'Two tubular tires', cost: 120, fresh: 130, line: 'The box from the back.' }
    ],
    steps: [
      { id: 'true', name: 'True the wheels', on: ['true', 'you'], dur: 1, line: 'Spoke key, a quarter turn at a time. The stand touches the rim sides, not the glue bed, so it can be done while a coat dries.' },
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
      { id: 'glue', name: 'The glue had thickened in the can', k: 'bad', stock: 'glue', loss: 4, why: 'Glue in a can opened months ago loses its solvent. It goes on in lumps and never grips the base tape.' },
      { id: 'tape', name: 'One tire had a lifting base tape', k: 'bad', stock: 'tires', loss: 3, why: 'Old stock can have a base tape that peels from the tire. The glue holds the tape and the tire rolls off the tape.' },
      { id: 'damp', name: 'The shop was cold and damp', k: 'slow', lane: 'rack', add: 1, why: 'Glue dries by losing solvent. In a cold, damp room it gives it up slowly, so the first coat takes longer on the rack.' }
    ],
    cases: [[], ['glue'], ['tape'], ['damp'], ['damp', 'glue'], ['damp', 'tape']],
    checks: [
      { id: 'look', name: 'Look over the can and the box', dur: 0, cost: 0, line: 'Lid off, box open, a quick look.', reads: { '': 'A can half full, two tires folded in plastic.', glue: 'A can half full, two tires folded in plastic.', tape: 'A can half full, two tires folded in plastic.' } },
      { id: 'stir', name: 'Stir the glue', dur: 0, cost: 0, line: 'A stick to the bottom of the can, then lift it.', reads: { '': 'Runs off the stick in a smooth ribbon.', glue: 'Hangs off the stick in thick strings.' } },
      { id: 'stretch', name: 'Stretch a tire on a spare rim', on: ['you'], dur: 1, cost: 0, line: 'Work it onto a dry rim, pump it hard, leave it a while and look along the seam.', reads: { '': 'The tape lies flat along the seam.', tape: 'The tape stands off the seam in one place.' } },
      { id: 'hygro', name: 'Read the wall gauge', dur: 0, cost: 0, line: 'The temperature and humidity dial by the door.', reads: { '': 'Room warm, the air dry.', damp: 'Room cold, the air heavy and damp.' } }
    ],
    how: ['How a tubular stays on', 'A tubular tire has no bead: glue holds it to the rim. The glue is built in coats, and the last coat must be tacky, not dry, when the tire goes on, so it bonds to the base tape. Old glue and a peeling base tape both look fine until the tire rolls in a corner. Cold, damp air slows every coat. Shops like days for the whole job; with one day, a wet one can push it past the van.']
  });

  // Master class. Real case (docs/research/master-class/vehicles.md): case B2, a Giant Revolt whose chain jumped cogs
  // under load on the road and shifted perfectly in the stand; chain, cable tension and a mechanic's hanger check all
  // passed, and re-indexing fixed it only in the stand. With the adjustable dropout in its long setting, tightening the
  // thru-axle pulls the hanger out of line, so the hanger was checked in a state the bike never rides in. Same family
  // from those notes: worn freehub pawls that slip only under load, and housing that pulls the cable as the frame flexes.
  R.add({
    id: 'fj-bi-skip', shop: 'bikes', grade: 6,
    title: 'Skips on the road, perfect in the stand',
    story: 'A gravel bike jumps cogs when ridden hard. In the stand it shifts perfectly. Another shop re-indexed it and checked the hanger: straight. The rider races on Saturday.',
    scene: 'A gravel bike with a thru-axle rear wheel and a rear dropout that can be set short or long; it is set long. The hanger is the small tab the rear derailleur bolts to. The chain is barely worn and the cable tension looks right. The other shop\'s ticket says the hanger gauge read within 2 mm all round. The rider says it is worst climbing out of the saddle.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 10, unit: 'min', start: 590 }, ticks: 10,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'axle', name: 'Wheel in, axle tight' }, { id: 'load', name: 'Pedalling hard' }],
    stock: [],
    steps: [
      { id: 'reset', name: 'Reset hanger, axle in', on: ['you'], dur: 1, opt: true, cost: 15, line: 'Hanger bolt loosened, wheel in and the axle tightened, then the hanger bolt done up, as the maker asks.' },
      { id: 'cable', name: 'New cable and housing', on: ['you'], dur: 3, opt: true, cost: 30, line: 'Fresh inner and outer, each housing cut to length with room for the frame to flex, then indexed.' },
      { id: 'hub', name: 'Put in a new freehub body', on: ['you'], dur: 3, opt: true, cost: 85, line: 'The cassette off, a new freehub with fresh pawls and bearings, the cassette back on.' },
      { id: 'back', name: 'Test ride and hand back', on: ['you'], dur: 1, line: 'One loop of the hill, then the bike back to the rider. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 7, loss: 2, why: 'The rider comes at 11:00 to take it to the race.' }
    ],
    faults: [
      { id: 'hanger', name: 'The axle pulls the hanger out of line', k: 'cause', when: ['axle'], fix: ['reset'], loss: 8,
        why: 'With the dropout set long, tightening the axle twists the hanger a little. Checked with the wheel out, it is straight. Until it is set with the axle in, it skips under load.' },
      { id: 'hub', name: 'The freehub pawls slip under load', k: 'cause', when: ['load'], tries: 2, fix: ['hub'], loss: 8,
        why: 'Worn pawls in the rear hub catch most of the time and let go under a hard push now and then. It feels just like the chain jumping. Until the freehub is replaced, it comes back.' },
      { id: 'house', name: 'Short housing pulls the cable', k: 'cause', when: ['load'], tries: 2, fix: ['cable'], loss: 8,
        why: 'A housing cut too short tugs the cable when the frame flexes under a hard push, and the derailleur shifts by itself. Until the cable and housing are redone, it comes back.' }
    ],
    cases: [['hanger'], ['hub'], ['house']],
    checks: [
      { id: 'gauge', name: 'Hanger gauge, wheel out', dur: 1, cost: 0, line: 'The wheel out and the alignment gauge screwed into the hanger, checked all round the rim.',
        reads: { '': 'Within 2 mm all the way round.', hanger: 'Within 2 mm all the way round.' } },
      { id: 'ride', name: 'Ride it hard up the hill', dur: 2, cost: 5, again: 3, adds: ['axle', 'load'], line: 'Twenty minutes on the hill behind the shop, out of the saddle, every gear.',
        reads: { '': 'Twenty minutes of hard climbing and it never skipped.', hanger: 'Out of the saddle it skips with a clunk and a jolt, now and then.', hub: 'Out of the saddle it skips with a clunk and a jolt, now and then.', house: 'Out of the saddle it skips with a clunk and a jolt, now and then.' } },
      { id: 'brake', name: 'Pedal hard against the brake', dur: 1, cost: 5, again: 2, adds: ['axle', 'load'], line: 'On the floor by the bench, the rear brake held on, your weight on the forward pedal, watching the chain.',
        reads: { '': 'The chain holds its cog under every push.', hanger: 'The chain climbs onto the next cog and drops back.', house: 'The chain climbs onto the next cog and drops back.', hub: 'The chain holds its cog; the cassette jerks forward on the hub.' } },
      { id: 'sight', name: 'Sight the derailleur, axle tight', dur: 1, cost: 0, adds: ['axle'], line: 'Wheel in and tight, crouched behind the bike, sighting down the derailleur against the cog.',
        reads: { '': 'The cage hangs straight below the cog.', hanger: 'The cage leans in toward the spokes at the bottom.' } }
    ],
    how: ['Why it skips on the road and not in the stand', 'In the stand nothing pushes hard and the frame does not flex, so a slipping hub, a housing that tugs the cable, or a hanger bent only with the axle tight all hide. Test the way it rides: load it, with the wheel in and tight. A hub that slips may hold a few pushes first, so one clean run proves little. Each one feels like a jump to the rider. Watch where it gives: the chain moving, or the cassette.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
