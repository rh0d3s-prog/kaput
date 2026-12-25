/* remix: make a new job from one you have solved (#remix). The same system, in any shop, broken another way.
   Pick a solved written job, tap a part on the board, choose a fault for it (each choice says its par, or why it
   would not make a fair job), rename parts, set where switches start, write the complaint, check it, playtest it
   blind, copy its code or share it with players (src/ext/svc-players.js).
   The remix is an ordinary rig: exactly what a share code holds (KS.encode2), on the job's skin, so what is
   playtested is what is shared. A comeback link, an inspection, a time limit and the customer's questions belong to
   the original fault and its job text, so they are left out. The job's scene and manual do not travel either.
   State: app.rx = { set, id, rig, orig, fault, title, story, sel, lab, sheet, fc, pickSet, page, ask, dirty, drafted }.
   Drafts: save.x.remix = { drafts: [{ at, set, id, fault: [part, mode], names: { i: name }, on: { i: 0 | 1 }, title,
   story }] }, at most 6, read defensively: a draft is kept by reference to its job, and one whose job is gone or
   no longer fits is not shown. */
var RX_MAX_DRAFTS = 6, RX_SCAN_DRAFTS = 60, RX_PAGE = 6, RX_NAME = 16, RX_BUDGET = 200000;
function rxState() {
  if (!app.rx) app.rx = { set: '', id: '', rig: null, orig: null, fault: null, title: '', story: '', sel: -1, lab: null, sheet: '', fc: {}, pickSet: '', page: 0 };
  return app.rx;
}
function rxCopy(x) { return JSON.parse(JSON.stringify(x)); }
function rxOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function rxIsTree(j) { try { return !!window.KaputSignalContent.isTreeJob(j); } catch (e) { return true; } }
// Every written job with a flat system that the player has solved, by set, in the sets' own order.
function rxSolved() {
  var d = sigData(), out = [];
  sigSets().forEach(function (s) {
    var jobs = (s.jobs || []).filter(function (j) { return j && j.rig && !rxIsTree(j) && shellJobDone(sigGet(d.jobs, j.id) || (j.alias ? sigGet(d.jobs, j.alias) : null)); });
    if (jobs.length) out.push({ set: s, jobs: jobs });
  });
  return out;
}
function rxFindSolved(setId, id, all) {
  var out = null;
  (all || rxSolved()).forEach(function (e) { if (e.set.id === setId) e.jobs.forEach(function (j) { if (j.id === id) out = { set: e.set, job: j }; }); });
  return out;
}
// The job's system as a share code holds it, without what belongs to the original fault. { rig, orig: [part, mode] }, or null.
function rxBase(job) {
  try {
    var src = rxCopy(job.rig);
    if (src.fault && typeof src.fault[1] === 'string') src.fault[1] = KS.MODES.indexOf(src.fault[1]);
    var orig = src.fault ? [Number(src.fault[0]), Number(src.fault[1])] : null;
    delete src.kills; delete src.inspect; delete src.limit; delete src.questions; delete src.portions;
    var rig = KS.sanitize2(KS.decode2(KS.encode2(src)));
    if (!rig) return null;
    var skin = job.rig.skin || job.skin;
    if (typeof skin === 'string' && /^[a-z]{1,16}$/.test(skin) && rxOwn(SKIN_LABEL, skin)) rig.skin = skin;
    rig.fault = null;
    return { rig: rig, orig: orig };
  } catch (e) { return null; }
}
// The remix as it stands: the rig to check, play and share (fault and words set), or null with no fault picked.
function rxRig(st) {
  if (!st.rig || !st.fault) return null;
  var r = rxCopy(st.rig);
  r.fault = [st.fault[0], st.fault[1]];
  r.title = st.title || 'Untitled remix';
  r.story = st.story || '';
  return r;
}
function rxCheck(st) {
  var r = rxRig(st);
  if (!r) return null;
  try { return KS.validate(r, RX_BUDGET); } catch (e) { return { ok: false, errors: ['That fault could not be checked.'] }; }
}
// What breaking part i each way would give: [{ m, orig, ok, par }]. Worked out once per part, until the system changes.
function rxFaults(st, i) {
  if (rxOwn(st.fc, i)) return st.fc[i];
  var p = st.rig.parts[i], out = [];
  KS.modesFor(p.t, st.rig, KS.mainIns(p)).forEach(function (m) {   // the ordinary inputs only, as the engine's check counts them
    var e = { m: m, orig: !!(st.orig && st.orig[0] === i && st.orig[1] === m), ok: false, par: 0 };
    if (!e.orig) {
      try { var r = rxCopy(st.rig); r.fault = [i, m]; r.title = 'x'; var v = KS.validate(r, RX_BUDGET); e.ok = !!(v && v.ok); e.par = e.ok ? v.par : 0; } catch (err) { e.ok = false; }
    }
    out.push(e);
  });
  st.fc[i] = out;
  return out;
}
function rxDrafts() {
  var x = save.x.remix, out = [];
  if (!x || typeof x !== 'object' || !Array.isArray(x.drafts)) return out;
  // The solved jobs are worked out once, and a list far longer than Save draft ever writes is not read to its end.
  var all = null;
  for (var i = 0; i < x.drafts.length && i < RX_SCAN_DRAFTS && out.length < RX_MAX_DRAFTS; i++) {
    var d = x.drafts[i];
    if (!d || typeof d !== 'object' || typeof d.set !== 'string' || typeof d.id !== 'string' || d.set.length > 80 || d.id.length > 80) continue;
    if (!all) all = rxSolved();
    if (rxFindSolved(d.set, d.id, all)) out.push(d);
  }
  return out;
}
// Opens a job for remixing. Returns false when it cannot be (not solved, a deep system, a rig that does not encode).
function rxLoad(setId, id) {
  var f = rxFindSolved(setId, id), b = f ? rxBase(f.job) : null;
  if (!b) return false;
  var st = rxState(), c = sigJobCard(f.job);
  st.set = setId; st.id = id; st.rig = b.rig; st.orig = b.orig; st.fault = null; st.sel = -1; st.lab = null; st.sheet = ''; st.fc = {};
  st.title = String(c.title || 'Untitled').slice(0, 30) + ', again'; st.story = '';
  st.ask = ''; st.dirty = false; st.drafted = '';   // not saved: a question that is open, work since the last Save draft, the last drafted complaint
  return true;
}
function rxPartName(st, i) { return st.rig.parts[i] ? st.rig.parts[i].n : ''; }
function rxFaultWords(st) {
  if (!st.fault) return '';
  var p = st.rig.parts[st.fault[0]];
  return sigPN(st.rig, p.n) + ': ' + esc(sigModeName(st.rig.skin, st.fault[1], p).toLowerCase());
}

/* ---------- the screen ---------- */
function rxPanel(st, key, title, body) {
  var open = st.sheet === key;
  return (open ? '<div class="bm-back"></div>' : '') + '<section class="bm-panel bm-p-' + key + (open ? ' open' : '') + '" id="rx-' + key + '"' +
    (open ? ' data-dismissible="rx-sheet-close" role="dialog" aria-modal="true" aria-labelledby="rx-' + key + '-h"' : '') + '><div class="bm-panel-head"><h2 id="rx-' + key + '-h">' + title + '</h2>' +
    (open ? closeX('rx-sheet-close') : '') + '</div>' + body + '</section>';
}
function rxOpener(st, key, label, extra) {
  return '<button class="btn small bm-open" data-act="rx-sheet" data-k="' + key + '" aria-haspopup="dialog" aria-expanded="' + (st.sheet === key) + '" aria-controls="rx-' + key + '">' + label + (extra || '') + '</button>';
}
// Step 1: which solved job. Sets in a select (they grow with content), its solved jobs as tiles, six a page.
function rxStartHTML(st) {
  var all = rxSolved(), h = '<header class="section fit-head bm-head"><h1>Remix a job</h1><p class="lede fit-lede">Take a job you have solved and break the same system another way. It works in every shop.</p></header>';
  if (!all.length) {
    return h + '<section class="section bm-start"><p>Solve a job first. Every written job you solve can be remixed here.</p>' +
      '<div class="actions"><button class="btn tool" data-act="go" data-to="home">Find a job</button></div></section>';
  }
  var cur = null;
  all.forEach(function (e) { if (e.set.id === st.pickSet) cur = e; });
  if (!cur) { cur = all[0]; st.pickSet = cur.set.id; st.page = 0; }
  var pages = Math.max(1, Math.ceil(cur.jobs.length / RX_PAGE));
  st.page = Math.max(0, Math.min(pages - 1, st.page | 0));
  h += '<section class="section bm-start"><div class="field rx-set"><label for="rx-set">A job you have solved, from</label><select id="rx-set">';
  all.forEach(function (e) { h += '<option value="' + esc(e.set.id) + '"' + (e === cur ? ' selected' : '') + '>' + esc(e.set.title) + ' (' + e.jobs.length + ')</option>'; });
  h += '</select></div><div class="bm-cards">';
  cur.jobs.slice(st.page * RX_PAGE, st.page * RX_PAGE + RX_PAGE).forEach(function (j) {
    h += '<button class="btn bm-card" data-act="rx-job" data-set="' + esc(cur.set.id) + '" data-id="' + esc(j.id) + '">' + esc(sigJobCard(j).title) + '</button>';
  });
  h += '</div>';
  if (pages > 1) h += '<div class="actions rx-pager"><button class="btn small" data-act="rx-page" data-d="-1"' + (st.page ? '' : ' disabled') + '>Earlier</button><span class="muted">' + (st.page + 1) + ' of ' + pages + '</span>' +
    '<button class="btn small" data-act="rx-page" data-d="1"' + (st.page < pages - 1 ? '' : ' disabled') + '>Later</button></div>';
  var dr = rxDrafts();
  if (dr.length) {
    h += '<h3>Your drafts</h3><div class="bm-cards">';
    dr.forEach(function (d, i) { h += '<button class="btn bm-card" data-act="rx-open" data-i="' + i + '">' + esc(typeof d.title === 'string' && d.title ? d.title.slice(0, 40) : 'Untitled remix') + '</button>'; });
    h += '</div>';
  }
  return h + '</section>';
}
// A part's sheet: the faults it can have here, its name, and where a switch starts. Choosing a fault is the one act
// that commits; closing commits nothing, and a name typed is kept only by Rename.
function rxPartSheet(st, i) {
  var p = st.rig.parts[i], sk = st.rig.skin, list = rxFaults(st, i), h = '';
  if (list.length) {
    h += '<p class="muted">Break it one way. Par is the fewest tests that prove it.</p><div class="rx-faults" role="group" aria-label="Faults">';
    list.forEach(function (e) {
      var on = st.fault && st.fault[0] === i && st.fault[1] === e.m, why = e.orig ? 'the job you solved' : e.ok ? (e.par <= 1 ? 'too easy: par ' + e.par : 'par ' + e.par) : 'not fair here';
      h += '<button class="btn rx-fault' + (on ? ' on' : '') + '" data-act="rx-fault" data-m="' + e.m + '"' + (e.ok ? '' : ' aria-disabled="true"') + ' aria-pressed="' + (on ? 'true' : 'false') + '"><b>' + esc(sigModeName(sk, e.m, p)) + '</b><span>' + why + '</span></button>';
    });
    h += '</div>';
  } else h += '<p class="muted">This part cannot be the fault.</p>';
  h += '<div class="field bm-rename"><label for="rx-label">Its name</label><span class="bm-rename-row"><input id="rx-label" maxlength="' + RX_NAME + '" value="' + esc(typeof st.lab === 'string' ? st.lab : p.n) + '">' +
    '<button class="btn small" data-act="rx-rename">Rename</button></span></div>';
  if (p.t === 'switch') h += '<div class="bm-port"><b>Starts ' + (p.on ? 'on' : 'off') + '</b> <button class="btn small" data-act="rx-switch">Start it ' + (p.on ? 'off' : 'on') + '</button></div>';
  return fitSheet('rx-unpick', sigPN(st.rig, p.n), h, 'bm-block-sheet rx-part-sheet');
}
function rxMakerJob() {
  var st = rxState(), r = rxRig(st), v = r ? rxCheck(st) : null;
  return { st: { fault: st.fault, title: st.title, story: st.story }, A: r ? { ok: true, rig: r } : null, v: v };
}
function viewRemix() {
  var st = rxState(), h = topBar() + '<div class="bm-shop rx-shop' + (st.rig ? ' bm-live' : '') + '">';
  if (!st.rig) return h + rxStartHTML(st) + '</div>';
  if (['job', 'check'].indexOf(st.sheet) < 0) st.sheet = '';
  if (!(st.sel >= 0 && st.sel < st.rig.parts.length)) { st.sel = -1; st.lab = null; }
  var M = rxMakerJob(), v = M.v, good = !!(v && v.ok), board = '';
  // The system is drawn healthy and whole (an inspection with no fault), with the part to break outlined.
  try {
    var pr = rxCopy(st.rig); pr.inspect = 1; pr.fault = null; pr.title = st.title || 'Remix';
    var v0 = KS.validate(pr, RX_BUDGET);
    if (v0.C) board = sigBoardSVG({ rig: pr, G: KS.newGame(v0.C), src: { kind: 'maker' } }, { act: true, reveal: true, sel: st.sel >= 0 ? 'p' + st.sel : '', culprit: st.fault ? st.fault[0] : -1, culpritCls: 'bust' })
      .replace(/data-act="sig-sel"/g, 'data-act="rx-sel"');
  } catch (e) { board = ''; }
  var job = '<p class="rx-now">' + (st.fault ? '<b>Fault:</b> ' + rxFaultWords(st) : 'Tap a part on the board, then choose how it is broken.') + '</p>' +
    '<h3>The complaint</h3><div class="field"><label for="rx-title">Title</label><input id="rx-title" maxlength="40" value="' + esc(st.title) + '"></div>' +
    '<div class="field"><label for="rx-story">What the customer says</label><textarea id="rx-story" maxlength="200" rows="3">' + esc(st.story) + '</textarea></div>' +
    '<div class="actions"><button class="btn small" data-act="rx-draft"' + (good ? '' : ' disabled') + '>Draft it from what they would see</button></div>';
  var check = !st.fault ? '<p class="muted">Pick a fault first.</p>' : bmCheckHTML({ fault: st.fault, story: st.story }, M.A, v);
  h += '<header class="section fit-head bm-head"><div class="fit-head-row"><h1>Remix a job</h1><span class="bm-opens">' +
    rxOpener(st, 'job', 'Story', st.fault && !st.story ? ' <span class="bm-dot" aria-label="none yet">!</span>' : '') +
    rxOpener(st, 'check', good ? 'Fair' : 'Check', st.fault ? ' <span class="bm-dot' + (good ? ' ok' : '') + '" aria-hidden="true">' + (good ? '✓' : '!') + '</span>' : '') +
    '<button class="btn small quiet bm-reset" data-act="rx-reset">Another job</button></span></div>' +
    '<p class="lede fit-lede bm-lede">The system of a job you solved. Break a different part, or the same part another way.</p></header>';
  h += '<div class="bm-main rx-main"><div class="bm-benchcol"><div class="bm-board rx-board skin-' + esc(rxOwn(SKIN_LABEL, st.rig.skin) ? st.rig.skin : 'electric') + '">' + board + '</div>' +
    '<p class="bm-status" role="status">' + (st.fault ? '<b>Fault:</b> ' + rxFaultWords(st) + (good ? ' · par ' + v.par : ' · not a fair job yet') : 'No fault yet. Tap a part to break it.') + '</p>' +
    '<div class="actions bm-actions"><button class="btn tool" data-act="rx-play"' + (good ? '' : ' disabled') + '>Playtest it blind</button><button class="btn" data-act="rx-save">Save draft</button>' +
    '<button class="btn" data-act="rx-code"' + (good ? '' : ' disabled') + '>Copy its code</button>' +
    (typeof plyShareButton === 'function' ? plyShareButton(M.st, M.A, v) : '') +
    (window.KaputSheet ? '<button class="btn quiet" data-act="rx-text">Edit as text</button>' : '') + '</div></div>';
  h += '<div class="bm-side bm-side-r">' + rxPanel(st, 'job', 'Fault and story', job) + rxPanel(st, 'check', 'Check it', check) + '</div></div>';
  if (st.sel >= 0 || ['leave', 'redraft'].indexOf(st.ask) < 0) st.ask = '';
  if (st.sel >= 0) h += rxPartSheet(st, st.sel);
  // Two acts would throw work away, so each asks first. Closing the question does nothing.
  else if (st.ask === 'leave') h += fitSheet('rx-ask-close', 'Leave this remix?', '<p>It has changes that are not saved as a draft. Another job starts from the beginning.</p>' +
    '<div class="actions"><button class="btn tool" data-act="rx-leave-save">Save draft and go</button><button class="btn" data-act="rx-leave-yes">Go without saving</button><button class="btn" data-act="rx-ask-close">Stay here</button></div>', 'rx-ask-sheet');
  else if (st.ask === 'redraft') h += fitSheet('rx-ask-close', 'Replace what you wrote?', '<p>The draft goes in place of the complaint you typed.</p>' +
    '<div class="actions"><button class="btn tool" data-act="rx-draft-yes">Replace it</button><button class="btn" data-act="rx-ask-close">Keep mine</button></div>', 'rx-ask-sheet');
  else if (typeof plyShareSheet === 'function') h += plyShareSheet(M.st, M.A, v);
  return h + '</div>';
}
SCREENS.remix = viewRemix;
// Leaving by the browser's or the phone's Back closes the part's sheet and the Story and Check drawers as their x does
// (ui4.js dropPanels does not know them): a name typed and not kept by Rename goes with it, and nothing is open again,
// unasked, on the next visit. The remix itself stays.
AFTER_RENDER.push(function () {
  var st = app.rx;
  if (!st || typeof st !== 'object' || app.screen === 'remix') return;
  st.sel = -1; st.lab = null; st.sheet = ''; st.ask = '';
});
HOME_ROWS.push({ section: 'make', order: 42, html: function () {
  var n = 0;
  rxSolved().forEach(function (e) { n += e.jobs.length; });
  return rowButton('remix', 'Remix a job', 'Break a job you solved a new way.', n ? plural(n, 'job', 'jobs') + ' to remix' : 'Solve a job first');
} });
// A playtest is its own kind of job, so Leave comes back here and the record calls it what it is.
SIG_KINDS.remix = { label: function () { return 'Your remix · playtest'; }, logId: function () { return 'Remix playtest'; }, leave: 'remix' };

/* ---------- actions ---------- */
ON_CHANGE['rx-set'] = function (t) { var st = rxState(); st.pickSet = String(t.value || '').slice(0, 80); st.page = 0; render(); };
ACT['rx-page'] = function (el) { var st = rxState(); st.page = Math.max(0, (st.page | 0) + (el.getAttribute('data-d') === '1' ? 1 : -1)); render(); };
ACT['rx-job'] = function (el) {
  if (!rxLoad(String(el.getAttribute('data-set') || ''), String(el.getAttribute('data-id') || ''))) toast('That job cannot be remixed.');
  render();
};
function rxLeave(st) { st.rig = null; st.fault = null; st.sel = -1; st.lab = null; st.sheet = ''; st.fc = {}; st.ask = ''; st.dirty = false; }
// Another job: a remix changed since it was opened or last saved is asked about first (renamed parts, switch starts,
// the fault and the words live only here until Save draft).
ACT['rx-reset'] = function () {
  var st = rxState();
  if (st.rig && st.dirty) { st.sel = -1; st.lab = null; st.sheet = ''; st.ask = 'leave'; render(); return; }
  rxLeave(st); render();
};
ACT['rx-ask-close'] = function () { rxState().ask = ''; render(); };
ACT['rx-leave-yes'] = function () { var st = rxState(); if (st.ask !== 'leave') return; rxLeave(st); render(); };
ACT['rx-leave-save'] = function () {
  var st = rxState();
  if (st.ask !== 'leave' || !st.rig) return;
  var said = rxSaveDraft(st);
  if (!said) { st.ask = ''; render(); toast('That draft could not be saved.'); return; }
  rxLeave(st); render(); toast(said);
};
ACT['rx-sheet'] = function (el) {
  var st = rxState(), k = el && el.getAttribute('data-k');
  if (!st.rig || ['job', 'check'].indexOf(k) < 0) return;
  st.sheet = st.sheet === k ? '' : k;
  render();
  var d = rxDrawer();
  if (d) rxFocus(d.querySelector('.x-close'));
};
ACT['rx-sheet-close'] = function () {
  var st = rxState(), k = st.sheet, was = !!rxDrawer();
  st.sheet = ''; render();
  if (was && (k === 'job' || k === 'check') && typeof document.querySelector === 'function') rxFocus(document.querySelector('[data-act="rx-sheet"][data-k="' + k + '"]'));
};
/* On a phone the Story and Check drawers are sheets over the page (below 1040px, src/ext/maker.css), and the core's
   sheet focus (ui4.js FOCUS_SHEETS) does not know them. So here: the focus goes to the drawer's Close when it opens,
   Tab stays inside it, and the focus goes back to its opener when it closes. On a wide screen they are plain panels
   beside the board (their x is not drawn), and none of this runs. */
function rxDrawer() {
  try {
    var st = app.rx, el = st && st.rig && (st.sheet === 'job' || st.sheet === 'check') && app.screen === 'remix' ? document.getElementById('rx-' + st.sheet) : null;
    var x = el && typeof el.querySelector === 'function' ? el.querySelector('.x-close') : null;
    return x && typeof x.getClientRects === 'function' && x.getClientRects().length ? el : null;
  } catch (e) { return null; }
}
function rxFocus(el) { try { if (el && typeof el.focus === 'function' && (!el.getClientRects || el.getClientRects().length)) el.focus({ preventScroll: true }); } catch (e) { /* focus is a courtesy */ } }
try {
  document.addEventListener('keydown', function (e) {
    if (!e || e.key !== 'Tab' || e.defaultPrevented) return;
    var d = rxDrawer();
    // A sheet or the copy box over the drawer holds Tab itself (ui4.js).
    if (!d || copyBoxOpen() || ($app.querySelector && $app.querySelector('.fit-sheet-back:not([hidden])'))) return;
    var can = Array.prototype.filter.call(d.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'), function (x) { return x.getClientRects().length > 0; });
    if (!can.length) return;
    var at = can.indexOf(document.activeElement), to = null;
    if (at < 0) to = e.shiftKey ? can[can.length - 1] : can[0];
    else if (e.shiftKey && at === 0) to = can[can.length - 1];
    else if (!e.shiftKey && at === can.length - 1) to = can[0];
    if (to) { e.preventDefault(); to.focus({ preventScroll: true }); }
  });
} catch (e) { /* no document events here */ }
ACT['rx-sel'] = function (el) {
  var st = rxState(), m = /^p(\d+)$/.exec(String(el.getAttribute('data-s') || '')), i = m ? Number(m[1]) : -1;
  if (!st.rig || !(i >= 0 && i < st.rig.parts.length)) return;
  st.sel = i; st.lab = null; st.sheet = ''; st.ask = '';
  render();
};
ACT['rx-unpick'] = function () { var st = rxState(); st.sel = -1; st.lab = null; render(); };
ACT['rx-fault'] = function (el) {
  var st = rxState(), m = Number(el.getAttribute('data-m'));
  if (!st.rig || st.sel < 0) return;
  var e = rxFaults(st, st.sel).filter(function (x) { return x.m === m; })[0];
  if (!e) return;
  if (!e.ok) { toast(e.orig ? 'That is the job you solved. Pick another fault.' : 'Nothing in this system would tell that fault apart, so it is not a fair job.'); return; }
  st.fault = [st.sel, m]; st.sel = -1; st.lab = null; st.dirty = true;
  render();
};
ON_INPUT['rx-label'] = function (t) { rxState().lab = String(t.value || '').slice(0, RX_NAME); };
ACT['rx-rename'] = function () {
  var st = rxState();
  if (!st.rig || st.sel < 0 || typeof st.lab !== 'string') return;
  var n = st.lab.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, RX_NAME);
  if (!n) { toast('A part needs a name.'); return; }
  if (/[=,;|#:]/.test(n)) { toast('A name may not hold = , ; : # or |.'); return; }
  if (st.rig.parts.some(function (p, i) { return i !== st.sel && String(p.n).toLowerCase() === n.toLowerCase(); })) { toast('There is already a part called ' + n + '.'); return; }
  if (st.rig.parts[st.sel].n !== n) st.dirty = true;
  st.rig.parts[st.sel].n = n; st.lab = null;
  render();
};
ACT['rx-switch'] = function () {
  var st = rxState(), p = st.rig && st.rig.parts[st.sel];
  if (!p || p.t !== 'switch') return;
  p.on = p.on ? 0 : 1;
  st.fc = {};                                    // what is fair depends on where the switches start
  st.dirty = true;
  render();
};
ON_INPUT['rx-title'] = function (t) { var st = rxState(); st.title = String(t.value || '').slice(0, 40); st.dirty = true; };
ON_INPUT['rx-story'] = function (t) { var st = rxState(); st.story = String(t.value || '').slice(0, 200); st.dirty = true; };
function rxDraftStory(st) {
  var v = rxCheck(st);
  st.ask = '';
  if (!v || !v.ok || !v.C || !window.KaputBlocks) { render(); return; }
  try { st.story = String(window.KaputBlocks.draftStory(v.C, { fresh: true }) || '').slice(0, 200); st.drafted = st.story; st.dirty = true; } catch (e) { toast('No draft came out. Write it in your own words.'); }
  render();
}
// A complaint the player typed is not written over unasked; an earlier draft, untouched, is.
ACT['rx-draft'] = function () {
  var st = rxState(), v = rxCheck(st);
  if (!v || !v.ok || !v.C || !window.KaputBlocks) return;
  if (String(st.story || '').trim() && st.story !== st.drafted) { st.ask = 'redraft'; render(); return; }
  rxDraftStory(st);
};
ACT['rx-draft-yes'] = function () { var st = rxState(); if (st.ask === 'redraft' && st.rig) rxDraftStory(st); };
ACT['rx-play'] = function () {
  var st = rxState(), v = rxCheck(st);
  if (v && v.ok) sigStart(rxRig(st), { kind: 'remix' });
};
ACT['rx-code'] = function () {
  var st = rxState(), v = rxCheck(st);
  if (v && v.ok) copyText(KS.encode2(rxRig(st)), 'Code copied. Anyone can play it from the code.');
};
// The same system as a scenario file, opened in Write a scenario: there parts can be added, moved and renamed freely.
// With no fault picked yet, the text carries the fault of the job that was solved, as a line to change.
ACT['rx-text'] = function () {
  var st = rxState(), out = null;
  if (!st.rig || !window.KaputSheet || typeof wsSetText !== 'function') return;
  try {
    var r = rxCopy(st.rig);
    r.fault = st.fault ? [st.fault[0], st.fault[1]] : st.orig ? [st.orig[0], st.orig[1]] : null;
    r.title = st.title || 'Untitled remix'; r.story = st.story || '';
    // The shop line names the job's own shop when the file format knows it by that name and it means the same skin.
    var meta = {}, SH = window.KaputSheet.SHOPS || {};
    sigSets().forEach(function (s) { if (s.id === st.set) shellSetShops(s).forEach(function (id) { var p = shellShopOf(id), k = p ? String(p.name).toLowerCase() : ''; if (!meta.shop && rxOwn(SH, k) && SH[k] === r.skin) meta.shop = p.name; }); });
    out = r.fault && rxOwn(window.KaputSheet.SKIN_SHOP || {}, r.skin) ? window.KaputSheet.write(r, meta) : null;
    // Only text the reader takes back is handed over (a name with a comma, a bench the format has no word for).
    var back = out && out.text ? window.KaputSheet.read(out.text) : null;
    if (!back || (!back.ok && back.stage !== 'check')) out = null;
  } catch (e) { out = null; }
  if (!out || !out.text) { toast('This kind of job cannot be written as text yet.'); return; }
  // wsLoad asks before it replaces text the player already has in Write a scenario.
  // What the text form cannot hold is said, as it is for a pasted job code (src/ext/svc-write.js wsLostWords).
  var lostW = '';
  try { lostW = typeof wsLostWords === 'function' ? wsLostWords(out.lost) : ''; } catch (e) { lostW = ''; }
  var left = lostW ? ' Left out, as this form cannot hold it: ' + lostW + '.' : '';
  go('write');
  if (typeof wsLoad === 'function') wsLoad(out.text, st.fault ? 'Your remix as text.' + left + ' Change anything, then check it.' : 'The system as text, with the fault you solved.' + left + ' Change the fault line, then check it.', 'text');
};
// Saves the remix as a draft. Returns what to tell the player, or '' when it could not be saved.
function rxSaveDraft(st) {
  if (!st.rig) return '';
  var base = rxFindSolved(st.set, st.id), b = base ? rxBase(base.job) : null, names = {}, on = {};
  if (!b) return '';
  st.rig.parts.forEach(function (p, i) { if (p.n !== b.rig.parts[i].n) names[i] = p.n; if (p.t === 'switch' && !!p.on !== !!b.rig.parts[i].on) on[i] = p.on ? 1 : 0; });
  var x = save.x.remix && typeof save.x.remix === 'object' && !Array.isArray(save.x.remix) ? save.x.remix : {};
  // Saving the same remix again replaces its draft instead of adding a copy that pushes other drafts out.
  var all = rxDrafts(), same = function (d) { return !!d && d.set === st.set && d.id === st.id && d.title === st.title; };
  var dr = all.filter(function (d) { return !same(d); });
  var now = { at: Date.now(), set: st.set, id: st.id, fault: st.fault ? [st.fault[0], st.fault[1]] : null, names: names, on: on, title: st.title, story: st.story };
  // Say what the save replaced: an earlier, different draft with this title, or the oldest one when the list is full
  // (as Save it here does in Build a scenario).
  var what = function (d) { try { return JSON.stringify([d.fault || null, d.names || {}, d.on || {}, d.story || '']); } catch (e) { return ''; } };
  var over = all.some(function (d) { return same(d) && what(d) !== what(now); });
  dr.unshift(now);
  var last = dr.length > RX_MAX_DRAFTS ? dr[dr.length - 1] : null, dropped = last ? (typeof last.title === 'string' && last.title ? last.title.slice(0, 40) : 'Untitled remix') : '';
  x.drafts = dr.slice(0, RX_MAX_DRAFTS);
  save.x.remix = x;
  persist();
  st.dirty = false;
  return 'Draft saved.' + (over ? ' It replaces your earlier draft called "' + st.title + '".' : '') + (dropped ? ' "' + dropped + '", the oldest, made room.' : '');
}
ACT['rx-save'] = function () {
  var said = rxSaveDraft(rxState());
  if (said) toast(said);
};
ACT['rx-open'] = function (el) {
  var d = rxDrafts()[Number(el.getAttribute('data-i'))];
  if (!d || !rxLoad(d.set, d.id)) { toast('That draft cannot be opened.'); return; }
  var st = rxState(), P = st.rig.parts;
  function each(o, fn) { if (o && typeof o === 'object' && !Array.isArray(o)) Object.keys(o).forEach(function (k) { var i = Number(k); if (/^\d+$/.test(k) && i < P.length) fn(i, o[k]); }); }
  each(d.names, function (i, n) { if (typeof n === 'string' && n.trim()) P[i].n = n.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, RX_NAME) || P[i].n; });
  each(d.on, function (i, v) { if (P[i].t === 'switch') P[i].on = v ? 1 : 0; });
  if (typeof d.title === 'string') st.title = d.title.slice(0, 40);
  if (typeof d.story === 'string') st.story = d.story.slice(0, 200);
  // The fault is kept only if it is still one this part can have and still fair.
  if (Array.isArray(d.fault) && d.fault.length === 2) {
    var fi = Number(d.fault[0]), fm = Number(d.fault[1]);
    if (fi >= 0 && fi < P.length && fi === Math.floor(fi) && rxFaults(st, fi).some(function (e) { return e.m === fm && e.ok; })) st.fault = [fi, fm];
  }
  render();
};
