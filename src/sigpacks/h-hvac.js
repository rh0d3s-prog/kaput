/* Signal set: The coldest night (the hard set of the Heating and cooling shop, grades 3 and 4; test/test-hard-sets.js,
   pars in test/fixtures/hard/hvac.json). Six boards on the hvac skin: a zone that only gets heat when another zone
   asks for it, a barn on the same propane tank as a house that is fine, a heated floor that swings, a heat pump that
   never clears its ice, a furnace that eats limit switches, and the second boiler nobody has needed yet. Grounding is
   general trade knowledge; a heating technician should read it. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  // The manual's parts lines, one per part in board order; each starts with its part's name.
  function lines(parts, L) { var m = {}; parts.forEach(function (q, i) { m[i] = q.n + ': ' + L[i]; }); return m; }
  function job(j) {
    j.skin = 'hvac'; j.rig.skin = 'hvac';
    j.rig.manual.parts = lines(j.rig.parts, j.rig.manual.parts);
    if (j.questions) j.rig.questions = j.questions.length;
    return j;
  }

  SC.addSet({ id: 'hard-hvac', shop: 'hvac', area: 'Around the house', title: 'The coldest night', blurb: 'Systems that run fine in the afternoon and quit when it matters.', jobs: [

    // 1. The bedroom has heat whenever the den does. Alone, its call never reaches the boiler.
    job({ id: 'hhv-zones', grade: 3, move: 'flip', says: [['Bed radiator', 'dark']], herring: 'Bed thermostat',
      scene: 'A brick house from the 1920s with hot water heat and two zones, the den and the bedroom. It is three in the morning and the couple are awake in coats. The den is set back at night, so its thermostat is not calling. The bedroom thermostat is, and its little flame symbol is lit. In the cellar the boiler sits silent.',
      questions: [{ q: 'Is it ever warm up there?', a: 'All evening, while we watch television in the den. Then it goes cold a few hours after we go up.' }, { q: 'Has anybody worked on it?', a: 'Our son put in a new bedroom thermostat. It made no difference.' }],
      rig: { title: 'Cold bedroom at 3 am',
        story: 'The bed radiator goes stone cold every night, and it is warm again the next evening. We have a new thermostat up there and it is calling right now.',
        parts: [p('supply', 0, 2, 'Transformer'), p('switch', 1, 1, 'Bed thermostat', [0], { on: 1 }), p('wire', 2, 1, 'Bed valve', [1]), p('fuse', 3, 1, 'Bed end-switch', [2]), p('wire', 4, 1, 'Bed call', [3]),
          p('switch', 1, 3, 'Den thermostat', [0], { on: 0 }), p('wire', 2, 3, 'Den valve', [5]), p('fuse', 3, 3, 'Den end-switch', [6]), p('wire', 4, 3, 'Den call', [7]),
          p('or', 5, 2, 'Boiler', [4, 8]), p('and', 6, 0, 'Bed pipe', [2, 9]), p('load', 7, 0, 'Bed radiator', [10]), p('and', 6, 4, 'Den pipe', [6, 9]), p('load', 7, 4, 'Den radiator', [12])],
        modules: [], fault: [3, 'dead'],
        manual: {
          system: 'A transformer makes 24 volts for the thermostats. Each thermostat powers a motor valve in the cellar, which opens its zone to the hot water main. When a valve has opened all the way, it closes a small switch inside its own head, and that sends the call on to the boiler. The boiler and its pump run while either call is there. A radiator gets heat when its valve is open and the boiler is running.',
          modules: {},
          parts: ['24 volts for both zones.', 'on the bedroom wall, calling now.', 'the motor valve for the bedroom zone.', 'inside the head of the bedroom valve. It closes when the valve is all the way open.', 'two thin wires from the bedroom valve to the boiler.',
            'on the den wall, set back at night, not calling now.', 'the motor valve for the den zone.', 'inside the head of the den valve. It closes when the valve is all the way open.', 'two thin wires from the den valve to the boiler.',
            'fires and runs its pump on a call from either zone.', 'the hot water pipe to the bedroom, past its valve.', 'the radiator under the bedroom window.', 'the hot water pipe to the den, past its valve.', 'the radiators in the den.'],
          notes: ['Tip: when something works at one time and not at another, find out what else is running at the good time. Then turn that on yourself.',
            'Symptom: a zone that is warm in the evening and cold at night. Causes: its own path to the boiler, or its own path from the boiler.'] } },
      how: { h: 'A zone that borrows heat from its neighbor', b: 'A motor valve on a heating zone does two jobs. It opens the pipe, and once it is open it closes a little switch in its head that tells the boiler to fire. Two separate things, in one brass body.\n\n' +
        'The bedroom valve opened every time. The switch in its head no longer closed, so the boiler never heard from the bedroom. In the evening the den was calling, the boiler ran for the den, and hot water went through the open bedroom valve as well. When the den was set back, the bedroom went cold with its thermostat still calling.\n\n' +
        'Turning the den up at three in the morning showed it in minutes: the bedroom warmed, so its valve and pipe were good. Many of these valve heads can be changed without draining the system.' } }),

    // 2. The tank feeds a house and a barn. The house has a second regulator, so a fine house says nothing about the tank.
    job({ id: 'hhv-brooder', grade: 3, move: 'hidden', says: [['Brooders', 'dim'], ['House stove', 'steady'], ['House furnace', 'steady']], herring: 'Brooders',
      scene: 'A poultry farm at four in the morning, five below zero. Nine thousand chicks are huddled under the gas brooders in the barn, and the brooders are burning low. The farmhouse runs off the same propane tank, and it is warm. The farmer has cleaned two of the brooders by flashlight, and they burn just like the rest.',
      questions: [{ q: 'Is it always like this?', a: 'In the daytime they keep up. It is the cold nights, when all of them burn at once.' }, { q: 'How much is in the tank?', a: 'The gauge on top says 60 percent. The truck came last week.' }],
      rig: { title: 'Cold chicks, warm house',
        story: 'The brooders in the barn are burning low and the chicks are piling up. The house stove and the house furnace are fine on the same tank, so it has to be the brooders themselves.',
        parts: [p('supply', 0, 2, 'Propane tank'), p('regulator', 1, 2, 'Tank regulator', [0]), p('wire', 2, 2, 'Yard line', [1], { b: 1 }),
          p('regulator', 3, 0, 'House regulator', [2]), p('wire', 4, 0, 'House line', [3]), p('load', 5, 0, 'House stove', [4]), p('load', 5, 1, 'House furnace', [4]),
          p('wire', 3, 3, 'Barn line', [2], { b: 1 }), p('switch', 4, 3, 'Barn valve', [7], { on: 1 }), p('wire', 5, 3, 'Barn strainer', [8]), p('wire', 6, 3, 'Brooder header', [9]), p('load', 7, 3, 'Brooders', [10])],
        modules: [], fault: [1, 'weak'],
        manual: {
          system: 'Propane leaves the tank through a first regulator, which brings it down to a pressure for the yard. One buried line carries it to a tee. The house side goes through a second regulator, which sets the low pressure that the stove and the furnace want. The barn side runs on to the brooders at yard pressure, through a shutoff and a strainer.',
          modules: {},
          parts: ['the tank behind the barn, 60 percent full.', 'on the tank. It brings tank pressure down for the yard.', 'the buried line to the tee. Buried: testing it costs one extra test.', 'on the back wall of the house. It sets the low pressure for the house.', 'the pipe inside the house.', 'the kitchen stove.', 'the furnace in the cellar.',
            'the buried line from the tee to the barn. Buried: testing it costs one extra test.', 'the shutoff on the barn wall, open all the way.', 'a fine screen that keeps grit out of the brooders.', 'the pipe along the barn that feeds every brooder.', 'twelve gas heaters hung over the chicks.'],
          notes: ['Tip: a regulator gives out the same pressure whether its own feed is strong or only just enough. Ask what a good reading is taken after.',
            'Symptom: one building low, the other fine. Causes: anything the low one has to itself, and anything the good one would not notice.'] } },
      how: { h: 'Why the house did not feel it', b: 'A propane system often steps its pressure down twice. The regulator on the tank sets a middle pressure for the yard. A second one at the house brings that down to the few ounces a stove needs, and it can do that from a strong yard line or a tired one.\n\n' +
        'The regulator on the tank had grown stiff with age and could no longer pass enough gas. The house regulator made up for it, so the stove and furnace burned as always. The brooders take yard pressure as it comes. They were the only thing on the farm that could show the trouble, and the colder the night, the more gas they asked for.\n\n' +
        'Before a regulator is replaced the tank is shut off, and every burner is relit and the lines are tested after. That is work for a licensed propane technician.' } }),

    // 3. The level is right everywhere on average. Watching it over time shows where the swinging begins.
    job({ id: 'hhv-floor', grade: 3, move: 'shape', says: [['Studio floor', 'flickering'], ['Lobby floor', 'flickering'], ['Baseboards', 'steady']], herring: 'Boiler',
      scene: 'A yoga studio in an old laundry building, with warm water tubing under its wooden floor. In a mild week nobody noticed a thing. Since the cold snap the floor has been too hot for bare feet and then cold, over and over, about every ten minutes. The office along the side has baseboard heaters on the same boiler. The floor pipes meet in a steel cabinet with a panel that unscrews.',
      rig: { title: 'A floor that swings hot and cold',
        story: 'The studio floor and the lobby floor swing from hot to cold and back, all through class. The baseboards in the office stay even. The boiler is twenty years old, so I suppose it is finished.',
        parts: [p('supply', 0, 2, 'Boiler'), p('wire', 1, 2, 'Main pump', [0]), p('wire', 2, 1, 'Office line', [1]), p('load', 3, 1, 'Baseboards', [2]),
          p('wire', 2, 3, 'Floor supply', [1]), p('regulator', 3, 3, 'Mixing valve', [4]), p('wire', 4, 3, 'Floor pump', [5]), p('wire', 5, 3, 'Loop header', [6]),
          p('wire', 6, 2, 'Studio loop', [7]), p('load', 7, 2, 'Studio floor', [8]), p('wire', 6, 4, 'Lobby loop', [7]), p('load', 7, 4, 'Lobby floor', [10])],
        modules: [{ id: 'cab', name: 'Floor cabinet', line: 'The steel cabinet where the boiler water is tempered and pumped out to the floor.', parts: [5, 6, 7] }],
        fault: [5, 'noisy'],
        manual: {
          system: 'The boiler makes water at 160 degrees, and the main pump sends it to the office baseboards and to the floor cabinet. A floor wants about 100 degrees, so a valve in the cabinet blends the hot water with cooler water coming back. It senses what it sends out and moves to hold that even, whatever the hot side does. The floor pump pushes the blend through the loop header and around the two loops.',
          modules: { cab: 'Floor cabinet: the mixing valve, the floor pump and the loop header. Test from outside: the loop header, where the two loops leave.' },
          parts: ['makes hot water for the whole building.', 'circulates the boiler water.', 'the pipe to the office.', 'the heaters along the office wall.', 'the hot pipe into the cabinet.', 'blends hot water with returning water to one even temperature.',
            'pushes the blended water out to the floor.', 'the row of ports that the loops connect to.', 'the tubing under the studio.', 'the wooden floor of the studio.', 'the tubing under the lobby.', 'the tiles in the lobby.'],
          notes: ['Tip: when the average is right and the comfort is wrong, one reading will not show it. Log each point for a few swings.',
            'Symptom: both floors swinging together, the baseboards even. Causes: anything the two floors share and the office does not.'] } },
      how: { h: 'How a valve ends up chasing itself', b: 'A heated floor runs on lukewarm water, blended from hot boiler water and the cool water coming back. The valve that does the blending has a sensor just after it. It sees the result, and opens or closes a little to keep it even.\n\n' +
        'The sensor had slipped out of its pocket on the pipe and hung in the air of the cabinet. It found out about each change minutes late. So the valve kept opening until the water was far too hot, then kept closing until it was far too cold. Technicians call it hunting. In mild weather the valve hardly had to move, and nobody felt it.\n\n' +
        'A single reading at the loop header would have said 100 degrees and sent you home. The log, point by point, showed an even supply going in and a swing coming out.' } }),

    // 4. The ice needs two things to clear: the time has come, and the coil is cold. One of them never reports.
    job({ id: 'hhv-defrost', grade: 4, move: 'twoneeds', says: [['Melt cycle', 'dark'], ['Compressor', 'steady']], herring: 'Melt board',
      scene: 'A ski cabin with a heat pump on a stand behind it. The outdoor unit is a solid block of ice from top to bottom, with the fan ticking against it. The owner chips it free every morning, and by midnight it is buried again. A cousin who does refrigerators replaced a small part in there in November. He has quoted 480 dollars for the circuit board next.',
      questions: [{ q: 'Did it ever clear itself?', a: 'Two winters without trouble. You would hear a whoosh and see steam, every hour or so.' }, { q: 'What did your cousin change?', a: 'A little thing with a clip and two wires. It came in a bag of five, for all brands.' }],
      rig: { title: 'A heat pump buried in ice',
        story: 'The compressor outside runs all night, and the melt cycle never comes on, so the whole unit turns into a block of ice. My cousin says it is the board.',
        parts: [p('supply', 0, 1, 'Outdoor power'), p('load', 1, 0, 'Compressor', [0]), p('buffer', 1, 1, 'Run timer', [0]), p('fuse', 1, 3, 'Coil switch', [0]), p('wire', 2, 3, 'Clip wire', [3]),
          p('and', 3, 2, 'Melt board', [2, 4]), p('switch', 3, 0, 'Test pins', [0], { on: 0 }), p('or', 4, 1, 'Melt call', [6, 5]), p('buffer', 5, 1, 'Reversing relay', [7]), p('wire', 6, 1, 'Reversing valve', [8]), p('load', 7, 1, 'Melt cycle', [9])],
        modules: [{ id: 'unit', name: 'Control corner', line: 'Behind the side panel of the outdoor unit: the board, its timer and the relay.', parts: [2, 5, 7, 8] }],
        fault: [3, 'dead'],
        manual: {
          system: 'In heating, a heat pump takes heat from the outdoor air, and frost builds on its outdoor coil. To clear it, the unit runs backward for a few minutes and warms its own coil. The board starts that only when two things are true: the run timer has counted its time, and a small switch on the coil has closed because the tube under it is at freezing. Then a relay powers the reversing valve. Touching the two test pins together calls for the melt without asking either one.',
          modules: { unit: 'Control corner: the board, its timer and the relay. Test from outside: the relay, where the wire to the valve leaves.' },
          parts: ['the power to the outdoor unit.', 'runs and hums under the ice.', 'counts running time, and has counted enough.', 'clipped to a tube on the outdoor coil. It closes when the tube is at freezing.', 'two thin wires from the clip to the board.',
            'needs the timer and the coil before it calls for a melt.', 'two bare pins on the board, not touching now. Touching them is the technician\'s way to start a melt.', 'goes out when the pins or the board ask for it.', 'a small call switches full power to the valve.', 'turns the flow around, so the outdoor coil gets warm.', 'the steam and the whoosh that clear the ice.'],
          notes: ['Tip: when a part needs two things, find out which one it is not getting before you replace the part.',
            'New is not the same as good. A part that was just changed is tested like any other.'] } },
      how: { h: 'What a heat pump does about its own ice', b: 'Frost on the outdoor coil is normal in winter. Every so often the unit turns itself around, warms the coil for a few minutes and melts it. The board waits for two signals, so it does not waste heat on a clean coil: enough running time, and a coil at freezing.\n\n' +
        'Touching the test pins made the unit melt at once, so the relay and the valve were good. The timer was counting. The switch on the coil sat on a tube covered in ice and had not closed. It was new, from a bag made to suit every brand, and this one would not close at any temperature. The board never heard that the coil was cold, so it never called.\n\n' +
        'The circuit board was doing what it was built to do. A matching switch costs about 20 dollars. Chipping at the coil risks a hole in a tube, and that costs a great deal more.' } }),

    // 5. A comeback: the limit switch opens because the fire is too big, and opening wears it out.
    job({ id: 'hhv-limit', grade: 4, move: 'upstream', says: [['Supply air', 'flickering'], ['Return air', 'steady']], herring: 'Limit switch',
      scene: 'A row house on a street that got natural gas last summer. Before that the furnace ran on propane from a tank in the yard, and a handyman changed it over in September. On mild days it heats the house with hardly a pause. On cold nights it cuts out and comes back all night long. Two limit switches have been replaced since Thanksgiving, and the filter is new.',
      questions: [{ q: 'What happens after a new limit switch?', a: 'It runs better for two weeks, then it is cutting out again, and one morning there is no heat at all.' }, { q: 'Did the handyman leave any paperwork?', a: 'No. He was in a hurry. He changed over three more on the street the same day.' }],
      rig: { title: 'Two limit switches since fall',
        story: 'The supply air blows hot, then stops, then comes back, all night. The return air is pulling fine and the filter is new. This is the second limit switch, so maybe you have a better brand.',
        parts: [p('supply', 0, 1, 'Street gas'), p('supply', 0, 3, '24V supply'), p('switch', 1, 3, 'Thermostat', [1], { on: 1 }), p('and', 2, 2, 'Gas valve', [0, 2]), p('regulator', 3, 2, 'Valve regulator', [3]),
          p('wire', 4, 2, 'Burner row', [4]), p('limit', 5, 2, 'Limit switch', [5]),
          p('supply', 2, 4, 'House air'), p('wire', 3, 4, 'Air filter', [7]), p('wire', 4, 4, 'Blower', [8]), p('load', 5, 4, 'Return air', [9]), p('and', 6, 3, 'Plenum', [6, 9]), p('load', 7, 3, 'Supply air', [11])],
        modules: [], fault: [4, 'high'], kills: [{ p: 6 }],
        manual: {
          system: 'The gas valve opens when it has gas at its inlet and a call from the thermostat. A small regulator in the body of the valve then sets how much gas goes on to the burners. Above the burners sits a safety switch that passes the call while the furnace is at or under its set temperature, and cuts the fire off and on when it is over. Warm air reaches the rooms when there is fire below and the blower is moving air past it.',
          modules: {},
          parts: ['the gas from the street, after the meter.', '24 volts for the controls.', 'in the hall, calling now.', 'opens with gas at the inlet and a call from the hall.', 'a spring under a cap on the valve body. It sets the gas that goes to the burners.', 'a row of four, under the heat exchanger.',
            'passes the call while the furnace is at or under its set temperature.', 'the air coming back from the rooms.', 'new this month.', 'moves the air through the furnace.', 'the pull at the hall grille.', 'where the fire and the moving air meet.', 'what comes out of the floor vents.'],
          notes: ['Tip: a safety switch can open because of itself, because too little air is moving, or because there is too much fire. Only one of those is cured by a new switch.',
            'Symptom: heat that stops and starts on long runs. Causes: the switch, the air, the fire, or a call that comes and goes.'] } },
      how: { h: 'A safety switch with an honest complaint', b: 'A furnace carries a limit switch to keep it from overheating. Two things can push it there: too little air across the metal, or too much fire under it. Either way the switch opens, the fire stops, things cool off and it starts again. Each opening wears the contacts a little.\n\n' +
        'When the house changed from propane to natural gas, the burner openings were changed and the spring in the gas valve was not. The regulator still held the gas at propane pressure, about three times what these burners want. On a mild day the furnace shut off before it mattered; on a cold night it ran into its limit over and over. The air side read normal all along.\n\n' +
        'The right spring costs a few dollars, and the gas is then set with a gauge on the valve. An overfired furnace can crack its heat exchanger and let exhaust into the house, so this is a job for a licensed technician, the same day.' } }),

    // 6. Inspection: both boilers on at once looks perfect, because the good one carries the other.
    job({ id: 'hhv-lag', grade: 4, move: 'compare', says: [['Radiators', 'steady']],
      scene: 'The boiler room of a six-story apartment house in October. There are two gas boilers, side by side. The lead boiler does the everyday work, and the second one joins it only in deep cold. Last January the top floors went down to 55 degrees on the two worst nights, and then it passed. The owner wants a signed fall check before the season. The lead boiler is on now and the second is off.',
      questions: [{ q: 'What was checked last fall?', a: 'They turned on both boilers, felt the radiators, and everything was hot.' }, { q: 'Are they the same age?', a: 'Same truck, same day, eleven years ago.' }],
      rig: { title: 'Fall check, two boilers', inspect: 1, limit: { min: 34 },
        story: 'The radiators are hot and nobody has complained since spring. Please check both boilers and sign them off before the cold comes.',
        parts: [p('supply', 0, 2, 'Building gas'), p('switch', 1, 1, 'Lead switch', [0], { on: 1 }), p('wire', 2, 1, 'Lead burner', [1]), p('wire', 3, 1, 'Lead boiler', [2]), p('wire', 4, 1, 'Lead pump', [3]),
          p('switch', 1, 3, 'Second switch', [0], { on: 0 }), p('wire', 2, 3, 'Second burner', [5]), p('wire', 3, 3, 'Second boiler', [6]), p('wire', 4, 3, 'Second pump', [7]),
          p('or', 5, 2, 'Header', [4, 8]), p('load', 6, 2, 'Radiators', [9])],
        modules: [], fault: [6, 'weak'],
        manual: {
          system: 'Two matching boilers feed one header, the big pipe that all the risers come off. Each has its own switch, burner and pump, and takes gas from the same meter. The radiators get whatever the better of the two is giving. With one boiler switched off, the building runs on the other alone.',
          modules: {},
          parts: ['the gas for both boilers, after the meter.', 'runs the lead boiler, on now.', 'the burner under the lead boiler.', 'the iron block where the water takes up the heat.', 'moves the lead boiler water to the header.',
            'runs the second boiler, off now.', 'the burner under the second boiler.', 'the iron block where the water takes up the heat.', 'moves the second boiler water to the header.', 'where the two boilers join.', 'the radiators on all six floors.'],
          notes: ['Tip: two machines that share the work are checked one at a time. Together, the better one answers for both.', 'Sign the card only when nothing is left that could still be wrong.'] } },
      how: { h: 'Why both at once proves only one', b: 'Big buildings often split the heating between two boilers. The lead boiler carries an ordinary day, and the other joins in when it is bitterly cold. If both run in the fall, when either one could heat the building, the radiators are hot whatever state the second one is in.\n\n' +
        'With the lead boiler switched off, the second one ran and the radiators went lukewarm. Its switch had full gas and its burner did not give full fire. Spiders and rust had closed up part of the burner over eleven years of mostly standing still. The twin beside it, at the same points, showed what a full one reads.\n\n' +
        'On the two worst nights last winter the building needed both and got one and a half. A fall check runs each boiler alone, long enough to get hot.' } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
