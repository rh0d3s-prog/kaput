/* Signal set: The back bench, the Small engines shop's hard set (docs/shops/small-engines.md for the trade). Six machines
   with a history: a garden tractor, an outboard, a wood chipper, a generator, a rental zero-turn and a van-mounted
   pressure washer. Grades 3 and 4, on the car skin. Each job is { id, skin, says, rig, herring?, decoy?, voices?, scene,
   move, grade, questions?, how }, as in src/sigpacks/a-engines.js. test/test-hard-sets.js checks the set; its pars are
   pinned in test/fixtures/hard/engines.json. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, scene, questions, how, rig, more) {
    rig.skin = 'car'; rig.questions = questions.length;
    var j = { id: id, skin: 'car', grade: grade, move: move, says: says, scene: scene, rig: rig,
      questions: questions.map(function (x) { return { q: x[0], a: x[1] }; }), how: { h: how[0], b: how.slice(1).join('\n\n') } };
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-engines', area: 'Machines and tech', shop: 'engines', title: 'The back bench', blurb: 'Engines other shops gave up on, left with a tag and half a story.', jobs: [

    // The current has to get back. Everybody changed the half of the circuit that is painted red.
    job('hen-crank', 3, 'twoneeds', [['Headlights', 'steady'], ['Cranking', 'dim']],
      'A garden tractor on the back bench, with a yellow tag wired to the hood. The tag lists a new battery and a new solenoid, both from this spring, and says the starter is next. The owner restored the tractor himself over the winter. He took it down to the bare frame and had every piece powder coated a deep green. It is the best looking tractor in the county.',
      [['How did it crank before you painted it?', 'Like a top. It had never been slow a day in its life.'], ['Do the lights dim while it cranks?', 'Not that I can see. They stay bright.']],
      ['The other half of the circuit',
        'A starter pulls a great deal of current, and all of it has to get back to the battery. On most tractors it goes back through the engine block, a strap to the frame, and a cable from the frame to the battery post. A poor joint on the way back slows the starter just as much as a poor joint on the way in.',
        'Everything on the feed side was good right up to the starter. The low reading was between the frame and the engine, where the strap was bolted down on fresh powder coat. Paint does not carry current. The headlights have a small ground of their own and draw little, so they looked fine.',
        'Scrape the paint to bright metal under the strap, bolt it tight, and coat it with grease. A jumper cable from the block to the battery post is the quick test.'],
      { title: 'Slow crank after the new battery',
        story: 'Cranking is slow and tired, like the battery is low, but the battery is new and so is the solenoid. The headlights are bright. The last shop says the starter is worn out.',
        parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Battery cable', [0]), p('fuse', 2, 0, 'Main fuse', [1]), p('switch', 3, 0, 'Light switch', [2], { on: 1 }), p('load', 4, 0, 'Headlights', [3]),
          p('wire', 3, 2, 'Solenoid', [1]), p('wire', 4, 2, 'Starter cable', [5]), p('supply', 0, 4, 'Ground post'), p('wire', 1, 4, 'Ground cable', [7]), p('wire', 2, 4, 'Tractor frame', [8]),
          p('wire', 3, 4, 'Ground strap', [9], { b: 1 }), p('and', 5, 3, 'Starter motor', [6, 10]), p('load', 6, 3, 'Cranking', [11])],
        modules: [], fault: [10, 'weak'],
        manual: {
          system: 'The battery feeds the starter through a heavy cable, the solenoid and a second cable. The current comes back to the battery through the engine, a strap to the frame, and a cable from the frame to the battery. This board draws the way back as a feed of its own, starting at the ground post. The starter motor needs both sides and turns only as well as the poorer one lets it.',
          modules: {},
          parts: { 0: 'Battery: the 12 volt battery. New this spring.', 1: 'Battery cable: from the battery to the solenoid and the fuse.', 2: 'Main fuse: protects the lights and the dash.', 3: 'Light switch: the headlight switch, on.', 4: 'Headlights: the two lamps in the grille.',
            5: 'Solenoid: the heavy relay for the starter, held on for this test. New this spring.', 6: 'Starter cable: from the solenoid to the starter.', 7: 'Ground post: the other post of the battery, where the current comes home.',
            8: 'Ground cable: from the battery post to the frame.', 9: 'Tractor frame: the steel frame, which carries current too.', 10: 'Ground strap: from the frame to the engine. Behind the steering post: testing it costs one extra test.',
            11: 'Starter motor: turns the engine with power coming in and a way back.', 12: 'Cranking: how fast the engine turns over.' },
          notes: ['Readings: on the feed side the multimeter reads the voltage at that point. On the ground side the level stands for how good the way back is.',
            'Tip: half of every circuit is the way home. Read that half too before you buy a starter.', 'Symptom: slow crank, bright lights. Causes: the starter feed, or its way back.'] } },
      { herring: 'Starter motor', voices: { Cranking: 'crank' } }),

    // Change the source, not the parts: one turn of a valve clears the whole back half of the fuel system.
    job('hen-boat', 3, 'flip', [['Engine', 'dim']],
      'A fishing boat on a trailer in the side yard, the outboard running in a big barrel of water. The tag says new primer bulb, new fuel pump, carburetors cleaned. Out on the lake it pulls hard for a while, then sags and crawls home. The owner has a six gallon portable tank for the little motor, and a fitting on the main hose that lets either tank feed this one.',
      [['Have you run it on the small tank?', 'On this motor? No, never thought to try.'], ['Where did you buy the boat?', 'From a fellow on the coast. The main tank is built in under the floor.']],
      ['Bring your own tank',
        'An outboard draws its gas a long way: tank, vent, valve, hose, bulb, pump. A weak spot anywhere starves the engine, and every part looks fine sitting on a bench. Many boats with a built-in tank also have a small spring valve where the hose leaves it. It keeps the tank from draining into the boat if a hose breaks.',
        'On the portable tank the engine ran hard, so the bulb, the pump, the spark and the engine were ruled out by one turn of a valve. All that was left was the built-in tank, its vent and the spring valve. The valve had corroded and opened only part way.',
        'Replace that valve with the same kind. It is there to keep gas out of the bilge, so never leave it out.'],
      { title: 'Outboard sags on the lake',
        story: 'The engine runs rough and slow when I ask it for speed. It has a new primer bulb, a new fuel pump and clean carburetors. The last mechanic said the only thing left is a rebuild.',
        parts: [p('supply', 0, 1, 'Main tank'), p('wire', 1, 1, 'Tank vent', [0]), p('wire', 2, 1, 'Siphon valve', [1], { b: 1 }), p('supply', 1, 3, 'Portable tank'), p('switch', 2, 3, 'Portable valve', [3], { on: 0 }),
          p('or', 3, 2, 'Hose tee', [2, 4]), p('wire', 4, 2, 'Primer bulb', [5]), p('wire', 5, 2, 'Fuel pump', [6]), p('supply', 3, 5, 'Flywheel'), p('wire', 4, 4, 'Power pack', [8]), p('wire', 5, 4, 'Spark plugs', [9]),
          p('and', 6, 3, 'Cylinders', [7, 10]), p('load', 7, 3, 'Engine', [11])],
        modules: [], fault: [2, 'weak'],
        manual: {
          system: 'Gas comes from the built-in tank as air enters through its vent. It passes a small spring valve at the tank and reaches a tee in the hose. The portable tank joins at the same tee through a valve of its own, closed now. From the tee the gas goes through the primer bulb and the pump to the engine. The flywheel and the power pack make the spark.',
          modules: {},
          parts: { 0: 'Main tank: built in under the floor, half full of fresh gas.', 1: 'Tank vent: lets air in as gas leaves.', 2: 'Siphon valve: a spring valve where the hose leaves the tank. Under the floor: testing it costs one extra test.',
            3: 'Portable tank: six gallons of fresh gas.', 4: 'Portable valve: lets the portable tank feed the tee. Closed now.', 5: 'Hose tee: joins the two tanks to one hose.', 6: 'Primer bulb: the rubber bulb in the hose. New.', 7: 'Fuel pump: on the side of the engine. New.',
            8: 'Flywheel: its magnets make the power for the spark.', 9: 'Power pack: times the spark.', 10: 'Spark plugs: one for each cylinder.', 11: 'Cylinders: fire with fuel and spark together.', 12: 'Engine: runs on what the cylinders give it.' },
          notes: ['Readings: on the fuel side the gauge shows how much fuel gets through each point. On the spark side the tester shows how strong the spark is.',
            'Tip: when you can feed a machine from somewhere else, do that first. What changes tells you which half to open.', 'Symptom: runs, but has no pull. Causes: anything that cuts down the fuel or the spark.'] } },
      { herring: 'Fuel pump', voices: { Engine: 'idle' } }),

    // A carburetor that has been rebuilt twice is waiting for 12 volts.
    job('hen-chip', 3, 'ports', [['Engine', 'dark'], ['Hour meter', 'steady']],
      'A wood chipper from a tree service, its hopper still full of twigs. The tag says carb rebuilt, then carb rebuilt again, and the second date is last week. Give it a shot of starting spray and it roars for two seconds, then quits. The gas is fresh and the float bowl has gas in it. Someone has tied the wiring up neatly with new zip ties where a branch tore it loose.',
      [['When did it quit?', 'The day a limb got in behind the engine and pulled some wires.'], ['Who fixed the wiring?', 'One of the crew. He got the hour meter working again, so we figured he got it all.']],
      ['A carburetor with a wire on it',
        'Many bigger engines have a small electric valve screwed into the bottom of the carburetor. With the key on, 12 volts pulls a pin back and lets gas into the jet. With the key off, the pin closes the jet, so the engine stops clean and does not bang in the muffler.',
        'The starting spray proved the spark and the engine. The bowl had gas, yet none left the carburetor. It looked like the carburetor, twice. Nobody had put a meter on the one wire going into it: the key side was good and the wire had no voltage at its end. The branch had pulled it apart inside its cover.',
        'Turn the key on and listen for a click at the bottom of the carburetor. No click means check the wire first, then the valve. Do not pull the pin out to get by. It is there for a reason.'],
      { title: 'Carb rebuilt twice, will not run',
        story: 'The engine will not run at all, except for two seconds on starting spray. The carb has been rebuilt twice. The hour meter is on, so the key has power. They want to sell me a whole new carburetor.',
        parts: [p('supply', 0, 0, 'Fuel tank'), p('wire', 1, 0, 'Fuel line', [0]), p('wire', 2, 0, 'Inlet needle', [1]), p('wire', 3, 0, 'Float bowl', [2]),
          p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Key switch', [4], { on: 1 }), p('wire', 2, 2, 'Harness plug', [5]), p('load', 3, 3, 'Hour meter', [6]), p('wire', 3, 2, 'Shutoff wire', [6], { b: 1 }),
          p('and', 4, 1, 'Fuel shutoff', [3, 8]), p('wire', 5, 1, 'Main jet', [9]), p('supply', 0, 5, 'Flywheel'), p('wire', 1, 5, 'Coil', [11]), p('wire', 2, 5, 'Spark plug', [12]), p('and', 6, 2, 'Cylinder', [10, 13]), p('load', 7, 2, 'Engine', [14])],
        modules: [{ id: 'carb', name: 'Carburetor', line: 'The carburetor, rebuilt twice. What leaves its jet can be read without taking it apart.', parts: [2, 3, 9, 10] }],
        fault: [8, 'dead'],
        manual: {
          system: 'Gas runs from the tank down the line, past the inlet needle and into the float bowl. From the bowl it passes an electric shutoff valve and the main jet. The shutoff lets gas by only while it has 12 volts from the key. The same key circuit runs the hour meter. The flywheel and the coil make the spark on their own, with no help from the battery.',
          modules: { carb: 'Carburetor: the inlet needle, the float bowl, the fuel shutoff and the main jet. Its jet can be read from outside; open it to reach the rest.' },
          parts: { 0: 'Fuel tank: fresh gas.', 1: 'Fuel line: from the tank to the carburetor.', 2: 'Inlet needle: lets gas into the bowl until the float rises. New last week.', 3: 'Float bowl: holds gas under the carburetor.', 4: 'Battery: the 12 volt battery.',
            5: 'Key switch: on for this test.', 6: 'Harness plug: joins the key wiring to the engine wiring.', 7: 'Hour meter: counts while the key is on.', 8: 'Shutoff wire: the wire down to the bottom of the carburetor. Inside the harness: testing it costs one extra test.',
            9: 'Fuel shutoff: an electric valve that lets gas to the jet while it has power.', 10: 'Main jet: where the gas enters the air. New last week.', 11: 'Flywheel: its magnet makes the spark as it turns.', 12: 'Coil: the ignition coil.', 13: 'Spark plug: fires the mix.',
            14: 'Cylinder: fires with fuel and spark together.', 15: 'Engine: runs on what the cylinder gives it.' },
          notes: ['Readings: on the fuel side the gauge shows how much fuel gets through. On the spark side the tester shows the spark. On the key side the multimeter reads voltage.',
            'Tip: before you rebuild a thing again, list everything that goes into it, and read each one.', 'Symptom: runs on spray, quits without it. Causes: anything between the tank and the cylinder.'] } },
      { herring: 'Main jet', decoy: 'carb', voices: { Engine: 'idle' } }),

    // The regulator is the one that burns, so it is the one that gets bought. What it feeds is doing the burning.
    job('hen-gen', 4, 'upstream', [['Work light', 'dark'], ['Battery charger', 'steady']],
      'A contractor\'s generator on the back bench, red paint worn down to steel at the handles. The engine purrs. The tag says no 120, new voltage regulator, and under it in another hand, no 120, new voltage regulator. The second one is still bolted in place, with a brown bubble in its plastic coating. A third one is on the counter in its box, paid for.',
      [['How long did the last one work?', 'A day. It was running one saw, nothing big.'], ['Did it ever get wet?', 'It rode in the back of the truck all winter. Rain, snow, all of it.']],
      ['Who is cooking the regulator?',
        'A generator makes 120 volts by spinning an electromagnet, the rotor, inside its windings. The automatic voltage regulator sends current to the rotor through two brushes. More current makes more voltage, and the voltage regulator adjusts it all day long.',
        'The charging outlet worked, so the engine was turning and that winding was good. The voltage regulator got its own feed, but its output was pulled low and nothing left the rotor winding. Damp had broken down the insulation in that winding. It took all the current the voltage regulator could give and cooked it, and the new one after it.',
        'Before a voltage regulator goes in, lift the brush wires and put an ohm meter across the two slip rings, then from each ring to the shaft. Compare with the maker\'s numbers. Two minutes there saves the third box.'],
      { title: 'Third voltage regulator',
        story: 'The work light stays off: no 120 volts at all. The battery charger on the 12 volt side is fine. It has burned up two voltage regulators so far. I bought one more, just bolt it in.',
        parts: [p('supply', 0, 2, 'Engine'), p('wire', 1, 0, 'Sense winding', [0]), p('regulator', 2, 0, 'Regulator', [1]), p('wire', 3, 1, 'Rotor winding', [2], { b: 1 }),
          p('wire', 1, 4, 'Charge winding', [0]), p('wire', 2, 4, 'DC outlet', [4]), p('load', 3, 4, 'Battery charger', [5]), p('and', 4, 2, 'Stator', [0, 3]), p('fuse', 5, 2, 'Main breaker', [7]), p('wire', 6, 2, 'AC outlet', [8]), p('load', 7, 2, 'Work light', [9])],
        modules: [], fault: [3, 'short'], kills: [{ p: 2 }],
        manual: {
          system: 'The engine turns the rotor inside the stator. A small sense winding feeds the voltage regulator, and the voltage regulator sends current through two brushes into the rotor to make it a magnet. The stator makes 120 volts only when the rotor is both turning and magnetized. A separate charge winding feeds the 12 volt outlet and does not need the voltage regulator.',
          modules: {},
          parts: { 0: 'Engine: the gas engine, running at its working speed.', 1: 'Sense winding: the small winding that feeds the voltage regulator.', 2: 'Regulator: holds its output at a normal voltage, even on low power. New, the second one.',
            3: 'Rotor winding: the coil on the spinning shaft, fed through two brushes. Behind the end cover: testing it costs one extra test.', 4: 'Charge winding: the separate winding for the 12 volt side.', 5: 'DC outlet: the 12 volt outlet.', 6: 'Battery charger: plugged into the 12 volt outlet.',
            7: 'Stator: the main winding. It makes power while the rotor turns and is a magnet.', 8: 'Main breaker: protects the 120 volt side.', 9: 'AC outlet: the 120 volt outlet.', 10: 'Work light: plugged into the 120 volt outlet.' },
          notes: ['Readings: the multimeter reads the real voltage at that point.', 'Tip: when a new part burns like the old one, look at what it has to feed. The part that smells is often not the cause.',
            'Symptom: 12 volts fine, no 120. Causes: the voltage regulator, what feeds it, what it feeds, or the 120 volt side.'] } },
      { herring: 'Regulator' }),

    // Three complaints, and the machine did its job each time. Prove it, then sign your name.
    job('hen-zero', 4, 'every', [['Hour meter', 'steady']],
      'A zero-turn mower in the yard of a rental place, freshly washed. Three renters in a row brought it back and wrote that it quits for no reason. The tag from another shop says could not find anything, replace all switches, with a price. The manager has kept all three slips in a drawer. There is a truck waiting to take it out again.',
      [['What were they doing when it quit?', 'One stood up to duck a branch. The other two were climbing off to move a hose.'], ['Has anything been replaced?', 'Not yet. That is what the quote is for.']],
      ['When quitting is the right answer',
        'A riding mower watches the person on it. Stand up with the blades turning and it stops, by design. The seat switch, the blade switch and the brake switch each have a say in what may run.',
        'Every circuit here worked when it was asked to and stopped when it was told to. The blades needed both the seat and the blade switch. All three renters had left the seat with the blades on, and the mower did what it was built to do.',
        'A clean check is a result, and it is worth a fee. Write down what you tested, show the renters the seat rule on the way out, and never tie a seat switch down to stop the complaints.'],
      { title: 'It quits for no reason', inspect: 1, limit: { min: 34 },
        story: 'Three renters say it quits on them. The hour meter is on and it starts every time I try. The other shop wants to put in every switch there is. Check it over and tell me what it needs.',
        parts: [p('supply', 0, 2, 'Battery'), p('fuse', 1, 2, 'Main fuse', [0]), p('switch', 2, 2, 'Key switch', [1], { on: 1 }), p('switch', 3, 0, 'Light switch', [2], { on: 0 }), p('load', 4, 0, 'Headlights', [3]),
          p('switch', 3, 1, 'Brake switch', [2], { on: 0 }), p('buffer', 4, 1, 'Start relay', [5]), p('load', 5, 1, 'Starter', [6]),
          p('switch', 3, 3, 'Seat switch', [2], { on: 1 }), p('switch', 3, 4, 'Blade switch', [2], { on: 0 }), p('and', 4, 3, 'Blade relay', [8, 9]), p('wire', 5, 3, 'Blade clutch', [10]), p('load', 6, 3, 'Blades', [11]), p('load', 3, 2, 'Hour meter', [2])],
        modules: [], fault: null,
        manual: {
          system: 'The key feeds four circuits. One is the hour meter and one is the lights. The start circuit runs through the switch on the brake lever, so the starter turns only with the brake set. The blade circuit needs two things at once: somebody in the seat and the blade switch pulled up. With both, the blade relay feeds an electric clutch that drives the blades.',
          modules: {},
          parts: { 0: 'Battery: the 12 volt battery.', 1: 'Main fuse: protects everything after it.', 2: 'Key switch: on now.', 3: 'Light switch: the headlight switch, off now.', 4: 'Headlights: the lamps at the front.', 5: 'Brake switch: on with the brake set. Off now.',
            6: 'Start relay: sends full battery power to the starter. The start button is held for this test.', 7: 'Starter: cranks the engine.', 8: 'Seat switch: on with weight in the seat. A sandbag is on it now.', 9: 'Blade switch: the yellow knob, off now.',
            10: 'Blade relay: feeds the clutch with the seat and the knob both on.', 11: 'Blade clutch: an electric clutch on the engine shaft.', 12: 'Blades: the cutting deck.', 13: 'Hour meter: counts while the key is on.' },
          notes: ['Readings: the multimeter reads the real voltage at that point.', 'Tip: a safety switch has two jobs, to let it run and to stop it. Try each one both ways.',
            'A full check runs the lights, the starter and the blades, and takes away each go-ahead in turn.'] } },
      { voices: { Starter: 'crank' } }),

    // On the suction side a leak does not drip. It drinks air, and the pump gets the blame.
    job('hen-wash', 4, 'shape', [['Spray', 'flickering'], ['Engine', 'steady']],
      'A detailer\'s van with a pressure washer bolted to the floor. It draws from a 100 gallon tank, because half his customers have no outside tap. The spray thumps and the hose jumps in his hand. The tag says new unloader, then new pump. He is wiping the floor of the van as he talks. It is dry as a bone under the tank, and he is proud of that.',
      [['Does it do it on a customer\'s tap?', 'I have never hooked it to one. The tank is always full.'], ['Is there water anywhere on the floor?', 'Not a drop. I look every morning.']],
      ['The leak that never drips',
        'A pump fed from a tank has to pull its water in. Between the tank and the pump the hose is under suction, so a crack or a loose clamp there does not let water out. It lets air in. Air squeezes and water does not, so the pressure jumps with every bubble.',
        'On average the flow was right at every point, and a quick reading said so. Watched over time, the water was smooth out of the tank valve and broken up after the suction hose. The unloader and the pump only passed the bubbles along. A dry floor told him nothing.',
        'Run it with the tank full and wet the hose and its clamps, or wrap them in plastic film. If the thump smooths out, you have found where the air gets in. Fix it soon, air is hard on a pump.'],
      { title: 'New pump, spray still thumps',
        story: 'The spray keeps pulsing and the gun kicks. The engine never changes its note. It has a new unloader and a new pump. The pump man thinks he sold me a bad one.',
        parts: [p('supply', 0, 1, 'Water tank'), p('switch', 1, 1, 'Tank valve', [0], { on: 1 }), p('wire', 2, 1, 'Suction hose', [1], { b: 1 }), p('wire', 3, 1, 'Inlet screen', [2]),
          p('supply', 0, 4, 'Fuel tank'), p('wire', 1, 4, 'Carburetor', [4]), p('wire', 2, 4, 'Engine shaft', [5]), p('load', 3, 5, 'Engine', [6]), p('and', 4, 2, 'Pressure pump', [3, 6]),
          p('wire', 5, 2, 'Unloader', [8]), p('wire', 6, 2, 'Spray gun', [9]), p('load', 7, 2, 'Spray', [10])],
        modules: [], fault: [2, 'gappy'],
        manual: {
          system: 'Water leaves the tank through a valve and a hose under the floor, passes a screen, and enters the pump. The engine turns the pump. The pump needs both water and a turning shaft, and sends what it gets to the unloader, which lets water go around while the trigger is closed. From there it goes to the gun and out as spray. The trigger is held for this test.',
          modules: {},
          parts: { 0: 'Water tank: 100 gallons, full.', 1: 'Tank valve: the shutoff at the tank, open.', 2: 'Suction hose: from the tank valve to the pump. Under the van floor: testing it costs one extra test.', 3: 'Inlet screen: the strainer at the pump.', 4: 'Fuel tank: gas for the engine.', 5: 'Carburetor: mixes the gas into the air.',
            6: 'Engine shaft: turns the pump.', 7: 'Engine: the sound of the engine.', 8: 'Pressure pump: pushes the water while the shaft turns. New.', 9: 'Unloader: lets the water go around with the trigger closed. New.', 10: 'Spray gun: the gun and its nozzle.', 11: 'Spray: what hits the car.' },
          notes: ['Readings: on the water side the gauge shows how much water gets through each point. The engine can be heard for free.', 'Tip: an average can be right while the flow is in pieces. Watch each point over time, and start from the tank.',
            'Symptom: the spray thumps, the engine steady. Causes: anything the water passes through.'] } },
      { herring: 'Pressure pump', voices: { Engine: 'idle' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
