/* workshop: things to do in every shop, the way Automotive has its Garage daily and its random garage jobs.
   The owner, 2026-12-08: most shops had one set of jobs and a page that felt pointless; "look at automotive and build
   each shop its own version of things to do in the shop". Every shop's page (#shop-<id>, src/ext/shell.js) now has a
   strip of three things beside its sets:
     Daily      one job a day for each shop, the same for everyone, harder toward the weekend (Automotive keeps its
                Garage daily, src/ext/gdaily.js). One real try a day (sigDayGate); later runs are practice.
     Walk-in    a customer off the street: a fresh job on demand, Small, Medium or Big.
     Sprint     Sprint's rounds (src/ext/triage.js) on boards in this shop's parts, with its mastery.
   The jobs are built from Sprint's board maker (src/ext/tri-boards.js: sbRig, sbBreak, sbDress), so every board is
   wired in the shop's own names and words and checked by the engine (KS.validate: fair, exact par). The board then
   goes to the bench whole: every reading has to be taken, nothing is shown in advance. The complaint is the
   customer's (shpSay): the devices that are not as they should be, never a part in between. Automotive's walk-ins are
   the Garage's own random cars (KaputBlocks.generateSystem). Nothing here touches a pinned daily.
   Saved: save.x.shpday = { <shop>: { <day key>: { stars, total, par, verdict } } }, the last SHP_KEEP days a shop. */
var SHP_DAY_STEP = [4, 2, 2, 3, 3, 4, 4];          // by getDay(), Sunday first: Mon and Tue small, Wed and Thu medium, Fri to Sun big
// A size's line says only what every board of that size has, and "often" or "may" for the rest: at step 3 the board
// maker (sbRig) draws two or three branches and a relay on some boards only, and a weak fault is one draw in four.
var SHP_SIZES = { s: { name: 'Small', step: 2, line: 'A few parts, one thing wrong.' }, m: { name: 'Medium', step: 3, line: 'Often more branches. One part may be held in by another.' },
  l: { name: 'Big', step: 4, line: 'Three branches, two that meet. A fault may only run weak.' } };
// Automotive's walk-ins are the Garage's cars (shp-walk-go), not these boards, so its sizes have lines of their own.
var SHP_CAR_LINES = { s: 'A small car system, one thing wrong.', m: 'A bigger car system, more to check.', l: 'The biggest car systems, the most to check.' };
var SHP_KEEP = 400, SHP_TRIES = 30;                 // 400 days kept: as far back as shpStreak counts, so a long streak is not cut short
var shpCache = {};
function shpShop(id) { return typeof id === 'string' && sbShopOk(id) && !!shellShopOf(id) ? id : ''; }
function shpName(id) { var p = shellShopOf(id); return p ? p.name : 'Shop'; }
/* Real places a shop is called to, each with the things a customer there actually uses (owner, 2026-12-08: build off
   real-world examples). A job picks one by its seed: the devices at the ends of the board are that place's, one name
   each, and the complaint says where. [where, four devices]. Two lines of eleven letters fit under a part. */
var SHP_SCENES = {
  auto: [['Family hatchback', ['Headlamps', 'Wipers', 'Heater blower', 'Horn']], ['Delivery van', ['Tail lamps', 'Backup alarm', 'Wipers', 'Dash lights']], ['Pickup truck', ['Fog lamps', 'Winch', 'Horn', 'Cab light']]],
  plumbing: [['Upstairs bathroom', ['Sink faucet', 'Shower', 'Toilet tank', 'Tub faucet']], ['Kitchen', ['Kitchen faucet', 'Dishwasher', 'Fridge water line', 'Clothes washer']], ['Yard and garage', ['Outside faucet', 'Utility sink', 'Sprinkler', 'Yard spigot']]],
  electrical: [['Kitchen circuits', ['Counter outlet', 'Microwave', 'Pendant lights', 'Fridge outlet']], ['Main bedroom', ['Ceiling light', 'Bedside outlet', 'Ceiling fan', 'Closet light']], ['Garage', ['Door opener', 'Shop lights', 'Freezer outlet', 'Porch light']]],
  cooking: [['Sunday roast', ['Roast chicken', 'Gravy', 'Roast potatoes', 'Green beans']], ['Weeknight stir-fry', ['Rice', 'Stir-fry', 'Dumplings', 'Noodles']], ['Soup kitchen', ['Tomato soup', 'Chili', 'Bread rolls', 'Lentil stew']]],
  hvac: [['Two-story house', ['Upstairs vent', 'Downstairs vent', 'Bathroom fan', 'Basement vent']], ['Rooftop unit', ['Office vent', 'Lobby vent', 'Server room vent', 'Break room vent']], ['Heat pump', ['Living room head', 'Bedroom head', 'Defrost coil', 'Backup heat strip']]],
  appliance: [['Front-load washer', ['Drum motor', 'Drain pump', 'Door lock', 'Water inlet']], ['Dishwasher', ['Wash pump', 'Heater', 'Drain pump', 'Detergent cup']], ['Electric range', ['Bake element', 'Broil element', 'Cooktop burner', 'Oven light']]],
  baking: [['Morning bakery', ['Sourdough', 'Baguettes', 'Croissants', 'Bagels']], ['Birthday order', ['Sponge cake', 'Brownies', 'Cupcakes', 'Cookies']], ['Pie stand', ['Apple pie', 'Quiche', 'Tart shells', 'Hand pies']]],
  computers: [['Home office', ['Laptop', 'Printer', 'Video call', 'NAS drive']], ['Small shop', ['Card reader', 'Register', 'Stock PC', 'Guest Wi-Fi']], ['Family house', ['Smart TV', 'Game console', 'Tablet', 'Doorbell camera']]],
  clinical: [['Clinic visit', ['Knee reflex', 'Ankle reflex', 'Grip strength', 'Balance']], ['Sports check', ['Knee reflex', 'Grip strength', 'Balance', 'Foot lift']], ['School screening', ['Hearing', 'Eyesight', 'Balance', 'Pencil grip']]],
  money: [['Corner café', ['Payroll', 'Supplier bills', 'Card sales', 'Tax return']], ['Household', ['Rent', 'Utilities', 'Savings', 'Phone bill']], ['Small nonprofit', ['Donations', 'Grants', 'Expenses', 'Annual report']]],
  grammar: [['Newsletter', ['Headline', 'Lead story', 'Captions', 'Sign-off']], ['Job application', ['Cover letter', 'Resume', 'References', 'Email']], ['Recipe book', ['Method', 'Ingredients', 'Intro', 'Index']]],
  garden: [['Vegetable garden', ['Tomatoes', 'Lettuce', 'Beans', 'Zucchini']], ['Front yard', ['Front lawn', 'Side strip', 'Flower bed', 'Hedge']], ['Greenhouse', ['Seed trays', 'Chili peppers', 'Cucumbers', 'Herbs']]],
  engines: [['Riding mower', ['Starter', 'Blade clutch', 'Headlight', 'Hour meter']], ['Garden tractor', ['Starter', 'Work light', 'Fuel valve', 'Dash light']], ['Zero-turn mower', ['Starter', 'Blade clutch', 'Fuel pump', 'Hour meter']]],
  bikes: [['Commuter bike', ['Rear derailleur', 'Front brake', 'Rear brake', 'Front derailleur']], ['Cargo bike', ['Front brake', 'Rear brake', 'Gear hub', 'Wheel lock']], ['Road bike', ['Front derailleur', 'Rear derailleur', 'Rear brake', 'Front brake']]],
  motorcycles: [['Commuter scooter', ['Headlamp', 'Starter', 'Horn', 'Turn signals']], ['Touring bike', ['Heated grips', 'GPS outlet', 'Tail lamp', 'Fuel pump']], ['Dirt bike', ['Fuel pump', 'Starter', 'Headlamp', 'Cooling fan']]],
  electronics: [['Smartphone', ['Screen', 'Speaker', 'Camera', 'Charging']], ['Tablet', ['Touchscreen', 'Wi-Fi', 'Speaker', 'Camera']], ['Bluetooth speaker', ['Speaker', 'Power light', 'Bluetooth', 'Charging']]],
  logic: [['Machine guard', ['Press motor', 'Warning lamp', 'Conveyor', 'Siren']], ['Parking lot gate', ['Gate motor', 'Green light', 'Ticket printer', 'Buzzer']], ['Greenhouse vents', ['Vent motor', 'Heater', 'Fan', 'Alarm lamp']]],
  aviation: [['Light aircraft', ['Nav lights', 'Fuel pump', 'Strobe', 'Pitot heat']], ['Regional turboprop', ['Landing light', 'Cabin fan', 'Standby pump', 'Beacon']], ['Helicopter', ['Searchlight', 'Fuel boost pump', 'Anti-collision light', 'Intercom']]],
  field: [['Town hall', ['Hall lights', 'Water heater', 'Fan', 'Fire door lock']], ['Farm store', ['Chiller', 'Register', 'Yard light', 'Water pump']], ['Houseboat', ['Bilge pump', 'Nav lights', 'Fridge', 'Radio']]]
};
/* The parts between the supply and those devices, by the role each plays (SB_ROLES in src/ext/tri-boards.js), as they
   are called in that trade. Sprint names a part by what it does ("Wire 3"), which suits a puzzle read in seconds; a
   job on the bench is somebody's bathroom, so it gets a riser and a shutoff valve. Only the names change: the wiring,
   the fault and the readings are the same. A list has as many names as a board can need of that role; a shorter one
   starts again with a number. Two lines of eleven letters at most. */
var SHP_PARTS = {
  auto: { supply: ['Battery'], wire: ['Main wire', 'Dash harness', 'Door harness', 'Rear harness', 'Firewall plug'], fuse: ['Body fuse', 'Cab fuse', 'Motor fuse', 'Trailer fuse'], 'switch': ['Dash switch', 'Stalk switch', 'Door switch', 'Panel switch'], regulator: ['Body module', 'Voltage regulator', 'Dimmer', 'Speed control'], relay: ['Power relay'], junction: ['Fuse box'], and: ['Interlock'], or: ['Twin feed'], not: ['Backup relay'] },
  plumbing: { supply: ['House main'], wire: ['Cold line', 'Riser', 'Branch pipe', 'Supply hose', 'Wall pipe'], fuse: ['Check valve', 'Strainer', 'Line filter', 'Backflow valve'], 'switch': ['Shutoff valve', 'Gate valve', 'Ball valve', 'Stop valve'], regulator: ['Pressure valve', 'Reducing valve', 'Balancing valve', 'Flow control'], relay: ['Booster pump'], junction: ['Manifold'], and: ['Mixing valve'], or: ['Tee fitting'], not: ['Auto bypass'] },
  electrical: { supply: ['Main panel'], wire: ['Attic cable', 'Wall cable', 'Light cable', 'Ceiling cable', 'Splice wire'], fuse: ['Breaker', 'GFCI', 'Surge strip', 'AFCI breaker'], 'switch': ['Wall switch', 'Timer switch', 'Pull switch', 'Master switch'], regulator: ['Transformer', 'Voltage regulator', 'Power conditioner', 'Line regulator'], relay: ['Lighting relay'], junction: ['Junction box'], and: ['Interlock'], or: ['Transfer switch'], not: ['Backup relay'] },
  cooking: { supply: ['Pantry'], wire: ['Chop', 'Marinate', 'Simmer', 'Stir', 'Rest'], fuse: ['Rinse', 'Pat dry', 'Season', 'Skim'], 'switch': ['Front burner', 'Back burner', 'Oven', 'Side burner'], regulator: ['Thermostat', 'Low simmer', 'Water bath', 'Heat diffuser'], relay: ['Extra heat'], junction: ['Prep station'], and: ['Combine'], or: ['Either pan'], not: ['Backup burner'] },
  hvac: { supply: ['Power feed'], wire: ['Control wire', 'Feed line', 'Unit wire', 'Attic cable', 'Wall wire'], fuse: ['High limit', 'Float switch', 'Pressure switch', 'Control fuse'], 'switch': ['Service switch', 'Door switch', 'Mode switch', 'Fan switch'], regulator: ['Transformer', 'Zone panel', 'Speed control', 'Voltage regulator'], relay: ['Contactor'], junction: ['Control board'], and: ['Interlock'], or: ['Either stage'], not: ['Backup relay'] },
  appliance: { supply: ['Wall power'], wire: ['Power cord', 'Main harness', 'Door harness', 'Motor wire', 'Board plug'], fuse: ['Thermal fuse', 'High limit', 'Line fuse', 'Motor overload'], 'switch': ['Start switch', 'Lid switch', 'Selector', 'Mode switch'], regulator: ['Power board', 'Voltage regulator', 'Speed control', 'Heat control'], relay: ['Start relay'], junction: ['Control board'], and: ['Safety interlock'], or: ['Twin feed'], not: ['Idle relay'] },
  baking: { supply: ['Pantry'], wire: ['Mix', 'Knead', 'First rise', 'Shape', 'Chill'], fuse: ['Sift', 'Weigh out', 'Dust with flour', 'Egg wash'], 'switch': ['Deck oven', 'Proof box', 'Top oven', 'Mixer'], regulator: ['Thermostat', 'Steam tray', 'Water bath', 'Baking stone'], relay: ['Extra heat'], junction: ['Work table'], and: ['Combine'], or: ['Either oven'], not: ['Backup oven'] },
  computers: { supply: ['Modem'], wire: ['Patch cable', 'Wall jack', 'Uplink', 'Floor cable', 'Long cable'], fuse: ['Firewall', 'Loop guard', 'Parental filter', 'Port guard'], 'switch': ['Office port', 'Wall port', 'Desk port', 'Spare port'], regulator: ['Traffic shaper', 'Rate limiter', 'Signal cleaner', 'Media bridge'], relay: ['Repeater'], junction: ['Router'], and: ['Login server'], or: ['Failover'], not: ['Backup link'] },
  clinical: { supply: ['Brain signal'], wire: ['Nerve path', 'Spinal path', 'Motor nerve', 'Nerve root', 'Sense nerve'], fuse: ['Synapse', 'Nerve sheath', 'Nerve gate', 'Nerve ending'], 'switch': ['Light touch', 'Cold test', 'Tap test', 'Deep breath'], regulator: ['Brain stem', 'Rhythm center', 'Reflex center', 'Balance center'], relay: ['Adrenal boost'], junction: ['Spinal cord'], and: ['Muscle'], or: ['Either side'], not: ['Rest reflex'] },
  money: { supply: ['Income'], wire: ['Bank transfer', 'Data entry', 'Bookkeeper', 'Mail run', 'Ledger copy'], fuse: ['Date check', 'Audit check', 'Limit check', 'Match check'], 'switch': ['Approval', 'Manager OK', 'Final OK', 'Release'], regulator: ['Budget cap', 'Reserve fund', 'Monthly plan', 'Payment plan'], relay: ['Follow-up'], junction: ['Front office'], and: ['Two signatures'], or: ['Either account'], not: ['Backup payer'] },
  grammar: { supply: ['Draft'], wire: ['First pass', 'Copy edit', 'Layout', 'Typing', 'Second pass'], fuse: ['Spell check', 'Fact check', 'Style check', 'Link check'], 'switch': ['Editor OK', 'Author OK', 'Legal OK', 'Release'], regulator: ['Style sheet', 'House style', 'Word limit', 'Template'], relay: ['Rewrite'], junction: ['Editing desk'], and: ['Two approvals'], or: ['Either editor'], not: ['Backup read'] },
  garden: { supply: ['Water main'], wire: ['Main line', 'Lawn pipe', 'Drip line', 'Riser', 'Hose run'], fuse: ['Line filter', 'Backflow valve', 'Check valve', 'Line screen'], 'switch': ['Zone valve', 'Timer valve', 'Hand valve', 'Shutoff valve'], regulator: ['Pressure regulator', 'Flow valve', 'Drip regulator', 'Reducing valve'], relay: ['Water pump'], junction: ['Manifold'], and: ['Feed mixer'], or: ['Tee fitting'], not: ['Backup supply'] },
  engines: { supply: ['Battery'], wire: ['Main wire', 'Harness plug', 'Handle wire', 'Frame wire', 'Engine wire'], fuse: ['Main fuse', 'Inline fuse', 'Breaker', 'Lamp fuse'], 'switch': ['Key switch', 'Seat switch', 'Blade switch', 'Stop switch'], regulator: ['Voltage regulator', 'Charge control', 'Power module', 'Control unit'], relay: ['Start relay'], junction: ['Terminal block'], and: ['Safety interlock'], or: ['Twin feed'], not: ['Idle relay'] },
  bikes: { supply: ['Rider'], wire: ['Inner cable', 'Housing', 'Frame cable', 'Cable stop', 'Link wire'], fuse: ['Shear pin', 'Cable guide', 'Master link', 'Barrel end'], 'switch': ['Left lever', 'Right lever', 'Shifter', 'Lock lever'], regulator: ['Tensioner', 'Barrel adjuster', 'Limit screw', 'Torque arm'], relay: ['Power assist'], junction: ['Cable splitter'], and: ['Linkage'], or: ['Either lever'], not: ['Return spring'] },
  motorcycles: { supply: ['Battery'], wire: ['Main wire', 'Steering plug', 'Bar harness', 'Tail harness', 'Frame wire'], fuse: ['Main fuse', 'Light fuse', 'Accessory fuse', 'Ignition fuse'], 'switch': ['Ignition', 'Bar switch', 'Clutch switch', 'Kill switch'], regulator: ['Voltage regulator', 'Converter', 'Control unit', 'Power module'], relay: ['Power relay'], junction: ['Fuse box'], and: ['Safety interlock'], or: ['Twin feed'], not: ['Backup relay'] },
  electronics: { supply: ['Power input'], wire: ['Flex cable', 'Board trace', 'Ribbon', 'Connector', 'Solder joint'], fuse: ['Board fuse', 'Protect chip', 'Filter coil', 'Line fuse'], 'switch': ['Power button', 'Side button', 'Mute switch', 'Case switch'], regulator: ['Power chip', 'Voltage chip', 'Charge chip', 'Buck chip'], relay: ['Driver chip'], junction: ['Power rail'], and: ['Main chip'], or: ['Twin feed'], not: ['Backup cell'] },
  logic: { supply: ['Control power'], wire: ['Field wire', 'Panel wire', 'Sensor wire', 'Signal wire', 'Door loop'], fuse: ['Control fuse', 'Breaker', 'Overload', 'Line fuse'], 'switch': ['Start button', 'Door switch', 'Limit switch', 'Selector'], regulator: ['Power unit', 'Signal card', 'Level shifter', 'Voltage regulator'], relay: ['Driver'], junction: ['Terminal strip'], and: ['AND gate'], or: ['OR gate'], not: ['Inverter'] },
  aviation: { supply: ['Battery'], wire: ['Main wire', 'Wing harness', 'Panel wire', 'Tail harness', 'Cabin harness'], fuse: ['Main breaker', 'Light breaker', 'Pump breaker', 'Bus breaker'], 'switch': ['Panel switch', 'Master switch', 'Overhead switch', 'Avionics switch'], regulator: ['Voltage regulator', 'Converter', 'Power unit', 'Dimmer'], relay: ['Power relay'], junction: ['Main bus'], and: ['Safety interlock'], or: ['Bus tie'], not: ['Standby relay'] },
  field: { supply: ['Main supply'], wire: ['Long cable', 'Conduit run', 'Yard cable', 'Attic cable', 'Supply wire'], fuse: ['Breaker', 'Main fuse', 'GFCI', 'Line fuse'], 'switch': ['Wall switch', 'Key switch', 'Timer', 'Selector'], regulator: ['Transformer', 'Voltage regulator', 'Converter', 'Control box'], relay: ['Power relay'], junction: ['Junction box'], and: ['Interlock'], or: ['Transfer switch'], not: ['Backup relay'] }
};
// The role a Sprint board gave a part, from the name its dress wrote.
function shpRole(dress, p) {
  var base = p.n.replace(/ ([A-Z]|\d+)$/, '');
  for (var i = 0; i < SB_ROLES.length; i++) if (dress.w[SB_ROLES[i]] === base) return SB_ROLES[i];
  return '';
}
function shpParts(shop, rig) {
  var L = SHP_PARTS[shop] || SHP_PARTS.field, dress = sbDress(shop), n = {};
  rig.parts.forEach(function (p) {
    var r = p.t === 'load' ? '' : shpRole(dress, p), a = r && L[r];
    if (!a) return;
    var k = n[r] = (n[r] || 0) + 1;
    p.n = a[(k - 1) % a.length] + (k > a.length ? ' ' + (Math.floor((k - 1) / a.length) + 1) : '');
  });
}
/* The complaint as a customer puts it: what each device does now, never what it ought to do. By skin, for one thing
   and for several: nothing reaches it, and it works although nothing should be reaching it ('it' and 'them' follow the
   count). In between, the board's own word (dim, weak, wilting) says it best. */
var SHP_SAY = {
  plumbing: [['is dry', 'are dry'], ['is running, and nobody turned it on', 'are running, and nobody turned them on']],
  kitchen: [['is not cooked', 'are not cooked'], ['is ready, and nobody started it', 'are ready, and nobody started them']],
  clinic: [['is absent', 'are absent'], ['shows up on its own', 'show up on their own']],
  network: [['is offline', 'are offline'], ['is online, and nobody connected it', 'are online, and nobody connected them']],
  process: [['is stuck', 'are stuck'], ['went through, and nobody sent it', 'went through, and nobody sent them']],
  garden: [['is bare', 'are bare'], ['is green, and nobody watered it', 'are green, and nobody watered them']],
  bike: [['does nothing', 'do nothing'], ['moves, and nobody touched it', 'move, and nobody touched them']],
  any: [['is not working', 'are not working'], ['is on, and nobody turned it on', 'are on, and nobody turned them on']]
};
function shpSay(rig, G) {
  var now = sigReadMap(G).free, ok = sigFixedMap(G).free, groups = {}, order = [], devs = 0, bad = 0;
  var say = SHP_SAY[rig.skin] || SHP_SAY.any, bare = rig.skin === 'process' || rig.skin === 'clinic';   // "Payroll", not "the payroll"
  rig.parts.forEach(function (p, i) {
    if (p.t !== 'load' || now[i] === undefined || ok[i] === undefined) return;
    devs++;
    if (now[i] === ok[i]) return;
    bad++;
    var k = now[i] && !ok[i] ? '1' : !now[i] ? '0' : '=' + sigDevWord(rig.skin, p, now[i]);
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(p.n);
  });
  if (!order.length) return '';
  var out = order.map(function (k) {
    var n = groups[k].map(function (x, j) { return bare && !j ? x : shpLc(x); }), many = n.length > 1 || /[^s]s$/.test(n[0]) ? 1 : 0;
    var names = n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] : n[0];
    return (bare ? '' : 'The ') + names + ' ' + (k.charAt(0) === '=' ? (many ? 'are ' : 'is ') + k.slice(1) : say[Number(k)][many]) + '.';
  });
  if (devs > bad) out.push('Everything else is as usual.');
  return out.join(' ');
}
// Puts a place on a board: its devices on the loads (in a seeded order, one each) and the trade's names on the parts
// between, and returns the place's name.
function shpPlace(shop, tag, rig) {
  var L = SHP_SCENES[shop] || SHP_SCENES.field, R = sbRng(hashStr('kaput-shop-place-' + shop + '-' + tag)), sc = L[sbInt(R, L.length)], names = sbShuffle(R, sc[1].slice()), k = 0;
  rig.parts.forEach(function (p) { if (p.t === 'load' && k < names.length) p.n = names[k++]; });
  shpParts(shop, rig);
  return sc[0];
}
// A name's first letter in the middle of a sentence. A name that is a proper noun keeps its capital.
function shpLc(s) { return s.length > 1 && !/^.[^ ]*[A-Z]/.test(s) && !/^(Sunday|Bluetooth)\b/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
// A job for a shop: a Sprint board in the shop's dress, broken fairly, at least par 2 (3 from step 4), told in the
// customer's words. The same shop, tag and step give the same job. { rig, par, step } or { none: true }.
function shpBuild(shop, tag, step) {
  var key = shop + '|' + tag + '|' + step, keep = tag.indexOf('day-') === 0;
  if (keep && shpCache[key]) return shpCache[key];
  var dress = sbDress(shop), minPar = step >= 4 ? 3 : 2, out = null, lim = (KS.LIMITS2 && KS.LIMITS2.story) || 200;
  for (var t = 0; t < SHP_TRIES && !out; t++) {
    try {
      var R = sbRng(hashStr('kaput-shop-' + shop + '-' + tag + '-' + step + '-' + t)), rig = sbRig(R, step, { dress: dress }), v = sbBreak(R, rig, step);
      if (!v || !v.C || !(v.par >= minPar)) continue;
      delete rig.sbTrunk; delete rig.sbHot;
      var where = shpPlace(shop, tag + '-' + t, rig), say = shpSay(rig, KS.newGame(v.C));
      if (!say) continue;
      rig.title = where.slice(0, 60);                        // the place; the complaint is the story (one line each on a phone)
      while (say.length > lim && say.lastIndexOf('. ') > 0) say = say.slice(0, say.lastIndexOf('. ') + 1);
      rig.story = say.slice(0, lim);
      var v2 = KS.validate(rig, 200000);
      if (!v2.ok) continue;
      out = { rig: rig, par: v2.par, step: step };
    } catch (e) { /* try the next seed */ }
  }
  out = out || { none: true };
  if (keep) shpCache[key] = out;
  return out;
}
/* A checkup, as Automotive's Before you buy: the customer wants the system looked over. A third of them are healthy
   and the job is to sign them off; the rest have one part failing. A time limit of half as long again as the
   engine's quickest sure check (rig.limit, needMin), as the generator's inspections have. */
var SHP_CHECK = {
  auto: 'In for a check before a long trip.', plumbing: 'The house is being sold and the buyer wants the plumbing checked.',
  electrical: 'An insurance check on the wiring.', cooking: 'The health inspector is due: go down the line before service.',
  hvac: 'The yearly service before winter.', appliance: 'A used machine, checked over before it is sold again.',
  baking: 'A trial bake before the big order.', computers: 'The network is due a check before a busy week.',
  clinical: 'A routine checkup, made up for practice.', money: 'The year-end check of the books.',
  grammar: 'A last read before it goes to print.', garden: 'A look around the yard before summer.',
  engines: 'A mower ready for the season?', bikes: 'A safety check before a long ride.', motorcycles: 'A check before a long ride.',
  electronics: 'A used device, checked before it is sold again.', logic: 'A safety test of the controls.', aviation: 'The preflight inspection.',
  field: 'A routine check on a call.' };
function shpCheck(shop, tag) {
  var dress = sbDress(shop), out = null;
  for (var t = 0; t < SHP_TRIES && !out; t++) {
    try {
      var R = sbRng(hashStr('kaput-shop-check-' + shop + '-' + tag + '-' + t)), step = R() < 0.5 ? 3 : 4, rig = sbRig(R, step, { dress: dress }), healthy = R() < 1 / 3;
      delete rig.sbTrunk; delete rig.sbHot;
      var where = shpPlace(shop, tag + '-' + t, rig);
      rig.inspect = 1;
      if (!healthy && !sbBreak(R, rig, step)) continue;
      var v = KS.validate(rig, 200000);
      if (!v.ok || !(v.par >= 2) || !(v.needMin > 0)) continue;
      rig.limit = { min: Math.max(1, Math.min(KS.LIMIT_MAX, Math.ceil(v.needMin * 1.5))) };
      rig.title = 'Checkup: ' + shpLc(where);
      rig.story = (SHP_CHECK[shop] || SHP_CHECK.field) + ' Find anything that is failing and fix it, or sign it off.';
      v = KS.validate(rig, 200000);
      if (!v.ok) continue;
      out = { rig: rig, par: v.par, healthy: healthy };
    } catch (e) { /* try the next seed */ }
  }
  return out || { none: true };
}
function shpDayStep(key) { var p = keyParts(key); return SHP_DAY_STEP[new Date(p[0], p[1], p[2]).getDay()] || 3; }
function shpDay(shop, key) { return shpBuild(shop, 'day-' + key, shpDayStep(key)); }
// Step 4 is the largest: a step 5 board (two parts a branch) is 11px over a 360x640 phone on the starter bench.
function shpSizeOf(step) { return step >= 4 ? 'Big' : step >= 3 ? 'Medium' : 'Small'; }

/* ---------- saved results ---------- */
function shpData() {
  var x = save.x.shpday, out = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  Object.keys(x).forEach(function (s) {
    if (!shpShop(s) || !x[s] || typeof x[s] !== 'object' || Array.isArray(x[s])) return;
    var days = {}, n = function (v) { v = Number(v); return v >= 0 && v < 1e6 ? Math.floor(v) : 0; };
    // The latest days up to today are kept first, so keys dated after today (a damaged or imported save, a clock set
    // back) can never push today's result out; whatever room is left goes to the nearest later days.
    var tk = todayKey(), dk = Object.keys(x[s]).filter(function (k) { return !badKey(k) && /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort();
    var dPast = dk.filter(function (k) { return k <= tk; }).slice(-SHP_KEEP), dLater = dk.filter(function (k) { return k > tk; });
    dPast.concat(dLater.slice(0, SHP_KEEP - dPast.length)).forEach(function (k) {
      var r = x[s][k];
      if (!r || typeof r !== 'object') return;
      days[k] = { stars: Math.min(3, n(r.stars)), total: n(r.total), par: n(r.par), verdict: SIG_VERDICT.hasOwnProperty(r.verdict) ? r.verdict : 'failed' };
    });
    out[s] = days;
  });
  return out;
}
// A daily's try under way or spent, in a tile's words ('' while it is untouched). The try is kept by svc-resume.js.
function shpDayState(gate) {
  var w = typeof rsDayWord === 'function' ? rsDayWord(gate, '') : '';
  return w === 'Back to the job' ? 'In progress' : w;
}
function shpToday(shop) { var D = shpData()[shop]; return D && D[todayKey()] ? D[todayKey()] : null; }
function shpRecord(g, res) {
  var s = g.src, D = shpData();
  if (!shpShop(s.shop) || !/^\d{4}-\d{2}-\d{2}$/.test(String(s.key))) return;
  D[s.shop] = D[s.shop] || {};
  if (D[s.shop][s.key]) return;                               // the first finish of the day counts
  D[s.shop][s.key] = { stars: res.stars, total: res.total, par: res.par, verdict: res.verdict };
  save.x.shpday = D;
}
// Days in a row this shop's daily was solved, ending today (or yesterday while today is open).
function shpStreak(shop) {
  var D = shpData()[shop] || {}, ok = function (r) { return !!r && r.stars > 0; }, k = todayKey(), n = 0;
  if (D[k] && !ok(D[k])) return 0;                            // today's one try was spent without a fix: the run has ended (as gdStreak)
  if (!ok(D[k])) k = gdShift(k, -1);
  while (ok(D[k]) && n < 400) { n++; k = gdShift(k, -1); }
  return n;
}

/* ---------- the kinds of job ---------- */
SIG_KINDS.shpday = {
  label: function (s) { return shpName(s.shop) + ' daily · ' + s.key + (s.practice ? ' · practice' : ''); },
  logId: function (g) { return shpName(g.src.shop) + ' daily ' + g.src.key; },
  leave: function (s) { return shpShop(s && s.shop) ? 'shop-' + s.shop : 'home'; },
  finish: function (g, res) { if (!g.src.practice) shpRecord(g, res); }
};
SIG_KINDS.shpwalk = {
  label: function (s) { return shpName(s.shop) + ' walk-in · ' + (SHP_SIZES[s.size] ? SHP_SIZES[s.size].name : 'Small'); },
  logId: function (g) { return shpName(g.src.shop) + ' walk-in'; },
  leave: function (s) { return shpShop(s && s.shop) ? 'shop-' + s.shop : 'home'; },
  buttons: function (g) { return '<button class="btn tool" data-act="shp-walk-go" data-shop="' + esc(g.src.shop) + '" data-size="' + esc(g.src.size) + '">Next walk-in</button>'; }
};

SIG_KINDS.shpcheck = {
  label: function (s) { return shpName(s.shop) + ' checkup'; },
  logId: function (g) { return shpName(g.src.shop) + ' checkup'; },
  leave: function (s) { return shpShop(s && s.shop) ? 'shop-' + s.shop : 'home'; },
  buttons: function (g) { return '<button class="btn tool" data-act="shp-check" data-shop="' + esc(g.src.shop) + '">Next checkup</button>'; }
};

/* ---------- acts ---------- */
ACT['shp-check'] = function (el) {
  var shop = shpShop(el && el.getAttribute('data-shop'));
  if (!shop) return;
  var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0, d = shpCheck(shop, String(seed));
  if (!d || d.none) { toast('Nothing came in for a check on that roll. Try again.'); return; }
  sigStart(d.rig, { kind: 'shpcheck', shop: shop, seed: seed });
};
ACT['shp-day'] = function (el) {
  var shop = shpShop(el && el.getAttribute('data-shop')), key = todayKey();
  if (!shop) return;
  if (shop === 'auto') { go('garage-daily'); return; }
  // The tile was drawn on an earlier day (left open over midnight): it shows that day's stars or state, and would
  // start the new day's one real try with nothing said. Draw today's tiles and say so; nothing is started (as
  // Today's job, src/ext/signal.js, and the Garage daily, src/ext/gdaily.js).
  if (typeof sigDrawnDay === 'string' && sigDrawnDay && sigDrawnDay !== key) { toast('A new day has started. Here is today’s job.'); render(); return; }
  var d = shpDay(shop, key);
  if (!d || d.none) { toast('No job came in today. Try a walk-in.'); return; }
  var practice = sigDayGate('shpday-' + shop, key, !!shpToday(shop));
  sigStart(JSON.parse(JSON.stringify(d.rig)), { kind: 'shpday', shop: shop, key: key, practice: practice });
};
ACT['shp-walk'] = function (el) { var shop = shpShop(el && el.getAttribute('data-shop')); if (shop) { app.shpWalk = shop; render(); } };
ACT['shp-walk-close'] = function () { if (app.shpWalk) { app.shpWalk = ''; render(); } };
ACT['shp-walk-go'] = function (el) {
  var shop = shpShop(el && el.getAttribute('data-shop')), size = el && el.getAttribute('data-size');
  if (!shop || !SHP_SIZES.hasOwnProperty(size)) return;
  app.shpWalk = '';
  var seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  if (shop === 'auto' && window.KaputBlocks) {
    var lv = { s: 1, m: 2, l: 3 }[size], R = window.KaputBlocks.generateSystem('car', seed, lv);
    if (R && R.ok) { sigStart(R.rig, { kind: 'shpwalk', shop: shop, size: size, seed: seed }); return; }
  }
  var d = shpBuild(shop, 'walk-' + seed, SHP_SIZES[size].step);
  if (!d || d.none) { toast('Nobody walked in on that roll. Try again.'); render(); return; }
  sigStart(d.rig, { kind: 'shpwalk', shop: shop, size: size, seed: seed });
};
// Sprint on this shop's boards: the run is dressed in it, whether or not it is the player's own shop.
ACT['shp-sprint'] = function (el) {
  var shop = shpShop(el && el.getAttribute('data-shop'));
  if (!shop) return;
  var r = app.tri;
  if (r && !r.active) app.tri = null;
  app.triVisit = shop; app.triDress = 'mine'; app.triType = 'tri';
  go('sprint');
};
// A visit lasts while Sprint is on screen (or a run is going).
AFTER_RENDER.push(function () { if (app.triVisit && app.screen !== 'sprint' && !(app.tri && app.tri.active)) app.triVisit = ''; });

/* ---------- on the shop's page ---------- */
// Four tiles under the shop's heading: the day's job, a walk-in, a checkup, Sprint here.
function shpStripHTML(shop) {
  if (!shpShop(shop)) return '';
  var day, rec, dsub;
  if (shop === 'auto') {
    rec = typeof gdData === 'function' ? gdData().days[todayKey()] : null;
    dsub = rec ? shellStars(rec.stars) : shpDayState('gdaily') || 'Garage car';
    day = '<button class="shp-tile" data-act="go" data-to="garage-daily"><span class="shp-t">Daily</span><span class="shp-m">' + dsub + '</span></button>';
  } else {
    rec = shpToday(shop);
    var st = shpStreak(shop);
    dsub = rec ? shellStars(rec.stars) + (st > 1 ? ' · ' + st + ' days' : '') : shpDayState('shpday-' + shop) || shpSizeOf(shpDayStep(todayKey())) + ' today';
    day = '<button class="shp-tile" data-act="shp-day" data-shop="' + esc(shop) + '" title="One job a day for everyone in this shop. The first try counts."><span class="shp-t">' + 'Daily' + '</span><span class="shp-m">' + dsub + '</span></button>';
  }
  var n = 0;
  try { n = (triData().shops || {})[shop] || 0; } catch (e) { n = 0; }
  var t = typeof triTier === 'function' ? triTier(n) : { name: '' };
  return '<div class="shp-strip" role="group" aria-label="In the shop">' + day +
    '<button class="shp-tile" data-act="shp-walk" data-shop="' + esc(shop) + '" title="A new customer, a new job, as often as you like."><span class="shp-t">Walk-in</span><span class="shp-m">A new job</span></button>' +
    '<button class="shp-tile" data-act="shp-check" data-shop="' + esc(shop) + '" title="Look a system over against the clock: fix what is failing, or sign it off."><span class="shp-t">Checkup</span><span class="shp-m">Timed</span></button>' +
    '<button class="shp-tile" data-act="shp-sprint" data-shop="' + esc(shop) + '" title="Sprint on boards in this shop’s parts."><span class="shp-t">Sprint</span><span class="shp-m">' + (t.name || (n + ' right')) + '</span></button></div>';
}
function shpWalkSheet() {
  var shop = shpShop(app.shpWalk);
  if (!shop) return '';
  var car = shop === 'auto' && !!window.KaputBlocks;
  var body = '<p class="muted">Someone walks into ' + esc(shpName(shop)) + ' with a problem. A new job every time.</p><div class="shp-sizes">' +
    Object.keys(SHP_SIZES).map(function (k) {
      return '<button class="row" data-act="shp-walk-go" data-shop="' + esc(shop) + '" data-size="' + k + '"><span class="row-title">' + SHP_SIZES[k].name + '</span><span class="row-desc">' + (car ? SHP_CAR_LINES[k] : SHP_SIZES[k].line) + '</span></button>';
    }).join('') + '</div>';
  return fitSheet('shp-walk-close', 'Walk-in', body, 'shp-walk-sheet');
}
