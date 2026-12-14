/* Hard set: Electronics (hard-electronics), six boards at grades 3 and 4 on the phone skin: a phone, a game console, a
   phone that charges some days, a laptop, a handheld in its dock and a camera drone. Each turns on one idea: the
   instrument itself is off, the part behind the new part, a plug that goes in two ways, a device that believes
   it is shut, an accessory that ruins each repair, and a working twin beside the arm that twitches.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?, how }, as in 7-phone.js.
   test/test-hard-sets.js checks the set; its pars are pinned in test/fixtures/hard/electronics.json. Job ids are stable:
   saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, rig, more) {
    rig.skin = 'phone';
    var j = { id: id, skin: 'phone', says: says, rig: rig, move: move, grade: grade };
    for (var k in more) if (k !== 'ask' && k !== 'how') j[k] = more[k];
    if (more.ask) { j.questions = more.ask.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    j.how = { h: more.how[0], b: more.how[1] };
    return j;
  }

  SC.addSet({ id: 'hard-electronics', shop: 'electronics', area: 'Machines and tech', title: 'Board level',
    blurb: 'Devices that came back from another repair shop. Measure along the path before you blame the part.', jobs: [

    // 1. Two batteries, same complaint. The phone runs all day; only the number is wrong.
    job('hec-percent', 3, 'guess', [['Percent', 'dim'], ['Screen', 'steady']], { title: 'Two batteries, same number',
      story: 'The battery percent drops to 9 by noon, and this is the second new battery. If I ignore the warning, the phone runs until bedtime and the screen stays bright. Is this battery bad too?',
      parts: [p('supply', 0, 1, 'Battery'), p('wire', 1, 1, 'Battery plug', [0]), p('wire', 2, 1, 'Main rail', [1]), p('regulator', 3, 0, 'Power chip', [2]), p('load', 4, 0, 'Screen', [3]),
        p('wire', 3, 2, 'Sense line', [2]), p('sensor', 4, 2, 'Gauge chip', [5]), p('wire', 5, 2, 'Data line', [6]), p('wire', 6, 2, 'Main chip', [7]), p('meter', 7, 2, 'Percent', [8])],
      modules: [], fault: [6, 'drift'],
      manual: {
        system: 'The battery feeds the main rail through a small plug on the board. The power chip makes a steady supply for the screen from that rail. The number at the top of the screen takes another path. A thin sense line leads from the main rail to a small chip that measures the battery and sends the result to the main chip as a number. The main chip draws what it is told.',
        modules: {},
        parts: { 0: 'Battery: the cell in the phone, the second new one this month.', 1: 'Battery plug: the small connector where the battery meets the board.', 2: 'Main rail: the battery line that feeds the whole board.',
          3: 'Power chip: makes a steady supply for the screen, whatever the battery is doing.', 4: 'Screen: the display.', 5: 'Sense line: a thin trace from the main rail to the gauge chip.',
          6: 'Gauge chip: measures the battery and reports how full it is.', 7: 'Data line: carries the report to the main chip.', 8: 'Main chip: runs the phone and draws the number.', 9: 'Percent: the battery number at the top of the screen.' },
        notes: ['Tip: a number on a screen is a measurement somebody made. Measure the same thing yourself before you act on it.',
          'The screen has its own steady supply, so a bright screen says little about the battery.'] } },
      { herring: 'Battery',
        scene: 'A delivery driver puts a phone on your counter with two receipts, one for each battery. Both came from good shops. The phone asks to be charged at noon and then keeps going through the evening. The driver has started to carry a power bank just to make the warning go away.',
        ask: [['Does it ever turn itself off?', 'No. It nags me from noon on, but it has never quit on me.'], ['Did the first new battery help?', 'Not one bit. Same number at the same time of day.']],
        how: ['Where the battery percent comes from',
          'A phone cannot see how full its battery is. A gauge chip measures the voltage and the current at the battery and works out a number. When that chip is off, the number is off, and a new battery changes nothing.\n\n' +
          'The meter on the main rail read a healthy battery. The sense line carried the same level right up to the gauge chip, and the chip reported less than it got. Two batteries had been replaced on the word of a chip.\n\n' +
          'Some phones keep the gauge inside the battery pack. Find out where yours is before you order anything.'] }),

    // 2. The new port is perfect. What stands behind it on the same line went with the old one.
    job('hec-console', 3, 'walk', [['TV', 'dark'], ['Game sound', 'steady']], { title: 'A new port and no picture',
      story: 'The TV says no signal. The game sound still comes through the headset, so the console runs. A shop put in a new HDMI port and then told us the console was done for.',
      parts: [p('supply', 0, 1, 'Power brick'), p('regulator', 1, 1, 'Power chip', [0]), p('load', 2, 0, 'Front light', [1]), p('buffer', 2, 1, 'Main chip', [1]), p('load', 3, 0, 'Game sound', [3]),
        p('buffer', 3, 1, 'Video chip', [3]), p('filter', 4, 1, 'Picture filter', [5]), p('wire', 5, 1, 'HDMI port', [6]), p('wire', 6, 1, 'HDMI cable', [7]), p('load', 7, 1, 'TV', [8])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The main chip runs the game and sends the sound to the controller by radio. It also feeds the video chip, which prepares the picture for the TV. From the video chip the picture runs through a row of tiny filters, smaller than a grain of rice, and only then to the port on the back. The filters take out radio noise, and they stand first in line when a jolt comes in through the port.',
        modules: {},
        parts: { 0: 'Power brick: the console\'s power supply.', 1: 'Power chip: makes the board supply.', 2: 'Front light: shows that the console has power.', 3: 'Main chip: runs the game.',
          4: 'Game sound: the sound in the headset, sent by radio from the main chip.', 5: 'Video chip: turns the picture into the signal a TV needs.',
          6: 'Picture filter: the tiny filters on the picture lines, right behind the port.', 7: 'HDMI port: the socket on the back, new last week.', 8: 'HDMI cable: the cable to the TV.', 9: 'TV: the living room TV, fine with the cable box.' },
        notes: ['Tip: a new part proves nothing by being new. Measure on both sides of it.',
          'Symptom: sound but no picture. The console runs; follow the picture from the chip to the TV.'] } },
      { herring: 'HDMI port',
        scene: 'A family brings in a game console in a laundry basket, with its cable still attached. It went quiet on the TV during a thunderstorm in June. The first shop put in a new port, and the soldering is neat under your microscope. The kids have been playing by sound alone for a week, and one of them is getting good at it.',
        ask: [['Does it work on another TV?', 'We tried my brother\'s. Nothing there either.'], ['What did the other shop say?', 'New port, still no picture, so it has to be the main board. They did not charge us for that.']],
        how: ['What stands behind an HDMI port',
          'The picture leaves the video chip on very fast lines. On many consoles each line passes a tiny filter or coil before it reaches the port. A jolt down the cable, or a plug forced in crooked, can burn out one of them. The port gets the blame because it is the part you can see.\n\n' +
          'The picture was there at the video chip and gone after the filter. Everything after that point was fine, the new port included.\n\n' +
          'After a port repair, put a meter across each filter. The part costs a few cents, and the whole row takes two minutes to check.'] }),

    // 3. It charges some days and not others. Nobody has noticed what is different about those days.
    job('hec-typec', 4, 'flip', [['Charge light', 'dark']], { title: 'It charges some nights',
      story: 'Some nights it charges and some nights it does not. Tonight the charge light is off. I tried three chargers and four cables, and it made no difference. The last shop saw it charge and sent me home.',
      parts: [p('supply', 0, 2, 'Charger'), p('wire', 1, 2, 'Charge cable', [0]), p('wire', 2, 1, 'Top pins', [1]), p('wire', 2, 3, 'Bottom pins', [1]), p('wire', 3, 1, 'Top trace', [2]), p('wire', 3, 3, 'Bottom trace', [3]),
        p('switch', 3, 2, 'Plug flipped', [1], { on: 1 }), p('sel', 4, 2, 'Port chip', [4, 5, 6]), p('wire', 5, 2, 'Input line', [7]), p('regulator', 6, 2, 'Charge chip', [8]), p('meter', 7, 2, 'Charge light', [9])],
      modules: [{ id: 'port', name: 'Port board', line: 'The small board at the bottom edge: the socket with its two rows of pins, and the traces to the main board.', parts: [2, 3, 4, 5] }], fault: [3, 'dead'],
      manual: {
        system: 'The plug fits either way up. The socket has two rows of pins, and which row does the talking depends on how the plug went in. The port chip works out which way up the plug is, listens to that row, and lets the power in once the charger has answered. The charge chip then fills the battery and turns on the light. You can turn the plug over to see the other row at work.',
        modules: { port: 'Port board: the socket and its traces. Test from outside: the top trace and the bottom trace.' },
        parts: { 0: 'Charger: the wall charger.', 1: 'Charge cable: the cable with the same plug at both ends.', 2: 'Top pins: the row in the socket used with the plug one way up.', 3: 'Bottom pins: the row in the socket used with the plug the other way up.',
          4: 'Top trace: from the top row to the main board.', 5: 'Bottom trace: from the bottom row to the main board.', 6: 'Plug flipped: which way up the plug is in the socket.',
          7: 'Port chip: listens to the row in use and lets the power through.', 8: 'Input line: the power line from the port chip to the charge chip.', 9: 'Charge chip: fills the battery.', 10: 'Charge light: lit while the phone charges.' },
        notes: ['Tip: when a trouble comes and goes, look for what is different each time. The customer may not know that anything is.',
          'Symptom: charging that comes and goes with good cables. Try it more than one way before you sign it off.'] } },
      { herring: 'Charge chip',
        scene: 'A night nurse sets the phone on your counter and lays a tangle of cables beside it. Some mornings the phone is full, and some mornings it is flat and the alarm never rang. The last shop plugged it in once, watched it charge for ten minutes and gave it back. You have it on your own charger now, and nothing is happening.',
        ask: [['Is it worse in one place?', 'No. Home, work, the car. It does it everywhere, about half the time.'], ['Does wiggling it help?', 'Wiggling does nothing. Pulling it out and plugging it in again sometimes does.']],
        how: ['Why a plug that fits both ways can work only one way',
          'The socket has pins on both sides of its tongue. The charger and the phone find each other through one small pin, and there is one on each side. The way the plug goes in decides which of the two gets used. If one of them is damaged, the phone charges with the plug one way up and ignores it the other way.\n\n' +
          'To the owner that looks like luck, because nobody looks at a plug that fits both ways. The last shop tested once and happened to get the good side.\n\n' +
          'Test every port twice, once each way up. It takes ten seconds.'] }),

    // 4. The panel, its cable and the light are fine. The laptop believes that its lid is shut.
    job('hec-lid', 4, 'twoneeds', [['Laptop screen', 'dark'], ['Outside screen', 'steady']], { title: 'A black screen, twice replaced',
      story: 'The laptop screen is black. An outside screen works on it all day. Another shop replaced the panel and then its cable, and it is as black as before.',
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, 'Power chip', [0]), p('buffer', 2, 0, 'Video chip', [1]), p('load', 3, 0, 'Outside screen', [2]), p('wire', 3, 1, 'Screen cable', [2]),
        p('switch', 2, 3, 'Lid magnet', [1], { on: 0 }), p('buffer', 3, 3, 'Lid sensor', [5]), p('not', 4, 3, 'Lid signal', [6]), p('wire', 4, 2, 'Light supply', [1]), p('and', 5, 2, 'Backlight chip', [8, 7]), p('and', 6, 1, 'Panel', [4, 9]), p('load', 7, 1, 'Laptop screen', [10])],
      modules: [], fault: [6, 'stuck'],
      manual: {
        system: 'The video chip draws the picture for both screens. The outside screen takes it straight from a socket. The laptop\'s own panel gets it through the screen cable, and it also needs light from behind. The backlight chip makes that light while it has power from the light rail and a signal that the lid is up. A small magnet in the lid rests over a sensor beside the keyboard when the lid is closed, and the lid signal goes away.',
        modules: {},
        parts: { 0: 'Battery: the laptop battery.', 1: 'Power chip: makes the board supply.', 2: 'Video chip: draws the picture for both screens.', 3: 'Outside screen: the monitor on the desk.',
          4: 'Screen cable: carries the picture through the hinge, new last month.', 5: 'Lid magnet: the magnet in the lid. It is over the sensor only when the lid is closed.',
          6: 'Lid sensor: a tiny part beside the keyboard that answers when a magnet is over it.', 7: 'Lid signal: on while the sensor sees no magnet.', 8: 'Light supply: the supply line for the backlight.',
          9: 'Backlight chip: makes the light when it has its supply and the lid signal.', 10: 'Panel: the screen in the lid. It needs the picture and the light.', 11: 'Laptop screen: what you see in the lid.' },
        notes: ['Tip: a thing can be off because it was told to be off. Check what it is told as well as its power.',
          'Symptom: the outside monitor is fine and the one in the lid is black. Check the picture, the light, and what allows the light.'] } },
      { herring: 'Panel',
        scene: 'A college student carries in a laptop with a desk monitor under the other arm. The thesis is due in eleven days. The first shop changed the panel and charged for it, then changed the cable and charged for that too. The old panel came back in the box, and it looks perfect. The laptop lived through a spilled iced coffee in the spring.',
        ask: [['Does the keyboard work?', 'Yes, all of it. I type with the monitor plugged in.'], ['Does anything odd happen?', 'It goes to sleep by itself when I unplug the monitor.']],
        how: ['Why a laptop turns off its own screen',
          'A laptop turns off its screen when you close it. It knows by a magnet in the lid and a tiny sensor in the base. If the sensor says closed, the light behind the panel goes off, whatever the lid is really doing.\n\n' +
          'This sensor answered with no magnet near it. The panel and the cable had only followed orders. Reading both things the backlight chip needs showed power there and the lid signal missing.\n\n' +
          'A magnet nearby can do the same to a good sensor: a bracelet clasp, a phone case, or another laptop under this one. Rule that out before you pick up the soldering iron.'] }),

    // 5. A comeback: the handheld is repaired and sent home to the thing that ruined it.
    job('hec-dock', 4, 'upstream', [['TV picture', 'flickering'], ['Charge icon', 'flickering'], ['Screen', 'steady']], { title: 'Repaired twice, home twice',
      story: 'In its dock the TV picture cuts out and the charge icon blinks. In my hands the screen is fine. Two shops put in a new USB chip. Each time it lasted about a week.',
      parts: [p('supply', 0, 1, 'Wall brick'), p('wire', 1, 1, 'Brick cord', [0]), p('regulator', 2, 1, 'Dock board', [1]), p('wire', 3, 1, 'Dock plug', [2]), p('switch', 4, 1, 'Docked', [3], { on: 1 }), p('limit', 5, 1, 'USB chip', [4]), p('buffer', 6, 0, 'Video chip', [5]), p('load', 7, 0, 'TV picture', [6]),
        p('regulator', 6, 2, 'Charge chip', [5]), p('load', 7, 2, 'Charge icon', [8]), p('supply', 4, 4, 'Battery'), p('regulator', 5, 4, 'Power chip', [10]), p('load', 6, 4, 'Screen', [11])],
      modules: [], fault: [2, 'high'], kills: [{ p: 5 }],
      manual: {
        system: 'In the hands, the handheld runs from its battery through its own power chip. In the dock, power comes from the wall brick, and the board in the dock brings it to the level the handheld asks for. It goes in through the plug to the USB chip, which looks after everything that enters by the socket. Above its limit the chip cuts off and tries again. Charging and the picture for the TV both depend on it.',
        modules: {},
        parts: { 0: 'Wall brick: the power supply in the wall.', 1: 'Brick cord: from the brick to the dock.', 2: 'Dock board: the circuit in the dock that sets the level sent to the handheld.', 3: 'Dock plug: the plug that the handheld slides onto.',
          4: 'Docked: whether the handheld sits in its dock.', 5: 'USB chip: guards the socket and cuts off above its limit. New last month.', 6: 'Video chip: makes the picture for the TV.', 7: 'TV picture: the game on the TV.',
          8: 'Charge chip: fills the battery from the dock.', 9: 'Charge icon: shown on the screen while it charges.', 10: 'Battery: the battery in the handheld.', 11: 'Power chip: makes the supply for the screen.', 12: 'Screen: the handheld\'s own screen.' },
        notes: ['Tip: when a repair lasts a week, ask where the device goes when it leaves your counter.',
          'A steady line that is at the wrong level looks smooth on a scope. Read the level as well as the shape.'] } },
      { herring: 'USB chip',
        scene: 'A handheld game console, back on a counter for the third time this fall. Both earlier repairs tested fine on the shop\'s own charger and went home the same day. The owner says it only acts up on the TV, so this time you asked for everything it is used with. The dock is a small folding one from an online store, bought for travel.',
        ask: [['When did the trouble start?', 'In September, a few weeks after I got the travel dock.'], ['Did the shops see the dock?', 'No. They only asked for the console.']],
        how: ['How an accessory can ruin a good repair',
          'A charger and a device agree on a level before full power flows. A badly made dock can send more than was agreed. The chip behind the socket takes the hit, cuts off, tries again, and in the end it gives out. Cheap docks have ruined many handhelds this way.\n\n' +
          'Both shops replaced the chip and tested it on their own charger, where it was perfect. Then it went home to the same dock. Measuring at the plug in the dock showed the level before another chip was lost.\n\n' +
          'Ask for the charger, the cable and the dock with every charging complaint, and test with those.'] }),

    // 6. Four arms built alike. The good one tells you what the twitching one is missing.
    job('hec-drone', 4, 'compare', [['Rear motor', 'flickering'], ['Front motor', 'steady']], { title: 'One arm twitches',
      story: 'My camera drone will not lift off. The rear motor twitches and the front motor spins fine. The store put a new motor on that arm and it twitches just the same.',
      parts: [p('supply', 0, 2, 'Battery'), p('wire', 1, 2, 'Power board', [0]), p('buffer', 2, 2, 'Flight chip', [1]), p('wire', 3, 1, 'Front signal', [2]), p('wire', 3, 0, 'Front power', [1]), p('and', 4, 0, 'Front driver', [4, 3]), p('wire', 5, 0, 'Front wires', [5]), p('load', 6, 0, 'Front motor', [6]),
        p('wire', 3, 3, 'Rear signal', [2]), p('wire', 3, 4, 'Rear power', [1]), p('and', 4, 3, 'Rear driver', [8, 9]), p('wire', 5, 3, 'Rear wires', [10]), p('load', 6, 3, 'Rear motor', [11])],
      modules: [{ id: 'arm', name: 'Rear arm', line: 'The folding arm, glued shut: the driver for its motor and the two lines that come in through the hinge.', parts: [8, 9, 10] }], fault: [8, 'noisy'],
      manual: {
        system: 'The battery feeds a power board, and the power board feeds the flight chip and every arm. Each arm has a small driver that turns battery power into what its motor needs. The driver takes two things: power, and a signal from the flight chip that says how fast to turn. Both lines pass through the hinge where the arm folds. The arms are built alike, so a reading on one can be set beside the same reading on another.',
        modules: { arm: 'Rear arm: the driver and the two lines into it. Test from outside: the output of the driver, at the motor wires.' },
        parts: { 0: 'Battery: the flight battery.', 1: 'Power board: shares the battery among the arms and the flight chip.', 2: 'Flight chip: keeps the drone level and tells each motor how fast to turn.',
          3: 'Front signal: the speed signal to the front arm.', 4: 'Front power: battery power to the front arm.', 5: 'Front driver: drives the front motor.', 6: 'Front wires: the three wires to the front motor.', 7: 'Front motor: the motor on the front arm.',
          8: 'Rear signal: the speed signal to the rear arm, a hair-thin wire through the hinge.', 9: 'Rear power: battery power to the rear arm.', 10: 'Rear driver: drives the rear motor.', 11: 'Rear wires: the three wires to the rear motor.', 12: 'Rear motor: the motor on the rear arm, new last week.' },
        notes: ['Tip: with two units built alike, the working one is your manual. Read the same point on both.',
          'Symptom: a motor that twitches and will not get up to speed. Causes: the motor, its wires, its driver, or what the driver is told.'] } },
      { herring: 'Rear motor',
        scene: 'A wedding videographer unfolds a camera drone on your counter. It has been folded and unfolded a few thousand times. It had a soft landing in tall grass last month and flew for two more weekends. The store that sold it changed the motor on that arm. The next wedding is on Saturday, on a lake.',
        ask: [['Did it crash?', 'Never. It settled into some grass once, and it flew fine afterward.'], ['Does it twitch at any speed?', 'It starts twitching as soon as the motors start. It never gets going.']],
        how: ['What a drone motor needs to run',
          'A drone motor does not run straight from the battery. A driver in the arm feeds its three wires in turn, and the flight chip tells the driver how fast. If that order arrives full of noise, the driver stumbles, and the motor twitches as if it were bad.\n\n' +
          'The front arm showed what a clean order looks like. On the rear arm the power was clean, and the signal was already rough where it came through the hinge. Years of folding had worn the shield off a thin wire.\n\n' +
          'Anything that passes through a hinge wears there first: laptop lids, folding phones, headphones and drones.'] })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
