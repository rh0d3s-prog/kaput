/* train-sys: the systems of each shop, and which written jobs belong to each (docs/design-training.md §6).

   A job teaches a move (how you think, job.move); here it also belongs to a system (what you know: starting,
   drains, ignition). The training record (src/ext/train.js) signs a system off after clean proof on two different
   jobs from it. A job may sit in a system of another shop as well (the field calls, and Around the house).
   Every written job outside the Academy must be in at least one system (test/smoke-train.js checks it).

   TR_SYS[shop] = [[id, name, what it covers, [job ids]], ...], in the order a player should learn them. */
var TR_SYS = {
  auto: [
    ['lighting', 'Lighting', 'Headlights, tail lamps and the dome light: feeds, grounds and bulbs that keep dying.', ['g-lamp', 'g2-tails', 'g2-dome', 'g-bulbs', 'g2-bulbs']],
    ['starting', 'Starting', 'Battery, cables, the starter and what makes a crank slow or silent.', ['g-crank', 'g-nocrank', 'car-dead', 'car-slow', 'car-click', 'car-dim', 'hau-key']],
    ['charging', 'Charging', 'The alternator, its regulator and rectifier, and the charge cable.', ['g2-dim', 'car-power', 'car-flutter', 'i-pickup', 'f-alternator', 'hau-drain']],
    ['body', 'Body and comfort', 'Radio, wipers, blower, horn, windows and the rear defroster.', ['g-radio', 'g-wipers', 'g-blower', 'g2-blower', 'g2-defrost', 'g2-horn', 'g2-window']],
    ['engine', 'Engine management', 'The cooling fan, the fuel pump and the sensors the engine runs on.', ['g-fan', 'g-fuelpump', 'car-fan', 'car-stumble', 'f-sensors', 'hau-pedal', 'hau-lean', 'hau-coil']],
    ['inspect', 'Pre-purchase inspection', 'Checking every function of a car before someone buys it.', ['i-coupe', 'i-hatch', 'i-sedan', 'i-van', 'i-cab', 'i-wagon', 'i-suv', 'hau-quote']]
  ],
  plumbing: [
    ['supply', 'Supply and pressure', 'Water in: the main, valves, filters, screens and pressure.', ['pl-aerator', 'pl-hot', 'pl-booster', 'pl-filter', 'pl-frozen', 'pl-well', 'pl-zone', 'h-surge', 'f-water', 'mi-taps', 'mi-spigot', 'hpl-specks', 'hpl-condo']],
    ['fixtures', 'Fixtures', 'Toilets, faucets and the washer hookup.', ['pl-fill', 'pl-washer', 'hpl-shower', 'hpl-tile']],
    ['drains', 'Drains and vents', 'Water out: traps, the main drain and the vent on the roof.', ['pl-sewer', 'pl-vent', 'hpl-ejector']],
    ['heat', 'Hot water and heating', 'Water heaters, relief valves and hot-water radiators.', ['pl-tp', 'h-heater', 'h-rads', 'hpl-tankless']]
  ],
  electrical: [
    ['circuits', 'Circuits and protection', 'Breakers, GFCI outlets and the runs that feed each room.', ['el-bath', 'h-sockets', 'el-garage', 'el-ups', 'el-chain', 'f-boat', 'mi-house', 'mi-fan', 'mi-garage', 'hel-clamp', 'hfd-stand']],
    ['switches', 'Switches and controls', 'Wall switches, pull chains and dimmers.', ['el-lamp', 'el-fan', 'el-dimmer', 'hel-lot']],
    ['service', 'Service and panel', 'The supply into the house and the big circuits like the range.', ['el-service', 'el-range', 'hel-standby', 'hel-drive']],
    ['fixtures', 'Light fixtures', 'Can lights, porch lights and what kills their bulbs.', ['el-can', 'el-porch', 'hel-exit']],
    ['lowvolt', 'Low voltage and outdoor', 'Doorbells, path lights and other small transformers.', ['el-yard', 'el-chime', 'hv-chafe', 'hel-strips', 'hfd-alarm', 'hfd-gate']]
  ],
  cooking: [
    ['heat', 'Heat and equipment', 'Burners, pans and how heat reaches the food.', ['ck-stock', 'k-hob', 'ck-pancake', 'ck-steak', 'hck-steam', 'hck-warmer', 'hck-oil', 'hck-line']],
    ['flavor', 'Seasoning and flavor', 'Salt, acid, browning and time.', ['ck-soup', 'ck-onion', 'ck-chili']],
    ['sauces', 'Sauces and emulsions', 'Thickening, reducing and keeping a sauce together.', ['ck-stirfry', 'ck-butter', 'ck-cheese', 'k-sauce']],
    ['starches', 'Pasta and rice', 'Water, heat and time for starches.', ['ck-pasta', 'k-rice']],
    ['proteins', 'Roasts and braises', 'Thawing, roasting and slow cooking.', ['ck-roast', 'ck-braise', 'hck-plates', 'hck-oven']]
  ],
  hvac: [
    ['controls', 'Controls and thermostat', 'The thermostat, its wires, safety switches and the contactor.', ['hv-door', 'hv-chafe', 'hv-float', 'hv-contactor', 'hhv-zones']],
    ['furnace', 'Furnace and ignition', 'Power, the inducer, safeties, the igniter, the gas valve and the flame.', ['fp-power', 'fp-igniter', 'fp-safety', 'fp-fan', 'fp-valve', 'hv-pressure', 'hv-flame', 'fz-filter', 'fz-cap', 'fz-call', 'fz-gas', 'fz-inducer', 'fz-gasrelay', 'hhv-brooder', 'hhv-limit', 'hhv-lag', 'hfd-church']],
    ['cooling', 'Cooling and heat pumps', 'The outdoor unit, capacitors, the refrigerant line and the heat pump.', ['hv-cap', 'hv-lineset', 'hv-motor', 'hv-heatpump', 'hhv-defrost']],
    ['air', 'Air and ducts', 'Blowers, filters, dampers and getting air to every room.', ['hv-booster', 'hv-zone', 'f-furnace', 'mi-hvac', 'hhv-floor']]
  ],
  appliance: [
    ['laundry', 'Laundry', 'Washers and dryers: lids, locks, pumps and heat.', ['ap-washer', 'ap-dryer', 'ap-front', 'ap-lock', 'h-dryer', 'hap-coin', 'hap-stack']],
    ['cold', 'Refrigeration', 'Fridges and freezers: the compressor, defrost and power.', ['ap-garage', 'ap-defrost', 'ap-high', 'h-fridge', 'hap-fan', 'hap-ice']],
    ['cook', 'Ovens and microwaves', 'Elements, fuses and the microwave high-voltage side.', ['ap-micro', 'ap-nuke', 'ap-oven', 'hap-probe', 'hap-coil']],
    ['dish', 'Dishwashers and disposals', 'Pumps, motors and overloads under the sink.', ['ap-disposal', 'ap-dish']]
  ],
  baking: [
    ['yeast', 'Yeast and rise', 'Bread, rolls and dough: yeast, time and warmth.', ['bk-rolls', 'bk-bread', 'k-loaf', 'bk-bagel', 'k-dough', 'hbk-salt', 'hbk-levain']],
    ['cakes', 'Cakes and leaveners', 'Baking powder, creaming and whipped eggs.', ['bk-muffin', 'bk-cake', 'bk-angel', 'bk-souffle']],
    ['pastry', 'Pastry and cookies', 'Fat, flour and keeping butter cold.', ['bk-pie', 'bk-croissant', 'bk-cookie', 'hbk-tray']],
    ['sugar', 'Sugar and custard', 'Caramel, icing and custards that curdle.', ['bk-caramel', 'bk-icing', 'k-custard', 'hbk-mousse', 'hbk-bloom']],
    ['ovens', 'Ovens and baking', 'Preheat, racks and where the heat comes from.', ['k-pizza', 'k-cookies', 'hbk-deck']]
  ],
  computers: [
    ['pc', 'PC hardware', 'Power supply, cooling, stability and the picture.', ['pc-power', 'pc-hot', 'pc-restart', 'pc-picture', 'hpc-drives', 'hpc-riser', 'hpc-feeds']],
    ['wifi', 'Wi-Fi', 'Access points, mesh, interference and the printer on Wi-Fi.', ['hn-mesh', 'hn-stream', 'hn-speed', 'hn-printer', 'h-wifi']],
    ['wired', 'Wired network and the line', 'Cables, switches, the modem and the line into the house.', ['hn-gigabit', 'hn-poe', 'hn-loop', 'hn-multicast', 'hn-splitter', 'hn-modem', 'h-garage', 'f-backup', 'hpc-failover', 'hpc-calls', 'hfd-store']],
    ['services', 'Services and settings', 'Names, VPNs and the servers behind a page.', ['hn-dns', 'hn-vpn', 'f-cache', 'hpc-signin', 'hfd-orders']]
  ],
  clinical: [
    ['metabolic', 'Fluids, sugar and hormones', 'Water, blood sugar and the thyroid.', ['cl-thirst', 'cl-sugar', 'cl-thyroid', 'hcl-refill', 'hcl-cramps', 'hcl-swings']],
    ['blood', 'Blood', 'Iron and B12: what the blood needs to carry oxygen.', ['cl-iron', 'cl-b12', 'hcl-cuff']],
    ['infection', 'Ear, throat, infection and allergy', 'Where an infection or a reaction sits, and what it does.', ['cl-ear', 'cl-throat', 'cl-uti', 'cl-allergy', 'hcl-spin']],
    ['nerves', 'Nerves, sleep and breathing', 'Nerve roots, the airway at night and effort.', ['cl-nerve', 'cl-sleep', 'cl-physical', 'hcl-shoulder']]
  ],
  money: [
    ['payments', 'Payments and the bank', 'Cards, debits, refunds and transfers.', ['m-refund', 'm-debit', 'm-card', 'm-loan', 'm-rent', 'bd-card', 'bd-hold', 'bd-trial', 'bd-twice', 'hmn-dues', 'hmn-truck']],
    ['pay', 'Pay and tax', 'Pay stubs, overtime, withholding and refunds.', ['m-overtime', 'm-tax', 'bd-stub', 'bd-w4', 'f-payroll', 'hmn-garden']],
    ['budget', 'Budgets and saving', 'Where the money goes, and checks before a change.', ['m-cushion', 'm-save', 'bd-sync', 'bd-split', 'bd-fees', 'bd-cap', 'bd-grace', 'bd-away', 'hmn-escrow', 'hmn-lab']],
    ['offices', 'Offices and forms', 'Applications, waiting lines and the desks paperwork passes.', ['o-passport', 'o-queue', 'o-claim', 'o-stamp', 'o-permit', 'o-name', 'o-mail', 'o-expense', 'hmn-cutoff']]
  ],
  grammar: [
    ['sound', 'Words that sound alike', 'Their and there, its and it\'s, who and whom.', ['gr-their', 'gr-its', 'gr-whom']],
    ['agree', 'Agreement', 'Subjects and verbs, pronouns and tenses that match.', ['gr-box', 'gr-pronoun', 'gr-tense', 'hgr-either', 'hgr-number']],
    ['meaning', 'Modifiers and meaning', 'Words in the wrong place, and words that say it twice.', ['gr-only', 'gr-dangle', 'gr-redund', 'hgr-often', 'hgr-blurb']],
    ['punct', 'Sentence ends and punctuation', 'Splices, run-ons and dropped words.', ['gr-splice', 'gr-runon', 'gr-dropped', 'hgr-tenants', 'hgr-list']]
  ],
  garden: [
    ['water', 'Irrigation', 'Valves, lines, heads, the rain shutoff and the feeder.', ['gd-front', 'gd-drip', 'gd-rain', 'gd-box', 'gd-line', 'gd-head', 'gd-burn', 'hgd-probe', 'hgd-pond']],
    ['plants', 'Soil, light and water', 'What a plant needs at the roots and the leaves.', ['gd-patch', 'gd-beds', 'gd-pot', 'gd-shade', 'gd-tomato', 'hgd-bloom', 'hgd-squash', 'hgd-iron', 'hgd-seed']]
  ],
  engines: [
    ['fuel', 'Fuel', 'Tank vent, filter, float and jets.', ['eg-snow', 'eg-mower', 'eg-blower', 'eg-float', 'eg-surge', 'hen-boat', 'hen-chip', 'hen-wash']],
    ['spark', 'Ignition and starting', 'Plugs, coils, stop switches and the safety switches.', ['eg-saw', 'eg-twin', 'eg-trimmer', 'eg-rider', 'hen-crank', 'hen-zero']],
    ['power', 'Generator output', 'Breakers, the charging outlet and cords on site.', ['eg-outlets', 'eg-dc', 'eg-cords', 'hen-gen']]
  ],
  bikes: [
    ['drive', 'Drivetrain', 'Freehub, shifting, chain, hub gears and creaks.', ['bk-coast', 'bk-index', 'bk-chain', 'bk-hub', 'bk-creak', 'hbi-cage', 'hbi-spoke', 'hbi-wheels', 'hbi-tandem']],
    ['brakes', 'Brakes', 'Discs, rim brakes, coaster brakes and cables.', ['bk-piston', 'bk-drag', 'bk-coaster', 'bk-housing', 'hbi-trike']],
    ['safety', 'Safety check', 'Brakes, drive and hubs checked before a bike goes back on the road.', ['bc-clean', 'bc-rear', 'bc-drag', 'bc-front', 'bc-grind', 'bc-hub', 'hbi-cross']]
  ],
  motorcycles: [
    ['electric', 'Electrical and safety switches', 'Starting, charging, lights and the stand switch.', ['mc-crank', 'mc-charge', 'mc-flicker', 'mc-brake', 'mc-stand', 'hmc-coils', 'hmc-phase', 'hmc-breaker']],
    ['drive', 'Fuel and drive', 'Fuel pickup, the pump and the clutch.', ['mc-reserve', 'mc-pump', 'bk-clutch', 'hmc-prime', 'hmc-plates', 'hmc-whine']],
    ['inspect', 'Pre-purchase inspection', 'Checking every function of a used motorcycle before someone buys it.', ['um-clean', 'um-pedal', 'um-tail', 'um-lead', 'um-turn', 'um-charge']]
  ],
  electronics: [
    ['power', 'Power and battery', 'The cell, the charge port and what runs hot.', ['ph-battery', 'ph-charge', 'ph-hot', 'hec-percent', 'hec-typec', 'hec-dock', 'hec-drone']],
    ['screen', 'Screen and camera', 'Display, camera and flash, and their flex cables.', ['ph-screen', 'ph-rear', 'ph-flash', 'hec-console', 'hec-lid']],
    ['radio', 'Sound and signal', 'Microphone, speaker and antenna.', ['ph-signal', 'ph-water']],
    ['tradein', 'Trade-in grading', 'Checking every function of a phone before it is resold.', ['ti-clean', 'ti-torch', 'ti-stereo', 'ti-cam', 'ti-charge', 'ti-face']]
  ],
  logic: [
    ['permits', 'Permits and interlocks', 'What must all be true before a machine may run.', ['lg-start', 'lg-drive', 'lg-press', 'lg-twohand', 'lg-guard', 'hlg-reset', 'hlg-monitor']],
    ['sensing', 'Alarms and sensing', 'Doors, levels and probes that decide an alarm.', ['lg-door', 'lg-level', 'lg-probes', 'hlg-spare', 'hlg-speed']],
    ['lights', 'Lights and changeover', 'Two-way lights and backup power.', ['lg-hall', 'lg-stairs', 'lg-backup', 'hlg-handauto', 'hlg-valves']]
  ],
  aviation: [
    ['preflight', 'Preflight and inspection', 'Checking every system before a flight.', ['p-ready', 'p-dusk', 'p-cold', 'p-radio', 'p-strobe', 'p-night', 'hav-hotmag', 'hav-standby']],
    ['systems', 'Electrical and fuel', 'Fuel gauges, the alternator and the bus.', ['p-fuel', 'p-alt', 'hav-dropout', 'hav-pitot', 'hav-surge', 'hav-overvolt']],
    ['annual', 'Annual inspection', 'The yearly hangar inspection: flaps, pumps, twin alternators and warnings.', ['an-club', 'an-flaps', 'an-pump', 'an-twin', 'an-cabin', 'an-gear']]
  ]
};
