/* signal-manual: the service manual for a Service job, and the general troubleshooting guide.
   The manual is built from KaputSignal.manual(rig) and expected(rig), plus optional authored text in
   rig.manual = { system, modules: { moduleId: text }, parts: { partIndex: text }, notes: [text] }. Everything from a
   rig is escaped. The test point table gives the healthy reading at the current switch setting and never the
   readings taken on the bench: comparing the two is the player's work. */
function sigText(x, max) { return typeof x === 'string' ? x.slice(0, max || 600) : ''; }
// Authored manual text, read defensively: anything of the wrong shape is ignored.
function sigManualExtra(rig) {
  var m = rig && rig.manual, out = { system: '', modules: {}, parts: {}, notes: [] };
  if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
  out.system = sigText(m.system, 1500);
  ['modules', 'parts'].forEach(function (k) {
    var src = m[k];
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    Object.keys(src).forEach(function (id) { if (!badKey(id) && typeof src[id] === 'string') out[k][id] = sigText(src[id], 600); });
  });
  if (Array.isArray(m.notes)) out.notes = m.notes.filter(function (n) { return typeof n === 'string'; }).slice(0, 20).map(function (n) { return sigText(n, 600); });
  return out;
}
function sigOwn(map, k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : ''; }
function sigAnd(list) { return list.length <= 1 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]; }
function sigSwitchLine(rig, C, cfg) {
  if (!C.sw.length) return 'This system has no switches.';
  return 'Switch setting: ' + C.sw.map(function (p) { return esc(rig.parts[p].n) + ' ' + onoff((cfg >> C.swBit[p]) & 1).toLowerCase(); }).join(', ') + '.';
}
// The manual comes in pages, so it never becomes a long scroll: a tab per section, the parts one at a time (a chip per
// part), the test point table SIG_MAN_ROWS rows at a time. opts.state is where the page is kept (sigManState(g));
// without it, or with SIG_MAN_PAGED false, every section is drawn at once (the tests that read the manual whole).
var SIG_MAN_PAGED = true, SIG_MAN_ROWS = 8;
// Rows of the test point table on one page: fewer on a short window, so a page fits a phone without scrolling.
function sigManRows() { var h = typeof window !== 'undefined' && Number(window.innerHeight); return h > 0 && h < 761 ? 3 : h > 0 && h < 900 ? 5 : SIG_MAN_ROWS; }
function sigManState(g) { if (!g.man || typeof g.man !== 'object') g.man = { tab: 'overview', part: 0, tp: 0 }; return g.man; }
/* The whole manual as HTML. C is the compiled rig, cfg the switch setting the test point table is written for.
   opts.head: the heading level for section titles. opts.state: the page to show. */
function sigManualHTML(rig, C, cfg, opts) {
  opts = opts || {};
  var H = opts.head || 'h2', man = KS.manual(C), ex = KS.expected(C), X = sigManualExtra(rig), P = rig.parts, M = rig.modules || [];
  var info = KS.moduleInfo(rig).mods, sk = rig.skin, W = sigW(sk), ST = SIG_MAN_PAGED && opts.state ? opts.state : null, pages = [];
  function sec(title, body, cls) { return '<section class="section sig-man ' + (cls || '') + '"><' + H + '>' + title + '</' + H + '>' + body + '</section>'; }
  function page(id, label, html) { pages.push({ id: id, label: label, html: html }); }
  function partRef(i) { var mi = C.modOf[i]; return esc(P[i].n) + (mi >= 0 ? ' <span class="muted">in ' + esc(M[mi].name) + '</span>' : ''); }
  // Overview: the customer's story, kept apart from how the system works, the theory, and any notes.
  var ov = '', says = '';
  if (man.story) says += sec('The customer says', '<p class="lede sig-says">' + esc(man.story) + '</p>', 'sig-man-says');
  var srcs = [], outs = [];
  P.forEach(function (p) { if (p.t === 'supply' || p.t === 'clock') { var ty = sigTypeName(sk, p.t, p).toLowerCase(); srcs.push(esc(p.n) + (ty === p.n.toLowerCase() ? '' : ' (' + ty + ')')); } if (sigIsOut(p.t)) outs.push(esc(p.n)); });
  ov += sec('How this system works', (X.system ? '<p>' + esc(X.system) + '</p>' : '') +
    '<p>' + sigCap(W.unit) + (/ and /.test(W.unit) ? ' start at ' : ' starts at ') + sigAnd(srcs) + (/ and /.test(W.unit) ? ' and move' : ' and moves') + ' part by part to ' + sigAnd(outs) + '. ' +
    (M.length ? 'The system is built from ' + plural(M.length, 'module', 'modules') + '. Each comes with its cover on. ' : '') + sigSwitchLine(rig, C, C.cfg0).replace('Switch setting:', 'As delivered, the switches are set:') + '</p>', 'sig-man-theory');
  if (X.notes.length) says += sec('Notes', '<ul class="sig-notes">' + X.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>', 'sig-man-notes');
  // Paged, the story and the notes are a page of their own, so no page runs long; whole, they come first as before.
  if (ST) { page('overview', 'Overview', ov); if (says) page('notes', 'Story and notes', says); } else page('overview', 'Overview', says + ov);
  // Block diagram in words
  if (M.length) {
    var bd = '';
    man.modules.forEach(function (m, k) {
      var fed = KS.bits(info[k].feeders).map(partRef), feeds = KS.bits(info[k].feeds).map(partRef), ports = m.ports.map(function (i) { return esc(P[i].n); });
      var text = sigOwn(X.modules, m.id) || m.line;      // the authored text when there is some, else the generated line
      bd += '<div class="sig-block"><h3>' + esc(m.name) + '</h3>' + (text ? '<p>' + esc(text) + '</p>' : '') +
        '<dl class="sig-kv"><div><dt>Fed by</dt><dd>' + (fed.length ? fed.join(', ') : 'nothing outside it') + '</dd></div>' +
        '<div><dt>Feeds</dt><dd>' + (feeds.length ? feeds.join(', ') : 'nothing outside it') + '</dd></div>' +
        '<div><dt>Test from outside</dt><dd>' + (ports.length ? ports.join(', ') : 'none') + '</dd></div></dl></div>';
    });
    var loose = [];
    P.forEach(function (p, i) { if (C.modOf[i] < 0) loose.push(esc(p.n)); });
    page('blocks', 'Blocks', sec('Block diagram', '<p>What each module does, what feeds it and what it feeds. Ports are the test points you can reach with the cover on.</p>' + bd +
      (loose.length ? '<p class="muted">Outside every module: ' + loose.join(', ') + '.</p>' : ''), 'sig-man-blocks'));
  }
  // Part reference: every part, or (paged) a chip per part and the chosen part's entry.
  function partEntry(q) {
    var extra = sigOwn(X.parts, String(q.i)), flags = [];
    if (q.module >= 0) flags.push('in ' + esc(M[q.module].name));
    if (P[q.i].s) flags.push('sealed'); else if (P[q.i].b) flags.push('buried');
    return '<li class="sig-ref"><p><b>' + esc(q.name) + '</b> <span class="chip">' + esc(sigTypeName(sk, q.type, P[q.i])) + '</span>' + (flags.length ? ' <span class="muted">' + flags.join(', ') + '</span>' : '') + '</p>' +
      (extra ? '<p>' + esc(extra) + '</p>' : '') + '<p>' + esc(sigTypeLineFor(sk, q.type, P[q.i])) + '</p>' +
      '<p class="muted">Can fail as:</p><ul class="sig-fails">' + q.modes.map(function (m) { return '<li><b>' + esc(sigModeName(sk, m, P[q.i])) + '.</b> <span class="sig-fail-line">' + esc(sigModeLineFor(sk, m, P[q.i])) + '</span></li>'; }).join('') + '</ul></li>';
  }
  if (ST) {
    var pi = ST.part >= 0 && ST.part < man.parts.length ? ST.part : 0;
    page('parts', 'Parts', sec('Part reference', '<div class="man-chips" role="group" aria-label="Parts">' + man.parts.map(function (q, n) {
      return '<button class="man-chip' + (n === pi ? ' on' : '') + '" data-act="man-part" data-i="' + n + '" aria-pressed="' + (n === pi ? 'true' : 'false') + '">' + esc(q.name) + '</button>';
    }).join('') + '</div><ul class="sig-refs">' + (man.parts[pi] ? partEntry(man.parts[pi]) : '') + '</ul>', 'sig-man-parts'));
  } else page('parts', 'Parts', sec('Part reference', '<ul class="sig-refs">' + man.parts.map(partEntry).join('') + '</ul>', 'sig-man-parts'));
  // Test point table: the healthy reading at the current switch setting, with what the switches change.
  var codes = ex.settings[cfg] ? ex.settings[cfg].codes : ex.settings[C.cfg0].codes, rows = [];
  ex.points.forEach(function (i) {
    var code = codes[i], notes = [], mi = C.modOf[i];
    for (var k = 0; k < C.sw.length; k++) {
      var alt = ex.settings[cfg ^ (1 << k)];
      if (alt && alt.codes[i] !== code) notes.push('With ' + esc(P[C.sw[k]].n) + ' ' + onoff(!((cfg >> k) & 1)).toLowerCase() + ': ' + sigWords('scope', alt.codes[i], sk, P[i]) + '.');
    }
    if (mi >= 0 && !((C.mods[mi].ports >> i) & 1) && !sigIsOut(P[i].t)) notes.push('Behind the cover.');
    if (P[i].b) notes.push('Buried: each tool costs one more.');
    var words = sigWords('scope', code, sk, P[i]) + (sigIsOut(P[i].t) ? '. On the bench: “' + sigDevWord(sk, P[i], KS.coarse(code)) + '”' : '');
    rows.push('<tr data-tp="' + i + '"><th scope="row">' + esc(P[i].n) + '</th><td>' + (mi >= 0 ? esc(M[mi].name) : 'none') + '</td>' +
      '<td class="sig-exp">' + sigChipSVG('scope', code, 'Expected at ' + P[i].n + ': ' + sigWords('scope', code, sk, P[i]), 'chip-exp', sk) + ' <span>' + words + '</span></td><td>' + (notes.join(' ') || '') + '</td></tr>');
  });
  var NR = sigManRows(), tpN = Math.max(1, Math.ceil(rows.length / NR)), tp = ST ? Math.min(Math.max(0, ST.tp | 0), tpN - 1) : 0, shown = ST ? rows.slice(tp * NR, tp * NR + NR) : rows;
  var pager = ST && tpN > 1 ? '<div class="man-pager"><button class="btn small" data-act="man-tp" data-p="' + (tp - 1) + '"' + (tp ? '' : ' disabled') + '>Previous</button><span class="muted">Rows ' + (tp * NR + 1) + ' to ' +
    Math.min(rows.length, tp * NR + NR) + ' of ' + rows.length + '</span><button class="btn small" data-act="man-tp" data-p="' + (tp + 1) + '"' + (tp < tpN - 1 ? '' : ' disabled') + '>Next</button></div>' : '';
  page('tp', 'Test points', sec('Test point table', '<p>' + sigSwitchLine(rig, C, cfg) + '<span class="man-aside"> What every test point reads when nothing is wrong' + (C.sw.length ? ', with the switches set like this' : '') + '.</span></p>' +
    '<div class="sig-tablewrap"><table class="sig-tp"><thead><tr><th scope="col">Test point</th><th scope="col">Module</th><th scope="col">Healthy reading</th><th scope="col">Note</th></tr></thead><tbody>' + shown.join('') + '</tbody></table></div>' + pager, 'sig-man-tp'));
  // A sense rig: what a healthy system sounds, feels, smells and looks like at every sense point (the manual is where
  // healthy readings live; the bench never shows them).
  if (C.senses && ex.sensePoints) {
    var sv = (ex.settings[cfg] || ex.settings[C.cfg0]).senses, srows = '';
    ex.sensePoints.forEach(function (pt, x) {
      var where = pt.m !== undefined ? esc(M[pt.m].name) + ' <span class="muted">from outside</span>' : esc(P[pt.p].n);
      srows += '<tr data-sp="' + x + '"><th scope="row">' + where + '</th><td>' + esc(sigSenseName(sk, pt.s)) + '</td><td>' + esc(sigSenseWord(sk, pt.s, sv[x])) + '</td><td>' +
        (ex.free.indexOf(x) >= 0 ? 'Free: you notice it without trying.' : '1 test, ' + C.bill.time.sense + ' min.') + '</td></tr>';
    });
    page('senses', 'Senses', sec('What you can sense', '<p>' + sigSwitchLine(rig, C, cfg) + ' A healthy system sounds, feels, smells and looks like this. A sense needs no contact, so it works on buried and sealed parts, and heat and smell reach through a closed cover.</p>' +
      '<div class="sig-tablewrap"><table class="sig-tp sig-sp"><thead><tr><th scope="col">Where</th><th scope="col">Sense</th><th scope="col">Healthy reading</th><th scope="col">Cost</th></tr></thead><tbody>' + srows + '</tbody></table></div>', 'sig-man-senses'));
  }
  if (!ST) return pages.map(function (p) { return p.html; }).join('');
  var cur = pages.filter(function (p) { return p.id === ST.tab; })[0] || pages[0];
  return '<div class="man-tabs" role="group" aria-label="Manual pages">' + pages.map(function (p) {
    return '<button class="man-tab' + (p === cur ? ' on' : '') + '" data-act="man-tab" data-tab="' + p.id + '" aria-pressed="' + (p === cur ? 'true' : 'false') + '">' + p.label + '</button>';
  }).join('') + '</div><div class="man-page">' + cur.html + '</div>';
}
/* The briefing in two pages, so it never runs long on a phone: the job (the customer's words and the scene) and the
   bench (what can be seen now, and the work order). Whole when SIG_MAN_PAGED is off. g.briefTab keeps the page. */
function sigBriefPages(g, job, bench) {
  if (!SIG_MAN_PAGED || !bench) return job + bench;
  var t = g.briefTab === 'bench' ? 'bench' : 'job', act = g.T ? 'tree-brief-tab' : 'brief-tab';
  function tab(id, label) { return '<button class="man-tab' + (t === id ? ' on' : '') + '" data-act="' + act + '" data-tab="' + id + '" aria-pressed="' + (t === id ? 'true' : 'false') + '">' + label + '</button>'; }
  return '<div class="man-tabs" role="group" aria-label="Briefing pages">' + tab('job', 'The job') + tab('bench', 'On the bench') + '</div>' + (t === 'job' ? job : bench);
}
/* The result's Details in pages too (v93; it was one long scroll): what happened, the move, what else the fault affected,
   the score, the bill, and the shortest sure way. Whole when SIG_MAN_PAGED is off. g.detTab keeps the page.
   more is cut at its two fixed landmarks (the score list and the shortest-way line), so the callers stay as they are. */
var SIG_DET_TABS = { sum: 'What happened', move: 'The move', why: 'What it affected', nums: 'Score', bill: 'The bill', best: 'Shortest way' };
function sigDetailPages(g, lead, move, more) {
  if (!SIG_MAN_PAGED) return lead + move + more;
  var a = more.indexOf('<dl class="score">'), b = more.indexOf('<p class="muted sig-perfect">');
  if (a < 0 || b < a) { a = more.length; b = more.length; }
  var nums = more.slice(a, b), c = nums.indexOf('<section class="sig-bill"');
  if (c < 0) c = nums.length;
  var pages = [['sum', lead], ['move', move], ['why', more.slice(0, a)], ['nums', nums.slice(0, c)], ['bill', nums.slice(c)], ['best', more.slice(b)]].filter(function (p) { return !!String(p[1]).replace(/\s+/g, ''); });
  if (pages.length < 2) return lead + move + more;
  var cur = pages.filter(function (p) { return p[0] === g.detTab; })[0] || pages[0];
  return '<div class="man-tabs det-tabs" role="group" aria-label="Details pages">' + pages.map(function (p) {
    return '<button class="man-tab' + (p === cur ? ' on' : '') + '" data-act="det-tab" data-tab="' + p[0] + '" aria-pressed="' + (p === cur ? 'true' : 'false') + '">' + SIG_DET_TABS[p[0]] + '</button>';
  }).join('') + '</div>' + pages.map(function (p) { return '<div class="det-page"' + (p === cur ? '' : ' hidden') + '>' + p[1] + '</div>'; }).join('');   // every page stays in the markup, one shown
}
ACT['det-tab'] = function (el) {
  var g = app.screen === 'treeplay' ? app.tree : app.sig, t = el && el.getAttribute('data-tab');
  if (g && typeof t === 'string' && Object.prototype.hasOwnProperty.call(SIG_DET_TABS, t)) { g.detTab = t; render(); }
};
ACT['brief-tab'] = function (el) { var g = app.sig, t = el && el.getAttribute('data-tab'); if (g && (t === 'job' || t === 'bench')) { g.briefTab = t; render(); } };
ACT['tree-brief-tab'] = function (el) { var g = app.tree, t = el && el.getAttribute('data-tab'); if (g && (t === 'job' || t === 'bench')) { g.briefTab = t; render(); } };
var SIG_MAN_TABS = { overview: 1, notes: 1, blocks: 1, parts: 1, tp: 1, senses: 1 };
function sigManTab(t) { return typeof t === 'string' && Object.prototype.hasOwnProperty.call(SIG_MAN_TABS, t); }
ACT['man-tab'] = function (el) { var g = app.sig, t = el && el.getAttribute('data-tab'); if (g && sigManTab(t)) { sigManState(g).tab = t; render(); } };
ACT['man-part'] = function (el) { var g = app.sig, n = Number(el && el.getAttribute('data-i')); if (g && n >= 0 && n < 64 && n === Math.floor(n)) { sigManState(g).part = n; render(); } };
ACT['man-tp'] = function (el) { var g = app.sig, n = Number(el && el.getAttribute('data-p')); if (g && n >= 0 && n < 64 && n === Math.floor(n)) { sigManState(g).tp = n; render(); } };

/* ---------- screens ---------- */
function viewSigManual() {
  var g = app.sig, h = topBar();
  if (!g) {
    return h + '<header class="section"><h1>Service manual</h1><p class="lede">A manual comes with each service job. Open a job first.</p></header>' +
      '<div class="actions"><button class="btn tool" data-act="go" data-to="home">Play</button><button class="btn" data-act="go" data-to="service-guide">How to troubleshoot</button></div>';
  }
  h += '<header class="section"><p class="eyebrow">Service manual</p><h1>' + esc(g.rig.title) + '</h1>' +
    '<div class="actions"><button class="btn tool" data-act="sig-back">Back to the job</button><button class="btn" data-act="go" data-to="service-guide">How to troubleshoot</button></div></header>';
  return h + '<div class="sig-manual">' + sigManualHTML(g.rig, g.G.C, g.G.cfg, { state: sigManState(g) }) + '</div>';
}
function viewSigGuide() {
  var h = topBar() + '<header class="section"><h1>How to troubleshoot</h1><p class="lede">Real technicians go around a loop: look at what is wrong, guess a cause, work out what a reading would show if the guess were right, measure, and update the guess. The manual says what a working system reads. Your instruments say what this one reads.</p></header>';
  // One screen: the ideas as topics, one reading panel of fixed size (src/ui2.js fitTopics).
  var topics = [];
  function part(t, body) { topics.push(['t' + topics.length, t, body]); }
  // With a job on the bench, the examples speak that job's kind of system.
  var sk = app.sig ? app.sig.rig.skin : 'electric', W = sigW(sk), mt = app.sig ? sigToolWords(app.sig.rig, 'meter') : W.meter, sc = app.sig ? sigToolWords(app.sig.rig, 'scope') : W.scope;
  part('Start with the complaint', '<p class="lede">The customer tells you where the symptom shows, not where the cause is. Look at the ' + W.outs + ' first. They are free. Then read the manual and decide which readings disagree with it.</p>');
  part(sigCap(mt) + ' or ' + sc, '<p class="lede">' + sigCap(sigArt(mt)) + ' costs one test and gives the level: ' + sigAnd(W.levels.slice()).replace(' and ', ' or ') + '. ' + sigCap(sigArt(sc)) + ' costs two and gives the level and the pattern: ' +
    W.shapes.slice(0, 5).join(', ') + ' or ' + W.shapes[5] + '. Use the ' + mt + ' when only the level is in doubt. Use the ' + sc + ' when the pattern could have changed: ' +
    W.shapes[2] + ', ' + W.shapes[5] + ', ' + W.shapes[4] + ' or ' + W.shapes[3] + '. A buried point costs one more with either tool. A sealed one cannot be measured at all.</p>' +
    '<p class="sig-shapes">' + [8, 16, 17, 18, 19, 20, 21].map(function (c) { return '<span>' + sigChipSVG('scope', c, KS.sayCode(sk, c), 'chip-key', sk) + esc(KS.sayCode(sk, c)) + '</span>'; }).join('') + '</p>');
  part('Compare with the manual', '<p class="lede">A reading means nothing until you know what it reads when nothing is wrong. The test point table gives that value at the current switch setting. Flip a switch and the healthy values change with it, so read the table again.</p>');
  part('Split the system in half', '<p class="lede">In a long chain, measure near the middle. If the middle reads right, the fault is after it. If it reads wrong, the fault is that part or one before it. Each test halves what is left. It works badly where paths share a feed, so watch for branches.</p>');
  part('Trace the ' + W.unit, '<p class="lede">Follow the ' + W.unit + ' from where it starts toward the ' + W.outs.split(' and ')[0] + ' and find the first point where it stops, weakens or changes pattern. The fault is in the part just before that point, or in that part itself.</p>');
  part('Open the cover', '<p class="lede">A closed module only lets you reach its ports. Opening the cover costs one test, shows nothing by itself, and gives you every test point inside. Do it when your readings point into the module.</p>');
  part('Swap the module, or find the part', '<p class="lede">Swapping a whole module is fast and fixes the system if the fault is inside it. It counts as four tests (fewer for a module nested inside another), you never learn which part failed, and if the fault is outside, it counts as a wrong fix. Finding the part costs readings but tells you exactly what broke. That is what earns PROVEN.</p>');
  var shortName = sigModeName(sk, 'short').toLowerCase();
  part((sk === 'electric' ? 'A short' : sigCap(shortName) === 'Burst' ? 'A burst' : sigCap(shortName)) + ' drags its neighbors down', '<p class="lede">A part that is ' + shortName + ' gives nothing and pulls down the point that feeds it. Every other part fed from that point then sees one level less. So a healthy neighbor can read ' + W.levels[1] + ' while the bad part sits next to it. When two of the ' + W.outs.split(' and ')[0] + ' on one feed both look low, suspect something on that feed, not the ' + W.outs.split(' and ')[0] + '.</p>');
  part('Call your shot', '<p class="lede">Say what you expect before you measure. A reading you did not predict is only data. With Call your shot on, each ' + mt + ' or ' + sc + ' reading first asks what you expect there. If you expect a fault to show there, call the faulty reading, not the one in the manual. Calls change no tests and no stars. Prove a job at or under par with every call right and it earns a fourth mark: Every call right.</p>');
  part('Proven or hunch', '<p class="lede">When you fix a part, you also name what is wrong with it. If only that fault still fits everything you measured, the job is stamped Proven. If others still fit, it is a Hunch, even when you are right. Name the wrong fault on the right part and it is a Wrong diagnosis.</p>');
  part('Rule things out', '<p class="lede">Suspects, on the bench, lists every part that could explain what you saw at the start. To cross one off, pick the step that rules it out: a reading you could not have got if that part were the bad one. A guess does not count.</p>');
  part('So what was it?', '<p class="lede">After the fix, the customer asks what happened. Pick the answer that explains how the part you fixed caused the trouble they noticed. You get one try. On a job proven at or under par, the right answer earns your third star. Then the job’s card opens in your field manual.</p>');
  return h + fitTopics('svc-guide', topics, 'Ideas') + '<div class="actions"><button class="btn tool" data-act="go" data-to="home">Play</button>' + (app.sig ? '<button class="btn" data-act="sig-back">Back to the job</button>' : '') + '</div>';
}
SCREENS.manual = viewSigManual;
SCREENS['service-guide'] = viewSigGuide;
