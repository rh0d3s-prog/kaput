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
      { id: 'prep', name: 'Make up the new tank', on: ['you'], dur: 2, uses: ['fit'], line: 'Nipples taped in, the relief valve on, out in the driveway.' },
      { id: 'shut', name: 'Shut off gas and water', on: ['you'], dur: 1, line: 'Gas cock off, the cold valve off, a hot tap open upstairs.' },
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
      { k: 'first', a: 'soap', b: 'light', loss: 4, why: 'A gas joint that weeps is found with soap, not with a flame. Light it first and a small leak goes unnoticed until the customer smells gas.' }
    ],
    faults: [
      { id: 'thread', name: 'A fitting had chewed threads', k: 'bad', stock: 'fit', loss: 4, why: 'A nipple with damaged threads seals for a day, then weeps at the top of the tank and rusts it. The customer calls you back.' },
      { id: 'kink', name: 'A connector had been kinked', k: 'bad', stock: 'flex', loss: 3, why: 'A connector bent sharp in the bin splits at the crease under house pressure. A slow drip under a brand new tank.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the bin parts', dur: 0, cost: 0, line: 'A glance in the light.', reads: { '': 'Clean brass. The connectors are coiled up.', thread: 'Clean brass. The connectors are coiled up.', kink: 'Clean brass. The connectors are coiled up.' } },
      { id: 'run', name: 'Run the nipples in by hand', dur: 1, cost: 0, line: 'Thread each one into the new tank, fingers only.', reads: { '': 'Both run in smooth and snug.', thread: 'One binds after two turns and will not go further.' } },
      { id: 'cap', name: 'Pressure-test the connectors', on: ['helper'], dur: 1, cost: 0, line: 'The helper caps each one and pumps it up on the test pump.', reads: { '': 'Both hold, dry.', kink: 'One beads water at a crease.' } }
    ],
    how: ['Why you drain first and soap before you light', 'An old tank full of sediment drains slowly, so the drain hose goes on first and runs while you make up the new tank. Gas joints are tested with soapy water because a small leak makes bubbles long before anyone smells it. A flame finds the leak too, the hard way.']
  });

  // Real procedure: replacing a seized main shut-off and a pressure-reducing valve with the curb stop shut: drain down, cut out, sweat in a bench-built assembly, refill, flush, set at a gauge.
  R.add({
    id: 'fj-pl-prv', shop: 'plumbing', grade: 5,
    title: 'New main valve and pressure valve',
    story: 'Cut out a seized main shut-off and the pressure valve after it, and sweat in new ones. The family wants water back by 11:30.',
    scene: 'A crawlspace entry by the meter. The main shut-off will not turn and the house pressure swings. You shut the street at the curb valve, an old one that turns stiff. The new pressure valve came back from another job in an opened box, and the flux can was left open in the van all summer.',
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
      { id: 'build', name: 'Build the new valves', on: ['you'], dur: 2, uses: ['valve', 'prv'], line: 'Ball valve, unions and pressure valve, dry-fit on the bench.' },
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
      { id: 'letby', name: 'The curb valve was letting water by', k: 'slow', lane: 'line', add: 2, why: 'An old curb valve that does not seat lets a trickle through. The lines take longer to drain and to settle.' },
      { id: 'grit', name: 'The pressure valve had grit in its seat', k: 'bad', stock: 'prv', loss: 4, why: 'Grit in the seat lets pressure creep past the valve overnight. The relief valve on the heater drips and the customer calls back.' },
      { id: 'flux', name: 'The flux had dried out', k: 'bad', stock: 'flux', loss: 3, why: 'Dried flux does not clean the copper. The solder balls up instead of pulling into the joint, and a joint seeps.' }
    ],
    cases: [[], ['letby'], ['grit'], ['flux'], ['letby', 'grit'], ['letby', 'flux']],
    checks: [
      { id: 'look', name: 'Look over the van stock', dur: 0, cost: 0, line: 'Open the box and the can.', reads: { '': 'A clean valve in its box. Flux in the can.', grit: 'A clean valve in its box. Flux in the can.', flux: 'A clean valve in its box. Flux in the can.' } },
      { id: 'bench', name: 'Bench-test the pressure valve', dur: 1, cost: 0, line: 'On the test bottle in the van, with a gauge.', reads: { '': 'Holds steady at the mark.', grit: 'Creeps slowly up past the mark.' } },
      { id: 'can', name: 'Tin a scrap of pipe', on: ['you'], dur: 1, cost: 2, line: 'Flux and solder on an offcut, a few dollars of material.', reads: { '': 'The solder flows round in a bright ring.', flux: 'The solder balls up and rolls off.' } }
    ],
    how: ['Why a drained line has to be soldered at once', 'Solder only flows into a clean, dry, hot joint. Water left in the pipe soaks up the torch heat, and the joint never gets hot enough. A curb valve that lets water by keeps feeding the line, so the pipe must be drained and sweated together, with the bench work already done.']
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
})(typeof window !== 'undefined' ? window : globalThis);
