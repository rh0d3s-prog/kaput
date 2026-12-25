/* signal: Service jobs, played on the signal engine (src/signal.js). Systems are built from modules; the player reads
   loads and gauges for free, measures points with a meter or a scope, compares with the manual, and fixes a part by
   naming what is wrong with it. Nothing on screen says what a reading should be: that is in the manual.
   Screens: #service (the list), #sigplay (one job, in app.sig), #manual (src/ext/signal-manual.js), #service-guide.
   Drawing lives in src/ext/signal-board.js. Results live in save.x.signal = { jobs: { id: rec }, daily: { key: rec },
   played, solved, proven, call }, rec = { stars, total, par, verdict, share, cm, cr, mark }. call is 1 when the player
   plays with Call your shot on; cm and cr count the calls made and the right ones; mark is 1 once a job was proven at
   or under par with every reading called right (it stays with the best result). A job records itself (sigFinish)
   and adds a line with k: 'service' to save.log, which the Record screen reads. */
var KSC = window.KaputSignalContent;
var SIG_VERDICT = { proven: 'Proven', hunch: 'Hunch', misdiagnosed: 'Wrong diagnosis', repaired: 'Module swapped', failed: 'Out of spares', comeback: 'Fixed, for now',
  cleared: 'Signed off', 'cleared-hunch': 'Signed off on a hunch', missed: 'Missed fault', 'false-alarm': 'False alarm', 'gave-up': 'Handed back' };
// A verdict in the job's own words where its skin has them (inspections: Release the car, Airworthy...).
function sigVerdictName(g, v) { var w = KS.verdictWord ? KS.verdictWord(g.rig.skin, v) : ''; return w || SIG_VERDICT[v] || SIG_VERDICT.failed; }
var SIG_DAY_LEVEL = [2, 0, 0, 1, 1, 2, 2];          // by getDay(): Mon and Tue easy, Wed and Thu medium, Fri to Sun hard
/* SIG_KINDS: a feature's own kind of service job, by g.src.kind (src/ext/svc-rated.js). All optional:
     label(src) text for the ticket;  logId(g) the id in save.log;  leave  the screen Leave and Escape go to
     leave may also be a function of g.src returning the screen
     coach: false  the Coach box is disabled;  hints: false  no hint button, H refused;  again: false  no Run it again
     budget(g)  the most tests the job allows, or null: an action that would pass it is refused, a fix or swap never is
     wrongEnds: true  a wrong fix or swap ends the job there (verdict failed)
     explain: false  no "So what was it?" after a solve (src/ext/framing.js)
     banner(g)  html above the board;  finish(g, res)  once, when the job is recorded
     afterEnd(g, step)  after a job ends and the screen is drawn (it may start the next job)
     buttons(g)  extra result buttons, first;  note(g)  html in the result */
var SIG_KINDS = {};
function sigKind(src) { return src && typeof src.kind === 'string' && Object.prototype.hasOwnProperty.call(SIG_KINDS, src.kind) ? SIG_KINDS[src.kind] : {}; }

/* ---------- saved data ---------- */
function sigObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function sigRec(r) {
  if (!sigObj(r)) return null;
  function n(v) { v = Number(v); return v >= 0 && v < 1e6 ? Math.floor(v) : 0; }
  var cm = Math.min(n(r.cm), 1000);
  var o = { stars: Math.max(0, Math.min(3, n(r.stars))), total: n(r.total), par: n(r.par), verdict: SIG_VERDICT.hasOwnProperty(r.verdict) ? r.verdict : 'failed',
    share: typeof r.share === 'string' ? r.share.slice(0, 2000) : '', cm: cm, cr: Math.min(n(r.cr), cm), mark: r.mark === 1 || r.mark === true ? 1 : 0 };
  if (n(r.fair) > 0) { o.bill = n(r.bill); o.fair = n(r.fair); }      // a result scored by its bill (sigBillScored)
  return o;
}
function sigData() {
  var d = save.x.signal, out = { jobs: {}, daily: {}, played: 0, solved: 0, proven: 0, call: 0 };
  if (!sigObj(d)) return out;
  out.call = d.call === 1 || d.call === true ? 1 : 0;
  ['played', 'solved', 'proven'].forEach(function (k) { var v = Number(d[k]); if (v >= 0 && v < 1e9) out[k] = Math.floor(v); });
  ['jobs', 'daily'].forEach(function (k) {
    if (!sigObj(d[k])) return;
    Object.keys(d[k]).forEach(function (id) {
      if (badKey(id) || id.length > 80) return;
      var r = sigRec(d[k][id]);
      if (r) out[k][id] = r;
    });
  });
  return out;
}
function sigGet(map, id) { return Object.prototype.hasOwnProperty.call(map, id) ? map[id] : null; }

/* ---------- jobs ---------- */
function sigSets() {
  try { return KSC && typeof KSC.sets === 'function' ? KSC.sets() : []; } catch (e) { return []; }
}
function sigFindJob(setId, jobId) {
  var out = null;
  sigSets().forEach(function (s) { if (s.id === setId) (s.jobs || []).forEach(function (j) { if (j.id === jobId) out = { set: s, job: j }; }); });
  return out;
}
// What a list shows for a job (KaputSignalContent.card). A deep system has a tree (src/levels.js) and may have no
// flat rig, so lists read the card and never job.rig. Safe to call while the files are still loading.
function sigJobCard(j) {
  try { return window.KaputSignalContent.card(j); } catch (e) { return { title: '', story: '', skin: '', parts: 0, modules: 0, boards: 1, levels: 1, tree: false }; }
}
function sigJobSize(c) { return c.tree ? plural(c.levels, 'level', 'levels') : c.modules ? plural(c.modules, 'module', 'modules') : plural(c.parts, 'part', 'parts'); }
var sigDailyCache = {};
function sigDailyFor(key) {
  if (sigDailyCache[key]) return sigDailyCache[key];
  var p = keyParts(key), level = SIG_DAY_LEVEL[new Date(p[0], p[1], p[2]).getDay()];
  var rig = genDress(KS.generate2(hashStr('kaput-service-' + key), level)), v = KS.validate(rig, 200000);
  // The card says what the customer would see, in their voice (blocks' draftStory), not the generator's checklist.
  var say = '';
  try { if (window.KaputBlocks && v.C) say = window.KaputBlocks.draftStory(v.C, { fresh: true }); } catch (e) { say = ''; }
  sigDailyCache[key] = { key: key, level: level, rig: rig, C: v.C, par: v.par, say: say || rig.story };
  return sigDailyCache[key];
}
// A comeback still pending on the bench is recorded (and becomes a callback) before anything replaces it: Leave and
// Escape do it themselves, but the tab bar or the browser's Back leave it there for the next job to overwrite.
function sigSettle() {
  var g = app.sig;
  if (g && sigPending(g)) { sigFinish(g, true); if (typeof bkWatch === 'function') bkWatch(g); }
}
function sigStart(rig, src) {
  sigSettle();
  var v = KS.validate(rig, 200000);
  if (!v.ok) { toast('That job is broken and cannot be opened. ' + (v.errors[0] || '')); return false; }
  // A generated job's story is the generator's checklist ("Something is off: check ..."): tell it in the customer's
  // words instead (blocks' draftStory), as the daily card does. Written jobs keep their own story.
  if (/^Something is off: check /.test(String(rig.story || '')) && window.KaputBlocks && v.C) {
    var say = '';
    try { say = window.KaputBlocks.draftStory(v.C, { fresh: true }); } catch (e) { say = ''; }
    if (say) { var r2 = {}; for (var rk in rig) if (Object.prototype.hasOwnProperty.call(rig, rk)) r2[rk] = rig[rk]; r2.story = say; rig = r2; }
  }
  app.sig = { drawer: 'brief', rig: rig, src: src, G: KS.newGame(v.C), par: v.par, line: v.line, cul: KS.culprit(v.C), sel: '', fixing: false, mode: -1, swapArm: -1,
    parBill: v.parBill || null, swapBill: v.swapBill || null, voices: sigVoicesFor(src), scene: sigSceneFor(src), questions: sigQuestionsFor(src, rig),
    coach: false, coached: false, hint: null, manual: false, recorded: false, stamped: false,
    call: sigData().call === 1 && sigCallTaught(src), calling: null, callLv: -1, callSh: -1, calls: {} };
  go('sigplay');
  var vp = sigVoiceParts(app.sig);                     // the complaint, heard: the first voiced load plays as it is now
  if (vp.length) sigListen(app.sig, vp[0]);
  return true;
}
/* ---------- Call your shot ---------- */
// Call your shot is taught by its own Academy lesson. The lessons before it neither show the switch nor ask for calls,
// so a guide's "tap this and read it" is never interrupted by a question the player has not met yet.
function sigCallTaught(src) {
  if (!src || src.set !== 'academy' || typeof acadJobs !== 'function') return true;
  var js = acadJobs(), at = -1, me = -1;
  js.forEach(function (j, i) { if (at < 0 && /call your shot/i.test(String(j.idea || ''))) at = i; if (j.id === src.id) me = i; });
  return at < 0 || me < 0 || me >= at;
}
// g.calls[step number] = { v, right } for each reading taken with the call row: v is the called level (meter) or
// code (scope), -1 for no idea. Right means equal to what the instrument then showed.
/* ---------- sounds ---------- */
// An authored job can name a synth voice for some of its loads: job.voices = { 'Starter': 'crank' } (part name to
// voice in src/synth.js). The sound follows only what the player can already see (the load's rough reading), so it
// never gives away more than the lamp does: unsteady always sounds the same stutter, whatever the cause.
function sigVoicesFor(src) {
  var f = src && src.kind === 'job' ? sigFindJob(src.set, src.id) : null, v = f && f.job && f.job.voices;
  var out = {};
  if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { if (typeof v[k] === 'string' && !badKey(k)) out[k] = v[k]; });
  return out;
}
// An authored job can set the scene: job.scene, a short paragraph on what you find when you arrive (kept outside the
// rig, so it is not bound by the rig's story limit and never travels in a share code).
// A scenario played from Write a scenario carries its own scene and questions on the src (kind 'sheet').
function sigSceneFor(src) {
  var f = src && src.kind === 'job' ? sigFindJob(src.set, src.id) : null, s = src && src.kind === 'sheet' ? src.scene : f && f.job && f.job.scene;
  return typeof s === 'string' ? s.slice(0, 700) : '';
}
// The work order's questions, from the authored job: [{ q, a }], as many as the rig allows asking.
function sigQuestionsFor(src, rig) {
  var sheet = !!(src && src.kind === 'sheet'), f = src && src.kind === 'job' ? sigFindJob(src.set, src.id) : null;
  var qs = sheet ? src.ask : f && f.job && f.job.questions, n = sheet ? KS.questionsOf(rig) : f && f.job.rig ? KS.questionsOf(f.job.rig) : 0;
  return Array.isArray(qs) ? qs.slice(0, n).filter(function (x) { return x && typeof x.q === 'string' && typeof x.a === 'string'; }) : [];
}
// The work order inside the briefing: questions to ask the customer, and the answers already given.
function sigWorkOrderHTML(g) {
  var G = g.G, sk = g.rig.skin, qs = g.questions || [], asked = G.asked || [], h = '';
  if (qs.length) {
    var cost = KS.askCost ? KS.askCost(G) : { min: 0 };
    h += '<section class="sig-ask"><h4>' + esc(KS.askWord ? KS.askWord(sk) : 'Ask the customer') + '</h4><ul>';
    qs.forEach(function (x, i) {
      if (asked.indexOf(i) >= 0) h += '<li class="asked"><b>' + esc(x.q) + '</b> <span>' + esc(x.a) + '</span></li>';
      else h += '<li><button class="btn small" data-act="sig-ask" data-q="' + i + '"' + (sigLive() && KS.canAsk(G, i) ? '' : ' disabled') + '>' + esc(x.q) + ' · ' + (cost && cost.min ? cost.min + ' min' : 'free') + '</button></li>';
    });
    h += '</ul></section>';
  }
  if (G.C.compare && !G.compared && sigLive()) h += '<p class="sig-compare"><button class="btn small" data-act="sig-compare"' + (KS.canCompare(G) ? '' : ' disabled') + '>' + esc(KS.compareWord ? KS.compareWord(sk) : 'Compare with a working one') + ' · 1 test · ' + G.C.bill.time.compare + ' min</button> <span class="muted">' + esc(KS.compareLine ? KS.compareLine(sk) : '') + '</span></p>';
  return h;
}
// What the known-good one reads at part i: after a compare, or with Coach on (free). '' otherwise.
function sigKnownGood(g, i, R) {
  var G = g.G, C = G.C, sk = g.rig.skin, code = null;
  if (G.compared) { (KS.readings(G).compare || []).forEach(function (x) { if (x.p === i) code = x.code; }); }
  else if (g.coach && (R.meter[i] !== undefined || R.scope[i] !== undefined)) code = C.healthy[G.cfg * C.n + i];
  if (code === null) return '';
  var pp = g.rig.parts[i], w = R.scope[i] !== undefined ? sigWords('scope', code, sk, pp) : R.meter[i] !== undefined ? sigWords('meter', code >> 3, sk, pp) : '';
  return w ? '<p class="sig-known">' + (G.compared ? 'The known-good one reads ' : 'With Coach: a healthy system reads ') + w + ' here.</p>' : '';
}
ACT['sig-ask'] = function (el) { var g = sigLive(), q = Number(el && el.getAttribute('data-q')); if (g && q >= 0 && sigDo({ k: 'ask', q: q }, sfx.probe)) render(); };
ACT['sig-compare'] = function () { var g = sigLive(); if (g && sigDo({ k: 'compare' }, sfx.flip)) render(); };
function sigVoiceParts(g) {
  var P = g.rig.parts, out = [];
  P.forEach(function (p, i) { if (sigIsOut(p.t) && Object.prototype.hasOwnProperty.call(g.voices || {}, p.n)) out.push(i); });
  return out;
}
// The code a voice hears for a rough reading k: its level, and the stutter pattern if it is unsteady.
function sigCoarseCode(k) { return k ? KS.SIG(k >> 1, (k & 1) ? 4 : 0) : 0; }
function sigListen(g, i) {
  var R = sigReadMap(g.G), k = R.free[i];
  if (k === undefined) return 0;
  return sfx.voice(g.voices[g.rig.parts[i].n], sigCoarseCode(k));
}
// After a repair, the machine comes back: each voiced load plays as a healthy system shows it.
function sigListenHealthy(g) {
  var C = g.G.C, base = g.G.cfg * C.n, parts = sigVoiceParts(g);
  if (!parts.length) return;
  // Only on the bench it was earned on: a job left or replaced before the timer fires stays silent.
  var play = function () { if (app.sig !== g || app.screen !== 'sigplay') return; parts.slice(0, 1).forEach(function (i) { sfx.voice(g.voices[g.rig.parts[i].n], sigCoarseCode(KS.coarse(C.healthy[base + i]))); }); };
  if (typeof setTimeout === 'function') setTimeout(play, 450); else play();
}
function sigCallStats(g) {
  var G = g.G, readings = 0, made = 0, right = 0;
  G.steps.forEach(function (s) {
    if (s.k !== 'meter' && s.k !== 'scope' && s.k !== 'sense') return;
    readings++;
    var c = Object.prototype.hasOwnProperty.call(g.calls, s.n) ? g.calls[s.n] : null;
    if (c && c.v >= 0) { made++; if (c.right) right++; }
  });
  var mark = G.verdict === 'proven' && KS.score(G) <= g.par && readings > 0 && made === readings && right === made;
  return { readings: readings, made: made, right: right, mark: mark };
}
function sigSetCall(on) {
  var d = sigData();
  d.call = on ? 1 : 0;
  save.x.signal = d;
  persist();
}
function sigLabel(src) {
  if (sigKind(src).label) return esc(sigKind(src).label(src));
  if (src.kind === 'daily') return 'Service daily · ' + esc(src.key) + (src.practice ? ' · practice' : '');
  if (src.kind === 'gdaily') return 'Garage daily · ' + esc(src.key) + (src.practice ? ' · practice' : '');
  if (src.kind === 'random') return 'Random job · ' + LEVELS[src.level];
  return esc(src.setTitle || 'Service job');
}
function sigLogId(g) {
  var s = g.src;
  if (sigKind(s).logId) return String(sigKind(s).logId(g));
  return s.kind === 'job' ? String(s.id) : s.kind === 'daily' ? 'Service daily ' + s.key : s.kind === 'gdaily' ? 'Garage daily ' + s.key : LEVELS[s.level] + ' service job';
}
function sigShare(g) {
  var G = g.G, st = typeof frStars === 'function' ? frStars(g) : KS.stars(G, g.par), sq = '';
  G.steps.forEach(function (s) {
    if (s.comeback) sq += '📞';
    else if (s.k === 'signoff') sq += s.ok ? (s.proven ? '✅' : '🎲') : '❌';
    else if (s.k === 'reopen' || s.k === 'ask' || s.k === 'compare') return;
    else if (s.k === 'fix') sq += s.ok ? (s.verdict === 'proven' ? '✅' : '🎲') : '❌';
    else if (s.k === 'swap') sq += s.ok ? '🔁' : '❌';
    else if (s.k === 'hint') sq += '💡';
    else sq += { sharp: '🟩', solid: '🟨', soft: '🟧', setup: '🟦', none: '⬜', extra: '⬜' }[s.q] || '⬜';
  });
  var head = g.src.kind === 'daily' ? 'Kaput service daily ' + g.src.key : 'Kaput service: ' + g.rig.title, cs = sigCallStats(g);
  return head + '\n' + sigVerdictName(g, G.verdict || 'failed').toUpperCase() + ' ' + '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) + (cs.mark ? ' 🎯' : '') + '  ' + KS.score(G) + ' vs par ' + g.par +
    (sigBillScored(g) ? '  bill ' + sigMoney(G.bill.total) + ' vs fair ' + sigMoney(g.parBill.fair.total) : '') + (g.coached ? '' : '  (no coach)') + (cs.made ? '  called ' + cs.right + ' of ' + cs.made : '') + '\n' + sq;
}
// A pending comeback is recorded only if the player leaves before the customer returns (force).
function sigFinish(g, force) {
  if (g.recorded || !(g.G.solved || g.G.failed)) return;
  if (g.G.verdict === 'comeback' && !force) return;
  g.recorded = true;
  var G = g.G, s = g.src, d = sigData(), cs = sigCallStats(g);
  var res = { stars: sigStarsOf(g), total: KS.score(G), par: g.par, verdict: G.verdict || 'failed', share: '', cm: cs.made, cr: cs.right, mark: cs.mark ? 1 : 0 };
  if (sigBillScored(g) && g.parBill.fair.total > 0) { res.bill = G.bill.total; res.fair = g.parBill.fair.total; }
  // The customer's question, the skills and the field manual (src/ext/framing.js): the third star may wait.
  if (typeof frOnFinish === 'function') { try { frOnFinish(g, res); } catch (e) { /* framing must never block a result */ } }
  g.recRes = JSON.parse(JSON.stringify(res));
  d.played++;
  if (G.solved) d.solved++;
  if (G.verdict === 'proven' || G.verdict === 'cleared') d.proven++;   // an inspection proven sound is a proof, as in the log line below
  if (s.kind === 'job' && !badKey(String(s.id))) {
    var prev = sigGet(d.jobs, s.id);
    if (sigBetter(prev, res)) {
      if (prev && prev.mark) res.mark = 1;
      // A proof replaces a result without one whatever its stars: the stars already held for the job stay.
      var keep = res;
      if (prev && typeof prev.stars === 'number' && prev.stars > res.stars && prev.stars <= 3) { keep = JSON.parse(JSON.stringify(res)); keep.stars = prev.stars; }
      d.jobs[s.id] = keep;
    }
    else if (res.mark) prev.mark = 1;                    // the mark, once earned, stays with the best result
  }
  if (s.kind === 'daily' && !s.practice && !sigGet(d.daily, s.key)) { res.share = sigShare(g); d.daily[s.key] = res; }
  if (s.kind === 'gdaily' && !s.practice && typeof gdRecord === 'function') gdRecord(g, res);
  save.x.signal = d;
  save.log.push({ k: 'service', id: sigLogId(g), at: Date.now(), s: G.solved ? 1 : 0, p: G.verdict === 'proven' || G.verdict === 'cleared' ? 1 : 0, c: res.total, par: g.par, st: res.stars,
    co: g.coached ? 1 : 0, h: G.hints || 0 });
  if (save.log.length > 400) save.log = save.log.slice(-400);
  g.recLog = save.log.length - 1; g.recAt = save.log[g.recLog].at;
  var K = sigKind(s);
  g.endStep = G.steps[G.steps.length - 1] || {};             // for K.afterEnd, once the screen is drawn
  if (K.finish) { try { K.finish(g, res); } catch (e) { /* a feature must never block a result */ } }
  persist();
  sigAchHook('finish', g);
}

/* ---------- the play screen ---------- */
function sigSel(g) {
  var m = /^([pm])(\d+)$/.exec(g.sel || '');
  return m ? { k: m[1], i: Number(m[2]) } : null;
}
// A part's name in prose: on the text bench the parts are the sentence's own words, so they go in quotes.
function sigPN(rig, n) {
  var s = esc(n), word = rig && rig.skin === 'text' && (rig.parts || []).some(function (p) { return p.n === n && !sigIsOut(p.t); });
  return word ? '“' + s + '”' : s;
}
function sigActText(g, a) {
  var P = g.rig.parts, M = g.rig.modules;
  if (a.k === 'open') return 'open the cover of ' + esc(M[a.m].name);
  if (a.k === 'swap') return 'swap ' + esc(M[a.m].name);
  if (a.k === 'flip') return 'flip ' + sigPN(g.rig, P[a.p].n);
  if (a.k === 'fix') return 'fix ' + sigPN(g.rig, P[a.p].n) + ' (' + esc(sigModeName(g.rig.skin, a.mode, P[a.p]).toLowerCase()) + ')';
  if (a.k === 'sense') return esc(sigSenseName(g.rig.skin, a.s).toLowerCase()) + ' at ' + esc(a.m !== undefined ? M[a.m].name : P[a.p].n);
  return esc(sigTool(g.rig.skin, a.k, P[a.p])) + ' on ' + sigPN(g.rig, P[a.p].n);
}
function sigCost(g, k, p) { return KS.actCost(g.G.C, { k: k, p: p }); }
function sigMoney(usd) { return '$' + (Number(usd) || 0).toLocaleString('en-US'); }
function sigMins(min) { min = Number(min) || 0; return min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + (min % 60 ? (min % 60) + ' min' : '').trim(); }
/* The bill as the score. On a shop's own jobs (not the Academy, not a deep system) the stars follow the bill, not
   the count of tests: one number to watch. The engine gives two figures (parBill in src/signal.js):
     diag  the proof budget: the most that proving the fault can cost, the repair left out. It is the same for every
           fault that fits what is seen at the start, so it can be shown during play without giving anything away.
     fair  the fair bill: the proof budget plus the repair of the fault that was really there. Shown only at the end.
   Three stars: proven (or cleared), no wrong fix, no hint, no comeback, and a bill at or under the fair bill.
   Two: not a blind swap, and a bill within half as much again. Every other kind of job keeps the engine's stars. */
var SIG_BILL_FORCE = null;      // 'tests' turns the bill score off (the test harness sets it unless a test boots with bill: true)
function sigBillScored(g) {
  var s = g && g.src, pb = g && g.parBill;
  return SIG_BILL_FORCE !== 'tests' && !!s && s.kind === 'job' && !(typeof ACAD_SET === 'string' && s.set === ACAD_SET) && !g.T && !!pb && !!pb.fair && !!pb.diag;
}
function sigBillStars(g) {
  var G = g.G, b = G.bill ? G.bill.total : 0, f = g.parBill.fair.total;
  if (!G.solved) return 0;
  if (G.verdict === 'comeback' || G.verdict === 'false-alarm') return 1;
  // A hint costs the third star only when it pointed somewhere: "the evidence already points to one fault" gives
  // nothing away (and costs no test on a job scored by tests either).
  var helped = (G.steps || []).some(function (s) { return s && s.k === 'hint' && s.a; });
  if ((G.verdict === 'proven' || G.verdict === 'cleared') && G.wrong === 0 && !G.comebackCost && !helped && b <= f) return 3;
  if (G.verdict !== 'repaired' && b <= Math.ceil(f * 1.5)) return 2;
  return 1;
}
// The count on the bench: tests made, and what each wrong fix cost. It is the number the stars compare with par.
// A comeback counts too, but only once the customer has come back (the job was reopened): while one is still pending
// its cost stays out of sight, as the comeback itself does.
function sigComebackPaid(G) {
  var S = (G && G.steps) || [], n = 0;
  for (var i = 0; i < S.length; i++) {
    if (!S[i] || S[i].k !== 'reopen') continue;
    for (var j = 0; j < i; j++) if (S[j] && S[j].comeback && S[j].n === S[i].at && S[j].penalty > 0) n += S[j].penalty;
  }
  return n;
}
function sigCount(G) { return G.tests + KS.WRONG_COST * (G.wrong | 0) + sigComebackPaid(G); }
function sigStarsOf(g) { return sigBillScored(g) ? sigBillStars(g) : KS.stars(g.G, g.par); }
// The better of two saved results: more stars, then (both scored by the bill) the lower bill, else fewer tests.
function sigBetter(prev, r) {
  if (prev && r && typeof prev.verdict === 'string' && typeof r.verdict === 'string' && proofOf(prev) !== proofOf(r)) return proofOf(r);
  if (prev && r && prev.fair > 0 && r.fair > 0 && r.stars === prev.stars) return r.bill < prev.bill;
  return better(prev, r);
}
// A saved result in a sentence: by its bill where it was scored that way, else by its tests.
function sigRecLine(rec) {
  return rec.fair > 0 ? 'for ' + sigMoney(rec.bill) + ' against a fair bill of ' + sigMoney(rec.fair) : 'in ' + plural(rec.total, 'test', 'tests') + ' against par ' + rec.par;
}
// The fair figure a bill is judged against: the fair bill where the engine gives one, else the old par bill.
function sigFairTotal(g) { var pb = g && g.parBill; return !pb ? 0 : pb.fair ? pb.fair.total : pb.total; }
// On a job scored by its bill the buttons quote minutes, never tests.
function sigBillWords(g, h) {
  var C = g.G.C, sel = sigSel(g), p = sel && sel.k === 'p' ? sel.i : -1;
  h = h.replace(/ · \d+ tests?(<span class="sig-price"> · \d+ min<\/span>)/g, '$1').replace(/ · 1 test( · \d+ min<\/button>)/g, '$1');
  h = h.replace(/(data-act="sig-(meter|scope|flip)"[^>]*>[^<]*?) · \d+ tests?<\/button>/g, function (m, head, k) {
    return p < 0 ? m : head + '<span class="sig-price"> · ' + KS.billCost(C, { k: k, p: p }).min + ' min</span></button>';
  });
  return h.replace(/(Swap the module) · counts as \d+/g, '$1').replace(/>Hint · 1 test</g, '>Hint · no third star<');
}
// What a wrong fix costs, in the job's own measure: tests where tests are counted, the bill where the bill is.
function sigWrongLine(g, i) {
  // "Spare" is named with what it is: a wrong fix you can afford. The third ends the job (Out of spares).
  var G = g.G, left = KS.MAX_WRONG - G.wrong, f = G.C.bill && G.C.bill.fix && G.C.bill.fix[i];
  var spare = left === 1 ? 'This would be wrong fix ' + KS.MAX_WRONG + ' of ' + KS.MAX_WRONG + ', and the job would end.' : (KS.MAX_WRONG === 3 ? 'Three' : String(KS.MAX_WRONG)) + ' wrong fixes end the job' + (G.wrong ? ' (you have made ' + G.wrong + ').' : '.');
  if (sigKind(g.src).wrongEnds) return 'If it is the wrong part, this job ends there.';
  if (sigBillScored(g) && f) return 'If it is the wrong part, it still goes on the bill (' + sigMoney(f.usd) + ', ' + f.min + ' min). ' + spare;
  return 'If it is the wrong part, that adds ' + KS.WRONG_COST + ' tests. ' + spare;
}
/* Portions (rig.portions in src/signal.js), the kitchen's own rule: each taste or close look uses one up. */
function sigPortionWord(skin) { return skin === 'kitchen' ? 'portions' : 'samples'; }
function sigPortionHud(g) {
  var left = KS.portionsLeft ? KS.portionsLeft(g.G) : null, sk = g.rig.skin;
  if (left === null) return '';
  return '<div class="sig-porthud' + (left === 0 ? ' low' : '') + '" title="Each ' + esc(sigW(sk).meter) + ' or ' + esc(sigW(sk).scope) + ' uses one up. With none left, decide with what you know"><b>' + left + '</b><span>' +
    (left === 1 ? sigPortionWord(sk).replace(/s$/, '') : sigPortionWord(sk)) + ' left</span></div>';
}
function sigHudBillHTML(g) {
  // A comeback still pending opens again: the count of causes stays a Coach reading until the job is really over.
  var G = g.G, done = G.solved || G.failed, show = g.coach || (done && !sigPending(g)), b = G.bill || { min: 0, usd: 0, total: 0 }, pb = g.parBill;
  return '<div class="hud sig-hud sig-hud-bill' + (show ? '' : ' sig-hud3') + '"><div class="sig-billhud" title="The bill so far: labor by the minute, and parts"><b>' + sigMoney(b.total) + '</b><span>bill · ' + sigMins(b.min) + '</span></div>' +
    (done && G.solved && !sigPending(g) ? '<div title="The fair bill: the test budget plus this repair"><b>' + sigMoney(pb.fair.total) + '</b><span>fair bill</span></div>'
      : '<div title="The test budget: the most you need to spend on tests to be sure of the fault, whatever it turns out to be. The repair comes on top"><b>' + sigMoney(pb.diag.total) + '</b><span>test budget</span></div>') +
    '<div title="Each wrong fix uses a spare. Three and the job is over"><b>' + G.wrong + '/' + KS.MAX_WRONG + '</b><span>wrong fixes</span></div>' + (done ? '' : sigPortionHud(g)) +
    (KS.timeLeft && KS.timeLeft(G) !== null ? '<div class="sig-timehud' + (KS.timeLeft(G) <= 10 ? ' low' : '') + '"><b>' + sigMins(Math.max(0, KS.timeLeft(G))) + '</b><span>time left</span></div>' : '') +
    (show ? sigHypsCell(G) : '') + '</div>';
}
/* On an inspection the explanations still fitting include "nothing is wrong" (C.none in src/signal.js). That one is
   no cause and no fault, so the Coach words count the faults alone, and say apart whether nothing wrong still fits. */
function sigHasNone(G) { var C = G && G.C; return !!(C && typeof C.none === 'number' && C.none >= 0); }
function sigNoneIn(G) { return sigHasNone(G) && !!G.H && G.H.indexOf(G.C.none) >= 0; }
function sigFaultsLeft(G) { return G.H.length - (sigNoneIn(G) ? 1 : 0); }
function sigHypsCell(G) {
  var insp = sigHasNone(G), n = insp ? sigFaultsLeft(G) : G.H.length;
  return '<div class="sig-hyps"><b>' + n + '</b><span>' + (insp ? (n === 1 ? 'fault left' : 'faults left') : (n === 1 ? 'cause left' : 'causes left')) + '</span></div>';
}
function sigHudHTML(g) {
  if (sigBillScored(g)) return sigHudBillHTML(g);
  // The starter bench (src/ext/starter.js) counts tests alone until the bill has been taught, calls par the target,
  // and drops "causes left" once the job is solved.
  var G = g.G, done = G.solved || G.failed, st = stBench(g), show = g.coach || (done && !(st && G.solved) && !sigPending(g)), b = G.bill || { min: 0, usd: 0, total: 0 };
  var cb = sigComebackPaid(G);
  return '<div class="hud sig-hud' + (show ? '' : ' sig-hud3') + '"><div' + (G.wrong > 0 || cb > 0 ? ' title="' + G.tests + ' tested' + (G.wrong > 0 ? ', and ' + KS.WRONG_COST + ' for each wrong fix' : '') + (cb > 0 ? ', and ' + cb + ' for the comeback' : '') + '"' : '') + '><b>' + sigCount(G) + '</b><span>' + (sigCount(G) === 1 ? 'test' : 'tests') + '</span></div><div title="Par: the fewest tests that prove the fault however the readings fall"><b>' + g.par + '</b><span>' + (st ? 'to aim for' : 'par') + '</span></div>' +
    '<div title="Each wrong fix uses a spare. Three and the job is over"><b>' + G.wrong + '/' + KS.MAX_WRONG + '</b><span>wrong fixes</span></div>' +
    (stBillShown(g) ? '<div class="sig-billhud" title="The bill so far: labor by the minute, and parts"><b>' + sigMoney(b.total) + '</b><span>bill · ' + sigMins(b.min) + '</span></div>' : '') + (done ? '' : sigPortionHud(g)) +
    (KS.timeLeft && KS.timeLeft(G) !== null ? '<div class="sig-timehud' + (KS.timeLeft(G) <= 10 ? ' low' : '') + '"><b>' + sigMins(Math.max(0, KS.timeLeft(G))) + '</b><span>time left</span></div>' : '') +
    (show ? sigHypsCell(G) : '') + '</div>';
}
/* The bill card: what the job cost, against the cheapest bill that guarantees proof (par bill), and against what the
   swap of the module holding the fault would have cost. The customer's face follows the bill against par. */
var SIG_FACES = [
  { at: 1, face: '😄', word: 'Delighted', line: 'Fair price, and you can tell them exactly what failed.' },
  { at: 1.5, face: '🙂', word: 'Happy', line: 'A little more than it needed to be, but everything works.' },
  { at: 2.5, face: '😐', word: 'Grumbling', line: 'The customer pays, and wonders what all the time was for.' },
  { at: Infinity, face: '😠', word: 'Furious', line: 'That is a lot of money for this fix. They may not come back.' }
];
function sigFace(g) {
  var G = g.G, pb = g.parBill, b = G.bill;
  if (G.verdict === 'comeback') return { face: '🙂', word: 'Happy, for now', line: 'It works, and they paid. Whether it stays fixed is another matter.' };
  if (G.reopened && G.solved) return { face: '😠', word: 'Furious', line: 'They had to come back, and paid twice. Fixed now, but the trust is gone.' };
  if (!G.solved) return { face: '😠', word: 'Furious', line: 'They paid for the time and the parts, and the problem is still there.' };
  var fair = sigFairTotal(g);
  if (!pb || !(fair > 0)) return sigFaceTop(G);
  var r = b.total / fair;
  for (var i = 0; i < SIG_FACES.length; i++) if (r <= SIG_FACES[i].at) return i ? SIG_FACES[i] : sigFaceTop(G);
  return SIG_FACES[SIG_FACES.length - 1];
}
// The top face's line says the customer can be told exactly what failed. That holds for a fault found and named;
// these verdicts keep the face (it follows the bill) and get a line that is true of them.
var SIG_FACE_LINES = {
  misdiagnosed: 'Fair price, and it works. But what you told them had failed is not what did.',
  repaired: 'Fair price, and it works. But you cannot tell them which part failed.',
  cleared: 'Fair price, and you can tell them for certain that nothing is wrong.',
  'cleared-hunch': 'Fair price, and nothing was wrong with it.',
  'false-alarm': 'Fair price for the work. They do not know that nothing was wrong with it.'
};
function sigFaceTop(G) {
  var f = SIG_FACES[0];
  return Object.prototype.hasOwnProperty.call(SIG_FACE_LINES, G.verdict) ? { at: f.at, face: f.face, word: f.word, line: SIG_FACE_LINES[G.verdict] } : f;
}
function sigBillHTML(g) {
  var G = g.G, C = G.C, b = G.bill, pb = g.parBill, sw = g.swapBill, rate = C.bill.rate, labor = b.total - b.usd, f = sigFace(g);
  var h = '<section class="sig-bill" aria-label="The bill"><div class="sig-bill-head"><span class="sig-face" aria-hidden="true">' + f.face + '</span><div><b>' + f.word + '</b><p class="muted">' + esc(f.line) + '</p></div></div>' +
    '<table class="sig-bill-t"><tbody>' +
    '<tr><td>Labor · ' + sigMins(b.min) + ' at ' + sigMoney(rate) + ' an hour</td><td>' + sigMoney(labor) + '</td></tr>' +
    '<tr><td>Parts</td><td>' + sigMoney(b.usd) + '</td></tr>' +
    '<tr class="sum"><td>Total</td><td>' + sigMoney(b.total) + '</td></tr>';
  // A comeback still pending: the job opens again, so nothing that follows from the true fault is on the bill yet
  // (the fair bill prices its repair, the swap row names the module that holds it).
  if (sigPending(g)) return h + (pb && pb.fair ? '<tr class="par"><td>Test budget: the most you need to spend to be sure</td><td>' + sigMoney(pb.diag.total) + '</td></tr>' : '') + '</tbody></table></section>';
  if (pb && pb.fair) h += '<tr class="par"><td>Test budget: the most you need to spend to be sure</td><td>' + sigMoney(pb.diag.total) + '</td></tr>' +
    '<tr class="par"><td>Fair bill: the test budget plus this repair</td><td>' + sigMoney(pb.fair.total) + '</td></tr>';
  else if (pb) h += '<tr class="par"><td>Par bill: the cheapest that guarantees proof</td><td>' + sigMoney(pb.total) + '</td></tr>';
  if (sw && sw.comeback && sw.both) h += '<tr class="par"><td>Swapping ' + esc(g.rig.modules[sw.m].name) + ', then the return visit</td><td>' + sigMoney(sw.both.total) + '</td></tr>';
  else if (sw && !sw.comeback) h += '<tr class="par"><td>Swapping ' + esc(g.rig.modules[sw.m].name) + ' instead</td><td>' + sigMoney(sw.total) + '</td></tr>';
  return h + '</tbody></table></section>';
}
function sigHintTip(g, sel) {
  var a = g.hint;
  if (!a || !sel) return '';
  var onMod = a.k === 'open' || (a.k === 'sense' && a.m !== undefined);
  if (onMod ? !(sel.k === 'm' && sel.i === a.m) : !(sel.k === 'p' && sel.i === a.p)) return '';
  var what = a.k === 'flip' ? 'flip this switch' : a.k === 'open' ? 'open this cover' : a.k === 'sense' ? esc(sigSenseName(g.rig.skin, a.s).toLowerCase()) + ' here' : esc(sigTool(g.rig.skin, a.k, g.rig.parts[a.p])) + ' is the test to do here';
  return '<p class="tip">Hint: ' + what + '. No other step tells you more right now.</p>';
}
/* ---------- senses (a sense rig: see SENSES in src/signal.js) ---------- */
// The sense action at a part (t = { p }) or a closed module (t = { m }).
function sigSenseAct(t, s) { return t.m !== undefined ? { k: 'sense', m: t.m, s: s } : { k: 'sense', p: t.p, s: s }; }
// What has been sensed at a point, in the skin's words. Never what it should be: that is in the manual.
function sigSenseLine(g, key) {
  var R = sigReadMap(g.G), list = R.sense[key] || [], sk = g.rig.skin;
  if (!list.length) return '';
  return '<p class="reading sig-sensed">' + list.map(function (e) { return esc(sigSenseName(sk, e.s)) + ': <b>' + esc(sigSenseWord(sk, e.s, e.code)) + '</b>' + (e.free ? ' <span class="muted">(free)</span>' : ''); }).join('. ') + '.</p>';
}
// A button for each sense that can be used at the point now, with its price: 1 test and its minutes on the bill.
function sigSenseButtons(g, t) {
  var G = g.G, C = G.C, sk = g.rig.skin, h = '';
  if (!C.senses) return '';
  for (var s = 0; s < KS.SENSES.length; s++) {
    if (!KS.canSense(G, sigSenseAct(t, s))) continue;
    h += '<button class="btn tool sig-sensebtn" data-act="sig-sense" data-sense="' + s + '"><svg class="sig-sense-ico" viewBox="-7 -7 14 14" aria-hidden="true">' + sigSenseGlyph(s) + '</svg>' +
      esc(sigSenseName(sk, s)) + ' · 1 test<span class="sig-price"> · ' + C.bill.time.sense + ' min</span></button>';
  }
  return h;
}
// The target of the picked part or module, or null.
function sigSenseTarget(g) { var sel = sigSel(g); return !sel ? null : sel.k === 'm' ? { m: sel.i } : { p: sel.i }; }
function sigCallingAt(g, t) { var c = g.calling; return !!c && (t.m !== undefined ? c.m === t.m : c.m === undefined && c.p === t.p); }
// The call row: what the player expects the instrument to show, asked before the reading is taken.
function sigCallHTML(g) {
  var c = g.calling, sk = g.rig.skin, W = sigW(sk), scope = c.k === 'scope', h, l, s;
  if (c.k === 'sense') {
    var where = c.m !== undefined ? g.rig.modules[c.m].name : g.rig.parts[c.p].n, reads = KS.SENSE_READS[KS.SENSES[c.s]] || [];
    h = '<div class="sig-call" data-dismissible="sig-call-cancel" role="group" aria-label="What do you expect here?"><p class="sig-call-q">What do you expect here?</p>' +
      '<p class="muted">Call what you will find when you ' + esc(sigSenseName(sk, c.s).toLowerCase()) + ' at ' + esc(where) + '. The reading comes next.</p>' +
      '<div class="sig-call-row" role="group" aria-label="' + esc(sigSenseName(sk, c.s)) + '">';
    for (l = 0; l < reads.length; l++) h += '<button class="btn sig-callbtn" data-act="sig-call-sense" data-v="' + l + '"><kbd>' + (l + 1) + '</kbd> ' + esc(sigCap(sigSenseWord(sk, c.s, l))) + '</button>';
    return h + '</div><div class="actions"><button class="btn quiet" data-act="sig-call-none"><kbd>0</kbd> No idea</button><button class="btn" data-act="sig-call-cancel">Cancel</button></div></div>';
  }
  h = '<div class="sig-call" data-dismissible="sig-call-cancel" role="group" aria-label="What do you expect here?"><p class="sig-call-q">What do you expect here?</p>' +
    '<p class="muted">Call what your ' + esc(W[c.k]) + ' will show at ' + esc(g.rig.parts[c.p].n) + '. The reading comes next.</p>' +
    '<div class="sig-call-row" role="group" aria-label="Level">';
  for (l = 0; l < 4; l++) {
    var onL = scope && g.callLv === l;
    h += '<button class="btn sig-callbtn' + (onL ? ' on' : '') + '" data-act="sig-call-level" data-v="' + l + '"' + (scope ? ' aria-pressed="' + (onL ? 'true' : 'false') + '"' : '') + '><kbd>' + (l + 1) + '</kbd> ' + esc(sigCap(W.levels[l])) + '</button>';
  }
  h += '</div>';
  if (scope) {
    h += '<div class="sig-call-row" role="group" aria-label="Pattern">';
    for (s = 0; s < 6; s++) {
      var onS = g.callSh === s;
      h += '<button class="btn sig-callbtn' + (onS ? ' on' : '') + '" data-act="sig-call-shape" data-v="' + s + '" aria-pressed="' + (onS ? 'true' : 'false') + '">' + esc(sigCap(W.shapes[s])) + '</button>';
    }
    h += '</div><p class="muted">Pick a level and a pattern. ' + esc(sigCap(W.levels[0])) + ' needs no pattern.</p>';
  }
  return h + '<div class="actions"><button class="btn quiet" data-act="sig-call-none"><kbd>0</kbd> No idea</button><button class="btn" data-act="sig-call-cancel">Cancel</button></div></div>';
}
function sigTrayHTML(g) {
  var G = g.G, C = G.C, rig = g.rig, P = rig.parts, M = rig.modules || [], sel = sigSel(g), R = sigReadMap(G), h, sk = rig.skin, W = sigW(sk);
  // An inspection counts the faults alone: "nothing is wrong" is no cause, and sits on no part.
  var nF = sigFaultsLeft(G), coachLine = !g.coach ? '' : '<p class="tip sig-coachline">' + (!sigHasNone(G) ? plural(G.H.length, 'possible cause still fits', 'possible causes still fit') + ', on ' + plural(KS.suspectParts(C, G.H).length, 'part', 'parts') + '.'
    : nF ? plural(nF, 'possible fault still fits', 'possible faults still fit') + ', on ' + plural(KS.suspectParts(C, G.H).length, 'part', 'parts') + '.' + (sigNoneIn(G) ? ' So does nothing being wrong.' : '')
    : 'No fault still fits your readings.') + ' Dimmed parts are ruled out.</p>';
  // A question (swap it? sign it off?) takes the whole panel: under the part's own words it fell below a phone's panel.
  // Its head is there for the x (viewSigPlay adds it to every tray-head while something is picked or asked).
  if (!sel && g.endArm) return '<section class="tray asks"><div class="tray-head"><h2>' + esc(C.inspect ? (KS.signoffWord && KS.signoffWord(sk)) || 'Sign it off' : 'Hand it back') + '</h2></div>' + sigEndHTML(g) + '</section>';
  if (!sel) {
    // Name only what this bench has: a word group on the text bench, a module only where there is one.
    var hasM = (g.rig.modules || []).length > 0, what = g.rig.skin === 'text' ? 'a word group or a reader' : hasM ? 'a part, a port or a module' : 'a part';
    // The starter bench (src/ext/starter.js) gives the method as three short steps instead.
    if (stBench(g) && !C.inspect && g.rig.skin !== 'text') return '<section class="tray"><p class="eyebrow">How to play</p><h2>Pick ' + what + '</h2>' + coachLine + stStepsHTML(g) +
      (C.senses ? '<p class="muted">You can also ' + esc(sigSenseName(sk, 0).toLowerCase()) + ' or ' + esc(sigSenseName(sk, 1).toLowerCase()) + ': one test each.</p>' : '') +
      (g.call ? '<p class="muted">Call your shot is on. Each reading first asks what you expect.</p>' : '') +
      '<div class="actions">' + (sigKind(g.src).hints === false ? '' : '<button class="btn quiet" data-act="sig-hint">Hint · 1 test</button>') + '<button class="btn" data-act="sig-manual">' + (g.manual ? 'Close the manual' : 'Manual') + '</button></div>' + sigEndHTML(g) + '</section>';
    return '<section class="tray"><p class="eyebrow">Bench</p><h2>Pick ' + what + '</h2>' + coachLine +
      '<p>' + sigCap(W.outs) + ' are free to look at, and show roughly what they are getting. ' + esc(sigCap(sigToolWords(rig, 'meter'))) + ': the level at one point. ' + esc(sigCap(sigToolWords(rig, 'scope'))) + ': the level and the pattern. Compare what you read with the manual. Nothing here tells you what is wrong.</p>' +
      (C.senses ? '<p>You can also ' + esc(sigSenseName(sk, 0).toLowerCase()) + ' or ' + esc(sigSenseName(sk, 1).toLowerCase()) + ': each costs a test and a little time. Anything that smells or looks wrong you notice for free as soon as you can get at it.</p>' : '') +
      (g.call ? '<p class="muted">Call your shot is on. Each reading first asks what you expect.</p>' : '') +
      '<div class="actions">' + (sigKind(g.src).hints === false ? '' : '<button class="btn quiet" data-act="sig-hint">Hint · 1 test</button>') + '<button class="btn" data-act="sig-manual">' + (g.manual ? 'Close the manual' : 'Manual') + '</button></div>' + sigEndHTML(g) + '</section>';
  }
  if (sel.k === 'm') {
    var m = M[sel.i], mi0 = C.mods[sel.i], isOpen = (G.opn >> sel.i) & 1, ports = KS.bits(mi0.ports).map(function (i) { return esc(P[i].n); });
    var swc = KS.swapCost(C, sel.i), parent = mi0.parent >= 0 ? M[mi0.parent] : null, kids = mi0.sub.map(function (k) { return esc(M[k].name); });
    var bill = C.bill, sw = bill.swap[sel.i];
    // What the open cover gives: the module's own parts. A sealed one still cannot be measured, and a part in a box
    // inside it waits for that box.
    var sealedIn = P.some(function (q, qi) { return !!q.s && C.modOf[qi] === sel.i; });
    var openLine = 'The cover is off. ' + (kids.length ? 'Its own parts can be measured' + (sealedIn ? ', all but a sealed one' : '') + ', and the boxes inside it can be opened.'
      : sealedIn ? 'The parts inside can be fixed, and all but a sealed one can be measured.' : 'Every part inside can be measured and fixed.');
    h = '<section class="tray live"><div class="tray-head"><h2>' + esc(m.name) + '</h2><span class="chip">Module</span><span class="chip">' + (isOpen ? 'Open' : 'Closed') + '</span>' +
      (parent ? '<span class="chip">In ' + esc(parent.name) + '</span>' : '') + '</div>' + sigHintTip(g, sel) +
      (m.line ? '<p>' + esc(m.line) + '</p>' : '') + '<p class="reading">' + (isOpen ? openLine : ports.length ? 'With the cover on you can test: ' + ports.join(', ') + '.' : 'Nothing in it can be tested with the cover on.') + '</p>' +
      (kids.length ? '<p class="muted">Inside it: ' + sigAnd(kids) + '.</p>' : '') + sigSenseLine(g, 'm' + sel.i);
    if (sigCallingAt(g, { m: sel.i })) return h + sigCallHTML(g) + '</section>';
    h += (g.info ? sigModInfoHTML(g, sel.i) : '<p class="sig-about"><button class="link" data-act="sig-info">About this module</button></p>');
    if (g.swapArm === sel.i) {
      return '<section class="tray live asks"><div class="tray-head"><h2>' + esc(m.name) + '</h2></div><div class="confirm" data-dismissible="sig-swap-no"><div><p>Swap <b>' + esc(m.name) + '</b>? ' + (sigBillScored(g) ? 'It adds ' : 'It counts as ' + swc + ' tests, and adds ') + sigMoney(sw.usd) + ' in parts and ' + sw.min + ' minutes to the bill. ' +
        (sigKind(g.src).wrongEnds ? 'If the fault is outside it, this job ends there.' : 'If the fault is outside it, it is a wrong fix: ' + (sigBillScored(g) ? '' : KS.WRONG_COST + ' more tests, ') + 'the new module is still charged, and ' +
        (KS.MAX_WRONG - G.wrong === 1 ? 'it uses your last spare.' : 'it uses one of your ' + (KS.MAX_WRONG - G.wrong) + ' spares.')) + '</p>' +
        '<div class="actions"><button class="btn tool" data-act="sig-swap-yes">Yes, swap it</button><button class="btn" data-act="sig-swap-no">Not yet</button></div></div></div></section>';
    }
    h += '<div class="actions">';
    if (!isOpen && KS.canOpen(G, sel.i)) h += '<button class="btn tool" data-act="sig-open">Open the cover · 1 test<span class="sig-price"> · ' + bill.open[sel.i] + ' min</span></button>';
    h += sigSenseButtons(g, { m: sel.i });
    if (KS.canSwap(G, sel.i)) h += '<button class="btn" data-act="sig-swap">Swap the module · counts as ' + swc + '<span class="sig-price"> · ' + sigMoney(sw.usd) + '</span></button>';
    h += '</div>';
    if (parent && !KS.canSwap(G, sel.i)) h += '<p class="muted">It sits inside ' + esc(parent.name) + '. Open that first to reach it.</p>';
    else h += '<p class="muted">A new module fixes the system if the fault is inside it, but you will not know which part it was.</p>';
    return h + '</section>';
  }
  // A part already fixed in vain is known healthy: fixing it again would only spend another spare.
  var triedFix = G.steps.some(function (s) { return s.k === 'fix' && s.ok === false && !s.comeback && s.p === sel.i; });
  var i = sel.i, p = P[i], mi = C.modOf[i], reading, probe = KS.canProbe(G, i), fixable = KS.canFix(G, i) && !triedFix;
  if (R.scope[i] !== undefined) reading = esc(sigCap(sigTool(sk, 'scope', P[i]))) + ': ' + sigWords('scope', R.scope[i], sk, P[i]) + '.';
  else if (R.meter[i] !== undefined) reading = esc(sigCap(sigTool(sk, 'meter', P[i]))) + ': ' + sigWords('meter', R.meter[i], sk, P[i]) + '.';
  else if (p.s) reading = 'Sealed. It cannot be measured, so test around it.';
  else reading = 'Not measured yet.';
  if (R.free[i] !== undefined) reading = 'It shows ' + sigWords('free', R.free[i], sk, P[i]) + '. ' + (R.scope[i] !== undefined || R.meter[i] !== undefined ? reading : '');
  if (p.t === 'switch') reading = 'It is ' + onoff((G.cfg >> C.swBit[i]) & 1).toLowerCase() + '. ' + reading;
  h = '<section class="tray live"><div class="tray-head"><h2>' + esc(p.n) + '</h2><span class="chip">' + esc(sigTypeName(sk, p.t, p)) + '</span>' +
    (p.s ? '<span class="chip">Sealed</span>' : p.b ? '<span class="chip">Buried</span>' : '') + (mi >= 0 ? '<span class="chip">' + esc(M[mi].name) + '</span>' : '') + '</div>' + sigHintTip(g, sel) +
    '<p>' + esc(sigTypeLineFor(sk, p.t, p)) + '</p><p class="reading">' + reading + '</p>' + sigSenseLine(g, 'p' + i) + sigKnownGood(g, i, R) + sigMeansHTML(g, i, R) +
    // While a call is open the page stays shut: it would give the answer to the call.
    (sigCallingAt(g, { p: i }) ? '' : g.info ? sigPartInfoHTML(g, i) : '<p class="sig-about"><button class="link" data-act="sig-info">About this part</button></p>');
  if (sigCallingAt(g, { p: i })) return h + sigCallHTML(g) + '</section>';
  // While the fault is being named, the choice is a sheet over the screen (sigFixSheetHTML), not a list in the tray.
  h += '<div class="actions">';
  if (probe && R.scope[i] === undefined) {
    if (R.meter[i] === undefined) h += '<button class="btn tool" data-act="sig-meter">' + esc(sigCap(sigTool(sk, 'meter', P[i]))) + ' · ' + plural(sigCost(g, 'meter', i), 'test', 'tests') + '</button>';
    h += '<button class="btn tool" data-act="sig-scope">' + esc(sigCap(sigTool(sk, 'scope', P[i]))) + ' · ' + plural(sigCost(g, 'scope', i), 'test', 'tests') + '</button>';
  }
  if (p.t === 'switch') h += '<button class="btn tool" data-act="sig-flip">Switch it ' + onoff(!((G.cfg >> C.swBit[i]) & 1)).toLowerCase() + ' · 1 test</button>';
  h += sigSenseButtons(g, { p: i });
  if (R.free[i] !== undefined && Object.prototype.hasOwnProperty.call(g.voices || {}, p.n)) h += '<button class="btn quiet" data-act="sig-listen">Listen · free</button>';
  var nx = sigNextOpen(g, i);
  // On a job scored by its bill the repair's labor counts as much as the part: quote both, as the bill will show them.
  if (fixable) h += '<button class="btn" data-act="sig-fix">Fix this part<span class="sig-price"> · ' + sigMoney(C.bill.fix[i].usd) + (sigBillScored(g) ? ' · ' + C.bill.fix[i].min + ' min' : '') + '</span></button>';
  else if (nx >= 0) h += '<button class="btn" data-act="sig-open">Open ' + esc(M[nx].name) + ' · 1 test<span class="sig-price"> · ' + C.bill.open[nx] + ' min</span></button>';
  h += '</div>';
  if (triedFix) h += '<p class="muted">You already replaced this part, and it was not the fault. It is healthy.</p>';
  else if (!fixable && nx >= 0) h += '<p class="muted">It sits inside ' + esc(M[nx].name) + ', which is closed. Open the cover' + (nx !== mi ? 's on the way in' : '') + ' to fix a part in it, or swap the whole module.</p>';
  if (g.coach) h += KS.suspectParts(C, G.H).indexOf(i) >= 0 ? '<div class="status sus"><p>Still a suspect</p></div>' : '<div class="status clr"><p>Ruled out by your readings</p></div>';
  return h + '</section>';
}
/* Naming the fault: a sheet over the screen, so the choice and its confirm always fit. It closes three ways, never
   committing (sig-fix-no). The modes are the part's own; picking one shows what a wrong fix costs. */
function sigFixSheetHTML(g) {
  var G = g.G, sel = sigSel(g);
  if (!g.fixing || !sel || sel.k !== 'p' || !sigLive()) return '';
  var i = sel.i, p = g.rig.parts[i], sk = g.rig.skin;
  var triedFix = G.steps.some(function (s) { return s.k === 'fix' && s.ok === false && !s.comeback && s.p === i; });
  if (!KS.canFix(G, i) || triedFix) return '';
  // Once a fault is picked, the choices shrink to their names so the confirm fits under them on a small phone.
  var auto = sigFixAuto(g), wrongLine = sigWrongLine(g, i) + (typeof earnFixLine === 'function' ? earnFixLine(g) : '');
  if (auto && g.mode >= 0) return fitSheet('sig-fix-no', 'Replace ' + esc(p.n) + '?', '<div class="confirm"><div><p>Replace <b>' + esc(p.n) + '</b>? ' + wrongLine + '</p>' +
    '<div class="actions"><button class="btn tool" data-act="sig-fix-yes">Yes, replace it</button><button class="btn" data-act="sig-fix-no">Not yet, keep testing</button></div></div></div>', 'sig-fix-sheet');
  var h = '<div class="sig-modes' + (g.mode >= 0 ? ' picked' : '') + '" role="group" aria-label="What is wrong with it">';
  KS.modesFor(p.t, g.rig, KS.mainIns(p)).forEach(function (m) {   // the ordinary inputs only, as the engine judges a fix
    h += '<button class="btn sig-mode' + (g.mode === m ? ' on' : '') + '" data-act="sig-mode" data-mode="' + m + '" aria-pressed="' + (g.mode === m ? 'true' : 'false') + '"><b>' + esc(sigModeName(sk, m, p)) + '</b><span>' + esc(sigModeLineFor(sk, m, p)) + '</span></button>';
  });
  h += '</div>';
  if (g.mode >= 0) {
    h += '<div class="confirm"><div><p>Fix <b>' + esc(p.n) + '</b> as <b>' + esc(sigModeName(sk, g.mode, p).toLowerCase()) + '</b>? ' + wrongLine + '</p>' +
      '<div class="actions"><button class="btn tool" data-act="sig-fix-yes">Yes, fix it</button><button class="btn" data-act="sig-fix-no">Not yet, keep testing</button></div></div></div>';
  } else h += '<p class="muted sig-fix-pick">Pick what is wrong with it. You confirm next.</p>';
  return fitSheet('sig-fix-no', 'What is wrong with ' + esc(p.n) + '?', h, 'sig-fix-sheet');
}
// The words of a call, or '' when the value is not one this step could have been called as (a damaged kept bench).
function sigCallWord(s, v, sk) {
  var W = sigW(sk);
  if (typeof v !== 'number' || v !== Math.floor(v) || v < 0 || v > 255) return '';
  if (s.k === 'sense') return esc(sigSenseWord(sk, s.s, v));
  if (s.k === 'meter') return v < W.levels.length ? sigWords('meter', v, sk) : '';
  if (s.k === 'scope') return (v >> 3) < W.levels.length && ((v >> 3) === 0 || (v & 7) < W.shapes.length) ? sigWords('scope', v, sk) : '';
  return sigWords(s.k, v, sk);
}
// True when the one explanation still fitting is the no-fault one (an inspection of a healthy system). Once a
// single explanation is left it never changes, so a hint logged at that point can be worded from it later.
function sigOnlyNone(g) {
  var G = g && g.G;
  return !!(G && G.C && G.H && G.H.length === 1 && typeof G.C.none === 'number' && G.C.none >= 0 && G.H[0] === G.C.none);
}
function sigStepText(g, s) {
  var P = g.rig.parts, M = g.rig.modules || [], nm = s.p !== undefined && P[s.p] ? '<b>' + sigPN(g.rig, P[s.p].n) + '</b>' : '', cost = s.c > (s.k === 'scope' ? KS.SCOPE_COST : 1) ? ' for ' + s.c + ' tests' : '';
  var sk = g.rig.skin, call = Object.prototype.hasOwnProperty.call(g.calls || {}, s.n) ? g.calls[s.n] : null, said = '';
  // A kept bench can hand back a call that is no level, pattern or sense word at all: it is logged as a wrong call, without a word.
  var cw = call && call.v >= 0 ? sigCallWord(s, call.v, sk) : '';
  if (call) said = call.v < 0 ? ' No call.' : (cw ? ' You called ' + cw : ' Your call') + ': ' + (call.right ? '<b class="sig-call-ok">right</b>.' : '<b class="sig-call-miss">wrong</b>.');
  switch (s.k) {
    case 'sense': return esc(sigSensePast(sk, s.s)) + ' at ' + (s.m !== undefined && M[s.m] ? '<b>' + esc(M[s.m].name) + '</b>' : nm) + ': ' + esc(sigSenseWord(sk, s.s, s.val)) + '.' + said;
    case 'meter': return esc(sigCap(sigTool(sk, 'meter', P[s.p]))) + ' on ' + nm + cost + ': ' + sigWords('meter', s.val, sk, P[s.p]) + '.' + said;
    case 'scope': return esc(sigCap(sigTool(sk, 'scope', P[s.p]))) + ' on ' + nm + cost + ': ' + sigWords('scope', s.val, sk, P[s.p]) + '.' + said;
    case 'flip': return 'Switched ' + nm + ' ' + onoff(s.on).toLowerCase() + '. ' + (s.changed ? 'Something you can see changed.' : 'Nothing you can see changed.');
    case 'open': return 'Opened <b>' + esc(M[s.m].name) + '</b>.';
    case 'hint': return s.a ? 'Bought a hint: ' + sigActText(g, s.a) + '.' : s.before > 1 ? 'Asked for a hint. It had no test to suggest.' : sigOnlyNone(g) ? 'Asked for a hint. Your readings already left nothing wrong.' : 'Asked for a hint. Your readings already point to one fault.';
    case 'ask': var qa = (g.questions || [])[s.q]; return qa ? 'Asked: ' + esc(qa.q) + ' <i>' + esc(qa.a) + '</i>' : 'Asked the customer a question.';
    case 'compare': return esc(KS.compareWord ? KS.compareWord(sk) : 'Compared with a working one') + '. Its readings now show beside yours.';
    // Past tense, as every other line: the skin's word is the button's label, so it follows in brackets.
    case 'signoff': var sw0 = KS.signoffWord(sk) || ''; return 'Signed it off' + (sw0 && sw0 !== 'Sign it off' ? ' (' + esc(sw0.toLowerCase()) + ')' : '') + '. ' + (s.ok ? (s.proven ? 'Nothing else was left to explain what you saw.' : 'Other explanations still fit.') : 'There was a fault in it.');
    case 'giveup': return 'Handed it back unfixed.';
    case 'reopen': return 'The customer is back: the new <b>' + esc(sigTargetName(g, s.target)) + '</b> died too. Another part, one that comes before it, killed it. The job is open again.';
    case 'swap':
      if (s.comeback) return 'Swapped <b>' + esc(M[s.m].name) + '</b>. It works again, for now.';
      // On a healthy inspection (a false alarm) there was no fault anywhere: the line must not say it is somewhere else.
      return 'Swapped <b>' + esc(M[s.m].name) + '</b>. ' + (s.ok ? 'The system works again.' : (s.falseAlarm ? 'Nothing was wrong with it. ' : 'The fault is not in it. ') + (sigBillScored(g) ? 'The new module stays on the bill.' : '+' + KS.WRONG_COST + ' tests.'));
    case 'fix':
      var mw = esc(sigModeName(sk, s.mode, P[s.p]).toLowerCase());
      if (s.comeback) return 'Replaced ' + nm + ' (' + mw + '). It works again, for now.';
      if (!s.ok) return 'Fixed ' + nm + ' (' + mw + '), but ' + (s.falseAlarm ? 'nothing was wrong with it. ' : 'it was not the fault. ') + (sigBillScored(g) ? 'The new part stays on the bill.' : '+' + KS.WRONG_COST + ' tests.');
      if (!s.rightMode) return 'Fixed ' + nm + ' (' + mw + '). Right part, but it ' + esc(sigModePastFor(sk, s.trueMode, P[s.p])) + '.';
      return 'Fixed ' + nm + ' (' + mw + '). ' + (s.verdict === 'proven' ? 'It was the only explanation left.' : 'Other explanations still fit.');
  }
  return '';
}
function sigLogHTML(g, review) {
  var G = g.G, show = review || g.coach, h = '<ol class="steps">';
  // An inspection that looked healthy at the start: "nothing is wrong" was one of the explanations, and is no fault.
  var al0 = sigHasNone(G) && G.alibi ? G.alibi[G.C.none] : null, none0 = sigHasNone(G) && !(al0 && al0.step === 0) && G.hyps0 > 0;
  h += '<li><span class="n">0</span><span>' + (show && none0 ? 'At the start: <b>' + (G.hyps0 - 1) + '</b> ' + (G.hyps0 - 1 === 1 ? 'possible fault' : 'possible faults') + ', in ' + plural(G.suspects0, 'part', 'parts') + ', fit what the ' + sigW(g.rig.skin).outs + ' show. So did nothing being wrong.'
    : show ? 'At the start: <b>' + G.hyps0 + '</b> ' + (G.hyps0 === 1 ? 'possible fault' : 'possible faults') + ', in ' + plural(G.suspects0, 'part', 'parts') + ', could explain what the ' + sigW(g.rig.skin).outs + ' show.'
    : 'The job is on the bench. ' + sigCap(sigW(g.rig.skin).outs) + ' show what they are getting. Compare them with the manual before you spend a test.') + '</span><span></span></li>';
  // On an inspection the counts are of faults alone, as the opener and the HUD give them: "nothing is wrong" is
  // taken out of a step's count for as long as it still fitted (its alibi says at which step it stopped).
  var insp = sigHasNone(G), causes = insp ? 'Possible faults ' : 'Possible causes ';
  function noneAt(n, after) { return insp && (!al0 || !(al0.step < n + (after ? 1 : 0))) ? 1 : 0; }
  function span(s) { return causes + Math.max(0, s.before - noneAt(s.n, 0)) + ' → ' + Math.max(0, s.after - noneAt(s.n, 1)) + '.' + (insp && al0 && al0.step === s.n ? ' Nothing being wrong no longer fits.' : ''); }
  G.steps.forEach(function (s) {
    var tag = '', sub = '';
    if (show) {
      if (s.k === 'ask' || s.k === 'compare') tag = '<span class="q soft">' + (s.k === 'ask' ? 'Asked' : 'Compared') + '</span>';
      else if (s.k === 'signoff') tag = '<span class="q ' + (s.ok ? (s.proven ? 'sharp' : 'soft') : 'miss') + '">' + esc(sigVerdictName(g, s.verdict)) + '</span>';
      else if (s.k === 'giveup') tag = '<span class="q miss">Handed back</span>';
      else if (s.comeback) tag = '<span class="q miss">Comeback</span>';
      else if (s.k === 'reopen') { tag = '<span class="q miss">Back again</span>'; sub = span(s) + ' The dead replacement rules it out, and points to a part before it.'; }
      else if (s.falseAlarm) tag = '<span class="q miss">' + esc(sigVerdictName(g, s.verdict)) + '</span>';
      else if (s.k === 'fix') tag = !s.ok ? '<span class="q miss">Wrong part</span>' : !s.rightMode ? '<span class="q miss">Wrong diagnosis</span>' : '<span class="q ' + (s.verdict === 'proven' ? 'sharp' : 'soft') + '">' + esc(sigVerdictName(g, s.verdict)) + '</span>';
      else if (s.k === 'swap') tag = s.ok ? '<span class="q soft">Swapped</span>' : '<span class="q miss">Wrong module</span>';
      else if (s.k === 'hint') tag = '<span class="q soft">Hint</span>';
      else {
        tag = '<span class="q ' + s.q + '">' + QLABEL[s.q] + '</span>';
        sub = span(s);
        if (s.q === 'none') sub += ' Every fault still possible gives this same reading, so it could not tell them apart.';
        if (s.q === 'extra') sub += ' You already had proof before this test.';
        if (s.q === 'setup') sub += ' No news by itself, but it opened a better test.';
        if ((s.q === 'none' || s.q === 'soft') && s.best && review) sub += ' Sharper: ' + sigActText(g, s.best) + '.';
      }
    }
    h += '<li><span class="n">' + s.n + '</span><span>' + sigStepText(g, s) + '</span>' + (tag || '<span></span>') + (sub ? '<span class="sub">' + sub + '</span>' : '') + '</li>';
  });
  return h + '</ol>';
}
// What was broken, in words, with what it did to the loads and gauges at the opening setting.
function sigBrokenHTML(g) {
  if (!g.cul) return '<h2>Nothing was wrong.</h2><p>Every part was healthy. On an inspection, proving that is the job.</p>';
  var C = g.G.C, P = g.rig.parts, c = g.cul, nm = sigSubject(g.rig, P[c.p].n, { written: !!frFieldJob(g), cap: true }), mode = KS.MODES[c.mode], t, base = C.cfg0 * C.n, sk = g.rig.skin;
  t = nm + ' ' + esc(sigCulpritPast(g, mode, P[c.p]));
  if (mode === 'short') {
    var f = (P[c.p].i || [])[0], sibs = [];
    P.forEach(function (q, j) { if (j !== c.p && (q.i || []).indexOf(f) >= 0) sibs.push(esc(q.n)); });
    t += ', dragging ' + (f >= 0 ? esc(P[f].n) : 'its feed') + ' down' + (sibs.length > 3 ? ', so the ' + sibs.length + ' other parts on it got less too' : sibs.length ? ', so ' + sigAnd(sibs) + ' got less too' : '');   // a headline: Details names them all
  }
  var T = C.hyps[C.trueH].sig, sym = [];
  C.free.forEach(function (i) {
    var a = KS.coarse(T[base + i]), b = KS.coarse(C.healthy[base + i]);
    if (a !== b) sym.push(sigPN(g.rig, P[i].n) + ' showed ' + sigWords('free', a, sk, P[i]) + '. With nothing wrong: ' + sigWords('free', b, sk, P[i]));
  });
  var mi = C.modOf[c.p];
  return '<h2>' + t + '.</h2><p class="sig-faultline"><b>' + esc(sigModeName(sk, mode, P[c.p])) + '.</b> ' + esc(sigModeLineFor(sk, mode, P[c.p])) + '</p>' +
    (sym.length ? '<p>' + sym.join('. ') + '.' + (mi >= 0 ? ' It sits in ' + esc(g.rig.modules[mi].name) + '.' : '') + '</p>' : '');
}
/* The par line for players, without the solver's wasted steps: a flip undone by the next flip of the same switch
   (nothing read in between), and a cover opened with nothing measured or fixed inside it afterward. */
function sigCleanLine(g) {
  var line = g.line.slice(), C = g.G.C, cul = g.cul, i, j, changed = true;
  while (changed) {
    changed = false;
    for (i = 0; i + 1 < line.length && !changed; i++) {
      if (line[i].k === 'flip' && line[i + 1].k === 'flip' && line[i].p === line[i + 1].p) { line.splice(i, 2); changed = true; }
    }
  }
  return line.filter(function (a, n) {
    if (a.k !== 'open') return true;
    // Nested: an outer cover counts too, when the fault or a later reading sits in a module inside it.
    if (cul && ((C.mods[a.m].mask >> cul.p) & 1)) return true;
    for (j = n + 1; j < line.length; j++) {
      var b = line[j];
      if ((b.k === 'meter' || b.k === 'scope') && ((C.mods[a.m].mask >> b.p) & 1) && !((C.mods[a.m].ports >> b.p) & 1)) return true;
    }
    return false;
  });
}
/* ---------- ending a job without a fix: signing it off, or handing it back ---------- */
// An inspection can be signed off (nothing is wrong). A timed job that is not an inspection can be handed back when
// time runs short, since nothing else can end it. Both ask first.
function sigEndHTML(g) {
  var G = g.G, C = G.C, sk = g.rig.skin, word = KS.signoffWord ? KS.signoffWord(sk) : '', h = '';
  if (C.inspect) {
    if (g.endArm === 'signoff') return '<div class="confirm" data-dismissible="sig-end-no"><div><p><b>' + esc(word || 'Sign it off') + '?</b> You are saying nothing is wrong. If there is a fault in it, that is a missed fault: the worst result there is.</p>' +
      '<div class="actions"><button class="btn tool" data-act="sig-signoff-yes">Yes, ' + esc((word || 'sign it off').toLowerCase()) + '</button><button class="btn" data-act="sig-end-no">Not yet</button></div></div></div>';
    h += '<p class="sig-end"><button class="btn" data-act="sig-signoff">' + esc(word || 'Sign it off') + ' · free</button> <span class="muted">when you are sure nothing is wrong.</span></p>';
  } else if (C.limit !== null && C.limit !== undefined) {
    if (g.endArm === 'giveup') return '<div class="confirm" data-dismissible="sig-end-no"><div><p><b>Hand it back unfixed?</b> The job ends with no repair, and the customer pays for the time.</p>' +
      '<div class="actions"><button class="btn tool" data-act="sig-giveup-yes">Yes, hand it back</button><button class="btn" data-act="sig-end-no">Not yet</button></div></div></div>';
    h += '<p class="sig-end"><button class="btn quiet" data-act="sig-giveup">Hand it back</button> <span class="muted">if time is running out.</span></p>';
  }
  return h;
}
// A question asked by keyboard: the pressed button is gone after the redraw, and the focus falls on the first button of
// the question (its Yes, so a held or doubled Enter would commit it), or, where the question's panel is not the part
// panel, on the page heading. It goes to the button that commits nothing instead, as a sheet parks it on Close (the
// deep bench does the same in tree-swap). Nothing moves for the pointer, or when the focus is somewhere else.
function sigAskFocus(yes, no) {
  try {
    var a = document.activeElement, on = !!(a && a.getAttribute && a.getAttribute('data-act') === yes);
    if (!on && typeof focusKbd !== 'undefined' && focusKbd) on = !a || a === document.body || !!(a.matches && a.matches('h1, [role="heading"]'));
    var el = on ? $app.querySelector('[data-act="' + no + '"]') : null;
    if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
  } catch (e) { /* focus is a courtesy */ }
}
/* The second tap of a double tap must not answer the question the first one opened, nor repeat what the first one
   paid for: the screen is redrawn at once, and on a phone the Yes (or the same button again) is under the finger by
   then. The tap that did it notes its time; the same kind of tap within SIG_TAP_GRACE ms of it is passed by. Only real
   events carry a time (as PANEL_GRACE in src/ui4.js), so keys, timers and the tests are never held back. */
var SIG_TAP_GRACE = 400, sigTapAt = null, sigTapKey = '';
function sigEvT(ev) { var t = ev ? ev.timeStamp : null; return typeof t === 'number' && isFinite(t) ? t : null; }
function sigTapNote(ev, key) { sigTapAt = sigEvT(ev); sigTapKey = sigTapAt === null ? '' : key; }
function sigTapTwice(ev, key) { var t = sigEvT(ev); return t !== null && sigTapAt !== null && sigTapKey === key && t >= sigTapAt && t - sigTapAt < SIG_TAP_GRACE; }
ACT['sig-signoff'] = function (el, ev) { var g = sigLive(); if (g && g.G.C.inspect) { g.endArm = 'signoff'; g.sel = ''; sigTapNote(ev, 'signoff'); render(); sigAskFocus('sig-signoff-yes', 'sig-end-no'); } };
ACT['sig-giveup'] = function (el, ev) { var g = sigLive(); if (g && !g.G.C.inspect) { g.endArm = 'giveup'; g.sel = ''; sigTapNote(ev, 'giveup'); render(); sigAskFocus('sig-giveup-yes', 'sig-end-no'); } };
ACT['sig-end-no'] = function () { var g = sigLive(); if (g) { g.endArm = ''; render(); } };
ACT['sig-signoff-yes'] = function (el, ev) {
  var g = sigLive();
  if (!g || g.endArm !== 'signoff' || sigTapTwice(ev, 'signoff')) return;
  g.endArm = '';
  var st = sigDo({ k: 'signoff' });
  if (st && !st.ok) toast('There was a fault in it. That is a missed fault.');
  render();
};
// Handing back is the player's choice, not an engine action: the job is closed as failed with verdict 'gave-up'.
ACT['sig-giveup-yes'] = function (el, ev) {
  var g = sigLive();
  if (!g || g.endArm !== 'giveup' || sigTapTwice(ev, 'giveup')) return;
  g.endArm = ''; g.sel = '';
  if (g.drawer === 'sus' || g.drawer === 'brief') g.drawer = '';     // neither is drawn on the result: do not leave one open unseen
  var G = g.G;
  G.failed = true; G.verdict = 'gave-up';
  G.steps.push({ n: G.steps.length + 1, k: 'giveup', cost: { min: 0, usd: 0 } });
  sigFinish(g);
  sfx.wrong();
  render();
};

/* ---------- comebacks ---------- */
// A fix or swap on a part the hidden fault destroys closes the job as if it worked (verdict 'comeback'). The car
// drives off; a week later the phone rings. Until then nothing reveals the answer.
function sigPending(g) { return g.G.verdict === 'comeback'; }
function sigTargetName(g, t) { return t && t.m !== undefined ? g.rig.modules[t.m].name : t ? g.rig.parts[t.p].n : ''; }
function sigPendingHTML(g) {
  var G = g.G, t = G.comeback && G.comeback.target, nm = esc(sigTargetName(g, t)), fc = sigFace(g);
  // The bill card opens as a sheet, as on the finished result: inline it pushed "A week later…" out of the phone's
  // bottom sheet. Up front, one line: the bill so far and the customer's face (no fair bill: it prices the true repair).
  var billLine = stBench(g) && !stBillShown(g) ? '<p class="sig-billline">' + fc.face + ' The customer is <b>' + esc(fc.word.toLowerCase()) + '</b>.</p>'
    : '<p class="sig-billline">Bill <b>' + sigMoney(G.bill.total) + '</b> · ' + fc.face + ' ' + esc(fc.word) + '</p>';
  return '<section class="result sig-result sig-pending"><div class="result-top"><div class="stamp hunch' + (g.stamped ? '' : ' in') + '">' + SIG_VERDICT.comeback + '</div></div>' +
    (g.stamped = true, '') +
    '<h2>The new ' + nm + ' works. The customer leaves happy.</h2>' +
    '<p>You replaced ' + nm + ' and the symptom went away. Whether that was the fault, or only where it showed, you will find out if they come back.</p>' +
    billLine +
    // Once the job is recorded as a comeback (sigSettle: another job or a deep system was opened over it), the week
    // cannot pass here any more: the callback has it now, and a repair made here would be saved nowhere.
    '<div class="actions">' + (g.recorded ? '' : '<button class="btn tool" data-act="sig-comeback">A week later…</button>') + '<button class="btn quiet" data-act="sig-leave">Leave</button></div>' +
    '<p class="sig-more"><button class="btn small" data-act="sig-details">The bill</button></p>' +
    sigClosedSheet(fitSheet('sig-details-close', 'The bill', sigBillHTML(g), 'sig-details-sheet'), g.details) + '</section>';
}
ACT['sig-comeback'] = function () {
  var g = app.sig;
  if (!g || !sigPending(g) || g.recorded) return;
  var t = g.G.comeback.target, st = KS.act(g.G, { k: 'reopen' });
  if (!st) return;
  g.stamped = false; g.sel = ''; g.hint = null; g.endArm = ''; g.details = false;
  g.woke = false;                             // the reopened job wakes up again when the real fault is fixed
  sfx.phone();
  toast('The phone rings. The new ' + sigTargetName(g, t) + ' has died, and the problem is back.');
  render();
};
/* The proof in one line (v99): how many possible causes were left after each step that narrowed them (a wrong fix narrows too), in the order
   the player took them. It is the player's own path, shown only on a finished job, where the review already tells
   it step by step. At most six numbers: a long trace keeps its start and its last four. */
function sigFunnelHTML(g) {
  var G = g.G, seq = [], last = Number(G.hyps0), v = G.verdict, i, h, out;
  if (!(last > 1) || !isFinite(last) || v === 'cleared' || (G.C && G.C.inspect)) return '';   // an inspection has no cause to find
  seq.push(last);
  (G.steps || []).forEach(function (s) {
    if (typeof s.after === 'number' && s.after >= 1 && s.after < last) { last = s.after; seq.push(last); }
  });
  if (seq.length < 2) return '';
  out = seq.length > 6 ? [seq[0], 0].concat(seq.slice(-4)) : seq;
  h = '<p class="sig-funnel' + (last === 1 && (v === 'proven' || v === 'cleared') ? ' sure' : '') + '" role="img" aria-label="Possible causes left after each step: ' + seq.join(', ') + '"><span>Causes left</span>';
  for (i = 0; i < out.length; i++) h += (i ? '<i aria-hidden="true">›</i>' : '') + (out[i] ? '<b style="--fx-i:' + i + '">' + out[i] + '</b>' : '<b class="gap">…</b>');
  return h + '</p>';
}
function sigResultHTML(g) {
  var G = g.G, st = frStars(g), v = G.verdict || 'failed', last = G.steps[G.steps.length - 1] || {};
  var cls = v === 'proven' || v === 'cleared' ? 'proven' : v === 'failed' || v === 'misdiagnosed' || v === 'missed' || v === 'false-alarm' || v === 'gave-up' ? 'bust' : 'hunch';
  var h = '<section class="result sig-result"><div class="result-top"><div class="stamp ' + cls + (g.stamped ? '' : ' in') + '">' + esc(sigVerdictName(g, v)) + '</div>';
  g.stamped = true;
  var cs = sigCallStats(g);
  if (G.solved) h += '<p class="stars" role="img" aria-label="' + st + ' of 3 stars">' + fxStarStr(st) + '</p>';
  if (cs.mark) h += sigMarkHTML();
  // The customer asks first; nothing about the fault shows until the answer (src/ext/framing.js).
  if (frAsking(g)) return h + '</div>' + frAskHTML(g) + '</section>';
  // Up front: the stamp, the stars, what was wrong in one line, the bill line and the buttons. Everything else folds
  // away under Details, so the result fits on a phone without scrolling.
  var br = sigBrokenHTML(g), cut = br.indexOf('</h2>') + 5, lead = br.slice(cut);
  h += '</div>' + sigFunnelHTML(g) + br.slice(0, cut) + frAfterHTML(g) + (typeof earnWhy === 'function' ? earnWhy(g) : '');
  var more = sigWhyHTML(g);
  if (cs.made || g.call) {
    more += '<p class="sig-calls">' + (cs.made ? 'Called ' + cs.right + ' of ' + plural(cs.made, 'reading', 'readings') + ' right.' : 'You made no calls.') +
      (cs.readings > cs.made ? ' ' + plural(cs.readings - cs.made, 'reading was', 'readings were') + ' taken with no call.' : '') +
      (cs.mark ? ' Proven at or under par, and every call was right.' : '') + '</p>';
  }
  var say = '';
  if (v === 'proven') say = '<p>When you fixed it, no other fault still fit what you had measured. That is proof.</p>';
  else if (v === 'hunch') say = '<p>Right part, right fault. But ' + plural(last.before - 1, 'other explanation', 'other explanations') + ' still fit when you made the call. You guessed well. You did not know.</p>';
  else if (v === 'misdiagnosed') say = '<p>You found the right part but named the wrong fault. The system works again, but the diagnosis on the ticket is wrong.</p>';
  else if (v === 'repaired') say = '<p>The new module fixed it. You never found out which part failed, and the swap counts as ' + (last.k === 'swap' && last.m !== undefined ? KS.swapCost(G.C, last.m) : KS.SWAP_PENALTY) + ' tests.</p>';
  else if (v === 'cleared' || v === 'cleared-hunch' || v === 'missed' || v === 'false-alarm') say = '<p>' + esc(KS.verdictLine(g.rig.skin, v)) + '</p>';
  else if (v === 'gave-up') say = '<p>You ran out of time and handed it back unfixed. The review below shows what each reading was telling you.</p>';
  else say = '<p>Three wrong fixes and the spares are gone. The review below shows what each reading was telling you.</p>';
  lead = say + lead;
  var fc = sigFace(g), starter = stBench(g);
  // The starter result (src/ext/starter.js): the customer's face without the sums, and the skills under Details.
  if (starter) h = h.replace(/<p class="fr-gain">[\s\S]*?<\/p>/, function (m) { more = m + more; return ''; });
  if (starter && !stBillShown(g)) h += '<p class="sig-billline">' + fc.face + ' The customer is <b>' + esc(fc.word.toLowerCase()) + '</b>.</p>';
  else h += '<p class="sig-billline">Bill <b>' + sigMoney(G.bill.total) + '</b>' + (g.parBill ? (g.parBill.fair ? ' · fair bill ' : ' · par bill ') + sigMoney(sigFairTotal(g)) : '') + ' · ' + fc.face + ' ' + esc(fc.word) + '</p>';
  if (sigBillScored(g)) more += '<p class="muted sig-billrule">Stars here go by the bill. Three stars: you proved it, with no wrong fix and no hint, for the fair bill or less. Two stars: up to one and a half times the fair bill.</p>';
  if (G.reopened) lead += '<p class="sig-comeback-note"><b>The comeback.</b> The first repair replaced the part where the problem showed, not the part causing it, so the new one died too. When a replacement fails again, look at what feeds it for the part that is killing it.</p>';
  more += '<dl class="score"><div><dt>Tests</dt><dd>' + G.tests + '</dd></div><div><dt>Wrong fixes</dt><dd>' + G.wrong + '</dd></div><div><dt>Total</dt><dd>' + KS.score(G) + '</dd></div><div><dt>Par</dt><dd>' + g.par + '</dd></div></dl>' + sigBillHTML(g);
  var fix = g.cul ? sigActText(g, { k: 'fix', p: g.cul.p, mode: g.cul.mode }) : esc((KS.signoffWord(g.rig.skin) || 'Sign it off').toLowerCase());
  var line = sigCleanLine(g);
  more += '<p class="muted sig-perfect">The shortest sure way to solve this job: ' + (line.length ? line.map(function (a) { return sigActText(g, a); }).join(', then ') + ', then ' + fix : fix + ' straight away, because the ' + sigW(g.rig.skin).outs + ' already proved it') +
    '. Par is the number of tests that is always enough to be sure, whatever the readings turn out to be.</p>';
  var K = sigKind(g.src), again = K.again === false ? '' : '<button class="btn" data-act="sig-again">' + (g.src && g.src.kind === 'daily' ? 'Practice run' : 'Run it again') + '</button>';
  var extra = frCardButton(g) + '<button class="btn" data-act="sig-share">Share result</button>', man = '<button class="btn" data-act="sig-manual">Manual</button>';
  // The starter result keeps three buttons; the card, Share and the manual move into Details. They go on its first
  // page (lead): at the end of more they fell behind the shortest-way line, which sigDetailPages gives the last page.
  if (starter) lead += '<div class="actions st-more">' + extra + man + '</div>';
  if (typeof earnHTML === 'function') h += earnHTML(g);
  h += '<div class="actions">' + (K.buttons ? K.buttons(g) || '' : '') + sigNextButton(g.src) + (starter ? again : extra + again + man) +
    '<button class="btn quiet" data-act="sig-leave">Leave</button></div>' + (K.note ? K.note(g) || '' : '') + sigSetDoneNote(g.src);
  // The rest opens as a sheet over the screen, so nothing on the result moves.
  h += '<p class="sig-more"><button class="btn small" data-act="sig-details">Details</button></p>';
  h += sigClosedSheet(fitSheet('sig-details-close', 'Details', sigDetailPages(g, lead, sigMoveHTML(g), more), 'sig-details-sheet'), g.details) + frCardSheet(g);
  return h + '</section>';
}
// The fourth mark: a target, drawn as its own badge beside the stars.
function sigMarkHTML(small) {
  return '<span class="sig-mark' + (small ? ' small' : '') + '"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2"/><circle cx="10" cy="10" r="4.6"/><circle class="dot" cx="10" cy="10" r="1.6"/></svg>Every call right</span>';
}
function viewSigPlay() {
  var g = app.sig;
  if (!g) { app.screen = 'home'; $app.className = 'wrap screen-home'; return SCREENS.home(); }
  var G = g.G, C = G.C, rig = g.rig, done = G.solved || G.failed, pend = sigPending(g), sus = KS.suspectParts(C, G.H), cleared = 0, i;
  if (g.coach && !done) for (i = 0; i < C.n; i++) if (sus.indexOf(i) < 0) cleared |= (1 << i);
  if (!done) cleared |= frCrossedMask(g);                       // the suspects the player crossed off
  // A comeback still pending keeps the answer hidden: the customer has not been back yet. So does the customer's
  // question, until it is answered.
  var hide = pend || frAsking(g);
  // Solved: the system is drawn working again (healthy free readings), and it wakes up once, the first time it is drawn.
  var wake = !!G.solved && !g.woke;
  if (G.solved) g.woke = true;
  var board = sigBoardSVG(g, { up: done ? 0 : SIG_UP_BENCH, layer: g.layer || '', sel: done ? '' : g.sel, act: !done, reveal: done && !hide, cleared: cleared, culprit: done && !hide && g.cul ? g.cul.p : -1, fixed: !!G.solved, wake: wake, culpritCls: G.solved ? 'fixed' : 'bust' });
  var skin = SKIN_LABEL.hasOwnProperty(rig.skin) && /^[a-z]+$/.test(rig.skin) ? rig.skin : 'electric';
  var starter = stBench(g);
  var cls = (g.sel && !done ? ' has-sel' : '') + (done ? ' is-done' : '') + (g.drawer === 'log' ? ' log-open' : '') + (starter ? ' st-on' + (stBillShown(g) ? '' : ' st-nobill') : ''), K = sigKind(g.src);
  var h = '<div class="play sig-play skin-' + skin + cls + '"><div class="play-main"><div class="sheetstack"><div class="ticket sig-ticket"><div class="ticket-top">' +
    '<button class="link" data-act="sig-leave">← Leave</button><span>' + sigLabel(g.src) + '</span>' +
    (sigCallTaught(g.src) && !(starter && !g.call) ? '<label class="coach" for="sig-call" title="Say what you expect before each reading"><input type="checkbox" id="sig-call"' + (g.call ? ' checked' : '') + (done ? ' disabled' : '') + '> Call your shot</label>' : '') +
    '<label class="coach" for="sig-coach" title="Coach crosses off every cause your readings rule out"><input type="checkbox" id="sig-coach"' + (g.coach ? ' checked' : '') + (done || K.coach === false ? ' disabled' : '') + '> Coach</label>' + sndBtn('play-snd') + '</div>' +
    (K.banner ? K.banner(g) || '' : '') + '<h1>' + esc(rig.title) + '</h1>' + (rig.story ? '<p class="complaint sig-complaint">' + esc(rig.story) + '</p>' : '') +
    '<p class="sig-verdict' + (starter && !done && !G.C.inspect ? ' st-goal' : '') + '">' + (done ? 'Verdict: <b>' + esc(sigVerdictName(g, G.verdict || 'failed')) + '</b>' : G.C.inspect ? 'Not decided yet. ' + esc(KS.signoffWord(rig.skin) || 'Sign it off') + ' when you are sure nothing is wrong, or find the fault.' : starter ? esc(stVerdictLine(g)) : 'Not solved yet. When you are sure, fix the part and say what was wrong with it.') + '</p>' +
    // The starter bench (src/ext/starter.js) waits with Suspects and the Bench log until the job is over.
    '<div class="actions sig-bar">' + (done ? '' : '<button class="btn small" data-act="sig-drawer" data-d="brief" aria-expanded="' + (g.drawer === 'brief' ? 'true' : 'false') + '">Briefing</button>' + (starter ? '' : frSusButton(g, 'sig-drawer'))) +
    '<button class="btn small" data-act="sig-manual" aria-expanded="' + (g.manual ? 'true' : 'false') + '">Manual</button>' +
    (starter && !done ? '' : '<button class="btn small sig-logbtn" data-act="sig-drawer" data-d="log" aria-expanded="' + (g.drawer === 'log' ? 'true' : 'false') + '">Bench log</button>') +
    (done || K.hints === false ? '' : '<button class="btn small quiet" data-act="sig-hint">Hint · 1 test</button>') + '</div></div>';
  h += sigHudHTML(g) + '<div class="bench sig-bench" data-sel="' + esc(done ? '' : g.sel) + '"><div class="sig-scroll">' + board + '</div>' +
    // The wires button sits on the bench, not in the ticket's row: a sixth button there wraps the row on a 360 px phone.
    (sigHasSupports(rig) ? '<button class="btn small sig-layerbtn" data-act="sig-layer" aria-label="Wires shown: ' + SIG_LAYER_WORDS[g.layer || ''] + '">Wires: ' + SIG_LAYER_WORDS[g.layer || ''] + '</button>' : '') + '</div></div>' + sigLegend(rig) + '</div><div class="play-side">';
  // The tray, with a close button whenever something is picked: closing deselects and cancels a pending choice.
  var tray = pend ? sigPendingHTML(g) : done ? sigResultHTML(g) : sigTrayHTML(g);
  if (!done && (g.sel || g.endArm)) tray = tray.replace('<section class="tray live">', '<section class="tray live" data-dismissible="sig-unsel">').replace('<section class="tray">', '<section class="tray" data-dismissible="sig-unsel">').replace('<div class="tray-head">', '<div class="tray-head">' + closeX('sig-unsel'));
  h += tray;
  if (!done && sigBillScored(g)) h = sigBillWords(g, h);
  if (!done && KS.portionsLeft && KS.portionsLeft(G) === 0) h = h.replace(/data-act="sig-(meter|scope)"/g, '$& disabled');
  h += '<section class="log sig-log"' + (g.drawer === 'log' ? ' data-dismissible="sig-drawer-close"' : '') + '><h3>' + (done && !pend ? 'Job review' : 'Bench log') + (g.drawer === 'log' ? '<span class="sig-log-x">' + closeX('sig-drawer-close') + '</span>' : '') + '</h3>' + sigLogHTML(g, done && !pend) + '</section>';
  h += '</div>';
  // Drawers: the briefing (the job's story, its scene, what can be seen) and the manual. Each closes with its X,
  // a click outside it, or Escape.
  if (g.drawer === 'brief' && !done && typeof fxIntroOn === 'function' && fxIntroOn(g)) h += fxIntroHTML(g);
  else if (g.drawer === 'brief' && !done) {
    h += '<aside class="sig-drawer sig-brief" role="dialog" aria-label="Briefing" data-dismissible="sig-drawer-close"><div class="tray-head"><h3>Briefing</h3>' + (typeof fxIntroButton === 'function' ? fxIntroButton(g) : '') + closeX('sig-drawer-close') + '</div>' +
      sigBriefPages(g, (rig.story ? '<p class="complaint">' + esc(rig.story) + '</p>' : '') + (g.scene ? '<p class="sig-scene">' + esc(g.scene) + '</p>' : ''), sigBenchNowHTML(g) + sigWorkOrderHTML(g)) +
      // One plain way out, so no one has to find the x to begin.
      (function (row) { return typeof rsBriefGo === 'function' ? rsBriefGo(g, row) : row; })('<div class="actions sig-brief-go"><button class="btn tool" data-act="sig-drawer-close">' + (G.steps.length ? 'Back to the bench' : 'Start the job') + '</button></div>') + '</aside>';
  }
  if (g.drawer === 'sus' && !done) h += frSusHTML(g, 'sig-drawer-close');
  h += sigFixSheetHTML(g);
  if (g.manual) {
    h += '<aside class="sig-drawer" role="dialog" aria-label="Service manual" data-dismissible="sig-drawer-close"><section class="sig-manual-panel"><div class="tray-head"><h3>Service manual</h3>' +
      '<button class="btn small quiet" data-act="go" data-to="manual">Full page</button>' + closeX('sig-drawer-close') + '</div>' + sigManualHTML(rig, C, G.cfg, { head: 'h3', state: sigManState(g) }) + '</section></aside>';
  }
  return h + '</div>';
}

/* ---------- the list ---------- */
function sigFig(k, v) { return '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>'; }
function viewService() {
  var d = sigData(), key = todayKey(), day = sigDailyFor(key), rec = sigGet(d.daily, key), g = app.sig;
  var h = topBar() + '<header class="section"><h1>Service jobs</h1><p class="lede">Read the instruments, compare them with the manual, find the part and name its fault.</p></header>';
  if (g && !(g.G.solved || g.G.failed)) {
    h += '<section class="callout sig-onbench"><div><strong>On the bench:</strong> ' + esc(g.rig.title) + ', ' + plural(g.G.tests, 'test', 'tests') + ' in.</div><button class="btn small" data-act="go" data-to="sigplay">Back to the job</button></section>';
  }
  // The Call your shot preference is for the next job: while one is on the bench, the room goes to the way back to it.
  if (!(g && !(g.G.solved || g.G.failed))) h += '<section class="section sig-callpref"><label class="coach" for="sig-call-pref"><input type="checkbox" id="sig-call-pref"' + (d.call ? ' checked' : '') + '> Call your shot</label>' +
    '<p class="muted">Before each reading, say what you expect it to show. A call costs nothing. Prove a job at or under par with every call right to earn a fourth mark.</p></section>';
  h += '<section class="section sig-daily"><p class="eyebrow">Today’s job · the same for everyone</p><h2>' + esc(day.rig.title) + '</h2>' +
    '<p class="chips"><span class="chip">' + LEVELS[day.level] + '</span><span class="chip">' + day.rig.parts.length + ' parts</span><span class="chip">' + plural(day.rig.modules.length, 'module', 'modules') + '</span><span class="chip">par ' + day.par + '</span></p>';
  if (rec) {
    h += '<p><b>' + SIG_VERDICT[rec.verdict] + '</b> ' + sigRecLine(rec) + '. <span class="stars">' + starStr(rec.stars) + '</span>' + (rec.mark ? ' ' + sigMarkHTML(true) : '') + '</p>' +
      '<div class="actions"><button class="btn tool" data-act="sig-share-daily">Share result</button><button class="btn" data-act="sig-daily">Practice run</button></div>';
  } else h += '<p>' + esc(day.say || day.rig.story) + '</p><div class="actions"><button class="btn tool" data-act="sig-daily">' + sigDayBtn('Play today’s job') + '</button></div>';
  h += '</section><section class="section"><h2>Random job</h2><p class="muted">A made-up system at the level you pick.</p><div class="actions">' +
    LEVELS.map(function (l, i) { return '<button class="btn" data-act="sig-random" data-level="' + i + '">' + l + '</button>'; }).join('') + '</div></section>' +
    '<section class="section sig-inspect-row"><h2>Inspections</h2><p class="muted">Is anything wrong at all? Some of these are healthy. Check enough to be sure, then sign it off or find the fault, before the time runs out.</p><div class="actions">' +
    LEVELS.map(function (l, i) { return '<button class="btn" data-act="sig-inspect" data-level="' + i + '">' + l + '</button>'; }).join('') + '</div></section>';
  // Your shop's sets first, then the rest in their usual order.
  var sets = sigSets(), mine = typeof shellShop === 'function' && shellShop() ? shellShopSets(shellShop()).map(function (s) { return s.id; }) : [];
  if (mine.length) sets = sets.filter(function (s) { return mine.indexOf(s.id) >= 0; }).concat(sets.filter(function (s) { return mine.indexOf(s.id) < 0; }));
  // Every set as a tile that opens its own page (#jobs-<id>): nothing on this screen unfolds or moves.
  if (sets.length) {
    h += '<section class="section sig-sets"><h2>Written jobs, by set</h2><div class="fit-tiles fit-fill">';
    sets.forEach(function (s) {
      var dn = 0;
      (s.jobs || []).forEach(function (j) { var r0 = sigGet(d.jobs, j.id); if (r0 && r0.stars > 0) dn++; });   // done as everywhere else: any stars
      // A trade added after the shell set up its pages (src/ext/shell.js) gets its page now.
      if (!SCREENS['jobs-' + s.id] && /^[a-z0-9-]+$/.test(s.id) && typeof shellTradeView === 'function') SCREENS['jobs-' + s.id] = shellTradeView(s.id);
      var to = SCREENS['jobs-' + s.id] ? 'jobs-' + s.id : '';
      if (to) h += fitTile('go', ' data-to="' + esc(to) + '"', '', esc(s.title), dn + '/' + (s.jobs || []).length + ' done', s.blurb || '');
    });
    h += '</div></section>';
  }  if (!sets.length) h += '<p class="muted">No written jobs are installed yet. The daily and random jobs are always here.</p>';
  h += '<section class="section sig-guide-sec"><h2>Before you start</h2><p class="lede">Meters, scopes, covers and swaps, and how one failed part can drag down a healthy neighbor.</p>' +
    '<div class="actions"><button class="btn" data-act="go" data-to="service-guide">How to troubleshoot</button></div></section>';
  if (d.played) h += '<section class="section"><h2>Your record</h2><dl class="sig-figs">' + sigFig('Jobs finished', d.played) + sigFig('Fixed', d.solved) + sigFig('Proven', d.proven) + '</dl></section>';
  return h;
}

/* ---------- actions ---------- */
function sigLive() { var g = app.sig; return g && !g.G.solved && !g.G.failed ? g : null; }
// The tests action a adds to G.tests, for a kind's budget. Fixes, swaps, asks and signoffs add none.
function sigTestsFor(g, a) {
  if (a.k === 'meter' || a.k === 'scope' || a.k === 'flip' || a.k === 'open' || a.k === 'sense') return KS.actCost(g.G.C, a);
  return a.k === 'hint' ? 1 : a.k === 'compare' ? (KS.COMPARE_COST || 1) : 0;
}
function sigDo(a, sound) {
  var g = sigLive();
  if (!g) return null;
  if (g.drawer === 'brief' && a.k !== 'ask' && a.k !== 'compare') g.drawer = '';      // asking happens in the briefing
  var K = sigKind(g.src), cap = K.budget ? K.budget(g) : null;
  if (cap !== null && cap !== undefined && sigTestsFor(g, a) > cap - g.G.tests) { toast('No tests left on this job.'); return null; }
  var st = KS.act(g.G, a);
  if (!st) { if (KS.canAfford && !KS.canAfford(g.G, a)) toast(KS.portionsLeft && KS.portionsLeft(g.G) === 0 && (a.k === 'meter' || a.k === 'scope') ? 'No ' + sigPortionWord(g.rig.skin) + ' left. Decide with what you know.' : 'Not enough time left for that.'); return null; }
  if (K.wrongEnds && (st.k === 'fix' || st.k === 'swap') && !st.ok && !g.G.solved && !g.G.failed) { g.G.failed = true; g.G.verdict = 'failed'; }
  g.hint = null;
  g.fixing = false;
  g.mode = -1;
  g.swapArm = -1;
  sigCallClear(g);
  if (g.G.solved || g.G.failed) {
    if (g.drawer === 'sus' || g.drawer === 'brief') g.drawer = '';   // neither is drawn on the result: do not leave one open unseen
    g.sel = ''; sigFinish(g); (g.G.verdict === 'proven' ? sfx.proven : g.G.solved ? sfx.hunch : sfx.wrong)();
    if (g.G.solved) sigListenHealthy(g);
  }
  else if (sound) sound();
  return st;
}
function sigReveal() {
  try {
    var g = app.sig, el = g && g.sel && typeof document.querySelector === 'function' ? document.querySelector('[data-s="' + g.sel + '"]') : null;
    if (el && el.focus) el.focus({ preventScroll: false });
  } catch (e) { /* focus is a courtesy */ }
}
ACT['sig-sel'] = function (el) {
  var g = sigLive(), s = el.getAttribute('data-s') || '', m = /^([pm])(\d+)$/.exec(s);
  if (!g || !m) return;
  var i = Number(m[2]);
  if (m[1] === 'p' ? !(i < g.rig.parts.length && sigVis(g, i) !== 'hidden') : !(i < (g.rig.modules || []).length)) return;
  g.endArm = '';
  g.sel = g.sel === s ? '' : s;
  if (g.drawer === 'brief') g.drawer = '';
  sigAchInfoSeen(g);
  g.fixing = false; g.mode = -1; g.swapArm = -1;
  sigCallClear(g);
  render();
};
function sigCallClear(g) { g.calling = null; g.callLv = -1; g.callSh = -1; }
// The call row opened by keyboard: the tool button is gone, and the focus falls on "No idea", where a held or doubled
// Enter would take the reading with no call made. It goes to Cancel, which spends nothing.
function sigCallFocus() {
  try {
    var a = document.activeElement, el = a && a.getAttribute && a.getAttribute('data-act') === 'sig-call-none' ? $app.querySelector('[data-act="sig-call-cancel"]') : null;
    if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
  } catch (e) { /* focus is a courtesy */ }
}
// Can action a be paid for now (the kind's test budget, the time left, the portions)? The same tests sigDo refuses on.
function sigPayable(g, a) {
  var K = sigKind(g.src), cap = K.budget ? K.budget(g) : null;
  if (cap !== null && cap !== undefined && sigTestsFor(g, a) > cap - g.G.tests) return false;
  return !KS.canAfford || KS.canAfford(g.G, a);
}
function sigProbe(k) {
  var g = sigLive(), sel = g && sigSel(g);
  if (!sel || sel.k !== 'p') return;
  var R = sigReadMap(g.G);
  if (!KS.canProbe(g.G, sel.i) || R.scope[sel.i] !== undefined || (k === 'meter' && R.meter[sel.i] !== undefined)) return;
  if (g.call && sigPayable(g, { k: k, p: sel.i })) {   // ask for the call first; the reading waits for it
    g.calling = { k: k, p: sel.i }; g.callLv = -1; g.callSh = -1; g.fixing = false; g.mode = -1;
    render();
    sigCallFocus();
    return;
  }
  if (!sigDo({ k: k, p: sel.i }, sfx.probe)) return;
  render();
}
// Take the reading the call row was opened for. v is the call (a level or a code), or -1 for no idea.
function sigCalled(v) {
  var g = sigLive(), c = g && g.calling;
  if (!c) return;
  var st = sigDo(c.k === 'sense' ? sigSenseAct(c, c.s) : { k: c.k, p: c.p }, sfx.probe);
  if (st) g.calls[st.n] = { v: v, right: v >= 0 && v === st.val };
  else sigCallClear(g);                           // refused (sigDo said why): the call row does not stay open
  render();
}
// A sense at the picked part or closed module: data-sense is the sense. With Call your shot on, the call comes first.
ACT['sig-sense'] = function (el) {
  var g = sigLive(), t = g && sigSenseTarget(g), s = Number(el && el.getAttribute('data-sense'));
  if (!t || !(s >= 0 && s < KS.SENSES.length && s === Math.floor(s)) || !KS.canSense(g.G, sigSenseAct(t, s))) return;
  if (g.call && sigPayable(g, sigSenseAct(t, s))) {
    g.calling = t.m !== undefined ? { k: 'sense', m: t.m, s: s } : { k: 'sense', p: t.p, s: s };
    g.callLv = -1; g.callSh = -1; g.fixing = false; g.mode = -1; g.swapArm = -1;
    render();
    sigCallFocus();
    return;
  }
  if (sigDo(sigSenseAct(t, s), sfx.probe)) render();
};
ACT['sig-call-sense'] = function (el) {
  var g = sigLive(), v = Number(el && el.getAttribute('data-v')), c = g && g.calling;
  if (!c || c.k !== 'sense' || !(v >= 0 && v < (KS.SENSE_READS[KS.SENSES[c.s]] || []).length && v === Math.floor(v))) return;
  sigCalled(v);
};
ACT['sig-meter'] = function () { sigProbe('meter'); };
ACT['sig-scope'] = function () { sigProbe('scope'); };
ACT['sig-call-level'] = function (el) {
  var g = sigLive(), v = Number(el.getAttribute('data-v'));
  if (!g || !g.calling || g.calling.k === 'sense' || !(v >= 0 && v <= 3 && v === Math.floor(v))) return;
  if (g.calling.k === 'meter') { sigCalled(v); return; }
  g.callLv = v;
  if (v === 0) sigCalled(0);
  else if (g.callSh >= 0) sigCalled(KS.SIG(v, g.callSh));
  else render();
};
ACT['sig-call-shape'] = function (el) {
  var g = sigLive(), v = Number(el.getAttribute('data-v'));
  if (!g || !g.calling || g.calling.k !== 'scope' || !(v >= 0 && v <= 5 && v === Math.floor(v))) return;
  g.callSh = v;
  if (g.callLv > 0) sigCalled(KS.SIG(g.callLv, v));
  else render();
};
ACT['sig-call-none'] = function () { var g = sigLive(); if (g && g.calling) sigCalled(-1); };
ACT['sig-call-cancel'] = function () { var g = sigLive(); if (g && g.calling) { sigCallClear(g); render(); } };
ACT['sig-listen'] = function () {
  var g = sigLive(), sel = g && sigSel(g);
  if (sel && sel.k === 'p' && Object.prototype.hasOwnProperty.call(g.voices || {}, g.rig.parts[sel.i].n)) { sigListen(g, sel.i); sigAchHook('listen', g); }
};
// The button is in the same place after the flip, saying the opposite: the second tap of a double tap would flip the
// switch back and pay for both (sigTapTwice).
ACT['sig-flip'] = function (el, ev) {
  var g = sigLive(), sel = g && sigSel(g);
  if (!sel || sel.k !== 'p' || g.rig.parts[sel.i].t !== 'switch' || sigTapTwice(ev, 'flip' + sel.i)) return;
  if (sigDo({ k: 'flip', p: sel.i }, sfx.flip)) { sigTapNote(ev, 'flip' + sel.i); render(); }
};
function sigModOfSel(g) {
  var sel = sigSel(g);
  if (!sel) return -1;
  return sel.k === 'm' ? sel.i : sigNextOpen(g, sel.i);
}
ACT['sig-open'] = function () {
  var g = sigLive(), m = g ? sigModOfSel(g) : -1;
  if (m < 0 || !KS.canOpen(g.G, m)) return;
  if (sigDo({ k: 'open', m: m }, sfx.open)) render();
};
ACT['sig-swap'] = function () { var g = sigLive(), sel = g && sigSel(g); if (sel && sel.k === 'm' && KS.canSwap(g.G, sel.i)) { g.swapArm = sel.i; render(); sigAskFocus('sig-swap-yes', 'sig-swap-no'); } };
// Closed from its own button (the keyboard's place since sigAskFocus), the focus goes back to the button that asked,
// not to the panel's first tool: a held Enter would go on to press that one, and on a closed module it is "Open the
// cover", a paid test nobody chose. Held on Swap it only asks and closes again. Only when the focus was on "Not yet" itself; otherwise nothing moves.
ACT['sig-swap-no'] = function () {
  var g = sigLive(), on = false;
  if (!g) return;
  try { var a = document.activeElement; on = !!(a && a.getAttribute && a.getAttribute('data-act') === 'sig-swap-no'); } catch (e) { on = false; }
  g.swapArm = -1; render();
  if (!on) return;
  try { var el = $app.querySelector('[data-act="sig-swap"]:not([disabled])'); if (el && typeof el.focus === 'function') el.focus({ preventScroll: true }); } catch (e) { /* focus is a courtesy */ }
};
ACT['sig-swap-yes'] = function () {
  var g = sigLive();
  if (!g || g.swapArm < 0) return;
  var st = sigDo({ k: 'swap', m: g.swapArm }, sfx.swap);
  if (st && !st.ok && !g.G.failed) { sfx.wrong(); toast((st.falseAlarm ? 'That module was fine. ' : 'The fault was not in that module. ') + (sigBillScored(g) ? 'The new module still goes on the bill.' : 'That cost ' + KS.WRONG_COST + ' tests.')); }
  render();
};
/* The first lessons come before the one that teaches naming a fault (Academy lesson 4). There a fix names only the
   part: the fault's name is filled in (the true one when the part is right, any of the part's own otherwise, which is
   wrong either way), and the result says what it was. The verdict still comes from the evidence, as everywhere. */
function sigFixAuto(g) { return typeof acadNoNaming === 'function' && acadNoNaming(g); }
function sigAutoMode(g, i) {
  var C = g.G.C, t = C.trueH >= 0 ? C.hyps[C.trueH] : null, ms = KS.modesFor(g.rig.parts[i].t, g.rig, KS.mainIns(g.rig.parts[i]));
  return t && t.p === i ? t.m : ms.length ? ms[0] : -1;
}
// A part already replaced in vain has no fix sheet (the tray says so): the X key must not arm one that cannot be drawn.
function sigTriedFix(g, i) { return (g.G.steps || []).some(function (s) { return s.k === 'fix' && s.ok === false && !s.comeback && s.p === i; }); }
ACT['sig-fix'] = function () { var g = sigLive(), sel = g && sigSel(g); if (sel && sel.k === 'p' && KS.canFix(g.G, sel.i) && !sigTriedFix(g, sel.i)) { g.fixing = true; g.mode = sigFixAuto(g) ? sigAutoMode(g, sel.i) : -1; render(); } };
ACT['sig-mode'] = function (el) {
  var g = sigLive(), sel = g && sigSel(g), m = Number(el.getAttribute('data-mode'));
  if (!sel || sel.k !== 'p' || !g.fixing || KS.modesFor(g.rig.parts[sel.i].t, g.rig, KS.mainIns(g.rig.parts[sel.i])).indexOf(m) < 0) return;
  g.mode = m;
  render();
};
ACT['sig-fix-no'] = function () { var g = sigLive(); if (g) { g.fixing = false; g.mode = -1; render(); } };
ACT['sig-fix-yes'] = function () {
  var g = sigLive(), sel = g && sigSel(g);
  if (!sel || sel.k !== 'p' || g.mode < 0) return;
  var name = g.rig.parts[sel.i].n, st = sigDo({ k: 'fix', p: sel.i, mode: g.mode });
  if (st && !st.ok && !g.G.failed) { sfx.wrong(); toast(name + ' was fine. ' + (sigBillScored(g) ? 'The new part still goes on the bill.' : 'That cost ' + KS.WRONG_COST + ' tests.')); }
  render();
};
ACT['sig-hint'] = function () {
  var g = sigLive();
  if (!g) return;
  if (sigKind(g.src).hints === false) { toast('No hints on this job.'); return; }
  // A hint asked for again with nothing done since is the same hint (the engine picks by the bench alone): it is
  // shown again, not bought again. A double tap on the button, or a second press of H, would else pay twice for it.
  var last = g.G.steps[g.G.steps.length - 1], again = !!last && last.k === 'hint', st = again ? last : sigDo({ k: 'hint' });
  if (!st) return;
  if (again) { if (g.drawer === 'brief') g.drawer = ''; g.fixing = false; g.mode = -1; g.swapArm = -1; sigCallClear(g); }
  if (st.a) { g.hint = st.a; g.endArm = ''; g.sel = st.a.k === 'open' || (st.a.k === 'sense' && st.a.m !== undefined) ? 'm' + st.a.m : 'p' + st.a.p; sfx.probe(); }
  // No step to suggest is not always proof: with the portions used up, several causes can still fit.
  // With none left the engine drops a meter or scope suggestion: say that, not that nothing would tell more.
  else if (g.G.H.length > 1 && KS.portionsLeft && KS.portionsLeft(g.G) === 0 && KS.suggest && KS.suggest(g.G)) toast('The best test left needs ' + sigPortionWord(g.rig.skin) + ', and you have none left.');
  // On an inspection the one explanation left can be "nothing is wrong": then there is no fault to fix.
  else if (g.G.H.length === 1 && sigOnlyNone(g)) toast('Your readings already leave nothing wrong. ' + ((KS.signoffWord && KS.signoffWord(g.rig.skin)) || 'Sign it off') + '.');
  else toast(g.G.H.length > 1 ? 'No test you can still do would tell you more. Decide with what you know.' : 'Your readings already point to one fault. Fix it.');
  render();
  sigReveal();
};
// data-tab opens the manual on that page (the part panel's Open the test point table).
// Which wires the board shows: all, the signal path, or the supports (only offered on a board that has supports).
ACT['sig-layer'] = function () { var g = app.sig; if (!g) return; g.layer = SIG_LAYERS[(SIG_LAYERS.indexOf(g.layer || '') + 1) % SIG_LAYERS.length]; render(); };
ACT['sig-manual'] = function (el) { var g = app.sig, t = el && el.getAttribute ? el.getAttribute('data-tab') : null; if (g) { g.manual = !g.manual; if (g.manual && sigManTab(t)) sigManState(g).tab = t; if (g.manual && sigLive()) sigAchHook('manual', g); render(); } };
ACT['sig-back'] = function () { go(app.sig ? 'sigplay' : 'home'); };
// Where a job goes back to: its kind's own screen, the Garage daily, its set's job list, else Today (where the
// daily, random jobs and the job of the week start). Never the old every-set list (#service).
function sigLeaveTo(g) {
  var s = g && g.src;
  if (typeof sigKind(s).leave === 'function') return sigKind(s).leave(s);
  if (sigKind(s).leave) return sigKind(s).leave;
  if (s && s.kind === 'gdaily') return 'garage-daily';
  if (s && s.kind === 'job' && typeof ACAD_SET === 'string' && s.set === ACAD_SET && SCREENS.academy) return 'academy';   // a lesson goes back to the Academy, in one step
  if (s && s.kind === 'job' && s.set && SCREENS['jobs-' + s.set]) return 'jobs-' + s.set;
  return 'home';
}
// Leave settles a comeback still pending (the job is recorded as one) and hands it to the callbacks before the
// bench is cleared: after the render the job is gone and svc-back.js would never see it.
ACT['sig-leave'] = function () {
  var g = app.sig, back = sigLeaveTo(g);
  if (g && sigPending(g)) { sigFinish(g, true); if (typeof bkWatch === 'function') bkWatch(g); }
  app.sig = null; go(back);
};
/* ---------- closing panels: an X, a click outside, or Escape. Closing never commits anything. ---------- */
function sigUnsel(g) { g.sel = ''; g.fixing = false; g.mode = -1; g.swapArm = -1; g.endArm = ''; sigCallClear(g); }
ACT['sig-unsel'] = function () { var g = app.sig; if (g) { sigUnsel(g); render(); } };
ACT['sig-drawer'] = function (el) {
  var g = app.sig, d = el.getAttribute('data-d');
  if (!g || ['brief', 'log', 'sus'].indexOf(d) < 0) return;
  if (g.frSus) g.frSus.pick = '';
  g.drawer = g.drawer === d ? '' : d; g.manual = false;
  render();
};
ACT['sig-drawer-close'] = function () { var g = app.sig; if (g) { g.drawer = ''; g.manual = false; render(); } };
ACT['sig-again'] = function () {
  var g = app.sig;
  if (!g || sigKind(g.src).again === false) return;
  var src = JSON.parse(JSON.stringify(g.src));
  if (src.kind === 'daily' || src.kind === 'gdaily' || src.kind === 'shpday') src.practice = true;
  src.again = true;                                       // played again: practice, never paid twice (shift.js, z-earn.js)
  sigStart(g.rig, src);
};
// A sheet kept in the markup while closed: hidden, and not counted as an open panel (no data-dismissible).
function sigClosedSheet(html, open) { return open ? html : html.replace('<div class="fit-sheet-back"', '<div class="fit-sheet-back" hidden').replace(/ data-dismissible="[a-z-]+"/, ''); }
ACT['sig-details'] = function () { var g = app.sig; if (g) { g.details = !g.details; render(); } };
ACT['sig-details-close'] = function () { var g = app.sig; if (g && g.details) { g.details = false; render(); } };
ACT['sig-share'] = function () { if (app.sig) shareText(sigShare(app.sig)); };
// The day the screen was last drawn on: its daily buttons (here, on Play, on the shift card) show that day's job and
// result. Kept in memory only.
var sigDrawnDay = '';
AFTER_RENDER.push(function () { sigDrawnDay = todayKey(); });
// The result shared is the one on the screen: the day it was drawn on (a screen left open over midnight still shares it).
ACT['sig-share-daily'] = function () { var r = sigGet(sigData().daily, sigDrawnDay || todayKey()); if (r && r.share) shareText(r.share); };
// A day's job (the service daily, the Garage daily) gets one real try. The try starts when the job does: a job left
// unfinished, or lost to a reload, saves no result, so without this mark it could be scouted and then replayed as a
// first try. save.x.dstart = { <kind>: day key it was started }.
function sigDayStarted(kind, key) { var m = save.x.dstart; return !!(m && typeof m === 'object' && !Array.isArray(m) && m[kind] === key); }
function sigDayGate(kind, key, practice) {
  if (practice) return true;
  if (sigDayStarted(kind, key)) { toast('Today’s try was already started. This run is practice.'); return true; }
  var m = save.x.dstart;
  // A later day's try already started (the clock was ahead): the mark is not moved back, so that day's try stays spent.
  // Only a day or two ahead: a mark further off (a damaged save, a clock once set wrong) is written over.
  if (m && typeof m === 'object' && typeof m[kind] === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m[kind]) && m[kind] > key && typeof gdShift === 'function' && m[kind] <= gdShift(key, 2)) { toast('A later day’s try was already started. This run is practice.'); return true; }
  if (!m || typeof m !== 'object' || Array.isArray(m)) m = save.x.dstart = {};
  m[kind] = key; persist();
  return false;
}
// The day's real try still on the bench (left by Escape or a tab, the job kept): go back to it, never start over.
function sigDayLive(kind, key) {
  var g = app.sig;
  return !!(g && g.src && g.src.kind === kind && g.src.key === key && !g.src.practice && !(g.G.solved || g.G.failed));
}
// The words on a button that starts today's job: back to a live try, practice once the try is spent, else play.
function sigDayBtn(play) {
  var key = todayKey();
  return sigDayLive('daily', key) || (typeof rsCan === 'function' && rsCan(key)) ? 'Back to the job' : sigDayStarted('daily', key) ? 'Practice run' : play;
}
ACT['sig-daily'] = function () {
  var key = todayKey(), d = sigDailyFor(key);
  // The screen was drawn on an earlier day (left open over midnight): its button shows yesterday's job or says
  // "Practice run", and would start the new day's one real try with nothing said. Draw the new day's screen instead
  // and say so; nothing is started (the Garage daily does the same, src/ext/gdaily.js).
  if (sigDrawnDay && sigDrawnDay !== key) { toast('A new day has started. Here is today’s job.'); render(); return; }
  if (sigDayLive('daily', key)) { go('sigplay'); return; }
  sigStart(d.rig, { kind: 'daily', key: key, practice: sigDayGate('daily', key, !!sigGet(sigData().daily, key)) });
};
ACT['sig-random'] = function (el) {
  var level = Math.max(0, Math.min(2, Number(el.getAttribute('data-level')) | 0)), seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  sigStart(genDress(KS.generate2(seed, level)), { kind: 'random', level: level, seed: seed });
};
// A generated inspection. Building one can take a moment, so it is built after the screen says so.
ACT['sig-inspect'] = function (el) {
  var level = Math.max(0, Math.min(2, Number(el.getAttribute('data-level')) | 0)), seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
  toast('Preparing an inspection…');
  var go2 = function () { sigStart(genDress(KS.generate2(seed, level, { inspect: true })), { kind: 'random', level: level, seed: seed, inspect: true }); };
  if (typeof setTimeout === 'function') setTimeout(go2, 30); else go2();
};
ACT['sig-job'] = function (el) {
  var f = sigFindJob(el.getAttribute('data-set'), el.getAttribute('data-id'));
  if (!f) return;
  var src = { kind: 'job', set: f.set.id, setTitle: f.set.title, id: f.job.id };
  // A deep system plays on the level screen (src/ext/tree.js), one board at a time.
  if (f.job.tree && typeof treeStart === 'function') treeStart(f.job, src);
  else if (f.job.rig) sigStart(f.job.rig, src);
  else toast('This system cannot be opened here.');
};
// The next job in its set not yet solved, looking past this one first and then round from the start. Null when the
// whole set is solved (its result then says so, sigSetDoneNote), or for a job that is not from a set.
function sigNextJob(src) {
  if (!src || src.kind !== 'job' || typeof src.set !== 'string') return null;
  var f = sigFindJob(src.set, src.id), d = sigData();
  if (!f) return null;
  var list = (f.set.jobs || []).filter(function (j) { return j && typeof j.id === 'string' && (j.rig || j.tree); }), at = -1;
  list.forEach(function (j, i) { if (j.id === src.id) at = i; });
  if (at < 0) return null;
  var round = list.slice(at + 1).concat(list.slice(0, at)), open = round.filter(function (j) { var r = sigGet(d.jobs, j.id); return !r || !(r.stars > 0); });
  var j = open[0] || null;
  return j ? { set: f.set.id, id: j.id, title: j.rig ? j.rig.title : (j.tree && j.tree.title) || '' } : null;
}
// On the result of the job that leaves nothing open in its set: say so, and point at the medal for proving them all.
function sigSetDoneNote(src) {
  if (!src || src.kind !== 'job' || typeof src.set !== 'string' || sigNextJob(src)) return '';
  var f = sigFindJob(src.set, src.id), d = sigData(), all = true, proven = true;
  if (!f || src.set === 'academy') return '';
  (f.set.jobs || []).forEach(function (j) { var r = sigGet(d.jobs, j.id); if (!r || !(r.stars > 0)) all = false; if (!r || (r.verdict !== 'proven' && r.verdict !== 'cleared')) proven = false; });
  if (!all) return '';
  return '<p class="sig-setdone"><b>Set done.</b> Every job in ' + esc(f.set.title || f.set.id) + ' is fixed.' + (proven ? ' All of them proven: that earns its medal.' : ' Prove each one to earn its medal.') + '</p>';
}
function sigNextButton(src) {
  // An Academy lesson has its own Next lesson button (src/ext/tutor.js); N still opens the next lesson.
  if (src && src.set === 'academy') return '';
  var nx = sigNextJob(src);
  return nx ? '<button class="btn tool" data-act="sig-job" data-set="' + esc(nx.set) + '" data-id="' + esc(nx.id) + '" title="' + esc(nx.title) + ' (N)">Next job</button>' : '';
}
ON_CHANGE['sig-coach'] = function (t) {
  var g = sigLive();
  if (!g) return;
  if (sigKind(g.src).coach === false) { t.checked = false; render(); return; }
  g.coach = !!t.checked;
  if (g.coach) g.coached = true;
  render();
};
ON_CHANGE['sig-call'] = function (t) {
  var g = sigLive();
  if (!g) return;
  g.call = !!t.checked;
  if (!g.call) sigCallClear(g);
  sigSetCall(g.call);
  render();
};
ON_CHANGE['sig-call-pref'] = function (t) {
  sigSetCall(!!t.checked);
  var g = sigLive();
  if (g) { g.call = !!t.checked; if (!g.call) sigCallClear(g); }
  render();
};

/* ---------- keyboard ---------- */
// Everything an arrow can land on: visible parts and ports, and closed modules, at their cell positions.
function sigTargets(g) {
  var out = [], P = g.rig.parts, M = g.rig.modules || [], i;
  for (i = 0; i < P.length; i++) if (sigVis(g, i) !== 'hidden') out.push({ s: 'p' + i, x: P[i].x, y: P[i].y });
  var C = g.G.C, opn = g.G.opn;
  for (i = 0; i < M.length; i++) {
    if ((opn >> i) & 1) continue;
    // A module inside a closed one is not drawn (sigBoardDraw), so an arrow must not land on it.
    if (!C.mods[i].anc.every(function (a) { return (opn >> a) & 1; })) continue;
    var c = sigModCells(g.rig, i, C);
    out.push({ s: 'm' + i, x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 + 0.01 });
  }
  return out;
}
function sigMove(g, dir) {
  if (g.drawer === 'brief') g.drawer = '';      // the briefing steps aside once the player starts
  var T = sigTargets(g), cur = null, best = null, bk = null, i;
  for (i = 0; i < T.length; i++) if (T[i].s === g.sel) cur = T[i];
  if (!cur) {
    for (i = 0; i < T.length; i++) if (!best || T[i].x < best.x || (T[i].x === best.x && T[i].y < best.y)) best = T[i];
    return best ? best.s : '';
  }
  var across = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
  for (i = 0; i < T.length; i++) {
    if (T[i] === cur) continue;
    var a = across ? (T[i].x - cur.x) * sign : (T[i].y - cur.y) * sign, b = across ? Math.abs(T[i].y - cur.y) : Math.abs(T[i].x - cur.x);
    if (a <= 0.001) continue;
    var key = across ? [a, b] : [b, a];
    if (!bk || key[0] < bk[0] - 1e-9 || (Math.abs(key[0] - bk[0]) < 1e-9 && key[1] < bk[1])) { best = T[i]; bk = key; }
  }
  return best ? best.s : cur.s;
}
function sigKeys(ev) {
  // The shared helper closed a panel on this Escape (and marked it handled): forget that now, or the next Escape is lost.
  if (ev && ev.key === 'Escape' && sigDismissed) { sigDismissed = false; if (ev.preventDefault) ev.preventDefault(); return; }
  if (!ev || ev.defaultPrevented || ev.isComposing || ev.ctrlKey || ev.altKey || ev.metaKey) return;
  var t = ev.target || {}, tag = String(t.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
  var key = String(ev.key || ''), k = key.length === 1 ? key.toLowerCase() : key;
  function used() { if (ev.preventDefault) ev.preventDefault(); }
  if ((app.screen === 'manual' || app.screen === 'service-guide') && key === 'Escape') { used(); ACT['sig-back'](); return; }
  if (app.screen !== 'sigplay' || !app.sig) return;
  var g = app.sig, live = sigLive();
  if (key === 'Escape') {
    used();
    if (sigDismissed) { sigDismissed = false; return; }    // the shared helper already closed a panel on this Escape
    if (live && g.calling) ACT['sig-call-cancel']();
    else if (live && g.fixing) ACT['sig-fix-no']();
    else if (live && g.swapArm >= 0) ACT['sig-swap-no']();
    else if (live && (g.sel || g.endArm)) { sigUnsel(g); render(); }
    else if (g.drawer || g.manual) { g.drawer = ''; g.manual = false; render(); }
    // A comeback still pending must be recorded on the way out, as Leave does; else the next job would drop it.
    else if (sigKind(g.src).leave || sigPending(g)) ACT['sig-leave']();
    else go(sigLeaveTo(g));
    return;
  }
  // The customer's question: 1 to 3 pick a chain.
  if (!live && frAsking(g) && !g.manual && !g.drawer && /^[1-9]$/.test(key) && Number(key) <= g.ex.opts.length) { used(); if (!ev.repeat) ACT['fr-ex']({ getAttribute: function () { return String(Number(key) - 1); } }); return; }
  // On the result, N opens the next job of the set (the Next job button).
  if (!live && !frAsking(g) && k === 'n' && !g.drawer && !g.manual && !g.details && !g.frCard) {
    var nx = sigNextJob(g.src);
    if (nx) { used(); if (!ev.repeat) ACT['sig-job']({ getAttribute: function (a) { return a === 'data-set' ? nx.set : a === 'data-id' ? nx.id : null; } }); }
    return;
  }
  if (!live) return;
  if (g.calling) {
    // The call row is open: 1 to 4 pick a level, 0 is no idea. Nothing else spends a test until it is answered.
    // A sense call has one row: 1 to the number of its readings.
    var nk = g.calling.k === 'sense' ? (KS.SENSE_READS[KS.SENSES[g.calling.s]] || []).length : 4;
    if (/^[0-9]$/.test(key) && Number(key) <= nk) {
      used();
      if (ev.repeat) return;
      if (key === '0') ACT['sig-call-none']();
      else ACT[g.calling.k === 'sense' ? 'sig-call-sense' : 'sig-call-level']({ getAttribute: function () { return String(Number(key) - 1); } });
      return;
    }
    if ('msfoxh'.indexOf(k) >= 0 && k.length === 1) { used(); toast(g.calling.k === 'sense' ? 'Make your call first: 1 to ' + nk + ' for what you expect, 0 for no idea.' : 'Make your call first: 1 to 4 for a level, 0 for no idea.'); return; }
    if (key.indexOf('Arrow') === 0) { used(); return; }
  }
  var dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[key];
  // Not while the fault sheet, the manual or the suspects are open over the bench: a key pressed in a panel must not
  // spend a test or move the pick behind it. A swap or hand-back question in the tray holds the letter keys too; an
  // arrow still leaves it, as before, since that spends nothing. (The briefing steps aside; the bench log is no overlay.)
  var over = g.fixing || g.manual || g.drawer === 'sus', asked = g.swapArm >= 0 || !!g.endArm;
  if (dir) {
    used();
    if (over) { if (!ev.repeat) toast('Close the panel first.'); return; }
    var next = sigMove(g, dir);
    if (next !== g.sel) { g.sel = next; g.fixing = false; g.mode = -1; g.swapArm = -1; g.endArm = ''; render(); sigReveal(); }
    return;
  }
  if ('msfoxh'.indexOf(k) < 0 || k.length !== 1) return;
  if (ev.repeat) return;                       // a held key must not spend tests
  used();
  if (over) { toast('Close the panel first.'); return; }
  if (asked) { toast('Answer the question first.'); return; }
  if (k === 'h') { ACT['sig-hint'](); return; }
  var sel = sigSel(g), P = g.rig.parts;
  if (!sel) { toast('Pick a part first. The arrow keys move between parts, ports and modules.'); return; }
  if (k === 'o') {
    var m = sigModOfSel(g);
    // -1 is also a part whose covers are all off already.
    if (m < 0) toast(sel.k === 'p' && g.G.C.modOf[sel.i] >= 0 ? 'Its cover is already off.' : 'That is not in a module.');
    else if ((g.G.opn >> m) & 1) toast('That cover is already off.');
    else ACT['sig-open']();
    return;
  }
  if (sel.k === 'm') { toast(k === 'x' ? 'A module is swapped, not fixed. Open the cover to fix a part inside.' : 'Pick a part or a port for that.'); return; }
  var p = P[sel.i], R = sigReadMap(g.G);
  if (k === 'm' || k === 's') {
    if (!KS.canProbe(g.G, sel.i)) toast(p.s ? p.n + ' is sealed. It cannot be measured.' : p.n + ' is behind a cover.');
    else if (R.scope[sel.i] !== undefined) toast(p.n + ' already has ' + sigArt(sigTool(g.rig.skin, 'scope', p)) + ' reading.');
    else if (k === 'm' && R.meter[sel.i] !== undefined) toast(p.n + ' already has ' + sigArt(sigTool(g.rig.skin, 'meter', p)) + ' reading. The ' + sigTool(g.rig.skin, 'scope', p) + ' shows its pattern too.');
    else ACT[k === 'm' ? 'sig-meter' : 'sig-scope']();
  } else if (k === 'f') {
    if (p.t !== 'switch') toast(p.n + ' is not a switch.');
    else ACT['sig-flip']();
  } else if (k === 'x') {
    if (!KS.canFix(g.G, sel.i)) toast(p.n + ' is behind a closed cover. Open it first.');
    else if (sigTriedFix(g, sel.i)) toast('You already replaced ' + p.n + ', and it was not the fault.');
    else ACT['sig-fix']();
  }
}
document.addEventListener('keydown', sigKeys);
// The text bench draws its word groups and readers as spans with role="button". The shared Enter and Space handler
// (src/ui4.js) presses only the drawn parts (g[data-act]), so these are pressed here, the same way.
document.addEventListener('keydown', function (ev) {
  if (!ev || ev.defaultPrevented || (ev.key !== 'Enter' && ev.key !== ' ')) return;
  var t = ev.target;
  if (!t || !t.matches || !t.matches('span[data-act][role="button"]') || typeof t.dispatchEvent !== 'function' || typeof MouseEvent !== 'function') return;
  if (ev.preventDefault) ev.preventDefault();
  t.dispatchEvent(new MouseEvent('click', { bubbles: true }));
});

/* The shared close helper (src/ui4.js) calls these acts with null on Escape or a click outside. Note when it did,
   so the same Escape is not handled again by this screen's own keys (which would close a second panel, or leave). */
var sigDismissed = false;
['sig-unsel', 'sig-drawer-close', 'sig-fix-no', 'sig-call-cancel', 'sig-swap-no', 'sig-end-no', 'sig-details-close'].forEach(function (n) {
  var f = ACT[n];
  if (typeof f !== 'function') return;
  ACT[n] = function (el) { if (el === null) sigDismissed = true; return f(el); };
});
// A kind's afterEnd runs once, after the act that ended the job has drawn the screen (sigFinish notes the step).
['sig-fix-yes', 'sig-swap-yes', 'sig-signoff-yes', 'sig-giveup-yes'].forEach(function (n) {
  var f = ACT[n];
  ACT[n] = function (el, ev) {
    var g = app.sig, r = f(el, ev), K = g ? sigKind(g.src) : {};
    if (g && g.endStep && !g.endRan && K.afterEnd) { g.endRan = true; K.afterEnd(g, g.endStep); }
    return r;
  };
});
// A click (the helper's outside-click close included) is not an Escape: forget it once the click is done.
document.addEventListener('click', function () { sigDismissed = false; });
SCREENS.service = viewService;
SCREENS.sigplay = viewSigPlay;
// #service (every set in one list) has no card any more: Work and All shops cover it. The address still opens it.
