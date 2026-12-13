/* Item pictures and plain names (src/ext/signal-items.js): a part looks like and is called the thing it is. Every
   rule names a picture that exists and matches some authored part; each shop has a fair share of its parts drawn as
   items; a lead named after what it feeds stays a lead; outside the Logic shop no gate is labelled AND, NAND or XOR,
   on the board or in its name; instruments fit the item (nobody tastes a resting time or raw flour). Build first. */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js');
const { boot } = require('./harness.js');
for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);

const T = boot({ ext: 'window.__x = { item: sigItemFor, icon: sigItemIcon, part: sigPartIcon, load: sigLoadIcon, tw: sigTypeWords, tf: sigToolFor, pics: SIG_ITEM_PICS, rules: SIG_ITEM_RULES, shopParts: SHP_PARTS, tools: SIG_ITEM_TOOLS, formal: sigFormal, name: sigItemName };' });
const X = T.sandbox.__x;
const balanced = h => (h.match(/<(path|rect|circle)\b/g) || []).length > 0 && !/undefined|NaN/.test(h);

// The pictures and the rules are sound.
const keys = Object.keys(X.pics);
T.expect(keys.length >= 100, 'a library of item pictures (' + keys.length + ')');
T.expect(keys.every(k => balanced(X.pics[k]) && X.pics[k].length < 900), 'every picture is drawn, and small');
T.expect(X.rules.every(r => r.length === 5 && Object.prototype.toString.call(r[0]) === '[object RegExp]'), 'every rule is a pattern, a picture, a name, skins and types');
T.expect(X.rules.every(r => r[1] === '' || Object.prototype.hasOwnProperty.call(X.pics, r[1])), 'every rule names a picture that exists');
T.expect(X.rules.every(r => /\$\/?$/.test(r[0].source) || /\$/.test(r[0].source)), 'every rule is anchored at the end of the name, so the head noun decides');
T.expect(X.rules.every(r => typeof r[2] === 'string' && r[2].length <= 22 && (r[3] === null || Array.isArray(r[3])) && (r[4] === null || Array.isArray(r[4]))), 'names are short; skins and types are lists or null');
T.expect(X.name({ n: 'Breaker 12' }) === 'breaker' && X.name({ n: 'Probe A' }) === 'probe' && X.name('Headlight L') === 'headlight' && X.name({ n: 'Fan motor' }) === 'fan motor', 'a trailing index is not part of the name');

// Every authored part, by set.
const used = new Set(), share = {};
let wireNamedWrong = [], tasteWrong = [];
for (const set of SC.sets()) {
  let n = 0, hit = 0;
  const seen = {};
  for (const j of set.jobs) {
    const boards = j.tree ? j.tree.boards : [j.rig], sk = j.skin || j.rig.skin || 'electric';
    if (sk === 'text') continue;
    for (const b of boards) for (const p of b.parts) {
      if (['box', 'port', 'in', 'meter'].indexOf(p.t) >= 0) continue;
      const k = p.n + '|' + p.t;
      if (seen[k]) continue;
      seen[k] = 1; n++;
      for (let i = 0; i < X.rules.length; i++) {
        const r = X.rules[i];
        if ((r[3] && r[3].indexOf(sk) < 0) || (r[4] && r[4].indexOf(p.t) < 0) || !r[0].test(X.name(p))) continue;
        used.add(i); break;
      }
      const it = X.item(sk, p);
      if (it && it.ic) hit++;
      const pic = p.t === 'load' ? X.load(sk, p) : X.part(p.t, 1, 4, sk, p);
      if (!balanced(pic) && !/<text/.test(pic)) T.expect(false, set.id + ' ' + p.n + ': has a picture');
      // A lead named after what it feeds is a wire, by picture and by name.
      if (p.t === 'wire' && /\b(lead|cable|harness|loom|feed)$/i.test(p.n) && ['electric', 'car', 'aircraft', 'hvac'].indexOf(sk) >= 0) {
        const nm = X.tw(sk, 'wire', p)[0];
        if ((it && it.ic) || /^(Motor|Battery|Heating element|Solenoid valve|Pump|Fan)$/.test(nm)) wireNamedWrong.push(set.id + ':' + p.n + '=' + nm);
      }
      if (sk === 'kitchen' && p.t !== 'load' && X.tf(sk, 'meter', p) === 'taste' && /\b(rest|time|hold|thaw|reheat|flour|eggs|yolks|beef chuck|steaks|cornstarch|slice|cut|rinse|pat dry|rack|tray|pan space)$/i.test(p.n)) tasteWrong.push(set.id + ':' + p.n);
    }
  }
  if (n) share[set.id] = hit / n;
}
// Walk-ins, shop dailies and checkups name their parts from SHP_PARTS: a rule may serve those alone.
const shopNames = [].concat(...Object.values(X.shopParts).map(L => [].concat(...Object.values(L)))).map(n => n.toLowerCase());
const dead = X.rules.map((r, i) => (used.has(i) || shopNames.some(n => r[0].test(n)) ? '' : String(r[0]))).filter(Boolean);
T.expect(dead.length === 0, 'every rule matches some part (' + dead.slice(0, 6).join(' ') + ')');
T.expect(wireNamedWrong.length === 0, 'a lead named after what it feeds stays a lead (' + wireNamedWrong.slice(0, 6).join(', ') + ')');
T.expect(tasteWrong.length === 0, 'nobody tastes a resting time, raw flour or a rack (' + tasteWrong.slice(0, 8).join(', ') + ')');
const low = Object.keys(share).filter(id => share[id] < 0.33);
T.expect(low.length === 0, 'at least a third of every set\'s parts are drawn as items (' + low.map(id => id + ' ' + Math.round(share[id] * 100) + '%').join(', ') + ')');
T.expect(['cooking', 'kitchen', 'baking', 'pc'].every(id => share[id] >= 0.75), 'the kitchens and the PC are mostly items');

// The item decides the picture and the name.
const P = (n, t, i) => ({ n, t, i: i || [] });
T.expect(X.item('electric', P('Battery', 'supply')).ic === 'battery' && X.item('car', P('Battery cable', 'wire')).ic === '' && X.tw('car', 'wire', P('Battery cable', 'wire'))[0] === 'Wire', 'a battery is a battery; its cable is a wire');
T.expect(X.item('electric', P('Breaker 12', 'fuse')).ic === 'breaker' && X.tw('electric', 'fuse', P('Breaker 12', 'fuse'))[0] === 'Breaker', 'a breaker is not called a fuse');
T.expect(X.tw('electric', 'wire', P('Outlet 3', 'wire'))[0] === 'Outlet' && X.tw('electric', 'wire', P('Memory', 'wire'))[0] === 'Memory' && X.tw('electric', 'buffer', P('CPU', 'buffer'))[0] === 'Processor', 'an outlet, memory and a processor are called what they are');
T.expect(X.tw('aircraft', 'supply', P('Alternator', 'supply'))[0] === 'Alternator' && X.tw('phone', 'supply', P('Battery', 'supply'))[0] === 'Battery', 'an alternator is not a battery, a phone battery is not a charger');
T.expect(X.tw('network', 'buffer', P('Router', 'buffer'))[0] === 'Router' && X.tw('network', 'load', P('Kids tablet', 'load'))[0] === 'Device' && X.tw('phone', 'load', P('Screen', 'load'))[0] === 'Screen', 'a router is a router, a tablet is a device');
T.expect(X.tw('electric', 'wire', P('Drain pump', 'wire'))[0] === 'Motor' && X.tw('electric', 'wire', P('Pump lead', 'wire'))[0] === 'Wire', 'a kind\'s own words still win, but not for the lead');
T.expect(/class="sig-lamp-x"/.test(X.load('electric', P('Hall light', 'load'))) && !/M-8 -8 L8 8/.test(X.load('electric', P('Hall light', 'load'))), 'a light is drawn as a bulb inside its lamp circle');
T.expect(/>on</.test(X.part('switch', 1, 0, 'electric', P('Key switch', 'switch', [0]))) && />off</.test(X.part('switch', 0, 0, 'electric', P('Key switch', 'switch', [0]))) && /sig-pip on/.test(X.part('switch', 1, 0, 'electric', P('Key switch', 'switch', [0]))), 'a switch with an item picture still shows on and off');
T.expect(X.tf('kitchen', 'meter', P('Rest', 'wire')) === 'timer check' && X.tf('kitchen', 'meter', P('Thaw', 'wire')) === 'probe thermometer' && X.tf('kitchen', 'meter', P('Flour', 'supply')) === 'freshness check' && X.tf('kitchen', 'meter', P('Sauce', 'wire')) === 'taste', 'kitchen instruments fit the item, and a sauce is still tasted');
T.expect(X.tf('kitchen', 'meter', P('Back burner', 'switch')) === 'thermometer' && X.tf('kitchen', 'meter', P('Gas', 'supply')) === 'manometer', 'a kind\'s own instrument still wins');

// Plain words outside the Logic shop: no gate names, on the board or in the part's name.
T.expect(X.formal() === false, 'with no job on screen nothing is formal');
T.expect(X.tw('electric', 'and', P('Interlock', 'and', [0, 1]))[0] === 'Needs both' && X.tw('electric', 'and', P('Interlock', 'and', [0, 1, 2]))[0] === 'Needs all' && X.tw('electric', 'or', P('Either relay', 'or', [0, 1]))[0] === 'Takes either', 'AND and OR read as what they need');
T.expect(['nand', 'nor', 'xor', 'sel', 'vote', 'cmp', 'not'].every(t => !/gate|Inverter|Selector|Voter|Compare$/.test(X.tw('electric', t, P('X', t, [0, 1, 2]))[0])), 'the whole gate family reads in plain words');
T.expect(X.tw('phone', 'and', P('Flash gate', 'and', [0, 1]))[0] === 'Needs both', 'a phone has no "logic gate"');
T.expect(!/>(AND|OR|NOT|NAND|XOR)</.test(X.part('and', 0, 0, 'electric', P('Interlock', 'and', [0, 1])) + X.part('or', 0, 0, 'car', P('Go-ahead', 'or', [0, 1])) + X.part('not', 0, 0, 'electric', P('Sense', 'not', [0]))), 'and is not drawn as AND, OR or NOT');
T.expect(/>both</.test(X.part('and', 0, 0, 'electric', P('Interlock', 'and', [0, 1]))) && />either</.test(X.part('or', 0, 0, 'car', P('Go-ahead', 'or', [0, 1]))), 'it says both, or either');

// On the bench: an appliance job (electric skin, not Logic) and a Logic job.
let U = boot({});
U.click('sig-job', { set: 'appliance', id: SC.sets().find(s => s.id === 'appliance').jobs.find(j => j.rig.parts.some(p => p.t === 'and')).id });
U.click('sig-drawer-close');
U.expect(/screen-sigplay/.test(U.els.app.className) && !/class="gt gate"[^>]*>(AND|OR|NOT)</.test(U.html()), 'an appliance job shows no AND, OR or NOT on its board');
U.sane('appliance bench');
U = boot({});
U.click('sig-job', { set: 'logic', id: 'lg-press' });
U.click('sig-drawer-close');
U.expect(/class="gt gate"[^>]*>AND</.test(U.html()), 'a Logic job keeps AND on its board');
U.click('sig-sel', { s: 'p9' });
U.expect(/AND gate/.test(U.html()), 'and its formal name');
U.sane('logic bench');
T.done('items');
