/* "So what was it?" answers for the house and field jobs: Home electrical, Around the house, Home plumbing, Move-in
   checks, Field jobs, and the hard sets Past the panel, Behind the wall and After hours (src/whys.js,
   docs/why-answers.md). */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;
  W.add({
    // Home electrical
    'el-bath': { part: 'Bath GFCI',
      q: 'The mirror light is on the same breaker. Why did it stay on?',
      yes: 'Its wire branches off before the outlet, so a tripped outlet cannot cut it off.',
      no: [
        ['The light has its own wire from the panel, so nothing on the bathroom breaker can affect it.', 'The light runs from breaker 12, the same as the outlet. It is only wired in ahead of it.'],
        ['The hair dryer had burned out. The outlet and everything else in the bathroom still had power.', 'The toothbrush charger stopped too, and both were fine. The outlet was sending them no power.']
      ] },
    'el-lamp': { part: 'Wall switch',
      q: 'Why did a new bulb make no difference?',
      yes: 'The switch let no power through, so any bulb in that light would have stayed dark.',
      no: [
        ['The ceiling fixture was worn out. It was getting power but could not pass it on to the bulb.', 'No power was getting as far as the fixture. It stopped at the switch by the door.'],
        ['The breaker for the bedroom had tripped, so there was no power for any bulb.', 'The clock radio runs from the same breaker, and it kept going the whole time.']
      ] },
    'el-fan': { part: 'Light chain',
      q: 'Nobody had run the fan for weeks. Would it have worked?',
      yes: 'Yes. The fan has a pull chain of its own, and only the one for the light was broken.',
      no: [
        ['No. Power for the fan goes through the light’s pull chain first, so it would have been dead too.', 'The power splits before the pull chains. The fan has its own chain, and it runs when you pull it.'],
        ['No. The wall switch feeds both, and it was no longer letting any power through.', 'The wall switch was fine. Power was reaching both pull chains, and the one for the light stopped it.']
      ] },
    'el-chime': { part: 'Push button',
      q: 'The customer blamed the transformer. What shows that it was fine?',
      yes: 'There was power on the bell wire at the front door, and it can only come from the transformer.',
      no: [
        ['It was humming, and a transformer only hums like that when it is sending out power to the bell.', 'A hum shows that power goes in. It does not tell you whether any comes out.'],
        ['The basement light next to it was on, and both run from the same breaker.', 'That only shows the breaker is good. The light is not wired through the transformer.']
      ] },
    'el-range': { part: 'Terminal B',
      q: 'The clock on the range was working. Why was there no heat at all?',
      yes: 'The clock needs one of the range’s two live wires. The oven and burners need both, and one was dead.',
      no: [
        ['The power coming in was weak. It was enough for a clock but not enough to heat anything.', 'The power was not weak. One live wire was normal, and the other was dead.'],
        ['Half of the double breaker had quit, as the customer’s brother said, and that half does all the heating.', 'Both halves of the breaker were on. The power got as far as the range and stopped at its back.']
      ] },
    'el-ups': { part: 'Office outlet',
      q: 'The computer uses the same outlet. Why did it have no trouble?',
      yes: 'It runs through the battery backup, which brings low power back up to normal.',
      no: [
        ['The power was lost in the old lamp cord, and the computer does not use that cord.', 'The power was already low at the outlet, before it got to the lamp cord.'],
        ['The outlet gives each thing plugged into it a share, and the computer was taking the bigger one.', 'Outlets do not share power out like that. Everything plugged into this one got low power.']
      ] },
    'el-garage': { part: 'Buried run',
      q: 'The garage lights were dim, not dead. How could a bad cable do that?',
      yes: 'The damaged cable still carried power across the yard, but some of it was lost on the way.',
      no: [
        ['The cable was fine. The garage panel was failing and gave the lights only part of their power.', 'The power was already low when it came up out of the ground, before the garage panel.'],
        ['The power coming into the house was low, and the garage is at the far end, so it showed there first.', 'The kitchen light was normal, so the power coming into the house was fine.']
      ] },
    'el-service': { part: 'Main B',
      q: 'The main breaker had not tripped. How could half the house be dark?',
      yes: 'The house gets its power on two lines, with a contact for each in the main breaker. One contact had burned out.',
      no: [
        ['The storm had taken down one of the two lines from the pole, so half of the power never got to the house at all.', 'Both lines had power at the meter. One was lost inside the main breaker.'],
        ['The air conditioner was using the power meant for the bedrooms.', 'The air conditioner was not running either. It needs both lines, and one was dead.']
      ] },
    'el-yard': { part: 'Light cable',
      q: 'Why did every path light go out at once?',
      yes: 'One cable under the mulch feeds them all, and it had been cut.',
      no: [
        ['The timer had lost its settings, so it never switched the lights on.', 'The timer was on, and the box on the wall was sending out normal power.'],
        ['The patio outlet had tripped and cut off everything in the yard.', 'The string lights plug into the same outlet, and they were working.']
      ] },
    'el-chain': { part: 'Outlet 3',
      q: 'Why did one lamp flicker while the other stayed steady?',
      yes: 'The outlets are wired in a row. The steady lamp is on the first, ahead of the loose wire at the third.',
      no: [
        ['The switch on the floor lamp’s cord was worn out, so the trouble was only in that lamp.', 'The power was already cutting out at the third outlet, before it reached the lamp.'],
        ['The two lamps run from different breakers, and only one of the breakers was failing.', 'Both lamps run from breaker 9, and the power leaving it was steady.']
      ] },
    'el-dimmer': { part: 'Wall dimmer',
      q: 'Why did the chandelier flicker even at full brightness?',
      yes: 'Its power goes through the dimmer at every setting, and the dimmer was sending it out unevenly.',
      no: [
        ['The old cable up to the chandelier was breaking up the power on the way.', 'The power was already uneven as it left the dimmer, before it got to that cable.'],
        ['At full brightness the dimmer does nothing, so the house power itself was unsteady.', 'The hall light is on the same breaker and never blinked, so the house power was steady.']
      ] },
    'el-can': { part: 'Heat cutoff',
      q: 'The cutoff is there to stop the light overheating. Was the light too hot?',
      yes: 'No. With age the cutoff had become too sensitive, and it acted at a normal temperature.',
      no: [
        ['Yes. The bulb was too strong for that light, so the cutoff was right to turn it off before it got hotter.', 'The bulb was the size printed on the label. The cutoff was acting too soon.'],
        ['No. The new dimmer kept cutting the power, and the cutoff had nothing to do with it.', 'The power from the dimmer was steady all the way to the light. It only stopped at the cutoff.']
      ] },
    'el-porch': { part: 'Socket',
      q: 'Why did every new bulb burn out after a few weeks?',
      yes: 'The worn socket made poor contact, and the sparking wore each bulb out early.',
      no: [
        ['They were cheap bulbs, and cheap bulbs do not last long outdoors in the wind and the damp.', 'Bulb after bulb flickered in that socket. A better one would have gone the same way.'],
        ['The wires to the porch carried too much power, so every bulb ran too hot.', 'The power to the porch was normal and steady. It only began to cut out at the socket.']
      ] },

    // Around the house
    'h-sockets': { part: 'GFCI outlet',
      q: 'Every breaker was on. Why did two rooms have no power?',
      yes: 'Both rooms get their power through the outlet in the garage, and that outlet had switched itself off.',
      no: [
        ['Breaker 3 had gone bad inside, so it passed no power although its lever was on.', 'Breaker 3 was sending power to the garage. It stopped at the outlet there.'],
        ['Each room has a safety outlet of its own, and both of them had tripped at the same moment.', 'One outlet protects both rooms. It is out in the garage, where nobody thought to look.']
      ] },
    'h-fridge': { part: 'Start relay',
      q: 'The compressor made no sound at all. Was it worn out?',
      yes: 'No. It needs the start relay to get going, and the dead relay let no power through.',
      no: [
        ['Yes. Its motor had burned out, and the start relay went along with it.', 'The compressor was fine. It was silent because it was getting no power.'],
        ['No. The defrost timer was stuck on defrost, so the whole cooling side of the fridge was switched off.', 'The timer also feeds the freezer fan, and the fan was running.']
      ] },
    'h-rads': { part: 'Upstairs valve',
      q: 'One boiler heats the whole house. Why was only the upstairs cold?',
      yes: 'Each floor has its own valve for the hot water, and the one for upstairs would not open.',
      no: [
        ['The pump was too weak to push hot water up to the second floor as well as around the first one.', 'The pump was fine and the pressure was normal. The water was held back at the upstairs valve.'],
        ['The old upstairs thermostat had quit, so nothing was asking for heat up there.', 'The thermostat was asking for heat all along. The valve did not open when it was told to.']
      ] },
    'h-heater': { part: 'Reducing valve',
      q: 'The relief valve was new. Why did it drip like the old one?',
      yes: 'Water was coming in too strong, and the valve kept opening to let out the extra pressure.',
      no: [
        ['The new one was faulty too, and opened when there was no need.', 'There was a need. The pressure in the heater really was too high.'],
        ['The old water heater was running too hot, so it built up more pressure than the new valve could hold.', 'The pressure was already too high before the water got to the heater.']
      ] },
    'h-dryer': { part: 'Thermal fuse',
      q: 'If a fuse had blown, why did the drum still turn?',
      yes: 'That fuse only protects the heater. The motor that turns the drum gets its power another way.',
      no: [
        ['The motor needs far less power than the heater, and a blown fuse still lets a little through.', 'A blown fuse lets nothing through. The motor had normal power because it does not use that fuse.'],
        ['Half of the double breaker had also gone off, and the motor runs on the half that was left.', 'Both halves of the breaker were on. The power to the heater stopped at the fuse in the dryer.']
      ] },
    'h-surge': { part: 'Main shutoff',
      q: 'For the neighbor it was the reducing valve. How do we know it was not that here?',
      yes: 'The flow was already uneven before it got to the reducing valve. It began at the main shutoff.',
      no: [
        ['The bursts were coming in from the street, so nothing in the house was to blame.', 'The flow was smooth as it came through the water meter. It broke up at the main shutoff.'],
        ['The softener had just been serviced, and it was letting the water through in gulps.', 'The flow was already uneven before it reached the softener.']
      ] },
    'h-wifi': { part: 'Power strip',
      q: 'Why did the laptop upstairs drop out when the one in the kitchen never did?',
      yes: 'Only the connection for upstairs goes through that power strip.',
      no: [
        ['Upstairs depends on the old house wiring, and the wiring was spoiling the connection.', 'The connection was already spoiled before it got to the house wiring. It happened in the power strip.'],
        ['The router kept dropping out, and the kitchen laptop was close enough to hold on.', 'The router was steady. The trouble began after it, at the power strip.']
      ] },
    'h-garage': { part: 'Yard cable', was: 'had been cut',
      q: 'The garage still had lights and heat. Why was there no internet?',
      yes: 'The internet gets to the garage on a cable of its own, and that cable had been cut.',
      no: [
        ['The network card in the garage PC had failed, so the PC could not use the connection.', 'Nothing was reaching the garage at all. A new card would have had nothing to connect to.'],
        ['The router had gone offline, so there was no internet to send to the garage.', 'The laptop in the house was online through the same router.']
      ] },

    // Home plumbing
    'pl-aerator': { part: 'Spout screen',
      q: 'Hot and cold were both weak. How can one small screen do that?',
      yes: 'Hot and cold leave through the same spout, so a clogged screen at its tip slows both.',
      no: [
        ['The screen was only part of it. The water pressure had dropped in the whole house, hot and cold.', 'The bath sink runs from the same supply, and it ran fine.'],
        ['Grit from the screen had also blocked the hose under the sink.', 'The flow was normal all the way up the hose. It only dropped at the screen.']
      ] },
    'pl-fill': { part: 'Fill valve',
      q: 'Why was there not even the sound of the tank filling?',
      yes: 'That sound is water rushing in through the fill valve, and none could get through.',
      no: [
        ['The supply line to the toilet was kinked, so the water stopped before it ever got to the tank.', 'Water was coming through the supply line as normal. It stopped at the fill valve.'],
        ['The tank had a leak, so the water ran out as fast as it came in.', 'No water was coming in. With a leak you would hear the tank filling all the time.']
      ] },
    'pl-hot': { part: 'Heater outlet',
      q: 'Why was every hot tap weak if the water heater was fine?',
      yes: 'All the hot water leaves the heater through one short pipe, and rust had almost closed it.',
      no: [
        ['The heater was too old to keep up, so each tap got only a little.', 'The water was as hot as ever, and the flow through the heater was normal. It dropped just after it.'],
        ['The water coming into the house was weak, and the hot taps are the last to get it.', 'The cold taps run on the same water, and they were strong.']
      ] },
    'pl-booster': { part: 'Curb valve',
      q: 'All the water comes in through that valve. Why were the indoor taps still strong?',
      yes: 'The hose branches off first. After that, a pump builds the pressure back up for the house.',
      no: [
        ['The house and the hose have separate pipes from the street.', 'Both come through the valve at the curb. They only split in the garage.'],
        ['The hose line was blocked as well, so the hose had two things holding it back.', 'The hose line was clear. The water was already weak when it got there.']
      ] },
    'pl-washer': { part: 'Cold screen',
      q: 'Would a hot wash have filled at normal speed?',
      yes: 'Yes. Hot water has its own hose and screen, and only the cold screen was clogged.',
      no: [
        ['No. Hot and cold both go through the same screen at the back, so any wash would have been slow.', 'Each side has its own screen. A hot wash fills fast.'],
        ['No. The flow from the house was too weak for any kind of wash.', 'The flow into both hoses was normal. The cold side slowed down at its screen.']
      ] },
    'pl-sewer': { part: 'Yard pipe',
      q: 'Why did the basement drain back up when the washer emptied?',
      yes: 'Every drain shares one pipe to the street. With that partly blocked, water came back up at the lowest one.',
      no: [
        ['The trap under the basement drain was clogged, so that drain could not take the washer’s water.', 'The kitchen sink, the tub and the toilet were slow too, and none of them use that trap.'],
        ['The drain cleaner had pushed a clog from the kitchen sink down into the basement drain.', 'The kitchen pipe was clear. The blockage was out under the yard, where the cleaner never got.']
      ] },
    'pl-vent': { part: 'Roof vent',
      q: 'The drain was cleaned out twice. Why was it still slow?',
      yes: 'The drain was clear. Water needs air behind it to run freely, and the roof vent let in too little.',
      no: [
        ['The clog was farther down, in the main pipe to the street, where the cleaning tool did not reach either time.', 'The kitchen drains into the same main pipe, and it ran fast.'],
        ['Hair had built up again in the bathroom pipe after each cleaning.', 'The bathroom pipe was clear. What it lacked was air.']
      ] },
    'pl-filter': { part: 'Filter housing',
      q: 'Why did the water get weaker month by month instead of all at once?',
      yes: 'The filter caught a little more grit every week, so a little less water could get through.',
      no: [
        ['The reducing valve was slowly wearing out and letting in less water.', 'The pressure was normal just after the reducing valve. It dropped at the filter.'],
        ['The water company was slowly lowering the pressure in the street.', 'The outside hose gets its water before the filter, and it was as strong as ever.']
      ] },
    'pl-zone': { part: 'Zone pipe',
      q: 'The controller said zone 2 was running. Was it wrong?',
      yes: 'No. The valve had opened, but no water could get through the pipe under the lawn.',
      no: [
        ['Yes. The zone 2 valve had never opened, and the controller cannot tell.', 'The valve was open and passing water. The water stopped in the pipe after it.'],
        ['No. The water got as far as the sprinkler heads, but they were clogged with topsoil.', 'No water was reaching the heads. It stopped in the pipe before them.']
      ] },
    'pl-well': { part: 'Pressure tank',
      q: 'What made the pump click on and off every few seconds?',
      yes: 'The tank had lost its air, so it stored almost no water. It ran low and refilled within seconds.',
      no: [
        ['The pump was worn out and kept cutting out while it ran.', 'The pump was giving a steady flow. It was being switched on and off because the tank held so little.'],
        ['The check valve leaked, so the water ran back down the well each time and the pump had to lift it again.', 'The check valve was fine. The flow was steady there, and only became uneven at the tank.']
      ] },
    'pl-frozen': { part: 'Wall riser',
      q: 'The bathroom had water. Why did the kitchen have none?',
      yes: 'The kitchen pipe runs up inside the cold north wall, and ice had blocked it there.',
      no: [
        ['Somebody had shut the stop valve under the kitchen sink.', 'That valve was open. The water had already stopped inside the wall.'],
        ['The main pipe had frozen, and the bathroom was only using up the water still left inside it.', 'The main pipe was running normally, and the bathroom was getting its water from it.']
      ] },
    'pl-tp': { part: 'Safety valve',
      q: 'Last time it dripped because the house pressure was too strong. Was it the same again?',
      yes: 'No. The pressure was normal. The valve was worn and opened when it should have stayed shut.',
      no: [
        ['Yes. The reducing valve had gone bad again, and the safety valve was letting the pressure out.', 'The pressure after the reducing valve was normal, and the cold tap ran smoothly.'],
        ['No. This time the heater was building up too much pressure by itself.', 'The pressure in the heater was normal. The valve was opening without any need.']
      ] },

    // Move-in checks
    'mi-fan': { part: 'Fan wire',
      q: 'The bathroom fan was new. Why did it keep stopping and starting?',
      yes: 'The wire to it was badly joined in the ceiling, so its power kept cutting out.',
      no: [
        ['The sellers had bought a cheap fan, and its motor was already failing after a year.', 'The fan was fine. Its power was already cutting out before it got there.'],
        ['The wall switch was worn and made poor contact.', 'The power was steady as it left the switch. It began to cut out in the wire to the fan.']
      ] },
    'mi-taps': { part: 'Bath branch',
      q: 'The gauge read normal. Why did the upstairs sink run weak?',
      yes: 'The clogged pipe comes after the gauge, and only the bathroom sink uses it.',
      no: [
        ['The gauge was stuck. The pressure was low in the whole house.', 'The kitchen sink ran full, so the pressure was good. The gauge was right.'],
        ['The main pipe through the house was clogged, and upstairs is the last to get water.', 'The kitchen and the toilet get their water from that same pipe, and both ran full.']
      ] },
    'mi-spigot': { part: 'Side pipe',
      q: 'The pipe to the side spigot had burst. Why was the back hose weak too?',
      yes: 'Both pipes start at the same valve, and most of the water was pouring out of the split.',
      no: [
        ['The back pipe had frozen and split in the same winter, so both hoses were losing water in the wall.', 'The back pipe was sound. It was short of water because the side pipe was losing so much.'],
        ['The water coming into the house was weak that morning.', 'The house gauge stayed normal. The water was being lost after the outside valve.']
      ] },
    'mi-garage': { part: 'Junction box',
      q: 'Most people would blame the long cable under the lawn. How do we know it was good?',
      yes: 'The power was still normal where that cable ends. It dropped in the box after it.',
      no: [
        ['The garage light did come on, and with a bad cable it would have stayed dark.', 'A damaged cable can also make a light dim. You have to measure the power where the cable ends.'],
        ['The tester in the kitchen was lit, and the garage gets its power the same way.', 'The kitchen has its own wires. The tester there says nothing about the garage.']
      ] },

    // Past the panel (hard electrical)
    'hel-exit': { part: 'Side wire',
      q: 'The side sign was lit when we arrived. How could anything be wrong with it?',
      yes: 'It was lit by the building’s power. The wire from its battery was broken, so an outage would put it out.',
      no: [
        ['Its battery was nearly flat and would not have lasted another week.', 'The battery was full. Its power could not reach the sign, because the wire after it was broken.'],
        ['It had been running on its battery day and night for years, so the battery was worn out by now.', 'The battery was full, but it could not reach the sign at all. The sign ran on the building’s power.']
      ] },
    'hel-lot': { part: 'Night relay',
      q: 'Why did three photocells in a row make no difference?',
      yes: 'Each one turned off in the sun as it should, but the stuck relay paid no attention.',
      no: [
        ['All three were bad in the same way and took the daylight for night.', 'The photocell was working. In the sun it sent no power down its wire, which means day.'],
        ['The wire down from the roof was broken, so the relay could not hear any of the photocells.', 'With the photocell covered, power came down that wire, so it was whole. The relay took no notice of it.']
      ] },
    'hel-strips': { part: 'Pantry cable',
      q: 'The pantry light was off. How could its cable dim the lights over the counter?',
      yes: 'The cable is live even with the pantry shut. Its wires were touching and drained the power the lights share.',
      no: [
        ['The pantry light was on behind its closed door, and it was using up the power for the other lights.', 'The pantry switch was off, so the light got nothing. The power was lost in the cable before it.'],
        ['The new transformer was too weak to run so many lights.', 'Only two lights were on, and the old transformer dimmed in the same way. The damaged cable pulled both down.']
      ] },
    'hel-standby': { part: 'Transfer relay',
      q: 'The generator passed its test every Sunday. Why did nobody see this coming?',
      yes: 'The test only runs the engine. It never tries the part that moves the house over to the generator.',
      no: [
        ['The generator could run by itself, but it had become too weak to carry a whole house and nobody noticed.', 'It was making full power, and the power reached the basement. The house was never switched over to it.'],
        ['The control wire in the ground had broken, and the test does not use that wire.', 'The order to switch over came through that wire as it should. The relay did not act on it.']
      ] },
    'hel-clamp': { part: 'Feeder clamp',
      q: 'Why did the charging keep starting again instead of stopping for good?',
      yes: 'The clamp counted the car as part of the house. With the car paused, there seemed to be room for it again.',
      no: [
        ['The fridge pushed the house over its limit each time it came on, and charging waited until it was done.', 'The house was using very little. The clamp was sending a number far above the real one.'],
        ['The load manager was faulty and changed its mind every few minutes.', 'The load manager did the right thing with the number it was given. The number was wrong.']
      ] },
    'hel-drive': { part: 'Transformer',
      q: 'Three drives failed in one year. Were they junk?',
      yes: 'No. They were fed too much voltage, and shutting off again and again wore them out.',
      no: [
        ['Yes. The power was normal, and a better brand would have coped.', 'The power was well above what a drive is built for. Any brand would have done the same.'],
        ['No. The power coming into the building was too high, so nothing in the shop was safe from it.', 'The building’s power was normal. It only went too high inside the gray box.']
      ] },

    // Behind the wall (hard plumbing)
    'hpl-shower': { part: 'Cold stop',
      q: 'Only the cold side was held back. Why was a hot shower weak too?',
      yes: 'The shower valve keeps hot and cold even, so it held the hot back to match the weak cold.',
      no: [
        ['The pipe up to the shower head was full of scale, and both the hot and the cold have to go through it.', 'The flow was already weak before it got to that pipe. It dropped at the cold stop.'],
        ['The water heater could not supply the sink and the shower together.', 'The hot water was strong at the sink and at the shower valve.']
      ] },
    'hpl-specks': { part: 'Water softener',
      q: 'The customer thought the specks were sand from the well. Could they have been?',
      yes: 'No. The outdoor tap gets the same well water, and it ran clean. They were beads from the softener.',
      no: [
        ['Yes. The filter was worn out, and it was letting the sand through.', 'The water was still clean after the filter. The specks began at the softener.'],
        ['No. They were rust flaking off the old pipes in the house.', 'The trouble was there as soon as the water left the softener, before the house pipes.']
      ] },
    'hpl-condo': { part: 'Check 2',
      q: 'Why did the engineer find nothing wrong on three afternoons?',
      yes: 'By day pump 1 covers for it. At night pump 2 is alone, and its stuck valve lets little through.',
      no: [
        ['The city only lowers its pressure at night, so by day there is nothing for him to find.', 'The lobby sink runs on the city’s pressure, and it was fine at night too.'],
        ['Pump 2 was badly rebuilt. It ran well in the afternoon but lost its strength by the end of the day.', 'Pump 2 was making full pressure even at night. Most of it could not get past the valve after it.']
      ] },
    'hpl-tankless': { part: 'Intake duct',
      q: 'The heater showed a flame code. Why did a new flame sensor not fix it?',
      yes: 'The flame really was poor. Too little air was coming in through the blocked pipe.',
      no: [
        ['The new sensor was faulty as well, so it could not see a good flame.', 'The flame really was poor. The sensor was right to complain.'],
        ['The sensor was right, but the old gas valve was letting too little gas through to the burner.', 'The gas at the valve was normal, and the kitchen range burned well on the same line.']
      ] },
    'hpl-ejector': { part: 'Ceiling run',
      q: 'Why did two good pumps wear out in a year?',
      yes: 'They had to push through a nearly blocked pipe, so they ran far too long and overheated.',
      no: [
        ['They were cheap pumps. A stronger one would have lasted.', 'Any pump overheats when it has to push through a blocked pipe for minutes at a time.'],
        ['The main drain to the street was partly blocked, and the pumps had to push against that every time.', 'The kitchen sink empties into that same drain, and it ran freely.']
      ] },
    'hpl-tile': { part: 'Spray pipe',
      q: 'The gauge held steady for four hours. How could a pipe be leaking?',
      yes: 'The leak was past a shut valve, and the gauge only tests the pipes before it.',
      no: [
        ['The leak was so small that it would have taken all day to show on the gauge.', 'It would never have shown. With the spray valve shut, that pipe was not being tested.'],
        ['The gauge was stuck, so it would have read the same with any leak.', 'The gauge was right about the pipes it was testing. The leaking one was behind a shut valve.']
      ] },

    // Field jobs
    'f-furnace': { part: 'Air filter',
      q: 'The burner had a full flame. Where did the heat go?',
      yes: 'Most of it stayed in the furnace. Too little air came through the clogged filter to carry it out.',
      no: [
        ['There was not much of it. The limit switch kept shutting the flame off before the rooms could warm up.', 'The limit switch never cut in. The flame was burning normally the whole time.'],
        ['It was lost in the summer cooling coil, which sits between the furnace and the rooms.', 'Very little warm air was leaving the furnace in the first place. The coil took nothing from it.']
      ] },
    'f-sensors': { part: 'Turbo sensor',
      q: 'The codes named two other sensors. How can the turbo sensor be behind them?',
      yes: 'They all share one 5 volt wire. The turbo sensor dragged it down, so the others read low.',
      no: [
        ['The computer had mixed up its inputs and put the wrong names on the codes.', 'The computer was right. Those two sensors really were sending low readings.'],
        ['The turbo sensor sends its reading to the computer through the other two, so its mistakes show up on them.', 'Each sensor reports to the computer by itself. What they share is the wire that powers them.']
      ] },
    'f-cache': { part: 'Cache', was: 'was holding up every worker',
      q: 'The database was slow. Why would a bigger one not have helped?',
      yes: 'The workers were stuck waiting for the cache, so few were free to ask the database anything.',
      no: [
        ['The database was short of connections, and a bigger one would have had exactly the same number.', 'The connections were fine. Too few workers were free to use them.'],
        ['Searches were keeping the workers busy, and a bigger database does not change that.', 'The search box was switched off, and when it was tried it was only slow, like everything else.']
      ] },
    'f-water': { part: 'Slab line',
      q: 'Every other tap in the house was shut. Where was the pressure going?',
      yes: 'A pipe under the floor had split, and water was running out of it day and night.',
      no: [
        ['Nowhere. The reducing valve was worn and let too little water into the house to begin with.', 'More water than usual was coming in, and the bill had doubled. It was running out under the floor.'],
        ['It was lost in the new shower valve, which was too small for the house.', 'The gauge by the meter read low too, and that is long before the shower valve.']
      ] },
    'f-payroll': { part: 'Order desk',
      q: 'Region B sent everything on time. Why were all the paychecks late?',
      yes: 'HR waits for both regions, and Region A’s timesheets were stuck behind a pile of purchase orders.',
      no: [
        ['The new payroll system was slow, and it handles both regions together.', 'Payroll ran at once when HR was done. HR was still waiting for Region A.'],
        ['The team lead in Region A was late with the timesheets.', 'The team lead sent them on in time. They got stuck with Manager A.']
      ] },
    'f-boat': { part: 'Main cable',
      q: 'The volts display read normal. Why did it not show the trouble?',
      yes: 'It shows the power after the converter, which brings low power back up to normal.',
      no: [
        ['It is wired straight to the batteries, and there was nothing wrong with the batteries.', 'It is wired after the converter. It would read normal with low power coming in as well.'],
        ['The display was faulty and stuck on one number.', 'The display was right. The converter really was putting out normal power.']
      ] },
    'f-backup': { part: 'Server port',
      q: 'The printer worked and the server answered a ping. Why did the backup crawl?',
      yes: 'The port to the server kept losing data, so it had to be sent again. The printer does not use that port.',
      no: [
        ['The old patch cable could carry small jobs but not a big copy.', 'Everything was getting through the patch cable. The losses began at the port to the server.'],
        ['The new server was too slow to store that much data in one night.', 'The data was already going missing before it got to the server.']
      ] },
    'f-alternator': { part: 'Rectifier',
      q: 'How could one part upset the lights, the radio and the gauges together?',
      yes: 'They all run on power from the alternator, and the bad rectifier sent it out in ripples.',
      no: [
        ['The dashboard was failing, and it upset everything else wired to it, even the lights.', 'The lights and the radio do not run through the dashboard. They got uneven power by themselves.'],
        ['The battery was nearly flat, so everything was short of power.', 'The battery was fine and the voltage was normal. The power was uneven, not low.']
      ] },

    // After hours (hard field)
    'hfd-store': { part: 'Sidewalk cable', was: 'had been cut',
      q: 'The registers and card readers worked. Does that mean the internet was up?',
      yes: 'No. They had switched to the cell network. The cameras and the office PC have no such backup.',
      no: [
        ['Yes. The internet was up, and only the switch in the office had quit.', 'The office switch was fine. Nothing was coming in from the street for it to pass on.'],
        ['Yes, but the line was too slow for cameras and fast enough for card sales.', 'The line from the street was completely dead. The registers were running over the cell network.']
      ] },
    'hfd-alarm': { part: 'Battery wire',
      q: 'Why was the keypad only faint at night?',
      yes: 'The alarm’s outlet goes off with the closet light. After that it runs on a battery with worn wires.',
      no: [
        ['The new battery was a bad one and went flat every evening.', 'The battery was full. Its power was being lost in the worn wires after it.'],
        ['The power in the whole store sags at night, when the mall shuts down.', 'The power in the store was normal. The outlet for the alarm had been switched off with the closet light.']
      ] },
    'hfd-stand': { part: 'Buried cable',
      q: 'The lights in the stand were bright. Does that mean the power was good?',
      yes: 'No. LED lights look the same on low power, but low power wears a compressor out.',
      no: [
        ['Yes. The power was good, and the new compressor was a poor one.', 'The power was low all over the stand. It was ruining the compressors.'],
        ['Yes, for the lights. The freezer gets its power on a separate cable, and that one was bad.', 'One cable feeds the whole stand, and the power was low as it came out of the ground.']
      ] },
    'hfd-church': { part: 'End switch',
      q: 'The new burner control showed the same red light as the old one. Was it faulty too?',
      yes: 'No. It was waiting to hear that the air louver was open, and the switch that reports it had failed.',
      no: [
        ['No. The louver had not opened, so it was right to keep the burners off.', 'The motor had opened the louver. Only the switch that reports it was not working.'],
        ['Yes. It was getting everything it needed and still would not start the burners.', 'It needs two signals and was getting only one. Both the old one and the new one were fine.']
      ] },
    'hfd-orders': { part: 'Night upload',
      q: 'Why were different things missing every morning?',
      yes: 'The sales went to the office before closing time, so anything sold late in the evening was left out.',
      no: [
        ['The ordering program had a bug and skipped lines at random.', 'The program ordered everything on its list. The items were already missing when the list reached it.'],
        ['The registers sometimes failed to record a sale.', 'The store total is added up from the same sales, and it matched the cash to the penny.']
      ] },
    'hfd-gate': { part: 'Exit eye',
      q: 'The ticket reader showed green. Why did the arm stay down?',
      yes: 'The arm also waits for the electric eye to say the lane is clear, and the eye said nothing.',
      no: [
        ['The motor in the cabinet had quit, so it could not lift the arm.', 'Nobody had told the motor to lift. The control was still waiting for the eye.'],
        ['The reader showed green, but its message never got to the cabinet.', 'The message from the reader was arriving in the cabinet. The one from the eye was missing.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
