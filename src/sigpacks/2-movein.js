/* Signal set: Move-in checks. A home inspector goes through a house before a family buys it: the wiring, the water and
   the heating and cooling, each in its own skin, as Field jobs (2-field.js) span trades. Some houses are sound. The
   Field calls shop's second set. Every job is an inspection (rig.inspect = 1) with a time limit: every switch, tap and
   thermostat call starts off, and anything not worked can hide a fault.
   Each job is { id, skin, says, rig, scene, move, grade, how }, as in src/sigpacks/4-inspect.js. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'mi-house': 'A small ranch house, empty and freshly painted, with the buyers due to close at the end of the month. The inspector has the morning. A tester plugged into the kitchen counter outlet shows its lights. The porch light, the bathroom fan and the disposal are all switched off, as the sellers left them.',
    'mi-fan': 'A split-level house where the sellers redid the bathroom themselves last year: new tile, new vanity, new fan. The buyers love the bathroom most of all. A tester plugged into the kitchen counter outlet shows its lights. Every switch in the house is off, and the windows are closed against the rain.',
    'mi-taps': 'A two-story house from the 1960s with the original plumbing in the walls. A pressure gauge on the test port beside the main valve shows what comes in from the street. The kitchen and the upstairs bathroom each have their own branch off the house pipe. Every tap is closed, and nobody has lived here for two months.',
    'mi-spigot': 'A brick house in a cold town, inspected on a spring morning after a hard winter. A pressure gauge on the laundry tap shows the house supply. There are two outside spigots, one on the back wall and one on the side wall, fed through one shutoff valve in the basement. That valve is still closed from the winter, and both spigots are closed too.',
    'mi-garage': 'A house with a detached garage at the end of a long yard, fed from the house panel. A previous owner added a workshop light out there. A tester plugged into the kitchen counter outlet shows its lights. The garage light is switched off, and nobody has been out there since the sellers left.',
    'mi-hvac': 'A house inspected on a mild spring day, when neither the heat nor the air conditioning is needed. The furnace and the outdoor unit are both about eight years old, with service stickers on each. The thermostat display is lit. Both the heat call and the cool call are off, so neither side has run today.'
  };
  var MOVES = { 'mi-house': 'every', 'mi-fan': 'every', 'mi-taps': 'compare', 'mi-spigot': 'neighbor', 'mi-garage': 'walk', 'mi-hvac': 'every' };
  // Planned grade: inspections against the clock, some houses sound.
  var GRADES = { 'mi-house': 2, 'mi-fan': 2, 'mi-taps': 3, 'mi-spigot': 3, 'mi-garage': 3, 'mi-hvac': 3 };
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'mi-house': ['What a home inspector checks on the wiring',
      'The service feeds the main breaker, and branch circuits run from the panel to the rooms. Here they are the kitchen counter outlets through a GFCI, and the porch light, the bathroom fan and the disposal, each behind its own wall switch.\n\n' +
      'This house was sound. A tester lit in the kitchen proved the service, the main breaker and the kitchen circuit, and nothing more. Each switch had to be turned on and its load seen working: the porch light lit, the fan running, the disposal turning. Only then was nothing left that could still be wrong.\n\n' +
      'An inspector also presses the test button on every GFCI outlet and checks that it cuts the power and resets.'],
    'mi-fan': ['Why a new fan can still be wired poorly',
      'A bathroom fan gets its power from the wall switch through a wire in the ceiling. It clears out the steam after a shower, which keeps mold away.\n\n' +
      'The fan wire had a bad connection where it was joined in the ceiling, so the fan kept stopping and starting. With the switch off there was no sign of it, and the new fan looked perfect. An inspector switches each fan on and listens for a steady run, then checks with a tissue that it really pulls air. A fan that stutters with a good switch points at the connection between them.\n\n' +
      'Joints in a ceiling belong in a covered junction box, with every wire held tight under its connector.'],
    'mi-taps': ['How two taps check each other',
      'The main feeds the house through the main valve, and the gauge beside the valve shows the pressure coming in. From there the house pipe feeds the kitchen and the upstairs bathroom, each through its own branch pipe and its own tap.\n\n' +
      'The bathroom branch was choked inside with years of scale, so the bathroom tap ran low while the kitchen ran full. With every tap closed there was no sign of it, and the gauge read normal because it sits before the house pipe and the branches. A weak bathroom tap by itself could also have meant a clogged house pipe. An inspector opens each tap in turn and compares them. The full one shows that everything the two share is good, which leaves only the branch of the weak one.\n\n' +
      'Old galvanized steel pipe scales up from the inside over decades. Low flow upstairs in an old house is a common finding.'],
    'mi-spigot': ['How a frozen pipe shows on the other spigot',
      'Many houses in cold places feed the outside spigots through one shutoff valve indoors. In the fall the valve is closed and the spigots are opened to drain, so no water sits in the pipes through the wall. Water left in one freezes and splits the pipe.\n\n' +
      'The side pipe had split inside the wall over the winter. With the shutoff closed there was no sign of it. Once the valve was opened, water poured out of the split whether the side spigot was open or not. So almost nothing reached the side hose, and the back hose ran low as well. There was nothing wrong with the back hose itself. An inspector opens the valve, runs each spigot in turn, and listens at the wall for water where there is no tap.\n\n' +
      'Disconnect hoses before a freeze. A hose left on holds water in the pipe even with a frost-free spigot.'],
    'mi-garage': ['How an inspector walks a long run',
      'The garage breaker feeds the cable that runs under the lawn to the garage. In the garage it meets a junction box, and the garage wire takes it from there through the wall switch to the light.\n\n' +
      'The splice in the junction box had corroded in the damp garage, so the circuit lost voltage there. The garage light came on, but dim. A long buried run is the first thing anyone blames, and digging it up is the expensive answer. An inspector reads the voltage at each point along the way from the panel: at the breaker, at the garage end of the run, after the junction box. The fault sits between the last good reading and the first low one.\n\n' +
      'Splices belong in a covered box with tight connectors. In a damp garage or outdoors the box has to be the weatherproof kind.'],
    'mi-hvac': ['Why a mild day still needs both calls',
      'The thermostat calls for heat or for cooling. A heat call opens the gas valve so the burners light, and the blower moves the warm air. A cool call turns on the contactor, a heavy-duty switch that runs the compressor in the outdoor unit.\n\n' +
      'This house was sound. On a mild day neither side was running, so nothing showed whether either worked. An inspector calls for heat and checks warm air at the vents, then calls for cooling and checks the outdoor unit runs and the vents blow cool. Only then was nothing left that could still be wrong.\n\n' +
      'Many inspectors will not run the air conditioning when it is below about 60 degrees outside, because it can harm the compressor. The report says so.']
  };
  function job(id, skin, says, rig) {
    rig.skin = skin; rig.inspect = 1;
    return { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
  }
  var DONE = 'Sign it off only when nothing is left that could still be wrong.';
  // The wiring of the house: the service, the main breaker, the kitchen outlet with a tester in it, and three loads on
  // their wall switches.
  function house() {
    return [p('supply', 0, 2, 'Service'), p('fuse', 1, 2, 'Main breaker', [0]), p('wire', 2, 0, 'Kitchen GFCI', [1]), p('load', 3, 0, 'Counter outlet', [2]),
      p('switch', 2, 1, 'Porch switch', [1], { on: 0 }), p('wire', 3, 1, 'Porch wire', [4]), p('load', 4, 1, 'Porch light', [5]),
      p('switch', 2, 2, 'Fan switch', [1], { on: 0 }), p('wire', 3, 2, 'Fan wire', [7]), p('load', 4, 2, 'Bath fan', [8]),
      p('switch', 2, 3, 'Sink switch', [1], { on: 0 }), p('load', 3, 3, 'Disposal motor', [10])];
  }
  var MANUAL = {
    system: 'The service feeds the main breaker, and every circuit runs from there. The kitchen counter outlet is fed through a GFCI, and a plug-in tester shows what reaches it. The porch light and the bathroom fan each have a wall switch and a wire from it. The disposal runs from the switch by the sink. With a switch off, nothing after it runs, so you cannot tell good from bad.',
    modules: {},
    parts: { 0: 'Service: the utility supply, normal and steady.', 1: 'Main breaker: protects every circuit.', 2: 'Kitchen GFCI: protects the counter outlets.', 3: 'Counter outlet: with a plug-in tester.',
      4: 'Porch switch: by the front door.', 5: 'Porch wire: porch switch to the porch light.', 6: 'Porch light: bright at normal voltage.',
      7: 'Fan switch: by the bathroom door.', 8: 'Fan wire: fan switch to the fan in the ceiling.', 9: 'Bath fan: runs steadily at normal voltage.',
      10: 'Sink switch: by the kitchen sink.', 11: 'Disposal motor: runs at normal voltage.' },
    notes: ['Tip: one lit outlet proves its own circuit and nothing more. Try every switch before you sign.', DONE]
  };
  function man() { return JSON.parse(JSON.stringify(MANUAL)); }

  SC.addSet({ id: 'movein', shop: 'field', area: 'Field calls', title: 'Move-in checks', blurb: 'Home inspections before a family buys: the wiring, the water, the heating and cooling. Some houses are sound. Try every switch, tap and call before you sign, against the clock.', jobs: [
    job('mi-house', 'electric', [['Counter outlet', 'steady']], { title: 'Inspect the ranch house',
      story: 'An empty ranch house before closing. The tester in the counter outlet lights up. Please go through the wiring for the buyers.',
      parts: house(), modules: [], fault: null, limit: { min: 30 }, manual: man() }),
    job('mi-fan', 'electric', [['Counter outlet', 'steady']], { title: 'Inspect the split-level',
      story: 'The sellers redid the bathroom last year. The tester in the counter outlet lights up. Please check the wiring before we buy.',
      parts: house(), modules: [], fault: [8, 'gappy'], limit: { min: 30 }, manual: man() }),

    // Two branches off one house pipe, and the gauge sits ahead of the pipe: the tap that runs full clears what they share.
    job('mi-taps', 'plumbing', [['House gauge', 'steady']], { title: 'Inspect the 1960s house',
      story: 'A 1960s house with its original pipes. The house gauge by the main valve reads normal. Please check the plumbing before we buy.',
      parts: [p('supply', 0, 2, 'City main'), p('switch', 1, 2, 'Main valve', [0], { on: 1 }), p('meter', 2, 1, 'House gauge', [1]), p('wire', 2, 2, 'House pipe', [1]),
        p('wire', 3, 2, 'Kitchen branch', [3]), p('switch', 4, 2, 'Kitchen tap', [4], { on: 0 }), p('load', 5, 2, 'Kitchen sink', [5]),
        p('wire', 3, 3, 'Bath branch', [3]), p('switch', 4, 3, 'Bath tap', [7], { on: 0 }), p('load', 5, 3, 'Bath sink', [8]),
        p('switch', 3, 4, 'Toilet shutoff', [3], { on: 0 }), p('load', 4, 4, 'Toilet', [10])],
      modules: [], fault: [7, 'weak'], limit: { min: 30 },
      manual: {
        system: 'The city main feeds the house through the main valve, and the house gauge reads the pressure right after the valve. The house pipe carries it on to every branch. The kitchen and the upstairs bathroom each have their own branch and their own tap. The toilet fills through its stop valve. With a tap closed, nothing after it runs, so you cannot tell good from bad.',
        modules: {},
        parts: { 0: 'City main: normal, steady pressure.', 1: 'Main valve: where the water enters the house.', 2: 'House gauge: on the test port beside the main valve.', 3: 'House pipe: main valve to every branch.',
          4: 'Kitchen branch: house pipe to the kitchen.', 5: 'Kitchen tap: runs water into the kitchen sink.', 6: 'Kitchen sink: runs full at normal flow.',
          7: 'Bath branch: house pipe up to the bathroom.', 8: 'Bath tap: runs water into the bathroom sink.', 9: 'Bath sink: runs full at normal flow.',
          10: 'Toilet shutoff: the valve behind the toilet.', 11: 'Toilet: fills at normal flow.' },
        notes: ['Tip: you can check two taps on one house pipe against each other. Open each and compare. The gauge proves what reaches the house, and nothing after it.', DONE] } }),

    // Two outside spigots off one basement shutoff: whatever drains the shutoff shows at the other spigot.
    job('mi-spigot', 'plumbing', [['House gauge', 'steady']], { title: 'Inspect the brick house',
      story: 'A brick house after a hard winter. The house gauge on the laundry tap reads normal. Please check the plumbing before we buy, outside taps too.',
      parts: [p('supply', 0, 2, 'City main'), p('switch', 1, 2, 'Main valve', [0], { on: 1 }), p('wire', 2, 2, 'House pipe', [1]), p('meter', 3, 1, 'House gauge', [2]),
        p('switch', 3, 2, 'Outside valve', [2], { on: 0 }),
        p('wire', 4, 1, 'Back pipe', [4]), p('switch', 5, 1, 'Back spigot', [5], { on: 0 }), p('load', 6, 1, 'Back hose', [6]),
        p('wire', 4, 3, 'Side pipe', [4]), p('switch', 5, 3, 'Side spigot', [8], { on: 0 }), p('load', 6, 3, 'Side hose', [9])],
      modules: [], fault: [8, 'short'], limit: { min: 30 },
      manual: {
        system: 'The city main feeds the house through the main valve, and the house gauge reads the house pipe. The outside valve in the basement feeds both outside spigots, each through its own pipe in the wall. Each spigot has a length of hose on it. With a valve or a spigot closed, nothing after it runs, so you cannot tell good from bad.',
        modules: {},
        parts: { 0: 'City main: normal, steady pressure.', 1: 'Main valve: where the water enters the house.', 2: 'House pipe: feeds every branch.', 3: 'House gauge: on the laundry tap.',
          4: 'Outside valve: the basement shutoff for both outside spigots.', 5: 'Back pipe: outside valve through the back wall.', 6: 'Back spigot: the tap on the back wall.', 7: 'Back hose: runs full at normal flow.',
          8: 'Side pipe: outside valve through the side wall.', 9: 'Side spigot: the tap on the side wall.', 10: 'Side hose: runs full at normal flow.' },
        notes: ['Tip: spigots on one valve share its water. Trouble on one can show at the other, so open both.', DONE] } }),

    // Healthy: heat and cooling both off on a mild day, each checked by calling for it.
    job('mi-hvac', 'hvac', [['Thermostat', 'steady']], { title: 'Inspect the heating and cooling',
      story: 'A mild spring day, so nothing is running. The thermostat display is lit. Please check the furnace and the air conditioning before we buy.',
      parts: [p('supply', 0, 2, 'Power'), p('meter', 1, 0, 'Thermostat', [0]), p('switch', 1, 1, 'Heat call', [0], { on: 0 }), p('switch', 1, 3, 'Cool call', [0], { on: 0 }),
        p('wire', 2, 1, 'Heat line', [2]), p('switch', 3, 1, 'Gas valve', [4], { on: 1 }), p('load', 4, 1, 'Burners', [5]),
        p('or', 3, 2, 'Fan relay', [4, 9]), p('load', 4, 2, 'Blower', [7]),
        p('buffer', 2, 3, 'Contactor', [3]), p('load', 3, 3, 'Compressor', [9])],
      modules: [], fault: null, limit: { min: 32 },
      manual: {
        system: 'A call is the thermostat asking for heat or for cooling. A heat call feeds the heat line to the gas valve and the burners. A cool call turns on the contactor, a heavy-duty switch that runs the compressor. The fan relay runs the blower on either call. With both calls off, nothing after them runs, so you cannot tell good from bad.',
        modules: {},
        parts: { 0: 'Power: the furnace supply, on target and steady.', 1: 'Thermostat: the display on the wall.', 2: 'Heat call: the thermostat asking for heat.',
          3: 'Cool call: the thermostat asking for cooling.', 4: 'Heat line: heat call to the furnace controls.', 5: 'Gas valve: lets gas to the burners.', 6: 'Burners: heat on target.',
          7: 'Fan relay: runs the blower on either call.', 8: 'Blower: moves air through the house.', 9: 'Contactor: the heavy-duty switch for the compressor.', 10: 'Compressor: in the outdoor unit.' },
        notes: ['Tip: a lit thermostat proves the thermostat. Call for heat and for cooling, and see each one work.', DONE] } }),

    // A long run with points to read along the way: walk the meter out from the panel.
    job('mi-garage', 'electric', [['Counter outlet', 'steady']], { title: 'Inspect the house and garage',
      story: 'A house with a detached garage at the end of the yard. The tester in the counter outlet lights up. Please check all the wiring, garage too.',
      parts: [p('supply', 0, 2, 'Service'), p('fuse', 1, 2, 'Main breaker', [0]), p('wire', 2, 1, 'Kitchen GFCI', [1]), p('load', 3, 1, 'Counter outlet', [2]),
        p('fuse', 2, 2, 'Garage breaker', [1]), p('wire', 3, 2, 'Buried cable', [4]), p('wire', 4, 2, 'Junction box', [5]), p('switch', 5, 2, 'Garage switch', [6], { on: 0 }),
        p('wire', 6, 2, 'Garage wire', [7]), p('load', 7, 2, 'Garage light', [8]),
        p('switch', 2, 3, 'Porch switch', [1], { on: 0 }), p('load', 3, 3, 'Porch light', [10])],
      modules: [], fault: [6, 'weak'], limit: { min: 30 },
      manual: {
        system: 'The service feeds the main breaker, and every circuit runs from there. The kitchen counter outlet is fed through a GFCI, and a plug-in tester shows what reaches it. The garage breaker feeds the buried cable under the lawn. In the garage the cable is joined to the garage wiring, and the garage switch and wire run on to the light. The porch light has its own switch. With a switch off, nothing after it runs, so you cannot tell good from bad.',
        modules: {},
        parts: { 0: 'Service: the utility supply, normal and steady.', 1: 'Main breaker: protects every circuit.', 2: 'Kitchen GFCI: protects the counter outlets.', 3: 'Counter outlet: with a plug-in tester.',
          4: 'Garage breaker: protects the garage circuit.', 5: 'Buried cable: the run under the lawn to the garage.', 6: 'Junction box: where the buried cable meets the garage wiring.',
          7: 'Garage switch: inside the garage door.', 8: 'Garage wire: garage switch to the light.', 9: 'Garage light: the workshop light, bright at normal voltage.',
          10: 'Porch switch: by the front door.', 11: 'Porch light: bright at normal voltage.' },
        notes: ['Tip: on a long run, read each point along the way from the source. The trouble sits between the last good reading and the first poor one.', DONE] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
