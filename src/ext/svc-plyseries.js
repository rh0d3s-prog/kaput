/* svc-plyseries: Series, runs of player boards (src/ext/svc-players.js) played in a row, with their own leaderboard.
   Any player with the maker licence may make one from boards on the shared list, their own or anyone's: a title, a
   story of at least PLY_STORY_MIN characters, and PLY_SER_MIN to PLY_SER_BOARDS boards in the order they are played.
   A series is kept in its maker's shelf doc beside their jobs, so it needs no new collection and no new rule:
     shelf/<authorId>.series = [ { id, title, story, keys: ['<author>/<job>', ...], at, pub } ]   at most PLY_SER_MAX
   Everything else is worked out from the plays docs, as the boards' own figures are: a player has finished a series when
   they have proven every board in it that is still shared; the leaders are the finishers, by stars over the series and
   then the lowest summed bill. A board that was unpublished or hidden drops out of the series it was in; a series left
   with fewer than two boards is listed only for its maker, to mend.
   Playing: Play opens the first board you have not proven; when a board ends, Next in series opens the next one. The
   series rides on the job's src (series: the series key, si: the board's place), nothing is saved for it.
   UI state: app.ply.sopen (the series sheet), app.ply.smake (the maker sheet: { id, title, story, keys, pick, q, page }),
   app.ply.sdel (the delete question), app.ply.spage. */
var PLY_SER_MAX = 6, PLY_SER_MIN = 3, PLY_SER_BOARDS = 8, PLY_SER_PICK = 5;

/* ---------- reading and writing ---------- */
function plySer(x) {
  if (!plyObj(x)) return null;
  var id = typeof x.id === 'string' && /^[a-z0-9]{6,10}$/.test(x.id) ? x.id : '';
  if (!id || !Array.isArray(x.keys)) return null;
  var keys = [];
  x.keys.slice(0, 20).forEach(function (k) { if (plyKeyOk(k) && keys.indexOf(k) < 0 && keys.length < PLY_SER_BOARDS) keys.push(k); });
  var at = plyNum(x.at, 0, 1e13), pub = plyNum(x.pub, 0, 1e13);
  return { id: id, title: plyStr(x.title, 60) || 'Untitled series', story: plyStr(x.story, 300), keys: keys, at: at || 0, pub: pub || at || 0 };
}
// The series of one shelf doc: at most PLY_SER_MAX, each id once.
function plySerList(body) {
  var out = [], seen = {};
  if (!plyObj(body) || !Array.isArray(body.series) || (body.v !== undefined && body.v !== 1)) return out;
  for (var i = 0; i < body.series.length && i < 30 && out.length < PLY_SER_MAX; i++) {
    var s = plySer(body.series[i]);
    if (s && !plyOwn(seen, s.id)) { seen[s.id] = 1; out.push(s); }
  }
  return out;
}
function plySerOut(s) { return { id: s.id, title: s.title, story: s.story, keys: s.keys.slice(0, PLY_SER_BOARDS), at: s.at, pub: s.pub || s.at }; }

/* ---------- worked out with the shared list (plyModel calls this) ---------- */
function plySerModel(M, authors) {
  authors.forEach(function (a) {
    var list = a === PLY.me && PLY.mySeries ? PLY.mySeries : plySerList(PLY.shelf[a]);
    list.forEach(function (raw) {
      var s = { id: raw.id, title: raw.title, story: raw.story, keys: raw.keys.slice(), at: raw.at, pub: raw.pub, author: a, key: a + '/' + raw.id };
      s.boards = s.keys.map(function (k) { return plyOwn(M.by, k) ? M.by[k] : null; }).filter(function (j) { return j && !j.hidden; });
      s.broken = s.boards.length < 2;
      // Its shop: the one most of its boards are in (the first board's breaks a tie).
      var n = {}, best = '';
      s.boards.forEach(function (j) { n[j.shop] = (n[j.shop] || 0) + 1; if (!best || n[j.shop] > n[best]) best = j.shop; });
      s.shop = best || 'field';
      s.machines = s.boards.filter(function (j) { return j.machine; }).length;
      var per = Object.create(null);   // keyed by player ids, which are untrusted: nothing inherited is read or written
      s.boards.forEach(function (j) {
        j.who.forEach(function (w) {
          var p = per[w.pid] || (per[w.pid] = { pid: w.pid, tried: 0, proven: 0, st: 0, t: 0, last: 0 });
          // When they finished: the latest first proof (pa) of its boards, which playing a board again never moves.
          p.tried++;
          if (w.e.p) { p.proven++; p.st += w.e.st; p.t += w.e.t; p.last = Math.max(p.last, plyWhen(w.e.pa)); }
        });
      });
      var all = Object.keys(per).map(function (k) { return per[k]; });
      s.players = all.length;
      s.done = s.boards.length ? all.filter(function (p) { return p.proven === s.boards.length; }) : [];
      s.done.sort(function (x, y) { return y.st - x.st || x.t - y.t || (x.last - y.last || 0) || (x.pid < y.pid ? -1 : x.pid > y.pid ? 1 : 0); });
      s.top = s.done.slice(0, PLY_TOP);
      // How far this player is, from their own record (j.mine), as plySerNext reads it: a board of their own that
      // they proved counts here, though not for the leaders (a maker's own plays do not count there).
      var mt = 0, mp = 0;
      s.boards.forEach(function (j) { if (j.mine) { mt++; if (j.mine.p) mp++; } });
      s.mine = PLY.me && mt ? { pid: PLY.me, tried: mt, proven: mp } : null;
      s.mineDone = !!(s.mine && s.boards.length && s.mine.proven === s.boards.length);
      M.series.push(s); M.sby[s.key] = s;
    });
  });
}
function plySerFind(key) { var M = plyModel(); return typeof key === 'string' && plyOwn(M.sby, key) ? M.sby[key] : null; }
// A broken series is listed for its maker only.
function plySerSeen(s) { return !s.broken || s.author === PLY.me; }
function plySerShop(M, shop) { return M.series.filter(function (s) { return !s.broken && s.shop === shop; }); }
// Most finished first, then most players, then the newest.
function plySerSorted(list) {
  return list.slice().sort(function (a, b) { return a.broken - b.broken || b.done.length - a.done.length || b.players - a.players || b.pub - a.pub || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0); });
}
// The board to play next: the first not yet proven, else the first.
function plySerNext(s) {
  for (var i = 0; i < s.boards.length; i++) if (!(s.boards[i].mine && s.boards[i].mine.p)) return i;
  return 0;
}

/* ---------- playing ---------- */
function plySerPlay(s, i) {
  var j = s.boards[i];
  if (!j) return 'That board is not shared any more.';
  var src = plySrc(j);
  src.series = s.key; src.si = i;
  return plyPlayCode(j.code, src);
}
// After a board of a series: the next one, or the end of the run.
function plySerNextHTML(g) {
  var s = plySerFind(g.src.series), i = Number(g.src.si);
  if (!s || !(i >= 0)) return '';
  // Where this board sits in the series now: a board that left the shared list since it was opened moves the rest up.
  // The board itself gone: the one now in its place is next.
  var at = -1, nx;
  s.boards.forEach(function (j, k) { if (at < 0 && j.key === g.src.key) at = k; });
  nx = at >= 0 ? at + 1 : Math.min(Math.floor(i), s.boards.length);
  if (nx < s.boards.length) return '<button class="btn tool" data-act="pser-next" data-key="' + esc(s.key) + '" data-i="' + nx + '">Next in series · ' + (nx + 1) + ' of ' + s.boards.length + '</button>';
  return '<button class="btn" data-act="pser-open-go" data-key="' + esc(s.key) + '">Series results</button>';
}
function plySerNoteHTML(g) {
  var s = plySerFind(g && g.src && g.src.series);
  if (!s) return '';
  var p = s.mine ? s.mine.proven : 0;
  if (s.mineDone) {
    var at = -1;
    s.done.forEach(function (x, k) { if (x.pid === PLY.me) at = k; });
    return '<p class="muted ply-note"><b>Series finished:</b> ' + esc(s.title) + ', every board proven. ' + (at >= 0 ? 'You are #' + (at + 1) + ' of ' + s.done.length + '.' : '') + '</p>';
  }
  return '<p class="muted ply-note">Series: ' + esc(s.title) + ' · ' + p + ' of ' + s.boards.length + ' proven.</p>';
}
ACT['pser-next'] = function (el) {
  var s = plySerFind(el && el.getAttribute('data-key')), i = Number(el && el.getAttribute('data-i'));
  if (!s || !(i >= 0 && i < s.boards.length)) { toast('That series is not here any more.'); return; }
  var why = plySerPlay(s, Math.floor(i));
  if (why) toast(why);
};
ACT['pser-open-go'] = function (el) {
  var s = plySerFind(el && el.getAttribute('data-key')), st = plyUi();
  if (!s) return;
  st.sopen = s.key; st.open = ''; st.maker = ''; st.stab = 'top';   // the results: on a paged sheet, the leaders
  app.fitTab = app.fitTab || {}; app.fitTab.players = 'series';
  go('players');
};
ACT['pser-play'] = function (el) {
  var s = plySerFind(el && el.getAttribute('data-key')), st = plyUi();
  if (!s || s.broken) return;
  st.sopen = '';
  var why = plySerPlay(s, plySerNext(s));
  if (why) { st.sopen = s.key; toast(why); render(); }
};

/* ---------- the Series tab ---------- */
function plySerTile(s) {
  var p = s.mine ? s.mine.proven : 0;
  return '<button class="ply-tile ply-ser' + (s.broken ? ' is-hidden' : '') + '" data-act="pser-open" data-key="' + esc(s.key) + '"><span class="ply-tile-title">' + esc(s.title) + '</span>' +
    '<span class="ply-tile-chips">' + (s.broken ? plyChip('Needs boards', 'ply-hid') : '') + (s.mineDone ? plyChip('Finished', 'ply-fresh') : p ? plyChip(p + ' of ' + s.boards.length) : '') + plyChip(esc(plyShopName(s.shop))) + '</span>' +
    '<span class="ply-tile-meta">' + plural(s.boards.length, 'board', 'boards') + ' · ' + plural(s.players, 'player', 'players') + ' · ' + s.done.length + ' finished</span>' +
    '<span class="ply-tile-by">by ' + esc(plyName(s.author)) + '</span></button>';
}
function plySerCanMake() { return plyCanWrite() && plyLicence().ok; }
function plySerTabHTML(st, M) {
  var wait = plyStateHTML();
  if (wait) return wait;
  var all = M.series.filter(plySerSeen), list = plySerSorted(all.filter(function (s) { return !st.shop || s.shop === st.shop || s.author === PLY.me; }));
  var mine = all.filter(function (s) { return s.author === PLY.me; }).length, shared = M.jobs.filter(function (j) { return plySeen(j) && !j.hidden; }).length;
  var make = PLY.me ? '<button class="btn small' + (list.length ? '' : ' tool') + '" data-act="pser-make"' + (plySerCanMake() && mine < PLY_SER_MAX && shared >= PLY_SER_MIN ? '' : ' aria-disabled="true" title="' + esc(plySerWhyNot(mine, shared)) + '"') + '>Make a series</button>' : '';
  var h = plyStale() + '<div class="ply-bar ply-bar-ser"><p class="muted ply-lede">Runs of player boards, played in a row. Prove them all to make the series leaders.</p>' + make + '</div>';
  if (st.shop) h += '<p class="chips ply-active">' + plyChip(esc(plyShopName(st.shop))) + ' <button class="link" data-act="ply-shop-all">Every shop</button></p>';
  if (!list.length) {
    return h + '<div class="empty ply-empty"><p><b>No series ' + (st.shop ? 'for ' + esc(plyShopName(st.shop)) + ' ' : '') + 'yet.</b> A series is ' + PLY_SER_MIN + ' to ' + PLY_SER_BOARDS + ' shared boards in an order you choose: a week of brake jobs, ' +
      'a ladder from easy to expert, a tour of one machine. ' + (shared >= PLY_SER_MIN ? 'Pick them from the ' + shared + ' boards on the list.' : 'It needs at least ' + PLY_SER_MIN + ' boards on the shared list; there ' + (shared === 1 ? 'is 1' : 'are ' + shared) + ' so far.') + '</p>' +
      (shared >= PLY_SER_MIN ? '' : '<div class="actions"><button class="btn" data-act="go" data-to="write">Build a board</button></div>') + '</div>';
  }
  var pages = Math.max(1, Math.ceil(list.length / PLY_PAGE));
  st.spage = Math.max(0, Math.min(pages - 1, st.spage || 0));
  return h + plyPager('pser-page', st.spage, pages, list.length, PLY_PAGE) + '<div class="ply-grid">' + list.slice(st.spage * PLY_PAGE, st.spage * PLY_PAGE + PLY_PAGE).map(plySerTile).join('') + '</div>';
}
function plySerWhyNot(mine, shared) {
  if (!plyCanWrite()) return 'The shared list is not here, or still loading.';
  var lic = plyLicence();
  if (!lic.ok) return 'Prove ' + PLY_LICENCE + ' jobs at the bench first (you have ' + lic.n + ').';
  if (mine >= PLY_SER_MAX) return 'You have ' + PLY_SER_MAX + ' series, the most there is room for. Delete one first.';
  if (shared < PLY_SER_MIN) return 'A series needs at least ' + PLY_SER_MIN + ' boards on the shared list.';
  return '';
}
ACT['pser-page'] = function (el) { var st = plyUi(); st.spage = (st.spage || 0) + (Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1); render(); };

/* ---------- the series sheet ---------- */
/* Whether the whole sheet is too tall for the window, by a count of its lines (px, as drawn on a 360px phone; the
   sheet may be 86% of the window's height, 80% on a wide one). A window of unknown size counts as 360x640. A full
   series (eight boards, five leaders, a long story) came to over 800px in a 550px sheet: the story sat in a scrolling
   box and Play was below the fold. Such a series is shown a page at a time (About, Boards, Leaders). */
function plySerPaged(s) {
  var w = plyWin('innerWidth') || 360, h = plyWin('innerHeight') || 640, per = Math.max(20, Math.floor((Math.min(w, 640) - 32) / 9));
  var need = 232 + s.boards.length * 29 + (s.story ? Math.ceil(String(s.story).length / per) * 24 + 9 : 0) + (s.keys.length > s.boards.length ? 33 : 0) + (s.top.length ? 57 + s.top.length * 30 : 33);
  return need > h * (w >= 900 ? 0.8 : 0.86);
}
function plySerSheetHTML(st, s) {
  plyNames([s.author].concat(s.top.map(function (p) { return p.pid; })));
  var by = '<p class="ply-by">by <button class="link" data-act="ply-maker" data-id="' + esc(s.author) + '">' + esc(plyName(s.author)) + '</button> · ' + esc(plyShopName(s.shop)) + '</p>',
    story = s.story ? '<p class="complaint">' + esc(s.story) + '</p>' : '';
  var list = '<ol class="ply-serlist">' + s.boards.map(function (j) {
    var m = j.mine;
    return '<li><button class="link" data-act="ply-open" data-key="' + esc(j.key) + '">' + esc(j.title) + '</button><span>' + (j.diff ? plyDiffName(j.diff) + ' · ' : '') + (m ? (m.p ? plyStars(m.st) : m.s ? 'fixed' : 'tried') : 'not played') + '</span></li>';
  }).join('') + '</ol>';
  var left = s.keys.length > s.boards.length ? '<p class="muted">' + plural(s.keys.length - s.boards.length, 'board has', 'boards have') + ' left the shared list.</p>' : '';
  var figs = '<dl class="ply-figs"><div><dt>Players</dt><dd>' + s.players + '</dd></div><div><dt>Finished</dt><dd>' + s.done.length + '</dd></div><div><dt>You</dt><dd>' + (s.mine ? s.mine.proven : 0) + ' of ' + s.boards.length + '</dd></div></dl>';
  var lead = s.top.length ? '<p class="muted">Leaders: every board proven, most stars, then the lowest bill.</p><ol class="ply-lb">' + s.top.map(function (p) {
    return '<li' + (p.pid === PLY.me ? ' class="is-me"' : '') + '><span>' + esc(plyName(p.pid)) + '</span><span>' + p.st + ' ★ · total ' + p.t + '</span></li>';
  }).join('') + '</ol>' : '<p class="muted">No one has proven every board yet. Be the first.</p>';
  var h = by + story + list + left + figs + lead;
  if (plySerPaged(s)) {
    var tab = st.stab === 'boards' || st.stab === 'top' ? st.stab : 'about';
    h = by + '<div class="fit-seg ply-otab" role="group" aria-label="Series">' + [['about', 'About'], ['boards', 'Boards'], ['top', 'Leaders']].map(function (t) {
      return '<button class="btn small ply-fchip" data-act="pser-tab" data-v="' + t[0] + '" aria-pressed="' + (tab === t[0] ? 'true' : 'false') + '">' + t[1] + '</button>';
    }).join('') + '</div>' + (tab === 'boards' ? list + left : tab === 'top' ? figs + lead : story + left + figs);
  }
  if (st.sdel === s.key) {
    return h + '<div class="confirm" data-dismissible="pser-del-no"><div><p><b>Delete this series?</b> Its boards stay shared; the series and its leaders go.</p>' +
      '<div class="actions"><button class="btn tool" data-act="pser-del-yes" data-key="' + esc(s.key) + '">Yes, delete it</button><button class="btn" data-act="pser-del-no">Not yet</button></div></div></div>';
  }
  var own = s.author === PLY.me && plyCanWrite(), nx = plySerNext(s);
  return h + '<div class="actions">' + (s.broken ? '' : '<button class="btn tool" data-act="pser-play" data-key="' + esc(s.key) + '">' + (s.mineDone ? 'Play again' : s.mine && s.mine.tried ? 'Continue: board ' + (nx + 1) : 'Play the series') + '</button>') +
    (own ? '<button class="btn" data-act="pser-edit" data-key="' + esc(s.key) + '">Edit</button><button class="btn quiet" data-act="pser-del" data-key="' + esc(s.key) + '">Delete</button>' : '') + '</div>';
}
ACT['pser-open'] = function (el) { var st = plyUi(), s = plySerFind(el && el.getAttribute('data-key')); if (s && plySerSeen(s)) { st.sopen = s.key; st.sdel = ''; st.stab = 'about'; render(); } };
// The page of a series too tall for one sheet (plySerPaged). Nothing is saved.
ACT['pser-tab'] = function (el) { var v = el && el.getAttribute('data-v'); plyUi().stab = v === 'boards' || v === 'top' ? v : 'about'; render(); };
ACT['pser-close'] = function () { var st = plyUi(); st.sopen = ''; st.sdel = ''; render(); };
ACT['pser-del'] = function (el) { var st = plyUi(), s = plySerFind(el && el.getAttribute('data-key')); if (s && s.author === PLY.me) { st.sdel = s.key; render(); } };
ACT['pser-del-no'] = function () { plyUi().sdel = ''; render(); };
ACT['pser-del-yes'] = function (el) {
  var st = plyUi(), s = plySerFind(el && el.getAttribute('data-key'));
  if (!s || st.sdel !== s.key || s.author !== PLY.me || !plyCanWrite()) return;
  st.sdel = ''; st.sopen = '';
  PLY.mySeries = (PLY.mySeries || []).filter(function (x) { return x.id !== s.id; });
  PLY.model = null;
  plyPut('shelf');
  toast('Series deleted.');
  render();
};

/* ---------- making a series ---------- */
function plySerMakeWhy(m) {
  if (!plyCanWrite()) return 'The shared list is not here, or still loading.';
  if (!plyLicence().ok) return 'Prove ' + PLY_LICENCE + ' jobs at the bench first.';
  if (!plyStr(m.title, 60)) return 'Give it a title.';
  if (plyStr(m.story, 300).length < PLY_STORY_MIN) return 'Say what the series is about, in a sentence or two.';
  if (m.keys.length < PLY_SER_MIN) return 'Pick at least ' + PLY_SER_MIN + ' boards.';
  if (!m.id && (PLY.mySeries || []).length >= PLY_SER_MAX) return 'You have ' + PLY_SER_MAX + ' series already.';
  return '';
}
function plySerMakeHTML(st, M) {
  var m = st.smake;
  if (m.pick) {
    var q = String(m.q || '').toLowerCase().trim(), id = plyIdQuery(q);
    var pool = plySorted(M.jobs.filter(function (j) {
      return plySeen(j) && !j.hidden && (!q || (id && j.id === id) || (j.title + '\n' + plyName(j.author) + '\n' + plyShopName(j.shop)).toLowerCase().indexOf(q) >= 0);
    }), 'top');
    var pages = Math.max(1, Math.ceil(pool.length / PLY_SER_PICK));
    m.page = Math.max(0, Math.min(pages - 1, m.page || 0));
    return '<div class="ply-bar"><label class="sr-only" for="pser-q">Search boards</label><input id="pser-q" type="search" maxlength="60" placeholder="Search, or a Board ID" value="' + esc(m.q || '') + '"></div>' +
      plyPager('pser-ppage', m.page, pages, pool.length, PLY_SER_PICK) + '<ul class="ply-mine ply-pick">' + pool.slice(m.page * PLY_SER_PICK, m.page * PLY_SER_PICK + PLY_SER_PICK).map(function (j) {
        var on = m.keys.indexOf(j.key) >= 0;
        return '<li><span class="ply-mine-t">' + esc(j.title) + '</span><span class="ply-mine-s">' + esc(plyShopName(j.shop)) + (j.diff ? ' · ' + plyDiffName(j.diff) : '') + ' · by ' + esc(plyName(j.author)) + '</span>' +
          '<span class="ply-mine-b"><button class="btn small' + (on ? ' tool' : '') + '" data-act="pser-pick" data-key="' + esc(j.key) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (on ? 'Added' : 'Add') + '</button></span></li>';
      }).join('') + '</ul>' + (pool.length ? '' : '<p class="muted">Nothing matches.</p>') +
      '<div class="actions"><button class="btn tool" data-act="pser-pick-done">Done · ' + m.keys.length + ' of ' + PLY_SER_BOARDS + '</button></div>';
  }
  var why = plySerMakeWhy(m);
  return '<div class="field"><label for="pser-title">Title</label><input id="pser-title" maxlength="60" value="' + esc(m.title) + '"></div>' +
    '<div class="field"><label for="pser-story">What it is about</label><textarea id="pser-story" maxlength="300" rows="2">' + esc(m.story) + '</textarea></div>' +
    '<h3>Boards <span class="muted">· ' + m.keys.length + ', ' + PLY_SER_MIN + ' to ' + PLY_SER_BOARDS + ', played in this order</span></h3>' +
    (m.keys.length ? '<ol class="ply-serlist ply-serpick">' + m.keys.map(function (k, i) {
      var j = plyOwn(M.by, k) ? M.by[k] : null, nm = esc(j ? j.title : 'this board');   // each button names its board
      return '<li><span>' + esc(j ? j.title : 'A board no longer shared') + '</span><span>' + (i ? '<button class="btn small quiet" data-act="pser-up" data-i="' + i + '" aria-label="Move ' + nm + ' up">↑</button>' : '') +
        '<button class="btn small quiet" data-act="pser-drop" data-i="' + i + '" aria-label="Take ' + nm + ' out">✕</button></span></li>';
    }).join('') + '</ol>' : '<p class="muted">None yet.</p>') +
    '<div class="actions"><button class="btn" data-act="pser-pick-open"' + (m.keys.length >= PLY_SER_BOARDS ? ' disabled' : '') + '>Add boards</button>' +
    '<button class="btn tool" data-act="pser-save"' + (why ? ' aria-disabled="true" title="' + esc(why) + '"' : '') + '>' + (m.id ? 'Save' : 'Share the series') + '</button></div>';
}
ACT['pser-make'] = function () {
  var M = plyModel(), mine = M.series.filter(function (s) { return s.author === PLY.me; }).length, shared = M.jobs.filter(function (j) { return plySeen(j) && !j.hidden; }).length;
  var why = plySerWhyNot(mine, shared);
  if (why) { toast(why); return; }
  plyUi().smake = { id: '', title: '', story: '', keys: [], pick: false, q: '', page: 0 };
  render();
};
ACT['pser-edit'] = function (el) {
  var s = plySerFind(el && el.getAttribute('data-key')), st = plyUi();
  if (!s || s.author !== PLY.me) return;
  st.sopen = '';
  st.smake = { id: s.id, title: s.title, story: s.story, keys: s.keys.filter(function (k) { return !!plyFind(k); }), pick: false, q: '', page: 0 };
  render();
};
ACT['pser-make-close'] = function () { var st = plyUi(); if (st.smake && st.smake.pick) st.smake.pick = false; else st.smake = null; render(); };
ACT['pser-pick-open'] = function () { var m = plyUi().smake; if (m) { m.pick = true; render(); } };
ACT['pser-pick-done'] = function () { var m = plyUi().smake; if (m) { m.pick = false; render(); } };
ACT['pser-ppage'] = function (el) { var m = plyUi().smake; if (m) { m.page = (m.page || 0) + (Number(el && el.getAttribute('data-d')) > 0 ? 1 : -1); render(); } };
ACT['pser-pick'] = function (el) {
  var m = plyUi().smake, k = el && el.getAttribute('data-key'), j = plyFind(k);
  if (!m || !j) return;
  var at = m.keys.indexOf(k);
  if (at >= 0) m.keys.splice(at, 1);
  else if (m.keys.length < PLY_SER_BOARDS) m.keys.push(k);
  else { toast(PLY_SER_BOARDS + ' boards at most. Take one out first.'); return; }
  render();
};
// The buttons are keyed by place, so after a move the focus would sit on the board that was passed, and a second press
// would undo the first. It follows the board that moved instead, while that board can still go up.
ACT['pser-up'] = function (el) {
  var m = plyUi().smake, i = Number(el && el.getAttribute('data-i'));
  if (!m || !(i > 0 && i < m.keys.length)) return;
  var t = m.keys[i - 1]; m.keys[i - 1] = m.keys[i]; m.keys[i] = t;
  render();
  try {
    var b = i - 1 > 0 && typeof document.querySelector === 'function' ? document.querySelector('[data-act="pser-up"][data-i="' + (i - 1) + '"]') : null;
    if (b && typeof b.focus === 'function') b.focus({ preventScroll: true });
  } catch (e) { /* focus is a courtesy */ }
};
ACT['pser-drop'] = function (el) { var m = plyUi().smake, i = Number(el && el.getAttribute('data-i')); if (m && i >= 0 && i < m.keys.length) { m.keys.splice(i, 1); render(); } };
ON_INPUT['pser-title'] = function (t) { var m = plyUi().smake; if (m) m.title = String(t.value || '').slice(0, 60); };
ON_INPUT['pser-story'] = function (t) { var m = plyUi().smake; if (m) m.story = String(t.value || '').slice(0, 300); };
ON_INPUT['pser-q'] = function (t) { var m = plyUi().smake; if (m) { m.q = String(t.value || '').slice(0, 60); m.page = 0; render(); } };
ACT['pser-save'] = function () {
  var st = plyUi(), m = st.smake, why = m ? plySerMakeWhy(m) : 'Nothing to save.';
  if (why) { toast(why); render(); return; }
  var now = Date.now(), list = PLY.mySeries || [], prev = m.id ? list.filter(function (x) { return x.id === m.id; })[0] : null, id = prev ? prev.id : '';
  if (!id) {
    var n = 0;
    do { id = ''; for (var i = 0; i < 8; i++) id += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(Math.random() * 36)); }
    while (n++ < 20 && list.some(function (x) { return x.id === id; }));
  }
  var s = { id: id, title: plyStr(m.title, 60), story: plyStr(m.story, 300), keys: m.keys.slice(0, PLY_SER_BOARDS), at: now, pub: prev ? prev.pub || prev.at : now };
  PLY.mySeries = prev ? list.map(function (x) { return x.id === id ? s : x; }) : list.concat([s]);
  st.smake = null; st.sopen = PLY.me + '/' + id; st.stab = 'about';
  PLY.model = null;
  plyPut('shelf');
  toast(prev ? 'Series saved.' : 'Series shared. It is under Series.');
  render();
};

/* ---------- the sheets, drawn by plyView ---------- */
function plySerSheets(st, M) {
  if (st.smake) return fitSheet('pser-make-close', st.smake.pick ? 'Add boards' : st.smake.id ? 'Edit the series' : 'Make a series', plySerMakeHTML(st, M), 'ply-sheet');
  var s = st.sopen ? plySerFind(st.sopen) : null;
  if (st.sopen && (!s || !plySerSeen(s))) { st.sopen = ''; return ''; }
  return s ? fitSheet('pser-close', esc(s.title), plySerSheetHTML(st, s), 'ply-sheet') : '';
}
