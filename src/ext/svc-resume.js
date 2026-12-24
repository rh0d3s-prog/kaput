/* resume: the day's one real try survives a reload, a closed tab or a phone that drops the page.

   Before this, the job of the day spent its one try the moment it opened (save.x.dstart): a reload, or a phone that
   let the tab go, left only a practice run. The engine is replayable (the same actions on the same board give the same
   game), so the try is kept as the list of actions made so far:

     save.x.dlive = { key: '2026-12-23', acts: [ { k: 'meter', p: 3 }, ... ], co: 0 | 1 }

   It is written after every draw while the real try is on the bench, and dropped when the day's result is recorded or
   the day is over. Opening today's job with a try kept and no bench in memory rebuilds the game from it, tests and
   wrong fixes included, so leaving is never a way to look first and start clean. A list that cannot be replayed (a
   damaged save, a changed board) is dropped and the run is practice, as it was before.

   The Garage daily and the shop daily keep the old rule. Jobs from a shop's list: the second half of this file. */
var RS_MAX = 300, rsLast = null;
function rsPrim(v) { return typeof v === 'number' ? isFinite(v) : typeof v === 'string' ? v.length <= 40 : typeof v === 'boolean'; }
// The action a step came from: its plain fields. What the engine added to the step (what was seen, what it cost) is
// read from the board again on replay and ignored as input.
function rsAct(s) {
  var a = {};
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  Object.keys(s).slice(0, 24).forEach(function (k) { if (!badKey(k) && rsPrim(s[k])) a[k] = s[k]; });
  return typeof a.k === 'string' ? a : null;
}
function rsRead() {
  var r = save.x.dlive;
  if (!r || typeof r !== 'object' || Array.isArray(r) || typeof r.key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(r.key) || !Array.isArray(r.acts) || r.acts.length > RS_MAX) return null;
  var acts = r.acts.map(rsAct);
  if (acts.some(function (a) { return !a; })) return null;
  return { key: r.key, acts: acts, co: r.co === 1 || r.co === true ? 1 : 0 };
}
function rsDrop() { if (save.x.dlive !== undefined) { delete save.x.dlive; rsLast = null; persist(); } }
// Today's real try can be picked up: one is kept, the day has no result, and no bench in memory holds it.
function rsCan(key) {
  try {
    var r = rsRead();
    return !!r && r.key === key && !sigGet(sigData().daily, key) && sigDayStarted('daily', key) && !sigDayLive('daily', key);
  } catch (e) { return false; }
}
// Rebuild the try. False when there is none, or it cannot be rebuilt (then it is dropped).
function rsResume() {
  var key = todayKey();
  if (!rsCan(key)) return false;
  var r = rsRead(), ok = true, g = null;
  try {
    if (!sigStart(sigDailyFor(key).rig, { kind: 'daily', key: key, practice: false })) ok = false;
    g = app.sig;
    for (var i = 0; ok && i < r.acts.length; i++) if (!KS.act(g.G, r.acts[i])) ok = false;
    if (ok && (g.G.solved || g.G.failed)) ok = false;       // a kept try is never a finished one
  } catch (e) { ok = false; }
  if (!ok) { app.sig = null; rsDrop(); return false; }
  g.coached = !!r.co;
  if (r.acts.length) g.drawer = '';
  rsLast = JSON.stringify(r.acts);
  toast(r.acts.length ? 'Back to today’s job, where you left it.' : 'Back to today’s job.');
  render();
  return true;
}
(function () {
  var open = ACT['sig-daily'];
  ACT['sig-daily'] = function (el) { if (!rsResume()) open(el); };
})();
AFTER_RENDER.push(function () {
  var g = app.sig, key = todayKey(), r;
  if (g && g.G && g.src && g.src.kind === 'daily' && !g.src.practice && g.src.key === key && !g.recorded && !g.G.solved && !g.G.failed) {
    var acts = (g.G.steps || []).map(rsAct).filter(function (a) { return !!a; }).slice(0, RS_MAX), sig = JSON.stringify(acts) + (g.coached ? '+' : '');
    if (sig !== rsLast || save.x.dlive === undefined) { save.x.dlive = { key: key, acts: acts, co: g.coached ? 1 : 0 }; rsLast = sig; persist(); }
    return;
  }
  if (save.x.dlive === undefined) return;
  r = rsRead();
  var done = false;
  try { done = !!r && !!sigGet(sigData().daily, r.key); } catch (e) { done = false; }
  if (!r || r.key !== key || done) rsDrop();
});

/* The same for a job from a shop's list (v89): leaving it, or losing the page, keeps the bench. Before this a set job
   was a new game every time it was opened, so a new job could be looked over freely and then recorded at three stars.

     save.x.blive = { '<set>/<id>': { acts: [...], co: 0 | 1, at: <ms>, x: { calls, sus } } }   the last RS_JOBS jobs

   x holds what lives beside the engine's steps: the calls made with Call your shot and the suspects crossed off.
   RS_JOBS is more than there are jobs, on purpose: with a small one, a job looked over could be pushed out by
   touching a few others. Known and left: a second tab opened before the first one tests (its bench in memory is
   older), a private window, and a progress code taken before the look.

   Not lessons (the guide walks them from the start). Deep systems: see rsTree below. A job with nothing done yet
   keeps nothing (unless the Coach was turned on). The entry goes when the job ends; a comeback still waiting for its
   second visit has not ended. */
var RS_JOBS = 500;
function rsHas(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function rsExtra(x) {
  var out = { calls: {}, sus: { x: {}, right: 0, wrong: 0 } };
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  var n99 = function (v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(99, Math.floor(v)) : 0; };
  var c = x.calls && typeof x.calls === 'object' && !Array.isArray(x.calls) ? x.calls : {};
  Object.keys(c).slice(0, RS_MAX).forEach(function (k) {
    var e = c[k];
    if (/^\d{1,4}$/.test(k) && e && typeof e === 'object' && typeof e.v === 'number' && isFinite(e.v)) out.calls[k] = { v: e.v, right: e.right === true };
  });
  var s = x.sus && typeof x.sus === 'object' && !Array.isArray(x.sus) ? x.sus : {}, sx = s.x && typeof s.x === 'object' && !Array.isArray(s.x) ? s.x : {};
  Object.keys(sx).slice(0, 64).forEach(function (k) { if (!badKey(k) && k.length <= 40 && typeof sx[k] === 'number' && isFinite(sx[k])) out.sus.x[k] = sx[k]; });
  out.sus.right = n99(s.right); out.sus.wrong = n99(s.wrong);
  return out;
}
function rsExtraOf(g) { return rsExtra({ calls: g.calls, sus: g.frSus }); }
function rsJobKey(src) { return src && src.kind === 'job' && typeof src.set === 'string' && typeof src.id === 'string' && src.set !== ACAD_SET && !badKey(src.set) && !badKey(src.id) ? src.set + '/' + src.id : ''; }
function rsJobs() {
  var r = save.x.blive, out = {};
  if (!r || typeof r !== 'object' || Array.isArray(r)) return out;
  Object.keys(r).slice(0, RS_JOBS).forEach(function (k) {
    var e = r[k];
    if (badKey(k) || k.length > 120 || !e || typeof e !== 'object' || !Array.isArray(e.acts) || e.acts.length > RS_MAX) return;
    var co = e.co === 1 || e.co === true ? 1 : 0;
    if (!e.acts.length && !co) return;
    var acts = e.acts.map(rsAct);
    if (acts.some(function (a) { return !a; })) return;
    out[k] = { acts: acts, co: co, x: rsExtra(e.x), at: typeof e.at === 'number' && isFinite(e.at) && e.at > 0 ? e.at : 0 };
    if (typeof e.cur === 'number' && e.cur >= 0 && e.cur < 64 && e.cur === Math.floor(e.cur)) out[k].cur = e.cur;
  });
  return out;
}
function rsJobsStore(m) {
  var ks = Object.keys(m).sort(function (a, b) { return m[b].at - m[a].at; }).slice(0, RS_JOBS), out = {};
  ks.forEach(function (k) { out[k] = m[k]; });
  if (ks.length) save.x.blive = out; else delete save.x.blive;
  persist();
}
function rsJobKept(src) { var k = rsJobKey(src); return k ? rsJobs()[k] || null : null; }
(function () {
  var open = ACT['sig-job'];
  ACT['sig-job'] = function (el) {
    open(el);
    var g = app.sig, key = g && app.screen === 'sigplay' ? rsJobKey(g.src) : '', e = key ? rsJobs()[key] : null, ok = true;
    if (!e || g.T || g.G.steps.length) return;
    try {
      for (var i = 0; ok && i < e.acts.length; i++) if (!KS.act(g.G, e.acts[i])) ok = false;
      if (ok && (g.G.solved || g.G.failed) && g.G.verdict !== 'comeback') ok = false;
    } catch (x) { ok = false; }
    if (!ok) { var m = rsJobs(); delete m[key]; rsJobsStore(m); rsJobLast2[0] = ''; open(el); return; }   // not replayable: a new game
    g.coached = !!e.co;
    if (e.acts.length) g.drawer = '';                     // nothing done yet: the briefing opens as on any first look
    // A call is right when it matches the reading it was made for: worked out again, never taken from the save.
    g.calls = {};
    g.G.steps.forEach(function (st) { var c = st && rsHas(e.x.calls, String(st.n)) ? e.x.calls[String(st.n)] : null; if (c) g.calls[st.n] = { v: c.v, right: c.v >= 0 && c.v === st.val }; });
    if (Object.keys(e.x.sus.x).length || e.x.sus.right || e.x.sus.wrong) g.frSus = { x: e.x.sus.x, right: e.x.sus.right, wrong: e.x.sus.wrong, pick: '' };
    rsJobLast2[0] = rsJobSig(key, g);
    if (e.acts.length) toast('Back where you left this job.');
    render();
  };
})();
// A deep system (src/ext/tree.js) keeps its bench the same way. Only what changes the job is kept: free moves
// between boards (up, and entering a unit already opened) are left out and made again on replay, each action going
// to the board it names, and the board on screen is kept beside the list (cur). With the moves in the list, walking
// up and down could fill it and freeze it before a wrong fix. Calls and cross-offs are not kept (other shapes there).
function rsTree(g) { return !!(g && g.T && g.G && Array.isArray(g.G.actions)); }
function rsTreeStep(s) { return !!s && s.k !== 'up' && !(s.k === 'enter' && s.free); }
(function () {
  var open = ACT['sig-job'];
  ACT['sig-job'] = function (el) {
    open(el);
    var g = app.screen === 'treeplay' ? app.tree : null, key = rsTree(g) ? rsJobKey(g.src) : '', e = key ? rsJobs()[key] : null, ok = true;
    if (!e || g.G.actions.length) return;
    try {
      for (var i = 0; ok && i < e.acts.length; i++) {
        var a = e.acts[i];
        if (typeof a.b === 'number' && g.G.cur !== a.b && !treeNav(g, a.b)) ok = false;
        else if (!KL.act(g.G, a)) ok = false;
      }
      if (ok && (g.G.solved || g.G.failed)) ok = false;
      if (ok && typeof e.cur === 'number' && g.G.cur !== e.cur) treeNav(g, e.cur);   // an odd board number: stay put
    } catch (x) { ok = false; }
    if (!ok) { var m = rsJobs(); delete m[key]; rsJobsStore(m); rsJobLast2[1] = ''; app.tree = null; open(el); return; }
    g.coached = !!e.co;
    if (e.acts.length) { g.drawer = ''; toast('Back where you left this job.'); }
    rsJobLast2[1] = rsJobSig(key, g);
    render();
  };
})();
function rsJobActs(g) { return (rsTree(g) ? (g.G.steps || []).filter(rsTreeStep) : (g.G.steps || [])).map(rsAct).filter(function (a) { return !!a; }); }
function rsJobSig(key, g) { return key + JSON.stringify(rsJobActs(g)) + (rsTree(g) ? '@' + g.G.cur : JSON.stringify(rsExtraOf(g))) + (g.coached ? '+' : ''); }
// Two benches can be in memory, the flat one (app.sig) and a deep system (app.tree): slot 0 and slot 1.
var rsJobPrev2 = [null, null], rsJobLast2 = ['', ''];
function rsJobWatch(slot, g) {
  var key = g && g.G && (slot ? rsTree(g) : !g.T) ? rsJobKey(g.src) : '', m, prev = rsJobPrev2[slot];
  // The bench that was on screen last time has gone (Leave, or another job opened over it): if it was recorded on
  // the way out, as a comeback left waiting is, its entry goes too.
  if (prev && prev !== g) {
    var pk = prev.recorded ? rsJobKey(prev.src) : '';
    rsJobPrev2[slot] = null;
    if (pk && save.x.blive !== undefined) { m = rsJobs(); if (m[pk]) { delete m[pk]; rsJobsStore(m); } }
  }
  if (!key) return;
  rsJobPrev2[slot] = g;
  var done = g.recorded || ((g.G.solved || g.G.failed) && g.G.verdict !== 'comeback');
  if (done) { if (save.x.blive !== undefined) { m = rsJobs(); if (m[key]) { delete m[key]; rsJobsStore(m); } } rsJobLast2[slot] = ''; return; }
  var acts = rsJobActs(g);
  if ((!acts.length && !g.coached) || acts.length > RS_MAX) return;   // past the cap the last full bench stays kept
  var sig = rsJobSig(key, g);
  if (sig === rsJobLast2[slot]) return;
  m = rsJobs(); m[key] = { acts: acts, co: g.coached ? 1 : 0, x: rsTree(g) ? rsExtra(null) : rsExtraOf(g), at: Date.now() };
  if (rsTree(g)) m[key].cur = g.G.cur;
  rsJobsStore(m); rsJobLast2[slot] = sig;
}
AFTER_RENDER.push(function () { rsJobWatch(0, app.sig); rsJobWatch(1, app.tree); });