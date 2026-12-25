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
const askedJobs = [];        // the jobs that asked, for the two-tab checks further down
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
  if (h.includes('the right one earns your third star')) askedJobs.push({ s, jb });
  T.expect(peek.length >= 2 && peek.length <= 4 && peek.filter(Boolean).length === 1, jb.id + ': two to four chains, one right (' + peek.length + ')');
  T.expect(h.includes('So what was it?'), jb.id + ': the customer asks');
  T.expect(!h.includes('data-act="sig-details"') && !h.includes('class="sig-faultline"'), jb.id + ': nothing about the fault shows before the answer');
  T.expect(h.includes('the right one earns your third star'), jb.id + ': a proven job at par waits for its third star');
  // Plain words: the question names the fault the player found and what they saw; the options are sentences, not chains.
  T.expect(/You found it: (the )?<b>/.test(h) && /class="fr-q">[^<]{10,}\?<\/h2>/.test(h) && !h.includes('fr-arrow'), jb.id + ': the question says what was found, in sentences');
  T.sane('question ' + jb.id);
  const recBefore = T.saved().x.signal.jobs[jb.id];
  T.expect(recBefore && recBefore.stars === 2, jb.id + ': saved with two stars while it waits');
  const goRight = idx % 3 !== 0;
  T.explain(goRight);
  const rec = T.saved().x.signal.jobs[jb.id], h2 = T.html();
  if (goRight) {
    rightTried++;
    T.expect(rec.stars === 3, jb.id + ': a right answer gives the third star back');
    T.expect(h2.includes('<b>That’s right.</b>'), jb.id + ': the result says it was explained');
  } else {
    wrongTried++;
    T.expect(rec.stars === 2, jb.id + ': a wrong answer keeps two stars');
    T.expect(h2.includes('Not quite.') && h2.includes('<b>What happened:</b>'), jb.id + ': the result shows what really happened');
    T.expect(/<b>Not quite\.<\/b> [^<]{15,}/.test(h2), jb.id + ': a wrong pick is told why it was wrong');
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
    U.expect(!((U.saved().x.frame || {}).fm || {})[jb.id], 'while the question waits, the new card is not in the save');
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
        // Still listed with its Cross off button: a crossed-off entry shows a chip in its place and has no button.
        const li = (U.html().split('<ul class="fr-sus">')[1] || '').split('</ul>')[0].split('</li>').find(x => x.includes('data-p="' + p + '"')) || '';
        U.expect(li.includes('data-act="fr-sus-pick" data-p="' + p + '"') && !li.includes('Crossed off'), jb.id + ': a part still in play stays on the list after every step is tried');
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

/* ---------- generated answers: a random job has no written ones, so frChainsOf words them from the readings ----------
   Checked against the engine's own signatures: one right answer, no two alike, every wrong one wrong for a reason that
   holds on the board, and the part at fault never named as its own feed. */
{
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const R = boot({ explain: 'manual', ext: "ACT['t-start'] = function (el) { sigStart(KS.decode2(el.getAttribute('data-code')), { kind: 'random', level: Number(el.getAttribute('data-level')) || 0 }); }; window.__sig = function () { return app.sig; };" });
  const PLAYED = ['meter', 'scope', 'flip', 'open', 'sense'];
  let checked = 0, noQ = 0, inside = 0, decoys = 0, turned = 0;
  for (let level = 0; level <= 2; level++) for (let seed = 1; seed <= 16; seed++) {
    const tag = 'random level ' + level + ' seed ' + seed;
    R.click('t-start', { code: S.encode2(S.generate2(seed, level)), level });
    const g = R.sandbox.__sig();
    if (!g || !g.cul || !g.line || Array.from(g.line).some(a => PLAYED.indexOf(a.k) < 0)) { if (g) R.click('sig-leave'); continue; }
    if (/id="sig-call" checked/.test(R.html())) R.change('sig-call', { checked: false });
    Array.from(g.line).forEach(a => doAct(R, a));
    doAct(R, { k: 'fix', p: g.cul.p, mode: g.cul.mode });
    if (!R.asking() || !g.ex) { noQ++; R.click('sig-leave'); continue; }
    checked++;
    const h = R.html(), opts = Array.from(g.ex.opts), right = opts.filter(o => o.right), wrong = opts.filter(o => !o.right);
    const P = g.rig.parts, C = g.G.C, n = C.n, cul = g.cul.p, Ts = C.hyps[C.trueH].sig, Hh = C.healthy, cn = '<b>' + esc(P[cul].n) + '</b>';
    // The switch setting the answers are worded at: the starting one, or the first where something shows (as frChainsOf picks it).
    const symsAt = f => Array.from(C.free).filter(k => S.coarse(Ts[f * n + k]) !== S.coarse(Hh[f * n + k]));
    let cfg = C.cfg0, syms = symsAt(cfg);
    for (let i = 0; !syms.length && i < (C.nCfg || 1); i++) { syms = symsAt(i); if (syms.length) cfg = i; }
    const base = cfg * n;
    R.expect(syms.length > 0, tag + ': a question is asked only when something showed');
    R.expect(h.includes('So what was it?') && h.includes('You found it: ' + cn + ' ') && /class="fr-q">What you saw: <b>[^<]+<\/b>, [^<]+[\s\S]*?\. How did the fault cause that\?<\/h2>/.test(h), tag + ': the question names the fault found and what was seen');
    R.expect(typeof g.ex.cause === 'string' && g.ex.cause.length > cn.length + 1 && typeof g.ex.q === 'string' && g.ex.q.length > 30, tag + ': the fault and the question are worded');
    R.expect(opts.length >= 2 && opts.length <= 4 && right.length === 1, tag + ': two to four answers, one right (' + opts.length + ')');
    R.expect(new Set(opts.map(o => o.html)).size === opts.length && opts.every(o => typeof o.html === 'string' && o.html.length > 15), tag + ': no two answers alike');
    if (right.length !== 1) { R.click('sig-leave'); continue; }
    const rh = right[0].html;
    // The part at fault is never its own feed: when it is the very thing seen, the answer says the trouble was inside it.
    const through = rh.indexOf(' comes through ' + cn);
    if (P.filter(p => p.n === P[cul].n).length === 1) R.expect(through < 0 || rh.slice(0, through).indexOf(cn) < 0, tag + ': the part at fault is not named as its own feed: ' + rh);
    if (syms[0] === cul && S.MODES[g.cul.mode] !== 'short') { inside++; R.expect(rh.indexOf('The trouble was inside ' + cn) === 0, tag + ': the fault seen at the part itself is told as inside it: ' + rh); }
    wrong.forEach(o => {
      R.expect(typeof o.why === 'string' && o.why.indexOf('<b>') === 0 && o.why.length > 20, tag + ': a wrong answer has its reason: ' + o.html);
      const m = /^<b>([^<]*)<\/b> (?:was|were) giving (?:more|less) than normal too, and that is what reached /.exec(o.html);
      if (m) {
        // A wrong cause: a part said to have changed. It is only wrong if that part read exactly as a healthy one does.
        decoys++;
        const ks = P.map((p, k) => k).filter(k => esc(P[k].n) === m[1]);
        R.expect(ks.length > 0 && ks.some(k => k !== cul && Ts[base + k] === Hh[base + k] && (Ts[base + k] >> 3) > 0), tag + ': a part called wrong for changing did not change: ' + o.html);
      } else {
        // A wrong direction: the link in the middle, said to have gone the other way.
        turned++;
        R.expect(/ got (nothing at all|less than normal, not more|more than normal, not less)\.$/.test(o.why), tag + ': the other wrong answer is the wrong direction: ' + o.html + ' / ' + o.why);
      }
    });
    R.sane('generated question ' + tag);
    R.explain(true);
    R.expect(!R.asking() && R.html().includes('<b>That’s right.</b> ' + rh), tag + ': the right answer is confirmed in its own words');
    R.click('sig-leave');
  }
  R.expect(checked >= 12 && decoys > 0, 'random jobs ask with generated answers (' + checked + ' asked, ' + noQ + ' with no question)');
  console.log('  generated answers: ' + checked + ' random jobs, ' + decoys + ' wrong causes, ' + turned + ' wrong directions, ' + inside + ' seen at the part itself');
}

/* ---------- two tabs: one try holds across them, and the card waits for the answer ---------- */
if (askedJobs.length >= 2) {
  const [{ s, jb }, other] = askedJobs;
  const solve = (U, x) => {
    const v = S.validate(x.jb.rig, 200000), cul = S.culprit(v.C);
    U.hash('#jobs-' + x.s.id); U.click('sig-job', { set: x.s.id, id: x.jb.id });
    if (/id="sig-call" checked/.test(U.html())) U.change('sig-call', { checked: false });
    v.line.forEach(a => doAct(U, a)); doAct(U, { k: 'fix', p: cul.p, mode: cul.mode });
  };
  const send = (to, from) => { const str = JSON.stringify(from.saved()); to.store['kaput.v1'] = str; to.handlers['w:storage']({ key: 'kaput.v1', newValue: str }); };
  const said = U => (U.els.toast && U.els.toast.textContent) || '';
  const from = U => ({ explain: 'manual', store: { 'kaput.v1': JSON.stringify(U.saved()) } });
  const A = boot({ explain: 'manual' });
  solve(A, { s, jb });
  A.expect(A.asking() && A.html().includes('the right one earns your third star') && A.saved().x.signal.jobs[jb.id].stars === 2, 'tab A: the question is open and the third star waits');
  const rightA = (A.sandbox.__frPeek() || []).indexOf(true);
  // Another job solved in another tab is no reason to close this question.
  const B2 = boot(from(A));
  solve(B2, other);
  if (B2.asking()) B2.explain(true);
  send(A, B2);
  A.expect(A.asking() && !/solved again in another tab/.test(said(A)), 'another job solved in another tab leaves the question open');
  // The same job solved again in another tab, where the question shows its right answer: the question here is closed.
  const B = boot(from(A));
  solve(B, { s, jb });
  B.expect(B.asking(), 'tab B: the same job, run again, asks too');
  B.explain(false);
  B.expect(!B.asking() && B.html().includes('<b>What happened:</b>'), 'tab B: a wrong pick is shown the right answer');
  send(A, B);
  A.expect(!A.asking(), 'tab A: the question is closed once the job was solved again in another tab');
  A.expect(/solved again in another tab/.test(said(A)), 'tab A: and it says why: ' + said(A));
  A.expect(A.html().includes('data-act="sig-details"') && !A.html().includes('data-act="fr-ex"'), 'tab A: the result shows in its place');
  A.click('fr-ex', { i: rightA });
  A.expect(A.saved().x.signal.jobs[jb.id].stars === 2 && !A.html().includes('<b>That’s right.</b>'), 'tab A: the answer seen in the other tab earns no third star here');
  A.sane('question closed from another tab');

  // While the question is open the job's card stays shut, in the save and on the Field manual screen; leaving opens it.
  const C = boot({ explain: 'manual' });
  solve(C, { s, jb });
  const card = 'data-view="fm-' + s.id + '" data-tab="' + jb.id + '"';
  C.hash('#fieldmanual'); C.change('fm-set', { value: s.id });
  C.expect(C.asking() && C.html().includes('<select id="fm-set">') && !C.html().includes(card), 'the Field manual shows no card for a job whose question is still open');
  C.expect(!((C.saved().x.frame || {}).fm || {})[jb.id], 'nor is the card in the save yet');
  C.sane('field manual, question open');
  C.click('sig-leave');
  C.expect(!C.asking() && ((C.saved().x.frame || {}).fm || {})[jb.id] === 1, 'leaving without an answer still opens the card of the solved job');
  C.expect(C.saved().x.signal.jobs[jb.id].stars === 2, 'and the unanswered question keeps two stars');
  C.hash('#fieldmanual'); C.change('fm-set', { value: s.id });
  C.expect(C.html().includes(card), 'then the Field manual shows it');
} else T.expect(false, 'two jobs that ask with the third star waiting, for the two-tab checks (' + askedJobs.length + ')');

T.done('framing');
