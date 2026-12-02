/* Signal set: In the garage. The first car jobs, easiest first. Each teaches one move a mechanic uses:
   compare with the other side, flip a switch to see what changes, walk the meter along the path, read the ports
   before you open or swap a box, ignore the expensive guess, and use the scope when the level looks fine.
   Each job is { id, skin, says, rig, herring?, decoy?, voices? }, as in src/sigpacks/1-basics.js. `says` lists what the story
   claims about the free readings at the start; voices names a synth voice (src/synth.js) for a load, by part name;
   test/test-garage.js checks every claim against the engine.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  // What you find when you arrive: shown under the complaint. It sets the situation in more detail than the story
  // and, like the story, never names the faulty part or how it failed.
  // The thinking move each job teaches (src/ext/signal-moves.js).
  var MOVES = { 'g-lamp': 'compare', 'g-radio': 'flip', 'g-bulbs': 'upstream', 'g-crank': 'walk', 'g-fan': 'twoneeds', 'g-nocrank': 'ports', 'g-wipers': 'shape', 'g-blower': 'free', 'g-fuelpump': 'guess' };
  var SCENES = {
    'g-lamp': 'A five-year-old sedan pulls into the bay at dusk. With the lights on you see it at once: the left beam is a yellowish glow, the right one throws a white pool across the floor. The customer fitted the new left bulb from the same pack as the right one, so the two bulbs are identical. Both sides of the car are wired the same way.',
    'g-radio': 'A delivery van with an aftermarket radio. The volume is turned all the way up and you can barely hear it, yet the dash lights are as bright as ever. The van came back from the body shop last month after a door repair. It has been dry since, so nobody has used the wipers.',
    'g-bulbs': 'A pickup that does a lot of highway miles. Two burnt-out headlight bulbs sit in a bag on the passenger seat, the glass blackened inside. The new pair glare on the shop wall, whiter than the car next to it, and the needle of the volt gauge sits well past the middle. A third pair of bulbs waits in the glove box.',
    'g-crank': 'A cold morning, and a ten-year-old hatchback that sat outside all night. Turn the key and the engine turns over in a long, slow groan before it finally catches. The battery has a date sticker from last year. Under the hood, the cable ends have a white, crusty look in more than one place.',
    'g-fan': 'A city car that runs cool on the open road and overheats in stop-and-go traffic, when no air is rushing through the radiator. Idling hot in the bay, the temperature needle climbs past the middle and the big fan behind the radiator stays still. The other shop\'s quote for a new engine computer is taped to the dash.',
    'g-nocrank': 'A family wagon that started fine yesterday. Today, key to start, and nothing: no click, no whirr, no sound at all from under the hood, though the dash lights up as normal. The other shop\'s quote for a new starter motor is on the passenger seat.',
    'g-wipers': 'A rainy afternoon. On every speed the wipers sweep, stop where they should not, then jerk into motion again. The blades are new and the arms are tight on their posts. The motor itself sounds healthy whenever it does run.',
    'g-blower': 'A minivan on a cold morning, the windows starting to fog. The fan control turns through every speed and nothing moves behind the vents. The horn sounds strong when you press it, and the dash is bright. The relays sit in a cluster deep behind the glove box and the feed to them runs inside the dash, so getting a probe on either means pulling trim.',
    'g-fuelpump': 'A small hatchback that cranks strongly but will not catch. With the key on there is a crisp click from the relay panel under the hood, then silence where the pump should whir for a second or two. The fuel gauge reads half full. The car was up on a jack last week for an exhaust repair, and the jack sat near the back of the fuel tank.'
  };
  // The work order: questions the customer can be asked, and what they answer. The first question is free, each later
  // one costs a minute. Answers are what the customer knows: sometimes a real clue (what changed), never the answer.
  var QUESTIONS = {
    'g-lamp': [['When did you first notice it?', 'Last month, after I took it through a car wash. Changing the bulb did not help.'],
      ['Is it dim all the time?', 'All the time, on low beam and high beam.'], ['Has anyone worked on the car lately?', 'Only me, changing that bulb.']],
    'g-radio': [['When did it start?', 'About a week after the door repair, I think.'], ['Does it change with anything you switch on?', 'I have not noticed. The wipers have not been on since.'],
      ['Any other problems?', 'None at all.']],
    'g-bulbs': [['How long does a set of bulbs last?', 'A month or two, then one pops, then the other.'], ['Anything else odd?', 'The battery smells a little like rotten eggs some days.'],
      ['Any work done on the car?', 'A cheap rebuilt alternator went in last spring.']],
    'g-crank': [['Is it worse when it is cold?', 'Much worse on cold mornings. Warm, it is only a little slow.'], ['How old is the battery?', 'A year. A shop tested it last week and said it was fine.'],
      ['Any work on the car lately?', 'No. I cleaned the battery terminals myself a while back.']],
    'g-fan': [['When does it overheat?', 'Only in traffic or at lights. On the highway it is fine.'], ['Have you ever heard the fan come on?', 'Never, not even after a long drive.'],
      ['Any work done on the car?', 'The radiator was replaced last year. They had to unclip some wiring to get it out.']],
    'g-nocrank': [['Do you hear a click when you turn the key?', 'Nothing at all. Not a click.'], ['Any work done lately?', 'An oil change two days ago, from underneath.'],
      ['Do the lights and the radio work?', 'Everything else works fine.']],
    'g-wipers': [['Does it happen at every speed?', 'Every speed, even on the slow setting.'], ['When did it start?', 'After a new horn button was fitted. They had the steering column cover off.'],
      ['Anything else odd?', 'No.']],
    'g-blower': [['Did it stop all at once?', 'All at once, on the highway. It was blowing fine, then nothing.'], ['Any smell or smoke?', 'Not that I noticed. The windows were fogging, so I had them open a crack.'],
      ['Any work done lately?', 'A new blower went in last winter.']],
    'g-fuelpump': [['Does it ever start?', 'Not once since Tuesday. It cranks fine and will not catch.'], ['Any work done lately?', 'The exhaust was fixed last week. They had it up on a jack.'],
      ['Do you hear the pump at key on?', 'I used to hear a hum from under the back seat. Not anymore.']]
  };
  // A known-good car the player can bring in to compare readings with (one test and ten minutes).
  var COMPARE = { 'g-crank': 1, 'g-bulbs': 1, 'g-wipers': 1 };
  // Planned grade (docs/plan-shops.md section 3). The sense jobs at the end start a new chapter, easiest first again.
  var GRADES = { 'g-lamp': 1, 'g-radio': 2, 'g-bulbs': 2, 'g-crank': 2, 'g-fan': 3, 'g-nocrank': 3, 'g-wipers': 4, 'g-blower': 2, 'g-fuelpump': 2 };
  function job(id, skin, says, rig, more) {
    rig.skin = skin;
    var j = { id: id, skin: skin, says: says, rig: rig, grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (SCENES[id]) j.scene = SCENES[id];
    if (MOVES[id]) j.move = MOVES[id];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (COMPARE[id]) rig.compare = 1;
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'g-lamp': ['Why one weak ground dims one lamp',
      'A headlight circuit is a loop. Current leaves the battery, passes the light switch and the lamp fuse, splits to a lead for each lamp, goes through the bulb, and returns through a ground wire bolted to the metal body. Every part of the loop counts, including the return.\n\n' +
      'The left ground had corroded, likely helped by the car wash. A corroded joint resists current, so voltage is lost there and the left bulb gets less than the right. The right lamp shares the battery, switch and fuse, so its bright glow clears them. A technician does a voltage drop test: with the lights on, a meter from the lamp ground terminal to the battery negative post should read near zero. A few tenths of a volt or more means a bad ground.\n\n' +
      'Grounds are the most forgotten wires on a car. Clean the bolt, the eyelet and the metal under it until they are bright.'],
    'g-radio': ['How a short on a shared fuse drags its neighbors',
      'Many car circuits share a fuse. Here the ignition feed lights the dash and feeds the accessory fuse, and two leads leave it: one to the radio, one to the wiper switch and wipers. The wiper lead is live right up to its switch, even with the wipers off.\n\n' +
      'The wiper lead had chafed through its insulation at the door hinge and was leaking current to the metal body. That draw pulled the fuse output down, and the radio lost volume. A dead short would usually blow the fuse, but a partial one can sag the supply without blowing it. A technician switches the other circuit and watches what changes, then unplugs one branch at a time. When the radio comes back, the last branch unplugged was pulling it down.\n\n' +
      'Body repairs often pinch or chafe wiring that runs through doors and hinges. Check it after any body work.'],
    'g-bulbs': ['How a charging system holds its voltage',
      'With the engine running, the alternator makes the power, and its output rises with engine speed. The voltage regulator controls the alternator so the system stays at roughly 13.5 to 14.7 volts whatever the engine is doing. The charge lead carries that to the battery, the gauges and the lights.\n\n' +
      'The regulator had failed high, so the alternator pushed well above normal. Everything on the charge lead saw too much: the volt gauge sat high, the lamps glared, and the filaments burned out in weeks. The rotten egg smell was the battery being overcharged and boiling. A technician measures the voltage at the battery with the engine at a fast idle. Well above about 15 volts means the regulator is letting the alternator run away.\n\n' +
      'An overcharged battery gives off hydrogen, which can explode. Ventilate, keep sparks away, and fix the charging before fitting another battery.'],
    'g-crank': ['How a starter circuit works',
      'A starter motor needs a huge current, often 100 to 200 amps, for a few seconds. It gets it through heavy cables: the main cable, the key circuit, the starter cable, and the ground cable that brings the current back through the engine block. The dash lights draw only a few amps and hang straight off the battery.\n\n' +
      'The ground cable end had corroded. At a few amps a poor joint loses almost nothing, so the dash stayed bright. At starter current the same joint loses several volts, so the starter turned slowly, worse in the cold when thick oil needs more current. The battery tested fine because it was fine. A technician measures the voltage drop across each cable while the engine cranks. More than about half a volt across one cable means it is bad.\n\n' +
      'Take the negative battery cable off first and put it back last, so a slipped wrench cannot short the battery to the body.'],
    'g-fan': ['How the engine computer runs the radiator fan',
      'At speed, air rushing through the radiator cools the engine. In traffic an electric fan has to pull it through. A coolant sensor reports to the gauge and the engine computer. When the engine is hot, the computer sends a command down a wire to the fan relay, which switches the heavy fan current from the fused feed. The relay runs the fan only with both the feed and the command.\n\n' +
      'The fan command wire had broken where the wiring was unclipped for the radiator job. The computer sent the command, but it never reached the relay, so the fan stayed still at every stop. A new computer would send the same command into the same broken wire. A technician checks the computer output first: a command leaving it clears the box. Present there and missing at the relay puts the fault in the wire.\n\n' +
      'Never open a hot radiator cap. The coolant is under pressure and can scald.'],
    'g-nocrank': ['How the key signal reaches the starter',
      'The key does not carry starter current. It sends a small signal to a start relay in the fuse box, and the relay passes a stronger signal down the trigger wire to the starter solenoid, a heavy switch on the starter. The solenoid connects the battery to the motor and pushes the starter gear into the flywheel, usually with a loud click.\n\n' +
      'The trigger wire had been damaged during the oil change, so the start signal never reached the solenoid. No signal means no click and no crank, while everything else worked. A new starter would have waited for the same missing signal. A technician checks for voltage at the small solenoid terminal with the key held in start. None there clears the starter. In many cars a park or clutch safety switch also sits in this path.\n\n' +
      'No click at all usually means no signal. A click with no crank points more toward the solenoid, the motor or the main cables.'],
    'g-wipers': ['Why a loose contact makes wipers stutter',
      'The wiper motor gets its power from the battery through the wiper fuse, then the wiper feed up through the steering column to the stalk switch, and the motor lead from the switch to the motor. A motor needs an unbroken supply to keep turning. Every connector on the way must hold firmly.\n\n' +
      'The wiper feed was disturbed when the column cover came off for the horn button, and its contact kept breaking and making again. Each break stops the motor for a moment, so the wipers stuttered at every speed. A meter reads an average and can look normal at the bad point. A scope shows the gaps. A technician also does a wiggle test, flexing the harness and connectors one at a time while watching the wipers. The stutter gets worse at the bad spot.\n\n' +
      'Intermittent faults usually live near the last place someone worked. Ask what was touched recently.'],
    'g-blower': ['How a relay switches a heavy load',
      'A blower motor draws a lot of current, too much for a small dash switch. So the switch drives a relay: a small electromagnet inside pulls a heavier contact closed, and that contact carries the blower current from the cabin fuse and feed. Here the blower and the horn each have a relay, side by side in one cluster, fed by the same fuse.\n\n' +
      'The blower relay had failed, so the blower got nothing. The horn worked, which proved the shared fuse and feed were good. A healthy relay clicks when it pulls in, and you can hear or feel it through the cover. The blower relay stayed silent, so the fault was there, not in the year-old blower. Mechanics also swap a suspect relay with an identical one from another circuit, often the horn relay. If the fault moves with the relay, the relay is bad.\n\n' +
      'A relay swap is one of the cheapest tests on a car. Check that the part numbers match first.'],
    'g-fuelpump': ['What a fuel pump relay click proves',
      'When the key turns on, the engine computer energizes the fuel pump relay for a second or two to build fuel pressure. The relay switches power from the pump fuse to the pump lead, which runs along the frame to the pump inside the tank. The pump ground completes the circuit back to the body. You normally hear a short hum from the tank.\n\n' +
      'The pump ground had been damaged near the tank while the car was on the jack. The relay clicked because its coil got power, which proves only that it was told to switch. With no ground, no current could flow through the pump, so it stayed silent and the engine never got fuel. A technician checks for voltage at the pump connector at key on, then tests the ground side. Power and a good ground with still no hum would point at the pump.\n\n' +
      'Fuel vapor ignites easily. Work in fresh air with no sparks, and relieve fuel pressure before opening fuel lines.']
  };

  SC.addSet({ id: 'garage', area: 'Vehicles', title: 'In the garage', blurb: 'Car jobs, easiest first. Every one is a real complaint a mechanic hears, and a move they use to find it.', jobs: [

    // 1. Compare with the other side: a car carries its own working example. The right lamp clears everything shared.
    job('g-lamp', 'car', [['Left lamp', 'dim'], ['Right lamp', 'steady']], { title: 'One dim headlight',
      story: 'The left lamp is dim and the right lamp is bright. I already put a new bulb in the left lamp.',
      parts: [p('supply', 0, 1, 'Battery'), p('switch', 1, 1, 'Light switch', [0], { on: 1 }), p('fuse', 2, 1, 'Lamp fuse', [1]),
        p('wire', 3, 0, 'Left lead', [2]), p('wire', 3, 2, 'Right lead', [2]), p('wire', 4, 0, 'Left ground', [3]), p('wire', 4, 2, 'Right ground', [4]),
        p('load', 5, 0, 'Left lamp', [5]), p('load', 5, 2, 'Right lamp', [6])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The battery feeds the light switch and then one lamp fuse. After the fuse the circuit splits into a left side and a right side, each with a lead to the lamp and a ground back to the body. The two sides are built the same, so a healthy side shows what the other should read. A lamp shows roughly what reaches it.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Light switch: dash control for both headlights.', 2: 'Lamp fuse: protects both sides.',
          3: 'Left lead: carries the fused feed to the left lamp.', 4: 'Right lead: carries the fused feed to the right lamp.',
          5: 'Left ground: return path from the left lamp to the body.', 6: 'Right ground: return path from the right lamp to the body.',
          7: 'Left lamp: bright at normal level, dim at a low level.', 8: 'Right lamp: bright at normal level, dim at a low level.' },
        notes: ['Tip: a car is full of pairs. When one side works, everything the two sides share is cleared for free, and the working side shows what a good reading looks like.',
          'Symptom: one headlight dim, the other bright. Check only the parts on the dim side.'] } },
      { herring: 'Left lamp' }),

    // 2. Flip to see what changes: a chafed wiper wire on a shared fuse drags the radio down while the wipers are off.
    job('g-radio', 'car', [['Radio', 'dim'], ['Dash lights', 'steady']], { title: 'The radio went quiet',
      story: 'The radio has gone quiet, but the dash lights are bright. It has been dry, so the wipers are off. I think the radio is on its way out.',
      parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Ignition feed', [0]), p('meter', 2, 0, 'Dash lights', [1]), p('fuse', 2, 1, 'Accessory fuse', [1]),
        p('wire', 3, 0, 'Radio lead', [3]), p('wire', 3, 2, 'Wiper lead', [3]), p('load', 4, 0, 'Radio', [4]),
        p('switch', 4, 2, 'Wiper switch', [5], { on: 0 }), p('load', 5, 2, 'Wipers', [7])],
      modules: [], fault: [5, 'short'],
      manual: {
        system: 'The battery feeds the ignition feed, which lights the dash and feeds the accessory fuse. Two leads share that fuse: one to the radio, and one to the wiper switch and the wipers. A lead is live up to its switch even when the switch is off. Anything on the shared fuse sees what the fuse puts out.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Ignition feed: live with the key on.', 2: 'Dash lights: show the ignition feed.',
          3: 'Accessory fuse: shared by the radio and the wipers.', 4: 'Radio lead: carries the fused feed to the radio.',
          5: 'Wiper lead: runs through the door hinge to the wiper switch.', 6: 'Radio: volume follows the level it gets.',
          7: 'Wiper switch: stalk control.', 8: 'Wipers: run when the switch is on.' },
        notes: ['Tip: when two things share a feed, switch the other one on and watch. What it does, and what the first one does, says which branch is pulling the feed down.',
          'Symptom table: a quiet radio on a shared fuse. Causes: a low feed, a low radio lead, or something else on the fuse dragging it down.'] } },
      { herring: 'Radio', voices: { Radio: 'radio' } }),

    // 2b. The comeback: the bulbs are where the trouble shows, not where it starts. A new bulb works, then dies again.
    job('g-bulbs', 'car', [['Left lamp', 'steady'], ['Right lamp', 'steady'], ['Volt gauge', 'steady']], { title: 'Third set of bulbs',
      story: 'This is the third set of headlight bulbs this year. The left lamp and the right lamp glare, and the volt gauge needle sits near the top. Just put new bulbs in.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Alternator'), p('regulator', 1, 1, 'Regulator', [0]), p('wire', 2, 1, 'Charge lead', [1]), p('meter', 3, 0, 'Volt gauge', [2]),
        p('wire', 3, 1, 'Left lead', [2]), p('wire', 3, 2, 'Right lead', [2]), p('load', 4, 1, 'Left lamp', [4]), p('load', 4, 2, 'Right lamp', [5])],
      modules: [], fault: [1, 'high'], kills: [{ p: 6 }, { p: 7 }],
      manual: {
        system: 'The alternator charges the system through the regulator, which should hold its output at a normal level whatever the engine speed. The charge lead carries that output to the volt gauge and to both headlight leads. A lamp runs on what it gets. Too much voltage does not just make a lamp bright: it burns it out.',
        modules: {},
        parts: { 0: 'Alternator: its output rises and falls with engine speed.', 1: 'Regulator: holds the charging output at a normal level.',
          2: 'Charge lead: carries the regulated output to the gauge and the lamps.', 3: 'Volt gauge: shows the charge lead.',
          4: 'Left lead: charge lead to the left lamp.', 5: 'Right lead: charge lead to the right lamp.',
          6: 'Left lamp: bright at normal level, very bright when too much reaches it.', 7: 'Right lamp: bright at normal level, very bright when too much reaches it.' },
        notes: ['Tip: when a new part dies the same way as the old one, it is a victim, not the cause. Find what is feeding it too much before you replace it again.',
          'Symptom: everything on the charge lead reads high. Look at what sets that level, not at what shows it.'] } },
      { herring: 'Left lamp', voices: {} }),

    // 3. Walk the meter along the cable: the battery is cleared by the dash, the drop is somewhere on the way.
    job('g-crank', 'car', [['Starter', 'dim'], ['Dash lights', 'steady']], { title: 'Slow crank',
      story: 'The engine groans and the starter barely turns it over. The dash lights stay bright while it cranks. The battery is only a year old, but I bet it is the battery.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('wire', 1, 1, 'Main cable', [0]), p('switch', 2, 1, 'Key', [2], { on: 1 }),
        p('wire', 3, 1, 'Starter cable', [3]), p('wire', 4, 1, 'Ground cable', [4]), p('load', 5, 1, 'Starter', [5])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The battery feeds the dash lights directly, and the starter through a heavy circuit: the main cable, the key, the starter cable, and the ground cable back to the engine block. The starter needs the full level to turn the engine quickly. Any point on the heavy circuit can lose level on the way. A meter on each point shows where the level drops.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main cable: battery post to the key circuit.',
          3: 'Key: ignition switch, held in start.', 4: 'Starter cable: key circuit to the starter.', 5: 'Ground cable: starter to the engine block, the return path.',
          6: 'Starter: cranking speed follows the level it gets.' },
        notes: ['Tip: walk the meter along the path. The part where the level changes is between the last good reading and the first low one. Start in the middle.',
          'Symptom: slow crank with bright dash lights. The dash lights hang straight off the battery, so they clear it.'] } },
      { herring: 'Battery', voices: { Starter: 'crank' } }),

    // 4. The expensive guess: a computer swap is suggested, but the fan command wire between it and the relay is at fault.
    job('g-fan', 'car', [['Radiator fan', 'dark'], ['Temp gauge', 'steady']], { title: 'Runs hot in traffic',
      story: 'In traffic the temp gauge climbs and the radiator fan never comes on. The last shop says the engine computer needs replacing, and that is not cheap.',
      parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Ignition feed', [0]), p('wire', 2, 0, 'Sensor lead', [1]), p('fuse', 2, 2, 'Fan fuse', [1]),
        p('meter', 3, 0, 'Temp gauge', [2]), p('buffer', 3, 1, 'Fan logic', [2]), p('wire', 4, 1, 'Fan command', [5]), p('and', 5, 2, 'Fan relay', [3, 6]),
        p('load', 6, 2, 'Radiator fan', [7])],
      modules: [{ id: 'ecu', name: 'Engine computer', line: 'Reads the engine temperature and sends the fan command. Swapping it costs four.', parts: [5] }],
      fault: [6, 'dead'],
      manual: {
        system: 'The ignition feed powers the coolant sensor lead and the fan fuse. The temp gauge shows the sensor signal: a steady reading means the engine is hot. The engine computer reads the same signal and sends a fan command down a wire to the fan relay. The relay runs the fan only when it has both the fused feed and the command. A box is closed, but its port can be probed.',
        modules: { ecu: 'Engine computer: holds the fan logic. Port: the fan logic output. Swap cost: four.' },
        parts: { 1: 'Ignition feed: live with the key on.', 2: 'Sensor lead: carries the coolant sensor signal.', 3: 'Fan fuse: protects the fan circuit.',
          4: 'Temp gauge: shows the sensor signal.', 5: 'Fan logic: turns a hot reading into a fan command.', 6: 'Fan command: computer to the fan relay, along the radiator support.',
          7: 'Fan relay: on only with both the fused feed and the command.', 8: 'Radiator fan: runs on what the relay gives it.' },
        notes: ['Tip: when someone wants to replace the most expensive box, check what goes in and out of it first. A good output from the box clears it.',
          'Symptom: hot, fan off. A relay needs two things; find out which one is missing.'] } },
      { herring: 'Engine computer', decoy: 'ecu', voices: { 'Radiator fan': 'fan' } }),

    // 5. Read the ports before you swap: the shop wants a new starter motor; the trigger wire between the boxes is the problem.
    job('g-nocrank', 'car', [['Starter', 'dark'], ['Dash lights', 'steady']], { title: 'Key turns, nothing happens',
      story: 'I turn the key and the starter does nothing at all. The dash lights are bright. The last shop says it needs a new starter motor.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('wire', 1, 1, 'Main cable', [0]), p('fuse', 2, 1, 'Start fuse', [2]),
        p('buffer', 3, 1, 'Start relay', [3]), p('wire', 4, 1, 'Trigger wire', [4]), p('buffer', 5, 1, 'Solenoid', [5]), p('wire', 6, 1, 'Motor feed', [6]),
        p('load', 7, 1, 'Starter', [7])],
      modules: [{ id: 'fusebox', name: 'Fuse box', line: 'The start fuse and the start relay. Sends the start signal down the trigger wire.', parts: [3, 4] },
        { id: 'starter', name: 'Starter motor', line: 'The solenoid, the motor feed and the motor. Swapping it costs four.', parts: [6, 7, 8] }],
      fault: [5, 'dead'],
      manual: {
        system: 'The battery lights the dash directly and feeds the fuse box through the main cable. In the fuse box, the start fuse feeds the start relay, which sends the start signal down the trigger wire. The trigger wire runs along the engine to the starter motor, where the solenoid brings it up to full level for the motor. Both boxes are closed, but you can probe a port without opening one.',
        modules: { fusebox: 'Fuse box: start fuse and start relay. Port: the relay output.',
          starter: 'Starter motor: solenoid, motor feed and motor. Port: the starter itself. Swap cost: four.' },
        parts: { 2: 'Main cable: battery to the fuse box.', 3: 'Start fuse: protects the start circuit.', 4: 'Start relay: sends the start signal while the key is in start.',
          5: 'Trigger wire: fuse box to the solenoid, along the engine.', 6: 'Solenoid: brings the start signal up to full level.', 7: 'Motor feed: solenoid to the motor.',
          8: 'Starter: turns the engine.' },
        notes: ['Tip: a new starter motor is expensive. Before you swap a box, read the wire that feeds it. If the feed never arrives, the box is not the problem.',
          'Symptom: no crank, dash bright. Everything between the battery and the dash is cleared.'] } },
      { herring: 'Starter motor', decoy: 'starter', voices: { Starter: 'crank' } }),

    // 6. The scope: the wipers get the full level, so every meter reading is normal. Only the shape says where it skips.
    job('g-wipers', 'car', [['Wipers', 'flickering'], ['Dash lights', 'steady']], { title: 'Wipers stutter',
      story: 'The wipers stutter and skip, even on the fastest setting. The dash lights are steady. I cleaned the blades and it made no difference.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Wiper fuse', [0]), p('wire', 2, 1, 'Wiper feed', [2]),
        p('switch', 3, 1, 'Wiper switch', [3], { on: 1 }), p('wire', 4, 1, 'Motor lead', [4]), p('load', 5, 1, 'Wipers', [5])],
      modules: [], fault: [3, 'gappy'],
      manual: {
        system: 'The battery lights the dash and feeds the wiper fuse. The wiper feed runs from the fuse to the stalk switch, and the motor lead from the switch to the wiper motor. Every point should carry a normal, steady signal. A meter reads only the level. A scope also shows the shape: steady, noisy, gappy and so on.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Wiper fuse: held by a spring clip at each end.',
          3: 'Wiper feed: fuse to the stalk switch, through the steering column.', 4: 'Wiper switch: stalk control.', 5: 'Motor lead: switch to the wiper motor.',
          6: 'Wipers: run on what they receive.' },
        notes: ['Tip: when something stutters at full strength, the level is fine and the meter will say so everywhere. The scope costs two and shows where the shape changes.',
          'Symptom table: wipers stutter at every speed. Causes: noise on the line, or a contact that keeps dropping out.'] } },
      { voices: { Wipers: 'wiper' } }),

    // Senses, used sparingly. 7. Listen where the meter cannot reach: the relays sit in a closed cluster behind the dash.
    // Nothing smells or looks wrong, the working horn clears the shared feed, and the relay's missing click splits the two suspects.
    job('g-blower', 'car', [['Blower', 'dark'], ['Horn', 'steady'], ['Dash lights', 'steady']], { title: 'No heat from the vents',
      story: 'The heater blower quit on the way here, not a whisper from it. The horn still works and the dash lights are bright. The blower is only a year old.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Cabin fuse', [0]), p('wire', 2, 1, 'Blower feed', [2], { b: 1 }),
        p('buffer', 3, 1, 'Blower relay', [3], { b: 1 }), p('load', 4, 1, 'Blower', [4]), p('buffer', 3, 2, 'Horn relay', [3]), p('load', 4, 2, 'Horn', [6])],
      modules: [{ id: 'RC', name: 'Relay cluster', line: 'The blower and horn relays, behind the glove box.', parts: [4, 6] }], fault: [4, 'dead'], free: [{ p: 5, s: 'sound' }],
      manual: {
        system: 'The battery feeds the cabin fuse, and the blower feed carries it into the dash. There it splits to two relays: one runs the blower and one runs the horn. Each relay brings what it gets back to full level for its load. The feed and the relay cluster sit deep behind the glove box, so a meter on them costs an extra test. A part you cannot reach with a probe can still be heard or felt, and anything that smells or looks wrong is noticed as soon as you get close.',
        modules: { RC: 'Relay cluster: the blower and horn relays in one housing behind the glove box. Open it to reach either relay.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Cabin fuse: protects the blower and the horn.',
          3: 'Blower feed: fuse to the relay cluster, inside the dash.', 4: 'Blower relay: switches the blower, in the cluster behind the glove box.',
          5: 'Blower: runs on what its relay gives it.', 6: 'Horn relay: switches the horn, in the same cluster.', 7: 'Horn: sounds on what its relay gives it.' },
        notes: ['Tip: when the meter is hard to get to, use your ears. A working relay clicks when it is told to switch, and you can hear that through the cluster cover.',
          'Symptom: blower silent, horn fine. The horn shares the fuse and the feed, so it clears them for free.'] } },
      { herring: 'Blower', voices: { Blower: 'fan' } }),

    // 8. The customer's guess, and a sound that misleads: the relay clicks at key on, which only says its coil got
    // power. The pump stays silent because of what comes after the relay.
    job('g-fuelpump', 'car', [['Fuel pump', 'dark'], ['Dash lights', 'steady']], { title: 'Cranks but will not start',
      story: 'Key on, the pump relay clicks every time, but the fuel pump never hums and it will not start. The dash lights are bright. I bet the pump relay is bad.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Pump fuse', [0]), p('buffer', 2, 1, 'Pump relay', [2]),
        p('wire', 3, 1, 'Pump lead', [3]), p('wire', 4, 1, 'Pump ground', [4]), p('load', 5, 1, 'Fuel pump', [5])],
      modules: [], fault: [5, 'dead'], free: [{ p: 6, s: 'sound' }, { p: 3, s: 'sound' }],
      manual: {
        system: 'The battery lights the dash directly and feeds the pump fuse. The pump relay takes the fused feed and brings it to full level for the pump. The pump lead runs along the frame rail to the fuel pump in the tank, and the pump ground takes the return to the body. A relay clicks when it pulls in, which says only that power reached it.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Pump fuse: protects the fuel pump circuit.',
          3: 'Pump relay: switches the pump, and clicks as it pulls in.', 4: 'Pump lead: relay to the pump, along the frame rail.',
          5: 'Pump ground: return from the pump to the body, near the tank.', 6: 'Fuel pump: hums for a moment at key on.' },
        notes: ['Tip: a click you can hear is a part doing its job. It says power reached the relay, and nothing about the wiring after it.',
          'Symptom: relay clicks, pump silent. The click clears everything up to the relay.'] } },
      { herring: 'Pump relay', voices: { 'Fuel pump': 'hum' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
