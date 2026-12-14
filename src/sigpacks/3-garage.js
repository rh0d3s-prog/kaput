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
    'g-lamp': 'A five-year-old sedan pulls into the bay at dusk. With the lights on you see it at once: the left beam is a yellowish glow, the right one throws a white pool across the floor. The customer installed the new left bulb from the same pack as the right one, so the two bulbs are identical. Both sides of the car are wired the same way.',
    'g-radio': 'A delivery van with an aftermarket radio. The volume is turned all the way up and you can barely hear it, yet the dash lights are as bright as ever. An alarm was installed last month, and the installer had the trim under the steering column off. It has been dry since, so nobody has used the wipers or the washers.',
    'g-bulbs': 'A pickup that does a lot of highway miles. Two burnt-out headlight bulbs sit in a bag on the passenger seat, the glass blackened inside. The new pair glare on the shop wall, whiter than the car next to it, and the needle of the volt gauge sits well past the middle. A third pair of bulbs waits in the glove box.',
    'g-crank': 'A cold morning, and a ten-year-old hatchback that sat outside all night. Turn the key and the engine turns over in a long, slow groan before it finally catches. The battery has a date sticker from last year. Under the hood, the cable ends have a white, crusty look in more than one place.',
    'g-fan': 'A city car that runs cool on the open road and overheats in stop-and-go traffic, when no air is rushing through the radiator. Idling hot in the bay, the temperature needle climbs past the middle and the big fan behind the radiator stays still. The other shop\'s quote for a new engine computer is taped to the dash.',
    'g-nocrank': 'A family wagon that started fine yesterday. Today, key to start, and nothing: no click, no whirr, no sound at all from under the hood, though the dash lights up as normal. The other shop\'s quote for a new starter motor is on the passenger seat.',
    'g-wipers': 'A rainy afternoon. On every speed the wipers sweep, stop where they should not, then jerk into motion again. The blades are new and the arms are tight on their posts. The motor itself sounds healthy whenever it does run.',
    'g-blower': 'A minivan on a cold morning, the windows starting to fog. The fan switch on the dash turns through every speed and nothing moves behind the vents. The horn sounds strong when you press it, and the dash is bright. The relays sit in a cluster deep behind the glove box and the feed to them runs inside the dash, so getting a probe on either means pulling trim.',
    'g-fuelpump': 'A small hatchback that cranks strongly but will not catch. With the key on there is a crisp click from the relay panel under the hood, then silence where the pump should whir for a second or two. The fuel gauge reads half full. The car was up on a jack last week for an exhaust repair, and the jack sat near the back of the fuel tank.'
  };
  // The work order: questions the customer can be asked, and what they answer. The first question is free, each later
  // one costs a minute. Answers are what the customer knows: sometimes a real clue (what changed), never the answer.
  var QUESTIONS = {
    'g-lamp': [['When did you first notice it?', 'Last month, after I took it through a car wash. Changing the bulb did not help.'],
      ['Is it dim all the time?', 'All the time, on low beam and high beam.'], ['Has anyone worked on the car lately?', 'Only me, changing that bulb.']],
    'g-radio': [['When did it start?', 'About a week after the alarm went in, I think.'], ['Does it change with anything you switch on?', 'I have not noticed. The wipers and washers have not been on since.'],
      ['Any other problems?', 'None at all.']],
    'g-bulbs': [['How long does a set of bulbs last?', 'A month or two, then one pops, then the other.'], ['Anything else odd?', 'The battery smells a little like rotten eggs some days.'],
      ['Any work done on the car?', 'Nothing I know of. I bought it used last spring.']],
    'g-crank': [['Is it worse when it is cold?', 'Much worse on cold mornings. Warm, it is only a little slow.'], ['How old is the battery?', 'A year. A shop tested it last week and said it was fine.'],
      ['Any work on the car lately?', 'No. I cleaned the battery terminals myself a while back.']],
    'g-fan': [['When does it overheat?', 'Only in traffic or at lights. On the highway it is fine.'], ['Have you ever heard the fan come on?', 'Never, not even after a long drive.'],
      ['Any work done on the car?', 'The radiator was replaced last year. They had to unclip some wiring to get it out.']],
    'g-nocrank': [['Do you hear a click when you turn the key?', 'Nothing at all. Not a click.'], ['Any work done lately?', 'An oil change two days ago, from underneath.'],
      ['Do the lights and the radio work?', 'Everything else works fine.']],
    'g-wipers': [['Does it happen at every speed?', 'Every speed, even on the slow setting.'], ['When did it start?', 'After a new horn button was installed. They had the steering column cover off.'],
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
      'A headlight circuit is a loop. Current leaves the battery, passes the light switch and the lamp fuse, and splits to a wire for each lamp. It goes through the bulb, and returns through a ground wire bolted to the metal body. Every part of the loop counts, including the return.\n\n' +
      'The left ground had corroded, likely helped by the car wash. A corroded joint resists current, so voltage is lost there and the left bulb gets less than the right. The right lamp shares the battery, switch and fuse, so its bright glow clears them. A technician does a voltage drop test: with the lights on, a meter from the lamp ground terminal to the battery negative post should read near zero. A few tenths of a volt or more means a bad ground.\n\n' +
      'Grounds are the most forgotten wires on a car. Clean the bolt, the eyelet and the metal under it until they are bright.'],
    'g-radio': ['How a short on a shared fuse drags its neighbors',
      'Many car circuits share a fuse. Here the ignition feed lights the dash and feeds the accessory fuse, and three wires share it: the radio, the wipers and the washer pump. Each wire is live right up to its switch, even with the switch off.\n\n' +
      'The wiper wire had chafed through its insulation under the steering column, where the trim had been off, and it was leaking current into the metal body. That draw pulled the fuse output down, and the radio lost volume. A dead short would usually blow the fuse, but a partial one can pull the voltage down without blowing it. A technician switches the other circuits on and watches what changes, then unplugs one branch at a time. When the radio comes back, the last branch unplugged was pulling it down.\n\n' +
      'Fitting extras under the dash often pinches or chafes the wiring there. Check it after any such work.'],
    'g-bulbs': ['How a charging system holds its voltage',
      'With the engine running, the alternator makes the power, and its output rises with engine speed. The voltage regulator controls the alternator so the system stays at roughly 13.5 to 14.7 volts whatever the engine is doing. It measures the system through a sense wire and its own ground, and the battery steadies what comes out.\n\n' +
      'The regulator no longer held the voltage down, so the alternator pushed well above normal. The volt gauge sat high, the lamps glared, and the filaments burned out in weeks. The rotten egg smell was the battery boiling. A poor sense wire, regulator ground or battery connection can do the same, so a technician checks those first, then measures at the battery at a fast idle. Well above 15 volts means overcharging.\n\n' +
      'An overcharged battery gives off hydrogen, which can explode. Ventilate, keep sparks away, and fix the charging before fitting another battery.'],
    'g-crank': ['How a starter circuit works',
      'A starter motor needs a huge current, often 100 to 200 amps, for a few seconds. It gets it through heavy cables: the main cable, the heavy switch the key closes, the starter cable, and the ground cable that brings the current back through the engine block. The dash lights draw only a few amps and run straight off the battery.\n\n' +
      'The ground cable end had corroded. At a few amps a poor joint loses almost nothing, so the dash stayed bright. At starter current the same joint loses several volts, so the starter turned slowly, worse in the cold when thick oil needs more current. The battery tested fine because it was fine. A technician measures the voltage drop across each cable while the engine cranks. More than about half a volt across one cable means it is bad.\n\n' +
      'Take the negative battery cable off first and put it back last, so a slipped wrench cannot short the battery to the body.'],
    'g-fan': ['How the engine computer runs the radiator fan',
      'At speed, air rushing through the radiator cools the engine. In traffic an electric fan has to pull it through. A coolant sensor reports to the gauge and the engine computer. When the engine is hot, the computer sends a command down a wire to the fan relay, which switches the heavy fan current from the fused feed. The relay runs the fan only with both the feed and the command.\n\n' +
      'The fan command wire had broken where the wiring was unclipped for the radiator job. The computer sent the command, but it never reached the relay, so the fan stayed still at every stop. A new computer would send the same command into the same broken wire. A technician checks the computer output first: a command leaving it clears the box. If it leaves the computer but never gets to the relay, the fault is in the wire.\n\n' +
      'Never open a hot radiator cap. The coolant is under pressure and can scald.'],
    'g-nocrank': ['How the key signal reaches the starter',
      'The key does not carry starter current. It sends a small signal to a start relay in the fuse box. The relay passes a stronger signal down the trigger wire to the starter solenoid, a heavy switch on the starter. The solenoid connects the battery to the motor and pushes the starter gear into the flywheel, usually with a loud click.\n\n' +
      'The trigger wire had been damaged during the oil change, so the start signal never reached the solenoid. No signal means no click and no crank, while everything else worked. A new starter would have waited for the same missing signal. A technician checks for voltage at the small solenoid terminal with the key held in start. None there clears the starter, and the search moves back toward the relay and the key switch.\n\n' +
      'No click at all usually means no signal. A click with no crank points more toward the solenoid, the motor or the main cables.'],
    'g-wipers': ['Why a loose contact makes wipers stutter',
      'The wiper motor gets its power from the battery through the wiper fuse, then the wiper feed up through the steering column to the stalk switch. The motor wire runs from the switch to the motor. A motor needs an unbroken supply to keep turning. Every connector on the way must hold firmly.\n\n' +
      'The wiper feed was disturbed when the column cover came off for the horn button, and it kept losing contact and finding it again. Each break stops the motor for a moment, so the wipers stuttered at every speed. A meter reads an average and can look normal at the bad point. A scope shows the gaps. A technician also does a wiggle test, flexing the harness and connectors one at a time while watching the wipers. The stutter gets worse at the bad spot.\n\n' +
      'Intermittent faults usually live near the last place someone worked. Ask what was touched recently.'],
    'g-blower': ['How a relay switches a heavy load',
      'A blower motor draws a lot of current, too much for a small dash switch. So a relay carries it. A small electromagnet inside pulls a heavier contact closed with the key on, and that contact feeds the fan switch and the blower from the cabin fuse. Here the blower and the horn each have a relay, side by side in one cluster, fed by the same fuse.\n\n' +
      'The blower relay had failed, so the blower got nothing. The horn worked, which proved the shared fuse and feed were good. A healthy relay clicks when it switches on, and you can hear or feel it through the cover. The blower relay stayed silent, so the fault was there, not in the fan switch or the year-old blower. Mechanics also swap a suspect relay with an identical one, often the horn relay. If the fault moves with the relay, the relay is bad.\n\n' +
      'A relay swap is one of the cheapest tests on a car. Match the part numbers first.'],
    'g-fuelpump': ['What a fuel pump relay click proves',
      'When the key turns on, the engine computer switches on the fuel pump relay for a second or two to build fuel pressure. The relay switches power from the pump fuse to the pump wire, which runs along the frame to the pump inside the tank. The pump ground completes the circuit back to the body. You normally hear a short hum.\n\n' +
      'The pump ground had been damaged near the tank while the car was on the jack. The relay clicked, so it was getting power and switching. That says nothing about what comes after it. With no ground, no current could flow through the pump, so it stayed silent and the engine never got fuel. A technician checks for voltage at the pump connector at key on, then tests the ground side. With power, a good ground and still no hum, the pump itself would be bad.\n\n' +
      'Fuel vapor ignites easily. Work in fresh air with no sparks, and relieve fuel pressure before opening fuel lines.']
  };

  SC.addSet({ id: 'garage', area: 'Vehicles', title: 'In the garage', blurb: 'Car jobs in two runs, each easiest first: seven with the meter, then two where your ears do part of the work. Every one is a real complaint a mechanic hears, and a move they use to find it.', jobs: [

    // 1. Compare with the other side: a car carries its own working example. The right lamp clears everything shared.
    job('g-lamp', 'car', [['Left lamp', 'dim'], ['Right lamp', 'steady']], { title: 'One dim headlight',
      story: 'The left lamp is dim and the right lamp is bright. I already put a new bulb in the left lamp.',
      parts: [p('supply', 0, 1, 'Battery'), p('switch', 1, 1, 'Light switch', [0], { on: 1 }), p('fuse', 2, 1, 'Lamp fuse', [1]),
        p('wire', 3, 0, 'Left wire', [2]), p('wire', 3, 2, 'Right wire', [2]), p('wire', 4, 0, 'Left ground', [3]), p('wire', 4, 2, 'Right ground', [4]),
        p('load', 5, 0, 'Left lamp', [5]), p('load', 5, 2, 'Right lamp', [6])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The battery feeds the light switch and then one lamp fuse. After the fuse the circuit splits into a left side and a right side, each with a wire to the lamp and a ground back to the body. The two sides are built the same, so a healthy side shows what the other should read. A lamp shows roughly what reaches it.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Light switch: dash control for both headlights.', 2: 'Lamp fuse: protects both sides.',
          3: 'Left wire: carries the fused feed to the left lamp.', 4: 'Right wire: carries the fused feed to the right lamp.',
          5: 'Left ground: return path from the left lamp to the body.', 6: 'Right ground: return path from the right lamp to the body.',
          7: 'Left lamp: bright at normal level, dim at a low level.', 8: 'Right lamp: bright at normal level, dim at a low level.' },
        notes: ['Tip: a car is full of pairs. When one side works, everything the two sides share is fine, and the working side shows what a good reading looks like.',
          'Symptom: one headlight dim, the other bright. Check only the parts on the dim side.'] } },
      { herring: 'Left lamp' }),

    // 2. Flip to see what changes: a chafed wiper wire on a shared fuse drags the radio down while the wipers are off.
    job('g-radio', 'car', [['Radio', 'dim'], ['Dash lights', 'steady']], { title: 'The radio went quiet',
      story: 'The radio has gone quiet, but the dash lights are bright. It has been dry, so the wipers and the washer pump are off. I think the radio is on its way out.',
      parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Ignition feed', [0]), p('meter', 2, 0, 'Dash lights', [1]), p('fuse', 2, 1, 'Accessory fuse', [1]),
        p('wire', 4, 0, 'Radio wire', [9]), p('wire', 4, 1, 'Wiper wire', [9]), p('load', 5, 0, 'Radio', [4]),
        p('switch', 5, 1, 'Wiper switch', [5], { on: 0 }), p('load', 6, 1, 'Wipers', [7]), p('wire', 3, 1, 'Dash splice', [3]),
        p('wire', 4, 2, 'Washer wire', [9]), p('switch', 5, 2, 'Washer switch', [10], { on: 0 }), p('load', 6, 2, 'Washer pump', [11])],
      modules: [], fault: [5, 'short'],
      manual: {
        system: 'The battery powers the ignition feed, which lights the dash and supplies the accessory fuse. Under the dash a splice joins three wires to that fuse: one to the radio, one to the wiper switch and the wipers, and one to the washer switch and its pump. A wire is live up to its switch even when the switch is off. Everything on the shared fuse gets whatever the fuse puts out.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Ignition feed: live with the key on.', 2: 'Dash lights: lit from the ignition feed.',
          3: 'Accessory fuse: shared by the radio, the wipers and the washer pump.', 4: 'Radio wire: runs behind the dash to the radio, joined on when the radio was installed.',
          5: 'Wiper wire: runs up the steering column to the wiper switch.', 6: 'Radio: the less power it gets, the quieter it plays.',
          7: 'Wiper switch: stalk control.', 8: 'Wipers: run when the switch is on.', 9: 'Dash splice: joins the three wires to the fused feed, under the steering column.',
          10: 'Washer wire: runs up the steering column to the washer switch.', 11: 'Washer switch: the button on the end of the stalk.', 12: 'Washer pump: runs when the switch is on.' },
        notes: ['Tip: when several things share a feed, switch the others on and watch. How each one runs, and how the first one changes, says which branch is pulling the feed down.',
          'Symptom: a quiet radio on a shared fuse. Causes: a loss on the way to the radio, or something else on the fuse dragging it down.'] } },
      { herring: 'Radio', voices: { Radio: 'radio' } }),

    // 2b. The comeback: the bulbs are where the trouble shows, not where it starts. A new bulb works, then dies again.
    job('g-bulbs', 'car', [['Left lamp', 'steady'], ['Right lamp', 'steady'], ['Volt gauge', 'steady']], { title: 'Third set of bulbs',
      story: 'This is the third set of headlight bulbs this year. The left lamp and the right lamp glare, and the volt gauge needle sits near the top. Just put new bulbs in.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Alternator'), p('regulator', 1, 1, 'Regulator', [0]), p('wire', 4, 1, 'Battery cable', [9]), p('meter', 5, 0, 'Volt gauge', [2]),
        p('wire', 5, 1, 'Left wire', [2]), p('wire', 5, 2, 'Right wire', [2]), p('load', 6, 1, 'Left lamp', [4]), p('load', 6, 2, 'Right lamp', [5]),
        p('wire', 2, 1, 'Sense wire', [1]), p('wire', 3, 1, 'Ground strap', [8])],
      modules: [], fault: [1, 'high'], kills: [{ p: 6 }, { p: 7 }],
      manual: {
        system: 'The alternator charges the system through the regulator, which holds the output at a normal level whatever the engine speed. The regulator measures the voltage between its sense wire and its ground strap, so a poor joint in either one makes it push the output up. That is why both are drawn in line after it. The battery cable connects the battery, which steadies the system. From there the power goes to the volt gauge and to both headlight wires. Too much voltage does not just make a lamp bright: it burns it out.',
        modules: {},
        parts: { 0: 'Alternator: its output rises and falls with engine speed.', 1: 'Regulator: holds the charging output at a normal level.',
          2: 'Battery cable: connects the battery to the charging output at the positive post. The battery steadies the system through it.', 3: 'Volt gauge: shows the system voltage.',
          4: 'Left wire: feed to the left lamp.', 5: 'Right wire: feed to the right lamp.',
          6: 'Left lamp: bright at normal level, very bright when too much reaches it.', 7: 'Right lamp: bright at normal level, very bright when too much reaches it.',
          8: 'Sense wire: tells the regulator what the system voltage is. Clipped along the firewall.', 9: 'Ground strap: regulator case to the engine block.' },
        notes: ['Tip: when a new part dies the same way as the old one, it is a victim, not the cause. Find what is feeding it too much before you replace it again.',
          'Symptom: the gauge and both lamps read high. Look at what sets the voltage, not at what shows it.'] } },
      { herring: 'Left lamp', voices: {} }),

    // 3. Walk the meter along the cable: the battery is fine by the dash, the drop is somewhere on the way.
    job('g-crank', 'car', [['Starter', 'dim'], ['Dash lights', 'steady']], { title: 'Slow crank',
      story: 'The engine groans and the starter barely turns it over. The dash lights stay bright while it cranks. The battery is only a year old, but I bet it is the battery.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('wire', 1, 1, 'Main cable', [0]), p('switch', 2, 1, 'Starter solenoid', [2], { on: 1 }),
        p('wire', 3, 1, 'Starter cable', [3]), p('wire', 4, 1, 'Ground cable', [4]), p('load', 5, 1, 'Starter', [5])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The battery feeds the dash lights directly, and the starter through a heavy circuit: the main cable, the starter solenoid, the starter cable, and the ground cable back to the engine block. The starter needs full voltage to turn the engine quickly. Any part of the heavy circuit can lose some on the way. A meter on each part shows where the voltage drops.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main cable: battery post to the starter solenoid.',
          3: 'Starter solenoid: the heavy switch the key closes, held in start.', 4: 'Starter cable: solenoid to the starter.', 5: 'Ground cable: starter to the engine block, the return path.',
          6: 'Starter: the less power it gets, the slower it cranks.' },
        notes: ['Tip: walk the meter along the path. The trouble sits between the last good reading and the first low one. Start in the middle.',
          'Symptom: slow crank with bright dash lights. The dash lights run straight off the battery, so they clear it.'] } },
      { herring: 'Battery', voices: { Starter: 'crank' } }),

    // 4. The expensive guess: a computer swap is suggested, but the fan command wire between it and the relay is at fault.
    job('g-fan', 'car', [['Radiator fan', 'dark'], ['Temp gauge', 'steady']], { title: 'Runs hot in traffic',
      story: 'In traffic the temp gauge reads hot and the radiator fan never comes on. The last shop says the engine computer needs replacing, and that is not cheap.',
      parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Ignition feed', [0]), p('wire', 2, 0, 'Sensor wire', [1]), p('fuse', 2, 2, 'Fan fuse', [1]),
        p('meter', 3, 0, 'Temp gauge', [2]), p('buffer', 3, 1, 'Fan logic', [2]), p('wire', 4, 1, 'Fan command', [5]), p('and', 5, 2, 'Fan relay', [3, 6]),
        p('load', 6, 2, 'Radiator fan', [7])],
      modules: [{ id: 'ecu', name: 'Engine computer', line: 'Reads the engine temperature and sends the fan command. Swapping it costs four tests.', parts: [5] }],
      fault: [6, 'dead'],
      manual: {
        system: 'The ignition feed powers the coolant sensor wire and the fan fuse. The temp gauge shows the sensor signal, and right now it says the engine is hot. The engine computer reads the same signal and sends a fan command down a wire to the fan relay. The relay runs the fan only when it has both the fused feed and the command. The computer is a closed box, but you can test what comes out of it (its port) from outside.',
        modules: { ecu: 'Engine computer: holds the fan logic. Test from outside: the fan logic output. Swap cost: four tests.' },
        parts: { 1: 'Ignition feed: live with the key on.', 2: 'Sensor wire: carries the coolant sensor signal.', 3: 'Fan fuse: protects the fan circuit.',
          4: 'Temp gauge: shows the sensor signal.', 5: 'Fan logic: turns a hot reading into a fan command.', 6: 'Fan command: computer to the fan relay, along the radiator support.',
          7: 'Fan relay: in the box on the radiator support. It switches on only with both the fused feed and the command.', 8: 'Radiator fan: bolted to the back of the radiator, with a plug of its own. Runs on what the relay gives it.' },
        notes: ['Tip: when someone wants to replace the most expensive box, check what goes in and out of it first. A good output from the box clears it.',
          'Symptom: the engine is hot and the fan is off. A relay needs two things; find out which one is missing.'] } },
      { herring: 'Engine computer', decoy: 'ecu', voices: { 'Radiator fan': 'fan' } }),

    // 5. Read the ports before you swap: the shop wants a new starter motor; the trigger wire between the boxes is the problem.
    job('g-nocrank', 'car', [['Starter', 'dark'], ['Dash lights', 'steady']], { title: 'Key turns, nothing happens',
      story: 'I turn the key and the starter does nothing at all. The dash lights are bright. The last shop says it needs a new starter motor.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('wire', 1, 1, 'Main cable', [0]), p('fuse', 2, 1, 'Start fuse', [2]),
        p('buffer', 4, 1, 'Start relay', [7]), p('wire', 5, 1, 'Trigger wire', [4]), p('buffer', 6, 1, 'Solenoid', [5]), p('switch', 3, 0, 'Key switch', [3], { on: 1 }),
        p('load', 7, 1, 'Starter', [6])],
      modules: [{ id: 'fusebox', name: 'Fuse box', line: 'The start fuse and the start relay. Sends the start signal down the trigger wire.', parts: [3, 4] },
        { id: 'starter', name: 'Starter motor', line: 'The solenoid and the motor. Swapping it costs four tests.', parts: [6, 8] }],
      fault: [5, 'dead'],
      manual: {
        system: 'The battery lights the dash directly and feeds the fuse box through the main cable. The start fuse feeds the key switch on the steering column, and with the key held in start the switch tells the start relay to close. The relay sends the start signal down the trigger wire, which runs along the engine to the starter motor. There the solenoid, a heavy switch, turns it into full power for the motor. Both boxes are closed, but you can test what comes out of them (their ports) from outside.',
        modules: { fusebox: 'Fuse box: start fuse and start relay. Test from outside: the fuse output and the relay output.',
          starter: 'Starter motor: solenoid and motor. Test from outside: the starter itself. Swap cost: four tests.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main cable: battery to the fuse box, along the inner fender.', 3: 'Start fuse: protects the start circuit.',
          4: 'Start relay: sends the start signal while the key switch feeds it.', 5: 'Trigger wire: fuse box to the solenoid, along the engine.',
          6: 'Solenoid: on the starter, low on the engine. Turns the start signal into full power.', 7: 'Key switch: on the steering column, held in start.',
          8: 'Starter: low on the engine, next to the oil pan. Turns the engine.' },
        notes: ['Tip: a new starter motor is expensive. Before you swap a box, read the wire that feeds it. If the feed never arrives, the box is not the problem.',
          'Symptom: no crank, dash bright. The bright dash clears the battery.'] } },
      { herring: 'Starter motor', decoy: 'starter', voices: { Starter: 'crank' } }),

    // 6. The scope: the wipers get the full level, so every meter reading is normal. Only the shape says where it skips.
    job('g-wipers', 'car', [['Wipers', 'flickering'], ['Dash lights', 'steady']], { title: 'Wipers stutter',
      story: 'The wipers stutter and skip, even on the fastest setting. The dash lights are steady. I cleaned the blades and it made no difference.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Wiper fuse', [0]), p('wire', 2, 1, 'Wiper feed', [2]),
        p('switch', 3, 1, 'Wiper switch', [3], { on: 1 }), p('wire', 4, 1, 'Motor wire', [4]), p('load', 5, 1, 'Wipers', [5])],
      modules: [], fault: [3, 'gappy'],
      manual: {
        system: 'The battery lights the dash and feeds the wiper fuse. The wiper feed runs from the fuse to the stalk switch, and the motor wire from the switch to the wiper motor. The motor runs on whatever comes through that chain. A meter shows only how much power there is. A scope also shows the pattern: steady, rough, full of gaps and so on.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Wiper fuse: held by a spring clip at each end.',
          3: 'Wiper feed: fuse to the stalk switch, through the steering column.', 4: 'Wiper switch: stalk control.', 5: 'Motor wire: switch to the wiper motor.',
          6: 'Wipers: run on what they receive.' },
        notes: ['Tip: when something stutters at full strength, the amount of power is fine, and a meter will say so everywhere. The scope costs two tests and shows where the pattern changes.',
          'Symptom: wipers stutter at every speed. Causes: noise on the line, or a contact that keeps dropping out.'] } },
      { voices: { Wipers: 'wiper' } }),

    // Senses, used sparingly. 7. Listen where the meter cannot reach: the relays sit in a closed cluster behind the dash.
    // Nothing smells or looks wrong, the working horn clears the shared feed, and the relay's missing click sets it apart from the fan switch and the blower.
    job('g-blower', 'car', [['Blower', 'dark'], ['Horn', 'steady'], ['Dash lights', 'steady']], { title: 'No air from the vents',
      story: 'The heater blower quit on the way here, not a whisper from it. The horn still works and the dash lights are bright. The blower is only a year old.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Cabin fuse', [0]), p('wire', 2, 1, 'Cabin feed', [2], { b: 1 }),
        p('buffer', 3, 1, 'Blower relay', [3], { b: 1 }), p('load', 5, 1, 'Blower', [8]), p('buffer', 3, 2, 'Horn relay', [3]), p('load', 4, 2, 'Horn', [6]),
        p('switch', 4, 1, 'Fan switch', [4], { on: 1 })],
      modules: [{ id: 'RC', name: 'Relay cluster', line: 'The blower and horn relays, behind the glove box.', parts: [4, 6] }], fault: [4, 'dead'], free: [{ p: 5, s: 'sound' }],
      manual: {
        system: 'The battery feeds the cabin fuse, and the cabin feed carries it into the dash. There it splits to two relays: one for the blower and one for the horn. Each relay takes a small feed and passes on full power, and the blower relay feeds the fan switch on the dash, which passes it on to the blower. The feed and the relay cluster sit deep behind the glove box, so a meter on them costs an extra test. A part you cannot reach with a probe can still be heard or felt, and anything that smells or looks wrong is noticed as soon as you get close.',
        modules: { RC: 'Relay cluster: the blower and horn relays in one housing behind the glove box. Open it to reach either relay.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Cabin fuse: protects the blower and the horn.',
          3: 'Cabin feed: fuse to the relay cluster, inside the dash.', 4: 'Blower relay: switches on with the key and feeds the fan switch, in the cluster behind the glove box.',
          5: 'Blower: runs on what the fan switch gives it.', 6: 'Horn relay: switches the horn, in the same cluster.', 7: 'Horn: sounds on what its relay gives it.',
          8: 'Fan switch: the speed control on the dash, set to a speed.' },
        notes: ['Tip: when the meter is hard to get to, use your ears. A working relay clicks when it is told to switch, and you can hear that through the cluster cover.',
          'Symptom: blower silent, horn fine. The horn shares the fuse and the feed, so it clears them for free.'] } },
      { herring: 'Blower', voices: { Blower: 'fan' } }),

    // 8. The customer's guess, and a sound that misleads: the relay clicks at key on, which only says its coil got
    // power. The pump stays silent because of what comes after the relay.
    job('g-fuelpump', 'car', [['Fuel pump', 'dark'], ['Dash lights', 'steady']], { title: 'Cranks but will not start',
      story: 'Key on, the pump relay clicks every time, but the fuel pump never hums and it will not start. The dash lights are bright. I bet the pump relay is bad.',
      parts: [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Pump fuse', [0]), p('buffer', 2, 1, 'Pump relay', [2]),
        p('wire', 3, 1, 'Pump wire', [3]), p('wire', 4, 1, 'Pump ground', [4]), p('load', 5, 1, 'Fuel pump', [5])],
      modules: [], fault: [5, 'dead'], free: [{ p: 6, s: 'sound' }, { p: 3, s: 'sound' }],
      manual: {
        system: 'The battery lights the dash directly and feeds the pump fuse. The pump relay takes power from the fuse and switches it on to the pump. The pump wire runs along the frame rail to the fuel pump in the tank, and the pump ground carries the current back to the body. A relay clicks when it switches on. On this car the click clears the relay and what feeds it, but says nothing about the wiring after it.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Pump fuse: protects the fuel pump circuit.',
          3: 'Pump relay: switches the pump, and clicks as it switches on.', 4: 'Pump wire: relay to the pump, along the frame rail and over the tank.',
          5: 'Pump ground: return from the pump to the body, near the tank.', 6: 'Fuel pump: hums for a moment at key on.' },
        notes: ['Tip: a click you can hear is a part doing its job. It clears the relay and what feeds it, and says nothing about the wiring after it.',
          'Symptom: relay clicks, pump silent. The click clears the relay and everything before it.'] } },
      { herring: 'Pump relay', voices: { 'Fuel pump': 'hum' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
