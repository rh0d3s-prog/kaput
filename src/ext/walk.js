/* walk: a first-time look around the shop. The first time a new player (src/ext/starter.js) lands on Today, a short
   tour lights the parts of the screen one at a time: Play's big card, your shop, then the three other tabs, each with one line
   on what is there. Nothing is clicked for the player and nothing in a job changes.

   - Who sees it: a new player (stNewcomer) whose save has no walk.done, on Today, with no other panel open.
   - Back and Next on every step. The last step offers Start (presses Today's big card button: "Start lesson 1"),
     Exit and Replay (back to step 1), and keeps Back.
   - It closes three ways (its x, a click outside, Escape) and closing is the same as finishing: it does not come back
     on its own. You, Settings: "Show me around" plays it again from the start.
   - Leaving Today while it is up (a lit tab can still be pressed) ends it too.
   - The lit part is found on the page after it is drawn (walkPlace); with no layout (the test harness, a hidden tab)
     the card simply sits in the middle with no light.
   Saved: save.x.walk = { done: 1 }, read defensively. The harness sets WALK_FORCE = 'off' unless boot({ walk: true }). */
var WALK_FORCE = null;
var WALK_STEPS = [
  { sel: '.pl-hero', title: 'Play', body: 'Your next step is always the big card here. Start with it.' },
  { sel: '.pl-shop', title: 'Your shop', body: 'Pick what you work on. Its jobs climb from first jobs to the hardest ones.' },
  { sel: '.tabs .tab[data-to="learn"]', title: 'Learn', body: 'Short lessons, one idea each. Stuck on a job? The how-to for every tool is here too.' },
  { sel: '.tabs .tab[data-to="make"]', title: 'Community', body: 'Jobs other players made. You can make your own and share it with a code.' },
  { sel: '.tabs .tab[data-to="you"]', title: 'You', body: 'Your record and medals. The gear opens Settings for sound, music and colors.' }
];
function walkData() { var d = save.x.walk; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
function walkDone() { if (!walkData().done) { save.x.walk = { done: 1 }; persist(); } }
function walkWants() {
  return WALK_FORCE !== 'off' && !walkData().done && typeof stNewcomer === 'function' && stNewcomer();
}
function walkEnd() { app.walk = null; walkDone(); }
ACT['walk-close'] = function () { if (app.walk) { walkEnd(); render(); } };
ACT['walk-next'] = function () {
  if (!app.walk) return;
  if (app.walk.i >= WALK_STEPS.length - 1) { walkEnd(); render(); return; }
  app.walk.i++; render();
};
ACT['walk-back'] = function () { if (app.walk && app.walk.i > 0) { app.walk.i--; render(); } };
ACT['walk-replay'] = function () { app.walk = { i: 0, again: 1 }; if (app.screen === 'home') render(); else go('home'); };
// The last step offers three ways on: start what Today's big card starts (its own bright button, pressed for the
// player), exit, or see it again from step 1. Back stays too.
ACT['walk-start'] = function () {
  var l = app.walk && app.walk.lead;
  if (!app.walk) return;
  walkEnd();
  if (l && ACT[l.act]) ACT[l.act]({ getAttribute: function (n) { return Object.prototype.hasOwnProperty.call(l.a, n) ? l.a[n] : null; } });
  else render();
};
ACT['walk-again'] = function () { if (app.walk) { app.walk.i = 0; app.walk.again = 1; render(); } };
// The big card's bright button, read from Today as drawn: its act, its data- attributes and its words.
function walkLead(h) {
  var m = /<section class="pl-hero[^"]*">([\s\S]*?)<\/section>/.exec(h);
  var b = m && /<button class="btn tool"([^>]*)>([\s\S]*?)<\/button>/.exec(m[1]);
  if (!b) return null;
  var a = {}, re = /([a-z-]+)="([^"]*)"/g, x;
  while ((x = re.exec(b[1]))) a[x[1]] = x[2];
  return a['data-act'] ? { act: a['data-act'], a: a, label: b[2].replace(/<[^>]*>/g, '').trim() } : null;
}

function walkHTML(w) {
  var s = WALK_STEPS[w.i], n = WALK_STEPS.length, last = w.i === n - 1;
  return '<div class="walk-back" aria-hidden="true"></div><div class="walk-hole" aria-hidden="true" hidden></div>' +
    '<section class="walk-card" data-dismissible="walk-close" role="dialog" aria-modal="true" aria-labelledby="walk-h" tabindex="-1" data-i="' + w.i + '">' +
    '<div class="walk-head"><p class="eyebrow">' + (w.i === 0 && !w.again ? 'A quick look around · ' : '') + (w.i + 1) + ' of ' + n + '</p>' + closeX('walk-close') + '</div>' +
    '<h2 id="walk-h">' + esc(s.title) + '</h2><p class="walk-body">' + esc(s.body) + '</p>' +
    '<div class="walk-dots" aria-hidden="true">' + WALK_STEPS.map(function (x, i) { return '<i' + (i === w.i ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' +
    (last ? '<div class="actions walk-more"><button class="btn quiet small" data-act="walk-back">Back</button><button class="btn quiet small" data-act="walk-again">Replay</button></div>' +
      '<div class="actions"><button class="btn quiet" data-act="walk-close">Exit</button><button class="btn tool" data-act="walk-start">' + esc(w.lead && w.lead.label ? w.lead.label : 'Start') + '</button></div>'
    : '<div class="actions">' + (w.i > 0 ? '<button class="btn quiet" data-act="walk-back">Back</button>' : '<button class="btn quiet" data-act="walk-close">Skip</button>') +
      '<button class="btn tool" data-act="walk-next">Next</button></div>') + '</section>';
}

// Light the step's part and set the card beside it: above a part in the lower half, below one in the upper half.
function walkPlace() {
  var card, hole, el;
  try {
    if (!app.walk || typeof document === 'undefined' || !document.querySelector) return;
    card = document.querySelector('.walk-card'); hole = document.querySelector('.walk-hole');
    el = document.querySelector(WALK_STEPS[app.walk.i].sel);
    if (!card || !hole) return;
    var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    var vw = window.innerWidth || 0, vh = window.innerHeight || 0;
    if (!r || r.width < 2 || r.height < 2 || !vh || r.bottom < 0 || r.top > vh) { hole.hidden = true; card.removeAttribute('style'); card.classList.remove('walk-pinned'); return; }
    var pad = 6, top = Math.max(2, r.top - pad), left = Math.max(2, r.left - pad);
    var bot = Math.min(vh - 2, r.bottom + pad), right = Math.min(vw - 2, r.right + pad);
    hole.hidden = false;
    hole.style.top = top + 'px'; hole.style.left = left + 'px';
    hole.style.width = (right - left) + 'px'; hole.style.height = (bot - top) + 'px';
    card.classList.add('walk-pinned');
    var cw = Math.min(card.offsetWidth || 320, vw - 16), ch = card.offsetHeight || 180, gap = 12;
    var cx = Math.max(8, Math.min(vw - cw - 8, (left + right) / 2 - cw / 2));
    var cy = (top + bot) / 2 > vh / 2 ? top - gap - ch : bot + gap;
    // A part taller than the room left (Today's big card on a phone): the card sits over its lower part.
    if (cy < 8 || cy + ch > vh - 8) cy = Math.max(8, Math.min(vh - ch - 8, bot - ch - gap));
    card.style.left = cx + 'px'; card.style.top = cy + 'px';
  } catch (e) { /* the card stays where CSS puts it */ }
}
/* By keyboard, the card is the dialog it says it is. The core's focus rules (src/ui4.js) know sheets and drawers, not
   this card, so after a draw the focus could sit on the page behind it (the heading, or nowhere once Next or Back
   was gone from the new step). Then it goes to the card itself: read out as a dialog, Enter commits nothing, and Tab
   goes on to its buttons. Tab stays inside the card while it is up. Pointer play is untouched. */
function walkCan(card) {
  return Array.prototype.filter.call(card.querySelectorAll('button:not([disabled])'), function (x) { return !x.getClientRects || x.getClientRects().length > 0; });
}
function walkFocus() {
  try {
    if (!app.walk || !focusKbd || typeof document === 'undefined' || !document.querySelector) return;
    var card = document.querySelector('.walk-card'), a = document.activeElement;
    if (!card || typeof card.focus !== 'function' || (a && card.contains(a))) return;
    card.focus({ preventScroll: true });
  } catch (e) { /* focus is a courtesy */ }
}
try {
  document.addEventListener('keydown', function (e) {
    if (!e || e.key !== 'Tab' || e.defaultPrevented || !app.walk || !document.querySelector) return;
    var card = document.querySelector('.walk-card');
    if (!card) return;
    var can = walkCan(card);
    if (!can.length) return;
    var at = can.indexOf(document.activeElement), to = null;
    if (at < 0) to = e.shiftKey ? can[can.length - 1] : can[0];
    else if (e.shiftKey && at === 0) to = can[can.length - 1];
    else if (!e.shiftKey && at === can.length - 1) to = can[0];
    if (to) { e.preventDefault(); to.focus({ preventScroll: true }); }
  });
} catch (e) { /* no document events here */ }
var walkResizeOn = false;
AFTER_RENDER.push(function () {
  if (app.walk && app.screen !== 'home') walkEnd();
  if (app.screen !== 'home') return;
  var h = String($app.innerHTML || '');
  if (!app.walk && walkWants() && !/data-dismissible="/.test(h) && h.indexOf('<nav class="tabs') >= 0) app.walk = { i: 0 };
  if (!app.walk) return;
  app.walk.lead = walkLead(h);
  $app.innerHTML = h + walkHTML(app.walk);
  try {
    // A frame, and a timer as well: a page in a hidden tab or frame skips its frames until it is shown.
    if (window.requestAnimationFrame) window.requestAnimationFrame(walkPlace);
    setTimeout(walkPlace, 60);
    setTimeout(walkFocus, 0);   // after the core has put the focus where it would (render: focusRestore, focusAfter)
    if (!walkResizeOn && window.addEventListener) { walkResizeOn = true; window.addEventListener('resize', function () { if (app.walk) walkPlace(); }); }
  } catch (e) { /* no window: the harness */ }
});

// You, Settings: play it again.
HOME_ROWS.push({ section: 'you', group: 'Settings', order: 25, html: function () {
  return '<button class="row" data-act="walk-replay"><span class="row-title">Show me around</span><span class="row-desc">A quick look at the menus.</span><span class="row-meta"></span>' + rowBar('') + rowIcon('start') + '</button>';
} });
