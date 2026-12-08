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
      { id: 'dead', name: 'Test the panel dead', on: ['you'], dur: 1, opt: true, after: ['kill'], line: 'A tester on a known live outlet first, then on every bus and lug.' },
      { id: 'drill', name: 'Drill the joists', on: ['you'], dur: 2, line: 'A clear path from the panel to the kitchen wall.' },
      { id: 'pull', name: 'Pull the cable through', on: ['you', 'helper'], dur: 2, after: ['drill'], uses: ['cable'], line: 'The helper feeds from the reel, you pull and staple.' },
      { id: 'outlet', name: 'Wire the range outlet', on: ['you'], dur: 1, after: ['pull'], uses: ['recep'] },
      { id: 'land', name: 'Land it on a new breaker', on: ['you'], dur: 2, after: ['pull', 'kill'], uses: ['brk', 'cable'], line: 'Inside the panel: the breaker in, the wires landed and torqued.' },
      { id: 'power', name: 'Main on, test the outlet', on: ['you'], dur: 1, after: ['land', 'outlet'] }
    ],
    rules: [
      { k: 'first', a: 'dead', b: 'land', loss: 6, why: 'A main that is off can still leave something live: a mislabeled feed, a generator back-fed into the panel. Nothing inside is touched until a tester says dead.' },
      { k: 'gap', a: 'kill', b: 'power', max: 3, loss: 2, why: 'With the main off the freezer warms, the office is down and the sump pump is off. Keep the house dark for under an hour.' },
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
    scene: 'A back yard, sixty feet from the house to the garage. You rented a trencher this morning; the yard was a farm field once. The feeder wire is from a reel left over from a job two years ago, kept in a barn. The customer bought the breakers in a cheap box online and is proud of the savings.',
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
      { id: 'house', name: 'Land the feeder at the house', on: ['you'], dur: 1, after: ['pull', 'kill'], uses: ['brk'], line: 'A two-pole breaker in the house panel, the feeder landed.' },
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
})(typeof window !== 'undefined' ? window : globalThis);
