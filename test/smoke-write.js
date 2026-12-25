/* Write a scenario (src/ext/svc-write.js, #write): the three steps each draw; the template, the example and the AI
   prompt are offered; a pasted scenario is checked and its mistakes are said in plain words with the line; a fair one
   plays (one board and a whole machine), leaves back to the screen, saves and reopens; a file is read on the device;
   hostile text is never drawn as markup; damaged saved data does no harm; Build from blocks is gone. Build first. */
'use strict';
const H = require('./harness.js'), K = require('../src/sheet.js');
const ext = 'window.__ws = { read: wsReadFile, state: wsState, saved: wsSaved, kinds: SIG_KINDS, screens: SCREENS, pv: wbPreview };';
function FakeReader() { this.result = null; }
FakeReader.prototype.readAsText = function (f) { this.result = f.__text; if (f.__fail) { if (this.onerror) this.onerror(); } else if (this.onload) this.onload(); };
const tab = (T, t) => T.click('fit-tab', { view: 'write', tab: t });
const toastText = T => (T.els.toast && T.els.toast.textContent) || '';
const outside = T => T.handlers.click({ target: { closest: () => null } });
const escape = T => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });

let T = H.boot({ hash: 'make', ext, globals: { FileReader: FakeReader } });
T.expect(/data-to="write"[^>]*>\s*<span class="row-title">Build a scenario</.test(T.html()) && !/data-to="blockmaker"/.test(T.html()), 'Make offers Build a scenario, and no longer Build from blocks');
T.expect((T.html().match(/class="row"/g) || []).length <= 6, 'Make holds at most six cards');
T.expect(typeof T.sandbox.__ws.screens.write === 'function' && T.sandbox.__ws.screens.blockmaker === undefined, 'the #write screen exists and #blockmaker does not');

/* ---------- step 1: start ---------- */
T.hash('#write');
let h = T.html();
T.expect(/screen-write/.test(T.els.app.className) && /<h1>Build a scenario<\/h1>/.test(h), 'the screen opens');
T.expect(/data-act="ws-scratch">(<i[^>]*>[^<]*<\/i>)?<b>Empty board</.test(h) && /<button class="btn ws-way" data-act="ws-file-pick">(<i[^>]*>[^<]*<\/i>)?<b>Open a file</.test(h) && /data-act="ws-sheet" data-k="import">(<i[^>]*>[^<]*<\/i>)?<b>Paste it</.test(h) &&
  /data-act="ws-try" data-k="template">(<i[^>]*>[^<]*<\/i>)?<b>A finished job</.test(h) && /data-act="ws-sheet" data-k="shops">(<i[^>]*>[^<]*<\/i>)?<b>Every shop</.test(h) && /data-act="ws-copy" data-k="prompt">(<i[^>]*>[^<]*<\/i>)?<b>Have an AI write it</.test(h),
  'the start offers six ways in: an empty board, a finished example, every shop\'s template, a file, pasted text or a code, an AI prompt');
T.expect(/data-act="ws-copy" data-k="template">Copy the template</.test(h) && /data-k="example">Copy the machine example</.test(h) && (h.match(/id="ws-file"/g) || []).length === 1, 'the template and the example can still be copied, and there is one file input');
T.expect(!/<details/.test(h) && !/class="fit-topic"/.test(h), 'nothing expands in place');
T.sane('write start');
// The format opens as a popup, one topic a page, and closes three ways.
for (const close of [U => U.click('ws-sheet-close'), outside, escape]) {
  T.click('ws-sheet', { k: 'format' });
  T.expect(/data-dismissible="ws-sheet-close"/.test(T.html()) && /class="ws-dl"/.test(T.html()) && />1 of \d+</.test(T.html()), 'the format opens as a popup on its first page');
  T.sane('format page');
  close(T);
  T.expect(!/data-dismissible=/.test(T.html()), 'and closes');
}
T.click('ws-sheet', { k: 'format' });
let pages = 1;
while (/data-act="ws-fpage" data-d="1">/.test(T.html()) && pages < 40) { T.click('ws-fpage', { d: 1 }); pages++; T.sane('format page ' + pages); }
T.expect(pages >= 7 && new RegExp('>' + pages + ' of ' + pages + '<').test(T.html()), 'it pages to the end (' + pages + ' pages)');
T.click('ws-sheet-close');

/* ---------- from scratch: the helpers write the lines ---------- */
T.click('ws-scratch');
T.expect(/^KAPUT SCENARIO\ntitle: \n/.test(T.sandbox.__ws.state().text) && /data-act="ws-sheet" data-k="part">Add a part</.test(T.html()), 'Start from scratch opens an empty scenario on the text step, with the helpers');
T.click('ws-sheet', { k: 'fault' });
T.expect(/Add some parts first/.test(T.html()), 'the fault helper asks for parts first');
T.click('ws-sheet-close');
T.click('ws-sheet', { k: 'about' });
T.sane('title and story sheet');
T.input('ws-f-title', 'Well pump <b>dead</b>'); T.change('ws-f-shop', { value: 'Home plumbing' }); T.input('ws-f-story', 'No water at any tap.\nThe gauge reads zero.');
escape(T);
T.expect(!/Well pump/.test(T.sandbox.__ws.state().text), 'closing the sheet writes nothing');
T.click('ws-sheet', { k: 'about' });
T.input('ws-f-title', 'Well pump is dead'); T.change('ws-f-shop', { value: 'Home plumbing' }); T.input('ws-f-story', 'No water at any tap.\nThe gauge reads zero.');
T.click('ws-about-set');
T.expect(/\ntitle: Well pump is dead\nshop: Home plumbing\nstory: No water at any tap\. The gauge reads zero\.\n/.test(T.sandbox.__ws.state().text), 'Title and story writes its three lines');
T.click('ws-sheet', { k: 'part' });
T.sane('add a part sheet');
const addPart = (n, k, a, b) => { T.input('ws-f-name', n); T.change('ws-f-kind', { value: k }); if (a !== undefined) T.change('ws-f-a', { value: a }); T.change('ws-f-b', { value: b || '' }); T.click('ws-part-add'); };
addPart('Breaker', 'fuse', '');
T.expect(/Begin with where it starts/.test(toastText(T)) && !/Breaker/.test(T.sandbox.__ws.state().text), 'a part with no feed is refused until there is a supply');
addPart('Panel', 'power source');
addPart('Panel', 'wire', 'Panel');
T.expect(/already a part called Panel/.test(toastText(T)), 'a name used twice is refused');
addPart('Bad, name', 'wire', 'Panel');
T.expect(/may not hold/.test(toastText(T)), 'and a name the format cannot hold');
addPart('Breaker', 'fuse', 'Panel'); addPart('Panel lamp', 'light', 'Panel'); addPart('Pressure sw', 'switch (on)', 'Breaker'); addPart('Feed wire', 'wire', 'Pressure sw');
addPart('Pump motor', 'motor', 'Feed wire'); addPart('Run lamp', 'light', 'Pressure sw');
T.expect(/data-dismissible="ws-sheet-close"/.test(T.html()) && /7 parts so far/.test(T.html()), 'the sheet stays open and counts the parts');
// Take out: an undo for the last part. A part that feeds another one stays.
T.expect(/data-act="ws-part-drop"[^>]*>Take out Run lamp</.test(T.html()), 'the sheet offers to take the last part out, by name');
addPart('Oops <b>', 'light', 'Run lamp');
T.expect(/Take out Oops &lt;b&gt;</.test(T.html()) && !/Take out Oops <b>/.test(T.html()), 'a name with markup is shown as text');
T.click('ws-part-drop');
T.expect(/Took out Oops/.test(toastText(T)) && !/Oops/.test(T.sandbox.__ws.state().text) && /7 parts so far/.test(T.html()) && /Take out Run lamp</.test(T.html()), 'Take out removes the last part line and leaves the rest');
{
  const st = T.sandbox.__ws.state(), before = st.text;
  st.text = before.replace('  Run lamp = light, fed by Pressure sw', '  Run lamp = light, fed by Pressure sw\n  Tail = wire, fed by Run lamp').replace('fault: ', 'fault: Tail, broken');
  T.click('ws-part-drop');
  T.expect(!/\n  Tail =/.test(st.text) && /\nfault: \n/.test(st.text) && /Run lamp = light/.test(st.text), 'taking out the part the fault names clears the fault line');
  st.text = before.replace('  Pump motor = motor, fed by Feed wire', '  Pump motor = motor, fed by Feed wire, Run lamp');
  const held = st.text;
  T.click('ws-part-drop');
  T.expect(st.text === held && /Run lamp feeds another part/.test(toastText(T)), 'a part that still feeds another one is not taken out, and the toast says why');
  // A machine: only the main list's last part is offered, never a part inside a unit's board, and a part a unit
  // takes in stays.
  st.text = K.EXAMPLE; T.click('ws-sheet', { k: 'part' });
  const offered = (/data-act="ws-part-drop"[^>]*>Take out ([^<]+)</.exec(T.html()) || [])[1];
  const main = K.EXAMPLE.split(/\nboard /)[0];
  T.expect(!!offered && main.includes('\n  ' + offered) && !K.EXAMPLE.split(/\nboard /).slice(1).join('').includes('\n  ' + offered + ' '), 'a machine offers the last part of its main list (' + offered + ')');
  st.text = before; T.click('ws-sheet', { k: 'part' });
}T.click('ws-sheet-close');
T.expect(/\nparts:\n  Panel = power source\n  Breaker = fuse, fed by Panel\n[\s\S]*  Run lamp = light, fed by Pressure sw\n\nfault: \n/.test(T.sandbox.__ws.state().text), 'the parts are written in order under parts:');
T.click('ws-sheet', { k: 'fault' });
T.sane('set the fault sheet');
T.change('ws-f-fp', { value: 'Feed wire' }); T.change('ws-f-fm', { value: 'broken' });
T.click('ws-fault-set');
T.expect(/\nfault: Feed wire, broken\n/.test(T.sandbox.__ws.state().text), 'Set the fault writes the fault line');
T.click('ws-check');
T.expect(/Well pump is dead is a fair job\./.test(T.html()) && /One board, 7 parts/.test(T.html()), 'and the scenario made from scratch is a fair job');
// Another way in never replaces the text without asking.
tab(T, 'start');
const mine = T.sandbox.__ws.state().text;
T.click('ws-try', { k: 'template' });
T.expect(/Replace your text\?/.test(T.html()) && T.sandbox.__ws.state().text === mine, 'an example asks before replacing the text');
T.sane('replace sheet');
escape(T);
T.expect(T.sandbox.__ws.state().text === mine && !/data-dismissible=/.test(T.html()), 'closing keeps the text');
T.click('ws-try', { k: 'template' }); T.click('ws-replace-yes');
T.expect(T.sandbox.__ws.state().text === K.TEMPLATE, 'Replace it puts the example in');
tab(T, 'text'); T.click('ws-clear'); tab(T, 'start');

/* ---------- step 2 and 3: the template, checked and played ---------- */
T.click('ws-try', { k: 'template' });
T.expect(/class="wb-next"/.test(T.html()) && /data-act="wb-sel"/.test(T.html()) && !/<textarea id="ws-text"/.test(T.html()), 'an example opens on the board view, drawn');
T.click('wb-view', { v: 'text' });
T.expect(T.sandbox.__ws.state().text === K.TEMPLATE && /id="wb-live"/.test(T.html()) && /<textarea id="ws-text"[^>]*>KAPUT SCENARIO/.test(T.html()), 'Try the template puts it in the text box');
T.expect(/It is not sent anywhere/.test(T.html()) && /<input id="ws-file" class="sr-only" type="file"/.test(T.html()) && /<button class="btn ws-filebtn" data-act="ws-file-pick">Open a file</.test(T.html()) && !/<label[^>]*for="ws-file"/.test(T.html()), 'the text step says a file stays on the device, and has Open a file');
T.sane('write text');
T.click('ws-check');
h = T.html();
T.expect(/Garage fridge runs warm is a fair job\./.test(h) && /<dt>Par<\/dt><dd>\d+ tests?<\/dd>/.test(h) && /One board, 9 parts/.test(h) && /<dt>Fair bill<\/dt>/.test(h), 'the check says it is fair, with par, bill and size');
T.expect(/data-act="ws-play">Play it</.test(h) && /data-act="ws-save"/.test(h) && /data-act="ws-code"/.test(h) && /data-act="ws-json"/.test(h), 'and offers Play, Save, Copy its code and Copy as JSON');
T.sane('write check, fair');
T.click('ws-play');
T.expect(/screen-sigplay/.test(T.els.app.className) && /Your scenario/.test(T.html()) && /Garage fridge runs warm/.test(T.html()), 'Play it opens the job on the bench, labelled Your scenario');
T.expect(/class="sig-part/.test(T.html()) && T.sandbox.__ws.kinds.sheet.leave === 'write', 'with its board, and Leave goes back to the screen');
T.sane('scenario on the bench');
T.click('sig-leave');
if (/sig-leave-yes|data-act="sig-quit"/.test(T.html())) T.click(/data-act="(sig-leave-yes|sig-quit)"/.exec(T.html())[1]);
T.hash('#write');
T.expect(T.sandbox.__ws.state().text === K.TEMPLATE, 'the text is still there after playing');

/* ---------- saving ---------- */
tab(T, 'check');
T.click('ws-save');
T.expect(/Saved here as "Garage fridge runs warm"/.test(toastText(T)) && T.sandbox.__ws.saved().length === 1, 'Save it here keeps the text');
T.click('ws-save');
T.expect(T.sandbox.__ws.saved().length === 1, 'saving the same title again replaces it');
tab(T, 'start');
T.expect(/data-act="ws-open" data-i="0">Garage fridge runs warm</.test(T.html()), 'it is listed under Your scenarios');
tab(T, 'text'); T.click('ws-clear');
T.expect(T.sandbox.__ws.state().text === '', 'Clear empties the box');
tab(T, 'start'); T.click('ws-open', { i: 0 });
T.expect(T.sandbox.__ws.state().text === K.TEMPLATE, 'and opening it brings the text back');

/* ---------- mistakes, in plain words ---------- */
T.input('ws-text', K.TEMPLATE.replace('= breaker', '= flux capacitor').replace('fed by Breaker 3', 'fed by Breaker 9'));
T.click('ws-check');
h = T.html();
T.expect(/Not readable yet\./.test(h) && /class="ws-line">Line 12<\/span> I do not know the kind &quot;flux capacitor&quot;/.test(h), 'an unknown kind is named with its line');
T.expect(/data-act="fit-tab" data-view="write" data-tab="text">Fix the text</.test(h) && !/data-act="ws-play"/.test(h), 'with a way back to the text, and nothing to play');
T.sane('write check, mistakes');
T.input('ws-text', K.TEMPLATE.replace(/  Shop light[^\n]*\n/, '').replace(/  Fridge light[^\n]*\n/, '').replace('= motor, fed by Cold control', '= wire, fed by Cold control'));
T.click('ws-check');
T.expect(/It reads, but it is not a fair job yet\./.test(T.html()), 'a scenario that reads but is unfair says so, in the checker\'s words');
tab(T, 'check');
T.input('ws-text', '');
tab(T, 'check');
T.expect(/Nothing to check yet/.test(T.html()), 'with no text there is nothing to check');

/* ---------- the board view: the same text, edited by tapping ---------- */
{
  const st = () => T.sandbox.__ws.state(), idx = n => T.sandbox.__ws.pv(st()).rig.parts.findIndex(p => p.n === n);
  T.input('ws-text', K.TEMPLATE);
  T.click('wb-view', { v: 'board' });
  h = T.html();
  T.expect(/data-act="wb-view" data-v="board" aria-pressed="true"/.test(h) && /class="bm-board wb-board/.test(h) && /A fair job, par \d+\./.test(h), 'the board view draws the text and says it is a fair job');
  T.sane('board view');
  for (const close of [U => U.click('wb-unpick'), outside, escape]) {
    T.click('wb-sel', { s: 'p' + idx('Cold control') });
    T.expect(/data-dismissible="wb-unpick"/.test(T.html()) && /data-act="wb-fault"/.test(T.html()) && /data-act="wb-switch">Start it off</.test(T.html()), 'tapping a part opens its sheet: ways to fail, and where a switch starts');
    T.sane('part sheet');
    const before = st().text; close(T);
    T.expect(!/data-dismissible=/.test(T.html()) && st().text === before, 'and it closes without writing anything');
  }
  T.click('wb-sel', { s: 'p' + idx('Cold control') });
  const fair = /data-act="wb-fault" data-m="(\d+)" aria-pressed/.exec(T.html());
  T.expect(!!fair, 'some way of failing is fair');
  T.click('wb-fault', { m: fair[1] });
  T.expect(/\nfault: Cold control, [a-z ]+\n/.test(st().text) && !/data-dismissible=/.test(T.html()) && /is the fault now/.test(toastText(T)), 'choosing it writes the fault line and closes the sheet');
  const unfair = (() => { T.click('wb-sel', { s: 'p' + idx('Cold control') }); return /data-act="wb-fault" data-m="(\d+)" aria-disabled="true"/.exec(T.html()); })();
  if (unfair) { const t0 = st().text; T.click('wb-fault', { m: unfair[1] }); T.expect(st().text === t0 && /not be a fair job/.test(toastText(T)), 'a way that is not fair is refused, with the reason'); }
  T.input('wb-label', 'Thermostat'); T.click('wb-rename');
  T.expect(/\n  Thermostat\s*= switch \(on\), fed by Ext cord/.test(st().text) && /fed by Thermostat\b/.test(st().text) && /\nfault: Thermostat, /.test(st().text) && /\nstory: The fridge/.test(st().text), 'Rename changes the part, what it feeds and the fault line, and leaves the story');
  T.input('wb-label', 'Ext cord'); T.click('wb-rename');
  T.expect(/already a part called Ext cord/.test(toastText(T)), 'a name already used is refused');
  T.click('wb-switch');
  T.expect(/\n  Thermostat\s*= switch \(off\)/.test(st().text), 'Start it off writes (off) on its line');
  T.click('wb-unpick');
  T.click('wb-sel', { s: 'p' + idx('Ext cord') }); T.click('wb-drop');
  T.expect(/Ext cord feeds another part/.test(toastText(T)) && /\n  Ext cord/.test(st().text), 'a part that feeds another is not taken out');
  T.click('wb-unpick');
  T.click('wb-sel', { s: 'p' + idx('Shop light') }); T.click('wb-drop');
  T.expect(!/Shop light =/.test(st().text) && /Took out Shop light/.test(toastText(T)), 'a part at the end is taken out');
  T.click('wb-sel', { s: 'p' + idx('Panel') }); T.click('wb-after');
  T.expect(/data-dismissible="ws-sheet-close"/.test(T.html()) && /<option value="Panel" selected>/.test(T.html()), 'Add a part after it opens Add a part, fed by that part');
  T.click('ws-sheet-close');
  const show = t => { T.input('ws-text', t); T.click('wb-view', { v: 'board' }); };
  // From nothing: the next step is always said.
  show('KAPUT SCENARIO\nparts:\n');
  T.expect(/Start with where it comes from/.test(T.html()) && /Your board is empty/.test(T.html()), 'an empty board says where to start');
  T.click('ws-sheet', { k: 'part' });
  T.expect(/<option value="power source" selected>/.test(T.html()), 'and the first part offered is a supply');
  T.click('ws-sheet-close');
  show('KAPUT SCENARIO\nparts:\n  Panel = power source\n  Wire = wire, fed by Panel\n  Lamp = light, fed by Wire\n');
  T.expect(/Tap the part you want to be the fault/.test(T.html()), 'with parts and a light, it asks for the fault');
  show('KAPUT SCENARIO\nparts:\n  <b>X</b> = power source\n  Lamp = light, fed by <b>X</b>\n  Lamp2 = flux, fed by Lamp\n');
  T.expect(!/<b>X<\/b>/.test(T.html()) && /One line needs fixing/.test(T.html()), 'a line the builder refuses is named, and markup stays text');
  T.sane('board view, refused');
  show(K.EXAMPLE);
  T.expect(/A whole machine of 2 boards/.test(T.html()), 'a whole machine is edited as text, and the board view says so');
  show(K.toJSON(K.parse(K.TEMPLATE).doc));
  T.expect(/This scenario is JSON/.test(T.html()) && !/data-act="ws-sheet" data-k="part"/.test(T.html()), 'and so is JSON');
  T.click('wb-view', { v: 'text' });
}

/* ---------- a whole machine ---------- */
T.input('ws-text', K.EXAMPLE);
T.click('ws-check');
T.expect(/Pump will not run is a fair job\./.test(T.html()) && /A whole machine: 2 boards/.test(T.html()) && /data-act="ply-share"/.test(T.html()), 'the example is a whole machine of two boards, and it can be shared too');
T.sane('write check, machine');
T.click('ws-play');
T.expect(/screen-treeplay/.test(T.els.app.className) && /Pump unit/.test(T.html()), 'and it plays on the level screen');
T.sane('machine on the level screen');
T.hash('#write');

/* ---------- JSON, and a file ---------- */
T.input('ws-text', K.toJSON(K.parse(K.TEMPLATE).doc));
T.click('ws-check');
T.expect(/Garage fridge runs warm is a fair job\./.test(T.html()), 'the same scenario as JSON is read too');
T.sandbox.__ws.read({ name: 'pump.txt', size: K.EXAMPLE.length, __text: K.EXAMPLE });
T.expect(/Replace your text\?/.test(T.html()), 'a file asks before replacing the text');
T.click('ws-replace-yes');
T.expect(T.sandbox.__ws.state().text === K.EXAMPLE && /Opened pump\.txt\. Now check it\./.test(toastText(T)), 'a file is read into the text box');
T.sandbox.__ws.read({ name: 'huge.txt', size: 9e6, __text: 'x' });
T.expect(/too big to be a scenario/.test(toastText(T)) && T.sandbox.__ws.state().text === K.EXAMPLE, 'a huge file is refused and changes nothing');
T.sandbox.__ws.read({ name: 'bad.txt', size: 10, __text: '', __fail: true });
T.expect(/could not be read/.test(toastText(T)), 'a file that cannot be read says so');

/* ---------- hostile text ---------- */
const evil = 'KAPUT SCENARIO\ntitle: <img src=x onerror=alert(1)>\nstory: <script>alert(2)</script>\nparts:\n  <b>X</b> = power source\n  Lamp = light, fed by <b>X</b>\nfault: <i>Y</i>, <u>broken</u>\n';
T.input('ws-text', evil);
T.click('ws-check');
h = T.html();
T.expect(!/<img src=x|<script>alert|<i>Y<\/i>|<u>broken/.test(h) && /&lt;i&gt;Y&lt;\/i&gt;/.test(h), 'markup in a scenario is shown as text, never run');
T.sane('write check, hostile');
tab(T, 'text');
T.expect(!/<img src=x/.test(T.html()) && /&lt;img src=x/.test(T.html()), 'in the text box too');

/* ---------- damaged saved data ---------- */
for (const bad of [{ sheets: 'x' }, { sheets: { list: 'no' } }, { sheets: { list: [null, 5, { text: 7 }, { title: { a: 1 }, text: K.TEMPLATE }, { title: '<b>t</b>', text: 'y'.repeat(70000) }] } }, { sheets: { v: 9, list: [{ title: '<b>bold</b>', text: K.TEMPLATE }] } }]) {
  const U = H.boot({ hash: 'write', ext, store: { 'kaput.v1': JSON.stringify({ x: bad }) } });
  U.expect(/<h1>Build a scenario<\/h1>/.test(U.html()) && !/<b>bold<\/b>|<b>t<\/b>/.test(U.html()), 'damaged saved scenarios do no harm: ' + JSON.stringify(bad).slice(0, 50));
  U.sane('write, damaged save');
}
T.done('write');
