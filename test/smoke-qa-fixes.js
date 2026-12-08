// The QA pass of 2026-12-08, one check each so the fixes stay fixed: a guess never replaces a proof, toasts that
// land together are all kept, lessons pass only on a right answer, Write a scenario keeps a # inside a name and
// says when a story, a title or a board is over its limit, its scene, questions and how-it-works card reach the
// bench, a story naming the broken part is caught, Remix's Edit as text asks before it replaces text, and the trade
// words fit the small-engine, furnace-gas and kitchen parts.
'use strict';
const H = require('./harness.js');
const S = require('../src/signal.js'), K = require('../src/sheet.js');

let checks = 0, fails = 0;
function expect(ok, what) { checks++; if (!ok) { fails++; console.log('  FAIL: ' + what); } }
const EXT = 'window.__x = { app: app, better: better, sigBetter: sigBetter, toast: toast, acadPassed: acadPassed, tells: wsTellsCulprit, ws: wsState, wsLoad: wsLoad,' +
  ' kindFor: sigKindFor, modeName: sigModeName, typeName: sigTypeName };';

// 1. A result with proof is never replaced by a better-scored guess, and always replaces one without proof.
{
  const T = H.boot({ hash: '#home', ext: EXT }), X = T.sandbox.__x;
  const proof = { stars: 1, total: 9, verdict: 'proven' }, guess = { stars: 2, total: 3, verdict: 'hunch' };
  expect(!X.better(proof, guess), 'a 2-star hunch does not replace a 1-star proof');
  expect(X.better(guess, proof), 'a 1-star proof replaces a 2-star hunch');
  expect(!X.sigBetter(Object.assign({ fair: 30, bill: 50 }, proof), Object.assign({ fair: 30, bill: 20 }, guess)), 'nor by the bill');
  expect(X.better({ stars: 2, total: 5 }, { stars: 3, total: 9 }), 'results with no verdict still go by stars');
  // 2. Two toasts in the same moment are both shown.
  X.toast('Medal: Bronze.'); X.toast('Rank: Apprentice.');
  expect(/Medal: Bronze\..*Rank: Apprentice\./.test(X.app.toast), 'a medal and a rank toast stay on screen together');
  // 3. A lesson is passed by a right answer only.
  expect(X.acadPassed({ stars: 2, verdict: 'hunch' }) && X.acadPassed({ stars: 3, verdict: 'proven' }), 'a hunch or a proof passes a lesson');
  expect(!X.acadPassed({ stars: 2, verdict: 'misdiagnosed' }) && !X.acadPassed({ stars: 1, verdict: 'false-alarm' }) && !X.acadPassed({ stars: 1, verdict: 'comeback' }),
    'a wrong diagnosis, a false alarm or a comeback does not');
}
// 4. The scenario reader.
{
  const named = K.TEMPLATE.replace(/Ext cord/g, 'Cord #2').replace('title: Garage fridge runs warm', 'title: Fridge #2 runs warm');
  const r = K.read(named);
  expect(r.ok && r.rig.parts.some(p => p.n === 'Cord #2') && r.rig.title === 'Fridge #2 runs warm', 'a # inside a name or a title is kept');
  expect(K.read('# a note\n' + K.TEMPLATE).ok, 'a line that starts with # is still a note');
  const long = K.read(K.TEMPLATE.replace(/^story: .*$/m, 'story: ' + 'The fridge runs warm. '.repeat(12)));
  // Since 2026-12-08 (AI answers run long) the whole sentences past 200 open the scene: nothing is lost, and it is said.
  expect(long.ok && long.doc.story.length <= 200 && /^The fridge runs warm\./.test(long.doc.scene) && (long.doc.story + ' ' + long.doc.scene.slice(0, long.doc.scene.indexOf(' A detached'))).replace(/\s+/g, ' ').trim() === ('The fridge runs warm. '.repeat(12)).trim() &&
    long.doc.notes.some(n => /story was \d+ characters/.test(n)), 'a story over 200 characters keeps every sentence, moves the last ones to the scene, and says so');
  const oneLong = K.read(K.TEMPLATE.replace(/^story: .*$/m, 'story: ' + 'very '.repeat(50) + 'warm'));
  expect(!oneLong.ok && oneLong.errors.some(e => /story is \d+ characters/.test(e.msg)), 'a story that is one sentence over 200 is said, not cut');
  const big = K.read(K.TEMPLATE.replace('fault:', Array.from({ length: 20 }, (_, i) => '  Lamp ' + i + ' = light, fed by Garage outlet').join('\n') + '\nfault:'));
  expect(!big.ok && big.errors.some(e => /has \d+ parts\. The most is 24/.test(e.msg)), 'a board over 24 parts names the limit');
  expect(r.rig.questions === 1 && S.questionsOf(r.rig) === 1, 'the ask line makes a question the bench can ask');
}
// 5. Write a scenario: a story naming the broken part is caught; scene, question and card reach the bench.
{
  const T = H.boot({ hash: '#write', ext: EXT }), X = T.sandbox.__x;
  const bad = K.read(K.TEMPLATE.replace(/^story: .*$/m, 'story: The ext cord feels warm and the fridge runs warm.'));
  expect(X.tells(bad) === 'Ext cord', 'the check finds the broken part named in the story');
  expect(X.tells(K.read(K.TEMPLATE)) === '', 'and stays quiet on the template');
  T.input('ws-text', K.TEMPLATE); T.click('ws-check'); T.click('ws-play');
  const g = X.app.sig;
  expect(g && /detached garage/.test(g.scene) && g.questions.length === 1, 'the scene and the question reach the bench');
  T.click('sig-drawer-close');
  T.click('sig-sel', { s: 'p' + g.cul.p }); T.click('sig-fix'); T.click('sig-mode', { mode: g.cul.mode }); T.click('sig-fix-yes');
  expect(g.G.solved && T.has('fr-card'), 'the solved scenario offers its how-it-works card');
  T.click('fr-card');
  expect(/Why a fridge needs a good outlet/.test(T.html()), 'and the card is the scenario\'s own');
  expect(!Object.keys((T.saved().x.frame || {}).fm || {}).some(k => k === '' || k === 'undefined'), 'nothing is saved to the field manual for it');
}
// 6. Remix's Edit as text asks before replacing text already in Write a scenario.
{
  const T = H.boot({ hash: '#write', ext: EXT }), X = T.sandbox.__x;
  T.input('ws-text', 'title: Mine\n');
  const st = X.ws();
  expect(st.text === 'title: Mine\n', 'the player has text in Write a scenario');
  // wsLoad is what rx-text now calls: it must not replace without asking.
  X.wsLoad('title: From a remix\n', 'note');
  expect(st.text === 'title: Mine\n' && st.sheet === 'replace', 'loading other text asks first and keeps the player\'s');
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/ext/svc-remix.js'), 'utf8');
  const rx = src.slice(src.indexOf("ACT['rx-text']"), src.indexOf("ACT['rx-save']"));
  expect(/wsLoad\(out\.text/.test(rx) && !/wsSetText\(/.test(rx), 'Remix Edit as text goes through wsLoad');
}
// 7. Trade words: small engines, furnace gas, kitchen parts.
{
  const T = H.boot({ hash: '#home', ext: EXT }), X = T.sandbox.__x;
  expect(X.typeName('car', 'load', { n: 'Engine', t: 'load' }) === 'Engine', 'a small engine is an Engine, not a starter');
  expect(X.modeName('car', 0, { n: 'Engine', t: 'load' }) === 'Seized', 'and it seizes, not opens');
  expect(X.typeName('hvac', 'meter', { n: 'Gas gauge', t: 'meter' }) === 'Gas gauge', 'the furnace gas gauge is a gas gauge');
  expect(X.typeName('car', 'meter', { n: 'Primer bulb', t: 'meter' }) === 'Primer bulb', 'the primer bulb is a primer bulb');
  expect(X.typeName('kitchen', 'supply', { n: 'Kettle', t: 'supply' }) === 'Kettle', 'a kettle is a kettle, not a dish');
}
// 8. The shell: names of Object.prototype are not screens; Erase progress keeps the player's settings.
{
  const T = H.boot({ hash: '#home', ext: EXT }), X = T.sandbox.__x;
  for (const h of ['#constructor', '#valueOf', '#__proto__', '#hasOwnProperty', '#toString']) {
    let ok = true;
    try { T.hash(h); } catch (e) { ok = false; }
    expect(ok && X.app.screen === 'home' && !/\[object /.test(T.html()), h + ' opens Today, not a blank or broken page');
    T.hash('#learn');
  }
  const B = H.boot({ hash: '#settings', store: { 'kaput.v1': JSON.stringify({ sound: false, x: { ui: { motion: 'less', music: 20 }, shell: { seen: 1 }, shop: { id: 'auto' } } }) } });
  B.click('set-erase'); B.click('set-erase');
  const s = B.saved();
  expect(s.sound === false && s.x.ui && s.x.ui.motion === 'less' && s.x.ui.music === 20 && !(s.x.shop && s.x.shop.id), 'Erase progress clears progress and keeps sound, motion and music');
}
console.log('smoke-qa-fixes: ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
