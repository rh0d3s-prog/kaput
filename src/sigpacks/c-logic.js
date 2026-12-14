/* Signal set: The logic bench (docs/design-systems.md, step 1; design sheet docs/shops/logic.md). Control logic as a
   technician meets it: start permits, two-way lights, door alarms, interlock chains, a changeover, a level control,
   voted probes, a two-hand control and a safety inspection, on the electric skin. It is the home of the gate family
   (LOGIC in src/signal.js): NAND, XOR, the selector, compare, the voter, wide AND gates and the input faults.
   Each job is { id, skin, says, rig, herring?, scene, move, grade, how }, as in src/sigpacks/6-electrical.js. A job
   turns on only what it uses: the input faults are in play on a plain AND or OR gate only where the job sets
   rig.modes3. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'lg-start': 'A small conveyor at the end of a packing line. It has a hinged guard over the belt and a green start button on a post beside it. This morning the operator closed the guard and pressed start, and nothing moved. The lamp that shows the guard is closed is lit. The lamp beside the start button has not come on all day.',
    'lg-drive': 'A machine room on the roof of a workshop, with an exhaust fan run from a drive in a steel cabinet. The fan stopped some time yesterday and nobody noticed until the paint shop began to smell. On the cabinet door two lamps are lit, one for main power and one for run. A technician worked inside the cabinet on Monday to tighten a cable fitting.',
    'lg-hall': 'A long hallway in an office, with a light that can be turned on from either end. The switch by the front door has been left on and the hall stays unlit. Nobody has tried the one by the back door, because the back office has been empty for a month. The lamp in the fixture was changed yesterday and it made no difference.',
    'lg-door': 'A walk-in cold room behind a restaurant kitchen, with an inner door and an outer door. A buzzer on the wall is there to sound whenever a door is left unlatched. Since last night it has not stopped, even with both doors pulled shut and latched. A small lamp over the inner door shows that it is latched. The cooks have taped a towel over the buzzer.',
    'lg-press': 'A stamping press in a small metal shop. Before the motor can run, four things have to be right: the guard down, oil pressure up, the die clamped and the key turned. This morning all four look right from the operator side and the motor does nothing. The lamp that shows the guard is down is lit. There is no lamp for the other three.',
    'lg-backup': 'A stairwell in a three-story office building, with an exit light over the door. It runs from the building supply, and from its own battery when the supply goes off. During the monthly test the caretaker switched the stairwell breaker off, and the exit light went out and stayed out. The charge gauge on the battery box reads normal. The battery was replaced in the spring.',
    'lg-probes': 'A dye bath in a textile plant, with three temperature probes in the same tank. The display shows whichever reading at least two of them agree on, so one bad probe cannot spoil a batch. The display reads normal and the batches are fine. For two days, though, the amber lamp that warns of a disagreement between the probes has been lit. The night shift wants to know if it can be left alone.',
    'lg-stairs': 'A staircase in a town house, with a light controlled from a switch downstairs and a switch upstairs. Changing either one is meant to change the light, whichever way the other is set. For a week it has done as it pleases, and the family has given up guessing which way to set them. Right now both are set to on and the light is lit. An electrician installed the unit in the ceiling last year.',
    'lg-level': 'A rinse tank on a plating line, kept full by a pump. A control compares the level in the tank with a fixed reference and runs the pump only while the tank is low. This morning the tank was found overflowing onto the floor with the pump still running. The water is plainly over the top mark. The operator has shut the supply valve by hand for now.',
    'lg-twohand': 'A small trimming press at a print shop. It has two buttons set wide apart, one for each hand, so the operator cannot reach under the blade while it comes down. A new operator noticed yesterday that the blade comes down with only the left one pressed. Right now the left one is held with a clamp and the right one is not touched, and the valve that drives the blade is open.',
    'lg-guard': 'The yearly safety check on a stamping press, before the insurance visit. Nobody has reported anything wrong, and the press has run every shift this month. The motor is supposed to run only with the guard down, the side door shut and the key turned. All three are in place now and the motor is running. The sheet for the check asks for each one to be proven, not assumed.'
  };
  var MOVES = { 'lg-start': 'free', 'lg-door': 'guess', 'lg-hall': 'flip', 'lg-drive': 'twoneeds', 'lg-backup': 'flip', 'lg-stairs': 'inputs', 'lg-twohand': 'inputs',
    'lg-level': 'walk', 'lg-probes': 'compare', 'lg-press': 'split', 'lg-guard': 'every' };
  var GRADES = { 'lg-start': 1, 'lg-door': 1, 'lg-hall': 2, 'lg-drive': 2, 'lg-backup': 2, 'lg-stairs': 2, 'lg-twohand': 3, 'lg-level': 3, 'lg-probes': 3,
    'lg-press': 3, 'lg-guard': 4 };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'lg-start': ['A permit needs every condition',
      'A start permit is an AND gate: the motor gets power only while every condition is true at once. Here there were two, the guard and the start signal. If either is missing the output is nothing, so a motor that does not run tells you only that at least one condition is missing.\n\n' +
      'The lamps did the first half of the work for free. The guard lamp was lit, so the guard side was fine. The start lamp was unlit, so the fault was on the start side, before the gate. One reading at the button showed the signal leaving it and not arriving at the gate.\n\n' +
      'With an AND, look at each input before you blame the gate. The gate is usually right.'],
    'lg-drive': ['A drive needs more than its signal',
      'A motor drive has one job, to turn its run signal into power for the motor. It needs three things to do it: the run signal, main power, and a go-ahead that says it is safe. Take any one away and the fan is still. From the fan alone you cannot tell which.\n\n' +
      'The two lamps cleared two of the three for free: main power was reaching the drive and so was the run signal. That left the go-ahead from the cabinet door. The door contact had been knocked out of line when the fitter worked in the cabinet, and it sent nothing with the door shut.\n\n' +
      'Before you blame an expensive part, check that it has everything it needs to work.'],
    'lg-hall': ['Either switch can light the hall',
      'An OR passes power when any one of its inputs has it. Two switches into an OR give a light that either end of the hall can turn on. It also means one side can cover for the other: with one side broken the light still works from the other end.\n\n' +
      'Turning on the back switch was the cheap test. The light came on, which proved the supply, the relay box and the lamp good in one step. Only the front side was left, and one reading split the switch from its wire.\n\n' +
      'When two paths feed one thing, use the good path to clear what they share.'],
    'lg-door': ['An alarm that sounds unless all is well',
      'A NAND is an AND turned upside down: it gives nothing only while every input has a signal, and a signal the rest of the time. That makes it a natural alarm. Both doors latched means quiet, anything else means noise, and a broken wire also means noise, which is the safe way to fail.\n\n' +
      'The buzzer was doing its job. It could not tell an unlatched door from a signal that never arrived. The lamp over the inner door cleared that side, so the readings went to the outer side: the outer door was latched, and its latch switch was sending nothing.\n\n' +
      'A fail-safe alarm that will not stop is often reporting a lost signal, not the thing it watches.'],
    'lg-press': ['Finding the one missing permit',
      'An interlock chain is one wide AND: guard, oil pressure, clamp and key all have to be true. When the motor will not run, one of them is not reaching the gate, and the gate cannot tell you which. Each input you prove good removes its sensor and its wire from the list.\n\n' +
      'The guard lamp cleared the first input for free. Reading the inputs at the gate, not at the sensors, tests the sensor and its wire together, so each reading proves two parts good or points to two. The clamp input was missing at the gate while the clamp sensor itself was sending.\n\n' +
      'Measure where the signals meet. It tests the most with each reading.'],
    'lg-backup': ['How a changeover picks its source',
      'A changeover relay passes one of two feeds, chosen by a third signal. Here a sensing circuit watches the building supply. While the supply is there the relay stays on it, and when the supply goes the sensing signal comes up and the relay moves over to the battery.\n\n' +
      'This kind of fault hides in normal use, because the light works every day from the building supply. Only the test, with the supply off, shows it. The battery read normal and the sensing signal was present, so the relay had what it needed and did not move over.\n\n' +
      'Backup systems fail quietly. Test them in the state they exist for.'],
    'lg-probes': ['Two out of three, and what it hides',
      'A voter takes three readings and passes on the middle one. If one probe fails, the other two outvote it and the display stays right. That is the point of the design, and it is also the catch: the first failure is invisible at the display.\n\n' +
      'The disagreement lamp is what makes the first failure visible. It compares the probes in pairs. With the display normal and the lamp lit, one probe had dropped out while the voter went on covering for it. Reading the three probes found the one that had gone quiet.\n\n' +
      'A system that survives one failure has to tell you when it has used that up. Until the probe is replaced, the next failure is not covered.'],
    'lg-stairs': ['How a two-way light is meant to work',
      'A stair light is an XOR: it is lit when exactly one of its two switches is on. Changing either switch changes the light, whatever the other is doing. Lit with both on, as it was here, is already wrong.\n\n' +
      'Several faults give that same picture, so the switches were used as test inputs. Changing the upstairs switch did nothing to the light, while its signal was arriving at the control box. The box was working from the downstairs switch alone.\n\n' +
      'When a part combines inputs, change one input at a time and see whether the output notices. An input the output never reacts to is the place to look.'],
    'lg-level': ['A control is only as good as its sensor',
      'A level control compares a measurement with a fixed reference and switches a pump on the difference. If the measurement reads low, the control does exactly what it was built to do with the wrong number: it keeps filling.\n\n' +
      'The pump and the control were the obvious suspects, and both were innocent. The tank was full, yet the level signal reaching the control was one step under the reference. Tracing that signal back toward the tank found where it first went low.\n\n' +
      'When a control acts wrongly, check what it is being told before you check the control.'],
    'lg-twohand': ['Why a two-hand control needs two signals',
      'A two-hand control is an AND of two buttons placed far apart. It only protects the operator if the two signals stay separate all the way into the gate. If they touch, each input sees the stronger of the two, and one button looks like both.\n\n' +
      'A gate that runs with one input could be ignoring the other input, or could be seeing both inputs joined. The test that tells them apart is the mirror image: press only the other button. A gate that ignores the right button stays off. A gate with joined inputs runs from either hand.\n\n' +
      'Test safety logic with every combination of its inputs, not only the one that was reported.'],
    'lg-guard': ['Proving an interlock, one condition at a time',
      'An interlock that works in normal use has proven nothing, because in normal use every condition is true. A gate that has stopped listening to one of its inputs behaves perfectly until the day that input matters.\n\n' +
      'The only proof is to remove each condition in turn and see the motor stop. Lifting the guard stopped it. Turning the key stopped it. Opening the side door did not, although the door switch was sending the right signal: the gate was working from the other two alone.\n\n' +
      'An inspection asks whether each protection still does its job. A machine that runs is not the answer to that question.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'electric'; var j = { id: id, skin: 'electric', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'logic', shop: 'logic', area: 'Machines and tech', title: 'The logic bench', blurb: 'Permits, alarms, changeovers and voted probes. Several inputs decide one output, so set the inputs up to make the fault show. Real safety circuits are tested by qualified people.', jobs: [

    // 1. AND, two inputs. The lamps split the two sides for free; one reading finishes it.
    job('lg-start', [['Motor', 'dark'], ['Start lamp', 'dark'], ['Guard lamp', 'steady']], { title: 'Conveyor will not start',
      story: 'The conveyor does nothing when I press start. The guard lamp is lit, the start lamp is not, and the motor is silent. The motor is old, so maybe it has finally gone.',
      parts: [p('supply', 0, 1, 'Control power'), p('switch', 1, 0, 'Guard switch', [0], { on: 1 }), p('switch', 1, 2, 'Start button', [0], { on: 1 }),
        p('wire', 2, 0, 'Guard wire', [1]), p('wire', 2, 2, 'Start wire', [2]), p('load', 3, 0, 'Guard lamp', [3]), p('and', 3, 1, 'Run permit', [3, 4]),
        p('load', 4, 1, 'Motor', [6]), p('load', 3, 2, 'Start lamp', [4])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'Control power feeds the guard switch and the start button. Each sends its signal down its own wire to the run permit, and each wire also lights a lamp. The run permit passes power to the motor only while both signals are present. Each lamp and the motor show what reaches them.',
        modules: {},
        parts: { 0: 'Control power: the supply for the control circuit.', 1: 'Guard switch: closed while the guard is down.', 2: 'Start button: the green button on the post, held in.',
          3: 'Guard wire: the wire from the guard switch to the permit.', 4: 'Start wire: the wire from the button to the permit.', 5: 'Guard lamp: lit by the guard signal.',
          6: 'Run permit: passes power on only with both signals present.', 7: 'Motor: the conveyor drive.', 8: 'Start lamp: lit by the start signal.' },
        notes: ['Tip: look at the lamps first. If one is lit, everything between the supply and that lamp is fine.',
          'Symptom: the motor silent with one lamp lit and one unlit. Causes: anything between the supply and the unlit lamp.'] } },
      { herring: 'Motor' }),

    // 2. NAND, the fail-safe alarm. The lamp clears the inner side; the alarm reports a lost signal, not an open door.
    job('lg-door', [['Buzzer', 'steady'], ['Inner lamp', 'steady']], { title: 'Cold room buzzer will not stop',
      story: 'The cold room buzzer has sounded since last night with both doors latched. The inner lamp is lit as usual. The buzzer must be faulty, it is the only thing making any noise.',
      parts: [p('supply', 0, 1, 'Control power'), p('switch', 1, 0, 'Inner latch', [0], { on: 1 }), p('switch', 1, 2, 'Outer latch', [0], { on: 1 }),
        p('wire', 2, 0, 'Inner wire', [1]), p('wire', 2, 2, 'Outer wire', [2]), p('load', 3, 0, 'Inner lamp', [3]), p('nand', 3, 1, 'Door logic', [3, 4]),
        p('load', 4, 1, 'Buzzer', [6])],
      modules: [], fault: [2, 'dead'],
      manual: {
        system: 'Control power feeds a latch switch on each door. Each sends its signal down its own wire to the door logic, and the inner wire also lights a lamp. The door logic gives nothing only while both signals are present, and powers the buzzer the rest of the time. The lamp and the buzzer show what reaches them.',
        modules: {},
        parts: { 0: 'Control power: the supply for the alarm circuit.', 1: 'Inner latch: closed while the inner door is latched.', 2: 'Outer latch: closed while the outer door is latched.',
          3: 'Inner wire: the wire from the inner latch to the logic.', 4: 'Outer wire: the wire from the outer latch to the logic.', 5: 'Inner lamp: lit by the inner latch signal.',
          6: 'Door logic: gives nothing only while both latch signals are present.', 7: 'Buzzer: sounds when the logic gives it power.' },
        notes: ['Tip: an alarm built to sound unless all is well also sounds when a signal goes missing on the way.',
          'Symptom: the buzzer sounding with both doors latched. Causes: a latch signal that does not arrive, or the logic itself.'] } },
      { herring: 'Buzzer' }),

    // 3. A drive with supports (SUPPORTS in src/signal.js): it needs its run signal, power and an enable. Two lamps clear two of the three.
    job('lg-drive', [['Fan', 'dark'], ['Main lamp', 'steady'], ['Run lamp', 'steady']], { title: 'Fan drive will not run',
      story: 'The exhaust fan will not run. The main lamp and the run lamp on the panel are both lit, and the fan does not turn. The drive is the expensive part, so I hope it is not that.',
      parts: [p('supply', 0, 0, 'Main power'), p('supply', 0, 2, 'Control power'), p('switch', 1, 0, 'Disconnect', [0], { on: 1 }), p('switch', 1, 1, 'Door contact', [1], { on: 1 }),
        p('switch', 1, 2, 'Run switch', [1], { on: 1 }), p('load', 2, 0, 'Main lamp', [2]), p('wire', 2, 1, 'Permit wire', [3]), p('load', 2, 2, 'Run lamp', [4]),
        p('buffer', 3, 1, 'Drive', [4, 2, 6], { u: ['power', 'enable'] }), p('load', 4, 1, 'Fan', [8])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'The drive turns the fan when the run switch asks. To work it also needs main power through the disconnect, and a go-ahead from the contact on the cabinet door, which comes down its own wire. A lamp shows the power after the disconnect and another shows the run signal. The fan shows what reaches it.',
        modules: {},
        parts: { 0: 'Main power: the power feed for the drive.', 1: 'Control power: the supply for the control signals.', 2: 'Disconnect: the main switch on the cabinet, on.',
          3: 'Door contact: closed while the cabinet door is shut.', 4: 'Run switch: the run switch on the panel, on.', 5: 'Main lamp: lit by the power after the disconnect.',
          6: 'Permit wire: the wire that carries the go-ahead from the door contact to the drive.', 7: 'Run lamp: lit by the run signal.', 8: 'Drive: runs the fan from the run signal, given power and a go-ahead.',
          9: 'Fan: the exhaust fan.' },
        notes: ['Tip: a part that needs several things to work stops when any one is missing. Find which one before you blame the part.',
          'Symptom: the fan still with both lamps lit. Causes: the go-ahead, the drive, or the fan.'] } },
      { herring: 'Drive' }),
    // 4. OR. Turning on the other switch clears everything the two sides share.
    job('lg-hall', [['Hall light', 'dark']], { title: 'Hall light stays off',
      story: 'The hall light will not come on from the front door. I put a new lamp in it yesterday and nothing changed. Nobody has used the far end of the hall in weeks.',
      parts: [p('supply', 0, 1, 'Panel'), p('switch', 1, 0, 'Front switch', [0], { on: 1 }), p('switch', 1, 2, 'Back switch', [0], { on: 0 }),
        p('wire', 2, 0, 'Front wire', [1]), p('wire', 2, 2, 'Back wire', [2]), p('or', 3, 1, 'Either relay', [3, 4]), p('load', 4, 1, 'Hall light', [5])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'The panel feeds a switch at each end of the hall. Each switch sends its signal down its own wire to a relay box in the ceiling. The relay passes power to the light while either switch is on, so the light goes off only with both off. The light shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the supply for the hall circuit.', 1: 'Front switch: the switch by the front door, on.', 2: 'Back switch: the switch by the back door, off.',
          3: 'Front wire: the wire from the front switch to the relay box.', 4: 'Back wire: the wire from the back switch to the relay box.',
          5: 'Either relay: passes power on when either signal is present.', 6: 'Hall light: the fixture in the middle of the hall.' },
        notes: ['Tip: when two paths feed one thing, try the other path. If it works, everything they share is fine.',
          'Symptom: the light off from one end. Causes: that end, or anything the two ends share.'] } },
      { herring: 'Hall light' }),

    // 5. The selector. The fault hides in normal use and shows only with the supply off, which is how the job starts.
    job('lg-backup', [['Exit light', 'dark'], ['Charge gauge', 'steady']], { title: 'Exit light fails its test',
      story: 'In the monthly test I switched the stairwell breaker off and the exit light went out. It is meant to stay lit from its battery. The charge gauge reads normal, but the battery is the only part I know of in there.',
      parts: [p('supply', 0, 0, 'Building supply'), p('supply', 0, 2, 'Battery'), p('switch', 1, 0, 'Breaker', [0], { on: 0 }), p('fuse', 1, 2, 'Battery fuse', [1]),
        p('not', 2, 1, 'Supply sense', [2]), p('meter', 2, 2, 'Charge gauge', [3]), p('sel', 3, 1, 'Changeover', [2, 3, 4]), p('load', 4, 1, 'Exit light', [6])],
      modules: [], fault: [6, 'deaf3'],
      manual: {
        system: 'The exit light has two feeds: the building supply through the stairwell breaker, and a battery through its fuse. A sensing circuit watches the building feed and gives a signal when that feed is absent. A relay passes the building feed while the sensing signal is absent, and the battery feed while it is present. The gauge shows the battery feed and the light shows what reaches it.',
        modules: {},
        parts: { 0: 'Building supply: the normal feed.', 1: 'Battery: the backup feed, replaced in the spring.', 2: 'Breaker: the stairwell breaker, off for the test.',
          3: 'Battery fuse: protects the battery feed.', 4: 'Supply sense: gives a signal while the building feed is absent.', 5: 'Charge gauge: shows the battery feed.',
          6: 'Changeover: passes the building feed, or the battery feed while the sensing signal is present.', 7: 'Exit light: the light over the stairwell door.' },
        notes: ['Tip: a backup only shows its faults in the state it exists for. Test it there.',
          'Symptom: the light out with the building feed off. Causes: the battery side, the sensing, or the part that chooses between the feeds.'] } },
      { herring: 'Battery' }),

    // 6. XOR with an ignored input. The switches are the test inputs: change one at a time.
    job('lg-stairs', [['Stair light', 'steady']], { title: 'Stair light has a mind of its own',
      story: 'The stair light has stopped obeying its switches properly. Both switches are on at the moment and the stair light is lit. I think the upper switch is worn out, it is the one everybody uses.',
      parts: [p('supply', 0, 1, 'Panel'), p('switch', 1, 0, 'Lower switch', [0], { on: 1 }), p('switch', 1, 2, 'Upper switch', [0], { on: 1 }),
        p('xor', 2, 1, 'Control box', [1, 2]), p('wire', 3, 1, 'Light feed', [3]), p('load', 4, 1, 'Stair light', [4])],
      modules: [], fault: [3, 'deaf2'],
      manual: {
        system: 'The panel feeds a switch at the foot of the stairs and one at the top. Both signals go to a unit in the ceiling, which gives power to the light while exactly one of the two signals is present, so changing either switch changes the light. The light shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the supply for the stair circuit.', 1: 'Lower switch: the switch at the foot of the stairs.', 2: 'Upper switch: the switch at the top of the stairs.',
          3: 'Control box: gives power while exactly one of the two signals is present.', 4: 'Light feed: the wire from the box to the fixture.', 5: 'Stair light: the fixture over the stairs.' },
        notes: ['Tip: change one input at a time and watch the output. An input the output never reacts to is where to look.',
          'Symptom: a two-way light that does not follow both switches. Causes: either switch, or the box that combines them.'] } },
      { herring: 'Upper switch' }),

    // 7. Bridged inputs on a two-input AND (rig.modes3 turns the input faults on). The mirror-image test tells them apart.
    job('lg-twohand', [['Blade valve', 'steady']], { title: 'Press runs with one hand',
      story: 'The trimming press comes down with only the left button pressed. The left one is clamped down now, the right one is not touched, and the blade valve is open. The right button must be jammed on.',
      parts: [p('supply', 0, 1, 'Control power'), p('switch', 1, 0, 'Left button', [0], { on: 1 }), p('switch', 1, 2, 'Right button', [0], { on: 0 }),
        p('and', 2, 1, 'Two-hand relay', [1, 2]), p('wire', 3, 1, 'Valve wire', [3]), p('load', 4, 1, 'Blade valve', [4])],
      modules: [], modes3: 1, fault: [3, 'bridge'],
      manual: {
        system: 'Control power feeds a button for each hand. Both signals go to one safety unit, which passes power down a wire to the blade valve only while both are present. The valve shows what reaches it.',
        modules: {},
        parts: { 0: 'Control power: the supply for the control circuit.', 1: 'Left button: the left-hand button, clamped down for the test.', 2: 'Right button: the right-hand button, not pressed.',
          3: 'Two-hand relay: passes power on only with both signals present.', 4: 'Valve wire: the wire from the relay to the valve.', 5: 'Blade valve: opens to bring the blade down.' },
        notes: ['Tip: test logic with every combination of its inputs, not only the one that was reported.',
          'Symptom: the valve open with one button pressed. Causes: a button that sends when it is not pressed, or the part that combines the two.'] } },
      { herring: 'Right button' }),

    // 8. Compare, fed by a sensor that reads low. The control is right about a wrong number.
    job('lg-level', [['Fill pump', 'steady']], { title: 'Rinse tank overflows',
      story: 'The rinse tank overflowed this morning with the fill pump still running. The water is over the top mark. I would swap the level control, it is the brain of the thing.',
      parts: [p('supply', 0, 0, 'Reference'), p('supply', 0, 2, 'Sensor supply'), p('switch', 1, 0, 'Control switch', [0], { on: 1 }), p('switch', 1, 2, 'Float', [1], { on: 1 }),
        p('sensor', 2, 2, 'Level sensor', [3]), p('wire', 3, 2, 'Sensor wire', [4]), p('cmp', 4, 1, 'Level control', [2, 5]), p('load', 5, 1, 'Fill pump', [6])],
      modules: [], fault: [4, 'drift'],
      manual: {
        system: 'A fixed reference goes through the control switch to the level control. A float unit in the tank senses the water at the top mark and sends its reading down a second wire. The control runs the fill pump only while the reference is above the level reading. The pump shows what reaches it.',
        modules: {},
        parts: { 0: 'Reference: a fixed level for the control to work from.', 1: 'Sensor supply: the supply the float unit works from.', 2: 'Control switch: turns the reference to the control on and off.',
          3: 'Float: rides on the water, lifted while the tank is at the top mark.', 4: 'Level sensor: reports how much water it senses.', 5: 'Sensor wire: the wire from the sensor to the control.',
          6: 'Level control: gives power while the reference is above the level reading.', 7: 'Fill pump: fills the tank.' },
        notes: ['Tip: when a control acts wrongly, read what it is being told before you blame it.',
          'Symptom: the pump running with the tank full. Causes: a level reading that arrives low, a reference that arrives high, or the control.'] } },
      { herring: 'Level control' }),

    // 9. The voter. The display is right and the fault is still there: redundancy has been used up.
    job('lg-probes', [['Warning lamp', 'steady'], ['Display', 'steady']], { title: 'Probes disagree',
      story: 'The display on the dye bath reads normal and the batches are fine, but the amber warning lamp has been lit for two days. Can we leave it? The lamp itself has always been a bit temperamental.',
      parts: [p('supply', 0, 1, 'Dye bath'), p('switch', 1, 0, 'Probe A', [0], { on: 1 }), p('switch', 1, 1, 'Probe B', [0], { on: 1 }), p('switch', 1, 2, 'Probe C', [0], { on: 1 }),
        p('xor', 2, 0, 'A-B check', [1, 2]), p('vote', 2, 1, 'Voter', [1, 2, 3]), p('xor', 2, 2, 'B-C check', [2, 3]),
        p('or', 3, 0, 'Warning logic', [4, 6]), p('meter', 3, 1, 'Display', [5]), p('load', 4, 0, 'Warning lamp', [7])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'Three probes sit in the same bath and each sends its reading on. Each probe has a plug, so it can be taken out of the circuit and put back. The voter passes the middle of the three readings to the display, so one probe that disagrees is outvoted. Two checks each watch a pair of probes and give a signal when exactly one of the pair is sending. The warning logic lights the lamp when either check gives a signal.',
        modules: {},
        parts: { 0: 'Dye bath: what the probes measure.', 1: 'Probe A: the first probe, on its own plug.', 2: 'Probe B: the second probe, on its own plug.', 3: 'Probe C: the third probe, on its own plug.',
          4: 'A-B check: gives a signal when exactly one of probes A and B is sending.', 5: 'Voter: passes on the middle of the three readings.',
          6: 'B-C check: gives a signal when exactly one of probes B and C is sending.', 7: 'Warning logic: gives a signal when either check does.',
          8: 'Display: shows the voted reading.', 9: 'Warning lamp: the amber lamp on the panel.' },
        notes: ['Tip: where one of three can fail without changing the output, compare the three with each other.',
          'Symptom: the display normal with the warning lamp lit. Causes: a probe that has gone quiet, or the checking itself.'] } },
      { herring: 'Warning lamp' }),

    // 10. A four-input AND. Reading at the gate tests a sensor and its wire together.
    job('lg-press', [['Motor', 'dark'], ['Guard lamp', 'steady']], { title: 'Press will not run',
      story: 'The press motor will not run this morning. The guard is down and the guard lamp is lit, the oil is up, the die is clamped and the key is on. I think the key switch is worn: it feels loose.',
      parts: [p('supply', 0, 2, 'Control power'), p('switch', 1, 0, 'Guard', [0], { on: 1 }), p('switch', 1, 1, 'Oil pressure', [0], { on: 1 }),
        p('switch', 1, 3, 'Die clamp', [0], { on: 1 }), p('switch', 1, 4, 'Key switch', [0], { on: 1 }),
        p('wire', 2, 0, 'Guard wire', [1]), p('wire', 2, 1, 'Oil wire', [2]), p('wire', 2, 3, 'Clamp wire', [3]), p('wire', 2, 4, 'Key wire', [4]),
        p('and', 3, 2, 'Permit gate', [5, 6, 7, 8]), p('wire', 4, 2, 'Run wire', [9]), p('load', 5, 2, 'Motor', [10]), p('load', 3, 0, 'Guard lamp', [5])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'Control power feeds four sensors: the guard, the oil pressure, the die clamp and the key. Each sends its signal down its own wire to the permit gate, and the guard wire also lights a lamp. The gate passes power down the run wire to the motor only while all four signals are present. The lamp and the motor show what reaches them.',
        modules: {},
        parts: { 0: 'Control power: the supply for the control circuit.', 1: 'Guard: closed while the guard is down.', 2: 'Oil pressure: closed while the oil pressure is up.',
          3: 'Die clamp: closed while the die is clamped.', 4: 'Key switch: closed while the key is turned.', 5: 'Guard wire: the wire from the guard sensor to the gate.',
          6: 'Oil wire: the wire from the oil sensor to the gate.', 7: 'Clamp wire: the wire from the clamp sensor to the gate.', 8: 'Key wire: the wire from the key to the gate.',
          9: 'Permit gate: passes power on only with all four signals present.', 10: 'Run wire: the wire from the gate to the motor.', 11: 'Motor: the press drive.',
          12: 'Guard lamp: lit by the guard signal.' },
        notes: ['Tip: a reading where a wire arrives tests the wire and the sensor behind it in one step.',
          'Symptom: the motor silent with every condition set. Causes: a signal that does not reach the gate, the gate, or what follows it.'] } },
      { herring: 'Key switch' }),

    // 11. An inspection: nothing reported. A three-input AND that no longer listens to one input runs perfectly in normal use.
    job('lg-guard', [['Motor', 'steady']], { title: 'Yearly safety check',
      story: 'This is the yearly safety check on the press. Nothing has been reported and the motor is running now, with the guard down, the side door shut and the key turned. Please prove each one or sign it off.',
      parts: [p('supply', 0, 1, 'Control power'), p('switch', 1, 0, 'Guard', [0], { on: 1 }), p('switch', 1, 1, 'Side door', [0], { on: 1 }), p('switch', 1, 2, 'Key switch', [0], { on: 1 }),
        p('and', 2, 1, 'Interlock', [1, 2, 3]), p('load', 3, 1, 'Motor', [4])],
      modules: [], inspect: 1, fault: [4, 'deaf2'],
      manual: {
        system: 'Control power feeds three sensors: the guard, the side door and the key. All three signals go to one safety unit, which passes power to the motor only while every one of them is present. The motor shows what reaches it.',
        modules: {},
        parts: { 0: 'Control power: the supply for the control circuit.', 1: 'Guard: closed while the guard is down.', 2: 'Side door: closed while the side door is shut.',
          3: 'Key switch: closed while the key is turned.', 4: 'Interlock: passes power on only with all three signals present.', 5: 'Motor: the press drive.' },
        notes: ['Tip: a protection that works in normal use has proven nothing. Remove each condition in turn and watch the result.',
          'Check: with all three conditions set the motor runs. With any one removed it stops.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
