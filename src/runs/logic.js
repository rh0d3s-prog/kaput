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
    title: 'New float switch over the lunch stop',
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
    story: 'A press is getting a new safety relay and a new 24 volt supply for its door switches. Put them in, load the new program, test every door, and run by 7:00.',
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
      { id: 'lock', name: 'Lock out the press', on: ['you'], dur: 1, line: 'Press drive disconnect off, your lock on, test it dead. The controller keeps its own supply.' },
      { id: 'fit', name: 'Put in the new relay and supply', on: ['you', 'helper'], dur: 2, after: ['pull'], uses: ['relay', 'psu'], line: 'On the rail, wired to the labels.' },
      { id: 'load', name: 'Load the new program', on: ['plc'], dur: 2, after: ['fit'], line: 'From the laptop, over the cable.' },
      { id: 'doors', name: 'Wire the door switches', on: ['you'], dur: 2, after: ['fit'], line: 'Two channels from each door to the relay.' },
      { id: 'test', name: 'Open every door, running', on: ['you', 'helper'], dur: 1, after: ['load', 'doors'], opt: true, line: 'Lock off, press running: one at the press, one at the doors. Each door must stop it.' },
      { id: 'restart', name: 'Hand the press back', on: ['you'], dur: 1, after: ['load', 'doors'], line: 'Sign the work order and give the key back.' }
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

  // Master class. Real cases (docs/research/master-class/electronics.md): L1, a gas turbine on a two-out-of-three (2oo3)
  // safety system that tripped with fire, gas and emergency stop all logged at once and no real hazard; the cause was
  // controller R failing slowly, with frame-sync alarms for ten minutes before that had been taken for nuisance. And L2,
  // a ground fault that came and went with the wet, found by recreating it, not by a dry visit. A trip arriving as
  // three hazards in the same millisecond points at the field; a timeline of the diagnostics points at the controller.
  R.add({
    id: 'fj-lg-voter', shop: 'logic', grade: 6,
    title: 'Three alarms at once, and no fire',
    story: 'A gas turbine tripped on fire, gas and stop all at once. No fire, no gas, nobody pressed stop. It has tripped twice this month. Have it back on line by 10:00.',
    scene: 'A turbine on a two-out-of-three safety system: three controllers, R, S and T, vote on every signal, so one bad channel should never trip it. The fire, gas and stop inputs share one field junction box on the skid, which is hosed down every morning. The sync alarms from R in the log were cleared last week as nuisance.',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 15, unit: 'min', start: 360 }, ticks: 18,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'trend', name: 'Trend recorder' }],
    conds: [{ id: 'load', name: 'Turbine at full load' }, { id: 'wet', name: 'Skid hosed down' }],
    stock: [],
    steps: [
      { id: 'cpu', name: 'Swap controller R', on: ['you'], dur: 2, opt: true, cost: 600, line: 'A spare from stores, loaded with the program and synced to S and T.' },
      { id: 'psu', name: 'Swap R\'s power supply', on: ['you'], dur: 1, opt: true, cost: 250, line: 'A new 24 V supply for R\'s rack.' },
      { id: 'box', name: 'Dry and reseal the box', on: ['you'], dur: 3, opt: true, cost: 150, line: 'The junction box opened, dried, new gland seals and a fresh gasket.' },
      { id: 'back', name: 'Restart and hand back', on: ['you'], dur: 1, line: 'Permits signed, the turbine started and loaded, and the control room takes it. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'The turbine was promised back on line at 10:00.' }
    ],
    faults: [
      { id: 'cpux', name: 'Controller R failing slowly', k: 'cause', when: ['load'], tries: 2, fix: ['cpu'], loss: 8,
        why: 'Controller R is losing step with S and T. When it can no longer prove itself healthy it drops its outputs to safe, as designed, and the mismatch that follows trips the turbine. Until R is swapped, it trips again.' },
      { id: 'psux', name: 'R\'s power supply sagging under load', k: 'cause', when: ['load'], fix: ['psu'], loss: 8,
        why: 'R\'s own 24 V supply sags when the cooling fans start at full load, and R drops to safe. In the vote it looks just like a failing controller. Until the supply is swapped, it trips again.' },
      { id: 'boxx', name: 'Water in the field junction box', k: 'cause', when: ['wet'], tries: 2, fix: ['box'], loss: 8,
        why: 'The fire, gas and stop wires share one junction box. Hose water gets past a split seal and pulls all three inputs at once, so all three controllers see three hazards together. Until it is sealed, it trips again.' }
    ],
    cases: [['cpux'], ['psux'], ['boxx']],
    checks: [
      { id: 'soe', name: 'Read the trip log', dur: 0, cost: 0, line: 'The sequence-of-events log: every signal with its time, to the millisecond.',
        reads: { '': 'Fire, gas and stop all tripped in the same millisecond.', cpux: 'Fire, gas and stop all tripped in the same millisecond.' } },
      { id: 'run', name: 'Run at full load, watch the vote', on: ['you'], dur: 2, cost: 20, again: 3, adds: ['load'], line: 'Half an hour at full load, watching on the diagnostics screen how R, S and T vote.',
        reads: { '': 'R, S and T agree the whole run.', cpux: 'R drops to safe for a moment; S and T carry the vote.', psux: 'R drops to safe for a moment; S and T carry the vote.' } },
      { id: 'volts', name: 'Meter R\'s 24 V at full load', on: ['you'], dur: 1, cost: 10, adds: ['load'], line: 'A meter on R\'s rack supply while the turbine runs at full load and the fans cycle.',
        reads: { '': 'A steady 24.1 V as the fans start and stop.', cpux: 'A steady 24.1 V, but R drops to safe for a moment.', psux: 'Sags to 19 V each time the fans start.' } },
      { id: 'hose', name: 'Hose the skid, watch the inputs', on: ['you'], dur: 1, cost: 10, again: 2, adds: ['wet'], line: 'Turbine stopped and isolated, the morning wash done by hand while you watch the inputs.',
        reads: { '': 'Every input holds steady through the wash.', boxx: 'Fire, gas and stop drop together while the water runs on the box.' } },
      { id: 'trend', name: 'Trend R, S and T for two hours', on: ['trend'], dur: 8, cost: 100, watch: true, adds: ['load'], line: 'The recorder on every channel and R\'s diagnostics while the turbine runs at full load.',
        reads: { '': 'Two clean hours: no alarms, all three agree.', cpux: 'R\'s sync alarms climb for ten minutes, then R drops to safe.', psux: 'R\'s 24 V dips at each fan start, and R drops to safe once.' } }
    ],
    how: ['Why one bad channel can trip a two-out-of-three system', 'Three controllers vote on every signal, so one wrong channel is outvoted. But water on a shared junction box hits all three at once, and a controller that fails slowly sends warnings, then drops out, and the mismatch can trip the lot. The trip log says only what tripped. Run it under the conditions that trip it, read which channel goes first and why, and do not clear warnings as nuisance.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
