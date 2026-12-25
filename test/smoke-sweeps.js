/* What the 100 QA sweeps found (docs/sweeps-100.md), kept from coming back. No browser: the layout fixes are checked by
   their rules here and measured by tools/hands.js. Build first: node build.js */
'use strict';
const fs = require('fs'), path = require('path');
const EXT = 'window.__q = { pan: treePanFor, lost: wsLostWords, from: wsFromCode, SC: window.KaputSignalContent, KS: KS, KL: window.KaputLevels, WSK: window.KaputSheet };';
const T = require('./harness.js').boot({ ext: EXT }), Q = T.sandbox.__q;

// A whole machine's board pans sideways on a phone: the pan is kept, and moves only as far as the picked part needs.
T.expect(Q.pan(157, 343, 500) === 157, 'the pan is kept when nothing is picked');
T.expect(Q.pan(157, 343, 500, 300, 360) === 157, 'a part already on view moves nothing');
T.expect(Q.pan(0, 343, 500, 360, 420) === 85, 'a part off the right edge is brought in, 8px clear');
T.expect(Q.pan(157, 343, 500, 20, 80) === 12, 'a part off the left edge is brought in, 8px clear');
T.expect(Q.pan(157, 500, 500, 20, 80) === 0, 'a board that fits does not pan');
T.expect(Q.pan(900, 343, 500) === 157, 'never past the end');

// Every written board can be taken as a scenario text and read back (Grammar names held commas the reader refuses).
let n = 0;
Q.SC.jobs().forEach(j => {
  if (j.tree) return;
  const r = Q.WSK.read(Q.WSK.write(j.rig, {}).text); n++;
  T.expect(r && r.ok && r.rig && r.rig.parts.length === j.rig.parts.length, j.id + ': its text reads back');
});
T.expect(n > 300, 'that was every board (' + n + ')');

// What the text form cannot hold is said, in plain words.
T.expect(Q.lost([]) === '' && Q.lost(['shop', 'time']) === '', 'nothing to say when nothing a player would miss is left out');
T.expect(Q.lost(['free']) === 'what can be smelled, heard or felt' && Q.lost(['senses', 'free']) === 'what can be smelled, heard or felt', 'a free list alone is a job with senses, and is named once');
T.expect(Q.lost(['senses', 'boxes inside the box Logic board']) === 'what can be smelled, heard or felt and units inside units', 'smells and nested units are named');
const water = Q.SC.jobs().find(j => j.id === 'ph-water');
T.expect(/smelled/.test(Q.from(Q.KS.encode2(water.rig)).lost), 'a pasted job with smells says they were left out');

// A message has nothing to press and must not take a tap meant for the tabs, Leave or Next.
const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'z-new.css'), 'utf8') + fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'z-readable.css'), 'utf8');
T.expect(/\.toast \{ pointer-events: none; \}/.test(css), 'a toast lets taps through');
T.expect(/\.tree-board:not\(\.sig-up\) \{ flex: none; \}/.test(css), 'a short phone does not squash a whole machine');
T.expect(!/\.wrap\.screen-you \{[^}]*padding-bottom: 0/.test(css), 'You keeps its room above the tab bar');

// A screen reader is told where it is: every screen has a main heading.
const H = require('./harness.js').boot({ ext: 'window.__s = Object.keys(SCREENS);', opening: true });
H.sandbox.__s.filter(k => !/play$|^project$/.test(k)).forEach(k => { H.click('go', { to: k }); H.expect(/<h1|role="heading" aria-level="1"/.test(H.html()), k + ': has a main heading'); });
T.done('sweeps');
