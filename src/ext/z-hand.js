/* The shop hand (2026-12-24): somebody who notices when you have stopped.

   On a job    When nothing has been done on an unfinished job for a while, a small bubble asks "Need a hand?". It
               comes sooner after two wrong fixes or a long trace. Tapping it opens one sheet: a thought about method
               for where the job stands, and the helps the game already has, each with what it costs (the briefing and
               the manual are free; the Coach and a hint cost what they always cost). The helper adds no help of its
               own and never says what a reading should be or which part it is.
   On Play     After a while with nothing picked, a bubble points at the big card: your next job.
   The medal   Worked it out: prove a job with no hint and no Coach after the helper offered.

   It stays away from lessons (they have a guide), from a finished job, and while any panel is
   open. Three offers a job at most; each "no" doubles the wait. Not on a rated match or a board of your own on trial. "Not on this job" and "Stop offering" are in the
   sheet; Settings, Play turns it back on.

   The bubble is put on the page as it is (no redraw: a redraw would move a board the player has panned). The sheet
   is drawn with the screen, like every other sheet. Saved: save.x.hand = { off: 1 }, written only when switched.
   Time is read through hdNow() so a test can move the clock (HD_SKEW); HD_FORCE = 'off' turns it off. */
var HD_FORCE = null, HD_SKEW = 0;
var HD_WAIT = 40000, HD_WAIT_LONG = 25000, HD_WAIT_WRONG = 12000, HD_WAIT_HOME = 30000, HD_MAX = 3;
function hdNow() { return Date.now() + HD_SKEW; }
function hdOff() { var d = save.x.hand; return HD_FORCE === 'off' || !!(d && typeof d === 'object' && !Array.isArray(d) && (d.off === 1 || d.off === true)); }
function hdState() { return app.hand || (app.hand = { sig: '', at: hdNow(), show: false, open: false, timer: false, due: 0, tok: 0, tid: 0, homeNo: false, jobs: {} }); }
// What the helper remembers about a job: offers made, noes, Not on this job, and that it offered. Kept for the visit
// under the job's own key, so leaving a job and coming back does not forget a promise. Never saved.
var HD_NOT = { srated: 1, sheet: 1, remix: 1, maker: 1, wire: 1 };       // a rated match, and your own board on trial
var HD_MEDAL = { job: 1, daily: 1, gdaily: 1, shpday: 1, shpwalk: 1, shpcheck: 1 };
// A day's real try (the job of the day, the Garage daily, a shop's daily) is rebuilt as a new bench when the player
// comes back to it (src/ext/svc-resume.js), so it has a key too: '#' and its gate and day. A practice run has none.
function hdKey(g) {
  var k = '', s = g && g.src, gate = '';
  try { k = String(rsJobKey(s) || ''); } catch (e) { k = ''; }
  if (k) return k.length < 200 ? '$' + k : '';
  try {
    if (s && !s.practice && typeof s.key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.key)) gate = s.kind === 'daily' ? 'daily' : String(rsGate(s) || '');
  } catch (e) { gate = ''; }
  return gate ? '#' + gate + '/' + s.key : '';
}
function hdJ(g) {
  if (g.hdJ) return g.hdJ;
  var H = hdState(), k = hdKey(g), j = k && Object.prototype.hasOwnProperty.call(H.jobs, k) ? H.jobs[k] : { n: 0, no: 0, mute: 0, seen: 0 };
  if (k) H.jobs[k] = j;
  return (g.hdJ = j);
}
function hdGame() { return app.screen === 'sigplay' ? app.sig : app.screen === 'treeplay' ? app.tree : null; }
function hdTree() { return app.screen === 'treeplay'; }
// Is the open sheet this job's own? (H.on is the job it was opened on; a finished job has no sheet.)
function hdMine(H, g) { return !!(g && g.G && !g.G.solved && !g.G.failed && H.on === g); }
function hdPanelOpen() { try { return String($app.innerHTML || '').indexOf('data-dismissible="') >= 0; } catch (e) { return true; } }

// May the helper offer on this job right now?
function hdJobCan(g) {
  if (!g || !g.G || g.G.solved || g.G.failed) return false;
  if (g.drawer || g.manual || g.details || g.fixing || g.endArm || g.calling || (typeof g.swapArm === 'number' ? g.swapArm >= 0 : !!g.swapArm)) return false;
  // The last offer, while it is still on the screen, is not over the limit: a redraw puts it back like the others.
  if (hdJ(g).mute || (hdJ(g).n >= HD_MAX && !hdState().show)) return false;
  if (g.src && (Object.prototype.hasOwnProperty.call(HD_NOT, String(g.src.kind)) || sigKind(g.src).hand === false)) return false;
  if (typeof frAsking === 'function' && frAsking(g)) return false;
  if (g.src && typeof ACAD_SET !== 'undefined' && g.src.set === ACAD_SET) return false;
  return true;
}
function hdCan() {
  var H = hdState();
  if (hdOff() || H.open) return false;
  if (app.screen === 'home') return !H.homeNo && !app.walk && !hdPanelOpen();
  return hdJobCan(hdGame());
}
function hdCount(g) { try { return sigCount(g.G); } catch (e) { return 0; } }
function hdWhy(g) { return g.G.wrong >= 2 ? 'wrong' : hdCount(g) >= (Number(g.par) || 0) + 3 ? 'long' : ''; }
function hdWait() {
  var g = hdGame();
  if (!g) return HD_WAIT_HOME;
  var why = hdWhy(g), w = why === 'wrong' ? HD_WAIT_WRONG : why === 'long' ? HD_WAIT_LONG : HD_WAIT;
  return w * Math.pow(2, Math.min(3, hdJ(g).no));
}
// What the screen looks like to the helper. A change means the player did something: the wait starts again.
function hdSig() {
  var g = hdGame();
  if (!g) return app.screen + (app.screen === 'home' && hdPanelOpen() ? '+' : '');
  return app.screen + '|' + ((g.G.steps || []).length) + '|' + g.G.wrong + '|' + (g.sel || '') + '|' + (g.drawer || '') + (g.manual ? 'm' : '') + (g.details ? 'd' : '') + (g.fixing ? 'f' : '') + (g.endArm ? 'e' : '') +
    '|' + (g.G.cur === undefined ? '' : g.G.cur) + '|' + (g.view === undefined ? '' : g.view) + '|' + (g.layer || '');
}

/* ---------- the bubble ---------- */
var HD_FACE = '<svg class="hd-face" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4.500 11a7.500 7.500 0 0 1 15 0"/><path d="M3 11h18"/><path d="M6 11v2.500a6 6 0 0 0 12 0V11"/><path d="M9.700 14.200v.1M14.300 14.200v.1"/><path d="M10 16.800c1.200.9 2.800.9 4 0"/></svg>';
function hdLine() {
  var g = hdGame();
  if (!g) return 'Not sure what to play? Start here.';
  var why = hdWhy(g);
  return why === 'wrong' ? 'Two wrong fixes. Need a hand?' : why === 'long' ? 'A long trace. Need a hand?' : hdJ(g).n > 1 ? 'Still stuck? Need a hand?' : 'Need a hand?';
}
function hdBubble() {
  var g = hdGame();
  return '<div class="hd-bub' + (g && g.sel ? ' hd-up' : '') + (g ? '' : ' hd-home') + '" role="status"><button type="button" class="hd-ask" data-act="' + (g ? 'hd-open' : 'hd-go') + '">' + HD_FACE + '<span>' + hdLine() + '</span></button>' +
    '<button type="button" class="hd-x" data-act="hd-no" aria-label="No thanks"><span aria-hidden="true">×</span></button></div>';
}
function hdDraw() {
  try {
    if (String($app.innerHTML || '').indexOf('class="hd-bub') >= 0) return;
    if (typeof $app.insertAdjacentHTML === 'function') $app.insertAdjacentHTML('beforeend', hdBubble());
    else $app.innerHTML += hdBubble();
  } catch (e) { /* the helper is a courtesy */ }
}
// One timer at a time. When the wait gets shorter (a second wrong fix), the timer is set again for the nearer time;
// the old one finds its number out of date and does nothing.
function hdArm() {
  var H = hdState(), due = H.at + hdWait(), tok;
  if (H.timer && due >= H.due - 500) return;
  if (H.timer) { try { clearTimeout(H.tid); } catch (e) { /* no timers here */ } }
  H.timer = true; H.due = due; tok = ++H.tok;
  H.tid = setTimeout(function () { if (tok === hdState().tok) hdTick(); }, Math.max(1000, due - hdNow()));
}
function hdHidden() { try { return !!document.hidden; } catch (e) { return false; } }
function hdTick() {
  var H = hdState(), g;
  H.timer = false;
  if (!hdCan() || H.show) return;
  if (hdHidden()) { H.at = hdNow(); hdArm(); return; }        // nobody is looking: that is not being stuck
  if (hdNow() - H.at < hdWait()) { hdArm(); return; }
  g = hdGame();
  if (g) { hdJ(g).n++; hdJ(g).seen = 1; }
  try { H.back = focusKey(); } catch (e) { H.back = null; }   // where the player was, for hdFocus
  H.show = true;
  hdDraw();
}
/* The bubble and the sheet's buttons are gone once they are pressed, so for somebody not on the keyboard (a screen
   reader's double-tap sends a click and no key) nothing is left to give the focus back to and it drops to the page.
   After the bubble is answered: a briefing or manual opened from the sheet takes the focus on its Close button, and
   once nothing is open the focus goes back to where the player was when the bubble came up, or to the heading.
   The keyboard's own path (focusAfter, ui4.js) is left as it is. */
function hdFocusFrom(H) { H.ret = true; H.retAt = hdGame() || app.screen; }
function hdFocus() {
  var H = hdState(), a, lost, sheets, sheet = null, i, el;
  if (!H.ret) return;
  try {
    if ((hdGame() || app.screen) !== H.retAt || !$app.querySelectorAll) { H.ret = false; return; }
    a = document.activeElement; lost = !a || a === document.body || !$app.contains || !$app.contains(a);
    sheets = $app.querySelectorAll('.fit-sheet, .sig-drawer[role="dialog"], .tree-drawer[role="dialog"]');
    for (i = 0; i < sheets.length; i++) if (!sheets[i].closest || !sheets[i].closest('[hidden]')) sheet = sheets[i];
    if (typeof focusKbd !== 'undefined' && focusKbd) { if (!sheet) H.ret = false; return; }
    if (sheet) {
      // A modal sheet takes the focus by itself (focusAfter); a drawer does not.
      if (sheet.getAttribute('aria-modal') !== 'true' && (lost || !sheet.contains(a))) {
        el = sheet.querySelector('.x-close');
        if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
      }
      return;
    }
    H.ret = false;
    if (!lost) return;
    focusRestore(H.back);
    a = document.activeElement;
    if (a && a !== document.body && $app.contains(a)) return;
    el = $app.querySelector('h1, [role="heading"]');
    if (el && typeof el.focus === 'function') { el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  } catch (e) { H.ret = false; /* focus is a courtesy */ }
}
AFTER_RENDER.push(function () {
  var H = hdState(), s;
  // The sheet belongs to the job it was opened on. Away from that job (Back to the other bench, a finished job,
  // another job started), it is closed, so it cannot come up unasked on the next one.
  if (H.open && !hdMine(H, hdGame())) { H.open = false; H.on = null; }
  s = hdSig();
  if (s !== H.sig) { H.sig = s; H.at = hdNow(); H.show = false; }
  if (!hdCan()) { H.show = false; return; }
  if (H.show) hdDraw(); else hdArm();
});
AFTER_RENDER.push(hdFocus);
// Anything the player does with a finger or a key is not idling, even when it changes nothing on the bench.
(function () {
  function touch() { var H = hdState(); if (!H.show) H.at = hdNow(); }
  try {
    document.addEventListener('pointerdown', touch, true);
    document.addEventListener('keydown', touch, true);
    document.addEventListener('wheel', touch, { capture: true, passive: true });
    document.addEventListener('visibilitychange', touch);
  } catch (e) { /* no document events here */ }
})();

/* ---------- the sheet ---------- */
// A thought about method for where the job stands. It never names a part or a reading.
function hdThought(g) {
  var G = g.G, n = (G.steps || []).filter(function (s) { return s && s.k !== 'hint'; }).length, inspect = !!(G.C && G.C.inspect);
  // The starter bench has no Bench log button while the job is open (signal.js), so the thought does not send anyone to it.
  var noLog = !hdTree() && typeof stBench === 'function' && stBench(g);
  if (inspect && n) return hdCount(g) >= (Number(g.par) || 0) + 3 ? 'You have read a lot of this one. ' + (noLog ? 'Is' : 'Open the bench log: is') + ' there anything that matters which you have not read yet? If not, decide.' :
    'There may be nothing wrong here. Ask what would have to work for the whole thing to be sound, and read those places. A reading that surprises you is where to dig.';
  if (G.wrong >= 1 && n > 0) return 'A fix that changed nothing still told you something: that one was good. Go back to the last place that read wrong and ask what else feeds it.';
  if (!n) return inspect ? 'There may be nothing wrong with this one. Read the parts that matter most first, and sign it off only when you are sure.' :
    hdTree() ? 'This one is built of units with more inside them. Find out which unit the trouble is in before you go into any of them.' :
    'Start with the thing the customer says is wrong and read it. Then read what feeds it, and follow the trouble back.';
  if (hdCount(g) >= (Number(g.par) || 0) + 3 && !noLog) return 'Open the bench log and read your own readings from the top. Is there a part between a good reading and a bad one that you have never tested?';
  return 'Look for the join: one place that reads right, and a place after it that reads wrong. The fault sits between them. Pick the reading that cuts what is left in half.';
}
function hdOpt(k, title, cost) { return '<button type="button" class="hd-opt" data-act="hd-do" data-k="' + k + '"><b>' + title + '</b><span>' + cost + '</span></button>'; }
function hdSheet() {
  var H = hdState(), g = hdGame();
  if (!H.open || !hdMine(H, g)) return '';
  var K = sigKind(g.src), bill = false, h, s = g.src || {};
  // The clean run is only at stake on a job from a set with no result yet and on the day's real try (shRun, shift.js):
  // anywhere else a hint or the Coach leaves it alone, and the sheet does not claim a cost that is not there.
  var run = (s.kind === 'daily' && !s.practice) || (s.kind === 'job' && !g.shOld && !g.shHad);
  try { bill = !hdTree() && sigBillScored(g); } catch (e) { bill = false; }
  h = '<p class="hd-say">' + esc(hdThought(g)) + '</p><div class="hd-opts">' +
    hdOpt('brief', 'Read the briefing again', 'Free') + hdOpt('manual', 'Open the manual', 'Free') +
    (K.coach === false || g.coach ? '' : hdOpt('coach', 'Turn on the Coach', 'Dims what your readings rule out.' + (run ? ' The job will not add to a clean run.' : ''))) +
    (K.hints === false ? '' : hdOpt('hint', 'Show the best next step', 'A hint. Costs ' + (bill ? 'the third star' : '1 test') + (run ? ' and ends a clean run.' : '.'))) + '</div>' +
    '<p class="hd-foot"><button type="button" class="link" data-act="hd-do" data-k="quiet">Not on this job</button><button type="button" class="link" data-act="hd-do" data-k="off">Stop offering</button></p>';
  return fitSheet('hd-close', 'Need a hand?', h, 'hd-sheet');
}
(function () {
  ['sigplay', 'treeplay'].forEach(function (name) {
    var view = SCREENS[name];
    if (typeof view !== 'function') return;
    SCREENS[name] = function () { var h = view(); return app.screen === name ? h + hdSheet() : h; };
  });
})();

/* While the sheet is open the bench's keys (H, M, S, F, O, X, I, U, the digits, the arrows) must not act on the job
   under it: a hint or a test bought behind a sheet that is still showing its price. The bench's own key handlers
   (sigKeys, treeKeys) leave a key alone once it is marked handled, so it is marked here, on the way down, before
   they hear it. Escape, Tab, Enter and Space stay as they are, and so do keys with Ctrl, Alt or the command key. */
function hdSheetUp() { var H = hdState(), g = hdGame(); return !!(H.open && hdMine(H, g)); }
(function () {
  try {
    document.addEventListener('keydown', function (ev) {
      if (!ev || ev.ctrlKey || ev.altKey || ev.metaKey || !hdSheetUp()) return;
      var key = String(ev.key || '');
      if (!/^[a-z0-9]$/i.test(key) && key.indexOf('Arrow') !== 0) return;
      var t = ev.target || {}, tag = String(t.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return;
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
    }, true);
  } catch (e) { /* no document events here */ }
})();

ACT['hd-open'] = function () {
  var H = hdState(), g = hdGame();
  if (!g || g.G.solved || g.G.failed) return;
  H.open = true; H.on = g; H.show = false;
  hdFocusFrom(H);
  render();
};
ACT['hd-close'] = function () { var H = hdState(); H.open = false; H.at = hdNow(); render(); };
ACT['hd-no'] = function () {
  var H = hdState(), g = hdGame();
  if (g) hdJ(g).no++; else H.homeNo = true;
  H.show = false; H.at = hdNow();
  hdFocusFrom(H);
  render();
};
// On Play the bubble presses the big card's own button: the player's next step.
ACT['hd-go'] = function () {
  var H = hdState(), l = null;
  H.show = false; H.homeNo = true;
  try { l = walkLead(String($app.innerHTML || '')); } catch (e) { l = null; }
  try {
    if (l && ACT[l.act]) { ACT[l.act]({ getAttribute: function (n) { return Object.prototype.hasOwnProperty.call(l.a, n) ? l.a[n] : null; } }); return; }
  } catch (e) { /* the big card's own button is still there */ }
  render();
};
ACT['hd-do'] = function (el) {
  var H = hdState(), g = hdGame(), k = el && el.getAttribute ? el.getAttribute('data-k') : '', pre = hdTree() ? 'tree' : 'sig';
  if (!H.open || !g) return;
  H.open = false; H.at = hdNow();
  if (g.G.solved || g.G.failed) { render(); return; }
  if (k === 'brief') ACT[pre + '-drawer']({ getAttribute: function (n) { return n === 'data-d' ? 'brief' : null; } });
  else if (k === 'manual') { if (g.manual) render(); else ACT[pre + '-manual'](null); }
  else if (k === 'coach') ON_CHANGE[pre + '-coach']({ checked: true });
  else if (k === 'hint') ACT[pre + '-hint']();
  else if (k === 'quiet') { hdJ(g).mute = 1; toast('Right. This one is yours.'); render(); }
  else if (k === 'off') { save.x.hand = { off: 1 }; persist(); toast('The helper will not ask again. Settings turns it back on.'); render(); }
  else render();
};

/* ---------- settings ---------- */
function hdSettingHTML() {
  var on = !hdOff();
  return '<div class="set-row"><div><b>Offer a hand</b><p class="muted">Stop for a while on a job and the helper asks if you want one.</p></div>' +
    '<button class="btn small' + (on ? ' on' : '') + '" aria-label="Offer a hand: ' + (on ? 'On' : 'Off') + '" data-act="hd-toggle" aria-pressed="' + on + '">' + (on ? 'On' : 'Off') + '</button></div>';
}
ACT['hd-toggle'] = function () { save.x.hand = { off: hdOff() ? 0 : 1 }; persist(); render(); };

/* ---------- the medal ---------- */
ACH.push({ id: 'worked-it-out', fam: 'surprise', surprise: true, title: 'Worked it out', hint: 'Sometimes all you need is a minute.', how: 'Prove a job with no hint and no Coach after the helper offered a hand.', value: function (A) { return { n: A.n.own ? 1 : 0, of: 1 }; } });
function hdWatch(g) {
  if (!g || !g.recorded || g.hdEnd) return;
  g.hdEnd = 1;
  try {
    var G = g.G || {}, j = hdJ(g), k = hdKey(g), s = g.src || {}, fair = Object.prototype.hasOwnProperty.call(HD_MEDAL, String(s.kind)) && !s.again && !s.practice && !g.shOld && !g.shHad;   // a practice run of a day's job comes after its one real try
    if (k) delete hdState().jobs[k];
    if (j.seen && fair && !g.coached && !(G.hints > 0) && (G.verdict === 'proven' || G.verdict === 'cleared') && !achStore().n.own) { achStore().n.own = 1; achAward(); persist(); }
  } catch (e) { /* medals are a courtesy */ }
}
AFTER_RENDER.push(function () { hdWatch(app.sig); hdWatch(app.tree); });
