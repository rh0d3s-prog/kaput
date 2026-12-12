/* Projects: renovations in the building shops (plumbing, electrical, heating, field calls).
   docs/design-projects.md, engine src/project.js. Ids are stable: saved results use them. */
(function (root) {
  'use strict';
  var P = (typeof module !== 'undefined' && module.exports) ? require('../project.js') : root.KaputProject;

  P.add({
    id: 'pl-old-house', shop: 'plumbing', model: 'renovate',
    title: 'Old house replumb',
    story: 'An old house bought to do up. Open up what you must, put it right your way, and hand it over.',
    machines: [
      { name: 'Victorian terrace', value: 14000, line: 'A hundred and thirty years of plumbers, and a bath with feet.' },
      { name: '1930s semi', value: 11000, line: 'Lived in by one family for sixty years. Nothing changed since the war.' },
      { name: 'Farmhouse at the end of a lane', value: 16000, line: 'The water main runs half a mile to reach it, and it has its own way of doing things.' }
    ],
    systems: [
      { id: 'supply', name: 'Mains supply', weight: 3, part: 900, devices: ['Kitchen tap', 'Main valve', 'Garden tap', 'Pressure'],
        looks: [['The main shutoff turns and the water runs clear.', 'The pipe at the meter is copper.'],
          ['The main shutoff is stiff.', 'The water runs brown at first.'],
          ['The pipe at the main is old lead.', 'There is a damp patch over the supply.']] },
      { id: 'hot', name: 'Hot water', weight: 3, part: 1000, devices: ['Hot tap', 'Cylinder', 'Immersion', 'Shower'],
        looks: [['The cylinder jacket is dry.', 'The hot runs hot in a minute.'],
          ['The cylinder knocks as it heats.', 'The hot takes ages to come.'],
          ['The cylinder weeps at a seam.', 'There is green crust on every joint.']] },
      { id: 'bath', name: 'Bathroom', weight: 2, part: 700, devices: ['Basin tap', 'Bath tap', 'Toilet', 'Shower'],
        looks: [['The taps shut with a light hand.', 'The toilet fills quietly.'],
          ['The taps drip.', 'The toilet runs on after filling.'],
          ['The floor is soft under the toilet.', 'The waste pipe is cracked.']] },
      { id: 'drain', name: 'Drains', weight: 2, part: 600, devices: ['Sink waste', 'Gully', 'Soil stack', 'Bath waste'],
        looks: [['The sink empties in a swirl.', 'The manhole is dry.'],
          ['The sink gurgles as it empties.', 'The gully is slow.'],
          ['The manhole is full.', 'A clay pipe has cracked in the yard.']] }
    ]
  });

  P.add({
    id: 'el-rewire', shop: 'electrical', model: 'renovate',
    title: 'Old house rewire',
    story: 'An old house with older wiring. Open up what you must, put it right your way, and hand it over.',
    machines: [
      { name: '1950s bungalow', value: 12000, line: 'One owner since it was built. Nobody has opened the meter cupboard in years.' },
      { name: 'Town flat over a shop', value: 9000, line: 'The landlord says the lights flicker when the shop downstairs opens.' },
      { name: 'Barn conversion', value: 18000, line: 'Half done by the last owner, who left in a hurry.' }
    ],
    systems: [
      { id: 'board', name: 'Breaker panel', weight: 3, part: 800, devices: ['Main switch', 'RCD', 'Meter', 'Earth'],
        looks: [['A modern board with every breaker labeled.', 'The earth clamp is tight and bright.'],
          ['A wire-fuse box with one fuse doubled up.', 'The earth clamp is loose.'],
          ['The fuse carrier is scorched.', 'There is no earth to the board at all.']] },
      { id: 'lights', name: 'Lighting', weight: 2, part: 500, devices: ['Hall light', 'Kitchen light', 'Stair light', 'Porch light'],
        looks: [['The switches are new plates.', 'The lights come on at once.'],
          ['A switch crackles.', 'The rose has no ground wire.'],
          ['The cable in the loft is cracked rubber.', 'A ceiling rose has a scorch mark.']] },
      { id: 'power', name: 'Sockets', weight: 3, part: 700, devices: ['Kitchen outlet', 'Lounge outlet', 'Bedroom outlet', 'Garage outlet'],
        looks: [['Every socket holds a plug firmly.', 'The tester shows all good.'],
          ['A socket is loose in the wall.', 'One socket is warm.'],
          ['A socket face is cracked and brown.', 'A socket is black round its holes.']] },
      { id: 'out', name: 'Outside and garage', weight: 1, part: 400, devices: ['Garage light', 'Door opener', 'Outside light', 'Freezer outlet'],
        looks: [['The garage feed is in armoured cable.', 'The outside light is sealed.'],
          ['The garage feed is a cable clipped along the fence.', 'The outside light has water in it.'],
          ['The garage feed is an extension lead.', 'The outside box is rotted.']] }
    ]
  });

  P.add({
    id: 'hv-old-heating', shop: 'hvac', model: 'renovate',
    title: 'Heating overhaul',
    story: 'An old heating system before winter. Open up what you must, put it right your way, and hand it over.',
    machines: [
      { name: 'Big old house', value: 15000, line: 'Fat iron pipes, a pump added in the seventies and a boiler the size of a wardrobe.' },
      { name: 'Small office', value: 10000, line: 'Cold on one side, hot on the other, and a thermostat nobody trusts.' },
      { name: 'Chapel hall', value: 12000, line: 'Heated twice a week for a hundred years.' }
    ],
    systems: [
      { id: 'boiler', name: 'Boiler', weight: 3, part: 1100, devices: ['Burner', 'Pilot', 'Flue fan', 'Boiler light'],
        looks: [['The flame is blue and steady.', 'The flue is clear.'],
          ['The flame is lazy and yellow at the tips.', 'There is soot on the case.'],
          ['The heat exchanger is cracked.', 'The flue has rusted through.']] },
      { id: 'pump', name: 'Pump and valves', weight: 2, part: 600, devices: ['Pump', 'Zone valve', 'Bypass', 'Pressure'],
        looks: [['The pump hums and the pipes warm in turn.', 'The pressure holds.'],
          ['The pump is noisy.', 'The pressure drops over a day.'],
          ['The pump is seized.', 'The zone valve head has burnt out.']] },
      { id: 'rads', name: 'Radiators', weight: 2, part: 700, devices: ['Lounge rad', 'Hall rad', 'Bedroom rad', 'Bathroom rad'],
        looks: [['The radiators are hot all over.', 'The valves turn.'],
          ['The radiators are cold at the top.', 'A valve is stiff.'],
          ['The radiators are cold at the bottom.', 'A radiator weeps at a seam.']] },
      { id: 'ctrl', name: 'Controls', weight: 2, part: 500, devices: ['Room stat', 'Timer', 'Cylinder stat', 'Frost stat'],
        looks: [['The stat clicks at the set heat.', 'The timer keeps time.'],
          ['The stat clicks two degrees late.', 'The timer loses an hour a week.'],
          ['The stat is wired out of the circuit.', 'The timer is dead.']] }
    ]
  });

  P.add({
    id: 'fd-hall-refit', shop: 'field', model: 'renovate',
    title: 'Village hall refit',
    story: 'A community building that needs everything. Open up what you must, put it right your way, and hand it over.',
    machines: [
      { name: 'Village hall', value: 20000, line: 'Built by the village in 1925. The committee has a grant and a list.' },
      { name: 'Scout hut', value: 9000, line: 'A timber hut that floods every other winter.' },
      { name: 'Lakeside clubhouse', value: 14000, line: 'Shut every winter and opened every spring by whoever has the key.' }
    ],
    systems: [
      { id: 'power', name: 'Power', weight: 3, part: 900, devices: ['Main supply', 'Sockets', 'Kitchen', 'Stage power'],
        looks: [['The board is modern and labeled.', 'The meter tails are tight.'],
          ['The board has a mix of old and new.', 'A fuse is wrapped in foil.'],
          ['The board has burnt.', 'The supply cable is cracked where it comes in.']] },
      { id: 'water', name: 'Water', weight: 2, part: 600, devices: ['Kitchen tap', 'Toilets', 'Water heater', 'Outside tap'],
        looks: [['The tank is clean and covered.', 'The taps run clear.'],
          ['The tank has no lid.', 'The water heater is slow.'],
          ['The tank is rusted through.', 'A pipe has burst in the roof.']] },
      { id: 'heat', name: 'Heating', weight: 2, part: 700, devices: ['Heaters', 'Fan', 'Timer', 'Frost stat'],
        looks: [['The heaters warm in minutes.', 'The timer clicks on time.'],
          ['One heater smells of dust.', 'The timer is set an hour out.'],
          ['A heater has a scorched back.', 'The fan bearing has gone.']] },
      { id: 'safety', name: 'Safety', weight: 3, part: 500, devices: ['Fire alarm', 'Exit signs', 'Emergency lights', 'Door lock'],
        looks: [['The alarm log has an entry from last month.', 'The exit signs glow.'],
          ['The emergency lights fade quickly.', 'One exit sign is dark.'],
          ['The alarm panel shows a fault.', 'The fire door is screwed shut.']] }
    ]
  });
})(typeof window !== 'undefined' ? window : this);
