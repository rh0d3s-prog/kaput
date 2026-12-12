/* wayfind: small marks that say where to go next, for a player who does not know the game yet.
   - On an Academy lesson the bench's label says which lesson it is ("Lesson 1 of 14"), not just "Academy".
   Nothing here changes a job, a score or a save. Styles in src/ext/z-nav.css. */
AFTER_RENDER.push(function () {
  var h = $app.innerHTML, h0 = h;
  if (app.screen === 'sigplay' && app.sig && app.sig.src && app.sig.src.set === ACAD_SET && typeof acadIndex === 'function') {
    var i = acadIndex(app.sig.src.id);
    if (i >= 0) h = h.replace('data-act="sig-leave">← Leave</button><span>' + sigLabel(app.sig.src) + '</span>',
      'data-act="sig-leave">← Leave</button><span class="way-where">Lesson ' + (i + 1) + ' of ' + acadJobs().length + '</span>');
  }
  if (h !== h0) $app.innerHTML = h;
});
