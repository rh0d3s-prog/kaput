/* "So what was it?" answers for the Kitchen jobs: the sets kitchen, cooking, baking, hard-cooking and hard-baking
   (src/whys.js, docs/why-answers.md). hbk-deck has no fault, so it has no entry. */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;
  W.add({
    // In the kitchen (src/sigpacks/8-kitchen.js)
    'k-loaf': { part: 'Yeast soak', was: 'killed most of the yeast',
      q: 'The yeast was from a new packet. Why did it not lift the dough?',
      yes: 'The new kettle heats faster, so the same minute made the water too hot, and it killed most of the yeast.',
      no: [
        ['The water was not warm enough to wake the yeast, so it was still asleep when the loaf went into the oven.', 'The new kettle heats much faster than the old one. After the same minute, the water was too hot, not too cool.'],
        ['The yeast lifted the dough well, but the oven was too cool to set it, so the loaf sank.', 'The oven was as hot as the recipe says. The dough had barely risen before it went in.']
      ] },
    'k-pizza': { part: 'Preheat', was: 'was too short for the stone',
      q: 'The oven was up to temperature. How could the base still come out pale and wet?',
      yes: 'The oven light goes by the air. The thick stone under the pizza was still cool.',
      no: [
        ['The cheese on top took most of the heat, and there was too little left for the base.', 'The cheese cooks from above and the base from the stone below. One does not use up the other’s heat.'],
        ['The dough was mixed too wet, and a few minutes in a hot oven could not dry it out.', 'The same dough made better pizzas late in the evening, when the stone had been heating for hours.']
      ] },
    'k-custard': { part: 'Gas governor',
      q: 'Why did three fresh batches all curdle the same way?',
      yes: 'The new gas control made the burner too hot each time, and egg turns grainy when it overheats.',
      no: [
        ['They were all made with the same eggs, and the eggs were too old to set smoothly.', 'The eggs were fine, from the usual supplier. Even a perfect batch would curdle over a burner that hot.'],
        ['The water under the custard was too cool, so it cooked slowly and the egg and milk came apart.', 'The water was boiling hard. Custard curdles from too much heat, not too little.']
      ] },
    'k-cookies': { part: 'Top element',
      q: 'The cookies on the top rack were pale. Why did the oven gauge look normal?',
      yes: 'The gauge sits on the middle shelf, and the lower element kept that part hot enough.',
      no: [
        ['The gauge was reading too high. The whole oven was cooler than it showed.', 'The cookies on the low rack came out golden, so the oven was hot enough down there.'],
        ['The top of the oven was hot as well, but the new tray kept the heat from the cookies.', 'The new tray passed on all the heat it got. The heating element above it was giving off too little.']
      ] },
    'k-hob': { part: 'Service pipe', was: 'was partly crushed',
      q: 'The oven and the burner run on the same gas. Why was only the burner slow?',
      yes: 'The oven makes up for weak gas by burning longer. A burner on top just gets a smaller flame.',
      no: [
        ['The holes in the front burner were clogged, and the oven gets its gas another way.', 'The back burner has the same weak flame, and the oven shares the kitchen pipe. The gas was already low at the meter.'],
        ['The oven comes first on the kitchen pipe. It takes what it needs, and the burner gets the rest.', 'The gas was already weak at the meter, before it got to the oven or the burner.']
      ] },
    'k-sauce': { part: 'Sauce burner',
      q: 'Why did the sauce go wrong partway through, and not right at the start?',
      yes: 'The flame kept surging, and after a few surges the yolks were too cooked to hold the butter.',
      no: [
        ['The burner was too hot from the start, and it took that long for the heat to get through the bowl.', 'The heat was about right overall. It kept rising and falling, and each rise cooked the yolks a little more.'],
        ['The new yolks could hold some of the butter, but they were too weak to hold all of it.', 'The yolks were fine. They were cooked by a flame that kept jumping up under the bowl.']
      ] },
    'k-rice': { part: 'Simmer', was: 'lost too much water',
      q: 'The water was measured with care. Why did the rice run out of it?',
      yes: 'The new lid fits loosely. Steam got out while the pot simmered, and that was water the rice needed.',
      no: [
        ['The rice had dried out in the jar, so it needed far more water than the package says.', 'The rice was fine. The water was lost as steam, past the loose lid.'],
        ['The pot boiled too hard at the start, and much of the water was gone before the heat was turned down.', 'The pot was still right at the end of the boil. The water was lost later, during the long simmer.']
      ] },
    'k-dough': { part: 'Dough hook', was: 'kept slipping',
      q: 'The mixer hummed along without a break. How could the dough be badly mixed?',
      yes: 'The motor kept turning, but the worn hook kept slipping on its shaft and standing still in the dough.',
      no: [
        ['The new flour needs more water than the old one, so some of it stayed dry.', 'The patches were there before the new flour was bought. They came from a hook that kept stopping.'],
        ['The motor was running too slowly to push the hook through stiff bread dough.', 'The motor and the gears turned at the right speed. The hook did not always turn with them.']
      ] },

    // Home cooking (src/sigpacks/8-cooking.js)
    'ck-pasta': { part: 'Pasta pot', was: 'was not hot enough',
      q: 'The pasta had every minute the box asks for. Why was it still hard in the middle?',
      yes: 'The small pot stopped boiling when the cold spaghetti went in, so for much of that time the water was too cool.',
      no: [
        ['The gas was weak, so neither burner was hot enough to cook properly.', 'The sauce on the other burner cooked just right on the same gas.'],
        ['This brand is made thicker, and it needs more minutes than the box says.', 'There was nothing wrong with the spaghetti. In water that cool, any brand would stay hard.']
      ] },
    'ck-soup': { part: 'Salting', was: 'was too light',
      q: 'The cook used the same spoon as always. Why was there too little salt in the soup?',
      yes: 'The new kosher salt has big, light flakes, so a spoonful holds only about half as much salt.',
      no: [
        ['The right amount went in, but half an hour of simmering cooked some of it away.', 'Salt does not boil away. The soup already tasted flat before it began to simmer.'],
        ['The winter tomatoes were watery, and all that juice thinned the salt out.', 'The tomatoes were right before the salt went in. The spoonful itself held too little salt.']
      ] },
    'ck-stock': { part: 'Back flame', was: 'was too small',
      q: 'There was plenty of gas and the knob was on high. Why was the flame so small?',
      yes: 'Beans that boiled over last week had dried in the holes of the burner, so little gas could get out.',
      no: [
        ['The wide new pot covered the burner and smothered the flame.', 'The flame was weak because of the burner, not the pot. Its gas holes were blocked.'],
        ['The front burner was taking part of the gas, and the back one got what was left.', 'The front burner was off, so it was taking nothing.']
      ] },
    'ck-stirfry': { part: 'Wok heat', was: 'was turned too low',
      q: 'A big spoonful of cornstarch went in. Why did it not thicken the sauce?',
      yes: 'Cornstarch only thickens near a boil, and the heat was turned down just as it went in.',
      no: [
        ['The box was a couple of years old, and cornstarch slowly loses its strength in the cupboard.', 'Cornstarch keeps for years if it stays dry. This was fine, but the wok was too cool for it to work.'],
        ['It was stirred into cold water first, and that keeps it from thickening later.', 'Cold water is the right way to start, because it prevents lumps. After that it needs strong heat.']
      ] },
    'ck-onion': { part: 'Caramelize', was: 'did not brown the onions enough',
      q: 'Both soups are made from the same stock. Why was only the onion soup bland?',
      yes: 'The flavor comes from deep brown onions, and these were only cooked until soft.',
      no: [
        ['The onions were cooked for so long that they lost all their flavor.', 'They had about fifteen minutes. Browning them properly takes 45 minutes or more.'],
        ['The stock had been watered down, and onion soup is the one that needs a strong stock.', 'The stock was right, and the tomato soup made from it tasted right too. The onions were the weak part.']
      ] },
    'ck-chili': { part: 'Simmer', was: 'boiled away too much water',
      q: 'The right amount of salt went in. How did the chili end up too salty?',
      yes: 'It cooked all afternoon with the lid off. The water left as steam, and the salt stayed.',
      no: [
        ['The broth was salty to begin with, so the usual tablespoon of salt on top of it was too much.', 'The broth is the low salt kind, and the chili still tasted right just after the salt went in.'],
        ['The beans soaked up the plain water, and then let salt out as they got soft.', 'Beans do not make salt. What changed was the water, which boiled off through the open top of the pot.']
      ] },
    'ck-roast': { part: 'Thaw', was: 'left the middle frozen',
      q: 'The outside of the roast browned nicely. Why was the middle still raw?',
      yes: 'One night in the fridge had not thawed it, so the middle was still icy when it went in the oven.',
      no: [
        ['The oven ran cold, so there was only enough heat to cook the outside.', 'The oven gave the heat it was set for. The roast was still partly frozen when it went in.'],
        ['The oven ran too hot, and the outside was done long before the heat could get to the middle.', 'The oven was not too hot. The heat could not get to the middle in time because there was still ice in it.']
      ] },
    'ck-butter': { part: 'Wine boil-down', was: 'went on too long',
      q: 'The cook started again with fresh butter three times. Why did that not help?',
      yes: 'The wine had boiled down to a hot glaze, and any butter that went in turned to grease.',
      no: [
        ['The butter came straight from the cooler each time, and cold butter makes this sauce split.', 'Cold butter is what this sauce needs. The trouble was the hot, almost dry pan that it went into.'],
        ['Each sauce was fine at first, and split while it was kept warm for the fish.', 'It had gone wrong long before that, when the wine was boiled down too far.']
      ] },
    'ck-braise': { part: 'Braise', was: 'was too short',
      q: 'The carrots were soft after two hours. Why was the beef still tough?',
      yes: 'The roast was nearly twice the size in the recipe, so two hours left it half done.',
      no: [
        ['The beef had cooked too long. Two hours is enough to dry out any roast.', 'It had not cooked long enough. This cut is tough at first, and turns tender after several hours in a covered pot.'],
        ['The butcher sold a poor piece of beef that would have stayed tough however long it cooked.', 'The beef was fine, and chuck is a good cut for pot roast. It only needed more time.']
      ] },
    'ck-cheese': { part: 'Flour',
      q: 'The lumpy flour went into both sauces. Why was the gravy smooth?',
      yes: 'The gravy is poured through a fine sieve, and the sieve caught the lumps. The cheese sauce is not sieved.',
      no: [
        ['Hot stock breaks up lumps of flour, and milk does not.', 'The lumps were still there after the stock went in. The sieve took them out.'],
        ['The lumps in the cheese sauce were not flour at all. They came from the cheaper cheese.', 'The mix of flour and butter was already lumpy before any cheese went in.']
      ] },
    'ck-steak': { part: 'Pan space', was: 'was too tight for that many steaks',
      q: 'The skillet was very hot when the steaks went in. Why did they turn gray and not brown?',
      yes: 'Six cold steaks at once cooled the pan, so their juice pooled around them and they steamed.',
      no: [
        ['They were still wet from the store tray, and the water kept them from browning.', 'They had been patted dry. The liquid came out later, when the crowded pan cooled down.'],
        ['The pan was too hot, and that made the meat tighten up and push out its juice.', 'The heat was right. Two steaks had browned well in the same pan, but six were too many.']
      ] },
    'ck-pancake': { part: 'Griddle pan', was: 'was hot only in patches',
      q: 'The coil under the pan glowed evenly. Why did the pancakes brown in spots?',
      yes: 'The thin pan has warped, so only parts of it touch the coil, and only those parts get hot.',
      no: [
        ['The batter was lumpy, and the lumps browned faster than the rest.', 'The batter was smooth. The pan was already hot in some places and cool in others.'],
        ['The bacon burner kept taking power from the other one, so the heat under the pancakes came and went.', 'Each burner had all the power it needed. The coil under the pancakes was steady.']
      ] },

    // Baking and pastry (src/sigpacks/a-baking.js)
    'bk-muffin': { part: 'Baking powder',
      q: 'Both trays baked in the same oven. Why were only the muffins flat?',
      yes: 'The muffins rise on baking powder, and the old can had lost its fizz. The cookies do not use it.',
      no: [
        ['The muffins were on the cool side of the oven, and the cookies were on the warm side the whole time.', 'The trays trade places halfway through, and both got the right heat.'],
        ['The muffins rose well, but they sank as soon as they came out of the oven.', 'Their tops never rose at all. The weak baking powder made too few bubbles to lift them.']
      ] },
    'bk-rolls': { part: 'Door rise', was: 'was too cool for the dough',
      q: 'The box by the door felt warm. Why did the rolls not rise in it?',
      yes: 'Its dial had been knocked down. It still felt warm to a hand, but yeast works slowly in a box that cool.',
      no: [
        ['The new case of yeast was weak, and the rolls would not have risen anywhere.', 'The same dough rises well in the spare box, so the yeast is good.'],
        ['The box was far too hot, and the heat killed the yeast before the rolls could rise.', 'The box was too cool, not too hot. The yeast was alive, but it was slow.']
      ] },
    'bk-souffle': { part: 'Whip', was: 'left the whites too soft',
      q: 'Everyone blamed the peek into the oven. What really kept the souffle down?',
      yes: 'The egg whites were beaten in an oily plastic bowl, and fat keeps them too soft to hold air.',
      no: [
        ['The cheese sauce was too thick and heavy for the egg whites to lift.', 'The cheese sauce was right. The egg whites were too soft to lift anything.'],
        ['The peek let the heat out, and the air in the egg whites shrank before the souffle could set.', 'One quick look does little harm. The egg whites were already too soft before they went into the oven.']
      ] },
    'bk-cookie': { part: 'Soften',
      q: 'A minute in the microwave half melted the butter. Why did that make the cookies flat?',
      yes: 'Soft butter holds the air you beat into it, and that keeps a cookie thick. Melted butter does not.',
      no: [
        ['Melted butter is heavier than soft butter, so the cookies sank under their own weight in the oven.', 'Butter weighs the same either way. What was missing was the air that gets beaten into it.'],
        ['The warm butter set off the new baking soda too early, and it was used up before baking.', 'The baking soda was fine. The butter was already too soft to hold air before the soda went in.']
      ] },
    'bk-bread': { part: 'Bulk rise', was: 'was too short for the cold kitchen',
      q: 'The dough had the same hour to rise as always. Why was that not enough?',
      yes: 'Yeast works slowly in the cold, and in winter the dough needs far longer to double.',
      no: [
        ['The new jar of yeast was weaker than the old one, so the dough needed more time to rise.', 'The yeast was fine, and the dough was right after kneading. It fell behind on the counter by the cold window.'],
        ['The dough rose too fast, and it had already sunk again by the end of the hour.', 'It had risen too little, not too much. Cold slows dough down.']
      ] },
    'bk-pie': { part: 'Machine mixing', was: 'went on too long',
      q: 'Both crusts start with the same flour and butter. Why was only the apple pie tough?',
      yes: 'Its dough ran in the food processor until it made a ball. The more a dough is worked, the tougher it bakes.',
      no: [
        ['Juice from the apples soaked into the crust, and it hardened as it baked.', 'The dough was already overworked when it left the food processor, before any apples went in.'],
        ['The new brand of butter was too hard, and it left dry, tough patches in the crust.', 'The quiche crust has the same butter in it, and it was tender.']
      ] },
    'bk-angel': { part: 'Cake pan', was: 'gave the cake nothing to grip',
      q: 'The batter was light and full of air. Why did the cake not stay tall?',
      yes: 'This cake climbs by clinging to its pan, and the new nonstick one was too slick to hold on to.',
      no: [
        ['The eggs were three weeks old, so the air in the whites did not last through the baking.', 'Eggs that old still beat up well, and the batter was right. The trouble began in the slick new pan.'],
        ['Turning the cake upside down to cool pulled it out of shape while it was still soft.', 'This cake is meant to hang while it cools. It came loose because it could not grip the nonstick pan.']
      ] },
    'bk-cake': { part: 'Butter softening', was: 'was skipped, so the butter was cold',
      q: 'The butter went in straight from the cooler. Why does that make a heavy cake?',
      yes: 'Beating soft butter with sugar fills it with tiny bubbles of air, and they lift the cake. Hard butter holds hardly any.',
      no: [
        ['The cold batter cooled the oven down, so the cakes never baked through.', 'The oven kept the right heat. The batter was heavy before it went in.'],
        ['Cold butter does not melt in the oven, so it stays in the cake as heavy lumps.', 'Any butter melts in a hot oven. By then it was too late to beat air into it.']
      ] },
    'bk-icing': { part: 'Dissolve sugar', was: 'left sugar grains behind',
      q: 'The buttercream tasted right all along. Where did the grit come from?',
      yes: 'It was sugar. The egg whites came off the warm water after two minutes, before the sugar in them had dissolved.',
      no: [
        ['It was butter. It went in too cold and broke into tiny hard bits.', 'Cold butter can look lumpy, but it beats smooth. The grit was there before the butter went in.'],
        ['It was egg. The whites got too hot over the water and cooked into tiny grains.', 'They were only over the water for two minutes, until they felt warm. That is too little heat, not too much.']
      ] },
    'bk-bagel': { part: 'Measure',
      q: 'Why did the mixer keep stopping and starting again?',
      yes: 'Each cup was packed with too much flour, and the mixer shuts itself off when dough is too stiff.',
      no: [
        ['Its motor was worn out. It overheated after a few minutes, even with dough of the normal stiffness.', 'It stopped because the dough was stiffer than it is built for. A new mixer would have stopped as well.'],
        ['The dough was too wet. It stuck to the hook and dragged the motor to a stop.', 'There was too much flour in the dough, so it was dry and stiff, not wet.']
      ] },
    'bk-caramel': { part: 'Saucepan', was: 'had old sugar stuck to it',
      q: 'Every batch was made with fresh sugar and water. Why did each one turn gritty?',
      yes: 'The pan was only rinsed, so dried sugar stayed on its sides. A few old grains can turn a whole pot gritty.',
      no: [
        ['The cook kept stirring the sugar while it boiled, and that turned it grainy.', 'It was only stirred at the start, before it boiled. The grains came from the sides of the pan.'],
        ['The burner was too hot, and it scorched the sugar before the cream went in.', 'The heat was right. Scorched sugar turns dark and bitter, and this was cloudy and gritty.']
      ] },
    'bk-croissant': { part: 'Butter slab',
      q: 'Why were some parts flaky and other parts like plain bread?',
      yes: 'Frozen butter cracks when it is rolled. Where it left a gap, the dough baked like plain bread.',
      no: [
        ['The croissants rose in a room that was too warm, and butter ran out of some of the layers.', 'They rose at the usual 78 degrees. The butter was already in pieces before the dough was folded.'],
        ['One side of the oven was cooler, so parts of the croissants did not bake through.', 'They all browned well, and the oven was even. The layers were uneven before they went in.']
      ] },

    // Dinner service (src/sigpacks/h-cooking.js)
    'hck-plates': { part: 'Plate warmer',
      q: 'The salmon left the flat top at the right time. How did it still dry out?',
      yes: 'The plate was too hot to hold, so the fish kept cooking on it, under the lid, all the way to the table.',
      no: [
        ['It went cold on the long walk to the far tables, and cold salmon turns dry.', 'It did not go cold. The plate under it was so hot that it was still cooking.'],
        ['The flat top was too hot, so the middle was already dry when the cook took it off.', 'The salmon was still right after its rest, and the chicken from the same flat top was fine.']
      ] },
    'hck-steam': { part: 'Soup pipe',
      q: 'The soup kettle was shut off. How could its pipe slow down the dumplings and the rice?',
      yes: 'The pipe is full of steam up to the valve, and it leaked under the floor. That left less for the rest.',
      no: [
        ['The valve was not quite shut, so the kettle was still taking steam away from the dumplings and the rice.', 'The kettle was cold, and no steam got as far as the valve. It leaked out of the pipe before that.'],
        ['The boiler is too small to keep four pipes full, even with two of them shut off.', 'The boiler was making plenty of steam. Part of it was leaking away under the floor.']
      ] },
    'hck-warmer': { part: 'Right probe',
      q: 'Both soups were hot. Why did the front of the warmer say they were too cool?',
      yes: 'It shows only the colder of its two probes, and the one under the bisque was reading too low.',
      no: [
        ['The soup was still hot, but the water under it had already started to cool.', 'The water was hot at both ends. One probe was reporting it wrong.'],
        ['The number is an average of both ends, and the middle of the warmer was cold.', 'It is not an average. It is the lower of the two readings, so one bad probe is enough to set it off.']
      ] },
    'hck-oven': { part: 'Thermostat', was: 'was holding too little heat',
      q: 'The thermostat was brand new. How could the oven run cool?',
      yes: 'Nobody checked it against a real thermometer, so the oven was cooler than the dial said.',
      no: [
        ['New parts take a few days of use before they reach their full heat.', 'A new thermostat should be right from the first day. This one was never checked against a thermometer.'],
        ['There was too little gas coming to the stove, and even a new thermostat cannot make up for that.', 'The gravy cooks on the same gas, right above the oven, and it was fine.']
      ] },
    'hck-oil': { part: 'Vinegar rinse', was: 'left cleaner in the pot',
      q: 'Why did three fills of good oil all foam?',
      yes: 'Some of the strong cleaner was still in the pot. It makes hot oil soapy, so it spoiled every new fill.',
      no: [
        ['All three came from the same poor batch of oil.', 'The other fryer has oil from the same delivery in it, and that one does not foam.'],
        ['The burner was too hot, and it broke the oil down within an hour.', 'The heat was right. The pot was not clean when the oil went in.']
      ] },
    'hck-line': { part: 'Griddle pilot',
      q: 'Everything looked fine at noon. What would have gone wrong at dinner?',
      yes: 'The griddle kept cutting out, because its small pilot flame kept dying. Food on it would cook unevenly.',
      no: [
        ['With everything turned on at once, there would not have been enough gas.', 'The gas was steady, and the range and the oven worked well. Only the griddle had a fault.'],
        ['The griddle would not have come on at all, so a hundred and forty first courses would be late.', 'The griddle did come on and get hot. It kept cutting out, and that is easy to miss on a quick try.']
      ] },

    // Before dawn (src/sigpacks/h-baking.js)
    'hbk-tray': { part: 'Baking sheet',
      q: 'The second batch had the same dough and the same minutes. Why did it spread?',
      yes: 'It went onto a pan still hot from the first batch, so the butter began to melt before the cookies were in the oven.',
      no: [
        ['The dough got too soft while it waited in the bowl.', 'The dough was still right when it was scooped. It went wrong when it touched the hot pan.'],
        ['The oven was hotter by then, so the cookies melted before they could set.', 'The oven was the same for both batches. The second one was already melting before it went in.']
      ] },
    'hbk-salt': { part: 'Weighed salt',
      q: 'What does salt have to do with bread that rises too fast and then falls?',
      yes: 'Salt slows the yeast down and makes dough stronger. Without it, the dough raced up and was too weak to stay up.',
      no: [
        ['Salt is what makes dough rise, so without it the loaves ran out of lift.', 'Yeast makes dough rise, and salt holds it back. These loaves rose too much, not too little.'],
        ['Nothing. It was the warm night that sped the dough up, and salt only adds taste.', 'The dough was already racing when it left the mixer, and the rolls in the same warm room were fine.']
      ] },
    'hbk-levain': { part: 'Feeding', was: 'gave the starter too little',
      q: 'The rolls have the same weak starter in them. Why did they still rise?',
      yes: 'They have packaged yeast as well, and it did all the work. The sourdough has only the starter.',
      no: [
        ['They bake in pans, but the sourdough bakes on the new stone floor of the oven, which kept it flat.', 'The stone floor was fine. The sourdough had too little lift long before it went into the oven.'],
        ['They were mixed early in the day, while the starter was still strong.', 'Both doughs take it from the same bowl, and it was already weak. The rolls had packaged yeast to help.']
      ] },
    'hbk-mousse': { part: 'Pineapple', was: 'kept the gelatin from setting',
      q: 'The cook put in twice the gelatin. Why did the mousse still not stand up?',
      yes: 'Fresh pineapple breaks gelatin down, so it ruined the extra dose as well. The canned fruit they used before does not.',
      no: [
        ['The box was too old, so twice as much only meant more weak gelatin.', 'The berry mousse has gelatin from the same box, and it stood up well.'],
        ['Pineapple is so juicy that even a double dose was watered down.', 'Juice was not the trouble. Canned pineapple is juicy too, and the mousse always set with that.']
      ] },
    'hbk-bloom': { part: 'Solid chocolate', was: 'was not stirred in evenly',
      q: 'The ganache came from the same tank. Why was it smooth when the shells had streaks?',
      yes: 'Shells set shiny only when the solid pieces are stirred in evenly. Ganache skips that step.',
      no: [
        ['The melted chocolate was streaky, but the cream in the ganache hid it.', 'The chocolate in the tank was fine. The streaks began when the solid chocolate was not stirred in evenly.'],
        ['The ganache never touched the new molds, and the molds had a film on them.', 'A little chocolate set aside before it touched the molds had streaks in it already.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
