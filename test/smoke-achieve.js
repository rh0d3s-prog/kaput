/* Achievements v2 (src/ext/achieve.js): medals earned by how service jobs are played, tiers, surprises shown as
   silhouettes until earned, and damaged saved data. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const { boot } = require('./harness.js');

const SAVE_KEY = (/var SAVE_KEY = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '..', 'src', 'ui1.js'), 'utf8')) || [])[1];
// Midday, always: a run between midnight and five would earn the Night shift surprise and change the counts below.
const NOON = (() => { const d = new Date(); d.setHours(12, 0, 0, 0); return d.getTime(); })();
class Noon extends Date { constructor(...a) { if (a.length) super(...a); else super(NOON + (Date.now() - START)); } static now() { return NOON + (Date.now() - START); } }
const START = Date.now();
const T = boot({ globals: { Date: Noon } });
function sel() { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(s) { if (sel() !== s) T.click('sig-sel', { s }); }
function doAct(a) {
  if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
  if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick('p' + a.p); T.click('sig-' + a.k);
}
const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
const ach = () => T.saved().x.ach || { got: {}, n: {} };

/* ---------- the screen, before anything is earned ---------- */
T.hash('#achievements');
let h = T.html();
T.expect(/<h1>Achievements<\/h1>/.test(h) && /0 of \d+ medals/.test(h), 'the screen opens with nothing earned');
T.expect((h.match(/class="ach-item ach-hidden"/g) || []).length === 8 && h.includes('Some fixes do not last.'), 'surprises show as silhouettes with their hints');
T.expect(!h.includes('Back again') && !h.includes('Night shift'), 'a surprise keeps its name until earned');
T.sane('achievements empty');
T.hash('#service');
T.expect(T.index().includes('data-to="achievements"'), 'a section card links to the achievements');

/* ---------- a clean proof: on par or better, a fair bill, a good ear, a manual check, an About page ---------- */
{
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  T.click('sig-job', { set: 'garage', id: 'g-crank' });
  const starter = jb.rig.parts.findIndex(p => p.n === 'Starter');
  pick('p' + starter); T.click('sig-listen');
  T.click('sig-info');
  T.expect(Object.keys(ach().parts || {}).length === 1, 'opening About on a part counts it for Reads the manual');
  pick('p0');
  T.expect(Object.keys(ach().parts || {}).length === 2, 'each part looked at with About open counts once');
  pick('p0'); pick('p0');
  T.expect(Object.keys(ach().parts || {}).length === 2, 'looking at the same part again does not count twice');
  T.click('sig-info');
  T.click('sig-manual'); T.click('sig-manual');
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  const A = ach(), G = S.replay(v.C, v.line);
  T.expect(A.n.ear === 1 && A.n.manualJobs === 1, 'the proof counts the listen and the manual check');
  T.expect((G.tests === v.par ? A.n.onPar === 1 : A.n.underPar === 1), 'on par, or under it, is counted');
  T.expect(A.n.fairBill === 1 && A.got['fair-bill'] && A.got['fair-bill'].t === 1, 'a fair bill earns bronze at once');
  T.expect(A.got['good-ear'] && A.got['good-ear'].t === 1, 'Good ear: bronze');
  T.expect(A.moves && A.moves.walk && A.moves.walk.car === 1, 'the move and the kind of system are remembered for Range');
  T.sane('crank proved');
  T.click('sig-leave');
}

/* ---------- a job played again has shown its answer: it adds to no count and no run ---------- */
{
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C), starter = jb.rig.parts.findIndex(p => p.n === 'Starter');
  const before = JSON.stringify(ach().n), was = ach().n;
  const prove = () => {
    pick('p' + starter); T.click('sig-listen');
    T.click('sig-manual'); T.click('sig-manual');
    v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  };
  T.expect(was.fairBill === 1 && was.ear === 1 && was.manualJobs === 1 && was.clean === 1 && was.noSwap === 1, 'the first proof left its counts: ' + before);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' });     // a job that already has a result
  prove();
  T.expect(JSON.stringify(ach().n) === before, 'a job with a result, opened and proved again, moves no count and no run: ' + JSON.stringify(ach().n));
  T.click('sig-again');                                                          // Run it again, from its result
  prove();
  T.expect(JSON.stringify(ach().n) === before, 'nor does Run it again: ' + JSON.stringify(ach().n));
  T.expect(ach().got['fair-bill'].t === 1 && ach().got['good-ear'].t === 1 && !ach().got['on-par'] === !(was.onPar >= 1), 'so no medal moves a tier by replaying one known job');
  T.click('sig-leave');
}

/* ---------- a comeback, then the real fix: the surprise appears, and the clean run breaks ---------- */
{
  const jb = job('g-bulbs'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C), lamp = jb.rig.parts.findIndex(p => p.n === 'Left lamp');
  const cleanBefore = ach().n.clean || 0;
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  doAct({ k: 'fix', p: lamp, mode: 0 });
  T.click('sig-comeback');
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  const A = ach();
  T.expect(A.got['came-back'] && A.n.cameBack === 1, 'Back again is earned after a comeback and the real fix');
  T.expect(cleanBefore >= 1 && A.n.clean === 0 && A.n.cleanBest >= 1, 'a comeback breaks the run without a comeback, keeping the best');
  T.click('sig-leave');
  T.hash('#achievements');
  h = T.html();
  T.expect(h.includes('<b>Back again</b>') && (h.match(/class="ach-item ach-hidden"/g) || []).length === 7, 'the earned surprise shows its name; the others stay hidden');
  T.sane('achievements after');
}

/* ---------- all the garage jobs, proved: the set medal ---------- */
{
  SC.sets().find(s => s.id === 'garage').jobs.forEach(jb => {
    const v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
    T.hash('#service'); T.click('sig-job', { set: 'garage', id: jb.id });
    v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
    T.click('sig-leave');
  });
  T.expect(ach().got['set-garage'] && ach().got['set-garage'].t === 1, 'proving every garage job earns Garage regular');
  T.expect(ach().got['all-moves'] && ach().got['all-moves'].t >= 1, 'proving jobs with several moves earns Full toolkit');
}

/* ---------- a wrong fix is no test, so a proof with one in it is neither on par nor under it ---------- */
{
  const U = boot({ globals: { Date: Noon } });
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  const modes = i => S.modesFor(jb.rig.parts[i].t, jb.rig, S.mainIns(jb.rig.parts[i]));
  const other = jb.rig.parts.findIndex((p, i) => i !== cul.p && !((v.C.killP >> i) & 1) && S.canFix(S.newGame(v.C), i) && modes(i).length > 0);
  const acts = [{ k: 'fix', p: other, mode: modes(other)[0] }].concat(v.line, [{ k: 'fix', p: cul.p, mode: cul.mode }]);
  const G = S.replay(v.C, acts);
  U.expect(other >= 0 && G.verdict === 'proven' && G.wrong === 1 && G.tests <= v.par, 'a job to test with: one wrong fix, then the proof, in no more tests than par (' + G.tests + ' against ' + v.par + ')');
  const selU = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(U.html()); return m ? m[1] : null; };
  U.hash('#service'); U.click('sig-job', { set: 'garage', id: 'g-crank' });
  acts.forEach(a => {
    if (selU() !== 'p' + a.p) U.click('sig-sel', { s: 'p' + a.p });
    if (a.k === 'fix') { U.click('sig-fix'); U.click('sig-mode', { mode: a.mode }); U.click('sig-fix-yes'); } else U.click('sig-' + a.k);
  });
  const rec = ((U.saved().x.signal || {}).jobs || {})['g-crank'], A = U.saved().x.ach || { got: {}, n: {} };
  U.expect(!!rec && rec.verdict === 'proven' && A.n.clean === 1, 'it was proved, and the proof was counted: ' + JSON.stringify(A.n));
  U.expect(!A.n.onPar && !A.n.underPar && !A.got['on-par'] && !A.got['lucky-read'], 'with a wrong fix in it, the proof earns neither Right on par nor Lucky read');
}

/* ---------- damaged saved data never breaks the screen or play ---------- */
{
  const shapes = [{ got: 'x', n: [] }, { got: { 'called-it': { t: 99 }, __proto__: { t: 1 } }, n: { callBest: 'lots', ear: -4 }, parts: { a: 1 }, moves: { walk: 'car' } }, 7, null];
  shapes.forEach((sh, i) => {
    const U = boot({ store: { [SAVE_KEY]: JSON.stringify({ x: { ach: sh } }) } });
    U.hash('#achievements');
    U.expect(/<h1>Achievements<\/h1>/.test(U.html()), 'damaged save ' + i + ': the screen opens');
    U.sane('damaged ' + i);
    U.hash('#service'); U.click('sig-job', { set: 'basics', id: 'b-meter' });
    const jb = job('L02'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
    const selU = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(U.html()); return m ? m[1] : null; };
    const pickU = s => { if (selU() !== s) U.click('sig-sel', { s }); };
    v.line.forEach(a => { pickU('p' + a.p); U.click('sig-' + a.k); });
    pickU('p' + cul.p); U.click('sig-fix'); U.click('sig-mode', { mode: cul.mode }); U.click('sig-fix-yes');
    const A = U.saved().x.ach;
    U.expect(A && typeof A.got === 'object' && Object.values(A.got).every(x => x.t >= 1 && x.t <= 3), 'damaged save ' + i + ': play goes on and the medals are saved clean');
  });
}

T.done('achieve');
