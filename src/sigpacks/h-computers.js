/* Hard set: Computers and networks (hard-computers), six boards at grades 3 and 4. Each turns on one idea: a login that
   needs the right time of day, an alarm that watches the wrong thing, an upload line that is full while downloads test
   fine, drives killed by a supply that tests good, a card blamed for its mounting, and a spare that was never tried.
   Each job is { id, skin, says, rig, herring?, decoy?, scene, move, grade, questions?, how }, as in a-computers.js.
   test/test-hard-sets.js checks the set; its pars are pinned in test/fixtures/hard/computers.json. Job ids are stable:
   saved progress is keyed by them. */
(function (root) {
  'use strict';
  var SC = (typeof module !== 'undefined' && module.exports) ? require('../signal-content.js') : root.KaputSignalContent;
  function p(t, x, y, n, i, o) { var q = { t: t, x: x, y: y, n: n, i: i || [] }; if (o) for (var k in o) q[k] = o[k]; return q; }
  function job(id, grade, skin, move, says, rig, more) {
    rig.skin = skin;
    var j = { id: id, skin: skin, says: says, rig: rig, move: move, grade: grade };
    for (var k in more) if (k !== 'ask' && k !== 'how') j[k] = more[k];
    if (more.ask) { j.questions = more.ask.map(function (x) { return { q: x[0], a: x[1] }; }); rig.questions = j.questions.length; }
    j.how = { h: more.how[0], b: more.how[1] };
    return j;
  }

  SC.addSet({ id: 'hard-computers', shop: 'computers', area: 'Machines and tech', title: 'Escalated tickets',
    blurb: 'Problems the first two support calls closed as fixed.', jobs: [

    // 1. The password is right. The six-digit code is judged against the time, and the time has not been set for weeks.
    job('hpc-signin', 3, 'network', 'twoneeds', [['Sign-in', 'dark'], ['Door badges', 'steady']], { title: 'Right password, no sign-in',
      story: 'Sign-in is refused for the whole office this morning. Door badges still open the doors. Support reset all forty passwords and nothing changed.',
      parts: [p('supply', 0, 1, 'User list'), p('wire', 1, 1, 'Password server', [0]), p('load', 2, 0, 'Door badges', [1]),
        p('supply', 0, 3, 'Outside time'), p('wire', 1, 3, 'Firewall rule', [3]), p('wire', 2, 3, 'Time server', [4]), p('wire', 3, 3, 'Code checker', [5]),
        p('wire', 2, 1, 'Login link', [1]), p('and', 4, 2, 'Login server', [7, 6]), p('wire', 5, 2, 'Office switch', [8]), p('load', 6, 2, 'Sign-in', [9])],
      modules: [], fault: [4, 'dead'],
      manual: {
        system: 'A sign-in here takes two things: a password and the six-digit code from the app on your phone. The password server checks the password against the user list, and it opens the doors for the badges too. The code changes every thirty seconds, so the code checker has to know the time of day. It gets the time from the office time server, which asks an outside time source through the firewall. The login server lets you in only when both the password and the code are accepted.',
        modules: {},
        parts: { 0: 'User list: the names and passwords of everyone in the office.', 1: 'Password server: checks a password or a badge against the user list.',
          2: 'Door badges: the card readers on the doors.', 3: 'Outside time: a public time source on the internet.',
          4: 'Firewall rule: the firewall entry that lets time requests out and the answers in.', 5: 'Time server: keeps the time of day for every machine in the office.',
          6: 'Code checker: works out the six-digit code for this moment and compares it with yours.', 7: 'Login link: carries the password answer to the login server.',
          8: 'Login server: opens your account when the password and the code are both accepted.', 9: 'Office switch: the network switch the desks plug into.',
          10: 'Sign-in: the login screen on the office PCs.' },
        notes: ['Tip: when a thing needs two answers, find out which one is missing before you change either.',
          'Symptom: everybody refused at once. Look for something they all share, not for forty mistakes.'] } },
      { herring: 'Password server',
        scene: 'An insurance office with forty desks, twenty minutes after opening. Every login screen asks for a password and then for the code on your phone, and every one of them says no. A contractor worked on the network about three weeks ago, and nobody had a complaint until the end of last week. People are standing around with coffee.',
        ask: [['What does the screen say?', 'It takes the password, asks for the code, then says the code is not valid.'], ['Did it start all at once?', 'A few people had trouble on Friday. Today it is everyone.']],
        how: ['Why a login code depends on the time',
          'The app on your phone and the server never talk to each other. Each one works out the code from a shared secret and the time of day. If the server runs a minute or more off, it expects a different code and refuses yours.\n\n' +
          'Here the firewall cleanup removed the entry that let time requests out. Nothing happened that day. The server kept its own time, drifted a few seconds a day, and three weeks later it was far enough off to refuse everyone. The doors only needed the user list, so they kept working.\n\n' +
          'When a change breaks something weeks later, look for what was slowly running out.'] }),

    // 2. The backup link is carrying the office while the main line is perfect: the check itself lost what it checks.
    job('hpc-failover', 3, 'network', 'upstream', [['Cell light', 'steady'], ['Office PCs', 'steady']], { title: 'Running on the backup link',
      story: 'The office PCs are online, but the cell light on the router has been lit for nine days and the cell bill is huge. The fiber company tested its line twice and found nothing.',
      parts: [p('supply', 0, 1, 'Fiber line'), p('wire', 1, 1, 'Fiber modem', [0]), p('wire', 2, 1, 'Fiber port', [1]), p('supply', 0, 3, 'Test address'), p('wire', 1, 3, 'Test route', [3]),
        p('and', 3, 2, 'Line check', [2, 4]), p('not', 4, 2, 'Line alarm', [5]), p('supply', 3, 4, 'Cell service'), p('wire', 4, 4, 'Cell modem', [7]),
        p('sel', 5, 1, 'Office router', [2, 8, 6]), p('wire', 6, 1, 'Office switch', [9]), p('load', 7, 1, 'Office PCs', [10]), p('meter', 5, 3, 'Cell light', [6])],
      modules: [], fault: [3, 'dead'],
      manual: {
        system: 'The office has a fiber line and a cell modem as a spare. Every few seconds the router sends a small question out over the fiber to one machine on the internet and waits for the answer. While answers come back, the line check passes and the router uses the fiber. When they stop, the line alarm comes on, the cell light comes on with it, and the router moves the office to the cell modem.',
        modules: {},
        parts: { 0: 'Fiber line: the line from the street.', 1: 'Fiber modem: turns the fiber into a network connection.', 2: 'Fiber port: the router port the fiber modem plugs into.',
          3: 'Test address: the machine on the internet that the router keeps asking for an answer.', 4: 'Test route: the path the router uses to reach that machine.',
          5: 'Line check: passes when the fiber is up and the answers come back.', 6: 'Line alarm: comes on when the line check does not pass.',
          7: 'Cell service: the cell network.', 8: 'Cell modem: the spare connection, paid for by the gigabyte.', 9: 'Office router: uses the fiber, or the cell modem when the alarm is on.',
          10: 'Office switch: the network switch for the desks.', 11: 'Office PCs: the computers in the office.', 12: 'Cell light: lit on the router while the alarm is on.' },
        notes: ['Tip: an alarm reports what it watches. Find out what it watches before you believe what it is called.',
          'Symptom: on the spare link while the line company finds nothing. Causes: the line, the router port, or the check itself.'] } },
      { herring: 'Fiber line',
        scene: 'A design studio above a bakery. The router sits on a shelf with two modems beside it, one for the fiber and one for the cell network. Nobody has noticed a problem apart from slow uploads. Then the bookkeeper opened the phone bill. The fiber company has sent a technician twice, and both times a laptop plugged straight into the modem got full speed.',
        ask: [['Who set up the router?', 'A consultant, six years ago. He typed in the settings and we have not touched them since.'], ['Have you restarted it?', 'Twice. It goes back to the cell modem within a minute.']],
        how: ['What a router knows about your internet line',
          'A modem can look connected while nothing gets through, so a router with two lines does not trust the link light. It keeps asking a machine out on the internet for an answer. No answer means no internet, and it switches to the spare.\n\n' +
          'The weak point is the machine it asks. Here it was one address, typed in years ago, and its owner turned that machine off. The fiber was perfect, the check could never pass, and the router did what it was told.\n\n' +
          'Give the check two or three addresses run by different companies, and switch only when all of them stop answering.'] }),

    // 3. The speed test is fine because it tests the other direction. Two jobs fill the upload line, each with its own cap.
    job('hpc-calls', 4, 'network', 'compare', [['Calls', 'flickering']], { title: 'Calls break up after lunch',
      story: 'Calls break up every afternoon. The other side hears us in pieces. Two speed tests came back great, so support blamed our headsets and closed the ticket.',
      parts: [p('supply', 0, 1, 'Desk phones'), p('supply', 0, 2, 'File server'), p('switch', 1, 2, 'Backup job', [1], { on: 1 }), p('regulator', 2, 2, 'Backup cap', [2]),
        p('supply', 0, 4, 'Photo store'), p('switch', 1, 4, 'Photo sync', [4], { on: 1 }), p('regulator', 2, 4, 'Photo cap', [5]), p('or', 3, 2, 'Office router', [0, 3, 6]),
        p('limit', 4, 2, 'Upload line', [7]), p('wire', 5, 2, 'Carrier link', [8]), p('buffer', 6, 2, 'Phone service', [9]), p('load', 7, 2, 'Calls', [10])],
      modules: [], modes2: 1, fault: [6, 'high'],
      manual: {
        system: 'Everything the office sends out shares one upload line, and that line is much smaller than the one coming in. The desk phones send a little all the time. After lunch two jobs send files out as well: the nightly backup, moved to the afternoon last year, and the photo sync. Each job has a cap that holds it to a set pace. When more arrives than the upload line can carry, the line drops some of it, and voice cannot be sent again.',
        modules: {},
        parts: { 0: 'Desk phones: the phones on the desks, which send voice out as small packets.', 1: 'File server: holds the office files.', 2: 'Backup job: sends the day\'s files to an outside backup. You can pause it.',
          3: 'Backup cap: holds the backup job to a set pace.', 4: 'Photo store: the folder of listing photos.', 5: 'Photo sync: sends new photos to the website. You can pause it.',
          6: 'Photo cap: holds the photo sync to a set pace.', 7: 'Office router: puts everything going out onto one line.', 8: 'Upload line: the outgoing side of the internet line. It drops what it cannot carry.',
          9: 'Carrier link: the path from the internet company to the phone company.', 10: 'Phone service: the phone company\'s server.', 11: 'Calls: what the person on the other end hears.' },
        notes: ['Tip: a true reading can answer the wrong question. Ask which direction a speed test measured, and at what time of day.',
          'Symptom: the other side hears gaps and you hear them fine. Look at what leaves the office.'] } },
      { herring: 'Desk phones',
        scene: 'A real estate office with nine agents on the phone all day. Mornings are fine. From about one in the afternoon, customers say the agents sound like robots, while the agents hear the customers clearly. Both speed tests were run before ten in the morning, and the report shows only the download number. The headsets are new.',
        ask: [['Who hears the trouble?', 'Only the customers. We hear them perfectly.'], ['What else runs after lunch?', 'The backup and the photo upload for the website. They both have limits set, so they are not supposed to get in the way.']],
        how: ['Why calls break up on a fast line',
          'An internet line has two directions, and most office lines are far smaller going out than coming in. A download test can be perfect while the outgoing side is full. Your voice goes out, so the other side hears the gaps and you hear nothing wrong.\n\n' +
          'Two jobs shared the outgoing line, each with a cap. The photo sync had lost its cap in an update and took all it could get. Measuring each job where it leaves its cap told the two apart.\n\n' +
          'Set the router to send voice first. Then a runaway upload slows itself and not the phones.'] }),

    // 4. A comeback: each new drive is ruined in turn. The processor has its own regulator, so the PC seems healthy.
    job('hpc-drives', 4, 'electric', 'shape', [['Drive light', 'flickering'], ['Display', 'steady']], { title: 'The third drive this year',
      story: 'This PC has ruined two drives and now the third one drops out. The drive light flickers. The display is perfect and the PC never crashes. Did I buy a bad brand?',
      parts: [p('supply', 0, 1, 'Wall outlet'), p('filter', 1, 1, 'Surge strip', [0]), p('regulator', 2, 1, 'Power supply', [1]), p('wire', 3, 0, 'Board cable', [2]), p('regulator', 4, 0, 'VRM', [3]), p('buffer', 5, 0, 'CPU', [4]), p('load', 6, 0, 'Display', [5]),
        p('wire', 3, 2, 'Drive cable', [2]), p('wire', 4, 2, 'Power splitter', [7]), p('wire', 5, 2, 'Drive', [8]), p('load', 6, 2, 'Drive light', [9]),
        p('switch', 5, 3, 'Burner button', [8], { on: 0 }), p('load', 6, 3, 'Disc burner', [11])],
      modules: [], fault: [2, 'noisy'], kills: [{ p: 9 }],
      manual: {
        system: 'The box at the back of the case turns wall power into low-voltage DC for the whole PC. One cable takes it to the motherboard, where a second regulator, the VRM, makes the processor voltage from it. Another cable takes the same DC to the drives through a splitter, with nothing in between. The disc burner shares that splitter and has its own button.',
        modules: {},
        parts: { 0: 'Wall outlet: the outlet behind the desk.', 1: 'Surge strip: passes wall power on and takes out small disturbances.', 2: 'Power supply: makes the DC that everything in the case runs on.',
          3: 'Board cable: carries the DC to the motherboard.', 4: 'VRM: makes the processor voltage, smooth whatever its input looks like.', 5: 'CPU: the processor.', 6: 'Display: the picture on the monitor.',
          7: 'Drive cable: carries the DC to the drive bays.', 8: 'Power splitter: shares the drive cable between two bays.', 9: 'Drive: the hard drive, the third one in this bay.',
          10: 'Drive light: the light on the case front that shows the drive at work.', 11: 'Burner button: turns the disc burner on.', 12: 'Disc burner: the disc burner in the next bay.' },
        notes: ['Tip: when new parts keep going the same way, stop testing the part and test what it runs on.',
          'A meter shows the level of a DC line. A scope shows how smooth it is.',
          'Symptom: one bay in trouble, the rest of the PC fine. Check what the bay gets before another drive goes in.'] } },
      { herring: 'Drive',
        scene: 'A wedding photographer works at a tall desktop PC that runs all day and most nights. Drive one lasted five months and drive two lasted three. They were different brands from different stores. The last repair shop put a meter on the plug, read a good voltage and sold the photographer another drive. Nothing else on this PC has ever given trouble.',
        ask: [['How old is the PC?', 'Eight years. I have only ever changed the drives.'], ['Does the PC crash or freeze?', 'Never. Only the drive drops out.']],
        how: ['How a tired supply can ruin only the drives',
          'A power supply chops wall power into pulses and smooths them into DC with capacitors. As those dry out, some of the pulsing, called ripple, gets through. The average level stays the same, so a meter reads a good voltage.\n\n' +
          'The processor never noticed, because the VRM on the motherboard makes its own clean voltage. The drives run straight from the supply, and each new one lived on ripple until it quit. Only a scope on the drive line showed it.\n\n' +
          'When a replacement goes the same way as the old part, measure what feeds it, with a tool that can see ripple.'] }),

    // 5. The card was replaced and the new one does the same. The unit it sits on hides a wire nobody thinks about.
    job('hpc-riser', 4, 'electric', 'hidden', [['Main screen', 'flickering'], ['Side screen', 'steady']], { title: 'The new card does it too',
      story: 'The main screen cuts out in games. The side screen never does. The seller replaced the graphics card once already, and the new card does the same.',
      parts: [p('supply', 0, 2, 'Power supply'), p('wire', 1, 2, 'Motherboard', [0]), p('buffer', 2, 1, 'Processor', [1]), p('wire', 3, 0, 'Side cable', [2]), p('load', 4, 0, 'Side screen', [3]),
        p('wire', 3, 2, 'Card slot', [2]), p('wire', 4, 2, 'Riser cable', [5]), p('wire', 2, 4, 'Card power', [0]), p('and', 5, 3, 'Graphics card', [6, 7]), p('wire', 6, 3, 'Video cable', [8]), p('load', 7, 3, 'Main screen', [9])],
      modules: [{ id: 'mount', name: 'Upright mount', line: 'The bracket that stands the card up behind the glass, with everything on it. Four screws and a cover plate.', parts: [6, 8] }],
      fault: [6, 'gappy'],
      manual: {
        system: 'This PC has two ways to make a picture. The processor draws the side screen by itself, through the plug on the motherboard. The main screen is drawn by the graphics card, which needs a steady link to the card slot and its own power from the power supply. The card does not sit in the slot here: it stands upright on a mount, so the window in the case shows it off.',
        modules: { mount: 'Upright mount: the bracket, the card and the wire behind it. Take off the cover plate to get at them.' },
        parts: { 0: 'Power supply: powers the whole PC.', 1: 'Motherboard: the main board.', 2: 'Processor: runs the PC and draws the side screen.', 3: 'Side cable: motherboard to the side screen.',
          4: 'Side screen: the small monitor for chat.', 5: 'Card slot: the slot on the motherboard meant for a graphics card.', 6: 'Riser cable: a flat ribbon wire, folded behind the bracket, from the slot up to the card.',
          7: 'Card power: the power wires from the power supply to the card.', 8: 'Graphics card: draws the main screen when it has both its link and its power.', 9: 'Video cable: card to the main screen.',
          10: 'Main screen: the big monitor for games.' },
        notes: ['Tip: when a new part does the same thing as the old one, list what was not changed with it.',
          'Symptom: one screen cuts out and the other does not. Check the link, the power and the cable of the one that does.'] } },
      { herring: 'Graphics card',
        scene: 'A teenager built this PC over the summer and it is the best-looking thing in the bedroom. The card stands upright behind a glass panel, lit in blue. The picture on the big monitor drops out for a second, comes back, and drops out again. The seller swapped the card without a question. The second card went onto the same bracket with the same four screws.',
        ask: [['What was changed?', 'Only the card. The seller sent a new one.'], ['Has the PC been moved?', 'I carry it to a friend\'s house most weekends.']],
        how: ['Why a new graphics card can act like the old one',
          'A graphics card talks to the motherboard over many fast pairs of contacts. An upright mount moves the card away from the slot, so a flat ribbon wire has to carry all of that. Fold it hard, or carry the PC around, and a contact starts to come and go. The picture drops with it.\n\n' +
          'The side screen cleared the power supply, the motherboard and the processor. Reading the slot and then the far end of the ribbon showed where the link went wrong.\n\n' +
          'The quick test on a real bench is to put the card straight into the slot. If the trouble stops, the card was never the cause.'] }),

    // 6. An inspection: two supplies share the work, so one can be gone for months without a sign. Only losing a feed shows it.
    job('hpc-feeds', 4, 'electric', 'flip', [['Server', 'steady']], { title: 'Two supplies, on paper',
      story: 'The electrician will shut off one of our two panels on Monday. The server has two power supplies for exactly that. Check that it can run on either one. You have tonight\'s service window.',
      parts: [p('supply', 0, 0, 'Panel A'), p('switch', 1, 0, 'Feed A', [0], { on: 1 }), p('regulator', 2, 0, 'Supply A', [1]),
        p('supply', 0, 2, 'Panel B'), p('switch', 1, 2, 'Feed B', [3], { on: 1 }), p('regulator', 2, 2, 'Supply B', [4]), p('or', 3, 1, 'Power board', [2, 5]), p('wire', 4, 1, 'Main board', [6]), p('load', 5, 1, 'Server', [7])],
      modules: [], inspect: 1, limit: { min: 40 }, fault: [5, 'dead'],
      manual: {
        system: 'The server has two power supplies, each on its own feed from its own panel. Both give the same DC to the power board inside the case. The board passes on whichever is there, so either supply can carry the server alone. With both feeds on, the server looks the same whether two supplies are working or one.',
        modules: {},
        parts: { 0: 'Panel A: the electrical panel by the stairs.', 1: 'Feed A: the switched outlet on the rack for the first supply.', 2: 'Supply A: the power supply on the left.',
          3: 'Panel B: the electrical panel in the garage.', 4: 'Feed B: the switched outlet on the rack for the second supply.', 5: 'Supply B: the power supply on the right.',
          6: 'Power board: joins the two supplies inside the server.', 7: 'Main board: the server\'s motherboard.', 8: 'Server: the server running its work.' },
        notes: ['Tip: a spare hides its own trouble. The only proof that it works is to make it do the job.',
          'It is the service window: the server may go off tonight without harm.',
          'Before you sign it off, each supply has to have been seen carrying the load, or measured.'] } },
      {
        scene: 'A dental practice with one server in a hallway closet. It was bought with two power supplies so that it would never go off. It has run for three years without a problem, and the status light on the front is green. Nobody ever set up the messages the server can send about its own health. The office closed at six, and you have until the cleaners leave.',
        ask: [['Has it ever been tested?', 'Not that we know of. It has never gone off, so we never needed to.'], ['May I turn it off?', 'Tonight, yes. Not after seven tomorrow morning.']],
        how: ['Why a spare has to be tested',
          'Two power supplies in one server share the load through a board that takes whatever is offered. If one quits, the other picks up everything in an instant. That is the point, and it is also the trap: nothing looks different.\n\n' +
          'This server had been running on one supply, perhaps for a year. Monday would have been the test, with patients in the chairs. Turning off one feed at a time, in a window when the server may stop, finds it on your own terms.\n\n' +
          'Set up the health messages, and test each side on a date in the calendar. The same goes for spare internet lines, generators and backups.'] })
  ] });
})(typeof window !== 'undefined' ? window : globalThis);
