/* ui4: the app's glue. Copying, the core actions, rendering, routing, and the DOM event dispatch. */

/* Copying. copyText copies quietly and says so; where the browser blocks the clipboard (often inside an embedded
   page) it opens the copy box: a popup with the text selected, to copy by hand. shareText always opens the box first,
   so the player sees what will be shared before copying it (a daily result, a job code). The box closes by its x,
   Done, a click outside it and Escape, and never commits anything. */
function copyBox(text, title, hint) {
  var box = document.getElementById('copybox'), ta = document.getElementById('copybox-text');
  if (!box || !ta) return;
  ta.value = text;
  document.getElementById('copybox-h').textContent = title;
  document.getElementById('copybox-hint').textContent = hint;
  // Send: the phone's own share sheet (messages, mail, any app), where the browser has one.
  var send = document.getElementById('copybox-send');
  if (send) { var can = false; try { can = typeof navigator.share === 'function'; } catch (e) { can = false; } send.hidden = !can; }
  box.hidden = false;
  try { ta.focus(); ta.select(); } catch (e) { /* nothing to select in an old browser */ }
}
function copyText(text, okMsg) {
  function fail() { copyBox(text, 'Copy this by hand', 'This page is not allowed to copy for you. The text is selected: copy it, then paste it where you like.'); }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fail);
    else fail();
  } catch (e) { fail(); }
}
function shareText(text, title) {
  copyBox(text, title || 'Share your result', 'Copy it and paste it in a message or a post. It shows how you did, never the answer.');
}
function copyBoxOpen() { var box = document.getElementById('copybox'); return !!box && !box.hidden; }
function copyBoxClose() { var box = document.getElementById('copybox'); if (box) box.hidden = true; }
ACT['copybox-copy'] = function () {
  var ta = document.getElementById('copybox-text'), text = ta ? ta.value : '';
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { copyBoxClose(); toast('Copied. Paste it anywhere.'); }, function () { if (ta) { ta.focus(); ta.select(); } toast('Copying is blocked here. The text is selected: copy it by hand.'); });
    else { if (ta) { ta.focus(); ta.select(); } toast('Copying is blocked here. The text is selected: copy it by hand.'); }
  } catch (e) { toast('Copying is blocked here. The text is selected: copy it by hand.'); }
};
ACT['copybox-send'] = function () {
  var ta = document.getElementById('copybox-text'), text = ta ? String(ta.value || '') : '';
  function no(e) { if (e && e.name === 'AbortError') return; toast('Sending is blocked here. Copy it instead.'); }
  try { navigator.share({ text: text }).then(function () { copyBoxClose(); }, no); } catch (e) { no(e); }
};
// Escape and a click on the dimmed backdrop close the box. It sits outside #app, so the app's own close helper
// does not see it; these run first and stop the event there.
document.addEventListener('keydown', function (ev) {
  if (ev && ev.key === 'Escape' && copyBoxOpen()) { copyBoxClose(); if (ev.preventDefault) ev.preventDefault(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); }
}, true);
document.addEventListener('click', function (ev) {
  if (copyBoxOpen() && ev && ev.target && ev.target.id === 'copybox') { copyBoxClose(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); }
}, true);
/* ---------- core actions ---------- */
ACT.go = function (el) { go(el.getAttribute('data-to')); };
// The speaker: mute everything, or unmute to what Settings allow (effects, music, both or neither).
ACT.sound = function () {
  save.sound = !save.sound; persist(); render(); sfx.probe();
  if (save.sound && !sfxOn() && typeof musicPref === 'function' && !musicPref()) toast('Sound effects and music are both off in Settings.');
};
ACT.sfx = function () {
  var u = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : (save.x.ui = {});
  u.sfx = !sfxOn();
  persist(); render(); sfx.probe();
};
ACT['copybox-close'] = function () { copyBoxClose(); };

/* ---------- rendering and routing ---------- */
// AFTER_RENDER: functions called with no arguments each time a screen has been drawn. A feature in src/ext/ can
// use it to decorate what is on screen (it must not call render() itself).
var AFTER_RENDER = [];
// Keyboard focus survives a redraw: render() notes how to find the focused element again (its id, or its data-act
// and other data-* attributes) and focuses its match once the screen and every AFTER_RENDER hook are done.
function focusKey() {
  try {
    var a = document.activeElement;
    if (!a || a === document.body || !$app.contains || !$app.contains(a)) return null;
    var k = { id: a.id || '', attrs: [], sel: null };
    if (typeof a.selectionStart === 'number') k.sel = [a.selectionStart, a.selectionEnd];
    if (!k.id) {
      if (!a.getAttribute || !a.getAttribute('data-act') || !a.attributes) return null;
      for (var i = 0; i < a.attributes.length; i++) {
        var at = a.attributes[i];
        if (at.name.indexOf('data-') === 0) k.attrs.push([at.name, at.value]);
      }
    }
    return k;
  } catch (e) { return null; }
}
function focusRestore(k) {
  if (!k) return;
  try {
    var el = null, i, j;
    if (k.id) {
      el = document.getElementById(k.id);
      if (el && (!$app.contains || !$app.contains(el))) el = null;
    } else if ($app.querySelectorAll) {
      var list = $app.querySelectorAll('[data-act]');
      for (i = 0; i < list.length && !el; i++) {
        var ok = true;
        for (j = 0; j < k.attrs.length && ok; j++) ok = list[i].getAttribute(k.attrs[j][0]) === k.attrs[j][1];
        if (ok) el = list[i];
      }
    }
    if (!el || typeof el.focus !== 'function' || el === document.activeElement) return;
    el.focus({ preventScroll: true });
    if (k.sel && typeof el.setSelectionRange === 'function') el.setSelectionRange(k.sel[0], k.sel[1]);
  } catch (e) { /* focus is a courtesy */ }
}
function render() {
  var fk = focusKey();
  app.screen = shellBeforeRender(app.screen);      // the first visit opens on #start; keeps the lit tab (src/ext/shell.js)
  $app.className = 'wrap screen-' + app.screen;
  $app.innerHTML = (hasScreen(app.screen) ? SCREENS[app.screen] : SCREENS.home)();
  for (var i = 0; i < AFTER_RENDER.length; i++) {
    try { AFTER_RENDER[i](); } catch (e) { /* a decoration must never break the screen */ }
  }
  fitFill();                                      // last: the hooks above may change what is on screen
  focusRestore(fk);
  focusAfter(fk);
}
/* For someone playing by keyboard (the last thing pressed was a key, not the pointer):
   - a sheet that has just opened takes the focus, on its Close button, so Tab moves through the sheet and not the
     page behind it, and Enter can never commit by accident; when it closes, the focus goes back to what opened it;
   - when the focused button is gone after a redraw (the meter, once the point is read), the focus goes to the same
     kind of button, or to the part panel's tools, instead of dropping to the top of the page;
   - when the part panel closes, it goes back to the part; on a new screen, to the screen's heading. */
var focusKbd = false, focusOpener = null, focusPart = '', focusScreen = '', FOCUS_SHEETS = '.fit-sheet, .sig-drawer[role="dialog"], .tree-drawer[role="dialog"]';
try {
  document.addEventListener('keydown', function (e) { var k = e && e.key; if (k === 'Tab' || k === 'Enter' || k === ' ' || k === 'Escape' || /^Arrow/.test(String(k || ''))) focusKbd = true; }, true);
  document.addEventListener('pointerdown', function () { focusKbd = false; }, true);
} catch (e) { /* no document events here */ }
/* Tab goes round inside the top sheet and never to the page behind it. */
try {
  document.addEventListener('keydown', function (e) {
    if (!e || e.key !== 'Tab' || e.defaultPrevented || !$app.querySelectorAll) return;
    var sheets = $app.querySelectorAll(FOCUS_SHEETS), sheet = null, i;
    for (i = 0; i < sheets.length; i++) if (sheets[i].offsetParent !== null || (sheets[i].getClientRects && sheets[i].getClientRects().length)) sheet = sheets[i];
    if (!sheet) return;
    var can = Array.prototype.filter.call(sheet.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'), function (x) { return x.getClientRects().length > 0; });
    if (!can.length) return;
    var a = document.activeElement, at = can.indexOf(a), to = null;
    if (at < 0) to = e.shiftKey ? can[can.length - 1] : can[0];
    else if (e.shiftKey && at === 0) to = can[can.length - 1];
    else if (!e.shiftKey && at === can.length - 1) to = can[0];
    if (to) { e.preventDefault(); to.focus({ preventScroll: true }); }
  });
} catch (e) { /* no document events here */ }
function focusAfter(fk) {
  try {
    if (!$app.querySelectorAll) return;
    var moved = focusScreen !== app.screen, was = focusPart, on = $app.querySelector('.bench .sel[data-s]');
    focusScreen = app.screen; focusPart = on ? on.getAttribute('data-s') : '';
    if (!focusKbd) return;
    var a = document.activeElement, lost = !a || a === document.body || !$app.contains || !$app.contains(a);
    var sheets = $app.querySelectorAll(FOCUS_SHEETS), sheet = null, i, el = null;
    for (i = 0; i < sheets.length; i++) if (!sheets[i].closest || !sheets[i].closest('[hidden]')) sheet = sheets[i];
    if (sheet) {
      if (lost || !sheet.contains(a)) {
        if (!focusOpener) focusOpener = fk;
        el = sheet.querySelector('.x-close');
        if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
      }
      return;
    }
    if (focusOpener) {
      var k = focusOpener; focusOpener = null;
      if (lost) { focusRestore(k); a = document.activeElement; lost = !a || a === document.body || !$app.contains(a); }
    }
    if (!lost || !fk) return;
    var act = '';
    (fk.attrs || []).forEach(function (p) { if (p[0] === 'data-act' && /^[a-z0-9-]+$/.test(p[1])) act = p[1]; });
    if (/-unsel$/.test(act) && was) el = $app.querySelector('.bench [data-s="' + was + '"]');
    if (!el && act && !moved) el = $app.querySelector('[data-act="' + act + '"]:not([disabled])');
    if (!el) el = $app.querySelector('.tray.live .actions [data-act]:not([disabled])') || $app.querySelector('.tray.live .x-close') || $app.querySelector('.sig-result .actions [data-act]:not([disabled])');
    if (!el) { el = $app.querySelector('h1, [role="heading"]'); if (el) el.setAttribute('tabindex', '-1'); }   // read out, and Tab goes on from there
    if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
  } catch (e) { /* focus is a courtesy */ }
}
/* Fill, don't overflow. A region marked .fit-fill (a long list, a tab's text) gets at most the height left in the
   window and scrolls inside itself; .fit-fill-exact (a reading panel) gets exactly that height, so switching what it
   shows never moves anything else. Measured after every draw and on resize, so it holds at any window size. */
function fitFill() {
  try {
    var de = document.documentElement;
    if (!de || !$app.querySelectorAll || typeof window.innerHeight !== 'number') return;
    var els = Array.prototype.slice.call($app.querySelectorAll('.fit-fill, .fit-fill-exact')).filter(function (el) { return el.offsetParent !== null; });
    var rows = Array.prototype.slice.call($app.querySelectorAll('.cards.jobs > .row'));
    rows.forEach(function (r) { r.classList.remove('row-tight'); });
    els.forEach(function (el) { el.style.maxHeight = ''; el.style.height = ''; });
    els.forEach(function (el) {
      var spare = window.innerHeight - de.scrollHeight, h = el.getBoundingClientRect().height;
      if (el.classList.contains('fit-fill-exact')) el.style.height = Math.max(120, Math.floor(h + spare)) + 'px';
      else if (spare < 0) el.style.maxHeight = Math.max(100, Math.floor(h + spare)) + 'px';   // a list keeps two rows at least
      el.style.overflowY = 'auto';
    });
    // A job card whose rows share the height: with a title on two lines, its story was squeezed to a sliver of a
    // line and the grade under it cut. Such a card drops the story (as short phones do for every card) and keeps
    // its title and grade whole.
    rows.forEach(function (r) {
      var d = r.querySelector('.row-desc');
      if (!d || d.offsetParent === null) return;
      var cs = getComputedStyle(d), lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3 || 16;
      if (d.getBoundingClientRect().height < lh * .9) r.classList.add('row-tight');
    });
  } catch (e) { /* a layout helper must never break the screen */ }
}
window.addEventListener('resize', function () { fitFill(); });
// A screen name is only ever an own entry of SCREENS: #constructor or #valueOf must not reach Object.prototype.
function hasScreen(s) { return typeof s === 'string' && Object.prototype.hasOwnProperty.call(SCREENS, s) && typeof SCREENS[s] === 'function'; }
// A panel left open on one screen must not come back open on the next visit (Back, a link, a tab).
// The copy box too: it sits outside #app, and left open it took the new screen's first Escape.
function dropPanels(to) { if (to === app.screen) return; copyBoxClose(); app.shopPick = false; app.shpWalk = ''; app.plDay = false; if (to === 'sprint' || to === 'week' || to === 'svc-rated') app.plFrom = app.screen; app.fitTopic = {}; if (app.settings && typeof app.settings === 'object') app.settings.pending = null; }
function go(screen) {
  if (!hasScreen(screen)) screen = 'home';
  dropPanels(screen);
  app.screen = screen;
  app.armed = '';
  try { if (location.hash.replace('#', '') !== screen && !(screen === 'home' && !location.hash)) location.hash = screen; } catch (e) { /* hash is optional */ }
  render();
  try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
}
// Another tab of the game saved: take its progress, so this tab's next save does not write over it (and the day's one
// real try, save.x.dstart, holds across tabs). A job in progress here stays in memory and is recorded on top.
var ON_STORAGE = [];   // run after another tab's save is taken, before the screen is drawn (src/ext/svc-resume.js)
function takeSave(str) {
  if (typeof str !== 'string') return;
  var n;
  try { n = cleanSave(JSON.parse(str)); } catch (x) { return; }
  Object.keys(save).forEach(function (k) { delete save[k]; });
  Object.keys(n).forEach(function (k) { save[k] = n[k]; });
  ON_STORAGE.forEach(function (f) { try { f(); } catch (x) { /* a courtesy */ } });
  try { render(); } catch (x) { /* the next action draws it */ }
}
window.addEventListener('storage', function (e) { if (e && e.key === SAVE_KEY) takeSave(e.newValue); });
// A page brought back whole by the Back button heard nothing while it was away: read the save again.
window.addEventListener('pageshow', function (e) { if (e && e.persisted) { try { takeSave(localStorage.getItem(SAVE_KEY)); } catch (x) { /* storage can be blocked */ } } });
window.addEventListener('hashchange', function () {
  var s = location.hash.replace('#', '') || 'home';
  if (s === app.screen) return;
  if (!hasScreen(s)) s = 'home';
  dropPanels(s);
  app.screen = s;
  app.armed = '';
  render();
});
/* ---------- panels that close: one rule for every screen ----------
   A panel that opens over or beside the screen (a part's tray, a fix confirm, a sheet, a drawer, a popover) marks
   itself data-dismissible="<act>" and holds closeX('<act>') in its top corner. It then closes three ways, each by
   calling ACT[<act>](null): its x (aria-label Close), a click or tap outside it, and Escape. The act must only
   close: it never commits anything (a pending fix is cancelled, not made).
     outside  a click that lands on nothing with a data-act (and on no form control or link) and in no panel closes
              every open panel, innermost first; a click inside a panel closes only a panel nested in it, if any
     Escape   closes the innermost open panel (the last one in the markup)
   One exception: a panel marked data-stays (the Academy guide, which tells the player to tap elsewhere) closes by its
   x and Escape only; a click outside passes it by.
   The list of open panels is read from the markup, so the harness can test it like the page. */
function closeX(act) { return '<button type="button" class="x-close" data-act="' + act + '" aria-label="Close"><span aria-hidden="true">×</span></button>'; }
/* fitSheet: the one sheet every screen uses for details, a confirm or a tool. A bottom sheet on phones, a centred
   card from 900px, over a dimmed backdrop (a click on the backdrop is a click outside). title is HTML the caller
   has escaped; act is the close act, which must only close. */
function fitSheet(act, title, body, cls) {
  return '<div class="fit-sheet-back"><section class="fit-sheet' + (cls ? ' ' + cls : '') + '" data-dismissible="' + act + '" role="dialog" aria-modal="true" aria-labelledby="sh-' + act + '">' +
    '<div class="fit-sheet-head"><h2 id="sh-' + act + '">' + title + '</h2>' + closeX(act) + '</div><div class="fit-sheet-body">' + body + '</div></section></div>';
}
function dismissList(outside) {
  var out = [], re = /data-dismissible="([a-z0-9-]+)"( data-stays)?/g, m, h = String($app.innerHTML || '');
  while ((m = re.exec(h))) if (ACT[m[1]] && !(outside && m[2])) out.push(m[1]);
  return out;
}
function dismissRun(act) { if (!ACT[act]) return false; app.armed = ''; ACT[act](null); return true; }
function dismissOutside(t) {
  var list = dismissList(true);
  if (!list.length) return false;
  try {
    if (t && t.closest && t.closest('input, select, textarea, label, summary, a, button, [role="button"]')) return false;
    if (t && $app.contains && t !== document.body && t !== document.documentElement && !$app.contains(t)) return false;   // a toast
  } catch (e) { return false; }
  var inner = t && t.closest ? t.closest('[data-dismissible]') : null;
  if (!inner) { for (var i = list.length - 1; i >= 0; i--) dismissRun(list[i]); return true; }
  var nested = inner.querySelector ? inner.querySelector('[data-dismissible]:not([data-stays])') : null;
  if (nested && !(nested.contains && nested.contains(t))) return dismissRun(nested.getAttribute('data-dismissible'));
  return false;
}
function dismissTop() {
  var list = dismissList(), act = list[list.length - 1];
  return act ? dismissRun(act) : false;
}
document.addEventListener('keydown', function (ev) {
  if (!ev || ev.key !== 'Escape' || ev.defaultPrevented) return;
  if (dismissTop() && ev.preventDefault) ev.preventDefault();
});
document.addEventListener('click', function (ev) {
  var el = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
  if (!el) { dismissOutside(ev.target); return; }
  if (el.disabled) return;
  var name = el.getAttribute('data-act'), fn = ACT[name];
  if (!fn) return;
  if (app.armed && !KEEP_ARMED[name]) app.armed = '';      // a two-step button disarms when anything else is pressed
  fn(el, ev);
});
document.addEventListener('keydown', function (ev) {
  if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.matches && ev.target.matches('g[data-act]')) {
    ev.preventDefault();
    ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
});
// A change or a submitted form disarms a two-step button too, like any click that is not part of it. A change
// handler may read app.armed itself, so a change disarms after its handler has run; a form disarms before, since
// its handler usually redraws the screen.
document.addEventListener('change', function (ev) {
  var t = ev.target, fn = t && t.id ? ON_CHANGE[t.id] : null;
  if (fn) { fn(t, ev); app.armed = ''; }
});
document.addEventListener('input', function (ev) { var t = ev.target, fn = t && t.id ? ON_INPUT[t.id] : null; if (fn) fn(t, ev); });
document.addEventListener('submit', function (ev) {
  var t = ev.target, fn = t && t.id ? ON_SUBMIT[t.id] : null;
  if (fn) { ev.preventDefault(); app.armed = ''; fn(t, ev); }
});
