/* Feel (src/ext/feel.js): a job's board ripples once as it opens and plays its shop's sting; a proven job runs,
   dances and plays the shop's win; a wrong fix shakes; each motion is on the root for one draw only; Motion: Less
   stops them; nothing moves a part before the fix that the other parts do not also do. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const SY = require('../src/synth.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const { boot } = require('./harness.js');

const EXT = 'window.__v = []; sfx.voice = function (n) { window.__v.push(n); return 1; }; window.__fx = { at: function () { return app.screen + "/" + (app.sig && app.sig.src ? app.sig.src.set : ""); }, moment: fxMoment, stars: fxStarStr, fam: fxFamily, SHOP: FX_SHOP, SKIN: FX_SKIN, shops: SHELL_SHOPS.map(function (p) { return p.id; }) };';
const T = boot({ ext: EXT });
const root = () => T.els.app.className;
const voices = () => T.sandbox.__v;
function sel() { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(s) { if (sel() !== s) T.click('sig-sel', { s }); }
function doAct(a) {
  if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
  if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick('p' + a.p); T.click('sig-' + a.k);
}
const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
const FX = T.sandbox.__fx;

/* ---------- every shop and skin has a sound family that the synth knows ---------- */
{
  const fams = SY.families();
  T.expect(FX.shops.every(id => fams.includes(FX.SHOP[id])), 'every shop has a sound family: ' + FX.shops.filter(id => !fams.includes(FX.SHOP[id])).join(', '));
  T.expect(Object.keys(FX.SKIN).every(k => fams.includes(FX.SKIN[k])), 'every skin falls back to a family');
  T.expect(fams.every(f => SY.voices().includes('sting-' + f) && SY.voices().includes('win-' + f)), 'each family has a sting and a win');
}

/* ---------- stars: the same text, one box a star ---------- */
{
  const txt = h => h.replace(/<[^>]+>/g, '');
  T.expect([0, 1, 2, 3].every(n => txt(FX.stars(n)) === '★★★'), 'three stars of text whatever was earned');
  T.expect((FX.stars(2).match(/class="fx-star"/g) || []).length === 2 && /--fx-i:1/.test(FX.stars(2)), 'two earned stars, in order');
  T.expect(FX.stars(-4) === FX.stars(0) && FX.stars(99) === FX.stars(3) && FX.stars('x') === FX.stars(0), 'a bad count is clamped');
}

/* ---------- opening a job: one ripple, one sting ---------- */
{
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' });
  T.expect(!/ fx-in\b/.test(root()) && /data-dismissible="sig-drawer-close"|Briefing/.test(T.html()), 'a job opens on its briefing, and the board waits behind it: ' + root());
  T.expect(voices().join() === 'crank', 'a job with its own voice opens with that voice, not the sting: ' + voices().join());
  const h = T.html();
  const parts = h.match(/<g class="sig-part[^>]*>/g) || [];
  T.expect(parts.length === jb.rig.parts.length && parts.every(p => /style="--fx-i:\d+;--fx-x:/.test(p)), 'every part carries its column');
  const cols = parts.map(p => +/--fx-i:(\d+)/.exec(p)[1]);
  T.expect(Math.min.apply(null, cols) === 0 && Math.max.apply(null, cols) < 8, 'columns start at 0');
  T.expect((h.match(/<path class="wire"[^>]* style="--fx-i:\d+"/g) || []).length > 0, 'wires carry the column they reach');
  // Nothing in the markup singles out the faulty part: its tag differs from a part of the same type only by place and name.
  const strip = p => p.replace(/data-s="p\d+"|aria-label="[^"]*"|transform="[^"]*"|--fx-i:\d+|--fx-[xy]:[\d.-]+px/g, '');
  const tagOf = i => parts.find(p => p.includes('data-s="p' + i + '"'));
  const twin = jb.rig.parts.findIndex((p, i) => i !== cul.p && p.t === jb.rig.parts[cul.p].t);
  T.expect(twin < 0 || strip(tagOf(cul.p)) === strip(tagOf(twin)), 'the faulty part is drawn like any other of its type');
  T.sane('job opened');

  T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  T.expect(/ fx-in\b/.test(root()), 'closing the briefing shows the board, with its ripple: ' + root());
  T.runTimers(); pick('p0');
  T.expect(!/ fx-/.test(root()), 'the next press drops the motion: ' + root());
  T.click('sig-drawer', { d: 'brief' }); T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  T.expect(!/ fx-in\b/.test(root()), 'opening and closing the briefing again does not replay it: ' + root());
  T.expect(!voices().some(x => /^sting-/.test(x)), 'and plays no sting');

  /* a wrong fix shakes, once */
  const wrongP = jb.rig.parts.findIndex((p, i) => i !== cul.p && p.t !== 'load' && p.t !== 'meter' && p.t !== 'source');
  doAct({ k: 'fix', p: wrongP, mode: 0 });
  T.expect(/ fx-no\b/.test(root()), 'a wrong fix carries fx-no: ' + root());
  T.runTimers(); pick('p0'); pick('p1');
  T.expect(!/ fx-/.test(root()), 'and only for that press');

  /* the proof */
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  const won = T.html();
  T.expect(/Verdict: <b>/.test(won), 'the job ended');
  T.expect(voices().includes('win-engine'), 'a proven job plays the shop\'s win: ' + voices().join());
  T.expect(/ fx-win\b/.test(root()) || / fx-hunch\b/.test(root()), 'the result draw carries the win: ' + root());
  T.expect(/class="fx-star"/.test(won), 'the result\'s stars arrive one at a time');
  T.runTimers(); T.click('sig-details');
  T.expect(!/ fx-(win|hunch|in)\b/.test(root()), 'opening Details does not replay it: ' + root());
  T.sane('job won');
  T.click('sig-details-close'); T.click('sig-leave');
}

/* ---------- the moment, as a rule ---------- */
{
  const g = { G: { solved: false, failed: false, wrong: 0, verdict: '' } };
  T.expect(FX.moment(null) === '' && FX.moment({}) === '', 'no job, no moment');
  T.expect(FX.moment(g) === 'in' && FX.moment(g) === '', 'in, once');
  g.G.wrong = 1; T.expect(FX.moment(g) === 'no' && FX.moment(g) === '', 'no, once per wrong fix');
  g.G.wrong = 2; T.expect(FX.moment(g) === 'no', 'and again for the next one');
  g.G.solved = true; g.G.verdict = 'hunch'; T.expect(FX.moment(g) === 'hunch' && FX.moment(g) === '', 'a fix that was not proven is a hunch, once');
  const fa = { G: { solved: false, failed: false, wrong: 0, verdict: '' } }; FX.moment(fa); FX.moment(fa);
  fa.G.solved = true; fa.G.wrong = 1; fa.G.verdict = 'false-alarm'; T.expect(FX.moment(fa) === 'no' && FX.moment(fa) === '', 'a false alarm is a wrong fix, never a fix, once');
  const p = { G: { solved: true, failed: false, wrong: 0, verdict: 'proven' } };
  T.expect(FX.moment(p) === '', 'a job met already finished plays nothing');
  const q = { G: { solved: false, failed: false, wrong: 0 } }; FX.moment(q);
  q.G.failed = true; q.G.wrong = 3; T.expect(FX.moment(q) === 'bust' && FX.moment(q) === '', 'a lost job is a bust, once');
  const c = { G: { solved: false, failed: false, wrong: 0 } }; FX.moment(c);
  c.G.solved = true; c.G.verdict = 'cleared'; T.expect(FX.moment(c) === 'win', 'an inspection signed off with proof is a win');
  // A bench picked up where it was left: drawn once behind its briefing, then the kept actions are put back.
  const r = { G: { solved: false, failed: false, wrong: 0, verdict: '' }, drawer: 'brief' };
  T.expect(FX.moment(r) === '', 'behind the briefing, nothing yet');
  r.G.wrong = 2; r.drawer = '';
  T.expect(FX.moment(r) === 'in' && FX.moment(r) === '', 'a resumed bench ripples and does not replay its old wrong fixes');
  r.G.wrong = 3; T.expect(FX.moment(r) === 'no', 'a new wrong fix on it still lands');
  const d = { G: { solved: false, failed: false, wrong: 0 }, fx: 'junk' }; T.expect(FX.moment(d) === 'in', 'damaged state is replaced');
}

/* ---------- a deep job ripples too; the Academy has no shop sound ---------- */
{
  T.sandbox.__v.length = 0;
  T.hash('#jobs-car');
  const m = /data-act="(tree-job|sig-job)" data-set="([^"]+)" data-id="([^"]+)"/.exec(T.html());
  T.expect(!!m, 'the whole car lists a job');
  if (m) {
    T.click(m[1], { set: m[2], id: m[3] });
    T.runTimers(); T.click('tree-drawer', { d: 'brief' });
    T.expect(/ fx-in\b/.test(root()), 'a deep job ripples when its briefing closes: ' + root());
    T.expect(/<g class="sig-part[^>]*style="--fx-i:\d+;--fx-x:/.test(T.html()), 'its parts carry their column');
    T.expect(voices().length === 1 && /^sting-/.test(voices()[0]), 'and it plays one sting: ' + voices().join());
  }
  T.sandbox.__v.length = 0;
  T.hash('#academy');
  // The Academy draws its lessons as acad-lesson tiles (src/ext/tutor.js); lesson 1 has a skin with a family (electric).
  T.expect(T.has('acad-lesson'), 'the Academy lists its lessons');
  T.click('acad-lesson', { i: 0 });
  T.expect(FX.at() === 'sigplay/academy', 'lesson 1 opens on the bench: ' + FX.at());
  T.expect(voices().length === 0, 'an Academy lesson opens without a sting: ' + voices().join());
  T.click('sig-leave');
}

/* ---------- Settings: Motion ---------- */
{
  T.hash('#settings');
  T.expect(/data-act="fx-motion" data-v="full" aria-pressed="true"/.test(T.html()) && /data-act="fx-motion" data-v="less" aria-pressed="false"/.test(T.html()), 'Motion starts on Full');
  T.click('fx-motion', { v: 'less' });
  T.expect(T.saved().x.ui.motion === 'less' && / fx-less\b/.test(root()), 'Less is saved and marks the root');
  T.click('fx-motion', { v: 'sideways' });
  T.expect(T.saved().x.ui.motion === 'less', 'a bad value changes nothing');
  T.sandbox.__v.length = 0;
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  T.expect(voices().join() === 'sting-engine', 'a garage job without a voice of its own opens with the engine sting: ' + voices().join());
  T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  T.expect(!/ fx-in\b/.test(root()) && / fx-less\b/.test(root()), 'with Less, the board shows without the ripple: ' + root());
  T.click('sig-leave');
  T.hash('#settings'); T.click('fx-motion', { v: 'full' });
  T.expect(T.saved().x.ui.motion === 'full' && !/ fx-less\b/.test(root()), 'Full brings it back');
  T.sane('settings motion');
  const B = boot({ store: { 'kaput.v1': JSON.stringify({ x: { ui: { motion: ['less'], labels: 7 } } }) }, hash: '#settings' });
  B.expect(/data-v="full" aria-pressed="true"/.test(B.html()), 'damaged saved motion reads as Full');
}
/* ---------- the animated intro: where motion is allowed, a job opens on it in place of the briefing ---------- */
{
  const MM = { matchMedia: () => ({ matches: false }) };
  const I = boot({ globals: MM });
  const jb = job('g-bulbs'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  I.hash('#service'); I.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  let h = I.html();
  const intro = () => (/<aside class="sig-drawer fx-intro[\s\S]*?<\/aside>/.exec(I.html()) || [''])[0];
  I.expect(/aria-label="How it works"/.test(h) && !/aria-label="Briefing"/.test(h), 'the job opens on the intro, not the words');
  I.expect(/class="fx-b fx-b1"/.test(intro()) && /class="fx-b fx-b2"/.test(intro()), 'a system met for the first time gets both beats');
  I.expect(!/data-act="sig-sel"/.test(intro()), 'the intro\'s boards cannot be tapped');
  I.expect(intro().includes(jb.rig.story.replace(/&/g, '&amp;').replace(/'/g, '&#39;').slice(0, 30)) || intro().includes(jb.rig.story.slice(0, 20)), 'the complaint is the caption of beat 2');
  I.expect(/Working as it should: from /.test(intro()), 'beat 1 says where it runs from and to');
  // Paced by reading: a hold before anything moves, each beat as long as its caption takes to read, and a Replay.
  const tm = /style="--fx-d0:([\d.]+)s;--fx-col:([\d.]+)s;--fx-t1:([\d.]+)s;--fx-t2:([\d.]+)s"/.exec(intro()) || [];
  const c1len = (/class="fx-cap fx-c1">([^<]*)</.exec(intro()) || ['', ''])[1].length;
  I.expect(+tm[1] >= 1 && +tm[3] >= 1.5 + c1len / 14 - 0.11 && +tm[3] >= 5 && Math.abs(+tm[4] - Math.min(20, 1.5 + jb.rig.story.length / 14)) < 0.11, 'it waits before starting, and each beat lasts its caption\'s reading time: ' + tm.slice(1).join(' '));
  I.expect(/data-act="fx-intro-replay">Replay</.test(intro()) && /class="fx-prog"/.test(intro()) && /data-n="0"/.test(intro()), 'the intro has a Replay button and a progress bar');
  I.click('fx-intro-replay');
  I.expect(/data-n="1"/.test(intro()) && /class="fx-b fx-b1"/.test(intro()), 'Replay runs the whole of it again from the top');
  // It gives nothing away: no chip of any reading, and the faulty part is drawn like a part of its type.
  I.expect(!/chip-read/.test(intro()), 'no reading is shown in the intro');
  const culName = jb.rig.parts[cul.p].n;
  const b2 = (/class="fx-b fx-b2">([\s\S]*?)<\/svg>/.exec(intro()) || ['', ''])[1];
  const symParts = (b2.match(/<g class="sig-part[^"]*fx-sym[^>]*>/g) || []);
  I.expect(symParts.every(p => /t-load/.test(p)), 'only loads are marked as symptoms: ' + symParts.length);
  I.expect(jb.rig.parts[cul.p].t === 'load' || !symParts.some(p => p.includes('aria-label="' + culName)), 'a faulty part that is not a load is never marked');
  I.expect(I.saved().x.fx && Object.keys(I.saved().x.fx.seen).length === 1, 'the system counts as met once the intro has been shown');
  I.sane('intro');
  I.runTimers(); I.click('sig-drawer-close');
  h = I.html();
  I.expect(!/sig-drawer fx-intro/.test(h) && !/aria-label="Briefing"/.test(h) && / fx-in\b/.test(I.els.app.className), 'Start goes to the board, which ripples');
  I.expect(I.saved().x.signal === undefined || !(I.saved().x.signal.jobs || {})['g-bulbs'], 'and nothing was committed');
  I.runTimers(); I.click('sig-drawer', { d: 'brief' });
  h = I.html();
  I.expect(/aria-label="Briefing"/.test(h) && !/sig-drawer fx-intro/.test(h) && /data-act="fx-intro-replay"/.test(h), 'Briefing now opens the words, with a way to watch again');
  I.click('fx-intro-replay');
  I.expect(/class="fx-b fx-b1"/.test(intro()), 'Watch it plays the whole intro again');
  I.click('fx-intro-brief');
  I.expect(/aria-label="Briefing"/.test(I.html()) && !/sig-drawer fx-intro/.test(I.html()), 'the intro\'s Briefing button opens the words');
  I.click('sig-drawer-close'); I.click('sig-leave');

  // The same system a second time: the complaint alone.
  I.hash('#service'); I.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  I.expect(/fx-intro fx-short/.test(I.html()) && !/class="fx-b fx-b1"/.test(intro()) && /The complaint/.test(intro()), 'a system met before opens on the complaint alone');
  I.click('sig-leave');

  // A lesson, a sentence and Less keep the briefing; damaged saved data is survived.
  I.hash('#academy');
  I.expect(I.has('acad-lesson'), 'the Academy lists its lessons');
  I.click('acad-lesson', { i: 0 });
  I.expect(/class="bench sig-bench"/.test(I.html()) && !/sig-drawer fx-intro/.test(I.html()), 'an Academy lesson opens on the bench and has no intro');
  I.click('sig-leave');
  const L = boot({ globals: MM, store: { 'kaput.v1': JSON.stringify({ x: { ui: { motion: 'less' }, fx: { seen: ['x'], junk: 1 } } }) } });
  L.hash('#service'); L.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  L.expect(!/sig-drawer fx-intro/.test(L.html()) && /aria-label="Briefing"/.test(L.html()), 'with Motion on Less the briefing opens as before');
  const D = boot({ globals: MM, store: { 'kaput.v1': JSON.stringify({ x: { fx: 'junk' } }) } });
  D.hash('#service'); D.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  D.expect(/class="fx-b fx-b1"/.test(D.html()) && D.saved().x.fx && typeof D.saved().x.fx.seen === 'object', 'damaged intro data is replaced');
  const R = boot({ globals: { matchMedia: () => ({ matches: true }) } });
  R.hash('#service'); R.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  R.expect(!/sig-drawer fx-intro/.test(R.html()) && /aria-label="Briefing"/.test(R.html()), 'a device asking for less motion gets the briefing');
}
/* ---------- the pivot: a part grows and turns about its own centre ----------
   The scale and rotate properties act outside a part's transform attribute, in the board's coordinates. Measured in
   a browser: with a fill-box pivot a part turned a quarter landed 400px away. So every part and chip says where it
   stands, and one rule pivots on that. */
{
  const P = boot({ hash: '#jobs-garage' });
  P.click('sig-job', { set: 'garage', id: 'g-lamp' });
  const parts = P.html().match(/<g class="sig-(?:part|port-g)[^>]*>/g) || [];
  P.expect(parts.length >= 5 && parts.every(g => { const m = /transform="translate\(([\d.-]+) ([\d.-]+)\)" style="--fx-i:\d+;--fx-x:([\d.-]+)px;--fx-y:([\d.-]+)px"/.exec(g); return m && m[1] === m[3] && m[2] === m[4]; }),
    'every part on a board carries its own centre, the same point its transform puts it at (' + parts.length + ' parts)');
  const css = ['feel.css', 'triage.css'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', f), 'utf8'));
  P.expect(/\.board \.sig-part, \.board \.sig-port-g, \.board \.sig-chip \{ transform-box: view-box; transform-origin: var\(--fx-x, 50%\) var\(--fx-y, 50%\); \}/.test(css[0]), 'one rule pivots parts and chips on that point');
  const bad = css.join('\n').split('\n').filter(l => /fill-box/.test(l) && /\.sig-part|\.sig-port-g|\.sig-culprit|\.sig-chip|\.sel\b/.test(l.split('{')[0]) && !/^\s*(\/\*|\*|[A-Za-z])/.test(l));
  P.expect(bad.length === 0, 'no motion rule gives a placed part a fill-box pivot: ' + bad.join(' | ').slice(0, 200));
  const tree = boot({ hash: '#jobs-car' });
  tree.click('sig-job', { set: 'car', id: (/data-act="sig-job" data-set="car" data-id="([^"]+)"/.exec(tree.html()) || [])[1] });
  const tp = tree.html().match(/<g class="sig-(?:part|port-g)[^>]*>/g) || [];
  tree.expect(tp.length >= 3 && tp.every(g => /--fx-x:[\d.-]+px;--fx-y:[\d.-]+px/.test(g)), 'a deep board does the same (' + tp.length + ' parts)');
  const tri = boot({ hash: '#sprint', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: { a: { stars: 2 }, b: { stars: 2 }, c: { stars: 2 } } } } }) } });
  let chips = [];
  for (let i = 0; i < 12 && !chips.length; i++) { tri.click('tri-start'); chips = tri.html().match(/<g class="sig-chip [^>]*>/g) || []; }   // a random board may have no instrument reading
  tri.expect(chips.length >= 1 && chips.every(g => { const m = /transform="translate\(([\d.-]+) ([\d.-]+)\)" style="--fx-x:([\d.-]+)px;--fx-y:([\d.-]+)px"/.exec(g); return m && Math.abs(Number(m[3]) - Number(m[1]) - 30) < 8 && Number(m[4]) > Number(m[2]); }),
    'a reading chip carries the middle of its bottom edge, so it grows upward in place (' + chips.length + ' chips)');
}
/* ---------- phone readability: names scale with their font, and the phone sheet is the last word ---------- */
{
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src', 'ui1.js'), 'utf8');
  T.expect(ui.includes("(i ? '1em' : 0)"), 'a two-line part name spaces its lines by its own font size, so a larger name does not overprint itself');
  const sheets = fs.readdirSync(path.join(__dirname, '..', 'src', 'ext')).filter(f => f.endsWith('.css')).sort();
  T.expect(sheets.slice(-2).join() === 'z-phone.css,z-readable.css', 'the phone sheet, then the readable-text sheet, load after every other: ' + sheets.slice(-2));
  const ph = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'z-phone.css'), 'utf8');
  const m = /\.board \.lbl \{ font-size: (\d+)px/.exec(ph);
  T.expect(m && Number(m[1]) >= 18 && !/!important/.test(ph.replace(/\/\*[\s\S]*?\*\//g, '')), 'part names are drawn larger on a phone, without forcing');
}
/* ---------- wide boards on a phone: narrower cells, the same grid ---------- */
{
  const view = h => (/<svg class="board sig-board([^"]*)" viewBox="([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)"/.exec(h) || []);
  const open = (globals, id, set) => { const B = boot({ hash: '#jobs-' + set, globals }); B.click('sig-job', { set, id }); return B; };
  const phone = { matchMedia: q => ({ matches: /max-width: 520px/.test(q) }) };
  const desk = open(undefined, 'g-nocrank', 'garage'), ph = open(phone, 'g-nocrank', 'garage');
  const first = h => { const i = h.indexOf('<svg class="board sig-board'); return i < 0 ? '' : h.slice(i, h.indexOf('</svg>', i)); };   // with motion on, the intro draws the board more than once
  const dH = first(desk.html()), pH = first(ph.html()), dv = view(dH), pv = view(pH);
  desk.expect(dv[4] === '768' && dv[5] === '248' && !/sig-narrow/.test(dv[1]), 'on a desktop an eight-column board keeps its 96 by 124 cells: ' + dv.slice(1).join(' '));
  ph.expect(pv[4] === '576' && pv[5] === '272' && /sig-narrow/.test(pv[1]), 'on a phone it is drawn with 72 by 136 cells, a third larger: ' + pv.slice(1).join(' '));
  const cols = h => (h.match(/<g class="sig-(?:part|port-g)[^>]*>/g) || []).map(g => Number((/--fx-i:(\d+)/.exec(g) || [])[1])).join(',');
  ph.expect(cols(pH) === cols(dH) && cols(pH).length > 8, 'the parts sit in the same columns either way');
  const names = h => (h.match(/<text class="lbl"[^>]*>[\s\S]*?<\/text>/g) || []).map(t => t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  ph.expect(names(pH).join('|') === names(dH).join('|') && names(pH).length > 4, 'every part keeps its whole name');
  const lines = (pH.match(/<text class="lbl"[^>]*>[\s\S]*?<\/text>/g) || []).map(t => (t.match(/<tspan[^>]*>[^<]*/g) || []));
  ph.expect(lines.every(l => l.length <= 3 && l.every(s => s.replace(/<tspan[^>]*>/, '').length <= 7 || /textLength="68"/.test(s))), 'a name wraps at seven letters on up to three lines, and a longer word is fitted to its cell');
  ph.sane('a wide board on a phone');
  const small = open(phone, 'g-lamp', 'garage');
  small.expect(!/sig-narrow/.test(view(small.html())[1] || 'x'), 'a board of six columns or fewer is drawn as before on a phone');
  const tall = open(phone, 'el-service', 'electrical'), tv = view(tall.html());
  tall.expect(tv[4] === '560' && tv[5] === '620', 'a seven by five board narrows its cells and keeps its row height, so it still fits a short phone: ' + tv.slice(1).join(' '));
  const car = boot({ hash: '#jobs-car', globals: phone });
  car.click('sig-job', { set: 'car', id: (/data-act="sig-job" data-set="car" data-id="([^"]+)"/.exec(car.html()) || [])[1] });
  car.expect(!/sig-narrow/.test(car.html()), 'a deep board, which pans in its own frame, is left as it was');
  const css = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'z-phone.css'), 'utf8');
  T.expect(/\.board\.sig-narrow \.sig-chip[^{]*\{ scale: 1\.15; \}/.test(css), 'a reading on a narrow board grows less, to stay inside its cell');
}
T.done('feel');

