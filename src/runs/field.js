/* Full jobs: Field calls (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the customer.
   Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a weekend server cutover: stop the database app, final backup, rack and update the new server, restore, recable, test each desk; check new drives' SMART counters and test patch cables.
  R.add({
    id: 'fj-fd-server', shop: 'field', grade: 4,
    title: 'Server swap at the dental office',
    story: 'A dental office closes at noon on Saturday. Swap the old file server for a new one, move the data, and have every desk working by 4:30.',
    scene: 'A back closet with one rack. The old server hums and its disk light flickers a lot. The new server came with two drives from a different box than usual. The front desk asked for new patch cables, and a bag of cables made up in the shop is in the van.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 720 }, ticks: 10,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'old', name: 'Old server' }, { id: 'new', name: 'New server' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'drives', name: 'Two new drives', cost: 260, fresh: 280, line: 'From the odd box.' },
      { id: 'cables', name: 'Patch cables', cost: 10, fresh: 40, line: 'Made up in the shop.' }
    ],
    steps: [
      { id: 'backup', name: 'Final backup', on: ['old'], dur: 3, line: 'The whole data share to the backup disk. It runs by itself.' },
      { id: 'stop', name: 'Stop the booking program', on: ['you'], dur: 1, opt: true, line: 'Close it on every desk, then stop its database.' },
      { id: 'rack', name: 'Rack the new server', on: ['new', 'you'], dur: 1, uses: ['drives'], line: 'Rails, drives in, power and network.' },
      { id: 'setup', name: 'Install and update', on: ['new'], dur: 3, after: ['rack'], line: 'System install and updates. It runs by itself.' },
      { id: 'restore', name: 'Restore the data', on: ['new'], dur: 2, after: ['backup', 'setup'], line: 'From the backup disk onto the new server.' },
      { id: 'cable', name: 'Recable the front desk', on: ['you'], dur: 2, uses: ['cables'], line: 'New cables from the wall to each desk.' },
      { id: 'test', name: 'Test every desk', on: ['you'], dur: 1, after: ['restore', 'cable'], line: 'Log in, open a chart, book a test patient.' }
    ],
    rules: [
      { k: 'first', a: 'stop', b: 'backup', loss: 3, why: 'A backup taken while the booking database is open can catch it half written. It restores, then breaks on Monday morning.' },
      { k: 'by', a: 'test', t: 9, loss: 3, why: 'The office manager comes in at 4:30 to check it all before the weekend.' }
    ],
    faults: [
      { id: 'drive', name: 'One drive was failing', k: 'bad', stock: 'drives', loss: 5, why: 'A drive from a bad batch can pass at first and throw errors within days. The new server runs on it and slows to a crawl.' },
      { id: 'crimp', name: 'Some cables were crimped wrong', k: 'bad', stock: 'cables', loss: 3, why: 'A cable with two wires swapped can still link up, but slowly, and it drops out when the desk is busy.' },
      { id: 'slowdisk', name: 'The old disk was dying', k: 'slow', lane: 'old', add: 2, why: 'A worn-out disk retries every read it struggles with, so the backup runs far longer than it should.' }
    ],
    checks: [
      { id: 'health', name: 'Read the drive health report', dur: 1, cost: 0, line: 'Plug each drive into the bench dock and read its counters.', reads: { '': 'Reallocated sectors: 0 on both.', drive: 'Reallocated sectors: 0 on one, 212 on the other.' } },
      { id: 'tester', name: 'Cable tester on the bag', dur: 1, cost: 0, line: 'Each cable through the tester, watch the eight lights.', reads: { '': 'Lights run 1 to 8 in order on every cable.', crimp: 'On two cables, lights 3 and 6 come on out of order.' } },
      { id: 'log', name: 'Read the old server\'s log', dur: 0, cost: 0, line: 'The system log for the last week.', reads: { '': 'Quiet: a few logins, nightly backups done.', slowdisk: 'Read retries on the data disk, every night this week.' } }
    ],
    how: ['Why you stop the database first', 'A database keeps some of its work in memory and writes it out in bursts. A backup copies files one after another, so if the database is running, the copy can catch one file before a burst and the next file after it. Restored, the two disagree. Stop the program, then back up: the files are quiet and agree.']
  });

  // Real procedure: a walk-in cooler no-cool call: replace the dead condenser fan motor (check its rotation), clean the coil, check the cylinder against a P/T chart, top up, pull down, restock; door gasket leaks slow it.
  R.add({
    id: 'fj-fd-walkin', shop: 'field', grade: 5,
    title: 'Walk-in cooler down before dinner',
    story: 'A restaurant\'s walk-in cooler is warm at 1:00 and its food is crammed into the reach-ins. Fix it, pull it down to cold and restock before the 6:00 rush.',
    scene: 'A busy kitchen. The walk-in reads warm, its condenser fan on the roof is still, and the sight glass shows bubbles. The cooks have crammed the food into the reach-ins. You, your apprentice and the walk-in. The new fan motor came from the parts house, not your usual one. The gas cylinder on the truck was refilled at a different counter. The walk-in door was hit by a cart last week.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 780 }, ticks: 10,
    words: { card: 'Work order', stock: 'Truck stock', checks: 'Tests' },
    lanes: [{ id: 'box', name: 'The walk-in' }, { id: 'helper', name: 'Apprentice' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'motor', name: 'Fan motor', cost: 90, fresh: 120, line: 'From the other parts house.' },
      { id: 'gas', name: 'Refrigerant cylinder', cost: 60, fresh: 80, line: 'Refilled at a new counter.' }
    ],
    steps: [
      { id: 'motor', name: 'Swap the fan motor', on: ['you'], dur: 2, uses: ['motor'], line: 'On the roof: old motor off, new one on, blade back.' },
      { id: 'coil', name: 'Wash the condenser coil', on: ['you'], dur: 1, line: 'Coil cleaner and a hose, on the roof.' },
      { id: 'charge', name: 'Top up the charge', on: ['you'], dur: 1, after: ['motor', 'coil'], uses: ['gas'], line: 'Gauges on, a little gas at a time.' },
      { id: 'pull', name: 'Pull it down to cold', on: ['box'], dur: 3, after: ['charge'], line: 'Door shut, let it run. It looks after itself.' },
      { id: 'restock', name: 'Restock the walk-in', on: ['you', 'helper'], dur: 1, after: ['pull'], line: 'You and the apprentice carry it back, cold food first.' }
    ],
    rules: [
      { k: 'first', a: 'coil', b: 'motor', loss: 2, why: 'Wash the coil with the old motor still dead. Spray coil cleaner and water over a new motor and it can soak the windings and fail in a week.' },
      { k: 'gap', a: 'pull', b: 'restock', max: 0, loss: 3, why: 'The reach-ins are overfull and running warm, and the meat and dairy are near their limit. The food goes back the minute the walk-in is cold.' },
      { k: 'by', a: 'restock', t: 10, loss: 3, why: 'Dinner service starts at 6:00, and the cooks need the walk-in stocked before it.' }
    ],
    faults: [
      { id: 'motor', name: 'The motor spun the wrong way', k: 'bad', stock: 'motor', loss: 4, why: 'A motor wound for the other direction pushes air the wrong way through the coil. The walk-in never gets truly cold, and goes warm again by dinner.' },
      { id: 'gas', name: 'The cylinder held mixed gas', k: 'bad', stock: 'gas', loss: 4, why: 'Gas from a counter that mixes recovered stock is not what the system needs. It runs at the wrong pressures and cools poorly.' },
      { id: 'door', name: 'The door gasket was torn', k: 'slow', lane: 'box', add: 2, why: 'A torn gasket lets warm kitchen air leak in, so the box takes much longer to pull down.' }
    ],
    cases: [[], ['motor'], ['gas'], ['door'], ['door', 'motor'], ['door', 'gas']],
    checks: [
      { id: 'look', name: 'Look over the parts', dur: 0, cost: 0, line: 'The motor box and the cylinder tag.', reads: { '': 'A sealed box, a cylinder with a fresh tag.', motor: 'A sealed box, a cylinder with a fresh tag.', gas: 'A sealed box, a cylinder with a fresh tag.' } },
      { id: 'spin', name: 'Bump the motor on the bench', on: ['you'], dur: 1, cost: 0, line: 'Power it for a second and watch the shaft.', reads: { '': 'The shaft turns the way the arrow on the old one points.', motor: 'The shaft turns against the arrow on the old one.' } },
      { id: 'temp', name: 'Pressure and temperature', on: ['helper'], dur: 1, cost: 0, line: 'A gauge on the cylinder and a thermometer beside it, read against the chart.', reads: { '': 'Pressure matches the chart for the room.', gas: 'Pressure sits well above the chart for the room.' } },
      { id: 'ask', name: 'Ask the chef about the door', dur: 0, cost: 0, line: 'Since the cart hit it last week.', reads: { '': 'It shuts with a good thump. The cart only hit the frame.', door: 'It shuts, but frost has been building at the hinge side.' } }
    ],
    how: ['Why a cooler takes time to pull down', 'A walk-in is cooled by moving heat out through the condenser coil. With the fan stopped, the heat stays in and the box warms. After the repair, the box and everything in it must lose that heat again, and every leak lets kitchen heat back in. A torn gasket can add an hour, so find it early and plan the restock around it.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
