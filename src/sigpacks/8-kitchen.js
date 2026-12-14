/* Signal set: In the kitchen. Recipes as process chains, in the kitchen skin: how each step comes along is the
   signal. Easiest first. Each job is { id, skin, says, rig, herring?, scene, move, questions? }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'k-loaf': 'A home baker with a recipe that has worked for years. For a week every loaf has come out dense and squat, with a pale crust. The oven thermometer reads exactly what the recipe says. The only new thing in the kitchen is a kettle that boils much faster than the old one.',
    'k-sauce': 'A small bistro on a busy night, and the hollandaise has split three times. The cook whisks egg yolks in a bowl over a pan of simmering water, then whisks in warm butter, the way they always have. A new case of eggs came in this morning. The back burner is off, with a pot of soup waiting on it.',
    'k-pizza': 'A cafe that started selling pizza this month, baked on a thick stone in an ordinary oven. The cheese bubbles and browns, but the base comes out pale, bendy and wet in the middle. The oven light goes off at the right temperature after about ten minutes, and the first pizza goes in straight away. The dough is made each morning and kept in the cooler until it is needed.',
    'k-custard': 'A hotel kitchen making custard for the Sunday lunch. The custard is cooked in a water bath on one ring, the gentle way, from a recipe the kitchen has used for ten years. Since last Sunday every batch has curdled and turned grainy. The back burner is off, and nothing else is cooking.',
    'k-cookies': 'A home baker doing a big batch for a school fair, two trays at a time. The cookies on the low rack come out golden and crisp, and the ones on the top rack come out pale and soft, from the same bowl of dough. The first tray filled waits in the fridge while the second is scooped, and it bakes on the top rack on a new, shiny baking tray. The oven gauge sits on the middle shelf and reads the setting.',
    'k-hob': 'A family kitchen with a gas range, the meter in a box on the outside wall. For about a month the flame on the front burner has been small and soft, and the stockpot takes twice as long to boil. The back burner is off, with a cold kettle on it. The oven bakes as well as ever, and the Sunday roast still comes out on time.',
    'k-rice': 'A student apartment with a new set of pans from a discount store. The rice is rinsed, measured with the same cup of water as always, brought to a boil and turned down low with the lid on. After cooking, the rice rests off the heat and is fluffed with a fork.',
    'k-dough': 'A bakery stand mixer on its third batch of the day. The dough comes out with dry, floury streaks through it, though it is the right size and the right weight. The mixer hums steadily at the set speed. The flour is a new brand, bought when the old supplier ran out.'
  };
  var QUESTIONS = {
    'k-pizza': [['How long does the oven heat before the first pizza?', 'About ten minutes, until the light goes off.'], ['Is the second pizza any better?', 'A little, and the last ones of the night are the best.']],
    'k-cookies': [['Do you swap the trays halfway?', 'No. They go in and come out on the same racks.'], ['Does one tray alone come out right?', 'I have not tried. I always bake two at a time for the fair.'],
      ['How long does the first tray wait?', 'Ten minutes or so in the fridge, while I fill the second.']],
    'k-dough': [['Does the mixer slow down?', 'No. It hums along at the same speed the whole time.'], ['How old is the mixer?', 'Eleven years. It has been taken apart for washing twice a day all that time.']],
    'k-loaf': [['How do you warm the water for the yeast?', 'I run the kettle for a minute, the way I always did with the old one.'], ['Is the yeast fresh?', 'A new packet, bought this week.'],
      ['How long do you let it rise?', 'An hour, the same as ever.']],
    'k-sauce': [['When does it split?', 'Partway through adding the butter, usually.'], ['Has anything changed in the kitchen?', 'The burners were serviced last week. The flames look the same to me.'],
      ['Same butter as usual?', 'Same butter, melted and kept warm by the stove.']],
    'k-custard': [['When did it start?', 'Last Sunday, the first service after the gas fitter came.'], ['Has the recipe changed?', 'Same recipe for ten years, and the same supplier for the eggs.']],
    'k-hob': [['When did it start?', 'About a month ago, around the time the street was dug up for new water pipes.'], ['Does the oven take longer too?', 'No, the oven is as good as ever.'],
      ['Is the back burner any better?', 'I could not say. I only ever cook on the front one.']],
    'k-rice': [['Is it the same rice as before?', 'Same brand, same bag size.'], ['What changed recently?', 'I bought a new set of pans with lids.']]
  };
  // Planned grade (docs/plan-shops.md section 3).
  var GRADES = { 'k-loaf': 1, 'k-pizza': 2, 'k-custard': 2, 'k-cookies': 2, 'k-hob': 2, 'k-sauce': 3, 'k-rice': 3, 'k-dough': 4 };
  // Portions (rig.portions in src/signal.js): how many tastes and close looks the dish allows. One more than a full
  // proof needs up to grade 3, exactly what it needs at grade 4.
  var PORTIONS = { 'k-loaf': 3, 'k-pizza': 4, 'k-custard': 3, 'k-cookies': 3, 'k-hob': 4, 'k-sauce': 3, 'k-rice': 6, 'k-dough': 4 };
  function job(id, says, rig, more) {
    rig.skin = 'kitchen';
    if (PORTIONS[id]) rig.portions = PORTIONS[id];
    var j = { id: id, skin: 'kitchen', says: says, rig: rig, scene: SCENES[id], move: more.move, grade: GRADES[id] };
    if (more.herring) j.herring = more.herring;
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (more.compare) rig.compare = 1;
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'k-loaf': ['How yeast makes bread rise',
      'Yeast is alive. Dry yeast is woken in warm water, the bloom step, then mixed with flour into a dough. While the dough proves, the yeast eats sugars from the flour and gives off carbon dioxide, which the stretchy gluten traps as bubbles. The oven then sets that risen shape and browns the crust.\n\n' +
      'The baker ran the new kettle for the same minute as the old one. It heats much faster, so the water came out far hotter, and hot water kills yeast. Active dry yeast likes water around 105 to 115 degrees F, and much above 130 starts to kill it. With most of the yeast dead, the dough barely rose and the loaf came out dense. Its crust was pale, though the oven was right all along. A baker tests the yeast first: a spoonful in warm water with a pinch of sugar should foam within ten minutes.\n\n' +
      'Measure the water temperature, or test it on your wrist. It should feel barely warm, not hot.'],
    'k-pizza': ['Why a pizza stone needs a long preheat',
      'The oven dial holds the air in the oven at its setting, and the gauge reads that air. Heat reaches the topping from the hot air above. The base cooks from below, through the stone, which has to soak up heat first. A thick stone holds a lot of heat once it is hot, which is what crisps the base.\n\n' +
      'The oven light went off when the air was hot, after about ten minutes, but a thick stone takes far longer to heat through. The topping browned in the hot air while the cold stone could not cook the base, so it came out pale and soggy. The dough was not the problem. A cook checks the stone itself with an infrared thermometer, or bakes one test base after a longer preheat and compares.\n\n' +
      'Preheat a thick pizza stone for 45 minutes to an hour. The light on the oven tells you about the air, not the stone.'],
    'k-custard': ['How custard sets, and why it curdles',
      'Gas comes in, and the gas governor holds it at a set pressure for every burner on the range. The burner heats a water bath, and the water bath cooks the custard gently, because water in an open pan cannot get much hotter than boiling. Egg proteins thicken the custard as they warm, and set smooth if they warm slowly.\n\n' +
      'The new governor was letting through too much gas pressure, so the burner ran far hotter than the recipe expects. The bath boiled hard and the custard overheated. Above about 180 degrees F, egg proteins tighten into grainy curds, which is scrambled egg. Fresh bases and fresh eggs curdled the same way. A qualified gas fitter checks the burner pressure with a gauge at the test point on the range and sets the governor right.\n\n' +
      'Gas work is for a qualified fitter. If you smell gas, leave, and call the gas company from outside.'],
    'k-cookies': ['Why one rack bakes and the other does not',
      'An oven thermostat holds the air at its setting by switching the elements on and off, and the gauge on the middle shelf reads that air. A typical oven has an element at the top and one at the bottom. Each rack gets most of its heat from the nearer element, plus the hot air around it.\n\n' +
      'The top element was giving off little heat, so the top tray baked pale and soft while the low tray browned. Both trays came from the same bowl, which rules out the dough, and the gauge in the middle read right because the bottom element and the thermostat kept the air warm. The new tray and the wait in the fridge were checked and passed. A technician watches the elements glow during preheat. A dull or patchy element, or a meter test with the oven unplugged, confirms it.\n\n' +
      'Swap and turn the trays halfway through baking. Even a healthy oven has hot and cool spots.'],
    'k-hob': ['How an oven control can hide low gas',
      'Gas comes from the main under the street through a buried service pipe to the meter, and the kitchen pipe takes it on to the range. The oven has a control that holds its setting, burning longer when the gas is low. The burners on top have no such control: each one burns whatever pressure reaches it.\n\n' +
      'The digging in the street had pressed on the service pipe and narrowed it, so less gas reached the house. The oven made up for it by burning longer, and baked as well as ever. Lighting the back burner showed the same lazy flame there, so the front burner was not clogged. A gas technician reads the pressure at the meter with a gauge. Low pressure there, with normal pressure in the street, points at the pipe between them.\n\n' +
      'Never dig near a gas line or work on one yourself. If you smell gas, leave, and call from outside.'],
    'k-sauce': ['How hollandaise holds together',
      'Hollandaise is an emulsion: tiny drops of butter held apart in egg yolk and water. A burner heats a pan of simmering water, and the bowl of yolks sits over it. Whisking breaks the butter into droplets, and the yolks coat each one so it cannot join the others. That needs gentle, even heat.\n\n' +
      'The newly serviced burner under the pan was surging, and the heat in the water rose and fell with it. Each surge overheated the yolks, which cooked and let go of the butter, and the sauce split. The yolks and the butter were fine, and the back burner ran evenly once it was lit, so the gas was fine too. A cook watches the flame for lifting or pulsing. A gas technician then checks what was changed when the burners were serviced.\n\n' +
      'If hollandaise starts to split, take it off the heat at once and whisk in a spoonful of cold water or a fresh yolk.'],
    'k-rice': ['How rice cooks by absorption',
      'Rice and water are measured into the pot. It is brought to a boil, then turned to a low simmer under a lid. The rice absorbs the water while the lid traps the steam, then rests off the heat so the steam finishes the grains evenly. The amount of water is set so the rice absorbs nearly all of it.\n\n' +
      'The loose, rattling lid let steam escape during the simmer, so water boiled away before the rice could absorb it. The grains ran out of water with their centers still hard. The rice from the jar was fine: stale rice is a little drier, but it cooks soft with the right water. A cook checks the lid seal, or weighs the pot before and after to see how much water escaped.\n\n' +
      'With a loose lid, lay a clean towel or foil under it to seal it, and do not lift it while the rice cooks.'],
    'k-dough': ['How a mixer kneads dough',
      'Flour and water go into the bowl. The motor runs at one speed, the speed dial picks the gear, and the gearbox turns the dough hook, which slides onto a shaft and is held by a pin. Kneading folds and stretches the dough until every bit of flour is wet and the gluten forms.\n\n' +
      'The hook coupling had worn from years of being taken off for washing, so the hook gripped the shaft, let go and gripped again. The motor hummed steadily, but the hook stopped and started in the dough, leaving dry patches it never worked through. New flour could not help, because it was never the problem. A baker watches the hook under load, not the motor, and checks the pin and the slot for wear and looseness.\n\n' +
      'Unplug a mixer before you touch the hook. A worn pin or hook is a cheap part.']
  };

  SC.addSet({ id: 'kitchen', area: 'Kitchen', title: 'In the kitchen', blurb: 'When a recipe fails, the step that shows it is rarely the step that caused it.', jobs: [

    // Too-hot water hurts the yeast before it ever meets the flour; the oven is fine by its thermometer.
    job('k-loaf', [['Loaf', 'dim'], ['Thermometer', 'steady']], { title: 'The loaf will not rise',
      story: 'Every loaf this week has come out flat and dense, with a pale crust. The thermometer says the oven is just right, but I do not trust it. Maybe the oven is wearing out.',
      parts: [p('supply', 0, 0, 'Yeast packet'), p('wire', 1, 0, 'Yeast soak', [0]), p('supply', 0, 1, 'Flour'), p('and', 2, 0, 'Dough', [1, 2]), p('wire', 3, 0, 'Proving', [3]),
        p('supply', 0, 2, 'Oven'), p('regulator', 1, 2, 'Oven dial', [5]), p('meter', 2, 2, 'Thermometer', [6]), p('and', 4, 1, 'Bake', [4, 6]), p('load', 5, 1, 'Loaf', [8])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'The yeast is woken in warm water first, then mixed with the flour into a dough. The dough proves, rising as the yeast works, and then bakes. The oven dial holds the oven at its setting, and the thermometer reads it. A loaf rises only as well as the weakest step before it.',
        modules: {},
        parts: { 0: 'Yeast packet: dried yeast.', 1: 'Yeast soak: the yeast stirred into warm water to wake it up.', 2: 'Flour: bread flour.', 3: 'Dough: needs both the woken yeast and the flour.',
          4: 'Proving: the dough rising before it bakes.', 5: 'Oven: the oven.', 6: 'Oven dial: holds the oven at its setting.', 7: 'Thermometer: reads the oven.',
          8: 'Bake: needs both the proved dough and the hot oven.', 9: 'Loaf: shows how it all came out.' },
        notes: ['Tip: taste and look at each step in order. The step where it first falls short is the one to fix.',
          'Symptom table: a flat loaf with a good oven. Causes: anything from the yeast packet to the rise.'] } },
      { herring: 'Oven', move: 'walk' }),

    // The base needs heat through the stone and a good dough; the browned topping clears the oven.
    job('k-pizza', [['Topping', 'steady'], ['Oven gauge', 'steady'], ['Crust', 'dim']], { title: 'Soggy pizza crust',
      story: 'The topping browns nicely and the oven gauge reads right, but the crust is pale and soggy underneath. The dough recipe must be off.',
      parts: [p('supply', 0, 1, 'Oven'), p('regulator', 1, 1, 'Oven dial', [0]), p('meter', 2, 0, 'Oven gauge', [1]), p('wire', 2, 1, 'Top heat', [1]),
        p('load', 3, 0, 'Topping', [3]), p('wire', 2, 2, 'Preheat', [1]), p('wire', 3, 2, 'Stone', [5]), p('supply', 0, 3, 'Dough'), p('wire', 1, 3, 'Stretch', [7]),
        p('and', 4, 2, 'Bake base', [6, 8]), p('load', 5, 2, 'Crust', [9])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The oven dial holds the oven at its setting, and the oven gauge reads it. Heat reaches the topping from above, and reaches the base through the stone, which must soak up heat for a while before it can pass it on. The dough is stretched and laid on the stone. The base bakes only as well as the weaker of two things: the heat from the stone, and the dough.',
        modules: {},
        parts: { 0: 'Oven: the oven.', 1: 'Oven dial: holds the oven at its setting.', 2: 'Oven gauge: reads the oven.', 3: 'Top heat: the heat that browns the topping.',
          4: 'Topping: cheese and sauce on top.', 5: 'Preheat: the time the stone spends in the hot oven before the first pizza.', 6: 'Stone: passes its heat into the base.',
          7: 'Dough: pizza dough.', 8: 'Stretch: the dough stretched out by hand.', 9: 'Bake base: needs both the stone heat and the dough.', 10: 'Crust: the base as it comes out.' },
        notes: ['Tip: when a step needs two things, check both before you blame either.',
          'Symptom table: a pale, soggy base with a good top. Causes: the heat through the stone, or the dough itself.'] } },
      { herring: 'Dough', move: 'twoneeds' }),

    // A fresh batch fails the same way as the last: the batch is a victim of what feeds it.
    job('k-custard', [['Custard', 'steady']], { title: 'The custard keeps curdling',
      story: 'Every custard we make comes out grainy and set like scrambled egg. We have made a fresh custard base three times tonight. The eggs must be off.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Gas'), p('regulator', 1, 1, 'Gas governor', [0]), p('wire', 2, 1, 'Burner ring', [1]), p('wire', 3, 1, 'Water bath', [2]),
        p('wire', 4, 1, 'Custard base', [3]), p('load', 5, 1, 'Custard', [4]), p('switch', 2, 2, 'Back burner', [1], { on: 0 }), p('wire', 3, 2, 'Sauce pan', [6]), p('load', 4, 2, 'Sauce', [7])],
      modules: [], fault: [1, 'high'], kills: [{ p: 4 }],
      manual: {
        system: 'Gas comes in, and the gas governor holds it at the set pressure for every burner on the range. The burner ring heats the water bath, which cooks the custard base gently. The back burner, when it is lit, heats the sauce pan from the same governor. Custard needs gentle, even heat to set smoothly.',
        modules: {},
        parts: { 0: 'Gas: the gas supply.', 1: 'Gas governor: holds the gas at the set pressure for the whole range.', 2: 'Burner ring: the ring under the water bath.',
          3: 'Water bath: a pan of water that cooks the custard gently.', 4: 'Custard base: eggs, milk and sugar, stirred in the bowl.', 5: 'Custard: shows how it sets.',
          6: 'Back burner: the second burner, off for now.', 7: 'Sauce pan: a pan on the back burner.', 8: 'Sauce: shows how the sauce cooks.' },
        notes: ['Tip: when a fresh batch fails the same way as the last one, the batch is not to blame. Look at what comes before it.',
          'Symptom table: custard that sets too hard. Causes: anything from the gas to the bowl.'] } },
      { herring: 'Custard base', move: 'upstream' }),

    // Two trays from one bowl in one oven: the good tray clears what they share.
    job('k-cookies', [['Low cookies', 'steady'], ['Top cookies', 'dim'], ['Oven gauge', 'steady']], { title: 'One tray stays pale',
      story: 'The low cookies come out golden, but the top cookies are pale every time. The oven gauge reads right. The pale ones sit on my new baking tray. I think the new tray is no good.',
      parts: [p('supply', 0, 1, 'Oven'), p('regulator', 1, 1, 'Thermostat', [0]), p('meter', 2, 0, 'Oven gauge', [1]), p('wire', 2, 1, 'Top element', [1]), p('wire', 3, 1, 'New tray', [3]),
        p('wire', 2, 2, 'Low element', [1]), p('wire', 3, 2, 'Old tray', [5]), p('supply', 0, 3, 'Dough'), p('wire', 1, 3, 'Scoop', [7]), p('wire', 2, 3, 'Top batch', [8]), p('wire', 3, 3, 'Chill', [9]),
        p('wire', 2, 4, 'Low batch', [8]), p('and', 4, 1, 'Top bake', [4, 10]), p('and', 4, 2, 'Low bake', [6, 11]), p('load', 5, 1, 'Top cookies', [12]), p('load', 5, 2, 'Low cookies', [13])],
      modules: [], fault: [3, 'weak'],
      manual: {
        system: 'The thermostat holds the oven at its setting, and the oven gauge reads the middle shelf. An element at the top heats the top of the oven and one at the bottom heats the bottom, and each baking tray passes that heat to the cookies on it. The dough is scooped into two batches, and the top batch waits in the fridge before it bakes. Each tray bakes only as well as the weaker of two things: its heat and its dough.',
        modules: {},
        parts: { 0: 'Oven: the oven.', 1: 'Thermostat: holds the oven at its setting.', 2: 'Oven gauge: reads the middle shelf.', 3: 'Top element: heats the top of the oven.',
          4: 'New tray: the new baking tray, on the top rack.', 5: 'Low element: heats the bottom of the oven.', 6: 'Old tray: the old baking tray, on the low rack.',
          7: 'Dough: one bowl of cookie dough.', 8: 'Scoop: portions the dough.', 9: 'Top batch: the dough for the top tray.', 10: 'Chill: the top batch waiting in the fridge.',
          11: 'Low batch: the dough for the low tray.', 12: 'Top bake: needs the heat through the new tray and the top batch.',
          13: 'Low bake: needs the heat through the old tray and the low batch.', 14: 'Top cookies: how the top tray comes out.', 15: 'Low cookies: how the low tray comes out.' },
        notes: ['Tip: compare two trays from one bowl and one oven. The good one rules out whatever they share, and shows what right looks like.',
          'Symptom: one tray pale, the other right. Check only what the pale tray has to itself.'] } },
      { herring: 'New tray', move: 'compare', compare: 1 }),

    // The oven control holds the oven steady from any gas feed, so a good oven hides a starved supply.
    job('k-hob', [['Stockpot', 'dim'], ['Oven gauge', 'steady']], { title: 'Lazy stove flames',
      story: 'The stockpot takes forever to boil, and the front flame looks lazy. The oven gauge reads right, so the gas must be fine. Something must be clogging the front flame.',
      parts: [p('supply', 0, 1, 'Street main'), p('wire', 1, 1, 'Service pipe', [0]), p('wire', 2, 1, 'Gas meter', [1]), p('wire', 3, 1, 'Kitchen pipe', [2]),
        p('regulator', 4, 0, 'Oven control', [3]), p('meter', 5, 0, 'Oven gauge', [4]),
        p('switch', 4, 1, 'Front knob', [3], { on: 1 }), p('wire', 5, 1, 'Front flame', [6]), p('load', 6, 1, 'Stockpot', [7]),
        p('switch', 4, 2, 'Back knob', [3], { on: 0 }), p('wire', 5, 2, 'Back flame', [9]), p('load', 6, 2, 'Kettle', [10])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'Gas comes from the main under the street through a buried line to the meter on the outside wall, and the kitchen pipe takes it on to the range. The oven control holds the oven at its setting as long as some gas comes in, and the oven gauge reads the oven. The burners on top have no such control: each knob lets gas to its own burner, which burns whatever reaches it. The front burner is on under the stockpot. The back burner is off, with the kettle on it.',
        modules: {},
        parts: { 0: 'Street main: the gas main under the street.', 1: 'Service pipe: the buried pipe from the street to the meter.', 2: 'Gas meter: the meter in its box on the outside wall.',
          3: 'Kitchen pipe: from the meter to the range.', 4: 'Oven control: holds the oven at its setting as long as some gas comes in.', 5: 'Oven gauge: reads the oven.',
          6: 'Front knob: the knob for the front burner, on high.', 7: 'Front flame: the front burner and its ring of gas holes.', 8: 'Stockpot: shows how it comes to a boil.',
          9: 'Back knob: the knob for the back burner, off.', 10: 'Back flame: the back burner and its ring of gas holes.', 11: 'Kettle: the kettle on the back burner.' },
        notes: ['Tip: a control that keeps things steady can hide trouble before it. A good oven tells you nothing about the gas behind it.',
          'Symptom: a burner slow, the oven fine. Causes: anything from the street to the burner.'] } },
      { herring: 'Front flame', move: 'hidden' }),

    // Every amount is right; only watching how the heat behaves shows where it starts to surge.
    job('k-sauce', [['Hollandaise', 'flickering']], { title: 'Hollandaise splits again',
      story: 'The hollandaise sauce has split three times tonight. It goes grainy partway through, every time. The yolks must be off.',
      parts: [p('supply', 0, 0, 'Yolks'), p('supply', 0, 2, 'Gas'), p('wire', 1, 2, 'Sauce burner', [1]), p('wire', 2, 2, 'Water bath', [2]), p('and', 3, 1, 'Thicken', [3, 0]),
        p('supply', 3, 0, 'Butter'), p('and', 4, 1, 'Add butter', [4, 5]), p('load', 5, 1, 'Hollandaise', [6]), p('switch', 1, 3, 'Back burner', [1], { on: 0 }), p('load', 2, 3, 'Soup', [8])],
      modules: [], fault: [2, 'noisy'],
      manual: {
        system: 'The gas feeds every burner on the range. One burner heats a pan of simmering water, and the bowl of yolks sits over it. The yolks are whisked over that heat until they thicken, and then warm butter is whisked in a little at a time. The sauce comes together only with gentle heat, good yolks and butter that goes in evenly. The back burner, when it is lit, heats the soup from the same gas.',
        modules: {},
        parts: { 0: 'Yolks: egg yolks, from the new case.', 1: 'Gas: the gas supply to the range.', 2: 'Sauce burner: the burner under the pan of water, on low.',
          3: 'Water bath: the pan of simmering water under the bowl.', 4: 'Thicken: the yolks whisked over the heat. Needs both the heat and the yolks.',
          5: 'Butter: melted butter, kept warm by the stove.', 6: 'Add butter: the butter whisked in. Needs both the thickened yolks and the butter.', 7: 'Hollandaise: shows how it holds together.',
          8: 'Back burner: the second burner, off for now.', 9: 'Soup: the pot of soup on the back burner.' },
        notes: ['Tip: when the amount of heat is right and the result is still uneven, watch how it behaves over time.',
          'Symptom table: a sauce that splits partway. Causes: anything from the gas to the butter.'] } },
      { herring: 'Yolks', move: 'shape' }),

    // A long recipe with one bad result at the end and nothing to taste in between: check the middle.
    job('k-rice', [['Rice bowl', 'dim']], { title: 'Crunchy rice',
      story: 'Every rice bowl comes out crunchy in the middle, though I follow the package to the letter. Maybe the rice jar sat too long and the rice went stale.',
      parts: [p('supply', 0, 0, 'Rice jar'), p('wire', 1, 0, 'Rinse', [0]), p('supply', 0, 2, 'Kettle'), p('wire', 1, 2, 'Measure', [2]), p('and', 2, 1, 'Pot', [1, 3]),
        p('wire', 3, 1, 'Boil', [4]), p('wire', 4, 1, 'Simmer', [5], { b: 1 }), p('wire', 5, 1, 'Steam rest', [6], { b: 1 }), p('wire', 6, 1, 'Fluff', [7]), p('load', 7, 1, 'Rice bowl', [8])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'Rice and water are measured into the pot, and the pot needs both. It is brought to a boil, then cooked on a low heat under the lid, and rested off the heat to finish in its own steam. Then it is fluffed and served. Each step only passes on what it was given, so a step that falls short shows in every step after it.',
        modules: {},
        parts: { 0: 'Rice jar: long-grain rice.', 1: 'Rinse: washes the starch off.', 2: 'Kettle: the cooking water.', 3: 'Measure: two cups of water to each cup of rice.',
          4: 'Pot: needs both the rice and the water.', 5: 'Boil: brings the pot to a boil.', 6: 'Simmer: cooks the rice on a low heat under the lid. Checking it costs one more, as the lid has to come off.',
          7: 'Steam rest: the rice resting in its own steam. Checking it costs one more.', 8: 'Fluff: loosens the grains with a fork.', 9: 'Rice bowl: shows how it came out.' },
        notes: ['Tip: on a long recipe with one bad result at the end, check the middle step first. Each check rules out half of what is left.',
          'Symptom table: rice hard in the middle. Causes: anything from the jar to the fork.'] } },
      { herring: 'Rice jar', move: 'split' }),

    // The amount is right and the dough is patchy: only a close look at each step shows where it starts.
    job('k-dough', [['Dough', 'flickering']], { title: 'Patchy bread dough',
      story: 'The bread dough comes out with dry floury patches in it, even after ten minutes in the mixer. We bought new flour and it made no difference.',
      parts: [p('supply', 0, 0, 'Flour'), p('wire', 1, 0, 'Weigh', [0]), p('supply', 0, 2, 'Water'), p('wire', 1, 2, 'Pour', [2]), p('and', 2, 1, 'Mix bowl', [1, 3]),
        p('supply', 0, 3, 'Mixer motor'), p('switch', 1, 3, 'Speed dial', [5], { on: 1 }), p('wire', 2, 3, 'Gearbox', [6]), p('wire', 3, 3, 'Dough hook', [7]),
        p('and', 4, 2, 'Knead', [4, 8]), p('load', 5, 2, 'Dough', [9])],
      modules: [], fault: [8, 'gappy'],
      manual: {
        system: 'Flour is weighed and water poured into the mix bowl, which needs both. The motor runs whenever the mixer is on, the speed dial picks the gear, and the gearbox turns the hook that hangs in the bowl. Kneading needs both what is in the bowl and a hook that keeps turning through it. How much dough comes out depends on what went in; how evenly it is mixed depends on every step that turns it.',
        modules: {},
        parts: { 0: 'Flour: bread flour.', 1: 'Weigh: the flour weighed out.', 2: 'Water: the dough water.', 3: 'Pour: the water poured in.', 4: 'Mix bowl: needs both the flour and the water.',
          5: 'Mixer motor: runs at one speed while the mixer is on.', 6: 'Speed dial: picks the gear, set for bread dough.', 7: 'Gearbox: turns the shaft under the mixer head.',
          8: 'Dough hook: the hook that works the dough in the bowl.', 9: 'Knead: needs both the filled bowl and the turning hook.', 10: 'Dough: shows how it came out.' },
        notes: ['Tip: when the amount is right and the result is uneven, a quick taste tells you nothing. Take a close look at each step in turn.',
          'Symptom table: patchy dough. Causes: anything from the flour to the hook.'] } },
      { herring: 'Flour', move: 'shape' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
