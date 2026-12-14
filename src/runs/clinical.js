/* Full jobs: Clinical diagnosis (grades 4 to 6; docs/design-full-jobs.md, engine src/run.js). Judged on the patient.
   Made-up patients for practice, plain care steps, never doses. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a routine fasting lab visit in a family clinic: rooming and vital signs, a fasting blood draw sent
  // to the in-house analyzer, a urine dipstick done at the point of care (control strips for quality checks), the
  // clinician's visit while the lab runs, and results talked over before the patient leaves.
  R.add({
    id: 'fj-cl-fasting', shop: 'clinical', grade: 4,
    title: 'Fasting labs and a urine check',
    story: 'Mr. Dale, 58, comes in fasting for his yearly check: blood sugar and cholesterol, a urine check, and a talk about the results before he goes to work.',
    scene: 'A practice case, not medical advice. A small family clinic at 8:00 am with one exam room, a medical assistant and a blood analyzer down the hall. The urine dipsticks are from a bottle on the counter by the sink. The analyzer was serviced yesterday.',
    goal: { name: 'Patient', max: 10 },
    time: { step: 10, unit: 'min', start: 480 }, ticks: 12,
    words: { card: 'Visit plan', stock: 'Supplies', checks: 'Look and check' },
    lanes: [{ id: 'room', name: 'The patient' }, { id: 'ma', name: 'Medical assistant' }, { id: 'lab', name: 'Analyzer' }, { id: 'you', name: 'You' }],
    stock: [
      { id: 'tubes', name: 'Blood tubes', cost: 2, fresh: 3 },
      { id: 'strips', name: 'Urine dipsticks', cost: 1, fresh: 14, line: 'The open bottle on the counter.' }
    ],
    steps: [
      { id: 'vitals', name: 'Room him, take vitals', on: ['ma', 'room'], dur: 1, line: 'Weight, blood pressure, pulse.' },
      { id: 'draw', name: 'Draw the fasting blood', on: ['ma', 'room'], dur: 1, after: ['vitals'], uses: ['tubes'] },
      { id: 'run', name: 'Run the blood panel', on: ['lab'], dur: 3, after: ['draw'], line: 'Sugar and cholesterol on the analyzer.' },
      { id: 'urine', name: 'Urine sample', on: ['room'], dur: 1, after: ['vitals'], line: 'He gives a sample in the restroom.' },
      { id: 'dip', name: 'Dip the urine', on: ['ma'], dur: 1, after: ['urine'], uses: ['strips'], line: 'A dipstick, read against the chart on the bottle.' },
      { id: 'exam', name: 'History and exam', on: ['you', 'room'], dur: 2, line: 'How he has been, his heart, lungs and feet.' },
      { id: 'talk', name: 'Go over the results', on: ['you', 'room'], dur: 1, after: ['run', 'dip', 'exam'], line: 'What the numbers mean and what to do next.' }
    ],
    rules: [
      { k: 'by', a: 'draw', t: 2, loss: 2, why: 'He has fasted since last night and gets light-headed when he waits too long to eat. The draw is due by 8:20 so he can have his breakfast.' },
      { k: 'gap', a: 'urine', b: 'dip', max: 1, loss: 2, why: 'Urine left on a warm counter changes: bacteria multiply and the strip starts to read things that are not in him. The clinic dips it fresh.' },
      { k: 'gap', a: 'exam', b: 'talk', max: 1, loss: 2, why: 'He has to get to work. Kept waiting long after the exam, he leaves, gets a phone call instead, and his questions go unasked.' },
      { k: 'by', a: 'talk', t: 10, loss: 2, why: 'The room is booked for the next patient at 9:40.' }
    ],
    faults: [
      { id: 'damp', name: 'The dipsticks had taken on damp', k: 'bad', stock: 'strips', loss: 3, why: 'A bottle that stood open by the sink, even for a morning, soaks up moisture and stays spoiled after the cap goes back on, and the pads change color on their own. The strip showed an infection he did not have.' },
      { id: 'slow', name: 'The analyzer ran its calibration first', k: 'slow', lane: 'lab', add: 2, why: 'After a service the analyzer runs its calibration before the first sample of the day, so his panel came out twenty minutes later.' }
    ],
    checks: [
      { id: 'bottle', name: 'Read the dipstick bottle', dur: 0, cost: 0, line: 'The date and the cap.', reads: { '': 'In date, the cap on tight.', damp: 'In date, the cap on tight.' } },
      { id: 'control', name: 'Dip a control strip', on: ['ma'], dur: 1, cost: 0, line: 'A strip in the clinic\'s control solution, read against the chart.', reads: { '': 'Every pad matches the control chart.', damp: 'Two pads read positive in a negative control.' } },
      { id: 'queue', name: 'Ask the lab about the queue', on: [], dur: 1, cost: 0, line: 'A message to the lab bench; they answer when they can.', reads: { '': 'Your sample goes on next.', slow: 'The analyzer is running its morning calibration first.' } }
    ],
    how: ['Timing a lab visit', 'A clinic visit is planned around the slowest thing: the analyzer. The fasting draw goes first so the patient can eat; the exam fills the time while the blood runs, and ends as the results come back, so nobody waits in the room. Point-of-care strips need care too: they spoil in damp air, and a control strip, not the date on the bottle, shows whether they still read true.']
  });

  // Real procedure: a workplace flu shot morning run by a clinic: screening forms read before anyone is called, vaccine
  // kept between 36 and 46 F and taken out only when it is wanted, shots given and recorded by two people, and a sit of
  // about 15 minutes afterwards. A fridge that dipped under freezing overnight ruins flu vaccine, and nothing shows on
  // the vial; a min/max thermometer remembers the dip after the fridge has come back to normal.
  R.add({
    id: 'fj-cl-shots', shop: 'clinical', grade: 4,
    title: 'Flu shots before first period',
    story: 'Twenty teachers have signed up for flu shots in the school library. Both groups have to be done, rested and back in class by 9:20.',
    scene: 'A practice case, not medical advice. The vaccine came over yesterday and spent the night in the small fridge in the staff room, with a thermometer on the door that keeps its own record. The teachers filled in their health forms at home. One nurse gives the shots. You read the forms, and you write down each shot as it is given. The library has chairs for one group at a time.',
    goal: { name: 'Patient', max: 10 },
    time: { step: 10, unit: 'min', start: 450 }, ticks: 13,
    words: { card: 'Morning plan', stock: 'Supplies', checks: 'Look and check' },
    lanes: [{ id: 'you', name: 'You' }, { id: 'nurse', name: 'The nurse' }, { id: 'chairs', name: 'Library chairs' }],
    stock: [
      { id: 'vaccine', name: 'Flu vaccine', cost: 180, fresh: 190, line: 'Two boxes from the staff room fridge. The county clinic down the road can sell you two more.' }
    ],
    steps: [
      { id: 'tables', name: 'Set up the tables', on: ['nurse'], dur: 1, line: 'Gloves, wipes, bandages and the sharps box.' },
      { id: 'forms', name: 'Read the health forms', on: ['you'], dur: 2, line: 'Allergies, past reactions and a signature, for all twenty.' },
      { id: 'ready', name: 'Bring out the vaccine', on: ['nurse'], dur: 1, after: ['tables'], uses: ['vaccine'], line: 'Out of the fridge, checked against the label and laid out.' },
      { id: 'one', name: 'Shots, first group', on: ['nurse', 'you'], dur: 2, after: ['ready', 'forms'], line: 'The nurse gives them, you write each one down.' },
      { id: 'sit1', name: 'First group sits', on: ['chairs'], dur: 2, after: ['one'], line: 'A quarter of an hour in a chair, with someone watching.' },
      { id: 'two', name: 'Shots, second group', on: ['nurse', 'you'], dur: 2, after: ['one'] },
      { id: 'sit2', name: 'Second group sits', on: ['chairs'], dur: 2, after: ['two'] }
    ],
    rules: [
      { k: 'gap', a: 'ready', b: 'one', max: 0, loss: 2, why: 'Vaccine is kept cold until it is used. Laid out on a table while the forms are still being read, it warms up for nothing.' },
      { k: 'gap', a: 'one', b: 'sit1', max: 0, loss: 2, why: 'The sit comes right after the shot. Now and then someone feels faint, and it is better in a chair than on the stairs.' },
      { k: 'gap', a: 'two', b: 'sit2', max: 0, loss: 2, why: 'With no chair free, the second group drifts off to class and nobody is watching them.' },
      { k: 'by', a: 'sit1', t: 8, loss: 1, why: 'The first group teaches at 8:50. Their classes are waiting in the hall.' },
      { k: 'by', a: 'sit2', t: 11, loss: 2, why: 'The second group teaches at 9:20, and the library opens to students.' }
    ],
    faults: [
      { id: 'ice', name: 'The vaccine had frozen in the night', k: 'bad', stock: 'vaccine', loss: 5, why: 'Flu vaccine that has been under freezing even once loses its strength and cannot be used. It thaws and looks the same as before, so the vial tells you nothing. All twenty would need to come back.' },
      { id: 'pens', name: 'Half the forms were not signed', k: 'slow', lane: 'you', add: 1, why: 'You had to find people, get signatures and fill in the gaps, so everything you had a hand in ran late.' }
    ],
    checks: [
      { id: 'dial', name: 'Read the fridge door', dur: 0, cost: 0, line: 'The number on the door as you walk in.', reads: { '': '39 degrees right now. The vials are cold and clear.', ice: '39 degrees right now. The vials are cold and clear.' } },
      { id: 'memory', name: 'Read the record', on: ['nurse'], dur: 1, cost: 0, line: 'The same thermometer keeps the lowest and highest of the night. The nurse knows the buttons.', reads: { '': 'Lowest overnight 37, highest 42.', ice: 'Lowest overnight 27, highest 42.' } },
      { id: 'desk', name: 'Ask the front desk', dur: 0, cost: 0, line: 'They collected the forms.', reads: { '': 'All twenty are in the folder, filled in and signed.', pens: 'All twenty are in the folder. Some people did theirs in a hurry.' } }
    ],
    how: ['The fridge at eight is not the fridge at three', 'Vaccine lives in a narrow band, about 36 to 46 degrees. Warmth wears it down slowly, but one dip under freezing ruins many kinds at once, and the vial looks fine after it thaws. So the number on the door in the morning answers the wrong question. A thermometer that remembers its lowest and highest answers the right one. Then plan the work backward from the chairs: forms read before the box comes out, and each group sits as the next is served.']
  });

  // Real procedure: a diabetes check-up visit: vitals, a fasting draw for sugar and the three-month average, a urine
  // check for protein, a foot exam with a monofilament, and the plan talked over the same visit. Supplies spoiled in
  // a warm, damp closet (short-filling tubes, damp strips) and an analyzer behind schedule are the classic snags.
  R.add({
    id: 'fj-cl-sugar', shop: 'clinical', grade: 5,
    title: 'A diabetes check-up, start to finish',
    story: 'Ms. Ruiz, 64, comes in fasting for her diabetes check-up: blood work, a urine check for protein, a foot exam, and a plan before her bus at 9:50.',
    scene: 'A practice case, not medical advice. A busy clinic on a Monday: one exam room, one medical assistant, an analyzer down the hall. Over the weekend the supply closet, which sits over a radiator, was restocked from the back shelves. The lab had a new technician start today.',
    goal: { name: 'Patient', max: 10 },
    time: { step: 10, unit: 'min', start: 480 }, ticks: 12,
    words: { card: 'Visit plan', stock: 'Supplies', checks: 'Look and check' },
    lanes: [{ id: 'room', name: 'The patient' }, { id: 'ma', name: 'Medical assistant' }, { id: 'lab', name: 'Analyzer' }, { id: 'you', name: 'You' }],
    stock: [
      { id: 'tubes', name: 'Blood tubes', cost: 2, fresh: 16, line: 'A box from the closet.' },
      { id: 'strips', name: 'Urine dipsticks', cost: 1, fresh: 14, line: 'A bottle from the closet.' }
    ],
    steps: [
      { id: 'vitals', name: 'Room her, take vitals', on: ['ma', 'room'], dur: 1, line: 'Weight, blood pressure, pulse.' },
      { id: 'draw', name: 'Draw the fasting blood', on: ['ma', 'room'], dur: 1, after: ['vitals'], uses: ['tubes'] },
      { id: 'run', name: 'Run the blood panel', on: ['lab'], dur: 3, after: ['draw'], line: 'Sugar and the three-month average.' },
      { id: 'urine', name: 'Urine sample', on: ['room'], dur: 1, after: ['vitals'] },
      { id: 'dip', name: 'Dip the urine', on: ['ma'], dur: 1, after: ['urine'], uses: ['strips'], line: 'A strip for protein, read against the chart.' },
      { id: 'feet', name: 'Foot exam', on: ['you', 'room'], dur: 1, line: 'Skin, pulses, and feeling with a nylon filament.' },
      { id: 'exam', name: 'History and exam', on: ['you', 'room'], dur: 1, line: 'Her readings at home, her heart and lungs.' },
      { id: 'talk', name: 'Go over the plan', on: ['you', 'room'], dur: 1, after: ['run', 'dip', 'exam', 'feet'] }
    ],
    rules: [
      { k: 'by', a: 'draw', t: 3, loss: 2, why: 'She held her breakfast and her morning diabetes pill for the draw. The later the draw, the later both come, and she feels shaky and unwell while she waits.' },
      { k: 'gap', a: 'urine', b: 'dip', max: 1, loss: 2, why: 'Urine left standing on a warm counter changes; the clinic dips it fresh.' },
      { k: 'gap', a: 'exam', b: 'talk', max: 1, loss: 2, why: 'She has a bus to catch. Kept waiting after the exam, she leaves with the plan half told.' },
      { k: 'by', a: 'talk', t: 11, loss: 3, why: 'Her bus is at 9:50, and the next one is an hour later.' }
    ],
    faults: [
      { id: 'damp', name: 'The dipsticks had taken on damp', k: 'bad', stock: 'strips', loss: 3, why: 'Strips stored in a warm, damp closet change color on their own. The strip showed protein she did not have.' },
      { id: 'short', name: 'The tubes had lost their vacuum', k: 'bad', stock: 'tubes', loss: 3, why: 'Old tubes kept warm lose the vacuum that fills them. A short-filled tube has too much additive for the blood in it, and the numbers come out wrong.' },
      { id: 'slow', name: 'The lab ran behind', k: 'slow', lane: 'lab', add: 2, why: 'The new technician ran the quality controls twice before the first sample. The panel came out twenty minutes late.' }
    ],
    cases: [[], ['damp'], ['short'], ['slow'], ['slow', 'damp'], ['slow', 'short']],
    checks: [
      { id: 'closet', name: 'Look in the supply closet', dur: 0, cost: 0, line: 'Where the weekend restock came from.', reads: { '': 'Boxes in date, the shelf cool and dry.', damp: 'Boxes from the back shelf, warm to the touch, a damp spot on the wall.', short: 'Boxes from the back shelf, warm to the touch, a damp spot on the wall.' } },
      { id: 'control', name: 'Dip a control strip', on: ['ma'], dur: 1, cost: 0, line: 'A strip in the control solution, read against the chart.', reads: { '': 'Every pad matches the control chart.', damp: 'The protein pad reads high in a negative control.' } },
      { id: 'spare', name: 'Test-fill a spare tube', on: ['ma'], dur: 1, cost: 0, line: 'Pierce a spare tube under water and watch it fill.', reads: { '': 'It pulls water up to the fill line.', short: 'It pulls water to less than half the line.' } },
      { id: 'queue', name: 'Ask the lab about the queue', on: [], dur: 1, cost: 0, line: 'A message to the lab bench.', reads: { '': 'Her sample goes on next.', slow: 'They are running the quality controls again first.' } }
    ],
    how: ['Supplies are part of the test', 'A lab number is only as good as the tube and the strip it came from. Tubes fill by vacuum, and old, warm tubes fill short; strips spoil in damp air. A look at where they were stored tells you something is off, but not which. A test-fill or a control strip tells you which. And the visit is timed off the analyzer: do the exam while the blood runs, and finish as the results come in.']
  });

  // Real procedure: breathing tests before and after a reliever. The patient skips his inhaler that morning if his own
  // clinician agreed, blows until the tries agree, takes the reliever, waits about 15 minutes, and blows again. Labs
  // test the machine with a three-liter syringe, and with a healthy staff member whose usual number is known; a leaking
  // mouthpiece filter and a dirty flow sensor both make everybody read low.
  R.add({
    id: 'fj-cl-breath', shop: 'clinical', grade: 5,
    title: 'Two sets of blows, one clear answer',
    story: 'Mr. Okafor, 58, is here for a breathing test before and after his reliever inhaler. He skipped it this morning, as agreed, and he needs to be out by 11:15.',
    scene: 'A practice case, not medical advice. The breathing test machine spent the night in the van after a visit to another town. Its flow sensor has done a busy month, and the mouthpiece filters are from a carton that got squashed under a seat. The medical assistant, who has healthy lungs, blows into it every morning before the first patient and writes the number on the wall chart.',
    goal: { name: 'Patient', max: 10 },
    time: { step: 15, unit: 'min', start: 510 }, ticks: 13,
    words: { card: 'Visit plan', stock: 'Supplies', checks: 'Look and check' },
    lanes: [{ id: 'room', name: 'The patient' }, { id: 'ma', name: 'Medical assistant' }, { id: 'spiro', name: 'Test machine' }, { id: 'you', name: 'You' }],
    stock: [
      { id: 'filters', name: 'Mouthpiece filters', cost: 6, fresh: 24, line: 'From the squashed carton. One per set of blows.' },
      { id: 'sensor', name: 'Flow sensor', cost: 0, fresh: 95, line: 'The part of the machine that feels the breath go by.' }
    ],
    steps: [
      { id: 'vitals', name: 'Room him and coach him', on: ['ma', 'room'], dur: 1, line: 'Height, pulse, and a practice breath: all the way in, then out hard and long.' },
      { id: 'warm', name: 'Start up the machine', on: ['spiro'], dur: 1, line: 'It runs its own start-up and settles to the room.' },
      { id: 'first', name: 'First set of blows', on: ['ma', 'room', 'spiro'], dur: 1, after: ['vitals', 'warm'], uses: ['filters', 'sensor'], line: 'Three good tries that agree with each other.' },
      { id: 'reliever', name: 'Reliever, and time to work', on: [], dur: 1, after: ['first'], line: 'His own reliever, the way he always takes it. He can sit and talk meanwhile.' },
      { id: 'second', name: 'Second set of blows', on: ['ma', 'room', 'spiro'], dur: 1, after: ['reliever'], uses: ['filters', 'sensor'] },
      { id: 'curves', name: 'Print and compare the curves', on: ['you', 'spiro'], dur: 1, after: ['second'], line: 'Before and after, on one page.' },
      { id: 'exam', name: 'History and exam', on: ['you', 'room'], dur: 1, after: ['vitals'], line: 'His cough, his work, his chest, and the list of questions he brought.' },
      { id: 'talk', name: 'Go over the answer', on: ['you', 'room'], dur: 1, after: ['curves', 'exam'] }
    ],
    rules: [
      { k: 'by', a: 'first', t: 5, loss: 2, why: 'He skipped his reliever for this, and his chest gets tighter by the hour. The first set is due by 9:45 so he can have it.' },
      { k: 'gap', a: 'reliever', b: 'second', max: 0, loss: 2, why: 'The second set is taken at a set time after the reliever, about a quarter of an hour. Taken later, it cannot be compared with the next visit.' },
      { k: 'gap', a: 'exam', b: 'talk', max: 2, loss: 2, why: 'He asks his questions during the exam. Left alone for an hour after it, he gives up and reaches for his coat.' },
      { k: 'by', a: 'talk', t: 11, loss: 3, why: 'His ride comes at 11:15.' }
    ],
    faults: [
      { id: 'filter', name: 'The squashed filters let air past', k: 'bad', stock: 'filters', loss: 3, why: 'A cracked filter rim lets part of the breath out around the side, so it never reaches the sensor. The test said his lungs were worse than they are.' },
      { id: 'sensor', name: 'The flow sensor was clogged', k: 'bad', stock: 'sensor', loss: 3, why: 'A month of damp breath had left a film on the sensor, and it felt only part of each breath. The test said his lungs were worse than they are.' },
      { id: 'cold', name: 'The machine was cold from the van', k: 'slow', lane: 'spiro', add: 1, why: 'A cold machine keeps stopping to settle itself, since air shrinks and swells with the temperature. Every job on it took a quarter of an hour longer.' }
    ],
    cases: [[], ['filter'], ['sensor'], ['cold'], ['cold', 'filter'], ['cold', 'sensor']],
    checks: [
      { id: 'chart', name: 'Read the wall chart', dur: 0, cost: 0, line: 'The assistant\'s own blow, every morning, through a filter from the same carton.', reads: { '': 'Her blow today: 3.4 liters. Her usual is 3.4.', filter: 'Her blow today: 2.7 liters. Her usual is 3.4.', sensor: 'Her blow today: 2.7 liters. Her usual is 3.4.' } },
      { id: 'syringe', name: 'Push the test syringe', on: ['ma', 'spiro'], dur: 1, cost: 0, line: 'A big syringe that holds exactly three liters, pushed straight into the sensor with no filter on.', reads: { '': 'The machine counts 2.99 liters.', sensor: 'The machine counts 2.38 liters.' } },
      { id: 'van', name: 'Feel the machine', dur: 0, cost: 0, line: 'A hand on the case, and the room temperature on its screen.', reads: { '': 'Dry to the touch. The screen says 71 degrees, like the wall.', cold: 'A little mist on the case. The screen says 52 degrees.' } }
    ],
    how: ['Leave one thing out', 'A breathing test is only as good as the path from the mouth to the sensor. A healthy staff member who blows every morning shows that something on that path is off, but not what: a leaking filter and a tired sensor lose the same breath. The syringe goes straight into the sensor and leaves the filter out, so one push splits them. And the visit hangs on the machine. Use the quarter hour while the reliever works for the exam, unless the machine is slow and the answer is still far away.']
  });

  // Master class. Real case (docs/research/master-class/precision.md, case C1, PMC7271752): a 10-month-old mending
  // from pneumonia read potassium 6.9, then 7.1, with a normal ECG and normal lab controls. A calm whole-blood gas
  // from the other arm an hour later read 3.7: he had kicked against a tourniquet while held, which raises potassium
  // in that arm only. The lab's list of what else it could be gives the twin (additive from another tube, filled in
  // the wrong order; its tell is a very low calcium on the same tube) and the real thing that must be ruled out.
  // A practice case with a made-up patient: a general teaching case, not medical advice, no doses or treatment.
  R.add({
    id: 'fj-cl-potassium', shop: 'clinical', grade: 6,
    title: 'A high potassium in a well baby',
    story: 'Leo, 10 months, is mending from a chest infection. His potassium read high twice today, yet he is playing on the floor. The clinic shuts at 6.',
    scene: 'A practice case, not medical advice. A family clinic at 4 pm. Leo\'s two results: potassium 6.9, then 7.1, where about 3.5 to 4.5 is normal. Both came from his right arm, a tourniquet on, two nurses holding him while he kicked. The lab says its controls are fine. A blood gas machine sits in the treatment room. The draw station got a new tube rack this week.',
    goal: { name: 'Patient', max: 10 },
    time: { step: 30, unit: 'min', start: 960 }, ticks: 8,
    words: { card: 'Visit plan', stock: 'Supplies', checks: 'Look and check' },
    lanes: [{ id: 'you', name: 'You' }, { id: 'child', name: 'Leo' }, { id: 'lab', name: 'The lab' }],
    conds: [{ id: 'hard', name: 'A hard draw' }],
    stock: [],
    steps: [
      { id: 'send', name: 'Send him to hospital', on: ['you', 'child'], dur: 1, opt: true, cost: 900, line: 'An ambulance to the children\'s ward for urgent care and heart monitoring. A night away from home.' },
      { id: 'note', name: 'Chart a calm-draw plan', on: ['you'], dur: 1, opt: true, cost: 40, line: 'A note on his chart: how the high came about, and how to draw him next time.' },
      { id: 'rack', name: 'Reset the tube order', on: ['you'], dur: 2, opt: true, cost: 60, line: 'The draw station\'s rack set back in the right order, and every nurse told why.' },
      { id: 'plan', name: 'Go over the plan', on: ['you', 'child'], dur: 1, line: 'With his parents: what the numbers meant and what happens next. The visit ends here.' }
    ],
    rules: [
      { k: 'by', a: 'plan', t: 4, loss: 2, why: 'The clinic shuts at 6 pm. A family sent home with no answer worries all night.' }
    ],
    faults: [
      { id: 'real', name: 'His body truly holds too much', k: 'cause', fix: ['send'], loss: 9,
        why: 'His potassium really is high, and that can upset the heart\'s rhythm. A normal tracing does not rule it out. Sent home, he can become very ill.' },
      { id: 'draw', name: 'The hard draw raised it', k: 'cause', when: ['hard'], tries: 2, fix: ['note'], loss: 6,
        why: 'Kicking against a tourniquet works the arm\'s muscles, and they let potassium into that arm\'s blood only. He is fine; the number is not. Unless the chart says so, the next hard draw sends him to hospital for nothing.' },
      { id: 'tube', name: 'Additive from another tube', k: 'cause', fix: ['rack'], loss: 6,
        why: 'Filled in the wrong order, a few drops from a tube whose additive holds potassium got into his potassium tube. Until the rack is fixed, the next child drawn there reads high too.' }
    ],
    cases: [['real'], ['draw'], ['tube']],
    checks: [
      { id: 'ecg', name: 'Heart tracing (ECG)', on: ['you', 'child'], dur: 1, cost: 30, line: 'Stickers on his chest for a few minutes while he sits on his mother\'s lap.',
        reads: { '': 'A normal tracing for his age: no tall, peaked waves.', real: 'A normal tracing for his age: no tall, peaked waves.', draw: 'A normal tracing for his age: no tall, peaked waves.', tube: 'A normal tracing for his age: no tall, peaked waves.' } },
      { id: 'lab', name: 'Repeat the lab potassium', on: ['child', 'lab'], dur: 2, cost: 25, again: 3, adds: ['hard'], line: 'The usual draw: tourniquet on, Leo held still by two nurses, the tube walked to the lab.',
        reads: { '': 'Potassium 4.1. The lab\'s controls are fine.', real: 'Potassium 7.0. The lab\'s controls are fine.', draw: 'Potassium 7.0. The lab\'s controls are fine.', tube: 'Potassium 7.0. The lab\'s controls are fine.' } },
      { id: 'gas', name: 'Blood gas, calm, other arm', on: ['you', 'child'], dur: 1, cost: 40, line: 'A quick sample from his left arm while he feeds, no tourniquet, run on the gas machine in the room.',
        reads: { '': 'Potassium 3.8 on the gas machine.', real: 'Potassium 7.0 on the gas machine.' } },
      { id: 'calc', name: 'Ask the lab for calcium', on: ['lab'], dur: 1, cost: 15, line: 'Calcium measured on the tube left over from the second draw.',
        reads: { '': 'Calcium normal for his age.', tube: 'Calcium so low it would not fit a baby playing on the floor.' } }
    ],
    how: ['When a number does not fit the patient', 'A lab number describes the tube, not always the child. A hard draw, a tourniquet left on, or a few drops from the wrong tube can push potassium up in the sample alone. Two high results from the same kind of draw prove no more than one. Ask whether the number fits the patient, then test the same thing a different way, and look for what else the tube would show if it were spoiled.']
  });

  // Master class. Real case (docs/research/master-class/precision.md, case C2, frontiersin.org fcvm.2022.839853): an
  // irregular heart rhythm that comes and goes was missed by 67 hours of ward monitoring and a 7-day recorder, and
  // caught within days by a monitor that stayed on. The real patient was found after a stroke; that is left out here,
  // since this shop keeps away from anything frightening. The notes' wider point is kept: a clean tracing only covers
  // the minutes it watched. The twin is general teaching: an overactive thyroid can drive the very same rhythm, so a
  // thyroid test goes with it. Single early beats with a pause are the common harmless cause of a flutter.
  // A practice case with a made-up patient: no doses, no treatment advice.
  R.add({
    id: 'fj-cl-flutter', shop: 'clinical', grade: 6,
    title: 'A flutter that hides from the clinic',
    story: 'Mr. Abel, 63, wakes some nights with a flutter in his chest. By breakfast it is gone. Two clinics have found nothing, and he has begun to think he imagines it.',
    scene: 'A practice case, not medical advice. He feels well today and walked here. Both clinics before you took a heart tracing in the daytime, and both tracings were clean. The flutter comes perhaps one night in two, and he cannot say how long it lasts because he falls asleep again. He has lost a few pounds this year and is pleased about it. He drinks two coffees a day. He sees his daughter at the end of week 5 and would like an answer by then.',
    goal: { name: 'Patient', max: 10 },
    time: { unit: 'week' }, ticks: 9,
    words: { card: 'Visit plan', stock: 'Supplies', checks: 'Look and check' },
    lanes: [{ id: 'you', name: 'You' }, { id: 'him', name: 'Mr. Abel' }, { id: 'lab', name: 'The lab' }],
    conds: [{ id: 'night', name: 'Asleep at night' }],
    stock: [],
    steps: [
      { id: 'heart', name: 'Send him to the heart clinic', on: ['you'], dur: 2, opt: true, cost: 420, line: 'A referral with your notes: a longer look at his rhythm and a plan for it.' },
      { id: 'gland', name: 'Send him to the gland clinic', on: ['you'], dur: 2, opt: true, cost: 380, line: 'A referral with your notes: specialists in the thyroid and other glands.' },
      { id: 'calm', name: 'Show him why it is harmless', on: ['you'], dur: 2, opt: true, cost: 120, line: 'Two visits a week apart: what his heart does at night, his own worries about it, and what would be worth a call.' },
      { id: 'talk', name: 'Go over the answer', on: ['you', 'him'], dur: 1, line: 'What it was and what happens next. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'talk', t: 5, loss: 2, why: 'He has lain awake over this for months. Every further week without an answer is one more.' }
    ],
    faults: [
      { id: 'rhythm', name: 'An uneven rhythm, some nights only', k: 'cause', when: ['night'], tries: 2, fix: ['heart'], loss: 8,
        why: 'The upper part of his heart loses its beat for an hour, then finds it again. It does not show on a daytime tracing. It is common and it can be looked after, but only by someone who knows it is there.' },
      { id: 'thyroid', name: 'An overactive gland driving the heart', k: 'cause', fix: ['gland'], loss: 8,
        why: 'His thyroid makes too much hormone, and that drives the heart into the same uneven rhythm. It explains the lost pounds too. Looking after the rhythm alone leaves the cause running.' },
      { id: 'beats', name: 'Extra beats that do no harm', k: 'cause', when: ['night'], tries: 2, fix: ['calm'], loss: 5,
        why: 'Single early beats are common in healthy hearts and are felt most when lying still. They need no clinic, but he needs to hear that plainly. Left without it, he goes on lying awake and asks for the same tests again.' }
    ],
    cases: [['rhythm'], ['thyroid'], ['beats']],
    checks: [
      { id: 'tracing', name: 'Heart tracing in the clinic', on: ['you', 'him'], dur: 1, cost: 30, line: 'Ten seconds of his heart, in the daytime, with him wide awake.',
        reads: { '': 'Even beats, each one like the last.', thyroid: 'Even beats, each one like the last.' } },
      { id: 'night', name: 'Monitor for one night', on: ['him'], dur: 1, cost: 60, again: 3, adds: ['night'], line: 'A small recorder worn to bed for one night, then sent back and read.',
        reads: { '': 'Even beats from bedtime to breakfast.', rhythm: 'Fast, uneven beats from 2:10 to 2:50, then even again.', thyroid: 'Fast, uneven beats from 2:10 to 2:50, then even again.', beats: 'Now and then one beat comes early, then a pause, then even again.' } },
      { id: 'patch', name: 'Monitor patch for two weeks', on: ['him'], dur: 3, cost: 240, watch: true, adds: ['night'], line: 'A patch on his chest day and night for two weeks, and a week to read it.',
        reads: { '': 'Even beats for the whole two weeks.', rhythm: 'Fast, uneven beats on five of the nights, even in between.', thyroid: 'Fast, uneven beats on five of the nights, even in between.', beats: 'Single early beats on most nights, each with a pause after it.' } },
      { id: 'blood', name: 'Thyroid blood test', on: ['lab'], dur: 1, cost: 45, line: 'One tube, two numbers: the hormone, and the message from the brain that asks for it.',
        reads: { '': 'Hormone 1.2 and message 1.8, both mid-range on the lab sheet.', thyroid: 'Hormone 3.9, twice the top of the lab range. Message too small to count.' } }
    ],
    how: ['A clean tracing covers only its own ten seconds', 'Some heart rhythms come and go. A daytime tracing is true and answers a different question: how is the heart right now? The test has to run while the trouble runs, which here means at night, and one quiet night may only mean it was a quiet night. Then comes the second trap. A rhythm found is not yet a cause found, because an overactive thyroid can drive the very same rhythm. A blood test splits the two.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
