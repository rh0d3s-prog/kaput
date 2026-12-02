/* Signal set: Field jobs. Eight jobs adapted from real troubleshooting cases (docs/research-troubleshooting.md,
   sections 3 and 6), ordered by par. Each job is { id, skin, says, herring, decoy, rig }:
     says     what the story claims about the free readings at the start ([part name, 'dark' | 'dim' | 'flickering' | 'steady'])
     herring  the part or module the customer blames (named in the story, never the culprit), or null
     decoy    the module an eager tech would swap because the symptom shows there (never holds the culprit), or null
   test/test-sigpacks.js checks all of these against the engine. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  // What you find when you arrive: shown under the complaint. It explains the trade words the customer uses and never
  // names the faulty part or how it failed.
  // The thinking move each job teaches (src/ext/signal-moves.js).
  var MOVES = { 'f-furnace': 'twoneeds', 'f-sensors': 'neighbor', 'f-cache': 'neighbor', 'f-water': 'neighbor', 'f-payroll': 'neighbor', 'f-backup': 'shape', 'f-alternator': 'shape', 'f-boat': 'hidden' };
  var SCENES = {
    'f-furnace': 'A gas furnace in a basement closet on a January evening. The flame light shows the burner is lit, and the blower is running and drawing its usual current, yet the air from the upstairs vents is barely warm and barely moving. A furnace heats air by blowing it across a hot coil and out through ducts, so heat needs both a flame and moving air. The limit switch is a safety part that cuts the heat if the coil runs too hot.',
    'f-sensors': 'A turbo diesel in limp mode: the engine computer has cut power to protect the engine, and the check engine light is on. The scan tool shows codes for the throttle input and the MAP input. MAP is the sensor that measures the air pressure in the intake. Several sensors on this engine share one 5 volt feed from the computer, called the reference, so trouble on that feed shows up on all of them at once.',
    'f-cache': 'A small online shop. Last night the team restarted all the servers for an update, and since then pages take several seconds to load. The database health gauge reads low and the database machine is busy. The app pool is the set of workers that build each page; it first looks in a fast in-memory store of recent answers, and asks the database only when that store has nothing.',
    'f-water': 'A two-story house built on a concrete slab. The shower upstairs runs weak, and the pressure gauge by the meter box reads low too, though the kitchen tap and the outside hose are both shut. The family already paid for a new shower valve and nothing changed. The hose line runs under the slab to the back garden, out of sight.',
    'f-payroll': 'The payroll office of a company with two regions. Region B sends its approved timesheets on time every month. Region A goes through a team lead and then Manager A, who also signs the purchase orders that pile up at quarter end. Payroll cannot run until HR has both regions in. The new payroll software went live in the spring, and it is the first thing everyone blames.',
    'f-backup': 'An office with a new backup server in the closet. Every night the backup starts, crawls for hours and is still running in the morning. The printer on the same core switch works perfectly, and a ping from the office PC to the server comes straight back. A ping is a tiny test message; a backup moves gigabytes, so a link can pass one and still choke on the other.',
    'f-alternator': 'An older sedan with the engine running in the bay. The headlights pulse in a fast, uneven rhythm, the radio has a whine that rises and falls with engine speed, and the gauge needles twitch. The alternator is the generator the engine spins to charge the battery and run everything while driving; inside it, the stator makes the power and a set of diodes turns it into steady DC.',
    'f-boat': 'A twelve-year-old sailboat on a mooring, owned by a couple who live aboard at weekends. In the evening the cabin lights glow a dull orange, while the chartplotter at the nav station is bright and crisp. The nav station runs through a small converter that holds its supply steady, and its own volts display reads normal. The battery box sits under the cockpit floor, where it is always damp, and the bilge pump is switched off on its panel.'
  };
  // Planned grade (docs/plan-shops.md section 3): boxes, a herring or a decoy on every call, so none is below 3.
  var GRADES = { 'f-furnace': 3, 'f-sensors': 3, 'f-cache': 3, 'f-water': 3, 'f-payroll': 4, 'f-boat': 4, 'f-backup': 4, 'f-alternator': 4 };
  // The work order: questions the customer can be asked, and what they answer.
  var QUESTIONS = {
    'f-furnace': [['When was the furnace last serviced?', 'Last winter, when the tech looked at the limit switch.'], ['Is it cold everywhere?', 'Every room, and upstairs most of all.']],
    'f-sensors': [['Did anything happen before the light came on?', 'I had just washed the engine bay with a hose.'], ['Was the throttle sensor ever replaced?', 'No. It is the one the truck came with.']],
    'f-cache': [['What changed with the restart?', 'Only the update. Every server came back up on its own.'], ['Is the database busy all day?', 'Since the restart, yes. Before, it sat mostly idle.']],
    'f-water': [['Has the water bill changed?', 'It doubled last month, and we have not used more.'], ['Do you ever hear water running?', 'Sometimes at night, when every tap is off.']],
    'f-payroll': [['When are the paychecks late?', 'Mostly at the end of a quarter.'], ['Did Region A send its timesheets?', 'The team lead says they went to the manager on time.']],
    'f-boat': [['How old are the batteries?', 'Two years. They hold a charge well at the dock.'], ['Has anything been changed?', 'Only the new cabin lights, last month.']],
    'f-backup': [['When did it start?', 'The first night with the new backup machine.'], ['Do small files copy fine?', 'Small files go in a blink. Big ones crawl.']],
    'f-alternator': [['Does it change with engine speed?', 'Yes. The whine and the pulsing rise when I rev it.'], ['Is the battery new?', 'It went in last year and starts the car fine.']]
  };
  function job(id, skin, says, herring, decoy, rig) { rig.skin = skin; var j = { id: id, skin: skin, says: says, herring: herring, decoy: decoy, rig: rig, grade: GRADES[id] }; if (SCENES[id]) j.scene = SCENES[id]; if (MOVES[id]) j.move = MOVES[id]; if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    return j; }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'f-furnace': ['How a furnace needs both flame and air',
      'A gas furnace heats air. The blower pulls house air through the filter and pushes it across the heat exchanger, which the burner heats. Warm air goes up the supply duct to the vents. The limit switch watches the heat exchanger and cuts the burner if it runs too hot.\n\n' +
      'The filter was clogged, so the blower ran and drew current but moved little air. The vents barely blew, and the heat could not be carried away, so the limit switch kept cutting the burner and the house stayed cold. The limit switch was doing its job. A technician pulls the filter first, then checks the temperature rise between return and supply air to confirm the airflow is back.\n\n' +
      'Change a furnace filter every one to three months in the heating season, and keep a working carbon monoxide alarm in the house.'],
    'f-sensors': ['Why one shorted sensor sets three codes',
      'Engine sensors are not fed from the battery directly. The engine computer makes a clean 5 volt reference and sends it on one shared wire to several sensors: throttle, MAP (intake air pressure), turbo boost and others. Each sensor returns part of that 5 volts as its signal.\n\n' +
      'The turbo sensor had shorted inside, pulling the shared reference down. Every sensor on it then sent back a low signal, so the computer logged throttle and MAP codes and cut power. A new throttle sensor would read the same low supply. A technician who sees several sensor codes at once measures the reference, then unplugs the sensors one at a time. The one whose removal brings the 5 volts back is the bad one.\n\n' +
      'When unrelated parts complain together, look first for what they share: a feed, a ground, a connector or a wire run.'],
    'f-cache': ['How a cache keeps a website fast',
      'A load balancer spreads user requests across the web servers, and a worker from the app pool handles each one. The worker looks first in the cache, a fast in-memory store of recent answers, and asks the database only when the cache has nothing. A good cache answers most requests, so the database sees only a small share.\n\n' +
      'After the restart the cache came back misbehaving and flooded the app pool, tying up workers that should have been free. Database requests then waited in line too, and the database health gauge read low. The database was where the slowness showed, not where it started, so a bigger one would not help. An engineer checks the cache response times and hit rate, and which tier is holding the app workers.\n\n' +
      'After any restart, watch the cache numbers. A cache problem nearly always shows up first as a busy database.'],
    'f-water': ['How a hidden leak lowers the pressure',
      'City water enters through the meter, and a pressure reducing valve holds the house at a steady pressure, often 50 to 60 psi (pounds per square inch). The house main feeds every branch: the shower, the kitchen and a hose line under the slab. With every tap shut, no water should move, and the gauge should sit at full pressure.\n\n' +
      'The slab line had burst, so water ran out under the floor all the time. That flow pulled the pressure down for every branch, so the shower stayed weak with its new valve. A plumber shuts every fixture and watches the water meter. If its small leak dial still turns, water is going somewhere. Closing branch valves one at a time shows which line it is.\n\n' +
      'A rising water bill, a hissing sound with everything off, or a warm or damp patch of floor can all point to a slab leak.'],
    'f-payroll': ['Why a busy manager can stall payroll',
      'Payroll is a chain of approvals. Each region sends its timesheets up to be approved, and HR waits until both regions are in before payroll runs and the bank file goes out. A chain like this moves at the speed of its slowest step, because HR cannot start until the last approval arrives.\n\n' +
      'Manager A also signed the purchase orders, and the quarter-end batch buried that desk. Region A timesheets sat in the queue, HR waited, and paychecks went late. Region B arriving on time cleared the payroll system itself, since the same software handled both. A process analyst checks the time stamps of each handoff: when the timesheets left the lead, when they reached Manager A and when they came out. The long gap shows where the work waits.\n\n' +
      'A person who handles two unrelated workflows is a shared resource. When one gets busy, the other slows down, so give critical approvals a backup signer.'],
    'f-boat': ['Why a converter can hide a weak battery cable',
      'The main cable carries power from the battery bank to the main breaker, and from there the boat splits into circuits: the nav station, the cabin lights and the bilge pump. The nav station runs through a DC converter that holds its output steady even when the battery voltage wanders, so the chartplotter and its volts display always see a clean supply.\n\n' +
      'The main cable had corroded in the damp battery box, so it lost voltage on the way to the breaker. The cabin lights get whatever arrives, so they glowed dim and orange. The converter made up the shortfall, so the nav display read normal. A marine electrician measures at the battery posts and at the breaker with the lights on. More than a few tenths of a volt between them means the cable or its lugs are losing power.\n\n' +
      'Charging batteries give off hydrogen, which can explode. Keep sparks away, and use sealed, tinned lugs where it is damp.'],
    'f-backup': ['Why ping works while a backup crawls',
      'The office PC sends data through a patch cable to an access switch, then over an uplink to the core switch, which has a port for the printer and a port for the new server. Big copies are broken into many small frames. The receiver confirms what arrives, and anything missing is sent again.\n\n' +
      'The server port on the core switch was dropping frames. A ping is one tiny message, so a loss now and then goes unnoticed. A backup sends millions of frames, and every loss makes the sender slow down and resend, so the copy crawled. The printer shares the patch cable, the access switch and the uplink, so its good work cleared them. A network engineer reads the error and drop counters on each switch port, and moves the server to a spare port to confirm.\n\n' +
      'Link lights and ping only prove a path exists. Port error counters show how healthy it is.'],
    'f-alternator': ['How an alternator makes steady power',
      'While the engine runs, the alternator makes the power. Its stator makes alternating current, which reverses many times a second. The rectifier, a set of diodes that pass current one way only, turns it into direct current. The alternator and battery meet at the charge point, and the main fuse feeds the lights, radio and cluster from there.\n\n' +
      'A rectifier diode had failed, so ripple leaked onto the wiring. Everything on that supply showed it: pulsing headlights, twitching needles, and a radio whine that rose with engine speed. A bad cluster would not make the radio whine, so the shared symptoms point upstream. A technician sets a meter to AC volts across the battery with the engine running. More than a few tenths of a volt AC means bad diodes, and a scope shows the missing humps.\n\n' +
      'A failed diode can also drain the battery overnight.']
  };

  SC.addSet({ id: 'field', area: 'Field calls', title: 'Field jobs', blurb: 'Customer calls from the real world: cars, furnaces, networks, servers and offices. The complaint is rarely where the fault is.', jobs: [

    // Research case 3 and interaction 7: a clogged filter starves the airflow; the limit switch gets the blame.
    job('f-furnace', 'plumbing', [['Vents', 'dim'], ['Flame light', 'steady'], ['Blower amps', 'steady']], 'Limit switch', null, { title: 'Furnace runs cold',
      story: 'The flame light is on and the blower amps look normal, but the vents barely blow and the house stays cold. Last year a tech said the limit switch was going.',
      parts: [p('supply', 0, 0, 'Blower'), p('meter', 1, 1, 'Blower amps', [0]), p('wire', 1, 0, 'Air filter', [0]), p('wire', 2, 0, 'Heat coil', [2]),
        p('supply', 0, 2, 'Gas valve'), p('wire', 1, 2, 'Burner', [4]), p('meter', 2, 2, 'Flame light', [5]), p('and', 3, 1, 'Limit switch', [3, 5]),
        p('wire', 4, 1, 'Supply duct', [7]), p('load', 5, 1, 'Vents', [8])],
      modules: [{ id: 'air', name: 'Air handler', line: 'Air filter and heat coil. Takes air from the blower.', parts: [2, 3] },
        { id: 'burn', name: 'Burner box', line: 'Gas valve and burner.', parts: [4, 5] },
        { id: 'ctl', name: 'Control board', line: 'Flame light and limit switch. Takes the air path and the burner.', parts: [6, 7] }],
      fault: [2, 'weak'],
      manual: {
        system: 'The blower pushes return air through the filter and over the heat coil. The gas valve feeds the burner, and the flame light shows the flame. The limit switch passes heat to the supply duct only while both air and flame are present, and only as much as the lower of the two. The vents show what the duct delivers.',
        modules: { air: 'Air handler: air filter and heat coil. Needs full airflow from the blower. Port: the heat coil outlet.',
          burn: 'Burner box: gas valve and burner. Port: the burner outlet, read by the flame light.',
          ctl: 'Control board: flame light and limit switch. Needs both the air path and the burner.' },
        parts: { 0: 'Blower: moves a normal volume of air.', 1: 'Blower amps: shows the blower motor draw.', 2: 'Air filter: cleans the return air on its way to the coil.',
          3: 'Heat coil: carries the air over the heat exchanger.', 4: 'Gas valve: opens on a call for heat.', 5: 'Burner: lights the gas.', 6: 'Flame light: on while the burner has a flame.',
          7: 'Limit switch: passes the lower of air and flame. It opens when the air is too low to carry the heat away.', 8: 'Supply duct: carries heated air to the rooms.', 9: 'Vents: show the airflow reaching the rooms.' },
        notes: ['Symptom table: low air at the vents with a good flame. Check the air path from the blower onward.',
          'Tip: a limit switch that keeps opening is usually doing its job. Ask what it is reacting to.'] } }),

    // Research case 8 and interaction 1: one sensor shorts the shared 5 V reference; the first code points elsewhere.
    job('f-sensors', 'electric', [['Throttle input', 'dim'], ['MAP input', 'dim']], 'Throttle sensor', 'ecu', { title: 'Three sensor codes',
      story: 'Check engine light and limp mode. The throttle input and the MAP input both read low. The first code was the throttle sensor, so please just replace it.',
      parts: [p('supply', 0, 1, 'Battery'), p('regulator', 1, 1, '5V ref', [0]), p('wire', 2, 1, 'Ref bus', [1]), p('wire', 3, 0, 'Throttle sensor', [2]),
        p('wire', 3, 1, 'MAP sensor', [2]), p('wire', 3, 2, 'Turbo sensor', [2]), p('meter', 4, 0, 'Throttle input', [3]), p('meter', 4, 1, 'MAP input', [4]),
        p('switch', 4, 2, 'Boost valve', [5], { on: 0 }), p('meter', 5, 2, 'Boost input', [8])],
      modules: [{ id: 'ecu', name: 'Engine computer', line: 'Makes the 5 V reference, sends it out on the ref bus and reads the sensors back.', parts: [1, 2, 6, 7, 9] },
        { id: 'turbo', name: 'Turbo unit', line: 'Turbo sensor and boost valve.', parts: [5, 8] }],
      fault: [5, 'short'],
      manual: {
        system: 'The engine computer makes a 5 V reference and sends it out on one shared bus. Each sensor takes the reference and returns it to an input on the computer. The turbo line only reaches its input while the boost valve is open, and at idle it is closed. Anything on the bus that pulls hard drags the reference down for every sensor on it.',
        modules: { ecu: 'Engine computer: 5V ref, ref bus and the three inputs. Needs battery power. Ports: the ref bus and the inputs.',
          turbo: 'Turbo unit: turbo sensor and boost valve. The valve is a front panel control and works with the cover on.' },
        parts: { 0: 'Battery: 12 V supply.', 1: '5V ref: holds the reference at normal from any live battery feed.', 2: 'Ref bus: one shared line to all three sensors.',
          3: 'Throttle sensor: returns the reference to the throttle input.', 4: 'MAP sensor: returns the reference to the MAP input.',
          5: 'Turbo sensor: returns the reference through the boost valve.', 8: 'Boost valve: closed at idle. Open it to read the turbo line.',
          6: 'Throttle input: reads the throttle line.', 7: 'MAP input: reads the MAP line.', 9: 'Boost input: reads the turbo line while the boost valve is open.' },
        notes: ['Symptom table: several sensor inputs low at once. Causes: the shared reference itself, or one sensor on it pulling the bus down.',
          'Tip: the first code logged is only the first sensor to complain. Work through the sensors one at a time and see which one behaves differently.'] } }),

    // Research case 13 and interaction 12: a cache restarts and dumps its load on the app pool; the database gets the blame.
    job('f-cache', 'network', [['Pages', 'dim'], ['DB health', 'dim']], 'Database', 'db', { title: 'Slow pages after restart',
      story: 'Since we restarted the servers last night, pages load slowly and the DB health gauge reads low. The database is maxed out. We need a bigger one.',
      parts: [p('supply', 0, 1, 'Users'), p('wire', 1, 1, 'Load balancer', [0]), p('buffer', 2, 1, 'Web tier', [1]), p('wire', 3, 1, 'App pool', [2]),
        p('wire', 4, 0, 'Cache', [3]), p('wire', 4, 2, 'DB pool', [3]), p('wire', 5, 2, 'Database', [5]), p('or', 6, 1, 'Page builder', [4, 6]),
        p('meter', 6, 2, 'DB health', [6]), p('load', 7, 1, 'Pages', [7])],
      modules: [{ id: 'web', name: 'Web tier', line: 'Front servers and the app pool.', parts: [2, 3] },
        { id: 'cache', name: 'Cache tier', line: 'One cache node in front of the database.', parts: [4] },
        { id: 'db', name: 'Database server', line: 'Connection pool, database and health gauge.', parts: [5, 6, 8] }],
      fault: [4, 'short'],
      manual: {
        system: 'Users reach the web tier through a load balancer. The web tier brings the request stream up to normal and hands it to the app pool. The app pool asks the cache and the database. The page builder serves whichever answer is stronger, so pages stay fast while either one answers well. Whatever takes far more than its share of the app pool leaves less for its neighbors.',
        modules: { web: 'Web tier: front servers and the app pool. Port: the app pool.', cache: 'Cache tier: one cache node. Port: its answer to the page builder.',
          db: 'Database server: connection pool, database and the DB health gauge. Port: the database answer.' },
        parts: { 1: 'Load balancer: spreads users over the web tier.', 2: 'Web tier: brings any live request stream up to normal.', 3: 'App pool: worker pool shared by the cache and the database.',
          4: 'Cache: answers most reads from memory.', 5: 'DB pool: connections from the app pool to the database.', 6: 'Database: answers reads the cache does not.',
          7: 'Page builder: serves the stronger of the cache and database answers.', 8: 'DB health: shows the level of the database answer.', 9: 'Pages: what users see.' },
        notes: ['Tip: ask what changed. A restart can change more than the part you meant to restart.',
          'Symptom table: database slow and pages slow together. Causes: the database itself, or something that drags down the pool it shares.'] } }),

    // Interaction 16: a weak shared main, the shower blamed. The water is lost on a branch under the slab.
    job('f-water', 'plumbing', [['Shower', 'dim'], ['Pressure', 'dim'], ['Tap', 'dark'], ['Hose', 'dark']], 'Shower valve', null, { title: 'Low shower pressure',
      story: 'The shower has been low for weeks and the pressure gauge reads low too. The kitchen tap and the hose are shut. We already replaced the shower valve.',
      parts: [p('supply', 0, 1, 'City main'), p('regulator', 1, 1, 'Reducing valve', [0]), p('wire', 2, 1, 'House main', [1]), p('meter', 3, 3, 'Pressure', [2]),
        p('wire', 3, 0, 'Shower line', [2]), p('wire', 3, 1, 'Kitchen line', [2]), p('wire', 3, 2, 'Slab line', [2], { b: 1 }),
        p('switch', 4, 0, 'Shower valve', [4], { on: 1 }), p('switch', 4, 1, 'Kitchen tap', [5], { on: 0 }), p('switch', 4, 2, 'Hose valve', [6], { on: 0 }),
        p('load', 5, 0, 'Shower', [7]), p('load', 5, 1, 'Tap', [8]), p('load', 5, 2, 'Hose', [9])],
      modules: [{ id: 'entry', name: 'Meter box', line: 'City main, reducing valve and pressure gauge.', parts: [0, 1, 3] }],
      fault: [6, 'short'],
      manual: {
        system: 'City water enters through the meter box, where a reducing valve holds the house at a steady pressure. The house main feeds three branches: the shower, the kitchen, and the hose line that runs under the slab. Each branch has its own valve at the far end. The pressure gauge reads the house main. Water lost anywhere on the main side of a valve lowers the pressure for every branch.',
        modules: { entry: 'Meter box: city main, reducing valve and pressure gauge. Port: the reducing valve outlet.' },
        parts: { 0: 'City main: street pressure, often high.', 1: 'Reducing valve: holds the house at normal pressure from any live city feed.', 2: 'House main: shared line to all three branches.',
          3: 'Pressure: gauge on the house main.', 4: 'Shower line: house main to the shower valve.', 5: 'Kitchen line: house main to the kitchen tap.',
          6: 'Slab line: runs under the floor to the hose valve. Buried: probing it costs one more.', 7: 'Shower valve: open.', 8: 'Kitchen tap: shut.', 9: 'Hose valve: shut.',
          10: 'Shower: flow at the head.', 11: 'Tap: flow at the kitchen spout.', 12: 'Hose: flow at the hose bib.' },
        notes: ['Symptom table: low pressure at one fixture and at the gauge. Causes: the supply side, or a branch that loses water and drags the main down.',
          'Tip: a branch with its valve shut can still pull on the main, because the valve sits at the far end of the line.'] } }),

    // Research case 14 and interaction 14: one manager covers timesheets and purchase orders; the payroll system gets the blame.
    job('f-payroll', 'process', [['Paychecks', 'dim'], ['Region B', 'steady']], 'Payroll system', 'pay', { title: 'Payroll keeps slipping',
      story: 'Paychecks went out late again this month, though Region B sent everything on time. It must be the new payroll system.',
      parts: [p('supply', 0, 0, 'Timesheets A'), p('supply', 0, 3, 'Timesheets B'), p('wire', 1, 0, 'Lead A', [0]), p('wire', 1, 3, 'Manager B', [1]),
        p('wire', 2, 0, 'Manager A', [2]), p('wire', 2, 3, 'Approved B', [3]), p('wire', 3, 0, 'Approved A', [4]), p('wire', 3, 1, 'PO desk', [4]),
        p('meter', 3, 3, 'Region B', [5]), p('switch', 4, 1, 'PO batch', [7], { on: 0 }), p('and', 4, 2, 'HR check', [6, 5]),
        p('meter', 5, 1, 'PO signed', [9]), p('wire', 5, 2, 'Payroll run', [10]), p('wire', 6, 2, 'Bank file', [12]), p('load', 7, 2, 'Paychecks', [13])],
      modules: [{ id: 'rega', name: 'Region A office', line: 'Manager A, approved timesheets, the PO desk and the PO batch.', parts: [4, 6, 7, 9] },
        { id: 'regb', name: 'Region B office', line: 'Manager B, approved timesheets and the Region B gauge.', parts: [3, 5, 8] },
        { id: 'pay', name: 'Payroll system', line: 'HR check, payroll run, bank file and paychecks.', parts: [10, 12, 13, 14] }],
      fault: [7, 'short'],
      manual: {
        system: 'Each region sends its timesheets up for approval. In Region A they pass a team lead and then Manager A; in Region B they go straight to Manager B. HR waits for both regions and moves only as fast as the slower one. Payroll then runs the batch and sends the bank file. Manager A also signs purchase orders, which go out in one batch at quarter end.',
        modules: { rega: 'Region A office: Manager A, approved timesheets, PO desk and PO batch. Ports: approved timesheets and the PO batch.',
          regb: 'Region B office: Manager B and approved timesheets. The Region B gauge shows its output.',
          pay: 'Payroll system: HR check, payroll run, bank file and paychecks. Needs approved timesheets from both regions.' },
        parts: { 0: 'Timesheets A: submitted on time each period.', 1: 'Timesheets B: submitted on time each period.', 2: 'Lead A: first check in Region A.',
          4: 'Manager A: approves Region A timesheets and signs purchase orders.', 6: 'Approved A: Region A timesheets ready for HR.',
          7: 'PO desk: purchase orders waiting for Manager A.', 9: 'PO batch: held until quarter end. Release it to see the PO flow.', 11: 'PO signed: signed purchase orders going out.',
          10: 'HR check: passes the slower of the two regions.', 12: 'Payroll run: runs in minutes once HR is done.', 13: 'Bank file: payment file for the bank.', 14: 'Paychecks: on time or late.' },
        notes: ['Symptom table: payroll late while one region is on time. Causes: the late region, or the payroll steps after HR.',
          'Tip: when one person serves two queues, look at both queues, even the one nobody complained about.'] } }),

    // A converter hides a sagging battery side: the electronics look perfect, the plain lights show the drop.
    job('f-boat', 'electric', [['Cabin lights', 'dim'], ['Chartplotter', 'steady'], ['Nav volts', 'steady']], 'Cabin lights', 'lights', { title: 'Dim cabin lights aboard',
      story: 'The cabin lights are dim, but the chartplotter works and the nav volts display reads normal, so the batteries are fine. I bet the new cabin lights are cheap.',
      parts: [p('supply', 0, 1, 'Battery bank'), p('wire', 1, 1, 'Battery lug', [0]), p('wire', 2, 1, 'Main cable', [1]), p('fuse', 3, 1, 'Main breaker', [2]),
        p('regulator', 4, 0, 'DC converter', [3]), p('meter', 5, 0, 'Nav volts', [4]), p('load', 6, 0, 'Chartplotter', [4]),
        p('wire', 4, 1, 'Light circuit', [3]), p('wire', 5, 1, 'Light ground', [7]), p('load', 6, 1, 'Cabin lights', [8]),
        p('switch', 4, 2, 'Bilge switch', [3], { on: 0 }), p('load', 5, 2, 'Bilge pump', [10])],
      modules: [{ id: 'batt', name: 'Battery box', line: 'The battery bank, its lug and the main cable, under the cockpit floor.', parts: [0, 1, 2] },
        { id: 'nav', name: 'Nav station', line: 'The DC converter, its volts display and the chartplotter.', parts: [4, 5, 6] },
        { id: 'lights', name: 'Lighting panel', line: 'The light circuit, its ground and the cabin lights. Swapping it costs four.', parts: [7, 8, 9] }],
      fault: [2, 'weak'],
      manual: {
        system: 'The battery bank sits in the battery box with its lug and the main cable, which runs forward to the main breaker. After the breaker the boat splits three ways: the nav station, the cabin lighting and the bilge pump. The nav station runs through a DC converter that holds its output at normal from any live feed, and the nav volts display reads that output. The cabin lights run straight from the breaker through their own circuit and ground. A box is closed, but its ports can be probed.',
        modules: { batt: 'Battery box: battery bank, battery lug and main cable. Port: the main cable.',
          nav: 'Nav station: DC converter, nav volts display and chartplotter. Ports: the display and the chartplotter.',
          lights: 'Lighting panel: light circuit, light ground and cabin lights. Port: the cabin lights.' },
        parts: { 0: 'Battery bank: four house batteries, normal and steady when charged.', 1: 'Battery lug: clamps the cable to the bank terminal.',
          2: 'Main cable: the heavy feed from the battery box forward to the main breaker.', 3: 'Main breaker: protects everything after the battery box.',
          4: 'DC converter: holds the nav station at normal from any live feed.', 5: 'Nav volts: shows the converter output.', 6: 'Chartplotter: runs on the converter output.',
          7: 'Light circuit: breaker to the cabin lights.', 8: 'Light ground: return path from the cabin lights.', 9: 'Cabin lights: bright at normal level, dim at a low level.',
          10: 'Bilge switch: panel switch for the bilge pump.', 11: 'Bilge pump: runs when its switch is on.' },
        notes: ['Tip: a display after a converter reads normal from any live feed. A good reading there says nothing about the battery side.',
          'Symptom table: lights dim, electronics fine. Causes: anything on the shared feed, which the converter hides, or the light circuit itself.'] } }),

    // Research case 5 and interaction 9: ping works, big copies crawl. The port setting, not the cable.
    job('f-backup', 'network', [['Backup', 'flickering'], ['Printer', 'steady']], 'Patch cable', 'srv', { title: 'Backups crawl all night',
      story: 'The backup to the new server crawls along for hours, but the office printer works fine. We think it is the old patch cable.',
      parts: [p('supply', 0, 1, 'Office PC'), p('wire', 1, 1, 'Patch cable', [0]), p('buffer', 2, 1, 'Access switch', [1]), p('wire', 3, 1, 'Uplink', [2]),
        p('buffer', 4, 1, 'Core switch', [3]), p('wire', 5, 0, 'Printer port', [4]), p('wire', 5, 2, 'Server port', [4]), p('load', 6, 0, 'Printer', [5]),
        p('wire', 6, 2, 'Server NIC', [6]), p('load', 7, 2, 'Backup', [8])],
      modules: [{ id: 'core', name: 'Core switch', line: 'Switch fabric with a printer port and a server port.', parts: [4, 5, 6] },
        { id: 'srv', name: 'New server', line: 'Network card and the backup job.', parts: [8, 9] }],
      fault: [6, 'gappy'],
      manual: {
        system: 'The office PC sends through a patch cable to the access switch, then over the uplink to the core switch. The core switch has one port for the printer and one for the new server. Each switch restores the level of what it passes. A link that drops frames still reads normal on a link check, so ping gets through while big copies stall. A packet capture shows the packets going missing.',
        modules: { core: 'Core switch: switch fabric, printer port and server port. Ports: the printer port and the server port.',
          srv: 'New server: network card and backup job.' },
        parts: { 0: 'Office PC: sends the backup stream.', 1: 'Patch cable: PC to the access switch.', 2: 'Access switch: restores the level from the PC.', 3: 'Uplink: access switch to core switch.',
          4: 'Core switch: restores the level for both ports.', 5: 'Printer port: core switch to the printer.', 6: 'Server port: core switch to the new server. Speed and duplex set by hand at install.',
          8: 'Server NIC: network card in the new server, set to auto.', 9: 'Backup: the backup job on the new server.', 7: 'Printer: prints office jobs.' },
        notes: ['Symptom table: ping fine, big copies slow. Causes: a link that drops or garbles frames, in a cable, a port setting or a network card.',
          'Tip: a healthy neighbor on the same path clears everything you share with it.'] } }),

    // Research case 9 and interaction 4: ripple from the charging system upsets everything; the cluster gets the blame.
    job('f-alternator', 'electric', [['Headlights', 'flickering'], ['Radio', 'flickering'], ['Gauges', 'flickering']], 'Instrument cluster', 'dash', { title: 'Flicker and buzz',
      story: 'The headlights pulse, the radio buzzes and the gauges jump around. I bet the instrument cluster is going.',
      parts: [p('supply', 0, 0, 'Stator'), p('wire', 1, 0, 'Rectifier', [0]), p('supply', 0, 2, 'Battery'), p('or', 2, 1, 'Charge node', [1, 2]),
        p('fuse', 3, 1, 'Main fuse', [3]), p('wire', 4, 0, 'Light feed', [4]), p('wire', 4, 1, 'Radio feed', [4]), p('buffer', 4, 2, 'Cluster driver', [4]),
        p('load', 5, 0, 'Headlights', [5]), p('load', 5, 1, 'Radio', [6]), p('meter', 5, 2, 'Gauges', [7])],
      modules: [{ id: 'alt', name: 'Alternator', line: 'Stator and rectifier.', parts: [0, 1] },
        { id: 'dash', name: 'Instrument cluster', line: 'Cluster driver and gauges.', parts: [7, 10] }],
      fault: [1, 'noisy'],
      manual: {
        system: 'The alternator stator makes power and the rectifier turns it into a steady charge. The alternator and the battery meet at the charge node, which passes the stronger of the two. When both are at the same level, any ripple on either one gets through. The main fuse then feeds the lights, the radio and the cluster driver.',
        modules: { alt: 'Alternator: stator and rectifier. Port: the rectifier output.', dash: 'Instrument cluster: cluster driver and gauges. Needs a clean feed from the main fuse.' },
        parts: { 0: 'Stator: makes power while the engine runs.', 1: 'Rectifier: six diodes that turn the stator output into a steady charge.', 2: 'Battery: normal, steady when charged.',
          3: 'Charge node: passes the stronger of alternator and battery.', 4: 'Main fuse: feeds every circuit after the charge node.', 5: 'Light feed: main fuse to the headlights.',
          6: 'Radio feed: main fuse to the radio.', 7: 'Cluster driver: restores the level for the gauges and keeps the shape.', 8: 'Headlights: brightness follows the feed.', 9: 'Radio: buzzes on a rough feed.', 10: 'Gauges: needles follow the feed.' },
        notes: ['Symptom table: everything flickers at once. Cause: something all of it shares.',
          'Tip: ripple is a shape, not a level. The meter will read normal everywhere; use the scope. Charge the battery before you blame the charging system.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
