/* Full jobs: Heating and cooling (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on comfort.
   Refrigerant, gas and line voltage work is for a licensed technician. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a split-system condenser install: set, braze with nitrogen flowing, nitrogen standing test, vacuum to a few hundred microns, decay test, open the valves, start-up and charge check.
  R.add({
    id: 'fj-hv-condenser', shop: 'hvac', grade: 4,
    title: 'Install a new air conditioner',
    story: 'Set a new outdoor unit, braze in the line set and filter drier, pull a vacuum and start it up. It is 94 degrees out and the cooling must run by 3:15.',
    scene: 'A hot afternoon at a small house, with an older couple waiting inside with fans. The old unit is already gone. The filter drier on your truck was found with its caps off, and the vacuum pump came back from a wet job last week.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 15, unit: 'min', start: 720 }, ticks: 14,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'nitro', name: 'Nitrogen' }, { id: 'pump', name: 'Vacuum pump' }],
    stock: [
      { id: 'unit', name: 'New outdoor unit', cost: 900, fresh: 999, line: 'Charged at the factory, on the pad.' },
      { id: 'drier', name: 'Filter drier and sight glass', cost: 18, fresh: 26, line: 'Found on the truck with their caps off.' },
      { id: 'oil', name: 'Vacuum pump oil', cost: 0, fresh: 9, line: 'In the pump since the last job.' }
    ],
    steps: [
      { id: 'set', name: 'Set the unit on its pad', on: ['you'], dur: 1, uses: ['unit'] },
      { id: 'braze', name: 'Braze in the lines and drier', on: ['you', 'nitro'], dur: 2, after: ['set'], uses: ['drier'], line: 'Nitrogen flowing through the pipe while you braze, so no scale forms inside.' },
      { id: 'press', name: 'Pressure-test with nitrogen', on: ['nitro'], dur: 2, after: ['braze'], line: 'Pressurize the lines and let them stand.' },
      { id: 'wire', name: 'Wire the disconnect and stat', on: ['you'], dur: 2, line: 'Power to the disconnect, the thermostat cable to the unit.' },
      { id: 'vac', name: 'Pull a vacuum', on: ['pump'], dur: 3, after: ['press'], uses: ['oil'], line: 'The pump on the service ports, a micron gauge on the line.' },
      { id: 'hold', name: 'Valve off and watch the gauge', on: [], dur: 1, opt: true, after: ['vac'], line: 'Close the pump off and see if the vacuum holds.' },
      { id: 'open', name: 'Open the valves', on: ['you'], dur: 1, after: ['vac'], line: 'Release the factory charge into the lines.' },
      { id: 'start', name: 'Start up and check the charge', on: ['you'], dur: 2, after: ['open', 'wire'] }
    ],
    rules: [
      { k: 'first', a: 'hold', b: 'open', loss: 3, why: 'Open the valves without a hold test and a small leak at a joint goes unnoticed. The unit is low on charge and warm by next month.' },
      { k: 'gap', a: 'vac', b: 'open', max: 1, loss: 2, why: 'A line set left sitting in vacuum slowly draws air and damp in at any fitting. Open the valves as soon as the gauge has held.' },
      { k: 'by', a: 'start', t: 13, loss: 3, why: 'The couple inside are in their eighties and it is 90 degrees in the house. Cooling by 3:15.' }
    ],
    faults: [
      { id: 'wet', name: 'The open drier had soaked up moisture', k: 'bad', stock: 'drier', loss: 4, why: 'A drier left open on a truck soaks up moisture from the air. In the system it lets the water go: it freezes at the metering device and turns the oil to acid.' },
      { id: 'oil', name: 'The pump oil was full of water', k: 'bad', stock: 'oil', loss: 3, why: 'Pump oil that took in water on the last job cannot pull a deep vacuum. Moisture is left in the lines.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the drier and pump', dur: 0, cost: 0, line: 'A glance at the drier ends and the pump.', reads: { '': 'Clean copper ends. The pump looks fine.', wet: 'Clean copper ends. The pump looks fine.', oil: 'Clean copper ends. The pump looks fine.' } },
      { id: 'glass', name: 'Look at the pump sight glass', on: ['you'], dur: 1, cost: 0, line: 'Tip the pump and look at the oil.', reads: { '': 'Clear oil, up to the line.', oil: 'Cloudy, milky oil.' } },
      { id: 'eye', name: 'Read the moisture eye', on: ['you'], dur: 1, cost: 0, line: 'Cap the sight glass, let its eye settle, read the color against the ring.', reads: { '': 'The eye is green: dry.', wet: 'The eye has turned yellow: wet.' } }
    ],
    how: ['Why a vacuum, and why a hold test', 'Air and water left in the lines do not belong with refrigerant. Water freezes in the tiny metering opening and makes acid with the oil. A deep vacuum boils the water off, but only with clean pump oil. Valving the pump off and watching the gauge shows whether it holds: if it rises, there is a leak or water still in there.']
  });

  // Real procedure: a straight gas furnace replacement, usually a 4 to 8 hour day: bend the transition, shut down, pull, set, vent, gas and wiring, start-up and combustion check.
  R.add({
    id: 'fj-hv-furnace', shop: 'hvac', grade: 5,
    title: 'Furnace swap on a cold morning',
    story: 'Replace a dead furnace on a freezing morning, with a young family at home. The heat must be off as short a time as can be, and back on by noon.',
    scene: 'A basement furnace room. Ten degrees outside, and the house is holding at 64 with the old furnace limping. The new furnace was opened at the warehouse to check the model. Your helper is two weeks on the job. The vent fittings come from the rack at the shop.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 9,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }],
    stock: [
      { id: 'furn', name: 'New furnace', cost: 900, fresh: 999, line: 'Opened at the warehouse and taped shut again.' },
      { id: 'ign', name: 'Igniter in the furnace', cost: 0, fresh: 45, line: 'A spare is on the truck.' },
      { id: 'vent', name: 'Vent pipe and fittings', cost: 40, fresh: 55, line: 'From the shop rack.' }
    ],
    steps: [
      { id: 'off', name: 'Shut off gas and power', on: ['you'], dur: 1, line: 'The heat goes off now.' },
      { id: 'plenum', name: 'Make the plenum transition', on: ['helper'], dur: 2, line: 'Sheet metal cut and folded to join the new furnace to the old duct.' },
      { id: 'pull', name: 'Pull the old furnace', on: ['you'], dur: 1, after: ['off'], line: 'Disconnect everything and wheel it clear on the dolly.' },
      { id: 'set', name: 'Set the new furnace', on: ['you', 'helper'], dur: 1, after: ['pull'], uses: ['furn'], line: 'Down the stairs and onto its base, the two of you.' },
      { id: 'vent', name: 'Fit the vent and drain', on: ['helper'], dur: 1, after: ['set'], uses: ['vent'] },
      { id: 'gas', name: 'Gas, wiring and plenum', on: ['you'], dur: 2, after: ['set', 'plenum'], line: 'The gas line joined, the thermostat wired, the plenum fastened and sealed.' },
      { id: 'haul', name: 'Haul the old one out', on: ['helper'], dur: 1, after: ['pull'], line: 'Up the stairs and onto the truck.' },
      { id: 'start', name: 'Start up and test', on: ['you'], dur: 1, after: ['vent', 'gas'], uses: ['ign'], line: 'Watch a full heat cycle, check the gas pressure and the flame.' }
    ],
    rules: [
      { k: 'gap', a: 'off', b: 'start', max: 5, loss: 3, why: 'With the heat off the house drops a degree every twenty minutes. Much past two hours the nursery is cold and the pipes on the outside wall are at risk.' },
      { k: 'by', a: 'start', t: 8, loss: 2, why: 'The family was told the heat would be back by noon.' }
    ],
    faults: [
      { id: 'slow', name: 'The new helper was slow', k: 'slow', lane: 'helper', add: 1, why: 'Two weeks in, sheet metal and lifting take longer than you planned for.' },
      { id: 'crack', name: 'The igniter had cracked', k: 'bad', stock: 'ign', loss: 4, why: 'A hot surface igniter is brittle. A knock at the warehouse cracks it, and the furnace tries, fails to light, and locks out.' },
      { id: 'crush', name: 'A vent fitting was crushed', k: 'bad', stock: 'vent', loss: 4, why: 'A crushed vent fitting chokes the exhaust. The pressure switch will not close, so the furnace keeps shutting down.' }
    ],
    cases: [[], ['slow'], ['crack'], ['crush'], ['slow', 'crack'], ['slow', 'crush']],
    checks: [
      { id: 'look', name: 'Look over the parts', dur: 0, cost: 0, line: 'Open the furnace door and the vent box.', reads: { '': 'Everything looks new and clean.', crack: 'Everything looks new and clean.', crush: 'Everything looks new and clean.' } },
      { id: 'ohm', name: 'Meter the igniter', dur: 0, cost: 0, line: 'Unplug it and read across it.', reads: { '': 'A steady reading of about sixty ohms.', crack: 'No reading at all: open.' } },
      { id: 'dry', name: 'Dry-fit the vent run', on: ['helper'], dur: 1, cost: 0, line: 'The helper slips every piece together on the floor.', reads: { '': 'It all slides together round and true.', crush: 'One elbow is oval and will not slide on.' } }
    ],
    how: ['Why the heat stays on until you are ready', 'A furnace swap is a race against a cooling house. Everything that can be done with the old furnace running is done first: the plenum is bent, the parts are checked. Only then does the heat go off, and the time from off to start-up is what the family feels.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
