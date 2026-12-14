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
      { id: 'ride', name: 'Index and test ride', on: ['you'], dur: 1, after: ['refit', 'bleed', 'pads'], line: 'Set the gears with the barrel adjuster, then a lap of the lot with hard stops.' }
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

  // Real procedure: getting a crashed race bike ready for the next morning (bar off and replaced, hanger replaced and
  // gauged, wheel trued, new tubeless tire, frame checked by tapping, gears set, test ride).
  R.add({
    id: 'fj-bi-crash', shop: 'bikes', grade: 4,
    title: 'Crashed at five, racing at nine',
    story: 'Her bike went down in the last corner of today\'s stage. New bar, new hanger, front wheel trued, new tire, and ready to ride by 8:00 tonight. The truck leaves then.',
    scene: 'A race tent with one good light, a truing stand and a helper. The spare bar came out of the team truck with no box and no label. The hangers live in a bag, dozens of them, all nearly alike. The truing stand was under the bikes when the truck braked hard yesterday. The frame is carbon and looks perfect.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 10, unit: 'min', start: 1090 }, ticks: 16,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Look and measure' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'help', name: 'Helper' }, { id: 'stand', name: 'Truing stand' }],
    stock: [
      { id: 'bar', name: 'Carbon handlebar', cost: 0, fresh: 180, line: 'The team spare, loose in the truck. The neutral service van sells new ones.' },
      { id: 'hang', name: 'Derailleur hanger', cost: 0, fresh: 25, line: 'From the bag. The frame maker has a tent across the field.' }
    ],
    steps: [
      { id: 'off', name: 'Old bar off, levers kept', on: ['you'], dur: 1 },
      { id: 'fit', name: 'New bar on, to torque', on: ['you'], dur: 1, after: ['off'], uses: ['bar'], line: 'Gritty paste in the clamp, and a little on each bolt in turn.' },
      { id: 'wrap', name: 'Levers, cables, bar tape', on: ['you', 'help'], dur: 2, after: ['fit'] },
      { id: 'hang', name: 'New hanger, then gauge it', on: ['you'], dur: 1, uses: ['hang'] },
      { id: 'true', name: 'True the front wheel', on: ['help', 'stand'], dur: 2 },
      { id: 'tire', name: 'New tire, sealant, air', on: ['help'], dur: 1, after: ['true'], line: 'Sealant in through the valve, then a fast blast of air.' },
      { id: 'gears', name: 'Set the gears', on: ['you'], dur: 1, after: ['hang', 'wrap'] },
      { id: 'tap', name: 'Tap test the frame', on: ['you'], dur: 1, opt: true, line: 'A coin, a quiet corner, and every tube from end to end.' },
      { id: 'ride', name: 'Ride it around the field', on: ['you'], dur: 1, after: ['gears', 'tire'] }
    ],
    rules: [
      { k: 'gap', a: 'tire', b: 'ride', max: 0, loss: 2, why: 'Sealant runs to the bottom and sits there. Roll the wheel right away and it coats the whole tire. Leave it and the tire is soft by morning.' },
      { k: 'first', a: 'tap', b: 'ride', loss: 3, why: 'Carbon can split inside and look perfect outside. Tapping finds it: a sound tube clicks, a split one thuds. Nobody rides a crashed frame until somebody has listened to it.' },
      { k: 'by', a: 'ride', t: 11, loss: 3, why: 'The truck with her bike in it leaves for the next start at 8:00, and it does not wait.' }
    ],
    faults: [
      { id: 'hair', name: 'The spare bar had been crashed too', k: 'bad', stock: 'bar', loss: 4, why: 'Somebody put a crashed bar back in the truck. The split was under where the clamp goes, and it would have let go in a sprint.' },
      { id: 'wrong', name: 'The hanger was for another frame', k: 'bad', stock: 'hang', loss: 3, why: 'It bolts on, but its foot is a little thicker, so the derailleur hangs at an angle. No cable setting makes every gear quiet.' },
      { id: 'slow', name: 'The truing stand was knocked crooked', k: 'slow', lane: 'stand', add: 1, why: 'With one arm pushed in, the stand shows a wobble that is not there. Every correction has to be checked by flipping the wheel.' }
    ],
    checks: [
      { id: 'look', name: 'Look at the spares', dur: 0, cost: 0, line: 'The bar and the hanger under the light.', reads: { '': 'Glossy bar, no marks. The hanger has the right two holes.', hair: 'Glossy bar, no marks. The hanger has the right two holes.', wrong: 'Glossy bar, no marks. The hanger has the right two holes.' } },
      { id: 'coin', name: 'Tap along the spare bar', dur: 1, cost: 0, line: 'A coin, every inch, ear close.', reads: { '': 'A sharp click all the way along.', hair: 'Sharp clicks, then a dull thud near the middle.' } },
      { id: 'pair', name: 'Hold old and new together', dur: 0, cost: 0, line: 'The old hanger is bent, but its foot is not.', reads: { '': 'The two feet match, edge for edge.', wrong: 'The new foot is a fingernail thicker.' } },
      { id: 'flip', name: 'Flip a good wheel in it', on: ['stand'], dur: 1, cost: 0, line: 'A wheel off a spare bike, measured one way and then turned around.', reads: { '': 'It reads the same both ways around.', slow: 'It leans left one way and right the other.' } }
    ],
    how: ['Why a mechanic taps a crashed bike with a coin', 'Metal bends and you can see it. Carbon can split between its layers and spring back, so it looks new. A coin tells more than an eye: sound carbon gives a sharp click, and a split dulls it to a thud. That goes for spares as well, because a crashed part can find its way back into the box. Tapping is a first check, not proof. If one spot sounds different from the same spot on the other side, the part does not get ridden.']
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
    how: ['How a tubular stays on', 'A tubular tire has no bead: glue holds it to the rim. The glue is built in coats, and the last coat must be tacky, not dry, when the tire goes on, so it bonds to the base tape. Old glue and a peeling base tape both look fine until the tire rolls in a corner. Cold, damp air slows every coat. Shops like days for the whole job; with only one, damp weather can make you miss the van.']
  });

  // Real procedure: a lower-leg service on an air fork (air out, lowers off, cleaned, new wipers and oil-soaked foam rings,
  // measured bath oil, then air added in steps so both air chambers fill).
  R.add({
    id: 'fj-bi-fork', shop: 'bikes', grade: 5,
    title: 'A sticky fork before the last day',
    story: 'An enduro racer\'s fork has gone harsh after a muddy day. Service the lower legs tonight, with new seals and oil, and have it on the bike by 9:30.',
    scene: 'The race tent at 6:30, you and a helper. The oil is in an unmarked squeeze bottle that was filled from something bigger. The seal kit is from the truck, and its card lists four fork sizes. The parts cleaner has a heater and a pump, and somebody left it running all day with the lid off.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 15, unit: 'min', start: 1110 }, ticks: 16,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Look and measure' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'help', name: 'Helper' }, { id: 'tank', name: 'Parts cleaner' }],
    stock: [
      { id: 'oil', name: 'Fork oil', cost: 0, fresh: 22, line: 'An unmarked squeeze bottle. Sealed bottles are sold at the fork maker\'s tent.' },
      { id: 'kit', name: 'Seal kit', cost: 0, fresh: 45, line: 'Wipers and foam rings, from the truck.' }
    ],
    steps: [
      { id: 'open', name: 'Air out, lower legs off', on: ['you', 'help'], dur: 2, line: 'Write the pressure down first, then let it all out.' },
      { id: 'wash', name: 'Wash the lower legs', on: ['tank'], dur: 2, after: ['open'], line: 'Old wipers pulled, legs in the warm tank. It looks after itself.' },
      { id: 'tubes', name: 'Clean the upper tubes', on: ['help'], dur: 1, after: ['open'], line: 'A lint-free cloth, and a fingernail along each one for scratches.' },
      { id: 'soak', name: 'Soak the foam rings', on: [], dur: 1, uses: ['oil'], line: 'In a cup of fork oil until they stop bubbling.' },
      { id: 'seals', name: 'Rings and wipers in', on: ['you'], dur: 1, after: ['wash', 'soak'], uses: ['kit'], line: 'Pressed in square with the proper driver.' },
      { id: 'join', name: 'Slide it back together', on: ['you', 'help'], dur: 1, after: ['seals', 'tubes'], line: 'Measured oil in each leg, then both bottom bolts.' },
      { id: 'air', name: 'Air up in small steps', on: ['you'], dur: 1, after: ['join'], opt: true, line: 'A little air, ten slow pushes, then a little more.' },
      { id: 'ride', name: 'On the bike, drop test', on: ['you'], dur: 1, after: ['join'] }
    ],
    rules: [
      { k: 'gap', a: 'soak', b: 'seals', max: 0, loss: 3, why: 'The foam rings oil the tubes for the whole next season. Left standing on the bench they drain and pick up dust, and the fork is sticky again by the second run.' },
      { k: 'first', a: 'air', b: 'ride', loss: 3, why: 'The fork has a second air chamber that fills only as the fork moves. Pump it all in at once and the fork sucks itself down and sits too low.' },
      { k: 'by', a: 'ride', t: 12, loss: 3, why: 'The bike goes into the locked race park at 9:30, and it stays there until the start.' }
    ],
    faults: [
      { id: 'thick', name: 'The bottle held a heavier oil', k: 'bad', stock: 'oil', loss: 4, why: 'Heavy oil is fine elsewhere in the fork. In the lower legs it drags on the seals, and on a cold morning the front wheel skips over every root.' },
      { id: 'size', name: 'The wipers were a size small', k: 'bad', stock: 'kit', loss: 4, why: 'The card covers four sizes and the truck had the next one down. Small wipers grip the tubes, so the fork sticks just as it did before.' },
      { id: 'slow', name: 'The cleaner tank had run low', k: 'slow', lane: 'tank', add: 1, why: 'Half the fluid cooked off during the day. The pump sucks air and the legs need twice as long to come clean.' }
    ],
    cases: [[], ['thick'], ['size'], ['slow'], ['thick', 'slow'], ['size', 'slow']],
    checks: [
      { id: 'look', name: 'Look at the bottle and kit', dur: 0, cost: 0, line: 'Color, smell, and the card.', reads: { '': 'Clear gold oil. Two wipers, two foam rings, all new.', thick: 'Clear gold oil. Two wipers, two foam rings, all new.', size: 'Clear gold oil. Two wipers, two foam rings, all new.' } },
      { id: 'race', name: 'Race it against a known oil', on: ['help'], dur: 1, cost: 0, line: 'A drop of each down a tilted tile. The known one comes from the fork maker.', reads: { '': 'A dead heat.', thick: 'The known oil is at the bottom while this one is halfway.' } },
      { id: 'slide', name: 'Slide a wiper on the tube', dur: 0, cost: 0, line: 'On a bare upper tube of the same size, from the spares box.', reads: { '': 'It slides with a light drag.', size: 'It has to be forced on, and it squeals.' } },
      { id: 'dip', name: 'Lift the lid of the cleaner', dur: 0, cost: 0, line: 'Look at the level and listen to the pump.', reads: { '': 'Full to the mark, and quiet.', slow: 'Half empty, and the pump gurgles.' } }
    ],
    how: ['Why a fork wants oil where nobody looks', 'The upper tubes of a fork slide through foam rings soaked in oil, with rubber wipers above to keep the mud out. Dry rings make a fork stick and then jump, which a rider feels as harsh hands. A lower-leg service washes out the mud, soaks new rings and puts back a small measured amount of light oil. Oil that is too thick drags like mud does. Last, air goes in a little at a time with slow pushes between, so it can pass into the second chamber on the way.']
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
    conds: [{ id: 'axle', name: 'Wheel in, axle tight' }, { id: 'load', name: 'Pedaling hard' }],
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

  // Master class. Follows the pattern in many riders' reports of hydraulic disc brakes whose bite point moves on long
  // descents although they bleed up firm in the stand, and not one documented case: docs/research/master-class/vehicles.md
  // has no brake case. The test that splits them is the usual one for trapped pressure on any hydraulic brake: open the
  // bleeder while it holds on, and see whether it lets go.
  R.add({
    id: 'fj-bi-bite', shop: 'bikes', grade: 6,
    title: 'The brake that moves in the mountains',
    story: 'On long descents the front brake lever starts biting somewhere else. In the stand it is firm every time. Two bleeds, new pads. The mountain stage starts in ninety minutes.',
    scene: 'A team bike with hydraulic disc brakes. The rider says the lever bites at a new place on every long descent, sometimes early and sometimes late, then one squeeze later it is normal. Two mechanics have bled it and both wrote "firm, no bubbles". The pads are new and bedded in. There is a wheel with a motor in the tent that can spin the rotor against the pads until it is as hot as the mountain makes it.',
    goal: { name: 'Ride', max: 10 },
    time: { step: 10, unit: 'min', start: 520 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts bin', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'hot', name: 'Brake at mountain heat' }],
    stock: [],
    steps: [
      { id: 'caliper', name: 'New caliper, then bleed', on: ['you'], dur: 3, opt: true, cost: 135, line: 'From the truck. Pads and pins moved across.' },
      { id: 'lever', name: 'New lever, then bleed', on: ['you'], dur: 3, opt: true, cost: 160, line: 'From the truck. The bar tape comes off and goes back on.' },
      { id: 'rotor', name: 'New rotor, pads bedded in', on: ['you'], dur: 2, opt: true, cost: 60, line: 'A different make, torqued and run in on the motor.' },
      { id: 'back', name: 'Hot run and hand back', on: ['you'], dur: 1, line: 'One short hill behind the tent, then she takes it to the start. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 8, loss: 2, why: 'Riders roll to the start at ten o\'clock. After that she is on the spare bike, which does not fit her as well.' }
    ],
    faults: [
      { id: 'lag', name: 'One piston came back late when hot', k: 'cause', when: ['hot'], tries: 2, fix: ['caliper'], loss: 8,
        why: 'Dust baked onto one piston makes it drag in its seal once it is hot. It stays out after the lever is let go, so the next squeeze bites early. Cold, it moves like its twin.' },
      { id: 'port', name: 'The lever was trapping hot fluid', k: 'cause', when: ['hot'], tries: 2, fix: ['lever'], loss: 8,
        why: 'Fluid swells with heat and needs its way back to the reservoir in the lever. A swollen seal half covers that tiny port, so the extra fluid stays in the line and holds the pads out. A bleed does not change the seal.' },
      { id: 'lean', name: 'The rotor leaned over when hot', k: 'cause', when: ['hot'], fix: ['rotor'], loss: 8,
        why: 'The rotor is two metals joined, and this one leans to one side as it heats. On a descent it pushes one pad back, so the next squeeze has further to go. Turning gently in a stand, it hardly shows at the lever.' }
    ],
    cases: [['lag'], ['port'], ['lean']],
    checks: [
      { id: 'cold', name: 'Squeeze it in the stand', dur: 0, cost: 0, line: 'Twenty pulls, cold, with a finger on the lever.',
        reads: { '': 'Firm, and at the same place all twenty times.', lean: 'Firm, and at the same place all twenty times.' } },
      { id: 'run', name: 'Heat it and feel the lever', dur: 1, cost: 10, again: 3, adds: ['hot'], line: 'Ten minutes on the motor, dragging and letting go like a descent.',
        reads: { '': 'No change you could swear to.', lag: 'The bite creeps out by a finger, then jumps back.', port: 'The bite creeps out by a finger, then jumps back.' } },
      { id: 'watch', name: 'Heat it, watch the pistons', dur: 1, cost: 10, again: 2, adds: ['hot'], line: 'Heat it, wheel out, a block between the pads. Gentle squeezes with a light behind.',
        reads: { '': 'Both pistons go out and come back together.', lag: 'One goes back at once. The other follows two seconds later.' } },
      { id: 'crack', name: 'Heat it, open the bleeder', dur: 1, cost: 10, again: 2, adds: ['hot'], line: 'While it is hot and the lever is let go: a syringe on the caliper, a quarter turn, then closed again.',
        reads: { '': 'A drop creeps up the tube. The pads do not move.', port: 'Fluid jumps up the tube, and the pads let go of the rotor.' } },
      { id: 'dial', name: 'Heat it, dial on the rotor', dur: 1, cost: 10, adds: ['hot'], line: 'A dial gauge on the fork, its tip on the rotor, while it heats and while it cools.',
        reads: { '': 'The needle stays within a hair.', lean: 'It leans half a millimeter hot, and straightens as it cools.' } }
    ],
    how: ['Why a brake can pass every test in the stand', 'A disc brake on a long descent gets hotter than any oven. Fluid swells, seals soften and metal moves, and none of that happens in a stand. So a firm cold lever is true and says little. Heat it first, then ask what is holding the pads out. If pressure is trapped, opening the bleeder lets it out and the pads let go. If one piston is dragging, you can see it lag behind its twin. A dial shows a rotor that leans. And one clean run proves little: heat it again before you believe it.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
