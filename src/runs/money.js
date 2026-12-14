/* Full jobs: Money and paperwork (grades 4 and 5; docs/design-full-jobs.md, engine src/run.js). Judged on fees:
   every loss is dollars. The made-up town of Elmport; banks and rules are made up. Ids are stable: saved results are
   keyed by them. */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('../run.js') : root.KaputRun;

  // Real procedure: a check deposit with a hold (often about two business days, longer for a large check from a new payer),
  // asking the paying bank to verify the check, and mailing rent so it arrives by the due date.
  R.add({
    id: 'fj-mn-rent', shop: 'money', grade: 4,
    title: 'Rent week for a freelancer',
    story: 'A designer was paid by check on Monday. Rent must reach the landlord and the card payment must be in by Friday. Get it all paid with no fees.',
    scene: 'A kitchen table in Elmport with a laptop and a checkbook. The check is from a new client, the first job for them. The landlord takes paper checks by mail only. Last month the rent letter seemed to take its time across town.',
    goal: { name: 'Fees', money: true, fail: 150 },
    time: { unit: 'day' }, ticks: 8,
    words: { card: 'The week', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'Your evenings' }, { id: 'bank', name: 'The bank' }, { id: 'post', name: 'The mail' }],
    stock: [
      { id: 'chk', name: 'Client check', cost: 0, fresh: 15, line: 'New: ask the client to send it by wire instead. The bank charges a fee for an incoming wire.' }
    ],
    steps: [
      { id: 'dep', name: 'Bank the client money', on: ['you', 'bank'], dur: 1, uses: ['chk'], line: 'At the branch counter after work.' },
      { id: 'hold', name: 'Bank hold', on: ['bank'], dur: 2, after: ['dep'], line: 'The money shows in the app but cannot be spent yet.' },
      { id: 'write', name: 'Write the rent check', on: ['you'], dur: 1, line: 'Fill it in, sign it, address the envelope.' },
      { id: 'post', name: 'Rent in the mail', on: ['post'], dur: 2, after: ['write'], line: 'Across town to the landlord. The rent is drawn on money already in checking.' },
      { id: 'card', name: 'Pay the card online', on: ['you'], dur: 1, line: 'From checking, in full. It needs the client money.' }
    ],
    rules: [
      { k: 'first', a: 'hold', b: 'card', loss: 35, why: 'A payment sent before the hold lifts draws on money that is not there yet. The bank returns it unpaid and charges a returned-payment fee.' },
      { k: 'by', a: 'post', t: 5, loss: 50, why: 'The lease charges a late fee if the rent arrives after Friday.' },
      { k: 'by', a: 'card', t: 5, loss: 30, why: 'The card charges a late fee if the payment is not in by Friday.' }
    ],
    faults: [
      { id: 'bounce', name: 'The client check bounced', k: 'bad', stock: 'chk', loss: 70, why: 'The client\'s account did not cover the check. The bank charged a returned-deposit fee, and the card payment drawn on that money came back too.' },
      { id: 'slowmail', name: 'The mail across town was slow', k: 'slow', lane: 'post', add: 2, why: 'Mail between the two sides of town goes through the sorting center, and this month it ran two days slow.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the check', dur: 0, cost: 0, line: 'Date, signature, the amount in words and in figures.', reads: { '': 'Signed, dated, the amounts match.', bounce: 'Signed, dated, the amounts match.' } },
      { id: 'call', name: 'Call the client\'s bank', on: ['you'], dur: 1, cost: 0, line: 'Ask them to verify a check of that size, today.', reads: { '': 'They verify it: a check that size would clear today.', bounce: 'They cannot verify it today.' } },
      { id: 'landlord', name: 'Ask when last month\'s rent came', dur: 0, cost: 0, line: 'A text to the landlord.', reads: { '': 'Two days after the postmark.', slowmail: 'Four days after the postmark.' } }
    ],
    how: ['Ledger balance and available balance', 'A deposited check shows in your balance at once, but the bank holds it for a few days before you can spend it: the available balance is what you can really use. A payment sent against held money comes back with a fee. A large check from a new payer may not be good at all; the only way to know before it bounces is to ask the paying bank to verify it, or to be paid another way.']
  });

  // Real procedure: a private used-vehicle sale where the seller had a loan. The buyer needs the lender's lien release,
  // checks its vehicle number against the one on the dashboard, moves the insurance, gets the inspection, files at the
  // title office, and holds back the rest of the price until the papers are taken. The fees and days are made up.
  R.add({
    id: 'fj-mn-title', shop: 'money', grade: 4,
    title: 'Plates for a used truck',
    story: 'A landscaper has put half down on a used truck. The seller wants the rest by Friday, and the paper tag runs out two days later. Get it titled with no extra fees.',
    scene: 'A lunch counter across from the Elmport title office. The seller had a loan on the truck and paid it off last month. He has handed over the signed title and a letter from his lender. He drives a lot of trucks: he sold four this spring, all with loans from the same lender. The truck is still at his place across town.',
    goal: { name: 'Fees', money: true, fail: 300 },
    time: { unit: 'day' }, ticks: 10,
    words: { card: 'The paperwork', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'Your lunch hours' }, { id: 'shop', name: 'Inspection shop' }, { id: 'office', name: 'Title office' }],
    stock: [
      { id: 'letter', name: 'Lender\'s release letter', cost: 0, fresh: 35, line: 'New: the lender writes a fresh letter from its own file and sends it by courier, for a fee.' }
    ],
    steps: [
      { id: 'pay', name: 'Pay the seller the rest', on: ['you'], dur: 1, line: 'The other half of the price, by cashier\'s check.' },
      { id: 'cover', name: 'Put the truck on insurance', on: ['you'], dur: 1, line: 'The inspection shop asks for the insurance card.' },
      { id: 'inspect', name: 'Take it for inspection', on: ['you', 'shop'], dur: 1, after: ['cover'], line: 'You bring it, the shop looks it over and gives you a slip.' },
      { id: 'file', name: 'File at the counter', on: ['you'], dur: 1, after: ['inspect'], uses: ['letter'], line: 'Title, letter, insurance card and slip, all together.' },
      { id: 'work', name: 'The office works the file', on: ['office'], dur: 2, after: ['file'], line: 'The clerks check every paper and print the new title.' },
      { id: 'plates', name: 'Pick up the plates', on: ['you'], dur: 1, after: ['work'], line: 'Ready when the file is done.' }
    ],
    rules: [
      { k: 'first', a: 'file', b: 'pay', loss: 60, why: 'Once the seller has all his money he has no reason to hurry. If the office wants one more signature from him, you pay a courier to go and find him.' },
      { k: 'by', a: 'pay', t: 5, loss: 40, why: 'The seller agreed to hold the price until Friday. After that he charges for keeping the truck.' },
      { k: 'by', a: 'plates', t: 7, loss: 45, why: 'The paper tag runs out. Driving to work without one means paying for a second tag.' }
    ],
    faults: [
      { id: 'other', name: 'The letter was for another truck', k: 'bad', stock: 'letter', loss: 95, why: 'The lender had sent the seller a letter for each truck he paid off, and he handed over the wrong one. The office sent the file back, and it had to be filed again with a second fee.' },
      { id: 'behind', name: 'The title office was backed up', k: 'slow', lane: 'office', add: 2, why: 'A new form came in that month, and every file took two days longer.' }
    ],
    checks: [
      { id: 'look', name: 'Look over the letter', dur: 0, cost: 0, line: 'Letterhead, names, signature, stamp.', reads: { '': 'The seller\'s name, "paid in full", signed and stamped.', other: 'The seller\'s name, "paid in full", signed and stamped.' } },
      { id: 'dash', name: 'Read the number on the dash', on: ['you'], dur: 1, cost: 0, line: 'Ride out to the truck and hold the letter against the number plate inside the windshield.', reads: { '': 'All 17 characters are the same.', other: 'The last four characters are different.' } },
      { id: 'desk', name: 'Call the title office', dur: 0, cost: 0, line: 'Ask how long a file takes this week.', reads: { '': '"Two days from when we take it."', behind: '"Four days from when we take it."' } }
    ],
    how: ['Why a lien release is read against the truck', 'When a vehicle is bought on a loan, the lender has a claim on it called a lien. The title office will not put it in a new name until the lender says in writing that the claim is over. That letter names the vehicle by its 17-character number, and a letter for another truck looks just as official. Hold it against the number on the dashboard. Keep part of the price back until the papers are accepted, because a seller who has been paid is slow to come back and sign.']
  });
  // Real procedure: a small business's payroll week. Deposit the sales, send hours to a payroll firm a few banking days before
  // payday (it draws the wages from checking), and pay a supplier within its early-payment discount. Changed bank details are
  // confirmed by calling the supplier on the number already on file.
  R.add({
    id: 'fj-mn-payroll', shop: 'money', grade: 5,
    title: 'Payroll week at the corner bakery',
    story: 'The owner of a small bakery does her own books. This week: bank the weekend sales, run payroll for Friday, and pay the flour supplier in time for the discount.',
    scene: 'The back office of a bakery in Elmport: one desk, one laptop, a bank bag. The sales include a large check from a new catering customer. The flour supplier sent its invoice on a new letterhead. Nobody has looked at the business email since Friday.',
    goal: { name: 'Fees', money: true, fail: 300 },
    time: { unit: 'day' }, ticks: 6,
    words: { card: 'The week', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'You, at the desk' }, { id: 'bank', name: 'The bank' }, { id: 'pay', name: 'Payroll firm' }],
    stock: [
      { id: 'takings', name: 'Weekend sales', cost: 0, fresh: 30, line: 'New: ask the catering customer to pay by card instead. The card company keeps a fee.' },
      { id: 'payee', name: 'Supplier payee details', cost: 0, fresh: 12, line: 'New: pay by cashier\'s check, which reaches whoever is named on it.' }
    ],
    steps: [
      { id: 'dep', name: 'Deposit the sales', on: ['you', 'bank'], dur: 1, uses: ['takings'], line: 'Count, fill the slip, take the bag to the branch.' },
      { id: 'clear', name: 'Deposit clears', on: ['bank'], dur: 2, after: ['dep'], line: 'The bank holds the checks before the money can be spent.' },
      { id: 'hours', name: 'Send hours to payroll', on: ['you'], dur: 1, line: 'Add up the time sheets and send them in.' },
      { id: 'run', name: 'Payroll run', on: ['pay'], dur: 2, after: ['hours'], line: 'The firm works out the pay and the tax.' },
      { id: 'pull', name: 'Wages drawn', on: [], dur: 1, after: ['run'], line: 'The firm draws the wages from checking and pays the staff.' },
      { id: 'sup', name: 'Pay the flour supplier', on: ['you'], dur: 1, uses: ['payee'], line: 'Bill pay from checking.' }
    ],
    rules: [
      { k: 'first', a: 'clear', b: 'pull', loss: 60, why: 'The wages are drawn from checking. Drawn before the deposit clears, they overdraw the account: an overdraft fee, and the firm charges for a returned draw.' },
      { k: 'by', a: 'pull', t: 5, loss: 75, why: 'Staff are paid on Friday. A late payday means a same-day rush run, and the firm charges for it.' },
      { k: 'first', a: 'clear', b: 'sup', loss: 35, why: 'Bill pay sent before the deposit clears draws on money that is not there yet; the bank returns it with a fee.' },
      { k: 'by', a: 'sup', t: 4, loss: 40, why: 'The supplier takes two percent off if paid by Thursday. That is forty dollars on this order.' }
    ],
    faults: [
      { id: 'bounce', name: 'The catering check bounced', k: 'bad', stock: 'takings', loss: 120, why: 'The new customer\'s check came back unpaid. The deposit was reversed with a fee, and everything drawn on it overdrew.' },
      { id: 'oldacct', name: 'The supplier changed banks', k: 'bad', stock: 'payee', loss: 70, why: 'The supplier moved its account. Bill pay sent to the old one came back days later, the discount was gone, and there was a late fee.' },
      { id: 'slowpay', name: 'The payroll firm ran a day late', k: 'slow', lane: 'pay', add: 1, why: 'The firm moved its runs to a new system this month, and every run took an extra day.' }
    ],
    cases: [[], ['bounce'], ['oldacct'], ['slowpay'], ['bounce', 'slowpay'], ['oldacct', 'slowpay']],
    checks: [
      { id: 'inbox', name: 'Skim the inbox', dur: 0, cost: 0, line: 'Subject lines only.', reads: { '': 'Nothing new since Friday.', oldacct: 'An unread notice: "Changes to how we handle your payments."', slowpay: 'An unread notice: "Changes to how we handle your payments."' } },
      { id: 'verify', name: 'Verify the catering check', on: ['bank'], dur: 1, cost: 5, line: 'The branch asks the paying bank, for a small fee. It will not take the deposit until the answer comes next morning.', reads: { '': 'The paying bank says it would clear today.', bounce: 'The paying bank will not say it would clear.' } },
      { id: 'callsup', name: 'Call the supplier', on: ['you'], dur: 1, cost: 0, line: 'On the number you already have, not the one on the new letterhead. Read back the bank details.', reads: { '': 'Same details as last month.', oldacct: 'They read out an account number you do not have on file.' } }
    ],
    how: ['Money in, money out, and the days between', 'Every payment out of a small business draws on money that must already be available, not just deposited. Wages and bills are timed off the deposit: bank first, then send. A week goes wrong when one piece moves: a check that bounces, a payee that changed banks, a payroll firm that takes a day longer. Each has its own check. A notice only says something changed, not what, and new bank details are confirmed on a number you already had, never the one on the new letter.']
  });

  // Real procedure: a home insurance claim for water damage. Take photos before anything is thrown out, stop further
  // damage at once, get a written estimate, list what was lost with proof of price, meet the adjuster, and send one
  // complete packet. An estimate with the wrong measurements or a receipt already refunded holds up the whole claim.
  R.add({
    id: 'fj-mn-claim', shop: 'money', grade: 5,
    title: 'Water in the basement',
    story: 'A water heater let go overnight and soaked a finished basement. The insurance will not pay for what was not photographed, dried or proved. The claim packet is due Friday.',
    scene: 'A house in Elmport with wet carpet and a couple who have not slept. The drying crew can start as soon as they are called. A builder measured up in a hurry on his way to another job. The receipts are in one big envelope, three years of them. The adjuster has eight houses on the same street this week.',
    goal: { name: 'Fees', money: true, fail: 900 },
    time: { unit: 'day' }, ticks: 8,
    words: { card: 'The claim', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'You, on the phone' }, { id: 'crew', name: 'Drying crew' }, { id: 'adj', name: 'The adjuster' }],
    stock: [
      { id: 'est', name: 'Builder\'s estimate', cost: 0, fresh: 80, line: 'New: a second builder measures and writes it up the same day, for a fee.' },
      { id: 'slips', name: 'Envelope of receipts', cost: 0, fresh: 45, line: 'New: the stores print a fresh history of what was bought and kept. Two of them charge for it.' }
    ],
    steps: [
      { id: 'dry', name: 'Clear out and dry', on: ['crew'], dur: 2, line: 'The crew hauls out the wet carpet and sets the fans.' },
      { id: 'photo', name: 'Photograph every room', on: ['you'], dur: 1, line: 'Walls, floor, and each thing that got wet.' },
      { id: 'list', name: 'Write the list of losses', on: ['you'], dur: 1, after: ['photo'], uses: ['slips'], line: 'Each thing, what it cost and the slip that shows it.' },
      { id: 'visit', name: 'Walk it with the adjuster', on: ['you', 'adj'], dur: 1, after: ['photo'], line: 'Room by room, with the photos in hand.' },
      { id: 'send', name: 'Send the claim packet', on: ['you'], dur: 1, after: ['list', 'visit'], uses: ['est'], line: 'Photos, list, estimate and the adjuster\'s number.' }
    ],
    rules: [
      { k: 'first', a: 'photo', b: 'dry', loss: 260, why: 'Once the carpet and the couch are in the dumpster, there is nothing to show. What was hauled away with no photo is not paid for.' },
      { k: 'by', a: 'dry', t: 3, loss: 180, why: 'Wet walls grow mold in about two days. The policy pays for the water, not for damage that could have been stopped.' },
      { k: 'by', a: 'send', t: 5, loss: 120, why: 'A packet in by Friday goes out with this month\'s payments. After that the builder\'s deposit goes on the couple\'s credit card, with interest.' }
    ],
    faults: [
      { id: 'wall', name: 'A wall was counted twice', k: 'bad', stock: 'est', loss: 220, why: 'The builder wrote down one long wall from both ends. The insurer found it, held the whole claim and sent its own builder.' },
      { id: 'refund', name: 'A returned couch was on the list', k: 'bad', stock: 'slips', loss: 160, why: 'One receipt was for a couch that went back to the store. The insurer found the refund and went through every other line before it paid a cent.' },
      { id: 'late', name: 'The adjuster ran a day behind', k: 'slow', lane: 'adj', add: 1, why: 'Eight houses on one street, one adjuster. Each visit ran over into the next day.' }
    ],
    cases: [[], ['wall'], ['refund'], ['late'], ['wall', 'late'], ['refund', 'late']],
    checks: [
      { id: 'tally', name: 'Add it up against your own', dur: 0, cost: 0, line: 'The whole packet against the rough tally you made the first night.', reads: { '': 'Within a few dollars of your own tally.', wall: 'About $900 more than your own tally.', refund: 'About $900 more than your own tally.' } },
      { id: 'tape', name: 'Measure the walls yourself', on: ['you'], dur: 1, cost: 0, line: 'A tape, a pad, and every wall in the basement.', reads: { '': 'Your tape and the estimate both say 84 feet.', wall: 'Your tape says 84 feet. The estimate says 112.' } },
      { id: 'phone', name: 'Call the adjuster\'s office', dur: 0, cost: 0, line: 'Ask how the route is running this week.', reads: { '': '"On time so far."', late: '"About a day over on every house."' } }
    ],
    how: ['One wrong line holds up the whole claim', 'After water damage the order matters: photos before anything is thrown out, then drying at once, because an insurer pays for the water and not for the mold that follows. The packet has to be right as well as fast. One wall measured twice or one receipt for a thing that went back, and every other line gets questioned. A total that is too large says something is wrong, not what. Check the part you can measure yourself, and the answer tells you about the other.']
  });

  // Master class. Real cases (docs/research/master-class/precision.md): M1, a QuickBooks file whose book balance
  // matched the bank while July started $48,000 off, because payroll entered twice had been deleted from months
  // already reconciled; M2, card deposits added as new income instead of matched, so the Undeposited Funds holding
  // account grew and only month end showed it; and the bank feed that imports a batch again when it reconnects
  // (business.com, same notes), which comes and goes. Twin: M2 and the feed read the same at month end; the holding
  // account splits them. A correcting entry is the repair; month end is the condition.
  R.add({
    id: 'fj-mn-recon', shop: 'money', grade: 6,
    title: 'Books match, the month will not close',
    story: 'A new client\'s last two month ends would not reconcile; the old bookkeeper forced them through. Today the books match the bank to the cent. The tax return is due in 12 weeks.',
    scene: 'A small Elmport print shop on accounting software with a bank feed. The old bookkeeper left in June. Customer payments sit in a holding account until they are banked. The bank feed drops out now and then and reconnects on its own. Your fee is billed by the hour.',
    goal: { name: 'Fees', money: true, fail: 4000 },
    time: { unit: 'week' }, ticks: 16,
    words: { card: 'The job', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }],
    conds: [{ id: 'close', name: 'At month end' }],
    stock: [],
    steps: [
      { id: 'redo', name: 'Redo the closed months', on: ['you'], dur: 3, opt: true, cost: 900, line: 'Undo January to June\'s reconciliations and redo each against its statement: three weeks of billed hours.' },
      { id: 'match', name: 'Match the deposits', on: ['you'], dur: 2, opt: true, cost: 450, line: 'Every card deposit matched to the payments already in, and a correcting entry for the income counted twice.' },
      { id: 'feed', name: 'Clean up the bank feed', on: ['you'], dur: 1, opt: true, cost: 150, line: 'The repeated lines removed and the feed set to match what comes in, not add it.' },
      { id: 'back', name: 'Close and hand back', on: ['you'], dur: 1, line: 'The month closed and the file back to the owner. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 12, loss: 300, why: 'The accountant files the tax return in twelve weeks. Late books mean a rushed return and an extension fee.' }
    ],
    faults: [
      { id: 'dup', name: 'Payroll entered twice in closed months', k: 'cause', fix: ['redo'], loss: 2400,
        why: 'The old bookkeeper entered payroll twice and later deleted the copies from months already reconciled. Every month starts $48,000 off until they are redone, and the tax return is built on them.' },
      { id: 'undep', name: 'Card sales counted as new income', k: 'cause', fix: ['match'], loss: 2000,
        why: 'Each day\'s card deposit was added as new income instead of matched to the payments already in. Income looks high, and tax gets paid on money never earned.' },
      { id: 'twice', name: 'The feed imports a batch again', k: 'cause', when: ['close'], tries: 2, fix: ['feed'], loss: 1200,
        why: 'When the feed reconnects at month end it sometimes brings a week of deposits in a second time. Until it is cleaned up and set to match, it comes back.' }
    ],
    cases: [['dup'], ['undep'], ['twice']],
    checks: [
      { id: 'bal', name: 'Compare the balance to the bank', dur: 0, cost: 0, line: 'Today\'s balance in the books against the bank\'s website.',
        reads: { '': 'Books and bank match to the cent.', dup: 'Books and bank match to the cent.', undep: 'Books and bank match to the cent.', twice: 'Books and bank match to the cent.' } },
      { id: 'rec', name: 'Reconcile this month so far', on: ['you'], dur: 1, cost: 40, line: 'Tick each line in the books against the statement, from the month\'s opening balance.',
        reads: { '': 'Every line ticks off and it closes.', dup: 'The month starts $48,000 off before a single line is ticked.' } },
      { id: 'mend', name: 'Reconcile at month end', on: [], dur: 4, cost: 40, again: 3, adds: ['close'], line: 'Wait for the month to end and the statement to arrive, then reconcile it. Each try is another month.',
        reads: { '': 'Every line ticks off and it closes.', dup: 'The month starts $48,000 off before a single line is ticked.', undep: 'It will not close: $9,600 more in deposits on the books than on the statement.', twice: 'It will not close: $9,600 more in deposits on the books than on the statement.' } },
      { id: 'hold', name: 'Look at the holding account', dur: 0, cost: 30, line: 'The holding account, month by month this year: what came in and what was banked.',
        reads: { '': 'The holding account is at zero every month.', undep: 'The holding account holds $41,000, more every month this year.' } }
    ],
    how: ['When the balance matches and the books are still wrong', 'A balance that matches the bank today says nothing about last month. Reconciling ticks every line against the statement, starting from last month\'s closing figure. A gap that stays the same each month is an old error; one that grows is a habit still running; one that comes and goes is timing or a feed. Look at where the money waits, like a holding account, before you correct anything.']
  });

  // Master class. Real case (docs/research/master-class/precision.md, M3): a tax office letter a year or more after
  // filing, listing 14 share sales, several small differences in one letter, and the trap that the office's own figure
  // can be wrong, since with no cost reported it counts the whole sale price as profit. Twin: an account that moved
  // when one broker bought another, so both sent a form for the same sales. Both read the same line by line; only a
  // search of the old broker's records splits them, and one search covers one of its old branches. The return matching
  // its own software is the true reading that answers the wrong question. The office, its letter and its 60 days are
  // made up.
  R.add({
    id: 'fj-mn-notice', shop: 'money', grade: 6,
    title: 'A letter about an old tax return',
    story: 'Elmport\'s revenue office says a couple left $11,600 of share sales off a return from two years ago and owe tax on it. They have 60 days to answer. They swear it was all there.',
    scene: 'The couple sold 14 small lots of shares that year, some held since before the brokers kept good records. Their broker was bought out that same summer, and their account number changed. They did the return themselves by pulling the sales in from a file. The letter has a box to tick: agree or disagree. Practice on a made-up town\'s rules.',
    goal: { name: 'Fees', money: true, fail: 3500 },
    time: { unit: 'week' }, ticks: 12,
    words: { card: 'The job', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'Your desk' }],
    conds: [{ id: 'old', name: 'Old account number' }],
    stock: [],
    steps: [
      { id: 'cost', name: 'Prove what they paid', on: ['you'], dur: 2, opt: true, cost: 420, line: 'Dig out the purchase price of all 14 lots and send the office a worksheet with the slips behind it.' },
      { id: 'amend', name: 'Correct the return', on: ['you'], dur: 1, opt: true, cost: 520, line: 'Add the sales the return left out and settle the difference with the interest.' },
      { id: 'pull', name: 'Get one form withdrawn', on: ['you'], dur: 2, opt: true, cost: 360, line: 'Both brokers sign a note that the two forms cover the same sales, and the office takes one off its books.' },
      { id: 'back', name: 'Answer the letter', on: ['you'], dur: 1, line: 'The box ticked, the papers behind it, sent by certified mail. The job ends here.' }
    ],
    rules: [
      { k: 'by', a: 'back', t: 8, loss: 400, why: 'The letter gives 60 days. After that the office takes silence as yes, sends the bill, and the case has to be opened again from the start.' }
    ],
    faults: [
      { id: 'basis', name: 'The office had no purchase prices', k: 'cause', fix: ['cost'], loss: 1900,
        why: 'The broker reported what the shares sold for and left the cost blank, so the office counted every dollar as profit. Until the purchase prices are proved, the couple pays tax on their own money.' },
      { id: 'missed', name: 'Five sales never made it in', k: 'cause', fix: ['amend'], loss: 1400,
        why: 'The file stopped loading partway and nobody counted the lines. The office is right about these five, and the interest grows until the return is corrected.' },
      { id: 'twice', name: 'Two brokers reported the same sales', k: 'cause', when: ['old'], tries: 2, fix: ['pull'], loss: 2100,
        why: 'The old broker sent a form before the buyout and the new one sent another after it. The office added them together. Until one is withdrawn, the same letter comes every year.' }
    ],
    cases: [['basis'], ['missed'], ['twice']],
    checks: [
      { id: 'soft', name: 'Return against its software', dur: 0, cost: 0, line: 'The printed return beside the tax program\'s own file.',
        reads: { '': 'They match on every line.', basis: 'They match on every line.', missed: 'They match on every line.', twice: 'They match on every line.' } },
      { id: 'lines', name: 'Return against the broker', on: ['you'], dur: 1, cost: 40, line: 'Every sale on the broker\'s yearly form, ticked off against the return.',
        reads: { '': 'All 14 sales are on both, at the same prices.', missed: 'The form has 14 sales. The return has nine.' } },
      { id: 'new', name: 'Search the new account', on: ['you'], dur: 1, cost: 30, line: 'The broker\'s website, under the number they have now.',
        reads: { '': 'One yearly form on file, with 14 sales.', basis: 'One yearly form on file, with 14 sales.', missed: 'One yearly form on file, with 14 sales.', twice: 'One yearly form on file, with 14 sales.' } },
      { id: 'branch', name: 'Ask an old branch', on: ['you'], dur: 1, cost: 35, again: 2, adds: ['old'], line: 'A records request under the old number. The old broker kept its files at two branches, and each request covers one.',
        reads: { '': 'No form for that year at this branch.', twice: 'A yearly form on file at this branch, with the same 14 sales.' } },
      { id: 'copy', name: 'Ask for the office\'s copy', on: [], dur: 6, cost: 25, watch: true, adds: ['old'], line: 'Everything the revenue office was sent about the couple that year. It comes by mail in about six weeks.',
        reads: { '': 'One form, 14 sales.', basis: 'One form, 14 sales. The column for what they paid is empty.', missed: 'One form, 14 sales, costs filled in.', twice: 'Two forms from two brokers, 14 sales on each.' } }
    ],
    how: ['When a tax letter is right, wrong, or half right', 'A tax office compares what it was sent with what you filed, and writes when the two differ. The letter shows its arithmetic, not the cause. The sales may be missing from the return, the office may never have been told what the shares cost, or two brokers may have reported the same sales. Checking the return against its own software proves nothing: it will always agree with itself. Go to the papers the office was sent, line by line, before you agree or disagree.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
