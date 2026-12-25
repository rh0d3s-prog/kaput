/* v99: the staged verdict (a held beat before it, the proof line after it), Keep it safe (src/ext/z-keep.js) and a
   newcomer's Play (plNew, src/ext/play.js). Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const store = x => ({ 'kaput.v1': JSON.stringify({ sound: false, x: Object.assign({ shop: { id: 'auto' }, shell: { seen: 1 } }, x || {}) }) });
const EXT = 'window.__v = []; sfx.voice = function (n) { window.__v.push(n); return 1; }; window.__r = { sig: function () { return app.sig; }, screen: function () { return app.screen; }, last: function () { return app.fxBig; }, keep: function () { return app.keep; } };';
const MOTION = { matchMedia: () => ({ matches: false }) };
const jb = SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === 'g-crank'), null), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
const sel = T => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
const pick = (T, s) => { if (sel(T) !== s) T.click('sig-sel', { s }); };
const start = T => { T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.click('sig-drawer', { d: 'brief' }); };
const tests = T => v.line.forEach(a => { pick(T, 'p' + a.p); T.click('sig-' + a.k); });
const fix = (T, p, mode) => { pick(T, 'p' + p); T.click('sig-fix'); T.click('sig-mode', { mode }); T.click('sig-fix-yes'); };
const layer = T => T.els['fx-layer'];
const funnel = T => { const m = /<p class="sig-funnel( sure)?" role="img" aria-label="Possible causes left after each step: ([0-9, ]+)">/.exec(T.html()); return m ? { sure: !!m[1], seq: m[2].split(', ').map(Number) } : null; };

/* ---------- the proof line ---------- */
{
  const T = boot({ ext: EXT, store: store() });
  start(T);
  T.expect(!funnel(T), 'no proof line while the job is open');
  tests(T);
  T.expect(!funnel(T), 'nor after the tests, before the fix');
  fix(T, cul.p, cul.mode);
  const g = T.sandbox.__r.sig(), f = funnel(T);
  T.expect(g.G.solved && g.G.verdict === 'proven', 'the job is proven');
  T.expect(f && f.sure && f.seq[0] === g.G.hyps0 && f.seq[f.seq.length - 1] === 1, 'the result shows the causes left, from the start down to one: ' + (f && f.seq.join(' > ')));
  T.expect(f && f.seq.every((n, i) => i === 0 || n < f.seq[i - 1]), 'each number is smaller than the one before');
  T.expect((T.html().match(/<p class="sig-funnel/g) || []).length === 1, 'once');
  T.sane('result with the proof line');
  // A guess: fixed with other causes still fitting. Nothing narrowed, so there is no line to draw.
  const U = boot({ ext: EXT, store: store() });
  start(U); fix(U, cul.p, cul.mode);
  const gu = U.sandbox.__r.sig();
  U.expect(gu.G.solved && gu.G.verdict !== 'proven' && !(funnel(U) && funnel(U).sure), 'a lucky fix is not marked as sure');
  U.sane('result of a guess');
  // The customer's question comes first: the proof waits with the rest.
  const W = boot({ ext: EXT, store: store(), explain: 'manual' });
  start(W); tests(W); fix(W, cul.p, cul.mode);
  if (W.asking()) { W.expect(!funnel(W), 'not while the customer is asking'); W.explain(true); }
  W.expect(!!funnel(W), 'and there once the question is answered');
}

/* ---------- the held beat ---------- */
{
  const T = boot({ ext: EXT, globals: MOTION, store: store(), explain: 'manual' });
  start(T); tests(T);
  T.sandbox.__v.length = 0;
  fix(T, cul.p, cul.mode);
  const L = layer(T), vs = () => T.sandbox.__v;
  T.expect(L && !L.hidden && /fxl-hold/.test(L.className) && /fxl-wait/.test(L.innerHTML), 'after the fix the screen waits behind the veil');
  T.expect(vs().includes('big-hold') && !vs().includes('big-win'), 'the tick plays; the fanfare has not');
  T.expect(vs().join() === 'big-hold', 'nothing else sounds during the wait: ' + vs().join());
  T.expect(T.sandbox.__r.last().hold > 0 && T.sandbox.__r.last().hold <= 1500, 'the wait is short: ' + T.sandbox.__r.last().hold + ' ms');
  T.expect(T.sandbox.__r.sig().G.solved, 'the job itself is already decided: the wait is only the show');
  T.runTimers();
  T.expect(/fxl-win/.test(L.className) && vs().includes('big-win') && />Proven</.test(L.innerHTML), 'then the verdict lands');
  T.runTimers();
  T.expect(L.hidden && L.innerHTML === '', 'and the layer clears');
  // A wrong fix waits exactly as long, so the wait says nothing.
  const U = boot({ ext: EXT, globals: MOTION, store: store() });
  start(U);
  const g = U.sandbox.__r.sig(), wp = g.rig.parts.findIndex((p, i) => i !== cul.p && S.canFix(g.G, i));
  pick(U, 'p' + wp); U.click('sig-fix');
  const m = /data-act="sig-mode" data-mode="(\d+)"/.exec(U.html());
  U.sandbox.__v.length = 0;
  if (m) U.click('sig-mode', { mode: m[1] });
  U.click('sig-fix-yes');
  const LU = layer(U);
  U.expect(g.G.wrong === 1 && /fxl-hold/.test(LU.className) && U.sandbox.__r.last().hold === T.sandbox.__r.last().hold && !U.sandbox.__v.includes('big-no'), 'a wrong fix waits the same');
  U.expect(!/was fine|cost/i.test((U.els.toast || {}).textContent || ''), 'the toast about the wrong part waits too');
  U.runTimers();
  U.expect(/was fine|cost|not/i.test((U.els.toast || {}).textContent || ''), 'and comes with the verdict: ' + (U.els.toast || {}).textContent);
  U.expect(/fxl-no/.test(LU.className) && U.sandbox.__v.includes('big-no'), 'then Not it');
  // No motion: no wait.
  const W = boot({ ext: EXT, store: store() });
  start(W); tests(W); W.sandbox.__v.length = 0; fix(W, cul.p, cul.mode);
  W.expect(W.sandbox.__r.last().hold === 0 && W.sandbox.__v.includes('big-win') && !W.sandbox.__v.includes('big-hold'), 'with no motion the verdict lands at once');
  const X = boot({ ext: EXT, globals: MOTION, store: store({ ui: { motion: 'less' } }) });
  start(X); tests(X); X.sandbox.__v.length = 0; fix(X, cul.p, cul.mode);
  X.expect(X.sandbox.__r.last().hold === 0 && X.sandbox.__v.includes('big-win'), 'and with Motion on Less');
}

/* ---------- Keep it safe ---------- */
const rec = { stars: 2, total: 3, par: 3, verdict: 'proven' };
const jobs = n => { const o = {}; for (let i = 0; i < n; i++) o['j' + i] = rec; return o; };
const keepSheet = T => /data-dismissible="kp-close"/.test(T.html());
{
  let T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(4) } }) });
  T.expect(!keepSheet(T) && T.saved().x.keep === undefined, 'four jobs: not yet');
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(5) } }) });
  T.expect(keepSheet(T) && /Your 5 jobs/.test(T.html()) && T.has('kp-copy'), 'five jobs: Play says where the progress lives, once');
  T.expect(T.saved().x.keep.n === 5 && T.saved().x.keep.at > 0, 'that it was shown is saved');
  T.sane('Play with Keep it safe');
  const before = JSON.stringify(T.saved().x.signal);
  T.click('kp-close');
  T.expect(!keepSheet(T) && JSON.stringify(T.saved().x.signal) === before, 'the x closes it, nothing changed');
  T.click('go', { to: 'you' }); T.click('go', { to: 'home' });
  T.expect(!keepSheet(T), 'it does not come back in the same visit');
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(5) } }) });
  T.key('Escape'); T.expect(!keepSheet(T), 'Escape closes it');
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(5) } }) });
  T.handlers.click({ target: { closest: () => null } }); T.expect(!keepSheet(T), 'a click outside closes it');
  // Copy: the code goes to the clipboard, and the browser is asked to keep the storage.
  let copied = '', asked = 0;
  const nav = { clipboard: { writeText: t => { copied = t; return { then: f => f() }; } }, storage: { persist: () => { asked++; return { catch: () => {} }; } } };
  T = boot({ ext: EXT, keep: true, globals: { navigator: nav }, store: store({ signal: { jobs: jobs(6) } }) });
  T.click('kp-copy');
  T.expect(/^KPS1\./.test(copied) && asked === 1 && !keepSheet(T), 'Copy my progress code copies it, asks the browser to keep the storage, and closes');
  T.expect(/Progress code copied/.test(T.els.toast.textContent), 'and says so');
  // Shown before: not again until a month and ten more jobs.
  const day = 864e5, now = Date.now();
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(40) }, keep: { at: now - 5 * day, n: 5 } }) });
  T.expect(!keepSheet(T), 'five days later: quiet, however many jobs');
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(12) }, keep: { at: now - 40 * day, n: 5 } }) });
  T.expect(!keepSheet(T), 'a month later with seven more jobs: quiet');
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(15) }, keep: { at: now - 40 * day, n: 5 } }) });
  T.expect(keepSheet(T) && T.saved().x.keep.n === 15, 'a month and ten jobs later: once more');
  // Off by default in the harness, and damaged data.
  T = boot({ ext: EXT, store: store({ signal: { jobs: jobs(9) } }) });
  T.expect(!keepSheet(T), 'KP_FORCE off: never');
  for (const bad of ['x', 7, [], null, { at: 'soon', n: -4 }, { at: 1e99, n: 1e99 }, { __proto__: { at: 1 } }]) {
    T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(5) }, keep: bad }) });
    T.sane('Play with keep = ' + JSON.stringify(bad));
    T.expect(keepSheet(T), 'damaged keep data reads as never shown: ' + JSON.stringify(bad));
  }
}

/* ---------- a newcomer's Play ---------- */
{
  const T = boot({ ext: EXT, starter: true, store: store() });
  let h = T.html();
  T.expect(T.sandbox.__r.screen() === 'home', 'on Play');
  T.expect(/class="pl-hero/.test(h) && /data-act="sig-daily"/.test(h) && /data-act="shp-walk"/.test(h), 'a newcomer has the big card, today’s job and a walk-in');
  T.expect(!/data-act="tri-open"/.test(h) && !/data-to="full-/.test(h) && !/data-to="proj-/.test(h) && !/data-to="garage-daily"/.test(h) && !/class="pl-streak/.test(h), 'and not Sprint, timed jobs, projects, the other daily or the streak chip');
  T.expect(/Finish 3 more jobs and more ways to play join this page\./.test(h), 'a line says when they come');
  T.expect(/data-to="trades"/.test(h) && /data-to="work"/.test(h), 'nothing is locked: all shops and More ways to play are still there');
  T.sane('a newcomer’s Play');
  // Two proven: one to go. Three: the whole page.
  const two = { a1: rec, a2: rec }, three = { a1: rec, a2: rec, a3: rec };
  const U = boot({ ext: EXT, starter: true, store: store({ signal: { jobs: two } }) });
  U.expect(/Finish 1 more job and more ways/.test(U.html()), 'two proven: one more');
  const W = boot({ ext: EXT, starter: true, store: store({ signal: { jobs: three } }) });
  h = W.html();
  W.expect(/data-act="tri-open"/.test(h) && /class="pl-streak/.test(h) && !/class="pl-later"/.test(h), 'three finished: Sprint and the streak are on the page and the line is gone');
  // The starter bench switched off in Settings: the whole page at once.
  const X = boot({ ext: EXT, starter: true, store: store({ ui: { starter: 'off' } }) });
  X.expect(/data-act="tri-open"/.test(X.html()) && !/class="pl-later"/.test(X.html()), 'with the starter bench off, nothing waits');
}
boot({}).done('smoke-verdict');
