/* Made by players, the hub (docs/design-players.md): the gates on sharing (maker licence, story, labels, three new
   boards a day, no copies), Fresh and Popular, records and first proofs, the leaderboards, the maker sheet, reports,
   Surprise and its run, Today's card, the Board ID, and docs from before these fields. Build first. */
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
function write(U, title, story, lamp) {
  const text = ['KAPUT SCENARIO', 'title: ' + title, 'shop: Automotive', 'story: ' + story, 'parts:', '  Battery = power source',
    '  Dash lights = light, fed by Battery', '  Main fuse = fuse, fed by Battery', '  Light switch = switch (on), fed by Main fuse', '  Feed wire = wire, fed by Light switch',
    '  Left lamp = light, fed by Feed wire', '  ' + (lamp || 'Right lamp') + ' = light, fed by Feed wire', 'fault: Feed wire, broken', ''].join('\n');
  U.hash('#write');
  U.click('fit-tab', { view: 'write', tab: 'text' });
  U.input('ws-text', text);
  U.click('ws-check');
}
const STORY = 'Both headlights are out. The dash lights work.';
const shareBtn = U => (/data-act="ply-share"( aria-disabled="true" title="([^"]*)")?>Share with players/.exec(U.html()) || [])[2] || '';

(async () => {
  const cloud = makeCloud();

  /* ---------- the maker licence ---------- */
  const R = await viewer(cloud, 'u_rookie', { rookie: true });
  write(R, 'Rookie lights', STORY);
  R.expect(/Prove 5 jobs at the bench before you share \(you have 0\)/.test(shareBtn(R)), 'licence: a new player cannot share yet, and is told why');
  R.click('ply-share');
  R.expect(/Prove 5 jobs/.test(toastText(R)) && !/ply-share-no/.test(R.html()), 'licence: pressing Share says why and opens nothing');
  tab(R, 'mine');
  R.expect(/Prove 5 jobs to share<\/b> \(0 so far\)/.test(R.html()), 'licence: Yours shows the progress');
  R.sane('yours, rookie');
  const O = await viewer(cloud, 'u_owner', { owner: true, rookie: true });
  write(O, 'Owner lights', STORY);
  O.expect(shareBtn(O) === '', 'licence: the page owner needs none');

  /* ---------- story, labels ---------- */
  const A = await viewer(cloud, 'u_alice');
  write(A, 'Short story', 'It broke.');
  A.expect(/Write the customer’s story first/.test(shareBtn(A)), 'a story under 20 characters is refused');
  write(A, 'Alice lights', STORY);
  A.expect(shareBtn(A) === '', 'a fair job with a story can be shared');
  A.click('ply-share');
  let h = A.html();
  A.expect(/<h3>Labels/.test(h) && (h.match(/data-act="ply-tag"/g) || []).length === 8 && /data-act="ply-share-yes" aria-disabled="true"/.test(h) && /starts in Fresh until 3 players/.test(h), 'the sheet asks for labels; Yes waits for one');
  A.sane('share sheet with labels');
  A.click('ply-share-yes');
  A.expect(/Pick a label first/.test(toastText(A)) && /ply-share-no/.test(A.html()) && !cloud.get('shelf/u_alice'), 'Yes without a label says so and keeps the sheet');
  A.click('ply-tag', { v: 'first' }); A.click('ply-tag', { v: 'herring' });
  A.expect(/data-v="tricky" aria-pressed="false" aria-disabled="true"/.test(A.html()), 'two labels picked: the rest are off');
  A.click('ply-tag', { v: 'tricky' });
  A.expect(/Two labels at most/.test(toastText(A)), 'a third label is refused');
  A.click('ply-tag', { v: 'herring' }); A.click('ply-tag', { v: 'real' });
  A.click('ply-share-yes');
  await flush();
  let shelf = cloud.get('shelf/u_alice');
  const ja = shelf && shelf.jobs[0], keyA = 'u_alice/' + (ja || {}).id;
  A.expect(ja && ja.tags.join() === 'first,real' && ja.pub > 0 && ja.pub === ja.at, 'the shelf keeps the labels and when it was first shared');
  // Updating keeps pub and the labels come back in the sheet.
  A.click('ply-share');
  A.expect(/data-v="first" aria-pressed="true"/.test(A.html()) && /data-act="ply-share-yes">/.test(A.html()), 'sharing again opens with its labels');
  A.click('ply-share-yes');
  await flush();
  shelf = cloud.get('shelf/u_alice');
  A.expect(shelf.jobs.length === 1 && shelf.jobs[0].pub === ja.pub, 'an update keeps the first-shared time');

  /* ---------- no copies, three new boards a day ---------- */
  const B = await viewer(cloud, 'u_bob');
  write(B, 'Alice lights', STORY);
  B.expect(/Someone already shares this exact job/.test(shareBtn(B)), 'a copy of someone else’s board is refused');
  cloud.put('shelf/u_alice', { v: 1, jobs: shelf.jobs.concat([
    { id: 'today001', code: codeOf(31), title: 'T1', story: STORY, skin: 'car', par: 4, rating: 900, at: NOW, pub: NOW },
    { id: 'today002', code: codeOf(32), title: 'T2', story: STORY, skin: 'car', par: 4, rating: 900, at: NOW, pub: NOW }]) });
  await flush();
  write(A, 'Alice lights', STORY);
  A.expect(shareBtn(A) === '', 'three today: updating one already shared is still fine');
  write(A, 'Alice fourth', STORY, 'Rear lamp');
  A.expect(/You shared 3 new boards today/.test(shareBtn(A)), 'a fourth new board today is refused');
  cloud.put('shelf/u_alice', { v: 1, jobs: [cloud.get('shelf/u_alice').jobs[0]] });
  await flush();

  /* ---------- Fresh to Popular; the maker's own plays do not count ---------- */
  const keyC = 'u_carol/carol001', keyD = 'u_carol/carol002', keyE = 'u_dan/dan00001';
  cloud.put('shelf/u_carol', { v: 1, jobs: [
    { id: 'carol001', code: codeOf(41), title: 'Carol crank', story: 'It clicks once and stops.', skin: 'car', par: 4, rating: 1250, at: NOW - 9 * DAY },
    { id: 'carol002', code: codeOf(42), title: 'Carol pump', story: 'Low pressure upstairs.', skin: 'plumbing', par: 5, rating: 900, at: NOW - 8 * DAY, tags: ['puzzle', 'nope', 'puzzle'] }] });
  cloud.put('shelf/u_dan', { v: 1, jobs: [{ id: 'dan00001', code: codeOf(43), title: 'Dan fan', story: 'The fan hums but will not spin.', skin: 'electric', par: 3, rating: 1100, at: NOW - 7 * DAY, pub: NOW - 7 * DAY, tags: ['quick'] }] });
  const play = (s, p, st, t, v, fa, pa, r) => Object.assign({ s, p, t, st, v, at: Math.max(fa, pa || 0) }, fa ? { fa } : {}, pa ? { pa } : {}, r ? { r } : {});
  // An old-format entry (no fa, no pa) still counts; Carol's own play of her board does not.
  cloud.put('plays/u_carol', { v: 1, r: { [keyC]: { s: 1, p: 1, t: 1, st: 3, v: 1, at: NOW - 9 * DAY } } });
  cloud.put('plays/u_p1', { v: 1, r: { [keyC]: play(1, 1, 3, 5, 1, NOW - 6 * DAY, NOW - 6 * DAY), [keyE]: play(1, 1, 3, 4, 1, NOW - 5 * DAY, NOW - 5 * DAY) } });
  cloud.put('plays/u_p2', { v: 1, r: { [keyC]: play(1, 1, 3, 4, 1, NOW - 5 * DAY, NOW - 4 * DAY), [keyE]: play(1, 0, 1, 9, -1, NOW - 4 * DAY, 0) } });
  cloud.put('plays/u_p3', { v: 1, r: { [keyC]: { s: 1, p: 1, t: 4, st: 2, v: 0, at: NOW - 3 * DAY }, [keyE]: play(0, 0, 0, 9, -1, NOW - 3 * DAY, 0) } });
  cloud.put('plays/u_p4', { v: 1, r: { [keyC]: play(0, 0, 0, 9, 0, NOW - 2 * DAY, 0), [keyE]: play(1, 1, 2, 6, 0, NOW - 2 * DAY, NOW - 2 * DAY) } });
  await flush();
  tab(B, 'popular');
  B.expect(tiles(B).sort().join() === [keyC, keyE].sort().join(), 'Popular: the two boards three others have played');
  tab(B, 'fresh');
  B.expect(tiles(B).join() === [keyD, keyA].join(), 'Fresh: the unplayed ones, oldest first; the maker’s own play did not count');
  B.expect(/testers 0 of 3/.test(B.html()) && /<span class="chip">Good first job<\/span>/.test(B.html()), 'a fresh tile says how many testers it has, and its first label');
  B.expect(/data-tab="fresh"[^>]*>Fresh <span class="ply-n">2<\/span>/.test(B.html()), 'the Fresh tab counts the boards waiting for you');
  B.sane('fresh lane');
  B.expect(/row-meta">2 fresh to test</.test(B.index()), 'the Work card says how many are fresh to test');
  // Old tags are cleaned: unknown and repeated labels dropped.
  tab(B, 'fresh');
  B.click('ply-open', { key: keyD });
  B.expect(((/<p class="chips">[\s\S]*?<\/p>/.exec(B.html()) || [''])[0].match(/<span class="chip">Puzzle<\/span>/g) || []).length === 1 && !/nope/.test(B.html()), 'labels from the store are checked');
  B.click('ply-close');

  /* ---------- the board sheet: record, first proof, leaders ---------- */
  B.click('ply-open', { key: keyC });
  await flush();
  h = B.html();
  B.expect(/<dt>Players<\/dt><dd>4<\/dd>/.test(h) && /<dt>Proven<\/dt><dd>75%<\/dd>/.test(h) && /<dt>Votes<\/dt><dd>👍 2 👎 0<\/dd>/.test(h), 'figures: four players (not the maker), 75% proven, two thumbs up');
  B.expect(/<dt>First proof<\/dt><dd>A player<\/dd>/.test(h) && /<dt>Record<\/dt><dd>A player <span class="stars"[^>]*>★★★<i><\/i><\/span> 4<\/dd>/.test(h), 'the record: three stars, the lowest total');
  B.expect(/<span class="chip">Medium<\/span>/.test(h), 'difficulty from the rating while fewer than five have played');
  B.expect(/Board ID <b class="ply-bid">CARO-L001<\/b>/.test(h), 'the Board ID');
  B.sane('board sheet');
  B.click('ply-otab', { v: 'top' });
  h = B.html();
  const rows = [...h.matchAll(/<li[^>]*><span>[^<]*<\/span><span>(<span class="stars"[^>]*>.*?<\/span>) · total (\d+)<\/span><\/li>/g)].map(m => Number(m[2]));
  B.expect(rows.join() === '4,5,4', 'Leaders: three proofs, best first (3 stars 4, 3 stars 5, 2 stars 4): ' + rows.join());
  B.sane('board leaders');
  escape(B);
  B.expect(!/ply-close/.test(B.html()), 'the board sheet closes by Escape');

  /* ---------- the leaderboards ---------- */
  tab(B, 'leaders');
  h = B.html();
  // Carol: crank 2*4 + 10*2 = 28, pump 0. Dan: 2*4 + 10*1 - 5*2 = 8. Alice: 0 (not listed).
  B.expect(/data-act="ply-lb" data-v="makers" aria-pressed="true"/.test(h) && /data-id="u_carol">Carol Cho<\/button><span>28 points/.test(h) && /data-id="u_dan">[^<]*<\/button><span>8 points/.test(h) && !/data-id="u_alice"/.test(h), 'Makers: points from players and votes');
  B.expect(/You are not on this board yet\./.test(h), 'Bob is not on it, and is told so');
  B.sane('leaders, makers');
  B.click('ply-lb', { v: 'fixers' });
  h = B.html();
  B.expect(/data-id="u_p1">[^<]*<\/button><span>2 boards proven · 2 first proofs/.test(h), 'Fixers: boards proven, first proofs');
  B.click('ply-lb', { v: 'testers' });
  B.expect(/data-id="u_p1">[^<]*<\/button><span>2 boards tested/.test(B.html()) && !/data-id="u_p4"/.test(B.html()), 'Testers: only the first three players of a board count');
  B.sane('leaders, testers');
  // The maker sheet, from a name.
  B.click('ply-maker', { id: 'u_carol' });
  h = B.html();
  B.expect(/data-dismissible="ply-maker-close"/.test(h) && /<dt>Maker points<\/dt><dd>28<\/dd>/.test(h) && /<dt>Boards<\/dt><dd>2<\/dd>/.test(h) && /Carol crank/.test(h), 'the maker sheet: points, boards, their list');
  B.sane('maker sheet');
  B.click('ply-maker-close');
  B.expect(!/ply-maker-close/.test(B.html()), 'it closes by its x');
  B.click('ply-maker', { id: 'u_carol' }); outside(B);
  B.expect(!/ply-maker-close/.test(B.html()), 'by a click outside');
  B.click('ply-maker', { id: 'u_carol' }); escape(B);
  B.expect(!/ply-maker-close/.test(B.html()), 'and by Escape');
  B.click('ply-maker', { id: 'u_carol' }); B.click('ply-open', { key: keyD });
  B.expect(/data-dismissible="ply-close"/.test(B.html()) && !/ply-maker-close/.test(B.html()), 'a board in the maker sheet opens its own sheet');
  B.click('ply-close');

  /* ---------- Board ID search ---------- */
  tab(B, 'fresh');
  B.input('ply-q', 'dan0-0001');
  B.expect(tiles(B).join() === keyE, 'a Board ID typed with any case and dash finds a Popular board from Fresh');
  B.click('ply-clear');

  /* ---------- Surprise, the run, Next board ---------- */
  tab(B, 'fresh');
  B.click('ply-surprise', { lane: 'fresh' });
  B.expect(app(B).screen === 'sigplay' && app(B).sig.src.surprise === 1 && [keyA, keyD].includes(app(B).sig.src.key), 'Surprise on Fresh plays a fresh board');
  const first = app(B).sig.src.key;
  B.expect(solve(B) === 'proven', 'Bob proves it');
  await flush();
  B.expect(B.saved().x.players.run.cur === 1 && B.saved().x.players.run.best === 1, 'the run counts one');
  B.expect(/Surprise run: 1 board proven in a row\. Best: 1\./.test(B.html()) && /data-act="ply-next">Next board/.test(B.html()), 'the result shows the run, and Next board');
  const pe = cloud.get('plays/u_bob').r[first];
  B.expect(pe && pe.fa > 0 && pe.pa >= pe.fa && pe.p === 1, 'the play keeps its first play and first proof');
  B.sane('surprise result');
  B.click('ply-next');
  B.expect(app(B).screen === 'sigplay' && app(B).sig.src.key !== first && app(B).sig.src.surprise === 1, 'Next board plays another');
  B.click('sig-leave');
  await flush();
  B.expect(B.saved().x.players.run.open === 1 && B.saved().x.players.run.cur === 1, 'left unfinished: the pick stays open');
  tab(B, 'popular');
  B.click('ply-surprise', { lane: 'popular' });
  B.expect(B.saved().x.players.run.cur === 0 && B.saved().x.players.run.best === 1, 'the next pick ends the run, keeping the best');
  B.click('sig-leave');

  /* ---------- Today ---------- */
  const T = await viewer(cloud, 'u_tess');
  T.hash('#home');
  T.expect(/class="tcard tcard-small tcard-ply"/.test(T.html()) && /2 boards need testers/.test(T.html()) && /data-act="ply-test">Test one/.test(T.html()), 'Today: a card for fresh boards, with Test one');
  T.sane('today with fresh boards');
  T.click('ply-test');
  T.expect(app(T).screen === 'sigplay' && [keyA, keyD].includes(app(T).sig.src.key), 'Test one plays a fresh board');
  T.click('sig-leave');
  const N = await viewer(makeCloud(), 'u_nobody');
  N.hash('#home');
  N.expect(!/tcard-ply/.test(N.html()), 'Today: no card when nothing waits');

  /* ---------- reports ---------- */
  const reporters = ['u_p1', 'u_p2', 'u_p3'];
  for (const pid of reporters) { const d = cloud.get('plays/' + pid); d.r[keyE].r = 1; cloud.put('plays/' + pid, d); }
  await flush();
  tab(T, 'popular');
  T.expect(!tiles(T).includes(keyE), 'three reports of four players hide a board');
  T.input('ply-q', 'DAN0-0001');
  T.expect(!tiles(T).length, 'even from its Board ID');
  T.click('ply-clear');
  const D = await viewer(cloud, 'u_dan');
  tab(D, 'popular');
  D.expect(tiles(D).includes(keyE) && /<span class="chip ply-hid">Hidden<\/span>/.test(D.html()), 'its maker still sees it, marked Hidden');
  tab(D, 'mine');
  D.expect(/<span class="chip ply-hid">Hidden<\/span>/.test(D.html()), 'and in Yours');
  tab(O, 'popular');
  O.click('ply-open', { key: keyE });
  O.expect(/Hidden: players reported it/.test(O.html()) && /data-act="ply-remove"/.test(O.html()), 'the owner sees it, says why, and can remove it');
  O.click('ply-close');
  // Reporting from the sheet: only after playing; asks first; can be taken back.
  tab(B, 'popular');
  B.click('ply-open', { key: keyC });
  B.expect(!/data-act="ply-rep"/.test(B.html()), 'no Report before playing it');
  B.click('ply-close');
  B.click('ply-open', { key: first });
  B.click('ply-rep', { key: first });
  B.expect(/Report this board\?/.test(B.html()) && /data-dismissible="ply-rep-no"/.test(B.html()), 'Report asks first');
  escape(B);
  B.expect(/data-dismissible="ply-close"/.test(B.html()) && !/ply-rep-no/.test(B.html()) && !cloud.get('plays/u_bob').r[first].r, 'Escape closes the question, reporting nothing');
  B.click('ply-rep', { key: first }); B.click('ply-rep-yes', { key: first });
  await flush();
  B.expect(cloud.get('plays/u_bob').r[first].r === 1 && /Reported\./.test(toastText(B)), 'Yes writes the report');
  B.click('ply-open', { key: first });
  B.click('ply-rep', { key: first });
  await flush();
  B.expect(!cloud.get('plays/u_bob').r[first].r && /Report taken back/.test(toastText(B)), 'and Take back report removes it');
  B.click('ply-close');

  /* ---------- a whole machine as large as the engine allows: 16 boards, 4 levels, written as text ---------- */
  {
    const L = require('../src/levels.js'), K = require('../src/sheet.js'), { bigMachine } = require('./big-machine.js');
    const tree = bigMachine(), M = await viewer(cloud, 'u_maya');
    M.hash('#write');
    M.click('fit-tab', { view: 'write', tab: 'text' });
    M.input('ws-text', K.write(tree).text);
    M.click('ws-check');
    M.expect(/A whole machine: 16 boards/.test(M.html()) && shareBtn(M) === '', 'a 16-board, 4-level machine checks out and can be shared');
    M.click('ply-share');
    M.expect(/<dt>What<\/dt><dd>A whole machine, 16 boards, 4 levels<\/dd>/.test(M.html()), 'the share sheet names its boards and levels');
    M.sane('share sheet, big machine');
    M.click('ply-tag', { v: 'big' }); M.click('ply-share-yes');
    await flush();
    const mj = ((cloud.get('shelf/u_maya') || { jobs: [] }).jobs)[0] || {}, keyM = 'u_maya/' + mj.id;
    M.expect(/^KSL1\./.test(mj.code || '') && mj.code.length > 12000 && L.decode(mj.code).boards.length === 16, 'its code goes on the shelf whole (' + (mj.code || '').length + ' characters, past the old 12000 cap)');
    tab(B, 'fresh');
    B.expect(tiles(B).includes(keyM) && /<span class="chip ply-mach">16 boards<\/span>/.test(B.html()), 'other players find it, marked 16 boards');
    B.click('ply-f', { k: 'size', v: 'machine' });
    B.expect(tiles(B).join() === keyM && /Filters · 1/.test(B.html()), 'Size: Whole machine finds only machines');
    B.click('ply-f', { k: 'size', v: 'board' });
    B.expect(!tiles(B).includes(keyM), 'Size: One board leaves it out');
    B.click('ply-clear');
    B.click('ply-open', { key: keyM });
    h = B.html();
    B.expect(/<span class="chip">Whole machine · 16 boards, 4 levels<\/span>/.test(h) && /<span class="chip">Medium<\/span>/.test(h) && /<dt>Par<\/dt><dd>7<\/dd>/.test(h), 'its sheet: boards and levels, a difficulty from its par, the par');
    B.sane('board sheet, big machine');
    B.click('ply-play', { key: keyM });
    B.expect(app(B).screen === 'treeplay' && app(B).tree.src.key === keyM, 'it plays on the level screen');
    B.sane('playing the big machine');
    B.click('tree-leave');
    // Too long a par for a machine (over 20) or a shelf out of room is refused with the reason.
    const P = B.sandbox.KaputPlayers.rule;
    B.expect(P.codeMax >= 64000 && P.parMachine === 20 && P.parFlat === 10, 'the rules: codes to 64000 characters, par to 20 for a machine and 10 for a board');
  }

  /* ---------- votes on your own board, and v62 docs ---------- */
  A.hash('#players');
  A.click('ply-play', { key: keyA });
  A.expect(solve(A) === 'proven', 'Alice plays her own board');
  await flush();
  A.expect(!/data-act="ply-vote"/.test(A.html()), 'no thumbs on your own board');
  A.click('sig-leave');
  const pb = cloud.get('plays/u_bob');
  B.expect(Object.values(pb.r).every(e => typeof e.fa === 'number' && typeof e.pa === 'number'), 'every written entry carries fa and pa');
  B.expect(!('r' in pb.r[first]), 'r is left out when not reported');
  // A v62 page wrote this doc: no fa, pa, tags or pub. It reads, and its numbers stand in.
  cloud.put('shelf/u_old', { v: 1, jobs: [{ id: 'old00001', code: codeOf(51), title: 'Old one', story: 'From before labels.', skin: 'car', par: 4, rating: 1000, at: NOW - 30 * DAY }] });
  await flush();
  tab(B, 'fresh');
  B.expect(tiles(B)[0] === 'u_old/old00001', 'a board from before labels is read, oldest first in Fresh');
  for (const t of ['fresh', 'popular', 'leaders', 'mine', 'code']) { tab(B, t); B.sane('hub, tab ' + t); }
  B.done('players-hub');
})().catch(e => { console.log('  FAIL: threw ' + (e && e.stack)); process.exit(1); });
