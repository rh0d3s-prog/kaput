/* resume: the day's one real try survives a reload, a closed tab or a phone that drops the page.

   Before this, the job of the day spent its one try the moment it opened (save.x.dstart): a reload, or a phone that
   let the tab go, left only a practice run. The engine is replayable (the same actions on the same board give the same
   game), so the try is kept as the list of actions made so far:

     save.x.dlive = { key: '2026-12-23', acts: [ { k: 'meter', p: 3 }, ... ], co: 0 | 1 }

   It is written after every draw while the real try is on the bench, and dropped when the day's result is recorded or
   the day is over. Opening today's job with a try kept and no bench in memory rebuilds the game from it, tests and
   wrong fixes included, so leaving is never a way to look first and start clean. A list that cannot be replayed (a
   damaged save, a changed board) is dropped and the run is practice, as it was before.

   Only the job of the day for now; the Garage daily and the shop daily keep the old rule. */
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
