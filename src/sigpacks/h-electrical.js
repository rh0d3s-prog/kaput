/* Signal set: Past the panel (the hard set of the Home electrical shop, grades 3 and 4; test/test-hard-sets.js, pars in
   test/fixtures/hard/electrical.json). Six boards on the electric skin: exit signs seen only on their batteries, a
   relay that does not listen to one of its two signals, a low voltage supply pulled down by a branch that is off, a standby generator that runs while the house stays dark, a car charger that pauses on a wrong reading,
   and a drive that dies of what feeds it. Grounding is general trade knowledge; an electrician should read it.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  // The manual's parts lines, one per part in board order; each starts with its part's name.
  function lines(parts, L) { var m = {}; parts.forEach(function (q, i) { m[i] = q.n + ': ' + L[i]; }); return m; }
  function job(j) {
    j.skin = 'electric'; j.rig.skin = 'electric';
    j.rig.manual.parts = lines(j.rig.parts, j.rig.manual.parts);
    if (j.questions) j.rig.questions = j.questions.length;
    return j;
  }

  SC.addSet({ id: 'hard-electrical', shop: 'electrical', area: 'Around the house', title: 'Past the panel', blurb: 'Circuits that only act up under load, and devices that take the blame for the wiring.', jobs: [

    // 1. Inspection: the signs look perfect while the power is on. Only an outage shows what is behind them.
    job({ id: 'hel-exit', grade: 3, move: 'every', says: [['Hall lights', 'steady'], ['Front sign', 'steady'], ['Side sign', 'steady']],
      scene: 'A church hall built in 1982, rented out for weddings and bingo. The fire inspector comes on Thursday, and the trustees want to be ready. The hall has two lit exit signs, and each has its own battery inside for when the power goes out. The power is on and everything that can be seen is lit. Nobody remembers when the hall was last tried in the dark.',
      rig: { title: 'Exit signs before the inspector', inspect: 1, limit: { min: 24 },
        story: 'The hall lights work, and the front sign and the side sign are both lit. Please go over them and sign the card, so we are ready for Thursday.',
        parts: [p('supply', 0, 2, 'Panel'), p('switch', 1, 2, 'Hall breaker', [0], { on: 1 }), p('wire', 2, 2, 'Hall circuit', [1]), p('load', 3, 2, 'Hall lights', [2]),
          p('supply', 1, 0, 'Front battery'), p('fuse', 2, 0, 'Front fuse', [4]), p('wire', 3, 0, 'Front wire', [5]), p('or', 4, 1, 'Front relay', [2, 6]), p('load', 5, 1, 'Front sign', [7]),
          p('supply', 1, 4, 'Side battery'), p('fuse', 2, 4, 'Side fuse', [9]), p('wire', 3, 4, 'Side wire', [10]), p('or', 4, 3, 'Side relay', [2, 11]), p('load', 5, 3, 'Side sign', [12])],
        modules: [], fault: [11, 'dead'],
        manual: {
          system: 'The hall breaker feeds the ceiling lights and both exit signs. Each sign also has a battery, a small fuse and a wire inside its case. A relay in the sign takes either source, so the sign is lit from the hall circuit while there is power and from the battery when there is not. Turning the hall breaker off does what an outage does.',
          modules: {},
          parts: ['the building supply.', 'feeds the hall lights and both signs, on now.', 'the wiring from the breaker to the lights and the signs.', 'the ceiling lights, with no battery of their own.',
            'the battery in the sign over the front doors.', 'protects the front battery.', 'front fuse to the relay, on two push-on clips.', 'takes the hall circuit or the battery.', 'the sign over the front doors.',
            'the battery in the sign over the side door.', 'protects the side battery.', 'side fuse to the relay, on two push-on clips.', 'takes the hall circuit or the battery.', 'the sign over the side door.'],
          notes: ['Tip: two sources that can each do the job hide one another. To see one of them, take the other away.', 'Sign the card only when nothing is left that could still be wrong.'] } },
      how: { h: 'What a lit exit sign does not tell you', b: 'An exit sign runs from the building power all day and keeps a battery charged behind it. A relay inside takes whichever source is there. So a lit sign proves the building power, and says nothing about the battery side.\n\n' +
        'Turning the breaker off makes an outage on purpose. The front sign stayed lit and the side sign went out. The side battery and its fuse read normal, so the break was in the wire after them: one push-on clip had turned green and let go. A new battery, the usual cure, would have changed nothing.\n\n' +
        'In the US these signs are commonly tested for half a minute every month and for an hour and a half once a year, with the results written down. Local rules vary.' } }),

    // 2. Two signals decide. The photocell gets replaced every time, and it has been telling the truth.
    job({ id: 'hel-lot', grade: 3, move: 'inputs', says: [['Lot lights', 'steady'], ['Store sign', 'steady']], herring: 'Photocell',
      scene: 'A hardware store with a small parking lot, at two in the afternoon under a clear sky. Four pole lights stand over the lot, and all of them are lit. The controls are in a gray cabinet by the back door: a time switch, a relay and a contactor. The photocell is on the roof, and covering it with a glove makes it think night has come.',
      questions: [{ q: 'What has been done so far?', a: 'Two new photocells since spring. The second one came from a different supply house.' }, { q: 'Do they ever go off?', a: 'At eleven at night, when the time switch turns off. Then on again at six in the morning, and they stay on.' }],
      rig: { title: 'Lights on at noon', modes3: 1,
        story: 'The lot lights burn all day long in full sun. The store sign runs off the same time switch, and it keeps the right hours. We are on our third photocell.',
        parts: [p('supply', 0, 2, 'Panel'), p('fuse', 1, 2, 'Lot breaker', [0]), p('wire', 2, 0, 'Pole feed', [1]), p('fuse', 2, 3, 'Control fuse', [1]),
          p('switch', 3, 2, 'Time switch', [3], { on: 1 }), p('switch', 3, 4, 'Photocell', [3], { on: 0 }), p('wire', 4, 4, 'Roof wire', [5]),
          p('load', 4, 1, 'Store sign', [4]), p('and', 5, 3, 'Night relay', [4, 6]), p('buffer', 6, 1, 'Lot contactor', [8, 2], { u: ['power'] }), p('load', 7, 1, 'Lot lights', [9])],
        modules: [], fault: [8, 'deaf2'],
        manual: {
          system: 'The lot breaker feeds the pole lights through a contactor, a heavy-duty switch, and a small control circuit through its own fuse. The time switch closes during store hours, and the photocell closes when it is dark. A relay in the cabinet needs both before it turns the contactor on. The store sign runs on the time switch alone.',
          modules: {},
          parts: ['the store supply.', 'protects the lot circuit and its controls.', 'the heavy wire from the breaker to the contactor.', 'protects the control circuit.',
            'closed from six in the morning to eleven at night, closed now.', 'on the roof. It closes in the dark and opens in daylight, open now.', 'from the photocell down to the cabinet.',
            'the sign over the door, on the time switch.', 'needs both the time switch and the photocell.', 'needs the feed and the call from the cabinet, then powers the poles.', 'the four pole lights.'],
          notes: ['Tip: when two signals decide one thing, change them one at a time and see whether the thing notices each of them.',
            'Symptom: lights on in daylight. Causes: a signal that says night in the day, or something after it that does not listen.'] } },
      how: { h: 'A sensor is only as good as what listens to it', b: 'Outdoor lights on a business are often run by two controls at once. A time switch says the store is in its hours, and a photocell says it is dark. A relay takes both and turns on a contactor, the big switch that carries the pole lights.\n\n' +
        'The relay here acted on the time switch alone. One of its two contacts, the one the photocell works, had welded closed, so it was as if night never ended. Every new photocell opened in the sun as it was made to, and nothing after it cared. Two readings settle it: no power on the wire down from the roof, and the relay calling for light anyway.\n\n' +
        'A lamp that burns all day wears out in half the time. When a new sensor changes nothing, check that it is being heard.' } }),

    // 3. Every light that is on is dim. The branch that pulls them down is one nobody mentions, because it is switched off.
    job({ id: 'hel-strips', grade: 3, move: 'neighbor', says: [['Sink light', 'dim'], ['Stove light', 'dim'], ['Range hood', 'steady']], herring: 'Transformer',
      scene: 'A kitchen remodel in a 1960s split-level, finished last month. Strips of low voltage lights run under the cabinets, and small lights in the pantry and the pull-out drawer come on when their doors are opened. A new refrigerator was pushed into its alcove two weeks ago. The pantry and the drawer are closed, and the counter lights have been on all evening.',
      rig: { title: 'Dim under the cabinets',
        story: 'The sink light and the stove light have gone dim. The range hood on the same breaker is fine. The remodeler already put in a new transformer, and nothing changed.',
        parts: [p('supply', 0, 2, 'Panel'), p('fuse', 1, 2, 'Breaker 8', [0]), p('load', 2, 0, 'Range hood', [1]), p('regulator', 2, 2, 'Transformer', [1]), p('wire', 3, 2, 'Splice block', [3]),
          p('wire', 4, 0, 'Sink cable', [4]), p('load', 5, 0, 'Sink light', [5]), p('wire', 4, 1, 'Stove cable', [4]), p('load', 5, 1, 'Stove light', [7]),
          p('wire', 4, 3, 'Pantry cable', [4]), p('switch', 5, 3, 'Pantry switch', [9], { on: 0 }), p('load', 6, 3, 'Pantry light', [10]),
          p('wire', 4, 4, 'Drawer cable', [4]), p('switch', 5, 4, 'Drawer switch', [12], { on: 0 }), p('load', 6, 4, 'Drawer light', [13])],
        modules: [{ id: 'box', name: 'Cabinet box', line: 'The metal box over the stove with the transformer and the splices in it.', parts: [3, 4] }],
        fault: [9, 'short'],
        manual: {
          system: 'Breaker 8 feeds the range hood and a transformer in a metal box above the stove. The transformer turns house power into low voltage, and the splice block beside it feeds four thin cables. Two go to the lights over the counter. The other two go to the pantry and the drawer, each through a switch that closes when the door is opened. All four cables are live whenever the transformer is.',
          modules: { box: 'Cabinet box: the transformer and the splice block. Test from outside: the splice block, where the four cables leave.' },
          parts: ['the house supply.', 'protects the kitchen lighting circuit.', 'the hood light and fan, ahead of the transformer.', 'turns house power into low voltage for the lights.', 'joins the transformer to the four cables.',
            'splice block to the light over the sink.', 'the strip over the sink.', 'splice block to the light beside the stove.', 'the strip beside the stove.',
            'splice block to the pantry door switch.', 'closes when the pantry is opened.', 'the light in the pantry.',
            'splice block to the drawer switch.', 'closes when the drawer is pulled out.', 'the light in the pull-out drawer.'],
          notes: ['Tip: things on one supply share what it has to give. A branch can take from the others without a light of its own to show it.',
            'Symptom: every light that is on is dim by the same amount. Causes: anything they share, and anything else wired to it.'] } },
      how: { h: 'Why a small power supply goes low', b: 'A low voltage transformer for lights makes only as much power as it was built for. Every cable on its splice block shares that. If one cable is pinched and its two wires touch, the current goes there, and everything else on the block gets less.\n\n' +
        'Here the refrigerator had been pushed back onto the pantry cable. The pantry switch was off, so nobody saw a problem there, but the cable ahead of the switch was live all the time. The lights over the counter went dim, and a new transformer was dragged down just like the old one. With each cable read at the splice block, the pantry cable was the one with no power on it.\n\n' +
        'The quick way on the job: lift one cable at a time off the splices and watch the lights. They come back when the right one is off.' } }),

    // 4. The generator passes its test every week, because the test never moves the house over.
    job({ id: 'hel-standby', grade: 4, move: 'twoneeds', says: [['Furnace', 'dark'], ['Fridge', 'dark'], ['Power light', 'steady']], herring: 'Generator',
      scene: 'A farmhouse at the end of a long road, with the power out for miles around since six. The standby generator beside the house started on its own and is running smoothly. Its weekly test is every Sunday at noon, and it has passed every one for three years. The test starts the engine and stops it again. In the basement the gray transfer box hangs beside the backup panel.',
      rig: { title: 'Generator on, house dark',
        story: 'The power is out and the generator started by itself. Its power light is on, but the furnace and the fridge are dark. It passes its test every Sunday, so what did we pay for?',
        parts: [p('supply', 0, 0, 'Utility'), p('switch', 1, 0, 'Utility main', [0], { on: 0 }),
          p('supply', 0, 2, 'Generator'), p('fuse', 1, 2, 'Gen breaker', [2]), p('load', 2, 1, 'Power light', [3]), p('wire', 2, 2, 'Gen cable', [3], { b: 1 }),
          p('supply', 0, 4, 'Start battery'), p('buffer', 1, 4, 'Gen controller', [6]), p('wire', 2, 4, 'Control wire', [7], { b: 1 }), p('buffer', 3, 3, 'Transfer relay', [8]),
          p('and', 4, 2, 'Gen contacts', [5, 9]), p('or', 5, 1, 'House terminals', [1, 10]), p('wire', 6, 1, 'Backup panel', [11]), p('load', 7, 0, 'Furnace', [12]), p('load', 7, 2, 'Fridge', [12])],
        modules: [{ id: 'ts', name: 'Transfer box', line: 'The gray box that moves the house from the utility to the generator. Its cover is held by four screws.', parts: [9, 10, 11] }],
        fault: [9, 'dead'],
        manual: {
          system: 'In an outage the controller on the generator starts the engine from its own battery. Once the engine is up to speed it sends a low voltage call to the transfer box in the basement. A small relay in the box answers the call and closes the generator side. The house terminals take whichever side is closed and feed the backup panel. The generator power and the call travel in two separate cables, buried together.',
          modules: { ts: 'Transfer box: the relay, the generator contacts and the house terminals. Test from outside: the house terminals, where the feed to the backup panel leaves.' },
          parts: ['the power company supply, out since six. The utility main is turned off here while you work; turning it on stands for the power coming back.', 'the main switch on the utility side, off now.', 'the engine and what it makes, running now.', 'the breaker on the generator itself.', 'the green light on the generator, after its breaker.',
            'the generator power to the house. Buried: testing it costs one extra test.', 'starts the engine and runs the controller.', 'starts the engine and calls for the house.', 'carries the call to the basement. Buried: testing it costs one extra test.',
            'takes the call and switches on the generator side.', 'need the generator power and the relay to close them.', 'take the utility side or the generator side.', 'the circuits that are backed up.', 'on the backup panel.', 'on the backup panel.'],
          notes: ['Tip: a switch that moves a house needs two things, the power to carry and the order to move. Find which one is missing.',
            'A weekly test of the engine proves the engine. It proves the rest only if the test moves the house over.'] } },
      how: { h: 'Why a generator can pass every test and still let you down', b: 'A standby system is two machines. One makes the power. The other, the transfer switch, takes the house off the utility and puts it on the generator. Between them runs a power cable and a thin control cable.\n\n' +
        'The generator did its part: its light was on and full power reached the basement. The call to move arrived too. The small relay that answers the call had a burned coil, so the generator side never closed and the house sat between the two. The Sunday test started the engine and shut it off again, with the house on the utility all the time, so it could never have shown this.\n\n' +
        'Most controllers can also be set to test with a transfer. The lights blink twice, and you know that every part works.' } }),

    // 5. The charger keeps pausing. The manager that stops it is right, about a number that is wrong.
    job({ id: 'hel-clamp', grade: 4, move: 'guess', says: [['Car charging', 'flickering'], ['Kitchen', 'steady']], herring: 'Load manager',
      scene: 'A bungalow with a 100 amp service and a car charger added in the fall. The service is small, so a load manager in the garage watches how much the house is using and pauses the car when the total gets too big. A current clamp around the feeder in the panel tells it. The house is quiet tonight, with one lamp and the fridge on, and the car has started and stopped six times in an hour.',
      questions: [{ q: 'When did it begin?', a: 'The week the panel was tidied up for the sale photos. Before that it charged all night.' }, { q: 'What does the app say?', a: 'House near its limit, car paused. With one lamp on.' }],
      rig: { title: 'The car that stops charging',
        story: 'Car charging keeps starting and stopping all night. The kitchen is fine and hardly anything is on. The charger company says it must be the load manager, and they want 400 dollars for one.',
        parts: [p('supply', 0, 1, 'Service'), p('fuse', 1, 0, 'Charger breaker', [0]), p('wire', 2, 0, 'Charger cable', [1]),
          p('wire', 1, 2, 'House feeder', [0]), p('load', 2, 3, 'Kitchen', [3]), p('sensor', 2, 2, 'Feeder clamp', [3]), p('wire', 3, 2, 'Signal cord', [5]),
          p('limit', 4, 2, 'Load manager', [6]), p('wire', 5, 2, 'Go-ahead wire', [7]), p('and', 6, 1, 'Charger relay', [2, 8]), p('load', 7, 1, 'Car charging', [9])],
        modules: [], fault: [5, 'high'],
        manual: {
          system: 'The service feeds the house through the main feeder, and the car through its own breaker and cable. A current clamp sits around the house feeder and sends what it measures down a thin cord to the load manager. The manager gives the car a go-ahead while the house is at or under its setting, and takes it away when the house goes over. The charger relay needs both its power and the go-ahead.',
          modules: {},
          parts: ['the supply from the street, 100 amps.', 'protects the car circuit.', 'the heavy cable to the garage.', 'the main conductor to the house circuits.', 'the kitchen circuits.',
            'a ring around the house feeder. It sends what it measures.', 'the thin cord from the panel to the garage.', 'gives the go-ahead while the house is at or under its setting.', 'from the load manager to the charger.',
            'needs the car circuit and the go-ahead.', 'the power that reaches the car.'],
          notes: ['Tip: a control acts on what it is told. Read what goes into it as well as what comes out.',
            'Symptom: something starts and stops over and over. Causes: its power coming and going, its permission coming and going, or the reading behind the permission.'] } },
      how: { h: 'How a car can be paused by its own charging', b: 'A small service can run a car charger if something watches the total. A current clamp, a ring around one wire, measures what the house uses. The load manager compares that with its setting and pauses the car when there is no room.\n\n' +
        'The clamp was counting the car as part of the house. When the panel was tidied, it was snapped back on around the feeder and the car cable together. Each time the car began to charge, the manager was told the house had gone over, so it paused the car. Then the number fell and it let the car start again. Your own meter on the feeder alone, beside what the clamp sends, showed the difference.\n\n' +
        'A new manager would have been told the same wrong number. Before a control is replaced, compare what it is told with a reading of your own.' } }),

    // 6. A comeback: the drive is the victim of the supply ahead of it. New drives die the same way.
    job({ id: 'hel-drive', grade: 4, move: 'upstream', says: [['Dust collector', 'flickering'], ['Shop lights', 'steady']], herring: 'Drive cutout',
      scene: 'A cabinet shop in a strip mall. The building has 208 volt power and the dust collector wants 240, so a locked gray box raises it. The motor runs through an electronic drive, which sets its speed. The drive on the wall is the third one this year, and each one cut out more and more often until it quit. The heater on the same boosted line is off until the shop gets cold.',
      questions: [{ q: 'When does it cut out?', a: 'Mostly early, before the rest of the mall opens. By noon it can run an hour at a time.' }, { q: 'Who set up the gray box?', a: 'It came from our old building, with the machines. The mover hooked it up.' }],
      rig: { title: 'It eats every new drive',
        story: 'The dust collector cuts out and comes back all morning. The shop lights are steady. This is the third drive, so I think they are junk and I want another brand.',
        parts: [p('supply', 0, 2, 'Building supply'), p('fuse', 1, 0, 'Light breaker', [0]), p('load', 2, 0, 'Shop lights', [1]),
          p('fuse', 1, 2, 'Machine breaker', [0]), p('wire', 2, 2, 'Box feed', [3]), p('wire', 3, 2, 'Transformer', [4]), p('wire', 4, 2, 'Machine line', [5]),
          p('switch', 5, 4, 'Heater switch', [6], { on: 0 }), p('load', 6, 4, 'Heater', [7]),
          p('limit', 5, 2, 'Drive cutout', [6]), p('buffer', 6, 2, 'Drive output', [9]), p('load', 7, 2, 'Dust collector', [10])],
        modules: [{ id: 'gray', name: 'Gray box', line: 'The locked box that raises the building power to what the machines need.', parts: [4, 5] },
          { id: 'drive', name: 'Drive module', line: 'The electronic drive on the wall. It comes as one unit.', parts: [9, 10], swap: { min: 40, usd: 620 } }],
        fault: [5, 'high'], kills: [{ m: 1 }],
        manual: {
          system: 'The building supply feeds the lights through one breaker and the machines through another. The gray box raises the voltage to what the machines are built for. The machine line then feeds the drive for the dust collector, and a heater on its own switch. The drive guards itself: while its supply is above its setting, it cuts out and tries again.',
          modules: { gray: 'Gray box: the feed into it and the transformer. Test from outside: the transformer, where the machine line leaves.', drive: 'Drive module: the cutout and the output to the motor. Test from outside: the output.' },
          parts: ['the power from the mall, 208 volts.', 'protects the lights.', 'the ceiling lights, on the plain building supply.', 'protects the machines.', 'the wires into the gray box.', 'raises the building voltage by a fixed share, set by how its wires are joined.',
            'from the gray box to the machines.', 'the wall switch for the heater, off now.', 'on the machine line.', 'passes the supply while it is at or under its setting.', 'makes the motor run at its set speed, whatever the line does.', 'the motor and fan on the roof.'],
          notes: ['Tip: when the new one goes the way of the old one, stop buying and read what feeds it.',
            'Symptom: a drive that cuts out and starts again. Causes: the drive itself, a feed with gaps in it, or a feed that is not what the drive is built for.'] } },
      how: { h: 'What kills a good drive', b: 'Many buildings have 208 volt power, and many machines want 240. A boost transformer makes up the difference by adding a fixed share, and how much it adds depends on which of its wires are joined. An electronic drive protects itself: when the line is above what it can take, it cuts out and waits.\n\n' +
        'The gray box had been wired for a building with lower voltage. Here it raised the line well past 240, and most of all early in the day, when little else in the mall was drawing power. Each drive cut out to save itself, over and over, until its parts gave up. The same line would have cooked the heater too.\n\n' +
        'The drive had been right from the first day. One reading at the machine line costs a minute; the three drives cost more than the dust collector.' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
