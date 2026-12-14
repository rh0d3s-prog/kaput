/* Full jobs: Electronics, the repair counter (grades 4 to 6; docs/design-full-jobs.md, engine src/run.js).
   Judged on the customer: right first time, on time. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: counter screen and battery swaps: soften the adhesive on a heat plate, pry while warm, move the small
  // parts, test the new screen loose before gluing, new adhesive, clamp while it sets, test and hand back.
  R.add({
    id: 'fj-ec-counter', shop: 'electronics', grade: 4,
    title: 'Two phones on one heat plate',
    story: 'A cracked screen to replace and a tired battery to swap, in two phones. Both owners come back at 2:00. There is one heat plate and one clamp rack.',
    scene: 'A small repair counter at lunchtime. The new screen came from a cheaper supplier this month. The heat plate is the old one; the new one is still on order. Both owners left their phones and went for lunch.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 10, unit: 'min', start: 710 }, ticks: 14,
    words: { card: 'Job card', stock: 'Parts drawer', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'plate', name: 'Heat plate' }, { id: 'clamp', name: 'Clamp rack' }],
    stock: [
      { id: 'screen', name: 'Replacement screen', cost: 60, fresh: 95, line: 'From the cheaper supplier.' },
      { id: 'cell', name: 'Replacement battery', cost: 25, fresh: 30 }
    ],
    steps: [
      { id: 'warm-a', name: 'Warm the cracked phone', on: ['plate'], dur: 2, line: 'Screen down on the plate to soften the glue.' },
      { id: 'open-a', name: 'Lift the cracked screen', on: ['you', 'plate'], dur: 1, after: ['warm-a'], line: 'Suction cup and picks, still on the plate. Battery unplugged first thing.' },
      { id: 'move-a', name: 'Move the earpiece and sensors', on: ['you'], dur: 2, after: ['open-a'], line: 'The small parts off the old screen and onto the new one.' },
      { id: 'fit-a', name: 'Seat the new screen', on: ['you'], dur: 1, after: ['move-a'], uses: ['screen'], line: 'Plug it in, new glue strip, press it down.' },
      { id: 'warm-b', name: 'Warm the other phone', on: ['plate'], dur: 2, line: 'Back down on the plate to soften the glue.' },
      { id: 'open-b', name: 'Lift the back glass', on: ['you', 'plate'], dur: 1, after: ['warm-b'], line: 'Suction cup and picks, still on the plate.' },
      { id: 'cell-b', name: 'Swap the battery', on: ['you'], dur: 1, after: ['open-b'], uses: ['cell'], line: 'Pull tabs, old cell out, new cell in, new glue strip.' },
      { id: 'press-a', name: 'Clamp the screen', on: ['clamp'], dur: 2, after: ['fit-a'], line: 'In the rack while the glue sets.' },
      { id: 'press-b', name: 'Clamp the back', on: ['clamp'], dur: 1, after: ['cell-b'], line: 'In the rack while the glue sets.' },
      { id: 'hand', name: 'Test both and hand back', on: ['you'], dur: 1, after: ['press-a', 'press-b'], line: 'Calls, touch, camera, charge.' }
    ],
    rules: [
      { k: 'gap', a: 'warm-a', b: 'open-a', max: 0, loss: 3, why: 'Screen glue sets again as it cools. Pry it cold and the frame bends or the glass splinters into the speaker grille.' },
      { k: 'gap', a: 'warm-b', b: 'open-b', max: 0, loss: 2, why: 'Back glass pried cold cracks across the camera ring.' },
      { k: 'by', a: 'hand', t: 13, loss: 3, why: 'Both owners come back at 2:00 on their lunch break.' }
    ],
    faults: [
      { id: 'copy', name: 'The new screen was a poor copy', k: 'bad', stock: 'screen', loss: 5, why: 'A copy screen with a weak touch layer misses taps along one edge. Glued in, it has to be torn out again, and the owner is back within the week.' },
      { id: 'cool', name: 'The heat plate was running cool', k: 'slow', lane: 'plate', add: 1, why: 'An old plate with a tired heater sits well under its dial, so the glue takes longer to soften.' }
    ],
    checks: [
      { id: 'temp', name: 'Thermometer on the plate', dur: 0, cost: 0, line: 'A probe on the plate face.', reads: { '': 'About 175 F, what the dial says.', cool: 'About 130 F, with the dial at 175.' } },
      { id: 'look', name: 'Look the screen over', dur: 0, cost: 0, line: 'Out of its bag, under the lamp.', reads: { '': 'Clean glass, flex cable bright and flat.', copy: 'Clean glass, flex cable bright and flat.' } },
      { id: 'try', name: 'Test the screen before gluing', on: ['you'], dur: 1, cost: 0, line: 'Plugged in loose, phone on, drag a finger over every corner.', reads: { '': 'Every tap lands, the white is even.', copy: 'Taps along the bottom edge do nothing; the white looks blue.' } }
    ],
    how: ['Why you test a screen before the glue', 'A replacement screen can be fine to look at and still have a weak touch layer or a dim backlight. Once it is glued and clamped, taking it off again risks the frame and the new glass. So a counter tech plugs the new screen in loose, powers the phone and tries every corner before any glue goes on. The heat plate sets the pace for the whole counter: two phones share it, so plan who goes on first.']
  });

  // Real procedure: a game console HDMI port: strip it, warm the board from below, lift the old port while it is hot,
  // clean the pads, solder the new one, see a picture before the rebuild, then play on it before it goes home.
  R.add({
    id: 'fj-ec-port', shop: 'electronics', grade: 4,
    title: 'A console with a crushed HDMI port',
    story: 'A game console fell behind the TV with its cable in. It needs a new HDMI port and a good cleaning. The family comes back at 5:00 with a birthday party to run.',
    scene: 'A repair bench on a Saturday. The new port is one of twenty from a bag you bought online. The console is five years old and full of dust, and it starts up with sound but no picture. You have a board heater, a hot-air pen, a microscope and one test TV.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 780 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts drawer', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'heat', name: 'Board heater' }, { id: 'run', name: 'Console on the test TV' }],
    stock: [
      { id: 'port', name: 'HDMI port', cost: 2, fresh: 20, line: 'Out of the bag of twenty. One from the parts store down the street costs more.' }
    ],
    steps: [
      { id: 'strip', name: 'Take the console apart', on: ['you'], dur: 1, line: 'Case, fan, shield, and the board out on the mat.' },
      { id: 'heat', name: 'Warm the board', on: ['heat'], dur: 1, after: ['strip'], line: 'From below, slowly, so the hot air on top has less to do.' },
      { id: 'clean', name: 'Clean the fan and heat sink', on: ['you'], dur: 2, after: ['strip'], line: 'Five years of dust, and the old paste off the chip.' },
      { id: 'lift', name: 'Lift the old port', on: ['you', 'heat'], dur: 1, after: ['heat'], line: 'Hot air on top, the heater still on below, and no pulling.' },
      { id: 'pads', name: 'Clean the pads', on: ['you'], dur: 1, after: ['lift'], line: 'Old solder off all nineteen pads under the microscope.' },
      { id: 'solder', name: 'Solder the new port', on: ['you', 'heat'], dur: 2, after: ['pads'], uses: ['port'], line: 'Nineteen pins and four legs.' },
      { id: 'bare', name: 'Get a picture on the bench', on: ['you', 'run'], dur: 1, opt: true, after: ['solder'], line: 'The bare board with its fan, on the test TV.' },
      { id: 'build', name: 'Put it back together', on: ['you'], dur: 2, after: ['solder', 'clean'], line: 'New paste, heat sink, fan, shield, case.' },
      { id: 'game', name: 'Play on it', on: ['run'], dur: 1, after: ['build'], line: 'A full start and a game while you listen to the fan.' },
      { id: 'hand', name: 'Hand it back', on: ['you'], dur: 1, after: ['game'], line: 'Cable in and out a few times with the family watching.' }
    ],
    rules: [
      { k: 'gap', a: 'heat', b: 'lift', max: 0, loss: 3, why: 'The board cools in a minute or two. Pull a port off a board that has cooled and the pads come off with it.' },
      { k: 'first', a: 'bare', b: 'build', loss: 3, why: 'See a picture while the board is still on the mat. One pin that did not take means the whole console comes apart again.' },
      { k: 'by', a: 'hand', t: 16, loss: 3, why: 'The family comes at 5:00, and the party starts at 5:30.' }
    ],
    faults: [
      { id: 'cheap', name: 'The new port was badly made', k: 'bad', stock: 'port', loss: 4, why: 'In a cheap port the contacts can be thin and loosely held. It gives a picture on the bench, then loses it when the cable gets bumped, and the family is back in a week.' },
      { id: 'disk', name: 'The console had a failing disk', k: 'slow', lane: 'run', add: 1, why: 'A disk on its way out reads its weak spots again and again, so every start on the test TV takes longer.' }
    ],
    cases: [[], ['cheap'], ['disk'], ['cheap', 'disk']],
    checks: [
      { id: 'look', name: 'Look at the port', dur: 0, cost: 0, line: 'Out of the bag, under the lamp.', reads: { '': 'Straight legs, bright pins, a clean shell.', cheap: 'Straight legs, bright pins, a clean shell.' } },
      { id: 'pins', name: 'Meter the port with a cable in', on: ['you'], dur: 1, cost: 0, line: 'A cable in the loose port, a meter on each pin, and a nudge on the plug.', reads: { '': 'All nineteen pins read through, nudged or not.', cheap: 'Two pins come and go when the plug is nudged.' } },
      { id: 'read', name: 'Read its disk on the bench PC', dur: 0, cost: 0, line: 'The console\'s disk on a cable, read from end to end for a minute.', reads: { '': 'A minute of reading with no stalls.', disk: 'Four long stalls in a minute of reading.' } }
    ],
    how: ['Why the hot part of the job sets the order', 'A game console board is thick, and its copper carries heat away from the iron. So you warm the whole board from below first, and then you have to be there: the port comes off while the board is hot, or the pads tear. Everything else fits around that moment. Check the new port before you solder it, since a port costs little and an hour of soldering does not. And get a picture on the bench before the case goes on.']
  });

  // Real procedure: liquid-damage repair: battery out first, board in an ultrasonic bath, alcohol rinse at once, rebuild,
  // copy the data on the first boot; a screen swap on the heat plate fitted around it.
  R.add({
    id: 'fj-ec-drowned', shop: 'electronics', grade: 5,
    title: 'A drowned phone and a screen',
    story: 'A phone that went into a lake needs its board cleaned, a new battery and its photos saved. A second phone needs a new screen. Both owners come at 6:45.',
    scene: 'The owner dried the drowned phone in rice overnight and it will not turn on. The new battery and the new screen came this week from a seller you have not used before. The ultrasonic bath has been tripping its own breaker now and then.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 15, unit: 'min', start: 945 }, ticks: 13,
    words: { card: 'Job card', stock: 'Parts drawer', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'bath', name: 'Ultrasonic bath' }, { id: 'plate', name: 'Heat plate' }, { id: 'pc', name: 'Bench computer' }],
    stock: [
      { id: 'cell', name: 'New battery', cost: 25, fresh: 40, line: 'From the new seller.' },
      { id: 'screen', name: 'New screen', cost: 60, fresh: 95, line: 'From the new seller.' }
    ],
    steps: [
      { id: 'open', name: 'Open it, pull the battery', on: ['you'], dur: 1, line: 'The old cell comes out before anything else.' },
      { id: 'bath', name: 'Clean the board in the bath', on: ['bath'], dur: 3, after: ['open'], line: 'Board only, in warm cleaning fluid.' },
      { id: 'rinse', name: 'Rinse and dry the board', on: ['you'], dur: 1, after: ['bath'], line: 'Pure alcohol, then air under every chip, over the bath.' },
      { id: 'build', name: 'Rebuild with the new battery', on: ['you'], dur: 1, after: ['rinse'], uses: ['cell'], line: 'Board into the frame, new cell in, screen plugged back on.' },
      { id: 'photos', name: 'Copy the photos off', on: ['you', 'pc'], dur: 2, after: ['build'], line: 'Cable to the bench computer, unlock, copy.' },
      { id: 'warm', name: 'Warm the cracked phone', on: ['plate'], dur: 2, line: 'Screen down on the plate to soften the glue.' },
      { id: 'lift', name: 'Lift the cracked screen', on: ['you', 'plate'], dur: 1, after: ['warm'], line: 'Suction cup and picks, still on the plate.' },
      { id: 'fit', name: 'Put in the new screen', on: ['you'], dur: 2, after: ['lift'], uses: ['screen'], line: 'Earpiece and sensors across, plug in, glue, press.' },
      { id: 'hand', name: 'Test both and hand back', on: ['you'], dur: 1, after: ['photos', 'fit'], line: 'Calls, touch, charge, and the photos on a stick.' }
    ],
    rules: [
      { k: 'gap', a: 'bath', b: 'rinse', max: 0, loss: 3, why: 'Cleaning fluid left on the board dries into a white film that bridges the pins. Rinse the moment the bath stops.' },
      { k: 'gap', a: 'warm', b: 'lift', max: 0, loss: 3, why: 'Screen glue sets again as it cools. Pry it cold and the frame bends or the glass splinters.' },
      { k: 'gap', a: 'build', b: 'photos', max: 0, loss: 3, why: 'A drowned phone can quit again at any time. Copy what matters the moment it boots.' },
      { k: 'by', a: 'hand', t: 12, loss: 3, why: 'Both owners come at 6:45, and the shop shuts at 7:00.' }
    ],
    faults: [
      { id: 'tired', name: 'The new battery was old stock', k: 'bad', stock: 'cell', loss: 4, why: 'A cell that sat on a shelf for years holds half its charge. The phone dies by lunch every day and the owner is back.' },
      { id: 'copy', name: 'The new screen was a poor copy', k: 'bad', stock: 'screen', loss: 4, why: 'A copy screen with a weak touch layer misses taps along one edge. Glued in, it has to be torn out again.' },
      { id: 'weak', name: 'The bath was running cold', k: 'slow', lane: 'bath', add: 2, why: 'With its heater tripped off, the bath runs cold and cleans slowly: the crust takes longer to lift.' }
    ],
    cases: [[], ['weak'], ['tired'], ['copy'], ['weak', 'tired'], ['weak', 'copy']],
    checks: [
      { id: 'look', name: 'Look the new parts over', dur: 0, cost: 0, line: 'Both bags open under the lamp.', reads: { '': 'Both in sealed bags with a date this year.', tired: 'One of the two bags was opened and taped shut again.', copy: 'One of the two bags was opened and taped shut again.' } },
      { id: 'volts', name: 'Meter the new battery', on: ['you'], dur: 1, cost: 0, line: 'Probes on the cell tabs.', reads: { '': 'Reads 3.8 volts and holds under a test load.', tired: 'Reads 3.1 volts and sags under a test load.' } },
      { id: 'try', name: 'Test the screen loose', on: ['you'], dur: 1, cost: 0, line: 'Plugged into a working phone, not glued, a finger over every corner.', reads: { '': 'Every tap lands, the white is even.', copy: 'Taps along the bottom edge do nothing; the white looks blue.' } }
    ],
    how: ['Why a drowned phone is a race', 'Water itself does little harm; what it leaves does. Minerals and the current from a live battery eat the board, so the battery comes out first and the board goes into a warm cleaning bath. The fluid must be rinsed off the moment the bath stops, or it leaves its own film. Then the phone gets one good boot: copy the photos first, because corrosion you missed can stop it again at any time. A cold bath cleans slowly, and with a second phone on the plate, that moves where every other step fits.']
  });

  // Real procedure: a vintage stereo amplifier: new capacitors and output transistors, first power through a lamp so a
  // mistake does no harm, a warm-up, the idle current set while it is hot, then a run into dummy loads.
  R.add({
    id: 'fj-ec-amp', shop: 'electronics', grade: 5,
    title: 'A father\'s stereo amplifier',
    story: 'A 45-year-old amplifier lost one channel. It gets new capacitors and new output transistors. The owner picks it up at 5:00 for an anniversary party tonight.',
    scene: 'A bench with a heavy silver amplifier, its lid off. The parts came in two padded envelopes from two online sellers. These transistors have not been made for years, and everybody wants them. Your desoldering gun has not been serviced since spring.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 540 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts drawer', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'gun', name: 'Desoldering gun' }, { id: 'amp', name: 'Amplifier running' }],
    stock: [
      { id: 'caps', name: 'Capacitor set', cost: 45, fresh: 70, line: 'Thirty of them from one seller. The distributor across town has the same values.' },
      { id: 'outs', name: 'Output transistors', cost: 40, fresh: 95, line: 'Four from the other seller. The distributor has a modern type that fits.' }
    ],
    steps: [
      { id: 'caps', name: 'Replace the capacitors', on: ['you', 'gun'], dur: 2, uses: ['caps'], line: 'Thirty, one at a time, with the stripe the right way round.' },
      { id: 'outs', name: 'Replace the outputs', on: ['you', 'gun'], dur: 1, uses: ['outs'], line: 'Four power transistors on the heat sink, with new insulators and paste.' },
      { id: 'lamp', name: 'First power through a lamp', on: ['you', 'amp'], dur: 1, opt: true, after: ['caps', 'outs'], line: 'A light bulb in line with the wall cord. It glows bright if the amplifier draws too much.' },
      { id: 'warm', name: 'Let it warm up', on: ['amp'], dur: 1, after: ['caps', 'outs'], line: 'On the wall cord, with no signal.' },
      { id: 'bias', name: 'Set the idle current', on: ['you', 'amp'], dur: 1, after: ['warm'], line: 'A meter on each channel and a small screwdriver.' },
      { id: 'knobs', name: 'Clean the switches and knobs', on: ['you'], dur: 2, line: 'Contact cleaner in every control, and the front panel washed.' },
      { id: 'load', name: 'Run it into dummy loads', on: ['amp'], dur: 2, after: ['bias'], line: 'Two big resistors in place of speakers, at party volume.' },
      { id: 'hand', name: 'Listen and hand it over', on: ['you'], dur: 1, after: ['load', 'knobs'], line: 'Both channels on the shop speakers, with a record the owner brought.' }
    ],
    rules: [
      { k: 'first', a: 'lamp', b: 'warm', loss: 3, why: 'One backward part and the new transistors are gone in a blink. With a lamp in line, the lamp takes it and nothing burns.' },
      { k: 'gap', a: 'warm', b: 'bias', max: 0, loss: 3, why: 'The idle current moves as the amplifier heats up and cools down. Set it while it is warm, or it is wrong for the rest of the night.' },
      { k: 'by', a: 'hand', t: 16, loss: 3, why: 'The owner comes at 5:00, and the party starts at seven.' }
    ],
    faults: [
      { id: 'old', name: 'The capacitors were old stock', k: 'bad', stock: 'caps', loss: 4, why: 'A capacitor ages on the shelf too. After fifteen years in a warehouse a new one can be as tired as the one you took out, and the hum comes back.' },
      { id: 'fake', name: 'The transistors were counterfeit', k: 'bad', stock: 'outs', loss: 5, why: 'A popular old part gets copied: a small, cheap chip in a case with the right name on it. It plays at low volume and burns out when the music gets loud, and often takes more with it.' },
      { id: 'clog', name: 'The desoldering gun was clogged', k: 'slow', lane: 'gun', add: 1, why: 'With old solder in its tube the gun hardly pulls, so every joint takes several tries.' }
    ],
    cases: [[], ['clog'], ['old'], ['fake'], ['clog', 'old'], ['clog', 'fake']],
    checks: [
      { id: 'look', name: 'Look through both envelopes', dur: 0, cost: 0, line: 'Bags, labels and printing, under the lamp.', reads: { '': 'Both bags have a printed factory label.', old: 'One bag has a handwritten label over the printed one.', fake: 'One bag has a handwritten label over the printed one.' } },
      { id: 'cmeter', name: 'Test a few capacitors', on: ['you'], dur: 1, cost: 0, line: 'A capacitor tester on every fifth one.', reads: { '': 'All within a few percent of the print.', old: 'Two of six at half the printed value.' } },
      { id: 'tmeter', name: 'Compare the transistors', on: ['you'], dur: 1, cost: 0, line: 'A capacitance meter on each new one and on one original that still works.', reads: { '': 'The new ones read close to the original.', fake: 'The new ones read about a quarter of the original.' } },
      { id: 'joint', name: 'Try the gun on one joint', dur: 0, cost: 0, line: 'One old joint on the board.', reads: { '': 'The hole is clear in one pull.', clog: 'Four pulls, and still solder in the hole.' } }
    ],
    how: ['How an old amplifier comes back to life safely', 'Parts for old amplifiers are the hard part. A famous transistor that nobody makes anymore is worth copying, so compare a new one with an original: a small chip inside a big case has far less capacitance. Then power up through a light bulb, which limits the current if something is wrong. The idle current is set last and set warm, because it drifts with heat. After that, let it play loud into dummy loads: better that it quits on your bench than at the party.']
  });

  // Master class. Real cases (docs/research/master-class/electronics.md): P3, an iPhone soaked and brushed with its
  // shields left on, which worked on the bench and died a day later (corrosion still growing under the shields; a new
  // battery changed nothing); and P2, a dead MacBook where the thermal camera pointed at a warm power switch while the
  // shorted part was a tiny capacitor beside it, found with freeze spray. A pass right after a liquid repair says little.
  R.add({
    id: 'fj-ec-relapse', shop: 'electronics', grade: 6,
    title: 'Fixed after a soak, dead a day later',
    story: 'A phone that fell in the sink was cleaned at another shop and worked. A day later it died again. That shop installed a new battery too. The owner comes back at 5:00.',
    scene: 'The other shop\'s note is in the box: "Board soaked in alcohol, brushed, charge port replaced, new battery installed. Tested OK." The metal shields over the chips are still soldered on. You have a bench supply, a hot-air pen, a thermal camera, freeze spray and the afternoon.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 750 }, ticks: 16,
    words: { card: 'Job card', stock: 'Parts drawer', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'supply', name: 'Bench supply' }],
    conds: [{ id: 'warm', name: 'Board warm and running' }],
    stock: [],
    steps: [
      { id: 'shields', name: 'Shields off, clean again', on: ['you'], dur: 4, opt: true, cost: 120, line: 'Two hours: every shield off, the board through the ultrasonic bath, the shields soldered back.' },
      { id: 'cap', name: 'Replace the capacitor', on: ['you'], dur: 1, opt: true, cost: 20, line: 'The tiny capacitor beside the power switch, lifted and replaced under the microscope.' },
      { id: 'fet', name: 'Replace the power switch', on: ['you'], dur: 3, opt: true, cost: 80, line: 'An hour and a half: the main power switch chip off with hot air, the pads cleaned, a new one on.' },
      { id: 'cell', name: 'Fit another battery', on: ['you'], dur: 1, opt: true, cost: 45, line: 'A battery from your own supplier.' },
      { id: 'back', name: 'Test and hand back', on: ['you'], dur: 1, line: 'Calls, charging and a restart, then the phone goes back. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 9, loss: 2, why: 'The owner was told 5:00.' }
    ],
    faults: [
      { id: 'corr', name: 'Corrosion still active under the shields', k: 'cause', when: ['warm'], tries: 2, fix: ['shields'], loss: 8,
        why: 'The cleaning never reached under the shields. The residue there still has power on it and keeps eating the board. Until the shields come off and it is cleaned, the phone dies again.' },
      { id: 'capx', name: 'A capacitor shorting beside the switch', k: 'cause', when: ['warm'], fix: ['cap'], loss: 8,
        why: 'A tiny capacitor on the main power line cracked in the water and shorts once it warms. The power switch beside it only gets hot because it sits next to it.' },
      { id: 'fetx', name: 'The power switch failing when warm', k: 'cause', when: ['warm'], fix: ['fet'], loss: 8,
        why: 'The main power switch chip leaks once it is warm and pulls the power line down. On the thermal camera it looks just like the capacitor beside it.' },
      { id: 'dud', name: 'The new battery cutting out', k: 'cause', tries: 2, fix: ['cell'], loss: 8,
        why: 'The battery the other shop installed was bad from new: its protection chip cuts the power now and then. On the bench supply the phone never shows it.' }
    ],
    cases: [['corr'], ['capx'], ['fetx'], ['dud'], ['corr', 'capx']],
    checks: [
      { id: 'cold', name: 'Power it on the bench supply', on: ['you', 'supply'], dur: 1, cost: 0, line: 'Board cold, the bench supply in place of the battery, phone switched on.',
        reads: { '': 'Boots and draws 80 mA at idle, like a good board.', corr: 'Boots and draws 80 mA at idle, like a good board.' } },
      { id: 'warm', name: 'Run it warm on the supply', on: ['you', 'supply'], dur: 1, cost: 10, again: 3, adds: ['warm'], line: 'On the bench supply, the hot-air pen warming the board while it runs.',
        reads: { '': 'Draw stays near 80 mA; the board is warm and still running.', corr: 'Draw creeps from 80 to 400 mA over ten minutes, then it shuts off.', capx: 'Draw jumps to 1.2 A within a minute and it shuts off.', fetx: 'Draw jumps to 1.2 A within a minute and it shuts off.' } },
      { id: 'cam', name: 'Thermal camera, board warm', on: ['you', 'supply'], dur: 1, cost: 10, adds: ['warm'], line: 'The board warm on the supply, the camera over it. The shields hide what is under them.',
        reads: { '': 'Even warmth over the board, no one hot spot.', capx: 'The power switch glows hottest; the parts beside it are warm too.', fetx: 'The power switch glows hottest; the parts beside it are warm too.' } },
      { id: 'spray', name: 'Freeze spray on the warm board', on: ['you', 'supply'], dur: 1, cost: 10, adds: ['warm'], line: 'The board warm on the supply, frosted over with cold spray. The frost melts first on whatever is drawing the current.',
        reads: { '': 'The frost melts evenly.', capx: 'The frost melts first on a tiny capacitor beside the power switch.', fetx: 'The frost melts first on the power switch chip itself.' } },
      { id: 'cell', name: 'Load-test the battery', on: ['you'], dur: 1, cost: 0, again: 2, line: 'The new battery on a load tester for a few minutes, the meter watched.',
        reads: { '': 'Holds 3.8 V under a 1 A load.', dud: 'Holds 3.8 V, then drops to 0 V for a moment and comes back.' } }
    ],
    how: ['Why a pass after water damage proves little', 'Water leaves salts behind, and with power on they keep eating the board for hours or days. A phone can work the moment it is cleaned and die a day later. Under the metal shields nothing was cleaned at all. After water, a board with its shields still on has not been cleaned, whatever else is wrong with it. A hot part is often only the neighbor of the bad one: frost the board with cold spray and watch which part melts it first.']
  });

  // Master class. Real case (docs/research/master-class/electronics.md, case P1): a large phone with a gray flickering
  // bar at the top and touch that comes and goes, better for a while when it is pressed or twisted. A new screen does
  // not cure it: the solder under the touch chips cracks as the frame flexes. The twin here is the screen socket on
  // the board, which shows the same thing under the same twist.
  R.add({
    id: 'fj-ec-flicker', shop: 'electronics', grade: 6,
    title: 'A gray bar, and a new screen already',
    story: 'A big phone shows a gray bar along the top now and then, and it stops taking taps. Another shop put in a new screen. It came back in three days. The owner is here at 5:00.',
    scene: 'The owner carries the phone in a back pocket and has sat on it more than once. On your counter it works perfectly. The other shop\'s note says "Screen replaced, all touch tests passed." You have a screen you know is good, a hot-air station, a microscope and the afternoon.',
    goal: { name: 'Customer', max: 10 },
    time: { step: 30, unit: 'min', start: 840 }, ticks: 14,
    words: { card: 'Job card', stock: 'Parts drawer', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'phone', name: 'The phone' }],
    conds: [{ id: 'flex', name: 'Frame twisted' }],
    stock: [],
    steps: [
      { id: 'chip', name: 'Redo the touch chip', on: ['you', 'phone'], dur: 3, opt: true, cost: 140, line: 'An hour and a half: board out, the touch chip off, the pads cleaned, a new one on.' },
      { id: 'sock', name: 'Replace the screen socket', on: ['you', 'phone'], dur: 2, opt: true, cost: 60, line: 'An hour: the little socket on the board that the screen plugs into, off with hot air and a new one on.' },
      { id: 'glass', name: 'Put in another screen', on: ['you', 'phone'], dur: 2, opt: true, cost: 110, line: 'An hour: a screen from your own supplier, with the small parts moved over and the glue set.' },
      { id: 'back', name: 'Test and hand back', on: ['you', 'phone'], dur: 1, line: 'Taps, calls and a restart, then the phone goes back. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 6, loss: 2, why: 'The owner was told 5:00.' }
    ],
    faults: [
      { id: 'crack', name: 'Cracked solder under the touch chip', k: 'cause', when: ['flex'], tries: 2, fix: ['chip'], loss: 8,
        why: 'The frame of a big phone bends a little in a pocket, and the tiny solder balls under the touch chip crack. Flat on a counter they touch, and everything works. No screen can cure that.' },
      { id: 'worn', name: 'A damaged screen socket', k: 'cause', when: ['flex'], fix: ['sock'], loss: 8,
        why: 'The socket on the board was bent when the last screen went in. Lying flat, its pins touch. When the frame bends, two of them let go, and the screen loses its picture and its touch.' },
      { id: 'dud', name: 'The new screen bad from new', k: 'cause', when: ['flex'], tries: 2, fix: ['glass'], loss: 8,
        why: 'The other shop\'s screen has a cracked lead in its flat cable. It passes a test on the counter and quits when the cable moves.' }
    ],
    cases: [['crack'], ['worn'], ['dud']],
    checks: [
      { id: 'flat', name: 'Touch test on the counter', dur: 0, cost: 0, line: 'A drawing app, a finger over every corner, the phone lying flat.',
        reads: { '': 'No bar, and every tap lands.', crack: 'No bar, and every tap lands.' } },
      { id: 'twist', name: 'Touch test, frame twisted', on: ['you', 'phone'], dur: 1, cost: 10, again: 3, adds: ['flex'], line: 'The same test while you twist the phone gently in both hands.',
        reads: { '': 'No bar, and every tap lands.', crack: 'A gray bar flickers along the top and taps stop landing.', worn: 'A gray bar flickers along the top and taps stop landing.', dud: 'A gray bar flickers along the top and taps stop landing.' } },
      { id: 'press', name: 'Twist it, press on the chip', on: ['you', 'phone'], dur: 1, cost: 10, again: 2, adds: ['flex'], line: 'The back off, the frame twisted, and a soft stick pressing on the touch chip and letting go.',
        reads: { '': 'No bar, pressed or not.', crack: 'The bar goes away while you press and comes back when you let go.', worn: 'The bar flickers, pressed or not.', dud: 'The bar flickers, pressed or not.' } },
      { id: 'loan', name: 'Twist it with your own screen', on: ['you', 'phone'], dur: 1, cost: 10, again: 2, adds: ['flex'], line: 'The screen you know is good, plugged in loose, and the same twist.',
        reads: { '': 'No bar, and every tap lands.', crack: 'A gray bar flickers along the top and taps stop landing.', worn: 'A gray bar flickers along the top and taps stop landing.' } }
    ],
    how: ['Why a phone can pass every test on the counter', 'A counter is flat and a pocket is not. Solder joints that have cracked still touch while the phone lies still, so every test passes, and the trouble comes back with the first bend. So twist the phone gently while you test. Then change one thing at a time: if a screen you trust does it too, the trouble is on the board. If pressing on a chip stops the trouble, look under that chip. Pressing is a test and not a repair: the joint lets go again as soon as you do.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
