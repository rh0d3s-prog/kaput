/* Sprint's training brief (src/ext/tri-demo.js): each round opens its brief once, on a real board in the player's
   dress; pages are turned by the player or turn by themselves at the brief's own pace; the first page is the machine
   when it works; Start on every page, Replay on the last, three ways to close; nothing is committed by looking; saved
   data read defensively. Build first. */
'use strict';
const { boot } = require('./harness.js');

const MM = { matchMedia: () => ({ matches: false }) };
const EXT = 'window.__d = { app: app, data: triData, board: tdBoard, beats: tdBeats, secs: tdSecs, word: sigDevWord, okMap: function (b) { return sigFixedMap(b.G).free; }, nowMap: function (b) { return sigReadMap(b.G).free; }, read: typeof fxReadS === "function" ? fxReadS : null };';
const mk = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shell: { seen: 1 } }, x) }) });
const demo = T => (/<aside class="sig-drawer fx-intro tri-demo[\s\S]*?<\/aside>/.exec(T.html()) || [''])[0];
const page = T => +(/data-i="(\d+)" style=/.exec(demo(T)) || [0, -1])[1];
const cap = T => ((/class="fx-cap td-c"[^>]*>([\s\S]*?)<\/p>/.exec(demo(T)) || ['', ''])[1]).replace(/<[^>]*>/g, '');

{
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'plumbing' } }), ext: EXT, globals: MM });
  const X = T.sandbox.__d;
  let d = demo(T);
  T.expect(/aria-label="How Triage works"/.test(d) && /Triage · When it works/.test(d) && /data-dismissible="tri-demo-close"/.test(d) && page(T) === 0, 'the first look at Sprint opens the Triage brief on its first page');
  T.expect(X.data().demo.tri === 1 && T.saved().x.tri.demo.tri === 1 && !X.data().demo.half, 'and that is written down for Triage only');
  T.expect((d.match(/class="td-dot[ "]/g) || []).length === 7 && (d.match(/class="fx-b td-b"/g) || []).length === 1 && !/data-act="tri-tap"/.test(d) && !/data-act="sig-sel"/.test(d), 'seven pages, one board at a time, and the board cannot be tapped');
  // page 1: the machine when it works, in the shop's words
  T.expect(/with nothing wrong/.test(cap(T)) && /FULL is a healthy one/.test(cap(T)) && /aria-label="[^"]+: full"/.test(d) && !/chip-read/.test(d) && !/fx-sym/.test(d), 'page one shows the machine healthy: every device as it should be, no readings yet');
  T.expect(/marker-end=/.test(d) && /Valve|Pipe|Main|Manifold/.test(d), 'drawn as a run is, with arrows, in the shop\'s parts');
  T.expect(/data-act="tri-demo-start">Today’s run</.test(d) && /data-i="-1" disabled>Previous</.test(d) && /data-act="tri-demo-go" data-i="1">Next</.test(d) && /class="fx-prog"/.test(d), 'Previous is off, Next and the run of the day are there, and a bar shows the page turning by itself');
  T.sane('sprint, triage brief page 1');
  // its own pace, quicker than the job briefing's
  const b = X.board('tri', 'plumbing'), beats = X.beats('tri', b), P = b.rig.parts, plain = s => s.replace(/<[^>]*>/g, '');
  T.expect(beats.every(x => X.secs(plain(x.cap)) <= 9 && X.secs(plain(x.cap)) >= 2) && (!X.read || beats.every(x => X.secs(plain(x.cap)) < X.read(plain(x.cap)))), 'a page turns sooner than a briefing caption would: ' + beats.map(x => X.secs(plain(x.cap))).join(' '));
  // it turns by itself, page after page, and stops on the last
  T.runTimers();
  T.expect(page(T) >= 1, 'left alone, the page turns');
  for (let k = 0; k < 10; k++) T.runTimers();
  T.expect(page(T) === 6 && /Harder boards/.test(demo(T)) && /data-act="tri-demo" data-t="tri">Replay</.test(demo(T)) && !/class="fx-prog"/.test(demo(T)) && !/>Next</.test(demo(T)), 'it stops on the last page, which has Replay in place of Next and no bar');
  T.sane('sprint, triage brief last page');
  // the pages say what the trial showed a newcomer needs
  const caps = beats.map(x => plain(x.cap));
  T.expect(/names only what is wrong/.test(caps[1]) && caps[1].includes('should be') && /meant to be/.test(caps[1]), 'page two: the complaint names only what is wrong');
  T.expect(/what comes out of it: NORMAL, LOW or NONE/.test(caps[2]) && /No word means nobody measured/.test(caps[2]) && /not a bad sign/.test(caps[2]), 'page three: what the words are, and that no word is not a bad sign');
  T.expect(caps[3].indexOf(P[b.tdOff].n) === 0 && /that is right/.test(caps[3]) && b.tdOff !== b.cul, 'page four: a part that gives nothing and is fine');
  T.expect(/where right turns to wrong/.test(caps[4]) && /first wrong reading from the supply, not the one nearest the device/.test(caps[4]), 'page five: the method, and which wrong reading to take');
  T.expect(caps[5].indexOf(P[b.cul].n) === 0 && /the device itself has failed/.test(caps[5]), 'page six: the answer here, and when the device is the fault');
  T.expect(/one fault/i.test(caps[6]) && /the part both depend on/.test(caps[6]), 'page seven: one fault explains everything');
  // Only a part that takes either feed needs both sides dead; one that needs both feeds, or a relay, needs one (2026-12-08).
  T.expect(/both sides are dead/.test(caps[6]) && /one dead feed is enough/.test(caps[6]) && !/needs only one/.test(caps[6]) && !/a needs both/i.test(caps[6]) && !/a part with two feeds gives nothing, both sides/.test(caps[6]), 'page seven: the two-feed rule as the parts sheet has it');
  T.expect(caps.every(c => c.length <= 215), 'no caption is longer than a phone can show: ' + Math.max(...caps.map(c => c.length)));

  // the player turns the pages: it stops turning by itself
  T.click('tri-demo', { t: 'tri' });
  T.expect(page(T) === 0 && /data-n="1"/.test(demo(T)), 'Replay goes back to the first page');
  T.click('tri-demo-go', { i: '4' });
  T.expect(page(T) === 4 && /How to find it/.test(demo(T)) && !/class="fx-prog"/.test(demo(T)), 'a dot goes straight to its page, and the bar goes');
  for (let k = 0; k < 4; k++) T.runTimers();
  T.expect(page(T) === 4, 'once the player has turned a page it no longer turns by itself');
  T.click('tri-demo-go', { i: '3' });
  T.expect(page(T) === 3 && /class="[^"]*selbox/.test(demo(T)), 'Previous works, and the part talked about is picked out');
  T.click('tri-demo-go', { i: '99' }); T.expect(page(T) === 6, 'a page past the end is the last');
  T.click('tri-demo-go', { i: 'x' }); T.click('tri-demo-go', {}); T.click('tri-demo-go', { i: '-3' });
  T.expect(page(T) === 6, 'junk leaves the page where it is');

  // closing never starts anything
  T.click('tri-demo-close');
  T.expect(!demo(T) && !X.app.tri && /data-act="tri-start" data-daily="1"/.test(T.html()) && Object.keys(T.saved().x.tri.days || {}).length === 0, 'closing it leaves the first screen as it was, with no run begun');
  for (let k = 0; k < 3; k++) T.runTimers();
  T.expect(!demo(T), 'and no late timer brings it back');
  T.hash('#work'); T.hash('#sprint');
  T.expect(!demo(T) && /class="tri-showme"><button class="link" data-act="tri-demo" data-t="tri">Show me how</.test(T.html()), 'it does not open by itself a second time; the first screen offers it');
  T.click('tri-demo', { t: '__proto__' }); T.click('tri-demo', {});
  T.expect(!demo(T), 'an unknown round opens nothing');
  T.click('tri-demo', { t: 'tri' }); T.click('tri-parts');
  T.expect(!demo(T) && /tri-parts-sheet/.test(T.html()), 'opening the parts sheet puts the brief away');
  T.click('tri-parts-close');
  // left open and the player goes elsewhere (Back, a tab): neither comes back open on the next visit
  T.click('tri-parts'); T.hash('#work'); T.hash('#sprint');
  T.expect(!/tri-parts-sheet/.test(T.html()) && !X.app.triParts, 'the parts sheet left open is put away when the player leaves Sprint');
  T.click('tri-demo', { t: 'tri' }); T.hash('#work');
  T.expect(X.app.triDemo === null, 'and so is the brief');
  T.hash('#sprint');
  T.expect(!demo(T), 'which is not there on the way back');

  // the other rounds
  T.click('tri-type', { t: 'half' });
  d = demo(T);
  T.expect(/How Half-split works/.test(d) && (d.match(/class="td-dot[ "]/g) || []).length === 5 && /The gauge at the end reads NORMAL/.test(cap(T)) && X.data().demo.half === 1, 'picking Half-split for the first time opens its brief, on a line that works');
  T.click('tri-demo-go', { i: '2' });
  T.expect(/So measure in the middle, at /.test(cap(T)) && /sig-culprit fixed/.test(demo(T)) && /data-act="tri-demo-start">Start</.test(demo(T)), 'it shows the middle, and Start is a free run');
  T.sane('sprint, half-split brief');
  T.click('tri-demo-start');
  T.expect(X.app.tri && X.app.tri.active && X.app.tri.type === 'half' && X.app.tri.daily === '' && !demo(T), 'Start begins a Half-split run from any page');
  T.click('tri-end'); T.click('tri-type', { t: 'call' });
  T.expect(/How Call it works/.test(demo(T)) && (demo(T).match(/class="td-dot[ "]/g) || []).length === 6, 'Call it has its own');
  T.click('tri-demo-go', { i: '4' });
  T.expect(/both fit what is shown/.test(cap(T)) && /Not yet/.test(cap(T)), 'it shows a board two parts fit');
  T.click('tri-demo-go', { i: '5' });
  T.expect(/it would be Proven/.test(cap(T)), 'and says what Proven would be');
  T.sane('sprint, call it brief');
  T.click('tri-demo-close'); T.click('tri-type', { t: 'tri' });
  T.click('tri-demo', { t: 'tri' }); T.click('tri-demo-start');
  T.expect(X.app.tri.active && X.app.tri.type === 'tri' && X.app.tri.daily !== '', 'from the Triage brief, Start is the run of the day');
  T.click('tri-end');
  T.click('tri-type', { t: 'tri' }); T.click('tri-demo', { t: 'tri' });
  T.expect(/data-act="tri-demo-start">Start</.test(demo(T)), 'once the day is played, Start is a free run');
  T.click('tri-demo-close');
}
/* every shop has a brief for every round, in its own words */
{
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'auto' }, tri: { demo: { tri: 1, half: 1, call: 1 } } }), ext: EXT + 'window.__s = sbShopIds();', globals: MM });
  const X = T.sandbox.__d;
  T.expect(!demo(T), 'a player who has seen the briefs is not shown them again');
  T.sandbox.__s.forEach(id => ['tri', 'half', 'call'].forEach(type => {
    const b = X.board(type, id), beats = b ? X.beats(type, b) : [];
    T.expect(!!b && beats.length >= 5 && beats[0].opt.fixed === true && beats.every(x => x.h && x.h.length <= 18 && x.cap.replace(/<[^>]*>/g, '').length <= 215 && !/<script/.test(x.cap)), id + ' ' + type + ': a brief that opens on the working machine, with captions short enough to read');
  }));
  const k = X.beats('tri', X.board('tri', 'cooking'));
  T.expect(/ is a healthy one/.test(k[0].cap.replace(/<[^>]*>/g, '')) && /RIGHT, UNDER or NONE/.test(k[2].cap.replace(/<[^>]*>/g, '')), 'the kitchen\'s brief uses the kitchen\'s words');
  // The device words a brief quotes are the ones on its own board: a wiper is "running", a soup "good" (sigDevWord),
  // where the skin's general word is "working" or "just right".
  ['auto', 'cooking', 'baking', 'hvac', 'plumbing'].forEach(id => {
    const b = X.board('tri', id), bt = X.beats('tri', b), P = b.rig.parts, ok = X.okMap(b), now = X.nowMap(b), txt = x => x.cap.replace(/<[^>]*>/g, '');
    const well = [], idle = [];
    P.forEach((p, i) => {
      if (p.t !== 'load' || ok[i] === undefined || now[i] === undefined) return;
      if ((ok[i] >> 1) === 2) well.push(X.word(b.rig.skin, p, ok[i]).toUpperCase());
      if (now[i] === ok[i] && (now[i] >> 1) === 0) idle.push(X.word(b.rig.skin, p, now[i]));
    });
    const said = (/doing: (.*) is a healthy one/.exec(txt(bt[0])) || ['', ''])[1].split(/, | or /);
    T.expect(!well.length || (well.every(w => said.includes(w)) && said.every(w => well.includes(w))), id + ': page one names the healthy words on its board: ' + said.join('/'));
    const off = (/A device that is (.*) and not in the complaint/.exec(txt(bt[1])) || ['', ''])[1].split(/, | or /);
    T.expect(!idle.length || off.every(w => idle.includes(w)), id + ': page two names an idle word on its board: ' + off.join('/'));
  });
  // a part's name reads in its sentence: the right article, none before a name that takes none, the end part by its own name
  const pl = x => x.cap.replace(/<[^>]*>/g, ''), lg = X.beats('tri', X.board('tri', 'logic')), kh = X.beats('half', X.board('half', 'cooking'));
  T.expect(/it is off\. An inverter, and a part/.test(pl(lg[3])) && !/\bA inverter/.test(pl(lg[3])), 'logic: an inverter, not a inverter');
  T.expect(/If Either pan gives nothing/.test(pl(k[6])) && /If Combine or Extra heat gives nothing/.test(pl(k[6])) && !/\ban? (either|combine|extra heat)\b/i.test(pl(k[6])), 'the kitchen: no article before Either pan, Combine or Extra heat');
  T.expect(/The thermometer at the end reads RIGHT/.test(pl(kh[0])) && !/gauge/i.test(pl(kh[0])), 'the kitchen\'s Half-split brief calls the end part a thermometer');
}
/* without motion: the same pages, turned by hand */
{
  const S = boot({ hash: '#sprint', store: mk({ shop: { id: 'auto' } }), ext: EXT });
  S.expect(page(S) === 0 && !/class="fx-prog"/.test(demo(S)) && />Next</.test(demo(S)), 'with no motion the brief opens on page one with no bar');
  for (let k = 0; k < 4; k++) S.runTimers();
  S.expect(page(S) === 0, 'and never turns by itself');
  S.click('tri-demo-go', { i: '1' });
  S.expect(page(S) === 1, 'Next turns it');
  S.sane('sprint, brief without motion');
}
/* out of sight (another tab, another app): the page waits, and has its time again on the way back */
{
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'plumbing' } }), ext: EXT, globals: MM });
  T.sandbox.document.hidden = true;
  for (let k = 0; k < 4; k++) T.runTimers();
  T.expect(page(T) === 0 && !!demo(T), 'with the page hidden the brief does not turn its pages');
  T.sandbox.document.hidden = false;
  if (T.handlers.visibilitychange) T.handlers.visibilitychange({});
  T.expect(page(T) === 0 && /class="fx-prog"/.test(demo(T)), 'back in sight it is still on page one, with its bar');
  T.runTimers();
  T.expect(page(T) === 1, 'and then it turns as before');
}
/* a brief left open over midnight: its Start is still the free run the button said */
{
  const c = { w: new Date(2026, 5, 10, 12).getTime() };
  const FD = class extends Date { constructor(...a) { if (a.length) super(...a); else super(c.w); } static now() { return c.w; } };
  const T = boot({ hash: '#sprint', store: mk({ shop: { id: 'plumbing' }, tri: { demo: { tri: 1, half: 1, call: 1 } } }), ext: EXT, globals: { Date: FD } });
  const X = T.sandbox.__d;
  T.click('tri-start', { daily: '1' }); T.click('tri-end');
  T.click('tri-type', { t: 'tri' }); T.click('tri-demo', { t: 'tri' });
  T.expect(/data-act="tri-demo-start">Start</.test(demo(T)) && Object.keys(T.saved().x.tri.days).length === 1, 'with the day played, the brief’s button says Start');
  c.w += 24 * 3600 * 1000;                                   // the brief stays open until the next day
  T.click('tri-demo-start');
  const r = X.app.tri;
  T.expect(!!r && r.active && r.type === 'tri' && r.daily === '' && Object.keys(T.saved().x.tri.days).length === 1, 'pressed the next morning it is a free run: the new day’s run is not spent by a button that said Start');
  T.click('tri-end'); T.click('tri-type', { t: 'tri' });
  T.expect(/data-act="tri-start" data-daily="1">Today’s run</.test(T.html()), 'and the first screen offers the new day’s run');
}
/* damaged saved data */
[{ tri: { demo: 'd' } }, { tri: { demo: ['tri'] } }, { tri: { demo: { tri: '<b>', half: 7, '__proto__': 1, call: true } } }].forEach((x, i) => {
  const T = boot({ hash: '#sprint', store: mk(Object.assign({ shop: { id: 'logic' } }, x)), ext: EXT, globals: MM });
  T.sane('damaged brief data ' + i);
  T.expect(!!demo(T) && T.sandbox.__d.data().demo.tri === 1 && (i < 2 || T.sandbox.__d.data().demo.call === 1) && ({}).tri === undefined, 'damaged brief data ' + i + ': the brief still opens, and only real flags are kept');
});
boot({}).done('tri-demo');
