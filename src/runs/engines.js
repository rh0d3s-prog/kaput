/* Full jobs: Small engines (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the customer:
   right first time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: carburetor clean on a stored generator (drain stale fuel, pull and soak the carburetor in cleaner,
  // oil, plug and air filter while it soaks, rebuild with a kit, fresh fuel, start, run under a real load).
  R.add({
    id: 'fj-en-genny', shop: 'engines', grade: 4,
    title: 'Generator ready before the storm',
    story: 'A portable generator that sat all year and will not start. A storm is due tonight. Clean the carburetor, service it and prove it under load by 2:50.',
    scene: 'A small engine shop with a heated parts bath on the bench. The generator has stale gas in the tank and the bowl. The owner brought a can of gas from the garage to fill it with. The rebuild kit is a generic one off the shelf.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 780 }, ticks: 14,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'bath', name: 'Parts bath' }, { id: 'gen', name: 'Generator' }],
    stock: [
      { id: 'kit', name: 'Carburetor rebuild kit', cost: 18, fresh: 30, line: 'A generic kit off the shelf. The one made for this carburetor costs more.' },
      { id: 'gas', name: 'The owner\'s can of gas', cost: 0, fresh: 12, line: 'From the owner\'s garage.' },
      { id: 'oil', name: 'Oil, plug and air filter', cost: 16, fresh: 16 }
    ],
    steps: [
      { id: 'oil', name: 'Change oil, plug and filter', on: ['you'], dur: 2, uses: ['oil'] },
      { id: 'drain', name: 'Drain the old gas', on: ['you'], dur: 1 },
      { id: 'carb', name: 'Pull the carburetor', on: ['you'], dur: 1, after: ['drain'] },
      { id: 'soak', name: 'Soak the carburetor', on: ['bath'], dur: 2, after: ['carb'], line: 'Twenty minutes in the warm bath. It looks after itself.' },
      { id: 'build', name: 'Rebuild and refit the carb', on: ['you'], dur: 2, after: ['soak'], uses: ['kit'], line: 'Blow out every jet, new needle and gaskets, set the float.' },
      { id: 'fuel', name: 'Fill and prime', on: ['you'], dur: 1, after: ['build'], uses: ['gas'] },
      { id: 'warm', name: 'Start it and let it warm', on: ['gen'], dur: 1, after: ['fuel', 'oil'] },
      { id: 'load', name: 'Run it under load', on: ['gen', 'you'], dur: 2, after: ['warm'], line: 'A heater and work lights plugged in, you watching the speed and the meter.' }
    ],
    rules: [
      { k: 'gap', a: 'soak', b: 'build', max: 0, loss: 2, why: 'Out of the bath, the carburetor gets blown dry and built right away. Cleaner left to dry in the jets leaves a film that narrows them again.' },
      { k: 'by', a: 'load', t: 11, loss: 3, why: 'The owner picks it up at 2:50 to beat the storm.' }
    ],
    faults: [
      { id: 'gas', name: 'The owner\'s gas was stale too', k: 'bad', stock: 'gas', loss: 4, why: 'Last year\'s gas has lost the part that burns easily and taken on water. It starts hard and gums up the clean jets again.' },
      { id: 'kit', name: 'The kit needle did not fit the seat', k: 'bad', stock: 'kit', loss: 3, why: 'A generic needle that does not match the seat lets the bowl overfill. The engine floods, and it comes back to you.' }
    ],
    checks: [
      { id: 'sniff', name: 'Sniff the owner\'s can', dur: 0, cost: 0, line: 'Open it and smell.', reads: { '': 'A strong smell of gas.', gas: 'A strong smell of gas.' } },
      { id: 'jar', name: 'Pour a little in a clear jar', dur: 1, cost: 1, line: 'Let it settle and hold it to the light.', reads: { '': 'Pale and clear all the way down.', gas: 'Dark yellow, with a cloudy layer at the bottom.' } },
      { id: 'match', name: 'Lay the kit by the old parts', dur: 1, cost: 0, line: 'Needle by needle, gasket by gasket.', reads: { '': 'Every part matches the old one.', kit: 'The new needle tip is a different shape.' } }
    ],
    how: ['Why a stored engine will not start', 'Gas goes stale in months. The light parts that make it start easily evaporate, and gas with alcohol in it soaks up water, which settles to the bottom. What is left dries in the carburetor into varnish that blocks the tiny jets. Cleaning the carburetor fixes it only if the new gas is good: stale gas from the garage puts the varnish straight back. A clear jar shows old gas by its color and the layer of water at the bottom.']
  });

  // Real procedure: a push mower that hit a stump: plug wire off, bent blade off, the flywheel pulled with its hub warm,
  // a new soft key, the nut torqued, a new blade, a run, and the oil changed while it is hot. The key is made of soft
  // metal so that it gives way before the crankshaft does.
  R.add({
    id: 'fj-en-stump', shop: 'engines', grade: 4,
    title: 'Mower against a tree stump',
    story: 'It hit a stump and stopped dead. Now it kicks back and will not start. New flywheel key, new blade, and the owner wants it by noon to finish the yard.',
    scene: 'A mower with a ring of bark around its deck, and half a yard still to cut. You spun the crank by hand and the end of it runs true, so it is worth fixing. The new key came from a coffee can of odds and ends under the bench. This mower lives outdoors, and there is rust on everything that can rust.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 600 }, ticks: 14,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'mow', name: 'Mower' }],
    stock: [
      { id: 'key', name: 'Flywheel key', cost: 0, fresh: 6, line: 'From the coffee can. New: the maker\'s own, in its packet.' },
      { id: 'blade', name: 'New blade', cost: 24, fresh: 24 },
      { id: 'oil', name: 'Engine oil', cost: 8, fresh: 8 }
    ],
    steps: [
      { id: 'plug', name: 'Pull the plug wire', on: ['you'], dur: 1, opt: true, line: 'Off the plug, and tied back where it cannot spring onto it.' },
      { id: 'blade', name: 'Change the bent blade', on: ['you'], dur: 2, uses: ['blade'], line: 'A block in the deck, the old bolt out, the new blade on and torqued.' },
      { id: 'cover', name: 'Starter and shroud off', on: ['you'], dur: 1, line: 'Four bolts, and the flywheel is in the open.' },
      { id: 'warm', name: 'Warm the flywheel hub', on: ['mow'], dur: 2, after: ['cover'], line: 'A heat gun on a stand, the gas tank off and well away. It looks after itself.' },
      { id: 'pull', name: 'Pull the flywheel', on: ['you', 'mow'], dur: 1, after: ['warm'], line: 'A puller on the hub, turned in evenly until it pops.' },
      { id: 'key', name: 'New key, wheel back on', on: ['you'], dur: 2, after: ['pull'], uses: ['key'], line: 'Both tapers wiped clean and dry, the key in its slot, the nut tightened to the maker\'s number.' },
      { id: 'run', name: 'Start it and let it run', on: ['mow'], dur: 1, after: ['key', 'blade'], line: 'Tank and shroud back on, plug wire on, ten minutes at full speed.' },
      { id: 'oil', name: 'Change the oil', on: ['you'], dur: 1, after: ['run'], uses: ['oil'], line: 'Tipped over a pan, then filled to the mark.' }
    ],
    rules: [
      { k: 'first', a: 'plug', b: 'blade', loss: 3, why: 'Turn the blade by hand and you turn the engine. With the plug wire on, it can fire once, and once is enough to take fingers.' },
      { k: 'gap', a: 'warm', b: 'pull', max: 0, loss: 2, why: 'The hub lets go because it is hotter than the shaft inside it. Leave it ten minutes and both are the same heat, and it grips again.' },
      { k: 'gap', a: 'run', b: 'oil', max: 1, loss: 2, why: 'A hard stop can shake metal and dirt loose inside. Drained hot, the oil carries it out. Let it cool and it settles on the bottom and stays.' },
      { k: 'by', a: 'oil', t: 12, loss: 3, why: 'The owner picks it up at noon to finish the yard before rain.' }
    ],
    faults: [
      { id: 'hard', name: 'The key was cut from steel', k: 'bad', stock: 'key', loss: 5, why: 'The maker\'s key is soft on purpose. It gives way when the blade stops dead, so the crankshaft does not have to. With a hard one in there, the next stump bends the crank and the mower is scrap.' },
      { id: 'rust', name: 'The flywheel was rusted on', k: 'slow', lane: 'mow', add: 1, why: 'Rust had locked the hub to the shaft. It took longer to warm through, longer to pull, and the engine ran rough until the last of the rust dust blew out.' }
    ],
    checks: [
      { id: 'size', name: 'Measure the key', dur: 0, cost: 0, line: 'A steel rule on the bench, the parts book open beside it.', reads: { '': 'Dull gray. Length and width match the book.', hard: 'Dull gray. Length and width match the book.' } },
      { id: 'mag', name: 'Try a magnet on the key', on: ['you'], dur: 1, cost: 0, line: 'Find the magnet and clean the key. The parts book lists an aluminum key for this engine.', reads: { '': 'The magnet drags over it and leaves it lying there.', hard: 'It jumps to the magnet and hangs on.' } },
      { id: 'rock', name: 'Look down at the hub', dur: 0, cost: 0, line: 'Through the holes in the shroud, with a flashlight.', reads: { '': 'Clean metal where the shaft meets the hub.', rust: 'An orange crust all around where the shaft meets the hub.' } }
    ],
    how: ['Why a mower kicks after it hits something', 'The magnet that makes the spark is in the flywheel, and a small key lines the flywheel up with the crankshaft. When the blade stops dead, the heavy flywheel tries to keep going and cuts into the key. Even a small slip makes the spark come at the wrong moment, so the engine kicks back or will not start. On many mowers the key is soft on purpose, so use the one the maker lists, never a harder one. Check the crank as well: spin it and watch the tip. If the end wobbles, the engine is done.']
  });

  // Real procedure: spring commissioning of a two-stroke outboard: drain the gear oil (look for water), drop the lower
  // unit for a new water pump impeller, refill gear oil from the bottom plug up, plugs and fuel filter, then run it in a
  // test tank, watching the tell-tale water stream before any throttle. Premix must be at the maker's oil ratio.
  R.add({
    id: 'fj-en-outboard', shop: 'engines', grade: 5,
    title: 'Outboard ready for the charter',
    story: 'A fishing guide\'s outboard, in for its spring service. New impeller, gear oil, plugs and fuel filter, and a run in the test tank. The boat goes in the water at 10:00.',
    scene: 'The shop at 8:00, cold overnight. A test tank, a drain pan and you. The guide brought a can of premixed fuel, mixed by a deckhand. The spare impeller came out of the boat\'s dock box, where it has sat for a couple of seasons.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 480 }, ticks: 13,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'pan', name: 'Drain pan' }, { id: 'tank', name: 'Test tank' }],
    stock: [
      { id: 'fuel', name: 'The guide\'s premix', cost: 0, fresh: 15, line: 'Mixed by a deckhand. New: mix a fresh can at the maker\'s ratio.' },
      { id: 'imp', name: 'Spare impeller', cost: 0, fresh: 45, line: 'From the dock box. New: a sealed water pump kit.' },
      { id: 'oil', name: 'Gear oil', cost: 12, fresh: 12 }
    ],
    steps: [
      { id: 'hose', name: 'Hose into the test tank', on: ['you'], dur: 1, line: 'Drag the hose over and turn it on.' },
      { id: 'tank', name: 'Test tank fills', on: ['tank'], dur: 3, after: ['hose'], line: 'It looks after itself.' },
      { id: 'open', name: 'Pull the gear case plugs', on: ['you'], dur: 1, line: 'Top and bottom plug out, a pan underneath.' },
      { id: 'drain', name: 'Gear oil drains', on: ['pan'], dur: 2, after: ['open'], line: 'It looks after itself.' },
      { id: 'pump', name: 'Lower unit off, new impeller', on: ['you'], dur: 2, uses: ['imp'], line: 'Housing off, the new impeller turned the right way in, the unit back up.' },
      { id: 'plugs', name: 'Plugs and fuel filter', on: ['you'], dur: 1 },
      { id: 'refill', name: 'Refill the gear oil', on: ['you'], dur: 1, after: ['drain', 'pump'], uses: ['oil'], line: 'Pumped in at the bottom plug until it shows at the top.' },
      { id: 'start', name: 'Start it in the tank', on: ['you'], dur: 1, after: ['refill', 'plugs', 'tank'], uses: ['fuel'] },
      { id: 'watch', name: 'Watch the water stream', on: ['you'], dur: 1, opt: true, after: ['start'], line: 'At idle, a steady jet from the tell-tale hole.' },
      { id: 'run', name: 'Run it up through the gears', on: ['you', 'tank'], dur: 2, after: ['start'], line: 'Forward, neutral, reverse, then a run at speed.' }
    ],
    rules: [
      { k: 'first', a: 'watch', b: 'run', loss: 4, why: 'With no water stream, the new impeller is not pumping. Run it up anyway and the engine overheats in a minute and scores its pistons.' },
      { k: 'gap', a: 'start', b: 'watch', max: 0, loss: 2, why: 'An impeller that is not pumping burns up in seconds at idle too. Look for the stream the moment it starts.' },
      { k: 'by', a: 'run', t: 12, loss: 3, why: 'The guide puts the boat in at 10:00 with a party aboard.' }
    ],
    faults: [
      { id: 'lean', name: 'The premix was short of oil', k: 'bad', stock: 'fuel', loss: 5, why: 'The deckhand mixed it at half the oil. A two-stroke gets its oil from the fuel: with too little, it scores its pistons on the first long run.' },
      { id: 'set', name: 'The spare impeller had taken a set', k: 'bad', stock: 'imp', loss: 4, why: 'Rubber vanes that sat bent for seasons stay bent and crack at the root. It pumps at the dock, then a vane breaks off at speed.' },
      { id: 'cold', name: 'The gear oil was cold and thick', k: 'slow', lane: 'pan', add: 4, why: 'In a cold shop, gear oil runs out like honey. The drain took an hour instead of twenty minutes.' }
    ],
    cases: [[], ['lean'], ['set'], ['cold'], ['cold', 'lean'], ['cold', 'set']],
    checks: [
      { id: 'look', name: 'Look over the can and the box', dur: 0, cost: 0, line: 'A glance at the fuel and the spare.', reads: { '': 'Tinted fuel. An impeller in a plastic bag.', lean: 'Tinted fuel. An impeller in a plastic bag.', set: 'Tinted fuel. An impeller in a plastic bag.' } },
      { id: 'jar', name: 'Jar the premix by a fresh mix', on: ['you'], dur: 1, cost: 1, line: 'One jar from the can, one mixed right, side by side.', reads: { '': 'The two jars are the same tint.', lean: 'The can\'s jar is clearly paler.' } },
      { id: 'flex', name: 'Flex the spare\'s vanes', on: ['you'], dur: 1, cost: 0, line: 'Out of the bag, bend each vane back and let go.', reads: { '': 'Every vane springs straight back.', set: 'The vanes stay curled one way; one has a crack at its root.' } }
    ],
    how: ['Why you watch the stream', 'An outboard is cooled by lake or sea water that its impeller pumps up through the engine. A small hole, the tell-tale, squirts some of it out so you can see it is flowing. No stream means no cooling: shut it down before it overheats. Cold gear oil drains slowly, so the plugs come out first thing and it drains while you work. Two-strokes also take their oil mixed in the fuel, so a can mixed short of oil does its damage quietly, on the first long run.']
  });

  // Real procedure: a head gasket on a riding mower: the engine cold before the head comes off, both faces cleaned, the
  // head checked for flatness, a new gasket, the bolts torqued in order, the valves set cold, and a hot run under load.
  // Packed cooling fins are a common reason the last gasket went (owners' threads on tractorbynet.com).
  R.add({
    id: 'fj-en-headgas', shop: 'engines', grade: 5,
    title: 'Mower smokes on every start',
    story: 'A riding mower with a blown head gasket. Put on the gasket and the replacement head, and prove it cutting. The grounds crew picks it up at 2:45.',
    scene: 'A hot afternoon, and the mower came straight in from cutting. The old head is cracked by the plug. The crew chief got another head and a gasket set from a salvage yard, wrapped together in one sheet of newspaper. The fins around the cylinder are packed solid with dry grass.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 720 }, ticks: 14,
    words: { card: 'Job card', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'eng', name: 'Engine' }],
    stock: [
      { id: 'head', name: 'Salvage yard head', cost: 35, fresh: 90, line: 'From the newspaper. New: one from the machine shop, freshly surfaced.' },
      { id: 'gask', name: 'Head gasket', cost: 0, fresh: 22, line: 'From the newspaper. New: flat in its own carton.' }
    ],
    steps: [
      { id: 'sharp', name: 'Sharpen the blades', on: ['you'], dur: 2, line: 'On the work order too. Off, ground, balanced and back on.' },
      { id: 'strip', name: 'Shroud, carb, muffler off', on: ['you'], dur: 1, line: 'Everything that hides the head, laid out in order.' },
      { id: 'cool', name: 'Engine cools', on: ['eng'], dur: 2, line: 'Hood up, in the shade, a shop fan on it. It looks after itself.' },
      { id: 'fins', name: 'Dig out the cooling fins', on: ['you'], dur: 1, opt: true, after: ['strip'], line: 'A thin stick, a brush and the air hose.' },
      { id: 'off', name: 'Lift the old head off', on: ['you', 'eng'], dur: 1, after: ['cool', 'strip'], line: 'Bolts backed off a little at a time, corner to corner.' },
      { id: 'clean', name: 'Clean the block face', on: ['you'], dur: 1, after: ['off'], line: 'A plastic scraper and solvent, until a fingernail finds nothing.' },
      { id: 'fit', name: 'Gasket, head and valves', on: ['you'], dur: 2, after: ['clean'], uses: ['head', 'gask'], line: 'Torqued in the maker\'s order, then a feeler gauge at each valve while it is cold.' },
      { id: 'run', name: 'Run it up to heat', on: ['eng'], dur: 1, after: ['fit'], line: 'It looks after itself.' },
      { id: 'cut', name: 'Cut tall grass with it', on: ['you'], dur: 1, after: ['run', 'sharp'], line: 'Uphill, blades on, watching the muffler for smoke.' }
    ],
    rules: [
      { k: 'first', a: 'fins', b: 'run', loss: 4, why: 'This engine is cooled by air blown through those fins. Packed with grass they hold the heat in, and that is what cooked the last gasket.' },
      { k: 'gap', a: 'clean', b: 'fit', max: 1, loss: 2, why: 'A clean face picks up grit and rust in a busy shop. One grain under the gasket is a path for the next leak.' },
      { k: 'gap', a: 'run', b: 'cut', max: 0, loss: 2, why: 'A head gasket leaks when everything is hot and pushing hard. Let it cool off first and you have tested a different engine.' },
      { k: 'by', a: 'cut', t: 11, loss: 3, why: 'The crew picks it up at 2:45, with a ball field to cut before a game.' }
    ],
    faults: [
      { id: 'warp', name: 'The salvage head was warped', k: 'bad', stock: 'head', loss: 5, why: 'It had been run hot on its last engine too. Torqued down, a bowed head presses on the gasket at both ends and leaves the middle loose.' },
      { id: 'fold', name: 'The gasket had been folded', k: 'bad', stock: 'gask', loss: 4, why: 'A head gasket seals because it is even all over. Once it has been creased, the crease never fills, and hot gas cuts through it in a few hours of mowing.' },
      { id: 'hot', name: 'The engine was still too hot', k: 'slow', lane: 'eng', add: 1, why: 'With its fins packed and the day at ninety-five, the engine held its heat. Nobody can pull a head or set valves on a hot engine, so the job waited on it, and it took longer to settle down on the test run too.' }
    ],
    cases: [[], ['hot'], ['warp'], ['fold'], ['hot', 'warp'], ['hot', 'fold']],
    checks: [
      { id: 'light', name: 'Stack them against the window', dur: 0, cost: 0, line: 'The head on the gasket, a straight bar across, the light behind.', reads: { '': 'No light anywhere along the bar.', warp: 'A thin line of light near the middle.', fold: 'A thin line of light near the middle.' } },
      { id: 'plate', name: 'Feeler gauge under the head', on: ['you'], dur: 1, cost: 0, line: 'The bare head on the flat plate, a two-thousandths blade all around it.', reads: { '': 'The blade will not go in anywhere.', warp: 'The blade slides in under the middle. So does one three times as thick.' } },
      { id: 'glass', name: 'Lay the gasket on glass', on: ['you'], dur: 1, cost: 0, line: 'By itself, under a lamp, pressed down with one finger.', reads: { '': 'It lies down all over.', fold: 'A ridge runs across it by the pushrod slot, and pops back up.' } },
      { id: 'hand', name: 'Hold a hand by the cylinder', dur: 0, cost: 0, line: 'An inch from the fins, not touching.', reads: { '': 'Warm, like a car hood in the sun.', hot: 'You pull your hand away in a second.' } }
    ],
    how: ['Why a head gasket goes twice', 'The gasket fills the gap between two flat metal faces, and it holds the fire in and the oil out. It can only do that if both faces really are flat. An engine that has run hot often has a head bowed by a few thousandths of an inch. You cannot see that, but a feeler gauge on a flat plate can. Then ask why it ran hot. On an air-cooled engine the answer is often grass packed in the fins, and if it stays there, the new gasket goes the same way.']
  });

  // Master class. Real case (docs/research/master-class/vehicles.md): case S1, the chainsaw that races at idle, bogs
  // in the cut and will not hold a tune, a pattern over several arboristsite threads: a crank seal leaking air looks
  // exactly like a bad carb, owners swap carbs first, and one saw held both pressure and vacuum tests and still ran
  // lean, so the leak opened only hot or running. Stihl's test: 0.5 bar must not fall to 0.3 within 20 seconds; the
  // field check is carb cleaner sprayed at each seal while it idles. Also from the notes: a cheap new part bad from new.
  R.add({
    id: 'fj-en-leansaw', shop: 'engines', grade: 6,
    title: 'Saw that will not hold a tune',
    story: 'A felling saw races at idle and bogs in the cut once it warms up. The owner installed a new carb and tuned it twice; it ran right for a while each time. The crew wants it by noon.',
    scene: 'A 60 cc saw from a tree crew. The new carb came from an online seller a month ago. Cold, the saw idles fine and cuts clean for a few minutes. You have a pressure and vacuum tester, a can of carb cleaner, a tach, and the shop saw\'s carb, known good.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 660 }, ticks: 10,
    words: { card: 'Job card', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'hot', name: 'Warm from cutting' }],
    stock: [],
    steps: [
      { id: 'seals', name: 'Replace both crank seals', on: ['you'], dur: 3, opt: true, cost: 90, line: 'Clutch, flywheel and covers off, new seals pressed in on both sides.' },
      { id: 'boot', name: 'Put in a new intake boot', on: ['you'], dur: 2, opt: true, cost: 20, line: 'Carb and filter box off to reach the rubber between the carb and the cylinder.' },
      { id: 'carb', name: 'Put in a dealer carb', on: ['you'], dur: 2, opt: true, cost: 60, line: 'A genuine carb from the dealer, set up on the tach.' },
      { id: 'back', name: 'Tune, cut and hand back', on: ['you'], dur: 1, line: 'A last tune on the tach, a test cut, and the saw back to the crew. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 6, loss: 2, why: 'The crew was promised the saw back by noon for an afternoon job.' }
    ],
    faults: [
      { id: 'seal', name: 'A crank seal leaks once warm', k: 'cause', when: ['hot'], tries: 2, fix: ['seals'], loss: 8,
        why: 'A worn seal lip holds cold and lifts as the crankshaft warms. Air gets in past the carb, the saw runs lean and can score its piston. Until the seals are replaced, it comes back.' },
      { id: 'boot', name: 'The intake boot is cracked', k: 'cause', when: ['hot'], tries: 2, fix: ['boot'], loss: 8,
        why: 'A crack in the rubber between carb and cylinder opens as it warms and shakes. It lets in air just like a bad seal. Until the boot is replaced, it comes back.' },
      { id: 'carb', name: 'The new carb meters lean', k: 'cause', when: ['hot'], fix: ['carb'], loss: 8,
        why: 'A cheap carb with a stiff metering diaphragm feeds too little fuel once warm, however the screws are set. Until a good carb goes on, it comes back.' }
    ],
    cases: [['seal'], ['boot'], ['carb']],
    checks: [
      { id: 'vac', name: 'Vacuum test the case, cold', dur: 1, cost: 10, line: 'Carb and muffler blocked off, 0.5 bar pulled on the case, the needle watched for 20 seconds.',
        reads: { '': 'Pulled to 0.5 bar; still above 0.45 after 20 seconds.', seal: 'Pulled to 0.5 bar; still above 0.45 after 20 seconds.', boot: 'Pulled to 0.5 bar; still above 0.45 after 20 seconds.' } },
      { id: 'tach', name: 'Cut warm with a tach on it', dur: 1, cost: 5, again: 2, adds: ['hot'], line: 'Ten minutes cutting a log, then the tach read at idle and in the cut.',
        reads: { '': 'Idles at 2,800 and holds 12,500 in the cut.', seal: 'Idle climbs to 4,000 and keeps changing; it bogs in the cut.', boot: 'Idle climbs to 4,000 and keeps changing; it bogs in the cut.', carb: 'Idle climbs to 4,000 and keeps changing; it bogs in the cut.' } },
      { id: 'spray', name: 'Mist cleaner round it, warm', dur: 1, cost: 5, again: 2, adds: ['hot'], line: 'Warmed up and idling, carb cleaner misted at each seal and joint in turn, one ear on the revs.',
        reads: { '': 'The revs never change wherever you mist.', seal: 'The revs jump when you mist behind the flywheel.', boot: 'The revs jump when you mist around the carb mount.' } },
      { id: 'swap', name: 'Cut warm on the known-good carb', dur: 2, cost: 10, adds: ['hot'], line: 'The shop saw\'s carb installed and set, then ten minutes of hard cutting and the tach.',
        reads: { '': 'Idles at 2,800 and holds 12,500 in the cut.', seal: 'Idle climbs to 4,000 and keeps changing; it bogs in the cut.', boot: 'Idle climbs to 4,000 and keeps changing; it bogs in the cut.' } }
    ],
    how: ['Why a leak looks like the carb', 'A two-stroke breathes through its crankcase, so the case must be airtight. Air leaking in at a seal or the intake boot leans the mix, and a lean saw races, bogs and will not hold a tune, just like a bad carb. A seal can hold cold and leak only hot, so a cold leak test may pass. Test it warm, mist cleaner at each joint and listen for the revs, or try a carb you know is good. A tune that holds after a warm cut is the proof.']
  });

  // Master class. Real case (docs/research/master-class/vehicles.md): case S2, the mower that dies after 20 to 45 minutes
  // and starts again cool, a pattern over several owners' threads: strong spark cold, the coil cooled off before anyone
  // tested it, a new coil from an online seller bad from new. The maker's own page (briggsandstratton.com, ignition theory
  // and testing) says to test spark right after it dies and to look for a stop wire rubbed through. A tank that cannot
  // breathe dies on the same clock with its spark still good.
  R.add({
    id: 'fj-en-hotquit', shop: 'engines', grade: 6,
    title: 'Quits after half an hour, every time',
    story: 'A garden tractor mows half an hour and quits. An hour later it starts right up. The owner put in a new plug and an online coil. It ran one Saturday, then did it again.',
    scene: 'A vacant lot behind the shop, knee high in grass, and a garden tractor that starts every time you touch the key. It is 8:00 and cool. You have a spark tester, a flashlight and a good pair of gloves. The owner has saved the old coil in a bag, in case it was good after all.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 20, unit: 'min', start: 480 }, ticks: 13,
    words: { card: 'Job card', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }],
    conds: [{ id: 'hot', name: 'Hot from mowing' }],
    stock: [],
    steps: [
      { id: 'coil', name: 'Put in the maker\'s coil', on: ['you'], dur: 3, opt: true, cost: 110, line: 'Shroud off, two bolts, and the gap to the flywheel set with a card.' },
      { id: 'wire', name: 'Run a new stop wire', on: ['you'], dur: 3, opt: true, cost: 45, line: 'Shroud off, a new wire from the coil to the key, clipped clear of the metal.' },
      { id: 'cap', name: 'New gas cap, tank flushed', on: ['you'], dur: 2, opt: true, cost: 30, line: 'The right vented cap, and the grass dust around the old one flushed out of the tank.' },
      { id: 'back', name: 'Hand it back', on: ['you'], dur: 1, line: 'Shroud on, washed, and the bill. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 8, loss: 2, why: 'The owner took the morning off work and has to leave by 10:45.' }
    ],
    faults: [
      { id: 'coil', name: 'The new coil cuts out when it is hot', k: 'cause', when: ['hot'], tries: 2, fix: ['coil'], loss: 8,
        why: 'A cheap coil can be bad from new. The fine wire inside parts as it heats and closes as it cools, so by the time anyone has the tester out, the spark is back.' },
      { id: 'wire', name: 'The stop wire rubs on the shroud', k: 'cause', when: ['hot'], tries: 2, fix: ['wire'], loss: 8,
        why: 'The key stops the engine by grounding this wire. Its cover is worn through under the shroud, and once it is hot and soft the bare copper touches metal. The engine thinks you turned the key off.' },
      { id: 'cap', name: 'The gas cap cannot breathe', k: 'cause', when: ['hot'], fix: ['cap'], loss: 8,
        why: 'Gas leaves the tank and no air gets in to replace it. After half an hour the pull of the empty space holds the gas back. Sitting for an hour lets air creep in, and it starts again.' }
    ],
    cases: [['coil'], ['wire'], ['cap']],
    checks: [
      { id: 'cold', name: 'Spark test, cold', dur: 1, cost: 0, line: 'The tester on the plug lead, before it has done any work.',
        reads: { '': 'A fat blue spark on every turn.', cap: 'A fat blue spark on every turn.' } },
      { id: 'mow', name: 'Mow until it quits, then spark', dur: 2, cost: 5, again: 2, adds: ['hot'], line: 'The tester already in line, so you can look the second it stops.',
        reads: { '': 'Forty minutes in tall grass and it never misses.', coil: 'It quits at thirty minutes. The tester is dark while it winds down.', wire: 'It quits at thirty minutes. The tester is dark while it winds down.', cap: 'It quits at thirty minutes. The tester is still flashing blue while it winds down.' } },
      { id: 'off', name: 'Mow with the stop wire off', dur: 2, cost: 5, again: 2, adds: ['hot'], line: 'Unplugged at the coil. Neither the key nor the seat can stop it now, so a helper walks along with a hand by the gas valve.',
        reads: { '': 'Forty minutes in tall grass and it never misses.', coil: 'It quits at thirty minutes. The tester is dark while it winds down.', cap: 'It quits at thirty minutes. The tester is still flashing blue while it winds down.' } },
      { id: 'loose', name: 'Crack the cap as it sags', dur: 2, cost: 5, adds: ['hot'], line: 'Mowing until it starts to sag, one hand ready on the gas cap.',
        reads: { '': 'Nothing changes when you loosen it.', cap: 'A long hiss, and the engine picks up again.' } }
    ],
    how: ['Why you test it the second it dies', 'Heat faults heal as they cool. Wait ten minutes and the spark is back, so a strong spark on a cold engine proves nothing. Put the tester in line first, then mow until it stops. Spark still there means look at the gas. No spark has two common causes that look the same: the coil, or the wire that grounds it to stop the engine. Unplug that wire at the coil and run it hot again. If it still quits, it is the coil, even a new one. One good run is not proof either, so run it twice.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
