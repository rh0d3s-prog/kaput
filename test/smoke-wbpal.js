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
T.expect((h.match(/data-act="wb-put"/g) || []).length === 11 && /data-act="wb-undo" disabled/.test(h), 'an empty board shows eleven parts to tap, and Undo with nothing to undo');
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
for (const bad of ['__proto__', 'constructor', 'needs both', '', 'light<script>']) { put(T, bad); T.expect(lines(T) === before, 'a part that is not in the row changes nothing: ' + JSON.stringify(bad)); }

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
T.click('wb-undo');
T.expect(lines(T) === pre, 'Undo takes the fault back too');

// A line too long for the board is refused in the reader's words and not kept; a board stops at 24 parts.
{
  const T2 = H.boot({ hash: 'write', ext });
  const txt = () => T2.sandbox.__ws.state().text, count = () => (txt().match(/\n  \S[^\n]*=/g) || []).length, say = () => (T2.els.toast && T2.els.toast.textContent) || '';
  T2.click('ws-scratch');
  T2.click('wb-put', { k: 'power source' });
  T2.expect(count() === 1 && /The supply is in/.test(T2.html()), 'one part: the board says what to tap next');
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

// JSON and whole machines are edited as text: no parts row there.
{
  const T5 = H.boot({ hash: 'write', ext });
  T5.click('ws-scratch'); T5.click('wb-view', { v: 'text' }); T5.input('ws-text', '{"title":"x"}'); T5.click('wb-view', { v: 'board' });
  T5.expect(!/data-act="wb-put"/.test(T5.html()), 'a JSON scenario has no parts row');
  T5.click('wb-put', { k: 'wire' });
  T5.expect(T5.sandbox.__ws.state().text === '{"title":"x"}', 'and a tap that reaches it anyway changes nothing');
}
T.done('smoke-wbpal');
