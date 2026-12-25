/* Impact (src/ext/svc-impact.js): the big moments over the whole screen. A wrong fix slams, a proven job stamps with
   confetti sized to its stars, a hunch is plainly smaller, each once; Motion: Less keeps the sound and drops the
   layer; rewards have sounds of their own. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const SY = require('../src/synth.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const { boot } = require('./harness.js');

const EXT = 'window.__v = []; window.__vc = []; sfx.voice = function (n, c) { window.__v.push(n); window.__vc.push(c); return 1; }; window.__i = { big: fxBig, moment: fxBigMoment, last: function () { return app.fxBig; }, words: FXB_WORDS, ms: FXB_MS, buzz: FX_BUZZ, sfx: sfx };';
const MOTION = { matchMedia: () => ({ matches: false }) };
const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
function player(T) {
  const sel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  return a => {
    if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
    if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
    if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
    pick('p' + a.p); T.click('sig-' + a.k);
  };
}
const layer = T => T.els['fx-layer'];
const voicesIn = SY.voices();

// ---- the voices exist and end ----
{
  const T = boot({ ext: EXT, globals: MOTION });
  for (const v of ['big-win', 'big-hunch', 'big-no', 'big-bust', 'rank-up', 'streak', 'coin', 'medal']) T.expect(T.sandbox.window.KaputSynth.voices().includes(v), 'the synth has the voice ' + v);
  T.expect(!voicesIn.includes('big-win'), 'they are added by the game, not the engine of sound');
  const I = T.sandbox.__i;
  T.expect(['rank', 'streak', 'coin', 'medal'].every(k => typeof I.sfx[k] === 'function'), 'each reward has its own sound');
  T.expect(Object.keys(I.ms).every(k => I.ms[k] <= 2200), 'no moment holds the screen for more than about two seconds');
}

// ---- the moments, called directly ----
{
  const T = boot({ ext: EXT, globals: MOTION, hash: '#home' });
  const I = T.sandbox.__i, L = () => layer(T), v = () => T.sandbox.__v, before = T.html();
  let d = I.big('win', { stars: 3 });
  T.expect(d.m === 'win' && d.stars === 3 && d.word === 'Proven', 'a three-star win');
  T.expect(L() && !L().hidden && /fxl-win s3/.test(L().className) && (L().innerHTML.match(/class="fxl-c /g) || []).length === 44 && /fxl-rays/.test(L().innerHTML) && />Proven<\/b><i>★★★<\/i>/.test(L().innerHTML), 'the full show: rays, 44 pieces, the word and three stars');
  T.expect(v()[v().length - 1] === 'big-win' && T.sandbox.__vc[T.sandbox.__vc.length - 1] === 24, 'its fanfare is told the stars');
  d = I.big('win', { stars: 1 });
  T.expect((L().innerHTML.match(/class="fxl-c /g) || []).length === 14 && !/fxl-rays/.test(L().innerHTML) && /<i>★<\/i>/.test(L().innerHTML), 'one star is a smaller show, with no rays');
  d = I.big('win', { stars: 99 });
  T.expect(d.stars === 3, 'a bad count is clamped');
  d = I.big('win', {});
  T.expect(d.stars === 1, 'and no count is one');
  d = I.big('hunch');
  T.expect(d.word === 'Fixed' && (L().innerHTML.match(/class="fxl-c /g) || []).length === 6 && !/★/.test(L().innerHTML) && v()[v().length - 1] === 'big-hunch', 'a hunch is plainly less than a win');
  d = I.big('no');
  T.expect(d.word === 'Not it' && /fxl-no/.test(L().className) && !/fxl-c /.test(L().innerHTML) && v()[v().length - 1] === 'big-no', 'a wrong fix: the word, a red edge, no confetti');
  d = I.moment('hunch', { G: { solved: true, verdict: 'cleared-hunch' } });
  T.expect(d.m === 'hunch' && d.word === 'Signed off', 'a sign-off on a hunch is not stamped Fixed');
  d = I.moment('no', { G: { solved: true, wrong: 1, verdict: 'false-alarm' } });
  T.expect(d.m === 'no' && d.word === 'False alarm', 'a false alarm is stamped as one');
  T.runTimers();
  d = I.big('bust');
  T.expect(d.word === 'Job lost'&& /fxl-bust/.test(L().className) && v()[v().length - 1] === 'big-bust', 'a lost job');
  d = I.big('flash');
  T.expect(d.word === '' && !/fxl-word/.test(L().innerHTML), 'a flash has no word');
  T.expect(I.big('win', { stars: 3, word: '<img src=x onerror=1>' }) && !/<img/.test(L().innerHTML), 'a word is escaped');
  T.expect(I.big('nonsense') === null && I.big('__proto__') === null && I.big('constructor') === null, 'an unknown moment is nothing');
  T.runTimers();
  T.expect(L().hidden && L().innerHTML === '' && L().className === 'fxl', 'the layer clears itself');
  T.expect(T.html() === before, 'and the screen under it never changed');
  T.sane('after the moments');
}

// ---- Motion: Less, and a device that asks for less: the sound, no layer ----
{
  const T = boot({ ext: EXT, globals: MOTION, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { ui: { motion: 'less' } } }) } });
  const d = T.sandbox.__i.big('win', { stars: 3 });
  T.expect(d && d.stars === 3 && T.sandbox.__v.includes('big-win') && (!layer(T) || !layer(T).innerHTML), 'Motion: Less plays the sound and draws nothing');
  const U = boot({ ext: EXT, globals: { matchMedia: () => ({ matches: true }) } });
  U.sandbox.__i.big('no');
  U.expect(U.sandbox.__v.includes('big-no') && (!layer(U) || !layer(U).innerHTML), 'so does a device that asks for less motion');
  const V = boot({ ext: EXT });
  V.sandbox.__i.big('bust');
  V.expect(!layer(V) || !layer(V).innerHTML, 'and a browser that cannot say');
}

// ---- in a job: a wrong fix, then the proof ----
{
  const T = boot({ ext: EXT, globals: MOTION });
  const I = T.sandbox.__i, doAct = player(T), count = n => T.sandbox.__v.filter(x => x === n).length;
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' });
  T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  T.expect(!I.last(), 'opening a job is no big moment');
  const wrongP = jb.rig.parts.findIndex((p, i) => i !== cul.p && p.t !== 'load' && p.t !== 'meter' && p.t !== 'source');
  doAct({ k: 'fix', p: wrongP, mode: 0 });
  T.expect(/fxl-hold/.test(layer(T).className) && count('big-no') === 0, 'the fix is held for a beat first (v99)');
  T.runTimers();
  T.expect(I.last() && I.last().m === 'no' && count('big-no') === 1 && /fxl-no/.test(layer(T).className), 'a wrong fix slams once');
  T.sane('wrong fix, layer up');
  T.runTimers(); doAct({ k: 'meter', p: 0 });
  T.expect(count('big-no') === 1, 'and the next press does not repeat it');
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  T.runTimers();
  const end = I.last();
  T.expect(end && (end.m === 'win' || end.m === 'hunch') && count('big-win') + count('big-hunch') === 1, 'the fix lands the big moment at once, and once: ' + JSON.stringify(end));
  T.expect(end.m !== 'win' || (end.stars >= 1 && end.stars <= 3 && end.stars === (T.html().match(/class="fx-star"/g) || []).length), 'sized to the stars on the result');
  T.sane('job won, layer up');
  // Whatever comes next (the customer's question, Details) never replays it.
  T.runTimers();
  if (/data-act="fr-skip"/.test(T.html())) T.click('fr-skip');
  T.runTimers(); T.click('sig-details'); T.runTimers(); T.click('sig-details-close');
  T.expect(count('big-win') + count('big-hunch') === 1 && count('big-no') === 1, 'nothing after the result replays a moment');
  T.sane('after the result');
}
boot({}).done('impact');
