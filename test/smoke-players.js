/* Made by players (src/ext/svc-players.js): the shared list on a fake runtime database. A fake `claude` global
   implements the parts of claude.use('db') and claude.use('user') the page calls, modeled on the capability's d.ts:
   one in-memory store keyed by path, collection listeners fed after each write, and several viewers on one store.
   Covers: no database (Play a code still works), sharing a scenario from Make, browsing, search, filters, every sort,
   paging, the details sheet, playing to Proven and the play record, votes, Your jobs and Unpublish, moderation, a
   hostile shelf, bad codes, the 12-job cap, a slow store, a refused write, a play sent again after a busy store, a
   full play record and a deep system. Build first. */
'use strict';
const vm = require('vm');
const { boot } = require('./harness.js');
const S = require('../src/signal.js');

const ext = 'window.__app = function () { return app; }; window.__render = render; window.__treeFinish = treeFinish; window.__save = function () { return save; };';
const flush = async () => { for (let i = 0; i < 10; i++) await new Promise(r => setImmediate(r)); };
const outside = U => U.handlers.click({ target: { closest: () => null } });
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const app = U => U.sandbox.__app();
const NOW = Date.now(), DAY = 864e5;

const { makeCloud } = require('./fake-cloud.js');

/* ---------- helpers ---------- */
async function viewer(cloud, uid, opts) {
  const c = cloud.client(uid, opts), U = boot({ globals: { claude: c.claude }, ext });
  if (!(opts && opts.rookie)) U.sandbox.__save().x.signal = { proven: 5 };   // the maker licence (docs/design-players.md)
  await flush();
  return U;
}
function sel(U) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(U.html()); return m ? m[1] : null; }
function pick(U, s) { if (sel(U) !== s) U.click('sig-sel', { s }); }
function doAct(U, a) {
  if (a.k === 'open') { pick(U, 'm' + a.m); U.click('sig-open'); return; }
  if (a.k === 'fix') { pick(U, 'p' + a.p); U.click('sig-fix'); U.click('sig-mode', { mode: a.mode }); U.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(U, a.m !== undefined ? 'm' + a.m : 'p' + a.p); U.click('sig-sense', { sense: a.s }); return; }
  pick(U, 'p' + a.p);
  U.click('sig-' + a.k);
}
// Plays the job on screen to Proven at par: the solver's line, then the fix.
function solve(U) {
  const g = app(U).sig, v = S.validate(g.rig, 200000), cul = S.culprit(v.C);
  U.click('sig-drawer-close');
  v.line.forEach(a => doAct(U, a));
  doAct(U, { k: 'fix', p: cul.p, mode: cul.mode });
  return app(U).sig.G.verdict;
}
const tiles = U => [...U.html().matchAll(/data-act="ply-open" data-key="([^"]+)"><span class="ply-tile-title">/g)].map(m => m[1].replace(/&#39;/g, "'"));
const total = U => { const m = /<span class="chip">\d+–\d+ of (\d+)<\/span>/.exec(U.html()); return m ? Number(m[1]) : tiles(U).length; };
function allTiles(U) {
  const out = [];
  for (let k = 0; k < 20; k++) {
    out.push(...tiles(U));
    if (!/data-act="ply-page" data-d="1">/.test(U.html())) break;
    U.click('ply-page', { d: 1 });
  }
  for (let k = 0; k < 20 && /data-act="ply-page" data-d="-1">/.test(U.html()); k++) U.click('ply-page', { d: -1 });
  return out;
}
const browse = (U, lane) => { U.hash('#players'); U.click('fit-tab', { view: 'players', tab: lane || 'popular' }); };
// Share the made job: the sheet, a label, Yes.
const share = (U, tag) => { U.click('ply-share'); U.click('ply-tag', { v: tag || 'real' }); U.click('ply-share-yes'); };
// Every board in both lanes, every page.
const bothLanes = U => { const out = []; for (const lane of ['fresh', 'popular']) { browse(U, lane); out.push(...allTiles(U)); } return out; };
// A real fair job from Write a scenario (src/ext/svc-write.js): a car's headlights, par 2 to 10.
function makeFair(U, title) {
  const text = ['KAPUT SCENARIO', 'title: ' + title, 'shop: Automotive', 'story: Both headlights are out. The dash lights work.', 'parts:', '  Battery = power source',
    '  Dash lights = light, fed by Battery', '  Main fuse = fuse, fed by Battery', '  Light switch = switch (on), fed by Main fuse', '  Feed wire = wire, fed by Light switch',
    '  Left lamp = light, fed by Feed wire', '  Right lamp = light, fed by Feed wire', 'fault: Feed wire, broken', ''].join('\n');
  U.hash('#write');
  U.click('fit-tab', { view: 'write', tab: 'text' });
  U.input('ws-text', text);
  U.click('ws-check');
  const par = Number((/<dt>Par<\/dt><dd>(\d+) tests/.exec(U.html()) || [])[1]);
  return par >= 2 && par <= 10 ? par : 0;
}
// What the page should compute, worked out again here from the store.
function aggregates(cloud) {
  const agg = {};
  for (const [p, body] of cloud.store) {
    if (!p.startsWith('plays/')) continue;
    let r; try { r = JSON.parse(body).r; } catch (e) { continue; }
    if (!r || typeof r !== 'object') continue;
    for (const k of Object.keys(r)) {
      const e = r[k]; if (!e || typeof e !== 'object' || k.split('/')[0] === p.slice(6)) continue;   // a maker's own plays do not count
      const a = agg[k] = agg[k] || { plays: 0, up: 0, down: 0, trend: 0, proven: 0 };
      a.plays++; if (e.v === 1) a.up++; if (e.v === -1) a.down++; if (e.at >= Date.now() - 7 * DAY && e.at <= Date.now() + DAY) a.trend++; if (e.p === 1) a.proven++;
    }
  }
  return k => agg[k] || { plays: 0, up: 0, down: 0, trend: 0, proven: 0 };
}
function shelfJob(cloud, key) {
  const [a, id] = key.split('/'), d = cloud.get('shelf/' + a);
  return d && d.jobs.find(j => j.id === id);
}
const codeOf = seed => S.encode2(S.generate2(seed, 1));

(async () => {
  /* ---------- no database at all, or use('db') resolving null: Play a code still works ---------- */
  for (const how of ['no claude', 'db null']) {
    const cloud = makeCloud(), U = how === 'no claude' ? boot({ ext }) : await viewer(cloud, 'u_alice', { noDb: true });
    await flush();
    U.expect(/data-to="players"><span class="row-title">Play what players made<\/span>[\s\S]*?row-meta">Play from a code</.test(U.index()), how + ': the Community card offers Play from a code');
    U.expect(U.where('data-to="players"') === 'make/Play', how + ': the card sits in Community');
    U.hash('#players');
    U.expect(/id="fp-players-code" data-panel="code">/.test(U.html()) && /id="fp-players-popular" data-panel="popular" hidden>/.test(U.html()), how + ': #players opens on Play a code');
    U.sane(how + ': play a code');
    U.click('fit-tab', { view: 'players', tab: 'fresh' });
    U.expect(/There is no shared list on this page yet\. A job still travels as a code/.test(U.html()), how + ': Browse says why the shared list is not here');
    U.sane(how + ': browse');
    U.click('fit-tab', { view: 'players', tab: 'mine' });
    U.expect(/There is no shared list on this page yet/.test(U.html()), how + ': Your jobs says so too');
    U.sane(how + ': your jobs');
    // Sharing is refused with a reason.
    makeFair(U, 'Offline lights');
    U.expect(/data-act="ply-share" aria-disabled="true" title="There is no shared list on this page yet\. Copy its code instead/.test(U.html()), how + ': Share with players is off, with the reason');
    U.click('ply-share');
    U.expect(/There is no shared list on this page yet/.test(toastText(U)) && !/ply-share-no/.test(U.html()), how + ': pressing it says why and opens nothing');
    // Bad codes, refused politely.
    U.hash('#players');
    U.click('fit-tab', { view: 'players', tab: 'code' });
    const tries = [['', /Paste a job code first/], ['hello there', /not a job code\. A job code starts with KSG1\. or KSL1\./], ['KSG1.AAAA', /damaged\. Copy it again/],
      ['KSG1.' + 'A'.repeat(70000), /too long to be a job/], ['KSL1.e30', /damaged|does not hold together/], ['<script>alert(1)</script>', /not a job code/]];
    for (const [code, re] of tries) {
      U.input('ply-code', code);
      U.click('ply-code-play');
      U.expect(app(U).screen === 'players' && re.test(U.html()), how + ': a bad code is refused: ' + code.slice(0, 20));
      U.expect(!/<script>alert/.test(U.html()), how + ': the pasted text is escaped');
      U.sane(how + ': bad code');
    }
    // An unfair code: a rig that cannot be told apart is refused before it opens.
    const rig = S.generate2(5, 0);
    rig.parts.forEach(p => { p.s = 0; });
    U.input('ply-code', S.encode2(rig));
    U.click('ply-code-play');
    U.expect(['players', 'sigplay'].includes(app(U).screen), how + ': a generated code opens or is refused, never breaks');
    if (app(U).screen === 'sigplay') U.click('sig-leave');
    // A good code plays, as Made by players, and Leave comes back here.
    U.click('fit-tab', { view: 'players', tab: 'code' });
    U.input('ply-code', '  ' + codeOf(11).replace(/(.{40})/g, '$1\n') + '  ');
    U.click('ply-code-play');
    U.expect(app(U).screen === 'sigplay' && /Made by players/.test(U.html()), how + ': a good code (with spaces and line breaks) opens the job');
    U.sane(how + ': playing a code');
    U.expect(solve(U) === 'proven' && !/ply-vote/.test(U.html()), how + ': it plays to Proven; no votes without the shared list');
    U.click('sig-leave');
    U.expect(app(U).screen === 'players', how + ': Leave goes back to Made by players');
    // A deep system code opens on the level screen and comes back.
    const deep = (() => { for (const s of U.sandbox.KaputSignalContent.sets()) for (const j of s.jobs || []) if (j.tree && !U.sandbox.KaputLevels.oneLevel(j.tree)) return U.sandbox.KaputLevels.encode(j.tree); return null; })();
    U.expect(!!deep && /^KSL1\./.test(deep), how + ': found a deep system to code');
    U.click('fit-tab', { view: 'players', tab: 'code' });
    U.input('ply-code', deep);
    U.click('ply-code-play');
    U.expect(app(U).screen === 'treeplay', how + ': a KSL1 code opens on the level screen');
    U.sane(how + ': deep system');
    U.click('tree-leave');
    U.expect(app(U).screen === 'players', how + ': leaving it comes back to Made by players');
    U.expect(!U.saved().x.players || typeof U.saved().x.players === 'object', how + ': nothing odd saved');
    if (how === 'db null') U.expect(cloud.store.size === 0, how + ': nothing written anywhere');
  }

  /* ---------- a slow store, and a refused write ---------- */
  {
    const cloud = makeCloud(), U = await viewer(cloud, 'u_slow', { silent: true });
    browse(U);
    U.expect(/Loading the shared list/.test(U.html()), 'slow: loading at first');
    U.runTimers();
    U.expect(/The shared list is not answering\./.test(U.html()) && U.has('ply-retry'), 'slow: after 10 s it says the list is not answering, with Try again');
    U.sane('slow store');
    U.click('ply-retry');
    U.expect(/Loading the shared list/.test(U.html()), 'slow: Try again subscribes again');
    U.expect(/row-meta">Shared jobs</.test(U.index()), 'slow: the Work card waits quietly');
    const V = await viewer(cloud, 'u_busy', { failWrites: 'resource_exhausted' });
    makeFair(V, 'Busy lights');
    share(V);
    await flush();
    V.expect(/Too many changes at once/.test(toastText(V)), 'a refused write says so in a short toast');
    browse(V);
    V.expect(/No player boards yet/.test(V.html()), 'and the refused job is not shown as shared');
  }

  /* ---------- a finished play the store will not take: kept and sent again when it was only busy (plyPut) ---------- */
  {
    const cloud = makeCloud(), key = 'u_mia/retry001', last = () => cloud.clients[cloud.clients.length - 1];
    cloud.put('shelf/u_mia', { v: 1, jobs: [{ id: 'retry001', code: codeOf(11), title: 'Mia motor', story: 'It hums and then it stops.', skin: 'electric', par: 3, rating: 1200, at: NOW - DAY }] });
    const prove = async U => { browse(U, 'fresh'); U.click('ply-play', { key }); const v = solve(U); await flush(); return v; };
    const thumbs = U => /data-act="ply-vote" data-key="u_mia\/retry001" data-v="1"/.test(U.html());
    // Busy once, then fine: the play is not thrown away, and the second try lands it.
    const R = await viewer(cloud, 'u_once', { failWrites: 'resource_exhausted', failN: 1 }), cR = last();
    R.expect(await prove(R) === 'proven', 'busy once: the board is proven');
    R.expect(cR.writes === 1 && !cloud.get('plays/u_once') && /Too many changes at once/.test(toastText(R)), 'busy once: the first write is refused, and a toast says so');
    R.expect(thumbs(R), 'busy once: the result is kept on this page meanwhile (the thumbs are shown)');
    R.runTimers();
    await flush();
    const pr = (cloud.get('plays/u_once') || { r: {} }).r[key];
    R.expect(cR.writes === 2 && !!pr && pr.s === 1 && pr.p === 1 && pr.st >= 1 && pr.pa > 0, 'busy once: sent again a moment later, the play is on record: solved, proven, its stars');
    R.expect(thumbs(R), 'busy once: and its thumbs are still shown');
    R.sane('result after a play was sent again');
    R.runTimers();
    await flush();
    R.expect(cR.writes === 2, 'busy once: once it is on record nothing more is sent');
    // Busy every time: sent three times in all (PLY_RETRIES is 2), then given up.
    const Z = await viewer(cloud, 'u_always', { failWrites: 'resource_exhausted' }), cZ = last();
    Z.expect(await prove(Z) === 'proven', 'always busy: the board is proven');
    for (let i = 0; i < 5; i++) { Z.runTimers(); await flush(); }
    Z.expect(cZ.writes === 3 && !cloud.get('plays/u_always'), 'always busy: sent again twice, then no more (' + cZ.writes + ' writes)');
    Z.sane('result after a play was given up');
    // Not allowed to write here: that does not pass by itself, so it is said once and not sent again.
    const N = await viewer(cloud, 'u_never', { failWrites: 'invalid_argument' }), cN = last();
    N.expect(await prove(N) === 'proven', 'not allowed: the board is proven');
    N.expect(/The shared list did not take that change/.test(toastText(N)), 'not allowed: a toast says the list did not take the change');
    for (let i = 0; i < 3; i++) { N.runTimers(); await flush(); }
    N.expect(cN.writes === 1 && !cloud.get('plays/u_never'), 'not allowed: the write is not sent again (' + cN.writes + ' write)');
  }

  /* ---------- a full play record: the newest 300 are written, and the play just made is never the one left out ---------- */
  {
    const cloud = makeCloud(), key = 'u_mia/cap00001', HOUR = 3600e3, r = {};
    cloud.put('shelf/u_mia', { v: 1, jobs: [{ id: 'cap00001', code: codeOf(11), title: 'Mia motor', story: 'It hums and then it stops.', skin: 'electric', par: 3, rating: 1200, at: NOW - DAY }] });
    // 300 plays on record, each stamped ahead of this clock, as they read after a device's clock is set back.
    for (let i = 0; i < 300; i++) r['u_old/old' + String(i).padStart(5, '0')] = { s: 1, p: 1, t: 4, st: 2, v: 0, at: NOW + HOUR + i * 1000 };
    cloud.put('plays/u_full', { v: 1, r });
    const F = await viewer(cloud, 'u_full');
    browse(F, 'fresh');
    F.click('ply-play', { key });
    F.expect(solve(F) === 'proven', 'full record: one more board is proven');
    await flush();
    const out = (cloud.get('plays/u_full') || { r: {} }).r, n = Object.keys(out).length;
    F.expect(n === 300, 'full record: a play record keeps at most 300 entries (' + n + ')');
    F.expect(!!out[key] && out[key].s === 1 && out[key].p === 1 && out[key].pa > 0, 'full record: the play just made is among them, though this clock is behind every other play');
    F.expect(!('u_old/old00000' in out) && 'u_old/old00001' in out && 'u_old/old00299' in out, 'full record: the oldest play made room for it, and only that one');
    F.expect(/data-act="ply-vote" data-key="u_mia\/cap00001" data-v="1"/.test(F.html()), 'full record: and the result shows its thumbs');
  }

  /* ---------- sharing a scenario written in Make ---------- */
  const cloud = makeCloud();
  const A = await viewer(cloud, 'u_alice');
  A.expect(/data-to="players"[\s\S]*?row-meta">0 jobs shared</.test(A.index()), 'the Work card counts the shared jobs');
  browse(A);
  A.expect(/No player boards yet\./.test(A.html()) && /data-act="go" data-to="write">Build a scenario</.test(A.html()), 'an empty list points to Write a scenario');
  A.sane('browse, nothing shared');
  A.click('fit-tab', { view: 'players', tab: 'mine' });
  A.expect(/You have not shared a job yet/.test(A.html()) && /data-to="write"/.test(A.html()), 'Your jobs, empty, points to Write a scenario');
  A.hash('#write');
  A.click('fit-tab', { view: 'write', tab: 'check' });
  A.expect(!/data-act="ply-share"/.test(A.html()), 'there is no Share with players until a scenario passes the check');
  const par = makeFair(A, 'Dim headlights <b>now</b>');
  A.expect(par >= 2, 'a fair job from a scenario (par ' + par + ')');
  A.expect(/data-act="ws-json">Copy as JSON<\/button><button class="btn" data-act="ply-share">Share with players</.test(A.html()), 'Share with players sits with the other actions, on');
  A.click('ply-share');
  let h = A.html();
  A.expect(/data-dismissible="ply-share-no"/.test(h) && /<dt>Title<\/dt><dd>Dim headlights &lt;b&gt;now&lt;\/b&gt;<\/dd>/.test(h) && /id="ply-share-shop"[\s\S]*?value="auto" selected/.test(h) &&
    new RegExp('<dt>Par</dt><dd>' + par + '</dd>').test(h) && /Everyone who opens this page will see it, with your name, here and on the Automotive page\./.test(h), 'the sheet shows title, shop, par and who will see it');
  A.sane('share sheet');
  A.click('ply-share-no');
  A.expect(!/ply-share-no/.test(A.html()), 'the share sheet closes by its x');
  A.click('ply-share'); outside(A);
  A.expect(!/ply-share-no/.test(A.html()), 'by a click outside');
  A.click('ply-share'); escape(A);
  A.expect(!/ply-share-no/.test(A.html()) && cloud.store.size === 0, 'and by Escape, sharing nothing');
  share(A);
  await flush();
  let shelf = cloud.get('shelf/u_alice');
  A.expect(shelf && shelf.v === 1 && shelf.jobs.length === 1 && /^[a-z0-9]{8}$/.test(shelf.jobs[0].id) && /^KSG1\./.test(shelf.jobs[0].code) && shelf.jobs[0].par === par &&
    shelf.jobs[0].skin === 'car' && typeof shelf.jobs[0].rating === 'number' && shelf.jobs[0].title === 'Dim headlights <b>now</b>', 'shelf/u_alice holds the job, with its code, par, trade and rating');
  A.expect(/Shared\. It is in Fresh, Board ID [A-Z0-9]{4}-[A-Z0-9]{4}\./.test(toastText(A)), 'a toast says it is shared');
  const keyA = 'u_alice/' + shelf.jobs[0].id, idA = shelf.jobs[0].id;
  // The same job again replaces it rather than doubling it.
  A.click('ply-share');
  A.expect(/You shared this job before: sharing it again updates it\./.test(A.html()), 'sharing the same job again says it updates it');
  A.click('ply-share-yes');
  await flush();
  shelf = cloud.get('shelf/u_alice');
  A.expect(shelf.jobs.length === 1 && shelf.jobs[0].id === idA, 'the same code replaces the job, keeping its id');
  browse(A, 'fresh');
  A.expect(tiles(A).join() === keyA && /by you</.test(A.html()) && !/<b>now<\/b>/.test(A.html()), 'Alice sees her job in Browse, by you, escaped');
  A.sane('browse, one job');

  /* ---------- two more jobs, and Bob plays ---------- */
  cloud.put('shelf/u_carol', { v: 1, jobs: [
    { id: 'xxxxxx01', code: codeOf(21), title: 'Carol crank', story: 'It clicks once and stops.', skin: 'car', par: 4, rating: 1250, at: NOW - 5 * DAY },
    { id: 'yyyyyy01', code: codeOf(22), title: 'Carol pump', story: 'Low pressure upstairs.', skin: 'plumbing', par: 5, rating: 1400, at: NOW - 4 * DAY }] });
  cloud.put('plays/u_dave', { v: 1, r: { 'u_carol/xxxxxx01': { s: 1, p: 0, t: 6, st: 1, v: -1, at: NOW - DAY } } });
  const keyX = 'u_carol/xxxxxx01', keyY = 'u_carol/yyyyyy01';
  const B = await viewer(cloud, 'u_bob');
  browse(B, 'fresh');
  await flush();
  B.expect(tiles(B).length === 3 && /by Alice Ames</.test(B.html()) && /by Carol Cho</.test(B.html()), 'Bob sees three jobs, with names resolved when drawn');
  B.expect(tiles(B).join() === [keyY, keyA, keyX].join(), 'Fresh: the least played first, then the oldest');
  B.expect(!/id="ply-sort"/.test(B.html()) && /data-act="ply-surprise" data-lane="fresh"/.test(B.html()), 'Fresh has no sort, and has Surprise');
  // The details sheet.
  B.click('ply-open', { key: keyA });
  h = B.html();
  B.expect(/data-dismissible="ply-close"/.test(h) && /class="complaint">[^<]{10,}</.test(h) && /<span class="chip">Automotive<\/span>/.test(h) && /<span class="chip">True to life<\/span>/.test(h) &&
    new RegExp('<dt>Par</dt><dd>' + par + '</dd>').test(h) && /data-act="ply-maker" data-id="u_alice">Alice Ames<\/button> · Board ID <b class="ply-bid">[A-Z0-9]{4}-[A-Z0-9]{4}<\/b>/.test(h) && /data-act="ply-play"/.test(h) && !/ply-remove/.test(h),
    'details: the story, trade, difficulty, rating, par, stats, author and Play; no Remove for a player');
  B.sane('details sheet');
  B.click('ply-close');
  B.expect(!/ply-close/.test(B.html()), 'the details sheet closes by its x');
  B.click('ply-open', { key: keyA }); outside(B);
  B.expect(!/ply-close/.test(B.html()), 'by a click outside');
  B.click('ply-open', { key: keyA }); escape(B);
  B.expect(!/ply-close/.test(B.html()) && app(B).screen === 'players', 'and by Escape');
  // Play to Proven.
  B.click('ply-open', { key: keyA });
  B.click('ply-play', { key: keyA });
  B.expect(app(B).screen === 'sigplay' && /<span>Made by players<\/span>/.test(B.html()) && /skin-car/.test(B.html()), 'Play opens the job as Made by players, in its trade');
  B.expect(!/ply-vote|players have tried/.test(B.html()), 'nothing about votes or plays on the bench');
  B.sane('playing a shared job');
  B.expect(solve(B) === 'proven', 'Bob proves it');
  await flush();
  let pb = cloud.get('plays/u_bob');
  B.expect(pb && pb.v === 1 && pb.r[keyA] && pb.r[keyA].s === 1 && pb.r[keyA].p === 1 && pb.r[keyA].st >= 1 && pb.r[keyA].v === 0 && pb.r[keyA].at > 0, 'the play record is written: solved, proven, stars, no vote');
  B.expect(/data-act="ply-vote" data-key="[^"]+" data-v="1" aria-pressed="false"/.test(B.html()) && /You tested a fresh board: 1 of 3 testers so far\./.test(B.html()), 'after the job: thumbs, and the testers so far');
  B.sane('shared job result');
  const C = await viewer(cloud, 'u_carol');
  browse(C);
  C.click('ply-open', { key: keyA }); C.click('ply-play', { key: keyA });
  C.expect(solve(C) === 'proven', 'Carol proves it too');
  await flush();
  browse(B, 'fresh');
  B.expect(tiles(B).join() === [keyY, keyX, keyA].join(), 'Fresh updates: two plays put it last');
  // Votes: up, then down, then off.
  B.hash('#sigplay');
  B.click('ply-vote', { key: keyA, v: 1 });
  await flush();
  B.expect(cloud.get('plays/u_bob').r[keyA].v === 1 && /data-v="1" aria-pressed="true"/.test(B.html()), 'thumbs up is written and shown pressed');
  B.hash('#sigplay');
  B.click('ply-vote', { key: keyA, v: -1 });
  await flush();
  B.expect(cloud.get('plays/u_bob').r[keyA].v === -1, 'thumbs down replaces it');
  B.hash('#sigplay');
  B.click('ply-vote', { key: keyA, v: -1 });
  await flush();
  pb = cloud.get('plays/u_bob');
  B.expect(pb.r[keyA].v === 0 && pb.r[keyA].p === 1, 'pressing it again takes the vote back, keeping the result');
  B.click('sig-leave');
  B.expect(app(B).screen === 'players', 'Leave goes back to Made by players');
  B.expect(/aria-label="Stars: \d of 3"/.test(B.html()), 'the tile shows Bob his stars');

  /* ---------- forty more jobs: search, filters, every sort, paging ---------- */
  const SKINS = ['car', 'electric', 'plumbing', 'network'];
  for (let a = 0; a < 5; a++) {
    const jobs = [];
    for (let i = 0; i < 8; i++) {
      const k = a * 8 + i;
      jobs.push({ id: 'fake' + String(k).padStart(4, '0'), code: 'KSG1.fake' + k, title: 'Fake job ' + k, story: k % 5 === 0 ? 'A zebra in the works.' : 'It stopped.', skin: SKINS[k % 4],
        par: 3 + (k % 5), rating: k % 9 === 4 ? null : 700 + ((k * 37) % 900), at: NOW - (k + 1) * 3600e3 });
    }
    cloud.put('shelf/u_f' + a, { v: 1, jobs });
  }
  for (let p = 0; p < 10; p++) {
    const r = {};
    for (let k = 0; k < 40; k++) if ((k * 7 + p * 3) % 5 < 2 + (k % 3)) r['u_f' + Math.floor(k / 8) + '/fake' + String(k).padStart(4, '0')] = { s: (k + p) % 2, p: (k + p) % 3 === 0 ? 1 : 0, t: 5, st: 1, v: [1, -1, 0][(k + p) % 3], at: NOW - ((k * p) % 12) * DAY };
    cloud.put('plays/u_p' + p, { v: 1, r });
  }
  await flush();
  browse(B);
  B.click('ply-clear');
  const allJobs = [];
  for (const [p, body] of cloud.store) if (p.startsWith('shelf/')) JSON.parse(body).jobs.forEach(j => allJobs.push(Object.assign({ key: p.slice(6) + '/' + j.id }, j)));
  const ag = aggregates(cloud), popular = k => ag(k).plays >= 3;
  const nPop = allJobs.filter(j => popular(j.key)).length, nFresh = 43 - nPop;
  B.expect(allJobs.length === 43 && nPop >= 13 && nFresh >= 1, 'the fake list has both lanes (' + nPop + ' popular, ' + nFresh + ' fresh)');
  B.expect(total(B) === nPop && new RegExp('<span class="chip">1–6 of ' + nPop + '</span>').test(B.html()), 'Popular: the boards three players have tried, six to a page');
  B.sane('popular, 43 jobs');
  browse(B, 'fresh');
  B.expect(total(B) === nFresh && /New boards\. Each needs 3 players/.test(B.html()), 'Fresh: the rest, with what Fresh means');
  const fresh = allTiles(B), fp = fresh.map(k => ag(k).plays);
  B.expect(fresh.every(k => !popular(k)) && fp.every((n, i) => !i || fp[i - 1] <= n), 'Fresh: the least played first');
  B.sane('fresh, 43 jobs');
  browse(B);
  // The page's difficulty: the proven rate once five have played, else the rating.
  const rateOf = k => ag(k).plays >= 5 ? ag(k).proven / ag(k).plays : null;
  const hardOf = k => { const r = rateOf(k), j = shelfJob(cloud, k); return r !== null ? 1 - r : j.rating === null || j.rating === undefined ? null : Math.max(0, Math.min(1, (j.rating - 400) / 2000)); };
  const diffOf = k => { const r = rateOf(k), j = shelfJob(cloud, k); if (r !== null) return r >= 0.5 ? 'easy' : r >= 0.25 ? 'medium' : r >= 0.08 ? 'hard' : 'expert'; const x = j.rating; return x === null || x === undefined ? '' : x < 1000 ? 'easy' : x < 1300 ? 'medium' : 'hard'; };
  const sunk = k => { const x = ag(k), n = x.up + x.down; return popular(k) && n >= 5 && x.up < n / 4 ? 1 : 0; };
  const meta = key => { const j = shelfJob(cloud, key), x = ag(key); return { j, x, top: (x.up + 1) / (x.up + x.down + 2) }; };
  const ORDER = { top: k => meta(k).top, played: k => ag(k).plays, trending: k => ag(k).trend, new: k => meta(k).j.pub || meta(k).j.at, hard: hardOf, easy: hardOf };
  for (const sort of Object.keys(ORDER)) {
    B.change('ply-sort', { value: sort });
    const keys = allTiles(B), vals = keys.map(ORDER[sort]), sk = keys.map(sunk);
    let ok = keys.length === nPop && new Set(keys).size === nPop;
    for (let i = 1; i < vals.length && ok; i++) {
      const a = vals[i - 1], b = vals[i];
      if (sk[i - 1] !== sk[i]) { ok = sk[i - 1] < sk[i]; continue; }          // sunk boards go last
      if (sort === 'hard' || sort === 'easy') { if (a === null && b !== null) ok = false; else if (a !== null && b !== null) ok = sort === 'hard' ? a >= b - 1e-12 : a <= b + 1e-12; }
      else ok = a >= b - 1e-12;
    }
    B.expect(ok, 'sort ' + sort + ': every page in order, sunk boards last, each job once');
  }
  B.change('ply-sort', { value: 'top' });
  B.click('ply-page', { d: 1 });
  B.expect(new RegExp('<span class="chip">7–12 of ' + nPop + '</span>').test(B.html()) && /data-act="ply-page" data-d="-1">Earlier/.test(B.html()), 'Later shows the next page, and Earlier is on');
  B.click('ply-page', { d: -1 });
  B.expect(new RegExp('1–6 of ' + nPop).test(B.html()) && /data-act="ply-page" data-d="-1" disabled>Earlier/.test(B.html()), 'Earlier goes back; on the first page it is off');
  for (let k = 0; k < 9; k++) B.click('ply-page', { d: 1 });
  B.expect(/data-d="1" disabled>Later/.test(B.html()), 'the last page; Later stops there');
  // Search: title, story, the maker's name or a label, in any case, across both lanes.
  B.input('ply-q', 'FAKE JOB 1');
  B.expect(total(B) === 11 && B.html().includes('value="FAKE JOB 1"'), 'search by title, any case, both lanes (11)');
  B.input('ply-q', 'zebra');
  B.expect(total(B) === 8, 'search by story (8)');
  B.input('ply-q', 'carol cho');
  B.expect(total(B) === 2 && tiles(B).every(k => k.startsWith('u_carol/')), 'search by the maker\'s name');
  B.input('ply-q', 'nothing like this');
  B.expect(/Nothing matches\./.test(B.html()) && /data-act="ply-clear">Clear filters</.test(B.html()), 'no match: Nothing matches, with Clear filters');
  B.sane('nothing matches');
  B.click('ply-clear');
  B.expect(total(B) === nPop && !B.html().includes('value="nothing'), 'Clear filters clears the search too');
  // The filters sheet.
  B.click('ply-filters');
  h = B.html();
  B.expect(/data-dismissible="ply-filters-close"/.test(h) && ['', 'auto', 'electrical', 'plumbing', 'computers'].every(s => /id="ply-fs-shop"[^]*?<\/select>/.exec(h)[0].includes('value="' + s + '"')) && !/value="money"/.test(h) &&
    /id="ply-fs-diff"[^]*?value="expert"/.test(h) && /id="ply-fs-status"[^]*?value="unproven"/.test(h) && /id="ply-fs-tag"[^]*?value="herring"/.test(h) && /id="ply-fs-rate"/.test(h) && /id="ply-fs-len"/.test(h), 'the filters sheet: trades present, labels, difficulty, status');
  B.sane('filters sheet');
  B.click('ply-filters-close');
  B.expect(!/ply-filters-close/.test(B.html()), 'the filters sheet closes by its x');
  B.click('ply-filters'); outside(B);
  B.expect(!/ply-filters-close/.test(B.html()), 'by a click outside');
  B.click('ply-filters'); escape(B);
  B.expect(!/ply-filters-close/.test(B.html()), 'and by Escape');
  const count = (f, lane) => allJobs.filter(j => (lane === 'fresh' ? !popular(j.key) : popular(j.key)) && f(j)).length;
  B.click('ply-f', { k: 'shop', v: 'plumbing' });
  B.expect(total(B) === count(j => j.skin === 'plumbing') && /Filters · 1/.test(B.html()) && /<span class="chip">Home plumbing<\/span> <button class="link" data-act="ply-clear">/.test(B.html()), 'filter by trade');
  B.click('ply-f', { k: 'shop', v: '' });
  for (const d of ['easy', 'medium', 'hard', 'expert']) {
    B.click('ply-f', { k: 'diff', v: d });
    const n = count(j => diffOf(j.key) === d);
    B.expect(n ? total(B) === n : /Nothing matches\./.test(B.html()), 'filter by difficulty: ' + d + ' (' + n + ')');
  }
  B.click('ply-f', { k: 'diff', v: 'all' });
  B.click('ply-f', { k: 'status', v: 'unproven' });
  B.expect(total(B) === count(j => !ag(j.key).proven) || (!count(j => !ag(j.key).proven) && /Nothing matches/.test(B.html())), 'status Nobody proved');
  browse(B, 'fresh');
  B.click('ply-f', { k: 'status', v: 'solved' });
  B.expect(tiles(B).join() === keyA, 'status Solved: the job Bob proved, still fresh');
  B.click('ply-f', { k: 'status', v: 'open' });
  B.expect(/Nothing matches\./.test(B.html()), 'status Not solved: none');
  B.click('ply-f', { k: 'status', v: 'new' });
  B.expect(total(B) === count(j => j.key !== keyA, 'fresh'), 'status New to you: the other fresh ones');
  B.click('ply-f', { k: 'shop', v: 'auto' }); B.click('ply-f', { k: 'diff', v: 'hard' });
  const nc = count(j => j.skin === 'car' && diffOf(j.key) === 'hard' && j.key !== keyA, 'fresh');
  B.expect((nc ? total(B) === nc : /Nothing matches/.test(B.html())) && /Filters · 3/.test(B.html()), 'filters combine');
  B.expect(B.saved().x.players.shop === 'auto' && B.saved().x.players.diff === 'hard' && B.saved().x.players.status === 'new', 'the filters are remembered in save.x.players');
  B.click('ply-clear');
  // Every tab, with a full list.
  for (const tab of ['fresh', 'popular', 'leaders', 'mine', 'code']) { B.click('fit-tab', { view: 'players', tab }); B.sane('43 jobs, tab ' + tab); }
  B.click('fit-tab', { view: 'players', tab: 'popular' });
  /* ---------- Your jobs and Unpublish ---------- */
  A.hash('#players');
  A.click('fit-tab', { view: 'players', tab: 'mine' });
  await flush();
  h = A.html();
  A.expect(/1 of 12 shared/.test(h) && /class="link ply-mine-t" data-act="ply-open" data-key="[^"]+">Dim headlights &lt;b&gt;now&lt;\/b&gt;/.test(h) && /Fresh · 2\/3<\/span> 2 players · 100% proven · 👍 0 👎 0 · \d+ pts/.test(h) && /data-act="ply-unpub"/.test(h), 'Your jobs: the job with its stats and Unpublish');
  A.sane('your jobs');
  A.click('ply-unpub', { key: keyA });
  A.expect(/data-dismissible="ply-unpub-no"/.test(A.html()) && /Unpublish this job\?/.test(A.html()), 'Unpublish asks first, in a sheet');
  A.sane('unpublish sheet');
  A.click('ply-unpub-no');
  A.expect(!/ply-unpub-no/.test(A.html()), 'the sheet closes by its x');
  A.click('ply-unpub', { key: keyA }); outside(A);
  A.expect(!/ply-unpub-no/.test(A.html()), 'by a click outside');
  A.click('ply-unpub', { key: keyA }); escape(A);
  A.expect(!/ply-unpub-no/.test(A.html()) && cloud.get('shelf/u_alice').jobs.length === 1, 'and by Escape, removing nothing');

  /* ---------- moderation: the owner can remove another person's job ---------- */
  const O = await viewer(cloud, 'u_owner', { owner: true });
  browse(O);
  O.click('ply-open', { key: keyX });
  O.expect(/data-act="ply-remove" data-key="u_carol\/xxxxxx01">Remove</.test(O.html()), 'the owner sees Remove on another person\'s job');
  O.click('ply-remove', { key: keyX });
  O.expect(/Remove this job for everyone\?/.test(O.html()) && /data-dismissible="ply-arm-no"/.test(O.html()), 'Remove asks first');
  escape(O);
  O.expect(/data-dismissible="ply-close"/.test(O.html()) && !/ply-arm-no/.test(O.html()), 'Escape closes the question, not the sheet');
  O.click('ply-remove', { key: keyX }); O.click('ply-remove-yes', { key: keyX });
  await flush();
  O.expect(cloud.get('shelf/u_carol').jobs.map(j => j.id).join() === 'yyyyyy01', 'removing it rewrites that shelf without the job');
  browse(B);
  { const all = bothLanes(B); B.expect(!all.includes(keyX) && all.length === 42, 'and it is gone for everyone'); }

  // Unpublish for real.
  A.click('ply-unpub', { key: keyA }); A.click('ply-unpub-yes', { key: keyA });
  await flush();
  A.expect(cloud.get('shelf/u_alice').jobs.length === 0 && /You have not shared a job yet/.test(A.html()), 'Unpublish takes the job off her shelf');
  browse(B);
  { const all = bothLanes(B); B.expect(!all.includes(keyA) && all.length === 41, 'Bob no longer finds it'); }
  B.expect(cloud.get('plays/u_bob').r[keyA].p === 1, 'and his result stays in his record');

  /* ---------- a hostile shelf never breaks a screen and never shows unescaped ---------- */
  const big = '<script>alert(1)</script><img src=x onerror=alert(2)>'.repeat(400);
  cloud.put('shelf/u_evil', '{"v": 1, "__proto__": {"polluted": 1}, "jobs": [' +
    '{"id": "evil0001", "code": "KSG1.AAAA", "title": ' + JSON.stringify(big) + ', "story": ' + JSON.stringify(big) + ', "skin": "__proto__", "par": "x", "rating": 1e99, "at": -5},' +
    '{"id": "evil0002", "code": "KSG1.!!!", "title": "bad code chars"}, {"id": "<b>x</b>", "code": "KSG1.AAAA"}, {"id": "evil0003", "code": 5}, null, 7, "str", [1, 2],' +
    '{"__proto__": {"x": 1}, "id": "evil0004", "code": "KSG1.QUJD", "title": {"toString": 1}, "story": ["a"], "skin": "constructor", "par": -3, "rating": "1200", "at": "now"},' +
    '{"id": "evil0001", "code": "KSG1.dup", "title": "duplicate id"}]}');
  cloud.put('shelf/u_evil2', '{"v": 1, "jobs": "lots"}');
  cloud.put('shelf/u_evil3', '{"v": 2, "jobs": [{"id": "future01", "code": "KSG1.AAAA", "title": "From a later version"}]}');
  cloud.put('shelf/__proto__', '{"v": 1, "jobs": [{"id": "proto001", "code": "KSG1.AAAA", "title": "proto doc"}]}');
  cloud.put('shelf/u_evil4', JSON.stringify({ v: 1, jobs: Array.from({ length: 5000 }, (x, i) => ({ id: 'many' + String(i).padStart(4, '0'), code: 'KSG1.m' + i, title: 'Many ' + i })) }));
  cloud.put('plays/u_evil', '{"v": 1, "r": {"__proto__": {"s": 1}, "u_evil/evil0001": {"s": "yes", "p": 7, "t": -1, "st": 99, "v": 5, "at": "x"}, "nope": 3, "u_evil/evil0004": {"v": -1, "at": 1e300}, "a/b/c": {"v": 1}}}');
  cloud.put('plays/u_evil2', '{"r": "none"}');
  await flush();
  browse(B);
  const proto = () => vm.runInContext('({}).polluted === undefined && ({}).x === undefined && ({}).s === undefined', B.sandbox) && ({}).polluted === undefined;
  h = B.html();
  B.expect(!/<script|<img src=x|onerror=alert\(2\)>/.test(h) && proto(), 'hostile shelf: nothing unescaped, nothing reaches Object.prototype');
  B.input('ply-q', 'alert');
  B.expect(tiles(B).join() === 'u_evil/evil0001' && /&lt;script&gt;alert\(1\)/.test(B.html()) && !/<script/.test(B.html()), 'hostile shelf: the job with a script title shows as text, cut short');
  B.click('ply-open', { key: 'u_evil/evil0001' });
  h = B.html();
  B.expect(/This code does not make a playable job\./.test(h) && /data-act="ply-play" data-key="u_evil\/evil0001" disabled>/.test(h) && !/<script/.test(h) && /<span class="chip">Home electrical<\/span>/.test(h), 'hostile shelf: a broken code cannot be played; a bad trade falls back');
  B.sane('hostile details');
  B.click('ply-play', { key: 'u_evil/evil0001' });
  B.expect(app(B).screen === 'players' && /damaged/.test(toastText(B)), 'hostile shelf: Play on a broken code says so and stays');
  B.click('ply-close');
  B.input('ply-q', '');
  { const all = bothLanes(B); B.expect(!/bad code chars|duplicate id|From a later version|proto doc/.test(B.html()) && all.length === 41 + 2 + 12, 'hostile shelf: bad jobs, other versions and bad doc ids are skipped; 12 at most per shelf (' + all.length + ')'); }
  browse(B);
  B.input('ply-q', 'many');
  B.expect(total(B) === 12, 'hostile shelf: a shelf of 5000 shows 12');
  B.click('ply-clear');
  for (const sort of Object.keys(ORDER)) { B.change('ply-sort', { value: sort }); B.sane('hostile, sort ' + sort); }
  for (const tab of ['fresh', 'popular', 'leaders', 'mine', 'code']) { B.click('fit-tab', { view: 'players', tab }); B.sane('hostile, tab ' + tab); }
  B.click('fit-tab', { view: 'players', tab: 'popular' });
  B.expect(/row-meta">\d+ (fresh to test|jobs shared)</.test(B.index()), 'hostile shelf: the Work card still counts');
  B.change('ply-sort', { value: 'top' });

  /* ---------- the 12-job cap ---------- */
  cloud.put('shelf/u_alice', { v: 1, jobs: Array.from({ length: 12 }, (x, i) => ({ id: 'cap' + String(i).padStart(5, '0'), code: 'KSG1.cap' + i, title: 'Cap ' + i, story: '', skin: 'car', par: 3, rating: 900, at: NOW - 2 * DAY })) });
  await flush();
  makeFair(A, 'One too many');
  A.click('ply-share');
  A.expect(/You already share 12 jobs, the most there is room for\./.test(A.html()) && !/ply-share-yes/.test(A.html()), 'the sheet says the shelf is full, with no Yes');
  A.click('ply-share-yes');
  await flush();
  A.expect(/You already share 12 jobs/.test(toastText(A)) && cloud.get('shelf/u_alice').jobs.length === 12, 'and sharing anyway is refused: still 12');
  A.hash('#players'); A.click('fit-tab', { view: 'players', tab: 'mine' });
  A.expect(/12 of 12 shared/.test(A.html()) && /<span class="chip">1–6 of 12<\/span>/.test(A.html()), 'Your jobs pages twelve jobs');
  A.sane('your jobs, full');

  /* ---------- a deep system on the shelf: played on the level screen, recorded when it ends ---------- */
  const deep = (() => { for (const s of B.sandbox.KaputSignalContent.sets()) for (const j of s.jobs || []) if (j.tree && !B.sandbox.KaputLevels.oneLevel(j.tree)) return B.sandbox.KaputLevels.encode(j.tree); return null; })();
  cloud.put('shelf/u_carol', { v: 1, jobs: cloud.get('shelf/u_carol').jobs.concat([{ id: 'deep0001', code: deep, title: 'Deep one', story: 'All of it.', skin: 'car', par: 6, rating: 1500, at: NOW }]) });
  await flush();
  browse(B);
  B.click('ply-open', { key: 'u_carol/deep0001' });
  B.expect(/<span class="chip">Whole machine · \d+ boards[^<]*<\/span>/.test(B.html()), 'a deep system says so in its details, with its boards');
  B.click('ply-play', { key: 'u_carol/deep0001' });
  B.expect(app(B).screen === 'treeplay', 'it plays on the level screen');
  const tg = app(B).tree;
  tg.G.solved = true; tg.G.verdict = 'proven';
  B.sandbox.__treeFinish(tg);
  await flush();
  B.sandbox.__render();
  B.explain(true);                                   // the customer's question comes first (src/ext/framing.js)
  B.expect(cloud.get('plays/u_bob').r['u_carol/deep0001'] && cloud.get('plays/u_bob').r['u_carol/deep0001'].p === 1, 'its result goes on the shared record');
  B.expect(/data-act="ply-vote" data-key="u_carol\/deep0001"/.test(B.html()), 'and its result has the thumbs');
  B.sane('deep system result');
  B.click('tree-leave');
  B.expect(app(B).screen === 'players', 'leaving it comes back to Made by players');

  // A whole machine written as a scenario is shared as its own code, and plays for someone else.
  const W = await viewer(cloud, 'u_wendy');
  W.hash('#write');
  W.click('fit-tab', { view: 'write', tab: 'text' });
  W.input('ws-text', require('../src/sheet.js').EXAMPLE);
  W.click('ws-check');
  W.expect(/A whole machine: 2 boards/.test(W.html()) && /data-act="ply-share">Share with players</.test(W.html()), 'a whole machine can be shared with players');
  W.click('ply-share');
  W.expect(/<dt>What<\/dt><dd>A whole machine, 2 boards<\/dd>/.test(W.html()), 'the share sheet says it is a whole machine');
  W.sane('share sheet, machine');
  W.click('ply-tag', { v: 'big' });
  W.click('ply-share-yes');
  await flush();
  const wj = (cloud.get('shelf/u_wendy') || { jobs: [] }).jobs;
  W.expect(wj.length === 1 && /^KSL1\./.test(wj[0].code) && wj[0].title === 'Pump will not run' && wj[0].rating === null, 'it goes on the shelf as a deep-system code');
  browse(B);
  B.click('ply-play', { key: 'u_wendy/' + (wj[0] || {}).id });
  B.expect(app(B).screen === 'treeplay', 'and another player can open it');
  B.click('tree-leave');

  B.done('players');   // the cap of 300 plays a record is tested above, on a full record
})().catch(e => { console.log('  FAIL: threw ' + (e && e.stack)); process.exit(1); });
