/* The result says what you earned and why (2026-12-23). Found by playing: a finished job showed a stamp and stars and
   nothing else. The points, the rank, the money and the clean run went by in a toast, or were never said; and the one
   lesson of a Hunch ("other causes still fit") sat behind Details.

   earnWhy(g)    one line under the stars when a fixed job has fewer than three: the first reason that cost a star.
   earnHTML(g)   the strip on the result: the rank with a bar that shows how far the next one is, and a chip for each
                 thing this job added (points, money, the clean run). src/ext/signal.js and tree.js draw it.
   Walk-ins      a walk-in or random job paid nothing, so "Next walk-in" led nowhere. A proven one now pays
                 EARN_WALK points, for the first EARN_WALK_MAX of a day: enough to matter, too few to grind.

   The numbers are worked out by the other files' hooks after the screen is drawn (shift.js, svc-myshop.js), so this
   file's hook runs after them and fills the strip in place. What a job added is the difference from the look taken
   when the job opened (g.earn0). Saved: save.x.earn = { day: 'YYYY-MM-DD', n: walk-ins paid that day }. */
var EARN_WALK = 3, EARN_WALK_MAX = 5;
function earnData() {
  var r = save.x.earn && typeof save.x.earn === 'object' && !Array.isArray(save.x.earn) ? save.x.earn : {}, key = todayKey();
  var d = { day: key, n: r.day === key && typeof r.n === 'number' && r.n > 0 && isFinite(r.n) ? Math.min(Math.floor(r.n), EARN_WALK_MAX) : 0 };
  save.x.earn = d;
  return d;
}
function earnLook() {
  var o = { pts: 0, cash: 0, run: 0 };
  try { var d = shData(); o.pts = shPts(d); o.run = d.run; } catch (e) { /* no shift */ }
  try { o.cash = msBalance().left; } catch (e) { /* no shop */ }
  return o;
}
function earnWalkKind(g) { return !!(g && g.src && (g.src.kind === 'shpwalk' || g.src.kind === 'random')); }
function earnAgain(g) { return !!(g && g.src && g.src.again); }
// Why a fixed job has fewer than three stars: the first thing that cost one. '' for three stars, a job not fixed, or
// a job scored by its bill (its own line says so).
function earnWhy(g) {
  try {
    var G = g.G, st = typeof frStars === 'function' ? frStars(g) : KS.stars(G, g.par), byBill = sigBillScored(g);
    if (!G.solved || st >= 3 || (typeof frAsking === 'function' && frAsking(g))) return '';
    var base = g.T ? KL.stars(G, g.par) : sigStarsOf(g), helped = (G.steps || []).some(function (s) { return s && s.k === 'hint' && s.a; });
    var v = G.verdict, last = G.steps[G.steps.length - 1] || {}, why = '';
    if (v === 'hunch' || v === 'cleared-hunch') {
      var n = (last.before | 0) - 1;
      why = n > 0 ? plural(n, 'other cause', 'other causes') + ' still fit when you made the call.' : 'It was not proven when you made the call.';
    } else if (v === 'repaired') why = 'A whole module was swapped, so the failed part was never found.';
    else if (v === 'misdiagnosed') why = 'Right part, wrong fault named.';
    else if (G.wrong > 0) why = plural(G.wrong, 'wrong fix', 'wrong fixes') + ' on the way.';
    else if (G.comebackCost) why = 'The customer had to come back.';
    else if (helped) why = 'A hint pointed the way.';
    else if (byBill && G.bill && G.bill.total > g.parBill.fair.total) why = 'The bill came to ' + sigMoney(G.bill.total) + '. A fair one is ' + sigMoney(g.parBill.fair.total) + '.';
    else if (!byBill && G.tests > g.par) why = plural(G.tests - g.par, 'test', 'tests') + ' more than it needed.';
    else if (base >= 3 && g.ex && g.ex.gate && !g.ex.ok) why = g.ex.skip ? 'The customer’s question was skipped.' : 'The answer to the customer’s question was not the right one.';
    var tip = v === 'hunch' || v === 'cleared-hunch' ? ' <span class="earn-tip">Rule them out first for proof.</span>' : '';
    return why ? '<p class="earn-why"><b>Why not three stars:</b> ' + esc(why) + tip + '</p>' : '';
  } catch (e) { return ''; }
}
function earnStripHTML(g) {
  var now = earnLook(), was = g && g.earn0 ? g.earn0 : null, rk, h = '';
  try { rk = shRank(now.pts); } catch (e) { return ''; }
  var lo = SH_RANKS[rk.i][0], hi = rk.i + 1 < SH_RANKS.length ? SH_RANKS[rk.i + 1][0] : lo, pct = hi > lo ? Math.max(3, Math.min(100, Math.round(100 * (now.pts - lo) / (hi - lo)))) : 100;
  h += '<div class="earn-rank" role="img" aria-label="Rank: ' + esc(rk.name) + (rk.next ? ', ' + rk.left + ' points to ' + esc(rk.next) : '') + '"><b>' + esc(rk.name) + '</b><span class="earn-bar"><i style="width:' + pct + '%"></i></span><em>' + (rk.next ? rk.left + ' points to ' + esc(rk.next) : 'Top rank') + '</em></div>';
  var chips = '';
  if (was) {
    if (now.pts > was.pts) chips += '<span class="earn-chip pts">+' + (now.pts - was.pts) + ' points</span>';
    if (now.cash > was.cash) chips += '<span class="earn-chip cash">+' + sigMoney(now.cash - was.cash) + '</span>';
    if (now.run >= 2 && now.run > was.run) chips += '<span class="earn-chip run">Clean run ' + now.run + '</span>';
    if (!chips && earnWalkKind(g) && g.G && g.G.solved) {
      // A random job is paid from the same five a day, and is called what its bench calls it.
      var v = g.G.verdict, rnd = g.src.kind === 'random';
      chips = '<span class="earn-chip none">' + (earnAgain(g) ? 'Played again: practice, no pay' : v === 'proven' || v === 'cleared' ? 'Today’s ' + EARN_WALK_MAX + ' paid ' + (rnd ? 'random jobs and ' : '') + 'walk-ins are done' : (rnd ? 'A random job' : 'A walk-in') + ' pays when it is proven') + '</span>';
    }
  }
  return h + (chips ? '<div class="earn-chips">' + chips + '</div>' : '');
}
// The strip as the result draws it. The hook below fills it again once this draw's payments are in.
function earnHTML(g) {
  if (!g || !g.G || !(g.G.solved || g.G.failed)) return '';
  // A first lesson keeps its own ending. Decided once, when its result is first drawn: the lesson's own pay comes in
  // right after that draw and must not bring the strip in at the next one.
  if (g.src && g.src.kind === 'job' && g.src.set === ACAD_SET) {
    if (g.earnOwn === undefined) g.earnOwn = !(shData().pts > 0);
    if (g.earnOwn) return '';
  }
  var s = earnStripHTML(g);
  return s ? '<div class="earn" id="earn-strip">' + s + '</div>' : '';
}
// Before a fix, for a player who has not yet proven EARN_TEACH jobs: what the stars go by. The same words on every
// board, whatever has been tested, so it says nothing about this one.
var EARN_TEACH = 3;
function earnFixLine(g) {
  try {
    if (!g || !g.src || g.T || (g.src.kind === 'job' && g.src.set === ACAD_SET)) return '';
    if (sigData().proven >= EARN_TEACH) return '';
    return '<span class="earn-fixline">Sure it can be nothing else? That is <b>three stars</b>. A right guess is two.</span>';
  } catch (e) { return ''; }
}
// A proven walk-in pays, a few times a day.
function earnWalkPay(g) {
  if (!g || !g.recorded || g.earnSeen) return;
  g.earnSeen = 1;
  if (!earnWalkKind(g) || earnAgain(g) || !g.G || !g.G.solved || !(g.G.verdict === 'proven' || g.G.verdict === 'cleared')) return;
  var d = earnData();
  if (d.n >= EARN_WALK_MAX) return;
  d.n++;
  var r = shPay(EARN_WALK);
  persist();
  toast((g.src.kind === 'random' ? 'Random job' : 'Walk-in') + ' proven: +' + EARN_WALK + ' points (' + d.n + ' of ' + EARN_WALK_MAX + ' today).' + (r || ''));
}
AFTER_RENDER.push(function () {
  var gs = [app.sig, app.tree], i, g;
  for (i = 0; i < 2; i++) {
    g = gs[i];
    // The look is taken when the job opens, and again while its open bench waits off screen (another screen, or the
    // other bench in play) and on the first draw back: what was earned elsewhere meanwhile is not this job's.
    if (g && g.G && !g.G.solved && !g.G.failed) {
      var on = app.screen === (i ? 'treeplay' : 'sigplay');
      if (!g.earn0 || !on || g.earnAway) g.earn0 = earnLook();
      g.earnAway = !on;
    }
    earnWalkPay(g);
  }
  g = typeof fxGame === 'function' ? fxGame() : null;
  if (!g || !g.G || !(g.G.solved || g.G.failed)) return;
  try {
    var el = document.getElementById('earn-strip'), s = earnStripHTML(g);
    if (el && s && el.innerHTML !== s) el.innerHTML = s;
  } catch (e) { /* the strip is a courtesy */ }
});
