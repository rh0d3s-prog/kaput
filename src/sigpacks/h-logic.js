/* Signal set: Plant floor, the Logic shop's hard set (grades 3 and 4) beside The logic bench (c-logic.js). A safety
   relay that refuses to reset, a monitor that trips because it is right, a selector that mixes its two feeds, a
   two-out-of-three vote with one transmitter out, five valves on one fuse, and two lines that share a speed signal.
   Each job is { id, skin, says, rig, herring?, scene, move, grade, how }, as in c-logic.js. Ids are stable: saved
   progress is keyed by them. Pars are pinned in test/fixtures/hard/logic.json. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, scene, how, rig, herring) {
    rig.skin = 'electric';
    var j = { id: id, skin: 'electric', says: says, rig: rig, scene: scene, move: move, grade: grade, how: { h: how[0], b: how[1] } };
    if (herring) j.herring = herring;
    return j;
  }

  SC.addSet({ id: 'hard-logic', shop: 'logic', area: 'Machines and tech', title: 'Plant floor', blurb: 'Interlocks, voters and permits that do as they were wired, not as they were meant.', jobs: [

    // The feedback loop of a safety relay: it will not arm while either contactor still says it is pulled in.
    job('hlg-reset', 3, 'inputs', [['Ready lamp', 'dark'], ['Stop lamp', 'steady']],
      'A robot cell at a window factory. Two contactors in a row feed the robot, so that one can cut the power if the other does not let go. Since Monday the cell cannot be armed after a stop. The last shift has already put in a new safety relay, and the new one behaves exactly like the old one. The emergency stop is pulled out, and a helper is holding the reset button for you.',
      ['A safety relay checks its contactors before it arms',
        'Two contactors in a row give two chances to cut the power. If one welds shut, the other still stops the robot, and nobody notices. So each contactor sends a feedback signal while it is pulled in, and the safety relay arms only if both signals are gone before a start.\n\n' +
        'Contactor K2 had welded. The stop worked, because K1 let go, and then the relay refused to arm. It was doing its job. The release check gave nothing, and reading the two feedback signals showed which contactor was still reporting in.\n\n' +
        'When a new safety part acts just like the old one, believe it, and find out what it is being told.'],
      { title: 'New safety relay will not arm',
        story: 'The robot cell will not arm. The stop lamp is lit, so the emergency stop is fine, but the ready lamp never comes on. The safety relay is brand new. Did they send me a dud?',
        parts: [p('supply', 0, 2, 'Control power'), p('switch', 1, 0, 'Contactor K1', [0], { on: 0 }), p('switch', 1, 1, 'Contactor K2', [0], { on: 0 }),
          p('wire', 2, 0, 'K1 feedback', [1]), p('wire', 2, 1, 'K2 feedback', [2]), p('nor', 3, 1, 'Release check', [3, 4]),
          p('switch', 1, 3, 'Reset button', [0], { on: 1 }), p('switch', 1, 4, 'Emergency stop', [0], { on: 1 }), p('wire', 2, 4, 'Stop wire', [7]),
          p('and', 4, 2, 'Safety relay', [5, 6, 8]), p('load', 5, 2, 'Ready lamp', [9]), p('load', 3, 4, 'Stop lamp', [8])],
        modules: [], fault: [2, 'stuck'],
        manual: {
          system: 'Two contactors in a row carry the robot power. Each has a small feedback contact that sends a signal while that contactor is pulled in, and you can push either one in by hand. The release check gives a signal only while both feedback signals are gone. The safety relay arms, and lights the ready lamp, only with three things at once: the release check, the reset button and the emergency stop pulled out.',
          modules: {},
          parts: { 0: 'Control power: the supply for the control circuit.', 1: 'Contactor K1: the first contactor, released. Its feedback contact sends a signal while it is pulled in.',
            2: 'Contactor K2: the second contactor, released. Its feedback contact sends a signal while it is pulled in.', 3: 'K1 feedback: the wire from the first feedback contact.',
            4: 'K2 feedback: the wire from the second feedback contact.', 5: 'Release check: gives a signal only while neither feedback signal is there.',
            6: 'Reset button: the blue button, held in.', 7: 'Emergency stop: sends a signal while it is pulled out.', 8: 'Stop wire: the wire from the emergency stop.',
            9: 'Safety relay: arms only with all three of its signals.', 10: 'Ready lamp: lit while the cell is armed.', 11: 'Stop lamp: lit while the emergency stop signal arrives.' },
          notes: ['Tip: a part that refuses may be right to refuse. Read each thing it asks for before you change it again.',
            'Symptom: the cell will not arm after a stop. Causes: any one of the three signals the relay asks for, or the relay.'] } },
      'Safety relay'),

    // The selector runs from its hand side while it is set to auto: its two feeds touch inside.
    job('hlg-handauto', 3, 'flip', [['Transfer pump', 'steady']],
      'A chemical store with a pump that moves rinse water to an outside tank. In auto, a float or the control room can call for it. In hand, the operator starts it from the panel. The night shift runs it in hand, then turns the key back to auto and goes home. By morning the outside tank has run over. Right now the key is on auto, the outside tank is full and nobody is calling for water.',
      ['When auto follows the hand side',
        'A hand and auto selector passes one of two feeds, and a third signal says which. The two feeds are supposed to stay apart inside it. If they touch, the pump runs whenever either side is asking, and the key no longer decides anything.\n\n' +
        'It looked like a pump that would not stop in auto. But in auto with the hand start released it did stop. It only ran because the night shift left the hand start on, which does no harm when the selector is good. Two things had to be true at once, and each one alone looked fine.\n\n' +
        'Work each input with the others held still. A key that is in the right place proves nothing about what is inside the switch.'],
      { title: 'Pump runs with the key on auto',
        story: 'The transfer pump keeps running with the key on auto and the outside tank full. The float must be hung up, so I shook it, and it made no difference.',
        parts: [p('supply', 0, 2, 'Control power'), p('switch', 1, 0, 'Tank float', [0], { on: 0 }), p('switch', 1, 1, 'Remote start', [0], { on: 0 }), p('switch', 1, 3, 'Hand start', [0], { on: 1 }),
          p('switch', 1, 4, 'Mode key', [0], { on: 0 }), p('or', 2, 0, 'Call relay', [1, 2]), p('wire', 3, 0, 'Call wire', [5]), p('wire', 2, 3, 'Hand wire', [3]),
          p('sel', 4, 2, 'Mode selector', [6, 7, 4]), p('buffer', 5, 2, 'Contactor', [8]), p('load', 6, 2, 'Transfer pump', [9])],
        modules: [], fault: [8, 'bridge'],
        manual: {
          system: 'The pump has two feeds. The auto feed comes from a relay that answers to the tank float or the control room. The hand feed comes from the hand start on the panel. A key picks between them: with the key on auto there is no key signal and the auto feed goes through, and with the key on hand the hand feed does. A contactor runs the pump from whichever feed goes through.',
          modules: {},
          parts: { 0: 'Control power: the supply for the control circuit.', 1: 'Tank float: sends a signal while the outside tank is low. It is full now.', 2: 'Remote start: the control room call, off.',
            3: 'Hand start: the start switch on the panel, left on.', 4: 'Mode key: gives a signal on hand, none on auto. It is on auto.', 5: 'Call relay: passes on a call from the float or the control room.',
            6: 'Call wire: the wire that brings the auto feed.', 7: 'Hand wire: the wire that brings the hand feed.', 8: 'Mode selector: passes the auto feed while the key signal is absent, and the hand feed while it is present.',
            9: 'Contactor: runs the pump from the feed it is given.', 10: 'Transfer pump: moves rinse water to the outside tank.' },
          notes: ['Tip: list everything that could ask the pump to run, then take the requests away one at a time.',
            'Symptom: the pump running in auto with no call. Causes: a call nobody made, the key signal, or what comes after them.'] } },
      'Tank float'),

    // The monitor trips because the control supply really is over its setting. New monitors do not cure that.
    job('hlg-monitor', 3, 'upstream', [['Conveyor', 'flickering'], ['Screen', 'steady']],
      'A bottling plant that moved into a bigger building over the holidays, with all its machines. The electricians hooked everything up in one weekend. Since then one conveyor runs, stops for a second and runs again, all shift long. A voltage monitor in the cabinet guards the controls and cuts out when it does not like what it gets. It has been replaced twice. Each new one settled things for a day.',
      ['The part that trips is often the one telling the truth',
        'A voltage monitor passes the control supply along while it is within its setting, and cuts out and back in when it is over. It had been changed twice, because it was the part seen tripping. Each new one then met the same high supply.\n\n' +
        'The plant had moved to a building with a higher line voltage, and the control transformer was still wired for the old voltage, on its old tap, so everything after it ran too high. The screen looked fine because it has its own supply that levels out whatever it is fed. The only honest witness was the monitor.\n\n' +
        'Before you replace a part that protects, measure what it is protecting against. When machines move buildings, check the transformer taps first.'],
      { title: 'Third voltage monitor in a month',
        story: 'The conveyor cuts in and out all shift. I have put in two new voltage monitors, and each time it ran fine for a day. The screen is steady, so the supply has to be good.',
        parts: [p('supply', 0, 2, 'Line power'), p('switch', 1, 2, 'Disconnect', [0], { on: 1 }), p('regulator', 2, 2, 'Transformer', [1]), p('wire', 3, 2, 'Control wire', [2]),
          p('limit', 4, 2, 'Voltage monitor', [3]), p('switch', 4, 3, 'Run switch', [3], { on: 1 }), p('and', 5, 2, 'Run gate', [4, 5]), p('buffer', 6, 2, 'Contactor', [6]),
          p('load', 7, 2, 'Conveyor', [7]), p('regulator', 4, 0, 'Screen supply', [3]), p('load', 5, 0, 'Screen', [9])],
        modules: [], fault: [2, 'high'], kills: [{ p: 4 }],
        manual: {
          system: 'Line power goes through the disconnect to a unit that steps it down for the controls. One wire carries that control supply to the voltage monitor, the run switch and a separate supply for the operator screen. The monitor passes the control supply on while it is within its setting, and over the setting it cuts out and back in. The run gate needs the monitor and the run switch together, and the contactor then runs the conveyor.',
          modules: {},
          parts: { 0: 'Line power: the building supply.', 1: 'Disconnect: the main switch on the cabinet, on.', 2: 'Transformer: steps the building supply down to a normal control supply.',
            3: 'Control wire: carries the control supply to everything in the cabinet.', 4: 'Voltage monitor: passes the control supply on, set to normal. Over that, it cuts out and back in.',
            5: 'Run switch: the operator run switch, on.', 6: 'Run gate: needs the monitor and the run switch.', 7: 'Contactor: runs the conveyor at full strength from the gate signal.',
            8: 'Conveyor: the conveyor motor.', 9: 'Screen supply: gives the screen a normal, steady feed whatever comes in.', 10: 'Screen: the operator screen.' },
          notes: ['Tip: a part that cuts out to protect something has seen something. Measure what it sees before you replace it.',
            'Symptom: the conveyor cutting in and out. Causes: a contact that makes and breaks, or a monitor that has a reason to trip.'] } },
      'Voltage monitor'),

    // Two out of three with one transmitter out for calibration: the vote needs both of the others, and hears one.
    job('hlg-spare', 4, 'inputs', [['Burner', 'dark'], ['Lamp B', 'steady']],
      'A steam boiler at a paper mill. Three transmitters watch the water in the drum, and the burner may fire while at least two of them see water. That way one can be taken out for calibration with the boiler on line. Every year the instrument technician pulls transmitter A, and this year the burner went out the moment the plug left the socket. The level in the sight glass has not moved.',
      ['The spare you never had',
        'A two-out-of-three vote needs any two. With all three transmitters in, it can lose one and carry on, so it can also hide that one of its own inputs has gone deaf. The boiler had run for months on A and B alone.\n\n' +
        'Pulling A for calibration was the first time since then that the vote truly needed C. C was reading the water and its signal arrived at the voter. The voter did nothing with it. Putting A back and pulling B in its place gave the same trip, and pulling C changed nothing at all.\n\n' +
        'Spares have to be proven one at a time. A signal that arrives may still not be counted.'],
      { title: 'One out for calibration, boiler trips',
        story: 'I unplugged transmitter A to calibrate it and the burner went out. Two are supposed to be enough. Lamp B is lit, and C has never given any trouble. What did I do wrong?',
        parts: [p('supply', 0, 1, 'Drum level'), p('switch', 1, 0, 'Transmitter A', [0], { on: 0 }), p('switch', 1, 1, 'Transmitter B', [0], { on: 1 }), p('switch', 1, 2, 'Transmitter C', [0], { on: 1 }),
          p('wire', 2, 0, 'Wire A', [1]), p('wire', 2, 1, 'Wire B', [2]), p('wire', 2, 2, 'Wire C', [3]), p('vote', 4, 1, 'Voter', [4, 5, 6]),
          p('load', 3, 0, 'Lamp B', [5]), p('supply', 0, 4, 'Control power'), p('switch', 1, 4, 'Fuel key', [9], { on: 1 }), p('wire', 5, 1, 'Level permit', [7]),
          p('and', 6, 2, 'Firing relay', [11, 10]), p('load', 7, 2, 'Burner', [12])],
        modules: [], fault: [7, 'deaf3'],
        manual: {
          system: 'Three transmitters watch the same drum, each on its own plug and wire. A voting unit passes on the middle of the three readings, so it gives a signal while any two of them see water. One lamp shows the reading of B where it arrives. The firing relay lights the burner only with the level permit and the fuel key together.',
          modules: {},
          parts: { 0: 'Drum level: the water in the steam drum, which all three transmitters measure. The sight glass shows it normal.', 1: 'Transmitter A: the first transmitter, unplugged for calibration.', 2: 'Transmitter B: the second transmitter, plugged in.',
            3: 'Transmitter C: the third transmitter, plugged in.', 4: 'Wire A: from the first transmitter.', 5: 'Wire B: from the second transmitter.', 6: 'Wire C: from the third transmitter.',
            7: 'Voter: gives the middle of its three readings, so any two that agree win.', 8: 'Lamp B: lit by the reading on wire B.', 9: 'Control power: the supply for the burner controls.',
            10: 'Fuel key: the fuel enable key, on.', 11: 'Level permit: the wire from the vote to the firing relay.', 12: 'Firing relay: needs the level permit and the fuel key.', 13: 'Burner: the main burner.' },
          notes: ['Tip: with three that vote, take each one out in turn. Any two have to be enough, not just one lucky pair.',
            'Symptom: the burner off with one transmitter out. Causes: one of the other two not counted, or anything after the vote.'] } },
      'Transmitter A'),

    // Five valves on one fuse. Two run weak and an alarm is lit; the trouble is on a wire whose valve is not even in use.
    job('hlg-valves', 4, 'neighbor', [['Alarm lamp', 'steady'], ['Clamp valve', 'dim'], ['Blow valve', 'dim']],
      'A packing machine that clamps a box, blows it open, and then rejects it or lifts it and stacks it. Five small air valves do the work, all on one fuse, and their wires run through one box on the moving arm. The machine has sat in setup since lunch with an alarm lit. The clamp and blow outputs are on. The other three are off, as they are in setup. An apprentice has been told to order two new valves.',
      ['A wire can pull its neighbors down while its valve is off',
        'All five valve wires are fed from one fuse, and each wire is live whether its valve is being used or not. One wire that touches the frame passes nothing on and drags down the point it shares with the rest.\n\n' +
        'So the two valves that were in use went weak, and the low supply check lit its alarm. The reject wire, rubbed through by the moving arm, belonged to a valve that was off and that nobody suspected. The supply itself measured fine. Turning on the idle outputs one at a time showed which valve got nothing at all.\n\n' +
        'When two healthy parts go weak together, look at what else shares their feed, the idle ones first.'],
      { title: 'Two weak valves and an alarm',
        story: 'The clamp valve and the blow valve have both gone lazy, and the alarm lamp says low supply. Two valves at once is odd, but they are the same age. Order two?',
        parts: [p('supply', 0, 0, 'Reference'), p('switch', 1, 0, 'Check key', [0], { on: 1 }), p('supply', 0, 3, 'Valve supply'), p('wire', 1, 3, 'Valve cable', [2]), p('fuse', 2, 3, 'Valve fuse', [3]),
          p('cmp', 4, 0, 'Low check', [1, 4]), p('wire', 3, 1, 'Clamp wire', [4]), p('wire', 3, 2, 'Blow wire', [4]), p('wire', 3, 3, 'Lift wire', [4]), p('wire', 3, 4, 'Reject wire', [4]), p('wire', 3, 5, 'Stack wire', [4]),
          p('switch', 5, 1, 'Clamp output', [6], { on: 1 }), p('switch', 5, 2, 'Blow output', [7], { on: 1 }), p('switch', 5, 3, 'Lift output', [8], { on: 0 }), p('switch', 5, 4, 'Reject output', [9], { on: 0 }), p('switch', 5, 5, 'Stack output', [10], { on: 0 }),
          p('load', 6, 1, 'Clamp valve', [11]), p('load', 6, 2, 'Blow valve', [12]), p('load', 6, 3, 'Lift valve', [13]), p('load', 6, 4, 'Reject valve', [14]), p('load', 6, 5, 'Stack valve', [15]), p('load', 5, 0, 'Alarm lamp', [5])],
        modules: [{ id: 'armbox', name: 'Arm box', line: 'The five valve wires, in a screwed box on the moving arm.', parts: [6, 7, 8, 9, 10] }],
        fault: [9, 'short'],
        manual: {
          system: 'One supply feeds five air valves through a cable and one fuse. Five wires leave the fuse through the box on the arm, and each goes to its own output and then its valve, so a wire is live even while its output is off. The low check compares the supply after the fuse with a fixed reference, and lights the alarm lamp while the supply is the lower of the two. Its key turns the check on and off.',
          modules: { armbox: 'Arm box: the five valve wires, in a screwed box on the moving arm. Test from outside: all five wires.' },
          parts: { 0: 'Reference: a fixed normal level for the check to work from.', 1: 'Check key: turns the low supply check on.', 2: 'Valve supply: the supply for all five valves.', 3: 'Valve cable: brings the valve supply to the fuse.',
            4: 'Valve fuse: protects the valve supply.', 5: 'Low check: gives a signal while the reference is above the valve supply.', 6: 'Clamp wire: fuse to the clamp output.', 7: 'Blow wire: fuse to the blow output.',
            8: 'Lift wire: fuse to the lift output.', 9: 'Reject wire: fuse to the reject output.', 10: 'Stack wire: fuse to the stack output.', 11: 'Clamp output: turns the clamp valve on and off. It is on.',
            12: 'Blow output: turns the blow valve on and off. It is on.', 13: 'Lift output: turns the lift valve on and off. It is off in setup.', 14: 'Reject output: turns the reject valve on and off. It is off in setup.',
            15: 'Stack output: turns the stack valve on and off. It is off in setup.', 16: 'Clamp valve: closes the clamp.', 17: 'Blow valve: blows the box open.', 18: 'Lift valve: raises a box to the stacker.',
            19: 'Reject valve: pushes a box off the line.', 20: 'Stack valve: drops a box on the stack.', 21: 'Alarm lamp: lit while the check finds the supply low.' },
          notes: ['Tip: parts that go weak together share something. List what hangs on the same fuse, in use or not.',
            'Symptom: two valves weak with the alarm lit. Causes: the supply they share, or something that pulls it down.'] } },
      'Clamp valve'),

    // Two lines follow one speed signal. A meter reads both alike; the pattern on one of them is not the same.
    job('hlg-speed', 4, 'compare', [['Left line', 'steady'], ['Right line', 'flickering']],
      'A snack plant with two packing lines side by side, built the same year from the same drawings. One speed signal sets both, each through its own isolator and its own drive. The one on the right has surged up and down since a new cable tray went in. Its drive, its motor and its gearbox have all been swapped with spares. The one on the left runs as smooth as the day it was built.',
      ['A meter shows how much, not how clean',
        'A drive follows its speed signal, whatever is riding on it. On a meter the speed signal on the right line read the same as on the left, so everyone moved on to the drive and the motor. A scope showed the difference: noise on one of them.\n\n' +
        'The isolator cleans up noise that comes in before it, so the trouble had to be picked up after it. The new tray had put the speed wire of the right line close beside the motor cables, and it picked up the switching noise of every drive in the room.\n\n' +
        'With a healthy twin beside you, read the same point on both. Where the two first differ is where to look. Keep signal wires out of the tray with motor cables.'],
      { title: 'One line surges, its twin does not',
        story: 'The right line speeds up and slows down all day while the left line holds steady on the same speed signal. We have already swapped the drive and the motor. What is left?',
        compare: 1,
        parts: [p('supply', 0, 2, 'Reference'), p('switch', 1, 2, 'Speed dial', [0], { on: 1 }), p('regulator', 2, 1, 'Left isolator', [1]), p('regulator', 2, 3, 'Right isolator', [1]),
          p('wire', 3, 1, 'Left wire', [2]), p('wire', 3, 3, 'Right wire', [3]), p('supply', 0, 5, 'Control power'), p('switch', 1, 5, 'Run switch', [6], { on: 1 }),
          p('wire', 3, 2, 'Left run', [7]), p('wire', 3, 5, 'Right run', [7]), p('and', 4, 1, 'Left drive', [4, 8]), p('and', 4, 3, 'Right drive', [5, 9]),
          p('wire', 5, 1, 'Left cable', [10]), p('wire', 5, 3, 'Right cable', [11]), p('load', 6, 1, 'Left line', [12]), p('load', 6, 3, 'Right line', [13])],
        modules: [], fault: [5, 'noisy'],
        manual: {
          system: 'One dial sets the speed of both lines. Its signal splits to an isolator for each line, which passes the level on clean, and then a wire carries it to that line\'s drive. Each drive also needs a run signal down its own wire. The drive turns its motor at the speed it is told, and the motor copies whatever is riding on that signal.',
          modules: {},
          parts: { 0: 'Reference: the supply for the speed signal.', 1: 'Speed dial: the dial both lines share, on.', 2: 'Left isolator: gives the left line a normal signal, and cleans what comes in.', 3: 'Right isolator: gives the right line a normal signal, and cleans what comes in.',
            4: 'Left wire: isolator to the drive, left line.', 5: 'Right wire: isolator to the drive, right line.', 6: 'Control power: the supply for the run signal.', 7: 'Run switch: starts both lines, on.',
            8: 'Left run: run signal to the drive, left line.', 9: 'Right run: run signal to the drive, right line.', 10: 'Left drive: needs the speed signal and the run signal.', 11: 'Right drive: needs the speed signal and the run signal.',
            12: 'Left cable: drive to motor, left line.', 13: 'Right cable: drive to motor, right line.', 14: 'Left line: the packing line that runs smoothly.', 15: 'Right line: its twin, built from the same drawings.' },
          notes: ['Tip: two lines built alike are their own reference. Read the same point on both, and look at the pattern as well as the level.',
            'Symptom: one line surging, its twin smooth. Causes: anything only that line has.'] } },
      'Right drive')
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
