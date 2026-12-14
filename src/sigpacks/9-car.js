/* Signal set: The whole car. A deep system (src/levels.js): the car you stand at, and the systems you click down into.
   Car > Starting system > Starter relay circuit; Car > Engine > Fuel pump circuit, Alternator and Cooling fan;
   Car > Lighting. Eight boards, three levels. Every job shares one tree (carTree): only the fault, the title and the
   story change. Each job is { id, skin, says, tree, scene, move }: a car this size does not fit one board
   (KaputLevels.flatten gives null), so the jobs carry no flat rig and the level screen plays job.tree. The charging
   system lives on the engine board, as the alternator box: a board is eight columns wide, and starter, engine and
   alternator feed each other in that order. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var SC = node ? require('../signal-content.js') : root.KaputSignalContent;
  var LV = node ? require('../levels.js') : root.KaputLevels;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }

  // Board 0: the car. 1: starting system, 2: its starter relay circuit. 3: engine, 4: its fuel pump circuit, 5: its
  // alternator, 6: its cooling fan. 7: lighting. Switches: the key (on), the light switch and the A/C switch (off).
  function carTree(fault, title, story) {
    return { v: 3, title: title, story: story, author: 'Kaput', skin: 'car', fault: fault, boards: [
      { id: 'CAR', name: 'Car', parts: [
        p('supply', 0, 2, 'Battery'), p('wire', 1, 2, 'Terminals', [0]), p('switch', 2, 0, 'Light switch', [1], { on: 0 }),
        p('switch', 2, 3, 'Key', [1], { on: 1 }), p('box', 3, 0, 'Lighting', [1, 2], { b: 7 }), p('port', 4, 0, 'Left beam', [4], { k: 0 }),
        p('port', 4, 1, 'Right beam', [4], { k: 1 }), p('load', 5, 0, 'Headlight L', [5]), p('load', 5, 1, 'Headlight R', [6]),
        p('box', 3, 2, 'Starting', [1, 3], { b: 1 }), p('port', 4, 2, 'Starter drive', [9], { k: 0 }), p('load', 5, 2, 'Cranking', [10]),
        p('load', 3, 4, 'Dash lights', [3]), p('switch', 3, 5, 'A/C switch', [3], { on: 0 }), p('box', 5, 4, 'Engine', [3, 10, 13], { b: 3 }),
        p('port', 6, 2, 'Engine speed', [14], { k: 0 }), p('port', 6, 3, 'Charge line', [14], { k: 1 }), p('port', 6, 4, 'Lamp signal', [14], { k: 2 }),
        p('port', 6, 5, 'Fan drive', [14], { k: 3 }), p('meter', 7, 2, 'Tachometer', [15]), p('meter', 7, 3, 'Charge gauge', [16]),
        p('load', 7, 4, 'Charge lamp', [17]), p('load', 7, 5, 'Cooling fan', [18])] },
      { id: 'START', name: 'Starting system', outs: [9], parts: [
        p('in', 0, 0, 'Battery feed', [], { k: 0 }), p('in', 0, 2, 'Start feed', [], { k: 1 }), p('wire', 1, 0, 'Battery cable', [0]),
        p('fuse', 1, 1, 'Starter fuse', [0]), p('wire', 1, 2, 'Neutral switch', [1]), p('box', 2, 2, 'Starter relay', [3, 4], { b: 2 }),
        p('port', 3, 2, 'Relay output', [5], { k: 0 }), p('and', 4, 1, 'Solenoid', [2, 6]), p('wire', 5, 1, 'Motor cable', [7]),
        p('wire', 6, 1, 'Starter motor', [8])] },
      { id: 'RELAY', name: 'Starter relay circuit', outs: [5], parts: [
        p('in', 0, 0, 'Contact feed', [], { k: 0 }), p('in', 0, 2, 'Coil feed', [], { k: 1 }), p('buffer', 1, 2, 'Relay coil', [1]),
        p('wire', 2, 2, 'Coil ground', [2]), p('and', 3, 1, 'Contacts', [0, 3]), p('wire', 4, 1, 'S wire', [4]), p('meter', 3, 3, 'Relay click', [3])] },
      { id: 'ENG', name: 'Engine', outs: [11, 14, 15, 16], parts: [
        p('in', 0, 0, 'Ignition feed', [], { k: 0 }), p('in', 0, 3, 'Starter turning', [], { k: 1 }), p('in', 0, 5, 'A/C request', [], { k: 2 }),
        p('buffer', 1, 0, 'Main relay', [0]), p('buffer', 1, 3, 'Crank sensor', [1]), p('box', 2, 0, 'Pump circuit', [3, 4], { b: 4 }),
        p('regulator', 2, 1, 'ECU power', [3]), p('port', 3, 0, 'Fuel pressure', [5], { k: 0 }), p('and', 3, 2, 'ECU', [6, 4]),
        p('and', 4, 1, 'Injectors', [7, 8]), p('buffer', 4, 3, 'Ignition coil', [8]), p('and', 5, 2, 'Cylinders', [9, 10]),
        p('box', 6, 3, 'Alternator', [0, 11], { b: 5 }), p('box', 6, 5, 'Fan circuit', [0, 11, 2], { b: 6 }),
        p('port', 7, 3, 'Alt output', [12], { k: 0 }), p('port', 7, 4, 'Lamp drive', [12], { k: 1 }), p('port', 7, 5, 'Fan output', [13], { k: 0 })] },
      { id: 'FUEL', name: 'Fuel pump circuit', outs: [6], parts: [
        p('in', 0, 0, 'Pump power', [], { k: 0 }), p('in', 0, 2, 'Pump control', [], { k: 1 }), p('fuse', 1, 0, 'Pump fuse', [0]),
        p('and', 2, 1, 'Pump relay', [2, 1]), p('fuse', 3, 1, 'Inertia switch', [3]), p('wire', 4, 1, 'Pump wiring', [4]),
        p('wire', 5, 1, 'Fuel pump', [5])] },
      { id: 'ALT', name: 'Alternator', outs: [7, 9], parts: [
        p('in', 0, 0, 'Field feed', [], { k: 0 }), p('in', 0, 2, 'Engine turning', [], { k: 1 }), p('regulator', 1, 0, 'Regulator', [0]),
        p('wire', 1, 2, 'Drive belt', [1]), p('and', 2, 1, 'Rotor', [2, 3]), p('wire', 3, 1, 'Stator', [4]), p('wire', 4, 1, 'Diodes', [5]),
        p('wire', 5, 1, 'Charge wire', [6]), p('not', 5, 2, 'Lamp driver', [6]), p('and', 6, 2, 'Lamp circuit', [0, 8])] },
      { id: 'FAN', name: 'Fan circuit', outs: [7], parts: [
        p('in', 0, 0, 'Fan power', [], { k: 0 }), p('in', 0, 2, 'Engine heat', [], { k: 1 }), p('in', 0, 4, 'A/C signal', [], { k: 2 }),
        p('fuse', 1, 0, 'Fan fuse', [0]), p('sensor', 1, 2, 'Coolant sensor', [1]), p('or', 3, 3, 'Fan control', [9, 2]),
        p('and', 4, 1, 'Fan relay', [8, 5]), p('wire', 5, 1, 'Fan wiring', [6]), p('wire', 2, 0, 'Fuse wire', [3]), p('wire', 2, 2, 'Sensor plug', [4])] },
      { id: 'LIGHT', name: 'Lighting', outs: [7, 8], parts: [
        p('in', 0, 0, 'Light power', [], { k: 0 }), p('in', 0, 2, 'Switch signal', [], { k: 1 }), p('wire', 1, 0, 'Supply wire', [0]),
        p('load', 1, 4, 'Dome light', [0]), p('fuse', 2, 0, 'Lights fuse', [2]), p('and', 3, 1, 'Light relay', [4, 1]),
        p('wire', 4, 1, 'Headlight splice', [5]), p('wire', 5, 0, 'Left feed', [6]), p('wire', 5, 2, 'Right feed', [6])] }] };
  }

  // The manual: how the healthy car works, board by board. It never says what is wrong.
  var BOARDS = {
    CAR: { line: 'The whole car as you find it: the battery, the key and the switches, the systems under the hood, and what the driver sees and hears.',
      system: 'The battery feeds the whole car through its terminals. The key powers the dash, the starting system and the engine, and the light switch asks the lighting system for the headlights. The starting system turns the engine over; the engine then runs on its own, makes the charging current and drives the cooling fan, and the gauges show how it is doing. Test a system at its ports first: what you measure there is the same wire you will find inside.' },
    START: { line: 'Turns the engine over: the heavy battery cable, the starter relay and its safety switch, the solenoid and the starter motor.',
      system: 'When the key is turned, the start feed runs through the neutral switch to the starter relay, and the relay passes fused battery power on to the solenoid. The solenoid needs both that signal from the relay and the heavy battery cable. Then it closes and feeds the starter motor through the motor cable, and the starter motor turns the engine over.' },
    RELAY: { line: 'The relay that switches the solenoid: a coil side that the key drives and a contact side that carries the power.',
      system: 'The coil side takes the start feed through the relay coil and its ground. When the coil gets power it pulls the contacts closed with a click you can hear. The closed contacts pass the fused battery feed on to the S wire and the solenoid.' },
    ENG: { line: 'The engine and what runs it: the main relay, the engine computer, fuel and spark, with the fuel pump circuit, the alternator and the cooling fan.',
      system: 'With the key on, the main relay feeds the fuel pump circuit and, through its own regulated supply, the engine computer. Once the starter turns the engine, the crank sensor tells the computer, which fires the injectors and the ignition coil; the same crank signal lets the fuel pump run. The cylinders run when fuel and spark arrive together. The running engine turns the alternator and heats the coolant for the cooling fan.' },
    FUEL: { line: 'Feeds the electric fuel pump in the tank: a fuse, a relay, a crash cut-off and the pump wiring.',
      system: 'The pump fuse takes power from the main relay. The pump relay closes only while the crank signal says the engine is turning, so the pump stops when the engine stops. The inertia switch opens in a hard knock to stop the fuel, and the pump wiring carries the power on to the pump in the tank.' },
    ALT: { line: 'Makes the charging current: the voltage regulator, the belt-driven rotor, the stator, the diodes, and the charge lamp driver.',
      system: 'The voltage regulator takes power from the key, feeds the magnet in the rotor and holds its strength steady. The drive belt turns the rotor, and the spinning magnet makes alternating current in the stator. The diodes turn it into steady charging current for the charge wire. While there is no output, the lamp driver lights the charge lamp.' },
    FAN: { line: 'Runs the electric fan behind the radiator: a fuse and its wire, the coolant sensor and its plug, the fan control and the fan relay.',
      system: 'The fan fuse takes power from the key and passes it down the fuse wire to the fan relay. The coolant sensor reports how hot the engine is through its plug, and the fan control asks for the fan when the engine is hot or the A/C is on, as fast as the stronger of the two asks for. The fan relay then feeds the fan through the fan wiring.' },
    LIGHT: { line: 'Turns the headlights on: the supply wire and its fuse, the relay the light switch drives, the shared splice and the left and right feeds.',
      system: 'Power comes straight from the battery side: the supply wire runs to the lights fuse, and a branch keeps the dome light on while a door is open. The lights fuse feeds the light relay, which closes when the light switch asks. Both headlights are fed through one headlight splice, which divides into the left and right feeds.' }
  };
  var LINES = {
    'Battery': 'Battery: the 12-volt battery that feeds the whole car.',
    'Terminals': 'Terminals: the battery clamps and the main cables that leave them; every circuit in the car runs through them.',
    'Light switch': 'Light switch: on the dash; it asks the lighting system for the headlights.',
    'Key': 'Key: the ignition switch; with the key on, the dash, the starting system and the engine get power.',
    'Headlight L': 'Headlight L: the left headlight.',
    'Headlight R': 'Headlight R: the right headlight.',
    'Cranking': 'Cranking: the engine turning over on the starter, as you hear it from the driver seat.',
    'Dash lights': 'Dash lights: the warning and gauge lights; they come on with the key.',
    'A/C switch': 'A/C switch: on the dash; with the A/C on, the cooling fan runs whatever the engine temperature.',
    'Tachometer': 'Tachometer: the engine speed gauge; it shows the engine running on its own.',
    'Charge gauge': 'Charge gauge: shows the charging current coming from the alternator.',
    'Charge lamp': 'Charge lamp: a dash warning lamp; it lights while the key is on and the alternator gives no output.',
    'Cooling fan': 'Cooling fan: the electric fan behind the radiator; its speed follows the fan control.',
    'Battery cable': 'Battery cable: the heavy cable from the battery to the solenoid; it carries the starter current.',
    'Starter fuse': 'Starter fuse: protects the feed to the starter relay contacts.',
    'Neutral switch': 'Neutral switch: on the gear selector; it lets the start feed through only in Park or Neutral.',
    'Solenoid': 'Solenoid: on the starter; it closes its heavy switch when the relay feeds it and the battery cable is live.',
    'Motor cable': 'Motor cable: the heavy strap from the solenoid to the starter motor.',
    'Starter motor': 'Starter motor: turns the engine over through the flywheel; its speed follows its supply.',
    'Relay coil': 'Relay coil: the electromagnet that pulls the contacts closed.',
    'Coil ground': 'Coil ground: the return path from the coil to the body.',
    'Contacts': 'Contacts: close when the coil gets power and pass the fused feed on.',
    'S wire': 'S wire: the small wire from the relay to the S post on the solenoid.',
    'Relay click': 'Relay click: the sound of the coil pulling the contacts over, as you hear it at the fuse box.',
    'Main relay': 'Main relay: switched by the key; it feeds the engine computer and the fuel pump circuit.',
    'Crank sensor': 'Crank sensor: reads the turning crankshaft and gives the computer a clean signal.',
    'ECU power': 'ECU power: the regulator inside the computer; it makes the steady supply the computer runs on.',
    'ECU': 'ECU: the engine computer; it fires the injectors and the coil once it has power and a crank signal.',
    'Injectors': 'Injectors: spray fuel when the computer fires them; how much depends on the fuel pressure.',
    'Ignition coil': 'Ignition coil: makes the spark each time the computer fires it.',
    'Cylinders': 'Cylinders: burn fuel and air; the engine runs when fuel and spark arrive together.',
    'Pump fuse': 'Pump fuse: protects the fuel pump circuit.',
    'Pump relay': 'Pump relay: closes when it has power and the crank signal.',
    'Inertia switch': 'Inertia switch: a crash cut-off in the trunk; a hard knock opens it.',
    'Pump wiring': 'Pump wiring: runs under the car to the tank, with a plug at each end.',
    'Fuel pump': 'Fuel pump: the electric pump in the tank; its pressure follows its supply.',
    'Regulator': 'Regulator: holds the rotor magnet at a steady strength, whatever voltage comes in.',
    'Drive belt': 'Drive belt: turns the alternator from the crankshaft pulley.',
    'Rotor': 'Rotor: the spinning magnet; it needs current from the regulator and the belt to turn it.',
    'Stator': 'Stator: the fixed coils of wire; the spinning magnet makes alternating current in them.',
    'Diodes': 'Diodes: the rectifier; they turn the alternating current into direct current.',
    'Charge wire': 'Charge wire: carries the output to the battery and the charge gauge.',
    'Lamp driver': 'Lamp driver: switches the charge lamp on while the alternator has no output.',
    'Lamp circuit': 'Lamp circuit: feeds the charge lamp from the key when the lamp driver asks.',
    'Fan fuse': 'Fan fuse: protects the fan circuit.',
    'Coolant sensor': 'Coolant sensor: in the engine; it reports the coolant temperature.',
    'Fan control': 'Fan control: asks for the fan when the coolant is hot or the A/C is on, and sets its speed.',
    'Fan relay': 'Fan relay: feeds the fan when it has power and a request.',
    'Fan wiring': 'Fan wiring: runs from the relay to the fan motor.',
    'Fuse wire': 'Fuse wire: the wire from the fan fuse to the fan relay.',
    'Sensor plug': 'Sensor plug: the plug and wire that join the coolant sensor to the fan control.',
    'Supply wire': 'Supply wire: the wire from the battery side to the lights fuse.',
    'Dome light': 'Dome light: the interior lamp, fed from the battery side; it is on while a door is open, as it is while you work on the car.',
    'Lights fuse': 'Lights fuse: protects the headlight circuit.',
    'Light relay': 'Light relay: closes when the light switch asks, and feeds both headlights.',
    'Headlight splice': 'Headlight splice: the joint after the relay where the one feed divides in two; both lamp currents run through it.',
    'Left feed': 'Left feed: the wire to the left headlight.',
    'Right feed': 'Right feed: the wire to the right headlight.'
  };
  // What you find when you arrive: never the answer.
  var SCENES = {
    'car-dead': 'A small hatchback in a driveway on a cold morning. The owner drove it home last night with no trouble and parked it with the lights off. This morning the key turns and the car stays silent, and the clock on the dash has gone blank too. Nothing was left plugged in, and the doors were shut.',
    'car-dim': 'A family minivan with a brand new battery, installed last month by another shop when the same thing started. The old battery sits in the back, tagged as tested good. It still turns over slowly, the dash glows dim, and once it starts it drives normally. The headlights are switched off; the owner only drives in daylight.',
    'car-fan': 'A commuter sedan on a hot afternoon. On the highway the temperature is fine; in stop-and-go traffic it climbs, and the fan behind the radiator turns lazily instead of roaring. A new fan relay went in last summer and made no difference. To keep the engine cool, the owner has been driving with the A/C switched off.',
    'car-slow': 'A pickup with a lot of miles. The battery was load tested last week and passed, and the dash lights are bright. Every start is a long, labored turn before it fires, even after a quick drive with the engine warm. A rebuilt starter went in two months ago and changed nothing. Once running, every gauge looks normal and it drives well.',
    'car-power': 'A delivery van that limped in at walking pace. It starts every time, but it barely holds an idle and struggles up the smallest hill, and the fan sounds tired. The engine computer was replaced at a dealer a month ago, and the problem came back within a week. The dealer said the new computer reports nothing wrong.',
    'car-click': 'A compact car in an office parking lot. When the key is turned there is a crisp click from the fuse box under the hood, then silence. Hooking up a jump pack makes no difference. The car has an automatic transmission and is parked in Park, and the dash lights come on as they always do.',
    'car-flutter': 'A sedan with a dash full of real gauges. At idle and on the road the charge needle trembles and never settles, while the tachometer holds rock steady. The headlights and the dash lights look fine. The drive belt was replaced at the last service and looks tight and new.',
    'car-stumble': 'A hatchback that was hit from behind at low speed last month; the body shop replaced the bumper and the trunk floor. Since then it stumbles at random, worse over bumps, and the charge needle dances along with the tachometer. Another shop has quoted a new alternator. The cooling fan and the lights all work.'
  };
  // The thinking move each job teaches (src/ext/signal-moves.js).
  var MOVES = { 'car-dead': 'walk', 'car-dim': 'neighbor', 'car-fan': 'flip', 'car-slow': 'split', 'car-power': 'upstream',
    'car-click': 'twoneeds', 'car-flutter': 'shape', 'car-stumble': 'ports' };
  // Planned grade (docs/plan-shops.md section 3): a deep system of boards, so none is below 3.
  var GRADES = { 'car-dead': 2, 'car-dim': 3, 'car-fan': 3, 'car-slow': 3, 'car-power': 4, 'car-click': 4, 'car-flutter': 4, 'car-stumble': 4 };
  function job(id, fault, title, story, says) {
    var tree = carTree(fault, title, story);
    tree.boards.forEach(function (bd) {
      var B = BOARDS[bd.id], parts = {};
      bd.parts.forEach(function (q, i) { if (LINES[q.n] && q.t !== 'box' && q.t !== 'port' && q.t !== 'in') parts[i] = LINES[q.n]; });
      bd.line = B.line;
      bd.manual = { system: B.system, parts: parts };
    });
    var j = { id: id, skin: 'car', says: says, tree: tree, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    var F = LV.flatten(tree);
    if (F) { F.rig.skin = 'car'; j.rig = F.rig; }       // only when the car fits one board (it does not today)
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'car-dead': ['Why everything in a car goes through two clamps',
      'Every circuit in a car starts at the battery terminals: the clamps on the two posts and the main cables leaving them. The key, the dash, the starter, the lights and the engine computer all come after them. If the terminals pass nothing, the whole car is dark at once.\n\n' +
      'The terminals had lost their connection, perhaps a loose clamp or corrosion between clamp and post, worse in the cold. A flat battery would usually still light the dash dimly or click. Total darkness, with a car that drove fine last night, points at the one point everything shares. A technician measures voltage across the battery posts, then across the clamps. Good at the posts and nothing at the clamps puts the fault in the connection.\n\n' +
      'Take the negative clamp off first and put it back last. Clean post and clamp to bare metal and tighten the clamp until it cannot turn.'],
    'car-dim': ['How a hidden short drains a whole car',
      'The battery feeds everything. Some circuits, like the headlight feed and the dome light, take power straight from the battery side, so they are live even with the key out and the lights off. Anything that pulls hard on the battery pulls the whole car down.\n\n' +
      'The lighting supply wire had rubbed through its sleeve and was leaking current to the body through a damp, corroded patch, even with the headlights off. That draw dragged the supply down, so the starter cranked slowly, the dash glowed dim and the fan ran slow, while a new battery met the same drain. Switched on, the headlights stayed dark, because the current went to ground before it reached the fuse. A technician measures the current the car draws with everything off, then pulls fuses one at a time. The fuse that makes the draw drop names the circuit.\n\n' +
      'When a new battery does not fix a battery problem, look for what is draining it.'],
    'car-fan': ['How a car decides how fast to run its fan',
      'The coolant sensor in the engine reports the coolant temperature, and the fan control sets the fan speed from it: faster as the engine gets hotter. Switching on the A/C also asks for the fan, because the A/C condenser in front of the radiator needs airflow too. The fan relay then feeds the fan.\n\n' +
      'The coolant sensor had drifted and was reporting a cooler engine than the real one, so the fan control asked for only a slow fan. The new fan relay did nothing because the relay was not the problem. Switching the A/C on is the test: if the fan then roars, the fuse, its wire, the relay and the wiring are all proven. That leaves the temperature side. One reading at the sensor shows whether it or its plug is to blame. A technician compares the temperature the computer reads with an infrared thermometer at the engine.\n\n' +
      'Never open the cooling system hot. Wait until the engine has cooled.'],
    'car-slow': ['How to split a slow crank in two',
      'The battery feeds the starting system through the heavy battery cable. The key sends the start feed through the neutral switch to the starter relay, which feeds the solenoid. The solenoid closes and feeds the starter motor, which turns the engine through the flywheel.\n\n' +
      'The motor cable, the heavy strap from the solenoid to the starter motor, had corroded inside its lug, so it lost voltage whenever the starter drew current. The battery passed its load test and the dash lights stayed bright, so the supply was ruled out, and one reading at the relay output cleared the control side. A technician measures the voltage along the heavy path while it cranks. Battery voltage at the solenoid and much less at the motor puts the drop in the strap between them. The rebuilt starter was never the problem.\n\n' +
      'A starter gets the blame for a slow crank. Measure the drop along its cables before replacing it.'],
    'car-power': ['What the main relay feeds',
      'With the key on, the main relay feeds the engine side of the car: the engine computer and the fuel pump circuit. The alternator and the fan circuit take their power from the key, not from this relay. The computer fires the injectors and the coil, and the fuel pump keeps fuel pressure up. Everything the main relay feeds depends on its contacts.\n\n' +
      'The main relay contacts were burned, so they lost voltage. Everything after them got less: the fuel pump made less pressure, and the engine idled low with no power. With the engine turning slowly, the alternator charged less and the fan was told to run slower. A technician measures the voltage at the relay output, or across its contacts, with the engine running. A drop of more than a few tenths of a volt means the relay is bad.\n\n' +
      'Before replacing a computer, check its power and ground. Most computer faults are supply faults.'],
    'car-click': ['What a starter relay click proves',
      'A relay has two sides. On the coil side, the key sends current through an electromagnet, which pulls a contact closed with a click. On the contact side, that contact passes the fused battery feed to the S wire and the starter solenoid. The coil and the contacts are separate paths in one box.\n\n' +
      'The relay contacts had burned, so the coil clicked but no power reached the solenoid, and the starter never turned. The jump pack made no difference because the battery was fine. The click proved only the coil side: the key, the neutral switch in Park, and the coil. A technician checks for voltage on the S wire while the key is held in start. None there with a click puts the fault inside the relay. Swapping in an identical relay confirms it.\n\n' +
      'A click is one part doing its job. Ask which part made it, and what comes after it.'],
    'car-flutter': ['How a failing diode makes a gauge flutter',
      'The voltage regulator holds the magnet in the rotor steady. The drive belt spins the rotor, and the spinning magnet makes alternating current in the stator. The diodes let current through one way only, and turn it into steady charging current for the charge wire and the gauge.\n\n' +
      'One of the diodes was failing, so the output carried a ripple, and the charge needle trembled with it. The tachometer stayed steady, which proved the engine speed was fine. The belt still had to be checked with a reading inside the alternator. A slipping belt would make the charge dip with load, not shiver. A technician sets a meter to AC volts across the battery with the engine running. More than a few tenths of a volt of AC means bad diodes, and a scope shows the missing humps in the waveform.\n\n' +
      'Bad diodes can also drain the battery while the car is parked, and the ripple can upset the car electronics.'],
    'car-stumble': ['How a loose fuel pump plug makes an engine stumble',
      'Fuel comes from an electric pump in the tank. The pump fuse and the pump relay feed the pump wiring, which runs under the car to the tank with a plug at each end. The pump must run without a break, or fuel pressure drops at once and the engine misses.\n\n' +
      'The rear collision repair had disturbed the pump wiring near the trunk floor, and a plug was making poor contact. Each break starved the engine for a moment, so it stumbled and surged, worse over bumps. The charge needle danced because alternator output follows engine speed. The alternator was a victim. A technician fits a fuel pressure gauge and watches it while driving or flexing the pump wiring. Pressure dropping with each stumble points at the pump supply. The inertia switch, also in the trunk, would stop the car outright if opened.\n\n' +
      'After any collision repair, check the wiring near the damage before replacing parts elsewhere.']
  };

  SC.addSet({ id: 'car', area: 'Vehicles', title: 'The whole car', blurb: 'A whole car as levels: the car you stand at, and the systems under the hood you can click down into. Read what the car shows you, then go inside only where it points.', jobs: [
    // 1. Top level only: walk from the battery; the first dead point is the answer.
    job('car-dead', [0, 1, 'dead'], 'No life in the driveway', 'Nothing happens when I turn the key. The dash lights stay dark and there is no cranking at all.',
      [['Dash lights', 'dark'], ['Cranking', 'dark']]),
    // 2. One level: a short behind the lighting drags the battery side down, so the new battery and the starter look guilty.
    job('car-dim', [7, 2, 'short'], 'Slow to crank, dim dash', 'Cranking is slow and the dash lights are dim. Once it starts it runs fine, but the cooling fan sounds slow.',
      [['Cranking', 'dim'], ['Dash lights', 'dim'], ['Cooling fan', 'dim']]),
    // 3. Two levels: the A/C request runs the fan at full speed, which clears the fan power side (fuse, wire, relay,
    // wiring) at once and leaves the sensor against its plug.
    job('car-fan', [6, 4, 'drift'], 'Slow fan, runs hot', 'The engine runs hot in traffic. The cooling fan does come on, but it only ever turns slowly.',
      [['Cooling fan', 'dim']]),
    // 4. One level, then two: the relay output (or the click inside the relay) splits the starting system into its
    // control side and its power side; the rebuilt starter is the wrong guess.
    job('car-slow', [1, 8, 'weak'], 'Bright dash, labored start', 'Cranking is slow every time, warm or cold. The dash lights are bright, and once it fires it runs fine.',
      [['Cranking', 'dim'], ['Dash lights', 'steady']]),
    // 5. One level, then two: the computer's own regulator hides a low feed; read before it.
    job('car-power', [3, 3, 'weak'], 'Starts, but no power', 'It starts, but it idles low and has no power. The tachometer sits low, the charge gauge reads low and the cooling fan is slow.',
      [['Tachometer', 'dim'], ['Charge gauge', 'dim'], ['Cooling fan', 'dim']]),
    // 6. Two levels: the relay needs its coil and its contact feed; the click, heard on the relay board, says the coil side works.
    job('car-click', [2, 4, 'dead'], 'Click, but no crank', 'Turn the key and I hear a click, but there is no cranking. The dash lights and the charge lamp come on as usual.',
      [['Cranking', 'dark'], ['Dash lights', 'steady'], ['Charge lamp', 'steady']]),
    // 7. Two levels: the level is right all the way through; only the scope shows where the ripple starts.
    job('car-flutter', [5, 6, 'noisy'], 'Charge gauge flutters', 'While the engine runs, the charge gauge needle flutters. The tachometer is steady and the dash lights look normal.',
      [['Charge gauge', 'flickering'], ['Tachometer', 'steady'], ['Dash lights', 'steady']]),
    // 8. Two levels: the charge line flickers and points at the alternator, but its belt input is the engine speed.
    job('car-stumble', [4, 5, 'gappy'], 'Stumbles and surges', 'It stumbles and surges while it runs: the tachometer needle jumps and the charge gauge flickers with it. The cooling fan runs normally.',
      [['Tachometer', 'flickering'], ['Charge gauge', 'flickering'], ['Cooling fan', 'steady']])
  ] });
  if (node) module.exports = { carTree: carTree };
})(typeof window !== 'undefined' ? window : globalThis);
