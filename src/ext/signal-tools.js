/* signal-tools: words that fit the part. Each skin names the engine's instruments, fault modes, part types and
   reading levels once (SKIN_WORDS in src/signal.js): taste and close look in a kitchen, "under-done", "Battery",
   "low voltage" on a car. One set of words for every part of a skin made nonsense: tasting a burner, a soil test on a
   pipe, refrigerant gauges on a thermostat wire, a multimeter on a fuel line that reads "low voltage" and is fixed as
   an "open circuit", a fuel tank called a battery.

   So each skin sorts its parts into kinds by name (SIG_PART_KINDS: a pattern on the part's name, first match wins), and a
   kind may carry its own words for any of the four:
     tool    [meter word, scope word]
     modes   { mode: [name, what it does, past tense] }   only the modes listed; the rest keep the skin's words
     types   { type: [name, how it behaves] }              likewise
     levels  [none, low, normal, high]                     reading words; pattern words stay the skin's
   A part of no kind, or a word a kind does not give, keeps the skin's own. Each kind's words say exactly what the
   engine does (one step down, one step up, gaps, noise, none), so only the words change: par, costs and readings are
   as before, and nothing here can show an answer. sigTool, sigModeName, sigTypeName and sigWords in signal-board.js
   take the part and come here. A part named in a way that matches no kind simply keeps the skin's words. */
function sigCarry(what) { return 'Carries the ' + what + ' it gets to the next part. What comes out is exactly what went in.'; }
var SIG_FUEL = {
  tool: ['fuel pressure gauge', 'flow check'],
  levels: ['no fuel', 'low fuel pressure', 'normal fuel pressure', 'high fuel pressure'],
  modes: {
    dead: ['Blocked', 'Lets nothing through, whatever comes in: a clogged jet, a pinched line, a stuck float.', 'was blocked'],
    weak: ['Partly blocked', 'Lets one step less through: varnish, dirt or a kink narrows the way.', 'was partly blocked'],
    gappy: ['Air leak', 'Draws air now and then, so the flow has gaps.', 'had an air leak'],
    noisy: ['Surging', 'The flow surges and falls back. The amount stays the same.', 'was surging'],
    short: ['Leaking', 'Passes nothing on and drains the line that feeds it. Everything else on that line gets one step less.', 'was leaking'],
    stuck: ['Stuck open', 'Passes a full, steady flow whatever comes in.', 'was stuck open'],
    high: ['Running rich', 'Passes one step more than it gets.', 'was running rich'] },
  types: {
    supply: ['Fuel tank', 'Where the fuel starts. It feeds a normal, steady supply to the parts after it.'],
    wire: ['Fuel path', sigCarry('fuel')],
    switch: ['Fuel valve', 'A valve you open and shut. Open, it passes on what it gets, unchanged; shut, it gives nothing.'] }
};
var SIG_PART_KINDS = {
  car: [
    [/\b(spark plug|plug wire|plug boot|plug lead|left plug|right plug|flywheel)\b/i, {
      tool: ['spark tester', 'ignition scope'],
      levels: ['no spark', 'a weak spark', 'a good spark', 'a hot spark'],
      modes: {
        dead: ['No spark', 'Gives no spark at all, whatever comes in.', 'gave no spark'],
        weak: ['Weak spark', 'Its spark drops one step: a worn gap, a fouled tip.', 'gave a weak spark'],
        gappy: ['Misfiring', 'Sparks now and then miss, so the output has gaps.', 'was misfiring'],
        noisy: ['Erratic spark', 'The spark wavers. Its strength stays the same.', 'gave an erratic spark'],
        short: ['Shorted', 'Gives no spark and pulls down the feed it shares. Everything else on that feed gets one step less.', 'had shorted'] },
      types: {
        supply: ['Magneto', 'Where the spark starts: magnets on the flywheel make it as the engine turns, normal and steady.'],
        wire: ['Ignition lead', sigCarry('spark')] } }],
    [/\b(intake|left intake|right intake)\b/i, {
      tool: ['vacuum gauge', 'vacuum trace'],
      levels: ['no air', 'too little air', 'normal air', 'too much air'],
      modes: {
        dead: ['Blocked', 'Lets no air through, whatever comes in.', 'was blocked'],
        weak: ['Partly blocked', 'Lets one step less air through.', 'was partly blocked'],
        gappy: ['Vacuum leak', 'Draws stray air now and then, so the mix has gaps.', 'had a vacuum leak'] },
      types: { wire: ['Air path', sigCarry('air')] } }],
    [/\b(fuel tank|fuel line|fuel filter|fuel pump|fuel pressure|fuel valve|cap vent|carburetor|float bowl|float needle|inlet needle|inlet seat|main jet|metering|pickup filter|main pickup|reserve pickup|tap on|tap reserve|fuel tap|injectors?|governor|pump side|carb pump|fuel inlet|on setting|reserve setting)\b/i, SIG_FUEL],
    [/\b(cylinders?|left head|right head)\b/i, {
      tool: ['compression gauge', 'cranking trace'],
      levels: ['no compression', 'low compression', 'normal compression', 'high compression'],
      modes: {
        dead: ['No compression', 'Holds no pressure at all, whatever comes in.', 'had no compression'],
        weak: ['Low compression', 'Holds one step less: worn rings or a leaking valve.', 'had low compression'],
        gappy: ['Sticking valve', 'A valve now and then fails to seal, so the output has gaps.', 'had a sticking valve'] },
      types: { and: ['Cylinder', 'Needs both fuel and spark: if either is missing, it gives nothing. Otherwise it gives the weaker of the two, with the rougher of their patterns.'] } }],
    [/\b(drive belt)\b/i, {
      tool: ['belt tension gauge', 'slow turn'],
      levels: ['not turning', 'turning slow', 'turning normally', 'turning fast'],
      modes: {
        dead: ['Broken', 'Turns nothing, whatever comes in.', 'had broken'],
        weak: ['Slipping', 'Passes one step less: glazed or loose.', 'was slipping'],
        gappy: ['Slipping now and then', 'Grips, then slips, so the drive has gaps.', 'kept slipping'] },
      types: { wire: ['Belt', sigCarry('turning')] } }]
  ],
  aircraft: [
    [/\b(tank)\b/i, {
      tool: ['fuel dipstick', 'fuel flow check'],
      levels: ['empty', 'low', 'normal', 'brimming'],
      modes: {
        dead: ['Empty', 'Gives nothing: no fuel left to draw.', 'was empty'],
        weak: ['Low', 'Gives one step less than a full tank.', 'was low'],
        gappy: ['Water in the fuel', 'Slugs of water now and then interrupt the fuel.', 'had water in the fuel'] },
      types: SIG_FUEL.types }],
    // Grounded (hard-aviation): magnetos, what turns them off, and the fuel path from a tank vent to the engine.
    [/\b(airframe ground|left contact|right contact|p-lead)$/i, {
      tool: ['ohmmeter', 'wiggle test'],
      levels: ['no path to ground', 'a poor path to ground', 'a good path to ground', 'a solid path to ground'],
      modes: { dead: ['Open circuit', 'Passes no ground, whatever comes in: a broken wire or a contact that never closes.', 'had a break in it'] },
      types: { supply: ['Ground', 'The metal of the aircraft. It gives a good, steady ground to the parts after it.'], wire: ['Grounding wire', sigCarry('ground')] } }],
    [/\bmag$/i, {
      tool: ['spark tester', 'ignition scope'],
      levels: ['no spark', 'a weak spark', 'a good spark', 'a hot spark'],
      modes: { stuck: ['Will not turn off', 'Gives a good, steady spark whatever its ground path does.', 'would not turn off'] },
      types: { not: ['Magneto', 'Gives a good, steady spark while nothing reaches it from its ground path, and no spark while it is grounded.'] } }, ['not']],
    [/\b(left|right) harness$/i, {
      tool: ['spark tester', 'ignition scope'],
      levels: ['no spark', 'a weak spark', 'a good spark', 'a hot spark'],
      types: { wire: ['Ignition leads', sigCarry('spark')] } }],
    [/^engine$/i, {
      tool: ['hand tachometer', 'rev trace'],
      levels: ['not running', 'running rough and slow', 'running normally', 'racing'],
      modes: { stuck: ['Runs on', 'Keeps running with no spark at all: glowing carbon lights the fuel.', 'was running on'] },
      types: { or: ['Engine', 'Runs on the spark from either side: it stops only when both sides give none.'] } }, ['or']],
    [/^current sensor$/i, { types: { sensor: ['Current sensor', 'Reports how much power goes by as a steady signal, so the pattern never gets through. No power gives no report.'] } }],
    [/^light driver$/i, { types: { not: ['Light driver', 'Gives normal, steady voltage while nothing comes in, and no voltage while anything does.'] } }],
    [/\b(left|right) vent$/i, { types: { wire: ['Tank vent', 'Lets air into the tank as fuel leaves, so the fuel goes on to the next part as it came.'] } }],
    [/\bselector valve$/i, { types: { or: ['Fuel selector', 'Passes fuel from the tank that is picked. With both open it takes the stronger side.'] } }],
    [/\b(left vent|right vent|left screen|right screen|left select|right select|selector valve|main strainer|engine pump)$/i, SIG_FUEL]
  ],
  kitchen: [
    [/\b(mixer|dough hook|gearbox|blade mix|speed dial)\b/i, {
      tool: ['speed check', 'watch it run'],
      levels: ['stopped', 'slow', 'the right speed', 'too fast'],
      modes: {
        dead: ['Stalled', 'Does nothing, whatever comes in.', 'had stalled'],
        weak: ['Slipping', 'Works one step less than it should.', 'was slipping'],
        gappy: ['Catching', 'Catches now and then and misses, so what comes out has gaps.', 'kept catching'],
        noisy: ['Shaking', 'Shakes as it runs. How much it does stays the same.', 'was shaking'] },
      types: {
        wire: ['Drive', sigCarry('turning')],
        limit: ['Overload cutout', 'A cutout with a setting. At or below it, it passes on what it gets, unchanged; above it, it stops and restarts over and over, so what comes out is patchy. The level stays the same.'] } }],
    [/\bdissolve\b/i, { tool: ['finger rub', 'close look'], modes: { noisy: ['Grainy', 'Leaves sugar grains in what it passes on. The amount stays the same.', 'was left grainy'] } }],
    // Heat equipment, not the food in it: a pot of pasta is still tasted.
    [/\b(burner|knob|flame|gas|hob|pipe|governor|oven|dial|thermostat|element|heat|preheat|griddle|stone|proof box|door box|spare box|power|coil|kettle|water bath|freezer|valve)\b/i, {
      tool: ['thermometer', 'temperature log'],
      levels: ['no heat', 'too cool', 'the right heat', 'too hot'],
      modes: {
        dead: ['Out', 'Gives no heat at all, whatever comes in.', 'was out'],
        weak: ['Running cool', 'Its heat drops one step: hot to right, right to cool. Cool stays cool.', 'was running cool'],
        high: ['Running hot', 'Its heat rises one step: cool to right, right to hot. Hot stays hot.', 'was running hot'],
        gappy: ['Cutting in and out', 'The heat comes and goes, so what comes out is patchy.', 'kept cutting in and out'],
        noisy: ['Unsteady', 'The heat wavers up and down. How hot it is stays the same.', 'was unsteady'],
        stuck: ['Stuck on', 'Gives a steady, right heat whatever comes in, as if the control did nothing.', 'was stuck on'] },
      types: {
        supply: ['Heat source', 'Where the heat starts. It puts out the right heat, even, for the parts after it.'],
        regulator: ['Thermostat', 'Holds its heat at the right level whatever comes in, and turns an unsteady heat even. Other patterns pass, and no heat in still gives none, so the parts after it can look fine while its own feed runs cool or hot.'],
        wire: ['Heat path', sigCarry('heat')] } }]
  ],
  garden: [
    [/\b(sun|open sky|canopy|fence|hedge row|shade)\b/i, {
      tool: ['light meter', 'week of light readings'],
      levels: ['dark', 'too little light', 'enough light', 'too much light'] }],
    [/\b(water|spigot|backflow|line|lateral|laterals?|heads?|header|drip|emitters?|valve|bypass|tee|strip|riser|manifold|regulator|timer|shutoff|injector|main|run|zone|hose|supply|barrel|tube|feed)\b/i, {
      tool: ['pressure gauge', 'week of readings'],
      levels: ['no water', 'too little water', 'enough water', 'too much water'],
      modes: {
        weak: ['Partly blocked', 'Passes one step less water: grit, roots or a kink narrow the way.', 'was partly blocked'],
        gappy: ['Leaking joint', 'A joint lets go now and then, so the flow has gaps.', 'had a leaking joint'],
        noisy: ['Surging', 'The flow surges up and down. The amount stays the same.', 'was surging'],
        high: ['Overpressure', 'Passes one step more water than it gets.', 'had too much pressure'] } }]
  ],
  hvac: [
    [/\b(compressor|condenser coil|outdoor coil|a-coil|cooling coil|coil box|evaporator|line set|piston|discharge|filter drier|hose)\b/i, { tool: ['gauge set', 'data logger'] }],
    [/\b(duct|ducts|vents?|plenum|trunk|bedroom run|living run|return|blower wheel|filter|damper|upstairs|downstairs|booster fan|house air)\b/i, {
      tool: ['airflow meter', 'airflow log'],
      levels: ['no air', 'too little air', 'the right air', 'too much air'] }],
    // What the air does to the room is read in heat, in the skin's own words (nothing, falling short, on target).
    [/\b(supply air|cool air|air handler|humidifier)\b/i, { tool: ['thermometer', 'temperature log'] }],
    // The rest of an HVAC system is its electrical controls: wires, transformers, contactors, switches.
    [/./, { tool: ['multimeter', 'scope'] }]
  ],
  plumbing: [
    [/\b(duct|blower|air filter|heat coil|heat exchanger|cooling coil|vents)\b/i, {
      tool: ['airflow meter', 'airflow log'],
      levels: ['no airflow', 'low airflow', 'normal airflow', 'high airflow'],
      types: { wire: ['Air path', sigCarry('air')] } }],
    [/\b(burner|gas valve)\b/i, {
      tool: ['manometer', 'gas pressure log'],
      levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'],
      types: { wire: ['Gas line', sigCarry('gas')], supply: ['Gas supply', 'Where the gas starts. It feeds a normal, steady supply to the parts after it.'] } }],
    [/\b(drain|drains|sewer|stack|trap|cleanout|lateral|vent|branch|floor trap|under slab)\b/i, {
      tool: ['flow test', 'drain camera'],
      types: { wire: ['Drain pipe', sigCarry('waste water')] } }]
  ],
  clinic: [
    [/\b(canal|middle|inner|hearing|sound)\b/i, { tool: ['hearing test', 'ear exam'] }],
    [/\b(throat|tonsils|swallowing)\b/i, { tool: ['throat swab', 'throat exam'] }],
    [/\b(air|airway|airways|airflow|lungs|breath|breathing|breath drive|peak flow|nose|night oxygen)\b/i, { tool: ['breathing test', 'overnight trace'] }],
    [/\b(nerves|spinal cord|nerve|synapse|spinal path|brain signal|brain stem|reflex center|balance center|rhythm center|light touch|cold test|tap test|muscle|either side|rest reflex|neck nerve|elbow|wrist|shoulder|upper arm|fingers|hands?|feet)\b/i, { tool: ['nerve test', 'nerve conduction trace'] }],
    [/\b(diet|meals|food|fluid|fluids|intake|appetite|thirst|stomach|gut|digestion)\b/i, { tool: ['food diary', 'week of notes'] }],
    [/\b(skin|soap)\b/i, { tool: ['skin check', 'patch test'] }]
  ],
  bike: [
    [/\b(rider)\b/i, { tool: ['cadence check', 'slow turn'] }],
    [/\b(engine)\b/i, { tool: ['rev check', 'slow turn'] }],
    [/\b(inner piston|outer piston)\b/i, { tool: ['pressure check', 'slow squeeze'], modes: { weak: ['Sticking', 'Moves one step less than the push it gets: dirt in its seal.', 'was sticking'] }, types: { wire: ['Caliper piston', sigCarry('push')] } }],
    [/\b(hose|rear hose|piston|inner piston|outer piston|master cylinder)\b/i, {
      tool: ['pressure check', 'slow squeeze'],
      modes: {
        weak: ['Spongy', 'Passes one step less force: air or a worn seal.', 'was spongy'],
        gappy: ['Air in the line', 'A bubble now and then lets the force drop out.', 'had air in the line'],
        short: ['Leaking', 'Passes nothing on and drains the line that feeds it. Everything else on that line gets one step less.', 'was leaking'] },
      types: { wire: ['Hydraulic line', sigCarry('pressure')] } }],
    [/\b(caliper|pads|brake pads|shoes|brake shoes|brake arm|pad clamp)\b/i, { tool: ['pressure check', 'slow squeeze'], types: { wire: ['Brake part', sigCarry('force')] } }],
    [/\b(cable|shift cable|housing|bar housing|rear housing|frame cable|cable joint|hanger|derailleur)\b/i, { tool: ['tension gauge', 'slow shift'] }],
    [/\b(seatpost|saddle rails|pedals|bottom bracket)\b/i, { tool: ['torque check', 'slow turn'], modes: { noisy: ['Creaking', 'Creaks under load. The amount it carries stays the same.', 'was creaking'] }, types: { wire: ['Contact point', sigCarry('load')] } }],
    [/\bseated\b/i, { tool: ['load check', 'slow turn'], types: { switch: ['Position', 'Where the rider\'s weight goes: seated passes it on through the saddle, standing takes it off.'] } }],
    [/\bride feel\b/i, { types: { load: ['Feel', 'What the rider feels and hears for free: how much gets through, and smooth or rough.'] } }],
    [/\b(clutch plates)\b/i, { tool: ['drive check', 'slow turn'], types: { limit: ['Clutch', 'A slip limit with a setting. At or below it, it passes the drive on unchanged; above it, it slips and grabs over and over, so what comes out skips. The level stays the same.'] } }],
    [/\b(chain|pulley cage|rear hub|cassette|cranks|freehub|chainring|front sprocket|rear sprocket|hub pawls|hub driver|gearbox|primary|drive clutch)\b/i, { tool: ['drive check', 'slow turn'], types: { wire: ['Drive part', sigCarry('drive')] } }],
    [/./, { tool: ['drive check', 'slow turn'] }]
  ],
  // Clinic conduits and nerves are named for what they are when they fail.
  clinicModes: [
    [/\b(canal|left canal|right canal|airway|airways|awake airway|night airway|effort airways|nose|ureters|urethra|kidney outflow|bloodstream|circulation)\b/i, { modes: {
      dead: ['Blocked', 'Lets nothing through, whatever comes in.', 'was blocked'],
      weak: ['Narrowed', 'Lets one step less through: swelling, wax or a narrowing.', 'was narrowed'],
      gappy: ['Blocking off and on', 'Closes now and then, so what gets through has gaps.', 'kept blocking off and on'] } }],
    [/\b(nerves|spinal cord|nerve|synapse|spinal path|brain signal|brain stem|reflex center|balance center|rhythm center|light touch|cold test|tap test|muscle|either side|rest reflex|neck nerve|elbow|wrist|shoulder|upper arm)\b/i, { modes: {
      dead: ['Cut off', 'Passes no signal on, whatever comes in.', 'was cut off'],
      weak: ['Pinched', 'Passes one step less signal: something presses on it.', 'was pinched'],
      gappy: ['Pinched now and then', 'Passes the signal with gaps, as a position or a movement presses on it.', 'was pinched now and then'] } }],
    [/\b(diet|meals|food|food b12|fluid intake|fluids)\b/i, { modes: {
      dead: ['Missing', 'Gives nothing: none of it is taken in.', 'was missing'],
      weak: ['Too little', 'Gives one step less than the body needs.', 'was too low'] } }]
  ]
};

/* SIG_MORE_KINDS: the trade's own words, from a read-through of every job in each field as its practitioner would
   read it (2026-11-30). Checked before SIG_PART_KINDS; each word comes from the first kind that has it, so a kind here
   may give only a fault name or a type name and leave the rest to the broader kinds. A third element limits a kind to
   some part types. Every fault line says what the engine does: none, one step down or up, gaps, noise. */
function sigWire(what) { return sigCarry(what); }
var SIG_ELEC_WIRING = /\b(cord|cords|lead|run|cable|feed|wire|terminal|drop|harness|outlet|leg|loop|bus|bar|strip|jumper|junction box|subpanel|end|lug|strap|reel|tab|conduit|riser|plug|fan box)\b/i;
var SIG_MORE_KINDS = {
  electric: [
    // After hours (h-field.js).
    [/\b(entry|exit) eye\b/i, { modes: { dead: ['Not seeing', 'Sends nothing at all, whether the way is clear or not.', 'was not seeing'] }, types: { wire: ['Photo eye', 'Passes its signal on while nothing is in the way.'] } }],
    [/\b(entry|exit) reader\b/i, { types: { wire: ['Ticket reader', 'Passes its signal on for a good ticket.'] } }],
    [/\bcharge board\b/i, { types: { wire: ['Circuit board', sigWire('power')] } }],
    // What an appliance does is read as how it runs, not as a voltage.
    [/\bmain [ab]\b/i, { modes: { dead: ['Failed open', 'Passes nothing on: one pole of the main breaker no longer makes contact.', 'no longer made contact'] } }, ['fuse']],
    [/\b(grinding|filling|draining|washing|drying|spinning|cooling|heating|heat|drum|turntable|tumbling|defrost|ice)\b/i, { levels: ['not running', 'running weak', 'running normally', 'running too hard'] }, ['load']],
    [/\bsensor plug\b/i, { modes: { high: ['Reading hot', 'A film on its pins adds resistance, so the signal after it reads one step too hot.', 'was making the sensor read hot'] } }],
    [/\bneutral\b/i, { modes: { high: ['Loose neutral', 'A loose neutral lets the voltage on this side rise one step.', 'had come loose'] } }],
    [/\b(breaker|gfci|overload|high limit)\b/i, { modes: {
      dead: ['Tripped', 'Passes nothing on until it is reset.', 'had tripped'],
      gappy: ['Worn contacts', 'Its contacts make and break, so the output has dropouts.', 'had worn contacts'] } }],
    [/./, { modes: { dead: ['Blown', 'Passes nothing on: the link inside has melted.', 'had blown'] } }, ['fuse']],
    [/\bbattery\b/i, { modes: { weak: ['Run down', 'Gives one step less than a full charge.', 'was run down'] } }, ['supply']],
    [/\bdiode\b/i, { modes: { dead: ['Failed open', 'Passes nothing on.', 'had stopped passing power'] } }],
    [/\brelay\b/i, { modes: { dead: ['Failed', 'Passes nothing on: its contacts no longer close.', 'had failed'] } }],
    [/\bfirmware\b/i, { tool: ['POST code reader', 'boot log'], modes: { dead: ['Corrupted', 'Passes nothing on: the code will not run.', 'was corrupted'] } }],
    [/\bcapacitors?\b/i, { modes: { noisy: ['Failing', 'Lets ripple through: the capacitors have bulged or dried out.', 'were failing'], dead: ['Failed open', 'Passes nothing on: it has gone open inside.', 'had stopped passing power'] } }],
    [/\b(element|bake element|broil element|burner|ac unit|compressor)\b/i, { types: { and: ['Two-leg load', 'Needs both legs of the supply: if either is missing it gives nothing. Otherwise it gives the weaker of the two.'] } }, ['and']],
    [/\bmotor\b/i, { types: { and: ['Interlocked motor', 'Runs only with both its power and its go-ahead: if either is missing it does nothing. Otherwise it runs at the weaker of the two.'] } }, ['and']],
    [/\b(motor|drum motor|wash motor|fan motor|drain pump|pump)\b/i, { types: { wire: ['Motor', sigWire('power')] }, modes: { dead: ['Burned out', 'Passes nothing on: the winding is open.', 'had burned out'] } }, ['wire']],
    [/\b(element|heater|defrost heater|bake element|broil element)\b/i, { types: { wire: ['Heating element', sigWire('power')] }, modes: { dead: ['Burned out', 'Passes nothing on: the element has broken.', 'had burned out'] } }, ['wire']],
    [/\bmagnetron\b/i, { types: { wire: ['Magnetron', sigWire('power')] } }],
    // The hard electrical set: a current clamp, a lighting contactor, a generator's controller, a car charger's manager.
    [/\bfeeder clamp\b/i, { tool: ['clamp meter', 'current log'], modes: { high: ['Reading high', 'Reports one step more than the wire carries.', 'was reading high'] }, types: { sensor: ['Current clamp', 'A ring around a wire. It reports how much the wire carries.'] } }, ['sensor']],
    [/\blot contactor\b/i, { modes: { stuck: ['Welded shut', 'Its contacts have welded: it passes power whatever the relay says.', 'had welded shut'] }, types: { buffer: ['Contactor', 'A small call pulls in a big switch, which passes its own power on.'] } }, ['buffer']],
    [/\bgen controller\b/i, { types: { buffer: ['Controller', 'Runs from its battery and sends out a full call, so a tired battery can look fine after it.'] } }, ['buffer']],
    [/\bload manager\b/i, { types: { limit: ['Load manager', 'Gives the go-ahead while what it is told is at or under its setting. Above it, it keeps taking the go-ahead away and giving it back.'] } }, ['limit']],
    [/\bdrive output\b/i, { types: { buffer: ['Drive', 'Makes its own full output for the motor from whatever it is fed, so a feed that is off can look fine after it.'] } }, ['buffer']],
    [/\b(fill valve|valve)\b/i, { types: { wire: ['Solenoid valve', sigWire('power')] } }, ['wire']],
    [/\bdiode\b/i, { types: { wire: ['Diode', sigWire('power')] } }],
    [/\btransformer\b/i, { types: { wire: ['Transformer', sigWire('power')], regulator: ['Transformer', 'Steps the house supply down to the voltage the next part needs, whatever comes in above it. No power in still gives none.'] } }],
    [/\b(dimmer|wall dimmer)\b/i, { types: { regulator: ['Dimmer', 'Sets the power to the light, and smooths ripple coming in. No power in still gives none.'], wire: ['Dimmer', 'Passes the power on to the light at the level it is set to.'] } }],
    [/\b(board supply|power supply|dc converter)\b/i, { types: { regulator: ['Power supply', 'Holds its output at the voltage the board needs, whatever comes in above it. No power in still gives none.'] } }],
    [/\b(switch|button|chain|contact|latch|lock)\b/i, { modes: {
      dead: ['Failed open', 'Passes nothing on, whichever way it is set: its contacts no longer close.', 'no longer made contact'],
      stuck: ['Stuck closed', 'Passes power on whichever way it is set.', 'was stuck closed'] } }, ['switch']],
    [/\brelay\b/i, { types: { buffer: ['Relay', 'A small current switches a full one, so a weak feed before it can look fine after it. No feed still gives nothing.'] } }],
    [/\bbattery (pack|backup)\b/i, { types: { buffer: ['Backup battery', 'Holds the power steady for what it feeds, so a weak feed before it can look fine after it.'] } }],
    [SIG_ELEC_WIRING, { tool: ['meter', 'voltage logger'],
      modes: {
        dead: ['Broken inside', 'Passes no voltage: a break somewhere along it.', 'had a break in it'],
        weak: ['Voltage drop', 'Loses one step on the way through: a long run, a thin cord, a loose or corroded contact.', 'was losing voltage'] } }],
    [/\bcontactor\b/i, { modes: { stuck: ['Welded shut', 'Its contacts have welded together, so it stays pulled in whatever it is told.', 'had welded shut'] } }, ['switch']],
    [/\bmonitor\b/i, { types: { limit: ['Voltage monitor', 'A guard with a setting. At or below the setting it passes on what it gets, unchanged; above it, it cuts out and back in over and over, so what comes out has dropouts. The level stays the same.'] } }, ['limit']]
  ],
  car: [
    // Second opinion (src/sigpacks/h-auto.js): the pedal's position tracks, the air side of the engine, a fuse you pull.
    [/\btrack (one|two)\b/i, { modes: { weak: ['Reads low', 'Reports one step less than it is pressed.', 'was reading low'] }, types: { wire: ['Position sensor', sigWire('position signal')] } }],
    [/\b(outer|inner) pair\b/i, { tool: ['cylinder balance test', 'firing trace'], levels: ['not firing', 'firing weakly', 'firing normally', 'firing too hard'],
      modes: { dead: ['Not firing', 'Makes no power, whatever reaches it.', 'was not firing'], short: ['Not firing and dragging', 'Makes no power and drags down what feeds it: everything else on that feed gets one step less.', 'was not firing and dragging'] },
      types: { load: ['Cylinders', 'Two cylinders: you can hear and feel roughly how they fire, for free.'] } }, ['load']],
    [/\bairflow sensor\b/i, { modes: { weak: ['Reads low', 'Reports one step less air than goes past it.', 'was reading low'] }, types: { wire: ['Airflow sensor', 'Reports how much air goes past it. What comes out matches what went in.'] } }],
    [/\bkey reader\b/i, { types: { wire: ['Key reader', 'Reads the chip in the key and passes the signal on.'] } }],
    [/\b(outside air|air filter|intake duct)\b/i, {
      tool: ['airflow meter', 'airflow trace'],
      levels: ['no air', 'too little air', 'normal air', 'too much air'],
      modes: {
        dead: ['Blocked', 'Lets no air through, whatever comes in.', 'was blocked'],
        weak: ['Partly blocked', 'Lets one step less air through.', 'was partly blocked'],
        gappy: ['Drawing stray air', 'Lets stray air in now and then, so the flow has gaps.', 'was drawing stray air'],
        noisy: ['Unsteady', 'The flow wavers. The amount stays the same.', 'was unsteady'],
        rounded: ['Sluggish', 'Softens the pulses in the flow. A steady flow passes as it is.', 'was sluggish'],
        short: ['Split open', 'Passes no air on and lets it out, so the part that feeds it gives one step less.', 'had split open'] },
      types: { supply: ['Outside air', 'Where the air starts: a normal, steady supply for the parts after it.'], wire: ['Air path', sigWire('air')] } }],
    [/^fuse (four|nine|twelve)$/i, { types: { switch: ['Fuse', 'A fuse you can pull and put back. In place, it passes power on unchanged; pulled, it gives none.'] } }, ['switch']],
    // Long way home (src/sigpacks/h-motorcycles.js): the vacuum fuel tap, three stator legs, the line from the battery.
    [/\b(tank screen|carburetors)\b/i, SIG_FUEL],
    [/^(engine vacuum|intake port|vacuum hose)$/i, { tool: ['vacuum gauge', 'vacuum trace'], levels: ['no vacuum', 'too little vacuum', 'normal vacuum', 'too much vacuum'],
      modes: { dead: ['Blocked', 'Passes no vacuum on.', 'was blocked'], weak: ['Split', 'Loses some of the pull, so one step less gets through.', 'was split'], noisy: ['Unsteady', 'The pull wavers. The amount stays the same.', 'was unsteady'],
        gappy: ['Leaking off and on', 'Lets air in now and then, so the pull has gaps.', 'was leaking off and on'], rounded: ['Sluggish', 'Softens the pulses in the pull. A steady pull passes as it is.', 'was sluggish'], short: ['Open to the air', 'Passes nothing on and lets the pull out of the part before it, which gives one step less.', 'was open to the air'] },
      types: { supply: ['Engine vacuum', 'Where the pull starts: normal and steady for the parts after it.'], wire: ['Vacuum path', sigWire('vacuum')] } }],
    [/^(diaphragm|tap outlet|prime setting)$/i, { tool: ['fuel pressure gauge', 'flow check'],
      modes: { dead: ['Blocked', 'Passes no fuel.', 'was blocked'], stuck: ['Stuck open', 'Passes fuel whatever it is told.', 'was stuck open'] },
      types: { and: ['Vacuum valve', 'Passes fuel only as far as both the fuel and the vacuum allow: the lesser of the two.'], or: ['Tap outlet', 'Passes fuel from whichever way it arrives.'], switch: ['Tap setting', 'A setting on the tap. On, it passes fuel on unchanged; off, it gives none this way.'] } }],
    [/^leg (one|two|three)$/i, { modes: { weak: ['Low output', 'Gives one step less than its twins.', 'was making too little power'] }, types: { wire: ['Stator winding', 'One of the windings that make the charging power. It gives what the magnet puts into it.'] } }, ['wire']],
    [/^pin (one|two|three)$/i, { types: { wire: ['Connector pin', sigWire('power')] } }, ['wire']],
    [/^(diode bridge|regulator)$/i, { modes: { dead: ['Burned out', 'Passes nothing on, whatever comes in.', 'had burned out'] }, types: { and: ['Rectifier', 'Blends what comes in. It gives as much as the weaker side allows.'] } }, ['and']],
    [/^rotor$/i, { types: { supply: ['Rotor', 'The spinning magnet. The charging power starts here, normal and steady.'] } }, ['supply']],
    [/^charging system$/i, { types: { supply: ['Charging system', 'Where the power comes from with the engine running: normal and steady.'] } }, ['supply']],
    [/^battery charge$/i, { types: { load: ['Charge', 'How well the battery is being filled: you can see it roughly, for free.'] } }, ['load']],
    [/^ignition module$/i, { types: { wire: ['Ignition module', 'Times the spark and passes the power on to it.'] } }, ['wire']],
    [/^coils$/i, { tool: ['spark tester', 'multimeter'], levels: ['no spark', 'a weak spark', 'a good spark', 'a hot spark'],
      modes: { dead: ['No spark', 'Gives no spark at all, whatever comes in.', 'gave no spark'], weak: ['Weak spark', 'Its spark drops one step.', 'gave a weak spark'] }, types: { wire: ['Ignition coils', sigWire('spark')] } }, ['wire']],
    // Small engines: what the engine and its exhausts show is how it runs, not a voltage.
    [/\b(main tank|portable tank|tank vent|siphon valve|portable valve|hose tee|fuel shutoff)\b/i, { tool: SIG_FUEL.tool, levels: SIG_FUEL.levels, modes: SIG_FUEL.modes,
      types: { supply: SIG_FUEL.types.supply, wire: SIG_FUEL.types.wire, switch: SIG_FUEL.types.switch, or: ['Fuel tee', 'Joins two fuel lines: passes on the stronger flow of the two.'], and: ['Fuel shutoff', 'An electric valve: it lets fuel by only while it has power.'] } }],
    [/\b(water tank|tank valve|suction hose|inlet screen|pressure pump|unloader|spray gun|spray)\b/i, { tool: ['water gauge', 'flow trace'], levels: ['no water', 'too little water', 'normal water', 'too much water'],
      modes: { dead: ['Blocked', 'Lets no water through, whatever comes in.', 'was blocked'],
        weak: ['Partly blocked', 'Lets one step less water through.', 'was partly blocked'],
        gappy: ['Drawing air', 'Takes in air now and then, so the water after it comes in pieces.', 'was drawing air'],
        noisy: ['Pulsing', 'The flow rises and falls. The amount stays the same.', 'was pulsing'],
        short: ['Leaking', 'Passes nothing on and drains what feeds it. Everything else on that line gets one step less.', 'was leaking'] },
      types: { supply: ['Water tank', 'Where the water starts. It feeds a normal, steady supply to the parts after it.'], wire: ['Water path', sigCarry('water')],
        switch: ['Water valve', 'A valve you open and shut. Open, it passes on what it gets, unchanged; shut, it gives nothing.'],
        load: ['Spray', 'What the water is for: you can see roughly how strong and how smooth it is, for free.'] } }],
    [/\brelay click\b/i, { types: { meter: ['Sound', 'The click of the relay pulling in. Hearing it is free.'] } }],
    [/\b(sense wire|sense lead|ground strap|battery cable|output plug)\b/i, { modes: { high: ['Poor connection', 'A poor joint here makes the charging voltage after it one step too high.', 'had a poor connection'] } }],
    [/\bengine\b/i, { tool: ['tachometer', 'rev trace'], levels: ['not running', 'running rough and slow', 'running normally', 'racing'],
      modes: { dead: ['Seized', 'Will not turn, whatever reaches it.', 'had seized'],
        short: ['Seized and dragging', 'Will not turn and drags down what feeds it: everything else on that feed gets one step less.', 'had seized and was dragging'] },
      types: { load: ['Engine', 'What all of this is for: you can hear and see roughly how it runs for free, how fast and smooth or rough.'] } }, ['load']],
    [/\bexhaust smoke\b/i, { tool: ['exhaust thermometer', 'exhaust pulse trace'], levels: ['no smoke', 'thin smoke', 'clean exhaust', 'black smoke'] }, ['load']],
    [/\bexhausts?\b/i, { tool: ['exhaust thermometer', 'exhaust pulse trace'], levels: ['cold', 'barely warm', 'hot', 'too hot'],
      modes: { dead: ['Blocked', 'Lets nothing out, so that side cannot fire.', 'was blocked'],
        short: ['Leaking back', 'Lets nothing out and drags down what feeds it: everything else on that feed gets one step less.', 'was leaking back'] },
      types: { load: ['Exhaust', 'Where the burnt gas leaves: you can feel and hear roughly how that side fires, for free.'] } }, ['load']],
    [/\bprimer bulb\b/i, { tool: SIG_FUEL.tool, levels: SIG_FUEL.levels, modes: SIG_FUEL.modes,
      types: { meter: ['Primer bulb', 'A clear bulb on the fuel line: you can see roughly whether fuel reaches it, for free.'] } }],
    [/\bbreaker\b/i, { modes: { dead: ['Tripped', 'Passes nothing on until it is reset.', 'had tripped'] } }],
    [/./, { modes: { dead: ['Blown', 'Passes nothing on: the link inside has melted.', 'had blown'] } }, ['fuse']],
    [/\bbattery\b/i, { modes: { weak: ['Run down', 'Gives one step less than a full charge.', 'was run down'] } }, ['supply']],
    [/\b(tap on|tap reserve|on setting|reserve setting|fuel tap)\b/i, { modes: { dead: ['Blocked', 'Passes no fuel, whichever way it is set.', 'was blocked'] }, types: { or: ['Fuel tap', 'Passes fuel from whichever pickup it is set to.'] } }],
    [/./, { modes: { dead: ['Failed open', 'Passes nothing on, whichever way it is set: its contacts no longer close.', 'no longer made contact'] } }, ['switch']],
    [/\b(relay|solenoid)\b/i, { modes: { dead: ['Failed', 'Passes nothing on: its contacts no longer close.', 'had failed'] }, types: { wire: ['Relay', 'Passes power on while it is switched on. What comes out is what went in.'] } }],
    [/\b(ignition box|cdi)\b/i, { types: { wire: ['Ignition box', 'Times the spark from the feed it gets and passes it on.'] } }],
    [/\brectifier\b/i, { types: { regulator: ['Regulator rectifier', 'Turns the stator power into steady power and holds it at a normal voltage, whatever comes in.'] } }],
    [/\b(steering plug|stator plug|output plug)\b/i, { types: { wire: ['Plug', 'Joins two bundles of wires. What comes out is what went in.'] } }],
    [/\bbattery\b/i, { types: { wire: ['Battery', 'Stores the charge it gets and passes it on to the bike.'] } }, ['wire']],
    [/^(coil|left coil|right coil|ignition coil)$/i, {
      tool: ['spark tester', 'ignition scope'],
      levels: ['no spark', 'a weak spark', 'a good spark', 'a hot spark'],
      modes: { dead: ['No spark', 'Gives no spark at all, whatever comes in.', 'gave no spark'], weak: ['Weak spark', 'Its spark drops one step.', 'gave a weak spark'] },
      types: { wire: ['Ignition coil', sigWire('spark')], buffer: ['Ignition coil', 'Turns a small trigger into a full spark, so a weak feed before it can look fine after it.'] } }],
    [/\bgovernor\b/i, {
      tool: ['tachometer', 'speed log'],
      levels: ['stopped', 'too slow', 'the right speed', 'racing'],
      modes: {
        weak: ['Sticking', 'Holds the engine one step slower than it should.', 'was sticking'],
        noisy: ['Hunting', 'Lets the speed swing up and down around its setting. The average stays the same.', 'kept speeding up and slowing down'],
        high: ['Racing', 'Lets the engine run one step too fast.', 'was racing'] },
      types: { wire: ['Governor', 'Sets the engine speed from what it gets and passes it on.'] } }],
    [/\b(alternator|stator)\b(?! plug)/i, { types: { supply: ['Alternator', 'Where the charge starts: it makes normal, steady power while the engine runs.'], wire: ['Winding', sigWire('power')] } }],
    [/\bengine\b/i, { types: { supply: ['Engine', 'Where the power starts: it turns at a normal, steady speed for the parts after it.'] } }],
    [/\brotor\b/i, { types: { wire: ['Winding', sigWire('power')] } }],
    [/\b(lamp|lamps|light|lights|headlights?|headlamps|beam|brake)\b/i, { types: { load: ['Lamp', 'A lamp. Looking is free: you see roughly how bright it is, and whether it is steady or flickering.'] } }, ['load']],
    [/\b(starter|fan|motor|wipers?|window|blower|saw|locks|pump|cranking)\b/i, { types: { load: ['Motor', 'A motor. Watching it is free: you see roughly how fast it runs, and whether it is steady or stuttering.'] } }, ['load']],
    [/\bhorn\b/i, { types: { load: ['Horn', 'Listening to it is free: you hear roughly how loud it is.'] } }, ['load']]
  ],
  aircraft: [
    [/\bregulator\b/i, { modes: { weak: ['Undercharging', 'Puts out one step less than it should.', 'was undercharging'] } }],
    [/\bbreaker\b/i, { modes: { dead: ['Popped', 'Passes nothing on until it is pushed back in.', 'had popped'] } }]
  ],
  phone: [
    [/\bcontact\b/i, { modes: { weak: ['Corroded', 'Passes one step less: a film on the contact.', 'was corroded'] } }],
    [/\b(cell|battery)\b/i, { modes: { weak: ['Worn out', 'Holds one step less charge than it should.', 'was worn out'] } }]
  ],
  plumbing: [
    // Behind the wall (h-plumbing.js).
    [/\b(gas meter|gas line|gas range)\b/i, { tool: ['manometer', 'gas pressure log'], levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'], types: { wire: ['Gas line', sigWire('gas')], supply: ['Gas supply', 'Where the gas starts: normal and steady for the parts after it.'] } }],
    [/\boutside air\b/i, { tool: ['airflow meter', 'airflow log'], levels: ['no airflow', 'low airflow', 'normal airflow', 'high airflow'], types: { supply: ['Outdoor air', 'Where the air for the flame comes from: plenty of it, and steady.'] } }],
    [/\bburner\b/i, { types: { and: ['Burner', 'Needs gas and air together. It burns only as well as the scarcer of the two lets it.'] } }, ['and']],
    [/\b(heating coil|hot outlet|bath water)\b/i, { tool: ['pipe thermometer', 'temperature log'], levels: ['cold', 'lukewarm', 'hot', 'too hot'], types: { and: ['Heating coil', 'Needs the flame and the water together. It passes on the weaker of the two.'] } }],
    [/\bwater softener\b/i, { modes: { noisy: ['Losing resin', 'Lets its beads go with the water, so the flow after it surges and carries grit.', 'was losing resin'] }, types: { wire: ['Softener', sigWire('water')] } }],
    [/\bbalancing valve\b/i, { types: { and: ['Balancing valve', 'Keeps hot and cold even, so it passes only the weaker of the two.'] } }, ['and']],
    [/\bshower mixer\b/i, { types: { and: ['Mixing valve', 'Blends hot and cold, and passes only the weaker of the two.'] } }, ['and']],
    [/\b(hot stop|cold stop)\b/i, { types: { wire: ['Service stop', sigWire('water')] } }, ['wire']],
    [/\bcheck [12]\b/i, { modes: { weak: ['Hanging part way', 'Its flap does not swing all the way, so one step less gets through.', 'was hanging part way'] }, types: { wire: ['Check valve', sigWire('water')] } }],
    [/\bselector [12]\b/i, { types: { 'switch': ['Run selector', 'Puts its pump to work or leaves it resting.'] } }, ['switch']],
    [/^(pit|lift pipe|ceiling run|check flap|ejector pump)$/i, { tool: ['flow test', 'drain camera'], types: { wire: ['Drain part', sigWire('waste water')], and: ['Pump pit', 'Empties only as well as both its way up and its vent allow.'] } }],
    [/\b(transformer|thermostat|call light|limit switch|pump power|pressure switch)\b/i, { tool: ['multimeter', 'power log'], levels: ['no power', 'low power', 'normal power', 'too much power'] }],
    [/\btransformer\b/i, { modes: { dead: ['Burned out', 'Gives no control power at all.', 'had burned out'] }, types: { supply: ['Transformer', 'Where the control power starts: steady power for the thermostats and valves after it.'] } }],
    [/\bthermostat\b/i, { modes: { dead: ['Not calling', 'Passes no call on, whichever way it is set.', 'was not calling'] }, types: { switch: ['Thermostat', 'Calling for heat, it passes the control power on; satisfied, it passes none.'], supply: ['Thermostat', 'Where the call for heat starts: a steady call for the parts after it.'] } }],
    [/\bcall light\b/i, { types: { meter: ['Light', 'A small light on the control. Looking is free: you see roughly how bright it is.'] } }],
    [/\blimit switch\b/i, { modes: { dead: ['Open', 'Has opened and stays open: it passes nothing on.', 'had opened'], weak: ['Opening early', 'Passes one step less: it opens before the heat is too high.', 'was opening early'], gappy: ['Opening early', 'Opens now and then before the heat is too high, so what it passes has gaps.', 'kept opening early'] }, types: { wire: ['Safety switch', 'Passes the call on while the heat is safe, and opens when it is not.'] } }],
    [/\bpump power\b/i, { modes: { dead: ['No power', 'Gives no power at all.', 'had no power'] }, types: { supply: ['Power supply', 'Where the power for the pump starts: normal and steady.'] } }],
    [/\bpressure switch\b/i, { modes: { dead: ['Failed open', 'Passes nothing on, whichever way it is set.', 'no longer made contact'], gappy: ['Chattering contacts', 'Its contacts make and break, so what it passes has gaps.', 'had chattering contacts'] }, types: { switch: ['Pressure switch', 'Turns the pump on when the pressure falls and off when it is back up.'] } }],
    [/\b(upstairs valve|downstairs valve|zone valve)\b/i, { types: { and: ['Zone valve', 'Opens only with both hot water and a call from its thermostat: if either is missing it lets nothing through. Otherwise it passes the weaker of the two.'] } }, ['and']],
    [/\b(upstairs pipe|downstairs pipe)\b/i, { modes: { dead: ['Blocked', 'Lets no hot water through.', 'was blocked'] } }],
    [/\bexpansion tank\b/i, { modes: { high: ['Waterlogged', 'Has lost its air cushion, so the pressure after it rises one step as the water heats.', 'was waterlogged'] } }],
    [/\bwater heater\b/i, { modes: { high: ['Overheating', 'Heats the water one step too far, so the pressure after it rises one step.', 'was overheating'] } }],
    [/\bmain shutoff\b/i, { modes: { gappy: ['Chattering', 'A loose washer flutters in the flow, so the water comes through with gaps.', 'was chattering'] } }],
    [/\bcheck valve\b/i, { modes: { gappy: ['Leaking back', 'Lets water fall back now and then, so the flow has gaps.', 'was leaking back'] } }],
    [/\bwell pump\b/i, { modes: { gappy: ['Drawing air', 'Pulls air now and then, so the flow has gaps.', 'was drawing air'] } }],
    [/\b(heater valve|main shutoff)\b/i, { types: { wire: ['Shutoff valve', sigWire('water')] } }, ['wire']],
    [/\b(roof vent|attic vent|vent riser)\b/i, { types: { supply: ['Vent opening', 'Where the air comes in, above the roof: a normal, steady draw for the parts after it.'], wire: ['Vent pipe', sigWire('air')] } }],
    [/\bpressure tank\b/i, { modes: { noisy: ['Waterlogged', 'Has lost its air cushion, so the flow out of it surges. The amount stays the same.', 'was waterlogged'] } }],
    [/\b(reducing valve|reducer)\b/i, { modes: { high: ['Failing high', 'Lets one step more pressure through than its setting.', 'was letting too much pressure through'] } }],
    [/\b(sewer|street sewer)\b/i, { types: { supply: ['Sewer connection', 'The far end of the drains: everything before it drains only as freely as it carries the water away.'] } }],
    [/\b(arm|kitchen arm|kitchen drain|yard pipe)\b/i, { tool: ['flow test', 'drain camera'], types: { wire: ['Drain pipe', sigWire('waste water')] } }],
    [/\b(boiler|flow main|up valve|down valve|up pipe|down pipe|radiators?|zone valve|upstairs|downstairs)\b/i, {
      tool: ['pipe thermometer', 'temperature log'],
      levels: ['cold', 'lukewarm', 'hot', 'too hot'],
      modes: { dead: ['Stuck shut', 'Lets no hot water through, whatever the thermostat asks.', 'was stuck shut'] } }]
  ],
  hvac: [
    // The hard heating set: gas regulators, propane piping, hot water zones, and the small switches on a valve and a coil.
    [/\b(tank|house|valve) regulator\b/i, { tool: ['manometer', 'gas pressure log'], levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'],
      modes: { weak: ['Low output', 'Lets out one step less gas than it is set for.', 'was giving too little gas'], high: ['Set too high', 'Lets out one step more gas than the burners are made for.', 'was set too high'] },
      types: { regulator: ['Gas regulator', 'Holds the gas after it at one pressure, whatever comes in above it. No gas in still gives none.'] } }, ['regulator']],
    [/\b(burner row|lead burner|second burner)\b/i, { tool: ['manometer', 'gas pressure log'], levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'],
      modes: { weak: ['Partly blocked', 'Gives one step less fire than the gas it gets.', 'was partly blocked'] },
      types: { wire: ['Burner', 'Burns the gas it gets and hands on that much heat.'] } }, ['wire']],
    [/\b(propane tank|street gas|building gas|yard line|barn line|house line|barn valve|barn strainer|brooder header)\b/i, {
      tool: ['manometer', 'gas pressure log'], levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'],
      types: { supply: ['Gas supply', 'Where the gas starts: a normal, steady pressure for the parts after it.'], wire: ['Gas line', sigCarry('gas')], switch: ['Gas valve', 'Open, it lets the gas through. Shut, it lets none through.'] } }],
    [/\b(floor supply|mixing valve|floor pump|loop header|studio loop|lobby loop|office line|bed pipe|den pipe|lead boiler|second boiler|lead pump|second pump|main pump)\b/i, {
      tool: ['pipe thermometer', 'temperature log'],
      types: { regulator: ['Mixing valve', 'Blends its output to one even temperature, whatever comes in above it. No hot water in still gives none.'],
        and: ['Zone pipe', 'Carries heat only with its valve open and the boiler running.'] } }],
    [/\b(end-switch|coil switch)\b/i, { modes: { dead: ['Never closes', 'Passes nothing on, whatever the part it sits on is doing.', 'never closed'] }, types: { fuse: ['Small switch', 'Passes the signal on while the part it sits on is where it wants it.'] } }, ['fuse']],
    [/^boiler$/i, { types: { or: ['Boiler', 'Fires on a call from either zone.'], supply: ['Boiler', 'Where the hot water starts: a steady temperature for the parts after it.'] } }, ['or', 'supply']],
    [/\bmelt board\b/i, { types: { and: ['Control board', 'Needs both of its signals before it sends a call: if either is missing it sends nothing.'] } }, ['and']],
    [/\blouver motor\b/i, { modes: { dead: ['Burned out', 'Does not turn and passes nothing on.', 'had burned out'] }, types: { wire: ['Motor', 'Turns when it has the call, and passes the call on.'] } }],
    // The gas side of a furnace is measured in gas pressure, not volts.
    [/\b(gas line|gas meter|gas shutoff|furnace gas|burner gas|kitchen stove|manifold|gas gauge|gas valve)\b/i, {
      tool: ['manometer', 'gas pressure log'],
      levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'],
      modes: { dead: ['Blocked', 'Lets no gas through.', 'was blocked'], weak: ['Low pressure', 'Passes one step less gas: a partly shut cock or a dirty line.', 'had low pressure'] },
      types: { supply: ['Gas supply', 'Where the gas starts: a normal, steady pressure for the parts after it.'], wire: ['Gas line', sigCarry('gas')],
        meter: ['Gas gauge', 'A pressure gauge on the gas line. Reading it is free: it shows roughly how much pressure there is.'],
        and: ['Gas valve', 'Needs both gas and power from the board: if either is missing it passes no gas. Otherwise it passes the weaker of the two.'] } }],
    [/\b(hose)\b/i, { tool: ['manometer', 'draft log'], modes: { dead: ['Blocked', 'Carries no suction: blocked, split or full of water.', 'was blocked'] }, types: { wire: ['Pressure hose', sigWire('suction')] } }],
    [/\b(burners|flame rod|flame sensor)\b/i, {
      tool: ['flame signal meter', 'flame log'],
      modes: { gappy: ['Losing flame signal', 'The flame signal keeps dropping out, so the board shuts the gas.', 'kept losing flame signal'] },
      types: { wire: ['Flame sensor', sigWire('flame signal')], load: ['Burners', 'The flame. Looking is free: you see roughly how strong it is.'] } }],
    [/\bmotor\b/i, { types: { and: ['Motor', 'Runs only with both its power and its switch signal: if either is missing it does nothing. Otherwise it runs at the weaker of the two.'] } }, ['and']],
    [/\brelay\b/i, { types: { and: ['Relay', 'Closes only with both its power and its call: if either is missing it passes nothing. Otherwise it passes the weaker of the two.'] } }, ['and']],
    [/\bpressure switch\b/i, { types: { and: ['Pressure switch', 'Closes only with both the call and the draft it senses: if either is missing it passes nothing. Otherwise it passes the weaker of the two.'] } }, ['and']],
    [/\brelay\b/i, { modes: { weak: ['Burnt contacts', 'Loses one step on the way through: its contacts are pitted.', 'had burnt contacts'] }, types: { wire: ['Relay', sigWire('power')] } }, ['wire']],
    [/\bcontactor\b/i, { modes: { stuck: ['Welded shut', 'Its contacts have welded: it passes power whatever the thermostat says.', 'had welded shut'] } }],
    [/\b(float switch|door switch|pressure switch|rollout switch|limit switch)\b/i, { modes: { dead: ['Open', 'Has opened and stays open: it passes nothing on.', 'had opened'] }, types: { fuse: ['Safety switch', 'Passes the call on while things are safe, and opens when they are not.'] } }],
    [/\bboard fuse\b/i, { modes: { dead: ['Blown', 'Passes nothing on: the fuse has blown.', 'had blown'] }, types: { fuse: ['Fuse', 'Passes power on until it blows.'] } }],
    [/\bbreaker\b/i, { modes: { dead: ['Tripped', 'Passes nothing on until it is reset.', 'had tripped'] }, types: { fuse: ['Breaker', 'Passes power on until it trips.'] } }],
    [/\bdamper\b/i, { modes: { dead: ['Stuck shut', 'Lets no air through, whatever the zone asks.', 'was stuck shut'] }, types: { and: ['Zone damper', 'Opens only with both air and its zone call: if either is missing it lets nothing through.'] } }],
    [/\b(filter drier|piston|line set)\b/i, { modes: { weak: ['Partly blocked', 'Passes one step less refrigerant: a blockage or a kink.', 'was partly blocked'] } }],
    [/\b(a-coil|cooling coil|outdoor coil|condenser coil|evaporator|filter)\b/i, { modes: { weak: ['Clogged', 'Passes one step less: dirt or ice blocks the way through.', 'was clogged'] } }],
    [/\b(run capacitor|fan capacitor|capacitor)\b/i, { types: { wire: ['Capacitor', sigWire('power')] } }],
    [/\btransformer\b/i, { types: { regulator: ['Transformer', 'Steps line power down to 24 volts for the controls, whatever comes in above it. No power in still gives none.'], supply: ['Transformer', 'Where the control power starts: a steady 24 volts for the parts after it.'] } }],
    [/\b(delay board|board)\b/i, { types: { buffer: ['Control board', 'Takes a call and switches a full output on, so a weak call before it can look fine after it.'] } }],
    [/\brelay\b/i, { types: { buffer: ['Relay', 'A small current switches a full one, so a weak call before it can look fine after it.'] } }],
    [/\bbooster fan\b/i, { types: { buffer: ['Inline fan', 'Boosts the air in its duct back to full, so a weak feed before it can look fine after it.'] } }],
    [/\b(fan|blower|inducer|condenser fan)\b/i, { types: { load: ['Fan', 'Watching it is free: you see roughly how fast it runs.'] } }, ['load']],
    [/\b(lamp|light|screen)\b/i, { types: { load: ['Lamp', 'Looking is free: you see roughly how bright it is.'] } }, ['load']],
    [/\bcondenser\b/i, { types: { load: ['Outdoor unit', 'Looking is free: you see and hear roughly how hard it runs.'] } }, ['load']],
    [/\b(air|vents?|upstairs|downstairs)\b/i, { types: { load: ['Air at the vents', 'Feeling it is free: you can tell roughly how warm or cool it is.'] } }, ['load']],
    [/\b(fan motor|blower motor)\b/i, { types: { wire: ['Motor', sigWire('power')] } }],
    [/\b(duct|trunk|plenum|run)\b/i, { types: { wire: ['Duct', sigWire('air')] } }, ['wire']],
    [/\b(compressor)\b/i, { types: { supply: ['Compressor', 'Where the refrigerant flow starts: steady while it runs.'], and: ['Compressor', 'Runs only with both power and its start boost: if either is missing it does nothing.'] } }]
  ],
  garden: [
    [/^(our stems|summer buds|fall trim|winter cold|late frost|spring swell|her stems|her buds|her winter)$/i, { tool: ['close look', 'season of notes'] }],
    [/^(our stems|summer buds|fall trim|winter cold|late frost|spring swell|her stems|her buds|her winter|soil iron|root iron|lawn lime|pine mulch|bush stems|new leaves|topsoil|spring feed|raked ground|straw cover|grass seed|first roots|pot seed)$/i, { types: { wire: ['Step', 'One step on the way to the plant. What it gets, it passes on to the next step.'] } }],
    [/^fall trim$/i, { modes: { dead: ['Wrong season', 'Takes off everything that was set before it, so nothing comes through.', 'came in the wrong season'] } }],
    [/^(summer buds|winter cold|late frost|spring swell|our blooms)$/i, { modes: { dead: ['Buds lost', 'No bud comes through to the next step.', 'lost the buds'] } }],
    [/^(fall trim|winter cold|late frost|spring swell|our blooms)$/i, { modes: { short: ['Dying back', 'No bud comes through, and the harm runs back to the step before it.', 'was dying back'] } }],
    [/^(squash roots|vine stem)$/i, { tool: ['close look', 'week of notes'] }],
    [/^(dawn soak|evening soak|weekly soak|trellis row)$/i, { tool: ['pressure gauge', 'week of readings'], levels: ['no water', 'too little water', 'enough water', 'too much water'] }],
    [/^bed soil$/i, { modes: { stuck: ['Always soggy', 'Stays wet whatever the valves do.', 'was always soggy'] } }],
    [/^(iron feed|spring feed)$/i, { tool: ['label check', 'season of notes'], levels: ['nothing', 'too little', 'enough', 'too much'] }],
    [/^lawn lime$/i, { modes: { weak: ['Sweetening the soil', 'Leaves the soil one step less sour than it was.', 'was sweetening the soil'] } }],
    [/^pine mulch$/i, { modes: { weak: ['Too thin', 'Leaves the soil one step less sour than it gets it.', 'was too thin'] } }],
    [/^sour soil$/i, { modes: { weak: ['Too sweet', 'Holds one step less sourness than it gets.', 'was too sweet'] } }],
    [/^root iron$/i, { modes: { weak: ['Washing away', 'Brings one step less iron down to the roots.', 'was washing away'] } }],
    [/^(wet week|rain gauge|pepper soil|corn soil|pepper probe|corn probe|pepper lead|dial setting|pepper dial|corn dial)$/i, { levels: ['bone dry', 'too dry', 'damp', 'soggy'] }],
    [/^(pepper soil|corn soil)$/i, { tool: ['trowel test', 'week of trowel tests'] }],
    [/^(pepper probe|corn probe)$/i, { tool: ['probe readout', 'week of readings'], modes: { drift: ['Air gap', 'Reads one step drier than the soil around it: the pins are not pressed against the ground.', 'had an air gap'] } }],
    [/^(pepper lead|dial setting|pepper dial|corn dial|pepper box|corn box)$/i, { tool: ['control check', 'week of readings'] }],
    [/^pepper dial$/i, { types: { switch: ['Dial', 'Turned up, it asks for water. Turned all the way down, it asks for none.'] } }],
    [/^(pepper box|corn box)$/i, { modes: { deaf2: ['Ignores the probe', 'Opens the valve whenever the dial asks, whatever the probe says.', 'was ignoring the probe'] } }],
    [/^spring feed$/i, { modes: { dead: ['Stops all seed', 'Lets nothing sprout in the soil it lies on.', 'was stopping all seed'] } }],
    [/^(raked ground|straw cover|grass seed|first roots|new grass)$/i, { tool: ['close look', 'week of notes'], modes: {
      dead: ['Nothing grows', 'Nothing comes through it to the next step.', 'let nothing grow'], short: ['Rotting', 'Nothing comes through, and the rot spreads to the step before it.', 'was rotting'] } }],
    [/^(intake screen|intake hose|intake joint|pump)$/i, { modes: { gappy: ['Drawing air', 'Air slips in with the water, so the flow has gaps.', 'was drawing air'] } }],
    [/^(pond|intake screen|intake hose|intake joint|pump|pressure tank|garden line)$/i, { tool: ['pressure gauge', 'clear sight tube'], levels: ['no water', 'too little water', 'enough water', 'too much water'] }],
    [/^pressure tank$/i, { modes: { noisy: ['Surging', 'The flow surges up and down. The amount stays the same.', 'was surging'] }, types: { filter: ['Pressure tank', 'Evens out surges: a wavering flow comes out smooth at the same amount. Gaps and a low or high flow still pass.'] } }],
    [/\bemitters\b/i, { modes: { high: ['Wrong size', 'Lets out one step more water than the bed needs: a bigger size than the plan calls for.', 'was the wrong size'] } }],
    [/\b(soil|soil a|soil b|corner soil|pepper soil|tomato soil|rose soil|potting mix)\b/i, { modes: {
      weak: ['Compacted', 'Lets one step less water through to the roots.', 'was compacted'],
      high: ['Waterlogged', 'Holds one step more water than the roots can use.', 'was waterlogged'] } }],
    [/\broot ball\b/i, { modes: { weak: ['Root-bound', 'Takes up one step less water: the roots have filled the pot and the water runs past them.', 'was root-bound'] } }],
    [/\b(canopy|fence|hedge row)\b/i, { modes: { weak: ['Grown over', 'Lets one step less light through.', 'had grown over'] } }],
    [/\binjector\b/i, { tool: ['feed meter', 'week of feed readings'], levels: ['no feed', 'weak feed', 'the right feed', 'strong feed'],
      modes: { high: ['Over-feeding', 'Adds one step more fertilizer than it should.', 'was over-feeding'], weak: ['Under-feeding', 'Adds one step less fertilizer than it should.', 'was under-feeding'] } }],
    [/\brain barrel\b/i, { modes: { noisy: ['Uneven', 'Gives water unevenly, full one day and near empty the next. The average stays the same.', 'gave water unevenly'] } }],
    [/\brain shutoff\b/i, { modes: { dead: ['Stuck tripped', 'Stays off as if it were raining.', 'was stuck tripped'] } }],
    [/\bvalves?\b|\bvalve \d\b/i, { modes: { dead: ['Stuck shut', 'Will not open, whatever the timer says.', 'was stuck shut'] } }],
    [/\b(line|lateral|run|main|riser|yard pipe|pipe|header|drip line|tube|supply line|zone feed)\b|\b(lateral|run|line|main) [0-9a-z]\b/i, { modes: { dead: ['Broken', 'Passes nothing on: the pipe is crushed or broken.', 'was broken'] } }]
  ],
  clinic: [
    [/\b(food pipe|stomach valve)\b/i, { tool: ['throat exam', 'swallow study'] }],
    [/^(home cuff|clinic cuff|clinic dial|worry|posture|arm height)$/i, { tool: ['repeat reading', 'day of readings'] }],
    [/^(clinic dial|worry|posture|arm height)$/i, { modes: { high: ['Adding to the number', 'Puts the reading one step over what reaches it.', 'was adding to the number'] } }],
    [/^(home cuff|clinic cuff)$/i, { modes: { high: ['Too small', 'Reads one step over what is really there: the band does not go far enough around the arm.', 'was too small'] }, types: { wire: ['Cuff', sigWire('reading')] } }],
    [/^(prescription|tablets|box filling|morning slot)$/i, { tool: ['pill count', 'week of pill counts'] }],
    [/^(prescription|tablets|morning slot)$/i, { modes: { high: ['Too strong', 'Gives one step more than she needs.', 'was too strong'] } }],
    [/^box filling$/i, { modes: { high: ['Doubled up', 'Puts in one step more than the label says.', 'was putting in double'] }, types: { wire: ['Pill box', sigWire('pills')] } }],
    [/^(head motion|left loops|right loops|eye muscles)$/i, { tool: ['eye movement check', 'eye movement trace'] }],
    [/^(left loops|right loops)$/i, { modes: { gappy: ['Loose crystals', 'Its report keeps breaking up: crystals slide in the fluid when the head turns.', 'had loose crystals'] }, types: { wire: ['Balance loops', sigWire('sense of turning')] } }],
    [/^gut uptake$/i, { modes: { weak: ['Poor uptake', 'Lets one step less through from food to blood.', 'had poor uptake'] }, types: { wire: ['Gut wall', sigWire('mineral')] } }],
    [/^potassium taken$/i, { tool: ['food diary', 'week of notes'] }],
    [/^(potassium taken|potassium|magnesium|body salts)$/i, { modes: { weak: ['Running low', 'Gives one step less than the body needs.', 'was running low'] } }],
    [/^(shoulder joint|back muscles)$/i, { tool: ['movement test', 'week of notes'], types: { wire: ['Joint or muscle', sigWire('feeling')] } }],
    [/^gallbladder$/i, { tool: ['ultrasound', 'series of scans'], modes: { short: ['Blocked by a stone', 'Passes nothing on and irritates the nerve it shares: everything else on that nerve reads one step less.', 'was blocked by a stone'] }, types: { wire: ['Organ', sigWire('bile')] } }],
    [/^lung base$/i, { tool: ['chest exam', 'overnight trace'], types: { wire: ['Lung', sigWire('air')] } }],
    [/^liver capsule$/i, { tool: ['ultrasound', 'series of scans'], types: { wire: ['Organ', sigWire('bile')] } }],
    [/^(lung base|liver capsule)$/i, { modes: { short: ['Irritating the nerve', 'Passes nothing on and irritates the nerve it shares: everything else on that nerve reads one step less.', 'was irritating the nerve'] } }],
    [/^insulin pen$/i, { tool: ['pen check', 'week of pen checks'] }],
    [/^injection spot$/i, { tool: ['skin check', 'week of injections'], modes: { noisy: ['Lumpy', 'Lets insulin through unevenly, fast one day and slow the next. The amount stays the same.', 'was lumpy'] } }],
    [/^three months$/i, { types: { filter: ['Average', 'Evens out swings: an erratic level comes out steady at the same amount. Gaps and a low or high level still pass.'] } }],
    [/\bstomach valve\b/i, { modes: { weak: ['Leaky', 'Does one step less than it should: it lets acid back up.', 'was leaky'] } }],
    [/\b(kidney|ureters|bladder|urethra|urine|urination)\b/i, { tool: ['urine test', 'bladder scan'] }],
    [/\b(deep sleep|alertness|night oxygen)\b/i, { tool: ['sleep study', 'overnight trace'] }],
    [/\b(heart|pulse|circulation|effort pulse)\b/i, { tool: ['ECG', 'heart monitor trace'] }],
    [/\b(coffee)\b/i, { tool: ['food diary', 'week of notes'], types: { buffer: ['Stimulant', 'Props up what it gets back to normal, so a low level before it can look fine after it.'] } }],
    [/\b(stomach|gut|digestion)\b/i, { tool: ['lab test', 'monitor trace'] }],
    [/\b(middle|left middle|right middle)\b/i, { modes: { weak: ['Fluid behind the eardrum', 'Passes one step less sound: fluid or swelling dampens it.', 'had fluid behind the eardrum'] }, types: { wire: ['Middle ear', sigWire('sound')] } }],
    [/\b(left canal|right canal|canal)\b/i, { types: { wire: ['Ear canal', sigWire('sound')] } }],
    [/\b(left inner|right inner|inner)\b/i, { types: { wire: ['Inner ear', sigWire('sound')] } }],
    [/\b(throat lining|tonsils)\b/i, { modes: { weak: ['Inflamed', 'Passes one step less: swollen and sore.', 'was inflamed'] } }],
    [/\b(intrinsic factor|helper protein)\b/i, { modes: { weak: ['In short supply', 'Gives one step less than the body needs.', 'was in short supply'] } }],
    [/\b(iron stores|b12 level)\b/i, { modes: { weak: ['Depleted', 'Gives one step less: the body\'s supply has run low.', 'was depleted'] } }],
    [/\bimmune trigger\b/i, { modes: { trips: ['Oversensitive', 'Reacts one step below its threshold, so it keeps flaring and settling.', 'was oversensitive'] } }],
    [/\bsugar control\b/i, { modes: { weak: ['Set too low', 'Holds the blood sugar one step below where it belongs.', 'was set too low'] } }],
    [/\b(bladder wall)\b/i, { modes: { high: ['Irritated', 'Fires one step more often than it should.', 'was irritated'] } }],
    [/\b(thyroid|pituitary)\b/i, { types: { wire: ['Gland', sigWire('signal')] } }],
    [/\b(nerves|neck nerve|shoulder|upper arm|elbow|wrist)\b/i, { types: { wire: ['Nerve', sigWire('signal')] } }],
    [/\b(airway|airways|lungs|nose|airflow)\b/i, { types: { wire: ['Airway', sigWire('air')] } }],
    [/\b(blood volume|bloodstream|circulation|red cells|blood sugar)\b/i, { types: { wire: ['Blood', sigWire('supply')] } }]
  ],
  text: [
    [/^often$/i, { modes: { short: ['Looks both ways', 'Could belong to the words on either side, so it settles on neither and drags down the words it hangs on.', 'was looking both ways'] } }]
  ],
  process: [
    [/\brouting number\b/i, { modes: { dead: ['Retired', 'Passes nothing on: the number no longer leads to this bank, so every draw comes back.', 'had been retired'] } }],
    [/\bfee setting\b/i, { modes: { weak: ['Taking fees first', 'Passes on one step less: the fees come out before the money is sent on.', 'was taking the fees first'] } }],
    [/\btax estimate\b/i, { modes: { weak: ['Set too low', 'Asks for one step less than the bills will need.', 'was set too low'] } }],
    [/\b(front|garden) items\b/i, { modes: { gappy: ['In the wrong group', 'Some goods pass through untaxed, so the tax that comes out has gaps.', 'had goods in the wrong group'] } }],
    [/\breversal\b/i, { modes: { high: ['Not taken out', 'Passes on one step more than it gets: the estimate stays in beside the real bill.', 'was never taken out'] } }],
    [/\bcard batch\b/i, { modes: { rounded: ['Closing late', 'Each day\'s lot goes out after midnight, so it is dated a day late.', 'was closing late'] } }],
    [/\bwallet\b/i, { modes: { gappy: ['Not syncing', 'Passes payments on with gaps: the phone wallet loses the card now and then.', 'was not syncing'] } }],
    [/\bpin\b/i, { modes: { gappy: ['Rejecting', 'Turns a payment away now and then, so what gets through has gaps.', 'kept rejecting payments'] } }],
    [/\bcancel notice\b/i, { modes: { dead: ['Not delivered', 'Passes nothing on: the notice does not arrive.', 'was not delivered'] } }],
    [/\bplan\b/i, { types: { not: ['Plan', 'Renews until a cancel reaches it: with no cancel coming in it keeps charging, and with one it stops.'] } }, ['not']],
    [/\bclearing\b/i, { types: { buffer: ['Clearing', 'Settles what it is given at the full amount, so a short amount before it can look fine after it.'] } }, ['buffer']],
    [/\b(pay run|amount|alex request|sam request|deduction|withheld|health plan|dental plan|retirement|savings rule|savings split|pay app|tax form)\b/i, { modes: {
      weak: ['Short', 'Passes on one step less money than it should.', 'came up short'],
      high: ['Over', 'Passes on one step more money than it should.', 'came out too high'],
      short: ['Draining the account', 'Takes everything and passes nothing on; everything else paid from that account gets one step less.', 'was draining the account'] } }],
    [/\bholds?\b/i, { modes: { weak: ['Holding funds', 'Passes on one step less: pending holds tie up part of the money.', 'was holding funds'] } }],
    [/\b(payee|payee list|power site|bill pay)\b/i, { modes: {
      high: ['Duplicating', 'Passes on one step more than it gets: payments go through twice.', 'was duplicating'],
      dead: ['Out of date', 'Passes nothing on: the details on file are wrong.', 'was out of date'] } }],
    [/\b(saved card|my card|partner card|his card)\b/i, { modes: { dead: ['Expired', 'Passes nothing on: the card on file no longer works.', 'had expired'] } }],
    [/\bgym permission\b/i, { modes: { dead: ['Not on file', 'Passes nothing on: the bank holds no permission to collect.', 'was not on file'] } }],
    [/\b(plan|renew|renewals)\b/i, { modes: { stuck: ['Still renewing', 'Keeps passing payments on whatever you set, as if the cancel never happened.', 'kept renewing'] } }],
    [/\b(limit|cap)\b/i, { modes: { trips: ['Set too low', 'Stops payments one step below where it should, so they go through, then get declined.', 'was set too low'] } }],
    [/\b(file|clearing|queue|inbox|mail|forwarding|intake|desk|office|room|import)\b/i, { modes: { weak: ['Running late', 'Passes work on one step slower: it arrives late.', 'was running late'] } }],
    [/\b(pay|paycheck|paychecks|salary|wages|checking|savings|account|bill|bills|rent|autopay|statement|balance|budget|bank|tax|refund|loan|fee|deposit|share|card|payout|payroll|employer|overdraft|pot transfer|paid|test buy|test send)\b/i, { tool: ['statement check', 'transaction history'], modes: { weak: ['Short', 'Passes on one step less money than it should.', 'came up short'] } }],
    [/./, { tool: ['status check', 'paper trail'] }]
  ],
  bike: [
    // The race tent (src/sigpacks/h-bikes.js): spokes, the cage spring, a tandem, a shared front brake.
    [/^(left|right) spoke nuts$/i, { tool: ['tension gauge', 'slow turn'], modes: { weak: ['Backed off', 'Has unscrewed a little, so one step less pull gets through.', 'had backed off'] }, types: { wire: ['Spoke nipples', sigCarry('pull')] } }, ['wire']],
    [/^(left spokes|right spokes|left flange|right flange|axle)$/i, { tool: ['tension gauge', 'slow turn'], types: { wire: ['Wheel part', sigCarry('pull')] } }, ['wire']],
    [/^rim$/i, { tool: ['tension gauge', 'slow turn'], types: { supply: ['Rim', 'What the spokes pull against: normal and steady for the parts after it.'] } }, ['supply']],
    [/^hub shell$/i, { types: { and: ['Hub', 'Held from both sides. It is only as stiff as the lower one.'] } }, ['and']],
    [/^wheel stiffness$/i, { types: { load: ['Feel', 'How the wheel feels when you lean on it: you can tell roughly, for free.'] } }, ['load']],
    [/^cage spring$/i, { types: { regulator: ['Spring', 'Takes up whatever it is given and holds the chain at a steady pull. No pull in still gives none.'] } }, ['regulator']],
    [/^lower run$/i, { types: { load: ['Chain run', 'The part of the chain you can lift with a finger: you can see roughly how tight it is, for free.'] } }, ['load']],
    [/^thru axle$/i, { tool: ['torque check', 'slow turn'], modes: { noisy: ['Creaking', 'Creaks under load. The amount it carries stays the same.', 'was creaking'] }, types: { wire: ['Contact point', sigCarry('load')] } }, ['wire']],
    [/^(race|spare) hub$/i, { types: { wire: ['Wheel hub', sigCarry('drive')] } }, ['wire']],
    [/^(race|spare) wheel$/i, { types: { switch: ['Wheel swap', 'Which wheel is in the frame. In, it carries the drive; out, it carries nothing.'] } }, ['switch']],
    [/^(frame ends|rear cranks)$/i, { types: { or: ['Either side', 'Takes whatever reaches it from either side and passes it on.'] } }, ['or']],
    [/^(captain|stoker)$/i, { tool: ['cadence check', 'slow turn'], types: { supply: ['Rider', 'Where the motion starts: normal and steady.'] } }, ['supply']],
    [/^(captain|stoker) pushing$/i, { types: { switch: ['Rider effort', 'Whether this rider is pushing. On, the push goes through; off, the feet just go around.'] } }, ['switch']],
    [/^splitter$/i, { tool: ['pressure check', 'slow squeeze'], modes: { weak: ['Spongy', 'Passes one step less force: air or a worn seal.', 'was spongy'], gappy: ['Air in the line', 'A bubble now and then lets the force drop out.', 'had air in the line'], short: ['Leaking', 'Passes nothing on and drains the line that feeds it. Everything else on that line gets one step less.', 'was leaking'] }, types: { wire: ['Brake splitter', sigCarry('pressure')] } }, ['wire']],
    [/^(front|rear) (drops|tops)$/i, { tool: ['lever check', 'slow pull'], types: { switch: ['Brake lever', 'A lever you squeeze and let go. Squeezed, it passes the pull on unchanged; let go, it gives none.'] } }, ['switch']],
    [/^(front|rear) housing$/i, { types: { or: ['Cable housing', 'Passes on the pull of either lever.'] } }, ['or']],
    [/^front stop$/i, { types: { load: ['Brake', 'How hard the front wheels slow: you can feel it roughly, for free.'] } }, ['load']],
    [/^front axle$/i, { types: { and: ['Both wheels', 'Takes the stop from both sides. It is only as hard as the lower one.'] } }, ['and']],
    // Long way home (src/sigpacks/h-motorcycles.js): a shaft drive, and what holds a motorcycle clutch open.
    [/^clutch cable$/i, { modes: { weak: ['No free play', 'Never lets go completely, so one step less of the clamp gets through.', 'was too tight, with no slack'] }, types: { wire: ['Clutch cable', 'With the hand lever out it lets go, and the clamp passes on unchanged.'] } }, ['wire']],
    [/^(clamp springs|release rod|pressure plate)$/i, { tool: ['clamp check', 'slow pull'], modes: { weak: ['Dragging', 'One step less of the clamp gets through.', 'was dragging'] }, types: { supply: ['Springs', 'Where the clamp force starts: normal and steady.'], wire: ['Clutch part', sigCarry('clamp force')] } }],
    [/^clutch plates$/i, { types: { and: ['Clutch', 'Passes on the turn only as far as the clamp allows: the lesser of the two.'] } }, ['and']],
    [/^lever out$/i, { types: { switch: ['Clutch lever', 'Let go, it lets the springs clamp. Pulled, it takes the clamp away.'] } }],
    [/^(drive face|coast face|crown wheel)$/i, { modes: { noisy: ['Rough', 'Carries the turn at full strength, but not smoothly.', 'had gone rough'] }, types: { wire: ['Gear face', 'One side of the gear teeth. ' + sigCarry('turn')], or: ['Gear', 'Turns with whichever face of its teeth is loaded.'] } }],
    [/^(driveshaft|wheel bearing)$/i, { types: { wire: ['Drive part', sigCarry('drive')] } }],
    [/^(throttle on|coasting)$/i, { types: { switch: ['Load', 'Which way the load runs. On, the turn goes through that face of the gears; off, that face carries nothing.'] } }],
    [/\b(brake pads|pads)\b/i, { modes: { stuck: ['Rubbing', 'Keeps pressing on the wheel whatever the lever does.', 'was rubbing'], weak: ['Glazed', 'Passes one step less grip: the surface has hardened or picked up oil.', 'was glazed'] } }],
    [/\bcable\b/i, { modes: { stuck: ['Too tight', 'Holds the brake on whatever the lever does.', 'was too tight'] } }, ['buffer']],
    [/\bgear change\b/i, { types: { load: ['Shifting', 'What the shifter is for: you can see roughly how the chain moves across, for free.'] } }],
    [/\b(shifter|lever|pedal forward|backpedal)\b/i, { tool: ['lever check', 'slow pull'] }],
    [/\b(down tube|frame cable)\b/i, { tool: ['tension gauge', 'slow shift'] }],
    [/\bhousing\b/i, { modes: { stuck: ['Sticking', 'Holds the cable pulled whatever the lever does: grit and rust grip it.', 'was sticking'] } }, ['buffer']],
    [/\b(housing|caliper arm|rear cable|brake pads)\b/i, { types: { buffer: ['Sprung part', 'Passes the pull on at the right amount, and springs back to rest when it is let go.'] } }, ['buffer']]
  ],
  network: [
    [/\bpower strip\b/i, { modes: { noisy: ['Scrambling the signal', 'Passes the link on at full strength, but unsteady.', 'was scrambling the signal'] }, types: { filter: ['Surge filter', 'Takes unsteadiness out of what comes in and passes the level on unchanged.'] } }],
    [/\bhouse wiring\b/i, { modes: { noisy: ['Electrical noise', 'Carries the link at full strength, but unsteady: other things on the wiring disturb it.', 'was picking up electrical noise'] } }],
    [/\bport\b/i, { types: { buffer: ['Switch port', 'Sends on a full signal of its own, so a weak link before it can look fine after it.'] } }, ['buffer']],
    [/\b(power brick|wall outlet)\b/i, { tool: ['multimeter', 'power log'], modes: { dead: ['Dead', 'Gives no power at all.', 'was dead'] } }],
    [/\b(dns|outside dns|ad blocker)\b/i, { tool: ['lookup test', 'query log'] }],
    [/\b(coax|office coax|house coax|barrel joint|office jack|splitter|street tap|ground block|drop line|tv leg|tuner)\b/i, { tool: ['signal meter', 'signal log'] }],
    [/./, { modes: { high: ['Flooding the network', 'Sends one step more traffic than it should, and crowds the line.', 'was flooding the network'] } }]
  ],
  kitchen: [
    // The hard Baking set (src/sigpacks/h-baking.js).
    [/^(baking sheet|bowl wait)$/i, { tool: ['thermometer', 'temperature log'], levels: ['no heat', 'too cool', 'the right heat', 'too hot'], modes: {
      high: ['Too warm', 'Warms the dough one step more than it should.', 'was too warm'] } }],
    [/^weighed salt$/i, { tool: ['poke test', 'watch the rise'], levels: ['nothing', 'behind', 'on time', 'running ahead'], modes: {
      high: ['Left out', 'Never went in. The dough after it runs one step ahead.', 'was left out'] } }],
    [/^weighed yeast$/i, { tool: ['poke test', 'watch the rise'], levels: ['nothing', 'behind', 'on time', 'running ahead'], modes: {
      high: ['Too much', 'Too much went in. The dough after it runs one step ahead.', 'was measured too high'] } }],
    [/^(starter jar|feeding|levain)$/i, { tool: ['float test', 'watch it rise'], levels: ['nothing', 'little lift', 'full lift', 'too much lift'], modes: {
      weak: ['Too little lift', 'Gives one step less lift than it should.', 'gave too little lift'] } }],
    [/^(pineapple|peeling|gold puree|sugar syrup|extra gelatin|ring chill)$/i, { tool: ['set test', 'watch it set'], levels: ['nothing', 'a loose set', 'a firm set', 'a rubbery set'], modes: {
      weak: ['Loose set', 'What it goes into sets one step looser than it should.', 'gave a loose set'] } }],
    [/^(solid chocolate|fill molds|tap out|cold room|unmold)$/i, { tool: ['taste', 'set a smear aside'], modes: {
      gappy: ['Uneven set', 'Sets well in one patch and badly in the next. A taste cannot tell.', 'gave an uneven set'],
      noisy: ['Grainy', 'Leaves grains in the chocolate. The amount stays the same.', 'was grainy'] } }],
    [/^(water tank|steam button|steam jet)$/i, { tool: ['close look', 'watch it work'], levels: ['no water', 'too little water', 'plenty of water', 'too much water'], modes: {
      dead: ['Does nothing', 'Nothing comes out of it.', 'did nothing'],
      weak: ['Running low', 'Gives one step less water than it should.', 'was running low'],
      noisy: ['Sputtering', 'Spits and sputters. The amount stays the same.', 'was sputtering'],
      gappy: ['Cutting in and out', 'Works, stops and works again.', 'kept cutting in and out'],
      short: ['Leaking', 'Loses its water and draws down what feeds it.', 'was leaking'] } }],
    // The hard Cooking set (src/sigpacks/h-cooking.js).
    [/^(plate warmer|lidded walk)$/i, { tool: ['thermometer', 'temperature log'], levels: ['no heat', 'too cool', 'the right heat', 'too hot'], modes: {
      high: ['Too hot', 'Puts one step more heat into what is on it than it should.', 'was too hot'] } }],
    [/^(boiler|steam main|steam header|(dumpling|rice|soup|greens) pipe|(soup|greens) valve)$/i, { tool: ['pressure gauge', 'pressure log'],
      levels: ['no steam', 'low steam', 'full steam', 'too much steam'], modes: {
        weak: ['Low on steam', 'Passes one step less steam than it gets.', 'was low on steam'],
        short: ['Leaking', 'Loses its steam before the far end and draws down what feeds it. Everything else fed from there gets one step less.', 'was leaking'] },
      types: { supply: ['Boiler', 'Where the steam starts: normal, steady pressure for the parts after it.'], wire: ['Steam pipe', sigCarry('steam')], switch: ['Steam valve', 'Turned on, it passes its steam on unchanged; turned off, it gives nothing.'] } }],
    [/^(left|right) probe$/i, { tool: ['reading check', 'reading log'], levels: ['no reading', 'a low reading', 'the right reading', 'a high reading'] }],
    [/^((left|right) (lead|input)|lower reading|display board)$/i, { tool: ['reading check', 'reading log'], levels: ['no reading', 'a low reading', 'the right reading', 'a high reading'],
      modes: { weak: ['Losing signal', 'Passes the reading on one step low.', 'was losing signal'] }, types: { wire: ['Reading path', sigCarry('reading')] } }],
    [/^readout$/i, { levels: ['no number', 'too cool', 'in range', 'too hot'], types: { meter: ['Readout', 'Shows roughly the number it is sent, for free.'] } }],
    [/^heater$/i, { tool: ['thermometer', 'temperature log'], types: { supply: ['Heater', 'Where the heat starts: the right heat, even, for the parts after it.'] } }],
    [/^(boil-out|vinegar rinse|oil fill)$/i, { tool: ['close look', 'heat a little and watch'], modes: {
      noisy: ['Contaminated', 'Leaves something in the pot that makes what follows it foam. The amount stays the same.', 'was contaminated'] } }],
    [/^(gas gauge|hall pipe|deck gauge|oven main)$/i, { tool: ['manometer', 'gas pressure log'], levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'], types: {
      meter: ['Gas gauge', 'Shows roughly the gas pressure where it sits, for free.'], wire: ['Gas line', sigWire('gas')] } }],
    [/\bmixer motor\b/i, { types: { supply: ['Motor', 'Where the turning starts. It runs at the right speed, steady, for the parts after it.'] } }, ['supply']],
    [/\b(thermometer|pan gauge)\b/i, { tool: ['thermometer', 'temperature log'], levels: ['no heat', 'too cool', 'the right heat', 'too hot'], types: { meter: ['Thermometer', 'Shows roughly the heat where it sits, for free.'] } }, ['meter']],
    [/\bfreezer\b/i, { types: { supply: ['Freezer', 'Where the food starts, frozen hard. It hands on what it holds, as it is.'] } }, ['supply']],
    [/\bkettle\b/i, { types: { supply: ['Kettle', 'Where the hot water starts: water at the right heat for the parts after it.'] } }, ['supply']],
    [/\b(street main|gas meter|service pipe|kitchen pipe|gas valve|gas governor)\b|^gas$/i, {
      tool: ['manometer', 'gas pressure log'],
      levels: ['no gas', 'low gas pressure', 'normal gas pressure', 'high gas pressure'],
      modes: {
        dead: ['Blocked', 'Lets no gas through.', 'was blocked'],
        weak: ['Partly blocked', 'Lets one step less gas through: a clogged jet, a kinked line, a failing meter.', 'was partly blocked'],
        high: ['Set too high', 'Lets one step more gas through than it should.', 'was set too high'] },
      types: { supply: ['Gas supply', 'Where the gas starts: normal, steady pressure for the parts after it.'], wire: ['Gas line', sigWire('gas')], regulator: ['Gas regulator', 'Holds the gas at a steady pressure whatever comes in, and smooths surges. No gas in still gives none.'] } }],
    [/\b(pasta pot|new tray|old tray|burner ring)\b/i, { tool: ['thermometer', 'temperature log'], levels: ['no heat', 'too cool', 'the right heat', 'too hot'],
      modes: { weak: ['Running cool', 'Its heat drops one step: hot to right, right to cool.', 'was running cool'] } }],
    [/\b(yeast|yeast packet|leaven|bloom|bloom step|yeast soak|baking soda|baking powder)\b/i, { tool: ['proof test', 'watch it foam'], modes: {
      weak: ['Gone weak', 'Gives one step less lift than it should: old, damp or killed by heat.', 'had gone weak'],
      dead: ['Dead', 'Gives no lift at all.', 'was dead'] } }],
    [/\b(rise|bulk rise|final rise|door rise|spare rise|proof|proving)\b/i, { tool: ['poke test', 'watch the rise'], modes: {
      weak: ['Under-proofed', 'Rises one step less than it should: too cold or too short.', 'was under-proofed'],
      high: ['Over-proofed', 'Rises one step too far, then sags.', 'was over-proofed'] } }],
    [/\b(whip|whites|beat|cream|creaming|whisk|whisking)\b/i, { tool: ['peak check', 'watch it whip'], modes: {
      weak: ['Under-whipped', 'Holds one step less air than it should.', 'was under-whipped'],
      high: ['Over-whipped', 'Beaten one step too far: it turns grainy or breaks.', 'was over-whipped'] } }],
    [/\b(soften|butter softening|temper|chill|ice water|cold water|cool|water)\b/i, { tool: ['thermometer', 'temperature log'], modes: {
      high: ['Too warm', 'Comes out one step warmer than it should.', 'was too warm'],
      weak: ['Too cold', 'Comes out one step colder than it should.', 'was too cold'] } }],
    [/\b(measure|weigh|scoop|pour|divide)\b/i, { tool: ['scale check', 'reweigh'], modes: {
      high: ['Too much', 'Gives one step more than the recipe calls for.', 'put in too much'],
      weak: ['Too little', 'Gives one step less than the recipe calls for.', 'put in too little'] } }],
    [/\b(mix|knead|blade mix|by hand|hand mixing|machine mixing|mix bowl|stretch|roll out|shape|cut|lock in|folds|fold|butter block|butter slab)\b/i, { tool: ['close look', 'watch it work'], modes: {
      high: ['Overworked', 'Worked one step too far: tough or tight.', 'was overworked'],
      weak: ['Underworked', 'Worked one step too little.', 'was underworked'],
      gappy: ['Broken into patches', 'Comes apart in patches, so what comes out is uneven.', 'broke into patches'] } }],
    [/\b(season|salt|salting|spices|vanilla)\b/i, { modes: {
      weak: ['Under-seasoned', 'Gives one step less flavor than it should.', 'was under-seasoned'],
      high: ['Over-seasoned', 'Gives one step more than it should.', 'was over-seasoned'] } }],
    [/\b(simmer|onion simmer|tomato simmer|reduce|wine boil-down)\b/i, { modes: {
      weak: ['Under-cooked', 'Cooks one step less than it should.', 'was under-cooked'],
      high: ['Over-reduced', 'Cooks down one step too far: thicker, saltier, hotter.', 'was over-reduced'] } }],
    [/\b(caramelize|brown|sear)\b/i, { modes: { weak: ['Under-browned', 'Browns one step less than it should.', 'was under-browned'], high: ['Burnt', 'Browns one step too far.', 'was burnt'] } }],
    [/\b(bake|top bake|low bake|muffin bake|cookie bake|bake base)\b/i, { modes: { weak: ['Under-baked', 'Bakes one step less than it should.', 'was under-baked'], high: ['Over-baked', 'Bakes one step too far.', 'was over-baked'] } }],
    [/\b(braise|boil|cook|roast|roasting|reheat|boil time)\b/i, { modes: { weak: ['Under-cooked', 'Cooks one step less than it should.', 'was under-cooked'], high: ['Over-cooked', 'Cooks one step too far.', 'was over-cooked'] } }],
    [/\bthaw\b/i, { modes: { weak: ['Not thawed through', 'Passes on one step less: the middle is still frozen.', 'had not thawed through'] } }],
    [/\bsaucepan\b/i, { modes: { noisy: ['Seeding crystals', 'Leaves stray sugar grains in what it passes on, so it comes out grainy.', 'was leaving sugar grains behind'] } }],
    [/\bpan space\b/i, { modes: { trips: ['Overcrowded', 'Holds one step less than its setting before the pan stops searing, so it keeps stopping and starting.', 'was overcrowded'] } }],
    [/\b(pan prep|cake pan)\b/i, { modes: { weak: ['Skimped', 'Done one step short of what the recipe asks.', 'was skimped'] } }],
    [/./, { modes: { weak: ['Poor quality', 'Gives one step less than it should: stale, bland or old.', 'was poor quality'] } }, ['supply']],
    // Heat that is not a pot on a burner: an oven, a dial, a stone. It does not boil over either.
    [/\b(oven|dial|thermostat|element|heat|preheat|stone|proof box|door box|spare box|power|coil|boiler|steam)\b/i, { modes: {
      short: ['Losing heat', 'Passes no heat on and takes it from what feeds it. Everything else fed from there gets one step less.', 'was losing heat'],
      rounded: ['Slow to respond', 'Bursts of heat come out late and soft. An even heat passes as it is.', 'was slow to respond'] } }],
    // A food step, not a pot or a burner, does not boil over: it is ruined, and drags down the step that feeds it.
    [/^(?!.*\b(burner|knob|flame|gas|hob|pipe|oven|element|heat|griddle|coil|kettle|pan|pot|skillet|saucepan|stockpot|water bath)\b)/i, { modes: { short: ['Ruined', 'Gives nothing and pulls down the step that feeds it: everything else fed from there comes out one step less.', 'was ruined'] } }]
  ]
};

function sigPartName(part) { return part ? String(typeof part === 'string' ? part : part.n || '') : ''; }
function sigKindList(skin) {
  var own = Object.prototype.hasOwnProperty;
  return (own.call(SIG_MORE_KINDS, skin) ? SIG_MORE_KINDS[skin] : []).concat(own.call(SIG_PART_KINDS, skin) ? SIG_PART_KINDS[skin] : [],
    skin === 'clinic' ? SIG_PART_KINDS.clinicModes : []);
}
// The first kind of this skin that matches the part (its name, and its type where the kind names types) and gives
// words for `what` (and for `key`, the mode or type asked about), or null. So a narrow kind that only names one fault
// can sit before a broad one that gives the instrument: each word comes from the first kind that has it.
/* A lead, cord or harness named after what it feeds is still a wire: "Pump lead" must not take a pump's words, nor
   "Battery cable" a battery's. So when the name ends in a wiring word, a kind counts only if its pattern reaches that
   last word ("Plug lead" is listed whole among the ignition leads, and still matches). */
var SIG_WIRE_END = /\b(lead|cord|cable|harness|loom|feed|wire|wiring|plug|contact)( [a-z0-9]{1,2})?$/i;
function sigWireNamed(name, re) {
  if (!SIG_WIRE_END.test(name)) return false;
  var m = re.exec(name), core = name.replace(/ [a-z0-9]{1,2}$/i, '');
  if (!m || m[0].length < 3) return false;                 // a catch-all pattern (/./) is a default, not a kind
  return m.index + m[0].length < core.length;
}
function sigKindFor(skin, part, what, key) {
  var name = sigPartName(part), t = part && typeof part === 'object' ? part.t : '', list = name ? sigKindList(skin) : [];
  for (var i = 0; i < list.length; i++) {
    var e = list[i], spec = e[1];
    if (!e[0].test(name) || (e[2] && t && e[2].indexOf(t) < 0) || (e[2] && !t) || !spec[what]) continue;
    if (sigWireNamed(name, e[0])) continue;
    if (key !== undefined && !Object.prototype.hasOwnProperty.call(spec[what], key)) continue;
    return spec;
  }
  return null;
}
function sigToolFor(skin, k, part) {
  var kd = sigKindFor(skin, part, 'tool'), it = kd ? null : sigItemTool(skin, part);
  if (it) return it[k === 'scope' ? 1 : 0];
  return kd ? kd.tool[k === 'scope' ? 1 : 0] : sigW(skin)[k === 'scope' ? 'scope' : 'meter'];
}
// An instrument with its article: "a meter", "an airflow meter".
function sigArt(w) { return (/^([aeio]|u(?!ni|ri|se)|ECG|MRI)/i.test(w) ? 'an ' : 'a ') + w; }
// The words for one instrument across a bench's parts, as a phrase: "thermometer or taste".
function sigToolWords(rig, k) {
  var seen = [], P = (rig && rig.parts) || [];
  P.forEach(function (p) { if (p.t === 'load' || p.t === 'meter') return; var w = sigToolFor(rig.skin, k, p); if (seen.indexOf(w) < 0) seen.push(w); });
  if (!seen.length) seen.push(sigToolFor(rig && rig.skin, k, null));
  return seen.length === 1 ? seen[0] : seen.slice(0, -1).join(', ') + ' or ' + seen[seen.length - 1];
}
// The board a part object belongs to: the job on the bench, or a board of the deep system on screen. null when the
// part is given as a name or comes from somewhere else.
// A part given as a name (the manual, the result's story) is found by that name on the same boards.
function sigOwnerParts(part) {
  if (!part) return null;
  var lists = [], i, k, nm = typeof part === 'string' ? part : '';
  if (app.sig && app.sig.rig && Array.isArray(app.sig.rig.parts)) lists.push(app.sig.rig.parts);
  if (app.tree && app.tree.T && Array.isArray(app.tree.T.B)) for (i = 0; i < app.tree.T.B.length; i++) lists.push(app.tree.T.B[i].parts);
  if (!nm) for (i = 0; i < lists.length; i++) if (lists[i].indexOf(part) >= 0) return { parts: lists[i], part: part };
  nm = nm || sigPartName(part);
  for (i = 0; i < lists.length; i++) for (k = 0; k < lists[i].length; k++) if (lists[i][k] && lists[i][k].n === nm && Array.isArray(lists[i][k].i) && (lists[i][k].i.length > 1 || KS.nSup(lists[i][k]))) return { parts: lists[i], part: lists[i][k] };
  return null;
}
// An input fault (LOGIC in src/signal.js) names the feed it concerns, so the player never has to count wires.
function sigInputFaultWords(key, part, parts) {
  var o = parts ? { parts: parts, part: part } : sigOwnerParts(part), own = o ? o.parts : null, ins = o && Array.isArray(o.part.i) ? o.part.i : [], d = /^deaf([1-4])$/.exec(key);
  function nm(k) { return own && own[ins[k]] ? sigPartName(own[ins[k]]) : ''; }
  if (d && nm(+d[1] - 1)) return ['Ignores ' + nm(+d[1] - 1), 'Acts as if ' + nm(+d[1] - 1) + ' were not connected to it, and works from its other inputs.', 'was ignoring ' + nm(+d[1] - 1)];
  if (key === 'bridge' && nm(0) && nm(1)) return ['Bridged inputs', 'Its inputs from ' + nm(0) + ' and ' + nm(1) + ' touch, so each one sees the stronger of the two.', 'had two inputs touching'];
  return null;
}
function sigModeWords(skin, m, part) {
  var key = typeof m === 'number' ? KS.MODES[m] : m, kd = sigKindFor(skin, part, 'modes', key);
  var inw = KS.MODES.indexOf(key) >= KS.LOGIC_MODES ? sigInputFaultWords(key, part) : null;
  if (inw) return inw;
  if (kd) return kd.modes[key];
  return [KS.modeName(skin, key), KS.modeLine(skin, key), KS.modePast(skin, key)];
}
function sigModeLineFor(skin, m, part) { return sigModeWords(skin, m, part)[1]; }
// The past tense agrees with the part: "Clutch plates were slipping", "Iron stores were depleted" ("Gas was" stays).
function sigModePastFor(skin, m, part) {
  var past = sigModeWords(skin, m, part)[2], name = sigPartName(part);
  // A word on the text bench is one word, whatever its last letter: "sweeps" was the wrong word.
  if (skin !== 'text' && /[^s]s$/i.test(name) && !/(as|us|is|ss)$/i.test(name) && !/ [A-Z0-9]$/.test(name)) past = past.replace(/^was /, 'were ').replace(/^has /, 'have ');
  return past;
}
/* What the part at fault had done, for the result: the written job's own words (`was` in src/whys) where it has them, the
   fault's general words otherwise. */
function sigCulpritPast(g, m, part) {
  var f = typeof frFieldJob === 'function' ? frFieldJob(g) : null, w = f && !f.sheet && typeof KaputWhys !== 'undefined' ? KaputWhys.get(f.job.id) : null;
  if (w && w.was && w.part === part.n) return w.was;
  var past = sigModePastFor(g.rig.skin, m, part), ig = f && /^was ignoring (.+)$/.exec(past);
  // In a written job the ignored part reads as English too: "was ignoring the upper switch".
  return ig && !SIG_NO_THE.test(ig[1]) ? 'was ignoring the ' + ig[1].charAt(0).toLowerCase() + ig[1].slice(1) : past;
}
// A recipe step is named by what you do ("Thaw"), so a sentence about it calls it a step.
var SIG_STEP = /^(beat in sugar|dissolve sugar|add butter|scrape with wine|keep warm|season|caramelize|thaw|reduce|braise|preheat|whip|soften|temper|dissolve|measure|simmer|knead|chill|shape|bake|proof|sear|rest|fold|cream|drain|soak|boil|roast|toss|fluff|seeding|feeding)$/i;
// Names that take no article: numbered or lettered parts (Link E, Pipe 3), a person's own (Sam request, My limit).
var SIG_NO_THE = /( ([A-Z]\d?|\d+|one|two|three|four|nine|twelve)$)|^(my|his|her|our|your|the|a|an|sam|alex)\b|['’]s\b/i;
/* A part as the subject of a sentence on the result. In a written job it reads as English: "the throttle switch". On any
   other board the name may be a player's own, so it stays as it was given. how: cap starts a sentence, bold marks it. */
function sigSubject(rig, name, how) {
  how = how || {};
  var s = sigPN(rig, name) + (rig.skin === 'kitchen' && SIG_STEP.test(name) ? ' step' : ''), the = '', b = how.bold ? ['<b>', '</b>'] : ['', ''];
  if (how.written && rig.skin !== 'text' && !SIG_NO_THE.test(name)) {
    the = how.cap ? 'The ' : 'the ';
    if (/^[A-Z][a-z]/.test(s) && !/^Wi-Fi/.test(s)) s = s.charAt(0).toLowerCase() + s.slice(1);
  }
  return the + b[0] + s + b[1];
}
function sigTypeWords(skin, t, part) {
  var w = sigTypeWords0(skin, t, part), it = sigItemFor(skin, typeof part === 'string' ? { n: part, t: t } : part);
  // The item's own name where the words came from the skin (a kind's explicit words win), and plain words for a
  // part that combines inputs outside the shops that teach gates (src/ext/signal-items.js).
  if (it && it.nm && w[2] !== 'kind') w = [it.nm, w[1]];
  if (SIG_GATE_NAME.test(w[0]) && !sigFormal() && sigPlainType(t, part)) w = [sigPlainType(t, part), w[1]];
  if (Object.prototype.hasOwnProperty.call(SIG_PLAIN_OUT, skin) && Object.prototype.hasOwnProperty.call(SIG_PLAIN_OUT[skin], w[0])) w = [SIG_PLAIN_OUT[skin][w[0]], w[1]];
  return [w[0], w[1]];
}
function sigTypeWords0(skin, t, part) {
  // Inputs alone make a part wide (KS.mainIns, as the engine judges it): a support wire is no input.
  var kd = sigKindFor(skin, part, 'types', t), nIn = part && Array.isArray(part.i) ? KS.mainIns(part) : 0, wide = nIn > 2 && Object.prototype.hasOwnProperty.call(KS.TYPE_LINES_WIDE, t);
  if (wide) return [kd ? kd.types[t][0] : KS.typeName(skin, t), KS.typeLine(skin, t, nIn), kd ? 'kind' : ''];
  if (kd) return [kd.types[t][0], kd.types[t][1], 'kind'];
  return [KS.typeName(skin, t), KS.typeLine(skin, t)];
}
// What a part needs besides its inputs (SUPPORTS in src/signal.js), named from the board: '' without supports.
function sigNeedsText(part) {
  var o = sigOwnerParts(part);
  if (!o || !KS.nSup(o.part)) return '';
  var p = o.part, nm = KS.mainIns(p), W = ['power', 'an enable', 'a clock'];
  var list = p.u.map(function (k, x) { var f = o.parts[p.i[nm + x]]; return (W[k] || 'a feed') + (f ? ' from ' + sigPartName(f) : ''); });
  return 'It also needs ' + (list.length === 1 ? list[0] : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]) + ' to work' + (p.u.indexOf(0) >= 0 ? ', and it can give no more than its power.' : '.');
}
function sigTypeLineFor(skin, t, part) { var line = sigTypeWords(skin, t, part)[1], needs = sigNeedsText(part); return needs ? line + ' ' + needs : line; }
/* What an output shows for free, as an eye or an ear would put it: a lamp is dim, a motor runs slow. The meter keeps its
   own words (low voltage); this is only for the free look. [what the part is, the four levels, the word for unsteady],
   first match wins. null: the part has no look of its own, so its level words or the skin's do. */
var SIG_LOOKS = [
  [/\b(horn|speaker|radio|buzzer|chime|earpiece|game sound|dialer)\b/i, ['silent', 'faint', 'sounding', 'too loud'], 'broken up'],
  [/\b(lamps?|lights?|lit|beacon|headlamps|headlights?|chandelier|brake|nav|sign|bedrooms|clubhouse|flash|flashlight|dot projector|leds?)\b/i, ['dark', 'dim', 'bright', 'too bright'], 'flickering'],
  [/\b(screen|display|picture|tv|preview|chartplotter|keypad|computer|readout|dash|clock)\b/i, ['dark', 'dim', 'bright', 'too bright'], 'flickering'],
  [/\b(motor|fan|pump|blower|compressor|conveyor|collector|arm|wipers?|windows?|defogger|starter|cranking|blades|saw|valve|hood|condenser|circulator|inducer|locks|vibration|humidifier|toothbrush|line)\b/i, ['stopped', 'slow', 'running', 'too fast'], 'uneven'],
  [/\b(heat|heater|kettle|toaster|burner|defrost|grid|hair dryer|baseboards|radiators?|floor|hot air|stove|furnace|brooders)\b/i, ['cold', 'barely warm', 'hot', 'too hot'], 'coming and going']
];
/* A dish, as the customer would put it: soup is bland, a loaf is dense, a sauce has split. [which dish, the four levels, the
   word for unsteady, what a right amount that came out uneven looks like]. Steady is not said: a bland soup is bland.
   After a slash: the short form, for the board. */
var SIG_DISHES = [
  [/^(soup|tomato soup|onion soup|chili)$/i, ['nothing', 'bland', 'well seasoned/good', 'too salty'], 'patchy'],
  [/^(chowder|bisque)$/i, ['cold', 'too cool', 'hot', 'too hot'], 'uneven', 'hot only in places/patchy'],
  [/^(stock|stockpot)$/i, ['cold', 'slow to boil/not boiling', 'boiling well/boiling', 'boiling over/too hot'], 'on and off', 'boiling on and off/on and off'],
  [/^pasta$/i, ['raw', 'hard in the middle/too hard', 'cooked through/cooked', 'mushy'], 'patchy', 'cooked in patches/patchy'],
  [/^(rice|rice bowl|dumplings)$/i, ['raw', 'undercooked', 'cooked through/cooked', 'mushy'], 'patchy', 'cooked in patches/patchy'],
  [/^(roast|roast chicken)$/i, ['raw', 'raw in the middle/undercooked', 'cooked through/cooked', 'dried out'], 'patchy', 'cooked in patches/patchy'],
  [/^pot roast$/i, ['raw', 'tough', 'tender', 'falling apart/too soft'], 'patchy', 'tender in places/patchy'],
  [/^(fish|salmon|chicken|steak|fried chicken|fries|bacon|pancakes)$/i, ['raw', 'undercooked', 'cooked right/cooked', 'dried out'], 'blotchy', 'browned in blotches/blotchy'],
  [/^(sauce|stir-fry sauce|gravy|cheese sauce|pastry cream)$/i, ['nothing', 'thin', 'smooth and thick/smooth', 'too thick'], 'lumpy', 'full of lumps/lumpy'],
  [/^(butter sauce|hollandaise)$/i, ['nothing', 'thin', 'smooth', 'split'], 'grainy', 'grainy and split/split'],
  [/^custard$/i, ['nothing', 'runny', 'smooth', 'curdled'], 'lumpy', 'full of lumps/lumpy'],
  [/^(caramel|buttercream)$/i, ['nothing', 'runny', 'smooth', 'stiff'], 'gritty', 'gritty'],
  [/^ganache$/i, ['nothing', 'runny', 'silky', 'stiff'], 'grainy', 'grainy'],
  [/^(gold|berry) mousse$/i, ['nothing', 'too soft to stand/too soft', 'holding its shape/firm', 'rubbery'], 'patchy', 'soft in places/patchy'],
  [/^chocolate shells$/i, ['nothing', 'soft and dull/dull', 'glossy', 'brittle'], 'streaky', 'streaked'],
  [/^(loaf|white loaves|sourdough|rolls|pan rolls|muffins|souffle|cake|pound cake|layers)$/i, ['flat', 'small and dense/dense', 'well risen', 'risen too far/over-risen'], 'uneven', 'risen unevenly/uneven'],
  [/^(cookies|(first|second) batch)$/i, ['raw', 'barely spread/too thick', 'just right', 'spread too thin/too thin'], 'uneven', 'spread unevenly/uneven'],
  [/^(low|top) cookies$/i, ['raw', 'pale', 'golden', 'too dark'], 'blotchy', 'browned in blotches/blotchy'],
  [/^(topping|crust)$/i, ['raw', 'pale', 'browned', 'burnt'], 'blotchy', 'browned in blotches/blotchy'],
  [/^(apple pie|quiche)$/i, ['raw', 'crumbly', 'tender', 'tough'], 'patchy', 'tender in places/patchy'],
  [/^croissants$/i, ['raw', 'bready', 'flaky', 'greasy'], 'patchy', 'flaky only in places/patchy'],
  [/^bagels$/i, ['raw', 'underbaked', 'baked right/baked', 'overbaked'], 'uneven', 'all different/uneven'],
  [/^dough$/i, ['nothing', 'barely mixed/undermixed', 'smooth', 'overworked'], 'patchy', 'dry in patches/patchy']
];
function sigDish(skin, part) {
  if (skin !== 'kitchen' || !part || part.t !== 'load') return null;
  for (var i = 0; i < SIG_DISHES.length; i++) if (SIG_DISHES[i][0].test(part.n)) {
    var d = SIG_DISHES[i], mix = d[3] || d[2], long = function (w) { return w.split('/')[0]; }, brief = function (w) { return w.split('/').pop(); };
    return { levels: d[1].map(long), odd: d[2], mixed: long(mix), chips: d[1].map(brief), mixedChip: brief(mix), dish: true, own: true };
  }
  return null;
}
function sigLook(skin, part) {
  var dish = sigDish(skin, part);
  if (dish) return dish;
  if (!part || (part.t !== 'load' && part.t !== 'meter') || !/^(electric|car|aircraft|phone|hvac)$/.test(skin) && !/\blight$/i.test(part.n)) return null;
  if (part.t === 'meter' && !/\b(light|lamps|screen)$/i.test(part.n)) return sigLevelWords(skin, part) ? null : { levels: ['nothing', 'low', 'normal', 'high'], odd: 'jumping' };
  for (var i = 0; i < SIG_LOOKS.length; i++) if (SIG_LOOKS[i][0].test(part.n)) return { levels: sigLevelWords(skin, part) || SIG_LOOKS[i][1], odd: SIG_LOOKS[i][2], own: !sigLevelWords(skin, part) };
  if (sigLevelWords(skin, part)) return skin === 'electric' ? { levels: sigLevelWords(skin, part), odd: 'stopping and starting' } : null;
  return skin === 'hvac' ? null : { levels: ['off', 'weak', 'working', 'too strong'], odd: 'on and off', own: true };
}
function sigLevelWords(skin, part) { var kd = sigKindFor(skin, part, 'levels'); return kd ? kd.levels : null; }
