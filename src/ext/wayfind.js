/* wayfind: small marks that say where to go next, for a player who does not know the game yet.
   - Learn marks the Academy "Start here" while lessons remain and the player is new (src/ext/starter.js).
   - On an Academy lesson the bench's label says which lesson it is ("Lesson 1 of 14"), not just "Academy".
   Nothing here changes a job, a score or a save. Styles in src/ext/z-nav.css. */
function wfNew() { return typeof stNewcomer === 'function' && stNewcomer(); }
AFTER_RENDER.push(function () {
  var h = $app.innerHTML, h0 = h;
  if (app.screen === 'learn' && typeof acadNext === 'function' && acadNext() >= 0 && wfNew()) {
    h = h.replace('<button class="row" data-act="go" data-to="academy">', '<button class="row way-rec" data-act="go" data-to="academy"><span class="way-badge">' + (acadProgress().done ? 'Up next: lesson ' + (acadNext() + 1) : 'Start here') + '</span>');
  }
  if (app.screen === 'sigplay' && app.sig && app.sig.src && app.sig.src.set === ACAD_SET && typeof acadIndex === 'function') {
    var i = acadIndex(app.sig.src.id);
    if (i >= 0) h = h.replace('data-act="sig-leave">← Leave</button><span>' + sigLabel(app.sig.src) + '</span>',
      'data-act="sig-leave">← Leave</button><span class="way-where">Lesson ' + (i + 1) + ' of ' + acadJobs().length + '</span>');
  }
  if (h !== h0) $app.innerHTML = h;
});
