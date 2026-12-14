/* Signal set: At the repair counter. Phones on the bench, in the phone skin, easiest first. Each job is
   { id, skin, says, rig, herring?, decoy?, scene, move, questions? }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'ph-charge': 'A two-year-old phone that has lived in a jeans pocket every day. Plugged in, the charging symbol comes and goes, and the battery creeps up a percent at a time. The charger light glows steadily. The owner has already tried three cables from around the house.',
    'ph-screen': 'A phone dropped face down on a kitchen floor last week. The glass is not even cracked. When a call comes in it vibrates and rings, so it is clearly alive, but the screen stays black. A shop down the road quoted for a whole new display assembly.',
    'ph-water': 'A phone that slipped into a sink full of dishwater two weeks ago. It was dried out in a bag of rice and works, except that calls are faint at the ear. On speakerphone everyone is loud and clear. The earpiece sits under a small metal shield at the top of the board, and its connections are hard to reach with a probe.',
    'ph-battery': 'A three-year-old phone that now dies in the afternoon with a third of its charge still showing. The screen and the sound are perfect while it runs. The buzz for a message is so faint now that the owner misses it on the desk. The battery pack is glued in and has its own cover.',
    'ph-flash': 'A phone whose camera flash stopped firing after the back glass was replaced at a mall kiosk. The flashlight in the quick settings still lights the same LED brightly. For a photo, the LED fires only when it has power from its driver and a timing signal from the camera chip, so that the flash and the shutter line up. The kiosk had the camera out to put in the new glass.',
    'ph-hot': 'A phone that runs warm on the nightstand with the screen off, and is flat by morning. With the screen on it looks dull even at full brightness, and the ringer is quieter than it was. Vibrate is turned off in the settings, and so is tap to pay. The warmth is spread over the whole back, so a hand on it does not say where it comes from.',
    'ph-signal': 'A phone in for a second opinion. A week ago another shop replaced its cracked screen, and since then it shows no service anywhere, even next to a cell tower. Wi-Fi works as well as ever. To put in a screen on this model, a tech has to take most of the phone apart, and the board comes out with it.',
    'ph-rear': 'A phone that slid off a car roof and landed on its back. The back glass survived, but every photo from the rear camera has faint lines and a grainy speckle, in bright light and in the dark. Selfies are perfect. A rear camera module for this model is one of the most expensive parts in it.'
  };
  var QUESTIONS = {
    'ph-water': [['How long was it in the water?', 'Only a few seconds, but the sink was full.'], ['Is it faint on every call?', 'Every call, unless I put it on speaker.']],
    'ph-flash': [['When did the flash stop?', 'Right after the kiosk put the new back glass on.'], ['Does the flashlight still work?', 'Yes, it lights up as bright as ever.']],
    'ph-rear': [['Did it take any clean photos after the fall?', 'No. The streaks started that same day.'], ['Are the videos speckled too?', 'Yes, the same faint streaks.']],
    'ph-charge': [['Is it the same on another charger?', 'Yes. It does the same in the car.'], ['Where do you keep the phone?', 'Front jeans pocket, all day.'],
      ['Does wireless charging work?', 'I do not have a wireless charger.']],
    'ph-screen': [['What happened when it fell?', 'It landed flat on its face on the tiles, and the screen went black straight away.'], ['Does the screen light up at all?', 'Not even a glimmer, even in the dark.'],
      ['Has it been opened before?', 'Never.']],
    'ph-battery': [['When does it shut off?', 'In the afternoon, usually with about a third left.'], ['How old is the phone?', 'Three years. It was fine for the first two.'],
      ['Has it been dropped or wet?', 'Never.']],
    'ph-hot': [['When does it get warm?', 'All the time, even overnight with the screen off.'], ['Has it been repaired before?', 'The back glass was changed last year, at a market stall.']],
    'ph-signal': [['When did the signal go?', 'The same day I picked it up from the other shop.'], ['Does calling over Wi-Fi work?', 'Yes, at home on Wi-Fi it all works.'],
      ['Was it ever dropped?', 'Only the drop that cracked the screen.']]
  };
  // Planned grade (docs/plan-shops.md section 3).
  var GRADES = { 'ph-water': 1, 'ph-hot': 2, 'ph-screen': 2, 'ph-battery': 2, 'ph-flash': 2, 'ph-charge': 3, 'ph-signal': 3, 'ph-rear': 3 };
  function job(id, says, rig, more) {
    rig.skin = 'phone';
    var j = { id: id, skin: 'phone', says: says, rig: rig, scene: SCENES[id], move: more.move, grade: GRADES[id] };
    if (more.herring) j.herring = more.herring;
    if (more.decoy) j.decoy = more.decoy;
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (more.compare) rig.compare = 1;
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'ph-water': ['What water does inside a phone',
      'The battery feeds the power chip, which holds a steady supply for the screen and the audio rail. The audio amp drives both the loudspeaker and the earpiece. The earpiece path runs under a small metal shield: a ribbon flex, a spring contact on the mesh, and the pad the earpiece sits on.\n\n' +
      'Dishwater got under the shield, and as it dried it left minerals and corrosion on the spring contact. A corroded contact passes less signal, so the earpiece was faint while the loud speaker, fed by the same amp, was fine. A new earpiece would sit on the same bad contact. A technician lifts the shield and looks under a microscope. Green or white crust is corrosion, cleaned off with isopropyl alcohol and a soft brush.\n\n' +
      'Rice does not remove what water leaves behind, and corrosion keeps growing for weeks. Switch a wet phone off at once and have it opened and cleaned.'],
    'ph-hot': ['Why one shorted chip makes a phone warm',
      'The battery feeds the main rail through the board plug. The screen backlight, the speaker, the haptic chip for vibration and the NFC chip for tap to pay all hang off that rail. The rail can only supply so much current. If one part draws far too much, the rail sags for everything on it.\n\n' +
      'The haptic chip had shorted inside, so it drew current even with vibrate turned off. That current turned into heat, drained the battery overnight, and pulled the rail down so the screen dimmed and the speaker went quiet. Turning vibrate on was the test: a healthy chip on a sagging rail still buzzes, and this one did nothing. A new battery would have drained the same way. A technician powers the board from a bench supply and finds the hot spot with a thermal camera.\n\n' +
      'A phone that is hot while doing nothing is a warning. Stop charging it and have it checked.'],
    'ph-screen': ['How a phone screen gets its power and picture',
      'The battery feeds the power chip, which runs the vibration motor, the speaker and, up a flat ribbon cable called the display flex, the display assembly. In the assembly the backlight chip lights the screen and the panel shows the picture. The flex plugs into the board with a small snap connector.\n\n' +
      'The drop had broken the display flex connection, so nothing reached the screen. The phone vibrated and rang because they do not depend on the flex. The display assembly was fine. A technician opens the phone, disconnects the battery, and checks and reseats the display connector, then tries the phone. Many black screens after a drop come back this way, without a new display.\n\n' +
      'Always disconnect the battery before unplugging or plugging in any connector inside a phone. A spark across the tiny pins can kill a chip.'],
    'ph-battery': ['Why an old battery dies with charge left',
      'The battery pack holds the lithium-ion cell and a pack cable that plugs into the board. The power chip takes that feed and holds a steady supply for the screen and speaker, so they look the same as the battery runs down. The vibration motor runs straight from the battery.\n\n' +
      'The cell had aged. Over hundreds of charges a cell loses capacity and its internal resistance rises, so its voltage sags hard whenever the phone works. In the afternoon a sag dipped below the shutdown level and the phone turned off, though the charge estimate still said a third was left. The vibration ran straight from the weak cell, so it felt feeble. A technician reads the battery health and cycle count, or measures the cell under load.\n\n' +
      'Many phone batteries are worn to about 80 percent of their capacity after 500 to 1000 charges. A swollen battery is a fire risk: do not press or puncture it.'],
    'ph-flash': ['How a camera flash knows when to fire',
      'The battery feeds the power chip, which runs the screen, the LED driver and the camera chip. The LED driver powers the LED through its flex, which is all the flashlight needs. For a photo the flash must line up with the shutter, so the camera chip sends a timing signal, the strobe, down the strobe line and the flash flex. The LED fires only with both power and the strobe.\n\n' +
      'The strobe line runs under the camera, and it had been nicked when the kiosk levered the camera out for the new back glass. The flash flex beside it was fine. The flashlight lit brightly, which proves the LED, its flex and its driver. A technician checks the strobe signal along its path while taking a photo, and inspects the connectors and flex that were moved during the last repair.\n\n' +
      'When two features share a part and one works, the shared part is good. Look at what only the broken feature uses.'],
    'ph-charge': ['Why pocket lint stops a phone charging',
      'The charger feeds the cable. The cable plugs into the USB port, where small metal pins pass the power to a flex that runs up to the charge chip. The charge chip decides how much current to put into the battery. It can smooth a rough supply, but not one that keeps cutting out.\n\n' +
      'The USB port was packed with lint from years in a jeans pocket, so the plug no longer seated fully and its pins kept losing contact. Each break dropped the charge, so the icon flickered and the battery barely filled. Three cables failed the same way because the cable was not the problem, and the flex and the chip behind the port were fine. A technician shines a light into the port and picks the lint out with a wooden or plastic pick. A port that still wobbles when clean gets replaced.\n\n' +
      'Switch the phone off before cleaning the port, and never use metal tools, which can short the pins.'],
    'ph-signal': ['How a phone sends its cell signal',
      'The power chip feeds the screen and the radio supply, radio supply on the logic board. the radio supply feeds the Wi-Fi chip and the RF section. In the RF section the modem chip makes the cellular signal and the radio amp brings it to full strength. The antenna flex, a thin cable with small snap-on connectors, carries it to the antenna built into the frame.\n\n' +
      'The other shop had unclipped the antenna flex to fit the screen and left it broken or unplugged, so the signal never reached the antenna and the bars stayed empty. Wi-Fi uses its own chip and antenna, so it worked. A technician probes the RF section output: a good signal leaving it clears the modem chip and the board. Then they check the antenna connectors, which are tiny and easy to miss.\n\n' +
      'When a fault appears right after a repair, look first at what was moved during that repair.'],
    'ph-rear': ['How a camera sends its picture',
      'The camera rail feeds the front camera through its flex. The rear camera has its own small regulator on the board, then a plug and a flex to the camera module. Inside the module a tiny lens flex joins the plug to the sensor, which sends each picture back as a fast stream of data.\n\n' +
      'The fall had cracked the lens flex inside the module, so electrical noise got into that stream. Corrupted data shows as lines and grainy speckle in every photo. The regulator, the plug and the rear flex all read clean, so the cheap parts were ruled out, and this time the shop that wanted a new module was right. A technician looks at the camera supply and its connector on a scope before ordering the module, because a rough supply gives the same speckle.\n\n' +
      'Image faults that do not change with the light come from the electronics, not the lens. Dirt or a cracked lens cover changes with the light.']
  };

  SC.addSet({ id: 'phone', area: 'Machines and tech', title: 'At the repair counter', blurb: 'Phones on the bench, and what their owners think is wrong with them. Check the guess before you put in the part.', jobs: [

    // The loud speaker shares the amp, so the free readings clear it; the earpiece path is under a shield, where a
    // close look costs less than a probe.
    job('ph-water', [['Earpiece', 'dim'], ['Speaker', 'steady'], ['Screen', 'steady']], { title: 'Faint calls after the sink',
      story: 'Since it fell in the sink, callers sound faint in the earpiece, though the speaker is loud and the screen is fine. Can you put in a new earpiece?',
      senses: 1, free: [],
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, 'Power chip', [0]), p('load', 2, 0, 'Screen', [1]), p('wire', 2, 1, 'Audio rail', [1]),
        p('buffer', 3, 1, 'Audio amp', [3]), p('wire', 4, 1, 'Earpiece flex', [4], { b: 1 }), p('wire', 5, 1, 'Mesh contact', [5], { b: 1 }), p('wire', 6, 1, 'Earpiece pad', [6], { b: 1 }),
        p('load', 7, 1, 'Earpiece', [7]), p('wire', 4, 2, 'Speaker flex', [4]), p('load', 5, 2, 'Speaker', [9])],
      modules: [{ id: 'ES', name: 'Earpiece shield', line: 'The metal shield over the earpiece flex, the mesh contact and the pad.', parts: [5, 6, 7] }], fault: [6, 'weak'],
      manual: {
        system: 'The battery feeds the power chip, which holds the supply steady for the screen and the audio rail. The audio amp brings the audio rail to full level for both the speaker and the earpiece. The earpiece path runs under a metal shield: the earpiece flex, a spring contact on the mesh, and the earpiece pad. A probe on any of them costs one more.',
        modules: { ES: 'Earpiece shield: a metal shield clipped over the earpiece flex, the mesh contact and the pad. Lift it to see and reach them.' },
        parts: { 0: 'Battery: the phone battery.', 1: 'Power chip: holds the supply steady.', 2: 'Screen: its brightness follows the power it gets.', 3: 'Audio rail: the supply from the power chip to the audio amp.',
          4: 'Audio amp: brings the audio up to full level for the speaker and the earpiece.', 5: 'Earpiece flex: the ribbon from the amp to the top of the board, under the shield.',
          6: 'Mesh contact: a spring contact that presses on the earpiece mesh.', 7: 'Earpiece pad: the pad the earpiece sits on.', 8: 'Earpiece: the speaker you hold to your ear.',
          9: 'Speaker flex: the ribbon from the amp to the loudspeaker.', 10: 'Speaker: the loudspeaker at the bottom.' },
        notes: ['Tip: read what is free first. The loud speaker uses the same amp, so the amp and everything before it must be working.',
          'Tip: after water, look closely. You can often see trouble before you can measure it.'] } },
      { herring: 'Earpiece', move: 'free' }),

    // Everything on the main rail is low: the battery side may be sagging, or one chip on the rail is pulling it down and
    // the rest are victims. The two settings are the cheap tests: a chip that does nothing when turned on is the one.
    job('ph-hot', [['Screen', 'dim'], ['Speaker', 'dim']], { title: 'Warm and dull',
      story: 'It gets warm in my pocket even when I am not using it, the screen looks dim and the speaker is quiet. I think the battery needs replacing.',
      parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Board plug', [0]), p('wire', 2, 1, 'Main rail', [1]), p('load', 3, 0, 'Screen', [2]),
        p('load', 3, 1, 'Speaker', [2]), p('buffer', 3, 2, 'Vibration chip', [2], { b: 1 }), p('switch', 4, 2, 'Vibrate mode', [5], { on: 0 }), p('load', 5, 2, 'Vibration', [6]),
        p('buffer', 3, 3, 'NFC chip', [2], { b: 1 }), p('switch', 4, 3, 'NFC toggle', [8], { on: 0 }), p('load', 5, 3, 'NFC coil', [9])],
      modules: [], fault: [5, 'short'],
      manual: {
        system: 'The battery feeds the main rail through the board plug. The main rail runs the screen backlight, the speaker, the haptic chip and the NFC chip. The haptic chip drives the vibration motor when vibrate mode is on, and the NFC chip drives its coil when the NFC toggle is on. Each chip brings what it gets up to full level for its own part. Anything on the main rail that draws too much drags it down for everything else on it.',
        modules: {},
        parts: { 0: 'Battery: the phone battery.', 1: 'Board plug: where the battery cable meets the board.', 2: 'Main rail: the supply the screen, the speaker and the two chips share.',
          3: 'Screen: its backlight runs from the main rail, so its brightness follows the rail.', 4: 'Speaker: its volume follows the main rail.',
          5: 'Vibration chip: drives the vibration motor at full level. Under a soldered shield: testing it costs one extra test.', 6: 'Vibrate mode: the vibrate setting.', 7: 'Vibration: the vibration motor.',
          8: 'NFC chip: drives the tap-to-pay coil at full level. Under a soldered shield: testing it costs one extra test.', 9: 'NFC toggle: the tap-to-pay setting.', 10: 'NFC coil: the tap-to-pay antenna.' },
        notes: ['Tip: when everything on one rail is low, one part on it may be the cause and the rest its victims. A setting you can change is a test.',
          'Symptom table: everything on one rail low at once. Causes: the supply and its connections, or something on the rail dragging it down.'] } },
      { herring: 'Battery', move: 'neighbor' }),

    // A new display assembly is the expensive guess; the flex cable between the board and the display is outside it.
    job('ph-screen', [['Screen', 'dark'], ['Vibration', 'steady'], ['Speaker', 'steady']], { title: 'Black screen, still rings',
      story: 'After I dropped it the screen went black, but the vibration still buzzes and the speaker rings for calls. The shop says it needs a new display assembly.',
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, 'Power chip', [0]), p('load', 2, 0, 'Vibration', [1]), p('load', 2, 2, 'Speaker', [1]), p('wire', 2, 1, 'Display flex', [1]),
        p('buffer', 3, 1, 'Backlight chip', [4]), p('load', 4, 1, 'Screen', [5])],
      modules: [{ id: 'disp', name: 'Display assembly', line: 'The backlight chip and the screen, sold as one part. Swapping it costs four.', parts: [5, 6] }],
      fault: [4, 'dead'],
      manual: {
        system: 'The battery feeds the power chip, which holds the phone\'s supply steady. The supply runs the vibration motor and the speaker, and goes up a flat ribbon cable to the display assembly. In the display assembly a backlight chip lights the screen. The display assembly is one part, sold whole.',
        modules: { disp: 'Display assembly: the backlight chip and the screen, replaced as one. Test from outside: the screen itself.' },
        parts: { 0: 'Battery: the phone battery.', 1: 'Power chip: holds the supply steady.', 2: 'Vibration: the vibration motor.', 3: 'Speaker: the loudspeaker that rings for calls.',
          4: 'Display flex: the ribbon cable from the board to the display.', 5: 'Backlight chip: drives the screen backlight, on the back of the panel.', 6: 'Screen: its brightness follows the power it gets.' },
        notes: ['Tip: before you replace the most expensive part, check what goes into it. If its feed never arrives, the part is not the problem.',
          'Symptom table: phone alive, screen black. Causes: the display itself, or anything between the power chip and it.'] } },
      { herring: 'Display assembly', decoy: 'disp', move: 'ports' }),

    // The power chip holds everything after it steady, so a good screen says nothing about the battery behind it.
    job('ph-battery', [['Vibration', 'dim'], ['Screen', 'steady'], ['Speaker', 'steady']], { title: 'Dies at a third full',
      story: 'It shuts off in the afternoon with charge left, and the vibration feels feeble, but the screen and the speaker are fine. The ribbon to the vibration motor must have worked loose.',
      parts: [p('supply', 0, 1, 'Cell'), p('wire', 1, 1, 'Pack cable', [0]), p('wire', 2, 1, 'Board plug', [1]), p('regulator', 3, 1, 'Power chip', [2]),
        p('load', 4, 0, 'Screen', [3]), p('load', 4, 1, 'Speaker', [3]), p('wire', 3, 2, 'Vibration cable', [2]), p('load', 4, 2, 'Vibration', [6])],
      modules: [{ id: 'pack', name: 'Battery pack', line: 'The lithium cell and its pack cable, glued in under their own cover.', parts: [0, 1] }],
      fault: [0, 'weak'],
      manual: {
        system: 'The battery pack holds the cell and its pack cable, which plugs into the board. The power chip is fed from the board plug and holds the phone\'s supply steady, so the screen and the speaker work the same on a strong battery or a weak one. The vibration motor runs straight from the board plug through its flex. The battery pack is closed, but its cable can be tested from outside.',
        modules: { pack: 'Battery pack: the cell and the pack cable. Test from outside: the pack cable.' },
        parts: { 0: 'Cell: the lithium cell inside the pack.', 1: 'Pack cable: the pack to the board plug.', 2: 'Board plug: where the pack cable meets the board.',
          3: 'Power chip: holds the supply steady, strong battery or weak.', 4: 'Screen: its brightness follows the power it gets.', 5: 'Speaker: the loudspeaker.',
          6: 'Vibration cable: the ribbon from the board plug to the vibration motor.', 7: 'Vibration: the vibration motor.' },
        notes: ['Tip: a power chip holds the supply steady, strong battery or weak. A good screen says nothing about the battery behind it.',
          'Symptom table: one part feeble, the rest fine. Causes: that part and its own feed, or something the rest are protected from.'] } },
      { herring: 'Vibration cable', move: 'hidden' }),

    // The flash needs the LED feed and the camera's timing signal; the torch clears the feed.
    job('ph-flash', [['Flashlight', 'steady'], ['Screen', 'steady'], ['Flash', 'dark']], { title: 'The flash never fires',
      story: 'The flashlight works fine and so does the screen, but the camera flash never fires. The shop says I need a new flash LED.',
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, 'Power chip', [0]), p('load', 2, 0, 'Screen', [1]), p('buffer', 2, 1, 'LED driver', [1]),
        p('wire', 3, 1, 'LED flex', [3]), p('load', 4, 0, 'Flashlight', [4]), p('buffer', 2, 2, 'Camera chip', [1]), p('wire', 3, 2, 'Flash signal', [6]), p('wire', 4, 2, 'Flash flex', [7]),
        p('and', 5, 1, 'Flash gate', [4, 8]), p('load', 6, 1, 'Flash', [9])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'The battery feeds the power chip, which runs the screen, the LED driver and the camera chip. The LED driver lights the LED through its flex, which is all the flashlight needs. For a photo, the flash gate fires the LED only when it has both the driver\'s feed and the strobe signal from the camera chip. The strobe signal runs from the camera chip down the strobe line and the flash flex.',
        modules: {},
        parts: { 0: 'Battery: the phone battery.', 1: 'Power chip: holds the supply steady.', 2: 'Screen: its brightness follows the power it gets.', 3: 'LED driver: brings the supply up to full level for the LED.',
          4: 'LED flex: the ribbon from the driver to the LED.', 5: 'Flashlight: the LED lit steadily.', 6: 'Camera chip: sends the strobe signal when a photo is taken.',
          7: 'Flash signal: carries the camera chip timing signal to the flash flex.', 8: 'Flash flex: the ribbon from the strobe line to the flash gate, beside the camera.',
          9: 'Flash gate: fires the LED only with both its feed and the strobe signal.', 10: 'Flash: the LED fired for a photo.' },
        notes: ['Tip: when a part needs two things and one is clearly there, follow the other one.',
          'Symptom table: flashlight fine, photo flash never fires. Causes: anything the flash needs that the flashlight does not.'] } },
      { herring: 'Flash', move: 'twoneeds' }),

    // The cable is the usual suspect, and the owner has swapped it; three more places can drop a charge. The chip smooths
    // a rough feed but passes a break on, so the shape of the charge says what kind of trouble it is and where it starts.
    job('ph-charge', [['Charger light', 'steady'], ['Battery', 'flickering']], { title: 'Will not charge properly',
      story: 'The battery icon keeps flickering between charging and not, and it barely fills. The charger light is steady. I have tried three cables already.',
      parts: [p('supply', 0, 1, 'Charger'), p('meter', 1, 0, 'Charger light', [0]), p('wire', 1, 1, 'Cable', [0]), p('wire', 2, 1, 'USB port', [2]), p('wire', 3, 1, 'Port flex', [3]),
        p('regulator', 4, 1, 'Charge chip', [4]), p('load', 5, 1, 'Battery', [5])],
      modules: [], fault: [3, 'gappy'],
      manual: {
        system: 'The charger feeds the cable, and its light shows the charger is live. The cable plugs into the socket on the bottom of the phone, and a small flex carries the power from there up to the board. On the board the charge chip takes what arrives and fills the battery at a steady rate. It smooths a rough feed, but it cannot fill in a feed that keeps cutting out. The battery icon shows what reaches the battery.',
        modules: {},
        parts: { 0: 'Charger: the wall adapter.', 1: 'Charger light: shows the charger output.', 2: 'Cable: charger to phone.', 3: 'USB port: the socket on the bottom of the phone.',
          4: 'Port flex: the ribbon from the socket up to the board.', 5: 'Charge chip: fills the battery at a steady rate and smooths a rough feed.', 6: 'Battery: the icon shows what reaches it.' },
        notes: ['Tip: when a connection drops in and out, the average looks fine. Look at the pattern, point by point.',
          'Symptom table: charging that comes and goes. Causes: a cable, a contact or a ribbon that keeps cutting out, or a chip that cannot hold the charge steady.'] } },
      { herring: 'Cable', move: 'shape', compare: 1 }),

    // The other shop blames the modem and wants a new board; read the board's ports before you swap it.
    job('ph-signal', [['Signal bars', 'dark'], ['Wi-Fi bars', 'steady'], ['Screen', 'steady']], { title: 'No service after a repair',
      story: 'The signal bars have been empty since another shop installed a new screen. The Wi-Fi bars and the screen are fine. They say the modem chip has gone and the logic board must be replaced.',
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, 'Power chip', [0]), p('load', 2, 0, 'Screen', [1]), p('wire', 2, 1, 'Radio supply', [1]),
        p('buffer', 3, 1, 'Modem chip', [3]), p('buffer', 4, 1, 'Radio amp', [4]), p('wire', 5, 1, 'Antenna flex', [5]), p('load', 6, 1, 'Signal bars', [6]),
        p('buffer', 3, 2, 'Wi-Fi chip', [3]), p('load', 4, 2, 'Wi-Fi bars', [8])],
      modules: [{ id: 'board', name: 'Logic board', line: 'the radio supply, the Wi-Fi chip and the RF section. Swapping it costs four.', parts: [3, 8], sub: [1] },
        { id: 'rf', name: 'RF section', line: 'The modem chip and the radio amp, under their own shield on the logic board.', parts: [4, 5] }],
      fault: [6, 'dead'],
      manual: {
        system: 'The battery feeds the power chip, which runs the screen and the radio supply, supply for the radios. On the logic board the radio supply feeds the Wi-Fi chip and the RF section. In the RF section the modem chip makes the cellular signal and the radio amp brings it to full strength for the antenna flex, which runs to the antenna in the frame. The logic board and the RF section are closed, but their ports can be tested.',
        modules: { board: 'Logic board: Radio supply, Wi-Fi chip and the RF section. Test from outside: the Wi-Fi chip and the radio amp.', rf: 'RF section: modem chip and radio amp. Test from outside: the radio amp.' },
        parts: { 0: 'Battery: the phone battery.', 1: 'Power chip: holds the supply steady.', 2: 'Screen: its brightness follows the power it gets.', 3: 'Radio supply: feeds the radios on the logic board.',
          4: 'Modem chip: makes the cellular signal.', 5: 'Radio amp: brings the cellular signal to full strength.', 6: 'Antenna flex: a thin coax cable from the radio amp to the antenna in the frame.',
          7: 'Signal bars: the antenna in the frame, and the bars it gives.', 8: 'Wi-Fi chip: runs Wi-Fi.', 9: 'Wi-Fi bars: the Wi-Fi signal.' },
        notes: ['Tip: another shop\'s diagnosis is a lead, not a fact. Test the board at its ports before you replace it.',
          'Symptom table: no cellular signal, Wi-Fi fine. Causes: anything on the cellular path that Wi-Fi does not use.'] } },
      { herring: 'Modem chip', decoy: 'board', move: 'guess' }),

    // The front camera is the working twin: it clears the shared rail and shows what clean looks like.
    job('ph-rear', [['Rear camera', 'flickering'], ['Front camera', 'steady'], ['Screen', 'steady']], { title: 'Speckled rear photos',
      story: 'Photos from the rear camera are full of lines and speckles, but the front camera is clean and the screen is fine. One shop wants to put in a new module. My brother says it is only the rear flex.',
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, 'Power chip', [0]), p('load', 2, 0, 'Screen', [1]), p('wire', 2, 1, 'Camera rail', [1]),
        p('wire', 3, 0, 'Front flex', [3]), p('load', 4, 0, 'Front camera', [4]), p('regulator', 3, 2, 'Regulator chip', [3]), p('wire', 4, 2, 'Rear plug', [6]),
        p('wire', 5, 2, 'Rear flex', [7]), p('wire', 6, 2, 'Lens flex', [8]), p('load', 7, 2, 'Rear camera', [9])],
      modules: [{ id: 'cam', name: 'Camera module', line: 'The lens flex and the rear camera, sold as one part. Swapping it costs four.', parts: [9, 10] }],
      fault: [9, 'noisy'],
      manual: {
        system: 'The battery feeds the power chip, which runs the screen and the camera rail. The front camera takes the camera rail through its own flex. The rear camera has a regulator of its own on the board, which smooths what it gets, then a plug and a flex to the camera module. Inside the module a tiny ribbon joins its plug to the rear camera itself. The camera module is closed, but the rear camera can be tested from outside.',
        modules: { cam: 'Camera module: the lens flex and the rear camera. Test from outside: the rear camera.' },
        parts: { 0: 'Battery: the phone battery.', 1: 'Power chip: holds the supply steady.', 2: 'Screen: its brightness follows the power it gets.', 3: 'Camera rail: feeds both cameras.',
          4: 'Front flex: the ribbon from the camera rail to the front camera.', 5: 'Front camera: the selfie camera.', 6: 'Regulator chip: a small regulator on the board that makes the smooth supply the rear camera runs on.',
          7: 'Rear plug: the snap plug where the rear flex meets the board.', 8: 'Rear flex: the ribbon from the rear plug to the camera module.',
          9: 'Lens flex: the tiny ribbon from the module plug to the sensor, inside the module.', 10: 'Rear camera: the sensor of the main camera.' },
        notes: ['Tip: the front camera shares the rail, so it shows what a clean feed looks like.',
          'Tip: a meter shows how much power there is, not how clean it is. Pick the tool that shows the pattern.'] } },
      { herring: 'Rear flex', move: 'compare', compare: 1 })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
