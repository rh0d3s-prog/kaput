/* v94: the parts row of Build a scenario (src/ext/svc-wsboard.js). A tap puts a part on the board, named and fed by
   the marked part; what the customer sees ends a line; Undo takes edits back; Build from here moves the mark; Try it
   opens the job and Leave comes back; the scenario being built is kept across a reload. Build first. */
'use strict';
const H = require('./harness.js');
const ext = 'window.__ws = { state: wsState };';
const toastText = T => (T.els.toast && T.els.toast.textContent) || '';
const put = (T, k) => T.click('wb-put', { k });
const lines = T => T.sandbox.__ws.state().text;

let T = H.boot({ hash: 'write', ext });
const st = () => T.sandbox.__ws.state();
T.click('ws-scratch');
let h = T.html();
T.expect((h.match(/data-act="wb-put"/g) || []).length === 13 && /data-act="wb-undo" disabled/.test(h), 'an empty board shows thirteen parts to tap, and Undo with nothing to undo');
T.expect(/class="wb-chip first" data-act="wb-put" data-k="power source"/.test(h), 'Supply is marked as the place to start');
T.sane('empty board with the parts row');

put(T, 'wire');
T.expect(/\n  Supply = power source\n  Wire = wire, fed by Supply\n/.test(lines(T)), 'a part tapped onto an empty board brings its supply with it');
put(T, 'switch (on)'); put(T, 'light'); put(T, 'light'); put(T, 'gauge');
T.expect(/\n  Switch = switch \(on\), fed by Wire\n  Light = light, fed by Switch\n  Light 2 = light, fed by Switch\n  Gauge = gauge, fed by Switch\n/.test(lines(T)),
  'each part goes after the last one; lights and a gauge end a line, so the next still goes after the switch; a second light is Light 2');
h = T.html();
T.expect(/data-s="p2" data-cur="1"/.test(h) && (h.match(/data-cur="1"/g) || []).length === 1, 'the board marks the one part the next goes after: the switch');
T.expect(/after Switch"/.test(h) && !/data-act="wb-undo" disabled/.test(h), 'the row says where the next part goes, and Undo is on');
T.sane('a board of six parts');

const before = lines(T);
put(T, 'fuse');
T.expect(/\n  Fuse = fuse, fed by Switch\n/.test(lines(T)), 'a fuse goes on');
T.click('wb-undo');
T.expect(lines(T) === before, 'Undo takes the last part off again');
for (const bad of ['__proto__', 'constructor', 'unit', '', 'light<script>']) { put(T, bad); T.expect(lines(T) === before, 'a part that is not in the row changes nothing: ' + JSON.stringify(bad)); }

// Build from here: the mark moves, and the next part branches off that part.
T.click('wb-sel', { s: 'p1' });
T.expect(/data-act="wb-here"/.test(T.html()), 'a part that can feed another offers Build from here');
T.click('wb-here');
T.expect(/goes after Wire/.test(toastText(T)) && !/data-dismissible="wb-unpick"/.test(T.html()), 'it closes the sheet and says where the next part goes');
put(T, 'motor');
T.expect(/\n  Motor = motor, fed by Wire\n/.test(lines(T)), 'the next part goes after the picked one');
T.click('wb-sel', { s: 'p3' });
T.expect(!/data-act="wb-here"/.test(T.html()), 'a light ends a line: no Build from here on it');
T.click('wb-unpick');

// Break a part, try it at once, and come back.
T.click('wb-sel', { s: 'p2' });
const m = /data-act="wb-fault" data-m="(\d+)"(?! aria-disabled)/.exec(T.html());
T.expect(!!m, 'the switch can be broken');
const pre = lines(T);
T.click('wb-fault', { m: m[1] });
T.expect(/\nfault: Switch, /.test(lines(T)) && /data-act="ws-play"[^>]*>Try it</.test(T.html()), 'with a fault set the board offers Try it');
T.click('ws-play');
T.expect(/screen-sigplay/.test(T.els.app.className), 'Try it opens the job on the bench');
T.sane('the job, tried');
T.click('sig-leave');
if (T.has('sig-leave-yes')) T.click('sig-leave-yes');
T.expect(/screen-write/.test(T.els.app.className) && /data-act="wb-put"/.test(T.html()), 'Leave comes back to the board and its parts row');
// v97: back from the first Try it, the story is asked for, once; closing it writes nothing.
T.expect(/data-dismissible="ws-sheet-close"/.test(T.html()) && /What does the customer say\?/.test(T.html()) && /id="ws-f-story"/.test(T.html()), 'back from the first Try it, the sheet asks what the customer says');
T.sane('the story asked for');
const pre2 = lines(T);
T.click('ws-sheet-close');
T.expect(lines(T) === pre2 && !/data-dismissible="ws-sheet-close"/.test(T.html()), 'closing it writes nothing');
T.click('ws-play'); T.click('sig-leave'); if (T.has('sig-leave-yes')) T.click('sig-leave-yes');
T.expect(!/data-dismissible="ws-sheet-close"/.test(T.html()), 'and it does not open by itself a second time');
T.click('ws-sheet', { k: 'about' }); T.input('ws-f-title', 'No water upstairs'); T.input('ws-f-story', 'The tap upstairs gives nothing since Monday.'); T.click('ws-about-set');
T.expect(/\nstory: The tap upstairs gives nothing since Monday\./.test(lines(T)) && /data-act="ws-play"[^>]*>Try it</.test(T.html()) && /data-act="ws-check">Save or share</.test(T.html()), 'with a story the board offers Try it and Save or share');
T.sane('a finished job on the board');
T.click('ws-check');
T.expect(/is a fair job/.test(T.html()) && /data-act="ws-save"/.test(T.html()), 'Save or share opens the check with its ways out');
T.click('fit-tab', { view: 'write', tab: 'text' });
for (let i = 0; i < 2; i++) T.click('wb-undo');
T.expect(lines(T) === pre, 'Undo takes the story and the fault back too');

// A line too long for the board is refused in the reader's words and not kept; a board stops at 24 parts.
{
  const T2 = H.boot({ hash: 'write', ext });
  const txt = () => T2.sandbox.__ws.state().text, count = () => (txt().match(/\n  \S[^\n]*=/g) || []).length, say = () => (T2.els.toast && T2.els.toast.textContent) || '';
  T2.click('ws-scratch');
  T2.click('wb-put', { k: 'power source' });
  T2.expect(count() === 1 && /The (supply|first part) is in/.test(T2.html()), 'one part: the board says what to tap next');
  T2.click('wb-put', { k: 'wire' });
  T2.expect(/data-act="wb-sel"/.test(T2.html()) && /data-cur="1"/.test(T2.html()), 'two parts are drawn at once, before anything the customer can see is there');
  T2.sane('a board of two parts');
  for (let i = 0; i < 12; i++) T2.click('wb-put', { k: 'wire' });
  T2.expect(count() === 8 && /too wide/.test(say()), 'a chain longer than the board holds is refused with the reason, and the board keeps its eight: ' + count());
  for (let i = 0; i < 30; i++) { T2.click('wb-sel', { s: 'p0' }); T2.click('wb-here'); T2.click('wb-put', { k: 'light' }); }
  T2.expect(count() === 24 && /full board/.test(say()), 'a board stops at 24 parts and says so: ' + count());
  T2.sane('a full board');
  for (let i = 0; i < 40; i++) T2.click('wb-undo');
  T2.expect(count() === 0, 'Undo walks all the way back');
}
// Undo puts the mark back where it was; a long story the sheet cut is kept whole; Keep mine keeps the view.
{
  const T9 = H.boot({ hash: 'write', ext });
  const txt = () => T9.sandbox.__ws.state().text;
  T9.click('ws-scratch'); T9.click('wb-put', { k: 'wire' }); T9.click('wb-put', { k: 'light' });
  T9.click('wb-sel', { s: 'p0' }); T9.click('wb-here');
  T9.click('wb-put', { k: 'switch (on)' });
  T9.expect(/\n  Switch = switch \(on\), fed by Supply\n/.test(txt()), 'Build from here on the supply: the switch is fed by it');
  T9.click('wb-undo');
  T9.click('wb-put', { k: 'fuse' });
  T9.expect(/\n  Fuse = fuse, fed by Supply\n/.test(txt()), 'after Undo the mark is where it was before the undone part: ' + txt());
  const long = 'The pump hums but no water comes. '.repeat(9).trim();
  T9.input('ws-text', txt().replace(/^story:.*$/m, 'story: ' + long));
  T9.click('ws-sheet', { k: 'about' }); T9.input('ws-f-title', 'Dry tap'); T9.click('ws-about-set');
  T9.expect(long.length > 200 && txt().indexOf('\nstory: ' + long + '\n') >= 0 && /\ntitle: Dry tap\n/.test(txt()), 'a story longer than the sheet shows is not cut when only the title changes');
  T9.click('ws-sheet', { k: 'about' }); T9.input('ws-f-story', 'No water at all.'); T9.click('ws-about-set');
  T9.expect(/\nstory: No water at all\.\n/.test(txt()), 'a story the player changes is written');
  T9.click('wb-view', { v: 'text' });
  const view0 = T9.sandbox.__ws.state().view, mine = txt();
  T9.click('fit-tab', { view: 'write', tab: 'start' }); T9.click('ws-scratch');
  T9.expect(/Replace your text\?/.test(T9.html()), 'an empty board over text the player has asks first');
  T9.click('ws-sheet-close');
  T9.expect(txt() === mine && T9.sandbox.__ws.state().view === view0, 'Keep mine keeps the text and the view it was in');
}
// The scenario being built is kept.
T.runTimers();
const kept = T.saved().x.wsdraft;
T.expect(kept && kept.text === lines(T) && /Motor = motor/.test(kept.text), 'the board is written to the save a moment after the last change');
{
  const T3 = H.boot({ hash: 'write', ext, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { wsdraft: { v: 1, text: kept.text } } }) } });
  T3.expect(T3.sandbox.__ws.state().text === kept.text && /Your board is as you left it/.test(T3.html()) && /data-act="fit-tab" data-view="write" data-tab="text">Carry on</.test(T3.html()), 'after a reload the start says the board is as it was left, with a way on');
  T3.sane('start, with a kept board');
  T3.click('fit-tab', { view: 'write', tab: 'text' });
  T3.expect(/data-act="wb-put"/.test(T3.html()) && /data-cur="1"/.test(T3.html()), 'and it opens on the board');
  T3.click('ws-clear'); T3.runTimers();
  T3.expect(T3.saved().x.wsdraft === undefined, 'a cleared board is no longer kept');
}
for (const bad of [7, 'text', [], { text: 9 }, { text: 'x'.repeat(400000) }, null, { text: '<script>alert(1)</script>' }]) {
  const T4 = H.boot({ hash: 'write', ext, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { wsdraft: bad } }) } });
  const t = T4.sandbox.__ws.state().text;
  T4.expect(typeof t === 'string' && t.length < 300000 && !/<script>alert/.test(T4.html()), 'a damaged kept board does no harm: ' + JSON.stringify(bad).slice(0, 40));
  T4.sane('start, damaged kept board');
  T4.click('fit-tab', { view: 'write', tab: 'text' }); T4.sane('board, damaged kept board');
}
// A part placed and the page put away before that moment is up: the board is written at once, when the page is closed
// (pagehide) and when it is hidden (visibilitychange). No timer runs in this block.
{
  const Tp = H.boot({ hash: 'write', ext });
  const txt = () => Tp.sandbox.__ws.state().text, draft = () => ((Tp.saved().x || {}).wsdraft || {}).text;
  Tp.click('ws-scratch'); Tp.click('wb-put', { k: 'wire' });
  Tp.expect(/\n  Wire = wire, fed by Supply\n/.test(txt()) && draft() === undefined, 'a part just placed is on the board and not in the save yet');
  Tp.handlers['w:pagehide']({});
  Tp.expect(draft() === txt() && /\n  Wire = wire, fed by Supply\n/.test(draft() || ''), 'closing the page writes the board at once');
  Tp.click('wb-put', { k: 'light' });
  Tp.expect(/\n  Light = light, fed by Wire\n/.test(txt()) && draft() !== txt(), 'the next part is on the board and not in the save yet');
  Tp.handlers.visibilitychange({});
  Tp.expect(draft() !== txt(), 'a page that is still showing writes nothing early');
  Tp.sandbox.document.visibilityState = 'hidden';
  Tp.handlers.visibilitychange({});
  Tp.sandbox.document.visibilityState = 'visible';
  Tp.expect(draft() === txt() && /\n  Light = light, fed by Wire\n/.test(draft() || ''), 'a page that is hidden writes it at once too');
}
// The save replaced under the open screen (another tab saved, a progress code was restored): the board follows the
// save, so the old board is not written over the new save's draft. A change made here and not yet written stays.
{
  const Ts = H.boot({ hash: 'write', ext });
  const txt = () => Ts.sandbox.__ws.state().text, draft = () => ((Ts.saved().x || {}).wsdraft || {}).text;
  const other = n => 'KAPUT SCENARIO\ntitle: From the other tab ' + n + '\nshop: \nstory: \n\nparts:\n  Supply = power source\n  Lamp = light, fed by Supply\n\nfault: \n';
  const send = text => { const s = JSON.stringify({ sound: false, x: { wsdraft: { v: 1, text } } }); Ts.store['kaput.v1'] = s; Ts.handlers['w:storage']({ key: 'kaput.v1', newValue: s }); };
  Ts.click('ws-scratch'); Ts.click('wb-put', { k: 'wire' });
  Ts.runTimers();
  Ts.expect(draft() === txt() && /Wire = wire/.test(txt()), 'the board is in the save, nothing waits to be written');
  send(other(1));
  Ts.expect(txt() === other(1), 'the save was replaced under the screen: the board is the new save’s');
  Ts.expect(/screen-write/.test(Ts.els.app.className) && /data-act="wb-put"/.test(Ts.html()), 'still on the board, with its parts row');
  Ts.sane('the board after the save was replaced');
  Ts.runTimers();
  Ts.expect(draft() === other(1), 'and nothing of the old board is written over it');
  Ts.click('wb-put', { k: 'wire' });
  const mine = txt();
  Ts.expect(mine !== other(1) && /\n  Wire = wire, fed by Supply\n/.test(mine) && draft() === other(1), 'a part placed here is on the board and not in the save yet');
  send(other(2));
  Ts.expect(txt() === mine, 'the save replaced again: a change still waiting to be written stays on the board');
  Ts.runTimers();
  Ts.expect(draft() === mine, 'and is written a moment later, as before');
}

// v95: drop a part on a part, connect two parts, the name first.
{
  const T6 = H.boot({ hash: 'write', ext });
  const txt = () => T6.sandbox.__ws.state().text, say = () => (T6.els.toast && T6.els.toast.textContent) || '';
  T6.click('ws-scratch');
  for (const k of ['wire', 'switch (on)', 'light']) T6.click('wb-put', { k });
  // parts: p0 Supply, p1 Wire, p2 Switch, p3 Light
  T6.click('wb-put', { k: 'fuse', on: 'p0' });
  T6.expect(/\n  Fuse = fuse, fed by Supply\n/.test(txt()), 'a part dropped on a part goes after that part');
  T6.click('wb-put', { k: 'motor', on: 'p3' });
  T6.expect(/\n  Motor = motor, fed by Fuse\n/.test(txt()), 'dropped on a light, which ends its line, it goes after the marked part instead');
  for (const bad of ['p99', 'x', '__proto__', 'p-1']) { const b = txt(); T6.click('wb-put', { k: 'gauge', on: bad }); T6.expect(/Gauge[^\n]* = gauge, fed by Fuse\n/.test(txt()) && txt() !== b, 'a drop target that is no part falls back to the marked one: ' + bad); T6.click('wb-undo'); }
  const idx = n => { const m = new RegExp('data-act="wb-sel" data-s="p(\\d+)"[^>]*aria-label="' + n + ',').exec(T6.html()) || new RegExp('aria-label="' + n + ',[^>]*data-s="p(\\d+)"').exec(T6.html()); return m ? 'p' + m[1] : ''; };
  T6.expect(idx('Supply') && idx('Light') && idx('Fuse'), 'the parts are found on the board');
  // connect: a one-feed part moves to the new feed
  T6.click('wb-link', { a: idx('Fuse'), b: idx('Light') });
  T6.expect(/\n  Light = light, fed by Fuse\n/.test(txt()) && /Light is fed by Fuse now/.test(say()), 'dragging Fuse onto Light moves the light onto the fuse');
  T6.click('wb-link', { a: idx('Fuse'), b: idx('Light') });
  T6.expect(/already feeds/.test(say()), 'connecting them again says they already are');
  let b0 = txt();
  T6.click('wb-link', { a: idx('Light'), b: idx('Fuse') });
  T6.expect(txt() === b0 && /ends its line/.test(say()), 'a light cannot feed another part, in words');
  T6.click('wb-link', { a: idx('Fuse'), b: idx('Supply') });
  T6.expect(txt() === b0 && /where it starts/.test(say()), 'nothing feeds a supply, in words');
  T6.click('wb-link', { a: idx('Switch'), b: idx('Wire') });
  T6.expect(txt() === b0 && /circle/.test(say()), 'a circle is refused with the reason and nothing changes');
  for (const bad of [['p99', 'p1'], ['', ''], ['__proto__', 'p1'], ['p1', 'p1']]) { T6.click('wb-link', { a: bad[0], b: bad[1] }); T6.expect(txt() === b0, 'a connection that names no two parts changes nothing: ' + bad.join('>')); }
  // a part that joins feeds takes a second one
  T6.click('wb-put', { k: 'needs both', on: idx('Switch') });
  T6.expect(/\n  Both = needs both, fed by Switch\n/.test(txt()), 'Both goes on with its first feed');
  T6.click('wb-link', { a: idx('Fuse'), b: idx('Both') });
  T6.expect(/\n  Both = needs both, fed by Switch, Fuse\n/.test(txt()) && /fed by Fuse too/.test(say()), 'a second part dragged onto it becomes its second feed');
  T6.sane('a board with a join');
  T6.click('wb-undo');
  T6.expect(/\n  Both = needs both, fed by Switch\n/.test(txt()), 'Undo takes the connection back');
  // the name first
  T6.click('wb-sel', { s: idx('Fuse') });
  const sh = T6.html().slice(T6.html().indexOf('data-dismissible="wb-unpick"'));
  T6.expect(sh.indexOf('id="wb-label"') >= 0 && sh.indexOf('id="wb-label"') < sh.indexOf('rx-faults'), 'a tapped part shows its name first, then the ways to break it');
  T6.input('wb-label', 'Main fuse'); T6.click('wb-rename');
  T6.expect(/\n  Main fuse = fuse, fed by Supply\n/.test(txt()) && /fed by Main fuse/.test(txt()), 'renaming it renames it everywhere it feeds');
  // a line with a note keeps its note when it is rewired
  T6.click('wb-unpick'); T6.click('wb-view', { v: 'text' });
  T6.input('ws-text', txt().replace('  Light = light, fed by Main fuse', '  Light = light, fed by Main fuse -- over the bench'));
  T6.click('wb-view', { v: 'board' });
  T6.click('wb-link', { a: idx('Wire'), b: idx('Light') });
  T6.expect(/\n  Light = light, fed by Wire -- over the bench\n/.test(txt()), 'rewiring a line keeps the note after it');
}

// v96: before a part, back to the row, a connection off again, and the shop's own words.
{
  const T7 = H.boot({ hash: 'write', ext });
  const txt = () => T7.sandbox.__ws.state().text, say = () => (T7.els.toast && T7.els.toast.textContent) || '';
  T7.click('ws-scratch');
  for (const k of ['wire', 'light']) T7.click('wb-put', { k });   // p0 Supply, p1 Wire, p2 Light
  T7.click('wb-put', { k: 'switch (on)', on: 'p2', side: 'before' });
  T7.expect(/\n  Light = light, fed by Switch\n/.test(txt()) && /\n  Switch = switch \(on\), fed by Wire\n/.test(txt()), 'a part dropped on the near side of the light goes into the line before it');
  T7.sane('a part put in before another');
  let b = txt();
  T7.click('wb-put', { k: 'gauge', on: 'p2', side: 'before' });
  T7.expect(txt() === b && /ends a line/.test(say()), 'a gauge cannot go in front of a part, in words');
  T7.click('wb-put', { k: 'fuse', on: 'p0', side: 'before' });
  T7.expect(/\n  Fuse = fuse, fed by Supply\n/.test(txt()), 'nothing goes before a supply: it goes after it');
  T7.click('wb-undo');
  // back to the row
  const at = n => { const m = new RegExp('aria-label="' + n + ',[^>]*data-s="p(\\d+)"').exec(T7.html()) || new RegExp('data-s="p(\\d+)"[^>]*aria-label="' + n + ',').exec(T7.html()); return m ? 'p' + m[1] : ''; };
  b = txt();
  T7.click('wb-bin', { s: at('Wire') });
  T7.expect(txt() === b && /Wire feeds another part/.test(say()) && !/in the text/.test(say()), 'a part that feeds another is not taken out, and the reason does not send anyone to the text');
  T7.click('wb-bin', { s: at('Light') });
  T7.expect(!/Light = light/.test(txt()) && /Took out Light/.test(say()), 'a part at the end of a line, dragged back to the row, is taken out');
  T7.click('wb-undo');
  T7.expect(txt() === b, 'and Undo puts it back');
  for (const bad of ['p99', '', '__proto__']) { T7.click('wb-bin', { s: bad }); T7.expect(txt() === b, 'taking out no part changes nothing: ' + JSON.stringify(bad)); }
  // a connection off again
  T7.click('wb-put', { k: 'either', on: at('Wire') });
  T7.click('wb-link', { a: at('Switch'), b: at('Either') });
  T7.expect(/\n  Either = either, fed by Wire, Switch\n/.test(txt()), 'Either takes a second feed');
  T7.click('wb-link', { a: at('Switch'), b: at('Either') });
  T7.expect(/\n  Either = either, fed by Wire\n/.test(txt()) && /no longer feeds/.test(say()), 'dragged on again, that connection comes off');
  T7.click('wb-link', { a: at('Wire'), b: at('Either') });
  T7.expect(/\n  Either = either, fed by Wire\n/.test(txt()) && /already feeds/.test(say()), 'its last feed stays');
}
{
  // The player's shop names the parts.
  const T8 = H.boot({ hash: 'write', ext, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'plumbing' }, shell: { seen: 1 } } }) } });
  const txt = () => T8.sandbox.__ws.state().text;
  T8.click('ws-scratch');
  if (/\nshop: Home plumbing\n/.test(txt())) {
    T8.expect(/aria-label="Pipe"/.test(T8.html()) && /aria-label="Valve"/.test(T8.html()), 'in the plumbing shop the row offers a pipe and a valve');
    T8.click('wb-put', { k: 'wire' }); T8.click('wb-put', { k: 'switch (on)' }); T8.click('wb-put', { k: 'light' });
    T8.expect(!/data-k="motor"/.test(T8.html()) && /data-k="light" aria-label="Outlet"/.test(T8.html()), 'a shop with one word for what the customer sees has one part for it');
    const b8 = txt(); T8.click('wb-put', { k: 'motor' }); T8.expect(txt() === b8, 'and the part it leaves out cannot be placed');
    T8.expect(/\n  Source = power source\n  Pipe = wire, fed by Source\n  Valve = switch \(on\), fed by Pipe\n  Outlet = light, fed by Valve\n/.test(txt()), 'and the parts placed are named Source, Pipe, Valve, Outlet');
    T8.sane('a plumbing board');
  } else T8.expect(false, 'the plumbing shop should set the shop line: ' + JSON.stringify(txt().slice(0, 60)));
}

// JSON and whole machines are edited as text: no parts row there.
{
  const T5 = H.boot({ hash: 'write', ext });
  T5.click('ws-scratch'); T5.click('wb-view', { v: 'text' }); T5.input('ws-text', '{"title":"x"}'); T5.click('wb-view', { v: 'board' });
  T5.expect(!/data-act="wb-put"/.test(T5.html()), 'a JSON scenario has no parts row');
  T5.click('wb-put', { k: 'wire' });
  T5.expect(T5.sandbox.__ws.state().text === '{"title":"x"}', 'and a tap that reaches it anyway changes nothing');
}
T.done('smoke-wbpal');
