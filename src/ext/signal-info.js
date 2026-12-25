/* signal-info: "About this part", the manual page for one part or module, opened from the tray. It answers four
   questions in order: what is this thing in the real world, what is it for in this system (the job's own manual),
   what should it be doing right now, and how can it fail. It never says whether this part is the broken one. The
   healthy reading (as in the manual's test point table) is shown here only with Coach on; with Coach off the page
   points to the manual instead, so nothing on the bench says what a reading should be.
   SIG_INFO[skin][type] is the real-world explanation; a skin without its own entry for a type uses electric's when
   the skin is electrical (car), and otherwise shows only the behaviour line. */
var SIG_INFO = {
  electric: {
    supply: 'A power supply: a battery, a wall adapter, the house supply. It is where the electricity in this system comes from, and everything else depends on it.',
    clock: 'An oscillator: a small circuit that switches on and off at a steady rate, many times a second. Timers, computers and anything that counts need one.',
    wire: 'A conductor: a cable, a lead, a circuit-board track or a connector. It should pass along whatever it gets. In real life most wire faults are at the ends: a loose terminal, a corroded pin, a crimp that has let go.',
    'switch': 'A switch: a contact you open or close by hand. Closed, it passes power on; open, it passes nothing. Its contacts wear, pit and get dirty with use.',
    fuse: 'A fuse: a deliberately weak link. When too much current flows it melts, cutting the circuit so the wires do not overheat. A blown fuse is usually a sign of something else drawing too much.',
    regulator: 'A voltage regulator: it takes a supply that may wander up and down and holds its output steady. Because it hides a low or high input, the parts after it can look fine while the feed before it is not.',
    buffer: 'A driver: a stage that takes a weak signal and brings it back to full strength, so it can run the next thing in line.',
    filter: 'A filter: it smooths out noise and ripple. It also softens sharp, fast edges, which is why a clock that passes through one comes out rounded.',
    divider: 'A divider: it counts pulses and passes on one for every few it receives, so a fast clock comes out slower.',
    and: 'An AND gate: it gives an output only when both of its inputs are present. Interlocks work this way: the machine runs only when the guard is shut and the start button is pressed.',
    or: 'An OR gate: it gives an output when either input is present. Backup feeds work this way: whichever source is live keeps the load running.',
    not: 'An inverter: its output is the opposite of its input. Warning lights often work this way: they come on when the signal they watch goes away.',
    load: 'A load: the thing that does the work, a lamp, a motor, a heater, a speaker. It is also how most problems are first noticed, because it is what the user sees.',
    meter: 'A gauge or indicator: a panel reading that shows the signal at one point. It is a free look inside the system, so read it before spending a test.',
    limit: 'A limit or cut-out: it passes power until the level goes past its setting, then trips, waits and resets. If something feeds it too much, it keeps cycling.',
    sensor: 'A sensor: it measures something (temperature, pressure, level) and reports it as a steady signal for other parts to act on.'
  },
  car: {
    supply: 'In a car this is the battery, or the alternator once the engine runs. The battery starts the car; the alternator charges it and powers everything while driving.',
    wire: 'A car wire, cable or connector. Under the hood they live with heat, water, salt and vibration, so corrosion at a terminal and a wire rubbed through on a bracket are everyday faults.',
    'switch': 'A switch in a car: the key, a stalk on the steering column, a door switch, a dashboard button. Many only send a small signal, and a relay switches the real current.',
    fuse: 'A car fuse, in the fuse box under the dash or the hood. A fuse that blows again straight after you replace it is telling you there is a short somewhere after it.',
    regulator: 'In a car the voltage regulator controls the alternator, holding the charging voltage near 14 volts at any engine speed. Too low and the battery goes flat; too high and bulbs and electronics burn out.',
    buffer: 'A relay: an electrically worked switch. A small current from the key or the engine computer closes a heavy contact that carries the big current to the starter, the fan or the lamps.',
    and: 'A relay that needs two things at once: power on its contact and a command on its coil. The radiator fan relay works this way: fused power, plus the computer saying the engine is hot.',
    load: 'Something in the car that does the work: the starter motor, the radiator fan, the wiper motor, a lamp, the radio. It is where the driver notices the problem, which is not always where the problem is.',
    meter: 'A dash gauge or warning light: the volt gauge, the temperature gauge, the dash lights. A free look at one point in the system, before you lift the hood.',
    limit: 'A circuit breaker or thermal cut-out: it opens when too much flows or it gets too hot, then resets once it cools. A motor that runs, stops and runs again often has one doing its job.',
    sensor: 'A sensor reporting to the engine computer: coolant temperature, oil pressure, throttle position. Most run from a shared 5 volt reference, so one shorted sensor can upset the rest.'
  }
};
SIG_INFO.plumbing = {
  supply: 'The water source: the main from the street, a well pump or a storage tank. Everything after it depends on its pressure.',
  clock: 'A pulser: a timer-driven valve or pump that sends water in regular bursts, like an irrigation controller.',
  wire: 'A pipe or fitting. It should pass on whatever flows into it. Most real pipe faults are at joints and fittings: scale narrowing the bore, a joint drawing air, a pipe split by frost.',
  'switch': 'A valve you open or close by hand, like a stop tap or an isolation valve. Shut, it passes nothing; open, it passes everything. Old valves stick, seize and let by.',
  fuse: 'A safety valve: it shuts off the flow if something goes badly wrong after it, so a burst does not flood the building.',
  regulator: 'A pressure-reducing valve: it takes street pressure, which wanders, and holds the house side steady. Because it evens things out, the taps after it can look fine while the supply before it is weak.',
  buffer: 'A booster pump: it takes a weak flow and brings it back up to full pressure, for upper floors or long runs.',
  filter: 'A surge tank or accumulator: a cushion of air that smooths out surges and hammering in the pipes.',
  divider: 'A pulse divider: it passes on one burst for every few it receives, so a fast cycle comes out slower.',
  and: 'An interlock: water passes only when both conditions are met, like a boiler that fires only with water pressure and a call for heat.',
  or: 'A check tee: two supplies joined so that whichever has pressure keeps the outlet running, with check valves stopping backflow.',
  not: 'A bypass: it opens when the main line goes quiet, so something still gets water when the normal route stops.',
  load: 'An outlet: a tap, a shower, a vent or a radiator. It is where the problem is noticed, which is not always where the problem is.',
  meter: 'A pressure gauge: a dial on the pipe that shows the pressure at that point. A free look inside the system.',
  limit: 'A relief valve: it opens when pressure climbs past its setting, dumps some, and closes again. If it keeps lifting, something is feeding it too much.',
  sensor: 'A flow or pressure sensor: it measures what passes and reports it to a controller or a display.'
};
SIG_INFO.network = {
  supply: 'The source of traffic: an internet connection, a server, or the users sending requests.',
  clock: 'A heartbeat: a regular signal one system sends so the others know it is alive, like a keep-alive or a health check.',
  wire: 'A link: a cable, a Wi-Fi hop or a connection between two services. It should pass on what it gets. In real life, links fail at the ends: a bad port, a loose plug, a mismatched setting.',
  'switch': 'A toggle: a setting that turns a route or a service on or off, like a feature flag or a port that is enabled or disabled.',
  fuse: 'A failsafe or circuit breaker in software: it cuts a connection off when the other side keeps failing, so one broken service does not drag down the rest.',
  regulator: 'A traffic shaper: it holds the rate of traffic steady whatever comes in. Because it evens things out, what is after it can look fine while what is before it is struggling.',
  buffer: 'A repeater or proxy: it takes weak or slow traffic and sends it on at full strength.',
  filter: 'A jitter buffer: it holds packets for a moment so they come out evenly spaced, as video calls do.',
  divider: 'A rate divider: it passes on one heartbeat for every few it receives.',
  and: 'A join: it needs both inputs before it can answer, like a page that needs the database and the login service.',
  or: 'Failover: two routes to the same place, and whichever is up carries the traffic.',
  not: 'A standby: it takes over only when the main system goes quiet.',
  load: 'An endpoint: a user, a page or a service at the end of the line. It is where the complaint comes from, which is not always where the problem is.',
  meter: 'A monitor: a dashboard tile or a status light that shows the traffic at one point. A free look inside.',
  limit: 'A rate limiter: it lets traffic through up to a limit, then holds it back and lets it go again, so traffic stops and starts.',
  sensor: 'A probe: a check that measures what passes at one point and reports it.'
};
SIG_INFO.process = {
  supply: 'The intake: where work comes in, like orders, requests, forms or timesheets.',
  clock: 'A scheduler: something that sends work on at fixed times, like a nightly job or a monthly payroll run.',
  wire: 'A handoff: the point where work passes from one person, team or system to the next. Most real process faults are at handoffs: an email that is not read, a file in the wrong folder, a form with the wrong field.',
  'switch': 'A hold: a decision that lets work through or stops it, like a manager pausing a batch.',
  fuse: 'A checkpoint: a check that stops everything when something looks badly wrong.',
  regulator: 'A leveler: a step that sends work on at a steady pace whatever arrives, like a team that always processes a fixed number a day. Because it evens things out, what is after it can look fine while what is before it is struggling.',
  buffer: 'An expediter: someone who takes work that is running slow and pushes it through at the normal pace.',
  filter: 'A smoothing queue: an inbox where bursts of work wait so they come out evenly.',
  divider: 'A batcher: it collects several items and sends them on together, so work comes out less often.',
  and: 'A sign-off: work goes on only when two things are both in place, like a request and its approval.',
  or: 'Either route: two ways for work to get through, and either one is enough.',
  not: 'A backup step: someone who picks work up only when the usual route has gone quiet.',
  load: 'The output: what the customer or the next team actually gets. It is where problems are noticed, which is not always where they start.',
  meter: 'A tally: a count or a report at one point in the process. A free look inside.',
  limit: 'An approval cap: work above a limit is held back for a while and then released, so it keeps stopping and starting.',
  sensor: 'A counter: a step that counts what passes and reports the number.'
};
var SIG_INFO_ELECTRICAL = { electric: 1, car: 1, aircraft: 1, phone: 1, hvac: 1 };
SIG_INFO.phone = {
  supply: 'The power source: the charger when it is plugged in, the battery when it is not.',
  wire: 'A connection inside the phone: a ribbon cable with a snap connector, a trace on the board, the charging port. Drops and pocket lint are hard on them.',
  regulator: 'A power management chip: it turns the battery or charger into the steady supply everything else needs.',
  buffer: 'A driver chip: it takes a signal and drives a part with it at full strength, like the backlight or the charging circuit.',
  load: 'Something you can see or hear: the screen, the speaker, the vibration motor, the battery icon. It is where the problem shows.',
  meter: 'An indicator: a charger light, a battery icon, a diagnostics screen. A free look at one point.'
};
SIG_INFO.kitchen = {
  supply: 'An ingredient or a source of heat: the flour, the yeast, the gas. What the dish is made from, or cooked with.',
  clock: 'A timer: it marks when things happen, like a prove or a bake.',
  wire: 'A step in the recipe: blooming the yeast, proving the dough, whisking, simmering. Each step passes the dish on to the next, and most failures happen in one of them.',
  'switch': 'A burner: on, it gives heat; off, nothing.',
  fuse: 'A food safety check: it stops the dish if something is unsafe.',
  regulator: 'A control that holds heat steady: an oven dial, a flame control, a thermostat. Because it evens things out, what comes after it can look fine while what goes in is not.',
  buffer: 'Extra heat or extra effort that brings something that is lagging back up to normal.',
  filter: 'A sieve or a strainer: it smooths out lumps.',
  and: 'A step that needs two things together: dough needs both yeast and flour; a sauce needs both heat and whisking.',
  load: 'The dish: what goes to the table, and where the problem is noticed.',
  meter: 'A thermometer or a gauge: a free look at how hot something is.'
};
SIG_INFO.aircraft = {
  supply: 'The aircraft battery: it starts the engine and runs everything until the alternator takes over. On the ground with the engine off, it is the only source.',
  'switch': 'A cockpit switch: the master, the avionics master, the light switches. Each one powers one circuit, and a preflight switches each on in turn to see it work.',
  fuse: 'A circuit breaker on the panel. It pops out when a circuit draws too much. A pilot may reset it once; if it pops again, the circuit stays off until it is fixed.',
  wire: 'Aircraft wiring runs through the wings and fuselage, past moving controls and through vibration. Chafing against a bracket and corroded connectors are the classic faults.',
  load: 'Something that does a job: a light, the radio, the pitot heater, the fuel pump. On a preflight you switch it on and see, or feel, that it works.',
  meter: 'A panel instrument: the volt gauge, the ammeter. A free look at the electrical system from the pilot seat.'
};

/* ---------- what a reading means ----------
   In plain words, for each kind of system: what a load or gauge showing nothing, a little, the normal amount, too
   much or an unsteady amount tells you; and what each pattern on the scope tells you. These explain a reading. They
   never say what it should be at that point: that stays in the manual. */
var SIG_MEANS = {
  electric: {
    levels: ['No voltage is getting through to it, or the part itself has failed.', 'It is getting less than full voltage: something on the way is losing some, or the source itself is low.',
      'It is getting full, normal voltage.', 'It is getting more than normal voltage. Too much voltage runs parts hot and burns them out.'],
    unsteady: 'The voltage is not steady. That is right for a part run by pulses; anywhere else it means a contact keeps breaking, or something is putting electrical noise on the line.',
    shapes: ['Steady, the way a healthy supply delivers it.', 'Clean square pulses at a regular rate, the way a timer or a computer sends them.',
      'Pulses with soft, rounded edges: something is slowing the switching, like a filter or a weak driver.', 'Ripple: the voltage is rough instead of smooth. Common causes are a failing alternator diode, a dried-out filter capacitor or a poor ground.',
      'Dropouts: the voltage keeps vanishing for an instant. A loose, corroded or cracked contact does this.', 'Pulses arriving at a lower rate than they started out: something is dividing or slowing them.']
  },
  plumbing: {
    levels: ['No water is reaching it, or it is blocked itself.', 'The flow is weak: something on the way is restricting it, or the supply pressure is low.',
      'It is getting full, normal flow.', 'It is getting more pressure than normal. Too much pressure strains joints and seals.'],
    unsteady: 'The flow is not steady. That is right for a part fed in bursts; anywhere else it means air in the line, a joint drawing air, or a pump hunting.',
    shapes: ['A steady flow.', 'Regular pulses, the way a timed pump or valve sends them.', 'Pulses that have been damped and spread out.', 'Surging: the flow rises and falls, often from air or a pump that cannot settle.',
      'Sputtering: the flow keeps breaking up, the sign of a joint drawing air or a part letting go.', 'Pulses arriving at a slower rate than they started out.']
  },
  network: {
    levels: ['No traffic is getting through to it.', 'Traffic arrives slower than normal: congestion, a degraded link or retries somewhere on the way.',
      'Traffic arrives at the normal rate.', 'More traffic arrives than normal. Too much traffic can swamp whatever comes next.'],
    unsteady: 'The traffic is not stable. That is right for a heartbeat; anywhere else it means jitter or lost packets on a flaky link or an overloaded device.',
    shapes: ['Steady traffic.', 'A regular heartbeat.', 'A heartbeat that arrives late.', 'Jitter: the timing wobbles, usually from congestion or an overloaded device.', 'Packet loss: some packets never arrive. Bad links and full queues do this.', 'A heartbeat at a slower rate than it started.']
  },
  process: {
    levels: ['Nothing is arriving at it, or the work has stopped right here.', 'Work arrives slower than normal: a step on the way is slow, short of people, or stuck.',
      'Work arrives at the normal pace.', 'More work arrives than normal. Too much at once swamps the next step.'],
    unsteady: 'Work does not arrive evenly. That is right for work sent in batches; anywhere else it means items going missing or a step working in fits and starts.',
    shapes: ['A steady stream of work.', 'Regular batches, the way a schedule sends them.', 'Batches that arrive late.', 'An erratic pace: work arrives in bursts and gaps.', 'Items going missing: some work never comes out the other side.', 'Batches on a slower cycle than they started.']
  }
};
SIG_MEANS.car = SIG_MEANS.electric;
SIG_MEANS.aircraft = SIG_MEANS.electric;
SIG_MEANS.phone = SIG_MEANS.electric;
SIG_MEANS.kitchen = {
  levels: ['Nothing has come through to it: a step before it is missing.', 'It is underdone: something on the way fell short, or what went in was not enough.',
    'It is just right.', 'It is overdone: more went in than the recipe wants.'],
  unsteady: 'It is uneven. That is right for things done in batches; anywhere else it means lumps, patches, or heat that comes and goes.',
  shapes: ['Even and smooth.', 'In regular batches.', 'Batches that come late.', 'Lumpy: something surges or splits as it goes.', 'Patchy: parts of it are missing or uncooked.', 'Slow to set: it takes longer than it should to come together.']
};
SIG_MEANS.hvac = {
  levels: ['No heating or cooling reaches it, or the part itself has failed.', 'It gets less than it should: dirt, low charge or a weak part on the way, or the source itself is short.',
    'It gets the right amount: on target.', 'It gets more than it should. Overshooting wastes energy and strains parts.'],
  unsteady: 'It is not steady. That is right for a part that runs in cycles; anywhere else it means a flame, a contact or a valve that keeps dropping out.',
  shapes: ['Steady.', 'Clean on and off cycles, the way a thermostat calls for heat or cooling.', 'Cycles that are slow to respond: something sluggish is in the way.',
    'Hunting: the output wanders up and down, often a control that cannot settle.', 'Dropping out: it keeps stopping for a moment. A weak flame sensor or a loose contact does this.', 'Long cycles: it runs less often than it started.']
};
SIG_MEANS.clinic = {
  levels: ['Nothing is getting through: something before it has stopped.', 'It is lower than normal: something on the way is underactive, or the supply is short.',
    'It is in the normal range.', 'It is higher than normal: something on the way is overactive.'],
  unsteady: 'It is irregular. That is right for something with a rhythm; anywhere else it means it keeps dropping out or swinging.',
  shapes: ['Steady.', 'A regular rhythm.', 'A damped rhythm: something is slowing the response.', 'Erratic: it swings up and down.', 'Dropping out: it keeps failing for a moment.', 'A rhythm slower than it started.']
};
SIG_MEANS.garden = {
  levels: ['Nothing reaches it: something before it is cut off.', 'Too little reaches it: something on the way is starved or restricted.',
    'Enough reaches it.', 'Too much reaches it. Too much water or food harms plants as surely as too little.'],
  unsteady: 'It is patchy. That is right for watering on a timer; anywhere else it means something keeps missing.',
  shapes: ['Steady.', 'Regular cycles, the way a timer waters.', 'Cycles that come late.', 'Erratic: it swings up and down.', 'Gaps: some of it never arrives.', 'Cycles slower than they started.']
};
SIG_MEANS.bike = {
  levels: ['Nothing gets through: something before it is broken or disconnected.', 'Too little gets through: a cable has stretched, a part is worn, or something drags.',
    'The right amount gets through.', 'Too much gets through: something is set too tight.'],
  unsteady: 'It is rough. That is right for something that clicks in steps; anywhere else it means grinding or skipping on the way.',
  shapes: ['Smooth.', 'Clean clicks in time, the way an indexed shifter moves.', 'Soft, mushy clicks: something is worn.', 'Grinding: grit or wear in the way.', 'Skipping: it slips for a moment and catches again.', 'Clicks slower than they started.']
};
SIG_MEANS.text = {
  levels: ['Nothing gets through: a word or a clause before it is missing.', 'It reads wrong: something on the way is in the wrong form, or attached to the wrong word.',
    'It reads right.', 'It is overdone: more words than the sense needs.'],
  unsteady: 'The reader stumbles. That is right for a list or a beat; anywhere else it means choppy punctuation or a dropped word.',
  shapes: ['Plain, smooth prose.', 'A clean rhythm, the way a list or a series reads.', 'A stiff rhythm: something makes the beat awkward.', 'Choppy: punctuation breaks the flow.', 'Gaps: a small word is missing.', 'A slower rhythm than it started.']
};
function sigMeans(skin) { return Object.prototype.hasOwnProperty.call(SIG_MEANS, skin) ? SIG_MEANS[skin] : SIG_MEANS.electric; }
/* The texts of these skins speak of one thing, voltage or water. A part that reads in its own terms there (fuel, spark,
   air, gas: a kind with its own level words in signal-tools.js), or an output fed straight by one, is not explained in
   volts or water: an engine starved of fuel is not "getting less than full voltage". It gets the same explanation with
   the medium left out. Without a part, the skin's text as before. */
var SIG_MEANS_PLAIN = {
  levels: ['Nothing is getting through to it, or the part itself has failed.', 'It is getting less than normal: something on the way is losing some, or the source itself is low.',
    'It is getting the full, normal amount.', 'It is getting more than normal. Too much strains parts and wears them out.'],
  unsteady: 'It is not steady. That is right for a part run by pulses; anywhere else it means something on the way keeps cutting in and out, or runs rough.',
  shapes: ['Steady.', 'Clean pulses at a regular rate.', 'Pulses with soft, rounded edges: something is slowing them down.', 'Rough: it wavers instead of staying smooth.',
    'Dropouts: it keeps vanishing for an instant.', 'Pulses arriving at a lower rate than they started out: something is dividing or slowing them.']
};
var SIG_MEANS_ONE_MEDIUM = { car: 1, aircraft: 1, phone: 1, plumbing: 1 };
function sigMeansOther(skin, part, parts) {
  if (!part || typeof part !== 'object' || SIG_MEANS_ONE_MEDIUM[skin] !== 1) return false;
  if (sigKindFor(skin, part, 'levels')) return true;
  if (!sigIsOut(part.t) || !Array.isArray(parts) || !Array.isArray(part.i)) return false;
  for (var k = 0; k < part.i.length; k++) { var f = parts[part.i[k]]; if (f && typeof f === 'object' && sigKindFor(skin, f, 'levels')) return true; }
  return false;
}
function sigMeansFor(skin, part, parts) { return sigMeansOther(skin, part, parts) ? SIG_MEANS_PLAIN : sigMeans(skin); }
// A free reading k on a load or gauge (level * 2 + unsteady), in words.
function sigMeansFree(skin, k, part, parts) {
  var M = sigMeansFor(skin, part, parts), lv = k >> 1;
  return M.levels[lv] + (lv && (k & 1) ? ' ' + M.unsteady : '');
}
function sigMeansCode(skin, code, part, parts) {
  var M = sigMeansFor(skin, part, parts), lv = code >> 3;
  return M.levels[lv] + (lv ? ' ' + M.shapes[code & 7] : '');
}
// Under the reading in the tray: what the most detailed reading taken at part i means.
// A meter or scope on a part reads what comes out of it, so a measured point is described as what it carries.
function sigMeansPoint(sk, lv, part) {
  var W = sigW(sk), L = part ? sigLevelWords(sk, part) : null;
  return lv === 0 ? 'Nothing comes out of this point.' : 'It reads “' + (L ? L[lv] : W.levels[lv]) + '” here' + (lv === 1 ? ', which is less than normal.' : lv === 3 ? ', which is more than normal.' : ', which is the normal level.');
}
function sigMeansHTML(g, i, R) {
  var sk = g.rig.skin, t, P = g.rig.parts, out = sigIsOut(P[i].t), M = sigMeansFor(sk, P[i], P);
  if (R.scope[i] !== undefined) t = out ? sigMeansCode(sk, R.scope[i], P[i], P) : sigMeansPoint(sk, R.scope[i] >> 3, P[i]) + (R.scope[i] >> 3 ? ' ' + M.shapes[R.scope[i] & 7] : '');
  else if (R.meter[i] !== undefined) t = (out ? M.levels[R.meter[i]] : sigMeansPoint(sk, R.meter[i], P[i])) + (R.meter[i] ? ' The ' + esc(sigTool(sk, 'meter', P[i])) + ' shows only the level, not the pattern.' : '');
  else if (R.free[i] !== undefined) t = sigMeansFree(sk, R.free[i], P[i], P);
  return t ? '<p class="sig-means"><b>What this tells you.</b> ' + esc(t) + '</p>' : '';
}
// The ticket's "On the bench now": every load and gauge, what it shows, and what that means. Only what anyone can
// see from the outside, in words; it never compares with a healthy system.
function sigBenchNowHTML(g) {
  var G = g.G, C = G.C, P = g.rig.parts, sk = g.rig.skin, W = sigW(sk), R = sigReadMap(G), rows = '';
  C.free.forEach(function (i) {
    var k = R.free[i];
    if (k === undefined) return;
    var word = (P[i].t === 'meter' ? 'reads ' : '') + sigDevWord(sk, P[i], k);      // a gauge reads high; a lamp glows too strong
    // The word for unsteady is the part's own where it has a look (sigWords on the board says the same): a motor runs
    // uneven, a heater comes and goes. A dish that came out right but uneven has one word for both already.
    var F = sigLook(sk, P[i]), odd = F && F.dish && k === 5 ? '' : F && F.odd ? F.odd : W.flicker;
    rows += '<li><b>' + esc(P[i].n) + '</b> <span class="chip">' + esc(word) + ((k >> 1) && (k & 1) && odd ? ', ' + esc(odd) : '') + '</span> <span class="muted">' + esc(sigMeansFree(sk, k, P[i], P)) + '</span></li>';
  });
  return rows ? '<section class="sig-now"><h4>On the bench now: what you can see</h4><ul>' + rows + '</ul></section>' : '';
}
// After the job: what else the one fault changed, and which of it anyone could see.
function sigWhyHTML(g) {
  var G = g.G, C = G.C, P = g.rig.parts, sk = g.rig.skin, W = sigW(sk), base = C.cfg0 * C.n, c = g.cul;
  if (!c || C.trueH < 0) return '';
  var T = C.hyps[C.trueH].sig, changed = [], shown = [];
  for (var i = 0; i < C.n; i++) {
    if (i === c.p || T[base + i] === C.healthy[base + i]) continue;
    changed.push(sigPN(g.rig, P[i].n));
    if (C.free.indexOf(i) >= 0) {
      var k = KS.coarse(T[base + i]), kh = KS.coarse(C.healthy[base + i]);
      if (k !== kh) shown.push('<li><b>' + sigPN(g.rig, P[i].n) + '</b>: ' + esc(k & 1 ? sigWords('free', k, sk, P[i]) : sigWords('free', k, sk, P[i]).replace(', ' + sigW(sk).steady, '')) + '</li>');
    }
  }
  if (!changed.length) return '';
  var lead = KS.MODES[c.mode] === 'short'
    ? '<b>' + sigPN(g.rig, P[c.p].n) + '</b> dragged down the line that feeds it, and everything else on that line: '
    : '<b>' + sigPN(g.rig, P[c.p].n) + '</b> was the only bad part. ' + (changed.length === 1 ? 'This read wrong because of it: ' : 'These read wrong because of it: ');
  return '<section class="sig-why"><h3>What else it affected</h3><p>' + lead + sigAnd(changed) + '.</p>' +
    (shown.length ? '<p>What you could see:</p><ul>' + shown.join('') + '</ul>' : '') + '</section>';
}
/* The texts of these skins speak of one thing: electricity, or water. A part that carries something else there (fuel
   or spark on a car, air or the call for heat on a furnace drawn with pipes) has a kind in signal-tools.js that gives
   it its own reading words and its own name for this type. Its "What it is" would be wrong (a fuel tank called the
   battery), so it is left out and the page goes on from the kind's own words under "How it behaves". Outputs keep the
   skin's text: what does the work is the same thing whatever feeds it. Without a part, the skin's text as before. */
var SIG_INFO_ONE_MEDIUM = { electric: 1, car: 1, aircraft: 1, phone: 1, hvac: 1, plumbing: 1 };
function sigInfoOther(skin, t, part, parts) {
  if (!part || typeof part !== 'object' || SIG_INFO_ONE_MEDIUM[skin] !== 1 || sigIsOut(t)) return false;
  if (sigKindFor(skin, part, 'levels') && sigKindFor(skin, part, 'types', t)) return true;
  if (skin !== 'hvac') return false;
  if (sigInfoHvacOther(part)) return true;
  // A source that feeds only such parts (a blower pushing air into the filter) is no battery either.
  if (t !== 'supply' || !Array.isArray(parts)) return false;
  var at = parts.indexOf(part), fed = 0;
  for (var k = 0; at >= 0 && k < parts.length; k++) {
    var q = parts[k];
    if (!q || typeof q !== 'object' || !Array.isArray(q.i) || q.i.indexOf(at) < 0) continue;
    if (!sigInfoHvacOther(q)) return false;
    fed++;
  }
  return fed > 0;
}
/* A furnace has no text of its own: its controls are electrical and take the electrical one. What reads there in air
   or gas (its own level words), or is measured with anything but the multimeter its controls get (an airflow meter, a
   gauge set, a manometer, a thermometer), carries something else, whether or not its kind names this type: a filter
   is no conductor. */
function sigInfoHvacOther(part) {
  return !!sigPartName(part) && (!!sigKindFor('hvac', part, 'levels') || sigToolFor('hvac', 'meter', part) !== 'multimeter');
}
function sigInfoText(skin, t, part, parts) {
  if (sigInfoOther(skin, t, part, parts)) return '';
  var own = SIG_INFO[skin] && Object.prototype.hasOwnProperty.call(SIG_INFO[skin], t) ? SIG_INFO[skin][t] : '';
  if (own && own !== SIG_INFO.electric[t]) return own;
  var txt = own || (SIG_INFO_ELECTRICAL[skin] ? SIG_INFO.electric[t] || '' : '');
  if (!txt || !Object.prototype.hasOwnProperty.call(SIG_INFO_PLAIN, t)) return txt;
  // Gate names belong to the shops that teach them (sigFormal): everywhere else the page says what the part needs,
  // as its chip does. A part with more than two inputs needs all of them, not both.
  if (typeof sigFormal !== 'function' || !sigFormal()) txt = SIG_INFO_PLAIN[t];
  if (part && typeof part === 'object' && KS.mainIns(part) > 2) txt = txt.replace('both of its inputs are', 'all of its inputs are').replace('either input is', 'any of its inputs is');
  return txt;
}
var SIG_INFO_PLAIN = {
  and: 'An interlock: it gives an output only when both of its inputs are present. The machine runs only when the guard is shut and the start button is pressed.',
  or: 'A part with more than one feed: it gives an output when either input is present. Backup feeds work this way: whichever source is live keeps the load running.',
  not: 'A part that does the opposite of what it watches: its output comes on when its input goes away. Warning lights often work this way: they come on when the signal they watch goes away.'
};
// What part i should be doing right now: the healthy reading at the current switch setting.
function sigShouldRead(g, i) {
  var G = g.G, C = G.C, code = C.healthy[G.cfg * C.n + i], sk = g.rig.skin, P = g.rig.parts;
  var s = 'In a healthy system, at the switch setting now, it carries ' + sigWords('scope', code, sk, P[i]) + '.';
  if (sigIsOut(P[i].t)) s += ' It should show ' + sigWords('free', KS.coarse(code), sk, P[i]) + '.';
  return s;
}
function sigPartInfoHTML(g, i) {
  var rig = g.rig, p = rig.parts[i], sk = rig.skin, X = sigManualExtra(rig), here = sigOwn(X.parts, String(i)), real = sigInfoText(sk, p.t, p, rig.parts);
  var C = g.G.C, mi = C.modOf[i], h = '<section class="sig-info" aria-label="About ' + esc(p.n) + '"><div class="tray-head"><h3>About ' + esc(p.n) + '</h3>' +
    '<span class="chip">' + esc(sigTypeName(sk, p.t, p)) + '</span><button class="btn small quiet" data-act="sig-info">Close</button></div>';
  if (real) h += '<p class="sig-info-k">What it is</p><p>' + esc(real) + '</p>';
  if (here) h += '<p class="sig-info-k">In this system</p><p>' + esc(here) + '</p>';
  h += '<p class="sig-info-k">How it behaves</p><p>' + esc(sigTypeLineFor(sk, p.t, p)) + '</p>';
  // The healthy value is the manual's, never the bench's: with Coach off it takes one deliberate step to look up.
  h += '<p class="sig-info-k">What it should be doing</p>' + (g.coach ? '<p>' + sigShouldRead(g, i) + (mi >= 0 ? ' It sits in ' + esc(rig.modules[mi].name) + '.' : '') + '</p>'
    : '<p>' + (mi >= 0 ? 'It sits in ' + esc(rig.modules[mi].name) + '. ' : '') + 'The healthy reading at every test point is in the manual. Comparing is your job.</p>' +
      (g.manual ? '' : '<p><button class="btn small" data-act="sig-manual" data-tab="tp">Open the test point table</button></p>'));
  var modes = KS.modesFor(p.t, rig, KS.mainIns(p));      // the ordinary inputs only, as the engine and the fix menu count them
  h += '<p class="sig-info-k">How it can fail</p><ul class="sig-fails">' + modes.map(function (m) { return '<li><b>' + esc(sigModeName(sk, m, g.rig.parts[i])) + '.</b> ' + esc(sigModeLineFor(sk, m, g.rig.parts[i])) + '</li>'; }).join('') + '</ul>';
  if (p.s) h += '<p class="muted">Sealed: it cannot be measured, so test the points around it.</p>';
  else if (p.b) {
    // On a job scored by its bill the extra is minutes, as the buttons quote it; elsewhere it is one more test.
    var reach = typeof sigBillScored === 'function' && sigBillScored(g) && C.bill && C.bill.time ? C.bill.time.reach : -1;
    h += '<p class="muted">Buried: hard to reach' + (reach > 0 ? ', so each tool takes ' + reach + ' min longer here.' : reach === 0 ? '.' : ', so each tool costs one more test here.') + '</p>';
  }
  return h + '</section>';
}
function sigModInfoHTML(g, k) {
  var rig = g.rig, m = rig.modules[k], X = sigManualExtra(rig), here = sigOwn(X.modules, m.id) || m.line || '', C = g.G.C, P = rig.parts;
  var inside = KS.bits(C.mods[k].mask).map(function (i) { return esc(P[i].n); }), ports = KS.bits(C.mods[k].ports).map(function (i) { return esc(P[i].n); });
  var B = C.bill, sw = B.swap[k];
  var h = '<section class="sig-info" aria-label="About ' + esc(m.name) + '"><div class="tray-head"><h3>About ' + esc(m.name) + '</h3><span class="chip">Module</span>' +
    '<button class="btn small quiet" data-act="sig-info">Close</button></div>' +
    '<p class="sig-info-k">What it is</p><p>A module is a unit you can replace whole: a box, a board or an assembly. Swapping one is fast and certain if the fault is inside it, but it costs far more than one part, and you learn nothing about what failed.</p>';
  if (here) h += '<p class="sig-info-k">In this system</p><p>' + esc(here) + '</p>';
  h += '<p class="sig-info-k">Inside it</p><p>' + (inside.length ? sigAnd(inside) + '.' : 'Nothing listed.') + '</p>' +
    '<p class="sig-info-k">Test points with the cover on</p><p>' + (ports.length ? sigAnd(ports) + '.' : 'None.') + '</p>' +
    '<p class="sig-info-k">What it costs</p><p>Opening the cover: ' + B.open[k] + ' minutes. A new one: ' + sigMoney(sw.usd) + ' in parts and ' + sw.min + ' minutes to fit.</p>';
  return h + '</section>';
}
ACT['sig-info'] = function () { var g = app.sig; if (g) { g.info = !g.info; sigAchInfoSeen(g); render(); } };
// With About open, every part looked at counts toward the Reads the manual medal (once per part of each job).
function sigAchInfoSeen(g) {
  var m = /^p(\d+)$/.exec(g.sel || '');
  if (!g.info || !m || !g.rig.parts[Number(m[1])]) return;
  sigAchHook('info', g, { key: (g.src && g.src.kind === 'job' ? g.src.id : g.rig.title) + '/' + g.rig.parts[Number(m[1])].t + '/' + g.rig.parts[Number(m[1])].n });
}
