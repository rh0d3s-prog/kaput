/* "So what was it?" answers for the Clinic, the Garden and the Bicycle shop (src/whys.js, docs/why-answers.md).
   The clinic's people are made up: these lines describe what happened to them and give no advice. */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;

  // Clinic cases
  W.add({
    'cl-thirst': { part: 'Fluid intake',
      q: 'He was only gardening. Why did his blood pressure drop and his urine turn dark?',
      yes: 'He sweated all afternoon and hardly drank, so his blood ran low on fluid.',
      no: [
        ['The heat had upset his kidneys, and that pulled his blood pressure down.', 'His kidneys were doing their job. Dark urine is what they make when they are saving water.'],
        ['He worked through lunch, and a body without food cannot keep its blood pressure up.', 'His appetite and his meals were fine. It was drink he had missed, not food.']
      ] },
    'cl-ear': { part: 'Right middle ear',
      q: 'Why did a muffled ear make her feel unsteady as well?',
      yes: 'The fluid sat right beside the part of the ear that senses balance, and unsettled it.',
      no: [
        ['Wax was packed against the eardrum, and it pressed on the part of the ear that senses balance.', 'Sound came through the right ear canal normally, so wax was not in the way. The trouble began behind the eardrum.'],
        ['The cold had upset the sense of balance in both of her ears.', 'Her left ear was normal all the way through. Only the right one had fluid in it.']
      ] },
    'cl-thyroid': { part: 'Thyroid',
      q: 'A slow thyroid makes people tired. Why did her energy seem fine?',
      yes: 'Her coffee hid the tiredness. It could not hide the cold hands and the dry skin.',
      no: [
        ['Her thyroid had only just begun to slow down, and the tiredness had not started yet.', 'On weekends without coffee she could barely get off the couch. The tiredness was there all along.'],
        ['The tiredness had gone into her hands and feet, because her blood was not reaching them well.', 'Her blood was flowing well. Her body made too little heat for it to carry, and the coffee hid the tiredness.']
      ] },
    'cl-throat': { part: 'Throat lining',
      q: 'The cold was nearly over. Why did it still hurt to swallow?',
      yes: 'The cold had left the back of her throat sore, and every swallow rubs on it.',
      no: [
        ['She had caught strep from her roommate, and it had settled in her tonsils.', 'Her tonsils were normal, and that is where strep shows. A runny nose and a cough fit a cold better.'],
        ['Stomach acid was coming up after her late pizzas and burning her throat.', 'The ring of muscle that keeps the acid down was holding, and she had no more heartburn than usual.']
      ] },
    'cl-iron': { part: 'Iron stores', was: 'had run low',
      q: 'The finger clip said her oxygen was normal. Why was she out of breath?',
      yes: 'Without enough iron she had too few red cells to carry the oxygen, and the clip cannot count them.',
      no: [
        ['Her lungs were weak, but the clip was read while she sat still, so it did not show.', 'Her lungs loaded oxygen normally. There were too few red cells to carry it around.'],
        ['Her food had too little iron in it, so her muscles had nothing to work with.', 'There was enough iron in her food, and her gut was taking it in. It was the body’s own store that had run down.']
      ] },
    'cl-b12': { part: 'Helper protein',
      q: 'He eats meat and eggs, and those are full of B12. How could he run low on it?',
      yes: 'The gut can only take in B12 together with a helper from the stomach, and he had too little of the helper.',
      no: [
        ['His stomach was not breaking down the meat, so the B12 stayed locked inside the food.', 'His stomach broke down his food normally, and the B12 came out of it. The helper was what he lacked.'],
        ['The nerves in his feet were using up B12 faster than his meals could bring it in.', 'There was already too little B12 in his blood before it got to the nerves. It was not getting in.']
      ] },
    'cl-uti': { part: 'Bladder wall',
      q: 'She was drinking the same as always. Why did she have to go every half hour?',
      yes: 'Her irritated bladder told her brain it was full when it was nearly empty.',
      no: [
        ['Her kidneys were making far too much urine, so her bladder filled up every half hour.', 'Her kidneys sent out a normal amount, and she only passed a little each time.'],
        ['Something was blocking the way out, so she could never empty her bladder in one go.', 'Nothing was blocked. She had the urge to go before there was much to pass.']
      ] },
    'cl-sugar': { part: 'Sugar control',
      q: 'Candy brought his sugar back up. Why did it drop again the next day?',
      yes: 'The dose of his pill was set before he lost weight. Now it pushed his sugar too low.',
      no: [
        ['His liver had stopped letting out the sugar it stores for the hours between meals.', 'His liver did what it was told. The pill and his insulin were telling it to hold the sugar back.'],
        ['He digested his breakfast so slowly that the sugar from it came too late in the morning.', 'He digested his breakfast normally. The sugar got into his blood, and then the pill took it too low.']
      ] },
    'cl-allergy': { part: 'Immune trigger',
      q: 'His wife uses the same soap. Why was he the only one with a rash?',
      yes: 'His immune system treated something in the soap as a threat. Hers did not.',
      no: [
        ['He was the one who ate shrimp at the party, and the rash came from inside.', 'The rash settled when he went back to the old soap, with nothing changed in what he ate.'],
        ['His clothes were badly rinsed, so there was more soap left in his than in hers.', 'There was nothing odd about the soap on his clothes. It was his skin that reacted to it.']
      ] },
    'cl-sleep': { part: 'Night airway',
      q: 'He sleeps for eight hours. Why is he still tired the next day?',
      yes: 'His throat kept closing, and each time his brain had to wake a little to open it.',
      no: [
        ['His thyroid is slow, like his mother’s, and that makes a person tired however long they sleep.', 'His thyroid was normal. A slow one also makes a person tired all day, and his tiredness came and went.'],
        ['His oxygen was low around the clock, so his body never had a chance to rest.', 'His oxygen was normal by day. It only dipped at night, each time his throat closed.']
      ] },
    'cl-nerve': { part: 'Neck nerve',
      q: 'The pinch was in her neck. Why did she feel it in her thumb?',
      yes: 'One nerve runs from the neck to the thumb, and we feel the trouble at its far end.',
      no: [
        ['The pinch cut down the blood going to her arm, and the fingers are the last to get any.', 'It was a nerve that was pinched, not the blood supply. The gaps ran along the nerve, starting at the neck.'],
        ['All that typing had hurt the nerve in her wrist, and the trouble crept up to her neck.', 'The nerve was already cutting out at the neck, and that is long before it gets to the wrist.']
      ] },
    'cl-physical': { part: 'Effort airways',
      q: 'He feels fine, and his oxygen was good. Why did only the hard run show it?',
      yes: 'His airways are wide open at rest. They only close up a little when he breathes hard and fast.',
      no: [
        ['His heart could not keep up with the run, so he was not getting enough blood to his lungs.', 'The stair climb tested his heart, and it did well. It was the air that could not get through.'],
        ['His airways are always a bit narrow, and he has gotten so used to it that he never mentions it.', 'At rest they were as wide as anyone’s. They only narrowed during the hard run.']
      ] }
  });

  // Hard histories
  W.add({
    'hcl-cuff': { part: 'Clinic cuff',
      q: 'It is the same man and the same heart. Why did the clinic always get a higher number?',
      yes: 'The band is too small for his big arm. It squeezes harder, and that reads as higher pressure.',
      no: [
        ['The waiting room makes him nervous, and nerves push his blood pressure up while he is there.', 'It was worth checking, but five quiet minutes alone changed nothing. The extra came in at the band.'],
        ['His home monitor reads low, and the clinic was the first to see his real blood pressure.', 'His home monitor was bought to fit his arm, and his urine test was fine too. Both agree that his pressure is normal.']
      ] },
    'hcl-refill': { part: 'Box filling',
      q: 'The new tablets were the same strength as the old ones. Why was her heart racing?',
      yes: 'Every slot in her box held two of the same pill, so she took twice as much each day.',
      no: [
        ['The new pharmacy had put stronger tablets in the bottle than the label said.', 'The tablets matched the label, and the label matched what was prescribed. There were two of them in each slot.'],
        ['Her body had gotten used to the old brand and was taking in more of the new one.', 'Her gut took in what it was given. There was already twice as much in the weekly box.']
      ] },
    'hcl-spin': { part: 'Right loops',
      q: 'Why did the spinning start when she rolled over and stop when she lay still?',
      yes: 'Rolling made loose crystals slide around in her right ear, and that feels like spinning until they settle.',
      no: [
        ['She had hardly drunk all week, so her blood pressure dropped every time she moved.', 'Her blood pressure was fine lying down and standing up. And on her left side the room held still.'],
        ['Her brain could not keep up with her eyes when she moved, whichever way she turned.', 'On her left side the room held still. The same brain and eyes do the work on both sides.']
      ] },
    'hcl-cramps': { part: 'Gut uptake', was: 'was letting very little magnesium in',
      q: 'They topped up his potassium twice. Why did it never stay up?',
      yes: 'The kidneys need magnesium to hold on to potassium, and his gut was letting very little magnesium in.',
      no: [
        ['There was not enough potassium in the two bottles to fill him back up.', 'He was taking in plenty, and the number did rise each time. His body could not hold on to it.'],
        ['His kidneys were damaged, so they let the potassium run straight through.', 'His kidneys were healthy. They were missing the magnesium that lets them keep it.']
      ] },
    'hcl-swings': { part: 'Injection spot',
      q: 'The lab number was right on target. Why were her days so up and down?',
      yes: 'She injects into a hard lump. Insulin leaves it fast one day and slowly the next, and the lab number is an average.',
      no: [
        ['Her home meter was reading wrong, and the lab test was the one to trust.', 'Both were right. The meter shows one moment, and the lab number shows the average of about three months.'],
        ['Her meals were too different from one day to the next for any plan to work.', 'Her meals were even. She wrote it down for a month, and the same supper gave three different mornings.']
      ] },
    'hcl-shoulder': { part: 'Gallbladder',
      q: 'How can a gallbladder make a shoulder ache?',
      yes: 'They share a nerve, so the brain can take trouble in one for pain in the other.',
      no: [
        ['The gallbladder had swollen so much that it was pressing on the shoulder from below.', 'It sits under the ribs, nowhere near the shoulder. The joint also moved freely. What they share is a nerve.'],
        ['Years of lifting had worn the joint, and a blocked gallbladder kept it from healing.', 'The joint was fine. Lifting never brought the ache on, and an injection into the joint did nothing.']
      ] }
  });

  // Yard and garden
  W.add({
    'gd-front': { part: 'Bed valve',
      q: 'The neighbor saw the sprinklers run every morning. Why was the front bed dry?',
      yes: 'What ran was the lawn. The bed has its own valve, and that one never opened.',
      no: [
        ['The lawn is first in line, and it used up the water before the bed got any.', 'There was plenty of water for both where the pipe splits. None of it got past the valve for the bed.'],
        ['The drip tubing in the bed had clogged up, so the water could not get out to the plants.', 'The tubing was empty. No water was getting as far as the tubing, because the valve was shut.']
      ] },
    'gd-patch': { part: 'Corner soil',
      q: 'The corner sprinkler had a new nozzle and sprayed well. Why did the grass still go brown?',
      yes: 'The ground there is packed so hard that it cannot hold enough water.',
      no: [
        ['That sprinkler is the last one on the pipe, so it always gets the least water.', 'It put out a full spray, just like the one in the middle. The ground could not hold the water.'],
        ['The new nozzle was the wrong kind, and it threw the water past the brown patch.', 'The patch was there before the new nozzle, and the spray was landing on it.']
      ] },
    'gd-drip': { part: 'Main line', was: 'was partly shut off',
      q: 'The lawn and the shrubs share that pipe. Why did only the lawn suffer?',
      yes: 'Drip tubing needs very little pressure, so it still had enough. Sprinklers need a lot more to pop up and spray.',
      no: [
        ['The shrubs were watered first, and the lawn had to make do with what was left over.', 'Neither of them comes first. The water was already low before the pipe splits between them.'],
        ['The sprinkler heads had worn out, and the drip tubing has nothing in it that wears.', 'The heads were fine. There was too little pressure behind them, because a shutoff was half closed.']
      ] },
    'gd-beds': { part: 'Kale emitters',
      q: 'Both beds were watered for the same fifteen minutes. Why was only the kale soaked?',
      yes: 'The drippers by the kale let out four times as much as the ones by the lettuce.',
      no: [
        ['The kale was planted in heavier soil, and the water had no way to drain out of it.', 'There was nothing wrong with the soil. It was given far more water than it could drain.'],
        ['The pipe into the kale bed carried more water than the pipe into the lettuce bed.', 'Both pipes carried the same amount. The difference began at the drippers.']
      ] },
    'gd-rain': { part: 'Rain shutoff', was: 'was stuck, as if it were raining',
      q: 'It had not rained for three weeks. Why would a rain sensor stop the watering?',
      yes: 'The big storm soaked it and it never dried out, so it acted as if it was still raining.',
      no: [
        ['The sensor works from the weather forecast, and the forecast kept promising rain.', 'It knows nothing about forecasts. It gets wet, holds off the watering, and is meant to let go when it dries.'],
        ['It was not the sensor alone. The storm had damaged the timer, so nothing was being switched on.', 'The timer was calling for water on schedule. With the call sent around the sensor, both lawns ran.']
      ] },
    'gd-pot': { part: 'Root ball',
      q: 'The fern was watered twice a day. Why did it wilt by the afternoon?',
      yes: 'Its roots had filled the whole pot. There was almost no soil left to hold water, so it ran straight out.',
      no: [
        ['Its dripper was blocked again, so most of the water never got to the pot.', 'The dripper gave its full amount. The water went into the pot and did not stay there.'],
        ['It had been given too much water for too long, and its roots had rotted.', 'It was getting too little, not too much. The roots were alive and packed into a solid mat.']
      ] },
    'gd-shade': { part: 'Canopy',
      q: 'The roses had water and plant food. Why did they hardly bloom?',
      yes: 'The maple now shades them all afternoon, and roses need full sun to flower.',
      no: [
        ['The new fence took their sun. It went up last year, just before the trouble started.', 'The summer sun is high enough to clear a six-foot fence. It was still bright past the fence, and dim under the maple.'],
        ['The roots of the maple were drinking most of the water that was meant for the roses.', 'There was enough water right down at the rose roots. Ten extra minutes in June did not help either.']
      ] },
    'gd-box': { part: 'Yard pipe 3', was: 'had been cut',
      q: 'Water was leaving the valve box. Why did none of it get to the back lawn?',
      yes: 'A new fence post had cut the pipe, and the water ran out into the ground.',
      no: [
        ['The front lawn and the side beds were taking it all, and the back lawn comes last.', 'Each zone has a valve and a pipe of its own. The back zone had its full share when it left the box.'],
        ['The sprinkler heads on the back lawn were jammed with dirt and could not pop up.', 'The heads had no water to lift them. It was lost in the pipe before it got there.']
      ] },
    'gd-line': { part: 'Pipe 3', was: 'was squeezed',
      q: 'The garden did fine on this pipe last year. What changed?',
      yes: 'The young poplars had grown, and their roots were squeezing the pipe.',
      no: [
        ['A pipe that long loses its pressure by the far end, and the beans were the first to notice.', 'It is the same length as last year. The water was fine halfway along, and then it dropped all at once.'],
        ['The patio pots are on the same spigot, and they were taking the garden’s water.', 'There was plenty at the spigot, and still plenty after the first two lengths of pipe.']
      ] },
    'gd-head': { part: 'Head 3',
      q: 'Only one sprinkler head was cracked. Why did the whole lawn go thin?',
      yes: 'All four heads share one pipe. So much water poured out of the crack that the rest could barely spray.',
      no: [
        ['The city had turned the pressure down, and a lawn feels that before shrubs do.', 'The shrubs run on the same city water, and they did well. The pressure only fell in the lawn’s own pipe.'],
        ['The mower had gone over the other three heads as well, and bent them out of line.', 'The other three were sound. They sprayed weakly because the cracked one was letting the water out.']
      ] },
    'gd-burn': { part: 'Injector',
      q: 'They planted a brand new boxwood. Why did it go brown like the old one?',
      yes: 'The same drip fed it far too much fertilizer, and that burns the roots.',
      no: [
        ['The nursery had sold them another sick plant, from the same batch as the first.', 'The whole hedge was browning the same way. What the plants shared was the water that fed them.'],
        ['A new plant needs extra water to settle in, and the drip could not give it enough.', 'There was plenty of water. The trouble was how much fertilizer had been mixed into it.']
      ] },
    'gd-tomato': { part: 'Rain barrel',
      q: 'The peppers are on the same hose. Why did only the tomatoes rot?',
      yes: 'The barrel ran dry, then overflowed. Straw kept the pepper soil damp in between, but the tomatoes had none.',
      no: [
        ['Tomatoes need more calcium than peppers do, and the soil had run out of it.', 'The soil had enough calcium, and spraying more did nothing. The fruit only gets it when the water comes steadily.'],
        ['The peppers come first on the hose, so there was never enough water left for the tomatoes.', 'Over a week the tomatoes had enough water. It came all at once and then not at all, and that is what hurt them.']
      ] }
  });

  // Hard season
  W.add({
    'hgd-bloom': { part: 'Fall trim',
      q: 'His bush was bigger and greener than hers. Why did it never flower?',
      yes: 'Its buds form at the tips of the stems in August. Every October he cut them off.',
      no: [
        ['The winter froze the buds on his side of the fence. Hers were better sheltered.', 'His buds were already gone by November, before the hard cold came. Her bush went through the same winter.'],
        ['He did not feed it enough, so it could make leaves but had nothing left for flowers.', 'It had set plenty of buds by August. More food would have given him more leaves.']
      ] },
    'hgd-iron': { part: 'Lawn lime',
      q: 'The lab found plenty of iron in the soil. Why were the leaves still yellow?',
      yes: 'Lime from the lawn had made the soil less sour, and blueberries can only take in iron from sour soil.',
      no: [
        ['The iron stayed near the surface, and the roots of the bushes are deeper than that.', 'The iron had washed down to the roots. It was right there, in a form they could not use.'],
        ['The ground around that house was never sour enough to grow blueberries.', 'Azaleas like sour soil too, and they were dark green out front, where nobody had spread lime.']
      ] },
    'hgd-probe': { part: 'Pepper probe',
      q: 'The ground was soaked after six days of rain. Why did the box keep watering it?',
      yes: 'The probe sat in a pocket of air, so it told the box that the ground was dry.',
      no: [
        ['The box was faulty and opened the valve every morning, whatever the probe told it.', 'The box did as it was told. The probe said dry, so it watered. With the dial turned right down, it stopped.'],
        ['Rain runs off stony ground, so the soil down by the pepper roots really was dry.', 'A trowel of soil from the pepper bed was as wet as the corn bed. Only the probe called it dry.']
      ] },
    'hgd-seed': { part: 'Spring feed',
      q: 'The same seed came up in a flowerpot. Why did it fail three times in the yard?',
      yes: 'The spring lawn feed also stops weed seeds from growing, and it cannot tell grass seed from weeds.',
      no: [
        ['The seed in the yard dried out between waterings, and the pot was kept damp.', 'The patch was kept damp, under straw. The old lawn did well on the same water.'],
        ['Birds had eaten most of the seed each time, before it had a chance to grow.', 'There was still a lot of seed lying there. It had water and cover, and no roots came out of it.']
      ] },
    'hgd-pond': { part: 'Intake joint',
      q: 'The pump box was dry as a bone. How could there be a bad joint in it?',
      yes: 'On that side the pump is sucking. A gap there does not let water out, it lets air in.',
      no: [
        ['It did drip, but only a little, and the drips had dried before anyone lifted the lid.', 'It never dripped. It was pulling in air, and you could see the bubbles in the water after the joint.'],
        ['The joint was fine until the pond dropped and the hose began to suck in air.', 'The pond was full, and the end of the hose was two feet under. The water in the hose had no air in it.']
      ] }
  });

  // Bikes on the stand
  W.add({
    'bk-coast': { part: 'Freehub',
      q: 'The chain and the cogs were turning. Why did the wheel stay still?',
      yes: 'Small catches inside the hub join the cogs to the wheel. They were stuck, so the cogs spun on their own.',
      no: [
        ['The chain was slipping on the cogs, so most of the push was lost there.', 'The cogs turned along with the chain, so the chain had a good grip. The push was lost inside the hub.'],
        ['The wheel itself was jammed, and the push from the pedals was too weak to turn it.', 'The wheel rolled freely when it was pushed by hand. Nothing was taking hold of it.']
      ] },
    'bk-index': { part: 'Shift cable',
      q: 'It shifted perfectly when it was new. Why did it stop after a few weeks?',
      yes: 'A new cable settles and goes slack, so each click moves the chain too little.',
      no: [
        ['It tipped over in the hall, and that bent the derailleur, the part that moves the chain.', 'The derailleur was straight, and so was the plate it hangs on. The cable was not pulling it far enough.'],
        ['The shifter had worn down, so it pulled in less cable with every click.', 'The shifter pulled its full length of cable each time. Part of that was lost in the slack.']
      ] },
    'bk-piston': { part: 'Outer piston',
      q: 'The brake lever felt firm. Why did the bike hardly slow down?',
      yes: 'The brake squeezes the disc from both sides. Mud had stuck one side, so the other had little to push against.',
      no: [
        ['There was air in the hose, and it soaked up most of the push from the lever.', 'Air makes the lever feel soft, and this one was firm. The hose was carrying the full push.'],
        ['The brake pads had oil on them, so they slid over the disc instead of gripping it.', 'The pads were good. One of them was never pressed hard against the disc.']
      ] },
    'bk-drag': { part: 'Caliper arm',
      q: 'Nobody was touching the lever. What kept the brake on?',
      yes: 'The arm that pushes the pad had gone too stiff for its spring to pull it back.',
      no: [
        ['The cable had been made too tight, so it was pulling on the brake all the time.', 'With the lever let go, nothing was pulling on the cable. The arm was stuck all by itself.'],
        ['The lever was sticky, so it never came all the way back after a stop.', 'The lever and the cable had both let go. It was the arm down at the wheel that had not.']
      ] },
    'bk-hub': { part: 'Cable joint', was: 'had been pulled out of place',
      q: 'The bike was fine before the car trip. Why did second gear slip afterward?',
      yes: 'A strap had pulled the cable out of place where it meets the hub, so the hub was only half in gear.',
      no: [
        ['The shaking on the car rack had damaged the gears inside the hub.', 'The gears were fine. The cable was not pulling them all the way into second.'],
        ['The shifter had been knocked, and its clicks no longer pulled the cable.', 'The shifter pulled the cable as it should. The pull was lost at the far end, next to the wheel.']
      ] },
    'bk-coaster': { part: 'Brake arm', was: 'was not strapped to the frame',
      q: 'The pedals still drove the bike forward. Why did they not brake it?',
      yes: 'The brake needs an arm strapped to the frame to push against, and the strap was left off after the flat.',
      no: [
        ['The brake shoes inside the hub had worn smooth and could not grip anymore.', 'The shoes were spreading as they should. The loose arm gave them nothing to push against.'],
        ['The chain was put back on too loose to turn the hub backward.', 'The chain was snug, and it turned the hub both ways. It was the brake arm that had nothing holding it.']
      ] },
    'bk-housing': { part: 'Frame cable', was: 'had rusted inside',
      q: 'The lever was so hard to pull. Why was the brake so weak?',
      yes: 'The cable had rusted inside the frame, and most of the effort was lost there.',
      no: [
        ['The brake pads were worn out, so the lever had to be pulled much harder to slow down.', 'The pads were fine. The pull was already weak before it got to the brake, so new pads would have felt the same.'],
        ['The first piece of cable, up at the handlebar, was full of road grit.', 'The pull was still good after the handlebar. It dropped inside the frame, where the water had gotten in.']
      ] },
    'bk-chain': { part: 'Cassette',
      q: 'It was fine with the old chain. Why did a new one make the pedals jump?',
      yes: 'The old chain and the cogs had worn to fit each other. The new chain does not fit the worn teeth.',
      no: [
        ['The new chain was badly made, and some of its links were the wrong size.', 'The new chain ran smoothly right up to the cogs. The teeth it landed on were worn into hooks.'],
        ['The hub behind the cogs was worn and let go each time the rider pushed hard.', 'The jerking had already started at the cogs, which come before the hub. The hub itself was fine.']
      ] },
    'bk-creak': { part: 'Seatpost',
      q: 'It creaked with every turn of the pedals. How could that be the seat?',
      yes: 'Every push also rocks the rider on the saddle, and the dry post rubs in the frame.',
      no: [
        ['The creak came from the cranks, and the hollow seatpost only made it louder.', 'Standing up puts even more weight on the cranks, and the creak stopped. It needed someone on the saddle.'],
        ['The new bottom bracket was a dud, and its shaking had worked the seatpost loose.', 'With the rider standing, the new bottom bracket ran quietly. It had never been the problem.']
      ] }
  });

  // Safety checks
  W.add({
    'bc-rear': { part: 'Rear cable',
      q: 'The front brake was good. Why was the rear one so weak?',
      yes: 'The rear cable had stretched and rusted outside, so a full squeeze of the lever barely moved the brake.',
      no: [
        ['The two brakes share a cable, and the rear one is at the far end of it.', 'Each brake has a lever and a cable of its own. That is why one can be good and the other weak.'],
        ['The rear lever was bent, so it could not be squeezed all the way.', 'The lever pulled as far as it should. The pull was lost in the cable after it.']
      ] },
    'bc-drag': { part: 'Pulley cage', was: 'was bent and pinching the chain',
      q: 'How could a small fall make the rear wheel turn so weakly?',
      yes: 'It bent the small cage that the chain runs through, and the cage pinched the chain.',
      no: [
        ['It bent the rear wheel, and the rim was rubbing on the brake with every turn.', 'The wheel and its hub were fine, and the brake was off. The chain was held back before it got there.'],
        ['The fall did nothing. The chain was dry from the rain, and that was what slowed it down.', 'The dry chain looked bad, but that was not what held it back. The bent cage was pinching it.']
      ] },
    'bc-front': { part: 'Bar housing', was: 'had been crushed',
      q: 'The brake on the front wheel looked perfect. Why was it weak after the crash?',
      yes: 'The crash had crushed the cable’s outer sleeve under the bar tape, and part of every pull was lost there.',
      no: [
        ['Hitting the curb had pushed the wheel sideways, away from the brake pads.', 'The wheel still spun freely between the pads. The pull was already weak long before the brake.'],
        ['The pads had been scraped smooth, so they slid along the rim without gripping it.', 'The pads were good. They were not being pulled hard enough against the rim.']
      ] },
    'bc-grind': { part: 'Rear hub',
      q: 'The bike had been washed. Why did the back wheel still turn roughly?',
      yes: 'Grit and water had gotten inside the hub, where a wash on the outside cannot reach.',
      no: [
        ['There was still mud in the chain, and it made everything after it run roughly.', 'The chain ran smoothly all the way to the hub. The roughness began inside the hub.'],
        ['The rear brake was rubbing on the rim, and that is what it felt like at the pedals.', 'The rear brake was off and clear of the rim. The grinding came from the hub.']
      ] }
  });

  // The race tent
  W.add({
    'hbi-cage': { part: 'Chain', was: 'had worn longer',
      q: 'Her friend felt the chain, and it was nice and tight. How could it be worn out?',
      yes: 'A spring takes up the extra length in the lower part, so a worn chain feels just as tight as a new one.',
      no: [
        ['It was too tight. That is what made the pedaling feel like mud.', 'The spring made it feel tight. The chain itself had worn longer, and it gave under a hard push.'],
        ['It had not been looked after, and the dirt had eaten into the links.', 'She waxed it every week, and it was spotless. A clean chain still wears on the inside, at its pins.']
      ] },
    'hbi-spoke': { part: 'Left spoke nuts',
      q: 'The broken spokes were replaced. Why did the new ones break too?',
      yes: 'The nuts holding the left spokes kept coming loose, and a loose spoke gets jerked on every turn of the wheel.',
      no: [
        ['The rider was too heavy and too strong for that wheel, as everyone had told him.', 'The right side carries the same rider, and it never lost a spoke. Only the left side was loose.'],
        ['The new spokes had been pulled up too tight, and they had no give left in them.', 'They were too loose, not too tight. The left side was already loose where the spokes join the rim.']
      ] },
    'hbi-trike': { part: 'Right hose',
      q: 'The left brake was the one that felt soft. How could the leak be on the right?',
      yes: 'Both brakes work off the same fluid. As it leaked out on the right, the left one lost its push as well.',
      no: [
        ['The left brake was failing too. It was chance that both went in the same week.', 'The left brake was sound. The push was already weak at the block where the two hoses split.'],
        ['The hoses cross over on the way down, so the right hose feeds the left wheel.', 'Each hose runs to the wheel on its own side. What the two sides share is the fluid.']
      ] },
    'hbi-wheels': { part: 'Thru axle',
      q: 'They put in the other wheel, and it still creaked. Why?',
      yes: 'The same long axle holds either wheel. A pressure washer had blasted its grease off, so it rubbed dry.',
      no: [
        ['Both wheels had the same bad bearings, so changing over made no difference.', 'Both hubs ran smoothly. The roughness only began at the axle that holds them in the frame.'],
        ['The creak was in the pedals, and those stay on the bike whichever wheel is in.', 'The pedals were greased last week, and they ran smoothly. It only got rough after the wheel.']
      ] },
    'hbi-tandem': { part: 'Timing chain',
      q: 'Why did it jump when the captain pushed, but not when the rider at the back did?',
      yes: 'Only the captain’s push goes through the long left chain, and that one was jumping.',
      no: [
        ['The cogs on the back wheel were worn, and the captain was the one who felt it.', 'The push from the back goes through the same cogs, and it ran smoothly. The cogs were fine.'],
        ['The two riders were out of step, and their pushes were working against each other.', 'It jumped with the captain pushing alone, while the rider at the back rested.']
      ] },
    'hbi-cross': { part: 'Rear tops', was: 'had nothing to push against',
      q: 'The rear brake worked from the lower lever. Why did the top one do nothing?',
      yes: 'The top lever pushes on the cable’s outer sleeve. The new sleeve had no end cap, so it had nothing to push on.',
      no: [
        ['The new cable was too loose, and only the lower lever could take up the slack.', 'The lower lever worked the same cable and got a full, hard stop. The cable was fine.'],
        ['The top lever is only a helper. It needs the lower one squeezed at the same time.', 'Each lever works the brake alone. The top lever for the front brake did it without any help.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
