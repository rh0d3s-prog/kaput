/* Three ways into Build (src/ext/svc-write.js, src/starters.js): from scratch, from a template for each shop, or a
   design brought in (text, JSON, a job code, or an AI's answer with its code fences). The Build section offers the
   template and the import straight away; every shop has a template; the sheets close three ways and change nothing;
   a template opens on the board asking for a fault; a code opens with its fault; bad input says why and changes
   nothing; a draft is never replaced without asking. Build first. */
'use strict';
const H = require('./harness.js'), K = require('../src/sheet.js'), KS = require('../src/signal.js'), ST = require('../src/starters.js');
const ext = 'window.__ws = { state: wsState, shops: SHELL_SHOPS };';
const toastText = T => (T.els.toast && T.els.toast.textContent) || '';
const outside = T => T.handlers.click({ target: { closest: () => null } });
const escape = T => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const store = shop => ({ 'kaput.v1': JSON.stringify({ sound: false, x: shop ? { shop: { id: shop } } : {} }) });

/* ---------- the Build section ---------- */
let T = H.boot({ hash: 'make', ext, store: store('') });
let h = T.html();
T.expect(/data-to="write"[^>]*>\s*<span class="row-title">Build a scenario</.test(h), 'Community offers Build a scenario');
T.click('go', { to: 'write' }); h = T.html();
T.expect(/data-act="ws-scratch"/.test(h) && /data-act="ws-sheet" data-k="shops"/.test(h) && /Bring one in/.test(h), 'its first step offers scratch, a template and bringing one in');
T.expect((h.match(/class="row"/g) || []).length <= 6, 'Build holds at most six cards');
T.sane('build section');
const ids = T.sandbox.__ws.shops.map(p => p.id);
T.expect(ids.every(id => ST.get(id)) && ST.ids().every(id => ids.indexOf(id) >= 0), 'every shop has a template, and every template is a shop (' + ids.length + ')');

/* ---------- the template sheet ---------- */
T.click('ws-go', { k: 'shops' });
h = T.html();
T.expect(/screen-write/.test(T.els.app.className) && /data-dismissible="ws-sheet-close"/.test(h) && /Start from a template/.test(h), 'Start from a template opens Build a scenario with the shop sheet');
T.expect(ids.every(id => new RegExp('data-act="ws-starter" data-shop="' + id + '"').test(h)) && /data-k="template">A fridge/.test(h) && /data-k="example">A pump/.test(h), 'it shows every shop and the two finished examples');
T.sane('template sheet');
for (const close of [U => U.click('ws-sheet-close'), outside, escape]) {
  T.click('ws-sheet', { k: 'shops' });
  T.expect(/data-act="ws-starter"/.test(T.html()), 'the sheet opens');
  close(T);
  T.expect(!/data-dismissible=/.test(T.html()) && T.sandbox.__ws.state().text === '', 'and closes, changing nothing');
}
T.click('ws-sheet', { k: 'shops' });
T.click('ws-starter', { shop: 'plumbing' });
let st = T.sandbox.__ws.state();
T.expect(st.text === ST.get('plumbing').text && st.view === 'board' && /Now break something/.test(T.html()) && /Home plumbing: A house supply\./.test(toastText(T)), 'a template opens on the board and asks for a fault');
T.sane('template on the board');
T.click('ws-starter', { shop: '__proto__' }); T.click('ws-starter', { shop: 'nope' });
T.expect(T.sandbox.__ws.state().text === ST.get('plumbing').text, 'an unknown shop changes nothing');
T.click('fit-tab', { view: 'write', tab: 'start' });
T.click('ws-sheet', { k: 'shops' });
T.click('ws-starter', { shop: 'auto' });
T.expect(/Replace your text\?/.test(T.html()), 'another template asks before replacing the draft');
T.click('ws-sheet-close');
T.expect(T.sandbox.__ws.state().text === ST.get('plumbing').text, 'and Keep mine keeps it');
// Left open and walked away from by Back: the question is closed, not open again on the next visit, and nothing is replaced.
T.click('ws-sheet', { k: 'shops' });
T.click('ws-starter', { shop: 'auto' });
T.expect(/Replace your text\?/.test(T.html()), 'the question is open again');
T.hash('make'); T.hash('write');
st = T.sandbox.__ws.state();
T.expect(!/data-dismissible=/.test(T.html()) && !st.sheet && !st.pending && st.text === ST.get('plumbing').text, 'left by Back, Replace your text? is closed on the next visit and the draft is kept');

/* ---------- the player's own shop leads ---------- */
const M = H.boot({ hash: 'write', ext, store: store('electrical') });
T.expect(/data-act="ws-starter" data-shop="electrical">(<i[^>]*>[^<]*<\/i>)?<b>Home electrical</.test(M.html()) && !/<b>A finished job</.test(M.html()), 'with a shop picked, its template is a tile of its own');
M.sane('start with a shop');

/* ---------- bringing one in ---------- */
const I = H.boot({ hash: 'make', ext, store: store('') });
I.click('ws-go', { k: 'import' });
I.expect(/id="ws-imp"/.test(I.html()) && /data-act="ws-file-pick">Open a file instead</.test(I.html()), 'Bring one in opens a box to paste into, and a file button');
I.sane('import sheet');
for (const close of [U => U.click('ws-sheet-close'), outside, escape]) {
  I.click('ws-sheet', { k: 'import' }); I.input('ws-imp', K.TEMPLATE); close(I);
  I.expect(!/data-dismissible=/.test(I.html()) && I.sandbox.__ws.state().text === '', 'the import sheet closes three ways and changes nothing');
}
I.click('ws-sheet', { k: 'import' }); I.input('ws-imp', '   '); I.click('ws-imp-go');
I.expect(/Paste a scenario or a job code first/.test(toastText(I)) && I.sandbox.__ws.state().text === '', 'nothing pasted says so');
I.input('ws-imp', 'KSG1.@@@notacode'); I.click('ws-imp-go');
I.expect(I.sandbox.__ws.state().text.indexOf('KSG1') >= 0, 'something that is not a code is taken as text');
I.click('ws-clear');
I.click('fit-tab', { view: 'write', tab: 'start' });
I.click('ws-sheet', { k: 'import' }); I.input('ws-imp', 'KSG1.AAAA'); I.click('ws-imp-go');
I.expect(/damaged/.test(toastText(I)) && I.sandbox.__ws.state().text === '', 'a damaged code says so and changes nothing');
// A job code becomes its scenario, fault and all.
const code = KS.encode2(K.read(K.TEMPLATE).rig);
I.input('ws-imp', '  ' + code.slice(0, 20) + '\n' + code.slice(20) + '  '); I.click('ws-imp-go');
st = I.sandbox.__ws.state();
let r = K.read(st.text);
I.expect(r.ok && r.rig.parts.length === K.read(K.TEMPLATE).rig.parts.length && /^fault: Ext cord, bad connection$/m.test(st.text) && /Opened the job code/.test(toastText(I)), 'a job code (even split over lines) opens as a fair scenario with its fault');
I.sane('imported code');
// An AI's answer as it comes: words, a fenced block, words after.
I.click('fit-tab', { view: 'write', tab: 'start' });
I.click('ws-sheet', { k: 'import' });
const ai = 'Here is your scenario:\n\n```text\n' + ST.get('garden').text.replace('system:', 'story: The lawn is dry but the tomatoes are fine. I think the timer died. It has been a hot week and the neighbours lawn is green. Also the hose works, I checked it this morning before work, and it ran strong for ten minutes.\nsystem:') + 'fault: Zone valve 2, broken\n```\n\nPaste it into Kaput and enjoy!';
I.input('ws-imp', ai); I.click('ws-imp-go');
I.expect(/Replace your text\?/.test(I.html()), 'an import asks before replacing a draft');
I.click('ws-sheet-close');
I.expect(I.sandbox.__ws.state().imp === ai, 'Keep mine keeps the pasted text for another try');
I.click('ws-sheet', { k: 'import' }); I.click('ws-imp-go'); I.click('ws-replace-yes');
r = K.read(I.sandbox.__ws.state().text);
I.expect(r.ok && r.doc.story.length <= 200 && /^The lawn is dry/.test(r.doc.story) && /^Also the hose works/.test(r.meta && r.meta.scene || r.doc.scene || ''), 'an AI answer with chat and fences around it reads, and a long story moves its last sentences to the scene');
I.expect(I.sandbox.__ws.state().imp === '', 'and the pasted text is cleared');
// A scenario that does not load yet: its fixes can be copied for the AI that wrote it.
I.click('wb-view', { v: 'text' });
I.input('ws-text', ST.get('garden').text.replace('parts:', 'parts:\n  Mower = motor, fed by Lawn') + 'fault: Timer, broken\n');
I.click('ws-check');
I.expect(/data-act="ws-ai-fix"/.test(I.html()), 'a scenario that does not load offers its fixes for the AI');
I.click('ws-ai-fix');
const fix = I.sandbox.document.getElementById('copybox-text').value;
I.expect(/^Kaput could not use the scenario yet/.test(fix) && /- Line \d+: Mower is fed by Lawn/.test(fix), 'and they are shown to copy, with their lines');
I.sane('fixes for the AI');
escape(I);
I.click('ws-clear');
// Hostile text stays text.
I.click('fit-tab', { view: 'write', tab: 'start' });
I.click('ws-sheet', { k: 'import' }); I.input('ws-imp', '<img src=x onerror=alert(1)>'); escape(I); I.click('ws-sheet', { k: 'import' });
I.expect(!/<img src=x/.test(I.html()) && /&lt;img src=x/.test(I.html()), 'pasted markup is drawn as text');
I.click('ws-go', { k: '__proto__' }); I.click('ws-sheet', { k: 'constructor' });
I.sane('after junk acts');
T.done('smoke-starters');
M.done('smoke-starters (own shop)');
I.done('smoke-starters (import)');
