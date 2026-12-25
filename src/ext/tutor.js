/* tutor: the Academy on the signal engine, its guide, and Learn's reference shelf.
     #academy        the path: fourteen lessons (set 'academy', src/sigpacks/0-academy.js) as tiles, with progress
     #guide          Field notes: the note of every lesson done, a strip of numbers and one note on view
     #rules          How it works, for service jobs: readings, covers, naming the fault, the manual, the bill, play
     #jobs-academy and #jobs-basics open #academy too (old links, and where a lesson's Leave goes).
   The guide: the first time a lesson is played (it has no result yet), a card in the tray points at what to tap
   next and says why in one line. It follows the lesson's own `guide` steps, then steps back. It never points at a
   fix and never says what is wrong. It closes by its x or Escape, never by a click outside (it is
   what tells the player to tap elsewhere), and stays closed for that lesson. It is drawn onto the play screen through AFTER_RENDER, so src/ext/signal.js is not touched.
   Old ids: six lessons were Bench basics jobs; a lesson's `alias` (b-meter and so on) still counts as its result,
   acadMigrate() copies an old result under the new id once, and sigFindJob('basics', 'b-meter') finds the lesson.
   Saved: save.x.academy = { off: { L01: 1 } } (guides closed), read defensively. Results live in save.x.signal. */
var ACAD_SET = 'academy';
function acadJobs() {
  var out = [];
  sigSets().forEach(function (s) { if (s.id === ACAD_SET) out = (s.jobs || []).slice(); });
  return out;
}
function acadJob(id) { var out = null; acadJobs().forEach(function (j) { if (j.id === id || (j.alias && j.alias === id)) out = j; }); return out; }
function acadIndex(id) { var js = acadJobs(), i; for (i = 0; i < js.length; i++) if (js[i].id === id) return i; return -1; }
// The lesson's best result, under its own id or its old Bench basics id.
function acadRec(j, d) {
  d = d || sigData();
  var a = sigGet(d.jobs, j.id), b = j.alias ? sigGet(d.jobs, j.alias) : null;
  if (!a) return b;
  if (!b) return a;
  return (b.stars > a.stars || (b.stars === a.stars && b.total < a.total)) ? b : a;
}
// A lesson is passed by finding the fault (a hunch counts) or signing a sound unit off: a wrong diagnosis, a false
// alarm or a comeback earns stars elsewhere but does not finish a lesson or unlock its field note.
var ACAD_PASS = { proven: 1, hunch: 1, cleared: 1, 'cleared-hunch': 1 };
function acadPassed(r) { return !!r && r.stars > 0 && ACAD_PASS[r.verdict] === 1; }
function acadDone(j, d) { return acadPassed(acadRec(j, d)); }
function acadProgress() {
  var d = sigData(), n = 0, stars = 0, js = acadJobs();
  js.forEach(function (j) { var r = acadRec(j, d); if (acadPassed(r)) { n++; stars += r.stars; } });
  return { done: n, of: js.length, stars: stars };
}
// cmp: how many readings the guide has walked the player through checking in the manual (it stops after ACAD_CMP_FADE).
// ex: how many "So what was it?" questions the player has answered with the guide beside it (it stops after ACAD_EX_FADE).
function acadData() {
  var x = save.x.academy, out = { off: {}, cmp: 0, ex: 0 };
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  if (x.off && typeof x.off === 'object' && !Array.isArray(x.off)) Object.keys(x.off).forEach(function (k) { if (/^L\d\d$/.test(k) && x.off[k]) out.off[k] = 1; });
  var c = Number(x.cmp), e = Number(x.ex);
  if (c > 0 && c < 1000) out.cmp = Math.floor(c);
  if (e > 0 && e < 1000) out.ex = Math.floor(e);
  return out;
}
// Copy a result saved under an old id to the lesson's id, once, so set medals and lists see it.
var acadMigrated = false;
function acadMigrate() {
  if (acadMigrated) return;
  acadMigrated = true;
  try {
    var d = sigData(), moved = false;
    acadJobs().forEach(function (j) {
      if (!j.alias) return;
      var old = sigGet(d.jobs, j.alias), cur = sigGet(d.jobs, j.id);
      if (old && (!cur || old.stars > cur.stars)) { d.jobs[j.id] = old; moved = true; }
    });
    if (moved) { save.x.signal = d; persist(); }
  } catch (e) { /* an odd save never stops the page */ }
}
// Old links to a Bench basics job find the lesson it became.
var acadFind0 = sigFindJob;
sigFindJob = function (setId, jobId) {
  var f = acadFind0(setId, jobId);
  if (f || setId !== 'basics') return f;
  var j = acadJob(jobId);
  return j ? acadFind0(ACAD_SET, j.id) : null;
};
// A lesson that teaches Call your shot turns it on for that play.
function acadAfterStart() {
  var g = app.sig, j = g && g.src && g.src.set === ACAD_SET ? acadJob(g.src.id) : null;
  if (j && j.call && !g.call) { g.call = true; render(); }
}
['sig-job', 'sig-again'].forEach(function (n) {
  var f = ACT[n];
  if (typeof f !== 'function') return;
  ACT[n] = function (el) { var r = f(el); acadAfterStart(); return r; };
});
// Leaving a lesson returns to the Academy itself: sig-leave goes to jobs-academy, which is the Academy screen.
function acadStart(i) {
  var j = acadJobs()[i];
  if (j) ACT['sig-job']({ getAttribute: function (k) { return k === 'data-set' ? ACAD_SET : k === 'data-id' ? j.id : null; } });
}
ACT['acad-lesson'] = function (el) { var i = Number(el && el.getAttribute('data-i')); if (i >= 0 && i === Math.floor(i)) acadStart(i); };
ACT['acad-next'] = function () {
  var g = app.sig, i = g && g.src ? acadIndex(g.src.id) : -1, js = acadJobs();
  if (i >= 0 && i + 1 < js.length) acadStart(i + 1); else go('academy');
};
// The first lesson not done yet, or -1.
function acadNext() { var d = sigData(), js = acadJobs(), i; for (i = 0; i < js.length; i++) if (!acadDone(js[i], d)) return i; return -1; }

/* ---------- #academy ---------- */
function viewAcad() {
  acadMigrate();
  var js = acadJobs(), pr = acadProgress(), d = sigData(), nx = acadNext();
  var h = topBar() + '<header class="section fit-head"><div class="fit-head-row"><h1>Academy</h1><span class="chip">' + pr.done + '/' + pr.of + ' done · ' + pr.stars + ' ★</span></div>' +
    '<p class="lede fit-lede">' + countWord(js.length) + ' short jobs on the bench, one idea each. The first time through, a guide points at what to tap. Each lesson you finish adds a field note.</p></header>' +
    '<div class="fit-tiles academy-tiles acad-tiles">';
  js.forEach(function (j, i) {
    var r = acadRec(j, d);
    h += fitTile('acad-lesson', ' data-i="' + i + '"' + (i === nx ? ' aria-current="step"' : ''), pad2(i + 1), esc(j.idea || j.rig.title),
      r && r.stars > 0 ? '<span class="stars">' + starStr(r.stars) + '</span>' : esc(j.rig.title), acadPassed(r) ? 'Field note: ' + j.note.h : j.rig.story);
  });
  h += '</div><p class="muted acad-foot"><button class="link" data-act="go" data-to="guide">Field notes</button> · <button class="link" data-act="go" data-to="rules">How it works</button></p>';
  return h;
}
SCREENS.academy = viewAcad;
SCREENS['jobs-academy'] = viewAcad;
SCREENS['jobs-basics'] = viewAcad;

/* ---------- #guide: Field notes ---------- */
function viewNotes() {
  acadMigrate();
  var js = acadJobs(), d = sigData(), keys = js.map(function (j, i) { return 'n' + i; }), last = 'n0', got = 0;
  js.forEach(function (j, i) { if (acadDone(j, d)) { last = 'n' + i; got++; } });
  var cur = fitCur('notes', keys, last);
  var h = topBar() + '<header class="section fit-head"><div class="fit-head-row"><h1>Field notes</h1><span class="chip">' + got + '/' + js.length + ' notes</span></div>' +
    '<p class="lede fit-lede">Each Academy lesson you finish adds its idea here, stated plainly. They hold for a car, a boiler or a bank transfer.</p></header>';
  h += '<div class="guide-strip" role="group" aria-label="Notes">' + js.map(function (j, i) {
    var ok = acadDone(j, d);
    return '<button class="guide-num' + (ok ? '' : ' locked') + '" data-act="fit-tab" data-view="notes" data-tab="n' + i + '" aria-controls="fp-notes-n' + i + '" aria-pressed="' + ('n' + i === cur ? 'true' : 'false') + '" aria-label="Note ' + (i + 1) + (ok ? '' : ', locked') + '">' + pad2(i + 1) + '</button>';
  }).join('') + '</div><div class="section"><div class="list">';
  js.forEach(function (j, i) {
    h += fitPanel('notes', 'n' + i, acadDone(j, d) ? '<div class="guide-note"><p class="eyebrow">Note ' + pad2(i + 1) + ' · ' + esc(j.idea) + '</p><h3>' + esc(j.note.h) + '</h3><p>' + esc(j.note.b) + '</p></div>'
      : '<div class="guide-note locked"><p class="eyebrow">Note ' + pad2(i + 1) + ' · ' + esc(j.idea) + '</p><p>Finish lesson ' + (i + 1) + ', ' + esc(j.rig.title) + ', to add this note.</p><div class="actions"><button class="btn small" data-act="acad-lesson" data-i="' + i + '">Play lesson ' + (i + 1) + '</button></div></div>', cur);
  });
  return h + '</div></div>';
}
SCREENS.guide = viewNotes;

/* ---------- #rules: How it works ---------- */
function viewHow() {
  var tabs = [['rules', 'The rules'], ['play', 'Ways to play']];
  var cur = fitCur('how', tabs.map(function (t) { return t[0]; }));
  var h = topBar() + '<header class="section fit-head"><h1>How it works</h1><p class="lede fit-lede">Every job is a small system with something wrong in it, or, on an inspection, perhaps nothing. You are not asked to guess. You are asked to know, and to say what is wrong.</p></header>';
  h += fitTabs('how', tabs, cur, 'How it works');
  var R = {};
  R.read = '<section class="section"><h2>Levels and patterns</h2><ol class="rules">' +
    '<li><span>A signal has a level (none, low, normal or high) and a pattern: steady, regular pulses, soft pulses, ripple, dropouts or slow pulses. Each kind of system names them in its own words.</span></li>' +
    '<li><span>Lamps, motors and gauges are free to look at. They show roughly what they are getting: dark, dim, bright or very bright, and steady or flickering (each kind of system has its own words). Read every one before you spend a test.</span></li>' +
    '<li><span>The meter reads the level at one point for one test. The scope reads the level and the pattern for two. A sealed part cannot be measured, and a buried one costs more.</span></li>' +
    '<li><span>A switch can be flipped for one test. Every reading you have taken is read again after a flip.</span></li></ol></section>';
  R.covers = '<section class="section"><h2>Modules and covers</h2><ol class="rules">' +
    '<li><span>Parts can sit inside a closed module. With the cover on, you can measure only its ports: the points where a signal leaves the box.</span></li>' +
    '<li><span>Opening a cover costs one test and lets you measure and fix the parts inside. Boxes can sit inside boxes.</span></li>' +
    '<li><span>Swapping a whole module fixes anything inside it, but it counts as four tests (fewer for a module nested inside another), costs the most on the bill, and never tells you which part it was.</span></li></ol></section>';
  R.fix = '<section class="section"><h2>Naming the fault</h2><ol class="rules">' +
    '<li><span>To fix a part you also say what is wrong with it: it gives nothing, it runs low, it is noisy, it drops out, it pulls its feed down, and so on.</span></li>' +
    '<li><span>A wrong part costs one of your three spares, and three tests or its place on the bill. Three wrong fixes and the job is over.</span></li></ol>' +
    '<h3>Verdicts</h3><ul class="acad-verdicts">' +
    [['proven', 'no other explanation still fit your readings.'], ['hunch', 'right, but others still fit. You guessed well.'], ['misdiagnosed', 'the right part, named with the wrong fault.'],
      ['repaired', 'a module swap fixed it; you never found the part.'], ['comeback', 'the new part works for now. If it was a victim, the customer comes back.'],
      ['cleared', 'an inspection proven sound.'], ['cleared-hunch', 'signed off before everything was ruled out.'], ['missed', 'signed off with a fault still in it. The worst result.'], ['false-alarm', 'a fix on a unit that had nothing wrong.'],
      ['failed', 'three wrong fixes.']].map(function (v) { return '<li><b>' + esc(SIG_VERDICT[v[0]]) + '</b>: ' + v[1] + '</li>'; }).join('') + '</ul></section>';
  R.think = '<section class="section"><h2>Thinking it through</h2><ol class="rules">' +
    '<li><span>What stands out to the eye or the nose you notice for free. Listening and feeling each cost a test.</span></li>' +
    '<li><span>Suspects lists the parts that could explain what you saw. To cross one off, pick the step that rules it out.</span></li>' +
    '<li><span>After a fix the customer asks: So what was it? Pick the answer that explains how the part you fixed caused the trouble. On a job proven at or under par, the right answer earns your third star.</span></li>' +
    '<li><span>Written jobs have a grade from 1 to 5. Skills grow with every job, in any shop. In Grammar the sentence is the board: each word group is a part.</span></li></ol></section>';
  R.manual = '<section class="section"><h2>The manual</h2><ol class="rules">' +
    '<li><span>Nothing on the bench says what a reading ought to be. The manual does: how the system works, a line for every part, and a test point table with the reading a working system gives at each point.</span></li>' +
    '<li><span>Comparing what you read with the table is the job. Coach, if you turn it on, dims what your readings have cleared.</span></li>' +
    '<li><span>Call your shot: before each reading, say what you expect. Prove a job at or under par with every call right for a fourth mark.</span></li></ol></section>';
  R.bill = '<section class="section"><h2>Par and the bill</h2><ol class="rules">' +
    '<li><span>Par is the number of tests that is always enough to be sure, whatever the readings turn out to be. Your total is your tests, plus three for each wrong fix, plus the cost of any swap, comeback or missed fault. Shop jobs are scored by the bill instead, against a fair bill.</span></li>' +
    '<li><span>The bill counts labor minutes and parts. A part you fit is charged, right or wrong. The par bill is the cheapest that still guarantees proof.</span></li>' +
    '<li><span>Comebacks: a new part where the trouble shows can die the same way. Then the customer comes back, and you look for the part before it that is killing it.</span></li>' +
    '<li><span>Inspections: sometimes nothing is wrong. Check enough to be sure, then sign it off, before the time runs out.</span></li></ol></section>';
  R.play = fitTopics('how-play', [['Academy', 'Fourteen short lessons, one idea each, with a guide the first time and a field note at the end.'],
      ['Today’s job', 'One service job a day, the same for everyone, on Play. Every shop has a daily of its own too.'],
      ['Shops', 'Pick your shop on Play: ' + countWord(SHELL_SHOPS.length).toLowerCase() + ' of them, from Automotive and Home plumbing to Clinical diagnosis and Grammar. Every shop holds sets of written jobs, easy to hard. A set marks the job you are up to, and Next job on a result goes straight on.'],
      ['Random jobs', 'A made-up system at the level you pick, Easy, Medium or Hard, new every time.'],
      ['Community', 'What players make. Play: boards other players built, by shop, rating and length, and series of them played in a row. Build: a job of your own; put parts on a board, break one, and the game checks it is fair, or remix a job you solved. Share it with players, or copy it as a code. Every shop page has the boards players made for it.'],
      ['Rated and Sprint', 'Under More ways to play: jobs matched to your rating, and Sprint, where the readings are taken and you tap the part that failed, against the clock.'],
      ['Deep systems', 'A whole machine, such as a car, a PC or a furnace, as boards inside boards. Read the ports of a unit, then look inside where they point.'],
      ['At a keyboard', 'Arrow keys move between parts. M measures, S scopes, F flips, O opens a cover, X fixes, H asks for a hint, I looks inside a unit, U goes up, Escape closes what is open, and on the shop pages it steps back up, from a set to its shop to All shops. During a call, 1 to 4 pick a level and 0 means no idea. After a fix, 1 to 4 pick the explanation, and on the result N opens the next job of the set.']
    ].map(function (w, i) { return ['w' + i, w[0], '<p>' + w[1] + '</p>']; }), 'Ways to play');
  // The rules as cards: each section's heading is its title, and Verdicts gets a card of its own.
  var rules = [];
  ['read', 'covers', 'fix', 'think', 'manual', 'bill'].forEach(function (k) {
    var parts = R[k].replace(/^<section class="section">|<\/section>$/g, '').split('<h3>Verdicts</h3>');
    var m = /^<h2>([^<]*)<\/h2>([\s\S]*)$/.exec(parts[0]);
    if (m) rules.push([k, m[1], m[2]]);
    if (parts[1]) rules.push([k + '-v', 'Verdicts', parts[1]]);
  });
  h += fitPanel('how', 'rules', fitTopics('how-rules', rules, 'The rules'), cur) + fitPanel('how', 'play', R.play, cur);
  h += '<div class="actions fit-foot"><button class="btn tool" data-act="go" data-to="academy">Open the Academy</button><button class="btn" data-act="go" data-to="learn">Learn</button></div>';
  return h;
}
SCREENS.rules = viewHow;

/* ---------- cards on Learn (its lesson path is in src/ext/play.js) ---------- */
HOME_ROWS.push({ section: 'learn', group: 'Reference', order: 10, html: function () {
  var p = acadProgress();
  return rowButton('guide', 'Field notes', 'The idea of each lesson you finish.', p.done + '/' + p.of + ' notes');
} });
HOME_ROWS.push({ section: 'learn', group: 'Reference', order: 30, html: function () { return rowButton('rules', 'How it works', 'All the rules in one place.', '2 min'); } });

// Lessons before the one that teaches naming a fault (its idea is Name the fault): a fix there names only the part.
function acadNoNaming(g) {
  if (!g || !g.src || g.src.kind !== 'job' || g.src.set !== ACAD_SET) return false;
  var js = acadJobs(), aj = acadJob(g.src.id), at = aj ? acadIndex(aj.id) : -1, k = -1;
  js.forEach(function (j, i) { if (k < 0 && j.move && j.idea === 'Name the fault') k = i; });
  return at >= 0 && k >= 0 && at < k;
}
/* ---------- the guide on the play screen ---------- */
function acadGuideJob(g) {
  if (!g || !g.src || g.src.kind !== 'job' || g.src.set !== ACAD_SET) return null;
  var j = acadJob(g.src.id);
  if (!j || !Array.isArray(j.guide) || !j.guide.length) return null;
  if (g.acadFirst === undefined) g.acadFirst = !acadDone(j) && !acadData().off[j.id];
  return g.acadFirst && !g.acadClosed ? j : null;
}
// What the guide says and points at now: { text, s (a board target or ''), act (a button's data-act or '') }, or null.
function acadGuideStep(g, j) {
  var G = g.G, P = g.rig.parts, M = g.rig.modules || [];
  if (G.solved || G.failed || g.fixing || g.swapArm >= 0 || g.endArm) return null;
  if (g.calling) return { text: 'Make your call first. The reading comes right after it.', s: '', act: '' };
  g.acadSeen = g.acadSeen || {};
  function name(s) { var m = /^([pm])(\d+)$/.exec(s), i = m ? Number(m[2]) : -1; return m ? esc(m[1] === 'p' ? (P[i] ? P[i].n : '') : (M[i] ? M[i].name : '')) : ''; }
  // A free look just read says what it showed, then at once what to do next: no one has to close a panel to find
  // the next step.
  // The steps: the lesson's own, then (while the player is still learning it) checking a reading in the manual, then
  // how a job ends.
  var cmpOn = acadCmpOn(g), n = j.guide.length + (cmpOn ? 2 : 1), said = '', out = acadGuideWalk(g, j, name, function (t) { said = t; });
  // After a look the next step is only where to tap: its reason comes when that part is open.
  if (out) {
    out.n = n;
    if (said) out.text = said + '<span class="acad-next">Next: ' + (out.s ? 'tap <b>' + name(out.s) + '</b>.' : out.text) + '</span>';
    return out;
  }
  // A reading not checked yet: the guide takes the player to the manual's test point table, where the healthy
  // reading lives. The bench never says it; the guide only shows where to look.
  var rd = cmpOn ? acadUnchecked(g) : null;
  if (rd) return { k: n - 1, n: n, s: '', act: 'sig-manual', cmp: rd, text: (said ? said + '<span class="acad-next">Next: </span>' : '') +
    'Now check that reading. <b>' + name('p' + rd.p) + '</b> gave <b>' + sigWords(rd.k, rd.val, g.rig.skin, P[rd.p]) + '</b>. Is that right? Open the <b>Manual</b>: its test point table says what a working system reads there.' };
  // The lesson's own steps are done: the guide stays to say how a job ends, never which part. An inspection ends
  // with a sign-off.
  return { k: n, n: n, s: '', act: '', text: (said ? said + '<span class="acad-next">Next: </span>' : '') + (G.C.inspect ? 'When you have seen every function work, <b>' + esc(KS.signoffWord(g.rig.skin) || 'Sign it off') + '</b>. Found what is wrong? Fix that part.'
    : acadEndText(g)) };
}
// How a job ends, reasoned from the latest reading: what it leaves in doubt and what to do about it. It never names
// the part that failed; it says how to tell.
function acadEndText(g) {
  var P = g.rig.parts, S = g.G.steps, rd = null, i;
  for (i = S.length - 1; i >= 0 && !rd; i--) if ((S[i].k === 'meter' || S[i].k === 'scope') && S[i].p !== undefined) rd = acadNow(g, S[i]);
  var tail = 'When you are sure which part failed, tap it and press <b>Fix this part</b>.';
  var rule = 'The part that failed is where right turns to wrong: what goes in is right, what comes out is not. ';
  if (!rd) return rule + tail + ' Not sure? Test a part first.';
  var nm = '<b>' + esc(P[rd.p].n) + '</b>', src = P[rd.p].t === 'supply' || P[rd.p].t === 'clock', sus = acadSuspects(g);
  // One part left: the readings have proved it. The guide says so without naming it: finding it is the player's.
  if (sus.length === 1) return 'Your readings now leave only one part that could explain everything: the one that gets the right thing in and gives the wrong thing out. ' + tail;
  var doubt = sus.length ? ' Still in doubt: ' + sigAnd(sus.map(function (i) { return '<b>' + esc(P[i].n) + '</b>'; })) + '.' : '';
  // The engine's count decides what a reading leaves open, not the wiring alone: a part can hide trouble before it
  // (a right reading that clears nothing upstream), and from Bad neighbors on a part can pull its line down (a wrong
  // reading whose cause is neither at the point nor before it).
  var up = acadUp(g, rd.p), before = sus.filter(function (k) { return up[k] === 1; });
  var spill = acadSpillTaught(g) && sus.some(function (k) { return k !== rd.p && up[k] !== 1; });
  if (rd.val === rd.exp) {
    if (before.length) return nm + ' reads right. That does not clear every part before it.' + doubt + ' Test one of them. ' + tail;
    // The part itself is still in doubt (a meter reads the level alone): the trouble is not known to be after it.
    if (sus.indexOf(rd.p) >= 0) return nm + ' reads right. That does not clear it: some trouble does not show in this reading.' + doubt + ' ' + tail;
    return nm + ' reads right, so the trouble is after it.' + doubt + ' Test the one in the middle: one reading clears half of them. ' + tail;
  }
  if (src) return spill ? nm + ' reads wrong, and nothing comes before it, so the trouble is at it or in a part that pulls its line down.' + doubt + ' Test the others to tell which. ' + tail
    : nm + ' reads wrong, and nothing comes before it, so nothing else can be making it wrong. ' + tail;
  if (spill) return nm + ' reads wrong, so the trouble is at it, before it, or in a part that pulls its line down.' + doubt + ' Test the others to tell which. ' + tail;
  var feed = acadFeedNames(g, rd.p);
  return nm + ' reads wrong, so the trouble is at it or before it.' + doubt + (feed ? ' Test what feeds it, ' + feed + ': if that reads right, ' + nm + ' is where right turns to wrong.' : '') + ' ' + tail;
}
// The parts that could still explain every reading, by the engine's own count.
function acadSuspects(g) { try { return KS.suspectParts(g.G.C, g.G.H) || []; } catch (e) { return []; } }
// Every part before part i, following the wires back: { index: 1 }.
function acadUp(g, i) {
  var P = g.rig.parts, seen = {}, q = [i], n = 0;
  while (q.length && n++ < 500) {
    var k = q.pop(), ins = P[k] && Array.isArray(P[k].i) ? P[k].i : [];
    ins.forEach(function (x) { if (P[x] && seen[x] !== 1) { seen[x] = 1; q.push(x); } });
  }
  return seen;
}
// The names of the parts that feed part i, as bold text ('' when there are none).
function acadFeedNames(g, i) {
  var P = g.rig.parts, ins = Array.isArray(P[i].i) ? P[i].i : [], out = [];
  ins.forEach(function (k) { if (P[k]) out.push('<b>' + esc(P[k].n) + '</b>'); });
  return sigAnd(out);
}
/* ---------- checking a reading in the manual, held by the hand ---------- */
// The guide walks a new player through checking a reading in the test point table ACAD_CMP_FADE times, across
// lessons; after that the player is trusted to do it alone, and the guide only says how a job ends.
var ACAD_CMP_FADE = 3;
// Decided once per play, so a lesson that crosses the count keeps its guide to the end.
function acadCmpOn(g) { if (g.acadCmpOn === undefined) g.acadCmpOn = acadData().cmp < ACAD_CMP_FADE; return g.acadCmpOn; }
// A reading seen in the table counts as checked, for this play and toward the fade.
function acadCmpSeen(g, p) {
  g.acadCmp = g.acadCmp || {};
  if (g.acadCmp[p]) return;
  g.acadCmp[p] = 1;
  var x = acadData(); x.cmp++; save.x.academy = x; persist();
}
// From the lesson Bad neighbors on, a part further along can pull a reading down, and the guide says so.
function acadSpillTaught(g) { var js = acadJobs(), at = stAcadIdx(g), k = -1; js.forEach(function (j, i) { if (j.idea === 'Bad neighbors') k = i; }); return k >= 0 && at >= k; }
// The latest meter or scope reading on a part the player has not yet looked up in the manual during this play.
function acadUnchecked(g) {
  var S = g.G.steps, i;
  g.acadCmp = g.acadCmp || {};
  for (i = S.length - 1; i >= 0; i--) {
    var s = S[i];
    if ((s.k === 'meter' || s.k === 'scope') && s.p !== undefined) return g.acadCmp[s.p] ? null : acadNow(g, s);
    if (s.k === 'fix' || s.k === 'swap') return null;
  }
  return null;
}
// A reading step as it stands now. A step keeps what the point read when it was taken; after a switch is flipped the
// bench reads the point again and the manual's table is drawn for the new setting, so the guide quotes those values,
// not the old ones. The step itself is never changed: a copy is returned when the values moved.
function acadNow(g, s) {
  try {
    var G = g.G, C = G.C, R = KS.readings(G), L = s.k === 'scope' ? R.scope : R.meter, e = C.healthy[G.cfg * C.n + s.p], i;
    for (i = 0; i < L.length; i++) if (L[i].p === s.p) {
      var val = s.k === 'scope' ? L[i].code : L[i].level, exp = s.k === 'scope' ? e : KS.lvl(e);
      if (typeof val !== 'number' || typeof exp !== 'number' || (val === s.val && exp === s.exp)) return s;
      return { k: s.k, p: s.p, val: val, exp: exp };
    }
  } catch (err) { /* the step as taken */ }
  return s;
}
// Opening the manual from the guide opens it on the test point table, at the page that holds the reading's row.
(function () {
  var f = ACT['sig-manual'];
  if (typeof f !== 'function') return;
  ACT['sig-manual'] = function (el) {
    var g = app.sig, j = acadGuideJob(g), rd = j && !g.manual && acadCmpOn(g) ? acadUnchecked(g) : null;
    var r = f(el);
    if (rd && g.manual) {
      var S = sigManState(g), pts = KS.expected(g.G.C).points, at = pts.indexOf(rd.p), NR = sigManRows();
      S.tab = 'tp';
      if (at >= 0) S.tp = Math.floor(at / NR);
      render();
    }
    return r;
  };
})();
// In the manual: the reading's row lit, and the guide beside it saying what to compare. Seeing it counts as checked.
function acadCmpCard(g, rd) {
  var P = g.rig.parts, sk = g.rig.skin, nm = esc(P[rd.p].n), same = rd.val === rd.exp;
  var S = sigManState(g);
  // A right reading clears the part only where the engine's count says so: a meter reads the level alone, and a part
  // can hide trouble before it. Then the card says the reading is right and no more, as the bench guide does.
  var sus = acadSuspects(g), up = acadUp(g, rd.p), open = sus.some(function (k) { return k === rd.p || up[k] === 1; });
  if (S.tab !== 'tp') return '<div class="acad-guide acad-inman" role="note" aria-label="Guide"><div class="acad-guide-head"><p class="eyebrow">Guide</p></div><p class="acad-guide-text">Tap <b>Test points</b> and find the row for <b>' + nm + '</b>.</p></div>';
  return '<div class="acad-guide acad-inman" role="note" aria-label="Guide"><div class="acad-guide-head"><p class="eyebrow">Guide · check it</p></div><p class="acad-guide-text">' +
    'The lit row is what a working <b>' + nm + '</b> reads: <b>' + sigWords(rd.k, rd.exp, sk, P[rd.p]) + '</b>. You read <b>' + sigWords(rd.k, rd.val, sk, P[rd.p]) + '</b>. ' +
    (same ? (open ? 'They match: the reading at ' + nm + ' is right. That does not clear every part up to here: some trouble does not show in this reading.'
        : 'They match: ' + nm + ' is working, so look further along.')
      : 'They differ: the trouble is at ' + nm + (P[rd.p].t === 'supply' || P[rd.p].t === 'clock' ? ', where it all starts: nothing comes before it' : ' or before it') + (acadSpillTaught(g) ? ', or a part after it is pulling it down' : '') + '.') +
    '<span class="acad-next">Then close the manual.</span></p></div>';
}
function acadGuideWalk(g, j, name, say) {
  var G = g.G;
  for (var k = 0; k < j.guide.length; k++) {
    var st = j.guide[k];
    if (st.k === 'look') {
      if (g.sel === st.s) { g.acadSeen[st.s] = 1; say(esc(st.why)); continue; }
      // A player who has already spent a test went their own way: do not keep pointing at a free look they skipped.
      if (g.acadSeen[st.s] || G.steps.length) continue;
      return { k: k + 1, text: 'Tap <b>' + name(st.s) + '</b> and read it. It costs nothing.', s: st.s, act: '' };
    }
    var done = G.steps.some(function (x) { return x.k === st.k && (st.k === 'open' ? 'm' + x.m === st.s : 'p' + x.p === st.s); });
    if (done) continue;
    if (g.sel === st.s) return { k: k + 1, text: st.go ? esc(st.why) + ' <b>' + esc(st.go) + '</b>' : esc(st.why), s: '', act: 'sig-' + st.k };
    return { k: k + 1, text: 'Tap <b>' + name(st.s) + '</b>. ' + esc(st.why), s: st.s, act: '' };
  }
  return null;
}
ACT['acad-guide-x'] = function (el) {
  var g = app.sig;
  if (el === null) sigDismissed = true;            // an Escape: the play screen's keys must not act on it too
  if (!g || g.acadClosed) return;
  g.acadClosed = true;
  var j = g.src ? acadJob(g.src.id) : null;
  if (j) { var x = acadData(); x.off[j.id] = 1; save.x.academy = x; persist(); }
  render();
};
ACT['acad-guide-on'] = function () {
  var g = app.sig, j = g && g.src && g.src.set === ACAD_SET ? acadJob(g.src.id) : null;
  if (!j || !g.G || g.G.solved || g.G.failed) return;
  g.acadClosed = false; g.acadFirst = true;
  var x = acadData(); delete x.off[j.id]; save.x.academy = x; persist();
  render();
};
// A lesson not passed yet whose guide was closed keeps a Guide button on the bench bar, to bring it back.
function acadGuideBtn(h) {
  var g = app.sig, j = g && g.src && g.src.kind === 'job' && g.src.set === ACAD_SET ? acadJob(g.src.id) : null;
  if (!j || !Array.isArray(j.guide) || !j.guide.length || g.G.solved || g.G.failed || acadDone(j) || acadGuideJob(g)) return h;
  return h.replace('<div class="actions sig-bar">', '<div class="actions sig-bar"><button class="btn small acad-guide-btn" data-act="acad-guide-on">Guide</button>');
}
function acadCard(eyebrow, text, cls) {
  return '<div class="acad-guide ' + (cls || '') + '" role="note" aria-label="Guide"><div class="acad-guide-head"><p class="eyebrow">' + eyebrow + '</p></div><p class="acad-guide-text">' + text + '</p></div>';
}
// While a part is being fixed: what to weigh before saying yes, and (from Name the fault on) how to pick the fault.
function acadFixCard(g) {
  var sel = sigSel(g);
  if (!sel || sel.k !== 'p') return '';
  var P = g.rig.parts, sk = g.rig.skin, i = sel.i, nm = esc(P[i].n), got = [];
  g.G.steps.forEach(function (s) { if ((s.k === 'meter' || s.k === 'scope') && s.p === i) got.push(sigWords(s.k, acadNow(g, s).val, sk, P[i])); });
  var read = got.length ? 'You read <b>' + got[got.length - 1] + '</b> at ' + nm + '.' : 'You have not tested ' + nm + ' itself.';
  var feed = acadFeedNames(g, i), src = P[i].t === 'supply' || P[i].t === 'clock';
  // Whether what feeds it is cleared, by the engine's count of parts still in doubt: the player is told which, never
  // whether the part being fixed is the one.
  var sus = acadSuspects(g), ins = (Array.isArray(P[i].i) ? P[i].i : []).filter(function (k) { return P[k]; });
  var open = ins.filter(function (k) { return sus.indexOf(k) >= 0; });
  var inLine = src ? ' Nothing feeds it: it is where it all starts.'
    : !feed ? ''
    : !open.length ? ' What goes in comes from ' + feed + ', and your readings have already cleared ' + (ins.length > 1 ? 'them' : 'it') + '.'
    // One part left in doubt and it feeds this one: naming it would be the answer, so the card says only what feeds it.
    : sus.length < 2 ? ' What goes in comes from ' + feed + '.'
    : ' What goes in comes from ' + feed + ', and ' + sigAnd(open.map(function (k) { return '<b>' + esc(P[k].n) + '</b>'; })) + ' could still be the trouble: tap <b>Not yet</b> and test ' + (open.length > 1 ? 'them' : 'it') + ' first to be sure.';
  if (g.mode < 0) return acadCard('Guide · fix it', read + ' Pick the choice that would give that reading. Each one says what it does. If more than one would, what the part just before it reads tells them apart.', 'acad-fix');
  if (open.length && sus.length > 1) return acadCard('Guide · fix it', read + inLine, 'acad-fix');
  // From Bad neighbors on, a part that is neither this one nor before it can still explain the readings (it may be
  // pulling the line down). With more than one part in doubt the guide says which others, never which one it is.
  var up = acadUp(g, i), els = sus.length > 1 && acadSpillTaught(g) ? sus.filter(function (k) { return k !== i && up[k] !== 1 && P[k]; }) : [];
  if (els.length) return acadCard('Guide · fix it', read + inLine + ' But ' + sigAnd(els.map(function (k) { return '<b>' + esc(P[k].n) + '</b>'; })) + ' could still be the trouble: tap <b>Not yet</b> and test ' + (els.length > 1 ? 'them' : 'it') + ' first to be sure.', 'acad-fix');
  return acadCard('Guide · fix it', read + inLine + (src ? ' If what comes out is wrong, say yes.' : ' A part that gets the right thing in and gives the wrong thing out is the one that failed: if that is this one, say yes.') + ' Not sure? <b>Not yet</b> costs nothing.', 'acad-fix');
}
var ACAD_EX_FADE = 2;
AFTER_RENDER.push(function () {
  acadMigrate();                                   // once, on the first screen drawn
  if (app.screen !== 'sigplay') return;
  var g = app.sig, j = acadGuideJob(g);
  if (g && g.src && g.src.set === ACAD_SET && g.G) { var hb = $app.innerHTML, hb2 = acadGuideBtn(hb); if (hb2 !== hb) $app.innerHTML = hb2; }
  if (!j) return;
  if (!g.manual) g.acadCmpShow = null;
  // In the manual, checking a reading: its row lit and the guide beside it.
  if (g.manual && !g.drawer) {
    var rd = (acadCmpOn(g) && acadUnchecked(g)) || g.acadCmpShow;
    if (!rd) return;
    if (sigManState(g).tab === 'tp') { g.acadCmpShow = rd; acadCmpSeen(g, rd.p); }
    var hm = $app.innerHTML.replace(/(<section class="sig-manual-panel"><div class="tray-head">[\s\S]*?<\/div>)/, function (m) { return m + acadCmpCard(g, rd); })
      .replace('<tr data-tp="' + rd.p + '">', '<tr data-tp="' + rd.p + '" class="acad-row">');
    if (sigManState(g).tab !== 'tp') hm = hm.replace('data-act="man-tab" data-tab="tp"', 'data-act="man-tab" data-tab="tp" data-tour="1"');
    $app.innerHTML = hm;
    return;
  }
  // The first lesson's briefing is the complaint and the Start button, nothing else to read. The scene, and what the
  // three numbers at the top count, are on its other page.
  if (g.drawer === 'brief' && acadIndex(j.id) === 0 && !g.G.steps.length) {
    var paged = /data-act="brief-tab"/.test($app.innerHTML);
    if (paged && g.briefTab !== 'bench') { $app.innerHTML = $app.innerHTML.replace(/<p class="sig-scene">[\s\S]*?<\/p>/, ''); return; }
    $app.innerHTML = $app.innerHTML.replace('<div class="actions sig-brief-go">', '<p class="acad-why acad-hud-note">The numbers at the top of the bench count the <b>tests</b> you have paid for, how few to <b>aim for</b>, and <b>wrong fixes</b>: three end the job.</p>' + (paged && g.scene ? '<p class="sig-scene">' + esc(g.scene) + '</p>' : '') + '<div class="actions sig-brief-go">');
    return;
  }
  if (g.drawer || g.manual) return;
  // The fix sheet: the guide stays for the last step too.
  if (g.fixing && !g.G.solved) {
    var card = acadFixCard(g), hf = $app.innerHTML;
    if (card) {
      // Naming the fault: the guide comes first, above the choices, so a phone shows it before the list.
      if (hf.indexOf('<p class="muted sig-fix-pick">') >= 0) hf = hf.replace(/<p class="muted sig-fix-pick">[^<]*<\/p>/, '').replace('<div class="sig-modes', card + '<div class="sig-modes');
      else hf = hf.replace(/(<section class="fit-sheet[^"]*sig-fix-sheet[^"]*"[\s\S]*?)(<div class="confirm">)/, function (m, a, b) { return a + card + b; });
      $app.innerHTML = hf;
    }
    return;
  }
  // "So what was it?": what the question asks, for the first two the player answers.
  if (g.G.solved && typeof frAsking === 'function' && frAsking(g) && acadData().ex < ACAD_EX_FADE) {
    $app.innerHTML = $app.innerHTML.replace('<div class="fr-opts"', acadCard('Guide · one last question', 'It costs no tests. Start at the part you fixed and follow the wires to what the customer noticed. Pick the answer that fits what you read on the way.', 'acad-ex') + '<div class="fr-opts"');
    return;
  }
  var st = acadGuideStep(g, j);
  if (!st) return;
  var n = acadIndex(j.id) + 1, h = $app.innerHTML;
  var card = '<div class="acad-guide" data-dismissible="acad-guide-x" data-stays role="note" aria-label="Guide"><div class="acad-guide-head"><p class="eyebrow">' + (st.k ? 'Guide · step ' + st.k + ' of ' + st.n : 'Guide') + '</p>' + closeX('acad-guide-x') + '</div>' +
    '<p class="acad-guide-text">' + st.text + '</p></div>';
  // On phones the tray is a bottom sheet that stays hidden until a part is picked, so a guide inside it would never
  // show at the first step: there the guide floats above the bottom edge instead. On desktop it sits in the tray.
  var phone = false;
  try { phone = !!(window.matchMedia && window.matchMedia('(max-width: 899px)').matches); } catch (e) { phone = false; }
  var inTray = /<section class="tray live"/.test(h);
  // On a desk, a step that names a part is said beside that part (z-anchor places it), not in the side column: the
  // eye stays on the board. Without a window (the harness) it stays in the tray as before.
  var wide = false, at = String(st.s || '').replace(/[^a-z0-9]/gi, '');
  try { wide = !phone && (window.innerWidth || 0) >= 900; } catch (e) { wide = false; }
  var callAt = wide && !inTray && at && h.indexOf(' data-s="' + at + '"') >= 0;
  if (phone && !inTray) h += card.replace('class="acad-guide"', 'class="acad-guide acad-float"');
  else if (callAt) h = h.replace(/<div class="play sig-play([^"]*)"/, '<div class="play sig-play$1 acad-called"') + card.replace('class="acad-guide"', 'class="acad-guide acad-call" data-at="' + at + '"');
  else h = h.replace(/<section class="tray( live)?"([^>]*)>/, function (m) { return m + card; });
  if (st.s) h = h.replace(new RegExp('<g class="([^"]*)"( data-act="sig-sel" data-s="' + st.s + '")'), '<g class="$1 acad-target"$2');
  // The button the guide points at is the one bright thing in the tray: the others step back.
  if (st.act) h = h.replace('data-act="' + st.act + '"', 'data-act="' + st.act + '" data-tour="1"').replace('<section class="tray live"', '<section class="tray live acad-pointing"');
  // Checking a reading: the bench bar's Manual is the button to press, so the bar is where the light goes.
  if (st.cmp) h = h.replace('<div class="actions sig-bar">', '<div class="actions sig-bar acad-pointing">');
  // While the guide speaks, the bench's own how-to line would say the same thing twice.
  h = h.replace(/<div class="play sig-play([^"]*)"/, '<div class="play sig-play$1 acad-guided"');
  $app.innerHTML = h;
});
// Medals won in a lesson before The bill speak of par and fair bills no one has met yet: the toast says only that a
// medal was won and where medals live.
if (typeof achAward === 'function') {
  var acadAch0 = achAward;
  achAward = function () {
    var g = app.sig, ai = app.screen === 'sigplay' ? stAcadIdx(g) : -1, quiet = ai >= 0 && !stBillShown(g), t0 = toast;
    if (quiet) toast = function (m) { return t0(/^Medal: /.test(String(m)) ? 'You won a medal. Your medals are under You.' : m); };
    try { return acadAch0.apply(this, arguments); } finally { toast = t0; }
  };
}
// On a hunch: the parts besides the one fixed that the readings had not cleared, as ' (A, B)' or ''.
function acadOthers(g) {
  var S = g.G.steps, fx = null, P = g.rig.parts, i;
  for (i = S.length - 1; i >= 0 && !fx; i--) if (S[i].k === 'fix' && S[i].ok) fx = S[i];
  var left = (g.acadSusBefore || []).filter(function (p) { return P[p] && (!fx || p !== fx.p); });
  return left.length ? ', such as ' + sigAnd(left.map(function (p) { return esc(P[p].n); })) : '';
}
// The suspects as they stood just before a fix, kept for the result's line on a hunch.
(function () {
  var f = ACT['sig-fix-yes'];
  if (typeof f !== 'function') return;
  ACT['sig-fix-yes'] = function (el) { var g = app.sig; if (g && g.G && g.src && g.src.set === ACAD_SET) g.acadSusBefore = acadSuspects(g); return f(el); };
})();
// What the stamp means, and what the stars were for, in one line.
function acadWhyLine(g) {
  var v = g.G.verdict, word = esc(SIG_VERDICT[v] || v);
  var lead = v === 'proven' ? '<b>' + word + '</b> means your readings left only one part that could explain it.'
    : v === 'hunch' ? '<b>' + word + '</b> means you were right, but other parts could still explain your readings' + acadOthers(g) + '. Test until only one is left, and it is Proven.'
    : v === 'cleared' ? '<b>' + word + '</b> means your checks left nothing that could be wrong.'
    : '<b>' + word + '</b> means you signed it off before everything was ruled out.';
  var G = g.G, n = typeof frStars === 'function' ? frStars(g) : sigStarsOf(g), miss = [];
  // The question holds the third star only where it is gated (g.ex.gate): never in a lesson.
  var gate = !!(g.ex && g.ex.gate);
  // An inspection is signed off, never Proven: the stamp to aim for there is Signed off.
  var insp = v === 'cleared' || v === 'cleared-hunch';
  if (n >= 3) return lead + ' <b>Three stars</b>: ' + (insp ? 'signed off with everything ruled out' : 'proven') + ', no wrong fix' + (gate ? ', no more tests than the number to aim for, and the question answered right.' : ' and no more tests than the number to aim for.');
  if (v !== 'proven' && v !== 'cleared') miss.push(insp ? esc(SIG_VERDICT.cleared) : 'Proven');
  if (G.wrong) miss.push('no wrong fix');
  if (G.tests > g.par) miss.push('no more than ' + g.par + ' ' + (g.par === 1 ? 'test' : 'tests'));
  if (gate && !g.ex.skip && !g.ex.ok) miss.push('the question answered right');
  else if (gate && g.ex.skip) miss.push('the question answered');
  return lead + ' <b>' + plural(n, 'star', 'stars') + '</b>' + (miss.length ? '. Three need ' + sigAnd(miss) + '.' : '.');
}
// A "So what was it?" answered (or skipped) with the guide beside it counts toward the guide stepping back.
['fr-ex', 'fr-ex-skip'].forEach(function (n) {
  var f = ACT[n];
  if (typeof f !== 'function') return;
  ACT[n] = function (el) {
    var g = app.sig, on = app.screen === 'sigplay' && g && acadGuideJob(g) && typeof frAsking === 'function' && frAsking(g) && acadData().ex < ACAD_EX_FADE;
    var r = f(el);
    if (on && !frAsking(g)) { var x = acadData(); x.ex++; save.x.academy = x; persist(); }
    return r;
  };
});
// The result of a lesson: its field note, and the next lesson.
AFTER_RENDER.push(function () {
  if (app.screen !== 'sigplay') return;
  var g = app.sig, j = g && g.src && g.src.set === ACAD_SET ? acadJob(g.src.id) : null;
  if (!j || !g.G.solved || ACAD_PASS[g.G.verdict] !== 1) return;
  var i = acadIndex(j.id), more = i + 1 < acadJobs().length, h = $app.innerHTML, at = h.indexOf('<section class="result sig-result">');
  if (at < 0) return;
  var a = h.indexOf('<div class="actions">', at);
  if (a < 0) return;
  var note = '<div class="acad-note"><p class="eyebrow">Field note ' + pad2(i + 1) + '</p><h3>' + esc(j.note.h) + '</h3><p>' + esc(j.note.b) + '</p></div>';
  // The first time through, one line on what the stamp and the stars mean (once the question is answered).
  if (g.acadFirst && !(typeof frAsking === 'function' && frAsking(g))) note = '<p class="acad-why">' + acadWhyLine(g) + '</p>' + note;
  var btn = '<button class="btn tool" data-act="acad-next">' + (more ? 'Next lesson' : 'Back to the Academy') + '</button>';
  $app.innerHTML = h.slice(0, a) + note + '<div class="actions">' + btn + h.slice(a + '<div class="actions">'.length);
});
