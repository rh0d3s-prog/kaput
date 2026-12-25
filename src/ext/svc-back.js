/* Callbacks: a shop job closed without proof comes back on a later day.

   A job from a set that ends on a hunch, a wrong diagnosis, out of spares, a wrong call or a comeback left
   unanswered is written down. From the next day on, the big card on Play is that customer, back: the same job, to be
   proven this time. Proving it (on any later day) closes the callback and pays BK_PAY shift points; proving it the
   same day simply clears it. Nothing here changes a job, a result or a star, and the card says only how the job was
   left, never what was wrong with it.

   Only flat jobs from a set (src.kind 'job'), not the Academy's lessons. At most BK_MAX wait, oldest first.
   Saved in save.x.back = { list: [{ set, id, day, v }], closed }. */
var BK_MAX = 5, BK_PAY = 10, BK_KEY = /^\d{4}-\d{2}-\d{2}$/;
var BK_WHY = { hunch: 'never proven', misdiagnosed: 'wrong diagnosis', failed: 'not fixed', comeback: 'it failed again', missed: 'called wrong', 'false-alarm': 'called wrong' };
function bkHas(k) { return Object.prototype.hasOwnProperty.call(BK_WHY, k); }
function bkData() {
  var raw = save.x.back, r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, seen = {}, list = [];
  (Array.isArray(r.list) ? r.list : []).forEach(function (x) {
    if (!x || typeof x !== 'object' || typeof x.set !== 'string' || typeof x.id !== 'string' || typeof x.day !== 'string') return;
    if (x.set.length > 80 || x.id.length > 80 || badKey(x.id) || !BK_KEY.test(x.day) || !bkHas(String(x.v)) || seen['$' + x.id]) return;
    seen['$' + x.id] = 1;
    list.push({ set: x.set, id: x.id, day: x.day, v: String(x.v) });
  });
  var d = { list: list.slice(-BK_MAX), closed: typeof r.closed === 'number' && isFinite(r.closed) && r.closed > 0 ? Math.min(1e6, Math.floor(r.closed)) : 0 };
  save.x.back = d;
  return d;
}
function bkIndex(d, id) { for (var i = 0; i < d.list.length; i++) if (d.list[i].id === id) return i; return -1; }
// A finished job, seen once after its result is recorded.
function bkWatch(g) {
  if (!g || !g.recorded || g.bkSeen) return;
  g.bkSeen = 1;
  var s = g.src, G = g.G;
  if (!s || s.kind !== 'job' || typeof s.id !== 'string' || typeof s.set !== 'string' || badKey(s.id) || !G) return;
  if (typeof ACAD_SET !== 'undefined' && s.set === ACAD_SET) return;
  var d = bkData(), v = String(G.verdict || 'failed'), i = bkIndex(d, s.id), today = todayKey();
  if (v === 'proven' || v === 'cleared') {
    if (i < 0) return;
    var late = d.list[i].day < today;
    d.list.splice(i, 1);
    if (late) {
      d.closed++;
      var rank = '';
      try { if (typeof shPay === 'function') rank = shPay(BK_PAY); } catch (e) { /* the shift is optional */ }
      toast('Callback closed: proven this time. ' + BK_PAY + ' points.' + rank);
    }
    persist();
  } else if ((v === 'cleared-hunch' || bkHas(v)) && i < 0) {
    if (v === 'cleared-hunch') v = 'hunch';             // an inspection signed off on a hunch: never proven either
    // A job already proven before is not a customer coming back: replaying it loosely must not farm callback points.
    var best = typeof sigGet === 'function' && typeof sigData === 'function' ? sigGet(sigData().jobs, s.id) : null;
    if (proofOf(best)) return;
    d.list.push({ set: s.set, id: s.id, day: today, v: v });
    if (d.list.length > BK_MAX) d.list = d.list.slice(-BK_MAX);
    save.x.back = d;
    persist();
  }
}
AFTER_RENDER.push(function () { bkWatch(app.sig); });
// The callback that is due: the oldest one from an earlier day whose job still exists.
function bkDue() {
  var d = bkData(), today = todayKey();
  for (var i = 0; i < d.list.length; i++) {
    var x = d.list[i];
    if (x.day >= today) continue;
    var f = sigFindJob(x.set, x.id);
    if (f && f.job.rig && !f.job.tree) return { x: x, f: f };
  }
  return null;
}
// The big card on Play when a callback is due (src/ext/play.js asks). Null otherwise.
function bkNext() {
  var due = null;
  try { due = bkDue(); } catch (e) { due = null; }
  if (!due) return null;
  var c = sigJobCard(due.f.job);
  return { kind: 'back', eyebrow: 'Callback · ' + BK_WHY[due.x.v], title: c.title, line: 'The customer is back.', rig: due.f.job.rig, key: 'job-' + due.x.id,
    act: 'data-act="sig-job" data-set="' + esc(due.x.set) + '" data-id="' + esc(due.x.id) + '"', label: 'Prove it this time' };
}
