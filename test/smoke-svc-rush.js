/* Rush on service jobs (src/ext/svc-rush.js): the Work row, runs played through the service screen (proof, hunch,
   wrong diagnosis, a swap that fixes it, a wrong part, a wrong swap, running out of tests), the banner, the clock
   with a fake time and its one chain, leaving mid-run, the screen after a run, panels that close three ways, and
   hostile saved data. Build first: node build.js */
'use strict';
const H = require('./harness.js'), boot = o => H.boot(Object.assign({ manAll: true }, o || {}));
const S = require('../src/signal.js'), { hashStr } = require('../src/blocks.js');

// Test-only access inside the UI closure: the run, the queued clock ticks, a clock the test sets.
const ext = `
  srushNow = function () { return window.fakeNow; };
  window.srushState = function () { return app.srush; };
  window.srushQueued = function () { return srushPending; };
  window.__app = function () { return app; };
`;
const fixedMath = Object.create(Math);
fixedMath.random = () => 0.37;
function start(opts) {
  opts = opts || {};
  return boot(Object.assign({ ext, globals: { fakeNow: 1e12, Math: fixedMath } }, opts.store ? { store: opts.store } : {}));
}
const lv = i => (i < 3 ? 0 : i < 8 ? 1 : 2);
const app = U => U.sandbox.__app();
const run = U => U.sandbox.srushState();
const outside = U => U.handlers.click({ target: { closest: () => null } });
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const screen = U => app(U).screen;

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
const tests = U => Number((/<b>(\d+)<\/b><span>tests?<\/span>/.exec(U.html()) || [])[1]);
// The run's current job, recomputed from the engine in Node from the run's seed.
function cur(U) {
  const r = run(U), rig = S.generate2(hashStr('kaput-svc-rush-' + r.seed + '-' + r.i), lv(r.i)), v = S.validate(rig, 200000), C = v.C, cul = S.culprit(C), G = S.newGame(C);
  const mc = C.modOf[cul.p], chain = mc >= 0 ? [mc].concat(C.mods[mc].anc).reverse() : [];
  const wrong = rig.parts.map((p, i) => i).filter(i => i !== cul.p && S.canFix(G, i) && S.modesFor(rig.parts[i].t, rig).length);
  const otherMod = rig.modules.findIndex((m, k) => C.mods[k].parent < 0 && !((C.mods[k].mask >> cul.p) & 1));
  return { rig, v, C, cul, chain, wrong, otherMod, par: v.par, modes: S.modesFor(rig.parts[cul.p].t, rig), broke: rig.parts[cul.p].n + ' ' + S.modePast(rig.skin, S.MODES[cul.mode]) };
}
const openTo = (U, c) => c.chain.forEach(m => doAct(U, { k: 'open', m }));
function prove(U) { const c = cur(U); c.v.line.forEach(a => doAct(U, a)); doAct(U, { k: 'fix', p: c.cul.p, mode: c.cul.mode }); return c; }
function strike(U) { const c = cur(U), w = c.wrong[0]; doAct(U, { k: 'fix', p: w, mode: S.modesFor(c.rig.parts[w].t, c.rig)[0] }); return c; }
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escH = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ---------- the Work row, the screen, and a ten-minute run ---------- */
{
  const T = start();
  const home = T.index();
  T.expect(/data-to="svc-rush"><span class="row-title">Rush<\/span><span class="row-desc">Quick jobs, one after another, with a few tests each\.<\/span><span class="row-meta">New<\/span>/.test(home), 'the Rush row, untagged, says New');
  T.expect(T.where('data-to="svc-rush"') === 'work/Challenges', 'it sits in Work, Challenges');
  T.expect(!/data-to="rush"/.test(home), 'there is no other Rush');
  T.click('go', { to: 'work' });
  if (/data-sub="Challenges"/.test(T.html())) T.click('shell-sub', { sec: 'work', sub: 'Challenges' });
  T.expect(T.html().includes('data-to="svc-rush"'), 'the Work screen shows the row');
  T.click('go', { to: 'svc-rush' });
  T.expect(/<h1>Rush<\/h1>/.test(T.html()) && /data-act="srush-start" data-mode="clock">Ten minutes/.test(T.html()) && /data-mode="survival">Survival/.test(T.html()), 'the screen: two start buttons');
  T.expect(/No runs yet/.test(T.html()) && !T.has('srush-copy') && !/data-view="svc-rush"/.test(T.html()), 'no summary and no tabs before a run');
  T.sane('svc-rush, before a run');

  T.click('srush-start', { mode: 'clock' });
  const r = run(T);
  T.expect(screen(T) === 'sigplay' && r.active && r.mode === 'clock' && r.i === 0 && r.endsAt === 1e12 + 600000, 'the run starts on job 1 with ten minutes on the clock');
  let c = cur(T), h = T.html();
  T.expect(h.includes('<h1>' + escH(c.rig.title) + '</h1>'), 'job 1 is the seeded one');
  T.expect(/class="rush-strip srush-strip"/.test(h) && /<small>Job<\/small><b>1<\/b>/.test(h) && /<small>Score<\/small><b>0<\/b>/.test(h) && /role="img" aria-label="0 of 3 strikes"/.test(h), 'the banner: job, score, strikes');
  T.expect(new RegExp('<small>Tests left</small><b>' + (c.par + 1) + '</b>').test(h) && /id="srush-clock">10:00</.test(h), 'the banner: par plus one tests, and the clock');
  T.expect(h.indexOf('srush-strip') < h.indexOf('sig-bench'), 'the banner sits above the board');
  T.expect(/<span>Rush · ten minutes<\/span>/.test(h), 'the ticket says Rush');
  T.expect(!T.has('sig-hint') && /<input type="checkbox" id="sig-coach" disabled>/.test(h), 'no hints, Coach disabled');
  T.key('h');
  T.expect(tests(T) === 0 && T.els.toast.textContent === 'No hints on this job.', 'H is refused');
  T.expect(!/should be|should read|should show|healthy|expected/i.test(h), 'nothing says what a reading should be');
  T.sane('rush job 1');

  prove(T);
  T.expect(r.score === 1 && r.i === 1 && r.strikes === 0 && r.results[0].out === 'proven', 'a proof scores and the next job is up');
  T.expect(screen(T) === 'sigplay' && /<small>Job<\/small><b>2<\/b>/.test(T.html()) && !/class="result sig-result"/.test(T.html()), 'job 2 is on screen, with no result panel');
  T.expect(T.els.toast.textContent === 'Proven. 1 so far. Next job.', 'a toast says so');
  T.expect(new RegExp('class="rush-note srush-note">Proven\\. On the last job, ' + reEsc(escH(c.broke)) + '\\.</p>').test(T.html()), 'the banner has one line about the job just finished');
  T.expect(T.saved().x.srush.best.clock === 1 && T.saved().x.srush.proven === 1, 'the best is saved as it is scored');
  T.expect(!T.has('sig-again'), 'no Run it again');

  // A hunch: the right fix while other faults still fit. No point, no strike.
  let guard = 0;
  while (cur(T).v.hyps0 < 2 && guard++ < 10) prove(T);
  c = cur(T);
  const s0 = r.score, i0 = r.i;
  openTo(T, c); doAct(T, { k: 'fix', p: c.cul.p, mode: c.cul.mode });
  T.expect(r.score === s0 && r.strikes === 0 && r.i === i0 + 1 && r.results[r.results.length - 1].out === 'hunch', 'a hunch scores nothing and is no strike');
  T.expect(/class="rush-note srush-note">Hunch, so no point\./.test(T.html()), 'the note says why');

  // A wrong part: a strike, and the job ends there.
  c = cur(T);
  const i1 = r.i;
  pick(T, 'p' + c.wrong[0]); T.click('sig-fix'); T.click('sig-mode', { mode: S.modesFor(c.rig.parts[c.wrong[0]].t, c.rig)[0] });
  T.expect(/If it is the wrong part, this job ends there\./.test(T.html()) && !/spares/.test(T.html().slice(T.html().indexOf('class="confirm"'))), 'the fix confirm says what a wrong part costs here');
  T.click('sig-fix-yes');
  T.expect(r.strikes === 1 && r.i === i1 + 1 && r.results[r.results.length - 1].out === 'wrong', 'a wrong part is a strike and ends the job');
  T.expect(new RegExp('class="rush-note srush-note">Strike\\. On the last job, ' + reEsc(escH(c.broke)) + '\\.</p>').test(T.html()), 'the note names what was broken on the finished job');
  T.expect(!T.html().slice(T.html().indexOf('srush-note'), T.html().indexOf('</p>', T.html().indexOf('srush-note'))).includes(escH(cur(T).rig.parts[cur(T).cul.p].n) + ' ' + S.modePast(cur(T).rig.skin, S.MODES[cur(T).cul.mode])) || cur(T).broke === c.broke, 'the note says nothing about the open job');
  T.expect(/aria-label="1 of 3 strikes"/.test(T.html()) && (T.html().match(/rush-mark on/g) || []).length === 1 && T.els.toast.textContent === 'Strike 1 of 3. Next job.', 'one strike mark, and the toast');
  T.sane('after a strike');

  // The clock: a tick updates the time in place; at zero the run ends and the open job does not count.
  T.sandbox.fakeNow += 61000;
  T.runTimers();
  T.expect(T.els['srush-clock'].textContent === '8:59' && T.sandbox.srushQueued() === 1, 'a tick updates the clock, one tick queued');
  const scored = r.score;
  T.sandbox.fakeNow = r.endsAt;
  T.runTimers();
  T.expect(!r.active && screen(T) === 'svc-rush' && r.score === scored && r.results[r.results.length - 1].out === 'open', 'the clock ends the run, the open job does not count');
  T.expect(T.sandbox.srushQueued() === 0 && app(T).sig === null, 'no tick left, the job is cleared');
  T.expect(/Not finished/.test(T.html()) && /<dd>Ten minutes<\/dd>/.test(T.html()) && (T.html().match(/data-act="fit-tab" data-view="svc-rush"/g) || []).length === 2, 'the summary shows it, with two tabs');
  T.expect(/^Time\. \d+ jobs? proven\.$/.test(T.els.toast.textContent), 'a toast says time');
  T.sane('svc-rush after the clock');
  T.click('fit-tab', { view: 'svc-rush', tab: 'start' });
  T.expect(/<h2>Run again<\/h2>/.test(T.html()) && /id="fp-svc-rush-start" data-panel="start">/.test(T.html()), 'the Run again tab');
  T.sane('svc-rush run again tab');
}

/* ---------- a job that ends after the clock ran out does not count ---------- */
{
  const T = start();
  T.click('go', { to: 'svc-rush' });
  T.click('srush-start', { mode: 'clock' });
  const r = run(T);
  T.sandbox.fakeNow = r.endsAt + 5;
  prove(T);
  T.expect(!r.active && r.score === 0 && r.results.length === 1 && r.results[0].out === 'open' && screen(T) === 'svc-rush', 'a proof after zero does not count');
  T.expect(T.els.toast.textContent === 'Time. That last job did not count.', 'and the toast says so');
}

/* ---------- survival: wrong diagnosis, a swap that fixes it, a wrong swap, the third strike, the summary ---------- */
{
  const T = start();
  T.click('go', { to: 'svc-rush' });
  T.click('srush-start', { mode: 'survival' });
  const r = run(T), outs = [];
  T.expect(r.mode === 'survival' && !/srush-clock/.test(T.html()) && T.sandbox.srushQueued() === 0, 'survival: no clock, no ticks');
  T.expect(/<span>Rush · survival<\/span>/.test(T.html()), 'the ticket says survival');
  prove(T); outs.push('proven');
  let guard = 0, done = { misdiagnosed: false, repaired: false };
  while ((!done.misdiagnosed || !done.repaired) && guard++ < 30 && r.active) {
    const c = cur(T);
    if (!done.misdiagnosed && c.modes.length > 1) {
      openTo(T, c); doAct(T, { k: 'fix', p: c.cul.p, mode: c.modes.find(m => m !== c.cul.mode) });
      T.expect(r.results[r.results.length - 1].out === 'misdiagnosed' && r.strikes === 0 && r.score === 1, 'a wrong diagnosis on the right part: no point, no strike');
      T.expect(/class="rush-note srush-note">Right part, wrong diagnosis, so no point\./.test(T.html()), 'the note says why');
      done.misdiagnosed = true; outs.push('misdiagnosed');
    } else if (!done.repaired && c.chain.length) {
      const sc = r.score;
      doAct(T, { k: 'swap', m: c.chain[0] });
      T.expect(r.results[r.results.length - 1].out === 'repaired' && r.strikes === 0 && r.score === sc, 'a swap that fixes it: no point, no strike');
      done.repaired = true; outs.push('repaired');
    } else { prove(T); outs.push('proven'); }
  }
  T.expect(done.misdiagnosed && done.repaired, 'found jobs for a wrong diagnosis and a swap');
  // A wrong swap: a strike.
  guard = 0;
  while (cur(T).otherMod < 0 && guard++ < 20) { prove(T); outs.push('proven'); }
  const cw = cur(T);
  pick(T, 'm' + cw.otherMod); T.click('sig-swap');
  T.expect(/If the fault is outside it, this job ends there\./.test(T.html()), 'the swap confirm says what a wrong swap costs here');
  T.click('sig-swap-yes'); outs.push('wrong');
  T.expect(r.strikes === 1 && r.results[r.results.length - 1].out === 'wrong', 'a wrong swap is a strike');
  // Running out of tests: readings past par plus one are refused with a toast; a fix still works. (Opening a cover
  // is a test too, so the covers on the way to the culprit are opened first.)
  const c = cur(T), cap = c.par + 1, G = S.newGame(c.C);
  openTo(T, c);
  c.chain.forEach(m => S.act(G, { k: 'open', m }));
  const pts = S.expected(c.C).points.filter(p => S.canProbe(G, p));
  let refused = false;
  for (const p of pts) { pick(T, 'p' + p); T.click('sig-scope'); if (T.els.toast.textContent === 'No tests left on this job.') refused = true; }
  T.expect(tests(T) <= cap, 'tests never pass par plus one (' + tests(T) + ' of ' + cap + ')');
  if (pts.length * 2 + c.chain.length > cap) {
    T.expect(refused && /<small>Tests left<\/small><b>[01]<\/b>/.test(T.html()), 'a scope past the budget is refused with a toast');
    T.click('sig-unsel');
  }
  const iB = r.i;
  doAct(T, { k: 'fix', p: c.cul.p, mode: c.cul.mode });
  T.expect(r.i === iB + 1, 'a fix still works at the budget');
  outs.push(r.results[r.results.length - 1].out);
  while (r.active) { strike(T); outs.push('wrong'); }
  T.expect(!r.active && r.strikes === 3 && screen(T) === 'svc-rush', 'the third strike ends the run');
  T.expect(T.els.toast.textContent === 'Third strike. The run is over.', 'with a toast');
  const h = T.html();
  T.expect(/<h2>That run<\/h2>/.test(h) && new RegExp('<dt>Jobs</dt><dd>' + r.results.length + '</dd>').test(h), 'the summary counts the jobs');
  const pages = Math.ceil(r.results.length / 4);
  T.expect((h.match(/class="fit-panel[^"]*" id="fp-svc-rush-run-p\d+"/g) || []).length === pages && (pages < 2 || /data-act="fit-tab" data-view="svc-rush-run" data-tab="p1"[^>]*>Later/.test(h)), 'the jobs of the run, four to a page');
  T.expect(r.results.every(x => h.includes(escH(x.broke) + '.</span>')), 'each row says what was broken');
  T.sane('survival summary');
  if (pages > 1) { T.click('fit-tab', { view: 'svc-rush-run', tab: 'p1' }); T.expect(/id="fp-svc-rush-run-p1" data-panel="p1">/.test(T.html()), 'Later turns the page'); T.sane('summary page 2'); }
  T.click('srush-copy');
  const sq = { proven: '🟩', hunch: '🟨', misdiagnosed: '🟧', repaired: '🟦', wrong: '🟥', open: '⬜' };
  const txt = T.els['copybox-text'].value, want = 'Kaput service rush, survival\n' + r.score + ' proven, 3 strikes\n' + r.results.map(x => sq[x.out]).join('');
  T.expect(txt === want, 'copy text: ' + JSON.stringify(txt));
  T.expect(r.results.map(x => x.out).join() === outs.join(), 'the results are the jobs played: ' + r.results.map(x => x.out).join());
  const sv = T.saved().x.srush;
  T.expect(sv.best.survival === r.score && sv.runs === 1 && sv.last.mode === 'survival' && sv.last.strikes === 3, 'best, runs and last run saved');
  const T2 = start({ store: T.store });
  T2.expect(new RegExp('data-to="svc-rush">[\\s\\S]*?<span class="row-meta">Best ' + r.score + '</span>').test(T2.index()), 'the Work row shows the best after a reload');
  T2.click('go', { to: 'svc-rush' });
  T2.expect(new RegExp('No clock\\. Go until the third strike\\. Best ' + r.score + '\\.').test(T2.html()) && /1 run played/.test(T2.html()) && /Last run: survival/.test(T2.html()), 'the screen shows the best and the last run');
  T2.sane('svc-rush after a reload');
}

/* ---------- panels close three ways during a run ---------- */
{
  const T = start();
  T.click('go', { to: 'svc-rush' });
  T.click('srush-start', { mode: 'survival' });
  T.click('sig-drawer-close');
  const c = cur(T), r = run(T), p = c.wrong[0];
  const panels = [
    ['sig-unsel', 'sig-unsel', () => pick(T, 'p' + p), () => sel(T) === 'p' + p],
    ['sig-fix-no', 'sig-unsel', () => { pick(T, 'p' + p); T.click('sig-fix'); }, () => T.has('sig-mode')],
    ['sig-drawer-close', 'sig-drawer-close', () => T.click('sig-drawer', { d: 'log' }), () => / log-open/.test(T.html())],
    ['sig-drawer-close', 'sig-drawer-close', () => T.click('sig-manual'), () => /class="sig-manual-panel"/.test(T.html())]
  ];
  for (const [name, x, open, isOpen] of panels) {
    for (const [how, close] of [['x', () => T.click(x)], ['outside', () => outside(T)], ['Escape', () => escape(T)]]) {
      open();
      T.expect(isOpen() && new RegExp('data-dismissible="' + name + '"').test(T.html()) && new RegExp('<button type="button" class="x-close" data-act="' + x + '" aria-label="Close">').test(T.html()), name + ': open, with its x, before ' + how);
      close();
      T.expect(!isOpen() && tests(T) === 0 && r.active && r.i === 0 && screen(T) === 'sigplay', name + ': closed by ' + how + ', nothing committed, the run goes on');
      if (name === 'sig-fix-no') T.click('sig-unsel');
    }
  }
  // The job's manual page is part of the job: the run goes on, and Back returns to it.
  T.click('sig-manual'); T.click('go', { to: 'manual' });
  T.expect(screen(T) === 'manual' && r.active && /Test point table/.test(T.html()), 'the full manual page keeps the run going');
  T.sane('manual page mid-run');
  T.click('sig-back');
  T.expect(screen(T) === 'sigplay' && r.active && r.i === 0, 'and Back returns to the job');
  T.click('sig-drawer-close');
  // Escape with nothing open leaves, and leaving ends the run. (The service screen skips the Escape after one the
  // shared helper handled until the next click, so a click comes first, as a player's would.)
  outside(T);
  escape(T);
  T.expect(!r.active && screen(T) === 'svc-rush' && r.results.length === 1 && r.results[0].out === 'open', 'Escape with nothing open leaves the job and ends the run');
}

/* ---------- one clock chain; leaving mid-run ends it and banks the score ---------- */
{
  const T = start();
  T.click('go', { to: 'svc-rush' });
  T.click('srush-start', { mode: 'clock' });
  T.click('sig-leave');
  T.click('srush-start', { mode: 'clock' });
  T.click('sig-leave');
  T.click('srush-start', { mode: 'clock' });
  T.runTimers();
  T.expect(T.sandbox.srushQueued() === 1, 'restarting leaves one clock chain: ' + T.sandbox.srushQueued());
  T.runTimers();
  T.expect(T.sandbox.srushQueued() === 1, 'still one after another tick');
  prove(T); prove(T);
  const r = run(T);
  T.click('sig-leave');
  T.expect(screen(T) === 'svc-rush' && !r.active && r.score === 2 && r.results.length === 3 && r.results[2].out === 'open', 'Leave ends the run and keeps the score');
  T.expect(/<dt>Score<\/dt><dd>2<\/dd>/.test(T.html()) && T.saved().x.srush.last.score === 2 && T.saved().x.srush.best.clock === 2, 'the banked score is shown and saved');
  T.runTimers();
  T.expect(T.sandbox.srushQueued() === 0, 'the clock stops after leaving');
  T.sane('summary after leaving');
  // Going elsewhere by a tab or the address bar also ends the run, in survival too.
  T.click('srush-start', { mode: 'survival' });
  const r2 = run(T);
  T.hash('#home');
  T.expect(!r2.active && screen(T) === 'home' && app(T).sig === null, 'leaving by the address bar ends a survival run');
  T.click('srush-start', { mode: 'clock' });
  const r3 = run(T);
  T.click('go', { to: 'service' });
  T.runTimers();
  T.expect(!r3.active && T.sandbox.srushQueued() === 0 && screen(T) === 'service' && !/Back to the job/.test(T.html()), 'leaving by a link ends a clock run, and nothing waits on the bench');
  T.click('srush-start', { mode: 'survival' });
  const r4 = run(T);
  T.hash('#svc-rush');
  T.expect(!r4.active && /That run/.test(T.html()), 'drawing the Rush screen mid-run closes it');
}

/* ---------- hostile saved data ---------- */
{
  const shapes = ['"a string"', 'null', '[1,2]', '{"best":{"clock":-5,"survival":"x"},"runs":-3,"proven":-1,"last":{"mode":"x","score":-2}}',
    '{"best":null,"runs":"9","last":[1]}', '{"best":{"clock":"1e400"},"runs":"Infinity"}', '{"last":{"mode":"clock","score":"<b>x</b>","strikes":99}}',
    '{"best":[5],"last":{"mode":"__proto__"}}', '{"last":{"mode":"toString","score":3}}'];
  shapes.forEach(raw => {
    const store = { 'kaput.v1': '{"x":{"srush":' + raw + '}}' };
    let T, ok = true;
    try {
      T = start({ store });
      T.sane('home with srush = ' + raw);
      T.click('go', { to: 'svc-rush' });
      T.sane('svc-rush with srush = ' + raw);
      T.expect(!/-\d/.test(T.html().slice(T.html().indexOf('<h1>Rush'))) && !/<b>x<\/b>/.test(T.html()), 'no negative numbers or raw markup shown: ' + raw);
      T.click('srush-start', { mode: 'clock' });
      prove(T);
      T.expect(T.saved().x.srush.best.clock >= 1 && typeof T.saved().x.srush.runs === 'number', 'a run still scores over hostile data: ' + raw);
      T.click('sig-leave');
      T.sane('svc-rush after a run, srush = ' + raw);
    } catch (e) { ok = false; console.log('  threw: ' + e.stack); }
    (T || boot()).expect(ok, 'no screen crashed with srush = ' + raw);
    if (raw === shapes[shapes.length - 1]) T.done('service rush');
  });
}
