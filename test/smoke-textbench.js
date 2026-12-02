/* The text bench (sigTextBoard in src/ext/signal-board.js): a rig on the text skin is drawn as its sentence. Every
   written grammar job is played through its par line on the bench: the word groups are in reading order and
   selectable, readings show on the word they were taken at, the readers show what they notice, the culprit is marked
   only after the solve, and no board SVG is drawn. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

const T = boot();
const set = SC.sets().find(s => s.id === 'grammar');
T.expect(set && set.jobs.length >= 1 && set.shop === 'grammar', 'the grammar set is registered in the Grammar shop');
function sel(U) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(U.html()); return m ? m[1] : null; }
function pick(U, s) { if (sel(U) !== s) U.click('sig-sel', { s }); }
let played = 0;
for (const jb of set.jobs) {
  const rig = jb.rig, v = S.validate(rig, 200000);
  T.expect(v.ok, jb.id + ': validates');
  T.hash('#jobs-grammar'); T.click('sig-job', { set: 'grammar', id: jb.id }); T.key('Escape');
  let h = T.html();
  T.expect(h.includes('class="sig-text-board"') && !/<svg class="board sig-board"/.test(h), jb.id + ': drawn as a sentence, not a board');
  const words = rig.parts.map((p, i) => ({ p, i })).filter(x => x.p.t !== 'supply' && x.p.t !== 'load' && x.p.t !== 'meter')
    .sort((a, b) => a.p.x - b.p.x || a.p.y - b.p.y);
  const order = [...h.matchAll(/class="sig-word [^"]*" data-act="sig-sel" data-s="p(\d+)"/g)].map(m => Number(m[1]));
  T.expect(JSON.stringify(order) === JSON.stringify(words.map(x => x.i)), jb.id + ': word groups in reading order (' + order.join(',') + ')');
  T.expect(rig.parts.every((p, i) => p.t !== 'load' || h.includes('class="sig-reader') && h.includes('data-s="p' + i + '"')), jb.id + ': every reader is shown and selectable');
  T.expect(!/sig-culprit/.test(h), jb.id + ': nothing marks the fault before the solve');
  T.sane('text bench ' + jb.id);
  v.line.forEach(a => {
    pick(T, 'p' + a.p);
    T.click('sig-' + a.k);
  });
  h = T.html();
  const lastRead = v.line.filter(a => a.k === 'meter' || a.k === 'scope').pop();
  if (lastRead) T.expect(new RegExp('data-s="p' + lastRead.p + '"[^>]*>[\\s\\S]*?<span class="sig-wchip">').test(h), jb.id + ': a reading shows on the word it was taken at');
  const c = S.culprit(v.C);
  pick(T, 'p' + c.p); T.click('sig-fix'); T.click('sig-mode', { mode: S.MODES.indexOf(c.mode) >= 0 ? S.MODES.indexOf(c.mode) : c.mode }); T.click('sig-fix-yes');
  if (T.asking()) T.explain(true);
  h = T.html();
  T.expect(/class="stamp proven/.test(h) && /class="sig-word[^"]*sig-culprit fixed/.test(h) && !/class="sig-word[^"]*" data-act="sig-sel"/.test(h), jb.id + ': proven at par; after, the word is marked and nothing is selectable');
  T.sane('text bench result ' + jb.id);
  T.click('sig-leave');
  played++;
}
T.expect(played === set.jobs.length, 'every grammar job played on the text bench (' + played + ')');
// A text rig with modules falls back to the board.
const V = boot({ ext: 'window.__isText = sigIsText;' });
T.expect(V.sandbox.__isText({ skin: 'text', modules: [] }) && !V.sandbox.__isText({ skin: 'text', modules: [{}] }) && !V.sandbox.__isText({ skin: 'electric' }), 'only a text rig without modules is drawn as a sentence');
T.done('text bench');
