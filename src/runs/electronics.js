/* Full jobs: Electronics, the phone repair counter (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js).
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
      { id: 'fit', name: 'Fit the new screen', on: ['you'], dur: 2, after: ['lift'], uses: ['screen'], line: 'Earpiece and sensors across, plug in, glue, press.' },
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
      { id: 'volts', name: 'Meter the new battery', on: ['you'], dur: 1, cost: 0, line: 'Probes on the cell tabs.', reads: { '': 'Reads 3.8 volts, a fresh cell at rest.', tired: 'Reads 3.1 volts and sags under a test load.' } },
      { id: 'try', name: 'Test the screen loose', on: ['you'], dur: 1, cost: 0, line: 'Plugged into a working phone, not glued, a finger over every corner.', reads: { '': 'Every tap lands, the white is even.', copy: 'Taps along the bottom edge do nothing; the white looks blue.' } }
    ],
    how: ['Why a drowned phone is a race', 'Water itself does little harm; what it leaves does. Minerals and the current from a live battery eat the board, so the battery comes out first and the board goes into a warm cleaning bath. The fluid must be rinsed off the moment the bath stops, or it leaves its own film. Then the phone gets one good boot: copy the photos first, because corrosion you missed can stop it again at any time. A cold bath cleans slowly, and with a second phone on the plate, that moves where every other step fits.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
