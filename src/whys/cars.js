/* "So what was it?" answers for the car and motorcycle jobs: garage, garage2, buy, car, hard-auto, motos, motobuy and
   hard-motorcycles (src/whys.js, docs/why-answers.md). */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;
  W.add({
    // In the garage
    'g-lamp': { part: 'Left ground',
      q: 'The ground wire comes after the lamp. How can it make the lamp dim?',
      yes: 'The poor ground slowed the power on its way back to the battery, so less of it ran through the left lamp.',
      no: [
        ['The light switch was worn. It could not pass enough power for both lamps, so the left one lost out.', 'Both lamps run from that switch, and the right one was bright. A worn switch would have dimmed them both.'],
        ['The right lamp was taking more than its share of the power and left too little for the left one.', 'Each lamp has its own wires, and the power sent to the left side was normal. It only dropped at the ground.']
      ] },
    'g-radio': { part: 'Wiper wire',
      q: 'The wipers were switched off. How could their wire make the radio quiet?',
      yes: 'That wire is live up to the switch. It was leaking power, and the radio gets its power from the same fuse.',
      no: [
        ['The wiper motor was still turning a little with the switch off, and it used up the power the radio needed.', 'With the switch off, nothing reached the motor. The leak was in the wire, before the switch.'],
        ['The whole car was low on power, and the radio was the first thing to show it.', 'The dash lights stayed bright, so the car had plenty. Only the things on that one fuse were low.']
      ] },
    'g-bulbs': { part: 'Regulator',
      q: 'Why did every new pair of headlight bulbs burn out?',
      yes: 'The regulator let the voltage climb too high, so the bulbs ran too hot to last.',
      no: [
        ['The wires to the headlights had poor contact, and the bulbs wore out from going on and off.', 'Poor contact makes a lamp dim or makes it flicker. These two glared, and the volt gauge was high too.'],
        ['The bulbs were a cheap brand, and each new pair was as bad as the last.', 'The volt gauge read too high as well, and the bulbs have nothing to do with that.']
      ] },
    'g-crank': { part: 'Ground cable',
      q: 'Why did the dash stay bright while the starter could barely turn?',
      yes: 'The dash needs very little power. The starter needs a lot, and the bad cable could not carry it.',
      no: [
        ['The battery was tired. It had enough left for a few small lights, but not enough to turn a cold engine.', 'A tired battery dips when the starter pulls on it, and the dash dims. This dash stayed bright.'],
        ['The starter was worn out, so it turned slowly even with all the power it needed.', 'It never got all the power it needed. The voltage was already low before it reached the starter.']
      ] },
    'g-fan': { part: 'Fan command',
      q: 'The last shop wanted to replace the engine computer. Why would that not have helped?',
      yes: 'The computer was already telling the fan to run, but the wire that carries the message was broken.',
      no: [
        ['The fan had burned out, so it would not have run whatever the computer said.', 'The fan was fine. It had no power, because its relay never got the message to switch on.'],
        ['The engine was not really hot, so a new computer would have left the fan off too.', 'The temperature gauge read hot, and the computer was asking for the fan.']
      ] },
    'g-nocrank': { part: 'Trigger wire',
      q: 'A bad starter often clicks. Why was there no sound at all?',
      yes: 'A switch on the starter makes that click. With the wire broken, it never knew the key was turned.',
      no: [
        ['The battery was so flat that it could not even make the starter click, let alone turn the engine over.', 'A battery that flat could not keep the dash lights bright.'],
        ['The starter motor had burned out, and a burned-out motor makes no noise.', 'The starter was never asked to run. No power got as far as the starter.']
      ] },
    'g-wipers': { part: 'Wiper feed',
      q: 'The meter read normal everywhere. So why did the wipers stutter?',
      yes: 'The wire kept losing contact for a split second. That stops the wipers, but it is too quick for a meter.',
      no: [
        ['The voltage was a little low. It was too little to see on the meter, but enough to upset the wipers.', 'Low voltage makes wipers slow, not jerky. These ran at full strength between the stops.'],
        ['The blades were sticking to the glass, then jumping when the motor pulled hard enough.', 'Cleaning the blades made no difference. It was the power to the motor that kept stopping.']
      ] },
    'g-blower': { part: 'Blower relay',
      q: 'The horn and the blower share a fuse. Why did only the blower stop?',
      yes: 'Past the fuse, each has its own relay to switch it on, and the one for the blower had failed.',
      no: [
        ['The fuse was half blown, so it could still run the horn but not the blower.', 'A fuse is either good or blown. The horn was loud, so the fuse was good.'],
        ['The blower needs far more power than the horn, and the wire they share could not carry that much.', 'Then the blower would have turned slowly. It did nothing, and its relay never clicked.']
      ] },
    'g-fuelpump': { part: 'Pump ground',
      q: 'The relay clicked every time. Why was the pump still silent?',
      yes: 'The wire back from the pump was broken. Without a way back, no power could run through the pump.',
      no: [
        ['The relay clicked, but its contacts were worn inside, so it did not pass any power on to the pump.', 'Power did come out of the relay. It got as far as the wire that feeds the pump.'],
        ['The pump had seized. It had power, but it could not turn.', 'The pump was fine. Power needs a way back as well as a way in, and the way back was broken.']
      ] },

    // Quick jobs in the garage
    'g2-tails': { part: 'Tail fuse',
      q: 'The dash and the tail lamps went out together. Why did the headlights stay on?',
      yes: 'The dash and the tail lamps share one fuse, and it blew. The headlights have their own.',
      no: [
        ['The light switch was worn, and only the part of it that feeds the headlights still worked.', 'Power was leaving the switch for both fuses. It stopped at the fuse for the tail lamps.'],
        ['The dash and tail bulbs had all burned out, and the headlight bulbs were newer.', 'The bulbs were fine. They were dark because no power got past their fuse.']
      ] },
    'g2-dome': { part: 'Door switch',
      q: 'The bulb was new. Why did opening the door do nothing?',
      yes: 'A small switch in the door frame should turn the light on, and it had stopped working.',
      no: [
        ['The fuse for the dome light had blown, and even a new bulb cannot light without a good fuse.', 'The clock on the dash runs from the same fuse, and it was keeping time.'],
        ['The new bulb was not making contact in its socket.', 'Use the switch on the lamp instead of the door, and the same bulb lights in the same socket.']
      ] },
    'g2-dim': { part: 'Charge cable',
      q: 'The headlights were low on power. Why did the fuel gauge look normal?',
      yes: 'The gauge has a small regulator that makes up for low voltage. The headlights have no such help.',
      no: [
        ['The fuel gauge is fed straight from the alternator, so the bad cable made no difference to the gauge.', 'The gauge runs from the same cable as the headlights. Its regulator hid the loss.'],
        ['Only the wire from the fuse box to the headlights was losing power.', 'The power was already low when it got to the fuse box, before the gauge and the lights split up.']
      ] },
    'g2-blower': { part: 'Resistor',
      q: 'Why did the blower work on high but not on low?',
      yes: 'The low speeds run through the resistor, and it was broken. The top speed goes around it.',
      no: [
        ['The blower motor was so worn that it needed full power to get going, and low was not enough.', 'On the low speeds the motor got no power at all. A worn motor would at least have hummed.'],
        ['The fan switch had worn out on its low settings, because those get the most use.', 'Power was leaving the switch on the low setting. It stopped at the resistor.']
      ] },
    'g2-defrost': { part: 'Ground tab',
      q: 'The light in the button came on. Why did the glass stay cold?',
      yes: 'That light only shows that the button works. A tab had come off the glass, so no current crossed the lines.',
      no: [
        ['The relay never switched on, so no power was sent to the back of the car.', 'Power got all the way to the glass. It had no way out on the far side.'],
        ['The lines were heating, but too weakly to melt a thick frost.', 'The glass was still cold after ten minutes. Nothing was running through the lines.']
      ] },
    'g2-horn': { part: 'Horn wire',
      q: 'The owner blamed the button in the steering wheel. What did the button really do?',
      yes: 'The button switched on the horn relay with every press. The break was in the wire from there to the horn.',
      no: [
        ['Nothing. The message got lost in the steering column, so the horn relay never knew it was pressed.', 'The relay did switch on, so the message got through. The power stopped after the relay.'],
        ['It worked, but the horn fuse had blown, so there was no power for the horn.', 'The brake lamps run from the same fuse, and they worked.']
      ] },
    'g2-window': { part: 'Hinge wiring',
      q: 'The last shop wanted to put in a new window motor. What would that have done?',
      yes: 'Nothing. The wires had broken where they bend with the door, so no motor could have had any power.',
      no: [
        ['It would have worked for a while, then burned out like the old one.', 'The old motor had not burned out. It was not getting any power.'],
        ['Nothing. The switch in the driver door was dead, so no motor would ever have been told to move.', 'The switch was passing power. It was lost in the wires between the car and the door.']
      ] },
    'g2-bulbs': { part: 'Regulator',
      q: 'Why did the lights and the radio both change with the engine speed?',
      yes: 'The engine turns the alternator, and the regulator inside it was letting the voltage surge and dip.',
      no: [
        ['The battery was worn out. It could not feed the lights and the radio at once, so both of them wavered.', 'The power was already rough when it left the alternator, before it got to the battery.'],
        ['The light switch was loose, and it shook more as the engine sped up.', 'That switch only feeds the headlights. The radio hummed too, so the trouble came from before them both.']
      ] },

    // Before you buy
    'i-coupe': { part: 'Third light wire',
      q: 'One pedal works all three brake lights. Why was only the middle one dark?',
      yes: 'Past the fuse, each light has its own wire. The one to the middle light was broken.',
      no: [
        ['The fuse was weak. It had enough for the two outer lights, but nothing left over for the middle one.', 'A fuse is either good or blown. The other two lights were at full brightness.'],
        ['The pedal has to go down further before the middle light comes on.', 'The pedal has one switch, and it turns on all three lights together.']
      ] },
    'i-sedan': { part: 'Right wire',
      q: 'The owner said there were no problems. Could that have been an honest mistake?',
      yes: 'Yes. By day the headlights are off, and a lamp with a broken wire looks just like a good one.',
      no: [
        ['No. The dash lights would have been dim, and the owner sees those every day.', 'The dash lights run straight from the battery. A broken headlight wire does nothing to them.'],
        ['No. With one headlight out, the other one would have been dim as well, and that is hard to miss.', 'Each headlight has its own wire. The left one was at full brightness.']
      ] },
    'i-van': { part: 'Wiper wire',
      q: 'Why did the wipers skip when you switched them on?',
      yes: 'The wire to the wipers had a poor connection, which kept cutting off the motor for a moment.',
      no: [
        ['The battery was low after weeks of standing, so the wipers had to struggle and kept getting stuck.', 'The dash lights were normal. And a low battery makes wipers slow, not jumpy.'],
        ['The wiper switch was worn, and it kept losing contact as the wipers ran.', 'Power left the switch without a break. The gaps began in the wire after it.']
      ] },
    'i-pickup': { part: 'Regulator',
      q: 'The voltage was too high. Why did the dash lights look normal?',
      yes: 'The dash has a dimmer that holds it at one brightness. The headlights have none, and they glared.',
      no: [
        ['The dash lights run from the battery, so high voltage from the alternator only gets to the headlights.', 'Both run from the same charging wire. The dimmer is what kept the dash steady.'],
        ['Only the headlight wires had too much voltage. The rest of the truck was normal.', 'The voltage was already too high where it left the regulator, before the headlights.']
      ] },
    'i-suv': { part: 'Defrost grid',
      q: 'What would the buyer have noticed on the first frosty morning?',
      yes: 'The rear window would clear slowly or in patches, because the heater lines were losing power.',
      no: [
        ['The rear window would not clear at all, because no power got to the glass.', 'Some power did get through, just not enough. The glass would have warmed a little.'],
        ['The rear wiper would slow down whenever the window heater was on, because they share a weak wire.', 'The wiper has its own switch and wire, and it swept normally.']
      ] },

    // The whole car
    'car-dead': { part: 'Terminals', was: 'had lost contact',
      q: 'Why was the whole car dead at once?',
      yes: 'All the power in the car passes through the battery clamps, and they had lost contact.',
      no: [
        ['The cold night had drained the battery until there was not even enough left for the dash lights.', 'The battery still had full power. It could not get past the clamps.'],
        ['The ignition switch had failed, so turning the key did nothing.', 'The headlights and the dome light do not run through the key, and they had no power either.']
      ] },
    'car-dim': { part: 'Supply wire',
      q: 'That wire is for the headlights, and they were off. How could it slow the starter?',
      yes: 'That wire is live even with the lights off, and it was leaking power into the car’s metal body.',
      no: [
        ['The starter was worn. It pulled so much power for itself that everything else in the car went dim.', 'The fan was still slow after the engine had started, and by then the starter is off.'],
        ['The new battery was faulty, so there was too little power from the start.', 'The old battery had the same trouble, and it tested good. Any battery gets dragged down by a leak.']
      ] },
    'car-fan': { part: 'Coolant sensor',
      q: 'The engine was hot and the fan was running. Why so slowly?',
      yes: 'The sensor said the engine was cooler than it really was, so the fan was only told to run slowly.',
      no: [
        ['The fan motor was worn and had no more speed to give.', 'Switch on the A/C and the same fan runs at full speed. The motor is fine.'],
        ['The fan relay was tired and passed only part of the power.', 'A new relay went in last summer and changed nothing. It was only being asked for a slow fan.']
      ] },
    'car-slow': { part: 'Motor cable',
      q: 'Why did the rebuilt starter not cure the slow cranking?',
      yes: 'The cable that feeds it was losing voltage, so any starter on that cable would turn slowly.',
      no: [
        ['The battery was too weak. A rebuilt starter still needs a strong battery to turn a big engine.', 'The battery passed its test, and the dash lights stayed bright while the engine cranked.'],
        ['The rebuilt starter was as worn as the one it replaced.', 'The voltage was already low when it got to the starter. The starter itself was fine.']
      ] },
    'car-power': { part: 'Main relay',
      q: 'The van had a new engine computer. Why was it still so weak?',
      yes: 'The relay also feeds the fuel pump. The pump ran weakly, so the engine got too little fuel.',
      no: [
        ['The new computer was faulty too, so it was still giving the engine the wrong orders for fuel.', 'The computer was working normally. The pump was weak because of the relay that feeds it.'],
        ['The alternator was failing, and that left the engine without enough power.', 'It was the other way around. The alternator made less because the engine was turning slowly.']
      ] },
    'car-click': { part: 'Contacts', was: 'were burned and passed no power',
      q: 'The relay clicked when the key turned. Why did the starter not move?',
      yes: 'The click is only the relay moving. Its burned contacts passed no power on to the starter.',
      no: [
        ['The battery had enough left in it for a click, but not nearly enough to turn the engine over.', 'The dash lights were as bright as ever, and a jump pack made no difference.'],
        ['The car was not fully in Park, so a safety switch was holding the starter back.', 'That switch comes before the relay. If it had been in the way, there would have been no click.']
      ] },
    'car-flutter': { part: 'Diodes', was: 'were giving rough power',
      q: 'The belt was new and the engine ran evenly. Why did the charge needle tremble?',
      yes: 'The diodes smooth out the charging current. One was failing, so the current came out in ripples.',
      no: [
        ['The new belt was slipping, so the alternator kept slowing down and speeding up.', 'The belt was turning the alternator evenly. The ripple only began at the diodes.'],
        ['The gauge on the dash was loose, and it shook along with the engine.', 'The gauge was showing the truth. The current was already uneven when it left the alternator.']
      ] },
    'car-stumble': { part: 'Pump wiring',
      q: 'That wire only feeds the fuel pump. Why did the charge needle jump too?',
      yes: 'Each gap in the power made the engine stumble, and when the engine slows, so does the alternator.',
      no: [
        ['The alternator was failing. Each dip in its power made the needle jump and the engine stumble.', 'The alternator only followed the engine. It worked well whenever the engine ran evenly.'],
        ['The crash had damaged the gauge, so it was jumping by itself.', 'The needle moved together with the engine speed. It was showing what the alternator really did.']
      ] },

    // Second opinion
    'hau-pedal': { part: 'Track two',
      q: 'Two new throttle bodies made no difference. Why not?',
      yes: 'The pedal has two sensors, and one read too low. The computer could not trust the pedal, so it held the engine back.',
      no: [
        ['Both of the new throttle bodies were faulty, so the same code came back.', 'The throttle did what the computer told it to do, and that was to open only a little.'],
        ['The pedal was not getting enough power for its sensors to work.', 'Both sensors share one supply, and the first one read normal.']
      ] },
    'hau-drain': { part: 'Seat relay',
      q: 'Everything was switched off. What drained the battery each night?',
      yes: 'The heated seat. Its relay was stuck on and kept the seat warm with the key out.',
      no: [
        ['The trunk light. Its switch was stuck, so the light stayed on after the lid was shut.', 'Pull the trunk light’s fuse and the draw stays the same. It only falls with the heated seat’s fuse out.'],
        ['Nothing. The alternator never filled the battery, so there was little in it to begin with.', 'It charged and started well. The meter showed power leaving while the car was parked.']
      ] },
    'hau-lean': { part: 'Airflow sensor',
      q: 'That sensor measures air. How did it leave the engine without enough fuel?',
      yes: 'The sensor counted less air than was going in, so the computer ordered too little fuel to match.',
      no: [
        ['Oil and dust on the sensor blocked the intake, so the engine could not get enough air on a long hill.', 'Plenty of air was getting in. The sensor was only counting it wrong.'],
        ['The sensor slowed the fuel pump down, so the fuel came in at low pressure.', 'The fuel pressure was good all the way. The injectors were told to give too little.']
      ] },
    'hau-coil': { part: 'Left coil',
      q: 'Why did two computers burn out in exactly the same spot?',
      yes: 'That spot feeds the bad coil, which pulled far more current than the computer can stand.',
      no: [
        ['The rebuilt computers were poorly made, with the same weak part in each.', 'The computer has the same part for the other coil, and that one never burned. The bad coil made the difference.'],
        ['The truck was feeding the computer too much voltage, and that spot was always the first to go.', 'The voltage going into the computer was normal. The trouble was on the way out.']
      ] },
    'hau-key': { part: 'Reader wire',
      q: 'The fuel and the spark quit together. How can one thin wire stop both?',
      yes: 'That wire tells the car it has the right key. Without it, the car holds back the fuel and the spark on purpose.',
      no: [
        ['The broken wire blew the fuse that the fuel pump and the spark both run from.', 'Their power was good. What they were missing was the go-ahead from the key.'],
        ['Both run through that wire, so neither one got any power.', 'Their power comes by another way, and it was good. This wire only carries the message from the key.']
      ] },

    // Motorcycles on the lift
    'mc-brake': { part: 'Pedal switch',
      q: 'Nobody was touching the brakes. Why was the light on?',
      yes: 'Either brake can turn the light on, and the rear pedal’s switch was stuck as if the pedal was down.',
      no: [
        ['Moving the front lever had jammed its switch, so the light could not go out.', 'No power came through the front lever’s switch. The light was fed from the pedal.'],
        ['The wire to the light had rubbed against a live wire and was getting power from there.', 'The power came in through the pedal switch. With a good switch there, the light goes out.']
      ] },
    'mc-crank': { part: 'Starter cable',
      q: 'The owner had already bought a new battery. Would it have helped?',
      yes: 'No. The cable to the starter was losing power, and a new battery would not change that.',
      no: [
        ['Yes. The old battery was so tired that it only had enough left in it to run the headlight.', 'A tired battery dims the headlight as soon as the starter pulls on it. This headlight stayed bright.'],
        ['No. The starter was worn out, and it would have dragged with any battery.', 'The power was already low when it got to the starter. The loss was in the cable.']
      ] },
    'mc-reserve': { part: 'Main pickup',
      q: 'Why did it idle well but fade at speed?',
      yes: 'The screen in the tank was clogged. It let through enough fuel to idle, but not enough to ride fast.',
      no: [
        ['The carburetor was dirty and could not pass enough fuel at speed.', 'Turn the tap to reserve and the bike pulls well through the same carburetor.'],
        ['The tank was nearly empty, and the last of the fuel ran out too slowly.', 'The tank was half full. The fuel was there, but it could not get out fast enough.']
      ] },
    'mc-charge': { part: 'Regulator',
      q: 'Why did one battery after another swell up and die?',
      yes: 'The regulator kept pushing in more charge than a battery can take, and that cooked each one.',
      no: [
        ['The bike hardly charged them, so they were worn out by running flat.', 'The volt gauge read too high, not too low. A battery that is never charged does not get hot and swell.'],
        ['The batteries were the wrong size for this bike, so each one had to work too hard and wore out.', 'They were the right size, from two different stores. The voltage was too high before it reached them.']
      ] },
    'mc-stand': { part: 'Stand switch',
      q: 'The stand was up. Why did the engine die in first gear?',
      yes: 'In gear, a switch has to tell the bike that the stand is up. It had failed, so the spark was cut.',
      no: [
        ['The ignition box was failing. It could keep the engine running in neutral, but not when the bike had to pull.', 'The engine died the moment it went into gear, before it had to pull. The box was being told to stop.'],
        ['The neutral switch was stuck, so the bike could not tell that it was in gear.', 'It ran in neutral and cut out in first, so that switch was doing its job.']
      ] },
    'mc-flicker': { part: 'Steering plug',
      q: 'Why did the lights only flicker when the bars turned?',
      yes: 'The loose plug sits where the wires bend, so each turn of the bars broke the contact for a moment.',
      no: [
        ['The light switch on the bar was dirty, and it lost contact whenever it moved.', 'The dash flickered too, and it does not run through that switch.'],
        ['The battery was weak, and it dipped when the engine slowed down for a corner.', 'The tail light runs from the same battery, and it never flickered.']
      ] },
    'bk-clutch': { part: 'Clutch plates', was: 'were slipping under load',
      q: 'The engine sped up on the climb, but the bike did not. Why?',
      yes: 'Under a hard pull the clutch plates slid over each other, so the engine ran ahead of the wheel.',
      no: [
        ['The new chain was stretching and skipping over the sprockets, so the wheel kept falling behind.', 'The drive was already slipping before it got to the chain.'],
        ['The engine was tired, and it had no more to give on a long climb with two people on board.', 'A tired engine slows down on a climb. This one sped up, because it had lost its grip on the wheel.']
      ] },
    'mc-pump': { part: 'Pump relay',
      q: 'The owner wanted a new fuel pump. Would that have cured the stalling?',
      yes: 'No. The relay kept cutting the power, so a new pump would have stopped in the same way.',
      no: [
        ['Yes. The old pump was wearing out, and it stopped whenever it got hot.', 'The power going into the pump was already cutting out. The pump stopped because it had nothing to run on.'],
        ['No. The fuel filter was clogged, and a new pump would have had to push against the same blockage.', 'The trouble started before the pump and the filter. A clogged filter also does not clear itself.']
      ] },

    // Used motorcycle checks
    'um-pedal': { part: 'Pedal switch',
      q: 'The brake light still works from the front lever. Why is that not good enough?',
      yes: 'Brake with the foot pedal alone and the light stays dark, so nobody behind gets a warning.',
      no: [
        ['With one of the two switches out, the light only comes on at half brightness, and that is hard to see.', 'Either switch lights it fully by itself. The trouble comes when only the pedal is used.'],
        ['The light would stay on after the rider let go of the pedal.', 'The pedal’s switch never turns the light on, so it cannot leave it on.']
      ] },
    'um-tail': { part: 'Plate wire',
      q: 'The bad wire goes to the plate light. Why was the tail light dim?',
      yes: 'Both lights share a switch. The plate light’s wire was touching the frame, and that robbed them both of power.',
      no: [
        ['The battery was low, so every light on the bike was weak.', 'The dash lights were normal. Only the lights on that one switch were in trouble.'],
        ['The wire to the tail light was pinched under the same bracket.', 'The tail light’s own wire was fine. Repair the other one and the tail light is bright again.']
      ] },
    'um-lead': { part: 'Brake wire',
      q: 'What would a driver behind this bike have seen?',
      yes: 'A brake light that flickers when it should stay lit. The wire to it kept losing contact.',
      no: [
        ['No brake light at all. The wire to it was broken through.', 'The light did come on with the brakes. It just would not stay steady.'],
        ['A dim brake light that is hard to see by day. The wire was losing some of the power on the way.', 'Between the flickers it was at full brightness. The power came and went. It was not low.']
      ] },
    'um-turn': { part: 'Flasher relay',
      q: 'The turn signals did blink. What was wrong with them?',
      yes: 'The signals blinked too slowly, because the relay that sets the pace was slow.',
      no: [
        ['They blinked too dimly, because the relay was holding back some of the power.', 'They were as bright as they should be. Only the pace was wrong.'],
        ['The front one blinked more slowly than the rear one, because its wire was in poor condition.', 'One relay sets the pace for both. They blinked together, and both were slow.']
      ] },
    'um-charge': { part: 'Regulator',
      q: 'The seller was on a third headlight bulb this year. Why did they not last?',
      yes: 'The regulator let the voltage run too high, so each bulb burned too bright and too hot.',
      no: [
        ['The engine shakes the bike, and the shaking broke the bulbs.', 'The headlight glared when it was switched on. Shaking does not make a lamp too bright.'],
        ['The bike was charging too little, and a headlight bulb wears out fast when it runs on low power.', 'A bulb on low power is dim, and it lasts longer. This one was much too bright.']
      ] },

    // Long way home
    'hmc-prime': { part: 'Vacuum hose',
      q: 'Why did the engine run well at idle and fade above fifty?',
      yes: 'Engine suction through a hose opens the fuel tap. With the hose split, the tap only opened enough for idling.',
      no: [
        ['Fuel was leaking out of the split hose before it got to the engine.', 'There is no fuel in that hose. It only carries the suction that opens the tap.'],
        ['The carburetors were still dirty and could not pass enough fuel at speed.', 'With the tap set to prime, the bike pulled hard through the same carburetors.']
      ] },
    'hmc-coils': { part: 'Main harness',
      q: 'The gauges looked perfect. How could the coils be low on power?',
      yes: 'The same old wiring feeds both. A small regulator hides the loss from the gauges, but not from the coils.',
      no: [
        ['The gauges have their own feed straight from the battery, so they saw full power.', 'It is the headlight that has its own feed. The gauges run from the same old wiring as the coils.'],
        ['The power to the coils was fine. The coils were worn, and they got weak when hot.', 'The power was already low before the coils. New ones would have made the same weak spark.']
      ] },
    'hmc-plates': { part: 'Clutch cable',
      q: 'Why did each new set of clutch plates burn up so soon?',
      yes: 'The cable was too tight, like a rider who never quite lets go of the lever, so the plates slipped and burned.',
      no: [
        ['The springs had gone soft and could not press the plates together anymore.', 'The springs were strong. The cable was taking away some of their force.'],
        ['The plates were a cheap brand that cannot take the heat of a long climb.', 'They were the good brand, and two sets went the same way. Something was making them slip.']
      ] },
    'hmc-phase': { part: 'Leg two',
      q: 'The last shop tested the stator and called it good. What did they miss?',
      yes: 'A stator has three windings, and they tested one. Another was weak, so the battery slowly ran down.',
      no: [
        ['The regulator. It was new, but it was holding the charge back.', 'The power was already low on one of the three wires before it got to the regulator.'],
        ['The plug under the seat. The stator was good, but power was lost in the plug.', 'That wire was just as low at the stator as at the plug, so the plug lost nothing.']
      ] },
    'hmc-whine': { part: 'Drive face',
      q: 'Why did the whine go away when the throttle was closed?',
      yes: 'Gear teeth have two sides. Pulling puts the load on the worn side, and coasting moves it to the smooth side.',
      no: [
        ['The wheel bearing was worn, and it only makes a noise when the engine pulls.', 'The bearing turns and carries the bike all the time. It would have whined while coasting too.'],
        ['The noise came from the engine, which goes quiet when the throttle is closed.', 'The engine and the gearbox ran smoothly. The roughness began at the gears in the rear wheel.']
      ] },
    'hmc-breaker': { part: 'Main breaker',
      q: 'Nobody touched anything. How did the bike switch itself back on?',
      yes: 'This breaker resets itself when it cools. It was worn, and it cut out when nothing was wrong.',
      no: [
        ['The ignition module was cutting out when it got hot and starting again once it had cooled down.', 'The headlight went out too, and it does not run through the ignition module.'],
        ['The battery was nearly flat, and it recovered a little each time the engine stopped.', 'The volt gauge reads the battery, and it never moved.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
