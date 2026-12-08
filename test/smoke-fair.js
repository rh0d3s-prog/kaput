/* The bill as the score on a shop's jobs, and the kitchen's portions, on the play screen (src/ext/signal.js:
   sigBillScored, sigBillStars, sigHudBillHTML, sigBillWords, sigPortionHud). Booted with bill: true: the rest of the
   suite keeps the count of tests. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const H = require('./harness.js');
const EXT = "window.__bs = function () { return app.sig ? sigBillStars(app.sig) : -1; }; window.__sc = function () { return !!app.sig && sigBillScored(app.sig); }; window.__st = function () { return app.sig ? sigStarsOf(app.sig) : -1; };";
const money = n => '$' + n.toLocaleString('en-US');
const job = (set, id) => SC.sets().find(s => s.id === set).jobs.find(j => j.id === id);

function driver(T) {
  const sel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  function doAct(a) {
    if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
    if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); if (T.has('sig-mode')) T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
    if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
    if (a.k === 'signoff') { T.click('sig-signoff'); T.click('sig-signoff-yes'); return; }
    pick('p' + a.p); T.click('sig-' + a.k);
  }
  return { sel, pick, doAct, hud: () => (/<div class="hud sig-hud[^"]*">.*?<\/div><\/div>/.exec(T.html()) || [''])[0] };
}

/* ---------- a garage job: the HUD, the words, the stars ---------- */
{
  const T = H.boot({ bill: true, ext: EXT }), D = driver(T), jb = job('garage', 'g-lamp'), v = S.validate(jb.rig), pb = v.parBill;
  T.hash('#service');
  T.click('sig-job', { set: 'garage', id: 'g-lamp' });
  let h = T.html(), hud = D.hud();
  T.sane('a garage job scored by its bill');
  T.expect(T.sandbox.__sc(), 'a shop job is scored by its bill');
  T.expect(hud.includes('sig-hud-bill') && hud.includes('<b>' + money(pb.diag.total) + '</b><span>proof budget</span>'), 'the HUD shows the proof budget, ' + money(pb.diag.total));
  T.expect(!/<span>tests?<\/span>/.test(hud) && !/<span>par<\/span>/.test(hud), 'and neither tests nor par');
  T.expect(!hud.includes(money(pb.fair.total) + '</b><span>fair bill') , 'the fair bill is not shown during play');
  T.expect(h.includes('>Hint · no third star<'), 'the hint says what it costs: the third star');
  const probe = pb.line.find(a => a.k === 'meter' || a.k === 'scope') || { k: 'meter', p: v.C.free.length ? v.C.free[0] : 0 };
  D.pick('p' + probe.p);
  h = T.html();
  const tray = (/<section class="tray[\s\S]*?<\/section>/.exec(h) || [''])[0];
  T.expect(/data-act="sig-meter"[^>]*>[^<]*<span class="sig-price"> · \d+ min<\/span><\/button>/.test(tray) || !tray.includes('data-act="sig-meter"'), 'the meter quotes its minutes');
  T.expect(!/ · \d+ tests?</.test(tray), 'no button on the tray quotes tests');
  // The engine's own line: proven within the fair bill, so three stars before the customer's question.
  pb.line.forEach(D.doAct);
  h = T.html();
  T.expect(/<div class="stamp [^"]*">Proven<\/div>/.test(h), 'the par-bill line proves it');
  T.expect(T.sandbox.__bs() === 3, 'a proven fix within the fair bill is three stars (' + T.sandbox.__bs() + ')');
  if (T.has('fr-ex-skip')) T.click('fr-ex-skip');
  h = T.html(); hud = D.hud();
  T.sane('the result of a job scored by its bill');
  T.expect(hud.includes('<b>' + money(pb.fair.total) + '</b><span>fair bill</span>'), 'once solved the HUD shows the fair bill, ' + money(pb.fair.total));
  T.expect(h.includes(' · fair bill ' + money(pb.fair.total) + ' · '), 'the bill line names the fair bill');
  T.expect(h.includes('Stars here follow the bill.'), 'and the result says how the stars are given');
  const rec = T.saved().x.signal.jobs['g-lamp'];
  T.expect(rec && rec.fair === pb.fair.total && rec.bill <= rec.fair && rec.stars >= 2, 'the saved result keeps the bill and the fair bill');
  T.hash('#service');
  T.click('sig-job', { set: 'garage', id: 'g-radio' });
  T.click('sig-leave');
  T.expect(true, 'leaving a fresh job is fine');
}

/* ---------- a wasteful play, a hint, and an old result ---------- */
{
  const old = { stars: 3, total: 1, par: 2, verdict: 'proven', share: '', cm: 0, cr: 0, mark: 0 };
  const T = H.boot({ bill: true, ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: { 'g-lamp': old, 'g-radio': { stars: 1, total: 9, par: 2, verdict: 'hunch', bill: 'x', fair: -4 } } } } }) } }), D = driver(T);
  const jb = job('garage', 'g-lamp'), v = S.validate(jb.rig), pb = v.parBill, cul = S.culprit(v.C);
  T.hash('#service');
  T.sane('a save with an old result and a damaged one');
  T.click('sig-job', { set: 'garage', id: 'g-lamp' });
  // Probe every point that can be probed, then fix: proven, but far over the fair bill.
  for (let p = 0; p < v.C.n; p++) { D.pick('p' + p); if (T.has('sig-scope')) T.click('sig-scope'); }
  D.doAct({ k: 'fix', p: cul.p, mode: cul.mode });
  const st = T.sandbox.__bs();
  T.expect(/<div class="stamp [^"]*">Proven<\/div>/.test(T.html()) && st < 3, 'proven but wasteful is not three stars (' + st + ')');
  if (T.has('fr-ex-skip')) T.click('fr-ex-skip');
  const rec = T.saved().x.signal.jobs['g-lamp'];
  T.expect(rec.stars === 3 && rec.total === 1 && rec.fair === undefined, 'a better old result, scored by tests, is kept as it was');
  // A hint, then the perfect line: no third star.
  T.hash('#service');
  T.click('sig-job', { set: 'garage', id: 'g-lamp' });
  T.click('sig-hint');
  pb.line.forEach(D.doAct);
  T.expect(/<div class="stamp [^"]*">Proven<\/div>/.test(T.html()) && T.sandbox.__bs() === 2, 'a hint costs the third star (' + T.sandbox.__bs() + ')');
}

/* ---------- the Academy keeps its tests ---------- */
{
  const T = H.boot({ bill: true, ext: EXT });
  T.hash('#academy');
  const acad = SC.sets().find(s => s.id === 'academy');
  T.click('sig-job', { set: 'academy', id: acad.jobs[0].id });
  T.expect(!T.sandbox.__sc() && /<span>par<\/span>/.test(T.html()) && !T.html().includes('proof budget'), 'an Academy lesson is still scored by its tests');
}

/* ---------- the kitchen: portions ---------- */
{
  const T = H.boot({ bill: true, ext: EXT }), D = driver(T), jb = job('kitchen', 'k-loaf'), v = S.validate(jb.rig), n = v.C.portions;
  T.hash('#service');
  T.click('sig-job', { set: 'kitchen', id: 'k-loaf' });
  T.sane('a kitchen job with portions');
  T.expect(n === 3 && D.hud().includes('<b>3</b><span>portions left</span>'), 'the HUD shows 3 portions left');
  T.expect(/Each taste or close look uses one up/.test(D.hud()), 'and its tip says what uses them');
  let used = 0;
  for (let p = 0; p < v.C.n && used < n; p++) {
    D.pick('p' + p);
    if (!T.has('sig-meter') || /data-act="sig-meter" disabled/.test(T.html())) continue;
    T.click('sig-meter'); used++;
    const left = n - used;
    T.expect(D.hud().includes('<b>' + left + '</b><span>' + (left === 1 ? 'portion' : 'portions') + ' left</span>'), 'a taste uses a portion: ' + left + ' left');
  }
  T.expect(used === n && /class="sig-porthud low"/.test(D.hud()), 'the last portion is marked');
  // With none left the probes are switched off, and a click spends nothing.
  let off = 0, bill0 = (/<b>(\$[\d,]+)<\/b><span>bill/.exec(D.hud()) || [])[1];
  for (let p = 0; p < v.C.n; p++) {
    D.pick('p' + p);
    const h = T.html();
    if (!h.includes('data-act="sig-scope"') && !h.includes('data-act="sig-meter"')) continue;
    off++;
    T.expect(!/data-act="sig-(meter|scope)"(?! disabled)/.test(h), 'part ' + p + ': tasting and looking are switched off');
  }
  T.expect(off > 0, 'some part still shows its switched-off tools');
  T.expect((/<b>(\$[\d,]+)<\/b><span>bill/.exec(D.hud()) || [])[1] === bill0, 'and the bill has not moved');
  const cul = S.culprit(v.C);
  D.doAct({ k: 'fix', p: cul.p, mode: cul.mode });
  T.expect(/<div class="stamp [^"]*">/.test(T.html()), 'the fix can still be made with no portions left');
  T.sane('the kitchen result');
  // The engine's line fits inside the portions.
  T.hash('#service');
  T.click('sig-job', { set: 'kitchen', id: 'k-loaf' });
  v.parBill.line.forEach(D.doAct);
  T.expect(/<div class="stamp [^"]*">Proven<\/div>/.test(T.html()) && T.sandbox.__bs() === 3, 'the par-bill line proves the loaf inside its portions, for three stars');
}

/* ---------- icons: short names on the counters, minutes on the buttons ---------- */
{
  const T = H.boot({ bill: true, icons: 'icons' }), D = driver(T);
  T.hash('#service');
  T.click('sig-job', { set: 'kitchen', id: 'k-loaf' });
  const hud = D.hud();
  T.sane('the kitchen bench with icons');
  T.expect(hud.includes('<span>budget</span>') && hud.includes('<span>portions</span>') && !hud.includes('proof budget</span>'), 'with icons the counters get short names');
  T.expect(/data-tip="The proof budget: [^"]+[^.]\."/.test(hud) && /data-tip="Each taste or close look uses one up\. [^"]+[^.]\."/.test(hud), 'and their explanations as tips, with one full stop');
  D.pick('p0');
  const m = (/<button[^>]*data-act="sig-meter"[^>]*>[\s\S]*?<\/button>/.exec(T.html()) || [''])[0];
  T.expect(/<span class="ic-n[^"]*">\d+ min<\/span>/.test(m) && !/ic-pips/.test(m), 'an icon button shows its minutes, not test pips');
}

/* ---------- a remix leaves the portions out ---------- */
{
  const T = H.boot({ bill: true, ext: "window.__rb = function () { var j = KaputSignalContent.sets().filter(function (s) { return s.id === 'kitchen'; })[0].jobs[0]; return rxBase(j); };" });
  let rb = null;
  try { rb = T.sandbox.__rb(); } catch (e) { rb = { err: String(e) }; }
  T.expect(rb && !rb.err && (rb.rig || rb).portions === undefined, 'the rig a remix starts from has no portions' + (rb && rb.err ? ' (' + rb.err + ')' : ''));
}
H.boot({}).done('fair');
