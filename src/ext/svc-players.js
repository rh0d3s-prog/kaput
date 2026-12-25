/* svc-players: Made by players (#players). Jobs written in Make and shared through the page's runtime database, for
   everyone who opens the page. Named svc-players so it loads after signal.js (SIG_KINDS) and before tree.js; functions
   are shared through the one UI closure. The design and its reasons: docs/design-players.md.
   The database (claude.use('db'), shared by every viewer) holds two collections, one doc per person:
     shelf/<authorId> = { v: 1, jobs: [ { id, code, title, story, skin, par, rating, at, pub, tags, shop } ], series }   at most 12
       id [a-z0-9]{6,10} (shown as the Board ID); code a KSG1 or KSL1 share code, at most 12000 characters. title,
       story, skin, par and rating are copies for the list: on play the code is the truth (decoded, sanitized and
       validated again). at the last change, pub the first share (kept on update), tags one or two of PLY_TAGS, shop
       the shop page it is listed on (an id of SHELL_SHOPS; a board without one goes to the shop of its kind).
       series: the maker's series, runs of shared boards played in a row (src/ext/svc-plyseries.js).
     plays/<playerId> = { v: 1, r: { '<authorId>/<jobId>': { s, p, t, st, v, at, fa, pa, r } } }          newest 300
       s solved 0|1, p proven 0|1, t total, st stars 0-3 (the best result is kept), v vote -1|0|1, at last play,
       fa first play, pa first proof (0 when never), r 1 when this player reported the board.
   tags, pub, shop, series, fa, pa and r are optional, so a page from before them reads these docs and writes its own.
   Everything read from the database is untrusted: every field is checked, clamped and escaped, and keys such as
   __proto__ are ignored. Everything shown is worked out here from the whole of both collections, read up to 200 docs
   each: the page assumes tens of authors and hundreds of players. A maker's own plays and votes on their own board do
   not count. Names come from the user capability when drawn, never stored.
     Fresh      a board fewer than PLY_FRESH other players have tried; listed least-played first
     Popular    every other board; one with five votes or more and under a quarter of them up sinks to the end
     Hidden     three reports and at least a third of its players: seen only by its maker and the page owner
     Difficulty from the proven rate once five have played (Easy, Medium, Hard, Expert), before that from the rating
     Record     the best result (stars, then the lowest total, then the earliest proof); First proof the earliest
     Points     a maker's: per board 2 a player + 10 a thumbs up - 5 a thumbs down, never below 0
   Sharing asks for a fair job (par 2 to 10), a story, the maker licence (PLY_LICENCE jobs proven; the owner is
   exempt), one or two labels, at most PLY_DAY_NEW new boards a day, and a code nobody else shares.
   The UI state lives in app.ply; the sort, filters and the Surprise run are kept in
   save.x.players = { v, sort, shop, diff, status, tag, size, rate, len, run: { cur, best } }.
   Shared jobs and pasted codes are played as kind 'player' (SIG_KINDS below); a deep system plays on the tree screen,
   which calls plyFinish and plyVoteHTML for this kind. Without a database the page still plays a pasted code. */
var PLY_MAX_JOBS = 12, PLY_MAX_PLAYS = 300, PLY_READ = 200, PLY_PAGE = 6, PLY_CODE_MAX = 64000, PLY_WAIT_MS = 10000, PLY_WEEK = 7 * 864e5;
// A whole machine (src/levels.js: up to 16 boards, 4 levels) is about 1 to 3 KB a board as a code, so a code may be 64000
// characters and a shelf holds at most PLY_SHELF_MAX of them, well inside a document. Its par may run to PLY_PAR_MACHINE.
var PLY_SHELF_MAX = 400000, PLY_PAR_FLAT = 10, PLY_PAR_MACHINE = 20;
var PLY_FRESH = 3, PLY_LICENCE = 5, PLY_DAY_NEW = 3, PLY_STORY_MIN = 20, PLY_KNOWN = 5, PLY_REPORTS = 3, PLY_LEAD_PAGE = 8, PLY_TOP = 5;
var PLY_SORTS = [['top', 'Top rated'], ['played', 'Most played'], ['trending', 'Trending'], ['new', 'Newest'], ['hard', 'Hardest'], ['easy', 'Easiest']];
var PLY_DIFFS = [['all', 'All'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard'], ['expert', 'Expert']];
var PLY_STATUS = [['all', 'All'], ['new', 'New to you'], ['solved', 'Solved'], ['open', 'Not solved'], ['unproven', 'Nobody proved']];
var PLY_TAGS = [['first', 'Good first job'], ['teach', 'Teaches a trick'], ['herring', 'Red herrings'], ['tricky', 'Tricky'], ['real', 'True to life'], ['puzzle', 'Puzzle'], ['quick', 'Quick fix'], ['big', 'Big board']];
var PLY_SIZES = [['all', 'All'], ['board', 'One board'], ['machine', 'Whole machine']];
var PLY_BOARDS = [['makers', 'Makers'], ['fixers', 'Fixers'], ['testers', 'Testers']];
// Rating: from the thumbs, once PLY_RATE_MIN players have voted. Length: from par.
var PLY_RATE_MIN = 3, PLY_RATES = [['all', 'Any'], ['liked', 'Liked: 70% up'], ['loved', 'Loved: 90% up']];
var PLY_LENS = [['all', 'Any'], ['quick', 'Quick: par 4 or less'], ['medium', 'Medium: par 5 to 8'], ['long', 'Long: par 9 or more']];
// The shop a board without its own is listed in, by its kind of system (the shop names of src/sheet.js SKIN_SHOP).
var PLY_SKIN_SHOP = { car: 'auto', plumbing: 'plumbing', electric: 'electrical', kitchen: 'cooking', hvac: 'hvac', network: 'computers', clinic: 'clinical',
  process: 'money', garden: 'garden', bike: 'bikes', phone: 'electronics', aircraft: 'aviation' };
/* PLY: the connection. state: 'wait' (asking for the database), 'off' (none here), 'load' (subscribed, waiting for
   the store), 'on', 'slow' (no answer in 10 s), 'error' (a listener died). shelf and plays hold the raw docs by id;
   myShelf and myPlays are this viewer's own docs, read from them and changed here first, then written one at a time. */
var PLY = { db: null, user: null, me: null, owner: false, state: 'wait', shelf: {}, plays: {}, got: { shelf: false, plays: false }, fresh: { shelf: false, plays: false },
  full: {}, own: {}, unsub: [], gen: 0, names: {}, shapes: {}, myShelf: null, mySeries: null, myPlays: null, busy: {}, dirty: {}, last: {}, readOnly: false, model: null, checks: {}, seen: {} };

/* ---------- reading untrusted data ---------- */
function plyOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function plyObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function plyNum(x, lo, hi) { return typeof x === 'number' && isFinite(x) && x >= lo && x <= hi ? x : null; }
function plyStr(x, n) { return typeof x === 'string' ? x.slice(0, n * 2).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : ''; }
// A doc id or author id as the store's path grammar allows it, and never a key that reaches Object.prototype.
function plyIdOk(id) { return typeof id === 'string' && /^[A-Za-z0-9_.~:@+-]{1,200}$/.test(id) && id !== '.' && id !== '..' && !badKey(id); }
function plyKeyOk(k) { var m = typeof k === 'string' ? /^([^/]{1,200})\/([a-z0-9]{6,10})$/.exec(k) : null; return !!m && plyIdOk(m[1]); }
function plySkinOk(s) { return typeof s === 'string' && /^[a-z]{1,16}$/.test(s) && plyOwn(SKIN_LABEL, s); }
function plyShopOk(id) { return typeof id === 'string' && /^[a-z0-9-]{1,20}$/.test(id) && typeof shellShopOf === 'function' && !!shellShopOf(id); }
function plyShopName(id) { var p = typeof shellShopOf === 'function' ? shellShopOf(id) : null; return p ? p.name : 'Field calls'; }
function plySkinShop(skin) { return plyOwn(PLY_SKIN_SHOP, skin) && plyShopOk(PLY_SKIN_SHOP[skin]) ? PLY_SKIN_SHOP[skin] : 'field'; }
function plyTagOk(t) { return typeof t === 'string' && PLY_TAGS.some(function (x) { return x[0] === t; }); }
function plyTags(x) {
  var out = [];
  if (Array.isArray(x)) x.slice(0, 6).forEach(function (t) { if (plyTagOk(t) && out.indexOf(t) < 0 && out.length < 2) out.push(t); });
  return out;
}
function plyJob(j) {
  if (!plyObj(j)) return null;
  var id = typeof j.id === 'string' && /^[a-z0-9]{6,10}$/.test(j.id) ? j.id : '';
  var code = typeof j.code === 'string' && j.code.length <= PLY_CODE_MAX && /^KS[GL]1\.[A-Za-z0-9_-]+$/.test(j.code) ? j.code : '';
  if (!id || !code) return null;
  var par = plyNum(j.par, 0, 999), rating = plyNum(j.rating, 400, 2400), at = plyNum(j.at, 0, 1e13), pub = plyNum(j.pub, 0, 1e13);
  return { id: id, code: code, title: plyStr(j.title, 60) || 'Untitled job', story: plyStr(j.story, 300), skin: plySkinOk(j.skin) ? j.skin : 'electric',
    par: par === null ? null : Math.round(par), rating: rating === null ? null : Math.round(rating), at: at || 0, pub: pub || at || 0, tags: plyTags(j.tags), shop: plyShopOk(j.shop) ? j.shop : '' };
}
// The jobs of one shelf doc: at most 12, each id once. A doc of another version is not read.
function plyShelfJobs(body) {
  var out = [], seen = {};
  if (!plyObj(body) || !Array.isArray(body.jobs) || (body.v !== undefined && body.v !== 1)) return out;
  for (var i = 0; i < body.jobs.length && i < 60 && out.length < PLY_MAX_JOBS; i++) {
    var j = plyJob(body.jobs[i]);
    if (j && !plyOwn(seen, j.id)) { seen[j.id] = 1; out.push(j); }
  }
  return out;
}
function plyJobOut(j) {
  var o = { id: j.id, code: j.code, title: j.title, story: j.story, skin: j.skin, par: j.par, rating: j.rating, at: j.at, pub: j.pub || j.at, tags: (j.tags || []).slice(0, 2) };
  if (plyShopOk(j.shop)) o.shop = j.shop;
  return o;
}
// A shelf doc as it is written: the jobs, and the maker's series when there are any, so a write that changes only the
// jobs never drops them.
function plyShelfDoc(jobs, series) {
  var d = { v: 1, jobs: jobs };
  if (series && series.length && typeof plySerOut === 'function') d.series = series.map(plySerOut);
  return d;
}
// A board's shop: its own, else the one of its kind.
function plyShopOf(j) { return j && plyShopOk(j.shop) ? j.shop : plySkinShop(j && j.skin); }
function plyEntry(e) {
  if (!plyObj(e)) return null;
  var st = plyNum(e.st, 0, 3), t = plyNum(e.t, 0, 1e6), at = plyNum(e.at, 0, 1e13), fa = plyNum(e.fa, 0, 1e13), pa = plyNum(e.pa, 0, 1e13);
  var o = { s: e.s === 1 ? 1 : 0, p: e.p === 1 ? 1 : 0, t: t === null ? 0 : Math.round(t), st: st === null ? 0 : Math.floor(st), v: e.v === 1 ? 1 : e.v === -1 ? -1 : 0, at: at || 0, r: e.r === 1 ? 1 : 0 };
  o.fa = fa && (!o.at || fa <= o.at) ? fa : o.at;              // before fa was kept, the last play stands in for the first
  o.pa = o.p ? (pa && pa >= o.fa && (!o.at || pa <= o.at) ? pa : o.at) : 0;
  return o;
}
// The entries of one plays doc, newest 300, keyed 'author/job'.
function plyPlayMap(body) {
  var out = {}, list = [];
  if (!plyObj(body) || !plyObj(body.r) || (body.v !== undefined && body.v !== 1)) return out;
  Object.keys(body.r).slice(0, 2000).forEach(function (k) {
    if (!plyKeyOk(k)) return;
    var e = plyEntry(body.r[k]);
    if (e) list.push([k, e]);
  });
  list.sort(function (a, b) { return b[1].at - a[1].at; });
  list.slice(0, PLY_MAX_PLAYS).forEach(function (x) { out[x[0]] = x[1]; });
  return out;
}
function plyPlaysOut(map) {
  var keys = Object.keys(map).filter(plyKeyOk).sort(function (a, b) { return map[b].at - map[a].at; }).slice(0, PLY_MAX_PLAYS), r = {};
  keys.forEach(function (k) {
    var e = map[k], o = { s: e.s, p: e.p, t: e.t, st: e.st, v: e.v, at: e.at, fa: e.fa || e.at, pa: e.pa || 0 };
    if (e.r) o.r = 1;
    r[k] = o;
  });
  return r;
}
function plyDiff(r) { return r === null ? '' : r < 1000 ? 'easy' : r < 1300 ? 'medium' : 'hard'; }
function plyDiffName(d) { return plyLabel(PLY_DIFFS, d) === 'All' ? '' : plyLabel(PLY_DIFFS, d); }
// A whole percent that never rounds to a claim that is not so: 0% only with none, 100% only with all.
function plyPct(n, d) {
  if (!d) return '-';
  var p = Math.round(100 * n / d);
  if (p <= 0 && n > 0) p = 1;
  if (p >= 100 && n < d) p = 99;
  return p + '%';
}
function plyTagName(t) { return plyLabel(PLY_TAGS, t); }
// The Board ID: the job's id in two groups, upper case. Typed back into search, it finds the board.
function plyBoardId(id) { var u = String(id || '').toUpperCase(); return u.length > 4 ? u.slice(0, 4) + '-' + u.slice(4) : u; }
// What a code holds: { boards, levels }. A KSG1 code and a one-level tree are one board. Kept by code, never cleared.
function plyShape(code) {
  if (plyOwn(PLY.shapes, code)) return PLY.shapes[code];
  var out = { boards: 1, levels: 1 };
  try {
    var t = /^KSL1\./.test(code) && window.KaputLevels ? window.KaputLevels.decode(code) : null, B = t && Array.isArray(t.boards) ? t.boards : null;
    if (B && B.length > 1) {
      var depth = [1], changed = true, guard = 0;
      while (changed && guard++ < 20) {
        changed = false;
        B.forEach(function (b, i) { if (!depth[i]) return; (b.parts || []).forEach(function (p) { if (p && p.t === 'box' && typeof p.b === 'number' && p.b > 0 && p.b < B.length && !depth[p.b]) { depth[p.b] = depth[i] + 1; changed = true; } }); });
      }
      out = { boards: Math.min(B.length, 99), levels: Math.max.apply(null, depth.filter(Boolean)) };
    }
  } catch (e) { out = { boards: 1, levels: 1 }; }
  PLY.shapes[code] = out;
  return out;
}
// A machine with no rating: its difficulty from its par.
function plyParDiff(par) { return par === null ? '' : par <= 4 ? 'easy' : par <= 7 ? 'medium' : par <= 11 ? 'hard' : 'expert'; }
function plyMachineName(s) { return 'Whole machine · ' + s.boards + ' boards' + (s.levels > 2 ? ', ' + s.levels + ' levels' : ''); }
function plyIdQuery(q) { var s = String(q || '').replace(/[\s-]+/g, '').toLowerCase(); return /^[a-z0-9]{6,10}$/.test(s) ? s : ''; }

/* ---------- the connection ---------- */
function plyConnect() {
  var c = null, pd, pu;
  try { c = window.claude && typeof window.claude.use === 'function' ? window.claude : null; } catch (e) { c = null; }
  if (!c) { PLY.state = 'off'; return; }
  PLY.state = 'wait';
  try { pd = Promise.resolve(c.use('db')); pu = Promise.resolve(c.use('user')); } catch (e) { PLY.state = 'off'; return; }
  pd.then(function (db) {
    if (!db || typeof db.collection !== 'function' || typeof db.doc !== 'function') { PLY.state = 'off'; plyRedraw(); return; }
    PLY.db = db;
    plySubscribe();
    plyRedraw();
  }, function () { PLY.state = 'off'; plyRedraw(); });
  pu.then(function (u) {
    if (!u) return;
    PLY.user = u;
    plyAsk(function () { return u.id(); }, function (id) { PLY.me = plyIdOk(id) ? id : null; PLY.model = null; plyMine(); plyRedraw(); });
    plyAsk(function () { return u.isOwner(); }, function (o) { PLY.owner = o === true; PLY.model = null; plyRedraw(); });
  }, function () { /* no viewer: read only */ });
}
function plyAsk(call, then) {
  var p;
  try { p = Promise.resolve(call()); } catch (e) { return; }
  p.then(then, function () { /* the user API never rejects; if it does, nothing changes */ });
}
function plyUnsub() { PLY.unsub.forEach(function (u) { try { u(); } catch (e) { /* already gone */ } }); PLY.unsub = []; }
// Subscribe once to each collection (and again only from Try again). A load that takes over 10 s says so.
function plySubscribe() {
  plyUnsub();
  var gen = ++PLY.gen;
  PLY.state = 'load'; PLY.fresh = { shelf: false, plays: false }; PLY.own = {}; PLY.ownTries = {}; PLY.hold = {};
  ['shelf', 'plays'].forEach(function (name) {
    try {
      var u = PLY.db.collection(name).limit(PLY_READ).onSnapshot(function (snap) { if (gen === PLY.gen) plySnap(name, snap); }, function (e) { if (gen === PLY.gen) plyFail(e); });
      if (typeof u === 'function') PLY.unsub.push(u);
    } catch (e) { plyFail(e); }
  });
  setTimeout(function () { if (gen === PLY.gen && PLY.state === 'load') { PLY.state = 'slow'; plyRedraw(); } }, PLY_WAIT_MS);
}
function plySnap(name, snap) {
  var map = {}, docs = snap && snap.docs && typeof snap.docs.slice === 'function' ? snap.docs.slice(0, PLY_READ) : [];
  docs.forEach(function (d) {
    try {
      if (!d || !d.exists || !plyIdOk(d.id)) return;
      var body = d.data();
      if (plyObj(body)) map[d.id] = body;
    } catch (e) { /* a doc that cannot be read is skipped */ }
  });
  PLY[name] = map;
  PLY.full[name] = docs.length >= PLY_READ;                    // read to the limit: some docs may be left out
  PLY.got[name] = true;
  if (PLY.hold) PLY.hold[name] = false;                        // a snapshot after our write was taken: the list has caught up
  if (!(snap && snap.metadata && snap.metadata.fromCache)) PLY.fresh[name] = true;
  if (PLY.fresh.shelf && PLY.fresh.plays && PLY.state !== 'error') PLY.state = 'on';
  PLY.model = null; PLY.checks = {};
  plyMine();
  plyRedraw();
}
function plyFail(e) {
  PLY.state = 'error';
  plyUnsub();
  toast(e && e.code === 'revoked' ? 'The shared list is not available any more.' : 'The shared list stopped answering.');
  plyRedraw();
}
// This viewer's own docs, from the latest snapshot, unless a write of ours is on its way.
function plyMine() {
  if (!PLY.me) return;
  if (PLY.got.shelf && !PLY.busy.shelf && !PLY.dirty.shelf) {
    var s = plyOwnRaw('shelf');
    if (s && !plyDocReads(s.raw)) { PLY.myShelf = null; PLY.mySeries = null; }
    else if (s) {
      PLY.myShelf = plyShelfJobs(s.raw);
      PLY.mySeries = typeof plySerList === 'function' ? plySerList(s.raw) : [];
    }
  }
  if (PLY.got.plays && !PLY.busy.plays && !PLY.dirty.plays) { var q = plyOwnRaw('plays'); if (q) PLY.myPlays = plyDocReads(q.raw) ? plyPlayMap(q.raw) : null; }
  PLY.model = null;
}
// A stored doc of another version (a later page wrote it) is not read, and so it is never taken as empty: this
// viewer's copy stays unknown, plyCanWrite() is false, and nothing of ours is written over it.
function plyDocReads(raw) { return !raw || raw.v === undefined || raw.v === 1; }
// This viewer's own doc of a collection: { raw } (raw null: there is none), or null while that is not known. A
// collection read to its limit (PLY_READ docs) may leave this viewer's doc out. Then the doc is asked for by itself,
// and until it answers nothing of ours is taken as empty, so a write never puts a nearly empty doc over a stored one.
function plyOwnRaw(name) {
  var o = PLY.own[name], p;
  // A write of ours was taken and the list has not caught up with it yet (plyPut): the store holds what we wrote,
  // not what the older snapshot shows. The next snapshot of this collection ends that.
  if (PLY.hold && PLY.hold[name] && o && o.me === PLY.me && o.done) return { raw: o.raw };
  if (plyOwn(PLY[name], PLY.me)) { delete PLY.own[name]; return { raw: PLY[name][PLY.me] }; }
  if (!PLY.full[name]) return { raw: null };
  if (o && o.me === PLY.me) return o.done ? { raw: o.raw } : null;
  o = PLY.own[name] = { me: PLY.me, done: false, raw: null };
  // An ask that fails (or answers with nothing) is not the last one: it is forgotten, so the next snapshot asks
  // again, and it is asked again by itself PLY_OWN_TRIES times. Until one answers, nothing of ours is written.
  var gen = PLY.gen, lost = function () {
    if (PLY.own[name] !== o) return;
    delete PLY.own[name];
    PLY.ownTries = PLY.ownTries || {};
    if ((PLY.ownTries[name] || 0) >= PLY_OWN_TRIES || typeof setTimeout !== 'function') return;
    PLY.ownTries[name] = (PLY.ownTries[name] || 0) + 1;
    setTimeout(function () { if (gen === PLY.gen && !PLY.own[name]) { plyMine(); plyRedraw(); } }, PLY_RETRY_MS);
  };
  try { p = Promise.resolve(PLY.db.doc(name + '/' + PLY.me).get()); } catch (e) { p = Promise.reject(e); }
  p.then(function (d) {
    if (PLY.own[name] !== o) return;
    if (!d) { lost(); return; }
    var body = null;
    try { body = d.exists ? d.data() : null; } catch (e) { lost(); return; }
    o.raw = plyObj(body) ? body : null; o.done = true;
    if (PLY.ownTries) PLY.ownTries[name] = 0;
    plyMine();
    plyRedraw();
  }, lost);
  return null;
}
var PLY_OWN_TRIES = 3;
var PLY_REDRAW = { players: 1, work: 1, write: 1, remix: 1, home: 1, make: 1 };
function plyRedraw() {
  if (!started) return;
  var g = app.screen === 'sigplay' ? app.sig : app.screen === 'treeplay' ? app.tree : null;
  if ((PLY_REDRAW[app.screen] && plyRedrawNow()) || /^shop-/.test(app.screen) || (g && g.src && g.src.kind === 'player')) render();
}
/* The two makers show the shared list only as Share with players: on step 3 of Build a scenario, and beside the board
   of a remix. Where that is not on the screen (steps 1 and 2, a remix with no job picked or with a part's sheet open)
   a snapshot draws nothing new, and a redraw would only take the maker's place in the text, an open list of choices
   or a half-typed word away. The next thing the maker does draws the screen from the list as it then is. */
function plyRedrawNow() {
  try {
    if (app.screen === 'write') return (app.fitTab || {}).write === 'check';
    if (app.screen === 'remix') return !!(app.rx && app.rx.rig && !(app.rx.sel >= 0));
  } catch (e) { /* drawn as before */ }
  return true;
}
function plyErrText(e) {
  var c = e && e.code;
  if (c === 'invalid_argument' || c === 'transform_error') return 'The shared list did not take that change. You may not be allowed to change it here.';
  if (c === 'resource_exhausted') return 'Too many changes at once. Try again in a moment.';
  if (c === 'quota_exceeded') return 'The shared list is full. Try again later.';
  if (c === 'revoked' || c === 'not_granted' || c === 'capability_disabled' || c === 'capability_removed') return 'The shared list is not available any more.';
  return 'That did not save. Try again.';
}
// Write this viewer's shelf or plays doc: one write at a time, and only when it changed. A change made while a write
// is out is written once it lands. A refused write puts the doc back as the store has it (the plays are tried again first).
function plyPut(kind) {
  if (!PLY.db || !PLY.me || (kind === 'shelf' ? !PLY.myShelf : !PLY.myPlays)) return;
  if (PLY.busy[kind]) { PLY.dirty[kind] = true; return; }
  var body = kind === 'shelf' ? plyShelfDoc(PLY.myShelf.map(plyJobOut), PLY.mySeries) : { v: 1, r: plyPlaysOut(PLY.myPlays) }, json = JSON.stringify(body);
  PLY.dirty[kind] = false;
  if (PLY.last[kind] === json) return;
  PLY.busy[kind] = true;
  var p;
  try { p = Promise.resolve(PLY.db.doc(kind + '/' + PLY.me).set(body)); } catch (e) { p = Promise.reject(e); }
  p.then(function () {
    PLY.busy[kind] = false; PLY.last[kind] = json;
    if (kind === 'plays') PLY.retry = 0;
    PLY.own[kind] = { me: PLY.me, done: true, raw: JSON.parse(json) };   // what the store holds now, when the list leaves it out
    // The answer may come before the snapshot that carries the write. A snapshot that does not show it yet is older
    // than the store: our copy is not rebuilt from it (plyOwnRaw), so the change is neither lost here nor written over.
    var seen = plyOwn(PLY[kind], PLY.me) ? PLY[kind][PLY.me] : null, same = false;
    try { same = !!seen && JSON.stringify(seen) === json; } catch (e) { same = false; }
    PLY.hold = PLY.hold || {}; PLY.hold[kind] = !same;
    if (PLY.dirty[kind]) plyPut(kind); else { plyMine(); plyRedraw(); }
  }, function (e) {
    PLY.busy[kind] = false; PLY.last[kind] = '';
    if (e && e.code === 'invalid_argument') PLY.readOnly = true;
    // A play or a vote that the store was too busy to take (or a dropped connection) is not thrown away: it is kept
    // here and sent again, PLY_RETRIES times, and with the next change. Only then is the doc put back as stored.
    if (kind === 'plays' && plyRetryable(e) && (PLY.retry || 0) < PLY_RETRIES) {
      if (!PLY.retry) toast(plyErrText(e));
      PLY.retry = (PLY.retry || 0) + 1;
      PLY.dirty.plays = true;                                   // ours is the newer copy: plyMine() leaves it alone
      setTimeout(function () {
        if (!PLY.dirty.plays || PLY.busy.plays) return;
        if (PLY.myPlays && PLY.db && PLY.me) plyPut('plays'); else { PLY.dirty.plays = false; plyMine(); plyRedraw(); }
      }, PLY_RETRY_MS);
      plyRedraw();
      return;
    }
    if (kind === 'plays') PLY.retry = 0;
    PLY.dirty[kind] = false;
    toast(plyErrText(e));
    plyMine();
    plyRedraw();
  });
}
var PLY_RETRIES = 2, PLY_RETRY_MS = 4000;
// A refusal that may pass by itself: not one that says this viewer may not write here, or that the list is gone.
function plyRetryable(e) {
  var c = e && e.code;
  return c !== 'invalid_argument' && c !== 'transform_error' && c !== 'revoked' && c !== 'not_granted' && c !== 'capability_disabled' && c !== 'capability_removed';
}
function plyCanWrite() { return !!(PLY.db && PLY.me && !PLY.readOnly && PLY.got.shelf && PLY.got.plays && PLY.myShelf && PLY.myPlays); }

/* ---------- the shared list, worked out ---------- */
// Better result first: more stars, then a lower total, then the earlier proof.
function plyRecCmp(a, b) { return b.e.st - a.e.st || a.e.t - b.e.t || plyWhen(a.e.pa) - plyWhen(b.e.pa) || (a.pid < b.pid ? -1 : a.pid > b.pid ? 1 : 0); }
// A time to rank 'earliest first' by: an entry with no usable time (0) is unknown, so it comes last, never first.
// Two unknowns compare as NaN, which is falsy, so the next tie-break decides.
function plyWhen(t) { return t > 0 ? t : Infinity; }
function plyModel() {
  if (PLY.model) return PLY.model;
  // This week: no older than seven days, and not stamped ahead of this clock (a day of slack for clocks that differ).
  var jobs = [], by = {}, authors = Object.keys(PLY.shelf), players = Object.keys(PLY.plays), since = Date.now() - PLY_WEEK, until = Date.now() + 864e5;
  // Keyed by doc ids, which are untrusted: no prototype, so an id such as valueOf or toString reads nothing inherited.
  var people = { makers: Object.create(null), fixers: Object.create(null), testers: Object.create(null), firsts: Object.create(null) };
  if (PLY.me && PLY.myShelf && authors.indexOf(PLY.me) < 0) authors.push(PLY.me);
  if (PLY.me && PLY.myPlays && players.indexOf(PLY.me) < 0) players.push(PLY.me);
  authors.forEach(function (a) {
    var list = a === PLY.me && PLY.myShelf ? PLY.myShelf.map(plyJobOut) : plyShelfJobs(PLY.shelf[a]);
    list.forEach(function (j) {
      j.author = a; j.key = a + '/' + j.id; j.shop = plyShopOf(j); j.agg = { plays: 0, solved: 0, proven: 0, up: 0, down: 0, trend: 0, reports: 0 }; j.who = [];
      jobs.push(j); by[j.key] = j;
    });
  });
  players.forEach(function (pid) {
    var r = pid === PLY.me && PLY.myPlays ? PLY.myPlays : plyPlayMap(PLY.plays[pid]);
    Object.keys(r).forEach(function (k) {
      if (!plyOwn(by, k) || by[k].author === pid) return;      // a maker's own plays do not count
      var j = by[k], a = j.agg, e = r[k];
      a.plays++; a.solved += e.s; a.proven += e.p; a.reports += e.r;
      if (e.v > 0) a.up++; else if (e.v < 0) a.down++;
      if (e.at >= since && e.at <= until) a.trend++;
      j.who.push({ pid: pid, e: e });
    });
  });
  jobs.forEach(function (j) {
    var a = j.agg, votes = a.up + a.down;
    j.score = (a.up + 1) / (votes + 2);
    j.fresh = a.plays < PLY_FRESH;
    j.hidden = a.reports >= PLY_REPORTS && a.reports * 3 >= a.plays;
    j.sunk = !j.fresh && votes >= 5 && a.up < votes / 4;
    j.shape = plyShape(j.code); j.machine = j.shape.boards > 1;
    j.rate = a.plays >= PLY_KNOWN ? a.proven / a.plays : null;
    j.diff = j.rate !== null ? (j.rate >= 0.5 ? 'easy' : j.rate >= 0.25 ? 'medium' : j.rate >= 0.08 ? 'hard' : 'expert') : plyDiff(j.rating) || (j.machine ? plyParDiff(j.par) : '');
    j.mine = PLY.me && PLY.myPlays && plyOwn(PLY.myPlays, j.key) ? PLY.myPlays[j.key] : null;
    var proved = j.who.filter(function (w) { return w.e.p; });
    j.top = proved.slice().sort(plyRecCmp).slice(0, PLY_TOP);
    j.first = proved.length ? proved.slice().sort(function (x, y) { return plyWhen(x.e.pa) - plyWhen(y.e.pa) || (x.pid < y.pid ? -1 : 1); })[0] : null;
    // The testers: the first PLY_FRESH players, by their first play.
    j.who.slice().sort(function (x, y) { return plyWhen(x.e.fa) - plyWhen(y.e.fa) || (x.pid < y.pid ? -1 : 1); }).slice(0, PLY_FRESH).forEach(function (w) { people.testers[w.pid] = (people.testers[w.pid] || 0) + 1; });
    proved.forEach(function (w) { people.fixers[w.pid] = (people.fixers[w.pid] || 0) + 1; });
    if (j.first) people.firsts[j.first.pid] = (people.firsts[j.first.pid] || 0) + 1;
    j.points = Math.max(0, 2 * a.plays + 10 * a.up - 5 * a.down);
    people.makers[j.author] = (people.makers[j.author] || 0) + j.points;
  });
  PLY.model = { jobs: jobs, by: by, people: people, series: [], sby: {} };
  if (typeof plySerModel === 'function') { try { plySerModel(PLY.model, authors, players); } catch (e) { PLY.model.series = []; PLY.model.sby = {}; } }
  return PLY.model;
}
function plyFind(key) { var M = plyModel(); return typeof key === 'string' && plyOwn(M.by, key) ? M.by[key] : null; }
// A hidden board is listed for its maker and the page owner only.
function plySeen(j) { return !j.hidden || j.author === PLY.me || PLY.owner; }
// How hard a board is, 0 (everyone proves it) to 1, or null when nothing says yet.
function plyHardness(j) { return j.rate !== null ? 1 - j.rate : j.rating !== null ? Math.max(0, Math.min(1, (j.rating - 400) / 2000)) : j.machine && j.par !== null ? Math.min(1, j.par / 16) : null; }
function plyHardCmp(dir) {
  return function (a, b) { var x = plyHardness(a), y = plyHardness(b); if (x === null || y === null) return (x === null) - (y === null); return dir * (y - x); };
}
var PLY_CMP = {
  top: function (a, b) { return b.score - a.score || b.agg.plays - a.agg.plays; },
  played: function (a, b) { return b.agg.plays - a.agg.plays; },
  trending: function (a, b) { return b.agg.trend - a.agg.trend || b.agg.plays - a.agg.plays; },
  'new': function (a, b) { return b.pub - a.pub; },
  hard: plyHardCmp(1),
  easy: plyHardCmp(-1)
};
// Sunk boards last; newest first breaks every tie, then the key, so the order is the same on every device.
function plySorted(list, sort) {
  var f = plyOwn(PLY_CMP, sort) ? PLY_CMP[sort] : PLY_CMP.top;
  return list.slice().sort(function (a, b) { return (a.sunk - b.sunk) || f(a, b) || b.at - a.at || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });
}
// Fresh: the least-played first, then the oldest, so every board gets its testers.
function plyFreshSorted(list) {
  return list.slice().sort(function (a, b) { return a.agg.plays - b.agg.plays || a.pub - b.pub || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });
}
function plyStatusOk(j, s) {
  return s === 'new' ? !j.mine : s === 'solved' ? !!(j.mine && j.mine.s) : s === 'open' ? !!(j.mine && !j.mine.s) : s === 'unproven' ? !j.agg.proven : true;
}
// The share of thumbs up, or null before PLY_RATE_MIN players have voted.
function plyLiked(j) { var v = j.agg.up + j.agg.down; return v >= PLY_RATE_MIN ? j.agg.up / v : null; }
function plyRateOk(j, r) { var x = plyLiked(j); return r === 'liked' ? x !== null && x >= 0.7 : r === 'loved' ? x !== null && x >= 0.9 : true; }
function plyLenOk(j, l) { var p = j.par; if (l === 'all') return true; if (p === null) return false; return l === 'quick' ? p <= 4 : l === 'medium' ? p >= 5 && p <= 8 : p >= 9; }
function plyMatch(j, st) {
  if (!plySeen(j)) return false;
  if (st.shop && j.shop !== st.shop) return false;
  if (st.tag && j.tags.indexOf(st.tag) < 0) return false;
  if (st.size !== 'all' && j.machine !== (st.size === 'machine')) return false;
  if (st.diff !== 'all' && j.diff !== st.diff) return false;
  if (!plyRateOk(j, st.rate) || !plyLenOk(j, st.len)) return false;
  if (!plyStatusOk(j, st.status)) return false;
  var q = st.q.toLowerCase().trim(), id = plyIdQuery(q);
  if (!q) return true;
  if (id && j.id === id) return true;
  return (j.title + '\n' + j.story + '\n' + plyName(j.author) + '\n' + plyShopName(j.shop) + '\n' + j.tags.map(plyTagName).join('\n')).toLowerCase().indexOf(q) >= 0;
}
// The boards of a lane: 'fresh' or 'popular'. A search looks in both lanes: whoever types is after something.
function plyFiltered(M, st, lane) {
  var any = !!st.q.trim();
  var list = M.jobs.filter(function (j) { return plyMatch(j, st) && (any || j.fresh === (lane === 'fresh')); });
  return lane === 'fresh' ? plyFreshSorted(list) : plySorted(list, st.sort);
}
// The shops with shared boards, in the order of SHELL_SHOPS, and the one asked for even when it has none.
function plyShops(M, keep) {
  var have = {};
  M.jobs.forEach(function (j) { if (plySeen(j)) have[j.shop] = 1; });
  if (keep) have[keep] = 1;
  return (typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS : []).map(function (p) { return p.id; }).filter(function (id) { return plyOwn(have, id); });
}
// The boards of one shop a player can see.
function plyShopJobs(M, shop) { return M.jobs.filter(function (j) { return j.shop === shop && plySeen(j); }); }
// Boards a Surprise pick may land on: not yours, not hidden, not already proven by you. Fresh ones you have not tried
// come first when there are any (onlyFresh: only those).
function plyPool(M, onlyFresh, not) {
  var ok = M.jobs.filter(function (j) { return j.author !== PLY.me && !j.hidden && !(j.mine && j.mine.p) && !plyOwn(PLY.seen, j.key) && j.key !== not; });
  var fresh = ok.filter(function (j) { return j.fresh && !j.mine; });
  return onlyFresh || fresh.length ? fresh : ok;
}
function plyFreshCount(M) { return M.jobs.filter(function (j) { return j.fresh && !j.hidden && j.author !== PLY.me && !j.mine; }).length; }

/* ---------- names, resolved when drawn ---------- */
function plyName(id) { return id === PLY.me ? 'you' : (plyOwn(PLY.names, id) && PLY.names[id]) || 'A player'; }
function plyNames(ids) {
  var u = PLY.user;
  ids = ids.filter(function (id) { return id !== PLY.me && !plyOwn(PLY.names, id); });
  if (!u || typeof u.profiles !== 'function' || !ids.length) return;
  ids.forEach(function (id) { PLY.names[id] = ''; });             // asked once
  plyAsk(function () { return u.profiles(ids.slice(0, 200)); }, function (ps) {
    if (!plyObj(ps)) return;
    var changed = false;
    ids.forEach(function (id) {
      var p = plyOwn(ps, id) ? ps[id] : null, n = p && typeof p.name === 'string' ? plyStr(p.name, 40) : '';
      if (PLY.names[id] !== n) { PLY.names[id] = n; changed = true; }
    });
    if (changed) plyRedraw();
  });
}

/* ---------- the UI state ---------- */
function plyPick(list, v, d) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return v; return d; }
function plyLabel(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return ''; }
function plyRun() {
  var s = plyObj(save.x.players) && plyObj(save.x.players.run) ? save.x.players.run : {};
  var cur = plyNum(s.cur, 0, 1e6) || 0, best = plyNum(s.best, 0, 1e6) || 0;
  return { cur: Math.floor(cur), best: Math.floor(Math.max(best, cur)), open: s.open === 1 ? 1 : 0 };   // open: a pick started and not finished
}
function plyUi() {
  if (app.ply) return app.ply;
  var s = plyObj(save.x.players) ? save.x.players : {};
  app.ply = { q: '', sort: plyPick(PLY_SORTS, s.sort, 'top'), shop: plyShopOk(s.shop) ? s.shop : '', diff: plyPick(PLY_DIFFS, s.diff, 'all'), status: plyPick(PLY_STATUS, s.status, 'all'),
    tag: plyTagOk(s.tag) ? s.tag : '', size: plyPick(PLY_SIZES, s.size, 'all'), rate: plyPick(PLY_RATES, s.rate, 'all'), len: plyPick(PLY_LENS, s.len, 'all'), page: 0, mpage: 0, lpage: 0, lb: 'makers', open: '', otab: 'about', maker: '', arm: '', rep: '', unpub: '', filters: false,
    share: false, tags: [], sshop: '', code: '', codeErr: '', sopen: '', smake: null, sdel: '', spage: 0 };
  return app.ply;
}
function plyRemember(run) {
  var st = plyUi();
  save.x.players = { v: 1, sort: st.sort, shop: st.shop, diff: st.diff, status: st.status, tag: st.tag, size: st.size, rate: st.rate, len: st.len, run: run || plyRun() };
  persist();
}
function plyFilterCount(st) {
  return (st.shop ? 1 : 0) + (st.tag ? 1 : 0) + (st.size !== 'all' ? 1 : 0) + (st.diff !== 'all' ? 1 : 0) + (st.status !== 'all' ? 1 : 0) + (st.rate !== 'all' ? 1 : 0) + (st.len !== 'all' ? 1 : 0);
}

/* ---------- playing a code ---------- */
// Opens a KSG1 or KSL1 code as a job of kind 'player'. Returns '' when it opened, or why not, in plain words.
function plyPlayCode(text, src) {
  var code = String(text || '').replace(/\s+/g, '');
  if (!code) return 'Paste a job code first.';
  if (code.length > PLY_CODE_MAX) return 'That code is too long to be a job.';
  var m = /KS([GL])1\.[A-Za-z0-9_-]+/.exec(code);
  if (!m) return 'That is not a job code. A job code starts with KSG1. or KSL1.';
  var rig = null, tree = null;
  try {
    if (m[1] === 'G') rig = KS.decode2(m[0]);
    else {
      tree = window.KaputLevels ? window.KaputLevels.decode(m[0]) : null;
      if (tree && window.KaputLevels.oneLevel(tree)) { rig = window.KaputLevels.toRig(tree); tree = null; }
    }
    if (rig) rig = KS.sanitize2(rig);
  } catch (e) { rig = null; tree = null; }
  if (!rig && !tree) return 'That code is damaged. Copy it again from where you found it.';
  if (rig) {
    if (src.skin && plySkinOk(src.skin)) rig.skin = src.skin;
    var v = null;
    try { v = KS.validate(rig, 200000); } catch (e) { v = null; }
    if (!v || !v.ok) return 'That job is broken, so it cannot be played.';
    return sigStart(rig, src) ? '' : 'That job could not be opened.';
  }
  if (typeof treeStart !== 'function') return 'Deep systems cannot be played here.';
  var tv = null;
  try { tv = window.KaputLevels.validate(tree, 200000); } catch (e) { tv = null; }
  if (!tv || !tv.ok) return 'That job is broken, so it cannot be played.';
  return treeStart({ tree: tree }, src) ? '' : 'That job could not be opened.';
}
// What the code of a shared job really is: { ok, par, rating, tree }. Worked out once per code, for the details sheet.
function plyCheck(j) {
  if (plyOwn(PLY.checks, j.code)) return PLY.checks[j.code];
  var out = { ok: false, par: null, rating: null, tree: false };
  try {
    var m = /^KS([GL])1\./.exec(j.code), rig = null, tree = null;
    if (m && m[1] === 'G') rig = KS.decode2(j.code);
    else if (m && window.KaputLevels) {
      tree = window.KaputLevels.decode(j.code);
      if (tree && window.KaputLevels.oneLevel(tree)) { rig = window.KaputLevels.toRig(tree); tree = null; }
    }
    if (rig) {
      rig = KS.sanitize2(rig);
      var v = rig ? KS.validate(rig, 200000) : null;
      if (v && v.ok) { out.ok = true; out.par = v.par; out.rating = typeof svcRatedRigRating === 'function' ? svcRatedRigRating(rig, v) : null; }
    } else if (tree) {
      var tv = window.KaputLevels.validate(tree, 200000);
      if (tv && tv.ok) { out.ok = true; out.par = tv.par; out.tree = true; }
    }
  } catch (e) { out.ok = false; }
  PLY.checks[j.code] = out;
  return out;
}
function plySrc(j, surprise) { var s = { kind: 'player', key: j.key, title: j.title, skin: j.skin }; if (surprise) s.surprise = 1; return s; }
// Plays a random board from the pool. Returns false when there is none.
function plySurprise(onlyFresh, not) {
  var pool = plyPool(plyModel(), onlyFresh, not);
  if (!pool.length) return false;
  var j = pool[Math.floor(Math.random() * pool.length)], st = plyUi(), run = plyRun(), was = plyRun();
  st.open = ''; st.arm = ''; st.rep = ''; st.maker = '';
  if (run.open) run.cur = 0;                                  // the last pick was left unfinished: the run is over
  run.open = 1;
  plyRemember(run);
  var why = plyPlayCode(j.code, plySrc(j, true));
  if (why) { plyRemember(was); toast(why); render(); }       // said why; no board opened, so the run is as it was
  return true;
}

/* ---------- the result: recording a play, the vote, the run ---------- */
// A finished job of kind 'player' (from the service screen or the tree screen). Keeps the best result, the vote, the
// first play and the first proof. A Surprise pick moves the run: proven adds one, anything else ends it.
function plyFinish(g, res) {
  var s = g && g.src, G = g && g.G;
  if (!s || !G) return;
  // An inspection proven sound ('cleared') is a proof, as everywhere else in the game.
  var proved = G.verdict === 'proven' || G.verdict === 'cleared';
  // A proof that cannot go on record (no shared list to write to) is kept for this visit, so the same board is not
  // picked again and does not add to the run twice.
  var again = plyKeyOk(s.key) && plyOwn(PLY.seen, s.key);
  if (proved && plyKeyOk(s.key)) PLY.seen[s.key] = 1;
  // Run it again on a pick is practice (src.again, as in shift.js and z-earn.js): its answer has been shown, so it
  // neither adds to the run nor ends it.
  if (s.surprise && !s.again) {
    var run = plyRun();
    run.cur = proved ? run.cur + (again ? 0 : 1) : 0;
    run.best = Math.max(run.best, run.cur);
    run.open = 0;
    plyRemember(run);
  }
  if (!plyKeyOk(s.key) || !plyCanWrite()) return;
  var prev = plyOwn(PLY.myPlays, s.key) ? PLY.myPlays[s.key] : null, now = Date.now();
  // A device clock set back never moves a play on record to an earlier time: the last play stays the latest, so the
  // first play (fa) and the first proof (pa) read back as they were kept (plyEntry drops an fa later than at).
  if (prev && prev.at > now) now = prev.at;
  // A first play of a board with the clock behind a full record: only the newest PLY_MAX_PLAYS are written
  // (plyPlaysOut), so it is stamped just after the oldest one kept and is never the play left out.
  if (!prev) {
    var ats = Object.keys(PLY.myPlays).filter(plyKeyOk).map(function (k) { return Number(PLY.myPlays[k] && PLY.myPlays[k].at) || 0; }).sort(function (a, b) { return b - a; });
    if (ats.length >= PLY_MAX_PLAYS && now <= ats[PLY_MAX_PLAYS - 1]) now = Math.min(1e13, ats[PLY_MAX_PLAYS - 1] + 1);
  }
  var e ={ s: G.solved ? 1 : 0, p: proved ? 1 : 0, t: Math.max(0, Math.min(1e6, Math.round(Number(res.total) || 0))), st: Math.max(0, Math.min(3, Math.floor(Number(res.stars) || 0))), v: prev ? prev.v : 0, at: now,
    fa: prev ? prev.fa : now, pa: 0, r: prev ? prev.r : 0 };
  e.pa = prev && prev.pa ? prev.pa : e.p ? now : 0;
  if (prev) {
    // A proof first, as everywhere else (better): a guess never replaces the stars and total of a proof, and the
    // first proof brings its own, so the Record and the Leaders only ever show what a proof took.
    if (prev.p !== e.p ? !!prev.p : !better({ stars: prev.st, total: prev.t }, { stars: e.st, total: e.t })) { e.st = prev.st; e.t = prev.t; }
    e.s = e.s || prev.s; e.p = e.p || prev.p;
  }
  PLY.myPlays[s.key] = e;
  PLY.model = null;
  plyPut('plays');
}
// The thumbs, after a shared job ends (shown once the play is on record), and Next board for another pick.
function plyVoteHTML(g) {
  var key = g && g.src && g.src.key, h = '';
  if (plyKeyOk(key) && plyCanWrite() && plyOwn(PLY.myPlays, key)) {
    var v = PLY.myPlays[key].v, j = plyFind(key), a = j ? j.agg : { up: 0, down: 0 };
    if (!j || j.author !== PLY.me) {
      h += '<span class="ply-votes" role="group" aria-label="Did you like this job?">' +
        '<button class="btn ply-vote" data-act="ply-vote" data-key="' + esc(key) + '" data-v="1" aria-pressed="' + (v > 0 ? 'true' : 'false') + '" aria-label="Thumbs up, ' + a.up + '">👍 ' + a.up + '</button>' +
        '<button class="btn ply-vote" data-act="ply-vote" data-key="' + esc(key) + '" data-v="-1" aria-pressed="' + (v < 0 ? 'true' : 'false') + '" aria-label="Thumbs down, ' + a.down + '">👎 ' + a.down + '</button></span>';
    }
  }
  var sn = g && g.src && g.src.series && typeof plySerNextHTML === 'function' ? plySerNextHTML(g) : '';
  if (sn) h += sn;
  else if (g && g.src && g.src.kind === 'player' && PLY.got.shelf && plyPool(plyModel(), false, key).length) h += '<button class="btn" data-act="ply-next">Next board</button>';
  return h;
}
function plyNoteHTML(g) {
  var s = g && g.src, key = s && s.key, run = s && s.surprise ? plyRun() : null, out = s && s.series && typeof plySerNoteHTML === 'function' ? plySerNoteHTML(g) : '';
  if (run) out += '<p class="muted ply-note">' + (run.cur ? 'Surprise run: ' + plural(run.cur, 'board', 'boards') + ' proven in a row.' : 'Surprise run over.') + ' Best: ' + run.best + '.</p>';
  if (!plyKeyOk(key)) return out;
  var j = plyFind(key);
  if (!PLY.db) return out + '<p class="muted ply-note">The shared list is not here, so this result stays on this device.</p>';
  // The list is here (the board came from it) but the page does not know who is playing: say that, not that it is gone.
  if (!PLY.me) return out + '<p class="muted ply-note">You are not signed in on this page, so this result stays on this device.</p>';
  if (!j) return out;
  // A play that could not go on record (plyFinish wrote nothing) is not a test of a fresh board: say where it stays.
  if (j.fresh && j.author !== PLY.me && !(plyCanWrite() && plyOwn(PLY.myPlays, key))) return out + '<p class="muted ply-note">This play could not be added to the shared list, so this result stays on this device.</p>';
  if (j.fresh && j.author !== PLY.me) return out + '<p class="muted ply-note">You tested a fresh board: ' + Math.min(j.agg.plays, PLY_FRESH) + ' of ' + PLY_FRESH + ' testers so far.</p>';
  return out + (j.agg.plays ? '<p class="muted ply-note">' + plural(j.agg.plays, 'player has', 'players have') + ' tried it, ' + plyPct(j.agg.proven, j.agg.plays) + ' proved it.</p>' : '');
}
SIG_KINDS.player = {
  label: function () { return 'Made by players'; },
  logId: function (g) { return g.src.key ? 'Player job: ' + String(g.src.title || 'Untitled job').slice(0, 60) : 'Job from a code'; },
  leave: 'players',
  finish: function (g, res) { plyFinish(g, res); },
  buttons: plyVoteHTML,
  note: plyNoteHTML
};
ACT['ply-vote'] = function (el) {
  var key = el && el.getAttribute('data-key'), v = Number(el && el.getAttribute('data-v'));
  if (!plyKeyOk(key) || (v !== 1 && v !== -1)) return;
  if (!plyCanWrite()) { toast('Votes need the shared list, and it is not here.'); return; }
  var e = plyOwn(PLY.myPlays, key) ? PLY.myPlays[key] : null, j = plyFind(key);
  if (!e) { toast('Play the job first, then say what you thought.'); return; }
  if (j && j.author === PLY.me) { toast('Your own boards take no votes from you.'); return; }
  e.v = e.v === v ? 0 : v;
  PLY.model = null;
  plyPut('plays');
  render();
};
ACT['ply-next'] = function () {
  var g = app.screen === 'treeplay' ? app.tree : app.sig, key = g && g.src && g.src.key;
  if (!plySurprise(false, key)) toast('No other board to play right now.');
};

/* ---------- the screen ---------- */
function plyChip(t, cls) { return '<span class="chip' + (cls ? ' ' + cls : '') + '">' + t + '</span>'; }
// The window, as far as it is known (0 where it is not), and the short phone of the style sheets (360x640).
function plyWin(k) { var n = typeof window !== 'undefined' ? Number(window[k]) : 0; return n > 0 ? n : 0; }
function plyShortPhone() { var w = plyWin('innerWidth'), h = plyWin('innerHeight'); return w > 0 && w < 521 && h > 0 && h < 761; }
function plyStars(n) { return '<span class="stars" role="img" aria-label="Stars: ' + n + ' of 3">' + starStr(n) + '</span>'; }
function plyStatus(j) {
  if (j.hidden) return plyChip('Hidden', 'ply-hid');
  return j.fresh ? plyChip('Fresh · ' + j.agg.plays + '/' + PLY_FRESH, 'ply-fresh') : plyChip('Popular');
}
function plyTile(j, lane) {
  var a = j.agg, tag = j.tags.length ? plyChip(esc(plyTagName(j.tags[0]))) : '';
  // By the board, not the tab: a search lists boards of both lanes on either tab.
  var meta = j.fresh ? 'testers ' + a.plays + ' of ' + PLY_FRESH + ' · par ' + (j.par === null ? '-' : j.par)
    : plural(a.plays, 'player', 'players') + ' · ' + plyPct(a.proven, a.plays) + ' proven · 👍 ' + a.up + ' 👎 ' + a.down;
  return '<button class="ply-tile' + (j.hidden ? ' is-hidden' : '') + '" data-act="ply-open" data-key="' + esc(j.key) + '"><span class="ply-tile-title">' + esc(j.title) + '</span>' +
    '<span class="ply-tile-chips">' + plyChip(esc(plyShopName(j.shop))) + (j.machine ? plyChip(j.shape.boards + ' boards', 'ply-mach') : '') + (j.diff ? plyChip(plyDiffName(j.diff)) : '') + tag + (j.hidden ? plyChip('Hidden', 'ply-hid') : '') + (j.mine ? plyStars(j.mine.st) : '') + '</span>' +
    '<span class="ply-tile-meta">' + meta + '</span>' +
    '<span class="ply-tile-by">by ' + esc(plyName(j.author)) + '</span></button>';
}
function plyPager(act, page, pages, n, size) {
  if (pages < 2) return '';
  return '<div class="fit-seg ply-pager"><button class="btn small" data-act="' + act + '" data-d="-1"' + (page <= 0 ? ' disabled' : '') + '>Earlier</button>' +
    '<span class="chip">' + (page * size + 1) + '–' + Math.min(n, page * size + size) + ' of ' + n + '</span>' +
    '<button class="btn small" data-act="' + act + '" data-d="1"' + (page >= pages - 1 ? ' disabled' : '') + '>Later</button></div>';
}
// What the panels say while the shared list is not (yet) here. '' once there is something to show.
function plyStateHTML() {
  if (PLY.state === 'off') return '<div class="empty ply-empty"><p>There is no shared list on this page yet. A job still travels as a code: make one, copy its code, and anyone can play it under Code.</p>' +
    '<button class="btn" data-act="fit-tab" data-view="players" data-tab="code">Play a code</button></div>';
  if (PLY.got.shelf && PLY.got.plays) return '';
  if (PLY.state === 'slow' || PLY.state === 'error') return '<div class="empty ply-empty"><p>The shared list is not answering.</p><button class="btn" data-act="ply-retry">Try again</button></div>';
  return '<p class="muted ply-loading" role="status">Loading the shared list…</p>';
}
function plyStale() {
  return PLY.state === 'slow' || PLY.state === 'error' ? '<p class="ply-stale" role="status">The shared list is not answering, so this may be out of date. <button class="link" data-act="ply-retry">Try again</button></p>' : '';
}
// Nothing to list: an invitation to build the first board (for the shop asked for, when there is one).
function plyEmptyMake(shop) {
  var where = shop ? ' for ' + esc(plyShopName(shop)) : '';
  return '<div class="empty ply-empty"><p><b>No player boards' + where + ' yet.</b> Be the first: build a scenario, check that it is fair, and share it. ' +
    'It lands in Fresh' + (shop ? ' and on the ' + esc(plyShopName(shop)) + ' page' : '') + ' for everyone who opens the game.</p>' +
    '<div class="actions"><button class="btn tool" data-act="go" data-to="write">Build a scenario</button>' + (shop ? '<button class="btn quiet" data-act="ply-shop-all">Every shop</button>' : '') + '</div></div>';
}
// A lane: Fresh or Popular.
function plyLaneHTML(st, M, lane) {
  var wait = plyStateHTML();
  if (wait) return wait;
  if (!M.jobs.some(plySeen)) return plyStale() + plyEmptyMake(st.shop);
  if (st.shop && !plyShopJobs(M, st.shop).length && !st.q) return plyStale() + plyEmptyMake(st.shop);
  var list = plyFiltered(M, st, lane), nf = plyFilterCount(st), pages = Math.max(1, Math.ceil(list.length / PLY_PAGE));
  st.page = Math.max(0, Math.min(pages - 1, st.page));
  var h = plyStale() + '<div class="ply-bar' + (lane === 'fresh' ? ' ply-bar-fresh' : '') + '"><label class="sr-only" for="ply-q">Search shared jobs</label><input id="ply-q" type="search" maxlength="60" placeholder="Search, or a Board ID" value="' + esc(st.q) + '">' +
    (lane === 'popular' ? '<label class="sr-only" for="ply-sort">Sort</label><select id="ply-sort">' + PLY_SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === st.sort ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' : '') +
    '<button class="btn small" data-act="ply-filters" aria-haspopup="dialog" aria-expanded="' + (st.filters ? 'true' : 'false') + '">Filters' + (nf ? ' · ' + nf : '') + '</button>' +
    '<button class="btn small" data-act="ply-surprise" data-lane="' + lane + '" title="Play a random board you have not proven">Surprise</button></div>';
  if (nf) {
    var chips = [st.shop ? plyChip(esc(plyShopName(st.shop))) : '', st.rate !== 'all' ? plyChip(st.rate === 'loved' ? 'Loved' : 'Liked') : '', st.len !== 'all' ? plyChip(plyLabel(PLY_LENS, st.len).split(':')[0]) : '',
      st.tag ? plyChip(esc(plyTagName(st.tag))) : '', st.size !== 'all' ? plyChip(plyLabel(PLY_SIZES, st.size)) : '', st.diff !== 'all' ? plyChip(plyDiffName(st.diff)) : '',
      st.status !== 'all' ? plyChip(plyLabel(PLY_STATUS, st.status)) : ''].filter(function (c) { return !!c; });
    // A phone's row holds about two chips beside Clear filters: seven wrapped to three lines and pushed the last
    // tiles under the tab bar. The rest are counted; the Filters sheet names them all.
    if (plyWin('innerWidth') > 0 && plyWin('innerWidth') < 521) {
      var used = 0, keep = 0;
      chips.forEach(function (c, i) { var px = c.replace(/<[^>]*>/g, '').length * 7 + 24; if (keep === i && (!i || used + px <= 170)) { used += px; keep = i + 1; } });
      if (keep < chips.length) chips = chips.slice(0, keep).concat([plyChip('+' + (chips.length - keep) + ' more')]);
    }
    h += '<p class="chips ply-active">' + chips.join('') + ' <button class="link" data-act="ply-clear">Clear filters</button></p>';
  }
  if (!list.length) {
    if (nf || st.q) return h + '<div class="empty ply-empty"><p>Nothing matches.</p><button class="btn" data-act="ply-clear">Clear filters</button></div>';
    return h + (lane === 'fresh'
      ? '<div class="empty ply-empty"><p>Every board has had its ' + PLY_FRESH + ' testers. New ones land here first.</p><button class="btn" data-act="fit-tab" data-view="players" data-tab="popular">See Popular</button></div>'
      : '<div class="empty ply-empty"><p>No board has had its ' + PLY_FRESH + ' testers yet. Be one: boards start in Fresh.</p><button class="btn" data-act="fit-tab" data-view="players" data-tab="fresh">Test a fresh board</button></div>');
  }
  // On a short phone the explanation gives its two lines to the filter chips or the not-answering notice.
  var lede = lane === 'fresh' && !(plyShortPhone() && (nf || plyStale())) ? '<p class="muted ply-lede">New boards. Each needs ' + PLY_FRESH + ' players to try it before it moves to Popular.</p>' : '';
  return h + lede + plyPager('ply-page', st.page, pages, list.length, PLY_PAGE) + '<div class="ply-grid">' + list.slice(st.page * PLY_PAGE, st.page * PLY_PAGE + PLY_PAGE).map(function (j) { return plyTile(j, lane); }).join('') + '</div>';
}
// The leaderboards: makers by points, fixers by boards proven, testers by fresh boards tried.
function plyBoardRows(M, which) {
  var src = which === 'makers' ? M.people.makers : which === 'fixers' ? M.people.fixers : M.people.testers;
  return Object.keys(src).filter(function (pid) { return src[pid] > 0; }).map(function (pid) { return { pid: pid, n: src[pid], f: M.people.firsts[pid] || 0 }; })
    .sort(function (a, b) { return b.n - a.n || b.f - a.f || (a.pid < b.pid ? -1 : a.pid > b.pid ? 1 : 0); });
}
function plyUnit(which, n) { return which === 'makers' ? plural(n, 'point', 'points') : which === 'fixers' ? plural(n, 'board proven', 'boards proven') : plural(n, 'board tested', 'boards tested'); }
function plyLeadersHTML(st, M) {
  var wait = plyStateHTML();
  if (wait) return wait;
  var rows = plyBoardRows(M, st.lb), pages = Math.max(1, Math.ceil(rows.length / PLY_LEAD_PAGE));
  st.lpage = Math.max(0, Math.min(pages - 1, st.lpage));
  plyNames(rows.slice(st.lpage * PLY_LEAD_PAGE, st.lpage * PLY_LEAD_PAGE + PLY_LEAD_PAGE).map(function (r) { return r.pid; }));
  var h = plyStale() + '<div class="fit-seg ply-lbseg" role="group" aria-label="Leaderboard">' + PLY_BOARDS.map(function (b) {
    return '<button class="btn small ply-fchip" data-act="ply-lb" data-v="' + b[0] + '" aria-pressed="' + (b[0] === st.lb ? 'true' : 'false') + '">' + b[1] + '</button>';
  }).join('') + '</div>';
  var why = st.lb === 'makers' ? 'Points for the boards you share: 2 a player, 10 a thumbs up, less 5 a thumbs down.' : st.lb === 'fixers' ? 'Player boards proven. A first proof breaks a tie.' : 'Boards tried while they were fresh, as one of their first ' + PLY_FRESH + ' players.';
  h += '<p class="muted ply-lede">' + why + '</p>';
  if (!rows.length) return h + '<div class="empty ply-empty"><p>No one is on this board yet.</p></div>';
  h += plyPager('ply-lpage', st.lpage, pages, rows.length, PLY_LEAD_PAGE) + '<ol class="ply-lb" start="' + (st.lpage * PLY_LEAD_PAGE + 1) + '">' +
    rows.slice(st.lpage * PLY_LEAD_PAGE, st.lpage * PLY_LEAD_PAGE + PLY_LEAD_PAGE).map(function (r) {
      return '<li' + (r.pid === PLY.me ? ' class="is-me"' : '') + '><button class="link" data-act="ply-maker" data-id="' + esc(r.pid) + '">' + esc(plyName(r.pid)) + '</button><span>' + plyUnit(st.lb, r.n) + (r.f ? ' · ' + plural(r.f, 'first proof', 'first proofs') : '') + '</span></li>';
    }).join('') + '</ol>';
  var at = -1;
  rows.forEach(function (r, i) { if (r.pid === PLY.me) at = i; });
  var run = plyRun();
  h += '<p class="ply-you">' + (PLY.me ? (at >= 0 ? 'You: <b>#' + (at + 1) + '</b>, ' + plyUnit(st.lb, rows[at].n) + '.' : 'You are not on this board yet.') : '') + (run.best ? ' Best Surprise run: ' + run.best + '.' : '') + '</p>';
  return h;
}
function plyMineHTML(st, M) {
  if (PLY.state === 'off') return plyStateHTML();
  if (PLY.user && !PLY.me) return '<div class="empty ply-empty"><p>Sign in on claude.ai to share jobs and see them here.</p></div>';
  var wait = plyStateHTML();
  if (wait) return wait;
  var mine = plySorted(M.jobs.filter(function (j) { return j.author === PLY.me; }), 'new'), lic = plyLicence();
  var head = '<p class="muted ply-count">' + mine.length + ' of ' + PLY_MAX_JOBS + ' shared · ' + plural(M.people.makers[PLY.me] || 0, 'maker point', 'maker points') +
    (lic.ok ? '' : ' · <b>Prove ' + PLY_LICENCE + ' jobs to share</b> (' + lic.n + ' so far)') + '</p>';
  if (!mine.length) return plyStale() + head + '<div class="empty ply-empty"><p>You have not shared a job yet. Build a scenario, check that it is fair, then press Share with players. It starts in Fresh, where the first ' + PLY_FRESH + ' players test it.</p><button class="btn tool" data-act="go" data-to="write">Build a scenario</button></div>';
  var pages = Math.max(1, Math.ceil(mine.length / PLY_PAGE));
  st.mpage = Math.max(0, Math.min(pages - 1, st.mpage));
  return plyStale() + head + plyPager('ply-mpage', st.mpage, pages, mine.length, PLY_PAGE) +
    '<ul class="ply-mine">' + mine.slice(st.mpage * PLY_PAGE, st.mpage * PLY_PAGE + PLY_PAGE).map(function (j) {
      var a = j.agg;
      return '<li><button class="link ply-mine-t" data-act="ply-open" data-key="' + esc(j.key) + '">' + esc(j.title) + '</button><span class="ply-mine-s">' + plyStatus(j) + ' ' + plural(a.plays, 'player', 'players') + ' · ' +
        plyPct(a.proven, a.plays) + ' proven · 👍 ' + a.up + ' 👎 ' + a.down + ' · ' + j.points + ' pts</span><span class="ply-mine-b">' +
        '<button class="btn small quiet" data-act="ply-unpub" data-key="' + esc(j.key) + '">Unpublish</button></span></li>';
    }).join('') + '</ul>';
}
function plyCodeHTML(st) {
  return '<div class="ply-code"><label for="ply-code">Paste a job code</label><textarea id="ply-code" rows="3" spellcheck="false" autocomplete="off" placeholder="KSG1.…">' + esc(st.code) + '</textarea>' +
    (st.codeErr ? '<p class="ply-err" role="alert">' + esc(st.codeErr) + '</p>' : '') +
    '<div class="actions"><button class="btn tool" data-act="ply-code-play">Play it</button></div>' +
    '<p class="muted">Build a scenario and Remix a job each copy a job as a code. It plays here even without the shared list, and the result stays on this device. A Board ID goes in the search box of Fresh or Popular.</p></div>';
}
function plyRecLine(w) { return w ? esc(plyName(w.pid)) + ' ' + plyStars(w.e.st) + ' ' + w.e.t : '-'; }
function plyDetailsHTML(st, j) {
  var a = j.agg, c = plyCheck(j), mine = j.author === PLY.me;
  plyNames([j.author].concat(j.top.map(function (w) { return w.pid; })));
  var by = '<p class="ply-by">by <button class="link" data-act="ply-maker" data-id="' + esc(j.author) + '">' + esc(plyName(j.author)) + '</button> · Board ID <b class="ply-bid">' + plyBoardId(j.id) + '</b></p>';
  // A question has the sheet to itself (the head still names the board). Added under the story and the figures it
  // put its two buttons below the fold of a phone's sheet.
  if (st.arm === j.key) {
    return by + '<div class="confirm" data-dismissible="ply-arm-no"><div><p><b>Remove this job for everyone?</b> It leaves the shared list. This cannot be undone.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ply-remove-yes" data-key="' + esc(j.key) + '">Yes, remove it</button><button class="btn" data-act="ply-arm-no">Not yet</button></div></div></div>';
  }
  if (st.rep === j.key) {
    return by + '<div class="confirm" data-dismissible="ply-rep-no"><div><p><b>Report this board?</b> For a board that is broken, rude or spam. When ' + PLY_REPORTS + ' or more players report it, and they are at least a third of its players, it is hidden until the page owner looks.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ply-rep-yes" data-key="' + esc(j.key) + '">Yes, report it</button><button class="btn" data-act="ply-rep-no">Not yet</button></div></div></div>';
  }
  // A long story on a short phone fills the About page: the figures move to Leaders, so Play stays on screen.
  var tight = plyShortPhone() && String(j.story || '').length > 160;
  var figs = '<dl class="ply-figs"><div><dt>Par</dt><dd>' + (c.ok ? c.par : '-') + '</dd></div><div><dt>Players</dt><dd>' + a.plays + '</dd></div><div><dt>Proven</dt><dd>' + plyPct(a.proven, a.plays) + '</dd></div>' +
    '<div><dt>Votes</dt><dd>👍 ' + a.up + ' 👎 ' + a.down + '</dd></div><div><dt>Record</dt><dd>' + plyRecLine(j.top[0]) + '</dd></div><div><dt>First proof</dt><dd>' + (j.first ? esc(plyName(j.first.pid)) : '-') + '</dd></div></dl>';
  var h = by + '<div class="fit-seg ply-otab" role="group" aria-label="Board">' + [['about', 'About'], ['top', 'Leaders']].map(function (t) {
      return '<button class="btn small ply-fchip" data-act="ply-otab" data-v="' + t[0] + '" aria-pressed="' + (st.otab === t[0] ? 'true' : 'false') + '">' + t[1] + '</button>';
    }).join('') + '</div>';
  if (st.otab === 'top') {
    h += (tight ? figs : '') + '<p class="muted">The best results: more stars first, then the lower total. First proof: ' + (j.first ? esc(plyName(j.first.pid)) : 'no one yet') + '.</p>';
    h += j.top.length ? '<ol class="ply-lb">' + j.top.map(function (w) { return '<li' + (w.pid === PLY.me ? ' class="is-me"' : '') + '><span>' + esc(plyName(w.pid)) + '</span><span>' + plyStars(w.e.st) + ' · total ' + w.e.t + '</span></li>'; }).join('') + '</ol>'
      : '<div class="empty ply-empty"><p>No one has proved it yet. Be the first.</p></div>';
  } else {
    h += (j.story ? '<p class="complaint">' + esc(j.story) + '</p>' : '') +
      '<p class="chips">' + plyChip(esc(plyShopName(j.shop))) + (j.diff ? plyChip(plyDiffName(j.diff)) : '') + j.tags.map(function (t) { return plyChip(esc(plyTagName(t))); }).join('') + (j.machine ? plyChip(plyMachineName(j.shape)) : '') + plyStatus(j) + '</p>' + (tight ? '' : figs);
    if (j.mine && !mine) h += '<p class="ply-yours">You played it: ' + (j.mine.p ? 'proven' : j.mine.s ? 'fixed' : 'not fixed') + '. ' + plyStars(j.mine.st) + (j.mine.r ? ' You reported it.' : '') + '</p>';
    if (j.hidden) h += '<p class="ply-err">Hidden: players reported it. Only its maker and the page owner see it.</p>';
  }
  if (!c.ok) h += '<p class="ply-err">This code does not make a playable job.</p>';
  var canRep = !mine && j.mine && plyCanWrite();
  return h + '<div class="actions"><button class="btn tool" data-act="ply-play" data-key="' + esc(j.key) + '"' + (c.ok ? '' : ' disabled') + '>Play</button>' +
    (canRep ? '<button class="btn quiet" data-act="ply-rep" data-key="' + esc(j.key) + '">' + (j.mine.r ? 'Take back report' : 'Report') + '</button>' : '') +
    (PLY.owner && !mine && plyCanWrite() ? '<button class="btn quiet" data-act="ply-remove" data-key="' + esc(j.key) + '">Remove</button>' : '') + '</div>';
}
// A player's sheet: what they made, what they proved and tested.
function plyMakerHTML(M, pid) {
  var jobs = plySorted(M.jobs.filter(function (j) { return j.author === pid && plySeen(j); }), 'top'), P = M.people;
  var plays = jobs.reduce(function (n, j) { return n + j.agg.plays; }, 0), up = jobs.reduce(function (n, j) { return n + j.agg.up; }, 0);
  var h = '<dl class="ply-figs"><div><dt>Maker points</dt><dd>' + (P.makers[pid] || 0) + '</dd></div><div><dt>Boards</dt><dd>' + jobs.length + '</dd></div><div><dt>Their players</dt><dd>' + plays + '</dd></div>' +
    '<div><dt>Thumbs up</dt><dd>' + up + '</dd></div><div><dt>Proven</dt><dd>' + (P.fixers[pid] || 0) + '</dd></div><div><dt>Tested</dt><dd>' + (P.testers[pid] || 0) + '</dd></div></dl>';
  h += jobs.length ? '<ul class="ply-mine ply-mk">' + jobs.slice(0, 6).map(function (j) {
    return '<li><button class="link ply-mine-t" data-act="ply-open" data-key="' + esc(j.key) + '">' + esc(j.title) + '</button><span class="ply-mine-s">' + plyStatus(j) + ' ' + esc(plyShopName(j.shop)) + ' · ' + plural(j.agg.plays, 'player', 'players') + ' · 👍 ' + j.agg.up + '</span></li>';
  }).join('') + '</ul>' + (jobs.length > 6 ? '<p class="muted">And ' + (jobs.length - 6) + ' more in Popular and Fresh.</p>' : '') : '<p class="muted">No boards shared.</p>';
  return h;
}
function plyChips(k, list, cur) {
  return '<div class="fit-seg" role="group">' + list.map(function (x) {
    return '<button class="btn small ply-fchip" data-act="ply-f" data-k="' + k + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (x[0] === cur ? 'true' : 'false') + '">' + x[1] + '</button>';
  }).join('') + '</div>';
}
// The filters as a grid of pickers, so seven of them fit one phone screen. Each picker changes the list at once.
var PLY_FKEYS = ['shop', 'rate', 'len', 'tag', 'diff', 'size', 'status'];
function plyFiltersHTML(st, M) {
  var shops = [['', 'Every shop']].concat(plyShops(M, st.shop).map(function (id) { return [id, esc(plyShopName(id))]; }));
  var rows = [['shop', 'Shop', shops, st.shop], ['rate', 'Rating', PLY_RATES, st.rate], ['len', 'Length', PLY_LENS, st.len], ['tag', 'Label', [['', 'Any']].concat(PLY_TAGS), st.tag],
    ['diff', 'Difficulty', PLY_DIFFS, st.diff], ['size', 'Size', PLY_SIZES, st.size], ['status', 'For you', PLY_STATUS, st.status]];
  return '<div class="ply-fgrid">' + rows.map(function (r) {
    return '<div class="field"><label for="ply-fs-' + r[0] + '">' + r[1] + '</label><select id="ply-fs-' + r[0] + '">' + r[2].map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === r[3] ? ' selected' : '') + '>' + o[1] + '</option>';
    }).join('') + '</select></div>';
  }).join('') + '</div><p class="muted ply-fnote">Rating counts once ' + PLY_RATE_MIN + ' players have voted.</p>' +
    '<div class="actions"><button class="btn tool" data-act="ply-filters-close">Done</button><button class="btn quiet" data-act="ply-clear">Clear filters</button></div>';
}
PLY_FKEYS.forEach(function (k) {
  ON_CHANGE['ply-fs-' + k] = function (t) { ACT['ply-f']({ getAttribute: function (a) { return a === 'data-k' ? k : a === 'data-v' ? String(t.value || '') : null; } }); };
});
var PLY_TABS = [['fresh', 'Fresh'], ['popular', 'Popular'], ['series', 'Series'], ['leaders', 'Leaders'], ['mine', 'Yours'], ['code', 'Code']];
function plyView() {
  var st = plyUi(), M = plyModel();
  var dflt = PLY.state === 'off' ? 'code' : M.jobs.some(function (j) { return !j.fresh && plySeen(j); }) || !plyFreshCount(M) ? 'popular' : 'fresh';
  var cur = fitCur('players', PLY_TABS.map(function (t) { return t[0]; }), dflt);
  plyNames(M.jobs.map(function (j) { return j.author; }).filter(function (a, i, all) { return all.indexOf(a) === i; }));
  var nf = plyFreshCount(M);
  var h = topBar() + '<header class="section fit-head"><h1>Made by players</h1><p class="lede fit-lede">Boards other players built. Test the fresh ones, prove the popular ones, climb the leaders.</p></header>' +
    fitTabs('players', PLY_TABS.map(function (t) { return t[0] === 'fresh' && nf ? [t[0], t[1] + ' <span class="ply-n">' + nf + '</span>'] : t; }), cur, 'Made by players');
  h += fitPanel('players', 'fresh', cur === 'fresh' ? plyLaneHTML(st, M, 'fresh') : '', cur, 'ply-panel') + fitPanel('players', 'popular', cur === 'popular' ? plyLaneHTML(st, M, 'popular') : '', cur, 'ply-panel') +
    fitPanel('players', 'series', cur === 'series' && typeof plySerTabHTML === 'function' ? plySerTabHTML(st, M) : '', cur, 'ply-panel') +
    fitPanel('players', 'leaders', cur === 'leaders' ? plyLeadersHTML(st, M) : '', cur, 'ply-panel') + fitPanel('players', 'mine', plyMineHTML(st, M), cur, 'ply-panel') + fitPanel('players', 'code', plyCodeHTML(st), cur, 'ply-panel');
  var open = st.open ? plyFind(st.open) : null;
  if (st.open && (!open || !plySeen(open))) { st.open = ''; st.arm = ''; st.rep = ''; open = null; }
  if (open) h += fitSheet('ply-close', esc(open.title), plyDetailsHTML(st, open), 'ply-sheet');
  else if (st.maker && PLY.got.shelf) h += fitSheet('ply-maker-close', esc(plyName(st.maker) === 'you' ? 'You' : plyName(st.maker)), plyMakerHTML(M, st.maker), 'ply-sheet');
  else if ((st.smake || st.sopen) && PLY.got.shelf && typeof plySerSheets === 'function') h += plySerSheets(st, M);
  else if (st.filters && (cur === 'fresh' || cur === 'popular')) h += fitSheet('ply-filters-close', 'Filters', plyFiltersHTML(st, M), 'ply-sheet');
  var un = st.unpub ? plyFind(st.unpub) : null;
  if (st.unpub && (!un || un.author !== PLY.me)) st.unpub = '';
  else if (un) {
    h += fitSheet('ply-unpub-no', 'Unpublish this job?', '<p><b>' + esc(un.title) + '</b> leaves the shared list. Players who tried it keep their results, but no one new can find it.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ply-unpub-yes" data-key="' + esc(un.key) + '">Yes, unpublish</button><button class="btn" data-act="ply-unpub-no">Not yet</button></div>', 'ply-sheet');
  }
  return h;
}
SCREENS.players = plyView;
// Work lists it with the jobs, not under Challenges: player boards are jobs like any other. Build leads with it too.
function plyRowMeta() {
  if (PLY.state === 'off') return 'Play from a code';
  if (!PLY.got.shelf || !PLY.got.plays) return 'Shared jobs';
  var M = plyModel(), nf = plyFreshCount(M), ns = M.series.filter(function (s) { return !s.broken; }).length;
  return nf ? nf + ' fresh to test' : plural(M.jobs.filter(plySeen).length, 'job', 'jobs') + ' shared' + (ns ? ' · ' + plural(ns, 'series', 'series') : '');
}
HOME_ROWS.push({ section: 'make', group: 'Play', order: 10, html: function () {
  return rowButton('players', 'Play what players made', 'Jobs other players built and shared.', plyRowMeta());
} });
// The back arrow of Made by players leads where the player came from: a shop's page, else Community.
AFTER_RENDER.push(function () {
  var s = String(app.screen || '');
  if (/^shop-[a-z0-9-]+$/.test(s) || s === 'make') app.plyFrom = s;
  // Leaving by the browser's or the phone's Back closes this screen's sheets as their x does (nothing is committed), so
  // none of them is open again, unasked, on the next visit. The share sheet belongs to the screen it was asked on.
  var ui = app.ply;
  if (!ui || typeof ui !== 'object') return;
  if (s !== 'players') { ui.open = ''; ui.arm = ''; ui.rep = ''; ui.maker = ''; ui.unpub = ''; ui.filters = false; ui.sopen = ''; ui.sdel = ''; ui.smake = null; }
  if (ui.share && ui.shareOn && ui.shareOn !== s) ui.share = false;
});
Object.defineProperty(BACK_TO, 'players', { configurable: true, enumerable: true, get: function () {
  var f = app.plyFrom;
  if (typeof f === 'string' && /^shop-[a-z0-9-]+$/.test(f) && SCREENS[f]) return [f, plyShopName(f.slice(5))];
  return ['make', SHELL_LABEL.make];
} });
// Every shop's page has a card for its player boards: first among the shop's sets once it has some, last while it has
// none (then it asks for the first one). Not shown on a page with no shared list.
function plyShopRowHTML(id) {
  var name = esc(plyShopName(id)), desc, meta, cls = '';
  if (!PLY.got.shelf || !PLY.got.plays) { desc = 'Boards players built for this shop.'; meta = 'Loading'; }
  else {
    var M = plyModel(), list = plyShopJobs(M, id), nf = list.filter(function (j) { return j.fresh && j.author !== PLY.me && !j.mine; }).length;
    var ns = typeof plySerShop === 'function' ? plySerShop(M, id).length : 0;
    if (!list.length) { desc = 'None yet for ' + name + '. Build the first board and it shows here.'; meta = 'Be first'; cls = ' ply-row-empty'; }
    else {
      var top = plySorted(list.filter(function (j) { return !j.fresh; }), 'top')[0];
      // No popular board yet and none new to this player (their own, or already tried): say what is there, not "0".
      desc = (top ? 'Top: ' + esc(top.title) + ' · 👍 ' + top.agg.up : nf ? plural(nf, 'new board needs', 'new boards need') + ' testers' : plural(list.length, 'new board', 'new boards') + ', waiting for more testers') + (ns ? ' · ' + plural(ns, 'series', 'series') : '') + '.';
      if (nf && top) desc += ' ' + plural(nf, 'new one needs', 'new ones need') + ' testers.';
      meta = plural(list.length, 'board', 'boards');   // short: on a phone the tile shows only the title and this line
    }
  }
  return '<button class="row ply-row' + cls + '" data-act="ply-shop" data-shop="' + esc(id) + '"><span class="row-title">By players</span><span class="row-desc">' + desc + '</span><span class="row-meta">' + meta + '</span>' + rowIcon('players') + '</button>';
}
(typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS : []).forEach(function (p) {
  HOME_ROWS.push({ section: 'trades', group: p.name, get order() { return PLY.got.shelf && plyShopJobs(plyModel(), p.id).length ? 5 : 95; },
    when: function () { return PLY.state !== 'off'; }, html: function () { return plyShopRowHTML(p.id); } });
});
/* ---------- actions ---------- */
ACT['ply-open'] = function (el) { var st = plyUi(), j = plyFind(el && el.getAttribute('data-key')); if (j && plySeen(j)) { st.open = j.key; st.otab = 'about'; st.arm = ''; st.rep = ''; st.maker = ''; st.filters = false; render(); } };
ACT['ply-close'] = function () { var st = plyUi(); st.open = ''; st.arm = ''; st.rep = ''; render(); };
ACT['ply-otab'] = function (el) { var v = el && el.getAttribute('data-v'); plyUi().otab = v === 'top' ? 'top' : 'about'; render(); };
ACT['ply-maker'] = function (el) { var st = plyUi(), id = el && el.getAttribute('data-id'); if (plyIdOk(id)) { st.maker = id; st.open = ''; st.arm = ''; st.rep = ''; render(); } };
ACT['ply-maker-close'] = function () { plyUi().maker = ''; render(); };
ACT['ply-lb'] = function (el) { var st = plyUi(); st.lb = plyPick(PLY_BOARDS, el && el.getAttribute('data-v'), 'makers'); st.lpage = 0; render(); };
ACT['ply-lpage'] = function (el) { var st = plyUi(); st.lpage += Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1; render(); };
ACT['ply-filters'] = function () { var st = plyUi(); st.filters = !st.filters; render(); };
ACT['ply-filters-close'] = function () { plyUi().filters = false; render(); };
ACT['ply-f'] = function (el) {
  var st = plyUi(), k = el && el.getAttribute('data-k'), v = el && el.getAttribute('data-v');
  if (k === 'shop') st.shop = plyShopOk(v) ? v : '';
  else if (k === 'rate') st.rate = plyPick(PLY_RATES, v, 'all');
  else if (k === 'len') st.len = plyPick(PLY_LENS, v, 'all');
  else if (k === 'tag') st.tag = plyTagOk(v) ? v : '';
  else if (k === 'size') st.size = plyPick(PLY_SIZES, v, 'all');
  else if (k === 'diff') st.diff = plyPick(PLY_DIFFS, v, 'all');
  else if (k === 'status') st.status = plyPick(PLY_STATUS, v, 'all');
  else return;
  st.page = 0;
  plyRemember();
  render();
};
ACT['ply-clear'] = function () { var st = plyUi(); st.q = ''; st.shop = ''; st.tag = ''; st.size = 'all'; st.diff = 'all'; st.status = 'all'; st.rate = 'all'; st.len = 'all'; st.page = 0; plyRemember(); render(); };
// Every shop: only the shop filter comes off. The other filters and the search stay as the player set them.
ACT['ply-shop-all'] = function () { var st = plyUi(); st.shop = ''; st.page = 0; st.spage = 0; plyRemember(); render(); };
// From a shop's page: the players' boards of that shop, every other filter cleared.
ACT['ply-shop'] = function (el) {
  var id = el && el.getAttribute('data-shop'), st = plyUi();
  if (!plyShopOk(id)) return;
  st.q = ''; st.shop = id; st.tag = ''; st.size = 'all'; st.diff = 'all'; st.status = 'all'; st.rate = 'all'; st.len = 'all'; st.page = 0; st.filters = false;
  plyRemember();
  app.fitTab = app.fitTab || {};
  var M = plyModel(), mine = plyShopJobs(M, id);
  app.fitTab.players = mine.some(function (j) { return !j.fresh; }) || !mine.length ? 'popular' : 'fresh';
  go('players');
};
ACT['ply-page'] = function (el) { var st = plyUi(); st.page += Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1; render(); };
ACT['ply-mpage'] = function (el) { var st = plyUi(); st.mpage += Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1; render(); };
ON_INPUT['ply-q'] = function (t) { var st = plyUi(); st.q = String(t.value || '').slice(0, 60); st.page = 0; render(); };
ON_CHANGE['ply-sort'] = function (t) { var st = plyUi(); st.sort = plyPick(PLY_SORTS, String(t.value || ''), 'top'); st.page = 0; plyRemember(); render(); };
ON_INPUT['ply-code'] = function (t) { var st = plyUi(); st.code = String(t.value || '').slice(0, PLY_CODE_MAX + 2000); st.codeErr = ''; };
ACT['ply-code-play'] = function () {
  var st = plyUi();
  st.codeErr = plyPlayCode(st.code, { kind: 'player', key: '' });
  if (st.codeErr) render();
};
ACT['ply-play'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j) return;
  st.open = ''; st.arm = ''; st.rep = '';
  var why = plyPlayCode(j.code, plySrc(j));
  if (why) { st.open = j.key; toast(why); render(); }
};
ACT['ply-surprise'] = function (el) {
  var fresh = el && el.getAttribute('data-lane') === 'fresh';
  if (!plySurprise(fresh)) { toast(fresh ? 'You have tried every fresh board.' : 'You have proved every board here.'); render(); }
};
ACT['ply-test'] = function () { if (!plySurprise(true)) { toast('You have tried every fresh board.'); render(); } };
ACT['ply-retry'] = function () { if (PLY.db) plySubscribe(); else plyConnect(); render(); };
// Reports: a player who has played a board can report it (and take it back). Enough reports hide it.
ACT['ply-rep'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j || j.author === PLY.me || !j.mine || !plyCanWrite()) return;
  if (j.mine.r) { PLY.myPlays[j.key].r = 0; PLY.model = null; plyPut('plays'); toast('Report taken back.'); render(); return; }
  st.rep = j.key; render();
};
ACT['ply-rep-no'] = function () { plyUi().rep = ''; render(); };
ACT['ply-rep-yes'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j || st.rep !== j.key || j.author === PLY.me || !plyCanWrite() || !plyOwn(PLY.myPlays, j.key)) return;
  st.rep = '';
  PLY.myPlays[j.key].r = 1;
  PLY.model = null;
  plyPut('plays');
  toast('Reported. Thank you.');
  render();
};
// Moderation: the artifact's owner can take another person's job off the shared list. It asks first.
ACT['ply-remove'] = function (el) { var st = plyUi(), j = plyFind(el && el.getAttribute('data-key')); if (j && PLY.owner && j.author !== PLY.me) { st.arm = j.key; render(); } };
ACT['ply-arm-no'] = function () { plyUi().arm = ''; render(); };
ACT['ply-remove-yes'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j || st.arm !== j.key || !PLY.owner || j.author === PLY.me || !plyCanWrite()) return;
  st.arm = ''; st.open = '';
  var raw = PLY.shelf[j.author], jobs = plyShelfJobs(raw).filter(function (x) { return x.id !== j.id; }).map(plyJobOut), p;
  var doc = plyShelfDoc(jobs, typeof plySerList === 'function' ? plySerList(raw) : []);
  try { p = Promise.resolve(PLY.db.doc('shelf/' + j.author).set(doc)); } catch (e) { p = Promise.reject(e); }
  p.then(function () { toast('Removed from the shared list.'); }, function (e) { toast(plyErrText(e)); });
  render();
};
ACT['ply-unpub'] = function (el) { var st = plyUi(), j = plyFind(el && el.getAttribute('data-key')); if (j && j.author === PLY.me) { st.unpub = j.key; render(); } };
ACT['ply-unpub-no'] = function () { plyUi().unpub = ''; render(); };
ACT['ply-unpub-yes'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j || st.unpub !== j.key || j.author !== PLY.me || !plyCanWrite()) return;
  st.unpub = '';
  PLY.myShelf = PLY.myShelf.filter(function (x) { return x.id !== j.id; });
  PLY.model = null;
  plyPut('shelf');
  toast('Unpublished.');
  render();
};

/* ---------- sharing from Build: Build a scenario (src/ext/svc-write.js) and Remix a job draw the button and the sheet ---------- */
function plyMakerJob() {
  if (app.screen === 'remix' && typeof rxMakerJob === 'function') return rxMakerJob();   // a remix shares the same way (src/ext/svc-remix.js)
  if (app.screen === 'write' && typeof wsMakerJob === 'function') return wsMakerJob();
  return { st: { fault: null, title: '', story: '' }, A: null, v: null };
}
// The maker licence: jobs proven anywhere in the game. The page owner needs none.
function plyLicence() {
  var n = 0;
  try { n = sigData().proven; } catch (e) { n = 0; }
  return { ok: PLY.owner || n >= PLY_LICENCE, n: n };
}
function plyDayStart() { var d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); }
// The broken part's name when the title or story about to be shared says it, else '' (the check of Build a scenario,
// src/ext/svc-write.js wsTellsCulprit, on what the share would write: a remix types its own title and story).
function plyTells(st, A) {
  if (typeof wsTellsCulprit !== 'function' || !A || !st) return '';
  try {
    var title = plyStr(st.title, 60), story = plyStr(st.story, 300);
    if (A.tree) return wsTellsCulprit({ kind: 'tree', tree: { fault: A.tree.fault, boards: A.tree.boards, title: title, story: story } });
    // An inspection with nothing wrong has no broken part to name (its st.fault only stands in: wsMakerJob).
    if (A.rig) return wsTellsCulprit({ kind: 'flat', rig: { fault: A.rig.fault || (A.rig.inspect ? null : st.fault), parts: A.rig.parts, title: title, story: story } });
  } catch (e) { /* a shape this check does not know: say nothing */ }
  return '';
}
// Why this job cannot be shared now, in a few words, or ''.
function plyShareWhy(st, A, v) {
  if (!A || !A.ok || !st.fault || !v || !v.ok) return 'Break it and check it first: only a fair job can be shared.';
  if (v.par <= 1) return 'Too easy to share yet. The checker says how to make it harder.';
  if (v.par > (A.tree ? PLY_PAR_MACHINE : PLY_PAR_FLAT)) return 'Too long to share yet: par ' + v.par + ', the most is ' + (A.tree ? PLY_PAR_MACHINE + ' for a whole machine' : PLY_PAR_FLAT + ' for one board') + '. The checker says how to trim it.';
  var code = plyCodeOf(A);
  if (code.length > PLY_CODE_MAX || !code) return 'Too big to share with players. Copy its code or pass the file on instead.';
  if (PLY.state === 'off' || !PLY.db) return 'There is no shared list on this page yet. Copy its code instead: anyone can play it from the code.';
  if (PLY.user && !PLY.me) return 'Sign in on claude.ai to share.';
  if (PLY.readOnly) return 'You cannot share from this page.';
  if (!plyCanWrite()) return 'The shared list is still loading.';
  var lic = plyLicence();
  if (!lic.ok) return 'Prove ' + PLY_LICENCE + ' jobs at the bench before you share (you have ' + lic.n + '). Makers who know the bench make fairer jobs.';
  if (!plyStr(st.title, 60)) return 'Give it a title first.';
  if (plyStr(st.story, 300).length < PLY_STORY_MIN) return 'Write the customer’s story first: what they say is wrong, in a sentence or two.';
  var told = plyTells(st, A);
  if (told) return 'The title or story names ' + told + ', the broken part. Say what the customer notices instead.';
  var again = PLY.myShelf.some(function (j) { return j.code === code; });
  if (PLY.myShelf.reduce(function (n, j) { return n + (j.code === code ? 0 : j.code.length); }, code.length) > PLY_SHELF_MAX) return 'Your shelf is out of room for a machine this big. Unpublish a large one first.';
  if (!again && plyModel().jobs.some(function (j) { return j.author !== PLY.me && j.code === code; })) return 'Someone already shares this exact job. Change it to make it your own.';
  if (!again && PLY.myShelf.filter(function (j) { return j.pub >= plyDayStart(); }).length >= PLY_DAY_NEW) return 'You shared ' + PLY_DAY_NEW + ' new boards today, the most for a day. Share this one tomorrow.';
  return '';
}
function plyShareButton(st, A, v) {
  var why = plyShareWhy(st, A, v);
  return '<button class="btn" data-act="ply-share"' + (why ? ' aria-disabled="true" title="' + esc(why) + '"' : '') + '>Share with players</button>';
}
// The code a made job is shared as: a single board, or a whole machine (src/levels.js). '' when it will not encode.
function plyCodeOf(A) {
  try { return A && A.tree ? String(window.KaputLevels.encode(A.tree) || '') : A && A.rig ? KS.encode2(A.rig) : ''; } catch (e) { return ''; }
}
function plySkinOf(A) { var s = A && (A.tree ? A.tree.skin : A.rig && A.rig.skin); return plySkinOk(s) ? s : 'electric'; }
function plyShareSheet(st, A, v) {
  var ui = plyUi();
  if (!ui.share) return '';
  if (ui.shareOn && ui.shareOn !== app.screen) { ui.share = false; return ''; }   // asked for on another screen (Build a scenario, Remix)
  if (plyShareWhy(st, A, v)) { ui.share = false; return ''; }
  var code = plyCodeOf(A), again = PLY.myShelf.some(function (j) { return j.code === code; }), full = !again && PLY.myShelf.length >= PLY_MAX_JOBS;
  if (!plyShopOk(ui.sshop)) ui.sshop = plyGuessShop(A);
  var shops = typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS : [];
  var pick = '<div class="field ply-shoppick"><label for="ply-share-shop">Shop page</label><select id="ply-share-shop">' + shops.map(function (p) {
    return '<option value="' + esc(p.id) + '"' + (p.id === ui.sshop ? ' selected' : '') + '>' + esc(p.name) + '</option>';
  }).join('') + '</select></div>';
  var h = pick + '<dl class="ply-figs"><div><dt>Title</dt><dd>' + esc(plyStr(st.title, 60) || 'Untitled job') + '</dd></div><div><dt>Par</dt><dd>' + v.par + '</dd></div>' + (A.tree ? '<div><dt>What</dt><dd>A whole machine, ' + plural(A.tree.boards.length, 'board', 'boards') + (plyShape(code).levels > 2 ? ', ' + plyShape(code).levels + ' levels' : '') + '</dd></div>' : '') + '</dl>';
  if (full) {
    return fitSheet('ply-share-no', 'Share with players', h + '<p class="ply-err">You already share ' + PLY_MAX_JOBS + ' jobs, the most there is room for. Unpublish one in Made by players first.</p>' +
      '<div class="actions"><button class="btn" data-act="ply-share-no">Close</button></div>', 'ply-sheet');
  }
  var ready = ui.tags.length > 0;
  return fitSheet('ply-share-no', 'Share with players', h + '<h3>Labels <span class="muted">· one or two</span></h3><div class="fit-seg ply-tags" role="group" aria-label="Labels">' + PLY_TAGS.map(function (t) {
    var on = ui.tags.indexOf(t[0]) >= 0;
    return '<button class="btn small ply-fchip" data-act="ply-tag" data-v="' + t[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (!on && ui.tags.length >= 2 ? ' aria-disabled="true"' : '') + '>' + t[1] + '</button>';
  }).join('') + '</div>' +
    '<p>Everyone who opens this page will see it, with your name, here and on the ' + esc(plyShopName(ui.sshop)) + ' page.' + (again ? ' You shared this job before: sharing it again updates it. It keeps its players and its place.' : plyBackPlays(code) >= PLY_FRESH ? ' You shared this job before: it comes back with the players it had.' : ' It starts in Fresh until ' + PLY_FRESH + ' players have tried it.') + '</p>' +
    '<div class="actions"><button class="btn tool" data-act="ply-share-yes"' + (ready ? '' : ' aria-disabled="true" title="Pick a label first"') + '>Yes, share it</button><button class="btn" data-act="ply-share-no">Not now</button></div>', 'ply-sheet');
}
// A new board's id comes from its code, so a board unpublished and shared again is the same board: its plays, votes
// and reports (all kept by author/id in the players' own docs) and its place in a series count again. Only when
// another board of this shelf already has that id is one drawn at random.
function plyCodeId(code) {
  var a = 2166136261, b = 5381, s = String(code || '');
  for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; }
  return ('0000' + a.toString(36)).slice(-4) + ('0000' + b.toString(36)).slice(-4);
}
// How many other players have a play on record for the board this code would be, when it is not on the shelf now: a
// board unpublished and shared again gets them back at once, so the share sheet does not promise it a start in Fresh.
// Kept with the model, which is worked out again whenever the shared list changes.
function plyBackPlays(code) {
  var M = plyModel(), id = plyCodeId(code), n = 0;
  if (!M.back) M.back = Object.create(null);
  if (typeof M.back[code] === 'number') return M.back[code];
  if (PLY.me && /^[a-z0-9]{8}$/.test(id) && !(PLY.myShelf && PLY.myShelf.some(function (j) { return j.id === id; }))) {
    var k = PLY.me + '/' + id;
    Object.keys(PLY.plays).forEach(function (pid) { if (pid !== PLY.me && plyOwn(plyPlayMap(PLY.plays[pid]), k)) n++; });
  }
  M.back[code] = n;
  return n;
}
function plyNewId(code) {
  var id = code ? plyCodeId(code) : '', n = 0;
  if (/^[a-z0-9]{8}$/.test(id) && !(PLY.myShelf && PLY.myShelf.some(function (j) { return j.id === id; }))) return id;
  do { id = ''; for (var i = 0; i < 8; i++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36)); }
  while (n++ < 20 && PLY.myShelf && PLY.myShelf.some(function (j) { return j.id === id; }));
  return id;
}
ACT['ply-share'] = function () {
  var m = plyMakerJob(), why = plyShareWhy(m.st, m.A, m.v), ui = plyUi();
  if (why) { toast(why); return; }
  var code = plyCodeOf(m.A), prev = PLY.myShelf.filter(function (j) { return j.code === code; })[0];
  ui.tags = prev ? prev.tags.slice() : [];
  ui.sshop = prev ? plyShopOf(prev) : plyGuessShop(m.A);
  ui.share = true; ui.shareOn = String(app.screen || '');
  render();
};
// The shop a new board is listed in, until the maker picks another: the "shop:" line of a written scenario, else its kind.
function plyGuessShop(A) {
  var text = '';
  try { if (app.screen === 'write' && typeof wsState === 'function') text = String(wsState().text || ''); } catch (e) { text = ''; }
  var m = /^\s*shop:\s*(.+?)\s*$/im.exec(text), name = m ? m[1].toLowerCase() : '';
  var hit = name && typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS.filter(function (p) { return p.name.toLowerCase() === name; })[0] : null;
  return hit ? hit.id : plyRemixShop() || plySkinShop(plySkinOf(A));
}
// A remix starts in the shop of the job it was made from (Motorcycles, not Automotive for every job drawn as a car):
// the shop that lists the job's set, the player's own shop first when it is one of them. '' when that is not known.
function plyRemixShop() {
  try {
    var rx = app.screen === 'remix' ? app.rx : null, id = rx && rx.rig && typeof rx.set === 'string' ? rx.set : '';
    if (!id || typeof SHELL_SHOPS === 'undefined') return '';
    var ids = SHELL_SHOPS.filter(function (p) { return Array.isArray(p.sets) && p.sets.indexOf(id) >= 0 && plyShopOk(p.id); }).map(function (p) { return p.id; });
    if (!ids.length && typeof sigSets === 'function') sigSets().forEach(function (s) { if (s && s.id === id && plyShopOk(s.shop) && !ids.length) ids.push(s.shop); });
    var mine = typeof shellShop === 'function' ? shellShop() : '';
    return ids.indexOf(mine) >= 0 ? mine : ids[0] || '';
  } catch (e) { return ''; }
}
ON_CHANGE['ply-share-shop'] = function (t) { var v = String(t.value || ''), ui = plyUi(); if (plyShopOk(v) && ui.sshop !== v) { ui.sshop = v; render(); } };   // drawn again: the sentence under it names the shop
ACT['ply-tag'] = function (el) {
  var ui = plyUi(), t = el && el.getAttribute('data-v'), at = ui.tags.indexOf(t);
  if (!plyTagOk(t)) return;
  if (at >= 0) ui.tags.splice(at, 1);
  else if (ui.tags.length < 2) ui.tags.push(t);
  else { toast('Two labels at most. Take one off first.'); return; }
  render();
};
ACT['ply-share-no'] = function () { plyUi().share = false; render(); };
ACT['ply-share-yes'] = function () {
  var m = plyMakerJob(), why = plyShareWhy(m.st, m.A, m.v), ui = plyUi();
  if (why) { ui.share = false; toast(why); render(); return; }
  var code = plyCodeOf(m.A);
  if (!code || code.length > PLY_CODE_MAX) { ui.share = false; toast('That job is too big to share.'); render(); return; }
  var at = -1;
  PLY.myShelf.forEach(function (j, i) { if (j.code === code) at = i; });
  if (at < 0 && PLY.myShelf.length >= PLY_MAX_JOBS) { ui.share = false; toast('You already share ' + PLY_MAX_JOBS + ' jobs. Unpublish one first.'); render(); return; }
  if (!ui.tags.length) { toast('Pick a label first: it helps players find your board.'); return; }
  ui.share = false;
  var rating = !m.A.tree && typeof svcRatedRigRating === 'function' ? svcRatedRigRating(m.A.rig, m.v) : null, now = Date.now(), prev = at >= 0 ? PLY.myShelf[at] : null;
  var job = { id: prev ? prev.id : plyNewId(code), code: code, title: plyStr(m.st.title, 60) || 'Untitled job', story: plyStr(m.st.story, 300),
    skin: plySkinOf(m.A), par: m.v.par, rating: rating === null || !isFinite(rating) ? null : rating, at: now, pub: prev ? prev.pub || prev.at : now, tags: plyTags(ui.tags), shop: plyShopOk(ui.sshop) ? ui.sshop : plyGuessShop(m.A) };
  if (prev) PLY.myShelf[at] = job; else PLY.myShelf.push(job);
  PLY.model = null;
  plyPut('shelf');
  var back = !prev && plyFind(PLY.me + '/' + job.id);       // shared before, unpublished, and back with its players
  toast(prev ? 'Updated. It is in Made by players.' : back && !back.fresh ? 'Shared. It is back with the players it had, Board ID ' + plyBoardId(job.id) + '.' : 'Shared. It is in Fresh, Board ID ' + plyBoardId(job.id) + '.');
  render();
};

plyConnect();
// For tools and the tests, which run the bundle headless.
window.KaputPlayers = { state: function () { return PLY.state; }, rule: { page: PLY_PAGE, maxJobs: PLY_MAX_JOBS, maxPlays: PLY_MAX_PLAYS, codeMax: PLY_CODE_MAX, shelfMax: PLY_SHELF_MAX, parFlat: PLY_PAR_FLAT, parMachine: PLY_PAR_MACHINE, fresh: PLY_FRESH, licence: PLY_LICENCE, dayNew: PLY_DAY_NEW } };
