/* Signal set: In the kitchen. Recipes as process chains, in the kitchen skin: how each step comes along is the
   signal. Easiest first. Each job is { id, skin, says, rig, herring?, scene, move, questions? }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'k-loaf': 'A home baker with a recipe that has worked for years. For a week every loaf has come out dense and squat, with a pale crust. The oven thermometer reads exactly what the recipe says. The only new thing in the kitchen is a kettle that boils much faster than the old one.',
    'k-sauce': 'A small bistro on a busy night, and the hollandaise has split three times. The cook whisks butter into egg yolks over a pan of simmering water, the way they always have. The burners were serviced last week, and the pan gauge needle will not sit still.',
    'k-pizza': 'A cafe that started selling pizza this month, baked on a thick stone in an ordinary oven. The cheese bubbles and browns, but the base comes out pale, bendy and wet in the middle. The oven light goes off at the right temperature after about ten minutes, and the first pizza goes in straight away. A stone this thick takes a long time to soak up the heat.',
    'k-custard': 'A hotel kitchen making custard for the Sunday lunch. The custard is cooked in a water bath on one ring, the gentle way, from a recipe the kitchen has used for ten years. Since a gas fitter swapped a part on the range last week, every batch has curdled and turned grainy. The back burner is off, and nothing else is cooking.',
    'k-cookies': 'A home baker doing a big batch for a school fair, two trays at a time. The cookies on the low rack come out golden and crisp, and the ones on the top rack come out pale and soft, from the same bowl of dough. The oven has an element at the top and one at the bottom. The oven gauge sits on the middle shelf and reads the setting.',
    'k-hob': 'A family kitchen with a gas range, the meter in a box on the outside wall. Last month the street was dug up to lay new water pipes, right over the gas line to the house. Since then the hob flames are small and soft, and the stockpot takes twice as long to boil. The oven bakes as well as ever, and its own control holds it at the setting whatever the gas does.',
    'k-rice': 'A student apartment with a new set of pans from a discount store. The rice is rinsed, measured with the same cup of water as always, brought to the boil and turned down low with the lid on. The new lid sits a little loose and rattles. After cooking, the rice rests off the heat and is fluffed with a fork.',
    'k-dough': 'A bakery stand mixer on its third batch of the day. The dough comes out with dry, floury streaks through it, though it is the right size and the right weight. The mixer hums steadily at the set speed. The hook slides onto a shaft under the head and is held by a pin, and it has come off for washing twice a day for years.'
  };
  var QUESTIONS = {
    'k-pizza': [['How long does the oven heat before the first pizza?', 'About ten minutes, until the light goes off.'], ['Is the second pizza any better?', 'A little, and the last ones of the night are the best.']],
    'k-cookies': [['Do you swap the trays halfway?', 'No. They go in and come out on the same racks.'], ['Does one tray alone come out right?', 'I have not tried. I always bake two at a time for the fair.']],
    'k-dough': [['Does the mixer slow down?', 'No. It hums along at the same speed the whole time.'], ['How old is the mixer?', 'Eleven years. It has been taken apart for washing twice a day all that time.']],
    'k-loaf': [['How do you warm the water for the yeast?', 'Straight from the new kettle, the way I always did with the old one.'], ['Is the yeast fresh?', 'A new packet, bought this week.'],
      ['How long do you let it rise?', 'An hour, the same as ever.']],
    'k-sauce': [['When does it split?', 'Partway through adding the butter, usually.'], ['Has anything changed in the kitchen?', 'The burners were serviced last week. The flames look the same to me.'],
      ['Same eggs as usual?', 'Same supplier, same eggs.']],
    'k-custard': [['When did it start?', 'Last Sunday, the first service after the gas fitter came.'], ['Has the recipe changed?', 'Same recipe for ten years, and the same supplier for the eggs.']],
    'k-hob': [['When did it start?', 'Right after the street was dug up.'], ['Does the oven take longer too?', 'No, the oven is as good as ever.']],
    'k-rice': [['Is it the same rice as before?', 'Same brand, same bag size.'], ['What changed recently?', 'I bought a new set of pans with lids.']]
  };
  // Planned grade (docs/plan-shops.md section 3).
  var GRADES = { 'k-loaf': 1, 'k-pizza': 2, 'k-custard': 2, 'k-cookies': 2, 'k-hob': 2, 'k-sauce': 3, 'k-rice': 3, 'k-dough': 4 };
  // Portions (rig.portions in src/signal.js): how many tastes and close looks the dish allows. One more than a full
  // proof needs up to grade 3, exactly what it needs at grade 4.
  var PORTIONS = { 'k-loaf': 3, 'k-pizza': 4, 'k-custard': 3, 'k-cookies': 3, 'k-hob': 4, 'k-sauce': 3, 'k-rice': 6, 'k-dough': 5 };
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
      'The fast new kettle made the water much hotter than the old one, and hot water kills yeast. Active dry yeast likes water around 105 to 115 degrees F, and much above 130 starts to kill it. With most of the yeast dead, the dough barely rose and the loaf came out dense. Its crust was pale, and the oven was right all along, as the thermometer said. A baker proof tests the yeast: a spoonful in warm water with a pinch of sugar should foam within ten minutes.\n\n' +
      'Measure the water temperature, or test it on your wrist. It should feel barely warm, not hot.'],
    'k-pizza': ['Why a pizza stone needs a long preheat',
      'The oven dial holds the air in the oven at its setting, and the gauge reads that air. Heat reaches the topping from the hot air above. The base cooks from below, through the stone, which has to soak up heat first. A thick stone holds a lot of heat once it is hot, which is what crisps the base.\n\n' +
      'The oven light went off when the air was hot, after about ten minutes, but a thick stone takes far longer to heat through. The topping browned in the hot air while the cold stone could not cook the base, so it came out pale and soggy. The dough was not the problem. A cook checks the stone itself with an infrared thermometer, or bakes one test base after a longer preheat and compares.\n\n' +
      'Preheat a thick pizza stone for 45 minutes to an hour. The oven ready light tells you about the air, not the stone.'],
    'k-custard': ['How custard sets, and why it curdles',
      'Gas comes in, and the gas governor holds it at a set pressure for every burner on the range. The burner heats a water bath, and the water bath cooks the custard gently, because water in an open pan cannot get much hotter than boiling. Egg proteins thicken the custard as they warm, and set smooth if they warm slowly.\n\n' +
      'The new governor was letting through too much gas pressure, so the burner ran far hotter than the recipe expects. The bath boiled hard and the custard overheated. Above about 180 degrees F, egg proteins tighten into grainy curds, which is scrambled egg. Fresh bases and fresh eggs curdled the same way. A qualified gas fitter checks the burner pressure with a gauge at the test point on the range and sets the governor right.\n\n' +
      'Gas work is for a qualified fitter. If you smell gas, leave, and call the gas company from outside.'],
    'k-cookies': ['Why one rack bakes and the other does not',
      'An oven thermostat holds the air at its setting by switching the elements on and off, and the gauge on the middle shelf reads that air. A typical oven has an element at the top and one at the bottom. Each rack gets most of its heat from the nearer element, plus the hot air around it.\n\n' +
      'The top element was failing and giving off weak heat, so the top tray baked pale and soft while the low tray browned. Both trays came from the same bowl, which rules out the dough, and the gauge in the middle read right because the bottom element and the thermostat kept the air warm. A technician watches the elements glow during preheat. A dull or patchy element, or a meter test with the oven unplugged, confirms it.\n\n' +
      'Swap and turn the trays halfway through baking. Even a healthy oven has hot and cool spots.'],
    'k-hob': ['How an oven control can hide low gas',
      'Gas reaches the house through the service pipe at the meter. The kitchen pipe takes it to the oven and the hob. The oven has a thermostat that holds its setting, burning longer when the gas is weak. The hob has no such control: each burner jet burns whatever pressure reaches it.\n\n' +
      'The street works had damaged the service pipe and narrowed it, so less gas reached the house. The oven made up for it by burning longer, and baked as well as ever. The hob flames, with nothing to make up the shortfall, were small and lazy. A clogged hob jet would affect only one burner, not all of them. A gas engineer measures the pressure at the meter outlet with a gauge. Low pressure there, with normal pressure from the street, points at the service pipe.\n\n' +
      'Never dig near a gas line or work on one yourself. If you smell gas, leave, and call from outside.'],
    'k-sauce': ['How hollandaise holds together',
      'Hollandaise is an emulsion: tiny drops of butter held apart in egg yolk and water. The flame heats a pan of simmering water, and the bowl of yolks sits over it. Whisking breaks the butter into droplets, and the yolks coat each one so it cannot join the others. That needs gentle, steady heat.\n\n' +
      'After the service, the burner was surging, and the pan heat rose and fell, as the wobbling gauge showed. Each surge overheated the yolks, which cooked and let go of the butter, and the sauce split. Fresh yolks failed the same way. A cook watches the flame for lifting or pulsing. A gas fitter then checks the burner setup and pressure that were changed in the service.\n\n' +
      'If hollandaise starts to split, take it off the heat at once and whisk in a spoonful of cold water or a fresh yolk.'],
    'k-rice': ['How rice cooks by absorption',
      'Rice and water are measured into the pot. It is brought to the boil, then turned to a low simmer under a lid. The rice absorbs the water while the lid traps the steam, then rests off the heat so the steam finishes the grains evenly. The amount of water is set so the rice absorbs nearly all of it.\n\n' +
      'The loose, rattling lid let steam escape during the simmer, so water boiled away before the rice could absorb it. The grains ran out of water with their centers still hard. The rice from the jar was fine: stale rice is a little drier, but it cooks soft with the right water. A cook checks the lid seal, or weighs the pot before and after to see how much water escaped.\n\n' +
      'With a loose lid, lay a clean towel or foil under it to seal it, and do not lift it while the rice cooks.'],
    'k-dough': ['How a mixer kneads dough',
      'Flour and water go into the bowl. The motor runs at the speed set on the dial, and the gearbox turns the dough hook, which slides onto a shaft and is held by a pin. Kneading folds and stretches the dough until every bit of flour is wet and the gluten forms.\n\n' +
      'The hook coupling had worn from years of being taken off for washing, so the hook kept slipping on the shaft. The motor hummed steadily, but the hook stopped and started in the dough, leaving dry patches it never worked through. New flour could not help, because it was never the problem. A baker watches the hook under load, not the motor, and checks the pin and the slot for wear and play.\n\n' +
      'Unplug a mixer before you touch the hook. A worn pin or hook is a cheap part.']
  };

  SC.addSet({ id: 'kitchen', area: 'Kitchen', title: 'In the kitchen', blurb: 'When a recipe fails, the step that shows it is rarely the step that caused it.', jobs: [

    // Too-hot water hurts the yeast before it ever meets the flour; the oven is cleared by its thermometer.
    job('k-loaf', [['Loaf', 'dim'], ['Thermometer', 'steady']], { title: 'The loaf will not rise',
      story: 'Every loaf this week has come out flat and dense, with a pale crust. The thermometer says the oven is just right. Maybe the oven is going.',
      parts: [p('supply', 0, 0, 'Yeast packet'), p('wire', 1, 0, 'Bloom step', [0]), p('supply', 0, 1, 'Flour'), p('and', 2, 0, 'Dough', [1, 2]), p('wire', 3, 0, 'Proving', [3]),
        p('supply', 0, 2, 'Oven'), p('regulator', 1, 2, 'Oven dial', [5]), p('meter', 2, 2, 'Thermometer', [6]), p('and', 4, 1, 'Bake', [4, 6]), p('load', 5, 1, 'Loaf', [8])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'The yeast is woken in warm water first, then mixed with the flour into a dough. The dough proves, rising as the yeast works, and then bakes. The oven dial holds the oven at its setting, and the thermometer reads it. A loaf is only as risen as the weakest step that went into it.',
        modules: {},
        parts: { 0: 'Yeast packet: dried yeast.', 1: 'Bloom step: the yeast stirred into warm water to wake it up.', 2: 'Flour: bread flour.', 3: 'Dough: needs both the woken yeast and the flour.',
          4: 'Proving: the dough rising before it bakes.', 5: 'Oven: the oven.', 6: 'Oven dial: holds the oven at its setting.', 7: 'Thermometer: reads the oven.',
          8: 'Bake: needs both the proved dough and the hot oven.', 9: 'Loaf: shows how it all came out.' },
        notes: ['Tip: taste and look at each step in order. The step where it first falls short is the one to fix.',
          'Symptom table: a flat loaf with a good oven. Causes: tired yeast, a step that harms it, or too short a rise.'] } },
      { herring: 'Oven', move: 'walk' }),

    // The base needs heat through the stone and a good dough; the browned topping clears the oven.
    job('k-pizza', [['Topping', 'steady'], ['Oven gauge', 'steady'], ['Crust', 'dim']], { title: 'Soggy pizza base',
      story: 'The topping browns nicely and the oven gauge reads right, but the crust is pale and soggy underneath. The dough recipe must be off.',
      parts: [p('supply', 0, 1, 'Oven'), p('regulator', 1, 1, 'Oven dial', [0]), p('meter', 2, 0, 'Oven gauge', [1]), p('wire', 2, 1, 'Top heat', [1]),
        p('load', 3, 0, 'Topping', [3]), p('wire', 2, 2, 'Preheat', [1]), p('wire', 3, 2, 'Stone', [5]), p('supply', 0, 3, 'Dough'), p('wire', 1, 3, 'Stretch', [7]),
        p('and', 4, 2, 'Bake base', [6, 8]), p('load', 5, 2, 'Crust', [9])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The oven dial holds the oven at its setting, and the oven gauge reads it. Heat reaches the topping from above, and reaches the base through the stone, which must soak up heat for a while before it can pass it on. The dough is stretched and laid on the stone. The base bakes only as well as the lesser of the heat through the stone and the dough.',
        modules: {},
        parts: { 0: 'Oven: the oven.', 1: 'Oven dial: holds the oven at its setting.', 2: 'Oven gauge: reads the oven.', 3: 'Top heat: the heat that browns the topping.',
          4: 'Topping: cheese and sauce on top.', 5: 'Preheat: the time the stone spends in the hot oven before the first pizza.', 6: 'Stone: passes its heat into the base.',
          7: 'Dough: pizza dough.', 8: 'Stretch: the dough stretched out by hand.', 9: 'Bake base: needs both the stone heat and the dough.', 10: 'Crust: the base as it comes out.' },
        notes: ['Tip: when a step needs two things, check both. The browned topping clears the oven.',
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
        notes: ['Tip: when a fresh batch fails the same way as the last one, the batch is the victim. Look at what is feeding it.',
          'Symptom table: custard that sets too hard. Causes: too much heat reaching it, anywhere from the gas to the bath.'] } },
      { herring: 'Custard base', move: 'upstream' }),

    // Two trays from one bowl in one oven: the good tray clears what they share.
    job('k-cookies', [['Low tray', 'steady'], ['Top tray', 'dim'], ['Oven gauge', 'steady']], { title: 'One tray stays pale',
      story: 'Two trays of cookies in the same oven: the low tray comes out golden, but the top tray is pale every time. The oven gauge reads right. I think the dough is uneven.',
      parts: [p('supply', 0, 1, 'Oven'), p('regulator', 1, 1, 'Thermostat', [0]), p('meter', 2, 0, 'Oven gauge', [1]), p('wire', 2, 1, 'Top element', [1]), p('wire', 3, 1, 'Top rack', [3]),
        p('wire', 2, 2, 'Low element', [1]), p('wire', 3, 2, 'Low rack', [5]), p('supply', 0, 3, 'Dough'), p('wire', 1, 3, 'Scoop', [7]), p('wire', 2, 3, 'Top batch', [8]), p('wire', 3, 3, 'Low batch', [8]),
        p('and', 4, 1, 'Top bake', [4, 9]), p('and', 4, 2, 'Low bake', [6, 10]), p('load', 5, 1, 'Top tray', [11]), p('load', 5, 2, 'Low tray', [12])],
      modules: [], fault: [3, 'weak'],
      manual: {
        system: 'The thermostat holds the oven at its setting, and the oven gauge reads it. The top element heats the top rack and the low element heats the low rack. The dough is scooped into two batches, one for each tray. Each tray bakes only as well as the lesser of its rack heat and its batch.',
        modules: {},
        parts: { 0: 'Oven: the oven.', 1: 'Thermostat: holds the oven at its setting.', 2: 'Oven gauge: reads the middle shelf.', 3: 'Top element: heats the top of the oven.',
          4: 'Top rack: the top shelf.', 5: 'Low element: heats the bottom of the oven.', 6: 'Low rack: the low shelf.', 7: 'Dough: one bowl of cookie dough.', 8: 'Scoop: portions the dough.',
          9: 'Top batch: the dough for the top tray.', 10: 'Low batch: the dough for the low tray.', 11: 'Top bake: needs the top rack heat and the top batch.',
          12: 'Low bake: needs the low rack heat and the low batch.', 13: 'Top tray: how the top tray comes out.', 14: 'Low tray: how the low tray comes out.' },
        notes: ['Tip: two trays from one bowl in one oven are a pair. Whatever they share is cleared, and the good tray shows what right looks like.',
          'Symptom: one tray pale, the other right. Check only what the pale tray has to itself.'] } },
      { herring: 'Dough', move: 'compare', compare: 1 }),

    // The oven control holds the oven steady from any gas feed, so a good oven hides a starved supply.
    job('k-hob', [['Stockpot', 'dim'], ['Oven gauge', 'steady']], { title: 'Lazy hob flames',
      story: 'The stockpot takes forever to boil and the hob flames look lazy, but the oven gauge reads spot on, so the gas must be fine. The hob jet must be clogged.',
      parts: [p('supply', 0, 1, 'Gas meter'), p('wire', 1, 1, 'Service pipe', [0]), p('wire', 2, 1, 'Kitchen pipe', [1]), p('regulator', 3, 0, 'Oven control', [2]),
        p('meter', 4, 0, 'Oven gauge', [3]), p('wire', 3, 1, 'Hob pipe', [2]), p('wire', 4, 1, 'Hob jet', [5]), p('load', 5, 1, 'Stockpot', [6])],
      modules: [{ id: 'meter', name: 'Meter box', line: 'The gas meter and the service pipe, in a box on the outside wall.', parts: [0, 1] }],
      fault: [1, 'weak'],
      manual: {
        system: 'Gas enters at the meter box, where the gas meter and the service pipe bring it to the house. The kitchen pipe takes it to the oven control and to the hob pipe. The oven control holds the oven at its setting from any live gas feed, and the oven gauge reads the oven. The hob has no such control: the hob jet burns whatever reaches it. The meter box is closed, but the service pipe outlet can be read from outside.',
        modules: { meter: 'Meter box: gas meter and service pipe. Port: the service pipe outlet.' },
        parts: { 0: 'Gas meter: the gas meter.', 1: 'Service pipe: the pipe from the meter box to the house.', 2: 'Kitchen pipe: feeds the oven and the hob.',
          3: 'Oven control: holds the oven at its setting from any live gas feed.', 4: 'Oven gauge: reads the oven.', 5: 'Hob pipe: kitchen pipe to the hob.',
          6: 'Hob jet: the jet under the stockpot burner.', 7: 'Stockpot: shows how it comes to the boil.' },
        notes: ['Tip: a control that holds its output steady hides what feeds it. A good oven says nothing about the gas behind it.',
          'Symptom: hob slow, oven fine. Check everything the hob shares with the oven, before the oven control.'] } },
      { herring: 'Hob jet', move: 'hidden' }),

    // Every amount is right; only watching how the heat behaves shows where it starts to surge.
    job('k-sauce', [['Sauce', 'flickering'], ['Pan gauge', 'flickering']], { title: 'The sauce keeps splitting',
      story: 'The hollandaise has split three times tonight. The pan gauge needle wobbles, and the sauce goes grainy partway through. The yolks must be off.',
      parts: [p('supply', 0, 0, 'Gas'), p('regulator', 1, 0, 'Flame', [0]), p('wire', 2, 0, 'Pan heat', [1]), p('meter', 3, 0, 'Pan gauge', [2]),
        p('supply', 0, 2, 'Yolks'), p('wire', 1, 2, 'Whisking', [4]), p('and', 3, 1, 'Emulsify', [2, 5]), p('load', 4, 1, 'Sauce', [6])],
      modules: [], fault: [2, 'noisy'],
      manual: {
        system: 'The gas feeds the burner, and the flame control holds it at the set size. The pan carries that heat to the bowl, and the pan gauge reads it. The yolks are whisked in, and the sauce comes together only with both gentle heat and steady whisking. Heat that surges makes it split.',
        modules: {},
        parts: { 0: 'Gas: the gas supply.', 1: 'Flame: the burner control, holds the flame size.', 2: 'Pan heat: the simmering pan under the bowl.', 3: 'Pan gauge: reads the pan.',
          4: 'Yolks: egg yolks.', 5: 'Whisking: the cook whisking.', 6: 'Emulsify: the sauce coming together.', 7: 'Sauce: shows how it holds.' },
        notes: ['Tip: when the amount of heat is right and the result is still uneven, watch how it behaves over time.',
          'Symptom table: a sauce that splits partway. Causes: surging heat, or whisking that stops and starts.'] } },
      { herring: 'Yolks', move: 'shape' }),

    // A long recipe with one bad result at the end and nothing to taste in between: check the middle.
    job('k-rice', [['Rice bowl', 'dim']], { title: 'Crunchy rice',
      story: 'Every rice bowl comes out crunchy in the middle, though I follow the packet to the letter. Maybe the rice in the rice jar has gone stale.',
      parts: [p('supply', 0, 0, 'Rice jar'), p('wire', 1, 0, 'Rinse', [0]), p('supply', 0, 2, 'Kettle'), p('wire', 1, 2, 'Measure', [2]), p('and', 2, 1, 'Pot', [1, 3]),
        p('wire', 3, 1, 'Boil', [4]), p('wire', 4, 1, 'Simmer', [5], { b: 1 }), p('wire', 5, 1, 'Steam rest', [6], { b: 1 }), p('wire', 6, 1, 'Fluff', [7]), p('load', 7, 1, 'Rice bowl', [8])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'Rice and water are measured into the pot, and the pot needs both. It is brought to the boil, then cooked on a low heat under the lid, and rested off the heat to finish in its own steam. Then it is fluffed and served. Each step only passes on what it was given, so a step that falls short shows in every step after it.',
        modules: {},
        parts: { 0: 'Rice jar: long-grain rice.', 1: 'Rinse: washes the starch off.', 2: 'Kettle: the cooking water.', 3: 'Measure: one cup of water to each cup of rice.',
          4: 'Pot: needs both the rice and the water.', 5: 'Boil: brings the pot to the boil.', 6: 'Simmer: cooks the rice on a low heat under the lid. Checking it costs one more, as the lid has to come off.',
          7: 'Steam rest: the rice resting in its own steam. Checking it costs one more.', 8: 'Fluff: loosens the grains with a fork.', 9: 'Rice bowl: shows how it came out.' },
        notes: ['Tip: on a long recipe with one bad result at the end, check the middle step first. Each check halves what is left.',
          'Symptom table: rice hard in the middle. Causes: too little water, too little heat, or steam lost along the way.'] } },
      { herring: 'Rice jar', move: 'split' }),

    // The amount is right and the dough is patchy: only a close look at each step shows where it starts.
    job('k-dough', [['Dough', 'flickering']], { title: 'Patchy bread dough',
      story: 'The bread dough comes out with dry floury patches in it, even after ten minutes in the mixer. We bought new flour and it made no difference.',
      parts: [p('supply', 0, 0, 'Flour'), p('wire', 1, 0, 'Weigh', [0]), p('supply', 0, 2, 'Water'), p('wire', 1, 2, 'Pour', [2]), p('and', 2, 1, 'Mix bowl', [1, 3]),
        p('switch', 3, 1, 'Speed dial', [4], { on: 1 }), p('wire', 4, 1, 'Gearbox', [5]), p('wire', 5, 1, 'Dough hook', [6]), p('wire', 6, 1, 'Knead', [7]), p('load', 7, 1, 'Dough', [8])],
      modules: [], fault: [7, 'gappy'],
      manual: {
        system: 'Flour is weighed and water poured into the mix bowl, which needs both. The speed dial runs the mixer, and the gearbox turns the dough hook. The hook works the dough through the knead, and the dough shows how it came out. How much dough comes out depends on what went in; how evenly it is mixed depends on every step that turns it.',
        modules: {},
        parts: { 0: 'Flour: bread flour.', 1: 'Weigh: the flour weighed out.', 2: 'Water: the dough water.', 3: 'Pour: the water poured in.', 4: 'Mix bowl: needs both the flour and the water.',
          5: 'Speed dial: runs the mixer at the set speed.', 6: 'Gearbox: turns the shaft under the mixer head.', 7: 'Dough hook: slides onto the mixer shaft and is held by a pin.',
          8: 'Knead: the dough worked smooth.', 9: 'Dough: shows how it came out.' },
        notes: ['Tip: when the amount is right and the result is uneven, a quick taste says nothing. Take a close look at each step in turn.',
          'Symptom table: patchy dough. Causes: a step that keeps missing bits, or lumps from the start.'] } },
      { herring: 'Flour', move: 'shape' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
