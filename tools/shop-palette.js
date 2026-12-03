/* Rebuild the shop colour lines of src/ext/svc-themes.css from hue families: node tools/shop-palette.js
   One hue per shop from its category's family, every hue at the same lightness and strength, the second colour the
   same hue greyed down (the rules are in the header of svc-themes.css). A new shop: add [id, hue, saturation scale]
   to SHOPS, add an empty line .th-<id> { --th-l: ; } to the stylesheet, and run this. */
const fs = require('fs'), path = require('path'), f = process.argv[2] || path.join(__dirname, '..', 'src', 'ext', 'svc-themes.css');
function hex(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0').toUpperCase()).join('');
}
// [shop, hue, saturation scale]. Families: vehicles warm reds, home blues (the garden green), food ambers, tech
// violets, science teal, office olives, mixed a neutral khaki.
const SHOPS = [['auto', 14, 1], ['plumbing', 205, 1], ['electrical', 226, 1], ['cooking', 36, 1], ['hvac', 188, 1], ['appliance', 212, .45], ['baking', 50, .9],
  ['computers', 262, 1], ['clinical', 172, 1], ['money', 78, .9], ['grammar', 98, .8], ['garden', 128, .9], ['engines', 30, .85], ['bikes', 344, .9],
  ['motorcycles', 358, 1], ['electronics', 286, .9], ['logic', 244, 1], ['aviation', 326, .8], ['field', 42, .35]];
const lines = SHOPS.map(([id, h, k]) => '.th-' + id + ' { --th-l: ' + hex(h, 54 * k, 36) + '; --th-d: ' + hex(h, 52 * k, 62) + '; --th2-l: ' + hex(h, 14 * k, 32) + '; --th2-d: ' + hex(h, 12 * k, 80) + '; }');
let s = fs.readFileSync(f, 'utf8');
const all = new Set(); lines.forEach(l => (l.match(/#[0-9A-F]{6}/g) || []).forEach(c => all.add(c)));
if (all.size !== SHOPS.length * 4) throw new Error('colours repeat: ' + all.size);
for (const [id] of SHOPS) { const re = new RegExp('^\\.th-' + id + ' \\{ --th-l:[^\\n]*$', 'm'); if (!re.test(s)) throw new Error('no line for ' + id); s = s.replace(re, lines.find(l => l.startsWith('.th-' + id + ' '))); }
fs.writeFileSync(f, s);
console.log(lines.join('\n'));
