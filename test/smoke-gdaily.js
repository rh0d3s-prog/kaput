/* The Garage daily (src/ext/gdaily.js): before it opens; a day built off the click path; played and recorded once,
   with a streak; past days as practice that record nothing; its tile on Play; the streak's rules; damaged saves. Build first. */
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
  T.expect(T.html().includes('<span class="chip">No streak yet</span>') && !T.has('gd-play'), 'with no streak yet and no car to take');
  T.sane('before');
}

/* ---------- a real day ---------- */
{
  const T = boot({ globals: { Date: at(2026, 12, 4) } }), want = K.dailyJob('car', '2026-12-04');
  T.hash('#garage-daily');
  T.expect(T.html().includes('Preparing today'), 'the screen says it is preparing before it builds the day');
  T.runTimers();
  let h = T.html();
  T.expect(h.includes('<h2>' + esc(want.rig.title) + '</h2>') && h.includes('par ' + want.par), 'the day is the pinned daily: ' + want.rig.title);
  T.expect(/data-key="2026-12-03" disabled/.test(h) && h.includes('Preparing…'), 'today is built first: its car is up while the past days are still being prepared');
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
  for (let i = 0; i < 6; i++) T.runTimers();                 // the past days are built one to a timer
  T.expect(!/data-key="2026-12-0[123]" disabled/.test(T.html()) && !T.html().includes('Preparing…'), 'then every past day is ready, and the screen says so');
  const before = JSON.stringify(T.saved().x.gdaily);
  T.click('gd-play', { key: '2026-12-03' });
  T.expect(T.html().includes('Garage daily · 2026-12-03 · practice'), 'a past day plays as practice');
  const v3 = S.validate(K.dailyJob('car', '2026-12-03').rig, 400000), c3 = S.culprit(v3.C);
  v3.line.concat([c3 ? { k: 'fix', p: c3.p, mode: c3.mode } : { k: 'signoff' }]).forEach(a => doAct(T, a));
  T.expect(JSON.stringify(T.saved().x.gdaily) === before, 'practice records nothing');
  T.click('sig-leave');
  T.sane('after');
}

/* ---------- the screen left open over midnight ---------- */
{
  const c = { AT: new Date(2026, 11, 4, 23, 58, 0).getTime() };
  const FD = class extends Date { constructor(...a) { if (a.length) super(...a); else super(c.AT); } static now() { return c.AT; } };
  const T = boot({ globals: { Date: FD }, ext: 'window.__g = { sig: function () { return app.sig; }, screen: function () { return app.screen; } };' });
  T.hash('#garage-daily'); T.runTimers();
  T.expect(/data-act="gd-play" data-key="2026-12-04">Take today’s car</.test(T.html()), 'before midnight the button is for the 4th');
  c.AT = new Date(2026, 11, 5, 0, 1, 0).getTime();
  T.click('gd-play', { key: '2026-12-04' });
  T.expect(!T.sandbox.__g.sig() && T.sandbox.__g.screen() === 'garage-daily' && /new day/.test((T.els.toast && T.els.toast.textContent) || ''), 'pressed after midnight it starts nothing and says a new day has started');
  T.runTimers();
  T.expect(/data-act="gd-play" data-key="2026-12-05">Take today’s car</.test(T.html()) && !((T.saved() || {}).x || {}).gdaily, 'the screen is drawn for the 5th, with nothing recorded');
  T.click('gd-play', { key: '2026-12-05' });
  T.expect(T.sandbox.__g.sig() && T.sandbox.__g.sig().src.key === '2026-12-05' && T.sandbox.__g.sig().src.practice === false, 'and the new day’s car is the real try');
  T.sane('over midnight');
}

/* ---------- the Garage daily tile on Play, for the Automotive shop ---------- */
{
  const tile = T => (/<button class="pl-tile[^>]*data-to="garage-daily"[\s\S]*?<\/button>/.exec(T.html()) || [''])[0];
  const st = g => ({ 'kaput.v1': JSON.stringify({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, gdaily: g } }) });
  const T = boot({ hash: '#home', globals: { Date: at(2026, 12, 4) }, store: st({ days: { '2026-12-04': { stars: 2, total: 3, par: 3, bill: 0, verdict: 'proven', share: '' } }, best: 1 }) });
  T.expect(/Garage daily/.test(tile(T)) && /aria-label="2 of 3 stars"/.test(tile(T)), 'on Play the Garage daily tile carries the stars of a day already played');
  T.sane('play, garage daily played');
  const N = boot({ hash: '#home', globals: { Date: at(2026, 12, 4) }, store: st({ days: {}, best: 0 }) });
  N.expect(/Garage daily/.test(tile(N)) && !/of 3 stars/.test(tile(N)), 'and none before the day is played');
  const B = boot({ hash: '#home', globals: { Date: at(2026, 12, 4) }, store: st(5) });
  B.expect(/Garage daily/.test(tile(B)) && !/of 3 stars/.test(tile(B)), 'a damaged save still draws the tile');
  B.sane('play, garage daily damaged');
}

/* ---------- the streak: a day lost ends it, any solved day keeps it, a day not yet played leaves it standing ---------- */
{
  const R = boot({ globals: { Date: at(2026, 12, 4) }, ext: 'window.__r = { streak: gdStreak };' });
  const run = (y, t) => { const days = { '2026-12-03': { verdict: y } }; if (t) days['2026-12-04'] = { verdict: t }; return R.sandbox.__r.streak({ days }, '2026-12-04'); };
  R.expect(run('proven', 'failed') === 0, 'today played and lost: the streak is over, not yesterday’s');
  R.expect(run('hunch', 'cleared') === 2 && run('proven', 'misdiagnosed') === 2, 'a day solved keeps the streak');
  R.expect(run('proven', 'false-alarm') === 0 && run('proven', 'comeback') === 0, 'a good part replaced, or a fix that came back, does not keep it');
  R.expect(run('proven', '') === 1, 'today not played yet: yesterday’s streak stands');
  R.expect(run('failed', '') === 0 && run('missed', 'proven') === 1 && run('gave-up', 'missed') === 0, 'a day not solved counts for nothing');
  const chip = (g, say) => {
    const C = boot({ globals: { Date: at(2026, 12, 4) }, store: { 'kaput.v1': JSON.stringify({ x: { gdaily: g } }) } });
    C.hash('#garage-daily');
    C.expect(C.html().includes('<span class="chip">' + say + '</span>'), 'the streak chip reads "' + say + '"');
  };
  chip({ days: {}, best: 3 }, 'No streak');
  chip({ days: {}, best: 0 }, 'No streak yet');
  chip({ days: { '2026-12-03': { stars: 2, verdict: 'proven' }, '2026-12-04': { stars: 1, verdict: 'hunch' } }, best: 2 }, '2 days in a row');
}

/* ---------- damaged saves ---------- */
[{ days: 'x' }, { days: { 'bad': 1, '2026-12-04': { stars: 9, verdict: 'nope', share: 7 } }, best: -3 }, 5, { days: { '2026-12-03': { stars: 2, verdict: ['proven'], total: -4, par: 'x', bill: 1e99 } }, best: 1e9 }].forEach((sh, i) => {
  const U = boot({ globals: { Date: at(2026, 12, 4) }, store: { 'kaput.v1': JSON.stringify({ x: { gdaily: sh } }) }, ext: 'window.__r = { data: gdData, streak: gdStreak };' });
  U.hash('#garage-daily'); U.runTimers();
  U.expect(/<h1 class="shell-title">Garage daily<\/h1>/.test(U.html()), 'damaged save ' + i + ': the screen opens');
  U.sane('damaged ' + i);
  const D = U.sandbox.__r.data(), d = D.days['2026-12-04'], y = D.days['2026-12-03'];
  if (i === 0 || i === 2) U.expect(Object.keys(D.days).length === 0 && D.best === 0, 'damaged save ' + i + ': reads as no days and no best');
  if (i === 1) {
    U.expect(!!d && d.stars === 3 && d.verdict === 'failed' && d.share === '' && d.total === 0 && d.par === 0 && d.bill === 0, 'damaged save 1: the day reads with its stars clamped to three, an unknown verdict as not solved, and no share text');
    U.expect(D.best === 0 && !('bad' in D.days) && Object.keys(D.days).length === 1, 'damaged save 1: a best below nothing is nothing, and a key that is no date is dropped');
    U.expect(U.sandbox.__r.streak(D, '2026-12-04') === 0 && U.html().includes('<span class="chip">No streak yet</span>') && /aria-label="3 of 3 stars"/.test(U.html()), 'damaged save 1: the page shows three stars and no streak');
  }
  if (i === 3) {
    U.expect(!!y && y.verdict === 'failed' && y.stars === 2 && y.total === 0 && y.par === 0 && y.bill === 0, 'damaged save 3: a verdict that is not a text is not solved, and numbers out of range are nothing');
    U.expect(D.best === 10000 && U.sandbox.__r.streak(D, '2026-12-04') === 0 && U.html().includes('<span class="chip">No streak</span>'), 'damaged save 3: the best is capped, and the day does not count toward a streak');
  }
});

/* ---------- a try finished days after it was started still counts the streak that ended on its day ---------- */
{
  const days = {};
  ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'].forEach(k => { days[k] = { stars: 2, total: 3, par: 3, bill: 0, verdict: 'proven', share: '' }; });
  const R = boot({ globals: { Date: at(2026, 12, 10) }, store: { 'kaput.v1': JSON.stringify({ x: { gdaily: { days, best: 4 } } }) }, ext: 'window.__r = { rec: gdRecord, data: gdData };' });
  R.sandbox.__r.rec({ src: { key: '2026-12-08' }, rig: { skin: 'electric' }, G: {} }, { stars: 2, total: 3, par: 3, verdict: 'proven' });
  R.expect(R.sandbox.__r.data().best === 5 && !!R.sandbox.__r.data().days['2026-12-08'], 'the 8th, solved on the 10th, makes five days in a row the best');
}

/* ---------- a late-finished try that joins the solved days before it to the solved days after it ---------- */
{
  const days = {};
  ['2026-12-07', '2026-12-09', '2026-12-10'].forEach(k => { days[k] = { stars: 2, total: 3, par: 3, bill: 0, verdict: 'proven', share: '' }; });
  const R = boot({ globals: { Date: at(2026, 12, 12) }, store: { 'kaput.v1': JSON.stringify({ x: { gdaily: { days, best: 2 } } }) }, ext: 'window.__r = { rec: gdRecord, data: gdData };' });
  R.sandbox.__r.rec({ src: { key: '2026-12-08' }, rig: { skin: 'electric' }, G: {} }, { stars: 2, total: 3, par: 3, verdict: 'proven' });
  R.expect(R.sandbox.__r.data().best === 4, 'the 8th, solved on the 12th, joins the 7th to the 9th and 10th: four days in a row is the best');
  const L = boot({ globals: { Date: at(2026, 12, 12) }, store: { 'kaput.v1': JSON.stringify({ x: { gdaily: { days, best: 2 } } }) }, ext: 'window.__r = { rec: gdRecord, data: gdData };' });
  L.sandbox.__r.rec({ src: { key: '2026-12-08' }, rig: { skin: 'electric' }, G: {} }, { stars: 0, total: 9, par: 3, verdict: 'failed' });
  L.expect(L.sandbox.__r.data().best === 2, 'the same day lost joins nothing: the best stays two');
}
const T = boot();
T.done('gdaily');