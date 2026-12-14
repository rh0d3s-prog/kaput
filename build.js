/* Bundles the sources into dist/ (not tracked in git; always rebuilt):
     kaput.html        the page body that gets published
     kaput.local.html  the same page as a standalone document you can open from disk
     bundle.js         all the script in one file, used by the smoke tests
     site/index.html   the public site (GitHub Pages): the page as a whole document with a title, an icon and a description
     music/, site/music/  the music tracks from music/tracks/, beside each page (src/ext/music.js)

   Order matters. Logic first, then one closure holding the UI:
     signal.js, blocks.js, levels.js, sheet.js, synth.js, signal-content.js, src/sigpacks/*.js, src/whys.js, src/whys/*.js,
     ( ui1.js, ui2.js, ui4.js, src/ext/*.js, ui-boot.js )
   Styles: style.css, then src/ext/*.css.
   A feature is added by dropping files into src/ext/, a set of jobs into src/sigpacks/. Nothing here needs editing. */
'use strict';
const fs = require('fs'), path = require('path');
const at = f => path.join(__dirname, f);
const read = f => fs.readFileSync(at(f), 'utf8');
const list = (dir, ext) => fs.existsSync(at(dir)) ? fs.readdirSync(at(dir)).filter(f => f.endsWith(ext)).sort().map(f => dir + '/' + f) : [];

const css = ['src/style.css'].concat(list('src/ext', '.css')).map(read).join('\n');
const logic = ['src/signal.js', 'src/blocks.js', 'src/levels.js', 'src/sheet.js', 'src/starters.js', 'src/synth.js', 'src/signal-content.js'].concat(list('src/sigpacks', '.js'), ['src/run.js'], list('src/runs', '.js'), ['src/project.js'], list('src/projects', '.js'), ['src/whys.js'], list('src/whys', '.js'));
const uiFiles = ['src/ui1.js', 'src/ui2.js', 'src/ui4.js'].concat(list('src/ext', '.js'), ['src/ui-boot.js']);
const ui = "(function () {\n'use strict';\n" + uiFiles.map(read).join('\n') + '\n})();';
const js = logic.map(read).concat([ui]).join('\n');

fs.mkdirSync(at('dist'), { recursive: true });
fs.writeFileSync(at('dist/bundle.js'), js);
const page = read('src/shell.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync(at('dist/kaput.html'), page);
fs.writeFileSync(at('dist/kaput.local.html'),
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>' + page + '</body></html>');
// The public site (GitHub Pages): the same page as one whole document, with what a browser and a link preview need.
const ICON = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0A120F"/><path d="M18 14v36M18 33l22-19M26 27l16 23" fill="none" stroke="#FFC31F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const DESC = 'A troubleshooting game. Something is broken: read what you can see, test to rule causes out, and prove the fault. Eighteen shops, from cars and kitchens to clinics and grammar.';
fs.mkdirSync(at('dist/site'), { recursive: true });
fs.writeFileSync(at('dist/site/index.html'),
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<title>Kaput</title><meta name="description" content="' + DESC + '"><meta name="theme-color" content="#E3F0FF">' +
  '<meta property="og:title" content="Kaput"><meta property="og:description" content="' + DESC + '"><meta property="og:type" content="website">' +
  '<link rel="icon" href="' + ICON + '">' +
  '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>' + page + '</body></html>');
fs.writeFileSync(at('dist/site/.nojekyll'), '');
// Music (src/ext/music.js): music/tracks/<id>.mp3 is copied beside each page as music/<id>.mp3, never inlined. A copy
// already there with the same size is left alone, so a rebuild does not rewrite tens of megabytes.
const tracks = fs.existsSync(at('music/tracks')) ? fs.readdirSync(at('music/tracks')).filter(f => /^[a-z0-9-]+\.mp3$/.test(f)) : [];
['dist/music', 'dist/site/music'].forEach(dir => {
  fs.mkdirSync(at(dir), { recursive: true });
  tracks.forEach(f => {
    const src = at('music/tracks/' + f), dst = at(dir + '/' + f);
    if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) fs.copyFileSync(src, dst);
  });
  fs.readdirSync(at(dir)).forEach(f => { if (tracks.indexOf(f) < 0) fs.rmSync(at(dir + '/' + f), { force: true }); });
});
console.log('built dist/kaput.html', (page.length / 1024).toFixed(1) + ' KB from', logic.length + uiFiles.length, 'script files' + (tracks.length ? ', ' + tracks.length + ' music tracks' : ''));
