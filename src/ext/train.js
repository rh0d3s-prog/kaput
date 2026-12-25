/* train: the training record (#training, on You). docs/design-training.md §3 and §4.1.

   A clean proof is a written job proven with three stars and no Coach: the log line's p, st and co (save.log, written
   by sigFinish and treeFinish; the third star is put back there once the customer's question is answered). The log
   keeps only its last 400 lines, so each clean proof is copied out as it is seen (trSync, after every draw).

   Built from those:
     a system (src/ext/train-sys.js) is signed off after clean proof on two different jobs of it, one of them grade 3
       or more where the system has such a job. Once signed it stays signed. Nothing clean from it in TR_DUE days
       marks it Refresher due, which one clean job clears.
     a method (a move, src/ext/signal-moves.js) is signed off after clean proof on three jobs, in two shops or more
       (the Academy counts as one place).
     a shop level, kept once earned:
       Apprentice  every Academy lesson passed, and two systems of the shop signed off
       Technician  every system signed off, and Silver in that shop's Sprint
       Senior      a clean grade 4 job in every system that has one, every deep system of the shop solved, and Gold
       Master      a clean grade 5 job of the shop (none is written yet)
   The levels are for the game only and say so.

   Saved in save.x.train = { clean: { jobId: first time }, last: { jobId: latest time }, sg: { 'shop:system': time },
   lv: { 'shop': level index 1 to 4 }, lvAt: { 'shop:level': time } }. Times are Date.now() numbers. */
var TR_DUE = 60 * 864e5, TR_LEVELS = ['', 'Apprentice', 'Technician', 'Senior', 'Master'];
var TR_CLOCK_OK = Date.UTC(2026, 11, 23);   // a device clock earlier than this is wrong (trSync)
var TR_SILVER = 50, TR_GOLD = 150;         // boards read right in a shop's Sprint (TRI_TIERS in src/ext/triage.js)
function trOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function trTime(v) { return typeof v === 'number' && isFinite(v) && v > 0 && v < 1e14 ? Math.floor(v) : 0; }
function trShopOk(id) { return typeof id === 'string' && trOwn(TR_SYS, id); }
function trShops() { var all = typeof shellShops === 'function' ? shellShops() : []; return all.filter(trShopOk); }
function trSysOk(shop, sys) { return trShopOk(shop) && TR_SYS[shop].some(function (s) { return s[0] === sys; }); }

/* ---------- the written jobs, by id ---------- */
var trJobsCache = null;
function trJobs() {
  if (trJobsCache) return trJobsCache;
  var m = {};
  sigSets().forEach(function (s) { (s.jobs || []).forEach(function (j) { if (j && typeof j.id === 'string' && !badKey(j.id) && !trOwn(m, j.id)) m[j.id] = { job: j, set: s }; }); });
  return (trJobsCache = m);
}
function trJob(id) { var m = trJobs(); return trOwn(m, id) ? m[id] : null; }
function trGrade(id) { var f = trJob(id), g = f && Number(f.job.grade); return g >= 1 && g <= 5 ? g : 0; }
function trTitle(id) { var f = trJob(id); if (!f) return String(id); var c = typeof sigJobCard === 'function' ? sigJobCard(f.job) : null; return (c && c.title) || f.job.title || f.job.id; }
// The shops whose systems list a job (the first one is where it counts as a place for methods).
function trJobShops(id) { var out = []; Object.keys(TR_SYS).forEach(function (sh) { TR_SYS[sh].forEach(function (s) { if (s[3].indexOf(id) >= 0 && out.indexOf(sh) < 0) out.push(sh); }); }); return out; }

/* ---------- saved data ---------- */
function trData() {
  var r = save.x.train, d = { clean: {}, last: {}, sg: {}, lv: {}, lvAt: {} };
  if (!r || typeof r !== 'object' || Array.isArray(r)) return d;
  ['clean', 'last', 'sg', 'lvAt'].forEach(function (k) {
    var src = r[k];
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    Object.keys(src).slice(0, 3000).forEach(function (id) { var t = trTime(src[id]); if (t && !badKey(id) && id.length <= 80) d[k][id] = t; });
  });
  if (r.lv && typeof r.lv === 'object' && !Array.isArray(r.lv)) Object.keys(r.lv).forEach(function (sh) { var n = Number(r.lv[sh]); if (trShopOk(sh) && n >= 1 && n <= 4) d.lv[sh] = Math.floor(n); });
  return d;
}
function trStore(d) { save.x.train = d; }
// A log line that is a clean proof of a written job.
function trCleanLine(L) { return !!L && L.k === 'service' && L.p === 1 && L.st === 3 && !L.co && typeof L.id === 'string' && !!trJob(L.id); }

/* ---------- systems, methods and levels ---------- */
// One system's state: { id, name, blurb, jobs, clean (ids), state: none|train|signed|due, at (signed), lastAt }.
function trSys(shop, s, d, now) {
  var res = sigData().jobs, clean = s[3].filter(function (id) { return trOwn(d.clean, id); }), lastAt = 0, tried = false;
  clean.forEach(function (id) { lastAt = Math.max(lastAt, d.last[id] || d.clean[id]); });
  s[3].forEach(function (id) { if (sigGet(res, id)) tried = true; });
  var at = d.sg[shop + ':' + s[0]] || 0, state = at ? (now - lastAt > TR_DUE ? 'due' : 'signed') : (tried || clean.length ? 'train' : 'none');
  return { id: s[0], name: s[1], blurb: s[2], jobs: s[3], clean: clean, state: state, at: at, lastAt: lastAt };
}
// Would these clean jobs sign the system off? Two different ones, one of grade 3 or more where the system has one.
function trSignable(jobs, clean) {
  if (clean.length < 2) return false;
  var hard = jobs.some(function (id) { return trGrade(id) >= 3; });
  return !hard || clean.some(function (id) { return trGrade(id) >= 3; });
}
function trSystems(shop, d, now) { d = d || trData(); now = now || Date.now(); return trShopOk(shop) ? TR_SYS[shop].map(function (s) { return trSys(shop, s, d, now); }) : []; }
// The methods: { id, name, n (clean jobs), places, signed }.
function trMethods(d) {
  d = d || trData();
  var by = {};
  Object.keys(d.clean).forEach(function (id) {
    var f = trJob(id), m = f && f.job.move;
    if (typeof m !== 'string' || !trOwn(SIG_MOVES, m)) return;
    var place = f.set.id === 'academy' ? 'academy' : (trJobShops(id)[0] || f.set.id), b = by[m] || (by[m] = { n: 0, places: {} });
    b.n++; b.places[place] = 1;
  });
  return Object.keys(SIG_MOVES).map(function (m) {
    var b = by[m] || { n: 0, places: {} }, places = Object.keys(b.places).length;
    return { id: m, name: SIG_MOVES[m].name, n: b.n, places: places, signed: b.n >= 3 && places >= 2 };
  });
}
function trSprint(shop) { try { var n = triData().shops[shop]; return n > 0 ? n : 0; } catch (e) { return 0; } }
function trAcademy() { try { var p = acadProgress(); return p.of > 0 && p.done >= p.of; } catch (e) { return false; } }
// The sets of a shop whose jobs are deep systems.
function trDeepSets(shop) { return (typeof shellShopSets === 'function' ? shellShopSets(shop) : []).filter(function (s) { return (s.jobs || []).some(function (j) { return j && j.tree; }); }); }
// Each level's checks for a shop: [[words, met], ...] per level 1 to 4.
function trChecks(shop, d, now) {
  var sys = trSystems(shop, d, now), signed = sys.filter(function (s) { return s.at; }).length, sp = trSprint(shop), res = sigData().jobs;
  var deep = trDeepSets(shop), deepDone = deep.every(function (s) { return (s.jobs || []).every(function (j) { return shellJobDone(sigGet(res, j.id)); }); });
  var g4 = sys.filter(function (s) { return s.jobs.some(function (id) { return trGrade(id) === 4; }); });
  var g4ok = g4.filter(function (s) { return s.clean.some(function (id) { return trGrade(id) === 4; }); }).length;
  var g5 = [], g5ok = false;
  sys.forEach(function (s) { s.jobs.forEach(function (id) { if (trGrade(id) === 5) { g5.push(id); if (trOwn(d.clean, id)) g5ok = true; } }); });
  return [null,
    [['Every Academy lesson passed', trAcademy()], ['Two systems signed off (' + Math.min(signed, 2) + ' of 2)', signed >= 2]],
    [['Every system signed off (' + signed + ' of ' + sys.length + ')', signed === sys.length && sys.length > 0], ['Silver in this shop\'s Sprint (' + Math.min(sp, TR_SILVER) + ' of ' + TR_SILVER + ' boards)', sp >= TR_SILVER]],
    [['A clean grade 4 job in every system that has one (' + g4ok + ' of ' + g4.length + ')', g4ok === g4.length], deep.length ? ['Every deep system solved (' + deep.map(function (s) { return s.title; }).join(', ') + ')', deepDone] : null,
      ['Gold in this shop\'s Sprint (' + Math.min(sp, TR_GOLD) + ' of ' + TR_GOLD + ' boards)', sp >= TR_GOLD]].filter(Boolean),
    [g5.length ? ['A clean grade 5 job of this shop', g5ok] : ['A grade 5 job of this shop. None is written yet.', false]]];
}
function trLevelOf(shop, d) { return (d || trData()).lv[shop] || 0; }

/* ---------- keeping the record ---------- */
var trSeen = '';
// Copies clean proofs out of the log, then signs off what they complete and grants levels. Toasts what is new.
function trSync() {
  // The third star can be put back on any line, not only the last (a job answered after another was finished), so
  // the key counts the three-star lines of the whole log.
  var log = Array.isArray(save.log) ? save.log : [], L = log[log.length - 1], n3 = 0;
  log.forEach(function (x) { if (x && x.st === 3) n3++; });
  var key = log.length + ':' + (L ? L.at + ':' + L.st : '') + ':' + n3 + ':' + (trSprintKey());
  if (key === trSeen) return;
  trSeen = key;
  var d = trData(), news = [], changed = false, now = Date.now();
  // A time later than now was written while the device clock was ahead. Kept, it would hold a system off Refresher
  // due until sixty days after that date, so it is dated now, once. Nothing proven is lost. A clock that reads
  // earlier than the day this rule was written is itself wrong (a flat battery, a reset): nothing is redated then,
  // or one such start would overwrite every real date for good.
  if (now >= TR_CLOCK_OK) ['clean', 'last'].forEach(function (k) { Object.keys(d[k]).forEach(function (id) { if (d[k][id] > now) { d[k][id] = now; changed = true; } }); });
  log.forEach(function (x) {
    if (!trCleanLine(x)) return;
    var t = trTime(x.at);
    // A line whose time is damaged, or later than now, still counts as a clean proof, dated when it is first seen,
    // but it never moves the latest time: it would read as proven now on every sync and the system would never fall due.
    if (!t || t > now) { if (!trOwn(d.clean, x.id)) { d.clean[x.id] = now; changed = true; } return; }
    if (!trOwn(d.clean, x.id) || d.clean[x.id] > t) { d.clean[x.id] = t; changed = true; }
    if (!trOwn(d.last, x.id) || d.last[x.id] < t) { d.last[x.id] = t; changed = true; }
  });
  trShops().forEach(function (sh) {
    TR_SYS[sh].forEach(function (s) {
      var k = sh + ':' + s[0];
      if (d.sg[k]) return;
      var clean = s[3].filter(function (id) { return trOwn(d.clean, id); });
      if (!trSignable(s[3], clean)) return;
      var ts = clean.map(function (id) { return d.clean[id]; }).sort(function (a, b) { return a - b; });
      d.sg[k] = ts[ts.length - 1] || now; changed = true; news.push('Signed off: ' + s[1] + '.');
    });
    var c = trChecks(sh, d, now), lv = d.lv[sh] || 0;
    while (lv < 4 && c[lv + 1].every(function (x) { return x[1]; })) { lv++; d.lvAt[sh + ':' + lv] = now; news.push(shellShopOf(sh).name + ': ' + TR_LEVELS[lv] + '.'); }
    if (lv !== (d.lv[sh] || 0)) { d.lv[sh] = lv; changed = true; }
  });
  if (!changed) return;
  trStore(d); persist();
  if (news.length && typeof toast === 'function') toast(news.slice(0, 3).join(' '));
}
function trSprintKey() { try { var s = triData().shops, n = 0; Object.keys(s).forEach(function (k) { n += s[k]; }); return n; } catch (e) { return 0; } }
AFTER_RENDER.push(function () { try { trSync(); } catch (e) { /* the record must never break a screen */ } });
// A sheet left open here must not come back open on the next visit (a job opened from it, Back, a tab): drop it once
// another screen is drawn.
AFTER_RENDER.push(function () { if (app.screen !== 'training' && app.trOpen) app.trOpen = null; });

/* ---------- the screen ---------- */
var TR_STATE = { none: 'Not started', train: 'In training', signed: 'Signed off', due: 'Refresher due' };
function trDate(t) { if (!t) return ''; var x = new Date(t); return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); }
function trCurShop() {
  var shops = trShops(), s = app.trShop;
  if (shops.indexOf(s) < 0) s = typeof shellShop === 'function' && shops.indexOf(shellShop()) >= 0 ? shellShop() : shops[0];
  return s || '';
}
// What the next level needs, in one line.
function trNextLine(shop, d) {
  var lv = trLevelOf(shop, d);
  if (lv >= 4) return 'Every level held.';
  var miss = trChecks(shop, d, Date.now())[lv + 1].filter(function (x) { return !x[1]; }).map(function (x) { return x[0].replace(/ \(.*\)$/, '').replace(/\. None is written yet\.$/, ''); });
  miss = miss.map(function (x) { return x.charAt(0).toLowerCase() + x.slice(1); });
  // The line has two rows on a 360px phone (the page fits with a few pixels to spare): the checks that fit are
  // named, the rest are counted. The Levels sheet lists every one.
  var head = 'Next, ' + TR_LEVELS[lv + 1] + ': ', said = miss.slice(0, 1), i = 1;
  while (i < miss.length && (head + said.concat(miss[i]).join('; ') + '.').length <= TR_NEXT_MAX) said.push(miss[i++]);
  return head + (miss.length ? said.join('; ') + (i < miss.length ? ', and ' + (miss.length - i) + ' more' : '') : 'nearly there') + '.';
}
var TR_NEXT_MAX = 72;
SCREENS.training = function () {
  trSync();
  var shops = trShops(), d = trData(), now = Date.now();
  var h = topBar() + '<div class="shell-sec tr" data-sec="you"><header class="section"><h1>Training record</h1></header>';
  if (!shops.length) return h + '<p>No shops yet.</p></div>';
  var shop = trCurShop(), p = shellShopOf(shop), lv = trLevelOf(shop, d), sys = trSystems(shop, d, now);
  var opts = shops.map(function (id) { var l = trLevelOf(id, d); return '<option value="' + esc(id) + '"' + (id === shop ? ' selected' : '') + '>' + esc(shellShopOf(id).name) + (l ? ' · ' + TR_LEVELS[l] : '') + '</option>'; }).join('');
  h += '<div class="tr-head"><label class="tr-pick" for="tr-shop"><span>Shop</span><select id="tr-shop">' + opts + '</select></label>' +
    '<p class="tr-level"><b>' + (lv ? esc(TR_LEVELS[lv]) : 'No level yet') + '</b> <span class="muted">' + esc(trNextLine(shop, d)) + '</span></p></div>';
  h += '<div class="fit-tiles tr-sys" role="group" aria-label="' + esc(p.name) + ' systems">';
  sys.forEach(function (s) {
    var meta = s.state === 'signed' ? 'Signed off' : s.state === 'due' ? 'Refresher due' : s.clean.length >= 2 ? 'Needs a grade 3 job' : s.state === 'train' ? s.clean.length + ' of 2 clean' : 'Not started';
    h += '<button class="fit-tile tr-st-' + s.state + '" data-act="tr-sys" data-sys="' + esc(s.id) + '" aria-label="' + esc(s.name + ': ' + (meta === TR_STATE[s.state] ? meta : TR_STATE[s.state] + ', ' + meta.charAt(0).toLowerCase() + meta.slice(1))) + '"><span class="fit-tile-title">' + esc(s.name) + '</span><span class="fit-tile-meta">' + esc(meta) + '</span></button>';
  });
  h += '</div>';
  var ms = trMethods(d), mn = ms.filter(function (m) { return m.signed; }).length;
  h += '<div class="tr-methods"><p class="eyebrow">Methods · ' + mn + ' of ' + ms.length + ' signed off</p><div class="tr-marks" role="group" aria-label="Methods">' + ms.map(function (m) {
    return '<button class="tr-mark' + (m.signed ? ' on' : m.n ? ' some' : '') + '" data-act="tr-move" data-move="' + esc(m.id) + '" aria-label="' + esc(m.name + (m.signed ? ', signed off' : ', ' + Math.min(m.n, 3) + ' of 3 clean jobs' + (m.n >= 3 ? ', still needs a second shop' : ''))) + '" title="' + esc(m.name) + '"></button>';
  }).join('') + '</div></div>';
  h += '<div class="actions tr-acts"><button class="btn" data-act="tr-levels">Levels</button><button class="btn" data-act="tr-log">Logbook</button><button class="btn quiet" data-act="tr-share">Share</button></div>';
  h += trSheetHTML(shop, d, now);
  return h + '</div>';
};
// The one sheet open on the screen, if any: a system, a method, the levels or the logbook.
function trSheetHTML(shop, d, now) {
  var o = app.trOpen;
  if (!o) return '';
  if (o.k === 'sys') {
    var s = trSystems(shop, d, now).filter(function (x) { return x.id === o.id; })[0];
    if (!s) return '';
    var per = 5, pages = Math.max(1, Math.ceil(s.jobs.length / per)), pg = Math.max(0, Math.min(pages - 1, o.pg || 0)), res = sigData().jobs;
    var b = '<p>' + esc(s.blurb) + '</p><p class="muted">' + esc(TR_STATE[s.state]) + (s.at ? (s.state === 'due' ? ', signed off on ' : ' on ') + trDate(Math.min(s.at, now)) : '') + '. Two different jobs proven clean (three stars, no Coach) sign it off' +
      (s.jobs.some(function (id) { return trGrade(id) >= 3; }) ? ', one of them grade 3 or more' : '') + '.</p><ul class="tr-jobs">';
    s.jobs.slice(pg * per, pg * per + per).forEach(function (id) {
      var f = trJob(id), r = sigGet(res, id), mark = trOwn(d.clean, id) ? 'Clean' : r ? '★★★'.slice(0, r.stars) + '☆☆☆'.slice(0, 3 - r.stars) : 'Not played';
      b += '<li><button class="tr-job" data-act="sig-job" data-set="' + esc(f.set.id) + '" data-id="' + esc(id) + '"><span>' + esc(trTitle(id)) + '</span><span class="muted">Grade ' + trGrade(id) + ' · ' + mark + '</span></button></li>';
    });
    b += '</ul>' + (pages > 1 ? trPager('tr-pg', pg, pages) : '');
    return fitSheet('tr-close', esc(s.name), b, 'tr-sheet');
  }
  if (o.k === 'move') {
    var m = trMethods(d).filter(function (x) { return x.id === o.id; })[0], M = m && SIG_MOVES[m.id];
    if (!M) return '';
    return fitSheet('tr-close', esc(M.name), '<p>' + esc(M.line) + '</p><dl class="sig-kv"><div><dt>When it works</dt><dd>' + esc(M.works) + '</dd></div><div><dt>The trap</dt><dd>' + esc(M.trap) + '</dd></div></dl>' +
      '<p class="muted">' + (m.signed ? 'Signed off.' : 'Signed off after three clean jobs in two shops or more.') + ' You have ' + plural(m.n, 'clean job', 'clean jobs') + ' with it, in ' + plural(m.places, 'place', 'places') + '.</p>', 'tr-sheet');
  }
  if (o.k === 'levels') {
    // Two levels a page, like the other sheets here: four with their checks are taller than a phone's sheet.
    var c = trChecks(shop, d, now), lv = trLevelOf(shop, d), b2 = '<ol class="tr-lv">', pgL = Math.max(0, Math.min(1, Math.floor(Number(o.pg)) || 0));
    for (var i = pgL * 2 + 1; i <= pgL * 2 + 2; i++) {
      b2 += '<li class="' + (i <= lv ? 'on' : '') + '"><b>' + TR_LEVELS[i] + '</b>' + (i <= lv ? ' <span class="muted">' + (d.lvAt[shop + ':' + i] ? 'held since ' + trDate(Math.min(d.lvAt[shop + ':' + i], now)) : 'held') + '</span>' : '') +
        '<ul>' + c[i].map(function (x) { return '<li class="' + (x[1] ? 'ok' : '') + '">' + (x[1] ? '✓ ' : '· ') + esc(x[0]) + '</li>'; }).join('') + '</ul></li>';
    }
    return fitSheet('tr-close', esc(shellShopOf(shop).name) + ' levels', b2 + '</ol>' + trPager('tr-pg', pgL, 2) + '<p class="muted">Levels are for Kaput only. They are not a real qualification.</p>', 'tr-sheet');
  }
  if (o.k === 'log') {
    var lines = (Array.isArray(save.log) ? save.log : []).filter(function (x) { return x && x.k === 'service'; }).slice().reverse(), per2 = 6;
    var pages2 = Math.max(1, Math.ceil(lines.length / per2)), pg2 = Math.max(0, Math.min(pages2 - 1, o.pg || 0));
    var b3 = lines.length ? '<ul class="tr-logl">' + lines.slice(pg2 * per2, pg2 * per2 + per2).map(function (x) {
      var st = Math.max(0, Math.min(3, Number(x.st) || 0)), what = x.p ? 'Proven' : x.s ? 'Fixed' : 'Not fixed';
      return '<li><span class="muted">' + trDate(trTime(x.at)) + '</span> <b>' + esc(trJob(x.id) ? trTitle(x.id) : String(x.id).slice(0, 60)) + '</b> <span>' + what + ' ' + '★★★'.slice(0, st) + '☆☆☆'.slice(0, 3 - st) +
        (x.co ? ' · Coach' : '') + (x.h ? ' · hint' : '') + (trCleanLine(x) ? ' · clean' : '') + '</span></li>';
    }).join('') + '</ul>' + (pages2 > 1 ? trPager('tr-pg', pg2, pages2) : '') : '<p class="muted">Nothing yet. Every job you play is written here.</p>';
    return fitSheet('tr-close', 'Logbook', b3 + '<p class="muted">The last 400 jobs are kept. Clean proofs are kept for good.</p>', 'tr-sheet');
  }
  return '';
}
function trPager(act, pg, pages) {
  return '<div class="actions tr-pager"><button class="btn small" data-act="' + act + '" data-pg="' + (pg - 1) + '"' + (pg ? '' : ' disabled') + '>Previous</button><span class="muted">' + (pg + 1) + ' of ' + pages + '</span>' +
    '<button class="btn small" data-act="' + act + '" data-pg="' + (pg + 1) + '"' + (pg < pages - 1 ? '' : ' disabled') + '>Next</button></div>';
}
function trShareText() {
  var d = trData(), shop = trCurShop(), sys = trSystems(shop, d), lv = trLevelOf(shop, d), ms = trMethods(d).filter(function (m) { return m.signed; }).length;
  return 'Kaput training · ' + shellShopOf(shop).name + (lv ? ' ' + TR_LEVELS[lv] : '') + ' · ' + sys.filter(function (s) { return s.at; }).length + ' of ' + sys.length + ' systems · ' + plural(ms, 'method', 'methods');
}
ACT['tr-sys'] = function (el) { var s = el && el.getAttribute('data-sys'); if (typeof s === 'string' && trSysOk(trCurShop(), s)) { app.trOpen = { k: 'sys', id: s, pg: 0 }; render(); } };
ACT['tr-move'] = function (el) { var m = el && el.getAttribute('data-move'); if (typeof m === 'string' && trOwn(SIG_MOVES, m)) { app.trOpen = { k: 'move', id: m }; render(); } };
// Opens on the page of the level to earn next.
ACT['tr-levels'] = function () { app.trOpen = { k: 'levels', pg: trLevelOf(trCurShop()) >= 2 ? 1 : 0 }; render(); };
ACT['tr-log'] = function () { app.trOpen = { k: 'log', pg: 0 }; render(); };
ACT['tr-pg'] = function (el) { var n = Number(el && el.getAttribute('data-pg')); if (app.trOpen && n >= 0 && n === Math.floor(n) && n < 1000) { app.trOpen.pg = n; render(); } };
ACT['tr-close'] = function () { app.trOpen = null; render(); };
ACT['tr-share'] = function () { if (typeof shareText === 'function') shareText(trShareText()); };
ON_CHANGE['tr-shop'] = function (t) { var s = t && String(t.value || ''); if (trShops().indexOf(s) >= 0) { app.trShop = s; app.trOpen = null; render(); } };
BACK_TO.training = ['you', 'You'];
ROW_ICON.training = 'M4 4h12l4 4v12H4zM8 10h8M8 14h8M8 18h5M16 4v4h4';
HOME_ROWS.push({ section: 'you', group: 'Record', order: 8, html: function () {
  var d = trData(), shop = trCurShop(), sys = shop ? trSystems(shop, d) : [], n = sys.filter(function (s) { return s.at; }).length;
  return rowButton('training', 'Training record', 'Your sign-offs and level per shop.', shop ? n + ' of ' + sys.length : '');
} });
