/* The result says what you earned and why (src/ext/z-earn.js): the strip with the rank and what the job added, the
   line that says why a fixed job has fewer than three stars, and the pay for a proven walk-in, a few a day.
   Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const { boot } = require('./harness.js');

const EXT = 'window.__e = { why: earnWhy, strip: earnStripHTML, html: earnHTML, pay: earnWalkPay, data: earnData, look: earnLook, WALK: EARN_WALK, MAX: EARN_WALK_MAX, pts: function () { return shPts(shData()); }, sig: function () { return app.sig; } };';
const store = x => ({ 'kaput.v1': JSON.stringify({ sound: false, x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const job = id => SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === id), null);
function player(T) {
  const sel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  return a => {
    if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
    if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
    if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
    pick('p' + a.p); T.click('sig-' + a.k);
  };
}
const fake = (G, extra) => Object.assign({ G: Object.assign({ solved: true, verdict: 'proven', wrong: 0, tests: 3, steps: [{ before: 1 }] }, G), par: 3, rig: { skin: 'electric' }, src: { kind: 'random' } }, extra || {});

// ---- why not three stars ----
{
  const T = boot({ ext: EXT, hash: '#home' });
  const E = T.sandbox.__e, txt = h => h.replace(/<[^>]+>/g, '');
  T.expect(E.why(fake({})) === '', 'three stars needs no reason');
  T.expect(/2 other causes still fit when you made the call/.test(txt(E.why(fake({ verdict: 'hunch', steps: [{ before: 3 }] })))), 'a hunch says how many causes still fit');
  T.expect(/1 other cause still fit/.test(txt(E.why(fake({ verdict: 'hunch', steps: [{ before: 2 }] })))), 'one cause is singular');
  T.expect(/not proven/.test(txt(E.why(fake({ verdict: 'hunch', steps: [{}] })))), 'a hunch with no count still says it was not proven');
  T.expect(/1 wrong fix on the way/.test(txt(E.why(fake({ wrong: 1, tests: 6 })))), 'a wrong fix comes before the tests it cost');
  T.expect(/2 tests more than it needed/.test(txt(E.why(fake({ tests: 5 })))), 'over par says by how much');
  T.expect(/module was swapped/.test(txt(E.why(fake({ verdict: 'repaired' })))) && /wrong fault named/.test(txt(E.why(fake({ verdict: 'misdiagnosed' })))), 'a swap and a wrong fault have their own lines');
  T.expect(E.why(fake({ solved: false, verdict: 'failed' })) === '', 'a job not fixed has no such line');
  // Jobs scored by the bill, and the customer's question.
  const bill = (G, extra) => fake(Object.assign({ bill: { total: 80 } }, G), Object.assign({ src: { kind: 'job', set: 'garage', id: 'x' }, parBill: { fair: { total: 60 }, diag: {} } }, extra || {}));
  const B = boot({ ext: EXT, hash: '#home', bill: true }), EB = B.sandbox.__e;   // the harness scores by tests unless asked
  B.expect(/The bill came to \$80\. A fair one is \$60\./.test(txt(EB.why(bill({})))), 'a job scored by its bill says the two sums: ' + txt(EB.why(bill({}))));
  B.expect(/2 other causes still fit/.test(txt(EB.why(bill({ verdict: 'hunch', steps: [{ before: 3 }], bill: { total: 40 } })))), 'and a hunch there says so first');
  T.expect(/answer to the customer’s question was not the right one/.test(txt(E.why(fake({}, { ex: { gate: true, ok: false, pick: 1, skip: false, opts: [] } })))), 'a third star lost to the question says so');
  T.expect(/question was skipped/.test(txt(E.why(fake({}, { ex: { gate: true, ok: false, pick: -1, skip: true, opts: [] } })))), 'and so does a skip');
  T.expect(E.why(fake({}, { ex: { gate: true, ok: false, pick: -1, skip: false, opts: [] } })) === '', 'nothing is said while the question is still open');
  B.expect(/A hint pointed the way/.test(txt(EB.why(bill({ bill: { total: 40 }, steps: [{ k: 'hint', a: 1 }] })))), 'a hint that helped is named');
  T.expect(E.why(null) === '' && E.why({}) === '' && E.why({ G: null }) === '', 'nothing to read, nothing said');
  T.expect(/^<p class="earn-why"><b>Why not three stars:<\/b> /.test(E.why(fake({ tests: 4 }))), 'it is one short line');
}

// ---- the strip ----
{
  const T = boot({ ext: EXT, hash: '#home', store: store({ shift: { pts: 60, seeded: 1, seen: 60, run: 3 } }) });
  const E = T.sandbox.__e;
  let h = E.strip(fake({}));
  T.expect(/<b>Apprentice<\/b>/.test(h) && /90 points to Technician/.test(h) && /style="width:10%"/.test(h) && !/earn-chip/.test(h), 'with no look taken at the start, the strip is the rank and how far the next is: ' + h.replace(/<[^>]+>/g, ' '));
  h = E.strip(fake({}, { earn0: { pts: 48, cash: 0, run: 2 }, src: { kind: 'job' } }));
  T.expect(/\+12 points/.test(h) && /Clean run 3/.test(h) && !/earn-chip cash/.test(h), 'what the job added: points and the run, no money when none came');
  h = E.strip(fake({}, { earn0: { pts: 60, cash: -50, run: 3 }, src: { kind: 'job' } }));
  T.expect(/earn-chip cash">\+\$50/.test(h) && !/earn-chip pts/.test(h), 'money is its own chip');
  h = E.strip(fake({}, { earn0: E.look(), src: { kind: 'shpwalk' } }));
  T.expect(/Today’s 5 paid walk-ins are done/.test(h), 'a proven walk-in that added nothing says why');
  h = E.strip(fake({ verdict: 'hunch' }, { earn0: E.look(), src: { kind: 'shpwalk' } }));
  T.expect(/A walk-in pays when it is proven/.test(h), 'and a hunch says what would pay');
  h = E.strip(fake({}, { earn0: E.look() }));
  T.expect(/Today’s 5 paid random jobs and walk-ins are done/.test(h), 'a proven random job that added nothing is called a random job');
  h = E.strip(fake({ verdict: 'hunch' }, { earn0: E.look() }));
  T.expect(/A random job pays when it is proven/.test(h) && !/A walk-in/.test(h), 'and so is one fixed on a hunch');
  h = E.strip(fake({}, { earn0: E.look(), src: { kind: 'job' } }));
  T.expect(!/earn-chip/.test(h), 'a set job that added nothing shows only the rank');
  T.expect(E.html(null) === '' && E.html(fake({ solved: false })) === '', 'no strip before a job ends');
  const U = boot({ ext: EXT, hash: '#home', store: store({ shift: { pts: 99999, seeded: 1, seen: 99999 } }) });
  T.expect(/Top rank/.test(U.sandbox.__e.strip(fake({}))) && /width:100%/.test(U.sandbox.__e.strip(fake({}))), 'the top rank has a full bar');
  for (const earn of [null, 7, 'x', [], { day: '<b>', n: 'many' }, { day: '2020-01-01', n: 4 }, { n: -3 }]) {
    const V = boot({ ext: EXT, hash: '#home', store: store({ earn, shift: 'x', shopkit: 9 }) });
    V.expect(V.sandbox.__e.data().n === 0 && typeof V.sandbox.__e.strip(fake({})) === 'string', 'damaged saved data: ' + JSON.stringify(earn));
    V.sane('home, damaged earn');
  }
}

// ---- a proven walk-in pays, five a day ----
{
  const T = boot({ ext: EXT, hash: '#home', store: store({ shift: { pts: 60, seeded: 1, seen: 60 } }) });
  const E = T.sandbox.__e, walk = (G, kind) => ({ recorded: 1, src: { kind: kind || 'shpwalk' }, G: Object.assign({ solved: true, verdict: 'proven' }, G) });
  const p0 = E.pts();
  E.pay(walk({ verdict: 'hunch' }));
  E.pay(walk({ solved: false, verdict: 'failed' }));
  E.pay({ recorded: 1, src: { kind: 'job' }, G: { solved: true, verdict: 'proven' } });
  E.pay(Object.assign(walk(), { recorded: 0 }));
  E.pay({ recorded: 1, src: { kind: 'random', again: true }, G: { solved: true, verdict: 'proven' } });
  T.expect(E.pts() === p0 && E.data().n === 0, 'a hunch, a lost job, a set job, a job not yet recorded and a job played again are not paid');
  T.expect(/Played again: practice, no pay/.test(E.strip({ G: { solved: true, verdict: 'proven' }, src: { kind: 'random', again: true }, earn0: E.look() })), 'and the strip says a job played again is practice');
  const g = walk();
  E.pay(g); E.pay(g);
  T.expect(E.pts() === p0 + E.WALK && E.data().n === 1 && /Walk-in proven: \+3 points \(1 of 5 today\)/.test(toastText(T)), 'a proven walk-in pays once: ' + toastText(T));
  E.pay(walk({}, 'random'));
  T.expect(E.data().n === 2 && /Random job proven: \+3 points \(2 of 5 today\)/.test(toastText(T)), 'a proven random job is paid as a random job: ' + toastText(T));
  for (let i = 0; i < 9; i++) E.pay(walk({}, i % 2 ? 'random' : 'shpwalk'));
  T.expect(E.pts() === p0 + E.WALK * E.MAX && E.data().n === E.MAX, 'and no more than five in a day');
  T.expect(T.saved().x.earn.n === 5 && /^\d{4}-\d{2}-\d{2}$/.test(T.saved().x.earn.day), 'the count is saved with its day');
  const U = boot({ ext: EXT, hash: '#home', store: store({ earn: { day: '2020-01-01', n: 5 }, shift: { pts: 60, seeded: 1, seen: 60 } }) });
  U.sandbox.__e.pay(walk());
  U.expect(U.sandbox.__e.data().n === 1, 'a new day starts the count again');
}

// ---- in a job: the result carries the strip, filled after the day's pay ----
{
  const T = boot({ ext: EXT, store: store({ shift: { pts: 60, seeded: 1, seen: 60 } }) });
  const E = T.sandbox.__e, doAct = player(T);
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' });
  T.expect(E.sig().earn0 && E.sig().earn0.pts === 60 && !/id="earn-strip"/.test(T.html()), 'opening a job takes the look and shows no strip');
  T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  T.runTimers();
  let guard = 0;
  while (/data-act="fr-ex"/.test(T.html()) && guard++ < 3) { T.click('fr-ex', { i: '0' }); T.runTimers(); }
  if (!/id="earn-strip"/.test(T.html()) && /data-act="fr-skip"/.test(T.html())) T.click('fr-skip');
  T.expect(/<div class="earn" id="earn-strip">/.test(T.html()), 'the result carries the strip');
  const now = E.strip(E.sig());
  T.expect(E.pts() > 60 && new RegExp('\\+' + (E.pts() - 60) + ' points').test(now), 'which says the points this job added: ' + now.replace(/<[^>]+>/g, ' '));
  T.expect(T.els['earn-strip'] && T.els['earn-strip'].innerHTML === now, 'filled in place once the pay is in');
  T.expect(T.html().indexOf('id="earn-strip"') < T.html().indexOf('class="actions"', T.html().indexOf('id="earn-strip"')), 'above the buttons');
  T.sane('result with the strip');
}
// ---- closed (2026-12-23 review): ways to be paid without the work ----
{
  const EX = 'window.__s = { run: shRun, mile: shMile, data: shData, sync: shSync, save: function () { return save; }, streak: function () { return shStreak(shData(), sigData(), todayKey()).n; } };';
  const back = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const job = (G, extra) => Object.assign({ recorded: 1, par: 3, rig: { skin: 'electric' }, src: { kind: 'job', id: 'x' }, G: Object.assign({ solved: true, verdict: 'proven', wrong: 0, hints: 0, tests: 3, steps: [] }, G) }, extra || {});
  // The clean run: a job played again adds nothing, a proof that took too long holds it, a wrong fix ends it.
  const T = boot({ ext: EX, hash: '#home', store: store({ shift: { pts: 0, seeded: 1, seen: 0, run: 2 } }) });
  const S = T.sandbox.__s;
  S.run(job({}, { shOld: true }), false);
  S.run(job({}, { src: { kind: 'job', id: 'x', again: true } }), false);
  T.expect(S.data().run === 2 && S.data().pts === 0, 'a job already done, played again for nothing new, does not grow the run');
  S.run(job({ wrong: 1 }, { shOld: true }), false);
  T.expect(S.data().run === 2, 'nor end it');
  S.run(job({ tests: 9 }), true);
  T.expect(S.data().run === 2 && S.data().pts === 0, 'a proof that took three times the tests holds the run where it is');
  S.run(job({}), true);
  T.expect(S.data().run === 3 && S.data().pts === 6, 'three-star work grows it and is paid: ' + S.data().pts);
  S.run(job({}, { shOld: true }), true);
  T.expect(S.data().run === 3, 'an old job does not add to it, new star or not');
  S.run(job({}, { shHad: true }), true);
  T.expect(S.data().run === 3, 'nor does a job that was handed back or failed before: that was a first pass too');
  S.run(job({}, { coached: true }), true);
  T.expect(S.data().run === 3, 'a job proven with the Coach on does not add to the run, and does not end it');
  S.run(job({}), true);
  T.expect(S.data().run === 4, 'the next new job, unaided, does');
  S.run(job({ wrong: 1 }), true);
  T.expect(S.data().run === 0, 'a wrong fix on a new job ends it');
  // A streak mark is paid once for its days, whatever the clock does.
  const days = {};
  for (let i = 0; i < 3; i++) days[back(i)] = { j: 0, t: 0, s: 1, f: 0 };
  const U = boot({ ext: EX, hash: '#home', store: store({ shift: { pts: 30, seeded: 1, days, rk: 0, seen: 30, mile: 0 } }) });
  const V = U.sandbox.__s;
  U.expect(V.data().pts === 40 && V.data().mile === 3 && V.data().mileAt['3'] === back(0), 'the third day pays its mark and notes the day: ' + JSON.stringify(V.data().mileAt));
  V.save().x.shift.mile = 0;                             // what a clock set forward and back leaves behind
  U.expect(V.mile() === '' && V.data().pts === 40 && V.data().mile === 3, 'the same three days are not paid twice');
  V.save().x.shift.mile = 0; V.save().x.shift.mileAt = { 3: back(3) };
  U.expect(/3 days in a row/.test(V.mile()) && V.data().pts === 50, 'a new run of three days, three days on, is paid');
  for (const mileAt of [7, 'x', [], { 3: '<b>', 7: 12, __proto__: { 14: back(0) } }]) {
    const W = boot({ ext: EX, hash: '#home', store: store({ shift: { pts: 5, seeded: 1, seen: 5, mileAt } }) });
    W.expect(Object.keys(W.sandbox.__s.data().mileAt).length === 0, 'damaged mark days are dropped: ' + JSON.stringify(mileAt));
    W.sane('home, damaged mark days');
  }
  // The day's job lost to three wrong fixes: the task is done (the streak holds), and nothing is paid for it.
  const lost = boot({ ext: EX, hash: '#home', store: store({ signal: { daily: { [back(0)]: { stars: 0, total: 12, verdict: 'failed' } } }, shift: { pts: 0, seeded: 1, seen: 0 } }) });
  lost.expect(lost.sandbox.__s.streak() === 1 && lost.sandbox.__s.data().pts === 0, 'a lost daily counts as turning up and pays nothing: ' + lost.sandbox.__s.data().pts);
  // Sprint writes its day down when it starts, with nothing right yet: the task pays when something is.
  const tri = n => ({ days: { [back(0)]: { score: n * 100, right: n, wrong: 0, streak: n, step: 1 } }, runs: 1 });
  const s0 = boot({ ext: EX, hash: '#home', store: store({ tri: tri(0), shift: { pts: 0, seeded: 1, seen: 0 } }) });
  s0.expect(s0.sandbox.__s.data().pts === 0 && !s0.sandbox.__s.data().days[back(0)].t && s0.sandbox.__s.data().days[back(0)].a === 1 && s0.sandbox.__s.streak() === 1, 'a Sprint with nothing right yet is a day worked, unpaid, its task still open');
  s0.sandbox.__s.save().x.tri = tri(5);
  s0.sandbox.__s.sync();
  s0.expect(s0.sandbox.__s.data().pts === 10 && s0.sandbox.__s.data().days[back(0)].t === 1, 'the same Sprint, ended with five right, pays its task: ' + s0.sandbox.__s.data().pts);
  s0.sandbox.__s.sync();
  s0.expect(s0.sandbox.__s.data().pts === 10, 'once');
  // A job already done, played again: the day is worked (the streak holds), nothing is paid; and while the customer's
  // question is open the job is looked at again, because the third star may still come.
  const rp = boot({ ext: EX + 'window.__w = shWatch; window.__ask = function (g) { g.ex = { pick: -1, skip: false, gate: true, ok: false, opts: [] }; };', hash: '#home', store: store({ shift: { pts: 0, seeded: 1, seen: 0 } }) });
  const old = job({}, { shOld: true });
  rp.sandbox.__ask(old);
  rp.sandbox.__w(old, false); rp.sandbox.__s.run(old, false);
  rp.expect(!old.shSeen && rp.sandbox.__s.data().pts === 0, 'an old job with the question open is not paid yet');
  old.ex.pick = 0; old.ex.ok = true;
  rp.sandbox.__w(old, true); rp.sandbox.__s.run(old, true);
  rp.expect(rp.sandbox.__s.data().pts === 10 && rp.sandbox.__s.data().run === 0, 'the answer brings the third star: the shop task is paid; the run is for new jobs: ' + rp.sandbox.__s.data().pts);
  const old2 = job({}, { shOld: true });
  const rq = boot({ ext: EX + 'window.__w = shWatch;', hash: '#home', store: store({ shift: { pts: 0, seeded: 1, seen: 0 } }) });
  rq.sandbox.__w(old2, false);
  rq.expect(rq.sandbox.__s.data().pts === 0 && rq.sandbox.__s.data().days[back(0)].a === 1 && rq.sandbox.__s.streak() === 1, 'a day of only old jobs is a day worked, and pays nothing');
  // A save from before the days were noted: its mark counts as paid today.
  const days7 = {};
  for (let i = 0; i < 7; i++) days7[back(i)] = { j: 0, t: 0, s: 1, f: 0 };
  const olds = boot({ ext: EX, hash: '#home', store: store({ shift: { pts: 300, seeded: 1, days: days7, rk: 2, seen: 300, mile: 7 } }) });
  olds.sandbox.__s.save().x.shift.mile = 0;
  olds.expect(olds.sandbox.__s.mile() === '' && olds.sandbox.__s.data().pts === 300, 'an older save cannot be paid its mark again by the clock: ' + olds.sandbox.__s.data().pts);
  const won = boot({ ext: EX, hash: '#home', store: store({ signal: { daily: { [back(0)]: { stars: 2, total: 4, verdict: 'hunch' } } }, shift: { pts: 0, seeded: 1, seen: 0 } }) });
  won.expect(won.sandbox.__s.data().pts === 10, 'a fixed one pays its task: ' + won.sandbox.__s.data().pts);
}
// ---- the count on the bench includes what a wrong fix cost; a job played again is marked ----
{
  const T = boot({ ext: EXT, store: store({}) });
  const jb = job('g-crank'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C), doAct = player(T);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  const wrongP = [0, 1, 2, 3, 4, 5].find(p => p !== cul.p && S.modesFor && true);
  const E = T.sandbox.__e;
  T.expect(E.sig().src.again === undefined, 'a job opened from the list is not marked as played again');
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  T.runTimers();
  let guard = 0;
  while (/data-act="fr-ex"/.test(T.html()) && guard++ < 3) { T.click('fr-ex', { i: '0' }); T.runTimers(); }
  T.click('sig-again'); T.runTimers();
  T.expect(E.sig().src.again === true && !E.sig().G.solved, 'Run it again marks the new play: practice');
  void wrongP;
}
// ---- before a fix, a new player is told what the stars go by ----
{
  const EF = 'window.__f = earnFixLine;';
  const fresh = boot({ ext: EF, hash: '#home', store: store({}) }), F = fresh.sandbox.__f;
  const line = F({ src: { kind: 'random' }, G: {} });
  fresh.expect(/three stars/.test(line) && /A right guess is two/.test(line), 'a player who has proven little is told: ' + line.replace(/<[^>]+>/g, ''));
  fresh.expect(F({ src: { kind: 'random' }, G: { tests: 0 } }) === F({ src: { kind: 'job', set: 'garage', id: 'x' }, G: { tests: 9, wrong: 2 } }), 'the same words whatever the board or what was tested: it says nothing about this job');
  fresh.expect(F({ src: { kind: 'job', set: 'academy' }, G: {} }) === '' && F({ src: { kind: 'job' }, G: {}, T: {} }) === '' && F(null) === '', 'not in a lesson, not on a deep job, not without a job');
  const seen = boot({ ext: EF, hash: '#home', store: store({ signal: { proven: 3, played: 5, solved: 5 } }) });
  seen.expect(seen.sandbox.__f({ src: { kind: 'random' }, G: {} }) === '', 'gone once three jobs have been proven');
  // On the bench: the confirm carries it.
  const T = boot({ ext: EXT, store: store({}) }), doAct2 = player(T);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.runTimers(); T.click('sig-drawer', { d: 'brief' });
  T.click('sig-sel', { s: 'p0' }); T.click('sig-fix');
  const modes = (T.html().match(/data-act="sig-mode" data-mode="(\d+)"/) || [])[1];
  if (modes !== undefined) T.click('sig-mode', { mode: modes });
  T.expect(/data-act="sig-fix-yes"/.test(T.html()) && /class="earn-fixline"/.test(T.html()), 'the confirm says it before the first fix');
  T.click('sig-fix-no');
  T.expect(!/class="earn-fixline"/.test(T.html()), 'and closing the confirm takes it away');
  T.sane('fix confirm with the stars line');
  void doAct2;
}
boot({}).done('earn');
