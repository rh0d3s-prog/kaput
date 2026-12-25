/* achieve: achievements for service jobs (docs/design-trades.md, section 6). They reward how well you think, not how
   much you play: grinding is never the fastest route. Families: Thinking, Craft, Senses, Range, Learning, Career and
   Surprise. Most have bronze, silver and gold. Surprises show as a silhouette with a one-line hint until earned.
   Rewards are the medal and the title only; nothing here unlocks power.
   The play screen reports to sigAchHook(kind, g, x): 'step' after every action, 'finish' when a job is recorded,
   'listen', 'info' (About opened on a part), 'manual' (the manual opened). A medal pops the moment it is earned.
   Saved as save.x.ach = { got: { id: { t: tier 1-3, at } }, n: { counters }, parts: { key: 1 }, moves: { move: { skin: 1 } } },
   read defensively: saved data can be old or hand-edited. */
var ACH_TIERS = ['', 'Bronze', 'Silver', 'Gold'];
var ACH_FAMILIES = [
  { id: 'thinking', name: 'Thinking', line: 'The moves, done well.' },
  { id: 'craft', name: 'Craft', line: 'Doing the job properly: fair bills, no comebacks.' },
  { id: 'senses', name: 'Senses', line: 'Using more than the meter.' },
  { id: 'range', name: 'Range', line: 'The same move, on different machines.' },
  { id: 'learning', name: 'Learning', line: 'Finding out how things work.' },
  { id: 'career', name: 'Career', line: 'Every job in a set, proven.' },
  { id: 'surprise', name: 'Surprise', line: 'Found by playing. Each one has a hint.' }
];
function achNum(v, max) { v = Number(v); return v >= 0 && v < (max || 1e9) ? Math.floor(v) : 0; }
function achObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
// A medal with no tiers (a career set, a surprise) is held at 1 whatever the save says, so the count of medals can
// never pass what there is to earn.
function achOne(id) { return Array.isArray(ACH) && ACH.some(function (D) { return D.id === id && !D.tiers; }); }
function achStore() {
  var a = save.x.ach;
  if (!achObj(a)) a = save.x.ach = {};
  if (!achObj(a.got)) a.got = {};
  if (!achObj(a.n)) a.n = {};
  if (!achObj(a.parts)) a.parts = {};
  if (!achObj(a.moves)) a.moves = {};
  Object.keys(a.got).forEach(function (k) { var x = a.got[k]; if (badKey(k) || !achObj(x) || !(x.t >= 1 && x.t <= 3)) delete a.got[k]; else { x.t = achOne(k) ? 1 : Math.floor(x.t); x.at = achNum(x.at, 1e15); } });
  Object.keys(a.n).forEach(function (k) { if (badKey(k)) delete a.n[k]; else a.n[k] = achNum(a.n[k]); });
  Object.keys(a.parts).forEach(function (k) { if (badKey(k) || k.length > 120) delete a.parts[k]; });
  Object.keys(a.moves).forEach(function (k) { if (badKey(k) || !achObj(a.moves[k])) delete a.moves[k]; });
  return a;
}
function achCount(o) { return Object.keys(o).length; }
// Every authored job in set s proved?
function achSetDone(setId) {
  var d = sigData(), set = null;
  sigSets().forEach(function (s) { if (s.id === setId) set = s; });
  if (!set || !set.jobs.length) return { n: 0, of: 1 };
  var n = 0;
  set.jobs.forEach(function (j) { var r = sigGet(d.jobs, j.id); if (r && (r.verdict === 'proven' || r.verdict === 'cleared')) n++; });
  return { n: n, of: set.jobs.length };
}
/* The achievements. value(A) is a number for tiered ones (tiers: the thresholds for bronze, silver and gold) or a
   { n, of } for one-tier ones. surprise: shown as a silhouette with its hint until earned. */
var ACH = [
  { id: 'called-it', fam: 'thinking', title: 'Called it', how: 'Call readings right before you take them, in a row (Call your shot).', tiers: [5, 15, 40], value: function (A) { return A.n.callBest || 0; } },
  { id: 'on-par', fam: 'thinking', title: 'Right on par', how: 'Prove a job using exactly par: no test wasted.', tiers: [1, 10, 40], value: function (A) { return A.n.onPar || 0; } },
  { id: 'spring', fam: 'thinking', title: 'Cheap fix, found', how: 'Prove a job for under a quarter of what swapping the module would have cost.', tiers: [1, 5, 20], value: function (A) { return A.n.spring || 0; } },
  { id: 'fair-bill', fam: 'craft', title: 'Fair bill', how: 'Prove a job for the fair bill or less.', tiers: [1, 10, 40], value: function (A) { return A.n.fairBill || 0; } },
  { id: 'no-comebacks', fam: 'craft', title: 'No comebacks', how: 'Prove jobs in a row without a customer coming back.', tiers: [5, 20, 60], value: function (A) { return A.n.cleanBest || 0; } },
  { id: 'no-cannon', fam: 'craft', title: 'No guesswork swaps', how: 'Solve jobs in a row without swapping a whole module.', tiers: [5, 15, 40], value: function (A) { return A.n.noSwapBest || 0; } },
  { id: 'good-ear', fam: 'senses', title: 'Good ear', how: 'Listen to the machine, then prove the job.', tiers: [1, 10, 30], value: function (A) { return A.n.ear || 0; } },
  { id: 'same-move', fam: 'range', title: 'Same move, new machine', how: 'Prove jobs with one thinking move in different kinds of system.', tiers: [2, 3, 4], value: function (A) {
    var best = 0; Object.keys(A.moves).forEach(function (m) { best = Math.max(best, achCount(A.moves[m])); }); return best; } },
  { id: 'all-moves', fam: 'range', title: 'Full toolkit', how: 'Prove a job with each of the thinking moves.', tiers: [4, 7, 10], value: function (A) { return achCount(A.moves); } },
  { id: 'reader', fam: 'learning', title: 'Knows the parts', how: 'Open About on different parts to see what they are and how they work.', tiers: [10, 40, 120], value: function (A) { return achCount(A.parts); } },
  { id: 'manual', fam: 'learning', title: 'Reads the manual', how: 'Open the service manual during a job you then prove.', tiers: [3, 15, 40], value: function (A) { return A.n.manualJobs || 0; } },
  // The Bench basics jobs became Academy lessons; the medal keeps its id so a medal already earned stays earned.
  { id: 'set-basics', fam: 'career', title: 'Academy graduate', how: 'Prove every lesson in the Academy.', value: function () { return achSetDone('academy'); } },
  { id: 'set-field', fam: 'career', title: 'Field tech', how: 'Prove every job in Field jobs.', value: function () { return achSetDone('field'); } },
  { id: 'set-garage', fam: 'career', title: 'Garage regular', how: 'Prove every job in the garage.', value: function () { return achSetDone('garage'); } },
  { id: 'set-buy', fam: 'career', title: 'Careful buyer', how: 'Finish every inspection in Before you buy with proof.', value: function () { return achSetDone('buy'); } },
  { id: 'set-flight', fam: 'career', title: 'Line mechanic', how: 'Finish every preflight on the Flight line with proof.', value: function () { return achSetDone('flight'); } },
  { id: 'set-home', fam: 'career', title: 'Handy at home', how: 'Prove every job in Around the house.', value: function () { return achSetDone('home'); } },
  { id: 'set-phone', fam: 'career', title: 'Bench tech', how: 'Prove every job at the repair counter.', value: function () { return achSetDone('phone'); } },
  { id: 'set-kitchen', fam: 'career', title: 'Head chef', how: 'Prove every job in the kitchen.', value: function () { return achSetDone('kitchen'); } },
  { id: 'set-money', fam: 'career', title: 'Balanced books', how: 'Prove every job in Money at home.', value: function () { return achSetDone('money'); } },
  { id: 'set-forms', fam: 'career', title: 'Red tape cutter', how: 'Prove every job in Offices and forms.', value: function () { return achSetDone('forms'); } },
  { id: 'came-back', fam: 'surprise', surprise: true, title: 'Back again', hint: 'Some fixes do not last.', how: 'Have a customer come back, then prove the real cause.', value: function (A) { return { n: A.n.cameBack ? 1 : 0, of: 1 }; } },
  { id: 'lucky-read', fam: 'surprise', surprise: true, title: 'Lucky read', hint: 'Par is always enough. Sometimes fewer will do.', how: 'Prove a job in fewer tests than par.', value: function (A) { return { n: A.n.underPar ? 1 : 0, of: 1 }; } },
  { id: 'night-shift', fam: 'surprise', surprise: true, title: 'Night shift', hint: 'Some repairs happen when the town is asleep.', how: 'Prove a job between midnight and five in the morning.', value: function (A) { return { n: A.n.night ? 1 : 0, of: 1 }; } }
];
// Every other written set gets its career medal too, placed with the others, named from ACH_SET_TITLES (or after the
// set). Ids are 'set-' + the set id, so a medal stays earned when a set is renamed.
var ACH_SET_TITLES = { garage2: 'Quick hands', electrical: 'Live wire', plumbing: 'Pipe dream', cooking: 'Home cook', car: 'Under the hood',
  pc: 'Power on', appliance: 'Appliance whisperer', baking: 'Proof positive', bikes: 'Stand-up mechanic', motos: 'Kickstand up', logic: 'Truth table', clinic: 'Good history',
  homenet: 'Network fixer', engines: 'Small engine, big fix', budget: 'Every cent', garden: 'Green thumb', hvac: 'Comfort zone',
  grammar: 'Red pen',
  'hard-auto': 'Second opinion', 'hard-plumbing': 'Wall whisperer', 'hard-electrical': 'Panel master', 'hard-cooking': 'Calm in the rush', 'hard-hvac': 'Warm by morning',
  'hard-appliance': 'No fourth visit', 'hard-baking': 'Up before dawn', 'hard-computers': 'Ticket closed', 'hard-clinical': 'Good listener', 'hard-money': 'To the cent', 'hard-grammar': 'Last reader',
  'hard-garden': 'All-weather grower', 'hard-engines': 'First pull', 'hard-bikes': 'Race mechanic', 'hard-motorcycles': 'Long way home', 'hard-electronics': 'Steady hands', 'hard-logic': 'Plant floor',
  'hard-aviation': 'Back in service', 'hard-field': 'After hours' };
(function () {
  var have = {}, sets = [], at = 0;
  ACH.forEach(function (a, i) { have[a.id] = 1; if (a.fam === 'career') at = i + 1; });
  try { sets = window.KaputSignalContent.sets(); } catch (e) { sets = []; }
  sets.forEach(function (s) {
    if (s.id === 'academy' || !/^[a-z0-9-]+$/.test(s.id) || have['set-' + s.id] || !(s.jobs || []).length) return;
    ACH.splice(at++, 0, { id: 'set-' + s.id, fam: 'career', title: Object.prototype.hasOwnProperty.call(ACH_SET_TITLES, s.id) ? ACH_SET_TITLES[s.id] : String(s.title || s.id), how: 'Prove every job in ' + String(s.title || s.id) + '.', value: function () { return achSetDone(s.id); } });
  });
})();
// The tier a value reaches: 0 to 3 for tiered, 0 or 1 for one-tier.
function achTier(D, v) {
  if (D.tiers) { var t = 0; for (var i = 0; i < 3; i++) if (v >= D.tiers[i]) t = i + 1; return t; }
  return achObj(v) && v.n >= v.of ? 1 : 0;
}
function achValue(D, A) { try { return D.value(A); } catch (e) { return D.tiers ? 0 : { n: 0, of: 1 }; } }
// Award whatever is now earned; pop each new medal. Returns the medals awarded, as text.
function achAward() {
  var A = achStore(), out = [], now = Date.now();
  ACH.forEach(function (D) {
    var t = achTier(D, achValue(D, A)), had = A.got[D.id] ? A.got[D.id].t : 0;
    if (t > had) { A.got[D.id] = { t: t, at: now }; out.push(D.title + (D.tiers ? ' (' + String(ACH_TIERS[t]).toLowerCase() + ')' : '')); }
  });
  if (out.length) {
    toast('Medal: ' + out.join(', '));
    if (sfx.medal) sfx.medal(); else if (sfx.chime) sfx.chime();
  }
  return out;
}
function achBump(A, k, by) { A.n[k] = (A.n[k] || 0) + (by === undefined ? 1 : by); }
function achRun(A, k, ok) { if (ok) { achBump(A, k); if (A.n[k] > (A.n[k + 'Best'] || 0)) A.n[k + 'Best'] = A.n[k]; } else A.n[k] = 0; }

// A board whose answer the player already has, though nothing on it says "again": a board of your own on trial (you
// chose the fault), or a player's board opened a second time in this visit (from the shelf, or the same code pasted
// again). Like a job played again, it adds to no count and no run. Decided once per bench; nothing is saved.
var ACH_OWN = { remix: 1, sheet: 1 };
function achKnown(g) {
  if (g.achKnown !== undefined) return g.achKnown;
  var s = g.src || {}, k = String(s.kind), id = '';
  if (Object.prototype.hasOwnProperty.call(ACH_OWN, k)) return (g.achKnown = true);
  if (k !== 'player') return (g.achKnown = false);
  try { id = typeof s.key === 'string' && s.key ? 'k' + s.key : 'c' + JSON.stringify(g.tree || g.rig); } catch (e) { id = ''; }
  if (!id || id.length > 200000) return (g.achKnown = false);
  var seen = app.achPly || (app.achPly = { n: 0, ids: {} });
  if (Object.prototype.hasOwnProperty.call(seen.ids, '$' + id)) return (g.achKnown = true);
  if (seen.n < 300) { seen.ids['$' + id] = 1; seen.n++; }
  return (g.achKnown = false);
}

// A listen or a look in the manual belongs to the job, not to the bench object: a set job or a day's try picked up
// again in this visit is a new bench rebuilt from its kept steps. Noted here by the job's name until the job ends.
// In memory only, nothing is saved (so a page the phone dropped still loses it). '' for a job with no name of its own.
function achJobKey(g) {
  var s = g && g.src;
  if (!s || typeof s !== 'object' || s.practice) return '';
  if (s.kind === 'job') return typeof s.set === 'string' && typeof s.id === 'string' ? 'job/' + s.set + '/' + s.id : '';
  // An empty key names nothing: every board played from a pasted code has key '', and they are different boards.
  return typeof s.kind === 'string' && typeof s.key === 'string' && s.key ? s.kind + '/' + (typeof s.shop === 'string' ? s.shop : '') + '/' + s.key : '';
}
function achNote(g, f) {
  var k = achJobKey(g), m = app.achJob || (app.achJob = { n: 0, ids: {} });
  if (!k || k.length > 200) return;
  if (!Object.prototype.hasOwnProperty.call(m.ids, '$' + k)) { if (m.n >= 300) return; m.ids['$' + k] = {}; m.n++; }
  m.ids['$' + k][f] = 1;
}
// At the end of the job: what was noted goes onto the bench that finished it, and the note goes.
function achNoteTake(g) {
  var k = achJobKey(g), m = app.achJob, e = k && m && Object.prototype.hasOwnProperty.call(m.ids, '$' + k) ? m.ids['$' + k] : null;
  if (!e) return;
  if (e.l) g.achListened = true;
  if (e.m) g.achManual = true;
  delete m.ids['$' + k]; m.n = Math.max(0, m.n - 1);
}
// The play screen's reports.
function sigAchHook(kind, g, x) {
  try {
    var A = achStore();
    if (kind === 'listen') { g.achListened = true; achNote(g, 'l'); return; }
    if (kind === 'manual') { g.achManual = true; achNote(g, 'm'); return; }
    if (kind === 'info' && x && x.key) { if (achCount(A.parts) < 500) A.parts[x.key] = 1; achAward(); persist(); return; }
    if (kind !== 'finish') return;
    achNoteTake(g);
    var G = g.G, proven = G.verdict === 'proven' || G.verdict === 'cleared', b = G.bill || { total: 0 };
    // A job played again (Run it again, Start over, a practice run, a job that already has a result) has shown its
    // answer: it adds to no count and no run, and breaks none. Like the shift, the walk-in pay and the helper's medal.
    var s0 = g.src || {}, fresh = !s0.again && !s0.practice && !g.shOld && !g.shHad && !achKnown(g);
    // Calls, in order: a run of right calls; a wrong call or "no idea" breaks it.
    if (fresh) G.steps.forEach(function (s) {
      if (s.k !== 'meter' && s.k !== 'scope') return;
      var c = Object.prototype.hasOwnProperty.call(g.calls || {}, s.n) ? g.calls[s.n] : null;
      if (c) achRun(A, 'call', c.v >= 0 && c.right);
    });
    if (proven) {
      // A wrong fix rules a part out without counting as a test, so par is only met with no wrong fix.
      var noWrong = !(G.wrong > 0);
      if (fresh && noWrong && G.tests === g.par) achBump(A, 'onPar');
      if (fresh && noWrong && G.tests < g.par) A.n.underPar = 1;
      if (fresh && g.parBill && b.total <= (g.parBill.fair ? g.parBill.fair.total : g.parBill.total)) achBump(A, 'fairBill');
      if (fresh && g.swapBill && !g.swapBill.comeback && b.total * 4 <= g.swapBill.total) achBump(A, 'spring');
      if (fresh && g.achListened) achBump(A, 'ear');
      if (fresh && g.achManual) achBump(A, 'manualJobs');
      if (G.reopened) A.n.cameBack = 1;
      var h = new Date().getHours();
      if (h < 5) A.n.night = 1;
      var f = g.src && g.src.kind === 'job' ? sigFindJob(g.src.set, g.src.id) : null, m = f && f.job && f.job.move;
      if (m && typeof m === 'string' && !badKey(m)) { if (!achObj(A.moves[m])) A.moves[m] = {}; A.moves[m][String(g.rig.skin || 'electric')] = 1; }
    }
    if (fresh) achRun(A, 'clean', proven && !G.reopened);
    var swapped = G.steps.some(function (s) { return s.k === 'swap'; });
    if (fresh && G.solved) achRun(A, 'noSwap', !swapped);
    achAward();
    persist();
  } catch (e) { /* medals are a courtesy, never an error */ }
}

/* ---------- the screen ---------- */
function achMedal(t, cls) { return '<span class="ach-medal t' + t + (cls ? ' ' + cls : '') + '" aria-hidden="true"></span>'; }
// Medals earned and possible, counting each tier: { got, total }.
function achTally() {
  var A = achStore(), total = 0, got = 0;
  ACH.forEach(function (D) { total += D.tiers ? 3 : 1; got += A.got[D.id] ? A.got[D.id].t : 0; });
  return { got: got, total: total };
}
function viewAchievements() {
  if (achAward().length) persist();
  var A = achStore(), total = 0, got = 0;
  var h = topBar() + '<header class="section ach-head"><h1>Achievements</h1><p class="lede">Medals for how well you think, and a few for turning up. Bronze, silver and gold.</p>';
  ACH.forEach(function (D) { total += D.tiers ? 3 : 1; got += A.got[D.id] ? A.got[D.id].t : 0; });
  h += '<p class="ach-count">' + got + ' of ' + total + ' medals</p>' + (typeof funTitleRow === 'function' ? funTitleRow() : '') + '</header>';
  // One screen: the families in three tabs.
  var TABS = [['how', 'Thinking and craft', ['thinking', 'craft', 'senses']], ['range', 'Range and shop life', ['range', 'learning', 'life']], ['career', 'Career and surprises', ['career', 'surprise']]];
  var cur = fitCur('ach', TABS.map(function (t) { return t[0]; }), 'how');
  h += fitTabs('ach', TABS.map(function (t) { return [t[0], t[1]]; }), cur, 'Medals');
  var per = achPer();
  TABS.forEach(function (t) { h += fitPanel('ach', t[0], per ? achPagedHTML(A, t[2], t[0], per) : achGridHTML(A, t[2]), cur, 'fit-fill'); });
  return h + (typeof funTitleSheet === 'function' ? funTitleSheet() : '');
}
function achGridHTML(A, fams) {
  var h = '<div class="ach-grid">';
  ACH_FAMILIES.forEach(function (F) {
    var list = ACH.filter(function (D) { return D.fam === F.id; });
    if (!list.length || fams.indexOf(F.id) < 0) return;
    h += '<section class="ach-fam"><h2>' + esc(F.name) + '</h2><p class="muted">' + esc(F.line) + '</p><ul>';
    list.forEach(function (D) { h += achItemHTML(D, A); });
    h += '</ul></section>';
  });
  return h + '</div>';
}
function achItemHTML(D, A) {
  var t = A.got[D.id] ? A.got[D.id].t : 0, v = achValue(D, A), prog = '';
  if (D.surprise && !t) return '<li class="ach-item ach-hidden" data-ach="' + esc(D.id) + '">' + achMedal(0, 'q') + '<span><b>???</b><span class="muted">' + esc(D.hint) + '</span></span></li>';
  if (D.tiers) prog = t >= 3 ? 'Gold' : (Math.min(v, D.tiers[t]) + ' of ' + D.tiers[t] + ' for ' + ACH_TIERS[t + 1].toLowerCase());
  else prog = t ? 'Earned' : (achObj(v) ? v.n + ' of ' + v.of : 'Not yet');
  return '<li class="ach-item' + (t ? ' got' : '') + '" data-ach="' + esc(D.id) + '">' + achMedal(t) + '<span><b>' + esc(D.title) + '</b><span class="muted">' + esc(D.how) + '</span></span><span class="ach-prog">' + esc(prog) + '</span></li>';
}
/* The medals of one tab, in pages that fit the window (never a list that scrolls inside): one column on a phone,
   three on a desktop. Each family's name heads its first medal on the page. With no window to measure (the tests)
   achPer() is 0 and the whole grid is drawn. */
function achPer() {
  var w = typeof window !== 'undefined' && Number(window.innerWidth), h = typeof window !== 'undefined' && Number(window.innerHeight);
  if (!(w > 0 && h > 0)) return 0;
  if (w < 900) return h < 700 ? 4 : h < 830 ? 5 : h < 900 ? 6 : 8;
  return (h < 800 ? 5 : 7) * 3;
}
function achPagedHTML(A, fams, tab, per) {
  var items = [];
  ACH_FAMILIES.forEach(function (F) { if (fams.indexOf(F.id) >= 0) ACH.forEach(function (D) { if (D.fam === F.id) items.push([F, D]); }); });
  var pages = Math.max(1, Math.ceil(items.length / per)), pg = app.achPg && typeof app.achPg === 'object' ? app.achPg : (app.achPg = {});
  var page = Math.max(0, Math.min(pages - 1, Math.floor(Number(Object.prototype.hasOwnProperty.call(pg, tab) ? pg[tab] : 0)) || 0)), fam = '';
  pg[tab] = page;
  var h = '<ul class="ach-list">';
  items.slice(page * per, page * per + per).forEach(function (it) {
    h += achItemHTML(it[1], A).replace('<span><b>', '<span>' + (it[0].id !== fam ? '<i class="ach-famtag">' + esc(it[0].name) + '</i>' : '') + '<b>');
    fam = it[0].id;
  });
  h += '</ul>';
  if (pages > 1) h += '<div class="fit-seg ach-pager"><button class="btn small" data-act="ach-page" data-tab="' + esc(tab) + '" data-d="-1"' + (page <= 0 ? ' disabled' : '') + '>Earlier</button>' +
    '<span class="chip">' + (page * per + 1) + '–' + Math.min(items.length, page * per + per) + ' of ' + items.length + '</span>' +
    '<button class="btn small" data-act="ach-page" data-tab="' + esc(tab) + '" data-d="1"' + (page >= pages - 1 ? ' disabled' : '') + '>Later</button></div>';
  return h;
}
ACT['ach-page'] = function (el) {
  var tab = el && el.getAttribute('data-tab'), d = el && el.getAttribute('data-d') === '-1' ? -1 : 1;
  if (!tab || badKey(tab)) return;
  if (!app.achPg || typeof app.achPg !== 'object') app.achPg = {};
  app.achPg[tab] = (Number(Object.prototype.hasOwnProperty.call(app.achPg, tab) ? app.achPg[tab] : 0) || 0) + d;
  render();
};
SCREENS.achievements = viewAchievements;
