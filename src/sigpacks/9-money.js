/* Signal set: Money at home. Household money on the process skin, in the made-up town of Riverton, easiest first.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, questions? }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'm-rent': 'A nurse in Riverton rents a flat on the east side. In the spring the hospital moved its payroll to a new company, and nothing else changed. Since then the rent autopay on the first of the month has gone out late twice, and the landlord added a late fee both times. After the first fee the bank deleted the autopay and set it up fresh. The part of each paycheck that goes to savings still lands on payday.',
    'm-refund': 'A shopper in Riverton took a jacket back to a store in the mall and was refunded to the card she paid with. The till printed a refund slip, and the store manager signed it. Two weeks later nothing has appeared on her bank statement. She is sure the store simply kept the money.',
    'm-debit': 'A family in Riverton moved their everyday account to a new bank last month, using the free switching service. The rent and the phone bill went out from the new account as usual. Then the gym wrote to say this month\'s membership payment had bounced. The gym wants a fee for the failed payment.',
    'm-save': 'A young couple in Riverton set up an automatic transfer: every payday a fixed amount moves from checking into a savings pot. For a year the pot grew like clockwork. This spring some months the money moves and some months it does not, though pay arrives every time. The bills are all paid on time.',
    'm-tax': 'A freelancer in Riverton filed a tax return in February and was promised a refund within six weeks. It is now May. The tax office website shows the return as received. A neighbor who filed the same week has had her refund for a month. The freelancer blames the online filing app.',
    'm-overtime': 'A warehouse worker in Riverton did forty hours of overtime over the holiday rush. The timeclock logged every hour, and the base pay arrived as usual. In the spring the warehouse was split into two teams, and overtime now needs a sign-off from the new team manager. The pay slip shows no overtime line at all.',
    'm-cushion': 'A nurse in Riverton moved to a new hospital in January, on the same salary. Since then the bills have gone out on time every month, and the bank app shows no missed payments. The savings pot, which used to fill nicely, now gets only small amounts. The new account has an overdraft cushion that tops up any bill the balance cannot cover.',
    'm-card': 'A couple in Riverton share one bank account with a card each. Last month the bank sent them both replacement cards with new numbers. Since then about one shop payment in three on her card is declined at the till, and then the next one works. His card has not been declined once.',
    'm-loan': 'A homeowner in Riverton got a letter in March: the mortgage had been sold to a new lender, and payments sent to the old lender would be passed on for a while. The autopay still goes to the old lender, as the letter said it could. The bank statement shows each payment leaving on time. The new lender has now sent a late notice and a fee.'
  };
  var QUESTIONS = {
    'm-cushion': [['Did your pay change with the new job?', 'The salary is the same as before.'], ['Has the overdraft cushion been used?', 'The app shows it topping up a bill now and then.']],
    'm-rent': [['When did it start?', 'In May, the first payday after the hospital changed payroll companies.'], ['Did the bank find anything?', 'They said the autopay looked fine and set it up again anyway.']],
    'm-refund': [['Did the store give you anything in writing?', 'A refund slip from the till, signed by the manager.'], ['Has anything else gone onto the card since?', 'Yes, a grocery payment last week went through fine.']],
    'm-debit': [['When did you switch banks?', 'Five weeks ago, through the free switching service.'], ['Did the other bills go out?', 'Rent and the phone bill both went out on time.'],
      ['Was the gym payment set up by you or by the gym?', 'The gym collects it from my account each month. I signed a form when I joined.']],
    'm-save': [['Does pay always arrive on the same day?', 'Yes, the last working day of the month, every month.'], ['Did anything change this spring?', 'The bank moved us to its new app, and we linked the savings pot again.']],
    'm-overtime': [['Did your manager approve the overtime?', 'Yes, she says she approved it in the new system the same week.'], ['Has overtime ever been paid before?', 'Every year, until this spring.']],
    'm-card': [['When did it start?', 'Right after the new cards came.'], ['Is it big payments or small ones?', 'Any size. A coffee can be declined and a big shop can go through.']],
    'm-loan': [['What did the letter say to do?', 'Keep paying the old lender for now, and it would be passed on.'], ['Has any payment reached the new lender?', 'They say not one.']],
    'm-tax': [['How did you file?', 'With the online filing app, the same one as last year.'], ['Did you get a letter from the tax office?', 'No letter at all. The website just says received.']]
  };
  var MOVES = { 'm-refund': 'walk', 'm-debit': 'neighbor', 'm-save': 'shape', 'm-tax': 'split', 'm-overtime': 'twoneeds', 'm-cushion': 'hidden', 'm-card': 'compare', 'm-loan': 'ports', 'm-rent': 'upstream' };
  // Planned grade (docs/plan-shops.md section 3).
  var GRADES = { 'm-refund': 1, 'm-debit': 2, 'm-tax': 2, 'm-overtime': 2, 'm-cushion': 2, 'm-save': 3, 'm-card': 3, 'm-loan': 3, 'm-rent': 4 };
  function job(id, says, rig, more) {
    rig.skin = 'process';
    var j = { id: id, skin: 'process', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more && more.herring) j.herring = more.herring;
    if (more && more.decoy) j.decoy = more.decoy;
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (more && more.compare) rig.compare = 1;
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'm-rent': ['Why a fresh autopay can still bounce',
      'An autopay pulls money from checking on a set day. It only works if the pay has already landed. Payroll companies send a pay file to the bank a few days ahead, and the bank clears it before the money shows in the account.\n\n' +
      'Here the savings split from the same paycheck arrived on time, so the employer and the payroll run were fine. The money for checking was already late where the new payroll company handed it on, so the autopay ran before the pay had cleared. Setting up the autopay again changed nothing: the next month it ran early again.\n\n' +
      'In a made-up town with made-up rules, the fix is to ask payroll when their file reaches the bank, or to move the autopay to a day or two after payday. This is practice, not advice.'],
    'm-refund': ['How a card refund travels',
      'A card refund makes the same trip as a purchase, backward. The store till records it and prints a slip. The store bank, which handles its card payments, sends it to the card network, such as Visa or Mastercard. The network passes it to the bank that issued your card, and that bank puts it on your statement. Each step can take a few working days.\n\n' +
      'Here the refund had stopped at the card network, so the slip was real and the store had sent the money, but it never reached the bank. The slip proves only the first step. A careful shopper asks the store for the reference number on the refund, which lets each bank trace it, and then asks their own bank to look for it. The fault sits between the last place the money is seen and the first place it is missing.\n\n' +
      'Keep refund slips. If a refund never arrives, your card issuer can open a dispute on your behalf.'],
    'm-debit': ['Who pushes and who pulls a payment',
      'Money leaves an account in two ways. A standing order is pushed: you tell your bank to send a set amount on set dates, as with the rent here. A collection, called a direct debit in some countries and an automatic debit in others, is pulled: the company asks your bank for the money, and your bank pays only if it holds a signed permission, the mandate, for that company.\n\n' +
      'When the account moved, the switching service copied the rent order but not the gym mandate. The gym asked for its fee, the new bank had no permission on file, and the payment bounced. The rent going out on time proved the account had money and was working. A careful customer asks the new bank to list the mandates it holds and sets up the missing one again.\n\n' +
      'In the first month after switching banks, check every regular payment once as it goes out. Ask the gym to waive the fee if the bank confirms the gap.'],
    'm-tax': ['Why received is not the same as processed',
      'A tax return passes through several stages. The filing app uploads it, and the website shows it as received as soon as the upload arrives. Intake files it, an identity check confirms who sent it, and assessment works out what is owed or refunded. Only then do payments send the money to the bank details on file.\n\n' +
      'This return had stopped at assessment. Returns can be held there for a closer review, for example when a figure does not match what an employer or a bank reported. The received status proved the app and the upload had worked, so the app was not to blame. The neighbor\'s refund proved the payment side was running. A careful filer checks the tax office\'s refund tracker for the exact stage, and calls once the promised time has passed.\n\n' +
      'Open and answer tax office letters promptly. A held return often waits on one question to the filer.'],
    'm-overtime': ['How overtime gets approved',
      'The timeclock records every hour. Base hours go straight to pay. Overtime waits for a sign-off: it needs both the logged hours and the manager approval, which arrives through an approval inbox. Once both are in, the payroll import adds the overtime to the pay slip.\n\n' +
      'After the warehouse split into two teams, the new manager\'s approvals went to an inbox nobody was processing, so the sign-off never got its second piece. The hours were logged, the base pay worked, and the payroll import was fine, since it carried base pay as usual. A worker asks payroll whether the overtime arrived approved. If not, the gap lies between the manager and the sign-off.\n\n' +
      'Keep your own record of hours worked. In the US, most hourly workers must be paid for overtime they work, even when it was not approved in advance.'],
    'm-cushion': ['How an overdraft can hide a smaller paycheck',
      'Pay comes from the employer in the pay run and lands in checking. Bills are paid from checking, and an overdraft cushion tops up any bill the balance cannot cover, so the bills look paid in full whatever arrives. A savings rule then moves what is left to the savings pot. Only the savings show how much really came in.\n\n' +
      'The new job had the same salary, but less arrived in each pay run. A new employer can withhold more tax or take different deductions for benefits or a pension, so take-home pay can drop on the same salary. The overdraft quietly covered the gap, and the savings rule had little to move. The rule itself was fine. A careful saver compares an old pay slip with a new one, line by line: gross pay, each deduction, and net pay.\n\n' +
      'An overdraft that covers bills every month is borrowing, and it usually costs interest or fees. Check whether it is being used.'],
    'm-save': ['How an automatic savings transfer works',
      'Pay lands in checking, and the bills go out from there. On payday a rule in checking sends a fixed amount on through a link to the savings app, which files it into the savings pot. The rule, the link and the app each have to work every month for the pot to grow.\n\n' +
      'The link between the bank and the savings app was dropping transfers now and then, so some months the money arrived and some months it did not. A monthly pattern like that is a link that drops items, not one that is broken. A careful saver lines up the checking statement against the pot history for each month. Money that left checking but never arrived points at the link. Money that never left points at the rule.\n\n' +
      'Look over your savings once a month. A missed transfer is easy to fix when it is fresh and easy to miss for a year.'],
    'm-card': ['How each card can have its own limit',
      'Two cards can draw on one account. Each purchase goes from the card reader in the shop through the card network to the bank, which checks the account balance and the card\'s own limits before approving. Many banks let each card have its own spending limits, such as a daily cap, separate from the account.\n\n' +
      'The replacement card had come with a lower spending limit, so her payments were declined whenever they went over it, and the next smaller one worked. His card, on the same account and the same network, never failed, which proved the account and the network were fine. A careful cardholder checks the card limits in the banking app, or asks the bank for the reason code on a declined payment. The bank records why every payment was declined.\n\n' +
      'When a new card arrives, check its limits and settings. They do not always copy over from the old one.'],
    'm-loan': ['How a mortgage payment follows a loan sale',
      'When a mortgage is sold or moved to a new servicer, payments sent to the old one are passed on for a while. Autopay sends the money from checking. The old lender\'s lockbox receives it, forwarding passes it on, and a transfer file carries it to the new lender, whose intake posts it to the loan account.\n\n' +
      'The payments left on time and reached the old lender, but the transfer file never carried them across. The new lender saw nothing and marked the loan late. Its own intake was working, and it was not the one losing the money. A careful homeowner gathers proof that each payment left, asks the old lender to confirm it was received and forwarded, and asks both to trace the transfer.\n\n' +
      'In the US, for 60 days after a servicing transfer, a payment sent on time to the old servicer cannot be treated as late. Point to that if a fee is charged, and update the autopay to the new lender.']
  };

  SC.addSet({ id: 'money', area: 'Office and money', title: 'Money at home',
    blurb: 'Refunds, bills and savings in the made-up town of Riverton. These are made-up rules; real banks and rules vary.', jobs: [

    // 1. The slip proves the store sent it; walk the path from the store to the statement.
    job('m-refund', [['Statement', 'dark'], ['Refund slip', 'steady']], { title: 'The refund never came',
      story: 'The store till printed a signed refund slip two weeks ago, but nothing is on my statement. The store must have kept the money.',
      parts: [p('supply', 0, 1, 'Store till'), p('meter', 1, 0, 'Refund slip', [0]), p('wire', 1, 1, 'Store bank', [0]), p('wire', 2, 1, 'Card network', [2]),
        p('wire', 3, 1, 'My bank', [3]), p('load', 4, 1, 'Statement', [4])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'In Riverton a card refund starts at the store till, which prints a refund slip. The store\'s bank sends the refund on to the card network. The card network passes it to the bank that issued the card. That bank puts it on the statement.',
        modules: {},
        parts: { 0: 'Store till: issues the refund.', 1: 'Refund slip: shows what the till sent.', 2: 'Store bank: the bank that takes the store\'s card payments.',
          3: 'Card network: carries payments and refunds between the two banks.', 4: 'My bank: the bank that issued the card.', 5: 'Statement: what reaches the account.' },
        notes: ['Tip: a receipt proves the first step only. Walk the path from there, one handoff at a time.',
          'Symptom: refund slip issued, nothing on the statement. Check each handoff between the store and the statement.'] } },
      { herring: 'Store till' }),

    // 2. Rent goes out of the same account, so the account and the bank are cleared; only the gym's own path is left.
    job('m-debit', [['Gym', 'dark'], ['Landlord', 'steady']], { title: 'The gym payment bounced',
      story: 'Since I switched banks the gym says its monthly payment bounced, but the landlord got the rent on time from the same account. The gym must have made a mistake.',
      parts: [p('supply', 0, 1, 'New account'), p('wire', 1, 1, 'Debit list', [0]), p('wire', 2, 0, 'Rent order', [1]), p('load', 3, 0, 'Landlord', [2]),
        p('wire', 2, 2, 'Gym mandate', [1]), p('wire', 3, 2, 'Collection', [4]), p('wire', 4, 2, 'Clearing', [5]), p('wire', 5, 2, 'Gym bank', [6]), p('load', 6, 2, 'Gym', [7])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'In Riverton the new account holds every payment that goes out. The debit list keeps each standing order and each collection the account allows. The rent goes out as a standing order. The gym collects its fee under a mandate, a signed permission that the switching service copies to the new bank. Each month the collection passes through clearing to the gym\'s bank and on to the gym.',
        modules: {},
        parts: { 0: 'New account: the account after the switch.', 1: 'Debit list: every payment the account allows.', 2: 'Rent order: the standing order for the rent.',
          3: 'Landlord: receives the rent.', 4: 'Gym mandate: the permission for the gym to collect.', 5: 'Collection: the monthly request for the fee.',
          6: 'Clearing: carries collections between banks.', 7: 'Gym bank: the bank that holds the gym\'s account.', 8: 'Gym: receives the membership fee.' },
        notes: ['Tip: a payment that works from the same account clears everything it shares with the one that does not.',
          'Symptom table: one collection refused after a bank switch, others fine. Causes: its permission, its route, or the payee.'] } },
      { herring: 'Gym' }),

    // 3. The website proves the return arrived; split what lies between it and the refund.
    job('m-tax', [['Refund', 'dark'], ['Received', 'steady']], { title: 'Where is the tax refund',
      story: 'The tax office website says my return was received in February, but no refund has come. My neighbor has had hers for a month. It must be the filing app.',
      parts: [p('supply', 0, 1, 'Filing app'), p('wire', 1, 1, 'Upload', [0]), p('meter', 2, 0, 'Received', [1]), p('wire', 2, 1, 'Intake', [1]), p('wire', 3, 1, 'ID check', [3]),
        p('wire', 4, 1, 'Assessment', [4]), p('wire', 5, 1, 'Payments', [5]), p('wire', 6, 1, 'Bank details', [6]), p('load', 7, 1, 'Refund', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'In Riverton a tax return is filed through an app and uploaded to the tax office. The website shows it as received as soon as the upload arrives. Intake files it, an identity check confirms who sent it, and assessment works out what is owed. Payments then send the refund to the bank details on file.',
        modules: {},
        parts: { 0: 'Filing app: prepares and sends the return.', 1: 'Upload: carries the return to the tax office.', 2: 'Received: the status shown on the website.',
          3: 'Intake: files each return that arrives.', 4: 'ID check: confirms who filed it.', 5: 'Assessment: works out the refund.', 6: 'Payments: sends refunds out.',
          7: 'Bank details: where the refund is sent.', 8: 'Refund: what reaches the bank account.' },
        notes: ['Tip: with a long chain and one good reading at the start, test in the middle. Each look halves what is left.',
          'Symptom: return received, no refund. Check the steps between the website status and the payment.'] } },
      { herring: 'Filing app' }),

    // 4. The overtime needs the hours and the approval; the hours tally clears one side.
    job('m-overtime', [['Base pay', 'steady'], ['Overtime pay', 'dark'], ['Hours logged', 'steady']], { title: 'Overtime missing from pay',
      story: 'My base pay is right, but there is no overtime pay this month, though the hours logged tally shows every extra hour. The payroll import must have lost it.',
      parts: [p('supply', 0, 0, 'Timeclock'), p('wire', 1, 0, 'OT hours', [0]), p('wire', 1, 1, 'Base hours', [0]), p('load', 2, 1, 'Base pay', [2]), p('meter', 2, 0, 'Hours logged', [1]),
        p('supply', 0, 2, 'Manager'), p('wire', 1, 2, 'OT approval', [5]), p('wire', 2, 2, 'Approval inbox', [6]), p('and', 3, 1, 'OT sign-off', [1, 7]), p('wire', 4, 1, 'Payroll import', [8]),
        p('load', 5, 1, 'Overtime pay', [9])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'In Riverton the timeclock records every hour worked. Base hours go straight to base pay. Overtime hours show on the hours tally and wait at the overtime sign-off, which also needs the manager\'s approval, sent to the approval inbox. Once both arrive, the payroll import adds the overtime to the pay slip.',
        modules: {},
        parts: { 0: 'Timeclock: records every hour worked.', 1: 'OT hours: the overtime hours.', 2: 'Base hours: the contracted hours.', 3: 'Base pay: the base pay on the slip.',
          4: 'Hours logged: the tally of overtime hours.', 5: 'Manager: the team manager.', 6: 'OT approval: the manager approves the overtime.',
          7: 'Approval inbox: where the manager\'s overtime approvals are sent.', 8: 'OT sign-off: needs both the hours and the approval.', 9: 'Payroll import: adds signed-off overtime to the pay run.',
          10: 'Overtime pay: the overtime line on the slip.' },
        notes: ['Tip: a sign-off needs two things. The hours are there, so follow the other one.',
          'Symptom: base pay right, no overtime. Causes: anything on the approval side, or the sign-off and the import.'] } },
      { herring: 'Payroll import' }),

    // 5. The overdraft cushion pays every bill in full, so the bills hide what reaches checking.
    job('m-cushion', [['Bills', 'steady'], ['Savings pot', 'dim']], { title: 'Savings only trickle in',
      story: 'The bills are all paid as usual, so my pay must be fine, but the savings pot only gets a trickle now. The savings rule must be set wrong.',
      parts: [p('supply', 0, 1, 'Employer'), p('wire', 1, 1, 'Pay run', [0]), p('wire', 2, 1, 'Checking', [1]), p('regulator', 3, 0, 'Overdraft', [2]), p('load', 4, 0, 'Bills', [3]),
        p('wire', 3, 1, 'Savings rule', [2]), p('wire', 4, 1, 'Pot transfer', [5]), p('load', 5, 1, 'Savings pot', [6])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'In Riverton pay leaves the employer in the monthly pay run and lands in checking. Bills are paid from checking through an overdraft cushion, which covers every bill in full from any live balance. A savings rule moves what is left on to the savings pot through a transfer. So the bills look the same whatever reaches checking, and only the savings show the difference.',
        modules: {},
        parts: { 0: 'Employer: the new hospital.', 1: 'Pay run: the employer\'s monthly payroll, after tax.', 2: 'Checking: the everyday account.',
          3: 'Overdraft: covers each bill in full from any live balance.', 4: 'Bills: paid from checking.', 5: 'Savings rule: moves what is left after the bills.',
          6: 'Pot transfer: checking to the savings pot.', 7: 'Savings pot: what reaches savings.' },
        notes: ['Tip: a cushion that covers every bill makes the bills look fine whatever comes in. A good bill says nothing about the pay behind it.',
          'Symptom: bills fine, savings low. Look before the cushion, not after it.'] } },
      { herring: 'Savings rule' }),

    // 6. Pay arrives every month and the bills are paid; only the pattern of the transfers shows where they go missing.
    job('m-save', [['Savings pot', 'flickering'], ['Bills', 'steady']], { title: 'Savings come and go',
      story: 'Pay arrives every month and the bills are paid, but the savings pot only grows some months. Maybe the savings app is skimming it.',
      parts: [p('supply', 0, 1, 'Pay'), p('wire', 1, 1, 'Checking', [0]), p('load', 2, 0, 'Bills', [1]), p('wire', 2, 1, 'Payday rule', [1]), p('wire', 3, 1, 'Pot link', [3]),
        p('wire', 4, 1, 'Savings app', [4]), p('load', 5, 1, 'Savings pot', [5])],
      modules: [], fault: [4, 'gappy'],
      manual: {
        system: 'In Riverton pay lands in checking on the last working day of the month. The bills go out of checking as usual. A payday rule in checking sends a fixed amount on, through the link to the savings pot. The savings app files it into the pot.',
        modules: {},
        parts: { 0: 'Pay: the monthly salary.', 1: 'Checking: the everyday account.', 2: 'Bills: paid from checking.', 3: 'Payday rule: the automatic transfer on payday.',
          4: 'Pot link: the connection from checking to the savings app.', 5: 'Savings app: files transfers into the pot.', 6: 'Savings pot: what reaches savings.' },
        notes: ['Tip: when some months work and some do not, a single look at the total says little. Trace the transfers month by month, step by step.',
          'Symptom table: transfers that arrive some months only. Causes: a link or a step that keeps dropping them.'] } },
      { herring: 'Savings app' }),

    // 7. Two cards on one account are a pair: the partner's card clears the account and the network.
    job('m-card', [['My purchases', 'flickering'], ['Partner buys', 'steady']], { title: 'Card declined at random',
      story: 'My purchases get declined now and then, but the partner buys on the second card on the same account always go through. The card network must be acting up.',
      parts: [p('supply', 0, 1, 'Account'), p('wire', 1, 1, 'Card network', [0]), p('wire', 2, 0, 'My card', [1]), p('limit', 3, 0, 'My limit', [2]), p('wire', 4, 0, 'Card reader', [3]),
        p('load', 5, 0, 'My purchases', [4]), p('wire', 2, 2, 'Partner card', [1]), p('limit', 3, 2, 'Partner limit', [6]), p('wire', 4, 2, 'Partner reader', [7]), p('load', 5, 2, 'Partner buys', [8])],
      modules: [], fault: [3, 'trips'],
      manual: {
        system: 'In Riverton both cards draw on one account through the card network. Each card has its own spending limit, which passes payments while they are within it; above it, payments stop and start. Each card\'s payments then go through the shop\'s card reader. The account and the network are shared, so the second card shows what they are doing.',
        modules: {},
        parts: { 0: 'Account: the shared account.', 1: 'Card network: carries payments from both cards.', 2: 'My card: her card.', 3: 'My limit: the spending limit set on her card.',
          4: 'Card reader: the shop reader for her card.', 5: 'My purchases: her payments that go through.', 6: 'Partner card: his card.', 7: 'Partner limit: the spending limit set on his card.',
          8: 'Partner reader: the shop reader for his card.', 9: 'Partner buys: his payments that go through.' },
        notes: ['Tip: two cards on one account are a pair. Whatever they share is cleared by the one that works.',
          'Tip: payments that go through some of the time look fine on average. Trace them one by one.'] } },
      { herring: 'Card network', compare: 1 }),

    // 8. Before blaming a whole lender, read what goes in and what comes out of each one.
    job('m-loan', [['Paid out', 'steady'], ['Loan account', 'dark']], { title: 'Mortgage marked late',
      story: 'The bank shows the mortgage as paid out every month, but the new lender says my loan account is late. The new lender must have lost my payments.',
      parts: [p('supply', 0, 1, 'Checking'), p('wire', 1, 1, 'Autopay', [0]), p('meter', 2, 0, 'Paid out', [1]), p('wire', 2, 1, 'Old lockbox', [1]), p('wire', 3, 1, 'Forwarding', [3]),
        p('wire', 4, 1, 'Transfer file', [4]), p('wire', 5, 1, 'New intake', [5]), p('wire', 6, 1, 'Loan ledger', [6]), p('load', 7, 1, 'Loan account', [7])],
      modules: [{ id: 'old', name: 'Old lender', line: 'The lockbox that receives payments and the desk that passes them on.', parts: [3, 4] },
        { id: 'new', name: 'New lender', line: 'The intake that receives payments and the loan ledger. Moving the loan again costs four.', parts: [6, 7] }],
      fault: [5, 'dead'],
      manual: {
        system: 'In Riverton the autopay sends the mortgage payment from checking, and the statement shows it paid out. During a loan sale the old lender\'s lockbox receives it and forwarding passes it on. A transfer file carries each forwarded payment to the new lender. The new lender\'s intake posts it to the loan ledger and the loan account. Both lenders are closed to you, but you can check what goes in and comes out.',
        modules: { old: 'Old lender: lockbox and forwarding. Port: forwarding.', new: 'New lender: intake and loan ledger. Port: the loan ledger.' },
        parts: { 0: 'Checking: the everyday account.', 1: 'Autopay: the monthly mortgage payment.', 2: 'Paid out: the statement line for each payment.', 3: 'Old lockbox: receives payments at the old lender.',
          4: 'Forwarding: passes payments on to the new lender.', 5: 'Transfer file: the batch of forwarded payments sent between the two lenders.',
          6: 'New intake: receives payments at the new lender.', 7: 'Loan ledger: posts payments to the loan.', 8: 'Loan account: what the new lender shows as paid.' },
        notes: ['Tip: before you blame a whole office, check what goes into it and what comes out. The handoff between two offices is a common weak point.',
          'Symptom: paid out, not received. Check each handoff between the bank and the loan account.'] } },
      { herring: 'New lender' }),

    // A comeback: the autopay is the victim. A fresh one is late again until the late handoff upstream is found.
    job('m-rent', [['Savings', 'steady'], ['Rent paid', 'dim']], { title: 'Rent goes out late again',
      story: 'Rent paid goes out late every month now. The bank set up a fresh autopay after the first late fee, and it was late again. Savings from the same paycheck land on time.',
      parts: [p('supply', 0, 1, 'Employer'), p('wire', 1, 1, 'Payroll run', [0]), p('wire', 2, 0, 'Savings split', [1]), p('load', 3, 0, 'Savings', [2]),
        p('wire', 2, 1, 'Pay file', [1]), p('wire', 3, 1, 'Clearing', [4], { b: 1 }), p('wire', 4, 1, 'Bank intake', [5]), p('wire', 5, 1, 'Checking', [6]),
        p('wire', 6, 1, 'Autopay', [7]), p('load', 7, 1, 'Rent paid', [8])],
      modules: [{ id: 'bank', name: 'Your bank', line: 'Intake, checking and the autopay. You can see what comes out, and ask about what goes in.', parts: [6, 7, 8] }],
      fault: [4, 'weak'], kills: [{ p: 8 }],
      manual: {
        system: 'In Riverton the employer runs payroll and splits each paycheck: part goes straight to savings, the rest is sent to the bank as a batch. The batch passes through clearing between banks, then the bank takes it in and credits checking. On the first of the month the autopay sends the rent from checking. Savings shows what the split delivers, and Rent paid shows what reaches the landlord.',
        modules: { bank: 'Your bank: intake, checking and the autopay. Port: Rent paid.' },
        parts: { 0: 'Employer: the hospital that pays the wages.', 1: 'Payroll run: works out each paycheck.', 2: 'Savings split: the part of each paycheck sent to savings.',
          3: 'Savings: what lands in savings on payday.', 4: 'Pay file: the batch of pay the payroll company sends to the bank, new this spring.',
          5: 'Clearing: the system that moves money between banks. Out of sight: checking it costs one more.', 6: 'Bank intake: takes in the cleared batch.',
          7: 'Checking: the everyday account.', 8: 'Autopay: the monthly rent payment, set up fresh after the first late fee.', 9: 'Rent paid: what the landlord receives, and when.' },
        notes: ['Tip: when a fresh setup fails the same way as the old one, it was a victim. Look at what feeds it.',
          'Symptom: savings on time, rent late. Causes: anything after the split, from the pay batch to the autopay.'] } },
      { herring: 'Autopay' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
