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
      { k: 'by', a: 'load', t: 11, loss: 3, why: 'The owner collects at 2:50 to beat the storm.' }
    ],
    faults: [
      { id: 'gas', name: 'The owner\'s gas was stale too', k: 'bad', stock: 'gas', loss: 4, why: 'Last year\'s gas has lost its light ends and taken on water. It starts hard and varnishes the clean jets again.' },
      { id: 'kit', name: 'The kit needle did not fit the seat', k: 'bad', stock: 'kit', loss: 3, why: 'A generic needle that does not match the seat lets the bowl overfill. It runs rich, floods, and comes back.' }
    ],
    checks: [
      { id: 'sniff', name: 'Sniff the owner\'s can', dur: 0, cost: 0, line: 'Open it and smell.', reads: { '': 'A strong smell of gas.', gas: 'A strong smell of gas.' } },
      { id: 'jar', name: 'Pour a little in a clear jar', dur: 1, cost: 1, line: 'Let it settle and hold it to the light.', reads: { '': 'Pale and clear all the way down.', gas: 'Dark yellow, with a cloudy layer at the bottom.' } },
      { id: 'match', name: 'Lay the kit by the old parts', dur: 1, cost: 0, line: 'Needle by needle, gasket by gasket.', reads: { '': 'Every part matches the old one.', kit: 'The new needle tip is a different shape.' } }
    ],
    how: ['Why a stored engine will not start', 'Gas goes stale in months. The light parts that make it start easily evaporate, and gas with alcohol in it soaks up water, which settles to the bottom. What is left dries in the carburetor into varnish that blocks the tiny jets. Cleaning the carburetor fixes it only if the new gas is good: stale gas from the garage puts the varnish straight back. A clear jar shows old gas by its color and the layer of water at the bottom.']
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
      { id: 'lean', name: 'The premix was short of oil', k: 'bad', stock: 'fuel', loss: 5, why: 'The deckhand mixed it at half the oil. A two-stroke gets its oil from the fuel: lean on oil, it scores its pistons on the first long run.' },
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
        why: 'A cheap carb with a stiff metering diaphragm feeds too little fuel once warm, whatever the screws say. Until a good carb goes on, it comes back.' }
    ],
    cases: [['seal'], ['boot'], ['carb']],
    checks: [
      { id: 'vac', name: 'Vacuum test the case, cold', dur: 1, cost: 10, line: 'Carb and muffler blocked off, 0.5 bar pulled on the case, the needle watched for 20 seconds.',
        reads: { '': 'Pulled to 0.5 bar; still above 0.45 after 20 seconds.', seal: 'Pulled to 0.5 bar; still above 0.45 after 20 seconds.', boot: 'Pulled to 0.5 bar; still above 0.45 after 20 seconds.' } },
      { id: 'tach', name: 'Cut warm with a tach on it', dur: 1, cost: 5, again: 2, adds: ['hot'], line: 'Ten minutes cutting a log, then the tach read at idle and in the cut.',
        reads: { '': 'Idles at 2,800 and holds 12,500 in the cut.', seal: 'Idle climbs to 4,000 and hunts; it bogs in the cut.', boot: 'Idle climbs to 4,000 and hunts; it bogs in the cut.', carb: 'Idle climbs to 4,000 and hunts; it bogs in the cut.' } },
      { id: 'spray', name: 'Mist cleaner round it, warm', dur: 1, cost: 5, again: 2, adds: ['hot'], line: 'Warmed up and idling, carb cleaner misted at each seal and joint in turn, one ear on the revs.',
        reads: { '': 'The revs never change wherever you mist.', seal: 'The revs jump when you mist behind the flywheel.', boot: 'The revs jump when you mist round the carb mount.' } },
      { id: 'swap', name: 'Cut warm on the known-good carb', dur: 2, cost: 10, adds: ['hot'], line: 'The shop saw\'s carb installed and set, then ten minutes of hard cutting and the tach.',
        reads: { '': 'Idles at 2,800 and holds 12,500 in the cut.', seal: 'Idle climbs to 4,000 and hunts; it bogs in the cut.', boot: 'Idle climbs to 4,000 and hunts; it bogs in the cut.' } }
    ],
    how: ['Why a leak looks like the carb', 'A two-stroke breathes through its crankcase, so the case must be airtight. Air leaking in at a seal or the intake boot leans the mix, and a lean saw races, bogs and will not hold a tune, just like a bad carb. A seal can hold cold and leak only hot, so a cold leak test may pass. Test it warm, mist cleaner at each joint and listen for the revs, or try a carb you know is good. A tune that holds after a warm cut is the proof.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
