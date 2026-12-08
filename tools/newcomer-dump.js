/* Dumps the screens a first-time player meets (start, lesson 1 to its result, Today, the daily), as plain text the
   way a phone shows them, for newcomer trials (.claude/skills/newcomer-trial). Build first.
   node tools/newcomer-dump.js <checkout folder> <out.txt>
   Pass an older checkout to dump its screens beside the new ones. */
'use strict';
const path = require('path'), fs = require('fs');
const wt = process.argv[2], out = process.argv[3];
const { boot } = require(path.join(wt, 'test', 'harness.js'));
const S = require(path.join(wt, 'src', 'signal.js'));
const SC = require(path.join(wt, 'src', 'signal-content.js'));
require(path.join(wt, 'src', 'sigpacks', '0-academy.js'));

// Cut the element that starts at index i (its tag name read there), with everything inside it.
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
  if ((i = h.indexOf('<div class="legend sig-legend"')) >= 0) h = cutAt(h, i);   // below the fold on a phone
  // A phone hides the empty tray (nothing picked) unless it holds a signoff or a confirm (signal.css).
  if (/class="bench sig-bench" data-sel=""/.test(h) && (i = h.indexOf('<section class="tray">')) >= 0) {
    const rest = cutAt(h, i), tray = h.slice(i, h.length - (rest.length - i));
    if (!/sig-end|class="confirm/.test(tray)) h = rest;
  }
  if (/class="play sig-play[^"]*st-nobill/.test(h)) h = h.replace(/<span class="sig-price">[^<]*<\/span>/g, '');
  return h;
}
function text(h) {
  h = phoneOnly(h);
  h = h.replace(/<svg[\s\S]*?<\/svg>/g, m => {
    const ps = [...m.matchAll(/<g class="sig-(?:part|mod)[^"]*"[^>]*data-s="([pm]\d+)"[^>]*aria-label="([^"]*)"/g)];
    if (!ps.length) return ' ';
    const name = {}; ps.forEach(p => { name[p[1].slice(1)] = p[2].split(',')[0]; });
    const feeds = {};
    [...m.matchAll(/<path class="wire[^"]*" data-n="(\d+)" data-to="(\d+)"/g)].forEach(w => { (feeds[w[1]] = feeds[w[1]] || []).push(name[w[2]] || 'into a closed box'); });
    return '\n[BOARD on screen. Each part is a tile you can tap:\n' + ps.map(p => '  - ' + p[2] + (p[1][0] === 'p' && feeds[p[1].slice(1)] ? '  (wire to: ' + [...new Set(feeds[p[1].slice(1)])].join(', ') + ')' : '')).join('\n') + ']\n';
  });
  h = h.replace(/<(section|aside|div)[^>]*\bhidden\b[^>]*>[\s\S]*?<\/\1>/g, '');
  h = h.replace(/<button[^>]*>([\s\S]*?)<\/button>/g, (m, t) => ' [' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '] ');
  h = h.replace(/<label[^>]*class="coach[^"]*"[^>]*>([\s\S]*?)<\/label>/g, (m, t) => ' [toggle: ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() + '] ');
  h = h.replace(/<h[1-3][^>]*>/g, '\n## ').replace(/<\/(p|h[1-3]|section|li|div|aside|tr)>/g, '\n');
  h = h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return h.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}
const parts = [];
function shot(T, title) { parts.push('==================== SCREEN: ' + title + ' ====================\n' + text(T.html())); }

const T = boot({ starter: true });
shot(T, 'First visit');
T.click('start-learn');
shot(T, 'After pressing the first choice');
T.click('sig-drawer-close');
shot(T, 'Briefing closed');
T.click('sig-sel', { s: 'p6' });
shot(T, 'After tapping Right lamp');
T.click('sig-sel', { s: 'p3' });
shot(T, 'After tapping Left cord');
T.click('sig-meter');
shot(T, 'After pressing Meter on Left cord');
T.click('sig-fix');
shot(T, 'After pressing Fix this part');
T.click('sig-mode', { mode: 0 }); T.click('sig-fix-yes');
shot(T, 'After confirming the fix');
T.click('go', { to: 'home' });
shot(T, 'Today, after lesson 1');
T.click('sig-daily');
shot(T, 'Today\'s job, opened');
T.click('sig-drawer-close');
shot(T, 'Today\'s job, briefing closed');
fs.writeFileSync(out, parts.join('\n\n') + '\n');
console.log('wrote', out, parts.length, 'screens');
