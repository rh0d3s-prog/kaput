/* Signal set: Hard histories, the Clinical diagnosis shop's second set (grades 3 and 4). Made-up patients for practice,
   not medical advice: no doses, no treatment, nothing frightening. In each one the first answer fits most of the story
   and one free reading does not. Each job is { id, skin, says, rig, herring?, scene, move, grade, questions, how }, as
   in src/sigpacks/a-clinic.js. test/test-hard-sets.js checks the set; its pars are in test/fixtures/hard/clinical.json.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var PRACTICE = 'This is a made-up practice case, not medical advice.';
  var HARDER = ' A harder test to get: it costs one more.';
  function job(id, grade, move, says, scene, rig, questions, how, more) {
    rig.skin = 'clinic'; rig.questions = questions.length;
    var j = { id: id, skin: 'clinic', says: says, rig: rig, scene: scene + ' ' + PRACTICE, move: move, grade: grade,
      questions: questions.map(function (x) { return { q: x[0], a: x[1] }; }), how: { h: how[0], b: how[1] } };
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-clinical', shop: 'clinical', area: 'Field calls', title: 'Hard histories', blurb: 'Made-up patients for practice, not advice. The first answer fits, and something does not.', jobs: [

    // 1. Two cuffs on one man: the home one clears his heart and arteries, so the extra comes from how the clinic measures.
    job('hcl-cuff', 3, 'compare', [['Clinic reading', 'steady'], ['Home reading', 'steady'], ['Urine', 'steady']],
      'A family practice on a Thursday afternoon. A man of 52 coaches the wrestling team at the local school and still lifts with them. He brought two weeks of numbers from the monitor he bought for home, taken at his kitchen table. Today he drove over from practice, and the assistant took his pressure while he told her about the season.',
      { title: 'Two pressures, one man',
        story: 'The clinic reading runs well over my home reading, every single visit. My urine test was fine. My wife says I get worked up in the waiting room.',
        parts: [p('supply', 0, 2, 'Heart'), p('wire', 1, 2, 'Arteries', [0]), p('wire', 2, 0, 'Home cuff', [1]), p('meter', 3, 0, 'Home reading', [2]),
          p('wire', 2, 4, 'Kidney filters', [1]), p('load', 3, 4, 'Urine', [4]),
          p('wire', 2, 2, 'Worry', [1]), p('wire', 3, 2, 'Posture', [6]), p('wire', 4, 2, 'Arm height', [7]), p('wire', 5, 2, 'Clinic cuff', [8]), p('wire', 6, 2, 'Clinic dial', [9]),
          p('meter', 7, 2, 'Clinic reading', [10])],
        modules: [], fault: [9, 'high'], modes2: 1,
        manual: {
          system: 'The heart pushes blood into the arteries, and that pressure is what both monitors try to read. At home he sits at a table and his own monitor squeezes his arm. At the clinic the same pressure passes through more steps: how he feels that day, how he sits, where his arm rests, the band around his arm, and the dial. The kidneys work on the same pressure, and a urine test shows how they are doing.',
          modules: {},
          parts: { 0: 'Heart: pumps the blood.', 1: 'Arteries: carry the pressure to the arms and the kidneys.', 2: 'Home cuff: the band of his own monitor, bought to fit him.',
            3: 'Home reading: two weeks of numbers from the kitchen table.', 4: 'Kidney filters: the filters in the kidneys, which work on the same pressure.', 5: 'Urine: the urine test from this morning.',
            6: 'Worry: how he feels on the day. A quiet five minutes alone tests it.', 7: 'Posture: his back, his legs and his feet while he is measured.', 8: 'Arm height: where his arm rests, next to the level of his heart.',
            9: 'Clinic cuff: the band on the hook by the exam table, used on every adult who comes in.', 10: 'Clinic dial: the gauge the assistant reads.', 11: 'Clinic reading: the number in his chart.' },
          notes: ['Tip: when two ways of measuring one thing disagree, and one of them reads right, look only at the steps that belong to the other.',
            'Symptom: the clinic number is higher at every visit. Causes: the steps between his arteries and the chart.'] } },
      [['Do you sit still before they take it?', 'They sit me down for a few minutes first. I do like to talk.'], ['Does it happen with every nurse?', 'Every one. It is always that same room, though.']],
      ['What a blood pressure cuff really measures',
        'A cuff does not read the pressure in an artery directly. It squeezes the arm until the blood stops, then lets go, and the number is the squeeze it took. If the band is too small for the arm, part of the squeeze is wasted, and it takes more to do the same job. The number comes out too high.\n\n' +
        'His home numbers and his kidneys were fine, so his heart and arteries were ruled out. Being nervous is a real cause, and so are crossed legs, talking and an arm that hangs down. Here the extra first showed at the cuff: one standard band for every adult, on a man with a lifter\'s arms.\n\n' +
        'Clinics keep several sizes for this reason, and measure around the arm to choose one. A number that does not fit the patient is worth taking again a different way.'],
      { herring: 'Worry' }),

    // 2. A refill, and everything runs fast: the box on the kitchen shelf is closed until someone opens it and counts.
    job('hcl-refill', 3, 'ports', [['Pulse', 'steady'], ['Warmth', 'steady'], ['Skin', 'steady']],
      'A family practice on a Monday. A woman of 70 has taken a daily thyroid pill for eleven years without trouble. Last month her pharmacy changed hands, and the refill came in a new bottle with a new label. Her daughter visits on Sundays and sets out the week. The weekly box is in her handbag, half used.',
      { title: 'Racing since the refill',
        story: 'Since the refill my pulse races and I cannot stand the warmth, even with the windows open. My skin is fine. The new tablets must be stronger.',
        parts: [p('supply', 0, 2, 'Prescription'), p('wire', 1, 2, 'Tablets', [0]), p('wire', 2, 2, 'Box filling', [1]), p('wire', 3, 2, 'Morning slot', [2]),
          p('wire', 4, 2, 'Absorption', [3]), p('wire', 5, 2, 'Thyroid level', [4]), p('wire', 6, 2, 'Metabolism', [5]), p('meter', 7, 1, 'Pulse', [6]), p('load', 7, 3, 'Warmth', [6]),
          p('supply', 0, 4, 'Diet'), p('wire', 1, 4, 'Gut', [9]), p('load', 2, 4, 'Skin', [10])],
        modules: [{ id: 'box', name: 'Pill box', line: 'The weekly box in her handbag. What she takes from it each morning can be asked; open it to count what went in.', parts: [2, 3] }],
        fault: [2, 'high'], modes2: 1,
        manual: {
          system: 'Her own thyroid makes almost nothing, so a daily pill does its work. The prescription says how much, the pharmacy fills a bottle, and the bottle goes into a weekly box with a slot for each morning. The gut takes the pill up, and the level in her blood sets the pace of metabolism. Pulse and warmth both follow that pace. Diet and gut feed the skin on their own path.',
          modules: { box: 'Pill box: how the week is set out, and the slot she empties each morning. What leaves the box can be checked from outside.' },
          parts: { 0: 'Prescription: what the prescriber wrote, the same for years.', 1: 'Tablets: what is in the new bottle. The pharmacy can check them against the label.',
            2: 'Box filling: setting out the week on Sundays, from the shelf in the kitchen.', 3: 'Morning slot: what she takes with her tea.', 4: 'Absorption: the gut taking the pill up.',
            5: 'Thyroid level: the hormone in her blood, from a lab test.', 6: 'Metabolism: how fast the body runs.', 7: 'Pulse: beats in a minute, at rest.', 8: 'Warmth: how hot or cold she feels.',
            9: 'Diet: what she eats.', 10: 'Gut: digests her meals.', 11: 'Skin: how soft and moist it is.' },
          notes: ['Tip: what is written, what is in the bottle and what is swallowed are three different things. Check what leaves the box before you change what is written.',
            'Symptom: everything running too fast. Causes: anything from the prescription to the metabolism.'] } },
      [['Did anything change besides the bottle?', 'No. The same pill, they told me, only the name on the label is different.'], ['Who sets out your pills?', 'My daughter, every Sunday, from the shelf in the kitchen. She is very careful and she never throws anything away.']],
      ['Why clinics ask to see the bottles',
        'One medicine can carry several names: the maker\'s brand name and one or more generic names. When a pharmacy switches makers, the new bottle can look like a new medicine. If the old bottle is still on the shelf, a careful person may set out both.\n\n' +
        'Pulse and warmth shared everything from the prescription to the metabolism, and her skin shared none of it. What left the weekly box was already too much, while the tablets matched their label. Opening the box showed two pills in each slot, one from each bottle, and both were the same medicine.\n\n' +
        'This is why clinics ask people to bring in every bottle, and why a pharmacist checks the names against each other. The prescriber decides what happens next, and the old bottle leaves the shelf.'],
      { herring: 'Tablets' }),

    // 3. Roll one way and the room turns, roll the other and it does not: the side that brings it on holds the cause.
    job('hcl-spin', 3, 'flip', [['Room', 'flickering'], ['Blood pressure', 'steady']],
      'A walk-in clinic on a Saturday morning. A woman of 61 grabbed the nightstand when she turned over at dawn, and it has happened each morning since Tuesday. It lasts half a minute, then she feels nearly normal. She has skipped breakfast to be here. She is lying on her right side on the exam table now, eyes open, and it has just started again. Her hearing is the same as ever.',
      { title: 'It starts when she rolls over',
        story: 'When I roll over in bed the room jumps and turns, then it stops. They say my blood pressure is fine, but I hardly drank a thing this week, so it must be that.',
        parts: [p('supply', 0, 1, 'Head motion'), p('wire', 1, 0, 'Left loops', [0]), p('wire', 2, 0, 'Left nerve', [1]), p('wire', 1, 2, 'Right loops', [0]), p('wire', 2, 2, 'Right nerve', [3]),
          p('supply', 1, 3, 'Exam table'), p('switch', 2, 3, 'Right side', [5], { on: 1 }), p('sel', 3, 1, 'Balance center', [2, 4, 6]), p('wire', 4, 1, 'Eye muscles', [7]), p('load', 5, 1, 'Room', [8]),
          p('supply', 0, 5, 'Fluids'), p('wire', 1, 5, 'Blood volume', [10]), p('meter', 2, 5, 'Blood pressure', [11])],
        modules: [], fault: [3, 'gappy'],
        manual: {
          system: 'Deep in each ear sit three tiny loops filled with fluid, which tell the brain how the head is turning. Lying on one side works the loops of that ear the hardest. Each ear sends its report along its own nerve. The balance center goes by the ear that is down, and steers the eyes so that the room seems to hold still. Fluids keep up the blood pressure on a separate path.',
          modules: {},
          parts: { 0: 'Head motion: the head turning as she rolls over.', 1: 'Left loops: the fluid loops deep in the left ear.', 2: 'Left nerve: the balance nerve from the left ear.',
            3: 'Right loops: the fluid loops deep in the right ear.', 4: 'Right nerve: the balance nerve from the right ear.', 5: 'Exam table: where she lies, on one side or the other.',
            6: 'Right side: she is lying on it now. Turn this off to roll her onto her left side.', 7: 'Balance center: the part of the brain that goes by the ear that is down.', 8: 'Eye muscles: steer the eyes to match the report.', 9: 'Room: whether the room seems to hold still.',
            10: 'Fluids: what she drinks.', 11: 'Blood volume: the fluid in her blood vessels.', 12: 'Blood pressure: taken lying down and again standing.' },
          notes: ['Tip: if a position brings the trouble on, try the opposite one. If one of them is quiet, whatever both positions share is fine.',
            'Symptom: the room turns for half a minute after rolling over. Causes: either ear, its nerve, or what the two share.'] } },
      [['How long does each spell last?', 'Half a minute, maybe less. If I lie still it stops.'], ['Any change in your hearing?', 'None. No ringing either.']],
      ['Crystals in the wrong place',
        'The inner ear holds tiny crystals that help sense gravity. With age or after a bump, a few can come free and drift into one of the fluid loops. When the head rolls that way they slide, push the fluid, and tell the brain the head is spinning. They settle in under a minute, so the spinning stops. The name is benign positional vertigo, and it is common.\n\n' +
        'The pressure reading ruled out the fluids she blamed. On her left side the room held still, which ruled out the balance center, the eyes and everything else the two sides share. That left the right ear, and the trace of her eye movements showed the gaps starting at the loops, before the nerve.\n\n' +
        'A clinician tests each side in turn while watching the eyes, and can often move the crystals back with a set of slow head turns.'],
      { herring: 'Fluids' }),

    // 4. Potassium pills that never hold: the mineral that keeps potassium in is on the other input, and the usual panel skips it.
    job('hcl-cramps', 4, 'upstream', [['Legs', 'dim'], ['Grip', 'dim'], ['Appetite', 'steady']],
      'A family practice in early spring. A man of 66 has had leg cramps since the fall. His potassium test came back low, so he was given potassium and the number rose. Six weeks later it was low again, and the same thing happened after the second bottle. He has taken an acid pill for heartburn every day for nine years. He eats a banana with breakfast.',
      { title: 'The low that keeps coming back',
        story: 'My legs cramp at night and my grip is poor. Twice they topped up my potassium, and twice it fell again. My appetite is fine. Maybe I need more potassium.',
        parts: [p('supply', 0, 2, 'Diet'), p('load', 1, 1, 'Appetite', [0]), p('wire', 2, 2, 'Potassium taken', [0]), p('wire', 1, 4, 'Food magnesium', [0]), p('wire', 2, 4, 'Gut uptake', [3]), p('wire', 3, 4, 'Magnesium', [4], { b: 1 }),
          p('and', 4, 3, 'Kidney balance', [2, 5]), p('wire', 5, 3, 'Potassium', [6]), p('wire', 6, 3, 'Body salts', [7]), p('load', 7, 2, 'Legs', [8]), p('load', 7, 4, 'Grip', [8])],
        modules: [], fault: [4, 'weak'], kills: [{ p: 7 }],
        manual: {
          system: 'Food brings in potassium and magnesium, two minerals the muscles run on. Potassium goes in easily. Magnesium has to be drawn in through the wall of the gut, which takes stomach acid and time. The kidneys decide how much potassium stays in the blood, and they can only hold on to it while there is magnesium around. Muscles that run on both show it in the legs and in the hands.',
          modules: {},
          parts: { 0: 'Diet: meals through the day, with a banana at breakfast.', 1: 'Appetite: how his meals go down.', 2: 'Potassium taken: potassium from food and from the bottle.',
            3: 'Food magnesium: the magnesium in his meals, from greens, beans and nuts.',
            4: 'Gut uptake: the wall of the gut, drawing magnesium in from food.', 5: 'Magnesium: the magnesium in his body. It is not on the usual blood panel, so it has to be asked for.' + HARDER,
            6: 'Kidney balance: the kidneys keeping potassium in, which takes potassium and magnesium together.', 7: 'Potassium: the potassium in his blood.',
            8: 'Body salts: the minerals that reach the muscles.', 9: 'Legs: how his legs feel at night.', 10: 'Grip: how firmly he can squeeze a hand.' },
          notes: ['Tip: when the same top-up has worked and worn off twice, it did not reach the cause. Look for what lets it go.',
            'Symptom: cramps and a poor grip, appetite fine. Causes: anything that brings in, keeps or carries the minerals.'] } },
      [['Which pills do you take every day?', 'The one for heartburn, nine years now, and the potassium when they give it to me.'], ['Any stomach upset or water pills?', 'No water pills. My stomach has been good since the heartburn pill.']],
      ['Why some potassium will not stay',
        'The kidneys are always choosing how much potassium to keep. Magnesium works like the stopper in the drain: when it is low, potassium slips out in the urine almost as fast as it comes in. Topping up the potassium lifts the number for a few weeks, and then it falls again.\n\n' +
        'He was taking in plenty of potassium. What he lacked was magnesium, and it was already low as it came through the gut wall. Years of some acid-lowering pills can do that in some people. A standard panel lists potassium and leaves magnesium out, so nobody had seen it.\n\n' +
        'Clinicians check magnesium when potassium keeps falling, and go over every pill with the patient. Nobody stops a regular medicine without talking to the prescriber.'],
      { herring: 'Potassium' }),

    // 5. The three-month average is right and the days are not: an average smooths away what she feels.
    job('hcl-swings', 4, 'shape', [['Home meter', 'flickering'], ['Focus', 'flickering'], ['Long record', 'steady']],
      'A diabetes clinic on a Wednesday. A woman of 44 has used the same insulin pen for twelve years and knows her meals by heart. Since winter her days have gone up and down for no reason she can find. Her plan has been changed twice and nothing settled. The lab number that covers the last three months came back right on target, so the last visit ended early. She travels for work and does everything the same way in every hotel.',
      { title: 'Right on average',
        story: 'My home meter is all over the place and my focus goes with it. The long record from the lab looks perfect, so they say I am doing fine. I must be eating wrong.',
        parts: [p('supply', 0, 1, 'Insulin pen'), p('wire', 1, 1, 'Injection spot', [0]), p('wire', 2, 1, 'Insulin level', [1]),
          p('supply', 0, 3, 'Meals'), p('wire', 1, 3, 'Digestion', [3]), p('wire', 2, 3, 'Liver', [4]), p('and', 3, 2, 'Sugar balance', [2, 5]), p('wire', 4, 2, 'Blood sugar', [6]),
          p('filter', 5, 1, 'Three months', [7]), p('meter', 6, 1, 'Long record', [8]), p('meter', 5, 2, 'Home meter', [7]), p('wire', 5, 3, 'Brain fuel', [7]), p('load', 6, 3, 'Focus', [11])],
        modules: [], fault: [1, 'noisy'],
        manual: {
          system: 'Meals are digested into sugar, and the liver evens out what reaches the blood. Insulin from the pen goes in under the skin and seeps into the blood from there. A steady day needs both sides to arrive on time, so the sugar balance is only as good as the worse of the two. The home meter shows the blood sugar at that moment. The lab number covers about three months at once, so it shows the average and not the days themselves.',
          modules: {},
          parts: { 0: 'Insulin pen: the pen and the insulin in it.', 1: 'Injection spot: the skin of her stomach, where the insulin goes in and seeps on.', 2: 'Insulin level: the insulin in her blood.',
            3: 'Meals: what she eats and when.', 4: 'Digestion: the gut breaking meals down into sugar.', 5: 'Liver: stores sugar after a meal and lets it out later.',
            6: 'Sugar balance: insulin and sugar meeting in the blood.', 7: 'Blood sugar: the sugar in her blood.', 8: 'Three months: how the lab number is made, one figure for about three months.',
            9: 'Long record: the lab number.', 10: 'Home meter: finger stick readings through the day.', 11: 'Brain fuel: the sugar reaching the brain.', 12: 'Focus: how clearly she thinks.' },
          notes: ['Tip: an average can be right while every day behind it is wrong. Watch each point over time, not once.',
            'Symptom: readings all over the place, the long record fine. Causes: the insulin side or the food side.'] } },
      [['Has anything changed in how you do it?', 'Nothing. Same pen, same side of my stomach, every time. It does not even sting there anymore.'], ['Do the swings follow your meals?', 'I wrote it all down for a month. The same supper gives me three different mornings.']],
      ['What an average hides',
        'The lab number called A1c reflects blood sugar over about three months. Highs and lows that cancel out give a fine number, so a good A1c does not say the days were good. The home meter was telling the truth, and so was the lab. They answered different questions.\n\n' +
        'Watched over time, her meals and her digestion were even. The insulin side was not, and the swings began where it goes in. Years of injections in one place can leave a firm, fatty lump under the skin. It hurts less there, so people keep using it, but insulin seeps out of it fast one day and slowly the next.\n\n' +
        'Nurses look at and feel the skin for lumps and teach moving to a new place each time. Her care team plans that change with her, since insulin works differently in healthy skin.'],
      { herring: 'Meals' }),

    // 6. One nerve serves the shoulder and three organs under the ribs: what aches may be a neighbor of what is wrong.
    job('hcl-shoulder', 4, 'neighbor', [['Shoulder', 'dim'], ['Upper back', 'dim'], ['Left hand', 'steady'], ['Digestion', 'steady'], ['Breathing', 'steady']],
      'A family practice on a Friday. A woman of 48, a school cook, has had an ache at the top of her right shoulder for two months. She can lift it, turn it and reach behind her back without making it any worse, which puzzled the last clinic. An injection into the joint did nothing. Some evenings it is bad for an hour or two, and then it is gone. She has not been sick otherwise.',
      { title: 'A shoulder that moves fine',
        story: 'My right shoulder and upper back ache some evenings. My left hand, my breathing and my digestion are all fine. It is all that lifting at work.',
        parts: [p('supply', 0, 2, 'Spinal cord'), p('load', 1, 1, 'Left hand', [0]), p('wire', 1, 2, 'Neck nerve', [0]), p('wire', 2, 2, 'Shared nerve', [2]),
          p('wire', 3, 0, 'Shoulder joint', [3]), p('load', 4, 0, 'Shoulder', [4]), p('wire', 3, 1, 'Back muscles', [3]), p('load', 4, 1, 'Upper back', [6]),
          p('wire', 3, 3, 'Lung base', [3], { b: 1 }), p('wire', 3, 4, 'Liver capsule', [3], { b: 1 }), p('wire', 3, 5, 'Gallbladder', [3], { b: 1 }),
          p('supply', 3, 2, 'Left lung'), p('or', 4, 3, 'Both lungs', [11, 8]), p('load', 5, 3, 'Breathing', [12]), p('or', 4, 4, 'Bile flow', [9, 10]), p('supply', 4, 5, 'Stomach'), p('or', 5, 4, 'Whole gut', [14, 15]), p('load', 6, 4, 'Digestion', [16])],
        modules: [], fault: [10, 'short'],
        manual: {
          system: 'The nerves that serve the top of the right shoulder leave the neck together with the nerve to the muscle under the lungs. So the shoulder, the upper back and the organs that touch that muscle report along one shared line. The brain cannot always tell who on that line is calling. The left lung covers for the right, and the stomach gets most meals down with whatever bile arrives, so breathing and digestion can feel normal while one organ is in trouble.',
          modules: {},
          parts: { 0: 'Spinal cord: where the nerves to both sides begin.', 1: 'Left hand: how the left hand feels.', 2: 'Neck nerve: where the nerve leaves the spine on the right.', 3: 'Shared nerve: the line that serves the shoulder, the back and the organs under the ribs.',
            4: 'Shoulder joint: the ball and socket and the tendons over it.', 5: 'Shoulder: how the top of the right shoulder feels.', 6: 'Back muscles: the muscles between the shoulder blades.', 7: 'Upper back: how it feels between the shoulder blades.',
            8: 'Lung base: the bottom of the right lung.' + HARDER, 9: 'Liver capsule: the skin around the liver, which makes bile all day.' + HARDER, 10: 'Gallbladder: stores bile and squeezes it out after a rich meal.' + HARDER,
            11: 'Left lung: the other lung.', 12: 'Both lungs: the air the two lungs move. Either one can carry her at rest.', 13: 'Breathing: how easily she breathes.',
            14: 'Bile flow: the bile that reaches the gut, from either source.', 15: 'Stomach: the stomach and its acid.',
            16: 'Whole gut: the stomach and the bile working on a meal. Either can manage a plain one.', 17: 'Digestion: how her meals sit.' },
          notes: ['Tip: when several things on one line ache together and each of them moves and works, the trouble may sit with a quiet neighbor on the same line.',
            'Symptom: shoulder and upper back ache together, the joint moves freely. Causes: the nerve, or anything else that reports along it.'] } },
      [['When is it at its worst?', 'In the evening, an hour or so after supper. Fridays mostly. We do fried fish.'], ['Does lifting bring it on?', 'That is the strange part. Not while I lift.']],
      ['Why a gallbladder can hurt in the shoulder',
        'Pain is located by nerve, not by place. The nerve to the diaphragm starts in the neck, next to the nerves for the top of the shoulder. When something under the right ribs irritates it, the brain often reads the message as shoulder pain. Doctors call it referred pain.\n\n' +
        'The shoulder moved freely, which did not fit a worn joint, and the fine left hand ruled out the spinal cord. The nerve itself read low because something on it was pulling it down. The lung and the liver tested normal. The gallbladder, with a stone at its outlet, passed nothing on. Digestion felt normal because the liver still sends bile straight to the gut.\n\n' +
        'An ultrasound shows the stones. Ache after rich meals that comes and goes is the usual story. Fever, yellow skin or pain that will not let up needs care the same day.'],
      { herring: 'Shoulder joint' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
