/* Full jobs: Computers and home networks (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on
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
      { id: 'cell', name: 'Put in the new UPS battery', on: ['you', 'ups'], dur: 1, uses: ['cell'], line: 'Old battery out, new one in, front cover on.' },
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
      { id: 'refurb', name: 'One disk was a used one resold', k: 'bad', stock: 'disks', loss: 4, why: 'A used disk sold as new carries years of wear. The array runs, then drops it in a few months, and the office is on borrowed time.' },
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
        why: 'A spare cable joins two wall ports, so the network has a loop. Now and then traffic chases itself round it and floods everything, until the switch shuts that port for a minute and tries again. Until the loop is pulled, it comes back.' }
    ],
    cases: [['sw'], ['dongle'], ['loop']],
    checks: [
      { id: 'link', name: 'Read the link light and counters', dur: 0, cost: 0, line: 'The adapter\'s own page: speed, link and error counts.',
        reads: { '': 'Link up at full speed, zero errors.', dongle: 'Link up at full speed, zero errors.' } },
      { id: 'ping', name: 'Ping the router, plug a phone in', on: ['you', 'lap'], dur: 1, cost: 10, again: 3, adds: ['usb'], line: 'A ping to the router running on the PC while you plug a phone in and out.',
        reads: { '': 'Not one ping lost.', sw: 'Pings stop for about a minute, then come back.', dongle: 'Pings stop for about a minute, then come back.', loop: 'Pings stop; every light on the switch flashes at once.' } },
      { id: 'table', name: 'Compare address tables, phone in', on: ['you', 'lap'], dur: 1, cost: 10, adds: ['usb'], line: 'Which device answers for the router\'s address, read before and after you plug the phone in.',
        reads: { '': 'The table does not change.', sw: 'The router\'s address now answers from a different device.', dongle: 'The PC\'s own link drops and comes back; the table does not change.' } },
      { id: 'log', name: 'Leave a ping log running', on: ['lap'], dur: 6, cost: 60, watch: true, line: 'The laptop pings the router every second for three hours while the office works.',
        reads: { '': 'Three hours of pings, not one lost.', loop: 'Partway through, every ping stops for a minute and the switch lights flash.' } }
    ],
    how: ['Why a network that tests fine can still drop', 'Between drops everything is healthy: the link is up, the counters are clean, pings get through. So a test at a quiet moment proves little. Pros leave a log running to catch the drop, or better, find what sets it off and do that on purpose while they watch. Then they compare what changed: which device now answers for an address, which light went out. Prove the fix the same way, by setting it off again.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
