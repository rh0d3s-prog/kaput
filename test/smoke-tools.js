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
  ['garden', 'Main line', 'pressure gauge'], ['garden', 'Lawn valve', 'pressure gauge'], ['garden', 'Rose soil', 'soil test'], ['garden', 'Sun', 'light meter'],
  ['hvac', 'Y wire', 'multimeter'], ['hvac', 'Transformer', 'multimeter'], ['hvac', 'Line set', 'gauge set'], ['hvac', 'Supply duct', 'airflow meter'], ['hvac', 'Supply air', 'thermometer'], ['hvac', 'Gas shutoff', 'manometer'],
  ['car', 'Fuel line', 'fuel pressure gauge'], ['car', 'Carburetor', 'fuel pressure gauge'], ['car', 'Spark plug', 'spark tester'], ['car', 'Cylinder', 'compression gauge'],
  ['car', 'Starter cable', 'multimeter'], ['aircraft', 'Left tank', 'fuel dipstick'], ['aircraft', 'Main bus', 'multimeter'],
  ['plumbing', 'Main stack', 'flow test'], ['plumbing', 'Upper thermostat', 'multimeter'], ['plumbing', 'Pressure switch', 'multimeter'], ['kitchen', 'Street main', 'manometer'], ['network', 'Barrel joint', 'signal meter'], ['clinic', 'Food pipe', 'throat exam'], ['hvac', 'House air', 'airflow meter'], ['plumbing', 'Supply duct', 'airflow meter'], ['plumbing', 'Shower line', 'pressure gauge'],
  ['clinic', 'Left canal', 'hearing test'], ['clinic', 'Nerves', 'nerve test'], ['clinic', 'Diet', 'food diary'], ['clinic', 'Thyroid', 'lab test'],
  ['bike', 'Rider', 'cadence check'], ['bike', 'Shift cable', 'tension gauge'], ['bike', 'Chain', 'drive check'], ['bike', 'Master cylinder', 'pressure check'],
  ['electric', 'Breaker 7', 'meter'], ['process', 'Pay run', 'statement check'], ['process', 'Forms desk', 'status check'], ['hvac', 'Run capacitor', 'multimeter'], ['kitchen', 'Yeast', 'proof test'], ['kitchen', 'Whip', 'peak check'], ['kitchen', 'Measure', 'scale check'], ['plumbing', 'Kitchen arm', 'flow test'], ['plumbing', 'Up valve', 'pipe thermometer'], ['network', 'Office coax', 'signal meter'], ['clinic', 'Bladder wall', 'urine test'], ['bike', 'Seatpost', 'torque check'], ['car', 'Main pickup', 'fuel pressure gauge'], ['car', 'Tap on', 'fuel pressure gauge']
].forEach(([sk, n, w]) => T.expect(tool(sk, 'meter', n) === w, sk + '/' + n + ': measured with a ' + w + ' (got ' + tool(sk, 'meter', n) + ')'));
T.expect(X.words({ skin: 'kitchen', parts: [{ n: 'Gas', t: 'supply' }, { n: 'Sauce pan', t: 'wire' }, { n: 'Season', t: 'wire' }, { n: 'Sauce', t: 'load' }] }, 'meter') === 'manometer or taste',
  'a bench lists every instrument it uses');

// Fault names.
[['car', 'weak', 'Fuel line', 'Restricted'], ['car', 'dead', 'Carburetor', 'Blocked'], ['car', 'gappy', 'Spark plug', 'Misfiring'], ['car', 'weak', 'Cylinder', 'Low compression'],
  ['car', 'weak', 'Starter cable', 'Voltage drop'], ['kitchen', 'weak', 'Back burner', 'Running cool'], ['kitchen', 'weak', 'Braise', 'Under-cooked'], ['kitchen', 'weak', 'Whip', 'Under-whipped'], ['kitchen', 'weak', 'Season', 'Under-seasoned'], ['electric', 'dead', 'Bath GFCI', 'Tripped'], ['electric', 'weak', 'Ext cord', 'Voltage drop'], ['hvac', 'stuck', 'Contactor', 'Welded shut'], ['garden', 'high', 'Soil B', 'Waterlogged'], ['clinic', 'weak', 'Right middle', 'Fluid behind the eardrum'], ['process', 'high', 'Power site', 'Duplicating'], ['process', 'weak', 'Pay file', 'Running late'], ['process', 'weak', 'Pay run', 'Short'],
  ['garden', 'weak', 'Main line', 'Restricted'], ['garden', 'weak', 'Roses', 'Starved'], ['clinic', 'weak', 'Left canal', 'Narrowed'], ['clinic', 'weak', 'Nerves', 'Pinched'],
  ['clinic', 'weak', 'Thyroid', 'Underactive'], ['aircraft', 'dead', 'Left tank', 'Empty'], ['bike', 'gappy', 'Rear hose', 'Air in the line'],
  ['bike', 'noisy', 'Seatpost', 'Creaking'], ['bike', 'stuck', 'Brake pads', 'Rubbing'], ['plumbing', 'dead', 'Upper thermostat', 'Not calling'], ['plumbing', 'gappy', 'Check valve', 'Leaking back'], ['plumbing', 'gappy', 'Main shutoff', 'Chattering'], ['plumbing', 'high', 'Expansion tank', 'Waterlogged'], ['process', 'gappy', 'My wallet', 'Not syncing'], ['process', 'dead', 'Cancel notice', 'Not delivered'], ['garden', 'high', 'Kale emitters', 'Wrong size'], ['network', 'noisy', 'Power strip', 'Scrambling the signal'], ['clinic', 'weak', 'Stomach valve', 'Leaky'], ['car', 'high', 'Sense lead', 'Poor connection'], ['aircraft', 'weak', 'Right regulator', 'Undercharging'], ['car', 'weak', 'Main pickup', 'Restricted'], ['car', 'high', 'Rectifier', 'Overcharging'], ['car', 'dead', 'Tap on', 'Blocked'],
  ['clinic', 'weak', 'Sugar control', 'Set too low'], ['bike', 'weak', 'Outer piston', 'Sticking'], ['bike', 'weak', 'Rear hose', 'Spongy'], ['process', 'dead', 'Gym mandate', 'Not on file'],
  ['process', 'weak', 'Checking', 'Short'], ['process', 'dead', 'Payments', 'Stopped'], ['garden', 'weak', 'Root ball', 'Root-bound'], ['hvac', 'dead', 'Pressure hose', 'Blocked']
].forEach(([sk, m, n, w]) => T.expect(mode(sk, m, n) === w, sk + '/' + n + ' ' + m + ': named ' + w + ' (got ' + mode(sk, m, n) + ')'));

// Part type names.
const X2 = boot({ ext: 'window.__ty = sigTypeWords;' }).sandbox.__ty;
[['car', 'supply', 'Fuel tank', 'Fuel tank'], ['car', 'wire', 'Fuel line', 'Fuel path'], ['car', 'and', 'Cylinder', 'Cylinder'], ['car', 'supply', 'Flywheel', 'Magneto'],
  ['car', 'supply', 'Battery', 'Battery'], ['aircraft', 'supply', 'Left tank', 'Fuel tank'], ['kitchen', 'supply', 'Gas', 'Gas supply'], ['electric', 'wire', 'Motor', 'Motor'], ['electric', 'and', 'Bake element', 'Two-leg load'], ['hvac', 'regulator', 'Transformer', 'Transformer'], ['kitchen', 'supply', 'Flour', 'Pantry'],
  ['bike', 'wire', 'Chain', 'Drive part'], ['bike', 'wire', 'Shift cable', 'Cable'], ['bike', 'limit', 'Clutch plates', 'Clutch'], ['plumbing', 'wire', 'Main stack', 'Drain pipe'],
  ['bike', 'wire', 'Seatpost', 'Contact point'], ['bike', 'buffer', 'Caliper arm', 'Sprung part'], ['bike', 'switch', 'Seated', 'Position'], ['car', 'wire', 'Stator plug', 'Plug'],
  ['car', 'regulator', 'Rectifier', 'Regulator rectifier'], ['car', 'meter', 'Relay click', 'Sound'], ['process', 'not', 'Web plan', 'Plan'], ['network', 'filter', 'Power strip', 'Surge filter'], ['plumbing', 'and', 'Upstairs valve', 'Zone valve'], ['electric', 'wire', 'Wall dimmer', 'Dimmer'], ['car', 'wire', 'Pump relay', 'Relay'], ['car', 'wire', 'Ignition box', 'Ignition box'], ['car', 'switch', 'Tap on', 'Fuel valve'], ['car', 'wire', 'Battery', 'Battery']
].forEach(([sk, t, n, w]) => T.expect(X2(sk, t, { n: n, t: t })[0] === w, sk + '/' + n + ': a ' + t + ' is called ' + w + ' (got ' + X2(sk, t, { n: n, t: t })[0] + ')'));

// What an output shows for free is in its own terms where it has them.
const FW = boot({ ext: 'window.__w = sigWords;' }).sandbox.__w;
T.expect(FW('free', 0, 'electric', { n: 'Drum', t: 'load' }) === 'not running' && FW('free', 4, 'electric', { n: 'Drum', t: 'load' }) === 'running normally, steady' &&
  FW('free', 4, 'electric', { n: 'Hall lamp', t: 'load' }) === 'normal voltage, steady', 'a drum runs, a lamp has voltage');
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
