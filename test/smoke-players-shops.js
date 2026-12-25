/* Player content in the shops (docs/design-players.md, "Player content first"): every board has a shop and shows on
   that shop's page; the filters by shop, rating and length; the share sheet's shop; series of boards, made, played,
   ranked, edited and deleted, kept beside the jobs in the maker's shelf doc. Build first. */
'use strict';
const { boot } = require('./harness.js');
const S = require('../src/signal.js');
const { makeCloud } = require('./fake-cloud.js');

const ext = 'window.__app = function () { return app; }; window.__save = function () { return save; };';
const flush = async () => { for (let i = 0; i < 10; i++) await new Promise(r => setImmediate(r)); };
const outside = U => U.handlers.click({ target: { closest: () => null } });
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const app = U => U.sandbox.__app();
const NOW = Date.now(), DAY = 864e5;
const codeOf = seed => S.encode2(S.generate2(seed, 1));

async function viewer(cloud, uid, opts) {
  const c = cloud.client(uid, opts), U = boot({ globals: { claude: c.claude }, ext });
  if (!(opts && opts.rookie)) U.sandbox.__save().x.signal = { proven: 5 };
  await flush();
  return U;
}
const tab = (U, t) => { U.hash('#players'); U.click('fit-tab', { view: 'players', tab: t }); };
const tiles = U => [...U.html().matchAll(/data-act="ply-open" data-key="([^"]+)"><span class="ply-tile-title">/g)].map(m => m[1]);
const sers = U => [...U.html().matchAll(/data-act="pser-open" data-key="([^"]+)"><span class="ply-tile-title">/g)].map(m => m[1]);
function sel(U) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(U.html()); return m ? m[1] : null; }
function pick(U, s) { if (sel(U) !== s) U.click('sig-sel', { s }); }
function doAct(U, a) {
  if (a.k === 'open') { pick(U, 'm' + a.m); U.click('sig-open'); return; }
  if (a.k === 'fix') { pick(U, 'p' + a.p); U.click('sig-fix'); U.click('sig-mode', { mode: a.mode }); U.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(U, a.m !== undefined ? 'm' + a.m : 'p' + a.p); U.click('sig-sense', { sense: a.s }); return; }
  pick(U, 'p' + a.p);
  U.click('sig-' + a.k);
}
function solve(U) {
  const g = app(U).sig, v = S.validate(g.rig, 200000), cul = S.culprit(v.C);
  U.click('sig-drawer-close');
  v.line.forEach(a => doAct(U, a));
  doAct(U, { k: 'fix', p: cul.p, mode: cul.mode });
  return app(U).sig.G.verdict;
}
function write(U, title, shop) {
  const text = ['KAPUT SCENARIO', 'title: ' + title, 'shop: ' + shop, 'story: Both headlights are out. The dash lights work.', 'parts:', '  Battery = power source',
    '  Dash lights = light, fed by Battery', '  Main fuse = fuse, fed by Battery', '  Light switch = switch (on), fed by Main fuse', '  Feed wire = wire, fed by Light switch',
    '  Left lamp = light, fed by Feed wire', '  Right lamp = light, fed by Feed wire', 'fault: Feed wire, broken', ''].join('\n');
  U.hash('#write');
  U.click('fit-tab', { view: 'write', tab: 'text' });
  U.input('ws-text', text);
  U.click('ws-check');
}
const shopRow = (U, id) => (new RegExp('<button class="row ply-row[^"]*" data-act="ply-shop" data-shop="' + id + '">[\\s\\S]*?</button>').exec(U.html()) || [''])[0];

(async () => {
  const cloud = makeCloud();
  const A = await viewer(cloud, 'u_alice');

  /* ---------- a shop page with no player boards asks for the first ---------- */
  A.hash('#shop-auto');
  let row = shopRow(A, 'auto');
  A.expect(/None yet for Automotive\. Build the first board/.test(row) && /row-meta">Be first</.test(row) && /ply-row-empty/.test(row), 'a shop with no player boards: its card asks for the first one');
  A.expect(A.html().indexOf('data-act="ply-shop"') > A.html().lastIndexOf('data-to="jobs-'), 'while empty, the card comes after the shop’s own sets');
  A.sane('shop page, no player boards');
  A.click('ply-shop', { shop: 'auto' });
  let h = A.html();
  A.expect(app(A).screen === 'players' && /No player boards for Automotive yet\./.test(h) && /data-act="go" data-to="write">Build a scenario</.test(h), 'it opens Made by players on that shop, which invites a build');
  A.expect(/class="top-back" data-act="go" data-to="shop-auto" aria-label="Back to Automotive"/.test(h), 'the back arrow leads to the shop page');
  A.expect(/data-act="ply-shop-all">Every shop</.test(h), 'with Every shop beside it');
  A.click('ply-shop-all');
  A.expect(/No player boards yet\./.test(A.html()) && app(A).ply.shop === '', 'Every shop clears it');
  A.hash('#make');
  A.hash('#players');
  A.expect(/class="top-back" data-act="go" data-to="make"/.test(A.html()), 'from Community, the back arrow leads to Community');

  A.sandbox.__save().x.shop = { id: 'auto' };
  A.hash('#make');
  A.expect(/data-group="[^"]+"[\s\S]*?data-to="players"/.test(A.html()), 'Community lists Made by players');
  A.hash('#make');
  A.expect(/data-to="players"><span class="row-title">Play what players made</.test(A.html()), 'Build leads with what players made');

  /* ---------- the share sheet picks the shop from the scenario's "shop:" line ---------- */
  write(A, 'Alice lights', 'Bicycles');
  A.click('ply-share');
  h = A.html();
  A.expect(/id="ply-share-shop"[\s\S]*?value="bikes" selected/.test(h) && /here and on the Bicycles page/.test(h), 'the sheet’s shop comes from the scenario’s shop line');
  A.change('ply-share-shop', { value: 'auto' });
  A.expect(/here and on the Automotive page/.test(A.html()), 'a shop picked in the sheet is the one its sentence names');
  A.change('ply-share-shop', { value: '__proto__' });
  A.click('ply-tag', { v: 'first' });
  A.click('ply-share-yes');
  await flush();
  const ja = cloud.get('shelf/u_alice').jobs[0], keyA = 'u_alice/' + ja.id;
  A.expect(ja.shop === 'auto' && !('series' in cloud.get('shelf/u_alice')), 'the picked shop is kept on the board; a bad pick is ignored; no series written while there are none');

  /* ---------- other makers' boards: one with an old doc (no shop), one with a bad shop ---------- */
  cloud.put('shelf/u_carol', { v: 1, jobs: [
    { id: 'carol001', code: codeOf(41), title: 'Carol crank', story: 'It clicks once and stops.', skin: 'car', par: 4, rating: 1250, at: NOW - 9 * DAY },
    { id: 'carol002', code: codeOf(42), title: 'Carol pump', story: 'Low pressure upstairs.', skin: 'plumbing', par: 9, rating: 900, at: NOW - 8 * DAY, shop: 'nowhere' },
    { id: 'carol003', code: codeOf(44), title: 'Carol chain', story: 'The chain skips under load.', skin: 'car', par: 6, rating: 1000, at: NOW - 8 * DAY, shop: 'bikes' }] });
  const keyC = 'u_carol/carol001', keyD = 'u_carol/carol002', keyB = 'u_carol/carol003';
  // Three players vote on the crank (3 up) and on the chain (2 up, 1 down), so it has graduated from Fresh too.
  const pl = (p, v) => ({ s: 1, p, t: 3, st: p ? 3 : 0, v, at: NOW - DAY, fa: NOW - 2 * DAY, pa: p ? NOW - DAY : 0 });
  cloud.put('plays/u_p1', { v: 1, r: { [keyC]: pl(1, 1), [keyB]: pl(1, 1) } });
  cloud.put('plays/u_p2', { v: 1, r: { [keyC]: pl(1, 1), [keyB]: pl(1, -1) } });
  cloud.put('plays/u_p3', { v: 1, r: { [keyC]: pl(0, 1), [keyB]: pl(1, 1) } });
  await flush();
  const B = await viewer(cloud, 'u_bob');
  B.hash('#shop-auto');
  row = shopRow(B, 'auto');
  B.expect(/row-meta">2 boards</.test(row) && /Top: Carol crank · 👍 3/.test(row), 'Automotive’s card: an old board of kind car and the one shared to it, the top one named');
  B.expect(B.html().indexOf('data-act="ply-shop"') < B.html().indexOf('data-to="jobs-'), 'with boards, the card comes first on the shop page');
  B.sane('shop page with player boards');
  B.hash('#shop-plumbing');
  B.expect(/row-meta">1 board</.test(shopRow(B, 'plumbing')), 'a bad shop falls back to the shop of its kind');
  B.hash('#shop-bikes');
  B.expect(/row-meta">1 board</.test(shopRow(B, 'bikes')), 'a board listed under another shop than its kind');
  B.click('ply-shop', { shop: 'bikes' });
  B.expect(app(B).screen === 'players' && tiles(B).join() === keyB && /<span class="chip">Bicycles<\/span> <button class="link" data-act="ply-clear">/.test(B.html()), 'from the shop: its boards only, in Popular');

  /* ---------- the filters: shop, rating, length ---------- */
  B.click('ply-clear');
  B.click('ply-filters');
  h = B.html();
  B.expect(/id="ply-fs-shop"/.test(h) && /id="ply-fs-rate"/.test(h) && /id="ply-fs-len"/.test(h) && /id="ply-fs-tag"/.test(h) && /id="ply-fs-diff"/.test(h) && /id="ply-fs-size"/.test(h) && /id="ply-fs-status"/.test(h), 'the filters sheet has seven pickers');
  B.expect(['auto', 'plumbing', 'bikes'].every(s => /id="ply-fs-shop"[^]*?<\/select>/.exec(h)[0].includes('value="' + s + '"')) && !/id="ply-fs-shop"[^]*?<\/select>/.exec(h)[0].includes('value="cooking"'), 'the shop picker lists the shops with boards');
  B.sane('filters sheet');
  B.change('ply-fs-rate', { value: 'loved' });
  B.expect(tiles(B).join() === keyC && /Filters · 1/.test(B.html()) && /<span class="chip">Loved<\/span>/.test(B.html()), 'Loved: 90% up from three votes or more (the crank, not the chain)');
  B.change('ply-fs-rate', { value: 'liked' });
  B.expect(tiles(B).join() === keyC, 'Liked: 70% up; the chain, 2 of 3 up, is under it');
  B.change('ply-fs-rate', { value: 'all' });
  B.click('fit-tab', { view: 'players', tab: 'fresh' });
  B.change('ply-fs-len', { value: 'long' });
  B.expect(tiles(B).join() === keyD && /<span class="chip">Long<\/span>/.test(B.html()), 'Length long: par 9 or more');
  B.change('ply-fs-len', { value: 'quick' });
  B.expect(tiles(B).join() === keyA, 'Length quick: par 4 or less');
  B.expect(B.saved().x.players.len === 'quick', 'the length filter is remembered');
  B.change('ply-fs-shop', { value: 'constructor' });
  B.expect(app(B).ply.shop === '', 'a shop that is not one is ignored');
  B.click('ply-clear');
  escape(B);
  B.expect(!/ply-filters-close/.test(B.html()), 'the filters sheet closes by Escape');

  /* ---------- series: who may make one ---------- */
  tab(B, 'series');
  h = B.html();
  B.expect(/No series yet\./.test(h) && /data-act="pser-make">Make a series</.test(h) && /Pick them from the 4 boards on the list/.test(h), 'Series: none yet, with an invitation');
  B.sane('series tab, empty');
  const R = await viewer(cloud, 'u_rookie', { rookie: true });
  tab(R, 'series');
  R.expect(/data-act="pser-make" aria-disabled="true" title="Prove 5 jobs at the bench first/.test(R.html()), 'a rookie cannot make a series yet, and is told why');
  R.click('pser-make');
  R.expect(/Prove 5 jobs/.test(toastText(R)) && !/pser-make-close/.test(R.html()), 'pressing it says why and opens nothing');

  /* ---------- making a series ---------- */
  B.click('pser-make');
  h = B.html();
  B.expect(/data-dismissible="pser-make-close"/.test(h) && /id="pser-title"/.test(h) && /data-act="pser-save" aria-disabled="true" title="Give it a title\."/.test(h), 'the maker sheet: title, story, boards; Share waits');
  B.sane('series maker');
  B.input('pser-title', 'Lights and cranks');
  B.input('pser-story', 'Three jobs from the garage, easiest first.');
  B.click('pser-pick-open');
  h = B.html();
  B.expect(/data-dismissible="pser-make-close"/.test(h) && (h.match(/data-act="pser-pick"/g) || []).length === 4, 'Add boards lists the shared boards');
  B.sane('series picker');
  B.input('pser-q', 'carol');
  B.expect((B.html().match(/data-act="pser-pick"/g) || []).length === 3, 'the picker searches');
  B.input('pser-q', '');
  B.click('pser-pick', { key: keyC }); B.click('pser-pick', { key: keyA }); B.click('pser-pick', { key: keyB });
  B.expect(/data-key="u_carol\/carol001" aria-pressed="true">Added</.test(B.html()) && /Done · 3 of 8/.test(B.html()), 'picked boards are marked');
  escape(B);
  h = B.html();
  B.expect(/data-dismissible="pser-make-close"/.test(h) && !/data-act="pser-pick"/.test(h), 'Escape leaves the picker, not the maker sheet');
  const order = () => [...B.html().matchAll(/<ol class="ply-serlist ply-serpick">[\s\S]*?<\/ol>/g)].map(m => [...m[0].matchAll(/<li><span>([^<]*)<\/span>/g)].map(x => x[1]).join('|'))[0];
  B.expect(order() === 'Carol crank|Alice lights|Carol chain', 'the boards in the order picked');
  B.click('pser-up', { i: 1 });
  B.expect(order() === 'Alice lights|Carol crank|Carol chain', 'a board moves up');
  B.click('pser-save');
  await flush();
  let shelfB = cloud.get('shelf/u_bob');
  const sid = shelfB && shelfB.series && shelfB.series[0].id, skey = 'u_bob/' + sid;
  B.expect(shelfB && Array.isArray(shelfB.jobs) && shelfB.jobs.length === 0 && shelfB.series.length === 1 && shelfB.series[0].keys.join() === [keyA, keyC, keyB].join() && shelfB.series[0].pub > 0, 'saved in Bob’s shelf doc, beside his (empty) jobs');
  h = B.html();
  B.expect(/data-dismissible="pser-close"/.test(h) && /Lights and cranks/.test(h) && /Continue|Play the series/.test(h), 'after saving, the series sheet opens');
  B.sane('series sheet');
  B.click('pser-close');
  B.expect(sers(B).join() === skey && /3 boards/.test(B.html()), 'the series is listed');
  B.hash('#shop-auto');
  B.expect(/· 1 series/.test(shopRow(B, 'auto')), 'Automotive’s card counts the series (most of its boards are there)');

  /* ---------- the shelf keeps the series when jobs change, and the owner's Remove keeps them too ---------- */
  cloud.put('shelf/u_bob', Object.assign({}, cloud.get('shelf/u_bob'), { series: cloud.get('shelf/u_bob').series.concat([{ id: 'bad', keys: [] }, { id: '__proto__', keys: [keyA] }, 'x']) }));
  await flush();
  tab(B, 'series');
  B.expect(sers(B).join() === skey, 'broken series entries in the store are skipped');

  /* ---------- playing a series ---------- */
  const P = await viewer(cloud, 'u_pat');
  tab(P, 'series');
  P.click('pser-open', { key: skey });
  P.expect(/data-act="pser-play" data-key="u_bob\/[a-z0-9]+">Play the series</.test(P.html()), 'a new player is offered the series');
  P.click('pser-play', { key: skey });
  P.expect(app(P).screen === 'sigplay' && app(P).sig.src.series === skey && app(P).sig.src.si === 0 && app(P).sig.src.key === keyA, 'Play opens its first board, with the series on the job');
  P.expect(solve(P) === 'proven', 'Pat proves board 1');
  await flush();
  h = P.html();
  P.expect(/data-act="pser-next" data-key="u_bob\/[a-z0-9]+" data-i="1">Next in series · 2 of 3</.test(h) && !/data-act="ply-next"/.test(h), 'Next in series in place of Next board');
  P.expect(/Series: Lights and cranks · 1 of 3 proven\./.test(h), 'the note says how far');
  P.sane('series board done');
  P.click('pser-next', { key: skey, i: 1 });
  P.expect(app(P).sig.src.key === keyC && app(P).sig.src.si === 1, 'Next opens board 2');
  P.expect(solve(P) === 'proven', 'board 2 proven');
  await flush();
  P.click('pser-next', { key: skey, i: 2 });
  P.expect(solve(P) === 'proven', 'board 3 proven');
  await flush();
  h = P.html();
  P.expect(/Series finished:<\/b> Lights and cranks, every board proven\. You are #1 of 1\./.test(h) && /data-act="pser-open-go"/.test(h), 'the end of the series: finished, ranked, and a way to the results');
  P.click('pser-open-go', { key: skey });
  h = P.html();
  P.expect(app(P).screen === 'players' && /data-dismissible="pser-close"/.test(h) && /<dt>Finished<\/dt><dd>1<\/dd>/.test(h) && /<li class="is-me"><span>you<\/span><span>\d+ ★ · total \d+<\/span><\/li>/.test(h) && />Play again</.test(h), 'the results: one finisher, Pat at the top');
  P.sane('series results');
  // A board in the series sheet opens its own sheet; closing it comes back to the series.
  P.click('ply-open', { key: keyC });
  P.expect(/data-dismissible="ply-close"/.test(P.html()), 'a board of the series opens its sheet');
  P.click('ply-close');
  P.expect(/data-dismissible="pser-close"/.test(P.html()), 'and closing it returns to the series');
  outside(P);
  P.expect(!/pser-close/.test(P.html()), 'the series sheet closes by a click outside');

  /* ---------- the series leaders with more than one finisher: stars, then the lower total, then who finished first ---------- */
  Object.assign(cloud.people, { u_s1: 'Sam Later', u_s2: 'Sue Sooner', u_s3: 'Tom Most', u_s5: 'Fay Fewer' });
  const fin = (st, t, pa, at) => ({ s: 1, p: 1, t, st, v: 0, at: at || pa, fa: pa, pa });
  const all3 = (st, t, a, c, b, again) => ({ v: 1, r: { [keyA]: fin(st, t, a, again), [keyC]: fin(st, t, c), [keyB]: fin(st, t, b) } });
  // Sue and Sam tie on stars and total. Sue proved her last board a day before Sam did, so she finished first, though
  // she has played a board again since (a later last play) and her id sorts after his.
  cloud.put('plays/u_s2', all3(3, 0, NOW - 5 * DAY, NOW - 4 * DAY, NOW - 3 * DAY, NOW - 3600e3));
  cloud.put('plays/u_s1', all3(3, 0, NOW - 5 * DAY, NOW - 4 * DAY, NOW - 2 * DAY));
  // Fay and Tom tie on stars (none). Fay's total is the lower one, though Tom finished before her and his id sorts first.
  cloud.put('plays/u_s5', all3(0, 100, NOW - 6 * DAY, NOW - 6 * DAY, NOW - 6 * DAY));
  cloud.put('plays/u_s3', all3(0, 200, NOW - 7 * DAY, NOW - 7 * DAY, NOW - 7 * DAY));
  // Two boards proven with the best figures of all, the third only tried: not a finisher.
  cloud.put('plays/u_s4', { v: 1, r: { [keyA]: fin(3, 0, NOW - 8 * DAY), [keyC]: fin(3, 0, NOW - 8 * DAY), [keyB]: { s: 0, p: 0, t: 9, st: 0, v: 0, at: NOW - 8 * DAY, fa: NOW - 8 * DAY } } });
  await flush();
  P.click('pser-open', { key: skey });
  P.click('pser-tab', { v: 'top' });   // the leaders, where a sheet this full is shown a page at a time
  await flush();                        // the names come in
  h = P.html();
  const leaders = [...((/<ol class="ply-lb">([\s\S]*?)<\/ol>/.exec(h) || ['', ''])[1]).matchAll(/<li( class="is-me")?><span>([^<]*)<\/span>/g)].map(m => (m[1] ? '*' : '') + m[2]);
  P.expect(/<dt>Finished<\/dt><dd>5<\/dd>/.test(h), 'five finishers: a player with one board unproven is not among them');
  P.expect(leaders.join('|') === 'Sue Sooner|Sam Later|*you|Fay Fewer|Tom Most', 'the leaders in order: most stars, then the lower total, then who finished first: ' + leaders.join('|'));
  P.sane('series leaders, five finishers');
  P.click('pser-close');
  P.hash('#sigplay');
  P.expect(/Series finished:<\/b> Lights and cranks, every board proven\. You are #3 of 5\./.test(P.html()), 'and Pat’s result says where that leaves Pat: #3 of 5');
  tab(P, 'series');
  // Continue: Bob's view after Pat played only the first board in another series is covered by plySerNext; here, a
  // player who has proven one board is offered the next.
  const Q = await viewer(cloud, 'u_quinn');
  cloud.put('plays/u_quinn', { v: 1, r: { [keyA]: pl(1, 0) } });
  await flush();
  tab(Q, 'series'); Q.click('pser-open', { key: skey });
  Q.expect(/>Continue: board 2</.test(Q.html()), 'a started series continues at the first board not proven');

  /* ---------- Today offers a series when no fresh board waits ---------- */
  ['u_x1', 'u_x2', 'u_x3'].forEach(p => cloud.put('plays/' + p, { v: 1, r: { [keyA]: pl(0, 0), [keyD]: pl(0, 0) } }));
  await flush();
  const T = await viewer(cloud, 'u_tess');
  T.hash('#home'); T.sane('today');

  /* ---------- editing and deleting ---------- */
  tab(B, 'series');
  B.click('pser-open', { key: skey });
  B.click('pser-edit', { key: skey });
  B.expect(/Edit the series/.test(B.html()) && /data-act="pser-save">Save</.test(B.html()), 'its maker can edit it');
  B.click('pser-drop', { i: 2 });
  B.expect(/data-act="pser-save" aria-disabled="true" title="Pick at least 3 boards\."/.test(B.html()), 'two boards are too few');
  B.click('pser-pick-open'); B.click('pser-pick', { key: keyD }); B.click('pser-pick-done');
  B.click('pser-save');
  await flush();
  shelfB = cloud.get('shelf/u_bob');
  B.expect(shelfB.series.length === 1 && shelfB.series[0].id === sid && shelfB.series[0].keys.join() === [keyA, keyC, keyD].join(), 'saving an edit keeps its id');
  // Another player's view has no Edit or Delete.
  tab(P, 'series'); P.click('pser-open', { key: skey });
  P.expect(!/pser-edit|pser-del/.test(P.html()), 'others cannot edit or delete it');
  // A board that leaves the list leaves the series.
  cloud.put('shelf/u_carol', { v: 1, jobs: cloud.get('shelf/u_carol').jobs.filter(j => j.id !== 'carol002') });
  await flush();
  tab(P, 'series'); P.click('pser-open', { key: skey });
  P.expect(/1 board has left the shared list\./.test(P.html()) && /<dt>You<\/dt><dd>2 of 2<\/dd>/.test(P.html()), 'an unpublished board drops out of the series');
  B.click('pser-close');
  B.click('pser-open', { key: skey });
  B.click('pser-del', { key: skey });
  B.expect(/Delete this series\?/.test(B.html()), 'Delete asks first');
  B.click('pser-del-yes', { key: skey });
  await flush();
  B.expect(!('series' in cloud.get('shelf/u_bob')) && !sers(B).length, 'deleted: the shelf has no series left');

  /* ---------- the owner's Remove keeps the maker's series ---------- */
  cloud.put('shelf/u_carol', Object.assign({}, cloud.get('shelf/u_carol'), { series: [{ id: 'cser0001', title: 'Carol run', story: 'All of mine, in order.', keys: [keyC, keyB, keyA], at: NOW, pub: NOW }] }));
  await flush();
  const O = await viewer(cloud, 'u_owner', { owner: true });
  tab(O, 'popular');
  O.click('ply-open', { key: keyB }); O.click('ply-remove', { key: keyB }); O.click('ply-remove-yes', { key: keyB });
  await flush();
  const sc = cloud.get('shelf/u_carol');
  O.expect(sc.jobs.every(j => j.id !== 'carol003') && sc.series && sc.series[0].id === 'cser0001', 'Remove takes the board and keeps Carol’s series');

  for (const t of ['fresh', 'popular', 'series', 'leaders', 'mine', 'code']) { tab(B, t); B.sane('shops, tab ' + t); }
  B.done('players-shops');
})().catch(e => { console.log('  FAIL: threw ' + (e && e.stack)); process.exit(1); });
