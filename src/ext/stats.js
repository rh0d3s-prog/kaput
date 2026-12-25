// The two figures the You page shows (src/ext/play.js).
var recSummary = function () { return { solved: 0, proven: '0%' }; };
/* ext/stats: the Record screen. It reads save.log, where every finished service job adds one line with k: 'service'
   (sigFinish in src/ext/signal.js, and tree.js), and answers two questions: how am I doing, and how often did I
   actually have proof when I made the call? Lines of any other kind, written by an older version, are left alone. */
(function () {
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* ---------- figures ---------- */
  // The log comes back from browser storage, so nothing in it is trusted: numbers are clamped, text is coerced.
  function num(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(v, 1e6) : 0; }
  function str(v) { return typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : ''; }
  function logRows() { return Array.isArray(save.log) ? save.log.filter(function (r) { return r && typeof r === 'object' && r.k === 'service'; }) : []; }
  function figures(list) {
    var f = { n: list.length, solved: 0, proven: 0, hints: 0, over: 0 };
    list.forEach(function (r) {
      f.hints += Math.round(num(r.h));
      if (r.s) { f.solved++; if (r.p) f.proven++; f.over += num(r.c) - num(r.par); }
    });
    f.solvedShare = f.n ? f.solved / f.n : null;
    f.provenShare = f.solved ? f.proven / f.solved : null;      // the number this game cares about most
    f.avg = f.solved ? f.over / f.solved : null;                // over or under par, on fixed jobs
    return f;
  }
  function pct(x) { return x === null ? '–' : Math.round(x * 100) + '%'; }
  function parNum(avg) {
    if (avg === null) return '–';
    if (Math.abs(avg) < 0.05) return '0';
    return (avg > 0 ? '+' : '−') + Math.abs(avg).toFixed(1);
  }
  function parWord(avg) { return avg === null ? 'no fixed jobs yet' : Math.abs(avg) < 0.05 ? 'at par, on fixed jobs' : (avg > 0 ? 'over par' : 'under par') + ', on fixed jobs'; }
  // The job's title when the id is a written job, else the id as logged. HTML-safe text.
  function what(r) {
    var id = str(r.id), t = '';
    if (!id) return 'A job';
    try { sigSets().forEach(function (s) { (s.jobs || []).forEach(function (j) { if (!t && j.id === id) t = sigJobCard(j).title; }); }); } catch (e) { t = ''; }
    return esc((t || id).slice(0, 60));
  }
  function when(r) {
    var at = typeof r.at === 'number' && r.at > 1e11 && r.at < 1e14 ? r.at : 0;   // a real time: num() would clamp it to 1970
    if (!at) return '';
    var d = new Date(at);
    if (!isFinite(d.getTime())) return '';                  // a hand-edited save can hold a time no date has
    return MONTHS[d.getMonth()] + ' ' + d.getDate();
  }

  /* ---------- Record ---------- */
  function figCells(f, tag) {
    return '<td data-fig="' + tag + '-n">' + f.n + '</td><td data-fig="' + tag + '-solved">' + pct(f.solvedShare) + '</td><td data-fig="' + tag + '-proven">' + pct(f.provenShare) +
      '</td><td data-fig="' + tag + '-par">' + parNum(f.avg) + '</td><td data-fig="' + tag + '-hints">' + f.hints + '</td>';
  }
  function tableHead(first) {
    return '<thead><tr><th scope="col">' + first + '</th><th scope="col">Finished</th><th scope="col">Fixed</th><th scope="col">Proven</th><th scope="col"><abbr title="Average over or under par, on fixed jobs">Vs par</abbr></th><th scope="col">Hints</th></tr></thead>';
  }
  function viewRecord() {
    var log = logRows(), all = figures(log), i;
    var h = topBar() + '<header class="section fit-head"><h1>Record</h1><p class="lede fit-lede">How you are doing, and how often you actually had proof when you made the call.</p></header>';
    if (!log.length) {
      h += '<section class="section"><div class="empty"><p>Nothing on record yet. Finish a job and it shows up here: how you did against par, and whether you had proof or made a lucky call.</p>' +
        '<div class="actions"><button class="btn tool" data-act="acad-lesson" data-i="0">Start lesson 1</button><button class="btn" data-act="sig-daily">Play today’s job</button></div></div></section>';
      return h;
    }
    // One screen: tabs over three views (src/ui2.js fitTabs), and the history paged five at a time.
    // By shop: written jobs done and proven in each shop you have worked in, most done first (at most eight rows).
    var byShop = [], sd0 = sigData();
    if (typeof shellShops === 'function') shellShops().forEach(function (id) {
      var sh = shellShopOf(id), n = 0, dn = 0, pv = 0;
      shellShopSets(id).forEach(function (s) { (s.jobs || []).forEach(function (j) { var r = sigGet(sd0.jobs, j.id); n++; if (r && r.stars > 0) dn++; if (r && (r.verdict === 'proven' || r.verdict === 'cleared')) pv++; }); });
      if (sh && dn) byShop.push({ name: sh.name, n: n, dn: dn, pv: pv });
    });
    byShop.sort(function (a, b) { return b.dn - a.dn || (a.name < b.name ? -1 : 1); });
    var tabs = [['sum', 'Summary'], ['cmp', 'Compare'], ['hist', 'History'], ['deep', 'Deep dive']];
    if (byShop.length) tabs.splice(2, 0, ['shop', 'Shops']);
    var cur = fitCur('record', tabs.map(function (t) { return t[0]; }), 'sum'), P = { sum: '', cmp: '', hist: '', shop: '' };
    h += fitTabs('record', tabs, cur, 'Record');
    if (byShop.length) P.shop = '<section class="section"><h2>By shop</h2><div class="rec-scroll"><table class="rec-table rec-shops"><thead><tr><th scope="col">Shop</th><th scope="col">Done</th><th scope="col">Proven</th></tr></thead><tbody>' +
      byShop.slice(0, 8).map(function (x) { return '<tr><th scope="row">' + esc(x.name) + '</th><td>' + x.dn + ' of ' + x.n + '</td><td>' + x.pv + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="muted">Written jobs only. Done is any fix that earned a star; proven is a fix with nothing else left to explain it.</p></section>';
    var streak = shellServiceStreak(sigData(), todayKey());
    P.sum += '<section class="section"><h2>Overall</h2><dl class="rec-figs">' +
      '<div><dt>Finished</dt><dd data-fig="n">' + all.n + '</dd><dd class="rec-sub">' + (all.n === 1 ? 'job' : 'jobs') + '</dd></div>' +
      '<div><dt>Fixed</dt><dd data-fig="solved">' + pct(all.solvedShare) + '</dd><dd class="rec-sub">' + all.solved + ' of ' + all.n + '</dd></div>' +
      '<div class="rec-key"><dt>Proven</dt><dd data-fig="proven">' + pct(all.provenShare) + '</dd><dd class="rec-sub">' + all.proven + ' of ' + all.solved + ' fixed</dd></div>' +
      '<div><dt>Against par</dt><dd data-fig="par">' + parNum(all.avg) + '</dd><dd class="rec-sub">' + parWord(all.avg) + '</dd></div>' +
      '<div><dt>Hints</dt><dd data-fig="hints">' + all.hints + '</dd><dd class="rec-sub">asked for</dd></div>' +
      '<div><dt>Daily jobs</dt><dd data-fig="streak">' + streak + '</dd><dd class="rec-sub">' + (streak === 1 ? 'day' : 'days') + ' in a row</dd></div>' +
      '</dl><p class="muted">Proven means only one fault still fit your readings when you fixed it. A right answer while other faults were still possible is a hunch, and is not counted here as proof.</p></section>';

    if (log.length >= 20) {
      // Two full windows of ten, so the comparison is like for like.
      var recent = figures(log.slice(-10)), before = figures(log.slice(-20, -10)), trend = '';
      if (recent.provenShare !== null && before.provenShare !== null) {
        var a = Math.round(recent.provenShare * 100), b = Math.round(before.provenShare * 100);
        trend = Math.abs(a - b) < 5 ? 'You had proof about as often in your last ten jobs as in the ten before.'
          : 'You had proof on ' + a + '% of the jobs you fixed in your last ten, ' + (a > b ? 'up' : 'down') + ' from ' + b + '% in the ten before.';
      }
      P.cmp += '<section class="section"><h2>Lately</h2><div class="rec-scroll"><table class="rec-table">' + tableHead('Jobs') + '<tbody>' +
        '<tr><th scope="row">Last 10</th>' + figCells(recent, 'last') + '</tr><tr><th scope="row">10 before</th>' + figCells(before, 'prev') + '</tr></tbody></table></div>' +
        (trend ? '<p class="muted" data-fig="trend">' + trend + '</p>' : '') + '</section>';
    }
    var on = figures(log.filter(function (r) { return !!r.co; })), off = figures(log.filter(function (r) { return !r.co; }));
    P.cmp += '<section class="section"><h2>With and without Coach</h2><div class="rec-scroll"><table class="rec-table">' + tableHead('Coach') + '<tbody>' +
      '<tr><th scope="row">On</th>' + figCells(on, 'on') + '</tr><tr><th scope="row">Off</th>' + figCells(off, 'off') + '</tr></tbody></table></div>' +
      '<p class="muted">With Coach on, the game does the eliminating for you. The Proven figure with Coach off is you doing that reasoning yourself.</p></section>';
    if (log.length < 20) P.cmp += '<p class="muted">After twenty jobs, your last ten are compared here with the ten before.</p>';

    var stars = [0, 0, 0, 0], top = 1;
    log.forEach(function (r) { var s = r.s ? Math.max(1, Math.min(3, Math.round(num(r.st)) || 1)) : 0; stars[s]++; });
    for (i = 0; i < 4; i++) if (stars[i] > top) top = stars[i];
    P.sum += '<section class="section"><h2>Stars</h2><ul class="rec-bars">';
    for (i = 3; i >= 0; i--) {
      P.sum += '<li><span class="rec-bar-label">' + (i ? '<span class="stars" role="img" aria-label="' + i + ' of 3 stars">' + starStr(i) + '</span>' : 'Not fixed') + '</span>' +
        '<span class="rec-bar"><span class="rec-fill s' + i + '" style="width:' + Math.round(100 * stars[i] / top) + '%"></span></span><span class="rec-bar-n" data-stars="' + i + '">' + stars[i] + '</span></li>';
    }
    P.sum += '</ul><p class="muted">Three stars takes proof, no wrong fix, and no more than par.</p></section>';

    // The history: every result in the markup, five to a page (fitPanel pages, with Newer and Older to turn them).
    var last = log.slice(-20).reverse(), PER = recPage(), pages = Math.max(1, Math.ceil(last.length / PER)), names = [];
    for (i = 0; i < pages; i++) names.push('h' + i);
    var pg = fitCur('rec-hist', names, 'h0'), pn = names.indexOf(pg);
    P.hist += '<section class="section"><div class="fit-page"><h2>' + (last.length < 20 ? 'Every result so far' : 'Last 20 results') + '</h2>' +
      (pages > 1 ? '<div class="fit-seg"><button class="btn small" data-act="fit-tab" data-view="rec-hist" data-tab="h' + (pn - 1) + '"' + (pn <= 0 ? ' disabled' : '') + '>Newer</button>' +
        '<span class="chip">' + (pn + 1) + ' of ' + pages + '</span><button class="btn small" data-act="fit-tab" data-view="rec-hist" data-tab="h' + (pn + 1) + '"' + (pn >= pages - 1 ? ' disabled' : '') + '>Older</button></div>' : '') + '</div>';
    for (var p = 0; p < pages; p++) {
      var rows = '';
      last.slice(p * PER, p * PER + PER).forEach(function (r) {
        var bits = [r.co ? 'Coach on' : 'Coach off'], hints = Math.round(num(r.h));
        if (hints > 0) bits.push(plural(hints, 'hint', 'hints'));
        // A long name (a player's job can run to 60 characters) keeps to two lines, so four rows still fit a phone.
        rows += '<li><span class="rec-when">' + when(r) + '</span><span class="rec-what"><b>' + what(r) + '</b><span class="rec-kind">' + bits.join(' · ') + '</span></span>' +
          '<span class="rec-score">' + Math.round(num(r.c)) + ' vs par ' + Math.round(num(r.par)) + '</span>' +
          '<span class="q ' + (r.s ? (r.p ? 'sharp' : 'soft') : 'miss') + '">' + (r.s ? (r.p ? 'Proven' : 'Hunch') : 'Not fixed') + '</span></li>';
      });
      P.hist += fitPanel('rec-hist', 'h' + p, '<ul class="rec-last">' + rows + '</ul>', pg);
    }
    P.hist += '</section>';
    P.deep = deepHTML(log, all);
    tabs.forEach(function (t) { h += fitPanel('record', t[0], P[t[0]], cur, 'rec-panel rec-' + t[0]); });
    return h;
  }
  /* ---------- Deep dive: for the player who wants every number (2026-12-23) ----------
     Three pages of figures, one at a time: habits, rank and money, and proof over time in tens. All of it is worked
     out from the log, the shift and the shop; nothing is saved and nothing here is needed to play. */
  function safe(f, dflt) { try { var v = f(); return v === undefined || v === null || (typeof v === 'number' && !isFinite(v)) ? dflt : v; } catch (e) { return dflt; } }
  function cell(t, v, sub) { return '<div' + (/^[A-Z][a-z]+s?$/.test(String(v)) ? ' class="rec-word"' : '') + '><dt>' + t + '</dt><dd>' + v + '</dd><dd class="rec-sub">' + sub + '</dd></div>'; }
  function most(list, names) {
    var top = -1, n = 0;
    list.forEach(function (c, i) { if (c > n) { n = c; top = i; } });
    return top < 0 ? '–' : names[top];
  }
  function deepHTML(log, all) {
    var pages = ['d0', 'd1', 'd2'], names = ['Habits', 'Rank and money', 'Proof'], pg = fitCur('rec-deep', pages, 'd0'), i;
    var h = '<section class="section"><h2 class="sr-only">Deep dive</h2><div class="fit-seg rec-deep-nav" role="group" aria-label="Deep dive">' + pages.map(function (p, n) {
      return '<button class="btn small' + (p === pg ? ' tool' : '') + '" data-act="fit-tab" data-view="rec-deep" data-tab="' + p + '" aria-pressed="' + (p === pg ? 'true' : 'false') + '">' + names[n] + '</button>';
    }).join('') + '</div>';
    // Habits
    var d = safe(function () { return shData(); }, { pts: 0, run: 0, days: {} }), sd = safe(function () { return sigData(); }, { daily: {}, jobs: {} });
    var worked = safe(function () { var keys = {}; Object.keys(d.days).forEach(function (k) { if (shActive(d, sd, k)) keys[k] = 1; }); Object.keys(sd.daily).forEach(function (k) { keys[k] = 1; }); return Object.keys(keys).length; }, 0);
    var hours = [0, 0, 0, 0], days = [0, 0, 0, 0, 0, 0, 0], three = 0;
    log.forEach(function (r) {
      var at = typeof r.at === 'number' && r.at > 1e11 && r.at < 1e14 ? r.at : 0, t = new Date(at);   // a real time, not a clamped one
      if (at && isFinite(t.getTime())) { var hr = t.getHours(); hours[hr >= 5 && hr < 12 ? 0 : hr >= 12 && hr < 17 ? 1 : hr >= 17 && hr < 22 ? 2 : 3]++; days[t.getDay()]++; }
      if (r.s && Math.round(num(r.st)) === 3) three++;
    });
    var bestDays = safe(function () { return funBestDays(); }, 0), bestRun = safe(function () { return funBestRun(); }, 0);
    var p0 = '<dl class="rec-figs">' + cell('Days worked', worked, worked === 1 ? 'day in all' : 'days in all') + cell('Longest run', bestDays, (bestDays === 1 ? 'day' : 'days') + ' in a row') +
      cell('Best clean run', bestRun, 'now at ' + safe(function () { return d.run || 0; }, 0)) + cell('Three stars', all.solved ? pct(three / all.solved) : '–', three + ' of ' + all.solved + ' fixed') +
      cell('You play most', most(hours, ['Mornings', 'Afternoons', 'Evenings', 'Nights']), 'by jobs finished') + cell('Busiest day', most(days, ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']), 'by jobs finished') + '</dl>';
    // Rank and money
    var tot = safe(function () { return shPts(d); }, 0), stars = safe(function () { return shStars(); }, 0), rk = safe(function () { return shRank(tot); }, { name: '', next: '', left: 0 });
    var b = safe(function () { return msBalance(); }, { sum: 0, tips: 0, spent: 0, left: 0 }), own = safe(function () { return Object.keys(msKit().own).length; }, 0);
    var money = typeof sigMoney === 'function' ? sigMoney : function (v) { return '$' + v; };
    var p1 = '<dl class="rec-figs">' + cell('Points', tot, rk.next ? rk.left + ' to ' + esc(rk.next) : 'top rank') + cell('From stars', stars * safe(function () { return SH_STAR; }, 3), plural(stars, 'star', 'stars') + ' held') +
      cell('From shifts', safe(function () { return d.pts || 0; }, 0), 'days, runs and marks') + cell('Bills', money(b.sum), 'all you have earned') +
      cell('Tips', money(b.tips || 0), 'from three-star jobs') + cell('Spent', money(b.spent), plural(own, 'thing', 'things') + ' for the shop') + '</dl>';
    // Proof over time: the last fifty jobs in tens, newest first.
    var p2 = '';
    if (log.length < 10) p2 = '<p class="muted">After ten jobs, this shows how often you had proof, ten jobs at a time.</p>';
    else {
      p2 = '<ul class="rec-bars rec-tens">';
      for (i = 0; i < 5 && (i + 1) * 10 <= log.length; i++) {
        var f = figures(log.slice(log.length - (i + 1) * 10, log.length - i * 10)), share = f.provenShare === null ? 0 : f.provenShare;
        p2 += '<li><span class="rec-bar-label">' + (i ? (i * 10 + 1) + ' to ' + (i + 1) * 10 + ' back' : 'Last 10') + '</span><span class="rec-bar"><span class="rec-fill s3" style="width:' + Math.round(100 * share) + '%"></span></span><span class="rec-bar-n" data-tens="' + i + '">' + pct(f.provenShare) + '</span></li>';
      }
      p2 += '</ul><p class="muted">Of the jobs you fixed in each ten, how many you had proof for. The log keeps your last 400 jobs.</p>';
    }
    return h + fitPanel('rec-deep', 'd0', p0, pg) + fitPanel('rec-deep', 'd1', p1, pg) + fitPanel('rec-deep', 'd2', p2, pg) + '</section>';
  }
  var REC_PAGE = 5;
// Results on one history page: four on a short window, so the page fits a phone without scrolling.
function recPage() { var h = typeof window !== 'undefined' && Number(window.innerHeight); return h > 0 && h < 761 ? 4 : REC_PAGE; }

  recSummary = function () { var f = figures(logRows()); return { solved: f.solved, proven: f.solved ? pct(f.provenShare) : '0%' }; };
  SCREENS.record = viewRecord;
  HOME_ROWS.push({ section: 'you', group: 'Record', order: 10, html: function () {
    var f = figures(logRows());
    return rowButton('record', 'Record', 'How often you had proof.', f.solved ? pct(f.provenShare) + ' proven' : 'No jobs yet');
  } });
})();
