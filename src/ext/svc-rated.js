/* svc-rated: Rated on service jobs (#svc-rated), as chess puzzles do it. Every generated job gets a rating from the
   job alone, the player has a rating, and each result moves it up or down by the usual Elo rule.
   Data lives in save.x.srated = { v: 1, r, peak, n, hist: [ { at, rr, rv, s, d, r, t, c, par, o, id } ], pending, notice }.
     r        the player's rating (1000 before the first rated job)    peak   the highest it has been
     n        rated jobs played                                         hist   the last 60 results, oldest first
     pending  { rr, title, at, id } while a rated job is open; a pending entry with no job on screen is a loss
     notice   a sentence to show once on the Rated screen (an unfinished job that was counted)
   In a hist entry: rr the job's rating, rv the formula version, s the outcome score, d the change, r the rating after,
   t the job title, c the total, par the par, o the outcome ('proven', 'hunch', 'misdiagnosed', 'repaired', 'bust' or
   'left'), id the job id. The job is played on the service screen (src/ext/signal.js) as kind 'srated', through
   SIG_KINDS. */

/* ---------- the Elo rule ---------- */
var RATED_START = 1000, RATED_FLOOR = 100, RATED_KEEP = 60, RATED_PROVISIONAL = 10, RATED_SHOWN = 6;
var RATED_OFFSETS = [-120, -40, 0, 60, 140];
function ratedK(n) { return n < RATED_PROVISIONAL ? 40 : 24; }
function ratedExpect(r, rr) { return 1 / (1 + Math.pow(10, (rr - r) / 400)); }
// n: rated jobs played before this one. Returns the new rating.
function ratedNext(r, rr, s, n) { return Math.max(RATED_FLOOR, Math.round(r + ratedK(n) * (s - ratedExpect(r, rr)))); }
var RATED_TIERS = [[1700, 'Master'], [1500, 'Inspector'], [1300, 'Engineer'], [1100, 'Technician'], [900, 'Apprentice'], [-Infinity, 'Trainee']];
function ratedTier(r) { for (var i = 0; i < RATED_TIERS.length; i++) if (r >= RATED_TIERS[i][0]) return RATED_TIERS[i][1]; return 'Trainee'; }
function ratedLevel(target) { return target < 1000 ? 0 : target < 1300 ? 1 : 2; }
// Saved values, read defensively.
function ratedNum(x, lo, hi) { var v = Number(x); return typeof x !== 'boolean' && x !== null && x !== '' && isFinite(v) && v >= lo && v <= hi ? v : null; }
function ratedStr(x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; }
function ratedSigned(d) { return (d > 0 ? '+' : '') + d; }
// Adds one result. Returns the entry, or the existing one when this job id is already in the history.
function ratedAdd(st, x) {
  for (var i = 0; i < st.hist.length; i++) if (x.id && st.hist[i].id === x.id) return st.hist[i];
  var from = st.r, to = ratedNext(from, x.rr, x.s, st.n);
  var e = { at: Date.now(), rr: x.rr, rv: x.rv, s: x.s, d: to - from, r: to, t: x.t, c: x.c, par: x.par, o: x.o, id: x.id };
  st.r = to;
  st.n++;
  if (to > st.peak) st.peak = to;
  st.hist.push(e);
  st.hist = st.hist.slice(-RATED_KEEP);
  if (st.pending && (!st.pending.id || st.pending.id === x.id)) st.pending = null;
  return e;
}
function ratedFind(st, id) {
  for (var i = st.hist.length - 1; i >= 0; i--) if (id && st.hist[i].id === id) return st.hist[i];
  return null;
}
function ratedSpark(hist) {
  var pts = hist.slice(-30).map(function (e) { return e.r; });
  if (!pts.length) return '';
  var W = 240, H = 48, lo = Math.min.apply(null, pts), hi = Math.max.apply(null, pts), span = Math.max(hi - lo, 40), mid = (hi + lo) / 2;
  lo = mid - span / 2;
  var xy = pts.map(function (r, i) {
    var x = pts.length === 1 ? W / 2 : 4 + i * (W - 8) / (pts.length - 1), y = H - 4 - (r - lo) / span * (H - 8);
    return Math.round(x * 10) / 10 + ',' + Math.round(y * 10) / 10;
  });
  var last = xy[xy.length - 1].split(',');
  return '<svg class="rated-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Your last ' + plural(pts.length, 'rating', 'ratings') +
    ', from ' + pts[0] + ' to ' + pts[pts.length - 1] + '">' + (pts.length > 1 ? '<polyline points="' + xy.join(' ') + '"/>' : '') +
    '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3"/></svg>';
}
function ratedFig(label, value) { return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'; }

/* ---------- job rating ----------
   SVC_RATING_V = 1. A job's rating is a fixed function of the job, so the same job is rated the same on every device.
   First a raw difficulty D from KS.validate(rig, 200000) and the rig, a weighted sum of what makes a job hard:
       0.6  x par                         the tests even a perfect troubleshooter must spend
       0.12 x (opening hypotheses - 1)    the faults the opening readings leave in play
       0.25 x (opening suspect parts - 1) the parts those faults sit on
       0.04 x (parts - 8)                 the size of the board to read
       0.15 x modules;  0.3 x (deepest nesting - 1);  0.25 x the covers between the culprit and the bench
       0.15 per switch;  0.4 if the par line needs the scope;  0.25 per sealed part;  0.2 per buried part
       0.1  x (fault modes of the culprit's type - 1)   the ways the part could be named wrong
       0.3  x greedy excess   tests a player who always takes the sharpest single test spends on the actual fault
                              beyond par; negative when the fault sits where that play finds it early
   Then D is mapped to a rating, piecewise linear through three anchors: the median D of generated jobs at levels 0, 1
   and 2 goes to 850, 1150 and 1450. The ends extend the outer segments, and the result is clamped to 400..2400.
   tools/svc-rated-calibrate.js measures the anchors and the spread; the numbers in SVC_RATED_ANCHORS come from it.
   Changing anything here changes ratings: raise SVC_RATING_V and update the pin fixture. */
var SVC_RATING_V = 1;
var SVC_RATED_W = { par: 0.6, h0: 0.12, s0: 0.25, parts: 0.04, mods: 0.15, depth: 0.3, reach: 0.25, sw: 0.15, scope: 0.4, sealed: 0.25, buried: 0.2, modes: 0.1, ex: 0.3 };
var SVC_RATED_ANCHORS = [[3.05, 850], [4.23, 1150], [5.33, 1450]];
// Candidates per level (0, 1, 2, and 3 with nested modules, used from a target of SVC_RATED_NEST). Level 2 jobs are
// the slowest to generate (about 20 ms each, some far more), so it takes six to keep a pick near 300 ms at worst.
var SVC_RATED_CANDIDATES = [10, 10, 6, 10], SVC_RATED_NEST = 1600;

// What the rating is made of, or null when the job is not a fair one (it does not validate, or nothing is broken).
function svcRatedFeatures(rig, v) {
  v = v || KS.validate(rig, 200000);
  if (!v || !v.ok || !v.C) return null;
  var C = v.C, cul = KS.culprit(C), i, sealed = 0, buried = 0, depth = 0, scope = 0, k = 0;
  if (!cul) return null;
  for (i = 0; i < rig.parts.length; i++) { if (rig.parts[i].s) sealed++; else if (rig.parts[i].b) buried++; }
  for (i = 0; i < C.mods.length; i++) if (C.mods[i].depth > depth) depth = C.mods[i].depth;
  for (i = 0; i < v.line.length; i++) if (v.line[i].k === 'scope') scope = 1;
  // The greedy player: the sharpest single test each time, until one fault is left and its part can be fixed.
  var G = KS.newGame(C);
  while (!G.solved && !G.failed && k++ < 60) {
    if (G.H.length === 1 && KS.canFix(G, cul.p)) break;
    var a = KS.suggest(G);
    if (!a || !KS.act(G, a)) break;
  }
  return { par: v.par, h0: v.hyps0 - 1, s0: v.suspects0 - 1, parts: rig.parts.length - 8, mods: C.mods.length, depth: Math.max(0, depth - 1),
    reach: C.modOf[cul.p] >= 0 ? C.mods[C.modOf[cul.p]].depth : 0, sw: C.sw.length, scope: scope, sealed: sealed, buried: buried,
    modes: Math.max(0, KS.modesFor(rig.parts[cul.p].t, rig, (rig.parts[cul.p].i || []).length).length - 1), ex: G.tests - v.par };
}
function svcRatedRaw(rig, v) {
  var f = svcRatedFeatures(rig, v), d = 0;
  if (!f) return null;
  for (var k in SVC_RATED_W) if (Object.prototype.hasOwnProperty.call(SVC_RATED_W, k)) d += SVC_RATED_W[k] * f[k];
  return d;
}
function svcRatedFromRaw(d) {
  var P = SVC_RATED_ANCHORS, seg = d < P[1][0] ? 0 : 1;
  var x0 = P[seg][0], y0 = P[seg][1], x1 = P[seg + 1][0], y1 = P[seg + 1][1];
  return Math.max(400, Math.min(2400, Math.round(y0 + (d - x0) * (y1 - y0) / (x1 - x0))));
}
// The rating of a job, or null when the job is not a fair one. v: a result of KS.validate(rig, 200000) to reuse.
function svcRatedRigRating(rig, v) {
  var d = svcRatedRaw(rig, v);
  return d === null || !isFinite(d) ? null : svcRatedFromRaw(d);
}

/* ---------- the outcome ---------- */
// The outcome score of a finished job (G.verdict), for the Elo rule.
function svcRatedScore(G, par) {
  var v = G.verdict;
  if (v === 'proven' || v === 'cleared') {
    var t = KS.score(G);
    if (t <= par && !G.wrong) return 1;
    if (t <= par + 1) return 0.75;
    if (t === par + 2) return 0.6;
    return 0.45;
  }
  if (v === 'hunch' || v === 'cleared-hunch') return 0.3;
  if (v === 'misdiagnosed' || v === 'repaired') return 0.2;
  return 0;
}
function svcRatedOut(G) {
  var v = G.verdict;
  return v === 'proven' || v === 'cleared' ? 'proven' : v === 'hunch' || v === 'cleared-hunch' ? 'hunch' : v === 'misdiagnosed' ? 'misdiagnosed' : v === 'repaired' ? 'repaired' : 'bust';
}
var SVC_RATED_OUTS = ['proven', 'hunch', 'misdiagnosed', 'repaired', 'bust', 'left'];
function svcRatedOutcome(e) {
  if (e.o === 'left') return 'Left unfinished';
  if (e.o === 'bust') return 'Not fixed';
  if (e.o === 'hunch') return 'Fixed on a hunch';
  if (e.o === 'misdiagnosed') return 'Wrong diagnosis';
  if (e.o === 'repaired') return 'Module swapped';
  if (e.o === 'proven') {
    if (e.s >= 1) return e.c !== null && e.par !== null && e.c < e.par ? 'Proven under par' : 'Proven at par';
    var over = e.c !== null && e.par !== null ? e.c - e.par : null;
    if (over !== null && over > 0) return 'Proven, ' + over + ' over par';
    return 'Proven with a wrong fix';
  }
  return 'Played';
}

/* ---------- saved state, read defensively ---------- */
function svcRatedState() {
  var d = save.x.srated, st = { v: 1, r: RATED_START, peak: RATED_START, n: 0, hist: [], pending: null, notice: '' };
  if (!d || typeof d !== 'object' || Array.isArray(d)) return st;
  var hist = Array.isArray(d.hist) ? d.hist : [];
  for (var i = 0; i < hist.length; i++) {
    var e = hist[i];
    if (!e || typeof e !== 'object') continue;
    var r = ratedNum(e.r, 0, 10000), rr = ratedNum(e.rr, 0, 10000);
    if (r === null || rr === null) continue;
    st.hist.push({ at: ratedNum(e.at, 0, 1e15) || 0, rr: Math.round(rr), rv: ratedNum(e.rv, 0, 1e6) || 1, s: ratedNum(e.s, 0, 1) || 0,
      d: Math.round(ratedNum(e.d, -10000, 10000) || 0), r: Math.round(r), t: ratedStr(e.t, 80), c: ratedNum(e.c, 0, 1e4), par: ratedNum(e.par, 0, 1e4),
      o: SVC_RATED_OUTS.indexOf(e.o) >= 0 ? e.o : '', id: ratedStr(e.id, 40) });
  }
  st.hist = st.hist.slice(-RATED_KEEP);
  var n = ratedNum(d.n, 0, 1e9);
  st.n = n === null ? st.hist.length : Math.floor(n);
  var rNow = ratedNum(d.r, 0, 10000);
  if (rNow === null) rNow = st.hist.length ? st.hist[st.hist.length - 1].r : RATED_START;
  st.r = Math.max(RATED_FLOOR, Math.round(rNow));
  var peak = ratedNum(d.peak, 0, 10000);
  st.peak = Math.max(st.r, peak === null ? st.r : Math.round(peak));
  var p = d.pending;
  if (p && typeof p === 'object' && !Array.isArray(p) && ratedNum(p.rr, 0, 10000) !== null) {
    st.pending = { rr: Math.round(Number(p.rr)), title: ratedStr(p.title, 80), at: ratedNum(p.at, 0, 1e15) || 0, id: ratedStr(p.id, 40) };
  }
  st.notice = ratedStr(d.notice, 200);
  return st;
}
function svcRatedPut(st) { save.x.srated = st; persist(); }
function svcRatedSrc(g) {
  var rr = ratedNum(g.src.rr, 400, 2400);
  if (rr === null) { rr = svcRatedRigRating(g.rig); g.src.rr = rr === null ? RATED_START : rr; rr = g.src.rr; }
  return Math.round(rr);
}
// A rated job is on screen, still open.
function svcRatedOpenJob() {
  var g = app.sig;
  return app.screen === 'sigplay' && g && g.src && g.src.kind === 'srated' && !(g.G.solved || g.G.failed) ? g : null;
}
// A pending job with no job on screen was left unfinished: it counts as a loss. Returns the change, or null.
function svcRatedSettle(st) {
  var p = st.pending, open = svcRatedOpenJob();
  if (!p || (open && (!p.id || open.src.id === p.id))) return null;
  var e = ratedAdd(st, { rr: p.rr, rv: SVC_RATING_V, s: 0, t: p.title, c: null, par: null, o: 'left', id: p.id || ('left' + p.at) });
  st.pending = null;
  st.notice = 'You left a rated job unfinished. It counted as a loss: ' + ratedSigned(e.d) + '.';
  // The job itself must not be finished and counted a second time.
  if (app.sig && app.sig.src && app.sig.src.kind === 'srated' && app.sig.src.id === p.id) app.sig = null;
  return e.d;
}

/* ---------- matchmaking ---------- */
// A job near rating r: a target a little above or below, about ten candidates at the level that suits it, the closest.
function svcRatedPick(r) {
  var t0 = Date.now(), target = r + RATED_OFFSETS[Math.min(RATED_OFFSETS.length - 1, Math.floor(Math.random() * RATED_OFFSETS.length))];
  var nest = target >= SVC_RATED_NEST, level = nest ? 3 : ratedLevel(target), best = null, list = [];
  for (var i = 0; i < SVC_RATED_CANDIDATES[level]; i++) {
    var seed = Math.floor(Math.random() * 0x7fffffff) >>> 0, rig = KS.generate2(seed, level, nest ? { nest: true } : {}), rr = svcRatedRigRating(rig);
    list.push({ seed: seed, rr: rr });
    if (rr === null) continue;
    if (!best || Math.abs(rr - target) < Math.abs(best.rr - target)) best = { rig: rig, rr: rr, seed: seed };
  }
  if (!best) { var fb = KS.generate2(1, level, nest ? { nest: true } : {}); best = { rig: fb, rr: svcRatedRigRating(fb) || RATED_START, seed: 1 }; }
  best.target = target; best.level = level; best.nest = nest; best.list = list;
  best.ms = Date.now() - t0;
  return best;
}
function svcRatedPlay() {
  var st = svcRatedState(), d = svcRatedSettle(st);
  if (d !== null) { toast(st.notice); st.notice = ''; }
  var pick = svcRatedPick(st.r), id = 's' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);
  st.pending = { rr: pick.rr, title: String(pick.rig.title || 'Job').slice(0, 80), at: Date.now(), id: id };
  svcRatedPut(st);
  if (!sigStart(genDress(pick.rig), { kind: 'srated', rr: pick.rr, rv: SVC_RATING_V, id: id, seed: pick.seed, level: pick.level, nest: pick.nest ? 1 : 0 })) {
    st.pending = null;
    svcRatedPut(st);
  }
}
ACT['srated-play'] = function () { svcRatedPlay(); };

/* ---------- the kind ---------- */
SIG_KINDS.srated = {
  label: function () { return 'Rated'; },
  logId: function () { return 'Rated service job'; },
  leave: 'svc-rated', explain: false,
  coach: false,
  again: false,
  banner: function (g) {
    var open = !(g.G.solved || g.G.failed);
    return '<p class="rated-banner srated-banner">Job rated <b>' + svcRatedSrc(g) + '</b><span aria-hidden="true"> · </span>Your rating <b>' + svcRatedState().r + '</b>' +
      (open ? '<span aria-hidden="true"> · </span>Leaving counts as a loss.' : '') + '</p>';
  },
  finish: function (g, res) {
    var st = svcRatedState(), G = g.G, id = ratedStr(g.src.id, 40) || ('job' + Date.now().toString(36));
    g.src.id = id;
    ratedAdd(st, { rr: svcRatedSrc(g), rv: ratedNum(g.src.rv, 1, 1e6) || SVC_RATING_V, s: svcRatedScore(G, g.par), t: String(g.rig.title || 'Job').slice(0, 80),
      c: res.total, par: g.par, o: svcRatedOut(G), id: id });
    svcRatedPut(st);
  },
  note: function (g) {
    var e = ratedFind(svcRatedState(), g.src.id);
    if (!e) return '';
    return '<p class="rated-note">Rating ' + (e.r - e.d) + ' to ' + e.r + ' (' + ratedSigned(e.d) + '). ' + svcRatedOutcome(e) + ' against a job rated ' + e.rr + '.</p>';
  },
  buttons: function () { return '<button class="btn tool" data-act="srated-play">Next rated job</button>'; }
};

/* ---------- the screen ---------- */
function viewSvcRated() {
  var st = svcRatedState(), settled = svcRatedSettle(st), notice = st.notice;
  if (settled !== null || notice) { st.notice = ''; svcRatedPut(st); }
  var unrated = st.n === 0 && !st.hist.length, cur = fitCur('svc-rated', ['now', 'last'], 'now');
  var h = topBar() + '<header class="section fit-head"><h1>Rated</h1><p class="lede fit-lede">Each job has a rating. Prove it at par and your rating climbs most. A hunch, a wrong diagnosis or a proof over par earns less. Leaving a job unfinished counts as a loss.</p></header>';
  if (notice) h += '<p class="rated-notice" role="status">' + esc(notice) + '</p>';
  h += fitTabs('svc-rated', [['now', 'Rating'], ['last', 'Last results']], cur, 'Rated');
  var now = '<section class="section rated-head"><div class="rated-big"><span class="rated-num">' + (unrated ? 'Unrated' : st.r) + '</span>' +
    '<span class="rated-tier">' + (unrated ? 'Play a rated job to get a rating' : ratedTier(st.r) + (st.n < RATED_PROVISIONAL ? ' · not settled yet' : '')) + '</span></div>' +
    (st.hist.length ? ratedSpark(st.hist) : '') + '</section>';
  now += '<section class="section"><dl class="rated-figs">' + ratedFig('Peak', unrated ? '-' : st.peak) + ratedFig('Jobs played', st.n) + ratedFig('Tier', unrated ? '-' : ratedTier(st.r)) + '</dl>' +
    '<div class="actions"><button class="btn tool" data-act="srated-play">Play a rated job</button></div>' +
    '<p class="muted">' + (st.n < RATED_PROVISIONAL ? 'Your rating moves faster over your first ' + RATED_PROVISIONAL + ' jobs, then settles. ' : '') +
    'Rated jobs are played without Coach. Hints still cost a test.</p></section>';
  var past = '<section class="section"><h2>Last results</h2>', last = st.hist.slice(-RATED_SHOWN).reverse();
  if (!last.length) past += '<p class="muted">No rated jobs yet.</p>';
  else {
    past += '<ol class="rated-list">' + last.map(function (e) {
      var total = e.o === 'left' || e.c === null ? 'not finished' : e.c + ' vs par ' + (e.par === null ? '-' : e.par);
      return '<li><span class="rated-t">' + esc(e.t || 'Job') + '</span><span class="rated-rr">rated ' + e.rr + '</span>' +
        '<span class="rated-o">' + svcRatedOutcome(e) + ', ' + total + '</span><span class="rated-d ' + (e.d > 0 ? 'up' : e.d < 0 ? 'down' : '') + '">' + ratedSigned(e.d) + '</span></li>';
    }).join('') + '</ol>';
  }
  past += '</section>';
  return h + fitPanel('svc-rated', 'now', now, cur) + fitPanel('svc-rated', 'last', past, cur);
}
SCREENS['svc-rated'] = viewSvcRated;
HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 6, html: function () {
  var st = svcRatedState();
  return rowButton('svc-rated', 'Rated', 'Jobs matched to your rating.', st.n === 0 && !st.hist.length ? 'Unrated' : String(st.r));
} });

// For tools/svc-rated-calibrate.js and the tests, which run the bundle headless.
window.KaputSvcRated = { V: SVC_RATING_V, W: SVC_RATED_W, ANCHORS: SVC_RATED_ANCHORS, CANDIDATES: SVC_RATED_CANDIDATES, NEST: SVC_RATED_NEST,
  rate: svcRatedRigRating, raw: svcRatedRaw, features: svcRatedFeatures, fromRaw: svcRatedFromRaw, score: svcRatedScore, pick: svcRatedPick, state: svcRatedState,
  next: ratedNext, expect: ratedExpect, k: ratedK, tier: ratedTier, level: ratedLevel };
