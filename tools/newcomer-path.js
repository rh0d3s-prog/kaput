/* Dumps Academy lessons 1 to 3 played by a newcomer who follows the guide (each lit tile and button, the manual check,
   the fix, the question, the result), then Today, as text the way a phone shows them, for newcomer trials of the guide
   (.claude/skills/newcomer-trial). What the guide lights is marked LIT UP. Build first.
   node tools/newcomer-path.js <checkout folder> <out.txt>
   Pass an older checkout to dump its screens beside the new ones. */
'use strict';
const path = require('path'), fs = require('fs');
const wt = process.argv[2], out = process.argv[3];
const { boot } = require(path.join(wt, 'test', 'harness.js'));
const S = require(path.join(wt, 'src', 'signal.js'));
const SC = require(path.join(wt, 'src', 'signal-content.js'));
require(path.join(wt, 'src', 'sigpacks', '0-academy.js'));
const LESSONS = SC.sets().find(s => s.id === 'academy').jobs;

function cutAt(h, i) {
  const tag = /^<([a-z]+)/.exec(h.slice(i))[1], re = new RegExp('<' + tag + '\\b|</' + tag + '>', 'g');
  re.lastIndex = i; let d = 0, m;
  while ((m = re.exec(h))) { d += m[0][1] === '/' ? -1 : 1; if (!d) return h.slice(0, i) + h.slice(m.index + m[0].length); }
  return h.slice(0, i);
}
function phoneOnly(h) {
  let i;
  while ((i = h.indexOf('<div class="fit-sheet-back" hidden')) >= 0) h = cutAt(h, i);
  if (!/class="play sig-play[^"]*log-open/.test(h)) while ((i = h.indexOf('<section class="log sig-log"')) >= 0) h = cutAt(h, i);
  if (/<nav class="tabs live"/.test(h)) h = cutAt(h, h.indexOf('<nav class="tabs live"'));
  if ((i = h.indexOf('<div class="legend sig-legend"')) >= 0) h = cutAt(h, i);
  if (/class="bench sig-bench" data-sel=""/.test(h) && (i = h.indexOf('<section class="tray">')) >= 0) {
    const rest = cutAt(h, i), tray = h.slice(i, h.length - (rest.length - i));
    if (!/sig-end|class="confirm|acad-guide/.test(tray)) h = rest;
  }
  if (/class="play sig-play[^"]*st-nobill/.test(h)) h = h.replace(/<span class="sig-price">[^<]*<\/span>/g, '');
  // what the guide lights up
  h = h.replace(/data-tour="1"[^>]*>/g, m => m + '(LIT UP, PULSING) ');
  h = h.replace(/<tr ([^>]*)class="acad-row">/g, '<tr $1>(LIT ROW) ');
  return h;
}
function text(h) {
  h = phoneOnly(h);
  h = h.replace(/<svg[\s\S]*?<\/svg>/g, m => {
    const ps = [...m.matchAll(/<g class="(sig-(?:part|mod)[^"]*)"[^>]*data-s="([pm]\d+)"[^>]*aria-label="([^"]*)"/g)];
    if (!ps.length) return ' ';
    const name = {}; ps.forEach(p => { name[p[2].slice(1)] = p[3].split(',')[0]; });
    const feeds = {};
    [...m.matchAll(/<path class="wire[^"]*" data-n="(\d+)" data-to="(\d+)"/g)].forEach(w => { (feeds[w[1]] = feeds[w[1]] || []).push(name[w[2]] || 'into a closed box'); });
    return '\n[BOARD on screen. Each part is a tile you can tap:\n' + ps.map(p => '  - ' + p[3] + (/acad-target/.test(p[1]) ? '  (THIS TILE IS LIT UP, PULSING)' : '') + (p[2][0] === 'p' && feeds[p[2].slice(1)] ? '  (wire to: ' + [...new Set(feeds[p[2].slice(1)])].join(', ') + ')' : '')).join('\n') + ']\n';
  });
  h = h.replace(/<(section|aside|div)[^>]*\bhidden\b[^>]*>[\s\S]*?<\/\1>/g, '');
  h = h.replace(/<button[^>]*>([\s\S]*?)<\/button>/g, (m, t) => ' [' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '] ');
  h = h.replace(/<label[^>]*class="coach[^"]*"[^>]*>([\s\S]*?)<\/label>/g, (m, t) => ' [toggle: ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '] ');
  h = h.replace(/<h[1-3][^>]*>/g, '\n## ').replace(/<\/(p|h[1-3]|section|li|div|aside|tr)>/g, '\n');
  h = h.replace(/<\/t[dh]>/g, ' | ');
  h = h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return h.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}
const parts = [];
let n = 0;
function shot(T, title) { parts.push('==================== SCREEN ' + (++n) + ': ' + title + ' ====================\n' + text(T.html())); }
const guide = T => (/<div class="acad-guide[^"]*"[\s\S]*?<p class="acad-guide-text">([\s\S]*?)<\/p><\/div>/.exec(T.html()) || [])[1];
const target = T => (/<g class="[^"]*acad-target[^"]*" data-act="sig-sel" data-s="([pm]\d+)"/.exec(T.html()) || [])[1];
const pointed = T => (/data-act="([a-z-]+)"(?: data-[a-z]+="[^"]*")* data-tour="1"/.exec(T.html()) || [])[1];
const pname = (L, s) => { const i = Number(s.slice(1)); return s[0] === 'p' ? L.rig.parts[i].n : L.rig.modules[i].name; };

const T = boot({ starter: true, explain: 'manual' });
shot(T, 'First visit');
T.click('start-learn');
for (let li = 0; li < 3; li++) {
  const L = LESSONS[li], v = S.validate(L.rig, 400000), cu = S.culprit(v.C);
  shot(T, 'Lesson ' + (li + 1) + ' opens');
  T.click('sig-drawer-close');
  shot(T, 'Lesson ' + (li + 1) + ': pressed Start the job');
  for (let k = 0; k < 10 && guide(T) && !/When you are sure/.test(guide(T)); k++) {
    const t = target(T), a = pointed(T);
    if (t) { T.click('sig-sel', { s: t }); shot(T, 'Tapped ' + pname(L, t) + ' (the lit tile)'); continue; }
    if (a) {
      T.click(a);
      shot(T, 'Pressed the lit button (' + a.replace('sig-', '') + ')');
      if (a === 'sig-manual') { T.click('sig-drawer-close'); shot(T, 'Closed the manual'); }
      continue;
    }
    break;
  }
  // The player now finds the part: tests it if not yet, then fixes it.
  const cp = 'p' + cu.p;
  if (!new RegExp('data-sel="' + cp + '"').test(T.html())) { T.click('sig-sel', { s: cp }); shot(T, 'Tapped ' + L.rig.parts[cu.p].n); }
  if (!T.html().includes('Meter:') && T.has && T.has('sig-meter')) {
    T.click('sig-meter'); shot(T, 'Pressed Meter on ' + L.rig.parts[cu.p].n);
    if (pointed(T) === 'sig-manual') { T.click('sig-manual'); shot(T, 'Pressed the lit button (manual)'); T.click('sig-drawer-close'); shot(T, 'Closed the manual'); }
  }
  T.click('sig-fix');
  shot(T, 'Pressed Fix this part');
  if (T.html().includes('data-act="sig-mode"') && !T.html().includes('sig-fix-yes')) T.click('sig-mode', { mode: cu.mode });
  T.click('sig-fix-yes');
  shot(T, 'Confirmed the fix');
  if (T.html().includes('data-act="fr-ex"')) {
    T.explain(true);
    shot(T, 'Answered the question');
  }
  if (li < 2) T.click('acad-next');
}
T.click('go', { to: 'home' });
shot(T, 'Today, after three lessons');
fs.writeFileSync(out, parts.join('\n\n') + '\n');
console.log('wrote', out, parts.length, 'screens');
