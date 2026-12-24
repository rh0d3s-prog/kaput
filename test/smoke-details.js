/* v93: the result's Details come in pages (sigDetailPages, src/ext/signal-manual.js): one shown, the rest kept in
   the markup hidden, whole when pages are off. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const store = () => ({ 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'logic' }, shell: { seen: 1 } } }) });
const EXT = 'window.__r = { sig: function () { return app.sig; } };';
const jb = SC.sets().reduce((o, s) => o || s.jobs.find(j => j.id === 'g-crank'), null), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
function finish(T) {
  const sel = () => { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; };
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-crank' }); T.click('sig-drawer', { d: 'brief' });
  v.line.forEach(a => { pick('p' + a.p); T.click('sig-' + a.k); });
  pick('p' + cul.p); T.click('sig-fix'); T.click('sig-mode', { mode: cul.mode }); T.click('sig-fix-yes'); T.runTimers();
  let guard = 0;
  while (T.asking() && guard++ < 6) { const m = /data-act="(fr-[a-z-]+)"([^>]*)/.exec(T.html()); if (!m) break; const at = {}; (m[2].match(/data-([a-z]+)="([^"]*)"/g) || []).forEach(x => { const q = /data-([a-z]+)="([^"]*)"/.exec(x); at[q[1]] = q[2]; }); T.click(m[1], at); T.runTimers(); }
}
const shown = h => (h.match(/<div class="det-page">/g) || []).length, hid = h => (h.match(/<div class="det-page" hidden>/g) || []).length;
{
  const T = boot({ ext: EXT, store: store() });
  finish(T);
  T.expect(T.sandbox.__r.sig().G.solved && T.has('sig-details'), 'the job is done and offers Details');
  T.expect(!/data-dismissible="sig-details-close"/.test(T.html()), 'closed: the sheet is no open panel');
  T.click('sig-details');
  const h = T.html(), tabs = [...h.matchAll(/data-act="det-tab" data-tab="([a-z]+)" aria-pressed="(true|false)"/g)].map(m => [m[1], m[2]]);
  T.expect(tabs.length >= 3 && tabs[0][1] === 'true' && tabs.filter(t => t[1] === 'true').length === 1, 'open: a row of pages, the first one on: ' + tabs.map(t => t[0]).join(','));
  T.expect(shown(h) === 1 && hid(h) === tabs.length - 1, 'one page shown, the others kept hidden in the markup');
  T.expect(/<dl class="score">/.test(h) && /class="sig-bill"/.test(h) && /The shortest sure way/.test(h), 'nothing was lost: the score, the bill and the shortest way are all there');
  T.sane('Details, first page');
  for (const t of tabs) {
    T.click('det-tab', { tab: t[0] });
    const h2 = T.html(), on = /data-tab="([a-z]+)" aria-pressed="true"/.exec(h2.slice(h2.indexOf('det-tabs')));
    T.expect(on && on[1] === t[0] && shown(h2) === 1, 'page ' + t[0] + ' opens alone');
    T.sane('Details, page ' + t[0]);
  }
  const bill = T.html().split('<div class="det-page"');
  T.expect(bill.some(p => !/^ hidden/.test(p) && /The shortest sure way/.test(p) && !/class="sig-bill"/.test(p)), 'the last page holds the shortest way and not the bill');
  for (const bad of ['__proto__', 'constructor', 'zzz', '']) { T.click('det-tab', { tab: bad }); T.expect(shown(T.html()) === 1, 'a page name that is not one changes nothing: ' + JSON.stringify(bad)); }
  T.key('Escape');
  T.expect(!/data-dismissible="sig-details-close"/.test(T.html()) && T.sandbox.__r.sig().G.solved, 'Escape closes it');
  T.click('sig-details'); T.click('sig-details-close');
  T.expect(!/data-dismissible="sig-details-close"/.test(T.html()), 'and so does its x');
}
{
  // Pages off (tests and readers that want the text whole): no tabs, everything in one piece.
  const T = boot({ ext: EXT, store: store(), manAll: true });
  finish(T); T.click('sig-details');
  T.expect(!T.has('det-tab') && shown(T.html()) === 0 && /<dl class="score">/.test(T.html()) && /The shortest sure way/.test(T.html()), 'with pages off the Details are whole');
  T.sane('Details, whole');
}
boot({}).done('smoke-details');
