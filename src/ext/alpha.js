/* alpha: notes for the people testing an early build (#alpha). What Kaput is, what to try, how to send the playtest
   report (src/ext/playtest.js), what changed, and what is known to be missing. Topic cards that open popups, so the
   page fits one screen. AL_CHANGES is the changelog, newest first: add a line with each publish. */
var AL_CHANGES = [
  ['v57', 'Sprint boards come in your shop’s own parts and words, or with Every shop a different shop each board; it is the same puzzle underneath. Each board you read right counts toward that shop: 15 is Bronze, 50 Silver, 150 Gold. Boards are easier to read: every device at the end says what it shows, a line says what the customer would complain of, wires have arrowheads, a junction feeds the branches, and a relay has a dashed control line from another branch. The parts button on Sprint’s first screen says what each part does. Each round (Triage, Half-split, Call it) opens with a worked example the first time you pick it: one board talked through step by step at reading pace, with Replay, and Start when you are ready. Show me an example brings it back.'],
  ['v56', 'Sprint has boards of its own now, built to be read in one look. Triage shows a plain reading on every part, with nothing marked good or bad: find the part that does not do what it should with what reaches it (a switch that is off, an inverter or a gate can read nothing and be fine). Higher steps hide some readings. Half-split is a real line of parts, where the middle of what can still be at fault is the answer. Call it shows the same number of readings either way, so you have to look for the gap. Skip passes a board for two seconds and your streak. Nothing is explained while the clock runs: after the run, Review goes through the boards you missed or skipped, one at a time, each with a line of why.'],
  ['v55', 'The music volume is a slider now (Settings, Sound), from off to 100, and the music follows it as you drag. The lower half is the fine half, for a quiet background.'],
  ['v54', 'Music is quieter. What was Low is now High; Normal and Low sit under it, and Normal is where a new player starts. Settings, Sound: Off, Low, Normal, High. The animated intro to a job is easier to follow: it fills most of the screen, waits a moment before it starts, runs at reading pace (each caption stays as long as it takes to read) with a bar showing how far along it is, and has a Replay button.'],
  ['v53', 'Share today: once a task of the shift is done, the button beside your rank gives one text for the whole day (shift, streak, rank, the job’s result, the Sprint score, your week) with the address of the game. When today’s job is done, its card names tomorrow’s. Callbacks: a shop job you close on a hunch or a wrong fix comes back on Today from the next day; prove it then and the callback closes for ten points. Job of the week (Work, Challenges): one big system a week, the same for everyone, thirty points when solved before Monday. On a phone, Today now fits in the shops that have a big system. Your shop (on You): your bills add up and the shop grows from a bench in the shed, with a bronze, silver or gold plaque for each trade as you finish its jobs. The start screen leads with one way in, your first job. Sprint has two more rounds, as free runs with their own best: Half-split (nothing is measured: tap where the first reading tells you most) and Call it (some readings are taken: proven, or not yet?). Music: each shop has its own background tune, with one for Sprint and a main theme; Settings, Sound sets it to Off, Low or Normal.'],
  ['v52', 'Sprint is on Today from your first visit, right under the job of the day, and no longer waits for three solved jobs. On a phone, boards seven or eight parts wide are drawn with narrower cells, so their part names and readings are about a third larger.'],
  ['v51', 'Sprint, the fast game, is on Work under Challenges. Its first round is Triage: a board comes up with its readings already taken, and you tap the part that failed, against a 75 second clock. Speed and a streak score more; a wrong tap costs time. It opens once three jobs are solved, and has one run a day on the same boards for everyone: your first go counts. Today now shows your shift: today\'s job, today\'s Triage run and one job from a shop. Each one done earns points toward a rank, from Trainee to Master, and keeps one streak going; one missed day a week is forgiven. Rush is retired: Sprint takes its place. Also: the bench comes alive. A job now opens by showing its system working, then the complaint, instead of a page of words; the briefing is one tap away and can play it again. A job opens with the sound of its shop, and the parts ripple into place when the board comes into sight. Prove a fault and power runs down the wires, the parts dance and the stars land one by one, to a fanfare in the shop\'s own sound; a guess gets less, a wrong fix gets a shake. Settings has a Motion switch for anyone who wants less of it. On a phone, a new player\'s tools sit two to a row, shops are two to a row in larger type, and part names and readings on the bench are drawn larger.'],
  ['v50', 'A pass over every screen. On small phones: a set with many jobs comes in pages and its tiles no longer overlap, the part panel keeps its tools in sight and shows a reading right under the part, the result and the deep jobs fit without scrolling, and Today shows the week. Achievements and the Playtest report come in pages instead of long lists. Each screen lights the right tab. Write a scenario can take the last part out again. Playing by keyboard, a popup takes the focus and gives it back.'],
  ['v49', 'Make has a new way in: Write a scenario. Describe any system in a few lines of text, by hand or with an AI, bring the file in, and the game lays it out, checks it is fair and lets you play and share it. It replaces Build from blocks. Start from scratch with buttons that write each line for you (title and story, a part, the fault), open a file, paste text, or begin from an example. A whole machine can be shared with players, and Remix a job has Edit as text, which opens the system in Write a scenario so parts can be added. Shop tiles are all one height. The screens are tidier: cards fill the window and carry a picture, a back arrow sits at the top left of every screen, long introductions wait behind an i, and the bench shows icons with their names for your first five jobs.'],
  ['v48', 'In a shop, the bill is now the score. Prove the fault inside the proof budget, and a bill at or under the fair bill earns three stars. In the Cooking shop a dish has only so many portions: each taste or close look uses one up. Every shop now has its own colour, bench and drawing. A new shop, Logic and controls: permits, alarms, changeovers and voted probes. Parts now look like what they are (a battery, a breaker, a tap, a pan), and the shop colours are calmer. Heating and cooling has a whole gas furnace to work through, and its units one at a time.'],
  ['v47', 'Icon buttons on the bench after your first five jobs: hover or hold one to read what it does. Suspects sits beside the bench on wide screens. Settings switches between words and icons.'],
  ['v46', 'Remix a job, under Make: take a job you solved, in any shop, and break the same system another way. A fixed system comes back to life on the board. The first three lessons ask only which part to replace.'],
  ['v45', 'Motorcycles are their own shop now, apart from Bicycles, with seven new jobs: a brake light that flattens the battery, a slow crank, an engine that dies in gear, a bike that only runs on reserve, a regulator that cooks batteries, lights that flicker as the bars turn and a stall blamed on the fuel pump. Bicycles gain a dragging brake and a creak that is not the bottom bracket.'],
  ['v44', 'Every field read through by its own trade: bakers proof yeast and check peaks, electricians find blown fuses and tripped breakers, HVAC techs find welded contactors, plumbers check drains with a camera, and bookkeepers find duplicate payments and expired cards.'],
  ['v43', 'Tools, faults and readings fit the part: a thermometer on a burner (not a taste), a fuel pressure gauge on a fuel line that reads fuel pressure (not voltage) and is fixed as restricted (not an open circuit), a pressure gauge on a garden pipe, a hearing test on an ear canal.'],
  ['v42', 'Each kind of job draws its parts in its own pictures: taps, pipes and valves for plumbing and gardens, paper and hand-offs for money and offices, flames and pots in the kitchen, a heart and vessels in the clinic, chains and wheels for bikes, cables and screens for networks. Circuit symbols stay with electrical jobs.'],
  ['v41', 'Next job on every result (or press N), and a set marks the job you are up to. Three hard comeback jobs, Record by shop, every screen fitting a small phone, and closed panels that no longer show over the result.'],
  ['v40', 'Ten new shops, among them Heating and cooling, Clinical diagnosis and Grammar on a new text bench. Manuals and briefings in pages, All shops as a directory, Share result shows what you share, clearer words throughout.'],
  ['v39', 'Each kind of job has its own bench: tile for plumbing, ledger paper for money, gingham for the kitchen, a blueprint for aircraft. Shops have icons, and the shop picker fits every phone.'],
  ['v38', 'Shops instead of trades: Automotive, Home plumbing, Home electrical, Cooking and more, each picked on its own.'],
  ['v37', 'Pick your shop: Work, Today’s next job and the list of jobs follow the shop you choose, instead of opening on cars.'],
  ['v36','Home cooking (12 jobs) and Quick jobs in the garage (7). A grade on every written job. Suspects on deep systems: cross off parts and whole units on the board you are on. These notes.'],
  ['v35', 'Skills, the field manual (a card for each job you solve), Home plumbing and Home electrical, the playtest report.'],
  ['v34', '“So what was it?” after a fix: explain the chain of cause and effect for the third star.'],
  ['v33', 'Guides and details open as popups instead of text that pushes the page down.'],
  ['v32', 'Made by players: browse, rate and play jobs other people built.'],
  ['v30', 'Smell and look became a free quick look. Listen and feel still cost a test.'],
  ['v29', 'Everything is service jobs now.']
];
function alTopics() {
  // One version a page, newest first, with Newer and Older: two long entries scrolled inside the popup on a phone.
  var vn = AL_CHANGES.length, vi = Math.max(0, Math.min(vn - 1, Math.floor(Number(app.alVer) || 0))), vc = AL_CHANGES[vi];
  app.alVer = vi;
  var changes = '<p class="al-ver"><b>' + esc(vc[0]) + '</b> ' + esc(vc[1]) + '</p><div class="actions al-pager"><button class="btn small" data-act="al-ver" data-d="-1"' + (vi ? '' : ' disabled') + '>Newer</button>' +
    '<span class="muted">' + (vi + 1) + ' of ' + vn + '</span><button class="btn small" data-act="al-ver" data-d="1"' + (vi < vn - 1 ? '' : ' disabled') + '>Older</button></div>';
  return [
    ['what', 'What Kaput is',
      '<p>Every job is something broken: a car, a house, a phone, a kitchen, an office. You read what you can see for free, then spend tests to rule causes out.</p>' +
      '<p>Fix a part when the evidence leaves one explanation. Proof at or under par, no wrong fix and a right explanation give three stars.</p>'],
    ['try', 'What to try',
      '<ol><li>The Academy: fourteen short lessons, one idea each.</li><li>Today’s job, the same for everyone.</li>' +
      '<li>Pick your shop under Work, then its jobs. They climb from grade 1 to grade 4. Automotive adds the Garage daily.</li><li>After a fix, answer the customer: “So what was it?”</li>' +
      '<li>On a hard job, open Suspects and cross parts off as your readings clear them.</li><li>On a result, Next job (or N) goes straight on through the set.</li></ol>'],
    ['send', 'Send your report',
      '<p>Go to You, then Playtest report, and press Send report. It opens an issue on GitHub with your report filled in: add your own words and submit it. No GitHub account? Press Copy report and send it any way you like.</p>' +
      '<p>Add a line or two of your own: what confused you, what felt unfair, and what you would play next.</p>' +
      '<p>The report holds job names, tests, times and answers. Nothing else, and nothing leaves this device until you send it. An issue on GitHub is public.</p>'],
    ['new', 'What is new', changes],
    ['gaps', 'Known gaps',
      '<ul><li>Hard jobs (grades 4 and 5) are few so far.</li><li>Grades and ratings are first guesses. Your reports set them.</li>' +
      '<li>No accounts: Settings has a progress code to move your progress to another browser.</li>' +
      '<li>A few facts still wait for a tradesperson to check them.</li><li>On a small phone the panel for a picked part can scroll a little.</li></ul>']
  ];
}
function viewAlpha() {
  var h = topBar() + '<header class="section"><h1>Alpha notes</h1><p class="lede">Thank you for testing an early build. Here is what to try and how to tell us how it went.</p></header>';
  h += '<section class="section">' + fitTopics('alpha', alTopics(), 'Alpha notes') + '</section>';
  h += '<section class="section"><div class="actions"><button class="btn" data-act="go" data-to="academy">Academy</button>' +
    '<button class="btn" data-act="go" data-to="playtest">Playtest report</button></div></section>';
  return h;
}
SCREENS.alpha = viewAlpha;
HOME_ROWS.push({ section: 'you', group: 'Settings', order: 5, html: function () {
  return rowButton('alpha', 'Alpha notes', 'What to try, how to send your report, and what changed.', AL_CHANGES[0][0]);
} });
ACT['al-ver'] = function (el) { app.alVer = (Number(app.alVer) || 0) + (el && el.getAttribute('data-d') === '-1' ? -1 : 1); render(); };
