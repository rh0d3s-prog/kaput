/* svc-maker: what the Make screens share. Build from blocks (blockmaker.js) was removed on 2026-12-03 when Write a
   scenario replaced it (the owner: Make was hard to use; cut weak design, do not keep it as an option). Its checker
   text and its panel styles (src/ext/maker.css, classes bm-*) are still used by Remix a job, and its drafts stay in
   saved data (save.x.bmaker) untouched: nothing reads them, nothing drops them. */
// The checker: fair or not, par, the par bill, and the two warnings.
function bmCheckHTML(st, A, v) {
  if (!st.fault) return '<p class="muted">Pick a fault first.</p>';
  v = v || KS.validate(A.rig, 200000);
  if (!v.ok) return '<ul class="bm-errors">' + v.errors.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>';
  var notes = [];
  if (v.par <= 1) notes.push('<li class="warn"><b>Too easy.</b> The readings anyone can see nearly give it away (par ' + v.par + '). Hide the symptom behind a switch, or break a part further from the loads.</li>');
  if (v.par > 10) notes.push('<li class="warn"><b>Too tedious.</b> Par is ' + v.par + ' tests. Put some parts in a box, or pick a fault nearer the outputs.</li>');
  if (!st.story) notes.push('<li class="warn"><b>No complaint yet.</b> Write what the customer says, or draft it.</li>');
  return '<dl class="sig-kv bm-check"><div><dt>Fair</dt><dd>Yes: every suspect can be told apart.</dd></div><div><dt>Par</dt><dd>' + plural(v.par, 'test', 'tests') + '</dd></div>' +
    (v.parBill ? '<div><dt>Par bill</dt><dd>' + sigMoney(v.parBill.total) + '</dd></div>' : '') +
    '<div><dt>Suspects at the start</dt><dd>' + v.suspects0 + '</dd></div></dl>' + (notes.length ? '<ul class="bm-notes">' + notes.join('') + '</ul>' : '<p class="bm-ok">Ready to play.</p>');
}
HOME_ROWS.push({ section: 'make', group: 'Play', order: 20, when: function () { return typeof SCREENS.players === 'function'; }, html: function () {
  return '<button class="row" data-act="make-shared"><span class="row-title">Your shared jobs</span><span class="row-desc">The jobs you have shared with players, and a job to play from a code.</span><span class="row-meta">Players</span>' + rowIcon('players') + '</button>';
} });
// From Make, the players' page opens on Your jobs (src/ext/svc-players.js keeps its tab in app.fitTab.players).
ACT['make-shared'] = function () { app.fitTab = app.fitTab || {}; app.fitTab.players = 'mine'; go('players'); };