/* Signal set: Hangar annual. The yearly inspection of a light aircraft's electrical systems in the hangar, the
   Aviation shop's second set beside Flight line (5-flight.js). Every job is an inspection (rig.inspect = 1) with a
   time limit, in the aircraft skin. Some aircraft are airworthy. The moves differ: test every circuit, compare the
   twin alternators, reach a wire under a panel, read what a sibling shows, and work a warning that needs two things.
   Each job is { id, skin, says, rig, scene, move, grade, how }, as in src/sigpacks/4-inspect.js. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'an-club': 'The club trainer is in the hangar for its annual inspection, cowls off and the logbooks on the bench. The owner wants it back on the line by the weekend. The master is on and the volt gauge reads normal. The flaps, the fuel pump and the landing light are all switched off.',
    'an-flaps': 'A four-seat aircraft in for its annual after a year of quick hops between grass strips. It has electric flaps, an electric fuel pump and a landing light in the cowl. The master is on and the volt gauge reads normal. Every circuit after the bus is switched off, as it was left after the last flight.',
    'an-twin': 'A light twin pulled out of the hangar for the engine runs of its annual, with an alternator on each engine. The two sides meet at a tie relay, so either one can run the aircraft alone. The owner says the battery has seemed tired after long flights. Both alternator switches are off and the aircraft is on the battery.',
    'an-pump': 'A low-wing aircraft with an electric fuel pump that backs up the engine pump on takeoff and landing. The pump and the last stretch of its wiring sit behind the wing root panel, which takes a dozen screws to remove. The master is on and the volt gauge reads normal. The pump switch is off.',
    'an-cabin': 'A touring aircraft with a cabin fan and a reading light added by a previous owner, each on its own switch off one breaker. The owner mentions a faint warm smell in the cabin once last summer, then nothing since. The master is on and the volt gauge reads normal. The fan, the reading light and the pitot heat are all switched off.',
    'an-gear': 'A retractable-gear aircraft on jacks for its annual. The gear warning horn tells the pilot the wheels are still up when the throttle comes back for landing. It is worked by two switches: one on the throttle and one on the gear. On the jacks both can be worked by hand, and both are off now.'
  };
  var MOVES = { 'an-club': 'every', 'an-flaps': 'every', 'an-twin': 'compare', 'an-pump': 'ports', 'an-cabin': 'neighbor', 'an-gear': 'inputs' };
  // Planned grade: hangar inspections against the clock, some airworthy.
  var GRADES = { 'an-club': 3, 'an-flaps': 3, 'an-twin': 3, 'an-pump': 3, 'an-cabin': 4, 'an-gear': 4 };
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'an-club': ['What an annual inspection proves',
      'Once a year a light aircraft gets a full inspection by a certified mechanic before it may keep flying. On the electrical side the battery feeds the main bus through the master, and each circuit runs from the bus through its own breaker or switch. Here those are the flaps, the fuel pump and the landing light.\n\n' +
      'This trainer was airworthy. A normal volt gauge proved the battery and the master relay, and nothing after them. Each circuit had to be switched on and seen working: the flaps running down and up, the pump humming, the landing light shining. Only then was nothing left that could still be wrong.\n\n' +
      'An annual ends with a signed entry in the aircraft logbook. Signing it says every item was inspected, not that nothing was found.'],
    'an-flaps': ['How electric flaps are checked',
      'Electric flaps are driven by a motor, usually in the wing root or under the cabin floor. The flap switch sends power from its breaker through the flap wire to the motor. The motor runs a screw jack or a cable drum until a limit switch stops it at each setting.\n\n' +
      'The flap wire was open, so the motor got nothing and the flaps never moved. With the switch off nothing showed it, and the volt gauge looked normal because it reads the supply, not the circuit. An inspector runs the flaps through every setting and watches both sides move together. With the switch on, a meter at each point along the circuit shows where the power stops.\n\n' +
      'A no-flap landing is possible but needs a faster approach and more runway. Find out on the ground, not just before landing on a grass strip.'],
    'an-twin': ['Why a twin can hide a lazy side',
      'Each engine of a light twin turns its own alternator, and each has a regulator that holds its output at the right voltage. A heavy wire carries each output to the bus tie, which passes the stronger feed. So the main bus and the volt gauge look normal as long as either side is working. Each side has its own ammeter.\n\n' +
      'The right output wire had a corroded terminal and was dropping voltage, so the right side delivered far less than the left. The bus looked healthy, because the left side carried everything, and the battery was never fully charged on a long flight. An inspector runs each alternator alone and compares the two ammeters. With the right side low, a meter on its regulator read normal, which left the wire after it.\n\n' +
      'With one side doing all the work, losing the other engine or alternator in flight leaves far less than the pilot expects.'],
    'an-pump': ['Why some parts mean taking a panel off',
      'An electric fuel pump backs up the engine-driven pump during takeoff and landing, and feeds fuel to the engine for priming. The pump switch sends power through the pump wire to the pump, which on a low-wing aircraft often sits in the wing root behind a screwed panel.\n\n' +
      'The pump wire was dropping voltage at a corroded joint, so the pump ran slowly and gave less pressure. The pump itself can be heard and its pressure seen while the panel is on, but the wire behind it can only be reached by taking the panel off. An inspector switches the pump on, listens, watches the fuel pressure, and opens the panel to measure and repair the wiring.\n\n' +
      'Fuel and wiring share that space. Any repair there is done with the battery disconnected and the area ventilated.'],
    'an-cabin': ['How a fault on one wire shows on its neighbor',
      'The cabin breaker feeds two wires, one to the fan switch and one to the reading light switch. Both wires are live whenever the master is on, switch or no switch, and whatever pulls the supply down at the breaker is felt by both.\n\n' +
      'The fan wire had chafed through its insulation and was touching the airframe. It pulled the shared supply down all the time: the reading light glowed dim when it was switched on, and the fan got nothing at all. There was nothing wrong with the dim light itself. An inspector who sees one light dim switches its neighbor on too, then reads the wires back to the point they share.\n\n' +
      'A chafed wire can get hot, and a faint warm smell in a cabin is worth taking seriously. Added equipment is often wired less carefully than the original.'],
    'an-gear': ['How a gear warning horn decides',
      'The gear warning horn sounds only when two things are true at once: the throttle is pulled back, as it is for landing, and the gear is still up. A switch on the throttle and a switch on the gear each send power to the warning relay, which needs both before it feeds the horn.\n\n' +
      'The throttle switch was stuck closed, so the relay saw the throttle as pulled back all the time. The horn sounded whenever the gear was up, throttle or not, which pilots learn to ignore, and a horn that is ignored does not save a gear-up landing. An inspector works each switch alone and then both together, and the horn has to sound only when both are on.\n\n' +
      'A warning that sounds when it does not need to is not a nuisance to live with. It is a fault.']
  };
  function job(id, says, rig) {
    rig.skin = 'aircraft'; rig.inspect = 1;
    return { id: id, skin: 'aircraft', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
  }
  var SIGN = 'Sign the logbook only when nothing is left that could still be wrong.';
  // The hangar layout: battery, master, volt gauge, main bus, and three switched circuits: the flaps behind their
  // breaker, the fuel pump and the landing light.
  function hangar() {
    return [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master relay', [0], { on: 1 }), p('meter', 2, 1, 'Volt gauge', [1]), p('wire', 2, 2, 'Main bus', [1]),
      p('fuse', 3, 0, 'Flap breaker', [3]), p('switch', 4, 0, 'Flap switch', [4], { on: 0 }), p('wire', 5, 0, 'Flap wire', [5]), p('load', 6, 0, 'Flap motor', [6]),
      p('switch', 3, 2, 'Pump switch', [3], { on: 0 }), p('wire', 4, 2, 'Pump wire', [8]), p('load', 5, 2, 'Fuel pump', [9]),
      p('switch', 3, 4, 'Landing switch', [3], { on: 0 }), p('wire', 4, 4, 'Landing wire', [11]), p('load', 5, 4, 'Landing light', [12])];
  }
  function hangarManual(extra) {
    var m = {
      system: 'The battery feeds the main bus through the master relay, and the volt gauge reads what the master relay passes. The flap switch runs the flap motor through its own breaker and wire. The pump switch runs the fuel pump, and the landing switch runs the landing light, each through its own wire. With a switch off, nothing after it shows anything, healthy or not.',
      modules: {},
      parts: { 0: 'Battery: normal, steady output.', 1: 'Master relay: connects the battery to the main bus.', 2: 'Volt gauge: reads what the master relay passes, just ahead of the bus.', 3: 'Main bus: feeds every switched circuit.',
        4: 'Flap breaker: protects the flap circuit.', 5: 'Flap switch: runs the flaps down and up.', 6: 'Flap wire: flap switch to the flap motor in the wing root.',
        7: 'Flap motor: drives both flaps at normal level.', 8: 'Pump switch: powers the electric fuel pump.', 9: 'Pump wire: pump switch to the fuel pump.',
        10: 'Fuel pump: the electric boost pump, runs at normal level.', 11: 'Landing switch: powers the landing light.', 12: 'Landing wire: landing switch to the light in the cowl.',
        13: 'Landing light: bright at normal level.' },
      notes: ['Tip: a normal volt gauge proves the battery and the master relay, and nothing after them. Switch each circuit on and see it work, and work the master relay too.', SIGN]
    };
    if (extra) for (var k in extra) m[k] = extra[k];
    return m;
  }

  SC.addSet({ id: 'annual', shop: 'aviation', area: 'Vehicles', title: 'Hangar annual', blurb: 'The yearly inspection in the hangar, against the clock. Some aircraft are airworthy. Check every circuit, compare the pairs, and take the panels off where you must.', jobs: [
    job('an-club', [['Volt gauge', 'steady']], { title: 'Annual on the club trainer',
      story: 'The club trainer is in for its annual. The volt gauge reads normal with the master on. Please go through the electrics so we can sign it off.',
      parts: hangar(), modules: [], fault: null, limit: { min: 32 }, manual: hangarManual() }),

    job('an-flaps', [['Volt gauge', 'steady']], { title: 'Annual on the four-seater',
      story: 'Annual inspection on our four-seater. The volt gauge reads normal and it flew fine last week. Check the electrics over, please.',
      parts: hangar(), modules: [], fault: [6, 'dead'], limit: { min: 32 }, manual: hangarManual() }),

    // The last run of the pump wiring is behind the wing root panel: the panel comes off to reach it.
    job('an-pump', [['Volt gauge', 'steady']], { title: 'Annual on the low-wing',
      story: 'Annual on our low-wing four-seater. The volt gauge reads normal and it has flown all summer. Go through the electrics, please.',
      parts: hangar(), modules: [{ id: 'root', name: 'Wing root', line: 'The pump wire and the fuel pump, behind a screwed panel.', parts: [9, 10] }],
      fault: [9, 'weak'], limit: { min: 41 },
      manual: hangarManual({ system: 'The battery feeds the main bus through the master relay, and the volt gauge reads what the master relay passes. The flap switch runs the flap motor through its own breaker and wire. The pump switch runs the fuel pump through its own wire, and both sit behind the wing root panel; the pump can be heard and its pressure read with the panel on. The landing switch runs the landing light through its own wire. With a switch off, nothing after it shows anything, healthy or not.',
        modules: { root: 'Wing root: pump wire and fuel pump, behind a screwed panel. Test from outside: the fuel pump.' },
        notes: ['Tip: what you can hear and read from outside tells you whether to take the panel off. Take it off only when the answer is behind it.', SIGN] }) }),

    // Two alternators meet at a tie that passes the stronger: the bus hides a lazy side, the twin ammeters do not, and a
    // low side has two homes, the regulator and the wire after it.
    job('an-twin', [['Volt gauge', 'steady']], { title: 'Annual on the light twin',
      story: 'Our light twin is in for its annual. The volt gauge reads normal on the battery. But the battery seems tired after long flights. Go through the electrics, please.',
      parts: [p('supply', 0, 0, 'Left alternator'), p('switch', 1, 0, 'Left switch', [0], { on: 0 }), p('regulator', 2, 0, 'Left regulator', [1]), p('wire', 3, 0, 'Left wire', [2]), p('meter', 4, 0, 'Left ammeter', [3]),
        p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master relay', [5], { on: 1 }),
        p('supply', 0, 4, 'Right alternator'), p('switch', 1, 4, 'Right switch', [7], { on: 0 }), p('regulator', 2, 4, 'Right regulator', [8]), p('wire', 3, 4, 'Right wire', [9]), p('meter', 4, 4, 'Right ammeter', [10]),
        p('or', 4, 2, 'Tie relay', [3, 10]), p('or', 5, 2, 'Bus relay', [12, 6]), p('wire', 6, 2, 'Main bus', [13]), p('meter', 7, 2, 'Volt gauge', [14])],
      modules: [], fault: [10, 'weak'], limit: { min: 38 },
      manual: {
        system: 'Each engine turns an alternator, switched on by its own alternator switch, and a regulator holds each output at a normal level. A wire carries each regulated output to the tie relay, with the ammeter for that side on it. The tie relay passes the stronger of the two sides, and the bus relay passes the stronger of that and the battery, so the main bus looks normal while any one source is working. The volt gauge reads the main bus.',
        modules: {},
        parts: { 0: 'Left alternator: the left engine alternator.', 1: 'Left switch: puts the left alternator on line.', 2: 'Left regulator: holds the left output at a normal level.',
          3: 'Left wire: left regulator to the tie relay, with the left ammeter on it.', 4: 'Left ammeter: shows what the left side delivers.', 5: 'Battery: normal, steady output.',
          6: 'Master relay: connects the battery to the bus relay.', 7: 'Right alternator: the right engine alternator.', 8: 'Right switch: puts the right alternator on line.',
          9: 'Right regulator: holds the right output at a normal level.', 10: 'Right wire: right regulator to the tie relay, with the right ammeter on it.', 11: 'Right ammeter: shows what the right side delivers.',
          12: 'Tie relay: passes the stronger alternator side.', 13: 'Bus relay: passes the stronger of the alternators and the battery.',
          14: 'Main bus: feeds the volt gauge and every circuit.', 15: 'Volt gauge: shows the main bus.' },
        notes: ['Tip: two matching sides can be checked against each other. Turn on one side at a time and compare the ammeters. If one side is low, follow it part by part: a regulator can hide a low reading before it.', SIGN] } }),

    // One breaker feeds two wires, each to its own switch: whatever pulls the breaker down shows on the neighbor.
    job('an-cabin', [['Volt gauge', 'steady']], { title: 'Annual with added extras',
      story: 'Annual on our touring aircraft. The volt gauge reads normal. A previous owner added a cabin fan and a reading light. Please check everything.',
      parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master relay', [0], { on: 1 }), p('meter', 2, 1, 'Volt gauge', [1]), p('wire', 2, 2, 'Main bus', [1]),
        p('fuse', 3, 0, 'Cabin breaker', [3]), p('wire', 4, 0, 'Fan wire', [4]), p('switch', 5, 0, 'Fan switch', [5], { on: 0 }), p('load', 6, 0, 'Cabin fan', [6]),
        p('wire', 4, 1, 'Light wire', [4]), p('switch', 5, 1, 'Light switch', [8], { on: 0 }), p('load', 6, 1, 'Reading light', [9]),
        p('switch', 3, 3, 'Pitot switch', [3], { on: 0 }), p('wire', 4, 3, 'Pitot wire', [11]), p('load', 5, 3, 'Pitot heat', [12])],
      modules: [], fault: [5, 'short'], limit: { min: 30 },
      manual: {
        system: 'The battery feeds the main bus through the master relay, and the volt gauge reads what the master relay passes. The cabin breaker feeds two wires added by a previous owner: one runs to the fan switch and one to the light switch. Each switch then runs its own fan or light. The pitot switch powers the pitot heater through its own wire. With a switch off, nothing after it shows anything, healthy or not.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Master relay: connects the battery to the main bus.', 2: 'Volt gauge: reads what the master relay passes, just ahead of the bus.', 3: 'Main bus: feeds every switched circuit.',
          4: 'Cabin breaker: protects the two added cabin circuits.', 5: 'Fan wire: cabin breaker to the fan switch.', 6: 'Fan switch: runs the cabin fan.', 7: 'Cabin fan: runs at normal level.',
          8: 'Light wire: cabin breaker to the light switch.', 9: 'Light switch: runs the reading light.', 10: 'Reading light: bright at normal level.',
          11: 'Pitot switch: powers the pitot heater.', 12: 'Pitot wire: pitot switch to the heater in the pitot tube.', 13: 'Pitot heat: warms the pitot tube.' },
        notes: ['Tip: two wires on one breaker share what it passes. Trouble on one can show on the other, so switch both on and read both.', SIGN] } }),

    // The horn needs both switches: each one alone has to keep it quiet.
    job('an-gear', [['Volt gauge', 'steady']], { title: 'Annual on the retractable',
      story: 'Annual on our retractable. The volt gauge reads normal on the battery. A renter said the gear horn is a nuisance. Check the warning and the lights, please.',
      parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master relay', [0], { on: 1 }), p('meter', 2, 1, 'Volt gauge', [1]), p('wire', 2, 2, 'Main bus', [1]),
        p('switch', 3, 0, 'Throttle switch', [3], { on: 0 }), p('switch', 3, 2, 'Gear switch', [3], { on: 0 }), p('and', 4, 1, 'Warning relay', [4, 5]),
        p('wire', 5, 1, 'Horn wire', [6]), p('load', 6, 1, 'Gear horn', [7]),
        p('switch', 3, 4, 'Taxi switch', [3], { on: 0 }), p('wire', 4, 4, 'Taxi wire', [9]), p('load', 5, 4, 'Taxi light', [10])],
      modules: [], fault: [4, 'stuck'], limit: { min: 31 },
      manual: {
        system: 'The battery feeds the main bus through the master relay, and the volt gauge reads what the master relay passes. One switch closes when the throttle is pulled back, and another closes while the gear is up. The warning relay sounds the gear horn through the horn wire only when it has both. The taxi light has its own switch and wire.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Master relay: connects the battery to the main bus.', 2: 'Volt gauge: reads what the master relay passes, just ahead of the bus.', 3: 'Main bus: feeds every switched circuit.',
          4: 'Throttle switch: closes when the throttle is pulled back.', 5: 'Gear switch: closes while the gear is up.', 6: 'Warning relay: needs both switches before it feeds the horn.',
          7: 'Horn wire: warning relay to the gear horn.', 8: 'Gear horn: sounds at normal level.', 9: 'Taxi switch: powers the taxi light.', 10: 'Taxi wire: taxi switch to the taxi light.',
          11: 'Taxi light: bright at normal level.' },
        notes: ['Tip: when a warning needs two things, try each one alone as well as both together. Testing only both together can miss a fault.', SIGN] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
