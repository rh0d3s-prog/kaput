/* Signal set: Heating and cooling (docs/plan-shops.md, Wave B rank 5; design sheet docs/shops/hvac.md).
   Furnaces, air conditioners, a heat pump, thermostats and their wiring, ducts and zones, on the hvac skin.
   Easiest first. Each job is { id, skin, says, rig, herring?, scene, move, grade, questions?, how }, as in
   src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee to 4 Senior), to be checked against real players.
   how is the how-it-works card shown in the Field manual after the job is solved (src/ext/framing.js). The set joins
   the hvac shop by its own shop field (src/ext/shell.js SHELL_SHOPS).
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'hv-float': 'A two-story house in July, with the air handler and the furnace up in the attic. The thermostat calls for cooling, and air comes out of every vent, but it is no cooler than the room. Out back, the condenser sits silent. A small plastic drain pipe from the air handler comes out of the wall above the back door.',
    'hv-contactor': 'A ranch house in late August. The owner set the thermostat to off before bed, yet the outdoor unit kept humming all night while the indoor blower stayed silent. By morning the big copper line at the outdoor unit was white with frost. The thermostat is a plain model with a system switch and a fan switch, and the outdoor unit has a small delay board on its control wiring.',
    'hv-door': 'A furnace closet off the hallway of a split-level house, on a cold November morning. The thermostat screen went blank overnight and nothing runs. The owner was busy with fall chores around the house yesterday and did not look at the thermostat until this morning. The light in the closet works, and it is on the same breaker as the furnace.',
    'hv-cap': 'A townhouse at the end of a row of identical units, in the middle of a heat wave. The fan on top of the outdoor unit spins, but the house will not cool, and every few minutes a loud hum comes from the cabinet for a few seconds. The outdoor unit is fifteen years old and sits in full afternoon sun. A neighbor had a whole new outdoor unit put in last summer.',
    'hv-pressure': 'A basement furnace in a 1990s colonial, on the first cold night of the year. When the thermostat calls, the small draft fan on the side of the furnace starts and runs, but the burners never light and no heat comes up. After a minute or two it all stops, then tries again. Another company quoted a new control board last month, and the owner says the igniter has been replaced twice already.',
    'hv-booster': 'A long ranch house with the furnace at one end and the ducts in the crawl space. Two years ago the owners had a small booster fan put in the duct to the main bedroom, which was always chilly. Now that room is the most comfortable in the house. This winter the living room and the hall get very little air. The filter was changed at Thanksgiving.',
    'hv-lineset': 'A split-level house with the outdoor unit on a pad behind the garage. Since the spring the air from the vents has been cool but never cold, and the system runs all afternoon. The copper lines run from the outdoor unit up through the garage wall and across the attic to the air handler. Last fall a handyman moved the outdoor unit three feet to make room for a patio.',
    'hv-zone': 'A two-story house with one furnace and two zones, each with its own thermostat. A zone panel by the furnace has a relay for each zone, and each relay opens a motorized damper in that zone\'s duct. Since last week the downstairs has been warm, but no air comes from the upstairs vents at all, even with the upstairs thermostat turned up. The installer\'s sticker on the zone panel is nine years old.',
    'hv-chafe': 'A finished basement with the furnace in a small utility room. For a week the thermostat screen upstairs has looked faint, though the furnace still lights and the blower runs. A whole house humidifier and a UV lamp were added to the ductwork in the fall, each wired to the furnace control board. Neither one is running right now, and the owner is sure the thermostat is on its way out.',
    'hv-motor': 'A brick ranch in a hot, humid town. In May a technician replaced the fan motor on the outdoor unit after it began turning slowly and running hot. By August the fan is turning slowly again and the top of the unit feels hot, though the house still cools. The outdoor unit is eleven years old and has had no other work.',
    'hv-heatpump': 'A heat pump on a slab beside a newer house, with an air handler in the hall closet and electric heat strips inside it for backup. During a week of cold, damp weather the house will not get warm, though the system runs without a break. The thermostat has an emergency heat setting that turns the heat pump off and runs the strips alone. The owner changes the filter every month.',
    'hv-flame': 'A furnace in the crawl space under an older bungalow. On a heat call the inducer starts, the burners light with a soft whoosh, and a few seconds later the flames go out. The furnace tries again, three times, and then rests for an hour before it tries once more. Last winter a technician replaced the gas valve, and the owner thinks the new one is already acting up.'
  };
  var MOVES = { 'hv-float': 'free', 'hv-contactor': 'walk', 'hv-door': 'guess', 'hv-cap': 'twoneeds', 'hv-pressure': 'ports', 'hv-booster': 'hidden',
    'hv-lineset': 'split', 'hv-zone': 'compare', 'hv-chafe': 'neighbor', 'hv-motor': 'upstream', 'hv-heatpump': 'flip', 'hv-flame': 'shape' };
  var GRADES = { 'hv-float': 1, 'hv-contactor': 2, 'hv-door': 2, 'hv-cap': 2, 'hv-pressure': 2, 'hv-booster': 3, 'hv-lineset': 3, 'hv-zone': 3,
    'hv-chafe': 3, 'hv-motor': 4, 'hv-heatpump': 4, 'hv-flame': 4 };
  // The work order: questions the homeowner can be asked, and what they answer.
  var QUESTIONS = {
    'hv-float': [['Has anyone worked on the system lately?', 'Nobody has touched it since the spring tune-up.'], ['Is there water anywhere?', 'Not that I have seen. I have not been up in the attic.']],
    'hv-contactor': [['When did it start?', 'Last night, after a thunderstorm went through.'], ['Does the outdoor unit ever stop?', 'Only when I pulled the disconnect outside.'], ['How old is the outdoor unit?', 'About twelve years.']],
    'hv-door': [['When did it go blank?', 'Some time last night. It was fine at dinner.'], ['Has anyone worked on the furnace?', 'Only me. I changed the filter yesterday.']],
    'hv-cap': [['How long has it hummed?', 'Since yesterday afternoon, the hottest day so far.'], ['When was the unit serviced?', 'Not for three or four years.']],
    'hv-pressure': [['Does it try more than once?', 'It tries three times, then a light on the board blinks.'], ['When was the furnace serviced?', 'Not since we moved in, four years ago.']],
    'hv-booster': [['When did it start?', 'Little by little, over the last year or two.'], ['What upkeep does the system get?', 'We change the filter. Nobody has done anything else to it.']],
    'hv-lineset': [['When did it start?', 'Some time after the unit was moved, I think. It was mild then.'], ['Did anyone add refrigerant?', 'The handyman topped it up when he moved the unit.']],
    'hv-zone': [['Has anything changed?', 'Nothing that I know of. It just stopped one day.'], ['Is the upstairs ever warm?', 'Only what drifts up the stairs.']],
    'hv-chafe': [['When did the screen go faint?', 'About a week ago. I did not see it happen.'], ['Who wired the add-ons?', 'The same crew put in both last October.']],
    'hv-motor': [['What did the last technician replace?', 'Only the fan motor, in May.'], ['Is the fan noisy?', 'No. It just turns slowly, and the top of the unit gets hot.']],
    'hv-heatpump': [['Where does the outdoor unit sit?', 'By the back fence, under a big cottonwood.'], ['Have you tried emergency heat?', 'No. The installer said it costs a lot to run.']],
    'hv-flame': [['How long do the flames stay lit?', 'About five seconds, then they go out.'], ['What did the technician do last winter?', 'He changed the valve and left. He was here half an hour.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'hv-float': ['How a condensate safety switch works',
      'An air conditioner pulls water out of the air at the indoor coil. The water drips into a pan and runs out a drain line. If the line plugs with algae or dirt, the water rises in the pan, and a float switch in the pan opens the cooling call before the pan can overflow into the ceiling.\n\n' +
      'The blower still ran because the fan call does not pass the float switch. The meter found the cooling call reaching the switch and nothing leaving it, so the condenser never got its call. A technician clears the drain line, often with a wet vacuum at the outside end, flushes it, and checks that the switch closes again once the pan is empty. The condenser was fine.\n\n' +
      'A cup of diluted vinegar poured into the drain line a few times a summer helps keep algae down.'],
    'hv-contactor': ['Why an outdoor unit runs with the thermostat off',
      'The contactor is a heavy relay in the outdoor unit. When the thermostat calls for cooling, 24 volts reaches its coil, the coil pulls the contacts closed, and line power runs the compressor and the fan. When the call ends, a spring opens the contacts.\n\n' +
      'Here the meter found no call at all on the wire into the contactor, yet the unit ran. Its contacts had welded together. Every start draws a small arc across them, and over the years they pit and can fuse shut, often after a power surge. With the blower off, the indoor coil had no warm air across it and froze. A technician turns off the disconnect, replaces the contactor, and lets the coil thaw before running the system again.\n\n' +
      'A unit that will not stop can freeze its coil and harm the compressor. Turn it off at the outdoor disconnect until it is repaired.'],
    'hv-door': ['Why a furnace has a door switch',
      'The blower compartment has a push switch under its front panel. With the panel off, the switch opens and cuts house power to the furnace, so nobody reaches into a spinning blower. It also cuts the transformer, and with it the 24 volts that a thermostat with a common wire uses to run its screen.\n\n' +
      'The closet light showed that the breaker was on. The meter found house power reaching the switch and none leaving it. The panel had gone back on a little crooked after the filter change, so the switch button was not pressed in. A technician reseats the panel first, and only then checks the switch with a meter. A new thermostat would have stayed blank.\n\n' +
      'Never tape a door switch closed. It is there to keep hands away from the blower and the wiring.'],
    'hv-cap': ['Why a compressor needs its capacitor',
      'Most home air conditioner compressors are single phase motors. A run capacitor feeds the start winding a shifted current, which is what makes the motor turn and keeps it running well. Without it, the compressor gets power but cannot turn: it hums, heats up, and its internal overload cuts it off, then it tries again.\n\n' +
      'The fan ran, so the disconnect and the contactor were fine. Of the two things the compressor needs, the meter found line power on its wire and nothing from the capacitor. Capacitors dry out with heat and age, and a bulging top is a common sign. A technician discharges it and measures its microfarads against the label. It costs a small fraction of a compressor.\n\n' +
      'A capacitor holds a charge after the power is off. Discharge it with an insulated tool before touching the terminals.'],
    'hv-pressure': ['How a furnace proves its draft',
      'Before a furnace lights, it proves that the flue gases have somewhere to go. The inducer fan pulls air through the heat exchanger and up the vent. A pressure switch, joined to the inducer by a small hose, feels that suction. Only when the switch closes does the board heat the igniter and open the gas valve.\n\n' +
      'The inducer ran, so the board\'s first relay worked. The meter found the call going into the switch and nothing coming out, so the igniter never got power, and a new board or igniter would not have helped. The hose and the port it fits on often clog with water or rust, so a technician checks those and the vent first, then tests the switch and replaces it.\n\n' +
      'The blinking light on the board is a fault code. The chart inside the furnace door says what it means.'],
    'hv-booster': ['Why a booster fan can hide a restriction',
      'A forced air system has one blower pushing air through the filter and the indoor coil into a trunk, and branch ducts carry it to each room. An inline booster fan in one branch pulls extra air into that room. It helps a long run, but it also makes that room feel fine when the whole system is starved of air.\n\n' +
      'The bedroom was fine only because of its booster, so it said nothing about the air before it. The airflow read full at the blower and after the filter, and it dropped across the coil. Dust that slips past a filter mats on the damp coil fins over the years, and a new filter does not touch it. A technician measures the air pressure on each side of the coil, then cleans it. The living room duct was fine.\n\n' +
      'A filter that fits its slot with no gaps around it keeps the coil clean far longer.'],
    'hv-lineset': ['How a restriction starves the indoor coil',
      'Refrigerant leaves the outdoor coil as a warm liquid and travels to the indoor coil, where it boils and soaks up heat from the air. On the way it passes a filter drier, a canister that catches moisture and grit. If the drier fills up, less liquid gets through and the indoor coil goes hungry: the air comes out cool but never cold.\n\n' +
      'The gauges split the path. The liquid line read normally through the wall and the attic, and the cooling dropped across the drier. When the unit was moved, the system was opened, and moist air and dirt got in for the drier to catch. A technician feels for a temperature drop across the drier or frost at its outlet. Then they take the refrigerant out, replace the drier, pump the lines down and weigh the refrigerant back in.\n\n' +
      'Any time a system is opened, it needs a new drier and a proper vacuum.'],
    'hv-zone': ['How zone dampers share one furnace',
      'A zoned system runs one furnace for several areas. Each zone has its own thermostat, and a zone panel opens a motorized damper in that zone\'s duct while it calls. When a zone is satisfied, its damper closes and the air goes elsewhere.\n\n' +
      'Downstairs was warm, so the furnace, the plenum and the transformer were ruled out at once. Upstairs had its own duct, thermostat, relay, wire and damper. The upper relay read live at the panel terminals, so a new panel would have changed nothing. The meter found air and motor power both reaching the upstairs damper and nothing past it: its motor had burned out with the blade shut. A technician checks the motor voltage and watches the blade move, then replaces the motor, which usually comes off without cutting the duct.\n\n' +
      'A zone stuck shut also squeezes the furnace airflow. Open the blade by hand until the motor is replaced.'],
    'hv-chafe': ['How one rubbed wire drags the control power down',
      'A furnace control board has one small transformer that powers everything on the 24 volt side: the thermostat, the relays, and add-ons such as a humidifier or a UV lamp. When one wire rubs through its insulation and only just touches sheet metal, it leaks current the small transformer cannot spare, and the voltage sags for every part on the strip.\n\n' +
      'The thermostat screen was not to blame. The relays for the burners and the blower still pulled in on the sagging power. Turning the UV lamp on showed it faint, like the screen, and turning the humidifier on showed nothing at all: its wire had rubbed through on a duct edge. A technician lifts wires off the R terminal one at a time and watches the voltage come back, then repairs the wire and protects it with a rubber grommet.\n\n' +
      'A rub that touches harder blows the board fuse. A new fuse without finding the rub only blows again.'],
    'hv-motor': ['Why a tired capacitor kills fan motors',
      'Most condenser fan motors need a capacitor. It shifts the current in the motor\'s second winding so the motor starts and runs at its rated speed. As a capacitor ages, its microfarads drop, the motor gets less help, and it turns slower, draws more current and runs hot.\n\n' +
      'The fan motor had been replaced, but the capacitor that wore out the old one was left in place, so the new motor ran slow and hot too. The meter showed full power out of the fan relay and a drop out of the capacitor, so a third motor would only have lasted a few months more. A technician discharges the capacitor, measures it, and replaces it with one of the same microfarad and voltage rating.\n\n' +
      'When a fan or compressor motor is replaced, replace its capacitor at the same time.'],
    'hv-heatpump': ['How emergency heat splits the problem',
      'A heat pump moves heat. In winter it pulls heat out of the outdoor air at the outdoor coil and pumps it indoors, and the blower carries it to the rooms. Electric heat strips in the air handler are the backup. On emergency heat the heat pump is off and the strips run alone.\n\n' +
      'With that setting on, the air came out warm, so the return duct, the filter and the blower were ruled out in one step. Back on normal heat, the meter showed the contactor pulled in, and the gauges showed a drop across the outdoor coil. Its fins were matted with cottonwood fluff and dirt, so it could not pull in enough heat. A technician turns the power off and washes the coil from the inside out with a coil cleaner and a gentle spray. No refrigerant was missing.\n\n' +
      'Keep two feet clear around an outdoor unit, and rinse its coil each spring.'],
    'hv-flame': ['How a furnace proves its flame',
      'A gas furnace must know its burners are lit, or it would pour unburned gas into the heat exchanger. A flame sensor, a thin metal rod in the flame, carries a current of a few microamps through the flame back to the control board. The board keeps the gas valve open only while it sees that current.\n\n' +
      'The heat looked normal at every point, so a quick reading said nothing. Watching over time, both safeties and the burners were steady and the dropouts started at the rod. A film of oxide builds up on the rod over the seasons, the current drops, and the board shuts the gas off a few seconds after lighting. A technician measures the flame current, cleans the rod with a fine abrasive pad, and checks the burner ground. The new gas valve was fine.\n\n' +
      'A furnace that lights and goes out over and over is one of the most common calls of the first cold week.']
  };
  function job(id, skin, says, rig, more) {
    rig.skin = skin; var j = { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'hvac', shop: 'hvac', area: 'Around the house', title: 'Heating and cooling', blurb: 'Furnaces, air conditioners, a heat pump, thermostats and ducts. Find where the heat or the cooling stops before you replace the obvious part. Gas, refrigerant and line voltage work is for a licensed technician.', jobs: [

    // 1. The blower runs on the fan call, which clears everything up to the split; the cooling call alone is left.
    job('hv-float', 'hvac', [['Blower', 'steady'], ['Condenser', 'dark']], { title: 'AC blows, but not cold',
      story: 'Air blows from every vent, but it is not cold, and the condenser outside is silent. The blower sounds normal. I bet the condenser finally quit.',
      parts: [p('supply', 0, 1, 'Transformer'), p('fuse', 1, 1, 'Board fuse', [0]), p('wire', 2, 1, 'Thermostat cable', [1]),
        p('wire', 3, 0, 'Fan wire', [2]), p('load', 4, 0, 'Blower', [3]),
        p('wire', 3, 2, 'Cooling wire', [2]), p('fuse', 4, 2, 'Float switch', [5]), p('buffer', 5, 2, 'Contactor', [6]), p('load', 6, 2, 'Condenser', [7])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The transformer in the air handler makes the low voltage control power, protected by the board fuse. The thermostat cable carries it up to the thermostat and back down as calls. The G call runs the blower. The Y call passes a condensate safety in the drain pan and pulls in the contactor, which powers the condenser outside.',
        modules: {},
        parts: { 0: 'Transformer: steps house power down to 24 volt control power.', 1: 'Board fuse: a 3 amp fuse on the control board.',
          2: 'Thermostat cable: the thermostat cable between the air handler and the thermostat.', 3: 'Fan wire: the G wire, which carries the fan call to the blower.',
          4: 'Blower: the indoor fan that pushes air out of the vents.', 5: 'Cooling wire: the Y wire, which carries the cooling call from the thermostat.',
          6: 'Float switch: a safety switch in the drain pan under the indoor coil. It passes the cooling call while the pan stays empty.',
          7: 'Contactor: a relay in the condenser that switches line power on while the cooling call is on.', 8: 'Condenser: the outdoor unit, its compressor and its fan.' },
        notes: ['Tip: look at the free readings first. A part that still runs rules out everything it shares with the one that stopped.',
          'Symptom: the blower runs and the condenser does not. Check from the point where the fan call and the cooling call split.'] } },
      { herring: 'Condenser' }),

    // 2. Nothing calls, yet the unit runs: walk the cooling call to find where power appears from nowhere.
    job('hv-contactor', 'hvac', [['Blower', 'dark'], ['Condenser', 'steady']], { title: 'Outdoor unit will not stop',
      story: 'The thermostat is set to off and the blower is silent, but the condenser outside keeps running day and night. The system switch on the thermostat must not be turning it off.',
      parts: [p('supply', 0, 1, 'Transformer'), p('switch', 1, 0, 'Fan switch', [0], { on: 0 }), p('wire', 2, 0, 'Fan wire', [1]), p('load', 3, 0, 'Blower', [2]),
        p('switch', 1, 2, 'System switch', [0], { on: 0 }), p('wire', 2, 2, 'Cooling wire', [4]), p('buffer', 3, 2, 'Delay board', [5]), p('buffer', 4, 2, 'Contactor', [6]),
        p('load', 5, 2, 'Condenser', [7])],
      modules: [], fault: [7, 'stuck'],
      manual: {
        system: 'The transformer makes the 24 volt control power for the thermostat. With the fan switch on, the fan wire runs the blower. With the system switch set to cool, the cooling wire carries its call to the outdoor unit, through a delay board that holds off a restart for a few minutes. The call pulls in a relay that switches line power to the compressor and the fan.',
        modules: {},
        parts: { 0: 'Transformer: makes the 24 volt control power.', 1: 'Fan switch: the thermostat fan switch, set to auto, so off.', 2: 'Fan wire: the G wire, which carries the fan call to the blower.',
          3: 'Blower: the indoor fan.', 4: 'System switch: the heat, off and cool switch on the thermostat, set to off.', 5: 'Cooling wire: the Y wire, which carries the cooling call to the outdoor unit.',
          6: 'Delay board: passes the cooling call on after a few minutes of rest.', 7: 'Contactor: switches line power to the compressor and the fan while its coil has a call.',
          8: 'Condenser: the outdoor unit, its compressor and its fan.' },
        notes: ['Tip: walk the call in the order it travels. The trouble sits where what comes out no longer matches what went in.',
          'Symptom: the outdoor unit runs with no call from the thermostat. Check each part that could pass power on with no call coming in.'] } }, { herring: 'System switch' }),

    // 3. The owner blames the thermostat: test the guess first, then walk back toward the panel.
    job('hv-door', 'hvac', [['Thermostat', 'dark'], ['Closet light', 'steady']], { title: 'Thermostat screen is blank',
      story: 'The thermostat screen is blank and nothing runs. The closet light by the furnace works. The thermostat is ten years old, so it must have died.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker', [0]), p('load', 2, 0, 'Closet light', [1]), p('switch', 2, 1, 'Service switch', [1], { on: 1 }),
        p('fuse', 3, 1, 'Door switch', [3]), p('regulator', 4, 1, 'Transformer', [4]), p('fuse', 5, 1, 'Board fuse', [5]), p('wire', 6, 1, 'Thermostat cable', [6]),
        p('meter', 7, 1, 'Thermostat', [7])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The furnace breaker feeds the closet light and the service switch beside the furnace. Inside the cabinet, house power passes a safety switch under the blower panel and reaches the transformer, which makes the 24 volt control power. The board fuse protects that power on its way to the thermostat cable. The thermostat screen runs on that control voltage.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker: the furnace breaker in the panel.', 2: 'Closet light: the light in the furnace closet, on the furnace breaker.',
          3: 'Service switch: the on and off switch beside the furnace, on.', 4: 'Door switch: a push switch under the blower panel. It passes house power while the panel is seated.',
          5: 'Transformer: steps house power down to 24 volt control power.', 6: 'Board fuse: a 3 amp fuse on the control board.',
          7: 'Thermostat cable: the thermostat cable to the hallway.', 8: 'Thermostat: the wall thermostat. Its screen runs on the control power.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Test it like any other idea before you buy the part.',
          'Symptom: a blank thermostat and nothing running. Causes: anything from the breaker to the thermostat.'] } },
      { herring: 'Thermostat' }),

    // 4. The compressor needs line power and its capacitor; the fan clears the contactor.
    job('hv-cap', 'hvac', [['Condenser fan', 'steady'], ['Cool air', 'dark']], { title: 'Outdoor fan runs, no cooling',
      story: 'The condenser fan outside spins, but no cool air comes from the vents, and the outdoor unit hums. The compressor must be gone, like the one next door.',
      parts: [p('supply', 0, 1, 'Disconnect'), p('buffer', 1, 1, 'Contactor', [0]), p('wire', 2, 0, 'Fan wire', [1]), p('load', 3, 0, 'Condenser fan', [2]),
        p('wire', 2, 1, 'Compressor wire', [1]), p('wire', 2, 2, 'Run capacitor', [1]), p('and', 3, 1, 'Compressor', [4, 5]), p('wire', 4, 1, 'Line set', [6]),
        p('load', 5, 1, 'Cool air', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'The disconnect by the outdoor unit feeds the contactor. When the cooling call pulls it in, line voltage goes to the condenser fan and to the compressor. The compressor needs two things to start and run: line power on its wire and the boost from its capacitor on the start winding. The refrigerant it pumps carries the cooling through the line set to the coil indoors.',
        modules: {},
        parts: { 0: 'Disconnect: the outdoor power switch box.', 1: 'Contactor: switches line power on while the cooling call is on.',
          2: 'Fan wire: the wiring to the condenser fan.', 3: 'Condenser fan: the fan on top of the outdoor unit.', 4: 'Compressor wire: the wire to the compressor terminal.',
          5: 'Run capacitor: the round metal can wired to the compressor start winding.', 6: 'Compressor: runs only with line power and the boost from its capacitor.',
          7: 'Line set: the copper lines to the indoor coil.', 8: 'Cool air: the air from the vents.' },
        notes: ['Tip: a part that needs two feeds stops when either is missing. Check both before you blame it.',
          'Symptom: the fan runs and nothing cools. Causes: anything on the cooling side that the fan does not share.'] } },
      { herring: 'Compressor' }),

    // 5. Read the board's relay outputs before swapping the board: the call stops outside it.
    job('hv-pressure', 'hvac', [['Inducer', 'steady'], ['Supply air', 'dark']], { title: 'Furnace starts, never lights',
      story: 'The inducer fan starts when the heat comes on, but there is no flame and the supply air stays cold. The igniter has gone twice before, so it is the igniter again.',
      parts: [p('supply', 0, 1, 'Heat call'), p('buffer', 1, 1, 'Inducer relay', [0]), p('load', 2, 0, 'Inducer', [1]), p('wire', 2, 1, 'Hose', [1]),
        p('fuse', 3, 1, 'Pressure switch', [3]), p('buffer', 4, 1, 'Igniter relay', [4]), p('wire', 5, 1, 'Igniter', [5]), p('wire', 6, 1, 'Gas valve', [6]),
        p('load', 7, 1, 'Supply air', [7])],
      modules: [{ id: 'board', name: 'Control board', line: 'The furnace control board and its two relays. The relay outputs can be read at its terminals.', parts: [1, 5] }],
      fault: [4, 'dead'],
      manual: {
        system: 'On a call for heat the control board runs the inducer, which pulls the flue gases out through the vent. The draft also pulls on a small rubber hose that runs to a safety switch, which passes the call back to the board only while the draft is strong enough. The board then powers the igniter, and once the igniter is hot the gas valve opens to light the burners. The supply air shows the heat that reaches the house.',
        modules: { board: 'Control board: the inducer relay and the igniter relay. Each relay output can be read at the board terminals without pulling the board.' },
        parts: { 0: 'Heat call: the call for heat from the thermostat.', 1: 'Inducer relay: the board relay that runs the inducer.',
          2: 'Inducer: the draft fan on the side of the furnace.', 3: 'Hose: the rubber hose that carries the inducer\'s draft to the switch.',
          4: 'Pressure switch: closes on the draft from the inducer and passes the call back to the board.', 5: 'Igniter relay: the board relay that powers the igniter.',
          6: 'Igniter: the hot surface igniter by the burners.', 7: 'Gas valve: opens once the igniter is hot.', 8: 'Supply air: the heat at the vents.' },
        notes: ['Tip: read what goes into and comes out of the board before you swap it. If a relay has no input, the board is not the problem.',
          'Symptom: the inducer runs and nothing lights. Causes: anything from the hose to the gas valve.'] } },
      { herring: 'Igniter', decoy: 'board' }),

    // 6. The booster lifts the bedroom to full, so the good bedroom clears nothing before it.
    job('hv-booster', 'hvac', [['Bedroom vent', 'steady'], ['Living vents', 'dim']], { title: 'Cold living room',
      story: 'The bedroom vent blows fine, but the living vents barely move air. The bedroom duct works, so the living run in the crawl space must be crushed.',
      parts: [p('supply', 0, 1, 'Blower'), p('wire', 1, 1, 'Filter', [0]), p('wire', 2, 1, 'Cooling coil', [1]), p('wire', 3, 1, 'Trunk', [2]),
        p('wire', 4, 0, 'Bedroom run', [3]), p('buffer', 5, 0, 'Booster fan', [4]), p('load', 6, 0, 'Bedroom vent', [5]),
        p('wire', 4, 2, 'Living run', [3], { b: 1 }), p('load', 5, 2, 'Living vents', [7])],
      modules: [], fault: [2, 'weak'],
      manual: {
        system: 'The blower pulls house air through the filter and pushes it up through the air conditioning coil that sits on top of the furnace, in heating and in cooling alike. From there the trunk carries the air down the length of the house to the branch runs. The bedroom run has a booster fan that brings any air it gets up to full flow. The living run comes straight off the trunk, through the crawl space.',
        modules: {},
        parts: { 0: 'Blower: the furnace blower.', 1: 'Filter: the furnace filter, changed at Thanksgiving.',
          2: 'Cooling coil: the air conditioning coil on top of the furnace.',
          3: 'Trunk: the main duct along the crawl space.', 4: 'Bedroom run: the branch duct to the main bedroom.',
          5: 'Booster fan: an inline fan that brings any airflow it gets up to full.', 6: 'Bedroom vent: the register in the main bedroom.',
          7: 'Living run: the branch duct to the living room and the hall. Hard to reach: testing it costs one extra test.', 8: 'Living vents: the registers in the living room and the hall.' },
        notes: ['Tip: a booster makes everything after it look normal. A good reading there says nothing about the air before it.',
          'Symptom: one room fine, the rest low on air. Causes: anything from the blower to the living vents.'] } },
      { herring: 'Living run' }),

    // 7. A long refrigerant path with a hard-to-reach middle: split it.
    job('hv-lineset', 'hvac', [['Cool air', 'dim']], { title: 'Air is cool, never cold',
      story: 'The cool air from the vents is never really cold, and the system runs all day. The handyman who moved the outdoor unit must have kinked the line set.',
      parts: [p('supply', 0, 1, 'Compressor'), p('wire', 1, 1, 'Discharge line', [0]), p('wire', 2, 1, 'Condenser coil', [1]), p('wire', 3, 1, 'Line set', [2], { b: 1 }),
        p('wire', 4, 1, 'Filter drier', [3]), p('wire', 5, 1, 'Piston', [4]), p('wire', 6, 1, 'Evaporator', [5]), p('load', 7, 1, 'Cool air', [6])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The compressor pumps hot refrigerant gas through the discharge line to the condenser coil, where the outdoor fan cools it to a liquid. The liquid travels through the line set to the air handler, through a drier that traps moisture and grit, and on to the piston, a small metering hole at the indoor coil. In the evaporator it boils off and cools the air that crosses the coil. The gauges read how much cooling each point passes on.',
        modules: {},
        parts: { 0: 'Compressor: the pump in the outdoor unit.', 1: 'Discharge line: the hot gas line from the compressor to the coil.',
          2: 'Condenser coil: the outdoor coil, cooled by the fan.', 3: 'Line set: the liquid line through the garage wall and the attic. Hard to reach: testing it costs one extra test.',
          4: 'Filter drier: a small canister on the liquid line by the air handler that traps moisture and grit.', 5: 'Piston: the fixed metering hole at the indoor coil.',
          6: 'Evaporator: the indoor coil, where the refrigerant boils off.', 7: 'Cool air: the air from the vents.' },
        notes: ['Tip: on a long path with nothing to see along it, test near the middle. Each test rules out about half of what is left.',
          'Symptom: cool air, never cold, and a long run time. Causes: anything from the compressor to the indoor coil.'] } },
      { herring: 'Line set' }),

    // 8. The downstairs zone works, which clears everything the two zones share.
    job('hv-zone', 'hvac', [['Downstairs vents', 'steady'], ['Upstairs vents', 'dark']], { title: 'No air upstairs',
      story: 'The downstairs vents are warm, but nothing comes from the upstairs vents. One zone works, so I bet the zone panel is going, most likely its upper relay.',
      parts: [p('supply', 0, 1, 'Furnace'), p('wire', 1, 1, 'Plenum', [0]), p('wire', 2, 0, 'Lower duct', [1]), p('wire', 2, 2, 'Upper duct', [1], { b: 1 }),
        p('supply', 0, 4, 'Transformer'), p('switch', 1, 3, 'Lower thermostat', [4], { on: 1 }), p('switch', 1, 5, 'Upper thermostat', [4], { on: 1 }),
        p('buffer', 2, 3, 'Lower relay', [5]), p('buffer', 2, 5, 'Upper relay', [6]), p('wire', 3, 3, 'Lower wire', [7]), p('wire', 3, 5, 'Upper wire', [8]),
        p('and', 4, 0, 'Lower damper', [2, 9]), p('and', 4, 2, 'Upper damper', [3, 10]), p('load', 5, 0, 'Downstairs vents', [11]), p('load', 5, 2, 'Upstairs vents', [12])],
      modules: [{ id: 'panel', name: 'Zone panel', line: 'The zone control by the furnace, with a relay for each zone. The relay outputs can be read at its terminals.', parts: [7, 8] }],
      fault: [12, 'dead'],
      manual: {
        system: 'The furnace pushes air into the supply plenum, which feeds a duct for each zone. Each zone duct has a motorized damper that passes air only while its motor has power. A small transformer powers the zone controls: each thermostat sends its call to its own relay in the zone panel, and the relay powers that zone\'s damper motor through a wire of its own. The vents show the air that reaches each floor.',
        modules: { panel: 'Zone panel: the lower relay and the upper relay. Each relay output can be read at the panel terminals without pulling the panel.' },
        parts: { 0: 'Furnace: the furnace and its blower.', 1: 'Plenum: the supply box on top of the furnace.', 2: 'Lower duct: the downstairs zone duct.',
          3: 'Upper duct: the upstairs zone duct, up inside a wall. Hard to reach: testing it costs one extra test.', 4: 'Transformer: the small transformer that powers the zone controls.',
          5: 'Lower thermostat: the downstairs thermostat, calling for heat.', 6: 'Upper thermostat: the upstairs thermostat, calling for heat.',
          7: 'Lower relay: the panel relay for the downstairs zone; it switches on with any call.', 8: 'Upper relay: the panel relay for the upstairs zone; it switches on with any call.',
          9: 'Lower wire: the wire from the panel to the downstairs damper motor.', 10: 'Upper wire: the wire from the panel to the upstairs damper motor.',
          11: 'Lower damper: the downstairs damper. Passes air while its motor has power.', 12: 'Upper damper: the upstairs damper. Passes air while its motor has power.',
          13: 'Downstairs vents: the air at the downstairs registers.', 14: 'Upstairs vents: the air at the upstairs registers.' },
        notes: ['Tip: when one of two matching paths works, everything they share is fine. Look only at what the one that stopped has to itself.',
          'Symptom: one zone has no air and the other is fine. Causes: its duct, its damper, or anything that tells the damper to open.'] } },
      { herring: 'Upper relay', decoy: 'panel' }),

    // 9. A faint thermostat is the victim of something else on the same control power: turn the add-ons on.
    job('hv-chafe', 'hvac', [['Screen', 'dim'], ['Burners', 'steady'], ['Blower', 'steady'], ['Humidifier', 'dark'], ['UV lamp', 'dark']], { title: 'Faint thermostat screen',
      story: 'The screen on the thermostat is faint, though the burners light and the blower runs. The humidifier and the UV lamp are off for now. I think the thermostat is dying.',
      parts: [p('supply', 0, 2, 'Transformer'), p('fuse', 1, 2, 'Board fuse', [0]), p('wire', 2, 2, 'R strip', [1]),
        p('wire', 3, 0, 'Thermostat cable', [2], { b: 1 }), p('wire', 4, 0, 'Thermostat', [3]),
        p('wire', 3, 1, 'Heat wire', [2]), p('buffer', 4, 1, 'Gas relay', [5]), p('load', 5, 1, 'Burners', [6]),
        p('wire', 3, 2, 'UV wire', [2], { b: 1 }), p('switch', 4, 2, 'UV switch', [8], { on: 0 }), p('wire', 5, 2, 'UV ballast', [9]), p('load', 6, 2, 'UV lamp', [10]),
        p('wire', 3, 3, 'Fan wire', [2]), p('buffer', 4, 3, 'Fan relay', [12]), p('load', 5, 3, 'Blower', [13]),
        p('wire', 3, 4, 'Humidifier wire', [2], { b: 1 }), p('switch', 4, 4, 'Humidistat', [15], { on: 0 }), p('load', 5, 4, 'Humidifier', [16]), p('load', 5, 0, 'Screen', [4])],
      modules: [{ id: 'board', name: 'Control board', line: 'The furnace control board: the transformer, its fuse and the R terminal strip.', parts: [0, 1, 2] }],
      fault: [15, 'short'],
      manual: {
        system: 'The transformer on the control board makes the 24 volt control power, which passes the board fuse to the R terminal strip. From the strip it feeds the thermostat and its screen through the thermostat cable, the heat call, the fan call, and the low voltage wires to the UV lamp and the humidifier. The UV lamp and the humidifier each have their own switch, off for now. Every part on the strip shares that one transformer.',
        modules: { board: 'Control board: the transformer, the board fuse and the R terminal strip. The strip can be read without pulling the board.' },
        parts: { 0: 'Transformer: makes the 24 volt control power.', 1: 'Board fuse: a 3 amp fuse on the control board.', 2: 'R strip: the R terminal strip, where the control wires connect.',
          3: 'Thermostat cable: the cable up to the thermostat. Hard to reach: testing it costs one extra test.', 4: 'Thermostat: the wall thermostat. It passes the control power on to its screen.',
          5: 'Heat wire: the W wire, which carries the heat call to the gas relay.', 6: 'Gas relay: the relay that opens the gas valve; it switches on with any call.', 7: 'Burners: the furnace burners.',
          8: 'UV wire: the low voltage wire to the UV lamp, run along the duct. Hard to reach: testing it costs one extra test.', 9: 'UV switch: the switch on the UV lamp, off.',
          10: 'UV ballast: powers the lamp.', 11: 'UV lamp: the germicidal lamp in the duct.', 12: 'Fan wire: the G wire, which carries the fan call to the fan relay.',
          13: 'Fan relay: the relay that runs the blower; it switches on with any call.', 14: 'Blower: the furnace blower.',
          15: 'Humidifier wire: the low voltage wire to the humidifier, run along the duct. Hard to reach: testing it costs one extra test.',
          16: 'Humidistat: the humidity control on the return duct, off for now.', 17: 'Humidifier: the humidifier on the supply duct.', 18: 'Screen: the display on the thermostat.' },
        notes: ['Tip: on a shared supply, the part that looks bad may not be the cause. Turn the other loads on and off and watch what follows.',
          'Symptom: a faint screen while the relays still pull in. Causes: the thermostat and what feeds it, or anything else on the strip.'] } },
      { herring: 'Thermostat' }),

    // 10. A new fan motor runs slow again: the part feeding it is the cause, and another motor is a comeback.
    job('hv-motor', 'hvac', [['Condenser fan', 'dim'], ['Cool air', 'steady']], { title: 'Condenser fan slow again',
      story: 'The condenser fan turns slowly again, though cool air still comes from the vents. The fan motor was new in May. It must be another bad fan motor.',
      parts: [p('supply', 0, 1, 'Disconnect'), p('buffer', 1, 1, 'Contactor', [0]), p('wire', 2, 0, 'Compressor wire', [1]), p('wire', 3, 0, 'Compressor', [2]), p('load', 4, 0, 'Cool air', [3]),
        p('wire', 2, 2, 'Fan relay', [1]), p('wire', 3, 2, 'Fan capacitor', [5]), p('wire', 4, 2, 'Motor plug', [6]), p('wire', 5, 2, 'Fan motor', [7]), p('wire', 6, 2, 'Fan blade', [8]),
        p('load', 7, 2, 'Condenser fan', [9])],
      modules: [{ id: 'out', name: 'Outdoor unit', line: 'The condenser cabinet. Take off the service panel to reach the parts inside.', parts: [1, 2, 3, 5, 6, 7, 8, 9] }],
      fault: [6, 'weak'], kills: [{ p: 8 }],
      manual: {
        system: 'The disconnect feeds the contactor in the outdoor unit. With a cooling call, it powers the compressor and, through a fan relay on the unit\'s board and a capacitor, the fan motor. The capacitor gives the motor\'s second winding its boost. The motor plug joins the motor wires to the unit wiring, and the blade moves air across the coil.',
        modules: { out: 'Outdoor unit: the contactor, the compressor, the fan relay and the fan parts. Take off the service panel to reach the parts inside.' },
        parts: { 0: 'Disconnect: the outdoor power switch box.', 1: 'Contactor: switches line power while the cooling call is on.', 2: 'Compressor wire: the wiring to the compressor.',
          3: 'Compressor: pumps the refrigerant.', 4: 'Cool air: the air from the vents.', 5: 'Fan relay: the relay on the unit\'s board that switches the fan circuit.',
          6: 'Fan capacitor: the small round can wired to the fan motor winding, rated in microfarads.', 7: 'Motor plug: the connector on the fan motor wires.',
          8: 'Fan motor: the condenser fan motor, new in May.', 9: 'Fan blade: the blade on the motor shaft.', 10: 'Condenser fan: the air moving out of the top of the unit.' },
        notes: ['Tip: when a new part goes the same way as the old one, it was not the cause. Look at what feeds it.',
          'Symptom: the fan slow and the compressor fine. Causes: anything from the fan relay to the blade.'] } },
      { herring: 'Fan motor' }),

    // 11. Emergency heat runs the strips alone: one flip clears the airflow, and the heat pump side is left.
    job('hv-heatpump', 'hvac', [['Supply air', 'dim']], { title: 'Heat pump cannot keep up',
      story: 'The supply air is barely warm and the system runs all day. I change the filter every month, so it has to be a refrigerant leak in the line set.',
      parts: [p('supply', 0, 1, 'Heat call'), p('switch', 1, 1, 'Normal heat', [0], { on: 1 }), p('buffer', 2, 0, 'Contactor', [1]),
        p('wire', 3, 0, 'Outdoor coil', [2]), p('wire', 4, 0, 'Line set', [3], { b: 1 }), p('not', 2, 2, 'Strip relay', [1]), p('wire', 3, 2, 'Heat strips', [5]),
        p('or', 5, 1, 'Coil box', [4, 6], { s: 1 }), p('supply', 0, 4, 'House air'), p('wire', 1, 4, 'Return duct', [8], { b: 1 }), p('wire', 2, 4, 'Filter', [9]),
        p('wire', 3, 4, 'Blower wheel', [10], { b: 1 }), p('and', 6, 2, 'Air handler', [7, 11]), p('load', 7, 2, 'Supply air', [12])],
      modules: [], fault: [3, 'weak'],
      manual: {
        system: 'In normal heat the call pulls in the contactor, and the heat pump gathers heat from the outdoor air and carries it through the line set to the coil box in the air handler. In emergency heat the heat pump stays off, and the strip relay runs the heat strips in the coil box instead. House air comes back through the return duct and the filter, and the blower wheel pushes it across the coil. The air handler can send out only as much heat as it gets, and only as much as the airflow can carry.',
        modules: {},
        parts: { 0: 'Heat call: the call for heat from the thermostat.', 1: 'Normal heat: the thermostat heat setting. On is normal heat. Off is emergency heat.',
          2: 'Contactor: runs the outdoor unit while there is a heat call.', 3: 'Outdoor coil: the coil around the outdoor unit, where heat is gathered from the outdoor air.',
          4: 'Line set: the copper lines from the outdoor unit to the air handler. Hard to reach: testing it costs one extra test.',
          5: 'Strip relay: turns the heat strips on only while normal heat is off. This thermostat has no automatic backup stage.', 6: 'Heat strips: the electric heaters in the air handler.',
          7: 'Coil box: the indoor coil and the strips together. Sealed: it cannot be read on its own.', 8: 'House air: the air in the rooms, on its way back to the air handler.',
          9: 'Return duct: the duct that brings house air back. Hard to reach: testing it costs one extra test.', 10: 'Filter: the filter at the air handler, changed every month.',
          11: 'Blower wheel: the squirrel cage wheel in the air handler. Hard to reach: testing it costs one extra test.',
          12: 'Air handler: sends out the heat it gets, as much as the airflow allows.', 13: 'Supply air: the air from the vents.' },
        notes: ['Tip: change one thing and watch what follows. Running the backup alone tells you which side the trouble is on.',
          'Symptom: barely warm air in normal heat. Causes: anything on the heat pump side, or anything in the airflow.'] } },
      { herring: 'Line set' }),

    // 12. The heat level reads on target everywhere; only watching it shows where the dropouts start.
    job('hv-flame', 'hvac', [['Supply air', 'flickering'], ['Inducer', 'steady']], { title: 'Furnace lights, then quits',
      story: 'The burners light, then go out a few seconds later, over and over, so the supply air comes and goes. The inducer runs fine. The new gas valve must be acting up.',
      parts: [p('supply', 0, 1, 'Heat call'), p('load', 1, 0, 'Inducer', [0]), p('fuse', 1, 1, 'Limit switch', [0]), p('fuse', 2, 1, 'Rollout switch', [2]), p('wire', 3, 1, 'Gas valve', [3]),
        p('wire', 4, 1, 'Burners', [4]), p('wire', 5, 1, 'Flame rod', [5]), p('buffer', 6, 1, 'Board', [6]), p('load', 7, 1, 'Supply air', [7])],
      modules: [], fault: [6, 'gappy'],
      manual: {
        system: 'On a heat call the inducer runs, and the call passes two heat safeties, one on the furnace body and one at the burner opening, to the gas valve, which feeds the burners. A thin metal rod sits in the burner flame, and the control board reads a tiny current through the flame to prove it is lit. The board keeps the heat going only while that proof holds. The supply air shows the heat that reaches the vents.',
        modules: {},
        parts: { 0: 'Heat call: the call for heat from the thermostat.', 1: 'Inducer: the draft fan.', 2: 'Limit switch: a heat switch on the furnace body. It passes the call while the furnace stays cool enough.',
          3: 'Rollout switch: a heat switch at the burner opening.', 4: 'Gas valve: opens on the call. New last winter.', 5: 'Burners: the row of burners.',
          6: 'Flame rod: a metal rod in the burner flame that carries a tiny current back to the board.',
          7: 'Board: the control board, which keeps the heat going while the flame is proved.', 8: 'Supply air: the heat at the vents.' },
        notes: ['Tip: when the amount is right and it still comes and goes, a quick reading says nothing. Watch the pattern on each side of each part.',
          'Symptom: the burners light and go out, over and over. Causes: anything from the first safety to the control board.'] } },
      { herring: 'Gas valve' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
