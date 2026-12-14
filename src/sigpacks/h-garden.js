/* Signal set: Hard season, the Yard and garden shop's second set (grades 3 and 4). In each one the usual cure (more
   water, more feed, another bag) has been tried or is about to be, and it is not what the plant is missing. Each job is
   { id, skin, says, rig, herring?, scene, move, grade, questions, how }, as in src/sigpacks/a-garden.js.
   test/test-hard-sets.js checks the set; its pars are in test/fixtures/hard/garden.json.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var BURIED = ' Under the soil, so it costs one more to reach.';
  function job(id, grade, move, says, scene, rig, questions, how, more) {
    rig.skin = 'garden'; rig.questions = questions.length;
    var j = { id: id, skin: 'garden', says: says, rig: rig, scene: scene, move: move, grade: grade,
      questions: questions.map(function (x) { return { q: x[0], a: x[1] }; }), how: { h: how[0], b: how[1] } };
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-garden', shop: 'garden', area: 'Around the house', title: 'Hard season', blurb: 'Plants that get worse the more you help them.', jobs: [

    // 1. Twin bushes, one street, one kind: hers blooms and his makes only leaves. The year on his side differs at one point.
    job('hgd-bloom', 3, 'compare', [['Our blooms', 'dark'], ['Her blooms', 'steady'], ['Our leaves', 'steady']],
      'A front walk in the first week of July. Two hydrangeas of the same kind stand on either side of a low fence, planted the same weekend by two neighbors who split the order. Hers is covered in blue. His is the bigger and greener of the two and has not flowered in four years. He keeps a neat yard, and his tools hang in order in the garage.',
      { title: 'All leaves and no blue',
        story: 'Our leaves are big and green. Our blooms have not shown in four years, and her blooms next door are all over the bush. I am going to feed mine more.',
        parts: [p('supply', 0, 2, 'Same weather'),
          p('wire', 1, 1, 'Our stems', [0]), p('load', 2, 0, 'Our leaves', [1]), p('wire', 2, 1, 'Summer buds', [1]), p('wire', 3, 1, 'Fall trim', [3]), p('wire', 4, 1, 'Winter cold', [4]), p('wire', 5, 1, 'Late frost', [5]), p('wire', 6, 1, 'Spring swell', [6]), p('load', 7, 1, 'Our blooms', [7]),
          p('wire', 1, 3, 'Her stems', [0]), p('wire', 3, 3, 'Her buds', [9]), p('wire', 5, 3, 'Her winter', [10]), p('load', 7, 3, 'Her blooms', [11])],
        modules: [], fault: [4, 'dead'],
        manual: {
          system: 'Both bushes get the same sun and rain. This kind flowers on last year\'s wood: in late summer each stem sets the buds for the next year at its tips. Those buds then have to come through the fall, the winter and the last cold nights of spring before they swell and open. Leaves are another matter, because any stem can grow them new in spring.',
          modules: {},
          parts: { 0: 'Same weather: the sun and rain that fall on both sides of the fence.', 1: 'Our stems: the stems on his bush, tall and thick.', 2: 'Our leaves: the leaves on his bush.', 3: 'Summer buds: the buds his bush sets at the stem tips in August.',
            4: 'Fall trim: the October tidying of his bush.', 5: 'Winter cold: the months of hard freeze on his side.', 6: 'Late frost: the last freezing nights of spring.', 7: 'Spring swell: the buds fattening up in May.', 8: 'Our blooms: the flowers on his bush.',
            9: 'Her stems: the stems on her bush.', 10: 'Her buds: the buds her bush sets in August.', 11: 'Her winter: the cold months on her side of the fence.', 12: 'Her blooms: the flowers on her bush.' },
          notes: ['Tip: lay the two bushes side by side through one whole year. Look for the step that only one of them goes through.',
            'Symptom: plenty of leaves and no flowers. Causes: anything that happens to the buds between August and May.'] } },
      [['What do you do with it through the year?', 'Same as the roses. Water in summer, and I take it down to knee height before the snow so it looks tidy.'], ['What does your neighbor do with hers?', 'Nothing. It is a mess over there all winter.']],
      ['Next year\'s flowers are made this summer',
        'Bigleaf hydrangeas set their flower buds in late summer, at the tips of the stems that grew that year. Anything that takes the tips off between then and spring takes the flowers too. The bush answers with strong new stems and big leaves, so it looks healthier than ever.\n\n' +
        'Sun, rain and kind were the same on both sides of the fence. His buds were there in August and gone by November, before the winter had begun. The neat October cut had taken them, every year.\n\n' +
        'More feed would have given him more leaves. This kind is trimmed right after it flowers, or left alone apart from dead stems. Some hydrangeas flower on new wood and can be cut in spring, so find out which kind you have first.'],
      { herring: 'Winter cold' }),

    // 2. A healthy bed: limp at three and up by supper. Every watering has to be seen running before anyone adds one more.
    job('hgd-squash', 3, 'every', [['Squash', 'steady'], ['Cucumbers', 'steady']],
      'A vegetable bed in the second week of a hot July. It is eight in the morning, and the squash leaves stand up like umbrellas. She has photographs from three in the afternoon yesterday with every one of them hanging. Her brother set up three waterings on three hand valves last month. She has been thinking about a fourth.',
      { title: 'Limp at three, up by supper',
        story: 'Every afternoon my squash hangs like wet rags, and by dark it is up again. The cucumbers are fine. Is anything wrong, before I water it more?',
        parts: [p('supply', 0, 2, 'Spigot'), p('switch', 1, 1, 'Dawn soak', [0], { on: 1 }), p('wire', 2, 1, 'Drip line', [1]), p('switch', 1, 2, 'Evening soak', [0], { on: 0 }), p('wire', 2, 2, 'Soaker hose', [3]),
          p('or', 3, 2, 'Bed soil', [2, 4]), p('wire', 4, 2, 'Squash roots', [5]), p('wire', 5, 2, 'Vine stem', [6]), p('load', 6, 2, 'Squash', [7]),
          p('wire', 4, 0, 'Trellis row', [2]), p('load', 5, 0, 'Cucumbers', [9]),
          p('switch', 1, 4, 'Weekly soak', [0], { on: 0 }), p('wire', 2, 4, 'Deep line', [11]), p('load', 3, 4, 'Corn', [12])],
        modules: [], inspect: 1, limit: { min: 30 }, fault: null,
        manual: {
          system: 'One spigot feeds three waterings, each on its own hand valve. The dawn soak runs through the drip line and waters both the squash and the trellis row. The evening soak reaches the same squash bed through a soaker hose, for the hottest weeks. The weekly soak sends a long, slow drink to the corn. In the bed, the roots take water up and the stem carries it to the leaves.',
          modules: {},
          parts: { 0: 'Spigot: the outside faucet on the house.', 1: 'Dawn soak: the hand valve for the morning watering, open now.', 2: 'Drip line: the drip tubing along the bed and the trellis.', 3: 'Evening soak: the hand valve for the evening watering, closed now.',
            4: 'Soaker hose: the hose that sweats water along the squash row.', 5: 'Bed soil: the soil in the squash bed. Either watering can fill it.', 6: 'Squash roots: shallow and wide, in the top foot of soil.', 7: 'Vine stem: the thick stem at the base of each plant.',
            8: 'Squash: how the leaves stand when you look at them.', 9: 'Trellis row: the drip tubing at the foot of the trellis.', 10: 'Cucumbers: how the leaves on the trellis stand.', 11: 'Weekly soak: the hand valve for the corn, closed now.', 12: 'Deep line: the pipe out to the corn.', 13: 'Corn: how the corn does when its water is on.' },
          notes: ['Tip: a closed valve hides everything after it. Open each one and look before you say a bed is right or wrong.',
            'Two soaks share one bed, so each can cover for the other. Look at them one at a time.'] } },
      [['How do the leaves look first thing in the morning?', 'Perfect. That is what drives me crazy.'], ['What is the soil like a finger deep?', 'Damp. It is always damp.']],
      ['A leaf that sags in the sun and rises at dusk',
        'Big squash leaves can lose water faster than the roots lift it, even from damp soil. In the worst of the afternoon they go limp, which turns them out of the sun and slows the loss. By evening the roots have caught up and the leaves stand again. It looks alarming and does no harm.\n\n' +
        'Here nothing was wrong with the bed. Each watering worked on its own when the others were closed, the roots and stem carried it, and the plant stood straight every morning.\n\n' +
        'A plant that is still limp at breakfast is a different story: dry soil, rotted roots, a borer in the stem or a wilt disease. More water on damp soil would have brought on one of those.'],
      { herring: 'Vine stem' }),

    // 3. Two things the roots need at once: iron is there by the bagful, and the soil will not give it up.
    job('hgd-iron', 4, 'twoneeds', [['Blueberries', 'dim'], ['Azaleas', 'steady'], ['Clover', 'steady']],
      'A back yard with eight blueberry bushes along the edge of the lawn. The new leaves have come in pale yellow with thin green veins for two years now. An iron feed went on last spring and a second one this spring, and the leaves did not change. Around the front of the house, azaleas in the same native soil are dark green. The lawn is the best on the street.',
      { title: 'Fed iron twice, still yellow',
        story: 'My blueberries are yellow between the veins, so I fed them iron, twice. Nothing. The azaleas out front are fine, and the clover is too. The bushes must need even more.',
        parts: [p('supply', 0, 1, 'Iron feed'), p('wire', 1, 1, 'Soil iron', [0]), p('load', 2, 0, 'Clover', [1]), p('wire', 3, 1, 'Root iron', [1]),
          p('supply', 0, 3, 'Native soil'), p('load', 1, 4, 'Azaleas', [4]), p('wire', 1, 3, 'Lawn lime', [4]), p('wire', 2, 3, 'Pine mulch', [6]), p('wire', 3, 3, 'Sour soil', [7], { b: 1 }),
          p('and', 4, 2, 'Root uptake', [3, 8]), p('wire', 5, 2, 'Bush stems', [9]), p('wire', 6, 2, 'New leaves', [10]), p('load', 7, 2, 'Blueberries', [11])],
        modules: [], fault: [6, 'weak'],
        manual: {
          system: 'Blueberries need iron in the soil, and they need that soil to be sour. In sour soil the iron stays dissolved and the roots can drink it. As the soil turns sweeter, the same iron locks up into grains that the roots cannot use. So the roots do only as well as the worse of the two. The soil under this yard began sour on every side of the house, and what is spread and mulched around the bed has been changing it ever since.',
          modules: {},
          parts: { 0: 'Iron feed: the bag of iron from the garden center.', 1: 'Soil iron: how much iron is in the bed, from a lab test.', 2: 'Clover: grows between the bushes and is not fussy about soil.', 3: 'Root iron: the part of the iron that washes down to the roots.',
            4: 'Native soil: the soil the house was built on, sour on all sides.', 5: 'Azaleas: the bushes by the front door. They like it sour too.', 6: 'Lawn lime: what is spread on the grass each fall, up to the bushes.', 7: 'Pine mulch: needles and bark around the bushes.',
            8: 'Sour soil: how sour it is down among the blueberry roots.' + BURIED, 9: 'Root uptake: the roots drinking in dissolved iron. It takes iron and sour soil together.', 10: 'Bush stems: carry the sap up.', 11: 'New leaves: the young leaves at the tips.', 12: 'Blueberries: the color of the bushes.' },
          notes: ['Tip: when a plant needs two things at once, more of the one it has changes nothing. Read both sides where they meet.',
            'Symptom: pale young leaves with green veins. Causes: too little iron, soil that keeps it locked, or a plant that cannot move it.'] } },
      [['How do you keep the lawn so good?', 'I do what my father did. Feed in spring, and the white powder every October, right up to the bushes.'], ['Did you test the soil?', 'For iron. The lab said there is plenty. I did not ask for anything else.']],
      ['Plenty of iron, and none to drink',
        'Blueberries want soil with a pH of roughly 4.5 to 5.5, much more sour than most plants. At that level iron stays dissolved. As the pH climbs, iron turns into forms the roots cannot take up, and new leaves go yellow between green veins. The lab can find plenty of iron in soil like that.\n\n' +
        'The azaleas showed that the native soil was still sour on the side nobody had treated. Next to the blueberries, the lime on the lawn had taken the sourness out of it. Lime makes soil sweeter, which suits grass, and rain and feet carry it over the line.\n\n' +
        'Keep lime away from the bushes and test the pH before adding anything. Elemental sulfur can bring it down again, over months and by the label.'],
      { herring: 'Iron feed' }),

    // 4. The control obeys what it is told: two things go into it, and one of them is not what the ground says.
    job('hgd-probe', 4, 'inputs', [['Pepper drip', 'steady'], ['Corn drip', 'dark'], ['Rain gauge', 'steady']],
      'A market garden after six days of rain. Each bed has its own control box that opens the drip only when the soil is drier than the dial asks for. The corn box has kept its valve closed since Monday. The pepper box opens every morning, and the pepper leaves have started to yellow. The grower put in all the probes herself in April, and the peppers are at the stony end of the field.',
      { title: 'Watering in the rain',
        story: 'Six days of rain and the pepper drip still runs each morning. The corn drip has stayed off. The rain gauge is fine. I think the pepper box is ready for the trash.',
        parts: [p('supply', 0, 2, 'Wet week'), p('meter', 1, 2, 'Rain gauge', [0]), p('wire', 1, 1, 'Pepper soil', [0], { b: 1 }), p('sensor', 2, 1, 'Pepper probe', [2]), p('wire', 3, 1, 'Pepper lead', [3]),
          p('supply', 0, 0, 'Dial setting'), p('switch', 3, 0, 'Pepper dial', [5], { on: 1 }), p('cmp', 4, 0, 'Pepper box', [6, 4]), p('wire', 5, 0, 'Pepper valve', [7]), p('meter', 6, 0, 'Pepper drip', [8]),
          p('wire', 1, 4, 'Corn soil', [0]), p('sensor', 2, 4, 'Corn probe', [10]), p('wire', 3, 3, 'Corn dial', [5]), p('cmp', 4, 3, 'Corn box', [12, 11]), p('meter', 5, 3, 'Corn drip', [13])],
        modules: [], fault: [3, 'drift'],
        manual: {
          system: 'A probe sits in the soil of each bed and reports how damp the ground is right around it. The box compares that report with the dial and opens the drip only while the dial asks for more than the probe reports. Both dials are turned to the same mark. Rain falls on both beds alike. A box knows nothing about the field except what the probe and the dial tell it.',
          modules: {},
          parts: { 0: 'Wet week: six days of rain, the same on both beds.', 1: 'Rain gauge: the glass tube on the fence post.', 2: 'Pepper soil: the ground in the pepper bed. A trowel of it, from as deep as the pins go, tells you how damp it is.' + BURIED, 3: 'Pepper probe: two steel pins pushed into the pepper bed. Compare what it reports with the ground beside it.',
            4: 'Pepper lead: the line from the probe to the box.', 5: 'Dial setting: the mark both dials are turned to.', 6: 'Pepper dial: the dial on the pepper box. Turn it all the way down and it asks for no water at all.', 7: 'Pepper box: compares the dial with the probe and opens the valve.', 8: 'Pepper valve: lets water into the pepper drip.', 9: 'Pepper drip: whether the pepper drip is running.',
            10: 'Corn soil: the ground in the corn bed.', 11: 'Corn probe: two steel pins in the corn bed.', 12: 'Corn dial: the dial on the corn box.', 13: 'Corn box: the same box as the one on the peppers.', 14: 'Corn drip: whether the corn drip is running.' },
          notes: ['Tip: a control can only act on what it is told. Before you replace it, read both things that go into it, and then go and look at what they claim.',
            'Symptom: water runs on a wet bed. Causes: the ground, the report about it, the dial or the box.'] } },
      [['How did you put the probe in?', 'Pushed it in by hand. It hit stones, so I wiggled it until it went down.'], ['Have the two boxes ever agreed?', 'All of April, as far as I could tell. Then it got dry in May and the peppers started running more.']],
      ['A probe reads what touches it',
        'A soil moisture probe knows only the soil pressed against its pins. If it was wiggled into stony ground, or the soil dried and shrank away from it, there is air beside the pins. Air holds no water, so the probe calls wet ground dry, and it goes on saying so after the rain comes back.\n\n' +
        'The box did as it was told: the dial asked for more than the probe reported, so it opened the valve. The corn box, with the same dial and the same rain, stayed closed. The pepper ground itself was as wet as the corn ground. Only the report was low.\n\n' +
        'Growers set a probe in a snug hole, with a slurry of the same soil around it and no gaps. Then they check it against a trowel of soil now and then.'],
      { herring: 'Pepper box' }),

    // 5. Third bag of seed on the same patch: the seed is a victim, and the old lawn hides what is lying on the ground.
    job('hgd-seed', 4, 'upstream', [['New grass', 'dark'], ['Old lawn', 'steady'], ['Test pot', 'steady']],
      'A back lawn in the middle of June, with a bare patch the size of a car where a play set stood. The first bag of seed went down in early May, the second at the end of the month, and the third twelve days ago. Each time the ground was raked, covered with straw and kept damp. On the porch step, seed from the third bag is up thick in a flowerpot of store soil.',
      { title: 'Three bags and not one blade',
        story: 'Three bags of seed and no new grass. The old lawn around it is fine, and the test pot came up in a week. Maybe I got three bags from one old batch.',
        parts: [p('supply', 0, 2, 'Sprinkler'), p('wire', 1, 2, 'Topsoil', [0]), p('load', 2, 1, 'Old lawn', [1]), p('wire', 2, 2, 'Spring feed', [1], { b: 1 }), p('wire', 3, 2, 'Raked ground', [3]), p('wire', 4, 2, 'Straw cover', [4]), p('wire', 5, 2, 'Grass seed', [5]), p('wire', 6, 2, 'First roots', [6], { b: 1 }), p('load', 7, 2, 'New grass', [7]),
          p('supply', 0, 4, 'Porch pot'), p('wire', 1, 4, 'Pot seed', [9]), p('load', 2, 4, 'Test pot', [10])],
        modules: [], fault: [3, 'dead'], kills: [{ p: 6 }],
        manual: {
          system: 'Seed needs damp soil pressed against it, some warmth, and nothing in the way of its first root. The sprinkler keeps the topsoil damp for the old lawn and the patch alike. Grass that is already grown has deep roots and puts up with a lot. Seed lives in the top half inch, so it meets whatever has been spread, raked or laid there first. The flowerpot has store soil and was watered by hand.',
          modules: {},
          parts: { 0: 'Sprinkler: runs twice a day on the patch.', 1: 'Topsoil: the top few inches of the yard.', 2: 'Old lawn: the grown grass all around the patch.', 3: 'Spring feed: the granules his father-in-law spread over the whole yard in April, washed in by now.' + BURIED,
            4: 'Raked ground: the top half inch, loosened with a rake.', 5: 'Straw cover: a thin layer that keeps the seed damp.', 6: 'Grass seed: the seed lying in the patch, bag number three.', 7: 'First roots: the first thread out of each seed.' + BURIED, 8: 'New grass: blades showing in the patch.',
            9: 'Porch pot: a flowerpot of store soil.', 10: 'Pot seed: a pinch of seed from the same bag.', 11: 'Test pot: blades showing in the flowerpot.' },
          notes: ['Tip: when the same thing has been replaced three times, stop replacing it. Ask what it meets before it can grow.',
            'Symptom: nothing comes up in the patch, the same seed grows in a pot. Causes: anything between the topsoil and the first blade.'] } },
      [['What else went on the lawn this year?', 'My father-in-law did his usual bag in April. He says it feeds and keeps the weeds down at the same time.'], ['Any birds on the patch?', 'A few. There is still a lot of seed lying there, though.']],
      ['The bag that feeds grass and stops grass',
        'Many spring lawn products are two things in one bag: fertilizer, and a crabgrass preventer. The preventer lies in the top layer of soil and stops young roots as they leave the seed. It cannot tell crabgrass from lawn seed. Grown grass has its roots below that layer, so the old lawn looks better than ever.\n\n' +
        'The seed sprouted in the flowerpot, so the seed was good. In the yard the trouble was already there in the top layer, before the raking and the straw.\n\n' +
        'Labels give a waiting time before seeding, often two to four months. He can wait for early fall, the best time to seed cool-season grass anyway, and read the label on the next bag.'],
      { herring: 'Grass seed' }),

    // 6. Spitting heads and not a drop on the ground: on the side that pulls, a gap lets air in and no water out.
    job('hgd-pond', 4, 'shape', [['Flower beds', 'flickering'], ['Berry rows', 'flickering'], ['Patio pots', 'steady']],
      'A country place with a pond at the bottom of the field. A pump in a wooden box lifts pond water to the gardens, through a tank that takes the pulse out of the flow. The sprinklers have coughed and spat since the pump was drained and put back in spring. The owner has walked every foot of pipe uphill of the box and found it dry. House water runs the patio on its own hose.',
      { title: 'Sprinklers that cough and spit',
        story: 'The flower beds and the berry rows get water in spits, with air in between. The patio pots are on house water and they are fine. I found no puddle anywhere. New pump, I guess.',
        parts: [p('supply', 0, 2, 'Pond'), p('wire', 1, 2, 'Intake screen', [0]), p('wire', 2, 2, 'Intake hose', [1]), p('wire', 3, 2, 'Intake joint', [2]), p('wire', 4, 2, 'Pump', [3]), p('filter', 5, 2, 'Pressure tank', [4]),
          p('wire', 6, 1, 'Garden line', [5]), p('load', 7, 0, 'Flower beds', [6]), p('load', 7, 1, 'Berry rows', [6]),
          p('supply', 0, 4, 'House water'), p('wire', 1, 4, 'Patio hose', [9]), p('load', 2, 4, 'Patio pots', [10])],
        modules: [{ id: 'box', name: 'Pump box', line: 'A wooden box by the pond with the lid screwed down. What comes out of it can be read outside; take the lid off to reach what is in it.', parts: [3, 4] }],
        fault: [3, 'gappy'],
        manual: {
          system: 'The pump has two sides. On the pond side it pulls: the pressure in the hose from the pond is lower than in the air around it. On the garden side it pushes: everything uphill is under pressure. The tank takes the pulse out of the flow, so a wavering flow leaves it smooth, but it cannot fill in a gap. Both gardens run off one line from the tank, and the patio has house water.',
          modules: { box: 'Pump box: the pump and what feeds it, under one lid. A clear tube on the outlet shows how the water leaves.' },
          parts: { 0: 'Pond: full to the bank this spring.', 1: 'Intake screen: the strainer on the end of the hose, two feet under.', 2: 'Intake hose: the stiff hose from the pond to the box, on the side that pulls.', 3: 'Intake joint: where the hose screws onto the pump, on the side that pulls.', 4: 'Pump: pulls on one side and pushes on the other.',
            5: 'Pressure tank: smooths a wavering flow. It does not fill in gaps.', 6: 'Garden line: the pipe uphill to both gardens.', 7: 'Flower beds: how the sprinklers run there.', 8: 'Berry rows: how the sprinklers run there.', 9: 'House water: the line from the house.', 10: 'Patio hose: the hose to the pots.', 11: 'Patio pots: how their drip runs.' },
          notes: ['Tip: look at the shape of the flow, not only how much there is. Find the first place where it has gaps in it.',
            'Symptom: water comes in spits at every sprinkler. Causes: any one place between the pond and the split to the gardens.'] } },
      [['What was done to it in spring?', 'I drained it for winter and screwed it all back together in April. It went on by hand, easy as anything.'], ['Does the box get wet inside?', 'Dry as a bone when I put the lid on. No drip at all.']],
      ['A leak that lets air in',
        'Pipe on the push side of a pump leaks outward, so you find a puddle. Pipe on the pull side is at lower pressure than the air outside. A gap there drips nothing. It sips air, the pump swallows bubbles, and the sprinklers spit.\n\n' +
        'The tank smooths a wavering flow and cannot hide a gap, so the gaps had to start somewhere. Water came along the hose without a break in it, and past the threads where the hose meets the pump it came in pieces. That joint had gone back in spring by hand, without new tape or a new washer.\n\n' +
        'To find one, people wrap wet plastic film or wipe soapy water over each joint while the pump runs, and watch for it to be pulled in. A new pump on the same joint would spit as well.'],
      { herring: 'Pump' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
