/* Signal set: Home plumbing (docs/plan-shops.md, Wave A, grades 1 to 3; design sheet docs/shops/home-plumbing.md).
   Supply water, drains and vents, and a private well, on the plumbing skin. Easiest first. Each job is
   { id, skin, says, rig, herring?, scene, move, grade, questions? }, as in src/sigpacks/6-home.js; grade is the
   planned grade (1 Trainee, 2 Apprentice, 3 Practitioner), to be checked against real players.
   Drains read the other way round: the flow starts at the sewer, and a fixture's reading is how freely it drains.
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'pl-aerator': 'A kitchen in a ten-year-old house. The faucet gives a thin, feeble stream on hot and on cold, while the bathroom sink down the hall runs at full force. Under the sink, both stop valves are turned all the way open. The city flushed the fire hydrants on this street last week, and the water ran brown for an hour.',
    'pl-fill': 'A hall bathroom. The toilet was flushed an hour ago and the tank is still empty, with no hiss of water coming in. The bathroom sink next to it runs normally. The stop valve behind the toilet is turned fully open, and the braided supply line looks new. The toilet is the one the house was built with, about twenty years ago.',
    'pl-hot': 'A two-story house with a gas water heater in the basement. Every hot tap in the house runs low, while every cold tap runs strong. The water still comes out hot. The heater is twelve years old, and it has never been flushed.',
    'pl-booster': 'A house at the top of a hill, where city pressure is always low, so a small booster pump in the garage lifts the pressure for the house. The garden sprinkler on the front hose barely reaches the lawn this week. Inside, the shower and the kitchen tap feel as strong as ever. The hose and the sprinkler are both new this spring.',
    'pl-washer': 'A laundry room with a front-loading washer. On a cold wash it takes forever to fill, and it shows a fill error halfway through. Everything in this house gets washed on cold. Both hookup valves on the wall are open, and the hoses were moved last month when the floor was retiled.',
    'pl-zone': 'A lawn sprinkler system with three zones, each with its own valve in a green box buried by the driveway. The controller in the garage is set to run zone 2, the back lawn, and nothing comes out of the heads there. Zone 1 and zone 3 ran this morning on schedule. A truck brought a load of topsoil across the back lawn last week.',
    'pl-frozen': 'The morning after the coldest night of the year, in an older house with a crawlspace. The bathroom has water, but the kitchen tap gives nothing at all, hot or cold. The kitchen sits on the north wall, and its supply pipe runs from the crawlspace up inside that outside wall. The crawlspace vents were left open this fall, and nothing is wet anywhere you can see.',
    'pl-tp': 'A tank water heater in a utility closet. The pipe off the top of the heater keeps dripping, and the hot tap in the kitchen spits and sputters. The kitchen cold tap runs strong and smooth. Two years ago it dripped the same way because the house pressure was too strong, and a new reducing valve fixed it then.',
    'pl-sewer': 'An older house with clay sewer pipe out to the street and a big maple in the front yard. Every drain in the house is slow, and this morning the basement floor drain had water standing in it after the washer drained. The owner has poured drain cleaner down the kitchen sink twice. There is a cleanout cap in the yard by the foundation.',
    'pl-vent': 'A bathroom added on the second floor ten years ago. The tub, the sink and the toilet all drain slowly and gurgle, while the kitchen downstairs drains fast. A drain company has snaked the bathroom branch twice this year and found nothing much. The vent pipe for the bathroom goes up through the attic and out the roof, and the attic was insulated again last winter.',
    'pl-filter': 'A house on city water with a sediment filter and a water softener in the basement, and a bypass valve beside the softener. Pressure at every inside tap has dropped over a few months. The outside faucet, which branches off before the basement equipment, still has strong pressure. A plumber left a quote for a new pressure reducing valve on the counter.',
    'pl-well': 'A country house on a private well, with the pump down the well and the rest of the equipment in the basement. The taps run strong, then low, then strong, and the needle on the basement gauge swings with them. A click comes from the basement every few seconds while a tap runs. The owner was told the well pump is failing, and the quote for a new one is on the fridge.'
  };
  var MOVES = { 'pl-aerator': 'free', 'pl-fill': 'walk', 'pl-hot': 'compare', 'pl-booster': 'hidden', 'pl-washer': 'flip', 'pl-zone': 'walk',
    'pl-frozen': 'split', 'pl-tp': 'guess', 'pl-sewer': 'split', 'pl-vent': 'twoneeds', 'pl-filter': 'flip', 'pl-well': 'shape' };
  var GRADES = { 'pl-aerator': 1, 'pl-fill': 1, 'pl-hot': 2, 'pl-booster': 2, 'pl-washer': 2, 'pl-sewer': 2, 'pl-vent': 2, 'pl-filter': 3, 'pl-zone': 3, 'pl-well': 3, 'pl-frozen': 3, 'pl-tp': 3 };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'pl-fill': [['Did it ever refill on its own?', 'Every time, until two days ago.'], ['Was any work done on it?', 'Only the supply line. I changed that myself last month.']],
    'pl-frozen': [['Is anything wet?', 'Nothing that we can see, not even under the sink.'], ['How cold did it get?', 'Well below freezing all night, with a hard wind.']],
    'pl-aerator': [['When did it start?', 'The day after the city flushed the hydrants. The water was brown for a while.'], ['Is it both hot and cold?', 'Both. Same thin stream either way.']],
    'pl-hot': [['Is the water still hot?', 'Hot as ever. There just is not much of it.'], ['Has anything been changed lately?', 'Nothing. It got worse slowly over the last year.']],
    'pl-booster': [['Has anyone worked on the water lately?', 'The city was working on our street last week, and I ran a new hose out front.'], ['Is it only outside?', 'Only the hose. Inside feels the same as always.']],
    'pl-washer': [['Is it slow on every cycle?', 'I only ever wash on cold, so I could not say.'], ['Was anything moved lately?', 'We pulled the washer out last month to retile the floor.']],
    'pl-zone': [['Did zone 2 ever run this season?', 'It ran fine until last week.'], ['Was anything done in the yard?', 'A truck dumped topsoil out back last Tuesday, and the valve box was dug out and cleaned the same day.']],
    'pl-tp': [['When does it drip?', 'Most of the day, a little at a time.'], ['Has the pressure been checked?', 'Not this time. Last time it was the pressure, so I assumed it was again.']],
    'pl-sewer': [['Which drain is worst?', 'The basement floor drain. It backs up when the washer empties.'], ['Do the neighbors have trouble?', 'Not that they have said.'], ['How old is the house?', 'Built in 1958. The sewer line is the original one.']],
    'pl-vent': [['What does it sound like?', 'A gurgle in the tub when the toilet flushes.'], ['What did the drain company find?', 'A little hair. They said the line was clear both times.']],
    'pl-filter': [['Did it drop all at once?', 'No. A little weaker every month, since about the spring.'], ['Has the softener been serviced?', 'We add salt every month.']],
    'pl-well': [['How often does it click?', 'Every few seconds while a tap is open. It used to be once a minute or so.'], ['How old is the equipment?', 'All of it came with the house, about fifteen years ago.']]
  };
  function job(id, skin, says, rig, more) {
    rig.skin = skin; var j = { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'pl-aerator': ['How a faucet aerator shapes the stream',
      'The house supply feeds every room. Under the kitchen sink, a shutoff valve feeds a flexible supply hose up to the faucet. The water leaves through the aerator, a small screen at the tip of the spout. It mixes air into the stream so it runs soft and does not splash.\n\n' +
      'Flushing the hydrants stirred up rust and grit in the main, and some of it lodged in the aerator screen. Every drop of water from that faucet, hot or cold, passes the screen, so both ran weak. The bath sink showed the house supply was fine. A plumber unscrews the aerator and opens the tap. Full flow without it means the faucet is fine and the screen needs cleaning.\n\n' +
      'After the water company works on the street, or after brown water, clean the aerators. A soak in vinegar loosens scale.'],
    'pl-fill': ['How a toilet refills itself',
      'The stop valve on the wall feeds a supply line up to the fill valve inside the tank. After a flush, the float drops, the fill valve opens and water hisses in. As the level rises the float rises with it, and at the set level the fill valve closes.\n\n' +
      'Twenty years of grit and scale had blocked the fill valve, so no water entered the tank. The sink next to it showed the house supply was fine. A plumber shuts the stop, holds the supply line over a bucket and opens the stop a little. Strong flow means the stop and the line are fine and the fill valve is at fault. The valve can often be cleared by flushing it or replaced for a few dollars.\n\n' +
      'Know where the stop valve behind each toilet is. It is the fastest way to stop an overflow.'],
    'pl-hot': ['Why steel and copper make a poor pair',
      'Cold water from the house main goes two ways: the cold trunk to every cold tap, and through the heater valve into the bottom of the water heater. Hot water leaves the top of the heater through a small steel pipe, the heater outlet, into the hot trunk that feeds every hot tap.\n\n' +
      'That small pipe had closed up inside with rust. Galvanized steel corrodes from the inside, and it corrodes faster where it touches copper, because the two metals in water act like a small battery. Every hot tap shares that nipple, so they all ran weak, while the cold side was strong. The heater was not the problem, and its valve was fully open. A plumber compares the flow at the heater with a hose on its drain, then checks the hot outlet. Rust scale in the nipple is easy to see once it is out.\n\n' +
      'Where steel meets copper, use a dielectric union, a fitting that keeps the two metals apart.'],
    'pl-booster': ['How a booster pump can hide a low supply',
      'City water comes up the hill at low pressure, through the valve at the curb meter, to a tee in the garage. One side feeds the front hose. The other feeds a booster pump, which lifts the pressure for the house. Anything before the booster affects both sides, but the booster hides it from the inside taps.\n\n' +
      'The curb valve had been left partly closed. The hose, before the booster, got only that weak flow. The booster made up the difference for the house, so the taps felt strong. The hose line was fine. A plumber puts a gauge on the hose tap and checks the curb valve. Pressure before the pump that is lower than the street normally gives means a restriction on the way in.\n\n' +
      'After any work at the meter, check that the curb valve is fully open. Ask the water company if it is theirs to turn.'],
    'pl-washer': ['How a washer fills',
      'The hot and cold hookup valves on the wall feed hoses to the back of the washer. Each inlet has a small screen to catch grit, then an electric solenoid valve that the washer opens for the wash it is running. The two meet at a fill tee into the drum. A cold wash opens only the cold valve.\n\n' +
      'Moving the hoses shook loose scale, and the cold inlet screen clogged, so cold water came in slowly and the washer timed out with a fill error. A hot wash filled fast, which showed the house supply and the tee were fine. A technician turns off the valves, takes off the cold hose and looks at the screen. A screen full of grit costs nothing to clean, while a new solenoid valve costs much more.\n\n' +
      'Replace rubber washer hoses every five years or so with braided steel ones. A burst hose can flood a room quickly.'],
    'pl-sewer': ['How a house drain reaches the street',
      'Every fixture drains by gravity. The kitchen drain and the bath branch join the main stack, which drops to the basement. It runs under the slab, past the cleanout, and out along the yard sewer pipe to the street. Everything in the house shares that last pipe.\n\n' +
      'Maple roots had grown into the clay pipe through its joints and were holding the water back. Every drain slowed, and the basement floor drain, the lowest opening, backed up first when the washer emptied. Drain cleaner in the kitchen sink could not reach a pipe under the yard. A plumber runs a cutting auger through the yard cleanout, then a camera to see the pipe. Roots show up clearly on the camera.\n\n' +
      'When several fixtures are slow at once, look at the pipe they share. Drain cleaners are caustic and can burn skin and eyes, so tell the plumber if you have used one.'],
    'pl-vent': ['Why a drain needs a vent',
      'A drain needs air as well as a slope. When water runs down a pipe, air has to follow it, or the water pulls a vacuum behind itself. The vent stack lets air in from the roof. Here the bath branch meets its vent at the drain tee, and the vent climbs through the attic and out the roof.\n\n' +
      'The roof vent was blocked by leaves and debris. With no air behind it, the water drained slowly and air was pulled through the fixtures instead, which is the gurgle. The fast kitchen sink showed the main stack was clear. Snaking the drain found nothing because the drain was clear. A plumber checks the vent opening on the roof and runs a hose or a snake down it.\n\n' +
      'A gurgling drain that is slow without being blocked points at the vent. Roof work is dangerous, so use a secured ladder and a harness.'],
    'pl-filter': ['How a bypass valve tests a treatment loop',
      'City water comes in through the service line to a tee for the outside faucet. The other side goes through the reducing valve and into a treatment loop: a sediment filter and a water softener. A bypass valve can send water around the loop, and the two paths meet again before the house taps.\n\n' +
      'The sediment filter had slowly filled with grit, so it held back more water month by month, and the pressure inside faded. The outside faucet branches off before the filter, so it stayed strong. A new reducing valve would not have helped. A plumber turns the bypass valve to send water around the loop. If the pressure comes back, the loop is the problem, and a look at the filter cartridge shows the dirt.\n\n' +
      'Change sediment cartridges on schedule, often every three to six months. A gauge before and after the filter shows when it is due.'],
    'pl-zone': ['How a sprinkler zone valve opens',
      'Water from the main passes the backflow preventer, which stops lawn water from flowing back into the drinking supply, and reaches a manifold of zone valves in a buried box. The controller opens one valve at a time by sending it a small electric signal. Each zone feeds its own pipe to its heads.\n\n' +
      'The zone 2 valve opened, but the zone pipe under the back lawn was blocked, likely crushed flat under the truck, so no water reached the heads. Zones 1 and 3 showed the main, the backflow and the manifold were fine. An irrigation technician listens and feels for the valve opening, or opens it by hand with its bleed screw. If the valve opens and nothing reaches the heads, the pipe is at fault.\n\n' +
      'Mark sprinkler lines and heads before a heavy load crosses the lawn or anyone digs. Many pipes run only a few inches down.'],
    'pl-well': ['How a pressure tank calms a well',
      'The well pump pushes water up through a check valve to a pressure tank. The tank holds a cushion of compressed air, often in a rubber bladder. As water comes in, the air squeezes. When a tap opens, the air pushes water out, so the pump can rest. A pressure switch starts the pump at a low setting and stops it at a high one.\n\n' +
      'The tank had lost its air cushion, so it held almost no water. Every tap drained it in seconds, the pressure swung, and the pressure switch clicked the pump on and off. The pump, the switch and the check valve were fine, but the pump was working too hard. A well technician switches off the pump, drains the tank, and checks the air pressure at its valve, which should be a little below the pump start pressure. A tank that is full of water when you tap on it is waterlogged.\n\n' +
      'Rapid cycling wears out a well pump quickly. Fix a waterlogged tank before it costs a pump.'],
    'pl-frozen': ['How a pipe freezes in an outside wall',
      'The city main feeds the house main in the crawlspace. One branch goes to the bathroom. The kitchen branch crosses the crawlspace, rises inside the north outside wall and comes out under the sink to its stop valve. A pipe in an outside wall is the coldest pipe in the house.\n\n' +
      'On the coldest night the water in the wall riser froze, and ice blocked the pipe. The kitchen got nothing, hot or cold, while the bathroom ran. The sink stop was open all along. A plumber follows the pipe from the last place water flows and feels for the coldest stretch. Then they thaw it gently with warm air, leaving the tap open so the melt can flow. They check for a split, because ice can crack a pipe.\n\n' +
      'Never thaw a pipe with an open flame. On very cold nights, open the cabinet doors and let a tap drip, and know where the main shutoff is.'],
    'pl-tp': ['How a relief valve can wear out',
      'City water arrives strong, and the reducing valve holds the house at normal pressure. The house main feeds the cold line and the water heater. Plumbers call the safety valve on top of the heater the T&P valve, for temperature and pressure. It opens if the tank pressure goes above its setting, usually 150 psi, or the water gets near boiling.\n\n' +
      'This time the safety valve itself had worn, and it lifted at a pressure it should hold. It dripped as it opened and closed. The cold tap ran strong and smooth, which says the house pressure was normal and the reducing valve was fine. A plumber puts a gauge on a tap to confirm normal pressure. Normal pressure with a dripping valve means the valve itself is bad.\n\n' +
      'The same symptom can have a different cause the second time. Test again before you repeat the last repair.']
  };

  SC.addSet({ id: 'plumbing', area: 'Around the house', title: 'Home plumbing', blurb: 'Faucets, toilets, drains, vents and a well. Find where the flow is lost before you buy the expensive part.', jobs: [

    // 1. Grade 1. The bath sink is free and clears the house supply; one test on the hose settles the rest.
    job('pl-aerator', 'plumbing', [['Faucet', 'dim'], ['Bath sink', 'steady']], { title: 'Kitchen faucet dribbles',
      story: 'The kitchen faucet only gives a thin stream, hot or cold. The bath sink runs fine.',
      parts: [p('supply', 0, 1, 'House supply'), p('load', 1, 0, 'Bath sink', [0]), p('switch', 1, 1, 'Sink shutoff', [0], { on: 1 }), p('wire', 2, 1, 'Supply hose', [2]),
        p('wire', 3, 1, 'Spout screen', [3]), p('load', 4, 1, 'Faucet', [4])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The house supply feeds the bathroom and the kitchen. Under the kitchen sink a shutoff valve feeds a flexible supply hose up to the faucet. The water leaves through a small screen at the tip of the spout that shapes the stream. Each outlet shows how much flow reaches it.',
        modules: {},
        parts: { 0: 'House supply: city water at normal pressure.', 1: 'Bath sink: the bathroom sink, fed from the same supply.', 2: 'Sink shutoff: the valve under the kitchen sink, open.',
          3: 'Supply hose: the braided hose from the stop to the faucet.', 4: 'Spout screen: the screen at the tip of the spout. It unscrews by hand.', 5: 'Faucet: the stream at the kitchen faucet.' },
        notes: ['Tip: if another outlet runs well, everything it shares with the weak one is good. Only the parts the weak one has to itself are left.',
          'Symptom table: one faucet weak, another outlet strong. Causes: any part that feeds only the weak one.'] } },
      { herring: 'Faucet' }),

    // 2. Grade 1. Walk from the stop valve to the tank.
    job('pl-fill', 'plumbing', [['Tank', 'dark'], ['Bath sink', 'steady']], { title: 'Toilet will not refill',
      story: 'The toilet tank stays empty after a flush, with no sound of filling. The bath sink next to it works. Maybe the supply line is kinked.',
      parts: [p('supply', 0, 1, 'House supply'), p('load', 1, 0, 'Bath sink', [0]), p('switch', 1, 1, 'Toilet shutoff', [0], { on: 1 }), p('wire', 2, 1, 'Supply line', [2]),
        p('wire', 3, 1, 'Fill valve', [3]), p('load', 4, 1, 'Tank', [4])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The house supply feeds the bathroom sink and the toilet. The toilet shutoff valve on the wall feeds a supply line up to the fill valve inside the tank. The fill valve lets water in until the float rises, then closes. The tank shows how much water reaches it.',
        modules: {},
        parts: { 0: 'House supply: city water at normal pressure.', 1: 'Bath sink: the sink beside the toilet.', 2: 'Toilet shutoff: the valve on the wall behind the toilet, open.',
          3: 'Supply line: braided line from the stop to the tank.', 4: 'Fill valve: the valve inside the tank that refills it after a flush.', 5: 'Tank: the water reaching the toilet tank.' },
        notes: ['Tip: walk the path in the order the water travels. The trouble sits between the last point with flow and the first point without.',
          'Symptom: a tank that does not refill while the sink works. Check from the stop valve to the tank.'] } },
      { herring: 'Supply line' }),

    // 3. Grade 2. Hot and cold share everything up to the heater; the cold side clears it, then split the hot side.
    job('pl-hot', 'plumbing', [['Kitchen hot', 'dim'], ['Shower hot', 'dim'], ['Cold taps', 'steady']], { title: 'Weak hot water everywhere',
      story: 'The kitchen hot and the shower hot both run low, though the water is as hot as ever. The cold taps are strong. I think the water heater is going.',
      parts: [p('supply', 0, 1, 'City main'), p('wire', 1, 1, 'House main', [0]), p('wire', 2, 2, 'Cold trunk', [1]), p('load', 3, 2, 'Cold taps', [2]),
        p('wire', 2, 0, 'Heater valve', [1]), p('wire', 3, 0, 'Water heater', [4]), p('wire', 4, 0, 'Heater outlet', [5]), p('wire', 5, 0, 'Hot trunk', [6]),
        p('load', 6, 0, 'Kitchen hot', [7]), p('load', 6, 1, 'Shower hot', [7])],
      modules: [], fault: [6, 'weak'],
      manual: {
        system: 'The city main feeds the house main, which splits into the cold trunk and the cold feed to the water heater. The heater valve lets cold water into the heater. Hot water leaves the top of the heater through a small steel pipe, the heater outlet, into the hot trunk, which feeds every hot tap. Each tap shows how much flow reaches it.',
        modules: {},
        parts: { 0: 'City main: street supply.', 1: 'House main: shared by the hot and cold sides.', 2: 'Cold trunk: the main cold pipe, to the cold taps.', 3: 'Cold taps: every cold tap in the house.',
          4: 'Heater valve: the shutoff on the cold pipe into the heater.', 5: 'Water heater: the tank, fed cold at the bottom.', 6: 'Heater outlet: the small steel pipe on the heater outlet.',
          7: 'Hot trunk: copper line to every hot tap.', 8: 'Kitchen hot: hot flow at the kitchen.', 9: 'Shower hot: hot flow at the shower.' },
        notes: ['Tip: hot and cold run side by side. When one side is fine, everything the two share is good.',
          'Symptom table: every hot tap weak, every cold tap strong. Causes: something on the hot side, from the heater valve to the hot trunk.'] } },
      { herring: 'Water heater' }),

    // 4. Grade 2. The booster pump makes the inside taps look fine whatever its feed is doing.
    job('pl-booster', 'plumbing', [['Sprinkler', 'dim'], ['Kitchen tap', 'steady'], ['Shower', 'steady']], { title: 'Weak hose, strong taps',
      story: 'The sprinkler on the front hose barely reaches the lawn. The kitchen tap and the shower are as strong as ever. Maybe the hose line is blocked.',
      parts: [p('supply', 0, 1, 'City main'), p('wire', 1, 1, 'Curb valve', [0]), p('wire', 2, 1, 'Hose tee', [1]), p('wire', 3, 0, 'Hose line', [2]),
        p('load', 4, 0, 'Sprinkler', [3]), p('buffer', 3, 1, 'Booster pump', [2]), p('wire', 4, 1, 'House main', [5]), p('load', 5, 1, 'Kitchen tap', [6]), p('load', 5, 2, 'Shower', [6])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'City water comes up the hill with little pressure to spare, through the valve at the curb meter, to a tee in the garage. One side of the tee feeds the front hose line. The other side feeds a booster pump, which brings weak water up to normal pressure for the house. The inside taps show what the pump gives, not what it is fed.',
        modules: {},
        parts: { 0: 'City main: street supply.', 1: 'Curb valve: the valve at the curb meter.', 2: 'Hose tee: splits the supply between the hose and the pump.',
          3: 'Hose line: from the tee to the front hose tap.', 4: 'Sprinkler: flow at the front hose.', 5: 'Booster pump: brings the house up to normal pressure.',
          6: 'House main: from the pump to the taps.', 7: 'Kitchen tap: flow at the kitchen.', 8: 'Shower: flow at the shower.' },
        notes: ['Tip: a pump or a regulator makes everything after it look normal. A good reading there says nothing about its feed.',
          'Symptom table: weak outside, strong inside. Causes: anything from the street to the sprinkler.'] } },
      { herring: 'Hose line' }),

    // 5. Grade 2. Turn the hot side on and see whether the drum fills.
    job('pl-washer', 'plumbing', [['Washer fill', 'dim']], { title: 'Washer slow to fill',
      story: 'The washer fill is slow and the washer gives up halfway. My guess is the cold hose got kinked when we moved it.',
      parts: [p('supply', 0, 1, 'House main'), p('wire', 1, 0, 'Hot hose', [0]), p('wire', 1, 2, 'Cold hose', [0]), p('wire', 2, 0, 'Hot screen', [1]),
        p('wire', 2, 2, 'Cold screen', [2]), p('switch', 3, 0, 'Hot solenoid', [3], { on: 0 }), p('switch', 3, 2, 'Cold solenoid', [4], { on: 1 }),
        p('or', 4, 1, 'Fill tee', [5, 6]), p('load', 5, 1, 'Washer fill', [7])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The house main feeds the hot and cold hookup valves on the laundry wall, and a hose runs from each to the back of the washer. Each inlet on the washer has a small screen, then an electric valve the washer opens for the wash it is doing. The two valves meet at a tee that fills the drum, and the drum takes whichever side gives more. A cold wash opens only the cold valve.',
        modules: {},
        parts: { 0: 'House main: feeds both hookup valves.', 1: 'Hot hose: hot hookup to the washer.', 2: 'Cold hose: cold hookup to the washer.',
          3: 'Hot screen: the inlet screen on the hot side of the washer.', 4: 'Cold screen: the inlet screen on the cold side of the washer.', 5: 'Hot solenoid: the washer valve for hot water, off on a cold wash.',
          6: 'Cold solenoid: the washer valve for cold water, on for a cold wash.', 7: 'Fill tee: takes the stronger of the two sides into the drum.', 8: 'Washer fill: the flow into the drum.' },
        notes: ['Tip: when a machine has two ways to do the same job, switch to the other one. If that works, everything they share is good.',
          'Symptom table: slow fill. Causes: the supply, or the side of the hookup in use, from the hose to the washer valve.'] } },
      { herring: 'Cold hose' }),

    // 6. Grade 2. Every drain slow, the lowest one worst: the trouble is in what they all share. Start at the cleanout.
    job('pl-sewer', 'plumbing', [['Basement drain', 'dim'], ['Kitchen sink', 'dim'], ['Tub', 'dim'], ['Toilet', 'dim']], { title: 'Every drain is slow',
      story: 'The kitchen sink, the tub and the toilet all drain slowly, and the basement drain backs up when the washer empties. I keep pouring cleaner in the kitchen sink.',
      parts: [p('supply', 0, 2, 'Street sewer'), p('wire', 1, 2, 'Yard pipe', [0], { b: 1 }), p('wire', 2, 2, 'Cleanout', [1]), p('wire', 3, 2, 'Under slab', [2], { b: 1 }),
        p('wire', 4, 3, 'Floor trap', [3]), p('load', 5, 3, 'Basement drain', [4]), p('wire', 4, 1, 'Main stack', [3]), p('wire', 5, 0, 'Kitchen drain', [6]),
        p('load', 6, 0, 'Kitchen sink', [7]), p('wire', 5, 1, 'Bath branch', [6]), p('load', 6, 1, 'Tub', [9]), p('load', 6, 2, 'Toilet', [9])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'Drains are drawn backward here: the path starts at the street sewer, and each fixture shows how freely it drains. The yard sewer pipe runs under the yard from the street to a cleanout by the foundation, then under the basement slab. From there the floor drain has its own trap, and the main stack rises to the kitchen drain and the bathroom branch. Anything that holds water back in the shared line slows every fixture it serves, and the lowest one backs up first.',
        modules: {},
        parts: { 0: 'Street sewer: the city line under the street.', 1: 'Yard pipe: the clay pipe under the front yard. Buried: testing it costs one extra test.',
          2: 'Cleanout: the capped opening by the foundation, where the line can be checked.', 3: 'Under slab: the drain under the basement floor. Buried: testing it costs one extra test.',
          4: 'Floor trap: the bend that holds water under the basement floor drain.', 5: 'Basement drain: how freely the floor drain drains.', 6: 'Main stack: the vertical drain up through the house.',
          7: 'Kitchen drain: the pipe from the stack to the kitchen sink.', 8: 'Kitchen sink: how freely it drains.', 9: 'Bath branch: from the stack to the bathroom.', 10: 'Tub: how freely it drains.', 11: 'Toilet: how freely it flushes.' },
        notes: ['Tip: when every fixture is slow, the trouble is in what they all share, not in the one you noticed first.',
          'Tip: on a long shared line, test first where it can be reached without digging.'] } },
      { herring: 'Kitchen sink' }),

    // 7. Grade 2. A drain needs a clear pipe and air from the vent; the pipe was snaked twice.
    job('pl-vent', 'plumbing', [['Tub', 'dim'], ['Bath sink', 'dim'], ['Toilet', 'dim'], ['Kitchen sink', 'steady']], { title: 'Slow, gurgling bathroom',
      story: 'The tub, the bath sink and the toilet upstairs drain slowly and gurgle. The kitchen sink drains fast. A drain company snaked the bath branch twice this year, and it made no difference.',
      parts: [p('supply', 0, 2, 'Sewer'), p('wire', 1, 2, 'Main stack', [0]), p('wire', 2, 0, 'Kitchen drain', [1]), p('load', 3, 0, 'Kitchen sink', [2]),
        p('wire', 2, 2, 'Bath branch', [1]), p('supply', 1, 3, 'Roof vent'), p('wire', 2, 3, 'Attic vent', [5], { b: 1 }), p('wire', 3, 3, 'Vent riser', [6]),
        p('and', 4, 2, 'Drain tee', [4, 7]), p('load', 5, 1, 'Tub', [8]), p('load', 5, 2, 'Bath sink', [8]), p('load', 5, 3, 'Toilet', [8])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'Drains are drawn backward here: the path starts at the sewer, and each fixture shows how freely it drains. The main stack feeds the kitchen drain and the bathroom branch. A drain only runs freely when air can follow the water, so air comes in at the top of the vent on the roof, down through the attic, and meets the bathroom branch at the drain tee. The tee drains only as well as the poorer of the two: a clear pipe with too little air is still slow.',
        modules: {},
        parts: { 0: 'Sewer: where everything drains to.', 1: 'Main stack: shared by the kitchen and the bathroom.', 2: 'Kitchen drain: the drain pipe from the kitchen sink.', 3: 'Kitchen sink: how freely it drains.',
          4: 'Bath branch: the bathroom drain line from the stack.', 5: 'Roof vent: the open top of the vent pipe on the roof, where the air comes in.',
          6: 'Attic vent: the vent pipe across the attic. Hard to reach: testing it costs one extra test.',
          7: 'Vent riser: the vent pipe from the attic down to the drain tee.', 8: 'Drain tee: where the bathroom drain meets its vent.', 9: 'Tub: how freely it drains.',
          10: 'Bath sink: how freely it drains.', 11: 'Toilet: how freely it flushes.' },
        notes: ['Tip: a drain needs two things: a clear pipe and air behind the water. When the pipe is clear, check the other one.',
          'Symptom table: one group of fixtures slow and gurgling, the rest fine. Causes: their branch, or the vent they share.'] } },
      { herring: 'Bath branch' }),

    // 8. Grade 3. Open the bypass: if the pressure comes back, the trouble is in the treatment equipment.
    job('pl-filter', 'plumbing', [['Kitchen tap', 'dim'], ['Shower', 'dim'], ['Outside faucet', 'steady']], { title: 'Pressure fading inside',
      story: 'The kitchen tap and the shower have been getting weaker for months. The outside faucet is still strong. The plumber says the reducing valve is going.',
      parts: [p('supply', 0, 1, 'City main'), p('wire', 1, 1, 'Service line', [0]), p('wire', 2, 1, 'Hose tee', [1]), p('wire', 3, 0, 'Hose line', [2]),
        p('load', 4, 0, 'Outside faucet', [3]), p('regulator', 3, 1, 'Reducing valve', [2], { b: 1 }), p('wire', 4, 1, 'Filter housing', [5]), p('wire', 5, 1, 'Softener', [6]),
        p('switch', 4, 2, 'Bypass valve', [5], { on: 0 }), p('or', 6, 1, 'Rejoin tee', [7, 8]),
        p('load', 7, 0, 'Kitchen tap', [9]), p('load', 7, 2, 'Shower', [9])],
      modules: [{ id: 'treat', name: 'Treatment loop', line: 'The sediment filter and the softener, plumbed in a loop beside the bypass. Its outlet can be checked without opening anything.', parts: [6, 7] }],
      fault: [6, 'weak'],
      manual: {
        system: 'City water comes in through the service line to a tee that feeds the outside faucet. The other side goes through the reducing valve, then a sediment filter and a softener in a loop. A bypass valve beside the loop can send water around it, and the two meet again at a tee that takes the stronger flow. From there the house lines feed the taps.',
        modules: { treat: 'Treatment loop: the sediment filter and the softener. Its outlet, the softener side, can be checked from outside; open it to reach the filter.' },
        parts: { 0: 'City main: street supply.', 1: 'Service line: from the street to the house.', 2: 'Hose tee: feeds the outside faucet, before the basement equipment.', 3: 'Hose line: to the outside bib.',
          4: 'Outside faucet: the faucet on the outside wall.', 5: 'Reducing valve: holds the house at normal pressure, whatever comes in. It sits in a pit by the meter: testing it costs one extra test.', 6: 'Filter housing: the sediment filter and its cartridge.',
          7: 'Softener: the softener tank and its valve.', 8: 'Bypass valve: sends water around the loop, shut.', 9: 'Rejoin tee: takes the stronger of the loop and the bypass.',
          10: 'Kitchen tap: flow at the kitchen.', 11: 'Shower: flow at the shower.' },
        notes: ['Tip: when a piece of equipment has a bypass, use it. If the pressure comes back with the bypass open, the trouble is in what it goes around.',
          'Symptom table: weak at every inside tap, strong at the hose. Causes: anything between the hose tee and the taps.'] } },
      { herring: 'Reducing valve' }),

    // 9. Grade 3. One zone dry: walk the meter out from its valve to its heads, minding what is buried.
    job('pl-zone', 'plumbing', [['Back lawn', 'dark']], { title: 'One sprinkler zone dry',
      story: 'The controller says zone 2 is running, but nothing comes out on the back lawn. Zones 1 and 3 ran fine this morning.',
      parts: [p('supply', 0, 1, 'Yard main'), p('wire', 1, 1, 'Backflow', [0]), p('wire', 2, 1, 'Manifold', [1], { b: 1 }), p('switch', 3, 0, 'Zone 1', [2], { on: 0 }),
        p('load', 4, 0, 'Front lawn', [3]), p('switch', 3, 1, 'Zone 2', [2], { on: 1 }), p('wire', 4, 1, 'Zone pipe', [5], { b: 1 }), p('wire', 5, 1, 'Sprinkler heads', [6]), p('load', 6, 1, 'Back lawn', [7]),
        p('switch', 3, 2, 'Zone 3', [2], { on: 0 }), p('load', 4, 2, 'Flower beds', [9])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The main feeds the backflow preventer, then a manifold in a buried valve box. Three zone valves sit on the manifold, and the controller opens one at a time. Zone 2 feeds a pipe under the back lawn to its sprinkler heads. Each lawn or bed shows how much water reaches it.',
        modules: {},
        parts: { 0: 'Yard main: the house supply to the yard.', 1: 'Backflow: the backflow preventer by the house.', 2: 'Manifold: the pipe in the valve box that feeds all three valves. Buried: testing it costs one extra test.',
          3: 'Zone 1: valve for the front lawn.', 4: 'Front lawn: flow at the zone 1 heads.', 5: 'Zone 2: valve for the back lawn.', 6: 'Zone pipe: plastic pipe under the back lawn. Buried: testing it costs one extra test.',
          7: 'Sprinkler heads: the heads on the back lawn, fed by zone 2.', 8: 'Back lawn: flow at the zone 2 heads.', 9: 'Zone 3: valve for the flower beds.', 10: 'Flower beds: flow at the zone 3 drip line.' },
        notes: ['Tip: if one zone runs, everything it shares with the dry one is good.',
          'Symptom table: one zone dry, the others fine. Causes: that zone valve, its pipe, or its heads.'] } },
      { herring: 'Zone 2' }),

    // 10. Grade 3. Every gauge surges; the pattern at each part from the switch to the tank says where it starts.
    job('pl-well', 'plumbing', [['Kitchen tap', 'flickering'], ['Shower', 'flickering'], ['Tank gauge', 'flickering']], { title: 'Surging well water',
      story: 'The kitchen tap and the shower surge, and the tank gauge swings with them. Something in the basement clicks every few seconds. We were told the well pump is failing.',
      parts: [p('supply', 0, 1, 'Pump power'), p('switch', 1, 1, 'Pressure switch', [0], { on: 1 }), p('wire', 2, 1, 'Well pump', [1]), p('wire', 3, 1, 'Check valve', [2]),
        p('filter', 4, 1, 'Pressure tank', [3]), p('meter', 5, 0, 'Tank gauge', [4]), p('wire', 5, 1, 'House main', [4]), p('load', 6, 1, 'Kitchen tap', [6]), p('load', 6, 2, 'Shower', [6])],
      modules: [], fault: [4, 'noisy'],
      manual: {
        system: 'A pressure switch in the basement turns the well pump on when the pressure falls and off when it is back up. The pump lifts water through a check valve, which keeps it from running back down the well, into a tank in the basement. The tank holds a cushion of air that evens out the flow, so the pump runs in long, calm cycles. From the tank the gauge reads the pressure and the house main feeds the taps.',
        modules: {},
        parts: { 0: 'Pump power: the breaker and cable for the pump.', 1: 'Pressure switch: turns the pump on and off by the pressure at the tank. It clicks each time.',
          2: 'Well pump: the pump down the well. You test it where its pipe comes into the basement.', 3: 'Check valve: lets water up from the well and not back down.',
          4: 'Pressure tank: the tank with its air cushion.', 5: 'Tank gauge: the pressure gauge at the tank.', 6: 'House main: from the tank to the taps.',
          7: 'Kitchen tap: flow at the kitchen.', 8: 'Shower: flow at the shower.' },
        notes: ['Tip: when the amount is right but the flow is unsteady, a quick reading tells you nothing. Watch the pattern on each side of each part.',
          'Symptom table: unsteady flow at every tap and the gauge, the pump cycling fast. Causes: the pump or its switch, the check valve, or the tank.'] } },
      { herring: 'Well pump' }),

    // 11. Grade 3. A long run with two hidden sections: test the middle.
    job('pl-frozen', 'plumbing', [['Kitchen tap', 'dark'], ['Bath sink', 'steady']], { title: 'No water in the kitchen',
      story: 'After the cold night the kitchen tap gives nothing at all. The bath sink runs fine. Maybe the sink stop under the kitchen sink got shut.',
      parts: [p('supply', 0, 1, 'City main'), p('wire', 1, 1, 'House main', [0]), p('wire', 2, 0, 'Bath line', [1]), p('load', 3, 0, 'Bath sink', [2]),
        p('wire', 2, 2, 'Kitchen run', [1]), p('wire', 3, 2, 'Crawl pipe', [4], { b: 1 }), p('wire', 4, 2, 'Wall riser', [5], { b: 1 }), p('wire', 5, 2, 'Sink stub', [6]),
        p('switch', 6, 2, 'Sink stop', [7], { on: 1 }), p('load', 7, 2, 'Kitchen tap', [8])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The city main feeds the house main in the crawlspace. One branch goes to the bathroom. The kitchen branch runs across the crawlspace, then up inside the north wall, and comes out under the sink as a stub to the stop valve. Pipe in the crawlspace or inside a wall can be reached only with some work.',
        modules: {},
        parts: { 0: 'City main: street supply.', 1: 'House main: shared by both branches.', 2: 'Bath line: to the bathroom.', 3: 'Bath sink: flow at the bathroom sink.',
          4: 'Kitchen run: the kitchen branch where it leaves the main.', 5: 'Crawl pipe: the kitchen branch across the crawlspace. Buried: testing it costs one extra test.',
          6: 'Wall riser: the kitchen branch inside the north wall. Buried: testing it costs one extra test.', 7: 'Sink stub: where the pipe comes through the wall under the sink.',
          8: 'Sink stop: the stop valve under the kitchen sink, open.', 9: 'Kitchen tap: flow at the kitchen tap.' },
        notes: ['Tip: on a long run with nothing to see along it, test near the middle. Each test rules out half of what is left.',
          'Symptom table: one branch dry after a hard frost. Causes: any stretch of that branch the working one does not share.'] } },
      { herring: 'Sink stop' }),

    // 12. Grade 3. Last time the pressure was the cause; the cold tap says it is not this time.
    job('pl-tp', 'plumbing', [['Hot tap', 'flickering'], ['Kitchen cold', 'steady']], { title: 'Water heater drips again',
      story: 'The hot tap spits and sputters and the pipe off the top of the heater drips again. The kitchen cold tap is strong and smooth. It must be the reducing valve, like last time.',
      parts: [p('supply', 0, 1, 'City main'), p('regulator', 1, 1, 'Reducing valve', [0]), p('wire', 2, 1, 'House main', [1]), p('wire', 3, 0, 'Cold line', [2]),
        p('load', 4, 0, 'Kitchen cold', [3]), p('switch', 3, 2, 'Heater valve', [2], { on: 1 }), p('wire', 4, 2, 'Water heater', [5]), p('limit', 5, 2, 'Safety valve', [6]),
        p('wire', 6, 2, 'Hot line', [7]), p('load', 7, 2, 'Hot tap', [8])],
      modules: [], fault: [7, 'trips'],
      manual: {
        system: 'City water comes in at a strong pressure, and the reducing valve holds the house at a normal pressure. The house main feeds the cold line and, through the heater valve, the water heater. The safety valve on the heater passes water on while the pressure is at or below its setting; above it, it lifts open and shuts again, over and over. The hot line carries the heater output to the hot tap.',
        modules: {},
        parts: { 0: 'City main: street pressure, often strong.', 1: 'Reducing valve: holds the house at normal pressure, whatever the city sends. Installed two years ago.', 2: 'House main: shared by the cold line and the heater.',
          3: 'Cold line: house main to the kitchen.', 4: 'Kitchen cold: flow at the kitchen cold tap.', 5: 'Heater valve: the cold shutoff on the heater, open.', 6: 'Water heater: the tank.',
          7: 'Safety valve: the temperature and pressure relief valve on the heater, set to lift open above normal pressure.', 8: 'Hot line: heater to the hot tap.', 9: 'Hot tap: flow at the kitchen hot tap.' },
        notes: ['Tip: the same symptom as last time does not mean the same cause. Check what the old cause would show before you replace it again.',
          'Symptom table: a relief valve that keeps opening. Causes: too much pressure reaching it, or a valve that opens below its own setting.'] } },
      { herring: 'Reducing valve' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
