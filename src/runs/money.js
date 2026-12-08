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
      { id: 'dep', name: 'Deposit the check', on: ['you', 'bank'], dur: 1, uses: ['chk'], line: 'At the branch counter after work.' },
      { id: 'hold', name: 'Deposit hold', on: ['bank'], dur: 2, after: ['dep'], line: 'The money shows in the app but cannot be spent yet.' },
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
  // Real procedure: a small business's payroll week. Bank the takings, send hours to a payroll firm a few banking days before
  // payday (it draws the wages from checking), and pay a supplier within its early-payment discount. Changed bank details are
  // confirmed by calling the supplier on the number already on file.
  R.add({
    id: 'fj-mn-payroll', shop: 'money', grade: 5,
    title: 'Payroll week at the corner bakery',
    story: 'The owner of a small bakery does her own books. This week: bank the weekend takings, run payroll for Friday, and pay the flour supplier in time for the discount.',
    scene: 'The back office of a bakery in Elmport: one desk, one laptop, a bank bag. The takings include a large check from a new catering customer. The flour supplier sent its invoice on a new letterhead. Nobody has looked at the business email since Friday.',
    goal: { name: 'Fees', money: true, fail: 300 },
    time: { unit: 'day' }, ticks: 6,
    words: { card: 'The week', stock: 'Papers', checks: 'Look and ask' },
    lanes: [{ id: 'you', name: 'You, at the desk' }, { id: 'bank', name: 'The bank' }, { id: 'pay', name: 'Payroll firm' }],
    stock: [
      { id: 'takings', name: 'Weekend takings', cost: 0, fresh: 30, line: 'New: ask the catering customer to pay by card instead. The card company keeps a fee.' },
      { id: 'payee', name: 'Supplier payee details', cost: 0, fresh: 12, line: 'New: pay by cashier\'s check, which reaches whoever is named on it.' }
    ],
    steps: [
      { id: 'dep', name: 'Bank the takings', on: ['you', 'bank'], dur: 1, uses: ['takings'], line: 'Count, fill the slip, take the bag to the branch.' },
      { id: 'clear', name: 'Takings clear', on: ['bank'], dur: 2, after: ['dep'], line: 'The bank holds the checks before the money can be spent.' },
      { id: 'hours', name: 'Send hours to payroll', on: ['you'], dur: 1, line: 'Add up the time sheets and send them in.' },
      { id: 'run', name: 'Payroll run', on: ['pay'], dur: 2, after: ['hours'], line: 'The firm works out the pay and the tax.' },
      { id: 'pull', name: 'Wages drawn', on: [], dur: 1, after: ['run'], line: 'The firm draws the wages from checking and pays the staff.' },
      { id: 'sup', name: 'Pay the flour supplier', on: ['you'], dur: 1, uses: ['payee'], line: 'Bill pay from checking.' }
    ],
    rules: [
      { k: 'first', a: 'clear', b: 'pull', loss: 60, why: 'The wages are drawn from checking. Drawn before the takings clear, they overdraw the account: an overdraft fee, and the firm charges for a returned draw.' },
      { k: 'by', a: 'pull', t: 5, loss: 75, why: 'Staff are paid on Friday. A late payday means a same-day rush run, and the firm charges for it.' },
      { k: 'first', a: 'clear', b: 'sup', loss: 35, why: 'Bill pay sent before the takings clear draws on money that is not there yet; the bank returns it with a fee.' },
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
      { id: 'verify', name: 'Verify the catering check', on: ['bank'], dur: 1, cost: 5, line: 'The branch asks the paying bank, for a small fee, and holds the counter till the answer comes next morning.', reads: { '': 'The paying bank says it would clear today.', bounce: 'The paying bank will not say it would clear.' } },
      { id: 'callsup', name: 'Call the supplier', on: ['you'], dur: 1, cost: 0, line: 'On the number you already have, not the one on the new letterhead. Read back the bank details.', reads: { '': 'Same details as last month.', oldacct: 'They read out an account number you do not have on file.' } }
    ],
    how: ['Money in, money out, and the days between', 'Every payment out of a small business draws on money that must already be available, not just deposited. Wages and bills are timed off the deposit: bank first, then send. A week goes wrong when one piece moves: a check that bounces, a payee that changed banks, a payroll firm that takes a day longer. Each has its own check, and a notice in the inbox only says something changed, not what.']
  });
})(typeof window !== 'undefined' ? window : globalThis);
