/* Shop templates (src/starters.js): each reads with src/sheet.js as a healthy board with no story and no fault, in its
   own shop's look, and offers real choices to break: at least three parts with a fair fault of par 2 or more. The AI
   prompt names only shops the reader knows. No build needed. */
'use strict';
const KS = require('../src/signal.js'), K = require('../src/sheet.js'), ST = require('../src/starters.js');
let checks = 0, fails = 0;
function ok(c, msg) { checks++; if (!c) { fails++; console.log('  FAIL: ' + msg); } }

ok(ST.ids().length >= 19, 'a template for every shop (' + ST.ids().length + ')');
ok(ST.get('__proto__') === null && ST.get('constructor') === null && ST.get(7) === null, 'only real ids give a template');
for (const id of ST.ids()) {
  const s = ST.get(id), P = K.parse(s.text);
  ok(P.ok, id + ' reads: ' + JSON.stringify(P.errors));
  if (!P.ok) continue;
  const d = P.doc;
  ok(!d.fault && !d.story && d.title && d.system && d.shop, id + ' has a title, a shop and how it works, and no story or fault yet');
  d.inspection = true;
  const B = K.build(d);
  ok(B.ok && B.kind === 'rig', id + ' builds as one board: ' + JSON.stringify(B.errors));
  if (!B.ok) continue;
  ok(B.skin === K.SHOPS[d.shop.toLowerCase()], id + ' wears its shop\'s look');
  const rig = KS.sanitize2(B.rig);
  ok(!!rig, id + ' is a board the engine takes');
  if (!rig) continue;
  rig.skin = B.skin;
  const parts = new Set();
  rig.parts.forEach((p, i) => KS.modesFor(p.t, rig, (p.i || []).length).forEach(m => {
    const r = JSON.parse(JSON.stringify(rig)); r.fault = [i, m];
    try { const v = KS.validate(r, 200000); if (v && v.ok && v.par >= 2) parts.add(p.n); } catch (e) { /* not fair */ }
  }));
  ok(parts.size >= 3, id + ' has at least three parts worth breaking (' + parts.size + ')');
}
// The prompt's shop list: every name reads.
ok(K.SHOP_NAMES.length >= 19 && K.SHOP_NAMES.every(n => Object.prototype.hasOwnProperty.call(K.SHOPS, n.toLowerCase())), 'every shop the format offers is one the reader knows');
ok(K.PROMPT.indexOf('A Kaput scenario is a broken') < 0 && /starts with the line\nKAPUT SCENARIO/.test(K.PROMPT), 'the prompt says where the answer starts, and leaves out the sentence readers copied');
// A machine fed from a unit by the unit's own name: its single out is meant (blind AI answers write this).
const byUnit = K.read(K.EXAMPLE.replace('Tap        = output, fed by Flow', 'Tap        = output, fed by Pump unit'));
ok(byUnit.ok && byUnit.kind === 'tree', 'a part fed by a unit with one out reads as fed by that out');
const two = K.read(K.EXAMPLE.replace('  out: Flow', '  Pump lamp   = light, fed by Pump motor\n  out: Flow, Pump lamp').replace('Tap        = output, fed by Flow', 'Tap        = output, fed by Pump unit'));
ok(!two.ok && two.errors.some(e => /fed by the unit Pump unit\. Name what leaves it instead.*Flow, Pump lamp/.test(e.msg)), 'with two outs, the error names them');
console.log('starters: ' + ST.ids().length + ' templates; ' + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed'));
if (fails) process.exitCode = 1;
