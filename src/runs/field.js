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
    scene: 'A back closet with one rack. The old server hums and its disk light flickers a lot. The new server\'s two drives came loose in a plain box, not the maker\'s usual sealed one. The front desk asked for new patch cables, and a bag of cables made up in the shop is in the van.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 720 }, ticks: 10,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'old', name: 'Old server' }, { id: 'new', name: 'New server' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'drives', name: 'Two new drives', cost: 260, fresh: 280, line: 'Loose in a plain box.' },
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
      { id: 'crimp', name: 'Some cables were crimped wrong', k: 'bad', stock: 'cables', loss: 3, why: 'A cable crimped in the wrong order can still link up, but it drops out when the desk is busy.' },
      { id: 'slowdisk', name: 'The old disk was dying', k: 'slow', lane: 'old', add: 2, why: 'A worn-out disk retries every read it struggles with, so the backup runs far longer than it should.' }
    ],
    checks: [
      { id: 'health', name: 'Read the drive health report', dur: 1, cost: 0, line: 'Plug each drive into the bench dock and read its counters.', reads: { '': 'Reallocated sectors: 0 on both.', drive: 'Reallocated sectors: 0 on one, 212 on the other.' } },
      { id: 'tester', name: 'Cable tester on the bag', dur: 1, cost: 0, line: 'Each cable through the tester, watch the eight lights.', reads: { '': 'Lights run 1 to 8 in order on every cable.', crimp: 'On two cables, lights 3 and 6 come on out of order.' } },
      { id: 'log', name: 'Read the old server\'s log', dur: 0, cost: 0, line: 'The system log for the last week.', reads: { '': 'Quiet: a few logins, nightly backups done.', slowdisk: 'Read retries on the data disk, every night this week.' } }
    ],
    how: ['Why you stop the database first', 'A database keeps some of its work in memory and writes it out in bursts. A backup copies files one after another, so if the database is running, the copy can catch one file before a burst and the next file after it. Restored, the two disagree. Stop the program, then back up: the files are quiet and agree.']
  });

  // Real procedure: moving a clinic's vaccine fridge to a new circuit after closing: check the transport cooler and the temperature logger first, pack the vaccine with conditioned frozen water bottles (held in water until the ice spins freely; CDC emergency packing), change over the outlet, let the fridge settle back between 36 and 46 F, then reload.
  R.add({
    id: 'fj-fd-vaccine', shop: 'field', grade: 4,
    title: 'New circuit for the vaccine fridge',
    story: 'A clinic\'s vaccine fridge shares its outlet with a copier that keeps tripping it. Give it a circuit of its own tonight, with the vaccine back inside by 8:45.',
    scene: 'A children\'s clinic, just after closing at 6:00. The vaccine has to stay between 36 and 46 degrees the whole time, in the fridge or out of it. The nurse is staying to move it by the clinic\'s emergency plan. The transport cooler and the temperature logger come from a supply closet, and nobody remembers when they were last used.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 1080 }, ticks: 13,
    words: { card: 'Work order', stock: 'What you have', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'nurse', name: 'The nurse' }, { id: 'fridge', name: 'The fridge' }],
    stock: [
      { id: 'cooler', name: 'Transport cooler', cost: 0, fresh: 65, line: 'The clinic\'s own, from the closet.' },
      { id: 'logger', name: 'Temperature logger', cost: 0, fresh: 90, line: 'The clinic\'s own, with a fresh battery in it.' },
      { id: 'wire', name: 'Wire, breaker and outlet', cost: 75, fresh: 90 }
    ],
    steps: [
      { id: 'sweat', name: 'Ready the water bottles', on: [], dur: 2, line: 'Frozen water bottles stood in lukewarm water until the ice inside spins freely. Straight from the freezer they are too cold.' },
      { id: 'pack', name: 'Pack the vaccine', on: ['nurse'], dur: 1, after: ['sweat'], uses: ['cooler', 'logger'], line: 'Bottles, cardboard, bubble wrap, the boxes with the logger in the middle, the lid on.' },
      { id: 'run', name: 'Run the new wire', on: ['you'], dur: 4, uses: ['wire'], line: 'From the panel, over the ceiling tiles and down the wall. The fridge stays on.' },
      { id: 'change', name: 'Change over the outlet', on: ['you'], dur: 1, after: ['run'], line: 'The old outlet dead, the new one in, the breaker on.' },
      { id: 'settle', name: 'Let the fridge settle', on: ['fridge'], dur: 2, after: ['change'], line: 'Door shut until it holds between 36 and 46.' },
      { id: 'load', name: 'Put the vaccine back', on: ['you', 'nurse'], dur: 1, after: ['settle', 'pack'], line: 'You hold the door, the nurse checks each box against the list.' }
    ],
    rules: [
      { k: 'first', a: 'pack', b: 'change', loss: 4, why: 'Once the fridge is off it starts to warm. The vaccine goes into the cooler before you touch the outlet.' },
      { k: 'gap', a: 'pack', b: 'load', max: 3, loss: 3, why: 'A packed cooler holds its temperature for a short while only. Pack late, so the vaccine does not sit in it while you pull wire.' },
      { k: 'by', a: 'load', t: 11, loss: 2, why: 'The nurse has to be home by nine, and only she may sign the vaccine back in.' }
    ],
    faults: [
      { id: 'lid', name: 'The cooler lid did not seal', k: 'bad', stock: 'cooler', loss: 4, why: 'Warm air comes in under the lid all the while. The vaccine goes over 46 degrees and may have to be thrown away.' },
      { id: 'probe', name: 'The logger was reading low', k: 'bad', stock: 'logger', loss: 3, why: 'The logger reads five degrees under the truth. The record looks fine and proves nothing, so the clinic has to call about every box.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the closet things', dur: 0, cost: 0, line: 'On the counter, under a good light.', reads: { '': 'Dusty. The display on the logger is lit.', lid: 'Dusty. The display on the logger is lit.', probe: 'Dusty. The display on the logger is lit.' } },
      { id: 'paper', name: 'Shut the lid on paper', on: ['you'], dur: 1, cost: 0, line: 'A strip of paper in the lid every few inches, and a gentle pull.', reads: { '': 'The paper grips all the way around.', lid: 'The paper slides right out along one side.' } },
      { id: 'ice', name: 'Logger in ice water', on: ['nurse'], dur: 1, cost: 0, line: 'A cup of crushed ice with a little water, stirred, and fifteen minutes.', reads: { '': 'Settles at 32 degrees.', probe: 'Settles at 27 degrees.' } }
    ],
    how: ['Why the vaccine is packed last', 'Vaccine has to stay cold and must not freeze. A cooler keeps it right only for a while, and the water bottles in it must have started to melt, because ice straight from the freezer can freeze the vaccine. So the long work is done first, with the old outlet still on, and the packing is timed to the changeover. Crushed ice and water sit at 32 degrees, which makes a cup of it a free test for any thermometer.']
  });
  // Real procedure: a walk-in cooler no-cool call: replace the dead condenser fan motor (check its rotation), clean the coil, check the cylinder against a P/T chart, top up, pull down, restock; door gasket leaks slow it.
  R.add({
    id: 'fj-fd-walkin', shop: 'field', grade: 5,
    title: 'Walk-in cooler down before dinner',
    story: 'A restaurant\'s walk-in cooler is warm at 1:00 and its food is crammed into the reach-in fridges. Fix it, pull it down to cold and restock before the 6:00 rush.',
    scene: 'A busy kitchen. The walk-in reads warm, its condenser fan on the roof is not turning, and the sight glass in the refrigerant line shows bubbles. You, your apprentice and the walk-in. The new fan motor came from the parts house, not your usual one. The gas cylinder on the truck was bought at a counter you have not used before. The walk-in door was hit by a cart last week.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 780 }, ticks: 10,
    words: { card: 'Work order', stock: 'Truck stock', checks: 'Tests' },
    lanes: [{ id: 'box', name: 'The walk-in' }, { id: 'helper', name: 'Apprentice' }, { id: 'you', name: 'Your hands' }],
    stock: [
      { id: 'motor', name: 'Fan motor', cost: 90, fresh: 120, line: 'From the other parts house.' },
      { id: 'gas', name: 'Refrigerant cylinder', cost: 60, fresh: 80, line: 'From a counter you have not used before.' }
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
      { k: 'gap', a: 'pull', b: 'restock', max: 0, loss: 3, why: 'The reach-in fridges are overfull and running warm, and the meat and dairy are near their limit. The food goes back the minute the walk-in is cold.' },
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
      { id: 'ask', name: 'Ask the chef about the door', dur: 0, cost: 0, line: 'Since the cart hit it last week.', reads: { '': 'It shuts with a good thump. The cart only hit the frame.', door: 'It shuts, but the hinge side has been dripping wet all week.' } }
    ],
    how: ['Why a cooler takes time to pull down', 'A walk-in is cooled by moving heat out through the condenser coil. With the fan stopped, the heat stays in and the box warms. After the repair, the box and everything in it must lose that heat again, and every leak lets kitchen heat back in. A torn gasket can add an hour, so find it early and plan the restock around it.']
  });

  // Real procedure: carrying a store on a rented generator through a planned outage: check the cables lead by lead and the fuel for water, warm the set up, open and lock the main before anything is tied in, close the generator breaker, then bring the refrigeration back in stages.
  R.add({
    id: 'fj-fd-genset', shop: 'field', grade: 5,
    title: 'Carry the market through the night',
    story: 'The power company cuts this block at 10:45 tonight. Have the market on a rented generator by then, with every freezer running.',
    scene: 'A food market after closing, with sixty feet of freezer cases. The rented generator is on a trailer by the loading dock, and its cables and its tank of fuel came with it. The rental yard was busy and the driver was in a hurry. The compressors here run on three-phase power, so the order of the leads matters.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 1200 }, ticks: 13,
    words: { card: 'Work order', stock: 'From the rental yard', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'gen', name: 'The generator' }],
    stock: [
      { id: 'cable', name: 'Cable set', cost: 120, fresh: 190, line: 'Five heavy leads with twist-lock ends.' },
      { id: 'fuel', name: 'Tank of diesel', cost: 260, fresh: 320, line: 'Already in the trailer.' }
    ],
    steps: [
      { id: 'main', name: 'Open and lock the main', on: ['you'], dur: 1, opt: true, line: 'The store goes dark. A lock and your tag on the handle.' },
      { id: 'lay', name: 'Run the cables', on: ['you', 'helper'], dur: 2, uses: ['cable'], line: 'Dock to panel room, under rubber ramps where people walk.' },
      { id: 'warm', name: 'Start it and warm it up', on: ['gen'], dur: 2, uses: ['fuel'], line: 'No load until it is warm and steady.' },
      { id: 'tie', name: 'Tie in at the panel', on: ['you'], dur: 1, after: ['lay'], line: 'Each lead on its own lug, pulled tight.' },
      { id: 'close', name: 'Put the store on it', on: ['you'], dur: 1, after: ['tie', 'warm'], line: 'Generator breaker closed, the lights first.' },
      { id: 'cases', name: 'Bring up the freezer cases', on: ['helper'], dur: 2, after: ['close'], line: 'One compressor at a time, a few minutes apart.' }
    ],
    rules: [
      { k: 'first', a: 'main', b: 'tie', loss: 5, why: 'With the main closed, the generator can feed back into the street lines. A line worker out there thinks they are off. The main is open and locked before any lead goes on.' },
      { k: 'gap', a: 'main', b: 'close', max: 1, loss: 2, why: 'From the moment the main opens, the freezers are off and warming. Do everything you can before you open it.' },
      { k: 'by', a: 'cases', t: 11, loss: 3, why: 'The street goes off at 10:45, ready or not.' }
    ],
    faults: [
      { id: 'cross', name: 'Two leads were crossed', k: 'bad', stock: 'cable', loss: 4, why: 'With two leads swapped, three-phase motors turn backward. The compressors growl, cool nothing, and can wreck themselves in minutes.' },
      { id: 'water', name: 'There was water in the fuel', k: 'bad', stock: 'fuel', loss: 4, why: 'Water settles to the bottom of the tank, right where the engine drinks. It quits at two in the morning with nobody there.' },
      { id: 'start', name: 'The starting battery was flat', k: 'slow', lane: 'gen', add: 2, why: 'The engine will not turn over. Finding jumper cables and a truck to jump it from takes half an hour.' }
    ],
    cases: [[], ['cross'], ['water'], ['start'], ['cross', 'water'], ['cross', 'start'], ['water', 'start']],
    checks: [
      { id: 'tag', name: 'Read the rental tag', dur: 0, cost: 0, line: 'A yellow card wired to the trailer.', reads: { '': 'Cables and fuel checked. Two sets of initials.', cross: 'Back from a job yesterday. The check boxes are blank.', water: 'Back from a job yesterday. The check boxes are blank.' } },
      { id: 'ring', name: 'Ring out each lead', on: ['you'], dur: 1, cost: 0, line: 'A tester on one end, then the other, one lead at a time.', reads: { '': 'Every color comes out on the same color.', cross: 'Red at one end comes out on blue at the other.' } },
      { id: 'jar', name: 'Draw a jar of fuel', on: ['helper'], dur: 1, cost: 0, line: 'From the drain at the bottom of the tank, left to stand.', reads: { '': 'Clear and bright from top to bottom.', water: 'Two layers, with a line between them.' } }
    ],
    how: ['Why the main is opened late and locked', 'A generator and the street must never feed the same panel. If they do, power runs backward through the transformer and out onto lines that a crew believes are off. So the main is opened and locked before the generator is connected. It also stops the freezers, so everything else is ready first. Three-phase motors turn the way their leads are ordered. Swap any two and they run backward.']
  });
  // Master class. Real case (docs/research/master-class/electronics.md, case F1): a farmhouse PC reset about two seconds
  // after every toilet flush. A new circuit had already been run for it. Watching a flush, the lights dipped: the flush
  // started the well pump, whose worn motor pulled the house voltage down. From the same notes: dips depend on what else
  // is running, a meter at rest reads normal, pros watch a recording meter while the suspect load starts (F1), and a
  // loose neutral swings the voltage with load, some rooms brighter (F3).
  R.add({
    id: 'fj-fd-flush', shop: 'field', grade: 6,
    title: 'The PC resets when the toilet flushes',
    story: 'A farmhouse PC restarts by itself, often just after a toilet flush, and now and then with no flush at all. An electrician already ran it a new circuit. Fix it by 5:00.',
    scene: 'An old farmhouse on its own well; the pump house is across the drive and nobody knows when the pump was last changed. The PC sits on the new circuit in the back office. The owner says the lights flicker some evenings when the kettle and the heater are both on. You have a meter, a recording meter and the afternoon.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 870 }, ticks: 16,
    words: { card: 'Work order', stock: 'Truck stock', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'rec', name: 'Recording meter' }],
    conds: [{ id: 'pump', name: 'Flushed, pump running' }, { id: 'load', name: 'Kettle and heater on' }],
    stock: [],
    steps: [
      { id: 'pump', name: 'Book a new well pump', on: ['you'], dur: 1, opt: true, cost: 900, line: 'The well company fits it tomorrow. You book it and walk the owner through why.' },
      { id: 'psu', name: 'Put in a stronger PC supply', on: ['you'], dur: 2, opt: true, cost: 90, line: 'A better power supply in the PC, one that rides through a short dip.' },
      { id: 'neut', name: 'Make the neutral good', on: ['you'], dur: 2, opt: true, cost: 150, line: 'With the electrician: main switch off, the neutral bar cleaned and every screw torqued.' },
      { id: 'back', name: 'Test and hand back', on: ['you'], dur: 1, line: 'A flush and a restart with the owner watching, and the bill. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 5, loss: 2, why: 'The owner leaves at 5:00.' }
    ],
    faults: [
      { id: 'well', name: 'A worn well pump dragging the voltage', k: 'cause', when: ['pump'], tries: 2, fix: ['pump'], loss: 8,
        why: 'The old pump\'s worn motor pulls a huge surge each time it starts, and the whole house sags with it. Some starts are worse than others. Until the pump is changed, the PC keeps resetting.' },
      { id: 'weak', name: 'A PC supply too weak for a dip', k: 'cause', when: ['pump'], fix: ['psu'], loss: 8,
        why: 'Every motor start dips the house a little. A good PC supply rides through it; this one is too weak and drops out. Until it is changed, the PC keeps resetting.' },
      { id: 'neut', name: 'A loose neutral in the panel', k: 'cause', when: ['load'], tries: 2, fix: ['neut'], loss: 8,
        why: 'A loose neutral screw lets the voltage swing whenever a big load runs: low on one side of the house, high on the other. It resets the PC and cooks other gear. Until it is made good, it comes back.' }
    ],
    cases: [['well'], ['weak'], ['neut']],
    checks: [
      { id: 'rest', name: 'Meter the PC\'s socket', on: ['you'], dur: 1, cost: 0, line: 'A meter in the PC\'s socket, the house quiet.',
        reads: { '': 'A steady 121 V.', neut: 'A steady 121 V.' } },
      { id: 'flush', name: 'Flush, watch the PC', on: ['you'], dur: 1, cost: 0, again: 3, adds: ['pump'], line: 'The owner flushes; you watch the PC.',
        reads: { '': 'The pump starts and the PC carries on.', well: 'The pump starts and the PC restarts.', weak: 'The pump starts and the PC restarts.' } },
      { id: 'meter', name: 'Meter the socket during a flush', on: ['you'], dur: 1, cost: 10, again: 2, adds: ['pump'], line: 'A meter in the PC\'s socket, reading its lowest, while the owner flushes.',
        reads: { '': 'Sags from 121 to 116 V for a second, then steady.', well: 'Sags from 121 to 96 V for a second as the pump starts.', weak: 'Sags from 121 to 116 V for a second, and the PC restarts anyway.' } },
      { id: 'kettle', name: 'Kettle and heater on, meter it', on: ['you'], dur: 1, cost: 0, again: 2, adds: ['load'], line: 'Kettle and heater on together, a meter in the PC\'s socket and one in the kitchen.',
        reads: { '': 'Both sockets sag to about 117 V and hold.', neut: 'The office reads 104 V while the kitchen reads 134 V.' } },
      { id: 'log', name: 'Leave the recording meter on', on: ['rec'], dur: 6, cost: 20, watch: true, adds: ['pump', 'load'], line: 'Three hours on the PC\'s socket while the family use the house as usual.',
        reads: { '': 'Small sags to about 116 V when the pump starts; the PC never reset.', well: 'Every pump start sags it to about 96 V; the PC reset twice.', weak: 'Small sags to about 116 V when the pump starts; the PC reset twice.', neut: 'Swings from 104 to 134 V as loads come and go; the PC reset once.' } }
    ],
    how: ['Why a dip you cannot see resets a PC', 'A motor starting draws several times its running current for a second, so every house sags a little when the well pump kicks in. A worn pump draws far more and drags the house down with it, and a weak PC supply drops out at a dip a good one rides through. A meter at rest reads fine either way. Make the load start while you watch, or leave a recording meter on, and read how low it went.']
  });

  // Master class. Real case (docs/research/master-class/electronics.md, case F2): a hotel's server rack went down on
  // random mornings. The hardware tested clean and a man who watched it for a whole day saw nothing. The rack had been
  // put in a guest bedroom during building work, its battery backup left out of the path, and the vacuum cleaner took
  // the power down whenever that room was cleaned. A clean pull of the plug and a short dip are not the same test.
  R.add({
    id: 'fj-fd-hotel', shop: 'field', grade: 6,
    title: 'The rack that dies in the morning',
    story: 'A hotel\'s server rack goes dark on some mornings and comes right back. It has a battery backup. The server got a new power supply last week: no change. New guests check in at 3:00.',
    scene: 'The rack was moved into an empty guest room in the spring, while the office was being rebuilt. The logs say the power went away, and they find nothing wrong with the server. A man from the last company sat beside it for a whole day, and nothing happened. The times are never the same, but always before noon. The front desk can work on paper while you test.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 14,
    words: { card: 'Work order', stock: 'Truck stock', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Hotel staff' }],
    conds: [{ id: 'vac', name: 'Vacuum on in the room' }],
    stock: [],
    steps: [
      { id: 'plug', name: 'Re-plug the rack', on: ['you'], dur: 2, opt: true, cost: 80, line: 'Everything shut down in order, each plug traced and moved to the backup\'s battery outlets, everything started again.' },
      { id: 'cell', name: 'New battery pack', on: ['you'], dur: 2, opt: true, cost: 380, line: 'A new pack slid into the backup, the old one taken for recycling.' },
      { id: 'board', name: 'New transfer board', on: ['you'], dur: 3, opt: true, cost: 560, line: 'The board inside the backup that moves the load from the wall to the battery, replaced and set.' },
      { id: 'back', name: 'Hand it back to the desk', on: ['you', 'helper'], dur: 1, line: 'Everything up, the front desk logged in, the bill signed. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 14, loss: 2, why: 'New guests check in from 3:00, and the desk cannot do that on paper.' }
    ],
    faults: [
      { id: 'side', name: 'The rack is on the surge-only outlets', k: 'cause', fix: ['plug'], loss: 8,
        why: 'Half of the outlets on the backup only guard against surges. The rack was plugged in there after the move, so the battery never helps it. Until it is moved over, every blink in that room takes it down.' },
      { id: 'cell', name: 'The battery pack is worn out', k: 'cause', fix: ['cell'], loss: 8,
        why: 'The battery takes over and is empty in seconds. Until there is a new pack, every dip on the wall takes the rack down.' },
      { id: 'slow', name: 'The transfer board is slow on a dip', k: 'cause', when: ['vac'], tries: 2, fix: ['board'], loss: 8,
        why: 'The board switches cleanly when the plug is pulled. On a short dip it sometimes waits too long, and the server shuts down first. Until it is replaced, it happens again some morning.' }
    ],
    cases: [['side'], ['cell'], ['slow'], ['side', 'slow'], ['cell', 'side']],
    checks: [
      { id: 'self', name: 'Press the self-test', dur: 1, cost: 0, line: 'The button on the front of the battery backup.',
        reads: { '': 'Passes. 100 percent, 40 minutes left.', cell: 'Starts, then beeps and stops after three seconds.' } },
      { id: 'lamp', name: 'A lamp in the rack\'s outlet', dur: 1, cost: 0, line: 'The rack shut down, a desk lamp in the same outlet, and the backup\'s own plug pulled from the wall.',
        reads: { '': 'The lamp stays lit.', side: 'The lamp goes out at once.', cell: 'The lamp goes out after three seconds.' } },
      { id: 'clean', name: 'Run the vacuum in there', dur: 1, cost: 0, again: 3, adds: ['vac'], line: 'Housekeeping\'s own machine, in the same outlet they use, switched on and off a few times.',
        reads: { '': 'The room lights blink. The rack runs on.', side: 'The room lights blink and the rack goes dark.', cell: 'The room lights blink and the rack goes dark.', slow: 'The room lights blink and the rack goes dark.' } },
      { id: 'log', name: 'Leave a power logger on', dur: 5, cost: 0, watch: true, adds: ['vac'], line: 'One lead on the wall and one on the rack, through the morning cleaning.',
        reads: { '': 'Four short dips on the wall. None on the rack.', side: 'Four short dips on the wall. The rack lost power in one or more.', cell: 'Four short dips on the wall. The rack lost power in one or more.', slow: 'Four short dips on the wall. The rack lost power in one or more.' } }
    ],
    how: ['Why a battery backup is tested two ways', 'A vacuum cleaner pulls hard when it starts, and the power on that circuit dips for a blink. A backup is there to cover that. But most have two kinds of outlets, and only some are fed by the battery. Batteries also wear out in a few years. And a unit can handle a pulled plug well and a short dip badly. So find out what the room does each morning, make it happen on purpose, and do it again after the repair.']
  });})(typeof window !== 'undefined' ? window : globalThis);
