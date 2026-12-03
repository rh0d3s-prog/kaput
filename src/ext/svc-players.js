/* svc-players: Made by players (#players). Jobs made in the block maker and shared through the page's runtime
   database, for everyone who opens the page. Named svc-players so it loads after signal.js (SIG_KINDS) and the block
   maker, and before tree.js; functions are shared through the one UI closure.
   The database (claude.use('db'), shared by every viewer) holds two collections, one doc per person:
     shelf/<authorId> = { v: 1, jobs: [ { id, code, title, story, skin, par, rating, at } ] }   at most 12 jobs
       id [a-z0-9]{6,10}; code a KSG1 or KSL1 share code, at most 12000 characters. title, story, skin, par and rating
       are copies for the list: on play the code is the truth (decoded, sanitized and validated again).
     plays/<playerId> = { v: 1, r: { '<authorId>/<jobId>': { s, p, t, st, v, at } } }           the newest 300
       s solved 0|1, p proven 0|1, t total, st stars 0-3 (the best result is kept), v vote -1|0|1, at last play.
   Everything read from the database is untrusted: every field is checked, clamped and escaped, and keys such as
   __proto__ are ignored. Plays, solved and proven rates, votes, Top rated ((up + 1) / (up + down + 2)) and trending
   (plays in the last 7 days) are worked out here from the whole of both collections, read up to 200 docs each: the
   page assumes tens of authors and hundreds of players. Names come from the user capability when drawn, never stored.
   The UI state lives in app.ply; the sort and filters are remembered in save.x.players = { v, sort, skin, diff, status }.
   Shared jobs and pasted codes are played as kind 'player' (SIG_KINDS below); a deep system plays on the tree screen,
   which calls plyFinish and plyVoteHTML for this kind. Without a database the page still plays a pasted code. */
var PLY_MAX_JOBS = 12, PLY_MAX_PLAYS = 300, PLY_READ = 200, PLY_PAGE = 6, PLY_CODE_MAX = 12000, PLY_WAIT_MS = 10000, PLY_WEEK = 7 * 864e5;
var PLY_SORTS = [['top', 'Top rated'], ['played', 'Most played'], ['trending', 'Trending'], ['new', 'Newest'], ['hard', 'Hardest'], ['easy', 'Easiest']];
var PLY_DIFFS = [['all', 'All'], ['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
var PLY_STATUS = [['all', 'All'], ['new', 'New to you'], ['solved', 'Solved'], ['open', 'Not solved']];
/* PLY: the connection. state: 'wait' (asking for the database), 'off' (none here), 'load' (subscribed, waiting for
   the store), 'on', 'slow' (no answer in 10 s), 'error' (a listener died). shelf and plays hold the raw docs by id;
   myShelf and myPlays are this viewer's own docs, read from them and changed here first, then written one at a time. */
var PLY = { db: null, user: null, me: null, owner: false, state: 'wait', shelf: {}, plays: {}, got: { shelf: false, plays: false }, fresh: { shelf: false, plays: false },
  unsub: [], gen: 0, names: {}, myShelf: null, myPlays: null, busy: {}, dirty: {}, last: {}, readOnly: false, model: null, checks: {} };

/* ---------- reading untrusted data ---------- */
function plyOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function plyObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function plyNum(x, lo, hi) { return typeof x === 'number' && isFinite(x) && x >= lo && x <= hi ? x : null; }
function plyStr(x, n) { return typeof x === 'string' ? x.slice(0, n * 2).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n) : ''; }
// A doc id or author id as the store's path grammar allows it, and never a key that reaches Object.prototype.
function plyIdOk(id) { return typeof id === 'string' && /^[A-Za-z0-9_.~:@+-]{1,200}$/.test(id) && id !== '.' && id !== '..' && !badKey(id); }
function plyKeyOk(k) { var m = typeof k === 'string' ? /^([^/]{1,200})\/([a-z0-9]{6,10})$/.exec(k) : null; return !!m && plyIdOk(m[1]); }
function plySkinOk(s) { return typeof s === 'string' && /^[a-z]{1,16}$/.test(s) && plyOwn(SKIN_LABEL, s); }
function plyJob(j) {
  if (!plyObj(j)) return null;
  var id = typeof j.id === 'string' && /^[a-z0-9]{6,10}$/.test(j.id) ? j.id : '';
  var code = typeof j.code === 'string' && j.code.length <= PLY_CODE_MAX && /^KS[GL]1\.[A-Za-z0-9_-]+$/.test(j.code) ? j.code : '';
  if (!id || !code) return null;
  var par = plyNum(j.par, 0, 999), rating = plyNum(j.rating, 400, 2400), at = plyNum(j.at, 0, 1e13);
  return { id: id, code: code, title: plyStr(j.title, 60) || 'Untitled job', story: plyStr(j.story, 300), skin: plySkinOk(j.skin) ? j.skin : 'electric',
    par: par === null ? null : Math.round(par), rating: rating === null ? null : Math.round(rating), at: at || 0 };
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
function plyJobOut(j) { return { id: j.id, code: j.code, title: j.title, story: j.story, skin: j.skin, par: j.par, rating: j.rating, at: j.at }; }
function plyEntry(e) {
  if (!plyObj(e)) return null;
  var st = plyNum(e.st, 0, 3), t = plyNum(e.t, 0, 1e6), at = plyNum(e.at, 0, 1e13);
  return { s: e.s === 1 ? 1 : 0, p: e.p === 1 ? 1 : 0, t: t === null ? 0 : Math.round(t), st: st === null ? 0 : Math.floor(st), v: e.v === 1 ? 1 : e.v === -1 ? -1 : 0, at: at || 0 };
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
  keys.forEach(function (k) { var e = map[k]; r[k] = { s: e.s, p: e.p, t: e.t, st: e.st, v: e.v, at: e.at }; });
  return r;
}
function plyDiff(r) { return r === null ? '' : r < 1000 ? 'easy' : r < 1300 ? 'medium' : 'hard'; }
function plyDiffName(d) { return d === 'easy' ? 'Easy' : d === 'medium' ? 'Medium' : d === 'hard' ? 'Hard' : ''; }
function plyPct(n, d) { return d ? Math.round(100 * n / d) + '%' : '-'; }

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
    plyAsk(function () { return u.isOwner(); }, function (o) { PLY.owner = o === true; plyRedraw(); });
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
  PLY.state = 'load'; PLY.fresh = { shelf: false, plays: false };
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
  PLY.got[name] = true;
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
  if (PLY.got.shelf && !PLY.busy.shelf && !PLY.dirty.shelf) PLY.myShelf = plyShelfJobs(plyOwn(PLY.shelf, PLY.me) ? PLY.shelf[PLY.me] : null);
  if (PLY.got.plays && !PLY.busy.plays && !PLY.dirty.plays) PLY.myPlays = plyPlayMap(plyOwn(PLY.plays, PLY.me) ? PLY.plays[PLY.me] : null);
  PLY.model = null;
}
var PLY_REDRAW = { players: 1, work: 1, write: 1, remix: 1 };
function plyRedraw() {
  if (!started) return;
  var g = app.screen === 'sigplay' ? app.sig : app.screen === 'treeplay' ? app.tree : null;
  if (PLY_REDRAW[app.screen] || (g && g.src && g.src.kind === 'player')) render();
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
// is out is written once it lands. A refused write puts the doc back as the store has it.
function plyPut(kind) {
  if (!PLY.db || !PLY.me || (kind === 'shelf' ? !PLY.myShelf : !PLY.myPlays)) return;
  if (PLY.busy[kind]) { PLY.dirty[kind] = true; return; }
  var body = kind === 'shelf' ? { v: 1, jobs: PLY.myShelf.map(plyJobOut) } : { v: 1, r: plyPlaysOut(PLY.myPlays) }, json = JSON.stringify(body);
  PLY.dirty[kind] = false;
  if (PLY.last[kind] === json) return;
  PLY.busy[kind] = true;
  var p;
  try { p = Promise.resolve(PLY.db.doc(kind + '/' + PLY.me).set(body)); } catch (e) { p = Promise.reject(e); }
  p.then(function () {
    PLY.busy[kind] = false; PLY.last[kind] = json;
    if (PLY.dirty[kind]) plyPut(kind); else { plyMine(); plyRedraw(); }
  }, function (e) {
    PLY.busy[kind] = false; PLY.dirty[kind] = false; PLY.last[kind] = '';
    if (e && e.code === 'invalid_argument') PLY.readOnly = true;
    toast(plyErrText(e));
    plyMine();
    plyRedraw();
  });
}
function plyCanWrite() { return !!(PLY.db && PLY.me && !PLY.readOnly && PLY.got.shelf && PLY.got.plays && PLY.myShelf && PLY.myPlays); }

/* ---------- the shared list, worked out ---------- */
function plyModel() {
  if (PLY.model) return PLY.model;
  var jobs = [], by = {}, authors = Object.keys(PLY.shelf), players = Object.keys(PLY.plays), since = Date.now() - PLY_WEEK;
  if (PLY.me && PLY.myShelf && authors.indexOf(PLY.me) < 0) authors.push(PLY.me);
  if (PLY.me && PLY.myPlays && players.indexOf(PLY.me) < 0) players.push(PLY.me);
  authors.forEach(function (a) {
    var list = a === PLY.me && PLY.myShelf ? PLY.myShelf.map(plyJobOut) : plyShelfJobs(PLY.shelf[a]);
    list.forEach(function (j) {
      j.author = a; j.key = a + '/' + j.id; j.agg = { plays: 0, solved: 0, proven: 0, up: 0, down: 0, trend: 0 };
      jobs.push(j); by[j.key] = j;
    });
  });
  players.forEach(function (pid) {
    var r = pid === PLY.me && PLY.myPlays ? PLY.myPlays : plyPlayMap(PLY.plays[pid]);
    Object.keys(r).forEach(function (k) {
      if (!plyOwn(by, k)) return;
      var a = by[k].agg, e = r[k];
      a.plays++; a.solved += e.s; a.proven += e.p;
      if (e.v > 0) a.up++; else if (e.v < 0) a.down++;
      if (e.at >= since) a.trend++;
    });
  });
  jobs.forEach(function (j) {
    j.score = (j.agg.up + 1) / (j.agg.up + j.agg.down + 2);
    j.diff = plyDiff(j.rating);
    j.mine = PLY.me && PLY.myPlays && plyOwn(PLY.myPlays, j.key) ? PLY.myPlays[j.key] : null;
  });
  PLY.model = { jobs: jobs, by: by };
  return PLY.model;
}
function plyFind(key) { var M = plyModel(); return typeof key === 'string' && plyOwn(M.by, key) ? M.by[key] : null; }
function plyRatingCmp(dir) {
  return function (a, b) { if (a.rating === null || b.rating === null) return (a.rating === null) - (b.rating === null); return dir * (a.rating - b.rating); };
}
var PLY_CMP = {
  top: function (a, b) { return b.score - a.score || b.agg.plays - a.agg.plays; },
  played: function (a, b) { return b.agg.plays - a.agg.plays; },
  trending: function (a, b) { return b.agg.trend - a.agg.trend || b.agg.plays - a.agg.plays; },
  'new': function () { return 0; },
  hard: plyRatingCmp(-1),
  easy: plyRatingCmp(1)
};
// Newest first breaks every tie, then the key, so the order is the same on every device.
function plySorted(list, sort) {
  var f = plyOwn(PLY_CMP, sort) ? PLY_CMP[sort] : PLY_CMP.top;
  return list.slice().sort(function (a, b) { return f(a, b) || b.at - a.at || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });
}
function plyStatusOk(j, s) { return s === 'new' ? !j.mine : s === 'solved' ? !!(j.mine && j.mine.s) : s === 'open' ? !!(j.mine && !j.mine.s) : true; }
function plyFiltered(M, st) {
  var q = st.q.toLowerCase().trim();
  return plySorted(M.jobs.filter(function (j) {
    if (st.skin && j.skin !== st.skin) return false;
    if (st.diff !== 'all' && j.diff !== st.diff) return false;
    if (!plyStatusOk(j, st.status)) return false;
    return !q || (j.title + '\n' + j.story + '\n' + plyName(j.author)).toLowerCase().indexOf(q) >= 0;
  }), st.sort);
}
// The trades present in the shared list, in SKIN_LABEL order.
function plySkins(M) { var have = {}; M.jobs.forEach(function (j) { have[j.skin] = 1; }); return Object.keys(SKIN_LABEL).filter(function (s) { return plyOwn(have, s); }); }

/* ---------- names, resolved when drawn ---------- */
function plyName(id) { return id === PLY.me ? 'you' : (plyOwn(PLY.names, id) && PLY.names[id]) || 'A player'; }
function plyNames(ids) {
  var u = PLY.user;
  if (!u || typeof u.profiles !== 'function' || !ids.length) return;
  plyAsk(function () { return u.profiles(ids.slice(0, 200)); }, function (ps) {
    if (!plyObj(ps)) return;
    var changed = false;
    ids.forEach(function (id) {
      var p = plyOwn(ps, id) ? ps[id] : null, n = p && typeof p.name === 'string' ? plyStr(p.name, 40) : '';
      if (!plyOwn(PLY.names, id) || PLY.names[id] !== n) { PLY.names[id] = n; changed = true; }
    });
    if (changed) plyRedraw();
  });
}

/* ---------- the UI state ---------- */
function plyPick(list, v, d) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return v; return d; }
function plyLabel(list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return ''; }
function plyUi() {
  if (app.ply) return app.ply;
  var s = plyObj(save.x.players) ? save.x.players : {};
  app.ply = { q: '', sort: plyPick(PLY_SORTS, s.sort, 'top'), skin: plySkinOk(s.skin) ? s.skin : '', diff: plyPick(PLY_DIFFS, s.diff, 'all'), status: plyPick(PLY_STATUS, s.status, 'all'),
    page: 0, mpage: 0, open: '', arm: '', unpub: '', filters: false, share: false, code: '', codeErr: '' };
  return app.ply;
}
function plyRemember() { var st = plyUi(); save.x.players = { v: 1, sort: st.sort, skin: st.skin, diff: st.diff, status: st.status }; persist(); }
function plyFilterCount(st) { return (st.skin ? 1 : 0) + (st.diff !== 'all' ? 1 : 0) + (st.status !== 'all' ? 1 : 0); }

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
    if (!v || !v.ok) return 'That job does not hold together, so it cannot be played.';
    return sigStart(rig, src) ? '' : 'That job could not be opened.';
  }
  if (typeof treeStart !== 'function') return 'Deep systems cannot be played here.';
  var tv = null;
  try { tv = window.KaputLevels.validate(tree, 200000); } catch (e) { tv = null; }
  if (!tv || !tv.ok) return 'That job does not hold together, so it cannot be played.';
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
function plySrc(j) { return { kind: 'player', key: j.key, title: j.title, skin: j.skin }; }

/* ---------- the result: recording a play, and the vote ---------- */
// A finished job of kind 'player' (from the service screen or the tree screen). Keeps the best result and the vote.
function plyFinish(g, res) {
  var s = g && g.src, G = g && g.G;
  if (!s || !G || !plyKeyOk(s.key) || !plyCanWrite()) return;
  var prev = plyOwn(PLY.myPlays, s.key) ? PLY.myPlays[s.key] : null;
  var e = { s: G.solved ? 1 : 0, p: G.verdict === 'proven' ? 1 : 0, t: Math.max(0, Math.min(1e6, Math.round(Number(res.total) || 0))), st: Math.max(0, Math.min(3, Math.floor(Number(res.stars) || 0))), v: prev ? prev.v : 0, at: Date.now() };
  if (prev) {
    if (!better({ stars: prev.st, total: prev.t }, { stars: e.st, total: e.t })) { e.st = prev.st; e.t = prev.t; }
    e.s = e.s || prev.s; e.p = e.p || prev.p;
  }
  PLY.myPlays[s.key] = e;
  PLY.model = null;
  plyPut('plays');
}
// The thumbs, after a shared job ends. Shown only once the play is on record.
function plyVoteHTML(g) {
  var key = g && g.src && g.src.key;
  if (!plyKeyOk(key) || !plyCanWrite() || !plyOwn(PLY.myPlays, key)) return '';
  var v = PLY.myPlays[key].v, j = plyFind(key), a = j ? j.agg : { up: 0, down: 0 };
  return '<span class="ply-votes" role="group" aria-label="Did you like this job?">' +
    '<button class="btn ply-vote" data-act="ply-vote" data-key="' + esc(key) + '" data-v="1" aria-pressed="' + (v > 0 ? 'true' : 'false') + '" aria-label="Thumbs up, ' + a.up + '">👍 ' + a.up + '</button>' +
    '<button class="btn ply-vote" data-act="ply-vote" data-key="' + esc(key) + '" data-v="-1" aria-pressed="' + (v < 0 ? 'true' : 'false') + '" aria-label="Thumbs down, ' + a.down + '">👎 ' + a.down + '</button></span>';
}
function plyNoteHTML(g) {
  var key = g && g.src && g.src.key;
  if (!plyKeyOk(key)) return '';
  var j = plyFind(key);
  if (!PLY.db || !PLY.me) return '<p class="muted ply-note">The shared list is not here, so this result stays on this device.</p>';
  return j && j.agg.plays ? '<p class="muted ply-note">' + plural(j.agg.plays, 'player has', 'players have') + ' tried it.</p>' : '';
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
  var e = plyOwn(PLY.myPlays, key) ? PLY.myPlays[key] : null;
  if (!e) { toast('Play the job first, then say what you thought.'); return; }
  e.v = e.v === v ? 0 : v;
  PLY.model = null;
  plyPut('plays');
  render();
};

/* ---------- the screen ---------- */
function plyChip(t) { return '<span class="chip">' + t + '</span>'; }
function plyStars(n) { return '<span class="stars" role="img" aria-label="Your stars: ' + n + ' of 3">' + starStr(n) + '</span>'; }
function plyTile(j) {
  var a = j.agg;
  return '<button class="ply-tile" data-act="ply-open" data-key="' + esc(j.key) + '"><span class="ply-tile-title">' + esc(j.title) + '</span>' +
    '<span class="ply-tile-chips">' + plyChip(esc(SKIN_LABEL[j.skin])) + (j.diff ? plyChip(plyDiffName(j.diff)) : '') + (j.mine ? plyStars(j.mine.st) : '') + '</span>' +
    '<span class="ply-tile-meta">' + plural(a.plays, 'play', 'plays') + ' · ' + (a.plays ? plyPct(a.proven, a.plays) + ' proven' : 'new') + ' · 👍 ' + a.up + ' 👎 ' + a.down + '</span>' +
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
  if (PLY.state === 'off') return '<div class="empty ply-empty"><p>There is no shared list on this page yet. A job still travels as a code: make one, copy its code, and anyone can play it under Play a code.</p>' +
    '<button class="btn" data-act="fit-tab" data-view="players" data-tab="code">Play a code</button></div>';
  if (PLY.got.shelf && PLY.got.plays) return '';
  if (PLY.state === 'slow' || PLY.state === 'error') return '<div class="empty ply-empty"><p>The shared list is not answering.</p><button class="btn" data-act="ply-retry">Try again</button></div>';
  return '<p class="muted ply-loading" role="status">Loading the shared list…</p>';
}
function plyStale() {
  return PLY.state === 'slow' || PLY.state === 'error' ? '<p class="ply-stale" role="status">The shared list is not answering, so this may be out of date. <button class="link" data-act="ply-retry">Try again</button></p>' : '';
}
function plyBrowseHTML(st, M) {
  var wait = plyStateHTML();
  if (wait) return wait;
  if (!M.jobs.length) return plyStale() + '<div class="empty ply-empty"><p>Nothing is shared yet. Write a scenario, check that it is fair, and share it with players.</p><button class="btn tool" data-act="go" data-to="write">Write a scenario</button></div>';
  var list = plyFiltered(M, st), nf = plyFilterCount(st), pages = Math.max(1, Math.ceil(list.length / PLY_PAGE));
  st.page = Math.max(0, Math.min(pages - 1, st.page));
  var h = plyStale() + '<div class="ply-bar"><label class="sr-only" for="ply-q">Search shared jobs</label><input id="ply-q" type="search" maxlength="60" placeholder="Search title, story or maker" value="' + esc(st.q) + '">' +
    '<label class="sr-only" for="ply-sort">Sort</label><select id="ply-sort">' + PLY_SORTS.map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === st.sort ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select>' +
    '<button class="btn small" data-act="ply-filters" aria-haspopup="dialog" aria-expanded="' + (st.filters ? 'true' : 'false') + '">Filters' + (nf ? ' · ' + nf : '') + '</button></div>';
  if (nf) {
    h += '<p class="chips ply-active">' + (st.skin ? plyChip(esc(SKIN_LABEL[st.skin] || st.skin)) : '') + (st.diff !== 'all' ? plyChip(plyDiffName(st.diff)) : '') +
      (st.status !== 'all' ? plyChip(plyLabel(PLY_STATUS, st.status)) : '') + ' <button class="link" data-act="ply-clear">Clear filters</button></p>';
  }
  if (!list.length) return h + '<div class="empty ply-empty"><p>Nothing matches.</p><button class="btn" data-act="ply-clear">Clear filters</button></div>';
  return h + plyPager('ply-page', st.page, pages, list.length, PLY_PAGE) + '<div class="ply-grid">' + list.slice(st.page * PLY_PAGE, st.page * PLY_PAGE + PLY_PAGE).map(plyTile).join('') + '</div>';
}
function plyMineHTML(st, M) {
  if (PLY.state === 'off') return plyStateHTML();
  if (PLY.user && !PLY.me) return '<div class="empty ply-empty"><p>Sign in on claude.ai to share jobs and see them here.</p></div>';
  var wait = plyStateHTML();
  if (wait) return wait;
  var mine = plySorted(M.jobs.filter(function (j) { return j.author === PLY.me; }), 'new');
  if (!mine.length) return plyStale() + '<div class="empty ply-empty"><p>You have not shared a job yet. Write a scenario, check that it is fair, then press Share with players.</p><button class="btn tool" data-act="go" data-to="write">Write a scenario</button></div>';
  var pages = Math.max(1, Math.ceil(mine.length / PLY_PAGE));
  st.mpage = Math.max(0, Math.min(pages - 1, st.mpage));
  return plyStale() + '<p class="muted ply-count">' + mine.length + ' of ' + PLY_MAX_JOBS + ' shared.</p>' + plyPager('ply-mpage', st.mpage, pages, mine.length, PLY_PAGE) +
    '<ul class="ply-mine">' + mine.slice(st.mpage * PLY_PAGE, st.mpage * PLY_PAGE + PLY_PAGE).map(function (j) {
      var a = j.agg;
      return '<li><button class="link ply-mine-t" data-act="ply-open" data-key="' + esc(j.key) + '">' + esc(j.title) + '</button><span class="ply-mine-s">' + esc(SKIN_LABEL[j.skin]) + ' · ' + plural(a.plays, 'play', 'plays') + ' · ' +
        plyPct(a.proven, a.plays) + ' proven · 👍 ' + a.up + ' 👎 ' + a.down + '</span><span class="ply-mine-b">' +
        '<button class="btn small quiet" data-act="ply-unpub" data-key="' + esc(j.key) + '">Unpublish</button></span></li>';
    }).join('') + '</ul>';
}
function plyCodeHTML(st) {
  return '<div class="ply-code"><label for="ply-code">Paste a job code</label><textarea id="ply-code" rows="3" spellcheck="false" autocomplete="off" placeholder="KSG1.…">' + esc(st.code) + '</textarea>' +
    (st.codeErr ? '<p class="ply-err" role="alert">' + esc(st.codeErr) + '</p>' : '') +
    '<div class="actions"><button class="btn tool" data-act="ply-code-play">Play it</button></div>' +
    '<p class="muted">Write a scenario and Remix a job each copy a job as a code. It plays here even without the shared list, and the result stays on this device.</p></div>';
}
function plyDetailsHTML(st, j) {
  var a = j.agg, c = plyCheck(j), rating = c.ok && c.rating !== null ? c.rating : j.rating, diff = plyDiff(rating), mine = j.author === PLY.me;
  var h = (j.story ? '<p class="complaint">' + esc(j.story) + '</p>' : '') +
    '<p class="chips">' + plyChip(esc(SKIN_LABEL[j.skin])) + (diff ? plyChip(plyDiffName(diff)) : '') + (rating !== null ? plyChip('Rated ' + rating) : '') + (c.tree ? plyChip('Deep system') : '') + '</p>' +
    '<dl class="ply-figs"><div><dt>Par</dt><dd>' + (c.ok ? c.par : '-') + '</dd></div><div><dt>Played</dt><dd>' + a.plays + '</dd></div><div><dt>Solved</dt><dd>' + plyPct(a.solved, a.plays) + '</dd></div>' +
    '<div><dt>Proven</dt><dd>' + plyPct(a.proven, a.plays) + '</dd></div><div><dt>Votes</dt><dd>👍 ' + a.up + ' 👎 ' + a.down + '</dd></div><div><dt>Made by</dt><dd>' + esc(plyName(j.author)) + '</dd></div></dl>';
  if (j.mine) h += '<p class="ply-yours">You played it: ' + (j.mine.p ? 'proven' : j.mine.s ? 'fixed' : 'not fixed') + '. ' + plyStars(j.mine.st) + '</p>';
  if (!c.ok) h += '<p class="ply-err">This code does not make a playable job.</p>';
  if (st.arm === j.key) {
    return h + '<div class="confirm" data-dismissible="ply-arm-no"><div><p><b>Remove this job for everyone?</b> It leaves the shared list. This cannot be undone.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ply-remove-yes" data-key="' + esc(j.key) + '">Yes, remove it</button><button class="btn" data-act="ply-arm-no">Not yet</button></div></div></div>';
  }
  return h + '<div class="actions"><button class="btn tool" data-act="ply-play" data-key="' + esc(j.key) + '"' + (c.ok ? '' : ' disabled') + '>Play</button>' +
    (PLY.owner && !mine && plyCanWrite() ? '<button class="btn quiet" data-act="ply-remove" data-key="' + esc(j.key) + '">Remove</button>' : '') + '</div>';
}
function plyChips(k, list, cur) {
  return '<div class="fit-seg" role="group">' + list.map(function (x) {
    return '<button class="btn small ply-fchip" data-act="ply-f" data-k="' + k + '" data-v="' + esc(x[0]) + '" aria-pressed="' + (x[0] === cur ? 'true' : 'false') + '">' + x[1] + '</button>';
  }).join('') + '</div>';
}
function plyFiltersHTML(st, M) {
  var skins = [['', 'All']].concat(plySkins(M).map(function (s) { return [s, esc(SKIN_LABEL[s])]; }));
  return '<h3>Kind of system</h3>' + plyChips('skin', skins, st.skin) + '<h3>Difficulty</h3>' + plyChips('diff', PLY_DIFFS, st.diff) + '<h3>Status</h3>' + plyChips('status', PLY_STATUS, st.status) +
    '<div class="actions"><button class="btn tool" data-act="ply-filters-close">Done</button><button class="btn quiet" data-act="ply-clear">Clear filters</button></div>';
}
function plyView() {
  var st = plyUi(), M = plyModel(), cur = fitCur('players', ['browse', 'mine', 'code'], PLY.state === 'off' ? 'code' : 'browse');
  var want = [];
  M.jobs.forEach(function (j) { if (j.author !== PLY.me && !plyOwn(PLY.names, j.author) && want.indexOf(j.author) < 0) want.push(j.author); });
  plyNames(want);
  var h = topBar() + '<header class="section fit-head"><h1>Made by players</h1><p class="lede fit-lede">Jobs other players built and shared. Prove one, then say what you thought.</p></header>' +
    fitTabs('players', [['browse', 'Browse'], ['mine', 'Your jobs'], ['code', 'Play a code']], cur, 'Made by players');
  h += fitPanel('players', 'browse', plyBrowseHTML(st, M), cur, 'ply-panel') + fitPanel('players', 'mine', plyMineHTML(st, M), cur, 'ply-panel') + fitPanel('players', 'code', plyCodeHTML(st), cur, 'ply-panel');
  var open = st.open ? plyFind(st.open) : null;
  if (st.open && !open) { st.open = ''; st.arm = ''; }
  if (open) h += fitSheet('ply-close', esc(open.title), plyDetailsHTML(st, open), 'ply-sheet');
  else if (st.filters && cur === 'browse') h += fitSheet('ply-filters-close', 'Filters', plyFiltersHTML(st, M), 'ply-sheet');
  var un = st.unpub ? plyFind(st.unpub) : null;
  if (st.unpub && (!un || un.author !== PLY.me)) st.unpub = '';
  else if (un) {
    h += fitSheet('ply-unpub-no', 'Unpublish this job?', '<p><b>' + esc(un.title) + '</b> leaves the shared list. Players who tried it keep their results, but no one new can find it.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ply-unpub-yes" data-key="' + esc(un.key) + '">Yes, unpublish</button><button class="btn" data-act="ply-unpub-no">Not yet</button></div>', 'ply-sheet');
  }
  return h;
}
SCREENS.players = plyView;
HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 8, html: function () {
  var meta = PLY.state === 'off' ? 'Play from a code' : PLY.got.shelf ? plural(plyModel().jobs.length, 'job', 'jobs') + ' shared' : 'Shared jobs';
  return rowButton('players', 'Made by players', 'Jobs other players built and shared.', meta);
} });

/* ---------- actions ---------- */
ACT['ply-open'] = function (el) { var st = plyUi(), j = plyFind(el && el.getAttribute('data-key')); if (j) { st.open = j.key; st.arm = ''; st.filters = false; render(); } };
ACT['ply-close'] = function () { var st = plyUi(); st.open = ''; st.arm = ''; render(); };
ACT['ply-filters'] = function () { var st = plyUi(); st.filters = !st.filters; render(); };
ACT['ply-filters-close'] = function () { plyUi().filters = false; render(); };
ACT['ply-f'] = function (el) {
  var st = plyUi(), k = el && el.getAttribute('data-k'), v = el && el.getAttribute('data-v');
  if (k === 'skin') st.skin = v === '' || plySkinOk(v) ? v : '';
  else if (k === 'diff') st.diff = plyPick(PLY_DIFFS, v, 'all');
  else if (k === 'status') st.status = plyPick(PLY_STATUS, v, 'all');
  else return;
  st.page = 0;
  plyRemember();
  render();
};
ACT['ply-clear'] = function () { var st = plyUi(); st.q = ''; st.skin = ''; st.diff = 'all'; st.status = 'all'; st.page = 0; plyRemember(); render(); };
ACT['ply-page'] = function (el) { var st = plyUi(); st.page += Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1; render(); };
ACT['ply-mpage'] = function (el) { var st = plyUi(); st.mpage += Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1; render(); };
ON_INPUT['ply-q'] = function (t) { var st = plyUi(); st.q = String(t.value || '').slice(0, 60); st.page = 0; render(); };
ON_CHANGE['ply-sort'] = function (t) { var st = plyUi(); st.sort = plyPick(PLY_SORTS, String(t.value || ''), 'top'); st.page = 0; plyRemember(); render(); };
ON_INPUT['ply-code'] = function (t) { var st = plyUi(); st.code = String(t.value || '').slice(0, 20000); st.codeErr = ''; };
ACT['ply-code-play'] = function () {
  var st = plyUi();
  st.codeErr = plyPlayCode(st.code, { kind: 'player', key: '' });
  if (st.codeErr) render();
};
ACT['ply-play'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j) return;
  st.open = ''; st.arm = '';
  var why = plyPlayCode(j.code, plySrc(j));
  if (why) { st.open = j.key; toast(why); render(); }
};
ACT['ply-retry'] = function () { if (PLY.db) plySubscribe(); else plyConnect(); render(); };
// Moderation: the artifact's owner can take another person's job off the shared list. It asks first.
ACT['ply-remove'] = function (el) { var st = plyUi(), j = plyFind(el && el.getAttribute('data-key')); if (j && PLY.owner && j.author !== PLY.me) { st.arm = j.key; render(); } };
ACT['ply-arm-no'] = function () { plyUi().arm = ''; render(); };
ACT['ply-remove-yes'] = function (el) {
  var st = plyUi(), j = plyFind(el && el.getAttribute('data-key'));
  if (!j || st.arm !== j.key || !PLY.owner || j.author === PLY.me || !plyCanWrite()) return;
  st.arm = ''; st.open = '';
  var jobs = plyShelfJobs(PLY.shelf[j.author]).filter(function (x) { return x.id !== j.id; }).map(plyJobOut), p;
  try { p = Promise.resolve(PLY.db.doc('shelf/' + j.author).set({ v: 1, jobs: jobs })); } catch (e) { p = Promise.reject(e); }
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

/* ---------- sharing from Make: Write a scenario (src/ext/svc-write.js) and Remix a job draw the button and the sheet ---------- */
function plyMakerJob() {
  if (app.screen === 'remix' && typeof rxMakerJob === 'function') return rxMakerJob();   // a remix shares the same way (src/ext/svc-remix.js)
  if (app.screen === 'write' && typeof wsMakerJob === 'function') return wsMakerJob();
  return { st: { fault: null, title: '', story: '' }, A: null, v: null };
}
// Why this job cannot be shared now, in a few words, or ''.
function plyShareWhy(st, A, v) {
  if (!A || !A.ok || !st.fault || !v || !v.ok) return 'Break it and check it first: only a fair job can be shared.';
  if (v.par <= 1) return 'Too easy to share yet. The checker says how to make it harder.';
  if (v.par > 10) return 'Too long to share yet. The checker says how to trim it.';
  if (plyCodeOf(A).length > PLY_CODE_MAX || !plyCodeOf(A)) return 'Too big to share with players. Copy its code or pass the file on instead.';
  if (PLY.state === 'off' || !PLY.db) return 'There is no shared list on this page yet. Copy its code instead: anyone can play it from the code.';
  if (PLY.user && !PLY.me) return 'Sign in on claude.ai to share.';
  if (PLY.readOnly) return 'You cannot share from this page.';
  if (!plyCanWrite()) return 'The shared list is still loading.';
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
  if (plyShareWhy(st, A, v)) { ui.share = false; return ''; }
  var code = plyCodeOf(A), again = PLY.myShelf.some(function (j) { return j.code === code; }), full = !again && PLY.myShelf.length >= PLY_MAX_JOBS;
  var skin = plySkinOf(A);
  var h = '<dl class="ply-figs"><div><dt>Title</dt><dd>' + esc(plyStr(st.title, 60) || 'Untitled job') + '</dd></div><div><dt>Kind</dt><dd>' + esc(SKIN_LABEL[skin]) + '</dd></div><div><dt>Par</dt><dd>' + v.par + '</dd></div>' + (A.tree ? '<div><dt>What</dt><dd>A whole machine, ' + plural(A.tree.boards.length, 'board', 'boards') + '</dd></div>' : '') + '</dl>';
  if (full) {
    return fitSheet('ply-share-no', 'Share with players', h + '<p class="ply-err">You already share ' + PLY_MAX_JOBS + ' jobs, the most there is room for. Unpublish one in Made by players first.</p>' +
      '<div class="actions"><button class="btn" data-act="ply-share-no">Close</button></div>', 'ply-sheet');
  }
  return fitSheet('ply-share-no', 'Share with players', h + '<p>Everyone who opens this page will see it, with your name.' + (again ? ' You shared this job before: sharing it again updates it.' : '') + '</p>' +
    '<div class="actions"><button class="btn tool" data-act="ply-share-yes">Yes, share it</button><button class="btn" data-act="ply-share-no">Not now</button></div>', 'ply-sheet');
}
function plyNewId() {
  var id, n = 0;
  do { id = ''; for (var i = 0; i < 8; i++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36)); }
  while (n++ < 20 && PLY.myShelf && PLY.myShelf.some(function (j) { return j.id === id; }));
  return id;
}
ACT['ply-share'] = function () {
  var m = plyMakerJob(), why = plyShareWhy(m.st, m.A, m.v);
  if (why) { toast(why); return; }
  plyUi().share = true;
  render();
};
ACT['ply-share-no'] = function () { plyUi().share = false; render(); };
ACT['ply-share-yes'] = function () {
  var m = plyMakerJob(), why = plyShareWhy(m.st, m.A, m.v), ui = plyUi();
  ui.share = false;
  if (why) { toast(why); render(); return; }
  var code = plyCodeOf(m.A);
  if (!code || code.length > PLY_CODE_MAX) { toast('That job is too big to share.'); render(); return; }
  var at = -1;
  PLY.myShelf.forEach(function (j, i) { if (j.code === code) at = i; });
  if (at < 0 && PLY.myShelf.length >= PLY_MAX_JOBS) { toast('You already share ' + PLY_MAX_JOBS + ' jobs. Unpublish one first.'); render(); return; }
  var rating = !m.A.tree && typeof svcRatedRigRating === 'function' ? svcRatedRigRating(m.A.rig, m.v) : null;
  var job = { id: at >= 0 ? PLY.myShelf[at].id : plyNewId(), code: code, title: plyStr(m.st.title, 60) || 'Untitled job', story: plyStr(m.st.story, 300),
    skin: plySkinOf(m.A), par: m.v.par, rating: rating === null || !isFinite(rating) ? null : rating, at: Date.now() };
  if (at >= 0) PLY.myShelf[at] = job; else PLY.myShelf.push(job);
  PLY.model = null;
  plyPut('shelf');
  toast(at >= 0 ? 'Updated. It is in Made by players.' : 'Shared. It is in Made by players.');
  render();
};

plyConnect();
// For tools and the tests, which run the bundle headless.
window.KaputPlayers = { state: function () { return PLY.state; }, rule: { page: PLY_PAGE, maxJobs: PLY_MAX_JOBS, maxPlays: PLY_MAX_PLAYS, codeMax: PLY_CODE_MAX } };
