/* Full jobs: Logic and controls (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on uptime:
   the line back on time and staying up. Real safety circuits are tested by qualified people. Ids are stable: saved
   results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: replacing a tank float switch. Lock out the panel and heater before draining (an element run dry burns
  // out), drain, swap the float, check its contact with a meter, refill, and lift the float by hand before restarting.
  R.add({
    id: 'fj-lg-float', shop: 'logic', grade: 4,
    title: 'New float switch in the lunch stop',
    story: 'The rinse tank\'s level control has been overfilling. Swap its float switch while the line is stopped for lunch, and have the line running again by 1:00.',
    scene: 'A parts-washing line in a small plant. The rinse tank has a heater, a fill valve and a float switch that tells the level relay when to stop filling. Stores sent up a spare float from the shelf. The drain was slow to empty the last time the tank was cleaned.',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 5, unit: 'min', start: 720 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The helper' }, { id: 'tank', name: 'Rinse tank' }],
    stock: [
      { id: 'float', name: 'Spare float switch', cost: 45, fresh: 70, line: 'New: one from the supplier counter, sealed, with a test tag.' }
    ],
    steps: [
      { id: 'drain', name: 'Drain the rinse tank', on: ['tank'], dur: 3, line: 'Open the drain valve to the floor drain.' },
      { id: 'lock', name: 'Lock out the tank panel', on: ['you'], dur: 1, line: 'Heater and pump off, your lock on, test it dead.' },
      { id: 'swap', name: 'Swap the float switch', on: ['you', 'helper'], dur: 2, after: ['drain'], uses: ['float'], line: 'The helper holds the cover plate; you move the wires.' },
      { id: 'wire', name: 'Check the level logic', on: ['you'], dur: 1, after: ['swap'], line: 'Meter the float through the relay to the fill valve.' },
      { id: 'fill', name: 'Refill the tank', on: ['tank'], dur: 3, after: ['swap'] },
      { id: 'cycle', name: 'Cycle the float by hand', on: ['you', 'tank'], dur: 1, after: ['fill', 'wire'], opt: true, line: 'Lift and drop it; the fill valve should shut and open.' },
      { id: 'restart', name: 'Restart the line', on: ['you', 'helper'], dur: 1, after: ['fill', 'wire'], line: 'Locks off, heater on, the conveyor started.' }
    ],
    rules: [
      { k: 'first', a: 'lock', b: 'drain', loss: 4, why: 'Drain the tank with the heater live and the element sits in air. It burns out in minutes, and the line waits a day for a new one.' },
      { k: 'first', a: 'cycle', b: 'restart', loss: 2, why: 'A float wired the wrong way round is found by the tank overflowing onto the line, unless you lift it by hand first.' },
      { k: 'by', a: 'restart', t: 12, loss: 3, why: 'The line restarts at 1:00 with the afternoon shift. Every minute after is parts not washed.' }
    ],
    faults: [
      { id: 'badfloat', name: 'The spare float was faulty', k: 'bad', stock: 'float', loss: 5, why: 'The spare from the shelf had a sticking contact. The tank overfilled again within the hour and the line stopped.' },
      { id: 'slowdrain', name: 'The drain was part blocked', k: 'slow', lane: 'tank', add: 1, why: 'Sludge in the drain line slowed every drain and fill.' }
    ],
    checks: [
      { id: 'look', name: 'Look at the spare', dur: 0, cost: 0, line: 'Out of the box, under the light.', reads: { '': 'Clean, the right part number, the leads intact.', badfloat: 'Clean, the right part number, the leads intact.' } },
      { id: 'bench', name: 'Bench-test the spare', on: ['you'], dur: 1, cost: 0, line: 'A meter on the contact, lifting and dropping the float.', reads: { '': 'The contact closes as the float lifts and opens as it drops, every time.', badfloat: 'The contact closes as the float lifts, and once in three drops stays closed.' } },
      { id: 'flow', name: 'Pour a bucket down the drain', dur: 0, cost: 0, line: 'Into the tank drain\'s floor gully, the same line.', reads: { '': 'It runs away at once with a swirl.', slowdrain: 'It stands in the gully a while before it goes.' } }
    ],
    how: ['How a float runs a fill valve', 'A float switch is a contact that a floating weight opens or closes. The level relay reads it: low, open the fill valve; high, shut it. A contact that sticks shut tells the relay the tank is still low, so it keeps filling. A meter on the contact while you lift and drop the float shows it; a look does not. And always lock out the heater before the water goes: an element out of water burns out.']
  });
  // Real procedure: replacing a machine's safety relay and its 24 V supply. Lock out, change the parts, load the changed
  // program, then a functional test: open each guard door with the machine running to prove it stops. Fake safety parts
  // are a known problem in the trade.
  R.add({
    id: 'fj-lg-guard', shop: 'logic', grade: 5,
    title: 'New guard relay before the early shift',
    story: 'A press is getting a new safety relay and a new 24 volt supply for its door switches. Fit them, load the new program, test every door, and run by 7:00.',
    scene: 'A metal shop at 5 am. The press has three guard doors; the safety relay stops it if any door opens. The controller program was changed for the new relay. Stores bought this order of parts in a hurry, and the old cable to the controller loads programs slowly some days.',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 15, unit: 'min', start: 300 }, ticks: 10,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The helper' }, { id: 'plc', name: 'The controller' }],
    stock: [
      { id: 'relay', name: 'Safety relay', cost: 160, fresh: 180, line: 'New: one from the maker\'s own distributor, brought over by van.' },
      { id: 'psu', name: '24 volt supply', cost: 35, fresh: 40, line: 'New: one from the distributor\'s van.' }
    ],
    steps: [
      { id: 'pull', name: 'Pull the old relay, supply', on: ['you', 'helper'], dur: 1, line: 'Label every wire before it comes off.' },
      { id: 'lock', name: 'Lock out the press', on: ['you'], dur: 1, line: 'Main isolator off, your lock on, test it dead.' },
      { id: 'fit', name: 'Fit the new relay and supply', on: ['you', 'helper'], dur: 2, after: ['pull'], uses: ['relay', 'psu'], line: 'On the rail, wired to the labels.' },
      { id: 'load', name: 'Load the new program', on: ['plc'], dur: 2, after: ['fit'], line: 'From the laptop, over the cable.' },
      { id: 'doors', name: 'Wire the door switches', on: ['you'], dur: 2, after: ['fit'], line: 'Two channels from each door to the relay.' },
      { id: 'test', name: 'Open every door, running', on: ['you', 'helper'], dur: 1, after: ['load', 'doors'], opt: true, line: 'One at the press, one at the doors: each must stop it.' },
      { id: 'restart', name: 'Hand the press back', on: ['you'], dur: 1, after: ['load', 'doors'], line: 'Locks off, sign the work order.' }
    ],
    rules: [
      { k: 'first', a: 'lock', b: 'pull', loss: 5, why: 'The old relay\'s terminals are live until the press is locked out. A slip shorts the supply and takes the controller down with it.' },
      { k: 'first', a: 'test', b: 'restart', loss: 5, why: 'A door channel wired wrong lets the press run with that door open. Only opening each door with it running proves it; the shift is not started on a guard nobody tried.' },
      { k: 'by', a: 'restart', t: 8, loss: 3, why: 'The early shift starts on the press at 7:00. Every quarter hour after is a crew standing.' }
    ],
    faults: [
      { id: 'badrelay', name: 'The relay was a fake', k: 'bad', stock: 'relay', loss: 6, why: 'A copy of the maker\'s relay, from a cheap seller. One channel opened late, so the press could make one more stroke after a door opened.' },
      { id: 'badpsu', name: 'The supply was weak', k: 'bad', stock: 'psu', loss: 4, why: 'The supply sagged under load. The relay dropped out at random and stopped the press all morning.' },
      { id: 'slowload', name: 'The cable loaded slowly', k: 'slow', lane: 'plc', add: 1, why: 'The old cable kept dropping back to a slow speed, so the program took longer to load.' }
    ],
    cases: [[], ['badrelay'], ['badpsu'], ['slowload'], ['badrelay', 'slowload'], ['badpsu', 'slowload']],
    checks: [
      { id: 'receipt', name: 'Read the stores receipt', dur: 0, cost: 0, line: 'Who each part was bought from.', reads: { '': 'Both from the usual distributor.', badrelay: 'One line is from a seller stores have not used before; the part number is smudged.', badpsu: 'One line is from a seller stores have not used before; the part number is smudged.' } },
      { id: 'bench', name: 'Bench-test the relay', on: ['you'], dur: 1, cost: 0, line: 'Open both channels together and watch them drop.', reads: { '': 'Both channels drop together.', badrelay: 'One channel drops a beat after the other.' } },
      { id: 'load', name: 'Load-test the supply', on: ['helper'], dur: 1, cost: 0, line: 'A meter on the output with a test load on.', reads: { '': 'Steady at 24 volts with the load on.', badpsu: 'Sags to 21 volts with the load on.' } }
    ],
    how: ['Why a safety relay has two channels', 'A safety relay watches each guard door on two separate channels and stops the machine if either opens. Both must drop together: a channel that drops late lets the machine make one more stroke. A copied relay can look right and still do that, and a weak supply makes a good relay drop out at random. Bench-test both before they go in, and test each door with the machine running before the shift gets it.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
