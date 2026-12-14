/* Full jobs: Plumbing (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the customer: right
   first time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a like-for-like tank gas water heater swap (shut off, drain, swap, connect, soap-test the gas, fill and purge air, light), about 2 to 3 hours.
  R.add({
    id: 'fj-pl-heater', shop: 'plumbing', grade: 4,
    title: 'Swap a gas water heater',
    story: 'The old tank is leaking at the base. Swap in a new gas heater, with the water back on by 10:30 and hot water by 11:15.',
    scene: 'A basement closet. The old tank sits in a rusty puddle, full of sediment after fifteen years. The family of four is home, with the water off while you work. The fittings and the two water connectors come from the bin in your van, where returned and spare parts get mixed together.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 480 }, ticks: 14,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'hose', name: 'Drain hose' }, { id: 'tank', name: 'New tank' }],
    stock: [
      { id: 'tank', name: 'New 40-gallon gas tank', cost: 480, fresh: 520, line: 'On the dolly in the driveway.' },
      { id: 'fit', name: 'Nipples and fittings', cost: 14, fresh: 22, line: 'From the van bin.' },
      { id: 'flex', name: 'Two water connectors', cost: 16, fresh: 20, line: 'Coiled loose in the same bin.' }
    ],
    steps: [
      { id: 'prep', name: 'Make up the new tank', on: ['you'], dur: 2, uses: ['fit'], line: 'The short pipes taped and screwed in, the relief valve on, out in the driveway.' },
      { id: 'shut', name: 'Shut off gas and water', on: ['you'], dur: 1, line: 'Gas valve off, the cold valve off, a hot tap open upstairs.' },
      { id: 'drain', name: 'Drain the old tank', on: ['hose'], dur: 3, after: ['shut'], line: 'A hose from the drain valve to the floor drain. It runs by itself.' },
      { id: 'swap', name: 'Swap the tanks', on: ['you', 'helper'], dur: 2, after: ['drain'], uses: ['tank'], line: 'Cut loose, carry the old one up the stairs, the new one down.' },
      { id: 'hook', name: 'Connect water, gas and vent', on: ['you'], dur: 2, after: ['swap', 'prep'], uses: ['flex'] },
      { id: 'soap', name: 'Soap the gas joints', on: ['you'], dur: 1, opt: true, after: ['hook'], line: 'Soapy water on every gas joint, and watch for bubbles.' },
      { id: 'fill', name: 'Fill the tank', on: ['tank'], dur: 2, after: ['hook'], line: 'Cold on, the hot tap open until it runs without air.' },
      { id: 'light', name: 'Light it and heat', on: ['tank'], dur: 3, after: ['fill'], line: 'Pilot lit, the dial set, the first tank heating.' }
    ],
    rules: [
      { k: 'by', a: 'fill', t: 10, loss: 2, why: 'The whole house has no water until the new tank is full. The family was told 10:30.' },
      { k: 'by', a: 'light', t: 13, loss: 2, why: 'The customer was promised hot water by 11:15.' },
      { k: 'first', a: 'soap', b: 'light', loss: 4, why: 'A gas joint that leaks a little is found with soap, not with a flame. Light it first and a small leak goes unnoticed until the customer smells gas.' }
    ],
    faults: [
      { id: 'thread', name: 'A fitting had chewed threads', k: 'bad', stock: 'fit', loss: 4, why: 'A nipple with damaged threads seals for a day, then leaks at the top of the tank and rusts it. The customer calls you back.' },
      { id: 'kink', name: 'A connector had been kinked', k: 'bad', stock: 'flex', loss: 3, why: 'A connector bent sharp in the bin splits at the crease under house pressure. A slow drip under a brand new tank.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the bin parts', dur: 0, cost: 0, line: 'A glance in the light.', reads: { '': 'Clean brass. The connectors are coiled up.', thread: 'Clean brass. The connectors are coiled up.', kink: 'Clean brass. The connectors are coiled up.' } },
      { id: 'run', name: 'Run the nipples in by hand', dur: 1, cost: 0, line: 'Thread each one into the new tank, fingers only.', reads: { '': 'Both run in smooth and snug.', thread: 'One binds after two turns and will not go further.' } },
      { id: 'cap', name: 'Pressure-test the connectors', on: ['helper'], dur: 1, cost: 0, line: 'The helper caps each one and pumps it up on the test pump.', reads: { '': 'Both hold, dry.', kink: 'One beads water at a crease.' } }
    ],
    how: ['Why you drain first and soap before you light', 'An old tank full of sediment drains slowly, so the drain hose goes on first and runs while you make up the new tank. Gas joints are tested with soapy water because a small leak makes bubbles long before anyone smells it. A flame finds the leak too, the hard way.']
  });

  // Real procedure: plumbing rough-in of a bathroom and its inspection: glue the plastic drains first because solvent cement needs about two hours above 60 F before a water test, crimp the water lines meanwhile, fill the drains to the test height, pump up the water lines, guard the studs with nail plates, walk the inspector through.
  R.add({
    id: 'fj-pl-rough', shop: 'plumbing', grade: 4,
    title: 'Rough-in before the inspector',
    story: 'Run the drains and water lines for a new bathroom in open studs. Both have to be holding a test when the inspector walks in at 1:30.',
    scene: 'A bathroom addition, bare studs, with the heat already on. The inspector comes once a week, and the drywall crew is booked for tomorrow. The crimp tool is the old one that rides loose in the van. The rubber test plug for the drain has been blown up and let down on a hundred jobs.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 14,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'glue', name: 'Glued joints' }],
    stock: [
      { id: 'pipe', name: 'Pipe, rings and fittings', cost: 210, fresh: 230 },
      { id: 'crimp', name: 'Crimp tool', cost: 0, fresh: 85, line: 'Yours, from the bottom of the van.' },
      { id: 'plug', name: 'Rubber test plug', cost: 0, fresh: 35, line: 'Yours, patched with use.' }
    ],
    steps: [
      { id: 'water', name: 'Crimp the water lines', on: ['you'], dur: 3, uses: ['pipe', 'crimp'], line: 'Flexible pipe to the sink, the toilet and the shower, a copper ring crimped on every fitting.' },
      { id: 'drain', name: 'Glue up the drains', on: ['you'], dur: 2, uses: ['pipe'], line: 'Primer, cement, a quarter turn, and hold each joint.' },
      { id: 'set', name: 'Let the glue cure', on: ['glue'], dur: 4, after: ['drain'], line: 'Two hours before any water stands on it. It looks after itself.' },
      { id: 'fill', name: 'Plug and fill the drains', on: ['helper'], dur: 1, after: ['set'], uses: ['plug'], line: 'The plug pumped up in the low end, and water poured in until the tall pipe stands full.' },
      { id: 'pump', name: 'Pump up the water lines', on: ['you', 'helper'], dur: 1, after: ['water'], line: 'You on the test pump, the helper feeling every joint.' },
      { id: 'plates', name: 'Nail plates on the studs', on: ['helper'], dur: 1, opt: true, after: ['water', 'drain'], line: 'Steel plates wherever a pipe runs close behind the face of a stud.' },
      { id: 'walk', name: 'Walk the inspector through', on: ['you'], dur: 1, after: ['fill', 'pump'], line: 'The water level, the gauge, every joint in sight.' }
    ],
    rules: [
      { k: 'by', a: 'walk', t: 11, loss: 4, why: 'The inspector leaves at 1:30 and comes back next week. The drywall crew loses its day.' },
      { k: 'first', a: 'plates', b: 'walk', loss: 2, why: 'Without steel plates a drywall screw can go right into the pipe. The inspector writes it up and has to come back.' },
      { k: 'gap', a: 'pump', b: 'walk', max: 2, loss: 2, why: 'Other trades bump a line that stands under test all day. The inspector wants to see it freshly pumped and holding.' }
    ],
    faults: [
      { id: 'jaw', name: 'The crimp tool was out of adjustment', k: 'bad', stock: 'crimp', loss: 4, why: 'Rings squeezed a hair too little hold for now and let go months later, inside a finished wall.' },
      { id: 'valve', name: 'The test plug had a slow hole', k: 'bad', stock: 'plug', loss: 3, why: 'The plug goes soft and the water in the drains drops while the inspector looks at it. He cannot pass a test that does not hold.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the tools', dur: 0, cost: 0, line: 'Out on the subfloor, under the work light.', reads: { '': 'Old and scuffed, and nothing cracked.', jaw: 'Old and scuffed, and nothing cracked.', valve: 'Old and scuffed, and nothing cracked.' } },
      { id: 'gauge', name: 'Crimp one ring and gauge it', dur: 1, cost: 2, line: 'A scrap of pipe, one ring, and the slotted gauge that came with the tool.', reads: { '': 'The GO slot slides on. The NO-GO slot does not.', jaw: 'Neither slot will slide over the ring.' } },
      { id: 'tub', name: 'Hold the plug under water', on: ['helper'], dur: 1, cost: 0, line: 'Pumped up in a bucket for half an hour.', reads: { '': 'No bubbles, and still hard.', valve: 'A bubble every few seconds, and softer than it was.' } }
    ],
    how: ['Why the slow joint goes first', 'Plastic drains are welded with cement, and the joint needs hours before it can hold back water. So the drains go first and cure while you do the water lines. Crimp tools drift as they wear. The go and no-go gauge is the only way to know, because a loose ring looks just like a good one and passes today\'s test. It fails later, behind the tile.']
  });
  // Real procedure: replacing a seized main shut-off and a pressure-reducing valve with the curb stop shut: drain down, cut out, sweat in a bench-built assembly, refill, flush, set at a gauge.
  R.add({
    id: 'fj-pl-prv', shop: 'plumbing', grade: 5,
    title: 'New main valve and pressure valve',
    story: 'Cut out a seized main shut-off and the pressure valve after it, and solder in new ones. The family wants water back by 11:30.',
    scene: 'A crawlspace entry by the meter. The main shut-off will not turn and the house pressure swings. You shut the water off at the street, at the curb valve, an old one that turns stiffly. The new pressure valve came back from another job in an opened box, and the flux can was left open in the van all summer.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'line', name: 'House lines' }],
    stock: [
      { id: 'valve', name: 'New ball valve', cost: 28, fresh: 30 },
      { id: 'prv', name: 'Pressure valve', cost: 95, fresh: 140, line: 'In an opened box, back from another job.' },
      { id: 'flux', name: 'Solder and flux', cost: 6, fresh: 12, line: 'The can sat open in the van.' }
    ],
    steps: [
      { id: 'build', name: 'Build the new valves', on: ['you'], dur: 2, uses: ['valve', 'prv'], line: 'Ball valve, unions and pressure valve, put together dry on the bench.' },
      { id: 'curb', name: 'Shut the curb valve', on: ['you'], dur: 1, line: 'The long key down the curb box, and open the low taps.' },
      { id: 'drain', name: 'Drain the house lines', on: ['line'], dur: 3, after: ['curb'], line: 'The low taps run until they stop.' },
      { id: 'cut', name: 'Cut out the old valves', on: ['you'], dur: 1, after: ['drain'] },
      { id: 'sweat', name: 'Sweat in the new valves', on: ['you', 'helper'], dur: 2, after: ['cut', 'build'], uses: ['flux'], line: 'You on the torch, the helper holding the assembly square.' },
      { id: 'fill', name: 'Open the curb and refill', on: ['line'], dur: 2, after: ['sweat'], line: 'Slowly, with the top taps open for the air.' },
      { id: 'flush', name: 'Flush the taps', on: ['helper'], dur: 1, opt: true, after: ['fill'], line: 'The helper runs every tap full, aerators off, until it runs clear.' },
      { id: 'set', name: 'Set the pressure', on: ['you'], dur: 1, after: ['fill'], uses: ['prv'], line: 'A gauge on the hose bib, the adjusting screw turned to the mark.' }
    ],
    rules: [
      { k: 'gap', a: 'drain', b: 'sweat', max: 1, loss: 3, why: 'Water creeps back down a drained line within minutes. A wet pipe will not take solder: the joint looks fine and seeps later.' },
      { k: 'by', a: 'set', t: 15, loss: 2, why: 'The family was told water back by 11:30.' },
      { k: 'first', a: 'flush', b: 'set', loss: 2, why: 'Solder bits and scale shaken loose by the work end up in the aerators and the new valve\'s screen. Flush the taps before you set the pressure.' }
    ],
    faults: [
      { id: 'letby', name: 'The curb valve was letting water by', k: 'slow', lane: 'line', add: 2, why: 'An old curb valve that does not close tight lets a trickle through. The lines take longer to drain and to settle.' },
      { id: 'grit', name: 'The pressure valve had grit in its seat', k: 'bad', stock: 'prv', loss: 4, why: 'Grit in the seat lets pressure creep past the valve overnight. The relief valve on the heater drips and the customer calls back.' },
      { id: 'flux', name: 'The flux had dried out', k: 'bad', stock: 'flux', loss: 3, why: 'Dried flux does not clean the copper. The solder balls up instead of pulling into the joint, and a joint seeps.' }
    ],
    cases: [[], ['letby'], ['grit'], ['flux'], ['letby', 'grit'], ['letby', 'flux']],
    checks: [
      { id: 'look', name: 'Look over the van stock', dur: 0, cost: 0, line: 'Open the box and the can.', reads: { '': 'A clean valve in its box. Flux in the can.', grit: 'A clean valve in its box. Flux in the can.', flux: 'A clean valve in its box. Flux in the can.' } },
      { id: 'bench', name: 'Bench-test the pressure valve', dur: 1, cost: 0, line: 'On the test bottle in the van, with a gauge.', reads: { '': 'Holds steady at the mark.', grit: 'Creeps slowly up past the mark.' } },
      { id: 'can', name: 'Tin a scrap of pipe', on: ['you'], dur: 1, cost: 2, line: 'Flux and solder on an offcut, a few dollars of material.', reads: { '': 'The solder flows round in a bright ring.', flux: 'The solder balls up and rolls off.' } }
    ],
    how: ['Why a drained line has to be soldered at once', 'Solder only flows into a clean, dry, hot joint. Water left in the pipe soaks up the torch heat, and the joint never gets hot enough. A curb valve that lets water by keeps feeding the line, so the pipe is soldered right after it drains, with the bench work already done.']
  });

  // Real procedure: replacing a sewage ejector pump: power locked off, pit pumped down, lid unbolted, old pump out, new one in with its check valve and vent union, lid resealed, several full cycles watched.
  R.add({
    id: 'fj-pl-ejector', shop: 'plumbing', grade: 5,
    title: 'New pump in the sewage pit',
    story: 'The pump in the basement pit quit overnight. Put in a new one and have the house draining again by 11:20, before the birthday party.',
    scene: 'A basement bathroom and a laundry that drain to a sealed pit in the floor. The family upstairs has agreed not to run water. The new pump, its float and the lid gasket all come in one box, the last one at the supply house. The pit sits a foot from brand new carpet.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Job card', stock: 'From the supply house', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'pit', name: 'The pit' }],
    stock: [
      { id: 'pump', name: 'New ejector pump', cost: 360, fresh: 410, line: 'With the float already tied on.' },
      { id: 'seal', name: 'Lid gasket', cost: 20, fresh: 32, line: 'Folded flat in the bottom of the box.' },
      { id: 'flap', name: 'Check valve and couplings', cost: 38, fresh: 45 }
    ],
    steps: [
      { id: 'empty', name: 'Pump the pit down', on: ['pit'], dur: 3, line: 'A trash pump through the inspection plug, hose out to the yard cleanout. It runs by itself.' },
      { id: 'off', name: 'Lock the power off', on: ['you'], dur: 1, opt: true, line: 'Breaker off, a lock and a tag on it, and the plug pulled.' },
      { id: 'build', name: 'Make up the new pump', on: ['you'], dur: 3, uses: ['pump', 'flap'], line: 'Pipe cut to length, its small drain hole drilled, the check valve on.' },
      { id: 'lid', name: 'Unbolt the lid', on: ['you'], dur: 1, line: 'Eight rusty bolts, the old pipe cut above the floor.' },
      { id: 'swap', name: 'Old pump out, new one in', on: ['you', 'helper'], dur: 2, after: ['empty', 'lid', 'build'], line: 'One lifts, one holds the bag and the light.' },
      { id: 'close', name: 'Seal the lid and the vent', on: ['you'], dur: 1, after: ['swap'], uses: ['seal'], line: 'Gasket, bolts in a star pattern, the vent joined up again.' },
      { id: 'cycle', name: 'Run it through three cycles', on: ['helper'], dur: 2, after: ['close'], line: 'Water in from the laundry sink, and watch it start, empty and stop.' }
    ],
    rules: [
      { k: 'first', a: 'off', b: 'lid', loss: 4, why: 'The float can start the pump at any moment with your hands in the pit. Lock the power off before the lid comes up.' },
      { k: 'gap', a: 'empty', b: 'swap', max: 1, loss: 3, why: 'Every drain in the house still runs to that pit. Left standing, it fills again, and it comes over the edge when the old pump is lifted.' },
      { k: 'by', a: 'cycle', t: 14, loss: 2, why: 'The family was told 11:20, with twenty guests on the way.' }
    ],
    faults: [
      { id: 'run', name: 'A toilet upstairs was running', k: 'slow', lane: 'pit', add: 2, why: 'A toilet that never stops filling sends a steady stream to the pit. It takes much longer to pump down.' },
      { id: 'float', name: 'The float on the new pump hung up', k: 'bad', stock: 'pump', loss: 4, why: 'With the float caught, the pump does not shut off. It runs dry, overheats, and quits in a week.' },
      { id: 'gasket', name: 'The lid gasket was split', k: 'bad', stock: 'seal', loss: 3, why: 'A split gasket lets sewer gas into the basement. The customer smells it as soon as you leave.' }
    ],
    cases: [[], ['run'], ['float'], ['gasket'], ['float', 'gasket'], ['run', 'float'], ['run', 'gasket']],
    checks: [
      { id: 'box', name: 'Look at the box', dur: 0, cost: 0, line: 'Before you carry it down the stairs.', reads: { '': 'Factory tape, never cut.', float: 'Cut open once and taped shut again.', gasket: 'Cut open once and taped shut again.' } },
      { id: 'bucket', name: 'Run the pump in a barrel', on: ['you'], dur: 1, cost: 0, line: 'Clean water in a trash barrel, the float left to rise and fall.', reads: { '': 'Starts, pumps down, clicks off.', float: 'Starts, pumps down, and goes on running.' } },
      { id: 'bend', name: 'Bend the gasket around', on: ['helper'], dur: 1, cost: 0, line: 'Opened out flat and worked along its whole length.', reads: { '': 'Springs back, smooth all the way around.', gasket: 'Opens at the fold, right through.' } }
    ],
    how: ['Why you test a pump before the lid goes on', 'Once the lid is sealed, every mistake costs the whole job again. So the new pump gets a run in clean water first, with its float rising and falling. The pit has to be pumped down last, right before the swap, because the house keeps draining into it. A box that was opened before may hold a part somebody sent back, and one look cannot say which.']
  });
  // Master class. Real case (docs/research/master-class/building.md, case P1): a well pump starting every 15 seconds
  // with every tap shut; the gauge fell from 68 to 38 psi; closing the valve before the tank held the house, so the
  // leak was on the well side; a new check valve did nothing. Digging found a leaking joint on the buried line, then
  // a second, smaller leak on the branch to the pool. Slow leaks hide in gauge drift ("Results that vary", plumbing),
  // and a check valve down the well, or pulling the pump at about $600, is the costly suspect pros prove first.
  R.add({
    id: 'fj-pl-well', shop: 'plumbing', grade: 6,
    title: 'The well pump that never rests',
    story: 'The well pump starts by itself with every tap shut, day and night. The last plumber installed a new check valve at the tank: no change. The family wants water by 4:00.',
    scene: 'A farmhouse on a drilled well. 250 feet of buried plastic line run from the well to the tank in the basement, with a branch off it to the pool. Recharging the tank air slowed the cycling once, for a week. You have gauges, a leak microphone and a pressure logger.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 16,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }],
    conds: [{ id: 'still', name: 'Sat an hour, all shut' }],
    stock: [],
    steps: [
      { id: 'sit', name: 'Shut all, let it sit', on: [], dur: 2, opt: true, sets: ['still'], line: 'Every tap and the pool fill shut, the pump left to settle for an hour.' },
      { id: 'dig', name: 'Dig and fix the main', on: ['you', 'helper'], dur: 4, opt: true, cost: 450, clears: ['still'], line: 'Dug by hand 38 inches down where you think it is, the bad joint cut out and coupled. The line is drained to do it.' },
      { id: 'pull', name: 'Pull pump, new check', on: ['you', 'helper'], dur: 4, opt: true, cost: 600, clears: ['still'], line: 'The pump hauled up the well on its pipe, the check valve above it replaced, and lowered back.' },
      { id: 'pool', name: 'Mend the pool branch', on: ['you', 'helper'], dur: 3, opt: true, cost: 300, clears: ['still'], line: 'The pool line dug along its run and the leaking fitting replaced. The line is drained to do it.' },
      { id: 'back', name: 'Pump up and hand back', on: ['you'], dur: 1, line: 'Everything open again, the bill to the family. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'The family was told water by 4:00, with the animals to water.' }
    ],
    faults: [
      { id: 'main', name: 'A buried joint leaks on the main line', k: 'cause', fix: ['dig'], loss: 8,
        why: 'Water leaks out of a buried joint all day. The pump starts every few seconds and wears out. Until it is dug up and mended, it never rests.' },
      { id: 'chk', name: 'The check valve down the well leaks back', k: 'cause', fix: ['pull'], loss: 8,
        why: 'Water runs back down the well through the old check valve above the pump. The new one at the tank cannot stop it. Until it is replaced, the pump keeps starting.' },
      { id: 'pool', name: 'The pool branch leaks slowly', k: 'cause', when: ['still'], tries: 2, fix: ['pool'], loss: 8,
        why: 'A small leak on the pool line loses a few psi an hour. The pump tops it up all night. Until it is mended, the cycling and the bill go on.' }
    ],
    cases: [['main'], ['chk'], ['pool'], ['main', 'pool']],
    checks: [
      { id: 'house', name: 'Shut the tank valve, read both', dur: 1, cost: 0, line: 'The valve before the tank shut, a gauge on each side of it.',
        reads: { '': 'Neither needle moves in the minutes you watch.', main: 'The house side holds; the well side falls.', chk: 'The house side holds; the well side falls.', pool: 'The house side holds; the well side falls.' } },
      { id: 'drop', name: 'Taps shut, time the gauge', dur: 1, cost: 0, again: 3, line: 'Every tap shut, the pump off at the top of its run, the gauge watched for ten minutes.',
        reads: { '': 'Holds at 60 psi for the ten minutes.', main: 'Falls from 68 to 38 psi in seconds; the pump kicks on.', chk: 'Falls from 68 to 38 psi in seconds; the pump kicks on.', pool: 'Falls 1 psi in the ten minutes.' } },
      { id: 'mic', name: 'Listen along the buried line', dur: 2, cost: 0, line: 'The leak microphone on the ground every ten feet from the house to the well.',
        reads: { '': 'Quiet along the main line.', main: 'A steady hiss about 90 feet out from the house.', chk: 'Quiet along the line; a gurgle at the well cap as the pressure falls.' } },
      { id: 'log', name: 'Leave a pressure logger on', dur: 4, cost: 0, watch: true, adds: ['still'], line: 'Everything shut, a logger on the tank tee for two hours.',
        reads: { '': 'Flat at 60 psi for the two hours.', main: 'Falls to 38 psi every 15 seconds; the pump restarts all along.', chk: 'Falls to 38 psi every 15 seconds; the pump restarts all along.', pool: 'Falls 8 psi over the two hours; the pump tops it up once.' } }
    ],
    how: ['Why a leak you cannot see is found with valves and time', 'A well system should hold its pressure with every tap shut. If the pump keeps starting, water is going somewhere: out of a buried pipe, or back down the well. Shut a valve and see which side still falls. A fast leak shows in seconds and can hide a slow one. A slow leak shows only after the water settles, and the gauge drifts, so read it more than once. Prove the fix the same way.']
  });

  // Master class. Real case (docs/research/master-class/building.md, case P3): two rooms that smelled of sewage only on
  // some days, never the bathroom; every trap was full and the vent had been moved during an addition. Which way the air
  // moves through the house decides when it shows. Pros seal the roof vents, push smoke into the drains and look for it
  // indoors. A trap that gets pulled empty reads full an hour later, once somebody has run the tap.
  R.add({
    id: 'fj-pl-smell', shop: 'plumbing', grade: 6,
    title: 'The smell that comes and goes',
    story: 'A back bedroom smells of sewer on some days and not on others. Two plumbers smelled nothing and found water in every trap. The family has company at 4:00.',
    scene: 'A house with a bedroom added on behind the hall bath, with a small shower of its own. The old vent pipe was rerouted through the new wall during that work, and the toilet was set again on the new floor. The smell comes most on days with the windows shut, when the family cooks and washes. Nobody notices it in the bath, where a fan is always on. You have a gas sniffer and a smoke machine.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 16,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }],
    conds: [{ id: 'pull', name: 'Shut up, fans running' }, { id: 'rush', name: 'Washer just emptied' }],
    stock: [],
    steps: [
      { id: 'fans', name: 'Close up, fans on', on: [], dur: 1, opt: true, sets: ['pull'], line: 'Windows shut, the range hood, the bath fan and the dryer all running, so the house pulls air in wherever it can.' },
      { id: 'wash', name: 'Empty the washer and tub', on: [], dur: 1, opt: true, sets: ['rush'], line: 'A full tub and a full washer let go down the drain together.' },
      { id: 'wall', name: 'Open the wall, mend the vent', on: ['you', 'helper'], dur: 4, opt: true, cost: 650, line: 'The bedroom wall cut open along the vent pipe, the bad piece replaced, the drywall patched.' },
      { id: 'seat', name: 'Pull and reset the toilet', on: ['you'], dur: 2, opt: true, cost: 340, line: 'Toilet up, the floor ring built up to the new floor, a new seal, toilet down and caulked.' },
      { id: 'roof', name: 'Clear the vent at the roof', on: ['you', 'helper'], dur: 3, opt: true, cost: 320, line: 'Up on the roof with an auger and a hose, down to the first bend.' },
      { id: 'back', name: 'Hand the house back', on: ['you'], dur: 1, line: 'Everything put away, the bill to the family. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'The family has company at 4:00 and needs you gone by then.' }
    ],
    faults: [
      { id: 'split', name: 'The vent pipe is split inside the wall', k: 'cause', when: ['pull'], fix: ['wall'], loss: 8,
        why: 'Sewer air comes out of a split in the vent and into the wall. When the fans pull on the house, it reaches the bedroom. Until the pipe is mended, it comes back every time they cook.' },
      { id: 'ring', name: 'The toilet seal leaks air at the floor', k: 'cause', when: ['pull'], fix: ['seat'], loss: 8,
        why: 'The seal under the toilet holds water and not air. The fans draw sewer air under the floor and into the bedroom. Until the toilet is reset, the smell comes back.' },
      { id: 'dry', name: 'The shower trap gets pulled empty', k: 'cause', when: ['rush'], tries: 2, fix: ['roof'], loss: 8,
        why: 'The vent is half blocked at the roof. A big rush of water then pulls the shower trap empty, until somebody showers and fills it again. Until the vent is clear, it keeps happening.' }
    ],
    cases: [['split'], ['ring'], ['dry'], ['split', 'dry'], ['ring', 'dry']],
    checks: [
      { id: 'sniff', name: 'Sniffer along the walls', dur: 1, cost: 0, again: 2, line: 'The probe along the bedroom baseboard and at each outlet.',
        reads: { '': '0 along every wall and at every outlet.', split: 'Climbs to 40 low on the wall toward the bath.', ring: 'Climbs to 40 low on the wall toward the bath.' } },
      { id: 'trap', name: 'Light and stick in the traps', dur: 1, cost: 0, again: 3, line: 'A flashlight and a dry stick down each drain.',
        reads: { '': 'Two inches of water in every trap.', dry: 'Two inches in the sink and tub. The shower stick comes up damp at the tip.' } },
      { id: 'bag', name: 'Tape a bag around the toilet', dur: 1, cost: 0, line: 'Plastic taped to the floor all around the base, with the probe inside.',
        reads: { '': '0 inside the bag after ten minutes.', ring: 'Climbs to 60 inside the bag.' } },
      { id: 'smoke', name: 'Smoke the drains', dur: 4, cost: 60, adds: ['pull'], line: 'Roof vents capped, smoke pushed in at the cleanout, the fans on, and a walk through every room.',
        reads: { '': 'No smoke indoors. The gauge on the machine holds.', split: 'Smoke comes out around the bedroom outlet.', ring: 'Smoke curls out under the bowl in the bath.' } }
    ],
    how: ['Why a sewer smell depends on the fans', 'Drains are full of sewer air, and the water in each trap keeps it there. A range hood and a dryer push air out of the house, so the house pulls air in through any gap, and a small opening that is quiet all week starts to smell. A trap can fail too, when a big rush of water pulls it empty because the vent is blocked. An hour later somebody runs the tap and it looks fine. So make the conditions first, then test, and test twice.']
  });})(typeof window !== 'undefined' ? window : globalThis);
