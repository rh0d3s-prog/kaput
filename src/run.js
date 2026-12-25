/* Kaput full jobs: the engine for grades 4 and 5 (docs/design-full-jobs.md). Pure logic, no DOM.
   Runs in the browser (window.KaputRun) and in Node (module.exports).

   A FULL JOB is the whole job on the clock. Time moves in ticks (0 .. ticks). Authored as:
     { id, shop, grade, title, story, scene?, how?: [heading, body],
       goal:  { name: 'Taste', max: 10 }            judged on a score out of max (the goal first, money second)
           or { name: 'Fees', money: true, fail }  judged on money alone: losses are dollars, fail is the cost of
                                                    not finishing
       time:  { step: 5, unit: 'min', start: 1080 } a clock (start in minutes after midnight), or { unit: 'day' } /
                                                    { unit: 'week' } counted from 1
       ticks: the horizon: the clock stops there and anything unfinished is not done
       words?: { card: 'Recipe card', stock: 'Pantry', checks: 'Checks' }
       lanes: [{ id, name }]                         what can work at once: a burner, the oven, your hands
       stock: [{ id, name, cost, fresh, line? }]     what the job is made from: cost is already spent; fresh is the
                                                    price of a new one known to be good
       steps: [{ id, name, on: [lane ids], dur, after?: [step ids], uses?: [stock ids], opt?: true, line? }]
                                                    a step holds every lane in on for dur ticks; it may start once
                                                    every step in after is done and its lanes are free. A step with
                                                    on: [] just takes time (resting, proving). opt: not needed to
                                                    finish (a safety step a rule asks for)
       rules: [{ k: 'gap', a, b, max, loss, why }    b starts at most max ticks after a ends
               { k: 'together', a, b, max, loss, why }  a and b end at most max ticks apart
               { k: 'by', a, t, loss, why }           a ends by tick t
               { k: 'first', a, b, loss, why }]       b does not start before a has ended (a is often opt)
       faults: [{ id, name, k: 'bad', stock, loss, why }   that stock is bad: any step using it while it has not been
                                                    replaced costs loss (once)
                { id, name, k: 'slow', lane, add, why }]   steps on that lane take add ticks longer
       cases?: [[fault ids], ...]                    what may be true; default: nothing, or any one fault
       checks: [{ id, name, on?: [lane ids], dur, cost, reads: { '': normal text, <fault id>: text }, line? }] }
                                                    a check gives the reading of the first fault in the true case
                                                    that it reads, else the normal text. Readings are text, so two
                                                    faults that read the same cannot be told apart by that check.
   PLAY. newGame(C, h) for case h. Actions: { k: 'start', s }, { k: 'check', c }, { k: 'fresh', s: stock },
     { k: 'wait' } (one tick). act(G, a) applies one and returns { ok, why?, seen?: [texts] }. A job ends when every
     needed step is done, or at the horizon. G.H is the set of cases consistent with everything seen (a bit mask):
     the player's knowledge.
   SCORE. For a case: quality = max(0, max - losses) (money jobs: minus the losses in dollars), and the value is
     quality * W - money (W = 100000, more than any job can cost, so money never buys back a point; money jobs W = 1). A result is scored on SURE: the worst case in G.H at the end,
     on the same timeline. A player who got away with skipping a check is scored as if the problem had been there.
   PAR. Exact minimax: the best value a player can guarantee over every case, searched over every action and every
     reading, memoised, with a node budget. Instant actions at one tick are taken in one canonical order (zero-time
     checks, then replacements, then starts), which loses nothing: a reading is worth having before you commit.
   VALIDATE. validate(spec, budget) -> { ok, errors, C, par, parQ, parMoney, blind, asap, nodes }. Refuses a job no
     plan finishes, a job a blind plan (no checks, no replacements) can do as well as par, and a job where timing does
     not matter (starting every step as soon as it can matches the best plan even when the problem is known).
   MASTER CLASS (grade 6, docs/design-master-class.md). Opt-in fields; a job without them plays exactly as before:
     conds: [{ id, name }]                          up to 3 conditions (hot, pressed, on the road), all off at start
     steps[].cost                                   money paid when the step starts (a part, an hour of labour)
     steps[].sets / steps[].clears: [cond ids]      conditions turned on or off when the step ends
     faults: [{ id, name, k: 'cause', fix: [step ids], loss, why, when?: [cond ids], tries?: 1..3 }]
                                                    the cause of the trouble: unless one of its fix steps is done by
                                                    the end, it comes back (loss). It shows in a check only while
                                                    every condition in when is on, and only from try n on, where n
                                                    (1 .. tries, counted over every check that would show it) is part of the hidden case: compile splits each case
                                                    holding it into one case per n. A watch shows it on any try.
     checks[].again: 1..3                           how many times the check may be run (it needs dur 1 or more)
     checks[].adds: [cond ids]                      conditions on only while this check runs (pressing the dash)
     checks[].watch: true                           a logger or long watch: catches a cause whatever its try
     A cause's reading is checks[].reads[fault id] while it shows; once a fix step for it is done it reads normal.
     G.cond is the mask of conditions on; G.nk[c] the tries of check c; G.tl[c] the condition masks of those tries;
     G.reads the list of every reading { t, c, r, m }. Grade may be 6. */
(function (root) {
  'use strict';
  var LIM = { lanes: 4, steps: 10, checks: 5, stock: 6, faults: 5, cases: 9, ticks: 18, dur: 8, max: 20, rules: 8, conds: 3, tries: 3, split: 16 };
  var W = 100000;
  var BUDGET = 400000;
  var RULES = ['gap', 'together', 'by', 'first'];
  var UNITS = ['min', 'hour', 'day', 'week'];

  function str(x, n) { return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : ''; }
  function idOk(x) { return typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,30}$/.test(x); }
  function int(x, lo, hi) { x = Number(x); return x === Math.floor(x) && x >= lo && x <= hi ? x : null; }
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }

  /* ---------- compile: authored spec -> C ---------- */
  function compile(spec) {
    var err = [], C = null;
    function e(m) { if (err.length < 30) err.push(m); }
    if (!spec || typeof spec !== 'object') return { C: null, errors: ['not a full job'] };
    var s = spec;
    C = { id: idOk(s.id) ? s.id : '', shop: str(s.shop, 24), grade: int(s.grade, 1, 6) || 4, title: str(s.title, 48), story: str(s.story, 240),
      scene: str(s.scene, 900), how: Array.isArray(s.how) ? [str(s.how[0], 60), str(s.how[1], 700)] : null,
      lanes: [], stock: [], steps: [], rules: [], faults: [], cases: [], checks: [], words: {} };
    if (!C.id) e('id must be lower-case letters, digits and dashes');
    if (!C.title) e('a title is needed');
    if (!C.story) e('a story is needed');
    var g = s.goal || {};
    C.goal = { name: str(g.name, 20) || 'Score', money: !!g.money, max: g.money ? 0 : int(g.max, 1, LIM.max), fail: int(g.fail === undefined ? 0 : g.fail, 0, 9999) };
    if (!C.goal.money && !C.goal.max) e('goal.max must be 1 to ' + LIM.max);
    if (C.goal.money && !C.goal.fail) e('a money job needs goal.fail, the cost of not finishing');
    C.W = C.goal.money ? 1 : W;
    var tm = s.time || {};
    C.time = { unit: UNITS.indexOf(tm.unit) >= 0 ? tm.unit : 'min', step: int(tm.step === undefined ? 1 : tm.step, 1, 240) || 1, start: int(tm.start === undefined ? -1 : tm.start, -1, 1439) };
    if (C.time.start === null) C.time.start = -1;
    C.ticks = int(s.ticks, 2, LIM.ticks);
    if (!C.ticks) e('ticks must be 2 to ' + LIM.ticks);
    var wd = s.words || {};
    C.words = { card: str(wd.card, 24) || 'Job card', stock: str(wd.stock, 24) || 'Stock', checks: str(wd.checks, 24) || 'Checks' };

    function list(name, max) { var a = s[name]; if (!Array.isArray(a)) { e(name + ' must be a list'); return []; } if (a.length > max) e('at most ' + max + ' ' + name); return a.slice(0, max); }
    var ix = { lane: {}, stock: {}, step: {}, fault: {}, check: {}, cond: {} };
    function reg(kind, id, i) { if (!idOk(id)) { e(kind + ' ' + (i + 1) + ': bad id'); return; } if (own(ix[kind], id)) e(kind + ' id ' + id + ' used twice'); ix[kind][id] = i; }
    // master class: conditions (opt-in)
    C.conds = [];
    if (s.conds !== undefined) list('conds', LIM.conds).forEach(function (k, i) { reg('cond', k && k.id, i); C.conds.push({ id: String(k && k.id), name: str(k && k.name, 24) || String(k && k.id) }); });
    function condMask(a, who) { var m = 0; (Array.isArray(a) ? a : []).forEach(function (x) { if (!own(ix.cond, x)) e(who + ': no condition ' + x); else m |= 1 << ix.cond[x]; }); return m; }
    list('lanes', LIM.lanes).forEach(function (l, i) { reg('lane', l && l.id, i); C.lanes.push({ id: String(l && l.id), name: str(l && l.name, 24) || ('Lane ' + (i + 1)) }); });
    if (!C.lanes.length) e('at least one lane');
    list('stock', LIM.stock).forEach(function (k, i) {
      k = k || {}; reg('stock', k.id, i);
      var o = { id: String(k.id), name: str(k.name, 28), cost: int(k.cost === undefined ? 0 : k.cost, 0, 999), fresh: int(k.fresh, 0, 999), line: str(k.line, 200) };
      if (!o.name) e('stock ' + k.id + ': a name is needed');
      if (o.cost === null) e('stock ' + k.id + ': cost 0 to 999');
      if (o.fresh === null) e('stock ' + k.id + ': fresh (the price of a new one) 0 to 999');
      C.stock.push(o);
    });
    var rawSteps = list('steps', LIM.steps);
    rawSteps.forEach(function (st, i) { reg('step', st && st.id, i); });
    rawSteps.forEach(function (st, i) {
      st = st || {};
      var o = { id: String(st.id), name: str(st.name, 28), line: str(st.line, 200), dur: int(st.dur, 1, LIM.dur), opt: !!st.opt, on: [], after: [], uses: [],
        cost: int(st.cost === undefined ? 0 : st.cost, 0, 9999), sets: condMask(st.sets, 'step ' + st.id), clears: condMask(st.clears, 'step ' + st.id) };
      if (o.cost === null) e('step ' + st.id + ': cost 0 to 9999');
      if (o.sets & o.clears) e('step ' + st.id + ': sets and clears the same condition');
      if (!o.name) e('step ' + st.id + ': a name is needed');
      if (o.dur === null) e('step ' + st.id + ': dur 1 to ' + LIM.dur);
      (Array.isArray(st.on) ? st.on : []).forEach(function (l) { if (!own(ix.lane, l)) e('step ' + st.id + ': no lane ' + l); else if (o.on.indexOf(ix.lane[l]) < 0) o.on.push(ix.lane[l]); });
      (Array.isArray(st.after) ? st.after : []).forEach(function (a) { if (!own(ix.step, a)) e('step ' + st.id + ': after names no step ' + a); else o.after.push(ix.step[a]); });
      (Array.isArray(st.uses) ? st.uses : []).forEach(function (k) { if (!own(ix.stock, k)) e('step ' + st.id + ': uses no stock ' + k); else if (o.uses.indexOf(ix.stock[k]) < 0) o.uses.push(ix.stock[k]); });
      C.steps.push(o);
    });
    if (!C.steps.length) e('at least one step');
    if (!C.steps.some(function (x) { return !x.opt; })) e('at least one step that is not optional');
    // after must not loop
    var state = C.steps.map(function () { return 0; });
    function dfs(i) { if (state[i] === 1) return true; if (state[i] === 2) return false; state[i] = 1; var bad = C.steps[i].after.some(dfs); state[i] = 2; return bad; }
    for (var si = 0; si < C.steps.length; si++) if (dfs(si)) { e('steps wait for each other in a loop'); break; }
    list('faults', LIM.faults).forEach(function (f, i) {
      f = f || {}; reg('fault', f.id, i);
      var o = { id: String(f.id), name: str(f.name, 40), k: f.k === 'slow' ? 'slow' : f.k === 'bad' ? 'bad' : f.k === 'cause' ? 'cause' : '', why: str(f.why, 300), loss: 0, add: 0, stock: -1, lane: -1,
        fix: [], when: 0, tries: 1 };
      if (!o.k) e('fault ' + f.id + ': k is bad, slow or cause');
      if (o.k === 'cause') {
        o.loss = int(f.loss, 1, 9999); if (o.loss === null) e('fault ' + f.id + ': loss 1 or more');
        (Array.isArray(f.fix) ? f.fix : []).forEach(function (x) { if (!own(ix.step, x)) e('fault ' + f.id + ': fix names no step ' + x); else o.fix.push(ix.step[x]); });
        if (!o.fix.length) e('fault ' + f.id + ': fix, the steps that repair it');
        o.when = condMask(f.when, 'fault ' + f.id);
        o.tries = int(f.tries === undefined ? 1 : f.tries, 1, LIM.tries); if (o.tries === null) e('fault ' + f.id + ': tries 1 to ' + LIM.tries);
      } else if (f.when !== undefined || f.tries !== undefined || f.fix !== undefined) e('fault ' + f.id + ': when, tries and fix are for a cause');
      if (!o.name) e('fault ' + f.id + ': a name is needed');
      if (o.k === 'bad') {
        if (!own(ix.stock, f.stock)) e('fault ' + f.id + ': no stock ' + f.stock); else o.stock = ix.stock[f.stock];
        o.loss = int(f.loss, 1, 9999); if (o.loss === null) e('fault ' + f.id + ': loss 1 or more');
      }
      if (o.k === 'slow') {
        if (!own(ix.lane, f.lane)) e('fault ' + f.id + ': no lane ' + f.lane); else o.lane = ix.lane[f.lane];
        o.add = int(f.add, 1, 6); if (o.add === null) e('fault ' + f.id + ': add 1 to 6');
      }
      C.faults.push(o);
    });
    if (!C.faults.length) e('at least one fault');
    var cs = s.cases;
    if (cs === undefined) { C.cases.push([]); C.faults.forEach(function (f, i) { C.cases.push([i]); }); }
    else if (!Array.isArray(cs) || !cs.length) e('cases must be a list of lists of fault ids');
    else cs.slice(0, LIM.cases).forEach(function (c, i) {
      var o = [];
      (Array.isArray(c) ? c : []).forEach(function (f) { if (!own(ix.fault, f)) e('case ' + (i + 1) + ': no fault ' + f); else if (o.indexOf(ix.fault[f]) < 0) o.push(ix.fault[f]); });
      o.sort(function (a, b) { return a - b; });
      if (C.cases.some(function (x) { return x.join() === o.join(); })) e('case ' + (i + 1) + ' is listed twice');
      C.cases.push(o);
    });
    if (Array.isArray(cs) && cs.length > LIM.cases) e('at most ' + LIM.cases + ' cases');
    if (C.cases.length < 2) e('at least two cases, or nothing would be hidden');
    C.faults.forEach(function (f, i) { if (!C.cases.some(function (c) { return c.indexOf(i) >= 0; })) e('fault ' + f.id + ' is in no case'); });
    list('rules', LIM.rules).forEach(function (r, i) {
      r = r || {};
      var o = { k: RULES.indexOf(r.k) >= 0 ? r.k : '', a: own(ix.step, r.a) ? ix.step[r.a] : -1, b: own(ix.step, r.b) ? ix.step[r.b] : -1, max: int(r.max === undefined ? 0 : r.max, 0, 9),
        t: int(r.t === undefined ? 0 : r.t, 0, LIM.ticks), loss: int(r.loss, 1, 9999), why: str(r.why, 300) };
      if (!o.k) e('rule ' + (i + 1) + ': k is gap, together, by or first');
      if (o.a < 0) e('rule ' + (i + 1) + ': no step ' + r.a);
      if (o.k !== 'by' && o.b < 0) e('rule ' + (i + 1) + ': no step ' + r.b);
      if (o.loss === null) e('rule ' + (i + 1) + ': loss 1 or more');
      if (o.max === null) e('rule ' + (i + 1) + ': max 0 to 9');
      if (o.k === 'by' && !(o.t > 0)) e('rule ' + (i + 1) + ': t, the tick it must be done by');
      if (!o.why) e('rule ' + (i + 1) + ': why, in words');
      C.rules.push(o);
    });
    list('checks', LIM.checks).forEach(function (c, i) {
      c = c || {}; reg('check', c.id, i);
      var o = { id: String(c.id), name: str(c.name, 32), line: str(c.line, 200), dur: int(c.dur === undefined ? 0 : c.dur, 0, c.watch ? LIM.dur : 4), cost: int(c.cost === undefined ? 0 : c.cost, 0, 999), on: [], reads: {}, normal: '',
        again: int(c.again === undefined ? 1 : c.again, 1, LIM.tries), adds: condMask(c.adds, 'check ' + c.id), watch: !!c.watch };
      if (!o.name) e('check ' + c.id + ': a name is needed');
      if (o.dur === null) e('check ' + c.id + ': dur 0 to ' + (c.watch ? LIM.dur : 4));
      if (o.again === null) e('check ' + c.id + ': again 1 to ' + LIM.tries);
      else if (o.again > 1 && !(o.dur > 0)) e('check ' + c.id + ': a check run again needs dur 1 or more');
      if (o.cost === null) e('check ' + c.id + ': cost 0 to 999');
      var on = Array.isArray(c.on) ? c.on : o.dur > 0 && own(ix.lane, 'you') ? ['you'] : [];
      on.forEach(function (l) { if (!own(ix.lane, l)) e('check ' + c.id + ': no lane ' + l); else if (o.on.indexOf(ix.lane[l]) < 0) o.on.push(ix.lane[l]); });
      var rd = c.reads || {};
      o.normal = str(rd[''], 160);
      if (!o.normal) e('check ' + c.id + ': reads[""] is the normal reading');
      Object.keys(rd).forEach(function (k) { if (k === '') return; if (!own(ix.fault, k)) e('check ' + c.id + ': reads names no fault ' + k); else o.reads[ix.fault[k]] = str(rd[k], 160); });
      if (!Object.keys(o.reads).length) e('check ' + c.id + ' reads no fault');
      C.checks.push(o);
    });
    // a step that uses stock nobody can go bad is fine; stock nobody uses is not
    C.stock.forEach(function (k, i) { if (!C.steps.some(function (st) { return st.uses.indexOf(i) >= 0; })) e('stock ' + k.id + ' is used by no step'); });
    C.rules.forEach(function (r, i) { if (r.k === 'by' && r.t > C.ticks) e('rule ' + (i + 1) + ': t is past the horizon'); });
    if (err.length) return { C: null, errors: err };
    // master class: split each case by the try its causes first show on
    C.mc = C.conds.length > 0 || C.faults.some(function (f) { return f.k === 'cause'; }) || C.checks.some(function (k) { return k.again > 1 || k.watch; });
    C.vari = C.cases.map(function () { return null; });
    if (C.mc) {
      var cs2 = [], vr = [];
      C.cases.forEach(function (c) {
        var combos = [C.faults.map(function () { return 0; })];
        c.forEach(function (f) {
          var F = C.faults[f]; if (F.k !== 'cause') return;
          var next = [];
          combos.forEach(function (v) { for (var n = 1; n <= F.tries; n++) { var w = v.slice(); w[f] = n; next.push(w); } });
          combos = next;
        });
        combos.forEach(function (v) { cs2.push(c.slice()); vr.push(v); });
      });
      if (cs2.length > LIM.split) return { C: null, errors: ['at most ' + LIM.split + ' cases once each cause is split by the try it shows on (this job has ' + cs2.length + ')'] };
      C.cases = cs2; C.vari = vr;
    }
    // per case: extra ticks on each lane, bad stock mask
    C.slow = C.cases.map(function (c) { var a = C.lanes.map(function () { return 0; }); c.forEach(function (f) { if (C.faults[f].k === 'slow') a[C.faults[f].lane] += C.faults[f].add; }); return a; });
    C.bad = C.cases.map(function (c) { var m = 0; c.forEach(function (f) { if (C.faults[f].k === 'bad') m |= 1 << C.faults[f].stock; }); return m; });
    C.need = C.steps.map(function (st) { return !st.opt; });
    C.all = (1 << C.cases.length) - 1;
    C.base = C.stock.reduce(function (a, k) { return a + k.cost; }, 0);
    return { C: C, errors: [] };
  }

  /* ---------- the game ---------- */
  function newGame(C, h) {
    var n = C.steps.length, m = C.checks.length;
    return { C: C, h: h === undefined ? -1 : h, t: 0, st: fill(n, -1), en: fill(n, -1), ck: fill(m, -1), cd: fill(m, 0), seen: fill(m, ''), rep: 0, dirty: 0, money: 0,
      H: C.all, ptr: 0, over: false, log: [], hints: 0, cond: 0, nk: fill(m, 0), tl: C.checks.map(function () { return []; }), ckm: fill(m, 0), reads: [] };
  }
  function fill(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
  function clone(G) {
    return { C: G.C, h: G.h, t: G.t, st: G.st.slice(), en: G.en.slice(), ck: G.ck.slice(), cd: G.cd.slice(), seen: G.seen.slice(), rep: G.rep, dirty: G.dirty, money: G.money,
      H: G.H, ptr: G.ptr, over: G.over, log: G.log.slice(), hints: G.hints, cond: G.cond, nk: G.nk.slice(), tl: G.tl.map(function (a) { return a.slice(); }), ckm: G.ckm.slice(), reads: G.reads.slice() };
  }
  function running(G, i) { return G.st[i] >= 0 && G.en[i] < 0; }
  function checking(G, c) { return G.ck[c] >= 0 && !G.cd[c]; }
  function laneBusy(G, l) {
    var C = G.C, i;
    for (i = 0; i < C.steps.length; i++) if (running(G, i) && C.steps[i].on.indexOf(l) >= 0) return true;
    for (i = 0; i < C.checks.length; i++) if (checking(G, i) && C.checks[i].on.indexOf(l) >= 0) return true;
    return false;
  }
  function lanesFree(G, on) { for (var i = 0; i < on.length; i++) if (laneBusy(G, on[i])) return false; return true; }
  function stepReady(G, i) {
    var st = G.C.steps[i];
    if (G.over || G.st[i] >= 0) return false;
    for (var j = 0; j < st.after.length; j++) if (G.en[st.after[j]] < 0) return false;
    return lanesFree(G, st.on);
  }
  function checkReady(G, c) { return !G.over && G.ck[c] < 0 && G.nk[c] < G.C.checks[c].again && lanesFree(G, G.C.checks[c].on); }
  function realDur(C, i, h) { var st = C.steps[i], d = st.dur; st.on.forEach(function (l) { d += C.slow[h][l]; }); return d; }
  // The reading of check c in case h. Master class: G gives the conditions (mask m, else G.cond plus the check's
  // adds), the earlier tries and the fixes done; a cause shows only under its conditions, from its try on, unfixed.
  function reading(C, c, h, G, m) {
    var ck = C.checks[c], cs = C.cases[h];
    for (var i = 0; i < cs.length; i++) {
      var f = cs[i];
      if (!own(ck.reads, f)) continue;
      if (C.faults[f].k === 'cause' && G && !shows(C, c, h, f, G, m)) continue;
      return ck.reads[f];
    }
    return ck.normal;
  }
  function fixed(G, f) { var fx = G.C.faults[f].fix; for (var i = 0; i < fx.length; i++) if (G.en[fx[i]] >= 0) return true; return false; }
  function shows(C, c, h, f, G, m) {
    var F = C.faults[f], ck = C.checks[c];
    if (m === undefined) m = G.cond | ck.adds;
    if (fixed(G, f) || (m & F.when) !== F.when) return false;
    if (ck.watch) return true;
    // this try, plus every earlier try under the condition by a check that would show this cause
    var n = 1;
    for (var k = 0; k < C.checks.length; k++) if (own(C.checks[k].reads, f) && !C.checks[k].watch) G.tl[k].forEach(function (x) { if ((x & F.when) === F.when) n++; });
    return n >= C.vari[h][f];
  }
  function finished(G) {
    var C = G.C;
    for (var i = 0; i < C.steps.length; i++) if (C.need[i] && G.en[i] < 0) return false;
    return true;
  }
  function anyRunning(G) {
    for (var i = 0; i < G.st.length; i++) if (running(G, i)) return true;
    for (var c = 0; c < G.ck.length; c++) if (checking(G, c)) return true;
    return false;
  }
  function cases(G) { var out = []; for (var h = 0; h < G.C.cases.length; h++) if ((G.H >> h) & 1) out.push(h); return out; }

  // The legal actions now, in canonical order: zero-time checks, replacements, starts, timed checks, wait.
  // useful: drop actions that cannot change anything for the cases still open (for the search and hints).
  function actions(G, useful) {
    var C = G.C, out = [], hs = useful ? cases(G) : null;
    if (G.over) return out;
    C.checks.forEach(function (ck, c) {
      if (ck.dur !== 0 || !checkReady(G, c)) return;
      if (useful && !splits(C, c, hs, G)) return;
      out.push({ k: 'check', c: c });
    });
    C.stock.forEach(function (k, s) {
      if ((G.rep >> s) & 1) return;
      if (useful) {
        var later = C.steps.some(function (st, i) { return G.st[i] < 0 && st.uses.indexOf(s) >= 0; });
        var maybe = hs.some(function (h) { return (C.bad[h] >> s) & 1; });
        if (!later || !maybe) return;
      }
      out.push({ k: 'fresh', s: s });
    });
    C.steps.forEach(function (st, i) { if (stepReady(G, i)) out.push({ k: 'start', s: i }); });
    C.checks.forEach(function (ck, c) {
      if (ck.dur === 0 || !checkReady(G, c)) return;
      if (useful && !splits(C, c, hs, G)) return;
      out.push({ k: 'check', c: c });
    });
    if (G.t < C.ticks) out.push({ k: 'wait' });
    return mark(C, out);
  }
  function splits(C, c, hs, G) { var t = null, g = C.mc ? G : undefined; for (var i = 0; i < hs.length; i++) { var r = reading(C, c, hs[i], g); if (t === null) t = r; else if (r !== t) return true; } return false; }
  function order(a) { return a.k === 'wait' ? 1e6 : a.k === 'check' ? (a.zero ? 0 : 3000) + a.c : a.k === 'fresh' ? 1000 + a.s : 2000 + a.s; }
  function mark(C, list) { list.forEach(function (a) { a.zero = a.k === 'check' && C.checks[a.c].dur === 0; }); return list; }

  // Apply one action for every case in G.H and keep the cases that see what case h sees. Returns { ok, seen, done }.
  function act(G, a, hTrue) {
    var C = G.C, h = hTrue === undefined ? G.h : hTrue;
    if (G.over) return { ok: false, why: 'The job is over.' };
    if (!a || typeof a !== 'object') return { ok: false, why: 'No such action.' };
    var seen = [];
    if (a.k === 'start') {
      var i = int(a.s, 0, C.steps.length - 1);
      if (i === null || !stepReady(G, i)) return { ok: false, why: i === null ? 'No such step.' : whyNot(G, i) };
      G.st[i] = G.t; G.money += C.steps[i].cost;
      C.steps[i].uses.forEach(function (s) { if (!((G.rep >> s) & 1)) G.dirty |= 1 << s; });
      G.log.push({ t: G.t, k: 'start', s: i });
    } else if (a.k === 'fresh') {
      var s = int(a.s, 0, C.stock.length - 1);
      if (s === null || ((G.rep >> s) & 1)) return { ok: false, why: 'Already new.' };
      G.rep |= 1 << s; G.money += C.stock[s].fresh;
      G.log.push({ t: G.t, k: 'fresh', s: s });
    } else if (a.k === 'check') {
      var c = int(a.c, 0, C.checks.length - 1);
      if (c === null || !checkReady(G, c)) return { ok: false, why: c === null ? 'No such check.' : G.ck[c] >= 0 ? 'Already done.' : 'Busy: ' + busyNames(G, C.checks[c].on) + '.' };
      G.ck[c] = G.t; G.ckm[c] = G.cond | C.checks[c].adds; G.money += C.checks[c].cost;
      G.log.push({ t: G.t, k: 'check', c: c });
      if (C.checks[c].dur === 0) seen.push(endCheck(G, c, h));
    } else if (a.k === 'wait') {
      if (G.t >= C.ticks) return { ok: false, why: 'Out of time.' };
      // what finishes this tick, for the true case; cases that would differ are ruled out
      var t1 = G.t + 1, doneNow = [], hs = cases(G);
      C.steps.forEach(function (st, i) { if (running(G, i) && t1 - G.st[i] >= realDur(C, i, h)) doneNow.push(i); });
      var keep = 0;
      hs.forEach(function (x) {
        var same = true;
        C.steps.forEach(function (st, i) { if (!running(G, i)) return; var d = t1 - G.st[i] >= realDur(C, i, x); if (d !== (doneNow.indexOf(i) >= 0)) same = false; });
        if (same) keep |= 1 << x;
      });
      G.H &= keep;
      G.t = t1;
      doneNow.forEach(function (i) { G.en[i] = t1; G.cond = (G.cond | C.steps[i].sets) & ~C.steps[i].clears; });
      C.checks.forEach(function (ck, c) { if (checking(G, c) && t1 - G.ck[c] >= ck.dur) seen.push(endCheck(G, c, h)); });
      G.log.push({ t: G.t - 1, k: 'wait' });
    } else return { ok: false, why: 'No such action.' };
    if (finished(G) || G.t >= C.ticks && !instantLeft(G)) G.over = true;
    return { ok: true, seen: seen, done: G.over };
  }
  function instantLeft(G) { return false; }
  function endCheck(G, c, h) {
    var C = G.C, g = C.mc ? G : undefined, m = G.ckm[c], r = reading(C, c, h, g, m), keep = 0;
    cases(G).forEach(function (x) { if (reading(C, c, x, g, m) === r) keep |= 1 << x; });
    G.H &= keep; G.cd[c] = 1; G.seen[c] = r;
    if (C.mc) {
      G.reads.push({ t: G.t, c: c, r: r, m: m });
      G.tl[c].push(m); G.nk[c]++;
      if (G.nk[c] < C.checks[c].again) { G.ck[c] = -1; G.cd[c] = 0; }
    } else G.nk[c] = 1;
    return r;
  }
  function busyNames(G, on) { return on.filter(function (l) { return laneBusy(G, l); }).map(function (l) { return G.C.lanes[l].name; }).join(', '); }
  function whyNot(G, i) {
    var C = G.C, st = C.steps[i];
    if (G.st[i] >= 0) return G.en[i] >= 0 ? 'Done already.' : 'Under way.';
    var wait = st.after.filter(function (j) { return G.en[j] < 0; }).map(function (j) { return '“' + C.steps[j].name + '”'; });
    if (wait.length) return 'First: ' + wait.join(' and ') + '.';
    return 'Busy: ' + busyNames(G, st.on) + '.';
  }

  /* ---------- scoring ---------- */
  // The losses on this timeline if the truth were case h: [{ why, loss, k: 'rule'|'fault'|'unfinished', i }].
  function losses(G, h) {
    var C = G.C, out = [];
    if (!finished(G)) out.push({ k: 'unfinished', why: 'The job was not finished in time.', loss: C.goal.money ? C.goal.fail : C.goal.max });
    C.rules.forEach(function (r, i) {
      var bad = false, a = r.a, b = r.b;
      if (r.k === 'gap') bad = G.st[b] >= 0 && G.en[a] >= 0 && G.st[b] - G.en[a] > r.max;
      else if (r.k === 'together') bad = G.en[a] >= 0 && G.en[b] >= 0 && Math.abs(G.en[a] - G.en[b]) > r.max;
      else if (r.k === 'by') bad = !(G.en[a] >= 0 && G.en[a] <= r.t);
      else if (r.k === 'first') bad = G.st[b] >= 0 && !(G.en[a] >= 0 && G.en[a] <= G.st[b]);
      if (bad) out.push({ k: 'rule', i: i, why: r.why, loss: r.loss });
    });
    C.cases[h].forEach(function (f) {
      var F = C.faults[f];
      if (F.k === 'bad' && ((G.dirty >> F.stock) & 1)) out.push({ k: 'fault', i: f, why: F.why, loss: F.loss });
      if (F.k === 'cause' && !fixed(G, f)) out.push({ k: 'back', i: f, why: F.why, loss: F.loss });
    });
    return out;
  }
  function quality(G, h) {
    var C = G.C, l = losses(G, h).reduce(function (a, x) { return a + x.loss; }, 0);
    return C.goal.money ? -l : Math.max(0, C.goal.max - l);
  }
  function value(G, h) { return quality(G, h) * G.C.W - G.money; }
  // The result of a finished game: the true case, and the sure one (worst case consistent with what was seen).
  function result(G) {
    var C = G.C, hs = cases(G), sure = hs[0], sv = Infinity;
    hs.forEach(function (h) { var v = value(G, h); if (v < sv) { sv = v; sure = h; } });
    var h = G.h >= 0 ? G.h : sure;
    return { q: quality(G, h), value: value(G, h), sureQ: quality(G, sure), sure: sv, sureCase: sure, money: G.money, bill: C.base + G.money, losses: losses(G, h), sureLosses: losses(G, sure),
      lucky: value(G, h) > sv, finished: finished(G), t: G.t };
  }
  function split(C, v) {
    if (C.goal.money) return { q: 0, money: -v };
    var q = Math.ceil(v / C.W); return { q: q, money: q * C.W - v };
  }
  // Stars: 3 at par or better; 2 within two points (money jobs: within a quarter, at least $10) of par; 1 finished.
  function stars(C, sure, par, hinted) {
    var s;
    if (sure >= par) s = 3;
    else if (C.goal.money) s = -sure <= -par * 1.25 + 10 ? 2 : 1;
    else { var a = split(C, sure), b = split(C, par); s = a.q >= b.q - 2 && a.q > 0 ? 2 : a.q > 0 ? 1 : 0; }
    if (C.goal.money && -sure >= C.goal.fail) s = 0;
    return hinted ? Math.min(s, 2) : s;
  }

  /* ---------- the search ---------- */
  // A rule whose outcome no later action can change, and whether it is broken.
  // skip: the window has passed, but the late step is optional and may still be left out, and then the rule is never
  // charged (losses). The times no longer matter (the key), but the loss is not yet lost for good (the bound).
  function settled(G, r) {
    var a = r.a, b = r.b, C = G.C;
    if (r.k === 'gap') { if (G.st[b] >= 0) return { done: true, bad: G.en[a] >= 0 && G.st[b] - G.en[a] > r.max }; if (G.en[a] >= 0 && G.t - G.en[a] > r.max) return { done: true, bad: true, skip: !C.need[b] }; return null; }
    if (r.k === 'together') { if (G.en[a] >= 0 && G.en[b] >= 0) return { done: true, bad: Math.abs(G.en[a] - G.en[b]) > r.max }; var e = G.en[a] >= 0 ? G.en[a] : G.en[b]; if (e >= 0 && G.t - e > r.max) return { done: true, bad: true, skip: !C.need[G.en[a] >= 0 ? b : a] }; return null; }
    if (r.k === 'by') { if (G.en[a] >= 0) return { done: true, bad: G.en[a] > r.t }; if (G.t > r.t) return { done: true, bad: true }; return null; }
    if (G.st[b] >= 0) return { done: true, bad: !(G.en[a] >= 0 && G.en[a] <= G.st[b]) };
    if (G.en[a] >= 0) return { done: true, bad: false };
    return null;
  }
  // The memo key: only what the future can depend on. Times are kept relative to now and only for steps an open rule
  // still needs; the losses of settled rules are summed. Absolute time stays (the horizon and by-rules use it).
  function keyOf(G) {
    var C = G.C, lost = 0, need = C.steps.map(function () { return false; });
    C.rules.forEach(function (r) { var s = settled(G, r); if (s) { if (s.bad) lost += r.loss; } else { need[r.a] = true; if (r.b >= 0) need[r.b] = true; } });
    var k = G.t + '|';
    for (var i = 0; i < C.steps.length; i++) k += G.st[i] < 0 ? '-' : G.en[i] < 0 ? 'r' + (G.t - G.st[i]) : need[i] ? 'd' + (G.t - G.en[i]) : 'd', k += ',';
    // A check under way reads under the conditions it was started in (G.ckm), which may no longer be G.cond.
    for (var c = 0; c < C.checks.length; c++) k += G.cd[c] ? 'x' : G.ck[c] >= 0 ? 'r' + (G.t - G.ck[c]) + (C.mc ? 'm' + G.ckm[c] : '') : '-';
    if (C.mc) { k += '|' + G.cond; for (c = 0; c < C.checks.length; c++) k += ',' + G.tl[c].join('.'); }
    return k + '|' + G.rep + '|' + G.dirty + '|' + G.H + '|' + lost;
  }
  function Search(C, budget) { this.C = C; this.memo = new Map(); this.nodes = 0; this.budget = budget || BUDGET; this.over = false; this.top = C.goal.money ? 0 : C.goal.max * C.W; }
  // Best guaranteed future value (quality * W minus money from here on) over the cases in G.H.
  Search.prototype.v = function (G) {
    var C = this.C;
    if (G.over) { var hs = cases(G), m = Infinity, sum = 0; hs.forEach(function (h) { var q = quality(G, h) * C.W; sum += q; if (q < m) m = q; }); return { w: m, m: sum / hs.length }; }
    // The actions still open at this tick (canonical order); the key names the first of them, so states reached by
    // different orders that leave the same choices share one entry.
    var acts = actions(G, true).filter(function (a) { return a.k === 'wait' || order(a) >= G.ptr; });
    var key = keyOf(G) + '|' + (acts.length && acts[0].k !== 'wait' ? order(acts[0]) : 'w');
    if (this.memo.has(key)) return this.memo.get(key);
    if (++this.nodes > this.budget) { this.over = true; return NONE; }
    var best = NONE, self = this, ub = bound(G);
    for (var i = 0; i < acts.length; i++) {
      var a = acts[i];
      var v = this.q(G, a);
      if (better(v, best)) best = v;
      if (this.over || best.w >= ub.w && best.m >= ub.m - 1e-9) break;      // nothing can do better from here
    }
    if (best === NONE && !this.over) {    // nothing legal: stuck at the horizon
      var G2 = clone(G); G2.over = true; best = this.v(G2);
    }
    this.memo.set(key, best);
    return best;
  };
  // The value of action a at G: the worst over what may be seen, of the best after it.
  Search.prototype.q = function (G, a) {
    var C = this.C, hs = cases(G), groups = {}, keys = [], self = this;
    // Starting a step, buying new and starting a timed check look the same in every case: one copy will do.
    var same = a.k === 'start' || a.k === 'fresh' || a.k === 'check' && !a.zero;
    (same ? hs.slice(0, 1) : hs).forEach(function (h) {
      var G2 = clone(G), m0 = G2.money;
      G2.log = [];
      act(G2, a, h);
      if (a.k === 'wait') G2.ptr = 0; else G2.ptr = order(a) + 1;
      var k = keyOf(G2) + '#' + G2.seen.join('|');
      if (!groups[k]) { groups[k] = { G: G2, spent: G2.money - m0 }; keys.push(k); }
    });
    var worst = Infinity, sum = 0;
    keys.forEach(function (k) { var g = groups[k], G2 = g.G; G2.money = 0; var v = self.v(G2), n = cases(G2).length; if (v.w - g.spent < worst) worst = v.w - g.spent; sum += (v.m - g.spent) * n; });
    return { w: worst, m: sum / hs.length };
  };
  var NONE = { w: -Infinity, m: -Infinity };
  // The most any plan can still get from G, spending nothing more: the full score less what is already lost for good
  // (settled rules, bad stock already used), per case open. { w: worst, m: mean }.
  function bound(G) {
    var C = G.C, lost = 0, hs = cases(G), w = Infinity, sum = 0;
    C.rules.forEach(function (r) { var st = settled(G, r); if (st && st.bad && !st.skip) lost += r.loss; });
    hs.forEach(function (h) {
      // In case h, bad stock not used yet must be bought new or eaten: try every choice, keep the best.
      var l = lost, pend = [];
      C.cases[h].forEach(function (f) {
        var F = C.faults[f];
        if (F.k !== 'bad') return;
        if ((G.dirty >> F.stock) & 1) l += F.loss;
        else if (!((G.rep >> F.stock) & 1)) pend.push([C.stock[F.stock].fresh, F.loss]);
      });
      // a cause not fixed yet costs nothing here: one fix step may fix two causes, and the bound must stay above
      var q = -Infinity;
      for (var m = 0; m < (1 << pend.length); m++) {
        var eat = l, pay = 0;
        for (var i = 0; i < pend.length; i++) if ((m >> i) & 1) pay += pend[i][0]; else eat += pend[i][1];
        var v = (C.goal.money ? -eat : Math.max(0, C.goal.max - eat)) * C.W - pay;
        if (v > q) q = v;
      }
      if (q < w) w = q; sum += q;
    });
    return { w: w, m: sum / hs.length };
  }
  // Worst case first; between plans with the same worst case, the better on average over the cases still open.
  function better(a, b) { return a.w > b.w || a.w === b.w && a.m > b.m + 1e-9; }
  function strip(G) { var G2 = clone(G); G2.log = []; G2.money = 0; return G2; }
  // The par of a compiled job: { value, q, money, nodes, exact }.
  function par(C, budget) {
    var S = new Search(C, budget), G = newGame(C), r = S.v(strip(G)), v = r.w, sp = split(C, v);
    return { value: v, mean: r.m, q: sp.q, money: sp.money, nodes: S.nodes, exact: !S.over };
  }
  // The best next action for the player's knowledge now (a hint): { a, value } or null.
  // Between equal plans, the plainer move: a needed step, then new stock, then waiting, then an optional step, then a check.
  function plain(C, list) {
    // Master class: a test before waiting, since standing idle tells nothing.
    function r(a) { return a.k === 'start' ? (C.steps[a.s].opt ? 3 : 0) : a.k === 'fresh' ? 1 : a.k === 'wait' ? (C.mc ? 5 : 2) : 4; }
    return list.map(function (a, i) { return { a: a, i: i }; }).sort(function (x, y) { return r(x.a) - r(y.a) || x.i - y.i; }).map(function (x) { return x.a; });
  }
  function best(G, budget) {
    if (G.over) return null;
    var S = new Search(G.C, budget), G0 = strip(G), out = null;
    G0.ptr = 0;
    plain(G.C, actions(G0, true)).forEach(function (a) {
      a.zero = a.k === 'check' && G.C.checks[a.c].dur === 0;
      var v = S.q(G0, a);
      if (!out || better(v, out.v)) out = { a: { k: a.k, s: a.s, c: a.c }, value: v.w, v: v };
    });
    return S.over ? null : out;
  }
  // The master's timeline for case h: follow the best action, seeing what case h shows. Returns the finished game.
  function master(C, h, budget) {
    var S = new Search(C, budget), G = newGame(C, h), guard = 0;
    while (!G.over && guard++ < 400) {
      var G0 = strip(G), pick = null, pv = NONE;
      plain(C, actions(G0, true)).forEach(function (a) {
        a.zero = a.k === 'check' && C.checks[a.c].dur === 0;
        if (a.k !== 'wait' && order(a) < G.ptr) return;
        G0.ptr = G.ptr;
        var v = S.q(G0, a);
        if (better(v, pv)) { pv = v; pick = a; }
      });
      if (!pick) break;
      act(G, pick);
      G.ptr = pick.k === 'wait' ? 0 : order(pick) + 1;
    }
    return G;
  }

  /* ---------- fairness ---------- */
  // Every step started as soon as it can, in the listed order, with no checks or replacements: its worst case.
  function asap(C, h, freshBad) {
    var G = newGame(C, h), guard = 0;
    if (freshBad) C.stock.forEach(function (k, s) { if ((C.bad[h] >> s) & 1) act(G, { k: 'fresh', s: s }); });
    while (!G.over && guard++ < 400) {
      var started = false;
      for (var i = 0; i < C.steps.length; i++) if (stepReady(G, i)) { act(G, { k: 'start', s: i }); started = true; if (G.over) break; }
      if (G.over) break;
      if (!started || true) { if (G.t >= C.ticks) { G.over = true; break; } act(G, { k: 'wait' }); }
    }
    return G;
  }
  function blindPar(C, budget) {
    var C2 = Object.create(C);
    C2.checks = []; C2.stock = C.stock.map(function (k) { return { id: k.id, name: k.name, cost: k.cost, fresh: 1e9, line: k.line }; });
    // replacements priced out of reach and no checks: a plan that cannot learn or hedge
    var S = new Search(C2, budget), G = newGame(C2), v = S.v(strip(G)).w;
    return { value: v, exact: !S.over, nodes: S.nodes };
  }
  function oracle(C, h, budget) {
    var S = new Search(C, budget), G = newGame(C, h); G.H = 1 << h;
    return { value: S.v(strip(G)).w, exact: !S.over };
  }
  function validate(spec, budget) {
    var cr = compile(spec), C = cr.C;
    if (!C) return { ok: false, errors: cr.errors };
    var errors = [], p = par(C, budget);
    if (!p.exact) errors.push('the search ran out of budget: make the job smaller');
    else {
      var floor = C.goal.money ? -C.goal.fail : 0;
      if (split(C, p.value).q <= (C.goal.money ? floor : 0) && !C.goal.money) errors.push('no plan finishes this job');
      var bl = blindPar(C, budget);
      if (bl.exact && bl.value >= p.value) errors.push('a blind plan does as well as par: the hidden problem never matters');
      var timing = false, perCase = [];
      for (var h = 0; h < C.cases.length; h++) {
        var o = oracle(C, h, budget), A = asap(C, h, true), va = value(A, h);
        perCase.push({ h: h, best: o.value, asap: va });
        if (o.exact && va < o.value) timing = true;
      }
      if (!timing) errors.push('timing never matters: starting every step as soon as it can is always best');
    }
    return { ok: !errors.length, errors: errors, C: C, par: p.value, parQ: p.q, parMoney: p.money, nodes: p.nodes, exact: p.exact, blind: bl ? bl.value : null, cases: perCase };
  }

  /* ---------- words ---------- */
  function clock(C, tick) {
    var u = C.time.unit, n = tick * C.time.step;
    if ((u === 'min' || u === 'hour') && C.time.start >= 0) {
      // A job that runs past midnight says so: 6:00 am and 6:00 am the day after are not the same time.
      var tot = C.time.start + (u === 'hour' ? n * 60 : n), day = Math.floor(tot / 1440), m = tot % 1440, hh = Math.floor(m / 60), mm = m % 60, ap = hh < 12 ? 'am' : 'pm';
      hh = hh % 12; if (hh === 0) hh = 12;
      return hh + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap + (day === 1 ? ' next day' : day > 1 ? ', day ' + (day + 1) : '');
    }
    if (u === 'day') return 'Day ' + (n + 1);
    if (u === 'week') return 'Week ' + (n + 1);
    if (u === 'hour') return n + ' h';
    return n + ' min';
  }
  function span(C, ticks) {
    var u = C.time.unit, n = ticks * C.time.step;
    if (u === 'min') return n + ' min';
    if (u === 'hour') return n + (n === 1 ? ' hour' : ' hours');
    if (u === 'day') return n + (n === 1 ? ' day' : ' days');
    return n + (n === 1 ? ' week' : ' weeks');
  }
  function caseName(C, h) {
    var c = C.cases[h];
    return c.length ? c.map(function (f, i) { var n = C.faults[f].name; return i && /^[A-Z][^A-Z]/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n; }).join(', and ') : 'Nothing was wrong';
  }

  /* ---------- the authored jobs (src/runs/*.js call add) ---------- */
  var JOBS = [];
  function add(spec) {
    var cr = compile(spec);
    if (!cr.C) throw new Error('full job ' + (spec && spec.id) + ': ' + cr.errors.join('; '));
    if (JOBS.some(function (j) { return j.id === cr.C.id; })) throw new Error('full job ' + cr.C.id + ' added twice');
    JOBS.push({ id: cr.C.id, shop: cr.C.shop, grade: cr.C.grade, spec: spec, C: cr.C });
    return cr.C;
  }
  function jobs(shop) { return JOBS.filter(function (j) { return !shop || j.shop === shop; }).sort(function (a, b) { return a.grade - b.grade; }); }
  function find(id) { for (var i = 0; i < JOBS.length; i++) if (JOBS[i].id === id) return JOBS[i]; return null; }

  var api = { add: add, jobs: jobs, find: find, LIM: LIM, W: W, compile: compile, newGame: newGame, clone: clone, actions: actions, act: act, result: result, losses: losses, quality: quality, value: value,
    split: split, stars: stars, par: par, best: best, master: master, validate: validate, asap: asap, reading: reading, realDur: realDur, stepReady: stepReady,
    checkReady: checkReady, laneBusy: laneBusy, running: running, checking: checking, finished: finished, anyRunning: anyRunning, whyNot: whyNot, cases: cases,
    clock: clock, span: span, caseName: caseName, oracle: oracle, blindPar: blindPar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputRun = api;
})(typeof window !== 'undefined' ? window : globalThis);
