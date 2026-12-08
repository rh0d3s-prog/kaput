/* Shop basics (src/ext/shop-primers.js): five cards for every shop, picked from a list that opens on your shop; each
   card opens in a popup that closes three ways; a shop page links to its own primer; Learn lists it. Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__p = { shops: SHELL_SHOPS, PR: PRIMERS, topics: primerTopics, keys: PRIMER_KEYS };';
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shell: { seen: 1 } }, x) }) });
const outside = T => T.handlers.click({ target: { closest: () => null } });
const escape = T => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const strip = h => h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

{
  const T = boot({ hash: '#primers', store: store({ shop: { id: 'hvac' } }), ext: EXT });
  const P = T.sandbox.__p;
  T.expect(/<h1>Shop basics<\/h1>/.test(T.html()), 'the screen has its title');
  T.expect(/<option value="hvac" selected>Heating and cooling \(your shop\)<\/option>/.test(T.html()), 'it opens on your shop, marked as yours');
  T.expect((T.html().match(/class="fit-topic"/g) || []).length === 5, 'five cards');
  T.sane('primers, your shop');
  // Every shop has its own primer, complete and short enough for one popup on a phone.
  P.shops.forEach(s => {
    T.expect(Object.prototype.hasOwnProperty.call(P.PR, s.id), 'a primer for ' + s.id);
    const tp = P.topics(s.id);
    T.expect(tp.length === 5 && tp.every(t => strip(t[2]).length > 20), s.id + ': five cards with text');
    tp.forEach(t => { const n = strip(t[2]).split(' ').length; T.expect(n <= 75, s.id + ' / ' + t[0] + ': short enough for one popup (' + n + ' words)'); });
    // Each card's preview is a whole sentence, or the names of the parts: never cut off at a colon ("Ask:").
    tp.forEach(t => T.expect(typeof t[3] === 'string' && t[3].length >= 10 && t[3].length <= 140 && !/:$/.test(t[3]) && T.html().indexOf('<span>' + t[3] + '</span>') >= 0 === (s.id === 'hvac'), s.id + ' / ' + t[0] + ': a whole preview: ' + t[3]));
    const pr = P.PR[s.id];
    T.expect(Array.isArray(pr.parts) && pr.parts.length >= 4 && pr.parts.length <= 5 && pr.rules.length === 3, s.id + ': four or five parts, three rules');
    // Gate words belong to the Logic shop only.
    if (s.id !== 'logic') T.expect(!/\b(AND|NAND|XOR|NOR)\b/.test(tp.map(t => strip(t[2])).join(' ')), s.id + ': no gate words outside Logic');
  });
  T.expect(/not medical advice/.test(strip(P.topics('clinical')[0][2])), 'clinical says it is practice, not medical advice');
  T.expect(/not financial advice/.test(strip(P.topics('money')[0][2])), 'money says it is not financial advice');

  // Pick another shop.
  T.change('pr-shop', { value: 'bikes' });
  T.expect(/<option value="bikes" selected>/.test(T.html()) && /A bicycle turns your legs/.test(T.html()) && /data-to="shop-bikes"/.test(T.html()), 'picking a shop shows its cards and links its jobs');
  T.change('pr-shop', { value: '__proto__' });
  T.change('pr-shop', { value: '<script>' });
  T.expect(/<option value="bikes" selected>/.test(T.html()), 'a bad pick changes nothing');
  T.sane('primers, bikes');

  // A card opens in a popup, which closes three ways.
  for (const how of ['x', 'outside', 'escape']) {
    T.click('fit-topic', { view: 'pr-bikes', tab: 'find' });
    T.expect(/fit-topic-sheet/.test(T.html()) && /Where to start/.test(T.html()), how + ': the card opens');
    T.sane('primers, card open');
    if (how === 'x') T.click('fit-topic-close'); else if (how === 'outside') outside(T); else escape(T);
    T.expect(!/fit-topic-sheet/.test(T.html()) && /<option value="bikes" selected>/.test(T.html()), how + ': the card closes and the shop stays');
  }
  T.click('fit-topic', { view: 'pr-bikes', tab: 'parts' });
  T.expect(/<dl class="pr-dl">/.test(T.html()) && (T.html().match(/<dt>/g) || []).length >= 4, 'the parts card is a list of parts');
  T.click('fit-topic-close');

  // Learn lists it; a shop page links to its own primer.
  T.click('go', { to: 'learn' });
  T.expect(/data-to="primers"/.test(T.html()) && /Shop basics/.test(T.html()), 'Learn has a card for it');
  T.click('go', { to: 'shop-garden' });
  T.expect(/data-act="primer-open" data-shop="garden"/.test(T.html()), 'a shop page links to its primer');
  T.click('primer-open', { shop: 'garden' });
  T.expect(T.els.app.className.indexOf('screen-primers') >= 0 && /<option value="garden" selected>/.test(T.html()), 'it opens on that shop');
  T.expect(/aria-label="Back to Learn"/.test(T.html()), 'the back arrow goes to Learn');
}
{
  // No shop picked: the first shop; damaged saved shop: the same.
  [{}, { shop: 'x' }, { shop: { id: '__proto__' } }, { shop: { id: '<b>' } }].forEach((x, i) => {
    const T = boot({ hash: '#primers', store: store(x) });
    T.expect(/<option value="auto" selected>/.test(T.html()), 'no or damaged shop ' + i + ': opens on the first shop');
    T.sane('primers, saved ' + i);
  });
}
boot({}).done('primers');
