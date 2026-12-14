/* Signal set: Appliance repair (docs/plan-shops.md, Wave B rank 6, grades 1 to 4; design sheet docs/shops/appliance.md).
   Microwaves, a disposal, washers, a dryer, an oven, fridges and a dishwasher, on the electric skin. Easiest first.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?, how }, as in
   src/sigpacks/6-electrical.js; grade is the planned grade (1 Trainee to 4 Senior), to be checked against real players.
   how is the how-it-works card shown in the Field manual after the job is solved (src/ext/framing.js).
   Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'ap-micro': 'A kitchen in a busy rental house. The microwave over the counter went dark in the middle of reheating soup last night, with a loud click. The toaster plugged into the same outlet still browns bread. The microwave is ten years old and gets used by everyone in the house.',
    'ap-disposal': 'A kitchen sink with a garbage disposal under it, run from a wall switch next to the faucet. It worked at dinner last night and went quiet while the dishes were being cleared. Now it makes no sound at all. The dishwasher beside the sink, on the same breaker, ran its whole cycle this morning.',
    'ap-washer': 'A top-loading washer in a basement laundry, about twelve years old. It fills with water as usual, then sits silent with a tub full of water and a load of towels. It sits on a concrete floor beside the dryer, and the family runs it every day. The timer knob still turns and clicks through the cycle.',
    'ap-dryer': 'An electric dryer in a hall closet, with a long foil vent hose that snakes behind it to the wall. The drum turns and the timer counts down, but the clothes come out as wet as they went in. Lint has been piling up on the floor behind it for months. The owner already watched a video about replacing the heating element.',
    'ap-oven': 'A freestanding electric range in a family kitchen, about eight years old. During preheat the top element glows red and the oven takes almost an hour to get hot. A cake last weekend came out burnt on top and raw at the bottom. The family ran the oven on self-clean for three hours the week before it started.',
    'ap-garage': 'A second refrigerator in an attached garage, used for drinks and extra groceries. It stands on the far wall, plugged into a power strip at the end of an orange cord from the outlet by the door. This summer the drinks are never quite cold, and the fridge labors and clicks off and on. The digital display on the door looks as normal as ever.',
    'ap-front': 'A front-loading washer in an upstairs laundry closet, five years old. Halfway through every cycle it stops with water still standing behind the glass and a drain error on the display. The drum still turns when the cycle starts. A repair shop has already given a quote over the phone, without a visit.',
    'ap-defrost': 'A kitchen fridge with the freezer on top, about fifteen years old. The fresh food side has been creeping warmer for a week, and the back wall of the freezer is white with frost. The owner pulled the kick plate off, found the timer, and turned its slot with a screwdriver until it clicked. The compressor went quiet, as it does in defrost, but nothing warmed up.',
    'ap-nuke': 'A countertop microwave in an office break room, used for lunches all day. It runs its full time with the light on and the plate turning, then the food comes out as cold as it went in. It hums while it runs, and the fan blows as usual. A shop across town took one listen and said the magnetron is gone.',
    'ap-dish': 'A built-in dishwasher in a condo kitchen, six years old. Last month a technician replaced its control board for slow washing, and it worked well for about three weeks. Now the wash sounds slow again and a film of food is left on the plates. The owner keeps the receipt for the board on the fridge door.',
    'ap-high': 'A kitchen in an older house, with a side-by-side fridge about seven years old. The compressor starts, runs for a few seconds, and clicks off, over and over. Last month a technician replaced the overload on the compressor, and the clicking stopped for two weeks. The owner has started keeping milk in a cooler on the porch.',
    'ap-lock': 'A front-loading washer in a family laundry room, run two or three times a day. In the spin, the drum speeds up, stops, and starts again over and over, and the towels come out soaked. The machine stands on a wood floor and shakes hard as it speeds up. The water pumps out fine, and the display counts down as normal.'
  };
  var MOVES = { 'ap-micro': 'free', 'ap-disposal': 'walk', 'ap-washer': 'twoneeds', 'ap-dryer': 'split', 'ap-oven': 'compare', 'ap-garage': 'hidden',
    'ap-defrost': 'flip', 'ap-front': 'ports', 'ap-nuke': 'guess', 'ap-dish': 'neighbor', 'ap-high': 'upstream', 'ap-lock': 'shape' };
  var GRADES = { 'ap-micro': 1, 'ap-disposal': 2, 'ap-washer': 2, 'ap-dryer': 2, 'ap-oven': 2, 'ap-garage': 3, 'ap-defrost': 3, 'ap-front': 3, 'ap-nuke': 3,
    'ap-dish': 4, 'ap-high': 4, 'ap-lock': 4 };
  // The work order: questions the owner can be asked, and what they answer.
  var QUESTIONS = {
    'ap-micro': [['What happened when it stopped?', 'It clicked loudly and went dark in the middle of reheating soup.'], ['How does the door close?', 'It needs a hard push to latch these days.']],
    'ap-disposal': [['What happened just before it stopped?', 'It groaned on a handful of fruit pits and went quiet.'], ['Does it hum when it is switched on?', 'No. Not a sound.']],
    'ap-washer': [['Does it make any noise after filling?', 'No hum, nothing. It just sits there.'], ['Has anything changed?', 'Nothing, except the kids drop the lid hard.']],
    'ap-dryer': [['How long has it been drying slowly?', 'For months it took two cycles. This week it stopped heating at all.'], ['When was the vent last cleaned?', 'I do not think it ever has been.']],
    'ap-oven': [['Did anything happen before it started?', 'We ran the self-clean for three hours the week before.'], ['Does the top element work on broil?', 'Yes. It glows bright red.']],
    'ap-garage': [['When did it start?', 'Some time this summer. I could not tell you the week.'], ['What is it plugged into?', 'A power strip, on a cord from the outlet by the door.']],
    'ap-front': [['Did you hear anything at the bottom?', 'There is no hum from the bottom at all.'], ['What did the shop say?', 'They said the error code means the board, and quoted four hundred dollars.']],
    'ap-defrost': [['How long has it been warm?', 'About a week, and it gets worse every day.'], ['What happened when you turned the timer?', 'It clicked, the compressor stopped, and nothing else changed.']],
    'ap-nuke': [['Did it make a new noise before it stopped heating?', 'A loud buzz for a second, one lunch last week.'], ['Does the plate still turn?', 'Yes, and the light comes on.']],
    'ap-dish': [['How long did the new board last?', 'About three weeks, then the washing went slow again.'], ['Does it finish the cycle?', 'Yes. It runs to the end every time.']],
    'ap-high': [['What else has changed in the house?', 'The kitchen lights look brighter than they used to, and two bulbs burned out this month.'], ['How long did the new overload help?', 'About two weeks.']],
    'ap-lock': [['Does it do it in the wash too?', 'Sometimes, but it is worst in the spin.'], ['Is there any sound when it stops?', 'A faint click, each time. I cannot tell where from.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'ap-micro': ['Why a microwave goes completely dark',
      'Every circuit in a microwave is fed through one line fuse inside the cabinet. When it opens, the display, the lamp and the oven all go dark together.\n\n' +
      'The toaster on the same outlet worked, which ruled out the breaker and the outlet without a test. A meter at the end of the cord showed power arriving, so only the fuse was left. A real technician unplugs the oven and checks the fuse with a meter.\n\n' +
      'A line fuse rarely opens on its own. A worn door safety switch can blow it, so a pro checks the door switches before closing up.'],
    'ap-disposal': ['How a disposal protects its motor',
      'A garbage disposal has an overload protector on the bottom of the unit, usually with a red reset button. When the motor jams or runs too long, it heats up, and the protector cuts the power before the motor burns out.\n\n' +
      'The dishwasher ruled out the breaker. Walking the meter from the switch found power going into the protector and none coming out: it had tripped when the pits jammed the plate. A real technician turns the switch off, frees the plate with the hex key that fits the socket under the unit, waits for it to cool, and presses reset.\n\n' +
      'Never put a hand in a disposal. Turn it off at the switch and use tongs or the hex key.'],
    'ap-washer': ['Why a washer waits for the lid',
      'Many top-loading washers will not wash or spin with the lid up. A small switch under the lid edge closes when a tab on the lid presses it, and the motor circuit runs through it. The motor needs power from the timer and that go-ahead together.\n\n' +
      'The washer filled, so the outlet, the cord and the timer were fine. The meter found power at the motor contact and nothing coming through the lid circuit with the lid down: the switch was not closing. Lid switches are among the most common washer repairs, often after years of slammed lids or a broken tab.\n\n' +
      'Never tape a lid switch closed or wire around it. It stops the drum before hands can reach it.'],
    'ap-dryer': ['The safety chain in a dryer heater',
      'An electric dryer heats through a chain of parts in a row. They are a cycling thermostat that holds the temperature, a high limit that opens if the air gets too hot, a thermal fuse, and the element. If any one of them stops passing power, the dryer tumbles cold.\n\n' +
      'The drum turned, so the power and the timer were fine. Testing the middle of the chain split it in half, and the thermal fuse was the broken link: once it blows, it stays blown. On some models it sits in the motor circuit instead, and then the drum will not turn at all. A real technician checks each part with a meter, with the dryer unplugged.\n\n' +
      'A thermal fuse blows because the dryer overheated. Clean the vent all the way outside, or the new fuse will blow too.'],
    'ap-oven': ['Bake and broil, side by side',
      'An electric oven has two elements, bake at the bottom and broil at the top. The control board switches each one through its own relay and its own wire. During preheat many ovens run both, then hold the heat with the bake element.\n\n' +
      'The broil side worked, so the breaker and the terminal block were fine, and only the bake side was left. The bake relay output read normal, and the meter found nothing at the element end of the bake wire: the wire had burned off at its terminal. The long heat of a self-clean is a common cause. A real technician checks the element and its terminals before ordering a new one.\n\n' +
      'Turn the breaker off before you pull a range out or open its back.'],
    'ap-garage': ['What a long cord does to a fridge',
      'A refrigerator compressor takes a big surge of power to start and a steady amount to run. A long or thin extension cord has enough resistance to drop the voltage under that load, so the compressor labors, runs hot and trips off. The electronic control has its own regulated supply, so its display looks normal the whole time.\n\n' +
      'The good display said nothing about the power before the board. The shop light ruled out the breaker, and the meter found the drop starting in the cord along the wall. The start relay and the compressor were only passing on what they got. Fridge makers say to plug straight into a wall outlet, with no extension cord or power strip. A real technician checks the voltage at the compressor while it starts.\n\n' +
      'Low voltage shortens a compressor\'s life. Move the fridge or have an outlet added near it.'],
    'ap-defrost': ['How a fridge defrosts itself',
      'A frost-free fridge melts the frost off its freezer coil a few times a day. A timer switches the power from the compressor to a heater under the coil, through a thermostat that stays closed only while the coil is cold. If any of the three quits, frost builds until it blocks the air, and the fresh food side warms first.\n\n' +
      'Turning the timer back to cooling started the compressor, which showed that power was reaching the timer. The defrost output of the timer was the first point without power, so its defrost contact was not closing. Mechanical timers wear out, and they are a cheap and common part. A real technician turns the timer into defrost and reads each part in turn.\n\n' +
      'Unplug the fridge before you reach behind the kick plate or the freezer panel.'],
    'ap-front': ['Read the board before you buy one',
      'A washer board reports a drain error when the water does not go down in time. The code says what went wrong, not which part caused it: the board, the wires to the pump, the pump itself, or a clog.\n\n' +
      'The drum turned and the tub filled, so the power and the main harness were fine. The pump relay output read normal, so the board was doing its job. Power went down the harness and through the plug, and the meter found it at the pump, yet no water moved: the pump motor had burned out. A real technician first cleans the pump filter behind the small door at the bottom front, where coins and socks collect, then checks the pump with a meter.\n\n' +
      'A new board would not have fixed it. Read the output of a board before you replace it.'],
    'ap-nuke': ['How a microwave makes its heat',
      'A microwave oven runs its light and turntable on house power. To cook, a relay switches on the high voltage section. A transformer steps the power up to about 2,000 volts, a diode and a capacitor double it, and the magnetron turns it into microwaves.\n\n' +
      'The turntable ruled out the outlet and the door switch. The meter found high voltage leaving the capacitor and arriving at the diode, and nothing leaving it toward the magnetron: the diode had failed. HV diodes fail more often than magnetrons, and they cost a small part of the price. A real technician never measures this section live: the oven is unplugged, the capacitor discharged, and the diode checked with a meter made for it.\n\n' +
      'The capacitor can hold a deadly charge long after the oven is unplugged. Leave this work to a trained technician.'],
    'ap-dish': ['A board that keeps dying',
      'Every load on a dishwasher control board draws its power through the board: the wash motor, the fill valve, the drain pump and the heater. If one of them draws far too much, it pulls the shared line down, and the parts on the board that carry it overheat and fail.\n\n' +
      'The washing was weak, and the line after the relay read low too, so the wash side was not to blame. The fill test ran as weakly as the wash. Running the drain test showed nothing at the drain, and the meter found the pump wire taking the line down. Its wires had rubbed thin against the frame and were leaking power to it through the damp under the tub, not enough to trip the breaker. It had killed the first board, and the new one was going the same way. A real technician tests the loads on a board before replacing it.\n\n' +
      'Wire a new board to a bad load and it will burn out too. Find what killed the old board first.'],
    'ap-high': ['When the house is the problem',
      'Power comes to a US house on two hot legs and a shared neutral. If the neutral connection in the panel or at the service loosens, the two legs stop sharing it evenly. One half of the house can then run well above 120 volts while the other sags.\n\n' +
      'The compressor overload was cutting out because the voltage reaching it was too high, and a new one did the same. With the door open the inside light runs too bright, and the meter found normal voltage at the service and too much after the neutral bar. A real appliance technician checks the outlet voltage first when parts keep failing, and calls an electrician when it is wrong.\n\n' +
      'A loose neutral can burn out electronics all over a house and can start a fire. Work in the panel is for a licensed electrician.'],
    'ap-lock': ['A lock that lets go',
      'A front-loading washer will not turn its drum until the door lock has latched and told the control it is safe. The lock has a small switch inside, and the drum side gets its power through it. When the contacts wear, they open for a moment under vibration, and the drum stops and starts again.\n\n' +
      'A quick meter reading showed normal voltage at every point, because the average was fine. Watching it over time showed dropouts starting at the lock output while the power going in was steady. A real technician watches the lock signal during a spin, and checks that the door latch lines up, before replacing the lock.\n\n' +
      'Never defeat a door lock. It keeps the door shut while the drum spins at full speed.']
  };
  function job(id, skin, says, rig, more) {
    rig.skin = skin; var j = { id: id, skin: skin, says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'appliance', area: 'Around the house', shop: 'appliance', title: 'Appliance repair', blurb: 'Washers, dryers, fridges, ovens, dishwashers and microwaves. Find the part that stopped before you order the expensive one. Unplug before you open anything: a microwave holds a deadly charge even unplugged.', jobs: [

    // 1. The toaster on the same outlet clears the breaker and the outlet.
    job('ap-micro', 'electric', [['Display', 'dark'], ['Oven lamp', 'dark'], ['Toaster', 'steady']], { title: 'Microwave went dark',
      story: 'The microwave shows nothing: the display is blank and the oven lamp stays off. The toaster on the same counter outlet works. Maybe the counter outlet quit.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 8', [0]), p('wire', 2, 1, 'Counter outlet', [1]), p('load', 3, 0, 'Toaster', [2]),
        p('wire', 3, 1, 'Cord', [2]), p('fuse', 4, 1, 'Line fuse', [4]), p('load', 5, 0, 'Display', [5]), p('load', 5, 2, 'Oven lamp', [5])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'Breaker 8 feeds the counter outlet, and the toaster and the microwave both plug into it. The microwave cord carries the power into the cabinet. Inside, all of it passes a small fuse on the way to the display, the lamp and the rest of the oven. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 8: protects the kitchen counter circuit.', 2: 'Counter outlet: the outlet the toaster and the microwave share.',
          3: 'Toaster: plugged into the counter outlet.', 4: 'Cord: the microwave cord and plug.', 5: 'Line fuse: a ceramic fuse inside the cabinet that every microwave circuit passes through.',
          6: 'Display: the clock and keypad display.', 7: 'Oven lamp: the lamp inside the oven.' },
        notes: ['Tip: look at the free readings first. A device that works rules out everything it shares with the ones that stopped.',
          'Symptom: the whole microwave dark, the toaster on the same outlet fine. Check from where the two part ways.'] } },
      { herring: 'Counter outlet' }),

    // 2. Walk from the wall switch to the motor; the dishwasher clears the breaker.
    job('ap-disposal', 'electric', [['Grinding', 'dark'], ['Dishwasher', 'steady']], { title: 'Disposal makes no sound',
      story: 'Flip the switch and there is no grinding, not even a hum. The dishwasher on the same breaker runs fine. I think the motor is burned out.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 10', [0]), p('load', 2, 0, 'Dishwasher', [1]), p('switch', 2, 1, 'Wall switch', [1], { on: 1 }),
        p('wire', 3, 1, 'Sink outlet', [3]), p('wire', 4, 1, 'Cord', [4]), p('fuse', 5, 1, 'Overload switch', [5]), p('wire', 6, 1, 'Motor', [6]), p('load', 7, 1, 'Grinding', [7])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'Breaker 10 feeds the dishwasher and the wall switch by the sink. The switch feeds an outlet under the sink, and the disposal plugs into it. Inside the disposal, a heat protector on the bottom of the unit passes power to the motor while it stays cool. The motor turns the grinding plate. Each device shows what reaches it.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 10: protects the sink circuit.', 2: 'Dishwasher: on the same breaker, wired before the switch.',
          3: 'Wall switch: the disposal switch by the faucet, on.', 4: 'Sink outlet: the switched outlet under the sink.', 5: 'Cord: the disposal cord and plug.',
          6: 'Overload switch: the heat protector on the bottom of the disposal.', 7: 'Motor: the disposal motor.', 8: 'Grinding: the grinding plate turning.' },
        notes: ['Tip: walk the path in the order the power travels. The trouble sits between the last point with power and the first point without.',
          'Symptom: the disposal silent, the dishwasher fine. Check from the wall switch to the motor.'] } },
      { herring: 'Motor' }),

    // 3. The motor needs the timer and the lid; the fill valve clears the timer.
    job('ap-washer', 'electric', [['Drum', 'dark'], ['Filling', 'steady']], { title: 'Washer fills, then sits',
      story: 'The washer is filling fine, but then the drum just sits there and never washes or spins. I bet the motor is shot.',
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('wire', 2, 0, 'Timer', [1]), p('wire', 3, 0, 'Fill valve', [2]), p('load', 4, 0, 'Filling', [3]),
        p('wire', 3, 1, 'Motor contact', [2]), p('switch', 2, 2, 'Lid switch', [1], { on: 1 }), p('wire', 3, 2, 'Lid wire', [6]), p('and', 4, 1, 'Motor', [5, 7]),
        p('load', 5, 1, 'Drum', [8])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The outlet feeds the washer through its cord. The timer runs the cycle: it opens the fill valve, then feeds the motor through its motor contact. The motor also needs a go-ahead from the lid circuit, which passes power only while the lid is down. The motor turns the drum only when both arrive.',
        modules: {},
        parts: { 0: 'Outlet: the laundry outlet.', 1: 'Cord: the washer cord and plug.', 2: 'Timer: the timer contacts that run the cycle.',
          3: 'Fill valve: lets water in while the timer calls for it.', 4: 'Filling: water coming into the tub.', 5: 'Motor contact: the timer contact that feeds the motor.',
          6: 'Lid switch: under the lid edge, closed while the lid is down.', 7: 'Lid wire: from the lid switch to the motor circuit.',
          8: 'Motor: runs only with power from the timer and the go-ahead from the lid.', 9: 'Drum: the agitator and the tub turning.' },
        notes: ['Tip: a part that needs two things stays still when either is missing. Check both of its inputs before you blame it.',
          'Symptom: fills but never moves. Causes: anything the filling does not share with the motor.'] } },
      { herring: 'Motor' }),

    // 4. A chain of heat parts in a row: split it.
    job('ap-dryer', 'electric', [['Heat', 'dark'], ['Drum', 'steady']], { title: 'Dryer turns but stays cold',
      story: 'The dryer runs and the drum turns, but there is no heat and the clothes come out damp. I think the element burned out.',
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('wire', 2, 1, 'Timer', [1]), p('wire', 3, 0, 'Motor wire', [2]), p('load', 4, 0, 'Drum', [3]),
        p('wire', 3, 1, 'Drum thermostat', [2]), p('fuse', 4, 1, 'High limit', [5]), p('fuse', 5, 1, 'Thermal fuse', [6]), p('wire', 6, 1, 'Element', [7]), p('load', 7, 1, 'Heat', [8])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'The outlet feeds the dryer through its cord, and the timer feeds both the drum motor and the heat circuit. The heat circuit is a chain of parts in a row behind the back panel. Power passes the cycling thermostat, the high limit and a one-time safety cutoff, then the element. The element heats only when every part in the chain passes power.',
        modules: {},
        parts: { 0: 'Outlet: the dryer outlet.', 1: 'Cord: the dryer cord and plug.', 2: 'Timer: runs the cycle and feeds the motor and the heat circuit.',
          3: 'Motor wire: timer to the drum motor.', 4: 'Drum: the drum turning.', 5: 'Drum thermostat: holds the drum air at the set heat by switching on and off.',
          6: 'High limit: opens if the air gets too hot, and closes again when it cools.', 7: 'Thermal fuse: the one-time cutoff, which opens for good if the heat ever runs away.',
          8: 'Element: the heating coil.', 9: 'Heat: the heat in the drum.' },
        notes: ['Tip: on a long chain with no readings along it, test near the middle. Each test rules out half of what is left.',
          'Symptom: the drum turns, no heat. Causes: anything in the heat chain.'] } },
      { herring: 'Element' }),

    // 5. The broil side works, so everything the two sides share is fine.
    job('ap-oven', 'electric', [['Bake heat', 'dark'], ['Broil heat', 'steady']], { title: 'Oven heats only on top',
      story: 'Preheat takes forever and cakes burn on top. There is broil heat from the top, but no bake heat from the bottom. The bake element must be done for.',
      parts: [p('supply', 0, 2, 'Panel'), p('fuse', 1, 2, 'Range breaker', [0]), p('wire', 2, 2, 'Terminal block', [1]), p('buffer', 3, 1, 'Bake relay', [2]), p('buffer', 3, 3, 'Broil relay', [2]),
        p('wire', 4, 1, 'Bake wire', [3]), p('wire', 4, 3, 'Broil wire', [4]), p('wire', 5, 1, 'Bake element', [5]), p('wire', 5, 3, 'Broil element', [6]),
        p('load', 6, 1, 'Bake heat', [7]), p('load', 6, 3, 'Broil heat', [8])],
      modules: [{ id: 'board', name: 'Control board', line: 'The oven control behind the back panel, with the bake and broil relays. Its outputs can be checked without opening it.', parts: [3, 4] }],
      fault: [5, 'dead'],
      manual: {
        system: 'The range breaker feeds the terminal block behind the range. On the control board, a bake relay and a broil relay each switch power to their own element, through its own wire. During preheat the board runs both elements together. Each heat shows what its element gives.',
        modules: { board: 'Control board: the bake and broil relays. Their outputs can be checked from outside; open it to reach the relays.' },
        parts: { 0: 'Panel: the house supply.', 1: 'Range breaker: the double breaker for the range.', 2: 'Terminal block: the screw terminals where the cord meets the range.',
          3: 'Bake relay: switches power to the bake side.', 4: 'Broil relay: switches power to the broil side.',
          5: 'Bake wire: the wire from the board to the bake element.', 6: 'Broil wire: the wire from the board to the broil element.',
          7: 'Bake element: the bottom element, under the oven floor.', 8: 'Broil element: the top element.', 9: 'Bake heat: the heat from the bottom.', 10: 'Broil heat: the heat from the top.' },
        notes: ['Tip: when one of two matching paths works, everything they share is fine. Look only at what the one that stopped has to itself.',
          'Symptom: top heat fine, bottom cold. Causes: anything on the bake side, from its relay to its heat.'] } },
      { herring: 'Bake element', decoy: 'board' }),

    // 6. The board supply lifts the display to normal, so the display clears nothing before it.
    job('ap-garage', 'electric', [['Cooling', 'dim'], ['Display', 'steady'], ['Shop light', 'steady']], { title: 'Garage fridge runs warm',
      story: 'The garage fridge runs warm: the cooling is poor and it sounds like it is struggling. The display looks normal and the shop light is fine. I think the compressor is on its way out.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 3', [0]), p('load', 2, 0, 'Shop light', [1]), p('wire', 2, 1, 'Garage outlet', [1]), p('wire', 3, 1, 'Extension cord', [3]),
        p('wire', 4, 1, 'Power strip', [4]), p('regulator', 5, 0, 'Board supply', [5]), p('load', 6, 0, 'Display', [6]),
        p('wire', 5, 2, 'Start relay', [5]), p('wire', 6, 2, 'Compressor', [8]), p('load', 7, 2, 'Cooling', [9])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'Breaker 3 feeds the shop light and the garage outlet. A cord from the outlet runs along the wall to a power strip, and the fridge plugs into the strip. Inside the fridge, a small power supply on the control board brings even low power up to normal for the display. The start relay passes the feed on to the compressor, and the cooling shows what the compressor gets.',
        modules: {},
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 3: protects the garage circuit.', 2: 'Shop light: on the same breaker.', 3: 'Garage outlet: the outlet by the door.',
          4: 'Extension cord: the orange cord along the wall.', 5: 'Power strip: the strip at the end of the cord, where the fridge plugs in.',
          6: 'Board supply: brings even low power up to normal for the display.', 7: 'Display: the temperature display on the door.',
          8: 'Start relay: on the side of the compressor; it passes the feed to the compressor windings.', 9: 'Compressor: the compressor at the back.', 10: 'Cooling: the cold the compressor makes.' },
        notes: ['Tip: a regulator makes everything after it look normal. A good display says nothing about the feed before it.',
          'Symptom: poor cooling with a normal display. Causes: anything from the garage outlet to the compressor.'] } },
      { herring: 'Compressor' }),

    // 7. Turn the timer back to cooling: if the compressor runs, the feed into the timer is fine.
    job('ap-defrost', 'electric', [['Defrost heat', 'dark'], ['Compressor', 'dark'], ['Fridge light', 'steady']], { title: 'Frosted freezer coil',
      story: 'The freezer coil is a block of ice. I turned the timer by hand: the fridge light is on and the compressor stopped, but there is no defrost heat. The defrost heater under the coil must be gone.',
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('switch', 2, 0, 'Door switch', [1], { on: 1 }), p('load', 3, 0, 'Fridge light', [2]),
        p('wire', 2, 2, 'Timer feed', [1]), p('switch', 3, 1, 'Cool contact', [4], { on: 0 }), p('wire', 4, 1, 'Compressor wire', [5]), p('load', 5, 1, 'Compressor', [6]),
        p('switch', 3, 3, 'Defrost contact', [4], { on: 1 }), p('wire', 4, 3, 'Coil thermostat', [8]), p('wire', 5, 3, 'Defrost heater', [9]), p('load', 6, 3, 'Defrost heat', [10])],
      modules: [{ id: 'timer', name: 'Defrost timer', line: 'The timer behind the kick plate. Its contacts can be turned with a screwdriver, and its outputs read from outside.', parts: [4, 5, 8] }],
      fault: [8, 'dead'],
      manual: {
        system: 'The outlet feeds the fridge through its cord, and the door switch runs the fridge light. The defrost timer has two contacts fed from one point. In cooling it feeds the compressor, and in defrost it feeds the defrost circuit instead. The defrost circuit runs through a thermostat clipped to the coil, which passes power while the coil is cold, to the heater under the coil.',
        modules: { timer: 'Defrost timer: the feed into the timer and its cool and defrost contacts. Open it to reach the feed inside.' },
        parts: { 0: 'Outlet: the kitchen outlet.', 1: 'Cord: the fridge cord and plug.', 2: 'Door switch: turns the light on with the door open.', 3: 'Fridge light: the light inside.',
          4: 'Timer feed: power into the timer and its motor.', 5: 'Cool contact: feeds the compressor during cooling. Open now, in defrost.', 6: 'Compressor wire: timer to the compressor.',
          7: 'Compressor: runs the cooling.', 8: 'Defrost contact: feeds the defrost circuit during defrost. Turned on now.',
          9: 'Coil thermostat: clipped to the coil, closed while the coil is cold.', 10: 'Defrost heater: the heater under the freezer coil.', 11: 'Defrost heat: heat at the coil.' },
        notes: ['Tip: change one thing and watch what follows. Turning the timer back to cooling tells you about everything the two sides share.',
          'Symptom: in defrost, no heat at the coil. Causes: the timer, the thermostat on the coil, or the heater.'] } },
      { herring: 'Defrost heater' }),

    // 8. Read the board's pump output before buying the board.
    job('ap-front', 'electric', [['Draining', 'dark'], ['Drum', 'steady'], ['Filling', 'steady']], { title: 'Front loader holds water',
      story: 'The filling is fine and the drum tumbles the clothes, but there is no draining: the water stays in, and it stops with an error. A shop quoted me a new control board.',
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('wire', 2, 1, 'Main harness', [1]), p('buffer', 3, 0, 'Motor relay', [2]), p('wire', 4, 0, 'Motor', [3]),
        p('load', 5, 0, 'Drum', [4]), p('buffer', 3, 3, 'Pump relay', [2]), p('wire', 4, 3, 'Pump harness', [6], { b: 1 }), p('wire', 6, 3, 'Drain pump', [13]), p('load', 7, 3, 'Draining', [8]),
        p('buffer', 3, 1, 'Fill relay', [2]), p('wire', 4, 1, 'Fill valve', [10]), p('load', 5, 1, 'Filling', [11]), p('wire', 5, 3, 'Pump plug', [7])],
      modules: [{ id: 'board', name: 'Control board', line: 'The washer control behind the top panel, with the motor, fill and pump relays. Its outputs can be checked without opening it.', parts: [3, 6, 10] }],
      fault: [8, 'dead'],
      manual: {
        system: 'The outlet feeds the washer, and the main harness carries power to the control board. The board has a motor relay for the drum motor, a fill relay for the water valve and a pump relay for the pump. A harness runs from the pump relay down to a plug on the pump at the bottom front of the cabinet. Each device shows what reaches it.',
        modules: { board: 'Control board: the motor relay, the fill relay and the pump relay. Their outputs can be checked from outside; open it to reach the relays.' },
        parts: { 0: 'Outlet: the laundry outlet.', 1: 'Cord: the washer cord and plug.', 2: 'Main harness: the wiring from the cord to the control board.', 3: 'Motor relay: switches the drum motor.',
          4: 'Motor: the drum motor.', 5: 'Drum: the drum turning.', 6: 'Pump relay: switches the pump.',
          7: 'Pump harness: the wires down to the pump. Behind the front panel: testing it costs one extra test.', 8: 'Drain pump: pumps the water out to the standpipe.', 9: 'Draining: water going out.',
          10: 'Fill relay: switches the fill valve.', 11: 'Fill valve: lets water in while its relay is on.', 12: 'Filling: water coming in.', 13: 'Pump plug: the connector where the harness meets the pump.' },
        notes: ['Tip: read the box before you open or swap it. If its output is good, the box is good.',
          'Symptom: fills and tumbles but the water stays in. Causes: anything from the pump relay to the water going out.'] } },
      { herring: 'Control board', decoy: 'board' }),

    // 9. The other shop blames the magnetron: test the guess like any other idea.
    job('ap-nuke', 'electric', [['Heating', 'dark'], ['Turntable', 'steady']], { title: 'Microwave runs, food stays cold',
      story: 'The microwave hums, the light comes on and the turntable turns, but there is no heating at all. Another shop said the magnetron is gone.',
      parts: [p('supply', 0, 1, 'Outlet'), p('switch', 1, 1, 'Door switch', [0], { on: 1 }), p('load', 2, 0, 'Turntable', [1]),
        p('buffer', 2, 1, 'Cook relay', [1]), p('wire', 3, 1, 'HV transformer', [3], { b: 1 }), p('wire', 4, 1, 'HV capacitor', [4], { b: 1 }), p('wire', 5, 1, 'HV diode', [5], { b: 1 }),
        p('wire', 6, 1, 'Magnetron', [6], { b: 1 }), p('load', 7, 1, 'Heating', [7])],
      modules: [], fault: [6, 'dead'],
      manual: {
        system: 'The outlet feeds the microwave through the door switch. The turntable runs whenever the oven runs. The cook relay feeds the high voltage section: the transformer steps the power up, the diode and the capacitor double it, and the magnetron turns it into microwaves. Every part of the high voltage section sits behind a cover and has to be discharged first.',
        modules: {},
        parts: { 0: 'Outlet: the break room outlet.', 1: 'Door switch: closed with the door shut.', 2: 'Turntable: the plate turning.',
          3: 'Cook relay: switches on the high voltage section when cooking starts.', 4: 'HV transformer: steps the power up. Behind a discharge cover: testing it costs one extra test.',
          5: 'HV capacitor: with the diode, doubles the transformer output. Behind a discharge cover: testing it costs one extra test.',
          6: 'HV diode: with the capacitor, doubles the transformer output for the magnetron. Behind a discharge cover: testing it costs one extra test.',
          7: 'Magnetron: turns the high voltage into microwaves. Behind a discharge cover: testing it costs one extra test.', 8: 'Heating: the heat in the food.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Check what it would show before you buy the part.',
          'Symptom: it runs and turns, no heat. Causes: anything from the cook relay to the magnetron.'] } },
      { herring: 'Magnetron' }),

    // 10. The new board went the same way: something on the relay line drags it down. Swapping the board is a comeback.
    job('ap-dish', 'electric', [['Washing', 'dim'], ['Display', 'steady']], { title: 'Dishwasher washes slow again',
      story: 'The washing sounds slow and the dishes come out dirty, though the display looks normal. We had a new control board put in last month for the same thing.',
      parts: [p('supply', 0, 1, 'Panel'), p('fuse', 1, 1, 'Breaker 12', [0]), p('wire', 2, 1, 'Junction box', [1]), p('switch', 3, 1, 'Door latch', [2], { on: 1 }),
        p('regulator', 4, 0, 'Board supply', [3]), p('load', 5, 0, 'Display', [4]), p('buffer', 4, 2, 'Main relay', [3]), p('wire', 5, 1, 'Wash wire', [6]),
        p('wire', 6, 1, 'Wash motor', [7]), p('load', 7, 1, 'Washing', [8]), p('wire', 5, 3, 'Pump wire', [6], { b: 1 }), p('switch', 6, 3, 'Drain test', [10], { on: 0 }),
        p('load', 7, 3, 'Draining', [11]), p('wire', 5, 4, 'Heater wire', [6], { b: 1 }), p('switch', 6, 4, 'Heat test', [13], { on: 0 }), p('load', 7, 4, 'Drying', [14]),
        p('wire', 5, 2, 'Fill wire', [6], { b: 1 }), p('switch', 6, 2, 'Fill test', [16], { on: 0 }), p('load', 7, 2, 'Filling', [17])],
      modules: [{ id: 'board', name: 'Control board', line: 'The dishwasher control in the door, with its supply and the main relay. Its outputs can be checked without opening it.', parts: [4, 6] }],
      fault: [10, 'short'], kills: [{ m: 0 }],
      manual: {
        system: 'Breaker 12 feeds the dishwasher through the junction box and the door latch. On the control board, a small supply brings even low power up to normal for the display. The main relay on the board powers the wash motor, the fill valve, the drain pump and the heater. The service test can run the fill, the drain and the heat one at a time. Each device shows what reaches it.',
        modules: { board: 'Control board: the display supply and the main relay. Their outputs can be checked from outside; open it to reach them.' },
        parts: { 0: 'Panel: the house supply.', 1: 'Breaker 12: protects the dishwasher circuit.', 2: 'Junction box: where the house cable meets the dishwasher, behind the kick plate.',
          3: 'Door latch: closed with the door shut.', 4: 'Board supply: brings even low power up to normal for the display.', 5: 'Display: the buttons and lights on the door.',
          6: 'Main relay: brings its feed up to normal level for the wash motor, the fill valve, the pump and the heater.', 7: 'Wash wire: main relay to the wash motor.', 8: 'Wash motor: drives the spray arms.',
          9: 'Washing: the spray inside the tub.', 10: 'Pump wire: main relay to the drain pump, under the tub. Buried: testing it costs one extra test.',
          11: 'Drain test: runs the drain pump in the service test, off now.', 12: 'Draining: water going out.',
          13: 'Heater wire: main relay to the heater, under the tub. Buried: testing it costs one extra test.', 14: 'Heat test: runs the heater in the service test, off now.',
          15: 'Drying: heat from the heater.', 16: 'Fill wire: main relay to the fill valve, under the tub. Buried: testing it costs one extra test.',
          17: 'Fill test: opens the fill valve in the service test, off now.', 18: 'Filling: water coming in.' },
        notes: ['Tip: when a new part goes the same way as the old one, it may not be the cause. Look at everything else on the line it feeds.',
          'Symptom: the washing weak with a new board. Causes: the main relay, the wash side, or anything else on the relay line.'] } },
      { herring: 'Control board', decoy: 'board' }),

    // 11. The new overload cuts out again: the voltage reaching it comes from the house. Replacing the overload is a comeback.
    job('ap-high', 'electric', [['Cooling', 'flickering'], ['Display', 'steady']], { title: 'Fridge keeps clicking off',
      story: 'The fridge compressor clicks on and off all day, so the cooling comes and goes. The display looks normal. A tech put in a new overload switch last month and it is doing it again.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Service'), p('wire', 1, 1, 'Neutral bar', [0], { b: 1 }), p('wire', 2, 1, 'Kitchen run', [1], { b: 1 }), p('wire', 3, 1, 'Outlet', [2]),
        p('wire', 4, 1, 'Fridge cord', [3]), p('regulator', 5, 0, 'Board supply', [4]), p('load', 6, 0, 'Display', [5]), p('switch', 5, 1, 'Door switch', [4], { on: 0 }),
        p('load', 6, 1, 'Inside light', [7]), p('limit', 5, 2, 'Overload switch', [4]), p('wire', 6, 2, 'Compressor', [9]), p('load', 7, 2, 'Cooling', [10])],
      modules: [], fault: [1, 'high'], kills: [{ p: 9 }],
      manual: {
        system: 'The service feeds the house panel, and the kitchen run carries one circuit from the panel to the fridge outlet. Inside the fridge, a small supply on the board brings even low power up to normal for the display. The door switch runs the inside light while the door is open. An overload on the compressor passes power while the voltage is at or below normal, and cuts out and resets above it.',
        modules: {},
        parts: { 0: 'Service: the power company supply.', 1: 'Neutral bar: where the neutral wires land in the panel. Inside the panel: testing it costs one extra test.',
          2: 'Kitchen run: the circuit from the panel to the kitchen. In the wall: testing it costs one extra test.', 3: 'Outlet: the outlet behind the fridge.', 4: 'Fridge cord: the fridge cord and plug.',
          5: 'Board supply: brings even low power up to normal for the display.', 6: 'Display: the temperature display on the door.',
          7: 'Door switch: turns the light on with the door open. The door is shut now.', 8: 'Inside light: the light in the fresh food side.',
          9: 'Overload switch: on the compressor, set to cut out above normal level. Installed last month.', 10: 'Compressor: the compressor motor.', 11: 'Cooling: cold air from the vents.' },
        notes: ['Tip: when a new part fails the same way as the old one, it may be doing its job. Find what is pushing it past its setting.',
          'Symptom: an overload that keeps cutting out. Causes: its own setting, or too much reaching it.'] } },
      { herring: 'Overload switch' }),

    // 12. The level is right everywhere; only watching it says where the dropouts start.
    job('ap-lock', 'electric', [['Drum', 'flickering'], ['Draining', 'steady'], ['Display', 'steady']], { title: 'Washer stops and starts',
      story: 'In the spin the drum keeps stopping and starting, and the clothes come out soaked. Draining works and the display is fine. I think the motor is wearing out.',
      parts: [p('supply', 0, 1, 'Outlet'), p('wire', 1, 1, 'Cord', [0]), p('regulator', 2, 0, 'Board supply', [1]), p('load', 3, 0, 'Display', [2]), p('switch', 2, 1, 'Door lock', [1], { on: 1 }),
        p('wire', 3, 1, 'Lock harness', [4]), p('buffer', 4, 1, 'Motor control', [5]), p('wire', 5, 1, 'Motor harness', [6]), p('wire', 6, 1, 'Motor', [7]), p('load', 7, 1, 'Drum', [8]),
        p('wire', 2, 2, 'Pump wire', [1]), p('load', 3, 2, 'Draining', [10])],
      modules: [{ id: 'mcu', name: 'Motor control box', line: 'The box under the tub that holds the motor control. Its output can be checked without opening it.', parts: [6] }],
      fault: [4, 'gappy'],
      manual: {
        system: 'The outlet feeds the washer through its cord. A small supply on the main board runs the display, and the pump runs straight from the cord. The drum side runs through the lock on the door, which passes power only while it is locked, then through the motor control to the motor. The motor control brings its feed up to a normal level for the motor.',
        modules: { mcu: 'Motor control box: holds the board that runs the motor. Its output can be checked from outside; open it to reach the board.' },
        parts: { 0: 'Outlet: the laundry outlet.', 1: 'Cord: the washer cord and plug.', 2: 'Board supply: runs the display at normal brightness, even on low power.', 3: 'Display: the buttons and countdown.',
          4: 'Door lock: locks the door for the cycle and passes power to the drum side while locked.', 5: 'Lock harness: door lock to the motor control.',
          6: 'Motor control: the board that runs the motor. It brings its feed up to normal level for the motor.', 7: 'Motor harness: motor control to the motor.', 8: 'Motor: the drum motor.', 9: 'Drum: the drum turning.',
          10: 'Pump wire: cord to the drain pump.', 11: 'Draining: water going out.' },
        notes: ['Tip: when the level is right and it still stops and starts, a quick reading says nothing. Watch the power over time, point by point.',
          'Symptom: the drum stops and starts, the pump and the display fine. Causes: anything on the drum side.'] } },
      { herring: 'Motor', decoy: 'mcu' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
