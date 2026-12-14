/* Signal set: Dinner service (2026-12-13). Six hard boards for the Cooking shop, grades 3 and 4, on the kitchen skin:
   hot plates, a leak on a shared steam header, a new part that is off from new, a display that takes the lower of two
   probes, cleaner left in a fryer that ruins every fresh fill, and a walk-through before a wedding. None repeats a
   fault of 8-cooking.js or 8-kitchen.js. Portions as there: one spare probe at grade 3, none at grade 4. The
   walk-through has a time limit instead of portions. Checked by test/test-hard-sets.js. Job ids are stable: saved
   progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, portions, says, scene, rig, how, questions, herring) {
    rig.skin = 'kitchen'; if (portions) rig.portions = portions;
    var j = { id: id, skin: 'kitchen', says: says, rig: rig, scene: scene, move: move, grade: grade, how: { h: how[0], b: how[1] } };
    if (questions) { j.questions = questions.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = questions.length; }
    if (herring) j.herring = herring;
    return j;
  }

  SC.addSet({ id: 'hard-cooking', shop: 'cooking', area: 'Kitchen', title: 'Dinner service', blurb: 'The dish is right, the recipe is right, and the plate still comes back.', jobs: [

    // 1. The fish leaves the pan right and keeps cooking on the way to the table. The chicken goes out on a board.
    job('hck-plates', 3, 'compare', 4, [['Salmon', 'steady'], ['Chicken', 'steady']],
      'A hotel dining room with a long walk from the kitchen to the tables. Salmon and chicken cook side by side on one flat top. The chicken goes out on a wooden board. The salmon goes out on china that is kept in a heated cabinet, under a silver lid. The fish cook started three weeks ago, and the manager wants him moved to salads.',
      { title: 'Salmon comes back dry',
        story: 'Two tables a night send the salmon back, dry and chalky. The chicken off the same flat top goes out right. The new fish cook swears he pulls it early. I think the searing goes on too long.',
        modes2: 1,
        parts: [p('supply', 0, 1, 'Gas'), p('wire', 1, 1, 'Flat top', [0]), p('wire', 2, 0, 'Chicken sear', [1]), p('wire', 3, 0, 'Chicken rest', [2]), p('load', 4, 0, 'Chicken', [3]),
          p('wire', 2, 2, 'Fish sear', [1]), p('wire', 3, 2, 'Butter baste', [5]), p('wire', 4, 2, 'Fish rest', [6]), p('wire', 5, 2, 'Plate warmer', [7]), p('wire', 6, 2, 'Lidded walk', [8]), p('load', 7, 2, 'Salmon', [9])],
        modules: [], fault: [8, 'high'],
        manual: {
          system: 'One flat top cooks both dishes. The chicken is seared, rested and sent out on a board. The salmon is seared, basted with butter and rested for a minute, then set on china and carried out under a lid. Food keeps taking on heat from anything hotter than it is, at every step until it is eaten.',
          modules: {},
          parts: { 0: 'Gas: the gas supply to the line.', 1: 'Flat top: the steel griddle both dishes cook on.', 2: 'Chicken sear: the chicken browned on both sides.', 3: 'Chicken rest: five minutes on a rack.', 4: 'Chicken: the chicken as it reaches the table.',
            5: 'Fish sear: the salmon, skin side down, then turned.', 6: 'Butter baste: hot butter spooned over the top.', 7: 'Fish rest: one minute on a rack.', 8: 'Plate warmer: the heated cabinet for the china, set by a dial at the back.',
            9: 'Lidded walk: the trip to the table under a silver lid.', 10: 'Salmon: the salmon as it reaches the table.' },
          notes: ['Tip: the dish that goes out right rules out what the two share. Then check each step that only the other one goes through.',
            'Symptom: fish dry at the table. Causes: anything that still gives it heat.'] } },
      ['Why fish keeps cooking after the pan',
        'Food does not stop cooking when it leaves the heat. A thin piece of fish on very hot china goes on taking heat from below, and a lid holds the steam in. A few minutes of that can take salmon from moist to dry.\n\n' +
        'The chicken from the same flat top was right, so the flat top was ruled out. The salmon was right off the pan and after its rest. It went too far on the china, because the cabinet dial had been turned up until the china was too hot to hold. The cook was pulling the fish on time.\n\n' +
        'China for fish wants to be warm, not hot. If you need a towel to carry it, it is still cooking the food.'],
      [['Does it happen at every table?', 'Mostly the far ones, by the windows.'], ['Can you hold the china in your bare hands?', 'The waiters use a folded napkin.']], 'Fish sear'),

    // 2. Two dishes sag on one steam header. The leak is on a branch whose valve is shut, so nothing on it looks wrong.
    job('hck-steam', 3, 'neighbor', 3, [['Dumplings', 'dim'], ['Rice', 'dim']],
      'The kitchen of a big dumpling house. One small boiler in the basement makes steam for the dumpling steamer, the rice cabinet, a soup kettle and a vegetable kettle. Both kettles are shut off at their valves until the weekend. The floor near the back wall has been damp since Tuesday, and the dishwasher gets the blame. A contractor has quoted for a bigger boiler.',
      { title: 'Everything steamed is late',
        story: 'The dumplings come out doughy and the rice is firm in the middle, since Tuesday. Both need longer every day. They say the boiler is too small for us now. It was big enough last week.',
        parts: [p('supply', 0, 2, 'Boiler'), p('wire', 1, 2, 'Steam main', [0]), p('wire', 2, 2, 'Steam header', [1]),
          p('wire', 3, 0, 'Dumpling pipe', [2]), p('load', 4, 0, 'Dumplings', [3]), p('wire', 3, 1, 'Rice pipe', [2]), p('load', 4, 1, 'Rice', [5]),
          p('wire', 3, 3, 'Soup pipe', [2]), p('switch', 4, 3, 'Soup valve', [7], { on: 0 }), p('load', 5, 3, 'Soup kettle', [8]),
          p('wire', 3, 4, 'Greens pipe', [2]), p('switch', 4, 4, 'Greens valve', [10], { on: 0 }), p('load', 5, 4, 'Greens kettle', [11])],
        modules: [], fault: [7, 'short'],
        manual: {
          system: 'The boiler makes steam, and the main carries it up to the header, a fat pipe behind the back wall. Four pipes leave the header, one for each piece of equipment. The two kettles have a valve at the kettle end of their pipe, so the pipe is full of steam even with the valve shut. Whatever any pipe takes from the header, the others have to do without.',
          modules: {},
          parts: { 0: 'Boiler: makes steam at a set pressure.', 1: 'Steam main: basement to the back wall.', 2: 'Steam header: the pipe that feeds all four branches.', 3: 'Dumpling pipe: header to the dumpling steamer.',
            4: 'Dumplings: the dumplings as they come out.', 5: 'Rice pipe: header to the rice cabinet.', 6: 'Rice: the rice as it is served.', 7: 'Soup pipe: header to the soup kettle, under the floor.',
            8: 'Soup valve: at the kettle, shut until the weekend.', 9: 'Soup kettle: cold for now.', 10: 'Greens pipe: header to the vegetable kettle, under the floor.', 11: 'Greens valve: at the kettle, shut until the weekend.', 12: 'Greens kettle: cold for now.' },
          notes: ['Tip: when everything on one supply gets weak together, look at what else is on it, not only at the supply.',
            'Symptom: two dishes low on steam. Causes: the boiler, the main, the header, or anything hanging on it.'] } },
      ['Why a pipe nobody is using can starve the rest',
        'Steam equipment on one header shares what the boiler makes. If steam escapes from any branch, the pressure in the header falls and everything else on it cooks slower. A valve at the far end of a branch does not protect the pipe before it.\n\n' +
        'The dumplings and the rice were both slow, so the trouble was in something they share. The boiler and the main read right. The header read low, which looks like a fault in the header, but opening the soup valve gave nothing at all. The pipe under the floor was losing its steam before the valve, and that was the damp floor. A bigger boiler would have fed the leak.\n\n' +
        'Steam burns badly, and a leak can be hard to see. Shut the branch off at the header and let it cool before anyone lifts the floor.'],
      [['Are the kettles in use?', 'No. Both valves are shut. We only run them for weekend soup.'], ['Was anything changed on Tuesday?', 'Nothing. The floor got wet, that is all.']], 'Boiler'),

    // 3. Both soups are fine. The display takes the lower of two probes, and one of them reads low.
    job('hck-warmer', 4, 'twoneeds', 5, [['Readout', 'dim'], ['Chowder', 'steady'], ['Bisque', 'steady']],
      'The soup station of a busy lunch place. Two soups sit in a water-heated warmer, one at each end. A single readout on the front shows one temperature for the whole warmer, and it blinks when that is too cool. The staff throw a pot out when it blinks, as the house rule says, and that is four pots since Monday. The soups have steamed the whole time.',
      { title: 'Warmer says the soup is cold',
        story: 'The readout on the soup warmer says too cool, so by the rules we threw out four pots this week. Both the chowder and the bisque seem hot to me. The repair man wants to sell us a new heater.',
        parts: [p('supply', 0, 2, 'Heater'), p('wire', 1, 1, 'Left water', [0]), p('load', 2, 0, 'Chowder', [1]), p('sensor', 2, 1, 'Left probe', [1]), p('wire', 3, 1, 'Left lead', [3]),
          p('wire', 1, 3, 'Right water', [0]), p('load', 2, 4, 'Bisque', [5]), p('sensor', 2, 3, 'Right probe', [5]), p('wire', 3, 3, 'Right lead', [7]),
          p('wire', 4, 1, 'Left input', [4]), p('wire', 4, 3, 'Right input', [8]), p('and', 5, 2, 'Lower reading', [9, 10]), p('wire', 6, 2, 'Display board', [11]), p('meter', 7, 2, 'Readout', [12])],
        modules: [{ id: 'control', name: 'Control box', line: 'Behind the front panel: it compares the two ends and drives the number on the front.', parts: [9, 10, 11, 12] }],
        fault: [7, 'drift'],
        manual: {
          system: 'One heater warms the water under both soups. Each end has its own probe in the water, with a lead to the control box. The control box compares the two ends and passes on only the lower one, so a cold corner cannot hide behind a warm one. The number on the front does not tell you which end it came from.',
          modules: { control: 'Control box: behind the front panel. What it sends to the front can be read without opening it.' },
          parts: { 0: 'Heater: the element under the water.', 1: 'Left water: the water under the chowder.', 2: 'Chowder: the soup at the left end.', 3: 'Left probe: in the water at the left end.',
            4: 'Left lead: the left end to the control box.', 5: 'Right water: the water under the bisque.', 6: 'Bisque: the soup at the right end.', 7: 'Right probe: in the water at the right end.', 8: 'Right lead: the right end to the control box.',
            9: 'Left input: the terminal in the box for the left end.', 10: 'Right input: the terminal in the box for the right end.', 11: 'Lower reading: needs both ends, and passes on the lower.', 12: 'Display board: turns the reading into a number.', 13: 'Readout: the number on the front.' },
          notes: ['Tip: a readout reports what it is told. Check the food itself, then each part that passes the reading along.',
            'Symptom: a readout that disagrees with the soup. Causes: anything between the water and the number.'] } },
      ['What a temperature display is really reading',
        'A warmer does not measure the soup. It measures the water beside a probe and shows a number. Where there are two probes, a careful design shows the colder one, so one probe that reads low sets off the whole warmer.\n\n' +
        'Both soups were hot, so the heater and the water were doing their job and the trouble was in the measuring. The two ends disagreed, and only the right one was low, starting at the probe itself. A new heater would have changed nothing on the display.\n\n' +
        'Check a probe in ice water, which is 32 degrees F, and in boiling water. Until a warmer can be trusted, use a clean hand thermometer in the soup itself, and throw food out when that says so.'],
      [['Did anyone put a thermometer in the soup?', 'No. The rule says to go by the number on the front.'], ['Does it blink all day?', 'From the minute it warms up.']], 'Heater'),

    // 4. The oven was just serviced, so everyone clears it. The new part is off from new.
    job('hck-oven', 4, 'ports', 4, [['Roast chicken', 'dim'], ['Gravy', 'steady']],
      'A bistro known for its roast chicken, four birds to a tray. The oven was serviced on Friday and came back with new parts and a warranty sticker. On Saturday the cook also changed the brine, from one day to two. The gravy is made on the range above the oven, off the same gas. Nobody has had the oven panel off since the service.',
      { title: 'Chicken pink at the bone',
        story: 'The roast chicken is pink at the bone, every bird since Saturday. The gravy on the same stove is fine. It is not the oven, that was serviced on Friday. It has to be the longer brine.',
        parts: [p('supply', 0, 1, 'Gas'), p('wire', 1, 0, 'Range flame', [0]), p('load', 2, 0, 'Gravy', [1]), p('regulator', 1, 1, 'Thermostat', [0]), p('wire', 2, 1, 'Oven flame', [3]), p('wire', 3, 1, 'Oven heat', [4]),
          p('supply', 0, 3, 'Birds'), p('wire', 1, 3, 'Brine', [6]), p('wire', 2, 3, 'Air dry', [7]), p('wire', 3, 3, 'Truss', [8]), p('and', 4, 2, 'Roasting', [5, 9]), p('wire', 5, 2, 'Rest', [10]), p('load', 6, 2, 'Roast chicken', [11])],
        modules: [{ id: 'oven', name: 'Oven', line: 'The gas oven, panel on. The heat it gives can be checked with the door shut; take the panel off to reach what makes it.', parts: [3, 4, 5] }],
        fault: [3, 'weak'],
        manual: {
          system: 'Gas feeds the range on top and the oven below. Inside the oven, a control set by the dial lets gas through to the flame, and the flame heats the oven. The birds are brined, dried in the cooler and tied, then roasted for the time on the card. Roasting needs both the heat and a bird that was made ready.',
          modules: { oven: 'Oven: serviced on Friday. The heat it gives can be read from outside; the rest is behind the panel.' },
          parts: { 0: 'Gas: the supply to the stove.', 1: 'Range flame: the burner under the gravy.', 2: 'Gravy: the gravy as it is served.', 3: 'Thermostat: holds the oven at the dial setting. Put in on Friday.', 4: 'Oven flame: the burner under the oven floor.',
            5: 'Oven heat: the heat at the rack.', 6: 'Birds: fresh chickens, delivered daily.', 7: 'Brine: salt water, now two days.', 8: 'Air dry: uncovered in the cooler.', 9: 'Truss: legs tied so the bird cooks evenly.',
            10: 'Roasting: needs both the heat and the bird.', 11: 'Rest: fifteen minutes before carving.', 12: 'Roast chicken: the chicken as it is carved.' },
          notes: ['Tip: new is not the same as tested. Check the heat the oven gives before you trust it, and before you blame what is easier to change.',
            'Symptom: birds pink at the bone. Causes: the oven, or the birds before they went in.'] } },
      ['Why a new thermostat still has to be checked',
        'An oven thermostat is set against a real thermometer when it is put in. If nobody does that step, the dial and the oven can disagree by 25 degrees F or more from the first day, with every part brand new.\n\n' +
        'Two things changed in one weekend, and the cook blamed the one he did himself. The birds read right all the way to the oven door. The heat at the rack was low, the flame was low, and the gas to the range was fine. That left the new thermostat, which had never been set. Brine does not keep a bird from cooking.\n\n' +
        'After any oven repair, hang a thermometer on the middle rack and read it over several cycles. For the bird itself, use a probe: 165 degrees F in the thickest part.'],
      [['What was done on Friday?', 'New parts inside. He was gone in half an hour.'], ['Has anyone measured the oven?', 'The dial says 425. That is what we always set.']], 'Brine'),

    // 5. Fresh oil fails again and again, because the pot is not clean of its cleaner.
    job('hck-oil', 4, 'upstream', 4, [['Fried chicken', 'flickering'], ['Fries', 'steady']],
      'A fried chicken counter with two fryers side by side on one gas line. The owner had both scrubbed for the summer season, the fry pot for the chicken first, by a new helper on his first night. Since then that fryer foams within an hour of filling. The oil has been changed three times this week, at ninety dollars a fill. The other fryer does the fries and behaves.',
      { title: 'Fresh oil foams every time',
        story: 'The fried chicken comes out blotchy, dark here and pale there, and the pot foams. We have filled it with fresh oil three times this week. The fries next to it are fine. Is it a poor batch of oil?',
        parts: [p('supply', 0, 2, 'Gas'), p('switch', 1, 1, 'Fries burner', [0], { on: 1 }), p('wire', 2, 1, 'Fries pot', [1]), p('load', 3, 1, 'Fries', [2]),
          p('switch', 1, 3, 'Chicken burner', [0], { on: 1 }), p('wire', 2, 3, 'Pot heat', [4]), p('supply', 0, 5, 'Boil-out'), p('wire', 1, 5, 'Vinegar rinse', [6]), p('wire', 2, 5, 'Oil fill', [7]),
          p('and', 3, 4, 'Frying', [5, 8]), p('wire', 4, 4, 'Drain rack', [9]), p('load', 5, 4, 'Fried chicken', [10])],
        modules: [], fault: [7, 'noisy'], kills: [{ p: 8 }],
        manual: {
          system: 'Both fryers run off one gas line, each with its own burner. To clean a fry pot, water and a strong cleaner are boiled in it and drained. Then the pot is washed through with clear water and a little vinegar, dried, and filled with oil. The chicken fries in that oil and drains on a rack.',
          modules: {},
          parts: { 0: 'Gas: the gas line to both fryers.', 1: 'Fries burner: on.', 2: 'Fries pot: the oil and heat for the fries.', 3: 'Fries: the fries as they are served.', 4: 'Chicken burner: on.', 5: 'Pot heat: the heat in the chicken fryer.',
            6: 'Boil-out: water and cleaner boiled in the pot, then drained.', 7: 'Vinegar rinse: clear water and vinegar through the pot, then dried.', 8: 'Oil fill: thirty-five pounds of fresh oil.', 9: 'Frying: needs both the heat and the oil.',
            10: 'Drain rack: the chicken draining.', 11: 'Fried chicken: the chicken as it is served.' },
          notes: ['Tip: when a fresh fill goes the same way as the last one, the oil is not to blame. Look at what it was poured into.',
            'Symptom: one fryer foams, the other does not. Causes: anything the two do not share.'] } },
      ['Why cleaner left in a fryer ruins the oil',
        'Fryer cleaner is strongly alkaline. If any stays in the pot, it reacts with hot oil and makes soap. Soapy oil foams, breaks down fast and browns food in patches. It looks just like oil that is worn out.\n\n' +
        'Each fresh fill failed the same way, because the trouble was in the pot before the oil went in. The other fryer runs on the same gas, so the gas was ruled out. A close look found the trouble already there after the rinse, which had been done once, without the vinegar. Buying oil could never fix it.\n\n' +
        'After a boil-out, rinse until the water runs clear, rinse again with a little vinegar to neutralize the cleaner, and dry the pot fully. Water left in a pot spits dangerously when the oil gets hot.'],
      [['What was done to the fryer?', 'A boil-out, the first this year. It shines.'], ['Is it the same oil in both?', 'Same brand, same delivery.']], 'Oil fill'),

    // 6. A rented kitchen before a wedding: everything is off, so everything looks fine.
    job('hck-line', 4, 'every', 0, [['Gas gauge', 'steady']],
      'A caterer walks through a rented hall kitchen at noon. A hundred and forty guests sit down at six. There is a range, an oven, and a griddle with its works behind a kick panel. Everything is turned off, and the only thing to see is the gauge on the gas line. The hall manager says it all worked for the last party, and he leaves in half an hour.',
      { title: 'Before the wedding crowd',
        story: 'The gas gauge reads normal and the hall says the kitchen is in good order. I have a hundred and forty dinners tonight. Tell me if anything here will let me down, before I unload the truck.',
        inspect: 1, limit: { min: 45 },
        parts: [p('supply', 0, 2, 'Gas'), p('wire', 1, 2, 'Hall pipe', [0]), p('meter', 2, 3, 'Gas gauge', [1]),
          p('switch', 2, 0, 'Range knob', [1], { on: 0 }), p('wire', 3, 0, 'Range flame', [3]), p('load', 4, 0, 'Test pot', [4]),
          p('switch', 2, 1, 'Oven knob', [1], { on: 0 }), p('regulator', 3, 1, 'Oven dial', [6]), p('load', 4, 1, 'Test tray', [7]),
          p('switch', 2, 2, 'Griddle knob', [1], { on: 0 }), p('wire', 3, 2, 'Griddle pilot', [9]), p('wire', 4, 2, 'Griddle flame', [10]), p('load', 5, 2, 'Test toast', [11])],
        modules: [{ id: 'griddle', name: 'Griddle', line: 'The griddle, kick panel on. Take the panel off to reach the pilot and the flame.', parts: [10, 11] }],
        fault: [10, 'gappy'],
        manual: {
          system: 'Gas comes in through the hall pipe, with a gauge on it, and feeds three knobs. The range knob lights the range flame. The oven knob feeds the oven through its dial. The griddle knob feeds a pilot, and the griddle flame burns only while that pilot is lit. With a knob off, nothing after it shows anything, good or not.',
          modules: { griddle: 'Griddle: the pilot and the flame sit behind the kick panel.' },
          parts: { 0: 'Gas: the street supply to the hall.', 1: 'Hall pipe: feeds all three knobs.', 2: 'Gas gauge: reads the hall pipe.', 3: 'Range knob: off.', 4: 'Range flame: the front burner.', 5: 'Test pot: a pot of water on the range.', 6: 'Oven knob: off.',
            7: 'Oven dial: holds the oven at its setting.', 8: 'Test tray: a tray of sliced bread in the oven.', 9: 'Griddle knob: off.', 10: 'Griddle pilot: the small flame that lets gas through to the big one.', 11: 'Griddle flame: the long burner under the plate.', 12: 'Test toast: a row of bread slices on the griddle.' },
          notes: ['Tip: a gauge on the supply proves only the supply. Turn on each thing you mean to cook with and see it work.',
            'Send it out only when nothing is left that could still be wrong.'] } },
      ['Why you light everything before you unload',
        'On many gas griddles, a small pilot flame heats a sensor, and the sensor holds a safety valve open. If the pilot is dirty or sits off its sensor, the valve lets go now and then, and the big burner drops out until it catches again.\n\n' +
        'The gauge read normal, which proved only the gas supply. With every knob off there was nothing else to see. The range and the oven worked well. The griddle heated, but unevenly, and a close look behind the panel found the trouble at the pilot, before the main flame. On a quick try it would have seemed fine.\n\n' +
        'In a kitchen you do not know, light every burner you plan to use and leave it on for ten minutes. A pilot that will not stay lit is a job for a gas technician.'],
      [['When was the last party?', 'In the spring, I think. Nobody said a thing.'], ['What are you cooking on the griddle?', 'All the first courses. A hundred and forty scallop plates.']])
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
