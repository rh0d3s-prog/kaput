/* "So what was it?" answers for aviation, electronics, and computers (src/whys.js, docs/why-answers.md): the sets flight,
   annual, hard-aviation, phone, tradein, hard-electronics, pc, homenet and hard-computers. */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;

  // Flight line.
  W.add({
    'p-fuel': { part: 'Left sender',
      q: 'Both tanks were filled last night. Why did the left gauge show barely a quarter?',
      yes: 'The float in the left tank reported too little fuel, and the gauge shows what the float reports.',
      no: [
        ['Some fuel had leaked out of the left tank overnight, so the gauge was telling the truth.', 'The left tank was still full. Only the report about it was wrong.'],
        ['The left gauge was getting less power than the right one, so its needle could not rise all the way.', 'Both gauges run from the same power, and the right one showed full. The wrong number came from inside the tank.']
      ] },
    'p-alt': { part: 'Rectifier', was: 'was failing',
      q: 'The alternator was charging at a normal level. Why would the needle not sit still?',
      yes: 'The rectifier smooths the alternator’s power. It was failing, and the rough power shook the needle.',
      no: [
        ['The ammeter was wearing out, and its needle had come loose.', 'The power was already rough before it got to the ammeter. The needle was showing something real.'],
        ['The battery was nearly flat, and the work of charging it kept pulling the needle up and down.', 'The battery was normal and steady. It joins the circuit further along than the ammeter.']
      ] },
    'p-dusk': { part: 'Pitot wire',
      q: 'The heater that keeps ice out of the airspeed tube kept cutting out. Why had nobody noticed?',
      yes: 'It was switched off, and a heater that is off looks the same with a good wire or a bad one.',
      no: [
        ['The volts gauge was stuck, or it would have shown the bad wire.', 'The gauge worked. It only shows the main power, not what happens in each circuit after a switch.'],
        ['It only cut out in the air, where the tube gets cold, so there was nothing to find on the ground.', 'It cut out right there on the ground, as soon as somebody switched it on.']
      ] },
    'p-cold': { part: 'Right nav wire',
      q: 'The volts gauge read normal. How could the green light on the right wingtip be dead?',
      yes: 'The gauge shows the power at the start. The break was further on, in the wire to that light.',
      no: [
        ['The switch for the wingtip lights had failed, so no power was getting to the right side of the aircraft.', 'The same switch runs the red light on the left wingtip, and that one lit.'],
        ['The heater for the airspeed tube was using the power the light needed.', 'The heater has its own switch, and there was plenty of power for both. None of it could cross the broken wire.']
      ] },
    'p-radio': { part: 'Avionics master',
      q: 'How could one worn switch make the radio drop out for a second and then come back?',
      yes: 'All of the radio’s power goes through that switch. Its worn contacts let go for a moment and then touched again.',
      no: [
        ['The switch let through too little power, and the radio gave up whenever it was busy.', 'The power was at its normal level. It was not weak. It kept stopping and starting.'],
        ['The whole aircraft lost power for a moment, and the radio was the first thing to show it.', 'The volts gauge stayed steady the whole time. Only the radio’s own circuit had gaps.']
      ] },
    'p-strobe': { part: 'Strobe timer',
      q: 'The beacon did flash when it was switched on. Why was that not good enough?',
      yes: 'Its timer had slowed down, so the flashes came too far apart to meet the rules or to catch another pilot’s eye.',
      no: [
        ['Each flash was too faint to be seen from far away.', 'Each flash was at full strength. There were too few of them in a minute.'],
        ['Its wire was loose, so it skipped some of the flashes.', 'None were skipped. They came at an even pace, but the timer set that pace too slow.']
      ] }
  });

  // Hangar annual.
  W.add({
    'an-flaps': { part: 'Flap wire',
      q: 'The flap switch and the flap motor were both good. Why did the flaps not move?',
      yes: 'The wire between the two was broken, so the switch could not send any power to the motor.',
      no: [
        ['The flaps had jammed in place, and the motor was straining but was not strong enough to move them.', 'The motor never tried. No power was getting to it.'],
        ['The fuel pump and the landing light were using the power the motor needed.', 'Each of those has its own switch, and there was plenty of power. It stopped at the broken wire.']
      ] },
    'an-pump': { part: 'Pump wire',
      q: 'The fuel pump was running. Why was the fuel pressure low?',
      yes: 'A corroded joint in the pump’s wire used up some of the voltage, so the pump turned slowly and pushed less fuel.',
      no: [
        ['The pump was worn inside, and a worn pump pushes less fuel.', 'The pump was good. The voltage was already low before it got there.'],
        ['The pump switch was worn and only let through part of the power.', 'The power was at full strength leaving the switch. It dropped in the wire behind the panel.']
      ] },
    'an-twin': { part: 'Right wire',
      q: 'The volts gauge looked normal with both engines running. What did it not show?',
      yes: 'The left side was doing all the work, because the right side was losing its power in a bad wire.',
      no: [
        ['Both sides were weak, but with both engines running the two added up to a reading that looked normal.', 'The left side was normal by itself. The two do not add up. The stronger one takes over.'],
        ['The right alternator was worn out and hardly made any power.', 'The right alternator and its regulator were normal. The power was lost in the wire after them.']
      ] },
    'an-cabin': { part: 'Fan wire', was: 'had rubbed bare and touched metal',
      q: 'The fan was switched off. How could its wire make the reading light dim?',
      yes: 'Both wires share one breaker and have power even when switched off. The bare fan wire touched metal and pulled the light’s power down too.',
      no: [
        ['The wire to the reading light was bad as well.', 'The light’s own wire was good. The power was already low where the two wires start.'],
        ['The fan was still turning slowly and using some of the light’s power.', 'The fan got no power at all, on or off. The power was escaping where its wire touched the metal.']
      ] },
    'an-gear': { part: 'Throttle switch',
      q: 'The horn warns a pilot who is landing with the wheels up. Why did it sound at other times?',
      yes: 'The stuck switch kept saying the throttle was pulled back, so raising the wheels was enough to set it off.',
      no: [
        ['The switch on the landing gear had failed. It said the wheels were up even when they were really down.', 'That switch was good. With the wheels down, the horn stayed quiet.'],
        ['The horn’s relay was stuck, so it sounded whatever the switches said.', 'With the wheels down the relay kept the horn quiet. It did what the two switches told it.']
      ] }
  });

  // Grounded.
  W.add({
    'hav-hotmag': { part: 'Right P-lead',
      q: 'A broken wire usually stops an engine. Why did this one keep it running?',
      yes: 'This wire turns off the magneto, the part that makes the spark. Without it, the right one kept firing.',
      no: [
        ['Battery power was leaking out of the broken wire and feeding the spark, even with the key turned off.', 'A magneto needs no battery. It makes its own spark for as long as the engine turns.'],
        ['The key switch was worn and never really turned to off.', 'Both contacts in the switch closed as they should, and the left magneto did stop. The right one’s wire was broken.']
      ] },
    'hav-dropout': { part: 'Avionics feed',
      q: 'Why did tapping the relay bring the radio and the map screen back?',
      yes: 'The tap also shook the loose power wire that feeds the relay, and for a while the wire made contact again.',
      no: [
        ['The contacts inside the relay were sticking, and the tap freed them.', 'The relay was new and good. The power was already cutting out before it got there.'],
        ['The radio and the map screen each had a loose plug, and the tap moved both.', 'They always cut out at the same moment, so it had to be something they share.']
      ] },
    'hav-pitot': { part: 'Current sensor', was: 'had died',
      q: 'The heater was hot. Why did the light say that it had no power?',
      yes: 'The light only goes by a small sensor on the heater’s wire, and that sensor had died.',
      no: [
        ['The heater was warm but weak, and the light comes on as soon as the power drops below normal.', 'The heater had full power. The light was on because its sensor had gone silent.'],
        ['The button that tests the light was stuck down.', 'Nobody was pressing it, and no power came through it. The light takes a silent sensor to mean no power.']
      ] },
    'hav-surge': { part: 'Left vent',
      q: 'Why could nobody make it happen on the ground?',
      yes: 'They opened the fuel cap to check the tank, and that let in the air the blocked vent was keeping out.',
      no: [
        ['The engine’s fuel pump gets weak when it is hot, and on the ground it had cooled down.', 'On the right tank the flow came back, and both tanks use the same pump. The pump was good.'],
        ['The tank had run low in the air, and each time somebody filled it up again before the engine was tested.', 'The tank was still half full. The fuel slowed down because hardly any air was coming in to replace it.']
      ] },
    'hav-overvolt': { part: 'Guard relay', was: 'was opening too soon',
      q: 'The guard relay cuts off power that is too strong. Why did it keep cutting off?',
      yes: 'It had aged, and its limit had slipped so low that it was cutting off normal power.',
      no: [
        ['The new regulator was set wrong and sent out too much.', 'The power going into the guard relay was normal and steady. The regulator was doing its job.'],
        ['A loose wire ahead of the guard relay kept breaking the power, and the relay opened each time that happened.', 'The power was steady all the way to the guard relay. The gaps only started after it.']
      ] },
    'hav-standby': { part: 'Standby wire',
      q: 'The flight display was perfect in every test. How could its backup power be bad?',
      yes: 'The display takes the stronger power, so the weak backup was never used while the main power was on.',
      no: [
        ['The standby battery had gone flat over the years, because nobody remembered to charge it or replace it.', 'The standby battery was charged and good. Its power was being lost in the wire on the way to the display.'],
        ['The main power was a little low, and the backup was quietly making up for it.', 'The main power was normal. The two never mix. The display takes only the stronger one.']
      ] }
  });

  // At the repair counter.
  W.add({
    'ph-water': { part: 'Mesh contact',
      q: 'Why would a new earpiece have sounded just as faint?',
      yes: 'The sound gets to the earpiece through a small spring contact. That was crusted over, and a new earpiece would sit on it too.',
      no: [
        ['The phone’s amplifier was weak, so any earpiece would be quiet.', 'The same amplifier drives the loudspeaker, and that was loud and clear.'],
        ['Water had damaged the battery, and there was too little power for the earpiece.', 'The battery was good. The screen and the loudspeaker run from it, and both were fine.']
      ] },
    'ph-hot': { part: 'Vibration chip',
      q: 'Vibrate was turned off. How could the vibration chip dim the screen and warm the phone?',
      yes: 'Turning off vibrate does not cut the chip’s power. It had failed and was drawing far too much.',
      no: [
        ['The battery was worn out and could no longer keep the screen, the speaker and the chip going at once.', 'The battery was good. A new one would have gone flat as well, because the chip was draining it.'],
        ['The phone was still vibrating all day, too gently to feel, and that used up the power.', 'The vibration motor never moved, even with vibrate turned on. The chip was turning the power into heat.']
      ] },
    'ph-screen': { part: 'Display flex', was: 'had lost its connection',
      q: 'The phone still rang and buzzed. Why was the screen completely black?',
      yes: 'The screen gets its power through its own flat cable, and the fall broke that connection.',
      no: [
        ['The fall had broken the screen on the inside, which can happen without any crack in the glass.', 'The screen was good. It stayed black because nothing was getting to it through the cable.'],
        ['The battery was damaged, and there was only enough power for the sound.', 'The battery was normal, and so was the power at the start of the screen’s cable.']
      ] },
    'ph-battery': { part: 'Cell',
      q: 'The phone said that a third of the charge was left. Why did it shut off?',
      yes: 'A worn battery cannot hold its voltage when the phone works hard. It dipped too low for a moment, and the phone turned off.',
      no: [
        ['The ribbon to the vibration motor was loose and kept cutting the phone off.', 'That ribbon only feeds the motor, and it was fine. The buzz was weak because the battery was.'],
        ['The chip that feeds the screen was failing and shut the phone down by mistake.', 'That chip kept the screen and the speaker steady all along. The weak part was the battery behind it.']
      ] },
    'ph-flash': { part: 'Flash signal',
      q: 'The flashlight and the flash are the same light. Why did only the flash stop working?',
      yes: 'For a photo, the camera has to tell the light when to fire, and the line for that was broken.',
      no: [
        ['The light was worn. It could still glow steadily, but it could not flash.', 'The light was as bright as ever. It never flashed because it was never told to.'],
        ['The camera chip had been damaged at the kiosk and no longer told the light when it should fire.', 'The camera chip did send the message. It got lost in the line after the chip.']
      ] },
    'ph-charge': { part: 'USB port',
      q: 'Why did three different cables all act up in the same way?',
      yes: 'They all went into the same socket, which was packed with pocket lint, so no plug sat firmly.',
      no: [
        ['The wall charger kept cutting out, so it made no difference which of the cables was plugged into it.', 'The light on the charger never blinked, and the phone did the same on a charger in the car.'],
        ['The phone was stopping the charge itself, because the battery was nearly full.', 'The battery was far from full. The phone was ready to charge, but the power kept dropping out at the socket.']
      ] },
    'ph-signal': { part: 'Antenna flex',
      q: 'Why did the Wi-Fi work when the phone had no service?',
      yes: 'Wi-Fi has its own antenna. Calls need a thin antenna cable, and that came off or broke when the screen was replaced.',
      no: [
        ['The chip that handles calls had died, and Wi-Fi does not use it.', 'That chip was good, and its signal left the board at full strength. It got lost in the cable after that.'],
        ['The phone was low on power, and Wi-Fi needs less of it.', 'The power was normal on the whole board. Only the cable to the antenna was bad.']
      ] },
    'ph-rear': { part: 'Lens flex', was: 'was cracked',
      q: 'Why did one cracked ribbon mean buying a whole new camera?',
      yes: 'The ribbon is sealed inside the camera, so the two are only sold together. It was spoiling every picture on its way out.',
      no: [
        ['It did not. The ribbon outside the camera was the cracked one, and that is sold by itself.', 'The ribbon outside the camera tested clean. The trouble only started inside.'],
        ['The fall also scratched the lens, and the lens comes with the camera.', 'A scratch looks different as the light changes. These lines were the same in bright light and in the dark.']
      ] }
  });

  // Trade-in checks.
  W.add({
    'ti-torch': { part: 'Flash driver',
      q: 'The screen was bright. Why was the flashlight so dim?',
      yes: 'The flashlight is powered by a small chip of its own, and that chip had gone weak.',
      no: [
        ['The battery was low, and the phone dims the flashlight first so that the screen can stay bright.', 'The battery was good, and full power was going into the flashlight’s chip. Too little came out.'],
        ['The light had been used so much that it was wearing out.', 'The light itself was good. It was dim because it was being given too little power.']
      ] },
    'ti-stereo': { part: 'Top contact',
      q: 'One amplifier plays both speakers. Why was only the top one quiet?',
      yes: 'Each speaker gets its sound through its own spring pads, and the top pads were corroded.',
      no: [
        ['The amplifier was too weak to play two speakers at once.', 'The amplifier was at full strength. The bottom speaker was loud, and the wire toward the top one had full sound on it.'],
        ['The top speaker itself was worn out and could no longer play as loudly as the one at the bottom.', 'The speaker was good. The sound was already weak when it got there.']
      ] },
    'ti-cam': { part: 'Clock crystal',
      q: 'The camera came on and showed a picture. Why did it not pass?',
      yes: 'The crystal that sets the camera’s pace ran slow, so the picture lagged and moving things blurred.',
      no: [
        ['The lens was dirty, so nothing in the picture was sharp.', 'The lens was clean. Only things that moved were blurred, because the picture could not keep up.'],
        ['The camera was not getting enough power, so it had to skip some parts of every picture that it took.', 'The camera had normal power, and nothing was skipped. The picture came through at a slow pace.']
      ] },
    'ti-charge': { part: 'Charge port',
      q: 'On the wireless pad it charged without a break. Why not with a cable?',
      yes: 'The cable’s power comes in through the charge port, where a worn contact kept letting go. The pad does not use the port.',
      no: [
        ['The charging chip was failing and could only handle the weaker pad.', 'The pad and the cable both use that chip. It worked without a break on the pad, so it was good.'],
        ['The wall charger was faulty and kept cutting out.', 'The charger was one that is known to be good, and its power was steady. The gaps started at the port.']
      ] }
  });

  // Board level.
  W.add({
    'hec-percent': { part: 'Gauge chip',
      q: 'Why did two new batteries both show the same low number?',
      yes: 'The number comes from a small chip in the phone that was reading every battery too low.',
      no: [
        ['Something in the phone was draining every battery so fast that it was nearly empty by noon.', 'The battery was not drained at noon. The phone went on running until bedtime.'],
        ['Both batteries were old ones sold as new.', 'A meter on the board showed a healthy battery. Only the number on the screen was low.']
      ] },
    'hec-console': { part: 'Picture filter', was: 'had burned out',
      q: 'The port was new. Why was there still no picture?',
      yes: 'The picture goes through a tiny filter on its way to the port, and the filter was burnt out.',
      no: [
        ['The new port was not soldered in well, so the plug could not make contact.', 'The new port was good, and so was the cable. The picture was already gone before it got there.'],
        ['The main chip had been damaged in the storm, and it could no longer make a picture to send out.', 'The main chip was running the game and the sound. The picture was made, and it got lost on the way out.']
      ] },
    'hec-typec': { part: 'Bottom pins', was: 'were damaged',
      q: 'Why did it charge some nights and not others?',
      yes: 'The plug fits either way up, and each way uses a different row of pins. One row was dead, so it came down to how the plug went in.',
      no: [
        ['One of the cables was bad, and it depended on which one was picked up.', 'The cable was good. The same cable charged the phone as soon as the plug was turned over.'],
        ['The charging chip was failing and only worked now and then.', 'The chip worked every time power got to it. Some nights none did, because the plug was on its dead side.']
      ] },
    'hec-lid': { part: 'Lid sensor', was: 'kept saying the lid was closed',
      q: 'The screen and its cable were both new. Why did it stay black?',
      yes: 'A sensor kept saying that the lid was closed, so the laptop turned its screen light off.',
      no: [
        ['The light behind the screen no longer had any power, because its supply line had been damaged.', 'The power was there. The laptop kept the light off because it was told that the lid was closed.'],
        ['The laptop could no longer make a picture for its own screen.', 'The picture was fine and did get to the screen. With no light behind it, it could not be seen.']
      ] },
    'hec-dock': { part: 'Dock board',
      q: 'Each new USB chip worked in the shop. Why did it last only a week at home?',
      yes: 'It went back into the same cheap dock, and too much voltage wore out one chip after another.',
      no: [
        ['The shops used poor chips that could not take daily use.', 'The chips did their job. They cut off because the voltage coming in was too high.'],
        ['The TV was sending power back through the dock, and the handheld was never built to take power from there.', 'The voltage was too high where it left the dock, and the dock gets its power from the wall, not from the TV.']
      ] },
    'hec-drone': { part: 'Rear signal', was: 'was picking up electrical noise',
      q: 'The rear motor was new and had full power. Why did it only twitch?',
      yes: 'A thin wire tells the motor how fast to turn. Years of folding had worn it at the hinge, so the orders came through garbled.',
      no: [
        ['The chip that steers the drone was sending out bad orders.', 'The front motor takes its orders from the same chip and ran smoothly. These went bad on the way to the rear arm.'],
        ['The part in the arm that drives the motor was burnt out.', 'That part was good and had clean power. It stumbled because the orders coming in were garbled.']
      ] }
  });

  // The PC that will not boot.
  W.add({
    'pc-power': { part: 'Power supply',
      q: 'The wall outlet worked. Why was the whole PC dead?',
      yes: 'Everything in the PC gets its power from the power supply, and nothing was coming out of it.',
      no: [
        ['The power button was broken, so pressing it never told the rest of the PC that it should start up.', 'The button was good. There was no power at the button to switch on.'],
        ['The motherboard had failed, and everything else plugs into that.', 'The power light on the case does not need the motherboard, and it was dark too.']
      ] },
    'pc-hot': { part: 'Fan header', was: 'was giving the fans too little power',
      q: 'How could a weak fan connector make the whole PC slow?',
      yes: 'The fans barely turned, so heat built up in the case. A processor slows itself down when it gets too hot.',
      no: [
        ['The fans were taking power away from the processor, and with less power it had to do its work more slowly.', 'The processor has its own supply on the board, and that was normal. It slowed down because of the heat.'],
        ['The fans turned well, but the dust filters were blocked and no air got in.', 'The filters had been cleaned the week before. The fans were barely turning.']
      ] },
    'pc-restart': { part: 'Capacitors',
      q: 'Why did it run fine on the desktop and crash in games?',
      yes: 'A game makes the processor draw far more power. The worn capacitors could not keep that power smooth, and the PC crashed.',
      no: [
        ['The graphics card was failing, and only a game makes it work hard.', 'The graphics card was good. The trouble was in the power for the processor, which has to run first.'],
        ['The power supply was too weak, and a game was more than it could feed.', 'The power light and the drive light never flickered, so the main power was holding up.']
      ] },
    'pc-picture': { part: 'Firmware',
      q: 'The fans and the lights came on. Why was there no picture?',
      yes: 'The firmware, a small program that starts the processor, had gone bad, so the processor never ran.',
      no: [
        ['The graphics card had been shaken loose when the PC was moved from one room to the other last weekend.', 'Nothing had come loose. The card was waiting for a processor that never started.'],
        ['There was no power for the processor.', 'The processor’s power was there and normal. What never came was the order to start.']
      ] }
  });

  // Home networks and computers.
  W.add({
    'hn-printer': { part: 'Printer Wi-Fi', was: 'was still set to the old network',
      q: 'The laptop was online. Why was the printer offline?',
      yes: 'The new router has a new name and password. The laptop was given them, but the printer was still looking for the old one.',
      no: [
        ['The printer had broken down, so it could not answer the laptop.', 'The printer turned on and said it was ready. It was not connected to the router.'],
        ['The new router could not handle the printer and the laptop at once.', 'The router was working normally. The printer had never joined it.']
      ] },
    'hn-dns': { part: 'Ad blocker',
      q: 'How could a little box that blocks ads stop every website?',
      yes: 'The laptop also asks that box where to find each website. When the box stopped answering, the laptop could not find any of them.',
      no: [
        ['The whole house goes online through the box, so everything stopped when it did.', 'Only the questions about addresses go to the box. The TV stick was still streaming over the same Wi-Fi.'],
        ['It was the laptop’s overnight update, which broke its web browser.', 'The browser was good. It was online, but nobody told it where the websites were.']
      ] },
    'hn-mesh': { part: 'Den radio link', was: 'was blocked by the TV cabinet',
      q: 'Upstairs was fast. Why was the Wi-Fi in the den so slow?',
      yes: 'The den unit gets its internet by radio, and very little got through behind the TV cabinet.',
      no: [
        ['The den unit itself was faulty and passed on only a part of the speed that it got from the main unit.', 'The den unit passed on everything it got. The radio link to it was already slow.'],
        ['The kids were streaming upstairs and left too little for the den.', 'The main unit had full speed for both. Only its radio link to the den was slow.']
      ] },
    'hn-poe': { part: 'Power brick',
      q: 'The long cable to the porch was good. Why was the camera dead?',
      yes: 'The camera is powered through that cable, and the small supply that feeds it had died.',
      no: [
        ['The storm had killed the camera itself.', 'The camera was good. No power was being sent to it.'],
        ['The storm had damaged the network switch under the desk, so nothing was being sent to the porch.', 'The desk PC uses the same switch and was online. The camera’s data was leaving the switch normally.']
      ] },
    'hn-splitter': { part: 'Barrel joint', was: 'was corroded',
      q: 'The TV was perfect on the same cable line. Why was the office slow?',
      yes: 'The line splits in the basement. On the way up to the office it passes a corroded joint in the wall, and much of it was lost there.',
      no: [
        ['The box in the office was old and could not keep up.', 'The line was already poor when it got to that box. A new one would have been just as slow.'],
        ['The TV used up most of the line, and the office got what was left.', 'The office side left the splitter at full strength. The loss came later, inside the wall.']
      ] },
    'hn-speed': { part: 'Speed app', was: 'was testing against a faraway computer',
      q: 'The internet was fast. Why did the phone always show a slow result?',
      yes: 'The app was testing against a computer on another continent, so it timed that long trip.',
      no: [
        ['The privacy app sends everything through another state, and that trip slowed the whole phone down.', 'A fair guess, but full speed was coming out of the privacy app. Only the result was low.'],
        ['The Wi-Fi was weak on the couch, a long way from the router.', 'The phone had full speed over the Wi-Fi. The number only went low inside the app that measures it.']
      ] },
    'hn-vpn': { part: 'VPN setting', was: 'was switched off',
      q: 'Web pages opened as usual. Why did the VPN, the private link to work, never connect?',
      yes: 'A router can let web pages through and still block a VPN. The new router has a setting for that, and it was off.',
      no: [
        ['The VPN app on the laptop was broken.', 'The app was good. Over the phone’s hotspot, the same app connected right away.'],
        ['The office was refusing connections from home.', 'The office end was working. The laptop’s request never got past the router at home.']
      ] },
    'hn-gigabit': { part: 'Wall jack', was: 'had loose wires',
      q: 'The office PC was online and working. Why did big copies take hours?',
      yes: 'Loose wires behind the wall jack left the network running, but about ten times slower.',
      no: [
        ['The network card in the PC was wearing out.', 'The card was good. The line was already slow at the wall, before it got to the PC.'],
        ['The cable inside the wall was an old type, and it was never made to carry files at full speed.', 'The cable in the wall did run at full speed. It only got slow at the jack.']
      ] },
    'hn-stream': { part: 'Living Wi-Fi',
      q: 'The TV and the console use the same Wi-Fi. Why did only the games stutter?',
      yes: 'The Wi-Fi was unsteady for both. The TV loads a movie ahead of time, which hides it, but a game cannot wait.',
      no: [
        ['The Wi-Fi inside the console was failing.', 'The console was good. The Wi-Fi was already unsteady in the room, before it got to either one.'],
        ['A game needs a faster line than a movie does.', 'There was plenty of speed for both. The trouble was that it did not arrive at a steady pace.']
      ] },
    'hn-loop': { part: 'Playroom port', was: 'was looped back on itself',
      q: 'Nobody was using the playroom. How could its cable slow down the whole house?',
      yes: 'A spare cable there was plugged in at both ends. Messages went in circles and clogged the switch.',
      no: [
        ['The game console in the playroom had been left on, and it was busy downloading something big.', 'The console had been off since Saturday. The cable itself was causing the traffic.'],
        ['The main switch was worn out, and the playroom only looked guilty.', 'The switch was good. It was swamped by what came in from the playroom.']
      ] },
    'hn-multicast': { part: 'Core switch',
      q: 'The new Wi-Fi unit on the ceiling was good. Why did it cut out like the old one?',
      yes: 'A power cut had reset the closet switch, and it sent all of the camera video to the Wi-Fi. That would swamp any unit.',
      no: [
        ['The new unit was hung in the same bad spot, too far from the laptop.', 'The Wi-Fi was strong enough. The unit kept cutting out because too much was being sent to it.'],
        ['It was the laptop’s own Wi-Fi that kept dropping out.', 'The laptop was good. The Wi-Fi was already cutting out at the unit on the ceiling.']
      ] },
    'hn-modem': { part: 'Ground block',
      q: 'The online light never went off. Why did the internet keep cutting out?',
      yes: 'A bad connector outside was losing data in gaps too brief for the light to show.',
      no: [
        ['The modem was fine, and the office Wi-Fi after it kept cutting out.', 'The gaps were already there where the line comes into the house, long before the Wi-Fi.'],
        ['The modem was overheating and restarting every evening, when everybody was at home using it.', 'A restart would have turned the light off. The modem was passing on a line that already had gaps in it.']
      ] }
  });

  // Escalated tickets.
  W.add({
    'hpc-signin': { part: 'Firewall rule', was: 'was blocking the time check',
      q: 'The change was made three weeks ago. Why did sign-in only fail now?',
      yes: 'The office clocks could no longer check the right time and drifted a little every day. By now they were too far off for the codes to match.',
      no: [
        ['The passwords had all expired after three weeks.', 'The passwords were accepted, and new ones did not help. It was the six-digit codes that were refused.'],
        ['The change was saved back then but only took effect this morning.', 'It took effect the same day. The clocks then needed three weeks to drift far enough to matter.']
      ] },
    'hpc-failover': { part: 'Test address', was: 'no longer answered',
      q: 'The fiber line was perfect. Why would the router not use it?',
      yes: 'The router checks the line by asking one computer on the internet for an answer. That computer was gone, so the check always failed.',
      no: [
        ['The fiber kept cutting out in gaps too brief for the technician to catch.', 'The fiber was steady. The router never got an answer because nobody was there to give one.'],
        ['The socket on the router where the fiber plugs in was bad.', 'The fiber came in through that socket at full strength. Only the answer to the router’s check was missing.']
      ] },
    'hpc-calls': { part: 'Photo cap', was: 'had lost its limit',
      q: 'Two speed tests came back great. Why did calls still break up after lunch?',
      yes: 'The tests measured what comes in, and in the morning. After lunch a photo upload filled the line going out, which carries your voice.',
      no: [
        ['The internet company slows the line down every afternoon.', 'The line ran at its normal speed. The office was trying to send more than it can carry.'],
        ['The backup was moved to the afternoon, and it was filling the line.', 'The backup kept to its limit. The photo upload had lost its limit and took all it could get.']
      ] },
    'hpc-drives': { part: 'Power supply',
      q: 'The last shop measured a good voltage. Why did the drives still keep dying?',
      yes: 'The voltage was right on average but rough, which a plain meter cannot show, and it wore them out.',
      no: [
        ['It was bad luck. The drives were poorly made.', 'They were different brands from different stores. What they had in common was the power they ran on.'],
        ['The disc burner shares a cable with the drives, and it was taking the power they needed to keep going.', 'The burner was switched off. The power was already rough when it left the power supply.']
      ] },
    'hpc-riser': { part: 'Riser cable',
      q: 'The graphics card was replaced. Why did the main screen still cut out?',
      yes: 'The new card went onto the same flat cable to the PC, and that cable had a bad contact.',
      no: [
        ['The second card had the same defect as the first.', 'The card was good. The link coming into it was already cutting out.'],
        ['Games made the card draw more power than the power supply could give, so the card kept switching off.', 'The card’s power was steady. It was the link between the card and the PC that kept dropping.']
      ] },
    'hpc-feeds': { part: 'Supply B',
      q: 'The server ran for years without trouble. How could one of its power supplies be dead?',
      yes: 'Either one can run the server alone, so when one died the other took over and nobody noticed.',
      no: [
        ['The green light on the front should have gone off, so the light was faulty.', 'The light shows that the server is running, and it was. One supply is enough for that.'],
        ['Its panel in the garage had been turned off at some point, so that supply had nothing to run on.', 'That panel was on, and power was getting to the supply. Nothing was coming out.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
