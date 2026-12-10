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
      { id: 'dead', name: 'Test the panel dead', on: ['you'], dur: 1, opt: true, after: ['kill'], line: 'The tester proved on a live outlet before the main went off, then put on every bus and breaker. The big lugs from the meter stay live: hands off.' },
      { id: 'drill', name: 'Drill the joists', on: ['you'], dur: 2, line: 'A clear path from the panel to the kitchen wall.' },
      { id: 'pull', name: 'Pull the cable through', on: ['you', 'helper'], dur: 2, after: ['drill'], uses: ['cable'], line: 'The helper feeds from the reel, you pull and staple.' },
      { id: 'outlet', name: 'Wire the range outlet', on: ['you'], dur: 1, after: ['pull'], uses: ['recep'] },
      { id: 'land', name: 'Land it on a new breaker', on: ['you'], dur: 2, after: ['pull', 'kill'], uses: ['brk', 'cable'], line: 'Inside the panel: the breaker in, the wires landed and torqued.' },
      { id: 'power', name: 'Main on, test the outlet', on: ['you'], dur: 1, after: ['land', 'outlet'] }
    ],
    rules: [
      { k: 'first', a: 'dead', b: 'land', loss: 6, why: 'A main that is off can still leave something live: a mislabeled feed, a generator back-fed into the panel. Nothing inside is touched until a tester says dead.' },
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
      { id: 'house', name: 'Land the feeder at the house', on: ['you'], dur: 1, after: ['pull', 'kill'], uses: ['brk'], line: 'The panel tested dead first, then a two-pole breaker in and the feeder landed.' },
      { id: 'garage', name: 'Wire the garage panel', on: ['you'], dur: 2, after: ['pull', 'mount'], uses: ['brk'], line: 'The feeder landed, the branch breakers in.' },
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
    how: ['Why you dig and pull before the main goes off', 'The trench, the pipe and the garage panel need no power off at the house. The main goes off only for the few minutes it takes to land the feeder, so the house is dark briefly. Rock under the topsoil changes the whole day: the trench runs long, and everything waiting on it slides.']
  });

  // Master class. Real case (docs/research/master-class/building.md, case E3, composite): lights that dim every
  // morning while some rooms brighten; a day of voltage checks showed only 2 to 3 V; the cause was a failing neutral
  // in the service (a loose aluminium neutral under a lug, a burnt meter base, or the utility's own side, which paid
  // the electrician's bill), found by loading one half of the panel at a time and reading both. Shared neutrals that
  // show only with two circuits running are from the same notes ("What makes electrical hard at the top").
  R.add({
    id: 'fj-el-neutral', shop: 'electrical', grade: 6,
    title: 'Lights dim, some rooms brighten',
    story: 'Every morning the lights dim and the bedroom lamps go bright. The last electrician logged one outlet for a day and saw 2 to 3 V of swing. Be done by 10:00.',
    scene: 'A 1970s house with aluminium service wire. The panel is in the garage, the meter on the wall outside it. The family says breakfast is worst: kettle, toaster, hair dryer. The neighbours have no trouble. You have a meter, a heater on a cord and a thermal camera.',
    goal: { name: 'Safety', max: 10 },
    time: { step: 15, unit: 'min', start: 420 }, ticks: 16,
    words: { card: 'Job card', stock: 'Materials', checks: 'Tests' },
    lanes: [{ id: 'you', name: 'Your hands' }, { id: 'log', name: 'Logger' }],
    conds: [{ id: 'load', name: 'Big loads running' }],
    stock: [],
    steps: [
      { id: 'lug', name: 'Remake the neutral lug', on: ['you'], dur: 2, opt: true, cost: 40, line: 'Main off, the aluminium cut back to bright metal, paste on, torqued to the label.' },
      { id: 'base', name: 'Rebuild the meter base', on: ['you'], dur: 5, opt: true, cost: 450, line: 'The utility pulls the meter; new jaws and lugs, then the meter set and sealed again.' },
      { id: 'crew', name: 'Call the utility out', on: ['you'], dur: 3, opt: true, cost: 75, line: 'You meet the crew and stand by while they open the splices up the mast: an hour on the bill.' },
      { id: 'box', name: 'Remake the shared splice', on: ['you'], dur: 2, opt: true, cost: 30, line: 'The kitchen box opened, the neutral two circuits share spliced fresh.' },
      { id: 'back', name: 'Load test and hand back', on: ['you'], dur: 1, line: 'Kettle and heater on, every room read, the bill to the family. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 12, loss: 2, why: 'The family was promised you would be gone by 10:00, when the house is empty and locked.' }
    ],
    faults: [
      { id: 'lugf', name: 'The main neutral lug was loose', k: 'cause', when: ['load'], tries: 2, fix: ['lug'], loss: 8,
        why: 'Aluminium creeps out from under a lug that was never torqued. It arcs under load and gets worse. Until it is remade the lights swing, and one day 240 V reaches the 120 V outlets.' },
      { id: 'basef', name: 'The neutral was burnt in the meter base', k: 'cause', when: ['load'], fix: ['base'], loss: 8,
        why: 'A burnt jaw in the meter base heats under load and burns further. Until the base is rebuilt the lights swing, and it can melt the meter socket.' },
      { id: 'dropf', name: 'The utility neutral was failing', k: 'cause', when: ['load'], tries: 2, fix: ['crew'], loss: 8,
        why: 'A corroded splice in the service drop opens under load. Only the utility can remake it. Until they do, the lights swing and the electronics take the high side.' },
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
})(typeof window !== 'undefined' ? window : globalThis);
