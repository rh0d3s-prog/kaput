/* resume: the day's one real try survives a reload, a closed tab or a phone that drops the page.

   Before this, the job of the day spent its one try the moment it opened (save.x.dstart): a reload, or a phone that
   let the tab go, left only a practice run. The engine is replayable (the same actions on the same board give the same
   game), so the try is kept as the list of actions made so far:

     save.x.dlive = { key: '2026-12-23', acts: [ { k: 'meter', p: 3 }, ... ], co: 0 | 1 }

   It is written after every draw while the real try is on the bench, and dropped when the day's result is recorded or
   the day is over. Opening today's job with a try kept and no bench in memory rebuilds the game from it, tests and
   wrong fixes included, so leaving is never a way to look first and start clean. A list that cannot be replayed (a
   damaged save, a changed board) is dropped and the run is practice, as it was before.

   Jobs from a shop's list: the second part of this file. The Garage daily and the shop daily: the third. Then Start
   over, and what happens when another tab is ahead of this one. */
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
  return { key: r.key, acts: acts, co: r.co === 1 || r.co === true ? 1 : 0, x: rsExtra(r.x), full: r.full === 1 ? 1 : 0 };
}
function rsDrop() { if (save.x.dlive !== undefined) { delete save.x.dlive; rsLast = null; persist(); } }
// Today's real try can be picked up: one is kept, the day has no result, and no bench in memory holds it.
function rsCan(key) {
  try {
    var r = rsRead();
    return !!r && !r.full && r.key === key && !sigGet(sigData().daily, key) && sigDayStarted('daily', key) && !sigDayLive('daily', key);
  } catch (e) { return false; }
}
// Rebuild the try. False when there is none, or it cannot be rebuilt (then it is dropped).
function rsResume() {
  var key = todayKey();
  if (!rsCan(key)) return false;
  sigSettle();                                            // a comeback waiting on the bench is recorded first
  if (!rsCan(key)) return false;
  var r = rsRead(), ok = true, g = null;
  try {
    if (!sigStart(sigDailyFor(key).rig, { kind: 'daily', key: key, practice: false })) ok = false;
    g = app.sig;
    for (var i = 0; ok && i < r.acts.length; i++) if (!KS.act(g.G, r.acts[i])) ok = false;
    if (ok && (g.G.solved || g.G.failed) && g.G.verdict !== 'comeback') ok = false;   // never a finished one; a comeback waiting has not ended
  } catch (e) { ok = false; }
  if (!ok) { app.sig = null; rsDrop(); return false; }
  g.coached = !!r.co;
  if (r.acts.length) g.drawer = '';
  rsPutExtra(g, r.x);
  // sigStart drew the clean bench, and that draw kept an empty list over the real one: the draw below writes the
  // rebuilt list back (rsLast empty, so it is never taken as already written).
  rsLast = null;
  toast(r.acts.length ? 'Back to today’s job, where you left it.' : 'Back to today’s job.');
  render();
  return true;
}
(function () {
  var open = ACT['sig-daily'];
  ACT['sig-daily'] = function (el) {
    var g = app.sig;
    // A comeback still waiting on the bench is the try: back to it, not on to a practice run.
    if (g && g.src && g.src.kind === 'daily' && g.src.key === todayKey() && rsDayOn(g)) { go('sigplay'); return; }
    if (!rsResume()) open(el);
  };
})();
AFTER_RENDER.push(function () {
  var g = app.sig, key = todayKey(), r;
  if (g && g.G && g.src && g.src.kind === 'daily' && rsDayOn(g) && g.src.key === key) {
    var acts = rsDayActs(g), sig = rsDaySig(g);
    if (sig !== rsLast || save.x.dlive === undefined) { save.x.dlive = rsDayEntry(key, g); rsLast = sig; persist(); }
    return;
  }
  if (save.x.dlive === undefined) return;
  r = rsRead();
  var done = false;
  try { done = !!r && !!sigGet(sigData().daily, r.key); } catch (e) { done = false; }
  if (!r || r.key < key || done) rsDrop();             // a later day's try (the clock was ahead) waits for its day
});

/* The same for a job from a shop's list (v89): leaving it, or losing the page, keeps the bench. Before this a set job
   was a new game every time it was opened, so a new job could be looked over freely and then recorded at three stars.

     save.x.blive = { '<set>/<id>': { acts: [...], co: 0 | 1, at: <ms>, x: { calls, sus } } }   the last RS_JOBS jobs

   x holds what lives beside the engine's steps: the calls made with Call your shot and the suspects crossed off.
   RS_JOBS is more than there are jobs, on purpose: with a small one, a job looked over could be pushed out by
   touching a few others. Known and left: a private window, and a progress code taken before the look (no server
   to hold the record; it is the player's own).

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
  Object.keys(sx).slice(0, 64).forEach(function (k) { if (/^\d{1,3}(:\d{1,3})?$/.test(k) && typeof sx[k] === 'number' && isFinite(sx[k])) out.sus.x[k] = sx[k]; });   // a part, or board:part
  out.sus.right = n99(s.right); out.sus.wrong = n99(s.wrong);
  return out;
}
function rsExtraOf(g) { return rsExtra({ calls: g.calls, sus: g.frSus }); }
// A flat bench's real try that has not ended (a comeback waiting for its second visit has not).
function rsDayOn(g) { return !!g && !!g.G && !g.T && !!g.src && !g.src.practice && !g.recorded && (!(g.G.solved || g.G.failed) || g.G.verdict === 'comeback'); }
function rsDayActs(g) { return (g.G.steps || []).map(rsAct).filter(function (a) { return !!a; }); }
// Past RS_MAX steps the list is not kept any longer: the entry says only that the try is spent (full), so a reload
// then gives a practice run. Kept short, a list cut off at the cap would lose every wrong fix made after it.
function rsDayEntry(key, g) {
  var acts = rsDayActs(g), over = acts.length > RS_MAX, e = { key: key, acts: over ? [] : acts, co: g.coached ? 1 : 0, x: over ? rsExtra(null) : rsExtraOf(g) };
  if (over) { e.full = 1; rsCap(g); }
  return e;
}
// Another tab's kept list against this tab's bench: behind when the kept one is different and no shorter.
// Three hundred steps is far past any real job (the stars went long before): the job is out of time. A flat bench
// is handed back, which records it, so the list never has to be cut short. A deep system has no hand-back: its
// kept bench is let go (see rsJobWatch) and the clean run ends if a wrong fix or a hint was in it.
function rsCap(g) {
  if (g.rsCapped) return;
  g.rsCapped = 1;
  try { if (!g.shOld && !g.shHad && !g.src.again && g.src.kind === 'job' && (g.G.wrong > 0 || g.G.hints > 0) && shData().run > 0) { shData().run = 0; persist(); } } catch (e) { /* the run is a courtesy */ }
  rsCapEnd(g);
}
// Tried again on every draw until it is done: leaving the screen before the timer runs is no way out.
function rsCapEnd(g) {
  if (g.T || g.rsCapT || typeof setTimeout !== 'function') return;
  g.rsCapT = 1;
  setTimeout(function () {
    g.rsCapT = 0;
    if (app.sig !== g || g.recorded || (g.G.C && g.G.C.inspect)) return;
    if (g.G.verdict === 'comeback') { sigSettle(); render(); return; }      // a comeback waiting: recorded as one
    if (g.G.solved || g.G.failed || app.screen !== 'sigplay') return;
    g.endArm = 'giveup'; ACT['sig-giveup-yes'](null);
    toast('Three hundred steps: out of time. The job was handed back.');
  }, 0);
}
AFTER_RENDER.push(function () { var g = app.sig; if (g && g.rsCapped && !g.T && !g.recorded) rsCapEnd(g); });
function rsBehind(e, mine) { return !!e && (!!e.full || (JSON.stringify(e.acts) !== JSON.stringify(mine) && e.acts.length >= mine.length)); }
function rsDaySig(g) { return JSON.stringify(rsDayActs(g)) + JSON.stringify(rsExtraOf(g)) + (g.coached ? '+' : ''); }
// What lives beside the steps on a flat bench, put back after a replay. A call is right when it matches the reading
// it was made for: worked out again, never taken from the save. The hint just asked for is shown again.
function rsPutExtra(g, x) {
  g.calls = {};
  g.G.steps.forEach(function (st) { var c = st && rsHas(x.calls, String(st.n)) ? x.calls[String(st.n)] : null; if (c) g.calls[st.n] = { v: c.v, right: c.v >= 0 && c.v === st.val }; });
  if (Object.keys(x.sus.x).length || x.sus.right || x.sus.wrong) g.frSus = { x: x.sus.x, right: x.sus.right, wrong: x.sus.wrong, pick: '' };
  var last = g.G.steps[g.G.steps.length - 1];
  if (last && last.k === 'hint' && last.a && typeof last.a === 'object' && !g.G.solved && !g.G.failed) g.hint = last.a;
}
function rsJobKey(src) { return src && src.kind === 'job' && typeof src.set === 'string' && typeof src.id === 'string' && src.set !== ACAD_SET && !badKey(src.set) && !badKey(src.id) ? src.set + '/' + src.id : ''; }
function rsJobs() {
  var r = save.x.blive, out = {};
  if (!r || typeof r !== 'object' || Array.isArray(r)) return out;
  Object.keys(r).slice(0, RS_JOBS).forEach(function (k) {
    var e = r[k];
    if (badKey(k) || k.length > 120 || !e || typeof e !== 'object' || !Array.isArray(e.acts) || e.acts.length > RS_MAX) return;
    var co = e.co === 1 || e.co === true ? 1 : 0;
    var ag = e.ag === 1 || e.ag === true ? 1 : 0;
    if (!e.acts.length && !co && !ag) return;
    var acts = e.acts.map(rsAct);
    if (acts.some(function (a) { return !a; })) return;
    out[k] = { acts: acts, co: co, x: rsExtra(e.x), at: typeof e.at === 'number' && isFinite(e.at) && e.at > 0 ? e.at : 0 };
    if (ag) out[k].ag = 1;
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
    if (!ok) { var m = rsJobs(); delete m[key]; rsJobsStore(m); rsJobLast2[0] = ''; if (app.sig === g) app.sig = null; open(el); return; }   // not replayable: a new game (the half-replayed bench is dropped, never settled)
    g.coached = !!e.co;
    if (e.acts.length) g.drawer = '';                     // nothing done yet: the briefing opens as on any first look
    if (e.ag) g.src.again = true;
    rsPutExtra(g, e.x);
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
    if (e.ag) g.src.again = true;
    rsTreePutSus(g, e.x);
    if (e.acts.length) { g.drawer = ''; toast('Back where you left this job.'); }
    rsJobLast2[1] = rsJobSig(key, g);
    render();
  };
})();
function rsJobActs(g) { return (rsTree(g) ? (g.G.steps || []).filter(rsTreeStep) : (g.G.steps || [])).map(rsAct).filter(function (a) { return !!a; }); }
function rsJobSig(key, g) { return key + JSON.stringify(rsJobActs(g)) + (rsTree(g) ? '@' + g.G.cur + JSON.stringify(rsTreeSus(g)) : JSON.stringify(rsExtraOf(g))) + (g.coached ? '+' : '') + (g.src.again ? '!' : ''); }
// A deep system's cross-offs name the step that ruled a part out. The free moves are not kept, so the steps count
// differently after a replay: a cross-off is kept as the place of its step among the kept ones, and put back as that
// step's new number. One whose step is not kept is dropped.
function rsTreeSus(g) {
  var out = rsExtra({ sus: g.frSus }), kept = (g.G.steps || []).filter(rsTreeStep), x = {};
  Object.keys(out.sus.x).forEach(function (k) { for (var i = 0; i < kept.length; i++) if (kept[i].n === out.sus.x[k]) { x[k] = i + 1; return; } });
  out.sus.x = x;
  return out;
}
function rsTreePutSus(g, e) {
  var kept = (g.G.steps || []).filter(rsTreeStep), x = {};
  Object.keys(e.sus.x).forEach(function (k) { var s = kept[e.sus.x[k] - 1]; if (s && typeof s.n === 'number') x[k] = s.n; });
  if (Object.keys(x).length || e.sus.right || e.sus.wrong) g.frSus = { x: x, right: e.sus.right, wrong: e.sus.wrong, pick: '' };
}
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
  if (!acts.length && !g.coached && !g.src.again) return;
  // Past the cap the list is let go: what is kept is a clean bench marked as played again, never a list cut short.
  var over = acts.length > RS_MAX;
  if (over) { acts = []; rsCap(g); }
  var sig = over ? key + '#over' : rsJobSig(key, g);
  if (sig === rsJobLast2[slot]) return;
  m = rsJobs(); m[key] = { acts: acts, co: g.coached ? 1 : 0, x: over ? rsExtra(null) : rsTree(g) ? rsTreeSus(g) : rsExtraOf(g), at: Date.now() };
  if (g.src.again || over) m[key].ag = 1;
  if (rsTree(g)) m[key].cur = g.G.cur;
  rsJobsStore(m); rsJobLast2[slot] = sig;
}
AFTER_RENDER.push(function () { rsJobWatch(0, app.sig); rsJobWatch(1, app.tree); });

/* The Garage daily and a shop's daily (v92): the same as the job of the day. Each has its own gate in save.x.dstart
   ('gdaily', 'shpday-<shop>'), and the try is kept under that name:

     save.x.dlive2 = { 'gdaily': { key, acts, co, x }, 'shpday-plumbing': { ... } }

   Only today's try is kept. It goes when the day has a result or is over. */
function rsGate(src) {
  if (!src || typeof src.key !== 'string') return '';
  if (src.kind === 'gdaily') return 'gdaily';
  return src.kind === 'shpday' && typeof src.shop === 'string' && /^[a-z0-9-]{1,40}$/.test(src.shop) ? 'shpday-' + src.shop : '';
}
function rsDays() {
  var r = save.x.dlive2, out = {};
  if (!r || typeof r !== 'object' || Array.isArray(r)) return out;
  Object.keys(r).slice(0, 64).forEach(function (k) {
    var e = r[k];
    if (!/^(gdaily|shpday-[a-z0-9-]{1,40})$/.test(k) || !e || typeof e !== 'object' || typeof e.key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(e.key) || !Array.isArray(e.acts) || e.acts.length > RS_MAX) return;
    var acts = e.acts.map(rsAct);
    if (acts.some(function (a) { return !a; })) return;
    out[k] = { key: e.key, acts: acts, co: e.co === 1 || e.co === true ? 1 : 0, x: rsExtra(e.x) };
    if (e.full === 1) out[k].full = 1;
  });
  return out;
}
function rsDaysStore(m) { if (Object.keys(m).length) save.x.dlive2 = m; else delete save.x.dlive2; persist(); }
function rsDayDone(gate, key) {
  try {
    if (gate === 'gdaily') return !!gdData().days[key];
    var D = shpData()[gate.slice(7)];
    return !!(D && D[key]);
  } catch (e) { return true; }
}
function rsDayLive(gate, key) { var g = app.sig; return !!(g && rsGate(g.src) === gate && g.src.key === key && rsDayOn(g)); }   // a comeback waiting counts
// Today's real try at this daily can be picked up.
function rsDayCan(gate, key) {
  try {
    var e = rsDays()[gate];
    return !!e && !e.full && e.key === key && key === todayKey() && !rsDayDone(gate, key) && sigDayStarted(gate, key) && !rsDayLive(gate, key);
  } catch (x) { return false; }
}
var rsDayLast = '';
function rsDayResume(gate, key, rig, src) {
  if (!rsDayCan(gate, key)) return false;
  sigSettle();
  if (!rsDayCan(gate, key)) return false;
  var e = rsDays()[gate], ok = true, g = null;
  try {
    if (!sigStart(JSON.parse(JSON.stringify(rig)), src)) ok = false;
    g = app.sig;
    for (var i = 0; ok && i < e.acts.length; i++) if (!KS.act(g.G, e.acts[i])) ok = false;
    if (ok && (g.G.solved || g.G.failed) && g.G.verdict !== 'comeback') ok = false;
  } catch (x) { ok = false; }
  if (!ok) { app.sig = null; var m = rsDays(); delete m[gate]; rsDaysStore(m); rsDayLast = ''; return false; }
  g.coached = !!e.co;
  if (e.acts.length) g.drawer = '';
  rsPutExtra(g, e.x);
  rsDayLast = '';                                         // as rsResume: the draw below writes the rebuilt list back
  toast(e.acts.length ? 'Back to today’s job, where you left it.' : 'Back to today’s job.');
  render();
  return true;
}
// The two buttons are wrapped in z-resume.js: it must load after workshop.js, which defines the shop daily's.
AFTER_RENDER.push(function () {
  var g = app.sig, today = todayKey(), gate = g && g.src && g.src.key === today && rsDayOn(g) ? rsGate(g.src) : '', m;
  if (gate) {
    var sig = gate + rsDaySig(g);
    if (sig !== rsDayLast || save.x.dlive2 === undefined) { m = rsDays(); m[gate] = rsDayEntry(today, g); rsDaysStore(m); rsDayLast = sig; }
  }
  if (save.x.dlive2 === undefined) return;
  m = rsDays();
  var n = 0, all = 0;
  try { all = Object.keys(save.x.dlive2).length; } catch (e) { all = 0; }
  Object.keys(m).forEach(function (k) { if (k !== gate && (m[k].key < today || rsDayDone(k, m[k].key))) { delete m[k]; n++; } });
  if (n || Object.keys(m).length !== all) { rsDaysStore(m); if (!gate) rsDayLast = ''; }
});
// The words on a button that starts a shop's daily or today's car.
function rsDayWord(gate, play) {
  var key = todayKey();
  return rsDayLive(gate, key) || rsDayCan(gate, key) ? 'Back to the job' : sigDayStarted(gate, key) ? 'Practice run' : play;
}

/* Start over (v92). A set job keeps its bench now, so a player who has made a mess of one had no way to a clean
   board but finishing it or handing it back. The briefing offers it once something has been done. It is a job played
   again: it can still earn its stars, and it never adds to the clean run (src.again, kept with the bench so that
   leaving cannot wash it off). Not on a daily: there the one try is the point. */
function rsOverCan(g) { return !!(g && g.G && !g.recorded && !(g.G.solved || g.G.failed) && rsJobKey(g.src) && rsJobActs(g).length); }
// row: the briefing's own button row. The question takes its place while it is asked.
function rsBriefGo(g, row) {
  if (!rsOverCan(g)) return row;
  if (g.rsOver) return '<div class="rs-over-ask"><p><b>Start this job over?</b> The tests you have made are dropped. It then counts as a job played again.' + (rsOverEnds(g) ? ' Your clean run ends here.' : '') + '</p>' +
    '<div class="actions"><button class="btn" data-act="rs-over-yes">Start over</button><button class="btn tool" data-act="rs-over-no">Keep going</button></div></div>';
  return row + '<p class="rs-over"><button class="link" data-act="rs-over">Start over</button></p>';
}
// A wrong fix or a hint ends the clean run when the job ends (src/ext/shift.js). Starting over is no way round that.
function rsOverEnds(g) { try { return !g.shOld && !g.shHad && !g.src.again && (g.G.wrong > 0 || g.G.hints > 0) && shData().run > 0; } catch (e) { return false; } }
function rsOverBench() { var g = app.screen === 'treeplay' ? app.tree : app.screen === 'sigplay' ? app.sig : null; return rsOverCan(g) && g.drawer === 'brief' ? g : null; }
ACT['rs-over'] = function () { var g = rsOverBench(); if (g) { g.rsOver = true; render(); } };
ACT['rs-over-no'] = function () { var g = rsOverBench(); if (g && g.rsOver) { g.rsOver = false; render(); } };
ACT['rs-over-yes'] = function () {
  var g = rsOverBench();
  if (!g || !g.rsOver) return;
  var f = sigFindJob(g.src.set, g.src.id), src = JSON.parse(JSON.stringify(g.src)), slot = g.T ? 1 : 0;
  if (!f) return;
  src.again = true;
  if (rsOverEnds(g)) { shData().run = 0; persist(); }
  rsJobLast2[slot] = '';
  if (g.T) { app.tree = null; treeStart(f.job, src); } else { app.sig = null; sigStart(f.job.rig, src); }
  toast('A clean bench. This run counts as played again.');
  render();
};
AFTER_RENDER.push(function () { [app.sig, app.tree].forEach(function (g) { if (g && g.rsOver && g.drawer !== 'brief') g.rsOver = false; }); });

/* Two tabs (v92). Another tab's save arrives through the storage event (src/ui4.js) and replaces this tab's. A bench
   in this tab's memory can then be behind what is kept: opened here before the other tab tested, it was a clean board
   for a job already looked over. Such a bench is put down, and opening the job again picks up the kept one. */
function rsEntryActs(e) { return e ? JSON.stringify(e.acts) : ''; }
ON_STORAGE.push(function () {
  var left = '';
  [app.sig, app.tree].forEach(function (g, slot) {
    if (!g || !g.G || g.recorded || !g.src || (slot ? !rsTree(g) : !!g.T)) return;
    var over = (g.G.solved || g.G.failed) && g.G.verdict !== 'comeback', key = rsJobKey(g.src), gate = '', e = null, behind = false, mine = slot || key ? rsJobActs(g) : rsDayActs(g);
    if (rsLessonSeen(g.src)) g.shHad = true;               // a lesson looked over in the other tab
    if (over || mine.length > RS_MAX) return;              // past the cap nothing kept can be ahead of this bench
    if (key) {
      e = rsJobs()[key] || null;
      if (e && e.co) g.coached = true;                    // the Coach turned on in the other tab counts here too
      if (e) behind = rsBehind(e, mine) || (!!e.ag && !g.src.again);
      else { try { if (sigGet(sigData().jobs, g.src.id)) g.shHad = true; } catch (x) { /* the run is a courtesy */ } }
    } else if (!slot && !g.src.practice && g.src.key === todayKey()) {
      if (g.src.kind === 'daily') { e = rsRead(); if (e && e.key === g.src.key && e.co) g.coached = true; if (sigGet(sigData().daily, g.src.key)) g.src.practice = true; else behind = !!e && e.key === g.src.key && rsBehind(e, mine); }
      else if ((gate = rsGate(g.src))) { e = rsDays()[gate] || null; if (e && e.key === g.src.key && e.co) g.coached = true; if (rsDayDone(gate, g.src.key)) g.src.practice = true; else behind = !!e && e.key === g.src.key && rsBehind(e, mine); }
    }
    // This tab is ahead of what arrived (or it arrived without the bench): the next draw writes the bench again.
    if (!behind && (e ? rsEntryActs(e) !== JSON.stringify(mine) : mine.length > 0)) { if (slot) rsJobLast2[1] = ''; else { rsJobLast2[0] = ''; rsLast = null; rsDayLast = ''; } }
    if (!behind) return;
    var on = app.screen === (slot ? 'treeplay' : 'sigplay');
    if (on) left = sigLeaveTo(g);
    if (slot) { app.tree = null; rsJobPrev2[1] = null; rsJobLast2[1] = ''; } else { app.sig = null; rsJobPrev2[0] = null; rsJobLast2[0] = ''; rsLast = null; rsDayLast = ''; }
  });
  if (left) { toast('This job moved on in another tab. Open it to carry on.'); go(left); }
});

/* Lessons are not kept (the guide walks each from the start), so a lesson looked over and left would open clean and
   could still add to the clean run. A lesson that has had a step made in it is noted, save.x.lseen = { id: 1 }, and
   from then on it is a job seen before: it neither adds to the run nor ends it (g.shHad, src/ext/shift.js). */
function rsLessonMap() { var m = save.x.lseen, out = {}; if (m && typeof m === 'object' && !Array.isArray(m)) Object.keys(m).slice(0, 200).forEach(function (k) { if (!badKey(k) && k.length <= 60) out[k] = 1; }); return out; }
function rsLessonSeen(src) { return !!(src && src.kind === 'job' && src.set === ACAD_SET && typeof src.id === 'string' && rsHas(rsLessonMap(), src.id)); }
AFTER_RENDER.push(function () {
  var g = app.sig;
  if (!g || !g.G || g.T || !g.src || g.src.kind !== 'job' || g.src.set !== ACAD_SET || typeof g.src.id !== 'string' || badKey(g.src.id) || !((g.G.steps || []).length || g.coached) || g.shHad === undefined) return;   // a step made, or the Coach turned on
  var m = rsLessonMap();
  if (!m[g.src.id]) { m[g.src.id] = 1; save.x.lseen = m; persist(); }
});
