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
    scene: 'A parts-washing line in a small plant. The rinse tank has a heater, a fill valve and a float switch that tells the level relay when to stop filling. The storeroom sent up a spare float from the shelf. The drain was slow to empty the last time the tank was cleaned.',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 5, unit: 'min', start: 720 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The helper' }, { id: 'tank', name: 'Rinse tank' }],
    stock: [
      { id: 'float', name: 'Spare float switch', cost: 45, fresh: 70, line: 'New: one from the supplier counter, sealed, with a test tag.' }
    ],
    steps: [
      { id: 'drain', name: 'Drain the rinse tank', on: ['tank'], dur: 3, line: 'Open the drain valve to the floor drain.' },
      { id: 'lock', name: 'Lock out the tank panel', on: ['you'], dur: 1, line: 'Heater and pump off, your lock on, then check for no power.' },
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
      { id: 'flow', name: 'Pour a bucket down the drain', dur: 0, cost: 0, line: 'Into the floor drain that the tank empties to.', reads: { '': 'It runs away at once with a swirl.', slowdrain: 'It stands there a while before it goes.' } }
    ],
    how: ['How a float runs a fill valve', 'A float switch is a contact that a floating weight opens or closes. The level relay reads it: low, open the fill valve; high, shut it. A contact that sticks shut tells the relay the tank is still low, so it keeps filling. A meter on the contact while you lift and drop the float shows it; a look does not. And always lock out the heater before the water goes: an element out of water burns out.']
  });
  // Real procedure: many older controllers keep their program in memory that a small lithium battery holds up while the
  // power is off. Copy the program out first, change the battery with the cabinet live, and only then let the power go.
  // A tired lithium cell still reads its full voltage on a meter; only a load shows it.
  R.add({
    id: 'fj-lg-battery', shop: 'logic', grade: 4,
    title: 'Before the power goes off',
    story: 'The site is cutting the power for switchgear work. A controller on the mixing line shows a battery warning. Get it safely through the cut and running again by 11:00.',
    scene: 'A paint plant at 9:00 in the morning. The old controller keeps its program in memory that needs power or a battery. The storeroom found a spare battery in a drawer, sealed, and an empty memory card from another line. The switch room will cut the power when you tell them to, and the last cut dragged on.',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 10, unit: 'min', start: 540 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The helper' }, { id: 'laptop', name: 'Laptop' }, { id: 'site', name: 'Switch room' }],
    stock: [
      { id: 'batt', name: 'Memory battery', cost: 12, fresh: 30, line: 'New: one from the parts counter in town, dated this spring.' },
      { id: 'card', name: 'Memory card', cost: 40, fresh: 90, line: 'New: one from the maker, sent over by courier.' }
    ],
    steps: [
      { id: 'copy', name: 'Copy the program out', on: ['laptop'], dur: 3, line: 'Controller to laptop, over the cable. It looks after itself.' },
      { id: 'swap', name: 'Change the battery, live', on: ['you', 'helper'], dur: 1, uses: ['batt'], line: 'The power stays on, so the memory holds. The cabinet is live, so the helper stands at the disconnect.' },
      { id: 'card', name: 'Write the memory card', on: ['laptop', 'you'], dur: 2, after: ['copy'], uses: ['card'], line: 'A second copy that stays in the cabinet door.' },
      { id: 'cut', name: 'Power off for the site work', on: ['site'], dur: 4, line: 'Call the switch room and they pull the feed. The line is down until they are done.' },
      { id: 'restart', name: 'Restart the mixing line', on: ['you', 'helper'], dur: 1, after: ['cut', 'swap', 'card'], line: 'One at the panel, one at the mixers, through a whole batch cycle.' }
    ],
    rules: [
      { k: 'first', a: 'copy', b: 'swap', loss: 4, why: 'One slip with the battery out and the program is gone. Copy it out first and a slip costs ten minutes, not a week.' },
      { k: 'first', a: 'swap', b: 'cut', loss: 5, why: 'The old battery was already giving its warning. Cut the power on it and the memory clears: the line has no program to run.' },
      { k: 'by', a: 'restart', t: 12, loss: 3, why: 'A batch of primer goes hard in the tank if the mixers are not turning by 11:00.' }
    ],
    faults: [
      { id: 'flat', name: 'The spare battery was run down', k: 'bad', stock: 'batt', loss: 5, why: 'Years in the drawer had used it up. It showed full voltage on a meter and gave way under load, so the memory cleared in the middle of the cut.' },
      { id: 'blank', name: 'The memory card was bad', k: 'bad', stock: 'card', loss: 3, why: 'The card took the program and lost parts of it. The spare copy in the cabinet door is no copy at all, and nobody will know until the day it is needed.' },
      { id: 'late', name: 'The switch room ran long', k: 'slow', lane: 'site', add: 2, why: 'A big breaker would not slide back into place, so the power stayed off longer than planned.' }
    ],
    checks: [
      { id: 'volts', name: 'Meter the spare battery', dur: 0, cost: 0, line: 'Red and black on the two ends, nothing connected.', reads: { '': 'Reads 3.6 volts.', flat: 'Reads 3.6 volts.' } },
      { id: 'load', name: 'Battery under a test load', on: ['helper'], dur: 1, cost: 0, line: 'A small resistor across it for a few minutes, the meter still on.', reads: { '': 'Starts at 3.6 volts and stays there.', flat: 'Starts at 3.6 volts and slides to 2.2.' } },
      { id: 'readback', name: 'Write and read the card', on: ['laptop'], dur: 1, cost: 0, line: 'A test file on, then off again, and the two compared.', reads: { '': 'The two files match.', blank: 'The two files differ in eleven places.' } },
      { id: 'ring', name: 'Ring the switch room', dur: 0, cost: 0, line: 'Ask how the first section went this morning.', reads: { '': '"First section went in clean. We are ready when you are."', late: '"First section fought us all the way. We are ready when you are."' } }
    ],
    how: ['Why a meter passes a tired battery', 'Many older controllers keep the program in memory that a small lithium battery holds up while the power is off. A lithium cell reads its full voltage almost to the end of its life, so a meter alone tells you very little. Put a small load on it and a tired one slides. Change it with the power on, so the memory never goes without, and copy the program out before you touch anything.']
  });

  // Real procedure: replacing a machine's safety relay and its 24 V supply. Lock out, change the parts, load the changed
  // program, then a functional test: open each guard door with the machine running to prove it stops. Fake safety parts
  // are a known problem in the trade.
  R.add({
    id: 'fj-lg-guard', shop: 'logic', grade: 5,
    title: 'New guard relay before the early shift',
    story: 'A press is getting a new safety relay and a new 24 volt supply for its door switches. Put them in, load the new program, test every door, and run by 7:00.',
    scene: 'A metal shop at 5 am. The press has three guard doors; the safety relay stops it if any door opens. The controller program was changed for the new relay. The storeroom bought these parts in a hurry, and the old cable to the controller loads programs slowly some days.',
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
      { id: 'lock', name: 'Lock out the press', on: ['you'], dur: 1, line: 'Press power switched off, your lock on, then check for no power. The controller keeps its own supply.' },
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
      { id: 'receipt', name: 'Read the stores receipt', dur: 0, cost: 0, line: 'Who each part was bought from.', reads: { '': 'Both from the usual distributor.', badrelay: 'One line is from a seller the storeroom has not used before; the part number is smudged.', badpsu: 'One line is from a seller the storeroom has not used before; the part number is smudged.' } },
      { id: 'bench', name: 'Bench-test the relay', on: ['you'], dur: 1, cost: 0, line: 'Open both channels together and watch them drop.', reads: { '': 'Both channels drop together.', badrelay: 'One channel drops a beat after the other.' } },
      { id: 'load', name: 'Load-test the supply', on: ['helper'], dur: 1, cost: 0, line: 'A meter on the output with a test load on.', reads: { '': 'Steady at 24 volts with the load on.', badpsu: 'Sags to 21 volts with the load on.' } }
    ],
    how: ['Why a safety relay has two channels', 'A safety relay watches each guard door on two separate channels and stops the machine if either opens. Both must drop together: a channel that drops late lets the machine make one more stroke. A copied relay can look right and still do that, and a weak supply makes a good relay drop out at random. Bench-test both before they go in, and test each door with the machine running before the shift gets it.']
  });

  // Real procedure: replacing a variable-speed drive on a sewage plant aeration blower. The tank's bacteria need air, so
  // the clock runs from the moment the blower stops: check everything first. A drive kept for years without power needs
  // its capacitors brought up slowly, or they can fail at first power-up. Bump the motor to prove which way it turns.
  R.add({
    id: 'fj-lg-blower', shop: 'logic', grade: 5,
    title: 'New drive for the air blower',
    story: 'A sewage plant blower needs its failing speed drive changed for the spare. The tank lives on that air. Change it, set it up, and have the air back on by 11:20.',
    scene: 'A treatment plant at 8:00 in the morning. The old drive still runs, on borrowed time. The spare has sat in stores, with a keypad that is meant to hold this blower\'s settings. A battery hoist lifts the drives, and it did a long day yesterday. Once the blower stops, the bacteria in the tank are holding their breath.',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 20, unit: 'min', start: 480 }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'The helper' }, { id: 'hoist', name: 'The hoist' }],
    stock: [
      { id: 'drive', name: 'Spare drive', cost: 600, fresh: 850, line: 'New: one from the distributor, built this year, brought over by van.' },
      { id: 'keypad', name: 'Settings keypad', cost: 60, fresh: 120, line: 'New: a blank keypad, loaded from the printed settings sheet by the distributor.' }
    ],
    steps: [
      { id: 'pull', name: 'Lift out the old drive', on: ['you', 'hoist'], dur: 1, line: 'Wires labeled, bolts out, down on the cart. The blower stops here.' },
      { id: 'lock', name: 'Lock out and wait', on: ['you'], dur: 1, line: 'Disconnect off, your lock on, then wait for the charge inside to drain and check for no voltage.' },
      { id: 'mount', name: 'Mount and wire the spare', on: ['you', 'helper', 'hoist'], dur: 2, after: ['pull'], uses: ['drive'], line: 'The hoist holds it, the helper bolts, you connect the wires by their labels.' },
      { id: 'set', name: 'Load the settings', on: ['you'], dur: 1, after: ['mount'], uses: ['keypad'], line: 'Keypad on, settings copied into the drive.' },
      { id: 'bump', name: 'Bump the motor', on: ['you', 'helper'], dur: 1, after: ['set'], opt: true, line: 'A touch of power with the helper watching which way the shaft turns.' },
      { id: 'run', name: 'Bring the air back up', on: ['you'], dur: 1, after: ['set'], line: 'Slowly up to speed, watching the pressure at the tank.' }
    ],
    rules: [
      { k: 'first', a: 'lock', b: 'pull', loss: 5, why: 'A drive holds a charge that can kill for minutes after the power goes off. Off, locked, wait, and test it before a hand goes in.' },
      { k: 'gap', a: 'lock', b: 'run', max: 7, loss: 3, why: 'From the moment the blower stops, the bacteria in the tank use up what air is left. After a couple of hours they start to die, and the plant takes weeks to grow them back.' },
      { k: 'first', a: 'bump', b: 'run', loss: 3, why: 'Two wires swapped and the blower spins backward. It makes noise and moves next to no air, and it can spin its wheel loose.' },
      { k: 'by', a: 'run', t: 10, loss: 2, why: 'The big morning flow reaches the tank at 11:20, and it needs full air to meet it.' }
    ],
    faults: [
      { id: 'asleep', name: 'The spare had sat too long', k: 'bad', stock: 'drive', loss: 6, why: 'The capacitors inside a drive go soft when it sits for years with no power. Given full power all at once, they popped within the hour and the blower stopped again.' },
      { id: 'wrongset', name: 'The keypad held another motor\'s numbers', k: 'bad', stock: 'keypad', loss: 4, why: 'The keypad had last been used on a small mixer. The drive held the blower to the mixer\'s current and cut out every few minutes.' },
      { id: 'tired', name: 'The hoist was low on charge', k: 'slow', lane: 'hoist', add: 1, why: 'On a low battery the hoist crept, and every lift took twice as long.' }
    ],
    cases: [[], ['asleep'], ['wrongset'], ['tired'], ['asleep', 'tired'], ['wrongset', 'tired']],
    checks: [
      { id: 'tag', name: 'Read the stores tag', dur: 0, cost: 0, line: 'One tag, tied to the box, for the drive and its keypad.', reads: { '': 'Spare for blower 3. Powered up and checked last winter, two sets of initials.', asleep: 'Spare for blower 3. The line for the last check is empty.', wrongset: 'Spare for blower 3. The line for the last check is empty.' } },
      { id: 'plate', name: 'Read the drive\'s date plate', on: ['helper'], dur: 1, cost: 0, line: 'Box open, foam out, a flashlight on the side of the drive.', reads: { '': 'Built last year.', asleep: 'Built nine years ago. The bags on the terminals have never been off.' } },
      { id: 'show', name: 'Power up the keypad', on: ['you'], dur: 1, cost: 0, line: 'On a bench supply, through its motor page. The blower plate says 60 amps, 1,780 rpm.', reads: { '': 'Motor page: 60 amps, 1,780 rpm.', wrongset: 'Motor page: 9 amps, 1,150 rpm.' } },
      { id: 'hook', name: 'Run the hook up and down', dur: 0, cost: 0, line: 'Empty, one full trip.', reads: { '': 'Up and down in ten seconds.', tired: 'Up in twenty-five seconds, down in ten.' } }
    ],
    how: ['Check everything before the air stops', 'The clock that matters starts when the blower stops, so every question about the spare is asked while the old drive still runs. A drive that has sat for years with no power has soft capacitors, which need to be brought up slowly or they can fail the first time they see full voltage. The label on a keypad says what it was for, not what is in it. Read the date plate and the motor page, try the hoist, and then lock out.']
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
    scene: 'A turbine on a two-out-of-three safety system: three controllers, R, S and T, vote on every signal, so one bad channel should never trip it. The fire, gas and stop inputs share one junction box on the turbine\'s steel base, the skid, hosed down every morning. The sync alarms from R in the log were cleared last week as nuisance.',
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
        why: 'Controller R is losing step with S and T. When it can no longer prove itself healthy it switches its outputs off, as designed, and the mismatch that follows trips the turbine. Until R is swapped, it trips again.' },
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
    how: ['Why one bad channel can trip a two-out-of-three system', 'Three controllers vote on every signal, so one wrong channel is outvoted. But water on a shared junction box hits all three at once, and a controller that fails slowly sends warnings, then drops out, and the mismatch can trip the whole turbine. The trip log says only what tripped. Run it under the conditions that trip it, read which channel goes first and why, and do not clear warnings as nuisance.']
  });

  // Master class. Real case (docs/research/master-class/electronics.md, L3): an input that stays on with nothing there.
  // The wiring and the sensor test fine; a meter shows 48 volts on the input with the sensor off. A two-wire sensor lets a
  // little current through even when it is off, and on a light input that can be enough to hold it on; a long cable in a
  // tray with motor cables can pick up the rest. The twin is a sensor whose output sticks on when warm: the input light
  // looks the same. A load across the input splits them: leakage drains away through it, a sensor stuck on does not.
  R.add({
    id: 'fj-lg-ghost', shop: 'logic', grade: 6,
    title: 'The jar that is not there',
    story: 'A jar filler stops a few times a shift. The controller sees a jar at the gate when the gate is empty. Two new sensors have not cured it. Get it right by 4:00.',
    scene: 'A jam factory. A two-wire sensor at the gate feeds a controller in a cabinet 200 feet away. The input card was changed for a newer type in the spring. The cable shares a tray with the cable of a big mixer. The last electrician left a note: "48 volts on the input with no jar there. Cable tests good end to end. Sensor tests good on the bench, so I put in another one the same."',
    goal: { name: 'Uptime', max: 10 },
    time: { step: 20, unit: 'min', start: 780 }, ticks: 13,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'log', name: 'The controller log' }],
    conds: [{ id: 'warm', name: 'Filler warmed up' }, { id: 'mixer', name: 'Mixer running' }],
    stock: [],
    steps: [
      { id: 'bleed', name: 'Put in a bleed resistor', on: ['you'], dur: 1, opt: true, cost: 60, line: 'A small resistor across the input for good. It drains a steady trickle, not a sharp burst.' },
      { id: 'sensor', name: 'Replace the gate sensor', on: ['you'], dur: 3, opt: true, cost: 280, line: 'The jar rail off, a new sensor in, and the gap set with jars of every size.' },
      { id: 'cable', name: 'Reroute the sensor cable', on: ['you'], dur: 5, opt: true, cost: 420, line: 'A new shielded cable in its own conduit, well away from the mixer tray.' },
      { id: 'back', name: 'Hand the line back', on: ['you'], dur: 1, line: 'Sign the work order and give the filler back to the shift. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 9, loss: 2, why: 'The evening shift starts filling at 4:00 with a truck booked for the night.' }
    ],
    faults: [
      { id: 'seep', name: 'Sensor leakage holding the input on', k: 'cause', when: ['warm'], tries: 2, fix: ['bleed'], loss: 8,
        why: 'A two-wire sensor passes a trickle of current even when it is off, and more of it when warm. The old input card drained it away. The new card needs so little that the trickle can hold it on. Any sensor of this type does the same, so it comes back until something drains the trickle.' },
      { id: 'sticky', name: 'This sensor sticking on when warm', k: 'cause', when: ['warm'], fix: ['sensor'], loss: 8,
        why: 'The output inside this new sensor does not let go once it is warm. It was bad from new, and it passed on the bench because the bench is cold. Until it is replaced, the filler sees a jar that has gone.' },
      { id: 'pickup', name: 'The mixer getting into the cable', k: 'cause', when: ['mixer'], tries: 2, fix: ['cable'], loss: 8,
        why: 'The sensor cable lies against the mixer cable for most of 200 feet, and picks up sharp bursts from it, too strong for a small resistor to hold down. It only happens when the mixer works hard. Until the cable is moved, it comes back.' }
    ],
    cases: [['seep'], ['sticky'], ['pickup']],
    checks: [
      { id: 'cold', name: 'Ten jars by hand, line cold', on: ['you'], dur: 1, cost: 10, line: 'Filler and mixer stopped, ten jars pushed through the gate, watching the input light.',
        reads: { '': 'On for each jar, off each time the gate clears. Ten out of ten.', seep: 'On for each jar, off each time the gate clears. Ten out of ten.', sticky: 'On for each jar, off each time the gate clears. Ten out of ten.', pickup: 'On for each jar, off each time the gate clears. Ten out of ten.' } },
      { id: 'run', name: 'Run the filler warm, watch', on: ['you'], dur: 2, cost: 20, again: 3, adds: ['warm'], line: 'Mixer off. Forty minutes of jars, with your eyes on the input light.',
        reads: { '': 'Off each time the gate clears, all the way through.', seep: 'Once, the light stays on for half a minute with the gate empty.', sticky: 'Once, the light stays on for half a minute with the gate empty.' } },
      { id: 'mix', name: 'Start the mixer, gate empty', on: ['you'], dur: 1, cost: 10, again: 3, adds: ['mixer'], line: 'Filler stopped, no jars, and the mixer put through a heavy batch.',
        reads: { '': 'The light stays off the whole batch.', pickup: 'The light flicks on three times with nothing at the gate.' } },
      { id: 'drain', name: 'Warm run, test load clipped on', on: ['you'], dur: 2, cost: 20, again: 2, adds: ['warm'], line: 'Mixer off. The same warm run with a resistor clipped across the input.',
        reads: { '': 'Off each time the gate clears, all the way through.', sticky: 'Once, the light stays on for half a minute with the gate empty.' } },
      { id: 'logit', name: 'Log the input for a shift', on: ['log'], dur: 8, cost: 60, watch: true, adds: ['warm', 'mixer'], line: 'The controller records every change of that input, with the time, while the line works as normal.',
        reads: { '': 'Every on and off matches a jar.', seep: 'Two long ons with no jar, both after the first hour.', sticky: 'Two long ons with no jar, both after the first hour.', pickup: 'Eleven quick ons with no jar, all while the mixer ran.' } }
    ],
    how: ['When "off" is not quite off', 'A two-wire sensor has to take a little current to stay awake, so even when it is off a trickle reaches the input. An older card drained that away; a newer one may need so little that the trickle keeps it on. A meter then shows a voltage that looks like bad wiring and is not. A load across the input tells you more than the meter: a trickle falls to nothing, and a sensor that is truly stuck on holds up. Make the machine warm and busy before you believe a clean test.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
