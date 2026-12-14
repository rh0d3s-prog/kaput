/* Signal set: Baking and pastry (docs/plan-shops.md, Wave B, rank 7; design sheet docs/shops/baking.md).
   Breads, cakes, cookies, pastry and sugar work on the kitchen skin: leavening, yeast and proofing, fat temperature,
   gluten, measuring and sugar crystals. The four baking jobs in src/sigpacks/8-kitchen.js (yeast killed by hot water,
   a custard on a hot regulator, a cold top element, a loose mixer hook) are not repeated. Written without sense clues:
   the kitchen skin's senses are thin until engine task E2. Easiest first, grades 1 to 4. Each job is { id, skin,
   says, rig, herring?, scene, move, grade, questions?, how }, as in src/sigpacks/8-cooking.js; grade is the planned
   grade (1 Trainee, 2 Apprentice, 3 Practitioner, 4 Senior), to be checked against real players. how is the
   how-it-works card shown in the Field manual after the job is solved. Job ids are stable: saved progress is keyed by
   them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'bk-muffin': 'A home baker filling two trays for a school bake sale, blueberry muffins and chocolate chip cookies, baked side by side in the same oven. The cookies come out golden and just right. The muffins come out flat and dense, with tops that never domed. The muffin recipe is new, cut from a magazine last week.',
    'bk-rolls': 'A neighborhood bakery making dinner rolls for a holiday order. The rolls are mixed, divided and set to rise in the proof box by the back door, the one the bakers use every day. A spare proof box stands at the far wall, switched off. This week the rolls come out of the oven small and tight, though the dough is mixed the same way as always.',
    'bk-souffle': 'A home cook making a cheese souffle for a dinner party, from a classic recipe. The cheese sauce base is made first and left to cool a little. The egg whites are beaten by hand in the biggest bowl in the kitchen, then folded into the base. The souffle barely rises above the rim of the dish and comes out heavy.',
    'bk-cookie': 'A home baker making chocolate chip cookies from the recipe on the bag of chips. This time the dough looked glossy and soft, and the cookies spread into thin, greasy disks with dark, crisp rims. The baker was in a hurry and had the dough mixed in ten minutes. A new box of baking soda was opened for this batch.',
    'bk-bread': 'A home baker who makes a sandwich loaf every Saturday, from a recipe pinned inside the cupboard door. Since the cold weather came, the loaf has come out squat and dense, with a tight crumb. The recipe gives an hour for the first rise and forty minutes for the second, and the baker goes by the timer.',
    'bk-pie': 'A cafe that bakes quiche and apple pie every morning from one batch of flour and cold butter. The quiche crust is mixed by hand, and the pie crust in the food processor, to save time on the bigger batch. The quiche crust is flaky and tender. The apple pie crust is hard and tough, and customers leave it on the plate.',
    'bk-angel': 'A home baker making an angel food cake for a birthday, with eggs found at the back of the fridge. The whites are beaten to soft peaks, the sugar goes in slowly, and the flour is folded in gently. The cake comes out low and chewy, and it has pulled away from the sides by the time it has cooled upside down on a bottle. The baker follows the same routine as for every other cake.',
    'bk-cake': 'A small bakery known for its lemon pound cake, baked in loaf pans in a gas oven. This month the cakes come out dense, heavy and a little greasy, with a tight, damp crumb. The owner wants the oven thermostat replaced, at a price a repair company quoted over the phone. A new baker started this month and has the batter made before the oven is hot.',
    'bk-icing': 'A cake shop making Swiss meringue buttercream for a row of wedding cakes. The sugar and egg whites are warmed together over a pot of simmering water, then whipped to a meringue, and soft butter is beaten in a piece at a time. The cake layers bake from the same sack of sugar and come out fine. The buttercream tastes sweet and rich, but it feels gritty on the tongue and will not spread smooth.',
    'bk-bagel': 'A small bagel shop in its first month, with a secondhand mixer bought at auction. The dough is stiff, as bagel dough is, and the recipe gives the flour in cups. The mixer grinds along, stops partway through kneading, then starts again a minute later. The bagels come out uneven, smooth on one tray and rough and torn on the next, though every batch leaves the proof box at the same size.',
    'bk-croissant': 'A French bakery that layers butter into its croissant dough by hand on a long marble bench. The dough is made the day before and rests overnight in the cooler. The butter is pounded into a flat slab and folded into the dough, then rolled and folded three times. The croissants rise and brown on time, but inside, some are full of open layers and others are bready and tight, with streaks of butter.',
    'bk-caramel': 'A pastry kitchen making salted caramel sauce for a dessert menu on the back burner, while pastry cream cooks on the front. The sugar and water boil in the same heavy pan every day. Tonight the caramel has turned gritty and cloudy three times. Each time the cook poured it out and started again with fresh sugar and water, and each new batch went the same way.'
  };
  var MOVES = { 'bk-muffin': 'free', 'bk-rolls': 'flip', 'bk-souffle': 'twoneeds', 'bk-cookie': 'guess', 'bk-bread': 'split', 'bk-pie': 'compare',
    'bk-angel': 'walk', 'bk-cake': 'ports', 'bk-icing': 'shape', 'bk-bagel': 'hidden', 'bk-croissant': 'shape', 'bk-caramel': 'upstream' };
  var GRADES = { 'bk-muffin': 1, 'bk-rolls': 2, 'bk-souffle': 2, 'bk-cookie': 2, 'bk-bread': 2, 'bk-pie': 3, 'bk-angel': 3, 'bk-cake': 3, 'bk-icing': 3,
    'bk-bagel': 4, 'bk-croissant': 4, 'bk-caramel': 4 };
  // The work order: questions the baker can be asked, and what they answer.
  var QUESTIONS = {
    'bk-muffin': [['When did you last bake muffins?', 'Before the summer. Most of what I needed was at the back of the cupboard.'], ['Do the trays swap racks?', 'Yes, halfway through, so both get the same heat.']],
    'bk-rolls': [['Is the proof box warm?', 'It feels warm when I open it. I do not look at the dial.'], ['Has the spare been used lately?', 'Not since the summer. It worked then.']],
    'bk-souffle': [['Which bowl do you use for the whites?', 'The big plastic one. It is the bowl I use most.'], ['Is the base the usual recipe?', 'Yes, the same one I always make.']],
    'bk-cookie': [['How long was the butter in the microwave?', 'A full minute, at full power.'], ['Did you chill the dough?', 'No. The recipe does not ask for it.']],
    'bk-bread': [['Where does the dough rise?', 'On the counter by the window, under a towel.'], ['How big does it get?', 'I do not look. I go by the timer.']],
    'bk-pie': [['How long does the food processor run?', 'Until the dough pulls together in a ball on the blade.'], ['Is the pie dough rested?', 'An hour in the fridge, the same as the quiche dough.']],
    'bk-angel': [['How old are the eggs?', 'About three weeks. They were at the back of the fridge.'], ['Is the tube pan new?', 'Yes, a nonstick one. The old one was plain metal.']],
    'bk-cake': [['When does the butter come out of the cooler?', 'When the new baker arrives, just before mixing.'], ['Does anything else bake poorly?', 'Only the cakes. The cookies seem fine, but they bake for less time.']],
    'bk-icing': [['How long do the whites sit over the water?', 'About two minutes, until they feel warm.'], ['Was the butter soft?', 'Soft enough to press, as always.']],
    'bk-bagel': [['How is the flour measured?', 'With a cup, straight from the bag, and leveled with a knife.'], ['Does the mixer stop with other doughs?', 'We only make bagels with it.']],
    'bk-croissant': [['Where is the butter kept?', 'In the freezer, so it is good and firm for the slab.'], ['How warm is the proof?', 'About 78 degrees, the same as always.']],
    'bk-caramel': [['How is the pan cleaned between batches?', 'A quick rinse under the tap. There is no time to scrub it.'], ['Do you stir the sugar?', 'Only at the start, before it boils.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'bk-muffin': ['How baking powder makes muffins rise',
      'Baking powder is baking soda mixed with a dry acid. When it gets wet and hot, the two react and make carbon dioxide, and the bubbles lift the batter. In an open can, damp air sets the reaction off slowly over the months, and the powder loses its lift.\n\n' +
      'The cookies came out right in the same oven, so the oven was ruled out at once. A test of the baking powder found the trouble: it had very little lift left. A baker tests it by stirring a spoonful into hot water. Fresh powder fizzes hard at once.\n\n' +
      'Write the date on the can when you open it, and replace it every six months or so.'],
    'bk-rolls': ['How a proof box helps dough rise',
      'Yeast works fastest when it is warm, around 80 degrees F, and dough rises best in damp air that keeps its skin soft. A proof box is a cabinet that holds that warmth and damp. In a cool box the same dough rises far less in the same time.\n\n' +
      'Switching on the spare box and moving the rolls to it was the easy test. The rolls rose well there, so the yeast, the mix and the oven were ruled out at once, and only the box by the door was left. A passing cart had knocked its dial down, so it ran cool.\n\n' +
      'Keep a thermometer in each proof box, and proof by how big the dough gets, not only by the timer.'],
    'bk-souffle': ['Why egg whites will not beat stiff',
      'Beaten egg whites trap air in a foam of stretched egg protein. A souffle rises because that air swells in the oven heat. A trace of fat, from a speck of yolk or an oily bowl, keeps the proteins from linking up, and the whites stay soft and runny.\n\n' +
      'A souffle needs two things, the base and the whites, and then the heat. The base tasted right, so that left the whites, and they had not been beaten stiff. Plastic bowls hold a film of oil even after washing. A quick peek in the oven late in the bake does far less harm than people think.\n\n' +
      'Beat whites in a clean metal or glass bowl, wiped with a little lemon juice or vinegar.'],
    'bk-cookie': ['Why butter temperature shapes a cookie',
      'Butter for cookies is softened to about 65 degrees F: cool, and just soft enough to dent with a finger. Beaten with sugar, it traps tiny air pockets that hold the dough up as it bakes. Butter warmed until it starts to melt cannot hold air, and the dough slumps and spreads as soon as it warms in the oven.\n\n' +
      'The baker blamed the new baking soda, so it was tested first: the butter was already too soft before the soda went in. The minute in the microwave had half melted the butter. Fresh baking soda does not spread a cookie like this.\n\n' +
      'Leave butter on the counter for about an hour, or cut it in cubes so it warms faster. If it does go too soft, chill the dough for an hour before baking.'],
    'bk-bread': ['Why dough rises slowly in a cold kitchen',
      'Yeast slows down sharply as it gets cooler. Dough that doubles in an hour at 78 degrees F can take two hours or more at 65 degrees F. A recipe time assumes a warm kitchen, so the dough itself is the better guide. It is ready when it has about doubled and a floured finger leaves a dent that springs back slowly.\n\n' +
      'Checking the middle of the recipe first cut the search in half. The kneaded dough was right and the dough after the first rise was not, so the trouble was the first rise. The yeast was fine. The dough had too little time in the cold.\n\n' +
      'In winter, let dough rise in the oven with only the light on, or beside a bowl of hot water, and go by size, not time.'],
    'bk-pie': ['Why a pie crust turns tough',
      'A tender crust is flour, cold fat, and just enough water and mixing to hold it together. Flour and water make gluten, and every extra turn of a blade or a hand makes more of it. A little gluten holds the crust together, and too much makes it hard and chewy.\n\n' +
      'The quiche crust came from the same flour and butter and was tender, so those were ruled out, and the good crust showed what right tastes like. A taste after the food processor found the pie dough already worked too far. Running the blade until the dough balls up is far too long.\n\n' +
      'Pulse in short bursts and stop while the dough still looks like coarse crumbs. Then press it together by hand.'],
    'bk-angel': ['Why angel food cake needs a bare pan',
      'Angel food cake has no fat and no baking powder. It rises on the air beaten into egg whites, and it clings to the sides of the pan as it climbs. It cools upside down, hanging from the pan, until the foam has set.\n\n' +
      'Walking the recipe in order found the trouble at the pan: the batter tasted right going in, and the cake fell after it. A greased or nonstick pan gives the batter nothing to grip, so it slips, sinks and turns dense as it cools. Eggs a few weeks old beat up as well as fresh ones.\n\n' +
      'Use a plain aluminum tube pan with no coating, and never grease it.'],
    'bk-cake': ['How creaming lifts a pound cake',
      'A classic pound cake has little or no baking powder. Its lift comes from creaming: butter at about 65 degrees F, beaten with sugar, traps a great many tiny air pockets. In the oven those pockets swell with steam and give the cake its fine, light crumb.\n\n' +
      'The owner wanted a new thermostat, but the heat coming out of the closed oven was right, so the oven was ruled out without opening it. The new baker was creaming butter straight from the cooler, with no time on the counter. Cold butter is too hard to hold air, so the batter went in heavy, and nothing later could put the air back.\n\n' +
      'Take the butter out an hour before mixing, and cream until the mix is pale and fluffy.'],
    'bk-icing': ['Why Swiss meringue buttercream turns gritty',
      'Swiss meringue buttercream starts with egg whites and sugar stirred over simmering water. The sugar has to dissolve completely, which takes until the whites reach about 160 degrees F and feel smooth between two fingers. Grains left undissolved stay in the buttercream, and no amount of beating melts them later.\n\n' +
      'A taste at each step said the sweetness and richness were right all along. Only a close look found the grit, and it started over the water: the whites came off after two minutes, still grainy. Cold butter makes buttercream look curdled, but more beating fixes that, and it never feels gritty.\n\n' +
      'Rub a drop of the warm whites between your fingers. Keep stirring over the water until you feel no grains.'],
    'bk-bagel': ['Why a stiff dough stops a mixer',
      'A mixer motor has an overload switch that stops it when it works too hard, then lets it start again once it cools. Bagel dough is already stiff, and extra flour makes it stiffer than the mixer can turn. A cup of flour dipped and packed holds up to a quarter more than a cup spooned in lightly.\n\n' +
      'The proof box brings every batch to the same rise, so the size of the bagels could not show how stiff the dough was. A check on the scale before the mixer found far too much flour going in. The mixer was doing its job, stopping when overloaded, which left the dough kneaded in fits and starts. A new mixer would have stopped the same way.\n\n' +
      'Weigh flour for bread. A cup spooned in lightly is about 4.25 ounces.'],
    'bk-croissant': ['Why the butter has to bend, not break',
      'A croissant is dozens of thin layers of dough and butter. They form only if the butter stays in one sheet as it is rolled and folded. Butter straight from the freezer cannot bend: it cracks into pieces under the rolling pin. Where it breaks, two layers of dough touch and bake into one, and the crumb turns bready.\n\n' +
      'Every step tasted done, so a taste could not help. A close look along the way found the uneven layers starting at the butter slab, before the folds. The proof was cool enough, and the butter stayed put in the oven.\n\n' +
      'Keep butter for croissants in the cooler, not the freezer. It is ready when it bends without cracking, at about 55 to 60 degrees F.'],
    'bk-caramel': ['Why caramel turns gritty',
      'A sugar syrup is sugar dissolved in water. As it boils down, it holds far more sugar than cold water could, and it wants to turn back into crystals. One stray crystal, from a grain on the side of the pan or a dirty spoon, can start a chain that turns the whole pot gritty.\n\n' +
      'Each fresh batch went the same way, because the trouble came before it: the pan was only rinsed, and dried sugar from the last batch clung to its sides. Every new syrup picked up those grains and turned gritty. Fresh sugar could never fix that.\n\n' +
      'Wash the pan well between batches. While the syrup boils, brush the sides of the pan with a wet pastry brush, or cover it for a minute so the steam washes them down.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'kitchen'; var j = { id: id, skin: 'kitchen', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'baking', area: 'Kitchen', shop: 'baking', title: 'Baking and pastry', blurb: 'Breads, cakes, cookies, pastry and caramel. When a bake comes out wrong, taste along the recipe to find the step where it first went off.', jobs: [

    // 1. The cookies in the same oven clear the heat: only the muffin side is left.
    job('bk-muffin', [['Muffins', 'dim'], ['Cookies', 'steady']], { title: 'Flat muffins',
      story: 'The muffins come out flat and dense. The cookies baked beside them are just right. Maybe the oven runs cool on one side.',
      parts: [p('supply', 0, 2, 'Oven'), p('wire', 1, 2, 'Oven heat', [0]), p('supply', 1, 0, 'Dough'), p('and', 2, 1, 'Cookie bake', [2, 1]), p('load', 3, 1, 'Cookies', [3]),
        p('supply', 0, 4, 'Baking powder'), p('wire', 1, 4, 'Batter', [5]), p('and', 2, 3, 'Muffin bake', [1, 6]), p('load', 3, 3, 'Muffins', [7])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The oven heats both trays at once. The cookie dough is mixed in its own bowl. The muffin batter makes its own lift: gas bubbles that form in it as it bakes. Each tray bakes only as well as the weaker of two things: the heat, and what is on the tray.',
        modules: {},
        parts: { 0: 'Oven: the home oven, set for both trays.', 1: 'Oven heat: the heat reaching the trays.', 2: 'Dough: the cookie dough, mixed this morning.',
          3: 'Cookie bake: needs both the heat and the dough.', 4: 'Cookies: the cookies as they come out.', 5: 'Baking powder: from the can in the cupboard.',
          6: 'Batter: flour, sugar, milk and eggs, stirred with the baking powder.', 7: 'Muffin bake: needs both the heat and the batter.', 8: 'Muffins: the muffins as they come out.' },
        notes: ['Tip: look at the finished trays first. The one that came out right rules out everything it shares with the other.',
          'Symptom: one tray flat, the other in the same oven fine. Check what the two do not share.'] } },
      { herring: 'Oven' }),

    // 2. Switch in the spare proof box: if the rolls rise there, everything the two share is fine.
    job('bk-rolls', [['Rolls', 'dim']], { title: 'Flat dinner rolls',
      story: 'The dinner rolls come out small and tight. We mix them the same as always. The baker thinks the new case of yeast is not working.',
      parts: [p('supply', 0, 1, 'Yeast'), p('wire', 1, 1, 'Mix', [0]), p('wire', 2, 1, 'Divide', [1]), p('switch', 3, 0, 'Door box', [2], { on: 1 }), p('wire', 4, 0, 'Door rise', [3], { s: 1 }),
        p('switch', 3, 2, 'Spare box', [2], { on: 0 }), p('wire', 4, 2, 'Spare rise', [5], { s: 1 }), p('or', 5, 1, 'Rack', [4, 6], { s: 1 }), p('wire', 6, 1, 'Bake', [7], { s: 1 }), p('load', 7, 1, 'Rolls', [8])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The yeast is mixed into the dough, and the dough is divided into rolls. The trays rise in a proof box, a warm, damp cabinet, before they bake. There are two proof boxes: the one by the door, which is on, and the spare, which is off. The rolls rise in whichever box is on, or in the better one if both are.',
        modules: {},
        parts: { 0: 'Yeast: instant yeast, from the new case.', 1: 'Mix: flour, water, milk, butter and the yeast, mixed smooth.', 2: 'Divide: the dough cut and rounded into rolls.',
          3: 'Door box: the proof box by the back door, on.', 4: 'Door rise: the rolls rising in the box by the door. The box stays shut while they rise, so they cannot be tasted here.', 5: 'Spare box: the spare proof box at the far wall, off.',
          6: 'Spare rise: the rolls rising in the spare box, which stays shut too.', 7: 'Rack: the rolls go straight to the oven from whichever box they rose in.', 8: 'Bake: the deck oven. The rolls cannot be tasted until they come out.',
          9: 'Rolls: the rolls as they come out.' },
        notes: ['Tip: when there is a spare, switch to it. If that works, everything the two share is ruled out.',
          'Symptom: rolls small and tight. Causes: anything from the yeast to the oven.'] } },
      { herring: 'Yeast' }),

    // 3. A souffle needs the base and the whites, then the heat: check each input.
    job('bk-souffle', [['Souffle', 'dim']], { title: 'Souffle will not rise',
      story: 'The souffle barely rises and comes out heavy. I opened the oven once to peek, and everyone says that is what sinks a souffle.',
      parts: [p('supply', 0, 0, 'Milk'), p('wire', 1, 0, 'Cheese base', [0]), p('supply', 0, 2, 'Eggs'), p('wire', 1, 2, 'Separate', [2]), p('wire', 2, 2, 'Whip', [3]),
        p('and', 3, 1, 'Fold', [1, 4]), p('supply', 3, 3, 'Oven'), p('and', 4, 2, 'Bake', [5, 6]), p('load', 5, 2, 'Souffle', [7])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The cheese base is milk, butter, flour and cheese, cooked thick. The egg whites are separated from the yolks and beaten until they hold stiff peaks. The whites are folded into the base, and the dish goes into a hot oven. The souffle rises only with both a good base and well beaten whites, and only in a hot oven.',
        modules: {},
        parts: { 0: 'Milk: whole milk for the base.', 1: 'Cheese base: the thick cheese sauce.', 2: 'Eggs: large eggs from the store.', 3: 'Separate: the whites parted from the yolks.',
          4: 'Whip: the whites beaten until they hold stiff peaks.', 5: 'Fold: needs both the base and the whites.', 6: 'Oven: the oven, at the recipe setting.',
          7: 'Bake: needs both the folded mix and the heat.', 8: 'Souffle: the souffle as it comes out.' },
        notes: ['Tip: a step that needs two things works only when both arrive. Check both of them before you blame the step.',
          'Symptom: a souffle that will not rise. Causes: the base, the whites or the oven.'] } },
      { herring: 'Oven' }),

    // 4. The baker blames the new baking soda: test the guess first, then go on along the bowl.
    job('bk-cookie', [['Cookies', 'steady']], { title: 'Cookies spread flat',
      story: 'The cookies spread into thin, greasy disks. Same recipe as always. I opened a new box of baking soda, so maybe it is too strong.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Butter'), p('wire', 1, 1, 'Soften', [0]), p('wire', 2, 1, 'Beat in sugar', [1]), p('wire', 3, 1, 'Baking soda', [2]), p('wire', 4, 1, 'Flour', [3]),
        p('wire', 5, 1, 'Scoop', [4]), p('wire', 6, 1, 'Bake', [5]), p('load', 7, 1, 'Cookies', [6])],
      modules: [], fault: [1, 'high'],
      manual: {
        system: 'Butter is brought to room temperature, then beaten with sugar until light. Baking soda and the eggs go in, then the flour, and the dough is scooped onto trays. The cookies bake for ten minutes. Each step passes on what it was given, and a step that goes too far shows in every step after it.',
        modules: {},
        parts: { 0: 'Butter: salted butter from the fridge.', 1: 'Soften: the butter brought to room temperature, cool and just soft when pressed.',
          2: 'Beat in sugar: the butter beaten with white and brown sugar.', 3: 'Baking soda: the dough once the baking soda and the eggs are in.', 4: 'Flour: the flour and the chips, stirred in.',
          5: 'Scoop: the dough scooped onto trays.', 6: 'Bake: ten minutes in the oven.', 7: 'Cookies: the cookies as they come out.' },
        notes: ['Tip: the baker\'s guess is a lead, not a fact. Taste where it points before you change the recipe.',
          'Symptom: cookies that spread flat. Causes: anything from the butter to the oven.'] } },
      { herring: 'Baking soda' }),

    // 5. A long recipe with one bad result: taste the middle first.
    job('bk-bread', [['Loaf', 'dim']], { title: 'Dense winter loaf',
      story: 'The loaf comes out squat and dense since the cold weather came. Same recipe every week. I think this new jar of yeast is the trouble.',
      parts: [p('supply', 0, 1, 'Flour'), p('wire', 1, 1, 'Yeast', [0]), p('wire', 2, 1, 'Mix', [1]), p('wire', 3, 1, 'Knead', [2]), p('wire', 4, 1, 'Bulk rise', [3]),
        p('wire', 5, 1, 'Final rise', [4]), p('wire', 6, 1, 'Bake', [5]), p('load', 7, 1, 'Loaf', [6])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'Yeast is mixed into flour, water and salt, and the dough is kneaded smooth. It rises once in the bowl until about doubled, then it is shaped and rises again in the pan. The loaf bakes until it sounds hollow when tapped. Each step passes on what it was given, so a step that falls behind shows in every step after it.',
        modules: {},
        parts: { 0: 'Flour: bread flour from the store.', 1: 'Yeast: instant yeast, from the new jar.', 2: 'Mix: the flour, water, salt and yeast mixed.',
          3: 'Knead: ten minutes of kneading by hand.', 4: 'Bulk rise: the first rise, in the bowl on the counter, for the hour the recipe gives.',
          5: 'Final rise: the shaped loaf rising in the pan on top of the warming oven.', 6: 'Bake: forty minutes in the oven.', 7: 'Loaf: the loaf as it comes out.' },
        notes: ['Tip: on a long recipe with one bad result at the end, taste the middle first. Each taste rules out half of what is left.',
          'Symptom: a dense loaf. Causes: anything from the flour to the oven.'] } },
      { herring: 'Yeast' }),

    // 6. Two crusts from one batch of flour and butter: the good one clears what they share.
    job('bk-pie', [['Apple pie', 'steady'], ['Quiche', 'steady']], { title: 'Tough pie crust',
      story: 'The apple pie crust comes out hard and tough. The quiche crust from the same flour is tender. We changed the brand of butter last week, so maybe that is it.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Flour'), p('wire', 1, 1, 'Butter', [0]), p('wire', 2, 0, 'Hand mixing', [1]), p('wire', 3, 0, 'Ice water', [2]), p('wire', 4, 0, 'Rest', [3]),
        p('load', 5, 0, 'Quiche', [4]), p('wire', 2, 2, 'Machine mixing', [1]), p('wire', 3, 2, 'Cold water', [6]), p('wire', 4, 2, 'Chill', [7]), p('wire', 5, 2, 'Roll out', [8]),
        p('wire', 6, 2, 'Bake', [9]), p('load', 7, 2, 'Apple pie', [10])],
      modules: [], fault: [6, 'high'],
      manual: {
        system: 'Flour and cold butter are weighed out for both crusts each morning. The quiche dough is rubbed together by hand, brought together with ice water and rested. The pie dough is pulsed in the food processor until it looks like coarse crumbs, then water goes in, and it is chilled, rolled and baked. Each step passes on what it was given, and a step that goes too far shows in every step after it.',
        modules: {},
        parts: { 0: 'Flour: all-purpose flour, weighed out for both crusts.', 1: 'Butter: cold butter in cubes, the new brand.', 2: 'Hand mixing: the quiche dough rubbed together by hand.',
          3: 'Ice water: a few spoons of ice water for the quiche dough.', 4: 'Rest: an hour in the fridge.', 5: 'Quiche: the quiche crust as it is served.',
          6: 'Machine mixing: the flour and butter pulsed in the food processor.', 7: 'Cold water: water added to the pie dough.', 8: 'Chill: an hour in the fridge.',
          9: 'Roll out: the dough rolled and settled into the pie plate.', 10: 'Bake: the pie baked until golden.', 11: 'Apple pie: the pie crust as it is served.' },
        notes: ['Tip: compare two crusts from one batch. The good one rules out whatever they share, and shows what right tastes like.',
          'Symptom: one crust tough, the other from the same flour fine. Check only what the tough crust has to itself.'] } },
      { herring: 'Butter' }),

    // 7. Walk the recipe in order; the oven costs one more to check.
    job('bk-angel', [['Cake', 'dim']], { title: 'Angel food cake falls',
      story: 'The angel food cake comes out low and chewy, not tall and light. I think the eggs were too old to beat up well.',
      parts: [p('supply', 0, 1, 'Eggs'), p('wire', 1, 1, 'Beat', [0]), p('wire', 2, 1, 'Sugar', [1]), p('supply', 2, 3, 'Flour'), p('and', 3, 2, 'Fold', [2, 3]),
        p('wire', 4, 2, 'Cake pan', [4]), p('wire', 5, 2, 'Bake', [5], { b: 1 }), p('wire', 6, 2, 'Cool', [6]), p('load', 7, 2, 'Cake', [7])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'Egg whites are beaten to soft peaks, and the sugar is beaten in a spoonful at a time. The flour is folded in by hand, and the batter goes into a tube pan. The cake bakes, then cools upside down so it hangs while it sets. Each step passes on what it was given, so a step that falls behind shows in every step after it.',
        modules: {},
        parts: { 0: 'Eggs: a dozen egg whites.', 1: 'Beat: the whites beaten to soft peaks.', 2: 'Sugar: the sugar beaten in slowly.', 3: 'Flour: cake flour, sifted.',
          4: 'Fold: needs both the beaten whites and the flour.', 5: 'Cake pan: a tube pan, made ready the way the baker always does it.',
          6: 'Bake: the oven, at the recipe setting. Checking it costs one more, as the oven door has to open.', 7: 'Cool: the cake cooling upside down on a bottle.',
          8: 'Cake: the cake as it is served.' },
        notes: ['Tip: walk the recipe in order and taste as you go. The trouble sits between the last step that tastes right and the first that does not.',
          'Symptom: a cake that rises, then falls. Causes: anything from the eggs to the cooling.'] } },
      { herring: 'Eggs' }),

    // 8. Read what comes out of the closed oven before paying for a thermostat.
    job('bk-cake', [['Pound cake', 'dim']], { title: 'Dense pound cake',
      story: 'Our pound cake comes out dense and heavy, batch after batch. The oven must run cold. A repair company quoted us for a new thermostat.',
      parts: [p('supply', 0, 1, 'Gas'), p('regulator', 1, 1, 'Thermostat', [0]), p('wire', 2, 1, 'Oven heat', [1]), p('supply', 0, 3, 'Butter'), p('wire', 1, 3, 'Butter softening', [3]),
        p('wire', 2, 3, 'Beat in sugar', [4]), p('wire', 3, 3, 'Eggs', [5]), p('wire', 4, 3, 'Flour', [6]), p('and', 5, 2, 'Bake', [2, 7]), p('wire', 6, 2, 'Cool', [8]), p('load', 7, 2, 'Pound cake', [9])],
      modules: [{ id: 'oven', name: 'Oven', line: 'The gas oven, door shut. The heat it gives can be checked from outside; open it to reach the thermostat.', parts: [1, 2] }],
      fault: [4, 'weak'],
      manual: {
        system: 'The gas oven has a thermostat that holds it at the dial setting. Butter is left out to come to room temperature, then beaten with sugar until pale and fluffy, and the eggs and the flour go in. The cake bakes with both the oven heat and the batter, then cools in the pan. The heat that reaches the cake can be read from outside the closed oven.',
        modules: { oven: 'Oven: the thermostat and the heat it gives. The heat can be read with the door shut; open it to reach the thermostat.' },
        parts: { 0: 'Gas: the gas supply to the oven.', 1: 'Thermostat: holds the oven at the dial setting.', 2: 'Oven heat: the heat the oven gives the cakes.',
          3: 'Butter: unsalted butter from the morning delivery, kept in the cooler.', 4: 'Butter softening: the butter left out until it is cool and just soft when pressed.',
          5: 'Beat in sugar: butter and sugar beaten together until pale and fluffy, about five minutes.', 6: 'Eggs: the eggs beaten in one at a time.',
          7: 'Flour: the flour and lemon zest folded in.', 8: 'Bake: needs both the oven heat and the batter.', 9: 'Cool: the cakes cooling in their pans.',
          10: 'Pound cake: the cake as it is sliced.' },
        notes: ['Tip: check the heat a closed oven gives before you open it or pay for a repair. If the heat is right, the oven is fine.',
          'Symptom: a dense cake. Causes: the oven, or the batter before it went in.'] } },
      { herring: 'Thermostat' }),

    // 9. Every step tastes right; only a close look along the way says where the grit starts.
    job('bk-icing', [['Buttercream', 'flickering'], ['Layers', 'steady']], { title: 'Gritty buttercream',
      story: 'The buttercream feels gritty and will not spread smooth. The cake layers are fine. Maybe the butter was too cold and the buttercream curdled.',
      parts: [p('supply', 0, 1, 'Sugar'), p('wire', 1, 0, 'Cake batter', [0]), p('wire', 2, 0, 'Bake', [1]), p('load', 3, 0, 'Layers', [2]), p('wire', 1, 2, 'Whites', [0]),
        p('wire', 2, 2, 'Dissolve sugar', [4]), p('wire', 3, 2, 'Whip', [5]), p('wire', 4, 2, 'Butter', [6]), p('wire', 5, 2, 'Vanilla', [7]), p('load', 6, 2, 'Buttercream', [8])],
      modules: [], fault: [5, 'noisy'],
      manual: {
        system: 'The sugar feeds both the cake layers and the buttercream. For the buttercream, egg whites and sugar are stirred together over simmering water until the sugar dissolves, then whipped into a meringue. Soft butter and vanilla are beaten in last. A taste says how sweet and rich a step is, and a close look over time shows how smooth it is.',
        modules: {},
        parts: { 0: 'Sugar: fine white sugar, from one sack.', 1: 'Cake batter: the batter for the layers.', 2: 'Bake: the layers baked and cooled.', 3: 'Layers: the cake layers.',
          4: 'Whites: egg whites and sugar in a metal bowl.', 5: 'Dissolve sugar: the bowl stirred over simmering water until the sugar dissolves.',
          6: 'Whip: the warm whites whipped to a stiff meringue.', 7: 'Butter: soft butter beaten in a piece at a time.', 8: 'Vanilla: vanilla and a pinch of salt.',
          9: 'Buttercream: the buttercream on the cakes.' },
        notes: ['Tip: when each step tastes right and the result is still off, a quick taste tells you nothing. Take a close look at each step in turn.',
          'Symptom: gritty buttercream, cake layers fine. Causes: anything on the buttercream side.'] } },
      { herring: 'Butter' }),

    // 10. The proof box evens every batch, so the bagels say nothing about the dough before it; the mixer is the victim.
    job('bk-bagel', [['Bagels', 'flickering']], { title: 'Mixer keeps stopping',
      story: 'The bagels come out uneven, and the mixer keeps stopping and starting again. It is secondhand. I think the mixer is worn out and I need a new one.',
      parts: [p('supply', 0, 1, 'Flour'), p('wire', 1, 1, 'Measure', [0]), p('limit', 2, 1, 'Mixer', [1], { max: 2 }), p('wire', 3, 1, 'Knead', [2]), p('regulator', 4, 1, 'Proof box', [3]),
        p('wire', 5, 1, 'Shape', [4]), p('wire', 6, 1, 'Bake', [5]), p('load', 7, 1, 'Bagels', [6])],
      modules: [], fault: [1, 'high'],
      manual: {
        system: 'Flour is measured out by the cup and mixed with water, salt and yeast into a stiff dough. The mixer kneads it, and its motor stops to protect itself when the dough is stiffer than it is built for, then starts again. The kneaded dough is held in the proof box until it has risen to a set size. The bagels are shaped, boiled and baked.',
        modules: {},
        parts: { 0: 'Flour: bagel flour from the sack.', 1: 'Measure: the flour, measured out by the cup.',
          2: 'Mixer: the secondhand mixer, built for this recipe. A safety switch stops the motor when the dough is too stiff.', 3: 'Knead: the dough kneaded until smooth.',
          4: 'Proof box: holds the dough until it has risen to a set size, so every batch comes out the same.', 5: 'Shape: the dough rolled into rings and boiled.',
          6: 'Bake: the bagels baked on boards, then on the stone.', 7: 'Bagels: the bagels as they come out.' },
        notes: ['Tip: a step that evens things out makes everything after it look alike. A check after it tells you nothing about what went in.',
          'Symptom: uneven bagels and a mixer that stops and starts. Causes: anything from the flour to the oven.'] } },
      { herring: 'Mixer' }),

    // 11. Fresh syrup goes gritty the same way: the trouble is before it.
    job('bk-caramel', [['Caramel', 'flickering'], ['Pastry cream', 'steady']], { title: 'Caramel keeps going gritty',
      story: 'The caramel keeps turning gritty and cloudy, batch after batch. The pastry cream next to it is smooth. We start a fresh syrup every time, and it goes the same way.',
      parts: [p('supply', 0, 2, 'Gas'), p('switch', 1, 1, 'Back burner', [0], { on: 1 }), p('wire', 2, 1, 'Saucepan', [1]), p('wire', 3, 1, 'Syrup', [2]), p('wire', 4, 1, 'Boil', [3]),
        p('wire', 5, 1, 'Add cream', [4]), p('load', 6, 1, 'Caramel', [5]), p('switch', 1, 3, 'Front burner', [0], { on: 1 }), p('wire', 2, 3, 'Milk pot', [7]),
        p('wire', 3, 3, 'Thicken', [8]), p('load', 4, 3, 'Pastry cream', [9])],
      modules: [], fault: [2, 'noisy'], kills: [{ p: 3 }],
      manual: {
        system: 'The gas feeds both burners. On the back burner, sugar and water go into a heavy pan and boil until the syrup turns amber, then warm cream is stirred in. On the front burner, milk is cooked with yolks and starch into pastry cream. Sugar that boils clear and smooth makes a smooth caramel.',
        modules: {},
        parts: { 0: 'Gas: the gas supply.', 1: 'Back burner: on, under the caramel.', 2: 'Saucepan: the heavy pan used for the caramel every day.',
          3: 'Syrup: a fresh batch of sugar and water, stirred to wet the sugar.', 4: 'Boil: the syrup boiling until amber.', 5: 'Add cream: warm cream and salt stirred in.',
          6: 'Caramel: the caramel sauce as it is served.', 7: 'Front burner: on, under the pastry cream.', 8: 'Milk pot: the milk heating.',
          9: 'Thicken: yolks, sugar and starch whisked in until thick.', 10: 'Pastry cream: the pastry cream as it is served.' },
        notes: ['Tip: when a fresh batch goes wrong the same way as the last one, the batch is not to blame. Look at what comes before it.',
          'Symptom: gritty caramel, pastry cream smooth. Causes: anything on the caramel side.'] } },
      { herring: 'Syrup' }),

    // 12. Every step tastes done: only a close look along the way finds where the layers go wrong.
    job('bk-croissant', [['Croissants', 'flickering']], { title: 'Bready croissants',
      story: 'Our croissants come out uneven inside, some flaky and some bready, though they brown fine. I think the proof is too warm and the butter melts out.',
      parts: [p('supply', 0, 1, 'Flour'), p('wire', 1, 1, 'Dough', [0]), p('supply', 0, 3, 'Butter'), p('wire', 1, 3, 'Butter slab', [2]), p('and', 2, 2, 'Lock in', [1, 3]),
        p('wire', 3, 2, 'Folds', [4]), p('wire', 4, 2, 'Cut', [5]), p('wire', 5, 2, 'Proof', [6]), p('wire', 6, 2, 'Bake', [7]), p('load', 7, 2, 'Croissants', [8])],
      modules: [], fault: [3, 'gappy'],
      manual: {
        system: 'The dough is mixed the day before and rests overnight in the cooler. Butter is pounded into a flat slab, then locked into the dough, and the two are rolled and folded three times to make thin layers. The croissants are cut, shaped, proofed and baked. A taste says how done a step is, and only a close look over time shows whether the layers are even.',
        modules: {},
        parts: { 0: 'Flour: French bread flour.', 1: 'Dough: the dough, mixed and rested overnight in the cooler.', 2: 'Butter: European-style butter, of good quality at any temperature.',
          3: 'Butter slab: the butter pounded out flat, ready to lock in.', 4: 'Lock in: needs both the dough and the butter slab.',
          5: 'Folds: three rounds of rolling and folding.', 6: 'Cut: the dough cut into triangles and rolled up.', 7: 'Proof: two hours in the proof box.',
          8: 'Bake: the deck oven.', 9: 'Croissants: the croissants as they are sold.' },
        notes: ['Tip: when each step tastes done and the result is still uneven, take a close look over time, step by step.',
          'Symptom: croissants flaky in places and bready in others. Causes: anything from the flour to the oven.'] } },
      { herring: 'Proof' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
