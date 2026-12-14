/* "So what was it?" answers for the money, office, grammar and logic shops (src/whys.js, docs/why-answers.md). */
(function (root) {
  'use strict';
  var W = (typeof module !== 'undefined' && module.exports) ? require('../whys.js') : root.KaputWhys;

  // Money at home
  W.add({
    'm-refund': { part: 'Card network',
      q: 'The store printed a signed slip. Why was nothing on the statement two weeks later?',
      yes: 'The refund left the store and its bank, then got stuck at the card network.',
      no: [
        ['The register printed a slip, but the store kept the money and never sent it on.', 'The store did send it. The refund got as far as the card network.'],
        ['The shopper’s own bank had the refund and was slow to put it on the statement.', 'Her bank never got it. The refund had stopped one step earlier, at the card network.']
      ] },
    'm-debit': { part: 'Gym permission',
      q: 'The rent went out on time from the same account. Why did the gym payment bounce?',
      yes: 'The gym has to ask for its money, and the new bank had no signed permission for it.',
      no: [
        ['There was not enough money left in the account after the rent and the phone bill went out.', 'The money was there. The gym was refused because its signed permission was never copied to the new bank.'],
        ['The payment left the account, but the gym’s bank lost it on the way to the gym.', 'The payment never left the account. The new bank turned down the gym’s request first.']
      ] },
    'm-tax': { part: 'Assessment',
      q: 'The website said the return was received. Why had no refund come by May?',
      yes: 'The return had arrived, but it was stuck where the tax office works out what to pay back.',
      no: [
        ['The filing app never finished sending the return, so there was nothing to pay out on.', 'The website shows that it arrived, and it was filed and checked after that. It stopped later, at assessment.'],
        ['The refund was paid, but it went to an old bank account and never came back.', 'No refund was ever paid. The return was still at assessment, which comes before any payment.']
      ] },
    'm-overtime': { part: 'Approval inbox',
      q: 'Every extra hour was logged. Why was there no overtime on the pay slip?',
      yes: 'The manager’s approval sat in an inbox that nobody was working through.',
      no: [
        ['The payroll import left the overtime out when it put the pay slip together.', 'Nothing had reached the import yet. The overtime was still waiting to be signed off.'],
        ['The new manager never approved the hours, so they could not be paid.', 'She did approve them. The approval got no further than the inbox it was sent to.']
      ] },
    'm-cushion': { part: 'Pay run',
      q: 'Every bill was paid in full. Why did only the savings shrink?',
      yes: 'Less pay came in, and the overdraft topped up the bills. Savings only get what is left.',
      no: [
        ['The bills had gone up since the change of job, and they left less over for savings.', 'It was the pay that had shrunk, before any bill was taken out of it.'],
        ['The savings rule had been set to move a smaller amount after the change of job.', 'The rule was fine. It moves whatever is left, and there was less left.']
      ] },
    'm-save': { part: 'Savings link', was: 'kept losing transfers',
      q: 'Pay came in every month. Why did the savings only grow in some of them?',
      yes: 'Each transfer crosses a link to the savings company, and some were lost on the way.',
      no: [
        ['In some months there was too little left in checking, so the balance check held the money back.', 'The balance check let the transfer go every month. Some were lost after that, on the link.'],
        ['The savings app was keeping a little of each transfer for itself.', 'Whenever a transfer reached the app, all of it went into savings. In some months none reached the app.']
      ] },
    'm-card': { part: 'My limit',
      q: 'Both cards use the same account. Why was only hers declined, and only on some days?',
      yes: 'Her new card had a low daily limit. Past that, it was declined until the next day.',
      no: [
        ['On some days he had already spent most of the money in the account that they share.', 'His card was never declined, so the account had money. Only her card had the low limit.'],
        ['The chip in her new card only worked some of the time, so paying was hit or miss.', 'The card, the phone and the PIN all worked. Payments stopped when the day’s total went over the limit.']
      ] },
    'm-loan': { part: 'Transfer file',
      q: 'The bank shows every payment leaving. Why does the new lender say that none came?',
      yes: 'The old lender passed each payment on, but the file that carries them never went through.',
      no: [
        ['The new lender got the payments and put them on somebody else’s loan by mistake.', 'Nothing had reached the new lender, so there was nothing to put on any loan.'],
        ['The old lender took the payments, kept them, and never told the new lender about it.', 'The old lender did pass them on. They got stuck in the file between the two lenders.']
      ] },
    'm-rent': { part: 'Pay file',
      q: 'The bank set up a fresh autopay after the first late fee. Why was the rent late again?',
      yes: 'The payroll company sent the pay to the bank late, so the money was not there on the first.',
      no: [
        ['The bank copied a mistake from the old autopay into the new one when it set it up.', 'There was no mistake in either one. Both ran before the pay had landed.'],
        ['The hospital was running its whole payroll late, so all of the pay came in late.', 'The savings part of the same paycheck landed on payday. Only the part sent to checking was late.']
      ] }
  });

  // Offices and forms
  W.add({
    'o-passport': { part: 'Photo check',
      q: 'The fee was taken the same day. Why was there still no passport eight weeks later?',
      yes: 'The application was stuck at the photo check, and nothing is printed until it passes.',
      no: [
        ['The form was held up by the note she had added about her maiden name.', 'The form passed its check. Nobody had passed the photo yet, and that is the next step.'],
        ['The passport was printed and mailed, and then it was lost on its way to her house.', 'It was never printed. The print office was still waiting for the photo to pass.']
      ] },
    'o-queue': { part: 'Parking mail',
      q: 'No parking permits had gone out yet. How could they slow down dog tags and shop licenses?',
      yes: 'The parking renewals all came back through the front desk, and other work waited behind them.',
      no: [
        ['The dog desk and the business desk had lent their staff out to help with the parking permits.', 'Both desks were working as usual. Their requests were reaching them late from the front desk.'],
        ['The new ticket machine was slow, and it made every visit to the front desk take longer.', 'The front desk was working as it should. It was buried in parking renewals.']
      ] },
    'o-claim': { part: 'Shop outbox',
      q: 'The insurer logged the claim the next morning. What was it still waiting for?',
      yes: 'The body shop’s repair figures. They were ready, but the shop had never sent them.',
      no: [
        ['The body shop. It had the car for three weeks and had not worked out the cost yet.', 'The shop had worked out the cost. It just never sent the figures.'],
        ['Nothing. It had all it needed and was putting off the payout.', 'It never got the repair figures, and it cannot decide without them.']
      ] },
    'o-stamp': { part: 'Permit sign-off',
      q: 'No inspector went out all month. How were permits still being issued?',
      yes: 'The sign-off was passing every application, with or without a visit report.',
      no: [
        ['The fast track was still on for small jobs, so those could skip the inspector’s visit.', 'The fast track was off, and nothing came through it. The permits came through the normal sign-off.'],
        ['The inspectors were filing reports for visits that they had never made.', 'There were no reports at all. The sign-off passed the applications without them.']
      ] },
    'o-permit': { part: 'Plan review',
      q: 'The fee was taken and a reference number came back. Why was there no decision?',
      yes: 'The drawings reached the review team and then sat there without being checked.',
      no: [
        ['The drawings were lost in the mail on their way from one town hall building to the other.', 'The mail delivered them. They were waiting inside the review team.'],
        ['The planning office took the fee and never sent the drawings on.', 'The drawings did leave the planning office. They stopped at the review team, in another building.']
      ] },
    'o-name': { part: 'Tax office',
      q: 'The records office had the new name. Why did the voter roll still show the old one?',
      yes: 'Each office tells the next one, and the tax office never passed the change on.',
      no: [
        ['The court order had been filed wrong, so there was no new name for anyone to pass on.', 'The certified copy shows it was filed correctly. The ID office had the new name too.'],
        ['The election office was told of the change but did not update the roll.', 'It was never told. The news had stopped earlier, at the tax office.']
      ] },
    'o-mail': { part: 'Mail room',
      q: 'Why were some of the charity’s papers filed while others vanished?',
      yes: 'All of the mail reached the town hall, but the mail room there lost some of it.',
      no: [
        ['The post office was losing some of the letters before they reached the town hall.', 'Everything got to the town hall. Some of it was lost after that, in the mail room.'],
        ['The grants desk was throwing out papers that were filled in wrong.', 'The grants desk logged everything it was given. Some of the papers never got that far.']
      ] },
    'o-expense': { part: 'Approval cap',
      q: 'Some claims were paid and others came back. What made the difference?',
      yes: 'The amount. The cap in the new rules was low, so bigger claims were sent back.',
      no: [
        ['The receipts. The new portal could not read some of the scans they sent in.', 'The receipt check passed every claim it was given. Claims were sent back at the next step, the cap.'],
        ['The timing. Claims sent in late missed that week’s payment run.', 'Every claim was sent in on time. The ones that came back never got as far as the payment run.']
      ] }
  });

  // Budgets and bills
  W.add({
    'bd-twice': { part: 'Power site', was: 'was paying the bill a second time',
      q: 'She set up the bill once at her bank. Where did the second payment come from?',
      yes: 'From the power company’s website, which had an autopay of its own turned on.',
      no: [
        ['From the bank. Its bill pay service sent the very same payment out a second time.', 'The bank sent it once, the same as the phone bill. The second payment started at the power company’s website.'],
        ['From her bill pay list. She had typed the power company in twice.', 'It was on the list once, and one payment went out. The second one started at the power company’s website.']
      ] },
    'bd-hold': { part: 'Card holds', was: 'were tying up the money',
      q: 'The statement showed plenty of money. Why did the bank send payments back?',
      yes: 'The hotel and gas holds had tied up part of it, and held money cannot be spent.',
      no: [
        ['The rent check went in before the month’s pay had arrived, so there was too little.', 'The pay was already in checking. Part of the money was tied up by the card holds.'],
        ['The statement was out of date, and the money had already been spent.', 'The statement was right and the money was still there. Some of it was set aside and could not be used.']
      ] },
    'bd-split': { part: 'Sam\'s request', was: 'still asked for the old amount',
      q: 'The rent went up for both of them. Why did only Sam fall behind?',
      yes: 'The app raised what it asked Alex for, but went on asking Sam for the old amount.',
      no: [
        ['Sam was asked for the new amount, but his autopay went on sending the same old one.', 'He was never asked for more. His autopay paid exactly what the app asked for.'],
        ['Nobody had told the app that the rent went up, so Alex was paying the extra unasked.', 'The app had the new rent, and Alex’s request went up with it. Only Sam’s stayed the same.']
      ] },
    'bd-grace': { part: 'Pay amount', was: 'was only the minimum',
      q: 'Every payment was on time. Why was there interest this month?',
      yes: 'The autopay was sending only the minimum, so most of the balance was left to pay.',
      no: [
        ['The card bank was a few days late in recording the payment, and that cost her interest.', 'The statement marks the payment as on time. The trouble was how much was paid, not when.'],
        ['The new travel card charges interest even when the bill is paid in full.', 'The bill was not paid in full. To avoid interest, a payment has to be on time and cover the whole balance.']
      ] },
    'bd-stub': { part: 'Health plan', was: 'was taking too much',
      q: 'The salary was the same. Why did less money land in the bank?',
      yes: 'She had been moved to a health plan that costs more, and it came out of her pay.',
      no: [
        ['The city raised its payroll tax in January, and that took nearly all of the difference.', 'The tax went up only a little. The big drop came earlier on the stub, at the health plan.'],
        ['The new retirement company was taking a bigger share of her pay.', 'The amount left after retirement was still normal. It dropped at the next line, the health plan.']
      ] },
    'bd-card': { part: 'Saved card',
      q: 'The new card worked in shops. Why did the internet bill go unpaid?',
      yes: 'The autopay was still trying to charge the old card, which no longer worked.',
      no: [
        ['The card network was blocking any payment that went to the internet company.', 'A one-time payment with the new card goes through the same network, and it works.'],
        ['The payment arrived on time, but the billing desk forgot to record it on the bill.', 'No payment reached the billing desk. The charge was refused because the saved card was the old one.']
      ] },
    'bd-trial': { part: 'Cancel notice',
      q: 'She got an email saying the plan was canceled. Why did the charge come again?',
      yes: 'The app store was billing her, and the website’s message to cancel never reached it.',
      no: [
        ['The website sent her the email, but it kept its own plan running and went on charging her.', 'The plan on the website did end. She had signed up in the phone app, so the app store was billing her.'],
        ['The app store was told to cancel and went on charging her.', 'The app store was never told. The message from the website did not arrive.']
      ] },
    'bd-fees': { part: 'Pay app',
      q: 'His pay was the same as always. Why were the phone bill and the savings both low?',
      yes: 'A stuck transfer in the payment app had tied up part of the money in checking.',
      no: [
        ['A hold on his debit card had tied up part of the money in checking.', 'The debit card was holding nothing back. It was the payment app that had tied up the money.'],
        ['The phone bill was paid first, and it used up the money that was meant for savings.', 'Then the phone bill would have been paid in full. Both were low because something else took the money.']
      ] },
    'bd-w4': { part: 'Tax form', was: 'was filled in wrong',
      q: 'Tax came out of every paycheck. Why was there still a big bill at the end?',
      yes: 'Her form left out the household’s second job, so too little tax was taken each time.',
      no: [
        ['The payroll firm took enough tax each time, but it did not send all of it in.', 'It sent in everything it took. Too little was being taken in the first place.'],
        ['The tax office lost track of some of the payments after the payroll firm sent them in.', 'It recorded every payment it got. The payments were small because of what the form said.']
      ] },
    'bd-cap': { part: 'Payee list', was: 'had the contractor on it twice',
      q: 'The bank had not changed his daily limit. Why were transfers suddenly refused?',
      yes: 'The contractor was listed twice, and two payments every Friday went over the limit.',
      no: [
        ['There was not enough money in checking on Fridays to cover all of the transfers.', 'The balance was healthy. The transfers were refused because the day’s total was over the limit.'],
        ['The contractor’s weekly payment was too big to fit within the limit, even by itself.', 'One payment fits within the limit. The second copy of it is what pushed the day over.']
      ] },
    'bd-sync': { part: 'Import', was: 'was counting some purchases twice',
      q: 'The bank balance was right to the cent. Why did the budget keep swinging?',
      yes: 'The app took in some purchases twice, once as pending and once when they were final.',
      no: [
        ['The link to the bank was leaving some of the purchases out, different ones each month.', 'The link sent everything, at a steady pace. The trouble started when the app took the purchases in.'],
        ['The envelopes had been set up with the wrong amounts for gas and for eating out.', 'They rebuilt the envelopes twice and nothing changed. The numbers going in were already uneven.']
      ] },
    'bd-away': { part: 'Tax payee',
      q: 'Nothing had gone wrong yet. What would have happened while they were away?',
      yes: 'The tax payment would have gone to the tax office’s old bank details and come back unpaid.',
      no: [
        ['The rent would have come back unpaid, because the landlord had changed banks since then.', 'The rent went through when it was tested. The old bank details were the tax office’s.'],
        ['The tax payment would have stayed on hold and never been sent.', 'It would have been sent on its date. The trouble was where it was being sent.']
      ] }
  });

  // Month end
  W.add({
    'hmn-dues': { part: 'Routing number',
      q: 'The dues were paid every month. Why was the family’s card being charged?',
      yes: 'The club’s number for the family’s bank was out of date, so the card paid the dues instead.',
      no: [
        ['The card company was charging a fee every month for keeping an unused card on file.', 'The card was being used. It paid the dues every month, because the bank payment failed every month.'],
        ['The family was paying its dues twice every month, once from the bank and once by card.', 'Nothing ever came from the bank. Every request for the dues came back, and the card was the only thing paying.']
      ] },
    'hmn-truck': { part: 'Fee setting',
      q: 'The card sales were right. Why did too little reach the bank, and only on weekdays?',
      yes: 'The card company took out its fees first. On market days the cash covered the gap.',
      no: [
        ['The weekday helper was keeping some of the money back at closing time.', 'The slips matched the sales. The money was all there until the card company took its fees.'],
        ['The card reader was missing some of the sales that were made during the week.', 'Each day’s sales were sent in complete. The money only dropped after that, when the fees came out.']
      ] },
    'hmn-escrow': { part: 'Tax estimate',
      q: 'They made up the gap last year. Why did the same letter come back?',
      yes: 'The monthly share was still based on the tax for an empty lot, so it was too small.',
      no: [
        ['The loan company was keeping some of the money that had been set aside for the two bills.', 'All of it went to the bills. There was too little of it, because the tax estimate was too low.'],
        ['The account was also paying for flood insurance, which the couple do not have.', 'The flood bill was taking nothing out. Too little was going in.']
      ] },
    'hmn-garden': { part: 'Garden items',
      q: 'The garden register was brand new. Why did it make the same mistake as the old one?',
      yes: 'Its lists were copied from the old one, which had the herb pots down as untaxed food.',
      no: [
        ['It was set to the wrong tax rate for the things that they sell out in the garden center.', 'The rate was right. Some plants were never taxed because they were listed as fresh food.'],
        ['It was getting the wrong prices from the server that both of the registers share.', 'The garden sales came out right, so the prices were fine. Only the tax was wrong.']
      ] },
    'hmn-lab': { part: 'Reversal',
      q: 'The clinic paid the lab the right amount. Why did the report show about double?',
      yes: 'The estimate from March was still in the books, and the real bill went in on top of it.',
      no: [
        ['The lab’s bill had been paid twice in April, and only one of the payments showed at the bank.', 'The bank shows everything that was paid, and it matches the invoices. The extra was only in the books.'],
        ['The lab had raised its prices in April, so the same tests cost the clinic far more.', 'The April invoices looked like any other month. The extra was added when the books were closed.']
      ] },
    'hmn-cutoff': { part: 'Card batch',
      q: 'The money for the whole year matched the bank. What was still wrong?',
      yes: 'The card sales were dated a day late, so December 31 was counted in the new year.',
      no: [
        ['The card company was paying the shop a little less than it had sold over the whole year.', 'The amounts were right. It was the dates on the card sales that were wrong.'],
        ['The cash went in the night drop after hours, so it was dated a day late.', 'The cash was dated on the right day. Only the card sales were late.']
      ] }
  });

  // Grammar and editing
  W.add({
    'gr-their': { part: 'their',
      q: 'The start of the email read fine. Why did the end trip people up?',
      yes: '“Their” means it belongs to them. The email meant “they’re”, short for “they are”.',
      no: [
        ['It needed “there”, because the movers were still at some other place when they called.', '“There” points to a place. The email says that the movers are late, so it needs “they are”.'],
        ['It said that somebody was running late, but it did not say who.', 'It was clear that it was the movers. “Their” sounds just like “they’re”, but it is a different word.']
      ] },
    'gr-whom': { part: 'who',
      q: 'What made the part between the commas sound wrong?',
      yes: 'You would say “critics ignored her”. The word that goes with “her” is “whom”.',
      no: [
        ['It said just “critics”, and it needed to say “the critics” to be clear.', '“Critics” works without “the”. The word before it was the trouble.'],
        ['It said “who” when it needed “which”, because it only adds a detail.', '“Which” is for things. A poet is a person, so the choice is between “who” and “whom”.']
      ] },
    'gr-tense': { part: 'sweeps',
      q: 'The day manager knew what the crew had done. Why did the second half sound off?',
      yes: '“Unloaded” is about last night, but “sweeps” sounds as if it is happening now.',
      no: [
        ['A crew is several people, so the log needed to say “sweep” and not “sweeps”.', '“The crew sweeps” is fine by itself. The trouble is that the work was done last night, so it needs “swept”.'],
        ['“Before sunrise” seemed to say when the truck came, and not when the dock was swept.', 'It comes right after the dock, where it belongs. The trouble was “sweeps”.']
      ] },
    'gr-box': { part: 'are',
      q: '“Parts are” sounds fine. Why was “are” wrong in this note?',
      yes: 'The note is about the box, and there is only one box.',
      no: [
        ['“Are” would be right if “of parts” were cut.', 'Then it would say “The box are on the bench”, and that is still wrong. “Of parts” only says what is in it.'],
        ['The box was put there earlier, so the note needed “was”.', 'The box is still on the bench, so the note needs “is”. “Are” was wrong because there is one box.']
      ] },
    'gr-its': { part: 'it\'s',
      q: 'Spell check found nothing. Why did the clause still read wrong?',
      yes: '“It’s” means “it is”. The latch belongs to the gate, and for that the word is “its”.',
      no: [
        ['The word “if” made it sound as if the landlord might not do the repair.', '“If” is right. The landlord promises to fix the gate if the latch breaks. The trouble was the next word.'],
        ['The apostrophe was in the wrong place. To show belonging, it has to go after the “s”.', '“Its” has no apostrophe at all when it means that something belongs to it.']
      ] },
    'gr-pronoun': { part: 'she', was: 'was unclear',
      q: 'Every word was spelled right. Why did two cooks picture two different mornings?',
      yes: '“She” could be either of them, so each cook had to guess who gave the apron.',
      no: [
        ['It said “an apron”, so nobody could tell whose apron was being handed over.', 'Whose apron it was does not change the story. Nobody could tell who was giving it to whom.'],
        ['It never said who the two people were, so each cook had to fill in the names.', 'It names them both, the chef and the baker. The trouble was which of them “she” meant.']
      ] },
    'gr-redund': { part: 'will return back', was: 'said the same thing twice',
      q: 'The memo is clear and nothing is misspelled. Why did it sound like too much?',
      yes: '“Return” already means “give back”, so “return back” says the same thing twice.',
      no: [
        ['“By Friday” repeats “starting today”, so the memo gives the date twice.', 'One says when to start and one says when to finish. The repeat was “return” and “back”.'],
        ['It never said which forms were the old ones, so people had to go back and read it again.', 'The complaint was that it said too much, not too little. “Back” adds nothing to “return”.']
      ] },
    'gr-only': { part: 'only', was: 'was in the wrong place',
      q: 'Every word on the sign was a good one. How did it end up with the wrong rule?',
      yes: '“Only” limits the word after it. Here that was “bring”, and it was meant for the days.',
      no: [
        ['It said “Members” and never said what people had to be members of.', 'On a sign at the pool gate, that is clear. The trouble was where “only” stood.'],
        ['“On weekends” came too late, after most people had already stopped reading the sign.', 'The end is the right place for it. “Only” had to move there too: “only on weekends”.']
      ] },
    'gr-dangle': { part: 'after reviewing',
      q: 'The date was right. Why did “last week” seem to be the trouble?',
      yes: 'The sentence never says who did the reviewing, and that upset the words around it.',
      no: [
        ['“Last week” belonged at the start, before the reader gets to the decision.', 'It reads well where it is, once the sentence says who reviewed the file.'],
        ['The board looked at the file this week, so “last week” was right for only half of it.', 'The review came before the vote, and the vote was last week. What was missing is who did it.']
      ] },
    'gr-dropped': { part: 'for order.',
      q: 'People could follow the letter. Why did it sound as if a machine wrote it?',
      yes: 'A small word was missing: it said “thank you for order”, without “your”.',
      no: [
        ['The gift card line was off, so the letter jumped from one thing to another.', 'The letter reads well without that line. The trip came before it, in the thank you.'],
        ['“It ships by Monday” did not say what it was that was being shipped.', 'It is clear that it is the order. The trouble was in the line before that.']
      ] },
    'gr-splice': { part: 'at nine,',
      q: 'The hours and the spelling were right. Why did the sign make her pause every time?',
      yes: 'Two full sentences were joined by a comma, and that is too weak to hold them.',
      no: [
        ['“It closes” could have been about the door or about the library itself.', '“It” can only be the library here. She paused just before that, at the comma.'],
        ['The comma was one too many. The sign would read well with nothing there at all.', 'With nothing there, the two sentences would run together. They need more than a comma, such as “and”.']
      ] },
    'gr-runon': { part: 'and then bake',
      q: 'Each step on the card was clear. Why did the cousin lose her place?',
      yes: 'One sentence ran from the flour to the oven, with no place to stop and rest.',
      no: [
        ['The eggs were in the wrong step, so the order of the baking was mixed up.', 'The eggs go in with the flour, and that part read smoothly. The trouble came later.'],
        ['The card left out a step between stirring in the milk and putting it in the oven.', 'No step was missing. There were three, all joined up in one long sentence.']
      ] }
  });

  // Final proof
  W.add({
    'hgr-either': { part: 'carry',
      q: 'The manager checked the verb against the twins. Why was “carry” still wrong?',
      yes: 'With “or”, the verb goes with the nearer name, and Dana is only one person.',
      no: [
        ['Twins count as one pair, so “carry” was wrong for them as well as for Dana.', 'Twins are two people, and “the twins carry” is right. It is Dana who changes the verb.'],
        ['The notice names three people, and “carry” can only be used for two of them.', '“Carry” works for any number above one. With “or”, only the nearer name counts, and that is one person.']
      ] },
    'hgr-often': { part: 'often',
      q: 'The office had already reworded the price. Why did the argument come back?',
      yes: 'Nobody could tell if “often” was about docking or about paying the lower price.',
      no: [
        ['“Pay half” still did not say half of what, so people could read it their own way.', 'The sign says “half the rate”. The argument was about which boats get it.'],
        ['The summer line was off, so nobody knew which months the lower price was for.', 'People were not arguing about the months. They were arguing about which boats “often” meant.']
      ] },
    'hgr-tenants': { part: 'paying late,',
      q: 'Why did a tenant who always pays on time think that he owed money?',
      yes: 'The commas turned “paying late” into a side remark, as if every tenant did it.',
      no: [
        ['“Ten dollars a day” sounded like part of the rent, which everybody has to pay.', 'The amount was clear. What the line got wrong was who has to pay it.'],
        ['The line said “Tenants” and gave no names, so nobody knew who was meant.', 'It needs no names. Without the commas, “tenants paying late” means only the ones who are late.']
      ] },
    'hgr-blurb': { part: 'to underrate',
      q: 'Six people read the line and smiled. What had they all missed?',
      yes: 'It says that no rating is too low for the book. It only sounds like praise.',
      no: [
        ['It never says who the book is for, and that is the first thing a buyer wants to know.', 'A longer version adds that. The line on the cover was wrong even without it.'],
        ['“Impossible” is too strong a word to use about a cookbook, even as praise.', '“Impossible to overrate” would have been real praise. It was “underrate” that turned it around.']
      ] },
    'hgr-list': { part: 'and greet',
      q: 'Nothing was misspelled. What made the teacher trip every time?',
      yes: 'The first two jobs start with “to”, and the third is just “greet”.',
      no: [
        ['The part about the doors made the sentence too long to read in one go.', 'The doors read fine. She had already tripped before that, at “and greet”.'],
        ['Three jobs are too many for one sentence, so the last one gets lost.', 'Three are easy to follow when they all start the same way. These did not.']
      ] }
  });

  // The logic bench
  W.add({
    'lg-start': { part: 'Start wire',
      q: 'The start button itself was fine. Why did pressing it do nothing?',
      yes: 'The wire from the button was broken, so the conveyor never got the start signal.',
      no: [
        ['The guard was not quite closed, so the conveyor was not allowed to run until it was.', 'The guard lamp was lit, so the guard’s signal was getting through. The button’s signal was the missing one.'],
        ['The old motor had finally worn out, so it did not move when it was switched on.', 'No power ever reached the motor. With no start signal, it was never told to run.']
      ] },
    'lg-door': { part: 'Outer latch',
      q: 'Both doors were latched. Why did the buzzer keep going?',
      yes: 'The buzzer sounds until both doors report in, and the outer door’s switch had failed.',
      no: [
        ['The buzzer had stuck on, and it would have sounded whatever the two doors did.', 'The buzzer was doing its job. The outer door was not reporting in, so it was being told to sound.'],
        ['The inner door was pulled shut, but the latch on it had not quite caught.', 'The lamp over the inner door was lit, so that latch was fine. The outer door was the silent one.']
      ] },
    'lg-drive': { part: 'Door contact', was: 'no longer let power through',
      q: 'Both lamps on the panel were lit. What was the fan drive still waiting for?',
      yes: 'A go-ahead from the cabinet door. Its contact did not see that the door was shut.',
      no: [
        ['More power. There was enough to light a lamp, but not enough to run a big exhaust fan.', 'The power after the main switch was normal. The drive had that, and it had the run signal.'],
        ['Nothing. It had all it needed, and the drive itself had failed.', 'The drive needs three things and had only two. The door contact had been knocked out of line.']
      ] },
    'lg-hall': { part: 'Front wire',
      q: 'The lamp was new and the front switch was on. Why was the hall still dark?',
      yes: 'The wire from the front switch was broken, so its signal never got to the light.',
      no: [
        ['The relay box in the ceiling had failed, so neither of the two switches could work.', 'The back switch works the light through the same box. Only the front switch could not reach it.'],
        ['The back switch was off, and both of them have to be on for the light to work.', 'Either switch can turn the light on by itself. The front one was on, but its wire was broken.']
      ] },
    'lg-backup': { part: 'Changeover',
      q: 'The battery was good. Why did the light go out when the breaker was switched off?',
      yes: 'The relay that picks the supply was told to move over to the battery, and did nothing.',
      no: [
        ['The charge gauge was wrong, and the battery had really been flat for some time.', 'The battery’s power was normal right up to the relay. The relay never used it.'],
        ['Nothing told the relay that the supply was gone, so it stayed where it was.', 'The signal did get to the relay. The relay took no notice of it.']
      ] },
    'lg-stairs': { part: 'Control box',
      q: 'The upper switch was working. Why did the light take no notice of it?',
      yes: 'The box in the ceiling got the upper switch’s signal but only followed the lower one.',
      no: [
        ['The wire from the upper switch was broken, so its signal never got as far as the box.', 'The upper switch’s signal did reach the box. The box did nothing with it.'],
        ['A light like this only changes when both of the switches are moved together.', 'Moving either one is meant to change the light. Here only the lower one did.']
      ] },
    'lg-twohand': { part: 'Two-hand relay',
      q: 'Nobody touched the right button. Why did the blade come down?',
      yes: 'The two signals were touching inside the relay, so one button looked like both.',
      no: [
        ['The right button was jammed on, so the relay saw it as pressed all the time.', 'The right button was sending nothing. The relay was getting the left button’s signal on both sides.'],
        ['The relay was only listening to the left button and took no notice of the right one.', 'Then the right button would do nothing by itself. But it brings the blade down too.']
      ] },
    'lg-level': { part: 'Level sensor',
      q: 'The tank was full. Why did the pump keep filling it?',
      yes: 'The sensor said there was less water than there was, so the control kept filling.',
      no: [
        ['The control was broken, and it ran the pump whatever the sensor was telling it.', 'The control did the right thing with the number it was given. The number was wrong.'],
        ['The float was stuck down at the bottom, so the sensor never saw the water come up.', 'The float had risen with the water. The sensor it moves was the part that read low.']
      ] },
    'lg-probes': { part: 'Probe C',
      q: 'The display was right and the batches were fine. Why was the warning lamp on?',
      yes: 'One probe had gone dead. The lamp warns when the three of them do not match.',
      no: [
        ['The lamp was faulty, and it was warning about a problem that was not there.', 'The lamp was right. Probe C was dead, and the display looked fine because it follows the other two.'],
        ['One probe was reading a little high, so the three of them did not match any more.', 'Probe C was not reading high. It was sending nothing at all.']
      ] },
    'lg-press': { part: 'Clamp wire',
      q: 'The guard, the oil, the clamp and the key all looked right. Why would the press not run?',
      yes: 'The clamp’s sensor was working, but the wire that carries its signal was broken.',
      no: [
        ['The key switch was loose and worn, and its signal kept dropping out.', 'The key’s signal was arriving as it should. The clamp’s signal was the missing one.'],
        ['All four signals arrived as they should, but the motor of the press had burnt out.', 'Only three of them arrived. No power was ever sent to the motor.']
      ] },
    'lg-guard': { part: 'Interlock',
      q: 'The press had run all month without trouble. What had nobody noticed?',
      yes: 'It would keep running with the side door open. The interlock ignored that door.',
      no: [
        ['The switch on the side door was stuck, and it always said that the door was shut.', 'The switch was right. Its signal went away when the door opened, and the interlock ignored that.'],
        ['The press would run with the guard up, as long as the side door was shut.', 'Lifting the guard did stop it. Opening the side door was the one thing that did not.']
      ] }
  });

  // Plant floor
  W.add({
    'hlg-reset': { part: 'Contactor K2',
      q: 'The safety relay was brand new. Why did it refuse to arm?',
      yes: 'One of the two contactors had welded shut, and the relay will not arm until it lets go.',
      no: [
        ['The new relay had the same fault as the old one, so swapping it made no difference at all.', 'Neither relay had a fault. Both were refusing because a contactor was still pulled in.'],
        ['The emergency stop was still pushed in, so the relay was being told to stay off.', 'The stop lamp was lit, so the emergency stop was out and its signal was arriving.']
      ] },
    'hlg-handauto': { part: 'Mode selector',
      q: 'The key was on auto and nobody was calling for water. What kept the pump running?',
      yes: 'The hand start was still on, and it was getting through even with the key on auto.',
      no: [
        ['The float was hung up, so it was still asking for water with the outside tank full.', 'The float was asking for nothing. It was the hand start that was still on.'],
        ['The key pointed to auto, but the switch behind it was still stuck on hand.', 'The key was sending the right thing for auto. The two sides were touching inside the selector.']
      ] },
    'hlg-monitor': { part: 'Transformer',
      q: 'Two new voltage monitors did not help. Why did each one keep cutting out?',
      yes: 'The voltage was too high. The transformer was still set up for the old building.',
      no: [
        ['The monitors were a poor make, and each of them wore out after about a day.', 'There was nothing wrong with the monitors. They cut out because the voltage was too high.'],
        ['The voltage was fine, as the screen showed, so there was a loose wire somewhere.', 'The screen has its own supply that evens things out. What went into that supply was too high.']
      ] },
    'hlg-spare': { part: 'Voter',
      q: 'Two transmitters are supposed to be enough. Why did unplugging one put the burner out?',
      yes: 'The voter was not counting C, so with A unplugged it had only B left to go on.',
      no: [
        ['Transmitter C had failed some time ago, and nobody had noticed it until now.', 'C was reading the water, and its signal got to the voter. The voter did not count it.'],
        ['The water in the drum was low, so the burner was right to go out when it did.', 'The sight glass showed a normal level the whole time, and both B and C saw the water.']
      ] },
    'hlg-valves': { part: 'Reject wire',
      q: 'The reject valve was switched off. How did its wire make two other valves weak?',
      yes: 'The reject wire was touching the frame and pulled down the voltage all five wires share.',
      no: [
        ['It did not. The two valves are the same age, and they wore out at the same time.', 'Both valves were fine. They were weak because too little voltage was reaching them.'],
        ['The supply was too small, and one more valve was more than it was able to feed.', 'The reject valve was off and using nothing. The supply was normal. The bad wire pulled it down after the fuse.']
      ] },
    'hlg-speed': { part: 'Right wire', was: 'was picking up electrical noise',
      q: 'A meter read the same on both lines. Why did only the right one surge?',
      yes: 'The right line’s speed wire was picking up noise, which does not show on a meter.',
      no: [
        ['The dial that sets the speed for both lines was sending out an uneven signal all day.', 'The left line runs from the same dial, and it was smooth.'],
        ['The spare drive they put in had the very same fault as the one they took out.', 'Neither drive had a fault. The drive was following a noisy speed signal.']
      ] }
  });
})(typeof window !== 'undefined' ? window : globalThis);
