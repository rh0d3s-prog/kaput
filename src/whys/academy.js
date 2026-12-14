/* "So what was it?" answers for the Academy lessons (src/whys.js, docs/why-answers.md). */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;
  W.add({
    L01: { part: 'Left cord',
      q: 'Why did that put out the left lamp but not the right one?',
      yes: 'Each lamp has its own cord, so a break in the left cord only cuts off the left lamp.',
      no: [
        ['The break used up the power the two lamps share, and the right lamp got what was left.', 'A break does not use power, it only stops it. The right lamp had its normal power all along.'],
        ['The right cord was weak too, but the right lamp needs less power.', 'The right cord was fine, and the right lamp was as bright as normal.']
      ] },
    L02: { part: 'Battery',
      q: 'Why was the lamp dim instead of dark?',
      yes: 'The battery still gave some voltage, but less than normal, so the lamp still lit a little.',
      no: [
        ['The battery was fine at its end, but the cord lost some of the voltage on its way to the lamp.', 'The voltage was already low at the battery. The cord passed on all it was given.'],
        ['The battery gave too much voltage, and the lamp dimmed to protect itself.', 'The battery gave less than normal. A lamp with too much voltage gets brighter, not dimmer.']
      ] },
    L03: { part: 'Link E',
      q: 'Why did one bad link put out a lamp at the far end?',
      yes: 'The lamp’s power runs through every link in turn, and it stopped at link E.',
      no: [
        ['Every link lost a little power on the way, and by the time it got to the lamp there was none left.', 'Links A to D passed full power. It all stopped at link E.'],
        ['The lamp pulled power back from link F, and that drained the run.', 'Link F had no power to give. It comes after link E, so nothing reached it.']
      ] },
    L04: { part: 'Regulator',
      q: 'Why was the display blank when the volts gauge read normal?',
      yes: 'The gauge sits before the regulator and the display after it, so only the display went dead.',
      no: [
        ['The supply was a little low, and a display goes blank before a gauge shows that anything is wrong.', 'The supply was normal, and so was the gauge. The power stopped at the regulator.'],
        ['The regulator sent too much voltage, and the display shut itself off.', 'Nothing at all came out of the regulator, so there was no voltage to be too high.']
      ] },
    L05: { part: 'Fuse',
      q: 'Why did the light flicker while the gauge stayed steady?',
      yes: 'The loose fuse kept cutting the power to the light for a moment. The gauge sits before the fuse, so it never saw the gaps.',
      no: [
        ['The wall power was cutting in and out, and the gauge is too slow to show it.', 'The wall power was steady. The gaps only began at the fuse.'],
        ['The fuse let through too little power, so the light could only just stay on.', 'The light was at full brightness between flickers. The power was not low, it kept stopping.']
      ] },
    L06: { part: 'Main fuse',
      q: 'The lamp flickered. Was the fan affected too?',
      yes: 'Yes. Both run from the main fuse, but the fan was switched off, so nobody could see it.',
      no: [
        ['No. The fan has its own switch, and a switch keeps that kind of trouble away from the fan.', 'A switch does not clean up bad power. With the fan on, it stuttered as well, because the main fuse feeds both.'],
        ['No. The lamp fuse was loose, and only the lamp runs from that.', 'The lamp fuse was fine. The power was already cutting out before it got there.']
      ] },
    L07: { part: 'Driver',
      q: 'The power light was on. Why did the fan still not turn?',
      yes: 'The light only shows that power reaches the power pack. It stopped further on, at the driver.',
      no: [
        ['The power light used up some of the power that was meant for the fan, and what was left could not turn it.', 'The light takes very little. The driver still had full power coming in, and sent nothing out.'],
        ['The supply was too weak for the fan but strong enough for a small light.', 'The supply was normal. The fan got nothing at all because the driver was dead.']
      ] },
    L08: { part: 'Main wire',
      q: 'The pump and the display share that wire. Why was only the pump slow?',
      yes: 'Both got low voltage, but the regulator brings the display back up to normal. The pump has nothing to help it.',
      no: [
        ['The main wire only feeds the pump. The display has its own wire from the battery.', 'The main wire feeds both. The display looked fine only because of its regulator.'],
        ['The battery was nearly flat, and the pump needs more power than the display.', 'The battery was normal. The voltage was lost along the main wire.']
      ] },
    L09: { part: 'Heater cord',
      q: 'The heater was switched off. How could its cord dim the lamp?',
      yes: 'The cord is live up to the switch, even with the heater off. The short in it dragged down the feed that the lamp runs from.',
      no: [
        ['The heater was still running a little, and it took the lamp’s share.', 'The heater got nothing. The trouble was in the cord, before the switch.'],
        ['The supply was weak, and the lamp was the first thing to show it.', 'The supply was normal. Only the shared feed was low, because the cord was pulling it down.']
      ] },
    L10: { part: 'Jumper',
      q: 'The amp had power. Why was the speaker silent?',
      yes: 'The sound crosses the jumper to get to the power amp, so the amp had nothing to play.',
      no: [
        ['The power amp was burnt out, so the sound got as far as the power amp but went no further.', 'The power amp was fine. No sound was reaching it.'],
        ['The broken jumper cut the power to the whole amp.', 'The pilot lamp was on and the preamp was working. The jumper carries the sound, not the power.']
      ] },
    L11: { part: 'Fuse',
      q: 'The customer was sure it was the pump driver. Why did it look that way?',
      yes: 'The fuse feeds the driver. With the fuse blown the driver had no power, and that looks just like a dead driver.',
      no: [
        ['The blown fuse took the driver out with it, so both were bad.', 'The driver was fine. It worked as soon as it had power again.'],
        ['The driver was sending too much power to the pump, and the pump shut off.', 'The driver was sending nothing, because nothing was coming in from the fuse.']
      ] },
    L12: { part: 'Regulator',
      q: 'Why did a new bulb never last?',
      yes: 'The regulator let too much voltage through, so every bulb ran too hot.',
      no: [
        ['The battery was putting out too much voltage, more than the regulator could hold back.', 'The battery was normal. The voltage only went high at the regulator.'],
        ['The bulbs were getting too little voltage, and that wears them out.', 'They were getting too much. A bulb on low voltage is dim, and it lasts longer.']
      ] },
    L14: { part: 'Cord',
      q: 'Why was the lamp dim?',
      yes: 'The cord was losing some of the voltage, and everything after it, right up to the lamp, got what was left.',
      no: [
        ['The fuse was partly blown, so it only let some of the voltage through.', 'A fuse is either good or blown. The voltage was already low when it reached the fuse.'],
        ['The supply was giving less than normal from the start.', 'The supply was normal. The voltage dropped along the cord.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
