/* Projects: restorations in the smaller machine shops (engines, bikes, electronics, computers, appliance, aviation).
   docs/design-projects.md, engine src/project.js. Ids are stable: saved results use them. */
(function (root) {
  'use strict';
  var P = (typeof module !== 'undefined' && module.exports) ? require('../project.js') : root.KaputProject;

  P.add({
    id: 'en-vintage', shop: 'engines', model: 'restore',
    title: 'Vintage machine revival',
    story: 'An old machine from an auction lot that nobody had started in years. Decide what it needs and have it running for the rally.',
    machines: [
      { name: '1952 gray tractor', value: 7000, line: 'Pulled out of a hedge where it had stood since the farm sold.' },
      { name: '1960s garden tractor', value: 2200, line: 'From an estate where it cut the same lawn for thirty years.' },
      { name: 'Old stationary engine', value: 3000, line: 'It ran a saw bench on a farm for forty years, lamp and all.' }
    ],
    systems: [
      { id: 'mag', name: 'Magneto and spark', weight: 3, part: 120, devices: ['Spark plug', 'Magneto', 'Kill button', 'Points'],
        looks: [['A fat blue spark jumps from the lead.', 'The points are clean.'],
          ['The spark is thin and yellow.', 'The points are pitted.'],
          ['There is no spark at all.', 'The magneto is full of rust.']] },
      { id: 'fuel', name: 'Fuel', weight: 2, part: 90, devices: ['Carburetor', 'Fuel tap', 'Primer', 'Governor'],
        looks: [['The fuel runs clean from the tap.', 'The float bowl is clean.'],
          ['The fuel is dark and smells stale.', 'The float sticks.'],
          ['The tank is scaled with rust.', 'The carburetor is stuck solid.']] },
      { id: 'cool', name: 'Cooling', weight: 2, part: 80, devices: ['Water pump', 'Fan', 'Thermosyphon', 'Temp gauge'],
        looks: [['The water passages are clear.', 'The fan belt is supple.'],
          ['There is scale in the water jacket.', 'The belt is cracked.'],
          ['The block has a frost crack.', 'The pump impeller is gone.']] },
      { id: 'lights', name: 'Lamps and gauges', weight: 1, part: 60, devices: ['Headlamp', 'Hour meter', 'Oil light', 'Work lamp'],
        looks: [['The switch clicks cleanly.', 'The bulbs are bright.'],
          ['The gauge glass is fogged.', 'A wire is brittle.'],
          ['The wiring has rotted away.', 'The lamp shell is rusted through.']] }
    ]
  });

  P.add({
    id: 'bi-vintage', shop: 'bikes', model: 'restore',
    title: 'Vintage bike rebuild',
    story: 'An old bike for a buyer who knows bikes. Make it right, your way, before the vintage ride.',
    machines: [
      { name: '1980s steel road bike', value: 1400, line: 'Found in an attic. Good tubes, tired everything else.' },
      { name: 'Delivery bike with a dynamo', value: 900, line: 'From a bakery that closed. The basket is still on it.' },
      { name: '1970s touring bike', value: 1100, line: 'Racks, fenders and a dynamo. It crossed a continent once.' }
    ],
    systems: [
      { id: 'brakes', name: 'Brakes', weight: 3, part: 45, devices: ['Front brake', 'Rear brake', 'Brake lever', 'Cable'],
        looks: [['The pads have plenty left.', 'The cables run smooth.'],
          ['The pads are hard and shiny.', 'The cable is frayed at the lever.'],
          ['The caliper pivot has seized.', 'The cable is rusted into its housing.']] },
      { id: 'gears', name: 'Gears', weight: 3, part: 60, devices: ['Rear derailleur', 'Front derailleur', 'Shifter', 'Chain'],
        looks: [['The chain is clean and runs quiet.', 'Every gear clicks in.'],
          ['The chain is stiff in places.', 'It jumps on the small cogs.'],
          ['The derailleur is bent into the spokes.', 'The chain is one rusted bar.']] },
      { id: 'lights', name: 'Dynamo and lights', weight: 1, part: 30, devices: ['Dynamo light', 'Rear light', 'Dynamo', 'Switch'],
        looks: [['The dynamo spins freely.', 'The lamp glass is clear.'],
          ['The dynamo drags.', 'The wire to the rear lamp is loose.'],
          ['The dynamo is seized solid.', 'The lamp is full of water.']] },
      { id: 'wheels', name: 'Wheels', weight: 2, part: 50, devices: ['Front wheel', 'Rear wheel', 'Hub', 'Tires'],
        looks: [['The wheels spin true.', 'The bearings are smooth.'],
          ['The rim wobbles a little.', 'The tires are cracked at the sidewall.'],
          ['The hub grinds.', 'Two spokes are snapped.']] }
    ]
  });

  P.add({
    id: 'ec-vintage-radio', shop: 'electronics', model: 'restore',
    title: 'Vintage audio restoration',
    story: 'An old set from an estate sale. Bring it back, your way, before the collectors\' fair.',
    machines: [
      { name: '1950s tube radio', value: 900, line: 'A walnut cabinet radio from a front parlor. It smells of dust.' },
      { name: '1970s stereo receiver', value: 1300, line: 'Silver front, big tuning knob. It was the pride of somebody\'s den.' },
      { name: '1960s console stereo', value: 1600, line: 'Radio and amplifier in one long cabinet, from an estate sale.' }
    ],
    systems: [
      { id: 'psu', name: 'Power supply', weight: 3, part: 70, devices: ['Power light', 'Main fuse', 'Rectifier', 'Hum filter'],
        looks: [['The capacitors are flat on top.', 'The power cord is supple.'],
          ['A capacitor top is domed.', 'The power cord is stiff and cracked.'],
          ['Brown goo has leaked from a capacitor.', 'The transformer smells burned.']] },
      { id: 'tuner', name: 'Tuner', weight: 2, part: 60, devices: ['Dial lamp', 'Tuning meter', 'Antenna', 'Band switch'],
        looks: [['The dial cord is tight.', 'The tuner turns smoothly.'],
          ['The dial cord is slack.', 'The band switch crackles.'],
          ['The dial cord has snapped.', 'The plates in the tuner are bent.']] },
      { id: 'amp', name: 'Amplifier', weight: 3, part: 80, devices: ['Left speaker', 'Right speaker', 'Headphones', 'Volume'],
        looks: [['The volume turns quietly.', 'The output parts are clean.'],
          ['The volume control crackles.', 'One output part is discolored.'],
          ['A resistor is cracked in two.', 'The output parts are burned black.']] },
      { id: 'mech', name: 'Controls and lamps', weight: 1, part: 40, devices: ['Dial lamp', 'Meter lamp', 'Selector', 'Mute'],
        looks: [['The switches click cleanly.', 'The lamps glow.'],
          ['A lamp is dark.', 'A switch is stiff.'],
          ['A switch has broken off inside.', 'The lamp holders have rusted.']] }
    ]
  });

  P.add({
    id: 'cp-retro', shop: 'computers', model: 'restore',
    title: 'Retro computer rescue',
    story: 'An old computer from an attic cleanout. Bring it back, your way, before the retro show.',
    machines: [
      { name: '1980s home computer', value: 700, line: 'Boxed, with a tape deck. It came down from an attic.' },
      { name: 'Early beige office PC', value: 900, line: 'From a school sale. It still has its floppy drive.' },
      { name: 'Early portable computer', value: 2500, line: 'The size of a sewing machine, with two drives and a tiny screen. From an accountant.' }
    ],
    systems: [
      { id: 'psu', name: 'Power supply', weight: 3, part: 90, devices: ['Power light', 'Fan', 'Main board', 'Disk drive'],
        looks: [['The fan spins free.', 'The capacitors are flat on top.'],
          ['The fan is noisy.', 'A capacitor top is domed.'],
          ['A capacitor has burst.', 'The supply smells of burnt plastic.']] },
      { id: 'video', name: 'Video', weight: 3, part: 110, devices: ['Screen', 'Sync', 'Color', 'Brightness'],
        looks: [['The video socket pins are bright.', 'The picture tube is clean.'],
          ['The socket pins are dull.', 'There is dust on the video chip.'],
          ['The socket pins are green.', 'The video board has a burn mark.']] },
      { id: 'storage', name: 'Storage', weight: 2, part: 70, devices: ['Disk drive', 'Tape deck', 'Drive light', 'Eject'],
        looks: [['The drive heads are clean.', 'The belts are firm.'],
          ['The heads are dirty.', 'A belt is slack.'],
          ['The belts have melted.', 'The head is cracked.']] },
      { id: 'input', name: 'Keyboard and controls', weight: 1, part: 50, devices: ['Keyboard', 'Joystick', 'Reset', 'Caps light'],
        looks: [['The keys spring back.', 'The ribbon cable is supple.'],
          ['Some keys stick.', 'The ribbon is creased.'],
          ['The ribbon has cracked across.', 'The membrane has corroded.']] }
    ]
  });

  P.add({
    id: 'ap-refurb', shop: 'appliance', model: 'restore',
    title: 'Refurbish for resale',
    story: 'A used machine bought at an estate sale. Put it right, your way, and sell it on.',
    machines: [
      { name: 'Premium washing machine', value: 1100, line: 'Five years old. It stopped mid-wash and the owner bought a new one.' },
      { name: 'Gas range', value: 2600, line: 'A big dual-fuel range from a farmhouse kitchen.' },
      { name: 'Side-by-side fridge', value: 1500, line: 'From a landlord. The ice maker has not worked in a year.' }
    ],
    systems: [
      { id: 'power', name: 'Power and control', weight: 3, part: 140, devices: ['Control board', 'Display', 'Door lock', 'Power light'],
        looks: [['The board is clean on both sides.', 'The plugs on the board are bright.'],
          ['A plug on the board is brown.', 'There is dust on the board.'],
          ['A copper track on the board has burned.', 'A relay is melted.']] },
      { id: 'motor', name: 'Motor and drive', weight: 3, part: 160, devices: ['Motor', 'Fan', 'Pump', 'Belt'],
        looks: [['It turns by hand without a sound.', 'The belt is firm.'],
          ['It rumbles when turned by hand.', 'The belt is hard and shiny.'],
          ['It will not turn by hand.', 'The brushes are worn to stubs.']] },
      { id: 'heat', name: 'Heating', weight: 2, part: 110, devices: ['Heater', 'Thermostat', 'Element', 'Heat light'],
        looks: [['The element is clean.', 'The thermostat clicks.'],
          ['There is scale on the element.', 'The thermostat is slow to click.'],
          ['The element has split.', 'The thermostat is stuck.']] },
      { id: 'water', name: 'Water', weight: 2, part: 90, devices: ['Inlet valve', 'Drain pump', 'Level sensor', 'Ice maker'],
        looks: [['The hoses are supple.', 'The filter is clean.'],
          ['The filter is half clogged.', 'A hose is stiff.'],
          ['The pump is full of coins and grit.', 'A hose has split.']] }
    ]
  });

  P.add({
    id: 'av-vintage', shop: 'aviation', model: 'restore',
    title: 'Vintage aircraft back to the air',
    story: 'An old aircraft out of a barn. Decide what it needs, with an inspector signing every part, and have it flying for the fly-in.',
    machines: [
      { name: '1956 two-seat tailwheel', value: 45000, line: 'Fabric-covered and stored in a barn since the owner failed his pilot\'s medical.' },
      { name: '1960s four-seat cruiser', value: 60000, line: 'Parked at a grass strip for eight years under a cover.' },
      { name: 'Retired glider tug', value: 38000, line: 'Sold by the glider club when it bought a newer one.' }
    ],
    systems: [
      { id: 'mags', name: 'Magnetos', weight: 3, part: 1800, devices: ['Left mag', 'Right mag', 'Starter', 'Tach'],
        looks: [['The engine slows the same on each mag.', 'The leads are supple.'],
          ['The engine slows more on one mag.', 'A lead is stiff.'],
          ['One mag gives nothing.', 'There is rust in the mag housing.']] },
      { id: 'fuel', name: 'Fuel', weight: 3, part: 1500, devices: ['Fuel pump', 'Gauge', 'Primer', 'Selector'],
        looks: [['The sump drains clear blue.', 'The tank vent is clear.'],
          ['There is water in the sump.', 'The gauge reads odd.'],
          ['There is sludge in the sump.', 'A tank has a weeping seam.']] },
      { id: 'elec', name: 'Electrical', weight: 2, part: 1200, devices: ['Nav lights', 'Beacon', 'Radio', 'Landing light'],
        looks: [['The master switch clicks cleanly.', 'The bus bar is clean.'],
          ['A breaker is warm.', 'A terminal is green.'],
          ['The wiring harness has chafed through.', 'The battery box has corroded.']] },
      { id: 'inst', name: 'Instruments', weight: 2, part: 1100, devices: ['Pitot heat', 'Airspeed', 'Altimeter', 'Turn coord'],
        looks: [['The glass is clear and the needles rest at zero.', 'The pitot tube is clear.'],
          ['A needle sticks.', 'There is a wasp nest at the pitot.'],
          ['The vacuum pump is seized.', 'An instrument case is full of water.']] }
    ]
  });
})(typeof window !== 'undefined' ? window : this);
