/* signal-moves: the thinking moves (docs/design-trades.md, "Moves"). Every authored job names the move it teaches
   (job.move, set in its pack); the result screen shows that move's card: what the move is, when it works, the trap,
   and how many jobs the player has proved with it. The same move turns up in every trade, which is the point:
   a player who splits a car in half should recognize the move on a pipeline. */
var SIG_MOVES = {
  free: { name: 'Read what is free first', line: 'Before spending a test, read every lamp, gauge and sound you get for nothing, and the customer\'s words. They usually clear half the system.',
    works: 'Always. It is the first step of every real diagnosis.', trap: 'A free reading shows where the symptom is, not where the cause is.' },
  walk: { name: 'Walk the meter along the path', line: 'Measure point by point along the way the power or flow travels. The fault sits between the last good reading and the first bad one.',
    works: 'A single path with a level that drops somewhere along it.', trap: 'Start in the middle, not at one end, or a long path costs a test per part.' },
  split: { name: 'Split the problem in half', line: 'Test the middle of what is left. Whichever way it reads, about half the suspects are gone.',
    works: 'Long chains of parts in a row.', trap: 'It only works on one unbroken line. A branch or a shared feed can send you to the wrong half.' },
  compare: { name: 'Compare with a working one', line: 'When something identical is working, everything the two share is fine, and the working one shows what a good reading looks like.',
    works: 'Pairs and copies: left and right, two regions, two servers.', trap: 'The working one may have the same hidden flaw, just not showing yet.' },
  shape: { name: 'When the level is right, look at the pattern', line: 'A quick reading tells you only how much. Watching it over time shows the shape: steady, pulsing, noisy, dropping out.',
    works: 'Flickers, stutters, buzzing and intermittent faults where the average looks fine.', trap: 'Watching the pattern costs more. Use it where the quick reading has stopped telling you anything.' },
  ports: { name: 'Read the box before you open or swap it', line: 'Measure what goes into a closed box and what comes out. If the input is missing, the box is not the problem; if the output is good, the box is fine.',
    works: 'Any sealed module, board or department, and every time someone wants to replace the expensive part.', trap: 'A good output only clears the box for what that output carries.' },
  hidden: { name: 'Do not trust a reading after a regulator', line: 'A regulator, a booster or a leveler makes everything after it look normal. A good reading there says nothing about the feed before it.',
    works: 'Systems with something that evens out the supply.', trap: 'It is easy to clear a whole branch by mistake because one display looks fine.' },
  neighbor: { name: 'On a shared feed, the one that looks bad may be fine', line: 'When something drags a shared line down, every neighbor on that line suffers, and the one that complains first is often healthy.',
    works: 'Shared power rails, shared queues, shared people.', trap: 'Replacing the part that complained first fixes nothing.' },
  flip: { name: 'Change one thing and watch what follows', line: 'Flip a switch, open a valve, turn something off. What changes, and what does not, tells you which branch the trouble is on.',
    works: 'Systems with branches you can turn on and off.', trap: 'Change only one thing at a time, and put it back.' },
  upstream: { name: 'When the new part dies too, look at what feeds it', line: 'If a replacement fails the same way as the old one, the part was never the trouble. Something that feeds it is killing it.',
    works: 'Repeat failures: blown bulbs, burnt fuses, dead modules.', trap: 'The part that failed really is dead, so replacing it feels right every time.' },
  twoneeds: { name: 'A part that needs two things: find which is missing', line: 'Some parts work only when two things arrive together: power and a command, air and flame, a request and an approval. Check both inputs.',
    works: 'Relays, interlocks, sign-offs.', trap: 'The part in the middle is rarely the problem; one of its inputs usually is.' },
  every: { name: 'Test every function before you sign', line: 'An inspection is not done until each thing has been switched on and seen to work. A fault in something switched off shows nothing at all.',
    works: 'Pre-purchase checks, preflights, handovers, sign-offs.', trap: 'Signing off because nothing looks wrong. Nothing looks wrong when it is switched off.' },
  guess: { name: 'The customer\'s guess is a lead, not a fact', line: 'Listen to what the customer thinks, then test it like any other idea.',
    works: 'Every job where someone already has a theory.', trap: 'A confident guess, or another shop\'s quote, is not evidence.' },
  inputs: { name: 'Set the inputs up to make it show', line: 'A part that combines several inputs can hide a fault while they sit one way. Change one input at a time and see whether the output notices.',
    works: 'Interlocks, two-way lights, backups and anything where several signals decide one result.', trap: 'A machine that runs with every condition set has proven nothing about any one of them.' }
};
function sigMoveOf(src) {
  var f = src && src.kind === 'job' ? sigFindJob(src.set, src.id) : null, m = f && f.job && f.job.move;
  return typeof m === 'string' && Object.prototype.hasOwnProperty.call(SIG_MOVES, m) ? m : '';
}
// How many authored jobs the player has proved that teach move m.
function sigMoveCount(m) {
  var d = sigData(), n = 0;
  sigSets().forEach(function (s) { (s.jobs || []).forEach(function (j) { var r = sigGet(d.jobs, j.id); if (j.move === m && r && (r.verdict === 'proven' || r.verdict === 'cleared')) n++; }); });
  return n;
}
function sigMoveHTML(g) {
  var m = sigMoveOf(g.src);
  if (!m) return '';
  var M = SIG_MOVES[m], n = sigMoveCount(m), f = sigFindJob(g.src.set, g.src.id), herring = f && f.job && typeof f.job.herring === 'string' ? f.job.herring.replace(/[.\s]+$/, '') : '';
  // A part's name stands as it is; words from the customer's own sentence (the grammar jobs) are quoted.
  if (herring && !(g.rig.parts || []).some(function (p) { return p && p.n === herring; })) herring = '"' + herring + '"';
  return '<section class="sig-move" aria-label="The move"><p class="eyebrow">The move this job teaches</p><h3>' + esc(M.name) + '</h3><p>' + esc(M.line) + '</p>' +
    '<dl class="sig-kv"><div><dt>When it works</dt><dd>' + esc(M.works) + '</dd></div><div><dt>The trap</dt><dd>' + esc(M.trap) + '</dd></div></dl>' +
    (herring ? '<p class="muted">Also here: ' + esc(SIG_MOVES.guess.name.toLowerCase()) + '. The customer pointed at ' + esc(herring) + '.</p>' : '') +
    '<p class="sig-move-count">' + (n ? 'You have proven ' + plural(n, 'job', 'jobs') + ' with this move.' : 'No jobs yet. Each job you prove with this move is counted here.') + '</p></section>';
}
