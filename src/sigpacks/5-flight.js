/* Signal set: Flight line. Preflight inspections on a light aircraft's electrical system: is anything wrong before it
   flies? Some are airworthy. Every job is an inspection (rig.inspect = 1) with a time limit, in the aircraft skin.
   The move is to test every system before signing the logbook: anything switched off can hide a defect.
   Each job is { id, skin, says, rig, scene, move }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'p-ready': 'Seven in the morning at a flying club. The club trainer is tied down on the ramp, and a student pilot is booked at eight. Your job is the preflight on its electrical system. The master switch is on and the volt gauge shows normal, but the nav lights, the pitot heat and the radios are all switched off.',
    'p-dusk': 'A late afternoon flight that will land after sunset, so every light and the radio will be wanted. The aircraft sat in the hangar all week. With the master on, everything on the panel looks normal. The nav lights, the pitot heat and the radio are all switched off.',
    'p-cold': 'A cold, damp morning with cloud forecast at the freezing level. In cloud, the pitot tube that feeds the airspeed indicator can ice over, so its heater must work before this flight. You cannot see it working from the cockpit. The heater is switched off, and so are the nav lights and the radio.',
    'p-radio': 'A charter flight into a busy airport, where the radio has to work from start to finish. The pilot mentions the radio dropped out for a second on the last flight, then came back. The switch that powers the radios is off for engine start.',
    'p-fuel': 'A trainer that was fueled to the top last night and sat on the ramp. This morning the left fuel gauge sits well below the right one. A sender in each tank reports the fuel level to its gauge on the panel. A tank can be dipped with a marked stick, which takes a few minutes on a ladder.',
    'p-alt': 'A four-seat touring aircraft at the run-up area, engine at a fast idle. The ammeter needle shivers instead of sitting still, and the pilot says it started after a long flight last week. The alternator is the generator the engine spins to charge the battery. The radio and the nav lights are off for the run-up.',
    'p-strobe': 'A club aircraft on the ramp at dusk. The red beacon on top of the tail tells other pilots the aircraft is live. It is switched off for now, and so is the landing light. The pilot wants to be away before the daylight goes.',
    'p-night': 'A pilot needs three recent night landings before carrying passengers after dark, and has booked the club aircraft tonight. Three of the lights a night flight needs run through one breaker: the landing light, the taxi light and the panel lights. All three are switched off on the ramp. The last renter wrote in the book that the panel lights seemed dull. The panel lights run through a dimmer so they do not dazzle the pilot.'
  };
  var MOVES = { 'p-fuel': 'compare', 'p-alt': 'shape' };
  // Planned grade (docs/plan-shops.md section 3): preflight inspections against the clock, some airworthy.
  var GRADES = { 'p-fuel': 2, 'p-alt': 3, 'p-ready': 3, 'p-dusk': 3, 'p-cold': 3, 'p-radio': 4, 'p-strobe': 4, 'p-night': 4 };
  function job(id, says, rig) {
    rig.skin = 'aircraft'; rig.inspect = 1;
    var j = { id: id, skin: 'aircraft', says: says, rig: rig, scene: SCENES[id], move: MOVES[id] || 'every', grade: GRADES[id] };
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'p-fuel': ['How an aircraft fuel gauge knows the level',
      'With the master on, the gauge bus powers both fuel gauges. In each tank a sender, usually a float on an arm that moves a variable resistor, turns the fuel level into a signal. The gauge reads that signal and shows it on the panel. Each side has its own tank, sender, gauge and wire.\n\n' +
      'Both tanks were fueled to the top, yet the left gauge read low, because the left sender had drifted and reported less fuel than there was. The right side proved the gauge bus. The only way to know which reading is true is to look: dipping the tank with a marked stick showed it full, so the left sender was wrong, not the fuel.\n\n' +
      'Light aircraft fuel gauges are known to be unreliable. Pilots check the fuel in each tank by eye or with a dipstick before every flight, and plan by time and fuel burn.'],
    'p-alt': ['How an aircraft alternator charges the bus',
      'The engine turns the alternator, which makes alternating current. The rectifier, a set of diodes that pass current one way only, turns it into steady direct current. An output wire carries it to the ammeter and on to the bus tie, where the alternator and the battery meet. The main bus feeds the radio and the nav lights through their switches.\n\n' +
      'A rectifier diode was failing, so the supply came out uneven, which is called ripple, and the ammeter needle shivered with it. The same ripple can put a whine in the radio and stress the battery and avionics. A technician puts a scope or a meter on AC volts across the bus with the engine running. A healthy alternator shows only a small, even ripple, and gaps in that pattern mean a bad diode.\n\n' +
      'An electrical oddity at run-up is a reason to stay on the ground. It is far easier to sort out on the ramp than in cloud at night.'],
    'p-ready': ['How a preflight proves the electrical system',
      'The battery feeds the main bus through the master switch, and the volt gauge reads what the master passes. Three circuits run from the bus, each behind its own switch. They are the avionics master for the radio, the nav switch for the two wingtip lights, and the pitot switch for the heater in the pitot tube that feeds the airspeed indicator.\n\n' +
      'This trainer was airworthy. With every circuit switched off, a normal volt gauge proved only the battery and master. Each circuit had to be switched on and seen working: the radio talking, both nav lights lit on a walk around, and the pitot heat warming. A pilot usually checks pitot heat by a brief, careful touch or by watching the ammeter move when it comes on.\n\n' +
      'Pitot heat gets very hot. Touch it lightly and briefly, and switch it off again so it does not overheat on the ground.'],
    'p-dusk': ['What a dusk preflight still has to cover',
      'Before a flight that ends after sunset the lights get the attention: red on the left wingtip, green on the right. The same bus also feeds the pitot heater, the small element that keeps ice out of the tube the airspeed indicator reads from. Each circuit has its own switch and wire.\n\n' +
      'The nav lights were fine. The pitot wire had an intermittent connection, so the heater kept losing power. Nobody had asked about it, the switch was off, and it cannot be seen from the cockpit. An inspector switches every circuit on, not only the one the pilot is thinking about, and feels the tube warm steadily. A heater that keeps stopping and starting points to a connection that comes and goes.\n\n' +
      'In the US, position lights are required from sunset to sunrise. Pitot heat is wanted whenever there is visible moisture near freezing, by day or by night.'],
    'p-cold': ['How pitot heat keeps the airspeed honest',
      'The pitot tube faces into the airflow under the wing, and the airspeed indicator reads the pressure of the air rushing in. In cloud near freezing, ice can block the tube, and the airspeed reading becomes wrong. A heater inside the tube, fed from the bus through the pitot switch and the pitot wire, keeps it clear.\n\n' +
      'The pitot heater was fine: switched on, the tube warmed steadily. The fault was where nobody was looking. The right nav wire was open, so the green wingtip light stayed dark, and with the nav switch off nothing showed it. The left light working proved the switch and the bus, which pointed at the right side alone. A preflight that checks only what the weather makes you worry about misses the rest.\n\n' +
      'Pitot heat is not ice protection for the aircraft. Most light aircraft are not approved to fly in known icing at all.'],
    'p-radio': ['What the avionics master protects',
      'The battery feeds the main bus through the master switch. The radios sit on their own avionics bus behind a second switch, the avionics master. It stays off for engine start, so the voltage dips and spikes of starting do not reach the radios, and is switched on once the engine is running.\n\n' +
      'The avionics master had worn contacts, so it kept breaking the supply for a moment, and the radio dropped out and came back. On a busy approach, losing the radio even briefly matters. An inspector switches the avionics master on and watches the radio while working the switch gently. A technician puts a scope on the avionics bus. If there are gaps there and the main bus is steady, it is the switch.\n\n' +
      'A fault that happened once and went away has not been fixed. Take the pilot report seriously and test the part they describe.'],
    'p-strobe': ['How an anti-collision beacon flashes',
      'The beacon switch feeds the strobe pack, which charges a capacitor to a high voltage and dumps it through a flash tube for each flash. A timer in the pack decides when each flash fires, and the strobe wire carries the flash to the beacon. The rate is set by rule: in the US, anti-collision lights must flash between 40 and 100 times a minute.\n\n' +
      'The strobe timer had slowed down, so the beacon fired, but too slowly to meet the rule and too slowly to catch attention. With the switch off on the ramp, nothing showed it. An inspector switches the beacon on and counts the flashes against a watch for a minute, or uses a scope on the timer to see the gap between pulses.\n\n' +
      'Strobe packs store high voltage even after they are switched off. Wait several minutes before opening one.'],
    'p-night': ['How the night lights are checked',
      'The battery feeds the bus through the master switch, and the light breaker protects the night circuits. The landing light and the taxi light each have a switch and a wire. The panel lights run through a dimmer, so the pilot can turn them down until the instruments are readable without spoiling night vision.\n\n' +
      'This aircraft was airworthy. With all three switched off on the ramp, none of them could show anything. An inspector switches each one on and sees it work: the landing light and taxi light shining ahead, and the panel lights following the dimmer from bright to faint.\n\n' +
      'To carry passengers at night, a US pilot needs three takeoffs and landings to a full stop, at night, in the previous 90 days. Carry a flashlight, preferably with a red light, in case the panel lights fail.']
  };
  // A light aircraft's electrical system: battery, master switch, volt gauge, the main bus, and three switched
  // circuits: avionics (radio), navigation lights (left and right), pitot heat.
  function plane() {
    return [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master', [0], { on: 1 }), p('meter', 2, 1, 'Volt gauge', [1]), p('wire', 2, 2, 'Main bus', [1]),
      p('switch', 3, 0, 'Avionics master', [3], { on: 0 }), p('load', 4, 0, 'Radio', [4]),
      p('switch', 3, 2, 'Nav switch', [3], { on: 0 }), p('wire', 4, 2, 'Left nav wire', [6]), p('load', 5, 2, 'Left nav', [7]),
      p('wire', 4, 3, 'Right nav wire', [6]), p('load', 5, 3, 'Right nav', [9]),
      p('switch', 3, 4, 'Pitot switch', [3], { on: 0 }), p('wire', 4, 4, 'Pitot wire', [11]), p('load', 5, 4, 'Pitot heat', [12])];
  }
  var MANUAL = {
    system: 'The battery feeds the main bus through the master switch, and the volt gauge reads what the master passes. Three circuits run from the bus, each behind its own switch: the radio, the left and right navigation lights, and the pitot heater. With a switch off, nothing after it shows anything, healthy or not. A preflight is finished only when every switch, the master included, has been worked and its circuit seen to respond.',
    modules: {},
    parts: { 0: 'Battery: normal, steady output.', 1: 'Master: connects the battery to the main bus.', 2: 'Volt gauge: reads what the master passes, just ahead of the bus.', 3: 'Main bus: feeds every switched circuit.',
      4: 'Avionics master: powers the radio.', 5: 'Radio: steady when it gets a steady supply.', 6: 'Nav switch: powers both navigation lights.',
      7: 'Left nav wire: nav switch to the left wingtip.', 8: 'Left nav: the red light on the left wingtip.', 9: 'Right nav wire: nav switch to the right wingtip.',
      10: 'Right nav: the green light on the right wingtip.', 11: 'Pitot switch: powers the pitot heater.', 12: 'Pitot wire: pitot switch to the heater in the pitot tube.',
      13: 'Pitot heat: warms the pitot tube so it cannot ice over.' },
    notes: ['Tip: switch each circuit on and look at it, one at a time. A defect in a circuit that is switched off is invisible. The master is a switch too.',
      'Sign the logbook only when nothing is left that could still be wrong.']
  };
  function man() { return JSON.parse(JSON.stringify(MANUAL)); }
  var SIGN = 'Sign the logbook only when nothing is left that could still be wrong.';

  SC.addSet({ id: 'flight', area: 'Vehicles', title: 'Flight line', blurb: 'Preflight inspections on a light aircraft. Some are airworthy. Check every system before you sign the logbook, against the clock.', jobs: [
    // One gauge shows little and its twin shows full: the twin shows what a good reading looks like.
    job('p-fuel', [['Left fuel', 'dim'], ['Right fuel', 'steady']], { title: 'One fuel gauge shows less',
      story: 'The left fuel gauge shows barely a quarter and the right fuel gauge shows full. We fueled both tanks to the top last night. Is it fit to fly?',
      compare: 1,
      parts: [p('supply', 0, 1, 'Battery'), p('switch', 1, 1, 'Master', [0], { on: 1 }), p('wire', 2, 1, 'Gauge bus', [1]),
        p('supply', 0, 0, 'Left tank'), p('sensor', 1, 0, 'Left sender', [3]), p('and', 3, 0, 'Left gauge', [4, 2]), p('wire', 4, 0, 'Left wire', [5]), p('meter', 5, 0, 'Left fuel', [6]),
        p('supply', 0, 2, 'Right tank'), p('sensor', 1, 2, 'Right sender', [8]), p('and', 3, 2, 'Right gauge', [9, 2]), p('wire', 4, 2, 'Right wire', [10]), p('meter', 5, 2, 'Right fuel', [11]),
        p('switch', 3, 3, 'Boost switch', [2], { on: 0 }), p('load', 4, 3, 'Boost pump', [13])],
      modules: [], fault: [4, 'drift'], limit: { min: 25 },
      manual: {
        system: 'The master feeds the gauge bus, which powers both fuel gauges and the boost pump switch. In each tank a sender reports the fuel level as a steady signal. Each gauge needs both its sender and the gauge bus, and passes the lower of the two down its wire to the panel. The boost pump has its own switch.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Master: connects the battery to the gauge bus.', 2: 'Gauge bus: powers the fuel gauges and the boost pump.',
          3: 'Left tank: a full tank reads normal.', 4: 'Left sender: a float in the left tank that reports its level.', 5: 'Left gauge: needs the sender and the gauge bus.',
          6: 'Left wire: left gauge to the panel.', 7: 'Left fuel: the left fuel quantity on the panel.', 8: 'Right tank: a full tank reads normal.',
          9: 'Right sender: a float in the right tank that reports its level.', 10: 'Right gauge: needs the sender and the gauge bus.', 11: 'Right wire: right gauge to the panel.',
          12: 'Right fuel: the right fuel quantity on the panel.', 13: 'Boost switch: powers the boost pump.', 14: 'Boost pump: the electric fuel pump.' },
        notes: ['Tip: the two tanks are a pair. The good side shows what a full reading looks like, and proves that everything they share is working.',
          'Tip: a gauge is only a report. When it disagrees with the fuel you put in, check the tank itself as well as the reading.', SIGN] } }),

    // The ammeter shows a pattern a meter cannot: the scope says where along the charging side the ripple starts.
    job('p-alt', [['Ammeter', 'flickering']], { title: 'The nervous ammeter',
      story: 'Run-up check before a cross-country flight. The ammeter needle flickers with the engine running. Is it safe to go?',
      parts: [p('supply', 0, 1, 'Alternator'), p('wire', 1, 1, 'Rectifier', [0]), p('wire', 2, 1, 'Output wire', [1]), p('meter', 3, 0, 'Ammeter', [2]), p('supply', 0, 3, 'Battery'),
        p('switch', 1, 3, 'Master', [4], { on: 1 }), p('or', 3, 2, 'Bus tie', [2, 5]), p('wire', 4, 2, 'Main bus', [6]),
        p('switch', 5, 1, 'Avionics master', [7], { on: 0 }), p('load', 6, 1, 'Radio', [8]), p('switch', 5, 3, 'Nav switch', [7], { on: 0 }), p('load', 6, 3, 'Nav lights', [10])],
      modules: [], fault: [1, 'noisy'], limit: { min: 30 },
      manual: {
        system: 'The engine turns the alternator, and a set of diodes turns its output into steady DC. The output wire carries that to the ammeter and on to the bus tie. The alternator side and the battery meet at the bus tie, which passes the stronger of the two. The main bus then feeds the radio and the nav lights through their switches.',
        modules: {},
        parts: { 0: 'Alternator: makes power while the engine runs.', 1: 'Rectifier: six diodes that turn the alternator output into steady DC.', 2: 'Output wire: rectifier to the ammeter and the bus tie.',
          3: 'Ammeter: shows what the output wire carries.', 4: 'Battery: normal, steady output when charged.', 5: 'Master: connects the battery to the bus tie.', 6: 'Bus tie: passes the stronger of alternator and battery.',
          7: 'Main bus: feeds every switched circuit.', 8: 'Avionics master: powers the radio.', 9: 'Radio: steady when it gets a steady supply.',
          10: 'Nav switch: powers the nav lights.', 11: 'Nav lights: the wingtip lights.' },
        notes: ['Tip: a meter shows how much power there is, not how steady it is. Use the scope to see where the shivering starts.', SIGN] } }),

    job('p-ready', [['Volt gauge', 'steady']], { title: 'The club trainer',
      story: 'Morning preflight on the club trainer before a student flight. The volt gauge reads normal with the master on. Is it good to go?',
      parts: plane(), modules: [], fault: null, limit: { min: 40 }, manual: man() }),
    job('p-dusk', [['Volt gauge', 'steady']], { title: 'Flying into the dusk',
      story: 'We land after sunset tonight. The volt gauge looks normal and the panel is fine. Check it over before we go.',
      parts: plane(), modules: [], fault: [12, 'gappy'], limit: { min: 40 }, manual: man() }),
    job('p-cold', [['Volt gauge', 'steady']], { title: 'Into the cloud',
      story: 'There is cloud near freezing on our route today. The volt gauge reads normal. Please check the aircraft before we go.',
      parts: plane(), modules: [], fault: [9, 'dead'], limit: { min: 40 }, manual: man() }),
    job('p-radio', [['Volt gauge', 'steady']], { title: 'The charter run',
      story: 'Charter into a busy airport this afternoon. The volt gauge reads normal. Give it a full preflight, please.',
      parts: plane(), modules: [], fault: [4, 'gappy'], limit: { min: 40 }, manual: man() }),

    // The beacon flashes whatever its timing, so switching it on is not enough: the scope reads the rate.
    job('p-strobe', [['Volt gauge', 'steady']], { title: 'Beacon before dark',
      story: 'Night flight tonight, so the anti-collision beacon has to work. The volt gauge reads normal with the master on. Check it over, please.',
      parts: [p('supply', 0, 1, 'Battery'), p('switch', 1, 1, 'Master', [0], { on: 1 }), p('meter', 2, 0, 'Volt gauge', [1]), p('wire', 2, 1, 'Main bus', [1]),
        p('switch', 3, 1, 'Beacon switch', [3], { on: 0 }), p('clock', 3, 2, 'Strobe timer'), p('and', 4, 1, 'Strobe pack', [4, 5]), p('wire', 5, 1, 'Strobe wire', [6]), p('load', 6, 1, 'Beacon', [7]),
        p('switch', 3, 3, 'Landing switch', [3], { on: 0 }), p('load', 4, 3, 'Landing light', [9])],
      modules: [], fault: [5, 'slow'], limit: { min: 32 },
      manual: {
        system: 'The battery feeds the main bus through the master switch, and the volt gauge reads what the master passes. The beacon switch feeds the strobe pack, which fires only when it has both power and a pulse from the strobe timer. The strobe wire carries the flashes to the beacon on the tail. The landing light has its own switch. With a switch off, nothing after it shows anything, healthy or not.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Master: connects the battery to the main bus.', 2: 'Volt gauge: reads what the master passes, just ahead of the bus.', 3: 'Main bus: feeds every switched circuit.',
          4: 'Beacon switch: powers the strobe pack.', 5: 'Strobe timer: sets the flash rate with a steady train of pulses.', 6: 'Strobe pack: fires a flash on each pulse while it has power.',
          7: 'Strobe wire: strobe pack to the beacon on the tail.', 8: 'Beacon: the flashing light on top of the tail.', 9: 'Landing switch: powers the landing light.', 10: 'Landing light: bright at normal level.' },
        notes: ['Tip: seeing a thing work is not the same as measuring it. A quick look can miss a fault.', SIGN] } }),

    // Healthy: three night circuits, and a dimmer that holds the panel at one brightness.
    job('p-night', [['Volt gauge', 'steady']], { title: 'Three night landings',
      story: 'Three night landings tonight, so I can carry passengers. The volt gauge reads normal. Check the lights before I go, please.',
      parts: [p('supply', 0, 2, 'Battery'), p('switch', 1, 2, 'Master', [0], { on: 1 }), p('meter', 2, 1, 'Volt gauge', [1]), p('fuse', 2, 2, 'Light breaker', [1]),
        p('switch', 3, 0, 'Landing switch', [3], { on: 0 }), p('wire', 4, 0, 'Landing wire', [4]), p('load', 5, 0, 'Landing light', [5]),
        p('switch', 3, 2, 'Taxi switch', [3], { on: 0 }), p('wire', 4, 2, 'Taxi wire', [7]), p('load', 5, 2, 'Taxi light', [8]),
        p('switch', 3, 4, 'Panel switch', [3], { on: 0 }), p('regulator', 4, 4, 'Dimmer', [10]), p('load', 5, 4, 'Panel lights', [11])],
      modules: [], fault: null, limit: { min: 32 },
      manual: {
        system: 'The battery feeds the bus through the master switch, and the volt gauge shows it. The light breaker protects the three night circuits. The landing light and the taxi light each have a switch and a wire. The panel lights run through a dimmer that holds them at a set brightness. With a switch off, nothing after it shows anything, healthy or not.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Master: connects the battery to the bus.', 2: 'Volt gauge: shows the bus.', 3: 'Light breaker: protects the three night circuits.',
          4: 'Landing switch: powers the landing light.', 5: 'Landing wire: switch to the landing light in the wing.', 6: 'Landing light: bright at normal level.',
          7: 'Taxi switch: powers the taxi light.', 8: 'Taxi wire: switch to the taxi light.', 9: 'Taxi light: bright at normal level.',
          10: 'Panel switch: powers the panel lights.', 11: 'Dimmer: holds the panel lights at a set brightness.', 12: 'Panel lights: light the instruments.' },
        notes: ['Tip: at night every light is a system to check. Switch each one on and look, and work the master too.', SIGN] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
