/* Shops (src/ext/shell.js SHELL_SHOPS): what the player works as. Work leads with your shop's sets, All shops opens on
   it, Today suggests its jobs; with none picked no single shop is in front. The picker closes three ways. Old saves
   that named an area still read. Build first. */
'use strict';
const { boot } = require('./harness.js');

const T = boot({ hash: '#work' });
let h = T.html();
T.expect(h.includes('data-act="shop-pick"') && h.includes('Pick your shop'), 'with no shop, Work asks for one');
T.expect(!/data-to="jobs-(garage|garage2|car)"|data-to="garage-daily"/.test(h), 'with no shop, Work does not lead with cars');
T.expect(h.includes('data-to="jobs-field"'), 'with no shop, Work leads with the mixed field calls');
T.expect(!/\btrades?\b/i.test(h.replace(/<[^>]*>/g, ' ')), 'Work never says trade');

// The picker opens, and closes by its x, by Escape and by a click outside, without picking.
T.click('shop-pick');
const ids = (T.html().match(/data-act="shop-set" data-shop="([a-z]+)"/g) || []).map(s => s.replace(/.*data-shop="([a-z]+)"/, '$1'));
T.expect(['auto', 'plumbing', 'electrical', 'cooking'].every(i => ids.includes(i)), 'the picker lists the shops, plumbing and electrical apart (' + ids.join(', ') + ')');
T.expect(T.html().includes('data-dismissible="shop-close"'), 'the picker is a sheet that closes from outside and with Escape');
T.expect((T.html().match(/<button class="shop-tile[^>]*>\s*<svg class="shop-ic"/g) || []).length === ids.length, 'every shop tile has its icon');
const SH = boot({ ext: 'window.__shops = SHELL_SHOPS; window.__icons = SHELL_ICONS;' });
SH.sandbox.__shops.forEach(p => T.expect(typeof SH.sandbox.__icons[p.id] === 'string' && /^[MmLlHhVvCcSsQqTtAaZz0-9 .,-]+$/.test(SH.sandbox.__icons[p.id]), p.id + ': has a plain path icon'));
T.sane('shop picker');
T.click('shop-close'); T.expect(!T.html().includes('data-act="shop-set"'), 'the x closes the picker');
T.click('shop-pick'); T.key('Escape'); T.expect(!T.html().includes('data-act="shop-set"'), 'Escape closes the picker');
T.expect(!(T.saved().x || {}).shop, 'closing never picks a shop');

const LEAD = { auto: ['garage2', 'garage', 'car'], plumbing: ['plumbing', 'home'], electrical: ['electrical', 'home'], cooking: ['cooking', 'kitchen'] };
ids.forEach(id => {
  T.click('go', { to: 'work' }); T.click('shop-pick'); T.click('shop-set', { shop: id });
  const w = T.html();
  T.expect(T.saved().x.shop.id === id && /Your shop: <\/span><b>[^<]+<\/b>/.test(w), id + ': saved and named on Work');
  const lead = (w.match(/data-to="jobs-([a-z0-9-]+)"/g) || []).map(s => s.slice(14, -1));
  T.expect(lead.length >= 1 && lead.length <= 3, id + ': Work leads with one to three of its sets (' + lead.join(', ') + ')');
  if (LEAD[id]) T.expect(JSON.stringify(lead) === JSON.stringify(LEAD[id]), id + ': Work leads with ' + LEAD[id].join(', ') + ' (got ' + lead.join(', ') + ')');
  T.expect(w.includes('data-to="garage-daily"') === (id === 'auto'), id + ': the Garage daily is on Work only for Automotive');
  T.expect((w.match(/class="row[ "]/g) || []).length <= 6, id + ': Work keeps to six cards');
  T.sane('work for ' + id);
  T.click('go', { to: 'trades' });
  T.expect(new RegExp('class="shop-tile th-' + id + ' on" data-act="go" data-to="shop-' + id + '"').test(T.html()), id + ': All shops marks your shop');
  T.click('go', { to: 'shop-' + id });
  T.expect(lead.every(s => T.html().includes('data-to="jobs-' + s + '"')) && T.html().includes('Your shop</span>') && !T.html().includes('Make it my shop'), id + ': its page lists its sets and says it is your shop');
  T.sane('all shops for ' + id);
  T.click('go', { to: 'home' }); T.sane('today for ' + id);
  T.expect(/gd-card/.test(T.html()) === (id === 'auto'), id + ': the Garage daily card is on Today only for Automotive');
});

// Every set of jobs is in at least one shop's tab; the mixed house calls are in both house shops.
const A = boot({ hash: '#trades' });
const tabs = (A.html().match(/data-act="go" data-to="shop-([a-z]+)"/g) || []).map(s => s.replace(/.*data-to="shop-([a-z]+)"/, '$1'));
const seen = {};
tabs.forEach(t => { A.click('go', { to: 'shop-' + t }); (A.html().match(/data-to="jobs-([a-z0-9-]+)"/g) || []).forEach(m => { const s = m.slice(14, -1); (seen[s] = seen[s] || []).push(t); }); A.sane('shop page ' + t); });
// A shop that is not yours offers to become it.
A.click('go', { to: 'shop-cooking' }); A.click('shop-set', { shop: 'cooking' });
A.expect(A.saved().x.shop.id === 'cooking' && A.html().includes('Your shop</span>'), 'Make it my shop works from the shop page');
A.click('go', { to: 'trades' });
['garage', 'garage2', 'car', 'buy', 'flight', 'plumbing', 'electrical', 'home', 'cooking', 'kitchen', 'phone', 'pc', 'money', 'forms', 'field'].forEach(s => A.expect(seen[s], s + ' is listed under a shop'));
A.expect(seen.home && seen.home.length === 2, 'the mixed house calls sit under both house shops (' + (seen.home || []).join(', ') + ')');
A.expect(A.html().includes('<h1 class="shell-title">All shops</h1>'), 'the page is called All shops');

// Old saves that named an area still read.
[['Vehicles', 'auto'], ['Kitchen', 'cooking'], ['Around the house', 'plumbing']].forEach(([area, id]) => {
  const O = boot({ hash: '#work', store: { 'kaput.v1': JSON.stringify({ x: { shop: { area } } }) } });
  const lead = (O.html().match(/data-to="jobs-([a-z0-9-]+)"/g) || []).map(s => s.slice(14, -1));
  O.expect(JSON.stringify(lead) === JSON.stringify(LEAD[id]), 'an old save naming ' + area + ' opens ' + id);
});

// Junk saves read as no shop.
[{ shop: 'auto' }, { shop: { id: '<b>x</b>' } }, { shop: { id: 7 } }, { shop: null }, { shop: [] }, { shop: { id: '__proto__' } }, { shop: { area: 'toString' } }].forEach(x => {
  const J = boot({ hash: '#work', store: { 'kaput.v1': JSON.stringify({ x }) } });
  J.expect(J.html().includes('Pick your shop'), 'junk shop ' + JSON.stringify(x) + ' reads as none');
  J.sane('junk shop');
});
// A forged pick is ignored.
const F = boot({ hash: '#work' });
F.click('shop-set', { shop: 'nowhere' });
F.expect(!(F.saved().x || {}).shop, 'an unknown shop is not saved');
// Every shop tile is the same height (the owner, 2026-12-03): rows share one height in the stylesheet.
{ const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'ext', 'shell.css'), 'utf8'); const ok = /\.shop-tiles \{[^}]*grid-auto-rows: 1fr/.test(css) && /\.shop-tile \{ grid-template-rows: 1fr auto/.test(css); if (!ok) { console.log('  FAIL: shop tiles share one row height'); process.exitCode = 1; } }
T.done('shop');
