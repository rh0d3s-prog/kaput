/* Signal set: Clinic cases (docs/plan-shops.md rank 9, Wave B; design sheet docs/shops/clinical.md). Made-up patients
   for practice, not medical advice. A patient is drawn as a chain of body systems on the clinic skin: the signal is how
   well each part is doing its job. Signs and vital signs are the free readings; lab tests, exams and monitor traces
   are the paid tests. Easiest first. Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade,
   questions?, how }, as in src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee to 4 Senior), to be
   checked against real players. how is the how-it-works card shown in the Field manual after the job is solved.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var PRACTICE = 'This is a made-up practice case, not medical advice.';
  var SCENES = {
    'cl-thirst': 'A walk-in clinic on a hot Saturday in July. A man in his fifties sits on the exam table, still in his gardening clothes and a little flushed. He spent the afternoon mowing, weeding and hauling mulch, and the dizziness started when he got up from a lawn chair. ' + PRACTICE,
    'cl-ear': 'A family practice on a weekday afternoon. A woman in her thirties had a head cold last week, and since then the right side sounds as if she is underwater. She feels a little unsteady when she turns her head quickly, though she has not fallen. Ear drops from the drugstore changed nothing. ' + PRACTICE,
    'cl-thyroid': 'A family practice in late fall. A woman in her forties keeps her sweater on in the warm exam room. Over the past year she has gained a few pounds without eating more, her skin has turned dry, and her hair feels coarse. She drinks four cups of coffee a day and says it keeps her going. ' + PRACTICE,
    'cl-throat': 'An urgent care clinic in February, with a full waiting room. A college student has had a sore throat for three days, after a week of sniffles and a cough. Her roommate had strep last month, and she is sure she has it too. She has no rash and is drinking fine. ' + PRACTICE,
    'cl-iron': 'A family practice on a Monday morning. A woman in her late twenties says she has been worn out for two months and now gets winded on one flight of stairs. She runs three days a week and eats well, mostly chicken, beans and vegetables. She has not had a cold or a fever. ' + PRACTICE,
    'cl-b12': 'A family practice on a Thursday. A man in his sixties says his feet have felt like pins and needles for a few months, and he tires easily on his walks. He does not have diabetes, and his blood sugar was normal at his last checkup. He takes no pills apart from a daily vitamin D. ' + PRACTICE,
    'cl-uti': 'A walk-in clinic on a Tuesday evening. A woman in her thirties has needed to pee every half hour since yesterday, only a little each time, and it stings. She has no fever and no pain in her back or sides. A friend told her kidney trouble starts this way, and she is worried. ' + PRACTICE,
    'cl-sugar': 'A family practice on a Wednesday. A man in his late fifties has had type 2 diabetes for years. Since spring he has lost fifteen pounds by walking every day and eating smaller meals. Now he gets shaky and foggy most days around eleven, and his home meter has read low twice during those spells. ' + PRACTICE,
    'cl-allergy': 'A family practice in early spring. A man in his forties has had itchy red patches on his arms, chest and back for ten days, flaring up, easing for a day or two, then flaring again. He switched to a new laundry soap two weeks ago because it was on sale. He has no trouble breathing and no swelling of the lips or tongue. ' + PRACTICE,
    'cl-sleep': 'A family practice on a Friday morning. A man in his fifties says he sleeps eight hours but wakes up unrefreshed, with a dry mouth and a dull headache. He has nodded off at his desk twice this month. His wife has moved to the guest room because of his snoring. ' + PRACTICE,
    'cl-nerve': 'A family practice on a Tuesday. A woman in her forties, an office manager, has had tingling in her right thumb and index finger for a month, coming and going through the day. She carries a heavy bag on her right shoulder and leans on her elbows at her desk. She bought a wrist brace online, and it has not helped. ' + PRACTICE,
    'cl-physical': 'A family practice on a quiet Monday. A man in his thirties wants a checkup before a week of hiking in the mountains with friends. He ran track in college and now hikes a few weekends a year. He has a half hour slot before the next patient. ' + PRACTICE
  };
  var MOVES = { 'cl-thirst': 'free', 'cl-ear': 'compare', 'cl-thyroid': 'hidden', 'cl-throat': 'guess', 'cl-iron': 'walk', 'cl-b12': 'twoneeds',
    'cl-uti': 'ports', 'cl-sugar': 'upstream', 'cl-allergy': 'flip', 'cl-sleep': 'shape', 'cl-nerve': 'split', 'cl-physical': 'every' };
  var GRADES = { 'cl-thirst': 1, 'cl-ear': 2, 'cl-thyroid': 2, 'cl-throat': 2, 'cl-iron': 2, 'cl-b12': 3, 'cl-uti': 3, 'cl-sugar': 3, 'cl-allergy': 3,
    'cl-sleep': 4, 'cl-nerve': 4, 'cl-physical': 4 };
  // The history: questions the patient can be asked, and what they answer.
  var QUESTIONS = {
    'cl-thirst': [['How did you spend the day?', 'Mowing, weeding and hauling mulch from noon until five. I never stopped for a break.'], ['Any vomiting or loose stools?', 'No. My stomach feels fine.']],
    'cl-ear': [['Any ear pain or fever?', 'A dull ache on the right, and no fever now.'], ['Does the room spin?', 'No. I just feel a bit off when I turn quickly.']],
    'cl-thyroid': [['How is your energy without coffee?', 'On weekends, when I skip it, I can barely get off the couch.'], ['Does anyone in the family have something like this?', 'My mother took a small pill every morning for years. I never asked what for.']],
    'cl-throat': [['Any fever?', 'A little warm the first night, nothing since.'], ['Any heartburn or a sour taste?', 'Now and then after a late pizza. No more than usual.']],
    'cl-iron': [['How are your periods?', 'Heavier than they used to be, for about a year.'], ['Any chest pain or cough?', 'No. Only the breathlessness on the stairs.']],
    'cl-b12': [['Does anyone in your family have something like this?', 'My mother needed a shot of something once a month. I never asked what.'], ['How are your balance and memory?', 'A little unsteady in the dark. My memory is fine.']],
    'cl-uti': [['Any fever, chills or back pain?', 'None at all.'], ['Have you had this before?', 'Once, years ago. It cleared with a few days of pills.']],
    'cl-sugar': [['When did the spells start?', 'A few weeks after I started walking every day.'], ['Has your pill changed?', 'No. Same pill, same dose, for three years.']],
    'cl-allergy': [['Did anything change in the last month?', 'Only the laundry soap. Oh, and I had shrimp at a party.'], ['Does anyone else at home have it?', 'No. My wife uses the same towels and her skin is fine.']],
    'cl-sleep': [['Does anyone notice anything while you sleep?', 'My wife says I am a restless, noisy sleeper. She has not watched closely.'], ['Any change in your weight?', 'About twenty pounds over the last three years.']],
    'cl-nerve': [['Does anything make it worse?', 'It is hard to say. Some days at the desk, some days driving.'], ['Is the arm itself sore?', 'A dull ache somewhere along it on some days.']],
    'cl-physical': [['How do you feel during hard exercise?', 'Fine, mostly. I get winded like anyone else.'], ['Any chest pain or fainting?', 'Never.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'cl-thirst': ['How the body holds its fluid',
      'Blood is mostly water. When more is lost in sweat than is taken in, the blood volume falls and the blood pressure drops, most of all on standing. The kidneys save water by making less urine, so it turns dark.\n\n' +
      'Here the appetite was fine, so food was not the trouble, and the low blood pressure and the dark urine had one path in common. The fluid taken in was already low before it reached the blood: he had sweated all afternoon and drunk very little. A real clinician also checks the pulse and blood pressure lying and standing, and may test how concentrated the urine is.\n\n' +
      'Mild cases improve with fluids and rest in the shade. Fainting, confusion or no urine at all need care right away.'],
    'cl-ear': ['How a middle ear fills with fluid',
      'The middle ear is a small air space behind the eardrum. A narrow tube drains it to the back of the nose. A cold can swell that tube shut, and fluid collects behind the eardrum, so sound reaches the inner ear muffled. The inner ear sits right behind that space and also senses balance. Fluid and pressure next to it can unsettle it, so the brain gets two reports that do not match.\n\n' +
      'The left ear was fine, which ruled out what the two sides share. On the right, the canal passed sound normally, so wax was ruled out, and the trouble started behind the eardrum. A real clinician looks at the eardrum with an otoscope and may test how well it moves.\n\n' +
      'Most fluid after a cold clears in a few weeks. Hearing that stays muffled, or real spinning, needs a recheck.'],
    'cl-thyroid': ['How the thyroid sets the pace',
      'The pituitary gland sends a hormone called TSH to the thyroid in the neck. The thyroid answers with its own hormones, which set how fast the body burns fuel. When the thyroid makes too little, people feel cold, gain weight, get dry skin and tire easily.\n\n' +
      'Here the coffee lifted her energy back to normal, so her good energy proved nothing. Her circulation was only passing on what it got: metabolism was slow before the blood ever carried its heat to the skin. The message from the pituitary was getting through, and the thyroid output was low, so the trouble started at the gland itself. In real life the pituitary answers a quiet thyroid by sending more TSH, so a raised TSH with a low thyroid hormone is the classic blood test result.\n\n' +
      'An underactive thyroid is common. It is usually treated with a daily hormone pill and checked with blood tests.'],
    'cl-throat': ['Viral or strep: telling sore throats apart',
      'Most sore throats are caused by viruses, often the same cold that brought the runny nose and cough. Strep throat is a bacterial infection of the throat and tonsils. It usually comes with fever, swollen neck glands and white patches on the tonsils, and usually without a cough.\n\n' +
      'Here the tonsils tested normal, so strep was ruled out. The ring of muscle above the stomach was holding, so acid coming up, another common cause of a sore throat, was ruled out too, and her nose was clear by now. The soreness came from the lining at the back of the throat, irritated by the virus. Clinicians use a short checklist of signs, then a rapid strep test or a throat culture, before giving antibiotics.\n\n' +
      'Antibiotics do not help a virus. Rest, fluids and lozenges do, and it usually clears in about a week.'],
    'cl-iron': ['How iron becomes red cells',
      'Red cells carry oxygen in hemoglobin, and every hemoglobin needs iron. The gut takes iron from food, the body keeps a store of it, and the bone marrow draws on that store to build red cells. When more iron is lost than taken in, the store runs down first, then red cells come out smaller and fewer.\n\n' +
      'The finger clip read normal because it measures how full each red cell is with oxygen, not how many there are, so it showed that the lungs were fine and nothing more. A blood test of the stores, called ferritin, came back low while the gut was taking up iron as usual. In adults, heavy periods and slow bleeding in the gut are common causes, so a clinician asks about both.\n\n' +
      'Iron pills help, but the reason for the loss needs an answer too.'],
    'cl-b12': ['Why B12 needs a helper',
      'Vitamin B12 comes in meat, fish, eggs and dairy. Cells in the stomach lining make a protein called intrinsic factor, and the gut takes up B12 only when it is bound to that protein. B12 keeps nerves healthy and lets the marrow build normal red cells, so a shortage can bring tingling, unsteadiness and tiredness together.\n\n' +
      'Here the food held plenty of B12, so the vitamin side was fine. The helper side was low: too little intrinsic factor reached the gut. That is the cause in pernicious anemia, where the immune system attacks the cells that make it, and it runs in families. Long use of some acid and diabetes medicines can lower B12 too.\n\n' +
      'A blood test checks the B12 level. B12 by shot or by high-dose pills treats it, and the nerves often recover when it is caught early.'],
    'cl-uti': ['How a bladder infection shows itself',
      'Bacteria from the nearby skin, mostly ones that live in the gut, can travel up the short urethra into the bladder. The irritated lining tells the brain the bladder is full when it holds very little, which brings urgency, frequent small trips and burning. Infections that climb to the kidneys usually add fever and back or side pain.\n\n' +
      'Here the kidneys sent out normal urine, so there was no need to scan them, and the ureters were fine. The trouble started in the bladder wall. A clinician tests a urine sample for signs of infection, and may grow it in a culture to pick the right antibiotic.\n\n' +
      'Fever, back pain or blood in the urine need prompt care. Drinking enough and not holding urine for hours help prevent repeats.'],
    'cl-sugar': ['When a diabetes pill becomes too strong',
      'Some diabetes pills, such as glipizide, make the pancreas release more insulin whatever the blood sugar is. That works while meals and activity stay the same. After weight loss and daily walks, the body needs less help, and the same dose can push sugar too low a few hours after breakfast.\n\n' +
      'Candy and juice raised the blood sugar for a while, but the low kept coming back, because the cause was still there. The liver was letting sugar out just as it was told to. What told it was set too low: that was the level insulin and the pill were holding. Treating each low is the right first step. The lasting fix is to lower or change the pill, which the prescriber decides.\n\n' +
      'People on these pills learn the rule of 15: take 15 grams of fast sugar and recheck in 15 minutes. Never stop or change a diabetes medicine without the prescriber.'],
    'cl-allergy': ['How an allergic skin rash works',
      'The immune system is meant to react to germs and ignore harmless things. In an allergy it reacts to something harmless, such as a fragrance or a preservative in a soap, as if it were a threat. Each time contact builds up again it flares, so the rash comes and goes.\n\n' +
      'Switching back to the old soap settled the skin, which ruled out the diet and the inside path. On the outside path there was nothing odd about the soap itself, and the reaction started with his immune system: his wife used the same towels with no rash. Clinicians call this allergic contact dermatitis, and a patch test on the back can name the exact ingredient.\n\n' +
      'Food allergies usually cause hives within two hours of eating, not ten days of flares that come and go. Trouble breathing or a swollen face needs care right away.'],
    'cl-sleep': ['How sleep apnea steals rest',
      'In sleep the throat muscles relax. In obstructive sleep apnea the airway narrows or closes over and over, the oxygen dips, and the brain wakes just enough to reopen it, often with a snort. The sleeper rarely remembers, but deep sleep keeps breaking up, so the day feels tired.\n\n' +
      'A daytime oxygen check was normal, and so was a single reading at night: on average the level was fine. Only a trace over the night showed it dropping out again and again, starting at the airway in sleep. The thyroid was a fair guess, but a slow thyroid tires a person all day, not on and off. A real clinician asks about snoring and pauses and orders a sleep study, at home or in a sleep lab.\n\n' +
      'Treatment such as a CPAP mask works well. Drowsy driving is dangerous, so anyone dozing off by day needs a check.'],
    'cl-nerve': ['How a pinched nerve in the neck reaches the hand',
      'Each nerve root leaves the spine through a small opening between two neck bones. A bulging disc or arthritis can narrow it, and the root gets pressed on and off as the neck moves. The trouble is felt where the nerve ends, not where it is pressed, so a root in the neck can make the thumb tingle.\n\n' +
      'A quick test of the nerve read normal everywhere, because it worked most of the time. Watching over time showed dropouts that began at the neck, and everything after it, the wrist included, only passed them on. Carpal tunnel at the wrist is common and was a fair guess. A clinician tests both, with a neck exam that brings on the tingling and sometimes a nerve study.\n\n' +
      'Most pinched nerves in the neck improve over some weeks with time, posture and physical therapy.'],
    'cl-physical': ['Why some asthma shows only on exertion',
      'Hard breathing, most of all in cold dry air, dries and cools the airways. In exercise-induced bronchoconstriction the airways react by narrowing during or just after effort, so less air gets through. At rest everything can look normal, which is why a resting checkup misses it.\n\n' +
      'Here the resting oxygen and pulse were fine, and the stair climb was normal too. Only the exercise test showed the peak flow falling, and the narrowing started in the airways under effort. A real clinician may test breathing before and after exercise, or ask for a peak flow diary.\n\n' +
      'It is common and usually well controlled with an inhaler before exercise. Mountain air is cold and dry, so it is worth treating before the trip.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'clinic'; var j = { id: id, skin: 'clinic', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'clinic', shop: 'clinical', area: 'Field calls', title: 'Clinic cases', blurb: 'Made-up patients for practice. Read the signs and vital signs, then test before you treat. These are practice cases, not medical advice: a real patient needs a real clinician.', jobs: [

    // 1. The appetite clears the diet; the dark urine and the low pressure share what he drank.
    job('cl-thirst', [['Urine', 'dim'], ['Blood pressure', 'dim'], ['Appetite', 'steady']], { title: 'Dizzy after yard work',
      story: 'I did yard work all afternoon in the heat, and now I get dizzy when I stand up. My urine is dark and my blood pressure reads low. My appetite is fine.',
      parts: [p('supply', 0, 1, 'Diet'), p('load', 1, 0, 'Appetite', [0]), p('wire', 1, 1, 'Fluid intake', [0]), p('wire', 2, 1, 'Blood volume', [2]),
        p('meter', 3, 0, 'Blood pressure', [3]), p('load', 3, 2, 'Urine', [3])],
      modules: [], fault: [2, 'weak'],
      manual: {
        system: 'Food and drink come in through the diet, and the appetite shows how eating is going. What he drinks keeps up the blood volume. The blood volume holds up the blood pressure and lets the kidneys make urine. Each sign shows how well it is being supplied.',
        modules: {},
        parts: { 0: 'Diet: food and drink through the day.', 1: 'Appetite: how hungry he is and how meals go down.',
          2: 'Fluid intake: the water and other drinks taken in, set against what is lost in sweat.', 3: 'Blood volume: the fluid in the bloodstream.',
          4: 'Blood pressure: the vital sign, taken standing.', 5: 'Urine: how much there is and how pale it is.' },
        notes: ['Tip: read what is free first. If one sign is fine, everything it shares with the bad signs is fine too.',
          'Symptom: dizzy on standing and dark urine, appetite fine. Start with what the two low signs share.'] } }),

    // 2. The left ear clears what both sides share; balance takes the lower of the two inner ears.
    job('cl-ear', [['Right hearing', 'dim'], ['Steadiness', 'dim'], ['Left hearing', 'steady']], { title: 'Muffled ear, off balance',
      story: 'Since a cold last week my right hearing is muffled and my steadiness is off. My left hearing is fine. I think it is just wax in the right canal.',
      parts: [p('supply', 0, 2, 'Sound'), p('wire', 1, 1, 'Left canal', [0]), p('wire', 2, 1, 'Left middle ear', [1]), p('wire', 3, 1, 'Left inner ear', [2]), p('load', 4, 0, 'Left hearing', [3]),
        p('wire', 1, 3, 'Right canal', [0]), p('wire', 2, 3, 'Right middle ear', [5]), p('wire', 3, 3, 'Right inner ear', [6]), p('load', 4, 4, 'Right hearing', [7]),
        p('and', 4, 2, 'Balance', [3, 7]), p('load', 5, 2, 'Steadiness', [9])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'Sound reaches each ear and passes through the outer canal, the middle ear behind the eardrum, and the inner ear. Each inner ear sends what it hears to the brain, and it also helps with balance. Balance needs both inner ears to agree, so it is only as good as the worse of the two. Steadiness shows how balance is going.',
        modules: {},
        parts: { 0: 'Sound: the sound around her, the same for both ears.', 1: 'Left canal: the left outer ear canal, up to the eardrum.', 2: 'Left middle ear: the left middle ear, the air space behind the eardrum.',
          3: 'Left inner ear: the left inner ear, for hearing and balance.', 4: 'Left hearing: how well she hears on the left.', 5: 'Right canal: the right outer ear canal, up to the eardrum.',
          6: 'Right middle ear: the right middle ear, the air space behind the eardrum.', 7: 'Right inner ear: the right inner ear, for hearing and balance.', 8: 'Right hearing: how well she hears on the right.',
          9: 'Balance: the brain comparing both inner ears.', 10: 'Steadiness: how steady she feels on her feet.' },
        notes: ['Tip: when one side works, everything the two sides share is fine, and it shows what a good reading looks like. Then look only at what belongs to the bad side.',
          'Symptom: one ear muffled and balance off, the other ear fine. Causes: anything on the muffled side.'] } },
      { herring: 'Right canal' }),

    // 3. Coffee brings her energy back to normal, so the energy reading clears nothing before it; her guess sits after it.
    job('cl-thyroid', [['Warmth', 'dim'], ['Skin', 'dim'], ['Energy', 'steady']], { title: 'Always cold',
      story: 'I get no warmth, even from a sweater, and my skin is dry. My energy is fine as long as I keep up the coffee. My hands are like ice, so I think it is poor circulation.',
      parts: [p('supply', 0, 1, 'Pituitary'), p('wire', 1, 1, 'Thyroid', [0]), p('wire', 2, 1, 'Metabolism', [1]), p('wire', 3, 0, 'Circulation', [2]),
        p('load', 4, 0, 'Warmth', [3]), p('load', 4, 1, 'Skin', [3]), p('buffer', 3, 2, 'Coffee', [2]), p('load', 4, 2, 'Energy', [6])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'The pituitary, at the base of the brain, sends a message to a gland in the neck, and that gland sets the pace of metabolism. Metabolism makes the body\'s heat, and the circulation carries that heat out to the skin, with everything else the skin needs. Coffee makes her feel alert however tired she really is, so her energy can look fine whatever her metabolism is doing. Each sign shows how well it is being supplied.',
        modules: {},
        parts: { 0: 'Pituitary: the gland at the base of the brain that sends the message to the neck.',
          1: 'Thyroid: the gland in the front of the neck that sets the pace of metabolism.', 2: 'Metabolism: how fast the body burns its fuel and makes heat.',
          3: 'Circulation: the blood carrying heat and supplies out to the skin, the hands and the feet.',
          4: 'Warmth: whether she feels warm enough.', 5: 'Skin: how soft and moist her skin is.', 6: 'Coffee: four cups a day, which make her feel alert however tired she really is.',
          7: 'Energy: how alert and lively she feels.' },
        notes: ['Tip: something that lifts a reading back to normal hides what feeds it. A good reading after it says nothing about what comes before.',
          'Symptom: cold and dry skin, energy fine on coffee. Causes: anything on the path to the warmth and the skin.'] } },
      { herring: 'Circulation' }),

    // 4. She is sure it is strep: test the tonsils first, then the nose side and the acid side are left.
    job('cl-throat', [['Swallowing', 'dim'], ['Breathing', 'steady'], ['Appetite', 'steady']], { title: 'Sore throat after a cold',
      story: 'Swallowing hurts, though my breathing is fine and my appetite is normal. I had a runny nose and a cough last week. I am sure it is strep in my tonsils, so I need antibiotics.',
      parts: [p('supply', 0, 1, 'Airway'), p('load', 1, 0, 'Breathing', [0]), p('wire', 1, 1, 'Tonsils', [0]), p('wire', 1, 2, 'Nose', [0]),
        p('wire', 2, 2, 'Throat lining', [3]), p('and', 3, 1, 'Whole throat', [2, 4]), p('supply', 0, 4, 'Stomach'), p('load', 1, 3, 'Appetite', [6]),
        p('wire', 1, 4, 'Stomach valve', [6]), p('and', 4, 2, 'Food pipe', [5, 8]), p('load', 5, 2, 'Swallowing', [9])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'Air comes in through the airway, and breathing shows how that is going. At the back of the mouth the tonsils sit on either side of the throat, and air and mucus from the nose pass over the lining behind them. Below the throat the food pipe runs down to the stomach, where a ring of muscle keeps the acid from coming back up. A comfortable swallow needs the tonsils, the lining and that ring of muscle all doing their job, so it is only as good as the worst of them. Appetite shows how the stomach itself is doing.',
        modules: {},
        parts: { 0: 'Airway: the air coming in through the mouth and nose.', 1: 'Breathing: how easily she breathes.', 2: 'Tonsils: the two tonsils at the back of the mouth.',
          3: 'Nose: the inside of the nose, which warms and moistens the air.', 4: 'Throat lining: the lining at the back of the throat, behind the nose.',
          5: 'Whole throat: where the tonsils and the lining meet when she swallows.', 6: 'Stomach: the stomach and the acid it makes.',
          7: 'Appetite: how hungry she is and how meals sit.', 8: 'Stomach valve: the ring of muscle at the top of the stomach, which keeps the acid down.',
          9: 'Food pipe: the tube from the throat to the stomach, comfortable only with a calm throat above and no acid from below.', 10: 'Swallowing: how comfortable it is to swallow.' },
        notes: ['Tip: the patient\'s guess is a lead, not a fact. Test it like any other idea before you treat it.',
          'Symptom: painful swallowing, breathing and appetite fine. Causes: the tonsils, the nose and the throat behind it, or acid coming up from below.'] } },
      { herring: 'Tonsils' }),
    // 5. The finger clip clears the lungs; walk the path from the diet to the red cells.
    job('cl-iron', [['Energy', 'dim'], ['Skin color', 'dim'], ['Oxygen level', 'steady']], { title: 'Tired and out of breath',
      story: 'My energy is gone and I get out of breath on the stairs. Friends say my skin color is pale. The finger clip says my oxygen level is fine, but I still think it is my lungs.',
      parts: [p('supply', 0, 1, 'Diet'), p('wire', 1, 1, 'Absorption', [0]), p('wire', 2, 1, 'Iron stores', [1]), p('wire', 3, 1, 'Marrow', [2]), p('wire', 4, 1, 'Red cells', [3]),
        p('load', 5, 0, 'Skin color', [4]), p('supply', 0, 3, 'Air'), p('wire', 1, 3, 'Lungs', [6]), p('meter', 5, 3, 'Oxygen level', [7]), p('and', 5, 2, 'Oxygen delivery', [4, 7]),
        p('load', 6, 2, 'Energy', [9])],
      modules: [], fault: [2, 'weak'],
      manual: {
        system: 'The diet brings in iron, and the gut takes it up. The body keeps iron in its stores until the bone marrow uses it to build red cells. Red cells give the skin its color and carry oxygen. The lungs load the oxygen, and the finger clip reads that. Energy needs both the red cells and the lungs, so it is only as good as the weaker of the two.',
        modules: {},
        parts: { 0: 'Diet: what she eats.', 1: 'Absorption: the gut taking iron up from food.', 2: 'Iron stores: the iron the body keeps in reserve.',
          3: 'Marrow: the bone marrow, which builds red cells.', 4: 'Red cells: the red cells in the blood.', 5: 'Skin color: how pink or pale she looks.',
          6: 'Air: the air she breathes.', 7: 'Lungs: the lungs, which load oxygen into the blood.', 8: 'Oxygen level: the finger clip reading, which shows how well the lungs do that.',
          9: 'Oxygen delivery: red cells and lungs together bringing oxygen to the body.', 10: 'Energy: how much get up and go she has.' },
        notes: ['Tip: walk the path in the order it travels. The trouble sits between the last good reading and the first low one.',
          'Symptom: tired and pale, the finger clip fine. Check the path from the diet to the red cells.'] } },
      { herring: 'Lungs' }),

    // 6. Taking up B12 needs the vitamin and the helper from the stomach together: find which one is missing.
    job('cl-b12', [['Feet', 'dim'], ['Energy', 'dim']], { title: 'Tingling feet and tired',
      story: 'My feet tingle and my energy is low. I eat meat and eggs most days. I think my nerves are just getting old.',
      parts: [p('supply', 0, 1, 'Diet'), p('wire', 1, 0, 'Food B12', [0]), p('wire', 1, 2, 'Stomach', [0]), p('wire', 2, 2, 'Helper protein', [2]),
        p('and', 3, 1, 'Absorption', [1, 3]), p('wire', 4, 1, 'B12 level', [4]), p('wire', 5, 0, 'Nerves', [5]), p('load', 6, 0, 'Feet', [6]),
        p('wire', 5, 2, 'Marrow', [5]), p('load', 6, 2, 'Energy', [8])],
      modules: [], fault: [3, 'weak'],
      manual: {
        system: 'The diet brings in vitamin B12, carried in food. The stomach digests the food, and cells in its lining make a helper for the vitamin. The gut can take B12 up only when the vitamin and the helper arrive together. From the blood, B12 goes to the nerves and to the bone marrow, which builds red cells.',
        modules: {},
        parts: { 0: 'Diet: what he eats.', 1: 'Food B12: the vitamin B12 in his meals.', 2: 'Stomach: the stomach and its acid, which break the food down.',
          3: 'Helper protein: intrinsic factor, made by the stomach lining, which the gut needs to take up B12.', 4: 'Absorption: the end of the small gut, taking B12 up.',
          5: 'B12 level: the B12 in the blood.', 6: 'Nerves: the long nerves to the feet.', 7: 'Feet: how the feet feel.', 8: 'Marrow: the bone marrow, which builds red cells.',
          9: 'Energy: how long he lasts on his walks.' },
        notes: ['Tip: a step that needs two things stays low when either one is low. Check both of its inputs.',
          'Symptom: tingling feet and low energy together. Check what the nerves and the marrow share.'] } },
      { herring: 'Nerves' }),

    // 7. Test what leaves the kidneys before imaging them: normal output clears them.
    job('cl-uti', [['Urination', 'steady'], ['Thirst', 'steady']], { title: 'Always rushing to the bathroom',
      story: 'I am in the bathroom all day long, and urination burns. My thirst is normal and I drink the same as always. I am scared it is my kidneys.',
      parts: [p('supply', 0, 1, 'Fluids'), p('load', 1, 0, 'Thirst', [0]), p('wire', 1, 1, 'Kidney filters', [0]), p('wire', 2, 1, 'Kidney outflow', [2]), p('wire', 3, 1, 'Ureters', [3]),
        p('wire', 4, 1, 'Bladder wall', [4]), p('wire', 5, 1, 'Urethra', [5]), p('load', 6, 1, 'Urination', [6])],
      modules: [{ id: 'kid', name: 'Kidneys', line: 'The two kidneys, with their filters and their outflow. What leaves them can be tested without imaging.', parts: [2, 3] }],
      fault: [5, 'high'], modes2: 1,
      manual: {
        system: 'Fluids come in, and thirst shows how that is going. The kidneys filter the blood and send urine out through their outflow. The ureters carry it down to the bladder, which holds it until the urethra lets it out. Urination shows how often and how comfortably that happens.',
        modules: { kid: 'Kidneys: the two kidneys, with their filters and their outflow. Their outflow can be tested without imaging; look inside them to reach the filters.' },
        parts: { 0: 'Fluids: what she drinks.', 1: 'Thirst: how thirsty she is.', 2: 'Kidney filters: the tiny filters inside the kidneys.', 3: 'Kidney outflow: the urine leaving the kidneys.',
          4: 'Ureters: the two tubes from the kidneys down to the bladder.', 5: 'Bladder wall: the lining and muscle of the bladder, which hold urine and sense when it is full.',
          6: 'Urethra: the short tube that lets urine out.', 7: 'Urination: how often she goes and how it feels.' },
        notes: ['Tip: read what leaves a closed organ before you look inside it. If what comes out is normal, the organ is fine.',
          'Symptom: going far too often, thirst normal. Causes: the kidneys or anything after them.'] } },
      { herring: 'Kidneys', decoy: 'kid' }),

    // 8. Juice brings the blood sugar back, but the low returns: the cause is further up.
    job('cl-sugar', [['Hands', 'dim'], ['Focus', 'dim']], { title: 'Shaky before lunch',
      story: 'Late in the morning my hands shake and my focus goes. Candy or juice brings my blood sugar back up for a while, so I think I just need more snacks.',
      parts: [p('supply', 0, 1, 'Meals'), p('wire', 1, 1, 'Digestion', [0]), p('regulator', 2, 1, 'Sugar control', [1], { b: 1 }), p('wire', 3, 1, 'Liver', [2]),
        p('wire', 4, 1, 'Blood sugar', [3]), p('wire', 5, 1, 'Circulation', [4]), p('wire', 6, 0, 'Brain fuel', [5]), p('load', 7, 0, 'Focus', [6]),
        p('wire', 6, 2, 'Muscle fuel', [5]), p('load', 7, 2, 'Hands', [8])],
      modules: [], fault: [2, 'weak'], kills: [{ p: 4 }],
      manual: {
        system: 'Meals are digested and their sugar enters the body. Insulin from the pancreas, helped by his diabetes pill, sets how much sugar stays in the blood, whatever a meal brings in. The liver follows that setting: it stores sugar after a meal and lets it out between meals. The blood carries sugar to the brain and the muscles. Focus and steady hands show how well they are fueled.',
        modules: {},
        parts: { 0: 'Meals: what he eats, now smaller than before.', 1: 'Digestion: the gut breaking meals down into sugar.',
          2: 'Sugar control: insulin from the pancreas and the diabetes pill together, holding blood sugar at a set point. Hard to test directly: testing it costs one more.',
          3: 'Liver: stores sugar after a meal and lets it out between meals, as insulin directs.',
          4: 'Blood sugar: the sugar in the bloodstream.', 5: 'Circulation: the blood carrying sugar around the body.', 6: 'Brain fuel: the sugar reaching the brain.',
          7: 'Focus: how clearly he thinks.', 8: 'Muscle fuel: the sugar reaching the muscles.', 9: 'Hands: how steady his hands are.' },
        notes: ['Tip: if a quick fix helps for a while and then wears off, it did not reach the cause. Look for what keeps pushing it back.',
          'Symptom: shaky and foggy late in the morning. Causes: anything that sets, stores or carries the blood sugar.'] } },
      { herring: 'Blood sugar' }),
    // 9. Change back to the old soap and watch: the skin settling says the trouble is on the outside path.
    job('cl-allergy', [['Skin', 'flickering']], { title: 'Itchy rash that comes and goes',
      story: 'My skin breaks out in itchy patches that come and go, mostly on my arms and chest. I think it is something in my diet, maybe the shrimp I had last week.',
      parts: [p('supply', 0, 1, 'Diet'), p('wire', 1, 1, 'Gut', [0]), p('wire', 2, 1, 'Bloodstream', [1], { b: 1 }), p('supply', 0, 3, 'Skin contact'),
        p('switch', 1, 3, 'New soap', [3], { on: 1 }), p('limit', 2, 3, 'Immune trigger', [4], { b: 1 }), p('or', 3, 2, 'Skin layer', [2, 5]), p('load', 4, 2, 'Skin', [6])],
      modules: [], fault: [5, 'trips'],
      manual: {
        system: 'The diet is digested in the gut, and the bloodstream carries what the body needs to the skin from inside. From outside, the skin meets whatever touches it, now including clothes washed in the new soap. The immune system watches what touches the skin and stays quiet unless something bothers it enough. The skin sits between the inside and the outside, and a flare on either side shows on it.',
        modules: {},
        parts: { 0: 'Diet: what he eats, shrimp included.', 1: 'Gut: digests food and takes it up.', 2: 'Bloodstream: carries what the body needs to the skin. Blood tests for it cost one more.',
          3: 'Skin contact: whatever touches his skin through the day.', 4: 'New soap: clothes washed in the new laundry soap, worn now. Going back to the old soap turns this off.',
          5: 'Immune trigger: the immune cells in the skin, which react once something that touches it bothers them enough. Testing them takes a patch test, which costs one more.',
          6: 'Skin layer: where the inside and the outside meet.', 7: 'Skin: how calm or itchy his skin is.' },
        notes: ['Tip: change one thing and watch what follows. What changes, and what does not, tells you which side the trouble is on.',
          'Symptom: an itchy rash that comes and goes. Causes: anything on the inside or the outside path to the skin.'] } },
      { herring: 'Diet' }),

    // 10. Every quick reading is normal; only watching the night over time shows where the dropouts start.
    job('cl-sleep', [['Day energy', 'flickering'], ['Day oxygen', 'steady']], { title: 'Tired all day',
      story: 'My day energy comes and goes, and I doze off at my desk after lunch. The day oxygen reading at the pharmacy was fine. I think it is my thyroid, like my mother had.',
      parts: [p('supply', 0, 0, 'Thyroid'), p('supply', 0, 2, 'Breathing'), p('wire', 1, 1, 'Awake airway', [1]),
        p('meter', 2, 1, 'Day oxygen', [2]), p('wire', 1, 3, 'Night airway', [1]), p('wire', 2, 3, 'Night oxygen', [4]), p('wire', 3, 3, 'Deep sleep', [5]),
        p('wire', 4, 3, 'Alertness', [6]), p('and', 5, 2, 'Wakefulness', [7, 0]), p('load', 6, 2, 'Day energy', [8])],
      modules: [], fault: [4, 'gappy'],
      manual: {
        system: 'The breathing drive moves air through the airway, awake and asleep. Awake, the open airway keeps the day oxygen up. Asleep, the throat relaxes, and the airway still has to stay open to keep the night oxygen up and allow deep sleep. Deep sleep restores the brain and sets its alertness for the next day. Staying awake through the day takes a rested brain and a thyroid that keeps the body running at its pace, and the day energy shows the two together.',
        modules: {},
        parts: { 0: 'Thyroid: the gland in the neck that sets the pace the body runs at.',
          1: 'Breathing: the drive to breathe, from the brain.', 2: 'Awake airway: the airway in the daytime, with the throat muscles awake.', 3: 'Day oxygen: a finger clip reading taken awake.',
          4: 'Night airway: the airway at the back of the throat during sleep, held open by the throat muscles.', 5: 'Night oxygen: the oxygen in the blood while he sleeps.',
          6: 'Deep sleep: the restful stages of sleep.', 7: 'Alertness: how rested the brain is the next day.',
          8: 'Wakefulness: staying awake through the day, which needs a rested brain and a normal pace from the thyroid together.', 9: 'Day energy: how awake he feels through the day.' },
        notes: ['Tip: when a reading is right and the trouble still comes and goes, one quick look proves nothing. Watch each point over time.',
          'Symptom: daytime energy comes and goes, day oxygen fine. Causes: the thyroid, or anything on the path from night breathing to the day.'] } },
      { herring: 'Thyroid' }),
    // 11. A long nerve with nothing to see along it: watch it over time near the middle.
    job('cl-nerve', [['Fingers', 'flickering'], ['Left hand', 'steady']], { title: 'Tingling fingers',
      story: 'My right fingers tingle on and off, mostly on the thumb side. My left hand is fine. I type all day, so I am sure it is carpal tunnel in my wrist.',
      parts: [p('supply', 0, 2, 'Spinal cord'), p('load', 1, 0, 'Left hand', [0]), p('wire', 1, 2, 'Neck nerve', [0]), p('wire', 2, 2, 'Shoulder', [2]), p('wire', 3, 2, 'Upper arm', [3]),
        p('wire', 4, 2, 'Elbow', [4]), p('wire', 5, 2, 'Wrist', [5]), p('load', 6, 2, 'Fingers', [6])],
      modules: [], fault: [2, 'gappy'],
      manual: {
        system: 'Feeling in the hand travels along one nerve between the spinal cord and the fingers. The nerve leaves the spine through a small opening in the neck, then runs past the shoulder, down the upper arm, across the elbow and through the wrist. The left hand has its own nerve from the same spinal cord. Each hand feels only what its own nerve brings.',
        modules: {},
        parts: { 0: 'Spinal cord: where the nerves to both arms begin.', 1: 'Left hand: how the left hand feels.',
          2: 'Neck nerve: where the nerve leaves the spine through a small opening between two neck bones.', 3: 'Shoulder: the nerve passing the shoulder.',
          4: 'Upper arm: the nerve along the upper arm.', 5: 'Elbow: the nerve crossing the elbow.', 6: 'Wrist: the nerve through the wrist, in the carpal tunnel.',
          7: 'Fingers: how the right thumb and fingers feel.' },
        notes: ['Tip: on a long path with nothing to see along it, test near the middle. Each test rules out about half of what is left.',
          'Symptom: tingling that comes and goes in one hand, the other hand fine. Causes: anywhere along that nerve.'] } },
      { herring: 'Wrist' }),

    // 12. A checkup: nothing shows at rest; test each system under effort before you clear him.
    job('cl-physical', [['Pulse', 'steady'], ['Oxygen', 'steady']], { title: 'Checkup before a hiking trip',
      story: 'I feel fine, and next month I am hiking in the mountains for a week. My pulse and oxygen at rest look good. Can you check me over before I go?',
      parts: [p('supply', 0, 1, 'Breath drive'), p('wire', 1, 1, 'Airways', [0]), p('meter', 2, 0, 'Oxygen', [1]), p('switch', 2, 1, 'Exercise', [1], { on: 0 }),
        p('wire', 3, 1, 'Effort airways', [3]), p('wire', 4, 1, 'Airflow', [4]), p('meter', 5, 1, 'Peak flow', [5]),
        p('supply', 0, 3, 'Heart'), p('wire', 1, 3, 'Circulation', [7]), p('meter', 2, 4, 'Pulse', [8]), p('switch', 2, 3, 'Stair climb', [8], { on: 0 }),
        p('wire', 3, 3, 'Effort output', [10]), p('meter', 4, 3, 'Effort pulse', [11])],
      modules: [], fault: [4, 'weak'], inspect: 1, limit: { min: 30 },
      manual: {
        system: 'The breathing drive moves air through the airways, and the oxygen reading shows that at rest. During exercise the airways have to stay wide for the bigger flow, and the peak flow reading shows how much air gets through. The heart drives the circulation, and the pulse shows it at rest. A stair climb tests the heart under effort, and the effort pulse shows how it answers. Until an effort test is running, nothing after it can show whether it is healthy.',
        modules: {},
        parts: { 0: 'Breath drive: the drive to breathe, from the brain.', 1: 'Airways: the airways at rest.', 2: 'Oxygen: a finger clip reading at rest.',
          3: 'Exercise: a hard run on the treadmill, not running yet.', 4: 'Effort airways: the airways during hard exercise, when the flow is biggest.',
          5: 'Airflow: the air moving in and out under effort.', 6: 'Peak flow: how fast he can blow out, measured after exercise.', 7: 'Heart: the heart and its pumping.',
          8: 'Circulation: the blood moving at rest.', 9: 'Pulse: the resting pulse.', 10: 'Stair climb: a few flights of stairs, not started yet.',
          11: 'Effort output: how the heart answers a climb.', 12: 'Effort pulse: the pulse after the climb.' },
        notes: ['Tip: a checkup is not done until each system has been tested under effort. A part at rest can hide any kind of trouble.',
          'Clear the patient only when nothing is left that could still be wrong.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
