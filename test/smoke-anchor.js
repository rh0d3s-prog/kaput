/* Panels open where you are working (src/ext/z-anchor.js, docs/design-anchored-panels.md). Build first.
   The harness has no layout, so the layer must leave every screen exactly as drawn; the placement is pure and tested
   here on its own. */
'use strict';
const { boot } = require('./harness.js');

const U = boot({ ext: 'window.__an = { spot: anSpot, box: anBox };' });
const A = U.sandbox.__an;
U.expect(A && typeof A.spot === 'function', 'the placement function is there');

const box = { l: 0, t: 0, r: 1280, b: 720 };
function inside(s, w, h, b) { return s.l >= b.l + 8 && s.t >= b.t + 8 && s.l + w <= b.r - 8 && s.t + h <= b.b - 8; }
function covers(s, w, h, a) { return Math.min(s.l + w, a.r) - Math.max(s.l, a.l) > 0 && Math.min(s.t + h, a.b) - Math.max(s.t, a.t) > 0; }

// A button near the top right: the sheet drops below it, inside the window, and never over the button.
let a = { l: 1050, t: 70, r: 1120, b: 100 }, s = A.spot(a, 640, 480, [], ['below', 'above', 'right', 'left'], box);
U.expect(inside(s, 640, 480, box), 'a sheet from a top-right button stays in the window');
U.expect(!covers(s, 640, 480, a), 'the sheet does not cover the button that opened it');
U.expect(s.t >= a.b, 'a sheet from a button near the top opens below it');

// A button near the bottom: it opens above.
a = { l: 300, t: 640, r: 420, b: 680 }; s = A.spot(a, 400, 300, [], ['below', 'above', 'right', 'left'], box);
U.expect(s.t + 300 <= a.t && inside(s, 400, 300, box), 'a sheet from a button near the bottom opens above it');

// A part on a board: the panel goes to the side with the fewest other parts under it.
a = { l: 400, t: 300, r: 450, b: 350 };
const busyRight = [{ l: 470, t: 280, r: 520, b: 330 }, { l: 540, t: 280, r: 590, b: 330 }, { l: 470, t: 340, r: 520, b: 390 }];
s = A.spot(a, 300, 200, busyRight, ['right', 'left', 'below', 'above'], box);
U.expect(!covers(s, 300, 200, a), 'the part panel never covers the picked part');
U.expect(busyRight.every(r => !covers(s, 300, 200, r)), 'the part panel avoids the parts beside it when it can');

// A panel larger than the room left still comes back inside the window.
a = { l: 10, t: 10, r: 40, b: 40 }; s = A.spot(a, 1200, 690, [], ['below', 'above', 'right', 'left'], box);
U.expect(s.l >= 8 && s.t >= 8, 'a large panel is held inside the window');

// With no layout nothing changes: screens, a part panel and a sheet draw as before.
U.hash('#work');
U.expect(!/an-pop|an-from|an-float|an-grow|an-lift/.test(U.html()), 'no layout: Work has none of the layer\'s classes');
U.sane('work');

/* ---------- the layer itself, on a stand-in layout ----------
   One sheet in its backdrop and the button that opened it, each with a box, classes and inline styles. The window
   gets a size only here, after the boot, and the stand-ins are on the app's root only while the layer is called
   directly: no other hook of a draw ever sees them. */
const EXT = 'window.__an = { spot: anSpot, box: anBox, AN: AN, placeAll: anPlaceAll, press: anPress, WIN: AN_WIN };';
function classes() { const s = new Set(); return { add: c => { s.add(c); }, remove: c => { s.delete(c); }, contains: c => s.has(c) }; }
function scene(T) {
  const A = T.sandbox.__an, app = T.els.app, W = 400, H = 300;
  const back = { classList: classes(), getBoundingClientRect: () => ({ left: 0, top: 0, right: T.sandbox.innerWidth, bottom: T.sandbox.innerHeight, width: T.sandbox.innerWidth, height: T.sandbox.innerHeight }) };
  const btnBox = { left: 1050, top: 70, right: 1120, bottom: 100, width: 70, height: 30 };
  const btn = { classList: classes(), attributes: [{ name: 'data-act', value: 'open-it' }, { name: 'data-tip', value: 'x' }], getAttribute: k => (k === 'data-act' ? 'open-it' : null), getBoundingClientRect: () => btnBox };
  btn.closest = () => btn;
  const sheet = {
    style: {}, classList: classes(), parentNode: back, offsetWidth: W, offsetHeight: H, scrollHeight: H,
    getAttribute: k => (k === 'data-dismissible' ? 'x-close' : null), querySelector: q => (q === 'h2' ? { textContent: 'A sheet' } : null), contains: () => false,
    // Where the CSS puts it (the middle), or where its inline left and top put it.
    getBoundingClientRect() { const l = this.style.left ? parseFloat(this.style.left) : 440, t = this.style.top ? parseFloat(this.style.top) : 210; return { left: l, top: t, right: l + W, bottom: t + H, width: W, height: H }; }
  };
  const S = { A, back, btn, sheet, open: true, key: 'sheet|x-close|A sheet' };
  const all = q => (q === '.fit-sheet-back > .fit-sheet' ? (S.open ? [sheet] : []) : q === '[data-act]' ? [btn] : q === '.an-from' ? (btn.classList.contains('an-from') ? [btn] : []) : []);
  // The layer runs against the stand-ins, and the root is as the harness made it again before anything else draws.
  S.run = fresh => { app.querySelectorAll = all; app.querySelector = () => null; app.contains = el => el === btn; try { A.placeAll(fresh); } finally { delete app.querySelectorAll; delete app.querySelector; delete app.contains; } };
  S.press = ago => { A.AN.o = { key: [['data-act', 'open-it']], rect: null, at: Date.now() - ago }; };
  S.close = () => { S.open = false; S.run(true); S.open = true; Object.keys(sheet.style).forEach(k => { delete sheet.style[k]; }); sheet.classList.remove('an-grow'); back.classList.remove('an-pop'); btn.classList.remove('an-from'); sheet.__anPut = 0; };
  S.placed = () => /^\d+px$/.test(sheet.style.left || '') && /^\d+px$/.test(sheet.style.top || '');
  T.sandbox.innerWidth = 1280; T.sandbox.innerHeight = 720;
  return S;
}
{
  const T = boot({ ext: EXT }), S = scene(T), A = S.A, st = S.sheet.style;
  T.expect(A && typeof A.placeAll === 'function' && A.AN && A.WIN > 0, 'the layer is there');
  // A sheet that opens a moment after a press belongs to it.
  S.press(100); S.run(true);
  T.expect(S.placed() && S.back.classList.contains('an-pop'), 'a sheet opened by a press is placed, over the light dim: ' + st.left + ' ' + st.top);
  T.expect(parseFloat(st.top) >= 100 && parseFloat(st.left) >= 8 && parseFloat(st.left) + 400 <= 1280 - 8 && st.width === '400px', 'below the button that opened it, inside the window, at its own width: ' + st.left + ' ' + st.top + ' ' + st.width);
  T.expect(S.btn.classList.contains('an-from') && S.sheet.classList.contains('an-grow') && /px/.test(st.transformOrigin || ''), 'the button keeps its ring and the sheet grows from it');
  T.expect(A.AN.open[S.key] && A.AN.open[S.key].key && A.AN.open[S.key].key[0][1] === 'open-it', 'the sheet remembers what opened it');
  // A redraw while it stays open replays nothing.
  S.sheet.classList.remove('an-grow'); S.run(true);
  T.expect(S.placed() && !S.sheet.classList.contains('an-grow'), 'a redraw with the sheet still open places it and does not grow it again');
  // The window crosses to the phone layout with the sheet open: what the wide layout wrote is taken back.
  T.sandbox.innerWidth = 600; S.run(false);
  T.expect(!st.left && !st.top && !st.width && !st.transformOrigin, 'under 900px the inline place and width are cleared: ' + JSON.stringify(st));
  T.expect(!S.back.classList.contains('an-pop') && !S.btn.classList.contains('an-from') && !S.sheet.classList.contains('an-grow'), 'and so are the dim, the ring and the grow');
  T.sandbox.innerWidth = 1280; S.run(false);
  T.expect(S.placed() && S.back.classList.contains('an-pop') && !S.sheet.classList.contains('an-grow'), 'wide again: placed again, without a grow');
  // Closed: forgotten, so the next opening is new.
  S.close();
  T.expect(Object.keys(A.AN.open).length === 0, 'a sheet that closed is forgotten');
  // A press too long ago, or stamped after now (a clock set back), opened nothing: the sheet stays where its CSS puts it.
  [[A.WIN + 400, 'a press long before'], [-60000, 'a press stamped in the future']].forEach(c => {
    S.press(c[0]); S.run(true);
    T.expect(!S.placed() && !S.back.classList.contains('an-pop') && !S.sheet.classList.contains('an-grow') && !S.btn.classList.contains('an-from'), c[1] + ': the sheet is left alone: ' + JSON.stringify(st));
    T.expect(A.AN.open[S.key] && A.AN.open[S.key].key === null, c[1] + ': it has no origin');
    S.close();
  });
  S.press(A.WIN - 300); S.run(true);
  T.expect(S.placed(), 'a press just inside the moment still counts');
  S.close();
  // A press outside the app (the top bar of a host page) is not an origin.
  A.AN.o = null;
  T.els.app.contains = () => false; A.press(S.btn); delete T.els.app.contains;
  T.expect(A.AN.o === null, 'a press outside the app is not kept');
  T.els.app.contains = el => el === S.btn; A.press(S.btn); delete T.els.app.contains;
  T.expect(A.AN.o && A.AN.o.key.length === 1 && A.AN.o.key[0][0] === 'data-act' && Math.abs(Date.now() - A.AN.o.at) < 5000, 'a press in the app is kept by its data- attributes, without the tip');
  // No layout (every box empty): nothing is touched.
  const flat = S.sheet.getBoundingClientRect; S.sheet.getBoundingClientRect = () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 });
  S.press(100); S.run(true);
  T.expect(!S.placed() && Object.keys(A.AN.open).length === 0, 'a sheet with no box is not a panel');
  S.sheet.getBoundingClientRect = flat;
  T.hash('#work');
  T.sane('work, after the layer ran');
}
{
  // Motion: Less stops the grow; the place is still given.
  const T = boot({ ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { ui: { motion: 'less' } } }) } }), S = scene(T);
  S.press(100); S.run(true);
  T.expect(S.placed() && S.back.classList.contains('an-pop'), 'with Motion on Less the sheet is still placed beside its button');
  T.expect(!S.sheet.classList.contains('an-grow') && !S.sheet.style.transformOrigin, 'and does not grow');
  // A device asking for less motion: the same.
  const R = boot({ ext: EXT, globals: { matchMedia: () => ({ matches: true }) } }), Q = scene(R);
  Q.press(100); Q.run(true);
  R.expect(Q.placed() && !Q.sheet.classList.contains('an-grow'), 'a device asking for less motion gets the place and no grow');
}
U.done('anchor');
