/* Shop themes (src/ext/svc-themes.js): every shop has a banner drawing and a colour, the right screens take the right
   shop's look, the others take none, motion classes only come with a new screen or a newly opened panel, and a
   damaged save cannot put text into the class. Looks only: nothing is saved. Build first: node build.js */
'use strict';
const fs = require('fs'), path = require('path');
const SC = require('../src/signal-content.js');
fs.readdirSync(path.join(__dirname, '../src/sigpacks')).sort().forEach(f => require('../src/sigpacks/' + f));
const H = require('./harness.js');
const ext = 'window.__th = { at: function () { return app.screen + "/" + (app.sig && app.sig.src ? app.sig.src.set : ""); }, art: TH_ART, shops: SHELL_SHOPS, of: thShopOfSet, panels: thOpenPanels, sets: function (id) { return shellShopSets(id).map(function (s) { return s.id; }); } };';
const css = fs.readFileSync(path.join(__dirname, '../src/ext/svc-themes.css'), 'utf8');
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shell: { seen: 1 } }, x || {}) }) });
const cls = T => ' ' + T.els.app.className + ' ';
const theme = T => (/ th-(?!enter|pop)([a-z]+) /.exec(cls(T)) || [])[1] || '';

/* ---------- every shop has its drawing and its colour ---------- */
const T = H.boot({ store: store(), ext });
const th = T.sandbox.__th;
T.expect(th.shops.length >= 18, 'the shops are there (' + th.shops.length + ')');
th.shops.forEach(p => {
  const a = th.art[p.id];
  T.expect(typeof a === 'string' && a.length > 80, p.id + ': has a banner drawing');
  T.expect(!/<script|on[a-z]+=|href|<text|style=/i.test(a || ''), p.id + ': the drawing is plain shapes');
  T.expect(((a || '').match(/<g[ >]/g) || []).length === ((a || '').match(/<\/g>/g) || []).length, p.id + ': groups balanced');
  T.expect(new RegExp('\\.th-' + p.id + ' \\{ --th-l: #[0-9A-F]{6}; --th-d: #[0-9A-F]{6}; --th2-l: #[0-9A-F]{6}; --th2-d: #[0-9A-F]{6}; \\}').test(css), p.id + ': has two colours, each light and dark');
});
T.expect(Object.keys(th.art).every(id => th.shops.some(p => p.id === id)), 'no drawing without a shop');
{
  const seen = {};
  th.shops.forEach(p => { const m = new RegExp('\\.th-' + p.id + ' \\{ --th-l: (#[0-9A-F]{6}); --th-d: (#[0-9A-F]{6})').exec(css); if (m) { seen[m[1]] = (seen[m[1]] || 0) + 1; seen['d' + m[2]] = (seen['d' + m[2]] || 0) + 1; } });
  T.expect(Object.keys(seen).every(k => seen[k] === 1), 'no two shops share a colour');
  const pats = th.shops.map(p => (new RegExp('\\.th-' + p.id + ' \\{ --th-pat: ([^;]+);').exec(css) || [])[1] || 'plain');
  T.expect(pats.filter(x => x === 'plain').length <= 2 && new Set(pats.filter(x => x !== 'plain')).size === pats.filter(x => x !== 'plain').length, 'no two shops share a pattern, and at most two stay plain');
}
T.expect(/prefers-reduced-motion: no-preference/.test(css) && !/animation:[^}]*\}(?![\s\S]*prefers-reduced-motion)/.test(css.split('@media (prefers-reduced-motion')[0]), 'every animation sits behind the reduced-motion check');

/* ---------- which screens take a shop's look ---------- */
T.hash('#trades');
T.expect(theme(T) === '', 'All shops has no single theme');
th.shops.forEach(p => { if (th.sets(p.id).length) T.expect(T.html().includes('class="shop-tile th-' + p.id), p.id + ': its tile carries its colour'); });
T.sane('all shops');
th.shops.forEach(p => {
  const sets = th.sets(p.id);
  if (!sets.length) return;
  T.hash('#shop-' + p.id);
  T.expect(theme(T) === p.id, p.id + ': the shop page takes its look (' + theme(T) + ')');
  T.expect(/<div class="th-hero"><svg class="th-art"[\s\S]*?<\/svg><header class="shell-head">/.test(T.html()), p.id + ': the banner holds the drawing and the name');
  T.sane('shop ' + p.id);
  sets.forEach(s => {
    T.hash('#jobs-' + s);
    T.expect(th.of(s) !== '' && theme(T) === th.of(s), p.id + '/' + s + ': the set page takes its shop\'s look (' + theme(T) + ')');
    T.expect(T.html().includes('<div class="th-hero th-hero-set"><svg class="th-art"'), p.id + '/' + s + ': the set page has the banner');
  });
});
['learn', 'make', 'you', 'service', 'trades'].forEach(s => { T.hash('#' + s); T.expect(theme(T) === '', s + ': no shop look'); });
T.hash('#home'); T.expect(theme(T) === '', 'Today has no look before a shop is picked');
T.hash('#work'); T.expect(theme(T) === '', 'Work has no look before a shop is picked');

/* ---------- a job takes the look of its shop; the Academy takes none ---------- */
{
  const set = SC.sets().find(s => s.id === 'cooking'), job = set.jobs.find(j => j.rig && !SC.isTreeJob(j));
  T.hash('#jobs-cooking');
  T.click('sig-job', { set: 'cooking', id: job.id });
  T.expect(theme(T) === 'cooking', 'a Cooking job is played in the Cooking look (' + theme(T) + ')');
  T.expect(/ th-enter /.test(cls(T)), 'a new screen comes in with the enter class');
  const part = (/data-act="sig-pick"[^>]*data-id="([^"]+)"/.exec(T.html()) || /data-act="sig-sel"[^>]*data-id="([^"]+)"/.exec(T.html()) || [])[1];
  T.key('Escape');
  T.expect(!/ th-enter /.test(cls(T)), 'a redraw of the same screen does not replay the enter');
  T.expect(theme(T) === 'cooking', 'the look stays through a redraw');
  T.sane('cooking job');
  void part;
}
{
  const U = H.boot({ store: store(), ext, hash: '#academy' });
  // The Academy draws its lessons as acad-lesson tiles (src/ext/tutor.js). Its set sits in no shop's list, so without
  // the Academy test in thShopFor a lesson would take the look of the shop every stray set falls back to.
  U.expect(U.has('acad-lesson'), 'the Academy lists its lessons');
  U.click('acad-lesson', { i: 0 });
  U.expect(U.sandbox.__th.at() === 'sigplay/academy', 'lesson 1 opens on the bench: ' + U.sandbox.__th.at());
  U.expect(theme(U) === '', 'an Academy lesson has no shop look (' + theme(U) + ')');
}

/* ---------- the player's shop: Work, Today, and a set shared by two shops ---------- */
{
  const U = H.boot({ store: store({ shop: { id: 'baking' } }), ext });
  U.hash('#home'); U.expect(theme(U) === 'baking', 'Today takes the look of your shop');
  U.hash('#work'); U.expect(theme(U) === 'baking', 'Work takes the look of your shop');
  U.hash('#jobs-kitchen'); U.expect(theme(U) === 'baking', 'a set in two shops takes yours (baking)');
  U.hash('#shop-auto'); U.expect(theme(U) === 'auto', 'another shop\'s page keeps its own look');
  const V = H.boot({ store: store({ shop: { id: 'cooking' } }), ext });
  V.hash('#jobs-kitchen'); V.expect(theme(V) === 'cooking', 'a set in two shops takes yours (cooking)');
}

/* ---------- panels: the pop class comes only when one opens ---------- */
T.expect(JSON.stringify(th.panels('<div data-dismissible="a-close"></div><section class="x" data-dismissible="b" hidden></section><div hidden data-dismissible="c"></div>')) === '["a-close"]', 'only panels that are not hidden count as open');
{
  const U = H.boot({ store: store({ shop: { id: 'cooking' } }), ext });
  U.hash('#work');
  U.expect(!/ th-pop /.test(cls(U)), 'no pop on arriving');
  if (U.has('shop-pick')) {
    U.click('shop-pick');
    U.expect(/ th-pop /.test(cls(U)), 'opening the shop picker pops');
    U.key('Escape');
    U.expect(!/ th-pop /.test(cls(U)) && !/ th-enter /.test(cls(U)), 'closing it replays nothing');
  }
}

/* ---------- damaged saves ---------- */
[{ shop: { id: '"><script>x</script>' } }, { shop: { id: '__proto__' } }, { shop: 7 }, { shop: { id: 'nope' } }, { shop: { id: ['auto'] } }].forEach((x, i) => {
  const U = H.boot({ store: store(x), ext });
  ['#home', '#work', '#trades', '#shop-auto', '#jobs-kitchen'].forEach(h => {
    U.hash(h);
    U.expect(/^[a-z0-9 -]+$/.test(U.els.app.className), 'damaged shop ' + i + ' at ' + h + ': the class stays plain (' + U.els.app.className + ')');
    U.sane('damaged shop ' + i + ' ' + h);
  });
  U.hash('#home'); U.expect(theme(U) === '', 'damaged shop ' + i + ': no look on Today');
});
T.done('smoke-themes');
