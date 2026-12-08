/* Full jobs: Clinical diagnosis (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on the patient.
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
      { id: 'damp', name: 'The dipsticks had taken on damp', k: 'bad', stock: 'strips', loss: 3, why: 'A bottle left uncapped by the sink soaks up moisture, and the pads change color on their own. The strip showed an infection he did not have.' },
      { id: 'slow', name: 'The analyzer ran its calibration first', k: 'slow', lane: 'lab', add: 2, why: 'After a service the analyzer runs its calibration before the first sample of the day, so his panel came out twenty minutes later.' }
    ],
    checks: [
      { id: 'bottle', name: 'Read the dipstick bottle', dur: 0, cost: 0, line: 'The date and the cap.', reads: { '': 'In date, the cap on tight.', damp: 'In date, the cap on tight.' } },
      { id: 'control', name: 'Dip a control strip', on: ['ma'], dur: 1, cost: 0, line: 'A strip in the clinic\'s control solution, read against the chart.', reads: { '': 'Every pad matches the control chart.', damp: 'Two pads read positive in a negative control.' } },
      { id: 'queue', name: 'Ask the lab about the queue', on: [], dur: 1, cost: 0, line: 'A message to the lab bench; they answer when they can.', reads: { '': 'Your sample goes on next.', slow: 'The analyzer is running its morning calibration first.' } }
    ],
    how: ['Timing a lab visit', 'A clinic visit is planned around the slowest thing: the analyzer. The fasting draw goes first so the patient can eat; the exam fills the time while the blood runs, and ends as the results come back, so nobody waits in the room. Point-of-care strips need care too: they spoil in damp air, and a control strip, not the date on the bottle, shows whether they still read true.']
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
})(typeof window !== 'undefined' ? window : globalThis);
