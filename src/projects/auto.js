/* Projects: Automotive (docs/design-projects.md, engine src/project.js). Ids are stable: saved results use them. */
(function (root) {
  'use strict';
  var P = (typeof module !== 'undefined' && module.exports) ? require('../project.js') : root.KaputProject;

  P.add({
    id: 'au-vintage', shop: 'auto', model: 'restore',
    title: 'Vintage car restoration',
    story: 'An old car bought unseen at auction. Find out what you really bought, decide what is worth doing, and sell it before the show.',
    machines: [
      { name: '1967 roadster', value: 24000, line: 'Bought from a widow who said it was her husband\'s pride. It has not moved in twelve years.' },
      { name: '1973 muscle coupe', value: 32000, line: 'Still has its original engine, the ad said. It came in on a trailer.' },
      { name: '1959 small sedan', value: 12000, line: 'A one-owner car from a garage in the country. Dusty, dry and complete.' },
      { name: '1985 hot hatch', value: 15000, line: 'A daily driver until its owner got a new car. Then it sat in the driveway.' }
    ],
    systems: [
      { id: 'start', name: 'Starting', weight: 2, part: 450, devices: ['Starter', 'Solenoid', 'Ignition', 'Dash lights'],
        looks: [['The battery cables are bright where they clamp on.', 'The key turns and the dash lights glow.'],
          ['The battery clamps have white crust.', 'The starter clicks once and stops.'],
          ['The starter has rusted to the block.', 'A cable has melted through its sleeve.']] },
      { id: 'cool', name: 'Cooling', weight: 3, part: 500, devices: ['Radiator fan', 'Water pump', 'Temp gauge', 'Heater'],
        looks: [['The coolant is green and clean.', 'The hoses are firm when squeezed.'],
          ['The coolant is brown.', 'A hose bulges when squeezed.'],
          ['There is oil floating in the coolant.', 'The radiator crumbles at the fins.']] },
      { id: 'fuel', name: 'Fuel', weight: 3, part: 550, devices: ['Fuel pump', 'Carburetor', 'Choke', 'Fuel gauge'],
        looks: [['The fuel in the filter bowl is clear.', 'The carb throat is clean.'],
          ['The fuel smells stale and sour.', 'There is gum around the carb linkage.'],
          ['The tank has rusted through at a seam.', 'The pump diaphragm is torn.']] },
      { id: 'lights', name: 'Lights and wiring', weight: 2, part: 380, devices: ['Headlamps', 'Tail lamps', 'Turn signals', 'Horn'],
        looks: [['The wiring still bends easily and its tape is tight.', 'The fuse box clips are bright.'],
          ['A fuse holder has gone green with corrosion.', 'Someone has added wiring with tape and a screw connector.'],
          ['The wiring harness has melted behind the dash.', 'Mice have nested in the fuse box.']] },
      { id: 'brakes', name: 'Brakes', weight: 3, part: 480, devices: ['Brake lights', 'Front brakes', 'Rear brakes', 'Parking brake'],
        looks: [['The fluid is clear and the pedal is firm.', 'The lines are clean.'],
          ['The pedal sinks slowly under your foot.', 'The fluid is the color of tea.'],
          ['A wheel cylinder has seized.', 'A brake line has rusted to flakes.']] }
    ]
  });
})(typeof window !== 'undefined' ? window : this);
