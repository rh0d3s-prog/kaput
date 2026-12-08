/* The starter bench: what a first-time player sees, so the first jobs ask for less.

   A trial with readers who knew nothing about Kaput (2026-12-08) found the same three walls on every first job: a
   header of ten things (verdict, Suspects, Manual, Bench log, Hint, tests, par, wrong fixes, bill, minutes) before
   anything had been done, a fix confirm that spoke of "spares" no one had met, and Today's job with no word on what to
   do. Nothing is taken out of the game. Until a player has proven STARTER_JOBS jobs outside the Academy, and in
   every Academy lesson:

   - the bench bar holds Briefing, Manual and Hint; Suspects and Bench log wait (the log is still the job review at
     the end, and the readings stay on the board);
   - the tests HUD has no bill cell, unless the job is scored by its bill or the lesson is The bill or later;
   - the verdict line says what to do, and the empty tray gives the method as three short steps;
   - the result keeps the stamp, the stars, what was wrong, the customer's face and three buttons (next, again,
     leave); skills, the fair bill and the rest wait under Details.

   Today leads a new player with the next lesson (stNewcomer), and the start screen's promise is unchanged.
   Settings, Play: "Starter bench" auto (the rule above) or off. Saved in save.x.ui.starter ('off' or absent). */
var STARTER_JOBS = 3;
// The test harness sets 'off' so tests written before the starter bench see the full bench; boot({ starter: true }) leaves it.
var ST_FORCE = null;
// Proven jobs outside the Academy, the daily included: the measure of "past the basics".
function stProven() {
  var d = sigData(), n = 0, acad = {};
  (typeof acadJobs === 'function' ? acadJobs() : []).forEach(function (j) { acad[j.id] = 1; });
  Object.keys(d.jobs).forEach(function (id) { var r = d.jobs[id]; if (!acad[id] && !/^b-/.test(id) && r && r.stars > 0) n++; });
  Object.keys(d.daily).forEach(function (k) { var r = d.daily[k]; if (r && r.stars > 0) n++; });
  return n;
}
function stOff() { var u = save.x && save.x.ui; return ST_FORCE === 'off' || !!(u && typeof u === 'object' && u.starter === 'off'); }
function stNewcomer() { return !stOff() && stProven() < STARTER_JOBS; }
function stAcadIdx(g) { return g && g.src && g.src.kind === 'job' && g.src.set === ACAD_SET ? acadIndex(g.src.id) : -1; }
// The bench of this job is the starter bench: any Academy lesson, or any job while the player is new. A job a
// generator or another player made (Rush, Rated, random) follows the same rule: it is the player who is new.
function stBench(g) { return !!g && !stOff() && (stAcadIdx(g) >= 0 || stProven() < STARTER_JOBS); }
// The bill cell waits until the lesson that teaches the bill (The bill, lesson 11) or the player is past the basics.
function stBillShown(g) {
  if (!stBench(g)) return true;
  var ai = stAcadIdx(g), js = acadJobs(), bi = -1, i;
  for (i = 0; i < js.length; i++) if (js[i].idea === 'The bill') bi = i;
  return ai >= 0 && bi >= 0 && ai >= bi;
}
// The method in three short steps, in the bench's own words. Nothing in it points at a part.
function stStepsHTML(g) {
  var rig = g.rig, W = sigW(rig.skin), mt = sigToolWords(rig, 'meter'), hasM = (rig.modules || []).length > 0;
  return '<ol class="st-steps">' +
    '<li><b>Look first.</b> ' + esc(sigCap(W.outs)) + ' show what they get, for free.</li>' +
    '<li><b>Measure.</b> Tap a part, then ' + esc(mt) + ': one test. Check it against the manual.</li>' +
    '<li><b>Fix</b> the part where right turns to wrong, once you are sure.</li></ol>' +
    (hasM ? '<p class="muted st-mod">A closed box is a module: test its ports with the cover on, or open it to reach the parts inside.</p>' : '');
}
// The goal in one line, above the board. On a phone it is the only how-to on the bench (the empty tray is hidden).
function stVerdictLine(g) {
  return 'Tap a part to check it. What you can see is free; a ' + sigToolWords(g.rig, 'meter') + ' reading costs a test. Fix the part that failed once you are sure.' +
    ((g.rig.modules || []).length ? ' The shaded box is a closed unit: tap it to find its test points and its cover.' : '');
}

/* ---------- Settings ---------- */
ACT['st-starter'] = function () {
  save.x.ui = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : {};
  if (save.x.ui.starter === 'off') delete save.x.ui.starter; else save.x.ui.starter = 'off';
  persist(); render();
};
function stSettingHTML() {
  var on = !stOff(), now = on && stProven() < STARTER_JOBS;
  return '<div class="set-row"><div><b>Starter bench</b><p class="muted">Fewer buttons and plain steps in the Academy and until you have proven ' + STARTER_JOBS + ' jobs. ' +
    (now ? 'On for you now.' : on ? 'You are past it, so the full bench is on outside the Academy.' : 'Off: the full bench everywhere.') + '</p></div>' +
    '<button class="btn small' + (on ? ' on' : '') + '" data-act="st-starter" aria-pressed="' + on + '">' + (on ? 'Auto' : 'Off') + '</button></div>';
}
