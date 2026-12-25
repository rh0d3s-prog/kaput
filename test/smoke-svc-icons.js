/* Icon buttons on the play screen (src/ext/svc-icons.js): words for a new player and in the Academy, icons after
   five solved jobs, the setting that overrides both, what an icon button keeps (its act, its words as a label, its
   tip, its cost), a whole job played in icons, the docked Suspects board on a wide screen, damaged settings, and
   every flat written job drawn in icons. Build first: node build.js */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js');
fs.readdirSync(path.join(__dirname, '../src/sigpacks')).sort().forEach(f => require('../src/sigpacks/' + f));
const H = require('./harness.js');
const SAVE_KEY = 'kaput.v1';
const ext = 'window.__app = function () { return app; };';
const store = (solved, ui) => ({ [SAVE_KEY]: JSON.stringify({ x: Object.assign({ signal: { jobs: {}, played: solved, solved: solved, proven: solved }, shell: { seen: 1 } }, ui === undefined ? {} : { ui }) }) });
const boot = o => H.boot(Object.assign({ ext, manAll: true }, o || {}));
const wide = { matchMedia: q => ({ matches: /min-width: 1040px/.test(q) }) };
const flat = [];
SC.sets().forEach(s => s.jobs.forEach(j => { if (j.rig && !SC.isTreeJob(j)) flat.push({ set: s.id, id: j.id, job: j }); }));
const job = id => flat.find(f => f.id === id);
function start(U, id) { const f = job(id); U.click('sig-job', { set: f.set, id }); U.click('sig-drawer-close'); return f; }
const iconsOn = U => /class="play sig-play ic-on (?!ic-caps )/.test(U.html());
// Icons with their names under them: a player's first jobs, and every lesson.
const capsOn = U => /class="play sig-play ic-on ic-caps /.test(U.html()) && /<span class="ic-cap" aria-hidden="true">Briefing<\/span>/.test(U.html());
const btn = (U, act, more) => (new RegExp('<button class="[^"]*" data-act="' + act + '"' + (more || '') + '[^>]*>[\\s\\S]*?</button>').exec(U.html()) || [''])[0];

/* ---------- which jobs are drawn in icons ---------- */
{
  let T = boot({ store: store(40) });
  start(T, 'hv-cap');
  T.expect(!iconsOn(T) && !/data-tip=/.test(T.html()) && />Briefing<\/button>/.test(T.html()), 'the harness keeps the words unless a test asks for icons');
  T = boot({ icons: 'auto', store: store(0) });
  start(T, 'hv-cap');
  T.expect(!iconsOn(T) && capsOn(T) && /aria-label="Briefing"/.test(T.html()), 'a new player sees icons with their names');
  T = boot({ icons: 'auto', store: store(4) });
  start(T, 'hv-cap');
  T.expect(!iconsOn(T) && capsOn(T), 'four jobs solved: still named');
  T = boot({ icons: 'auto', store: store(5) });
  start(T, 'hv-cap');
  T.expect(!iconsOn(T) && capsOn(T), 'five jobs solved: the names stay');
  T.click('sig-leave');
  start(T, 'L03');
  T.expect(!iconsOn(T) && capsOn(T), 'a lesson always names its icons');
  T = boot({ icons: 'auto', store: store(0, { labels: 'icons' }) });
  start(T, 'hv-cap');
  T.expect(iconsOn(T), 'the setting Icons wins for a new player');
  T.click('sig-leave'); start(T, 'L03');
  T.expect(iconsOn(T), 'and in a lesson');
  T = boot({ icons: 'auto', store: store(40, { labels: 'words' }) });
  start(T, 'hv-cap');
  T.expect(!iconsOn(T) && !capsOn(T) && />Briefing<\/button>/.test(T.html()), 'the setting Words wins for an old hand');
  [7, 'x', [], { labels: 7 }, { labels: '<b>' }, { labels: '__proto__' }, null].forEach((ui, i) => {
    const U = boot({ icons: 'auto', store: store(0, ui) });
    start(U, 'hv-cap');
    U.expect(!iconsOn(U) && capsOn(U), 'damaged setting ' + i + ': read as auto');
    U.sane('damaged ui ' + i);
    U.hash('#settings');
    U.expect(/data-act="ic-labels" data-v="auto" aria-pressed="true"/.test(U.html()), 'damaged setting ' + i + ': Settings shows Auto');
  });
}

/* ---------- what an icon button keeps ---------- */
const T = boot({ icons: 'icons' });
{
  const f = start(T, 'hv-lineset'), rig = f.job.rig, h = T.html();
  T.sane('icons, nothing picked');
  [['sig-drawer', ' data-d="brief"', 'Briefing'], ['sig-manual', '', 'Manual'], ['sig-drawer', ' data-d="log"', 'Bench log'], ['sig-hint', '', 'Hint · 1 test']].forEach(([act, more, words]) => {
    const b = btn(T, act, more);
    T.expect(/ class="[^"]* ic"/.test(b) && b.includes('aria-label="' + words + '"') && new RegExp('data-tip="' + words + '\\. [^"]+"').test(b) && /<svg class="ic-g"/.test(b) && !b.includes('>' + words + '<'),
      words + ': a picture, its words as the label and in the tip, and no words on its face');
  });
  const sus = btn(T, 'sig-drawer', ' data-d="sus"');
  T.expect(/aria-label="Suspects: \d+ of \d+ not yet crossed off"/.test(sus) && /<span class="ic-n">\d+\/\d+<\/span>/.test(sus) && !/ title="/.test(sus) && /data-tip="Suspects \d+\/\d+\. /.test(sus), 'Suspects keeps its count as a badge and its own label');
  T.expect(/<span class="ic-pips"><i><\/i><\/span>/.test(btn(T, 'sig-hint')), 'the hint shows its one test as one pip');
  T.expect(/<span>wrong<\/span>/.test(h) && /<div class="sig-billhud" data-tip="The bill so far[^"]*\.">/.test(h) && /<div data-tip="Par: [^"]+\.">/.test(h) && !/<div title="Par/.test(h), 'the counters get short names and their explanations as tips');
  ['sig-call', 'sig-coach'].forEach(id => {
    const m = new RegExp('<label class="coach ic ic-tog" for="' + id + '" data-tip="[^"]+"><input type="checkbox" id="' + id + '"[^>]*><svg class="ic-g"[\\s\\S]*?</svg><span class="sr-only">[^<]+</span></label>').test(h);
    T.expect(m, id + ': the same checkbox, drawn as a toggle with a tip');
  });
  T.change('sig-coach', { checked: true });
  T.expect(/<input type="checkbox" id="sig-coach" checked/.test(T.html()) && iconsOn(T), 'the Coach toggle still switches Coach on');
  T.change('sig-coach', { checked: false });

  // A part: the tools show their cost as pips, the fix its price.
  const C = S.validate(rig, 200000).C;
  const i = rig.parts.findIndex((p, k) => S.canProbe(S.newGame(C), k) && !p.b && !p.s && p.t !== 'load' && p.t !== 'meter');
  T.click('sig-sel', { s: 'p' + i });
  const meter = btn(T, 'sig-meter'), scope = btn(T, 'sig-scope'), fix = btn(T, 'sig-fix');
  T.expect((meter.match(/<i><\/i>/g) || []).length === 1 && (scope.match(/<i><\/i>/g) || []).length === 2, 'the meter shows one pip and the scope two');
  T.expect(/aria-label="[^"]+ · 1 test"/.test(meter) && /data-tip="[^"]+ · 1 test\. Reads the level at this point\."/.test(meter), 'the meter is named by its trade word, with its cost, in the label and the tip');
  T.expect(/<span class="ic-n[^"]*">\$\d+<\/span>/.test(fix) && /aria-label="Fix this part · \$\d+"/.test(fix), 'the fix shows its price');
  T.sane('icons, a part picked');
  // A buried part costs one more.
  const b = rig.parts.findIndex(p => p.b && !p.s);
  if (b >= 0) { T.click('sig-sel', { s: 'p' + b }); T.expect((btn(T, 'sig-meter').match(/<i><\/i>/g) || []).length === 1 + S.BURY_EXTRA, 'a buried part shows the extra test as another pip'); }
  T.click('sig-unsel');
}

/* ---------- a whole job in icons, by the same acts ---------- */
{
  T.click('sig-leave');
  const f = start(T, 'hv-cap'), v = S.validate(f.job.rig, 200000), cul = S.culprit(v.C);
  const sel = () => (/class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()) || [])[1];
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  v.line.forEach(a => {
    if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); }
    else { pick('p' + a.p); T.click('sig-' + a.k); }
    T.expect(iconsOn(T), 'still in icons after ' + a.k);
  });
  pick('p' + cul.p); T.click('sig-fix');
  T.expect(/class="[^"]*sig-fix-sheet/.test(T.html()) && /data-act="sig-mode"/.test(T.html()), 'naming the fault keeps its words');
  T.click('sig-mode', { mode: cul.mode }); T.click('sig-fix-yes');
  const app = T.sandbox.__app();
  T.expect(app.sig.G.solved && app.sig.G.verdict === 'proven', 'the par line proves it in icons');
  T.expect(!iconsOn(T) && />Share result<\/button>/.test(T.html()) && !/data-tip=/.test(T.html()), 'the result is in words');
  T.sane('icons, result');
}

/* ---------- Settings ---------- */
{
  const U = boot({ icons: 'auto' });
  U.hash('#settings');
  U.expect(/<b>Buttons on the bench<\/b>/.test(U.html()) && (U.html().match(/data-act="ic-labels"/g) || []).length === 3, 'Settings offers Auto, Words and Icons');
  U.click('ic-labels', { v: 'icons' });
  U.expect(U.saved().x.ui.labels === 'icons' && /data-v="icons" aria-pressed="true"/.test(U.html()), 'choosing Icons is saved');
  U.click('ic-labels', { v: '<script>' }); U.click('ic-labels', {});
  U.expect(U.saved().x.ui.labels === 'icons', 'a value that is not one of the three changes nothing');
  U.click('ic-labels', { v: 'auto' });
  U.expect(U.saved().x.ui.labels === 'auto', 'and back to Auto');
  U.sane('settings');
  // The tip listeners take events they cannot use without failing (no element, no tip, a page with no body).
  ['mouseover', 'mouseout', 'focusin', 'focusout', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'contextmenu'].forEach(t => {
    let ok = typeof U.handlers[t] === 'function';
    try { U.handlers[t]({ target: null }); U.handlers[t]({ target: { closest: () => null } }); U.handlers[t]({ target: { closest: () => ({ getAttribute: () => 'A tip', contains: () => false }) }, pointerType: 'touch', clientX: 1, clientY: 1 }); } catch (e) { ok = false; }
    U.expect(ok, 'the ' + t + ' listener is there and takes odd events');
  });
  U.runTimers();
  U.expect(/Settings/.test(U.html()), 'a long press that could not show a tip leaves the page as it was');
}

/* ---------- the docked Suspects board ---------- */
{
  const U = boot({ icons: 'icons', globals: wide });
  start(U, 'hv-lineset');
  const dock = () => /<aside class="sig-sus ic-dock" aria-label="Suspects">/.test(U.html());
  U.expect(dock() && /class="play sig-play ic-on has-dock /.test(U.html()) && !/data-dismissible="ic-dock-x"/.test(U.html()) && !/data-act="ic-dock-x"/.test(U.html()), 'on a wide screen the board is docked, with nothing to close');
  U.expect((U.html().match(/data-act="fr-sus-pick"/g) || []).length > 1, 'it lists the suspects');
  U.sane('dock');
  U.click('sig-sel', { s: 'p1' });
  U.expect(!dock(), 'picking a part gives the column to the part');
  U.click('sig-meter'); U.click('sig-unsel');
  U.expect(dock(), 'and it is back when nothing is picked');
  U.click('sig-drawer', { d: 'sus' });
  U.expect(!dock() && /class="sig-drawer sig-sus" role="dialog"/.test(U.html()), 'the Suspects button still opens the drawer, and then there is one board, not two');
  U.click('sig-drawer-close');
  U.click('sig-drawer', { d: 'brief' }); U.expect(!dock(), 'no dock under the briefing'); U.click('sig-drawer-close');
  // Crossing off from the dock.
  const p = /data-act="fr-sus-pick" data-p="([^"]+)"/.exec(U.html())[1];
  U.click('fr-sus-pick', { p });
  U.expect(dock() && /Which step rules out/.test(U.html()) && /data-act="fr-sus-ev" data-n="1"/.test(U.html()), 'Cross off asks for the step, in the dock');
  U.click('fr-sus-back');
  U.expect(dock() && !/Which step rules out/.test(U.html()), 'Back returns to the list');
  U.sane('dock used');
  // Narrow, words, or over: no dock.
  const N = boot({ icons: 'icons' }); start(N, 'hv-lineset');
  N.expect(!/ic-dock/.test(N.html()), 'a narrow screen has no dock');
  const W = boot({ globals: wide }); start(W, 'hv-lineset');
  W.expect(!/ic-dock/.test(W.html()), 'in words there is no dock');
  // The starter bench keeps Suspects back until the job is over: no button, so no docked board either.
  const B = boot({ icons: 'icons', starter: true, globals: wide }); start(B, 'hv-lineset');
  B.expect(/class="play sig-play[^"]*\bst-on\b/.test(B.html()) && !/ic-dock/.test(B.html()) && !/has-dock/.test(B.html()), 'the starter bench has no dock');
}

/* ---------- every flat written job, drawn in icons ---------- */
{
  const U = boot({ icons: 'icons', globals: wide });
  const bad = [];
  flat.forEach(f => {
    if (f.set === 'academy') return;
    U.click('sig-job', { set: f.set, id: f.id });
    U.click('sig-drawer-close');
    let ok = iconsOn(U) && /<svg class="ic-g"/.test(btn(U, 'sig-manual'));
    // Every button the layer knows has a label; none is left with neither words nor a picture.
    const n = f.job.rig.parts.length;
    for (let i = 0; i < n && ok; i += Math.max(1, Math.floor(n / 4))) {
      U.click('sig-sel', { s: 'p' + i });
      const empty = /<button class="[^"]* ic" data-act="sig-[a-z-]+"[^>]*><\/button>/.test(U.html());
      const unlabeled = (U.html().match(/<button class="[^"]* ic" [^>]*>/g) || []).some(b => !/aria-label="[^"]+"/.test(b) || !/data-tip="[^"]+"/.test(b));
      if (empty || unlabeled) ok = false;
    }
    if (!ok) bad.push(f.id);
    U.click('sig-unsel');
    U.click('sig-leave');
  });
  U.expect(!bad.length, 'every flat written job draws in icons with labelled buttons: ' + bad.join(', '));
  U.sane('icons, after every job');
}

T.done('svc-icons');
