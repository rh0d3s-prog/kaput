/* Part pictures by kind of system (src/ext/signal-icons.js): every skin draws every part type as something, with no
   empty tile; only the schematic skins use circuit symbols; outputs keep their lamp circle with the skin's own
   picture; a switch shows on and off; and a written job of each skin draws its board that way. Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

const T = boot({ ext: 'window.__ic = { part: sigPartIcon, load: sigLoadIcon, glyph: sigGlyph, fam: sigIconFamily };' });
const IC = T.sandbox.__ic;
const SKINS = Object.keys(S.SKIN_WORDS).filter(s => s !== 'text');
const TYPES = S.TYPES2;
const SCHEM = ['electric', 'car', 'aircraft', 'phone', 'hvac'];
const balanced = h => (h.match(/<(path|rect|circle|text|g)\b/g) || []).length > 0 && (h.match(/<text\b/g) || []).length === (h.match(/<\/text>/g) || []).length;

T.expect(SKINS.length >= 12, 'every skin is checked (' + SKINS.join(', ') + ')');
for (const sk of SKINS) {
  const fam = IC.fam(sk);
  T.expect(SCHEM.indexOf(sk) >= 0 ? fam === 'schematic' : fam !== 'schematic', sk + ': draws as ' + fam);
  for (const t of TYPES) {
    const h = t === 'load' ? IC.load(sk) : IC.part(t, 1, 4, sk);
    T.expect(typeof h === 'string' && h.length > 20 && balanced(h), sk + '/' + t + ': has a picture');
    T.expect(!/undefined|NaN/.test(h), sk + '/' + t + ': no undefined in its picture');
    if (fam !== 'schematic' && t !== 'meter') {
      T.expect(!/>(REG|AND|OR|NOT)</.test(h), sk + '/' + t + ': no circuit label');
      if (t !== 'load') T.expect(h !== IC.glyph(t, 1, 4), sk + '/' + t + ': not the circuit symbol');
    }
  }
  // A switch says whether it is on.
  T.expect(/>on</.test(IC.part('switch', 1, 0, sk)) && />off</.test(IC.part('switch', 0, 0, sk)), sk + ': a switch shows on and off');
  // The output keeps the lamp circle's picture slot, and only lamps have the lamp X.
  const x = IC.load(sk).includes('M-8 -8 L8 8 M8 -8 L-8 8');
  T.expect(['electric', 'car', 'aircraft', 'phone'].indexOf(sk) >= 0 ? x : !x, sk + ': its outputs ' + (x ? 'are lamps' : 'have their own picture'));
}
// The gaps the schematic had: a limit and a sensor were blank tiles.
T.expect(IC.part('limit', 0, 0, 'electric').length > 20 && IC.part('sensor', 0, 0, 'car').length > 20, 'schematic limits and sensors are drawn');

// A written job of each skin: its board uses its own pictures.
const seen = {};
for (const s of SC.sets()) for (const jb of s.jobs) {
  if (!jb.rig || SC.isTreeJob(jb) || seen[jb.rig.skin] || jb.rig.skin === 'text') continue;
  seen[jb.rig.skin] = 1;
  const U = boot({});
  U.click('sig-job', { set: s.id, id: jb.id });
  const h = U.html(), sk = jb.rig.skin;
  U.expect(/class="sig-lamp k\d" r="21"\/>/.test(h), sk + ' (' + jb.id + '): outputs keep their lamp circle');
  if (IC.fam(sk) !== 'schematic') U.expect(!/class="gt (sig-gt|gate)"/.test(h), sk + ' (' + jb.id + '): no circuit labels on the bench');
  U.sane('board ' + sk);
}
T.expect(Object.keys(seen).length >= 12, 'a written job of every skin was drawn (' + Object.keys(seen).join(', ') + ')');
T.done('icons');
