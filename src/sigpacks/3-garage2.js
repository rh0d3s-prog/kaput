/* Signal set: Quick jobs in the garage (docs/scenario-expansion.md, batch S2: Automotive grades 1 and 2; design sheet
   docs/shops/automotive.md). Short car jobs on small circuits: tail lamps, the dome light, a dim charge, the blower,
   the rear defroster, the horn and a window. Easiest first. Each job is { id, skin, says, rig, herring?, decoy?,
   scene, move, grade, questions?, voices?, how }, as in src/sigpacks/6-electrical.js; grade is the planned grade
   (1 Trainee, 2 Apprentice), to be checked against real players. how is the how-it-works card shown in the Field
   manual after the job is solved. test/test-grades.js checks the set and pins its pars.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'g2-bulbs': 'A twelve-year-old pickup that tows a camper every summer. With the engine running, the headlights shimmer on the shop wall, and the radio hums a tone that rises and falls with the engine speed. The owner has installed new headlight bulbs twice since the spring, each time from the parts store. The battery is two years old and starts the truck fine.',
    'g2-tails': 'A compact SUV with a trailer hitch, back from a weekend at the lake. With the light switch on, the headlights throw a bright beam on the shop wall, but the gauges are unlit and nothing glows at the rear. The owner towed a small boat trailer on Saturday and unplugged it in the rain on Sunday. Nothing else on the car has been touched.',
    'g2-dome': 'A ten-year-old sedan in the bay with the driver door wide open. The dome light over the mirror stays dark. The owner put in a new bulb from the parts store this morning. The lamp has its own roof switch, a rocker on the lens, set to the door position, and the clock on the dash shows the right time.',
    'g2-dim': 'An older pickup with a bench seat and round gauges. With the engine idling and the lights on, the beams on the shop wall look yellow and faint beside the truck in the next bay. The fuel needle sits where it always does. The owner installed new headlight bulbs last week and saw no change.',
    'g2-blower': 'A small crossover on a chilly morning. The fan knob is on the first speed and nothing moves behind the vents. The owner says the top speed still blows hard, and that the lower speeds quit one at a time over the last month. The blower sits behind the glove box, under the dash.',
    'g2-defrost': 'A hatchback on a frosty morning, the rear window white over. Pressing the defrost button lights the little lamp in it, but after ten minutes the glass is still cold and the frost has not moved. Last weekend the owner hauled a load of boards home through the hatch. The relays sit in the fuse box under the hood.',
    'g2-horn': 'A midsize sedan, back from the body shop a week ago with a new front bumper cover. Pressing the center of the steering wheel brings no sound at all from the front of the car. The brake lamps come on with the pedal. The horn sits behind the grille, and the bumper cover had to come off during the repair.',
    'g2-window': 'A seven-year-old minivan that does deliveries all day, with the driver in and out at every stop. Holding the driver window switch down brings no sound and no movement from the door. The passenger window runs up and down from its own switch. Last week the driver window went down slowly and once stopped halfway.'
  };
  var MOVES = { 'g2-tails': 'free', 'g2-dome': 'flip', 'g2-dim': 'hidden', 'g2-blower': 'guess', 'g2-defrost': 'walk', 'g2-horn': 'twoneeds', 'g2-window': 'ports', 'g2-bulbs': 'shape' };
  var GRADES = { 'g2-tails': 1, 'g2-dome': 1, 'g2-dim': 2, 'g2-blower': 2, 'g2-defrost': 2, 'g2-horn': 2, 'g2-window': 2, 'g2-bulbs': 4 };
  // The work order: questions the customer can be asked, and what they answer.
  var QUESTIONS = {
    'g2-bulbs': [['When do the lights shimmer?', 'Whenever the engine runs. It gets worse when I rev it.'], ['How long do the bulbs last?', 'A couple of months at most. Both sides went in the spring and again last week.']],
    'g2-tails': [['When did they go out?', 'On the drive home from the lake, after dark.'], ['Was anything plugged in?', 'The boat trailer, on the hitch socket, until Sunday.']],
    'g2-dome': [['When did it stop?', 'A week or so ago. The new bulb did not help.'], ['Does it come on with the other doors?', 'I only use the driver door. I have not tried the others.']],
    'g2-dim': [['Is the battery slow to start?', 'It has been slow some mornings lately.'], ['Any work done lately?', 'A rebuilt alternator went in two years ago. Nothing since.']],
    'g2-blower': [['Does the top speed always work?', 'Every time. It is loud and strong.'], ['Any work done lately?', 'A new cabin air filter last fall.']],
    'g2-defrost': [['Did it ever work?', 'It worked fine all last winter.'], ['Has anything touched the glass?', 'The boards I hauled home rubbed along the inside of the hatch.']],
    'g2-horn': [['When did it stop?', 'I first noticed it the day I picked the car up from the body shop.'], ['Does it ever work?', 'Not once since then.'], ['Any warning lights on the dash?', 'The airbag light came on for a day last month, then went out.']],
    'g2-window': [['Does it ever move?', 'Last week it stopped halfway once. Now it does nothing.'], ['Do the door locks work?', 'I use the key fob. I have not tried the button on the door.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'g2-bulbs': ['How an alternator smooths its own output',
      'An alternator makes alternating current, and a set of diodes inside it turns that into the steady direct current a car runs on. A regulator, also inside the case, holds the voltage at the right level. When one of them fails, the charge comes out rough instead of smooth: lights shimmer with the engine, and the radio whines.\n\n' +
      'Here the regulator inside the alternator had stopped holding the voltage steady and let it surge and dip many times a second. The charge cable and the fuse box passed that on unchanged, so the lights shimmered, the radio hummed, and the surges overheated the filaments until the bulbs failed. Watching the pattern at the battery and then where the charge leaves the alternator showed it was rough from the start. Taking the rear cover off found the part that made it so.\n\n' +
      'A shop checks for ripple at the battery with a scope, or a meter set to AC, while the engine runs.'],
    'g2-tails': ['Why the dash and the tail lamps go out together',
      'In many cars the parking lamp circuit feeds the tail lamps, the plate light and the dash lights from one fuse. The trailer socket takes its running lamp power from it too. When that fuse opens, the rear of the car and the gauges go dark together, while the headlights, on their own fuse, keep working.\n\n' +
      'The headlights cleared the battery and the light switch. A meter at the tail fuse found nothing coming out of it. A wet trailer plug or a pinched trailer wire can draw enough current to blow it. A technician puts in a new fuse of the same rating, then checks the trailer wiring before the next tow, because a new fuse blows too if the cause is still there.\n\n' +
      'Never put in a bigger fuse than the label says. The fuse protects the wire.'],
    'g2-dome': ['How a dome light knows the door is open',
      'A dome light usually has two ways to light. A plunger switch in the door jamb closes when the door opens and completes the lamp circuit. A rocker on the lamp can also turn it on, whatever the doors are doing. On many cars the same fuse keeps the clock and the radio memory alive.\n\n' +
      'The clock cleared the fuse. With the rocker on, the lamp lit, which cleared the socket and the new bulb and left the jamb switch. Jamb switches sit in the wet and the dirt and often stop closing. A technician presses the plunger by hand while watching the lamp, then checks the switch with a meter.\n\n' +
      'On newer cars a body computer reads the jamb switch and runs the lamp, so a scan tool shows the switch state too.'],
    'g2-dim': ['What an instrument regulator hides',
      'Many older cars feed the fuel and temperature gauges through a small instrument voltage regulator, so the needles do not swing with the charging voltage. It holds its output steady over a wide range of input, so a normal gauge says little about the supply.\n\n' +
      'The headlights were dim with new bulbs, so the power reaching them was low. The meter found normal output at the alternator and a low reading after the charge cable: its end at the alternator had corroded, and the joint lost voltage under load. A technician does a voltage drop test on the charge cable with the engine running and the lights on. More than a few tenths of a volt across it means the joint needs cleaning or the cable needs replacing.\n\n' +
      'Disconnect the battery before you work on the alternator output stud. It is live all the time.'],
    'g2-blower': ['Why a blower works only on high',
      'A blower gets its slower speeds by passing its current through a resistor pack, a set of coils in the air duct where the airflow keeps them cool. The top speed skips the pack and feeds the motor straight from the fuse, often through a relay.\n\n' +
      'The top speed ran the blower, which cleared the fuse, the motor plug and the motor itself, so a new motor would not have helped. A meter found power leaving the low speed contacts and none leaving the resistor pack. Packs fail from heat, often after a motor starts to drag and draw more current. A technician checks the motor current before putting in a new pack, so the new one lasts.\n\n' +
      'The pack can be hot after the blower runs. Let it cool before you reach into the duct.'],
    'g2-defrost': ['How a rear defroster heats the glass',
      'A rear defroster is a set of thin lines printed on the inside of the glass. A relay sends current to a tab bonded to one edge, the current crosses every line, and it leaves through a tab on the other edge to the body. The lines warm up and melt the frost. The lamp in the button shows only that the button was pressed.\n\n' +
      'The meter found power at the feed tab and nothing past the ground tab: the boards had knocked it loose from the glass, so no current could cross the grid. A technician bonds a loose tab back on with a conductive epoxy or a repair kit, and fixes a single broken line with conductive paint.\n\n' +
      'Never scrape the inside of the rear glass with a blade. It cuts the grid lines.'],
    'g2-horn': ['How a horn relay works',
      'A horn draws more current than a steering wheel button can carry. So the button sends only a small command, through a clock spring that keeps the wires whole while the wheel turns, to a horn relay. The relay switches the heavy current from the horn fuse to the horn, and works only when both the feed and the command arrive.\n\n' +
      'The meter found the relay output live and nothing reaching the horn. The horn wire had been left unplugged when the bumper cover went back on, so a new button or clock spring would have changed nothing. A technician checks the relay output and the horn connector before taking the steering wheel apart.\n\n' +
      'The clock spring also carries the airbag circuit. Disconnect the battery and wait before you work near the steering wheel.'],
    'g2-window': ['Why door wires break at the hinge',
      'Every wire to a door, for the window, the locks and the mirror, crosses from the body into the door through a rubber boot near the hinge. Each time the door opens and closes, those wires flex. After many thousands of openings, the copper strands break inside the insulation, first now and then, then for good.\n\n' +
      'The passenger window cleared the fuse. The meter found power leaving the master switch and nothing coming out of the hinge wiring. So the motor never got power and a new motor would not have moved the glass. A technician peels back the boot and flexes the wires while watching a meter, then splices in new wire with sealed connectors.\n\n' +
      'Delivery vans and taxis break these wires most often, because their doors open all day.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'car';
    var j = { id: id, skin: 'car', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'garage2', area: 'Vehicles', title: 'Quick jobs in the garage', blurb: 'Short car jobs for a first shift in the bay: lamps, the blower, the horn, a window and the rear defroster, and one long job to finish. Read what is free before you pick up the meter.', jobs: [

    // 1. Grade 1. Both dark loads share one fuse; the headlights clear the switch. One reading settles it.
    job('g2-tails', [['Tail lamps', 'dark'], ['Dash lights', 'dark'], ['Headlights', 'steady']], { title: 'Dash and tail lamps out',
      story: 'The dash lights and the tail lamps went dark on the drive home. The headlights still work. I think the dash bulbs are gone.',
      parts: [p('supply', 0, 1, 'Battery'), p('switch', 1, 1, 'Light switch', [0], { on: 1 }), p('fuse', 2, 0, 'Head fuse', [1]), p('load', 3, 0, 'Headlights', [2]),
        p('fuse', 2, 2, 'Tail fuse', [1]), p('wire', 3, 2, 'Tail feed', [4]), p('load', 4, 1, 'Tail lamps', [5]), p('wire', 4, 3, 'Dash feed', [5]), p('load', 5, 3, 'Dash lights', [7])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The battery feeds the light switch. With the switch on, the head fuse feeds the headlights and a second fuse feeds the tail feed. The tail feed runs to the tail lamps and, through the dash feed, to the lights behind the gauges. The trailer socket on the hitch also takes its lamp power from the tail feed.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Light switch: on the stalk, switched on.', 2: 'Head fuse: protects the headlights.', 3: 'Headlights: both low beams.',
          4: 'Tail fuse: protects the tail lamps, the dash lights and the trailer socket.', 5: 'Tail feed: the fused feed to the rear lamps and the dash.',
          6: 'Tail lamps: the rear lamps and the plate light.', 7: 'Dash feed: carries the tail feed to the dash.', 8: 'Dash lights: the lights behind the gauges.' },
        notes: ['Tip: when two things go dark together, look first at what they share. Anything that still works clears the parts it shares with them.',
          'Symptom: tail lamps and dash dark together, headlights fine. Check the parts the two dark lamps share.'] } },
      { herring: 'Dash lights' }),

    // 2. Grade 1. Two paths feed one lamp: the rocker on the lamp is the other path. The clock clears the fuse.
    job('g2-dome', [['Dome light', 'dark'], ['Clock', 'steady']], { title: 'Dome light stays off',
      story: 'The dome light stays dark when I open the door, even with a new bulb. The clock on the dash keeps time. I think the dome light itself is done.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Dome fuse', [0]), p('switch', 2, 0, 'Door switch', [1], { on: 1 }), p('switch', 2, 2, 'Roof switch', [1], { on: 0 }),
        p('or', 3, 1, 'Lamp socket', [2, 3]), p('load', 4, 1, 'Dome light', [4]), p('meter', 2, 3, 'Clock', [1])],
      modules: [], fault: [2, 'dead'],
      manual: {
        system: 'The battery feeds the dome fuse, which also keeps the dash clock running. From the fuse, two paths reach the lamp socket. One runs through the plunger switch in the door jamb, which closes while the door is open. The other runs through the roof switch on the lamp, which lights it whenever it is on. Either path lights the dome light, and the roof switch is off.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dome fuse: protects the dome light and the clock.', 2: 'Door switch: the plunger switch in the driver door jamb, closed while the door is open.',
          3: 'Roof switch: the rocker on the lamp. Its on position lights the lamp whatever the doors do. It is set to door, so this path is off.', 4: 'Lamp socket: holds the bulb and joins the two paths.', 5: 'Dome light: the bulb, new this morning.',
          6: 'Clock: the dash clock, on the dome fuse.' },
        notes: ['Tip: when two paths feed one lamp, turn on the other path. If the lamp lights, everything the two paths share is fine.',
          'Symptom: dome light dark with the door open, clock fine. Check from the fuse to the lamp.'] } },
      { herring: 'Dome light' }),

    // 3. The gauge regulator lifts the fuel gauge to normal, so the gauge clears nothing before it.
    job('g2-dim', [['Headlights', 'dim'], ['Fuel gauge', 'steady']], { title: 'Dim headlights',
      story: 'The headlights are dim with the engine running, and new bulbs did not help. The fuel gauge reads like it always does. Maybe the new headlights are cheap ones.',
      parts: [p('supply', 0, 1, 'Alternator'), p('wire', 1, 1, 'Charge cable', [0]), p('regulator', 2, 0, 'Gauge regulator', [1]), p('meter', 3, 0, 'Fuel gauge', [2]),
        p('fuse', 2, 2, 'Head fuse', [1]), p('wire', 3, 2, 'Head wire', [4]), p('load', 4, 2, 'Headlights', [5])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'With the engine running, the alternator carries the electrical load. A heavy cable brings its output to the fuse box. There the head fuse feeds the head wire and the headlights, and a small gauge regulator feeds the fuel gauge. The regulator holds its output at a normal level, even on low power, so the fuel gauge reads normal even when the voltage coming in is low.',
        modules: {},
        parts: { 0: 'Alternator: makes the power with the engine running.', 1: 'Charge cable: alternator output to the fuse box.', 2: 'Gauge regulator: holds the gauge feed at a normal level.',
          3: 'Fuel gauge: shows the regulated gauge feed.', 4: 'Head fuse: protects the headlights.', 5: 'Head wire: fuse box to the headlights.',
          6: 'Headlights: bright at normal level, dim at a low level.' },
        notes: ['Tip: a reading after a regulator looks normal whatever feeds it. It says nothing about the parts before the regulator.',
          'Symptom: dim headlights, fuel gauge normal. Causes: anything that carries the headlight power.'] } },
      { herring: 'Headlights' }),

    // 4. The customer blames the blower, but the top speed runs it: test the guess against what they said.
    job('g2-blower', [['Blower', 'dark']], { title: 'Blower only on high',
      story: 'On the low speeds the blower makes no sound at all. It only runs on the top speed. I bet the blower is worn out.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Blower fuse', [0]), p('switch', 2, 0, 'High speed', [1], { on: 0 }), p('switch', 2, 2, 'Low speed', [1], { on: 1 }),
        p('wire', 3, 2, 'Resistor', [3]), p('or', 4, 1, 'Motor plug', [2, 4]), p('load', 5, 1, 'Blower', [5])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The battery feeds the blower fuse and the fan switch. On the top speed, the high speed contact feeds the motor plug straight from the fuse. On the lower speeds, the low speed contact feeds the motor plug through a pack of coils in the air duct, which sets the slower speeds. Either path runs the blower. The switch is on a low speed.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Blower fuse: protects the blower circuit.', 2: 'High speed: the top speed contact in the fan switch, switched off.',
          3: 'Low speed: the low speed contacts in the fan switch, switched on.', 4: 'Resistor: the resistor pack in the air duct that sets the low speeds.',
          5: 'Motor plug: joins both paths at the blower.', 6: 'Blower: the blower motor and fan.' },
        notes: ['Tip: the customer often holds the best clue without knowing it. Test the guess against what they told you.',
          'Symptom: no air on the low speeds. Causes: anything from the fuse to the blower.'] } },
      { herring: 'Blower', voices: { Blower: 'fan' } }),

    // 5. Walk from the relay to the glass: the button light clears the fuse and the button.
    job('g2-defrost', [['Rear grid', 'dark'], ['Button light', 'steady']], { title: 'Rear defroster does nothing',
      story: 'The rear grid never clears the frost. The button light comes on when I press it. I think the defrost relay is bad.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Defrost fuse', [0]), p('switch', 2, 1, 'Defrost button', [1], { on: 1 }), p('meter', 3, 0, 'Button light', [2]),
        p('buffer', 3, 1, 'Defrost relay', [2]), p('wire', 4, 1, 'Grid wire', [4], { b: 1 }), p('wire', 5, 1, 'Feed tab', [5]), p('wire', 6, 1, 'Ground tab', [6]), p('load', 7, 1, 'Rear grid', [7])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'The battery feeds the defrost fuse and the defrost button. While it is on, the button lights its own lamp and drives the defrost relay, which sends full power to the grid. The grid wire runs inside the trim to the feed tab on one edge of the glass. The current crosses the grid lines and leaves through a second tab on the other edge to the body. The wire is inside the trim, so a meter on it costs an extra test.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Defrost fuse: protects the rear defroster.', 2: 'Defrost button: on the dash, pressed.', 3: 'Button light: the lamp in the button.',
          4: 'Defrost relay: switches the grid current, in the fuse box.', 5: 'Grid wire: relay to the hatch, inside the trim. Buried: testing it costs one extra test.',
          6: 'Feed tab: where the grid wire joins the glass.', 7: 'Ground tab: where the grid returns to the body, on the other edge of the glass.',
          8: 'Rear grid: the heater lines on the glass, warm when current flows.' },
        notes: ['Tip: walk the path in the order the current flows. The trouble sits between the last good reading and the first missing one.',
          'Symptom: button light on, glass cold. The light clears the fuse and the button.'] } },
      { herring: 'Defrost relay' }),

    // 6. The relay needs the feed and the command: read both, then follow its output to the horn.
    job('g2-horn', [['Horn', 'dark'], ['Brake lamps', 'steady']], { title: 'Horn is silent',
      story: 'The horn makes no sound at all when I press the pad. The brake lamps work. I think the horn button in the wheel is gone.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Horn fuse', [0]), p('meter', 2, 0, 'Brake lamps', [1]), p('switch', 1, 3, 'Horn button', [0], { on: 1 }),
        p('wire', 2, 3, 'Clock spring', [3], { b: 1 }), p('and', 3, 2, 'Horn relay', [1, 4]), p('wire', 4, 2, 'Horn wire', [5]), p('load', 5, 2, 'Horn', [6])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The battery feeds the horn fuse, which also feeds the brake lamps, and the horn button in the steering wheel. Pressing the button sends a command through the clock spring, a coiled ribbon in the steering column, to the horn relay. The relay runs the horn only when it has both the fused feed and the command. A wire carries the relay output to the horn behind the grille. The clock spring sits inside the column, so a meter on it costs an extra test.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Horn fuse: protects the horn and the brake lamps.', 2: 'Brake lamps: the stop lamps at the back, on the horn fuse.',
          3: 'Horn button: the pad on the steering wheel, held down.', 4: 'Clock spring: carries the button command through the turning column. Buried: testing it costs one extra test.',
          5: 'Horn relay: switches on only with both the fused feed and the command.', 6: 'Horn wire: relay to the horn, behind the bumper cover.', 7: 'Horn: sounds on what the relay gives it.' },
        notes: ['Tip: a relay needs two things to work. Read both inputs before you blame the relay or the part that feeds one of them.',
          'Symptom: no horn, brake lamps fine. Causes: anything from the button to the horn.'] } },
      { herring: 'Horn button' }),

    // 7. Read what reaches the motor before swapping it: the power stops in the hinge, outside the door.
    job('g2-window', [['Driver window', 'dark'], ['Passenger window', 'steady']], { title: 'Driver window will not move',
      story: 'The driver window will not go up or down from the driver door. The passenger window works from its own switch. The last shop says it needs a new window motor.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Window fuse', [0]), p('switch', 2, 0, 'Right switch', [1], { on: 1 }), p('load', 3, 0, 'Passenger window', [2]),
        p('switch', 2, 2, 'Master switch', [1], { on: 1 }), p('wire', 3, 2, 'Hinge wiring', [4], { b: 1 }), p('wire', 4, 2, 'Motor plug', [5]), p('load', 5, 2, 'Driver window', [6])],
      modules: [{ id: 'motor', name: 'Window motor', line: 'The motor plug and the motor, inside the driver door. Swapping it costs four tests.', parts: [6, 7] }],
      fault: [5, 'dead'],
      manual: {
        system: 'The battery feeds the window fuse. The right switch on the passenger door runs the passenger window. The master switch on the driver door sends power through a rubber sleeve, where the wires cross from the body into the door, to the window motor. The motor is a closed unit, but you can check the window itself (its port) without opening the door panel. The wires in the sleeve sit under the rubber, so a meter on them costs an extra test.',
        modules: { motor: 'Window motor: the motor plug and the motor. Test from outside: the driver window. Swap cost: four tests.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Window fuse: protects both windows.', 2: 'Right switch: the switch on the passenger door, held.',
          3: 'Passenger window: the glass in the passenger door.', 4: 'Master switch: the driver door switch for the driver window, held.',
          5: 'Hinge wiring: the wires in the rubber sleeve between the pillar and the door. Buried: testing it costs one extra test.',
          6: 'Motor plug: the plug at the motor, inside the door.', 7: 'Driver window: the glass in the driver door.' },
        notes: ['Tip: a window motor is an expensive swap. Read what reaches the motor first. If nothing arrives, the motor is not the problem.',
          'Symptom: driver window still, passenger window fine. The passenger window clears the fuse.'] } },
      { herring: 'Window motor', decoy: 'motor' }),

    // 8. A comeback: the bulbs are the victims. The ripple starts inside the alternator, behind the battery.
    job('g2-bulbs', [['Headlights', 'flickering'], ['Radio', 'flickering']], { title: 'Headlights keep burning out',
      story: 'The headlights shimmer when the engine runs, and the radio hums too. I have put new bulbs in both headlights twice this year. The parts store bulbs must be cheap.',
      parts: [p('supply', 0, 1, 'Stator'), p('wire', 1, 1, 'Rectifier', [0]), p('regulator', 2, 1, 'Regulator', [1]), p('wire', 3, 1, 'Charge cable', [2]),
        p('fuse', 4, 1, 'Fuse box', [3]), p('wire', 5, 0, 'Battery', [4]), p('meter', 6, 0, 'Volt gauge', [5]),
        p('switch', 5, 1, 'Light switch', [4], { on: 1 }), p('load', 6, 1, 'Headlights', [7]), p('wire', 5, 2, 'Radio feed', [4]), p('load', 6, 2, 'Radio', [9])],
      modules: [{ id: 'alt', name: 'Alternator', line: 'The alternator on the engine. Take off its rear cover to reach the parts inside.', parts: [0, 1, 2] }],
      fault: [2, 'noisy'], kills: [{ p: 8 }],
      manual: {
        system: 'The stator inside the alternator makes the charging current, and the electronics beside it turn that into a steady, smooth output. The charge cable carries it to the main fuse in the fuse box under the hood. From the fuse box, the battery, the light switch and the radio each take a branch of their own, and a volt gauge on the dash watches the battery. Each device shows what reaches it.',
        modules: { alt: 'Alternator: the stator, the rectifier and the regulator, behind the rear cover. Its output reaches the charge cable.' },
        parts: { 0: 'Stator: the windings that make the charging current.', 1: 'Rectifier: the diodes that make the stator current flow one way.', 2: 'Regulator: holds the alternator output at the charging voltage.',
          3: 'Charge cable: the heavy cable from the alternator to the fuse box.', 4: 'Fuse box: the main fuse under the hood, where the charge cable ends and the branches begin.',
          5: 'Battery: two years old, on a cable of its own from the fuse box.', 6: 'Volt gauge: the dash gauge that watches the battery.', 7: 'Light switch: the headlight switch, on.',
          8: 'Headlights: both low beams, with bulbs installed last week.', 9: 'Radio feed: the radio fuse and its wire.', 10: 'Radio: the sound from the speakers.' },
        notes: ['Tip: when the voltage is right and everything still shimmers, a quick reading tells you nothing. Watch the pattern, and find where smooth turns rough.',
          'Symptom: everything shimmering with the engine speed. Causes: anything they share, from the alternator to the fuse box.'] } },
      { herring: 'Headlights' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
