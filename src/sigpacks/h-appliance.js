/* Signal set: Third visit, the Appliance shop's hard set (docs/shops/appliance.md for the trade). Six machines that have
   already had two parts each: an ice maker, a coin washer, a coil-top range, a fridge, an apartment laundry stack checked
   before a move-in, and a wall oven. Grades 3 and 4, on the electric skin. Each job is { id, skin, says, rig, herring?,
   decoy?, scene, move, grade, questions?, how }, as in src/sigpacks/a-appliance.js. test/test-hard-sets.js checks the set;
   its pars are pinned in test/fixtures/hard/appliance.json. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, scene, questions, how, rig, more) {
    rig.skin = 'electric'; rig.questions = questions.length;
    var j = { id: id, skin: 'electric', grade: grade, move: move, says: says, scene: scene, rig: rig,
      questions: questions.map(function (x) { return { q: x[0], a: x[1] }; }), how: { h: how[0], b: how.slice(1).join('\n\n') } };
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-appliance', area: 'Around the house', shop: 'appliance', title: 'Third visit', blurb: 'Two parts have already been replaced. The machine still does it.', jobs: [

    // Opening the door to look changes the thing you came to look at: read the fan side with the door shut.
    job('hap-fan', 3, 'flip', [['Fridge cooling', 'dark'], ['Freezer cooling', 'steady']],
      'A fridge with the freezer on top, in a family kitchen. Milk turns in two days, and the ice cream is rock hard. A repairman put in a new fan motor in May and a new cold control in June. Both times it was the same again by the weekend. The owner opens it to show you: the lamp comes on, the shelves are lukewarm, and the fan at the back is still.',
      [['Anything else odd about it?', 'The door chime kept going off for no reason, so I turned the chime off.'], ['Does the lamp come on when you open it?', 'Every time. I have never had to change it.']],
      ['A fan that stops when you look at it',
        'In many fridges one fan in the freezer blows cold air down to the fresh food. A small plunger by the door does two jobs. Pressed in by the shut door, it lets the fan run. Let out, it lights the lamp and stops the fan, so the cold is not blown into the kitchen.',
        'With the door shut, power was still reaching the lamp, so the fridge believed the door was open. The fan never got its turn, and the hidden lamp was warming the food. The lamp coming on with the door open was true and proved nothing. A pro shuts the door on a phone camera, or presses the plunger by hand and watches the lamp.',
        'The new motor and the new control were never at fault. The chime was the first real clue.'],
      { title: 'Fridge warm, freezer fine',
        story: 'There is no fridge cooling at all, but the freezer cooling is fine. It has a new fan motor and a new cold control, and the milk still turns in two days.',
        parts: [p('supply', 0, 2, 'Outlet'), p('wire', 1, 2, 'Cord', [0]), p('wire', 2, 3, 'Cold control', [1]), p('wire', 3, 4, 'Compressor', [2]), p('load', 4, 4, 'Freezer cooling', [3]),
          p('switch', 2, 1, 'Door switch', [1], { on: 0 }), p('wire', 3, 0, 'Lamp wire', [5]), p('not', 3, 1, 'Fan contact', [5]), p('and', 4, 2, 'Fan relay', [7, 2]),
          p('wire', 5, 2, 'Fan motor', [8]), p('wire', 6, 2, 'Air duct', [9]), p('load', 7, 2, 'Fridge cooling', [10]), p('switch', 4, 0, 'Chime setting', [6], { on: 0 }), p('load', 5, 0, 'Door chime', [12])],
        modules: [], fault: [5, 'stuck'],
        manual: {
          system: 'The cold control runs the compressor, which chills the freezer. The fresh food side has no coil of its own: a fan blows freezer air down to it through a duct. The fan relay needs two things, a call from the cold control and word that the door is shut. The same door signal lights the lamp and sounds the chime when the door is open.',
          modules: {},
          parts: { 0: 'Outlet: the outlet behind the fridge.', 1: 'Cord: the fridge cord and plug.', 2: 'Cold control: calls for cold. New in June.', 3: 'Compressor: chills the freezer coil.',
            4: 'Freezer cooling: the cold in the freezer.', 5: 'Door switch: the plunger in the frame. On when the door is open; the door is shut now.',
            6: 'Lamp wire: carries power to the lamp and the chime while the door is open.', 7: 'Fan contact: passes power on while the door signal is off.', 8: 'Fan relay: runs the fan with a call for cold and the door shut.',
            9: 'Fan motor: the fan at the back of the freezer. New in May.', 10: 'Air duct: from the freezer down to the fresh food side.', 11: 'Fridge cooling: cold air reaching the fresh food.',
            12: 'Chime setting: turns the door chime on or off. The owner turned it off.', 13: 'Door chime: sounds while the door is open, if it is set to.' },
          notes: ['Tip: opening a thing to look at it can change how it runs. Read it the way it sits when nobody is looking.',
            'Symptom: freezer cold, fresh food warm. Causes: the fan, whatever tells the fan to run, or the duct.'] } },
      { herring: 'Fan motor' }),

    // New is not the same as good: read what leaves the new ice maker before you go near the tube.
    job('hap-ice', 3, 'ports', [['Ice', 'dark'], ['Door water', 'steady'], ['Freezer', 'steady']],
      'A lake cabin with a side-by-side fridge, ten years old. The ice bin has been empty since spring. The owner\'s brother-in-law put in an ice maker from an online seller in June, then a water valve in July. He now says the little tube that fills the tray has frozen over, and wants to take a hair dryer to it.',
      [['Has the new ice maker ever made ice?', 'No. Not one cube since it went in.'], ['Where is the old one?', 'He threw it away the same day.']],
      ['New is not the same as good',
        'An ice maker is a small machine of its own. With its arm down and its tray cold, it drops the ice, then closes a contact for a few seconds to run the water valve. The valve has two coils, one for the tray and one for the door.',
        'The door water cleared the cord and the water supply. Nothing came out of the ice maker toward the valve, so neither the valve nor the tube had been given a chance. Inside, power got as far as the tray thermostat and stopped at the fill contact. The new unit was bad out of the box.',
        'A new part is only a part nobody has tested yet. Check a replacement the same way you checked the old one, and keep the old one until the job is done.'],
      { title: 'New ice maker, no ice',
        story: 'It has a new ice maker and a new water valve, and still no ice. The door water runs fine and the freezer is cold. My brother-in-law says the fill tube froze.',
        parts: [p('supply', 0, 2, 'Outlet'), p('wire', 1, 2, 'Cord', [0]), p('buffer', 2, 2, 'Fridge board', [1]), p('load', 3, 4, 'Freezer', [2]),
          p('switch', 3, 1, 'Paddle switch', [2], { on: 1 }), p('wire', 4, 1, 'Door coil', [4]), p('load', 5, 1, 'Door water', [5]),
          p('switch', 2, 3, 'Shutoff arm', [1], { on: 1 }), p('wire', 3, 3, 'Tray thermostat', [7]), p('wire', 4, 3, 'Fill contact', [8]),
          p('wire', 5, 3, 'Valve wire', [9], { b: 1 }), p('wire', 6, 3, 'Ice coil', [10]), p('load', 7, 3, 'Ice', [11])],
        modules: [{ id: 'maker', name: 'Ice maker', line: 'The unit on the freezer wall, put in this June. What comes out of it can be read with its cover on.', parts: [7, 8, 9] }],
        fault: [9, 'dead'],
        manual: {
          system: 'The cord feeds the fridge board and the ice maker. The board runs the freezer and the paddle switch in the door. The ice maker runs only with its arm down and its tray cold. When it has dropped a batch it sends power to the valve at the back of the fridge, and the valve lets water into the tray. The valve has a second coil for the water in the door, worked by the paddle.',
          modules: { maker: 'Ice maker: the shutoff arm, the tray thermostat and the contact that calls for water. Its output can be read from outside; open it to reach the parts.' },
          parts: { 0: 'Outlet: the outlet behind the fridge.', 1: 'Cord: feeds the board and the ice maker.', 2: 'Fridge board: runs the freezer and the door water.', 3: 'Freezer: the cold in the freezer.',
            4: 'Paddle switch: the paddle in the door, held in.', 5: 'Door coil: the side of the water valve that feeds the door.', 6: 'Door water: water at the door.', 7: 'Shutoff arm: the wire arm that rides on the ice. Down now, so the unit may run.',
            8: 'Tray thermostat: passes power once the tray is cold.', 9: 'Fill contact: closes for a few seconds after each batch to call for water.', 10: 'Valve wire: runs down the back of the cabinet to the valve. Behind a panel: testing it costs one extra test.',
            11: 'Ice coil: the side of the water valve that feeds the tray. New in July.', 12: 'Ice: ice dropping into the bin.' },
          notes: ['Tip: read what comes out of a box before you open it or swap it. That goes for a new box too.',
            'Symptom: no ice, the door water fine. Causes: the ice maker, the wire to the valve, or the ice side of the valve.'] } },
      { herring: 'Ice coil', decoy: 'maker' }),

    // The spin needs two go-aheads. The twin next door shows what both look like.
    job('hap-coin', 3, 'twoneeds', [['Spinning', 'dark'], ['Washing', 'steady'], ['Draining', 'steady']],
      'A coin laundry on a Monday, twelve washers along one wall. Number 7 washes and empties, then stops with a load of dripping jeans inside. The route man has been out twice. He put in a door lock, then a main board, and told the owner to sell it for parts. Number 8 beside it is the same model, bought the same day, and runs all day long.',
      [['Does it try to spin?', 'No. It empties, the door stays locked, and it just sits there.'], ['Is there water left in it?', 'Not a drop. The jeans are wet, that is all.']],
      ['Two go-aheads before a spin',
        'A front loader will not spin until it knows two things: the door is locked and the tub is empty. A lock in the door tells it the first. A pressure switch tells it the second: a thin hose runs up from the tub, and water in the tub pushes air up the hose and holds the switch over.',
        'The tub was empty, anyone could see that, but the machine could not. Power went into the pressure switch and nothing came out to say empty. Reading the same points on number 8 showed both go-aheads arriving. A pro also blows through the thin hose, because lint in it holds the old pressure and gives the same trouble.',
        'Never wire around a lock to make a drum spin. Both go-aheads are there to keep hands and water where they belong.'],
      { title: 'Number 7 will not spin', compare: 1,
        story: 'Washing is fine and so is draining, but there is no spinning. It has a new door lock and a new main board. Number 8 next to it is the same machine and works.',
        parts: [p('supply', 0, 2, 'Outlet'), p('wire', 1, 2, 'Cord', [0]), p('buffer', 2, 2, 'Main board', [1]), p('wire', 3, 3, 'Drain pump', [2]), p('load', 4, 3, 'Draining', [3]),
          p('wire', 3, 4, 'Wash winding', [2]), p('load', 4, 4, 'Washing', [5]), p('wire', 3, 0, 'Door lock', [2]), p('wire', 4, 0, 'Lock wire', [7]),
          p('wire', 3, 2, 'Pressure switch', [2]), p('wire', 4, 2, 'Level wire', [9], { b: 1 }), p('and', 5, 1, 'Spin relay', [8, 10]), p('wire', 6, 1, 'Spin winding', [11]), p('load', 7, 1, 'Spinning', [12])],
        modules: [], fault: [9, 'dead'],
        manual: {
          system: 'The main board runs the drain pump and the slow wash winding of the motor. For the spin it asks two questions. One circuit runs through the lock on the door and passes power while the door is locked. The other passes power once the tub is empty. The spin relay feeds the fast winding only while both circuits have power.',
          modules: {},
          parts: { 0: 'Outlet: the outlet behind number 7.', 1: 'Cord: the washer cord and plug.', 2: 'Main board: runs the cycle. New this month.', 3: 'Drain pump: empties the tub.', 4: 'Draining: water going out.',
            5: 'Wash winding: the slow side of the drum motor.', 6: 'Washing: the drum turning in the wash.', 7: 'Door lock: passes power while the door is locked. New this month.', 8: 'Lock wire: from the lock to the spin relay.',
            9: 'Pressure switch: worked by air from the tub. It passes power on while the tub is empty.', 10: 'Level wire: down the side of the cabinet to the spin relay. Behind the side panel: testing it costs one extra test.',
            11: 'Spin relay: feeds the fast winding while both circuits have power.', 12: 'Spin winding: the fast side of the drum motor.', 13: 'Spinning: the drum at full speed.' },
          notes: ['Tip: a part that needs two go-aheads waits when either one is missing. Find out which before you order anything.',
            'Symptom: washes and drains, no spin. Causes: the lock side, the level side, or the spin side of the motor.'] } },
      { herring: 'Door lock' }),

    // Right readings at the sensor, wrong ones at the board: the trouble is between them. Another new board comes back.
    job('hap-probe', 4, 'guess', [['Oven heat', 'flickering'], ['Broil heat', 'steady'], ['Clock', 'steady']],
      'A wall oven in a home bakery. Everything takes much longer than the recipe says, and a thermometer on the rack shows why. The first visit replaced the sensor at the back of the oven and the second replaced the board. The baker sells at a market on Saturdays and has been told to buy a new oven. The old sensor is still on the counter, and it checks out fine on a meter.',
      [['When did it start?', 'After the cabinet man slid the oven out to fix the trim.'], ['Does broil get hot?', 'Broil is as hot as it ever was.']],
      ['The wire between two good parts',
        'An oven tells its temperature by the resistance of a thin probe at the back. The hotter it gets, the more resistance, and the board cuts the bake element when the number climbs past the setting.',
        'Both sensors were fine and so was the board. Between them sat a small plug, pulled about when the oven was slid out, and a film on its pins added resistance of its own. The board saw an oven hotter than it was and cut the heat early. A sensor checked by itself on a counter will pass all day. Read it again at the board end, through the plug, and the two numbers disagree.',
        'Shut off the breaker before an oven comes out of the wall. Then clean or replace the plug, and check the rack with a thermometer.'],
      { title: 'New board, oven still runs cool',
        story: 'The oven heat keeps cutting in and out long before it is hot. The broil heat is fine and the clock is fine. It has a new sensor and a new board. They say this board must be a dud too.',
        parts: [p('supply', 0, 2, 'Panel'), p('regulator', 1, 1, 'Board supply', [0]), p('load', 2, 0, 'Clock', [1]), p('sensor', 2, 2, 'Oven sensor', [1]), p('wire', 3, 2, 'Sensor plug', [3], { b: 1 }),
          p('limit', 4, 1, 'Heat cutoff', [4]), p('buffer', 5, 1, 'Bake relay', [5]), p('wire', 6, 1, 'Bake element', [6]), p('load', 7, 1, 'Oven heat', [7]), p('wire', 1, 3, 'Broil element', [0]), p('load', 2, 3, 'Broil heat', [9])],
        modules: [{ id: 'board', name: 'Control board', line: 'The oven control behind the clock, replaced on the last visit. Its outputs can be read without opening it.', parts: [1, 5, 6] }],
        fault: [4, 'high'], kills: [{ m: 0 }],
        manual: {
          system: 'The board feeds the sensor in the oven wall, and the sensor sends back a signal that rises with the heat. While the signal is at or below the set level the board keeps the bake relay on. Above it, the board cuts the heat and tries again. The broil element has its own feed and does not look at the temperature. Read what each point sends on.',
          modules: { board: 'Control board: the board supply, the heat cutoff and the bake relay. Outputs can be read from outside; open it to reach the parts.' },
          parts: { 0: 'Panel: the house supply to the oven.', 1: 'Board supply: feeds the clock and the sensor, even on low power.', 2: 'Clock: the clock on the front.', 3: 'Oven sensor: the thin probe at the back of the oven. New on the first visit.',
            4: 'Sensor plug: where the sensor wires meet the board wires, behind the oven. Behind the back panel: testing it costs one extra test.', 5: 'Heat cutoff: passes the call for heat while the signal is at or below the setting.',
            6: 'Bake relay: switches the bake element.', 7: 'Bake element: the element under the oven floor.', 8: 'Oven heat: heat from the bake element.', 9: 'Broil element: the top element, on its own feed.', 10: 'Broil heat: heat from the top.' },
          notes: ['Tip: a guess that names the last part touched is still a guess. Read what goes into it first.',
            'Symptom: bake heat comes and goes, broil fine. Causes: the signal from the oven, the board, or the bake side.'] } },
      { herring: 'Control board', decoy: 'board' }),

    // A third element burns the same way: it plugs into something.
    job('hap-coil', 4, 'upstream', [['Rear burner', 'flickering'], ['Front burner', 'steady'], ['Clock', 'steady']],
      'A coil-top range in a church kitchen, used for soup on Wednesdays. The big rear burner heats, goes cold, and heats again, even with its dial turned all the way up. The volunteers have put in two new elements this year. Each one cooked for about a month. The prongs on the last one came out black, so they sent it back as a factory defect.',
      [['How long did each new element last?', 'A month, give or take. Then it started cutting out again.'], ['Do you push the pots hard?', 'It holds the big soup pot. Forty quarts, some weeks.']],
      ['What the element plugs into',
        'A coil element pushes into a small block under the cooktop, the way a lamp plugs into the wall. Heat and heavy pots wear the metal grips inside. Once they stop holding tight, the power jumps the gap, and the sparks blacken the prongs and cut the heat in and out.',
        'A quick reading looked normal at every point, because the power was right on average. Watched over time, it was steady going into the block and broken up coming out. Each new element had its prongs burned by the same worn block. Swapping the front and rear elements shows it without a meter: the trouble stays with the burner, not the element.',
        'Replace the block and the element together. Turn the breaker off first, the wires in there carry 240 volts.'],
      { title: 'Third burner element this year',
        story: 'The rear burner cuts in and out even with the dial all the way up. This is the third element this year. The front burner and the clock are fine. Just put in a better element.',
        parts: [p('supply', 0, 2, 'Panel'), p('fuse', 1, 2, 'Range breaker', [0]), p('wire', 2, 2, 'Terminal block', [1]), p('load', 3, 2, 'Clock', [2]),
          p('switch', 3, 1, 'Rear dial', [2], { on: 1 }), p('wire', 4, 1, 'Rear wire', [4]), p('wire', 5, 1, 'Rear connector', [5]), p('wire', 6, 1, 'Rear element', [6]), p('load', 7, 1, 'Rear burner', [7]),
          p('switch', 3, 3, 'Front dial', [2], { on: 1 }), p('wire', 4, 3, 'Front wire', [9]), p('wire', 5, 3, 'Front connector', [10]), p('wire', 6, 3, 'Front element', [11]), p('load', 7, 3, 'Front burner', [12])],
        modules: [], fault: [6, 'gappy'], kills: [{ p: 7 }],
        manual: {
          system: 'The range breaker feeds a block of screw terminals at the back of the range. From there each burner has a line of its own. A dial sets the heat, a wire runs forward under the cooktop, and the coil element pushes into a holder at the end of it. Turned all the way up, a dial passes power without a pause. Each burner shows what its element gets.',
          modules: {},
          parts: { 0: 'Panel: the house supply.', 1: 'Range breaker: the double breaker for the range.', 2: 'Terminal block: the screw terminals where the cord meets the range.', 3: 'Clock: the clock on the backguard.',
            4: 'Rear dial: the rear burner control, turned all the way up.', 5: 'Rear wire: from the dial to the rear of the cooktop.', 6: 'Rear connector: the block under the cooktop that the element plugs into.', 7: 'Rear element: the large coil. The third one this year.',
            8: 'Rear burner: heat under the soup pot.', 9: 'Front dial: the front burner control, turned all the way up.', 10: 'Front wire: from the dial to the front of the cooktop.', 11: 'Front connector: the block the front element plugs into.',
            12: 'Front element: the small coil, original.', 13: 'Front burner: heat at the front.' },
          notes: ['Tip: when the third new part goes the way of the first two, stop buying it. Look at what it plugs into.',
            'Symptom: one burner cuts in and out with its dial all the way up. Causes: anything that burner has to itself.'] } },
      { herring: 'Rear element' }),

    // Each repair was tested, and only the repair. Run every way the machine can run before you sign.
    job('hap-stack', 4, 'every', [['Panel lights', 'steady']],
      'An apartment on the third floor, empty for two days between tenants. A washer with a dryer stacked on top stands in the hall closet. The last tenant complained about it twice. The first call put in a drive belt and the second put in a heating element, and both tickets say tested OK. New people move in this afternoon, and the manager wants a name on the form that says it works.',
      [['What did the last tenant complain about?', 'Damp clothes. The same words both times.'], ['How did the techs test it?', 'One of them ran it on the timer for ten minutes and it got hot.']],
      ['Test it the way people use it',
        'A dryer can decide when to stop in two ways. On the timer it heats until the time runs out. On automatic, two metal bars inside the drum touch the wet clothes. While the clothes are damp a tiny current passes between the bars, and the dryer keeps heating.',
        'On the timer this dryer was perfect, and that is the only way anybody had tested it. On automatic it got no signal from the bars, took the clothes for dry, and never called for heat. The wire from the bars had parted behind the drum, most likely when the belt went on.',
        'A ticket that says tested OK tells you what was tested, not that all of it works. Run every setting before you sign.'],
      { title: 'Two repairs, then a move-in', inspect: 1, limit: { min: 34 },
        story: 'We had two repairs on this laundry stack and both say it tested OK. The panel lights are on. New tenants come at three. Check all of it and sign the form.',
        parts: [p('supply', 0, 2, 'Panel'), p('wire', 1, 2, 'Cord', [0]), p('load', 2, 2, 'Panel lights', [1]), p('switch', 2, 0, 'Spin test', [1], { on: 0 }), p('wire', 3, 0, 'Washer motor', [3]), p('load', 4, 0, 'Spinning', [4]),
          p('switch', 2, 1, 'Drain test', [1], { on: 0 }), p('wire', 3, 1, 'Drain pump', [6]), p('load', 4, 1, 'Draining', [7]), p('switch', 2, 3, 'Timed dry', [1], { on: 0 }), p('switch', 2, 4, 'Auto dry', [1], { on: 0 }),
          p('wire', 3, 4, 'Drum bars', [10]), p('wire', 4, 4, 'Drum bar wire', [11], { b: 1 }), p('or', 5, 3, 'Heat relay', [9, 12]), p('wire', 6, 3, 'Dryer element', [13]), p('load', 7, 3, 'Dryer heat', [14])],
        modules: [], fault: [12, 'dead'],
        manual: {
          system: 'One cord feeds the washer below and the dryer above. The service menu can run the spin and the drain by themselves. The dryer heats in either of two ways: on the timer, or on automatic, where metal bars in the drum feel for damp clothes. A wet towel lies across the bars for this test. The heat relay runs the element when either way asks for it.',
          modules: {},
          parts: { 0: 'Panel: the apartment panel.', 1: 'Cord: feeds the whole stack.', 2: 'Panel lights: the lights on the control panel.', 3: 'Spin test: runs the spin from the service menu, off now.', 4: 'Washer motor: turns the washer drum.',
            5: 'Spinning: the washer drum at speed.', 6: 'Drain test: runs the drain from the service menu, off now.', 7: 'Drain pump: empties the washer.', 8: 'Draining: water going out.', 9: 'Timed dry: heats for a set time, off now.',
            10: 'Auto dry: heats until the clothes are dry, off now.', 11: 'Drum bars: two metal bars that touch the clothes. A wet towel is across them.', 12: 'Drum bar wire: from the bars to the control, behind the drum. Buried: testing it costs one extra test.',
            13: 'Heat relay: runs the element for either way of drying.', 14: 'Dryer element: the heating coil. New this month.', 15: 'Dryer heat: heat in the dryer drum.' },
          notes: ['Tip: a machine with two ways to do a job can pass on one and not on the other. Run both.',
            'A full check runs the spin, the drain and both ways of drying, one at a time.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
