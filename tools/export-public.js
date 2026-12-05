/* export-public: copies what the public repository holds into a folder, from the files git tracks at HEAD.
     node tools/export-public.js <target folder>
   The public repository is the game only: the source, the tests, the tools, the build script, the license, the
   deploy workflow, the music tracks the build copies beside the page (music/tracks/*.mp3, not the prompts they were
   made from) and a README written for the public (public/README.md). Design notes, handoffs, process notes and
   the skills stay in the private repository.
   The target is emptied first, except its .git folder, so the public history is kept and a deleted file goes away.
   It refuses to finish if a copied text file holds a local path, a private mail address or a token. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const root = path.join(__dirname, '..'), target = process.argv[2] ? path.resolve(process.argv[2]) : '';
if (!target) { console.error('usage: node tools/export-public.js <target folder>'); process.exit(2); }
if (target === root || root.startsWith(target + path.sep)) { console.error('The target must not be the repository itself.'); process.exit(2); }

const KEEP = [/^src\//, /^test\//, /^tools\//, /^build\.js$/, /^LICENSE$/, /^\.gitignore$/, /^\.gitattributes$/, /^\.github\//, /^music\/tracks\/[a-z0-9-]+\.mp3$/];
const RENAME = { 'public/README.md': 'README.md' };
const BAD = [[/[A-Za-z]:[\\/]+Users[\\/]/, 'a local path'], [/@(gmail|outlook|hotmail|yahoo|icloud|proton)\./i, 'a private mail address'],
  [/\bgh[opsu]_[A-Za-z0-9]{20,}/, 'a token'], [/claude\.ai\/artifact\//, 'the private page address']];

const files = cp.execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
fs.mkdirSync(target, { recursive: true });
fs.readdirSync(target).forEach(n => { if (n !== '.git') fs.rmSync(path.join(target, n), { recursive: true, force: true }); });

let n = 0;
const flagged = [];
files.forEach(f => {
  const to = Object.prototype.hasOwnProperty.call(RENAME, f) ? RENAME[f] : KEEP.some(r => r.test(f)) ? f : null;
  if (!to) return;
  const buf = fs.readFileSync(path.join(root, f));
  if (buf.indexOf(0) < 0) { const text = buf.toString('utf8'); BAD.forEach(([re, what]) => { if (re.test(text)) flagged.push(f + ': ' + what); }); }
  fs.mkdirSync(path.dirname(path.join(target, to)), { recursive: true });
  fs.writeFileSync(path.join(target, to), buf);
  n++;
});
if (flagged.length) { console.error('Not fit to publish:\n  ' + flagged.join('\n  ')); process.exit(1); }
console.log('exported ' + n + ' files to ' + target);
