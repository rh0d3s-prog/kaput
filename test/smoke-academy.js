/* The Academy on the page (src/ext/tutor.js): the Learn section's layout, the lesson tiles, the guide (points, steps
   back, closes three ways, never tells the answer), the field note and the next lesson, old Bench basics progress,
   and no ON/OFF wording in Learn, Today or the start screen. */
'use strict';
const { boot } = require('./harness.js');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
require('../src/sigpacks/0-academy.js');
const LESSONS = SC.sets().find(s => s.id === 'academy').jobs;
const END = /When you are sure which part failed|When you have seen every function work/;
const FAULT_WORDS = /\b(broken|dead|short|shorted|weak|noisy|gappy|stuck|faulty|fault|blown|culprit|guilty|should|healthy|expected)\b/i;
const ONOFF = /\bON\b|\bOFF\b|on or off|stuck on|stuck off/;
const screenOf = T => (/wrap screen-([a-z0-9-]+)/.exec(T.els.app.className) || [])[1];
const guide = T => (/<div class="acad-guide"[\s\S]*?<p class="acad-guide-text">([\s\S]*?)<\/p><\/div>/.exec(T.html()) || [])[1];
const target = T => (/<g class="[^"]*acad-target[^"]*" data-act="sig-sel" data-s="([pm]\d+)"/.exec(T.html()) || [])[1];
const pointed = T => (/data-act="([a-z-]+)" data-tour="1"/.exec(T.html()) || [])[1];
const sel = T => (/class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()) || [])[1];
const stamp = T => (/<div class="stamp [^"]*">([^<]*)<\/div>/.exec(T.html()) || [])[1];
const outside = T => T.handlers.click({ target: { closest: () => null } });
const escape = T => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });

/* ---------- Learn ---------- */
let T = boot({ hash: '#learn' });
T.sane('learn');
let h = T.html();
const order = ['data-to="academy"', 'data-to="guide"', 'data-to="service-guide"', 'data-to="rules"'].map(s => h.indexOf(s));
T.expect(order.every((x, i) => x >= 0 && (i === 0 || x > order[i - 1])), 'Learn: Academy, then Field notes, How to troubleshoot, How it works');
T.expect(/data-group="Path"[\s\S]*<h2>Look it up<\/h2>/.test(h) && /0 of 14 done/.test(h) && (h.match(/class="lr-dot/g) || []).length >= 14, 'Learn has the path and the reference shelf, with Academy progress');
T.expect(!/data-to="jobs-basics"|Bench basics/.test(h), 'no Bench basics card in Learn');
// No ON/OFF wording in Learn and everything it leads to, Today, or the start screen.
const shown = [['learn', h]];
['academy', 'guide', 'rules', 'service-guide', 'home', 'start'].forEach(s => { T.click('go', { to: s }); T.sane(s); shown.push([s, T.html()]); });
T.click('go', { to: 'rules' });
['read', 'covers', 'fix', 'fix-v', 'manual', 'bill'].forEach(t => { T.click('fit-topic', { view: 'how-rules', tab: t }); shown.push(['rules ' + t, T.html()]); });
T.click('fit-tab', { view: 'how', tab: 'play' });
['w0', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7'].forEach(t => { T.click('fit-topic', { view: 'how-play', tab: t }); shown.push(['ways ' + t, T.html()]); });
shown.forEach(([s, x]) => { const text = x.replace(/<[^>]+>/g, ' '); T.expect(!ONOFF.test(text), s + ': no ON/OFF wording' + (ONOFF.test(text) ? ' -> ' + (/.{0,40}(\bON\b|\bOFF\b|on or off|stuck on|stuck off).{0,40}/.exec(text) || [''])[0] : '')); });

/* ---------- the Academy ---------- */
T.click('go', { to: 'academy' });
h = T.html();
T.expect((h.match(/data-act="acad-lesson" data-i="\d+"/g) || []).length === 14 && /aria-current="step"/.test(h) && h.includes('Read before you test') && h.includes('Call your shot'), 'fourteen lesson tiles, the next one marked');

/* ---------- the guide: lesson 1 ---------- */
T = boot({ hash: '#home', explain: 'manual' });
T.expect(/data-act="acad-lesson" data-i="0">Start lesson 1/.test(T.html()), 'Today points a new player at lesson 1');
T.click('acad-lesson', { i: 0 });
T.expect(screenOf(T) === 'sigplay' && !guide(T), 'lesson 1 opens on its briefing, the guide waits');
T.click('sig-drawer-close');
T.expect(/Tap <b>Right lamp<\/b>/.test(guide(T)) && target(T) === 'p6', 'the guide points at the lit lamp');
T.click('sig-sel', { s: 'p6' }); T.sane('guide look');
T.expect(/supply and the fuse/.test(guide(T)) && /Next: tap <b>Left cord<\/b>/.test(guide(T)) && target(T) === 'p3', 'and says why, then at once where to tap next');
T.click('sig-sel', { s: 'p5' });
T.expect(/Tap <b>Left cord<\/b>/.test(guide(T)) && target(T) === 'p3', 'then it points at the next part to test');
T.click('sig-sel', { s: 'p3' });
T.expect(pointed(T) === 'sig-meter' && /Measure it/.test(guide(T)), 'with the part picked, it points at the meter');
T.click('sig-meter'); T.sane('after the meter');
// Checking the reading: the guide takes the player to the manual's test point table, the row lit.
T.expect(/Now check that reading/.test(guide(T) || '') && /<b>Left cord<\/b> gave <b>no voltage<\/b>/.test(guide(T)) && pointed(T) === 'sig-manual' && !target(T), 'after the reading the guide points at the Manual, to check it');
T.click('sig-manual'); T.sane('manual from the guide');
h = T.html();
T.expect(/class="man-tab on"[^>]*data-tab="tp"/.test(h) && /<tr data-tp="3" class="acad-row">/.test(h), 'the manual opens on the test point table with the reading\'s row lit');
T.expect(/class="acad-guide acad-inman"[\s\S]*working <b>Left cord<\/b> reads: <b>normal voltage<\/b>\. You read <b>no voltage<\/b>\. They differ/.test(h), 'and the guide says what the row is, and that the two differ');
T.expect(T.saved().x.academy.cmp === 1, 'a checked reading counts toward the guide stepping back');
T.click('sig-drawer-close');
T.expect(END.test(guide(T) || '') && /gets the right thing in and gives the wrong thing out/.test(guide(T)) && !/<b>Left cord<\/b>/.test(guide(T)) && !target(T) && !pointed(T), 'then it says how a job ends and that one part is left, never naming it, pointing at nothing');
T.expect(!/data-act="sig-fix" data-tour/.test(T.html()), 'it never points at the fix');
// The fix sheet, "So what was it?" and the result keep a line of the guide.
T.click('sig-fix');
T.expect(/class="acad-guide acad-fix"[\s\S]*You read <b>no voltage<\/b> at Left cord\. What goes in comes from <b>Fuse<\/b>, and your readings have already cleared it/.test(T.html()), 'the fix sheet keeps the guide: what was read there, and that its feed is cleared');
T.click('sig-mode', { mode: 0 }); T.click('sig-fix-yes');
T.expect(/class="acad-guide acad-ex"[\s\S]*follow the wires/.test(T.html()) && !/class="acad-why"/.test(T.html()), '"So what was it?" has the guide beside it, and the result line waits for the answer');
T.click('fr-ex', { i: 0 });
T.expect(T.saved().x.academy.ex === 1, 'an answered question counts toward the guide stepping back');
h = T.html();
T.expect(/<p class="acad-why"><b>Proven<\/b> means your readings left only one part/.test(h), 'the result says what Proven and the stars mean');
T.expect(stamp(T) === 'Proven' && /class="acad-note"[\s\S]*Field note 01[\s\S]*Read before you test/.test(h) && /data-act="acad-next">Next lesson/.test(h), 'the result shows the field note and a Next lesson button');
T.expect(T.saved().x.signal.jobs.L01 && T.saved().x.signal.jobs.L01.stars === 3, 'the lesson is saved under its id');
T.click('acad-next');
T.expect(/<h1>Dim bench lamp<\/h1>/.test(T.html()), 'Next lesson opens lesson 2');
T.click('sig-leave');
T.expect(screenOf(T) === 'academy' && /1\/14 done/.test(T.html()), 'Leave returns to the Academy, with progress');
T.click('go', { to: 'guide' });
T.expect(/Read before you test/.test(T.html()) && /1\/14 notes/.test(T.html()) && /Finish lesson 2/.test(T.html()), 'Field notes holds the note of lesson 1, the rest locked');
T.click('go', { to: 'academy' });
T.click('acad-lesson', { i: 0 }); T.click('sig-drawer-close');
T.expect(!guide(T), 'a lesson already done plays without the guide');

/* ---------- the guide closes by its x or Escape, and stays closed; a click outside passes it by ---------- */
{
  const U = boot({ hash: '#home' });
  U.click('acad-lesson', { i: 2 }); U.click('sig-drawer-close');
  outside(U);
  U.expect(!!guide(U), 'a tap on the empty board leaves the floating guide open');
  U.click('sig-sel', { s: 'p1' });
  outside(U);
  U.expect(!!guide(U) && sel(U) === '' && !((U.saved().x.academy || {}).off || {}).L03, 'with a part picked it closes the part panel, and the guide stays');
}
{
  // The first briefing: the complaint and Start. The scene and the three numbers are on its other page.
  const U = boot({ hash: '#home' });
  U.click('acad-lesson', { i: 0 });
  const page = () => (/<aside class="sig-drawer sig-brief"[\s\S]*?<\/aside>/.exec(U.html()) || [''])[0];
  U.expect(/class="complaint"/.test(page()) && !/sig-scene|acad-hud-note/.test(page()), 'lesson 1 briefing is only the complaint');
  U.click('brief-tab', { tab: 'bench' });
  U.expect((page().match(/class="sig-scene"/g) || []).length === 1 && /acad-hud-note/.test(page()), 'its other page has the scene and what the numbers count');
}
for (const how of ['x', 'escape']) {
  const U = boot({ hash: '#home' });
  U.click('acad-lesson', { i: 2 }); U.click('sig-drawer-close');
  U.click('sig-sel', { s: 'p1' });
  U.expect(!!guide(U), how + ': the guide is open');
  if (how === 'x') U.click('acad-guide-x'); else escape(U);
  U.expect(!guide(U) && screenOf(U) === 'sigplay', how + ': it closes, and the job stays open');
  if (how === 'escape') U.expect(sel(U) === 'p1', 'escape: only the guide closed, the part stays picked');
  U.expect(U.saved().x.academy && U.saved().x.academy.off.L03 === 1, how + ': it stays closed for that lesson');
  U.click('sig-leave'); U.click('acad-lesson', { i: 2 }); U.click('sig-drawer-close');
  U.expect(!guide(U), how + ': and does not come back next time');
  U.expect(/data-act="acad-guide-on">Guide<\/button>/.test(U.html()), how + ': a Guide button waits on the bench bar');
  U.click('acad-guide-on');
  U.expect(!!guide(U) && !U.saved().x.academy.off.L03 && !/data-act="acad-guide-on"/.test(U.html()), how + ': and brings the guide back');
}

/* ---------- the guide steps back as the player learns ---------- */
{
  // Three readings checked with the guide: the next lesson goes straight from the reading to how a job ends.
  const U = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { academy: { cmp: 3, ex: 2 } } }) }, explain: 'manual' });
  U.click('acad-lesson', { i: 0 }); U.click('sig-drawer-close');
  U.click('sig-sel', { s: 'p6' }); U.click('sig-sel', { s: 'p3' }); U.click('sig-meter');
  U.expect(END.test(guide(U) || '') && pointed(U) !== 'sig-manual', 'after three checked readings the guide no longer walks the manual');
  U.click('sig-fix'); U.click('sig-mode', { mode: 0 }); U.click('sig-fix-yes');
  U.expect(!/class="acad-guide acad-ex"/.test(U.html()), 'after two answered questions "So what was it?" stands alone');
  // A damaged count reads as none.
  const bad = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { academy: { cmp: 'lots', ex: -4 } } }) } });
  bad.click('acad-lesson', { i: 0 }); bad.click('sig-drawer-close');
  bad.click('sig-sel', { s: 'p6' }); bad.click('sig-sel', { s: 'p3' }); bad.click('sig-meter');
  bad.expect(pointed(bad) === 'sig-manual', 'a damaged count still walks the manual');
}
/* ---------- lesson 3: the guide names what is still in doubt, and a hunch says what was left ---------- */
{
  const U = boot({ hash: '#home', explain: 'manual', store: { 'kaput.v1': JSON.stringify({ x: { academy: { cmp: 3, ex: 2 } } }) } });
  U.click('acad-lesson', { i: 2 }); U.click('sig-drawer-close');
  U.click('sig-sel', { s: 'p3' }); U.click('sig-meter');
  U.expect(/Link C<\/b> reads right, so the trouble is after it\. Still in doubt: <b>Link D<\/b>, <b>Link E<\/b>, <b>Link F<\/b> and <b>Lamp<\/b>\. Test the one in the middle/.test(guide(U) || ''), 'a right reading: the parts still in doubt, and test the middle');
  U.click('sig-sel', { s: 'p5' }); U.click('sig-meter');
  U.expect(/Link E<\/b> reads wrong[\s\S]*Still in doubt: <b>Link D<\/b> and <b>Link E<\/b>\. Test what feeds it, <b>Link D<\/b>/.test(guide(U) || ''), 'a wrong reading: what is in doubt, and test the feed');
  U.click('sig-fix'); U.click('sig-fix-yes'); U.click('fr-ex-skip');
  U.expect(/<p class="acad-why"><b>Hunch<\/b> means[^<]*such as Link D\./.test(U.html()), 'a hunch names the part the readings had not cleared');
}
/* ---------- lesson 3: the fix card and the manual card never name the part that failed ---------- */
{
  const card = U => (/<div class="acad-guide acad-fix"[\s\S]*?<p class="acad-guide-text">([\s\S]*?)<\/p><\/div>/.exec(U.html()) || [])[1] || '';
  const U = boot({ hash: '#home', explain: 'manual', store: { 'kaput.v1': JSON.stringify({ x: { academy: { cmp: 3, ex: 2 } } }) } });
  U.click('acad-lesson', { i: 2 }); U.click('sig-drawer-close');
  U.click('sig-sel', { s: 'p3' }); U.click('sig-meter');
  U.click('sig-sel', { s: 'p5' }); U.click('sig-meter');
  U.click('sig-sel', { s: 'p4' }); U.click('sig-meter');
  U.expect(/leave only one part/.test(guide(U) || '') && !/<b>Link E<\/b>/.test(guide(U) || ''), 'three readings leave one part, and the guide does not name it');
  // The part it feeds is picked for the fix: the one part left feeds it, and saying it "could still be the trouble" would be the answer.
  U.click('sig-sel', { s: 'p6' }); U.click('sig-fix');
  U.expect(/You have not tested Link F itself\. What goes in comes from <b>Link E<\/b>\./.test(card(U)), 'the fix card says what feeds the picked part: ' + card(U).slice(0, 80));
  U.expect(!/could still be the trouble|Not yet<\/b> and test/.test(card(U)), 'and never that the one part left could be the trouble');
  U.click('sig-fix-no');
  U.expect(!card(U) && sel(U) === 'p6', 'Not yet closes the sheet and commits nothing');
  // The manual card on a reading that matches: it says the part works, and what that means for where to look.
  const V = boot({ hash: '#home' });
  V.click('acad-lesson', { i: 2 }); V.click('sig-drawer-close');
  V.click('sig-sel', { s: 'p3' }); V.click('sig-meter');
  V.expect(pointed(V) === 'sig-manual', 'with the guide still walking the manual, a reading is checked there');
  V.click('sig-manual');
  V.expect(/class="acad-guide acad-inman"[\s\S]*They match: Link C is working, so look further along\./.test(V.html()), 'a reading that matches says the part is working and to look further along');
}
/* ---------- medals before The bill speak plainly ---------- */
{
  const U = boot({ hash: '#home', starter: true, ext: 'window.__x = { app: app };' }), X = U.sandbox.__x;
  U.click('acad-lesson', { i: 0 }); U.click('sig-drawer-close');
  U.click('sig-sel', { s: 'p3' }); U.click('sig-meter'); U.click('sig-fix'); U.click('sig-mode', { mode: 0 }); U.click('sig-fix-yes');
  const said = String(X.app.toast || '');
  U.expect(/You won a medal\. Your medals are under You\./.test(said) && !/Medal: [^.]*(par|bill)/i.test(said), 'a medal in lesson 1 is toasted plainly, with no par or bill: ' + said.slice(0, 80));
}

/* ---------- every lesson's guide, followed: points at tests only, never says the answer ---------- */
for (let i = 0; i < LESSONS.length; i++) {
  const L = LESSONS[i], v = S.validate(L.rig, 400000), cu = S.culprit(v.C), U = boot({ hash: '#home' });
  U.click('acad-lesson', { i }); U.click('sig-drawer-close');
  if (L.call) U.expect(/id="sig-call" checked/.test(U.html()), L.id + ': Call your shot is on');
  const said = [];
  let checked = 0;
  for (let n = 0; n < 10 && guide(U) && !END.test(guide(U)); n++) {
    const t = target(U), a = pointed(U);
    U.expect(!/^sig-(fix|mode|fix-yes|swap|signoff)/.test(a || ''), L.id + ': the guide never points at a fix or a swap');
    // Checking a reading in the manual: the reading is the player's own, so it is not held to the words below.
    if (a === 'sig-manual') {
      U.expect(/Now check that reading/.test(guide(U)), L.id + ': the Manual is pointed at only to check a reading');
      U.click('sig-manual');
      U.expect(/class="acad-row"/.test(U.html()) && /class="acad-guide acad-inman"/.test(U.html()), L.id + ': the manual opens at the reading\'s row, the guide beside it');
      U.click('sig-drawer-close'); checked++;
      continue;
    }
    said.push(guide(U));
    if (t) U.click('sig-sel', { s: t });
    else if (a) { U.click(a); if (U.has('sig-call-none')) { said.push(guide(U) || ''); U.click('sig-call-none'); } }
    else { const st = L.guide.find(s => s.k === 'look' && sel(U) === s.s); U.click('sig-sel', { s: st ? (st.s === 'p0' ? 'p1' : 'p0') : 'p0' }); }
  }
  U.expect(END.test(guide(U) || '') && !target(U) && !pointed(U), L.id + ': once its steps are done the guide only says how a job ends');
  U.sane(L.id + ' guided');
  const text = said.join(' ').replace(/<[^>]+>/g, '');
  if (L.guide.some(s => s.k === 'meter' || s.k === 'scope')) U.expect(checked >= 1, L.id + ': a guided reading is checked in the manual, with the guide');
  U.expect(said.length >= L.guide.length && !FAULT_WORDS.test(text) && !(cu && new RegExp('\\b' + S.MODES[cu.mode] + '\\b', 'i').test(text)), L.id + ': the guide never says what is wrong or what a reading ought to be: ' + text.slice(0, 80));
}

/* ---------- old Bench basics progress carries over ---------- */
{
  const old = { 'b-meter': { stars: 3, total: 1, par: 1, verdict: 'proven' }, 'b-swap': { stars: 2, total: 4, par: 3, verdict: 'proven' } };
  const U = boot({ hash: '#academy', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: old } } }) } });
  U.sane('academy with old progress');
  U.expect(/2\/14 done · 5 ★/.test(U.html()), 'results saved under b-meter and b-swap count for lessons 2 and 10');
  const J = U.saved().x.signal.jobs;
  U.expect(J.L02 && J.L02.stars === 3 && J.L10 && J.L10.stars === 2 && J['b-meter'], 'they are copied to the lesson ids, and the old ones kept');
  U.click('sig-job', { set: 'basics', id: 'b-cover' });
  U.expect(screenOf(U) === 'sigplay' && /<h1>Silent shop fan<\/h1>/.test(U.html()), 'an old link to a Bench basics job opens its lesson');
  U.hash('#jobs-basics');
  U.expect(/<h1>Academy<\/h1>/.test(U.html()), 'the old Bench basics page opens the Academy');
  const bad = boot({ hash: '#academy', store: { 'kaput.v1': JSON.stringify({ x: { academy: { off: 'x' }, signal: { jobs: { 'b-meter': 'junk', L03: { stars: 'many' } } } } }) } });
  bad.sane('academy with a damaged save');
  bad.click('acad-lesson', { i: 0 }); bad.click('sig-drawer-close');
  bad.expect(!!guide(bad), 'a damaged save still plays, with the guide');
}

T.done('academy');
