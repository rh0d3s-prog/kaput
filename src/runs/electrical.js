/* Full jobs: Electrical (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on safety. Mains
   wiring is work for a qualified electrician. Ids are stable: saved results are keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: adding a 240-volt range circuit: drill and pull with the power on, wire the outlet, main off, test dead, land on a two-pole breaker, power up and test.
  R.add({
    id: 'fj-el-range', shop: 'electrical', grade: 4,
    title: 'A new circuit for an electric range',
    story: 'Run a new 240-volt circuit from the panel to the kitchen for an electric range. The customer works from home and needs the power back by 10:45.',
    scene: 'A finished basement under the kitchen. The panel is on the far wall, the range goes on the wall above. The heavy cable is the end of a reel that sat in the customer\'s garage, and the breaker comes from the parts bin in your truck. The customer\'s home office and the freezer are on the same panel.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 15, unit: 'min', start: 480 }, ticks: 14,
    words: { card: 'Job card', stock: 'Truck stock', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }],
    stock: [
      { id: 'cable', name: 'Range cable', cost: 0, fresh: 85, line: 'The end of the customer\'s reel, from the garage.' },
      { id: 'brk', name: 'Two-pole breaker', cost: 20, fresh: 32, line: 'From the parts bin in the truck.' },
      { id: 'recep', name: 'Range outlet and box', cost: 18, fresh: 18 }
    ],
    steps: [
      { id: 'kill', name: 'Turn off the main', on: ['you'], dur: 1, line: 'The whole house goes dark: office, freezer and all.' },
      { id: 'dead', name: 'Test the panel dead', on: ['you'], dur: 1, opt: true, after: ['kill'], line: 'The tester tried on a live outlet before the main went off, then on every metal bar and breaker. The big terminals from the meter stay live: hands off.' },
      { id: 'drill', name: 'Drill the joists', on: ['you'], dur: 2, line: 'A clear path from the panel to the kitchen wall.' },
      { id: 'pull', name: 'Pull the cable through', on: ['you', 'helper'], dur: 2, after: ['drill'], uses: ['cable'], line: 'The helper feeds from the reel, you pull and staple.' },
      { id: 'outlet', name: 'Wire the range outlet', on: ['you'], dur: 1, after: ['pull'], uses: ['recep'] },
      { id: 'land', name: 'Land it on a new breaker', on: ['you'], dur: 2, after: ['pull', 'kill'], uses: ['brk', 'cable'], line: 'Inside the panel: the breaker in, the wires connected and tightened to spec.' },
      { id: 'power', name: 'Main on, test the outlet', on: ['you'], dur: 1, after: ['land', 'outlet'] }
    ],
    rules: [
      { k: 'first', a: 'dead', b: 'land', loss: 6, why: 'A main that is off can still leave something live: a mislabeled feed, a generator feeding power into the panel. Nothing inside is touched until a tester says dead.' },
      { k: 'gap', a: 'kill', b: 'power', max: 3, loss: 2, why: 'With the main off the freezer warms and the office is down. Keep the house dark for under an hour.' },
      { k: 'by', a: 'power', t: 11, loss: 2, why: 'The customer has a call at 10:45 and needs the power back.' }
    ],
    faults: [
      { id: 'nick', name: 'The reel cable had a crushed spot', k: 'bad', stock: 'cable', loss: 5, why: 'Cable that was run over or stepped on in a garage can have a crushed spot. The insulation fails months later, inside a wall.' },
      { id: 'tired', name: 'The bin breaker was worn out', k: 'bad', stock: 'brk', loss: 4, why: 'A used breaker that has tripped hard many times may not trip again when it should.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the cable and breaker', dur: 0, cost: 0, line: 'A quick look at both ends of the reel and the breaker.', reads: { '': 'A clean jacket at both ends. The breaker looks fine.', nick: 'A clean jacket at both ends. The breaker looks fine.', tired: 'A clean jacket at both ends. The breaker looks fine.' } },
      { id: 'ins', name: 'Insulation-test the reel', on: ['helper'], dur: 1, cost: 0, line: 'The helper puts the insulation tester on every wire of the reel.', reads: { '': 'Every wire reads in the high range.', nick: 'One wire reads low to the bare ground.' } },
      { id: 'trip', name: 'Trip-test the breaker', on: ['you'], dur: 1, cost: 0, line: 'On the bench tester in the truck.', reads: { '': 'It trips in a few seconds at the test load.', tired: 'It holds well past the time on the chart, then trips.' } }
    ],
    how: ['Why the main goes off last', 'Everything that does not touch the panel is done with the power on: the drilling, the pull, the outlet. The main goes off only when the panel work is next, so the house is dark for as short a time as can be. Then a tester, checked on a live outlet first, proves the panel dead before a hand goes in.']
  });

  // Real procedure: temporary power for an outdoor event: generator downwind and fueled, heavy cords run and matted, ground-fault protection at every box and each one trip-tested, then the caterer and the sound, all before guests. Half a day for two.
  R.add({
    id: 'fj-el-tent', shop: 'electrical', grade: 4,
    title: 'Power for a wedding tent',
    story: 'Light a tent in a field and power the caterer and the band from a rented generator. The guests walk over from the church at 4:00.',
    scene: 'A hay field behind a farmhouse, mowed that morning, with the grass still wet from a shower at noon. The farm lent you its long heavy cord from the barn and a can of fuel from the equipment shed, to save renting. The caterer is already unloading steel tables. The florist wants the center aisle clear for her carts.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 15, unit: 'min', start: 780 }, ticks: 14,
    words: { card: 'Job card', stock: 'On the truck', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'gen', name: 'Generator' }],
    stock: [
      { id: 'cord', name: 'Long heavy cord', cost: 0, fresh: 95, line: 'Lent by the farm. The rental yard in town has one.' },
      { id: 'fuel', name: 'Generator fuel', cost: 0, fresh: 24, line: 'A can from the equipment shed. The gas station is at the crossroads.' },
      { id: 'boxes', name: 'Outlet boxes and mats', cost: 70, fresh: 70 }
    ],
    steps: [
      { id: 'set', name: 'Set the generator downwind', on: ['you', 'helper'], dur: 1, line: 'Sixty feet from the tent, the exhaust pointing away from it.' },
      { id: 'hang', name: 'Hang the string lights', on: ['you', 'helper'], dur: 3, line: 'One on the ladder, one holding it steady, all the way around.' },
      { id: 'run', name: 'Run the cord and the boxes', on: ['you'], dur: 2, after: ['set'], uses: ['cord', 'boxes'], line: 'From the generator to a box at the caterer and a box at the stage.' },
      { id: 'warm', name: 'Start up the generator', on: ['gen'], dur: 1, after: ['set'], uses: ['fuel'], line: 'It settles to speed before anything is plugged in.' },
      { id: 'food', name: 'Power the food warmers', on: ['helper'], dur: 1, after: ['run', 'warm'] },
      { id: 'trip', name: 'Trip-test every box', on: ['you'], dur: 1, opt: true, after: ['run', 'warm'], line: 'The test button and a plug-in tester on each one, then reset.' },
      { id: 'mat', name: 'Mat over the cord', on: ['helper'], dur: 1, after: ['run'] },
      { id: 'show', name: 'Lights and sound check', on: ['you', 'gen'], dur: 1, after: ['hang', 'food'], line: 'Everything on at once, as it will be tonight.' }
    ],
    rules: [
      { k: 'first', a: 'trip', b: 'food', loss: 5, why: 'Steel tables on wet grass are the worst place for a stray current. The cutout in each box has to be proved before anyone leans on a table.' },
      { k: 'gap', a: 'run', b: 'mat', max: 1, loss: 2, why: 'The florist is pushing carts up the aisle. A cord left bare gets run over and catches somebody\'s foot.' },
      { k: 'by', a: 'show', t: 12, loss: 3, why: 'The guests walk over at 4:00. Nobody wants a ladder in the aisle when the bride comes in.' }
    ],
    faults: [
      { id: 'cut', name: 'The cord was sliced under its tape', k: 'bad', stock: 'cord', loss: 5, why: 'A mower had gone over it once, and somebody taped it. Out on wet grass, with the caterer walking on it, copper showed through.' },
      { id: 'stale', name: 'The fuel was two years old', k: 'bad', stock: 'fuel', loss: 3, why: 'Old gasoline gums up a carburetor. The engine speeds up and slows down, the lights pulse with it, and the band\'s gear shuts itself off.' }
    ],
    checks: [
      { id: 'look', name: 'Look over what the farm lent', dur: 0, cost: 0, line: 'The cord on its reel and the can with its cap on.', reads: { '': 'A dusty cord wound tight on its reel, with a band of tape on it. A red can, two thirds full.', cut: 'A dusty cord wound tight on its reel, with a band of tape on it. A red can, two thirds full.', stale: 'A dusty cord wound tight on its reel, with a band of tape on it. A red can, two thirds full.' } },
      { id: 'reel', name: 'Unreel it and lift the tape', on: ['helper'], dur: 1, cost: 0, line: 'The helper runs every foot of the cord through a gloved hand and peels back the tape.', reads: { '': 'A store label under the tape. The jacket is whole end to end.', cut: 'Bright copper under the tape, about an inch of it.' } },
      { id: 'jar', name: 'Pour a little in a jar', on: ['helper'], dur: 1, cost: 0, line: 'Held up to the light, beside some from the truck.', reads: { '': 'Pale and clear, the same as the sample from the truck.', stale: 'Dark as tea, with a smell like old varnish.' } }
    ],
    how: ['Why the test button comes before the food', 'On wet ground a person in contact with a live metal table is part of the circuit. A ground-fault cutout notices a few thousandths of an amp going the wrong way and cuts the power before it can do harm. It is a machine, and it can be miswired or tired, so it is tried on the day, in its place. The generator sits far off and downwind for another reason: its exhaust holds carbon monoxide, which nobody can smell.']
  });

  // Real procedure: a buried feeder to a detached garage subpanel: trench, conduit and feeder, backfill, wire the subpanel, then land at the house panel in a short outage; about a day.
  R.add({
    id: 'fj-el-garage', shop: 'electrical', grade: 5,
    title: 'Power to a detached garage',
    story: 'Trench across the yard and feed a new subpanel in the detached garage. The customer wants the garage live by 1:00 and the house dark as little as can be.',
    scene: 'A back yard, sixty feet from the house to the garage. You rented a trencher this morning, and the buried lines were marked with flags last week. The yard was a farm field once. The feeder wire is from a reel left over from a job two years ago, kept in a barn. The customer bought the breakers in a cheap box online and is proud of the savings.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 30, unit: 'min', start: 420 }, ticks: 13,
    words: { card: 'Job card', stock: 'Materials', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'trencher', name: 'Trencher' }],
    stock: [
      { id: 'feeder', name: 'Feeder wire', cost: 0, fresh: 260, line: 'Off the old reel from the barn.' },
      { id: 'brk', name: 'Breakers', cost: 70, fresh: 110, line: 'A cheap box, bought online.' },
      { id: 'pipe', name: 'Conduit and fittings', cost: 60, fresh: 60 }
    ],
    steps: [
      { id: 'kill', name: 'Turn off the house main', on: ['you'], dur: 1, line: 'The whole house goes dark.' },
      { id: 'trench', name: 'Dig the trench', on: ['trencher', 'helper'], dur: 3, line: 'The helper walks the trencher along the line.' },
      { id: 'mount', name: 'Mount the garage subpanel', on: ['you'], dur: 2, line: 'On the garage wall, with the ground rods driven.' },
      { id: 'pull', name: 'Lay pipe and pull the feeder', on: ['you', 'helper'], dur: 2, after: ['trench'], uses: ['feeder', 'pipe'] },
      { id: 'fill', name: 'Backfill the trench', on: ['helper'], dur: 2, after: ['pull'] },
      { id: 'house', name: 'Land the feeder at the house', on: ['you'], dur: 1, after: ['pull', 'kill'], uses: ['brk'], line: 'The panel tested dead first, then a two-pole breaker in and the feeder connected.' },
      { id: 'garage', name: 'Wire the garage panel', on: ['you'], dur: 2, after: ['pull', 'mount'], uses: ['brk'], line: 'The feeder connected, a breaker in for each circuit.' },
      { id: 'power', name: 'Power up and test', on: ['you'], dur: 1, after: ['house', 'garage', 'fill'] }
    ],
    rules: [
      { k: 'gap', a: 'kill', b: 'power', max: 2, loss: 2, why: 'The house is dark from the main going off until the garage is powered up and tested: the freezer, the furnace, the sump. Keep it to about an hour.' },
      { k: 'by', a: 'power', t: 12, loss: 2, why: 'The customer was promised the garage live by 1:00.' },
      { k: 'gap', a: 'pull', b: 'fill', max: 1, loss: 2, why: 'An open trench with pipe in it is a trip and a cave-in risk with the neighbors\' children about. Close it soon after the pipe is in.' }
    ],
    faults: [
      { id: 'rock', name: 'There was rock under the topsoil', k: 'slow', lane: 'trencher', add: 2, why: 'Old field stone a few inches down: the trencher crawls and bucks, and the trench takes far longer.' },
      { id: 'nick', name: 'The old feeder had a damaged spot', k: 'bad', stock: 'feeder', loss: 5, why: 'Wire stored in a barn gets chewed by rodents. The damaged spot ends up buried, where it fails to ground.' },
      { id: 'fake', name: 'The online breakers were counterfeit', k: 'bad', stock: 'brk', loss: 6, why: 'Counterfeit breakers may never trip. An overload or a short then heats the wire until something burns.' }
    ],
    cases: [[], ['rock'], ['nick'], ['fake'], ['rock', 'nick'], ['rock', 'fake']],
    checks: [
      { id: 'look', name: 'Look over the materials', dur: 0, cost: 0, line: 'The reel ends and the sealed box.', reads: { '': 'Clean reel ends. The breakers are sealed in their box.', nick: 'Clean reel ends. The breakers are sealed in their box.', fake: 'Clean reel ends. The breakers are sealed in their box.' } },
      { id: 'ins', name: 'Insulation-test the reel', on: ['you'], dur: 1, cost: 0, line: 'The insulation tester on every wire of the reel.', reads: { '': 'Every wire reads in the high range.', nick: 'One wire reads low to the others.' } },
      { id: 'heft', name: 'Open the box and heft a breaker', on: ['you'], dur: 1, cost: 0, line: 'Side by side with one from your truck.', reads: { '': 'Same weight, crisp printing, a clean case.', fake: 'Light in the hand, blurry printing, a rough seam.' } }
    ],
    how: ['Why you dig and pull before the main goes off', 'The trench, the pipe and the garage panel need no power off at the house. The main goes off only for the few minutes it takes to connect the feeder, so the house is dark briefly. Rock under the topsoil changes the whole day: the trench runs long, and everything waiting on it slides.']
  });

  // Real procedure: a main panel change: circuits mapped with the power on, the utility pulls the meter, dead test, old panel out, new one set and landed, city inspection, the meter back, every circuit proved. One long day for two.
  R.add({
    id: 'fj-el-panel', shop: 'electrical', grade: 5,
    title: 'A new main panel in one day',
    story: 'Swap a worn-out main panel between breakfast and dinner. The utility pulls the meter and will not put it back until the city has looked at the work.',
    scene: 'A brick house from 1958 with its first panel still on the basement wall. The new panel came by freight, and one corner of the carton is crushed. The old wires have sat above a furnace for sixty years. The inspector says "sometime after lunch" and has eleven stops. There is medicine in the fridge that has to stay cold, with a cooler good for about five hours.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 30, unit: 'min', start: 420 }, ticks: 18,
    words: { card: 'Job card', stock: 'Materials', checks: 'Look and test' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'helper', name: 'Helper' }, { id: 'util', name: 'Utility crew' }, { id: 'city', name: 'Inspector' }],
    stock: [
      { id: 'panel', name: 'New main panel', cost: 420, fresh: 460, line: 'Came by freight. The supply house across town has one on the shelf.' },
      { id: 'ends', name: 'Old branch wire ends', cost: 0, fresh: 65, line: 'What comes out of the wall now. New means a box above the panel and fresh wire from there down.' },
      { id: 'brk', name: 'Set of new breakers', cost: 190, fresh: 190 }
    ],
    steps: [
      { id: 'cut', name: 'Utility pulls the meter', on: ['you', 'util'], dur: 1, line: 'The house goes dark here.' },
      { id: 'map', name: 'Map and label the circuits', on: ['you', 'helper'], dur: 2, line: 'One at the panel, one walking the house with a lamp, while the power is still on.' },
      { id: 'prep', name: 'Mount the backboard', on: ['helper'], dur: 2, uses: ['panel'], line: 'The new panel screwed to its board on the bench, its wire holes punched out, the clamps in.' },
      { id: 'dead', name: 'Test it dead', on: ['you'], dur: 1, opt: true, after: ['cut'], line: 'The tester on a live source, on every bar, then on the live source again.' },
      { id: 'strip', name: 'Take out the old panel', on: ['you', 'helper'], dur: 2, after: ['cut', 'map'] },
      { id: 'land', name: 'Set and wire the new panel', on: ['you', 'helper'], dur: 3, after: ['strip', 'prep'], uses: ['panel', 'ends', 'brk'], line: 'One holds and feeds the wires, one connects and tightens them.' },
      { id: 'insp', name: 'City inspection', on: ['you', 'city'], dur: 1, after: ['land'], line: 'With the cover off, every joint in view.' },
      { id: 'meter', name: 'Utility sets the meter', on: ['util'], dur: 1, after: ['insp'] },
      { id: 'test', name: 'Power up, prove each circuit', on: ['you'], dur: 1, after: ['meter'] }
    ],
    rules: [
      { k: 'first', a: 'dead', b: 'strip', loss: 6, why: 'Pulling the meter cuts all the power, unless somebody once tied in a second feed. Nothing in an old panel is touched until a tester, proved on a live source, says dead.' },
      { k: 'gap', a: 'cut', b: 'meter', max: 9, loss: 3, why: 'The cooler keeps the medicine cold for about five hours. Dark time counts from the meter coming out, whoever is late.' },
      { k: 'by', a: 'test', t: 16, loss: 2, why: 'The utility crew goes off shift at the end of the afternoon. Miss them and the house is dark until tomorrow.' }
    ],
    faults: [
      { id: 'bent', name: 'The new bus bars were bent', k: 'bad', stock: 'panel', loss: 5, why: 'A hard knock in the truck moved the bars. Breakers clip on but grip on one edge, and the joint heats until it burns.' },
      { id: 'dry', name: 'The old insulation had gone brittle', k: 'bad', stock: 'ends', loss: 5, why: 'Sixty years over a furnace cooked it. Moved to a new panel it flakes off the copper, and bare wires sit side by side behind a cover.' },
      { id: 'late', name: 'The inspector ran two stops late', k: 'slow', lane: 'city', add: 2, why: 'Eleven stops and a flat tire. The house waits with its cover off.' }
    ],
    cases: [[], ['bent'], ['dry'], ['late'], ['bent', 'late'], ['dry', 'late']],
    checks: [
      { id: 'look', name: 'Look over panel and wires', dur: 0, cost: 0, line: 'The carton slit at one end, and a flashlight into the old panel.', reads: { '': 'Clean gray paint on the new one. The old wires are dusty and stiff, and all in place.', bent: 'Clean gray paint on the new one. The old wires are dusty and stiff, and all in place.', dry: 'Clean gray paint on the new one. The old wires are dusty and stiff, and all in place.' } },
      { id: 'seat', name: 'Unpack it and seat a breaker', on: ['helper'], dur: 1, cost: 0, line: 'The helper snaps one breaker on at the top, the middle and the bottom and tugs each time.', reads: { '': 'It snaps on tight in all three places.', bent: 'Tight at the top and the middle. At the bottom it rocks under a finger.' } },
      { id: 'flex', name: 'Flex one old wire', on: ['you'], dur: 1, cost: 0, line: 'One breaker off, its wire pulled clear and bent around a pencil.', reads: { '': 'It bends around the pencil and springs back, all in one piece.', dry: 'Flakes drop on the floor as it bends.' } }
    ],
    how: ['Why the day is planned around other people', 'You control two pairs of hands. The utility and the city keep their own clocks, and the house is dark from one to the other. So everything that can be done with the lights on is done first: the circuits are mapped, the new panel is mounted on its board and tried. A bad part found at eight costs a drive. The same part found at noon, with the old panel on the floor, costs the family a night.']
  });

  // Master class. Real case (docs/research/master-class/building.md, case E3, composite): lights that dim every
  // morning while some rooms brighten; a day of voltage checks showed only 2 to 3 V; the cause was a failing neutral
  // in the service (a loose aluminum neutral under a lug, a burnt meter base, or the utility's own side, which paid
  // the electrician's bill), found by loading one half of the panel at a time and reading both. Shared neutrals that
  // show only with two circuits running are from the same notes ("What makes electrical hard at the top").
  R.add({
    id: 'fj-el-neutral', shop: 'electrical', grade: 6,
    title: 'Lights dim, some rooms brighten',
    story: 'Every morning the lights dim and the bedroom lamps go bright. The last electrician recorded one outlet for a day and saw it vary by only 2 to 3 V. Be done by 10:00.',
    scene: 'A 1970s house with aluminum service wire. The panel is in the garage, the meter on the wall outside it. The family says breakfast is worst: kettle, toaster, hair dryer. The neighbors have no trouble. You have a meter, a heater on a cord and a thermal camera.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 15, unit: 'min', start: 420 }, ticks: 16,
    words: { card: 'Job card', stock: 'Materials', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'log', name: 'Logger' }],
    conds: [{ id: 'load', name: 'Big loads running' }],
    stock: [],
    steps: [
      { id: 'lug', name: 'Remake the neutral lug', on: ['you'], dur: 2, opt: true, cost: 40, line: 'Main off, the aluminum wire cut back to bright metal, paste on, the screw tightened to the number on the label.' },
      { id: 'base', name: 'Rebuild the meter base', on: ['you'], dur: 5, opt: true, cost: 450, line: 'The utility pulls the meter; new clips and terminals, then the meter set and sealed again.' },
      { id: 'crew', name: 'Call the utility out', on: ['you'], dur: 3, opt: true, cost: 75, line: 'You meet the crew and stand by while they open the splices up the mast: an hour on the bill.' },
      { id: 'box', name: 'Remake the shared splice', on: ['you'], dur: 2, opt: true, cost: 30, line: 'The kitchen box opened, the neutral two circuits share spliced fresh.' },
      { id: 'back', name: 'Load test and hand back', on: ['you'], dur: 1, line: 'Kettle and heater on, every room read, the bill to the family. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 12, loss: 2, why: 'The family was promised you would be gone by 10:00, when the house is empty and locked.' }
    ],
    faults: [
      { id: 'lugf', name: 'The main neutral lug was loose', k: 'cause', when: ['load'], tries: 2, fix: ['lug'], loss: 8,
        why: 'Aluminum wire slowly works loose under a terminal that was never tightened to spec. It arcs under load and gets worse. Until it is remade the lights swing, and one day 240 V reaches the 120 V outlets.' },
      { id: 'basef', name: 'The neutral was burnt in the meter base', k: 'cause', when: ['load'], fix: ['base'], loss: 8,
        why: 'A burnt clip in the meter base heats under load and burns further. Until the base is rebuilt the lights swing, and it can melt the meter socket.' },
      { id: 'dropf', name: 'The utility neutral was failing', k: 'cause', when: ['load'], tries: 2, fix: ['crew'], loss: 8,
        why: 'A corroded splice in the service drop opens under load. Only the utility can remake it. Until they do, the lights swing and the electronics get too much voltage.' },
      { id: 'boxf', name: 'A shared neutral was loose in a box', k: 'cause', when: ['load'], fix: ['box'], loss: 8,
        why: 'Two circuits share one neutral through the kitchen box. Loose, it lets one circuit sag and the other rise when the kettle runs. Until it is remade, lamps and chargers burn out.' }
    ],
    cases: [['lugf'], ['basef'], ['dropf'], ['boxf']],
    checks: [
      { id: 'kettle', name: 'Kettle on, read the bedroom', dur: 1, cost: 0, adds: ['load'], line: 'The kettle on in the kitchen, a meter in a bedroom outlet.',
        reads: { '': 'The bedroom outlet holds at 120 V while the kettle runs.', lugf: 'The bedroom outlet climbs to 131 V while the kettle runs.', basef: 'The bedroom outlet climbs to 131 V while the kettle runs.', dropf: 'The bedroom outlet climbs to 131 V while the kettle runs.', boxf: 'The bedroom outlet climbs to 131 V while the kettle runs.' } },
      { id: 'panel', name: 'Heater on one half, read both', dur: 1, cost: 0, again: 3, adds: ['load'], line: 'The heater on a breaker on one half of the panel, the meter on both halves at the main.',
        reads: { '': 'Both halves hold within 2 V of each other.', lugf: 'One half sags to 106 V, the other climbs to 133 V.', basef: 'One half sags to 106 V, the other climbs to 133 V.', dropf: 'One half sags to 106 V, the other climbs to 133 V.' } },
      { id: 'lugv', name: 'Read across the neutral lug', dur: 1, cost: 0, again: 2, adds: ['load'], line: 'Heater on, one meter lead on the incoming neutral wire, one on the bar it lands on.',
        reads: { '': 'Under 0.1 V across the lug.', lugf: '5 V across the lug, jumping as the wire is nudged.' } },
      { id: 'cam', name: 'Thermal camera on the meter', dur: 1, cost: 0, adds: ['load'], line: 'Heater on for ten minutes, then the camera on the meter base outside.',
        reads: { '': 'The meter base is a few degrees warmer than the wall.', basef: 'One side of the meter base reads 150 F; the wall beside it 60 F.' } },
      { id: 'log', name: 'Log both halves at breakfast', on: ['you', 'log'], dur: 4, cost: 0, watch: true, adds: ['load'], line: 'A two-channel logger in the panel, and you beside it, while the family cooks, dries hair and runs the toaster.',
        reads: { '': 'Both halves within 3 V all morning.', lugf: 'Three dips: one half to 104 V, the other up to 135 V, a few minutes each.', basef: 'Three dips: one half to 104 V, the other up to 135 V, a few minutes each.', dropf: 'Three dips: one half to 104 V, the other up to 135 V, a few minutes each.' } }
    ],
    how: ['Why a lost neutral dims one room and brightens another', 'A house gets two 120 V halves and one shared return wire, the neutral. While it holds, each half stays at 120. If it loosens, the busy half sags and the quiet half rises, up to 240 V on a 120 V outlet. At rest it reads fine, so a day of checks shows little. Load one half and read both; then read across each joint on the path, and prove the fix under the same load.']
  });

  // Master class. Real case (docs/research/master-class/building.md, case E2, composite): arc-fault breakers that trip
  // with nobody home and hold for every visit. Known causes from the same notes: a bare ground touching a neutral
  // screw only when a door slammed or someone stepped hard, an over-tightened cable clamp nicking the neutral, a
  // neutral shared between two circuits (often in a three-way switch box; here the hall light borrows the room's neutral,
  // so the neutral still reads clear of ground with the hall light off), and a pod coffee maker that tripped one at
  // least once a day for 30 days in a lab. The neutral-to-ground reading at rest passes; the last visit took it at rest.
  R.add({
    id: 'fj-el-arcfault', shop: 'electrical', grade: 6,
    title: 'It trips with nobody home',
    story: 'The guest room breaker trips at random, often with nobody home. It is the arc-fault kind and the third one in a year. Guests arrive at noon.',
    scene: 'A bed and breakfast over a busy road, wired new two years ago. The guest room has its own arc-fault breaker and its own pod coffee maker. A heavy door at the end of the hall bangs in the wind. The last electrician lifted the room\'s neutral wire at the panel, read over 500,000 ohms from it to ground, and put in another breaker. The hall light is on a timer, worked by a switch at each end.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 15, unit: 'min', start: 555 }, ticks: 15,
    words: { card: 'Job card', stock: 'Materials', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'log', name: 'Trip recorder' }],
    conds: [{ id: 'shake', name: 'Floor shaken' }, { id: 'hall', name: 'Hall light on' }, { id: 'brew', name: 'Coffee maker heating' }],
    stock: [],
    steps: [
      { id: 'outlet', name: 'Remake the outlet boxes', on: ['you'], dur: 3, opt: true, cost: 60, line: 'Each outlet in the room pulled, its bare ground folded to the back, its screws turned in and taped.' },
      { id: 'run', name: 'Remake the attic run', on: ['you'], dur: 4, opt: true, cost: 220, line: 'The cable between the panel and the room: new ends and new clamps at both boxes under the attic floor.' },
      { id: 'split', name: 'Separate the neutrals', on: ['you'], dur: 3, opt: true, cost: 90, line: 'The hall switch box opened, and each circuit put on its own return wire.' },
      { id: 'move', name: 'Change the coffee maker', on: ['you'], dur: 1, opt: true, cost: 120, line: 'A kettle for the room, and the pod machine to the kitchen.' },
      { id: 'back', name: 'Reset it and hand back', on: ['you'], dur: 1, line: 'Breaker on, the lamp in the room lit, the bill to the owner. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 11, loss: 2, why: 'The room is booked and the guests are due at noon.' }
    ],
    faults: [
      { id: 'screw', name: 'A bare ground touched a neutral screw', k: 'cause', when: ['shake'], tries: 2, fix: ['outlet'], loss: 8,
        why: 'Behind one outlet the ground wire sits a hair from a neutral screw. A slammed door closes the gap, current goes home by the wrong wire, and the breaker trips as it was built to.' },
      { id: 'clamp', name: 'A cable clamp had cut into the neutral', k: 'cause', when: ['shake'], tries: 2, fix: ['run'], loss: 8,
        why: 'A clamp screwed down too hard bit through to the neutral. It touches when the floor moves. Until the run is remade, it trips with every bang of the door.' },
      { id: 'tied', name: 'The hall light used the room\'s neutral', k: 'cause', when: ['hall'], fix: ['split'], loss: 8,
        why: 'In the hall switch box the hall light was sent home on the room\'s return wire. When the timer lights the hall, the room\'s breaker sees current come back that it never sent out. It trips until the light has its own.' },
      { id: 'pod', name: 'The coffee maker set it off', k: 'cause', when: ['brew'], tries: 2, fix: ['move'], loss: 8,
        why: 'It keeps its water hot all day, and its heater switches in a way that looks like arcing to this breaker. Nobody has to be home. Until it is moved, it trips most days.' }
    ],
    cases: [['screw'], ['clamp'], ['tied'], ['pod']],
    checks: [
      { id: 'stamp', name: 'Read it and stamp the floor', dur: 1, cost: 0, again: 2, adds: ['shake'], line: 'The room\'s neutral lifted at the panel, the meter from it to ground, and the owner stamping and slamming the door.',
        reads: { '': 'Over 500,000 ohms, whatever the owner does.', screw: 'Over 500,000 ohms, then 2 ohms for a moment, then back.', clamp: 'Over 500,000 ohms, then 2 ohms for a moment, then back.' } },
      { id: 'half', name: 'Same, with the room unhooked', dur: 1, cost: 0, again: 2, adds: ['shake'], line: 'The cable taken off the first outlet, so the meter sees only the run from the panel. Then the stamping and the door again.',
        reads: { '': 'Over 500,000 ohms, whatever the owner does.', clamp: 'Over 500,000 ohms, then 2 ohms for a moment, then back.' } },
      { id: 'hall', name: 'Work the hall light', dur: 1, cost: 0, adds: ['hall'], line: 'A lamp on in the room, and the hall light switched from each end.',
        reads: { '': 'The breaker holds, hall light on or off.', tied: 'The breaker trips as the hall light comes on.' } },
      { id: 'brew', name: 'Run the coffee maker alone', dur: 1, cost: 0, again: 2, adds: ['brew'], line: 'Everything else in the room unplugged, the machine left to heat and hold.',
        reads: { '': 'The breaker holds while the heater clicks on and off.', pod: 'The breaker trips as the heater clicks on.' } },
      { id: 'rec', name: 'Record a busy hour', on: ['you', 'log'], dur: 4, cost: 0, watch: true, adds: ['shake', 'hall', 'brew'], line: 'The recorder on the breaker while the owner cleans, bangs doors, lights the hall and makes coffee.',
        reads: { '': 'No trips in the hour.', screw: 'Two trips in the hour.', clamp: 'Two trips in the hour.', tied: 'Two trips in the hour.', pod: 'Two trips in the hour.' } }
    ],
    how: ['Why a good breaker keeps tripping', 'An arc-fault breaker watches for the pattern of a spark. Most also compare the current going out with the current coming back. A neutral that touches ground sends some of it home another way, and a neutral that another circuit borrows brings back too much. So the breaker trips, and a new one trips too. The touch may last a moment, when a door slams. At rest the meter shows nothing. Make the thing happen while you watch, cut the circuit in two to see which half it stays with, and look at what is plugged in as well as what is in the wall.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
