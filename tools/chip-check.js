/* Checks the chip songs without a browser: loads src/ext/chip.js, chip-songs.js and every chip-tunes-*.js, compiles
   each song (chipCompile throws on a bar that is not 16 steps, an unknown chord or letter, a lead that does not fill
   its section) and prints a line per song: tempo, how long before it repeats, sections, the note range and the parts.
     node tools/chip-check.js            every song
     node tools/chip-check.js auto bikes only these */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = path.join(__dirname, '..', 'src', 'ext');
const files = ['chip-songs.js'].concat(fs.readdirSync(dir).filter(f => /^chip-tunes-.*\.js$/.test(f)).sort(), ['chip.js']);
const box = {};
vm.createContext(box);
files.forEach(f => vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), box, { filename: f }));
const songs = vm.runInContext('CHIP_SONGS', box), compile = vm.runInContext('chipCompile', box);
const want = process.argv.slice(2);
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const nm = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
let bad = 0;
Object.keys(songs).filter(id => !want.length || want.includes(id)).forEach(id => {
  const s = songs[id];
  try {
    const sc = compile(s), notes = [];
    sc.ev.forEach(e => { if (e.n !== undefined) notes.push(e.n); if (e.ns) notes.push(...e.ns); });
    const lo = Math.min(...notes), hi = Math.max(...notes), secs = sc.steps * 15 / s.bpm;
    const parts = [...new Set(sc.ev.map(e => e.ch))].join(',');
    const warn = [];
    if (lo < 28 || hi > 96) warn.push('notes out of E1..C7');
    if (secs < 60) warn.push('repeats in under a minute');
    console.log(id.padEnd(12), String(s.bpm).padStart(3) + ' bpm', (secs.toFixed(0) + ' s').padStart(6), (sc.steps / 16 + ' bars').padStart(9),
      (nm(lo) + '..' + nm(hi)).padEnd(10), parts, warn.length ? '  WARN ' + warn.join('; ') : '');
    if (warn.length) bad++;
  } catch (e) { console.log(id.padEnd(12), 'ERROR', e.message); bad++; }
});
process.exitCode = bad ? 1 : 0;
