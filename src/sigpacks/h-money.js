/* Signal set: Month end (the Money and paperwork shop's hard set; docs/shops/personal-finance.md, real cases in
   docs/research/master-class/precision.md). Six boards at grades 3 and 4 on the process skin, checked by
   test/test-hard-sets.js with its pars in test/fixtures/hard/money.json. On each one some total agrees and the answer
   is still wrong: a backup payment that hides the first one, a fee taken before the money is sent, an escrow account
   topped up and low again, a new register set up from the old one, an estimate and its bill both on the books, and
   batches that land in the next month. A made-up town and made-up rules. Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'hmn-dues': 'The Elmport swim club has 210 families and one volunteer treasurer. Members pay by a monthly draw from their own bank, and most have a credit card on file as a spare. One family has asked why their card is charged every month when they never use it for the club. The treasurer has the draw report, the card report and an hour before the board meets.',
    'hmn-truck': 'A taco truck in Elmport takes cards all week and cash at the weekend market. The owner moved to a new card company in March because its rate was lower. Since then the bank money never matches the sales, and he has started to wonder about his weekday helper. The helper has kept every closing slip in a shoe box.',
    'hmn-escrow': 'A couple in Elmport built a house on an empty lot two years ago. Each month they send one amount to their loan company. Part of it is set aside to pay the property tax and the insurance when those bills come. Last spring a letter asked them to make up a gap, and they paid it the same day. This spring the same letter came again.',
    'hmn-garden': 'An Elmport hardware store has a register at the front and one out in the garden center. The owner files the town sales tax herself at the end of the month. Both registers ring up plenty of sales, and the cash drawers count out to the dollar. Last week she bought a new register for the garden center and had it copied from the old one so that nobody had to type in the stock.',
    'hmn-lab': 'A two-vet animal clinic in Elmport sends its blood tests to an outside lab. The lab bills late, so at the end of each month the bookkeeper puts in an estimate for the tests not billed yet. She is on leave, and a temp closed the books for April. One of the vets looked at the report and asked whether the clinic had started testing goldfish.',
    'hmn-cutoff': 'The Elmport museum closes its books on December 31, and the gift shop is the last thing to check. The shop takes cash and cards and banks both every day. Totals for the whole year already match the bank. The museum board wants to know that each day of sales is counted in the year it happened before it signs the report.'
  };
  var MOVES = { 'hmn-dues': 'hidden', 'hmn-truck': 'flip', 'hmn-escrow': 'upstream', 'hmn-garden': 'compare', 'hmn-lab': 'ports', 'hmn-cutoff': 'shape' };
  var GRADES = { 'hmn-dues': 3, 'hmn-truck': 3, 'hmn-escrow': 4, 'hmn-garden': 4, 'hmn-lab': 4, 'hmn-cutoff': 4 };
  // The how-it-works cards for the Field manual, shown after the job is solved.
  var HOW = {
    'hmn-dues': ['When the backup hides the failure',
      'A club that draws dues from a bank account needs two numbers: the account number and the routing number, which says which bank to ask. When two banks merge, the old routing number keeps working for a while and is then retired. Draws sent to it come back.\n\n' +
      'This family\'s bank had merged. Every draw came back, and every month the club\'s backup stepped in and charged their card. The dues were paid on time, so the report everyone looked at was right. The only sign was the card fee.\n\n' +
      'Treasurers read the backup report as well as the paid report. A spare that works every month is not a spare any more. It is covering for something.'],
    'hmn-truck': ['Why card deposits can be smaller than card sales',
      'A card company takes a fee out of every sale. It can do it two ways. It can send each day\'s sales in full and bill the fees once a month, or take the fees out first and send what is left. The second way leaves every deposit a little smaller than the sales slip.\n\n' +
      'The new account had been set up to take its fees first. The sales were right, the slips were right and nobody had touched the money. On market days the cash covered the gap, so the trouble only showed on weekdays, when cards were the only money coming in.\n\n' +
      'Bookkeepers record the full sale and the fee as two lines. Then the deposit matches, and the cost of taking cards can be seen.'],
    'hmn-escrow': ['Why an escrow account keeps running low',
      'A loan company can collect property tax and insurance with the monthly payment and hold the money in an escrow account until the bills come. How much it collects is an estimate, made once a year from the last bills it saw.\n\n' +
      'The first tax bill on this house was for an empty lot. The next one was for a lot with a house on it, and it was several times larger, but the estimate was still made from the old one. Paying in the difference filled the account for one year. The same low estimate then drained it again.\n\n' +
      'When an account runs low twice, filling it is not the repair. The question is who decides how much goes in, and from which bill.'],
    'hmn-garden': ['A new machine with the old mistake in it',
      'A register decides the tax by the group an item belongs to. In Elmport fresh food has no sales tax and plants do. Put an item in the wrong group and it still sells at the right price, the drawer still counts out, and the tax on it is never collected.\n\n' +
      'The herb pots in the garden center had been entered with the fresh herbs, so part of every day\'s sales passed with no tax. The owner blamed the register and replaced it, but the new one was loaded from the old one, item groups and all. The fault moved across with the copy.\n\n' +
      'When a new part behaves just like the old one, ask what the two have in common. Settings travel.'],
    'hmn-lab': ['An estimate has to come back out',
      'Bills often arrive after the month they belong to. To keep each month honest, a bookkeeper puts in an estimate at month end, called an accrual. Early the next month the estimate is reversed, so that when the real bill is entered the cost is counted once.\n\n' +
      'The temp did not know about that second half. The estimate for March stayed in, and then the lab\'s real bill went in on top of it. The clinic had paid the lab once, and the bank agreed. The report said it had spent twice.\n\n' +
      'The bank shows what was paid. The report shows what was counted. When one is right and the other is too large, look at entries that never touch the bank.'],
    'hmn-cutoff': ['Right total, wrong year',
      'Auditors call it cutoff: each sale must be counted in the period it happened. A shop closes its card sales in one batch at the end of the day. If the batch closes after midnight, the card company dates it the next day, and nobody notices, because over a month the totals still match.\n\n' +
      'Here the card machine was set to close its batch at two in the morning. Every day of card sales was counted a day late, and the sales of December 31 landed in January. The cash side was on time, which is why the two had to be followed one at a time.\n\n' +
      'An amount check asks how much. A cutoff check asks when. An auditor takes a few days on each side of the line and follows them all the way to the bank.']
  };
  function job(id, says, rig, more) {
    rig.skin = 'process'; if (!rig.modules) rig.modules = [];
    var j = { id: id, skin: 'process', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id], how: { h: HOW[id][0], b: HOW[id][1] } };
    if (more) for (var k in more) j[k] = more[k];
    if (j.questions) { j.questions = j.questions.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    return j;
  }
  SC.addSet({ id: 'hard-money', shop: 'money', area: 'Office and money', title: 'Month end', blurb: 'The totals agree and the answer is still wrong. Made-up town, made-up rules.', jobs: [

    // 1. The dues are paid every month, because the spare pays them: the paid report hides a draw that never works.
    job('hmn-dues', [['Dues paid', 'steady'], ['Card fees', 'steady']], { title: 'The family with two ways to pay',
      story: 'Dues paid is right for this family every month. But Card fees shows a charge each time, and they say they never use that card. They think we mixed them up with someone else.',
      parts: [p('supply', 0, 1, 'Member bank'), p('wire', 1, 1, 'Member form', [0]), p('wire', 2, 1, 'Routing number', [1]), p('wire', 3, 1, 'Draw file', [2]), p('wire', 4, 1, 'Club bank', [3]),
        p('not', 5, 2, 'Backup card', [4]), p('load', 6, 3, 'Card fees', [5]), p('or', 6, 1, 'Dues desk', [4, 5]), p('load', 7, 1, 'Dues paid', [7])],
      fault: [2, 'dead'],
      manual: {
        system: 'Each month the club asks the member\'s bank for the dues, using what the family wrote down when they joined. The money comes to the club bank, and the dues desk marks the family paid. If nothing arrives, the card on file is charged in its place, and the card company adds a fee. The dues desk counts the money either way.',
        modules: {},
        parts: { 0: 'Member bank: where the family keeps its money.', 1: 'Member form: the account details the family gave when they joined.', 2: 'Routing number: tells the draw which bank to go to.',
          3: 'Draw file: the list of draws the club sends out each month.', 4: 'Club bank: takes in the draws that arrive.', 5: 'Backup card: charged only in a month when no draw arrives.',
          6: 'Card fees: what the card company charges the club for this family.', 7: 'Dues desk: marks the family paid from the draw or from the card.', 8: 'Dues paid: the report the board reads.' },
        notes: ['Tip: when there are two ways to pay, a paid report does not say which one paid. Look at the one nobody watches.',
          'Symptom: the dues are right and the card is charged every month. Find out why the first way of paying brings nothing.'] } }),

    // 2. The cash hides the gap on market days; the weekday setting shows it.
    job('hmn-truck', [['Deposits', 'dim'], ['Sales report', 'steady']], { title: 'The taco truck comes up light',
      story: 'My Sales report is right to the dollar, but on weekdays the Deposits come up low. Weekends look fine. My weekday helper closes the truck, and I hate what I am thinking.',
      parts: [p('supply', 0, 1, 'Card sales'), p('meter', 1, 0, 'Sales report', [0]), p('wire', 1, 1, 'Card reader', [0]), p('wire', 2, 1, 'Day batch', [2]), p('wire', 3, 1, 'Fee setting', [3]),
        p('wire', 4, 1, 'Payout', [4]), p('supply', 3, 3, 'Cash sales'), p('switch', 4, 3, 'Cash drop', [6], { on: 0 }), p('or', 5, 2, 'Bank intake', [5, 7]), p('wire', 6, 2, 'Bank feed', [8]), p('load', 7, 2, 'Deposits', [9])],
      fault: [4, 'weak'],
      manual: {
        system: 'Card sales go through the reader and close in one batch a day. The card company pays those sales into the bank and collects its own charges once a month. On market days the cash goes to the same bank, and a good cash day can carry the account on its own. The bank feed then shows the owner what came in.',
        modules: {},
        parts: { 0: 'Card sales: what customers paid by card.', 1: 'Sales report: the card sales as the truck rang them up.', 2: 'Card reader: takes each card at the window.', 3: 'Day batch: the day\'s card sales, sent in together at closing.',
          4: 'Fee setting: says when the card company collects what it charges.', 5: 'Payout: the card company\'s transfer to the bank.', 6: 'Cash sales: what customers paid in cash.',
          7: 'Cash drop: the cash bag, banked on market days only.', 8: 'Bank intake: where the bank takes in both kinds of money.', 9: 'Bank feed: passes the bank\'s list to the owner\'s books.', 10: 'Deposits: what the books say reached the bank.' },
        notes: ['Tip: when two kinds of money land in one account, the good one can cover for the other. Try it with each one alone.',
          'Symptom: the weekday money comes up low and the sales are right. Follow the card money from the window to the bank.'] } }),

    // 3. Filling the account is the tempting repair, and it has been tried: the cause decides how much goes in.
    job('hmn-escrow', [['Property tax', 'dim'], ['Home policy', 'dim'], ['Payment posted', 'steady']], { title: 'The letter that came back',
      story: 'Payment posted is right every month, yet Property tax and Home policy were only partly paid. We made up the gap last year. We think the loan company is pocketing it.',
      parts: [p('supply', 0, 2, 'Homeowner'), p('meter', 1, 1, 'Payment posted', [0]), p('wire', 1, 2, 'Escrow share', [0]), p('wire', 2, 2, 'Tax estimate', [2]), p('wire', 3, 2, 'Yearly review', [3]), p('wire', 4, 2, 'Escrow account', [4]),
        p('wire', 5, 0, 'Insurance bill', [5]), p('load', 6, 0, 'Home policy', [6]), p('wire', 5, 1, 'Tax bill', [5]), p('load', 6, 1, 'Property tax', [8]),
        p('wire', 5, 3, 'Flood bill', [5]), p('switch', 6, 3, 'Flood cover', [10], { on: 0 }), p('load', 7, 3, 'Flood policy', [11])],
      modules: [{ id: 'loan', name: 'Loan company', line: 'How the loan company works out the share and holds it. Ask for the worksheet to see inside.', parts: [2, 3, 4, 5] }],
      fault: [3, 'weak'], kills: [{ p: 5 }],
      manual: {
        system: 'One monthly payment covers the loan and a share set aside for yearly bills. The loan company works out that share from what it expects the bills to be, looks at it again once a year, and holds the money in an account. The tax bill and the insurance bill are both paid from that account. Any other bill set up on the account can draw on it too, whether or not its cover is in use.',
        modules: { loan: 'Loan company: sets the share, collects it and holds it. You can see what it pays out from here; the rest is on a worksheet it sends when asked.' },
        parts: { 0: 'Homeowner: pays the same day every month.', 1: 'Payment posted: the loan company\'s record of the monthly payment.', 2: 'Escrow share: the part of the payment set aside for bills.',
          3: 'Tax estimate: what the loan company expects the next property tax bill to be.', 4: 'Yearly review: sets the monthly share for the year ahead.', 5: 'Escrow account: holds the money until the bills come.',
          6: 'Insurance bill: goes out to the insurance company once a year.', 7: 'Home policy: how much of the insurance got paid.', 8: 'Tax bill: goes out to the town twice a year.', 9: 'Property tax: how much of the tax got paid.',
          10: 'Flood bill: a second insurance bill on the same account.', 11: 'Flood cover: off, the couple do not need it.', 12: 'Flood policy: the flood insurance, if it is in use.' },
        notes: ['Tip: when the same gap comes back after it was filled, go upstream. Something sets how much goes in.',
          'Symptom: two bills come up low and the monthly payment is right. Look at what the two bills share, and at what else draws on it.'] } }),

    // 4. The two registers do the same job, so the front one shows what the garden one does differently.
    job('hmn-garden', [['Garden tax', 'flickering'], ['Front tax', 'steady'], ['Garden sales', 'steady']], { title: 'The register she replaced',
      story: 'Garden sales tie out every night, but Garden tax is patchy and never adds up. Front tax is perfect. I bought a new register for the garden center and it does the same thing.',
      parts: [p('supply', 0, 1, 'Price list'), p('wire', 1, 1, 'Store server', [0]), p('wire', 2, 0, 'Front items', [1]), p('wire', 3, 0, 'Front rate', [2]), p('wire', 4, 0, 'Front close', [3]), p('load', 5, 0, 'Front tax', [4]),
        p('wire', 2, 2, 'Garden register', [1]), p('meter', 3, 3, 'Garden sales', [6]), p('wire', 3, 2, 'Garden items', [6]), p('wire', 4, 2, 'Garden rate', [8]), p('wire', 5, 2, 'Garden close', [9]), p('load', 6, 2, 'Garden tax', [10])],
      fault: [8, 'gappy'], compare: 1,
      manual: {
        system: 'Both registers load the same prices from the store server. Each one looks up what kind of goods a thing is, puts on the town\'s tax rate, and totals the tax when it closes for the night. The sales total is taken before any of that, straight from what was rung up. The two registers do the same work, and each keeps its own copy of the lists.',
        modules: {},
        parts: { 0: 'Price list: every price in the store, kept by the owner.', 1: 'Store server: sends the prices to both registers.', 2: 'Front items: the front register\'s list of what kind of goods each thing is.', 3: 'Front rate: the tax rate in the front register.',
          4: 'Front close: totals the front register at night.', 5: 'Front tax: the tax the front register says it collected.', 6: 'Garden register: rings up plants, soil and pots.', 7: 'Garden sales: the day\'s sales out there, before tax.',
          8: 'Garden items: the garden register\'s list of what kind of goods each thing is.', 9: 'Garden rate: the tax rate in the garden register.', 10: 'Garden close: totals the garden register at night.', 11: 'Garden tax: the tax the garden register says it collected.' },
        notes: ['Tip: two machines that do the same work are a test you already own. Set a point on one against the same point on the other.',
          'Symptom: the sales are steady and the tax on them is patchy. A quick count will look fine, so follow the flow closely.'] } }),

    // 5. Paid once, counted twice: the entry sits in the closing file, which has to be opened.
    job('hmn-lab', [['Bank payments', 'steady'], ['Lab expense', 'steady']], { title: 'April at the animal clinic',
      story: 'Lab expense for April came out at about double, but Bank payments to the lab match its invoices to the cent. The vets want to call the lab and argue.',
      parts: [p('supply', 0, 1, 'Outside lab'), p('wire', 1, 1, 'Lab invoices', [0]), p('wire', 2, 0, 'Bill pay', [1]), p('load', 3, 0, 'Bank payments', [2]), p('wire', 2, 1, 'Month-end entry', [1]), p('wire', 3, 1, 'Reversal', [4]),
        p('wire', 4, 1, 'Cost codes', [5]), p('wire', 5, 1, 'Ledger', [6]), p('wire', 6, 1, 'Report file', [7]), p('load', 7, 1, 'Lab expense', [8])],
      modules: [{ id: 'close', name: 'Closing file', line: 'The month-end papers the temp worked from, in a locked drawer.', parts: [4, 5, 6] }],
      fault: [5, 'high'], modes2: 1,
      manual: {
        system: 'The lab\'s invoices go two ways. One copy is paid through the bank. The other goes into the books, where an estimate stands in for any bill that has not come yet and is taken out again once it has. The cost is then given a code, added to the ledger and shown on the monthly report.',
        modules: { close: 'Closing file: the entries made at month end, kept apart from the daily books. You can see what leaves it, not what is in it, until you unlock the drawer.' },
        parts: { 0: 'Outside lab: runs the blood tests and bills for them.', 1: 'Lab invoices: the bills as the lab sends them.', 2: 'Bill pay: sends the money to the lab.', 3: 'Bank payments: what left the bank for the lab.',
          4: 'Month-end entry: the estimate for tests not billed yet.', 5: 'Reversal: takes last month\'s estimate back out of the books.', 6: 'Cost codes: says which kind of cost each line is.', 7: 'Ledger: the clinic\'s books.',
          8: 'Report file: pulls the month\'s figures for the vets.', 9: 'Lab expense: what the report says the lab cost in April.' },
        notes: ['Tip: the bank shows what was paid and the report shows what was counted. Read what leaves a closed file before you unlock it.',
          'Symptom: the payments are right and the cost is far too large. Look at the side of the books that never touches the bank.'] } },
      { questions: [['Did the lab raise its prices?', 'No. I have the April invoices here and they look like any other month.'], ['Who closed the books?', 'A temp. She was quick, and she left a note that everything tied to the bank.']] }),

    // 6. A yearly check with no complaint: every amount is right, and only a close look at the timing can tell.
    job('hmn-cutoff', [['Cash deposits', 'flickering'], ['Card deposits', 'flickering']], { title: 'Year end at the gift shop',
      story: 'Cash deposits and Card deposits both come in daily lots, and the year adds up. Go through the gift shop before the board signs the report, please.',
      parts: [p('clock', 0, 1, 'Daily sales'), p('wire', 1, 1, 'Day close', [0]), p('wire', 2, 0, 'Cash bag', [1]), p('wire', 3, 0, 'Night drop', [2]), p('load', 4, 0, 'Cash deposits', [3]),
        p('wire', 2, 2, 'Card batch', [1]), p('wire', 3, 2, 'Card company', [5]), p('load', 4, 2, 'Card deposits', [6])],
      fault: [5, 'rounded'], inspect: 1, limit: { min: 32 },
      manual: {
        system: 'The shop sells in days, so its money moves in daily lots and not in one even stream. Each night the registers are closed. The cash goes in a bag to the night drop, and the card sales are sent to the card company together. Each lot belongs to the day it was sold on, all the way to the bank.',
        modules: {},
        parts: { 0: 'Daily sales: one lot of sales for each day the shop is in business.', 1: 'Day close: ends the day on both registers.', 2: 'Cash bag: the day\'s cash with its slip.', 3: 'Night drop: the slot at the bank for cash bags.',
          4: 'Cash deposits: the cash lots as the bank dates them.', 5: 'Card batch: the day\'s card sales, sent in together.', 6: 'Card company: pays the card sales into the bank.', 7: 'Card deposits: the card lots as the bank dates them.' },
        notes: ['Tip: an amount check asks how much, and it can pass while the timing is off. A flow trace asks when.',
          'Approve the process only when nothing is left that could still be wrong.'] } })
  ] });
})(typeof self !== 'undefined' ? self : this);
