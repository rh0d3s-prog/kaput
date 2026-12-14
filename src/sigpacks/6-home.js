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
    'h-surge': 'A house in the low part of town, fed by city water at high pressure. In the basement the supply passes the meter, a shutoff, a valve that brings the pressure down for the house, and a softener, in that order. For a week every tap has run unevenly, and the needle on the basement gauge will not hold still. The water company says nothing has changed in the street, and the neighbors have no trouble.',
    'h-wifi': 'A family house where the router sits behind the TV in the living room. Upstairs is reached through a pair of adapters that send the network through the house power wiring to a second access point on a shelf in the hall. The laptop in the bedroom loses its connection many times an hour, while the one in the kitchen never does. The house was built in the 1950s, and most of its wiring is as old as the house.',
    'h-heater': 'A house at the bottom of a steep hill, where the city water arrives at a strong pressure, so a valve by the meter brings it down for the house. The water heater in the garage is eleven years old, with a small tank on the pipe above it. A safety valve on top opens to let pressure out, with a pipe down to the floor. There is a puddle under that pipe again, a month after the safety valve was replaced. The kitchen cold tap is shut.',
    'h-fridge': 'A kitchen fridge, eight years old, warm inside since yesterday morning. Open the door and the light comes on, and you can hear the small fan behind the back panel turning. The compressor low down at the back makes no sound at all. The part that starts it sits behind a kick panel at floor level, so getting a probe on it means lying on the floor.',
    'h-dryer': 'An electric clothes dryer in a basement laundry. The drum spins and the timer counts down, but the air coming out of the vent is cold. A dryer like this takes two legs of supply from a double breaker: the motor runs on one, and the heater needs both. The dryer is nine years old and has never been opened up.',
    'h-garage': 'A detached garage converted into a home office, wired to the house through a cable that runs inside the walls and under the yard. It worked for two years. Last week the office was rearranged, and the desk and the PC moved to the other wall. In the house, the laptop on Wi-Fi browses happily.'
  };
  var MOVES = { 'h-sockets': 'walk', 'h-rads': 'compare', 'h-surge': 'shape', 'h-wifi': 'shape', 'h-heater': 'upstream', 'h-fridge': 'free', 'h-dryer': 'twoneeds', 'h-garage': 'split' };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'h-sockets': [['Which rooms lost power?', 'The kitchen and the bathroom, at opposite ends of the house.'], ['Did anything trip or click?', 'Not that we heard. Every breaker is still on.']],
    'h-rads': [['When did upstairs go cold?', 'Two days ago, on the first really cold night.'], ['Has the heating been worked on?', 'The boiler was serviced in the fall. Nothing else has been touched in years.']],
    'h-dryer': [['Has it done this before?', 'No. It dried fine last week, then the loads started coming out damp.'], ['Does it get warm at all?', 'Not even a little. The air is as cold as the room.']],
    'h-surge': [['When did it start?', 'About a week ago, all at once.'], ['Do all the taps do it?', 'Every one we have tried, hot and cold.'],
      ['Was any work done on the water?', 'The softener was serviced this month, and a plumber had the water off for an hour to fix a toilet.']],
    'h-wifi': [['When does it drop?', 'Mostly in the evening, when everyone is home and the house is busy.'], ['Has anything changed lately?', 'A new washing machine last month, and we tidied up the cables behind the TV.']],
    'h-heater': [['When did the dripping start?', 'Last spring. The plumber installed a new safety valve, and a month later it dripped again.'], ['Is the pressure strong at the taps?', 'I could not say. It is the same as it has always been.']],
    'h-fridge': [['Does it make any noise at all?', 'Only the little fan inside. Nothing at all from down low.'], ['How old is it?', 'Eight years. Never had a problem before.']],
    'h-garage': [['What changed recently?', 'We moved the desk in the garage, and a fence went in along the yard. Both last week.'], ['Does the garage have power?', 'Yes, the lights and the heater out there work fine.']]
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
      'Here the GFCI outlet in the garage had tripped, and the kitchen and bathroom outlets were wired after it, so both rooms went dead while every breaker stayed on. The kettle was fine. An electrician looks for GFCI outlets anywhere on the circuit, often in garages, bathrooms, basements or outside, and presses reset. One that will not reset, or will not pass power, gets replaced.\n\n' +
      'Press the test button on each GFCI monthly. House wiring can kill, so turn the breaker off before replacing any outlet.'],
    'h-fridge': ['How a fridge starts its compressor',
      'The cord feeds the fridge. The door switch runs the light. The defrost timer feeds the cooling side: the freezer fan that moves cold air around the box, and the compressor through its overload protector and start relay. A compressor motor needs extra help to start, and the start relay gives it that for the first moment, then lets go. A working relay often clicks.\n\n' +
      'The start relay had failed, so the compressor never got its start, while the light and fan worked. The running fan also proved the defrost timer was feeding the cooling side, and the overload was passing power. A technician listens for the relay click, then tests the overload and the relay. Both are cheap parts, while a new compressor is the most expensive repair a fridge has.\n\n' +
      'Unplug a fridge before you take off the kick panel. Keep the coils at the bottom or back clean, so the compressor runs cooler and lasts longer.'],
    'h-rads': ['How zoned heating sends heat to one floor',
      'The boiler heats water, and the pump pushes it into the flow main. Each floor has its own zone valve, opened by its own thermostat. When a thermostat calls for heat, its valve motor opens and hot water flows through that floor of radiators and back to the boiler.\n\n' +
      'The upstairs zone valve was stuck closed, so no hot water reached the upstairs radiators. The boiler was fine: the downstairs radiators were hot from the same boiler, pump and main, and the old thermostat was calling as it should. A heating technician checks whether the upstairs thermostat is calling, whether the valve gets its signal, and whether the valve opens. Many zone valves have a manual lever to open them by hand, which proves the pipe beyond is clear.\n\n' +
      'When one zone is cold and another is warm, the boiler is almost never the problem. Look at what belongs only to the cold zone.'],
    'h-heater': ['Why a water heater relief valve drips',
      'City water arrives at a strong pressure, and the pressure reducing valve by the meter holds the house at a normal level, usually 50 to 60 psi. From there the water goes to the cold taps and, past a small expansion tank, to the water heater. The relief valve on top of the heater opens if the pressure or the temperature inside gets dangerous.\n\n' +
      'The reducing valve had failed and let street pressure into the house. The relief valve did its job, opening over and over, so it dripped. A new one dripped again because it was right to, and the heater itself was sound. A plumber screws a pressure gauge onto a tap. Readings above about 80 psi mean the reducing valve needs repair or replacement. An expansion tank full of water or a heater running too hot can cause the same drips, so they check those too.\n\n' +
      'Never cap or plug a relief valve. It is what stops a water heater from bursting.'],
    'h-dryer': ['How an electric dryer heats',
      'An electric dryer in the US takes 240 volts from a double breaker, two 120 volt legs. The drum motor runs on one leg through the door switch. The heating element needs both legs, one through the thermal fuse and one through the heater wire. The thermal fuse is a one-time safety part that blows if the exhaust gets too hot, usually because the airflow is blocked.\n\n' +
      'The lint screen was packed solid, the air could not get out, and the thermal fuse blew to stop a fire. The drum still turned, because the motor does not go through it, but the element got only one leg and stayed cold. A technician unplugs the dryer and tests the fuse and the element for continuity. A blown fuse with a good element means the element is fine, and the vent must be cleared or the new fuse will blow too.\n\n' +
      'Lint is very flammable. Clean the screen every load and the vent duct at least yearly.'],
    'h-surge': ['How a half-shut valve makes every tap spit',
      'City water in the low part of a town comes in at high pressure. It passes the meter and the main shutoff, then the pressure reducing valve, which holds the house at a steady, lower level, then the softener. From there it feeds the gauge and every tap.\n\n' +
      'The main shutoff had not been opened all the way after the toilet repair, and the washer on its stem was loose. In the fast flow through the narrow gap the washer fluttered, so the water came through in bursts. Every outlet saw it, including the gauge, so no single tap was to blame. The reducing valve was the neighbor\'s trouble, not this one: the bursts were already there before it. A plumber watches the flow on each side of each part, and opens every shutoff fully before judging anything after it.\n\n' +
      'When every tap in the house misbehaves the same way, look at what they all share before changing any one tap.'],
    'h-wifi': ['How powerline adapters carry a network',
      'The router shares the internet out. Downstairs the laptop joins it by Wi-Fi. Upstairs, a pair of powerline adapters sends the network as a high frequency signal over the house power wiring, and a second access point turns it back into Wi-Fi.\n\n' +
      'When the cables behind the TV were tidied, the first adapter was moved onto a power strip with a surge filter. The filter takes high frequency noise off the power, and to it the adapter signal is noise too, so the strip kept mangling it. The link stayed up while traffic kept failing. The kitchen laptop showed the modem and router were fine, and the blinking link light put the trouble before the access point. The old house wiring was fine. A technician moves the adapter to a wall outlet and checks the link rate again.\n\n' +
      'Plug powerline adapters straight into a wall outlet, not a power strip or surge protector, which filter out their signal.'],
    'h-garage': ['How a wired link reaches an outbuilding',
      'The router shares the internet. In the house, the laptop uses Wi-Fi. The garage is reached by cable: a patch cable to the wall jack, a run inside the walls and under the yard, the garage jack, and a small switch that serves the garage PC. Each piece must be whole for any data to cross.\n\n' +
      'A fence post had been driven through the yard cable, so it was cut and nothing reached the garage. A new network card would have changed nothing. The laptop in the house showed the modem and router were fine. A technician checks the link lights at the garage switch, then plugs a cable tester onto both jacks. Some testers show how far away the break is, and here that leads straight to a fence post.\n\n' +
      'Before digging or driving posts in the US, call 811 to have buried lines marked. Run outdoor network cable in conduit, rated for burial.']
  };

  SC.addSet({ id: 'home', area: 'Around the house', title: 'Around the house', blurb: 'Power, heating, water and Wi-Fi at home. The problem shows in one room; the cause is often somewhere else.', jobs: [

    // 1. An outlet with test and reset buttons in the garage protects the outlets after it, in other rooms.
    job('h-sockets', 'electric', [['Kettle', 'dark'], ['Hair dryer', 'dark'], ['Hall lamp', 'steady']], { title: 'Two rooms without power',
      story: 'The kettle will not boil and the hair dryer in the bathroom has stopped too. The hall lamp works, and every breaker in the panel is on. I think breaker 3 has gone bad inside.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 0, 'Hall breaker', [0]), p('load', 2, 0, 'Hall lamp', [1]), p('fuse', 1, 1, 'Breaker 3', [0]),
        p('wire', 2, 1, 'GFCI outlet', [3]), p('wire', 3, 1, 'Kitchen run', [4]), p('wire', 3, 2, 'Bath run', [4]), p('load', 4, 1, 'Kettle', [5]), p('load', 4, 2, 'Hair dryer', [6])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The panel feeds each circuit through its own breaker. The hall lamp has a breaker to itself. Breaker 3 feeds the garage outlet first, and the kitchen and bathroom outlets are wired on from it. An outlet with test and reset buttons protects everything wired after it, wherever that is.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Hall breaker: protects the hall lamp circuit.', 2: 'Hall lamp: on its own circuit.', 3: 'Breaker 3: protects the garage, kitchen and bath outlets.',
          4: 'GFCI outlet: the garage outlet with test and reset buttons, wired before the kitchen and bath.', 5: 'Kitchen run: wire from the garage to the kitchen outlets.',
          6: 'Bath run: wire from the garage to the bathroom outlets.', 7: 'Kettle: plugged into a kitchen outlet.', 8: 'Hair dryer: plugged into a bathroom outlet.' },
        notes: ['Tip: when two rooms go out together, look for what they share. It may sit in a third room.',
          'Symptom: dead outlets in rooms that share one breaker, and the breaker is on. Check along the circuit from the panel.'] } },
      { herring: 'Kettle' }),

    // 4. Listen first: the fan clears the feed, and a relay that clicks has power. Its feed is behind a kick panel.
    job('h-fridge', 'electric', [['Fridge light', 'steady'], ['Freezer fan', 'steady'], ['Compressor', 'dark']], { title: 'Warm fridge, light on',
      story: 'The fridge is warm. The fridge light comes on and the freezer fan inside runs, but the compressor is silent. I think the compressor is finished.',
      senses: 1,
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('switch', 2, 0, 'Door switch', [1], { on: 1 }), p('load', 3, 0, 'Fridge light', [2]),
        p('switch', 2, 1, 'Defrost timer', [1], { on: 1 }), p('limit', 3, 1, 'Overload switch', [4]), p('buffer', 4, 1, 'Start relay', [5], { b: 1 }), p('load', 5, 1, 'Compressor', [6]),
        p('wire', 3, 2, 'Fan wire', [4]), p('load', 4, 2, 'Freezer fan', [8])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The outlet feeds the fridge through its cord. The door switch runs the light, and the defrost timer feeds the cooling side: the freezer fan, and the compressor circuit. That circuit runs through an overload protector clipped to the compressor, then the start relay, which clicks as it switches on. The relay sits behind the kick panel, so a meter on it costs an extra test, but it can be heard from outside.',
        modules: {},
        parts: { 0: 'Outlet: the kitchen outlet.', 1: 'Cord: outlet to the fridge.', 2: 'Door switch: turns the light on when the door opens.', 3: 'Fridge light: the light inside.',
          4: 'Defrost timer: feeds the cooling side, except during a defrost.', 5: 'Overload switch: the protector clipped to the compressor, ahead of the relay. It cuts the power if the compressor draws too much or runs too hot.',
          6: 'Start relay: starts the compressor, and clicks as it switches on. Behind the kick panel: testing it costs one extra test.', 7: 'Compressor: runs the cooling.',
          8: 'Fan wire: defrost timer to the freezer fan.', 9: 'Freezer fan: moves the cold air inside.' },
        notes: ['Tip: look before you test. If one part runs, everything it shares with the one that does not is good.',
          'Tip: listen before you reach for the meter. Some parts can be heard working from outside the cabinet.'] } },
      { herring: 'Compressor' }),

    // 2. Downstairs works, so the boiler, the pump and the main are fine; only the upstairs zone is left.
    job('h-rads', 'plumbing', [['Upstairs', 'dark'], ['Downstairs', 'steady'], ['Pressure', 'steady']], { title: 'Cold upstairs',
      story: 'The radiators upstairs are stone cold, but downstairs is toasty and the pressure gauge looks fine. The upper thermostat is the old dial kind, so I think it has quit.',
      parts: [p('supply', 0, 2, 'Boiler'), p('buffer', 1, 2, 'Pump', [0]), p('wire', 2, 2, 'Flow main', [1]), p('meter', 3, 2, 'Pressure', [2]),
        p('supply', 0, 0, 'Transformer'), p('switch', 2, 0, 'Lower thermostat', [4], { on: 1 }), p('switch', 2, 4, 'Upper thermostat', [4], { on: 1 }),
        p('and', 3, 1, 'Downstairs valve', [2, 5]), p('load', 4, 1, 'Downstairs', [7]),
        p('and', 3, 3, 'Upstairs valve', [2, 6]), p('wire', 4, 3, 'Upstairs pipe', [9]), p('load', 5, 3, 'Upstairs', [10])],
      modules: [], fault: [9, 'dead'],
      manual: {
        system: 'The boiler heats the water and the pump pushes it into the flow main, where the pressure gauge sits. From the flow main, each floor has its own zone valve. A small transformer powers both thermostats, and a valve opens only while its own thermostat calls for heat. Each valve feeds the radiators on its floor.',
        modules: {},
        parts: { 0: 'Boiler: heats the water.', 1: 'Pump: pushes the hot water round.', 2: 'Flow main: shared pipe to both zones.', 3: 'Pressure: gauge on the flow main.',
          4: 'Transformer: control power for both thermostats.', 5: 'Lower thermostat: calls for heat on the ground floor, calling now.', 6: 'Upper thermostat: calls for heat on the upper floor, calling now.',
          7: 'Downstairs valve: zone valve for the ground floor. Needs hot water and a call from its thermostat.', 8: 'Downstairs: the ground floor radiators.',
          9: 'Upstairs valve: zone valve for the upper floor. Needs hot water and a call from its thermostat.',
          10: 'Upstairs pipe: from the upper zone valve to the upstairs radiators.', 11: 'Upstairs: the upper floor radiators.' },
        notes: ['Tip: when one zone works and another does not, everything they share is working. Look only at what the cold zone has to itself.',
          'Symptom table: one zone cold, the other hot. Causes: its thermostat, its zone valve, its pipe, or its radiators.'] } },
      { herring: 'Upper thermostat' }),

    // 3. The comeback: a new relief valve lifts again, because what pushes it past its setting is upstream.
    job('h-heater', 'plumbing', [['Hot tap', 'flickering']], { title: 'The relief valve drips again',
      story: 'The hot tap sputters and spits. A new relief valve went on last month because the old one dripped, and now it drips again. I think the water heater is on its way out.',
      parts: [p('supply', 0, 1, 'City main'), p('regulator', 1, 1, 'Reducing valve', [0]), p('wire', 2, 0, 'Cold line', [1]),
        p('switch', 3, 0, 'Cold tap', [2], { on: 0 }), p('load', 4, 0, 'Cold water', [3]), p('wire', 2, 1, 'Expansion tank', [1]), p('wire', 3, 1, 'Water heater', [5]),
        p('limit', 4, 1, 'Relief valve', [6]), p('wire', 5, 1, 'Hot line', [7]), p('load', 6, 1, 'Hot tap', [8])],
      modules: [], fault: [1, 'high'], kills: [{ p: 7 }],
      manual: {
        system: 'City water comes in at a strong pressure, and the reducing valve holds the house at a normal pressure. From there one pipe runs to the kitchen cold tap and one to the water heater, past a small expansion tank that gives the water room to swell as it heats. The relief valve on the heater passes water on while the pressure is at or below its setting; above it, it lifts open and shuts again, over and over. The hot line carries the heater output to the hot tap.',
        modules: {},
        parts: { 0: 'City main: street pressure, often strong.', 1: 'Reducing valve: holds the house at normal pressure, whatever the city sends.',
          2: 'Cold line: from the reducing valve to the kitchen.', 3: 'Cold tap: the kitchen cold tap.', 4: 'Cold water: flow at the kitchen spout.',
          5: 'Expansion tank: the small tank on the cold pipe into the heater. It gives the water room to swell as it heats.', 6: 'Water heater: the tank and its thermostat.',
          7: 'Relief valve: the safety valve on the heater, set to lift open above normal pressure.', 8: 'Hot line: heater to the hot tap.', 9: 'Hot tap: flow at the hot tap.' },
        notes: ['Tip: when a new part fails the same way as the old one, it may be doing its job. Find what is pushing it past its setting.',
          'Symptom table: a relief valve that keeps opening. Causes: its own setting, or too much pressure reaching it from the street, the expansion tank or the heater.'] } },
      { herring: 'Water heater' }),

    // 5. The heater needs both legs: the drum turning clears one of them.
    job('h-dryer', 'electric', [['Drum motor', 'steady'], ['Hot air', 'dark']], { title: 'Dryer runs cold',
      story: 'The drum motor runs and the drum turns, but no hot air comes out, and the clothes stay damp. The heating element must have gone.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 0, 'Breaker A', [0]), p('fuse', 1, 2, 'Breaker B', [0]), p('switch', 2, 0, 'Door switch', [1], { on: 1 }),
        p('load', 3, 0, 'Drum motor', [3]), p('fuse', 2, 1, 'Thermal fuse', [1]), p('wire', 2, 2, 'Heater wire', [2]), p('and', 3, 1, 'Element', [5, 6]), p('load', 4, 1, 'Hot air', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The panel feeds the dryer through a double breaker, leg A and leg B. Leg A runs the drum motor through the door switch, and feeds the heating element through the thermal fuse. Leg B feeds the other side of the element through the heater wire. The element heats only when both legs reach it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker A: leg A, one half of the double breaker.', 2: 'Breaker B: leg B, the other half of the double breaker.',
          3: 'Door switch: lets the drum run with the door shut.', 4: 'Drum motor: turns the drum.', 5: 'Thermal fuse: a safety link on the heater housing, between leg A and the element.',
          6: 'Heater wire: leg B to the element.', 7: 'Element: heats only with both legs live.', 8: 'Hot air: the air out of the vent.' },
        notes: ['Tip: a heater that needs two feeds stays cold when either is missing. Check both before you replace the heater.',
          'Symptom table: drum turns, no heat. Causes: either leg lost on its way to the element, or the element itself.'] } },
      { herring: 'Element' }),

    // 6. Every reading is the right amount; only the pattern says where the surging starts.
    job('h-surge', 'plumbing', [['Shower', 'flickering'], ['Kitchen tap', 'flickering'], ['Gauge', 'flickering']], { title: 'Surging taps',
      story: 'The shower surges and the kitchen tap spits too. Even the pressure gauge wobbles. A neighbor had this and it was the reducing valve, so I think ours is going.',
      parts: [p('supply', 0, 1, 'City main'), p('wire', 1, 1, 'Water meter', [0]), p('wire', 2, 1, 'Main shutoff', [1]), p('regulator', 3, 1, 'Reducing valve', [2]),
        p('wire', 4, 1, 'Softener', [3]), p('meter', 5, 0, 'Gauge', [4]), p('wire', 5, 1, 'Shower line', [4]), p('wire', 5, 2, 'Kitchen line', [4]),
        p('load', 6, 1, 'Shower', [6]), p('load', 6, 2, 'Kitchen tap', [7])],
      modules: [], fault: [2, 'gappy'],
      manual: {
        system: 'City water comes in at high pressure through the meter and a shutoff valve. The reducing valve then holds the house at a normal pressure. It can smooth out waves in the flow, but it cannot fill gaps. After it the softener treats the water. From the softener the gauge and the shower and kitchen lines are fed, so every outlet sees what the softener passes on.',
        modules: {},
        parts: { 0: 'City main: city water, high pressure.', 1: 'Water meter: the meter where the supply comes into the basement.', 2: 'Main shutoff: the valve that turns off the whole house.',
          3: 'Reducing valve: the pressure reducing valve after the shutoff.', 4: 'Softener: the water softener, after the reducing valve.',
          5: 'Gauge: shows the pressure after the softener.', 6: 'Shower line: softener to the shower.', 7: 'Kitchen line: softener to the kitchen tap.', 8: 'Shower: shows what reaches it.',
          9: 'Kitchen tap: shows what reaches it.' },
        notes: ['Tip: when the amount is right and the flow is still unsteady, a quick reading tells you nothing. Watch the pattern over time, point by point.',
          'Symptom table: unsteady flow at every outlet. Causes: anything that every outlet shares.'] } },
      { herring: 'Reducing valve' }),

    // 7. The level is fine everywhere; only a packet capture shows where the loss begins.
    job('h-wifi', 'network', [['Bedroom laptop', 'flickering'], ['Link light', 'flickering'], ['Kitchen laptop', 'steady'], ['Router lights', 'steady']], { title: 'Wi-Fi drops upstairs',
      story: 'The bedroom laptop keeps dropping off the Wi-Fi and the link light upstairs blinks. The kitchen laptop is perfect and the router lights look normal. I think the old house wiring is the trouble.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('meter', 2, 0, 'Router lights', [1]), p('wire', 2, 2, 'Kitchen Wi-Fi', [1]),
        p('load', 3, 2, 'Kitchen laptop', [3]), p('wire', 2, 1, 'Router adapter', [1]), p('filter', 3, 1, 'Power strip', [5]), p('wire', 4, 1, 'House wiring', [6]),
        p('wire', 5, 1, 'Hall adapter', [7]), p('meter', 6, 0, 'Link light', [8]), p('buffer', 6, 1, 'Access point', [8]), p('load', 7, 1, 'Bedroom laptop', [10])],
      modules: [], fault: [6, 'noisy'],
      manual: {
        system: 'The modem brings the internet in and the router shares it out. Downstairs, the kitchen laptop joins the router directly. Upstairs, an adapter by the router puts the network onto the house power wiring, and a second adapter in the hall takes it off again for the access point, which the bedroom laptop joins. The first adapter reaches the wiring through the outlets behind the TV, where a surge filter smooths out any jitter that comes in. A link that loses packets still shows as up.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Router lights: show the router output.', 3: 'Kitchen Wi-Fi: the router Wi-Fi downstairs.',
          4: 'Kitchen laptop: a laptop downstairs.', 5: 'Router adapter: the powerline adapter cabled to the router.',
          6: 'Power strip: the strip of outlets behind the TV, with a surge filter. The router adapter is plugged into it.', 7: 'House wiring: the power wiring between the living room and the upstairs hall.',
          8: 'Hall adapter: the powerline adapter in the upstairs hall.', 9: 'Link light: the light on the hall adapter. It shows what the adapter passes on.',
          10: 'Access point: the second access point, cabled to the hall adapter.', 11: 'Bedroom laptop: a laptop upstairs.' },
        notes: ['Tip: a link can be up and still lose packets. A quick check says it is up; only watching the traffic shows the gaps.',
          'Symptom table: drops in one part of the house only. Causes: anything on the way to that part that the working part does not share.'] } },
      { herring: 'House wiring' }),

    // 8. A long wired path with nothing to see along it: test the middle.
    job('h-garage', 'network', [['Garage PC', 'dark'], ['Router lights', 'steady'], ['Laptop', 'steady']], { title: 'Garage office offline',
      story: 'The garage PC has no internet, though the router lights are normal and the laptop in the house works. We think the garage PC needs a new network card.',
      parts: [p('supply', 0, 1, 'Modem'), p('buffer', 1, 1, 'Router', [0]), p('meter', 2, 0, 'Router lights', [1]), p('wire', 2, 1, 'Patch cable', [1]),
        p('wire', 3, 1, 'Wall jack', [3]), p('wire', 4, 1, 'Yard cable', [4], { b: 1 }), p('wire', 5, 1, 'Garage jack', [5]), p('buffer', 6, 1, 'Network switch', [6]),
        p('load', 7, 1, 'Garage PC', [7]), p('wire', 2, 2, 'House Wi-Fi', [1]), p('load', 3, 2, 'Laptop', [9])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The modem brings the internet in and the router shares it out. In the house, the laptop joins the router by Wi-Fi. The garage is reached over a wired path: a patch cable to the wall jack, the run inside the walls and under the yard, the garage jack, then a small switch that serves the garage PC. A switch sends everything on at full strength.',
        modules: {},
        parts: { 0: 'Modem: the internet connection.', 1: 'Router: shares the connection.', 2: 'Router lights: show the router output.', 3: 'Patch cable: router to the wall jack.',
          4: 'Wall jack: the network socket in the house.', 5: 'Yard cable: the cable inside the walls and under the yard. Buried: testing it costs one extra test.',
          6: 'Garage jack: the network socket in the garage.', 7: 'Network switch: the small box in the garage that the PC plugs into.', 8: 'Garage PC: the office computer.',
          9: 'House Wi-Fi: the router Wi-Fi in the house.', 10: 'Laptop: a laptop in the house.' },
        notes: ['Tip: on a long path with nothing to see in between, test near the middle. Each test rules out half of what is left.',
          'Symptom: one wired room offline, everything else fine. Check the path that only that room uses.'] } },
      { herring: 'Garage PC' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
