/* Signal set: Before you buy. Pre-purchase inspections on cars: is anything wrong at all? Some are healthy. Every
   job is an inspection (rig.inspect = 1) with a time limit; the move is to test every function before signing off,
   because a fault in something switched off shows nothing until you switch it on.
   Each job is { id, skin, says, rig, scene, move }, as in src/sigpacks/3-garage.js. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var MOVES = { 'i-hatch': 'every', 'i-sedan': 'every', 'i-van': 'every', 'i-coupe': 'every', 'i-pickup': 'hidden', 'i-cab': 'every', 'i-wagon': 'ports', 'i-suv': 'every' };
  var SCENES = {
    'i-hatch': 'A small hatchback on a used car lot, washed and shining. The buyer has half an hour before the seller wants an answer. The engine starts and the dash lights up. The headlights and the wipers are switched off, as they would be on a sunny afternoon.',
    'i-sedan': 'A family sedan for sale by its owner, parked on the street. The owner says it passed its last service with no problems. The dash lights look normal with the key on. Nobody has turned the headlights or the wipers on today, and it is a dry, bright midday.',
    'i-van': 'A tradesman\'s van at an auction preview, one of forty lined up in a row. You have under half an hour per vehicle. The key is in it and the dash lights come on as they should. It has not rained for weeks and the sun is high, so nobody has run the wipers or the headlights.',
    'i-coupe': 'A two-door coupe at a small dealer, parked nose to the wall. The buyer has half an hour on the parking meter outside. The key is in and the dash lights are on. Nobody is pressing the brake pedal, so the brake lights are off, and the horn has not been touched.',
    'i-pickup': 'A work pickup at a farm sale, engine idling in the yard. The owner says it has always been reliable, though the battery has been replaced twice in the last year. The dash lights are bright and even; they run through a dimmer by the steering column. The headlights are off in the afternoon sun.',
    'i-cab': 'A retired city taxi at a fleet sale, with a lot of miles and a full service book. The engine idles smoothly and the dash lights are on. The horn, the heater fan and the wipers are all switched off. The horn and fan relays sit in a box under the hood, and a relay clicks as it switches on.',
    'i-wagon': 'A station wagon at a family driveway sale. The seller hands over a receipt for a new body computer, the box behind the glove box that runs the headlamps and the door locks. The engine idles and the dash lights glow as they should. The headlamps are off and the doors are unlocked.',
    'i-suv': 'A seven-seat SUV on a dealer forecourt on a dry, mild morning. The rear glass has a heater printed on it and a wiper of its own. The rear window heater and the rear wiper are both switched off. The tailgate trim hides the wiring, and it takes a few minutes to unclip.'
  };
  // Planned grade (docs/plan-shops.md section 3): inspections against the clock, some healthy.
  var GRADES = { 'i-coupe': 3, 'i-hatch': 3, 'i-sedan': 3, 'i-van': 3, 'i-pickup': 3, 'i-cab': 3, 'i-wagon': 4, 'i-suv': 4 };
  function job(id, says, rig) {
    rig.skin = 'car'; rig.inspect = 1;
    var j = { id: id, skin: 'car', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'i-coupe': ['How to check brake lights on your own',
      'The brake light switch sits at the pedal. Press the pedal and it closes, sending power through the stop fuse to three lamps: left, right, and the third brake light high in the middle of the rear. Each lamp has its own feed, so one can fail while the others work.\n\n' +
      'The wire to the third light was broken, so that lamp stayed dark while the other two lit. With the pedal up, every brake light is dark whether it works or not, which is why a buyer can miss it. An inspector presses the pedal and looks at all three. The third light often fails where its wiring flexes in the trunk lid or rear hatch.\n\n' +
      'Checking alone, park facing a wall or a shop window at dusk and watch the reflection while you press the pedal. Many places require every brake light to work.'],
    'i-hatch': ['Why a healthy car still needs every test',
      'The battery lights the dash and feeds the main fuse. The light switch runs both headlights, each through its own wire, and the wiper switch runs the wipers through the wiper wire. A lit dash proves the battery, and nothing more.\n\n' +
      'This hatchback was sound. On a sunny afternoon the headlights and the wipers were off, so a quick look could not say whether they worked. An inspector switches each function on and sees it working: both headlights lit, the wipers sweeping on each speed. Only then is there nothing left that could still be wrong.\n\n' +
      'Clean and shiny says the car was washed, not that it works. Signing off a healthy car is a real result, as long as every function was tested.'],
    'i-sedan': ['How a pair of headlights tells on itself',
      'The battery feeds the main fuse, the light switch feeds both headlights, and each lamp has its own wire. Everything up to the switch is shared, so when one lamp lights, the battery, fuse and switch are all proven.\n\n' +
      'The right wire was broken, so the right headlight stayed dark when switched on while the left one lit. In the middle of the day, with the lights off, nothing showed it, and the owner may not have known. An inspector switches the lights on and walks to the front. One lamp out points straight at its own bulb, wire or connector, because the other lamp clears everything they share.\n\n' +
      'Check both the low and the high beam. They often use separate filaments or separate bulbs, and one can work while the other does not.'],
    'i-van': ['Why parts that sit unused hide their faults',
      'The battery feeds the main fuse. The wiper switch feeds the wipers through the wiper wire, which runs to the motor under the cowl, the panel below the windshield. Water and road salt reach that area, so its connectors corrode more than most.\n\n' +
      'The wiper wire had a bad connection, so the motor kept losing power for a moment and the wipers stuttered. After weeks without rain nobody had run them, so the fault waited unseen. An inspector runs the wipers on every speed, with washer fluid so the blades do not drag on dry glass, and watches for skipping. A stutter with healthy blades points at the supply to the motor.\n\n' +
      'Test what the seller has had no reason to use: wipers in a dry spell, heat in summer, the air conditioning in winter.'],
    'i-pickup': ['Why a battery keeps dying on an overcharged truck',
      'The alternator charges the system, and the regulator holds its output at roughly 13.5 to 14.7 volts whatever the engine speed. The charge wire feeds the light switch and the dash dimmer. The dimmer holds the dash lights at a set brightness, so they look the same even if the supply is high.\n\n' +
      'The regulator no longer held the voltage down, so it was overcharging. That cooks a battery: the acid boils, the water is lost, and the plates are damaged, which is why it had been replaced twice. The dimmer hid the high voltage on the dash, so the truck looked healthy. An inspector switches the headlights on, which glare, and measures the voltage at the battery with the engine running. Well above about 15 volts is overcharging.\n\n' +
      'Ask why a part keeps being replaced. Two batteries in a year is a clue, not bad luck.'],
    'i-cab': ['How to hear a relay working',
      'The battery feeds the main fuse, and the fuse feeds three circuits. The horn runs through its button and relay, the heater fan through its switch and relay, and the wipers through their switch and wire. A relay is an electric switch: a small current through its coil pulls a contact closed that carries the heavy current.\n\n' +
      'This taxi was sound. Its horn, fan and wipers were all switched off, so none of them could show anything until tested. An inspector works each switch and checks the result: the horn sounds, the fan blows on every speed, the wipers sweep. A relay clicks as it switches on, which helps when the part it runs is hard to see or hear.\n\n' +
      'A full service book is a good sign, but it records the past. Test every function as it is today.'],
    'i-wagon': ['What a body computer does',
      'Many modern cars have a body computer, often called the body control module. It takes a fused feed and switches things like the headlamps and the door locks, using relays or electronic switches inside the box. On this wagon the light switch and the lock button sit after it, one on each output.\n\n' +
      'This wagon was sound. With the headlamps off and the doors unlocked, nothing showed whether the new computer was doing its job. An inspector reads the feed where it goes into the box, then works the light switch and the lock button and sees the headlamps light and the locks move. A good feed in and good results out prove the box without opening it.\n\n' +
      'A receipt for a new part proves money was spent, not that the repair worked. Test the functions the part controls.'],
    'i-suv': ['How a rear window defroster works',
      'The lines printed on the rear glass are a heater. The defrost switch sends current through the tailgate wire, which crosses the hinge, into the grid. The current warms each line, and the warmth clears frost and fog. Each line is a thin strip of conductive paint baked onto the glass.\n\n' +
      'The grid had a poor section, so it lost voltage and heated weakly. On a frosty morning the glass would clear slowly or in patches, but with the switch off nothing showed it. An inspector switches it on and watches the frost clear, or feels the lines warm. A real technician also runs a voltmeter along each line: the reading should change smoothly from one end to the other, and a sudden jump marks a break.\n\n' +
      'Scraping the inside of the rear glass can cut the grid lines. Small breaks can be repaired with a conductive paint kit.']
  };
  // The same car layout in each: battery, dash lights, a main fuse, headlights behind the light switch, wipers behind
  // their switch. Lights and wipers start switched off.
  function car(parts) {
    return [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Main fuse', [0]),
      p('switch', 2, 1, 'Light switch', [2], { on: 0 }), p('wire', 3, 0, 'Left wire', [3]), p('wire', 3, 1, 'Right wire', [3]),
      p('load', 4, 0, 'Left lamp', [4]), p('load', 4, 1, 'Right lamp', [5]),
      p('switch', 2, 2, 'Wiper switch', [2], { on: 0 }), p('wire', 3, 2, 'Wiper wire', [8]), p('load', 4, 2, 'Wipers', [9])].concat(parts || []);
  }
  // The front of every other car here: battery, dash lights and a main fuse.
  function base(parts) { return [p('supply', 0, 1, 'Battery'), p('meter', 1, 0, 'Dash lights', [0]), p('fuse', 1, 1, 'Main fuse', [0])].concat(parts); }
  var MANUAL = {
    system: 'The battery lights the dash and feeds the main fuse. The light switch runs both headlights, each through its own wire. The wiper switch runs the wipers through the wiper wire. With a switch off, nothing after it can show whether it works.',
    modules: {},
    parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main fuse: feeds the lights and the wipers.',
      3: 'Light switch: dash control for both headlights.', 4: 'Left wire: light switch to the left lamp.', 5: 'Right wire: light switch to the right lamp.',
      6: 'Left lamp: bright at normal level.', 7: 'Right lamp: bright at normal level.', 8: 'Wiper switch: stalk control.', 9: 'Wiper wire: wiper switch to the wiper motor.',
      10: 'Wipers: sweep steadily at normal level.' },
    notes: ['Tip: an inspection is not done until every function has been switched on and seen to work. Something switched off can hide anything.',
      'Sign it off only when nothing is left that could still be wrong.']
  };
  function man() { return JSON.parse(JSON.stringify(MANUAL)); }
  var SIGN = 'Sign it off only when nothing is left that could still be wrong.';

  SC.addSet({ id: 'buy', area: 'Vehicles', title: 'Before you buy', blurb: 'Pre-purchase inspections, against the clock. Some cars are healthy. Check every function, then release it or find the fault.', jobs: [
    // Brake lights only show with the pedal down; three lamps share one switch and one fuse.
    job('i-coupe', [['Dash lights', 'steady']], { title: 'Check this coupe',
      story: 'A sporty coupe with one owner, and the dash lights look normal. I want to be sure it is safe before I buy it. Can you check it over?',
      parts: base([p('switch', 2, 1, 'Brake switch', [2], { on: 0 }), p('fuse', 3, 1, 'Stop fuse', [3]),
        p('wire', 4, 0, 'Left feed', [4]), p('load', 5, 0, 'Left brake', [5]), p('wire', 4, 1, 'Third light wire', [4]), p('load', 5, 1, 'Third brake', [7]),
        p('wire', 4, 2, 'Right feed', [4]), p('load', 5, 2, 'Right brake', [9]),
        p('switch', 2, 3, 'Horn button', [2], { on: 0 }), p('load', 3, 3, 'Horn', [11])]),
      modules: [], fault: [7, 'dead'], limit: { min: 30 },
      manual: {
        system: 'The battery lights the dash and feeds the main fuse. The brake switch at the pedal feeds the stop fuse, which splits to the left, third and right brake lights, each with its own feed. The horn button works the horn. With the pedal up or the button released, nothing after it can show whether it works.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main fuse: feeds the brake lights and the horn.',
          3: 'Brake switch: closes when the brake pedal is pressed.', 4: 'Stop fuse: protects all three brake lights.', 5: 'Left feed: stop fuse to the left brake light.',
          6: 'Left brake: bright at normal level.', 7: 'Third light wire: stop fuse to the third brake light.', 8: 'Third brake: the high center light in the rear window.',
          9: 'Right feed: stop fuse to the right brake light.', 10: 'Right brake: bright at normal level.', 11: 'Horn button: on the steering wheel.', 12: 'Horn: sounds at normal level.' },
        notes: ['Tip: brake lights show nothing until the pedal is pressed. Press it, and look at every lamp.', SIGN] } }),

    job('i-hatch', [['Dash lights', 'steady']], { title: 'Check this hatchback',
      story: 'I am about to buy this hatchback. The dash lights are fine. Can you check it over before I hand over the money?',
      parts: car(), modules: [], fault: null, limit: { min: 30 }, manual: man() }),
    job('i-sedan', [['Dash lights', 'steady']], { title: 'Check this sedan',
      story: 'The owner says this sedan has no problems at all, and the dash lights look normal. Please check it before I buy.',
      parts: car(), modules: [], fault: [5, 'dead'], limit: { min: 30 }, manual: man() }),
    job('i-van', [['Dash lights', 'steady']], { title: 'Check this van',
      story: 'Half an hour to look this van over before the auction starts. The dash lights come on fine. Anything I should know?',
      parts: car(), modules: [], fault: [9, 'gappy'], limit: { min: 28 }, manual: man() }),

    // The dash runs through a dimmer that holds it steady, so it hides what the charging side is doing.
    job('i-pickup', [['Dash lights', 'steady']], { title: 'Check this pickup',
      story: 'A work pickup with the engine running. The dash lights look normal and it starts every time. I would like it checked before I buy.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Alternator'), p('regulator', 1, 1, 'Regulator', [0]), p('wire', 2, 1, 'Charge wire', [1]),
        p('regulator', 3, 0, 'Dash dimmer', [2]), p('meter', 4, 0, 'Dash lights', [3]), p('switch', 3, 1, 'Light switch', [2], { on: 0 }),
        p('wire', 4, 1, 'Left wire', [5]), p('wire', 4, 2, 'Right wire', [5]), p('load', 5, 1, 'Left lamp', [6]), p('load', 5, 2, 'Right lamp', [7])],
      modules: [], fault: [1, 'high'], limit: { min: 30 },
      manual: {
        system: 'The engine turns the alternator, and the regulator holds its output at a normal level whatever the engine speed. The charge wire carries that output to the battery, the light switch and the dash dimmer. The dimmer holds the dash lights at a set brightness, so they look the same whatever voltage it gets. The light switch runs both headlights, each through its own wire. With the switch off, nothing after it can show whether it works.',
        modules: {},
        parts: { 0: 'Alternator: its output rises and falls with engine speed.', 1: 'Regulator: holds the charging output at a normal level.',
          2: 'Charge wire: carries the charging output to the battery, the lights and the dash.', 3: 'Dash dimmer: holds the dash lights at a set brightness.', 4: 'Dash lights: show what the dimmer gives them.',
          5: 'Light switch: dash control for both headlights.', 6: 'Left wire: light switch to the left lamp.', 7: 'Right wire: light switch to the right lamp.',
          8: 'Left lamp: bright at normal level.', 9: 'Right lamp: bright at normal level.' },
        notes: ['Tip: a dimmer holds the dash steady whatever voltage it gets. A good dash says nothing about what feeds it.', SIGN] } }),

    // Sound is free on the loads; a relay can be heard pulling in.
    job('i-cab', [['Dash lights', 'steady']], { title: 'Check this old taxi',
      story: 'This old taxi has done a lot of miles, but the dash lights are fine and it sounds healthy. Please check it before I buy it for my nephew.',
      senses: 1,
      parts: base([p('switch', 2, 1, 'Horn button', [2], { on: 0 }), p('buffer', 3, 1, 'Horn relay', [3]), p('load', 4, 1, 'Horn', [4]),
        p('switch', 2, 2, 'Fan switch', [2], { on: 0 }), p('buffer', 3, 2, 'Blower relay', [6]), p('load', 4, 2, 'Blower', [7]),
        p('switch', 2, 3, 'Wiper switch', [2], { on: 0 }), p('wire', 3, 3, 'Wiper wire', [9]), p('load', 4, 3, 'Wipers', [10])]),
      modules: [], fault: null, limit: { min: 32 },
      manual: {
        system: 'The battery lights the dash and feeds the main fuse. The fuse feeds three circuits: the horn through its button and relay, the heater fan through its switch and relay, and the wipers through their switch and wire. Each relay sends full power to its horn or fan while its switch is on. With a switch off, nothing after it can show whether it works.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main fuse: feeds the horn, the fan and the wipers.',
          3: 'Horn button: on the steering wheel.', 4: 'Horn relay: switches the horn, and clicks as it switches on.', 5: 'Horn: sounds at normal level.',
          6: 'Fan switch: heater fan control.', 7: 'Blower relay: switches the heater fan, and clicks as it switches on.', 8: 'Blower: the heater fan.',
          9: 'Wiper switch: stalk control.', 10: 'Wiper wire: wiper switch to the wiper motor.', 11: 'Wipers: sweep steadily at normal level.' },
        notes: ['Tip: you can hear every motor and horn for free once it is switched on. Listen to each one.', SIGN] } }),

    // The lamp and lock relays live in a closed box; their outputs are ports.
    job('i-wagon', [['Dash lights', 'steady']], { title: 'Check this wagon',
      story: 'The seller says the body computer in this wagon was replaced last year. The dash lights are fine. Please check everything before I sign.',
      parts: base([p('wire', 2, 1, 'Body feed', [2]), p('buffer', 3, 0, 'Lamp relay', [3]), p('buffer', 3, 2, 'Lock relay', [3]),
        p('switch', 4, 0, 'Light switch', [4], { on: 0 }), p('load', 5, 0, 'Headlamps', [6]), p('switch', 4, 2, 'Lock button', [5], { on: 0 }), p('load', 5, 2, 'Door locks', [8])]),
      modules: [{ id: 'bcm', name: 'Body computer', line: 'The lamp relay and the lock relay, behind the glove box.', parts: [4, 5] }],
      fault: null, limit: { min: 40 },
      manual: {
        system: 'The battery lights the dash and feeds the main fuse. The body feed carries the fused supply to the body computer, where one relay runs the headlamps and another runs the door locks. Each relay sends full power to its side. The light switch and the lock button sit after the relays. The body computer is closed, but you can test the feed going in and both relay outputs from outside.',
        modules: { bcm: 'Body computer: lamp relay and lock relay. Test from outside: the two relay outputs. The body feed is read where it goes in.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main fuse: feeds the body computer.',
          3: 'Body feed: main fuse to the plug on the body computer.', 4: 'Lamp relay: sends full power to the headlamps.', 5: 'Lock relay: sends full power to the locks.',
          6: 'Light switch: dash control for the headlamps.', 7: 'Headlamps: bright at normal level.', 8: 'Lock button: on the driver door.', 9: 'Door locks: work at normal level.' },
        notes: ['Tip: a closed box is checked by what goes in and what comes out. Read the feed going in, and work everything it switches.', SIGN] } }),

    // The rear window heater sits in the tailgate, under trim: the cover must come off to reach it.
    job('i-suv', [['Dash lights', 'steady']], { title: 'Check this SUV',
      story: 'A seven-seat SUV with a big tailgate. The dash lights are fine and it drives well. Check it over before I buy, please.',
      parts: base([p('switch', 2, 1, 'Defrost switch', [2], { on: 0 }), p('wire', 3, 1, 'Tailgate wire', [3]), p('wire', 4, 1, 'Defrost grid', [4]),
        p('load', 5, 1, 'Rear defrost', [5]), p('switch', 2, 2, 'Rear switch', [2], { on: 0 }), p('wire', 3, 2, 'Rear wire', [7]), p('load', 4, 2, 'Rear wiper', [8])]),
      modules: [{ id: 'gate', name: 'Tailgate', line: 'The heater grid on the glass, the rear window heater and the rear wiper, under trim.', parts: [5, 6, 9] }],
      fault: [5, 'weak'], limit: { min: 40 },
      manual: {
        system: 'The battery lights the dash and feeds the main fuse. The defrost switch feeds the tailgate wire, which runs through the hinge into the tailgate to the heater grid on the glass. The rear switch feeds the rear wiper through its own wire. Trim covers the inside of the tailgate, but the rear window heater and the wiper can be seen working from outside. With a switch off, nothing after it can show whether it works.',
        modules: { gate: 'Tailgate: defrost grid, rear defrost and rear wiper. Test from outside: the rear defrost and the rear wiper.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Dash lights: fed straight from the battery.', 2: 'Main fuse: feeds the rear window heater and the rear wiper.',
          3: 'Defrost switch: dash button for the rear window heater.', 4: 'Tailgate wire: through the hinge into the tailgate.', 5: 'Defrost grid: lines printed on the glass that warm it evenly.',
          6: 'Rear defrost: clears the glass at normal level.', 7: 'Rear switch: control for the rear wiper.', 8: 'Rear wire: rear switch to the rear wiper motor.', 9: 'Rear wiper: sweeps steadily at normal level.' },
        notes: ['Tip: switch on the things this weather does not call for. What nobody has needed lately is what nobody has checked.', SIGN] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
