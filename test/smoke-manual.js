/* The service manual in pages (sigManualHTML in src/ext/signal-manual.js): a tab per section, the parts one at a time,
   the test point table SIG_MAN_ROWS rows at a time, in the drawer and on #manual. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

const T = boot();
const rows = h => (h.match(/<tr data-tp="\d+">/g) || []).length;
// The flat job with the most test points, and one with modules.
let big = null, mod = null, sen = null;
for (const s of SC.sets()) for (const jb of s.jobs) {
  if (SC.isTreeJob(jb) || s.id === 'academy') continue;
  const v = S.validate(jb.rig, 200000); if (!v.ok) continue;
  const n = S.expected(v.C).points.length;
  if (!big || n > big.n) big = { s, jb, n, C: v.C };
  if ((jb.rig.modules || []).length && (!mod || (mod.jb.rig.modules.length < 2 && jb.rig.modules.length > 1))) mod = { s, jb, C: v.C };
  const ns = v.C.senses ? (S.expected(v.C).sensePoints || []).length : 0;
  if (ns > 8 && (!sen || ns > sen.n)) sen = { s, jb, n: ns, C: v.C };
}
T.expect(big.n > 8, 'a job with more than eight test points to page (' + big.jb.id + ', ' + big.n + ')');

function open(x) { T.hash('#jobs-' + x.s.id); T.click('sig-job', { set: x.s.id, id: x.jb.id }); T.key('Escape'); T.click('sig-manual'); }
open(big);
let h = T.html();
T.expect(/class="man-tabs"/.test(h) && /data-tab="overview" aria-pressed="true"/.test(h), 'the manual opens on its overview page');
T.expect(/How this system works/.test(h) && !/Part reference/.test(h) && !/<tr data-tp=/.test(h), 'one page at a time');
T.sane('manual overview');
T.click('man-tab', { tab: 'parts' }); h = T.html();
const nParts = S.manual(big.C).parts.length;
T.expect((h.match(/data-act="man-part"/g) || []).length === nParts && (h.match(/class="sig-ref"/g) || []).length === 1, 'parts: a chip per part and one entry (' + nParts + ' parts)');
T.click('man-part', { i: nParts - 1 }); h = T.html();
T.expect(h.includes('<b>' + S.manual(big.C).parts[nParts - 1].name.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b>'), 'a chip opens its part');
T.sane('manual parts');
T.click('man-tab', { tab: 'tp' }); h = T.html();
T.expect(rows(h) === 8 && /Rows 1 to 8 of \d+/.test(h), 'test points: eight rows to a page');
let seen = rows(h), guard = 0;
while (/data-act="man-tp" data-p="(\d+)">Next/.test(T.html()) && guard++ < 10) { T.click('man-tp', { p: Number(/data-act="man-tp" data-p="(\d+)">Next/.exec(T.html())[1]) }); seen += rows(T.html()); }
T.expect(seen === big.n, 'paging through shows every test point once (' + seen + ' of ' + big.n + ')');
T.sane('manual test points');
// Junk page numbers and tabs are ignored.
['x', -1, 1.5, 999].forEach(p => T.click('man-tp', { p }));
T.click('man-tab', { tab: '__proto__' });
T.expect(/data-tab="tp" aria-pressed="true"/.test(T.html()), 'junk tabs and pages are ignored');
// The full page uses the same pages.
T.hash('#manual'); h = T.html();
T.expect(/class="man-tabs"/.test(h) && /data-tab="tp" aria-pressed="true"/.test(h), 'the manual page keeps the page you were on');
T.sane('manual page');
T.click('sig-back'); T.click('sig-leave');
// Modules have a Blocks page; the part panel's button opens the test point page.
if (mod) {
  open(mod); T.click('man-tab', { tab: 'blocks' });
  T.expect(/Block diagram/.test(T.html()), 'a job with modules has a Blocks page');
  // More than one module: a chip each and one block at a time.
  const nMod = mod.jb.rig.modules.length;
  if (nMod > 1) {
    let hb = T.html();
    T.expect((hb.match(/data-act="man-block"/g) || []).length === nMod && (hb.match(/class="sig-block"/g) || []).length === 1, 'blocks: a chip per module and one block (' + nMod + ' modules)');
    T.click('man-block', { i: nMod - 1 }); hb = T.html();
    T.expect(new RegExp('data-act="man-block" data-i="' + (nMod - 1) + '" aria-pressed="true"').test(hb) && (hb.match(/class="sig-block"/g) || []).length === 1, 'a chip opens its block');
    ['x', -1, 1.5, 999].forEach(i => T.click('man-block', { i }));
    T.expect((T.html().match(/class="sig-block"/g) || []).length === 1, 'junk block numbers are ignored');
    T.sane('manual blocks');
  }
  // About this part, with Coach off and the manual shut, offers the test point table; its button opens the manual there.
  const manOpen = () => /aria-label="Service manual"/.test(T.html());
  T.click('man-tab', { tab: 'overview' });
  if (manOpen()) T.click('sig-manual');
  if (/id="sig-coach" checked/.test(T.html())) T.change('sig-coach', { checked: false });
  const p0 = mod.jb.rig.parts.findIndex((p, i) => p.t !== 'supply' && T.html().includes('data-s="p' + i + '"'));
  T.expect(p0 >= 0, 'a part on the board to read about');
  T.click('sig-sel', { s: 'p' + p0 }); T.click('sig-info');
  T.expect(!manOpen() && /data-act="sig-manual" data-tab="tp">Open the test point table/.test(T.html()), 'About this part, with the manual shut, offers the test point table');
  T.click('sig-manual', { tab: 'tp' });
  T.expect(manOpen() && /data-tab="tp" aria-pressed="true"/.test(T.html()) && !/data-tab="overview" aria-pressed="true"/.test(T.html()), 'Open the test point table opens that page, not the one last open');
  T.sane('manual from a part ' + p0);
}
// The sense table comes in pages too, eight rows at a time.
if (sen) {
  open(sen); T.click('man-tab', { tab: 'senses' });
  const srows = h => (h.match(/<tr data-sp="\d+">/g) || []).length, next = /data-act="man-sp" data-p="(\d+)">Next/;
  let hs = T.html(), seenS = srows(hs), guardS = 0;
  T.expect(seenS === 8 && new RegExp('Rows 1 to 8 of ' + sen.n).test(hs), 'senses: eight rows to a page (' + sen.jb.id + ', ' + sen.n + ')');
  while (next.test(T.html()) && guardS++ < 10) { T.click('man-sp', { p: Number(next.exec(T.html())[1]) }); seenS += srows(T.html()); }
  T.expect(seenS === sen.n, 'paging through shows every sense point once (' + seenS + ' of ' + sen.n + ')');
  ['x', -1, 1.5, 999].forEach(p => T.click('man-sp', { p }));
  T.expect(srows(T.html()) > 0, 'junk sense pages are ignored');
  T.sane('manual senses');
  T.click('sig-manual');
}
// The briefing comes in two pages: the job, then what is on the bench.
{
  T.hash('#jobs-' + big.s.id); T.click('sig-job', { set: big.s.id, id: big.jb.id });
  if (!/aria-label="Briefing"/.test(T.html())) T.click('sig-drawer', { d: 'brief' });
  let h = T.html();
  T.expect(/data-act="brief-tab" data-tab="job" aria-pressed="true"/.test(h) && /class="complaint"/.test(h) && !/On the bench now/.test(h), 'the briefing opens on the job');
  T.click('brief-tab', { tab: 'bench' }); h = T.html();
  T.expect(/On the bench now/.test(h) && !/class="complaint"/.test(h.split('aria-label="Briefing"')[1] || ''), 'its second page is the bench');
  T.click('brief-tab', { tab: 'nope' });
  T.expect(/data-tab="bench" aria-pressed="true"/.test(T.html()), 'a junk page is ignored');
  T.sane('briefing pages');
  T.click('sig-drawer-close'); T.click('sig-leave');
}
// Deep systems: a board picker, then the same pages, one part and eight test points at a time.
{
  const L = require('../src/levels.js');
  let jt = null;
  for (const s of SC.sets()) for (const jb of s.jobs) if (!jt && SC.isTreeJob(jb)) jt = { s, jb };
  T.hash('#jobs-' + jt.s.id); T.click('sig-job', { set: jt.s.id, id: jt.jb.id }); T.key('Escape');
  T.click('tree-manual'); let h = T.html();
  T.expect(/<select id="tree-man-b">/.test(h) && /data-act="tree-man-tab" data-tab="overview" aria-pressed="true"/.test(h) && !/Part reference/.test(h), 'the deep manual opens on How it works, with a board picker');
  T.sane('deep manual');
  T.click('tree-man-tab', { tab: 'parts' }); h = T.html();
  T.expect((h.match(/class="sig-ref"/g) || []).length === 1 && /data-act="tree-man-part"/.test(h), 'deep parts: one at a time');
  T.click('tree-man-tab', { tab: 'tp' });
  T.expect((T.html().match(/<tr data-tp="\d+">/g) || []).length <= 8, 'deep test points: at most eight rows');
  const v = L.validate(jt.jb.tree, 200000), kid = v.T.kids[0][0];
  T.change('tree-man-b', { value: String(kid) });
  T.expect(new RegExp('<option value="' + kid + '" selected>').test(T.html()), 'the picker opens another board');
  T.click('tree-man-tab', { tab: '__proto__' });
  T.expect(/data-act="tree-man-tab" data-tab="tp" aria-pressed="true"/.test(T.html()), 'junk tabs are ignored');
  T.sane('deep manual, another board');
}
T.done('manual');
