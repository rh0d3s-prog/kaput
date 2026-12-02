/* Source text must be clean UTF-8: no byte-order mark, no replacement characters, and none of the garbled pairs
   that appear when UTF-8 text is saved through another encoding (a middle dot that turns into two characters, a
   curly quote that turns into three). The pattern is built from character codes in test/harness.js, so neither
   file contains the characters it is looking for. */
'use strict';
const fs = require('fs'), path = require('path');
const { GARBLED } = require('./harness.js');
const root = path.join(__dirname, '..');
const REPLACEMENT = String.fromCharCode(0xFFFD), BOM = 0xFEFF;
let checks = 0, fails = 0;
function expect(cond, msg) { checks++; if (!cond) { fails++; console.log('  FAIL: ' + msg); } }
function walk(dir, out) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, out);
    else if (/\.(js|css|html|json|md)$/.test(f.name)) out.push(p);
  }
  return out;
}
const files = ['src', 'tools', 'test', 'docs'].reduce((all, d) => (fs.existsSync(path.join(root, d)) ? walk(path.join(root, d), all) : all), [])
  .concat(['README.md', 'ROADMAP.md', 'build.js', path.join('dist', 'kaput.html')].map(f => path.join(root, f)).filter(p => fs.existsSync(p)));
const decoder = new TextDecoder('utf-8', { fatal: true });

for (const p of files) {
  const rel = path.relative(root, p).replace(/\\/g, '/');
  let text = null;
  try { text = decoder.decode(fs.readFileSync(p)); } catch (e) { /* not UTF-8 */ }
  expect(text !== null, rel + ': is valid UTF-8');
  if (text === null) continue;
  expect(text.charCodeAt(0) !== BOM, rel + ': has no byte-order mark');
  expect(text.indexOf(REPLACEMENT) < 0, rel + ': has no replacement characters');
  const m = GARBLED.exec(text);
  expect(!m, rel + ': has no garbled characters' + (m ? ' -> ' + JSON.stringify(m[0]) : ''));
}
expect(files.length > 60, 'the scan found the source files (' + files.length + ')');
console.log('text: ' + files.length + ' files, ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
process.exit(fails ? 1 : 0);
