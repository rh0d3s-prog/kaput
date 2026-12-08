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
      { id: 'cap', name: 'Cap a connector at the hose bib', on: ['helper'], dur: 1, cost: 0, line: 'The helper caps each one and pumps it up on the test pump.', reads: { '': 'Both hold, dry.', kink: 'One beads water at a crease.' } }
    ],
    how: ['Why you drain first and soap before you light', 'An old tank full of sediment drains slowly, so the drain hose goes on first and runs while you make up the new tank. Gas joints are tested with soapy water because a small leak makes bubbles long before anyone smells it. A flame finds the leak too, the hard way.']
  });

  // Real procedure: replacing a seized main shut-off and a pressure-reducing valve with the curb stop shut: drain down, cut out, sweat in a bench-built assembly, refill, flush, set at a gauge.
  R.add({
    id: 'fj-pl-prv', shop: 'plumbing', grade: 5,
    title: 'New main valve and pressure valve',
    story: 'Cut out a seized main shut-off and the pressure valve after it, and sweat in new ones. The family wants water back by 11:30.',
    scene: 'A crawlspace entry by the meter. The main shut-off will not turn and the house pressure swings. You shut the street at the curb valve, an old one that turns stiff. The new pressure valve came back from another job in an opened box, and the flux tin was left open in the van all summer.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Job card', stock: 'Van stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'line', name: 'House lines' }],
    stock: [
      { id: 'valve', name: 'New ball valve', cost: 28, fresh: 30 },
      { id: 'prv', name: 'Pressure valve', cost: 95, fresh: 140, line: 'In an opened box, back from another job.' },
      { id: 'flux', name: 'Solder and flux', cost: 6, fresh: 12, line: 'The tin sat open in the van.' }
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
      { id: 'grit', name: 'The returned pressure valve had grit in its seat', k: 'bad', stock: 'prv', loss: 4, why: 'Grit in the seat lets pressure creep past the valve overnight. The relief valve on the heater drips and the customer calls back.' },
      { id: 'flux', name: 'The flux had dried out', k: 'bad', stock: 'flux', loss: 3, why: 'Dried flux does not clean the copper. The solder balls up instead of pulling into the joint, and a joint seeps.' }
    ],
    cases: [[], ['letby'], ['grit'], ['flux'], ['letby', 'grit'], ['letby', 'flux']],
    checks: [
      { id: 'look', name: 'Look over the van stock', dur: 0, cost: 0, line: 'Open the box and the tin.', reads: { '': 'A clean valve in its box. Flux in the tin.', grit: 'A clean valve in its box. Flux in the tin.', flux: 'A clean valve in its box. Flux in the tin.' } },
      { id: 'bench', name: 'Bench-test the pressure valve', dur: 1, cost: 0, line: 'On the test bottle in the van, with a gauge.', reads: { '': 'Holds steady at the mark.', grit: 'Creeps slowly up past the mark.' } },
      { id: 'tin', name: 'Tin a scrap of pipe', on: ['you'], dur: 1, cost: 2, line: 'Flux and solder on an offcut, a few dollars of material.', reads: { '': 'The solder flows round in a bright ring.', flux: 'The solder balls up and rolls off.' } }
    ],
    how: ['Why a drained line has to be soldered at once', 'Solder only flows into a clean, dry, hot joint. Water left in the pipe soaks up the torch heat, and the joint never gets hot enough. A curb valve that lets water by keeps feeding the line, so the pipe must be drained and sweated together, with the bench work already done.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
