/* Signal sets: a gas furnace, made with the make-scenario skill at the owner's ask (2026-12-03; design sheet
   docs/shops/furnace.md). A typical single-stage natural gas forced-air furnace with a hot surface igniter, on the
   hvac skin. General trade knowledge, not taken from a manual: a heating technician should read it.

   1. 'furnace' is the deep system (src/levels.js): the house, the furnace cabinet, and inside five units. Seven
      boards, three levels. Every deep job shares one tree (furnaceTree): only the fault, title and story change.
        House > Power section (breaker, service switch, door switch, transformer, board fuse)
        House > Furnace > Draft section, Control board, Burner section, Blower section
      It does not fit one board, so the jobs carry no flat rig, as the car's do not.
   2. 'furnaceparts' is cut from it: one unit, or two neighbors, as an ordinary board, with the same part names,
      pictures and manual lines, so a player meets the pieces before the whole.

   What the engine cannot show (see docs/design-systems.md, ticks): the ignition sequence over time and the board's
   numbered blink codes. Each stage needs the one before it, so a job is "which stage is missing". A feedback wire
   (the flame sensor back to the board, the safeties back to the board) is drawn in series instead.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var SC = node ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }

  // Board 0: the house. 1: power section. 2: the furnace cabinet. 3: draft section, 4: control board, 5: burner
  // section, 6: blower section. Switches: the thermostat and the service switch, both on.
  function furnaceTree(fault, title, story) {
    return { v: 3, title: title, story: story, author: 'Kaput', skin: 'hvac', fault: fault, boards: [
      { id: 'HOUSE', name: 'House', parts: [
        p('supply', 0, 1, 'House power'), p('box', 1, 1, 'Power section', [0], { b: 1 }), p('port', 2, 0, '24V supply', [1], { k: 0 }),
        p('port', 2, 2, 'Line power', [1], { k: 1 }), p('switch', 3, 0, 'Thermostat', [2], { on: 1 }), p('wire', 4, 0, 'Heat wire', [4]),
        p('supply', 0, 4, 'Gas meter'), p('wire', 1, 4, 'Gas shutoff', [6]), p('box', 5, 2, 'Furnace', [3, 2, 5, 7], { b: 2 }),
        p('port', 6, 1, 'Supply air', [8], { k: 0 }), p('port', 6, 3, 'Light signal', [8], { k: 1 }), p('load', 7, 1, 'Room vents', [9]),
        p('meter', 7, 3, 'Status light', [10]), p('meter', 3, 1, 'Wall display', [2]), p('load', 1, 5, 'Kitchen stove', [6]),
        p('port', 6, 4, 'Flame', [8], { k: 2 }), p('port', 6, 5, 'Vent pull', [8], { k: 3 }), p('load', 7, 4, 'Flame window', [15]), p('load', 7, 5, 'Flue draft', [16])] },
      { id: 'POWER', name: 'Power section', outs: [5, 6], parts: [
        p('in', 0, 1, 'House feed', [], { k: 0 }), p('fuse', 1, 1, 'Breaker', [0]), p('switch', 2, 1, 'Service switch', [1], { on: 1 }),
        p('fuse', 3, 1, 'Door switch', [2]), p('regulator', 4, 0, 'Transformer', [3]), p('fuse', 5, 0, 'Board fuse', [4]),
        p('wire', 4, 2, 'Line feed', [3])] },
      { id: 'FURN', name: 'Furnace', outs: [15, 10, 12, 16], parts: [
        p('in', 0, 0, 'Furnace power', [], { k: 0 }), p('in', 0, 1, 'Furnace 24V', [], { k: 1 }), p('in', 0, 2, 'Furnace call', [], { k: 2 }),
        p('in', 0, 4, 'Furnace gas', [], { k: 3 }), p('box', 1, 1, 'Draft section', [0, 1, 2], { b: 3 }), p('port', 2, 1, 'Safety signal', [4], { k: 0 }),
        p('box', 3, 1, 'Control board', [1, 5, 0], { b: 4 }), p('port', 4, 0, 'Igniter feed', [6], { k: 0 }), p('port', 4, 1, 'Valve feed', [6], { k: 1 }),
        p('port', 4, 2, 'Fan feed', [6], { k: 2 }), p('port', 4, 3, 'Board light', [6], { k: 3 }), p('box', 5, 0, 'Burner section', [7, 8, 3], { b: 5 }),
        p('port', 6, 0, 'Burner heat', [11], { k: 0 }),
        p('box', 5, 3, 'Blower section', [9], { b: 6 }), p('port', 6, 3, 'Airflow', [13], { k: 0 }), p('and', 7, 1, 'Heat exchanger', [12, 14]),
        p('port', 2, 0, 'Inducer draft', [4], { k: 1 })] },
      { id: 'DRAFT', name: 'Draft section', outs: [8, 4], parts: [
        p('in', 0, 0, 'Draft power', [], { k: 0 }), p('in', 0, 1, 'Draft 24V', [], { k: 1 }), p('in', 0, 2, 'Draft call', [], { k: 2 }),
        p('and', 1, 1, 'Inducer relay', [1, 2]), p('and', 2, 0, 'Inducer motor', [0, 3]), p('wire', 3, 0, 'Pressure hose', [4]),
        p('and', 4, 1, 'Pressure switch', [5, 3]), p('fuse', 5, 1, 'High limit', [6]), p('fuse', 6, 1, 'Rollout switch', [7])] },
      { id: 'BOARD', name: 'Control board', outs: [4, 5, 6, 3], parts: [
        p('in', 0, 0, 'Board 24V', [], { k: 0 }), p('in', 0, 2, 'Board safety', [], { k: 1 }), p('in', 0, 4, 'Board power', [], { k: 2 }),
        p('buffer', 1, 0, 'Board logic', [0]), p('and', 2, 1, 'Igniter relay', [3, 1]), p('and', 2, 2, 'Gas relay', [3, 1]),
        p('and', 3, 4, 'Fan relay', [5, 2])] },
      { id: 'BURN', name: 'Burner section', outs: [7], parts: [
        p('in', 0, 0, 'Igniter input', [], { k: 0 }), p('in', 0, 2, 'Valve input', [], { k: 1 }), p('in', 0, 4, 'Burner gas', [], { k: 2 }),
        p('wire', 1, 0, 'Igniter', [0]), p('and', 1, 3, 'Gas valve', [1, 2]), p('wire', 2, 3, 'Manifold', [4]),
        p('and', 3, 1, 'Burners', [3, 5]), p('wire', 4, 1, 'Flame sensor', [6])] },
      { id: 'BLOW', name: 'Blower section', outs: [5], parts: [
        p('in', 0, 1, 'Blower feed', [], { k: 0 }), p('wire', 1, 2, 'Run capacitor', [0]),
        p('and', 2, 1, 'Blower motor', [0, 1]), p('supply', 1, 4, 'Return air'), p('wire', 2, 4, 'Air filter', [3]), p('and', 3, 2, 'Blower wheel', [2, 4])] }] };
  }

  // The manual: how the healthy furnace works, board by board. It never says what is wrong.
  var BOARDS = {
    HOUSE: { line: 'The heating system as the homeowner sees it: house power, the thermostat on the wall, the gas supply, the furnace, and the air at the room vents.',
      system: 'House power goes through the power section of the furnace, which passes line power on and makes a low-voltage supply that is sent up to the thermostat; when the room is cold the thermostat sends it back down a second wire as the call for heat. Gas comes from the meter through a shutoff at the furnace, and the kitchen stove is fed from the meter by its own pipe. With line power, the low-voltage supply, the call for heat and gas, the furnace sends warm air to the room vents. A light on its board and the flame each show through a small window, and the pull of the inducer can be felt at the vent pipe.' },
    POWER: { line: 'Brings power into the furnace and makes the low voltage the controls run on: the breaker, the service switch, the door switch, the transformer and the board fuse.',
      system: 'The house feed comes through the breaker and the service switch on the side of the furnace. The door switch passes it on only while the blower door is in place. From there it splits: the line feed goes on to the motors, and the transformer makes the 24-volt supply, which leaves through a small fuse on the board.' },
    FURN: { line: 'The furnace cabinet: the draft section, the control board, the burner section and the blower section, and the heat exchanger where the heat meets the air.',
      system: 'On a call for heat the draft section starts the inducer, proves that the flue is drawing, and gives the control board a safety signal. With that signal and its 24-volt supply, the board feeds the igniter, the gas valve and the blower, and the burner section lights the gas and makes heat. The blower section draws the return air from the house and pushes it across the heat exchanger. Warm air leaves for the rooms only when there is both heat and airflow, and no more of it than the smaller of the two.' },
    DRAFT: { line: 'Starts the draft and checks it is safe to light: the inducer relay and motor, the pressure switch on its hose, the high limit and the rollout switch.',
      system: 'The inducer relay closes when it has the 24-volt supply and a call for heat. It runs the inducer motor from line power, and the inducer pulls air through the burners and up the flue. A rubber hose carries that suction to the pressure switch, which closes only when it feels the draft and has the relay signal. The signal then passes through the high limit and the rollout switch, two safeties that stay closed unless the furnace overheats, and goes on to the control board.' },
    BOARD: { line: 'The control board: its logic and the relays for the igniter, the gas valve and the blower.',
      system: 'The board logic runs from the 24-volt supply and lights the status light. When the safety signal arrives, the igniter relay and the gas relay close and feed the igniter and the gas valve. The fan relay closes when the gas relay is on and passes line power to the blower.' },
    BURN: { line: 'Where the gas burns: the hot surface igniter, the gas valve and manifold, the burners and the flame sensor.',
      system: 'The igniter glows when it is fed. The gas valve needs both its feed from the board and gas from the shutoff; then it passes gas into the manifold, in the amount it is given. The burners light when gas meets the glowing igniter. The flame sensor sits in the flame and proves it is there, and the heat goes on to the heat exchanger.' },
    BLOW: { line: 'Moves the air: the air filter, the run capacitor, the blower motor and the blower wheel.',
      system: 'The run capacitor sits on the blower motor\'s own feed and gives the motor the push it needs to run at speed. The motor turns when it has the fan feed from the board and the capacitor behind it. Return air from the house comes in through the air filter, and the blower wheel on the motor shaft moves it on, no more of it than the filter lets through.' }
  };
  var LINES = {
    'House power': 'House power: the supply from the house panel.', 'Thermostat': 'Thermostat: on the wall; it sends the call for heat when the room is cold.',
    'Heat wire': 'Heat wire: the thin wire that carries the call for heat down to the furnace.', 'Gas meter': 'Gas meter: where gas enters the house.',
    'Gas shutoff': 'Gas shutoff: the hand valve on the gas pipe beside the furnace.', 'Room vents': 'Room vents: the warm air you feel in the rooms.',
    'Status light': 'Status light: the light on the control board, seen through a window in the door.', 'Wall display': 'Wall display: the screen of the thermostat, lit by the low-voltage supply.',
    'Kitchen stove': 'Kitchen stove: fed from the gas meter by its own pipe.', 'Flame window': 'Flame window: the small window in the door where the burner flame can be seen.',
    'Flue draft': 'Flue draft: the pull of the inducer, felt with a hand at the vent pipe.', 'Breaker': 'Breaker: the furnace breaker.',
    'Service switch': 'Service switch: the switch on the side of the furnace; it looks like a light switch.', 'Door switch': 'Door switch: passes power only while the blower door is in place.',
    'Transformer': 'Transformer: makes the 24-volt supply for the controls.', 'Board fuse': 'Board fuse: a small fuse on the board that protects the 24-volt supply.',
    'Line feed': 'Line feed: carries line power on to the motors.', 'Air filter': 'Air filter: cleans the return air before the blower.',
    'Return air': 'Return air: the air coming back from the house.', 'Heat exchanger': 'Heat exchanger: passes the burner heat into the moving air. It needs both.',
    'Inducer relay': 'Inducer relay: closes on a call for heat and runs the inducer.', 'Inducer motor': 'Inducer motor: the small fan that pulls air through the burners and up the flue.',
    'Pressure hose': 'Pressure hose: the rubber hose from the inducer housing to the pressure switch.', 'Pressure switch': 'Pressure switch: closes when it feels the draft and has the relay signal.',
    'High limit': 'High limit: a safety that stays closed unless the furnace overheats.', 'Rollout switch': 'Rollout switch: a safety beside the burners that stays closed unless flame comes out of them.',
    'Board logic': 'Board logic: the part of the board that runs the sequence and lights the status light.', 'Igniter relay': 'Igniter relay: feeds the igniter when the safety signal arrives.',
    'Gas relay': 'Gas relay: feeds the gas valve when the safety signal arrives.', 'Fan relay': 'Fan relay: passes line power to the blower when the board asks for it.',
    'Igniter': 'Igniter: a hot surface igniter; it glows to light the gas.', 'Gas valve': 'Gas valve: passes gas to the manifold when it is fed, in the amount it is given.',
    'Manifold': 'Manifold: the pipe that shares the gas among the burners.', 'Burners': 'Burners: light when gas meets the glowing igniter.',
    'Flame sensor': 'Flame sensor: a metal rod in the flame that proves it is lit.', 'Run capacitor': 'Run capacitor: gives the blower motor the push it needs to run at speed.',
    'Blower motor': 'Blower motor: turns the blower wheel when it has the fan feed and the capacitor behind it.', 'Blower wheel': 'Blower wheel: the squirrel-cage fan that moves the air.',
    // Ports and inputs of the deep system.
    'Supply air': 'Supply air: the warm air leaving the furnace for the rooms.', 'Light signal': 'Light signal: the board light, as seen from outside the cabinet.',
    'Flame': 'Flame: the burner flame, as seen from outside the cabinet.', 'Vent pull': 'Vent pull: the inducer draft, as felt outside the cabinet.',
    'Inducer draft': 'Inducer draft: the pull the inducer makes, leaving the draft section.', 'Airflow': 'Airflow: the air the blower section moves.',
    'House feed': 'House feed: house power coming into the furnace.', 'Furnace power': 'Furnace power: line power coming into the cabinet.',
    'Furnace 24V': 'Furnace 24V: the low-voltage supply coming into the cabinet.', 'Furnace call': 'Furnace call: the call for heat arriving from the thermostat.',
    'Furnace gas': 'Furnace gas: gas arriving from the shutoff.', 'Draft power': 'Draft power: line power for the inducer.', 'Draft 24V': 'Draft 24V: the low-voltage supply for the inducer relay.',
    'Draft call': 'Draft call: the call for heat, as the draft section gets it.', 'Board 24V': 'Board 24V: the low-voltage supply the board runs on.',
    'Board safety': 'Board safety: the safety signal arriving at the board.', 'Board power': 'Board power: line power for the fan relay.',
    'Igniter input': 'Igniter input: the igniter feed arriving at the burner section.', 'Valve input': 'Valve input: the valve feed arriving at the burner section.',
    'Burner gas': 'Burner gas: gas arriving at the burner section.', 'Blower feed': 'Blower feed: the fan feed arriving at the blower section.',
    // Named only on the cut-down boards of the second set.
    'Igniter feed': 'Igniter feed: power from the board for the igniter.', 'Valve feed': 'Valve feed: power from the board for the gas valve.', 'Gas line': 'Gas line: gas from the shutoff.',
    'Burner heat': 'Burner heat: the heat the burners give.', 'Gas gauge': 'Gas gauge: shows the gas in the manifold.', '24V supply': '24V supply: the low voltage for the controls.',
    'Line power': 'Line power: power for the motors.', 'Draft': 'Draft: the pull of the inducer, as you feel it at the flue.', 'Ready light': 'Ready light: a light on the board that comes on when the safety signal arrives.',
    'Cabinet light': 'Cabinet light: a service light inside the furnace, fed after the service switch.', 'Safety signal': 'Safety signal: says the draft is proven and the safeties are closed.',
    'Board light': 'Board light: the status light on the board.', 'Heat signal': 'Heat signal: the board asking for the blower.', 'Fan feed': 'Fan feed: the wire from the fan relay to the blower motor.'
  };
  var NOTES = ['Tip: read a unit at its ports, where things go in and out, before you open it.',
    'Tip: every stage needs the one before it. Find the last stage that works.'];
  var SCENES = {
    'fz-call': 'A ranch house in January with a furnace in the hall closet. The owner turned the thermostat up this morning and nothing happened: no click, no fan, no warm air. The thermostat display is lit as usual. In the last week a cable installer pulled a new line through the attic over the hall, and a service man had the furnace cabinet apart for its yearly check.',
    'fz-gas': 'A two-story house with a furnace in the basement. It has run nearly all day and the rooms are still cool, with only lukewarm air at the vents. The kitchen stove lights and burns as it always has. In the last month the gas company changed the meter outside, a plumber installed a new water heater in the basement, and the furnace had its burners cleaned.',
    'fz-inducer': 'A furnace in a garage closet, about fifteen years old. When the thermostat calls there is a click from the cabinet and then nothing more: no flame and no warm air. The light on the control board is lit. The furnace has been noisy for a few winters, and the thermostat was changed for a new one in the fall.',
    'fz-filter': 'A furnace in the basement of a house with two dogs. The air from the vents has grown weaker over the winter, and the house takes hours to warm up. The flame can be seen through the little window and looks normal. Nobody in the house remembers when the furnace was last serviced.',
    'fz-gasrelay': 'A furnace in an attic. On a call for heat the small fan starts, and through the window you can see the igniter glow orange. It never lights, and after a while the igniter goes dark again. A neighbor says it must be the gas valve, because that is what went on his.',
    'fz-cap': 'A furnace in a utility room. The burners light and stay lit, but no air moves at the vents, and the cabinet gets hot to the touch. The furnace was last serviced two winters ago. The owner switched it off at the thermostat after an hour and called.',
    'fp-igniter': 'A furnace with its burner door off, on a service call. The technician before you left a gauge on the manifold, and it shows gas is arriving. There is no flame and no heat. The furnace is twelve years old and has its original parts.',
    'fp-safety': 'A furnace that starts its small fan on every call for heat and then sits there. You can feel the draft at the flue. The control board never tries to light, because it is waiting for a signal that does not come. A wasp nest was cleared from the vent pipe in the fall.',
    'fp-power': 'A furnace that went quiet overnight. The wall display is blank. The breaker in the house panel is on, and the service light inside the cabinet comes on. Nothing else in the cabinet shows any sign of life.',
    'fp-valve': 'A furnace on a cold morning. The light on the board is lit, but the burner section gives no heat. The burner cover is still screwed on, and nobody has looked behind it. The homeowner has already bought an igniter, because a video said they always go.',
    'fp-fan': 'A furnace whose burners light and then shut off again after a minute or two. No air moves at the room vents at all. The filter is new and the return grille is clear. The blower was replaced two winters ago, so the homeowner doubts it is the blower.'
  };
  var MOVES = { 'fz-call': 'walk', 'fz-gas': 'compare', 'fz-inducer': 'ports', 'fz-filter': 'guess', 'fz-gasrelay': 'ports', 'fz-cap': 'twoneeds',
    'fp-igniter': 'guess', 'fp-safety': 'walk', 'fp-power': 'free', 'fp-valve': 'ports', 'fp-fan': 'twoneeds' };
  var GRADES = { 'fz-filter': 2, 'fz-call': 3, 'fz-gas': 3, 'fz-inducer': 3, 'fz-cap': 3, 'fz-gasrelay': 4,
    'fp-power': 1, 'fp-igniter': 2, 'fp-safety': 2, 'fp-fan': 3, 'fp-valve': 3 };
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'fz-call': ['How a thermostat calls for heat',
      'A furnace makes its own low voltage, 24 volts, and sends it up one wire to the thermostat. The thermostat is only a switch. When the room is cold it connects that wire to a second one, and the 24 volts come back down to the furnace as the call for heat. Nothing in the furnace starts without it.\n\n' +
      'The lit wall display showed the 24 volts were reaching the wall, and the board light showed the furnace had power. The call was leaving the thermostat and not arriving at the furnace, so the break was in the wire between them.\n\n' +
      'A technician proves it by joining the two wires at the furnace. If it starts, the furnace is fine and the fault is in the thermostat or the wire to it.'],
    'fz-gas': ['Why a furnace can run all day and not heat',
      'A furnace makes heat in proportion to the gas it burns. The gas valve does not make pressure: it passes on what the pipe gives it. If less gas arrives, the flame is small, the air comes out lukewarm, and the furnace runs and runs.\n\n' +
      'The stove burned normally, so gas was reaching the house at full pressure. The furnace has its own hand valve on its own branch, and that valve had been left partly closed after the work beside it.\n\n' +
      'A technician reads the gas pressure at the valve with a manometer. Gas work is for a licensed technician.'],
    'fz-inducer': ['Why a furnace proves its draft first',
      'Before a furnace is allowed to light, it has to show that the burnt gases have somewhere to go. A small fan, the inducer, pulls air through the burners and up the flue, and a pressure switch feels that pull. Only then does the control board get its safety signal.\n\n' +
      'The click was the relay asking for the inducer. The inducer itself did not turn, so there was no draft, the pressure switch stayed open, and the board waited. Reading the draft section at its port showed no safety signal, and inside it the relay was doing its job.\n\n' +
      'The board was the obvious suspect and was innocent: it was waiting, as it is built to.'],
    'fz-filter': ['What a clogged filter does to a furnace',
      'The warm air in the rooms needs two things: heat from the burners and air moved by the blower. All of that air has to come through the filter first. As the filter fills with dust and hair it lets less through, and the blower cannot move air it is not given.\n\n' +
      'The flame was normal and the blower was turning, so the heat and the motor were fine. The air reaching the blower was already less than it needed. In a real furnace the trapped heat then trips the high limit, and the burners cut in and out.\n\n' +
      'Check the filter before anything else on a furnace that heats poorly. It is the cheapest part in the cabinet.'],
    'fz-gasrelay': ['Who tells the gas valve to open',
      'The gas valve opens only while the control board feeds it. On the board, one relay feeds the igniter and another feeds the gas valve. The igniter glows first, and when the valve opens the gas lights on it.\n\n' +
      'The glow showed the igniter relay and everything before it were working. The gas valve was the popular guess, but the wire to it carried nothing: it was never being asked to open. The reading at the board port for the valve settled it before the burner cover came off.\n\n' +
      'Read what a part is being given before you replace it. A valve with no feed cannot be blamed for staying shut.'],
    'fz-cap': ['The small part behind a blower motor',
      'A blower motor of this kind cannot run at speed by itself. A run capacitor, a can the size of a fist, shifts the power to a second winding and gives the motor its strength. As a capacitor ages it loses capacity, and the motor turns slowly, or only hums and does not start.\n\n' +
      'The burners were lit and the filter read normal, so heat was being made and air was available. The motor had its feed from the board, but nothing came through the capacitor, and the motor could only hum.\n\n' +
      'Capacitors hold a charge. A technician discharges one before touching it, and replaces it with one of the same rating.'],
    'fp-igniter': ['How a hot surface igniter lights the gas',
      'A hot surface igniter is a small ceramic element that glows bright orange when it is fed, like the wire in a toaster. The gas valve opens once it is glowing, and the gas lights on it. No glow, no flame, however much gas there is.\n\n' +
      'The gauge showed gas in the manifold, so the valve side was working. That left the igniter side, and the board was feeding it. The igniter had its power and gave no glow.\n\n' +
      'Igniters are brittle and crack with age. Never touch the element with bare fingers: skin oil shortens its life.'],
    'fp-safety': ['How a pressure switch feels the draft',
      'The pressure switch does not sit in the flue. A thin rubber hose runs from the inducer housing to the switch and carries the suction to it. If the hose is blocked, cracked or full of water, the switch feels nothing, even with the inducer pulling hard.\n\n' +
      'The draft at the flue showed the inducer was working. The signal stopped at the pressure switch, and the switch had its relay signal. So it was missing the other thing it needs, the suction, which was lost in the hose on the way.\n\n' +
      'Pull the hose off and look through it before replacing the switch. A dead insect is enough.'],
    'fp-power': ['Where a furnace gets its low voltage',
      'A furnace takes house power for its motors and makes a second, low voltage for its controls. A transformer in the cabinet does that, and the thermostat, the board and the gas valve all run on its 24 volts. Without it the furnace is dark even though house power is present.\n\n' +
      'The cabinet light proved house power was coming in past the service switch. The blank wall display said the 24 volts were missing. Power was reaching the transformer and nothing was leaving it.\n\n' +
      'A transformer that burns out with its fuse still good has usually died of age and heat. A technician still checks the low-voltage wiring for damage before putting in a new one.'],
    'fp-valve': ['What a gas valve needs',
      'A gas valve is an electric tap. It needs two things at once: its 24-volt feed from the board, and gas at its inlet. Give it both and it passes gas to the burners. Take either away and nothing comes out.\n\n' +
      'The board light was on and both feeds read normal at the edge of the burner box, so the board was doing its part. Inside the box the igniter was glowing and gas was reaching the valve, and nothing came out of it.\n\n' +
      'A gas valve is replaced, never repaired, and the work is for a licensed technician.'],
    'fp-fan': ['Why the burners shut off when the blower does not run',
      'The blower is switched by a relay on the control board, which passes line power to the motor once the burners are lit. If the blower does not start, the heat has nowhere to go, the cabinet overheats and the high limit shuts the burners off.\n\n' +
      'The blower motor needs the feed from that relay, and its capacitor sits on the same feed. Nothing was reaching either of them. The board was asking for the blower and line power was at the relay, but nothing came out of it.\n\n' +
      'When a motor does not run, check that it is getting power before you blame it.']
  };

  function deep(id, fault, title, story, says) {
    var tree = furnaceTree(fault, title, story);
    tree.boards.forEach(function (bd) {
      var bp = {};
      // Real parts only: a box, a port or an input is described by the board it belongs to.
      bd.parts.forEach(function (q, i) { if (LINES[q.n] && q.t !== 'box' && q.t !== 'port' && q.t !== 'in') bp[i] = LINES[q.n]; });
      bd.line = BOARDS[bd.id].line;
      bd.manual = { system: BOARDS[bd.id].system, parts: bp, notes: NOTES };
    });
    return { id: id, skin: 'hvac', says: says, tree: tree, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
  }
  function flat(id, says, rig, more) {
    rig.skin = 'hvac'; rig.modules = rig.modules || [];
    var parts = {};
    rig.parts.forEach(function (q, i) { parts[i] = LINES[q.n]; });
    rig.manual = { system: rig.system, modules: rig.mlines || {}, parts: parts, notes: rig.notes };
    delete rig.system; delete rig.notes; delete rig.mlines;
    var j = { id: id, skin: 'hvac', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'furnace', shop: 'hvac', area: 'Around the house', title: 'The furnace that will not heat', blurb: 'A whole gas furnace as levels: the house, the cabinet and the units inside it. Find the last stage that works; real gas work is for a licensed technician.', jobs: [
    // 1. Two levels: the flame is normal, the airflow port is down, and the air reaching the blower section is already low.
    deep('fz-filter', [6, 4, 'weak'], 'Not much air, slow to warm', 'There is not much air at the room vents and the house is slow to warm. The flame window looks normal and the status light is lit. The blower must be wearing out.',
      [['Room vents', 'dim'], ['Flame window', 'steady'], ['Status light', 'steady']]),
    // 2. Top level: the screen and the board light clear both ends; no draft says the furnace never got the call.
    deep('fz-call', [0, 5, 'dead'], 'Nothing when the heat is turned up', 'I turned the heat up and nothing happens. There is no air at the room vents, nothing in the flame window and no flue draft. The status light on the furnace is lit and the wall display is lit too.',
      [['Room vents', 'dark'], ['Flame window', 'dark'], ['Flue draft', 'dark'], ['Status light', 'steady'], ['Wall display', 'steady']]),
    // 3. Top level: the stove clears the meter; the furnace has its own valve on its own branch.
    deep('fz-gas', [0, 7, 'weak'], 'Runs all day, house stays cool', 'The furnace runs all day and the air at the room vents is only lukewarm. The flame window shows a small flame. The kitchen stove burns normally and the status light is lit. I blame the new meter.',
      [['Room vents', 'dim'], ['Flame window', 'dim'], ['Kitchen stove', 'steady'], ['Status light', 'steady']]),
    // 4. Two levels: the same picture as job 2 from the driveway, but the call arrives. Inside, the relay is fine and nothing turns.
    deep('fz-inducer', [3, 4, 'dead'], 'A click, then nothing', 'When the heat comes on I hear a click, then nothing. No air at the room vents, a dark flame window and no flue draft. The status light is lit, so I think the board has locked up.',
      [['Room vents', 'dark'], ['Flame window', 'dark'], ['Flue draft', 'dark'], ['Status light', 'steady']]),
    // 5. Two levels: the flame is lit and no air moves. The fan feed port says which box to enter; inside, the motor has its feed.
    deep('fz-cap', [6, 1, 'dead'], 'Burners lit, no air', 'The burners light and the flame window looks normal, but no air comes from the room vents and the cabinet gets very hot. The status light is lit. I think the blower motor has gone.',
      [['Room vents', 'dark'], ['Flame window', 'steady'], ['Status light', 'steady']]),
    // 6. Two levels: there is a draft, so the safeties are in play too; the valve feed port is dead while the igniter feed is live.
    deep('fz-gasrelay', [4, 5, 'dead'], 'Glows, but never lights', 'The small fan starts and there is a flue draft, and the igniter glows, but the flame window stays dark and no air comes from the room vents. The status light is lit. Everyone says it is the gas valve.',
      [['Room vents', 'dark'], ['Flame window', 'dark'], ['Flue draft', 'steady'], ['Status light', 'steady']])
  ] });

  SC.addSet({ id: 'furnaceparts', shop: 'hvac', area: 'Around the house', title: 'Furnace, piece by piece', blurb: 'The units of a gas furnace one at a time, before the whole machine: control power, burners, safeties, the blower and the board. Gas work is for a licensed technician.', jobs: [
    // 1. Control power alone. The transformer sits after everything the cabinet light clears.
    flat('fp-power', [['Wall display', 'dark'], ['Cabinet light', 'steady']], { title: 'Furnace out, breaker is on',
      story: 'The furnace is out cold and the wall display is blank. The breaker is on and the cabinet light works. I think the board fuse has blown, that is what the last man said.',
      parts: [p('supply', 0, 1, 'House power'), p('fuse', 1, 1, 'Breaker', [0]), p('switch', 2, 1, 'Service switch', [1], { on: 1 }), p('load', 3, 2, 'Cabinet light', [2]),
        p('fuse', 3, 1, 'Door switch', [2]), p('regulator', 4, 1, 'Transformer', [4]), p('fuse', 5, 1, 'Board fuse', [5]), p('meter', 6, 1, 'Wall display', [6])],
      fault: [5, 'dead'], system: 'House power comes through the breaker and the service switch, which also feeds a service light in the cabinet. A safety on the blower door passes power on only while the door is in place. After it the 24-volt supply for the controls is made, and it leaves through a small fuse on the board and lights the wall display.',
      notes: ['Tip: a lit lamp rules out everything between the supply and that lamp.', 'Tip: when a customer names a part, test it like any other suspect.'] },
      { herring: 'Board fuse' }),
    // 2. The burner section alone. The gauge clears the gas side for free.
    flat('fp-igniter', [['Burner heat', 'dark'], ['Gas gauge', 'steady']], { title: 'Gas in the manifold, no flame',
      story: 'There is no burner heat at all. The gas gauge on the manifold reads normal. I would start with the flame sensor, a friend says they are always the problem.',
      parts: [p('supply', 0, 0, 'Igniter feed'), p('supply', 0, 2, 'Valve feed'), p('supply', 0, 4, 'Gas line'), p('wire', 1, 0, 'Igniter', [0]),
        p('and', 1, 3, 'Gas valve', [1, 2]), p('wire', 2, 3, 'Manifold', [4]), p('meter', 3, 4, 'Gas gauge', [5]), p('and', 3, 1, 'Burners', [3, 5]),
        p('wire', 4, 1, 'Flame sensor', [7]), p('load', 5, 1, 'Burner heat', [8])],
      fault: [3, 'dead'], system: 'A ceramic element glows when the board feeds it. The gas valve needs both its feed from the board and gas from the gas line; then it passes gas into the manifold, where a gauge shows it. The burners light when gas meets the glowing element, and a metal rod in the flame proves it before the heat goes on.',
      notes: ['Tip: look at the free readings first. A normal gauge rules out everything that feeds it.', 'Tip: when two things meet at one part, find out which of them arrived.'] },
      { herring: 'Flame sensor' }),
    // 3. The draft section alone. The draft at the flue clears the inducer; the signal stops at the switch, which has its relay.
    flat('fp-safety', [['Draft', 'steady'], ['Ready light', 'dark']], { title: 'A draft, but it never lights',
      story: 'The small fan runs and there is a draft at the flue, but the ready light on the board stays dark and the furnace never lights. I think the high limit has gone, the furnace is old.',
      parts: [p('supply', 0, 0, 'Line power'), p('supply', 0, 2, '24V supply'), p('buffer', 1, 2, 'Inducer relay', [1]), p('and', 2, 0, 'Inducer motor', [0, 2]),
        p('load', 3, 1, 'Draft', [3]), p('wire', 3, 0, 'Pressure hose', [3]), p('and', 4, 1, 'Pressure switch', [5, 2]), p('fuse', 5, 1, 'High limit', [6]),
        p('fuse', 6, 1, 'Rollout switch', [7]), p('meter', 7, 1, 'Ready light', [8])],
      fault: [5, 'dead'], system: 'The inducer relay runs from the 24-volt supply on a call for heat and runs the inducer motor from line power. The inducer pulls air up the flue, and that suction is carried to a switch that closes only when it feels the draft and has the relay signal. The signal then passes through two more safeties, one for overheating and one for flame out of place, and on to the board.',
      notes: ['Tip: walk the signal along its path. The fault sits between the last good reading and the first bad one.', 'Tip: on a long path, start in the middle, not at one end.'] },
      { herring: 'High limit' }),
    // 4. The blower section with the relay that feeds it. The motor needs two things; find which is missing.
    flat('fp-fan', [['Room vents', 'dark']], { title: 'Blower will not start',
      story: 'The burners light and then shut off, and no air comes from the room vents. The blower motor must have burnt out, it has been loud all winter.',
      parts: [p('supply', 0, 0, 'Heat signal'), p('supply', 0, 2, 'Line power'), p('supply', 0, 4, 'Return air'), p('and', 1, 1, 'Fan relay', [0, 1]),
        p('wire', 2, 1, 'Fan feed', [3]), p('wire', 3, 2, 'Run capacitor', [4]), p('and', 4, 1, 'Blower motor', [4, 5]), p('wire', 1, 4, 'Air filter', [2]),
        p('and', 5, 3, 'Blower wheel', [6, 7]), p('load', 6, 3, 'Room vents', [8])],
      fault: [3, 'dead'], system: 'When the burners are lit the board sends a heat signal to one of its own switches, which passes line power down a wire to the blower motor. The motor also needs the part that gives it its push, which sits on the same wire. The blower wheel then moves the return air that comes through the air filter out to the room vents.',
      notes: ['Tip: a part that needs two things stops when either is missing. Find which one before you blame the part.', 'Tip: prove a part has what it needs before you replace it.'] },
      { herring: 'Blower motor' }),
    // 5. Two neighbors: the board, and the burner section as a closed box. Read the box before you open it.
    flat('fp-valve', [['Burner heat', 'dark'], ['Board light', 'steady']], { title: 'Board light on, no flame',
      story: 'The board light is on but there is no burner heat. I bought an igniter already, a video said they always go.',
      parts: [p('supply', 0, 0, '24V supply'), p('supply', 0, 2, 'Safety signal'), p('supply', 0, 4, 'Gas line'), p('buffer', 1, 0, 'Board logic', [0]),
        p('meter', 2, 0, 'Board light', [3]), p('and', 2, 1, 'Igniter relay', [3, 1]), p('and', 2, 2, 'Gas relay', [3, 1]), p('wire', 3, 1, 'Igniter', [5]),
        p('and', 3, 3, 'Gas valve', [6, 2]), p('wire', 4, 3, 'Manifold', [8]), p('and', 5, 2, 'Burners', [7, 9]), p('wire', 6, 2, 'Flame sensor', [10]),
        p('load', 7, 2, 'Burner heat', [11])],
      modules: [{ id: 'burn', name: 'Burner section', line: 'The igniter, the valve and manifold, the burners and the flame sensor, behind the burner cover.', parts: [7, 8, 9, 10, 11] }],
      mlines: { 0: 'Burner section: where the gas burns, behind its cover.' },
      fault: [8, 'dead'], system: 'The board logic runs from the 24-volt supply and lights the board light. When the safety signal arrives, two relays on the board feed the two things the burners need: one that glows and one that lets the gas through. The second needs its feed and gas from the gas line; then gas reaches the manifold and lights on the glow. A metal rod in the flame proves it.',
      notes: ['Tip: read what goes into a closed box before you open it or swap it.', 'Tip: a lit board light proves the board has power, not that it is sending anything.'] },
      { herring: 'Igniter' })
  ] });
  if (node) module.exports = { furnaceTree: furnaceTree };
})(typeof window !== 'undefined' ? window : globalThis);
