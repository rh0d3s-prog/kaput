/* Rated on service jobs (src/ext/svc-rated.js): the Work row, the screen and its tabs, real jobs played through the
   service screen to each outcome, the banner and the result, Coach disabled, panels that close three ways, leaving
   mid-job, matchmaking, and hostile saved data. Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');
const S = require('../src/signal.js');

const ext = 'window.__app = function () { return app; };';
let T = boot({ ext });
const R = T.sandbox.KaputSvcRated, RC = R;
const srated = U => (U.saved().x || {}).srated;
const app = U => U.sandbox.__app();
const outside = U => U.handlers.click({ target: { closest: () => null } });
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });

/* ---------- helpers on the service screen (as test/smoke-signal.js) ---------- */
function sel(U) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(U.html()); return m ? m[1] : null; }
function pick(U, s) { if (sel(U) !== s) U.click('sig-sel', { s }); }
function doAct(U, a) {
  if (a.k === 'open') { pick(U, 'm' + a.m); U.click('sig-open'); return; }
  if (a.k === 'swap') { pick(U, 'm' + a.m); U.click('sig-swap'); U.click('sig-swap-yes'); return; }
  if (a.k === 'fix') { pick(U, 'p' + a.p); U.click('sig-fix'); U.click('sig-mode', { mode: a.mode }); U.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(U, a.m !== undefined ? 'm' + a.m : 'p' + a.p); U.click('sig-sense', { sense: a.s }); return; }
  pick(U, 'p' + a.p);
  U.click('sig-' + a.k);
}
function stamp(U) { const m = /<div class="stamp [^"]*">([^<]*)<\/div>/.exec(U.html()); return m ? m[1] : ''; }
const tests = U => Number((/<b>(\d+)<\/b><span>tests?<\/span>/.exec(U.html()) || [])[1]);
// The job on screen, recomputed from the engine in Node.
function job(U) {
  const g = app(U).sig, v = S.validate(g.rig, 200000), C = v.C, cul = S.culprit(C), G = S.newGame(C);
  const mc = C.modOf[cul.p], chain = mc >= 0 ? [mc].concat(C.mods[mc].anc).reverse() : [];
  const wrong = g.rig.parts.map((p, i) => i).filter(i => i !== cul.p && S.canFix(G, i) && S.modesFor(g.rig.parts[i].t, g.rig).length);
  return { g, v, C, cul, chain, wrong, par: v.par, modes: S.modesFor(g.rig.parts[cul.p].t, g.rig) };
}
const openTo = (U, j) => j.chain.forEach(m => doAct(U, { k: 'open', m }));

/* ---------- the Work row and the screen ---------- */
{
  const home = T.index();
  T.expect(/data-to="svc-rated"><span class="row-title">Rated<\/span><span class="row-desc">Jobs matched to your rating\.<\/span><span class="row-meta">Unrated<\/span>/.test(home), 'the Rated row, untagged, says Unrated');
  T.expect(T.where('data-to="svc-rated"') === 'work/Challenges', 'it sits in Work, Challenges');
  T.expect(!/data-to="rated"/.test(home), 'there is no other Rated');
  T.click('go', { to: 'work' });
  const sub = /data-act="shell-sub" data-sec="work" data-sub="Challenges"/.test(T.html());
  if (sub) T.click('shell-sub', { sec: 'work', sub: 'Challenges' });
  T.expect(T.html().includes('data-to="svc-rated"'), 'the Work screen shows the row');
  T.sane('work');
  T.click('go', { to: 'svc-rated' });
  T.expect(/<h1>Rated<\/h1>/.test(T.html()) && /rated-num">Unrated</.test(T.html()) && /data-act="srated-play">Play a rated job</.test(T.html()), 'the screen: Unrated, and a Play button');
  T.expect((T.html().match(/data-act="fit-tab" data-view="svc-rated"/g) || []).length === 2 && /moves faster over your first 10 jobs/.test(T.html()), 'two tabs and the note on the first ten jobs');
  T.sane('svc-rated, empty');
  T.click('fit-tab', { view: 'svc-rated', tab: 'last' });
  T.expect(/No rated jobs yet/.test(T.html()) && /id="fp-svc-rated-last" data-panel="last">/.test(T.html()), 'Last results tab');
  T.sane('svc-rated, last results');
  T.click('fit-tab', { view: 'svc-rated', tab: 'now' });
}

/* ---------- the job on screen: banner, label, Coach disabled, hints kept, nothing tells the answer ---------- */
{
  T = boot({ ext });
  T.click('go', { to: 'svc-rated' });
  T.click('srated-play');
  const j = job(T), h = T.html();
  T.expect(app(T).screen === 'sigplay' && j.g.src.kind === 'srated', 'Play opens a rated service job');
  T.expect(new RegExp('class="rated-banner srated-banner">Job rated <b>' + j.g.src.rr + '</b>.*Your rating <b>1000</b>.*Leaving counts as a loss\\.</p>').test(h), 'the banner shows both ratings');
  T.expect(h.indexOf('srated-banner') < h.indexOf('sig-bench'), 'the banner sits above the board');
  T.expect(/<span>Rated<\/span>/.test(h), 'the ticket says Rated');
  T.expect(/<input type="checkbox" id="sig-coach" disabled>/.test(h), 'the Coach box is disabled');
  T.change('sig-coach', { checked: true });
  T.expect(j.g.coach === false && !j.g.coached && !/<span>hypotheses<\/span>/.test(T.html()), 'and turning it on does nothing');
  T.expect(T.has('sig-hint'), 'hints are still there');
  T.expect(!/should be|should read|should show|healthy|expected/i.test(T.html()), 'nothing says what a reading should be');
  T.sane('rated job');
  // Panels close three ways and commit nothing.
  T.click('sig-drawer-close');
  const fixable = j.wrong[0], before = tests(T);
  const panels = [
    ['sig-unsel', () => pick(T, 'p' + fixable), () => sel(T) === 'p' + fixable],
    ['sig-fix-no', () => { pick(T, 'p' + fixable); T.click('sig-fix'); }, () => T.has('sig-mode')],
    ['sig-drawer-close', () => T.click('sig-drawer', { d: 'log' }), () => / log-open/.test(T.html())]
  ];
  for (const [name, open, isOpen] of panels) {
    // The fault choice sits in the part's tray: the tray's x closes both.
    const x = name === 'sig-fix-no' ? 'sig-unsel' : name;
    for (const [how, close] of [['x', () => T.click(x)], ['outside', () => outside(T)], ['Escape', () => escape(T)]]) {
      open();
      T.expect(isOpen() && new RegExp('data-dismissible="' + name + '"').test(T.html()) && new RegExp('<button type="button" class="x-close" data-act="' + x + '" aria-label="Close">').test(T.html()), name + ': open, with its x, before ' + how);
      close();
      T.expect(!isOpen(), name + ': closed by ' + how);
      T.expect(tests(T) === before && app(T).screen === 'sigplay' && app(T).sig === j.g && !srated(T).hist.length, name + ': closing by ' + how + ' commits nothing');
      if (name !== 'sig-unsel') T.click('sig-unsel');
    }
  }
  T.sane('rated job after the panels');
}

/* ---------- playing to each outcome ---------- */
function playTo(U, how) {
  U.click('srated-play');
  const j = job(U);
  U.click('sig-drawer-close');
  if (how === 'par') { j.v.line.forEach(a => doAct(U, a)); doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode }); }
  else if (how === 'hunch') { if (j.v.hyps0 < 2) return null; openTo(U, j); doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode }); }
  else if (how === 'misdiagnosed') { if (j.modes.length < 2) return null; openTo(U, j); doAct(U, { k: 'fix', p: j.cul.p, mode: j.modes.find(m => m !== j.cul.mode) }); }
  else if (how === 'repaired') { if (!j.chain.length) return null; doAct(U, { k: 'swap', m: j.chain[0] }); }
  else if (how === 'wrong') { if (!j.wrong.length) return null; const w = j.wrong[0]; doAct(U, { k: 'fix', p: w, mode: S.modesFor(j.g.rig.parts[w].t, j.g.rig)[0] }); j.v.line.forEach(a => doAct(U, a)); openTo(U, j); doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode }); }
  else if (how === 'bust') { if (j.wrong.length < 3) return null; j.wrong.slice(0, 3).forEach(w => doAct(U, { k: 'fix', p: w, mode: S.modesFor(j.g.rig.parts[w].t, j.g.rig)[0] })); }
  return j;
}
const WANT = { par: [1, 'Proven', 'proven'], hunch: [0.3, 'Hunch', 'hunch'], misdiagnosed: [0.2, 'Wrong diagnosis', 'misdiagnosed'], repaired: [0.2, 'Module swapped', 'repaired'], wrong: [null, 'Proven', 'proven'], bust: [0, 'Out of spares', 'bust'] };
for (const how of Object.keys(WANT)) {
  let j = null;
  for (let k = 0; k < 25 && !j; k++) { T = boot({ ext }); j = playTo(T, how); }
  T.expect(!!j, how + ': found a job that can reach it');
  if (!j) continue;
  const G = app(T).sig.G, st = srated(T), e = st.hist[st.hist.length - 1], total = S.score(G);
  let s = WANT[how][0];
  if (how === 'wrong') s = total <= j.par + 1 ? 0.75 : total === j.par + 2 ? 0.6 : 0.45;
  T.expect(stamp(T) === WANT[how][1], how + ': stamped ' + WANT[how][1] + ' (got ' + stamp(T) + ')');
  if (how === 'par') T.expect(G.tests <= j.par && G.wrong === 0, 'par: proven at or under par');
  if (how === 'wrong') T.expect(G.wrong === 1 && G.verdict === 'proven', 'wrong: proven after one wrong fix');
  T.expect(st.hist.length === 1 && e.s === s && e.o === WANT[how][2], how + ': outcome score ' + s + ', outcome ' + WANT[how][2] + ' (got ' + (e && e.s) + ', ' + (e && e.o) + ')');
  T.expect(e.r === RC.next(1000, j.g.src.rr, s, 0) && e.d === e.r - 1000 && st.r === e.r && st.n === 1 && st.pending === null, how + ': the rating moved by the rule, pending cleared');
  T.expect(e.rr === j.g.src.rr && e.rv === 1 && e.c === total && e.par === j.par, how + ': the entry keeps the job rating, version, total and par');
  T.expect(new RegExp('class="rated-note">Rating 1000 to ' + e.r + ' \\(' + (e.d > 0 ? '\\+' : '') + e.d + '\\)\\. ').test(T.html()), how + ': the result shows the change');
  T.expect(/data-act="srated-play">Next rated job</.test(T.html()) && !T.has('sig-again'), how + ': Next rated job, no Run it again');
  T.expect(!/Leaving counts as a loss/.test(T.html()) && new RegExp('Your rating <b>' + e.r + '</b>').test(T.html()), how + ': the banner shows the new rating');
  T.expect(T.saved().log.some(l => l.k === 'service' && l.id === 'Rated service job'), how + ': logged as a rated service job');
  T.sane(how + ': result');
  if (how === 'par') {
    T.hash('#home'); T.hash('#sigplay');
    T.expect(srated(T).hist.length === 1, 'par: drawing again records nothing more');
    T.click('sig-leave');
    T.expect(app(T).screen === 'svc-rated' && srated(T).hist.length === 1 && srated(T).n === 1, 'par: Leave goes to Rated and records nothing more');
    T.expect(new RegExp('rated-num">' + e.r + '<').test(T.html()) && /not settled yet/.test(T.html()) && new RegExp('Proven ' + (e.c < e.par ? 'under' : 'at') + ' par, ' + e.c + ' vs par ' + e.par).test(T.html()), 'par: the screen shows the rating and the result');
    T.sane('svc-rated after a job');
    T.expect(new RegExp('data-to="svc-rated"[\\s\\S]*?row-meta">' + e.r + '<').test(T.index()), 'par: the Work row shows the rating');
    // The next rated job, from the result button.
    T.click('srated-play');
    T.expect(app(T).sig.src.kind === 'srated' && app(T).sig.src.id !== e.id && srated(T).pending.id === app(T).sig.src.id, 'par: a next rated job is pending');
  }
}

/* ---------- leaving mid-job counts as a loss, by Leave or by Escape ---------- */
for (const how of ['leave', 'escape']) {
  T = boot({ ext });
  T.click('srated-play');
  const j = job(T);
  T.click('sig-drawer-close');
  const a = j.v.line.find(x => x.k === 'meter' || x.k === 'scope');
  if (a) doAct(T, a);
  T.click('sig-unsel');
  const p = srated(T).pending;
  if (how === 'leave') T.click('sig-leave'); else escape(T);
  const st = srated(T), e = st.hist[0];
  T.expect(app(T).screen === 'svc-rated' && st.hist.length === 1 && e.o === 'left' && e.s === 0 && e.d === RC.next(1000, p.rr, 0, 0) - 1000 && st.pending === null, how + ': leaving an open job is a loss');
  T.expect(T.html().includes('You left a rated job unfinished. It counted as a loss: ' + e.d + '.') && /Left unfinished, not finished/.test(T.html()), how + ': the notice, and the result line');
  T.sane(how + ': rated screen with the notice');
  T.click('go', { to: 'home' }); T.click('go', { to: 'svc-rated' });
  T.expect(!/You left a rated job unfinished/.test(T.html()) && srated(T).hist.length === 1 && app(T).sig === null, how + ': the notice once, the loss once');
}
{
  // Walking away by a tab, then coming back to Rated: the job left on the bench is settled as a loss too.
  T = boot({ ext });
  T.click('srated-play');
  T.click('go', { to: 'home' });
  T.click('go', { to: 'svc-rated' });
  T.expect(srated(T).hist.length === 1 && srated(T).hist[0].o === 'left' && app(T).sig === null, 'a rated job left on the bench is a loss when Rated is drawn');
}

/* ---------- matchmaking ---------- */
{
  T = boot({ ext });
  const real = Math.random, seq = [0.85, 0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88, 0.99, 0.123];
  let i = 0;
  Math.random = () => seq[i++ % seq.length];
  const t0 = Date.now(), pk = R.pick(1000), took = Date.now() - t0;
  Math.random = real;
  T.expect(pk.target === 1140 && pk.level === 1 && !pk.nest, 'target is rating + 140 for the last offset, at level 1');
  const cand = seq.slice(1, 11).map(x => { const seed = Math.floor(x * 0x7fffffff) >>> 0; return { seed, rr: R.rate(S.generate2(seed, 1)) }; });
  T.expect(pk.list.length === 10 && pk.list.every((c, k) => c.seed === cand[k].seed && c.rr === cand[k].rr), 'ten candidates from the random seeds');
  const best = Math.min(...cand.filter(c => c.rr !== null).map(c => Math.abs(c.rr - 1140)));
  T.expect(Math.abs(pk.rr - 1140) === best && pk.seed === cand.find(c => Math.abs(c.rr - 1140) === best).seed, 'the candidate closest to the target is taken');
  i = 0;
  Math.random = () => [0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5][i++ % 11];
  const low = R.pick(1100), hiT0 = Date.now();
  i = 0;
  const lv2 = R.pick(1500), lv2ms = Date.now() - hiT0;
  i = 0;
  const hi = R.pick(1900);
  Math.random = real;
  T.expect(low.target === 980 && low.level === 0, 'target 120 below, level 0 under 1000');
  T.expect(lv2.level === 2 && lv2.list.length === 6, 'level 2 takes six candidates');
  T.expect(hi.level === 3 && hi.nest && hi.list.length === 10, 'a high target picks among jobs with nested modules');
  i = 0;
  Math.random = () => seq[i++ % seq.length];
  T.click('srated-play');
  Math.random = real;
  T.expect(app(T).sig.src.seed === pk.seed && app(T).sig.src.rr === pk.rr && app(T).sig.rig.title === S.generate2(pk.seed, 1).title, 'the rated job played is the pick');
  console.log('  matchmaking took ' + took + ' ms at 1000 (level 1) and ' + lv2ms + ' ms at 1500 (level 2) here');
}

/* ---------- hostile saved data ---------- */
{
  const shapes = ['a string', null, 42, [], { r: 'NaN' }, { r: null, n: 'x' }, { r: Infinity }, { hist: 'not a list' }, { hist: { 0: 1 } },
    { r: 1200, n: 3, hist: [null, 5, 'x', { r: 'x' }, { r: 900, rr: 800, t: { a: 1 }, o: '<b>', c: 'q' }, { r: 950, rr: 900, t: '<img src=x onerror=1>', o: 'repaired' }], pending: 'x' },
    { pending: { rr: 'a' } }, { pending: [1, 2] }, { r: -50, peak: 'high', n: -3 }, { notice: 7, hist: [{ r: 1e9, rr: 1e9 }] }, { constructor: { r: 5 }, hist: [{ r: 1000, rr: 1000, o: 'constructor' }] }];
  shapes.forEach((x, k) => {
    const raw = JSON.stringify({ x: { srated: x } }).replace('"constructor"', '"__proto__"');
    const U = boot({ ext, store: { 'kaput.v1': raw } });
    U.sane('hostile ' + k + ': home');
    U.click('go', { to: 'svc-rated' });
    U.sane('hostile ' + k + ': rated screen');
    U.click('fit-tab', { view: 'svc-rated', tab: 'last' });
    U.sane('hostile ' + k + ': last results');
    U.expect(!/<img src=x|<b>x/.test(U.html()), 'hostile ' + k + ': nothing reaches the page unescaped');
    U.click('srated-play');
    U.sane('hostile ' + k + ': rated job');
    const j = job(U);
    j.v.line.forEach(a => doAct(U, a));
    doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
    U.expect(/class="rated-note">Rating \d+ to \d+/.test(U.html()), 'hostile ' + k + ': recorded');
    U.sane('hostile ' + k + ': result');
    U.click('sig-leave');
    U.sane('hostile ' + k + ': rated screen after');
    const st = srated(U);
    U.expect(st.v === 1 && st.r >= 100 && Array.isArray(st.hist) && st.n >= 1 && st.hist.every(e => typeof e.r === 'number'), 'hostile ' + k + ': saved state repaired');
  });
}
T.done('service rated');
