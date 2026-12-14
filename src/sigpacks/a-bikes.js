/* Signal set: Bike shop (docs/plan-shops.md, Wave C rank 14, grades 1 to 4; design sheet docs/shops/bikes.md).
   Bicycle drives, shifting, brakes and creaks on the mechanical bike skin: the signal is the force or motion that gets
   through. No electrical word anywhere. Easiest first. Motorcycles have their own shop (src/sigpacks/a-motos.js), which
   took the clutch job bk-clutch on 2026-12-01.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?, how }, as in
   src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee to 4 Senior), to be checked against real players.
   how is the how-it-works card shown in the Field manual after the job is solved (src/ext/framing.js).
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'bk-coast': 'A mountain bike that sat in a cold garage all winter. On the first ride of spring the pedals spun forward with no push at all, and the rider had to walk it home. On the stand the cranks turn, the chain runs, and the cogs on the back spin along with it. The rear wheel sits still unless it is pushed by hand.',
    'bk-index': 'A hybrid bike bought new six weeks ago and ridden to work every day. At first every gear clicked in clean. Now the chain will not climb onto the two biggest cogs at the back, and on the stand it rattles between them when the shifter clicks. The front changes across both chainrings without trouble.',
    'bk-piston': 'A trail bike with hydraulic disc brakes, ridden hard through a wet and muddy fall. The front lever feels firm and stops well clear of the bar, yet the front brake hardly slows the bike on a hill. With the wheel spinning on the stand, a squeeze of the lever brings a faint rub, not a bite. The rear brake bites hard.',
    'bk-hub': 'A city bike with a three-speed gear hub and a twist shifter on the bar. Last week the owner carried it on a car rack for a long drive. Since then second gear feels vague and the bike barely pulls in it. On the stand the hub turns quietly, and the shifter clicks into each position.',
    'bk-coaster': 'A beach cruiser with no hand brakes, only a coaster brake in the rear hub: pedal backward to stop. Last weekend the owner took the back wheel off to fix a flat tire and put it back on. Now pedaling backward brings no braking at all, and the bike rolls on. The chain is snug and the wheel spins straight.',
    'bk-housing': 'A gravel bike with cable disc brakes. The owner rode it through a winter of salted roads and hosed it off after every ride. Now the rear lever feels gritty and heavy and is slow to come back, while the front stays crisp. The new pads the owner bought are still in their packet.',
    'bk-chain': 'A road bike with about eight thousand miles on it, ridden mostly in the same few gears. Last week the owner installed a new chain at home, the first in all those miles. Now, when he stands up to climb, the pedals give and jump forward with a clunk, mostly in his favorite gears. Pedaling gently on the flat, it feels fine.',
    'bk-drag': 'A commuter bike with cable disc brakes, ridden through a wet winter and parked outside at work. The owner says it feels like riding uphill all the time. On the stand the rear wheel stops after half a turn with the lever let go, and the pads can be heard gripping at the back. The front wheel spins on and on. The owner tightened the rear cable at home last month because the lever felt loose.',
    'bk-creak': 'A carbon road bike, two years old, ridden hard on weekend group rides. A sharp creak comes with every pedal stroke, and it drives the owner and the group mad. Another shop pressed in a new bottom bracket last month, and the creak came back on the first ride. The owner has a second, pricier bottom bracket in a bag and wants it installed.'
  };
  var MOVES = { 'bk-coast': 'free', 'bk-index': 'walk', 'bk-piston': 'twoneeds', 'bk-hub': 'ports', 'bk-drag': 'walk', 'bk-coaster': 'flip', 'bk-housing': 'split',
    'bk-chain': 'guess', 'bk-creak': 'shape' };
  var GRADES = { 'bk-coast': 1, 'bk-index': 2, 'bk-piston': 2, 'bk-hub': 2, 'bk-drag': 2, 'bk-coaster': 3, 'bk-housing': 3, 'bk-chain': 3, 'bk-creak': 4 };
  // The work order: questions the rider can be asked, and what they answer.
  var QUESTIONS = {
    'bk-coast': [['When did it start?', 'On the first ride after the winter. It sat in the cold garage for months.'], ['Does it roll when you push it?', 'It rolls fine when I push it.']],
    'bk-index': [['When did it start?', 'A few weeks after I bought it. It was perfect at first.'], ['Has it been crashed or dropped?', 'It tipped over in the hall once.']],
    'bk-piston': [['Does the lever feel soft?', 'No. It is firm and stops well clear of the bar.'], ['When did it start?', 'After a few muddy rides this fall.']],
    'bk-hub': [['Did every gear work before the trip?', 'Yes. It was crisp the week before.'], ['How do first and third feel?', 'About normal, I think.']],
    'bk-coaster': [['Was any work done on the bike?', 'I took the back wheel off to fix a flat last weekend.'], ['Does it still drive forward?', 'I have not ridden it since. I did not trust it.']],
    'bk-housing': [['When did it start?', 'Slowly over the winter. It feels gritty now.'], ['How do you clean the bike?', 'I hose it off after every ride.']],
    'bk-chain': [['When did it start?', 'Right after I put the new chain on.'], ['How old is the rest of the drive?', 'It is all original. About eight thousand miles.']],
    'bk-drag': [['When did it start?', 'Soon after I tightened the rear cable myself.'], ['Does the lever come back on its own?', 'I think so. I have not watched it.']],
    'bk-creak': [['Does it creak when you stand to pedal?', 'I never checked. I sit for most of the ride.'], ['When did it start?', 'In the summer, after a wet ride.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'bk-coast': ['How a freehub drives the wheel',
      'A freehub is the part of the rear hub the cogs sit on. Inside, a few small pawls on springs catch on a ring of teeth when you pedal forward, so the cogs turn the wheel. When you stop pedaling, the teeth slide past the pawls, and that is the ticking you hear as you coast.\n\n' +
      'Here the chain and the cogs turned, so everything up to the cogs was working. The gauge on the freehub showed no motion reaching the wheel: the pawls were not catching. Thick grease that goes stiff in the cold, or a tired pawl spring, holds the pawls down. A mechanic cleans the freehub and uses a light grease made for pawls, or replaces the freehub body.\n\n' +
      'If the pedals ever spin with no push, stop before you stand on them.'],
    'bk-index': ['Why new shift cables need a tune',
      'Index shifting works on a fixed length of cable pull for every click. The shifter pulls the inner cable, and the derailleur moves the chain one cog toward the bigger cogs. A spring in the derailleur pulls it back when the cable is let out.\n\n' +
      'On a new bike the inner cable beds in and the housing ends settle into their stops over the first few weeks, so the cable loses a little tension. With too little pull, the derailleur stops short of the big cogs and the chain rattles between them. The gauge showed the right pull leaving the shifter and too little after the cable. A mechanic turns the barrel adjuster out a quarter turn at a time until each click lands on one cog.\n\n' +
      'This is why most shops offer a free tune a month or two after a new bike sale.'],
    'bk-piston': ['Why a disc brake needs both pistons',
      'A hydraulic disc brake turns a light squeeze at the lever into a strong clamp at the rotor. The master cylinder pushes fluid down the hose, and the fluid pushes a piston on each side of the caliper. Each piston presses a pad, and the rotor is squeezed between them.\n\n' +
      'A spongy lever that pulls to the bar points to air in the hose. Here the lever was firm, so the push was getting through. The check found the right push in the hose and from the inner piston, with too little from the outer one. Mud and grit on a piston make it stick in its seal, so it barely moves and its pad never presses hard. Oil on the pads gives the same firm lever and poor bite, which is why the pads were suspects too. A mechanic pulls the pads, cleans the pistons and eases them in and out.\n\n' +
      'Use only the fluid the brake is made for: mineral oil and DOT fluid ruin each other\'s seals.'],
    'bk-hub': ['How a gear hub picks its gear',
      'A gear hub keeps its gears sealed inside the rear hub. A cable from the shifter runs to a joint on the axle, and the length of cable pulled there tells the hub which gear to use. Planet gears inside give a different ratio in each position, and pawls pass the drive to the hub shell.\n\n' +
      'Here the drive from the chain arrived right and the pull at the joint came up short, so the hub was fine, and nobody had to open it. The strap on the car rack had pulled the joint out of place, and second gear sat half engaged. Most gear hubs have marks at the joint that line up when the cable is set right. A mechanic puts the shifter in the middle gear and turns the barrel adjuster until the marks line up.\n\n' +
      'A new hub would have slipped the same way, because the cable sets every hub.'],
    'bk-coaster': ['How a coaster brake works',
      'A coaster brake hub drives the wheel when you pedal forward and brakes when you pedal backward. Backpedaling spreads brake shoes inside the hub against the shell. The brake arm on the hub must be clamped to the frame, so the braking force has something to push against.\n\n' +
      'Pedaling forward was the cheap test: the wheel was driven, so the cranks, the chain and the driver were all fine. The gauge found the shoes spreading and nothing held at the arm. When the wheel came off for the flat, the arm strap was never refitted, so the arm swung round with the hub and held nothing. A loose arm can also jam on the frame and lock the wheel. A mechanic refits the strap and its bolt every time the wheel goes back on.\n\n' +
      'Always test the brake before the first ride after any wheel work.'],
    'bk-housing': ['Why brake cables lose their pull',
      'A cable brake works by pulling a steel inner cable through a housing. The housing holds its length while the cable slides, so the pull at the lever arrives at the caliper. Friction, or a housing that gives, loses part of that pull on the way.\n\n' +
      'The front brake was fine, so the hands were not the problem. Testing the middle of the rear run split it in half, and the pull dropped inside the frame, where salt and water had crept in and rusted the cable. New pads would have felt the same. A mechanic replaces the inner cable and the housing together and seals the housing ends.\n\n' +
      'A hose sends water into housings and bearings. Wipe the bike down or use a gentle rinse instead.'],
    'bk-chain': ['Why a new chain can skip',
      'A chain stretches as its pins and rollers wear, and the cogs wear to match it: the valleys between their teeth stretch into hooks. An old chain and old cogs still mesh with each other, so a worn drive can feel fine until one part is changed.\n\n' +
      'The new chain had the right pitch, and the old cogs did not. Under a hard push its rollers rode up the hooked teeth and jumped. So a slow turn under load showed the drive smooth up to the chain and skipping from the cogs on. A mechanic checks the chain with a wear gauge and replaces it before it passes the mark, which saves the cogs. Once the cogs are hooked, they are replaced with the chain.\n\n' +
      'A chain that skips only in the gears you use most is a strong sign the cogs are worn.'],
    'bk-drag': ['Why a brake drags with the lever let go',
      'A cable disc caliper has an arm that the cable pulls to push the pad onto the rotor. A return spring brings the arm back when the lever is let go, and the arm turns on a pivot that needs to move freely.\n\n' +
      'With the lever let go, nothing should reach the pads. The gauge found no pull coming out of the housing, so the lever, the cable the owner tightened and the housing were fine, but the caliper arm was still pressing. Salt and water had dried out the pivot, so the arm turned stiffly and its spring could not bring it back. A mechanic cleans and greases the pivot, or replaces the caliper, then sets the pads clear of the rotor.\n\n' +
      'A brake that drags wears its pads and heats the rotor, and can fade on a long descent.'],
    'bk-creak': ['How to find a creak',
      'A creak is two parts moving against each other under load: a dry seatpost in the frame, saddle rails in their clamp, pedal threads, or the bottom bracket. Sound travels through a frame, so a creak seems to come from wherever you are looking.\n\n' +
      'Standing to pedal was the test: the creak stopped, so the pedals, the cranks and the bottom bracket were all fine, and the new bottom bracket had never been the problem. Watching the motion at the saddle side showed the roughness start at the seatpost, which had dried out in the frame after the wet ride. A mechanic cleans the post and the frame, uses carbon assembly paste, and sets the clamp to the right torque.\n\n' +
      'Before replacing a bearing for a creak, take the weight off it and listen again.']
  };
  // What a part and a reading stand for on a bike, the same note on every job.
  var READ_NOTE = 'Readings: each part is a point the push, the pull or the motion passes through on its way from the rider. A check or a gauge at a part shows how much gets that far: nothing, too little, right or too much. A slow turn, squeeze or pull shows whether it comes through smooth or rough.';
  function job(id, says, rig, more) {
    rig.skin = 'bike'; var j = { id: id, skin: 'bike', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'bikes', shop: 'bikes', area: 'Vehicles', title: 'Bikes on the stand', blurb: 'Bicycle drives, shifting, brakes and creaks. Find where the motion stops before you buy the obvious part. Brakes keep you alive: have a trained mechanic check your own.', jobs: [

    // 1. The cogs turn, so everything before them is fine; only the hub and the wheel are left.
    job('bk-coast', [['Rear wheel', 'dark'], ['Cogs', 'steady']], { title: 'Pedals spin, bike will not go',
      story: 'The pedals turn and the cogs spin with the chain, but the rear wheel just sits there. I think the chain is slipping.',
      parts: [p('supply', 0, 1, 'Rider'), p('wire', 1, 1, 'Cranks', [0]), p('wire', 2, 1, 'Chain', [1]), p('load', 3, 0, 'Cogs', [2]),
        p('wire', 3, 1, 'Freehub', [2]), p('load', 4, 1, 'Rear wheel', [4])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'The rider pushes the pedals, and the cranks turn the chainring. The chain carries the motion back to the cogs on the rear hub. Inside the hub, small spring catches called pawls grab the wheel when you pedal forward and let it roll on when you stop. The cogs and the rear wheel each show how much motion gets to them.',
        modules: {},
        parts: { 0: 'Rider: the push on the pedals.', 1: 'Cranks: the crank arms and the chainring.', 2: 'Chain: carries the motion from the chainring to the cogs.',
          3: 'Cogs: the cogs on the back, seen turning.', 4: 'Freehub: the body the cogs sit on, with pawls that catch the hub when you pedal.',
          5: 'Rear wheel: the wheel that moves the bike.' },
        notes: [READ_NOTE, 'Tip: read what is free first. If you can see a part moving, everything before it works.',
          'Symptom: the cogs turn and the wheel does not. Causes: anything from the pedals to the wheel.'] } },
      { herring: 'Chain' }),

    // 2. Walk the gauge from the shifter to the cogs; the front clears the rider.
    job('bk-index', [['Big cogs', 'dim'], ['Chainrings', 'steady']], { title: 'Will not shift to the big cogs',
      story: 'The chain moves across the chainrings fine, but the back will not climb onto the big cogs, the easy gears for hills. I think the derailleur is bent and I want a new one.',
      parts: [p('supply', 0, 2, 'Rider'), p('switch', 1, 1, 'Left shifter', [0], { on: 1 }), p('load', 2, 1, 'Chainrings', [1]),
        p('switch', 1, 3, 'Right shifter', [0], { on: 1 }), p('wire', 2, 3, 'Shift cable', [3]), p('wire', 3, 3, 'Housing', [4]), p('wire', 4, 3, 'Derailleur', [5]),
        p('wire', 5, 3, 'Hanger', [6]), p('load', 6, 3, 'Big cogs', [7])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'The right shifter pulls a steel inner cable through its housing to the rear derailleur. Each click pulls a set length of cable, and the derailleur moves the chain one cog toward the spokes. The derailleur hangs from the frame on a small bolt-on hanger. The left shifter moves the front derailleur the same way. The cogs and the chainrings show how far the chain gets.',
        modules: {},
        parts: { 0: 'Rider: the hands on the shifters.', 1: 'Left shifter: moves the front derailleur, clicked.', 2: 'Chainrings: the rings at the front, with the chain moving across them.',
          3: 'Right shifter: pulls the cable to the rear derailleur, clicked.', 4: 'Shift cable: the steel inner cable. Read here, it is the pull the cable carries away from the shifter.',
          5: 'Housing: the outer casing the cable slides in. Read here, it is the pull that comes out of its far end.', 6: 'Derailleur: the rear derailleur, which moves the chain across the cogs.',
          7: 'Hanger: the small plate that holds the derailleur to the frame.', 8: 'Big cogs: the largest cogs at the back, the easy gears.' },
        notes: [READ_NOTE, 'Tip: walk the gauge along the path the pull travels, starting in the middle. The trouble sits between the last right reading and the first low one.',
          'Symptom: the back will not reach the big cogs, the front is fine. Causes: anything from the right shifter to the cogs.'] } },
      { herring: 'Derailleur' }),

    // 3. The clamp needs both pistons; a firm lever and a working rear say where to look.
    job('bk-piston', [['Front brake', 'dim'], ['Rear brake', 'steady']], { title: 'Front disc brake will not stop',
      story: 'The front brake barely slows the bike, but the lever feels firm. The rear brake is fine. Another shop said there is air in the hose and it needs a bleed.',
      parts: [p('supply', 0, 2, 'Rider'), p('switch', 1, 2, 'Front lever', [0], { on: 1 }), p('wire', 2, 2, 'Master cylinder', [1]), p('wire', 3, 2, 'Hose', [2]),
        p('wire', 4, 1, 'Inner piston', [3]), p('wire', 4, 3, 'Outer piston', [3]), p('and', 5, 2, 'Pad clamp', [4, 5]), p('wire', 6, 2, 'Brake pads', [6]),
        p('load', 7, 2, 'Front brake', [7]),
        p('switch', 1, 4, 'Rear lever', [0], { on: 1 }), p('wire', 2, 4, 'Rear hose', [9]), p('load', 3, 4, 'Rear brake', [10])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'Squeezing the lever pushes a piston in the master cylinder at the bar. Brake fluid in the hose carries the push to the caliper on the fork. In the caliper the hose feeds two pistons, one on each side of the rotor, and together they clamp the pads onto it. The clamp is only as hard as the lighter of the two pushes, and the faces of the pads turn the clamp into grip. The rear lever works the same way through its own hose.',
        modules: {},
        parts: { 0: 'Rider: the hands on the levers.', 1: 'Front lever: the front brake lever, squeezed.', 2: 'Master cylinder: turns the lever push into fluid pressure.',
          3: 'Hose: the fluid line from the lever to the caliper.', 4: 'Inner piston: pushes the pad on the spoke side of the rotor.',
          5: 'Outer piston: pushes the pad on the open side of the rotor.', 6: 'Pad clamp: the caliper closing on the rotor from both sides. It clamps only when both sides push.',
          7: 'Brake pads: the friction faces that grip the rotor.',
          8: 'Front brake: how hard the front wheel is slowed.', 9: 'Rear lever: the rear brake lever, squeezed.', 10: 'Rear hose: the rear brake line and caliper.',
          11: 'Rear brake: how hard the rear wheel is slowed.' },
        notes: [READ_NOTE, 'Tip: a part that needs two things gives the lower of the two. When it gives too little, check both of its inputs.',
          'Symptom: a firm lever and a front brake that barely grips. Causes: anything from the front lever to the pads.'] } },
      { herring: 'Hose' }),

    // 4. With the lever let go nothing should reach the pads: walk the gauge from the lever to find where the push starts.
    job('bk-drag', [['Rear brake', 'steady'], ['Front brake', 'dark']], { title: 'Rear brake drags',
      story: 'The rear brake rubs and holds the wheel even with the lever let go. The front brake is free. I tightened the rear cable last month, so the cable must be too tight now.',
      parts: [p('supply', 0, 2, 'Rider'), p('switch', 1, 1, 'Front lever', [0], { on: 0 }), p('load', 2, 1, 'Front brake', [1]),
        p('switch', 1, 3, 'Rear lever', [0], { on: 0 }), p('buffer', 2, 3, 'Rear cable', [3]), p('buffer', 3, 3, 'Housing', [4]), p('buffer', 4, 3, 'Caliper arm', [5]),
        p('buffer', 5, 3, 'Brake pads', [6]), p('load', 6, 3, 'Rear brake', [7])],
      modules: [], fault: [6, 'stuck'],
      manual: {
        system: 'Each brake lever pulls a steel cable to a cable disc caliper. The rear cable slides in a housing along the frame, and the cable must slide back freely when the lever is let go. At the caliper the cable turns an arm on its pivot, and the arm pushes the moving pad onto the rotor. A return spring brings the arm back, so the pad lifts clear, and a dial sets how close the other pad sits. Each brake shows how hard it holds its wheel.',
        modules: {},
        parts: { 0: 'Rider: the hands on the levers.', 1: 'Front lever: the front brake lever, let go.', 2: 'Front brake: how hard the front wheel is held.',
          3: 'Rear lever: the rear brake lever, let go.', 4: 'Rear cable: the steel cable from the lever to the caliper, with its barrel adjuster.',
          5: 'Housing: the outer casing the rear cable slides in, along the frame.',
          6: 'Caliper arm: the arm on the caliper that the cable pulls, with its pivot and return spring.', 7: 'Brake pads: the moving pad and the fixed pad, one each side of the rotor.',
          8: 'Rear brake: how hard the rear wheel is held.' },
        notes: [READ_NOTE, 'Tip: walk the gauge along the path the pull travels. With the lever let go, the first point that still passes a push is where to look.',
          'Symptom: the rear brake holds with the lever let go. Causes: anything from the rear lever to the pads.'] } },
      { herring: 'Rear cable' }),

    // 5. Read what goes into the sealed hub before buying a new one.
    job('bk-hub', [['Rear wheel', 'dim']], { title: 'Gear hub will not pull',
      story: 'In second gear the rear wheel barely pulls and the pedals feel soft, as if it is between gears. I think the gear hub is shot and I want a new one.',
      parts: [p('supply', 0, 1, 'Rider'), p('wire', 1, 0, 'Chain', [0]), p('switch', 1, 2, 'Grip shifter', [0], { on: 1 }), p('wire', 2, 2, 'Shift cable', [2]),
        p('wire', 3, 2, 'Cable joint', [3]), p('and', 4, 1, 'Hub gears', [1, 4]), p('wire', 5, 1, 'Hub pawls', [5]), p('load', 6, 1, 'Rear wheel', [6])],
      modules: [{ id: 'hub', name: 'Gear hub', line: 'The sealed hub shell with its gears and pawls. What goes in and what comes out can be read without opening it.', parts: [5, 6] }],
      fault: [4, 'weak'],
      manual: {
        system: 'The chain drives a sprocket on the gear hub, and the gears and pawls inside carry the drive to the rear wheel. The twist shifter pulls a cable that runs back to a joint on the hub axle, where the pull sets which gear the hub uses. The gears pass on the drive only as well as the cable sets them. The rear wheel shows how much drive gets to it.',
        modules: { hub: 'Gear hub: the gears and pawls inside the hub shell. What goes in and what comes out can be read from outside; open it to reach the gears.' },
        parts: { 0: 'Rider: the push on the pedals and the hand on the shifter.', 1: 'Chain: carries the drive to the hub sprocket.',
          2: 'Grip shifter: the twist shifter on the bar, set to second.', 3: 'Shift cable: runs from the shifter back to the hub.',
          4: 'Cable joint: where the cable meets the hub axle and sets the gear.', 5: 'Hub gears: the planet gears inside the hub. They pass on drive only as well as the cable sets them.',
          6: 'Hub pawls: the pawls that pass the drive to the hub shell.', 7: 'Rear wheel: the wheel that moves the bike.' },
        notes: [READ_NOTE, 'Tip: read what goes into a sealed part and what comes out of it before you open or swap it.',
          'Symptom: the wheel barely pulls in one gear. Causes: the drive, the cable to the hub, or the hub itself.'] } },
      { herring: 'Gear hub', decoy: 'hub' }),

    // 6. Pedal forward: if the wheel drives, everything the drive and the brake share is fine.
    job('bk-coaster', [['Coaster brake', 'dark']], { title: 'Coaster brake will not stop',
      story: 'The coaster brake does nothing when I pedal backward. The brake shoes inside the hub must be worn out.',
      parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 2, 'Cranks', [0]), p('wire', 2, 2, 'Chain', [1]), p('wire', 3, 2, 'Hub driver', [2], { b: 1 }),
        p('switch', 4, 1, 'Pedal forward', [3], { on: 0 }), p('wire', 5, 1, 'Drive clutch', [4], { b: 1 }), p('load', 6, 1, 'Rear wheel', [5]),
        p('switch', 4, 3, 'Backpedal', [3], { on: 1 }), p('wire', 5, 3, 'Brake shoes', [7], { b: 1 }), p('wire', 6, 3, 'Brake arm', [8]), p('load', 7, 3, 'Coaster brake', [9])],
      modules: [], fault: [9, 'dead'],
      manual: {
        system: 'The cranks turn the chain, and the chain turns the driver of the coaster hub. Pedaling forward, the driver pushes a clutch inside the hub against the shell, and the wheel is driven. Pedaling backward, the driver spreads brake shoes against the inside of the shell. A strap clamped to the frame holds the brake side still, so the shoes can slow the wheel. The wheel and the brake each show how much gets to them.',
        modules: {},
        parts: { 0: 'Rider: the push on the pedals.', 1: 'Cranks: the crank arms and the chainring.', 2: 'Chain: carries the motion to the hub.',
          3: 'Hub driver: the sprocket and driver at the hub. Inside the hub: testing it costs one extra test.', 4: 'Pedal forward: pedaling forward, not now.',
          5: 'Drive clutch: locks the driver to the hub shell when pedaling forward. Inside the hub: testing it costs one extra test.', 6: 'Rear wheel: the wheel, driven forward.',
          7: 'Backpedal: pedaling backward, now.', 8: 'Brake shoes: spread against the hub shell to brake. Inside the hub: testing it costs one extra test.',
          9: 'Brake arm: the arm on the left of the hub, held to the frame by a strap and bolt.', 10: 'Coaster brake: how hard the wheel is slowed.' },
        notes: [READ_NOTE, 'Tip: when two things share a drive, try the other one. If it works, everything they share is fine.',
          'Symptom: no braking when pedaling backward. Causes: anything from the pedals to the brake.'] } },
      { herring: 'Brake shoes' }),

    // 7. A long cable run with its middle inside the frame: split it.
    job('bk-housing', [['Rear brake', 'dim'], ['Front brake', 'steady']], { title: 'Heavy lever, poor rear brake',
      story: 'The rear brake lever is heavy and gritty, and the rear brake barely slows me. The front brake is fine. I bought new brake pads, since the old ones must be worn out.',
      parts: [p('supply', 0, 2, 'Rider'), p('switch', 1, 1, 'Front lever', [0], { on: 1 }), p('load', 2, 1, 'Front brake', [1]),
        p('switch', 1, 3, 'Rear lever', [0], { on: 1 }), p('wire', 2, 3, 'Bar housing', [3]), p('wire', 3, 3, 'Frame cable', [4], { b: 1 }), p('wire', 4, 3, 'Rear housing', [5]),
        p('wire', 5, 3, 'Caliper', [6]), p('wire', 6, 3, 'Brake pads', [7]), p('load', 7, 3, 'Rear brake', [8])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'The rear lever pulls a steel cable that slides in housing from the bar to the frame. The cable runs inside the frame to the chainstay, then through a length of housing to the caliper. The caliper turns the pull into a clamp on the rotor through the pads. The front lever has its own cable to the front caliper. Each brake shows how hard it slows its wheel.',
        modules: {},
        parts: { 0: 'Rider: the hands on the levers.', 1: 'Front lever: the front brake lever, squeezed.', 2: 'Front brake: how hard the front wheel is slowed.',
          3: 'Rear lever: the rear brake lever, squeezed.', 4: 'Bar housing: the housing from the lever to the frame.',
          5: 'Frame cable: the cable run inside the frame. Inside the frame: testing it costs one extra test.', 6: 'Rear housing: the housing from the frame to the caliper.',
          7: 'Caliper: the cable disc caliper at the back.', 8: 'Brake pads: the pads that press on the rotor.', 9: 'Rear brake: how hard the rear wheel is slowed.' },
        notes: [READ_NOTE, 'Tip: on a long path with nothing to see along it, test near the middle. Each test rules out about half of what is left.',
          'Symptom: a heavy rear lever and a brake that barely grips. Causes: anything from the rear lever to the pads.'] } },
      { herring: 'Brake pads' }),

    // 8. The rider blames the new chain; watch where the rough motion starts.
    job('bk-chain', [['Rear wheel', 'flickering']], { title: 'Pedals jump after a new chain',
      story: 'Since I put a new chain on, the pedals jump forward when I push hard, and the push gets to the rear wheel in jerks. The new chain must be a dud.',
      parts: [p('supply', 0, 1, 'Rider'), p('wire', 1, 1, 'Cranks', [0]), p('wire', 2, 1, 'Chainring', [1]), p('wire', 3, 1, 'Chain', [2]),
        p('wire', 4, 1, 'Cassette', [3]), p('wire', 5, 1, 'Freehub', [4]), p('load', 6, 1, 'Rear wheel', [5])],
      modules: [], fault: [4, 'gappy'],
      manual: {
        system: 'The cranks turn the chainring, and the chain carries the motion back to the cogs on the rear hub. The rollers of the chain sit in the valleys between the teeth of each cog. The cogs turn the freehub, and the freehub drives the rear wheel. The rear wheel shows how much drive gets to it, and a slow turn shows whether the motion is smooth at each point.',
        modules: {},
        parts: { 0: 'Rider: the push on the pedals.', 1: 'Cranks: the crank arms.', 2: 'Chainring: the toothed ring on the cranks.', 3: 'Chain: new last week.',
          4: 'Cassette: the stack of cogs on the rear hub.', 5: 'Freehub: the body the cogs sit on, with its pawls.', 6: 'Rear wheel: the wheel that moves the bike.' },
        notes: [READ_NOTE, 'Tip: the rider\'s guess is a lead, not a fact. Find where the rough motion starts before you buy another part.',
          'Symptom: rough drive at the wheel under a hard push. Causes: anything from the pedals to the hub.'] } },
      { herring: 'Chain' }),

    // 9. Stand up to pedal: if the creak stops, the whole pedal side is fine without reaching the pressed-in bottom bracket; then sit and watch the shape on the saddle side.
    job('bk-creak', [['Ride feel', 'flickering']], { title: 'Creak on every pedal stroke',
      story: 'A sharp creak comes with every pedal stroke, and it spoils the ride feel. A new bottom bracket did not fix it, so that one must have been a dud. I brought a better one. Put it in.',
      parts: [p('supply', 0, 2, 'Rider'), p('switch', 1, 1, 'Seated', [0], { on: 1 }), p('wire', 2, 1, 'Saddle rails', [1]), p('wire', 3, 1, 'Seatpost', [2]),
        p('wire', 1, 3, 'Pedals', [0]), p('wire', 2, 3, 'Cranks', [4]), p('wire', 3, 3, 'Bottom bracket', [5], { b: 1 }), p('or', 4, 2, 'Frame', [3, 6]),
        p('load', 5, 2, 'Ride feel', [7])],
      modules: [], fault: [3, 'noisy'],
      manual: {
        system: 'Seated, the rider presses on the saddle and on the pedals at once. The saddle sits on its rails in a clamp on top of a post, and the post is held in the frame. The pedals turn the cranks on the bottom bracket bearings in the frame. The frame carries the load from both and passes on whatever is rougher. Standing up takes the weight off the saddle side.',
        modules: {},
        parts: { 0: 'Rider: the push of the rider.', 1: 'Seated: sitting on the saddle now. Standing takes the weight off the saddle.',
          2: 'Saddle rails: the saddle rails and their clamp.', 3: 'Seatpost: the post that holds the saddle, clamped in the frame.',
          4: 'Pedals: the pedals and their threads in the cranks.', 5: 'Cranks: the crank arms and their bolts.', 6: 'Bottom bracket: the bearings the cranks turn in. Pressed into the frame: testing it costs one extra test.',
          7: 'Frame: carries the load from the saddle and the pedals.', 8: 'Ride feel: how the bike feels and sounds under a hard push.' },
        notes: [READ_NOTE, 'Tip: sound travels through a frame. Change one thing first, then watch the motion where the trouble is left.',
          'Symptom: a rough feel and a creak every stroke. Causes: anything that carries the rider\'s weight.'] } },
      { herring: 'Bottom bracket' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
