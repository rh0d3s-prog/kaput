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
const DESC = 'A troubleshooting game. Something is broken: read what you can see, test to rule causes out, and prove the fault. Nineteen shops, from cars and kitchens to clinics and grammar.';
fs.mkdirSync(at('dist/site'), { recursive: true });
fs.writeFileSync(at('dist/site/index.html'),
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<title>Kaput</title><meta name="description" content="' + DESC + '"><meta name="theme-color" content="#E3F0FF">' +
  '<meta property="og:title" content="Kaput"><meta property="og:description" content="' + DESC + '"><meta property="og:type" content="website">' +
  '<link rel="icon" href="' + ICON + '"><link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kaput">' +
  '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>' + page + '</body></html>');
fs.writeFileSync(at('dist/site/.nojekyll'), '');
// Put it on a home screen (src/ext/install.js): a manifest and two icons beside the page. The icons are drawn here,
// the K of the tab icon on a full square (safe for a round or squircle mask), so the build needs no image tool.
function iconPng(n) {
  const zlib = require('zlib'), k = n / 64, raw = Buffer.alloc(n * (n * 4 + 1));
  const segs = [[18, 14, 18, 50], [18, 33, 40, 14], [26, 27, 42, 50]].map(s => s.map(v => (32 + (v - 32) * 0.72) * k)), half = 4 * 0.72 * k;
  const dist = (x, y, s) => { const dx = s[2] - s[0], dy = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - s[0] - t * dx, y - s[1] - t * dy); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = Math.max(0, Math.min(1, half + 0.5 - Math.min(...segs.map(s => dist(x + 0.5, y + 0.5, s))))), o = y * (n * 4 + 1) + 1 + x * 4;
    raw[o] = Math.round(10 + (255 - 10) * a); raw[o + 1] = Math.round(18 + (195 - 18) * a); raw[o + 2] = Math.round(15 + (31 - 15) * a); raw[o + 3] = 255;
  }
  const table = Array.from({ length: 256 }, (_, i) => { let c = i; for (let j = 0; j < 8; j++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xFFFFFFFF; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head[8] = 8; head[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
[192, 512].forEach(n => fs.writeFileSync(at('dist/site/icon-' + n + '.png'), iconPng(n)));
fs.writeFileSync(at('dist/site/manifest.webmanifest'), JSON.stringify({ name: 'Kaput', short_name: 'Kaput', description: DESC, start_url: './', scope: './', display: 'standalone', orientation: 'any', background_color: '#E3F0FF', theme_color: '#E3F0FF',
  icons: [192, 512].map(n => ({ src: 'icon-' + n + '.png', sizes: n + 'x' + n, type: 'image/png', purpose: 'any maskable' })) }));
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
