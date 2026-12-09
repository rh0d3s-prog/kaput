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
U.done('anchor');
