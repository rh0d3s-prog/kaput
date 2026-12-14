/* Signal set: After hours. The Field calls shop's hard set (grades 3 and 4; rules in test/test-hard-sets.js, pars in
   test/fixtures/hard/field.json). Night calls in different trades, where the thing that quit is not the thing that
   failed. Each job is written whole: { id, skin, says, rig, scene, move, grade, how, questions? }. Job ids are stable:
   saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(j) {
    j.rig.skin = j.skin;
    if (j.questions) j.rig.questions = j.questions.length;
    return j;
  }
  SC.addSet({
    id: 'hard-field', shop: 'field', area: 'Field calls', title: 'After hours',
    blurb: 'Calls that come in at night, where the thing that quit is not the thing that failed.',
    jobs: [
      // Failover hides a dead main line: only what is not on the backup goes down.
      job({ id: 'hfd-store', skin: 'network', grade: 3, move: 'split', says: [['Cameras', 'dark'], ['Office PC', 'dark'], ['Registers', 'steady']],
        scene: 'A corner store that stays open all night, a little past one in the morning. The security company called because it lost sight of the cameras. At the counter the registers ring up sales and the card readers beep along as always. The network shelf is in the back office, and a small box with two antennas was added to it last year. The phone company changed the wall jack last week, and the street outside is torn up for a new bus stop.',
        rig: { title: 'The cameras went blind at one',
          story: 'The cameras went offline and the office PC has nothing. The registers and the card readers work, so the internet is up. Both bad ones share a switch in the office, so it must be that.',
          parts: [p('supply', 0, 1, 'Street line'), p('wire', 1, 1, 'Sidewalk cable', [0]), p('wire', 2, 1, 'Wall jack', [1]), p('buffer', 3, 1, 'Modem', [2]), p('supply', 2, 4, 'Cell tower'), p('switch', 3, 4, 'Cell backup', [4], { on: 1 }),
            p('wire', 4, 0, 'Office switch', [3]), p('load', 5, 0, 'Cameras', [6]), p('load', 5, 1, 'Office PC', [6]),
            p('or', 4, 3, 'Counter router', [3, 5]), p('load', 5, 3, 'Registers', [9]), p('load', 5, 4, 'Card readers', [9])],
          modules: [], fault: [1, 'dead'],
          manual: {
            system: 'The line from the street comes in under the sidewalk to a jack on the office wall, and the modem plugs in there. The modem feeds two things: a switch for the office and the cameras, and the router at the counter. The counter router has a second way out, a box that works over the cell network. It uses whichever one is up, so a sale always goes through.',
            modules: {},
            parts: { 0: 'Street line: the phone company\'s side, at the pole.', 1: 'Sidewalk cable: from the pole to the building, under the sidewalk.', 2: 'Wall jack: where the line comes out in the office.', 3: 'Modem: turns the street line into a network.',
              4: 'Cell tower: the cell network outside.', 5: 'Cell backup: the box with two antennas. It has an on and off switch.', 6: 'Office switch: joins the office and the cameras to the modem.', 7: 'Cameras: the picture the security company sees.', 8: 'Office PC: the manager\'s computer.',
              9: 'Counter router: feeds the counter from the modem or the cell box.', 10: 'Registers: the two checkout registers.', 11: 'Card readers: the readers at the counter.' },
            notes: ['Tip: when something has a spare, seeing it work does not prove the main one works. Find out which one is carrying it.', 'The cell box can be switched off for a minute without hurting anything.'] } },
        questions: [{ q: 'Is the internet slower than usual?', a: 'Could be. The card readers take a second longer tonight.' }, { q: 'What is the box with the antennas?', a: 'Something the card company put in. I never touch it.' }],
        how: { h: 'How a backup can hide an outage',
          b: 'Stores cannot afford to lose card sales, so many have a small cell box beside the modem. When the main line goes down, the counter router moves over to it within seconds. Nobody at the counter notices. Everything that is not on the backup goes dark.\n\n' +
            'The digging crew had cut the cable under the sidewalk. The office switch was fine: there was nothing for it to pass along. The registers looked like proof that the internet was up, and they were running over the cell network. A test at the wall jack showed nothing coming in from the street.\n\n' +
            'Have the router send a message when it moves to backup. A backup that nobody knows is in use is one problem away from a closed store.' } }),

      // The alarm runs on its battery every night, because its plug goes off with the closet light.
      job({ id: 'hfd-alarm', skin: 'electric', grade: 3, move: 'flip', says: [['Keypad', 'dim'], ['Dialer', 'dim']],
        scene: 'A shoe store in a strip mall, half past ten at night. The alarm cabinet hangs in a supply closet with its plug in the outlet by the mop sink. Every few nights the alarm company gets a low power signal from the store, and by opening time everything looks right again. The alarm company has already put in a new battery, in March. The manager on duty locks up, turns everything off and goes home.',
        rig: { title: 'The alarm that fades at closing',
          story: 'The keypad is so faint at night you can hardly read it, and the dialer calls in with low power. By day it is perfect. It got a new battery in March, so the whole panel must be going bad.',
          parts: [p('supply', 0, 1, 'Breaker panel'), p('switch', 1, 1, 'Closet switch', [0], { on: 0 }), p('load', 2, 0, 'Closet light', [1]), p('wire', 2, 1, 'Closet outlet', [1]), p('regulator', 3, 1, 'Transformer', [3]),
            p('supply', 1, 3, 'Battery'), p('wire', 2, 3, 'Battery wire', [5]), p('wire', 3, 3, 'Charge board', [6]), p('or', 4, 2, 'Power relay', [4, 7]), p('wire', 5, 2, 'Main board', [8]),
            p('load', 6, 1, 'Keypad', [9]), p('load', 6, 3, 'Dialer', [9])],
          modules: [{ id: 'cabinet', name: 'Alarm cabinet', line: 'A gray steel box with a key lock. The battery sits in the bottom of it.', parts: [5, 6, 7, 8, 9] }], fault: [6, 'weak'],
          manual: {
            system: 'A small plug-in transformer runs the alarm from the wall. A battery in the cabinet takes over when the wall power is gone. A relay picks whichever one is stronger and hands it to the main board. The main board feeds the keypad by the door and the dialer that calls the alarm company.',
            modules: { cabinet: 'Alarm cabinet: the battery, the charge board, the relay and the main board.' },
            parts: { 0: 'Breaker panel: the store\'s supply.', 1: 'Closet switch: the wall switch by the closet door.', 2: 'Closet light: the ceiling light in the closet.', 3: 'Closet outlet: the outlet by the mop sink.', 4: 'Transformer: the plug-in unit for the alarm.',
              5: 'Battery: new in March, the size the label asks for.', 6: 'Battery wire: two wires with push-on ends, battery to charge board.', 7: 'Charge board: keeps the battery full and passes its power on.', 8: 'Power relay: hands on the wall power or the battery, whichever is stronger.',
              9: 'Main board: runs the keypad and the dialer.', 10: 'Keypad: the display by the front door.', 11: 'Dialer: the part that calls the alarm company.' },
            notes: ['Tip: something that only happens at night has a reason. Ask what else changes at that hour, then change it yourself and watch.', 'A backup is only tested when the main supply is off.'] } },
        questions: [{ q: 'Who closes up?', a: 'Whoever is on. They go around and turn everything off, back to front.' }, { q: 'Has anything been moved?', a: 'The plug used to be behind the counter. The painters moved it in the fall.' }],
        how: { h: 'Two things had to go wrong',
          b: 'An alarm runs on a plug-in transformer, with a battery for outages. Here the plug had been moved to an outlet that goes off with the closet light. So every night at closing the alarm lost its wall power and ran on the battery until morning, and nobody knew.\n\n' +
            'A good battery carries an alarm for many hours. This one could not get its power out, because the old push-on ends of its wires had turned green and loose. The battery was new and tested full. Turning on the closet light brought everything back, which showed the main board was fine and pointed at the battery side.\n\n' +
            'New ends on the wires fixed the fading. Moving the plug to an outlet that is always on, with a clip to hold it, fixed the reason it showed.' } }),

      // Lights on a regulated driver look perfect on low power. The compressor does not have that luxury.
      job({ id: 'hfd-stand', skin: 'electric', grade: 4, move: 'hidden', says: [['Freezer cold', 'dim'], ['Stand lights', 'steady'], ['Clubhouse', 'steady']],
        scene: 'An ice cream stand at the far end of a ball field, after a night game. Its power comes from the clubhouse, 300 feet away under the outfield grass. The freezer has a compressor that was replaced last July and again this May, and tonight the ice cream is soft once more. The bright white lights over the counter were changed to LED two years ago. The owner has the number of the compressor supplier ready.',
        rig: { title: 'The third compressor',
          story: 'The freezer cold is going again on a two-month-old compressor. The stand lights are as bright as ever and the clubhouse has no trouble. So the power is good and they sell me junk.',
          parts: [p('supply', 0, 2, 'Utility'), p('wire', 1, 2, 'Clubhouse panel', [0]), p('load', 2, 0, 'Clubhouse', [1]), p('wire', 2, 2, 'Buried cable', [1], { b: 1 }), p('wire', 3, 2, 'Stand panel', [3]),
            p('regulator', 4, 1, 'LED driver', [4]), p('load', 5, 1, 'Stand lights', [5]), p('wire', 4, 3, 'Freezer outlet', [4]), p('wire', 5, 3, 'Start relay', [7]), p('wire', 6, 3, 'Compressor', [8]), p('load', 7, 3, 'Freezer cold', [9])],
          modules: [{ id: 'freezer', name: 'Freezer works', line: 'The space under the freezer, behind a panel with a dozen screws.', parts: [8, 9] }], fault: [3, 'weak'], kills: [{ p: 9 }],
          manual: {
            system: 'The clubhouse panel feeds the clubhouse and, through a long cable under the field, a small panel in the stand. The stand panel has two circuits. One feeds the driver for the LED lights, which takes whatever comes in and gives the lights what they need. The other feeds the freezer outlet, and from there a start relay and the compressor.',
            modules: { freezer: 'Freezer works: the start relay and the compressor.' },
            parts: { 0: 'Utility: power from the street.', 1: 'Clubhouse panel: feeds the clubhouse and the field.', 2: 'Clubhouse: the lights and coolers in the clubhouse.', 3: 'Buried cable: 300 feet under the outfield, clubhouse to stand.', 4: 'Stand panel: two breakers on the back wall of the stand.',
              5: 'LED driver: evens out the power for the lights.', 6: 'Stand lights: the lights over the counter.', 7: 'Freezer outlet: the outlet behind the freezer.', 8: 'Start relay: gives the compressor its push at startup.', 9: 'Compressor: pumps the refrigerant. Two months old.',
              10: 'Freezer cold: how well the freezer is freezing.' },
            notes: ['Tip: ask whether the thing you are judging by would show the trouble at all. Some equipment hides it.', 'Read the power while the freezer is trying to run. With nothing running, a long cable looks better than it is.'] } },
        questions: [{ q: 'How did the last two compressors go?', a: 'They ran hot, then hummed, then nothing. Same both times.' }, { q: 'Has anyone dug in the field?', a: 'They put in new sprinkler heads a year ago, right across the outfield.' }],
        how: { h: 'Why bright lights do not prove good power',
          b: 'An LED driver takes a wide range of power and gives the lights the same steady feed either way. Old bulbs would have gone yellow and warned everybody. A compressor motor has no such help. On low voltage it pulls more current to do the same work, runs hot and burns out.\n\n' +
            'A shovel had nicked the cable under the outfield when the sprinklers went in, and the copper had been rotting in the wet ground since. The stand was getting far less than the clubhouse sent. Each new compressor was a victim. A meter at the stand panel, with the freezer running, shows it.\n\n' +
            'Check the voltage at the machine, under load, before the third compressor. The good news: the freezer was never the problem.' } }),

      // A burner that will not fire because the air door never proved open.
      job({ id: 'hfd-church', skin: 'hvac', grade: 4, move: 'twoneeds', says: [['Boiler heat', 'dark'], ['Circulator', 'steady'], ['Gas gauge', 'steady']],
        scene: 'A stone church on a Saturday night in January, with a wedding at ten in the morning. The boiler room is in the basement behind the kitchen. The thermostat is asking for heat, the circulator hums, and the radiators are cold. A red light on the burner control says it is waiting. Another company put a new burner control in on Thursday, and the red light came back the same day.',
        rig: { title: 'Cold church, red light',
          story: 'No boiler heat, and a wedding in the morning. The circulator runs and the gas gauge looks normal. The burner control is new since Thursday and shows the same red light. They sold us a lemon.',
          parts: [p('supply', 0, 2, '24V supply'), p('switch', 1, 2, 'Thermostat', [0], { on: 1 }), p('load', 2, 4, 'Circulator', [1]), p('wire', 2, 1, 'Louver motor', [1]), p('wire', 3, 1, 'End switch', [3]),
            p('wire', 2, 3, 'Low-water cutoff', [1]), p('fuse', 3, 3, 'High limit', [5]), p('and', 4, 2, 'Burner control', [4, 6]),
            p('supply', 4, 4, 'Gas line'), p('meter', 5, 5, 'Gas gauge', [8]), p('wire', 5, 2, 'Gas valve', [7]), p('and', 6, 3, 'Burners', [10, 8]), p('load', 7, 3, 'Boiler heat', [11])],
          modules: [], fault: [4, 'dead'],
          manual: {
            system: 'When the thermostat asks for heat, the circulator starts and a motor swings open the louver that lets outside air into the boiler room. A small switch on the louver tells the burner control that the air is there. A second path runs through the low-water cutoff and the high limit, which say the boiler is safe to fire. The burner control fires only with both paths on. Then it powers the gas valve, and the burners light.',
            modules: {},
            parts: { 0: '24V supply: control power for the boiler room.', 1: 'Thermostat: the one in the sanctuary.', 2: 'Circulator: moves the water through the radiators.', 3: 'Louver motor: swings the air louver in the outside wall.', 4: 'End switch: tells the burner control that the louver has swung open.',
              5: 'Low-water cutoff: passes the call on while there is enough water in the boiler.', 6: 'High limit: passes the call on while the boiler is below its top temperature.', 7: 'Burner control: waits for both paths, then starts the burner. New on Thursday.',
              8: 'Gas line: gas from the street.', 9: 'Gas gauge: reads the gas at the boiler.', 10: 'Gas valve: lets gas to the burners when it has power.', 11: 'Burners: need gas from the line and the gas valve.', 12: 'Boiler heat: the heat going to the radiators.' },
            notes: ['Tip: a control that waits is waiting for something. List what it needs and read each one at its own terminal.', 'A part that moves can do its job and still fail to say so.'] } },
        questions: [{ q: 'Did anyone work in the boiler room before this?', a: 'The kitchen crew stacked the folding tables in there after Christmas.' }, { q: 'Can you hear anything when it asks for heat?', a: 'A motor runs for a few seconds, then nothing.' }],
        how: { h: 'Why a burner waits for a louver',
          b: 'A big burner needs a lot of air. In many boiler rooms a motor opens a louver in the outside wall first, and a small switch proves that it opened. Until the burner control gets that signal it will not touch the gas. It shows a red light that says waiting, not broken.\n\n' +
            'The louver was wide open. A folding table had knocked the bracket of the little switch, so the louver arm swung past without pressing it. The new control sat there with one of its two signals missing, exactly like the old one. A meter at its terminals showed which side had nothing.\n\n' +
            'Set the bracket and test it by hand. Never wire around a switch like this to get through the night: without air a burner can make carbon monoxide.' } }),

      // Office night run: the file leaves before the last sales are in it.
      job({ id: 'hfd-orders', skin: 'process', grade: 4, move: 'shape', says: [['Bakery order', 'flickering'], ['Shelf order', 'flickering'], ['Web orders', 'steady']],
        scene: 'A small grocery chain whose ordering runs by itself every night. Each morning the bakery gets an order for what sold the day before, and the stockroom gets a list for the shelves. Since early summer some items are missing every day, never the same ones. The manager checks the store total against the cash drawers each night and it agrees to the penny. The software company has looked at the ordering program twice.',
        rig: { title: 'The bread order comes up light',
          story: 'The bakery order and the shelf order miss things every morning, never the same ones. The web orders ship complete and the store total agrees with the cash. The program must have a bug.',
          parts: [p('supply', 0, 1, 'Checkout sales'), p('wire', 1, 1, 'Sales log', [0]), p('meter', 2, 0, 'Store total', [1]), p('wire', 2, 1, 'Night upload', [1]),
            p('supply', 0, 4, 'Website'), p('wire', 1, 4, 'Order export', [4]), p('load', 2, 5, 'Web orders', [5]), p('and', 3, 2, 'Nightly merge', [3, 5]),
            p('wire', 4, 2, 'Order program', [7]), p('wire', 5, 2, 'Supplier file', [8]), p('load', 6, 1, 'Bakery order', [9]), p('load', 6, 3, 'Shelf order', [9])],
          modules: [], fault: [3, 'gappy'],
          manual: {
            system: 'Every sale at the checkout goes into a log, and the store total is added up from that log at closing. During the night the sales go up to the office, where they are merged with the orders from the website. The ordering program works out what to buy from the merged list. It writes one file, and the bakery and the stockroom both work from it.',
            modules: {},
            parts: { 0: 'Checkout sales: every item rung up in the store.', 1: 'Sales log: the list of everything sold that day.', 2: 'Store total: the day\'s sales added up from the log.', 3: 'Night upload: sends the day\'s sales to the office.',
              4: 'Website: orders placed online.', 5: 'Order export: passes the online orders to shipping and to the merge.', 6: 'Web orders: what the website customers get.', 7: 'Nightly merge: puts store sales and web orders in one list. It needs both.',
              8: 'Order program: works out what to buy.', 9: 'Supplier file: the list the bakery and the stockroom work from.', 10: 'Bakery order: what the bakery bakes.', 11: 'Shelf order: what the stockroom puts out.' },
            notes: ['Tip: a total that agrees proves the place where it was added up. It says nothing about the steps after that.', 'Count the lines going in and the lines coming out of each step. Late, scrambled and missing are three different troubles.'] } },
        questions: [{ q: 'What changed in early summer?', a: 'Nothing with the computers. We stay open until midnight now, that is all.' }, { q: 'What kind of things are missing?', a: 'Milk, diapers, ice cream. One day it was all the hot dog buns.' }],
        how: { h: 'When a job runs before the day is over',
          b: 'Night jobs run at a set time, one after another. The sales upload had been set for 11:30, half an hour after the store used to close. In June the store started staying open until midnight, and nobody told the upload.\n\n' +
            'So the last half hour of sales never went up. What people buy late at night is different each day, so the missing items looked random. The store total was right, because it was added up in the store after closing. The ordering program did exactly what its list told it. Counting lines before and after the upload shows the gap.\n\n' +
            'The cure is to start the upload when the registers close, not at a set hour. Whenever a business changes its hours, go down the list of everything that runs by itself at night.' } }),

      // Two identical gates. The one that works shows what a good one reads.
      job({ id: 'hfd-gate', skin: 'electric', grade: 4, move: 'compare', says: [['Exit arm', 'dark'], ['Entry arm', 'steady']],
        scene: 'A parking garage under an office tower, just before midnight. The exit arm will not go up, and eleven cars from the theater are lined up behind it. The entry lane ten feet away has the same machine, put in on the same day. The exit card reader beeps and shows a green light for every ticket. The attendant has been lifting the arm by hand and is getting tired of it.',
        rig: { title: 'Eleven cars at the exit',
          story: 'The exit arm will not go up for anybody. The entry arm next to it works every time. The exit reader takes the ticket and shows green, so it is the motor in the cabinet that has quit.',
          parts: [p('supply', 0, 2, 'Garage panel'), p('wire', 1, 2, 'Gate feed', [0]),
            p('wire', 2, 0, 'Entry reader', [1]), p('wire', 2, 1, 'Entry eye', [1]), p('and', 4, 0, 'Entry control', [2, 3]), p('wire', 5, 0, 'Entry motor', [4]), p('load', 6, 0, 'Entry arm', [5]),
            p('wire', 2, 3, 'Exit eye', [1]), p('wire', 3, 3, 'Eye cable', [7]), p('wire', 2, 4, 'Exit reader', [1]), p('wire', 3, 4, 'Reader cable', [9]), p('and', 4, 3, 'Exit control', [8, 10]), p('wire', 5, 3, 'Exit motor', [11]), p('load', 6, 3, 'Exit arm', [12])],
          modules: [{ id: 'cab', name: 'Exit cabinet', line: 'The yellow box under the arm. The attendant is looking for the key.', parts: [8, 10, 11, 12] }], fault: [7, 'dead'],
          manual: {
            system: 'One feed from the panel runs both lanes. In each lane a reader says the ticket is good, and an electric eye across the lane says that nothing is under the arm. The control in the cabinet lifts the arm only when it has both. If the eye sees something, or says nothing at all, the arm stays where it is.',
            modules: { cab: 'Exit cabinet: the control, the motor, and the ends of the cables from the lane.' },
            parts: { 0: 'Garage panel: the supply for the garage.', 1: 'Gate feed: one circuit for both lanes.', 2: 'Entry reader: takes the ticket at the way in.', 3: 'Entry eye: the beam across the entry lane.', 4: 'Entry control: lifts the entry arm when it has both signals.',
              5: 'Entry motor: turns the entry arm.', 6: 'Entry arm: up for each car coming in.', 7: 'Exit eye: the beam across the exit lane, at bumper height.', 8: 'Eye cable: from the beam post to the cabinet.', 9: 'Exit reader: takes the ticket at the way out.',
              10: 'Reader cable: from the reader to the cabinet.', 11: 'Exit control: lifts the exit arm when it has both signals.', 12: 'Exit motor: turns the exit arm.', 13: 'Exit arm: up for each car going out.' },
            notes: ['Tip: compare with the lane that works. Read the same point in both lanes before you decide what a reading means.', 'A safety device that goes quiet holds everything still, the same as one that sees trouble.'] } },
        questions: [{ q: 'Is anything in the way of the arm?', a: 'No. We walked the lane twice.' }, { q: 'Did a car hit anything?', a: 'Somebody backed up in the line around eleven. I heard a tap.' }],
        how: { h: 'A silent safety looks like a dead motor',
          b: 'A gate arm can come down on a car, or on a person, so the control will not move it unless an eye across the lane says the way is clear. The eye is built to fail safe. If it loses its power, its light or its aim, it says nothing, and the arm stays put.\n\n' +
            'A bumper had tapped the post of the exit eye. The reader still showed green, which was true and only half of what the control needed. The same point in the entry lane had a signal, and the exit eye had none. The motor in the cabinet was never asked to move.\n\n' +
            'The post was straightened, the eye replaced and aimed. Do not bypass an eye to clear the line. Prop the arm up, put a person at the exit, and fix it.' } })
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
