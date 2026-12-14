/* Signal set: Money at home. Household money on the process skin, in the made-up town of Riverton, easiest first.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, questions? }. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'm-rent': 'A nurse in Riverton rents an apartment on the east side. In the spring the hospital moved its payroll to a new company, and nothing else changed. Since then the rent autopay on the first of the month has gone out late twice, and the landlord added a late fee both times. After the first fee the bank deleted the autopay and set it up fresh. The part of each paycheck that goes to savings still lands on payday.',
    'm-refund': 'A shopper in Riverton took a jacket back to a store in the mall and was refunded to the card she paid with. The register printed a refund slip, and the store manager signed it. Two weeks later nothing has appeared on her bank statement. The store says the refund left its books the same day.',
    'm-debit': 'A family in Riverton moved their everyday account to a new bank last month, using the free switching service. The rent and the phone bill went out from the new account as usual. Then the gym wrote to say this month\'s membership payment had bounced. The gym wants a fee for the failed payment.',
    'm-save': 'A young couple in Riverton set up an automatic transfer. Every payday a fixed amount moves from checking into a savings account kept with a separate savings company, as long as enough is left in checking. For a year the account grew like clockwork. This spring some months the money moves and some months it does not, though pay arrives every time. The bills are all paid on time.',
    'm-tax': 'A freelancer in Riverton filed a tax return in February and was promised a refund within six weeks. It is now May. The tax office website shows the return as received. A neighbor who filed the same week has had her refund for a month. The freelancer blames the online filing app.',
    'm-overtime': 'A warehouse worker in Riverton did forty hours of overtime over the holiday rush. The timeclock logged every hour, and the base pay arrived as usual. In the spring the warehouse was split into two teams, and overtime now needs a sign-off from the new team manager. The pay slip shows no overtime line at all.',
    'm-cushion': 'A nurse in Riverton moved to a new hospital in January, on the same salary. Since then the bills have gone out on time every month, and the bank app shows no missed payments. The savings account, which used to fill nicely, now gets only small amounts. The new account has an overdraft cushion that tops up any bill the balance cannot cover.',
    'm-card': 'A couple in Riverton share one bank account with a card each, and each keeps the card in a phone wallet too. Last month the bank sent them both replacement cards with new numbers and new PINs. Since then her payments are declined at the register on some days and go through on others. His have not been declined once.',
    'm-loan': 'A homeowner in Riverton got a letter in March. The mortgage had been sold to a new lender, and payments sent to the old lender would be passed on for a while. The autopay still goes to the old lender, as the letter said it could. The bank statement shows each payment leaving on time. The new lender has now sent a late notice and a fee.'
  };
  var QUESTIONS = {
    'm-cushion': [['Did your pay change with the new job?', 'The salary is the same as before.'], ['Has the overdraft cushion been used?', 'The app shows it topping up a bill now and then.']],
    'm-rent': [['When did it start?', 'In May, the first payday after the hospital changed payroll companies.'], ['Did the bank find anything?', 'They said the autopay looked fine and set it up again anyway.']],
    'm-refund': [['Did the store give you anything in writing?', 'A refund slip from the register, signed by the manager.'], ['Have you asked your own bank?', 'Not yet. I went back to the store first.']],
    'm-debit': [['When did you switch banks?', 'Five weeks ago, through the free switching service.'], ['Did the other bills go out?', 'Rent and the phone bill both went out on time.'],
      ['Was the gym payment set up by you or by the gym?', 'The gym collects it from my account each month. I signed a form when I joined.']],
    'm-save': [['Does pay always arrive on the same day?', 'Yes, the last working day of the month, every month.'], ['Did anything change this spring?', 'The bank moved us to its new app in March. We set everything up again that week.'],
      ['Is checking ever low at the end of the month?', 'Now and then, after a big bill. Never empty.']],
    'm-overtime': [['Did your manager approve the overtime?', 'She says she thinks so. She is new and still learning the system.'], ['Has overtime ever been paid before?', 'Every year, until this spring.']],
    'm-card': [['When did it start?', 'Right after the new cards came.'], ['Is it big payments or small ones?', 'Any size. A coffee can be declined and a big grocery run can go through.'],
      ['How do you pay?', 'Mostly I tap my phone. Sometimes I put the card in and type the PIN.']],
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
    'm-rent': ['Why a fresh autopay can still be late',
      'An autopay pulls money from checking on a set day. It only works if the pay has already landed. Payroll companies send a pay file to the bank a few days ahead, and the bank clears it before the money shows in the account.\n\n' +
      'Here the savings split from the same paycheck arrived on time, so the employer and the payroll run were fine. The money for checking was already late where the new payroll company handed it on, so the autopay ran before the pay had cleared. Setting up the autopay again changed nothing: the next month the pay was late again, and the rent waited for it.\n\n' +
      'In a made-up town with made-up rules, the fix is to ask payroll when their file reaches the bank, or to move the autopay to a day or two after payday. This is practice, not advice.'],
    'm-refund': ['How a card refund travels',
      'A card refund makes the same trip as a purchase, backward. The store register records it and prints a slip. The store bank, which handles its card payments, sends it to the card network, such as Visa or Mastercard. The network passes it to the bank that issued your card, and that bank puts it on your statement. Each step can take a few working days.\n\n' +
      'Here the refund had stopped at the card network, which never passed it to your bank, so the slip was real but the money never arrived. The slip proves only the first step. A careful shopper asks the store for the reference number on the refund, which lets each bank trace it, and then asks their own bank to look for it. The fault sits between the last place the money is seen and the first place it is missing.\n\n' +
      'Keep refund slips. If a refund never arrives, your card issuer can open a dispute on your behalf.'],
    'm-debit': ['Who pushes and who pulls a payment',
      'Money leaves an account in two ways. A standing order is pushed: you tell your bank to send a set amount on set dates, as with the rent here. A collection, called a direct debit in some countries and an automatic debit in others, is pulled. The company asks your bank for the money, and your bank pays only if it holds a signed permission, the mandate, for that company.\n\n' +
      'When the account moved, the switching service copied the rent order but not the gym mandate. The gym asked for its fee, the new bank had no permission on file, and the payment bounced. The rent going out on time proved the account had money and was working. A careful customer asks the new bank to list the mandates it holds and sets up the missing one again.\n\n' +
      'In the first month after switching banks, check every regular payment once as it goes out. A gym will often waive the fee once the bank confirms the gap.'],
    'm-tax': ['Why received is not the same as processed',
      'A tax return passes through several stages. The filing app uploads it, and the website shows it as received as soon as the upload arrives. The filing desk files it, an identity check confirms who sent it, and assessment works out what is owed or refunded. Only then do payments send the money to the bank details on file.\n\n' +
      'This return had stopped at assessment. Returns can be held there for a closer review, for example when a figure does not match what an employer or a bank reported. The received status proved the app and the upload had worked, so the app was not to blame. The neighbor\'s refund showed only that refunds were going out to somebody. A careful filer checks the tax office\'s refund tracker for the exact stage, and calls once the promised time has passed.\n\n' +
      'Open and answer tax office letters promptly. A held return often waits on one question to the filer.'],
    'm-overtime': ['How overtime gets approved',
      'The timeclock records every hour. Base hours go straight to pay. Overtime waits for a sign-off: it needs both the logged hours and the manager approval, which arrives through an approval inbox. Once both are in, the payroll import adds the overtime to the pay slip.\n\n' +
      'After the warehouse split into two teams, the new manager\'s approvals went to an inbox nobody was processing, so the sign-off never got the approval it needed. The hours were logged, the base pay worked, and the payroll import was fine: nothing signed off ever reached it. A worker asks payroll whether the overtime arrived approved. If not, the gap lies between the manager and the sign-off.\n\n' +
      'Keep your own record of hours worked. In the US, most hourly workers must be paid for overtime they work, even when it was not approved in advance.'],
    'm-cushion': ['How an overdraft can hide a smaller paycheck',
      'Pay comes from the employer in the pay run and lands in checking. Bills are paid from checking, and an overdraft cushion tops up any bill the balance cannot cover, so the bills look paid in full whatever arrives. A savings rule then moves what is left to the savings account. Only the savings show how much really came in.\n\n' +
      'The new job had the same salary, but less arrived in each pay run. A new employer can withhold more tax or take different deductions for benefits or a retirement plan, so take-home pay can drop on the same salary. The overdraft quietly covered the gap, and the savings rule had little to move. The rule itself was fine. A careful saver compares an old pay slip with a new one, line by line: gross pay, each deduction, and net pay.\n\n' +
      'An overdraft that covers bills every month is borrowing, and it usually costs interest or fees. The bank app shows each time it is used.'],
    'm-save': ['How an automatic savings transfer works',
      'Pay lands in checking, and the bills go out from there. On payday a rule in checking sends a fixed amount on, once a balance check finds enough left in the account. The transfer crosses a link to the savings app, which files it into the savings account. All four have to work every month for the account to grow.\n\n' +
      'The link between the bank and the savings app was dropping transfers now and then, so some months the money arrived and some months it did not. A pattern like that points to a link that drops some transfers, not one that is dead. A careful saver lines up the checking statement against the account history for each month. Money that left checking but never arrived points at the link or the app. Money that never left points at the rule or its balance check.\n\n' +
      'Look over your savings once a month. A missed transfer is easy to fix when it is fresh and easy to miss for a year.'],
    'm-card': ['How each card can have its own limit',
      'Two cards can draw on one account. Each payment comes through the card network to the bank, which checks the account and then what belongs to that card alone. That is the card, its PIN, and its own limits, such as a daily cap. A phone wallet holds a copy of the card.\n\n' +
      'The replacement card had come with a lower daily limit than the old one, so her payments were declined once the day\'s total reached it, whatever their size. His card never failed, which proved the account and the network were fine. Her card, her wallet and her PIN passed every payment that reached them. A careful cardholder checks the card limits in the banking app, or asks the bank for the reason code on a declined payment. The bank records why every payment was declined.\n\n' +
      'The limits and settings of an old card do not always copy over to its replacement. The banking app lists them.'],
    'm-loan': ['How a mortgage payment follows a loan sale',
      'When a mortgage is sold or moved to a new servicer, payments sent to the old one are passed on for a while. Autopay sends the money from checking. The old lender\'s intake receives it, forwarding passes it on, and a transfer file carries it to the new lender, whose intake posts it to the loan account.\n\n' +
      'The payments left on time and reached the old lender, but the transfer file never carried them across. The new lender saw nothing and marked the loan late. Its own intake was working, and it was not the one losing the money. A careful homeowner gathers proof that each payment left, asks the old lender to confirm it was received and forwarded, and asks both to trace the transfer.\n\n' +
      'In the US, for 60 days after a servicing transfer, a payment sent on time to the old servicer cannot be treated as late. A homeowner can point to that rule if a fee is charged.']
  };

  SC.addSet({ id: 'money', area: 'Office and money', title: 'Money at home',
    blurb: 'Refunds, bills and savings in the made-up town of Riverton. These are made-up rules; real banks and rules vary.', jobs: [

    // 1. The slip proves the store sent it; walk the path from the store to the statement.
    job('m-refund', [['Statement', 'dark'], ['Refund slip', 'steady']], { title: 'The refund never came',
      story: 'The store register printed a signed refund slip two weeks ago, but nothing is on my statement. The store must have kept the money.',
      parts: [p('supply', 0, 1, 'Store register'), p('meter', 1, 0, 'Refund slip', [0]), p('wire', 1, 1, 'Store bank', [0]), p('wire', 2, 1, 'Card network', [2]),
        p('wire', 3, 1, 'My bank', [3]), p('load', 4, 1, 'Statement', [4])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'In Riverton a card refund starts at the store register, which prints a refund slip. The store\'s bank sends the refund on to the card network. The card network passes it to the bank that issued the card. That bank puts it on the statement.',
        modules: {},
        parts: { 0: 'Store register: issues the refund.', 1: 'Refund slip: shows what the register sent.', 2: 'Store bank: the bank that takes the store\'s card payments.',
          3: 'Card network: carries payments and refunds between the two banks.', 4: 'My bank: the bank that issued the card.', 5: 'Statement: what reaches the account.' },
        notes: ['Tip: a receipt proves the first step only. Walk the path from there, one handoff at a time.',
          'Symptom: refund slip issued, nothing on the statement. Check each handoff between the store and the statement.'] } },
      { herring: 'Store register' }),

    // 2. Rent goes out of the same account, so the account and the bank are fine; only the gym's own path is left.
    job('m-debit', [['Gym', 'dark'], ['Landlord', 'steady']], { title: 'The gym payment bounced',
      story: 'Since I switched banks the gym says its monthly payment bounced, but the landlord got the rent on time from the same account. The gym must have made a mistake.',
      parts: [p('supply', 0, 1, 'New account'), p('wire', 1, 1, 'Payment list', [0]), p('wire', 2, 0, 'Rent order', [1]), p('load', 3, 0, 'Landlord', [2]),
        p('wire', 2, 2, 'Gym permission', [1]), p('wire', 3, 2, 'Gym request', [4]), p('wire', 4, 2, 'Clearing', [5]), p('wire', 5, 2, 'Gym bank', [6]), p('load', 6, 2, 'Gym', [7])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'In Riverton the new account holds every payment that goes out. The payment list holds the payments the bank sends and the ones companies may collect. The rent goes out as a standing order. The gym collects its fee under a mandate, a signed permission. The switching service copies every order and every permission to the new bank. Each month the gym request passes through clearing to the gym\'s bank and on to the gym.',
        modules: {},
        parts: { 0: 'New account: the account after the switch.', 1: 'Payment list: every payment the account allows.', 2: 'Rent order: the standing order for the rent.',
          3: 'Landlord: receives the rent.', 4: 'Gym permission: the permission for the gym to collect.', 5: 'Gym request: the monthly request for the fee.',
          6: 'Clearing: carries collections between banks.', 7: 'Gym bank: the bank that holds the gym\'s account.', 8: 'Gym: receives the membership fee.' },
        notes: ['Tip: when one payment from the account works, everything it shares with the failed one is fine.',
          'Symptom table: one collection refused after a bank switch, others fine. Causes: its permission, its route, or the payee.'] } },
      { herring: 'Gym' }),

    // 3. The website proves the return arrived; split what lies between it and the refund.
    job('m-tax', [['Refund', 'dark'], ['Received', 'steady']], { title: 'Where is the tax refund',
      story: 'The tax office website says my return was received in February, but no refund has come. My neighbor has had hers for a month. It must be the filing app.',
      parts: [p('supply', 0, 1, 'Filing app'), p('wire', 1, 1, 'Upload', [0]), p('meter', 2, 0, 'Received', [1]), p('wire', 2, 1, 'Filing desk', [1]), p('wire', 3, 1, 'ID check', [3]),
        p('wire', 4, 1, 'Assessment', [4]), p('wire', 5, 1, 'Payments', [5]), p('wire', 6, 1, 'Bank details', [6]), p('load', 7, 1, 'Refund', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'In Riverton a tax return is filed through an app and uploaded to the tax office. The website shows it as received as soon as the upload arrives. The filing desk files it, an identity check confirms who sent it, and assessment works out what is owed. Payments then send the refund to the bank details on file.',
        modules: {},
        parts: { 0: 'Filing app: prepares and sends the return.', 1: 'Upload: carries the return to the tax office.', 2: 'Received: the status shown on the website.',
          3: 'Filing desk: files each return that arrives.', 4: 'ID check: confirms who filed it.', 5: 'Assessment: works out the refund.', 6: 'Payments: sends refunds out.',
          7: 'Bank details: where the refund is sent.', 8: 'Refund: what reaches the bank account.' },
        notes: ['Tip: with a long chain and one good reading at the start, test in the middle. Each look halves what is left.',
          'Symptom: return received, no refund. Check the steps between the website status and the payment.'] } },
      { herring: 'Filing app' }),

    // 4. The overtime needs the hours and the approval; the hours tally clears one side.
    job('m-overtime', [['Base pay', 'steady'], ['Overtime pay', 'dark'], ['Extra logged', 'steady']], { title: 'Overtime missing from pay',
      story: 'My base pay is right, but there is no overtime pay this month, though the extra logged tally shows every hour I stayed late. The payroll import must have lost it.',
      parts: [p('supply', 0, 0, 'Timeclock'), p('wire', 1, 0, 'Extra hours', [0]), p('wire', 1, 1, 'Base hours', [0]), p('load', 2, 1, 'Base pay', [2]), p('meter', 2, 0, 'Extra logged', [1]),
        p('supply', 0, 2, 'Manager'), p('wire', 1, 2, 'Approval', [5]), p('wire', 2, 2, 'Approval inbox', [6]), p('and', 3, 1, 'Sign-off', [1, 7]), p('wire', 4, 1, 'Payroll import', [8]),
        p('load', 5, 1, 'Overtime pay', [9])],
      modules: [], fault: [7, 'dead'],
      manual: {
        system: 'In Riverton the timeclock records every hour worked. Base hours go straight to base pay. Extra hours show on the extra logged tally and wait at the overtime sign-off, which also needs the manager\'s approval, sent to the approval inbox. Once both arrive, the payroll import adds the overtime to the pay slip.',
        modules: {},
        parts: { 0: 'Timeclock: records every hour worked.', 1: 'Extra hours: the overtime hours.', 2: 'Base hours: the contracted hours.', 3: 'Base pay: the base pay on the slip.',
          4: 'Extra logged: the tally of overtime hours.', 5: 'Manager: the team manager.', 6: 'Approval: the manager approves the overtime.',
          7: 'Approval inbox: where the manager\'s overtime approvals are sent.', 8: 'Sign-off: the overtime sign-off. Needs both the hours and the approval.', 9: 'Payroll import: adds signed-off overtime to the pay run.',
          10: 'Overtime pay: the overtime line on the slip.' },
        notes: ['Tip: a sign-off needs two things. When you can see that one is there, follow the other.',
          'Symptom: base pay right, no overtime. Causes: anything on the approval side, or the sign-off and the import.'] } },
      { herring: 'Payroll import' }),

    // 5. The overdraft cushion pays every bill in full, so the bills hide what reaches checking.
    job('m-cushion', [['Bills', 'steady'], ['Savings account', 'dim']], { title: 'Savings only trickle in',
      story: 'The bills are all paid as usual, so my pay must be fine, but the savings account only gets a trickle now. The savings rule must be set wrong.',
      parts: [p('supply', 0, 1, 'Employer'), p('wire', 1, 1, 'Pay run', [0]), p('wire', 2, 1, 'Checking', [1]), p('regulator', 3, 0, 'Overdraft', [2]), p('load', 4, 0, 'Bills', [3]),
        p('wire', 3, 1, 'Savings rule', [2]), p('wire', 4, 1, 'Savings transfer', [5]), p('load', 5, 1, 'Savings account', [6])],
      modules: [], fault: [1, 'weak'],
      manual: {
        system: 'In Riverton pay leaves the employer in the monthly pay run and lands in checking. Bills are paid from checking through an overdraft cushion, which covers every bill in full as long as some pay comes in. A savings rule moves what is left on to the savings account through a transfer.',
        modules: {},
        parts: { 0: 'Employer: the new hospital.', 1: 'Pay run: the employer\'s monthly payroll, after tax.', 2: 'Checking: the everyday account.',
          3: 'Overdraft: covers each bill in full as long as some pay comes in.', 4: 'Bills: paid from checking.', 5: 'Savings rule: moves what is left after the bills.',
          6: 'Savings transfer: checking to the savings account.', 7: 'Savings account: what reaches savings.' },
        notes: ['Tip: a cushion that covers every bill makes the bills look fine whatever comes in. A good bill says nothing about the pay behind it.',
          'Symptom: bills fine, savings low. Causes: anything that feeds the savings, from the employer to the transfer.'] } },
      { herring: 'Savings rule' }),

    // 6. Pay arrives every month and the bills are paid; only the pattern of the transfers shows where they go missing.
    job('m-save', [['Savings account', 'flickering'], ['Bills', 'steady']], { title: 'Savings come and go',
      story: 'Pay arrives every month and the bills are paid, but the savings account only grows some months. Maybe the savings app is skimming it.',
      parts: [p('supply', 0, 1, 'Pay'), p('wire', 1, 1, 'Checking', [0]), p('load', 2, 0, 'Bills', [1]), p('wire', 2, 1, 'Payday rule', [1]), p('fuse', 3, 1, 'Balance check', [3]),
        p('wire', 4, 1, 'Savings link', [4]), p('fuse', 5, 1, 'Savings app', [5]), p('load', 6, 1, 'Savings account', [6])],
      modules: [], fault: [5, 'gappy'],
      manual: {
        system: 'In Riverton pay lands in checking on the last working day of the month. The bills go out of checking as usual. A payday rule in checking sends a fixed amount on, once a balance check finds enough left in the account. The transfer then crosses to a separate savings company, whose app files it into the account.',
        modules: {},
        parts: { 0: 'Pay: the monthly salary.', 1: 'Checking: the everyday account.', 2: 'Bills: paid from checking.', 3: 'Payday rule: the automatic transfer on payday.',
          4: 'Balance check: lets the transfer go only when enough is left in checking.', 5: 'Savings link: the connection from the bank to the savings company.',
          6: 'Savings app: the savings company\'s app. Files each transfer into the account.', 7: 'Savings account: what reaches savings.' },
        notes: ['Tip: when some months work and some do not, a single look at the total says little. Trace the transfers month by month, step by step.',
          'Symptom table: transfers that arrive some months only. Causes: any step between checking and the account that keeps dropping them.'] } },
      { herring: 'Savings app' }),

    // 7. Two cards on one account are a pair: his card clears the account and the network, and leaves what is hers alone.
    job('m-card', [['My purchases', 'flickering'], ['His purchases', 'steady']], { title: 'Card declined at random',
      story: 'My purchases get declined on some days, but his purchases on the second card on the same account always go through. My card must be faulty.',
      parts: [p('supply', 0, 1, 'Account'), p('wire', 1, 1, 'Card network', [0]), p('limit', 2, 0, 'My limit', [1]), p('wire', 3, 0, 'My card', [2]), p('wire', 4, 0, 'My wallet', [3]),
        p('fuse', 5, 0, 'My PIN', [4]), p('load', 6, 0, 'My purchases', [5]), p('limit', 2, 2, 'His limit', [1]), p('wire', 3, 2, 'His card', [7]), p('wire', 4, 2, 'His wallet', [8]),
        p('fuse', 5, 2, 'His PIN', [9]), p('load', 6, 2, 'His purchases', [10])],
      modules: [], fault: [2, 'trips'],
      manual: {
        system: 'In Riverton both cards draw on one account through the card network. A payment then has to pass four things that belong to its card alone: the daily limit the bank holds for it, the card itself, the phone wallet that holds a copy of it, and its PIN. A daily limit passes payments while the day\'s total is within it; past it, payments stop and start. The account and the network are shared, so the second card shows what they are doing.',
        modules: {},
        parts: { 0: 'Account: the shared account.', 1: 'Card network: carries payments from both cards.', 2: 'My limit: the daily spending limit the bank holds for her card.',
          3: 'My card: her replacement card, its chip and its number.', 4: 'My wallet: the phone wallet that holds her card.', 5: 'My PIN: the PIN check for her card.',
          6: 'My purchases: her payments that go through.', 7: 'His limit: the daily spending limit the bank holds for his card.', 8: 'His card: his replacement card, its chip and its number.',
          9: 'His wallet: the phone wallet that holds his card.', 10: 'His PIN: the PIN check for his card.', 11: 'His purchases: his payments that go through.' },
        notes: ['Tip: two cards on one account are a pair. If one works, everything they share is fine.',
          'Symptom table: one card declined on some days, the other never. Causes: that card\'s limit, the card, its wallet or its PIN.'] } },
      { herring: 'My card', compare: 1 }),

    // 8. Before blaming a whole lender, read what goes in and what comes out of each one.
    job('m-loan', [['Paid out', 'steady'], ['Loan account', 'dark']], { title: 'Mortgage marked late',
      story: 'The bank shows the mortgage as paid out every month, but the new lender says my loan account is late. The new lender must have lost my payments.',
      parts: [p('supply', 0, 1, 'Checking'), p('wire', 1, 1, 'Autopay', [0]), p('meter', 2, 0, 'Paid out', [1]), p('wire', 2, 1, 'Old intake', [1]), p('wire', 3, 1, 'Forwarding', [3]),
        p('wire', 4, 1, 'Transfer file', [4]), p('wire', 5, 1, 'New intake', [5]), p('wire', 6, 1, 'Loan ledger', [6]), p('load', 7, 1, 'Loan account', [7])],
      modules: [{ id: 'old', name: 'Old lender', line: 'The intake that receives payments and the desk that passes them on.', parts: [3, 4] },
        { id: 'new', name: 'New lender', line: 'The intake that receives payments and the loan ledger. Moving the loan again costs four.', parts: [6, 7] }],
      fault: [5, 'dead'],
      manual: {
        system: 'In Riverton the autopay sends the mortgage payment from checking, and the statement shows it paid out. During a loan sale the old lender\'s intake receives it and forwarding passes it on. A transfer file carries each forwarded payment to the new lender. The new lender\'s intake posts it to the loan ledger and the loan account. Both lenders are closed to you, but you can check what goes in and comes out.',
        modules: { old: 'Old lender: intake and forwarding. Test from outside: forwarding.', new: 'New lender: intake and loan ledger. Test from outside: the loan ledger.' },
        parts: { 0: 'Checking: the everyday account.', 1: 'Autopay: the monthly mortgage payment.', 2: 'Paid out: the statement line for each payment.', 3: 'Old intake: receives payments at the old lender.',
          4: 'Forwarding: passes payments on to the new lender.', 5: 'Transfer file: the batch of forwarded payments sent between the two lenders.',
          6: 'New intake: receives payments at the new lender.', 7: 'Loan ledger: posts payments to the loan.', 8: 'Loan account: what the new lender shows as paid.' },
        notes: ['Tip: before you blame a whole office, check what goes into it and what comes out.',
          'Symptom: paid out, not received. Check each handoff between the bank and the loan account.'] } },
      { herring: 'New lender', decoy: 'new' }),

    // A comeback: the autopay is the victim. A fresh one is late again until the late handoff upstream is found.
    job('m-rent', [['Savings', 'steady'], ['Rent paid', 'dim']], { title: 'Rent goes out late again',
      story: 'The landlord marks the rent paid late every month now. The bank set up a fresh autopay after the first late fee, and it was late again. Savings from the same paycheck land on time.',
      parts: [p('supply', 0, 1, 'Employer'), p('wire', 1, 1, 'Payroll run', [0]), p('wire', 2, 0, 'Savings split', [1]), p('load', 3, 0, 'Savings', [2]),
        p('wire', 2, 1, 'Pay file', [1]), p('wire', 3, 1, 'Clearing', [4], { b: 1 }), p('wire', 4, 1, 'Bank intake', [5]), p('wire', 5, 1, 'Checking', [6]),
        p('wire', 6, 1, 'Autopay', [7]), p('load', 7, 1, 'Rent paid', [8])],
      modules: [{ id: 'bank', name: 'Your bank', line: 'Intake, checking and the autopay. You can see what comes out, and ask about what goes in.', parts: [6, 7, 8] }],
      fault: [4, 'weak'], kills: [{ p: 8 }],
      manual: {
        system: 'In Riverton the employer runs payroll and splits each paycheck: part goes straight to savings, the rest is sent to the bank as a batch. The batch passes through clearing between banks, then the bank takes it in and credits checking. On the first of the month the autopay sends the rent from checking. Savings shows what the split delivers, and Rent paid shows what reaches the landlord.',
        modules: { bank: 'Your bank: intake, checking and the autopay. Port: Rent paid.' },
        parts: { 0: 'Employer: the hospital that pays the wages.', 1: 'Payroll run: works out each paycheck.', 2: 'Savings split: the part of each paycheck sent to savings.',
          3: 'Savings: what lands in savings on payday.', 4: 'Pay file: the batch of pay the payroll company sends to the bank.',
          5: 'Clearing: the system that moves money between banks. Out of sight: checking it costs one more.', 6: 'Bank intake: takes in the cleared batch.',
          7: 'Checking: the everyday account.', 8: 'Autopay: the monthly rent payment, set up fresh after the first late fee.', 9: 'Rent paid: what the landlord receives, and when.' },
        notes: ['Tip: a part that was just replaced and fails the same way tells you something. Ask what.',
          'Symptom: savings on time, rent late. Causes: anything after the split, from the pay batch to the autopay.'] } },
      { herring: 'Autopay' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
