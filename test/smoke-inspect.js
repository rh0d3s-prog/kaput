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
  T.expect(!T.has('sig-signoff-yes'), 'Not yet closes the question');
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

T.done('inspect');
