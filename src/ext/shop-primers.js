/* shop-primers: Shop basics (#primers), on Learn. How each shop's systems work, in five short cards a shop:
     How it works      what flows through the system, from where to where
     The parts         the main parts and what each one does
     How it goes wrong the kinds of fault this shop meets most
     Where to start    how a technician in this shop narrows it down
     Rules of thumb    three short rules
   They are principles that hold in every job of the shop. None names the answer to a job: what a reading ought to be
   stays in each job's manual. The shop is picked from a list (it grows with the shops), opening on the player's own
   shop; each shop page links here (src/ext/shell.js). The picked shop lives in app.primerShop for the session.
   A shop with no entry here shows the general primer (PRIMER_ANY). Loaded after shell.js (SHELL_SHOPS). */
var PRIMER_KEYS = [['flow', 'How it works'], ['parts', 'The parts'], ['fails', 'How it goes wrong'], ['find', 'Where to start'], ['rules', 'Rules of thumb']];
// Each shop: { flow: text, parts: [[part, what it does]], fails: text, find: text, rules: [rule] }.
var PRIMERS = {
  auto: {
    flow: 'A car runs on three supplies: twelve volts from the battery, fuel and air, and a spark at the right moment. The battery feeds everything through fuses. Once the engine runs, the alternator takes over and charges the battery. Sensors report to the engine computer, and the computer drives the injectors, coils and fans.',
    parts: [['Battery', 'Stores power for starting and for anything left on with the engine off.'], ['Alternator', 'Makes power while the engine runs. A belt turns it.'],
      ['Fuses and relays', 'A fuse protects a wire. A relay lets a small switch run a big load.'], ['Grounds', 'The way back, through the body and the engine. A bad ground looks like a bad part.'],
      ['Sensors and computer', 'Sensors measure, the computer decides. A wrong reading, a wrong decision.']],
    fails: 'Most car faults are a supply that never arrives: a blown fuse, a corroded connector, a loose ground, a tired battery. Next come parts that wear: brushes, bearings, belts. Then sensors that read wrong, which make a good computer do the wrong thing. A part that dies twice is often the victim of something before it.',
    find: 'Start with what the car shows you for free: the dash lamps, the gauges, whether it cranks. Check the supply before the part: is the battery healthy, is the fuse whole, is there a ground? Then follow the path from the fuse to the load and find where the reading stops being right.',
    rules: ['A warning lamp names a system, not a part.', 'Test a wire with the load working: volts with nothing connected prove little.', 'Ask what changed: a new battery, a jump start, a car wash.']
  },
  plumbing: {
    flow: 'Clean water arrives under pressure from the main, through a meter and a shutoff, and branches to every fixture. Some of it passes through the water heater first. Waste water leaves by gravity, not pressure: it falls through traps to the drains and the stack, and vents on the roof let air in behind it so it flows.',
    parts: [['Main shutoff', 'Stops all the water to the house. Know where it is before you start.'], ['Supply valves', 'Carry the pressure. A half-closed valve starves everything past it.'],
      ['Water heater', 'A tank or a tankless unit, with a burner or an element and a thermostat.'], ['Traps', 'The U-bends. They hold water to keep sewer gas out.'],
      ['Vents', 'Let air in behind draining water. A blocked vent makes drains slow and gurgle.']],
    fails: 'On the supply side: leaks, low pressure from a clogged aerator, a failing regulator or a valve left partly shut, and no hot water from the heater. On the drain side: clogs, which back up at the fixtures above them, and blocked vents, which make drains slow and noisy. A leak shows where the water collects, not where it starts.',
    find: 'Ask: one fixture or the whole house? Hot, cold or both? One fixture points at that fixture; all of them point back to the main, the regulator or the heater. For drains, find which fixtures back up and which drain fine: the clog sits past every one that backs up and before every one that drains.',
    rules: ['Water runs downhill: a stain is often below and away from the leak.', 'Low pressure on hot only points at the heater side.', 'Shut the water off before you open anything.']
  },
  electrical: {
    flow: 'Power comes in from the utility, through the meter to the main panel. Each breaker feeds one circuit: a run of cable to outlets, switches and lights, and back on the neutral. Current has to make the whole loop. Break it anywhere and everything past the break goes dead.',
    parts: [['Breaker', 'Trips on too much current and cuts its circuit.'], ['GFCI and AFCI', 'Trip on leaking current or on arcing. One GFCI outlet can protect the outlets after it.'],
      ['Switch', 'Breaks the hot wire to a light or an outlet.'], ['Neutral', 'The way back. A loose neutral makes lights dim, brighten or act strangely.'],
      ['Connections', 'Where wires join: in boxes and on the backs of outlets. The usual weak spot.']],
    fails: 'Dead circuits from a tripped breaker or GFCI, often one in another room. Loose connections, mostly at push-in outlets, which go dead, run warm or flicker. A loose neutral, which makes some lights dim and others bright when a big load starts. Worn switches. Real shorts, which trip the breaker again at once.',
    find: 'Map what is dead and what still works. Outlets on one circuit are wired in a chain, so the break sits between the last one that works and the first one that does not. Check the panel and every GFCI before you open a box. A tester at the outlet shows whether hot and neutral both arrive.',
    rules: ['A breaker that trips again at once has a short behind it: stop resetting it.', 'Dim and bright together points at a neutral, not a bulb.', 'Turn the power off and test before you touch a wire. Panel work is for a licensed electrician.']
  },
  cooking: {
    flow: 'A dish is a chain: ingredients, heat, time and seasoning, all leading to what lands on the plate. Heat moves from the burner to the pan to the food, and from the outside of the food in. Each step depends on the one before: a sauce cannot thicken if it never reached a simmer.',
    parts: [['Heat', 'How hot the pan or the oven really is, not where the knob points.'], ['Time', 'Long enough for heat to reach the middle, and not so long it dries out.'],
      ['Water', 'Steam stops browning. Too much dilutes; too little burns.'], ['Fat', 'Carries heat and flavor. Too cold, and food soaks it up.'],
      ['Salt and acid', 'Bring flavor out. A flat dish usually lacks one of them.']],
    fails: 'Heat too high: burnt outside, raw inside. Heat too low or a crowded pan: grey and steamed, not browned. Wrong timing: mushy pasta, hard rice. Too much liquid or too little. Too little seasoning, which tastes flat. A recipe that has worked for years usually fails because one ingredient or one step changed.',
    find: 'Work back from the plate. What is wrong: color, texture, flavor or doneness? Each points at a step: color at heat, texture at time or water, flavor at seasoning. Then ask what was different this time: a new pan, another brand, a different stove.',
    rules: ['Most trouble starts with a pan that was not hot yet.', 'Taste as you go, and salt a reduced sauce late.', 'Crowding a pan turns a sear into a steam.']
  },
  hvac: {
    flow: 'A thermostat calls for heat or cooling on a thin low-voltage wire. The call reaches the control board, which starts things in order. A furnace runs the inducer, proves the draft, heats the igniter, opens the gas and proves the flame. An air conditioner closes the outdoor contactor to run the compressor and fan. The blower moves the air to every room.',
    parts: [['Thermostat and 24 V', 'The calls, on thin wires from a small transformer.'], ['Safeties', 'Door, limit, rollout, pressure and float switches. Each one opens to stop the system.'],
      ['Blower and filter', 'All the air passes through them.'], ['Capacitor and contactor', 'Start and run the outdoor motors.'],
      ['Refrigerant circuit', 'Carries heat from inside the house to outside, or back.']],
    fails: 'Many no-heat and no-cooling calls are a safety switch doing its job: a plugged filter trips the limit, a full drain pan opens the float switch. Next come the starting parts: capacitors and contactors. Then sensors, like a dirty flame sensor that lets the burner light and then shuts it off. Fix the cause, not only the safety.',
    find: 'Watch one whole cycle and see where the sequence stops. Each step proves the one before it, so the last thing that happened points at what should have come next. Check 24 V at the board and through each switch in the chain, and ask what changed: a new filter, an add-on, a moved thermostat.',
    rules: ['A tripped safety is a symptom: find out why it tripped.', 'Airflow first: filter, return and blower before refrigerant.', 'Gas, refrigerant and line voltage are for a licensed technician.']
  },
  appliance: {
    flow: 'An appliance runs a program. The control board steps through fill, heat, wash, drain and spin, or cool and defrost, and at each step switches a valve, a heater or a motor. Before each step it checks a switch or a sensor: the door is shut, the water reached its level, the heater got hot. A check that never comes stops the program.',
    parts: [['Control board', 'Runs the steps and reads the sensors.'], ['Door and lid switches', 'The program will not start without them.'],
      ['Valves and pumps', 'Water in, water out.'], ['Heater and its sensor', 'The heat, and the check that it got there.'],
      ['Motor, belt and coupler', 'Turn the drum, the arm or the fan.']],
    fails: 'Most faults stop the program at one step: no fill, no drain, no heat, no spin. That points at the part for that step or at the check that guards it. Filters and hoses clog, door switches wear, heating elements open, belts slip. An error code points at the step that failed, not always at the part.',
    find: 'Find the step where the program stops. Run the test cycle if the machine has one. Then check the check: does the door switch close, does the level sensor see water, does the heater warm? Look at filters and hoses early: they are cheap and common.',
    rules: ['An error code names a symptom: look up what it means.', 'A machine that does nothing at all: power and the door switch first.', 'Unplug it before a panel comes off.']
  },
  baking: {
    flow: 'Baking is chemistry on a schedule. Flour, water, fat, sugar and a leavener are mixed, rested and heated. Yeast or baking powder makes gas, gluten or egg traps it, and the oven sets the structure before the gas escapes. Every stage depends on the one before, and nothing can be fixed once it is in the oven.',
    parts: [['Flour', 'Gives structure through gluten. More mixing makes it tougher.'], ['Leavener', 'Yeast needs time and warmth. Baking powder and soda need to be fresh.'],
      ['Fat', 'Makes it tender, and flaky when kept cold.'], ['Sugar and eggs', 'Sweeten, brown and help it set.'],
      ['Oven', 'Its real temperature, which often differs from the dial.']],
    fails: 'Flat or dense: tired yeast, old powder, a dough proofed too short or too long. Sunk in the middle: too much leavener, an underbaked center, a door opened early. Tough: too much mixing. Pale or burnt: the oven runs off its dial or the rack is wrong. Scooped flour packs in too much.',
    find: 'Read the crumb and the crust. The crumb tells you about rise and mixing; the crust tells you about the oven. Then go through what changed: a new flour, an older tin of powder, a warmer kitchen, a new oven. An oven thermometer settles the oven question in minutes.',
    rules: ['Weigh, do not scoop.', 'Check the date on the leavener.', 'Keep the oven door shut through the first part of the bake.']
  },
  computers: {
    flow: 'A request travels in steps: your device, its Wi-Fi or cable, the router, the modem, the provider, and the far end. Each step needs the one before it. On a PC, power goes from the supply to the board, which checks its memory and finds a drive to start from before the system loads.',
    parts: [['Modem', 'Links the home to the provider.'], ['Router and Wi-Fi', 'Hand out addresses and carry the traffic inside the house.'],
      ['DNS', 'Turns names into addresses. When it fails, sites fail by name but not by number.'], ['Power supply and board', 'A PC that shows nothing at all starts here.'],
      ['Drive and boot order', 'Where the system loads from.']],
    fails: 'One device or all of them? A single device points at its own settings, its Wi-Fi or its driver. All of them points at the router, the modem or the provider. On a PC there are stages: no power, no picture, or stuck before the system loads. Each stage has its own suspects.',
    find: 'Work from the bottom up: link lights, then an address, then the router, then the outside by number, then by name. Change one thing at a time: another cable, another device, another port. A restart fixes a lot, but write down what changed so it does not come back.',
    rules: ['Link lights first: no light, no network.', 'A name fails but a number works: suspect DNS.', 'Change one thing at a time.']
  },
  clinical: {
    flow: 'These are made-up patients for practice, not medical advice. The body is drawn as a chain of systems: air in through the lungs, oxygen carried by the blood, pumped by the heart, used by the organs, and waste cleared by the kidneys. A problem early in the chain shows up in everything after it.',
    parts: [['Vital signs', 'Pulse, breathing, blood pressure, temperature, oxygen. Free, and the first look.'], ['Signs', 'What you see and are told: color, sweat, confusion, thirst.'],
      ['Lab tests', 'What the blood and urine hold. Each one costs a test.'], ['Monitors and exams', 'A trace over time shows a pattern, not only a level.'],
      ['Body systems', 'Each one takes what the one before gives, and passes its work on.']],
    fails: 'A system can fail to get what it needs (too little oxygen, too little fluid), fail to do its own job (a weak pump), or be pushed by something else (an infection, a drug). Many signs are the body making up for a loss: a fast pulse can be the heart covering for lost fluid, not a heart problem.',
    find: 'Read every vital sign before you order a test. Ask which system could explain all of them together. Then order the test that splits the possible causes best, not the one that confirms a favorite. A sign that does not fit your story is the most useful one you have.',
    rules: ['A fast, weak pulse points before the heart as often as at it.', 'One story should explain every sign.', 'Practice only: real symptoms need a real clinician.']
  },
  money: {
    flow: 'Money moves along a path: earned, deposited, held, then paid out by card, transfer, autopay or check. Each step has its own timing and its own record. Paperwork works the same way: a form moves from desk to desk, and each desk checks it and passes it on. The jobs trace where money went; they are not financial advice.',
    parts: [['Account', 'Holds the balance. What is available can differ from what has posted.'], ['Hold', 'Money set aside for a payment that has not settled yet.'],
      ['Autopay and bill pay', 'Two ways to pay the same bill, and easy to set up both.'], ['Statement and due date', 'What you owe and when. A grace period usually depends on paying in full.'],
      ['Desk', 'One step of a form. A missing field stops it there.']],
    fails: 'Paid twice, from two systems set up for the same bill. Held, not spent, so the balance looks short. Interest charged because a grace period was lost. A transfer sent to an old account. A form that stalled at one desk for a missing signature or a wrong date.',
    find: 'Follow the money in order: where it started, each step, where it landed. Compare the dates on every record. The first step where the record differs from what should have happened is where to look. Ask what changed: a new account, a moved bill, a new card.',
    rules: ['Pending is not posted.', 'Two ways to pay one bill means two payments.', 'Read the date on every record, not only the amount.']
  },
  grammar: {
    flow: 'A sentence carries one meaning from start to end. Each word group passes its sense on to the next: the subject says who, the verb says what happens, and describing words attach to whatever sits next to them. Some pairs must agree, like a subject and its verb, or a pronoun and the noun it stands for.',
    parts: [['Subject and verb', 'Must agree: one with one, many with many.'], ['Pronoun', 'Points back to a noun. It must be clear which one.'],
      ['Describing phrase', 'Describes the nearest thing it can. Put in the wrong place, it describes the wrong thing.'], ['Tense', 'Keeps time steady across the sentence.'],
      ['Punctuation', 'Shows where groups start and end.']],
    fails: 'A wrong form: a verb that does not agree, who where whom belongs. A dangling phrase with nothing to describe. A dropped word. A sentence broken where it should flow. A reader notices the trouble at the end of a clause, often well after the word that caused it.',
    find: 'Find where a reader stumbles, then read back toward the start. Ask of each group: what does it attach to? Check every pair that must agree. Read it aloud: the ear catches what the eye skips.',
    rules: ['The error usually sits before the place you notice it.', 'Find the true subject: skip the phrases between it and its verb.', 'A describing phrase belongs to whatever is next to it.']
  },
  garden: {
    flow: 'A plant is a supply chain. Water and food come up from the roots, light feeds the leaves, and the leaves feed the whole plant. Soil holds the water and food, and drainage lets air reach the roots. In a sprinkler system, water runs from the controller\'s valve for each zone, through pipes, to its heads.',
    parts: [['Roots and soil', 'Take up water and food. Roots need air too, so soggy soil starves them.'], ['Leaves', 'Show trouble first. The pattern points at which supply is short.'],
      ['Light', 'Sun or shade decides what will grow.'], ['Nutrients', 'Yellow old leaves and yellow new leaves point at different ones.'],
      ['Sprinklers', 'A controller, a valve for each zone, pipes and heads.']],
    fails: 'Too much water as often as too little: both make a plant wilt. Poor drainage, packed soil, the wrong light. Pests and disease, mostly on a plant already under stress. In sprinklers: a zone that will not run (controller, wire or valve), or heads that are clogged, broken or blocked.',
    find: 'Look at where: on the plant, and in the garden. One plant or all of them? Old leaves or new? A pattern across a lawn often follows the sprinkler layout or the shade. Dig a little: soil still wet an hour after watering points at drainage, not drought.',
    rules: ['Check the soil before you water.', 'A wilted plant in wet soil is drowning, not thirsty.', 'A whole zone dry points at its valve or its wire, not its heads.']
  },
  engines: {
    flow: 'A small engine needs three things at the right time: fuel mixed with air, compression, and a spark. The carburetor mixes the fuel and air, the piston squeezes it, the coil fires the plug, and it runs. A pull cord or a starter turns it over until it catches.',
    parts: [['Fuel', 'Fresh and clean, through the tank, line, filter and carburetor.'], ['Carburetor', 'Small passages that gum shut when old fuel sits.'],
      ['Air filter', 'A dirty one makes the mix too rich.'], ['Plug and coil', 'A spark that jumps the gap under compression.'],
      ['Stop and safety switches', 'Short the spark to stop the engine.']],
    fails: 'Most will-not-start jobs are fuel: stale gas, a gummed carburetor, a clogged filter. Then spark: a fouled plug, a dead coil, a stop or safety switch shorting it. Then compression, which is rarer. Runs and then dies usually means fuel cannot keep up.',
    find: 'Test the three in turn. Spark: is there one at the plug? Fuel: is it fresh, and does it reach the carburetor? Compression: does the cord pull against resistance? The one that is missing is where to look. Ask how long it sat, and with what fuel in it.',
    rules: ['Old fuel is the usual suspect after a season in storage.', 'Check the safety switches before the coil.', 'Pull the plug wire before you work near the blade.']
  },
  bikes: {
    flow: 'A bicycle turns your legs into motion. The pedals turn the cranks, the chain carries the drive to the rear cogs, and the hub turns the wheel. Cables or hoses carry your hands to the brakes and the derailleurs. Everything depends on adjustment: a few millimeters decide whether it works.',
    parts: [['Chain and cogs', 'Wear together. A stretched chain skips.'], ['Derailleurs and cables', 'Cable tension sets the gear. A stretched cable shifts late.'],
      ['Brakes', 'Pads, the rotor or rim, and the cable or fluid that moves them.'], ['Bearings', 'In the hubs, headset and bottom bracket. Play or roughness knocks and creaks.'],
      ['Tires and tubes', 'Pressure and punctures.']],
    fails: 'Shifting that skips or hesitates: cable tension, a bent hanger, a worn chain. Brakes that rub or feel soft: pads, alignment, air in a hydraulic line. Creaks and clicks: a dry or loose part, often not where the noise seems to be. A flat that keeps coming back: something still in the tire.',
    find: 'Make it happen again: on a stand, or riding, under load? Then narrow it: does the creak come pedaling standing, sitting, braking? Turn one adjuster at a time. Check the cheap common parts first: cable, chain, pads.',
    rules: ['Noise travels through the frame: find the source, not the echo.', 'A chain and its cogs wear out together.', 'Feel inside the tire before you fit a new tube.']
  },
  motorcycles: {
    flow: 'A motorcycle runs on a small battery and its own charging system. The stator makes power as the engine turns, the regulator steadies it, and that charges the battery and runs the lights and ignition. Starting goes through a chain of switches: the kill switch, the clutch or side stand, the start button, the relay, then the starter.',
    parts: [['Battery', 'Small, so it goes flat fast when charging fails.'], ['Stator and regulator', 'Make and steady the power. The regulator runs hot and fails often.'],
      ['Starter relay', 'The button\'s small current switches the starter\'s big one.'], ['Safety switches', 'Clutch, side stand, neutral. Any one of them can stop a start.'],
      ['Fuel system', 'Carburetor or injection, as on any engine.']],
    fails: 'A flat battery after a ride points at charging. A click but no crank: battery, relay or connections. Nothing at all: a fuse, the kill switch or a safety switch. Lights that flare with the revs and bulbs that blow: the regulator. Corroded connectors on a bike that lives outside.',
    find: 'Check the battery, then the charging voltage at idle and at higher revs. For starting, follow the chain of switches in order and find the last one that passes the signal on. Ask what changed: new accessories, a wash, a long winter.',
    rules: ['Charging volts rise with the revs, then hold steady.', 'A click is the relay working: look past it.', 'Kill switch and side stand first.']
  },
  electronics: {
    flow: 'A phone is a battery feeding a board through a charging circuit. The charger and cable bring power through the port to the charge chip, which fills the battery. The board runs the screen, the radios and the sensors, each through its own connector. Most parts are modules: you swap them, you do not repair them.',
    parts: [['Charger and cable', 'The cheapest part and the most common fault.'], ['Port', 'Lint and wear stop the contact.'],
      ['Battery', 'Wears with age and use. It can read full and still sag under load.'], ['Screen and connector', 'A dead screen may be its connector, not the glass.'],
      ['Board', 'The last thing to blame, not the first.']],
    fails: 'Will not charge: the cable, the charger, a dirty port, then the battery or the charge chip. Dies at half: a worn battery. A black screen but sound and buzzing: the display or its connector. Trouble after a drop or a soaking points at connectors and corrosion first.',
    find: 'Start at the outside and move in: another charger, another cable, a clean port. Then find out whether the phone is alive under a dark screen. Each step rules out the cheap parts before the dear ones.',
    rules: ['Swap the cable before you blame the phone.', 'Alive but dark is a display problem, not a power one.', 'Ask about drops and water: they change everything.']
  },
  logic: {
    flow: 'A control decides an output from its inputs. Each input is a switch or a sensor that is either on or off. Gates combine them: AND needs every input, OR needs any one, NOT turns one around. A start permit is a row of these gates, and the output runs only when the whole chain is satisfied.',
    parts: [['AND', 'On only when every input is on. One missing input stops it.'], ['OR', 'On when any input is on.'],
      ['NOT and NAND', 'Turn the result around.'], ['XOR', 'On when exactly one input is on, like a light with two switches.'],
      ['Voter', 'On when most inputs agree, so one bad probe cannot trip it alone.']],
    fails: 'An input stuck on or off: a switch, a sensor or its wire. A gate whose output does not match its inputs. A selector or compare left on the wrong setting. A safety bypassed with a jumper, so the chain looks satisfied when it should not be.',
    find: 'Read the inputs, then the output, then check them against the table. For an AND that will not run, find the input that is off. For a voter, compare the probes: the odd one out is a suspect. Every gate is a small test: does its output match its inputs?',
    rules: ['Write the truth table before you test.', 'An AND stops at the first missing input.', 'Never trust a jumper left in a safety chain.']
  },
  aviation: {
    flow: 'Flight line jobs are inspections: is it safe to fly? The aircraft\'s electrical system runs from the battery and alternator, through the master switch, to a bus. From the bus, breakers feed each system: lights, radios, pitot heat, fuel gauges. Some aircraft are fine. Your job is to be sure either way.',
    parts: [['Master switch', 'Connects the battery and alternator to the bus.'], ['Bus and breakers', 'Each system has its own breaker.'],
      ['Alternator and ammeter', 'Charging, and the gauge that shows it.'], ['Lights and pitot heat', 'Needed for night and icing. Tested by switching them on.'],
      ['Fuel senders and gauges', 'One for each tank.']],
    fails: 'A system that is switched off can hide a defect. Breakers that trip, lights that are out, a heater that draws nothing, a gauge that disagrees with the other tank, a radio that drops out. Some days nothing is wrong, and signing off is then the right answer.',
    find: 'Switch on and test every system this flight needs, one at a time. Compare like with like: left with right, before with after. Check enough to be sure, then sign the logbook. Never sign while something is untested.',
    rules: ['Untested is not airworthy.', 'Left and right should match.', 'A defect found on the ground is the cheap one.']
  },
  field: {
    flow: 'Field calls are a bit of everything: furnaces, sensors, servers, payroll, a boat. Underneath, every system is the same idea: a supply, a path, and a load at the end that shows whether it worked. A fault is a place where the path stops passing on the right thing.',
    parts: [['Supply', 'Where it starts: power, water, data, money.'], ['Path', 'The wires, pipes or steps that carry it.'],
      ['Load', 'Where you see the result: a lamp, a tap, a screen, a payslip.'], ['Module', 'A box you can swap, but cannot see inside without opening it.'],
      ['Shared part', 'One part that several others depend on.']],
    fails: 'The part that shows the trouble is often fine: something before it stopped the supply. A shared part makes several things fail at once. A part that dies again after a new one is fitted is the victim of something else.',
    find: 'Read every load for free first. Find what the failing loads have in common: start there. Test in the middle of the path, then in the middle of the half that is wrong. Stop when one explanation fits every reading.',
    rules: ['Several things failing at once points at what they share.', 'Test the middle of the path, not the end.', 'The customer\'s guess is a lead, not a diagnosis.']
  }
};
// For a shop with no primer of its own: the idea every shop shares.
var PRIMER_ANY = PRIMERS.field;
function primerOf(id) { return Object.prototype.hasOwnProperty.call(PRIMERS, id) ? PRIMERS[id] : PRIMER_ANY; }
function primerShops() { return typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS.slice() : []; }
function primerShopOk(id) { return typeof id === 'string' && primerShops().some(function (p) { return p.id === id; }); }
function primerCur() {
  if (primerShopOk(app.primerShop)) return app.primerShop;
  var mine = typeof shellShop === 'function' ? shellShop() : '';
  if (primerShopOk(mine)) return mine;
  var all = primerShops();
  return all.length ? all[0].id : '';
}
// The five cards of a shop: [[key, title, bodyHTML]], for fitTopics.
function primerTopics(id) {
  var P = primerOf(id), B = {};
  B.flow = '<p>' + esc(P.flow) + '</p>';
  B.parts = '<dl class="pr-dl">' + P.parts.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
  B.fails = '<p>' + esc(P.fails) + '</p>';
  B.find = '<p>' + esc(P.find) + '</p>';
  B.rules = '<ul class="pr-rules">' + P.rules.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>';
  // What each card shows before it is opened: a whole first sentence (the usual cut at a colon left "Ask:"), and for
  // the parts, their names.
  var T = { flow: primerFirst(P.flow), parts: esc(P.parts.map(function (x) { return x[0]; }).join(' · ')), fails: primerFirst(P.fails), find: primerFirst(P.find), rules: primerFirst(P.rules[0]) };
  return PRIMER_KEYS.map(function (k) { return [k[0], k[1], B[k[0]], T[k[0]]]; });
}
// The first sentence of a text, or its start cut at a word when that sentence runs long.
function primerFirst(s) {
  s = String(s);
  var m = /^.+?[.?!](?=\s|$)/.exec(s), f = m ? m[0] : s;
  return esc(f.length <= 110 ? f : f.slice(0, 100).replace(/\s\S*$/, '') + '…');
}
function viewPrimers() {
  var all = primerShops(), cur = primerCur(), p = typeof shellShopOf === 'function' ? shellShopOf(cur) : null;
  var h = topBar() + '<header class="section"><h1>Shop basics</h1><p class="lede">How each shop\'s systems work, and how to find what is wrong.</p></header>';
  if (!p) return h + '<section class="section"><p>No shops yet.</p></section>';
  var mine = typeof shellShop === 'function' ? shellShop() : '';
  h += '<section class="section pr-sec"><label class="fm-pick" for="pr-shop"><span>Shop</span><select id="pr-shop">' + all.map(function (s) {
    return '<option value="' + esc(s.id) + '"' + (s.id === cur ? ' selected' : '') + '>' + esc(s.name) + (s.id === mine ? ' (your shop)' : '') + '</option>';
  }).join('') + '</select></label>' +
    '<p class="muted pr-blurb">' + esc(p.blurb) + '</p>' +
    '<div class="fit-fill">' + fitTopics('pr-' + cur, primerTopics(cur), p.name) + '</div>' +
    '<p class="muted pr-note">These hold for every job in the shop. What a reading ought to be is in each job\'s manual.</p>' +
    '<div class="actions"><button class="btn" data-act="go" data-to="shop-' + esc(cur) + '">Jobs in ' + esc(p.name) + '</button></div></section>';
  return h;
}
SCREENS.primers = viewPrimers;
BACK_TO.primers = ['learn', 'Learn'];
ROW_ICON.primers = 'M4 20V9l8-5 8 5v11M9 20v-6h6v6M4 20h16';
function primerPick(id) { if (primerShopOk(id)) { app.primerShop = id; app.fitTopic = {}; render(); } }
ON_CHANGE['pr-shop'] = function (t) { primerPick(t && String(t.value || '')); };
// From a shop page: open its primer.
ACT['primer-open'] = function (el) {
  var id = el && el.getAttribute('data-shop');
  if (primerShopOk(id)) app.primerShop = id;
  app.fitTopic = {};
  go('primers');
};
HOME_ROWS.push({ section: 'learn', group: 'Reference', order: 15, html: function () {
  return rowButton('primers', 'Shop basics', 'How the systems in each shop work, and where to start looking.', countWord(primerShops().length) + ' shops');
} });
