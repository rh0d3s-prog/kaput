/* Senses on the service play screen (src/ext/signal*.js): sense buttons only on sense rigs, their price, the chips
   and their labels, the log, nothing healthy on the bench with Coach off, Call your shot on a sense, closing, and the
   phone result that fits. Expectations come from the signal engine in Node. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const H = require('./harness.js'), boot = o => H.boot(Object.assign({ manAll: true }, o || {}));
const T = boot({ hash: '#service' });
const garage = SC.sets().find(s => s.id === 'garage');
const job = id => garage.jobs.find(j => j.id === id);
const text = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
const sel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
const tests = () => Number((/<b>(\d+)<\/b><span>tests?<\/span>/.exec(T.html()) || [])[1]);
const billMin = () => (/<span>bill · ([^<]*)<\/span>/.exec(T.html()) || [])[1];
const tray = () => (/<section class="tray[^"]*"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
const board = () => (/<svg class="board sig-board"[\s\S]*?<\/svg>\s*<\/div>/.exec(T.html()) || [''])[0];
const log = () => (/<section class="log sig-log"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
const outside = () => T.handlers.click({ target: { closest: () => null } });
const HEAT = S.SENSES.indexOf('heat'), SOUND = S.SENSES.indexOf('sound');
function start(id) { T.hash('#service'); T.click('sig-job', { set: 'garage', id }); T.click('sig-drawer-close'); }

/* ---------- sense buttons only on sense rigs ---------- */
for (const jb of garage.jobs) {
  start(jb.id);
  const C = S.validate(jb.rig, 400000).C, on = S.sensesOn(jb.rig);
  let seen = false;
  jb.rig.parts.forEach((p, i) => { if (T.html().includes('data-s="p' + i + '"')) { pick('p' + i); if (T.has('sig-sense')) seen = true; } });
  T.expect(seen === on, jb.id + ': sense buttons ' + (on ? 'offered' : 'never offered') + ' (a sense rig: ' + on + ')');
  if (!on) T.expect(!T.html().includes('sig-chip-sense') && !T.html().includes('sig-legend-senses'), jb.id + ': no sense chips or legend without senses');
  T.click('sig-leave');
}

/* ---------- g-blower: price, chips, labels, log, Coach off, the quick look ---------- */
{
  const jb = job('g-blower'), C = S.validate(jb.rig, 400000).C, P = jb.rig.parts, relay = P.findIndex(p => p.n === 'Blower relay'), blower = P.findIndex(p => p.n === 'Blower');
  const SMELL = S.SENSES.indexOf('smell'), LOOK = S.SENSES.indexOf('look'), quiet = S.senseWord('car', 'sound', 0), click = S.senseWord('car', 'sound', 5);
  start('g-blower');
  let h = T.html();
  T.expect(/class="sig-chip sig-chip-sense free"[^>]*aria-label="Listen at Blower: silent, free"/.test(h), 'the free sound at the Blower is a chip from the start, labelled in words');
  T.expect(h.includes('sig-legend-senses') && h.includes('Listen and feel for heat are tests. A smell or a sight that stands out is noticed for free.'), 'the legend says listening and feeling are tests, and noticing is free');
  T.expect(!/aria-label="(Smell|Look) at [^"]*: (nothing|clean)/.test(h), 'nothing unusual is never drawn: the quick look shows only what stands out');
  pick('p' + blower);
  T.expect(/Listen: <b>silent<\/b> <span class="muted">\(free\)<\/span>/.test(tray()), 'the tray says what is heard at the Blower, and that it was free');
  T.expect(!tray().includes('data-sense="' + SOUND + '"'), 'a free sense is not offered for a price');
  pick('p' + relay);
  const t = tray();
  ['Listen', 'Feel for heat'].forEach(n => T.expect(t.includes(n + ' · 1 test<span class="sig-price"> · 2 min</span>'), 'the relay offers ' + n + ' for 1 test and 2 minutes'));
  T.expect(!t.includes('data-sense="' + SMELL + '"') && !t.includes('data-sense="' + LOOK + '"') && !/Sniff|Look closely/.test(t), 'smell and look are never offered as tests');
  T.expect(!/should|healthy|expected/i.test(text(t)), 'with Coach off the tray never says what the relay should sound like');
  T.click('sig-sense', { sense: SOUND });
  T.expect(tests() === 1 && billMin() === '2 min', 'listening costs 1 test and 2 minutes on the bill (' + tests() + ', ' + billMin() + ')');
  T.expect(new RegExp('aria-label="Listen at Blower relay: ' + quiet + '"').test(board()), 'the board shows a sound chip at the relay with its words');
  T.expect(new RegExp('Listen: <b>' + quiet + '</b>').test(tray()), 'the reading stays in the tray');
  T.expect(text(log()).includes('Listened at Blower relay : ' + quiet + '.'), 'the log says Listened at Blower relay: ' + quiet + '.');
  T.expect(!tray().includes('data-sense="' + SOUND + '"'), 'a sense read once is not offered again');
  T.expect(!/should|healthy|expected/i.test(text(board())), 'the board never shows a healthy reading with Coach off');
  pick('p' + P.findIndex(p => p.n === 'Horn relay'));
  T.click('sig-sense', { sense: SOUND });
  T.expect(text(log()).includes('Listened at Horn relay : ' + click + '.'), 'the log says Listened at Horn relay: ' + click + '.');
  T.expect(new RegExp('aria-label="Listen at Blower relay: ' + quiet + '"').test(board()), 'readings stay visible after other tests');
  T.sane('senses g-blower');
  T.click('sig-manual');
  h = T.html();
  T.expect(h.includes('What you can sense') && new RegExp('<tr data-sp="\\d+"><th scope="row">Blower relay</th><td>Listen</td><td>' + click + '</td>').test(h), 'the manual lists the healthy sound of the relay');
  T.click('sig-drawer-close');
  // Open the cluster, then fix: proven.
  T.click('sig-sel', { s: 'm0' }); T.click('sig-open');
  pick('p' + relay); T.click('sig-fix'); T.click('sig-mode', { mode: S.MODES.indexOf('dead') }); T.click('sig-fix-yes');
  T.expect(/<div class="stamp [^"]*">Proven<\/div>/.test(T.html()), 'listening at the relay, opening the cluster and fixing it is a proven repair');
  const res = (/<section class="result sig-result">[\s\S]*<\/section>/.exec(T.html()) || [''])[0], front = res.split('<p class="sig-more">')[0];
  T.expect(/<h2>The blower relay [^<]*\.<\/h2>/.test(front) && front.includes('sig-billline') && front.includes('data-act="sig-again"') && front.includes('data-act="sig-leave"'), 'the result first view: verdict line, bill line, buttons');
  T.expect(!front.includes('sig-faultline') && !front.includes('class="sig-move"') && !front.includes('class="sig-bill"') && !front.includes('sig-why') && !front.includes('That is proof'), 'meaning, move, bill card and why are behind Details');
  T.expect(res.includes('data-act="sig-details">Details<') && /<div class="fit-sheet-back" hidden>/.test(res) && res.includes('sig-faultline') && res.includes('class="sig-bill"'), 'Details holds the rest');
  T.sane('senses result');
  T.click('sig-leave');
}

/* ---------- g-fuelpump: the free click, and a hint that names a sense ---------- */
{
  start('g-fuelpump');
  const b = board();
  T.expect(/aria-label="Listen at Pump relay: clicking, free"/.test(b) && /aria-label="Listen at Fuel pump: silent, free"/.test(b), 'the click and the silent pump are free chips');
  T.expect(!/should|healthy|expected/i.test(text(b)), 'the free chips never say what is normal');
  T.click('sig-leave');
}

/* ---------- Call your shot on a sense ---------- */
{
  const jb = job('g-blower'), P = jb.rig.parts, relay = P.findIndex(p => p.n === 'Blower relay'), quiet = S.senseWord('car', 'sound', 0), click = S.senseWord('car', 'sound', 5);
  start('g-blower');
  T.change('sig-call', { checked: true });
  pick('p' + relay);
  T.click('sig-sense', { sense: SOUND });
  let t = tray();
  T.expect(tests() === 0 && t.includes('class="sig-call"') && (t.match(/data-act="sig-call-sense"/g) || []).length === S.SENSE_READS.sound.length, 'a sense first asks for a call among its readings, and costs nothing yet');
  T.expect(t.includes('when you listen at Blower relay'), 'the call row names the sense and the point');
  T.expect(!/should|healthy|expected/i.test(text(t)) && !t.includes('sig-info'), 'nothing in the call hints at the answer');
  T.click('sig-call-cancel');
  T.expect(!tray().includes('class="sig-call"') && tests() === 0, 'Cancel closes the call row and spends nothing');
  T.click('sig-sense', { sense: SOUND }); outside();
  T.expect(!T.html().includes('class="sig-call"') && tests() === 0, 'a click outside closes the call row and spends nothing');
  pick('p' + relay); T.click('sig-sense', { sense: SOUND }); T.key('Escape');
  T.expect(!T.html().includes('class="sig-call"') && tests() === 0 && sel() === 'p' + relay, 'Escape closes the call row first, the part stays picked');
  T.key('Escape');
  T.expect(sel() === '' && T.html().includes('class="play sig-play'), 'a second Escape closes the tray, still on the job');
  // A right call by key: 1 is the first reading, silent.
  pick('p' + relay); T.click('sig-sense', { sense: SOUND }); T.key('1');
  T.expect(tests() === 1 && text(log()).includes('Listened at Blower relay : ' + quiet + '. You called ' + quiet + ': right .'), 'key 1 calls silent, and the log says it was right');
  // A wrong call by button, and no idea.
  pick('p' + P.findIndex(p => p.n === 'Horn relay'));
  T.click('sig-sense', { sense: SOUND });
  T.click('sig-call-sense', { v: 0 });
  T.expect(text(log()).includes('Listened at Horn relay : ' + click + '. You called ' + quiet + ': wrong .'), 'a wrong sense call is logged as wrong');
  T.click('sig-sense', { sense: S.SENSES.indexOf('heat') });
  T.click('sig-call-none');
  T.expect(/Felt for heat at Horn relay : [^.]+\. No call\./.test(text(log())), 'no idea takes the reading with no call');
  T.click('sig-sel', { s: 'm0' }); T.click('sig-open');
  pick('p' + relay); T.click('sig-fix'); T.click('sig-mode', { mode: S.MODES.indexOf('dead') }); T.click('sig-fix-yes');
  T.expect(/Called 1 of 2 readings right\. 1 reading was taken with no call\./.test(T.html()), 'the result counts sense calls');
  T.sane('senses calls');
  T.change('sig-call-pref', { checked: false });
  T.click('sig-leave');
}

/* ---------- a module sense: heat and smell from outside a closed cover ---------- */
{
  let rig = null;
  for (let seed = 1; seed < 400 && !rig; seed++) {
    const r = S.generate2(seed, 1, { senses: true });
    if (!r.senses || !r.modules.length) continue;
    const v = S.validate(r, 200000);
    if (v.ok && S.canSense(S.newGame(v.C), { k: 'sense', m: 0, s: HEAT })) rig = r;
  }
  T.expect(!!rig, 'found a generated sense rig with a module');
  if (rig) {
    const U = boot({ ext: "ACT['t-start'] = function (el) { sigStart(KS.decode2(el.getAttribute('data-code')), { kind: 'random', level: 1 }); };" });
    U.click('t-start', { code: S.encode2(rig) }); U.click('sig-drawer-close');
    U.click('sig-sel', { s: 'm0' });
    U.expect(U.html().includes('data-act="sig-sense" data-sense="' + HEAT + '"'), 'a closed module offers Feel for heat');
    U.click('sig-sense', { sense: HEAT });
    const st = S.act(S.newGame(S.validate(rig, 200000).C), { k: 'sense', m: 0, s: HEAT });
    const w = S.senseWord(rig.skin, HEAT, st.val);
    U.expect(U.html().includes('aria-label="' + S.senseName(rig.skin, HEAT) + ' at ' + rig.modules[0].name + ': ' + w + '"'), 'the module heat chip is drawn with its words: ' + w);
    U.expect(U.html().includes(S.senseName(rig.skin, HEAT) + ': <b>' + w + '</b>'), 'the module tray shows the reading');
    U.sane('module sense');
  }
}

/* ---------- phones: sheets sit above the tab bar, toasts sit at the top ---------- */
{
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'signal.css'), 'utf8');
  T.expect(/\.wrap\.screen-sigplay\.has-tabs \.sig-play \.play-side > \.sig-result,[\s\S]{0,200}bottom: calc\(56px/.test(css), 'on phones the result sheet sits above the tab bar');
  T.expect(/body:has\(\.wrap\.screen-sigplay\) \.toast:not\(\[hidden\]\) \{ top:/.test(css) && /-webkit-line-clamp: 2/.test(css), 'on phones a toast shows at the top, two lines at most');
}

T.done('senses');
