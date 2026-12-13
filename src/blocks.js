/* Kaput blocks: functional building blocks for the signal engine (src/signal.js), and the assembler that turns a
   system built from them into a signal rig. Pure logic, no DOM. Runs in the browser (window.KaputBlocks, loaded right
   after src/signal.js) and in Node (module.exports). Nothing here changes a rule of the engine: every rig it makes is
   an ordinary rig that sanitize2 and validate accept.

   THE BLOCK FORMAT. A block is a template:
     { id, name, trade, label, line,
       ports: { in: [{ name, kind }], out: [{ name, kind, from, opt? }] },
       parts: [{ key, t, n, i: [port names or part keys], on?, max?, s?, b?, fix? }],
       faults: [{ part, mode, words, likely, kills?, senses? }],
       box?: { name, line, open, swap, sub?: [{ key, name, line, parts: [part keys], open, swap, sub? }] } }
     trade   'car', 'home', 'network', 'process', or 'any' for the generic blocks every trade can use.
     label   the default label of an instance. A part name n may hold '%', replaced by the instance's label
             (names are cut to 16 characters, the engine's limit).
     ports   kinds are KINDS: power, signal, ground, flow, data. A port only connects to a port of the same kind.
             Kind '*' (generic blocks): every '*' port of one instance takes one kind, set by the spec (kind) or taken
             from what it is wired to (power when nothing says). An in port is named in a part's i list and must be
             wired. An out port names the part it gives (from). An out port marked opt may stay unwired: the parts that
             only served it are left out of the system (a fuse box with three fuses and two loads has two fuses).
     parts   engine parts (signal.js TYPES2), listed so that a part's inputs come before it. fix: { min, usd }.
     faults  the realistic faults of the block, in plain words, each an engine mode on one of its parts with a
             relative likelihood. In words, {key} is replaced by that part's name, lower case (MAP stays MAP).
             kills: ['loads']: the fault burns out every load downstream (a comeback when one is replaced).
             senses: 1: the fault leaves a trace a sense finds (a burnt smell), so a rig broken this way has senses.
     box     the block is a box: one module (closed at the start), with costs. sub: boxes nested inside it, each holding
             some of the block's parts by key (the alternator holds its regulator and its rectifier). A part belongs to
             the innermost box that lists it; the others belong to the block's box.

   SYSTEM SPEC. assemble(spec):
     { trade, title, story, blocks: [{ id, block, at?: { x, y }, label?, kind?, names?: { key: name }, on?: { key: 0 or 1 },
       box?: false }], wires: [{ from: 'blockId.port', to: 'blockId.port' }], fault?: { block, fault: index or words },
       extras?: { senses, free, inspect, limit, kills: [{ part: 'blockId.key' } or { block: 'blockId' }], shop, time, modes2 } }
     An out port may feed several in ports; an in port takes one wire. box: false lays the block out as loose parts;
    box: { name, line, open, swap, sub? } (an object) boxes the block with that box instead of its own (or of none).
   LAYOUT. Inside a block, each part sits one column right of its rightmost input from the same block (column 0 when it
   only takes ports), in declaration order down each column. A block given at { x, y } puts its column 0, row 0 there.
   A block without at is placed automatically: blocks with at first, then the rest in wiring order, each at the
   leftmost column its inputs allow and the topmost row where its parts fit. Deterministic.
   RESULT. { ok, errors, rig, index: { 'blockId.key': part index }, faults: [every declared fault the system can have],
     fault: the chosen one or null }. rig is sanitized (sanitize2), with skin set for the trade's look. ok false comes
     with plain messages: unknown blocks and ports, kinds that do not match, inputs left unwired, overlaps, a system
     too big for the bench, a block placed left of what feeds it, more parts, switches or modules than the engine takes.
     A fault mode the engine reserves for extended rigs (high on a regulator) sets rig.modes2.

   BREAKING. breakIn(spec, seed, opt) picks one of the system's declared faults by likelihood (seeded, without
   repeats), builds the rig with it and validates it. A fault that shows nothing at the start is tried again with one
   switch set the other way at the start (the setting where the customer noticed it). opt.minPar refuses faults the
   free readings already prove. The first fair one wins: { ok, rig, v (validate), fault, tries, rejected }. generateSystem(trade, seed, level) builds a random but plausible
   system from the trade's blocks (a source, distribution, two or three loads, sensors at higher levels) and breaks it,
   with minPar 1 unless opt says otherwise. Trades other than car are built from the generic blocks. Levels 3 and 4
   build bigger systems and choose the fault for interest (see generateBig); dailyJob(trade, dateKey) is the trade's
   daily job, versioned (see DAILY_VERSION).
   bench(blockId) is a block alone on a test bench: a feed on every input, a gauge on every output.

   SIMPLIFICATIONS (the engine has one signal per path, flowing left to right):
   - A return path (ground) sits in series on the feed, between the supply and the load it grounds; the Garage ground
     blocks therefore have power ports. The kind 'ground' is kept for blocks that bring the return out as a port.
   - A relay or a solenoid is an AND gate: it passes the feed (the lower level of the two) only while its coil is
     driven. Real solenoids also draw the coil current from the trigger; that load is not modelled.
   - The alternator's regulator sets the output level and the rectifier passes it on (a bad diode makes it ripple, which
     shows as noise). In a real alternator the regulator works on the field current and the rectifier sits on the
     stator output; the order in the signal path is swapped so that ripple reaches the system, as it does in the car.
   - A shorted sensor is modelled as a short on its lead (the engine's sensor type cannot short): it pulls the shared
     5 V reference down, and every sensor on it reads low, as in the field case.
   - The fan's thermal cutout is a limit switch: it trips (the fan cycles) when the feed runs above normal; a worn
     motor that trips it early is the limit's trips mode. */
(function (root) {
  'use strict';
  var S = (typeof module !== 'undefined' && module.exports) ? require('./signal.js') : root.KaputSignal;
  var KINDS = ['power', 'signal', 'ground', 'flow', 'data'];
  var COLS = S.LIMITS2.cols, ROWS = S.LIMITS2.rows;
  var SKIN = { car: 'car', home: 'plumbing', network: 'network', process: 'process', electric: 'electric' };
  var BLOCKS = [], BY = {};
  function def(b) { BLOCKS.push(b); BY[b.id] = b; }
  function P(key, t, n, i, o) { var q = { key: key, t: t, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function F(part, mode, words, likely, o) { var f = { part: part, mode: mode, words: words, likely: likely }; if (o) for (var k in o) f[k] = o[k]; return f; }
  function inp(name, kind) { return { name: name, kind: kind }; }
  function out(name, kind, from, opt) { var o = { name: name, kind: kind, from: from }; if (opt) o.opt = 1; return o; }

  /* ---------- the Garage shelf ---------- */
  def({ id: 'battery', name: 'Battery', trade: 'car', label: 'Battery',
    line: 'A 12 V lead-acid battery and the clamp on its positive post. Everything electrical starts here. A tired battery reads fine at rest and sags under load.',
    ports: { 'in': [], out: [out('pos', 'power', 'clamp')] },
    parts: [P('cell', 'supply', 'Battery', [], { fix: { min: 20, usd: 180 } }), P('clamp', 'wire', 'Battery clamp', ['cell'], { fix: { min: 10, usd: 12 } })],
    faults: [F('clamp', 'weak', 'the {clamp} is corroded', 6), F('cell', 'weak', 'the {cell} is run down: it sags under load', 5),
      F('clamp', 'gappy', 'the {clamp} is loose on its post', 3), F('cell', 'dead', 'the {cell} is flat', 2)] });
  def({ id: 'cable', name: 'Cable', trade: 'car', label: 'Main',
    line: 'A heavy cable with a lug at each end. A good one drops a fraction of a volt under load; corrosion under the insulation drops more.',
    ports: { 'in': [inp('feed', 'power')], out: [out('out', 'power', 'w')] },
    parts: [P('w', 'wire', '% cable', ['feed'], { fix: { min: 15, usd: 25 } })],
    faults: [F('w', 'weak', 'the {w} is corroded inside its insulation', 4), F('w', 'gappy', 'a lug on the {w} is loose', 2), F('w', 'dead', 'the {w} is broken', 1)] });
  def({ id: 'ground', name: 'Ground strap', trade: 'car', label: 'Ground',
    line: 'The return path from a load to the engine block and the body. Modelled in series on the feed: a bad ground starves the load the same way a bad feed does.',
    ports: { 'in': [inp('feed', 'power')], out: [out('out', 'power', 'w')] },
    parts: [P('w', 'wire', '% cable', ['feed'], { fix: { min: 15, usd: 20 } })],
    faults: [F('w', 'weak', 'the {w} is corroded where it bolts to the engine', 5), F('w', 'gappy', 'the {w} bolt is loose', 2),
      F('w', 'dead', 'the {w} is missing or broken', 1)] });
  def({ id: 'ignition', name: 'Ignition switch', trade: 'car', label: 'Key',
    line: 'The key switch. In start it sends the start signal to the start relay or the solenoid.',
    ports: { 'in': [inp('feed', 'power')], out: [out('start', 'signal', 'sw')] },
    parts: [P('sw', 'switch', '%', ['feed'], { on: 1, fix: { min: 40, usd: 60 } })],
    faults: [F('sw', 'gappy', 'the ignition switch contacts are worn', 3), F('sw', 'dead', 'the ignition switch is burnt open in start', 2),
      F('sw', 'stuck', 'the ignition switch sticks in start', 1)] });
  def({ id: 'switch', name: 'Dash switch', trade: 'car', label: 'Dash',
    line: 'A dash or stalk switch. It sends a control signal to a relay; the load current goes through the relay, not the switch.',
    ports: { 'in': [inp('feed', 'power')], out: [out('out', 'signal', 'sw')] },
    parts: [P('sw', 'switch', '% switch', ['feed'], { on: 1, fix: { min: 20, usd: 35 } })],
    faults: [F('sw', 'gappy', 'the {sw} contacts are dirty', 3), F('sw', 'dead', 'the {sw} has failed open', 3), F('sw', 'stuck', 'the {sw} is stuck on', 1)] });
  def({ id: 'lightswitch', name: 'Light switch', trade: 'car', label: 'Light',
    line: 'A switch that carries the lamp current itself, as on older cars.',
    ports: { 'in': [inp('feed', 'power')], out: [out('out', 'power', 'sw')] },
    parts: [P('sw', 'switch', '% switch', ['feed'], { on: 1, fix: { min: 20, usd: 40 } })],
    faults: [F('sw', 'gappy', 'the {sw} contacts are burnt', 3), F('sw', 'dead', 'the {sw} has failed open', 2), F('sw', 'stuck', 'the {sw} is stuck on', 1)] });
  def({ id: 'startrelay', name: 'Start relay', trade: 'car', label: 'Start',
    line: 'A relay: the start signal on its coil closes its contacts, which pass the fused feed on to the solenoid.',
    ports: { 'in': [inp('feed', 'power'), inp('coil', 'signal')], out: [out('out', 'signal', 'r')] },
    parts: [P('r', 'and', '% relay', ['feed', 'coil'], { fix: { min: 5, usd: 25 } })],
    faults: [F('r', 'dead', 'the {r} contacts are burnt', 4), F('r', 'stuck', 'the {r} contacts are welded shut', 1)] });
  def({ id: 'starter', name: 'Starter motor', trade: 'car', label: 'Starter',
    line: 'The solenoid closes the heavy battery feed onto the motor while the start signal is on. Cranking speed follows the level that reaches the motor.',
    ports: { 'in': [inp('batt', 'power'), inp('trigger', 'signal')], out: [] },
    parts: [P('sol', 'and', 'Solenoid', ['batt', 'trigger'], { fix: { min: 45, usd: 70 } }), P('motor', 'load', '%', ['sol'], { fix: { min: 60, usd: 220 } })],
    faults: [F('sol', 'dead', 'the {sol} contacts are burnt', 4), F('motor', 'dead', 'the starter motor brushes are worn out', 3),
      F('motor', 'short', 'the starter motor windings are shorted', 1, { senses: 1 }), F('sol', 'stuck', 'the {sol} contacts stick closed', 1)],
    box: { name: 'Starter motor', line: 'The solenoid and the motor, bolted to the engine. Swapping it is the expensive guess.', open: { min: 30 }, swap: { min: 60, usd: 260 } } });
  def({ id: 'alternator', name: 'Alternator', trade: 'car', label: 'Alternator',
    line: 'The belt turns the alternator; the regulator holds the charge at a normal level and the rectifier turns it into steady DC. A bad diode leaves ripple: lights flicker and gauges wander.',
    ports: { 'in': [], out: [out('bplus', 'power', 'rect')] },
    parts: [P('stator', 'supply', 'Stator', [], { fix: { min: 60, usd: 120 } }), P('reg', 'regulator', 'Regulator', ['stator'], { fix: { min: 25, usd: 60 } }),
      P('rect', 'filter', 'Rectifier', ['reg'], { fix: { min: 40, usd: 80 } })],
    faults: [F('rect', 'noisy', 'a rectifier diode is open: the output ripples', 5), F('reg', 'high', 'the voltage regulator overcharges', 4, { kills: ['loads'] }),
      F('reg', 'weak', 'the voltage regulator holds the charge too low', 3), F('reg', 'dead', 'the voltage regulator has failed: no charge', 2),
      F('stator', 'dead', 'the alternator belt has snapped', 2), F('rect', 'dead', 'the rectifier has burnt out', 1)],
    box: { name: 'Alternator', line: 'The charging unit: stator, regulator and rectifier in one case.', open: { min: 40 }, swap: { min: 60, usd: 320 },
      sub: [{ key: 'reg', name: 'Regulator', line: 'The voltage regulator, a plug-in board on the back of the case.', parts: ['reg'], swap: { min: 20, usd: 70 } },
        { key: 'rect', name: 'Rectifier', line: 'The diode pack.', parts: ['rect'], swap: { min: 30, usd: 90 } }] } });
  def({ id: 'fusebox', name: 'Fuse box', trade: 'car', label: 'Fuse',
    line: 'One feed in, a fuse for each circuit out. Unused fuses are left out of the system.',
    ports: { 'in': [inp('in', 'power')], out: [out('f1', 'power', 'f1', 1), out('f2', 'power', 'f2', 1), out('f3', 'power', 'f3', 1)] },
    parts: [P('f1', 'fuse', 'Fuse 1', ['in']), P('f2', 'fuse', 'Fuse 2', ['in']), P('f3', 'fuse', 'Fuse 3', ['in'])],
    faults: [F('f1', 'dead', 'the {f1} has blown', 3), F('f2', 'dead', 'the {f2} has blown', 3), F('f3', 'dead', 'the {f3} has blown', 3),
      F('f1', 'gappy', 'the {f1} is loose in its clip', 1), F('f2', 'gappy', 'the {f2} is loose in its clip', 1), F('f3', 'gappy', 'the {f3} is loose in its clip', 1)],
    box: { name: 'Fuse box', line: 'Under a lid: the fuses can be read from outside, replaced once it is open.', open: { min: 2 }, swap: { min: 45, usd: 180 } } });
  def({ id: 'lamp', name: 'Lamp circuit', trade: 'car', label: 'Tail',
    line: 'A lead from the fuse to the lamp, and a ground back to the body. The lamp shows roughly what reaches it.',
    ports: { 'in': [inp('feed', 'power')], out: [] },
    parts: [P('lead', 'wire', '% lead', ['feed']), P('gnd', 'wire', '% ground', ['lead']), P('lamp', 'load', '% lamp', ['gnd'], { fix: { min: 10, usd: 15 } })],
    faults: [F('lamp', 'dead', 'the {lamp} bulb has burnt out', 5), F('gnd', 'weak', 'the {gnd} is corroded', 4), F('lead', 'gappy', 'the {lead} plug is loose', 2),
      F('lead', 'dead', 'the {lead} is broken', 1), F('lamp', 'short', 'the {lamp} socket is shorted', 1, { senses: 1 })] });
  def({ id: 'sensorref', name: '5 V sensor reference', trade: 'car', label: 'Ref',
    line: 'The engine computer makes a 5 V reference and shares it between sensors. One shorted sensor pulls it down and every sensor on it reads low.',
    ports: { 'in': [inp('feed', 'power')], out: [out('a', 'signal', 'sa'), out('b', 'signal', 'sb')] },
    parts: [P('ref', 'regulator', '% 5 V', ['feed']), P('la', 'wire', 'TPS lead', ['ref']), P('lb', 'wire', 'MAP lead', ['ref']),
      P('sa', 'sensor', 'Throttle sensor', ['la'], { fix: { min: 20, usd: 70 } }), P('sb', 'sensor', 'MAP sensor', ['lb'], { fix: { min: 20, usd: 90 } })],
    faults: [F('la', 'short', 'the {sa} is shorted to ground: it pulls the 5 V reference down', 3), F('lb', 'short', 'the {sb} is shorted to ground: it pulls the 5 V reference down', 2),
      F('sa', 'drift', 'the {sa} reads low', 2), F('sb', 'high', 'the {sb} reads high', 2), F('ref', 'weak', 'the 5 V reference is low', 2),
      F('la', 'dead', 'the {la} is broken', 1), F('ref', 'dead', 'the 5 V reference is dead', 1)] });
  def({ id: 'tempsensor', name: 'Coolant sensor', trade: 'car', label: 'Coolant',
    line: 'A thermistor in the coolant, fed from the ignition. Its signal goes to the temp gauge and the engine computer.',
    ports: { 'in': [inp('feed', 'power')], out: [out('temp', 'signal', 's')] },
    parts: [P('s', 'sensor', '% sensor', ['feed'], { fix: { min: 20, usd: 40 } })],
    faults: [F('s', 'drift', 'the {s} reads cold', 3), F('s', 'dead', 'the {s} is open', 2), F('s', 'high', 'the {s} reads hot', 1)] });
  def({ id: 'fan', name: 'Fan circuit', trade: 'car', label: 'Fan',
    line: 'The fan relay runs the radiator fan while the command is on. A thermal cutout in the motor opens when it runs too hot and closes again when it cools: the fan cycles.',
    ports: { 'in': [inp('feed', 'power'), inp('cmd', 'signal')], out: [] },
    parts: [P('relay', 'and', '% relay', ['feed', 'cmd'], { fix: { min: 5, usd: 25 } }), P('cut', 'limit', '% cutout', ['relay'], { max: 2, fix: { min: 30, usd: 30 } }),
      P('fan', 'load', 'Radiator fan', ['cut'], { fix: { min: 45, usd: 180 } })],
    faults: [F('relay', 'dead', 'the {relay} contacts are burnt', 3), F('cut', 'trips', 'the {cut} trips early: the worn motor runs hot', 3),
      F('fan', 'dead', 'the fan motor is seized', 3), F('cut', 'dead', 'the {cut} has opened for good', 1),
      F('fan', 'short', 'the fan motor windings are shorted', 1, { senses: 1 }), F('relay', 'stuck', 'the {relay} is stuck on: the fan never stops', 1)] });
  def({ id: 'ecufan', name: 'Engine computer (fan)', trade: 'car', label: 'Fan',
    line: 'The engine computer reads the coolant temperature and drives the fan command. Rarely the culprit, often blamed.',
    ports: { 'in': [inp('temp', 'signal')], out: [out('cmd', 'signal', 'logic')] },
    parts: [P('logic', 'buffer', '% logic', ['temp'])],
    faults: [F('logic', 'dead', 'the fan driver in the engine computer has failed', 1), F('logic', 'weak', 'the fan driver in the engine computer is weak', 1)],
    box: { name: 'Engine computer', line: 'Sealed. Its fan output can be read at the connector. Swapping it is not cheap.', open: { min: 30 }, swap: { min: 90, usd: 650 } } });
  def({ id: 'wire', name: 'Harness wire', trade: 'car', label: 'Signal',
    line: 'A wire in the harness. Chafing at a bracket or a hinge cuts it or shorts it to the body; a plug corrodes or works loose.',
    ports: { 'in': [inp('in', '*')], out: [out('out', '*', 'w')] },
    parts: [P('w', 'wire', '% wire', ['in'])],
    faults: [F('w', 'dead', 'the {w} is chafed through', 3), F('w', 'gappy', 'the {w} plug is loose', 2), F('w', 'weak', 'the {w} plug is corroded', 2),
      F('w', 'short', 'the {w} is chafed and shorted to the body', 1, { senses: 1 })] });
  def({ id: 'wiper', name: 'Wiper motor and relay', trade: 'car', label: 'Wiper',
    line: 'The stalk switch drives the wiper relay, and the relay runs the wiper motor from the fused feed.',
    ports: { 'in': [inp('feed', 'power'), inp('sw', 'signal')], out: [] },
    parts: [P('relay', 'and', '% relay', ['feed', 'sw'], { fix: { min: 5, usd: 25 } }), P('motor', 'load', 'Wipers', ['relay'], { fix: { min: 60, usd: 150 } })],
    faults: [F('relay', 'dead', 'the {relay} has failed', 3), F('motor', 'dead', 'the wiper motor has burnt out', 2),
      F('motor', 'short', 'the wiper motor is shorted', 1, { senses: 1 }), F('relay', 'stuck', 'the {relay} sticks on: the wipers will not park', 1)] });

  /* ---------- generic blocks, for every trade ---------- */
  def({ id: 'feed', name: 'Feed', trade: 'any', label: 'Main',
    line: 'A source and the switch that turns it on: power, water, data or work coming in.',
    ports: { 'in': [], out: [out('out', '*', 'sw')] },
    parts: [P('src', 'supply', '% supply', []), P('sw', 'switch', '% switch', ['src'], { on: 1 })],
    faults: [F('src', 'weak', 'the {src} runs low', 3), F('src', 'dead', 'the {src} is off', 2), F('sw', 'dead', 'the {sw} has failed open', 2),
      F('sw', 'gappy', 'the {sw} drops out now and then', 2)] });
  def({ id: 'branch', name: 'Branch', trade: 'any', label: 'Line',
    line: 'One line splits into two. Either leg can be cut, partly blocked or drop out.',
    ports: { 'in': [inp('in', '*')], out: [out('a', '*', 'a', 1), out('b', '*', 'b', 1)] },
    parts: [P('a', 'wire', '% A', ['in']), P('b', 'wire', '% B', ['in'])],
    faults: [F('a', 'dead', 'the {a} is cut', 2), F('a', 'weak', 'the {a} is partly blocked', 2), F('a', 'gappy', 'the {a} drops out now and then', 1),
      F('b', 'dead', 'the {b} is cut', 2), F('b', 'weak', 'the {b} is partly blocked', 2), F('b', 'gappy', 'the {b} drops out now and then', 1)] });
  def({ id: 'approval', name: 'Two-input approval', trade: 'any', label: 'Approval',
    line: 'Passes work on only when both of its inputs arrive: a relay with its coil, an order with its sign-off.',
    ports: { 'in': [inp('a', '*'), inp('b', '*')], out: [out('out', '*', 'g')] },
    parts: [P('g', 'and', '% step', ['a', 'b'])],
    faults: [F('g', 'dead', 'the {g} passes nothing', 2), F('g', 'stuck', 'the {g} passes everything, approved or not', 1)] });
  def({ id: 'gauge', name: 'Gauge', trade: 'any', label: 'Panel',
    line: 'A gauge or a light that shows, roughly, what reaches it.',
    ports: { 'in': [inp('in', '*')], out: [] },
    parts: [P('g', 'meter', '% gauge', ['in'])],
    faults: [F('g', 'dead', 'the {g} is broken', 1)] });

  /* ---------- helpers ---------- */
  function lc(s) { return s.length > 1 && s.charAt(1) === s.charAt(1).toUpperCase() && /[A-Z]/.test(s.charAt(1)) ? s : s.charAt(0).toLowerCase() + s.slice(1); }
  function q(s) { return "'" + String(s) + "'"; }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function portOf(B, dir, name) { var L = B.ports[dir]; for (var i = 0; i < L.length; i++) if (L[i].name === name) return L[i]; return null; }
  function partOf(B, key) { for (var i = 0; i < B.parts.length; i++) if (B.parts[i].key === key) return B.parts[i]; return null; }
  function isOut(t) { return t === 'load' || t === 'meter'; }
  function modeIx(m) { return typeof m === 'number' ? m : S.MODES.indexOf(m); }
  // A fault in words: {key} becomes the part's name. A numbered name drops its article (fuse 1 has blown) and a plural
  // name takes a plural verb (the dash lights are broken).
  function fill(words, I) {
    return String(words).replace(/(\bthe )?\{(\w+)\}( is | has )?/g, function (m, the, k, verb) {
      if (!I.names[k]) return m;
      var nm = lc(I.names[k]), many = /[^s]s$/.test(nm) && !/\d$/.test(nm);
      return (the && !/\d$/.test(nm) ? the : '') + nm + (verb ? (many ? (verb === ' is ' ? ' are ' : ' have ') : verb) : '');
    }).replace(/%/g, lc(I.label));
  }

  /* ---------- the assembler ---------- */
  function assemble(spec) {
    function fail(m) { return { ok: false, errors: [m], rig: null, index: null, faults: [], fault: null }; }
    if (!spec || typeof spec !== 'object' || !Array.isArray(spec.blocks) || !spec.blocks.length) return fail('A system needs at least one block.');
    var trade = spec.trade, inst = [], byId = {}, i, j, k, w;
    for (i = 0; i < spec.blocks.length; i++) {
      var sb = spec.blocks[i];
      if (!sb || typeof sb.id !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,9}$/.test(sb.id)) return fail('Block ' + (i + 1) + ' needs a short id: a letter, then letters or digits, up to 10.');
      if (byId[sb.id]) return fail('Two blocks are called ' + sb.id + '. Give each one its own id.');
      var B = BY[sb.block];
      if (!B) return fail('There is no block called ' + q(sb.block) + '.');
      if (trade && B.trade !== 'any' && B.trade !== trade) return fail(B.name + ' (' + sb.id + ') is a ' + B.trade + ' block; this is a ' + trade + ' system.');
      var label = typeof sb.label === 'string' && sb.label ? sb.label : B.label;
      var I = { id: sb.id, B: B, sb: sb, label: label, kind: KINDS.indexOf(sb.kind) >= 0 ? sb.kind : null, inW: {}, outW: {}, keep: {}, names: {}, at: null };
      I.title = B.name + ' (' + sb.id + ')';
      for (j = 0; j < B.parts.length; j++) {
        var nn = sb.names && typeof sb.names[B.parts[j].key] === 'string' && sb.names[B.parts[j].key] ? sb.names[B.parts[j].key] : B.parts[j].n.replace(/%/g, label);
        I.names[B.parts[j].key] = nn.replace(/\s+/g, ' ').trim().slice(0, S.LIMITS2.label).trim();
      }
      inst.push(I); byId[sb.id] = I;
    }
    // Wires.
    var W = Array.isArray(spec.wires) ? spec.wires : [];
    function end(s, dir) {
      var m = typeof s === 'string' ? s.match(/^([^.]+)\.(.+)$/) : null;
      if (!m) return { err: 'A wire end must read block.port, like bat.pos: ' + q(s) + ' does not.' };
      var I2 = byId[m[1]];
      if (!I2) return { err: 'A wire names a block that is not in the system: ' + q(m[1]) + '.' };
      var pt = portOf(I2.B, dir, m[2]);
      if (!pt) {
        var other = portOf(I2.B, dir === 'in' ? 'out' : 'in', m[2]);
        if (other) return { err: I2.title + ': ' + m[2] + ' is an ' + (dir === 'in' ? 'output' : 'input') + ', so a wire cannot ' + (dir === 'in' ? 'end' : 'start') + ' there.' };
        return { err: I2.title + ' has no ' + (dir === 'in' ? 'input' : 'output') + ' called ' + q(m[2]) + '.' };
      }
      return { I: I2, port: pt };
    }
    var wires = [];
    for (w = 0; w < W.length; w++) {
      var a = end(W[w] && W[w].from, 'out'), b = end(W[w] && W[w].to, 'in');
      if (a.err) return fail(a.err);
      if (b.err) return fail(b.err);
      if (a.I === b.I) return fail(a.I.title + ' cannot feed itself.');
      if (b.I.inW[b.port.name]) return fail(b.I.title + ': its ' + b.port.name + ' input has two wires. An input takes one; use a branch to split a line.');
      b.I.inW[b.port.name] = { I: a.I, port: a.port };
      a.I.outW[a.port.name] = (a.I.outW[a.port.name] || 0) + 1;
      wires.push({ a: a, b: b });
    }
    // Port kinds: '*' ports take the instance's kind, from the spec or from the wiring.
    function kindOf(I3, pt) { return pt.kind === '*' ? I3.kind : pt.kind; }
    var grew = true;
    while (grew) {
      grew = false;
      for (w = 0; w < wires.length; w++) {
        var ka = kindOf(wires[w].a.I, wires[w].a.port), kb = kindOf(wires[w].b.I, wires[w].b.port);
        if (!ka && kb) { wires[w].a.I.kind = kb; grew = true; }
        else if (ka && !kb) { wires[w].b.I.kind = ka; grew = true; }
      }
    }
    for (i = 0; i < inst.length; i++) if (!inst[i].kind) inst[i].kind = 'power';
    for (w = 0; w < wires.length; w++) {
      var x1 = kindOf(wires[w].a.I, wires[w].a.port), x2 = kindOf(wires[w].b.I, wires[w].b.port);
      if (x1 !== x2) return fail(wires[w].a.I.title + ' gives ' + x1 + ' at ' + wires[w].a.port.name + ', but ' + wires[w].b.I.title + ' takes ' + x2 + ' at ' + wires[w].b.port.name + '. Ports only connect to the same kind.');
    }
    // Every input wired; every output that must go somewhere goes somewhere.
    for (i = 0; i < inst.length; i++) {
      var Bi = inst[i].B;
      for (j = 0; j < Bi.ports['in'].length; j++) {
        var ip = Bi.ports['in'][j];
        if (!inst[i].inW[ip.name]) return fail(inst[i].title + ' has nothing wired to its ' + ip.name + ' input (' + kindOf(inst[i], ip) + ').');
      }
    }
    for (i = 0; i < inst.length; i++) {
      var Bo = inst[i].B;
      for (j = 0; j < Bo.ports.out.length; j++) {
        var op = Bo.ports.out[j];
        if (!op.opt && !inst[i].outW[op.name]) return fail(inst[i].title + ': its ' + op.name + ' output goes nowhere. Wire it on, or remove the block.');
      }
    }
    // Keep the parts that serve something: a load or a gauge, a wired output, or a kept part of the same block.
    for (i = 0; i < inst.length; i++) {
      var I4 = inst[i], B4 = I4.B, served = {};
      for (j = 0; j < B4.ports.out.length; j++) if (I4.outW[B4.ports.out[j].name]) served[B4.ports.out[j].from] = 1;
      for (j = B4.parts.length - 1; j >= 0; j--) {
        var pp = B4.parts[j];
        if (isOut(pp.t) || served[pp.key]) I4.keep[pp.key] = 1;
        if (I4.keep[pp.key]) for (k = 0; k < pp.i.length; k++) if (partOf(B4, pp.i[k])) served[pp.i[k]] = 1;
      }
      // A second pass: served may have grown from parts declared later (inputs come first, so one pass is enough).
      var any = false;
      for (j = 0; j < B4.parts.length; j++) if (I4.keep[B4.parts[j].key]) any = true;
      if (!any) return fail(I4.title + ' does nothing in this system: none of its outputs is used.');
    }
    // Columns and rows inside each block.
    for (i = 0; i < inst.length; i++) {
      var I5 = inst[i], col = {}, perCol = [], cell = {};
      I5.cells = [];
      for (j = 0; j < I5.B.parts.length; j++) {
        var p5 = I5.B.parts[j];
        if (!I5.keep[p5.key]) continue;
        var c = 0;
        for (k = 0; k < p5.i.length; k++) if (col[p5.i[k]] !== undefined) c = Math.max(c, col[p5.i[k]] + 1);
        col[p5.key] = c;
        perCol[c] = (perCol[c] || 0) + 1;
        cell[p5.key] = { dx: c, dy: perCol[c] - 1 };
        I5.cells.push(p5.key);
      }
      I5.cell = cell;
      I5.w = perCol.length;
    }
    // Placement: blocks with at first, then the rest in wiring order.
    var occ = {};
    function cellsFree(I6, x, y) {
      for (var z = 0; z < I6.cells.length; z++) {
        var cc = I6.cell[I6.cells[z]], X = x + cc.dx, Y = y + cc.dy;
        if (X >= COLS || Y >= ROWS || occ[X + ',' + Y]) return false;
      }
      return true;
    }
    function put(I6, x, y) {
      I6.at = { x: x, y: y };
      for (var z = 0; z < I6.cells.length; z++) { var cc = I6.cell[I6.cells[z]]; occ[(x + cc.dx) + ',' + (y + cc.dy)] = I6; }
    }
    for (i = 0; i < inst.length; i++) {
      var I7 = inst[i], at = I7.sb.at;
      if (at === undefined || at === null) continue;
      if (!at || typeof at.x !== 'number' || typeof at.y !== 'number' || at.x !== Math.floor(at.x) || at.y !== Math.floor(at.y) || at.x < 0 || at.y < 0) return fail(I7.title + ' needs a place in whole columns and rows, from 0.');
      for (j = 0; j < I7.cells.length; j++) {
        var c7 = I7.cell[I7.cells[j]], X7 = at.x + c7.dx, Y7 = at.y + c7.dy;
        if (X7 >= COLS || Y7 >= ROWS) return fail('The system is too big for the bench: ' + I7.title + ' reaches ' + (X7 >= COLS ? 'column ' + (X7 + 1) : 'row ' + (Y7 + 1)) + ', and the bench has ' + COLS + ' columns and ' + ROWS + ' rows.');
        if (occ[X7 + ',' + Y7]) return fail(I7.title + ' overlaps ' + occ[X7 + ',' + Y7].title + ' at column ' + (X7 + 1) + ', row ' + (Y7 + 1) + '. Move one of them.');
      }
      put(I7, at.x, at.y);
    }
    // Wiring order for the rest (Kahn, ties in spec order).
    var placed = {}, order = [], left = inst.slice();
    while (left.length) {
      var pick = -1;
      for (i = 0; i < left.length && pick < 0; i++) {
        var ready = true;
        for (var pn in left[i].inW) if (!placed[left[i].inW[pn].I.id] && left[i].inW[pn].I !== left[i]) ready = false;
        if (ready) pick = i;
      }
      if (pick < 0) return fail('The wiring goes round in a circle (' + left.map(function (z) { return z.id; }).join(', ') + '). Signals only flow one way.');
      placed[left[pick].id] = 1; order.push(left[pick]); left.splice(pick, 1);
    }
    function srcCell(I8, port) { var src = I8.inW[port]; return { I: src.I, key: src.port.from }; }
    for (i = 0; i < order.length; i++) {
      var I9 = order[i];
      if (I9.at) continue;
      var xmin = 0;
      for (j = 0; j < I9.cells.length; j++) {
        var p9 = partOf(I9.B, I9.cells[j]);
        for (k = 0; k < p9.i.length; k++) if (!partOf(I9.B, p9.i[k])) {
          var sc = srcCell(I9, p9.i[k]), sx = sc.I.at.x + sc.I.cell[sc.key].dx;
          xmin = Math.max(xmin, sx + 1 - I9.cell[p9.key].dx);
        }
      }
      var done = false;
      for (var xx = xmin; xx < COLS && !done; xx++) for (var yy = 0; yy < ROWS && !done; yy++) if (cellsFree(I9, xx, yy)) { put(I9, xx, yy); done = true; }
      if (!done) return fail('The system is too big for the bench: there is no room left for ' + I9.title + ' (the bench has ' + COLS + ' columns and ' + ROWS + ' rows).');
    }
    // Parts, in spec order then declaration order.
    var parts = [], index = {}, sw = 0;
    for (i = 0; i < inst.length; i++) for (j = 0; j < inst[i].cells.length; j++) { index[inst[i].id + '.' + inst[i].cells[j]] = parts.length; parts.push(null); }
    if (parts.length > S.LIMITS2.parts) return fail('Too many parts: ' + parts.length + '. The engine takes ' + S.LIMITS2.parts + '. Use fewer blocks.');
    var usedNames = {};
    for (i = 0; i < inst.length; i++) {
      var Ia = inst[i];
      for (j = 0; j < Ia.cells.length; j++) {
        var tp = partOf(Ia.B, Ia.cells[j]), cl = Ia.cell[tp.key], ins = [];
        for (k = 0; k < tp.i.length; k++) {
          var srcI, srcKey;
          if (partOf(Ia.B, tp.i[k])) { srcI = Ia; srcKey = tp.i[k]; }
          else { var s2 = srcCell(Ia, tp.i[k]); srcI = s2.I; srcKey = s2.key; }
          var sxx = srcI.at.x + srcI.cell[srcKey].dx;
          if (!(sxx < Ia.at.x + cl.dx)) return fail(Ia.title + ' must sit to the right of ' + srcI.title + ': its ' + tp.i[k] + ' input comes from column ' + (sxx + 1) + '.');
          ins.push(index[srcI.id + '.' + srcKey]);
        }
        var name = Ia.names[tp.key], base = name, nk = 2;
        while (usedNames[name.toLowerCase()]) name = (base.slice(0, S.LIMITS2.label - 2).trim() + ' ' + (nk++));
        usedNames[name.toLowerCase()] = 1;
        Ia.names[tp.key] = name;
        var part = { t: tp.t, x: Ia.at.x + cl.dx, y: Ia.at.y + cl.dy, n: name, i: ins };
        if (tp.t === 'switch') { part.on = Ia.sb.on && Ia.sb.on[tp.key] !== undefined ? (Ia.sb.on[tp.key] ? 1 : 0) : (tp.on ? 1 : 0); sw++; }
        if (tp.t === 'limit') part.max = tp.max || 2;
        if (tp.s) part.s = 1;
        if (tp.b) part.b = 1;
        if (tp.fix) part.fix = copy(tp.fix);
        parts[index[Ia.id + '.' + tp.key]] = part;
      }
    }
    if (sw > S.LIMITS2.switches) return fail('Too many switches: ' + sw + '. The engine takes ' + S.LIMITS2.switches + '.');
    // Modules from boxes; nesting from sub-boxes.
    var modules = [], mids = {};
    function mid(s) { var base2 = s.slice(0, S.LIMITS2.mid), m2 = base2, z = 2; while (mids[m2]) { m2 = base2.slice(0, S.LIMITS2.mid - 2) + '-' + (z++); } mids[m2] = 1; return m2; }
    function addBox(I10, box, id, claimed) {
      var own = [], subs = [], z;
      var me = modules.length;
      modules.push(null);
      var mine = box.sub || [];
      for (z = 0; z < mine.length; z++) {
        var ci = addBox(I10, mine[z], I10.id + '.' + mine[z].key, claimed);
        if (ci >= 0) subs.push(ci);
      }
      var keys = box.parts || I10.cells;
      for (z = 0; z < keys.length; z++) if (I10.keep[keys[z]] && !claimed[keys[z]]) { own.push(index[I10.id + '.' + keys[z]]); claimed[keys[z]] = 1; }
      if (!own.length && !subs.length) { modules.splice(me, 1); return -1; }
      own.sort(function (u, v) { return u - v; });
      var mo = { id: mid(id), name: String(box.name || I10.B.name).replace(/%/g, I10.label).slice(0, S.LIMITS2.mname), line: String(box.line || I10.B.line).slice(0, S.LIMITS2.mline), parts: own };
      if (subs.length) mo.sub = subs;
      if (box.open) mo.open = copy(box.open);
      if (box.swap) mo.swap = copy(box.swap);
      modules[me] = mo;
      return me;
    }
    for (i = 0; i < inst.length; i++) {
      // A box given in the spec (an object) stands in for the block's own, or boxes a block that has none.
      var BX = inst[i].sb.box && typeof inst[i].sb.box === 'object' ? inst[i].sb.box : inst[i].B.box;
      if (!BX || inst[i].sb.box === false) continue;
      // Sub-boxes claim their parts first (they are added depth first), then the block's box takes the rest.
      var Ib = inst[i], claimed = {}, top = modules.length;
      modules.push(null);
      var subIx = [], sbx = BX.sub || [];
      for (j = 0; j < sbx.length; j++) { var ci2 = addBox(Ib, sbx[j], Ib.id + '.' + sbx[j].key, claimed); if (ci2 >= 0) subIx.push(ci2); }
      var own2 = [];
      for (j = 0; j < Ib.cells.length; j++) if (!claimed[Ib.cells[j]]) own2.push(index[Ib.id + '.' + Ib.cells[j]]);
      own2.sort(function (u, v) { return u - v; });
      if (!own2.length && !subIx.length) { modules.splice(top, 1); continue; }
      var mt = { id: mid(Ib.id), name: String(BX.name || Ib.B.name).replace(/%/g, Ib.label).slice(0, S.LIMITS2.mname), line: String(BX.line || Ib.B.line).slice(0, S.LIMITS2.mline), parts: own2 };
      if (subIx.length) mt.sub = subIx;
      if (BX.open) mt.open = copy(BX.open);
      if (BX.swap) mt.swap = copy(BX.swap);
      modules[top] = mt;
    }
    if (modules.length > S.LIMITS2.modules) return fail('Too many boxes: ' + modules.length + '. The engine takes ' + S.LIMITS2.modules + '. Lay some blocks out as loose parts (box: false).');
    var rig = { title: typeof spec.title === 'string' && spec.title ? spec.title : 'Block system', story: typeof spec.story === 'string' ? spec.story : '',
      author: 'Kaput blocks', parts: parts, modules: modules, fault: null };
    // The faults this system can have: every declared fault on a part it uses.
    var faults = [];
    for (i = 0; i < inst.length; i++) {
      var FL = inst[i].B.faults;
      for (j = 0; j < FL.length; j++) {
        if (!inst[i].keep[FL[j].part]) continue;
        var fe = { block: inst[i].id, index: j, words: fill(FL[j].words, inst[i]), likely: FL[j].likely, p: index[inst[i].id + '.' + FL[j].part], mode: modeIx(FL[j].mode) };
        if (FL[j].kills) fe.kills = FL[j].kills.slice();
        if (FL[j].senses) fe.senses = 1;
        faults.push(fe);
      }
    }
    var chosen = null, fs = spec.fault;
    if (fs !== undefined && fs !== null) {
      var Ic = fs && byId[fs.block];
      if (!Ic) return fail('The fault names a block that is not in the system: ' + q(fs && fs.block) + '.');
      for (j = 0; j < faults.length && !chosen; j++) {
        if (faults[j].block !== Ic.id) continue;
        if (typeof fs.fault === 'number' ? faults[j].index === fs.fault : (faults[j].words === fs.fault || Ic.B.faults[faults[j].index].words === fs.fault)) chosen = faults[j];
      }
      if (!chosen) {
        var tf = typeof fs.fault === 'number' ? Ic.B.faults[fs.fault] : null;
        return fail(tf ? Ic.title + ': ' + fill(tf.words, Ic) + ' cannot happen here: that part is not used in this system.' : Ic.title + ' has no such fault: ' + q(fs.fault) + '.');
      }
      rig.fault = [chosen.p, chosen.mode];
      if (chosen.mode >= S.OLD_MODES && S.TYPES2.indexOf(parts[chosen.p].t) < S.OLD_TYPES) rig.modes2 = 1;
      if (chosen.senses) rig.senses = 1;
      if (chosen.kills && chosen.kills.indexOf('loads') >= 0) {
        var down = S.stressed(rig, chosen.p, chosen.mode), kl = [];
        for (j = 0; j < down.length && kl.length < S.MAX_KILLS; j++) if (parts[down[j]].t === 'load') kl.push({ p: down[j] });
        if (kl.length) rig.kills = kl;
      }
    }
    // Extras.
    var ex = spec.extras || {};
    if (ex.modes2) rig.modes2 = 1;
    if (ex.senses) rig.senses = 1;
    if (ex.inspect) rig.inspect = 1;
    if (ex.limit) rig.limit = copy(ex.limit);
    if (ex.shop) rig.shop = copy(ex.shop);
    if (ex.time) rig.time = copy(ex.time);
    function partRef(s) { return typeof s === 'string' && index[s] !== undefined ? index[s] : -1; }
    if (Array.isArray(ex.free)) {
      rig.free = [];
      for (j = 0; j < ex.free.length; j++) {
        var fp = partRef(ex.free[j] && ex.free[j].part);
        if (fp < 0) return fail('A free sense names a part that is not in the system: ' + q(ex.free[j] && ex.free[j].part) + '.');
        rig.free.push({ p: fp, s: ex.free[j].s });
      }
    }
    if (Array.isArray(ex.kills)) {
      var kk = [];
      for (j = 0; j < ex.kills.length; j++) {
        var e = ex.kills[j] || {};
        if (e.part !== undefined) { var kp = partRef(e.part); if (kp < 0) return fail('A comeback link names a part that is not in the system: ' + q(e.part) + '.'); kk.push({ p: kp }); }
        else {
          var km = -1;
          for (k = 0; k < modules.length; k++) if (modules[k].id === e.block) km = k;
          if (km < 0) return fail('A comeback link names a box that is not in the system: ' + q(e.block) + '.');
          kk.push({ m: km });
        }
      }
      rig.kills = kk;
    }
    var errs = S.structure(rig);
    if (errs.length) return fail(errs[0]);
    var clean = S.sanitize2(rig);
    if (!clean) return fail('The system could not be built.');
    if (SKIN[trade]) clean.skin = SKIN[trade];
    return { ok: true, errors: [], rig: clean, index: index, faults: faults, fault: chosen ? { block: chosen.block, index: chosen.index, words: chosen.words } : null };
  }

  /* ---------- breaking a block system ---------- */
  // The faults in the order a seeded draw by likelihood takes them, without repeats.
  function pickOrder(faults, seed) {
    var R = S.rng((seed ^ 0x0B10C5ED) >>> 0), pool = faults.slice(), out = [];
    while (pool.length) {
      var tot = 0, i;
      for (i = 0; i < pool.length; i++) tot += pool[i].likely;
      var r = R() * tot, at = pool.length - 1;
      for (i = 0; i < pool.length; i++) { r -= pool[i].likely; if (r < 0) { at = i; break; } }
      out.push(pool[at]); pool.splice(at, 1);
    }
    return out;
  }
  function plural(nm) { return /[^s]s$/.test(nm); }
  // "the pump", but "Heater 1": a numbered name is a proper name.
  function theName(nm) { return /\d$/.test(nm) ? nm : 'the ' + lc(nm); }
  function andList(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  // A first draft of the complaint: what the free readings show at the start, against a healthy system.
  function draftStory(C, opt) {
    if (opt && opt.level >= 3) return customerStory(C);
    // opt.fresh: numbered names as proper names and a list that ends in "and". Off by default: the Garage daily's
    // stories are pinned (test/fixtures/garage-daily.json), and days are never changed.
    var fresh = !!(opt && opt.fresh);
    var T = C.hyps[C.trueH] ? C.hyps[C.trueH].sig : C.healthy, base = C.cfg0 * C.n, odd = [], fine = [], groups = [], i;
    // Each free reading that differs from healthy is told by how it differs (storyPhrase), so a light that should
    // blink but shines steady is never said to "work". The rest are the ones that look fine.
    for (i = 0; i < C.free.length; i++) {
      var p = C.free[i], a = S.coarse(T[base + p]), h = S.coarse(C.healthy[base + p]), nm = C.rig.parts[p].n, many = plural(nm);
      var tn = fresh ? theName(nm) : 'the ' + lc(nm);
      if (a === h) { fine.push({ n: tn, many: many }); continue; }
      var say = storyPhrase(storyKind(C.rig, p), a, h, many), all = storyPhrase(storyKind(C.rig, p), a, h, true), g = null;
      if (!fresh) { odd.push(tn + ' ' + say); continue; }
      // Things that went wrong the same way are told together: "The fan and the lamp have stopped."
      groups.forEach(function (x) { if (x.all === all) g = x; });
      if (g) { g.n.push(tn); g.say = all; } else groups.push({ n: [tn], say: say, all: all });
    }
    if (fresh) odd = groups.map(function (x) { return andList(x.n) + ' ' + x.say.replace('running over', 'running too hard'); });
    var s = odd.length ? (fresh ? andList(odd) : odd.join(', ')) + '.' : 'Something is wrong, but nothing shows yet.';
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (fine.length) {
      var two = fine.slice(0, 2);
      s += ' ' + two.map(function (f) { return f.n; }).join(' and ').replace(/^the /, 'The ') + (two.length > 1 || two[0].many ? ' look' : ' looks') + ' fine.';
    }
    return s.slice(0, S.LIMITS2.story);
  }
  /* The complaint of a level 3 or 4 job (draftStory(C, { level })): what the customer sees, hears and smells at the
     start (symptoms(C), loudest first, at most three, one per part), in plain words, never the cause. A symptom on the
     culprit itself is told without its name ("one of the lights"). Then one free point that is fine, when there is one
     that is not the culprit. An inspection says what the check is for. Phrases: STORY_WORDS, by kind of free point and
     coarse reading; none of them uses a fault's name. */
  var STORY_WORDS = {
    lamp: { 0: ['is out', 'are out'], 2: ['is dim', 'are dim'], 3: ['is dim and flickers', 'are dim and flicker'], 4: ['stays on', 'stay on'],
      5: ['flickers', 'flicker'], 6: ['is far too bright', 'are far too bright'], 7: ['is far too bright and flickers', 'are far too bright and flicker'] },
    motor: { 0: ['will not run', 'will not run'], 2: ['runs sluggish', 'run sluggish'], 3: ['runs sluggish and stutters', 'run sluggish and stutter'],
      4: ['keeps running', 'keep running'], 5: ['stutters', 'stutter'], 6: ['runs too fast', 'run too fast'], 7: ['runs too fast and stutters', 'run too fast and stutter'] },
    gauge: { 0: ['shows nothing', 'show nothing'], 2: ['sits lower than it should', 'sit lower than they should'], 3: ['sits low and wanders', 'sit low and wander'],
      4: ['shows a reading when it should not', 'show a reading when they should not'], 5: ['wanders', 'wander'], 6: ['climbs past where it should', 'climb past where they should'],
      7: ['climbs too far and wanders', 'climb too far and wander'] },
    other: { 0: ['has stopped', 'have stopped'], 2: ['is running low', 'are running low'], 3: ['is running low and unsteady', 'are running low and unsteady'],
      4: ['is running when it should not', 'are running when they should not'], 5: ['is unsteady', 'are unsteady'], 6: ['is running over', 'are running over'],
      7: ['is running over and unsteady', 'are running over and unsteady'] },
    fine: { lamp: ['works', 'work'], motor: ['runs fine', 'run fine'], gauge: ['looks normal', 'look normal'], other: ['looks fine', 'look fine'] },
    sense: { sound: { 0: ['has gone quiet', 'have gone quiet'], 1: ['hums along', 'hum along'], 2: ['makes a pulsing sound', 'make a pulsing sound'], 3: ['buzzes', 'buzz'],
        4: ['stutters', 'stutter'], 5: ['keeps clicking', 'keep clicking'] },
      heat: { 1: ['feels warm', 'feel warm'], 2: ['is too hot to touch', 'are too hot to touch'] }, smell: { 1: ['smells of burnt insulation', 'smell of burnt insulation'] },
      look: { 1: ['looks green and crusty', 'look green and crusty'], 2: ['looks loose', 'look loose'], 3: ['looks burnt through', 'look burnt through'] } },
    one: { lamp: 'one of the lights', motor: 'one of the motors', gauge: 'one of the gauges', other: 'one of the outputs' },
    inspect: { car: 'In for a check before a long trip: make sure nothing is about to fail, or release it.', other: 'In for a routine check: find anything about to fail, or sign it off.' }
  };
  function storyKind(rig, p) {
    var pt = rig.parts[p];
    if (rig.skin !== 'car') return 'other';
    if (pt.t === 'meter') return 'gauge';
    return /lamp|light/i.test(pt.n) ? 'lamp' : 'motor';
  }
  // How a reading differs from what it should be, in words, for the readings the absolute table cannot tell: a light
  // that should blink but shines steady, one that is on but weaker or stronger than it should be.
  var STORY_REL = {
    steady: { lamp: ['has stopped blinking', 'have stopped blinking'], motor: ['has stopped pulsing', 'have stopped pulsing'],
      gauge: ['has stopped moving', 'have stopped moving'], other: ['has stopped cycling', 'have stopped cycling'] },
    weaker: { lamp: ['is dimmer than usual', 'are dimmer than usual'], motor: ['runs slower than usual', 'run slower than usual'],
      gauge: ['reads lower than usual', 'read lower than usual'], other: ['is lower than usual', 'are lower than usual'] },
    stronger: { lamp: ['is brighter than usual', 'are brighter than usual'], motor: ['runs faster than usual', 'run faster than usual'],
      gauge: ['reads higher than usual', 'read higher than usual'], other: ['is higher than usual', 'are higher than usual'] }
  };
  // The phrase for a free reading that went from coarse h to a (coarse = level * 2 + flicker), by kind and number:
  // '' only when the reading is as it should be. Every real difference gets words that are true of it.
  function storyPhrase(kind, a, h, many) {
    if (a === h) return '';
    var k = many ? 1 : 0, W = STORY_WORDS[kind] || STORY_WORDS.other, la = a >> 1, lh = h >> 1;
    function rel(which) { return (STORY_REL[which][kind] || STORY_REL[which].other)[k]; }
    if (la === 0) return W[0][k];                              // out, will not run, shows nothing
    if (lh === 0) return W[a][k];                              // on when it should be off
    if (la === lh) return (a & 1) ? W[5][k] : rel('steady');   // the same level: started or stopped flickering
    if (la === 1) return W[a][k];                              // weak (and flickering)
    if (la === 3) return W[a][k];                              // far too strong (and flickering)
    return rel(la < lh ? 'weaker' : 'stronger');               // normal, against a weak or strong blueprint
  }
  function customerStory(C) {
    var rig = C.rig, cul = S.culprit(C), sy = symptoms(C), said = {}, parts = [], i;
    if (C.inspect) return STORY_WORDS.inspect[rig.skin === 'car' ? 'car' : 'other'];
    for (i = 0; i < sy.length && parts.length < 3; i++) {
      var x = sy[i], p = x.p, nm = rig.parts[p].n, kind = storyKind(rig, p), mine = cul && cul.p === p, many = !mine && plural(nm), ph;
      if (said[p]) continue;
      if (x.s) ph = ((STORY_WORDS.sense[x.s] || {})[x.now] || ['', ''])[many ? 1 : 0];
      else ph = storyPhrase(kind, x.now, x.was, many);
      if (!ph) continue;
      said[p] = 1;
      parts.push((mine ? STORY_WORDS.one[kind] : 'the ' + lc(nm)) + ' ' + ph);  // customerStory is pinned by the Garage daily: keep its words
    }
    var s = parts.length ? parts.join(parts.length > 2 ? ', ' : ' and ').replace(/, ([^,]*)$/, ', and $1') + '.' : 'Something is wrong, but it is hard to say what.';
    s = s.charAt(0).toUpperCase() + s.slice(1);
    for (i = 0; i < C.free.length; i++) {
      var q2 = C.free[i], b = C.cfg0 * C.n, T = C.trueH >= 0 ? C.hyps[C.trueH].sig : C.healthy;
      if (said[q2] || (cul && cul.p === q2) || S.coarse(T[b + q2]) !== S.coarse(C.healthy[b + q2]) || S.coarse(C.healthy[b + q2]) === 0) continue;
      var n2 = rig.parts[q2].n, k2 = storyKind(rig, q2), add = ' The ' + lc(n2) + ' ' + STORY_WORDS.fine[k2][plural(n2) ? 1 : 0] + '.';
      if ((s + add).length <= S.LIMITS2.story) s += add;
      break;
    }
    while (s.length > S.LIMITS2.story && parts.length > 1) { parts.pop(); s = parts.join(' and ') + '.'; s = s.charAt(0).toUpperCase() + s.slice(1); }
    return s.slice(0, S.LIMITS2.story);
  }
  function breakIn(spec, seed, opt) {
    opt = opt || {};
    var base = copy(spec);
    delete base.fault;
    var A = assemble(base);
    if (!A.ok) return { ok: false, errors: A.errors, rejected: [], tries: 0 };
    var order = pickOrder(A.faults, seed | 0), rejected = [], tries = 0, max = opt.tries || order.length;
    for (var i = 0; i < order.length && tries < max; i++) {
      tries++;
      var sp = copy(base);
      sp.fault = { block: order[i].block, fault: order[i].index };
      var R = assemble(sp);
      if (!R.ok) { rejected.push({ words: order[i].words, why: R.errors[0] }); continue; }
      var v = S.validate(R.rig, opt.budget), rig = R.rig;
      // Shows nothing at the start: the customer noticed it with one switch the other way.
      if (!v.ok && /Nothing looks wrong at the start/.test(v.errors[0] || '')) {
        for (var p = 0; p < rig.parts.length && !v.ok; p++) {
          if (rig.parts[p].t !== 'switch') continue;
          var r2 = copy(rig);
          r2.parts[p].on = r2.parts[p].on ? 0 : 1;
          var v2 = S.validate(r2, opt.budget);
          if (v2.ok) { v = v2; rig = r2; }
        }
      }
      if (!v.ok) { rejected.push({ words: order[i].words, why: v.errors[0] }); continue; }
      if (opt.minPar && v.par < opt.minPar) { rejected.push({ words: order[i].words, why: 'Too easy: the free readings give it away (par ' + v.par + ').' }); continue; }
      if (!spec.story) rig.story = draftStory(v.C);
      if (rig.skin === undefined && R.rig.skin) rig.skin = R.rig.skin;
      return { ok: true, rig: rig, v: v, fault: R.fault, tries: tries, rejected: rejected };
    }
    return { ok: false, errors: ['No declared fault of this system is fair on its own.'], rejected: rejected, tries: tries };
  }

  /* ---------- a block alone on a test bench ---------- */
  function bench(id, opt) {
    var B = BY[id];
    if (!B) return null;
    opt = opt || {};
    var sp = { trade: B.trade === 'any' ? (opt.trade || 'car') : B.trade, title: B.name + ' on the bench', story: '', blocks: [], wires: [] }, i;
    for (i = 0; i < B.ports['in'].length; i++) {
      var ip = B.ports['in'][i], fid = 'in' + (i + 1);
      sp.blocks.push({ id: fid, block: 'feed', label: ip.name.charAt(0).toUpperCase() + ip.name.slice(1), kind: ip.kind === '*' ? (opt.kind || 'power') : ip.kind });
      sp.wires.push({ from: fid + '.out', to: 'x.' + ip.name });
    }
    var blk = { id: 'x', block: id };
    if (B.ports['in'].length === 0 && B.ports.out.length === 0) return null;
    if (opt.kind) blk.kind = opt.kind;
    sp.blocks.push(blk);
    for (i = 0; i < B.ports.out.length; i++) {
      var op = B.ports.out[i], gid = 'out' + (i + 1);
      sp.blocks.push({ id: gid, block: 'gauge', label: op.name.charAt(0).toUpperCase() + op.name.slice(1) });
      sp.wires.push({ from: 'x.' + op.name, to: gid + '.in' });
    }
    return sp;
  }

  /* ---------- generated systems ---------- */
  var LAMP_SIDES = [['Left', 'Right'], ['Fog L', 'Fog R'], ['Tail L', 'Tail R']];
  function carSystem(R, level) {
    function chance(x) { return R() < x; }
    function pickOf(arr) { return arr[Math.floor(R() * arr.length)]; }
    var sp = { trade: 'car', title: '', story: '', blocks: [], wires: [] }, src;
    function add(b) { sp.blocks.push(b); return b; }
    function wire(a, b) { sp.wires.push({ from: a, to: b }); }
    var alt = level >= 2 && chance(0.5);
    if (alt) { add({ id: 'alt', block: 'alternator' }); src = 'alt.bplus'; }
    else { add({ id: 'bat', block: 'battery' }); src = 'bat.pos'; }
    if (level >= 1 && !alt && chance(0.6)) { add({ id: 'main', block: 'cable', label: 'Main' }); wire(src, 'main.feed'); src = 'main.out'; }
    if (level >= 1 && chance(0.7)) { add({ id: 'dash', block: 'gauge', names: { g: alt ? 'Volt gauge' : 'Dash lights' } }); wire(src, 'dash.in'); }
    var fb = add({ id: 'fb', block: 'fusebox' });
    wire(src, 'fb.in');
    var pool = ['lamps', 'wiper', 'fan'];
    if (level >= 1) pool.push('starter', 'lamp');
    if (level >= 2) pool.push('sensors');
    var nLoads = level === 0 ? 2 : level === 1 ? 2 + (chance(0.5) ? 1 : 0) : 3, names = {}, fuse = 1, loads = [];
    while (loads.length < nLoads && pool.length) {
      var k = Math.floor(R() * pool.length);
      loads.push(pool[k]); pool.splice(k, 1);
    }
    for (var i = 0; i < loads.length; i++) {
      var f = 'f' + fuse, fp = 'fb.' + f, L = loads[i];
      if (L === 'lamps') {
        var sides = pickOf(LAMP_SIDES);
        names[f] = (sides[0] === 'Left' ? 'Lamp' : sides[0].split(' ')[0]) + ' fuse';
        add({ id: 'lampL', block: 'lamp', label: sides[0] }); add({ id: 'lampR', block: 'lamp', label: sides[1] });
        wire(fp, 'lampL.feed'); wire(fp, 'lampR.feed');
      } else if (L === 'lamp') {
        names[f] = 'Dome fuse';
        add({ id: 'dome', block: 'lamp', label: 'Dome' }); wire(fp, 'dome.feed');
      } else if (L === 'wiper') {
        names[f] = 'Wiper fuse';
        add({ id: 'stalk', block: 'switch', label: 'Wiper' }); add({ id: 'wip', block: 'wiper' });
        wire(fp, 'stalk.feed'); wire(fp, 'wip.feed'); wire('stalk.out', 'wip.sw');
      } else if (L === 'fan') {
        names[f] = 'Fan fuse';
        add({ id: 'thermo', block: 'switch', label: 'Thermo' }); add({ id: 'fan', block: 'fan' });
        wire(fp, 'thermo.feed'); wire(fp, 'fan.feed'); wire('thermo.out', 'fan.cmd');
      } else if (L === 'starter') {
        names[f] = 'Start fuse';
        add({ id: 'key', block: 'ignition' }); add({ id: 'srel', block: 'startrelay' }); add({ id: 'st', block: 'starter' });
        wire(fp, 'key.feed'); wire(fp, 'srel.feed'); wire('key.start', 'srel.coil'); wire(src, 'st.batt'); wire('srel.out', 'st.trigger');
      } else if (L === 'sensors') {
        names[f] = 'ECU fuse';
        add({ id: 'ref', block: 'sensorref' }); add({ id: 'tpsg', block: 'gauge', names: { g: 'Throttle gauge' } }); add({ id: 'mapg', block: 'gauge', names: { g: 'Boost gauge' } });
        wire(fp, 'ref.feed'); wire('ref.a', 'tpsg.in'); wire('ref.b', 'mapg.in');
      }
      fuse++;
    }
    fb.names = names;
    sp.title = loads.length ? { lamps: 'Lights and', lamp: 'Dome light and', wiper: 'Wipers and', fan: 'Cooling fan and', starter: 'Starting and', sensors: 'Sensors and' }[loads[0]] + ' more' : 'A car';
    sp.title = (alt ? 'Charging system: ' : 'Car: ') + sp.title.toLowerCase();
    return sp;
  }
  var GEN_KIND = { home: 'flow', network: 'data', process: 'flow' };
  function genericSystem(trade, R, level) {
    var k = GEN_KIND[trade] || 'power', sp = { trade: trade, title: 'A ' + trade + ' system', story: '', blocks: [], wires: [] };
    sp.blocks.push({ id: 'in1', block: 'feed', kind: k, label: 'Main' }, { id: 'br', block: 'branch', label: 'Line' });
    sp.wires.push({ from: 'in1.out', to: 'br.in' });
    if (level >= 1) {
      sp.blocks.push({ id: 'in2', block: 'feed', label: 'Second' }, { id: 'ok', block: 'approval' }, { id: 'g2', block: 'gauge', label: 'Output' });
      sp.wires.push({ from: 'br.b', to: 'ok.a' }, { from: 'in2.out', to: 'ok.b' }, { from: 'ok.out', to: 'g2.in' });
    } else {
      sp.blocks.push({ id: 'g2', block: 'gauge', label: 'Line B' });
      sp.wires.push({ from: 'br.b', to: 'g2.in' });
    }
    sp.blocks.push({ id: 'g1', block: 'gauge', label: 'Line A' });
    sp.wires.push({ from: 'br.a', to: 'g1.in' });
    if (level >= 2 && R() < 0.7) {
      sp.blocks.push({ id: 'br2', block: 'branch', label: 'Tap' }, { id: 'g3', block: 'gauge', label: 'Tap A' }, { id: 'g4', block: 'gauge', label: 'Tap B' });
      sp.wires.push({ from: 'ok.out', to: 'br2.in' }, { from: 'br2.a', to: 'g3.in' }, { from: 'br2.b', to: 'g4.in' });
    }
    return sp;
  }
  // A random but plausible system of the trade, broken by a declared fault. Tries a few variants of the seed until one
  // assembles and has a fair fault: { ok, rig, v, spec, fault, tries, variants }. Levels 3 and 4: see generateBig.
  function generateSystem(trade, seed, level, opt) {
    if ((level | 0) >= 3) return generateBig(trade, seed, Math.min(4, level | 0), opt);
    opt = copy(opt || {});
    if (opt.minPar === undefined) opt.minPar = 1;          // a job the free readings already solve is no job
    level = Math.max(0, Math.min(2, level | 0));
    for (var t = 0; t < 8; t++) {
      var R = S.rng(((seed | 0) * 31 + t * 7919 + level * 104729) >>> 0);
      var sp = trade === 'car' ? carSystem(R, level) : genericSystem(trade, R, level);
      // A variant that does not fit the bench is passed over for the next one.
      var A = assemble(sp);
      if (!A.ok) continue;
      var b = breakIn(sp, (seed | 0) + t, opt);
      if (b.ok) { b.spec = sp; b.variants = t + 1; return b; }
    }
    return { ok: false, errors: ['No plausible system could be broken fairly for this seed.'] };
  }

  /* ---------- levels 3 and 4: bigger systems, faults chosen for interest ----------
     generateSystem(trade, seed, 3 or 4) builds a bigger system (Garage: more loads sharing a fuse, the alternator with
     its nested boards, the 5 V reference shared by two sensors, the engine computer between the coolant sensor and the
     fan, a harness wire that can chafe; other trades: the generic blocks, two approvals and taps). Then every declared
     fault is weighed by what the engine measures (interest()), not by a guess:
     - RED HERRING: the free point whose reading is worst at the start (the loudest symptom) is not on the culprit, and
       its box does not hold the culprit. Those faults are tried first.
     - CARELESS BILL: the careless line meters the loudest symptom and swaps its box (or fixes it, when it is loose),
       then, when that did not cure it, does the careful job (a comeback first reopens). Its bill over the par bill
       (parBill.total) is the naive ratio. A job is taken when its par is in the level's range (BIG[level].par), exact,
       and its ratio reaches BIG[level].ratio; otherwise the best one seen (in range, red herring, then ratio).
     - LEVEL 4 adds one twist by the seed (TWIST): a comeback (the loudest symptom's box dies when it is replaced, when
       the rules allow it), senses (every load is heard for free: a sound that points at a healthy part), or an
       inspection (a third of them healthy) with a time limit.
     Deterministic: the same trade, seed and level give the same rig. The story is draftStory(C, { level }). */
  var BIG = { 3: { par: [4, 7], ratio: 1.5, tries: 5, checks: 24 }, 4: { par: [5, 9], ratio: 1.8, tries: 5, checks: 24 } };
  var BIG_BUDGET = 60000, INSPECT_MARGIN4 = 0.25;
  var UNITS = {
    lamp: { name: '% light unit', line: 'The lamp, its socket and its lead in one housing. It unclips from behind; a new unit is the easy guess.', open: { min: 10 }, swap: { min: 20, usd: 70 } },
    sensors: { name: 'Sensor loom', line: 'The 5 V reference, the two sensor leads and both sensors, in one loom section under the intake.', open: { min: 15 }, swap: { min: 45, usd: 190 } },
    fan: { name: 'Fan assembly', line: 'The fan relay, the thermal cutout and the motor, sold as one shroud assembly.', open: { min: 20 }, swap: { min: 40, usd: 260 } } };
  function carSystemBig(R, level) {
    function chance(x) { return R() < x; }
    function pickOf(arr) { return arr[Math.floor(R() * arr.length)]; }
    var sp = { trade: 'car', title: '', story: '', blocks: [], wires: [] }, src, n = 0;
    function add(b) { sp.blocks.push(b); return b; }
    function wire(a, b) { sp.wires.push({ from: a, to: b }); }
    var alt = chance(level >= 4 ? 0.6 : 0.5), main = false;
    if (alt) { add({ id: 'alt', block: 'alternator' }); src = 'alt.bplus'; n += 3; }
    else {
      add({ id: 'bat', block: 'battery' }); src = 'bat.pos'; n += 2;
      if (chance(0.5)) { main = true; add({ id: 'main', block: 'cable', label: 'Main' }); wire(src, 'main.feed'); src = 'main.out'; n++; }
    }
    if (chance(level >= 4 ? 0.35 : 0.6)) { add({ id: 'dash', block: 'gauge', names: { g: alt ? 'Volt gauge' : 'Dash lights' } }); wire(src, 'dash.in'); n++; }
    var fb = add({ id: 'fb', block: 'fusebox' }), names = {}, fuse = 1, deep = alt || main;
    wire(src, 'fb.in');
    n += 3;
    // Groups of loads, each on its own fuse; sizes in parts. fanecu needs two columns more than the rest.
    var SIZE = { lamps: 6, sensors: 7, fanecu: 6, wiper: 3, starter: 4, dome: 3, fan: 4 };
    var pool = ['lamps', 'lamps', 'sensors', 'sensors', 'wiper', 'starter', 'dome', 'fan'];
    if (!deep) pool.push('fanecu', 'fanecu');
    var groups = [];
    while (groups.length < 3 && pool.length) {
      var k = Math.floor(R() * pool.length), g = pool[k];
      pool = pool.filter(function (x) { return x !== g; });
      if (n + SIZE[g] + (g === 'lamps' || g === 'wiper' ? 1 : 0) > S.LIMITS2.parts) continue;
      groups.push(g); n += SIZE[g];
    }
    var harness = level >= 3 && chance(0.6), lightsw = level >= 4 && chance(0.4), boxP = level >= 4 ? 0.8 : 0.4;
    // Units that come off the car whole: a light unit, the sensor loom, the fan assembly (closed, with costs).
    function unit(b, box) { if (chance(boxP)) b.box = copy(box); return b; }
    for (var i = 0; i < groups.length; i++) {
      var f = 'f' + fuse, fp = 'fb.' + f, L = groups[i];
      if (L === 'lamps') {
        var sides = pickOf(LAMP_SIDES), feed = fp;
        names[f] = (sides[0] === 'Left' ? 'Lamp' : sides[0].split(' ')[0]) + ' fuse';
        if (lightsw && n < S.LIMITS2.parts) { add({ id: 'lsw', block: 'lightswitch', label: 'Light' }); wire(fp, 'lsw.feed'); feed = 'lsw.out'; n++; lightsw = false; }
        add(unit({ id: 'lampL', block: 'lamp', label: sides[0] }, UNITS.lamp)); add(unit({ id: 'lampR', block: 'lamp', label: sides[1] }, UNITS.lamp));
        wire(feed, 'lampL.feed');
        if (harness && n < S.LIMITS2.parts) { add({ id: 'hw', block: 'wire', label: sides[1] + ' run' }); wire(feed, 'hw.in'); wire('hw.out', 'lampR.feed'); n++; harness = false; }
        else wire(feed, 'lampR.feed');
      } else if (L === 'dome') {
        names[f] = 'Dome fuse';
        add(unit({ id: 'dome', block: 'lamp', label: 'Dome' }, UNITS.lamp)); wire(fp, 'dome.feed');
      } else if (L === 'wiper') {
        names[f] = 'Wiper fuse';
        add({ id: 'stalk', block: 'switch', label: 'Wiper' }); add({ id: 'wip', block: 'wiper' });
        wire(fp, 'stalk.feed');
        if (harness && n < S.LIMITS2.parts) { add({ id: 'hw', block: 'wire', label: 'Wiper run' }); wire(fp, 'hw.in'); wire('hw.out', 'wip.feed'); n++; harness = false; }
        else wire(fp, 'wip.feed');
        wire('stalk.out', 'wip.sw');
      } else if (L === 'fan') {
        names[f] = 'Fan fuse';
        add({ id: 'thermo', block: 'switch', label: 'Thermo' }); add(unit({ id: 'fan', block: 'fan' }, UNITS.fan));
        wire(fp, 'thermo.feed'); wire(fp, 'fan.feed'); wire('thermo.out', 'fan.cmd');
      } else if (L === 'fanecu') {
        names[f] = 'Fan fuse';
        add({ id: 'cts', block: 'tempsensor' }); add({ id: 'ecu', block: 'ecufan' }); add({ id: 'tg', block: 'gauge', names: { g: 'Temp gauge' } }); add(unit({ id: 'fan', block: 'fan' }, UNITS.fan));
        wire(fp, 'cts.feed'); wire('cts.temp', 'ecu.temp'); wire('cts.temp', 'tg.in'); wire(fp, 'fan.feed'); wire('ecu.cmd', 'fan.cmd');
      } else if (L === 'starter') {
        names[f] = 'Start fuse';
        add({ id: 'key', block: 'ignition' }); add({ id: 'srel', block: 'startrelay' }); add({ id: 'st', block: 'starter' });
        wire(fp, 'key.feed'); wire(fp, 'srel.feed'); wire('key.start', 'srel.coil'); wire(src, 'st.batt'); wire('srel.out', 'st.trigger');
      } else if (L === 'sensors') {
        names[f] = 'ECU fuse';
        add(unit({ id: 'ref', block: 'sensorref' }, UNITS.sensors)); add({ id: 'tpsg', block: 'gauge', names: { g: 'Throttle gauge' } }); add({ id: 'mapg', block: 'gauge', names: { g: 'Boost gauge' } });
        wire(fp, 'ref.feed'); wire('ref.a', 'tpsg.in'); wire('ref.b', 'mapg.in');
      }
      fuse++;
    }
    fb.names = names;
    var TT = { lamps: 'lights', dome: 'dome light', wiper: 'wipers', fan: 'cooling fan', fanecu: 'cooling fan', starter: 'starting', sensors: 'sensors' };
    sp.title = (alt ? 'Charging: ' : 'Car: ') + groups.slice(0, 2).map(function (x) { return TT[x]; }).join(', ') + (groups.length > 2 ? ' and more' : '');
    return sp;
  }
  function genericSystemBig(trade, R, level) {
    var k = GEN_KIND[trade] || 'power', sp = { trade: trade, title: 'A bigger ' + trade + ' system', story: '', blocks: [], wires: [] };
    function add(b) { sp.blocks.push(b); }
    function wire(a, b) { sp.wires.push({ from: a, to: b }); }
    add({ id: 'in1', block: 'feed', kind: k, label: 'Main' }); add({ id: 'br', block: 'branch', label: 'Line' });
    add({ id: 'in2', block: 'feed', label: 'Second' }); add({ id: 'ok', block: 'approval' });
    wire('in1.out', 'br.in'); wire('br.b', 'ok.a'); wire('in2.out', 'ok.b');
    add({ id: 'g1', block: 'gauge', label: 'Line A' }); wire('br.a', 'g1.in');
    add({ id: 'br2', block: 'branch', label: 'Tap' }); wire('ok.out', 'br2.in');
    add({ id: 'g3', block: 'gauge', label: 'Tap A' }); wire('br2.a', 'g3.in');
    if (level >= 4 || R() < 0.5) {
      add({ id: 'ok2', block: 'approval', label: 'Check' }); add({ id: 'g4', block: 'gauge', label: 'Checked' });
      wire('br2.b', 'ok2.a'); wire('in2.out', 'ok2.b'); wire('ok2.out', 'g4.in');
    } else { add({ id: 'g4', block: 'gauge', label: 'Tap B' }); wire('br2.b', 'g4.in'); }
    add({ id: 'g2', block: 'gauge', label: 'Output' }); wire('ok.out', 'g2.in');
    return sp;
  }
  // How loud a change from h to a (coarse readings) looks: nothing at all is loudest.
  function loudness(a, h) {
    if (a === h) return 0;
    if (a === 0) return 10;
    return 2 * Math.abs((a >> 1) - (h >> 1)) + ((a & 1) !== (h & 1) ? 1 : 0);
  }
  var SENSE_LOUD = { smell: [0, 8], heat: [0, 3, 7], sound: [0, 3, 3, 3, 3, 3], look: [0, 2, 2, 2] };
  // The symptoms at the start: every free reading and free sense that differs from the healthy system, loudest first
  // (ties by part order, readings before senses). [{ p, s?, now, was, loud }]; s is a sense name for a free sense.
  function symptoms(C) {
    var T = C.trueH >= 0 ? C.hyps[C.trueH].sig : C.healthy, b = C.cfg0 * C.n, out = [], i;
    for (i = 0; i < C.free.length; i++) {
      var p = C.free[i], a = S.coarse(T[b + p]), h = S.coarse(C.healthy[b + p]);
      if (a !== h) out.push({ p: p, now: a, was: h, loud: loudness(a, h), o: out.length });
    }
    if (C.senses) {
      var TS = C.trueH >= 0 ? C.hyps[C.trueH].sen : C.senHealthy, s0 = C.cfg0 * C.nSP;
      for (i = 0; i < C.freeS.length; i++) {
        var x = C.freeS[i], pt = C.spts[x], sn = S.SENSES[pt.s];
        if (pt.p === undefined || pt.p < 0 || TS[s0 + x] === C.senHealthy[s0 + x]) continue;
        out.push({ p: pt.p, s: sn, now: TS[s0 + x], was: C.senHealthy[s0 + x], loud: (SENSE_LOUD[sn] || [])[TS[s0 + x]] || 1, o: out.length });
      }
    }
    out.sort(function (u, v) { return (v.loud - u.loud) || (u.p - v.p) || (u.o - v.o); });
    for (i = 0; i < out.length; i++) delete out[i].o;
    return out;
  }
  function holds(C, m, p) { return m >= 0 && !!((C.mods[m].mask >> p) & 1); }
  // The interest of a validated job (v = S.validate(rig)): { loud, redHerring, naive: { line, total, verdict },
  // parTotal, ratio }. loud is the loudest symptom's part (-1 when nothing shows). The careless line: meter it, swap its
  // innermost box (opening the boxes around it) or, when it is loose, fix it the way the readings so far allow, then
  // (a comeback reopens first) the par line. ratio = naive total / par bill total.
  function interest(rig, v) {
    v = v || S.validate(rig, BIG_BUDGET);
    if (!v.ok || !v.parBill) return null;
    var C = v.C, sy = symptoms(C), cul = S.culprit(C), out = { loud: -1, redHerring: false, naive: null, parTotal: v.parBill.total, ratio: null };
    if (!sy.length) return out;
    var p = sy[0].p, m = C.modOf[p], line = [{ k: 'meter', p: p }], i;
    out.loud = p;
    out.redHerring = !!cul && cul.p !== p && !holds(C, m, cul.p);
    if (m >= 0) {
      var anc = C.mods[m].anc.slice().reverse();
      for (i = 0; i < anc.length; i++) line.push({ k: 'open', m: anc[i] });
      line.push({ k: 'swap', m: m });
    } else {
      var G0 = S.replay(C, line), left = S.hypsLeft(G0), mode = 0;
      for (i = 0; i < left.length; i++) if (left[i].p === p) { mode = left[i].mode; break; }
      line.push({ k: 'fix', p: p, mode: mode });
    }
    var G1 = S.replay(C, line);
    if (G1.verdict === 'comeback') line.push({ k: 'reopen' });
    if (!G1.solved || G1.verdict === 'comeback') line = line.concat(v.parBill.line);
    var B = S.billOf(C, line);
    out.naive = { line: line, total: B.total, verdict: B.verdict, solved: B.solved };
    out.ratio = v.parBill.total ? Math.round(100 * B.total / v.parBill.total) / 100 : null;
    return out;
  }
  var TWIST = ['comeback', 'comeback', 'senses', 'senses', 'inspect'];
  // A harness wire runs inside the loom: buried (a probe on it costs one more).
  function bury(rig, index) {
    var k = index['hw.w'];
    if (k !== undefined && rig.parts[k]) rig.parts[k].b = 1;
  }
  function generateBig(trade, seed, level, opt) {
    opt = copy(opt || {});
    var L = BIG[level], budget = opt.budget || BIG_BUDGET, best = null, bestScore = -1, checks = 0;
    var R0 = S.rng(((seed | 0) ^ 0x51DA11E5 ^ Math.imul(level, 0x2545F491)) >>> 0);
    var twist = level >= 4 ? TWIST[Math.floor(R0() * TWIST.length)] : null, healthy = twist === 'inspect' && R0() < 1 / 3;
    // The par this seed aims at, so the jobs of a level spread over its range.
    // Senses make tests cheaper: the range starts one lower, as in generate2.
    var lo = L.par[0] - (twist === 'senses' ? 1 : 0), target = lo + Math.floor(R0() * (L.par[1] - lo + 1)), I, v;
    function score(v2, I2, c2) {
      var inR = v2.par >= lo && v2.par <= L.par[1];
      return (inR ? 20 : 0) - Math.abs(v2.par - target) + (v2.exact ? 4 : 0) + (I2 && I2.redHerring ? 6 : 0) + Math.min(4, (I2 && I2.ratio) || 0) +
        (c2.many ? 1 : 0) + (c2.km >= 0 && v2.C.killM ? 2 : 0);
    }
    function isGood(v2, I2) {
      return v2.exact && v2.par >= lo && v2.par <= L.par[1] && (twist === 'inspect' || (!!I2 && I2.redHerring && I2.ratio >= L.ratio));
    }
    for (var t = 0; t < L.tries; t++) {
      var R = S.rng(((seed | 0) * 31 + t * 7919 + level * 104729) >>> 0);
      var sp = trade === 'car' ? carSystemBig(R, level) : genericSystemBig(trade, R, level);
      var A = assemble(sp);
      if (!A.ok) continue;
      // The candidates: by likelihood (seeded), red herrings first.
      var order = pickOrder(A.faults, (seed | 0) + t), rh = [], rest = [], i;
      if (twist === 'inspect' && healthy) order = [null];
      for (i = 0; i < order.length; i++) {
        var spx = copy(sp);
        if (order[i]) spx.fault = { block: order[i].block, fault: order[i].index };
        var B = assemble(spx);
        if (!B.ok) continue;
        var rig = B.rig;
        bury(rig, B.index);
        if (twist === 'inspect') rig.inspect = 1;
        var C = S.compile(rig);
        if (order[i] && C.trueH < 0) continue;
        var sy = symptoms(C), cul = S.culprit(C), many = 0, seen = {};
        if (twist === 'senses' && sy.length) {
          // Senses: the loudest symptom can be heard for free (when it is a load): a sound that points at a healthy part.
          rig.senses = 1;
          rig.free = rig.parts[sy[0].p].t === 'load' ? [{ p: sy[0].p, s: 'sound' }] : [];
          C = S.compile(rig);
          sy = symptoms(C);
        }
        if (twist !== 'inspect' && !sy.length) continue;
        for (var z = 0; z < sy.length; z++) if (!seen[sy[z].p]) { seen[sy[z].p] = 1; many++; }
        var red = !!cul && sy.length > 0 && cul.p !== sy[0].p && !holds(C, C.modOf[sy[0].p], cul.p);
        var km = twist === 'comeback' && red ? C.modOf[sy[0].p] : -1;
        (red ? rh : rest).push({ rig: rig, fault: B.fault, red: red, km: km, many: many >= 2 });
      }
      var cands = rh.concat(rest);
      for (i = 0; i < cands.length && i < L.checks; i++) {
        var c = cands[i];
        v = null;
        checks++;
        if (c.km >= 0) {
          // The comeback: the loudest symptom's box dies when it is replaced, when the rules allow that link.
          var rk = copy(c.rig), ks = (rk.kills || []).slice(0, S.MAX_KILLS - 1);
          ks.push({ m: c.km });
          rk.kills = ks;
          v = S.validate(rk, budget);
          if (v.ok) c.rig = rk;
        }
        if (!v || !v.ok) v = S.validate(c.rig, budget);
        if (!v.ok || v.par < 1) continue;
        if (twist === 'inspect') {
          if (!v.exact || !v.parBill || !(v.needMin > 0)) continue;
          c.rig.limit = { min: Math.max(1, Math.min(S.LIMIT_MAX, Math.ceil(v.needMin * (1 + INSPECT_MARGIN4)))) };
          v = S.validate(c.rig, budget);
          if (!v.ok) continue;
        }
        I = twist === 'inspect' ? null : interest(c.rig, v);
        var sc = score(v, I, c);
        if (sc > bestScore) {
          bestScore = sc;
          best = { ok: true, rig: c.rig, v: v, fault: c.fault, interest: I, spec: sp, variants: t + 1, twist: twist };
        }
      }
      // Stop at a good job on the target par, or at any good job after a few variants.
      if (best && isGood(best.v, best.interest) && (best.v.par === target || t >= 1)) break;
    }
    if (!best) {
      // Nothing fair in the big variants: the level 2 generator, so a job always comes out.
      var low = generateSystem(trade, seed, 2, opt);
      if (low.ok) { low.level = 2; low.twist = null; low.interest = interest(low.rig, low.v); }
      return low;
    }
    best.level = level;
    best.tries = checks;
    best.rig.story = draftStory(best.v.C, { level: level });
    return best;
  }

  /* ---------- the daily job of a trade ----------
     dailyJob(trade, dateKey) -> { rig, level, version, key, trade, par, gain, index, twist } or null for a bad key.
     dateKey is 'YYYY-MM-DD'. The level follows the weekday (DAILY_LEVELS, Sunday first): Monday and Tuesday 2,
     Wednesday and Thursday 3, Friday to Sunday 4. The seed is hashStr('kaput-' + trade + '-daily-' + dateKey), as the
     other dailies do. DAILY_K candidates are generated from hashStr('choose:' + seed + ':' + i) (as KaputAnalysis.choose
     does) and the one whose careless bill (interest().naive.total) exceeds its par bill most is the daily; ties go to
     the lower i. An inspection has no careless line and gains 0. level is the weekday's; rig.level is not stored.
     VERSIONS. DAILY_VERSION is 1. The rule: never change what a version produces for a date already published (test/
     test-daily.js pins every date of version 1 from 2026-12-01 to 2027-12-31 in test/fixtures/garage-daily.json). A
     change to the generator, the levels or the choice goes into version 2, used from a future date on (DAILY_FROM
     gets an entry), and version 1 stays reproducible for the days before it. Anything dailyJob calls (generateSystem
     levels 2 to 4, interest, draftStory's level 3 and 4 story, the Garage blocks) is therefore frozen for version 1. */
  var DAILY_VERSION = 1, DAILY_K = 3, DAILY_LEVELS = [4, 2, 2, 3, 3, 4, 4];
  var DAILY_FROM = [{ version: 1, from: '2026-12-01' }];
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function dailyVersion(dateKey) {
    var v = DAILY_FROM[0].version;
    for (var i = 0; i < DAILY_FROM.length; i++) if (dateKey >= DAILY_FROM[i].from) v = DAILY_FROM[i].version;
    return v;
  }
  function dailyJob(trade, dateKey) {
    var m = typeof dateKey === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey) : null;
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    var level = DAILY_LEVELS[dt.getUTCDay()], seed = hashStr('kaput-' + trade + '-daily-' + dateKey), best = null;
    for (var i = 0; i < DAILY_K; i++) {
      var g = generateSystem(trade, hashStr('choose:' + seed + ':' + i), level);
      if (!g.ok) continue;
      var I = g.interest !== undefined ? g.interest : interest(g.rig, g.v);
      var gain = I && I.naive ? I.naive.total - I.parTotal : 0;
      if (!best || gain > best.gain) best = { rig: g.rig, level: level, version: dailyVersion(dateKey), key: dateKey, trade: trade, par: g.v.par, gain: gain, index: i, twist: g.twist || null };
    }
    return best;
  }

  var api = { KINDS: KINDS, BLOCKS: BLOCKS, block: function (id) { return BY[id] || null; }, assemble: assemble, breakIn: breakIn, pickOrder: pickOrder,
    draftStory: draftStory, bench: bench, generateSystem: generateSystem, BIG: BIG, symptoms: symptoms, interest: interest,
    STORY_WORDS: STORY_WORDS, storyPhrase: storyPhrase, hashStr: hashStr, dailyJob: dailyJob, DAILY_VERSION: DAILY_VERSION, DAILY_LEVELS: DAILY_LEVELS,
    DAILY_K: DAILY_K, DAILY_FROM: DAILY_FROM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputBlocks = api;
})(this);
