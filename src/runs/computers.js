/* Full jobs: Computers and home networks (grades 4 to 6; docs/design-full-jobs.md, engine src/run.js). Judged on
   the customer: right first time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a bench hard-disk-to-SSD upgrade: back up and prove the backup, read the old disk's health,
  // clone on a dock, clean the case while it runs, fit the SSD, first boot and updates, check the user's apps.
  R.add({
    id: 'fj-pc-ssd', shop: 'computers', grade: 4,
    title: 'A new SSD by five o\'clock',
    story: 'A slow office PC gets its hard disk swapped for an SSD, with everything moved across as it was. The owner collects it at 5:00 for the morning.',
    scene: 'A bench in a small shop. One drive dock on the bench, needed for the clone. The owner bought the SSD online because it was cheap for its size. The PC has been taking ten minutes to start for a month.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 20, unit: 'min', start: 780 }, ticks: 13,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'pc', name: 'The PC' }, { id: 'dock', name: 'Drive dock' }],
    stock: [
      { id: 'ssd', name: 'The owner\'s SSD', cost: 55, fresh: 90, line: 'From an online seller; a sealed one from your distributor costs more.' }
    ],
    steps: [
      { id: 'backup', name: 'Back up the user\'s files', on: ['pc'], dur: 1, line: 'Documents, mail and browser data over the network to the shop\'s backup box.' },
      { id: 'pull', name: 'Pull the old disk', on: ['you', 'pc'], dur: 1, after: ['backup'], line: 'Side panel off, two cables, four screws.' },
      { id: 'verify', name: 'Open files from the backup', on: ['you'], dur: 1, opt: true, after: ['backup'], line: 'Pick a few at random and open them from the backup box.' },
      { id: 'clone', name: 'Clone the old disk to the SSD', on: ['dock'], dur: 3, after: ['pull'], uses: ['ssd'], line: 'Both drives on the dock, sector by sector.' },
      { id: 'dust', name: 'Blow out the case and fans', on: ['you', 'pc'], dur: 1, after: ['pull'], line: 'Outside, with the fans held still.' },
      { id: 'fit', name: 'Put in the SSD', on: ['you', 'pc'], dur: 1, after: ['clone', 'dust'], line: 'Bracket, cables, side panel on.' },
      { id: 'boot', name: 'First boot and updates', on: ['pc'], dur: 2, after: ['fit'], line: 'It restarts a few times on its own.' },
      { id: 'apps', name: 'Check mail, apps and printer', on: ['you', 'pc'], dur: 1, after: ['boot'], line: 'Open each one the way the user would.' }
    ],
    rules: [
      { k: 'first', a: 'verify', b: 'pull', loss: 3, why: 'A backup nobody has opened is a hope, not a backup. Prove it opens before you take the only good copy out of the machine.' },
      { k: 'by', a: 'apps', t: 12, loss: 3, why: 'The owner collects it at 5:00 and needs it at work first thing.' }
    ],
    faults: [
      { id: 'fake', name: 'The SSD was a fake-capacity drive', k: 'bad', stock: 'ssd', loss: 5, why: 'A fake drive reports a big size but stores far less. Files written past the real size vanish without an error, and the user finds out weeks later.' },
      { id: 'weak', name: 'The old disk was failing', k: 'slow', lane: 'dock', add: 2, why: 'A failing disk retries every weak sector, so the clone (and anything else that reads it on the dock) crawls.' }
    ],
    checks: [
      { id: 'look', name: 'Look the SSD over', dur: 0, cost: 0, line: 'Label, box and weight in the hand.', reads: { '': 'Neat label, the size printed large, very light.', fake: 'Neat label, the size printed large, very light.' } },
      { id: 'smart', name: 'Read the old disk\'s health', dur: 0, cost: 0, line: 'The drive\'s own counters, read with a free tool.', reads: { '': 'No reallocated sectors, none pending.', weak: 'Hundreds of reallocated sectors, and more pending.' } },
      { id: 'write', name: 'Full write test on the SSD', on: ['dock'], dur: 4, cost: 0, line: 'Fill it end to end and read it all back.', reads: { '': 'Every block reads back as written.', fake: 'Reads back garbage after the first eighth of the drive.' } }
    ],
    how: ['Why the drive gets tested before the clone', 'A cheap drive can lie about its size: it answers like a large drive but quietly throws away anything past its real size. Only writing the whole drive and reading it back shows that. Do it before the clone, while it costs nothing but dock time. And read the old disk\'s health first: a failing disk clones slowly, so the time you have for testing depends on it.']
  });

  // Real procedure: access points for a restaurant between lunch and dinner: cables over the ceiling, ends on and
  // tested, access points updated and mounted, then the old Wi-Fi goes off and the card machines move over at once.
  R.add({
    id: 'fj-pc-cafe', shop: 'computers', grade: 4,
    title: 'New Wi-Fi between lunch and dinner',
    story: 'A restaurant gets three new access points while it is closed, from 2:00 to 5:30. The card machines run on the Wi-Fi, and takeout orders come in all afternoon.',
    scene: 'A dining room with a tile ceiling and the chairs still up. The owner bought the box of network cable online and saved eighty dollars. The internet comes in at the back office. The old Wi-Fi box is still working, and the front desk is taking takeout orders by card.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 840 }, ticks: 15,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'line', name: 'Internet line' }],
    stock: [
      { id: 'cable', name: 'The owner\'s box of cable', cost: 75, fresh: 160, line: 'Bought online. A box from the supply house ten minutes away costs more.' }
    ],
    steps: [
      { id: 'pull', name: 'Pull three cables', on: ['you'], dur: 3, uses: ['cable'], line: 'Over the ceiling tiles from the back office. The cables carry the power for the access points too.' },
      { id: 'ends', name: 'Put the ends on', on: ['you'], dur: 2, after: ['pull'], line: 'Six plugs, each one tested for all eight conductors.' },
      { id: 'update', name: 'Update the access points', on: ['line'], dur: 3, line: 'All three on the office floor, downloading their new software.' },
      { id: 'off', name: 'Turn off the old Wi-Fi', on: ['you'], dur: 1, after: ['ends'], line: 'The old box comes off the wall. No card payments after this.' },
      { id: 'mount', name: 'Mount the access points', on: ['you'], dur: 2, after: ['ends', 'update'], line: 'On the ceiling, plugged in, named and given a channel.' },
      { id: 'cards', name: 'Move the card machines over', on: ['you', 'line'], dur: 1, after: ['mount', 'off'], line: 'New network on four machines, and a one-dollar sale on each.' },
      { id: 'walk', name: 'Walk the room with a phone', on: ['you'], dur: 1, after: ['cards'], line: 'Signal at every table and at the bar, then the tiles go back.' }
    ],
    rules: [
      { k: 'gap', a: 'off', b: 'cards', max: 0, loss: 3, why: 'With the old Wi-Fi off, the front desk cannot take a card. Turn it off only when the card machines can move straight over.' },
      { k: 'by', a: 'walk', t: 14, loss: 3, why: 'The doors open at 5:30, and guests ask for the Wi-Fi before the menu.' }
    ],
    faults: [
      { id: 'cca', name: 'The cable was aluminum inside', k: 'bad', stock: 'cable', loss: 5, why: 'Cheap cable can be aluminum with a thin copper skin. It tests fine with no load, but it loses more of the power on the way, runs warmer and cracks at the plugs. The access points start to restart on busy nights, and it all has to be pulled again.' },
      { id: 'slow', name: 'The internet line was crawling', k: 'slow', lane: 'line', add: 2, why: 'Everything that goes over the line takes longer: the downloads first, and the card machines after.' }
    ],
    cases: [[], ['cca'], ['slow'], ['cca', 'slow']],
    checks: [
      { id: 'look', name: 'Look the box over', dur: 0, cost: 0, line: 'The print on the box and on the cable.', reads: { '': 'The right category on the box, neat print on the jacket.', cca: 'The right category on the box, neat print on the jacket.' } },
      { id: 'scrape', name: 'Strip an end and scrape it', on: ['you'], dur: 1, cost: 0, line: 'Cut off a foot, strip the pairs, scrape a few conductors with a knife and measure a length.', reads: { '': 'Copper color all the way through.', cca: 'Copper color on top, silver underneath.' } },
      { id: 'speed', name: 'Test the internet line', dur: 0, cost: 0, line: 'Your laptop plugged into the modem.', reads: { '': '200 megabits a second in.', slow: '6 megabits a second in.' } }
    ],
    how: ['Why you look inside the cable first', 'One cable carries both the network and the power to an access point, so the metal in it matters. Aluminum with a copper skin looks right, passes a simple tester and costs less, but it wastes power, heats up and breaks at the plugs. A knife shows it in a minute, before it is over the ceiling. The other half of the job is the changeover: keep the old Wi-Fi running until everything new is up, so the card machines are off for minutes and not for the afternoon.']
  });

  // Real procedure: a small-office file server (NAS) replacement on a Saturday: build the new disk array, set the old
  // shares read-only, final copy, point the PCs at the new shares, new battery in the UPS and the server on it.
  R.add({
    id: 'fj-pc-nas', shop: 'computers', grade: 5,
    title: 'New file server on a Saturday',
    story: 'A six-person office gets a new file server: every file moved, every PC pointed at it, all on a battery backup. You have Saturday.',
    scene: 'A back office with the old server humming in a cupboard. The new disks and the backup battery came from a reseller this week. The old server has been slow to open folders lately. The staff will work from home on Saturday and need to save files.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 60, unit: 'min', start: 480 }, ticks: 12,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'old', name: 'Old server' }, { id: 'new', name: 'New server' }, { id: 'ups', name: 'Battery backup' }],
    stock: [
      { id: 'disks', name: 'Four new disks', cost: 360, fresh: 130, line: 'From the reseller, one box. Four sealed ones from your distributor, by courier, is the new price.' },
      { id: 'cell', name: 'Backup battery', cost: 40, fresh: 55, line: 'From the reseller, one box.' }
    ],
    steps: [
      { id: 'build', name: 'Build the new disk array', on: ['new'], dur: 3, uses: ['disks'], line: 'Disks in, array created, it syncs on its own.' },
      { id: 'lock', name: 'Set the old shares read-only', on: ['you'], dur: 1, line: 'Nobody can save to the old server after this.' },
      { id: 'copy', name: 'Final copy to the new server', on: ['old', 'new'], dur: 3, after: ['build', 'lock'], line: 'Every share, with its permissions.' },
      { id: 'remap', name: 'Point every PC at it', on: ['you'], dur: 2, after: ['copy'], line: 'Drive letters and shortcuts on six PCs, from your laptop.' },
      { id: 'cell', name: 'Put in the new UPS battery', on: ['you', 'ups'], dur: 1, uses: ['cell'], line: 'The UPS is the battery backup. Old battery out, new one in, cover on.' },
      { id: 'rack', name: 'Put the server on the UPS', on: ['you', 'ups'], dur: 1, after: ['cell'], line: 'Power through the battery backup, its cable to the server.' },
      { id: 'hand', name: 'Test and write it up', on: ['you'], dur: 1, after: ['remap', 'rack'], line: 'Open and save a file from two PCs, note it all for the owner.' }
    ],
    rules: [
      { k: 'gap', a: 'lock', b: 'copy', max: 0, loss: 2, why: 'From the moment the shares are read-only, staff working from home cannot save. Lock them just as the final copy starts.' },
      { k: 'gap', a: 'copy', b: 'remap', max: 0, loss: 3, why: 'Between the copy and the switch, people can open files but not save them, and some save to their desktops instead. Switch the PCs the moment the copy ends.' },
      { k: 'first', a: 'rack', b: 'copy', loss: 3, why: 'A power blip during the copy leaves the new array half written. Put the new server on the battery backup before the copy runs.' },
      { k: 'by', a: 'hand', t: 12, loss: 3, why: 'You told the owner it would be done by 8:00 pm.' }
    ],
    faults: [
      { id: 'refurb', name: 'One disk was a used one resold', k: 'bad', stock: 'disks', loss: 4, why: 'A used disk sold as new carries years of wear. The array runs, then drops it in a few months, and a second failed disk could lose the files.' },
      { id: 'flat', name: 'The UPS battery was old stock', k: 'bad', stock: 'cell', loss: 3, why: 'A battery that sat on a shelf for years holds a few seconds instead of minutes. At the first power cut the server goes down hard.' },
      { id: 'slow', name: 'The old server had a failing disk', k: 'slow', lane: 'old', add: 2, why: 'A disk on its way out retries its weak spots, so everything that reads the old server, the copy above all, takes longer.' }
    ],
    cases: [[], ['slow'], ['refurb'], ['flat'], ['slow', 'refurb'], ['slow', 'flat']],
    checks: [
      { id: 'look', name: 'Look the boxes over', dur: 0, cost: 0, line: 'Seals and labels on everything from the reseller.', reads: { '': 'Every box has its factory seal.', refurb: 'A reseller sticker sits over one seal.', flat: 'A reseller sticker sits over one seal.' } },
      { id: 'hours', name: 'Read the disks\' power-on hours', on: ['you', 'new'], dur: 1, cost: 0, line: 'Each disk\'s own counters, before the array is built.', reads: { '': 'Zero or one hour on every disk.', refurb: 'Three disks at zero hours; one at over thirty thousand.' } },
      { id: 'load', name: 'Load-test the battery', on: ['you'], dur: 1, cost: 0, line: 'A battery tester on the terminals.', reads: { '': 'Holds about 13 volts under the load.', flat: 'Sags to about 11 volts under the load.' } },
      { id: 'speed', name: 'Time a folder copy', on: ['you'], dur: 1, cost: 0, line: 'A big folder off the old server to your laptop.', reads: { '': 'A steady 100 megabytes a second.', slow: 'Bursts and stalls, under 20 a second.' } }
    ],
    how: ['How an office moves servers without losing a file', 'The copy that counts is the last one. Before it, the old shares go read-only so nothing changes under it; after it, every PC is pointed at the new server at once, so nobody saves to the wrong place. The window between lock and switch is set by the copy, and a failing old disk stretches it. Put the new server on its battery backup before the copy, and read each disk\'s power-on hours before you build on it: a used disk tells on itself there.']
  });

  // Real procedure: a workstation build and move-over: prove board, processor and memory on the bench, build, install,
  // run it hard before any files go on, then take the old PC, copy at once, set up the programs, hand over.
  R.add({
    id: 'fj-pc-build', shop: 'computers', grade: 5,
    title: 'A new workstation in one day',
    story: 'An architect gets a new PC, built today, with everything moved over from the old one. Until you take the old PC, the work goes on there. You promised it for 5:00.',
    scene: 'Your bench, with parts from three different sellers in a row. The processor came out this spring. Nothing has been powered on yet. The old PC is six years old and takes its time opening big drawings. The architect has a deadline tomorrow.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Work order', stock: 'Parts', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'new', name: 'New PC' }, { id: 'old', name: 'Old PC' }],
    stock: [
      { id: 'board', name: 'Motherboard', cost: 170, fresh: 60, line: 'From an online seller. The wholesaler trades it for one from this month\'s stock, for a fee.' },
      { id: 'mem', name: 'Memory kit', cost: 140, fresh: 150, line: 'Two sticks from another seller. A kit from the wholesaler comes tested.' }
    ],
    steps: [
      { id: 'build', name: 'Build it into the case', on: ['you', 'new'], dur: 3, uses: ['board', 'mem'], line: 'Board, processor, memory, cooler, drives and every cable.' },
      { id: 'inst', name: 'Install the system', on: ['new'], dur: 2, after: ['build'], line: 'System, drivers and updates. It restarts on its own.' },
      { id: 'burn', name: 'Run it hard', on: ['new'], dur: 1, opt: true, after: ['inst'], line: 'Processor, memory and graphics at full load while you watch the heat.' },
      { id: 'stop', name: 'Take the old PC', on: ['you', 'old'], dur: 1, line: 'Last files saved, shut down, its disk on the dock. The architect cannot work after this.' },
      { id: 'copy', name: 'Copy everything over', on: ['old', 'new'], dur: 2, after: ['inst', 'stop'], line: 'Drawings, mail and settings.' },
      { id: 'apps', name: 'Programs, mail and plotter', on: ['you', 'new'], dur: 2, after: ['copy'], line: 'Licenses moved, a drawing opened, a page printed.' },
      { id: 'hand', name: 'Hand it over', on: ['you'], dur: 1, after: ['apps'], line: 'On the architect\'s desk, with the old disk in a drawer.' }
    ],
    rules: [
      { k: 'gap', a: 'stop', b: 'copy', max: 0, loss: 3, why: 'From the moment you take the old PC, the architect sits idle with a deadline tomorrow. Take it only when the new one is ready for the files.' },
      { k: 'first', a: 'burn', b: 'copy', loss: 3, why: 'A new PC that is not stable writes damaged files. Run it hard before the only drawings go on it.' },
      { k: 'by', a: 'hand', t: 16, loss: 3, why: 'You promised it for 5:00, and the drawings are due in the morning.' }
    ],
    faults: [
      { id: 'firm', name: 'The board had old firmware', k: 'bad', stock: 'board', loss: 4, why: 'The board sat in a warehouse since before this processor came out, so its firmware does not know the processor and will not start it. Found after the build, the whole PC comes apart again.' },
      { id: 'stick', name: 'A memory stick was bad from new', k: 'bad', stock: 'mem', loss: 4, why: 'New does not mean good. With that stick in, the PC does not start, and once everything is in the case it all has to come out again.' },
      { id: 'tired', name: 'The old PC had a tired disk', k: 'slow', lane: 'old', add: 1, why: 'A worn disk reads its weak spots again and again, so everything that touches the old PC takes longer.' }
    ],
    cases: [[], ['tired'], ['firm'], ['stick'], ['tired', 'firm'], ['tired', 'stick']],
    checks: [
      { id: 'post', name: 'Power it up on the box', dur: 0, cost: 0, line: 'Board, processor and memory on the cardboard, a monitor plugged in.', reads: { '': 'A picture after half a minute.', firm: 'The fans spin. No picture.', stick: 'The fans spin. No picture.' } },
      { id: 'swap', name: 'Try the shop\'s own memory', on: ['you'], dur: 1, cost: 0, line: 'The same board and processor with a stick you know works.', reads: { '': 'A picture after half a minute.', firm: 'The fans spin. No picture.' } },
      { id: 'disk', name: 'Read the old disk\'s health', dur: 0, cost: 0, line: 'Over the network, while the architect works.', reads: { '': 'No reallocated sectors.', tired: 'Hundreds of reallocated sectors.' } }
    ],
    how: ['Why a builder starts with the parts on the box', 'A picture with the parts still on the cardboard costs half a minute. The same test after the build can cost the morning. No picture has several causes that look alike, so change one thing: if a stick of memory you trust brings up the picture, it was the memory; if nothing changes, look at the board and whether its firmware knows the processor. Then run the new PC hard before the customer\'s files go on it, and take the old one only when the new one is ready.']
  });

  // Master class. Real case (docs/research/master-class/electronics.md, case C1): a PC lost the local network for about
  // a minute once or twice a day, link light on at full speed with zero errors. The trigger was plugging a phone in by
  // USB; the address tables then showed the router's address pointing at another device: a cheap managed switch that
  // fell back to the router's own address and answered for it. From the same notes: a cable joining two wall ports into
  // a loop (unplug half, see if it stops), and pings that are clean between drops.
  R.add({
    id: 'fj-pc-drops', shop: 'computers', grade: 6,
    title: 'The network drops a minute, twice a day',
    story: 'An office PC loses the network for about a minute, once or twice a day. The link light stays on. Someone already installed a new USB network adapter. Fix it by 5:00.',
    scene: 'A six-desk office. The PC reaches the switch under the desk, the switch reaches the router in the cupboard, and two spare wall ports have cables in them that nobody can explain. The owner charges a phone from the PC most days. You have a laptop, the router\'s admin page and the afternoon.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 840 }, ticks: 16,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'lap', name: 'Laptop' }],
    conds: [{ id: 'usb', name: 'Phone plugged in by USB' }],
    stock: [],
    steps: [
      { id: 'fixip', name: 'Readdress the switch', on: ['you'], dur: 1, opt: true, cost: 40, line: 'Half an hour: a fixed address of its own on the switch, written on its label.' },
      { id: 'card', name: 'Put in a network card', on: ['you'], dur: 2, opt: true, cost: 90, line: 'A card in the PC in place of the USB adapter, with its driver.' },
      { id: 'loop', name: 'Trace the wall cables', on: ['you'], dur: 3, opt: true, cost: 60, line: 'Every wall port traced to the cupboard, labeled, and the spare cables pulled.' },
      { id: 'back', name: 'Test and hand back', on: ['you'], dur: 1, line: 'Files open, the internet loads, and the owner gets the PC back. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 6, loss: 2, why: 'The office closes at 5:00.' }
    ],
    faults: [
      { id: 'sw', name: 'A switch answering for the router', k: 'cause', when: ['usb'], tries: 2, fix: ['fixip'], loss: 8,
        why: 'The cheap switch under the desk failed to get an address and fell back to a built-in one: the same as the router\'s. Plugging in a phone makes the PC forget which device is the router and ask again, and sometimes the switch answers first. Until it has its own address, the drops come back.' },
      { id: 'dongle', name: 'The USB adapter resetting', k: 'cause', when: ['usb'], fix: ['card'], loss: 8,
        why: 'A phone on the same USB bus pulls more power than the adapter can share, and the adapter quietly resets. The link is back before anyone looks at the light. Until it is off USB, the drops come back.' },
      { id: 'loop', name: 'A cable looping two wall ports', k: 'cause', tries: 3, fix: ['loop'], loss: 8,
        why: 'A spare cable joins two wall ports, so the network has a loop. Now and then traffic goes round and round it and floods everything, until the switch shuts that port for a minute and tries again. Until the loop is pulled, it comes back.' }
    ],
    cases: [['sw'], ['dongle'], ['loop']],
    checks: [
      { id: 'link', name: 'Read the link light and counters', dur: 0, cost: 0, line: 'The adapter\'s own page: speed, link and error counts.',
        reads: { '': 'Link up at full speed, zero errors.', dongle: 'Link up at full speed, zero errors.' } },
      { id: 'ping', name: 'Ping the router, plug a phone in', on: ['you', 'lap'], dur: 1, cost: 10, again: 3, adds: ['usb'], line: 'The PC asks the router to answer every second (a ping) while you plug a phone in and out.',
        reads: { '': 'Not one ping lost.', sw: 'Pings stop for about a minute, then come back.', dongle: 'Pings stop for about a minute, then come back.', loop: 'Pings stop; every light on the switch flashes at once.' } },
      { id: 'table', name: 'Compare address tables, phone in', on: ['you', 'lap'], dur: 1, cost: 10, adds: ['usb'], line: 'Which device answers for the router\'s address, read before and after you plug the phone in.',
        reads: { '': 'The table does not change.', sw: 'The router\'s address now answers from a different device.', dongle: 'The PC\'s own link drops and comes back; the table does not change.' } },
      { id: 'log', name: 'Leave a ping log running', on: ['lap'], dur: 6, cost: 60, watch: true, line: 'The laptop pings the router every second for three hours while the office works.',
        reads: { '': 'Three hours of pings, not one lost.', loop: 'Partway through, every ping stops for a minute and the switch lights flash.' } }
    ],
    how: ['Why a network that tests fine can still drop', 'Between drops everything is healthy: the link is up, the counters are clean, pings get through. So a test at a quiet moment proves little. Pros leave a log running to catch the drop, or better, find what sets it off and do that on purpose while they watch. Then they compare what changed: which device now answers for an address, which light went out. Prove the fix the same way, by setting it off again.']
  });

  // Master class. Real case (docs/research/master-class/electronics.md, case C2): a new build with random blue screens,
  // a different driver blamed each time. The memory test passed four or five times in a row and then failed once; the
  // crashes stopped with the memory's factory speed profile turned off. The other suspects there: the sticks and an old
  // power supply carried over from the last PC.
  R.add({
    id: 'fj-pc-crash', shop: 'computers', grade: 6,
    title: 'It crashes, and every test passes',
    story: 'A two-month-old gaming PC crashes a few times a week, in a game or on the desktop. The system was reinstalled twice. A memory test passed. The owner comes at 5:00.',
    scene: 'The owner built it over a weekend: new board, new processor, new fast memory, and the power supply from the old PC. A friend ran a memory test for one pass and wrote "RAM is good" on a sticky note. The crash screen names a different driver every time. You have the afternoon.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 840 }, ticks: 14,
    words: { card: 'Work order', stock: 'Parts', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'pc', name: 'The PC' }],
    conds: [{ id: 'load', name: 'Full load' }],
    stock: [],
    steps: [
      { id: 'prof', name: 'Set the memory to standard', on: ['you', 'pc'], dur: 1, opt: true, cost: 20, line: 'The factory speed profile off, the memory at the standard speed, and a check that it sticks.' },
      { id: 'kit', name: 'Replace the memory kit', on: ['you', 'pc'], dur: 1, opt: true, cost: 150, line: 'Two new sticks of the same kind, set up the way the owner had it.' },
      { id: 'psu', name: 'Replace the power supply', on: ['you', 'pc'], dur: 4, opt: true, cost: 130, line: 'Two hours: every cable out from behind the board, a new unit in, its own cables run and tied.' },
      { id: 'back', name: 'Test and hand back', on: ['you', 'pc'], dur: 1, line: 'Games, a restart, and the PC goes home. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 6, loss: 2, why: 'The owner was told 5:00.' }
    ],
    faults: [
      { id: 'fast', name: 'The memory profile set too fast', k: 'cause', tries: 2, fix: ['prof'], loss: 8,
        why: 'The sticks are sold for a speed above the standard, and this board and processor cannot quite hold it. Once in many billions of reads a bit comes back wrong, and whatever was using it crashes. Until the speed comes down, the crashes go on.' },
      { id: 'stick', name: 'A bad memory stick', k: 'cause', tries: 2, fix: ['kit'], loss: 8,
        why: 'One stick has a cell that now and then forgets what it holds, at any speed. Whatever driver sits there that day takes the blame. Until the stick is gone, the crashes go on.' },
      { id: 'sag', name: 'The old power supply sagging', k: 'cause', when: ['load'], fix: ['psu'], loss: 8,
        why: 'The supply from the old PC held up for the old parts. When the new processor and graphics card both pull hard, its voltage sags and the PC falls over. At idle and in a memory test it never shows.' }
    ],
    cases: [['fast'], ['stick'], ['sag']],
    checks: [
      { id: 'log', name: 'Read the crash reports', dur: 0, cost: 0, line: 'The system\'s own list of crashes.',
        reads: { '': 'Eleven crashes in a month, seven different drivers named.', sag: 'Eleven crashes in a month, seven different drivers named.' } },
      { id: 'mem', name: 'Memory test, set as it came', on: ['pc'], dur: 1, cost: 10, again: 3, line: 'One full pass over all the memory, with the settings the owner uses.',
        reads: { '': 'One pass, no errors.', fast: 'One pass, two errors.', stick: 'One pass, two errors.' } },
      { id: 'std', name: 'Memory test, standard speed', on: ['pc'], dur: 1, cost: 10, again: 3, line: 'One full pass with the memory set to the standard speed, then set back.',
        reads: { '': 'One pass, no errors.', stick: 'One pass, two errors.' } },
      { id: 'load', name: 'Full load, meter on 12 volts', on: ['you', 'pc'], dur: 1, cost: 10, adds: ['load'], line: 'Processor and graphics at full load with a meter on the 12-volt line.',
        reads: { '': 'The line stays at 12.0 volts and the PC keeps running.', sag: 'The line falls to 10.9 volts and the PC restarts.' } },
      { id: 'soak', name: 'Leave the memory test running', on: ['pc'], dur: 5, cost: 50, watch: true, line: 'Pass after pass for two and a half hours, with the settings the owner uses.',
        reads: { '': 'Five passes, no errors.', fast: 'Four passes clean, two errors on the fifth.', stick: 'Four passes clean, two errors on the fifth.' } }
    ],
    how: ['Why one clean pass proves so little', 'A fault that shows once in many hours will usually sit out a short test. One clean pass means it did not happen that time, nothing more. So run the test again, or leave it running. And an error in a memory test does not yet mean a bad stick: memory is often sold with a speed profile above the standard, and the board and processor have to hold it too. Run the same test at the standard speed. If the errors stop, it was the setting. Test the power supply under load, since at idle an old one looks fine.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
