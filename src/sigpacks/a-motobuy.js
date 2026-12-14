/* Signal set: Used motorcycle checks. Pre-purchase inspections on secondhand motorcycles, the Motorcycles shop's second
   set beside Motorcycles on the lift (a-motos.js). Every job is an inspection (rig.inspect = 1) with a time limit, on
   the car skin (a motorcycle's wiring is power, as in a-motos.js). Some bikes are sound. The moves differ: every
   function, each brake switch alone, a dimmer that hides the charging, a flasher's pace, and a dim neighbor.
   Each job is { id, skin, says, rig, scene, move, grade, how }, as in src/sigpacks/4-inspect.js. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'um-clean': 'A five-year-old commuter motorcycle at a private sale, washed and parked on its center stand in the driveway. The seller has the logbook and both keys. The key is on and the dash lights glow. The brake lever and the brake pedal are at rest, so the brake light is off, and nobody has pressed the horn.',
    'um-pedal': 'A naked roadster at a small used bike dealer, with new tires and a fresh chain. The brake light comes on from two switches: one at the handlebar lever and one at the foot pedal. The key is on and the dash lights glow. Both brakes are at rest, so the brake light is off.',
    'um-lead': 'A tall adventure bike that has done a lot of gravel roads, with crash bars and a dusty tail. The seller says it has never let him down. The key is on and the dash lights glow. The brakes are at rest, the horn is quiet, and the tail of the bike shakes a little when the engine idles.',
    'um-tail': 'A sport bike with a fender delete kit installed by its last owner, which cuts away the long rear fender and moves the plate holder up under the seat. Kits like this are installed at home, with the wiring tucked away under the seat cowl. The key is on and the dash lights glow. The light switch is off, so the tail light and the plate light are dark.',
    'um-turn': 'A cruiser with chrome everywhere and aftermarket turn signals put on by a previous owner. Their wiring is tucked under the seat with the rest of the wiring. The key is on and the dash lights glow. The turn signal switch is in the middle, so nothing is blinking.',
    'um-charge': 'A touring motorcycle at a dealer, with luggage and a big dash display. The engine is running at a fast idle. The seller mentions he is on his third headlight bulb this year. The display runs through its own supply that holds it steady, and the headlight is switched off.'
  };
  var MOVES = { 'um-clean': 'every', 'um-pedal': 'inputs', 'um-lead': 'every', 'um-tail': 'neighbor', 'um-turn': 'shape', 'um-charge': 'hidden' };
  // Planned grade: pre-purchase checks against the clock, some bikes sound.
  var GRADES = { 'um-clean': 2, 'um-pedal': 2, 'um-lead': 3, 'um-tail': 3, 'um-turn': 3, 'um-charge': 4 };
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'um-clean': ['Why a sound bike still needs every test',
      'The battery feeds the main fuse, and the key switch passes that to the dash and every circuit. The brake light comes on from either the lever switch or the pedal switch, through one wire. The horn button works the horn.\n\n' +
      'This commuter was sound. With the key on, a lit dash proved the battery, the fuse and the key switch, and nothing after them. The brake light had to be seen from each brake alone, the horn pressed, and the key turned off and on. Only then was nothing left that could still be wrong.\n\n' +
      'Both keys and a logbook are good signs about the past. Every function has to be checked as it is today.'],
    'um-pedal': ['Why each brake switch is tested alone',
      'A motorcycle has two brakes and a switch on each: one at the hand lever for the front, one at the foot pedal for the rear. Either switch lights the same brake light through one wire, so the light comes on if either brake is used.\n\n' +
      'The pedal switch no longer closed, so the light came on from the lever but never from the pedal. Pressing both together hid it completely, because the lever switch lit the light alone. A rider who uses the rear brake to slow in traffic would show no light at all. An inspector presses the lever and checks the light, lets go, then presses the pedal alone.\n\n' +
      'Rear brake switches are often on a spring and need adjusting so the light comes on early in the pedal travel.'],
    'um-lead': ['How vibration finds a weak joint',
      'The brake light wire runs from the brake switches back along the frame, through the tail, to the lamp. On a bike that shakes on rough roads, connectors and crimps in the tail work back and forth for thousands of miles.\n\n' +
      'The brake wire had a bad connection in the tail, so the brake light stuttered when it should have been steady. With the brakes at rest nothing showed it, and even lit, a quick glance at a light that is mostly on can pass it. An inspector holds a brake on and watches the light while the bike idles and the tail shakes, then follows the wire with a meter or a scope to the joint.\n\n' +
      'A brake light that flickers is less visible than a steady one, and may not meet the rules for a road vehicle.'],
    'um-tail': ['How one pinched wire dims its neighbor',
      'The light switch feeds two wires at the back of the bike: one to the tail light and one to the plate light. Whatever pulls down the supply at the switch is felt by both, because they share that point.\n\n' +
      'The plate wire had been pinched under the fender kit bracket and had cut through to the frame. Switched on, it pulled the shared supply down: the plate light got nothing, and the tail light beside it glowed dim. A new plate bulb would not have helped. An inspector reads the dim tail light as a clue that something on the shared feed is dragging it. They take the seat cowl off to check the plate wire where it passes the bracket.\n\n' +
      'A wire cut through to the frame can blow fuses or melt insulation. Kits put on at home are worth a careful look.'],
    'um-turn': ['How a flasher sets the blink',
      'The turn signal switch sends power to the turn relay, and the flasher sends it a steady train of pulses. The relay passes the pulses to the lamps only while the switch is on, so the lamps blink at the pace of the flasher.\n\n' +
      'The flasher was running slow, so the turn signals blinked slowly. They still blinked, so a quick look would pass them. Many places require turn signals to blink at a set rate, roughly 60 to 120 times a minute, so other drivers know what they mean. An inspector counts the blinks against a watch for a minute, or puts a scope on the flasher output.\n\n' +
      'LED turn signals often need an LED flasher. With the old flasher they may blink too fast, too slowly or not at all.'],
    'um-charge': ['Why a motorcycle keeps burning out bulbs',
      'The engine spins the stator, and the regulator turns its output into a steady charge for the battery and the bike, at roughly 13.5 to 14.5 volts. The charge wire feeds the headlight switch and the dash supply, which holds the display at a set level whatever reaches it.\n\n' +
      'The regulator no longer held the voltage down, so it was overcharging. That overheats a bulb, which is why the seller was on his third this year, and it boils a battery. The dash supply hid it, so the display looked perfect. Switched on, the headlight glared. An inspector measures across the battery with the engine at a fast idle: well above about 15 volts is overcharging.\n\n' +
      'Regulators on motorcycles run hot. A bad ground or a loose plug on the regulator is a common cause.']
  };
  function job(id, says, rig) {
    rig.skin = 'car'; rig.inspect = 1;
    return { id: id, skin: 'car', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
  }
  var SIGN = 'Release the bike only when nothing is left that could still be wrong.';
  // The same bike in each of the first three: battery, main fuse, key switch and dash, a brake light on two switches,
  // and the horn on its button.
  function bike() {
    return [p('supply', 0, 2, 'Battery'), p('fuse', 1, 2, 'Main fuse', [0]), p('switch', 2, 2, 'Key switch', [1], { on: 1 }), p('meter', 3, 1, 'Dash lights', [2]),
      p('switch', 3, 2, 'Lever switch', [2], { on: 0 }), p('switch', 3, 3, 'Pedal switch', [2], { on: 0 }), p('or', 4, 2, 'Brake feed', [4, 5]),
      p('wire', 5, 2, 'Brake wire', [6]), p('load', 6, 2, 'Brake light', [7]),
      p('switch', 3, 4, 'Horn button', [2], { on: 0 }), p('load', 4, 4, 'Horn', [9])];
  }
  var MANUAL = {
    system: 'The battery feeds the main fuse, and the key switch passes it to the dash lights and every circuit. A switch at the front brake lever and another at the rear brake pedal each send power to the brake feed, which lights the brake light through its wire when either brake is used. The horn button works the horn. With a switch off, nothing after it can show whether it works.',
    modules: {},
    parts: { 0: 'Battery: normal, steady output.', 1: 'Main fuse: protects every circuit.', 2: 'Key switch: turns the bike on.', 3: 'Dash lights: fed from the key switch.',
      4: 'Lever switch: closes when the front brake lever is pulled.', 5: 'Pedal switch: closes when the rear brake pedal is pressed.', 6: 'Brake feed: lights the brake light from either switch.',
      7: 'Brake wire: brake feed back to the brake light in the tail.', 8: 'Brake light: bright at normal level.', 9: 'Horn button: on the left handlebar.', 10: 'Horn: sounds at normal level.' },
    notes: ['Tip: a light that comes on from two switches is tested from each one alone. Together, one good switch hides the other. The key is a switch too, so turn it off and on as well.', SIGN]
  };
  function man() { return JSON.parse(JSON.stringify(MANUAL)); }

  SC.addSet({ id: 'motobuy', shop: 'motorcycles', area: 'Vehicles', title: 'Used motorcycle checks', blurb: 'Pre-purchase inspections on secondhand motorcycles, against the clock. Some bikes are sound. Check every function before you release it. Have a mechanic check the brakes on your own bike.', jobs: [
    job('um-clean', [['Dash lights', 'steady']], { title: 'Check this commuter',
      story: 'A commuter bike for sale with both keys and a logbook. The dash lights look normal with the key on. Can you check it before I pay?',
      parts: bike(), modules: [], fault: null, limit: { min: 30 }, manual: man() }),
    job('um-pedal', [['Dash lights', 'steady']], { title: 'Check this roadster',
      story: 'A roadster at a dealer with new tires and a new chain. The dash lights look normal. Please look it over before I ride it home.',
      parts: bike(), modules: [], fault: [5, 'dead'], limit: { min: 30 }, manual: man() }),
    // Two wires off one switch: whatever drags the switch down shows on the neighbor.
    job('um-tail', [['Dash lights', 'steady']], { title: 'Check this sport bike',
      story: 'A sport bike with a fender delete kit from the last owner. The dash lights look normal with the key on. Check it before I buy, please.',
      parts: [p('supply', 0, 2, 'Battery'), p('fuse', 1, 2, 'Main fuse', [0]), p('switch', 2, 2, 'Key switch', [1], { on: 1 }), p('meter', 3, 1, 'Dash lights', [2]),
        p('switch', 3, 2, 'Light switch', [2], { on: 0 }), p('wire', 4, 1, 'Tail wire', [4]), p('load', 5, 1, 'Tail light', [5]),
        p('wire', 4, 3, 'Plate wire', [4]), p('load', 5, 3, 'Plate light', [7]),
        p('switch', 3, 4, 'Horn button', [2], { on: 0 }), p('load', 4, 4, 'Horn', [9])],
      modules: [{ id: 'cowl', name: 'Seat cowl', line: 'The tail wire and the plate wire, under the seat cowl.', parts: [5, 7] }],
      fault: [7, 'short'], limit: { min: 32 },
      manual: {
        system: 'The battery feeds the main fuse, and the key switch passes it to the dash lights and every circuit. The light switch feeds two wires that run back under the seat cowl: one to the tail light and one to the plate light. The cowl is held by four screws, and both lights show from outside it. The horn button works the horn. With a switch off, nothing after it can show whether it works.',
        modules: { cowl: 'Seat cowl: tail wire and plate wire. Test from outside: both wires, where they reach the lights.' },
        parts: { 0: 'Battery: normal, steady output.', 1: 'Main fuse: protects every circuit.', 2: 'Key switch: turns the bike on.', 3: 'Dash lights: fed from the key switch.',
          4: 'Light switch: turns the rear lights on.', 5: 'Tail wire: light switch to the tail light.', 6: 'Tail light: bright at normal level.',
          7: 'Plate wire: light switch to the plate light.', 8: 'Plate light: lights the license plate.', 9: 'Horn button: on the left handlebar.', 10: 'Horn: sounds at normal level.' },
        notes: ['Tip: two lights on one switch share what reaches it. Trouble on one can show on the other, so read both before you take the cowl off.', SIGN] } }),

    job('um-lead', [['Dash lights', 'steady']], { title: 'Check this adventure bike',
      story: 'An adventure bike with a lot of gravel miles. The dash lights look normal and the seller says it never let him down. Check it, please.',
      parts: bike(), modules: [], fault: [7, 'gappy'], limit: { min: 30 }, manual: man() }),

    // The flasher sets the blink: the lamps blink either way, and only the scope reads the pace.
    job('um-turn', [['Dash lights', 'steady']], { title: 'Check this cruiser',
      story: 'A chrome cruiser with aftermarket turn signals. The dash lights look normal with the key on. Please check it over before I buy.',
      parts: [p('supply', 0, 2, 'Battery'), p('fuse', 1, 2, 'Main fuse', [0]), p('switch', 2, 2, 'Key switch', [1], { on: 1 }), p('meter', 3, 1, 'Dash lights', [2]),
        p('switch', 3, 2, 'Turn switch', [2], { on: 0 }), p('clock', 3, 3, 'Flasher relay'), p('and', 4, 2, 'Turn relay', [4, 5]),
        p('wire', 5, 1, 'Front wire', [6]), p('load', 6, 1, 'Front lamp', [7]), p('wire', 5, 3, 'Rear wire', [6]), p('load', 6, 3, 'Rear lamp', [9]),
        p('switch', 3, 4, 'Horn button', [2], { on: 0 }), p('load', 4, 4, 'Horn', [11])],
      modules: [], fault: [5, 'slow'], limit: { min: 30 },
      manual: {
        system: 'The battery feeds the main fuse, and the key switch passes it to the dash lights and every circuit. The turn switch feeds the turn relay, which also gets a train of pulses and passes them on only while the switch is on. The relay feeds the front and rear turn signals, each through its own wire. The horn button works the horn.',
        modules: {},
        parts: { 0: 'Battery: normal, steady output.', 1: 'Main fuse: protects every circuit.', 2: 'Key switch: turns the bike on.', 3: 'Dash lights: fed from the key switch.',
          4: 'Turn switch: the turn signal switch on the left handlebar.', 5: 'Flasher relay: sets the blink with a steady train of pulses.', 6: 'Turn relay: passes the pulses while the switch is on.',
          7: 'Front wire: turn relay to the front lamp.', 8: 'Front lamp: the front turn signal, blinks at normal level.', 9: 'Rear wire: turn relay to the rear lamp.', 10: 'Rear lamp: the rear turn signal, blinks at normal level.',
          11: 'Horn button: on the left handlebar.', 12: 'Horn: sounds at normal level.' },
        notes: ['Tip: a light that blinks is not finished with a glance. Seeing it work is not the same as measuring it.', SIGN] } }),

    // The dash supply holds the display steady, even on low power, so a good display says nothing about the charging.
    job('um-charge', [['Dash display', 'steady']], { title: 'Check this tourer',
      story: 'A touring bike with the engine running. The dash display looks perfect and it starts every time. I would like it checked before I buy.',
      modes2: 1,
      parts: [p('supply', 0, 1, 'Stator'), p('regulator', 1, 1, 'Regulator', [0]), p('wire', 2, 1, 'Charge wire', [1]),
        p('regulator', 3, 0, 'Dash supply', [2]), p('meter', 4, 0, 'Dash display', [3]), p('switch', 3, 1, 'Light switch', [2], { on: 0 }),
        p('wire', 4, 1, 'Light wire', [5]), p('load', 5, 1, 'Headlight', [6]),
        p('switch', 3, 3, 'Horn button', [2], { on: 0 }), p('load', 4, 3, 'Horn', [8])],
      modules: [], fault: [1, 'high'], limit: { min: 30 },
      manual: {
        system: 'The engine spins the stator, and its output is held at a normal level whatever the engine speed. The charge wire carries the charging output to the light switch, the horn and the dash supply. The dash supply holds the display at a set level, so it looks the same whatever voltage it gets. The light switch runs the headlight through its wire, and the horn button works the horn.',
        modules: {},
        parts: { 0: 'Stator: the charging coils the engine spins; its output rises and falls with engine speed.', 1: 'Regulator: holds the charging output at a normal level.', 2: 'Charge wire: carries the charging output to the bike.',
          3: 'Dash supply: holds the display at a set level.', 4: 'Dash display: shows what the dash supply gives it.', 5: 'Light switch: turns the headlight on.',
          6: 'Light wire: light switch to the headlight.', 7: 'Headlight: bright at normal level.', 8: 'Horn button: on the left handlebar.', 9: 'Horn: sounds at normal level.' },
        notes: ['Tip: a supply that holds a display steady also hides the voltage behind it. Read the charging side itself.', SIGN] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
