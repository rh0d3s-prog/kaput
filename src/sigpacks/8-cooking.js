/* Signal set: Home cooking (docs/plan-shops.md, Wave A, grades 1 to 3; design sheet docs/shops/cooking.md).
   Stovetop and oven cooking on the kitchen skin: pasta, soups, sauces, a roast, a braise, a sear and pancakes. Baking
   is Wave B and stays out. Written without sense clues: the kitchen skin's senses are thin until engine task E2.
   Easiest first. Each job is { id, skin, says, rig, herring?, scene, move, grade, questions?, how }, as in
   src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee, 2 Apprentice, 3 Practitioner), to be checked
   against real players. how is the how-it-works card shown in the Field manual after the job is solved.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'ck-pasta': 'A small apartment kitchen with a four-burner gas stove. Dinner is spaghetti with a tomato sauce, the sauce on the front burner and the spaghetti on the back. The spaghetti is a brand the cook has not tried before. It went in as soon as the water was bubbling, and the timer was set for the minutes printed on the box. The sauce tastes just right, and the spaghetti is still chalky in the middle.',
    'ck-soup': 'A family kitchen on a weeknight, and a pot of tomato soup from a recipe that has worked for years. The soup tastes flat, as if something is missing, though it is hot and smooth. It is winter, and the tomatoes came from the supermarket. The cook measures everything with the same spoons and never tastes the pot until it is in the bowl.',
    'ck-stock': 'A home kitchen with an older gas range. A big pot of chicken stock sits on the back burner, and it has been creeping toward a boil for over an hour. The front burner is off, and the kettle sits on it, cold. The stock pot is new, wide and heavy, and it covers the whole grate.',
    'ck-stirfry': 'A home cook making a chicken stir-fry in a wok on the big burner. At the end, a spoonful of cornstarch stirred into cold water goes in to thicken the sauce, the way the recipe says. The box of cornstarch has sat in the cupboard for a couple of years. The sauce pools in the bowl, thin and watery.',
    'ck-onion': 'A cafe kitchen with two soups on the lunch menu, tomato and French onion, both made from one big pot of beef stock. The tomato soup tastes right and sells well. The onion soup tastes thin and flat, and customers leave it half eaten. A new cook took over the onion soup this week and gets it done well before the lunch rush.',
    'ck-chili': 'A home cook who makes a big pot of chili every Sunday, from the same recipe for years. This month the chili has come out far too salty every time. The broth is the same brand, and the salt is measured with the same spoon. The cook likes a thick chili, and this month it has come out thicker than ever.',
    'ck-roast': 'A family Sunday dinner with a beef roast in the oven. The outside of the roast browns nicely, but the middle comes out raw and cold, and it has happened twice now. The oven door stays shut while it cooks. The roast is bought on sale and frozen, then moved to the fridge the night before.',
    'ck-butter': 'A small restaurant on a busy night, with fish on one burner and a white wine butter sauce on the other. The sauce starts with wine and shallots boiled down in a pan, then cold butter is whisked in a piece at a time. Tonight it has split into a greasy mess three times. Each time the cook threw it out and started again with fresh butter from the cooler.',
    'ck-braise': 'A home cook making a beef pot roast for guests, from a recipe card handed down in the family. The beef is browned, the pan is scraped out with wine, and the pot goes into the oven with the lid on. The meat comes out tough and chewy, and the carrots are soft. The roast came from a new butcher across town.',
    'ck-cheese': 'A diner kitchen that makes its gravy and its cheese sauce from one batch of roux each morning. The gravy is poured through a fine sieve before it goes into the warmer, and it comes out smooth. The cheese sauce is not sieved, and today it is full of little clumps. The kitchen switched to a cheaper bag of shredded cheese last week.',
    'ck-steak': 'A home cook searing steaks for a dinner party in one big cast iron skillet. The skillet heats for ten minutes on the big burner first, and the oil is shimmering when the steaks go in. Instead of a brown crust, the steaks come out gray and blotchy, with liquid pooling around them. The steaks came out of a store tray with a good deal of juice in it.',
    'ck-pancake': 'A weekend breakfast on an electric stove with coil burners. Bacon cooks on the left burner and pancakes on the right, from a boxed mix. The bacon comes out crisp and even, but the pancakes come out blotchy, dark in some spots and pale in others, batch after batch. The box of mix was opened this morning, and the batter was whisked just before cooking.'
  };
  var MOVES = { 'ck-pasta': 'free', 'ck-soup': 'walk', 'ck-stock': 'flip', 'ck-stirfry': 'twoneeds', 'ck-onion': 'compare', 'ck-chili': 'guess',
    'ck-roast': 'ports', 'ck-butter': 'upstream', 'ck-braise': 'split', 'ck-cheese': 'hidden', 'ck-steak': 'shape', 'ck-pancake': 'shape' };
  var GRADES = { 'ck-pasta': 1, 'ck-soup': 1, 'ck-stock': 1, 'ck-stirfry': 1, 'ck-onion': 2, 'ck-chili': 2, 'ck-roast': 2, 'ck-butter': 2,
    'ck-braise': 3, 'ck-cheese': 3, 'ck-steak': 3, 'ck-pancake': 3 };
  // The work order: questions the cook can be asked, and what they answer.
  var QUESTIONS = {
    'ck-pasta': [['When did the timer start?', 'As soon as the spaghetti went in.'], ['How big is the pot?', 'The small one. The big one was in the dishwasher.']],
    'ck-soup': [['Is anything new in the recipe?', 'Only the salt. I bought the big box of kosher salt.'], ['Do you taste it at the end?', 'No. I measure everything, so I never need to.']],
    'ck-stock': [['Does the front burner work?', 'I have not used it tonight.'], ['What does the flame look like?', 'Smaller than I remember. A pot of beans boiled over on that side last week.']],
    'ck-stirfry': [['When does the cornstarch go in?', 'Right at the end, once the chicken is done.'], ['What happens to the heat then?', 'I turn it down low, so nothing catches.']],
    'ck-onion': [['How long do the onions cook?', 'About fifteen minutes, until they go soft.'], ['Is the stock the same for both soups?', 'Yes, one pot of stock for both.']],
    'ck-chili': [['How much salt goes in?', 'One tablespoon, the same as always.'], ['How long does it cook?', 'Most of the afternoon now, with the lid off.']],
    'ck-roast': [['How long does it spend in the fridge?', 'Overnight, about twelve hours.'], ['Is the oven new?', 'No. It bakes cakes fine, as far as I can tell.']],
    'ck-butter': [['How hot is the pan when the butter goes in?', 'Still bubbling hard, and boiled down to a glaze. We are in a hurry tonight.'], ['Is the butter new?', 'A fresh block from the cooler every time.']],
    'ck-braise': [['How long was it in the oven?', 'Two hours, as the card says.'], ['How big is the roast?', 'Almost twice the size the card asks for.']],
    'ck-cheese': [['Is the gravy smooth?', 'Smooth as ever, once it goes through the sieve.'], ['What changed this week?', 'The cheaper cheese, and a new canister by the stove for the roux.']],
    'ck-steak': [['How many steaks went in?', 'All six at once, to save time. Last time there were only two.'], ['Did the pan go quiet?', 'It hissed, then went quiet and started to steam.']],
    'ck-pancake': [['Does the pan sit flat?', 'It rocks a little on the counter now.'], ['Is the batter new?', 'A new box of the same mix.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'ck-pasta': ['How pasta cooks in boiling water',
      'Pasta cooks from the outside in. The cooking time on the box assumes the pot comes back to a rolling boil soon after the pasta goes in. A big pot of water holds enough heat to do that, and a small pot does not.\n\n' +
      'The sauce on the front burner was right, so the gas was fine, and the spaghetti in the box was as good as any. In the small pot the cold spaghetti dropped the water well below a boil, and it sat there for minutes while the timer ran. The pasta got less cooking than the box expects, so the middle stayed hard. A cook tastes a strand a minute before the time is up and goes by the bite, not the time on the box.\n\n' +
      'Use about four quarts of water for a pound of pasta, so the pot comes back to a boil in moments. The minutes on the timer were right. The water was too cool.'],
    'ck-soup': ['Why salt measures differ',
      'Salt brings out flavor. A recipe that says a teaspoon of salt usually means table salt, which has fine, dense grains. Coarse kosher salt has big, hollow flakes, so a spoonful holds much less salt.\n\n' +
      'The tomatoes were the cook\'s guess, but tasting along the way showed the soup was already flat right after the salt went in. The same spoon of kosher salt gave as little as half the salt the recipe expected. A cook tastes at each step and adds salt a pinch at a time until the flavor comes up.\n\n' +
      'When you change salt, change the amount. Weighing salt avoids the problem.'],
    'ck-stock': ['How a gas burner makes its flame',
      'Gas flows through a valve to each burner. At the burner head it mixes with air and comes out through a ring of small ports, where it burns as a crisp blue flame. Each burner has its own head and ports.\n\n' +
      'Turning on the front burner was the easy test. When the kettle boiled, the gas supply and the valve were ruled out, and only the back burner was left. Its flame was small, because spilled beans had dried in the ports and blocked many of them. A yellow tip on the flame is a sign the mix of gas and air is off.\n\n' +
      'With the stove off and cool, lift the burner cap and clear the ports with a pin or a stiff brush. Never use a toothpick, which can break off inside.'],
    'ck-stirfry': ['How cornstarch thickens a sauce',
      'Cornstarch thickens a sauce only when two things come together: the starch, stirred smooth in cold water, and enough heat. The starch grains swell and thicken only near a boil, at about 200 degrees F.\n\n' +
      'Plenty of cornstarch went in, so the starch was not the problem. The heat was turned down the moment the slurry went in, so the sauce never came back to a boil and stayed thin. Cornstarch keeps for years in a dry cupboard. A cook stirs the slurry in, then lets the sauce bubble for a minute until it turns glossy.\n\n' +
      'If a sauce is still thin after a boil, add a little more slurry, a teaspoon at a time.'],
    'ck-onion': ['How onions caramelize',
      'French onion soup gets most of its flavor from the onions. Cooked slowly in butter, they turn soft first, then golden, then deep brown as their sugars brown. That takes 45 minutes or more on low heat.\n\n' +
      'The tomato soup came from the same stock and tasted right, so the stock was ruled out, and only the onion side was left to check. The new cook stopped when the onions were soft, after fifteen minutes, so they gave the soup little flavor. Turning up the heat to save time scorches them instead.\n\n' +
      'Onions can be browned a day ahead and kept in the fridge, which saves time in the rush.'],
    'ck-chili': ['Why a dish gets saltier as it cooks',
      'Salt does not boil away. When a pot bubbles with the lid off, water leaves as steam and the salt stays behind. The longer it cooks uncovered, the saltier every spoonful gets.\n\n' +
      'The cook blamed the salt, so that was tested first: the chili tasted right just after the salt went in. It turned too salty during the long, uncovered afternoon, as it thickened. The broth and the spices tasted right too. A cook adds most of the salt near the end, once the dish is as thick as it will get.\n\n' +
      'If a pot is already too salty, add more of the unsalted ingredients, such as beans, tomatoes or water.'],
    'ck-roast': ['Why a roast can be raw in the middle',
      'A roast cooks from the outside in. The oven heats the surface, and the heat creeps toward the center. A roast that goes in partly frozen has an icy middle that takes far longer to heat than the recipe expects.\n\n' +
      'The cook blamed the oven thermostat, but the heat coming out of the closed oven was right, so the oven was ruled out without taking it apart. The roast had not thawed through: a big roast needs about a day in the fridge for every four or five pounds, not one night. The outside browned on time while the middle stayed cold.\n\n' +
      'Use a probe thermometer in the thickest part. It tells you when the middle is done, whatever the timer says.'],
    'ck-butter': ['How a butter sauce holds together',
      'A butter sauce such as beurre blanc is an emulsion: tiny drops of butterfat held in a little boiled-down wine. It holds only while it is warm, not hot. Above about 140 degrees F the drops run together, and the fat separates out as a greasy layer.\n\n' +
      'Each new batch of butter split the same way, because the trouble was before it. The wine had boiled down to almost nothing and was still boiling hard when the butter went in. With so little liquid and so much heat, the butterfat had nothing to hold on to. Fresh butter could never fix that, so every new sauce split as well. A cook takes the pan off the heat and lets the wine stop bubbling, then whisks in cold butter a piece at a time.\n\n' +
      'If a butter sauce starts to split, whisk it into a spoonful of cold cream, off the heat.'],
    'ck-braise': ['Why braised meat goes tough before it goes tender',
      'Cuts for braising, such as chuck, are full of tough connective tissue. In a low oven over several hours it melts into gelatin and the meat turns tender. Partway through, the meat is at its toughest, as the muscle has tightened and the tissue has not melted yet.\n\n' +
      'The beef was browned and the pan scraped well, and the carrots came out soft. The roast was almost twice the size the card was written for, so two hours in the pot was not long enough to melt the tissue. Tasting at the middle of the recipe first found the step that was not done. The cut was fine. It needed more time.\n\n' +
      'A braise is done when a fork slides in and twists easily. If it is tough, put the lid back on and give it another hour.'],
    'ck-cheese': ['How a sieve can hide lumps',
      'A roux is flour cooked in butter, the base for gravy, cheese sauce and white sauce. Lumps form when flour clumps before it is cooked, or when liquid is added too fast. Pouring a sauce through a fine sieve catches the lumps, so the sauce comes out smooth whatever went in.\n\n' +
      'The gravy was smooth only because it was sieved, so it said nothing about the roux before the sieve. The cheese sauce, not sieved, showed the clumps. A close look along the way found them already in the roux, from flour in a new canister by the steamy stove, where it had picked up moisture and caked. The cheese was not the trouble this time.\n\n' +
      'Keep flour sealed and away from steam, and sift it if it has caked.'],
    'ck-steak': ['Why a crowded pan steams instead of sears',
      'A good sear needs a very hot pan. Meat that touches the hot metal browns, and its juices boil off as fast as they come out. Every piece of cold meat that goes in pulls heat out of the pan.\n\n' +
      'With six steaks in the skillet, the pan cooled faster than the burner could heat it. The juices pooled instead of boiling off, so the steaks steamed and turned gray, browning only in spots. The skillet was hot and the steaks were dry, and two steaks in the same pan had seared well. A close look along the way showed the trouble starting once the pan was full.\n\n' +
      'Sear in batches with space between the pieces, and let the pan heat up again between batches.'],
    'ck-pancake': ['Why a warped pan browns unevenly',
      'A pan browns food evenly only when its whole bottom touches the burner. Thin pans can warp when they are heated and cooled fast, for example by cold water on a hot pan. A warped pan rocks, and only parts of its bottom touch a flat coil or glass top.\n\n' +
      'The bacon on the left burner was even, so the power to the stove was fine. A quick taste said each step was cooked through. But a close look over time showed the heat reaching the pancakes in patches, starting at the pan, not at the burner or in the batter. The new box of mix was not the trouble.\n\n' +
      'Let a hot pan cool before you wash it. A pan that rocks on the counter is warped.']
  };
  // Portions (rig.portions in src/signal.js): how many tastes and close looks the dish allows, one more than a full
  // proof needs.
  var PORTIONS = { 'ck-pasta': 2, 'ck-soup': 4, 'ck-stock': 3, 'ck-stirfry': 3, 'ck-onion': 4, 'ck-chili': 4, 'ck-roast': 4, 'ck-butter': 4,
    'ck-braise': 5, 'ck-cheese': 3, 'ck-steak': 5, 'ck-pancake': 5 };
  function job(id, says, rig, more) {
    rig.skin = 'kitchen'; if (PORTIONS[id]) rig.portions = PORTIONS[id]; var j = { id: id, skin: 'kitchen', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'cooking', area: 'Kitchen', title: 'Home cooking', blurb: 'Pasta, soups, sauces, roasts and sears. When a dish comes out wrong, taste along the way to find the step where it first went off.', jobs: [

    // 1. The sauce on the other burner clears the gas: only the pasta side is left.
    job('ck-pasta', [['Pasta', 'dim'], ['Sauce', 'steady']], { title: 'Pasta still hard',
      story: 'The pasta is still hard in the middle after the full time on the timer. The sauce on the front burner is just right. Maybe this new spaghetti box is a poor brand.',
      parts: [p('supply', 0, 1, 'Gas'), p('switch', 1, 0, 'Front burner', [0], { on: 1 }), p('wire', 2, 0, 'Sauce pan', [1]), p('load', 3, 0, 'Sauce', [2]),
        p('switch', 1, 2, 'Back burner', [0], { on: 1 }), p('wire', 2, 2, 'Pasta pot', [4]), p('supply', 2, 3, 'Spaghetti box'), p('and', 3, 2, 'Cook', [5, 6]), p('load', 4, 2, 'Pasta', [7])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The gas feeds both burners. The front burner heats the sauce pan. The back burner heats the pot of water, and the spaghetti from the box cooks in it for the minutes on the timer. Each dish shows how it came out.',
        modules: {},
        parts: { 0: 'Gas: the gas supply to the stove.', 1: 'Front burner: on, under the sauce.', 2: 'Sauce pan: the tomato sauce cooking.', 3: 'Sauce: the tomato sauce as it is served.',
          4: 'Back burner: on, under the pot.', 5: 'Pasta pot: the pot of salted water on the back burner, at a boil when the spaghetti goes in.', 6: 'Spaghetti box: dried spaghetti, a brand not used here before.',
          7: 'Cook: the spaghetti boiled for the minutes on the timer. Needs both the pot and the spaghetti.', 8: 'Pasta: the spaghetti as it is served.' },
        notes: ['Tip: look at the finished dishes first. The one that came out right rules out everything it shares with the other.',
          'Symptom: one dish not cooked through, the other on the same stove fine. Check what the two do not share.'] } },
      { herring: 'Spaghetti box' }),

    // 2. Walk the recipe in order, tasting as you go.
    job('ck-soup', [['Soup', 'dim']], { title: 'Flat tomato soup',
      story: 'The tomato soup tastes flat, as if something is missing. Same recipe as always. I think the tomatoes are bland this time of year.',
      parts: [p('supply', 0, 0, 'Tomatoes'), p('wire', 1, 0, 'Salting', [0]), p('wire', 2, 0, 'Simmer', [1]), p('wire', 3, 0, 'Blend', [2]), p('load', 4, 0, 'Soup', [3])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'Canned or fresh tomatoes go into the pot with onion and garlic. Salt goes in next, by the spoonful the recipe gives. The pot cooks gently for half an hour, then the soup is blended smooth. Each step passes on what it was given, so a step that goes wrong shows in every step after it.',
        modules: {},
        parts: { 0: 'Tomatoes: the tomatoes from the store.', 1: 'Salting: salt added by the spoonful, as the recipe says.', 2: 'Simmer: half an hour of gentle bubbling.',
          3: 'Blend: the soup blended smooth.', 4: 'Soup: the soup in the bowl.' },
        notes: ['Tip: taste along the recipe in order. The trouble sits between the last step that tastes right and the first that does not.',
          'Symptom: a flat soup with nothing else wrong. Causes: anything from the tomatoes to the blender.'] } },
      { herring: 'Tomatoes' }),

    // 3. Turn on the other burner: if it boils, the gas and the valve are fine.
    job('ck-stock', [['Stock', 'dim']], { title: 'Stock will not boil',
      story: 'The stock on the back burner has been creeping toward a boil for an hour. The front burner is off. Maybe the new stock pot is too heavy for this stove.',
      parts: [p('supply', 0, 1, 'Gas'), p('wire', 1, 1, 'Gas valve', [0], { b: 1 }), p('switch', 2, 0, 'Front knob', [1], { on: 0, s: 1 }), p('wire', 3, 0, 'Front flame', [2]), p('load', 4, 0, 'Kettle', [3]),
        p('switch', 2, 2, 'Back knob', [1], { on: 1, s: 1 }), p('wire', 3, 2, 'Back flame', [5]), p('wire', 4, 2, 'Stock pot', [6]), p('load', 5, 2, 'Stock', [7])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'Gas comes in through the main valve behind the stove and feeds every burner. Each burner knob lets gas to its own burner head, where it burns in a ring of small holes, called ports. The back burner heats the stock pot, and the front burner heats the kettle when it is on. Each pot shows how well it is heating.',
        modules: {},
        parts: { 0: 'Gas: the gas supply to the house.', 1: 'Gas valve: the main valve behind the stove. Checking it costs one more, as the stove has to be pulled out.', 2: 'Front knob: the knob for the front burner, off. There is nothing to check at a knob.', 3: 'Front flame: the front burner head and its ports.',
          4: 'Kettle: the kettle on the front burner.', 5: 'Back knob: the knob for the back burner, on high. There is nothing to check at a knob.', 6: 'Back flame: the back burner head and its ports.',
          7: 'Stock pot: the big new pot, full of stock.', 8: 'Stock: the stock, as it heats up.' },
        notes: ['Tip: when two burners share a supply, turn the other one on. If it works, everything they share is ruled out.',
          'Symptom: one pot slow to boil, the other burner untried. Causes: anything from the gas to the pot.'] } },
      { herring: 'Stock pot' }),

    // 4. Thickening needs both the starch and the heat: check both inputs.
    job('ck-stirfry', [['Stir-fry sauce', 'dim']], { title: 'Stir-fry sauce stays thin',
      story: 'The stir-fry sauce stays thin and watery, even with a big spoonful of cornstarch. I think the cornstarch in the cupboard is too old.',
      parts: [p('supply', 0, 0, 'Gas'), p('switch', 1, 0, 'Wok burner', [0], { on: 1 }), p('wire', 2, 0, 'Wok heat', [1]), p('supply', 0, 2, 'Cornstarch'), p('wire', 1, 2, 'Slurry', [3]),
        p('and', 3, 1, 'Thicken', [2, 4]), p('load', 4, 1, 'Stir-fry sauce', [5])],
      modules: [], fault: [2, 'weak'],
      manual: {
        system: 'The gas feeds the wok burner, and the burner heats the wok. Cornstarch is stirred into cold water to make a slurry. The slurry goes into the sauce in the wok. The sauce thickens only with both the starch and enough heat.',
        modules: {},
        parts: { 0: 'Gas: the gas supply.', 1: 'Wok burner: the big burner, on.', 2: 'Wok heat: the heat in the wok under the sauce.', 3: 'Cornstarch: from the box in the cupboard.',
          4: 'Slurry: the cornstarch stirred smooth in cold water.', 5: 'Thicken: needs both the slurry and the heat.', 6: 'Stir-fry sauce: the sauce in the bowl.' },
        notes: ['Tip: a step that needs two things works only when both arrive. Check both of them before you blame the step.',
          'Symptom table: a sauce that will not thicken. Causes: the starch, the slurry, or the heat.'] } },
      { herring: 'Cornstarch' }),

    // 5. Two soups from one stock: the good one clears what they share.
    job('ck-onion', [['Onion soup', 'dim'], ['Tomato soup', 'steady']], { title: 'Bland onion soup',
      story: 'The onion soup tastes thin and flat. The tomato soup from the same stock tastes right. Maybe the stock was watered down.',
      parts: [p('supply', 0, 0, 'Stock'), p('wire', 1, 0, 'Stock pot', [0]), p('supply', 0, 2, 'Tomatoes'), p('wire', 1, 2, 'Puree', [2]), p('and', 2, 1, 'Tomato base', [1, 3]),
        p('wire', 3, 1, 'Tomato simmer', [4]), p('load', 4, 1, 'Tomato soup', [5]), p('supply', 0, 4, 'Onions'), p('wire', 1, 4, 'Slice', [7]), p('wire', 2, 4, 'Caramelize', [8]),
        p('and', 3, 3, 'Onion base', [1, 9]), p('wire', 4, 3, 'Onion simmer', [10]), p('load', 5, 3, 'Onion soup', [11])],
      modules: [], fault: [9, 'weak'],
      manual: {
        system: 'Beef stock is made in one big pot each morning and ladled into both soups. The tomato soup is stock and pureed tomatoes, cooked together. The onion soup is stock and onions, sliced and browned slowly in butter, then cooked together. Each soup is only as good as the weaker of its two parts.',
        modules: {},
        parts: { 0: 'Stock: the bones and water for the stock.', 1: 'Stock pot: the stock, ladled out for both soups.', 2: 'Tomatoes: canned tomatoes.', 3: 'Puree: the tomatoes blended.',
          4: 'Tomato base: needs both the stock and the tomatoes.', 5: 'Tomato simmer: the tomato soup cooking.', 6: 'Tomato soup: the tomato soup as served.',
          7: 'Onions: yellow onions.', 8: 'Slice: the onions sliced thin.', 9: 'Caramelize: the onions cooked slowly in butter until deep brown.',
          10: 'Onion base: needs both the stock and the onions.', 11: 'Onion simmer: the onion soup cooking.', 12: 'Onion soup: the onion soup as served.' },
        notes: ['Tip: compare two dishes from one pot. The good one rules out whatever they share, and shows what right tastes like.',
          'Symptom: one soup flat, the other from the same stock fine. Check only what the flat soup has to itself.'] } },
      { herring: 'Stock' }),

    // 6. The cook blames the salt: test the guess first, then go on along the pot.
    job('ck-chili', [['Chili', 'steady']], { title: 'Chili too salty',
      story: 'The chili comes out far too salty, every Sunday this month. I measure the salt with the same spoon, but I must be overdoing the salting somehow.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Broth'), p('wire', 1, 1, 'Salting', [0]), p('wire', 2, 1, 'Spices', [1]), p('wire', 3, 1, 'Simmer', [2]), p('wire', 4, 1, 'Ladle', [3]), p('load', 5, 1, 'Chili', [4])],
      modules: [], fault: [3, 'high'],
      manual: {
        system: 'Beef, beans and boxed broth go into the pot. The salt goes in next, then the chili powder and spices. The pot cooks gently under a lid and is ladled into bowls. Each step passes on what it was given, and a step that goes too far shows in every step after it.',
        modules: {},
        parts: { 0: 'Broth: boxed beef broth, the low salt kind.', 1: 'Salting: one tablespoon of salt.', 2: 'Spices: chili powder, cumin and oregano.',
          3: 'Simmer: the pot bubbling gently under its lid.', 4: 'Ladle: the chili served into bowls.', 5: 'Chili: the chili in the bowl.' },
        notes: ['Tip: the cook\'s guess is a lead, not a fact. Taste where it points before you change the recipe.',
          'Symptom: a dish too salty. Causes: anything from the broth to the bowl.'] } },
      { herring: 'Salting' }),

    // 7. Read what comes out of the closed oven before blaming it.
    job('ck-roast', [['Roast', 'dim']], { title: 'Roast raw in the middle',
      story: 'The roast comes out raw in the middle, though the outside browns. The oven must be running cold. I bet the thermostat is off.',
      parts: [p('supply', 0, 1, 'Gas'), p('regulator', 1, 1, 'Thermostat', [0]), p('wire', 2, 1, 'Oven heat', [1]), p('supply', 0, 3, 'Freezer'), p('wire', 1, 3, 'Thaw', [3]),
        p('wire', 2, 3, 'Counter rest', [4]), p('and', 3, 2, 'Roasting', [2, 5]), p('wire', 4, 2, 'Carve rest', [6]), p('load', 5, 2, 'Roast', [7])],
      modules: [{ id: 'oven', name: 'Oven', line: 'The oven, door shut. The heat it gives the roast can be checked from outside; open it to reach the thermostat.', parts: [1, 2] }],
      fault: [4, 'weak'],
      manual: {
        system: 'The gas feeds the oven, and the thermostat inside holds it at the dial setting. The roast comes out of the freezer, spends time in the fridge, then sits on the counter for an hour. It roasts in the oven, and the roasting needs both the oven heat and a roast ready to cook. Then it rests before carving.',
        modules: { oven: 'Oven: the thermostat and the heat it gives. The heat at the roast can be read with the door shut; open it to reach the thermostat.' },
        parts: { 0: 'Gas: the gas supply to the oven.', 1: 'Thermostat: holds the oven at the dial setting.', 2: 'Oven heat: the heat the oven gives the roast.',
          3: 'Freezer: the roast, bought on sale and frozen.', 4: 'Thaw: the roast in the fridge before cooking.', 5: 'Counter rest: an hour on the counter before it goes in.',
          6: 'Roasting: needs both the oven heat and the roast.', 7: 'Carve rest: the roast resting before carving.', 8: 'Roast: the roast as it is carved.' },
        notes: ['Tip: check the heat a closed oven gives before you open it or call for a repair. If the heat is right, the oven is fine.',
          'Symptom: a roast raw in the middle. Causes: the oven, or the roast before it went in.'] } },
      { herring: 'Thermostat' }),

    // 8. Fresh butter splits the same way: the trouble is before it.
    job('ck-butter', [['Butter sauce', 'steady'], ['Fish', 'steady']], { title: 'Butter sauce keeps splitting',
      story: 'The butter sauce splits and turns greasy, batch after batch, though we use fresh butter every time. The fish on the other burner is fine. It must be the butter.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Gas'), p('switch', 1, 0, 'Fish burner', [0], { on: 1 }), p('wire', 2, 0, 'Fish pan', [1]), p('load', 3, 0, 'Fish', [2]),
        p('switch', 1, 2, 'Sauce burner', [0], { on: 1 }), p('wire', 2, 2, 'Wine boil-down', [4]), p('wire', 3, 2, 'Strain', [5]), p('wire', 4, 2, 'Butter', [6]), p('wire', 5, 2, 'Salt and lemon', [7]),
        p('wire', 6, 2, 'Keep warm', [8], { b: 1 }), p('load', 7, 2, 'Butter sauce', [9])],
      modules: [], fault: [5, 'high'], kills: [{ p: 7 }],
      manual: {
        system: 'The gas feeds both burners. On the sauce burner, wine and shallots are boiled down in a small pan and strained. Cold butter is whisked in a piece at a time, and the sauce is seasoned. It is kept warm over hot water until the fish is plated.',
        modules: {},
        parts: { 0: 'Gas: the gas supply.', 1: 'Fish burner: on, under the fish.', 2: 'Fish pan: the fish cooking.', 3: 'Fish: the fish as it is plated.', 4: 'Sauce burner: on, under the sauce pan.',
          5: 'Wine boil-down: wine and shallots boiled down in the pan.', 6: 'Strain: the shallots strained out.', 7: 'Butter: cold butter whisked in a piece at a time.',
          8: 'Salt and lemon: salt and lemon.', 9: 'Keep warm: the sauce kept warm over hot water. Under a lid: checking it costs one more.', 10: 'Butter sauce: the sauce as it is plated.' },
        notes: ['Tip: when a fresh batch goes wrong the same way as the last one, the batch is not to blame. Look at what comes before it.',
          'Symptom: a butter sauce that splits. Causes: anything from the burner to the warmer.'] } },
      { herring: 'Butter' }),

    // 9. A long recipe with a costly step in the middle: taste the middle first.
    job('ck-braise', [['Pot roast', 'dim']], { title: 'Tough pot roast',
      story: 'The pot roast comes out tough and chewy, though the carrots are soft. I followed the family recipe card. I think the butcher sold me a poor beef chuck.',
      parts: [p('supply', 0, 1, 'Beef chuck'), p('wire', 1, 1, 'Salt', [0]), p('wire', 2, 1, 'Brown', [1]), p('wire', 3, 1, 'Scrape with wine', [2]), p('wire', 4, 1, 'Braise', [3], { b: 1 }),
        p('wire', 5, 1, 'Skim', [4]), p('wire', 6, 1, 'Reheat', [5]), p('load', 7, 1, 'Pot roast', [6])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The beef is salted and browned in the pot. The pan is scraped out with wine. The pot goes into a low oven with the lid on, for the time on the recipe card. The fat is skimmed off and the pot is warmed again to serve.',
        modules: {},
        parts: { 0: 'Beef chuck: a chuck roast from the butcher.', 1: 'Salt: salted the night before.', 2: 'Brown: the beef browned on every side in the pot.',
          3: 'Scrape with wine: the pan scraped out with wine.', 4: 'Braise: the pot in a low oven with the lid on, for the time on the card. Checking it costs one more, as the pot comes out and the lid comes off.',
          5: 'Skim: the fat skimmed off.', 6: 'Reheat: warmed again on the stove.', 7: 'Pot roast: the beef as it is served.' },
        notes: ['Tip: on a long recipe with one bad result at the end, taste the middle first. Each taste rules out half of what is left.',
          'Symptom table: braised meat that is tough. Causes: anything from the cut to the reheat.'] } },
      { herring: 'Beef chuck' }),

    // 10. The sieve makes the gravy smooth whatever goes in, so the gravy clears nothing before it.
    job('ck-cheese', [['Cheese sauce', 'flickering'], ['Gravy', 'steady']], { title: 'Clumpy cheese sauce',
      story: 'The cheese sauce is full of little clumps. The gravy from the same roux is smooth, so the roux is fine. I bet the cheaper cheese is the trouble.',
      parts: [p('supply', 0, 0, 'Flour'), p('wire', 1, 0, 'Roux', [0]), p('supply', 0, 2, 'Stock'), p('and', 2, 1, 'Add stock', [1, 2]), p('filter', 3, 1, 'Sieve', [3]), p('load', 4, 1, 'Gravy', [4]),
        p('supply', 0, 4, 'Milk'), p('and', 2, 3, 'Add milk', [1, 6]), p('supply', 2, 5, 'Cheese'), p('and', 3, 4, 'Melt cheese', [7, 8]), p('load', 4, 4, 'Cheese sauce', [9])],
      modules: [], fault: [0, 'noisy'],
      manual: {
        system: 'One batch of roux is cooked in butter each morning and split between two sauces. For the gravy, stock is whisked into the roux, and the gravy is poured through a fine sieve. For the cheese sauce, milk is whisked into the roux and the cheese is melted in. The sieve takes out any clumps, so the gravy comes out smooth whatever goes into it.',
        modules: {},
        parts: { 0: 'Flour: all-purpose flour for the roux.', 1: 'Roux: flour cooked in butter until it smells nutty.', 2: 'Stock: chicken stock.', 3: 'Add stock: needs both the roux and the stock.',
          4: 'Sieve: a fine sieve. Takes out clumps; passes the gravy on just as thick.', 5: 'Gravy: the gravy in the warmer.', 6: 'Milk: whole milk.',
          7: 'Add milk: needs both the roux and the milk.', 8: 'Cheese: the new bag of shredded cheese.', 9: 'Melt cheese: needs both the milk sauce and the cheese.',
          10: 'Cheese sauce: the cheese sauce in the warmer.' },
        notes: ['Tip: a sieve makes everything after it look smooth. A smooth sauce after a sieve tells you nothing about what went into it.',
          'Symptom: one sauce with clumps, the other smooth. Causes: anything that goes into the cheese sauce.'] } },
      { herring: 'Cheese' }),

    // 11. The skillet is hot and the steaks are dry: only watching the sear says where it starts.
    job('ck-steak', [['Steak', 'flickering']], { title: 'Gray, blotchy steaks',
      story: 'Every steak comes out gray and blotchy instead of browned, with juice pooling in the pan. The skillet was hot. Maybe the raw steaks were too wet.',
      parts: [p('supply', 0, 1, 'Gas'), p('switch', 1, 1, 'Burner', [0], { on: 1 }), p('wire', 2, 1, 'Skillet', [1]), p('supply', 0, 3, 'Raw steaks'), p('wire', 1, 3, 'Pat dry', [3]),
        p('and', 3, 2, 'Sear', [2, 4]), p('limit', 4, 2, 'Pan space', [5]), p('wire', 5, 2, 'Rest', [6]), p('load', 6, 2, 'Steak', [7])],
      modules: [], fault: [6, 'trips'],
      manual: {
        system: 'The gas feeds the big burner, which heats the cast iron skillet. The steaks are patted dry with paper towels. The sear needs both the hot skillet and dry steaks. The skillet has room for a set number of steaks at once, and with more than that the pan stops searing until it heats up again. The steaks rest before they are served.',
        modules: {},
        parts: { 0: 'Gas: the gas supply.', 1: 'Burner: the big burner, on.', 2: 'Skillet: the cast iron skillet, heated for ten minutes.', 3: 'Raw steaks: strip steaks from the store.',
          4: 'Pat dry: the steaks patted dry.', 5: 'Sear: needs both the hot skillet and the dry steaks.', 6: 'Pan space: the room in the skillet for steaks to sear at once.',
          7: 'Rest: the steaks resting on a board.', 8: 'Steak: the steaks as they are served.' },
        notes: ['Tip: when each step tastes done and the dish is still uneven, a quick taste tells you nothing. Take a close look at each step in turn.',
          'Symptom: a sear that browns in spots. Causes: anything from the burner to the board.'] } },
      { herring: 'Raw steaks' }),

    // 12. The bacon clears the power; a close look along the pancake side finds where the spots start.
    job('ck-pancake', [['Pancakes', 'flickering'], ['Bacon', 'steady']], { title: 'Blotchy pancakes',
      story: 'The pancakes come out blotchy, dark in some spots and pale in others. The bacon on the other burner is even. Maybe the new box of pancake mix is off.',
      parts: [p('supply', 0, 1, 'Power'), p('switch', 1, 0, 'Left burner', [0], { on: 1 }), p('wire', 2, 0, 'Bacon pan', [1]), p('load', 3, 0, 'Bacon', [2]),
        p('switch', 1, 2, 'Right burner', [0], { on: 1 }), p('wire', 2, 2, 'Coil', [4]), p('wire', 3, 2, 'Griddle pan', [5]), p('supply', 0, 4, 'Pancake mix'), p('wire', 1, 4, 'Whisk', [7]),
        p('and', 4, 3, 'Cook', [6, 8]), p('load', 5, 3, 'Pancakes', [9])],
      modules: [], fault: [6, 'gappy'],
      manual: {
        system: 'The stove has two coil burners, each with its own knob. The left one heats the bacon pan. The right one heats its coil, and the coil heats the pan for the pancakes. The batter is whisked from the boxed mix, and the pancakes need both the batter and the heat from the pan.',
        modules: {},
        parts: { 0: 'Power: the power to the stove.', 1: 'Left burner: the left knob, on.', 2: 'Bacon pan: the bacon cooking.', 3: 'Bacon: the bacon as it is served.',
          4: 'Right burner: the right knob, on.', 5: 'Coil: the right coil, glowing.', 6: 'Griddle pan: the thin nonstick pan, bought last year.',
          7: 'Pancake mix: a new box of the usual mix.', 8: 'Whisk: the batter whisked with milk and egg.', 9: 'Cook: needs both the batter and the heat from the pan.',
          10: 'Pancakes: the pancakes as they are served.' },
        notes: ['Tip: when each step tastes done and the dish is still uneven, take a close look over time, step by step.',
          'Symptom: pancakes browned in spots, bacon even. Causes: the right burner, its coil, the pan or the batter.'] } },
      { herring: 'Pancake mix' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
