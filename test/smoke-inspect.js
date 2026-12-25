/* Inspections and time limits on the service play screen: signing off (proven, on a hunch, a missed fault), false
   alarms, time left in the HUD, actions refused when time runs out, and handing a timed job back. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const { boot } = require('./harness.js');

const T = boot({ ext: "ACT['t-start'] = function (el) { sigStart(KS.decode2(el.getAttribute('data-code')), { kind: 'random', level: 1 }); };" });
function sel() { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(s) { if (sel() !== s) T.click('sig-sel', { s }); }
function stamp() { const m = /<div class="stamp [^"]*">([^<]*)<\/div>/.exec(T.html()); return m ? m[1] : ''; }
const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
function start(set, id) { T.hash('#service'); T.click('sig-job', { set, id }); }
function signoff() { T.click('sig-signoff'); T.click('sig-signoff-yes'); }
const W = sk => S.skinWords(sk);

/* ---------- a healthy car: released on a hunch, then released with proof ---------- */
{
  const jb = job('i-hatch'), word = S.signoffWord('car');
  start('buy', 'i-hatch');
  let h = T.html();
  T.expect(h.includes('data-act="sig-signoff">' + word + ' · free</button>'), 'an inspection offers ' + word);
  T.expect(/<b>30 min<\/b><span>time left<\/span>/.test(h), 'the HUD shows the time left');
  T.click('sig-signoff');
  T.expect(T.has('sig-signoff-yes') && /missed fault: the worst result/.test(T.html()), 'signing off asks first, and says what is at stake');
  T.click('sig-end-no');
  T.expect(!T.has('sig-signoff-yes') && stamp() === '' && /class="bench sig-bench"/.test(T.html()), 'Not yet closes the question, and the job is still open');
  signoff();
  T.expect(stamp() === S.verdictWord('car', 'cleared-hunch'), 'signing off at once is ' + S.verdictWord('car', 'cleared-hunch') + ', got ' + stamp());
  T.expect(T.html().includes('<h2>Nothing was wrong.</h2>'), 'the result says nothing was wrong');
  T.sane('hunch');
  T.click('sig-leave');
  start('buy', 'i-hatch');
  const v = S.validate(jb.rig, 400000);
  v.line.forEach(a => { if (a.k === 'signoff') return; pick('p' + a.p); T.click('sig-' + a.k); });
  signoff();
  T.expect(stamp() === S.verdictWord('car', 'cleared'), 'checking everything first is ' + S.verdictWord('car', 'cleared') + ', got ' + stamp());
  T.expect(T.html().includes('aria-label="3 of 3 stars"'), 'proven at par: three stars');
  T.click('sig-leave');
}

/* ---------- a faulty car signed off: the missed fault ---------- */
{
  start('buy', 'i-sedan');
  signoff();
  T.expect(stamp() === S.verdictWord('car', 'missed'), 'signing off a faulty car is a missed fault, got ' + stamp());
  T.expect(!/aria-label="[123] of 3 stars"/.test(T.html()), 'a missed fault earns no stars');
  T.expect(T.html().includes(S.verdictLine('car', 'missed')), 'the result explains the missed fault');
  T.click('sig-leave');
}

/* ---------- a healthy car "repaired": the false alarm ---------- */
{
  start('buy', 'i-hatch');
  pick('p2'); T.click('sig-fix'); T.click('sig-mode', { mode: 0 }); T.click('sig-fix-yes');
  T.expect(stamp() === S.verdictWord('car', 'false-alarm'), 'fixing a part on a healthy car is a false alarm, got ' + stamp());
  T.click('sig-leave');
}

/* ---------- the flight line speaks aircraft ---------- */
{
  start('flight', 'p-ready');
  T.expect(T.html().includes('data-act="sig-signoff">' + S.signoffWord('aircraft') + ' · free</button>'), 'the flight line offers ' + S.signoffWord('aircraft'));
  signoff();
  T.expect(stamp() === S.verdictWord('aircraft', 'cleared-hunch'), 'an aircraft signed off at once: ' + stamp());
  T.click('sig-leave');
}

/* ---------- a timed job that is not an inspection: time runs out, and it can be handed back ---------- */
{
  const rig = JSON.parse(JSON.stringify(job('g-crank').rig));
  rig.limit = { min: 30 };
  const v = S.validate(rig, 400000);
  T.expect(v.ok, 'the timed test rig validates (' + v.errors.join(' ') + ')');
  T.click('t-start', { code: S.encode2(rig) });
  T.expect(!T.has('sig-signoff') && T.has('sig-giveup'), 'a timed repair offers Hand it back, not a signoff');
  // Spend the time: scope every point until nothing more fits.
  let guard = 0;
  for (let i = 0; i < rig.parts.length && guard++ < 40; i++) { pick('p' + i); if (T.has('sig-scope')) T.click('sig-scope'); }
  const left = /<b>([^<]*)<\/b><span>time left<\/span>/.exec(T.html());
  T.expect(left && /^(\d+) min$/.test(left[1]), 'time left is shown as it runs down: ' + (left && left[1]));
  T.click('sig-giveup'); T.click('sig-giveup-yes');
  T.expect(stamp() === 'Handed back', 'handing it back ends the job, got ' + stamp());
  T.expect(T.saved().log.slice(-1)[0].s === 0, 'a handed-back job is recorded as not solved');
  T.sane('handed back');
  T.click('sig-leave');
}

/* ---------- declining a question commits nothing: Not yet, the x, a click outside, Escape ---------- */
{
  const N = boot({ ext: "ACT['t-start'] = function (el) { sigStart(KS.decode2(el.getAttribute('data-code')), { kind: 'random', level: 1 }); }; window.__sig = function () { return app.sig; };" });
  const g = () => N.sandbox.__sig();
  const nsel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(N.html()); return m ? m[1] : null; };
  const nstamp = () => (/<div class="stamp [^"]*">([^<]*)<\/div>/.exec(N.html()) || [])[1] || '';
  const state = () => { const G = g().G; return JSON.stringify([G.tests, G.wrong, G.steps.length, G.bill || null, !!G.solved, !!G.failed, G.verdict || '', G.opn, G.cfg]); };
  const kept = () => JSON.stringify([N.saved().log || [], (N.saved().x || {}).signal || null]);
  // A board with a module that can be swapped, and the timed repair of the block above.
  let swapRig = null, mod = -1;
  for (let seed = 1; seed < 400 && !swapRig; seed++) {
    const rig = S.generate2(seed, 1), v = S.validate(rig, 200000);
    if (!v.ok) continue;
    mod = rig.modules.findIndex((m, k) => S.canSwap(S.newGame(v.C), k));
    if (mod >= 0) swapRig = rig;
  }
  N.expect(!!swapRig, 'a generated board with a module to swap');
  const timed = JSON.parse(JSON.stringify(job('g-crank').rig));
  timed.limit = { min: 30 };
  const asks = [
    ['the swap question', 'sig-swap-no', 'sig-swap-yes', () => N.click('t-start', { code: S.encode2(swapRig) }), () => { if (nsel() !== 'm' + mod) N.click('sig-sel', { s: 'm' + mod }); N.click('sig-swap'); }],
    ['the sign-off question', 'sig-end-no', 'sig-signoff-yes', () => { N.hash('#service'); N.click('sig-job', { set: 'buy', id: 'i-hatch' }); }, () => N.click('sig-signoff')],
    ['the hand-back question', 'sig-end-no', 'sig-giveup-yes', () => N.click('t-start', { code: S.encode2(timed) }), () => N.click('sig-giveup')]
  ];
  for (const [what, no, yes, begin, ask] of asks) {
    begin();
    N.click('sig-drawer-close');                           // the briefing steps aside
    const game = g(), before = state(), was = kept();
    // The x is the panel's own (sig-unsel): it closes the question and the pick. The other three close the question alone.
    const ways = [['Not yet', () => N.click(no)], ['its x', () => N.click('sig-unsel')], ['a click outside', () => N.handlers.click({ target: { closest: () => null } })], ['Escape', () => N.key('Escape')]];
    for (const [how, close] of ways) {
      ask();
      N.expect(N.has(yes) && N.html().includes('data-dismissible="' + no + '"') && N.html().includes('class="x-close" data-act="sig-unsel"'), what + ': asked, with Not yet and an x, before ' + how);
      close();
      N.expect(!N.has(yes) && !N.html().includes('data-dismissible="' + no + '"'), what + ': gone after ' + how);
      N.expect(nsel() === (yes === 'sig-swap-yes' && how !== 'its x' ? 'm' + mod : ''), what + ': ' + how + ' closes the question and nothing else');
      N.expect(g() === game && state() === before && kept() === was, what + ': ' + how + ' spends and records nothing (' + state() + ')');
      N.expect(/class="bench sig-bench"/.test(N.html()) && nstamp() === '' && /Not (solved|decided) yet/.test(N.html()), what + ': the job is still open after ' + how);
    }
    N.sane(what + ' declined');
    N.click('sig-leave');
  }
}

/* ---------- a double tap answers no question it opened, and pays once ---------- */
{
  const D = boot({ ext: "ACT['t-start'] = function (el) { sigStart(KS.decode2(el.getAttribute('data-code')), { kind: 'random', level: 1 }); }; window.__sig = function () { return app.sig; };" });
  const g = () => D.sandbox.__sig();
  const dstamp = () => (/<div class="stamp [^"]*">([^<]*)<\/div>/.exec(D.html()) || [])[1] || '';
  // A click as the browser sends it, with the event's own time (D.click sends none, and is never held back).
  const tap = (act, attrs, t) => {
    attrs = attrs || {};
    const target = { disabled: false, getAttribute: k => (k === 'data-act' ? act : (attrs[k.replace('data-', '')] !== undefined ? String(attrs[k.replace('data-', '')]) : null)) };
    D.handlers.click({ timeStamp: t, target: { closest: () => target } });
  };
  // Sign it off.
  D.hash('#service'); D.click('sig-job', { set: 'buy', id: 'i-sedan' });
  D.click('sig-drawer-close');
  tap('sig-signoff', {}, 1000); tap('sig-signoff-yes', {}, 1150);
  D.expect(D.has('sig-signoff-yes') && dstamp() === '' && g().G.steps.length === 0 && !g().recorded, 'the second tap of a double tap on the sign-off does not answer the question');
  tap('sig-signoff-yes', {}, 1700);
  D.expect(dstamp() === S.verdictWord('car', 'missed') && g().recorded === true, 'a Yes tapped after a moment signs it off: ' + dstamp());
  D.click('sig-leave');
  // Hand it back.
  const timed = JSON.parse(JSON.stringify(job('g-crank').rig));
  timed.limit = { min: 30 };
  D.click('t-start', { code: S.encode2(timed) });
  D.click('sig-drawer-close');
  tap('sig-giveup', {}, 5000); tap('sig-giveup-yes', {}, 5200);
  D.expect(D.has('sig-giveup-yes') && dstamp() === '' && !g().G.failed, 'nor on the hand-back');
  tap('sig-giveup-yes', {}, 5600);
  D.expect(dstamp() === 'Handed back', 'a Yes tapped after a moment hands it back: ' + dstamp());
  D.click('sig-leave');
  // A hint asked for twice with nothing done between is one hint.
  D.click('t-start', { code: S.encode2(JSON.parse(JSON.stringify(job('g-crank').rig))) });
  D.click('sig-drawer-close');
  tap('sig-hint', {}, 9000);
  const t1 = g().G.tests, h1 = JSON.stringify(g().hint), n1 = g().G.steps.length;
  tap('sig-hint', {}, 9100); D.click('sig-hint');
  D.expect(g().G.hints === 1 && g().G.tests === t1 && g().G.steps.length === n1 && JSON.stringify(g().hint) === h1, 'the same hint is shown again, not bought again (' + g().G.tests + ' tests, ' + g().G.hints + ' hints)');
  D.click('sig-leave');
  // A switch flipped by a double tap flips once.
  let swRig = null, sw = -1;
  for (let seed = 1; seed < 400 && !swRig; seed++) {
    const rig = S.generate2(seed, 1), v = S.validate(rig, 200000);
    const open = v.ok ? v.C.sw.filter(i => v.C.modOf[i] < 0 && S.actCost(v.C, { k: 'flip', p: i }) === 1) : [];
    if (open.length) { swRig = rig; sw = open[0]; }
  }
  D.expect(!!swRig, 'a generated board with a switch in the open');
  D.click('t-start', { code: S.encode2(swRig) });
  D.click('sig-drawer-close');
  D.click('sig-sel', { s: 'p' + sw });
  const cfg0 = g().G.cfg, t0 = g().G.tests;
  tap('sig-flip', {}, 20000); tap('sig-flip', {}, 20180);
  D.expect(g().G.cfg !== cfg0 && g().G.tests === t0 + 1, 'a double tap on the switch flips it once, for one test');
  tap('sig-flip', {}, 20900);
  D.expect(g().G.cfg === cfg0 && g().G.tests === t0 + 2, 'a tap after a moment flips it back');
  D.click('sig-flip'); D.click('sig-flip');
  D.expect(g().G.cfg === cfg0 && g().G.tests === t0 + 4, 'presses with no time of their own (the F key) are never held back');
  D.click('sig-leave');
}

T.done('inspect');
