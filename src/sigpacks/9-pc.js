/* Signal set: The PC that will not boot. The first deep system (src/levels.js): three levels, PC > Motherboard >
   Power stage, each its own small board. Each job is { id, skin, says, tree, rig, scene, move }: job.tree is the system
   tree the level screen plays; job.rig is the same tree flattened to one board with nested modules (KaputLevels.flatten),
   so the board screen can play it today. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var SC = node ? require('../signal-content.js') : root.KaputSignalContent;
  var LV = node ? require('../levels.js') : root.KaputLevels;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }

  // Board 0: the PC. Board 1: the motherboard. Board 2: its power stage.
  function pcTree(fault, title, story) {
    return { v: 3, title: title, story: story, author: 'Kaput', skin: 'electric', fault: fault, boards: [
      { id: 'PC', name: 'PC', line: 'The whole machine: power supply, motherboard, processor, memory, graphics, storage, display and fans.', parts: [
        p('supply', 0, 1, 'Power supply'), p('switch', 1, 1, 'Power button', [0], { on: 1 }), p('load', 2, 0, 'Power light', [1]),
        p('box', 2, 1, 'Motherboard', [1], { b: 1 }), p('port', 3, 0, 'CPU start', [3], { k: 0 }), p('port', 3, 1, 'Slot power', [3], { k: 1 }),
        p('port', 3, 2, 'Fan power', [3], { k: 2 }), p('buffer', 4, 0, 'CPU', [4]), p('wire', 4, 1, 'Memory', [5]), p('wire', 4, 2, 'Storage', [5]),
        p('load', 6, 3, 'Case fans', [15]), p('and', 5, 0, 'GPU', [7, 8]), p('load', 5, 2, 'Drive light', [9]), p('load', 6, 0, 'Display', [11]),
        p('wire', 4, 3, 'Fan cable', [6]), p('wire', 5, 3, 'Fan hub', [14])] },
      { id: 'MB', name: 'Motherboard', line: 'The main board: power stage, chipset, slots, firmware and the fan header.', outs: [5, 6, 7], parts: [
        p('in', 0, 1, 'PSU in', [], { k: 0 }), p('box', 1, 0, 'Power stage', [0], { b: 2 }), p('port', 2, 0, 'Core rail', [1], { k: 0 }),
        p('buffer', 1, 1, 'Chipset', [0]), p('buffer', 1, 2, 'Fan control', [0]), p('and', 3, 0, 'Firmware', [2, 3]), p('wire', 2, 1, 'Slots', [3]),
        p('wire', 2, 2, 'Fan header', [4])] },
      { id: 'PS', name: 'Power stage', line: 'Makes the processor core voltage: a regulator and its capacitors.', outs: [2], parts: [
        p('in', 0, 0, 'Rail in', [], { k: 0 }), p('regulator', 1, 0, 'VRM', [0]), p('filter', 2, 0, 'Capacitors', [1])] }] };
  }
  var LINES = {
    'Power supply': 'Power supply: turns wall power into the steady main rail the PC runs on.',
    'Power button': 'Power button: on the front of the case, it tells the power supply to turn the main rail on.',
    'Power light': 'Power light: on the case front, lit by the main rail.',
    'CPU': 'CPU: the processor. Once started it runs at full level, whatever small sag its supply has.',
    'Memory': 'Memory: the memory sticks in their slots.',
    'Storage': 'Storage: the drive, on a connector the board runs beside the slots.',
    'Case fans': 'Case fans: move air through the case; their speed follows what the fan hub gives them.',
    'Fan cable': 'Fan cable: the lead from the fan header on the motherboard to the fan hub.',
    'Fan hub': 'Fan hub: a small splitter in the case that shares one fan feed among the case fans.',
    'GPU': 'GPU: the graphics card. It puts out a picture when the processor runs and the memory answers.',
    'Drive light': 'Drive light: on the case front, lit while the drive has power.',
    'Display': 'Display: the monitor.',
    'Chipset': 'Chipset: runs the board and powers the slots.',
    'Fan control': 'Fan control: sets the case fan speed.',
    'Firmware': 'Firmware: starts the processor once the core rail and the chipset are both up.',
    'Slots': 'Slots: feed the memory and the storage.',
    'Fan header': 'Fan header: the connector the case fans plug into.',
    'VRM': 'VRM: the voltage regulator for the processor core.',
    'Capacitors': 'Capacitors: smooth the core voltage after the regulator.'
  };
  var SYSTEM = 'The power supply makes the main rail, and the power button switches it on. The motherboard takes that rail and makes the rest: its power stage makes the processor core rail, its chipset powers the slots, and its fan control drives the fan header, which a cable and a hub in the case carry on to the case fans. The processor starts only when the firmware sees both the core rail and the chipset. The graphics card needs the processor and the memory to put out a picture.';
  // The level screen shows each board's own text (the flat rig shows SYSTEM and NOTES).
  var BOARD_SYSTEM = {
    PC: SYSTEM + ' A box is read at its ports first: what you measure there is the same wire you meet inside.',
    MB: 'The main rail comes in from the power supply. The power stage makes the core rail from it, the chipset powers the slots, and the fan control drives the fan header. The firmware starts the processor only when the core rail and the chipset are both up.',
    PS: 'The regulator turns the main rail into the low core voltage. The capacitors after it smooth that voltage before it leaves the board. Nothing else on the motherboard feeds the processor core.'
  };
  var NOTES = ['Tip: a box is read at its ports first. Go inside only when the ports point there.',
    'Tip: what you measured outside a box is still there when you go in: the input of the board inside is the wire you read.'];
  var SCENES = {
    'pc-power': 'A desktop PC under a desk in a home office. The owner pressed the power button this morning and nothing happened at all. The wall socket works: a desk lamp plugged into it lights. Nothing was changed inside the case, and nobody has spilled anything.',
    'pc-picture': 'A family PC that was moved to another room over the weekend. It powers on, the case fans spin up and the drive light glows, but the monitor shows nothing and says it has no signal. The monitor cable was checked with a laptop and is fine.',
    'pc-restart': 'A gaming PC that runs fine at the desktop. As soon as a game starts, the picture breaks up for a moment and the whole machine restarts, sometimes after a minute, sometimes after ten. It is about four years old and has never been opened.',
    'pc-hot': 'An office PC in a sunny corner. Over the last month it has grown slow in the afternoons, and the case feels warm on top. The case fans are quiet, much quieter than they used to be. The dust filters were cleaned last week.'
  };
  var MOVES = { 'pc-power': 'walk', 'pc-picture': 'twoneeds', 'pc-restart': 'shape', 'pc-hot': 'ports' };
  // Planned grade (docs/plan-shops.md section 3): a small deep system; restarts under load and the ports job are 4.
  var GRADES = { 'pc-power': 2, 'pc-hot': 3, 'pc-restart': 4, 'pc-picture': 4 };
  function job(id, fault, title, story, says) {
    var tree = pcTree(fault, title, story);
    var F = LV.flatten(tree), rig = F.rig, parts = {};
    rig.parts.forEach(function (q, i) { parts[i] = LINES[q.n]; });
    rig.skin = 'electric';
    rig.manual = { system: SYSTEM, modules: { 0: 'Motherboard: the main board; every other part plugs into it.', 1: 'Power stage: makes the processor core voltage.' }, parts: parts, notes: NOTES };
    tree.boards.forEach(function (bd) {
      var bp = {};
      bd.parts.forEach(function (q, i) { if (LINES[q.n]) bp[i] = LINES[q.n]; });
      bd.manual = { system: BOARD_SYSTEM[bd.id] || bd.line, parts: bp };
    });
    var j = { id: id, skin: 'electric', says: says, tree: tree, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'pc-power': ['How a PC gets its power',
      'The power supply in the case turns wall power into the low, steady voltages the PC runs on. The power button does not switch wall power: it signals the supply to turn its main outputs on. The motherboard then feeds the processor, the slots, the memory, the drive and the fan header from those outputs.\n\n' +
      'The power supply had died, so nothing came out of it at all: no power light, no fans, no picture. Everything in the PC is downstream of it, which is why the first reading at the supply output splits the problem in two. The lamp in the same wall socket cleared the outlet. A technician checks the switch on the back of the supply and the cable, then tests the supply with a supply tester or swaps in a known good one.\n\n' +
      'Never open a power supply. Its capacitors can hold a dangerous charge long after it is unplugged.'],
    'pc-hot': ['Why a PC slows down when it gets hot',
      'The motherboard fan control sets the speed of the case fans through the fan header they plug into. The fans pull cool air in and push warm air out past the processor and the other chips. A processor protects itself from heat by slowing down, which is called throttling.\n\n' +
      'The fan header was putting out too little, so the fans barely turned, and warm air built up in the case. In the sunny afternoons the processor got hot enough to throttle, so the PC slowed down. The reading where the header leaves the motherboard was already low, which cleared the fan cable and the hub in the case. A technician reads the fan speeds and temperatures in the firmware setup screen or a monitoring tool, then moves a fan to another header. If it runs fast there, the first header is the fault.\n\n' +
      'Check the fan settings in the firmware before replacing parts. A fan curve set too quiet looks the same.'],
    'pc-restart': ['How the processor gets its core voltage',
      'The processor needs a very low, very steady core voltage, often around 1 volt, and it draws far more current under load than at rest. The power stage on the motherboard makes it: the VRM, a voltage regulator module, converts the main rail down, and a bank of capacitors smooths the result.\n\n' +
      'After four years of heat, the capacitors were failing, so the core voltage carried a ripple that grew under load. When a game started, the processor drew hard, the ripple got worse, and the machine crashed and restarted. The power light and the drive light stayed steady because the main rail was fine. Only a scope on the core rail shows the ripple, since a meter reads the average. A technician also looks for capacitors with bulging tops or leaking.\n\n' +
      'On this board the steady lights cleared the main rail. On a real PC a tired power supply can do the same thing, so it gets tested too.'],
    'pc-picture': ['How a PC starts its processor',
      'When the PC powers on, the firmware on the motherboard waits until the processor core voltage and the chipset are both up, then starts the processor. The processor then sets up the memory, and the graphics card puts out a picture only once the processor is running and the memory answers.\n\n' +
      'The firmware had failed, so the processor never started, and there was no picture. The move to another room was a coincidence: nothing had come loose. The fans, the power light and the drive light all run from the main supply and the slots, so they worked anyway. The core rail read fine, which cleared the power stage. A technician reads the debug lights or beep codes many motherboards have, which show the start stage reached. Clearing the firmware settings or reloading the firmware often brings it back.\n\n' +
      'After a PC has been moved, reseat the memory and the graphics card first. A knock can unseat them.']
  };

  SC.addSet({ id: 'pc', area: 'Machines and tech', title: 'The PC that will not boot', blurb: 'A whole PC as levels: the machine, its motherboard, and the power stage on it. Read the ports of a unit before you go inside.', jobs: [
    // 1. Top level only: the first reading upstream of everything splits the two suspects.
    job('pc-power', [0, 0, 'dead'], 'No power at all', 'Pressed the power button and nothing happens. The power light stays dark, the case fans are still and the display is dark.',
      [['Power light', 'dark'], ['Case fans', 'dark'], ['Display', 'dark']]),
    // 2. Two levels: four parts can slow the fans, two on the motherboard and two in the case. The fan port on the top
    // board says which side; here it reads low, so the split is inside the motherboard.
    job('pc-hot', [1, 7, 'weak'], 'Slow and hot', 'It runs slow and hot. The case fans barely turn, while the power light and the display look normal.',
      [['Case fans', 'dim'], ['Power light', 'steady'], ['Display', 'steady']]),
    // 3. Three levels: only a scope shows the ripple, and only one part in the tree can make it.
    job('pc-restart', [2, 2, 'noisy'], 'Random restarts under load', 'Under load it restarts at random. The display flickers just before it goes, while the power light and the drive light stay steady.',
      [['Display', 'flickering'], ['Power light', 'steady'], ['Drive light', 'steady']]),
    // 4. Two levels: the CPU start port says the motherboard; inside, the core rail clears the power stage.
    job('pc-picture', [1, 5, 'dead'], 'Powers on, no picture', 'It powers on: the power light is on, the case fans spin and the drive light is on. The display stays dark.',
      [['Power light', 'steady'], ['Case fans', 'steady'], ['Drive light', 'steady'], ['Display', 'dark']])
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
