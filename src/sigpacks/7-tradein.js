/* Signal set: Trade-in checks. A refurbisher grades phones bought back from customers before they are resold: does
   everything work, or is something off? Some phones are clean. The Phones and electronics shop's second set, beside At
   the repair counter (7-phone.js). Every job is an inspection (rig.inspect = 1) with a time limit, in the phone skin:
   the test app turns each function on in turn, and anything left off can hide a fault.
   Each job is { id, skin, says, rig, scene, move, grade, how }, as in src/sigpacks/4-inspect.js. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'ti-clean': 'A trade-in tray at a phone refurbisher, twenty phones deep. Each one is graded before it is wiped and resold, and a phone that fails a test sells for parts. This one looks spotless and the screen is bright. The test app has a button for each function, and the flashlight, the vibration and the speaker are all off.',
    'ti-torch': 'A phone traded in at a carrier store, with a clean screen and a case that kept the corners sharp. The customer checked every box on the condition form. The screen is bright and the battery shows most of its charge. The flashlight, the vibration and the speaker test are all switched off in the test app.',
    'ti-stereo': 'A recent phone with two speakers, one at the top by the earpiece and one at the bottom by the port, so videos play in stereo. It came in from a student who used it mostly with earbuds. The screen is bright. The speaker test in the test app is off, so neither speaker has played anything yet.',
    'ti-charge': 'A phone traded in after three years in a work pocket. It charges from a cable and also from a wireless pad, and both meet at the charge chip on the lower board. The port and the chip sit under the lower shield, which takes a few minutes to lift. Nothing is plugged in yet, and the pad is switched off.',
    'ti-cam': 'A phone traded in by a parent who used it mostly for photos of the kids. It came in with a worn case and a clean lens. The screen is bright and the battery is well charged. The camera app is closed, so the camera has done nothing since the phone arrived.',
    'ti-face': 'A premium phone with face unlock: a dot projector and a flood light at the top of the screen, each run by a driver chip under the top shield. Phones like this are worth far more when face unlock works. The screen is bright and the battery is fine. Face unlock is switched off in the test app, and the shield is closed.'
  };
  var MOVES = { 'ti-clean': 'every', 'ti-torch': 'every', 'ti-stereo': 'compare', 'ti-charge': 'flip', 'ti-cam': 'shape', 'ti-face': 'ports' };
  // Planned grade: trade-in checks against the clock, some phones clean.
  var GRADES = { 'ti-clean': 2, 'ti-torch': 2, 'ti-stereo': 3, 'ti-charge': 3, 'ti-cam': 3, 'ti-face': 4 };
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'ti-clean': ['How a trade-in phone is graded',
      'A refurbisher runs every phone through a test app before it is wiped and resold. The battery feeds the power chip, which holds the main rail steady for the screen and for each function. Those are the flashlight through its driver, the vibration motor, and the speaker through the audio amp.\n\n' +
      'This phone was clean. A bright screen proved the power chip and the rail, and nothing after them. The battery had to be measured by itself, because the power chip covers for a tired one. Each function had to be turned on and seen or heard working: the flashlight lit, the phone buzzed, the speaker played. Only then could it be graded as fully working.\n\n' +
      'Looks are graded separately from function. A spotless phone can still fail a test, and a scuffed one can be perfect inside.'],
    'ti-torch': ['How a phone flashlight is driven',
      'The flashlight is a bright LED beside the camera. It cannot run straight from the rail: a small driver chip feeds it a set current, so it is bright but not burned out. The same LED fires as the camera flash. The flashlight button in the test app switches the driver on.\n\n' +
      'The driver had gone weak, so the LED only glowed dimly. With the flashlight off nothing showed it, and the customer may never have used it. A tester turns the flashlight on and compares its brightness with a known good phone of the same model. A dim LED with a healthy rail points at the driver or the LED itself.\n\n' +
      'A dim flash also spoils low-light photos, so a phone with this fault is graded down even if the owner never used the flashlight.'],
    'ti-stereo': ['How stereo speakers check each other',
      'The audio amp drives two speakers, one at the top beside the earpiece and one at the bottom beside the port. Each has its own wire on the board, and the speaker itself touches the board through small sprung contacts instead of a plug.\n\n' +
      'The top contacts had corroded, so the top speaker played quietly while the bottom one was loud. With the speaker test off nothing showed it, and in earbuds the owner would never notice. A tester plays a test tone and listens to each end. The loud side shows what normal sounds like and clears the amp they share. A meter on the top wire then read full, which left the contacts after it.\n\n' +
      'A stereo test file that pans left and right makes a quiet side easy to hear.'],
    'ti-charge': ['Why a charge port can work only sometimes',
      'A phone can charge two ways: through the cable and its port, or from a wireless pad through a coil in the back. Both feeds meet at the charge chip, which charges the battery and lights the charge indicator. Each path has its own parts before they meet.\n\n' +
      'The charge port had a worn contact, so the cable charge kept cutting in and out and the indicator flickered. Wireless charging was steady, which proved the charge chip and everything after it. The difference pointed at the cable path. The port sits under the lower shield, so the shield had to come off to measure and replace it. Pocket lint packed into a port does the same thing, and is cleaned out with a wooden or plastic pick.\n\n' +
      'Never clean a port with a metal pin. It can bridge the contacts.'],
    'ti-cam': ['How a camera keeps its timing',
      'The camera chip reads the image sensor one line at a time, and a clock crystal on the board sets the pace. The chip needs both the rail and the crystal before it sends frames down the image wire to the preview on the screen.\n\n' +
      'The crystal was running slow, so frames came out late. The preview looked alive but lagged and stuttered, and fast moments came out blurred. A tester opens the camera and pans across something with fine detail, then records a short video and checks it plays smoothly. A technician puts a scope on the crystal and measures its frequency.\n\n' +
      'A camera that works but lags is still graded down. Buyers notice a slow camera before almost anything else.'],
    'ti-face': ['How face unlock is tested from outside',
      'Face unlock needs two lights at the top of the phone. One is a dot projector that throws thousands of invisible infrared dots on the face. The other is a flood light that lights the face for the infrared camera. Two driver chips under the top shield run them, fed from the main rail through the sensor wire.\n\n' +
      'This phone was clean. With face unlock off, nothing showed whether the drivers and their lights worked, and the shield hid the drivers themselves. A tester turns face unlock on and checks both lights where they come out, using a phone camera without an infrared filter or a test screen in the app. Good feed in and good light out prove the drivers without lifting the shield. The battery is measured by itself, because the power chip covers for a tired one.\n\n' +
      'Face unlock parts are paired to the board at the factory. A replaced dot projector usually stops face unlock working for good.']
  };
  function job(id, says, rig) {
    rig.skin = 'phone'; rig.inspect = 1;
    return { id: id, skin: 'phone', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
  }
  var DONE = 'Hand it back only when nothing is left that could still be wrong.';
  // The test bench phone: battery, power chip, main rail and screen, and three functions the test app turns on.
  function phone() {
    return [p('supply', 0, 2, 'Battery'), p('regulator', 1, 2, 'Power chip', [0]), p('wire', 2, 2, 'Main rail', [1]), p('load', 3, 0, 'Screen', [2]),
      p('switch', 3, 1, 'Light button', [2], { on: 0 }), p('buffer', 4, 1, 'Flash driver', [4]), p('load', 5, 1, 'Flash', [5]),
      p('switch', 3, 3, 'Buzz button', [2], { on: 0 }), p('load', 4, 3, 'Vibration', [7]),
      p('switch', 3, 4, 'Ring button', [2], { on: 0 }), p('buffer', 4, 4, 'Audio amp', [9]), p('load', 5, 4, 'Speaker', [10])];
  }
  var MANUAL = {
    system: 'The battery feeds the power chip, which holds the main rail at a steady level for the screen and every function. The flashlight button runs the flash through its driver, the buzz button runs the vibration motor, and the ring button runs the speaker through the audio amp. Each driver brings its feed up to full level. With a function off, nothing after it shows anything, healthy or not.',
    modules: {},
    parts: { 0: 'Battery: normal, steady output.', 1: 'Power chip: holds the main rail at a normal level.', 2: 'Main rail: feeds the screen and every function.', 3: 'Screen: bright at normal level.',
      4: 'Light button: the flashlight test in the test app.', 5: 'Flash driver: feeds the LED a full, steady level.', 6: 'Flash: the LED beside the camera, bright at normal level.',
      7: 'Buzz button: the vibration test in the test app.', 8: 'Vibration: the vibration motor.', 9: 'Ring button: the speaker test in the test app.',
      10: 'Audio amp: brings the sound up to full level for the speaker.', 11: 'Speaker: loud at normal level.' },
    notes: ['Tip: a bright screen proves that the rail works, and nothing after it. The power chip keeps the rail steady even when the battery runs low, so measure the battery itself. Turn each function on and see or hear it work.', DONE]
  };
  function man() { return JSON.parse(JSON.stringify(MANUAL)); }

  SC.addSet({ id: 'tradein', shop: 'electronics', area: 'Machines and tech', title: 'Trade-in checks', blurb: 'Phones bought back for resale, graded against the clock. Some are clean. Turn every function on before you pass it, or find what is off.', jobs: [
    job('ti-clean', [['Screen', 'steady']], { title: 'Grade this trade-in',
      story: 'Another phone off the trade-in tray. The screen is bright and it looks spotless. Grade it before it goes back on sale, please.',
      parts: phone(), modules: [], fault: null, limit: { min: 30 }, manual: man() }),
    job('ti-torch', [['Screen', 'steady']], { title: 'The carrier trade-in',
      story: 'Traded in at a carrier store. The screen is bright and the owner checked every box on the form. Run it through the tests, please.',
      parts: phone(), modules: [], fault: [5, 'weak'], limit: { min: 30 }, manual: man() }),

    // Two speakers off one amp, each through a wire and a sprung contact: the good side clears the amp, a meter picks the stage.
    job('ti-stereo', [['Screen', 'steady']], { title: 'The stereo phone',
      story: 'A phone with speakers at the top and the bottom. The screen is bright. Check it over before it is resold, please.',
      parts: [p('supply', 0, 2, 'Battery'), p('regulator', 1, 2, 'Power chip', [0]), p('wire', 2, 2, 'Main rail', [1]), p('load', 3, 1, 'Screen', [2]),
        p('switch', 3, 2, 'Ring button', [2], { on: 0 }), p('buffer', 4, 2, 'Audio amp', [4]),
        p('wire', 5, 1, 'Top wire', [5]), p('wire', 6, 1, 'Top contact', [6]), p('load', 7, 1, 'Top speaker', [7]),
        p('wire', 5, 3, 'Bottom wire', [5]), p('wire', 6, 3, 'Bottom contact', [9]), p('load', 7, 3, 'Bottom speaker', [10]),
        p('switch', 3, 4, 'Buzz button', [2], { on: 0 }), p('load', 4, 4, 'Vibration', [12])],
      modules: [], fault: [7, 'weak'], limit: { min: 30 },
      manual: {
        system: 'The battery feeds the power chip, which holds the main rail at a steady level for the screen and every function. The ring button runs the audio amp, which brings the sound up to full level. The amp feeds two speakers, one at the top and one at the bottom, each through its own wire and a set of sprung pads that press on the speaker. The buzz button runs the vibration motor. With a function off, nothing after it shows anything, healthy or not.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Power chip: holds the main rail at a normal level.', 2: 'Main rail: feeds the screen and every function.', 3: 'Screen: bright at normal level.',
          4: 'Ring button: the speaker test in the test app.', 5: 'Audio amp: brings the sound up to full level for both speakers.', 6: 'Top wire: audio amp to the top edge of the board.',
          7: 'Top contact: sprung pads that press on the top speaker.', 8: 'Top speaker: beside the earpiece, loud at normal level.', 9: 'Bottom wire: audio amp to the bottom edge of the board.',
          10: 'Bottom contact: sprung pads that press on the bottom speaker.', 11: 'Bottom speaker: beside the port, loud at normal level.',
          12: 'Buzz button: the vibration test in the test app.', 13: 'Vibration: the vibration motor.' },
        notes: ['Tip: two matching speakers can be checked against each other. Play both and compare. A good side proves what the two share, and nothing that only the other side uses.', DONE] } }),

    // The camera needs the rail and the crystal; the crystal sets its pace, and only a scope sees the pace.
    job('ti-cam', [['Screen', 'steady']], { title: 'The family camera',
      story: 'A phone that took a lot of family photos. The screen is bright and the battery is charged. Check the camera and the rest before resale.',
      parts: [p('supply', 0, 2, 'Battery'), p('regulator', 1, 2, 'Power chip', [0]), p('wire', 2, 2, 'Main rail', [1]), p('load', 3, 0, 'Screen', [2]),
        p('switch', 3, 1, 'Camera app', [2], { on: 0 }), p('clock', 3, 2, 'Clock crystal'), p('and', 4, 1, 'Camera chip', [4, 5]),
        p('wire', 5, 1, 'Image wire', [6]), p('load', 6, 1, 'Preview', [7]),
        p('switch', 3, 3, 'Light button', [2], { on: 0 }), p('buffer', 4, 3, 'Flash driver', [9]), p('load', 5, 3, 'Flash', [10])],
      modules: [], fault: [5, 'slow'], limit: { min: 30 },
      manual: {
        system: 'The battery feeds the power chip, which holds the main rail steady for the screen and every function. The camera app powers the camera chip, which needs both that feed and the timing from the crystal before it sends frames down the image wire to the preview on the screen. The flashlight button runs the flash through its driver. With a function off, nothing after it shows anything, healthy or not.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Power chip: holds the main rail at a normal level.', 2: 'Main rail: feeds the screen and every function.', 3: 'Screen: bright at normal level.',
          4: 'Camera app: opens the camera.', 5: 'Clock crystal: sets the pace of the camera with a steady clock.', 6: 'Camera chip: needs power and the clock, and sends its frames at the pace of the clock.',
          7: 'Image wire: camera chip to the screen.', 8: 'Preview: the live picture in the camera app, at normal level.', 9: 'Light button: the flashlight test in the test app.',
          10: 'Flash driver: feeds the LED a full, steady level.', 11: 'Flash: the LED beside the camera.' },
        notes: ['Tip: do not pass a function only because it comes on. Seeing it work is not the same as measuring it.', DONE] } }),

    // Two ways to charge meet at the chip; the cable path is under the lower shield.
    job('ti-charge', [['Screen', 'steady']], { title: 'The work phone',
      story: 'Three years in a work pocket, but the screen is bright and it starts up fine. It charges by cable and on a pad. Check it before resale, please.',
      parts: [p('supply', 0, 1, 'Charger'), p('switch', 1, 1, 'Cable plug', [0], { on: 0 }), p('wire', 2, 1, 'Charge port', [1]),
        p('supply', 0, 3, 'Wireless pad'), p('switch', 1, 3, 'Pad switch', [3], { on: 0 }), p('wire', 2, 3, 'Coil wire', [4]),
        p('or', 3, 2, 'Charge input', [2, 5]), p('regulator', 4, 2, 'Charge chip', [6]), p('meter', 5, 1, 'Charge light', [7]),
        p('supply', 0, 5, 'Battery'), p('regulator', 1, 5, 'Power chip', [9]), p('load', 2, 5, 'Screen', [10])],
      modules: [{ id: 'low', name: 'Lower shield', line: 'The charge port, the charge input and the charge chip, under a metal shield.', parts: [2, 6, 7] }],
      fault: [2, 'gappy'], limit: { min: 56 },
      manual: {
        system: 'The phone charges two ways. The cable plug feeds the port, and the wireless pad feeds the coil wire; both meet at the charge input, which takes whichever is stronger. The charge chip holds the charge at a normal level and lights the charge light. The battery runs the screen through the power chip on its own. The lower shield hides the port, the input and the chip, but the charge light shows what comes out.',
        modules: { low: 'Lower shield: charge port, charge input and charge chip. Test from outside: the charge chip output.' },
        parts: { 0: 'Charger: a known good wall charger, normal and steady.', 1: 'Cable plug: in or out of the port.', 2: 'Charge port: the cable socket at the bottom of the phone.',
          3: 'Wireless pad: a known good pad, normal and steady.', 4: 'Pad switch: the pad on or off.', 5: 'Coil wire: the wireless coil to the charge input.',
          6: 'Charge input: passes the stronger of cable and pad.', 7: 'Charge chip: holds the charge at a normal level.', 8: 'Charge light: the charging indicator on screen.',
          9: 'Battery: normal, steady output.', 10: 'Power chip: holds the screen supply at a normal level.', 11: 'Screen: bright at normal level.' },
        notes: ['Tip: where two paths meet, try each one alone. If one works, everything after the meeting point is good.', DONE] } }),

    // The driver lives under the top shield; its two outputs are read from outside.
    job('ti-face', [['Screen', 'steady']], { title: 'The face unlock phone',
      story: 'A premium phone with face unlock. The screen is bright and the battery is fine. Grade it with face unlock included, please.',
      parts: [p('supply', 0, 2, 'Battery'), p('regulator', 1, 2, 'Power chip', [0]), p('wire', 2, 2, 'Main rail', [1]), p('load', 3, 2, 'Screen', [2]),
        p('switch', 3, 1, 'Face button', [2], { on: 0 }), p('wire', 4, 1, 'Sensor wire', [4]), p('buffer', 5, 0, 'Dot driver', [5]), p('buffer', 5, 1, 'Flood driver', [5]),
        p('load', 6, 0, 'Dot projector', [6]), p('load', 6, 1, 'Flood light', [7]),
        p('switch', 3, 3, 'Buzz button', [2], { on: 0 }), p('load', 4, 3, 'Vibration', [10])],
      modules: [{ id: 'top', name: 'Top shield', line: 'The two drivers for face unlock, under a metal shield.', parts: [6, 7] }],
      fault: null, limit: { min: 34 },
      manual: {
        system: 'The battery feeds the power chip, which holds the main rail steady for the screen and every function. The face button feeds the sensor wire, which runs to the top shield, where one driver runs the dot projector and another runs the flood light. Each driver brings its feed up to full level. The shield is closed, but the wire going in and both driver outputs can be read from outside. The buzz button runs the vibration motor.',
        modules: { top: 'Top shield: dot driver and flood driver. Test from outside: the two driver outputs. The sensor wire is read where it goes in.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Power chip: holds the main rail at a normal level.', 2: 'Main rail: feeds the screen and every function.', 3: 'Screen: bright at normal level.',
          4: 'Face button: the face unlock test in the test app.', 5: 'Sensor wire: face button to the edge of the top shield.', 6: 'Dot driver: brings the feed up to full level for the dot projector.',
          7: 'Flood driver: brings the feed up to full level for the flood light.', 8: 'Dot projector: throws infrared dots at normal level.', 9: 'Flood light: lights the face at normal level.',
          10: 'Buzz button: the vibration test in the test app.', 11: 'Vibration: the vibration motor.' },
        notes: ['Tip: a closed box is checked by what goes in and what comes out. Read the wire going in, and both lights with the function on.', 'The power chip keeps the rail steady even when the battery runs low, so measure the battery itself.', DONE] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
