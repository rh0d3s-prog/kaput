/* Signal set: Home electrical (docs/plan-shops.md, Wave A, grades 1 to 3; design sheet docs/shops/home-electrical.md).
   Outlets, lights, switches, a doorbell, a range, a garage feeder and the service, on the electric skin. Easiest first.
   Each job is { id, skin, says, rig, herring?, scene, move, grade, questions?, how }, as in src/sigpacks/6-plumbing.js;
   grade is the planned grade (1 Trainee, 2 Apprentice, 3 Practitioner), to be checked against real players. how is
   the how-it-works card shown in the Field manual after the job is solved (src/ext/framing.js).
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'el-bath': 'A hall bathroom in a house built in the 1990s. Nothing plugged in at the outlet by the sink works, but the light over the mirror still comes on. In the hallway panel every breaker handle points to on. The outlet by the sink has test and reset buttons on its face.',
    'el-lamp': 'A bedroom in a 1970s ranch house. The light in the middle of the ceiling stopped coming on two days ago, and a brand new bulb changed nothing. The clock radio on the nightstand, plugged into a wall outlet on the same breaker, keeps perfect time. The switch plate by the door is the original almond plastic.',
    'el-fan': 'A living room with a ceiling fan and a light kit under it, all run from one switch by the door. The fan and the light each have their own pull chain hanging from the housing. The light stopped coming on last week, and new bulbs did not help. The fan has been left off since the weather turned cool.',
    'el-chime': 'A front porch on a 1980s colonial. Pressing the doorbell button brings no sound at all from the chime box in the hall. A small transformer that runs the bell is mounted on a junction box in the basement, next to the basement light, and it hums quietly. A neighbor told the owner that those transformers wear out.',
    'el-range': 'An electric range in a kitchen, about fifteen years old. The clock and the oven light work, but no burner glows and the oven stays cold on bake and on broil. The range plugs into a big four-prong outlet behind it, fed from a double breaker in the garage panel. The garage panel was replaced two years ago, and the range has worked since then until this week.',
    'el-ups': 'A home office in a spare bedroom. A desk lamp and a computer on a small battery backup share the outlet by the desk. The lamp has looked dim for a week, even with a new bulb, while the computer runs all day without a hiccup. The battery backup clicks now and then, and its little light shows it is working.',
    'el-garage': 'A detached garage used as a workshop, fed from the house panel through a cable buried across the yard. All week the shop lights have looked dim, and the space heater barely takes the chill off. In the house everything looks normal. The garage was wired about twenty years ago, and a bigger heater went in out there this fall.',
    'el-yard': 'A back yard with low voltage path lights along the walk. They run from a gray box on the house wall that holds a timer and a transformer, plugged into the outdoor outlet by the patio. The string lights on the patio, plugged into the same outlet, work fine. The box and the lights went in with the patio, six years ago.',
    'el-chain': 'A long living room in an older house, with four outlets along one wall, each wired on from the one before. A table lamp by the door glows steady. The floor lamp at the far end of the room flickers, and it is worse in the evening when the room is busy. The owner has already tried two new bulbs in the floor lamp.',
    'el-dimmer': 'A dining room with a crystal chandelier over the table, on a dimmer by the doorway. For a few weeks the chandelier has flickered and given off a faint buzz at every setting. The hall light on the same breaker is steady. The chandelier came with the house, and nobody knows how old its wiring is.',
    'el-service': 'A two-story house on an older street with overhead power lines. Since last night half the house has no power, and the central air will not cool, while the kitchen and the hall still work. A big storm came through in the evening. Every breaker in the panel is on, and the main breaker at the top has not moved.',
    'el-porch': 'A brick ranch house with a brass lantern beside the front door. For a month the porch light has flickered when the wind blows, and the owners have gone through four bulbs since the summer. The hall light just inside the door, on the same breaker, never blinks. The lantern faces the street and takes the full force of every storm.',
    'el-can': 'A kitchen with one recessed can light over the sink, on a dimmer by the door. The light goes off by itself every few minutes, then comes back on. The hall light on the same breaker never blinks. The bulb in the can is the size printed on the can label, and nothing in the attic above has been touched in years.'
  };
  var MOVES = { 'el-bath': 'free', 'el-lamp': 'walk', 'el-fan': 'flip', 'el-chime': 'guess', 'el-range': 'twoneeds', 'el-ups': 'hidden',
    'el-garage': 'split', 'el-yard': 'ports', 'el-chain': 'walk', 'el-dimmer': 'shape', 'el-service': 'compare', 'el-can': 'shape', 'el-porch': 'upstream' };
  var GRADES = { 'el-bath': 1, 'el-lamp': 1, 'el-fan': 1, 'el-chime': 2, 'el-range': 2, 'el-ups': 2, 'el-garage': 2, 'el-service': 3,
    'el-yard': 3, 'el-chain': 3, 'el-dimmer': 3, 'el-can': 3, 'el-porch': 4 };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'el-bath': [['When did it stop?', 'This morning, after the kids brushed their teeth.'], ['Did you try another outlet?', 'The hair dryer works fine in the bedroom.']],
    'el-lamp': [['Did it flicker before it went out?', 'No. It just did not come on one evening.'], ['Is anything else in the room out?', 'No. The outlets all work.']],
    'el-fan': [['Does the fan still run?', 'I have not tried it since the summer.'], ['Has anyone worked on the fan?', 'No. It went up when we moved in, eight years ago.']],
    'el-chime': [['Does the chime ever sound?', 'Not for a week now.'], ['Has any of it been changed?', 'No. The bell, the wiring and the rest all came with the house.']],
    'el-range': [['Do any burners work?', 'None of them. Not even the small one.'], ['Was the range moved?', 'We pulled it out to clean behind it last week.']],
    'el-ups': [['Does the lamp work in another room?', 'I have not tried it.'], ['What else is on that outlet?', 'Only the computer, through the battery backup.']],
    'el-garage': [['When did it start?', 'A few weeks ago. There was some digging in the yard about then, and I had just put the new heater in.'], ['Is the house fine?', 'Everything in the house looks normal.']],
    'el-yard': [['When did they go out?', 'Last weekend. I was out there all Saturday, planting and resetting the timer for the season.'], ['Does the timer box hum?', 'It hums a little, like it always has.']],
    'el-chain': [['Which lamps flicker?', 'Only the floor lamp at the far end.'], ['Has anything been changed?', 'A painter took the outlet covers off and put them back in the spring.']],
    'el-dimmer': [['Does it flicker at full brightness too?', 'At every setting, even all the way up.'], ['What changed lately?', 'Only the new LED bulbs.']],
    'el-service': [['What happened outside?', 'A lot of wind and rain. The power blinked a few times in the night.'], ['What still works?', 'The kitchen, the hall and the living room.']],
    'el-porch': [['How often do the bulbs go?', 'Every few weeks. We have used four since the summer.'], ['Does it flicker all the time?', 'Mostly when it is windy, or when the front door slams.']],
    'el-can': [['How long does it stay off?', 'A few minutes, then it comes back on by itself.'], ['Does the dimmer setting change it?', 'I have not noticed. We mostly leave it all the way up.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'el-bath': ['How a GFCI outlet protects a circuit',
      'A GFCI outlet compares the current going out on the hot wire with the current coming back on the neutral. If they differ by about 5 milliamps, some current is leaking to ground, perhaps through water or a person, and it cuts the power in a fraction of a second. It protects itself and every outlet wired after it.\n\n' +
      'The outlet by the sink had tripped, so both things plugged into it went dead, while the mirror light, wired before it on the same breaker, stayed on. A meter at the feed into the outlet showed power arriving and none leaving. An electrician presses reset, and if it trips again at once, unplugs everything and looks for water or a damaged cord before blaming the outlet.\n\n' +
      'Press the test button once a month. If it does not cut the power, the outlet needs replacing.'],
    'el-lamp': ['How a wall switch feeds a light',
      'A wall switch interrupts the hot wire on its way to a light. Power comes from the breaker to the switch box, through the switch, and up the light cable to the fixture. The neutral goes straight to the fixture and never passes through the switch.\n\n' +
      'Here the outlets on the same breaker worked, and a new bulb did nothing, so the trouble was between the breaker and the lamp. A meter showed power going into the switch and none coming out with the switch on. Switches wear out: after years of use the metal contacts inside no longer touch. An electrician turns the breaker off before pulling the switch, then tests whether it still connects.\n\n' +
      'Always confirm with a tester that the power is off before you touch the wires in a switch box.'],
    'el-fan': ['Fan and light on one ceiling box',
      'A ceiling fan with a light kit gets one feed from the wall switch. Inside the housing the feed splits: one side goes through the fan pull chain to the motor, the other through the light pull chain and a plug to the light kit. Each pull chain switch clicks through its settings.\n\n' +
      'Turning the fan on was the cheap test. When the motor ran, the breaker, the wall switch and the box wiring were all shown to be good at once, and only the light side was left. A meter showed power reaching the light pull chain and none leaving it. Pull chain switches are small and wear out, and they are a common part to replace on a fan.\n\n' +
      'Turn the breaker off before you open a fan housing, since the wall switch may not cut every wire in the box.'],
    'el-chime': ['How a doorbell circuit works',
      'A doorbell runs on low voltage, usually 10 to 24 volts, from a small transformer on a junction box or in the panel. The bell wire runs from the transformer to the chime and to the button. Pressing the button closes the circuit, and a coil in the chime pulls a plunger that strikes the tone bars.\n\n' +
      'A transformer that hums has power going in, but that says nothing about what comes out, so the guess had to be tested. A meter showed power leaving the transformer and reaching the front door, and nothing coming out of the button while it was held down: its contacts were not closing. Buttons sit outdoors in the weather and are the most common doorbell part to wear out. A real electrician checks this by touching the two button wires together. If the chime sounds, the button is the part to replace.\n\n' +
      'The transformer itself is wired to 120 volts, so turn off its breaker before you touch it.'],
    'el-range': ['Why a range needs both legs',
      'A US home gets two hot legs of 120 volts each, and 240 volts between them. A range uses a double breaker to take both legs. The burners and the oven elements run on 240 volts, so each needs both legs at once. The clock, the oven light and the controls run on 120 volts, from one leg and the neutral.\n\n' +
      'The clock worked, so leg A was good all the way to the range. Every heating element was cold, so the trouble was in what they all share: leg B. The breaker was fine. The meter found leg B live through the wall cable and the outlet, and missing at the terminal block on the back of the range. Pulling a range out can strain the cord where it joins the terminal block, and a screw that loosens there can cut off the leg or burn.\n\n' +
      'A real electrician checks 240 volts between the hots and 120 from each hot to neutral at the outlet. Panel and range wiring is work for a licensed electrician.'],
    'el-ups': ['What a battery backup hides',
      'Many battery backups for computers watch the wall voltage. When it sags, they boost it back to normal without using the battery, and they click as they switch. So the computer sees normal power even while the outlet is low.\n\n' +
      'The desk lamp was dim with a new bulb, so the power reaching it was low, and the computer running fine did not clear the outlet. A meter at the outlet read low, and the wall run before it read normal. Worn outlet contacts, or a poor connection on the back of the outlet, add resistance, so the voltage drops whenever something draws current. A real electrician checks the voltage at the outlet with a load on it, because a poor contact can read normal with nothing plugged in.\n\n' +
      'A warm outlet cover or plug is a warning sign. Stop using that outlet until it is checked.'],
    'el-garage': ['How a feeder serves an outbuilding',
      'A detached garage is usually fed by a feeder, a heavy cable from a breaker in the house panel to a subpanel in the garage. It is buried in the yard at a depth set by code. Everything in the garage depends on that one cable, so trouble in it shows on every garage circuit at once.\n\n' +
      'The house was fine and everything in the garage had weak power, so the trouble lay between the house breaker and the garage loads. Testing the middle of that path split it in half, and the low reading started in the buried section, where a new trench had crossed it. A nicked cable lets in water and corrodes, which adds resistance and drops the voltage. A real electrician also checks the terminals in the subpanel, since a poor connection there would dim the lights in the same way.\n\n' +
      'Call 811 before anyone digs, so buried cables are marked. Feeder work is for a licensed electrician.'],
    'el-yard': ['How low voltage landscape lighting works',
      'Landscape lights run on about 12 volts. A transformer box plugs into an outdoor outlet, usually through a timer or a light sensor, and steps 120 volts down. A low voltage cable runs along the beds, just under the mulch, to each light.\n\n' +
      'The string lights on the same outlet worked, so the outlet was fine. A reading at the output of the closed box told the rest: it put out normal voltage, so the box was fine. Nothing reached the lights at the far end of the buried cable. The new shrubs had been planted right along its path, and a shovel cut it. A real electrician checks the box output first, then walks the cable, often finding the break where the soil was disturbed.\n\n' +
      'Low voltage cable can be spliced with outdoor connectors. The outlet and the box plug are 120 volts, so keep them on a GFCI.'],
    'el-chain': ['Daisy-chained outlets and backstabs',
      'Outlets on one circuit are usually wired in a chain: power arrives at the first, and wires carry it on to the next. Many outlets have push-in holes on the back, called backstabs, that grip the wire with a small spring. Over the years they can lose their grip, and the wire touches one moment and not the next.\n\n' +
      'The lamp at the first outlet was steady and the lamp at the last one flickered, so the poor contact sat somewhere between them. Watching the power over time, outlet by outlet, found the first one where it cut out, well before the switch on the lamp cord. Everything after a poor contact cuts out with it, which is why the far lamp suffered. A loose contact also heats up under load, and that is how outlets scorch.\n\n' +
      'A real electrician moves the wires to the side screws or adds short joining wires (pigtails). Turn the breaker off and test before pulling any outlet.'],
    'el-dimmer': ['How a dimmer controls a light',
      'A dimmer cuts off part of each wave of the alternating current, very quickly, to lower the power to a light. Old dimmers were made for incandescent bulbs. LED bulbs draw very little current, and a dimmer that was not made for them can flicker, buzz or never settle.\n\n' +
      'The hall light on the same breaker was steady, so the supply was clean, and the chandelier flickered. Watching the power over time showed the ripple starting at the dimmer output, not in the cable before it or the old one after it. A real electrician checks that the dimmer is rated for LED loads and that the total wattage is within its range, then replaces it with an LED-rated dimmer.\n\n' +
      'A dimmer that buzzes loudly or feels hot to the touch needs attention soon.'],
    'el-service': ['Losing one leg of the service',
      'Power comes to a US house on two hot legs and a neutral. Each leg carries 120 volts to neutral, and the two together give 240. Half the circuits in the panel are on each leg, and 240 volt loads such as central air use both.\n\n' +
      'The kitchen still worked, so the utility and leg A were fine. The bedrooms were dark and the air conditioner would not run, so leg B was missing. The storm made the line from the pole the first thing to check, but a meter found leg B live at the meter socket and missing after the main breaker. One half of the main breaker had a burned contact and no longer passed power, though its handle had not moved. A real electrician measures each leg above and below the main breaker.\n\n' +
      'Never touch a fallen line or the service drop. Replacing a main breaker is for a licensed electrician, with the utility cutting the power first.'],
    'el-porch': ['Why a porch light eats bulbs',
      'A lamp holder has a brass tab at its base that presses against the bottom of the bulb. Outdoors, heat, damp and years of use flatten and scorch that tab, and the bulb ends up riding on a weak contact that sparks. Every spark heats the base of the bulb and shortens its life.\n\n' +
      'Here the light flickered and new bulbs kept failing, so a new bulb only hid the trouble for a few weeks. A recorder at each point found where the steady power turned uneven: inside the lantern, at the lamp holder. An electrician turns the breaker off, looks for a flattened or scorched tab, and replaces the holder.\n\n' +
      'When one fixture keeps eating bulbs, look at what holds them before buying better bulbs.'],
    'el-can': ['Why recessed lights cycle off and on',
      'A recessed can light has a thermal protector, a small heat switch inside the can. If the can gets too hot, it opens and the light goes out. When it cools, it closes and the light comes back. Too big a bulb, or insulation packed against a can not rated for it, can make it trip as it should.\n\n' +
      'Here the power reaching the can was steady, right up to the protector, and kept cutting out after it. So it was opening at a temperature it was meant to handle. These protectors can grow sensitive with age and heat. A real electrician checks the bulb against the wattage on the can label and looks in the attic for insulation against a can that is not rated for contact. Only then do they replace the protector or the can.\n\n' +
      'Never bypass a thermal protector. It is there to prevent a fire.']
  };
  function job(id, skin, says, rig, more) {
    rig.skin = skin; var j = { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'electrical', area: 'Around the house', title: 'Home electrical', blurb: 'Outlets, switches, lights and the service. Find where the power stops before you replace the obvious part. Real house wiring is a job for a licensed electrician.', jobs: [

    // 1. The mirror light shares the breaker and clears it; both dead loads share the outlet by the sink.
    job('el-bath', 'electric', [['Hair dryer', 'dark'], ['Toothbrush', 'dark'], ['Vanity light', 'steady']], { title: 'Bathroom outlet out',
      story: 'The hair dryer and the toothbrush charger in the bathroom have both stopped. The vanity light works. Maybe the hair dryer finally gave out.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 12', [0]), p('load', 2, 0, 'Vanity light', [1]), p('wire', 2, 1, 'Bath feed', [1]),
        p('fuse', 3, 1, 'Bath GFCI', [3]), p('load', 4, 1, 'Hair dryer', [4]), p('load', 4, 2, 'Toothbrush', [4])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The panel feeds the bathroom through breaker 12. The vanity light is wired first, then a feed runs to the outlet by the sink. That outlet has test and reset buttons and protects anything plugged into it. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 12: protects the bathroom circuit.', 2: 'Vanity light: the light over the mirror, wired before the outlet.',
          3: 'Bath feed: the cable from the vanity light box to the outlet.', 4: 'Bath GFCI: the outlet by the sink, with test and reset buttons.',
          5: 'Hair dryer: plugged into the outlet by the sink.', 6: 'Toothbrush: the toothbrush charger, plugged into the same outlet.' },
        notes: ['Tip: look before you test. If a device works, everything it shares with the ones that stopped is good.',
          'Symptom: everything at one outlet is out, a light on the same breaker is fine. Check from the point where they split.'] } },
      { herring: 'Hair dryer' }),

    // 2. Walk from the breaker through the switch to the lamp.
    job('el-lamp', 'electric', [['Ceiling light', 'dark'], ['Clock radio', 'steady']], { title: 'Bedroom light out',
      story: 'The ceiling light in the bedroom will not come on, even with a new bulb. The clock radio on the same breaker works. Maybe the ceiling light fixture is shot.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 5', [0]), p('load', 2, 0, 'Clock radio', [1]), p('switch', 2, 1, 'Wall switch', [1], { on: 1 }),
        p('wire', 3, 1, 'Light cable', [3]), p('load', 4, 1, 'Ceiling light', [4])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'Breaker 5 feeds the bedroom outlets and the switch box by the door. The switch by the door passes power up the light cable to the ceiling light while it is on. The neutral goes straight to the light. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 5: protects the bedroom circuit.', 2: 'Clock radio: plugged into a bedroom outlet.',
          3: 'Wall switch: the switch by the door, on.', 4: 'Light cable: the cable from the switch box up to the fixture.', 5: 'Ceiling light: the fixture and its new bulb.' },
        notes: ['Tip: walk the path in the order the power travels. The trouble sits between the last point with power and the first point without.',
          'Symptom: one light is out, the outlets on its breaker are fine. Check from the switch box to the light.'] } },
      { herring: 'Ceiling light' }),

    // 3. Turn the fan on: if it runs, the switch and the box wiring are fine.
    job('el-fan', 'electric', [['Light kit', 'dark']], { title: 'Fan light will not come on',
      story: 'The light kit on the ceiling fan will not come on, even with new bulbs. We have not run the fan for weeks. I think the light kit is done for.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 7', [0]), p('switch', 2, 1, 'Wall switch', [1], { on: 1 }), p('wire', 3, 1, 'Fan box', [2], { b: 1 }),
        p('switch', 4, 0, 'Fan chain', [3], { on: 0 }), p('load', 5, 0, 'Fan motor', [4]), p('switch', 4, 2, 'Light chain', [3], { on: 1 }),
        p('wire', 5, 2, 'Kit plug', [6]), p('load', 6, 2, 'Light kit', [7])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'Breaker 7 feeds the wall switch by the door, and the switch feeds the fan box in the ceiling. Inside the fan housing the feed splits. One side runs through the fan pull chain to the motor. The other runs through the light pull chain and a plug to the light kit.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 7: protects the living room circuit.', 2: 'Wall switch: the switch by the door, on.',
          3: 'Fan box: the wiring in the ceiling box, above the fan. Buried: testing it costs one extra test.', 4: 'Fan chain: the pull chain switch for the motor, off.', 5: 'Fan motor: turns the blades.',
          6: 'Light chain: the pull chain switch for the light, on.', 7: 'Kit plug: the plug between the housing and the light kit.', 8: 'Light kit: the lights under the fan.' },
        notes: ['Tip: when two things share a feed, turn the other one on. If it works, everything they share is good.',
          'Symptom: the light kit is dark, and nobody has tried the fan. Causes: anything from the breaker to the light kit.'] } },
      { herring: 'Light kit' }),

    // 4. The owner blames the transformer: test the guess first, then walk on to the chime.
    job('el-chime', 'electric', [['Chime', 'dark'], ['Basement light', 'steady']], { title: 'Doorbell is silent',
      story: 'The doorbell chime makes no sound when the button is held down. The basement light next to the transformer works. The transformer must be burned out.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 2', [0]), p('load', 2, 0, 'Basement light', [1]), p('regulator', 2, 1, 'Transformer', [1]),
        p('wire', 3, 1, 'Bell wire', [3]), p('switch', 4, 1, 'Push button', [4], { on: 1 }), p('wire', 5, 1, 'Chime wire', [5]), p('load', 6, 1, 'Chime', [6])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'Breaker 2 feeds the basement light and a small transformer that steps the power down to a low voltage for the bell. The bell wire runs from the transformer to the button at the front door. Held down, the button sends power down the chime wire to the chime. The chime shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 2: protects the basement circuit the transformer is on.', 2: 'Basement light: on the same breaker as the transformer.',
          3: 'Transformer: turns house power into low voltage for the bell.', 4: 'Bell wire: thin wire from the transformer to the front door.',
          5: 'Push button: the doorbell button at the front door, held down.', 6: 'Chime wire: thin wire from the button to the chime.', 7: 'Chime: the chime box in the hall.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Check what it would show before you buy the part.',
          'Symptom: no chime with the button held. Causes: anything from the transformer to the chime.'] } },
      { herring: 'Transformer' }),

    // 5. Every element needs both legs; the clock clears leg A.
    job('el-range', 'electric', [['Oven heat', 'dark'], ['Burner heat', 'dark'], ['Clock', 'steady']], { title: 'Range will not heat',
      story: 'No oven heat and no burner heat, though the clock on the range still runs. My brother says half of a double breaker can quit, so I bet breaker B is finished.',
      parts: [p('supply', 0, 2, 'Panel'), p('fuse', 1, 1, 'Breaker A', [0]), p('fuse', 1, 3, 'Breaker B', [0]), p('wire', 2, 1, 'Cable A', [1], { b: 1 }),
        p('wire', 2, 3, 'Cable B', [2], { b: 1 }), p('wire', 3, 1, 'Outlet A', [3]), p('wire', 3, 3, 'Outlet B', [4]), p('wire', 4, 1, 'Terminal A', [5]), p('wire', 4, 3, 'Terminal B', [6]),
        p('load', 5, 0, 'Clock', [7]), p('and', 5, 2, 'Bake element', [7, 8]), p('and', 5, 4, 'Burner', [7, 8]), p('load', 6, 2, 'Oven heat', [10]), p('load', 6, 4, 'Burner heat', [11])],
      modules: [], fault: [8, 'dead'],
      manual: {
        system: 'House power comes on two live wires, called legs. The range takes both, A and B, through a double breaker. Each leg runs through the cable in the wall to the range outlet, then through the plug and cord to its screw on the terminal block behind the range. The clock runs on leg A and the neutral. Every heating element needs both legs at once.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker A: leg A, one half of the double breaker.', 2: 'Breaker B: leg B, the other half of the double breaker.',
          3: 'Cable A: leg A in the wall cable to the outlet. Buried: testing it costs one extra test.', 4: 'Cable B: leg B in the wall cable to the outlet. Buried: testing it costs one extra test.',
          5: 'Outlet A: the leg A slot of the range outlet, and the plug blade in it.', 6: 'Outlet B: the leg B slot of the range outlet, and the plug blade in it.',
          7: 'Terminal A: the leg A screw on the terminal block, where the cord joins the range.', 8: 'Terminal B: the leg B screw on the terminal block, where the cord joins the range.',
          9: 'Clock: the range clock and oven light, on leg A.', 10: 'Bake element: heats only with both legs live.', 11: 'Burner: heats only with both legs live.',
          12: 'Oven heat: the heat in the oven.', 13: 'Burner heat: the heat at the burners.' },
        notes: ['Tip: a heater that needs two feeds stays cold when either is missing. When every heater is cold, check what they all share.',
          'Symptom table: the clock works, nothing heats. Causes: a leg lost somewhere between the panel and the elements, or the elements themselves.'] } },
      { herring: 'Breaker B' }),

    // 6. The battery backup lifts the computer to normal, so the computer clears nothing before it.
    job('el-ups', 'electric', [['Desk lamp', 'dim'], ['Computer', 'steady'], ['Hall lamp', 'steady']], { title: 'Dim lamp in the office',
      story: 'The desk lamp in the office is dim, even with a new bulb. The computer on the same outlet runs fine and the hall lamp is fine. So it must be the old cord on the desk lamp.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 11', [0]), p('wire', 2, 0, 'Hall outlets', [1]), p('load', 3, 0, 'Hall lamp', [2]),
        p('wire', 2, 2, 'Office run', [1], { b: 1 }), p('wire', 3, 2, 'Office outlet', [4]), p('wire', 4, 1, 'Lamp cord', [5]), p('load', 5, 1, 'Desk lamp', [6]),
        p('buffer', 4, 3, 'Battery backup', [5]), p('load', 5, 3, 'Computer', [8])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'Breaker 11 feeds the hall outlets and, through a run inside the wall, the outlet by the office desk. The desk lamp plugs into that outlet through its cord. The computer plugs into a battery backup on the same outlet. The backup brings low voltage up to normal, so the computer gets normal power even when the outlet does not.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 11: protects the hall and office circuit.', 2: 'Hall outlets: the outlets along the hall.', 3: 'Hall lamp: plugged in along the hall.',
          4: 'Office run: the cable inside the wall to the office. Buried: testing it costs one extra test.', 5: 'Office outlet: the outlet by the desk.',
          6: 'Lamp cord: the desk lamp cord and plug.', 7: 'Desk lamp: the lamp on the desk.', 8: 'Battery backup: the box under the desk, which brings low voltage up to normal.',
          9: 'Computer: plugged into the battery backup.' },
        notes: ['Tip: a backup or a regulator makes everything after it look normal. A good reading there says nothing about its feed.',
          'Symptom table: one lamp dim, a computer on a backup fine. Causes: anything between the breaker and the lamp that the hall lamp does not share.'] } },
      { herring: 'Desk lamp' }),

    // 7. A long feeder with a buried middle: split it.
    job('el-garage', 'electric', [['Shop lights', 'dim'], ['Heater', 'dim'], ['Kitchen light', 'steady']], { title: 'Dim garage workshop',
      story: 'The shop lights in the garage are dim and the heater barely warms. The kitchen light in the house is fine. I think the subpanel is going bad.',
      parts: [p('supply', 0, 1, 'Panel'), p('load', 1, 0, 'Kitchen light', [0]), p('fuse', 1, 1, 'Garage breaker', [0]), p('wire', 2, 1, 'Conduit', [2]),
        p('wire', 3, 1, 'Buried run', [3], { b: 1 }), p('wire', 4, 1, 'Garage riser', [4]), p('wire', 5, 1, 'Subpanel', [5]),
        p('load', 6, 0, 'Shop lights', [6]), p('load', 6, 2, 'Heater', [6])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The house panel feeds the kitchen and, through the garage breaker, the feeder to the garage. The feeder leaves the house in a length of conduit, runs buried across the yard, and comes up into the garage wall. It ends at the subpanel, which feeds the shop lights and the heater. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Kitchen light: on a house circuit.', 2: 'Garage breaker: the double breaker for the feeder.',
          3: 'Conduit: the feeder in its conduit where it leaves the house.', 4: 'Buried run: the feeder under the yard. Buried: testing it costs one extra test.',
          5: 'Garage riser: the feeder where it comes up into the garage.', 6: 'Subpanel: the garage panel, its terminals and its breakers.',
          7: 'Shop lights: the garage ceiling lights.', 8: 'Heater: the garage space heater.' },
        notes: ['Tip: on a long path with nothing to see along it, test near the middle. Each test rules out half of what is left.',
          'Symptom table: everything in the garage runs low, the house is fine. Causes: anything from the garage breaker to the subpanel.'] } },
      { herring: 'Subpanel' }),

    // 8. The working leg clears the utility; everything leg B shares is left.
    job('el-service', 'electric', [['Bedrooms', 'dark'], ['Kitchen', 'steady']], { title: 'Half the house is out',
      story: 'The kitchen has power, but the bedrooms are dark and the central air will not cool. My guess is the AC unit took out the bedrooms.',
      parts: [p('supply', 0, 2, 'Utility'), p('wire', 1, 1, 'Drop A', [0], { b: 1 }), p('wire', 1, 3, 'Drop B', [0], { b: 1 }), p('wire', 2, 1, 'Meter A', [1]),
        p('wire', 2, 3, 'Meter B', [2]), p('fuse', 3, 1, 'Main A', [3]), p('fuse', 3, 3, 'Main B', [4]), p('wire', 4, 1, 'Bus A', [5]), p('wire', 4, 3, 'Bus B', [6]),
        p('load', 5, 0, 'Kitchen', [7]), p('and', 5, 2, 'AC unit', [7, 8]), p('load', 5, 4, 'Bedrooms', [8]), p('load', 6, 2, 'Cool air', [10])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The power company brings two live wires, called legs, and a neutral down the overhead line to the meter. From there each leg goes through its own half of the main breaker to a metal bus bar in the panel. The kitchen circuits sit on leg A and the bedroom circuits on leg B. The central air takes both legs and runs only when both are live.',
        modules: {},
        parts: { 0: 'Utility: the power company supply from the pole.', 1: 'Drop A: leg A of the overhead line from the pole. Hard to reach: testing it costs one extra test.',
          2: 'Drop B: leg B of the overhead line from the pole. Hard to reach: testing it costs one extra test.', 3: 'Meter A: the leg A clip in the meter socket.',
          4: 'Meter B: the leg B clip in the meter socket.', 5: 'Main A: the leg A half of the main breaker.', 6: 'Main B: the leg B half of the main breaker.',
          7: 'Bus A: the leg A bus bar in the panel.', 8: 'Bus B: the leg B bus bar in the panel.', 9: 'Kitchen: the kitchen circuits, on leg A.',
          10: 'AC unit: the central air, on both legs.', 11: 'Bedrooms: the bedroom circuits, on leg B.', 12: 'Cool air: the air from the vents.' },
        notes: ['Tip: when one of two matching paths works, everything they share is good. Look only at the parts the other one has to itself.',
          'Symptom table: half the circuits out and the 240 volt loads off. Causes: anything on one leg, from the pole to the bus.'] } },
      { herring: 'AC unit' }),

    // 9. Read what comes out of the closed transformer box before opening it.
    job('el-yard', 'electric', [['Path lights', 'dark'], ['String lights', 'steady']], { title: 'Path lights are dark',
      story: 'All the path lights along the walk are dark. The string lights on the patio work. I think the timer in the box on the wall has lost its settings.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 14', [0]), p('fuse', 2, 1, 'Patio GFCI', [1]), p('load', 3, 0, 'String lights', [2]),
        p('wire', 3, 1, 'Box cord', [2]), p('switch', 4, 1, 'Timer', [4], { on: 1 }), p('regulator', 5, 1, 'Transformer', [5]),
        p('wire', 6, 1, 'Light cable', [6], { b: 1 }), p('load', 7, 1, 'Path lights', [7])],
      modules: [{ id: 'box', name: 'Transformer box', line: 'The gray box on the house wall with the timer and the transformer. Its output can be checked without opening it.', parts: [5, 6] }],
      fault: [7, 'dead'],
      manual: {
        system: 'Breaker 14 feeds the outdoor outlet by the patio, which has test and reset buttons. The string lights plug into it, and so does the transformer box. Inside the box a timer turns the transformer on at dusk, and the transformer steps the power down to a low voltage. A low voltage cable runs under the mulch along the walk to the path lights.',
        modules: { box: 'Transformer box: the timer and the transformer. Its output terminals can be checked from outside; open it to reach the timer.' },
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 14: protects the outdoor circuit.', 2: 'Patio GFCI: the outdoor outlet with test and reset buttons.',
          3: 'String lights: plugged into the patio outlet.', 4: 'Box cord: the plug and cord from the outlet to the box.', 5: 'Timer: turns the transformer on at dusk, on now.',
          6: 'Transformer: steps house power down to low voltage for the lights.', 7: 'Light cable: the low voltage cable under the mulch along the walk. Buried: testing it costs one extra test.',
          8: 'Path lights: the lights along the walk.' },
        notes: ['Tip: read the box before you open or swap it. If its output is good, so is the box.',
          'Symptom: every path light dark, the patio outlet fine. Causes: the box, its feed, or the cable to the lights.'] } },
      { herring: 'Timer' }),

    // 10. A chain of outlets with a lamp at each end: walk it with the recorder.
    job('el-chain', 'electric', [['Floor lamp', 'flickering'], ['Table lamp', 'steady']], { title: 'Flickering floor lamp',
      story: 'The floor lamp at the far end of the living room flickers, even with new bulbs. The table lamp by the door is steady. Maybe the cord switch on the floor lamp is going.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 9', [0]), p('wire', 2, 1, 'Outlet 1', [1]), p('load', 3, 0, 'Table lamp', [2]),
        p('wire', 3, 1, 'Outlet 2', [2]), p('wire', 4, 1, 'Outlet 3', [4]), p('wire', 5, 1, 'Outlet 4', [5]), p('switch', 6, 1, 'Cord switch', [6], { on: 1 }),
        p('load', 7, 1, 'Floor lamp', [7])],
      modules: [], fault: [5, 'gappy'],
      manual: {
        system: 'Breaker 9 feeds the first outlet by the door. Each outlet passes the power on to the next through wires pushed into holes on its back. The table lamp plugs into the first outlet and the floor lamp into the fourth, through a switch on its cord. Each lamp shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 9: protects the living room circuit.', 2: 'Outlet 1: the outlet by the door, first on the chain.',
          3: 'Table lamp: plugged into outlet 1.', 4: 'Outlet 2: second on the chain.', 5: 'Outlet 3: third on the chain.', 6: 'Outlet 4: the outlet at the far end.',
          7: 'Cord switch: the rocker switch on the floor lamp cord, on.', 8: 'Floor lamp: plugged into outlet 4 through its cord switch.' },
        notes: ['Tip: when the voltage is right and the light still flickers, a quick reading tells you nothing. Watch the power over time, point by point.',
          'Symptom: flicker at the far end of a chain, steady at the start. Causes: anything between the two lamps.'] } },
      { herring: 'Cord switch' }),

    // 11. The level is right everywhere; only watching it says where the ripple starts.
    job('el-dimmer', 'electric', [['Chandelier', 'flickering'], ['Hall light', 'steady']], { title: 'Buzzing chandelier',
      story: 'The chandelier in the dining room flickers and buzzes at every setting. The hall light is steady. The fixture feed up to the chandelier is as old as the house, so I blame that.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 4', [0]), p('load', 2, 0, 'Hall light', [1]), p('wire', 2, 1, 'Switch feed', [1]),
        p('wire', 3, 1, 'Wall dimmer', [3]), p('wire', 4, 1, 'Fixture feed', [4]), p('load', 5, 1, 'Chandelier', [5])],
      modules: [], fault: [4, 'noisy'],
      manual: {
        system: 'Breaker 4 feeds the hall light and the switch box by the dining room door. In the box the dimmer sets the power for the chandelier. The fixture feed runs up to the chandelier. Each light shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 4: protects the hall and dining room circuit.', 2: 'Hall light: on the same breaker.',
          3: 'Switch feed: the cable to the switch box by the door.', 4: 'Wall dimmer: sets the brightness of the chandelier.', 5: 'Fixture feed: the cable from the switch box to the chandelier.',
          6: 'Chandelier: the light over the table.' },
        notes: ['Tip: when the voltage is right and it still flickers, a quick reading tells you nothing. Watch the pattern on each side of each part.',
          'Symptom table: one light flickering, the rest of the breaker steady. Causes: the switch feed, the dimmer, or the fixture feed.'] } },
      { herring: 'Fixture feed' }),

    // 12. The owner blames the dimmer; the dropouts start further along.
    job('el-can', 'electric', [['Sink light', 'flickering'], ['Hall light', 'steady']], { title: 'Can light keeps cycling',
      story: 'The sink light, a can light in the kitchen ceiling, goes off and on by itself. The hall light is steady. We put in a new dimmer last year, so I bet the dimmer does it.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 6', [0]), p('load', 2, 0, 'Hall light', [1]), p('wire', 2, 1, 'Dimmer', [1]),
        p('wire', 3, 1, 'Can feed', [3]), p('wire', 4, 1, 'Junction box', [4]), p('limit', 5, 1, 'Heat cutoff', [5]), p('load', 6, 1, 'Sink light', [6])],
      modules: [], fault: [6, 'trips'],
      manual: {
        system: 'Breaker 6 feeds the hall light and the dimmer for the kitchen can. The dimmer sets the power. The can feed runs across the ceiling to a small junction box on the side of the can over the sink. From there a small heat switch inside the can, the thermal protector, feeds the lamp. When the can gets too hot it cuts the power until the can has cooled.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 6: protects the hall and kitchen lights.', 2: 'Hall light: on the same breaker.',
          3: 'Dimmer: sets the brightness of the kitchen can. Installed last year.', 4: 'Can feed: the cable across the ceiling to the can.',
          5: 'Junction box: the small box on the side of the can, where the feed is joined to the wires of the can.', 6: 'Heat cutoff: the thermal protector inside the can.',
          7: 'Sink light: the can light over the sink.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Find where the dropouts start before you replace anything.',
          'Symptom table: one light going off and on, the others steady. Causes: the dimmer, the feed to the can, the joints at the can, or the protector in the can.'] } },
      { herring: 'Dimmer' }),

    // 13. A comeback: the bulb is the victim. New bulbs die again until the part that holds them is found.
    job('el-porch', 'electric', [['Porch light', 'flickering'], ['Hall light', 'steady']], { title: 'Porch light eats bulbs',
      story: 'The porch light flickers, and it burns out a bulb every few weeks. The hall light on the same breaker is steady. We keep buying new bulbs, so they must be cheap ones.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 7', [0]), p('load', 2, 0, 'Hall light', [1]),
        p('switch', 2, 1, 'Porch switch', [1], { on: 1 }), p('wire', 3, 1, 'Porch feed', [3]),
        p('wire', 4, 1, 'Socket', [4]), p('wire', 5, 1, 'Bulb', [5]), p('load', 6, 1, 'Porch light', [6])],
      modules: [], fault: [5, 'gappy'], kills: [{ p: 6 }],
      manual: {
        system: 'Breaker 7 feeds the hall light and the porch switch by the front door. The switch passes power through the porch feed into the lantern, where the lamp holder carries it into the bulb. Each light shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 7: protects the hall and porch circuit.', 2: 'Hall light: on the same breaker, just inside the door.',
          3: 'Porch switch: the switch by the front door, on.', 4: 'Porch feed: the cable through the wall into the lantern.',
          5: 'Socket: the lamp holder in the lantern.', 6: 'Bulb: the bulb in the lantern, a new one.',
          7: 'Porch light: the light from the lantern.' },
        notes: ['Tip: when a new part fails the same way as the old one, it was a victim. Look at what feeds it.',
          'Symptom: one light flickering and eating bulbs, the rest of the breaker steady. Causes: anything from the porch switch to the bulb.'] } },
      { herring: 'Bulb' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
