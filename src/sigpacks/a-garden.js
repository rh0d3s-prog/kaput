/* Signal set: Yard and garden (docs/plan-shops.md, Gardening and plants, Wave B; design sheet docs/shops/gardening.md).
   Irrigation zones, drip lines, lawns, raised beds, pots, shade and feeding, on the garden skin: the signal is how
   well each plant gets what it needs, and the plants are the loads. Easiest first. Each job is { id, skin, says, rig,
   herring?, scene, move, grade, questions?, how }, as in src/sigpacks/6-electrical.js; grade is the planned grade
   (1 Trainee, 2 Apprentice, 3 Practitioner, 4 Senior), to be checked against real players. how is the how-it-works
   card shown in the Field manual after the job is solved. test/test-garden.js checks the set and pins its pars.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var BURIED = ' Buried: testing it costs one more.';
  var SCENES = {
    'gd-front': 'A front yard on a quiet street, watered by an in-ground system every morning at five. The lawn is green and even, but the roses and hostas in the bed by the porch are drooping, and the soil there is dry a finger deep. The owner has been away for two weeks, and a neighbor saw the sprinklers come on every morning. The bed and the lawn are on separate zones.',
    'gd-patch': 'A back lawn of tall fescue, watered by four pop-up heads on one zone. Every summer a brown patch about the size of a door shows up in the far corner, while the rest of the lawn stays green. The owner put a new nozzle on the corner head last week, and the patch is still there. The zone runs twenty minutes, three mornings a week.',
    'gd-drip': 'A corner lot with a lawn zone of pop-up heads and a drip zone for the shrub beds. Since the spring start-up the lawn heads barely rise, their spray stops a few feet out, and the lawn is thin all along the border. The shrubs on the drip zone look as good as ever. The system was blown out in the fall and started up again in April.',
    'gd-beds': 'Two matching cedar raised beds side by side, on one drip zone that runs fifteen minutes every morning. The lettuce in the left bed is crisp and green. The kale in the right bed has yellow lower leaves, and the ground under it stays soggy from one watering to the next. Both beds were planted the same week in April.',
    'gd-rain': 'A front and back lawn on an in-ground system with a timer in the garage. It has not rained in three weeks, both lawns are going brown, and neither zone has run in about three weeks. The timer shows the right time and the right schedule. On the gutter sits a small sensor that pauses watering after rain, and the timer has a setting to water around it.',
    'gd-pot': 'A shady patio with a row of pots on a small drip line run from the outside faucet. The fern in the big glazed pot wilts by every afternoon, even though the drip runs twice a day, while the herbs in the clay pots beside it are lush. Each pot is fed by a thin tube that branches off the line and ends in a dripper. The pots sit on a low wall out of the wind, and the owner slid them along it in spring to make room for a bench.',
    'gd-shade': 'A back yard that was sunny when the rose bed went in twelve years ago. This summer the roses grew long, thin canes and set only a few flowers, though the drip runs as always and they were fed in spring. The lawn in the middle of the yard is thick and green. Last year the neighbors put up a six-foot fence on the south side, and a silver maple at the corner has grown tall since the roses went in.',
    'gd-box': 'A big yard with three zones, run from a green valve box set into the lawn by the driveway. The front lawn and the side beds are fine, but the back lawn has had no water for a week, and its heads stay down when its zone comes on. The system is about fifteen years old, and the back zone was the last one added. The lid of the valve box is under the sod, and digging it out means cutting up the lawn.',
    'gd-line': 'A long lot with the vegetable garden at the far end, fed from the outside faucet on the house through a line buried the length of the yard. The beans and squash out there have wilted by noon all month, while the patio pots by the house look great. The line passes under a gravel path, a row of young trees and the lawn, in an order nobody wrote down. There is nothing to see along its length.',
    'gd-head': 'A wide front lawn watered by four pop-up heads on one zone, set head to head so each strip of grass gets spray from two of them. The whole lawn has thinned and browned over the past month, the north, middle and south strips alike. The shrub bed along the house, on its own drip zone, is doing well. The system runs at four in the morning, so nobody sees it, and the heads sit hidden in grass that needs mowing.',
    'gd-burn': 'A long boxwood hedge on a drip zone along the front walk. Since spring the leaf tips have turned brown and crisp, starting at the rim, and a white crust shows on the soil at the drip points. The lawn on its own zone is fine. In May the worst boxwood was dug out and a new one planted from the nursery, and now the new one is browning the same way.',
    'gd-tomato': 'A sunny vegetable garden with a bed of tomatoes and a bed of peppers, both watered by one soaker hose that runs off stored rainwater and is left on all summer. The peppers sit under a thick layer of straw, and the tomatoes have none. Half the tomatoes have a dark, leathery patch on the bottom. Weeks of dry weather just broke with a run of heavy storms. The owner has sprayed calcium on the plants twice, and the new fruit still shows it.'
  };
  var MOVES = { 'gd-front': 'free', 'gd-patch': 'guess', 'gd-drip': 'hidden', 'gd-beds': 'compare', 'gd-rain': 'flip', 'gd-pot': 'walk',
    'gd-shade': 'twoneeds', 'gd-box': 'ports', 'gd-line': 'split', 'gd-head': 'neighbor', 'gd-burn': 'upstream', 'gd-tomato': 'shape' };
  var GRADES = { 'gd-front': 1, 'gd-patch': 2, 'gd-drip': 2, 'gd-beds': 2, 'gd-rain': 2, 'gd-pot': 3, 'gd-shade': 3, 'gd-box': 3,
    'gd-line': 3, 'gd-head': 4, 'gd-burn': 4, 'gd-tomato': 4 };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'gd-front': [['When did it start?', 'While I was away. I came home to it.'], ['Did the sprinklers run?', 'The neighbor saw the lawn sprinklers every morning.']],
    'gd-patch': [['When does the patch show?', 'Every July and August. It greens up again in the fall.'], ['Has anything been built there?', 'Not by us. The builder graded the lot before the house went up.']],
    'gd-drip': [['When did it start?', 'At the spring start-up, the first time we ran it this year.'], ['Was anything done over the winter?', 'A plumber replaced the frozen shutoff by the house in March.']],
    'gd-beds': [['When did it start?', 'About a month after we planted.'], ['Were the two beds built the same way?', 'Same plans, a week apart. We ran out of a few things on the second one and made a trip to the store.']],
    'gd-rain': [['When did it last run?', 'The night of the big storm, three weeks ago.'], ['Has anyone changed the timer?', 'No. It shows the same schedule as always.']],
    'gd-pot': [['How often does it get water?', 'Twice a day, ten minutes each time.'], ['How long have you had the fern?', 'Five years or so. It has always been the showpiece of the patio.']],
    'gd-shade': [['How many hours of sun does the bed get?', 'I have never timed it. It used to be sunny all afternoon.'], ['Have you changed the watering?', 'I added ten minutes in June. Nothing changed.']],
    'gd-box': [['When did it stop?', 'About a week ago.'], ['Has any work been done out back?', 'A crew put in a new fence along the back last weekend.']],
    'gd-line': [['When did it start?', 'This spring. Last year the garden did fine.'], ['Has anything changed in the yard?', 'The poplars we planted have really taken off.']],
    'gd-head': [['When did it start?', 'About a month ago, around when the mowing crew changed.'], ['Have you watched it run?', 'No. It runs at four in the morning.']],
    'gd-burn': [['How do you feed the hedge?', 'Through the drip. A landscaper set it up two years ago.'], ['Did anything change this year?', 'The landscaper serviced the drip in March.']],
    'gd-tomato': [['How often do they get water?', 'Whenever there is water in the hose. I just leave it on.'], ['What has the weather been like?', 'Bone dry for three weeks, then a storm every other day.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'gd-front': ['How zones divide a yard',
      'An irrigation system splits a yard into zones. Each zone has its own valve, and the timer opens one valve at a time, so each zone gets the pressure it needs. A lawn zone feeds pop-up sprinkler heads; a bed zone often feeds drip tubing that waters each plant at its roots.\n\n' +
      'The green lawn showed that the supply, the backflow preventer and the main line were fine, so only the bed zone was left. A reading just past the bed valve found no water coming through while it was open. Valves stop opening when grit lodges in them or their rubber diaphragm tears. A pro opens the valve by hand at its bleed screw to see whether water passes, then cleans or rebuilds it.\n\n' +
      'Turn the water off at the main before you take a valve apart.'],
    'gd-patch': ['Why one patch of lawn browns first',
      'A lawn zone waters all of its grass for the same time, so a patch that browns first is getting less water than the rest, or holding less of it. Heads that are blocked, tilted or set to the wrong arc are the usual suspects, and they are the first thing to check.\n\n' +
      'Here the corner head put out a full spray, so the head and its riser were fine. The water reached the soil, and the soil could not hold it. A few inches down lay hard-packed fill and construction rubble, so the roots had only a thin layer to draw from. A pro pushes a long screwdriver or a soil probe into the patch. If it stops a few inches down, they dig to see what is there.\n\n' +
      'Dig out the debris and refill with good topsoil, or give that patch extra water on its own.'],
    'gd-drip': ['What a drip pressure regulator hides',
      'Drip tubing works at low pressure, often around 25 pounds per square inch, while pop-up heads need more, often 30 to 50. So a drip zone has a pressure regulator that holds the pressure past it near its setting whatever comes in, as long as enough comes in.\n\n' +
      'That is why the shrubs looked fine while the lawn suffered: the regulator hid a low supply, and a reading after it said nothing about its feed. Readings before the valves were low and the street side was fine. So the trouble was in the main line, where the new shutoff had been left partly closed after the repair. A pro checks the static pressure with a gauge on an outside faucet, then walks the line to the first point where it drops.\n\n' +
      'After any plumbing repair, open every shutoff all the way.'],
    'gd-beds': ['Why drip emitters have to match',
      'A drip emitter is rated by how much water it lets out in an hour: half a gallon, one gallon, two gallons. The rating is molded into the emitter and often shown by its color. Every plant on a zone gets the same minutes, so the emitters decide how much each bed gets.\n\n' +
      'The lettuce bed showed that the spigot, the valve and the header were fine, and what a good reading looks like at each point. On the kale side the riser and the line read the same as their twins, and the emitters put out far more. They were two-gallon emitters from a second trip to the store, where the lettuce bed had half-gallon ones. The soil was fine and only held what it was given. Roots need air as much as water, so a bed that never drains turns the lower leaves yellow.\n\n' +
      'Before digging out a wet bed, catch what one emitter gives in a cup for a minute and compare it with the next bed.'],
    'gd-rain': ['How a rain sensor pauses watering',
      'A rain sensor sits on a gutter or a post in the open. Inside are disks of cork or a similar material that swell when they get wet. As they swell they press a small lever that tells the timer to skip watering, and as they dry they shrink and let it go again.\n\n' +
      'Both zones were dry and the timer was calling for water, so the trouble was in what the zones shared. Setting the bypass sent the call around the sensor, and both lawns got water again. Old disks can stay swollen, or the cap packs with leaves and never dries out. A pro sets the bypass first, because it settles the question in a minute, then cleans or replaces the sensor and sets how much rain it waits for.\n\n' +
      'A sensor mounted where a sprinkler hits it will stop the watering every time.'],
    'gd-pot': ['Why a root-bound plant wilts',
      'A plant in a pot can use only the water its potting mix holds. Over the years roots fill the pot, circle the sides and push out the mix. Water then runs down the gap between the root mass and the pot and out of the drain hole, and the plant gets little of it, however often it is watered.\n\n' +
      'The herbs on the same line showed that the spigot and the drip line were fine. The feeder tube was not kinked and the emitter put out a full drip, so the water reached the pot. Sliding the plant out showed a solid mat of roots with almost no mix left. A pro tips the pot and slides the plant out before blaming the watering: circling roots and a pot that dries out within hours are the signs.\n\n' +
      'Move it to a pot a size or two larger with fresh mix, and loosen the circling roots first.'],
    'gd-shade': ['Why roses need full sun',
      'Roses bloom best with six hours or more of direct sun a day. With less, they grow long, thin canes as they reach for light, set fewer buds and catch more leaf diseases. Water and food cannot make up for missing light, because light is what the leaves turn into sugar.\n\n' +
      'The lawn showed that the spigot and the sun itself were fine. There was enough water all the way to the rose roots, so more watering was never going to help. A six-foot fence shades only a narrow strip in summer, when the sun is high, and the sun past it was still full. The drop came at the maple, whose branches now shade the bed for most of the afternoon. A pro maps the sun on a bed hour by hour before blaming the soil.\n\n' +
      'Have an arborist thin the tree, or move the roses to a sunnier spot in early spring.'],
    'gd-box': ['How to find a cut lateral',
      'Each zone valve feeds a lateral, a plastic pipe buried six to twelve inches under the lawn, with the heads on risers along it. A shovel, an aerator or a post-hole digger can cut a lateral clean through. The water then runs out into the soil at the cut, and the heads past it never rise.\n\n' +
      'The front lawn and the side beds showed that the supply and the manifold were fine. A reading just past the third valve showed water leaving the box, so the box was fine, and nobody had to cut the sod. Nothing reached the back heads, and the new fence posts sat right on the line of the pipe. A pro runs the zone and looks for a soggy spot or a sunken hole near where anyone dug, then digs there.\n\n' +
      'Call 811 before digging, and mark the sprinkler lines yourself: the locate marks will not show them.'],
    'gd-line': ['How roots squeeze a buried line',
      'Tree roots grow toward water, and a buried line that sweats or seeps at a fitting draws them in. Over a few seasons, roots that wrap around a soft plastic line can pinch it, and roots can grow into a fitting. The line still carries water, only less of it, so everything past that point is starved.\n\n' +
      'The patio pots showed that the outside faucet was fine. With four buried runs and nothing to see, the cheapest way in was the middle: the second run read enough and the third read too little. So the trouble was in the third run, where the young poplars had wrapped their roots around the line. A pro uses a pressure gauge at points along a long line, the same idea, and digs only where the drop shows.\n\n' +
      'Keep new trees well clear of buried lines, or run the line in a sleeve.'],
    'gd-head': ['How one broken head starves a zone',
      'Every head on a zone shares the water in one lateral. When a head breaks off or its body cracks, water pours out at that spot with nothing to hold it back. The pressure in the lawn pipe falls, and every other head on the zone sprays weakly or barely rises. The grass near the broken head gets almost nothing, and the rest of the zone gets too little.\n\n' +
      'The shrub bed showed that the supply was fine. Readings at the heads found weak spray at heads 1 and 2 and nothing coming out of head 3. A mower had cracked its body, so the water ran out into the soil below it. A pro runs the zone in daylight and walks it, looking for a head that does not rise, a bubbling spot or soggy ground, before touching the timer or the valve.\n\n' +
      'Heads set flush with the soil are less likely to be hit.'],
    'gd-burn': ['Why too much fertilizer burns leaves',
      'Fertilizer is salt. A little feeds the plant, but too much in the soil pulls water out of the roots instead of letting them take it up. The leaves lose water faster than the roots can replace it, so the tips and rims brown first, and a white crust of salt can build up on the soil.\n\n' +
      'The lawn showed that the supply was fine. On the drip zone, readings showed enough after the regulator and too much after the fertilizer injector: its dial had been turned up when the drip was serviced in spring. A new boxwood planted in that salty soil was bound to burn too, which is why the job came back. A pro checks the injector ratio and has the soil tested for salts before planting again.\n\n' +
      'Flush the bed with several long, slow soakings of plain water, then feed at the label rate.'],
    'gd-tomato': ['Why tomatoes get blossom end rot',
      'Blossom end rot is a dark, sunken patch on the bottom of the fruit. It comes from too little calcium reaching the growing fruit, but the soil is rarely low in calcium. Calcium moves only in the water the plant draws up, so when the soil swings from soaked to dry, the fast-growing fruit misses out.\n\n' +
      'The peppers looked fine because their straw evened out the swings, so they told you nothing about the water before it. One soil test read enough at every point; only a week of readings showed the water swinging, and it swung from the source. The rain barrel ran dry in the dry spell and overflowed after each storm. A pro asks how the garden is watered and checks the soil a few inches down on several days, not once.\n\n' +
      'Water deeply on a regular schedule, mulch the tomatoes, and skip the calcium spray.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'garden'; var j = { id: id, skin: 'garden', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'garden', shop: 'garden', area: 'Around the house', title: 'Yard and garden', blurb: 'Lawns, beds, pots and the water that keeps them growing. Find out what a plant is missing before you water more, feed more or plant again.', jobs: [

    // 1. The green lawn clears everything up to the valves; both dry plants share the bed zone.
    job('gd-front', [['Roses', 'dark'], ['Hostas', 'dark'], ['Front lawn', 'steady']], { title: 'Front bed is dry',
      story: 'The roses and the hostas in the front bed are drooping, and the soil there is dry. The front lawn looks fine.',
      parts: [p('supply', 0, 1, 'City water'), p('fuse', 1, 1, 'Backflow', [0]), p('wire', 2, 1, 'Main line', [1]),
        p('switch', 3, 0, 'Lawn valve', [2], { on: 1 }), p('wire', 4, 0, 'Lawn heads', [3]), p('load', 5, 0, 'Front lawn', [4]),
        p('switch', 3, 2, 'Bed valve', [2], { on: 1 }), p('wire', 4, 2, 'Drip header', [6]), p('load', 5, 1, 'Roses', [7]), p('load', 5, 3, 'Hostas', [7])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'City water comes in through the backflow preventer to the main line. The main line feeds two zone valves. The lawn valve sends water to the sprinkler heads on the front lawn. The other valve sends water to a drip header that waters the roses and the hostas. Each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'City water: the supply from the street, through the meter.', 1: 'Backflow: the backflow preventer that keeps yard water out of the house water.',
          2: 'Main line: the pipe from the backflow preventer to the valves.', 3: 'Lawn valve: opens the lawn zone, open now.', 4: 'Lawn heads: the pop-up sprinkler heads on the front lawn.',
          5: 'Front lawn: the grass by the street.', 6: 'Bed valve: opens the drip zone for the porch bed, open now.', 7: 'Drip header: the drip tubing that carries water along the bed.',
          8: 'Roses: the rose bushes by the porch.', 9: 'Hostas: the hostas under the front window.' },
        notes: ['Tip: read what is free first. If one plant gets enough, everything it shares with the thirsty ones is fine.',
          'Symptom: one zone dry, the other zone fine. Check from the point where they split.'] } }),

    // 2. The owner blames the corner head: test it first, and the soil past it is left.
    job('gd-patch', [['Corner lawn', 'dim'], ['Middle lawn', 'steady']], { title: 'Dry patch in the lawn',
      story: 'The corner lawn has a brown patch, and the middle lawn is green. I bet head 4 is still blocked, even with its new nozzle.',
      parts: [p('supply', 0, 1, 'City water'), p('switch', 1, 1, 'Lawn valve', [0], { on: 1 }), p('wire', 2, 1, 'Lawn pipe', [1]),
        p('wire', 3, 0, 'Head 1', [2]), p('load', 4, 0, 'Middle lawn', [3]), p('wire', 3, 2, 'Riser', [2]), p('wire', 4, 2, 'Head 4', [5]),
        p('wire', 5, 2, 'Corner soil', [6], { b: 1 }), p('load', 6, 2, 'Corner lawn', [7])],
      modules: [], fault: [7, 'weak'],
      manual: {
        system: 'The lawn valve opens the zone, and water fills the lawn pipe, which runs under the lawn. Head 1 waters the middle of the lawn. A riser carries water up to head 4 in the far corner, and its spray soaks into the topsoil there. The grass shows what reaches its roots.',
        modules: {},
        parts: { 0: 'City water: the supply from the street.', 1: 'Lawn valve: opens the lawn zone, open now.', 2: 'Lawn pipe: the buried pipe that feeds the heads.',
          3: 'Head 1: the pop-up head that waters the middle of the lawn.', 4: 'Middle lawn: the grass in the middle.', 5: 'Riser: the pipe from the lawn pipe up to head 4.',
          6: 'Head 4: the pop-up head in the far corner, with a new nozzle.', 7: 'Corner soil: the topsoil the grass roots grow in, in the corner.' + BURIED,
          8: 'Corner lawn: the grass in the far corner.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Check what it would show before you buy the part.',
          'Symptom: one patch thin, the rest of the zone green. Causes: anything from the lawn pipe to the corner grass.'] } },
      { herring: 'Head 4' }),

    // 3. The drip regulator lifts whatever reaches it, so the fine shrubs clear nothing before it.
    job('gd-drip', [['Lawn', 'dim'], ['Shrubs', 'steady']], { title: 'Sprinklers barely spray',
      story: 'The lawn is thin and the heads barely spray, but the shrubs on the drip are fine. So the water is fine, and the lawn heads must be worn out.',
      parts: [p('supply', 0, 1, 'City water'), p('wire', 1, 1, 'Main line', [0], { b: 1 }), p('fuse', 2, 1, 'Backflow', [1]), p('wire', 3, 1, 'Manifold', [2]),
        p('switch', 4, 0, 'Lawn valve', [3], { on: 1 }), p('wire', 5, 0, 'Lawn heads', [4]), p('load', 6, 0, 'Lawn', [5]),
        p('switch', 4, 2, 'Drip valve', [3], { on: 1 }), p('regulator', 5, 2, 'Regulator', [7]), p('wire', 6, 2, 'Drip tube', [8]), p('load', 7, 2, 'Shrubs', [9])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'City water comes in from the meter through the backflow preventer to a manifold that feeds two zone valves. The lawn valve sends water to the pop-up heads. The drip valve sends water through a pressure regulator to the drip tubing around the shrubs. The regulator brings any flow that reaches it to a steady, gentle pressure, so the drip gets enough even when the supply runs low. Each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'City water: the supply from the street.', 1: 'Main line: the pipe from the meter to the backflow preventer, with the house shutoff on it.' + BURIED,
          2: 'Backflow: the backflow preventer by the house.', 3: 'Manifold: the pipe that joins the two zone valves.', 4: 'Lawn valve: opens the lawn zone, open now.',
          5: 'Lawn heads: the pop-up heads on the lawn.', 6: 'Lawn: the grass around the house.', 7: 'Drip valve: opens the drip zone, open now.',
          8: 'Regulator: the pressure regulator on the drip zone, which brings any flow to a low, steady pressure.', 9: 'Drip tube: the drip tubing and emitters around the shrubs.',
          10: 'Shrubs: the shrub beds.' },
        notes: ['Tip: a regulator makes everything after it look normal. A good reading there says nothing about its feed.',
          'Symptom: the lawn thin, the drip zone fine. Check what the two share before the regulator.'] } },
      { herring: 'Lawn heads' }),

    // 4. Twin beds: the lettuce clears all they share and shows a good reading at each point; compare the kale side with it.
    job('gd-beds', [['Kale', 'steady'], ['Lettuce', 'steady']], { title: 'Kale turning yellow',
      story: 'The kale is yellowing and its bed stays soggy, while the lettuce in the bed next to it is fine. I think the kale soil is no good, and I am ready to dig it all out.',
      parts: [p('supply', 0, 2, 'Spigot'), p('switch', 1, 2, 'Bed valve', [0], { on: 1 }), p('wire', 2, 2, 'Header', [1]),
        p('wire', 3, 1, 'Lettuce riser', [2]), p('wire', 4, 1, 'Lettuce line', [3]), p('wire', 5, 1, 'Lettuce emitters', [4]), p('wire', 6, 1, 'Lettuce soil', [5], { b: 1 }), p('load', 7, 1, 'Lettuce', [6]),
        p('wire', 3, 3, 'Kale riser', [2]), p('wire', 4, 3, 'Kale line', [8]), p('wire', 5, 3, 'Kale emitters', [9]), p('wire', 6, 3, 'Kale soil', [10], { b: 1 }), p('load', 7, 3, 'Kale', [11])],
      modules: [], fault: [10, 'high'], modes2: 1,
      manual: {
        system: 'The spigot feeds the bed valve, and a buried header splits the water between the two beds. In each bed a riser brings the water up from the header to a drip line, and a row of drippers on the line lets it out onto the soil. The soil holds what the roots need and drains the rest away. The two beds are laid out the same way, part for part, and each plant shows what reaches its roots.',
        modules: {},
        parts: { 0: 'Spigot: the outside faucet on the house.', 1: 'Bed valve: opens the drip for both beds, open now.', 2: 'Header: the buried pipe that splits the water between the beds.',
          3: 'Lettuce riser: the pipe up from the header into the left bed.', 4: 'Lettuce line: the drip line across the left bed.', 5: 'Lettuce emitters: the drip emitters in the left bed, which set how much water comes out.',
          6: 'Lettuce soil: the soil in the left bed, where the lettuce roots grow.' + BURIED, 7: 'Lettuce: the lettuce in the left bed.',
          8: 'Kale riser: the pipe up from the header into the right bed.', 9: 'Kale line: the drip line across the right bed.', 10: 'Kale emitters: the drip emitters in the right bed, which set how much water comes out.',
          11: 'Kale soil: the soil in the right bed, where the kale roots grow.' + BURIED, 12: 'Kale: the kale in the right bed.' },
        notes: ['Tip: when one of two matching beds does well, everything they share is fine, and its readings show what a good one looks like. Compare the two beds point by point.',
          'Symptom: one bed too wet, its twin fine. Causes: anything on the wet bed\'s own side.'] } }),
    // 5. Water around the gutter shutoff: if the lawns come back, the part skipped is the one.
    job('gd-rain', [['Front lawn', 'dark'], ['Back lawn', 'dark']], { title: 'Sprinklers never run',
      story: 'Neither the front lawn nor the back lawn has had water in weeks. The timer shows the right time, but I think the timer is done for.',
      parts: [p('clock', 0, 1, 'Timer'), p('limit', 1, 0, 'Rain shutoff', [0], { s: 1 }), p('switch', 1, 2, 'Bypass', [0], { on: 0 }),
        p('or', 2, 1, 'Bypass tee', [1, 2]), p('wire', 3, 1, 'Zone feed', [3]), p('switch', 4, 0, 'Front valve', [4], { on: 1 }), p('switch', 4, 2, 'Back valve', [4], { on: 1 }),
        p('load', 5, 0, 'Front lawn', [5]), p('load', 5, 2, 'Back lawn', [6])],
      modules: [], fault: [1, 'dead'],
      manual: {
        system: 'The timer starts each watering on its schedule. The call to water passes through a shutoff on the gutter that pauses watering after rain, then on to the bypass tee. With the bypass set, the call also goes around the shutoff to the same tee. From the tee the zone feed reaches the front and back valves, and each lawn shows how much gets to it.',
        modules: {},
        parts: { 0: 'Timer: the watering timer in the garage, which starts each cycle.', 1: 'Rain shutoff: the rain sensor on the gutter, which pauses watering while its disks are wet. Sealed: it cannot be tested directly.',
          2: 'Bypass: the timer setting that sends the call around the gutter shutoff, off now.', 3: 'Bypass tee: where the shutoff path and the bypass path join.',
          4: 'Zone feed: the line that carries the call from the tee to the zone valves.', 5: 'Front valve: opens the front lawn zone, open now.', 6: 'Back valve: opens the back lawn zone, open now.',
          7: 'Front lawn: the grass in front.', 8: 'Back lawn: the grass in back.' },
        notes: ['Tip: when a path can be skipped, skip it and watch what follows. What changes, and what does not, tells you where the trouble is.',
          'Symptom: every zone dry, the timer running. Causes: anything from the timer to the zone feed.'] } },
      { herring: 'Timer' }),

    // 6. Walk from the drip line into the pot: tube, emitter, then slide the plant out to read past the mix.
    job('gd-pot', [['Fern', 'dim'], ['Herbs', 'steady']], { title: 'Potted fern wilts',
      story: 'The fern in the big pot wilts every afternoon, but the herbs on the same drip are lush. I think its dripper is blocked again, like last summer.',
      parts: [p('supply', 0, 1, 'Spigot'), p('wire', 1, 1, 'Drip line', [0]), p('wire', 2, 0, 'Herb emitter', [1]), p('load', 3, 0, 'Herbs', [2]),
        p('wire', 2, 2, 'Feeder tube', [1]), p('wire', 3, 2, 'Fern emitter', [4]), p('wire', 4, 2, 'Potting mix', [5]), p('wire', 5, 2, 'Root ball', [6]), p('load', 6, 2, 'Fern', [7])],
      modules: [{ id: 'pot', name: 'Fern pot', line: 'The glazed pot. Slide the plant out to reach the mix and the roots.', parts: [6, 7] }], fault: [7, 'weak'],
      manual: {
        system: 'The spigot feeds a drip line along the patio. The herb pots have an emitter right on the line. The fern pot sits farther off, so a thin feeder tube runs from the line to an emitter of its own, which drips water onto the potting mix. The mix holds the water and passes it to the roots, which take it up into the plant. Each plant shows how much gets to it.',
        modules: { pot: 'Fern pot: the glazed pot, with the mix and the roots inside. What reaches the fern can be read from outside; slide the plant out to reach the rest.' },
        parts: { 0: 'Spigot: the outside faucet on the patio wall.', 1: 'Drip line: the tubing along the row of pots.', 2: 'Herb emitter: the emitter in the herb pot.',
          3: 'Herbs: the basil and parsley in the clay pots.', 4: 'Feeder tube: the thin tube from the drip line to the fern pot.', 5: 'Fern emitter: the emitter at the end of the feeder tube, in the fern pot.',
          6: 'Potting mix: the mix in the fern pot, which holds the water.', 7: 'Root ball: the roots of the fern, which take up what the mix holds.', 8: 'Fern: the fern in the glazed pot.' },
        notes: ['Tip: walk the path in the order the water travels. The trouble sits between the last point with enough and the first point with too little.',
          'Symptom: one pot wilting, the others on the line fine. Check from where its water leaves the line to the plant.'] } }),
    // 7. Roses need water and sun together: the water side reads enough, so check the sun.
    job('gd-shade', [['Roses', 'dim'], ['Lawn', 'steady']], { title: 'Roses stopped blooming',
      story: 'The roses barely bloom and their canes are thin, while the lawn is lush. It started after the neighbors built that tall fence.',
      parts: [p('supply', 0, 0, 'Sun'), p('supply', 0, 3, 'Spigot'), p('wire', 1, 0, 'Open sky', [0]), p('wire', 1, 1, 'Fence', [0]), p('wire', 2, 1, 'Canopy', [3]),
        p('wire', 1, 3, 'Supply line', [1]), p('wire', 2, 2, 'Lawn heads', [5]), p('wire', 2, 4, 'Rose drip', [5]), p('wire', 3, 4, 'Rose emitter', [7]), p('wire', 4, 4, 'Rose soil', [8]),
        p('and', 3, 0, 'Grass', [2, 6]), p('and', 5, 2, 'Rose bush', [4, 9]), p('load', 4, 0, 'Lawn', [10]), p('load', 6, 2, 'Roses', [11])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'Every plant here needs two things at once: water at its roots and sun on its leaves. The spigot feeds a supply line to the lawn heads and to the rose drip, which waters the rose bed through its emitters. Sun reaches the lawn across open sky, and reaches the rose bed past the fence and the trees on the south side. A plant does only as well as the scarcer of the two, and each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'Sun: the sunlight on the yard.', 1: 'Spigot: the outside faucet that feeds the system.', 2: 'Open sky: the sun on the middle of the yard.',
          3: 'Fence: the new six-foot fence on the south side.', 4: 'Canopy: the branches of the silver maple at the corner, between the sun and the rose bed.',
          5: 'Supply line: the pipe from the spigot to the zones.', 6: 'Lawn heads: the sprinkler heads on the lawn.', 7: 'Rose drip: the drip line to the rose bed.',
          8: 'Rose emitter: the emitters at the base of the roses.', 9: 'Rose soil: the soil in the rose bed.', 10: 'Grass: the lawn, which needs both water and sun.',
          11: 'Rose bush: the roses, which need both water and sun.', 12: 'Lawn: how the lawn is growing.', 13: 'Roses: how the roses bloom.' },
        notes: ['Tip: a plant that needs two things does poorly when either runs low. Check both before you add more of one.',
          'Symptom: one bed doing poorly, the lawn fine. Causes: its water or its sun.'] } },
      { herring: 'Fence' }),

    // 8. Read what leaves the valve box before cutting up the lawn to dig it out.
    job('gd-box', [['Back lawn', 'dark'], ['Front lawn', 'steady'], ['Side beds', 'steady']], { title: 'Back lawn gets nothing',
      story: 'The back lawn gets no water, but the front lawn and the side beds are fine. The third valve in the valve box must be shot. Dig it up.',
      parts: [p('supply', 0, 2, 'City water'), p('fuse', 1, 2, 'Backflow', [0]), p('wire', 2, 2, 'Manifold', [1]),
        p('switch', 3, 1, 'Valve 1', [2], { on: 1 }), p('switch', 3, 2, 'Valve 2', [2], { on: 1 }), p('switch', 3, 3, 'Valve 3', [2], { on: 1 }),
        p('wire', 4, 1, 'Yard pipe 1', [3], { b: 1 }), p('wire', 4, 2, 'Yard pipe 2', [4], { b: 1 }), p('wire', 4, 3, 'Yard pipe 3', [5], { b: 1 }),
        p('load', 5, 1, 'Front lawn', [6]), p('load', 5, 2, 'Side beds', [7]), p('wire', 5, 3, 'Back heads', [8]), p('load', 6, 3, 'Back lawn', [11])],
      modules: [{ id: 'box', name: 'Valve box', line: 'The green box in the lawn with the three zone valves. What leaves each valve can be checked before the box is dug out.', parts: [2, 3, 4, 5] }],
      fault: [8, 'dead'],
      manual: {
        system: 'City water passes the backflow preventer into a manifold inside the valve box. Three zone valves sit on the manifold, and each sends water out of the box into its own pipe under the lawn. Zone 1 waters the front lawn, zone 2 the side beds, and zone 3 runs to the heads on the back lawn. Each plant shows how much gets to it.',
        modules: { box: 'Valve box: the manifold and the three zone valves. What leaves each valve can be tested from outside; dig the box out to reach the rest.' },
        parts: { 0: 'City water: the supply from the street.', 1: 'Backflow: the backflow preventer by the house.', 2: 'Manifold: the pipe inside the box that feeds the three valves.',
          3: 'Valve 1: the front lawn valve, open now.', 4: 'Valve 2: the side bed valve, open now.', 5: 'Valve 3: the back lawn valve, open now.',
          6: 'Yard pipe 1: the pipe under the front lawn.' + BURIED, 7: 'Yard pipe 2: the pipe to the side beds.' + BURIED,
          8: 'Yard pipe 3: the pipe under the yard to the back lawn.' + BURIED, 9: 'Front lawn: the grass in front.', 10: 'Side beds: the beds along the side of the house.',
          11: 'Back heads: the pop-up heads on the back lawn.', 12: 'Back lawn: the grass in back.' },
        notes: ['Tip: read the box before you dig it out. If what comes out of it is good, the box is fine.',
          'Symptom: one zone dry, the others fine. Causes: its valve, its pipe or its heads.'] } },
      { herring: 'Valve box' }),

    // 9. Four buried runs and nothing to see: test the middle.
    job('gd-line', [['Beans', 'dim'], ['Squash', 'dim'], ['Patio pots', 'steady']], { title: 'Far garden wilts by noon',
      story: 'The beans and the squash at the far end of the yard wilt by noon, but the patio pots by the house are fine.',
      parts: [p('supply', 0, 1, 'Spigot'), p('load', 1, 0, 'Patio pots', [0]), p('wire', 2, 1, 'Pipe 1', [0], { b: 1 }),
        p('wire', 3, 1, 'Pipe 2', [2], { b: 1 }), p('wire', 4, 1, 'Pipe 3', [3], { b: 1 }), p('wire', 5, 1, 'Pipe 4', [4], { b: 1 }), p('switch', 6, 1, 'Garden valve', [5], { on: 1 }),
        p('load', 7, 0, 'Beans', [6]), p('load', 7, 2, 'Squash', [6])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The outside faucet by the house feeds the patio pots and a line buried across the yard to the vegetable garden. The line is laid in four runs, joined by fittings along the way. At the far end the garden valve opens the drip over the beds. Each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'Spigot: the outside faucet on the house.', 1: 'Patio pots: the pots by the back door.', 2: 'Pipe 1: the first length of line, under the gravel path.' + BURIED,
          3: 'Pipe 2: the second length of line, under the lawn.' + BURIED, 4: 'Pipe 3: the third length of line, under the lawn.' + BURIED,
          5: 'Pipe 4: the last length of line, into the garden.' + BURIED, 6: 'Garden valve: opens the drip over the vegetable beds, open now.',
          7: 'Beans: the pole beans.', 8: 'Squash: the squash hills.' },
        notes: ['Tip: on a long line with nothing to see along it, test near the middle. Each test rules out half of what is left.',
          'Symptom: everything at the far end starved, the house end fine. Causes: anywhere along the buried line.'] } }),

    // 10. Every strip on the zone is thin: one head draining the lawn pipe starves its neighbors.
    job('gd-head', [['North lawn', 'dim'], ['Middle lawn', 'dim'], ['South lawn', 'dim'], ['Shrub bed', 'steady']], { title: 'Whole lawn thinning',
      story: 'The north lawn, the middle lawn and the south lawn are all thin. The shrub bed is fine. Did the city turn our water down?',
      parts: [p('supply', 0, 2, 'City water'), p('switch', 1, 1, 'Drip valve', [0], { on: 1 }), p('load', 2, 0, 'Shrub bed', [1]), p('switch', 1, 3, 'Lawn valve', [0], { on: 1 }),
        p('wire', 2, 3, 'Lawn pipe', [3], { b: 1 }), p('wire', 3, 1, 'Head 1', [4]), p('wire', 3, 2, 'Head 2', [4]), p('wire', 3, 3, 'Head 3', [4]), p('wire', 3, 4, 'Head 4', [4]),
        p('or', 4, 1, 'Strip A', [5, 6]), p('or', 4, 3, 'Strip B', [6, 7]), p('or', 4, 5, 'Strip C', [7, 8]),
        p('load', 5, 1, 'North lawn', [9]), p('load', 5, 3, 'Middle lawn', [10]), p('load', 5, 5, 'South lawn', [11])],
      modules: [], fault: [7, 'short'],
      manual: {
        system: 'City water feeds two zone valves. The drip valve waters the shrub bed. The lawn valve fills the lawn pipe under the lawn, and four pop-up heads on the lawn pipe spray the grass. Each strip of lawn gets spray from two heads, and it does as well as the better of the two. Each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'City water: the supply from the street.', 1: 'Drip valve: opens the shrub bed zone, open now.', 2: 'Shrub bed: the shrubs along the house.',
          3: 'Lawn valve: opens the lawn zone, open now.', 4: 'Lawn pipe: the buried pipe that feeds the four heads.' + BURIED,
          5: 'Head 1: the head at the north edge.', 6: 'Head 2: the head between the north and middle strips.', 7: 'Head 3: the head between the middle and south strips.',
          8: 'Head 4: the head at the south edge.', 9: 'Strip A: the north strip, sprayed by the first two heads.', 10: 'Strip B: the middle strip, sprayed by the two middle heads.',
          11: 'Strip C: the south strip, sprayed by the last two heads.', 12: 'North lawn: the grass in the north strip.', 13: 'Middle lawn: the grass in the middle strip.',
          14: 'South lawn: the grass in the south strip.' },
        notes: ['Tip: on a shared line, the plant that looks worst may not be where the trouble is. Something on the line can pull it down for all of them.',
          'Symptom: every strip on one zone thin, the other zone fine. Causes: anything on the lawn zone.'] } }),

    // 11. The new boxwood burns too: what feeds the hedge is still too rich.
    job('gd-burn', [['Boxwoods', 'steady'], ['Lawn', 'steady']], { title: 'Boxwoods keep browning',
      story: 'The boxwoods are brown at the tips, and the new one we planted in May is going too. The lawn is fine. The nursery sold us sick boxwoods.',
      parts: [p('supply', 0, 1, 'City water'), p('switch', 1, 0, 'Lawn valve', [0], { on: 1 }), p('load', 2, 0, 'Lawn', [1]),
        p('switch', 1, 2, 'Drip valve', [0], { on: 1 }), p('regulator', 2, 2, 'Regulator', [3]), p('wire', 3, 2, 'Injector', [4]), p('wire', 4, 2, 'Main 1', [5], { b: 1 }),
        p('wire', 5, 2, 'Main 2', [6], { b: 1 }), p('wire', 6, 2, 'Hedge row', [7]), p('load', 7, 2, 'Boxwoods', [8])],
      modules: [], fault: [5, 'high'], modes2: 1, kills: [{ p: 9 }],
      manual: {
        system: 'City water feeds the lawn valve and the drip valve. On the drip zone a regulator brings the pressure down for the drip, and after it a feeder draws plant food from a small tank into the water. Two buried lengths of main carry the water along the walk to the hedge row. The hedge row drips at the base of each boxwood, and each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'City water: the supply from the street.', 1: 'Lawn valve: opens the lawn zone, open now.', 2: 'Lawn: the grass along the walk.',
          3: 'Drip valve: opens the drip zone, open now.', 4: 'Regulator: the pressure regulator on the drip zone.',
          5: 'Injector: the fertilizer injector, which mixes plant food from its tank into the drip water at the ratio on its dial.',
          6: 'Main 1: the first buried length of drip main.' + BURIED, 7: 'Main 2: the second buried length of drip main.' + BURIED,
          8: 'Hedge row: the drip line along the hedge.', 9: 'Boxwoods: the boxwood hedge, one of them new this year.' },
        notes: ['Tip: when a new plant fails the same way as the old one, the plant was not the cause. Look at what feeds it before you plant another.',
          'Symptom: the hedge getting too much, the lawn fine. Causes: anything on the drip zone.'] } },
      { herring: 'Boxwoods' }),

    // 12. One soil test reads enough everywhere; only a week of readings shows the swings.
    job('gd-tomato', [['Tomatoes', 'flickering'], ['Peppers', 'steady']], { title: 'Tomatoes rot at the bottom',
      story: 'Half the tomatoes have a black patch on the bottom, but the peppers next to them are fine. The soil must be low in calcium.',
      parts: [p('supply', 0, 1, 'Rain barrel'), p('supply', 0, 3, 'Calcium'), p('wire', 1, 1, 'Soaker hose', [0]), p('wire', 1, 3, 'Soil food', [1]),
        p('wire', 2, 0, 'Pepper soil', [2]), p('filter', 3, 0, 'Mulch', [4]), p('load', 4, 0, 'Peppers', [5]),
        p('wire', 2, 2, 'Tomato soil', [2]), p('and', 3, 2, 'Tomato vine', [7, 3]), p('load', 4, 2, 'Tomatoes', [8])],
      modules: [], fault: [0, 'noisy'],
      manual: {
        system: 'One soaker hose waters both beds. In the pepper bed the water soaks into the soil under a layer of straw mulch, which keeps the soil evenly moist through wet and dry spells. The tomato bed has no mulch. A tomato vine needs water and calcium together, and the calcium reaches the fruit only in the water the plant takes up. Each plant shows how much gets to it.',
        modules: {},
        parts: { 0: 'Rain barrel: the barrel under the downspout, which feeds the soaker hose by gravity.', 1: 'Calcium: the calcium in the garden soil.',
          2: 'Soaker hose: the hose that seeps water along both beds.', 3: 'Soil food: the calcium the tomato roots can reach.', 4: 'Pepper soil: the soil in the pepper bed.',
          5: 'Mulch: the straw over the pepper bed, which evens out wet and dry spells.', 6: 'Peppers: the pepper plants.', 7: 'Tomato soil: the bare soil in the tomato bed.',
          8: 'Tomato vine: the tomato plants, which need water and calcium together.', 9: 'Tomatoes: the fruit on the vines.' },
        notes: ['Tip: when the amount is right and the plant still suffers, one soil test says little. Watch a week of readings at each point.',
          'Symptom: one bed in trouble, the mulched bed fine. Mulch can hide swings in the water before it.'] } },
      { herring: 'Calcium' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
