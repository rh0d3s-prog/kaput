/* Signal set: Offices and forms. Applications, claims and paperwork on the process skin, in the made-up town of
   Riverton, easiest first. Each job is { id, skin, says, rig, herring?, decoy?, scene, move, questions? }.
   Job ids are stable. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  var SCENES = {
    'o-passport': 'A retired teacher in Riverton renewed her passport online in March, with a new photo taken at the pharmacy. The fee went through the same day and the receipt came by email. Eight weeks later the tracking page still says the application is in progress. Her trip is in a month.',
    'o-claim': 'A driver in Riverton reversed into a post and sent the car to a body shop. She filed the insurance claim online that evening and the insurer logged it the next morning. Three weeks on, the claim is still open and the car is still at the shop. The insurer says it is waiting, but will not say on what.',
    'o-permit': 'A builder in Riverton applied for a permit to put a deck on a client\'s house. The town hall has a planning office with its own forms desk, and the application went in there with drawings and a fee. The fee was taken and a reference number came back. Six weeks later there is no decision, and the client wants to start.',
    'o-mail': 'A small charity in Riverton sends its paperwork to the town hall by mail: grant reports, receipts and signed forms. Since the town hall moved its offices into a new building in the spring, some of it arrives and some of it does not. Nothing is ever returned. The charity has started sending everything twice.',
    'o-queue': 'The Riverton town hall has one front desk where every resident starts, whatever they need. This spring the front desk got a new ticket machine, and the town began renewing every resident parking permit by mail. The permits are being held until a new system is ready, so none have gone out yet. Meanwhile dog tags and shop licenses crawl.',
    'o-stamp': 'An auditor visits the Riverton building department. Site visits were paused for the whole month while the inspectors trained on new rules, and the tally of visits made reads zero. Yet the department has issued a steady stream of building permits all month. A fast track for small jobs exists, and the department says it has been off since the spring.',
    'o-name': 'A woman in Riverton changed her name by court order in March and paid for a certified copy of the court order. In Riverton the change is passed along a chain of offices, each one telling the next. Two months on, the voter roll still lists her by her old name. She has called the court twice.',
    'o-expense': 'A small team at the Riverton library claims travel costs every month. In April the town moved expense claims to a new portal and brought in new approval rules at the same time. Since then some claims are paid in the next run and others come back with no reason given.'
  };
  var QUESTIONS = {
    'o-stamp': [['Who signs the permits?', 'The permit desk, after a site visit, or the fast track for small jobs.'], ['Is the fast track on?', 'No. It has been switched off since the spring.']],
    'o-permit': [['Did you hear anything from planning?', 'Nothing at all, not even a letter to say they have it.'], ['Where did you hand it in?', 'At the forms desk in the town hall, with the drawings and the fee.']],
    'o-name': [['Which records have your new name?', 'The court has it, and so does the records office. The voter roll does not.'], ['Have you told the election office yourself?', 'I called, and they said they go by what the offices send them.']],
    'o-passport': [['Did you get a receipt?', 'Yes, by email, the same day I paid.'], ['Did you fill in the form yourself?', 'Yes, online. My old passport had my maiden name, so I added a note.'],
      ['Has the tracking page changed at all?', 'It moved from received to in progress after a few days, and has said that since.']],
    'o-claim': [['Did the insurer confirm your claim?', 'Yes, by text the next morning, with a claim number.'], ['Has the body shop looked at the car?', 'I think so. They have had it three weeks and have not called me.'],
      ['Did the insurer send anyone to see the car?', 'No, they said the shop figures would be enough.']],
    'o-mail': [['Does anything come back undelivered?', 'Never. It just does not show up.'], ['Is it worse on some days?', 'Not that we can tell. Some weeks it all gets there, some weeks half of it.']],
    'o-queue': [['When did it slow down?', 'Some time in the spring. Nobody noted the week.'], ['Is the front desk open as usual?', 'Same hours, same staff.']],
    'o-expense': [['Which claims come back?', 'We cannot see a pattern from here. They come back with the reason box blank.'], ['Did the receipts change?', 'No, we scan them the same way as before.']]
  };
  var MOVES = { 'o-passport': 'walk', 'o-claim': 'twoneeds', 'o-permit': 'ports', 'o-mail': 'shape', 'o-queue': 'neighbor', 'o-stamp': 'guess', 'o-name': 'split', 'o-expense': 'shape' };
  // Planned grade (docs/plan-shops.md section 3).
  var GRADES = { 'o-passport': 1, 'o-queue': 2, 'o-claim': 2, 'o-stamp': 2, 'o-permit': 3, 'o-name': 3, 'o-mail': 4, 'o-expense': 4 };
  function job(id, says, rig, more) {
    rig.skin = 'process';
    var j = { id: id, skin: 'process', says: says, rig: rig, scene: SCENES[id], move: MOVES[id], grade: GRADES[id] };
    if (more && more.herring) j.herring = more.herring;
    if (more && more.decoy) j.decoy = more.decoy;
    if (QUESTIONS[id]) { j.questions = QUESTIONS[id].map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    if (HOW[id]) j.how = { h: HOW[id][0], b: HOW[id][1] };
    return j;
  }
  // How it works: the card the Field manual shows once the job is solved. [title, body]; paragraphs split by a blank line.
  var HOW = {
    'o-passport': ['How a passport renewal moves through the office',
      'A renewal starts with the application and the fee, and the receipt goes out at once because payment is automatic. Then people take over. A clerk checks the form, the photo check compares the new photo with the rules and with the old passport, and the print office prints the book and mails it.\n\n' +
      'This application was stuck at the photo check. Photos are one of the most common reasons a passport is held: wrong size, shadows, a tilted head, or, in the US, glasses, which are no longer allowed. The fee receipt proved only the first step. A careful applicant reads the tracking page for its exact stage, watches the mail and email for a request for a new photo, and calls with the reference number once the stated time has passed.\n\n' +
      'Apply well before you travel. Processing times change with the season, and a held photo can add weeks.'],
    'o-queue': ['Why one busy campaign slows every desk',
      'Every request at the town hall starts at one front desk, which passes it to the desk that handles it: the dog desk, the business desk, or the parking mail. A shared front desk is like a single checkout lane. Every request waits behind everything ahead of it, whatever it is for.\n\n' +
      'The parking renewal drive sent a flood of replies through the front desk, and they took most of its time, even though the permits themselves were on hold. Dog tags and shop licenses waited behind the pile. The business desk was not short of staff: its work was arriving late. An analyst counts what reaches the front desk each day, by type. One kind taking far more than its share is the cause.\n\n' +
      'Before launching a big campaign, give it its own route in, or the everyday work will queue behind it.'],
    'o-claim': ['What an insurance claim waits for',
      'A car claim needs two things before the insurer decides. The claim form goes to the insurer and is logged. The body shop inspects the car, works out the repair figures and sends them to the insurer estimates desk. The decision waits for both, and only then does the payer send the money.\n\n' +
      'The body shop had worked out its figures but never sent them, so they sat in its outbox. The insurer had the claim, as the logged text proved, and was waiting on the estimate. It was not stalling. A careful claimant asks the insurer exactly what it is waiting for and from whom, then asks the body shop whether the estimate was sent, when, and to which address.\n\n' +
      'When a decision needs two inputs, find out which one is missing before you chase the one you can see.'],
    'o-stamp': ['Why a check that always says yes is not a check',
      'A building permit needs two things: the application from the intake desk and a visit report from an inspector. The permit sign-off is meant to pass work on only when both have arrived. A fast track can skip the visit for small jobs, but only when it is switched on. The issue desk then sends the permits out.\n\n' +
      'With visits paused and the fast track off, no permits should have gone out. They kept going out because the sign-off step was passing applications with no visit report at all: it had become a rubber stamp. The inspectors signed nothing: with visits paused they filed no reports at all, and the sign-off passed the applications without them. An auditor compares permits issued against visit reports, case by case. A permit with no report behind it proves the sign-off is not checking.\n\n' +
      'Test a control by sending something through that should fail. If it passes, the control is not working.'],
    'o-permit': ['How to tell which office is sitting on it',
      'A permit application goes to the forms desk in the planning office, which takes the fee and issues a reference number. The forms desk sends the drawings by internal mail to the review team, who check the plans and sign them off. The sign-off becomes the decision.\n\n' +
      'The drawings left the planning office and the mail delivered them, so neither had lost anything. Inside the review team the plan review had stalled: the drawings sat in a tray, and nothing reached the sign-off. A careful applicant asks each office what it received and what it sent on. The office that took the drawings in and sent nothing out is the one to look inside.\n\n' +
      'A reference number proves only that the first desk did its part. What each later office received, and when, is on its own log.'],
    'o-name': ['How a name change passes from office to office',
      'A name change starts with the court order. The records office files it and issues a certified copy. Here each office then tells the next: the ID office, the tax office, the benefits list, and finally the election office. In many real places you tell each office yourself, and the order matters, because later offices check your name against earlier ones.\n\n' +
      'The change had stopped at the tax office, so nothing after it heard, and the voter roll still had the old name. The certified copy proved the court order was filed correctly. A careful person asks each office in turn whether it shows the new name. The first one that does not is where the chain broke.\n\n' +
      'In the US, update Social Security first. Many employers, banks and agencies check names against its records.'],
    'o-mail': ['How to find where mail goes missing',
      'Paperwork leaves the charity, which keeps a list of what it posted. The post office sorts it and delivers it to the town hall. Inside, the mail room passes each item to the grants desk, which logs it, and records files it. Every step has to pass every item.\n\n' +
      'Since the move to the new building, the mail room had been losing some items: perhaps mail sorted to an old room number or a desk that no longer exists. Some arrived and some did not, which is the shape of a step that drops items, not one that has stopped. The post office was ruled out once tracked letters showed delivery to the town hall. A careful sender uses tracked mail for a few items and asks the mail room to check its log.\n\n' +
      'For important paperwork, use tracked or signed delivery, and ask for a receipt or a log number when it is filed.'],
    'o-expense': ['How an approval limit can make claims bounce',
      'Staff send claims through the portal, and the submitted tally counts them. A receipt check matches each claim to its receipts. Then an approval limit applies: claims within it pass, and claims above it need someone with more authority. Finance queues the approved claims for the payment run.\n\n' +
      'The new approval rules had set the cap too low, so larger claims bounced back while smaller ones went through. Nobody had told the staff about the cap, so from their side it looked random. The portal received every claim, as the submitted tally showed, and the receipt check passed every one it got. A careful clerk lists the paid claims and the bounced ones side by side and sorts them by amount. If one amount divides them cleanly, that is the cap.\n\n' +
      'When failures look random, sort them by one property at a time: amount, date, person, type. A hidden rule often shows up.']
  };

  SC.addSet({ id: 'forms', area: 'Office and money', title: 'Offices and forms',
    blurb: 'Passports, claims and permits in the made-up town of Riverton. These are made-up rules; real offices and rules vary.', jobs: [

    // 1. The receipt proves the fee went through; walk the steps from there to the printed passport.
    job('o-passport', [['Passport', 'dark'], ['Fee receipt', 'steady']], { title: 'Passport renewal stuck',
      story: 'I renewed my passport online and got a fee receipt the same day, but eight weeks later no passport has come. They must have found a mistake at the form check.',
      parts: [p('supply', 0, 1, 'Application'), p('meter', 1, 0, 'Fee receipt', [0]), p('wire', 1, 1, 'Form check', [0]), p('wire', 2, 1, 'Photo check', [2]),
        p('wire', 3, 1, 'Print office', [3]), p('load', 4, 1, 'Passport', [4])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'In Riverton a passport renewal starts with the online application and the fee, and the fee receipt goes out at once. A clerk checks the form is complete. The photo check compares the new photo with the rules and with the old passport. The print office then prints the passport and mails it.',
        modules: {},
        parts: { 0: 'Application: the online renewal.', 1: 'Fee receipt: confirms the payment.', 2: 'Form check: confirms every field is filled in.',
          3: 'Photo check: compares the new photo with the rules and the old passport.', 4: 'Print office: prints and mails the passport.', 5: 'Passport: what reaches the applicant.' },
        notes: ['Tip: a receipt only proves the money arrived. Walk the steps after it, one at a time.',
          'Symptom: fee paid, nothing arrives. Check each step between the payment and the mailbox.'] } },
      { herring: 'Form check' }),

    // 2. One stream of work swamps the shared front desk, and every other desk on it slows down.
    job('o-queue', [['Dog tags', 'dim'], ['Shop licenses', 'dim']], { title: 'Everything at the town hall crawls',
      story: 'Dog tags and shop licenses at the town hall take twice as long since spring, and parking permits are on hold. The business desk must need more staff.',
      parts: [p('supply', 0, 1, 'Residents'), p('wire', 1, 1, 'Front desk', [0]), p('wire', 2, 0, 'Dog desk', [1]), p('load', 3, 0, 'Dog tags', [2]),
        p('wire', 2, 1, 'Business desk', [1]), p('load', 3, 1, 'Shop licenses', [4]), p('wire', 2, 2, 'Parking mail', [1]), p('switch', 3, 2, 'Parking hold', [6], { on: 0 }),
        p('load', 4, 2, 'Parking permits', [7])],
      modules: [], fault: [6, 'short'],
      manual: {
        system: 'In Riverton every request starts at the front desk, which passes it to the desk that handles it. The dog desk issues dog tags, the business desk issues shop licenses, and the parking mail comes from the town\'s push to renew every permit. Parking permits wait at the parking hold until it is released.',
        modules: {},
        parts: { 0: 'Residents: everyone who comes to the town hall.', 1: 'Front desk: the one queue every request starts in.', 2: 'Dog desk: the dog license desk.',
          3: 'Dog tags: tags issued.', 4: 'Business desk: the business license desk.', 5: 'Shop licenses: licenses issued.',
          6: 'Parking mail: the replies to the permit renewal letters, sorted at the front desk.', 7: 'Parking hold: permits held until the new system is ready.', 8: 'Parking permits: permits issued.' },
        notes: ['Tip: when everything on one shared queue slows at once, the queue may be fine. Look for what is taking more than its share.',
          'Symptom table: several desks slow together. Causes: the front desk itself, or one stream of work swamping it.'] } },
      { herring: 'Business desk' }),

    // 3. The decision needs both the logged claim and the shop figures; the logged claim is fine, so look at the other need.
    job('o-claim', [['Payout', 'dark'], ['Claim logged', 'steady']], { title: 'Claim stuck waiting',
      story: 'I got a text saying "claim logged" the next morning, but three weeks later there is no payout and the car is still at the body shop. The insurer must be stalling.',
      parts: [p('supply', 0, 0, 'Claim form'), p('wire', 1, 0, 'Insurer inbox', [0]), p('meter', 2, 0, 'Claim logged', [1]), p('supply', 0, 2, 'Body shop'),
        p('wire', 1, 2, 'Shop figures', [3]), p('wire', 2, 2, 'Shop outbox', [4]), p('wire', 3, 2, 'Estimates desk', [5]), p('and', 4, 1, 'Decision', [1, 6]),
        p('wire', 5, 1, 'Claims payer', [7]), p('load', 6, 1, 'Payout', [8])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'In Riverton a car claim needs two things before the insurer decides. The claim form goes to the insurer inbox and is logged there. The body shop works out its repair figures and sends them from its outbox to the insurer estimates desk. The decision waits for both, and the claims payer then sends the payout.',
        modules: {},
        parts: { 0: 'Claim form: filed by the driver.', 1: 'Insurer inbox: receives new claims.', 2: 'Claim logged: the confirmation text.', 3: 'Body shop: has the car.',
          4: 'Shop figures: the repair estimate, worked out at the shop.', 5: 'Shop outbox: sends documents from the body shop.', 6: 'Estimates desk: receives repair estimates.',
          7: 'Decision: needs the claim and the estimate.', 8: 'Claims payer: sends approved payouts.', 9: 'Payout: what reaches the driver.' },
        notes: ['Tip: when a step needs two things, and one of them is known to be there, look along the other one.',
          'Symptom table: claim logged, no decision. Causes: anything on the estimate side, or the decision itself.'] } },
      { herring: 'Decision' }),

    // 4. Something comes out that should not: find the step that passes work without what it needs.
    job('o-stamp', [['Visits tally', 'dark'], ['Permits issued', 'steady']], { title: 'Permits with no visits',
      story: 'Site visits are paused this month and the visits tally shows none, yet the list of permits issued keeps growing. Someone must have left the fast track on.',
      parts: [p('supply', 0, 1, 'Applicants'), p('wire', 1, 1, 'Intake desk', [0]), p('supply', 0, 3, 'Inspectors'), p('switch', 1, 3, 'Site visits', [2], { on: 0 }),
        p('meter', 2, 4, 'Visits tally', [3]), p('wire', 2, 3, 'Visit reports', [3]), p('and', 3, 2, 'Permit sign-off', [1, 5]), p('switch', 2, 1, 'Fast track', [1], { on: 0 }),
        p('or', 4, 2, 'Either path', [6, 7]), p('buffer', 5, 2, 'Issue desk', [8]), p('load', 6, 2, 'Permits issued', [9])],
      modules: [], fault: [6, 'stuck'],
      manual: {
        system: 'In Riverton a building permit needs two things: the application from the intake desk, and a visit report from the inspectors. The site visits switch pauses or runs the visits, and the visits tally counts them. The permit sign-off passes work on only when both have arrived. A fast track for small jobs can skip that step when it is on. The either path step takes work from whichever of the two has it. The issue desk then sends the permits out.',
        modules: {},
        parts: { 0: 'Applicants: people applying for building permits.', 1: 'Intake desk: logs each application.', 2: 'Inspectors: the building inspectors.',
          3: 'Site visits: runs or pauses the visits.', 4: 'Visits tally: counts the visits made.', 5: 'Visit reports: the inspectors\' reports.',
          6: 'Permit sign-off: passes an application on only with a visit report.', 7: 'Fast track: lets small jobs skip the visit, when it is on.',
          8: 'Either path: takes work from whichever path has it.', 9: 'Issue desk: sends permits out.', 10: 'Permits issued: permits sent out.' },
        notes: ['Tip: when something comes out that should not, check each step that could have let it through without what it needs.',
          'Symptom: permits issued with no visits. Causes: a step passing work it should hold, on either route.'] } },
      { herring: 'Fast track' }),

    // 5. The planning office is the expensive guess; read what comes out of each office, then look inside the one that sends nothing.
    job('o-permit', [['Decision', 'dark'], ['Fee taken', 'steady']], { title: 'No permit decision',
      story: 'The town hall shows "fee taken" and gave me a reference number, but six weeks later there is no decision on the deck. The planning office must have lost it.',
      parts: [p('supply', 0, 1, 'Builder'), p('wire', 1, 1, 'Forms desk', [0]), p('meter', 2, 0, 'Fee taken', [1]), p('wire', 2, 1, 'Drawings', [1]), p('wire', 3, 1, 'Town mail', [3]),
        p('wire', 4, 1, 'Plan review', [4]), p('wire', 5, 1, 'Sign-off', [5]), p('load', 6, 1, 'Decision', [6])],
      modules: [{ id: 'plan', name: 'Planning office', line: 'The forms desk, the fee check and the drawings it sends on. Moving the case to a new planning officer costs four.', parts: [1, 2, 3] },
        { id: 'review', name: 'Review team', line: 'Plan review and sign-off. What it sends out can be checked without going in.', parts: [5, 6] }],
      fault: [5, 'dead'],
      manual: {
        system: 'In Riverton a permit application goes to the forms desk in the planning office, which takes the fee, issues a reference and sends the drawings on. The town mail carries the drawings to the review team in another building. The review team checks the plans and signs them off, and the sign-off becomes the decision. Both offices are closed to you, but you can check what comes out of each one.',
        modules: { plan: 'Planning office: the forms desk, the fee check and the drawings. Test from outside: the fee check and the drawings.', review: 'Review team: plan review and sign-off. Test from outside: the sign-off.' },
        parts: { 0: 'Builder: submits the application.', 1: 'Forms desk: takes the application and the fee.', 2: 'Fee taken: the reference number.',
          3: 'Drawings: the plans, sent on by the forms desk.', 4: 'Town mail: the internal mail between town hall buildings.', 5: 'Plan review: checks the plans against the building rules.',
          6: 'Sign-off: approves the reviewed plans.', 7: 'Decision: what reaches the builder.' },
        notes: ['Tip: before you blame a whole office, check what goes into it and what comes out.',
          'Symptom: fee taken, no decision. Causes: any step after the fee, inside an office or between them.'] } },
      { herring: 'Planning office', decoy: 'plan' }),

    // 6. A long chain with one good reading at the start and nothing to see after it: split it.
    job('o-name', [['Certified copy', 'steady'], ['Voter roll', 'dark']], { title: 'The name change stalled',
      story: 'I changed my name in March and have a certified copy of the court order, but the voter roll still shows my old name. The court order must have been filed wrong.',
      parts: [p('supply', 0, 1, 'Court order'), p('wire', 1, 1, 'Records office', [0]), p('meter', 2, 0, 'Certified copy', [1]), p('wire', 2, 1, 'ID office', [1]),
        p('wire', 3, 1, 'ID database', [3], { b: 1 }), p('wire', 4, 1, 'Tax office', [4]), p('wire', 5, 1, 'Benefits list', [5], { b: 1 }), p('wire', 6, 1, 'Voter notice', [6]),
        p('load', 7, 1, 'Voter roll', [7])],
      modules: [], fault: [5, 'dead'],
      manual: {
        system: 'In Riverton a name change starts with the court order. The records office files it and issues a certified copy. Then each office passes the change to the next: the ID office and its database, the tax office, the benefits list, and finally the voter notice. The voter roll shows the name the chain delivers.',
        modules: {},
        parts: { 0: 'Court order: the order granting the new name.', 1: 'Records office: files the order.', 2: 'Certified copy: the copy issued by the records office.',
          3: 'ID office: updates the ID record.', 4: 'ID database: the national ID register. Out of sight: checking it costs one more.', 5: 'Tax office: updates the tax record and passes the change on.',
          6: 'Benefits list: the shared record for benefits. Out of sight: checking it costs one more.', 7: 'Voter notice: the notice the election office receives.', 8: 'Voter roll: the name on the voter roll.' },
        notes: ['Tip: with a long chain and one good reading at the start, check the middle. Each check halves what is left.',
          'Symptom: certified copy issued, voter roll not updated. Check the offices between them.'] } },
      { herring: 'Court order' }),

    // 7. Some items arrive and some do not; only a trace of the items shows where they go missing.
    job('o-mail', [['Filed', 'flickering'], ['Posted', 'steady']], { title: 'Paperwork goes missing',
      story: 'Everything is posted on time, but only some of it is ever filed at the town hall. Nothing comes back. The post office must be losing it.',
      parts: [p('supply', 0, 1, 'Charity'), p('meter', 1, 0, 'Posted', [0]), p('wire', 1, 1, 'Post office', [0]), p('wire', 2, 1, 'Sorting', [2]), p('wire', 3, 1, 'Mail room', [3]),
        p('wire', 4, 1, 'Grants desk', [4]), p('wire', 5, 1, 'Records', [5]), p('load', 6, 1, 'Filed', [6])],
      modules: [], fault: [4, 'gappy'],
      manual: {
        system: 'In Riverton the charity posts its paperwork and keeps a list of what it sent. The post office sorts it and delivers it to the town hall. Inside the town hall the mail room passes each item to the grants desk. The grants desk logs it and records files it.',
        modules: {},
        parts: { 0: 'Charity: sends the paperwork.', 1: 'Posted: the list of what was sent.', 2: 'Post office: collects the mail.', 3: 'Sorting: the sorting center.',
          4: 'Mail room: receives post at the town hall and passes it on.', 5: 'Grants desk: logs each item.', 6: 'Records: files what arrives.', 7: 'Filed: what ends up on file.' },
        notes: ['Tip: when some items arrive and some do not, a quick count says little. Trace the items through, step by step.',
          'Symptom table: items that arrive some weeks only. Causes: a handoff or a step that keeps dropping them.'] } },
      { herring: 'Post office' }),

    // 8. Claims pay some of the time: only a trace of the claims shows which step keeps stopping them.
    job('o-expense', [['Submitted', 'steady'], ['Reimbursed', 'flickering']], { title: 'Expense claims bounce',
      story: 'Every expense claim is submitted on time, but only some get reimbursed and the rest bounce back. The receipt check must be throwing out our scans.',
      parts: [p('supply', 0, 1, 'Staff claims'), p('wire', 1, 1, 'Claims portal', [0]), p('meter', 2, 0, 'Submitted', [1]), p('wire', 2, 1, 'Receipt check', [1]),
        p('limit', 3, 1, 'Approval cap', [3]), p('wire', 4, 1, 'Finance queue', [4]), p('wire', 5, 1, 'Payment run', [5]), p('load', 6, 1, 'Reimbursed', [6])],
      modules: [], fault: [4, 'trips'],
      manual: {
        system: 'In Riverton staff send claims through the claims portal, and the submitted tally counts them. The receipt check matches each claim to its receipts. The approval cap passes claims while they are within its setting; above it, claims stop and start. Finance queues the approved claims and the payment run pays them.',
        modules: {},
        parts: { 0: 'Staff claims: the team\'s travel claims.', 1: 'Claims portal: the new online portal.', 2: 'Submitted: the tally of claims sent in.',
          3: 'Receipt check: matches claims to receipts.', 4: 'Approval cap: the most a claim can be without a second signature.', 5: 'Finance queue: approved claims waiting for payment.',
          6: 'Payment run: pays claims each week.', 7: 'Reimbursed: claims paid.' },
        notes: ['Tip: when some items get through and some do not, a count says little. Trace the items step by step.',
          'Symptom table: claims that pay some of the time. Causes: a step that keeps dropping them, or a cap that cuts in.'] } },
      { herring: 'Receipt check' })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
