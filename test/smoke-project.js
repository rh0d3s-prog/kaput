/* Shop projects on screen (src/ext/svc-project.js): the card on a shop page, the list, a restoration played through
   (open, choose a way, the bench, back), every panel closing three ways without changing anything, the sale and the
   result against the master, the best kept, a player's own project written, saved, shared as a code and played,
   hostile text and damaged saved data. */
'use strict';
const { boot } = require('./harness.js');
const EXT = 'window.__app = app; window.__save = function () { return save; }; window.__kinds = SIG_KINDS;';
const T = boot({ hash: '#shop-motorcycles', ext: EXT, store: { 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'motorcycles' } } }) } });
const app = T.sandbox.__app, P = T.sandbox.KaputProject;
const proj = () => T.sandbox.__save().x.proj || {};
const GET = T.sandbox.document.getElementById.bind(T.sandbox.document);

T.expect(/data-to="proj-motorcycles"/.test(T.html()), 'the motorcycles page has a Projects card');
T.click('go', { to: 'proj-motorcycles' });
T.sane('project list');
T.expect(/Barn find/.test(T.html()), 'the list names the barn find');
T.expect(/top-back[^>]*data-to="shop-motorcycles"/.test(T.html()), 'the back arrow leads to the shop');
for (const K of P.kinds()) { T.hash('#proj-' + K.shop); T.sane('proj-' + K.shop); T.expect(T.html().includes('data-kind="' + K.id + '"'), 'proj-' + K.shop + ' lists ' + K.id); }
T.hash('#proj-cooking'); T.sane('a shop with no project');
T.expect(/Write your own/.test(T.html()), 'a shop with none still offers Write your own');
T.hash('#shop-cooking'); T.expect(/data-to="proj-cooking"[\s\S]*?Write the first/.test(T.html()), 'its shop page asks for the first project');

// start one
T.hash('#proj-motorcycles');
T.click('pj-new', { shop: 'motorcycles', kind: 'mc-barn-find' });
T.sane('project play');
T.expect(app.screen === 'project', 'starting goes to the project');
T.expect(/data-dismissible="pj-close"/.test(T.html()) && /The idea/.test(T.html()), 'the first project opens How it works by itself');
T.click('pj-close'); T.hash('#proj-motorcycles'); T.hash('#project');
T.expect(!/data-dismissible/.test(T.html()), 'only once');
const cur = () => proj().cur.motorcycles;
T.expect(cur() && cur().sys.length === 5, 'the project is saved with five systems');
const K = P.find('mc-barn-find'), R = P.roll(K, cur().seed);
T.expect((T.html().match(/class="pj-s /g) || []).length === 5, 'five system tiles');
T.expect(R.lines.every(l => T.html().includes(l.replace(/'/g, '&#39;'))), 'every quick look is shown');
T.expect(!/Fine|Tired|Wrecked/.test(T.html().replace(/<header[\s\S]*?<\/header>/, '')), 'no state is shown before opening');

// panels close three ways, changing nothing
for (const [act, a] of [['pj-sheet', { s: 'buyer' }], ['pj-sheet', { s: 'how' }], ['pj-sheet', { s: 'sell' }], ['pj-sys', { shop: 'motorcycles', i: 0 }]]) {
  const before = JSON.stringify(cur());
  T.click(act, a); T.sane('sheet ' + JSON.stringify(a)); T.expect(/data-dismissible="pj-close"/.test(T.html()), JSON.stringify(a) + ' opens a panel');
  T.click('pj-close'); T.expect(!/data-dismissible/.test(T.html()), 'closes by its x');
  T.click(act, a); T.key('Escape'); T.expect(!/data-dismissible/.test(T.html()), 'closes on Escape');
  T.click(act, a); T.handlers.click({ target: { closest: () => null } }); T.expect(!/data-dismissible/.test(T.html()), 'closes on a click outside');
  T.expect(JSON.stringify(cur()) === before, 'opening and closing changed nothing');
}
T.click('pj-sheet', { s: 'how' }); T.click('pj-how-pg', { p: 3 }); T.expect(/master/.test(T.html()), 'How it works pages'); T.click('pj-close');

// open each system and fix the broken ones the cheapest way, through the bench
let benched = 0;
for (let i = 0; i < 5; i++) {
  T.click('pj-sys', { shop: 'motorcycles', i });
  if (!/data-act="pj-open"[^>]*disabled/.test(T.html())) T.click('pj-open', { shop: 'motorcycles', i });
  T.expect(cur().sys[i].open === 1 || cur().used >= R.days, 'opening marks it open');
  if (R.cond[i] > 0 && cur().sys[i].open) {
    T.expect(/pj-way/.test(T.html()), 'a broken system offers three ways');
    T.click('pj-way', { shop: 'motorcycles', i, way: 'pattern' });
    if (cur().sys[i].bench) {
      T.click('pj-bench', { shop: 'motorcycles', i });
      T.expect(app.screen === 'sigplay' && app.sig && app.sig.src.kind === 'proj', 'To the bench starts a bench job');
      T.sane('bench ' + i);
      T.expect(/Back to the project|Project ·/.test(T.html()), 'the ticket names the project');
      // finish it as a two-star job, the way sigFinish calls the kind
      T.sandbox.__kinds.proj.finish(app.sig, { stars: 2, verdict: 'proven' });
      T.expect(cur().sys[i].stars === 2 && cur().sys[i].bench === 0, 'the bench result comes back to the project');
      benched++;
      T.hash('#project');
    }
  }
  T.click('pj-close');
}
T.expect(benched >= 1, 'at least one system went to the bench');
T.expect(cur().spent > 0 && cur().spent <= R.budget && cur().used <= R.days, 'money and days are kept to');
// a stale bench result (another project) changes nothing
const before = JSON.stringify(cur());
T.sandbox.__kinds.proj.finish({ src: { kind: 'proj', shop: 'motorcycles', kindId: 'mc-barn-find', seed: cur().seed + 1, sys: 0 } }, { stars: 3, verdict: 'proven' });
T.expect(JSON.stringify(cur()) === before, 'a result from another project is ignored');

// sell
T.click('pj-sheet', { s: 'sell' });
T.click('pj-sell', { shop: 'motorcycles' });
T.sane('result');
T.expect(cur().done === 1, 'selling ends it');
T.expect(/The master/.test(T.html()) && /<table class="pj-tab"/.test(T.html()), 'the result compares with the master, system by system');
T.expect(proj().best['mc-barn-find'] && proj().best['mc-barn-find'].n === 1, 'the best result is kept');
T.click('pj-share-res', { shop: 'motorcycles' });
const box = () => (GET('copybox-text') || {}).value || '';
T.expect(/Kaput project: Barn find/.test(box()), 'Share result shows the text');

// write your own
T.hash('#proj-bikes');
T.click('pj-write', { shop: 'bikes' });
T.sane('write sheet');
T.expect(/data-dismissible="pj-write-close"/.test(T.html()) && /Shop: bikes/.test(T.html()), 'the write sheet starts from the example in this shop');
T.click('pj-write-close'); T.expect(!/data-dismissible/.test(T.html()), 'the write sheet closes');
T.click('pj-write', { shop: 'bikes' });
T.sandbox.document.getElementById = id => id === 'pj-text' ? { value: P.TEMPLATE.replace('Shop: motorcycles', 'Shop: bikes').replace('My first restoration', '<script>alert(1)</script> bike') } : null;
T.click('pj-write-check');
T.expect(proj().mine && proj().mine.length === 1, 'a written project is saved');
T.expect(!/<script>alert/.test(T.html()) && /&lt;script&gt;/.test(T.html()), 'its title is escaped');
const mine = proj().mine[0];
T.sandbox.document.getElementById = GET;
T.click('pj-share', { kind: mine.id });
T.expect(/KPJ1\./.test(box()), 'its code is shown');
T.click('pj-new', { shop: 'bikes', kind: mine.id });
T.expect(app.screen === 'project' && proj().cur.bikes.kind === mine.id, 'your own project plays');
// junk text gives reasons, saves nothing
T.hash('#proj-bikes');
T.click('pj-write', { shop: 'bikes' });
T.sandbox.document.getElementById = id => id === 'pj-text' ? { value: 'Project: x\nnonsense line' } : null;
T.click('pj-write-check');
T.expect(/pj-errs/.test(T.html()) && proj().mine.length === 1, 'junk text shows reasons and saves nothing');
T.click('pj-write-close');
// play a code
T.click('pj-code', { shop: 'bikes' });
T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: 'KPJ1.garbage!!' } : null;
T.click('pj-code-go');
T.expect(/pj-errs/.test(T.html()), 'a bad code gives a reason');
T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: 'here you go: ' + P.toCode(P.find('el-rewire')) } : null;
T.click('pj-code-go');
T.expect(app.screen === 'project' && app.pjShop === 'electrical', 'a good code (even inside other words) plays in its own shop');
T.click('pj-remove', { kind: mine.id });
T.expect(proj().mine.length === 1, 'removing keeps the other one');

// Today shows your shop's project while one is going
T.hash('#proj-motorcycles'); T.click('pj-new', { shop: 'motorcycles', kind: 'mc-barn-find' });
T.hash('#home'); T.sane('today');
T.expect(/tcard-proj/.test(T.html()) || /tcard-full|tcard-week|tcard-ply|tcard-deep/.test(T.html()), 'Today has a project card unless an earlier slot is taken');

// damaged saved data
for (const bad of [null, 5, 'x', [], { cur: 5 }, { cur: { motorcycles: { kind: 'nope', seed: 'x' } } }, { cur: { __proto__: { a: 1 }, moon: {} }, best: { __proto__: 1, x: { stars: 99, net: 'a' } }, mine: [{ id: 'my-x' }, 5] },
  { cur: { motorcycles: { kind: 'mc-barn-find', seed: 3, sys: [null, { open: 'yes', way: 'magic', stars: 9 }], spent: -5, used: 1e9 } } }]) {
  const T2 = boot({ hash: '#project', store: { 'kaput.v1': JSON.stringify({ sound: false, x: { proj: bad } }) } });
  T2.sane('damaged ' + JSON.stringify(bad).slice(0, 40));
  T2.hash('#proj-motorcycles'); T2.sane('damaged list');
}
T.done('smoke-project');
