/* Signal set: Long way home, the hard set of the Motorcycle shop (grades 3 and 4; rules in test/test-hard-sets.js, pars
   pinned in test/fixtures/hard/motorcycles.json). Bikes that let their riders down far from home: they behave in the
   garage and misbehave hot, wet or under load. Each board has its own layout and its own trap:
     hmc-prime    a fuel tap that needs engine vacuum     hmc-phase   three legs that have to match
     hmc-whine    pulling and coasting load two faces     hmc-plates  new clutch plates burned by what holds them open
     hmc-coils    a dash that looks fine on poor power    hmc-breaker it cuts out and comes back by itself
   Power, spark and fuel are on the car skin; gears and the clutch are on the mechanical bike skin.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, skin, grade, move, says, text, rig, more) {
    rig.skin = skin;
    var j = { id: id, skin: skin, grade: grade, move: move, says: says, scene: text.scene, rig: rig, how: { h: text.how[0], b: text.how.slice(1).join('\n\n') } };
    if (text.ask) { j.questions = text.ask.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-motorcycles', shop: 'motorcycles', area: 'Vehicles', title: 'Long way home', blurb: 'Bikes that let their riders down far from home. Hot, wet or under load is when they tell you.', jobs: [

    // A vacuum fuel tap needs fuel and engine vacuum. The prime setting goes around the vacuum side, so one click of the
    // tap splits the two.
    job('hmc-prime', 'car', 3, 'twoneeds', [['Engine', 'dim']], {
      scene: 'A touring bike from the eighties, two states from home with camping gear on the back. It idles well and runs out of breath above fifty. At the last stop somebody cleaned all four carburetors in a campground, and it made no difference. The fuel tap on this one has no off setting. It opens by itself when the engine runs, and it has a setting marked prime.',
      ask: [['When did it start?', 'After I had the tank off to change the spark plugs.'], ['Have you tried the prime setting?', 'I was told never to touch it.']],
      how: ['How a tap can open by itself',
        'Many older bikes have a fuel tap with a small rubber diaphragm in it. A thin hose brings engine vacuum to the diaphragm, which lifts a valve and lets fuel down. Stop the engine and the fuel stops too. The tap needs two things at once, fuel and vacuum, and it gives only as much as the weaker one allows.',
        'The prime setting lets fuel straight past the valve, to fill empty carburetors. Turned to prime, this bike pulled hard, so the tank, the line and the carburetors were ruled out in one move. The vacuum side was left. Vacuum was good at the engine and low at the tap. The little hose had split when the tank came off.',
        'A mechanic cuts a new piece of hose and puts the tap back to its normal setting, so a stuck carburetor cannot flood the engine overnight.'] },
      { title: 'Out of breath above fifty',
        story: 'The engine idles fine and fades above fifty, loaded or not. The carburetors are spotless now, all four of them. I am eight hundred miles from home.',
        parts: [p('supply', 0, 2, 'Fuel tank'), p('wire', 1, 2, 'Tank screen', [0]), p('supply', 0, 4, 'Engine vacuum'), p('wire', 1, 4, 'Intake port', [2]), p('wire', 2, 4, 'Vacuum hose', [3]),
          p('and', 3, 3, 'Diaphragm', [1, 4]), p('switch', 3, 1, 'Prime setting', [1], { on: 0 }), p('or', 4, 2, 'Tap outlet', [5, 6]),
          p('wire', 5, 2, 'Fuel line', [7]), p('wire', 6, 2, 'Carburetors', [8]), p('load', 7, 2, 'Engine', [9])],
        modules: [], fault: [4, 'weak'],
        manual: {
          system: 'Fuel runs down from the tank through a screen to the tap. Inside the tap a rubber diaphragm holds a valve shut until engine vacuum lifts it. The vacuum comes from a port on the intake. The weaker of the two, fuel or vacuum, sets how much the tap lets through. The prime setting is a way around the valve. From the tap, a line feeds the carburetors.',
          modules: {},
          parts: { 0: 'Fuel tank: full since the last stop.', 1: 'Tank screen: the fine screen over the tap pickup.', 2: 'Engine vacuum: the pull the running engine makes.', 3: 'Intake port: the brass nipple on the number two intake.',
            4: 'Vacuum hose: thin rubber from the intake port to the back of the tap.', 5: 'Diaphragm: opens the tap when it has fuel and vacuum.', 6: 'Prime setting: lets fuel past the diaphragm. Off now.', 7: 'Tap outlet: where fuel leaves the tap by either way.',
            8: 'Fuel line: from the tap to the carburetors.', 9: 'Carburetors: all four, cleaned yesterday.', 10: 'Engine: how it pulls at speed.' },
          notes: ['Tip: when a part needs two things, find a way to go around one of them. What the engine does next tells you which side to read.', 'Symptom: fades at speed. Causes: too little fuel to the tap, or too little vacuum to open it.'] } },
      { herring: 'Carburetors' }),

    // Instruments have a small regulator of their own, so a normal dash says nothing about the power the coils get.
    job('hmc-coils', 'car', 3, 'hidden', [['Dash', 'steady'], ['Headlight', 'steady'], ['Engine', 'dim']], {
      scene: 'A forty-year-old four-cylinder that was running sweetly when it left home. After two hours at speed it misses and runs flat, and by evening it is down to fifty. The gauges look perfect. The headlight got its own relay years ago, fed straight from the battery. The harness and the coils are under the tank, and the rider carries a spare set that he has already decided to put in.',
      ask: [['Does it get better after a stop?', 'For a while. It is always worst when everything is hot.'], ['Why a relay for the headlight?', 'The old one was yellow. The relay cured it in five minutes.']],
      how: ['Why good gauges can hide poor power',
        'On many older bikes the coils are fed the long way: battery, key switch, a plug at the steering head, the harness and the kill switch. Every joint loses a little voltage. After forty years the copper is dull and the joints are warm, and the coils are left with far less than the battery holds. Weak spark shows first when the engine is hot and working.',
        'The dash shared that same feed and looked fine, because its small regulator holds the gauges steady on whatever it is given. So the gauges cleared nothing. The battery was good, the feed was good into the harness, and it was low at the far end. The yellow headlight had been the first sign of it.',
        'A mechanic repairs the harness, or feeds the coils from the battery through a relay that the old wire only has to switch.'] },
      { title: 'Down to fifty by evening',
        story: 'The engine goes flat when it gets hot, worse every hour. The dash is normal and the headlight is bright, so the electrical side is fine. I have spare coils with me. Can you put them in?',
        parts: [p('supply', 0, 2, 'Battery'), p('wire', 1, 4, 'Light relay', [0]), p('load', 2, 4, 'Headlight', [1]), p('wire', 1, 2, 'Main wire', [0]), p('switch', 2, 2, 'Key switch', [3], { on: 1 }),
          p('wire', 3, 2, 'Steering plug', [4], { b: 1 }), p('wire', 4, 2, 'Main harness', [5], { b: 1 }), p('regulator', 5, 0, 'Dash regulator', [6]), p('load', 6, 0, 'Dash', [7]),
          p('switch', 5, 2, 'Kill switch', [6], { on: 1 }), p('wire', 6, 2, 'Coils', [9], { b: 1 }), p('load', 7, 2, 'Engine', [10])],
        modules: [], fault: [6, 'weak'],
        manual: {
          system: 'Power goes from the battery to the key switch, past the steering head, and back along the frame. From there it splits. One branch runs the instruments through a small regulator that holds them steady. The other goes through the kill switch to the coils, which make the spark. The headlight was moved to a relay of its own, fed straight from the battery.',
          modules: {},
          parts: { 0: 'Battery: one year old.', 1: 'Light relay: feeds the headlight from the battery.', 2: 'Headlight: on its own relay.', 3: 'Main wire: battery to key switch.', 4: 'Key switch: on.', 5: 'Steering plug: where the wires pass the steering head. Inside the headlight shell: reading it costs one more.',
            6: 'Main harness: runs back along the frame to the dash branch and the kill switch. Under the tank: reading it costs one more.', 7: 'Dash regulator: holds the gauges at a steady feed.', 8: 'Dash: gauges and their lamps.', 9: 'Kill switch: set to run.', 10: 'Coils: make the spark. Under the tank: reading them costs one more.', 11: 'Engine: how it pulls when hot.' },
          notes: ['Tip: a regulator holds its output steady on a poor feed. Read what goes in before you trust what comes out.', 'Symptom: runs flat when hot. Causes: worn coils, or too little power reaching them.'] } },
      { herring: 'Coils' }),

    // A clutch that is never quite let go slips a little all the time and cooks any plates you put in.
    job('hmc-plates', 'bike', 4, 'upstream', [['Rear wheel', 'dim']], {
      scene: 'A middleweight twin that has been through two clutches this summer. The plates came out black and warped both times, and the third set is in a box on the luggage rack. The revs flare on hills and the bike falls behind. It has new handlebars, three inches taller than the old ones. The rider says the lever feels wonderfully light now and starts to work the moment you touch it.',
      ask: [['How long did the last plates live?', 'Four hundred miles. They were the good brand too.'], ['Who put the bars on?', 'I did, over the winter. Everything reached, just about.']],
      how: ['Why the lever needs a little slop',
        'Strong springs squeeze the clutch plates together, and pulling the lever takes that squeeze away. With the lever out, the cable has to let go completely, so a mechanic leaves a small gap at the lever before it starts to pull. No gap means the cable is still pulling a little all the time.',
        'These plates were burned, and they were not the cause. The squeeze was low at the pressure plate and low at the release rod, though the springs were strong. The taller bars had used up every bit of cable, so it stayed partly pulled. The clutch slipped a little on every hill and cooked each new set.',
        'A mechanic puts in a longer cable, sets the gap at the lever, turns the bars from side to side to see that it stays, and only then opens the clutch.'] },
      { title: 'Two sets of plates in one summer',
        story: 'It slips again. The revs go up, and the rear wheel gets about half of the pull. New plates lasted four hundred miles. I brought another set, so just put those in and I will be on my way.',
        parts: [p('supply', 0, 1, 'Engine'), p('wire', 1, 1, 'Primary drive', [0]), p('supply', 0, 3, 'Clamp springs'), p('switch', 1, 3, 'Lever out', [2], { on: 1 }), p('wire', 2, 3, 'Clutch cable', [3]), p('wire', 3, 3, 'Release rod', [4]), p('wire', 4, 3, 'Pressure plate', [5], { b: 1 }),
          p('and', 5, 2, 'Clutch plates', [1, 6], { b: 1 }), p('wire', 6, 2, 'Gearbox', [7]), p('load', 7, 2, 'Rear wheel', [8])],
        modules: [], fault: [4, 'weak'], kills: [{ p: 7 }],
        manual: {
          system: 'The engine turns the clutch through the primary gears. Strong springs squeeze the plates together, and the plates pass on as much turn as the squeeze allows. Pulling the lever takes the squeeze away by way of a rod and the pressure plate. With the lever out, each of those parts has to let go completely. What gets through the plates goes to the gearbox and the rear wheel.',
          modules: {},
          parts: { 0: 'Engine: pulling on a hill.', 1: 'Primary drive: gears from the crankshaft to the clutch.', 2: 'Clamp springs: squeeze the plates together.', 3: 'Lever out: the hand lever, let go.', 4: 'Clutch cable: from the hand lever down to the release rod.', 5: 'Release rod: pushes the pressure plate off when the lever is pulled.',
            6: 'Pressure plate: presses the plates together. Behind the clutch cover: checking it costs one more.', 7: 'Clutch plates: pass the turn when they are squeezed. Behind the clutch cover: checking them costs one more.', 8: 'Gearbox: in fourth.', 9: 'Rear wheel: what reaches the road.' },
          notes: ['Tip: when a new part dies like the old one, look at what works on it before you spend another.', 'Symptom: revs rise and the bike does not. Causes: worn plates, or plates that are not being squeezed.'] } },
      { herring: 'Clutch plates' }),

    // Three legs of a stator. One reading means little alone; the odd one of three is the finding.
    job('hmc-phase', 'car', 4, 'compare', [['Battery charge', 'dim']], {
      scene: 'An adventure bike that goes flat on long days with heated grips and lights on, and manages fine on quick rides. It has had a battery and a regulator this season. The stator sends its power up on three matching yellow wires. They are the same color, so no one can say which is which, and the last shop tested one and called it good. The stator itself is behind the side cover, in oil.',
      ask: [['How flat does it get?', 'After a whole day with everything on, it will not crank. After a quick run it is fine.'], ['What did the last shop test?', 'He showed me one yellow wire on his meter. It looked healthy.']],
      how: ['Why a charging system has three wires',
        'A stator is three sets of windings, and each pair of its wires sends out power in turn. The regulator blends the three into a smooth feed for the battery. Lose part of one and the bike still charges, just less. On a short ride nobody notices. With grips and lamps on all day, the battery fills the gap until it is empty.',
        'One good reading proved one leg. The test is to read all three at the same engine speed and compare them, because healthy ones match. Here the second leg was lower than the other two at the plug, and lower at the stator as well. So the plug was fine, and the winding had cooked in its oil.',
        'A mechanic replaces the stator, and checks the regulator too, because a bad one can overheat a stator.'] },
      { title: 'Flat at the end of every long day',
        story: 'The battery charge is low by the end of any long ride. New battery, new regulator, and no change. The last shop tested the stator and said it was good.',
        parts: [p('supply', 0, 2, 'Rotor'), p('wire', 1, 0, 'Leg one', [0], { b: 1 }), p('wire', 1, 2, 'Leg two', [0], { b: 1 }), p('wire', 1, 4, 'Leg three', [0], { b: 1 }),
          p('wire', 2, 0, 'Pin one', [1]), p('wire', 2, 2, 'Pin two', [2]), p('wire', 2, 4, 'Pin three', [3]),
          p('and', 3, 1, 'Diode bridge', [4, 5]), p('and', 4, 2, 'Regulator', [7, 6]), p('wire', 5, 2, 'Output wire', [8]), p('load', 6, 2, 'Battery charge', [9])],
        modules: [], fault: [2, 'weak'],
        manual: {
          system: 'A magnet on the crankshaft spins around the stator and makes power in three sets of windings. Each sends its share up its own yellow wire to a plug under the seat. Past the plug, the regulator blends all three into one feed for the battery. It can only give what the weakest of the three allows. All three legs are wound alike.',
          modules: {},
          parts: { 0: 'Rotor: the spinning magnet, engine at a fast idle.', 1: 'Leg one: the first winding. Behind the side cover: reading it costs one more.', 2: 'Leg two: the second winding. Behind the side cover: reading it costs one more.', 3: 'Leg three: the third winding. Behind the side cover: reading it costs one more.',
            4: 'Pin one: the first yellow wire at the plug.', 5: 'Pin two: the second yellow wire at the plug.', 6: 'Pin three: the third yellow wire at the plug.', 7: 'Diode bridge: blends the first two legs.', 8: 'Regulator: adds the third and holds the output. New this season.', 9: 'Output wire: from the regulator to the battery.', 10: 'Battery charge: how well the battery is being filled.' },
          notes: ['Tip: one reading from a set of three proves one of three. Read them all the same way and look for the odd one.', 'Symptom: charges, but too little. Causes: any of the three legs, its pin, or what follows them.'] } },
      { herring: 'Regulator' }),

    // Shaft drive: pulling loads one side of the gear teeth and coasting loads the other. A whine that goes away on the
    // overrun is on the drive side.
    job('hmc-whine', 'bike', 4, 'flip', [['Ride feel', 'flickering']], {
      scene: 'A shaft-drive tourer with ninety thousand miles and a whine that comes up through the foot pegs. The owner has ridden with it since the mountains and turned the radio up. A friend rode behind and swears it is the wheel bearing. The bike is strapped on the shop rollers, so you can hold it at speed with the throttle on, or close the throttle and let it coast.',
      ask: [['Is it there all the time?', 'I only notice it on the highway. I have not paid attention to when.'], ['When was the gear oil changed?', 'Every year. The last oil that came out had a shine to it.']],
      how: ['What a whine says when you close the throttle',
        'Gear teeth have two faces. When the bike pulls, the pinion, the small gear, pushes on one face of the crown wheel teeth. When it coasts, the wheel drives the engine and the load moves to the other face. A bearing or a shaft turns the same way in both cases, so it usually makes its noise in both.',
        'Here the whine was there under power and gone while coasting. That cleared the shaft, the gearbox and the wheel bearing, because all of them were still turning. Only the face that carries the load under power was left. Years of touring with a trailer had worn it rough, and the shine in the oil was metal.',
        'A mechanic pulls the final drive, checks the gear contact pattern with marking paste, and replaces the gears as a matched pair.'] },
      { title: 'A whine through the foot pegs',
        story: 'The ride feel has changed: a whine I can feel in my feet, worst on the highway. It still pulls as hard as ever. My friend says wheel bearing. I have nine hundred miles to go.',
        parts: [p('supply', 0, 2, 'Engine'), p('wire', 1, 2, 'Gearbox', [0]), p('wire', 2, 2, 'Driveshaft', [1]), p('switch', 3, 1, 'Throttle on', [2], { on: 1 }), p('switch', 3, 3, 'Coasting', [2], { on: 0 }),
          p('wire', 4, 1, 'Drive face', [3]), p('wire', 4, 3, 'Coast face', [4]), p('or', 5, 2, 'Crown wheel', [5, 6]), p('wire', 6, 2, 'Wheel bearing', [7]), p('load', 7, 2, 'Ride feel', [8])],
        modules: [], fault: [5, 'noisy'],
        manual: {
          system: 'The engine turns the gearbox, and a shaft runs back to the gears at the rear wheel. A small pinion there meets a large crown wheel. With the throttle on, the load sits on one face of the teeth. With the throttle closed, the wheel pushes back and the load sits on the other. The crown wheel turns the hub on its bearing, and the rider feels all of it.',
          modules: {},
          parts: { 0: 'Engine: held at highway speed on the rollers.', 1: 'Gearbox: in top gear.', 2: 'Driveshaft: turns inside the swingarm.', 3: 'Throttle on: the bike pulling against the rollers. On now.', 4: 'Coasting: throttle closed, the rollers pushing the bike. Off now.',
            5: 'Drive face: the side of the gear teeth that takes the load when the bike pulls.', 6: 'Coast face: the side of the gear teeth that takes the load when the bike coasts.', 7: 'Crown wheel: the large gear, turned through either face.', 8: 'Wheel bearing: carries the rear hub.', 9: 'Ride feel: what comes up through the pegs.' },
          notes: ['Tip: change what carries the load and listen again. A noise that comes and goes with it is on one side only.', 'Symptom: a whine with full pull. Causes: anything that turns between the engine and the hub.'] } },
      { herring: 'Wheel bearing' }),

    // A classic main breaker resets itself. The gauge is on the battery side, so it never moves, and a meter reads normal.
    job('hmc-breaker', 'car', 4, 'split', [['Volt gauge', 'steady'], ['Headlight', 'flickering'], ['Engine', 'flickering']], {
      scene: 'A big twin on a trailer, with a rider who walked the last mile. At sixty the whole bike switched itself off, then on again two seconds later. It did that four times before he gave up. No fuse is blown, because the main line on this bike has none. The dealer two towns back replaced the ignition module. On the shop rollers, hot and with everything switched on, it does it again.',
      ask: [['What goes off?', 'All of it. Engine, headlight, everything. Then it all comes back without me touching anything.'], ['When does it do it?', 'Hot day, long road, everything switched on.']],
      how: ['How a bike can switch itself off and on',
        'Some motorcycles have a small self-resetting breaker in the main line where a fuse would be. Inside, a metal strip bends when it gets hot and opens the line. It cools, snaps back, and everything works again. That protects the wiring. After years of heat and shaking the strip gets lazy and opens at loads it used to carry all day.',
        'Engine and headlight quit together, so the cause was in what they share. The volt gauge is wired on the battery side and never moved. A plain meter read normal everywhere, because the level was right and only the timing was wrong. On the scope, the line was solid going into the breaker and broken coming out.',
        'A mechanic replaces it with a new one of the same rating, and first checks the line for a rubbed wire that could have overloaded it.'] },
      { title: 'Off and on again at sixty',
        story: 'Everything cuts out and comes back by itself: the engine, the headlight, all of it. The volt gauge never moves. I paid for an ignition module and it did it again on the way home.',
        parts: [p('supply', 0, 2, 'Charging system'), p('wire', 1, 2, 'Battery', [0]), p('meter', 2, 0, 'Volt gauge', [1]), p('wire', 2, 2, 'Main wire', [1]), p('limit', 3, 2, 'Main breaker', [3], { max: 2 }),
          p('switch', 4, 2, 'Key switch', [4], { on: 1 }), p('wire', 5, 2, 'Harness plug', [5]), p('wire', 6, 1, 'Ignition module', [6]), p('load', 7, 1, 'Engine', [7]), p('load', 6, 3, 'Headlight', [6])],
        modules: [], fault: [4, 'trips'],
        manual: {
          system: 'The charging system keeps the battery up, and the volt gauge is wired right there. One heavy wire leaves the battery and feeds the rest of the bike. It passes a breaker that protects it, then the key switch, then the plug where the harness splits. One side runs the ignition and the engine. The other side runs the headlight.',
          modules: {},
          parts: { 0: 'Charging system: the generator and its regulator.', 1: 'Battery: tested good at the dealer.', 2: 'Volt gauge: reads the battery.', 3: 'Main wire: the heavy line from the battery.', 4: 'Main breaker: protects the main line, and passes everything the bike uses.',
            5: 'Key switch: on.', 6: 'Harness plug: where the main line splits.', 7: 'Ignition module: replaced last week.', 8: 'Engine: what you hear.', 9: 'Headlight: what you see.' },
          notes: ['Tip: things that quit together share something. Find where the shared line is still solid and where it is not.', 'Symptom: everything drops out for a moment. Causes: a break that comes and goes anywhere in the shared line. A meter shows only the level.'] } },
      { herring: 'Ignition module' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
