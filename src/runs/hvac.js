/* Full jobs: Heating and cooling (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on comfort.
   Refrigerant, gas and line voltage work is for a licensed technician. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a split-system condenser install: set, braze with nitrogen flowing, nitrogen standing test, vacuum to a few hundred microns, decay test, open the valves, start-up and charge check.
  R.add({
    id: 'fj-hv-condenser', shop: 'hvac', grade: 4,
    title: 'Install a new air conditioner',
    story: 'Set a new outdoor unit, braze in the line set and filter drier, pull a vacuum and start it up. It is 94 degrees out and the cooling must run by 3:15.',
    scene: 'A hot afternoon at a small house, with an older couple waiting inside with fans. The old unit is already gone. The filter drier on your truck was found with its caps off, and the vacuum pump came back from a wet job last week.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 15, unit: 'min', start: 720 }, ticks: 14,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'nitro', name: 'Nitrogen' }, { id: 'pump', name: 'Vacuum pump' }],
    stock: [
      { id: 'unit', name: 'New outdoor unit', cost: 900, fresh: 999, line: 'Charged at the factory, on the pad.' },
      { id: 'drier', name: 'Filter drier and sight glass', cost: 18, fresh: 26, line: 'Found on the truck with their caps off.' },
      { id: 'oil', name: 'Vacuum pump oil', cost: 0, fresh: 9, line: 'In the pump since the last job.' }
    ],
    steps: [
      { id: 'set', name: 'Set the unit on its pad', on: ['you'], dur: 1, uses: ['unit'] },
      { id: 'braze', name: 'Braze in the lines and drier', on: ['you', 'nitro'], dur: 2, after: ['set'], uses: ['drier'], line: 'Nitrogen flowing through the pipe while you braze, so no scale forms inside.' },
      { id: 'press', name: 'Pressure-test with nitrogen', on: ['nitro'], dur: 2, after: ['braze'], line: 'Pressurize the lines and let them stand.' },
      { id: 'wire', name: 'Wire the disconnect and thermostat', on: ['you'], dur: 2, line: 'Power to the disconnect, the thermostat cable to the unit.' },
      { id: 'vac', name: 'Pull a vacuum', on: ['pump'], dur: 3, after: ['press'], uses: ['oil'], line: 'The pump on the service ports, a micron gauge on the line.' },
      { id: 'hold', name: 'Valve off, watch the gauge', on: [], dur: 1, opt: true, after: ['vac'], line: 'Close the pump off and see if the vacuum holds.' },
      { id: 'open', name: 'Open the valves', on: ['you'], dur: 1, after: ['vac'], line: 'Release the factory charge into the lines.' },
      { id: 'start', name: 'Start up, check the charge', on: ['you'], dur: 2, after: ['open', 'wire'] }
    ],
    rules: [
      { k: 'first', a: 'hold', b: 'open', loss: 3, why: 'Open the valves without a hold test and a small leak at a joint goes unnoticed. The unit is low on charge and warm by next month.' },
      { k: 'gap', a: 'vac', b: 'open', max: 1, loss: 2, why: 'A line set left sitting in vacuum slowly draws air and damp in at any fitting. Open the valves as soon as the gauge has held.' },
      { k: 'by', a: 'start', t: 13, loss: 3, why: 'The couple inside are in their eighties and it is 90 degrees in the house. Cooling by 3:15.' }
    ],
    faults: [
      { id: 'wet', name: 'The open drier had soaked up moisture', k: 'bad', stock: 'drier', loss: 4, why: 'A drier left open on a truck soaks up moisture from the air. In the system that water comes out, freezes in the tiny metering opening and turns the oil to acid.' },
      { id: 'oil', name: 'The pump oil was full of water', k: 'bad', stock: 'oil', loss: 3, why: 'Pump oil that took in water on the last job cannot pull a deep vacuum. Moisture is left in the lines.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the drier and pump', dur: 0, cost: 0, line: 'A glance at the drier ends and the pump.', reads: { '': 'Clean copper ends. The pump looks fine.', wet: 'Clean copper ends. The pump looks fine.', oil: 'Clean copper ends. The pump looks fine.' } },
      { id: 'glass', name: 'Look at the pump sight glass', on: ['you'], dur: 1, cost: 0, line: 'Tip the pump and look at the oil.', reads: { '': 'Clear oil, up to the line.', oil: 'Cloudy, milky oil.' } },
      { id: 'eye', name: 'Read the moisture eye', on: ['you'], dur: 1, cost: 0, line: 'Thread the sight glass onto the drier, cap the pair, let the eye settle and read its color against the ring.', reads: { '': 'The eye is green: dry.', wet: 'The eye has turned yellow: wet.' } }
    ],
    how: ['Why a vacuum, and why a hold test', 'Air and water left in the lines wreck a system. Water freezes in the tiny metering opening and makes acid with the oil. A deep vacuum boils the water off, but only with clean pump oil. Valving the pump off and watching the gauge shows whether it holds: if it rises, there is a leak or water still in there.']
  });

  // Real procedure: a steam boiler brought back for the season: drained, a new low-water cutoff fitted, vents changed, filled, the fresh water boiled the same day, the cutoff proved by draining it down with the burner on, then the building heated.
  R.add({
    id: 'fj-hv-steam', shop: 'hvac', grade: 4,
    title: 'Steam heat before the service',
    story: 'Bring an old church steam boiler back to life on a freezing Sunday. It gets a new low-water cutoff and new radiator vents. The doors open at 10:00.',
    scene: 'A stone church with iron radiators along both walls and one steam boiler in a cellar that smells of wet coal. It is 41 degrees in the pews. The new cutoff on your truck came back from another job in an open box. The vents are from a bulk bag that has been riding around all year. The organist would like to know if her fingers will work.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 15, unit: 'min', start: 360 }, ticks: 16,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'boil', name: 'Boiler' }],
    stock: [
      { id: 'cut', name: 'Low-water cutoff', cost: 0, fresh: 140, line: 'Came back from another job in an open box. The supply house will open on a Sunday.' },
      { id: 'vents', name: 'Radiator vents', cost: 0, fresh: 48, line: 'Ten from a bulk bag on the truck. Boxed ones cost more.' }
    ],
    steps: [
      { id: 'drain', name: 'Drain and flush the boiler', on: ['you'], dur: 1, line: 'Rusty water out until it runs clear.' },
      { id: 'fit', name: 'Install the new cutoff', on: ['you'], dur: 2, after: ['drain'], uses: ['cut'], line: 'On the side of the boiler at the water line, wired to the burner.' },
      { id: 'fill', name: 'Fill it', on: ['you'], dur: 1, after: ['fit'], line: 'Fresh water to the middle of the glass.' },
      { id: 'vent', name: 'Change the radiator vents', on: ['helper'], dur: 3, uses: ['vents'], line: 'Ten radiators, one small vent on the end of each.' },
      { id: 'boil', name: 'Boil the fresh water', on: ['boil'], dur: 1, after: ['fill'], line: 'Up to a boil with the main valve shut.' },
      { id: 'heat', name: 'Steam the building', on: ['boil'], dur: 4, after: ['boil', 'vent'], line: 'Main valve open. It takes an hour to warm that much stone and iron.' },
      { id: 'trial', name: 'Drain it down, burner on', on: ['you', 'boil'], dur: 1, opt: true, after: ['boil'], line: 'Water let out slowly with the burner lit, to see the burner go out, then filled again.' },
      { id: 'walk', name: 'Walk the radiators', on: ['you', 'helper'], dur: 1, after: ['heat'], line: 'A hand on each one, listening for hiss and bang.' }
    ],
    rules: [
      { k: 'first', a: 'trial', b: 'heat', loss: 5, why: 'A steam boiler that fires with no water in it can crack, or worse. Test the one part that prevents that, with the burner lit, before anybody walks away.' },
      { k: 'gap', a: 'fill', b: 'boil', max: 2, loss: 2, why: 'Fresh water is full of air, and the oxygen in it eats iron. Boiling drives it out, so new water is boiled soon after it goes in.' },
      { k: 'by', a: 'walk', t: 15, loss: 3, why: 'The doors open at 10:00, and stone gives its cold back to everybody who leans on it.' }
    ],
    faults: [
      { id: 'float', name: 'The float had seized on its rod', k: 'bad', stock: 'cut', loss: 5, why: 'The last job had sent it back for a reason. Gummed on its rod, the float stays up when the water goes down, and the burner goes on burning.' },
      { id: 'spit', name: 'The vents would not shut on steam', k: 'bad', stock: 'vents', loss: 3, why: 'A vent lets air out and shuts when steam reaches it. These stay open, so they spit water on the floor and hiss through the sermon.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the box and bag', dur: 0, cost: 0, line: 'The cutoff turned over in your hands, the vents tipped into a tray.', reads: { '': 'Clean brass, no dents, the wires neatly coiled. Ten bright vents, all alike.', float: 'Clean brass, no dents, the wires neatly coiled. Ten bright vents, all alike.', spit: 'Clean brass, no dents, the wires neatly coiled. Ten bright vents, all alike.' } },
      { id: 'pail', name: 'Dunk the cutoff in a pail', on: ['you'], dur: 1, cost: 0, line: 'Into water and out again, a meter on its two wires.', reads: { '': 'It clicks on as it goes under and clicks off as it comes out.', float: 'It clicks on as it goes under. Lifted out, it stays on.' } },
      { id: 'kettle', name: 'Hold a few in kettle steam', on: ['helper'], dur: 1, cost: 0, line: 'The helper blows through each one, holds it over the kettle in the hall kitchen, and blows again.', reads: { '': 'Air goes through cold, and none goes through hot.', spit: 'Air goes through cold, and it still goes through hot.' } }
    ],
    how: ['What the small parts on a steam system do', 'Steam can only go where air gets out of its way. Each radiator has a vent that lets air pass and shuts when steam touches it. Down at the boiler, the part that matters most watches the water. Steam leaves as vapor and comes home as water, and some is always lost. If the level falls too far the burner has to go out, and the only honest way to know that it will is to let the water down and watch.']
  });

  // Real procedure: a straight gas furnace replacement, usually a 4 to 8 hour day: bend the transition, shut down, pull, set, vent, gas and wiring, start-up and combustion check.
  R.add({
    id: 'fj-hv-furnace', shop: 'hvac', grade: 5,
    title: 'Furnace swap on a cold morning',
    story: 'Replace a failing furnace on a freezing morning, with a young family at home. The heat must be off as short a time as can be, and back on by noon.',
    scene: 'A basement furnace room. Ten degrees outside, and the house is holding at 64 with the old furnace limping. The new furnace was opened at the warehouse to check the model. Your helper is two weeks on the job. The vent fittings come from the rack at the shop.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 30, unit: 'min', start: 480 }, ticks: 9,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }],
    stock: [
      { id: 'furn', name: 'New furnace', cost: 900, fresh: 999, line: 'Opened at the warehouse and taped shut again.' },
      { id: 'ign', name: 'Igniter in the furnace', cost: 0, fresh: 45, line: 'A spare is on the truck.' },
      { id: 'vent', name: 'Vent pipe and fittings', cost: 40, fresh: 55, line: 'From the shop rack.' }
    ],
    steps: [
      { id: 'off', name: 'Shut off gas and power', on: ['you'], dur: 1, line: 'The heat goes off now.' },
      { id: 'plenum', name: 'Make the plenum transition', on: ['helper'], dur: 2, line: 'Sheet metal cut and folded to join the new furnace to the old duct.' },
      { id: 'pull', name: 'Pull the old furnace', on: ['you'], dur: 1, after: ['off'], line: 'Disconnect everything and wheel it clear on the dolly.' },
      { id: 'set', name: 'Set the new furnace', on: ['you', 'helper'], dur: 1, after: ['pull'], uses: ['furn'], line: 'Down the stairs and onto its base, the two of you.' },
      { id: 'vent', name: 'Put in the vent and drain', on: ['helper'], dur: 1, after: ['set'], uses: ['vent'] },
      { id: 'gas', name: 'Gas, wiring and plenum', on: ['you'], dur: 2, after: ['set', 'plenum'], line: 'The gas line joined and soap-tested, the thermostat wired, the plenum fastened and sealed.' },
      { id: 'haul', name: 'Haul the old one out', on: ['helper'], dur: 1, after: ['pull'], line: 'Up the stairs and onto the truck.' },
      { id: 'start', name: 'Start up and test', on: ['you'], dur: 1, after: ['vent', 'gas'], uses: ['ign'], line: 'Watch a full heat cycle, check the gas pressure and the flame.' }
    ],
    rules: [
      { k: 'gap', a: 'off', b: 'start', max: 5, loss: 3, why: 'With the heat off the house drops a degree every twenty minutes. Much past two hours the nursery is cold and the pipes on the outside wall are at risk.' },
      { k: 'by', a: 'start', t: 8, loss: 2, why: 'The family was told the heat would be back by noon.' }
    ],
    faults: [
      { id: 'slow', name: 'The new helper was slow', k: 'slow', lane: 'helper', add: 1, why: 'Two weeks in, sheet metal and lifting take longer than you planned for.' },
      { id: 'crack', name: 'The igniter had cracked', k: 'bad', stock: 'ign', loss: 4, why: 'A hot surface igniter is brittle. A knock at the warehouse cracks it, and the furnace tries, fails to light, and shuts itself off.' },
      { id: 'crush', name: 'A vent fitting was crushed', k: 'bad', stock: 'vent', loss: 4, why: 'A crushed vent fitting chokes the exhaust. The pressure switch will not close, so the furnace keeps shutting down.' }
    ],
    cases: [[], ['slow'], ['crack'], ['crush'], ['slow', 'crack'], ['slow', 'crush']],
    checks: [
      { id: 'look', name: 'Look over the parts', dur: 0, cost: 0, line: 'Open the furnace door and the vent box.', reads: { '': 'Everything looks new and clean.', crack: 'Everything looks new and clean.', crush: 'Everything looks new and clean.' } },
      { id: 'ohm', name: 'Meter the igniter', dur: 0, cost: 0, line: 'Unplug it and read across it.', reads: { '': 'A steady reading of about sixty ohms.', crack: 'No reading at all.' } },
      { id: 'dry', name: 'Dry-fit the vent run', on: ['helper'], dur: 1, cost: 0, line: 'The helper slips every piece together on the floor.', reads: { '': 'It all slides together round and true.', crush: 'One elbow is oval and will not slide on.' } }
    ],
    how: ['Why the heat stays on until you are ready', 'A furnace swap is a race against a cooling house. Everything that can be done with the old furnace running is done first: the plenum is bent, the parts are checked. Only then does the heat go off, and the time from off to start-up is what the family feels.']
  });

  // Real procedure: a rooftop unit change-out: street roped off, old unit disconnected, down by crane, curb adapter set and gasketed, new unit up, gas, power and duct, curb flashed, gas joints soap-tested, start-up. One day with the crane booked for part of it.
  R.add({
    id: 'fj-hv-rooftop', shop: 'hvac', grade: 5,
    title: 'A rooftop unit before dinner',
    story: 'Swap the rooftop unit over a restaurant in one day. The crane is booked for the morning, and the dining room has to be cool when the doors open at 3:30.',
    scene: 'A flat roof over a busy kitchen, 96 degrees by noon, with thunderheads to the west. The new unit stands on the trailer, where it has been strapped since the freight yard. The steel adapter that joins it to the old roof opening was bent in a shop from a drawing. The crane company called to say its first job today is "a quick one."',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 30, unit: 'min', start: 420 }, ticks: 18,
    words: { card: 'Job card', stock: 'On the trailer', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'crane', name: 'Crane' }],
    stock: [
      { id: 'adapt', name: 'Curb adapter', cost: 0, fresh: 380, line: 'Bent from a drawing last month. The sheet metal shop is ten minutes away and opens at 7:00.' },
      { id: 'blow', name: 'Blower in the new unit', cost: 0, fresh: 210, line: 'Came inside the unit. The distributor has the same one on the shelf.' }
    ],
    steps: [
      { id: 'rope', name: 'Rope off the street', on: ['helper'], dur: 1, line: 'Cones, tape and a flag at each end.' },
      { id: 'off', name: 'Disconnect the old unit', on: ['you'], dur: 2, line: 'Gas shut and capped, power locked out, the duct cut loose.' },
      { id: 'down', name: 'Fly the old unit down', on: ['you', 'helper', 'crane'], dur: 1, after: ['rope', 'off'], line: 'One on the roof, one on the ground. The roof is open from here.' },
      { id: 'curb', name: 'Set the curb adapter', on: ['you', 'helper'], dur: 1, after: ['down'], uses: ['adapt'], line: 'Gasket down, adapter on the old curb, screwed all around.' },
      { id: 'up', name: 'Fly the new unit up', on: ['you', 'helper', 'crane'], dur: 1, after: ['curb'], line: 'Down onto the gasket in one try.' },
      { id: 'hook', name: 'Gas, power and controls', on: ['you'], dur: 3, after: ['up'] },
      { id: 'seal', name: 'Flash and seal the curb', on: ['helper'], dur: 2, after: ['up'], line: 'Metal and roofing cement all the way around.' },
      { id: 'start', name: 'Start up and balance', on: ['you'], dur: 1, after: ['hook'], uses: ['blow'], line: 'Cooling, then heat, and the air set for the dining room.' },
      { id: 'soap', name: 'Soap the gas joints', on: ['you'], dur: 1, opt: true, after: ['hook'], line: 'Gas on, a brush of suds on every joint.' }
    ],
    rules: [
      { k: 'first', a: 'soap', b: 'start', loss: 5, why: 'The start-up lights a burner beside joints made ten minutes ago. Bubbles show a leak while it is still only a smell.' },
      { k: 'gap', a: 'down', b: 'seal', max: 3, loss: 3, why: 'From the minute the old unit comes off, there is a hole over the kitchen, and the clouds are building. Ninety minutes is as long as a tarp and luck will hold.' },
      { k: 'by', a: 'start', t: 17, loss: 3, why: 'The doors open at 3:30. A full dining room at 88 degrees empties itself.' }
    ],
    faults: [
      { id: 'size', name: 'The adapter was an inch too narrow', k: 'bad', stock: 'adapt', loss: 5, why: 'The drawing was for last year\'s model. It sits on one side of the gasket only, so cooled air blows out under the unit and rain comes in.' },
      { id: 'shaft', name: 'The blower shaft was bent', k: 'bad', stock: 'blow', loss: 4, why: 'Days of bouncing on its straps bent it. The wheel rubs its housing, and it tears itself up in the first hour.' },
      { id: 'late', name: 'The crane ran long at every lift', k: 'slow', lane: 'crane', add: 1, why: 'The quick one was not quick, and the operator came tired and careful. Each lift takes an hour instead of half an hour.' }
    ],
    cases: [[], ['size'], ['shaft'], ['late'], ['size', 'late'], ['shaft', 'late']],
    checks: [
      { id: 'look', name: 'Walk around the trailer', dur: 0, cost: 0, line: 'The adapter on its pallet, and a flashlight through the grille of the unit.', reads: { '': 'Square corners and bright metal. The unit is shrink-wrapped, with no dents.', size: 'Square corners and bright metal. The unit is shrink-wrapped, with no dents.', shaft: 'Square corners and bright metal. The unit is shrink-wrapped, with no dents.' } },
      { id: 'tape', name: 'Tape the adapter to the unit', on: ['helper'], dur: 1, cost: 0, line: 'The helper measures the top of the adapter and the underside of the unit, both ways.', reads: { '': '58 by 43 inches, and 58 by 43 inches.', size: '58 by 42 inches, and 58 by 43 inches.' } },
      { id: 'spin', name: 'Spin the blower by hand', on: ['you'], dur: 1, cost: 0, line: 'The side panel off, the belt slipped, one turn and then a push.', reads: { '': 'It coasts around without a sound.', shaft: 'It scrapes once in every turn.' } }
    ],
    how: ['Why a hole in the roof sets the pace', 'Once the old unit is in the air there is no going back, and everything left to do happens over an open hole with a crane on the clock. So the new parts are measured and spun on the trailer, while the old unit is still cooling the kitchen. The adapter is where these days go wrong: units change size from one model year to the next, and roofs do not.']
  });

  // Master class. Real case (docs/research/master-class/building.md, case H1): a condensing furnace that locked out
  // only on the coldest nights; every static check passed and a reset gave heat for a while. A combustion analyzer
  // logged every minute showed CO creeping from 20 to 24 ppm on a long run: condensate backing up in the vent, held
  // there by the fan's suction. The pressure switch is the messenger; the notes' "measure the margin" (a manometer on
  // the switch) and a fan that drags once warm are from "What makes HVAC hard at the top".
  R.add({
    id: 'fj-hv-lockout', shop: 'hvac', grade: 6,
    title: 'Locks out on the coldest nights',
    story: 'On the coldest nights the furnace locks out; a reset gives heat for a while. The last tech found every switch and hose good. It is 6 below tonight. Heat back by 10:00.',
    scene: 'A two-year-old condensing furnace in the basement, venting out the side wall in plastic pipe. The vent was lengthened last summer when the deck went in. The light blinks the pressure-switch code. You have a manometer, a combustion analyzer and a tachometer.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 15, unit: 'min', start: 1080 }, ticks: 16,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'furn', name: 'Furnace' }],
    conds: [{ id: 'long', name: 'Long run, flue warm' }],
    stock: [],
    steps: [
      { id: 'run', name: 'Run a long heat cycle', on: ['furn'], dur: 3, opt: true, sets: ['long'], line: 'Thermostat up five degrees: the furnace runs 45 minutes, as it does on the coldest night.' },
      { id: 'drain', name: 'Re-pitch vent and trap', on: ['you', 'furn'], dur: 3, opt: true, cost: 250, clears: ['long'], line: 'Furnace off. The new vent run re-hung with fall back to the furnace, the trap cleaned and primed.' },
      { id: 'sw', name: 'New pressure switch', on: ['you', 'furn'], dur: 1, opt: true, cost: 150, clears: ['long'], line: 'Furnace off. The switch the code names, swapped for a new one.' },
      { id: 'fan', name: 'New inducer motor', on: ['you', 'furn'], dur: 2, opt: true, cost: 380, clears: ['long'], line: 'Furnace off. The exhaust fan motor unbolted and a new one installed.' },
      { id: 'back', name: 'Cycle it and hand back', on: ['you'], dur: 1, line: 'A heat cycle from cold, the bill to the family. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 16, loss: 2, why: 'The family was told heat by 10:00, with the house already at 58.' }
    ],
    faults: [
      { id: 'trap', name: 'Condensate backs up in the vent', k: 'cause', when: ['long'], tries: 2, fix: ['drain'], loss: 8,
        why: 'The lengthened vent sags. On a long run water pools in it until the fan cannot pull past it, and the switch opens. Until it is re-pitched, it locks out on the next cold night.' },
      { id: 'sw', name: 'The pressure switch opens too early', k: 'cause', when: ['long'], fix: ['sw'], loss: 8,
        why: 'A switch with a tired spring opens once it is warm, even with good suction on it. Until it is replaced, the long runs lock out.' },
      { id: 'fan', name: 'The inducer slows as it warms', k: 'cause', when: ['long'], tries: 2, fix: ['fan'], loss: 8,
        why: 'A dry bearing drags once the motor is hot. The fan slows, suction falls and the switch opens. Until the motor is replaced, it locks out on long runs.' }
    ],
    cases: [['trap'], ['sw'], ['fan']],
    checks: [
      { id: 'look', name: 'Check switch, hoses and trap', dur: 0, cost: 0, line: 'Furnace at rest: the switch on a hand pump, the hoses, the trap.',
        reads: { '': 'The switch closes on the hand pump, the hoses are tight, the trap is clear.', trap: 'The switch closes on the hand pump, the hoses are tight, the trap is clear.' } },
      { id: 'mano', name: 'Manometer on the switch hose', dur: 1, cost: 0, again: 3, line: 'A tee in the switch hose and the manometer on it while the furnace runs.',
        reads: { '': 'Suction steady at 1.4 inches of water; the switch stays closed.', trap: 'Suction sags to -0.8 in.; the switch opens and it locks out.', fan: 'Suction sags to -0.8 in.; the switch opens and it locks out.', sw: 'Suction holds at -1.4 in., yet the switch opens and it locks out.' } },
      { id: 'tach', name: 'Tach the exhaust fan', dur: 1, cost: 0, again: 2, line: 'A strip of tape on the fan hub and the tachometer on it while it runs.',
        reads: { '': 'The fan holds 3,300 rpm.', fan: 'The fan has dropped to 2,700 rpm.' } },
      { id: 'co', name: 'Log flue CO through a long run', on: ['you', 'furn'], dur: 4, cost: 0, watch: true, adds: ['long'], line: 'The analyzer probe in the flue, a reading every minute through an hour of heat.',
        reads: { '': 'CO steady near 20 ppm the whole hour.', trap: 'CO creeps from 20 to 24 ppm, then the switch opens.', fan: 'CO creeps from 20 to 24 ppm, then the switch opens.', sw: 'CO steady near 20 ppm until the switch opens.' } }
    ],
    how: ['Why the switch that trips is not the fault', 'A condensing furnace has a fan that pulls the exhaust out, and a pressure switch that only lets it burn while the fan pulls hard enough. When the switch opens, the code names the switch. But anything that eats the suction trips it: water lying in a sagging vent, a fan slowing as it warms. At rest it all passes. Run it as long as the coldest night does, measure the suction and the fan, and watch the trend.']
  });

  // Master class. Real case (docs/research/master-class/building.md, case H2): burners that began to lock out once cold
  // weather came. Teardown found nothing and the supply voltage was fine; 8,500 V ignition transformers in place of
  // 6,000 V ones cured all three. The gas utility had been blending propane and air into the gas to hold pressure in
  // the cold, and that gas was harder to light. The two other causes here (a pilot regulator that sags, a partly
  // blocked pilot orifice) are added from general trade knowledge, as causes that look the same at the sight glass.
  R.add({
    id: 'fj-hv-pilot', shop: 'hvac', grade: 6,
    title: 'It will not light after dark',
    story: 'A school boiler lights all day and fails on cold evenings. The last tech took the whole burner apart and found nothing. There is a concert at 7:00 tonight.',
    scene: 'A boiler room under a school gym, three in the afternoon, 12 degrees and falling. A spark lights a small pilot, and the pilot lights the main burner. If the pilot is not there in ten seconds, the burner shuts down and waits for a person to push the button. It has done that nine evenings since December. The last tech left his notes on a nail: clean tip, whole porcelain, gap as in the book, a blue spark every time from the old 6,000 volt transformer.',
    goal: { name: 'Comfort', max: 10 },
    time: { step: 15, unit: 'min', start: 900 }, ticks: 16,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'burn', name: 'Burner' }],
    conds: [{ id: 'eve', name: 'Cold evening' }],
    stock: [],
    steps: [
      { id: 'wait', name: 'Run it on into the evening', on: ['burn'], dur: 4, opt: true, sets: ['eve'], line: 'The boiler carries the building for an hour while the sun goes down and every furnace in town comes on.' },
      { id: 'trans', name: 'Install 8,500 V transformer', on: ['you', 'burn'], dur: 1, opt: true, cost: 190, line: 'The next size up in spark, on the same bracket, with a new lead.' },
      { id: 'reg', name: 'New pilot regulator', on: ['you', 'burn'], dur: 2, opt: true, cost: 260, line: 'The small regulator in the pilot line, cut out and replaced, the joints soaped.' },
      { id: 'jet', name: 'New pilot orifice', on: ['you', 'burn'], dur: 2, opt: true, cost: 120, line: 'The pilot pulled, the brass jet inside it changed, the tube blown out.' },
      { id: 'back', name: 'Light it and hand back', on: ['you'], dur: 1, line: 'One start, the log signed, the button explained to the custodian. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 15, loss: 2, why: 'The concert is at 7:00, with four hundred people and a piano that was tuned warm.' }
    ],
    faults: [
      { id: 'weak', name: 'The spark was too weak for winter gas', k: 'cause', when: ['eve'], tries: 2, fix: ['trans'], loss: 8,
        why: 'On the coldest evenings the gas company blends in propane and air to keep its pressure up. That gas is harder to light, and 6,000 volts does not do it every time. Until the spark is stronger, it fails on cold nights.' },
      { id: 'sag', name: 'The pilot regulator sagged', k: 'cause', when: ['eve'], tries: 2, fix: ['reg'], loss: 8,
        why: 'In the evening the whole town draws gas and the pressure in the street drops. A good regulator hides that. This one sticks and lets the pilot starve. Until it is replaced, it fails on cold nights.' },
      { id: 'rust', name: 'Rust had half closed the pilot orifice', k: 'cause', when: ['eve'], tries: 2, fix: ['jet'], loss: 8,
        why: 'The hole in the jet is no wider than a pencil lead, and a flake sits behind it. By day enough gas gets by. At evening pressure it does not. Until the jet is changed, it fails on cold nights.' }
    ],
    cases: [['weak'], ['sag'], ['rust']],
    checks: [
      { id: 'try', name: 'Watch a start at the glass', dur: 1, cost: 0, again: 3, line: 'The button pushed, your eye at the sight glass.',
        reads: { '': 'A spark, then the pilot, then the main flame.', weak: 'A spark for ten seconds, no pilot, and it shuts down.', sag: 'A spark for ten seconds, no pilot, and it shuts down.', rust: 'A spark for ten seconds, no pilot, and it shuts down.' } },
      { id: 'loan', name: 'Start it on a borrowed spark', dur: 1, cost: 0, again: 2, line: 'The 10,000 volt test set from your truck clipped on in place of the transformer, and the button pushed.',
        reads: { '': 'A spark, then the pilot, then the main flame.', sag: 'A fat spark for ten seconds, no pilot, and it shuts down.', rust: 'A fat spark for ten seconds, no pilot, and it shuts down.' } },
      { id: 'mano', name: 'Manometer on the pilot line', dur: 1, cost: 0, again: 2, line: 'A tee after the pilot regulator and the manometer on it through a start.',
        reads: { '': '3.5 inches of water from start to finish.', sag: '3.5 inches of water, then 1.2 as the pilot valve opens.' } },
      { id: 'log', name: 'Log every start till dark', on: ['you', 'burn'], dur: 4, cost: 0, watch: true, adds: ['eve'], line: 'The boiler cycled by hand through the late afternoon, each start written down.',
        reads: { '': 'Twelve starts, twelve pilots.', weak: 'Twelve starts. The last two made no pilot.', sag: 'Twelve starts. The last two made no pilot.', rust: 'Twelve starts. The last two made no pilot.' } }
    ],
    how: ['When nothing on the bench is wrong', 'To light a pilot takes gas and a spark, both strong enough at the same moment. Each can pass on a bench at noon and fall short at night, because the gas itself changes: its pressure, and in some towns what is in it. So test in the cold, with the trouble happening, and change one side at a time. Give it far more spark. If it lights, the gas was good enough and the spark was not. If it does not, follow the gas from the regulator to the jet.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
