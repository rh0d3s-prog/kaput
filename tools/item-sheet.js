/* How many parts of each set are drawn as items, and a contact sheet of every part with its picture, plain name and
   instrument, for looking at by eye: node tools/item-sheet.js [dist/items.html]. Build first. Review the sheet whenever
   item rules, part names or a shop's words change (src/ext/signal-items.js, src/ext/signal-tools.js). */
const path = require('path'), fs = require('fs');
const w = path.join(__dirname, '..'), out = process.argv[2];
const H = require(path.join(w, 'test/harness.js'));
const SC = require(path.join(w, 'src/signal-content.js'));
const dir = path.join(w, 'src/sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const T = H.boot({ ext: 'window.__x = { item: sigItemFor, part: sigPartIcon, load: sigLoadIcon, tw: sigTypeWords, tf: sigToolFor, pics: SIG_ITEM_PICS, rules: SIG_ITEM_RULES };' });
const X = T.sandbox.__x;
let html = '<!doctype html><meta charset="utf-8"><style>body{background:#0f1512;color:#dfe9e2;font:12px system-ui;margin:12px}h2{margin:14px 0 6px;font-size:14px}.g{display:flex;flex-wrap:wrap;gap:4px}.c{width:92px;text-align:center;border:1px solid #2a3a31;border-radius:6px;padding:2px}.c.no{border-color:#7a3b3b}svg{width:56px;height:56px}.gl{fill:none;stroke:#dfe9e2;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.gl.thin{stroke-width:1.4}.gl-dot{fill:#dfe9e2}.sig-lamp{fill:#2b3d33;stroke:#dfe9e2;stroke-width:1.5}.sig-lamp-x{fill:none;stroke:#dfe9e2;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.gt{fill:#dfe9e2;font:700 9px system-ui;text-anchor:middle}.gt.gate{font-size:15px}.n{font-size:10px;line-height:1.15}.t{font-size:9px;opacity:.6}</style>';
const used = {};
for (const set of SC.sets()) {
  const seen = {}; let n = 0, hit = 0, cells = '';
  for (const j of set.jobs) {
    const boards = j.tree ? j.tree.boards : [j.rig], sk = j.skin || j.rig.skin || 'electric';
    if (sk === 'text') continue;
    for (const b of boards) for (const p of b.parts) {
      if (['box', 'port', 'in', 'meter'].includes(p.t)) continue;
      const k = p.n + '|' + p.t; if (seen[k]) continue; seen[k] = 1; n++;
      const it = X.item(sk, p); if (it && it.ic) { hit++; used[it.ic] = 1; }
      const svg = p.t === 'load' ? '<circle class="sig-lamp" r="21"/>' + X.load(sk, p) : X.part(p.t, 1, 4, sk, p);
      cells += '<div class="c' + (it && it.ic ? '' : ' no') + '"><svg viewBox="-28 -28 56 56">' + svg + '</svg><div class="n">' + p.n + '</div><div class="t">' + X.tw(sk, p.t, p)[0] + (p.t === 'load' ? '' : ' · ' + X.tf(sk, 'meter', p)) + '</div></div>';
    }
  }
  if (!n) continue;
  console.log(set.id.padEnd(11), String(hit).padStart(3) + '/' + String(n).padEnd(4), Math.round(100 * hit / n) + '%');
  html += '<h2 id="' + set.id + '">' + set.id + ' ' + hit + '/' + n + '</h2><div class="g">' + cells + '</div>';
}
console.log('unused pictures:', Object.keys(X.pics).filter(k => !used[k]).join(', ') || 'none');
if (out) fs.writeFileSync(out, html);
