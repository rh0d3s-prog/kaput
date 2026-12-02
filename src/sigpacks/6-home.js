/* Signal set: Around the house. Home systems on the signal engine, easiest first: power, heating, water and the home
   network. Each job is { id, skin, says, rig, herring?, scene, move }, as in src/sigpacks/3-garage.js.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'h-sockets': 'An older house where the wiring grew room by room over the years. Two rooms have lost power, at opposite ends of the house. In the basement panel every breaker lever sits in the on position. Out in the garage there is an outlet with test and reset buttons on its face, the kind that is required near water.',
    'h-rads': 'A two-story house with zoned heating: one valve for each floor, each opened by its own thermostat. It is a cold evening, the boiler is firing and the pump hums. Downstairs the radiators are hot to the touch. Upstairs every radiator is cold from top to bottom.',
    'h-surge': 'A house on a hill, fed by city water at high pressure, so a valve near the meter brings the pressure down for the house. For a week every tap has run in surges. The water company says nothing has changed in the street, and the neighbors have no trouble.',
    'h-wifi': 'A family house where the router sits in the living room. Upstairs is reached through a pair of adapters that send the network through the house power wiring to a second access point. It worked well for a year. Last month a new washing machine went in on the same circuit.',
    'h-heater': 'A house at the bottom of a steep hill, where the city water arrives at a strong pressure, so a valve by the meter brings it down for the house. The water heater in the garage has a safety valve on top that opens to let pressure out, with a pipe down to the floor. There is a puddle under that pipe again, a month after the safety valve was replaced. The kitchen cold tap is shut.',
    'h-fridge': 'A kitchen fridge, eight years old, warm inside since yesterday morning. Open the door and the light comes on, and you can hear the small fan behind the back panel turning. The compressor low down at the back makes no sound at all. The parts that start it sit behind a kick panel at floor level, so getting a probe on them means lying on the floor.',
    'h-dryer': 'An electric clothes dryer in a basement laundry. The drum spins and the timer counts down, but the air coming out of the vent is cold. A dryer like this takes two legs of supply from a double breaker: the motor runs on one, and the heater needs both. A small safety part on the heater housing cuts the heat if the vent gets blocked, and the lint screen here is packed solid.',
    'h-garage': 'A detached garage converted into a home office, wired to the house through a cable that runs inside the walls and under the yard. It worked for two years. Last week a fence went in along that side of the yard, with posts driven deep into the ground. In the house, the laptop on Wi-Fi browses happily.'
  };
  var MOVES = { 'h-sockets': 'walk', 'h-rads': 'compare', 'h-surge': 'shape', 'h-wifi': 'shape', 'h-heater': 'upstream', 'h-fridge': 'free', 'h-dryer': 'twoneeds', 'h-garage': 'split' };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'h-sockets': [['Which rooms lost power?', 'The kitchen and the bathroom, at opposite ends of the house.'], ['Did anything trip or click?', 'Not that we heard. Every breaker is still on.']],
    'h-rads': [['When did upstairs go cold?', 'Two days ago, on the first really cold night.'], ['Does the upstairs thermostat call for heat?', 'It is set to warm, and it clicks when I turn it up.']],
    'h-dryer': [['When was the lint screen last cleaned?', 'I am not sure. A few months ago, maybe.'], ['Does it get warm at all?', 'Not even a little. The air is as cold as the room.']],
    'h-surge': [['When did it start?', 'About a week ago, all at once.'], ['Do all the taps do it?', 'Every one we have tried, hot and cold.']],
    'h-wifi': [['When does it drop?', 'Mostly in the evening, when the washing machine runs.'], ['Has anything changed lately?', 'Only the new washing machine, last month.']],
    'h-heater': [['When did the dripping start?', 'Last spring. The plumber fitted a new safety valve, and a month later it dripped again.'], ['Is the pressure strong at the taps?', 'The cold tap nearly knocks the glass out of my hand.']],
    'h-fridge': [['Does it make any noise at all?', 'Only the little fan inside. Nothing at all from down low.'], ['How old is it?', 'Eight years. Never had a problem before.']],
    'h-garage': [['What changed recently?', 'A new fence along the side of the yard, last week.'], ['Does the garage have power?', 'Yes, the lights and the heater out there work fine.']]
  };
  // Planned grade (docs/plan-shops.md section 3).
  var GRADES = { 'h-sockets': 1, 'h-fridge': 2, 'h-rads': 2, 'h-heater': 2, 'h-dryer': 2, 'h-surge': 3, 'h-wifi': 3, 'h-garage': 3 };
  function job(id, skin, says, rig, more) {
    rig.skin = skin; var j = { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'h-sockets': ['How one outlet can protect a whole circuit',
      'The panel feeds each circuit through its own breaker. A GFCI outlet, the kind with test and reset buttons, watches the current going out on the hot wire and coming back on the neutral. If they differ by a few thousandths of an amp, some current is leaking, perhaps through a person, and it cuts the power within a fraction of a second. It protects itself and every outlet wired after it.\n\n' +
      'Here the GFCI outlet in the garage had failed, and the kitchen and bathroom outlets were wired after it, so both rooms went dead while every breaker stayed on. The kettle was fine. An electrician looks for GFCI outlets anywhere on the circuit, often in garages, bathrooms, basements or outside, and presses reset. One that will not reset, or will not pass power, gets replaced.\n\n' +
      'Press the test button on each GFCI monthly. Mains wiring can kill, so turn the breaker off before replacing any outlet.'],
    'h-fridge': ['How a fridge starts its compressor',
      'The cord feeds the fridge. The door switch runs the light. The defrost timer feeds the cooling side: the evaporator fan that moves cold air around the box, and the start relay that gets the compressor going. A compressor motor needs extra help to start, and the start relay gives it that for the first moment, then drops out. A working relay often clicks.\n\n' +
      'The start relay had failed, so the compressor never got its start, while the light and fan worked. The running fan also proved the defrost timer was feeding the cooling side. A technician listens and feels for the relay click, then tests the relay. A failed start relay is a small, cheap part, while a new compressor is the most expensive repair a fridge has.\n\n' +
      'Unplug a fridge before you take off the kick panel. Keep the coils at the bottom or back clean, so the compressor runs cooler and lasts longer.'],
    'h-rads': ['How zoned heating sends heat to one floor',
      'The boiler heats water, and the pump pushes it into the flow main. Each floor has its own zone valve, opened by its own thermostat. When a thermostat calls for heat, its valve motor opens and hot water flows through that floor of radiators and back to the boiler.\n\n' +
      'The upstairs zone valve was stuck closed, so no hot water reached the upstairs radiators. The boiler was fine: the downstairs radiators were hot from the same boiler, pump and main. A heating technician checks whether the upstairs thermostat is calling, whether the valve gets its signal, and whether the valve opens. Many zone valves have a manual lever to open them by hand, which proves the pipe beyond is clear.\n\n' +
      'When one zone is cold and another is warm, the boiler is almost never the problem. Look at what belongs only to the cold zone.'],
    'h-heater': ['Why a water heater relief valve drips',
      'City water arrives at a strong pressure, and the pressure reducing valve by the meter holds the house at a normal level, usually 50 to 60 psi (pounds per square inch). The house main feeds the cold line and the water heater. On top of the heater, the temperature and pressure relief valve opens if the pressure or the temperature inside gets dangerous.\n\n' +
      'The reducing valve had failed high, letting street pressure into the house. The relief valve on the heater did its job, opening over and over, so it dripped and the hot tap sputtered. A new relief valve dripped again because it was right to. A plumber screws a pressure gauge onto an outside tap. Readings above about 80 psi mean the reducing valve needs repair or replacement. A missing or failed expansion tank can cause the same drips, so they check that too.\n\n' +
      'Never cap or plug a relief valve. It is what stops a water heater from bursting.'],
    'h-dryer': ['How an electric dryer heats',
      'An electric dryer in the US takes 240 volts from a double breaker, two 120 volt legs. The drum motor runs on one leg through the door switch. The heating element needs both legs, one through the thermal fuse and one through the heater lead. The thermal fuse is a one-time safety part that blows if the exhaust gets too hot, usually because the airflow is blocked.\n\n' +
      'The lint screen was packed solid, the air could not get out, and the thermal fuse blew to stop a fire. The drum still turned, because the motor does not go through it, but the element got only one leg and stayed cold. A technician unplugs the dryer and tests the fuse and the element for continuity. A blown fuse with a good element means the element is fine, and the vent must be cleared or the new fuse will blow too.\n\n' +
      'Lint is very flammable. Clean the screen every load and the vent duct at least yearly.'],
    'h-surge': ['How a pressure reducing valve smooths the supply',
      'City water on a hill comes in at high pressure. The pressure reducing valve near the meter holds the house at a steady, lower level: a spring and a rubber diaphragm open and close it constantly to match what the house uses. The house main carries that steady pressure to the gauge and to every tap.\n\n' +
      'The reducer had worn and was hunting, opening and closing too far, so the pressure surged. Every outlet saw it, including the gauge, which ruled out the shower mixer: a mixer cannot make the main gauge wobble. Neighbors with steady water cleared the street. A plumber fits a gauge with a maximum needle to an outside tap and watches for swings with every tap shut. Reducing valves often last ten to fifteen years before the diaphragm or seat wears.\n\n' +
      'When every tap in the house misbehaves the same way, look at what they all share before changing any one tap.'],
    'h-wifi': ['How powerline adapters carry a network',
      'The modem brings the internet in, and the router shares it out. Downstairs the laptop joins the router by Wi-Fi. Upstairs, a pair of powerline adapters sends the network as a high frequency signal over the house power wiring, and a second access point turns it back into Wi-Fi.\n\n' +
      'The powerline link was dropping packets. The new washing machine on the same circuit was a likely cause: motors put electrical noise on the wiring, and that noise drowns out the network signal. The link stayed up, so lights looked normal while traffic kept failing. The kitchen laptop cleared the modem and router. A technician checks the link rate in the adapter app with the washer on and off, and tests a second device upstairs, which clears the laptop.\n\n' +
      'Plug powerline adapters straight into a wall outlet, not a power strip or surge protector, which filter out their signal.'],
    'h-garage': ['How a wired link reaches an outbuilding',
      'The router shares the internet. In the house, the laptop uses Wi-Fi. The garage is reached by cable: a patch lead to the wall jack, a run inside the walls and under the yard, the garage jack, and a small switch that serves the garage PC. Each piece must be whole for any data to cross.\n\n' +
      'A fence post had been driven through the buried run, so the cable was cut and nothing reached the garage. A new network card would have changed nothing. The laptop in the house cleared the modem and router. A technician checks the link lights at the garage switch, then plugs a cable tester onto both jacks. Some testers show the distance to the break, which, against the fence line, points straight at a post.\n\n' +
      'Before digging or driving posts in the US, call 811 to have buried lines marked. Run outdoor network cable in conduit, rated for burial.']
  };

  SC.addSet({ id: 'home', area: 'Around the house', title: 'Around the house', blurb: 'Power, heating, water and Wi-Fi at home. The problem shows in one room; the cause is often somewhere else.', jobs: [

    // 1. An outlet with test and reset buttons in the garage protects the outlets after it, in other rooms.
    job('h-sockets', 'electric', [['Kettle', 'dark'], ['Hair dryer', 'dark'], ['Hall lamp', 'steady']], { title: 'Two dead rooms',
      story: 'The kettle will not boil and the hair dryer in the bathroom has stopped too. The hall lamp works, and every breaker in the panel is on.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 0, 'Hall breaker', [0]), p('load', 2, 0, 'Hall lamp', [1]), p('fuse', 1, 1, 'Breaker 3', [0]),
        p('wire', 2, 1, 'GFCI outlet', [3]), p('wire', 3, 1, 'Kitchen run', [4]), p('wire', 3, 2, 'Bath run', [4]), p('load', 4, 1, 'Kettle', [5]), p('load', 4, 2, 'Hair dryer', [6])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The panel feeds each circuit through its own breaker. The hall lamp has a breaker to itself. Breaker 3 feeds the garage outlet first, and the kitchen and bathroom outlets are wired on from it. An outlet with test and reset buttons protects everything wired after it, wherever that is.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Hall breaker: protects the hall lamp circuit.', 2: 'Hall lamp: on its own circuit.', 3: 'Breaker 3: protects the garage, kitchen and bath outlets.',
          4: 'GFCI outlet: the garage outlet with test and reset buttons, wired before the kitchen and bath.', 5: 'Kitchen run: wire from the garage to the kitchen outlets.',
          6: 'Bath run: wire from the garage to the bathroom outlets.', 7: 'Kettle: plugged into a kitchen outlet.', 8: 'Hair dryer: plugged into a bathroom outlet.' },
        notes: ['Tip: when two rooms die together, look for what they share. In old houses that is often a protective outlet in a third room.',
          'Symptom: outlets dead in rooms that share one breaker, breaker on. Check along the circuit from the panel.'] } },
      { herring: 'Kettle' }),

    // 4. Listen first: the fan clears the feed, and a relay that clicks has power. Its feed is behind a kick panel.
    job('h-fridge', 'electric', [['Fridge light', 'steady'], ['Evap fan', 'steady'], ['Compressor', 'dark']], { title: 'Warm fridge, light on',
      story: 'The fridge is warm. The fridge light comes on and the evap fan inside runs, but the compressor is silent. I think the compressor is finished.',
      senses: 1,
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('switch', 2, 0, 'Door switch', [1], { on: 1 }), p('load', 3, 0, 'Fridge light', [2]),
        p('switch', 2, 1, 'Defrost timer', [1], { on: 1 }), p('buffer', 3, 1, 'Start relay', [4], { b: 1 }), p('load', 4, 1, 'Compressor', [5]),
        p('wire', 3, 2, 'Fan lead', [4]), p('load', 4, 2, 'Evap fan', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The outlet feeds the fridge through its cord. The door switch runs the light, and the defrost timer feeds the cooling side: the evaporator fan, and the start relay that switches the compressor on. The relay brings its feed up to full level for the compressor, and clicks as it pulls in. It sits behind the kick panel, so a meter on it costs an extra test, but it can be heard and felt from outside.',
        modules: {},
        parts: { 0: 'Outlet: the kitchen outlet.', 1: 'Cord: outlet to the fridge.', 2: 'Door switch: turns the light on when the door opens.', 3: 'Fridge light: the light inside.',
          4: 'Defrost timer: feeds the cooling side, except during a defrost.', 5: 'Start relay: switches the compressor, and clicks as it pulls in.', 6: 'Compressor: runs the cooling.',
          7: 'Fan lead: defrost timer to the evaporator fan.', 8: 'Evap fan: moves the cold air inside.' },
        notes: ['Tip: read what is free first. The fan shares the timer, so the cord and the timer are cleared without a test.',
          'Tip: listen before you reach for the meter. A relay that clicks has power and is pulling in; one that stays quiet does not.'] } },
      { herring: 'Compressor' }),

    // 2. Downstairs works, so the boiler, the pump and the main are cleared; only the upstairs zone is left.
    job('h-rads', 'plumbing', [['Upstairs', 'dark'], ['Downstairs', 'steady'], ['Pressure', 'steady']], { title: 'Cold upstairs',
      story: 'The radiators upstairs are stone cold, but downstairs is toasty and the pressure gauge looks fine. The boiler must be on its way out.',
      parts: [p('supply', 0, 1, 'Boiler'), p('buffer', 1, 1, 'Pump', [0]), p('meter', 2, 0, 'Pressure', [1]), p('wire', 2, 1, 'Flow main', [1]),
        p('switch', 3, 1, 'Down valve', [3], { on: 1 }), p('load', 4, 1, 'Downstairs', [4]), p('switch', 3, 2, 'Up valve', [3], { on: 1 }), p('wire', 4, 2, 'Up pipe', [6]),
        p('load', 5, 2, 'Upstairs', [7])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The boiler heats the water and the pump pushes it into the flow main. The pressure gauge reads the pump output. From the flow main, each floor has its own zone valve, opened by its own thermostat. Each valve feeds the radiators on its floor.',
        modules: {},
        parts: { 0: 'Boiler: heats the water.', 1: 'Pump: pushes the hot water round.', 2: 'Pressure: gauge on the pump output.', 3: 'Flow main: shared pipe to both zones.',
          4: 'Down valve: zone valve for the ground floor.', 5: 'Downstairs: the ground floor radiators.', 6: 'Up valve: zone valve for the upper floor.',
          7: 'Up pipe: from the upper zone valve to the upstairs radiators.', 8: 'Upstairs: the upper floor radiators.' },
        notes: ['Tip: when one zone works and another does not, everything they share is working. Look only at what the cold zone has to itself.',
          'Symptom table: one zone cold, the other hot. Causes: its zone valve, its thermostat wiring, or its pipe.'] } },
      { herring: 'Boiler' }),

    // 3. The comeback: a new relief valve lifts again, because what pushes it past its setting is upstream.
    job('h-heater', 'plumbing', [['Hot tap', 'flickering']], { title: 'The relief valve drips again',
      story: 'The hot tap sputters and spits. The plumber put a new relief valve on the water heater last month because it was dripping, and now it drips again.',
      parts: [p('supply', 0, 1, 'City main'), p('regulator', 1, 1, 'Reducing valve', [0]), p('wire', 2, 1, 'House main', [1]), p('wire', 3, 0, 'Cold line', [2]),
        p('switch', 4, 0, 'Cold tap', [3], { on: 0 }), p('load', 5, 0, 'Kitchen cold', [4]), p('wire', 3, 2, 'Heater feed', [2]), p('limit', 4, 2, 'Relief valve', [6]),
        p('wire', 5, 2, 'Hot line', [7]), p('load', 6, 2, 'Hot tap', [8])],
      modules: [], fault: [1, 'high'], kills: [{ p: 7 }],
      manual: {
        system: 'City water comes in at a strong pressure, and the reducing valve holds the house at a normal pressure. The house main feeds the cold line to the kitchen and the heater feed to the water heater. The relief valve on the heater passes water on while the pressure is at or below its setting; above it, it lifts and closes over and over. The hot line carries the heater output to the hot tap.',
        modules: {},
        parts: { 0: 'City main: street pressure, often strong.', 1: 'Reducing valve: holds the house at normal pressure from any live city feed.', 2: 'House main: shared pipe to the cold line and the heater.',
          3: 'Cold line: house main to the kitchen.', 4: 'Cold tap: the kitchen cold tap.', 5: 'Kitchen cold: flow at the kitchen spout.', 6: 'Heater feed: house main to the water heater.',
          7: 'Relief valve: the safety valve on the heater, set to lift above normal pressure.', 8: 'Hot line: heater to the hot tap.', 9: 'Hot tap: flow at the hot tap.' },
        notes: ['Tip: when a new part fails the same way as the old one, it may be doing its job. Find what is pushing it past its setting.',
          'Symptom table: a relief valve that keeps lifting. Causes: its own setting, or too much pressure reaching it.'] } },
      { herring: 'Relief valve' }),

    // 5. The heater needs both legs: the drum turning clears one of them.
    job('h-dryer', 'electric', [['Drum motor', 'steady'], ['Hot air', 'dark']], { title: 'Dryer runs cold',
      story: 'The drum motor turns fine but no hot air comes out, and the clothes stay damp. The heating element must have gone.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 0, 'Breaker A', [0]), p('fuse', 1, 2, 'Breaker B', [0]), p('switch', 2, 0, 'Door switch', [1], { on: 1 }),
        p('load', 3, 0, 'Drum motor', [3]), p('fuse', 2, 1, 'Thermal fuse', [1]), p('wire', 2, 2, 'Heater lead', [2]), p('and', 3, 1, 'Element', [5, 6]), p('load', 4, 1, 'Hot air', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The panel feeds the dryer through a double breaker, leg A and leg B. Leg A runs the drum motor through the door switch, and feeds the heating element through the thermal fuse. Leg B feeds the other side of the element through the heater lead. The element heats only when both legs reach it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker A: leg A, one half of the double breaker.', 2: 'Breaker B: leg B, the other half of the double breaker.',
          3: 'Door switch: lets the drum run with the door shut.', 4: 'Drum motor: turns the drum.', 5: 'Thermal fuse: a safety link on the heater housing, between leg A and the element.',
          6: 'Heater lead: leg B to the element.', 7: 'Element: heats only with both legs live.', 8: 'Hot air: the air out of the vent.' },
        notes: ['Tip: a heater that needs two feeds stays cold when either is missing. Check both before you replace the heater.',
          'Symptom: drum turns, no heat. Leg A is live as far as the motor, so check what lies between it and the element, and leg B.'] } },
      { herring: 'Element' }),

    // 6. Every reading is the right amount; only the pattern says where the surging starts.
    job('h-surge', 'plumbing', [['Shower', 'flickering'], ['Kitchen tap', 'flickering'], ['Gauge', 'flickering']], { title: 'Surging taps',
      story: 'The shower surges hot and cold, and the kitchen tap spits too. Even the pressure gauge wobbles. We think the shower mixer is going.',
      parts: [p('supply', 0, 1, 'Mains'), p('regulator', 1, 1, 'Reducer', [0]), p('wire', 2, 1, 'House main', [1]), p('meter', 3, 0, 'Gauge', [2]),
        p('wire', 3, 1, 'Shower line', [2]), p('wire', 3, 2, 'Kitchen line', [2]), p('load', 4, 1, 'Shower', [4]), p('load', 4, 2, 'Kitchen tap', [5])],
      modules: [], fault: [1, 'noisy'],
      manual: {
        system: 'City water comes in at high pressure. The reducer holds the house at a steady, normal pressure and smooths out surges from the street. The house main carries it to the gauge and to the shower and kitchen lines. Every outlet sees what the house main carries.',
        modules: {},
        parts: { 0: 'Mains: city water, high pressure.', 1: 'Reducer: the pressure-reducing valve by the meter.', 2: 'House main: carries the reduced supply through the house.',
          3: 'Gauge: shows the house main.', 4: 'Shower line: house main to the shower.', 5: 'Kitchen line: house main to the kitchen tap.', 6: 'Shower: shows what reaches it.',
          7: 'Kitchen tap: shows what reaches it.' },
        notes: ['Tip: when the amount is right and the flow still surges, a quick reading says nothing. Watch the pattern over time, point by point.',
          'Symptom table: surging at every outlet. Causes: air drawn in at a joint, or a valve that cannot settle.'] } },
      { herring: 'Shower' }),

    // 7. The level is fine everywhere; only a packet capture shows where the loss begins.
    job('h-wifi', 'network', [['Laptop up', 'flickering'], ['Laptop down', 'steady'], ['Router lights', 'steady']], { title: 'Wi-Fi drops upstairs',
      story: 'On the laptop up in the bedroom the Wi-Fi keeps dropping. The laptop down in the kitchen is perfect and the router lights look normal. Maybe that laptop is the problem.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('meter', 2, 0, 'Router lights', [1]), p('wire', 2, 1, 'Down link', [1]),
        p('load', 3, 1, 'Laptop down', [3]), p('wire', 2, 2, 'Powerline', [1]), p('buffer', 3, 2, 'Upstairs AP', [5]), p('wire', 4, 2, 'Up link', [6]),
        p('load', 5, 2, 'Laptop up', [7])],
      modules: [], fault: [5, 'gappy'],
      manual: {
        system: 'The modem brings the internet in and the router shares it out. Downstairs, the laptop joins the router directly. Upstairs, the network travels over the house power wiring to a second access point, which the upstairs laptop joins. A link that loses packets still shows as up.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Router lights: show the router output.', 3: 'Down link: the router Wi-Fi downstairs.',
          4: 'Laptop down: a laptop downstairs.', 5: 'Powerline: carries the network over the house power wiring.', 6: 'Upstairs AP: the second access point upstairs.',
          7: 'Up link: the upstairs Wi-Fi.', 8: 'Laptop up: a laptop upstairs.' },
        notes: ['Tip: a link can be up and still lose packets. A quick check says it is up; only watching the traffic shows the gaps.',
          'Symptom table: drops in one part of the house only. Causes: the link that reaches that part, or the access point there.'] } },
      { herring: 'Laptop up' }),

    // 8. A long wired path with nothing to see along it: test the middle.
    job('h-garage', 'network', [['Garage PC', 'dark'], ['Router lights', 'steady'], ['Laptop', 'steady']], { title: 'Garage office offline',
      story: 'The garage PC has no internet, though the router lights are normal and the laptop in the house works. We think the garage PC needs a new network card.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('meter', 2, 0, 'Router lights', [1]), p('wire', 2, 1, 'Patch lead', [1]),
        p('wire', 3, 1, 'Wall jack', [3]), p('wire', 4, 1, 'In-wall run', [4], { b: 1 }), p('wire', 5, 1, 'Garage jack', [5]), p('buffer', 6, 1, 'Garage switch', [6]),
        p('load', 7, 1, 'Garage PC', [7]), p('wire', 2, 2, 'House Wi-Fi', [1]), p('load', 3, 2, 'Laptop', [9])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The modem brings the internet in and the router shares it out. In the house, the laptop joins the router by Wi-Fi. The garage is reached over a wired path: a patch lead to the wall jack, the run inside the walls and under the yard, the garage jack, then a small switch that serves the garage PC. Each switch restores the level of what it passes.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Router lights: show the router output.', 3: 'Patch lead: router to the wall jack.',
          4: 'Wall jack: the network socket in the house.', 5: 'In-wall run: the cable inside the walls and under the yard. Buried: probing it costs one more.',
          6: 'Garage jack: the network socket in the garage.', 7: 'Garage switch: restores the level for the garage.', 8: 'Garage PC: the office computer.',
          9: 'House Wi-Fi: the router Wi-Fi in the house.', 10: 'Laptop: a laptop in the house.' },
        notes: ['Tip: on a long path with nothing to see in between, test near the middle. Each test clears half of what is left.',
          'Symptom: one wired room offline, everything else fine. Check the path that only that room uses.'] } },
      { herring: 'Garage PC' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
