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
      { id: 'takings', name: 'Weekend sales cash', cost: 0, fresh: 30, line: 'New: ask the catering customer to pay by card instead. The card company keeps a fee.' },
      { id: 'payee', name: 'Supplier payee details', cost: 0, fresh: 12, line: 'New: pay by cashier\'s check, which reaches whoever is named on it.' }
    ],
    steps: [
      { id: 'dep', name: 'Deposit the sales', on: ['you', 'bank'], dur: 1, uses: ['takings'], line: 'Count, fill the slip, take the bag to the branch.' },
      { id: 'clear', name: 'Takings clear', on: ['bank'], dur: 2, after: ['dep'], line: 'The bank holds the checks before the money can be spent.' },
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
})(typeof window !== 'undefined' ? window : globalThis);
