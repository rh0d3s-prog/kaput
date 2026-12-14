/* Instruments and fault names fit the part (src/ext/signal-tools.js): nobody tastes a burner, soil-tests a pipe,
   puts refrigerant gauges on a thermostat wire or a multimeter on a fuel line; a fuel line is never an "open
   circuit" and a burner never "under-done". Then: no job's story, scene or questions name its culprit's fault in the
   part's own words, and every fault name and explanation exists for every part of every written job. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);
const T = boot({ ext: 'window.__t = { tool: sigToolFor, modes: sigModeWords, words: sigToolWords };' });
const X = T.sandbox.__t;
const tool = (sk, k, n) => X.tool(sk, k, { n: n, t: 'wire' }), mode = (sk, m, n) => X.modes(sk, m, { n: n })[0];

// Instruments.
[['kitchen', 'Back burner', 'thermometer'], ['kitchen', 'Oven dial', 'thermometer'], ['kitchen', 'Gas', 'manometer'], ['kitchen', 'Mixer', 'speed check'],
  ['kitchen', 'Tomato simmer', 'taste'], ['kitchen', 'Sauce', 'taste'],
  ['kitchen', 'Plate warmer', 'thermometer'], ['kitchen', 'Soup pipe', 'pressure gauge'], ['kitchen', 'Right probe', 'reading check'], ['kitchen', 'Left lead', 'reading check'], ['kitchen', 'Heater', 'thermometer'], ['kitchen', 'Vinegar rinse', 'close look'], ['kitchen', 'Hall pipe', 'manometer'],
  ['kitchen', 'Baking sheet', 'thermometer'], ['kitchen', 'Weighed salt', 'poke test'], ['kitchen', 'Feeding', 'float test'], ['kitchen', 'Pineapple', 'set test'], ['kitchen', 'Solid chocolate', 'taste'], ['kitchen', 'Water tank', 'close look'], ['kitchen', 'Oven main', 'manometer'],
  ['garden', 'Main line', 'pressure gauge'], ['garden', 'Lawn valve', 'pressure gauge'], ['garden', 'Rose soil', 'soil test'], ['garden', 'Sun', 'light meter'],
  ['hvac', 'Cooling wire', 'multimeter'], ['hvac', 'Transformer', 'multimeter'], ['hvac', 'Line set', 'gauge set'], ['hvac', 'Supply duct', 'airflow meter'], ['hvac', 'Supply air', 'thermometer'], ['hvac', 'Gas shutoff', 'manometer'],
  ['car', 'Fuel line', 'fuel pressure gauge'], ['car', 'Carburetor', 'fuel pressure gauge'], ['car', 'Spark plug', 'spark tester'], ['car', 'Cylinder', 'compression gauge'],
  ['car', 'Starter cable', 'multimeter'], ['aircraft', 'Left tank', 'fuel dipstick'], ['aircraft', 'Main bus', 'multimeter'],
  ['plumbing', 'Main stack', 'flow test'], ['plumbing', 'Upper thermostat', 'multimeter'], ['plumbing', 'Pressure switch', 'multimeter'], ['kitchen', 'Street main', 'manometer'], ['network', 'Barrel joint', 'signal meter'], ['clinic', 'Food pipe', 'throat exam'], ['hvac', 'House air', 'airflow meter'], ['plumbing', 'Supply duct', 'airflow meter'], ['plumbing', 'Shower line', 'pressure gauge'],
  ['clinic', 'Left canal', 'hearing test'], ['clinic', 'Nerves', 'nerve test'], ['clinic', 'Diet', 'food diary'], ['clinic', 'Thyroid', 'lab test'],
  ['clinic', 'Clinic cuff', 'repeat reading'], ['clinic', 'Tablets', 'pill count'], ['clinic', 'Left loops', 'eye movement check'], ['clinic', 'Potassium taken', 'food diary'], ['clinic', 'Shoulder joint', 'movement test'], ['clinic', 'Gallbladder', 'ultrasound'], ['clinic', 'Liver capsule', 'ultrasound'], ['clinic', 'Lung base', 'chest exam'], ['clinic', 'Insulin pen', 'pen check'], ['clinic', 'Injection spot', 'skin check'],
  ['garden', 'Fall trim', 'close look'], ['garden', 'Vine stem', 'close look'], ['garden', 'Dawn soak', 'pressure gauge'], ['garden', 'Iron feed', 'label check'], ['garden', 'Spring feed', 'label check'], ['garden', 'Pepper soil', 'trowel test'], ['garden', 'Pepper probe', 'probe readout'], ['garden', 'Pepper box', 'control check'], ['garden', 'Raked ground', 'close look'], ['garden', 'Intake joint', 'pressure gauge'],
  ['bike', 'Rider', 'cadence check'], ['bike', 'Shift cable', 'tension gauge'], ['bike', 'Chain', 'drive check'], ['bike', 'Master cylinder', 'pressure check'],
  ['electric', 'Breaker 7', 'meter'], ['process', 'Pay run', 'statement check'], ['process', 'Forms desk', 'status check'], ['hvac', 'Run capacitor', 'multimeter'], ['kitchen', 'Yeast', 'proof test'], ['kitchen', 'Whip', 'peak check'], ['kitchen', 'Measure', 'scale check'], ['plumbing', 'Kitchen drain', 'flow test'], ['plumbing', 'Up valve', 'pipe thermometer'], ['network', 'Office coax', 'signal meter'], ['clinic', 'Bladder wall', 'urine test'], ['bike', 'Seatpost', 'torque check'], ['car', 'Main pickup', 'fuel pressure gauge'], ['car', 'Tap on', 'fuel pressure gauge']
].concat([['plumbing', 'Gas line', 'manometer'], ['plumbing', 'Outside air', 'airflow meter'], ['plumbing', 'Bath water', 'pipe thermometer'], ['plumbing', 'Ceiling run', 'flow test']]).forEach(([sk, n, w]) => T.expect(tool(sk, 'meter', n) === w, sk + '/' + n + ': measured with a ' + w + ' (got ' + tool(sk, 'meter', n) + ')'));
T.expect(X.words({ skin: 'kitchen', parts: [{ n: 'Gas', t: 'supply' }, { n: 'Sauce pan', t: 'wire' }, { n: 'Season', t: 'wire' }, { n: 'Sauce', t: 'load' }] }, 'meter') === 'manometer or taste',
  'a bench lists every instrument it uses');

// Fault names.
[['car', 'weak', 'Fuel line', 'Partly blocked'], ['car', 'dead', 'Carburetor', 'Blocked'], ['car', 'gappy', 'Spark plug', 'Misfiring'], ['car', 'weak', 'Cylinder', 'Low compression'],
  ['car', 'weak', 'Starter cable', 'Voltage drop'], ['kitchen', 'high', 'Plate warmer', 'Too hot'], ['kitchen', 'short', 'Soup pipe', 'Leaking'], ['kitchen', 'weak', 'Steam header', 'Low on steam'], ['kitchen', 'weak', 'Left lead', 'Losing signal'], ['kitchen', 'noisy', 'Vinegar rinse', 'Contaminated'], ['kitchen', 'high', 'Baking sheet', 'Too warm'], ['kitchen', 'high', 'Weighed salt', 'Left out'], ['kitchen', 'high', 'Weighed yeast', 'Too much'], ['kitchen', 'weak', 'Feeding', 'Too little lift'], ['kitchen', 'weak', 'Pineapple', 'Loose set'], ['kitchen', 'gappy', 'Solid chocolate', 'Uneven set'], ['kitchen', 'dead', 'Steam jet', 'Does nothing'], ['kitchen', 'weak', 'Back burner', 'Running cool'], ['kitchen', 'weak', 'Braise', 'Under-cooked'], ['kitchen', 'weak', 'Whip', 'Under-whipped'], ['kitchen', 'weak', 'Season', 'Under-seasoned'], ['electric', 'dead', 'Bath GFCI', 'Tripped'], ['electric', 'weak', 'Ext cord', 'Voltage drop'], ['hvac', 'stuck', 'Contactor', 'Welded shut'], ['garden', 'high', 'Soil B', 'Waterlogged'], ['clinic', 'weak', 'Right middle ear', 'Fluid behind the eardrum'], ['process', 'high', 'Power site', 'Duplicating'], ['process', 'weak', 'Pay file', 'Running late'], ['process', 'weak', 'Pay run', 'Short'],
  ['electric', 'high', 'Sensor plug', 'Reading hot'], ['car', 'weak', 'Siphon valve', 'Partly blocked'], ['car', 'dead', 'Fuel shutoff', 'Blocked'], ['car', 'gappy', 'Suction hose', 'Drawing air'],
  ['garden', 'weak', 'Main line', 'Partly blocked'], ['garden', 'weak', 'Roses', 'Starved'], ['clinic', 'weak', 'Left canal', 'Narrowed'], ['clinic', 'weak', 'Nerves', 'Pinched'],
  ['clinic', 'weak', 'Thyroid', 'Underactive'], ['aircraft', 'dead', 'Left tank', 'Empty'], ['bike', 'gappy', 'Rear hose', 'Air in the line'],
  ['bike', 'noisy', 'Seatpost', 'Creaking'], ['bike', 'stuck', 'Brake pads', 'Rubbing'], ['plumbing', 'dead', 'Upper thermostat', 'Not calling'], ['plumbing', 'gappy', 'Check valve', 'Leaking back'], ['plumbing', 'gappy', 'Main shutoff', 'Chattering'], ['plumbing', 'high', 'Expansion tank', 'Waterlogged'], ['process', 'gappy', 'My wallet', 'Not syncing'], ['process', 'dead', 'Cancel notice', 'Not delivered'], ['garden', 'high', 'Kale emitters', 'Wrong size'], ['network', 'noisy', 'Power strip', 'Scrambling the signal'], ['clinic', 'weak', 'Stomach valve', 'Leaky'], ['car', 'high', 'Sense lead', 'Poor connection'], ['aircraft', 'weak', 'Right regulator', 'Undercharging'], ['car', 'weak', 'Main pickup', 'Partly blocked'], ['car', 'high', 'Rectifier', 'Overcharging'], ['car', 'dead', 'Tap on', 'Blocked'],
  ['clinic', 'high', 'Clinic cuff', 'Too small'], ['clinic', 'high', 'Posture', 'Adding to the number'], ['clinic', 'high', 'Tablets', 'Too strong'], ['clinic', 'high', 'Box filling', 'Doubled up'], ['clinic', 'gappy', 'Right loops', 'Loose crystals'], ['clinic', 'weak', 'Gut uptake', 'Poor uptake'], ['clinic', 'weak', 'Magnesium', 'Running low'], ['clinic', 'short', 'Gallbladder', 'Blocked by a stone'], ['clinic', 'short', 'Lung base', 'Irritating the nerve'], ['clinic', 'noisy', 'Injection spot', 'Lumpy'],
  ['garden', 'dead', 'Fall trim', 'Wrong season'], ['garden', 'dead', 'Winter cold', 'Buds lost'], ['garden', 'short', 'Late frost', 'Dying back'], ['garden', 'stuck', 'Bed soil', 'Always soggy'], ['garden', 'weak', 'Lawn lime', 'Sweetening the soil'], ['garden', 'weak', 'Pine mulch', 'Too thin'], ['garden', 'weak', 'Sour soil', 'Too sweet'], ['garden', 'weak', 'Root iron', 'Washing away'], ['garden', 'drift', 'Pepper probe', 'Air gap'], ['garden', 'deaf2', 'Pepper box', 'Ignores the probe'], ['garden', 'dead', 'Spring feed', 'Stops all seed'], ['garden', 'dead', 'Grass seed', 'Nothing grows'], ['garden', 'short', 'Straw cover', 'Rotting'], ['garden', 'gappy', 'Intake joint', 'Drawing air'], ['garden', 'noisy', 'Pressure tank', 'Surging'],
  ['clinic', 'weak', 'Sugar control', 'Set too low'], ['bike', 'weak', 'Outer piston', 'Sticking'], ['bike', 'weak', 'Rear hose', 'Spongy'], ['process', 'dead', 'Gym permission', 'Not on file'],
  ['process', 'dead', 'Routing number', 'Retired'], ['process', 'weak', 'Fee setting', 'Taking fees first'], ['process', 'weak', 'Tax estimate', 'Set too low'], ['process', 'gappy', 'Garden items', 'In the wrong group'], ['process', 'high', 'Reversal', 'Not taken out'], ['process', 'rounded', 'Card batch', 'Closing late'], ['text', 'short', 'often', 'Looks both ways'],
  ['process', 'weak', 'Checking', 'Short'], ['process', 'dead', 'Payments', 'Stopped'], ['garden', 'weak', 'Root ball', 'Root-bound'], ['hvac', 'dead', 'Pressure hose', 'Blocked']
].concat([['plumbing', 'noisy', 'Water softener', 'Losing resin'], ['plumbing', 'weak', 'Check 2', 'Hanging part way'], ['electric', 'dead', 'Exit eye', 'Not seeing'], ['hvac', 'dead', 'Louver motor', 'Burned out']]).forEach(([sk, m, n, w]) => T.expect(mode(sk, m, n) === w, sk + '/' + n + ' ' + m + ': named ' + w + ' (got ' + mode(sk, m, n) + ')'));

// The Plant floor's words (hard-logic).
T.expect(X.modes('electric', 'stuck', { n: 'Contactor K2', t: 'switch' })[0] === 'Welded shut', 'a contactor welds shut');

// Grounded's words (hard-aviation).
T.expect(X.modes('aircraft', 'weak', { n: 'Left vent', t: 'wire' })[0] === 'Partly blocked', 'a tank vent is restricted, not a voltage drop');
T.expect(X.modes('aircraft', 'stuck', { n: 'Left mag', t: 'not' })[0] === 'Will not turn off', 'a magneto will not turn off');
T.expect(X.modes('aircraft', 'stuck', { n: 'Engine', t: 'or' })[0] === 'Runs on', 'an engine with no spark runs on');
T.expect(X.tool('aircraft', 'meter', { n: 'Right P-lead', t: 'wire' }) === 'ohmmeter', 'a P-lead is read with an ohmmeter');

// Part type names.
const X2 = boot({ ext: 'window.__ty = sigTypeWords;' }).sandbox.__ty;
[['car', 'supply', 'Fuel tank', 'Fuel tank'], ['car', 'wire', 'Fuel line', 'Fuel path'], ['car', 'and', 'Cylinder', 'Cylinder'], ['car', 'supply', 'Flywheel', 'Magneto'],
  ['car', 'supply', 'Battery', 'Battery'], ['aircraft', 'supply', 'Left tank', 'Fuel tank'], ['kitchen', 'supply', 'Gas', 'Gas supply'], ['kitchen', 'supply', 'Boiler', 'Boiler'], ['kitchen', 'wire', 'Soup pipe', 'Steam pipe'], ['kitchen', 'switch', 'Soup valve', 'Steam valve'], ['kitchen', 'wire', 'Left lead', 'Reading path'], ['kitchen', 'meter', 'Readout', 'Readout'], ['kitchen', 'supply', 'Heater', 'Heater'], ['kitchen', 'meter', 'Gas gauge', 'Gas gauge'], ['kitchen', 'wire', 'Hall pipe', 'Gas line'], ['kitchen', 'meter', 'Deck gauge', 'Gas gauge'], ['kitchen', 'wire', 'Oven main', 'Gas line'], ['electric', 'wire', 'Motor', 'Motor'], ['electric', 'and', 'Bake element', 'Two-leg load'], ['hvac', 'regulator', 'Transformer', 'Transformer'], ['kitchen', 'supply', 'Flour', 'Pantry'],
  ['clinic', 'wire', 'Clinic cuff', 'Cuff'], ['clinic', 'wire', 'Box filling', 'Pill box'], ['clinic', 'wire', 'Right loops', 'Balance loops'], ['clinic', 'wire', 'Gut uptake', 'Gut wall'], ['clinic', 'wire', 'Shoulder joint', 'Joint or muscle'], ['clinic', 'wire', 'Gallbladder', 'Organ'], ['clinic', 'wire', 'Lung base', 'Lung'], ['clinic', 'filter', 'Three months', 'Average'],
  ['garden', 'wire', 'Fall trim', 'Step'], ['garden', 'wire', 'Lawn lime', 'Step'], ['garden', 'wire', 'Spring feed', 'Step'], ['garden', 'switch', 'Pepper dial', 'Dial'], ['garden', 'filter', 'Pressure tank', 'Pressure tank'],
  ['bike', 'wire', 'Chain', 'Drive part'], ['bike', 'wire', 'Shift cable', 'Cable'], ['bike', 'limit', 'Clutch plates', 'Clutch'], ['plumbing', 'wire', 'Main stack', 'Drain pipe'],
  ['bike', 'wire', 'Seatpost', 'Contact point'], ['bike', 'buffer', 'Caliper arm', 'Sprung part'], ['bike', 'switch', 'Seated', 'Position'], ['car', 'wire', 'Stator plug', 'Plug'],
  ['car', 'regulator', 'Rectifier', 'Regulator rectifier'], ['car', 'meter', 'Relay click', 'Sound'], ['process', 'not', 'Web plan', 'Plan'], ['network', 'filter', 'Power strip', 'Surge filter'], ['plumbing', 'and', 'Upstairs valve', 'Zone valve'], ['electric', 'wire', 'Wall dimmer', 'Dimmer'], ['car', 'wire', 'Pump relay', 'Relay'], ['car', 'wire', 'Ignition box', 'Ignition box'], ['car', 'switch', 'Tap on', 'Fuel valve'], ['car', 'wire', 'Battery', 'Battery']
].concat([['plumbing', 'and', 'Burner', 'Burner'], ['plumbing', 'and', 'Heating coil', 'Heating coil'], ['plumbing', 'and', 'Balancing valve', 'Balancing valve'], ['plumbing', 'wire', 'Cold stop', 'Service stop'], ['plumbing', 'switch', 'Selector 1', 'Run selector'], ['plumbing', 'and', 'Pit', 'Pump pit'], ['plumbing', 'and', 'Shower mixer', 'Mixing valve'], ['electric', 'wire', 'Exit reader', 'Ticket reader'], ['electric', 'wire', 'Charge board', 'Circuit board']]).forEach(([sk, t, n, w]) => T.expect(X2(sk, t, { n: n, t: t })[0] === w, sk + '/' + n + ': a ' + t + ' is called ' + w + ' (got ' + X2(sk, t, { n: n, t: t })[0] + ')'));

T.expect(X2('electric', 'limit', { n: 'Voltage monitor', t: 'limit' })[0] === 'Voltage monitor', 'a voltage monitor is called one');

[['supply', 'Airframe ground', 'Ground'], ['wire', 'Left P-lead', 'Grounding wire'], ['not', 'Left mag', 'Magneto'], ['wire', 'Left harness', 'Ignition leads'], ['or', 'Engine', 'Engine'],
  ['sensor', 'Current sensor', 'Current sensor'], ['not', 'Light driver', 'Light driver'], ['wire', 'Left vent', 'Tank vent'], ['or', 'Selector valve', 'Fuel selector'], ['switch', 'Left select', 'Fuel valve']
].forEach(([t, n, w]) => T.expect(X2('aircraft', t, { n: n, t: t })[0] === w, 'aircraft/' + n + ': a ' + t + ' is called ' + w));

// The hard electrical set's own words.
T.expect(X.tool('electric', 'meter', { n: 'Feeder clamp', t: 'sensor' }) === 'clamp meter' && X.modes('electric', 'high', { n: 'Feeder clamp', t: 'sensor' })[0] === 'Reading high' && X2('electric', 'sensor', { n: 'Feeder clamp', t: 'sensor' })[0] === 'Current clamp', 'a current clamp is read with a clamp meter, and reads high');
T.expect(X.modes('electric', 'stuck', { n: 'Lot contactor', t: 'buffer' })[0] === 'Welded shut' && X2('electric', 'buffer', { n: 'Lot contactor', t: 'buffer' })[0] === 'Contactor', 'a lighting contactor welds shut');
T.expect(X2('electric', 'buffer', { n: 'Gen controller', t: 'buffer' })[0] === 'Controller' && X2('electric', 'limit', { n: 'Load manager', t: 'limit' })[0] === 'Load manager' && X2('electric', 'buffer', { n: 'Drive output', t: 'buffer' })[0] === 'Drive', 'a controller, a load manager and a drive are called what they are');
// The hard heating set's own words.
T.expect(X.tool('hvac', 'meter', { n: 'Tank regulator', t: 'regulator' }) === 'manometer' && X.modes('hvac', 'weak', { n: 'Tank regulator', t: 'regulator' })[0] === 'Low output' && X.modes('hvac', 'high', { n: 'Valve regulator', t: 'regulator' })[0] === 'Set too high' && X2('hvac', 'regulator', { n: 'House regulator', t: 'regulator' })[0] === 'Gas regulator', 'a gas regulator is read with a manometer');
T.expect(X.tool('hvac', 'meter', { n: 'Barn strainer', t: 'wire' }) === 'manometer' && X2('hvac', 'wire', { n: 'Barn strainer', t: 'wire' })[0] === 'Gas line' && X2('hvac', 'wire', { n: 'Second burner', t: 'wire' })[0] === 'Burner' && X2('hvac', 'switch', { n: 'Barn valve', t: 'switch' })[0] === 'Gas valve' && X2('hvac', 'supply', { n: 'Propane tank', t: 'supply' })[0] === 'Gas supply', 'propane piping and burners are read in gas pressure');
T.expect(X.tool('hvac', 'meter', { n: 'Mixing valve', t: 'regulator' }) === 'pipe thermometer' && X2('hvac', 'regulator', { n: 'Mixing valve', t: 'regulator' })[0] === 'Mixing valve' && X2('hvac', 'and', { n: 'Bed pipe', t: 'and' })[0] === 'Zone pipe', 'hot water piping is read with a pipe thermometer');
T.expect(X2('hvac', 'or', { n: 'Boiler', t: 'or' })[0] === 'Boiler' && X2('hvac', 'supply', { n: 'Boiler', t: 'supply' })[0] === 'Boiler', 'a boiler is called a boiler');
T.expect(X.modes('hvac', 'dead', { n: 'Bed end-switch', t: 'fuse' })[0] === 'Never closes' && X2('hvac', 'fuse', { n: 'Coil switch', t: 'fuse' })[0] === 'Small switch' && X2('hvac', 'and', { n: 'Melt board', t: 'and' })[0] === 'Control board', 'a small switch on a valve or a coil never closes, and a melt board is a control board');

// The hard sets on the road (2026-12-13): pedal tracks, the air side of an engine, a fuse you pull.
T.expect(mode('car', 'weak', 'Track two') === 'Reads low' && mode('car', 'weak', 'Airflow sensor') === 'Reads low' && mode('car', 'weak', 'Intake duct') === 'Partly blocked' && tool('car', 'meter', 'Outside air') === 'airflow meter', 'a pedal track and an airflow sensor read low, an intake duct is restricted');
T.expect(X2('car', 'switch', { n: 'Fuse nine', t: 'switch' })[0] === 'Fuse' && X2('car', 'wire', { n: 'Key reader', t: 'wire' })[0] === 'Key reader' && X2('car', 'supply', { n: 'Outside air', t: 'supply' })[0] === 'Outside air', 'a fuse you pull is a fuse, not a switch; a key reader and the outside air are called what they are');
T.expect(X2('car', 'load', { n: 'Outer pair', t: 'load' })[0] === 'Cylinders' && X.modes('car', 'dead', { n: 'Inner pair', t: 'load' })[0] === 'Not firing' && X.tool('car', 'meter', { n: 'Outer pair', t: 'load' }) === 'cylinder balance test', 'a pair of cylinders fires or does not');
T.expect(mode('car', 'weak', 'Vacuum hose') === 'Split' && tool('car', 'meter', 'Engine vacuum') === 'vacuum gauge' && mode('car', 'weak', 'Carburetors') === mode('car', 'weak', 'Carburetor') && tool('car', 'meter', 'Diaphragm') === 'fuel pressure gauge', 'a vacuum hose splits; the tap and the carburetors are read for fuel');
T.expect(X.modes('car', 'weak', { n: 'Leg two', t: 'wire' })[0] === 'Low output' && X2('car', 'wire', { n: 'Leg two', t: 'wire' })[0] === 'Stator winding' && X2('car', 'wire', { n: 'Pin two', t: 'wire' })[0] === 'Connector pin' && X2('car', 'and', { n: 'Diode bridge', t: 'and' })[0] === 'Rectifier' && X2('car', 'supply', { n: 'Rotor', t: 'supply' })[0] === 'Rotor', 'a stator leg is low on output, its pin is a pin, the bridge is a rectifier');
T.expect(X.modes('car', 'weak', { n: 'Coils', t: 'wire' })[0] === 'Weak spark' && X2('car', 'supply', { n: 'Charging system', t: 'supply' })[0] === 'Charging system' && X2('car', 'load', { n: 'Battery charge', t: 'load' })[0] === 'Charge' && X2('car', 'wire', { n: 'Ignition module', t: 'wire' })[0] === 'Ignition module', 'coils spark, and the charging parts are called what they are');
T.expect(X.modes('bike', 'weak', { n: 'Clutch cable', t: 'wire' })[0] === 'No free play' && mode('bike', 'weak', 'Pressure plate') === 'Dragging' && mode('bike', 'noisy', 'Drive face') === 'Rough' && X2('bike', 'and', { n: 'Clutch plates', t: 'and' })[0] === 'Clutch' && X2('bike', 'switch', { n: 'Coasting', t: 'switch' })[0] === 'Load', 'a clutch cable has no free play, a clutch part drags, a gear face goes rough');
{ const ty = (t, n) => X2('bike', t, { n: n, t: t })[0], md = (m, n, t) => X.modes('bike', m, { n: n, t: t })[0];
  T.expect(md('weak', 'Left spoke nuts', 'wire') === 'Backed off' && ty('wire', 'Right spokes') === 'Wheel part' && ty('wire', 'Axle') === 'Wheel part' && ty('supply', 'Rim') === 'Rim' && ty('and', 'Hub shell') === 'Hub' && ty('load', 'Wheel stiffness') === 'Feel', 'spoke nipples back off, and the parts of a wheel are called what they are');
  T.expect(md('noisy', 'Thru axle', 'wire') === 'Creaking' && ty('wire', 'Race hub') === 'Wheel hub' && ty('switch', 'Spare wheel') === 'Wheel swap' && ty('or', 'Frame ends') === 'Either side' && ty('regulator', 'Cage spring') === 'Spring' && ty('load', 'Lower run') === 'Chain run', 'a thru axle creaks, a wheel is swapped, a cage spring is a spring');
  T.expect(ty('supply', 'Stoker') === 'Rider' && ty('switch', 'Captain pushing') === 'Rider effort' && ty('or', 'Rear cranks') === 'Either side', 'a tandem has two riders');
  T.expect(md('short', 'Splitter', 'wire') === 'Leaking' && ty('wire', 'Splitter') === 'Brake splitter' && ty('and', 'Front axle') === 'Both wheels' && ty('load', 'Front stop') === 'Brake' && ty('or', 'Rear housing') === 'Cable housing' && ty('switch', 'Rear tops') === 'Brake lever', 'a brake splitter leaks, and two levers share one housing'); }

// What an output shows for free is in its own terms where it has them.
const FW = boot({ ext: 'window.__w = sigWords;' }).sandbox.__w;
T.expect(FW('free', 0, 'electric', { n: 'Drum', t: 'load' }) === 'not running' && FW('free', 4, 'electric', { n: 'Drum', t: 'load' }) === 'running normally, steady' &&
  FW('free', 4, 'electric', { n: 'Hall lamp', t: 'load' }) === 'bright, steady', 'a drum runs, a lamp is bright');
T.expect(FW('free', 2, 'process', { n: 'Rent paid', t: 'load' }) === 'less than normal, steady', 'money reads in plain amounts');

// A fuse is known by its type, not its name (a fuse box is not a fuse).
T.expect(X.modes('electric', 'dead', { n: 'Line fuse', t: 'fuse' })[0] === 'Blown' && X.modes('car', 'dead', { n: 'Fuse box', t: 'wire' })[0] !== 'Blown', 'a fuse blows, a fuse box does not');

// Plural parts take a plural verb.
const PAST = boot({ ext: 'window.__p = sigModePastFor;' }).sandbox.__p;
T.expect(PAST('bike', 'trips', { n: 'Clutch plates' }).indexOf('were ') === 0 && PAST('kitchen', 'dead', { n: 'Gas' }).indexOf('was ') === 0, 'Clutch plates were, but Gas was');

// Every written job: its culprit's fault in its own words is not in what the customer or the scene says, and every
// part's every fault has a name, a line and a past tense.
let jobs = 0, parts = 0;
for (const s of SC.sets()) for (const j of s.jobs) {
  if (!j.rig) continue;
  const v = S.validate(j.rig, 200000), c = S.culprit(v.C);
  jobs++;
  j.rig.parts.forEach(p => S.modesFor(p.t, j.rig).forEach(m => {
    parts++;
    const w = X.modes(j.rig.skin, m, p);
    if (!(w[0] && w[1] && w[2])) T.expect(false, j.id + '/' + p.n + ' ' + m + ': has a name, a line and a past tense');
  }));
  if (!c) continue;
  const name = X.modes(j.rig.skin, S.MODES[c.mode], j.rig.parts[c.p])[0];
  const text = [j.rig.story, j.scene].concat((j.questions || []).map(q => q.q + ' ' + q.a)).join(' ');
  T.expect(!new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text), j.id + ': nothing the customer says names the fault (' + name + ')');
}
T.expect(jobs > 200 && parts > 2000, 'every written job checked (' + jobs + ' jobs, ' + parts + ' part faults)');
T.done('tools');
