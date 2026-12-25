/* Settings, Look: brightness (Auto, Light, Dark) and colours (Workshop, Blueprint, High contrast), src/ext/theme.js. */
'use strict';
const { boot } = require('./harness.js');

// A stand-in for <html>: only the attribute calls theme.js makes.
function fakeRoot(initial) {
  const a = Object.assign({}, initial || {});
  return { a, getAttribute: k => (k in a ? a[k] : null), setAttribute: (k, v) => { a[k] = String(v); }, removeAttribute: k => { delete a[k]; } };
}
function media(dark) { return () => ({ matches: dark, addEventListener() {} }); }

// A new player: Light and the plain colors, whatever the device says.
let A = boot({ hash: '#settings', globals: { matchMedia: media(false) } });
const r = fakeRoot(); A.sandbox.document.documentElement = r;
A.click('fit-tab', { view: 'settings', tab: 'look' }); A.sane('settings look');
const html = A.html();
A.expect(/data-act="th-bright" data-v="light" aria-pressed="true"/.test(html) && /data-act="th-palette" data-v="workshop" aria-pressed="true"/.test(html), 'Light and the plain colors are the defaults');
A.expect(/Auto follows your device/.test(html), 'Auto says what it follows');
A.click('th-bright', { v: 'dark' });
A.expect(A.saved().x.ui.bright === 'dark' && r.a['data-theme'] === 'dark' && r.a['data-kp-mode'] === 'dark', 'Dark is saved and set on the page');
A.click('th-bright', { v: 'light' });
A.expect(r.a['data-theme'] === 'light' && r.a['data-kp-mode'] === 'light', 'Light overrides the device');
A.click('th-bright', { v: 'auto' });
A.expect(!('data-theme' in r.a) && r.a['data-kp-mode'] === 'light' && A.saved().x.ui.bright === 'auto', 'Auto hands brightness back to the device');
A.click('th-palette', { v: 'contrast' });
A.expect(A.saved().x.ui.palette === 'contrast' && r.a['data-kp-palette'] === 'contrast' && /orange and blue/.test(A.html()), 'High contrast is saved, set and explained');
A.click('th-palette', { v: 'blueprint' });
A.expect(r.a['data-kp-palette'] === 'blueprint', 'Blueprint is set');
A.click('th-palette', { v: 'neon' }); A.click('th-bright', { v: 'dim' });
A.expect(A.saved().x.ui.palette === 'blueprint' && A.saved().x.ui.bright === 'auto', 'unknown choices change nothing');

// Another tab saves a different look: this page takes it on with the save, not only the pressed buttons.
A.handlers['w:storage']({ key: 'kaput.v1', newValue: JSON.stringify({ x: { ui: { bright: 'dark', palette: 'contrast' } } }) });
A.expect(r.a['data-theme'] === 'dark' && r.a['data-kp-mode'] === 'dark' && r.a['data-kp-palette'] === 'contrast', 'a look saved in another tab is put on the page');
A.expect(/data-act="th-bright" data-v="dark" aria-pressed="true"/.test(A.html()), 'and Settings shows the same choice');
A.handlers['w:storage']({ key: 'kaput.v1', newValue: JSON.stringify({ x: { ui: { bright: 'auto', palette: 'blueprint' } } }) });
A.expect(!('data-theme' in r.a) && r.a['data-kp-mode'] === 'light' && r.a['data-kp-palette'] === 'blueprint', 'and handed back the same way');

// Erasing progress keeps the look.
A.click('fit-tab', { view: 'settings', tab: 'over' }); A.click('set-erase'); A.click('set-erase');
A.expect(A.saved().x.ui.palette === 'blueprint', 'Start over keeps the colours');

// A dark device, and a page around the game that sets data-theme itself.
let B = boot({ hash: '#settings', globals: { matchMedia: media(true) }, store: { 'kaput.v1': JSON.stringify({ x: { ui: { bright: 'auto', palette: 7 } } }) } });
const h = fakeRoot({ 'data-theme': 'light' }); B.sandbox.document.documentElement = h;
B.click('fit-tab', { view: 'settings', tab: 'look' });
B.click('th-bright', { v: 'dark' });
B.expect(h.a['data-theme'] === 'dark' && h.a['data-kp-palette'] === 'workshop', 'a bad saved palette reads as Workshop; Dark overrides the host page');
B.click('th-bright', { v: 'auto' });
B.expect(h.a['data-theme'] === 'light' && h.a['data-kp-mode'] === 'light' && /Auto follows the page around the game\. Now light\./.test(B.html()) && !/Auto follows your device/.test(B.html()), 'Auto gives the host page its own setting back, over the dark device');

// Without a document root (the test harness, an odd embed) nothing breaks.
let C = boot({ hash: '#settings' });
C.click('fit-tab', { view: 'settings', tab: 'look' }); C.click('th-palette', { v: 'contrast' }); C.sane('no root');
C.expect(C.saved().x.ui.palette === 'contrast', 'the choice is saved even with no page root to set');
['home', 'service', 'settings'].forEach(s => { C.click('go', { to: s }); C.sane('look set: ' + s); });
C.done('theme');
