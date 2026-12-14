/* Signal set: Behind the wall. The Plumbing shop's hard set (grades 3 and 4; rules in test/test-hard-sets.js, pars in
   test/fixtures/hard/plumbing.json). Water, drains and hot water where the trouble shows far from the cause. As in
   6-plumbing.js, drains read the other way round: the flow starts at the sewer, and a fixture's reading is how freely
   it drains. Each job is written whole: { id, skin, says, rig, scene, move, grade, how, questions? }. Job ids are
   stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(j) {
    j.skin = j.rig.skin = 'plumbing';
    if (j.questions) j.rig.questions = j.questions.length;
    return j;
  }
  SC.addSet({
    id: 'hard-plumbing', shop: 'plumbing', area: 'Around the house', title: 'Behind the wall',
    blurb: 'Water that turns up far from where it got out. Think before you cut the drywall.',
    jobs: [
      // A pressure-balancing shower valve gives only as much as its weaker side, so a cold-side stop starves a hot shower.
      job({ id: 'hpl-shower', grade: 3, move: 'ports', says: [['Shower', 'dim'], ['Sink hot', 'steady'], ['Sink cold', 'steady']],
        scene: 'An apartment on the second floor of a four-unit building. The bathroom was retiled in the spring, and the same shower valve went back in the wall behind the new tile. The shower has been feeble ever since, at every setting of the handle, though it gets plenty hot. The tenants in the other three units have no complaint. The handle and the round plate behind it come off with two screws.',
        rig: { title: 'The feeble shower in 2B',
          story: 'The shower only dribbles, hot or cold. The sink hot and the sink cold beside it are strong. I put a new head on and nothing changed, so the pipe in the wall must be full of scale.',
          parts: [p('supply', 0, 2, 'House main'), p('wire', 1, 1, 'Water heater', [0]), p('wire', 2, 1, 'Hot riser', [1]), p('wire', 2, 3, 'Cold riser', [0]),
            p('load', 3, 0, 'Sink hot', [2]), p('load', 3, 4, 'Sink cold', [3]), p('wire', 3, 1, 'Hot stop', [2]), p('wire', 3, 3, 'Cold stop', [3]),
            p('and', 4, 2, 'Balancing valve', [6, 7]), p('wire', 5, 2, 'Shower pipe', [8]), p('load', 6, 2, 'Shower', [9])],
          modules: [{ id: 'valve', name: 'Shower valve', line: 'The valve body in the wall, behind the handle and its round plate.', parts: [6, 7, 8] }], fault: [7, 'weak'],
          manual: {
            system: 'Cold water from the main feeds the cold riser and the water heater, and the heater feeds the hot riser. Each riser serves the sink and the shower. Inside the shower valve, hot and cold each pass a small screw-driven stop. The balancing part then evens the two sides out, so nobody gets scalded when a toilet flushes. It lets through only as much as the weaker side gives.',
            modules: { valve: 'Shower valve: hot and cold come in at the sides, and the mix leaves at the top for the shower pipe.' },
            parts: { 0: 'House main: feeds the whole unit.', 1: 'Water heater: heats what the main sends it.', 2: 'Hot riser: hot water to the sink and the shower.', 3: 'Cold riser: cold water to the sink and the shower.',
              4: 'Sink hot: flow at the hot handle of the sink.', 5: 'Sink cold: flow at the cold handle of the sink.', 6: 'Hot stop: a screw in the valve body that shuts the hot side for service.',
              7: 'Cold stop: a screw in the valve body that shuts the cold side for service.', 8: 'Balancing valve: evens out hot and cold, and passes the weaker of the two.',
              9: 'Shower pipe: from the valve up the wall to the head.', 10: 'Shower: flow at the head.' },
            notes: ['Tip: a part that evens out two sides is only as good as the side with less. Read both sides before you blame it.',
              'The round plate behind the handle hides the whole valve. Nothing in the tile has to come off to reach it.'] } },
        questions: [{ q: 'What was done in the spring?', a: 'New tile. They had the valve apart for a day so the tile would go around it.' }, { q: 'Is it any better on cold alone?', a: 'No, the same at every setting. It still gets hot.' }],
        how: { h: 'Why a cold-side screw can starve a hot shower',
          b: 'Many shower valves have two small stops inside, one for hot and one for cold. They let a plumber service the valve without shutting off the whole unit. Behind them a balancing part keeps hot and cold even, so a flushed toilet does not scald anyone. It does that by holding the stronger side down to the weaker.\n\n' +
            'The tile crew had closed both stops and later opened only one all the way. The cold side came in weak, so the valve held the hot back too, and the whole shower was feeble at every setting. The strong sink showed that both risers were fine.\n\n' +
            'Before you cut tile, take the handle off and open both stops fully. It costs two screws and five minutes.' } }),

      // Resin beads from a softener: the one branch before it runs clean.
      job({ id: 'hpl-specks', grade: 3, move: 'shape', says: [['Kitchen tap', 'flickering'], ['Bath tap', 'flickering'], ['Outside faucet', 'steady']],
        scene: 'A farmhouse on its own well, with all the equipment lined up along one basement wall. The inside taps cough and spit, and the faucet screens plug up every two weeks with hard little specks. The outside faucet by the basement door fills a bucket without a hiccup. A salesman has left a quote for a deeper well. The softener is fourteen years old and takes a bag of salt a month.',
        rig: { title: 'Specks in every faucet',
          story: 'The kitchen tap and the bath tap sputter, and there are specks in the screens every time I clean them. The outside faucet runs fine. The well is pulling sand, so I guess we drill deeper.',
          parts: [p('supply', 0, 2, 'Well pump'), p('wire', 1, 2, 'Pressure tank', [0]), p('load', 2, 0, 'Outside faucet', [1]), p('wire', 2, 2, 'Filter housing', [1]), p('wire', 3, 2, 'Water softener', [3]),
            p('wire', 4, 2, 'House line', [4]), p('load', 5, 1, 'Kitchen tap', [5]), p('wire', 5, 3, 'Bath line', [5]), p('load', 6, 3, 'Bath tap', [7])],
          modules: [], fault: [4, 'noisy'],
          manual: {
            system: 'The well pump fills the pressure tank, and the tank feeds the house between pump runs. The outside faucet tees off right after the tank, so the garden gets raw well water. Everything for the house goes through a filter, then a tank of resin that takes out the hardness, then the house line.',
            modules: {},
            parts: { 0: 'Well pump: the pump down the well.', 1: 'Pressure tank: holds water under pressure between pump runs.', 2: 'Outside faucet: on the outside wall, ahead of all the treatment.', 3: 'Filter housing: a sediment filter in a clear bowl.',
              4: 'Water softener: a tall tank of tiny resin beads that take the hardness out of the water.', 5: 'House line: the main pipe to the rooms.', 6: 'Kitchen tap: flow at the kitchen faucet.', 7: 'Bath line: up to the bathroom.', 8: 'Bath tap: flow at the bathroom faucet.' },
            notes: ['Tip: two outlets with the same trouble share something. One outlet without it tells you where the water is still good.',
              'A flow recorder shows how the water comes, not only how much. Air and grit do not look the same on it.'] } },
        questions: [{ q: 'What do the specks look like?', a: 'Like sand, I guess. I rinse them down the sink.' }, { q: 'Is the hose ever bad?', a: 'Never. We fill the stock tank with it.' }],
        how: { h: 'When the grit comes from the equipment',
          b: 'A water softener is a tank of small plastic resin beads. Water goes down through them, gives up its hardness and leaves by a tube with a fine basket at the bottom. The basket is the only thing that keeps the beads in the tank.\n\n' +
            'Old baskets crack. Then beads leave with the water, pack the faucet screens and make the taps spit. The outside faucet, before the softener, ran clean, so the well was not sending sand. Rub a speck between two fingers: resin beads are round and amber and crush like fish eggs, while sand is hard and gritty.\n\n' +
            'The usual cure is a new basket and fresh resin, or a new softener at this age. Put the softener on bypass meanwhile and flush every faucet.' } }),

      // Two pumps feed one header. The stronger one hides the other until the night schedule leaves it alone.
      job({ id: 'hpl-condo', grade: 4, move: 'flip', says: [['Sixth floor', 'dim'], ['Gym showers', 'dim'], ['Lobby sink', 'steady']],
        scene: 'The pump room of a six-story condo building, a little after eleven at night. Two booster pumps stand side by side, and a schedule shares the work: both run by day, and pump 2 runs alone at night. The complaints all come from people who get home late. The day engineer has tested the system three afternoons in a row and signed it off each time. Pump 2 was rebuilt in January.',
        rig: { title: 'No pressure after eleven',
          story: 'After eleven at night the sixth floor and the gym showers barely run. The lobby sink, right off the street, is fine. By day it is perfect. The engineer says the city drops its pressure at night.',
          parts: [p('supply', 0, 2, 'City main'), p('load', 1, 5, 'Lobby sink', [0]), p('switch', 1, 1, 'Selector 1', [0], { on: 0 }), p('switch', 1, 3, 'Selector 2', [0], { on: 1 }),
            p('buffer', 2, 1, 'Pump 1', [2]), p('buffer', 2, 3, 'Pump 2', [3]), p('wire', 3, 1, 'Check 1', [4]), p('wire', 3, 3, 'Check 2', [5]), p('wire', 4, 1, 'Shutoff 1', [6]), p('wire', 4, 3, 'Shutoff 2', [7]),
            p('or', 5, 2, 'Header', [8, 9]), p('wire', 6, 2, 'House riser', [10]), p('load', 7, 1, 'Sixth floor', [11]), p('load', 7, 3, 'Gym showers', [11])],
          modules: [{ id: 'skid', name: 'Pump skid', line: 'Both pumps and their check valves, behind a bolted steel guard.', parts: [4, 5, 6, 7] }], fault: [7, 'weak'],
          manual: {
            system: 'City water feeds both pumps, and the lobby sink tees off before them. Each pump lifts the pressure and pushes through its own check valve and shutoff into a shared header, so water never runs backward through a resting pump. The header takes whichever side is stronger. One riser carries it up to the floors.',
            modules: { skid: 'Pump skid: the two pumps and their check valves on one steel base.' },
            parts: { 0: 'City main: street water.', 1: 'Lobby sink: on street pressure, ahead of the pumps.', 2: 'Selector 1: the on and off switch for pump 1.', 3: 'Selector 2: the on and off switch for pump 2.',
              4: 'Pump 1: lifts the water to building pressure.', 5: 'Pump 2: lifts the water to building pressure. Rebuilt in January.', 6: 'Check 1: one-way valve after pump 1.', 7: 'Check 2: one-way valve after pump 2.',
              8: 'Shutoff 1: hand valve between pump 1 and the header.', 9: 'Shutoff 2: hand valve between pump 2 and the header.',
              10: 'Header: the wide pipe both pumps feed.', 11: 'House riser: up through the floors.', 12: 'Sixth floor: flow at the top taps.', 13: 'Gym showers: flow in the gym.' },
            notes: ['Tip: two machines that share a job can cover for each other. Run one at a time before you sign off either.', 'The selectors can be turned by hand at any hour.'] } },
        questions: [{ q: 'When was it tested?', a: 'Three times this week, always after lunch. It was perfect each time.' }, { q: 'What did the city say?', a: 'They say nothing changes at night.' }],
        how: { h: 'How a spare hides a problem',
          b: 'Buildings with two booster pumps usually rotate them, so neither wears out first. Both push into one header, each through a check valve, a flap that stops water from running back through a resting pump. With both pumps on, the good side does the work and nobody notices the other.\n\n' +
            'The flap in the second check valve was hanging part way, with a piece of old gasket from the January rebuild caught in it. Pump 2 made full pressure, and little of it got to the header. By day pump 1 covered for it. At night there was no cover. The lobby sink showed the street pressure was fine.\n\n' +
            'Test each pump alone, at the hour people complain. A gauge on both sides of the check valve tells a tired pump from a blocked way out.' } }),

      // A tankless heater that blames its flame, starved of air by its intake.
      job({ id: 'hpl-tankless', grade: 4, move: 'twoneeds', says: [['Bath water', 'dim'], ['Gas range', 'steady'], ['Cold tap', 'steady']],
        scene: 'A wall-hung tankless water heater in a laundry closet, seven years old. It breathes through a plastic pipe that goes out the side wall. All week the bath has been lukewarm, and the heater shows its flame code a few times a day. Somebody has already put in a new flame sensor. The gas company came out and found nothing wrong at the street.',
        rig: { title: 'Lukewarm, with a flame code',
          story: 'The bath water only gets lukewarm and the heater flashes a flame code. The gas range cooks fine and the cold tap is strong. The flame sensor is new, so I figure the gas valve is next.',
          parts: [p('supply', 0, 0, 'Gas meter'), p('wire', 1, 0, 'Gas line', [0]), p('load', 2, 0, 'Gas range', [1]), p('wire', 2, 1, 'Gas valve', [1]),
            p('supply', 0, 3, 'Outside air'), p('wire', 1, 3, 'Intake duct', [4]), p('wire', 2, 3, 'Blower', [5]), p('and', 3, 2, 'Burner', [3, 6]),
            p('supply', 0, 5, 'House main'), p('load', 2, 4, 'Cold tap', [8]), p('wire', 3, 5, 'Inlet screen', [8]), p('and', 4, 3, 'Heating coil', [7, 10]), p('wire', 5, 3, 'Hot outlet', [11]), p('load', 6, 3, 'Bath water', [12])],
          modules: [{ id: 'heater', name: 'Tankless heater', line: 'The cabinet on the wall, with four screws at the front cover.', parts: [3, 6, 7, 10, 11] }], fault: [5, 'weak'],
          manual: {
            system: 'The gas meter feeds the range and the heater. The heater draws its own air from outdoors, and a blower pushes it in with the gas. The burner can only make as much heat as the scarcer of the two allows. Water goes past an inlet screen and through the coil over the flame. The coil needs both the flame and the water to do its work.',
            modules: { heater: 'Tankless heater: gas, air and cold water go in at the bottom and the top, and hot water comes out.' },
            parts: { 0: 'Gas meter: the gas company\'s supply to the house.', 1: 'Gas line: the house pipe, with a tee to the range.', 2: 'Gas range: the kitchen burners.', 3: 'Gas valve: lets gas to the burner when water runs.',
              4: 'Outside air: the air at the side wall.', 5: 'Intake duct: the plastic pipe from the side wall to the heater.', 6: 'Blower: pushes the air into the burner.', 7: 'Burner: mixes gas and air. It makes the heat the scarcer one allows.',
              8: 'House main: cold water for the house.', 9: 'Cold tap: flow at the cold handle.', 10: 'Inlet screen: a small strainer where cold water enters the heater.', 11: 'Heating coil: the copper coil over the flame. It needs heat and water.',
              12: 'Hot outlet: the pipe to the bathroom.', 13: 'Bath water: how warm the tub gets.' },
            notes: ['Tip: a code names what the machine noticed. It does not name what caused it. List everything a flame needs.', 'Even with the cabinet closed, you can test every pipe that enters or leaves it.'] } },
        questions: [{ q: 'What has been replaced?', a: 'The flame sensor. It worked for a day, then the same code came back.' }, { q: 'Has anything changed outside?', a: 'The landscaper was here two weeks ago. I have not been behind the house.' }],
        how: { h: 'A flame needs air as much as gas',
          b: 'A sealed tankless heater burns only outdoor air, drawn in through its own pipe. The control watches the flame through a sensor. When the flame is poor it cuts back or tries again, and it shows a flame code. It cannot tell you why the flame was poor.\n\n' +
            'Here the intake pipe was half packed with hedge clippings and a nest. Too little air meant a poor flame, so the bath ran lukewarm. The range and a gauge at the gas valve showed that the gas was fine. A reading at the inlet screen showed the same for the water. Only the air was left.\n\n' +
            'Look at both pipes outside before you order parts. Keep plants a foot or more away, and have the heater checked for safe burning after a blockage.' } }),

      // Drain direction: the pump is the victim of the pipe it pushes into.
      job({ id: 'hpl-ejector', grade: 4, move: 'upstream', says: [['Basement toilet', 'dim'], ['Basement shower', 'dim'], ['Kitchen sink', 'steady']],
        scene: 'A finished basement with a bathroom that sits lower than the street sewer. Its waste runs to a pit under a bolted lid, and a pump lifts it up to the main drain. The pit was put in six years ago, when the basement was finished. The pump was replaced last year, and again in the spring. Now the toilet and the shower down there are slow again, and the pump hums for a long time after each flush.',
        rig: { title: 'The second new pump',
          story: 'The basement toilet and the basement shower drain slowly again. The kitchen sink upstairs is fine. This is the second new pump in a year, so they must be selling me junk. Just put in a better one.',
          parts: [p('supply', 0, 2, 'Street sewer'), p('wire', 1, 2, 'Main stack', [0]), p('load', 2, 0, 'Kitchen sink', [1]), p('wire', 2, 2, 'Ceiling run', [1]), p('wire', 3, 2, 'Lift pipe', [3]), p('wire', 4, 2, 'Check flap', [4]),
            p('wire', 5, 2, 'Ejector pump', [5]), p('supply', 4, 4, 'Roof vent'), p('wire', 5, 4, 'Pit vent', [7]), p('and', 6, 2, 'Pit', [6, 8]),
            p('load', 7, 1, 'Basement shower', [9]), p('load', 7, 3, 'Basement toilet', [9])],
          modules: [{ id: 'basin', name: 'Pit and pump', line: 'Under a steel lid with eight bolts and a gas-tight seal.', parts: [5, 6, 9] }], fault: [3, 'weak'], kills: [{ p: 6 }],
          manual: {
            system: 'Upstairs, everything drains by gravity into the main stack and out to the street. The basement is too low for that, so its drains run to a pit. A pump pushes the waste up to the main stack, past a valve that stops it from falling back. The pit also needs a vent, so air can move as the level goes up and down. The basement drains only as freely as both the way up and the vent allow.',
            modules: { basin: 'Pit and pump: the basin in the floor, with the pump and its one-way flap inside.' },
            parts: { 0: 'Street sewer: the city line.', 1: 'Main stack: the big drain down through the house.', 2: 'Kitchen sink: how freely the kitchen drains.', 3: 'Ceiling run: carries the pumped waste across the basement ceiling to the main stack.',
              4: 'Lift pipe: straight up from the pit to the ceiling.', 5: 'Check flap: a valve that lets waste go up and not fall back.', 6: 'Ejector pump: lifts the waste out of the pit when the float comes up.',
              7: 'Roof vent: the open air above the roof.', 8: 'Pit vent: the air pipe from the pit to the roof.', 9: 'Pit: collects the basement waste. It empties as freely as its way up and its vent allow.',
              10: 'Basement shower: how freely the shower drains.', 11: 'Basement toilet: how freely the toilet clears.' },
            notes: ['Tip: when the second new part goes the way of the first, look at what it has to work against.', 'The pipes above the lid can be tested without breaking the seal.'] } },
        questions: [{ q: 'What happened to the last pump?', a: 'It overheated, they said. It ran and ran.' }, { q: 'Does anything come back into the pit?', a: 'Not that I hear. It just takes forever to go down.' }],
        how: { h: 'What burns out a good pump',
          b: 'An ejector pump is built to run for seconds at a time. It stands in the waste it moves, and the waste keeps it cool. When the pit takes minutes to empty, the pump runs hot and wears out early.\n\n' +
            'The pipe across the basement ceiling was hung almost flat. Solids had settled in it for six years until only a narrow way was left. Each new pump pushed against it, ran long and cooked itself. The kitchen sink showed that the main stack and the sewer were fine. A camera or a flow test above the lid finds it without lifting the pump.\n\n' +
            'Clean out that pipe, or hang it with more slope, before a third pump goes in. Only waste and toilet paper belong in that pit: wipes, even the flushable kind, are what settles first.' } }),

      // A pressure test of a new shower wall before the tile: every outlet has to be run.
      job({ id: 'hpl-tile', grade: 4, move: 'every', says: [['Test gauge', 'steady']],
        scene: 'A new walk-in shower, the last hour before the tile setter starts. The pipes are in, and the backer board went up yesterday with a few hundred screws. The contractor has had a gauge on the mixing valve since lunch and the needle looks good. The rain head, the hand shower and two body sprays each have their own valve, and all are shut. Once the tile is up, every repair means breaking it.',
        rig: { title: 'One hour before the tile', inspect: 1, limit: { min: 40 },
          story: 'The test gauge has looked right since lunch, and the tile man is waiting in his truck. Nobody has run the heads yet. Check it all and sign it off, or tell me now what has to come out.',
          parts: [p('supply', 0, 1, 'Hot stub'), p('supply', 0, 3, 'Cold stub'), p('and', 1, 2, 'Shower mixer', [0, 1]), p('meter', 2, 0, 'Test gauge', [2]),
            p('switch', 3, 1, 'Rain valve', [2], { on: 0 }), p('wire', 4, 1, 'Rain pipe', [4], { b: 1 }), p('load', 5, 1, 'Rain shower', [5]),
            p('switch', 3, 3, 'Spray valve', [2], { on: 0 }), p('wire', 4, 3, 'Spray tee', [7], { b: 1 }), p('load', 5, 3, 'Upper spray', [8]), p('wire', 5, 4, 'Spray pipe', [8], { b: 1 }), p('load', 6, 4, 'Lower spray', [10]),
            p('switch', 3, 5, 'Hand valve', [2], { on: 0 }), p('load', 4, 5, 'Hand shower', [12])],
          modules: [], fault: [10, 'gappy'],
          manual: {
            system: 'Hot and cold stubs feed one mixing valve, and a gauge reads the mix as it leaves. From there the water goes to three valves: one for the rain head, one for the pair of body sprays, and one for the hand shower. A valve that is shut holds the water back, so nothing past it is under test. The pipes between the valves and the heads run behind the backer board.',
            modules: {},
            parts: { 0: 'Hot stub: hot water from the house.', 1: 'Cold stub: cold water from the house.', 2: 'Shower mixer: blends hot and cold, and passes the weaker of the two.', 3: 'Test gauge: reads the mix as it leaves the mixing valve.',
              4: 'Rain valve: opens the rain head.', 5: 'Rain pipe: up the wall to the rain head.', 6: 'Rain shower: flow at the ceiling head.', 7: 'Spray valve: opens both body sprays.', 8: 'Spray tee: splits the water between the two sprays.',
              9: 'Upper spray: flow at the upper head.', 10: 'Spray pipe: from the tee down to the lower spray.', 11: 'Lower spray: flow at the lower head.', 12: 'Hand valve: opens the hand shower.', 13: 'Hand shower: flow at the hose.' },
            notes: ['Tip: a gauge speaks only for the pipe it is connected to. Ask what is behind each shut valve.', 'Sign the wall off only when nothing behind it can still be wrong.'] } },
        questions: [{ q: 'What was done since the pipes went in?', a: 'Just the backer board, yesterday.' }, { q: 'How long has the gauge held?', a: 'Four hours. It has not moved.' }],
        how: { h: 'What a pressure gauge cannot tell you',
          b: 'A shower wall is tested before the tile because it is the last cheap chance. The gauge on the mixing valve held for hours, and that was true. But every valve after it was shut, so the gauge said nothing about the pipes to the heads.\n\n' +
            'One long screw had gone through the backer board into the pipe to the lower spray. With the spray valve open, that head spat air and water while the upper one ran smooth, which put the trouble after the tee. A screw can plug its own hole for months, then rust and let go behind finished tile.\n\n' +
            'Test with every valve open and the heads capped, and run each outlet once. Use steel nail plates where pipes cross the studs.' } })
    ]
  });
})(typeof window !== 'undefined' ? window : globalThis);
