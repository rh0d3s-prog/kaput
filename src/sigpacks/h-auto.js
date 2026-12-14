/* Signal set: Second opinion, the hard set of the Auto shop (grades 3 and 4; rules in test/test-hard-sets.js, pars pinned
   in test/fixtures/hard/auto.json). Cars that have been to two shops already: the code is real and names the part that
   noticed, not the part at fault. Each board has its own layout and its own trap:
     hau-pedal  two tracks that must agree, and the code names the throttle   hau-key    two dead systems share one go-ahead
     hau-drain  a draw with the key off, found by pulling fuses               hau-coil   the dead part kills what drives it
     hau-lean   a measurement that is low but believable                      hau-quote  stored codes on a healthy car
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, text, rig, more) {
    rig.skin = 'car';
    var j = { id: id, skin: 'car', grade: grade, move: move, says: says, scene: text.scene, rig: rig, how: { h: text.how[0], b: text.how.slice(1).join('\n\n') } };
    if (text.ask) { j.questions = text.ask.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-auto', shop: 'auto', area: 'Vehicles', title: 'Second opinion', blurb: 'Cars that have been to two shops already. The codes are real, and they point the wrong way.', jobs: [

    // The pedal has two position tracks and the computer wants them to agree. Either one low gives the same limp mode and
    // the same code, which names the throttle. The other track is the reference.
    job('hau-pedal', 3, 'compare', [['Engine', 'dim'], ['Dash lights', 'steady']], {
      scene: 'A mid-size sedan towed in from its second shop, which put in its second new throttle body. The scan tool shows one code: throttle and pedal positions do not agree. Both shops read the word throttle and stopped there. Press the pedal to the floor and the engine only creeps up to a fast idle, the way the computer holds it when it does not trust what it is told.',
      ask: [['What has been replaced?', 'The throttle body, twice. The second one came from the dealer.'], ['Does it ever run right?', 'For a minute sometimes, then it goes back to crawling.']],
      how: ['Why a gas pedal has two sensors',
        'On most modern cars no cable joins the pedal to the engine. The pedal has two position sensors, called tracks, each with its own feed and its own wire back, and the computer compares them. If they disagree it cannot tell which one is lying, so it holds the engine near idle. Drivers call it limp mode.',
        'The code said two parts did not agree, and both shops replaced the throttle, the part at the far end of the chain. Here the second track on the pedal was reading low. The first track gave the clue: make the same test at the same place on each side, and follow the side that differs. The feed into that track was good and its output was not.',
        'A mechanic replaces the pedal unit and checks that both tracks sweep smoothly together.'] },
      { title: 'Limp mode, third visit',
        story: 'It crawls. Foot to the floor and the engine barely picks up, with the dash lights all normal. Two shops, two new throttle bodies, and the same code came back both times.',
        parts: [p('supply', 0, 2, 'Battery'), p('load', 1, 0, 'Dash lights', [0]), p('regulator', 1, 2, 'Sensor supply', [0]),
          p('wire', 2, 1, 'Feed one', [2]), p('wire', 3, 1, 'Track one', [3]), p('wire', 4, 1, 'Wire one', [4]),
          p('wire', 2, 3, 'Feed two', [2]), p('wire', 3, 3, 'Track two', [6]), p('wire', 4, 3, 'Wire two', [7]),
          p('and', 5, 2, 'Pedal check', [5, 8]), p('wire', 6, 2, 'Throttle motor', [9]), p('load', 7, 2, 'Engine', [10])],
        modules: [], fault: [7, 'weak'],
        manual: {
          system: 'A small regulator inside the engine computer powers the gas pedal. The pedal has two position sensors, called tracks, and each has its own feed and its own wire back to the computer. The computer compares the two and passes on the lower one, since that is the safer one to believe. Its answer drives the throttle motor, and the engine follows the throttle.',
          modules: {},
          parts: { 0: 'Battery: feeds the car.', 1: 'Dash lights: lit from the battery.', 2: 'Sensor supply: holds a steady feed for both pedal tracks.', 3: 'Feed one: carries the sensor supply to the first track.',
            4: 'Track one: the first position track on the pedal, pedal pressed.', 5: 'Wire one: the first track back to the computer.', 6: 'Feed two: carries the sensor supply to the second track.',
            7: 'Track two: the second position track on the pedal, pedal pressed.', 8: 'Wire two: the second track back to the computer.', 9: 'Pedal check: the part of the computer that needs both tracks and passes on the lower one.',
            10: 'Throttle motor: opens the throttle plate, replaced last month.', 11: 'Engine: how hard the engine pulls with the pedal down.' },
          notes: ['Tip: when there are two of something, measure the same point on both. The one that differs is the one to follow.', 'Symptom: low power with the pedal pressed. Causes: anything from the sensor supply to the throttle.'] } },
      { herring: 'Throttle motor' }),

    // Key off, everything off, and the battery still drains. Pull a fuse and watch the meter. A relay contact has its own
    // power feed, so pulling that feed stops the draw even though the key side is fine.
    job('hau-drain', 3, 'flip', [['Battery draw', 'steady']], {
      scene: 'A station wagon that has had two batteries and an alternator since spring. It charges well and starts well, then is flat after three nights in the garage. You have waited an hour with the doors shut so every computer could go to sleep. The meter in the battery cable still shows a steady draw with the key off and nothing running.',
      ask: [['What do you leave plugged in?', 'Nothing. I unplugged the phone charger after the first battery.'], ['Anything odd in the car?', 'The dog loves the back seat. It is always warm there.']],
      how: ['How pulling fuses finds a battery drain',
        'A parked car still uses a trickle of power, but a healthy one settles to almost nothing once its computers sleep. The test is a meter in the battery cable and one fuse pulled at a time. When the reading falls, the drain is on that fuse. The fuse itself is innocent: it only names the branch.',
        'Here the draw fell when the heated seat fuse was out, and turning the key made no difference. That left the relay on that branch. Its contacts had welded together, so it passed power with nothing telling it to. The seat stayed warm all night, every night, and the new alternator and batteries never touched the cause.',
        'A mechanic replaces the relay, checks the seat heater for what overloaded it, and measures the draw again after the car has slept.'] },
      { title: 'Flat after three nights',
        story: 'Two batteries and an alternator, and it is still flat after three nights. The last shop measured a battery draw with everything switched off and could not say where it goes.',
        parts: [p('supply', 0, 2, 'Battery'),
          p('switch', 1, 0, 'Fuse four', [0], { on: 1 }), p('switch', 1, 1, 'Key switch', [0], { on: 0 }), p('switch', 1, 3, 'Fuse nine', [0], { on: 1 }), p('switch', 1, 5, 'Fuse twelve', [0], { on: 1 }),
          p('switch', 3, 0, 'Trunk switch', [1], { on: 0 }), p('wire', 2, 1, 'Key feed', [2]),
          p('buffer', 3, 3, 'Seat relay', [6, 3], { u: ['power'], s: 1 }), p('buffer', 3, 5, 'Audio relay', [6, 4], { u: ['power'], s: 1 }),
          p('or', 4, 1, 'Cabin splice', [5, 7]), p('or', 5, 2, 'Cable clamp', [9, 8]), p('meter', 6, 2, 'Battery draw', [10])],
        modules: [], fault: [7, 'stuck'],
        manual: {
          system: 'The battery feeds three fused branches: the trunk light, the heated seat and the audio amplifier. The trunk light has a switch on the lid. The seat and the amplifier each have a relay, which takes its power from the fuse and its orders from the key. The meter is clamped around the battery cable, so it reads whatever the three are using. With the key off and the trunk shut, all three are at rest.',
          modules: {},
          parts: { 0: 'Battery: new this month.', 1: 'Fuse four: feeds the trunk light. Pull it to cut that branch.', 2: 'Key switch: off.', 3: 'Fuse nine: feeds the heated seat side. Pull it to cut that branch.',
            4: 'Fuse twelve: feeds the amplifier. Pull it to cut that branch.', 5: 'Trunk switch: closes when the trunk lid is up. The lid is down.', 6: 'Key feed: tells both relays that the key is on.',
            7: 'Seat relay: passes fuse power to the seat heater when the key feed tells it to. Molded into the fuse block, so a meter cannot reach it.', 8: 'Audio relay: passes fuse power to the amplifier when the key feed tells it to. Molded into the fuse block, so a meter cannot reach it.',
            9: 'Cabin splice: joins the trunk and seat branches behind the kick panel.', 10: 'Cable clamp: joins every branch at the battery cable.', 11: 'Battery draw: what is leaving the battery right now.' },
          notes: ['Tip: pull one fuse, watch the meter, put it back. If the reading falls, the draw is on that branch. If it stays the same, that branch is fine.', 'Symptom: a steady draw with the key off. Causes: anything that passes power when it is told to be off.'] } },
      { herring: 'Battery' }),

    // Both banks lean means something both share: too little fuel delivered, or too little asked for. The fuel side tests
    // well, so the number the computer works from is the one to doubt.
    job('hau-lean', 4, 'twoneeds', [['Engine', 'dim']], {
      scene: 'A crossover with two lean codes, one for each side of the engine, and two new oxygen sensors that changed nothing. It idles fairly well and falls flat on hills. The owner drives gravel roads and put in an oiled racing air filter last summer. The second shop wants to replace the fuel pump. Every number on the scan tool looks believable, and not one is out of its range.',
      ask: [['What did the first shop do?', 'New oxygen sensors on both sides. The lean codes were back in two days.'], ['What have you changed on it?', 'Just the filter. It is the washable kind you spray with oil.']],
      how: ['Why a sensor can lie without setting a code',
        'The engine computer measures the air coming in and orders fuel to match. If the airflow sensor reports less air than there is, the computer orders too little fuel, and the engine runs lean. A lean code on both sides of the engine at once says the cause is something they share.',
        'The oxygen sensors were the messengers: they reported the lean mix correctly. The injectors need two things, fuel at pressure and an order from the computer. The fuel side read good all the way, so the order was low, and it was followed back to the airflow sensor. A film of filter oil and dust had made it read a little low. It was still in range, so it never set a code of its own.',
        'A mechanic cleans it with the proper spray or replaces it, then watches the fuel correction settle.'] },
      { title: 'Lean codes on both sides',
        story: 'The engine falls flat on hills, and the codes say both sides run lean: too little fuel. New oxygen sensors did nothing. Now they want to replace the fuel pump. Is that really it?',
        parts: [p('supply', 0, 1, 'Fuel tank'), p('wire', 1, 1, 'Fuel pump', [0]), p('wire', 2, 1, 'Fuel filter', [1]), p('wire', 3, 1, 'Fuel line', [2]),
          p('supply', 0, 3, 'Outside air'), p('wire', 1, 3, 'Air filter', [4]), p('wire', 2, 3, 'Intake duct', [5]), p('wire', 3, 3, 'Airflow sensor', [6]), p('wire', 4, 3, 'Sensor wire', [7]), p('wire', 5, 3, 'ECU', [8]),
          p('and', 6, 2, 'Injectors', [3, 9]), p('load', 7, 2, 'Engine', [10])],
        modules: [], fault: [7, 'weak'],
        manual: {
          system: 'The fuel pump pushes fuel from the tank through a filter and a line to the injectors. On the other side, outside air comes in through the filter and the duct, and a sensor in the duct reports how much is passing. The computer reads that report and orders fuel to match. The injectors need both fuel at pressure and an order, and the weaker of the two sets how much they give. The engine shows what it gets.',
          modules: {},
          parts: { 0: 'Fuel tank: half full.', 1: 'Fuel pump: in the tank, the part the last shop quoted.', 2: 'Fuel filter: under the floor.', 3: 'Fuel line: runs to the injector rail.',
            4: 'Outside air: what the engine breathes.', 5: 'Air filter: the washable kind, oiled last summer.', 6: 'Intake duct: from the filter box to the engine.', 7: 'Airflow sensor: sits in the duct and reports how much air goes past.',
            8: 'Sensor wire: carries the report to the computer.', 9: 'ECU: the engine computer. It orders fuel to match the air it is told about.', 10: 'Injectors: deliver fuel when they have pressure and an order.', 11: 'Engine: how it pulls on a hill.' },
          notes: ['Tip: a part that needs two things can give no more than the weaker one allows. Read both sides before you blame the costly one.', 'Symptom: lean on both sides, no power on hills. Causes: too little fuel sent, or too little ordered.'] } },
      { herring: 'Fuel pump' }),

    // A shorted coil pulls down the driver that feeds it, and burns the next computer too. The driver reads low, which looks
    // like a tired computer until you read the coil.
    job('hau-coil', 4, 'upstream', [['Outer pair', 'dark'], ['Inner pair', 'steady']], {
      scene: 'A four-cylinder pickup with a rebuilt engine computer, and a second rebuilt computer in a box on the seat. Cylinders one and four do not fire, so it shakes and smells of raw gas. The code names the ignition driver inside the computer. The first rebuilt unit fixed it for nine days. The computer sits behind the glovebox under a bolted cover.',
      ask: [['What did the first computer change?', 'It ran perfectly for nine days, then the same two cylinders quit.'], ['Who built it?', 'A good outfit. They found the same driver burned in both.']],
      how: ['Why the second computer burned too',
        'The engine computer switches each ignition coil through a small electronic driver. A healthy coil limits how much current passes. If the windings inside it touch, the coil takes far more than the driver was made for, and the driver overheats.',
        'The code was honest: that driver was in trouble. But both computers had burned in the same spot, and a part that keeps dying is usually being killed. Read at the plug, the driver on the sick side was low and its twin was normal. A tired driver would still give a little spark. This side had none at all, because the coil was swallowing what came in. It had shorted inside.',
        'A mechanic replaces the coil first, checks its twin in the pack, and only then puts in a computer.'] },
      { title: 'Two computers, same two cylinders',
        story: 'The outer pair of cylinders quit again and the inner pair is fine. A rebuilt computer cured it for nine days. The code says driver circuit, so I bought another computer. Just swap it in.',
        parts: [p('supply', 0, 2, 'Battery'), p('wire', 1, 2, 'Main relay', [0]), p('wire', 2, 2, 'Board feed', [1]), p('wire', 3, 1, 'Driver one', [2]), p('wire', 3, 3, 'Driver two', [2]),
          p('wire', 4, 1, 'Left coil', [3], { b: 1 }), p('wire', 5, 1, 'Left wire', [5], { b: 1 }), p('wire', 6, 1, 'Left plug', [6]), p('load', 7, 1, 'Outer pair', [7]),
          p('wire', 4, 3, 'Right coil', [4], { b: 1 }), p('wire', 5, 3, 'Right wire', [9], { b: 1 }), p('wire', 6, 3, 'Right plug', [10]), p('load', 7, 3, 'Inner pair', [11])],
        modules: [{ id: 'ecu', name: 'Engine computer', line: 'A sealed unit behind the glovebox. Both coil drivers can be read at its plug.', parts: [2, 3, 4], swap: { min: 40, usd: 480 } }],
        fault: [5, 'short'], kills: [{ m: 0 }],
        manual: {
          system: 'The main relay powers the engine computer. Inside it, one board feeds two drivers, and each driver switches one of the two coils in a pack under the intake. A coil turns that into a spark for two cylinders at once, and it runs through the wires to their plugs. A pair with no spark makes no power. Each driver comes out at the plug on the side of the computer, where it can be read with the cover on.',
          modules: { ecu: 'Engine computer: the board and the two coil drivers. Test from outside: both drivers.' },
          parts: { 0: 'Battery: feeds the truck.', 1: 'Main relay: powers the engine computer.', 2: 'Board feed: inside the computer, feeds both drivers.', 3: 'Driver one: switches the coil on the left of the pack.', 4: 'Driver two: switches the coil on the right of the pack.',
            5: 'Left coil: makes the spark for cylinders one and four. Under the intake: reading it costs one more.', 6: 'Left wire: carries the spark to plugs one and four. It starts under the intake: reading it costs one more.', 7: 'Left plug: plugs one and four.', 8: 'Outer pair: cylinders one and four.',
            9: 'Right coil: makes the spark for cylinders two and three. Under the intake: reading it costs one more.', 10: 'Right wire: carries the spark to plugs two and three. It starts under the intake: reading it costs one more.', 11: 'Right plug: plugs two and three.', 12: 'Inner pair: cylinders two and three.' },
          notes: ['Tip: when the new part dies like the old one, find out what is killing it before you spend another.', 'Symptom: two cylinders do not fire. Causes: their driver, or anything that driver feeds.'] } },
      { herring: 'Engine computer', decoy: 'ecu' }),

    // No fuel and no spark at once. Two systems rarely go together; what they share is the go-ahead from the security side.
    job('hau-key', 4, 'split', [['Starter', 'steady'], ['Fuel pump', 'dark'], ['Ignition coil', 'dark']], {
      scene: 'A compact hatchback on a tow dolly. It cranks fast and never catches. The first shop found a code for the pump relay circuit and put in a relay, then a pump. The second shop found there was no spark either and quoted a set of coils. The steering column covers have been off once already, for a stereo, and one screw is missing.',
      ask: [['When did it start?', 'The week after the stereo went in. At first it would catch on the third try.'], ['Do you have a second key?', 'Yes, and it does the same thing.']],
      how: ['Why a car can crank and have nothing else',
        'A car with a coded key asks two questions. The starter only needs the key to turn. Fuel and spark need more: a ring around the lock reads a chip in the key, and only a known key makes the body module send the go-ahead. Without it, the computer holds back fuel and spark together.',
        'The code for the pump relay was true, because the relay was never switched on. But two systems quit on the same day, and that points at what they share. The power side was good, so the go-ahead was followed back: nothing left the module, and nothing went into it. The wire from the key reader had parted behind the column cover.',
        'A mechanic repairs the wire, secures it clear of the moving column, and tries every key.'] },
      { title: 'Cranks all day, never starts',
        story: 'The starter spins fine but it never starts. The fuel pump is silent, and it is a new one. The second shop says the ignition coil gets nothing either. How can both go at once?',
        parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 0, 'Key switch', [0], { on: 1 }), p('load', 2, 0, 'Starter', [1]),
          p('fuse', 1, 1, 'Security fuse', [0]), p('wire', 2, 1, 'Key reader', [3], { b: 1 }), p('wire', 3, 1, 'Reader wire', [4], { b: 1 }), p('buffer', 4, 1, 'Body module', [5]), p('wire', 5, 1, 'Go signal', [6]),
          p('fuse', 1, 4, 'Engine fuse', [0]), p('wire', 2, 4, 'Engine relay', [8]),
          p('and', 6, 1, 'Pump relay', [7, 9]), p('load', 7, 1, 'Fuel pump', [10]), p('and', 6, 3, 'Spark driver', [7, 9]), p('load', 7, 3, 'Ignition coil', [12])],
        modules: [], fault: [5, 'dead'],
        manual: {
          system: 'Turning the key runs the starter directly. At the same time a reader in the lock looks for the chip in the key and reports to the body module, a small computer. A known key makes the module send one go-ahead to the engine side. The fuel pump relay and the spark driver each need two things, the go-ahead and power from the engine relay. If either is missing, that system stays off.',
          modules: {},
          parts: { 0: 'Battery: feeds everything.', 1: 'Key switch: turned to start.', 2: 'Starter: cranks the engine.', 3: 'Security fuse: feeds the key reader.', 4: 'Key reader: the ring around the lock that reads the chip in the key. Under the column covers: reading it costs one more.',
            5: 'Reader wire: carries the reader signal to the body module. Under the column covers: reading it costs one more.', 6: 'Body module: sends the go-ahead at full strength when it hears a known key.', 7: 'Go signal: carries the go-ahead to the engine side.',
            8: 'Engine fuse: feeds the engine relay.', 9: 'Engine relay: powers the fuel and spark side, key on.', 10: 'Pump relay: runs the pump when it has power and the go-ahead.',
            11: 'Fuel pump: in the tank, replaced last week.', 12: 'Spark driver: fires the coils when it has power and the go-ahead.', 13: 'Ignition coil: the coils at the plugs.' },
          notes: ['Tip: two systems that stop on the same day are more likely to share one cause than to have two. Test what they share, near the middle.', 'Symptom: cranks, no fuel and no spark. Causes: anything both of them depend on.'] } },
      { herring: 'Fuel pump' }),

    // A healthy car: the codes were stored while the battery was flat. Every function has to be seen to work.
    job('hau-quote', 4, 'every', [['Dash lights', 'steady']], {
      scene: 'A seven-seat family van with eleven stored codes, most of them saying one computer lost touch with another. The first shop quoted a body module and the second quoted two. The owner mentions that the battery went flat last month after a camping weekend and a neighbor jump-started it. It has driven fine since. The codes have never been cleared, and nobody has tried each thing in turn.',
      ask: [['Has anything stopped working?', 'Not that I noticed. It was the printout that scared me.'], ['When was the battery replaced?', 'The day after the jump start. All the codes are from that morning.']],
      how: ['Why a stored code is not a fault',
        'A code is a note a computer writes to itself, and it stays until someone erases it. When the battery sags during a jump start, the computers drop out one after another, and each one notes that it lost the others. The next day everything works and the notes are still there.',
        'This van had nothing wrong with it. All the codes were dated the morning of the flat battery. To be sure, every function was switched on and watched: the windows, the wipers and the headlights. Each proved its own branch and the body module behind it. Only then could the van go home without a new module.',
        'A technician erases the codes, drives it, and scans again. A code that comes back is worth chasing.'] },
      { title: 'Eleven codes and two quotes',
        story: 'Two shops printed eleven codes and both want to sell me a computer. The dash lights look normal and it drives fine. Is anything really wrong with it?',
        parts: [p('supply', 0, 2, 'Battery'), p('load', 1, 0, 'Dash lights', [0]), p('fuse', 1, 2, 'Main fuse', [0]), p('wire', 2, 1, 'Door feed', [2]), p('buffer', 2, 3, 'Body module', [2]),
          p('switch', 3, 2, 'Window button', [4], { on: 0 }), p('switch', 3, 4, 'Wiper stalk', [4], { on: 0 }), p('switch', 3, 5, 'Light switch', [4], { on: 0 }),
          p('and', 4, 1, 'Window relay', [3, 5]), p('load', 5, 1, 'Windows', [8]),
          p('wire', 4, 4, 'Wiper wire', [6]), p('load', 5, 4, 'Wipers', [10]), p('wire', 4, 5, 'Lamp wire', [7]), p('load', 5, 5, 'Headlights', [12])],
        modules: [], fault: null, inspect: 1, limit: { min: 30 },
        manual: {
          system: 'The main fuse feeds two things: the body module and the heavy feed to the doors. The body module reads the buttons and stalks and passes on what each one asks for. The window relay needs both the door feed and the request from the button. The wipers and the headlights each have their own wire. While a control is off, nothing after it can show whether it works.',
          modules: {},
          parts: { 0: 'Battery: new last month.', 1: 'Dash lights: lit from the battery.', 2: 'Main fuse: feeds the body module and the doors.', 3: 'Door feed: heavy wire to the window relay.', 4: 'Body module: the computer both shops quoted.',
            5: 'Window button: asks for the windows.', 6: 'Wiper stalk: asks for the wipers.', 7: 'Light switch: asks for the headlights.', 8: 'Window relay: runs the windows when it has the door feed and the request.', 9: 'Windows: the window motors.',
            10: 'Wiper wire: to the wiper motor.', 11: 'Wipers: the wiper motor and arms.', 12: 'Lamp wire: to the headlights.', 13: 'Headlights: both low beams.' },
          notes: ['Tip: a code says what a computer once noticed. Switch each thing on and see for yourself before you believe it.', 'Release the car only when nothing is left that could still be wrong.'] } },
      { herring: 'Body module' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
