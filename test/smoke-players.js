/* Made by players (src/ext/svc-players.js): the shared list on a fake runtime database. A fake `claude` global
   implements the parts of claude.use('db') and claude.use('user') the page calls, modeled on the capability's d.ts:
   one in-memory store keyed by path, collection listeners fed after each write, and several viewers on one store.
   Covers: no database (Play a code still works), sharing a scenario from Make, browsing, search, filters, every sort,
   paging, the details sheet, playing to Proven and the play record, votes, Your jobs and Unpublish, moderation, a
   hostile shelf, bad codes, the 12-job cap, a slow store, a refused write and a deep system. Build first. */
'use strict';
const vm = require('vm');
const { boot } = require('./harness.js');
const S = require('../src/signal.js');

const ext = 'window.__app = function () { return app; }; window.__render = render; window.__treeFinish = treeFinish;';
const flush = async () => { for (let i = 0; i < 10; i++) await new Promise(r => setImmediate(r)); };
const outside = U => U.handlers.click({ target: { closest: () => null } });
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const toastText = U => (U.els.toast && U.els.toast.textContent) || '';
const app = U => U.sandbox.__app();
const NOW = Date.now(), DAY = 864e5;

/* ---------- the fake runtime ---------- */
function makeCloud() {
  const store = new Map(), clients = [];
  const people = { u_alice: 'Alice Ames', u_bob: 'Bob Brook', u_carol: 'Carol Cho', u_owner: 'Olive Owner' };
  const collOf = p => p.split('/')[0];
  function snap(coll, lim) {
    const docs = [...store.keys()].filter(p => p.split('/').length === 2 && collOf(p) === coll).sort().slice(0, lim).map(p => {
      const body = store.get(p);
      return { id: p.split('/')[1], exists: true, data: () => JSON.parse(body), metadata: { fromCache: false, hasPendingWrites: false } };
    });
    return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } };
  }
  function fire(coll) { Promise.resolve().then(() => clients.forEach(c => c.subs.filter(s => s.coll === coll && !s.dead).forEach(s => s.next(snap(coll, s.lim))))); }
  function put(path, body) { store.set(path, typeof body === 'string' ? body : JSON.stringify(body)); fire(collOf(path)); }
  function client(uid, opts) {
    opts = opts || {};
    const c = { uid, subs: [], writes: 0 };
    clients.push(c);
    function query(coll, lim) {
      return {
        where() { return query(coll, lim); }, orderBy() { return query(coll, lim); }, limit: n => query(coll, n),
        get: () => Promise.resolve(snap(coll, lim || 1000)),
        onSnapshot(next, err) {
          const s = { coll, lim: lim || 1000, next, err, dead: false };
          c.subs.push(s);
          if (!opts.silent) Promise.resolve().then(() => { if (!s.dead) next(snap(coll, s.lim)); });
          return () => { s.dead = true; };
        }
      };
    }
    const db = {
      collection(path) { if (path.split('/').length % 2 !== 1) throw new TypeError('a collection path has an odd number of segments'); return Object.assign(query(path, 0), { path, doc: id => db.doc(path + '/' + id) }); },
      doc(path) {
        const seg = path.split('/');
        if (seg.length % 2 !== 0 || seg.some(x => !/^[A-Za-z0-9_.~:@+-]+$/.test(x))) throw new TypeError('bad document path');
        const allowed = () => ['shelf', 'plays'].includes(seg[0]) && (seg[1] === uid || opts.owner);
        return {
          id: seg[seg.length - 1], path,
          get: () => Promise.resolve(store.has(path) ? { id: seg[1], exists: true, data: () => JSON.parse(store.get(path)), metadata: {} } : { id: seg[1], exists: false, data: () => undefined, metadata: {} }),
          set(body) {
            c.writes++;
            if (opts.failWrites) return Promise.reject({ code: opts.failWrites, message: 'refused' });
            if (!allowed() || !body || typeof body !== 'object' || Array.isArray(body)) return Promise.reject({ code: 'invalid_argument', message: 'not allowed' });
            put(path, JSON.stringify(body));
            return Promise.resolve();
          },
          delete() { if (!allowed()) return Promise.reject({ code: 'invalid_argument', message: 'no' }); store.delete(path); fire(seg[0]); return Promise.resolve(); }
        };
      }
    };
    const user = {
      id: () => Promise.resolve(uid), isOwner: () => Promise.resolve(!!opts.owner), canEdit: () => Promise.resolve(!!opts.owner), can: () => Promise.resolve(null),
      profiles: ids => Promise.resolve(Object.fromEntries([].concat(ids).map(i => [i, { id: i, name: people[i] || '', avatarUrl: 'data:,', color: '#888', email: null, isMe: i === uid, guest: false, roles: null }])))
    };
    c.claude = { use: name => Promise.resolve(name === 'db' ? (opts.noDb ? null : db) : name === 'user' ? (opts.noDb ? null : user) : null) };
    return c;
  }
  return { store, put, client, get: p => (store.has(p) ? JSON.parse(store.get(p)) : null), clients };
}

/* ---------- helpers ---------- */
async function viewer(cloud, uid, opts) {
  const c = cloud.client(uid, opts), U = boot({ globals: { claude: c.claude }, ext });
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
const browse = U => { U.hash('#players'); U.click('fit-tab', { view: 'players', tab: 'browse' }); };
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
      const e = r[k]; if (!e || typeof e !== 'object') continue;
      const a = agg[k] = agg[k] || { plays: 0, up: 0, down: 0, trend: 0 };
      a.plays++; if (e.v === 1) a.up++; if (e.v === -1) a.down++; if (e.at >= Date.now() - 7 * DAY) a.trend++;
    }
  }
  return k => agg[k] || { plays: 0, up: 0, down: 0, trend: 0 };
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
    U.expect(/data-to="players"><span class="row-title">Made by players<\/span>[\s\S]*?row-meta">Play from a code</.test(U.index()), how + ': the Work card offers Play from a code');
    U.expect(U.where('data-to="players"') === 'work/Challenges', how + ': the card sits in Work, Challenges');
    U.hash('#players');
    U.expect(/id="fp-players-code" data-panel="code">/.test(U.html()) && /id="fp-players-browse" data-panel="browse" hidden>/.test(U.html()), how + ': #players opens on Play a code');
    U.sane(how + ': play a code');
    U.click('fit-tab', { view: 'players', tab: 'browse' });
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
      ['KSG1.' + 'A'.repeat(13000), /too long to be a job/], ['KSL1.e30', /damaged|does not hold together/], ['<script>alert(1)</script>', /not a job code/]];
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
    V.click('ply-share');
    V.click('ply-share-yes');
    await flush();
    V.expect(/Too many changes at once/.test(toastText(V)), 'a refused write says so in a short toast');
    browse(V);
    V.expect(/Nothing is shared yet/.test(V.html()), 'and the refused job is not shown as shared');
  }

  /* ---------- sharing a scenario written in Make ---------- */
  const cloud = makeCloud();
  const A = await viewer(cloud, 'u_alice');
  A.expect(/data-to="players"[\s\S]*?row-meta">0 jobs shared</.test(A.index()), 'the Work card counts the shared jobs');
  browse(A);
  A.expect(/Nothing is shared yet\./.test(A.html()) && /data-act="go" data-to="write">Write a scenario</.test(A.html()), 'an empty list points to Write a scenario');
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
  A.expect(/data-dismissible="ply-share-no"/.test(h) && /<dt>Title<\/dt><dd>Dim headlights &lt;b&gt;now&lt;\/b&gt;<\/dd>/.test(h) && /<dt>Kind<\/dt><dd>Car<\/dd>/.test(h) &&
    new RegExp('<dt>Par</dt><dd>' + par + '</dd>').test(h) && /Everyone who opens this page will see it, with your name\./.test(h), 'the sheet shows title, shop, par and who will see it');
  A.sane('share sheet');
  A.click('ply-share-no');
  A.expect(!/ply-share-no/.test(A.html()), 'the share sheet closes by its x');
  A.click('ply-share'); outside(A);
  A.expect(!/ply-share-no/.test(A.html()), 'by a click outside');
  A.click('ply-share'); escape(A);
  A.expect(!/ply-share-no/.test(A.html()) && cloud.store.size === 0, 'and by Escape, sharing nothing');
  A.click('ply-share'); A.click('ply-share-yes');
  await flush();
  let shelf = cloud.get('shelf/u_alice');
  A.expect(shelf && shelf.v === 1 && shelf.jobs.length === 1 && /^[a-z0-9]{8}$/.test(shelf.jobs[0].id) && /^KSG1\./.test(shelf.jobs[0].code) && shelf.jobs[0].par === par &&
    shelf.jobs[0].skin === 'car' && typeof shelf.jobs[0].rating === 'number' && shelf.jobs[0].title === 'Dim headlights <b>now</b>', 'shelf/u_alice holds the job, with its code, par, trade and rating');
  A.expect(/Shared\. It is in Made by players\./.test(toastText(A)), 'a toast says it is shared');
  const keyA = 'u_alice/' + shelf.jobs[0].id, idA = shelf.jobs[0].id;
  // The same job again replaces it rather than doubling it.
  A.click('ply-share');
  A.expect(/You shared this job before: sharing it again updates it\./.test(A.html()), 'sharing the same job again says it updates it');
  A.click('ply-share-yes');
  await flush();
  shelf = cloud.get('shelf/u_alice');
  A.expect(shelf.jobs.length === 1 && shelf.jobs[0].id === idA, 'the same code replaces the job, keeping its id');
  browse(A);
  A.expect(tiles(A).join() === keyA && /by you</.test(A.html()) && !/<b>now<\/b>/.test(A.html()), 'Alice sees her job in Browse, by you, escaped');
  A.sane('browse, one job');

  /* ---------- two more jobs, and Bob plays ---------- */
  cloud.put('shelf/u_carol', { v: 1, jobs: [
    { id: 'xxxxxx01', code: codeOf(21), title: 'Carol crank', story: 'It clicks once and stops.', skin: 'car', par: 4, rating: 1250, at: NOW - 5 * DAY },
    { id: 'yyyyyy01', code: codeOf(22), title: 'Carol pump', story: 'Low pressure upstairs.', skin: 'plumbing', par: 5, rating: 1400, at: NOW - 4 * DAY }] });
  cloud.put('plays/u_dave', { v: 1, r: { 'u_carol/xxxxxx01': { s: 1, p: 0, t: 6, st: 1, v: -1, at: NOW - DAY } } });
  const keyX = 'u_carol/xxxxxx01', keyY = 'u_carol/yyyyyy01';
  const B = await viewer(cloud, 'u_bob');
  browse(B);
  await flush();
  B.expect(tiles(B).length === 3 && /by Alice Ames</.test(B.html()) && /by Carol Cho</.test(B.html()), 'Bob sees three jobs, with names resolved when drawn');
  B.change('ply-sort', { value: 'played' });
  B.expect(tiles(B)[0] === keyX, 'Most played: the job with a play comes first');
  B.change('ply-sort', { value: 'top' });
  B.expect(tiles(B)[2] === keyX, 'Top rated: the job with a thumbs down comes last');
  // The details sheet.
  B.click('ply-open', { key: keyA });
  h = B.html();
  B.expect(/data-dismissible="ply-close"/.test(h) && /class="complaint">[^<]{10,}</.test(h) && /<span class="chip">Car<\/span>/.test(h) && /<span class="chip">Rated \d+<\/span>/.test(h) &&
    new RegExp('<dt>Par</dt><dd>' + par + '</dd>').test(h) && /<dt>Made by<\/dt><dd>Alice Ames<\/dd>/.test(h) && /data-act="ply-play"/.test(h) && !/ply-remove/.test(h),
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
  B.expect(/data-act="ply-vote" data-key="[^"]+" data-v="1" aria-pressed="false"/.test(B.html()) && /1 player has tried it\./.test(B.html()), 'after the job: thumbs, and how many have tried it');
  B.sane('shared job result');
  const C = await viewer(cloud, 'u_carol');
  browse(C);
  C.click('ply-open', { key: keyA }); C.click('ply-play', { key: keyA });
  C.expect(solve(C) === 'proven', 'Carol proves it too');
  await flush();
  browse(B);
  B.change('ply-sort', { value: 'played' });
  B.expect(tiles(B)[0] === keyA, 'Most played updates: two plays put it first');
  // Votes: up, then down, then off.
  B.hash('#sigplay');
  B.click('ply-vote', { key: keyA, v: 1 });
  await flush();
  B.expect(cloud.get('plays/u_bob').r[keyA].v === 1 && /data-v="1" aria-pressed="true"/.test(B.html()), 'thumbs up is written and shown pressed');
  browse(B); B.change('ply-sort', { value: 'top' });
  B.expect(tiles(B)[0] === keyA, 'Top rated updates: thumbs up puts it first');
  B.hash('#sigplay');
  B.click('ply-vote', { key: keyA, v: -1 });
  await flush();
  B.expect(cloud.get('plays/u_bob').r[keyA].v === -1, 'thumbs down replaces it');
  browse(B);
  B.expect(tiles(B).join() === [keyY, keyA, keyX].join(), 'Top rated: down puts it below the unvoted job, above the one with fewer plays');
  B.hash('#sigplay');
  B.click('ply-vote', { key: keyA, v: -1 });
  await flush();
  pb = cloud.get('plays/u_bob');
  B.expect(pb.r[keyA].v === 0 && pb.r[keyA].p === 1, 'pressing it again takes the vote back, keeping the result');
  B.click('sig-leave');
  B.expect(app(B).screen === 'players', 'Leave goes back to Made by players');
  B.expect(/aria-label="Your stars: \d of 3"/.test(B.html()), 'the tile shows Bob his stars');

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
  B.expect(allJobs.length === 43 && total(B) === 43 && /<span class="chip">1–6 of 43<\/span>/.test(B.html()), 'all 43 jobs, six to a page');
  B.sane('browse, 43 jobs');
  const ag = aggregates(cloud), meta = key => { const j = shelfJob(cloud, key), x = ag(key); return { j, x, top: (x.up + 1) / (x.up + x.down + 2) }; };
  const ORDER = { top: k => meta(k).top, played: k => ag(k).plays, trending: k => ag(k).trend, new: k => meta(k).j.at, hard: k => meta(k).j.rating, easy: k => meta(k).j.rating };
  for (const sort of Object.keys(ORDER)) {
    B.change('ply-sort', { value: sort });
    const keys = allTiles(B), vals = keys.map(ORDER[sort]);
    let ok = keys.length === 43 && new Set(keys).size === 43;
    for (let i = 1; i < vals.length && ok; i++) {
      const a = vals[i - 1], b = vals[i];
      if (sort === 'hard' || sort === 'easy') { if (a === null && b !== null) ok = false; else if (a !== null && b !== null) ok = sort === 'hard' ? a >= b : a <= b; }
      else ok = a >= b - 1e-12;
    }
    B.expect(ok, 'sort ' + sort + ': every page in order, each job once');
  }
  B.change('ply-sort', { value: 'top' });
  B.click('ply-page', { d: 1 });
  B.expect(/<span class="chip">7–12 of 43<\/span>/.test(B.html()) && /data-act="ply-page" data-d="-1">Earlier/.test(B.html()), 'Later shows the next page, and Earlier is on');
  B.click('ply-page', { d: -1 });
  B.expect(/1–6 of 43/.test(B.html()) && /data-act="ply-page" data-d="-1" disabled>Earlier/.test(B.html()), 'Earlier goes back; on the first page it is off');
  for (let k = 0; k < 9; k++) B.click('ply-page', { d: 1 });
  B.expect(/<span class="chip">43–43 of 43<\/span>/.test(B.html()) && /data-d="1" disabled>Later/.test(B.html()), 'the last page holds the rest; Later stops there');
  // Search: title, story and the maker's name, in any case.
  B.input('ply-q', 'FAKE JOB 1');
  B.expect(total(B) === 11 && B.html().includes('value="FAKE JOB 1"'), 'search by title, any case (11)');
  B.input('ply-q', 'zebra');
  B.expect(total(B) === 8, 'search by story (8)');
  B.input('ply-q', 'carol cho');
  B.expect(total(B) === 2 && tiles(B).every(k => k.startsWith('u_carol/')), 'search by the maker\'s name');
  B.input('ply-q', 'nothing like this');
  B.expect(/Nothing matches\./.test(B.html()) && /data-act="ply-clear">Clear filters</.test(B.html()), 'no match: Nothing matches, with Clear filters');
  B.sane('nothing matches');
  B.click('ply-clear');
  B.expect(total(B) === 43 && !B.html().includes('value="nothing'), 'Clear filters clears the search too');
  // The filters sheet.
  B.click('ply-filters');
  h = B.html();
  B.expect(/data-dismissible="ply-filters-close"/.test(h) && ['', 'car', 'electric', 'plumbing', 'network'].every(s => h.includes('data-k="skin" data-v="' + s + '"')) && !/data-v="process"/.test(h) &&
    /data-k="diff" data-v="hard"/.test(h) && /data-k="status" data-v="new"/.test(h), 'the filters sheet: trades present, difficulty, status');
  B.sane('filters sheet');
  B.click('ply-filters-close');
  B.expect(!/ply-filters-close/.test(B.html()), 'the filters sheet closes by its x');
  B.click('ply-filters'); outside(B);
  B.expect(!/ply-filters-close/.test(B.html()), 'by a click outside');
  B.click('ply-filters'); escape(B);
  B.expect(!/ply-filters-close/.test(B.html()), 'and by Escape');
  const count = f => allJobs.filter(f).length, diffOf = r => r === null || r === undefined ? '' : r < 1000 ? 'easy' : r < 1300 ? 'medium' : 'hard';
  B.click('ply-f', { k: 'skin', v: 'plumbing' });
  B.expect(total(B) === count(j => j.skin === 'plumbing') && /Filters · 1/.test(B.html()) && /<span class="chip">Plumbing<\/span> <button class="link" data-act="ply-clear">/.test(B.html()), 'filter by trade');
  B.click('ply-f', { k: 'skin', v: '' });
  for (const d of ['easy', 'medium', 'hard']) {
    B.click('ply-f', { k: 'diff', v: d });
    B.expect(total(B) === count(j => diffOf(j.rating) === d), 'filter by difficulty: ' + d + ' (' + count(j => diffOf(j.rating) === d) + ')');
  }
  B.click('ply-f', { k: 'diff', v: 'all' });
  B.click('ply-f', { k: 'status', v: 'solved' });
  B.expect(tiles(B).join() === keyA, 'status Solved: the job Bob proved');
  B.click('ply-f', { k: 'status', v: 'open' });
  B.expect(/Nothing matches\./.test(B.html()), 'status Not solved: none');
  B.click('ply-f', { k: 'status', v: 'new' });
  B.expect(total(B) === 42, 'status New to you: the other 42');
  B.click('ply-f', { k: 'skin', v: 'car' }); B.click('ply-f', { k: 'diff', v: 'hard' });
  B.expect(total(B) === count(j => j.skin === 'car' && diffOf(j.rating) === 'hard' && j.key !== keyA) && /Filters · 3/.test(B.html()), 'filters combine');
  B.expect(B.saved().x.players.skin === 'car' && B.saved().x.players.diff === 'hard' && B.saved().x.players.status === 'new', 'the filters are remembered in save.x.players');
  B.click('ply-clear');
  // Every tab, with a full list.
  for (const tab of ['browse', 'mine', 'code']) { B.click('fit-tab', { view: 'players', tab }); B.sane('43 jobs, tab ' + tab); }
  B.click('fit-tab', { view: 'players', tab: 'browse' });

  /* ---------- Your jobs and Unpublish ---------- */
  A.hash('#players');
  A.click('fit-tab', { view: 'players', tab: 'mine' });
  await flush();
  h = A.html();
  A.expect(/1 of 12 shared\./.test(h) && /class="link ply-mine-t" data-act="ply-open" data-key="[^"]+">Dim headlights &lt;b&gt;now&lt;\/b&gt;/.test(h) && /2 plays · 100% proven · 👍 0 👎 0/.test(h) && /data-act="ply-unpub"/.test(h), 'Your jobs: the job with its stats and Unpublish');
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
  B.expect(!tiles(B).includes(keyX) && total(B) === 42, 'and it is gone for everyone');

  // Unpublish for real.
  A.click('ply-unpub', { key: keyA }); A.click('ply-unpub-yes', { key: keyA });
  await flush();
  A.expect(cloud.get('shelf/u_alice').jobs.length === 0 && /You have not shared a job yet/.test(A.html()), 'Unpublish takes the job off her shelf');
  browse(B);
  B.expect(!tiles(B).includes(keyA) && total(B) === 41, 'Bob no longer finds it');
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
  B.expect(/This code does not make a playable job\./.test(h) && /data-act="ply-play" data-key="u_evil\/evil0001" disabled>/.test(h) && !/<script/.test(h) && /<span class="chip">Electric<\/span>/.test(h), 'hostile shelf: a broken code cannot be played; a bad trade falls back');
  B.sane('hostile details');
  B.click('ply-play', { key: 'u_evil/evil0001' });
  B.expect(app(B).screen === 'players' && /damaged/.test(toastText(B)), 'hostile shelf: Play on a broken code says so and stays');
  B.click('ply-close');
  B.input('ply-q', '');
  B.expect(!/bad code chars|duplicate id|From a later version|proto doc/.test(B.html()) && (total(B) === 41 + 2 + 12), 'hostile shelf: bad jobs, other versions and bad doc ids are skipped; 12 at most per shelf (' + total(B) + ')');
  B.input('ply-q', 'many');
  B.expect(total(B) === 12, 'hostile shelf: a shelf of 5000 shows 12');
  B.click('ply-clear');
  for (const sort of Object.keys(ORDER)) { B.change('ply-sort', { value: sort }); B.sane('hostile, sort ' + sort); }
  for (const tab of ['browse', 'mine', 'code']) { B.click('fit-tab', { view: 'players', tab }); B.sane('hostile, tab ' + tab); }
  B.expect(/row-meta">\d+ jobs shared</.test(B.index()), 'hostile shelf: the Work card still counts');
  B.change('ply-sort', { value: 'top' });

  /* ---------- the 12-job cap ---------- */
  cloud.put('shelf/u_alice', { v: 1, jobs: Array.from({ length: 12 }, (x, i) => ({ id: 'cap' + String(i).padStart(5, '0'), code: 'KSG1.cap' + i, title: 'Cap ' + i, story: '', skin: 'car', par: 3, rating: 900, at: NOW })) });
  await flush();
  makeFair(A, 'One too many');
  A.click('ply-share');
  A.expect(/You already share 12 jobs, the most there is room for\./.test(A.html()) && !/ply-share-yes/.test(A.html()), 'the sheet says the shelf is full, with no Yes');
  A.click('ply-share-yes');
  await flush();
  A.expect(/You already share 12 jobs/.test(toastText(A)) && cloud.get('shelf/u_alice').jobs.length === 12, 'and sharing anyway is refused: still 12');
  A.hash('#players'); A.click('fit-tab', { view: 'players', tab: 'mine' });
  A.expect(/12 of 12 shared\./.test(A.html()) && /<span class="chip">1–6 of 12<\/span>/.test(A.html()), 'Your jobs pages twelve jobs');
  A.sane('your jobs, full');

  /* ---------- a deep system on the shelf: played on the level screen, recorded when it ends ---------- */
  const deep = (() => { for (const s of B.sandbox.KaputSignalContent.sets()) for (const j of s.jobs || []) if (j.tree && !B.sandbox.KaputLevels.oneLevel(j.tree)) return B.sandbox.KaputLevels.encode(j.tree); return null; })();
  cloud.put('shelf/u_carol', { v: 1, jobs: cloud.get('shelf/u_carol').jobs.concat([{ id: 'deep0001', code: deep, title: 'Deep one', story: 'All of it.', skin: 'car', par: 6, rating: 1500, at: NOW }]) });
  await flush();
  browse(B);
  B.click('ply-open', { key: 'u_carol/deep0001' });
  B.expect(/<span class="chip">Deep system<\/span>/.test(B.html()), 'a deep system says so in its details');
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
  W.click('ply-share-yes');
  await flush();
  const wj = (cloud.get('shelf/u_wendy') || { jobs: [] }).jobs;
  W.expect(wj.length === 1 && /^KSL1\./.test(wj[0].code) && wj[0].title === 'Pump will not run' && wj[0].rating === null, 'it goes on the shelf as a deep-system code');
  browse(B);
  B.click('ply-play', { key: 'u_wendy/' + (wj[0] || {}).id });
  B.expect(app(B).screen === 'treeplay', 'and another player can open it');
  B.click('tree-leave');

  B.expect(Object.keys(cloud.get('plays/u_bob').r).length <= 300, 'a play record keeps at most 300 entries');
  B.done('players');
})().catch(e => { console.log('  FAIL: threw ' + (e && e.stack)); process.exit(1); });
