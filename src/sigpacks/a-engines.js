/* Signal set: Small engines (docs/plan-shops.md, Wave B, rank 13; design sheet docs/shops/small-engines.md). Mowers,
   a riding mower, a string trimmer, a chainsaw, a leaf blower, a snow blower and portable generators, on the car skin.
   On this bench the multimeter reads what gets through each point: on the fuel side the level is how much fuel flows,
   on the spark side how strong the spark is, and on a generator the voltage itself. Easiest first. Each job is
   { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?, voices?, how }, as in
   src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee to 4 Senior), to be checked against real players.
   how is the how-it-works card shown in the Field manual after the job is solved. test/test-engines.js checks the set
   and pins its pars. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  // What a reading means on this bench, the same note on every engine job.
  var FUEL_NOTE = 'Readings: on the fuel side the gauge shows how much fuel gets through each point, from none to too much. On the spark side the tester shows how strong the spark is at each point. The engine shows how it runs for free.';
  var START_NOTE = 'Readings: on the starting circuit the multimeter reads the real voltage at that point.';
  var GEN_NOTE = 'Readings: on the generator side the multimeter reads the real voltage at that point.';
  var SCENES = {
    'eg-outlets': 'A portable generator on a driveway after a storm, the engine running at a steady drone. A work light and a box fan are plugged into its panel, and neither one comes on. The little voltage gauge on the panel sits in its usual spot. An hour ago the owner plugged in a space heater beside the fan, and everything went off together. The heater has been unplugged since.',
    'eg-rider': 'A riding mower pulled out of the shed for the first cut of spring. With the brake pedal held down and the key turned to start, the starter makes no sound at all. The headlight switch on the dash is off. The owner left the mower in the shed all winter and has a new battery in the cart, ready to swap in.',
    'eg-trimmer': 'A gas string trimmer on the bench, about six years old. The owner pulls the starter rope until his arm aches and the engine never even pops. Pressing the clear primer bulb on the side fills it with fuel every time. Last week the trimmer slipped off the tailgate onto the driveway, and the owner has a quote for a new carburetor in his pocket.',
    'eg-twin': 'A riding mower with a two-cylinder engine, one cylinder on each side of a V. It starts but shakes and runs rough, with half the power it used to have. After a minute of running, the left exhaust pipe is too hot to touch and the right one stays cold. Both cylinders share one carburetor and one fuel line.',
    'eg-dc': 'A portable generator at a campsite, run each evening to charge the camper battery. The 12 volt charging outlet on its panel barely charges the battery any more, and the charger lamp glows faintly. A work light on the 120 volt outlet beside it is as bright as ever. The owner has run it on the same fuel can all summer.',
    'eg-snow': 'A two-stage snow blower on a cold morning, the driveway half cleared. It starts on the first pull but runs ragged, bogs as soon as it bites into the snow, and will not hold its speed. The owner drained last season\'s gas and filled the tank with fresh fuel yesterday. The spark plug is new this winter.',
    'eg-saw': 'A homeowner chainsaw that cut firewood fine last month. Now it will not start at all, and the owner has pulled the rope with the choke on for twenty minutes. A neighbor with the same saw had to buy a new ignition coil last year, so the owner is sure that is the trouble. The fuel in the tank is fresh, and the primer bulb on the carburetor fills each time it is pressed.',
    'eg-mower': 'A push mower that sat in the garage all winter with half a tank of gas in it. In spring it will not start, no matter how many pulls. The owner has already put in a new spark plug and cleaned the air filter. The fuel in the tank smells stale and looks darker than fresh gas.',
    'eg-blower': 'A backpack leaf blower used by a lawn crew every day. It idles fine but bogs and loses power when the throttle is opened, and it will not reach full speed. The fuel is fresh from the crew\'s can. Another shop has already quoted a new carburetor for it.',
    'eg-cords': 'A portable generator on a building site, feeding a power strip at the end of a long cord reel. The work lights look dim and the radio sounds thin. The table saw and a floor fan on the same strip are both switched off. The foreman thinks the cord reel is too long and thin for the job. Everything on the strip sat out in the rain overnight.',
    'eg-float': 'A push mower that runs, but leaves a puff of black smoke when it starts and smells strongly of gas. This is the third spark plug this month: each new plug runs for a few hours, then comes out black and wet. The owner wants one more new plug. The oil on the dipstick looks thinner than usual.',
    'eg-surge': 'An inverter generator at a tailgate party. The engine keeps speeding up and slowing down every few seconds, a steady rise and fall that the owner can hear across the lot. The lamp plugged into it stays perfectly steady. The generator sat in a truck bed for most of the summer with fuel in it.'
  };
  var MOVES = { 'eg-outlets': 'free', 'eg-rider': 'flip', 'eg-trimmer': 'twoneeds', 'eg-twin': 'compare', 'eg-dc': 'hidden', 'eg-snow': 'walk',
    'eg-saw': 'guess', 'eg-mower': 'split', 'eg-blower': 'ports', 'eg-cords': 'neighbor', 'eg-float': 'upstream', 'eg-surge': 'shape' };
  var GRADES = { 'eg-outlets': 1, 'eg-rider': 2, 'eg-trimmer': 2, 'eg-twin': 2, 'eg-dc': 2, 'eg-snow': 3, 'eg-saw': 3, 'eg-mower': 3, 'eg-blower': 3,
    'eg-cords': 4, 'eg-float': 4, 'eg-surge': 4 };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'eg-outlets': [['What did you plug in last?', 'A space heater, next to the box fan.'], ['Did the engine change?', 'It bogged for a second, then went back to normal.']],
    'eg-rider': [['Does anything work with the key on?', 'I have not tried the lights.'], ['Was the mower worked on?', 'The dealer serviced it in the fall.']],
    'eg-trimmer': [['Does it ever pop or catch?', 'Not once since it fell.'], ['Did anything look different after it fell?', 'Nothing I could see.']],
    'eg-twin': [['When did it start?', 'Last week, after I washed the deck with the hose.'], ['Has the carb been worked on?', 'Never. It ran great all last year.']],
    'eg-dc': [['How long have you had it?', 'Four summers. It has always charged the camper battery overnight.'], ['Does the engine sound the same as ever?', 'I could not say. I start it and walk away.']],
    'eg-snow': [['Does it get worse as it runs?', 'Yes. It starts fine, then gets worse the longer it goes.'], ['When did it start?', 'Earlier this winter, after the first big storm.']],
    'eg-saw': [['Does it smell of gas?', 'A little, after all that pulling.'], ['Did anything change?', 'Nothing. It cut fine last month.']],
    'eg-mower': [['Did you add stabilizer last fall?', 'No. I just parked it.'], ['Have you had the carburetor apart?', 'No. I would not know where to start.']],
    'eg-blower': [['When does it bog?', 'Every time I open the throttle all the way.'], ['Is the fuel can clean?', 'It rides in the truck bed with the lid off.']],
    'eg-cords': [['When did the lights go dim?', 'Right after the rain, when we came back to work.'], ['Do the saw and the fan run?', 'We have not tried either one since the rain.']],
    'eg-float': [['Is there gas on the ground under it?', 'A few drops under the air filter after it sits.'], ['What happens to the new plugs?', 'They come out wet and black after a few hours.']],
    'eg-surge': [['Does it surge with nothing plugged in?', 'Yes. It surges either way.'], ['Does it surge more when it is cold?', 'Cold or warm, it is the same.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'eg-outlets': ['Why a generator breaker trips',
      'A portable generator can make only so many watts. Its panel has a breaker that opens when the outlets draw more current than the generator is rated for, so the windings do not overheat. A heater draws a lot of current, and a heater and a fan together can be more than a small generator can carry.\n\n' +
      'The engine ran and the voltage gauge, wired before the breaker, read normal, so the engine, the alternator and the regulator were all fine. Nothing came out of the breaker. A tech unplugs everything, resets the breaker, and plugs the loads back in one at a time, adding up their watts against the rating on the generator label.\n\n' +
      'Never run a generator indoors or in a garage. Its exhaust carries carbon monoxide.'],
    'eg-rider': ['Safety switches on a riding mower',
      'A riding mower will not crank unless its safety switches agree. The key sends power through a switch on the brake or clutch pedal, and often through switches on the blade control and the seat, to the starter solenoid. The solenoid then switches the heavy current to the starter.\n\n' +
      'Turning the headlights on was the cheap test. They lit, so the battery, the fuse and the key switch were all fine, and a new battery would not have helped. A meter found power going into the brake switch and none coming out with the pedal held down. Pedal switches sit low on the frame in dirt and grass, and their plungers stick or their contacts stop closing. A tech checks the switch with a meter before replacing it.\n\n' +
      'Never bypass a safety switch to make a mower start. They keep it from running over the operator.'],
    'eg-trimmer': ['Fuel and spark: what an engine needs',
      'A small engine needs fuel and spark at the same moment. The carburetor mixes fuel into the air, and a magnet in the flywheel sweeps past the ignition coil to make the spark. On most trimmers the stop switch kills the engine by grounding the coil, so a switch that stays grounded leaves no spark at all.\n\n' +
      'The primer bulb filled, so fuel was reaching the carburetor. The meter found strong output from the coil and nothing past the stop switch: the fall had bent it so it cut the spark even when set to run. On this board the switch is drawn in the path of the spark, so a switch that kills the spark passes nothing. A tech checks for spark with a spark tester before buying any part, then unplugs the stop wire from the coil and checks again. Spark with the wire off points straight at the switch.\n\n' +
      'Keep the plug wire off the plug while you work near the blade or line head.'],
    'eg-twin': ['Two cylinders, two coils',
      'A V-twin mower engine has one carburetor that feeds both cylinders through an intake manifold. Each cylinder has its own ignition coil, its own plug wire and its own spark plug, fired by the same flywheel magnet. When one cylinder stops firing, the engine runs on the other, rough and down on power.\n\n' +
      'The left cylinder fired, so the tank, the fuel pump, the carburetor and the flywheel were all fine. Only what the right cylinder has to itself was left. The meter found the right coil putting out nothing. Water from washing the deck can get into a coil connection, and coils can also fail with heat and age. A tech checks spark on each plug wire with a tester, and feels or measures each exhaust pipe to see which cylinder is idle.\n\n' +
      'An infrared thermometer on each exhaust pipe is a quick way to find a cold cylinder.'],
    'eg-dc': ['What a generator regulator hides',
      'A generator makes 120 volt power and, on many models, 12 volt power for charging batteries from its own winding. An automatic voltage regulator watches the 120 volt side and adjusts the generator to hold it steady. The 12 volt winding has no such control, so its output rises and falls with the engine speed.\n\n' +
      'The work light was bright, but that said nothing about the engine, because the voltage regulator held the 120 volt side up. The weak charging output pointed at what the two sides share. The meter found the engine side normal and low output after the governor: its linkage was sticking, so the engine ran too slow. A tech checks engine speed with a tachometer, or the frequency at an outlet, which reads below 60 hertz on a slow engine.\n\n' +
      'Set the governor only with the right tools and the maker\'s numbers. An overspeeding engine can damage itself and the loads.'],
    'eg-snow': ['Why a fuel tank needs a vent',
      'As an engine uses fuel, air has to flow into the tank to take its place. Most small engine tanks breathe through a tiny vent in the gas cap. If the vent plugs with dirt or ice, a vacuum builds in the tank, and the fuel flows out slower and slower.\n\n' +
      'Walking the meter along the fuel path from the tank found the flow already thin at the cap vent, before the fuel valve, the line or the carburetor. The fresh fuel and the new plug were never the trouble. A tech loosens the cap while the engine bogs: if it picks up, or air hisses in, the vent is blocked.\n\n' +
      'Replace a blocked cap with the right vented cap for the machine. Never drill a hole in a cap.'],
    'eg-saw': ['How a spark plug fouls',
      'A spark plug fires across a small gap at its tip. When a cold engine is pulled over and over with the choke on, raw fuel floods the cylinder and soaks the plug. A wet or carbon-fouled plug lets the spark leak away instead of jumping the gap, so the engine never fires.\n\n' +
      'The primer bulb filled, so fuel was coming through the carburetor and only the spark was in doubt. The owner was sure the coil had gone, but the guess had to be tested. The spark tester found a strong spark past the stop switch, which ruled out the coil without taking the housing off, and along the plug wire, and nothing at the plug tip. A tech pulls the plug, looks for a wet black tip, then dries or replaces it and sets the gap to the maker\'s number. A few pulls with the plug out clear the fuel.\n\n' +
      'Pull the plug wire before you touch the chain. A saw can kick over when you turn it by hand.'],
    'eg-mower': ['Why old gas stops a mower',
      'Gas left in a small engine for months goes stale. The lighter parts evaporate, and what is left turns to a sticky varnish. Inside the carburetor, the fuel passes through a tiny main jet on its way into the air, and varnish closes it long before the bowl stops filling.\n\n' +
      'Testing near the middle split a long fuel path in half each time. Fuel reached the float bowl, so the tank, the line and the inlet were fine, and the new plug was never the trouble. Nothing came out of the main jet. A tech removes the jet, cleans it with carburetor cleaner and a thin wire or a jet cleaning tool, and drains the old fuel.\n\n' +
      'Before storing an engine, add fuel stabilizer and run it a few minutes, or run the tank dry.'],
    'eg-blower': ['Read the carburetor before you replace it',
      'On many two-stroke blowers and trimmers, a soft fuel line runs from a small weighted filter in the bottom of the tank, called the pickup, to the carburetor. The carburetor has its own pump and metering parts inside. It can only meter the fuel it receives.\n\n' +
      'The gauge at the carburetor inlet found the flow already thin, so a new carburetor would not have helped. Walking back found a full flow out of the pickup filter, dirty can or not, and the drop along the fuel line. Years of ethanol fuel had left the line soft and swollen, and it had pinched nearly shut where it passes through the tank wall. At idle a thin flow is enough, and at full throttle it is not, so the engine bogs. A tech replaces the line and the filter together.\n\n' +
      'Fuel line is cheap. Replace it when it feels soft, sticky or brittle.'],
    'eg-cords': ['When one load drags the others down',
      'Every cord and tool on a generator shares the same output. A damaged cord, or one with water in its plug, can draw current through the damage even while its tool is switched off. That pulls the shared voltage down, and every other load on the strip suffers.\n\n' +
      'The lights and the radio were low, so the trouble was in something they share. The meter found normal voltage at the far end of the cord reel and low voltage on the strip, so the reel was fine. Two tools on the strip were switched off. The fan cord read the same low voltage as the strip, and the saw cord read nothing at all: the soaked saw cord was pulling the strip down. A tech unplugs one cord at a time and watches the lights.\n\n' +
      'A wet cord on a generator is a shock hazard. Use outdoor cords, keep plugs out of water, and use GFCI protection.'],
    'eg-float': ['Why new plugs keep fouling',
      'A float in the carburetor bowl rises as the bowl fills and pushes a small needle into its seat to shut off the fuel. If dirt holds the needle open, or its tip wears, fuel keeps flowing. The bowl overfills, the engine runs rich, and the extra fuel blackens the plug, smokes, and can wash down into the oil.\n\n' +
      'A new plug made the engine run for a while, but the rich mix fouled it again, so the plug was never the cause. The black smoke said too much fuel was arriving. The meter found the flow normal at the fuel inlet and too much past the float needle. A tech cleans or replaces the needle and seat, sets the float, then changes the oil, because fuel in the oil wears the engine.\n\n' +
      'Thin oil that smells of gas means fuel has reached the crankcase. Change it before running the engine again.'],
    'eg-surge': ['Why a generator hunts',
      'A governor holds an engine at a steady speed by opening the throttle when the speed falls and closing it when the speed rises. If the main jet in the carburetor is partly blocked, the engine runs lean. It slows, the governor opens the throttle, it catches up, the governor closes it, and the speed rises and falls over and over. This is called hunting or surging.\n\n' +
      'The lamp was steady because an inverter turns whatever the engine makes into clean power, so it said nothing about the engine. A quick meter reading looked normal everywhere, since the amount of fuel was right on average. Watching the fuel flow over time showed the ripple starting at the main jet, which old fuel had partly varnished. A tech cleans the jet and checks the governor linkage moves freely.\n\n' +
      'Run a generator dry or add stabilizer before storing it for the summer.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'car';
    var j = { id: id, skin: 'car', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'engines', shop: 'engines', area: 'Machines and tech', title: 'Small engines', blurb: 'Mowers, trimmers, saws, blowers and generators. Find out whether the fuel, the spark or the power stops before you buy the part the owner names.', jobs: [

    // 1. Grade 1. The voltage gauge sits before the breaker and clears everything up to it; both dark loads share what is after it.
    job('eg-outlets', [['Work light', 'dark'], ['Box fan', 'dark'], ['Volt gauge', 'steady']], { title: 'Generator runs, outlets off',
      story: 'The generator runs, but the work light and the box fan are both off. The volt gauge on the panel reads like always. I think the alternator in it is gone.',
      parts: [p('supply', 0, 1, 'Alternator'), p('regulator', 1, 1, 'Regulator', [0]), p('meter', 2, 0, 'Volt gauge', [1]), p('fuse', 2, 1, 'Main breaker', [1]),
        p('wire', 3, 1, 'Outlet wiring', [3]), p('load', 4, 0, 'Work light', [4]), p('load', 4, 2, 'Box fan', [4])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'The engine turns the alternator, and the voltage regulator holds its output at a normal voltage. The voltage gauge on the panel reads the voltage regulator output. From there the power passes the breaker on the panel to the outlet wiring, which feeds every outlet. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Alternator: turned by the engine, makes the power.', 1: 'Regulator: holds the output at a normal voltage.',
          2: 'Volt gauge: the voltage gauge on the panel, wired before the breaker.', 3: 'Main breaker: protects the generator from drawing too much current.',
          4: 'Outlet wiring: the wires behind the panel to every outlet.', 5: 'Work light: plugged into the panel.', 6: 'Box fan: plugged into the panel.' },
        notes: [GEN_NOTE, 'Tip: look at the free readings first. A gauge that reads normal rules out everything before it.',
          'Symptom: every load out, the gauge normal. Causes: anything from the alternator to the loads.'] } },
      { herring: 'Alternator', voices: { 'Box fan': 'fan' } }),

    // 2. Grade 2. Turn the lights on: if they light, the battery, the fuse and the key are fine.
    job('eg-rider', [['Starter', 'dark']], { title: 'Rider will not crank',
      story: 'The starter does nothing at all with the brake held and the key turned. It sat in the shed all winter. I bet the battery is flat, and I have a new one ready.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Main fuse', [0]), p('switch', 2, 1, 'Key switch', [1], { on: 1, b: 1 }), p('switch', 3, 0, 'Light switch', [2], { on: 0 }),
        p('load', 4, 0, 'Headlights', [3]), p('switch', 3, 2, 'Brake switch', [2], { on: 1 }), p('buffer', 4, 2, 'Solenoid', [5]), p('load', 5, 2, 'Starter', [6])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The battery feeds the main fuse and the key switch under the dash. With the key on, power goes to the light switch and to the safety switch on the brake pedal. The pedal switch passes the start signal to the solenoid only while the pedal is held down. The solenoid switches full battery power to the starter. The headlights and the starter show what reaches them.',
        modules: {},
        parts: { 0: 'Battery: the 12 volt mower battery.', 1: 'Main fuse: protects the key circuit.', 2: 'Key switch: in the dash, held at start. Buried in the harness: testing it costs one extra test.',
          3: 'Light switch: the headlight switch, off.', 4: 'Headlights: the lamps on the front of the hood, fed from the battery through the key.', 5: 'Brake switch: the safety switch under the brake pedal, pedal held down.',
          6: 'Solenoid: a relay that switches full power to the starter.', 7: 'Starter: cranks the engine.' },
        notes: [START_NOTE, 'Tip: when two things share a feed, switch the other one on. If it works, everything they share is fine.',
          'Symptom: no crank with the pedal held. Causes: anything from the battery to the starter.'] } },
      { herring: 'Battery', voices: { Starter: 'crank' } }),

    // 3. Grade 2. The engine needs fuel and spark: the primer bulb shows fuel at the carburetor, so check the spark side.
    job('eg-trimmer', [['Engine', 'dark'], ['Primer bulb', 'steady']], { title: 'Trimmer will not start',
      story: 'The trimmer engine will not even pop. The primer bulb fills with fuel every time. The shop says it needs a new carburetor.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Fuel filter', [0]), p('wire', 2, 1, 'Fuel line', [1]), p('meter', 3, 0, 'Primer bulb', [2]),
        p('wire', 3, 1, 'Carburetor', [2]), p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [5]), p('switch', 2, 3, 'Stop switch', [6], { on: 1 }),
        p('wire', 3, 3, 'Plug boot', [7]), p('and', 4, 2, 'Cylinder', [4, 8]), p('load', 5, 2, 'Engine', [9])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'Fuel flows from the tank through the filter and the fuel line to the carburetor, and the primer bulb shows the fuel in the line. The flywheel magnet sweeps past the coil to make the spark. The switch on the handle, set to run, lets the spark through, and the plug boot carries it to the plug. The cylinder fires only when fuel and spark both arrive. The engine shows whether it runs.',
        modules: {},
        parts: { 0: 'Fuel tank: fresh mixed fuel.', 1: 'Fuel filter: the small filter on the line inside the tank.', 2: 'Fuel line: from the tank to the carburetor.',
          3: 'Primer bulb: the clear bulb that shows fuel in the line.', 4: 'Carburetor: mixes the fuel into the air.', 5: 'Flywheel: its magnet makes the spark as it turns.',
          6: 'Coil: the ignition coil beside the flywheel.', 7: 'Stop switch: on the handle, set to run.', 8: 'Plug boot: the boot and wire on the spark plug.',
          9: 'Cylinder: fires only with fuel and spark together.', 10: 'Engine: runs on what the cylinder gives it.' },
        notes: [FUEL_NOTE, 'Tip: a part that needs two things stays still when either one is missing. Read both before you blame either side.',
          'Symptom: no start, fuel in the primer bulb. Causes: the carburetor, or anything on the spark side.'] } },
      { herring: 'Carburetor', voices: { Engine: 'idle' } }),

    // 4. Grade 2. The working cylinder clears everything the two share; only the cold side's own parts are left.
    job('eg-twin', [['Left exhaust', 'steady'], ['Right exhaust', 'dark']], { title: 'Twin runs on one side',
      story: 'The mower shakes and has no power. The left exhaust gets hot and the right exhaust stays cold. I think the carburetor feeds one side more than the other.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Fuel pump', [0]), p('wire', 2, 1, 'Carburetor', [1]), p('wire', 3, 0, 'Left intake', [2]), p('wire', 3, 2, 'Right intake', [2]),
        p('supply', 0, 4, 'Flywheel'), p('wire', 1, 3, 'Left coil', [5]), p('wire', 1, 5, 'Right coil', [5]), p('wire', 2, 3, 'Left plug', [6]), p('wire', 2, 5, 'Right plug', [7]),
        p('and', 4, 0, 'Left cylinder', [3, 8]), p('and', 4, 2, 'Right cylinder', [4, 9]), p('load', 5, 0, 'Left exhaust', [10]), p('load', 5, 2, 'Right exhaust', [11])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'The fuel pump draws fuel from the tank to the one carburetor, which feeds both cylinders through the left and right halves of the intake. The flywheel magnet passes a coil for each cylinder, and each coil fires its own plug. A cylinder fires only when fuel and spark both reach it. Each exhaust pipe shows whether its cylinder fires.',
        modules: {},
        parts: { 0: 'Fuel tank: fresh fuel.', 1: 'Fuel pump: a small pump worked by engine pulses.', 2: 'Carburetor: one carburetor for both cylinders.',
          3: 'Left intake: the left half of the intake manifold.', 4: 'Right intake: the right half of the intake manifold.', 5: 'Flywheel: its magnet passes both coils.',
          6: 'Left coil: the ignition coil for the left cylinder.', 7: 'Right coil: the ignition coil for the right cylinder.', 8: 'Left plug: the left plug wire and plug.',
          9: 'Right plug: the right plug wire and plug.', 10: 'Left cylinder: fires with fuel and spark together.', 11: 'Right cylinder: fires with fuel and spark together.',
          12: 'Left exhaust: hot when the left cylinder fires.', 13: 'Right exhaust: hot when the right cylinder fires.' },
        notes: [FUEL_NOTE, 'Tip: when one of two matching sides works, everything they share is fine. Look only at what the other side has to itself.',
          'Symptom: one exhaust hot, one cool. Causes: anything from the tank and the flywheel to the cool side.'] } },
      { herring: 'Carburetor', voices: { 'Left exhaust': 'idle', 'Right exhaust': 'idle' } }),

    // 5. Grade 2. The voltage regulator holds the 120 volt side up, so the bright work light clears nothing the two sides share.
    job('eg-dc', [['Charger', 'dim'], ['Work light', 'steady']], { title: 'Slow battery charging',
      story: 'The charger lamp on the 12 volt outlet glows faint and the camper battery stays low. The work light is bright. So the DC outlet must be going.',
      parts: [p('supply', 0, 1, 'Engine'), p('wire', 1, 1, 'Governor', [0]), p('wire', 2, 1, 'Rotor', [1]), p('wire', 3, 1, 'Stator', [2]),
        p('regulator', 4, 0, 'Regulator', [3]), p('wire', 5, 0, 'AC outlet', [4]), p('load', 6, 0, 'Work light', [5]), p('wire', 4, 2, 'DC winding', [3]), p('wire', 5, 2, 'DC outlet', [7]),
        p('load', 6, 2, 'Charger', [8])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'The engine drives the rotor at its working speed. The spinning rotor makes power in the stator windings. The voltage regulator takes the main winding and holds the 120 volt outlet at a normal voltage, even on low power. A separate DC winding feeds the 12 volt outlet with no regulator, so its voltage follows the engine. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Engine: the gas engine that turns the generator.', 1: 'Governor: the spring and linkage that hold the engine speed.',
          2: 'Rotor: the spinning part of the generator, turned by the engine.', 3: 'Stator: the windings that pick up the power.',
          4: 'Regulator: holds the 120 volt output at a normal voltage, even on low power.', 5: 'AC outlet: the 120 volt outlet.', 6: 'Work light: plugged into the 120 volt outlet.',
          7: 'DC winding: the separate winding for 12 volt charging.', 8: 'DC outlet: the 12 volt charging outlet.', 9: 'Charger: the charging wire and its lamp.' },
        notes: [GEN_NOTE + ' Before the stator, the level stands for how fast the engine turns.', 'Tip: a regulator makes everything after it look normal. A good reading there says nothing about its feed.',
          'Symptom: the 12 volt side low, the 120 volt side fine. Causes: anything from the engine to the 12 volt outlet.'] } },
      { herring: 'DC outlet' }),

    // 6. Grade 3. One path, the flow already thin at the start: walk the meter along it from the tank.
    job('eg-snow', [['Engine', 'dim']], { title: 'Snow blower bogs down',
      story: 'The snow blower engine runs ragged and bogs as soon as it hits snow. It has fresh gas and a new plug. Maybe the carburetor is gummed up.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Cap vent', [0]), p('switch', 2, 1, 'Fuel valve', [1], { on: 1 }), p('wire', 3, 1, 'Fuel line', [2]), p('wire', 4, 1, 'Carburetor', [3]),
        p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [5]), p('wire', 2, 3, 'Spark plug', [6]), p('and', 5, 2, 'Cylinder', [4, 7]), p('load', 6, 2, 'Engine', [8])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'Fuel flows out of the tank as air comes in through the vent in the gas cap. It passes the fuel valve, open, and the fuel line to the carburetor. The flywheel magnet passes the coil, which fires the spark plug. The cylinder fires only with fuel and spark together, and the engine shows how well it runs.',
        modules: {},
        parts: { 0: 'Fuel tank: fresh gas, filled yesterday.', 1: 'Cap vent: the small vent in the gas cap that lets air in as fuel flows out.',
          2: 'Fuel valve: the shutoff under the tank, open.', 3: 'Fuel line: from the valve to the carburetor.', 4: 'Carburetor: mixes the fuel into the air.',
          5: 'Flywheel: its magnet makes the spark as it turns.', 6: 'Coil: the ignition coil.', 7: 'Spark plug: new this winter.',
          8: 'Cylinder: fires with fuel and spark together.', 9: 'Engine: runs on what the cylinder gives it.' },
        notes: [FUEL_NOTE, 'Tip: walk the path in the order the fuel flows. The trouble sits between the last good reading and the first low one.',
          'Symptom: the engine runs but bogs. Causes: anything that cuts down the fuel or the spark.'] } },
      { herring: 'Carburetor', voices: { Engine: 'idle' } }),

    // 7. Grade 3. The bulb on the carburetor clears the fuel side; the owner is sure it is the coil: test the guess, then follow the spark.
    job('eg-saw', [['Engine', 'dark'], ['Primer bulb', 'steady']], { title: 'Chainsaw will not start',
      story: 'The chainsaw engine will not start after twenty minutes of pulling. The primer bulb fills with fuel. My neighbor had the same saw and the coil went, so it must be the coil.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Fuel filter', [0]), p('wire', 2, 1, 'Fuel line', [1]), p('wire', 3, 1, 'Carburetor', [2]),
        p('meter', 4, 0, 'Primer bulb', [3]), p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [5], { b: 1 }), p('switch', 2, 3, 'Stop switch', [6], { on: 1 }),
        p('wire', 3, 3, 'Plug wire', [7]), p('wire', 4, 3, 'Spark plug', [8]), p('and', 5, 2, 'Cylinder', [3, 9]), p('load', 6, 2, 'Engine', [10])],
      modules: [], fault: [9, 'dead'],
      manual: {
        system: 'Fuel flows from the tank through the filter and the fuel line to the carburetor, and the primer bulb draws its fuel through the carburetor. The flywheel magnet sweeps past the coil to make the spark. The stop switch, set to run, lets the spark through, and the plug wire carries it to the plug. The cylinder fires only with fuel and spark together. The engine shows whether it runs.',
        modules: {},
        parts: { 0: 'Fuel tank: fresh mixed fuel.', 1: 'Fuel filter: the pickup filter inside the tank.', 2: 'Fuel line: from the tank to the carburetor.',
          3: 'Carburetor: mixes the fuel into the air.', 4: 'Primer bulb: the clear bulb on the carburetor. It shows the fuel that has come through the carburetor.',
          5: 'Flywheel: its magnet makes the spark as it turns.', 6: 'Coil: the ignition coil beside the flywheel. Under the starter housing: testing it costs one extra test.', 7: 'Stop switch: the rocker by the rear handle, set to run.',
          8: 'Plug wire: the wire and boot from the coil to the plug.', 9: 'Spark plug: fires the spark across its gap inside the cylinder.',
          10: 'Cylinder: fires with fuel and spark together.', 11: 'Engine: runs on what the cylinder gives it.' },
        notes: [FUEL_NOTE, 'Tip: the owner\'s guess is a lead, not a fact. Check what it would show before you buy the part.',
          'Symptom: no start at all, fuel in the primer bulb. Causes: anything the bulb does not show.'] } },
      { herring: 'Coil', voices: { Engine: 'idle' } }),

    // 8. Grade 3. A long fuel path with a buried middle and a new plug: split it.
    job('eg-mower', [['Engine', 'dark']], { title: 'Mower will not start',
      story: 'The mower engine will not start after the winter. I put in a new spark plug and cleaned the air filter. It still does nothing, so maybe the new plug is a dud.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Fuel line', [0]), p('wire', 2, 1, 'Inlet needle', [1]), p('wire', 3, 1, 'Float bowl', [2]),
        p('wire', 4, 1, 'Main jet', [3], { b: 1 }), p('wire', 5, 1, 'Intake', [4]), p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [6]), p('wire', 2, 3, 'Plug wire', [7]),
        p('wire', 3, 3, 'Spark plug', [8]), p('and', 6, 2, 'Cylinder', [5, 9]), p('load', 7, 2, 'Engine', [10])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'Fuel runs from the tank down the fuel line and past the inlet needle into the float bowl of the carburetor. From the bowl it is drawn through a tiny jet into the air and on through the intake. The flywheel magnet passes the coil, which fires the plug through the plug wire. The cylinder fires only with fuel and spark together.',
        modules: {},
        parts: { 0: 'Fuel tank: half full of last year\'s gas.', 1: 'Fuel line: from the tank to the carburetor.', 2: 'Inlet needle: lets fuel into the bowl until the float rises.',
          3: 'Float bowl: the cup under the carburetor that holds fuel.', 4: 'Main jet: the small brass jet inside the carburetor. Buried: testing it costs one extra test.',
          5: 'Intake: carries the fuel and air to the cylinder.', 6: 'Flywheel: its magnet makes the spark as it turns.', 7: 'Coil: the ignition coil.',
          8: 'Plug wire: the wire from the coil to the plug.', 9: 'Spark plug: new this spring.', 10: 'Cylinder: fires with fuel and spark together.',
          11: 'Engine: runs on what the cylinder gives it.' },
        notes: [FUEL_NOTE, 'Tip: on a long path with nothing to see along it, test near the middle. Each test rules out half of what is left.',
          'Symptom: no start at all. Causes: anything on the fuel side or the spark side.'] } },
      { herring: 'Spark plug', voices: { Engine: 'idle' } }),

    // 9. Grade 3. A carburetor is quoted: read what reaches it before opening or replacing it, then walk back to where the flow thins.
    job('eg-blower', [['Engine', 'dim']], { title: 'Blower bogs at full throttle',
      story: 'The blower idles fine but the engine bogs and will not reach full power. The fuel is fresh. The other shop quoted a new carburetor.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Pickup filter', [0]), p('wire', 2, 1, 'Fuel line', [1]), p('wire', 3, 1, 'Carb pump', [2]),
        p('wire', 4, 1, 'Metering needle', [3]), p('wire', 5, 1, 'Main jet', [4]), p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [6]), p('wire', 2, 3, 'Spark plug', [7]),
        p('and', 6, 2, 'Cylinder', [5, 8]), p('load', 7, 2, 'Engine', [9])],
      modules: [{ id: 'carb', name: 'Carburetor', line: 'The carburetor, with its pump, its metering parts and its jet. Its jet can be read without taking it apart. Swapping it costs four.', parts: [3, 4, 5] }],
      fault: [2, 'weak'],
      manual: {
        system: 'Fuel is drawn from the tank through a weighted filter and up a soft rubber hose to the carburetor. Inside the carburetor a small pump moves the fuel to the metering parts, which feed the jet. The flywheel magnet passes the coil, which fires the plug. The cylinder fires only with fuel and spark together, and the engine shows how well it runs.',
        modules: { carb: 'Carburetor: the carb pump, the metering needle and the main jet. Test from outside: the main jet. Swap cost: four.' },
        parts: { 0: 'Fuel tank: fresh mixed fuel.', 1: 'Pickup filter: the weighted filter on the end of the line in the tank.', 2: 'Fuel line: from the tank to the carburetor.',
          3: 'Carb pump: the fuel pump inside the carburetor, worked by engine pulses.', 4: 'Metering needle: the needle and lever that meter the fuel.', 5: 'Main jet: where the fuel enters the air.',
          6: 'Flywheel: its magnet makes the spark as it turns.', 7: 'Coil: the ignition coil.', 8: 'Spark plug: fires the spark inside the cylinder.',
          9: 'Cylinder: fires with fuel and spark together.', 10: 'Engine: runs on what the cylinder gives it.' },
        notes: [FUEL_NOTE, 'Tip: a carburetor is the costly swap. Read what goes into it and what comes out of it before you pay for one.',
          'Symptom: idles, bogs at full power. Causes: anything that cuts down the fuel or the spark.'] } },
      { herring: 'Carburetor', decoy: 'carb', voices: { Engine: 'idle' } }),

    // 10. Grade 4. Something on the strip drags it down; the dim lights are the victims, and the strip reads low either way.
    job('eg-cords', [['Work lights', 'dim'], ['Radio', 'dim']], { title: 'Dim lights on the site',
      story: 'On the generator the work lights are dim and the radio sounds weak. The saw and the fan are off. I bet the cord reel is too long and thin for the job.',
      parts: [p('supply', 0, 1, 'Alternator'), p('regulator', 1, 1, 'Regulator', [0]), p('fuse', 2, 1, 'Breaker', [1]), p('wire', 3, 1, 'Cord reel', [2], { b: 1 }), p('wire', 4, 1, 'Power strip', [3]),
        p('wire', 5, 0, 'Light cord', [4]), p('load', 6, 0, 'Work lights', [5]), p('wire', 5, 2, 'Saw cord', [4]), p('switch', 6, 2, 'Saw switch', [7], { on: 0 }), p('load', 7, 2, 'Table saw', [8]),
        p('wire', 5, 3, 'Radio cord', [4]), p('load', 6, 3, 'Radio', [10]),
        p('wire', 5, 4, 'Fan cord', [4]), p('switch', 6, 4, 'Fan switch', [12], { on: 0 }), p('load', 7, 4, 'Floor fan', [13])],
      modules: [], fault: [7, 'short'],
      manual: {
        system: 'The alternator feeds the voltage regulator, which holds the output at a normal voltage, and the breaker on the panel. A long cord reel runs across the site to a power strip. The work lights, the table saw, the radio and a floor fan each plug into the strip through their own cords. Everything on the strip shares the one feed from the reel.',
        modules: {},
        parts: { 0: 'Alternator: turned by the engine, makes the power.', 1: 'Regulator: holds the output at a normal voltage, even on low power.', 2: 'Breaker: protects the generator.',
          3: 'Cord reel: a 100 foot cord across the site, under the lumber stacks. Buried: testing it costs one extra test.', 4: 'Power strip: the strip at the end of the reel.',
          5: 'Light cord: the cord to the work lights.', 6: 'Work lights: the stand lights.', 7: 'Saw cord: the cord to the table saw.', 8: 'Saw switch: the saw paddle switch, off.',
          9: 'Table saw: the job site saw.', 10: 'Radio cord: the cord to the radio.', 11: 'Radio: the job site radio.',
          12: 'Fan cord: the cord to the floor fan.', 13: 'Fan switch: the fan rocker switch, off.', 14: 'Floor fan: the fan for drying out the slab.' },
        notes: [GEN_NOTE, 'Tip: when a whole strip reads low, the one that looks bad may not be the cause. Check what else is on the same strip.',
          'Symptom: every running load low. Causes: anything that lowers the strip, or anything on it pulling it down.'] } },
      { herring: 'Cord reel', voices: { Radio: 'radio' } }),

    // 11. Grade 4. The plug is a victim: a new one fouls again. Find what floods it with fuel.
    job('eg-float', [['Exhaust smoke', 'steady'], ['Engine', 'steady']], { title: 'Third plug this month',
      story: 'This is the third spark plug this month. Each new one runs a few hours, then comes out black. The engine runs and the exhaust smoke is black. Just put in another plug.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Fuel tank'), p('switch', 1, 1, 'Fuel valve', [0], { on: 1 }), p('wire', 2, 1, 'Fuel line', [1]), p('wire', 3, 1, 'Fuel inlet', [2], { b: 1 }),
        p('wire', 4, 1, 'Float needle', [3], { b: 1 }), p('wire', 5, 1, 'Main jet', [4]), p('load', 6, 0, 'Exhaust smoke', [5]), p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [7]),
        p('wire', 2, 3, 'Plug wire', [8]), p('and', 6, 2, 'Spark plug', [5, 9]), p('load', 7, 2, 'Engine', [10])],
      modules: [], fault: [4, 'high'], kills: [{ p: 10 }],
      manual: {
        system: 'Fuel flows from the tank past the open fuel valve and down the line to the carburetor. It enters the float bowl through a seat, and the float pushes a needle into that seat to close it as the bowl fills. From the bowl the fuel is drawn through the jet into the air. The spark plug fires the mix when fuel and spark both reach it. The exhaust smoke shows how much fuel the engine burns, and too much fuel ruins a plug.',
        modules: {},
        parts: { 0: 'Fuel tank: fresh gas.', 1: 'Fuel valve: the shutoff under the tank, open.', 2: 'Fuel line: from the valve to the carburetor.',
          3: 'Fuel inlet: the fitting where fuel enters the carburetor. Buried: testing it costs one extra test.', 4: 'Float needle: closes the seat as the float rises. Buried: testing it costs one extra test.',
          5: 'Main jet: draws the fuel into the air.', 6: 'Exhaust smoke: black smoke shows too much fuel.', 7: 'Flywheel: its magnet makes the spark as it turns.', 8: 'Coil: the ignition coil.',
          9: 'Plug wire: the wire from the coil to the plug.', 10: 'Spark plug: fires the mix with fuel and spark together.', 11: 'Engine: runs on what the plug fires.' },
        notes: [FUEL_NOTE + ' Above normal on the fuel side means too much fuel: a rich mix.', 'Tip: when a new part dies the same way as the old one, it is not the cause. Find what feeds it too much before you replace it again.',
          'Symptom: black smoke and fouled plugs. Causes: anything on the fuel side that passes too much.'] } },
      { herring: 'Spark plug', voices: { Engine: 'idle' } }),

    // 12. Grade 4. The amount of fuel is right on average and the inverter hides the rest: only watching the flow shows where the ripple starts.
    job('eg-surge', [['Engine', 'flickering'], ['Lamp', 'steady']], { title: 'Generator keeps surging',
      story: 'The generator engine speeds up and slows down every few seconds. The lamp on it stays steady. It sat in the truck all summer with gas in it, so drain the fuel tank and it will be fine.',
      parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Fuel line', [0]), p('wire', 2, 1, 'Float bowl', [1]), p('wire', 3, 1, 'Main jet', [2]),
        p('supply', 0, 3, 'Flywheel'), p('wire', 1, 3, 'Coil', [4]), p('wire', 2, 3, 'Spark plug', [5]), p('and', 4, 2, 'Cylinder', [3, 6]), p('load', 5, 1, 'Engine', [7]),
        p('wire', 5, 2, 'Stator', [7]), p('regulator', 6, 2, 'Inverter', [9]), p('load', 7, 2, 'Lamp', [10])],
      modules: [], fault: [3, 'noisy'],
      manual: {
        system: 'Fuel flows from the tank down the line to the float bowl, and from the bowl through the jet into the air. The flywheel magnet passes the coil, which fires the plug, and the cylinder fires only with fuel and spark together. The engine turns the stator, and the inverter turns whatever the stator makes into clean, steady power for the outlet. So a lamp on the outlet stays steady even when the engine does not.',
        modules: {},
        parts: { 0: 'Fuel tank: gas from the start of the summer.', 1: 'Fuel line: from the tank to the carburetor.', 2: 'Float bowl: holds fuel under the carburetor.',
          3: 'Main jet: draws the fuel from the bowl into the air.', 4: 'Flywheel: its magnet makes the spark as it turns.', 5: 'Coil: the ignition coil.',
          6: 'Spark plug: fires the spark inside the cylinder.', 7: 'Cylinder: fires with fuel and spark together.', 8: 'Engine: the speed you hear.',
          9: 'Stator: the windings turned by the engine.', 10: 'Inverter: turns even low power into clean, steady power at a normal voltage.', 11: 'Lamp: plugged into the outlet.' },
        notes: [FUEL_NOTE, 'Tip: when the amount is right and the engine still rises and falls, a quick reading says nothing. Watch the flow over time, point by point.',
          'Symptom: the engine rises and falls, the lamp steady. Causes: anything on the fuel side or the spark side.'] } },
      { herring: 'Fuel tank', voices: { Engine: 'idle' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
