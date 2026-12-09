/* tutor: the Academy on the signal engine, its guide, and Learn's reference shelf.
     #academy        the path: fourteen lessons (set 'academy', src/sigpacks/0-academy.js) as tiles, with progress
     #guide          Field notes: the note of every lesson done, a strip of numbers and one note on view
     #rules          How it works, for service jobs: readings, covers, naming the fault, the manual, the bill, play
     #jobs-academy and #jobs-basics open #academy too (old links, and where a lesson's Leave goes).
   The guide: the first time a lesson is played (it has no result yet), a card in the tray points at what to tap
   next and says why in one line. It follows the lesson's own `guide` steps, then steps back. It never points at a
   fix and never says what is wrong. It closes three ways (its x, a click outside, Escape) and stays closed for that
   lesson. It is drawn onto the play screen through AFTER_RENDER, so src/ext/signal.js is not touched.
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
function acadData() {
  var x = save.x.academy, out = { off: {} };
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  if (x.off && typeof x.off === 'object' && !Array.isArray(x.off)) Object.keys(x.off).forEach(function (k) { if (/^L\d\d$/.test(k) && x.off[k]) out.off[k] = 1; });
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
      r && r.stars > 0 ? '<span class="stars">' + starStr(r.stars) + '</span>' : esc(j.rig.title), r && r.stars > 0 ? 'Field note: ' + j.note.h : j.rig.story);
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
    '<li><span>Lamps, motors and gauges show what reaches them for free, roughly: dark, dim, bright or very bright, and steady or flickering (each kind of system has its own words). Read every one before you spend a test.</span></li>' +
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
    '<li><span>Suspects lists the parts that could explain what you saw. Cross one off only by naming the step that cleared it.</span></li>' +
    '<li><span>After a fix the customer asks: So what was it? Pick the chain of cause and effect. On a job proven at or under par, the third star waits for the right answer.</span></li>' +
    '<li><span>Written jobs have a grade from 1 to 5. Skills grow with every job, in any shop. In Grammar the sentence is the board: each word group is a part.</span></li></ol></section>';
  R.manual = '<section class="section"><h2>The manual</h2><ol class="rules">' +
    '<li><span>Nothing on the bench says what a reading ought to be. The manual does: how the system works, a line for every part, and a test point table with the reading a working system gives at each point.</span></li>' +
    '<li><span>Comparing what you read with the table is the job. Coach, if you turn it on, dims what your readings have cleared.</span></li>' +
    '<li><span>Call your shot: before each reading, say what you expect. Prove a job at or under par with every call right for a fourth mark.</span></li></ol></section>';
  R.bill = '<section class="section"><h2>Par and the bill</h2><ol class="rules">' +
    '<li><span>Par is the number of tests that guarantees proof however the readings fall. Your total is your tests, plus three for each wrong fix, plus the cost of any swap, comeback or missed fault. Shop jobs are scored by the bill instead, against a fair bill.</span></li>' +
    '<li><span>The bill counts labor minutes and parts. A part you fit is charged, right or wrong. The par bill is the cheapest that still guarantees proof.</span></li>' +
    '<li><span>Comebacks: a new part where the trouble shows can die the same way. Then the customer comes back, and you look upstream.</span></li>' +
    '<li><span>Inspections: sometimes nothing is wrong. Check enough to be sure, then sign it off, before the time runs out.</span></li></ol></section>';
  R.play = fitTopics('how-play', [['Academy', 'Fourteen short lessons, one idea each, with a guide the first time and a field note at the end.'],
      ['Today', 'One service job a day, the same for everyone. Automotive adds the Garage daily.'],
      ['Shops', 'Pick your shop under Work: ' + countWord(SHELL_SHOPS.length).toLowerCase() + ' of them, from Automotive and Home plumbing to Clinical diagnosis and Grammar. Every shop holds sets of written jobs, easy to hard. A set marks the job you are up to, and Next job on a result goes straight on.'],
      ['Random jobs', 'A generated system at the level you pick, Easy, Medium or Hard, new every time.'],
      ['Community', 'What players make. Play: boards other players built, by shop, rating and length, and series of them played in a row. Build: a job of your own; put parts on a board, break one, and the game checks it is fair, or remix a job you solved. Share it with players, or copy it as a code.'],
      ['Rated and Sprint', 'Under Work, Challenges: jobs matched to your rating, and Sprint, where the readings are taken and you tap the part that failed, against the clock.'],
      ['Made by players', 'Under Community, on every shop page, and under Work: jobs other players built. Test the fresh ones, play, vote, run a series.'],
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

/* ---------- Learn and Work cards ---------- */
HOME_ROWS.push({ section: 'learn', group: 'Path', order: 10, html: function () {
  var p = acadProgress();
  return rowButton('academy', 'Academy', 'Short jobs, one idea each, with a guide.', p.done + '/' + p.of + ' done<br><span class="stars">' + p.stars + ' ★</span>');
} });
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
  var n = j.guide.length + 1, said = '', out = acadGuideWalk(g, j, name, function (t) { said = t; });
  // After a look the next step is only where to tap: its reason comes when that part is open.
  if (out) { out.n = n; if (said) out.text = said + '<span class="acad-next">Next: ' + (out.s ? 'tap <b>' + name(out.s) + '</b>.' : out.text) + '</span>'; return out; }
  // The lesson's own steps are done: the guide stays to say how a job ends, never which part. An inspection ends
  // with a sign-off.
  return { k: n, n: n, s: '', act: '', text: (said ? said + '<span class="acad-next">Next: </span>' : '') + (G.C.inspect ? 'When you have seen every function work, <b>' + esc(KS.signoffWord(g.rig.skin) || 'Sign it off') + '</b>. Found what is wrong? Fix that part.'
    : 'When you are sure which part failed, tap it and press <b>Fix this part</b>. Not sure? Read or test another part first.') };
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
  if (el === null) sigDismissed = true;            // an Escape or an outside click: the play screen's keys must not act on it too
  if (!g || g.acadClosed) return;
  g.acadClosed = true;
  var j = g.src ? acadJob(g.src.id) : null;
  if (j) { var x = acadData(); x.off[j.id] = 1; save.x.academy = x; persist(); }
  render();
};
AFTER_RENDER.push(function () {
  acadMigrate();                                   // once, on the first screen drawn
  if (app.screen !== 'sigplay') return;
  var g = app.sig, j = acadGuideJob(g);
  if (!j || g.drawer || g.manual) return;
  var st = acadGuideStep(g, j);
  if (!st) return;
  var n = acadIndex(j.id) + 1, h = $app.innerHTML;
  var card = '<div class="acad-guide" data-dismissible="acad-guide-x" role="note" aria-label="Guide"><div class="acad-guide-head"><p class="eyebrow">' + (st.k ? 'Guide · step ' + st.k + ' of ' + st.n : 'Guide') + '</p>' + closeX('acad-guide-x') + '</div>' +
    '<p class="acad-guide-text">' + st.text + '</p></div>';
  // On phones the tray is a bottom sheet that stays hidden until a part is picked, so a guide inside it would never
  // show at the first step: there the guide floats above the bottom edge instead. On desktop it sits in the tray.
  var phone = false;
  try { phone = !!(window.matchMedia && window.matchMedia('(max-width: 899px)').matches); } catch (e) { phone = false; }
  var inTray = /<section class="tray live"/.test(h);
  if (phone && !inTray) h += card.replace('class="acad-guide"', 'class="acad-guide acad-float"');
  else h = h.replace(/<section class="tray( live)?"([^>]*)>/, function (m) { return m + card; });
  if (st.s) h = h.replace(new RegExp('<g class="([^"]*)"( data-act="sig-sel" data-s="' + st.s + '")'), '<g class="$1 acad-target"$2');
  // The button the guide points at is the one bright thing in the tray: the others step back.
  if (st.act) h = h.replace('data-act="' + st.act + '"', 'data-act="' + st.act + '" data-tour="1"').replace('<section class="tray live"', '<section class="tray live acad-pointing"');
  // While the guide speaks, the bench's own how-to line would say the same thing twice.
  h = h.replace(/<div class="play sig-play([^"]*)"/, '<div class="play sig-play$1 acad-guided"');
  $app.innerHTML = h;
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
  var btn = '<button class="btn tool" data-act="acad-next">' + (more ? 'Next lesson' : 'Back to the Academy') + '</button>';
  $app.innerHTML = h.slice(0, a) + note + '<div class="actions">' + btn + h.slice(a + '<div class="actions">'.length);
});
