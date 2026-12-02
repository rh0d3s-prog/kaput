/* The Garage daily (src/ext/gdaily.js): before it opens; a day built off the click path; played and recorded once,
   with a streak; past days as practice that record nothing; the Today card; damaged saves. Build first. */
'use strict';
const S = require('../src/signal.js');
const K = require('../src/blocks.js');
const { boot } = require('./harness.js');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
function at(y, m, d) {
  const AT = new Date(y, m - 1, d, 10, 0, 0).getTime();
  return class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(AT); } static now() { return AT; } };
}
function sel(T) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(T, s) { if (sel(T) !== s) T.click('sig-sel', { s }); }
function doAct(T, a) {
  if (a.k === 'open') { pick(T, 'm' + a.m); T.click('sig-open'); return; }
  if (a.k === 'fix') { pick(T, 'p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'signoff') { T.click('sig-signoff'); T.click('sig-signoff-yes'); return; }
  pick(T, 'p' + a.p); T.click('sig-' + a.k);
}

/* ---------- before the first day ---------- */
{
  const T = boot({ globals: { Date: at(2026, 11, 29) } });
  T.hash('#garage-daily');
  T.expect(T.html().includes('Opens on December 1') && T.has('gd-random'), 'before December 1: the screen says when it opens, and offers a random garage job');
  T.expect(window_card(T).includes('Opens on December 1'), 'and so does the Today card');
  T.sane('before');
}
function window_card(T) { T.hash('#garage-daily'); const m = /<section class="tcard gd-today">[\s\S]*?<\/section>/.exec(T.html()); return m ? m[0] : ''; }

/* ---------- a real day ---------- */
{
  const T = boot({ globals: { Date: at(2026, 12, 4) } }), want = K.dailyJob('car', '2026-12-04');
  T.hash('#garage-daily');
  T.expect(T.html().includes('Preparing today'), 'the screen says it is preparing before it builds the day');
  T.runTimers();
  let h = T.html();
  T.expect(h.includes('<h2>' + esc(want.rig.title) + '</h2>') && h.includes('par ' + want.par), 'the day is the pinned daily: ' + want.rig.title);
  T.sane('day');
  T.click('gd-play', { key: '2026-12-04' });
  T.expect(T.html().includes('Garage daily · 2026-12-04') && !T.html().includes('practice'), 'it plays as today\'s daily, not practice');
  const v = S.validate(want.rig, 400000), cu = S.culprit(v.C);
  v.line.concat([cu ? { k: 'fix', p: cu.p, mode: cu.mode } : { k: 'signoff' }]).forEach(a => doAct(T, a));
  const rec = T.saved().x.gdaily.days['2026-12-04'];
  T.expect(rec && rec.stars >= 1 && /Kaput Garage daily 2026-12-04/.test(rec.share), 'the result is recorded with a share line');
  T.click('sig-leave');
  h = T.html();
  T.expect(/<h1 class="shell-title">Garage daily<\/h1>/.test(h) && h.includes('1 day in a row'), 'leaving returns to the daily, with a one-day streak');
  T.expect(T.has('gd-share') && h.includes('Practice run'), 'today now offers Copy result and a practice run');
  // Practice on a past day records nothing.
  T.runTimers();
  const before = JSON.stringify(T.saved().x.gdaily);
  T.click('gd-play', { key: '2026-12-03' });
  T.expect(T.html().includes('Garage daily · 2026-12-03 · practice'), 'a past day plays as practice');
  const v3 = S.validate(K.dailyJob('car', '2026-12-03').rig, 400000), c3 = S.culprit(v3.C);
  v3.line.concat([c3 ? { k: 'fix', p: c3.p, mode: c3.mode } : { k: 'signoff' }]).forEach(a => doAct(T, a));
  T.expect(JSON.stringify(T.saved().x.gdaily) === before, 'practice records nothing');
  T.click('sig-leave');
  T.sane('after');
}

/* ---------- the Today card ---------- */
{
  const T = boot({ globals: { Date: at(2026, 12, 4) }, ext: "ACT['t-card'] = function () { app.tcard = window.KaputGarageDaily.card(); };" });
  T.expect(typeof T.html === 'function', 'booted');
}

/* ---------- damaged saves ---------- */
[{ days: 'x' }, { days: { 'bad': 1, '2026-12-04': { stars: 9, verdict: 'nope', share: 7 } }, best: -3 }, 5].forEach((sh, i) => {
  const U = boot({ globals: { Date: at(2026, 12, 4) }, store: { 'kaput.v1': JSON.stringify({ x: { gdaily: sh } }) } });
  U.hash('#garage-daily'); U.runTimers();
  U.expect(/<h1 class="shell-title">Garage daily<\/h1>/.test(U.html()), 'damaged save ' + i + ': the screen opens');
  U.sane('damaged ' + i);
});

const T = boot();
T.done('gdaily');