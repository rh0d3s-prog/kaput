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
// The sounds that do not go through sfx.voice (the bench's own fanfare and buzzer) reach the synth directly: __plays
// lists every name asked of it. BUZZ adds a phone that can buzz: T.sandbox.__buzz() lists what it was asked to do.
const PLAYS = 'window.__plays = []; if (SYNTH) { var fxbTestPlay = SYNTH.play; SYNTH.play = function (n) { window.__plays.push(n); return fxbTestPlay.apply(this, arguments); }; }';
const BUZZ = () => { const log = []; return Object.assign({ navigator: { vibrate: p => { log.push(p); return true; } }, __buzz: () => log }, MOTION); };
const verdictPlays = T => T.sandbox.__plays.filter(n => n === 'proven' || n === 'hunch' || n === 'wrong');
// A key on the window, as the browser hands it to the listeners that hear it first. Returns what was done to it.
const winKey = (T, type, key, props) => {
  const ev = Object.assign({ key, stopped: 0, prevented: 0, target: { tagName: 'BODY', matches: () => false, closest: () => null }, stopPropagation() { ev.stopped++; }, preventDefault() { ev.prevented++; } }, props || {});
  if (typeof T.handlers['w:' + type] === 'function') T.handlers['w:' + type](ev);
  return ev.stopped + '/' + ev.prevented;
};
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
  const T = boot({ ext: EXT + PLAYS, globals: BUZZ(), store: store(), explain: 'manual' });
  start(T); tests(T);
  T.sandbox.__v.length = 0; T.sandbox.__plays.length = 0; T.sandbox.__buzz().length = 0;
  fix(T, cul.p, cul.mode);
  const L = layer(T), vs = () => T.sandbox.__v;
  T.expect(L && !L.hidden && /fxl-hold/.test(L.className) && /fxl-wait/.test(L.innerHTML), 'after the fix the screen waits behind the veil');
  T.expect(vs().includes('big-hold') && !vs().includes('big-win'), 'the tick plays; the fanfare has not');
  T.expect(vs().join() === 'big-hold', 'nothing else sounds during the wait: ' + vs().join());
  T.expect(T.sandbox.__r.last().hold > 0 && T.sandbox.__r.last().hold <= 1500, 'the wait is short: ' + T.sandbox.__r.last().hold + ' ms');
  T.expect(T.sandbox.__r.sig().G.solved, 'the job itself is already decided: the wait is only the show');
  // Nothing else tells it early either: the phone's buzz and the bench's own fanfare wait in the line with the rest.
  T.expect(T.sandbox.__buzz().length === 0, 'the phone does not buzz during the wait: ' + JSON.stringify(T.sandbox.__buzz()));
  T.expect(verdictPlays(T).length === 0, 'and the bench plays no fanfare or buzzer of its own: ' + verdictPlays(T).join());
  // The veil takes the taps; the keys of the wait are stopped on the window, before the page behind it hears them.
  T.expect(typeof T.handlers['w:keydown'] === 'function' && typeof T.handlers['w:keyup'] === 'function', 'keys are heard on the window');
  const held = ['Escape', 'Enter', ' ', 'n'].map(k => winKey(T, 'keydown', k)).concat(winKey(T, 'keyup', 'Enter')).join(' ');
  T.expect(held === '1/1 1/1 1/1 1/0 1/1', 'during the wait a key goes no further, and Escape, Enter and Space do nothing of their own (stopped/prevented): ' + held);
  const own = [{ ctrlKey: true }, { altKey: true }, { metaKey: true }].map(p => winKey(T, 'keydown', 'r', p)).join(' ');
  T.expect(own === '0/0 0/0 0/0', 'a key with Ctrl, Alt or the command key stays the browser’s: ' + own);
  T.runTimers();
  T.expect(/fxl-win/.test(L.className) && vs().includes('big-win') && />Proven</.test(L.innerHTML), 'then the verdict lands');
  T.expect(T.sandbox.__buzz().length >= 1, 'and the buzz comes with it: ' + JSON.stringify(T.sandbox.__buzz()));
  T.expect(winKey(T, 'keydown', 'Escape') === '0/0' && winKey(T, 'keyup', 'n') === '0/0', 'once the wait is over the keys are the page’s again');
  T.runTimers();
  T.expect(L.hidden && L.innerHTML === '', 'and the layer clears');
  // Left during the wait: the veil lifts, and no verdict is stamped or played over the screen the player went to.
  const Y = boot({ ext: EXT + PLAYS, globals: BUZZ(), store: store(), explain: 'manual' });
  start(Y); tests(Y); Y.sandbox.__v.length = 0; Y.sandbox.__plays.length = 0; Y.sandbox.__buzz().length = 0;
  fix(Y, cul.p, cul.mode);
  const LY = layer(Y);
  Y.expect(/fxl-hold/.test(LY.className), 'the wait began');
  Y.hash('#home');
  Y.expect(Y.sandbox.__r.screen() === 'home', 'the player left during the wait');
  Y.runTimers();
  Y.expect(LY.hidden && LY.innerHTML === '' && !/fxl-(hold|win)/.test(LY.className), 'the veil is gone and nothing is stamped on the other screen: ' + LY.className);
  Y.expect(!Y.sandbox.__v.includes('big-win'), 'and the fanfare does not play there');
  Y.expect(verdictPlays(Y).length === 0 && !Y.sandbox.__v.some(n => /^win-/.test(n)), 'nor the bench’s own fanfare, which waited in the line: ' + verdictPlays(Y).concat(Y.sandbox.__v).join());
  Y.expect(Y.sandbox.__buzz().length === 0, 'and the phone does not buzz there: ' + JSON.stringify(Y.sandbox.__buzz()));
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
  // A wrong fix walked away from: the buzzer and the buzz are let go; the toast stays, since the part is still billed.
  const Z = boot({ ext: EXT + PLAYS, globals: BUZZ(), store: store() });
  start(Z);
  const gz = Z.sandbox.__r.sig(), wz = gz.rig.parts.findIndex((p, i) => i !== cul.p && S.canFix(gz.G, i));
  pick(Z, 'p' + wz); Z.click('sig-fix');
  const mz = /data-act="sig-mode" data-mode="(\d+)"/.exec(Z.html());
  if (mz) Z.click('sig-mode', { mode: mz[1] });
  Z.sandbox.__v.length = 0; Z.sandbox.__plays.length = 0; Z.sandbox.__buzz().length = 0;
  Z.click('sig-fix-yes');
  Z.expect(gz.G.wrong === 1 && /fxl-hold/.test(layer(Z).className), 'a wrong fix: the wait began');
  Z.hash('#home');
  Z.runTimers();
  Z.expect(Z.sandbox.__r.screen() === 'home' && layer(Z).hidden, 'left during the wait of a wrong fix: the veil is gone');
  Z.expect(verdictPlays(Z).length === 0 && !Z.sandbox.__v.includes('big-no'), 'the buzzer does not play over the other screen: ' + verdictPlays(Z).concat(Z.sandbox.__v).join());
  Z.expect(Z.sandbox.__buzz().length === 0, 'and the phone does not buzz there: ' + JSON.stringify(Z.sandbox.__buzz()));
  Z.expect(/was fine|cost|not/i.test((Z.els.toast || {}).textContent || ''), 'the toast about the part still comes: ' + (Z.els.toast || {}).textContent);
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
  T.click('go', { to: 'you' }); T.click('go', { to: 'home' });
  T.expect(!keepSheet(T), 'left open and walked away from: closed, not open again on the next visit to Play');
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
  // A stamp after now, or a count above the real one, is not a showing: the sheet still comes back.
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(60) }, keep: { at: 9e14, n: 5 } }) });
  T.expect(keepSheet(T) && T.saved().x.keep.at < now + day, 'a stamp far in the future: read as never shown');
  T = boot({ ext: EXT, keep: true, store: store({ signal: { jobs: jobs(60) }, keep: { at: now - 40 * day, n: 9999999 } }) });
  T.expect(keepSheet(T) && T.saved().x.keep.n === 60, 'a count above the real one: read as none');
  // A panel in the way on the first draw does not spend the decision: it is made on the first draw without one.
  T = boot({ ext: EXT, keep: true, hash: '#start', store: store({ signal: { jobs: jobs(5) } }) });
  T.click('start-trade');
  T.expect(!keepSheet(T) && T.html().includes('data-act="shop-set"') && T.saved().x.keep === undefined, 'behind the shop picker: not yet, and nothing saved');
  T.click('shop-close');
  T.expect(keepSheet(T) && T.saved().x.keep.n === 5, 'once the picker is closed: shown');
  // Welcome back is due on the same visit (five jobs, back after five days): one sheet at a time, Welcome back first.
  const ago = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const away = {}; away[ago(5)] = { j: 1 };
  T = boot({ ext: EXT, keep: true, hash: '#home', store: store({ signal: { jobs: jobs(5) }, shift: { pts: 200, seeded: 1, days: away } }) });
  T.expect(/Welcome back/.test(T.html()) && !keepSheet(T) && T.saved().x.keep === undefined, 'with Welcome back up: Keep it safe waits, and nothing is saved for it');
  T.sane('Play with Welcome back, Keep it safe waiting');
  T.click('wb-close');
  T.expect(!/Welcome back/.test(T.html()) && keepSheet(T) && T.saved().x.keep.n === 5, 'once Welcome back is closed: shown, and only then noted');
  // The first-time look around is due (five lessons done, none of them a job outside the Academy): the tour first.
  const lessons = {}; SC.sets().find(s => s.id === 'academy').jobs.slice(0, 5).forEach(j => { lessons[j.id] = rec; });
  T = boot({ ext: EXT, keep: true, starter: true, walk: true, hash: '#home', store: store({ signal: { jobs: lessons } }) });
  T.expect(/class="walk-card"/.test(T.html()) && !keepSheet(T) && T.saved().x.keep === undefined, 'with the look around up: Keep it safe waits');
  T.click('walk-close');
  T.expect(!/class="walk-card"/.test(T.html()) && keepSheet(T) && T.saved().x.keep.n === 5, 'once the look around is closed: shown');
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
  // A walk-in keeps no result of its own: the ones fixed count from the log, the ones not fixed do not.
  const walk = st => ({ k: 'service', id: 'Automotive walk-in', at: 1, s: st ? 1 : 0, p: st ? 1 : 0, c: 3, par: 3, st: st, co: 0, h: 0 });
  const logged = lines => ({ 'kaput.v1': JSON.stringify({ sound: false, log: lines, x: { shop: { id: 'auto' }, shell: { seen: 1 } } }) });
  const Y = boot({ ext: EXT, starter: true, store: logged([walk(3), walk(0), walk(1), { k: 'service', id: 'Easy service job', st: 3 }, null, 'x']) });
  Y.expect(/Finish 1 more job and more ways/.test(Y.html()), 'two walk-ins fixed: one more');
  const Z = boot({ ext: EXT, starter: true, store: logged([walk(3), walk(2), walk(1)]) });
  Z.expect(/data-act="tri-open"/.test(Z.html()) && !/class="pl-later"/.test(Z.html()), 'three walk-ins fixed: the whole page');
  // The log keeps 400 lines: three fixed walk-ins that have fallen off a full log do not make the player new again.
  const other = { k: 'service', id: 'Automotive checkup', at: 1, s: 0, p: 0, c: 3, par: 3, st: 0, co: 0, h: 0 }, full = [];
  for (let i = 0; i < 400; i++) full.push(other);
  const V = boot({ ext: EXT, starter: true, store: logged(full) });
  V.expect(/data-act="tri-open"/.test(V.html()) && !/class="pl-later"/.test(V.html()), 'a full log: the whole page stays');
  const V2 = boot({ ext: EXT, starter: true, store: logged(full.slice(0, 399)) });
  V2.expect(/class="pl-later"/.test(V2.html()), 'a log one short of full with no job fixed: still the newcomer’s page');
  // The starter bench switched off in Settings: the whole page at once.
  const X = boot({ ext: EXT, starter: true, store: store({ ui: { starter: 'off' } }) });
  X.expect(/data-act="tri-open"/.test(X.html()) && !/class="pl-later"/.test(X.html()), 'with the starter bench off, nothing waits');
}
boot({}).done('smoke-verdict');
