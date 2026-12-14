/* Signal set: Grounded, the Aviation shop's hard set (grades 3 and 4) beside Flight line (5-flight.js) and Hangar annual
   (5-annual.js). Aircraft held on a discrepancy nobody could repeat on the ground: avionics that drop out, an engine
   that runs with the key off, a warning light on a heater that works, a tank that starves the engine after an hour, an
   alternator that keeps dropping off line, and a backup that has never been asked to do its job. Only the last is an
   inspection with a time limit. Each job is { id, skin, says, rig, herring?, scene, move, grade, how }. Ids are stable:
   saved progress is keyed by them. Pars are pinned in test/fixtures/hard/aviation.json. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, scene, how, rig, herring) {
    rig.skin = 'aircraft';
    var j = { id: id, skin: 'aircraft', says: says, rig: rig, scene: scene, move: move, grade: grade, how: { h: how[0], b: how[1] } };
    if (herring) j.herring = herring;
    return j;
  }

  SC.addSet({ id: 'hard-aviation', shop: 'aviation', area: 'Vehicles', title: 'Grounded', blurb: 'Aircraft held on a discrepancy that nobody could repeat on the ground.', jobs: [

    // A broken grounding wire leaves a magneto live with the key off. The engine can be started by moving the propeller.
    job('hav-hotmag', 3, 'inputs', [['Tachometer', 'steady']],
      'A flying school trainer at the fuel pump. At shutdown the checklist has the pilot turn the key to off for a second at idle, and the engine is meant to cough. This one did not miss a beat. The last two pilots had written that it was fine: "Very smooth, hardly any drop on the mag check." The chocks are in, the ropes are out and nobody goes near the propeller. The engine is idling now with the key at off.',
      ['The wire that turns a magneto off',
        'A magneto makes its own spark and needs no battery, so it cannot be switched off by cutting its power. It is switched off by holding it to ground, through a thin wire called a P-lead and a contact in the key switch. If that wire breaks, the key still turns but the magneto keeps going.\n\n' +
        'The engine ran on the right magneto alone with the key at off. Holding and freeing each side in turn showed which one ignored the key, and reading along its ground path showed where the path ended. The pilots had seen it too. A mag check turns off one magneto at a time. If the engine does not slow at all, one never went off.\n\n' +
        'Treat every propeller as if the engine could fire. A live magneto can start it from a push of the hand.'],
      { title: 'Key off, engine running',
        story: 'I turned the key to off at idle and the tachometer did not move. The mag check before the flight was smooth. It has to be the key switch, the key has always been sloppy.',
        parts: [p('supply', 0, 2, 'Airframe ground'), p('switch', 1, 1, 'Left contact', [0], { on: 1 }), p('switch', 1, 3, 'Right contact', [0], { on: 1 }), p('wire', 2, 1, 'Left P-lead', [1]), p('wire', 2, 3, 'Right P-lead', [2]),
          p('not', 3, 1, 'Left mag', [3]), p('not', 3, 3, 'Right mag', [4]), p('wire', 4, 1, 'Left harness', [5]), p('wire', 4, 3, 'Right harness', [6]), p('or', 5, 2, 'Engine', [7, 8]), p('meter', 6, 2, 'Tachometer', [9])],
        modules: [], fault: [4, 'dead'],
        manual: {
          system: 'Two magnetos each make a spark all the time the engine turns, and the engine runs on either one. To turn a magneto off, the key switch connects it to the airframe through a contact and a thin grounding wire. With the key at off both contacts are closed, so both magnetos are held to ground and the engine stops. Free one side and that magneto fires again.',
          modules: {},
          parts: { 0: 'Airframe ground: the metal of the aircraft, where both ground paths start.', 1: 'Left contact: in the key switch. Closed, it holds the left magneto off.', 2: 'Right contact: in the key switch. Closed, it holds the right magneto off.',
            3: 'Left P-lead: the thin wire from the key switch to the left magneto.', 4: 'Right P-lead: the thin wire from the key switch to the right magneto.', 5: 'Left mag: fires unless it is held to ground.', 6: 'Right mag: fires unless it is held to ground.',
            7: 'Left harness: the ignition wires from the left magneto.', 8: 'Right harness: the ignition wires from the right magneto.', 9: 'Engine: runs on either magneto.', 10: 'Tachometer: shows the engine speed.' },
          notes: ['Tip: for something that is turned off by a connection, a missing connection means on.',
            'Symptom: the engine running with the key at off. Causes: a ground path that does not reach a magneto, or the magneto itself.'] } },
      'Left contact'),

    // Real case (docs/research/master-class/precision.md, A2): the relay was replaced and worked until the next flight.
    // The power wire before it had never been tightened on the bar.
    job('hav-dropout', 3, 'upstream', [['Radio', 'flickering'], ['Map screen', 'flickering'], ['Volt gauge', 'steady']],
      'A homebuilt two-seater whose wiring matches no drawing. The radio and the map screen drop out in the air, and sometimes on the ramp. The last mechanic heard no click from the avionics relay, tapped it, and everything came back. He put in a new relay. It worked all afternoon in the hangar, and then dropped out on the next flight. Today, with the engine idling, the panel is doing it in front of you.',
      ['The relay that only needed a tap',
        'Tap a relay and it comes back to life: that looks like a relay with sticking contacts. But a tap shakes everything near it, the wires behind the panel included. A new relay shakes them too, while it is being put in.\n\n' +
        'The wire that fed the relay was resting on its post on the power bar. Nobody had ever tightened it. Its own stiffness held it there for years, until the vibration of the engine moved it. The volt gauge reads the bar itself, so it never flinched.\n\n' +
        'When a new part works only until the next flight, look at what feeds it. Then check every other nut on the same bar.'],
      { title: 'New relay, same dropouts',
        story: 'The radio and the map screen cut out together again, a day after I put in a new relay. Tapping it helps. The volt gauge stays normal the whole time. Is it a faulty new relay?',
        parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master relay', [0], { on: 1 }), p('wire', 2, 2, 'Power bar', [1]), p('meter', 3, 0, 'Volt gauge', [2]),
          p('wire', 3, 2, 'Avionics feed', [2]), p('switch', 3, 3, 'Avionics switch', [2], { on: 1 }), p('and', 4, 2, 'Avionics relay', [4, 5]), p('wire', 5, 2, 'Radio bus', [6]),
          p('load', 6, 1, 'Radio', [7]), p('load', 6, 3, 'Map screen', [7])],
        modules: [], fault: [4, 'gappy'], kills: [{ p: 6 }],
        manual: {
          system: 'The battery feeds the power bar through the master relay, and the volt gauge reads the bar. A heavy wire takes power from the bar to the relay that runs the avionics. A small switch on the panel tells that relay to close. The relay needs both, and then it feeds the radio bus, which powers the radio and the map screen.',
          modules: {},
          parts: { 0: 'Battery: normal, steady output.', 1: 'Master relay: connects the battery to the power bar.', 2: 'Power bar: the row of posts every circuit starts from.', 3: 'Volt gauge: reads the power bar.',
            4: 'Avionics feed: the heavy wire from its post on the bar to the avionics relay.', 5: 'Avionics switch: tells the avionics relay to close. It is on.', 6: 'Avionics relay: passes power on only with both the heavy wire and the switch.',
            7: 'Radio bus: feeds the radio and the map screen.', 8: 'Radio: steady when it gets a steady supply.', 9: 'Map screen: steady when it gets a steady supply.' },
          notes: ['Tip: a part that comes back when you tap it may be fine. A tap moves everything around it as well.',
            'Symptom: two units cut out together while the power bar stays steady. Causes: anything between the bar and the point they share.'] } },
      'Avionics relay'),

    // The warning light is the messenger, and it is wrong: the heater works, and the part that watches it does not.
    job('hav-pitot', 4, 'ports', [['Pitot heat', 'steady'], ['Pitot light', 'steady']],
      'A four-seater that is flown in cloud for a living. An amber light on the panel comes on when the pitot heater is drawing no power, and the aircraft may not leave with it lit. The last shop has replaced the pitot heater twice, at a price that made the owner sit down. The switch is on, the light is lit, and the tube under the wing is too hot to hold. The wiring runs through a bay in the wing with a screwed cover.',
      ['A warning light watches a sensor, not the thing itself',
        'The amber light does not know whether the tube is hot. A small sensor on the heater wire notices the power going by, and while it reports, the light is held off. Lose the report and the light comes on, whatever the heater is doing.\n\n' +
        'Both replaced heaters had worked all along. A hand near the tube was enough to prove it. That left the sensor, its wire and the part that drives the light. The sensor in the wing bay had given up, so the light said no power, and everyone believed the light.\n\n' +
        'Two witnesses that disagree are worth more than one. Find out which one is lying before you buy anything.'],
      { title: 'Two new heaters, light still on',
        story: 'The pitot light says the heater has no power. The last shop changed the heater twice and the light is still lit, so it must be the wiring. But the pitot heat feels hot to me.',
        parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Pitot switch', [0], { on: 1 }), p('wire', 2, 2, 'Pitot wire', [1]), p('load', 3, 3, 'Pitot heat', [2]), p('sensor', 3, 2, 'Current sensor', [2]),
          p('wire', 4, 2, 'Sensor wire', [4]), p('not', 5, 2, 'Light driver', [5]), p('switch', 1, 0, 'Test button', [0], { on: 0 }), p('or', 6, 1, 'Light relay', [6, 7]), p('load', 7, 1, 'Pitot light', [8])],
        modules: [{ id: 'bay', name: 'Wing bay', line: 'The pitot wiring and the unit that watches it, behind a screwed cover.', parts: [2, 4, 5] }],
        fault: [4, 'dead'],
        manual: {
          system: 'The pitot switch feeds the heater in the pitot tube through a wire in the wing. A small unit on that wire notices the power going by and reports it to the panel down a wire of its own. While the report arrives, the driver keeps the amber light off, and with no report it lights it. A test button lights the same lamp through the same relay, to prove the bulb.',
          modules: { bay: 'Wing bay: the pitot wire, the unit that watches it and its wire, behind a screwed cover. Test from outside: the pitot wire and the sensor wire.' },
          parts: { 0: 'Battery: normal, steady output.', 1: 'Pitot switch: powers the pitot heater. It is on.', 2: 'Pitot wire: carries power out along the wing to the heater.', 3: 'Pitot heat: the heater in the pitot tube.',
            4: 'Current sensor: sends a report while power goes by on the pitot wire.', 5: 'Sensor wire: brings the report back to the panel.', 6: 'Light driver: gives a signal while no report arrives.',
            7: 'Test button: lights the lamp to prove the bulb. It is not pressed.', 8: 'Light relay: lights the lamp for the driver or for the test button.', 9: 'Pitot light: the amber light on the panel.' },
          notes: ['Tip: a warning light reports what it is told. When it disagrees with what you can see, ask who told it.',
            'Symptom: the light lit with the heater hot. Causes: the part that reports, its wire, or the part that drives the light.'] } },
      'Pitot heat'),

    // Fuel can leave a tank only as fast as air gets in. On the ground, with the cap just off, it runs full.
    job('hav-surge', 4, 'split', [['Fuel flow', 'dim']],
      'A low-wing four-seater that has landed early twice. About an hour after takeoff the engine starts to surge, and after a long look around on the ground it runs perfectly. Each time, the tanks were opened and dipped before anyone ran the engine. Today the owner flew it for an hour, taxied straight in and left it running without touching a fuel cap. The selector is on the left tank and the fuel flow is low.',
      ['Fuel comes out only as fast as air goes in',
        'A fuel tank needs a vent. As fuel leaves, air has to come in to take its place. Block the vent and the engine runs well at first, then the fuel slows as the tank starts to pull against it. Open the cap to look inside and you have cured it, for an hour.\n\n' +
        'That is why nobody could repeat it on the ground. Switching to the right tank brought the flow back, which cleared the strainer and the pump that both tanks share. On the left side, the tank, its vent and its screen were behind the wing panel, and reading them one by one left the vent. An insect had built a mud nest in the vent.\n\n' +
        'If a fault goes away when you look for it, ask what you did while you were looking.'],
      { title: 'Starves after an hour, then fine',
        story: 'The fuel flow sags an hour into the flight and the engine surges. Two shops have run it on the ramp and found nothing. Both tanks are half full. Is the engine pump on its way out?',
        parts: [p('supply', 0, 1, 'Left tank'), p('supply', 0, 3, 'Right tank'), p('wire', 1, 1, 'Left vent', [0]), p('wire', 1, 3, 'Right vent', [1]), p('wire', 2, 1, 'Left screen', [2]), p('wire', 2, 3, 'Right screen', [3]),
          p('switch', 3, 1, 'Left select', [4], { on: 1 }), p('switch', 3, 3, 'Right select', [5], { on: 0 }), p('or', 4, 2, 'Selector valve', [6, 7]), p('wire', 5, 2, 'Main strainer', [8]), p('wire', 6, 2, 'Engine pump', [9]), p('meter', 7, 2, 'Fuel flow', [10])],
        modules: [{ id: 'lwing', name: 'Left wing', line: 'The left tank, what lets air into it and the screen at its outlet, under a wing panel.', parts: [0, 2, 4] }],
        fault: [2, 'weak'],
        manual: {
          system: 'Each wing has a tank, and each tank breathes through a small tube under the wing, so air can come in as fuel goes out. The fuel leaves through a screen and runs to the selector, where the pilot picks a tank. After the selector the fuel goes through one strainer and one engine pump, whichever tank it came from. The fuel flow gauge shows what reaches the engine.',
          modules: { lwing: 'Left wing: the left tank, its breather tube and its outlet screen, under a wing panel. Test from outside: what leaves the left screen.' },
          parts: { 0: 'Left tank: half full by the dipstick, which is plenty.', 1: 'Right tank: half full by the dipstick, which is plenty.', 2: 'Left vent: the tube that lets air into the left tank as fuel leaves.', 3: 'Right vent: the tube that lets air into the right tank as fuel leaves.',
            4: 'Left screen: the screen at the left tank outlet.', 5: 'Right screen: the screen at the right tank outlet.', 6: 'Left select: the selector set to the left tank. It is on.', 7: 'Right select: the selector set to the right tank. It is off.',
            8: 'Selector valve: passes fuel from whichever tank is picked.', 9: 'Main strainer: catches grit before the pump.', 10: 'Engine pump: the pump the engine drives.', 11: 'Fuel flow: shows how much fuel reaches the engine.' },
          notes: ['Tip: two tanks share everything after the selector. Change tanks, and you know which half of the fuel system to look at.',
            'Symptom: low fuel flow on one tank after a long flight. Causes: that wing, or the parts both tanks share.'] } },
      'Engine pump'),

    // The protector trips with nothing to protect against. The bus level says whether it had a reason.
    job('hav-overvolt', 4, 'shape', [['Ammeter', 'flickering']],
      'A touring aircraft whose alternator drops off line and comes back, over and over, once it has been flying a while. The alternator and the regulator were both replaced at the last stop. A small relay in the charging circuit guards the radios: it opens if the charging power climbs past its setting. The owner read that and is sure the new regulator is sending out too much. The engine is running now and the needle is jumping.',
      ['Did the guard have a reason?',
        'An overvoltage relay opens when the charging power climbs past its setting, to save the radios from a runaway regulator. So there are always two stories when it keeps opening: the power really is too much, or the relay is opening too soon. From the panel they look the same.\n\n' +
        'One reading ahead of the relay tells them apart. Here the power coming in was normal and steady, and what came out had gaps. The relay had aged until its setting drifted down to the everyday level. The new alternator and the new regulator were never needed.\n\n' +
        'Read what a guard sees before you decide. If it has a reason, find the reason. If it has none, it is the guard.'],
      { title: 'Alternator keeps dropping off line',
        story: 'The ammeter jumps and the alternator keeps dropping off line. The alternator and the regulator are both new. The new regulator must be set wrong from the factory.',
        parts: [p('supply', 0, 1, 'Alternator'), p('regulator', 1, 1, 'Regulator', [0]), p('wire', 2, 1, 'Supply wire', [1]), p('limit', 3, 1, 'Guard relay', [2]), p('buffer', 4, 1, 'Output relay', [3]),
          p('wire', 5, 1, 'Charging wire', [4]), p('meter', 6, 0, 'Ammeter', [5]), p('supply', 0, 3, 'Battery'), p('switch', 1, 3, 'Master relay', [7], { on: 1 }), p('or', 6, 2, 'Bus relay', [5, 8]), p('load', 7, 2, 'Radio', [9])],
        modules: [], fault: [3, 'trips'],
        manual: {
          system: 'The engine turns the alternator, and the regulator holds its output at a normal level. A wire takes that to a small guard in the charging circuit, which passes it on up to its setting. Above that, it opens and closes again and again. A heavy relay then puts full power on the charging wire and the ammeter. At the bus relay the charging side and the battery meet, and the stronger one runs the radio.',
          modules: {},
          parts: { 0: 'Alternator: makes power while the engine runs. New.', 1: 'Regulator: holds the alternator output at a normal level. New.', 2: 'Supply wire: regulator to the guard relay.', 3: 'Guard relay: set to pass normal power and to open above it.',
            4: 'Output relay: even a weak feed switches it fully on, so it hides the level that comes in.', 5: 'Charging wire: carries the charge to the ammeter and the bus relay.', 6: 'Ammeter: shows what the charging wire carries.', 7: 'Battery: normal, steady output.',
            8: 'Master relay: connects the battery to the bus relay. It is on.', 9: 'Bus relay: passes the stronger of the charging side and the battery.', 10: 'Radio: steady when it gets a steady supply.' },
          notes: ['Tip: when a guard keeps opening, read what goes into it. Either it has a reason, or it is the reason.',
            'Symptom: the ammeter jumping at a fast idle. Causes: a regulator set too strong, a guard that opens too soon, or a connection that comes and goes.'] } },
      'Regulator'),

    // The backup is always armed and never used, because the main bus covers for it. Only the master off shows it.
    job('hav-standby', 4, 'every', [['Volt gauge', 'steady'], ['Flight display', 'steady']],
      'A modern single-engine aircraft with screens and no old round dials. If the main electrical system quits, a standby battery is meant to keep the flight display alive for half an hour. The pilot saw the display blink and restart once in a thunderstorm, and the aircraft has been grounded until somebody says it is sound. Two shops turned everything on and found nothing. The owner is waiting with the logbook, and you have the hangar until lunch.',
      ['A backup is only proven with the main one off',
        'The essential relay takes power from whichever side is stronger. With the main bus healthy, that is always the main bus, so the standby battery is never asked for anything. Its light can be lit, its switch armed, and the display perfect, and none of that says the backup works.\n\n' +
        'With the master off, the display came on dull. The standby battery was good, but its wire had a corroded terminal and was losing power on the way. In the storm the main supply dipped, the standby took over, and the display could not live on what it got.\n\n' +
        'Both shops had turned everything on. The test was to turn one thing off. Put each backup to work, alone, at every inspection.'],
      { title: 'It blinked once, in a storm',
        story: 'The flight display restarted once in a storm. Two shops found nothing. The volt gauge reads normal and the flight display is perfect. Prove it is sound, or find what is not.',
        inspect: 1, limit: { min: 32 },
        parts: [p('supply', 0, 1, 'Battery'), p('switch', 1, 1, 'Master relay', [0], { on: 1 }), p('wire', 2, 1, 'Main bus', [1]), p('meter', 3, 0, 'Volt gauge', [2]), p('supply', 0, 3, 'Standby battery'), p('switch', 1, 3, 'Standby switch', [4], { on: 1 }),
          p('wire', 2, 3, 'Standby wire', [5]), p('or', 3, 2, 'Essential relay', [2, 6]), p('wire', 4, 2, 'Essential bus', [7]), p('load', 5, 2, 'Flight display', [8]), p('switch', 3, 4, 'Nav switch', [2], { on: 0 }), p('load', 5, 4, 'Nav lights', [10])],
        modules: [], fault: [6, 'weak'],
        manual: {
          system: 'The battery feeds the main bus through the master relay, and the volt gauge reads the main bus. A second, smaller battery stands by behind its own switch. The essential relay takes whichever side is stronger and runs the flight display from it, so the display stays alive if the main bus is lost. The nav lights run from the main bus through their own switch.',
          modules: {},
          parts: { 0: 'Battery: normal, steady output.', 1: 'Master relay: connects the battery to the main bus. It is on.', 2: 'Main bus: feeds the volt gauge, the nav switch and the essential relay.', 3: 'Volt gauge: reads the main bus.',
            4: 'Standby battery: normal, steady output, charged and dated this year.', 5: 'Standby switch: arms the standby battery. It is on.', 6: 'Standby wire: standby switch to the essential relay.', 7: 'Essential relay: passes the stronger of the main bus and the standby side.',
            8: 'Essential bus: feeds the flight display.', 9: 'Flight display: the screen with all the flight instruments on it.', 10: 'Nav switch: powers the nav lights. It is off.', 11: 'Nav lights: the wingtip lights.' },
          notes: ['Tip: where one side covers for the other, turn each one off in turn and see what the other can do alone.',
            'Sign the logbook only when nothing is left that could still be wrong.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
