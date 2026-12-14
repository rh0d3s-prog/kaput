/* Signal set: the Academy. Fourteen short lessons on the signal engine, one idea each, in the order of
   docs/release-plan.md section 1. Six of them are the old Bench basics jobs (lessons 2, 5, 7 to 10); their old ids
   are kept as `alias`, so progress saved under b-meter and the rest still counts (src/ext/tutor.js reads both).
   Each job is { id, skin, says, rig, scene, move, alias?, idea, note: { h, b }, guide, call? }:
     says   what the story claims about the free readings at the start ([part name, 'dark' | 'dim' | 'flickering' |
            'steady']); test/test-academy.js checks every claim against the engine.
     idea   the lesson's idea in a few words, for its tile.
     note   the field note: the idea stated plainly. It is collected in Learn > Field notes once the lesson is done.
     guide  what the first play points at: [{ s: 'p3' or 'm0', k: 'look' | 'meter' | 'scope' | 'flip' | 'open',
            why, go? }]. why is said while pointing at the part or module, go while pointing at the button for k.
            The guide never points at a fix and never says what is wrong.
     call   1 turns Call your shot on for the lesson.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  // Every lesson is a guided tutorial on a small bench: grade 1, Trainee (docs/plan-shops.md section 3).
  function job(id, o, rig) {
    rig.skin = 'electric';
    var j = { id: id, skin: 'electric', says: o.says, rig: rig, scene: o.scene, move: o.move, grade: 1, idea: o.idea, note: o.note, guide: o.guide };
    if (o.alias) j.alias = o.alias;
    if (o.call) j.call = 1;
    if (o.herring) j.herring = o.herring;
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the lesson is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    L01: ['Why one lamp out says so much',
      'Two lamps on one fuse share everything up to the point where the wiring splits. The supply pushes current through the fuse, and from there each lamp has its own cord. A lamp lights only when current can flow all the way through it and back.\n\n' +
      'The left cord had a break inside it, so no current reached the left lamp at all. The right lamp glowing and the gauge reading normal prove the supply and the fuse are fine, because both lamps depend on them. A real electrician uses that first: everything a working neighbor shares is ruled out before any tool comes out. Then they check the bulb by swapping it with the good side, and test the cord for a break with the power off.\n\n' +
      'Cords usually break where they bend most: at the plug and where they enter the lamp. Unplug a lamp before you flex or open its cord.'],
    L02: ['How to tell a tired battery from a bad cord',
      'A battery pushes current through the cord to the lamp and back. The cord should pass the full push along, and the lamp turns it into light. A lamp is a rough gauge: it is bright at full voltage and fades as the voltage falls.\n\n' +
      'This battery was low, so it put out less than its normal voltage. The cord passed on exactly what it got, and the lamp glowed dim. To tell a tired battery from a bad cord, a technician measures at the battery first. If the battery itself reads low, the cord and the lamp are only showing what they were given.\n\n' +
      'Measure a battery while it is doing its work. A weak battery can read nearly normal with nothing connected and then sag as soon as it has to light something.'],
    L03: ['Why you test in the middle of a long run',
      'A garden run is one path. Power leaves the house, passes through every plug-in link along the fence, and reaches the lamp at the far end. Each link passes on whatever it gets, so a single broken link cuts off everything after it.\n\n' +
      'Link E had lost its connection, so the lamp got nothing even though links A to D were fine. With six links in a row, walking them one by one from the house can take six tests. Testing in the middle splits the run in half: power there means the problem is further out, and no power means it is nearer the house. Each test rules out half of what is left, and three tests find any one of eight places.\n\n' +
      'Outdoor connections fail far more often than cable does, because water gets in and corrodes the contacts. Real outdoor joints belong in sealed, weatherproof boxes.'],
    L04: ['What a regulator does',
      'Electronics such as a display need one exact, steady voltage. The supply feeds a fuse, and the fuse feeds a regulator. The regulator takes whatever power comes in, high or low, and puts out that one voltage, so the display gets the same clean voltage every time.\n\n' +
      'Here the regulator had died: power reached its input, and nothing came out. The volt gauge read normal because it sits before the regulator. A technician measures both sides of the part. Good in and nothing out puts the fault in the regulator. Had the reading before the regulator been pulled low as well, that would have been a different failure of the same part, one that drags its own feed down. The repair ticket has to say which one it was.\n\n' +
      'Writing down how a part failed, not only which part, matters. It tells the next person whether to look for a cause, such as heat or too much load, or treat it as plain wear.'],
    L05: ['Why a loose contact flickers',
      'Wall power reaches the work light through a fuse and a switch. Every joint along the way has to press metal firmly against metal so current can cross it without a gap.\n\n' +
      'The fuse sat loosely in its clips, so it kept losing contact for a moment and finding it again. Each break is a gap in the power, and the light flickers. Shaking the bench moves the fuse, which is why footsteps made it worse. The panel gauge is before the fuse, so it stays steady. A meter shows an average and can read normal at the faulty point. A scope shows the gaps. An electrician also looks for heat or discoloring on the clips, because a loose contact sparks and warms up.\n\n' +
      'House voltage can kill. Turn off the breaker before you touch a fuse holder, and replace clips that have lost their spring.'],
    L06: ['How to test a part that is switched off',
      'One supply feeds the main fuse, and after it the circuit splits into two branches: one through the lamp fuse to the lamp, one through the fan switch to the fan. Anything before the split affects both branches. Anything after it affects only its own branch.\n\n' +
      'The main fuse was making poor contact, so the power after it kept dropping out. The lamp flickered, and the fan would have stuttered too, but it was switched off and showed nothing. Turning the fan on is a test in itself: if the fan stutters too, the fault is in what they share, and the lamp fuse is fine. A fan that runs smoothly would have pointed at the lamp branch instead.\n\n' +
      'A part that is off tells you nothing. Switching a neighbor on, briefly and safely, is often the cheapest test there is.'],
    L07: ['How a sealed controller is tested',
      'A power pack takes the supply, fuses it and lights a power light to show it is live. The controller takes that power, and a driver inside it switches full power out to the fan through the output wire. In real fans the driver is usually a transistor or relay that turns a small control signal into the full current a motor needs.\n\n' +
      'The driver had failed, so nothing left the controller even though power arrived. The green light proves only that the power pack is putting power out. It says nothing about the controller. A technician reads the terminals where wires leave each box: power out of the pack and nothing out of the controller puts the fault inside the controller, with no cover removed.\n\n' +
      'Read a sealed box at its terminals before you open it. Opening covers takes time and, on equipment that plugs in, exposes live parts.'],
    L08: ['Why a regulated display can hide low power',
      'The battery feeds a strap and then the main wire, and the main wire splits. One branch goes through a regulator to the display. The other runs straight to the pump. The regulator holds the display at its exact voltage across a wide range of input. The pump gets whatever arrives.\n\n' +
      'The main wire had a high resistance, perhaps corrosion or damaged strands, so voltage was lost along it. The regulator made up the difference, so the display stayed bright and crisp. The pump has no such help, so it slowed down. That is why a working display does not prove the power is fine. A technician measures at the battery and at the far end of the main wire while the pump runs. A big difference between the two points is a voltage drop in that wire.\n\n' +
      'Motors and lamps show low voltage. Regulated electronics hide it until it is very low.'],
    L09: ['Why a switched-off appliance can still drain a line',
      'The supply feeds one shared line. The lamp is wired straight to it. The heater and fan cords are wired to it too, each with its own switch. A switch only stops what comes after it. The cord between the feed and the switch is live all the time.\n\n' +
      'The heater cord was shorted before its switch. Its two conductors were touching through damaged insulation, not solidly enough to blow a fuse, so current flowed through the fault instead of through the heater. That heavy current dragged the shared line down, and the lamp dimmed. Turning the heater off did nothing, because the fault sits on the live side of the switch. A real electrician unplugs or disconnects one branch at a time and watches the lamp come back.\n\n' +
      'A cord or plug that feels warm while its appliance is off is a fire risk. Unplug it and replace it, and do not tape over damaged insulation.'],
    L10: ['How an amplifier passes a signal along',
      'Power comes in on the cable, lights the pilot lamp and feeds the amp board. On the board the sound signal flows in stages: the preamp makes the small signal strong enough to use, and a jumper carries it across the board. The power amp boosts it enough to move the speaker cone.\n\n' +
      'The jumper had lost its connection, so the signal never reached the power amp, and the speaker stayed silent. The pilot lamp proves only that power arrived. A technician traces the signal stage by stage: present after the preamp, missing at the power amp, and the gap lies between them. Swapping the whole board would fix it too, but it costs a board to replace one small link.\n\n' +
      'Swapping whole modules is fast, but you learn nothing, and the old board often has nothing wrong with it except one cheap part.'],
    L11: ['Why you measure before you buy',
      'The supply feeds the pump through a fuse, the pump driver and the pump wire. A fuse is a deliberate weak point: a thin link that melts if too much current flows, so a fault burns out the fuse instead of the wiring.\n\n' +
      'The fuse had blown, so nothing went further and the pump sat silent. The owner blamed the expensive driver, but a dead driver and a blown fuse look the same from the pond. A technician measures before buying anything. No power arriving at the driver means the driver is not to blame, without a cent spent on parts, and the trouble is then nearer the supply, where the fuse is the usual place to look.\n\n' +
      'A fuse blows for a reason. If a new one blows again, look for what is drawing too much current after the fuse before you put in a third. Never put in a bigger fuse than the circuit is rated for.'],
    L12: ['Why a bulb dies again and again',
      'The battery feeds a regulator, which holds the lamp wire at one steady, normal voltage. The lamp wire carries that to the lamp. A bulb is built for that voltage: at the right level its filament glows hot and lasts for a long time.\n\n' +
      'The regulator no longer held the voltage down and let too much through. The filament ran hotter, glared, and burned out early. A new bulb only burned out again. Bulb life falls steeply with overvoltage: running a filament bulb a few percent too high can cut its life roughly in half. A technician measures the lamp wire before putting in another bulb. A reading well above normal shows that the bulb is fine and the trouble comes before it.\n\n' +
      'When a part fails the same way twice, the part is not the trouble. Find what is doing it before you replace it again.'],
    L13: ['How an inspection is different from a repair',
      'The supply feeds the volt gauge and the fuse. The fuse feeds the fan switch, and the switch feeds the fan. In a repair someone tells you what is wrong. In an inspection nobody does, and the job is to prove every function works, or find the one that does not.\n\n' +
      'With the fan switched off, the fan shows nothing, healthy or not, and a normal volt gauge proves only the supply. A real inspector switches each function on and watches it work: here, the fan turning. A check that never turns the fan on has not checked the fan. When every function has been seen working, signing it off as sound is the right answer.\n\n' +
      'Sometimes nothing is wrong. An inspector who always finds a fault is guessing, and a sign-off is only worth something when every function was tested.'],
    L14: ['Why you predict a reading before you take it',
      'The supply feeds the cord, then a fuse, then the wire to the lamp. In a working circuit each part passes on nearly the full voltage, so the reading at every point should be about the same as at the supply.\n\n' +
      'The cord had developed a high resistance, perhaps broken strands inside the insulation, so it lost voltage and the lamp glowed dim. Everything after the cord read low, and everything before it read normal. A technician who says what a working circuit should show before each reading spots the first point that disagrees. The fault sits between the last good reading and the first bad one.\n\n' +
      'A lamp cord that is damaged inside can also run warm where the strands are broken. Replace cords that flicker when moved or feel warm.']
  };

  SC.addSet({ id: 'academy', title: 'Academy', blurb: 'Fourteen short jobs on the bench. Each one teaches one idea and adds a field note.', jobs: [

    // 1. Free readings: a lamp that works clears everything feeding it.
    job('L01', { says: [['Left lamp', 'dark'], ['Right lamp', 'steady'], ['Volt gauge', 'steady']], move: 'free', idea: 'Read before you test',
      scene: 'Two reading lamps hang over the bench, fed from the same fuse. The left one is dark and the right one glows as it always does. The volt gauge on the fuse panel sits where it always sits. Before you touch a tool, look at what is already lit.',
      note: { h: 'Read before you test', b: 'Every lamp and gauge is a free reading. One that works proves that everything feeding it is fine, so read all of them before you spend a test.' },
      guide: [{ s: 'p6', k: 'look', why: 'The right lamp is lit. So the supply and the fuse that feed it are working, and reading it cost nothing.' },
        { s: 'p3', k: 'meter', why: 'Only the left side is still in doubt. Test the cord before you fix anything.', go: 'Measure it with the meter. One test.' }] },
    { title: 'One lamp out',
      story: 'The left lamp is dark. The right lamp and the volt gauge look normal.',
      parts: [p('supply', 0, 1, 'Supply'), p('fuse', 1, 1, 'Fuse', [0]), p('meter', 2, 0, 'Volt gauge', [1]), p('wire', 2, 1, 'Left cord', [1]), p('wire', 2, 2, 'Right cord', [1]),
        p('load', 3, 1, 'Left lamp', [3]), p('load', 3, 2, 'Right lamp', [4])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'A supply feeds one fuse. The fuse feeds the volt gauge and two cords, one to each lamp. Each lamp shows roughly what reaches it. You can read every lamp and gauge for free.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Fuse: passes on what it gets.', 2: 'Volt gauge: gauge on the fuse output.', 3: 'Left cord: carries the fuse output to the left lamp.',
          4: 'Right cord: carries the fuse output to the right lamp.', 5: 'Left lamp: bright at normal voltage.', 6: 'Right lamp: bright at normal voltage.' },
        notes: ['Tip: a lamp that works proves that everything feeding it is fine. Read every lamp and gauge before you spend a test.',
          'Symptom: one lamp of two is dark. Look only at the parts that feed that lamp and not the other.'] } }),

    // 2. The meter: the lamp only says "dim". The meter says where the level drops. (Bench basics: b-meter)
    job('L02', { alias: 'b-meter', says: [['Lamp', 'dim']], move: 'walk', idea: 'The meter',
      scene: 'A plain desk lamp sits in front of you, switched on and giving off a faint yellow light. Nothing else is connected to it. There are only three parts on the bench, and the light alone does not say which of them is letting it down.',
      note: { h: 'The meter', b: 'A lamp says roughly what reaches it, not where it changed. The meter reads the level, how much there is, at one point for one test. Compare it with the test point table in the manual, which lists what a working system reads at each point.' },
      guide: [{ s: 'p0', k: 'meter', why: 'The lamp says dim, not where the level drops. Start at the source.', go: 'Measure it with the meter. One test.' }] },
    { title: 'Dim bench lamp',
      story: 'The bench lamp comes on, but it is dim. I have not changed anything.',
      parts: [p('supply', 0, 0, 'Battery'), p('wire', 1, 0, 'Cord', [0]), p('load', 2, 0, 'Lamp', [1])],
      modules: [], fault: [0, 'weak'],
      manual: {
        system: 'A battery feeds a lamp through a cord. The battery should put out normal, steady voltage. The cord passes it on unchanged. The lamp shows what reaches it, but only roughly.',
        modules: {},
        parts: { 0: 'Battery: puts out normal, steady voltage.', 1: 'Cord: passes on exactly what it gets.', 2: 'Lamp: bright at normal voltage, dim at low voltage, dark with none.' },
        notes: ['Tip: a lamp tells you roughly what reaches it, not where it changed. The meter reads the level at any point you touch, for one test each.',
          'Symptom: the lamp is dim. Measure along the path until the reading changes.'] } }),

    // 3. Half-split: measure the middle of a long chain.
    job('L03', { says: [['Lamp', 'dark']], move: 'split', idea: 'Half-split',
      scene: 'A garden lamp sits at the end of a long run of cable, joined by six plug-in links along the fence. It is dark. Each link has a test point you can reach without digging anything up. Walking every link from the house would take a while.',
      note: { h: 'Split the problem in half', b: 'In a long chain, measure the middle. Whatever it reads, about half the parts are ruled out. Walking from one end costs a test for every part.' },
      guide: [{ s: 'p3', k: 'meter', why: 'The supply, any of six links or the lamp could explain a dark lamp. Walking the links one by one could cost six tests. This link sits near the middle.', go: 'Measure here. If it reads right, the trouble is after it; if not, it is here or before it. Either way, half the parts are ruled out.' }] },
    { title: 'Dark garden lamp',
      story: 'The lamp at the far end of the garden run is dark. Nothing else is on that run.',
      parts: [p('supply', 0, 0, 'Supply'), p('fuse', 1, 0, 'Link A', [0]), p('fuse', 2, 0, 'Link B', [1]), p('fuse', 3, 0, 'Link C', [2]), p('fuse', 4, 0, 'Link D', [3]),
        p('fuse', 5, 0, 'Link E', [4]), p('fuse', 6, 0, 'Link F', [5]), p('load', 7, 0, 'Lamp', [6])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'A supply at the house feeds a run of six plug-in links, A to F, and the lamp at the far end. Each link passes on what it gets. The lamp shows what reaches it. Every link has a test point for the meter.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Link A: plug-in joint. Passes on what it gets.', 2: 'Link B: plug-in joint. Passes on what it gets.', 3: 'Link C: plug-in joint. Passes on what it gets.',
          4: 'Link D: plug-in joint. Passes on what it gets.', 5: 'Link E: plug-in joint. Passes on what it gets.', 6: 'Link F: plug-in joint. Passes on what it gets.',
          7: 'Lamp: bright at normal voltage.' },
        notes: ['Tip: in a long chain, measure in the middle. Whatever it reads, half the parts are ruled out, and the next reading halves the rest.',
          'Symptom: the lamp at the end of a chain is dark. Any link, the supply or the lamp itself could be the cause.'] } }),

    // 4. Name the fault: the fix says what is wrong as well as where.
    job('L04', { says: [['Display', 'dark'], ['Volt gauge', 'steady']], move: 'walk', idea: 'Name the fault',
      scene: 'A bench power display has gone blank. The volt gauge beside it reads as it always does, so power is reaching the panel. The repair ticket needs two things written on it: which part you replace, and what was wrong with it. Get the second one wrong and the ticket is wrong too.',
      note: { h: 'Name the fault', b: 'A fix names the part and what is wrong with it. The right part with the wrong fault is a wrong diagnosis, so read enough to know how it went wrong, not only where.' },
      guide: [{ s: 'p2', k: 'meter', why: 'A blank display can come from more than one part, in more than one way. Start with what feeds it.', go: 'Measure the fuse output.' },
        { s: 'p3', k: 'meter', why: 'Now the next point along.', go: 'Measure it. Then compare both readings with the test point table before you name anything.' }] },
    { title: 'Blank display',
      story: 'The display is blank. The volt gauge reads normal.',
      parts: [p('supply', 0, 0, 'Supply'), p('meter', 1, 1, 'Volt gauge', [0]), p('fuse', 1, 0, 'Fuse', [0]), p('regulator', 2, 0, 'Regulator', [2]), p('load', 3, 0, 'Display', [3])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'The supply feeds the volt gauge and, through a fuse, the regulator. The regulator gives the display normal voltage whatever comes in. The display shows what reaches it. A part can go wrong in more than one way, and each way leaves different readings behind.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Volt gauge: gauge on the supply.', 2: 'Fuse: passes on what it gets.', 3: 'Regulator: puts out normal voltage whatever comes in.',
          4: 'Display: needs normal voltage.' },
        notes: ['Tip: the fix asks what is wrong as well as where. Two ways of going wrong can look the same at the display and read differently on the meter.',
          'Symptom: the display is blank and the volt gauge is normal. The gauge sits on the supply, so it proves only the supply.'] } }),

    // 5. The scope: a flicker at a normal level. Every meter reading is normal; only the pattern tells. (b-scope)
    job('L05', { alias: 'b-scope', says: [['Work light', 'flickering'], ['Volt gauge', 'steady']], move: 'shape', idea: 'The scope',
      scene: 'A clamp-on work light hangs over the bench. It is as bright as it should be, but it flutters, like a candle in a draft, and the flutter gets worse when someone walks past and the bench shakes. The volt gauge on the panel sits rock steady.',
      note: { h: 'Level and pattern', b: 'A level can look fine while the pattern is wrong. The meter reads only how much. The scope costs two and shows the pattern: steady, pulsing, dropping out and so on.' },
      guide: [{ s: 'p2', k: 'scope', why: 'The level is fine everywhere, so the meter cannot tell these parts apart.', go: 'Use the scope here. It costs two and shows the pattern.' }] },
    { title: 'Flickering work light',
      story: 'The work light flickers. The volt gauge on the panel reads normal and steady.',
      parts: [p('supply', 0, 0, 'Wall power'), p('meter', 1, 1, 'Volt gauge', [0]), p('fuse', 1, 0, 'Fuse', [0]), p('switch', 2, 0, 'Switch', [2], { on: 1 }),
        p('load', 3, 0, 'Work light', [3])],
      modules: [], fault: [2, 'gappy'],
      manual: {
        system: 'Wall power feeds a panel gauge and, through a fuse and a switch, the work light. A meter reads only the level: how much power there is. A scope also shows the pattern: steady, rough, full of gaps and so on.',
        modules: {},
        parts: { 0: 'Wall power: normal, steady supply.', 1: 'Volt gauge: panel gauge on the supply side of the fuse.', 2: 'Fuse: passes on what it gets. Held by a spring clip at each end.',
          3: 'Switch: front panel control. A sprung contact inside closes when it is on.', 4: 'Work light: shows how much power reaches it, and whether it is steady.' },
        notes: ['Tip: a light that flickers at full brightness has enough power, but the pattern is wrong. The meter reads normal everywhere. The scope costs two and shows the pattern.',
          'Symptom table: flicker at full brightness. Causes: rough power, or a contact that keeps letting go.'] } }),

    // 6. Switches: turn the other branch on and watch it.
    job('L06', { says: [['Lamp', 'flickering'], ['Volt gauge', 'steady'], ['Fan', 'dark']], move: 'flip', idea: 'Switches',
      scene: 'A lamp and a fan share the power on a small panel, each on its own branch. The lamp flickers. The fan is switched off, so it shows nothing either way. You can work its switch from the front of the panel.',
      note: { h: 'Flip a switch', b: 'A part that is switched off shows nothing, healthy or not. Flip a switch and watch what follows: for one test you get a new reading that can rule out half the parts.' },
      guide: [{ s: 'p4', k: 'flip', why: 'The fan is switched off, so it tells you nothing yet.', go: 'Flip it and watch the fan. One test.' }] },
    { title: 'Lamp flickers, fan off',
      story: 'The lamp flickers. The fan is switched off, and the volt gauge reads normal.',
      parts: [p('supply', 0, 1, 'Supply'), p('meter', 1, 2, 'Volt gauge', [0]), p('fuse', 1, 1, 'Main fuse', [0]), p('fuse', 2, 0, 'Lamp fuse', [2]), p('switch', 2, 1, 'Fan switch', [2], { on: 0 }),
        p('load', 3, 0, 'Lamp', [3]), p('load', 3, 1, 'Fan', [4])],
      modules: [], fault: [2, 'gappy'],
      manual: {
        system: 'The supply feeds the volt gauge and the main fuse. After the main fuse, one branch runs through the lamp fuse to the lamp, and the other through the fan switch to the fan. With the fan switch off, the fan branch shows nothing. Flipping a switch costs one test, and every lamp and reading updates.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Volt gauge: gauge on the supply.', 2: 'Main fuse: feeds both branches.', 3: 'Lamp fuse: feeds the lamp.',
          4: 'Fan switch: front panel control.', 5: 'Lamp: shows how much power reaches it, and whether it is steady.', 6: 'Fan: runs when its switch is on.' },
        notes: ['Tip: a switch can wake a part that shows nothing. Turn it on and watch: what it does says which branch the trouble is on.',
          'Symptom: the lamp flickers and the fan is off. Either fuse on the way to the lamp could cause it.'] } }),

    // 7. A closed module: probe the ports, then open only the cover they point to. (b-cover)
    job('L07', { alias: 'b-cover', says: [['Fan', 'dark'], ['Power light', 'steady']], move: 'ports', idea: 'Covers',
      scene: 'A big shop fan stands in the corner, blades still. Its power pack has a green light that glows steadily, and the controller box beside it is screwed shut. Each box has a test point on the outside where the wire leaves it, so you can measure there without taking a cover off.',
      note: { h: 'Ports before covers', b: 'A closed box shows only its ports, the points where a wire leaves it. Test them first: they are cheap and they say which box to open. Open a cover only when the ports point inside it.' },
      guide: [{ s: 'p5', k: 'meter', why: 'The controller is closed. This port is where its output leaves the box.', go: 'Measure the port before you open anything.' }] },
    { title: 'Silent shop fan',
      story: 'The shop fan will not turn. The power light on the power pack is on.',
      parts: [p('supply', 0, 0, 'Supply'), p('wire', 1, 0, 'Cord', [0]), p('fuse', 2, 0, 'Fuse', [1]), p('meter', 3, 1, 'Power light', [2]),
        p('buffer', 3, 0, 'Driver', [2]), p('wire', 4, 0, 'Output wire', [4]), p('load', 5, 0, 'Fan', [5])],
      modules: [{ id: 'psu', name: 'Power pack', line: 'A cord and a fuse. Lights the power light when its output is live.', parts: [1, 2, 3] },
        { id: 'ctl', name: 'Controller', line: 'A driver and an output wire. Takes power from the power pack and runs the fan.', parts: [4, 5] }],
      fault: [4, 'dead'],
      manual: {
        system: 'A supply feeds the power pack, which fuses the line and lights its power light. The controller takes that power, a driver brings it up to full, and an output wire carries it to the fan. Both boxes are closed. You can test a port, the point where a wire leaves a box, without opening it. Opening a cover costs one.',
        modules: { psu: 'Power pack: cord and fuse. Lights the power light when its output is live. Test from outside: the fuse output.',
          ctl: 'Controller: driver and output wire. Needs power from the power pack. Test from outside: the output wire.' },
        parts: { 1: 'Cord: passes the supply on.', 2: 'Fuse: passes on what it gets.', 3: 'Power light: on when the fuse output is live.',
          4: 'Driver: brings even low power up to normal.', 5: 'Output wire: carries the drive to the fan.', 6: 'Fan: runs on what it receives.' },
        notes: ['Tip: test the ports first. They are cheap and they say which box to open. Open a cover only when the ports point inside it.',
          'Symptom: the fan is still and the power light is on. The power light is a port reading you get for free.'] } }),

    // 8. A regulator hides a weak feed: the display after it is fine, the trouble sits before it. (b-regulator)
    job('L08', { alias: 'b-regulator', says: [['Pump', 'dim'], ['Display', 'steady']], move: 'hidden', idea: 'Hidden trouble',
      scene: 'A small water pump on the bench hums and turns slowly, barely moving the water. Next to it, a digital display runs off the same battery and is bright and crisp. The owner reasons that if the display is fine, the power must be fine too.',
      note: { h: 'A regulator hides low power', b: 'A regulator makes everything after it look normal. A good reading after it says nothing about the power before it.' },
      guide: [{ s: 'p7', k: 'look', why: 'The display is fine, but a regulator sits in front of it, so it proves less than it seems.' },
        { s: 'p1', k: 'meter', why: 'The pump branch skips the regulator. Follow the power from the battery.', go: 'Use the meter here.' }] },
    { title: 'Pump runs slow',
      story: 'The pump barely turns. The display is bright and clear, so the power must be fine.',
      parts: [p('supply', 0, 0, 'Battery'), p('wire', 1, 0, 'Strap', [0]), p('wire', 2, 0, 'Main wire', [1]), p('regulator', 3, 0, 'Regulator', [2]),
        p('wire', 3, 1, 'Pump wire', [2]), p('wire', 4, 0, 'Panel wire', [3]), p('wire', 4, 1, 'Pump plug', [4]), p('load', 5, 0, 'Display', [5]),
        p('load', 5, 1, 'Pump', [6])],
      modules: [], fault: [2, 'weak'],
      manual: {
        system: 'A battery feeds a strap and then the main wire. From the main wire one branch goes through a regulator to the display, and the other goes straight to the pump. The regulator gives the display normal voltage whatever comes in, high or low. The pump runs on whatever reaches it.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Strap: link from the battery post.', 2: 'Main wire: carries the battery power to both branches.',
          3: 'Regulator: gives the display normal voltage whatever comes in, so it hides power that is too low or too high.', 4: 'Pump wire: carries power to the pump plug.',
          5: 'Panel wire: carries the regulator output to the display.', 6: 'Pump plug: connects the pump.', 7: 'Display: needs normal voltage.', 8: 'Pump: the less power it gets, the slower it runs.' },
        notes: ['Tip: a regulator makes everything after it look fine. A good reading after it says nothing about the power before it.',
          'Symptom: the display is fine and the pump is slow. The good display proves only the regulator and the wire after it.'] } }),

    // 9. Bad neighbors: a part pulling the shared feed down makes the healthy lamp next door look wrong. (b-short)
    job('L09', { alias: 'b-short', says: [['Lamp', 'dim'], ['Heater', 'dark'], ['Fan', 'dark']], move: 'neighbor', idea: 'Bad neighbors',
      scene: 'The shop lamp over the door has been dim since this morning. A heater and a fan share the same power line as the lamp, each with its own switch, and both switches are off. The owner says that rules them out, since nothing that is switched off can be using power.',
      note: { h: 'The one that looks bad may be fine', b: 'A part that pulls a shared line down drags every neighbor on that line one level low. The dim part can be the healthy one, and a cord has power up to its switch even when the switch is off.' },
      guide: [{ s: 'p0', k: 'meter', why: 'The lamp is dim, and it is wired straight to a shared line. Check what feeds that line first.', go: 'Measure the supply.' },
        { s: 'p7', k: 'look', why: 'The heater is switched off. That does not rule out its cord: the cord has power up to the switch.' }] },
    { title: 'Lamp went dim',
      story: 'The shop lamp went dim this morning. The heater and the fan are switched off, so it cannot be them.',
      parts: [p('supply', 0, 0, 'Supply'), p('wire', 1, 0, 'Feed', [0]), p('load', 2, 0, 'Lamp', [1]), p('wire', 2, 1, 'Heater cord', [1]),
        p('wire', 2, 2, 'Fan cord', [1]), p('switch', 3, 1, 'Heater switch', [3], { on: 0 }), p('switch', 3, 2, 'Fan switch', [4], { on: 0 }),
        p('load', 4, 1, 'Heater', [5]), p('load', 4, 2, 'Fan', [6])],
      modules: [], fault: [3, 'short'],
      manual: {
        system: 'A supply feeds one shared line, the feed. The lamp is wired straight to it. Two cords are wired to it too, one to the heater and one to the fan, each with its own switch. A cord has power up to its switch even when the switch is off.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Feed: shared line from the supply to all three branches.', 2: 'Lamp: wired straight to the feed.',
          3: 'Heater cord: carries the feed to the heater switch.', 4: 'Fan cord: carries the feed to the fan switch.',
          5: 'Heater switch: front panel control.', 6: 'Fan switch: front panel control.', 7: 'Heater: runs when its switch is on.', 8: 'Fan: runs when its switch is on.' },
        notes: ['Tip: a shorted part gives nothing and drags down the line that feeds it, so every neighbor on that line reads one level low. The dim part may be the healthy one.',
          'Symptom table: a dim lamp on a shared feed. Causes: a low supply, a low feed, or something on the feed pulling it down.'] } }),

    // 10. Swap or find: a swap would fix it, but a cover and two readings cost less. (b-swap)
    job('L10', { alias: 'b-swap', says: [['Speaker', 'dark'], ['Pilot lamp', 'steady']], move: 'ports', idea: 'Swap or find',
      scene: 'A practice amplifier sits on the bench, its pilot lamp glowing, its speaker silent. The amp board slides out as one piece, and the owner has a spare in a box on the shelf. A swap would take two minutes. Finding the actual part would take a little thought.',
      note: { h: 'Swap or find', b: 'Swapping a whole module fixes anything inside it, but it counts as four tests, costs the most, and never tells you which part failed. A cover and a reading or two usually cost less.' },
      guide: [{ s: 'm0', k: 'open', why: 'A swap would fix it, but it counts as four and tells you nothing.', go: 'Open the cover instead. One test, then measure inside.' }] },
    { title: 'Quiet speaker',
      story: 'The speaker is silent. The pilot lamp is on, so power reaches the amp. Can you just put in a new amp board?',
      parts: [p('supply', 0, 0, 'Supply'), p('wire', 1, 0, 'Cable', [0]), p('load', 2, 1, 'Pilot lamp', [1]), p('buffer', 2, 0, 'Preamp', [1]),
        p('wire', 3, 0, 'Jumper', [3]), p('buffer', 4, 0, 'Power amp', [4]), p('load', 5, 0, 'Speaker', [5])],
      modules: [{ id: 'amp', name: 'Amp board', line: 'Preamp, jumper, power amp and speaker on one board. Fed from the cable.', parts: [3, 4, 5, 6] }],
      fault: [4, 'dead'],
      manual: {
        system: 'A supply feeds the cable, which lights the pilot lamp and feeds the amp board. On the board, a preamp brings the signal up to normal, a jumper carries it across, and a power amp drives the speaker. The whole board can be swapped. A swap fixes anything on the board but costs four on top of your tests. Opening the cover costs one.',
        modules: { amp: 'Amp board: preamp, jumper, power amp and speaker. Needs power from the cable. Swap cost: four.' },
        parts: { 1: 'Cable: carries the supply to the lamp and the board.', 2: 'Pilot lamp: on when the cable has power.', 3: 'Preamp: brings even a weak signal up to normal.',
          4: 'Jumper: links the preamp to the power amp.', 5: 'Power amp: brings even a weak signal up to normal.', 6: 'Speaker: plays what it receives.' },
        notes: ['Tip: a swap is quick but costly. If a cover and a reading or two can find the part, that is the cheaper repair.',
          'Symptom: the speaker is silent and the pilot lamp is on. The lamp proves that power gets as far as the board.'] } }),

    // 11. The bill: a part fitted on a guess is charged, right or wrong.
    job('L11', { says: [['Pump', 'dark']], move: 'guess', idea: 'The bill', herring: 'Pump driver',
      scene: 'A garden pump sits silent beside the pond. The owner has already priced a new pump driver at three hundred and eighty dollars and wants it installed today. Every part on the feed has its own price, and labor runs at ninety dollars an hour. The bill at the end shows what your time and your parts cost.',
      note: { h: 'Mind the bill', b: 'Every test adds minutes, and every part you put in is charged, right or wrong. The fair bill is the least you can spend and still be sure. A guess at the costly part can cost more than all the tests.' },
      guide: [{ s: 'p2', k: 'meter', why: 'The owner wants this one replaced. It is the most expensive part on the bench.', go: 'Measure it before you buy it. A reading costs two minutes.' }] },
    { title: 'Pump will not run',
      story: 'The pump will not run. I am sure it is the pump driver. Just put in a new one.',
      parts: [p('supply', 0, 0, 'Supply'), p('fuse', 1, 0, 'Fuse', [0], { fix: { min: 2, usd: 2 } }), p('buffer', 2, 0, 'Pump driver', [1], { fix: { min: 45, usd: 380 } }),
        p('wire', 3, 0, 'Pump wire', [2]), p('load', 4, 0, 'Pump', [3])],
      modules: [], fault: [1, 'dead'],
      manual: {
        system: 'A supply feeds the pump through a fuse, the pump driver and the pump wire. The driver brings even low power up to normal. The pump runs on what it gets. The bill counts every minute of labor and every part you fit, right or wrong.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Fuse: passes on what it gets. Two dollars to replace.', 2: 'Pump driver: brings even low power up to normal. Three hundred and eighty dollars to replace.',
          3: 'Pump wire: carries the drive to the pump.', 4: 'Pump: runs on what it receives.' },
        notes: ['Tip: a part installed on a guess is charged even when it was not the problem. Measure first, and the bill pays only for the part that fixes it.',
          'Price list: fuse two dollars, pump wire five, pump driver three hundred and eighty, pump sixty.'] } }),

    // 12. Comebacks: a new part where the trouble shows goes the same way as the old one.
    job('L12', { says: [['Lamp', 'steady']], move: 'upstream', idea: 'Comebacks', herring: 'Lamp',
      scene: 'A work lamp on the bench glares far brighter than the others on the shelf. The owner has already replaced its bulb once this month, and the new one is going the same way. A spare bulb sits in a box next to it. Replacing it would take five minutes.',
      note: { h: 'When the new part dies too, look before it', b: 'A replacement can make the symptom go away for a while. If something before it killed the old part, it kills the new one too, and the customer comes back.' },
      guide: [{ s: 'p3', k: 'look', why: 'It glares. A new bulb here would glare too, and go the same way. Ask what sets the voltage it gets.' }] },
    { title: 'Bulb keeps burning out',
      story: 'The lamp glares, and this is the second bulb this month. Just put a new one in.',
      modes2: 1,
      parts: [p('supply', 0, 0, 'Battery'), p('regulator', 1, 0, 'Regulator', [0]), p('wire', 2, 0, 'Lamp wire', [1]), p('load', 3, 0, 'Lamp', [2])],
      modules: [], fault: [1, 'high'], kills: [{ p: 3 }],
      manual: {
        system: 'A battery feeds the regulator, which holds the lamp wire at normal voltage. The lamp wire carries that to the lamp. A lamp runs on what it gets, and too much voltage wears it out early. A part that wears out because of what feeds it will wear out again after it is replaced.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Regulator: puts out normal voltage whatever comes in.', 2: 'Lamp wire: carries the regulated output to the lamp.',
          3: 'Lamp: bright at normal voltage, glaring when too much reaches it.' },
        notes: ['Tip: when a new part goes the same way as the old one, the part was not the cause. Find what feeds it too much before you replace it again.',
          'Symptom: the lamp glares. Look at what sets the voltage, not at what shows it.'] } }),

    // 13. Inspections: nothing is wrong. Prove it and sign it off.
    job('L13', { says: [['Volt gauge', 'steady']], move: 'every', idea: 'Inspections',
      scene: 'A shop fan sits on the bench with a sale tag on it. The seller wants a signed check sheet before the buyer arrives in half an hour. The fan is switched off, as it has been all morning. Nothing about it looks wrong, but nothing about it has been tested either.',
      note: { h: 'Prove it is sound', b: 'Sometimes nothing is wrong. An inspection is done when every function has been switched on and seen to work. Then you can sign it off with proof.' },
      guide: [{ s: 'p3', k: 'flip', why: 'The fan is switched off, so it proves nothing yet.', go: 'Flip it and watch the fan. One test.' }] },
    { title: 'Check this fan',
      story: 'I am selling this shop fan. Can you check it over and sign it off? The volt gauge reads fine.',
      inspect: 1, limit: { min: 25 },
      parts: [p('supply', 0, 0, 'Supply'), p('meter', 1, 1, 'Volt gauge', [0]), p('fuse', 1, 0, 'Fuse', [0]), p('switch', 2, 0, 'Fan switch', [2], { on: 0 }), p('load', 3, 0, 'Fan', [3])],
      modules: [], fault: null,
      manual: {
        system: 'The supply feeds the volt gauge and the fuse. The fuse feeds the fan switch, and the switch feeds the fan. With the switch off, the fan shows nothing, healthy or not. An inspection ends when you sign it off as sound, or find what is wrong and fix it.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Volt gauge: gauge on the supply.', 2: 'Fuse: passes on what it gets.', 3: 'Fan switch: front panel control.', 4: 'Fan: runs when its switch is on.' },
        notes: ['Tip: sign off only when nothing that could be wrong is left. Something switched off can hide anything, so switch it on and see it work.',
          'Signing off a unit that has a fault is the worst result there is.'] } }),

    // 14. Call your shot: say what you expect, then measure.
    job('L14', { says: [['Lamp', 'dim']], move: 'walk', idea: 'Call your shot', call: 1,
      scene: 'A reading lamp on the bench glows at half strength. This time, before each reading, say what you expect it to show. The manual\'s test point table tells you what a working system reads at every point. A call costs nothing, and a reading that surprises you is the one that teaches you something.',
      note: { h: 'Call your shot', b: 'Before each reading, say what you expect, from the manual. A reading that matches shows that everything up to that point is fine. One that surprises you is where the problem starts.' },
      guide: [{ s: 'p0', k: 'meter', why: 'Start at the source.', go: 'Use the meter. It asks for your call first: the manual\'s test point table is where to look.' }] },
    { title: 'Call it first',
      story: 'The reading lamp is dim. It is plugged straight into the wall.',
      parts: [p('supply', 0, 0, 'Supply'), p('wire', 1, 0, 'Cord', [0]), p('fuse', 2, 0, 'Fuse', [1]), p('wire', 3, 0, 'Wire', [2]), p('load', 4, 0, 'Lamp', [3])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'A supply feeds the cord, then a fuse, then the wire to the lamp. Each passes on what it gets. The lamp is bright at normal voltage and dim at low voltage. The test point table gives the reading a working system shows at each point.',
        modules: {},
        parts: { 0: 'Supply: normal, steady output.', 1: 'Cord: passes on what it gets.', 2: 'Fuse: passes on what it gets.', 3: 'Wire: passes on what it gets.', 4: 'Lamp: bright at normal voltage, dim at low voltage.' },
        notes: ['Tip: before you measure, say what you expect. If the reading matches, everything up to that point is fine. If it does not, you have found where to look.',
          'Call your shot is on for this lesson. Each reading first asks for your call.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
