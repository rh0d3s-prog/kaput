/* Signal set: Safety checks. A community bike shop checks donated and secondhand bikes over before they go back on the
   road: brakes, drive and hubs. Some bikes are sound. The Bicycles shop's second set, beside Bikes on the stand
   (a-bikes.js). Every job is an inspection (rig.inspect = 1) with a time limit, on the mechanical bike skin, so no
   electric word anywhere: the levers are at rest and the pedals still, and anything not worked can hide a fault.
   Each job is { id, skin, says, rig, scene, move, grade, how }, as in src/sigpacks/4-inspect.js. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'bc-clean': 'A donated city bike on the stand at a community bike shop, freshly washed by a volunteer. Before it goes on the sale rack it gets a full safety check. The front wheel spins freely when flicked. The brake levers are at rest and the pedals are still, so nothing else has been tried yet.',
    'bc-rear': 'A hybrid bike that spent two winters chained outside a train station before it was donated. The frame is sound and the tires hold air. The front wheel spins freely when flicked. Nobody has squeezed the brake levers or turned the pedals since it came in.',
    'bc-front': 'A road bike with drop handlebars and narrow tires. A rider brought it in after a crash into a curb, shaken but unhurt. The front wheel spins freely when flicked. The levers are at rest and the pedals are still.',
    'bc-drag': 'A commuter bike with derailleur gears, donated after a fall onto its right side that bent nothing you can see. The owner rode it home without trouble. The front wheel spins freely when flicked. The chain is dry and has seen some rain. The pedals are still, and the shifter and the rear lever are at rest.',
    'bc-grind': 'A touring bike that came back from a long trip on wet roads, with mud dried into every corner. It has been washed outside, but not taken apart. The front wheel spins freely when flicked. The pedals are still, and the levers are at rest.',
    'bc-hub': 'A Dutch-style bike with gears sealed inside the rear hub, so there is no derailleur to look at. The hub shell is closed and takes special tools to strip. The front wheel spins freely when flicked. The grip shifter sits between two clicks and the pedals are still.'
  };
  var MOVES = { 'bc-clean': 'every', 'bc-rear': 'every', 'bc-front': 'walk', 'bc-drag': 'neighbor', 'bc-grind': 'shape', 'bc-hub': 'ports' };
  // Planned grade: safety checks against the clock, some bikes sound.
  var GRADES = { 'bc-clean': 2, 'bc-rear': 2, 'bc-front': 3, 'bc-drag': 3, 'bc-grind': 3, 'bc-hub': 3 };
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'bc-clean': ['What a bike safety check covers',
      'A shop safety check follows the bike from front to back: the front wheel and its brake, the drive from the pedals through the chain to the rear wheel, and the rear brake. Each brake is worked by its own lever and cable, so one can be fine while the other is not.\n\n' +
      'This city bike was sound. A front wheel that spins freely proves only the front wheel. Each lever had to be squeezed and each brake seen to grip, and the pedals turned to see the drive reach the rear wheel. Only then was nothing left that could still be wrong.\n\n' +
      'A clean bike is a washed bike. The check is what tells you it works.'],
    'bc-rear': ['Why a brake cable goes soft over time',
      'A rim or cable disc brake is pulled by an inner cable that runs inside a housing from the lever to the brake. When the lever is squeezed, the cable pulls the brake arms together and the pads grip.\n\n' +
      'The rear cable had stretched and its housing had rusted from two winters outside. So the lever pulled the brake only part of the way and the rear brake gripped too little. With the levers at rest nothing showed it. A mechanic squeezes each lever hard: it must stop well before it reaches the bar, and the wheel must not turn when pushed. A soft lever points at the cable, the housing or the pads.\n\n' +
      'New cables and housings are cheap. A rider who finds a soft brake on a hill pays far more.'],
    'bc-front': ['How a mechanic walks a brake cable',
      'On a road bike the front brake cable leaves the lever under the bar tape and runs in a housing to a stop on the frame. From there it is bare cable to the caliper, which closes the pads on the rim. Each stage passes the pull on to the next.\n\n' +
      'The bar housing had been crushed in the crash, so it soaked up part of the pull and the front brake gripped too little. The caliper and pads looked fine, which tempts a quick swap. A mechanic squeezes the lever and checks the pull at each stage in turn, from the lever toward the brake. The trouble sits between the last good stage and the first poor one.\n\n' +
      'After a crash, check the bars, the levers and the cable runs as well as the wheels. The front brake does most of the stopping.'],
    'bc-drag': ['How a bent cage holds back the whole drive',
      'The pedals drive the chain over the cogs on the rear hub, and the hub turns the wheel. On its way back to the front the chain threads through the cage under the derailleur, around two small pulleys. To change gear, the shift cable moves the cage sideways, and the running chain follows it to the next cog.\n\n' +
      'The cage had been bent in the fall and was pinching the chain. Pedaling, the drag held the chain back, so the rear wheel got too little, and the chain would not follow the shifter at all. A new chain or a hub service would not have helped: the wheel was only the victim. A mechanic turns the cranks by hand and watches the chain run through the cage, then sights the cage against the cogs from behind.\n\n' +
      'A bent cage or hanger can often be straightened with the right gauge. Left alone, it can throw the chain into the spokes.'],
    'bc-grind': ['How a mechanic hears a rough hub',
      'Pedaling drives the chain, the chain drives the rear hub, and the hub turns the wheel. Inside the hub, bearings let the axle turn smoothly. Grit or water inside makes them grind.\n\n' +
      'The rear hub was grinding after wet roads, so the wheel turned roughly when pedaled. The chain looked muddy too, so it was a suspect. A mechanic turns the cranks slowly and feels each part in turn: a smooth chain with a rough wheel points at the hub. Off the bike, a hub axle turned by hand feels gritty or notchy when the bearings are rough.\n\n' +
      'Many hubs can be opened, cleaned and regreased. Sealed bearings are pressed out and replaced.'],
    'bc-hub': ['How an internal gear hub is checked from outside',
      'An internal gear hub keeps its gears inside the rear hub shell, out of the rain. The chain turns the hub driver, the grip shifter pulls a cable that picks the gear, and the hub gears need both to turn the wheel in the chosen gear.\n\n' +
      'This bike was sound. With the pedals still and the shifter between gears, nothing showed whether the hub worked in every gear, and the shell hid the gears themselves. A mechanic turns the pedals and works through each gear, watching the wheel and listening for slips. Good drive out of the hub in each gear clears it without stripping it.\n\n' +
      'Most internal hubs have a mark or a window that shows when the shift cable is adjusted right.']
  };
  function job(id, says, rig) {
    rig.skin = 'bike'; rig.inspect = 1;
    return { id: id, skin: 'bike', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
  }
  var BACK = 'Hand the bike back only when nothing is left that could still be wrong.';
  // The bike on the stand: the rider's hand spins the front wheel, each brake hangs off its lever and cable, and the
  // pedals drive the chain, the rear hub and the rear wheel.
  function bike() {
    return [p('supply', 0, 2, 'Rider'), p('wire', 1, 0, 'Front hub', [0]), p('load', 2, 0, 'Front wheel', [1]),
      p('switch', 1, 1, 'Front lever', [0], { on: 0 }), p('wire', 2, 1, 'Front cable', [3]), p('load', 3, 1, 'Front brake', [4]),
      p('switch', 1, 2, 'Pedals', [0], { on: 0 }), p('wire', 2, 2, 'Chain', [6]), p('wire', 3, 2, 'Rear hub', [7]), p('load', 4, 2, 'Rear wheel', [8]),
      p('switch', 1, 4, 'Rear lever', [0], { on: 0 }), p('wire', 2, 4, 'Rear cable', [10]), p('load', 3, 4, 'Rear brake', [11])];
  }
  var MANUAL = {
    system: 'The rider spins the front wheel by hand through the front hub. Each brake hangs off its own lever and cable. The pedals drive the chain, which turns the rear wheel through its hub. With a lever at rest or the pedals still, nothing after it shows anything, sound or not.',
    modules: {},
    parts: { 0: 'Rider: a steady, right amount of effort.', 1: 'Front hub: lets the front wheel turn.', 2: 'Front wheel: spins freely at the right amount.',
      3: 'Front lever: squeezed or at rest.', 4: 'Front cable: front lever to the front brake.', 5: 'Front brake: grips the rim at the right amount.',
      6: 'Pedals: turned or still.', 7: 'Chain: pedals to the rear hub.', 8: 'Rear hub: turns the rear wheel.', 9: 'Rear wheel: turns at the right amount when pedaled.',
      10: 'Rear lever: squeezed or at rest.', 11: 'Rear cable: rear lever to the rear brake.', 12: 'Rear brake: grips the rim at the right amount.' },
    notes: ['Tip: a wheel that spins proves the wheel and nothing else. Squeeze each lever and turn the pedals before you pass it.', BACK]
  };
  function man() { return JSON.parse(JSON.stringify(MANUAL)); }

  SC.addSet({ id: 'bikecheck', shop: 'bikes', area: 'Vehicles', title: 'Safety checks', blurb: 'Donated and secondhand bikes checked over before they go back on the road, against the clock. Some are sound. Work every lever and turn the pedals before you pass one. Have a trained mechanic check your own brakes.', jobs: [
    job('bc-clean', [['Front wheel', 'steady']], { title: 'Check the city bike',
      story: 'A donated city bike, washed and ready for the sale rack. The front wheel spins freely. Give it the safety check, please.',
      parts: bike(), modules: [], fault: null, limit: { min: 30 }, manual: man() }),
    job('bc-rear', [['Front wheel', 'steady']], { title: 'Check the station hybrid',
      story: 'A hybrid that lived two winters at a train station. The front wheel spins freely and the tires hold air. Safety check, please.',
      parts: bike(), modules: [], fault: [11, 'weak'], limit: { min: 30 }, manual: man() }),

    // The chain turns the hub and runs back through the cage: whatever holds the chain back shows on the wheel first.
    job('bc-drag', [['Front wheel', 'steady']], { title: 'Check the commuter bike',
      story: 'A commuter bike with derailleur gears, donated after a small fall. The front wheel spins freely. Check it before it goes out again, please.',
      parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 0, 'Front hub', [0]), p('load', 2, 0, 'Front wheel', [1]),
        p('switch', 1, 2, 'Pedals', [0], { on: 0 }), p('wire', 2, 2, 'Chain', [3]), p('wire', 3, 1, 'Rear hub', [4]), p('load', 4, 1, 'Rear wheel', [5]),
        p('wire', 3, 3, 'Pulley cage', [4]), p('switch', 1, 4, 'Right shifter', [0], { on: 0 }), p('wire', 2, 4, 'Shift cable', [8]),
        p('and', 4, 3, 'Derailleur', [7, 9]), p('load', 5, 3, 'Gear change', [10]),
        p('switch', 1, 5, 'Rear lever', [0], { on: 0 }), p('wire', 2, 5, 'Rear cable', [12]), p('load', 3, 5, 'Rear brake', [13])],
      modules: [], fault: [7, 'short'], limit: { min: 30 },
      manual: {
        system: 'The rider spins the front wheel by hand through the front hub. The pedals drive the chain, which turns the rear wheel through the rear hub. On its way back the chain runs through the two small pulleys that hang below the derailleur. The derailleur changes gear only while the chain is running through them and the shift cable pulls. The rear brake hangs off its lever and cable. With a lever at rest or the pedals still, nothing after it shows anything, sound or not.',
        modules: {},
        parts: { 0: 'Rider: a steady, right amount of effort.', 1: 'Front hub: lets the front wheel turn.', 2: 'Front wheel: spins freely at the right amount.',
          3: 'Pedals: turned or still.', 4: 'Chain: pedals to the rear hub, and back through the pulley cage.', 5: 'Rear hub: turns the rear wheel.', 6: 'Rear wheel: turns at the right amount when pedaled.',
          7: 'Pulley cage: carries the returning chain on two small pulleys under the derailleur.', 8: 'Right shifter: clicked or at rest.', 9: 'Shift cable: right shifter to the derailleur.',
          10: 'Derailleur: moves the chain to the next cog. It needs the chain running through the cage and a pull from the shift cable.', 11: 'Gear change: the chain climbs to the next cog at the right amount.',
          12: 'Rear lever: squeezed or at rest.', 13: 'Rear cable: rear lever to the rear brake.', 14: 'Rear brake: grips the rim at the right amount.' },
        notes: ['Tip: everything the chain runs through shares the chain. A part that looks poor may only be the victim of a neighbor, so read both before you blame one.', BACK] } }),

    // The front brake's pull passes through four stages: walk the pull from the lever.
    job('bc-front', [['Front wheel', 'steady']], { title: 'Check the road bike',
      story: 'A road bike that hit a curb. The rider is fine and the front wheel spins freely. Check it over before it goes out again, please.',
      parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 0, 'Front hub', [0]), p('load', 2, 0, 'Front wheel', [1]),
        p('switch', 1, 1, 'Front lever', [0], { on: 0 }), p('wire', 2, 1, 'Bar housing', [3]), p('wire', 3, 1, 'Front cable', [4]), p('wire', 4, 1, 'Caliper', [5]),
        p('wire', 5, 1, 'Brake pads', [6]), p('load', 6, 1, 'Front brake', [7]),
        p('switch', 1, 3, 'Pedals', [0], { on: 0 }), p('wire', 2, 3, 'Chain', [9]), p('load', 3, 3, 'Rear wheel', [10])],
      modules: [], fault: [4, 'weak'], limit: { min: 30 },
      manual: {
        system: 'The rider spins the front wheel by hand through the front hub. The front lever pulls the front brake through four stages: the housing under the bar tape, the bare cable, the caliper and the pads. Each stage passes the pull on to the next. The pedals drive the chain to the rear wheel. With a lever at rest or the pedals still, nothing after it shows anything, sound or not.',
        modules: {},
        parts: { 0: 'Rider: a steady, right amount of effort.', 1: 'Front hub: lets the front wheel turn.', 2: 'Front wheel: spins freely at the right amount.',
          3: 'Front lever: squeezed or at rest.', 4: 'Bar housing: under the bar tape, front lever to the frame stop.', 5: 'Front cable: the bare cable from the frame stop to the caliper.',
          6: 'Caliper: closes the brake arms when pulled.', 7: 'Brake pads: grip the rim.', 8: 'Front brake: grips at the right amount.',
          9: 'Pedals: turned or still.', 10: 'Chain: pedals to the rear wheel.', 11: 'Rear wheel: turns at the right amount when pedaled.' },
        notes: ['Tip: a pull that passes through stages is checked stage by stage. The trouble sits between the last good one and the first poor one.', BACK] } }),
    // The wheel turns rough; only a slow turn says where the roughness starts.
    job('bc-grind', [['Front wheel', 'steady']], { title: 'Check the touring bike',
      story: 'A touring bike back from a long trip on wet roads. It has been washed. The front wheel spins freely. Safety check before the next trip.',
      parts: bike(), modules: [], fault: [8, 'noisy'], limit: { min: 30 }, manual: man() }),

    // The gears are sealed in the hub shell: read what comes out of it in each gear.
    job('bc-hub', [['Front wheel', 'steady']], { title: 'Check the hub gear bike',
      story: 'A Dutch-style bike with gears in the rear hub. The front wheel spins freely. Give it the safety check before it is sold, please.',
      parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 0, 'Front hub', [0]), p('load', 2, 0, 'Front wheel', [1]),
        p('switch', 1, 2, 'Pedals', [0], { on: 0 }), p('wire', 2, 2, 'Chain', [3]), p('wire', 3, 2, 'Hub driver', [4]),
        p('switch', 1, 3, 'Grip shifter', [0], { on: 0 }), p('wire', 2, 3, 'Shift cable', [6]),
        p('and', 4, 2, 'Hub gears', [5, 7]), p('load', 5, 2, 'Rear wheel', [8]),
        p('switch', 1, 4, 'Rear lever', [0], { on: 0 }), p('wire', 2, 4, 'Rear cable', [10]), p('load', 3, 4, 'Rear brake', [11])],
      modules: [{ id: 'hub', name: 'Hub shell', line: 'The hub driver and the hub gears, sealed in the rear hub.', parts: [5, 8] }],
      fault: null, limit: { min: 46 },
      manual: {
        system: 'The rider spins the front wheel by hand through the front hub. The pedals drive the chain into the hub driver, and the grip shifter pulls the shift cable that picks the gear. The hub gears need both before they turn the rear wheel. The hub shell is sealed, but what comes out of it shows on the rear wheel. The rear brake hangs off its lever and cable.',
        modules: { hub: 'Hub shell: hub driver and hub gears. Port: the drive to the rear wheel.' },
        parts: { 0: 'Rider: a steady, right amount of effort.', 1: 'Front hub: lets the front wheel turn.', 2: 'Front wheel: spins freely at the right amount.',
          3: 'Pedals: turned or still.', 4: 'Chain: pedals to the hub driver.', 5: 'Hub driver: takes the drive into the hub.', 6: 'Grip shifter: picks the gear.',
          7: 'Shift cable: grip shifter to the hub gears.', 8: 'Hub gears: need the drive and the shift cable before they turn the wheel.', 9: 'Rear wheel: turns at the right amount when pedaled.',
          10: 'Rear lever: squeezed or at rest.', 11: 'Rear cable: rear lever to the rear brake.', 12: 'Rear brake: grips the rim at the right amount.' },
        notes: ['Tip: a sealed box is checked by what comes out of it. Turn the pedals, work the shifter, then stop the pedals, and read the wheel each time.', BACK] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
