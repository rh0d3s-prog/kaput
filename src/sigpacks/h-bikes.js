/* Signal set: The race tent, the hard set of the Bicycle shop (grades 3 and 4; rules in test/test-hard-sets.js, pars
   pinned in test/fixtures/hard/bikes.json). Race bikes with minutes to spare: a home stand shows nothing, because nothing
   in it is loaded the way a race loads it. Each board has its own layout and its own trap:
     hbi-cage    a spring that hides a tired chain        hbi-trike  one lever, two hoses, and one of them drains both
     hbi-wheels  the noise stays when the wheel goes      hbi-tandem two riders, and only one of them skips
     hbi-spoke   new spokes killed by what holds them     hbi-cross  a brake with two levers, so test both
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, move, says, text, rig, more) {
    rig.skin = 'bike';
    var j = { id: id, skin: 'bike', grade: grade, move: move, says: says, scene: text.scene, rig: rig, how: { h: text.how[0], b: text.how.slice(1).join('\n\n') } };
    if (text.ask) { j.questions = text.ask.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (more) for (var k in more) j[k] = more[k];
    return j;
  }

  SC.addSet({ id: 'hard-bikes', shop: 'bikes', area: 'Vehicles', title: 'The race tent', blurb: 'Noises and slips a home stand never shows, with the start gun coming.', jobs: [

    // The cage spring keeps the lower run tight whatever the chain is like, so a long chain looks fine from below.
    job('hbi-cage', 3, 'hidden', [['Lower run', 'steady'], ['Rear wheel', 'dim']], {
      scene: 'Twenty minutes before a hill climb, a rider rolls in with a bike that feels like it is pedaling through mud when she stands up. On the stand it spins freely and looks perfect. A friend lifted the lower run with a finger and said it was nice and tight. She has brought a new freehub body, still in its bag, because someone online had the same trouble.',
      ask: [['How old is the drivetrain?', 'Two seasons. I wax it every week, so it is spotless.'], ['When do you feel it?', 'Only when I really push. Spinning along, it is lovely.']],
      how: ['Why a tight chain can still be a tired one',
        'Every pin in a chain wears a little. A hundred small gaps add up, and the chain gets longer. Its rollers then ride up the teeth of the cogs and give under a hard push. A clean chain can be worn out, because the wear is inside the pins.',
        'The friend looked at the lower run, and that one is held tight by a spring in the rear derailleur. The spring takes up whatever length there is, so it looks the same on a new chain and an old one. The upper run is the one that pulls. It was low right after the chain, and the cranks and chainring before it were good. The freehub was never the cause.',
        'A mechanic lays a chain gauge on it, replaces the chain, and checks that the new one runs quietly on the old cogs.'] },
      { title: 'Pedaling through mud',
        story: 'When I stand up the rear wheel gets less than I put in. The lower run is tight and it all spins freely on the stand. I have a new freehub with me. Can you put it in before my start?',
        parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 2, 'Cranks', [0]), p('wire', 2, 2, 'Chainring', [1]), p('wire', 3, 2, 'Chain', [2]), p('regulator', 4, 0, 'Cage spring', [3]), p('load', 5, 0, 'Lower run', [4]),
          p('wire', 4, 2, 'Cassette', [3]), p('wire', 5, 2, 'Freehub', [6], { b: 1 }), p('load', 6, 2, 'Rear wheel', [7])],
        modules: [], fault: [3, 'weak'],
        manual: {
          system: 'The rider turns the cranks and the chainring. From there a long loop of links runs to the back. Its top half pulls the cogs around, and the cogs turn the freehub and the wheel. Its bottom half comes back through the rear derailleur. A spring there swings a small cage to keep that part tight in every gear. The wheel shows what the rider feels, and the lower run shows what you see with a finger.',
          modules: {},
          parts: { 0: 'Rider: standing and pushing hard.', 1: 'Cranks: two seasons old.', 2: 'Chainring: the front teeth.', 3: 'Chain: clean and waxed.', 4: 'Cage spring: holds the lower run tight in every gear.', 5: 'Lower run: the bottom part of the chain, which you can lift with a finger.',
            6: 'Cassette: the cogs at the back.', 7: 'Freehub: turns the wheel when the cogs pull. Inside the hub: checking it costs one more.', 8: 'Rear wheel: what reaches the road.' },
          notes: ['Tip: a spring takes up whatever it is given. Check the side that does the work, not the side the spring looks after.', 'Symptom: the drive gives a little under a hard push. Causes: anything from the cranks to the hub that has worn.'] } },
      { herring: 'Freehub' }),

    // New spokes keep breaking because the side they are on is never tight enough.
    job('hbi-spoke', 3, 'upstream', [['Wheel stiffness', 'dim']], {
      scene: 'A rim brake front wheel from a track bike, with a bag of broken spokes taped to it. Two spokes have let go this month, both on the left side and both at the bend by the hub. Each time a new one went in and the wheel was trued in ten minutes. The rider is heavy and fast, and he has been told that he is simply too strong for it. He races in an hour.',
      ask: [['Where do they break?', 'Always on the left, right at the hub.'], ['Who built the wheel?', 'A friend. It was his first one. It has never felt as stiff as my old wheel.']],
      how: ['Why a spoke that is not tight enough breaks',
        'A spoke carries its load by staying tight. Each turn of the wheel takes a little pull away at the bottom and puts it back. If the spoke starts out tight, that change is small. If it starts out too low, the spoke goes slack and snaps tight every turn, and the metal at the bend tires and breaks.',
        'There was nothing wrong with the new spokes. The right side of the wheel read normal all the way to the hub. The left side was already low at the nipples, the small nuts that pull each spoke tight at the rim. They had gone in dry, with nothing on the threads to hold them, and had been coming loose a little at a time.',
        'A mechanic loosens them all, treats the threads so they hold, brings both sides up evenly with a tension gauge, and replaces every spoke on the tired side.'] },
      { title: 'Two broken spokes in one month',
        story: 'The left spokes keep breaking. I put a new one in last week and it went again in warm-up. The wheel stiffness is gone in corners. I have more new spokes, so just lace one in. I race in an hour.',
        parts: [p('supply', 0, 2, 'Rim'), p('wire', 1, 1, 'Left spoke nuts', [0]), p('wire', 2, 1, 'Left spokes', [1]), p('wire', 3, 1, 'Left flange', [2], { b: 1 }),
          p('wire', 1, 3, 'Right spoke nuts', [0]), p('wire', 2, 3, 'Right spokes', [4]), p('wire', 3, 3, 'Right flange', [5], { b: 1 }),
          p('and', 4, 2, 'Hub shell', [3, 6]), p('wire', 5, 2, 'Axle', [7]), p('load', 6, 2, 'Wheel stiffness', [8])],
        modules: [], fault: [1, 'weak'], kills: [{ p: 2 }],
        manual: {
          system: 'The rim holds its shape because spokes pull on it from both sides. Small threaded nuts at the rim set how hard each one pulls. The pull runs down to the flanges of the hub, and the hub hangs in the middle on its axle. On this front wheel both sides are built alike. The wheel is only as stiff as its weaker side.',
          modules: {},
          parts: { 0: 'Rim: round and true.', 1: 'Left spoke nuts: the threaded nuts at the rim, left side.', 2: 'Left spokes: one new last week, the rest original.', 3: 'Left flange: where the left side hooks into the hub. Behind the spoke heads: checking it costs one more.',
            4: 'Right spoke nuts: the threaded nuts at the rim, right side.', 5: 'Right spokes: all original.', 6: 'Right flange: where the right side hooks into the hub. Behind the spoke heads: checking it costs one more.', 7: 'Hub shell: held from both sides.', 8: 'Axle: clamped in the fork.', 9: 'Wheel stiffness: how the wheel feels in a corner.' },
          notes: ['Tip: if the new part goes the way of the old one, find out what it has to live with.', 'Symptom: the wheel gives in corners. Causes: too little pull on either side, or play at the hub.'] } },
      { herring: 'Left spokes' }),

    // Two brakes on one lever. A hose that loses fluid drains the splitter, so the good side is low as well.
    job('hbi-trike', 4, 'neighbor', [['Rear brake', 'steady'], ['Front stop', 'dark']], {
      scene: 'A racing trike with two front wheels and one rear, ridden with the hands at the pedals. One lever works both front discs through a small splitter block, so the trike stops in a straight line. This morning the lever came to the grip and nothing happened. The rider has a spare left caliper, because the left one felt soft yesterday. There is something wet on the tent floor, and it rained all night.',
      ask: [['What did you notice first?', 'The left side felt soft. Then in the start lane there was nothing at all.'], ['Did you hit anything?', 'I clipped a barrier in practice. Just a scrape, the wheel is fine.']],
      how: ['How one side can empty the other',
        'Fluid in a closed brake pushes the same everywhere. Two calipers on one lever share that push through a splitter. It also means that they share their troubles. If fluid can get out anywhere, the push falls everywhere, and the side that is still whole feels soft.',
        'The left side was weak but not dead, and it was already weak at the splitter. So the left caliper was fine. Something on the shared fluid was taking more than its share. On the right, nothing arrived at the caliper at all. The right hose had been nicked by the barrier and was letting its fluid out, and that pulled the splitter down with it.',
        'A mechanic replaces the hose and its end fittings, wipes the rotors and pads clean of fluid, and bleeds both sides from the splitter out.'] },
      { title: 'Lever to the grip in the start lane',
        story: 'The front stop is gone, and the rear brake is fine. Yesterday it was only the left side that felt soft. I have a spare left caliper here. I start in half an hour.',
        parts: [p('supply', 0, 2, 'Rider'), p('switch', 1, 1, 'Front lever', [0], { on: 1 }), p('wire', 2, 1, 'Master cylinder', [1]), p('wire', 3, 1, 'Splitter', [2]),
          p('wire', 4, 0, 'Left hose', [3]), p('wire', 5, 0, 'Left caliper', [4]), p('wire', 4, 2, 'Right hose', [3]), p('wire', 5, 2, 'Right caliper', [6]),
          p('and', 6, 1, 'Front axle', [5, 7]), p('load', 7, 1, 'Front stop', [8]), p('switch', 1, 4, 'Rear lever', [0], { on: 1 }), p('wire', 2, 4, 'Rear cable', [10]), p('load', 3, 4, 'Rear brake', [11])],
        modules: [], fault: [6, 'short'],
        manual: {
          system: 'The front lever pushes fluid from the master cylinder into a splitter block. From there one hose runs to each front wheel, where a caliper clamps the rotor. The two sides have to work together, or the trike would turn when it brakes, so the stop is only as hard as the weaker side. The rear wheel has its own lever and a plain cable.',
          modules: {},
          parts: { 0: 'Rider: both levers squeezed.', 1: 'Front lever: works both front wheels.', 2: 'Master cylinder: turns the squeeze into fluid pressure.', 3: 'Splitter: one hose in, two hoses out.', 4: 'Left hose: from the splitter to the left wheel.', 5: 'Left caliper: clamps the left rotor.',
            6: 'Right hose: from the splitter to the right wheel.', 7: 'Right caliper: clamps the right rotor.', 8: 'Front axle: takes the stop from both sides.', 9: 'Front stop: how hard the front wheels slow.', 10: 'Rear lever: works the rear wheel.', 11: 'Rear cable: a plain steel cable.', 12: 'Rear brake: how hard the rear wheel slows.' },
          notes: ['Tip: a side that is weak but not dead may be losing its push to the other side. Check where the two split.', 'Symptom: no stop from the front. Causes: no push made, or a push that does not arrive.'] } },
      { herring: 'Left caliper' }),

    // The wheel has been swapped and the creak stays, so the cause is in what both wheels share.
    job('hbi-wheels', 4, 'compare', [['Ride feel', 'flickering']], {
      scene: 'A carbon road bike that creaks on every pedal stroke, forty minutes before the start. The team has two rear wheels for it and the race wheel gets the blame. The same noise turned up at the last race, and the wheel went back to its maker, who found nothing. The spare stands next to the bike. The frame was washed with a pressure washer last night and the morning is dry and dusty.',
      ask: [['Does it creak with the other wheel?', 'Nobody has tried. The spare is heavier, so we never use it.'], ['What has been greased?', 'The pedals and the seatpost, last week.']],
      how: ['What a spare wheel can tell you',
        'A creak travels through a carbon frame, and it seems to come from anywhere. Guessing by ear costs parts. A second wheel is a free test. If the noise goes with the wheel, it is in the wheel. If it stays, every part of that wheel is fine, and nobody has to buy a new one.',
        'Here it stayed. That left what both wheels share: the pedals, the cranks, the chain and the axle that clamps them in the frame. The motion was smooth as far as the wheel and rough after the axle. The pressure washer had stripped its grease, and dry metal was rubbing in the frame on every stroke.',
        'A mechanic cleans the axle and the frame ends, puts on a thin coat of grease, and tightens it to the number printed on it.'] },
      { title: 'A creak on every pedal stroke',
        story: 'The ride feel is horrible, a creak with every stroke. It has to be the race wheel. Its maker says it is fine, and I do not believe him. The start is in forty minutes.',
        parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 2, 'Pedals', [0]), p('wire', 2, 2, 'Chain', [1]), p('switch', 3, 1, 'Race wheel', [2], { on: 1 }), p('switch', 3, 3, 'Spare wheel', [2], { on: 0 }),
          p('wire', 4, 1, 'Race hub', [3]), p('wire', 4, 3, 'Spare hub', [4]), p('or', 5, 2, 'Frame ends', [5, 6]), p('wire', 6, 2, 'Thru axle', [7]), p('load', 7, 2, 'Ride feel', [8])],
        modules: [], fault: [8, 'noisy'],
        manual: {
          system: 'The rider pushes the pedals, and the chain turns whichever rear wheel is in the frame. Each wheel has its own hub, with its own freehub and bearings. The frame ends hold the wheel, and one long axle passes through them and clamps everything together. The same axle is used with both wheels. The rider feels and hears whatever gets through to the frame.',
          modules: {},
          parts: { 0: 'Rider: pedaling hard on the rollers.', 1: 'Pedals: greased last week.', 2: 'Chain: new this month.', 3: 'Race wheel: the race wheel is in the frame now.', 4: 'Spare wheel: the spare stands next to the bike.',
            5: 'Race hub: freehub and bearings of the race wheel, checked by its maker.', 6: 'Spare hub: freehub and bearings of the spare wheel.', 7: 'Frame ends: hold whichever wheel is in.', 8: 'Thru axle: passes through the frame and the hub and clamps them.', 9: 'Ride feel: what the rider hears and feels.' },
          notes: ['Tip: a spare you know is a test. Swap it in, and see whether the trouble goes with the part or stays with the bike.', 'Symptom: a noise with every stroke. Causes: anything that carries the push, in the wheel or out of it.'] } },
      { herring: 'Race hub' }),

    // Either rider can turn the rear cranks. Let one rest and then the other: only the captain goes through the front chain.
    job('hbi-tandem', 4, 'flip', [['Rear wheel', 'flickering']], {
      scene: 'A racing tandem for a blind rider and her captain, an hour before the time trial. It jumps under load, with a bang that both of them feel in their feet. Their helper has ordered a cassette, since that is what skips on a normal bike. The bike is on rollers, so either of them can push while the other lets the cranks be carried around. Right now the captain is pushing alone.',
      ask: [['Does it skip when you both push?', 'Less, I think. It is hard to tell who feels what.'], ['What was changed last?', 'We took it apart for the flight. It all went back together in the hotel room.']],
      how: ['How two riders can split one problem',
        'A tandem has two chains. The captain turns the front cranks, and a long chain on the left side carries that back to the rear cranks. The rear rider, the stoker, turns those directly. From there a second chain drives the wheel, as on any bike. So everything the captain does goes through one more chain than what the stoker does.',
        'That makes the riders a test. With the captain pushing alone it skipped. With the stoker pushing alone it ran smooth, through the same drive chain, cogs and wheel. So all of those were fine. That left the front cranks and the timing chain, and the slow turn showed the chain jumping a tooth. The tensioner had not been set after the flight.',
        'A mechanic turns the eccentric in the front of the frame until the timing chain has a finger width of play, and locks it.'] },
      { title: 'A bang that both of us feel',
        story: 'The rear wheel jumps when we push hard, with a bang. A new cassette is on its way from the truck. We are on the ramp in an hour. Can you have it on by then?',
        parts: [p('supply', 0, 1, 'Captain'), p('switch', 1, 1, 'Captain pushing', [0], { on: 1 }), p('wire', 2, 1, 'Front cranks', [1]), p('wire', 3, 1, 'Timing chain', [2]),
          p('supply', 0, 3, 'Stoker'), p('switch', 1, 3, 'Stoker pushing', [4], { on: 0 }), p('or', 4, 2, 'Rear cranks', [3, 5]), p('wire', 5, 2, 'Drive chain', [6]), p('wire', 6, 2, 'Cassette', [7]), p('load', 7, 2, 'Rear wheel', [8])],
        modules: [], fault: [3, 'gappy'],
        manual: {
          system: 'The captain in front turns the front cranks. A long chain on the left side carries that back to the rear cranks, where the stoker sits. The stoker turns the rear cranks directly. A second chain on the right goes from the rear cranks to the cogs and drives the wheel. Either rider can rest and let the cranks carry the feet around.',
          modules: {},
          parts: { 0: 'Captain: the rider in front.', 1: 'Captain pushing: the captain puts in force. On now.', 2: 'Front cranks: turned by the captain.', 3: 'Timing chain: the long chain on the left, from the front cranks to the rear.', 4: 'Stoker: the rider at the back.', 5: 'Stoker pushing: the stoker puts in force. Off now.',
            6: 'Rear cranks: turned by the stoker, the timing chain or both.', 7: 'Drive chain: the chain on the right, from the rear cranks to the cogs.', 8: 'Cassette: the cogs at the back.', 9: 'Rear wheel: what reaches the road.' },
          notes: ['Tip: when two things can do one job, let each do it alone. Whatever only one of them uses is where to look.', 'Symptom: jumps under load. Causes: teeth and links that do not hold, anywhere between a foot and the wheel.'] } },
      { herring: 'Cassette' }),

    // Two levers for each brake. One of them working says nothing about the other.
    job('hbi-cross', 4, 'every', [['Rear wheel', 'steady']], {
      scene: 'A cyclocross bike at the inspection table. The rules say every brake lever on the bike must work, and this one has four: the usual two on the drops, and two small ones on the flat top of the bar for riding in mud. They share the same cables. The rider squeezed the drop levers, said both brakes were perfect, and wants her sticker. Her mechanic put on new cable housing last night.',
      ask: [['Do you use the top levers?', 'Only on the steep bits. I have not been on the course today.'], ['What was done last night?', 'New cables and housing all around. It shifts like new.']],
      how: ['Why two levers on one brake need two tests',
        'A top lever sits in the middle of the brake cable. The drop lever pulls the inner cable. The top lever pushes the housing apart instead, which has the same effect at the brake. Either one works alone, and neither needs the other.',
        'That is why a good drop lever proves the cable and the brake and nothing more. The rear brake worked from the drops, so everything from the housing on was good. From the top it did nothing. The new housing had been cut without its end cap, and the lever had nothing to push on.',
        'An inspector works every control one at a time and watches what it moves. A control nobody has tried is not a pass.'] },
      { title: 'Four levers and one sticker',
        story: 'Both brakes are perfect, I just tried them, and the rear wheel turns nice and free. I need my sticker in the next half hour or I do not start. It only had new cables, nothing else.',
        parts: [p('supply', 0, 2, 'Rider'), p('wire', 1, 2, 'Drive chain', [0]), p('load', 2, 2, 'Rear wheel', [1]),
          p('switch', 1, 0, 'Front drops', [0], { on: 0 }), p('switch', 1, 1, 'Front tops', [0], { on: 0 }), p('or', 2, 0, 'Front housing', [3, 4]), p('wire', 3, 0, 'Front caliper', [5]), p('load', 4, 0, 'Front brake', [6]),
          p('switch', 1, 3, 'Rear drops', [0], { on: 0 }), p('switch', 1, 4, 'Rear tops', [0], { on: 0 }), p('or', 2, 4, 'Rear housing', [8, 9]), p('wire', 3, 4, 'Rear caliper', [10]), p('load', 4, 4, 'Rear brake', [11])],
        modules: [], fault: [9, 'dead'], inspect: 1, limit: { min: 30 },
        manual: {
          system: 'Each brake has one cable and two levers. The lever on the drops pulls the inner cable. The lever on the flat of the bar works on the housing around it. Either of them moves the caliper, and the caliper clamps the rotor. With no lever pulled, neither brake shows anything. The drive is there only to turn the wheel.',
          modules: {},
          parts: { 0: 'Rider: turning the pedals slowly.', 1: 'Drive chain: waxed this morning.', 2: 'Rear wheel: turning on the stand.', 3: 'Front drops: the lever on the curved part of the bar, left hand.', 4: 'Front tops: the lever on the flat part of the bar, left hand.', 5: 'Front housing: new last night.', 6: 'Front caliper: clamps the front rotor.', 7: 'Front brake: how hard the front wheel slows.',
            8: 'Rear drops: the lever on the curved part of the bar, right hand.', 9: 'Rear tops: the lever on the flat part of the bar, right hand.', 10: 'Rear housing: new last night.', 11: 'Rear caliper: clamps the rear rotor.', 12: 'Rear brake: how hard the rear wheel slows.' },
          notes: ['Tip: work one control at a time and let it go before the next, or one will cover for another.', 'Give the sticker only when nothing is left that could still be wrong.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
