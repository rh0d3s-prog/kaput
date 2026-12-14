/* Projects: Motorcycles (docs/design-projects.md, engine src/project.js). Ids are stable: saved results use them. */
(function (root) {
  'use strict';
  var P = (typeof module !== 'undefined' && module.exports) ? require('../project.js') : root.KaputProject;

  P.add({
    id: 'mc-barn-find', shop: 'motorcycles', model: 'restore',
    title: 'Barn find',
    story: 'A bike that has stood for years. Open up what you must, put it right your way, and sell it before the show.',
    machines: [
      { name: '1972 British twin', value: 11000, line: 'Thirty years under a tarp in a barn. The tags on the plate ran out in 1994.' },
      { name: '1978 Japanese four', value: 8000, line: 'Parked in a garage when the owner moved away. Four of everything.' },
      { name: '1965 Italian scooter', value: 6000, line: 'Bought in pieces at a farm sale. The panels are there; the rest is a guess.' },
      { name: '1984 trail bike', value: 4500, line: 'Left out behind a shed. The rider says it ran when parked.' }
    ],
    systems: [
      { id: 'ign', name: 'Ignition', weight: 3, part: 260, devices: ['Spark plug', 'Coil', 'Kill switch', 'Starter'],
        looks: [['The points are clean and the plug leads still bend.', 'The plug comes out tan and dry.'],
          ['The points are pitted and one plug lead is cracked.', 'The plug is black and sooty.'],
          ['The coil case is split and the points are green.', 'Mice have nested under the ignition switch.']] },
      { id: 'fuel', name: 'Fuel', weight: 3, part: 220, devices: ['Carburetor', 'Fuel tap', 'Choke', 'Float bowl'],
        looks: [['The tank smells of fuel and the tap runs clear.', 'The float bowls come off clean.'],
          ['The fuel smells like old varnish.', 'There is a brown film in the float bowls.'],
          ['The tank is rusty inside and the tap is blocked.', 'The bowls are full of green jelly.']] },
      { id: 'charge', name: 'Charging', weight: 2, part: 200, devices: ['Battery', 'Rectifier', 'Neutral light', 'Ammeter'],
        looks: [['The battery terminals are clean.', 'The rectifier fins are clean and tight.'],
          ['The battery is flat and the terminals have white crust.', 'A stator wire is brittle where it leaves the case.'],
          ['The battery has burst.', 'The rectifier has a burn mark and the wires are melted.']] },
      { id: 'light', name: 'Lights and switches', weight: 1, part: 120, devices: ['Headlamp', 'Tail lamp', 'Turn signals', 'Horn'],
        looks: [['The switches click crisply.', 'The headlamp reflector is bright.'],
          ['The switches are stiff and one bulb is black.', 'A wire connector has gone green with corrosion.'],
          ['The wiring harness has been chewed.', 'Water stands in the headlamp shell.']] },
      { id: 'brake', name: 'Brakes', weight: 3, part: 180, devices: ['Front brake', 'Rear brake', 'Brake light', 'Brake switch'],
        looks: [['The lever is firm and snaps back.', 'The shoes have plenty left.'],
          ['The lever goes soft and is slow to come back.', 'The rear shoe is glazed.'],
          ['The front brake is seized solid.', 'The brake arm is rusted to its pivot.']] }
    ]
  });
})(typeof window !== 'undefined' ? window : this);
