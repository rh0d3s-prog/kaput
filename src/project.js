/* Kaput shop projects: restorations and renovations (docs/design-projects.md). Pure logic, no DOM.
   Runs in the browser (window.KaputProject) and in Node (module.exports).

   A PROJECT is a machine (or a building) with several systems, each in a hidden condition, a buyer, a budget and a
   number of days. You decide which systems to open up, how to put each right, and you fix each on the bench (a board
   job, played in the UI). The buyer pays for what they get; your result is what they pay less what you spent.

   A KIND (authored, or written by a player) is:
     { id, shop, model: 'restore' | 'renovate', title, story,
       machines: [{ name, line, value }]           the thing as it stands when everything is right: value in dollars
       systems:  [{ id, name, devices: [4 names],    what the system feeds, the loads on its board
                    weight: 1..10,                   its share of the value
                    part: dollars,                   what original parts cost for each step of wear
                    looks: [A, B, C] }] }            the free quick look, each a line or a list of lines:
                                                    A fits fine or tired, B tired or bad, C bad or wrecked
   CONDITION 0 fine, 1 tired, 2 bad, 3 wrecked. The quick look always fits two neighboring conditions, so it narrows
   the truth but never gives it. Opening a system up (a day) shows its condition.
   WAYS to put a broken system right: orig (original parts: dear, quick), pattern (copies: cheap, not original),
   rebuild (the old parts rebuilt: cheap and original, a day longer and a harder bench job). What each is worth
   depends on the buyer (MODELS[model].buyers[b].F).
   SCORING. The buyer pays base + each system's share times how it ends: fine 1; left broken BROKEN[c]; fixed
   F[way] * Q[bench stars]. A system never opened is paid for as the worse condition its look fits: a buyer assumes
   the worst of what nobody looked at. Result = offer - money spent.
   PAR. Exact: the best result a careful restorer can be sure of, whatever the looks hide (a backward search over the
   systems, the money left and the days left, with the worse condition chosen after each look inside). The MASTER is
   that same plan played on the true conditions, with three-star bench work: the result shown beside yours. */
(function (root) {
  'use strict';
  var UNIT = 10;                                    // money is counted in tens of dollars
  var BROKEN = [1, 0.55, 0.25, 0];                  // what a system is worth left in each condition
  var Q = [0, 0.8, 0.92, 1];                        // bench stars: 0 means the fix did not take (left broken)
  var WAYS = ['orig', 'pattern', 'rebuild'];
  var COND = ['Fine', 'Tired', 'Bad', 'Wrecked'];
  var LIM = { machines: 6, systems: 6, value: 500000, part: 50000, text: 90, title: 48, story: 240 };
  var MODELS = {
    restore: {
      name: 'Restoration', open: 'Strip it and look', done: 'Sell it', place: 'the bench',
      ways: { orig: ['Original parts', 'Correct for the year. Costly, quick to put in.'], pattern: ['Pattern parts', 'Modern copies. Cheap, but not original.'],
        // The third line is for a wrecked system, where the bench job is already the biggest (benchStep).
        rebuild: ['Rebuild the old parts', 'Cheap and original, but a day longer and a harder job on the bench.', 'Cheap and original, but a day longer.'] },
      buyers: [
        { id: 'show', name: 'A collector', line: 'Will judge it at a show. Pays for original and right.', F: { orig: 1, pattern: 0.5, rebuild: 1 } },
        { id: 'rider', name: 'A weekend rider', line: 'Will use it every weekend. Pays for it working.', F: { orig: 1, pattern: 0.88, rebuild: 0.92 } },
        { id: 'dealer', name: 'A dealer', line: 'Will sell it on. Pays for tidy and honest.', F: { orig: 1, pattern: 0.78, rebuild: 0.92 } }]
    },
    renovate: {
      name: 'Renovation', open: 'Open it up and look', done: 'Hand it over', place: 'the job',
      ways: { orig: ['Like for like', 'New, to match what was there. Costly, quick.'], pattern: ['Budget parts', 'The cheapest parts that work. Not to the old standard.'],
        rebuild: ['Repair what is there', 'Cheap and keeps the old, but a day longer and a harder job.', 'Cheap and keeps the old, but a day longer.'] },
      buyers: [
        { id: 'heritage', name: 'A historic-home owner', line: 'The preservation board checks every change. Pays for keeping it as it was.', F: { orig: 1, pattern: 0.5, rebuild: 1 } },
        { id: 'family', name: 'A family moving in', line: 'Moving in next month. Pays for everything working.', F: { orig: 1, pattern: 0.88, rebuild: 0.92 } },
        { id: 'landlord', name: 'A landlord', line: 'Will rent it out. Pays for sound and tidy, not fancy.', F: { orig: 1, pattern: 0.82, rebuild: 0.9 } }]
    }
  };

  var KINDS = [], BY_ID = {};
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  // Cut to 4096 first: saved text of any size (a damaged save) is never worked through whole, on every read.
  function str(x, n) { return typeof x === 'string' ? x.slice(0, 4096).replace(/\s+/g, ' ').trim().slice(0, n) : ''; }
  function idOk(x) { return typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,40}$/.test(x); }
  function num(x, lo, hi) { x = Number(x); return isFinite(x) && x >= lo && x <= hi ? Math.round(x) : null; }
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function round(x, to) { return Math.round(x / to) * to; }

  /* ---------- a kind: check and clean ---------- */
  function clean(k) {
    var err = [];
    function e(m) { if (err.length < 20) err.push(m); }
    if (!k || typeof k !== 'object') return { K: null, errors: ['not a project'] };
    var K = { id: idOk(k.id) ? k.id : '', shop: str(k.shop, 24), model: own(MODELS, k.model) ? k.model : '', title: str(k.title, LIM.title), story: str(k.story, LIM.story),
      author: str(k.author, 40), machines: [], systems: [] };
    if (!K.id) e('the id must be lower-case letters, digits and dashes');
    if (!K.model) e('the kind must be restore or renovate');
    if (!K.title) e('it needs a title');
    if (!K.story) e('it needs a story');
    if (!/^[a-z]{2,24}$/.test(K.shop)) e('it needs a shop');
    var ms = Array.isArray(k.machines) ? k.machines.slice(0, LIM.machines) : [];
    ms.forEach(function (m, i) {
      m = m || {};
      var o = { name: str(m.name, LIM.title), line: str(m.line, LIM.story), value: num(m.value, 500, LIM.value) };
      if (!o.name) e('machine ' + (i + 1) + ' needs a name');
      if (o.value === null) e('machine ' + (i + 1) + ': the value must be 500 to ' + LIM.value + ' dollars');
      K.machines.push(o);
    });
    if (!K.machines.length) e('at least one machine');
    var ss = Array.isArray(k.systems) ? k.systems : [], ids = {};
    if (ss.length < 3 || ss.length > LIM.systems) e('3 to ' + LIM.systems + ' systems');
    ss.slice(0, LIM.systems).forEach(function (s, i) {
      s = s || {};
      var o = { id: idOk(s.id) ? s.id : 's' + (i + 1), name: str(s.name, 24), weight: num(s.weight, 1, 10), part: num(s.part, 10, LIM.part), devices: [], looks: [] };
      if (own(ids, o.id)) e('system ' + (i + 1) + ': its id is used twice');
      ids[o.id] = 1;
      if (!o.name) e('system ' + (i + 1) + ' needs a name');
      if (o.weight === null) e(o.name + ': the weight must be 1 to 10');
      if (o.part === null) e(o.name + ': the part price must be 10 to ' + LIM.part + ' dollars');
      (Array.isArray(s.devices) ? s.devices : []).slice(0, 4).forEach(function (d) { d = str(d, 16); if (d) o.devices.push(d); });
      if (o.devices.length < 2) e(o.name + ': name two to four things it feeds');
      var L = Array.isArray(s.looks) ? s.looks : [];
      for (var j = 0; j < 3; j++) {
        // The first four lines that say something, looked for in the first 64 only (a list of any length is not read through).
        var a = (Array.isArray(L[j]) ? L[j].slice(0, 64) : [L[j]]).map(function (t) { return str(t, LIM.text); }).filter(Boolean).slice(0, 4);
        if (!a.length) e(o.name + ': look ' + 'ABC'.charAt(j) + ' is missing');
        o.looks.push(a);
      }
      K.systems.push(o);
    });
    return { K: err.length ? null : K, errors: err };
  }
  function add(k) {
    var r = clean(k);
    if (!r.K) throw new Error('project ' + (k && k.id) + ': ' + r.errors.join('; '));
    if (own(BY_ID, r.K.id)) throw new Error('project id used twice: ' + r.K.id);
    KINDS.push(r.K); BY_ID[r.K.id] = r.K;
    return r.K;
  }
  function kinds(shop) { return KINDS.filter(function (K) { return !shop || K.shop === shop; }); }
  function find(id) { return typeof id === 'string' && own(BY_ID, id) ? BY_ID[id] : null; }

  /* ---------- a roll: one machine, as it came in ---------- */
  // The budget and the days come from the kind and the machine alone, never from the conditions, so they tell nothing.
  function rollOnce(K, seed, t) {
    var R = rng(hash('kaput-project-' + K.id + '-' + (seed >>> 0) + (t ? '-' + t : ''))), n = K.systems.length;
    var mi = Math.floor(R() * K.machines.length), M = K.machines[mi], bi = Math.floor(R() * 3), cond = [], tries = 0;
    do {
      cond = K.systems.map(function () { var r = R(); return r < 0.28 ? 0 : r < 0.58 ? 1 : r < 0.84 ? 2 : 3; });
      var bad = cond.filter(function (c) { return c > 0; }).length;
    } while ((bad < 2 || (n >= 4 && bad === n)) && ++tries < 50);
    var look = cond.map(function (c) { return c === 0 ? 0 : c === 3 ? 2 : c - (R() < 0.5 ? 1 : 0); });
    var lines = look.map(function (k, i) { var a = K.systems[i].looks[k]; return a[Math.floor(R() * a.length)]; });
    var wsum = 0, parts = 0;
    K.systems.forEach(function (s) { wsum += s.weight; parts += s.part; });
    var share = K.systems.map(function (s) { return Math.round(M.value * 0.75 * s.weight / wsum); });
    var P = { kind: K.id, seed: seed >>> 0, machine: mi, buyer: bi, cond: cond, look: look, lines: lines, share: share, base: Math.round(M.value * 0.25),
      budget: round(parts * 1.25, 50), days: 2 * n - 1, paid: round(M.value * 0.25 + M.value * 0.75 * 0.3, 50), t: t | 0 };
    return P;
  }
  // A roll where a lazy plan (open everything and use one way throughout, or touch nothing) does as well as the master
  // teaches nothing, so it is drawn again, as Sprint's boards are. Seed and kind give the same machine every time.
  function roll(K, seed) {
    var P = null;
    for (var t = 0; t < 40; t++) {
      P = rollOnce(K, seed, t);
      var S = solve(K, P);
      if (lazyBest(K, P, S) < 0.97) { P.par = S.par; return P; }
    }
    return P;
  }
  // The best share of the master's gain any lazy plan reaches.
  function lazyPlan(K, P, way) {
    var m = P.budget, d = P.days, spent = 0, st = [];
    K.systems.forEach(function (s, i) {
      if (!way || d < 1) { st.push({ open: false }); return; }
      d--;
      var x = cost(s, P.cond[i], way);
      if (P.cond[i] > 0 && x.m <= m && x.d <= d) { m -= x.m; d -= x.d; spent += x.m; st.push({ open: true, way: way, stars: 3 }); }
      else st.push({ open: true, way: '', stars: 0 });
    });
    return result(K, P, st, spent);
  }
  function lazyBest(K, P, S) {
    var best = 0;
    ['', 'orig', 'pattern', 'rebuild'].forEach(function (w) { best = Math.max(best, share(K, P, lazyPlan(K, P, w).net, S.master)); });
    return best;
  }
  function pairOf(k) { return [k, k + 1]; }
  // What one way costs on a system in condition c: { m: dollars, d: days }.
  function cost(s, c, way) {
    if (!(c > 0)) return { m: 0, d: 0 };
    if (way === 'orig') return { m: round(s.part * c, UNIT), d: c };
    if (way === 'pattern') return { m: round(s.part * c * 0.45, UNIT), d: c };
    return { m: round(s.part * c * 0.35, UNIT), d: c + 1 };
  }
  function worth(K, P, i, c, way, stars) {
    var F = MODELS[K.model].buyers[P.buyer].F;
    if (c === 0) return P.share[i];
    if (!way || !(stars > 0)) return P.share[i] * BROKEN[c];
    return P.share[i] * F[way] * Q[Math.min(3, stars)];
  }

  /* ---------- par and the master ---------- */
  // The money step of the table, in dollars: the largest step every price in the kind is a whole number of. Money
  // only ever goes down by whole prices, so a coarser table gives the same answers; a kind priced in round hundreds
  // needs a table a tenth the size of one priced to the ten dollars.
  function moneyStep(K) {
    var g = 0;
    K.systems.forEach(function (s) {
      for (var c = 1; c <= 3; c++) WAYS.forEach(function (w) { var a = Math.round(cost(s, c, w).m / UNIT), b; while (a) { b = g % a; g = a; a = b; } });
    });
    return (g > 0 ? g : 1) * UNIT;
  }
  // The roll just solved is often asked for again at once (roll, then solve on what it returned): kept, not redone.
  var lastK = null, lastP = null, lastS = null, LAZY = 60000;
  function solve(K, P) {
    if (K === lastK && P === lastP && lastS) return lastS;
    var S = solveNow(K, P);
    lastK = K; lastP = P; lastS = S;
    return S;
  }
  function solveNow(K, P) {
    var U = moneyStep(K), n = K.systems.length, B = Math.floor(P.budget / U), D = P.days, W = (B + 1) * (D + 1), f = [];
    // A kind with large prices that are not round has a table of millions of cells, of which a plan can only ever
    // reach a few thousand (money goes down by whole prices). Past LAZY cells only the cells asked for are worked
    // out, each once and by the same sum, so the answers are the same ones.
    var lazy = n * W > LAZY;
    for (var i = 0; i <= n; i++) f.push(lazy ? {} : new Float64Array(W));
    function at(i, m, d) {
      var k = m * (D + 1) + d;
      if (!lazy) return f[i][k];
      if (i >= n) return 0;
      var v = f[i][k];
      if (v === undefined) { v = cell(i, m, d); f[i][k] = v; }
      return v;
    }
    function cell(i, m, d) {                          // not yet opened: leave it, or open it and meet the worse of its pair
      var pr = pairOf(P.look[i]), best = worth(K, P, i, pr[1], '', 0) + at(i + 1, m, d);
      if (d >= 1) { var o = Math.min(g(i, pr[0], m, d - 1).v, g(i, pr[1], m, d - 1).v); if (o > best + 1e-9) best = o; }
      return best;
    }
    function g(i, c, m, d) {                          // opened, condition c known: the best from here
      var s = K.systems[i], best = worth(K, P, i, c, '', 0) + at(i + 1, m, d), how = '';
      if (c > 0) WAYS.forEach(function (w) {
        var x = cost(s, c, w), cm = x.m / U;
        if (cm > m || x.d > d) return;
        var v = worth(K, P, i, c, w, 3) - x.m + at(i + 1, m - cm, d - x.d);
        if (v > best + 1e-9) { best = v; how = w; }
      });
      return { v: best, how: how };
    }
    if (!lazy) for (i = n - 1; i >= 0; i--) {
      for (var m = 0; m <= B; m++) for (var d = 0; d <= D; d++) f[i][m * (D + 1) + d] = cell(i, m, d);
    }
    // The master: the same plan, played on the true conditions.
    var mm = B, dd = D, plan = [], spent = 0;
    for (i = 0; i < n; i++) {
      var p2 = pairOf(P.look[i]), leave = worth(K, P, i, p2[1], '', 0) + at(i + 1, mm, dd), open = -Infinity;
      if (dd >= 1) open = Math.min(g(i, p2[0], mm, dd - 1).v, g(i, p2[1], mm, dd - 1).v);
      if (!(open > leave + 1e-9)) { plan.push({ open: false, way: '', c: -1 }); continue; }
      dd--;
      var c = P.cond[i], h = g(i, c, mm, dd).how, x = cost(K.systems[i], c, h);
      if (h) { mm -= x.m / U; dd -= x.d; spent += x.m; }
      plan.push({ open: true, way: h, c: c });
    }
    var st = plan.map(function (p) { return { open: p.open, way: p.way, stars: p.way ? 3 : 0 }; });
    var mres = result(K, P, st, spent);
    return { par: Math.round(P.base + at(0, B, D)), master: { plan: plan, spent: spent, offer: mres.offer, net: mres.net, days: D - dd } };
  }

  /* ---------- a result ---------- */
  // st[i] = { open, way, stars }: opened or not, the way chosen (or ''), the bench stars (0 if not fixed).
  function result(K, P, st, spent) {
    var offer = P.base, rows = [];
    K.systems.forEach(function (s, i) {
      var x = st[i] || {}, c = x.open ? P.cond[i] : pairOf(P.look[i])[1], v = worth(K, P, i, c, x.way, x.stars);
      offer += v;
      rows.push({ name: s.name, c: c, open: !!x.open, way: x.way || '', stars: x.stars || 0, v: Math.round(v), share: P.share[i] });
    });
    offer = Math.round(offer);
    return { offer: offer, spent: spent, net: offer - spent, rows: rows };
  }
  // Stars: how much of what the master gained on the same machine (over leaving it all alone) you gained.
  function share(K, P, net, master) {
    var none = result(K, P, [], 0).net, gain = master.net - none;
    if (!(gain > 0)) return net >= master.net ? 1 : 0;
    return Math.max(0, (net - none) / gain);
  }
  function stars(K, P, net, master) {
    var fr = share(K, P, net, master);
    return fr >= 0.97 ? 3 : fr >= 0.85 ? 2 : fr >= 0.6 ? 1 : 0;
  }
  // What the bench job for a system is: its size (2 small to 4 big).
  function benchStep(c, way) { return Math.min(4, 1 + c + (way === 'rebuild' ? 1 : 0)); }

  /* ---------- player-made kinds: a code ---------- */
  // A code is 'KPJ1.' and the kind as JSON in base64 (UTF-8). Read defensively: it came from anyone.
  function b64e(s) {
    if (typeof Buffer !== 'undefined') return Buffer.from(s, 'utf8').toString('base64');
    return btoa(unescape(encodeURIComponent(s)));
  }
  function b64d(s) {
    if (typeof Buffer !== 'undefined') return Buffer.from(s, 'base64').toString('utf8');
    return decodeURIComponent(escape(atob(s)));
  }
  function toCode(K) { return 'KPJ1.' + b64e(JSON.stringify(K)); }
  function fromCode(code) {
    code = String(code || '').replace(/\s+/g, '');
    var m = /KPJ1\.([A-Za-z0-9+/=]{20,40000})/.exec(code);
    if (!m) return { K: null, errors: ['That is not a project code. It starts with KPJ1.'] };
    var o;
    try { o = JSON.parse(b64d(m[1])); } catch (e) { return { K: null, errors: ['That code is damaged.'] }; }
    return check(o);
  }
  // A kind is fair to play when opening and choosing matter: over a set of rolls the master does better than
  // leaving everything alone, and the cases ask for more than one way of working.
  function check(o) {
    var r = clean(o);
    if (!r.K) return r;
    var K = r.K, better = 0, used = {};
    for (var t = 0; t < 12; t++) {
      var P = roll(K, t * 7919 + 1), S = solve(K, P), none = result(K, P, [], 0).net;
      if (S.master.net > none) better++;
      S.master.plan.forEach(function (p) { if (p.way) used[p.way] = 1; });
    }
    var errs = [];
    if (better < 8) errs.push('Fixing things hardly pays: raise the value or lower the part prices.');
    if (Object.keys(used).length < 2) errs.push('One way of working always wins: make the part prices and weights differ more.');
    return errs.length ? { K: null, errors: errs } : { K: K, errors: [] };
  }

  /* ---------- the text a player writes ---------- */
  // Project: title / Shop: / Kind: restoration|renovation / Story: / Machine: name | value | line /
  // System: name | weight | part price, then Feeds:, Look A:, Look B:, Look C: (repeat a Look line for variety).
  var TEMPLATE = [
    'Project: My first restoration',
    'Shop: motorcycles',
    'Kind: restoration',
    'Story: Found under a tarp in a barn. It turns over, just. Make it right before the show.',
    'Machine: 1972 twin, barn find | 9000 | Thirty years in a barn.',
    '',
    'System: Ignition | 3 | 180',
    'Feeds: Spark plug, Coil, Kill switch, Starter',
    'Look A: The points look clean and the leads are supple.',
    'Look B: The points are pitted and one lead is cracked.',
    'Look C: The coil is split and the points are green with rust.',
    '',
    'System: Fuel | 2 | 140',
    'Feeds: Carburetor, Fuel tap, Float bowl, Choke',
    'Look A: The tank smells of fresh fuel and the bowls are clean.',
    'Look B: The fuel smells stale and the bowls have a film in them.',
    'Look C: The tank is full of varnish and the bowls are solid.',
    '',
    'System: Lights | 1 | 90',
    'Feeds: Headlamp, Tail lamp, Indicators, Horn',
    'Look A: The switch gear clicks clean.',
    'Look B: The bulbs are dim and a connector is green.',
    'Look C: The loom has been chewed by mice.'
  ].join('\n');
  // A line cut into its fields at sep. A name that has the separator in it (a code can carry one) is written by
  // toText with a backslash before it, and read back here as the plain character. With max, the last field is the
  // rest of the line as written (a machine's line may have a | in it).
  function cut(v, sep, max) {
    var out = [], cur = '';
    for (var i = 0; i < v.length; i++) {
      if (max && out.length === max - 1) { cur = v.slice(i); break; }
      var ch = v.charAt(i), nx = v.charAt(i + 1);
      if (ch === '\\' && (nx === sep || nx === '\\')) { cur += nx; i++; }
      else if (ch === sep) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map(function (x) { return x.trim(); });
  }
  function esc(t, sep) { return String(t).replace(/\\/g, '\\\\').split(sep).join('\\' + sep); }
  function parseText(text, shops) {
    var lines = String(text || '').slice(0, 20000).split(/\r?\n/), o = { machines: [], systems: [] }, cur = null, errs = [];
    lines.forEach(function (raw, n) {
      var m = /^\s*([A-Za-z ]+?)\s*:\s*(.*)$/.exec(raw);
      if (!m) { if (raw.trim()) errs.push('Line ' + (n + 1) + ' has no label before a colon.'); return; }
      var key = m[1].toLowerCase(), v = m[2].trim(), parts;
      if (key === 'project' || key === 'title') o.title = v;
      else if (key === 'shop') o.shop = v.toLowerCase();
      else if (key === 'kind') o.model = /renov/i.test(v) ? 'renovate' : /restor/i.test(v) ? 'restore' : v;
      else if (key === 'story') o.story = v;
      else if (key === 'author' || key === 'by') o.author = v;
      else if (key === 'machine' || key === 'building') { parts = cut(v, '|', 3); o.machines.push({ name: parts[0], value: Number(String(parts[1] || '').replace(/[$,]/g, '')), line: parts[2] || '' }); }
      else if (key === 'system' || key === 'room' || key === 'area') {
        parts = cut(v, '|');
        if (parts.length > 3) errs.push('Line ' + (n + 1) + ': a System line has three parts, name | weight | part price. Take out what comes after.');
        cur = { name: parts[0], weight: Number(parts[1]), part: Number(String(parts[2] || '').replace(/[$,]/g, '')), devices: [], looks: [[], [], []] }; o.systems.push(cur);
      }
      else if (key === 'feeds' || key === 'devices') { if (cur) cur.devices = cut(v, ',').filter(Boolean); else errs.push('Line ' + (n + 1) + ': Feeds comes after a System line.'); }
      else if (/^look [abc]$/.test(key)) { if (cur) cur.looks['abc'.indexOf(key.charAt(5))].push(v); else errs.push('Line ' + (n + 1) + ': a Look comes after a System line.'); }
      else errs.push('Line ' + (n + 1) + ': "' + m[1].slice(0, 20) + '" is not a label this reads.');
    });
    if (shops && o.shop && shops.indexOf(o.shop) < 0) errs.push('Shop ' + o.shop.slice(0, 24) + ' is not a shop here.');
    // What clean() would cut without a word (it reads codes from anyone), the writer is told about instead.
    function fits(t, n, what) { if (String(t || '').replace(/\s+/g, ' ').trim().length > n) errs.push(what + ' is too long: keep it to ' + n + ' characters.'); }
    function count(a, n, what) { if (a.length > n) errs.push(what + ': ' + n + ' at most.'); }
    fits(o.title, LIM.title, 'The title'); fits(o.story, LIM.story, 'The story'); fits(o.author, 40, 'The author’s name');
    count(o.machines, LIM.machines, 'Machines');
    o.machines.forEach(function (m, i) { fits(m.name, LIM.title, 'Machine ' + (i + 1) + ', its name'); fits(m.line, LIM.story, 'Machine ' + (i + 1) + ', its line'); });
    o.systems.slice(0, LIM.systems).forEach(function (s, i) {
      var nm = 'System ' + (i + 1);
      fits(s.name, 24, nm + ', its name');
      count(s.devices, 4, nm + ', the things it feeds');
      s.devices.forEach(function (d) { fits(d, 16, nm + ', “' + String(d).slice(0, 16) + '…”'); });
      s.looks.forEach(function (a, j) { count(a, 4, nm + ', Look ' + 'ABC'.charAt(j) + ' lines'); a.forEach(function (t) { fits(t, LIM.text, nm + ', a Look ' + 'ABC'.charAt(j) + ' line'); }); });
    });
    o.id = 'my-' + (hash(JSON.stringify(o)) % 1e8).toString(36);
    o.systems.forEach(function (s, i) { s.id = 's' + (i + 1); });
    if (errs.length) return { K: null, errors: errs.slice(0, 8) };
    return check(o);
  }
  function toText(K) {
    var L = ['Project: ' + K.title, 'Shop: ' + K.shop, 'Kind: ' + (K.model === 'renovate' ? 'renovation' : 'restoration'), 'Story: ' + K.story];
    if (K.author) L.push('By: ' + K.author);
    K.machines.forEach(function (m) { L.push('Machine: ' + esc(m.name, '|') + ' | ' + m.value + (m.line ? ' | ' + m.line : '')); });
    K.systems.forEach(function (s) {
      L.push('', 'System: ' + esc(s.name, '|') + ' | ' + s.weight + ' | ' + s.part, 'Feeds: ' + s.devices.map(function (d) { return esc(d, ','); }).join(', '));
      s.looks.forEach(function (a, j) { a.forEach(function (t) { L.push('Look ' + 'ABC'.charAt(j) + ': ' + t); }); });
    });
    return L.join('\n');
  }

  var api = { add: add, kinds: kinds, find: find, clean: clean, check: check, roll: roll, solve: solve, result: result, stars: stars, share: share, cost: cost, worth: worth,
    benchStep: benchStep, pairOf: pairOf, toCode: toCode, fromCode: fromCode, parseText: parseText, toText: toText, TEMPLATE: TEMPLATE,
    MODELS: MODELS, WAYS: WAYS, COND: COND, BROKEN: BROKEN, Q: Q, LIM: LIM, UNIT: UNIT, hash: hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputProject = api;
})(typeof window !== 'undefined' ? window : this);
