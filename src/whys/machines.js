/* "So what was it?" answers for the Appliance, HVAC and Engines shops and the furnace system
   (src/whys.js, docs/why-answers.md). */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;

  // ---- appliance ----
  W.add({
    'ap-micro': { part: 'Line fuse',
      q: 'The toaster on the same outlet worked. Why was the whole microwave dark?',
      yes: 'Everything in the microwave runs through that one fuse. The toaster does not.',
      no: [
        ['The outlet was weak. It had enough power for a toaster, but not enough for a microwave.', 'The outlet had normal power, and so did the end of the microwave’s cord. The power stopped at the fuse inside.'],
        ['The display had burned out, and the lamp will not come on without it.', 'The lamp does not run through the display. Both went dark because both come after the same fuse.']
      ] },
    'ap-disposal': { part: 'Overload switch',
      q: 'The motor was not burned out. Why didn’t it even hum?',
      yes: 'The heat protector had cut its power, and a motor with no power cannot even hum.',
      no: [
        ['The motor was still getting a little power, but not enough to turn or to make a sound.', 'It was getting none. The power stopped at the heat protector, just before the motor.'],
        ['The wall switch had worn out, so nothing under the sink had power.', 'The switch was fine, and the outlet under the sink had power. It got as far as the heat protector and stopped there.']
      ] },
    'ap-washer': { part: 'Lid switch',
      q: 'The washer could fill. Why couldn’t it turn the drum?',
      yes: 'The motor waits for the lid switch to say the lid is down. Filling does not.',
      no: [
        ['The timer got stuck on filling, so it never moved on and sent any power to the motor.', 'The timer did send power to the motor. The motor was still waiting to hear that the lid was down.'],
        ['The tub was so full of water that the motor could not turn it.', 'The motor was not trying and failing. It never got the go-ahead from the lid, so it never started.']
      ] },
    'ap-dryer': { part: 'Thermal fuse',
      q: 'The thermal fuse shuts the heat off for safety. Why did the drum keep turning?',
      yes: 'The drum motor has its own line from the timer. The fuse is only in the heater’s line.',
      no: [
        ['The heating element burned out, and that left more power for the drum.', 'The element was fine. The fuse had cut it off, and the motor was running on its normal power.'],
        ['A blown fuse still lets a little power by, enough for the motor but not for the heater.', 'A blown fuse stops all of it. The motor kept going because its power never goes through that fuse.']
      ] },
    'ap-oven': { part: 'Bake wire',
      q: 'Why did the cakes burn on top when it was the bottom that had stopped heating?',
      yes: 'The wire to the bottom element was broken, so all the heat came from the top one.',
      no: [
        ['The power meant for the bottom element went to the top one and made it too hot.', 'The top element got its normal power, no more. There was just no heat from below to go with it.'],
        ['The bottom element had burned out, so the oven turned the top one up to make up for it.', 'The bottom element was fine. No power could reach it through the broken wire.']
      ] },
    'ap-garage': { part: 'Extension cord',
      q: 'The whole fridge was on low voltage. Why did its display look normal?',
      yes: 'The display has a small supply that makes up for low voltage. The compressor has none.',
      no: [
        ['The display takes its power straight from the wall outlet, not through the long cord.', 'The display is part of the fridge, so its power comes through the same long cord as the rest.'],
        ['Only the compressor was on low voltage, because the relay that starts it was worn out.', 'The relay passed on all it was given. The voltage was already low at the power strip, before the fridge.']
      ] },
    'ap-defrost': { part: 'Defrost contact', was: 'no longer let power through',
      q: 'Turned back to cooling, the timer ran the compressor. How could the timer still be at fault?',
      yes: 'The timer has one contact for cooling and one for defrost. Only the defrost one had quit.',
      no: [
        ['The compressor and the heater share one contact, and it was too worn to run the heater as well.', 'They have one each. The cooling one worked, and the defrost one never closed.'],
        ['The timer was slow to change over, and the heater would have come on if we had waited.', 'The timer had already changed over, since the compressor had stopped. The defrost contact still passed no power.']
      ] },
    'ap-front': { part: 'Drain pump',
      q: 'Another shop quoted a new control board. Why wouldn’t that have fixed it?',
      yes: 'The old board was already sending power to the pump. The pump itself had burned out.',
      no: [
        ['The old board was bad as well, but the dead pump would only have burned out the new one.', 'The board was good. It ran the drum and the fill, and it sent power to the pump.'],
        ['The wires down to the pump were broken, so no board could have reached it.', 'The wires were good. Power went all the way down to the pump.']
      ] },
    'ap-nuke': { part: 'HV diode',
      q: 'The turntable was turning. Why did the food stay cold?',
      yes: 'The turntable runs on house power. The heat needs high voltage, and the dead diode blocked it.',
      no: [
        ['The magnetron had worn out. It was taking in the high voltage but making no heat with it.', 'No high voltage was reaching the magnetron. It stopped at the diode, one step before.'],
        ['The door switch was holding the heat off, as if the door were open.', 'The turntable runs through the door switch too, and it was turning. The switch was fine.']
      ] },
    'ap-dish': { part: 'Pump wire',
      q: 'The control board was new. Why was the washing still slow?',
      yes: 'The damaged pump wire was leaking power, and that pulled the voltage down for everything the board runs.',
      no: [
        ['The new board was faulty in the same way as the old one.', 'The new board was good. It only looked weak because the pump wire was dragging it down.'],
        ['The drain pump was running the whole time and taking power from the wash motor.', 'The pump was off. The power was leaking out of its wire before it ever got to the pump.']
      ] },
    'ap-high': { part: 'Neutral bar',
      q: 'Why did the new overload keep cutting out, just like the old one?',
      yes: 'It was doing its job. The loose neutral let the voltage jump too high, so it cut out.',
      no: [
        ['It was set too low, so it cut out even when the voltage was normal.', 'Its setting was right. The voltage coming into the fridge really was too high.'],
        ['The compressor was worn and pulling too much power, and that kept setting the overload off.', 'The compressor was fine. The voltage was already too high at the kitchen outlet.']
      ] },
    'ap-lock': { part: 'Door lock',
      q: 'A quick meter reading looked normal everywhere. How could the lock be at fault?',
      yes: 'It only let go for a moment at a time. A quick reading misses that, but the drum stopped every time.',
      no: [
        ['It was letting through slightly too little voltage, not enough to show on the meter.', 'The voltage was not a bit low. It was normal, then gone, then normal again.'],
        ['The lock was fine until the spin shook the motor’s wires loose.', 'The motor’s wires were good. The gaps were already there where the power leaves the lock.']
      ] }
  });

  // ---- hard-appliance ----
  W.add({
    'hap-fan': { part: 'Door switch',
      q: 'The freezer was cold and the fan motor was new. Why was the fridge warm?',
      yes: 'The stuck switch said the door was open, so the fan that blows cold air down never ran.',
      no: [
        ['The freezer was using all the cold and had none left to send down.', 'There was plenty of cold in the freezer. The fan that blows it down was never told to run.'],
        ['The new fan motor was weaker than the old one and could not push the air down the duct.', 'The motor was good, but it never got any power. The fridge thought its door was open.']
      ] },
    'hap-ice': { part: 'Fill contact',
      q: 'Why did water come out at the door but never reach the ice tray?',
      yes: 'The valve has one side for the door and one for the tray. The ice maker never sent power to open the tray side.',
      no: [
        ['The new water valve was bad on the side that feeds the tray.', 'That side of the valve never got a chance to work. The ice maker sent it no power.'],
        ['The fill tube had frozen, so the water could not get through to the tray.', 'No water had been sent to the tube at all. The valve was never told to open.']
      ] },
    'hap-coin': { part: 'Pressure switch',
      q: 'The tub was empty and the door was locked. What was the machine waiting for?',
      yes: 'For the pressure switch to say the tub was empty. The switch was dead, so the word never came.',
      no: [
        ['For the last of the water to drain. There was still some in the bottom of the tub.', 'The tub was empty. The switch that should have said so was dead.'],
        ['For the new door lock, which was not telling it that the door was locked.', 'The lock was working and had given its go-ahead. The one for the empty tub was missing.']
      ] },
    'hap-probe': { part: 'Sensor plug',
      q: 'The sensor and the board were both new, and both were good. Why did the heat keep cutting out?',
      yes: 'The plug between them made the oven look hotter than it was, so the board kept turning the heat off too soon.',
      no: [
        ['The bake element was getting too hot, and the board had to keep shutting it off.', 'The oven was too cool, not too hot. The board was being given a wrong temperature.'],
        ['The broil element was taking the power that the bake element needed.', 'Broil has its own feed and takes nothing from bake. The board itself was turning the heat off.']
      ] },
    'hap-coil': { part: 'Rear connector',
      q: 'Why did every new element go the same way?',
      yes: 'Each one was plugged into the same worn holder. Its loose grip kept breaking the power and burned the new prongs.',
      no: [
        ['The dial was sending the power in bursts, and that wore the elements out.', 'The dial was all the way up and its power was steady. The breaks started at the holder.'],
        ['They were cheap elements. A better one would have lasted.', 'Any element would have failed in that worn holder. The small burner still has the one it came with.']
      ] },
    'hap-stack': { part: 'Drum bar wire',
      q: 'Both repair tickets said it tested OK. How could the dryer still be broken?',
      yes: 'It had only been tested on the timer. That wire is only used on automatic, where the dryer feels for damp clothes.',
      no: [
        ['The dryer had not been tested on any setting. The tickets were only about the washer.', 'On the timer the dryer heated just as it should, so it would pass that test. Only automatic failed.'],
        ['The new heating element was weak, and only worked some of the time.', 'The element was good and heated every time on the timer. On automatic, nothing told it to come on.']
      ] }
  });

  // ---- hvac ----
  W.add({
    'hv-float': { part: 'Float switch',
      q: 'The blower was running. Why did the unit outside stay silent?',
      yes: 'The float switch only stops the call for cooling. The blower’s call uses another wire.',
      no: [
        ['The control power was weak. There was enough for the blower but not for the unit outside.', 'The control power was normal. The call for cooling got as far as the float switch and stopped there.'],
        ['The condenser had worn out, so it ignored the call for cooling when it came.', 'The call never got to the condenser. It stopped at the switch in the drain pan.']
      ] },
    'hv-contactor': { part: 'Contactor',
      q: 'Why did turning the thermostat off not stop the outdoor unit?',
      yes: 'The thermostat did stop asking for cooling, but the contactor was stuck on and could not let go.',
      no: [
        ['The switch on the thermostat was worn, so it kept asking for cooling even when it was set to off.', 'Nothing was coming out of the thermostat. The unit was running without being asked.'],
        ['The delay board holds on to the last call, so the unit keeps running for a few minutes.', 'It had been running day and night, and the delay board was sending nothing out.']
      ] },
    'hv-door': { part: 'Door switch',
      q: 'The screen was blank. Why would a new thermostat have been blank too?',
      yes: 'The screen runs on power from the furnace, and the door switch had shut the furnace off.',
      no: [
        ['The furnace breaker had tripped, so there was no power for any thermostat.', 'The closet light is on the same breaker, and it was working.'],
        ['The cable to the hallway was broken, and a new thermostat would have used the same cable.', 'The cable was good. It had nothing to carry, because the furnace itself had no power.']
      ] },
    'hv-cap': { part: 'Run capacitor',
      q: 'The compressor had power and was humming. Why wouldn’t it turn?',
      yes: 'A compressor also needs a push from its capacitor to turn, and it was getting none.',
      no: [
        ['Its motor had burned out, like the one next door, and all it could do now was hum.', 'The motor was good. It was missing the push from its capacitor, and it cannot turn without that.'],
        ['The fan was using most of the power and leaving too little for the compressor.', 'The compressor’s own wire had full power. What it did not have was the push from the capacitor.']
      ] },
    'hv-pressure': { part: 'Pressure switch',
      q: 'The small fan started every time. Why did the furnace never try to light?',
      yes: 'The board waits for the pressure switch to say the exhaust is being pulled out. It never heard that.',
      no: [
        ['The igniter had burned out for a third time, so it could not light the gas when the board told it to.', 'The board never told it to. The igniter had no power, because the pressure switch had not closed.'],
        ['The fan was too weak to pull the exhaust out, so the pressure switch was right to stop the furnace.', 'The fan pulled well, and the pull got through the hose to the switch. The switch still did not close.']
      ] },
    'hv-booster': { part: 'Cooling coil',
      q: 'The bedroom vent blew fine. How could the air be blocked for the whole house?',
      yes: 'The bedroom duct has a fan of its own that made up for the lost air. The living room has none.',
      no: [
        ['The bedroom duct splits off before the cooling coil, so its air never had to go through the clog.', 'Both ducts split off after the coil. The bedroom only felt fine because of its extra fan.'],
        ['The bedroom is nearer the furnace, so it gets its air first and the living room gets what is left.', 'The air was already weak in the main duct, before the two rooms split off. The extra fan hid it in the bedroom.']
      ] },
    'hv-lineset': { part: 'Filter drier',
      q: 'The outdoor unit was doing its job. Why was the air never really cold?',
      yes: 'The clogged drier held back the refrigerant, so too little of it got to the coil indoors.',
      no: [
        ['The line through the attic was bent when the unit was moved, and that held the refrigerant back.', 'The line was clear. The gauges read normal all the way to the drier, and dropped right after it.'],
        ['Refrigerant leaked out when the unit was moved, and there was too little left to cool the air.', 'A leak would pull the readings down everywhere. They were normal all the way to the drier.']
      ] },
    'hv-zone': { part: 'Upper damper',
      q: 'The upstairs thermostat was calling for heat. Why did no air come out?',
      yes: 'The warm air got as far as the damper in the upstairs duct, but the damper stayed shut.',
      no: [
        ['The zone panel never passed the call on, so nothing ever told the damper upstairs to open.', 'The panel did its part. The damper’s motor had power, and the damper still stayed shut.'],
        ['The downstairs was taking all the warm air, and there was none left for upstairs.', 'There was plenty of warm air in the upstairs duct. It was blocked at the damper.']
      ] },
    'hv-chafe': { part: 'Humidifier wire',
      q: 'The humidifier was off. How could its wire make the wall display faint?',
      yes: 'The wire is live even with the humidifier off. It was leaking power that the screen needed.',
      no: [
        ['The humidifier was not fully off, and it was still using some of the power.', 'It was off. The power was leaking out of the wire before it got to the humidifier’s switch.'],
        ['The transformer was worn out and could no longer run the burners and the screen together.', 'The transformer was fine. It was only weak because the bad wire was draining it.']
      ] },
    'hv-motor': { part: 'Fan capacitor',
      q: 'The fan motor was new in May. Why did it run slow, like the old one?',
      yes: 'The motor needs a boost from its capacitor to reach full speed, and the weak old one was still in there.',
      no: [
        ['The new motor came with the same fault as the one before it, and needs to go back.', 'The motor was good. Without enough boost from the capacitor, any motor would run slow there.'],
        ['The whole outdoor unit was low on power, so everything in it was running slow.', 'The compressor is in the same unit and ran normally. Only the fan was slow.']
      ] },
    'hv-heatpump': { part: 'Outdoor coil',
      q: 'Why did emergency heat make warm air when normal heat could not?',
      yes: 'Emergency heat is made indoors. Normal heat comes in through the outdoor coil, and that was clogged.',
      no: [
        ['Emergency heat runs the blower faster, so more of the warm air gets to the rooms.', 'The blower does the same work either way. What changes is where the heat comes from.'],
        ['The pipes from the outdoor unit were leaking, so the heat was lost on its way indoors.', 'The pipes were good. The heat was already low when it left the outdoor coil, before the pipes.']
      ] },
    'hv-flame': { part: 'Flame rod',
      q: 'The burners lit every time. Why did they keep going out again?',
      yes: 'The rod tells the board there is a flame. When the rod went quiet, the board shut off the gas.',
      no: [
        ['The new gas valve kept sticking shut, and that starved the burners a few seconds after they had lit.', 'The gas valve and the burners were steady. The first gaps showed at the rod, which comes after them.'],
        ['The furnace was getting too hot, and its two heat safeties kept shutting the burners off.', 'Both heat safeties stayed closed the whole time. The gaps only started at the rod.']
      ] }
  });

  // ---- hard-hvac ----
  W.add({
    'hhv-zones': { part: 'Bed end-switch',
      q: 'Why was the bedroom warm in the evening and cold at night?',
      yes: 'The bedroom could not start the boiler. It only got heat when the den asked for some.',
      no: [
        ['The bedroom thermostat was turning itself down every night and back up again the next day.', 'It was asking for heat all night. The boiler never got the message.'],
        ['The bedroom valve was closing at night, so the hot water could not get in.', 'The valve was open. There was no hot water to let in, because the boiler was not running.']
      ] },
    'hhv-brooder': { part: 'Tank regulator',
      q: 'The house is on the same tank. Why did only the barn feel it?',
      yes: 'The house has a second regulator that made up for the weak gas. The brooders have none.',
      no: [
        ['The shutoff on the barn wall was partly closed, so the brooders were getting less gas than the house.', 'The shutoff was open all the way. The gas was already weak in the line under the yard.'],
        ['The house is nearer the tank, so the stove and the furnace got to the gas first.', 'The tank is right behind the barn. The house did well only because of its second regulator.']
      ] },
    'hhv-floor': { part: 'Mixing valve',
      q: 'The office is on the same boiler and stayed even. Why did the floors swing?',
      yes: 'Only the floors get their water through the mixing valve, and it kept turning too far each way.',
      no: [
        ['The old boiler was cutting in and out, and a floor shows that much sooner than a wall heater does.', 'The hot water going into the valve was steady. The swing started where it came out.'],
        ['The studio and the lobby were taking turns, each one using up the hot water in its turn.', 'Both floors went hot and cold together. The same water goes to both.']
      ] },
    'hhv-defrost': { part: 'Coil switch',
      q: 'Touching the test pins melted the ice. Why did the unit never do that by itself?',
      yes: 'By itself it waits for the coil switch to say the coil is freezing, and the switch never said so.',
      no: [
        ['The timer had not counted enough running time yet, so it was still too early for it to melt the ice.', 'The timer had counted enough. The board was still waiting for the coil switch.'],
        ['The board had everything it needed to start the melt, but it was not acting on it.', 'It had only one of the two things it needs. The coil switch never told it the coil was cold.']
      ] },
    'hhv-limit': { part: 'Valve regulator',
      q: 'This was the second limit switch. Why did it keep cutting the heat?',
      yes: 'Too much gas made the fire too big. The furnace really was too hot, and the switch did its job.',
      no: [
        ['The second switch was as bad as the first one, and it cut out before the furnace was really hot.', 'The switch was good. The furnace was over its limit, because too much gas was burning.'],
        ['Too little air was moving through the furnace, so the heat built up inside it.', 'The air was fine, with a new filter and a good pull at the grille. The fire was too big.']
      ] },
    'hhv-lag': { part: 'Second burner',
      q: 'The radiators were hot and nobody had complained. How could a boiler be in trouble?',
      yes: 'On an ordinary day one boiler can heat the whole building, so the good one was hiding the weak one.',
      no: [
        ['The second boiler was fine by itself, and only went weak when both of them ran together.', 'It was the other way around. It was weak by itself, and with both running nobody could tell.'],
        ['The lead boiler was taking most of the gas and leaving too little for the second one.', 'With the lead boiler off, the second one had full gas to itself and still made a weak fire.']
      ] }
  });

  // ---- furnace (the whole furnace) ----
  W.add({
    'fz-filter': { part: 'Air filter',
      q: 'The flame was normal and the blower was turning. Why was there so little air?',
      yes: 'All the air the blower moves has to come through the filter first, and the dust was holding it back.',
      no: [
        ['The blower was wearing out and turning too slowly to push the air up to the rooms.', 'The blower was running as it should. It can only move the air that the filter lets through.'],
        ['The fire was too weak to push the warm air out to the rooms.', 'The flame was normal, and the blower moves the air, not the fire.']
      ] },
    'fz-call': { part: 'Heat wire',
      q: 'The furnace light and the wall display were both lit. Why did nothing start?',
      yes: 'The furnace waits for the call for heat, and the wire that brings it was broken.',
      no: [
        ['The thermostat had enough power for its screen, but it never called for heat.', 'It did call. The call left the thermostat and was lost in the wire on the way down.'],
        ['The call for heat reached the furnace, but the control board did nothing about it.', 'No call was reaching the furnace. It did not know that anyone had turned the heat up.']
      ] },
    'fz-gas': { part: 'Gas shutoff',
      q: 'The stove burned normally. How could the furnace be low on gas?',
      yes: 'Each has its own pipe from the meter, and only the furnace’s pipe has the half-closed valve.',
      no: [
        ['The new meter was giving too little gas, but a stove uses so little that it did not show.', 'The gas was normal as it left the meter. It only dropped at the furnace’s own hand valve.'],
        ['The stove was taking most of the gas and leaving too little for the furnace.', 'There was enough for both. The furnace’s hand valve was holding its share back.']
      ] },
    'fz-inducer': { part: 'Inducer motor',
      q: 'There was a click when the heat came on. Why did nothing come after it?',
      yes: 'The click was the small exhaust fan being told to start. It never turned, and the furnace will not light without it.',
      no: [
        ['The control board locked up right after the click, so it never got on to the next step.', 'The board was working. It was waiting for the small fan to start pulling the exhaust out.'],
        ['The click was the gas turning on, but the igniter was not hot enough to light it.', 'The gas was never turned on. The furnace does that only once the small fan is running.']
      ] },
    'fz-cap': { part: 'Run capacitor',
      q: 'The burners were lit. Why did no warm air get to the rooms?',
      yes: 'The blower motor needs a push from its capacitor to turn. Without it, the heat stayed in the cabinet.',
      no: [
        ['The blower motor had burned out, so it could not turn even though it had power.', 'The motor was good. It had its power from the board, but no push from the capacitor.'],
        ['The air filter was so full of dust that no air could get through to the blower.', 'The filter was letting plenty of air in. There was nothing turning to move it.']
      ] },
    'fz-gasrelay': { part: 'Gas relay',
      q: 'Everyone blamed the gas valve. Why did it stay shut?',
      yes: 'It opens only when the control board sends it power, and the relay that does that was dead.',
      no: [
        ['The valve was stuck, so it stayed shut even when the board sent it power.', 'The board never sent it any. The wire to the valve was dead.'],
        ['No gas was getting as far as the valve, so it had nothing to let through.', 'There was gas at the valve. It was missing the power that opens it.']
      ] }
  });

  // ---- furnaceparts (one section at a time) ----
  W.add({
    'fp-power': { part: 'Transformer',
      q: 'The cabinet light was on. Why was the thermostat blank?',
      yes: 'The light runs on house power. The thermostat needs the low voltage that the transformer makes.',
      no: [
        ['The small fuse on the board had blown again and cut off the low voltage.', 'The fuse was good. There was no low voltage for it to pass on.'],
        ['The blower door was not shut tight, so its switch had cut the power off.', 'The door switch was passing power. House power got all the way to the transformer.']
      ] },
    'fp-igniter': { part: 'Igniter',
      q: 'The gauge showed plenty of gas. Why was there no flame?',
      yes: 'Gas needs something hot to light it. The igniter had power, but it never glowed.',
      no: [
        ['The flame sensor was dirty, so it shut the gas off before the flame could settle.', 'The gas was still on. There had been no flame at all for the sensor to check.'],
        ['The board was not sending the igniter any power, so it had no way to heat up.', 'The igniter was getting its power from the board. It took the power and did not glow.']
      ] },
    'fp-safety': { part: 'Pressure hose',
      q: 'You could feel the draft at the flue. Why would the furnace not light?',
      yes: 'The safety switch feels the draft through the hose. With the hose blocked, it felt nothing.',
      no: [
        ['The small fan was pulling too weakly for the pressure switch to notice.', 'The fan was pulling well, as you could feel at the flue. The pull was lost in the hose.'],
        ['The furnace had been too hot, and the high limit was still holding it off.', 'The high limit was fine. The trouble came before it, at the hose to the pressure switch.']
      ] },
    'fp-fan': { part: 'Fan relay',
      q: 'It was the blower that would not start. Why did the burners shut off?',
      yes: 'With no air moving, the furnace got too hot, and a safety switch shut the burners off.',
      no: [
        ['The burners run from the same relay as the blower, so they lost their power too.', 'That relay only runs the blower. The burners had no trouble lighting without it.'],
        ['The blower motor had burned out, and that cut off the power to the rest of the furnace as well.', 'The motor was good, but the relay gave it no power. The burners were shut off by the heat.']
      ] },
    'fp-valve': { part: 'Gas valve',
      q: 'The board light was on and the igniter glowed. What was missing?',
      yes: 'The gas. It got as far as the valve, and the valve did not let it through to the burners.',
      no: [
        ['The power to open the gas valve. The board was lit, but it was sending the valve nothing.', 'The valve was getting its power from the board. It stayed shut anyway.'],
        ['Enough heat to light the gas. The old igniter was glowing too weakly.', 'The igniter glowed as it should. There was no gas at the burners for it to light.']
      ] }
  });

  // ---- engines ----
  W.add({
    'eg-outlets': { part: 'Main breaker',
      q: 'The volt gauge read normal. Why were the outlets dead?',
      yes: 'The gauge reads the power before it gets to the breaker. The outlets come after the breaker.',
      no: [
        ['The gauge was stuck. The alternator had stopped making power, but the needle had never moved.', 'The gauge was right. There was normal power all the way to the breaker.'],
        ['The wires behind the panel had come loose, so no power could get to the outlets.', 'The wires were good. The power had already stopped at the breaker.']
      ] },
    'eg-rider': { part: 'Brake switch',
      q: 'Why would a new battery not have started it?',
      yes: 'The old one was good. The brake switch was not letting the start signal through.',
      no: [
        ['The battery was flat, but the starter had worn out too, sitting in the shed all winter.', 'The battery could light the headlights, so it was not flat. The starter was good, but nothing reached it.'],
        ['The key switch was worn, so no battery could get its power past it.', 'The headlights run through the key switch too, and they came on.']
      ] },
    'eg-trimmer': { part: 'Stop switch',
      q: 'The primer bulb filled every time. Why would the engine not even pop?',
      yes: 'There was fuel but no spark. The stop switch cut the spark off even when set to run.',
      no: [
        ['The carburetor was filling with fuel but not letting any of it through to the engine.', 'Fuel was coming through the carburetor. It was the spark that never arrived.'],
        ['The coil was worn out and could not make a spark strong enough to start it.', 'The coil was making a strong spark. It was lost at the stop switch, on the way to the plug.']
      ] },
    'eg-twin': { part: 'Right coil',
      q: 'It is one engine. Why did the left side run while the right side stayed cold?',
      yes: 'Each side has its own coil to make its spark, and only the right one was dead.',
      no: [
        ['The carburetor was giving the left side most of the fuel and the right side hardly any.', 'Both sides were getting the same fuel. The right side had no spark to light it.'],
        ['The right plug was worn out, so it could not use the spark it was given.', 'The plug was not given any. The coil that feeds it was making nothing.']
      ] },
    'eg-dc': { part: 'Governor',
      q: 'The work light was bright. Why was the battery charger so weak?',
      yes: 'The engine was turning too slowly. The 120 volt side makes up for that by itself, and the 12 volt side cannot.',
      no: [
        ['The 12 volt outlet was worn and was losing some of the voltage before it got to the charger.', 'The outlet passed on all it was given. The voltage was already low before it.'],
        ['The work light was using most of the power, so there was not enough left for the charger.', 'The light was using its normal share. The trouble began at the engine, which was turning too slowly.']
      ] },
    'eg-snow': { part: 'Cap vent',
      q: 'The tank was full of fresh gas. Why was the engine starved of fuel?',
      yes: 'Fuel can only run out of a tank if air gets in to replace it, and the vent let in too little.',
      no: [
        ['The carburetor was gummed up, so only a little fuel could get through it.', 'The carburetor passed on all it was given. Too little fuel was coming out of the tank.'],
        ['The fuel valve under the tank was only open part way.', 'The valve was open all the way. The flow was already thin before it got there.']
      ] },
    'eg-saw': { part: 'Spark plug',
      q: 'There was fuel, and the coil was making a spark. Why would it not start?',
      yes: 'All that pulling had soaked the plug with fuel, and the spark cannot jump the gap on a wet plug.',
      no: [
        ['The coil was making a spark, but one too weak to light the fuel, the same as on the neighbor’s saw.', 'The coil’s spark was strong, and still strong at the end of the plug wire. It was lost at the plug.'],
        ['The fuel had gone stale, and stale fuel will not catch even with a good spark.', 'The fuel was fresh, and there was no good spark. It was lost at the plug.']
      ] },
    'eg-mower': { part: 'Main jet',
      q: 'It had a new spark plug. Why did the mower still not start?',
      yes: 'There was a spark but no fuel. Gum from last year’s gas had closed the tiny hole the fuel goes through.',
      no: [
        ['The new plug was a dud, so there was no spark to light the fuel.', 'The new plug was working. No fuel was getting through for it to light.'],
        ['The old gas had blocked the fuel line, so the carburetor was empty.', 'The line was clear, and the carburetor’s bowl was full. The fuel could not get out of it through the jet.']
      ] },
    'eg-blower': { part: 'Fuel line',
      q: 'It idled fine. Why did it bog at full throttle?',
      yes: 'The hose let only a little fuel through. That is enough to idle, but not to work.',
      no: [
        ['The carburetor was worn, and could not let enough fuel through at full throttle.', 'The carburetor passed on all it was given. Too little fuel was getting to it.'],
        ['The filter in the tank was clogged with dirt, and it was holding the fuel back.', 'The filter was letting a full flow through. The fuel was held back in the hose after it.']
      ] },
    'eg-cords': { part: 'Saw cord',
      q: 'The saw was switched off. How could its cord dim the lights?',
      yes: 'A cord is live as soon as it is plugged in. This one was leaking power and dragging the whole strip down.',
      no: [
        ['The saw was still using a little power, even with its switch turned off.', 'The saw was getting nothing. The power was leaking out of its cord before the switch.'],
        ['The long cord reel was losing the voltage, and the saw cord made it longer still.', 'The voltage was normal at the far end of the reel. It only dropped at the strip.']
      ] },
    'eg-float': { part: 'Float needle', was: 'was letting in too much fuel',
      q: 'Why did every new plug come out black?',
      yes: 'The needle was letting in more fuel than the engine could burn, and the rest turned to soot.',
      no: [
        ['The spark was too weak to burn all of the fuel properly, and what was left over made the soot.', 'The spark was strong right up to the plug. There was too much fuel for it to burn.'],
        ['The gas was old and dirty, and it left soot on the plugs when it burned.', 'The gas was fresh. There was too much of it, not something wrong with it.']
      ] },
    'eg-surge': { part: 'Main jet', was: 'was letting fuel through in bursts',
      q: 'Why would draining the tank not have cured it?',
      yes: 'The old gas had already left gum in the jet, and that made the fuel come in fits and starts.',
      no: [
        ['There was gum in the fuel line too, and draining does not clean that out.', 'The fuel ran steadily down the line and into the bowl. It only broke up at the jet.'],
        ['It was never the fuel. The spark was cutting in and out, so the engine sped up and slowed down.', 'The spark was steady. It was the fuel that came and went, as it passed through the jet.']
      ] }
  });

  // ---- hard-engines ----
  W.add({
    'hen-crank': { part: 'Ground strap',
      q: 'The battery was new and the headlights were bright. Why was the starter so slow?',
      yes: 'The current also has to get back to the battery, and it could barely get through the strap.',
      no: [
        ['The starter was worn out and could not use the power it was getting.', 'The starter was good. Full power was coming in, but it had a poor way back to the battery.'],
        ['The bright headlights were using power that the starter needed.', 'The headlights use very little, and the battery had plenty for both.']
      ] },
    'hen-boat': { part: 'Siphon valve',
      q: 'The primer bulb and the fuel pump were new. Why was the engine still not getting enough gas?',
      yes: 'The valve where the hose leaves the main tank was only opening part way, and all the gas has to go through it.',
      no: [
        ['The tank’s air vent was plugged, so the gas could not run out of the tank.', 'The vent was letting air in as it should. The gas was held back at the valve after it.'],
        ['The engine was worn inside, so it could not use all the gas it was given.', 'On the portable tank the same engine ran hard. It was only starved on the main tank.']
      ] },
    'hen-chip': { part: 'Shutoff wire',
      q: 'The carburetor had been rebuilt twice. Why did no gas come out of it?',
      yes: 'Inside it is an electric valve that needs power to open. The wire to it was broken, so it stayed shut.',
      no: [
        ['Dirt was left in the jet both times, and it was blocking the gas.', 'The jet was new and clean. The gas was stopped just before it, at the electric valve.'],
        ['The key was not sending any power down to the engine.', 'The hour meter runs from the same key, and it was on. Only the wire to the carburetor was broken.']
      ] },
    'hen-gen': { part: 'Rotor winding',
      q: 'Why did every new voltage regulator burn out?',
      yes: 'It has to feed the rotor winding, and the damaged winding was drawing more current than any voltage regulator can give.',
      no: [
        ['The engine was running too fast and feeding the voltage regulator more voltage than it could stand.', 'The engine was at its normal speed, and the voltage going into the voltage regulator was normal.'],
        ['They were cheap copies. A voltage regulator from the maker would have lasted.', 'Any voltage regulator would have burned out there. The damage was in the winding it has to feed.']
      ] },
    'hen-wash': { part: 'Suction hose',
      q: 'The floor under the hose was dry. How could the hose be the trouble?',
      yes: 'The pump sucks water through it, so a gap lets air in, not water out. The bubbles made the spray jump.',
      no: [
        ['The hose was squashed flat, so the pump was not getting enough water.', 'The pump was getting enough water. The trouble was the air mixed in with it.'],
        ['The hose was fine, and the new pump was pushing the water out in bursts.', 'The pump was good. The water was already broken up when it got there.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
