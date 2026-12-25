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
      // leaving the bench unfinished costs nothing, and coming back is a new board, never the one already tested
      const tr = cur().sys[i].tries, used = cur().used, spent = cur().spent;
      T.click('sig-leave');
      T.expect(app.screen === 'project' && cur().sys[i].bench === 1 && cur().used === used && cur().spent === spent, 'leaving the bench unfinished keeps the job waiting and costs nothing');
      T.click('pj-bench', { shop: 'motorcycles', i });
      T.expect(app.screen === 'sigplay' && app.sig && app.sig.src.kind === 'proj' && cur().sys[i].tries === tr + 1, 'coming back to the bench is another board');
      // a saved count at its top (99 was the old top) still moves on: one that stood still would be the board already tested
      for (const top of [99, 999999]) {
        T.click('sig-leave');
        T.sandbox.__save().x.proj.cur.motorcycles.sys[i].tries = top;
        T.click('pj-bench', { shop: 'motorcycles', i });
        T.expect(cur().sys[i].tries !== top && cur().sys[i].tries === (top === 99 ? 100 : 0), 'a bench count of ' + top + ' moves on to another board');
        for (let n = 0; n < 5 && app.screen !== 'sigplay'; n++) T.click('pj-bench', { shop: 'motorcycles', i });
      }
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
// closing (the x, a tap outside, Escape) keeps what was typed for the next opening, and saves nothing
T.click('pj-write', { shop: 'bikes' });
T.expect(/nonsense line/.test(T.html()) && !/pj-errs/.test(T.html()) && proj().mine.length === 1, 'the write sheet reopens with the text that was typed');
T.click('pj-write-close');
// play a code
T.click('pj-code', { shop: 'bikes' });
T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: 'KPJ1.garbage!!' } : null;
T.click('pj-code-go');
T.expect(/pj-errs/.test(T.html()), 'a bad code gives a reason');
T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: 'here you go: ' + P.toCode(P.find('el-rewire')) } : null;
T.click('pj-code-go');
T.expect(app.screen === 'project' && app.pjShop === 'electrical', 'a good code (even inside other words) plays in its own shop');
// a code for a shop with a project going asks first, as a new one does; closing keeps the old one
const seedE = proj().cur.electrical.seed;
T.click('go', { to: 'proj-bikes' });   // the code box lives on a shop's Projects page, and closes when that page is left
T.click('pj-code', { shop: 'bikes' });
T.click('pj-code-go');
T.expect(app.screen === 'proj-electrical' && /Start a new one\?/.test(T.html()) && proj().cur.electrical.seed === seedE, 'a code does not replace a project going without asking');
T.click('pj-sure-close');
T.expect(!/data-dismissible/.test(T.html()) && proj().cur.electrical.seed === seedE && proj().mine.length === 2, 'closing the question keeps the project going');
// the question left open in one shop is not an answer in another
T.sandbox.document.getElementById = GET;
T.hash('#proj-bikes');
T.click('pj-new', { shop: 'bikes', kind: mine.id });
T.expect(/Start a new one\?/.test(T.html()), 'a project going asks before a new one');
T.hash('#proj-electrical');
T.expect(!/data-dismissible/.test(T.html()), 'the question does not follow you to another shop');
T.click('pj-new', { shop: 'electrical', kind: 'el-rewire' });
T.expect(/Start a new one\?/.test(T.html()) && proj().cur.electrical.seed === seedE, 'and the other shop asks its own question');
T.click('pj-sure-close');
// Edit changes your project where it stands: no second copy, and its stars stay with it
T.sandbox.__save().x.proj.best[mine.id] = { stars: 3, net: 100, n: 1 };
T.hash('#proj-bikes');
T.click('pj-edit', { kind: mine.id });
T.expect(/data-dismissible="pj-write-close"/.test(T.html()), 'Edit opens the write sheet');
T.sandbox.document.getElementById = id => id === 'pj-text' ? { value: P.toText(mine).replace('Found under a tarp', 'Found under a sheet') } : null;
T.click('pj-write-check');
T.sandbox.document.getElementById = GET;
const edited = proj().mine.filter(m => m.shop === 'bikes')[0];
T.expect(proj().mine.length === 2 && !!edited && edited.id !== mine.id && /under a sheet/.test(edited.story), 'an edit takes the place of the old text');
T.expect(!!edited && !!proj().best[edited.id] && proj().best[edited.id].stars === 3 && !proj().best[mine.id], 'and keeps its stars');
// Remove asks first: closing the question (its x, Escape, a click outside) keeps the project
T.click('pj-remove', { kind: edited ? edited.id : mine.id });
T.sane('remove question');
T.expect(/data-dismissible="pj-gone-close"/.test(T.html()) && /Remove this project\?/.test(T.html()) && proj().mine.length === 2, 'Remove asks first and takes nothing yet');
T.click('pj-gone-close'); T.expect(!/data-dismissible/.test(T.html()) && proj().mine.length === 2, 'closing the question keeps the project');
T.click('pj-remove', { kind: edited ? edited.id : mine.id }); T.key('Escape'); T.expect(!/data-dismissible/.test(T.html()) && proj().mine.length === 2, 'and so does Escape');
T.click('pj-remove', { kind: edited ? edited.id : mine.id }); T.handlers.click({ target: { closest: () => null } }); T.expect(!/data-dismissible/.test(T.html()) && proj().mine.length === 2, 'and a click outside');
T.click('pj-gone-go'); T.expect(proj().mine.length === 2, 'the answer with no question open removes nothing');
T.click('pj-remove', { kind: edited ? edited.id : mine.id });
T.click('pj-gone-go');
T.expect(proj().mine.length === 1 && !/data-dismissible/.test(T.html()), 'removing keeps the other one');
// a code edited by hand to carry a kept project's id comes in as a new one: the kept one and its stars stay
{
  const kept = proj().mine[0];
  T.sandbox.__save().x.proj.best[kept.id] = { stars: 3, net: 100, n: 5 };
  T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: P.toCode(Object.assign({}, kept, { title: 'Another house' })) } : null;
  T.click('pj-code', { shop: 'bikes' });
  T.click('pj-code-go');
  const now = proj().mine, other = now.filter(m => m.id !== kept.id)[0];
  T.expect(now.length === 2 && now.some(m => m.id === kept.id && m.title === kept.title) && !!other && /^my-/.test(other.id) && other.title === 'Another house', 'a code with a kept project\'s id and other content does not replace it');
  T.expect(proj().best[kept.id].stars === 3 && !!other && !proj().best[other.id], 'and the stars stay with the project that earned them');
  // the kept project's own code still lands on itself: no second copy
  T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: P.toCode(kept) } : null;
  T.click('pj-code', { shop: 'bikes' });
  T.click('pj-code-go');
  T.expect(proj().mine.length === 2 && proj().mine.filter(m => m.id === kept.id).length === 1, 'the same project pasted again is still one project');
  T.click('pj-sure-close'); T.click('pj-code-close');
  T.sandbox.document.getElementById = GET;
  T.sandbox.__save().x.proj.mine = [kept];
  delete T.sandbox.__save().x.proj.best[kept.id];
}
// a full list takes no thirteenth: nothing of yours is pushed out unasked
{
  const one = proj().mine[0];
  T.sandbox.__save().x.proj.mine = Array.from({ length: 12 }, (_, i) => Object.assign({}, one, { id: 'my-full' + i }));
  T.hash('#proj-bikes');
  T.click('pj-write', { shop: 'bikes' });
  T.sandbox.document.getElementById = id => id === 'pj-text' ? { value: P.TEMPLATE.replace('Shop: motorcycles', 'Shop: bikes') } : null;
  T.click('pj-write-check');
  T.expect(/pj-errs/.test(T.html()) && /Remove one/.test(T.html()) && proj().mine.length === 12 && proj().mine[11].id === 'my-full11', 'with twelve of your own, a thirteenth is refused with a reason and the oldest stays');
  T.click('pj-write-close');
  T.sandbox.document.getElementById = id => id === 'pj-code-text' ? { value: P.toCode(P.find('mc-barn-find')) } : null;
  T.click('pj-code', { shop: 'bikes' });
  T.click('pj-code-go');
  T.expect(/pj-errs/.test(T.html()) && /Remove one/.test(T.html()) && proj().mine.length === 12 && proj().mine[11].id === 'my-full11', 'and so is a thirteenth from a code');
  T.click('pj-code-close');
  T.sandbox.document.getElementById = GET;
  T.sandbox.__save().x.proj.mine = [one];
}

// Today shows your shop's project while one is going
T.hash('#proj-motorcycles'); T.click('pj-new', { shop: 'motorcycles', kind: 'mc-barn-find' });
T.hash('#home'); T.sane('today');
T.expect(/data-to="proj-motorcycles"/.test(T.html()) && /In progress/.test(T.html()), 'Play has the shop\'s project, and says it is going');

// The acts that charge money or days refuse what they should and charge once; a fix that did not take can be tried
// again for a day; and a sale keeps the best result. Each state is put in the save as it would stand, on one machine.
{
  const S = boot({ hash: '#proj-motorcycles', ext: EXT + ' window.__pjScore = function (shop) { return pjScore(pjCur(shop)); };', store: { 'kaput.v1': JSON.stringify({ sound: false, x: { shop: { id: 'motorcycles' } } }) } });
  const Q = S.sandbox.KaputProject, K = Q.find('mc-barn-find'), shop = 'motorcycles';
  const sv = () => S.sandbox.__save().x.proj, cur = () => sv().cur[shop], snap = () => JSON.stringify(cur());
  const blank = () => K.systems.map(() => ({ open: 0, way: '', stars: 0, verdict: '', bench: 0, tries: 0 }));
  // a machine whose master fixes something, with a broken system there is room to open, fix the cheap way and try again
  let seed = -1, R = null, M = null, i = -1;
  while (i < 0 && seed < 200) {
    seed++; R = Q.roll(K, seed); M = Q.solve(K, R).master;
    if (!M.plan.some(p => p.way)) continue;
    i = R.cond.findIndex((c, k) => { const w = Q.cost(K.systems[k], c, 'pattern'); return c > 0 && w.m > 0 && w.m <= R.budget && w.d + 2 <= R.days; });
  }
  S.expect(i >= 0, 'a machine to test the acts on was found');
  const x = Q.cost(K.systems[i], R.cond[i], 'pattern'), fine = R.cond.indexOf(0), A = { shop, i };
  const put = (sys, spent, used) => {
    S.sandbox.__save().x.proj = { cur: { [shop]: { kind: K.id, seed, sys, spent, used, done: 0 } }, best: (sv() && sv().best) || {}, mine: [], played: (sv() && sv().played) || 0, seen: 1, last: shop };
    S.click('pj-go', { shop });
  };
  // opening: one day, once, and refused with no day left
  put(blank(), 0, R.days);
  S.click('pj-sys', A);
  S.expect(/data-act="pj-open"[^>]*disabled/.test(S.html()) && /No days left to open it up\./.test(S.html()), 'with no day left, opening is greyed and says why');
  let was = snap();
  S.click('pj-open', A);
  S.expect(snap() === was && cur().sys[i].open === 0, 'opening with no day left is refused');
  put(blank(), 0, 0);
  S.click('pj-sys', A);
  S.click('pj-way', Object.assign({ way: 'pattern' }, A));
  S.expect(cur().sys[i].way === '' && cur().spent === 0 && cur().used === 0, 'a way cannot be chosen on a system not opened');
  S.click('pj-open', A);
  S.expect(cur().sys[i].open === 1 && cur().used === 1, 'opening takes a day');
  S.click('pj-open', A);
  S.expect(cur().used === 1, 'and opening it again takes no second day');
  // choosing a way: refused without the money or the days, and charged once
  { const sys = blank(); sys[i].open = 1; put(sys, R.budget, 1); }
  S.click('pj-sys', A);
  S.expect((S.html().match(/data-act="pj-way"[^>]*disabled/g) || []).length === 3, 'with no money left every way is greyed');
  was = snap();
  for (const way of Q.WAYS) S.click('pj-way', Object.assign({ way }, A));
  S.expect(snap() === was, 'a way that costs more than the money left is refused');
  { const sys = blank(); sys[i].open = 1; put(sys, 0, R.days); }
  was = snap();
  for (const way of Q.WAYS) S.click('pj-way', Object.assign({ way }, A));
  S.expect(snap() === was, 'a way that takes more than the days left is refused');
  { const sys = blank(); sys[i].open = 1; put(sys, 0, 1); }
  S.click('pj-way', Object.assign({ way: 'magic' }, A));
  S.expect(cur().sys[i].way === '' && cur().spent === 0 && cur().used === 1, 'a way that does not exist is refused');
  S.click('pj-way', Object.assign({ way: 'pattern' }, A));
  S.expect(cur().sys[i].way === 'pattern' && cur().sys[i].bench === 1 && cur().spent === x.m && cur().used === 1 + x.d, 'a way is paid for in money and days');
  was = snap();
  for (const way of Q.WAYS) S.click('pj-way', Object.assign({ way }, A));
  S.expect(snap() === was, 'a second way is refused: nothing is charged twice');
  if (fine >= 0) {
    const sys = blank(); sys[fine].open = 1; put(sys, 0, 1); was = snap();
    S.click('pj-way', { shop, i: fine, way: 'pattern' });
    S.expect(snap() === was, 'a system that is fine takes no way');
  }
  // the fix that did not take
  { const sys = blank(); sys[i] = { open: 1, way: 'pattern', stars: 0, verdict: '', bench: 1, tries: 3 }; put(sys, x.m, 1 + x.d); }
  was = snap();
  S.click('pj-retry', A);
  S.expect(snap() === was, 'a job still waiting for the bench cannot be tried again');
  S.sandbox.__kinds.proj.finish({ src: { kind: 'proj', shop, kindId: K.id, seed, sys: i } }, { stars: 0, verdict: 'misdiagnosed' });
  S.expect(cur().sys[i].bench === 0 && cur().sys[i].stars === 0, 'a bench job got wrong comes back with no stars');
  S.click('pj-go', { shop });
  S.expect(/Did not take/.test(S.html()), 'its tile says it did not take');
  S.click('pj-sys', A);
  S.sane('the fix did not take');
  S.expect(/The fix did not take\./.test(S.html()) && /data-act="pj-retry"[^>]*>Try again · 1 day</.test(S.html()) && !/data-act="pj-retry"[^>]*disabled/.test(S.html()), 'the sheet says so and offers another try for a day');
  was = snap();
  S.click('pj-close');
  S.expect(snap() === was, 'closing the sheet tries nothing');
  S.click('pj-sys', A);
  S.click('pj-retry', A);
  S.expect(cur().sys[i].bench === 1 && cur().sys[i].tries === 4 && cur().used === 2 + x.d && cur().spent === x.m && cur().sys[i].way === 'pattern', 'Try again costs a day and no money, and is another board');
  S.expect(/data-act="pj-bench"/.test(S.html()), 'and leads to the bench');
  was = snap();
  S.click('pj-retry', A);
  S.expect(snap() === was, 'pressed twice, it takes one day');
  { const sys = blank(); sys[i] = { open: 1, way: 'pattern', stars: 0, verdict: '', bench: 0, tries: 3 }; put(sys, x.m, R.days); }
  S.click('pj-sys', A);
  S.expect(/data-act="pj-retry"[^>]*disabled/.test(S.html()) && /No days left to try again\./.test(S.html()), 'with no day left, Try again is greyed and says why');
  was = snap();
  S.click('pj-retry', A);
  S.expect(snap() === was, 'and it is refused');
  for (const stars of [1, 2, 3]) {
    const sys = blank(); sys[i] = { open: 1, way: 'pattern', stars, verdict: 'proven', bench: 0, tries: 3 }; put(sys, x.m, 1 + x.d);
    was = snap();
    S.click('pj-retry', A);
    S.expect(snap() === was, 'a fix that took (' + stars + ' on the bench) is never sent back to the bench');
  }
  S.click('pj-close');

  // the sale: a system still waiting for the bench counts as not done
  const done = () => M.plan.map(p => ({ open: p.open ? 1 : 0, way: p.way, stars: p.way ? 3 : 0, verdict: p.way ? 'proven' : '', bench: 0, tries: 1 }));
  const none = Q.result(K, R, [], 0).net, w = M.plan.findIndex(p => p.way);
  { const sys = done(); sys[w].bench = 1; put(sys, M.spent, M.days); }
  const exp = Q.result(K, R, M.plan.map((p, k) => ({ open: p.open, way: k === w ? '' : p.way, stars: k === w || !p.way ? 0 : 3 })), M.spent).net;
  let sc = S.sandbox.__pjScore(shop);
  S.expect(sc.net === exp && sc.net < M.net && sc.rows[w].way === '' && sc.rows[w].stars === 0, 'a system waiting for the bench counts as not done (' + sc.net + ' against the master\'s ' + M.net + ')');
  S.click('pj-sheet', { s: 'sell' });
  S.expect(/1 system is still waiting for the bench and will count as not done/.test(S.html()), 'and the sale says so first');
  S.click('pj-close');
  // sold untouched: no stars, and it is the best so far
  put(blank(), 0, 0);
  sc = S.sandbox.__pjScore(shop);
  S.expect(sc.net === none && sc.stars === 0 && sc.share === 0, 'left untouched, it is worth no stars');
  S.click('pj-sell', { shop });
  S.sane('sold untouched');
  S.expect(cur().done === 1 && JSON.stringify(sv().best[K.id]) === JSON.stringify({ stars: 0, net: none, n: 1 }), 'the first sale is the best so far');
  S.click('pj-sell', { shop });
  S.expect(sv().best[K.id].n === 1 && sv().played === 1, 'a project sold is not sold again');
  // the master's own plan, every bench job at three stars: three stars, and it takes the place of the worse sale
  put(done(), M.spent, M.days);
  sc = S.sandbox.__pjScore(shop);
  S.expect(sc.net === M.net && sc.stars === 3, 'worked as the master worked it, it is three stars');
  S.click('pj-sell', { shop });
  S.sane('sold as the master');
  S.expect(JSON.stringify(sv().best[K.id]) === JSON.stringify({ stars: 3, net: M.net, n: 2 }), 'a better sale takes the place of a worse one');
  S.expect(/class="pj-res"><span[^>]*aria-label="3 of 3 stars"/.test(S.html()), 'and the result shows its three stars');
  // a worse sale after it: the best stays (nothing earned is taken away), and the sale is counted
  put(blank(), 0, 0);
  S.click('pj-sell', { shop });
  S.expect(JSON.stringify(sv().best[K.id]) === JSON.stringify({ stars: 3, net: M.net, n: 3 }), 'a worse sale keeps the best result and counts the play');
  S.expect(/class="pj-res"><span[^>]*aria-label="0 of 3 stars"/.test(S.html()), 'while its own result shows what it made');
  S.hash('#proj-motorcycles');
  const row = (S.html().match(/data-act="pj-new"[^>]*data-kind="mc-barn-find"[\s\S]*?<\/button>/) || [''])[0];
  S.expect(/aria-label="3 of 3 stars"/.test(row) && /3 done/.test(row), 'and the list still shows three stars');
  // the same stars for less money: the best stays
  sv().best[K.id] = { stars: 0, net: none + 500, n: 1 };
  put(blank(), 0, 0);
  S.click('pj-sell', { shop });
  S.expect(JSON.stringify(sv().best[K.id]) === JSON.stringify({ stars: 0, net: none + 500, n: 2 }), 'the same stars for less made keeps the best result');
}

// damaged saved data
for (const bad of [null, 5, 'x', [], { cur: 5 }, { cur: { motorcycles: { kind: 'nope', seed: 'x' } } }, { cur: { __proto__: { a: 1 }, moon: {} }, best: { __proto__: 1, x: { stars: 99, net: 'a' } }, mine: [{ id: 'my-x' }, 5] },
  { cur: { motorcycles: { kind: 'mc-barn-find', seed: 3, sys: [null, { open: 'yes', way: 'magic', stars: 9 }], spent: -5, used: 1e9 } } }]) {
  const T2 = boot({ hash: '#project', store: { 'kaput.v1': JSON.stringify({ sound: false, x: { proj: bad } }) } });
  T2.sane('damaged ' + JSON.stringify(bad).slice(0, 40));
  T2.hash('#proj-motorcycles'); T2.sane('damaged list');
}
T.done('smoke-project');
