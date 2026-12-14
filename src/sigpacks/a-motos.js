/* Signal set: Motorcycle shop (design sheet docs/shops/motorcycles.md, grades 1 to 4). Split from the bike shop on
   2026-12-01: motorcycles have their own shop. Wiring, charging, starting and fuel jobs are on the car skin (power,
   spark and fuel); the clutch is on the mechanical bike skin, kept with its old id so saved progress stays. Easiest
   first, ordered by par within each grade.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?, how }, as in
   src/sigpacks/6-electrical.js; how is the how-it-works card shown in the Field manual after the job is solved.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'mc-brake': 'A sport touring bike whose owner was told at a stop that the brake light never goes out. With the key on and nobody touching the brakes, the brake light glows red. The owner adjusted the front brake lever last weekend to suit smaller hands. The bike has just come through a wet winter on salted roads.',
    'mc-crank': 'A cruiser that lives outside under a cover. The owner says it cranks slower every week, and this morning it barely turned over before it caught. On the lift, the headlight is bright with the key on, and it stays bright while the starter groans. The owner already bought a new battery, which sits on the bench in its box.',
    'mc-stand': 'A small commuter bike used for a daily ride across town. It starts in neutral and idles fine, but the moment the owner clicks it into first gear with the side stand up, the engine dies. On the lift it does the same thing every time. The owner was told the ignition box is going and was quoted a lot for a new one.',
    'mc-reserve': 'An older street bike with a carburetor that sat in a barn for two summers before the owner bought it. It starts and idles, but after a few miles at highway speed it coughs and loses power. The tank is half full and the fuel tap sits where the last owner left it. A friend said the carburetor needs a full rebuild.',
    'mc-charge': 'A middleweight street bike that has had three new batteries in one year. Each new battery works for a few weeks, then it smells hot and its case swells. The headlight bulb has also been replaced twice. On the lift with the engine running, the volt gauge on the dash reads well past where it normally sits, and the headlight is very bright.',
    'mc-flicker': 'A dual sport bike that has been dropped a few times on trails. On the road the headlight and the dash both flicker whenever the owner turns the bars, most of all when they are turned all the way. The tail light stays steady through all of it. The owner thinks the headlight switch on the handlebar is dirty and wants a new one.',
    'mc-pump': 'A fuel injected adventure bike with forty thousand miles. Twice on the highway it stuttered, lost power and stalled, then restarted a few minutes later as if nothing had happened. On the lift it stumbles now and then at a steady fast idle. The owner read online that fuel pumps on this model wear out and wants the whole pump assembly in the tank replaced.',
    'bk-clutch': 'A twelve-year-old street motorcycle that the owner rides with a passenger on weekends. On a long climb in top gear the revs jump while the bike gains no speed, then it bites again. Around town in the low gears it pulls fine. The chain and both sprockets were replaced at a shop last month.'
  };
  var MOVES = { 'mc-brake': 'free', 'mc-crank': 'guess', 'mc-stand': 'flip', 'mc-reserve': 'flip', 'mc-charge': 'upstream', 'mc-flicker': 'split',
    'mc-pump': 'ports', 'bk-clutch': 'shape' };
  var GRADES = { 'mc-brake': 1, 'mc-crank': 2, 'mc-stand': 3, 'mc-reserve': 2, 'mc-charge': 2, 'mc-flicker': 3, 'mc-pump': 4, 'bk-clutch': 4 };
  // The work order: questions the rider can be asked, and what they answer.
  var QUESTIONS = {
    'mc-brake': [['When did you first notice it?', 'This week. A driver told me at a light.'], ['What did you change lately?', 'I moved the front brake lever closer to the bar.']],
    'mc-crank': [['Where is it kept?', 'Outside under a cover, by the sea.'], ['Does it crank slow when it is warm too?', 'Warm or cold, it is the same.']],
    'mc-stand': [['Does it die with the stand down too?', 'I never tried. I always put the stand up first.'], ['Was it dropped?', 'It tipped over in the parking lot last month.']],
    'mc-reserve': [['When does it cough?', 'After a few miles at speed. Idling, it is fine.'], ['Has the tank been cleaned?', 'Not by me. It sat for two years.'], ['Have you tried it on reserve?', 'No. I thought that was only for an empty tank.']],
    'mc-charge': [['What batteries did you fit?', 'The right size every time, from two different stores.'], ['Has anything else changed?', 'The headlight bulb blew twice.']],
    'mc-flicker': [['When does it flicker?', 'Only when I turn the bars, and worst when they are turned all the way.'], ['Was it dropped?', 'Plenty of times, always on the trail.']],
    'mc-pump': [['How long does it stall for?', 'A few minutes, then it starts as if nothing happened.'], ['Has it run out of fuel?', 'Never. The tank was half full both times.']],
    'bk-clutch': [['When does it happen?', 'Only pulling hard in top gear, uphill or with a passenger.'], ['What was done to it lately?', 'A new chain and sprockets at the shop.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'mc-brake': ['Why a brake light stays on',
      'A motorcycle brake light has two switches, one on the front lever and one on the rear pedal, wired side by side. Either one closing lights the lamp. When the pedal is released, a return spring pulls it up and opens its switch.\n\n' +
      'The lever switch was passing nothing, so the lever the owner adjusted was ruled out. The rear pedal switch was passing power with the pedal at rest, because the rusty return spring no longer pulled the pedal all the way up. The lamp burned for the whole ride. A mechanic frees and greases the pedal pivot, replaces a weak spring, and adjusts the switch so the light comes on just as the brake starts to bite.\n\n' +
      'A brake light that stays on also hides your real braking from the driver behind you.'],
    'mc-crank': ['Why a starter cranks slowly',
      'A starter motor draws more current than anything else on the bike, so a little resistance in its heavy cable costs it a lot. A corroded lug or a loose nut at the starter turns part of the battery power into heat before it reaches the motor.\n\n' +
      'The headlight stayed bright while the starter groaned, so the battery and the main feed were ruled out for free: a tired battery dims everything when the starter pulls on it. Reading along the starter path found the voltage drop at the cable end, green with salt air. A mechanic cleans the lug and the post, or replaces the cable, and protects the joint with grease.\n\n' +
      'A new battery would have cranked just as slowly.'],
    'mc-stand': ['How a side stand switch keeps you safe',
      'Most motorcycles will not run in gear with the side stand down, so you cannot ride off with it out. The ignition gets its go-ahead from either of two switches: the neutral switch in the gearbox, or the side stand switch when the stand is up.\n\n' +
      'Shifting into neutral was the cheap test: the engine ran, so the ignition box, the coil and everything they share were ruled out at once. Only the stand side was left, and its switch passed nothing with the stand up. A fall or road grit can crack the switch or bend its plunger. A mechanic cleans and tests it, then replaces it.\n\n' +
      'Never bypass the stand switch: riding off with the stand down can throw you in the first corner.'],
    'mc-reserve': ['How a fuel tap and reserve work',
      'A carbureted motorcycle often feeds its carburetors by gravity through a fuel tap under the tank. The tap has two pickups. The main one stands up inside the tank, and the reserve one sits lower, so the last bit of fuel is kept back until you turn to reserve.\n\n' +
      'Turning to reserve was the test: the engine pulled at speed, so the fuel line and the carburetors after the tap were ruled out. The main pickup had a fine screen choked with rust and old fuel from the years in the barn, so it passed too little fuel at speed. A mechanic cleans the tank and the screens, and puts in an inline filter.\n\n' +
      'Riding on reserve all the time means you will get no warning before the tank runs dry.'],
    'mc-charge': ['Why a bad regulator kills batteries',
      'A motorcycle stator makes power whenever the engine turns, far more than the bike needs at high revs. The regulator rectifier turns it into steady current and holds the voltage down. If it stops holding it, the voltage climbs, and the battery boils and swells.\n\n' +
      'The volt gauge read too much at the dash, so the batteries were victims, not the cause. A good regulator also overcharges when the sense wire, or its pin in the plug, has a poor joint: it is told the battery is low and pushes harder. So the charge was read at the plug and then at the regulator itself, and it was already too much there. A mechanic replaces the regulator rectifier and checks its plug for heat damage.\n\n' +
      'A hot battery that smells of rotten eggs is gassing. Ventilate, and keep sparks away.'],
    'mc-flicker': ['Why lights flicker when you turn the bars',
      'The wiring to the headlight, the dash and the bar switches runs past the steering head, where it bends every time the bars turn. A plug or a wire there that has been pulled in a fall can work loose, and the light it feeds flickers each time it moves.\n\n' +
      'The tail light was steady, so the battery and the key were ruled out. Splitting the front feed in the middle showed the light fuse steady and the dropouts from the steering plug on, with the wiring before it clean. A mechanic cleans the pins, tightens the plug, and reroutes the wiring with enough slack to turn the bars all the way.\n\n' +
      'A new handlebar switch would have flickered the same way.'],
    'mc-pump': ['Why a stalling injected bike is not always the pump',
      'A fuel injected bike runs its fuel pump through a relay, switched on by the engine computer while the engine turns. The pump sits inside the tank with its filter, and feeds the injectors at a steady pressure. If anything in that path cuts out, the pressure drops and the engine stutters or stalls.\n\n' +
      'The pump assembly is a sealed box in the tank, so it was read from outside first. The power reaching it already had dropouts, so the pump was ruled out without opening the tank. The relay contacts were burnt and chattering under the seat. A mechanic replaces the relay, a cheap part, and checks its socket for heat.\n\n' +
      'Read what goes into a box before you pay to replace it.'],
    'bk-clutch': ['Why a motorcycle clutch slips',
      'A motorcycle clutch is a stack of friction plates and steel plates squeezed together by springs. The springs set how much force the clutch can hold. Below that the plates turn together; above it they slide, the revs rise and the bike does not pull.\n\n' +
      'The gauge read the right amount everywhere, so it was no help. Watching the motion with a slow turn showed it smooth into the clutch and slipping after it, so the new chain and sprockets were ruled out. A mechanic first checks the lever free play, since a cable with none holds the clutch partly open. With the free play right, worn friction plates or tired springs are left, and they are measured against the service limits.\n\n' +
      'Slipping heats the plates and wears them faster, so it gets worse until it is fixed.']
  };
  var WIRE_NOTE = 'Readings: a test light or a meter shows how much power reaches each point. A lamp shows what reaches it, and looking is free.';
  function job(id, skin, says, rig, more) {
    rig.skin = skin; var j = { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'motos', shop: 'motorcycles', area: 'Vehicles', title: 'Motorcycles on the lift', blurb: 'Charging, starting, wiring, fuel and the clutch. Find where the power, the fuel or the drive stops before you buy the part the rider blames. Brakes keep you alive: have a trained mechanic check your own.', jobs: [

    // 1. Grade 1. The lamp is lit with both brakes off; one reading on the front side clears it.
    job('mc-brake', 'car', [['Brake light', 'steady']], { title: 'Brake light stays on',
      story: 'The brake light stays on with both brakes let go. A driver behind me said he could not tell when I was slowing. I moved the front lever last week, so I must have knocked the lever switch.',
      parts: [p('supply', 0, 1, 'Battery'), p('fuse', 1, 1, 'Main fuse', [0]), p('switch', 2, 1, 'Key switch', [1], { on: 1 }),
        p('switch', 3, 0, 'Lever switch', [2], { on: 0 }), p('switch', 3, 2, 'Pedal switch', [2], { on: 0 }), p('or', 4, 1, 'Brake wire', [3, 4]),
        p('load', 5, 1, 'Brake light', [5])],
      modules: [], fault: [4, 'stuck'],
      manual: {
        system: 'The battery feeds the main fuse and the key switch. With the key on, power goes to two brake switches wired side by side: one on the front lever and one on the rear pedal. Each switch closes only while its brake is applied. Either switch feeds the brake wire to the lamp. The brake light shows what reaches it.',
        modules: {},
        parts: { 0: 'Battery: the 12 volt battery under the seat.', 1: 'Main fuse: protects the whole bike.', 2: 'Key switch: on.',
          3: 'Lever switch: on the front brake lever, lever released.', 4: 'Pedal switch: on the rear brake pedal, pedal released.',
          5: 'Brake wire: joins the two switches to the lamp.', 6: 'Brake light: the red lamp at the back.' },
        notes: [WIRE_NOTE, 'Tip: look at what is free first, then test where the path splits. A lamp that is on proves power reaches it.',
          'Symptom: the brake light is lit with both brakes off. Causes: anything that passes power with the brakes released.'] } },
      { herring: 'Lever switch' }),

    // 2. Grade 2. The bright headlight clears the battery; the rider's new battery is a guess to test.
    job('mc-crank', 'car', [['Starter', 'dim'], ['Headlight', 'steady']], { title: 'Starter cranks slowly',
      story: 'The starter turns slowly and groans, but the headlight stays bright. I think the battery is tired, so I bought a new one.',
      parts: [p('supply', 0, 2, 'Battery'), p('fuse', 1, 1, 'Main fuse', [0]), p('switch', 2, 1, 'Key switch', [1], { on: 1 }), p('load', 3, 1, 'Headlight', [2]),
        p('wire', 1, 3, 'Battery cable', [0]), p('switch', 2, 3, 'Start button', [4], { on: 1 }), p('wire', 3, 3, 'Starter relay', [5]),
        p('wire', 4, 3, 'Starter cable', [6]), p('load', 5, 3, 'Starter', [7])],
      modules: [], fault: [7, 'weak'],
      manual: {
        system: 'The battery feeds the bike through the main fuse and the key switch, which power the headlight. A heavy cable runs from the battery to the starter relay. On this board the start button and the relay sit one after the other on that path: with the button held, the relay passes full battery power down a heavy wire to the motor. The headlight and the starter show what reaches them.',
        modules: {},
        parts: { 0: 'Battery: the 12 volt battery under the seat.', 1: 'Main fuse: protects the lights and the controls.', 2: 'Key switch: on.',
          3: 'Headlight: on with the key.', 4: 'Battery cable: the heavy cable from the battery to the relay.', 5: 'Start button: on the right bar, held in.',
          6: 'Starter relay: passes full battery power to the starter while the button is held.', 7: 'Starter cable: the heavy cable from the relay to the starter.',
          8: 'Starter: cranks the engine.' },
        notes: [WIRE_NOTE, 'Tip: the rider\'s guess is a clue, not a fact. Check what it would show before you buy the part.',
          'Symptom: slow crank, bright headlight. Causes: anything on the starter path.'] } },
      { herring: 'Battery', voices: { Starter: 'crank' } }),

    // 3. Grade 2. Turn to reserve: if it pulls, everything after the tap is fine.
    job('mc-reserve', 'car', [['Engine', 'dim']], { title: 'Coughs and fades at speed',
      story: 'After a few miles at speed the engine coughs and loses power. I never touch the fuel tap. A friend says the carburetor needs a rebuild.',
      parts: [p('supply', 0, 2, 'Fuel tank'), p('wire', 1, 1, 'Main pickup', [0]), p('switch', 2, 1, 'On setting', [1], { on: 1 }),
        p('wire', 1, 3, 'Reserve pickup', [0]), p('switch', 2, 3, 'Reserve setting', [3], { on: 0 }), p('or', 3, 2, 'Fuel tap', [2, 4]),
        p('wire', 4, 2, 'Fuel line', [5]), p('wire', 5, 2, 'Carburetor', [6]), p('load', 6, 2, 'Engine', [7])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'Fuel runs by gravity from the tank through a tap under it. The tap has two pickups. The main one stands up inside the tank, and the reserve one sits lower. Turning the tap chooses which pickup feeds the fuel line. The fuel line feeds the carburetor, which mixes fuel into the air for the engine. The engine shows how well it runs at speed.',
        modules: {},
        parts: { 0: 'Fuel tank: half full.', 1: 'Main pickup: the tall pickup tube in the tank, with a fine screen.', 2: 'On setting: the tap set to on.',
          3: 'Reserve pickup: the short pickup tube in the tank, with a fine screen.', 4: 'Reserve setting: the tap set to reserve. Not in use now.',
          5: 'Fuel tap: passes fuel from whichever pickup is chosen.', 6: 'Fuel line: from the tap to the carburetor.',
          7: 'Carburetor: mixes the fuel into the air.', 8: 'Engine: pulls at speed on the fuel it gets.' },
        notes: ['Readings: the gauge shows how much fuel reaches each point. The engine shows what it gets, and watching it is free.',
          'Tip: change one thing and watch what follows. What still works clears everything it shares.',
          'Symptom: loses power at speed with the tap set to on. Causes: anything from the tank to the engine.'] } },
      { herring: 'Carburetor', voices: { Engine: 'idle' } }),

    // 4. Grade 2. The new batteries keep dying: something before them is cooking them, and three parts could be telling the charge to run high.
    job('mc-charge', 'car', [['Volt gauge', 'steady']], { title: 'Third battery this year',
      story: 'This is the third battery this year. Each one swells and smells hot after a few weeks, and the volt gauge reads past its usual mark. I just want a better battery.',
      parts: [p('supply', 0, 1, 'Stator'), p('wire', 1, 1, 'Stator plug', [0]), p('regulator', 2, 1, 'Regulator', [1], { b: 1 }), p('wire', 3, 1, 'Output plug', [2]),
        p('wire', 4, 1, 'Sense wire', [3]), p('wire', 5, 1, 'Battery', [4]), p('switch', 6, 1, 'Key switch', [5], { on: 1 }),
        p('meter', 7, 0, 'Volt gauge', [6]), p('load', 7, 2, 'Headlight', [6])],
      modules: [], fault: [2, 'high'], modes2: 1, kills: [{ p: 5 }],
      manual: {
        system: 'The stator under the left cover makes power whenever the engine turns. Its plug feeds the finned charging unit behind the side panel, which turns it into steady power and holds it at a normal voltage. The unit sets its output by what a thin sense wire, joined at its own plug, tells it about the battery. The battery takes the charge and feeds the bike through the key switch. The volt gauge on the dash and the headlight show what reaches them.',
        modules: {},
        parts: { 0: 'Stator: the charging coils, turned by the engine.', 1: 'Stator plug: the three-pin plug from the stator.',
          2: 'Regulator: the finned unit behind the side panel, also called the regulator rectifier. Behind the panel: testing it costs one extra test.',
          3: 'Output plug: the plug on the charging unit, with the charge pins and the sense pin. A reading here shows the charge after it has passed the plug.',
          4: 'Sense wire: the thin wire that tells the charging unit the battery voltage. A reading here shows the charge the unit gives on what this wire tells it.',
          5: 'Battery: the 12 volt battery and the main fuse, new last week.', 6: 'Key switch: on, engine running.',
          7: 'Volt gauge: the voltage readout on the dash.', 8: 'Headlight: on with the key.' },
        notes: [WIRE_NOTE + ' On the charging side, more than normal is too much charge.', 'Tip: when the new part dies too, it was a victim. Look at what feeds it.',
          'Symptom: the gauge reads too much and the batteries swell. Causes: anything from the stator to the gauge.'] } },
      { herring: 'Battery' }),

    // 5. Grade 3. Shift to neutral: if it runs, everything the two switches share is fine.
    job('mc-stand', 'car', [['Engine', 'dark']], { title: 'Dies when put in gear',
      story: 'It starts and idles in neutral, but as soon as I click it into first with the stand up, the engine dies. The other shop says the ignition box is going.',
      parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Kill switch', [0], { on: 1 }),
        p('switch', 2, 1, 'Neutral switch', [1], { on: 0 }), p('switch', 2, 3, 'Stand switch', [1], { on: 1 }), p('wire', 3, 3, 'Stand wire', [3]),
        p('or', 4, 2, 'Go-ahead', [2, 4]), p('wire', 5, 2, 'Ignition box', [5]), p('wire', 6, 2, 'Coil', [6]), p('load', 7, 2, 'Engine', [7])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'The battery feeds the kill switch on the bar, through the key and the fuses. The ignition box gets its go-ahead from either of two switches: the neutral switch in the gearbox, or a switch on the side stand pivot when the stand is up. The ignition box fires the coil, and the coil makes the spark. The engine shows whether it runs.',
        modules: {},
        parts: { 0: 'Battery: the 12 volt battery, with the key on.', 1: 'Kill switch: on the right bar, set to run.',
          2: 'Neutral switch: in the gearbox, closed only in neutral. In first gear now.', 3: 'Stand switch: on the side stand pivot, closed when the stand is up. Stand up now.',
          4: 'Stand wire: the wire from the side stand switch back to the ignition.', 5: 'Go-ahead: either switch lets the ignition fire.', 6: 'Ignition box: times the spark.',
          7: 'Coil: makes the spark.', 8: 'Engine: runs on the spark it gets.' },
        notes: [WIRE_NOTE, 'Tip: when two paths share the rest of the system, try the other one. If it works, everything they share is fine.',
          'Symptom: runs in neutral, dies in gear. Causes: anything from the battery to the engine.'] } },
      { herring: 'Ignition box', voices: { Engine: 'idle' } }),

    // 6. Grade 3. Flicker on the front feed only: split it in the middle and watch the shape.
    job('mc-flicker', 'car', [['Headlight', 'flickering'], ['Dash', 'flickering'], ['Tail light', 'steady']], { title: 'Lights flicker turning the bars',
      story: 'The headlight and the dash flicker whenever I turn the bars, but the tail light stays steady. The light switch on the bar must be dirty.',
      parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Key switch', [0], { on: 1 }), p('load', 2, 4, 'Tail light', [1]),
        p('fuse', 2, 2, 'Light fuse', [1]), p('wire', 3, 2, 'Front wiring', [3]), p('wire', 4, 2, 'Steering plug', [4]), p('wire', 5, 2, 'Bar wiring', [5]),
        p('switch', 6, 1, 'Light switch', [6], { on: 1 }), p('load', 7, 1, 'Headlight', [7]), p('load', 6, 3, 'Dash', [6])],
      modules: [], fault: [5, 'gappy'],
      manual: {
        system: 'The battery feeds the key switch, which powers the tail light directly. A light fuse feeds the front wiring, which runs along the frame to a plug at the steering head. From the plug the bar wiring carries power to the dash and to the light switch on the handlebar. The light switch feeds the headlight. Each lamp shows what reaches it.',
        modules: {},
        parts: { 0: 'Battery: the 12 volt battery and the main fuse.', 1: 'Key switch: on.', 2: 'Tail light: the lamp at the back.',
          3: 'Light fuse: protects the front lights and the dash.', 4: 'Front wiring: the wiring along the frame to the steering head.',
          5: 'Steering plug: at the steering head, behind the headlight. Joins the front wiring to the bar wiring.', 6: 'Bar wiring: the wiring to the dash and the bar switches.',
          7: 'Light switch: on the left bar, set to on.', 8: 'Headlight: the main lamp.', 9: 'Dash: the gauges and lamps on the dash.' },
        notes: [WIRE_NOTE, 'Tip: on a long path with nothing to see along it, test near the middle. A quick reading shows only how much power there is. Watch the pattern to see it drop out.',
          'Symptom: front lamps flicker, the tail light is steady. Causes: anything only the front lamps share.'] } },
      { herring: 'Light switch' }),

    // 7. Grade 4. The amount is right everywhere, so the gauge says nothing; only a slow turn shows where the drive lets go.
    job('bk-clutch', 'bike', [['Rear wheel', 'flickering'], ['Tachometer', 'steady']], { title: 'Revs climb, bike will not pull',
      story: 'Pulling hard in top gear, the tachometer climbs but the rear wheel lets go and catches. The new chain must be stretching.',
      parts: [p('supply', 0, 1, 'Engine'), p('meter', 1, 0, 'Tachometer', [0]), p('wire', 1, 1, 'Primary drive', [0]), p('limit', 2, 1, 'Clutch plates', [2], { max: 2 }),
        p('wire', 3, 1, 'Gearbox', [3]), p('wire', 4, 1, 'Front sprocket', [4]), p('wire', 5, 1, 'Chain', [5]), p('wire', 6, 1, 'Rear sprocket', [6]),
        p('load', 7, 1, 'Rear wheel', [7])],
      modules: [], fault: [3, 'trips'],
      manual: {
        system: 'The engine turns the primary drive, which turns the clutch basket. A stack of friction plates, clamped by springs, passes the turn of the engine to the gearbox. The front sprocket on the gearbox drives the chain to the rear sprocket and the wheel. The plates hold up to a set amount of force and let go above it. The tachometer shows the engine, and the rear wheel shows what reaches it.',
        modules: {},
        parts: { 0: 'Engine: the engine, running.', 1: 'Tachometer: the rev counter, reading the engine speed.', 2: 'Primary drive: the gears from the crankshaft to the clutch basket.',
          3: 'Clutch plates: the friction and steel plates and their springs. They hold up to a set force.', 4: 'Gearbox: the gears, in top gear.',
          5: 'Front sprocket: on the gearbox output, new last month.', 6: 'Chain: new last month.', 7: 'Rear sprocket: on the rear wheel, new last month.',
          8: 'Rear wheel: what moves the bike.' },
        notes: ['Tip: when the amount is right and the drive is still rough, a gauge is no help. Watch the motion with a slow turn, point by point.',
          'Symptom: the revs rise in top gear while the wheel lets go and catches. Causes: anything from the engine to the rear sprocket.'] } },
      { herring: 'Chain' }),

    // 8. Grade 4. The pump is sealed in the tank: read what goes in before buying the assembly.
    job('mc-pump', 'car', [['Engine', 'flickering']], { title: 'Stutters and stalls on the highway',
      story: 'On the highway the engine stutters and stalls, then restarts a few minutes later. Fuel pumps wear out on this model, so I want the fuel pump replaced.',
      parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Kill switch', [0], { on: 1 }),
        p('wire', 2, 1, 'Pump relay', [1]), p('wire', 3, 1, 'Fuel pump', [2]), p('wire', 4, 1, 'Fuel filter', [3]), p('wire', 5, 1, 'Injector', [4]),
        p('wire', 2, 3, 'Coil', [1]), p('wire', 3, 3, 'Spark plug', [6]), p('and', 6, 2, 'Cylinder', [5, 7]), p('load', 7, 2, 'Engine', [8])],
      modules: [{ id: 'pump', name: 'Tank pump', line: 'The fuel pump and its filter, sealed inside the tank. What goes in and what comes out can be read without opening it.', parts: [3, 4] }],
      fault: [2, 'gappy'],
      manual: {
        system: 'The battery feeds the kill switch on the bar, through the key and the fuses. From there one path runs through a relay under the seat to the fuel pump inside the tank, and the other runs to the coil and the spark plug. The pump pushes fuel through its filter to the injector. The cylinder fires only when fuel and spark both arrive. The engine shows how it runs.',
        modules: { pump: 'Tank pump: the fuel pump and its filter inside the tank. What goes in and what comes out can be read from outside; open the tank to reach them.' },
        parts: { 0: 'Battery: the 12 volt battery, with the key on.', 1: 'Kill switch: on the right bar, set to run.',
          2: 'Pump relay: under the seat, switches power to the fuel pump.', 3: 'Fuel pump: inside the tank.', 4: 'Fuel filter: inside the tank, after the pump.',
          5: 'Injector: sprays the fuel into the intake.', 6: 'Coil: makes the spark.', 7: 'Spark plug: fires the mixture.',
          8: 'Cylinder: fires only with fuel and spark together.', 9: 'Engine: runs on what the cylinder gives it.' },
        notes: [WIRE_NOTE, 'Tip: test what goes into a box before you open or swap it. If that is already wrong, the box is not the problem.',
          'Symptom: the engine stutters at a steady speed. Causes: anything on the fuel side or the spark side.'] } },
      { herring: 'Fuel pump', decoy: 'pump', voices: { Engine: 'idle' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
