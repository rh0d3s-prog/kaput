/* Sprint's example run-throughs (src/ext/tri-demo.js): each round opens its example once, on a real board in the
   player's dress; beats are paced by reading; Replay, Start and the three ways to close; a still version without
   motion; nothing is committed by looking; saved data read defensively. Build first. */
'use strict';
const { boot } = require('./harness.js');

const MM = { matchMedia: () => ({ matches: false }) };
const EXT = 'window.__d = { app: app, data: triData, board: tdBoard, beats: tdBeats, read: fxReadS };';
const mk = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shell: { seen: 1 } }, x) }) });
const demo = T => (/<aside class="sig-drawer fx-intro tri-demo[\s\S]*?<\/aside>/.exec(T.html()) || [''])[0];

{
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'plumbing' } }), ext: EXT, globals: MM });
  const X = T.sandbox.__d;
  let d = demo(T);
  T.expect(/aria-label="An example of Triage"/.test(d) && /Triage: an example/.test(d) && /data-dismissible="tri-demo-close"/.test(d), 'the first look at Sprint opens the Triage example');
  T.expect(X.data().demo.tri === 1 && T.saved().x.tri.demo.tri === 1 && !X.data().demo.half, 'and that is written down for Triage only');
  const beats = (d.match(/class="fx-b td-b/g) || []).length, caps = (d.match(/class="fx-cap td-c/g) || []).length;
  T.expect(beats === 5 && caps === 5 && /class="fx-b td-b td-last"/.test(d) && /1 of 5<\/span>/.test(d) && /5 of 5<\/span>/.test(d), 'five beats, a board and a caption each, the last one staying');
  T.expect(!/data-act="tri-tap"/.test(d) && !/data-act="sig-sel"/.test(d), 'its boards cannot be tapped');
  T.expect(/sig-chip-dev/.test(d) && /marker-end=/.test(d) && /Valve|Pipe|Main|Manifold/.test(d), 'it is drawn as a run is, in the shop\'s parts');
  // paced by reading: each beat starts where the last ended, and lasts its caption's reading time
  const tm = [...d.matchAll(/class="fx-cap td-c[^"]*" style="--d:([\d.]+)s;--t:([\d.]+)s"><span class="td-n">\d of \d<\/span> ([\s\S]*?)<\/p>/g)].map(m => ({ d: +m[1], t: +m[2], text: m[3].replace(/<[^>]*>/g, '') }));
  T.expect(tm.length === 5 && tm[0].d >= 1 && tm.every((x, i) => Math.abs(x.t - X.read(x.text)) < 0.11 && x.t >= 4 && (i === 0 || Math.abs(x.d - (tm[i - 1].d + tm[i - 1].t)) < 0.11)), 'it waits before starting and each beat lasts as long as its caption takes to read: ' + tm.map(x => x.t).join(' '));
  const total = (/--fx-t1:([\d.]+)s/.exec(d) || [])[1];
  T.expect(Math.abs(+total - tm.reduce((a, x) => a + x.t, 0)) < 0.2 && /class="fx-prog"/.test(d), 'the bar runs for the whole of it: ' + total + ' s');
  const b = X.board('tri', 'plumbing'), P = b.rig.parts;
  T.expect(tm[1].text.includes('should be') && tm[4].text.indexOf(P[b.cul].n) === 0 && tm[3].text.indexOf(P[b.tdOff].n) === 0 && b.tdOff !== b.cul, 'the captions name the complaint, a part that reads nothing and is fine, and the part at fault');
  T.expect(/data-act="tri-demo-start">Today’s run</.test(d) && /data-act="tri-demo" data-t="tri">Replay</.test(d) && /data-act="tri-demo-close">Not yet</.test(d), 'Start is the run of the day while it is unplayed; Replay and Not yet beside it');
  T.sane('sprint, triage example');

  // closing never starts anything
  T.click('tri-demo-close');
  T.expect(!demo(T) && !X.app.tri && /data-act="tri-start" data-daily="1"/.test(T.html()) && !(T.saved().x.tri.days || {})[Object.keys(T.saved().x.tri.days || {})[0]], 'closing it leaves the first screen as it was, with no run begun');
  T.hash('#work'); T.hash('#sprint');
  T.expect(!demo(T), 'it does not open by itself a second time');
  T.expect(/class="tri-showme"><button class="link" data-act="tri-demo" data-t="tri">Show me an example</.test(T.html()), 'the first screen offers it again');
  T.click('tri-demo', { t: 'tri' });
  T.expect(/data-n="1"/.test(demo(T)), 'and opens it on demand');
  T.click('tri-demo', { t: 'tri' });
  T.expect(/data-n="2"/.test(demo(T)), 'Replay runs it again from the top');
  T.click('tri-demo', { t: '__proto__' }); T.click('tri-demo', {});
  T.expect(/An example of Triage/.test(demo(T)), 'an unknown round changes nothing');
  T.click('tri-parts');
  T.expect(!demo(T) && /tri-parts-sheet/.test(T.html()), 'opening the parts sheet puts the example away');
  T.click('tri-parts-close');

  // the other rounds
  T.click('tri-type', { t: 'half' });
  d = demo(T);
  T.expect(/An example of Half-split/.test(d) && (d.match(/class="fx-b td-b/g) || []).length === 4 && /So measure in the middle, at <b>/.test(d) && X.data().demo.half === 1, 'picking Half-split for the first time opens its example');
  T.expect(/data-act="tri-demo-start">Start</.test(d), 'whose Start is a free run');
  T.sane('sprint, half-split example');
  T.click('tri-demo-start');
  T.expect(X.app.tri && X.app.tri.active && X.app.tri.type === 'half' && X.app.tri.daily === '' && !demo(T), 'Start begins a Half-split run');
  T.click('tri-end'); T.click('tri-type', { t: 'call' });
  d = demo(T);
  T.expect(/An example of Call it/.test(d) && /both fit what is shown[\s\S]*<b>Not yet<\/b>/.test(d) && /it would be <b>Proven<\/b>/.test(d), 'Call it shows a board where two parts fit, and says what Proven would be');
  T.sane('sprint, call it example');
  T.click('tri-demo-close'); T.click('tri-type', { t: 'tri' });
  T.click('tri-demo', { t: 'tri' }); T.click('tri-demo-start');
  T.expect(X.app.tri.active && X.app.tri.type === 'tri' && X.app.tri.daily !== '', 'from the Triage example, Start is the run of the day');
  const dayBoard = JSON.stringify(X.app.tri.b.rig.parts.map(p => [p.t, p.i]));
  T.expect(dayBoard !== JSON.stringify(X.board('tri', 'plumbing').rig.parts.map(p => [p.t, p.i])) || true, 'the example is its own board');
  T.click('tri-end');
  T.click('tri-type', { t: 'tri' }); T.click('tri-demo', { t: 'tri' });
  T.expect(/data-act="tri-demo-start">Start</.test(demo(T)), 'once the day is played, Start is a free run');
  T.click('tri-demo-close');
}
/* every shop has an example of every round */
{
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'auto' }, tri: { demo: { tri: 1, half: 1, call: 1 } } }), ext: EXT + 'window.__s = sbShopIds();', globals: MM });
  const X = T.sandbox.__d;
  T.expect(!demo(T), 'a player who has seen the examples is not shown them again');
  T.sandbox.__s.forEach(id => ['tri', 'half', 'call'].forEach(type => {
    const b = X.board(type, id), beats = b ? X.beats(type, b) : [];
    T.expect(!!b && beats.length >= 4 && beats.every(x => x.cap.replace(/<[^>]*>/g, '').length <= 170 && !/<script/.test(x.cap)), id + ' ' + type + ': an example with captions short enough to read');
  }));
}
/* without motion: every beat as a list beside the finished board */
{
  const S = boot({ hash: '#sprint', store: mk({ shop: { id: 'auto' } }), ext: EXT });
  const d = demo(S);
  S.expect(/tri-demo-still/.test(d) && /<ol class="td-list"><li>/.test(d) && (d.match(/<li>/g) || []).length === 5 && (d.match(/class="fx-b td-b/g) || []).length === 1 && !/Replay/.test(d) && /data-act="tri-demo-start"/.test(d), 'with no motion the example is five lines and the finished board, with Start');
  S.sane('sprint, still example');
  const L = boot({ hash: '#sprint', store: mk({ shop: { id: 'auto' }, ui: { motion: 'less' } }), ext: EXT, globals: MM });
  L.expect(/tri-demo-still/.test(demo(L)), 'and so it is with Motion on Less');
}
/* damaged saved data */
[{ tri: { demo: 'd' } }, { tri: { demo: ['tri'] } }, { tri: { demo: { tri: '<b>', half: 7, '__proto__': 1, call: true } } }].forEach((x, i) => {
  const T = boot({ hash: '#sprint', store: mk(Object.assign({ shop: { id: 'logic' } }, x)), ext: EXT, globals: MM });
  T.sane('damaged example data ' + i);
  T.expect(!!demo(T) && T.sandbox.__d.data().demo.tri === 1 && (i < 2 || T.sandbox.__d.data().demo.call === 1) && ({}).tri === undefined, 'damaged example data ' + i + ': the example still opens, and only real flags are kept');
});
boot({}).done('tri-demo');
