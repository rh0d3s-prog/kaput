/* Signal set: Budgets and bills (docs/plan-shops.md rank 10, Personal finance and budgeting; design sheet
   docs/shops/personal-finance.md). Household money on the process skin, in the made-up town of Elmport, grades 1 to 4,
   easiest first. The jobs trace where money went; none of them gives financial advice.
   Each job is { id, skin, says, rig, herring?, scene, move, grade, questions?, how }, as in src/sigpacks/6-electrical.js;
   grade is the planned grade (1 Trainee to 4 Senior), to be checked against real players. how is the how-it-works card
   shown in the Field manual after the job is solved. Job ids are stable: saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'bd-twice': 'A nurse in Elmport moved into a new apartment last month. She set up the power bill in her bank bill pay, the way she pays the phone. She opened the power account online the same evening, and typed the power company into her bill pay by hand. This month the power company shows two payments, and checking is lower than she planned. She is sure the bank sent the money twice.',
    'bd-hold': 'A teacher in Elmport drove home from a conference last week and paid for the hotel and the gas with her debit card. The hotel bill was settled at checkout, and her statement shows a healthy balance. Her rent check and two autopays went out on the first, as always. On Monday the bank said two of the three had come back unpaid and charged a fee.',
    'bd-grace': 'A graphic designer in Elmport has paid her credit card by autopay for years and never paid a cent of interest. In March she moved to a new travel card at the same bank, and the old balance moved across with her. The bank copied her autopay over to the new card. This month the statement charges interest on all of her purchases, though every payment is marked on time.',
    'bd-split': 'Two roommates in Elmport share a house and a joint account for the rent and the bills. A split app on their phones sends each of them a monthly request for their share, and an autopay at their own bank pays it. The rent went up in June, and the app was told the new amount. Since then Alex pays in full every month, while the joint account keeps coming up behind on Sam\'s side.',
    'bd-stub': 'A lab technician in Elmport has the same salary this year as last. In January three things changed at once: the city raised its payroll tax a little, the company moved its retirement plan to a new provider, and open enrollment came and went. Her first January stub shows the same gross pay, and much less landed in checking. She has not compared the deduction lines yet.',
    'bd-card': 'A retired bus driver in Elmport got a replacement debit card in the mail when his bank changed its card design. He activated it the same day and has used it at the grocery store and the pharmacy. The internet company takes its bill by autopay on the fifth of each month. This month it sent a past due notice with a late fee.',
    'bd-trial': 'A college student in Elmport signed up for a video streaming plan two years ago, on her phone, during a free trial. Last month she decided to cut costs, canceled on the streaming website and got a confirmation email. In Elmport a cancel made in one place is passed along to the other. This month the same charge came out of her debit card again.',
    'bd-w4': 'A married couple in Elmport both started new jobs last year, and each filled in a new withholding form on the first day. Her employer uses an outside payroll firm, which changed its software in the summer. At filing time the tax office shows far less tax paid in than they expected, and they owe a large bill. Both stubs show the gross pay in their offer letters.',
    'bd-fees': 'A bartender in Elmport splits dinner bills with friends through a payment app every few weeks, and pays for most things with his debit card. His pay arrived on the first as usual. This month the phone company says only part of the bill was paid, and the payday savings transfer moved far less than usual. The bank app shows a long list of pending items.',
    'bd-cap': 'A homeowner in Elmport hired a contractor to redo the kitchen and agreed to pay a set amount every Friday by bank transfer. He added the contractor in the bank app on his phone the week the job began. Since then some transfers go out and some are refused, and the payday savings transfer stops and starts too. The balance in checking is healthy. The bank has a daily limit on money sent out of checking.',
    'bd-sync': 'A family of four in Elmport keeps a careful budget in a phone app that pulls in every bank transaction. The bank statement matches their own records to the cent. Yet every month the app shows a different total for gas and eating out, some months over and some under, and the budget never balances. They have rebuilt their envelopes twice.',
    'bd-away': 'A couple in Elmport leave for a year of work abroad next month. Their rent, their car insurance and their quarterly tax payments will all go out by bill pay from checking while they are gone. None of them is due this week, so each one waits on the bill pay list. They want every payment checked before they go.'
  };
  var MOVES = { 'bd-twice': 'free', 'bd-hold': 'walk', 'bd-grace': 'twoneeds', 'bd-split': 'compare', 'bd-stub': 'split', 'bd-card': 'flip',
    'bd-trial': 'guess', 'bd-w4': 'ports', 'bd-fees': 'neighbor', 'bd-cap': 'upstream', 'bd-sync': 'shape', 'bd-away': 'every' };
  var GRADES = { 'bd-twice': 1, 'bd-hold': 2, 'bd-grace': 2, 'bd-split': 2, 'bd-stub': 2, 'bd-card': 3, 'bd-trial': 3, 'bd-w4': 3, 'bd-fees': 3,
    'bd-cap': 4, 'bd-sync': 4, 'bd-away': 4 };
  // The work order: questions the customer can be asked, and what they answer.
  var QUESTIONS = {
    'bd-twice': [['Did you set up autopay anywhere else?', 'Only in my bank bill pay, as far as I know.'], ['Did the phone bill go out twice?', 'No, once, as usual.']],
    'bd-hold': [['What did you pay for on the trip?', 'The hotel and some gas, on my debit card.'], ['When did the rent check go in?', 'On the first, two days after I got home.']],
    'bd-grace': [['Did anything change on the card?', 'I moved to the new travel card in March, at the same bank.'], ['Did you change the autopay?', 'No. The bank copied it across to the new card.']],
    'bd-split': [['When did it start?', 'With the first rent after the increase in June.'], ['How does each of you pay?', 'The split app sends us both a request, and an autopay at each of our banks pays it.'],
      ['Did either of you change anything in June?', 'Alex typed the new rent into the app. Sam says he touched nothing.']],
    'bd-stub': [['Did you change any benefits?', 'I clicked through open enrollment and kept my plans, I think.'], ['Did the tax change?', 'The city payroll tax went up a little in January.']],
    'bd-card': [['Does the new card work in shops?', 'Yes, at the grocery store and the pharmacy.'], ['Has the autopay ever missed before?', 'Never, in six years with them.']],
    'bd-trial': [['When does the charge come?', 'On the twelfth, the day I first signed up.'], ['Where did you first sign up?', 'On my phone, in the app, during the free trial.']],
    'bd-w4': [['Did either of you file a new form?', 'Yes, we both filled one in on the first day at the new jobs.'], ['Did the stubs show tax taken out?', 'Every stub has a tax line. We never checked the amount.']],
    'bd-fees': [['Did you send money to anyone lately?', 'My share of a dinner bill, through the payment app.'], ['Did your pay change?', 'No, the same as last month.']],
    'bd-cap': [['When did it start?', 'The week the kitchen job began.'], ['Has the bank changed your limit?', 'Not that I know of. I asked them to raise it, just in case.']],
    'bd-sync': [['Do the bank totals match your receipts?', 'To the cent, every month.'], ['Which categories swing the most?', 'Gas and eating out. Groceries a little.']],
    'bd-away': [['Which payments run while you are away?', 'Rent every month, the car insurance twice a year and the quarterly tax.'], ['Has any payee changed lately?', 'Not that we know of.']]
  };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'bd-twice': ['How a bill gets paid twice',
      'A bill can be paid two ways. Bank bill pay pushes the money: the bank sends it to the company on the date you set. Autopay at the company pulls it: the company takes the money from your account itself. Each one runs on its own, and neither knows about the other.\n\n' +
      'Here the power company website had its own autopay turned on during sign-up, so it pulled the bill while the bank bill pay sent it as well. The phone bill, sent once through the same bill pay, proved the bank service was working. A careful customer checks the company account online for autopay before setting up bank bill pay, and keeps only one of the two.\n\n' +
      'Most companies refund a payment made twice, or hold it as a credit toward the next bill. Ask which.'],
    'bd-hold': ['How a card hold lowers what you can spend',
      'When a hotel or a gas pump takes a debit card, it often places a hold first: an amount set aside until the real charge settles. The hold can be larger than the bill, and it can stay for several days after the final charge posts. The ledger balance on the statement does not count holds. The available balance does, and it is what a check or a payment draws on.\n\n' +
      'Here the hotel and gas holds were still sitting on the account when the rent check arrived. So the available balance was too small and two of the three payments came back. The statement looked healthy the whole time. A careful customer compares the ledger and available balances in the bank app, and asks the bank to release a hold once the final charge has posted.\n\n' +
      'Many banks refund an overdraft fee once when a hold caused it.'],
    'bd-grace': ['How a grace period works',
      'On most credit cards, new purchases cost no interest if the full statement balance is paid by the due date. That interest-free time is the grace period. It needs two things together: a payment on time, and a payment of the whole statement balance. A payment that is on time but smaller keeps the account in good standing, yet interest is charged on what is left.\n\n' +
      'When the account moved to the new card, the bank copied the autopay with the minimum payment as its amount. Every payment arrived on time, so the on-time mark was real, but only part of the balance was paid, and interest followed. A careful cardholder opens the autopay settings and checks the amount, not only the date.\n\n' +
      'On many cards the grace period comes back only after the balance is paid in full for a month or two. The card terms say how.'],
    'bd-split': ['How a split app requests each share',
      'A split app keeps a list of shared costs and sends each person a request for their share. Each one pays it from their own bank, often by an autopay, and the money lands in the joint account. A request can be a share of the total, which follows the total when it changes, or a fixed amount, which stays as it was set.\n\n' +
      'Alex had a share of the total, so it followed the June rent increase. Sam had a fixed amount from before, so it stayed at the old figure. Alex paying in full proved the app and the totals were right, and left only the steps on Sam\'s side. His autopay and his bank sent exactly what was asked. A careful household opens each request in the app and checks how it is worked out.\n\n' +
      'Look over every shared request when a shared cost changes. Fixed amounts never move by themselves.'],
    'bd-stub': ['Why the same salary can pay less',
      'Net pay is gross pay minus every deduction on the stub. Some come out before tax, such as retirement and health premiums, and some after. Taxes are worked out on what is left after the pre-tax deductions. So a change in any one line moves the net pay.\n\n' +
      'At open enrollment her old health plan was closed, and the system moved her to the nearest plan at the family price, which is higher. She clicked through without reading the summary. The gross pay was right and the tax line had barely moved. A careful employee lays an old stub beside a new one and compares the lines one by one, then checks the benefits confirmation that comes after enrollment.\n\n' +
      'Benefit choices are usually locked for the year. Many employers allow a fix only within a few weeks.'],
    'bd-card': ['Why autopay can miss a new card',
      'A company that takes autopay by card keeps the card number on file. When a bank sends a replacement card with a new number or a new expiry date, card networks offer an updater service that passes the new details to companies. Not every company uses it, and some get the update late.\n\n' +
      'Here the internet company still held the old card, so the autopay charge was declined, while the new card worked everywhere else. A one-time payment with the new card went through, which cleared the card, the network and the company billing in one go. Only the card on file was left. A careful customer updates the card at every company that bills it, or checks each one after the first month.\n\n' +
      'Many companies waive a late fee once when it came from a missed card update.'],
    'bd-trial': ['Where a subscription is really billed',
      'A subscription is billed by whoever took the first payment. Sign up on a phone and the app store usually bills it; sign up on the website and the company bills it. Elmport passes a website cancel on to the app store. Most real places do not: canceling in one place does nothing to the other.\n\n' +
      'She had signed up in the phone app, so the app store held the subscription. The website cancel was real and the confirmation was honest, but the notice to the app store never left the website, so the app plan went on renewing. The web plan charged nothing. A careful customer reads the charge on the statement, which names who billed it, cancels there, and then checks the subscription list in the app store settings.\n\n' +
      'Free trials often renew the day they end. The place that took the sign-up is the place that can end it.'],
    'bd-w4': ['How withholding can come up short',
      'Each employer withholds tax from each paycheck based on the withholding form on file. Unless the form says otherwise, each payroll treats its job as the only income in the household, so it uses the lowest tax rates. With two jobs in one household, each payroll withholds too little, and the gap shows up at filing time.\n\n' +
      'Her form did not check the two-jobs box, so the payroll firm worked out its withholding correctly from a form that left out the second job. The firm sent every payment it withheld, and the tax office posted it. A careful earner checks the year-to-date tax on a stub halfway through the year against an estimate of the tax owed, and files a new form if it is behind.\n\n' +
      'On the US W-4 this is Step 2, multiple jobs or spouse works. Underpaying can bring a penalty as well as a bill.'],
    'bd-fees': ['How a pending transfer drains an account',
      'Every payment from checking draws on the same available balance. A transfer that goes pending takes its money out of what is available straight away, even before it reaches anyone. If it sits pending for days, everything else that draws on the account that week gets less.\n\n' +
      'The payment app transfer for the dinner had been held for review, so the money left the available balance but never reached the friend. The phone autopay and the savings rule then found less than usual, and both paid only part. They were the victims, not the cause. A careful customer reads the list of pending items in the bank app and asks about any that have sat for more than a few days.\n\n' +
      'Payment apps can hold a transfer for a security check. The app shows why, and the support page says how to release it.'],
    'bd-cap': ['Why a daily limit trips on a doubled payment',
      'Banks limit how much can leave an account by transfer in one day. Transfers within the limit go out. Once the day\'s total passes it, the rest are refused and tried again later, so payments stop and start.\n\n' +
      'The contractor had been added to the payee list twice, once when the app froze and again when it came back, so every Friday two transfers ran instead of one. The doubled total pushed the day over the limit, and the savings transfer was refused along with it. What did get out was one payment at a time, so nothing looked doubled at the far end. The limit was doing its job. Raising it would have let both payments through, and the contractor would have been paid twice every week. A careful customer reads the payee list and the scheduled transfers before asking for a higher limit.\n\n' +
      'Ask the contractor to return any payment that went through twice, and keep the bank records of each one.'],
    'bd-sync': ['Why a budget app can count a purchase twice',
      'A budget app reads the bank account through a feed and brings in each transaction. Many purchases start as pending and change when they post: a gas pump hold becomes the real fill-up, and a restaurant bill gains the tip. A good import replaces the pending line with the posted one.\n\n' +
      'This app was bringing pending lines in on one day and their posted versions on another, sometimes in the next month. So a quick count of the money looked right, while the totals for gas and eating out swung up and down. A careful budgeter compares the app list with the bank statement line by line for one category, and turns off pending import or deletes the doubles.\n\n' +
      'Gas and eating out swing most, because their final amounts differ from the first hold.'],
    'bd-away': ['Why a scheduled payment needs a test',
      'Bill pay sends each scheduled payment to the payee details stored for it: a name, an address or account number, and a reference. Payees change banks, and a payment sent to old details is refused or returned, sometimes weeks later.\n\n' +
      'The tax office had moved its payments to new bank details, and the tax payee still held the old ones. So the quarterly payment would have bounced while the couple were away. Nothing showed it until that payment was run. Rent and insurance went through when tested. A careful customer checks every payee against a recent bill or notice, and sends a small test or an early payment before leaving.\n\n' +
      'A missed tax installment can bring a penalty. Tax offices publish their payment details on their own website.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'process'; var j = { id: id, skin: 'process', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more) for (var k in more) j[k] = more[k];
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }

  SC.addSet({ id: 'budget', area: 'Office and money', shop: 'money', title: 'Budgets and bills',
    blurb: 'Bills, holds, pay stubs and budgets in the made-up town of Elmport. Trace where the money went. These are made-up rules; real banks and rules vary.', jobs: [

    // 1. The phone bill goes through the same bill pay and clears it; only the power side is left.
    job('bd-twice', [['Power account', 'steady'], ['Phone bill', 'steady']], { title: 'Power bill paid twice',
      story: 'The power account was paid twice this month, though the phone bill went out once through the same bill pay. The bank bill pay must have sent it twice.',
      parts: [p('supply', 0, 1, 'Checking'), p('wire', 1, 1, 'Bill pay', [0]), p('load', 2, 0, 'Phone bill', [1]), p('wire', 2, 1, 'Power payee', [1]),
        p('wire', 3, 1, 'Power site', [3]), p('load', 4, 1, 'Power account', [4])],
      modules: [], fault: [4, 'high'], modes2: 1,
      manual: {
        system: 'In Elmport the bank bill pay sends each bill from checking on its due date. The phone bill goes straight to the phone company. The power bill goes to the power payee on the bill pay list and on to the power company website. The website posts it to the power account, and each account shows what reaches it.',
        modules: {},
        parts: { 0: 'Checking: the everyday account.', 1: 'Bill pay: the bank service that sends each bill.', 2: 'Phone bill: what reaches the phone company.',
          3: 'Power payee: the power company on the bill pay list.', 4: 'Power site: the power company website.',
          5: 'Power account: what the power company has received.' },
        notes: ['Tip: start with what you can already see. If another bill went through, everything the two share is fine.',
          'Symptom: one bill paid twice, another paid once. Check from the point where they split.'] } },
      { herring: 'Bill pay' }),

    // 2. The statement is fine; walk from the account to the rent, one step at a time.
    job('bd-hold', [['Statement', 'steady'], ['Bills paid', 'dim']], { title: 'Fees with money in the bank',
      story: 'The statement shows plenty in checking, but only part of the bills paid went through this week, and the bank charged a fee. The rent check must have gone in before my pay did.',
      parts: [p('supply', 0, 1, 'Paycheck'), p('wire', 1, 1, 'Checking', [0]), p('meter', 2, 0, 'Statement', [1]), p('wire', 2, 1, 'Card holds', [1]),
        p('wire', 3, 1, 'Available', [3]), p('wire', 4, 1, 'Check clearing', [4]), p('wire', 5, 1, 'Landlord bank', [5]), p('load', 6, 1, 'Bills paid', [6])],
      modules: [], fault: [3, 'weak'],
      manual: {
        system: 'In Elmport pay lands in checking, and the statement shows the ledger balance: all the money in the account. Card purchases that have not settled are holds, which leave less to spend. The available balance is what each payment draws on when it clears. The rent check is the largest: it goes through check clearing to the landlord bank. The bills paid line shows how much of the week\'s payments went through.',
        modules: {},
        parts: { 0: 'Paycheck: the monthly pay.', 1: 'Checking: the everyday account.', 2: 'Statement: the ledger balance on the statement.',
          3: 'Card holds: amounts set aside for card purchases until they settle.', 4: 'Available: the balance a payment can use.',
          5: 'Check clearing: presents the check to the bank for payment.', 6: 'Landlord bank: the bank where the landlord deposits the rent.', 7: 'Bills paid: how much of the week\'s payments went through.' },
        notes: ['Tip: walk the money in the order it travels. The trouble sits between the last good reading and the first low one.',
          'Symptom: a healthy statement, the week\'s bills only partly paid. Check each step between the statement and the bills.'] } },
      {}),

    // 3. Two roommates pay the same way; Alex's share clears the app and the total, and leaves four steps on Sam's side.
    job('bd-split', [['Alex paid', 'steady'], ['Sam paid', 'dim']], { title: 'One share of the rent comes up low',
      story: 'Alex paid in full every month, but Sam paid less than normal since the rent went up in June. Sam swears he changed nothing, so Sam\'s bank must be keeping some back.',
      parts: [p('supply', 0, 1, 'Rent due'), p('wire', 1, 1, 'Split app', [0]), p('wire', 2, 0, 'Alex\'s request', [1]), p('wire', 3, 0, 'Alex autopay', [2]), p('wire', 4, 0, 'Alex\'s bank', [3]),
        p('wire', 5, 0, 'Alex transfer', [4]), p('load', 6, 0, 'Alex paid', [5]), p('wire', 2, 2, 'Sam\'s request', [1]), p('wire', 3, 2, 'Sam autopay', [7]), p('wire', 4, 2, 'Sam\'s bank', [8]),
        p('wire', 5, 2, 'Sam transfer', [9]), p('load', 6, 2, 'Sam paid', [10])],
      modules: [], fault: [7, 'weak'],
      manual: {
        system: 'In Elmport the rent and the bills due each month are entered in a split app. The app sends each roommate a request for their share. Each roommate has an autopay at their own bank that pays the request, and the bank sends the transfer to the joint account. The two sides work the same way, so the one that arrives in full shows what the shared steps are doing.',
        modules: {},
        parts: { 0: 'Rent due: the rent and bills for the month.', 1: 'Split app: holds the total and sends the requests.', 2: 'Alex\'s request: the monthly request to Alex.',
          3: 'Alex autopay: the standing payment Alex set up to pay each request.', 4: 'Alex\'s bank: sends the payment from Alex\'s account.',
          5: 'Alex transfer: the payment on its way to the joint account.', 6: 'Alex paid: what reaches the joint account from Alex.', 7: 'Sam\'s request: the monthly request to Sam.',
          8: 'Sam autopay: the standing payment Sam set up to pay each request.', 9: 'Sam\'s bank: sends the payment from Sam\'s account.',
          10: 'Sam transfer: the payment on its way to the joint account.', 11: 'Sam paid: what reaches the joint account from Sam.' },
        notes: ['Tip: when two sides work the same way and one is fine, everything they share is fine too. Look only at what the low side has to itself.',
          'Symptom: one share low, the other in full. Causes: anything on the low side, from its request to its transfer.'] } },
      { herring: 'Sam\'s bank' }),

    // 4. The grace check needs the payment on time and in full; the on-time mark clears one side.
    job('bd-grace', [['On time', 'steady'], ['Balance cleared', 'dim']], { title: 'Interest on a card paid on time',
      story: 'Every statement is marked on time, but this month the balance cleared only in part and interest was charged on all my purchases. The card bank must be late posting my payment.',
      parts: [p('supply', 0, 0, 'Card bill'), p('wire', 1, 0, 'Payment date', [0]), p('meter', 2, 0, 'On time', [1]),
        p('supply', 0, 2, 'Checking'), p('wire', 1, 2, 'Autopay', [3]), p('wire', 2, 2, 'Pay amount', [4]), p('wire', 3, 2, 'Card bank', [5]),
        p('and', 4, 1, 'Grace check', [1, 6]), p('wire', 5, 1, 'Statement', [7]), p('load', 6, 1, 'Balance cleared', [8])],
      modules: [], fault: [5, 'weak'],
      manual: {
        system: 'In Elmport a card statement clears with no interest only when two things arrive together: a payment by the due date, and a payment of the whole statement balance. The card bill sets the day the payment is due, and the on-time mark shows it was met. Autopay takes its payment from checking and sends it to the card bank. The grace check waits for both, and the statement shows whether the card cleared.',
        modules: {},
        parts: { 0: 'Card bill: the monthly bill, with the day the payment is due.', 1: 'Payment date: the day the payment arrived.', 2: 'On time: the on-time mark on each statement.',
          3: 'Checking: the everyday account.', 4: 'Autopay: the monthly card payment from checking.',
          5: 'Pay amount: the autopay setting for how much to send.', 6: 'Card bank: receives the payment for the card.',
          7: 'Grace check: needs a payment on time and in full.', 8: 'Statement: the monthly card statement.', 9: 'Balance cleared: the balance paid off with no interest.' },
        notes: ['Tip: when a step needs two things and comes up low, one of the two is low. You can already see one, so follow the other.',
          'Symptom: paid on time, interest charged. Causes: anything on the money side, or the statement after the grace check.'] } },
      {}),

    // 5. Six deductions between a good gross and a low net: test the middle.
    job('bd-stub', [['Gross pay', 'steady'], ['Net pay', 'dim']], { title: 'Smaller paycheck, same salary',
      story: 'Gross pay on my stub is the same as last year, but net pay dropped in January. The city raised its payroll tax, so the tax withheld must be the reason.',
      parts: [p('supply', 0, 1, 'Salary'), p('meter', 1, 0, 'Gross pay', [0]), p('wire', 1, 1, 'Payroll', [0]), p('wire', 2, 1, 'Retirement', [2]),
        p('wire', 3, 1, 'Health plan', [3]), p('wire', 4, 1, 'Dental plan', [4]), p('wire', 5, 1, 'Tax withheld', [5]), p('wire', 6, 1, 'Direct deposit', [6]),
        p('load', 7, 1, 'Net pay', [7])],
      modules: [], fault: [4, 'weak'],
      manual: {
        system: 'In Elmport the employer pay run starts from the gross pay on the stub. Each deduction then takes its share in turn: retirement, the health premium, the dental premium and the tax withheld. What is left goes by direct deposit to checking as net pay. Each line on the stub can be checked against the plan papers.',
        modules: {},
        parts: { 0: 'Salary: the yearly salary, paid monthly.', 1: 'Gross pay: the gross pay line on the stub.', 2: 'Payroll: the employer pay run.',
          3: 'Retirement: the retirement plan contribution.', 4: 'Health plan: the monthly price of the health insurance plan she is in.', 5: 'Dental plan: the monthly price of the dental plan she is in.',
          6: 'Tax withheld: income tax and the city payroll tax.', 7: 'Direct deposit: sends the net pay to checking.', 8: 'Net pay: what lands in checking.' },
        notes: ['Tip: on a long line of deductions with one good reading at the top, check the middle first. Each check halves what is left.',
          'Symptom: the same gross pay, less net pay. Check each deduction between them.'] } },
      { herring: 'Tax withheld' }),

    // 6. Make a one-time payment: if it posts, the card, the network and the billing are fine.
    job('bd-card', [['Internet bill', 'dark']], { title: 'Autopay missed after a new card',
      story: 'Since my new card came, the internet bill shows nothing paid and a late fee, though the card works in shops. The billing desk must have lost my autopay.',
      parts: [p('supply', 0, 1, 'New card'), p('wire', 1, 1, 'Card network', [0]), p('switch', 2, 0, 'One-time', [1], { on: 0 }), p('wire', 2, 2, 'Saved card', [1]),
        p('switch', 3, 2, 'Autopay', [3], { on: 1 }), p('or', 4, 1, 'Payments', [2, 4]), p('wire', 5, 1, 'Billing desk', [5]), p('load', 6, 1, 'Internet bill', [6])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'In Elmport the internet bill is paid by card. Autopay charges the card number the internet company keeps on file each month, and a one-time payment charges the card typed in that day. Both go through the card network to the payments desk, which takes either one. The billing desk then posts the payment to the internet bill.',
        modules: {},
        parts: { 0: 'New card: the replacement debit card.', 1: 'Card network: carries card payments.', 2: 'One-time: a payment made by hand with the card typed in, off until used.',
          3: 'Saved card: the card number stored with the internet company for autopay.', 4: 'Autopay: the monthly charge, on.', 5: 'Payments: takes a payment from either route.',
          6: 'Billing desk: posts payments to the account.', 7: 'Internet bill: what the internet company shows as paid.' },
        notes: ['Tip: when two routes share a path, try the other one. If it works, everything they share is fine.',
          'Symptom: autopay missed after a new card. Causes: anything from the card to the bill.'] } },
      { herring: 'Billing desk' }),

    // 7. She blames the website plan: test the guess first, then follow the cancel to the other place that bills.
    job('bd-trial', [['Video charge', 'steady'], ['Cancel email', 'steady']], { title: 'Canceled plan still charges',
      story: 'I canceled on the website weeks ago and got the cancel email, but a video charge still comes every month. The web plan must still be running.',
      parts: [p('supply', 0, 1, 'Web cancel'), p('meter', 1, 0, 'Cancel email', [0]), p('not', 1, 1, 'Web plan', [0]), p('wire', 1, 2, 'Cancel notice', [0]),
        p('wire', 2, 2, 'Store inbox', [3]), p('not', 3, 2, 'App plan', [4]), p('or', 4, 1, 'Renewals', [2, 5]), p('load', 5, 1, 'Video charge', [6])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'In Elmport a video plan can be billed on the website or through the app store, and each one renews every month until a cancel reaches it. A cancel on the website ends the web plan at once and sends a confirmation. The website also passes the cancel on to the app store, where it lands in the store inbox and ends the app plan. While either plan is still renewing, the video charge leaves the debit card.',
        modules: {},
        parts: { 0: 'Web cancel: the cancel she made on the streaming website.', 1: 'Cancel email: the confirmation the website sent.',
          2: 'Web plan: the plan as billed on the website. It renews until a cancel reaches it.', 3: 'Cancel notice: the message the website sends the app store when a plan is canceled.',
          4: 'Store inbox: where the app store takes in messages from video companies.', 5: 'App plan: the plan as billed through the app store. It renews until a cancel reaches it.',
          6: 'Renewals: charges the debit card while either plan is renewing.', 7: 'Video charge: what leaves the debit card each month.' },
        notes: ['Tip: the customer\'s guess is a lead, not a fact. Check what it would show before you chase it.',
          'Symptom: a charge after a cancel. Causes: a plan that renews with the cancel in hand, or a cancel that never got to it.'] } },
      { herring: 'Web plan' }),

    // 8. Two payments low from one account: the one drawing it down shows nothing of its own.
    job('bd-fees', [['Phone bill', 'dim'], ['Savings', 'dim']], { title: 'Two payments come up low',
      story: 'The phone bill was only partly paid and savings got a trickle this month, though my pay was the same as last month.',
      parts: [p('supply', 0, 1, 'Paycheck'), p('wire', 1, 1, 'Deposit', [0]), p('wire', 2, 1, 'Checking', [1]), p('wire', 3, 0, 'Phone pay', [2]),
        p('load', 4, 0, 'Phone bill', [3]), p('wire', 3, 1, 'Savings rule', [2]), p('load', 4, 1, 'Savings', [5]), p('wire', 3, 2, 'Debit card', [2]),
        p('wire', 3, 3, 'Pay app', [2]), p('switch', 4, 2, 'Test buy', [7], { on: 0 }), p('load', 5, 2, 'Shop', [9]),
        p('switch', 4, 3, 'Test send', [8], { on: 0 }), p('load', 5, 3, 'Friend', [11])],
      modules: [], fault: [8, 'short'],
      manual: {
        system: 'In Elmport pay is deposited into checking. The phone payment, the savings rule, the debit card and the payment app all draw on the same balance in checking. Money set aside for a payment that is still pending is not available to anything else that day. The phone bill and the savings show what reaches them, and a small test purchase or test transfer shows what gets through the card or the app.',
        modules: {},
        parts: { 0: 'Paycheck: the monthly pay.', 1: 'Deposit: the direct deposit into checking.', 2: 'Checking: the everyday account, shared by every payment after it.',
          3: 'Phone pay: the phone autopay.', 4: 'Phone bill: what reaches the phone company.', 5: 'Savings rule: the payday transfer to savings.',
          6: 'Savings: what reaches savings.', 7: 'Debit card: card purchases and their holds.', 8: 'Pay app: transfers to friends through the payment app.',
          9: 'Test buy: a test purchase with the debit card, off until made.', 10: 'Shop: what reaches the shop.',
          11: 'Test send: a test transfer through the payment app, off until sent.', 12: 'Friend: what reaches the friend.' },
        notes: ['Tip: when two things on one account both come up low, the one drawing too much may be a third that shows nothing.',
          'Symptom: two payments low from one account. Causes: the pay, the deposit, the account, or anything else drawing on it.'] } },
      {}),

    // 9. Read what comes out of the closed payroll firm before blaming the tax office.
    job('bd-w4', [['Gross pay', 'steady'], ['Tax credited', 'dim']], { title: 'A tax bill at filing time',
      story: 'Gross pay is right on every stub, but tax credited for the year is a trickle and we owe a big bill. The tax office must have lost some of the payments.',
      parts: [p('supply', 0, 1, 'Wages'), p('wire', 1, 1, 'Pay run', [0]), p('meter', 2, 0, 'Gross pay', [1]), p('wire', 2, 1, 'Tax form', [1]),
        p('wire', 3, 1, 'Tax calc', [3]), p('wire', 4, 1, 'Remittance', [4]), p('wire', 5, 1, 'Tax office', [5]), p('wire', 6, 1, 'Tax account', [6]),
        p('load', 7, 1, 'Tax credited', [7])],
      modules: [{ id: 'payroll', name: 'Payroll firm', line: 'The outside firm that works out the withholding and sends it on. What it sends can be checked without opening its books.', parts: [3, 4, 5] }],
      fault: [3, 'weak'],
      manual: {
        system: 'In Elmport wages are paid in a pay run, and the stub shows the gross pay. The payroll firm reads the withholding form each worker files, works out the tax to take from each check, and sends it to the tax office. The tax office posts each payment to the worker\'s tax account. The tax credited line shows what the tax office has on record for the year.',
        modules: { payroll: 'Payroll firm: the withholding form on file, the tax calculation and the payments out. Test from outside: the remittance.' },
        parts: { 0: 'Wages: what the job pays.', 1: 'Pay run: the employer payroll each payday.', 2: 'Gross pay: the gross pay line on the stub.',
          3: 'Tax form: the withholding form on file.', 4: 'Tax calc: works out the tax to take from each check.',
          5: 'Remittance: sends the withheld tax to the tax office.', 6: 'Tax office: receives the payments.', 7: 'Tax account: the year\'s record for the worker.',
          8: 'Tax credited: the tax on record for the year.' },
        notes: ['Tip: before you blame a whole office, check what was sent to it.',
          'Symptom: gross pay right, little tax on record. Check each step from the payroll firm to the tax account.'] } },
      { herring: 'Tax office' }),

    // 10. The cap is doing its job; raising it brings the customer back. Look before it.
    job('bd-cap', [['Contractor', 'flickering'], ['Savings', 'flickering']], { title: 'Transfers stop and start',
      story: 'Since the kitchen job began, transfers to the contractor and to savings both stop and start. The bank must have lowered my daily cap.',
      parts: [p('supply', 0, 1, 'Checking'), p('meter', 1, 0, 'Balance', [0]), p('wire', 1, 1, 'Transfers', [0]), p('wire', 2, 1, 'Payee list', [2]),
        p('wire', 3, 1, 'Schedule', [3]), p('limit', 4, 1, 'Daily cap', [4], { max: 2 }), p('buffer', 5, 1, 'Clearing', [5]), p('load', 6, 0, 'Contractor', [6]),
        p('load', 6, 2, 'Savings', [6])],
      modules: [{ id: 'app', name: 'Bank app', line: 'The payee list and the schedule of transfers. What it sends out can be checked without opening the settings.', parts: [3, 4] }],
      fault: [3, 'high'], kills: [{ p: 5 }],
      manual: {
        system: 'In Elmport the transfer service sends money from checking to each payee the customer has added in the bank app, on the dates in its schedule. Every transfer leaving checking passes the daily cap, which lets money out while the day\'s total is within the limit. Past the limit, transfers are refused and tried again, so they stop and start. Clearing carries each transfer that gets out to the other bank, one payment at a time. The contractor and the savings each show what reaches them.',
        modules: { app: 'Bank app: the payee list and the schedule. Test from outside: the schedule, where transfers leave the app.' },
        parts: { 0: 'Checking: the everyday account.', 1: 'Balance: the balance in the bank app.', 2: 'Transfers: the bank service that carries each transfer.',
          3: 'Payee list: the people and companies the account can pay.', 4: 'Schedule: the dates each transfer runs.',
          5: 'Daily cap: the most that can leave checking in a day.', 6: 'Clearing: carries each transfer the cap lets out to the other bank.',
          7: 'Contractor: what reaches the contractor.', 8: 'Savings: what reaches savings.' },
        notes: ['Tip: the part that cuts in is not always the cause. Check what reaches it before you change it.',
          'Symptom table: transfers that stop and start. Causes: a cap that cuts in early, a step that sends them unevenly, or more reaching the cap than the account plans to send.'] } },
      { herring: 'Daily cap' }),

    // 11. Every count is right; only a trace over time shows where the pace turns erratic.
    job('bd-sync', [['Bank balance', 'steady'], ['Budget', 'flickering']], { title: 'The budget never balances',
      story: 'The bank balance is steady and right, but the budget comes out uneven every month and never balances. My envelopes must be set up wrong.',
      parts: [p('supply', 0, 1, 'Bank account'), p('meter', 1, 0, 'Bank balance', [0]), p('wire', 1, 1, 'Bank feed', [0]), p('wire', 2, 1, 'Import', [2]),
        p('wire', 3, 1, 'Categorize', [3]), p('wire', 4, 1, 'Envelopes', [4]), p('wire', 5, 1, 'Month close', [5]), p('load', 6, 1, 'Budget', [6])],
      modules: [], fault: [3, 'noisy'],
      manual: {
        system: 'In Elmport a budget app reads the bank account through a bank feed. Each transaction is brought into the app, filed under a category such as gas or groceries, and set against that category\'s envelope. At month close the app adds it all up as the budget. A count check shows only how much arrives, not whether it arrives at an even pace.',
        modules: {},
        parts: { 0: 'Bank account: the household checking.', 1: 'Bank balance: the balance on the statement.', 2: 'Bank feed: the link from the bank to the app.',
          3: 'Import: brings each transaction into the app.', 4: 'Categorize: files each transaction under a category.', 5: 'Envelopes: the monthly plan for each category.',
          6: 'Month close: adds up the month.', 7: 'Budget: the month\'s result in the app.' },
        notes: ['Tip: when the amounts are right and the result is still uneven, a quick count says nothing. Trace the flow over time on each side of each step.',
          'Symptom table: a budget that swings from month to month. Causes: a step that makes the amounts uneven or drops items.'] } },
      { herring: 'Envelopes' }),

    // 12. An inspection: nothing is due, so every payment is on hold. Release each one and see it arrive.
    job('bd-away', [['Balance', 'steady']], { title: 'Check every payment before a trip',
      story: 'We leave for a year abroad next month. The balance is steady, and nothing is due this week. Check that every payment will go through while we are away.',
      parts: [p('supply', 0, 2, 'Checking'), p('meter', 1, 0, 'Balance', [0]), p('wire', 1, 2, 'Bill pay', [0]),
        p('switch', 2, 1, 'Rent', [2], { on: 0 }), p('wire', 3, 1, 'Rent payee', [3]), p('load', 4, 1, 'Landlord', [4]),
        p('switch', 2, 2, 'Insurance', [2], { on: 0 }), p('wire', 3, 2, 'Insurer payee', [6]), p('load', 4, 2, 'Insurer', [7]),
        p('switch', 2, 3, 'Quarterly tax', [2], { on: 0 }), p('wire', 3, 3, 'Tax payee', [9]), p('load', 4, 3, 'Tax office', [10])],
      modules: [], fault: [10, 'dead'], inspect: 1, limit: { min: 35 },
      manual: {
        system: 'In Elmport bill pay sends every scheduled payment from checking. Each payment waits on hold until its date, then goes to its payee and on to the company. A test payment can be released early to see it arrive. While a payment is on hold, nothing after it shows anything, right or wrong.',
        modules: {},
        parts: { 0: 'Checking: the everyday account.', 1: 'Balance: the balance in the bank app.', 2: 'Bill pay: the bank service that sends scheduled payments.',
          3: 'Rent: the monthly rent, on hold until its date.', 4: 'Rent payee: the landlord on the payee list.', 5: 'Landlord: what reaches the landlord.',
          6: 'Insurance: the car insurance, on hold until its date.', 7: 'Insurer payee: the insurer on the payee list.', 8: 'Insurer: what reaches the insurer.',
          9: 'Quarterly tax: the quarterly tax payment, on hold until its date.', 10: 'Tax payee: the tax office on the payee list.',
          11: 'Tax office: what reaches the tax office.' },
        notes: ['Tip: a payment on hold shows nothing, right or wrong. Release each one and see it arrive before you sign off.',
          'Checklist: rent, insurance and the quarterly tax, each released and seen to arrive.'] } })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
