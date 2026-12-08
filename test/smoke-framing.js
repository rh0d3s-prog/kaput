/* The framing (src/ext/framing.js): the customer's question after a solve, the third star that waits for it, the
   suspects drawer and its evidence check, the five skills and the field manual. Boots with explain: 'manual' so the
   harness leaves the question to this file. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

function sel(T) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(T, s) { if (sel(T) !== s) T.click('sig-sel', { s }); }
function doAct(T, a) {
  if (a.k === 'open') { pick(T, 'm' + a.m); T.click('sig-open'); return; }
  if (a.k === 'fix') { pick(T, 'p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'signoff') { T.click('sig-signoff'); T.click('sig-signoff-yes'); return; }
  if (a.k === 'sense') { pick(T, a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick(T, 'p' + a.p);
  T.click('sig-' + a.k);
}
const T = boot({ explain: 'manual' });
const flat = [];
for (const s of SC.sets()) for (const jb of s.jobs) if (!SC.isTreeJob(jb) && s.id !== 'academy') flat.push({ s, jb });
T.expect(flat.length >= 40, 'there are written flat jobs to play (' + flat.length + ')');

/* ---------- every written job: the question after the par line ---------- */
let asked = 0, none = 0, healthy = 0, wrongTried = 0, rightTried = 0;
flat.forEach(({ s, jb }, idx) => {
  const v = S.validate(jb.rig, 200000), cul = S.culprit(v.C);
  T.hash('#jobs-' + s.id);
  T.click('sig-job', { set: s.id, id: jb.id });
  if (/id="sig-call" checked/.test(T.html())) T.change('sig-call', { checked: false });
  v.line.forEach(a => doAct(T, a));
  doAct(T, cul ? { k: 'fix', p: cul.p, mode: cul.mode } : { k: 'signoff' });
  if (!cul) { healthy++; T.expect(!T.asking(), jb.id + ': a healthy inspection is not asked what it was'); T.click('sig-leave'); return; }
  const peek = T.sandbox.__frPeek();
  if (!peek) { none++; T.expect(T.html().includes('data-act="sig-details"'), jb.id + ': with no question, the result shows at once'); T.click('sig-leave'); return; }
  asked++;
  const h = T.html();
  T.expect(peek.length >= 2 && peek.length <= 4 && peek.filter(Boolean).length === 1, jb.id + ': two to four chains, one right (' + peek.length + ')');
  T.expect(h.includes('So what was it?'), jb.id + ': the customer asks');
  T.expect(!h.includes('data-act="sig-details"') && !h.includes('class="sig-faultline"'), jb.id + ': nothing about the fault shows before the answer');
  T.expect(h.includes('Explain it right for the third star'), jb.id + ': a proven job at par waits for its third star');
  // Plain words: the question names the fault the player found and what they saw; the options are sentences, not chains.
  T.expect(h.includes('You found it: <b>') && h.includes('How did one lead to the other?') && !h.includes('fr-arrow'), jb.id + ': the question says what was found, in sentences');
  T.sane('question ' + jb.id);
  const recBefore = T.saved().x.signal.jobs[jb.id];
  T.expect(recBefore && recBefore.stars === 2, jb.id + ': saved with two stars while it waits');
  const goRight = idx % 3 !== 0;
  T.explain(goRight);
  const rec = T.saved().x.signal.jobs[jb.id], h2 = T.html();
  if (goRight) {
    rightTried++;
    T.expect(rec.stars === 3, jb.id + ': a right answer gives the third star back');
    T.expect(h2.includes('You explained it.'), jb.id + ': the result says it was explained');
  } else {
    wrongTried++;
    T.expect(rec.stars === 2, jb.id + ': a wrong answer keeps two stars');
    T.expect(h2.includes('Not quite.') && h2.includes('<b>What happened:</b>'), jb.id + ': the result shows what really happened');
    T.expect(/was fine\. |, not (more|less)\. /.test(h2), jb.id + ': a wrong pick is told why it was wrong');
  }
  T.expect(h2.includes('data-act="sig-details"') && h2.includes('data-act="fr-card"'), jb.id + ': then the result, with its details and the how-it-works card');
  T.expect(!T.asking(), jb.id + ': one try only');
  T.click('fr-card');
  T.expect(T.html().includes('fr-card-sheet') && T.html().includes('data-dismissible="fr-card-close"'), jb.id + ': the card opens in a sheet that closes');
  T.click('fr-card-close');
  T.sane('result ' + jb.id);
  T.click('sig-leave');
});
// A healthy inspection has nothing to explain, so the slack is for faulty jobs only.
T.expect(asked >= flat.length - healthy - 7, 'most written jobs ask what it was (' + asked + ' asked, ' + none + ' with no question, ' + healthy + ' healthy)');
console.log('  framing: ' + asked + ' jobs asked, ' + none + ' with no visible symptom to explain; ' + rightTried + ' right, ' + wrongTried + ' wrong');

/* ---------- deep systems: the same question on the level screen ---------- */
{
  const L = require('../src/levels.js');
  const U = boot({ explain: 'manual' });
  const tpick = s => { U.click('tree-unsel'); U.click('tree-sel', { s }); };
  let tAsked = 0, tNone = 0, tn = 0;
  for (const s of SC.sets()) for (const jb of s.jobs) {
    if (!SC.isTreeJob(jb)) continue;
    tn++;
    const v = L.validate(jb.tree, 200000), c = L.culprit(v.T);
    U.hash('#jobs-' + s.id); U.click('sig-job', { set: s.id, id: jb.id }); U.key('Escape');
    v.line.forEach(a => {
      U.click('tree-go', { b: a.b });
      if (a.k === 'enter') { tpick('p' + a.box); U.click('tree-enter'); return; }
      if (a.k === 'open') { tpick('m' + a.m); U.click('tree-open'); return; }
      tpick('p' + a.p); U.click(a.k === 'meter' ? 'tree-meter' : a.k === 'scope' ? 'tree-scope' : 'tree-flip');
    });
    U.click('tree-go', { b: c.b }); tpick('p' + c.p); U.click('tree-fix'); U.click('tree-mode', { mode: c.mode }); U.click('tree-fix-yes');
    const peek = U.sandbox.__frPeek();
    if (!peek) { tNone++; U.expect(/class="stamp proven/.test(U.html()) && U.html().includes('data-act="tree-details"'), jb.id + ': with no question, the result shows at once'); U.click('tree-leave'); continue; }
    tAsked++;
    const h = U.html();
    U.expect(peek.length >= 2 && peek.length <= 4 && peek.filter(Boolean).length === 1, jb.id + ': two to four chains, one right');
    U.expect(h.includes('So what was it?') && !h.includes('data-act="tree-details"') && !/sig-culprit fixed/.test(h) && !/It sits in/.test(h), jb.id + ': the customer asks, and nothing about the fault shows yet');
    U.expect(U.saved().x.signal.jobs[jb.id].stars === 2, jb.id + ': saved with two stars while it waits');
    U.sane('deep question ' + jb.id);
    U.key('1'); if (U.asking()) U.explain(true);
    U.expect(!U.asking() && U.html().includes('data-act="tree-details"') && U.html().includes('data-act="fr-card"'), jb.id + ': then the result, with the how-it-works card');
    U.click('fr-card');
    U.expect(U.html().includes('fr-card-sheet'), jb.id + ': the card opens');
    U.click('fr-card-close');
    U.expect(U.saved().x.frame.fm[jb.id] === 1, jb.id + ': the card is in the field manual');
    U.sane('deep result ' + jb.id);
    U.click('tree-leave');
  }
  U.expect(tn >= 8 && tAsked >= tn - 2, 'deep systems ask what it was (' + tAsked + ' of ' + tn + ')');
  console.log('  deep systems: ' + tAsked + ' of ' + tn + ' asked');
}

/* ---------- deep systems: suspects on the board on screen, a unit for all inside it ---------- */
{
  const L = require('../src/levels.js');
  const U = boot({ explain: 'manual', ext: 'window.__tree = function () { return app.tree; };' });
  const tpick = s => { U.click('tree-unsel'); U.click('tree-sel', { s }); };
  let tried = 0, ok = 0, live = 0, inherit = 0, jobs = 0;
  for (const s of SC.sets()) for (const jb of s.jobs) {
    if (!SC.isTreeJob(jb)) continue;
    const v = L.validate(jb.tree, 200000);
    if (!v.line.length) continue;
    jobs++;
    U.hash('#jobs-' + s.id); U.click('sig-job', { set: s.id, id: jb.id }); U.key('Escape');
    v.line.forEach(a => {
      U.click('tree-go', { b: a.b });
      if (a.k === 'enter') { tpick('p' + a.box); U.click('tree-enter'); return; }
      if (a.k === 'open') { tpick('m' + a.m); U.click('tree-open'); return; }
      tpick('p' + a.p); U.click(a.k === 'meter' ? 'tree-meter' : a.k === 'scope' ? 'tree-scope' : 'tree-flip');
    });
    U.click('tree-unsel'); U.click('tree-go', { b: 0 });
    U.click('tree-drawer', { d: 'sus' });
    U.expect(U.html().includes('aria-label="Suspects"') && U.html().includes('data-dismissible="tree-drawer-close"'), jb.id + ': the suspects drawer opens on a deep system and closes');
    // Expected from the engine's own state: the top board's parts and units, and the alibis of what fit at the start.
    const g = U.sandbox.__tree(), G = g.G, T = g.T, P = T.B[0].parts;
    const open = h => { const al = G.alibi[h]; return !al || al.step > 0; };
    const ev = new Set(G.steps.filter(x => ['meter', 'scope', 'flip', 'open', 'enter', 'fix', 'swap'].includes(x.k) && !(x.k === 'enter' && x.free)).map(x => x.n));
    let units = [];
    P.forEach((p, q) => {
      const nodes = new Set();
      if (p.t === 'box') T.subtree[p.b].forEach(c => T.nodes.forEach((nd, k) => { if (nd.b === c) nodes.add(k); }));
      else { const n = T.nodeOf[0][q]; if (n >= 0 && T.nodes[n].b === 0 && p.t !== 'port' && p.t !== 'in') nodes.add(n); }
      const hs = T.hyps.map((hy, h) => h).filter(h => nodes.has(T.hyps[h].n) && open(h));
      if (!hs.length) return;
      U.expect(U.html().includes('data-p="0:' + q + '"'), jb.id + ': ' + p.n + ' is on the suspects list');
      if (hs.some(h => !G.alibi[h])) { live++; return; }
      const last = Math.max(...hs.map(h => G.alibi[h].step));
      if (!ev.has(last)) return;
      U.click('fr-sus-pick', { p: '0:' + q }); U.click('fr-sus-ev', { n: last });
      tried++;
      if (U.html().includes('Crossed off · step ' + last)) { ok++; if (p.t === 'box') units.push(p.b); }
    });
    // A unit crossed off at the top is crossed off inside too.
    U.click('tree-drawer-close');
    // The opening look usually clears every unit but the one at fault, so the check marks a visited unit by hand.
    const into = units[0] !== undefined ? units[0] : [...Array(T.nB).keys()].find(b => b > 0 && T.parent[b] === 0 && ((G.vis >> b) & 1));
    if (into !== undefined) {
      const saved = Object.assign({}, g.frSus.x);
      if (units[0] === undefined) g.frSus.x['0:' + T.boxAt[into]] = 1;
      if ((G.vis >> into) & 1) U.click('tree-go', { b: into });
      else { tpick('p' + T.boxAt[into]); U.click('tree-enter'); }
      U.expect(g.G.cur === into, jb.id + ': into the crossed-off unit');
      U.click('tree-drawer', { d: 'sus' });
      if (units[0] === undefined) g.frSus.x = saved;
      U.expect(!U.html().includes('data-act="fr-sus-pick"'), jb.id + ': inside a crossed-off unit nothing is left to cross off');
      inherit++;
      U.click('tree-drawer-close');
    }
    U.sane('deep suspects ' + jb.id);
    U.click('tree-leave');
  }
  U.expect(jobs >= 8 && tried >= 8 && ok === tried, 'deep suspects cross off with the step that cleared them (' + ok + ' of ' + tried + ')');
  console.log('  deep suspects: ' + ok + ' of ' + tried + ' crossed off in ' + jobs + ' systems, ' + live + ' still in play, ' + inherit + ' units checked inside');
}

/* ---------- skipping, and the saved data ---------- */
{
  const { s, jb } = flat.find(x => S.culprit(S.validate(x.jb.rig, 200000).C) && x.s.id !== 'academy');
  const U = boot({ explain: 'manual' }), v = S.validate(jb.rig, 200000), cul = S.culprit(v.C);
  U.hash('#jobs-' + s.id); U.click('sig-job', { set: s.id, id: jb.id });
  if (/id="sig-call" checked/.test(U.html())) U.change('sig-call', { checked: false });
  v.line.forEach(a => doAct(U, a)); doAct(U, { k: 'fix', p: cul.p, mode: cul.mode });
  if (U.asking()) {
    U.click('fr-ex-skip');
    U.expect(!U.asking() && U.html().includes('data-act="sig-details"'), 'skip shows the result');
    U.expect(U.saved().x.signal.jobs[jb.id].stars === 2, 'a skipped question keeps two stars');
    const fr = U.saved().x.frame;
    U.expect(fr && fr.fm && fr.fm[jb.id] === 1, 'the solved job opens its field manual card');
    U.expect(fr.sk.t === 2, 'Test: two points for a job proven at par');
    U.expect(fr.ex.n === 0, 'a skip is not counted as an explanation');
  }
  // Key 1 to 3 answers; Escape leaves.
  U.click('sig-again');
  if (/id="sig-call" checked/.test(U.html())) U.change('sig-call', { checked: false });
  v.line.forEach(a => doAct(U, a)); doAct(U, { k: 'fix', p: cul.p, mode: cul.mode });
  if (U.asking()) { U.key('1'); U.expect(!U.asking(), 'a number key answers the question'); }
  U.hash('#skills');
  U.expect((U.html().match(/class="fit-topic"/g) || []).length === 5, 'Skills shows five cards');
  ['Observe', 'Hypothesize', 'Isolate', 'Test', 'Explain'].forEach(n => U.expect(U.html().includes(n), 'Skills: ' + n));
  U.click('fit-topic', { view: 'skills', tab: 't' });
  U.expect(U.html().includes('fit-topic-sheet') && /points?\./.test(U.html()), 'a skill opens its popup with its points');
  U.click('fit-topic-close');
  U.sane('skills');
  U.hash('#fieldmanual');
  U.expect(U.html().includes('Field manual') && U.html().includes('<select id="fm-set">') && /<optgroup label="[^"]+">/.test(U.html()), 'the field manual lists the sets, grouped by shop');
  U.change('fm-set', { value: s.id });
  U.expect(U.html().includes('data-view="fm-' + s.id + '" data-tab="' + jb.id + '"'), 'the solved job has its card');
  U.sane('field manual');
  // Saved junk is read safely.
  const V = boot({ store: { 'kaput.v1': JSON.stringify({ x: { frame: { sk: { o: 'x', h: -3, i: 1e12, t: 2.7, e: null }, fm: { __proto__: 1, ok: 1, ['a'.repeat(200)]: 1 }, ex: { n: 2, r: 9 }, xo: 'no' } } }) } });
  V.hash('#skills'); V.sane('skills from junk');
  V.hash('#fieldmanual'); V.sane('field manual from junk');
}

/* ---------- suspects: crossing off needs the step that cleared the part ---------- */
{
  const U = boot({ explain: 'manual' });
  let tried = 0, rightOk = 0, wrongRefused = 0;
  flat.slice(0, 40).forEach(({ s, jb }) => {
    const v = S.validate(jb.rig, 200000);
    if (!v.line.length) return;
    U.hash('#jobs-' + s.id); U.click('sig-job', { set: s.id, id: jb.id });
    if (/id="sig-call" checked/.test(U.html())) U.change('sig-call', { checked: false });
    // Replay the par line in the engine alongside, so the expected answer comes from the alibis, not the UI.
    const G = S.newGame(v.C);
    v.line.forEach(a => { doAct(U, a); S.act(G, a); });
    U.click('sig-drawer', { d: 'sus' });
    U.expect(U.html().includes('aria-label="Suspects"') && U.html().includes('data-dismissible="sig-drawer-close"'), jb.id + ': the suspects drawer opens and closes');
    const C = v.C, open = {}, last = {};
    C.hyps.forEach((h, i) => { const al = G.alibi[i]; if (h.p >= 0 && (!al || al.step > 0)) open[h.p] = true; });
    C.hyps.forEach((h, i) => { if (open[h.p]) { const al = G.alibi[i]; last[h.p] = Math.max(last[h.p] || 0, al ? al.step : Infinity); } });
    Object.keys(open).map(Number).forEach(p => {
      U.click('fr-sus-pick', { p });
      if (last[p] === Infinity) {
        for (let n = 1; n <= G.steps.length; n++) { U.click('fr-sus-ev', { n }); U.click('fr-sus-pick', { p }); }
        U.click('fr-sus-back');
        U.expect(!U.html().includes('data-p="' + p + '"') || U.html().includes('data-act="fr-sus-pick" data-p="' + p + '"'), jb.id + ': a part still in play stays on the list after every step is tried');
        wrongRefused++;
        U.click('fr-sus-back');
      } else {
        U.click('fr-sus-ev', { n: last[p] });
        tried++;
        if (U.html().includes('Crossed off · step ' + last[p])) rightOk++;
      }
    });
    U.sane('suspects ' + jb.id);
    U.click('sig-drawer-close');
    U.click('sig-leave');
  });
  U.expect(tried > 20 && rightOk === tried, 'every cleared suspect crosses off with the step that finished it (' + rightOk + ' of ' + tried + ')');
  // A part still in play can never be crossed off.
  const fr = U.saved().x.frame;
  U.expect(fr && fr.xo.n >= tried && fr.xo.r === rightOk, 'cross-offs are counted (' + (fr && fr.xo.r) + ' right of ' + (fr && fr.xo.n) + ')');
  console.log('  suspects: ' + tried + ' crossed off, ' + wrongRefused + ' parts still in play tried against every step');
}

/* ---------- a live part is refused, a wrong step is refused ---------- */
{
  const U = boot({ explain: 'manual' });
  const { s, jb } = flat.find(x => S.validate(x.jb.rig, 200000).line.length >= 2);
  const v = S.validate(jb.rig, 200000), C = v.C;
  U.hash('#jobs-' + s.id); U.click('sig-job', { set: s.id, id: jb.id });
  if (/id="sig-call" checked/.test(U.html())) U.change('sig-call', { checked: false });
  const G = S.newGame(C);
  const a = v.line[0]; doAct(U, a); S.act(G, a);
  const alive = S.suspectParts(C, G.H);
  U.click('sig-drawer', { d: 'sus' });
  alive.forEach(p => { U.click('fr-sus-pick', { p }); U.click('fr-sus-ev', { n: 1 }); });
  U.expect(!U.html().includes('Crossed off · step'), 'parts still in play cannot be crossed off');
  U.expect(U.html().includes(alive.length + ' wrong'), 'the wrong tries are shown');
  U.sane('suspects refused');
}
T.done('framing');
