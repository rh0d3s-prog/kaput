/* framing: the thinking around a service job (docs/plan-shops.md §1). Four pieces, for flat service jobs
   (src/ext/signal.js) and deep systems (src/ext/tree.js).
   1. "So what was it?" After a fix that solves the job, the customer asks. The player picks the chain of cause and
      effect that fits (frWritten for written jobs, frChains for the rest). On a job, a daily or a random job, the third star waits for a right answer; one try.
   2. Suspects. A drawer on the bench lists the parts that could explain what was seen at the start (on a deep system,
      the parts and units on the board on screen; a unit stands for all inside it). A part is crossed off only by
      naming the reading that cleared it (frClearsSet), checked against the engine's alibis.
   3. Five skills: Observe, Hypothesize, Isolate, Test, Explain. Points from every play (frGains), shown on #skills.
   4. Field manual: a how-it-works card for each written job, opened only after the job is solved (#fieldmanual).
      job.how = { h, b } (plain text, b may hold paragraphs split by a blank line) is the card; without it the card is
      made from the job's story and its fault.
   Saved in save.x.frame = { sk: { o, h, i, t, e }, fm: { jobId: 1 }, ex: { n, r }, xo: { n, r } }: skill points, the
   cards opened, explanations asked and right, cross-offs made and right. */
var FR_SKILLS = [
  { id: 'o', name: 'Observe', means: 'Notice before you touch. Read the devices, the gauges and the quick look before you spend a test.',
    earn: 'A point when you solve a job and every test you made told you something new. Two when what you could see for free was already proof.' },
  { id: 'h', name: 'Hypothesize', means: 'Say what you think and why, before you look.',
    earn: 'A point for each reading you call right with Call your shot, up to four a job.' },
  { id: 'i', name: 'Isolate', means: 'Split the system in half, and rule things out with evidence.',
    earn: 'A point for each sharp test, up to three a job, and one for each suspect you cross off with the reading that cleared it, up to three.' },
  { id: 't', name: 'Test', means: 'Choose the cheapest test that decides between causes, and fix only when you have proof.',
    earn: 'Two points for a job proven at or under par. One for a job proven over par.' },
  { id: 'e', name: 'Explain', means: 'Say how the fault caused the trouble: what failed, what that did, and why it looked the way it did.',
    earn: 'Two points when you answer the customer right.' }
];
var FR_LEVELS = [[0, 'New'], [5, 'Learning'], [15, 'Steady'], [35, 'Sharp'], [70, 'Expert'], [120, 'Master']];
var FR_GATED = { job: 1, daily: 1, random: 1, inspect: 1 };

/* ---------- saved data ---------- */
function frData() {
  var d = save.x.frame, out = { sk: { o: 0, h: 0, i: 0, t: 0, e: 0 }, fm: {}, ex: { n: 0, r: 0 }, xo: { n: 0, r: 0 } };
  function n(v) { v = Number(v); return v >= 0 && v < 1e7 ? Math.floor(v) : 0; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) return out;
  if (d.sk && typeof d.sk === 'object') FR_SKILLS.forEach(function (s) { out.sk[s.id] = n(d.sk[s.id]); });
  if (d.fm && typeof d.fm === 'object' && !Array.isArray(d.fm)) Object.keys(d.fm).slice(0, 2000).forEach(function (k) { if (!badKey(k) && k.length <= 80 && d.fm[k]) out.fm[k] = 1; });
  ['ex', 'xo'].forEach(function (k) { if (d[k] && typeof d[k] === 'object') { out[k].n = n(d[k].n); out[k].r = Math.min(n(d[k].r), out[k].n); } });
  return out;
}
function frStore(d) { save.x.frame = d; }
function frLevel(pts) {
  var i = 0;
  while (i + 1 < FR_LEVELS.length && pts >= FR_LEVELS[i + 1][0]) i++;
  return { i: i, name: FR_LEVELS[i][1], next: i + 1 < FR_LEVELS.length ? FR_LEVELS[i + 1][0] : null, from: FR_LEVELS[i][0] };
}

/* ---------- 1. so what was it? ---------- */
// The chains the customer is offered: [{ html, right }], the right one among them, or null when the job has no
// culprit or no symptom anyone could see. Every claim in a chain is worded from the engine's own readings.
function frChains(g) {
  var M = g.T ? frModelTree(g) : frModelFlat(g);
  return M ? frChainsOf(M, String(g.rig.title)) : null;
}
/* The model the chains are built from, the same for a flat rig and a deep system: n points, each with a name, a
   type and its inputs (point indices); the true and healthy signatures (n per switch setting); the free points the
   player saw; the culprit point and mode; the hypotheses ({ k, m }) and the alibis, indexed alike. */
function frModelFlat(g) {
  var G = g.G, C = G.C, P = g.rig.parts, c = g.cul;
  if (!c || C.trueH < 0) return null;
  return { n: C.n, sk: g.rig.skin, nCfg: C.nCfg || 1, cfg0: C.cfg0, T: C.hyps[C.trueH].sig, H: C.healthy, free: C.free,
    name: function (k) { return P[k].n; }, part: function (k) { return P[k]; }, type: function (k) { return P[k].t; }, ins: function (k) { return P[k].i || []; },
    cul: c.p, mode: c.mode, hyps: C.hyps.map(function (h) { return { k: h.p, m: h.m }; }), alibi: G.alibi };
}
function frModelTree(g) {
  var G = g.G, T = g.T, c = g.cul;
  if (!c || T.trueH < 0) return null;
  var cn = T.nodeOf[c.b][c.p];
  if (!(cn >= 0)) return null;
  return { n: T.nN, sk: g.rig.skin, nCfg: T.nCfg || 1, cfg0: T.cfg0, T: T.hyps[T.trueH].sig, H: T.healthy, free: T.freeOf[0],
    name: function (k) { return T.nodes[k].part.n; }, part: function (k) { return T.nodes[k].part; }, ins: function (k) { return T.nodes[k].ins || []; },
    // A unit, a port and a way in are where a board meets the level above: never a link worth naming.
    type: function (k) { var t = T.nodes[k].t; return t === 'box' || t === 'port' || t === 'in' ? 'switch' : t; },
    cul: cn, mode: c.mode, hyps: T.hyps.map(function (h) { return { k: h.n, m: h.m }; }), alibi: G.alibi };
}
function frChainsOf(M, title) {
  var n = M.n, T = M.T, Hh = M.H, sk = M.sk, cul = M.cul, i, j, cfg = M.cfg0, syms;
  function lv(code) { return code >> 3; }
  function symsAt(f) { var out = []; M.free.forEach(function (k) { if (KS.coarse(T[f * n + k]) !== KS.coarse(Hh[f * n + k])) out.push(k); }); return out; }
  syms = symsAt(cfg);
  for (i = 0; !syms.length && i < M.nCfg; i++) { syms = symsAt(i); if (syms.length) cfg = i; }
  if (!syms.length) return null;
  var base = cfg * n, s = syms[0];
  // Downstream of the culprit: follow the wires forward.
  var kids = [];
  for (i = 0; i < n; i++) kids.push([]);
  for (i = 0; i < n; i++) M.ins(i).forEach(function (x) { if (x >= 0 && x < n) kids[x].push(i); });
  var from = {}, q = [cul], reach = {};
  reach[cul] = 1;
  while (q.length) { var a = q.shift(); kids[a].forEach(function (b) { if (!reach[b]) { reach[b] = 1; from[b] = a; q.push(b); } }); }
  var mid = -1, mode = KS.MODES[M.mode];
  function out(k) { var t = M.type(k); return t === 'load' || t === 'meter'; }
  function off(k) { return !out(k) && M.type(k) !== 'switch' && lv(T[base + k]) !== lv(Hh[base + k]); }
  if (mode === 'short') {
    // A short drags the node feeding it: that is the link the symptom comes through.
    var feed = M.ins(cul)[0];
    if (feed >= 0 && feed < n && off(feed)) mid = feed;
  } else if (reach[s] && s !== cul) {
    var path = [], at = s;
    while (at !== cul && at !== undefined) { path.unshift(at); at = from[at]; }
    for (i = 0; i < path.length - 1 && mid < 0; i++) if (off(path[i])) mid = path[i];
  }
  /* Plain words, for jobs with no answers of their own (frWritten): random, daily and player-made ones. The question
     states the fault and what was seen, so nobody is quizzed on the part again. Each option is one sentence a person
     would say, and each wrong one is wrong for one reason the player can see on the board, which the answer gives. */
  function name(k) { return '<b>' + esc(M.name(k)) + '</b>'; }
  function be(k) { return /[^s]s$/i.test(M.name(k)) && !/(as|us|is|ss)$/i.test(M.name(k)) ? 'were' : 'was'; }
  // What happened to a point: 'none', 'less', 'more', 'on' (should have been off), or 'shaky' (same level, unsteady).
  function kind(l, hl) { return l === hl ? 'shaky' : l === 0 ? 'none' : hl === 0 ? 'on' : l < hl ? 'less' : 'more'; }
  // What the player saw, without the "steady" that only matters when it is not.
  function saw(k) { var c = KS.coarse(T[base + k]); var w = sigWords('free', c, sk, M.part ? M.part(k) : null); return name(k) + ', ' + esc(c & 1 ? w : w.replace(', ' + sigW(sk).steady, '')); }
  var sawK = syms.slice(0, 2), s0 = sawK[0];
  var symDid = kind(lv(T[base + s0]), lv(Hh[base + s0]));
  // The chain is worded from the first thing seen. The second is named in it only where the same sentence is true of
  // it too: it changed the same way, and by the same road (past the middle link, or on the same side of the fault).
  var under = {};
  if (mid >= 0 && mode !== 'short') { under[mid] = 1; q = [mid]; while (q.length) { a = q.shift(); kids[a].forEach(function (b) { if (!under[b]) { under[b] = 1; q.push(b); } }); } }
  var symK = sawK.filter(function (k, at) {
    if (!at) return true;
    if (kind(lv(T[base + k]), lv(Hh[base + k])) !== symDid) return false;
    if (mid >= 0) return mode === 'short' || (k !== cul && !!under[k]);
    return s0 !== cul && k !== cul && !reach[k] === !reach[s0];
  });
  var symNames = sigAnd(symK.map(name));
  // The part at fault is the very thing that was seen: nothing came through it, so the chain is the part itself.
  var fedOk = M.ins(cul).length > 0 && M.ins(cul).every(function (x) { return x >= 0 && x < n && T[base + x] === Hh[base + x]; });
  var cause = name(cul) + ' ' + esc(sigModePastFor(sk, mode, M.part ? M.part(cul) : M.name(cul)));
  var ENDS = { none: 'got nothing', less: 'got less', more: 'got more', on: 'came on', shaky: 'became unsteady' };
  // One thing leading to the next: "Nothing got through to the cord, so the lamp got nothing either."
  function via(k, did, then) {
    return (did === 'none' ? 'Nothing got through to ' + name(k) : did === 'less' ? 'Less than normal got through to ' + name(k)
      : did === 'more' ? 'More than normal got through to ' + name(k) : did === 'on' ? name(k) + ' came on when it should have been off' : name(k) + ' became unsteady') +
      ', so ' + symNames + ' ' + ENDS[then] + (did === then ? (did === 'none' ? ' either.' : ' too.') : '.');
  }
  var tl = mid >= 0 ? lv(T[base + mid]) : 0, hl = mid >= 0 ? lv(Hh[base + mid]) : 0, rightHtml;
  if (mid >= 0) rightHtml = mode === 'short' && tl < hl ? 'It dragged down ' + name(mid) + ', the part that feeds it, and that took ' + symNames + ' down as well.' : via(mid, kind(tl, hl), symDid);
  else if (s0 === cul) rightHtml = 'The trouble was inside ' + name(cul) + ' and showed right there.' + (fedOk ? ' Everything before ' + (be(cul) === 'were' ? 'them' : 'it') + ' was working normally.' : '');
  else if (!reach[s0]) rightHtml = 'It shares a feed with ' + symNames + ', and it upset that feed for both.';
  else if (symDid === 'on') rightHtml = 'It let things through when it should have been off, and that turned on ' + symNames + '.';
  else rightHtml = 'What ' + symNames + (symK.length > 1 || be(s0) === 'were' ? ' need' : ' needs') + ' comes through ' + name(cul) + ', and ' + { none: 'nothing was getting through.', less: 'not enough was getting through.', more: 'too much was getting through.', shaky: 'it was not getting through steadily.' }[symDid];
  var opts = [{ html: rightHtml, right: true, why: '' }];
  // Which way the fault pushed things: down (less) or up (more), read from the middle or else from the symptom.
  var dir = mid >= 0 ? tl - hl : lv(T[base + s0]) - lv(Hh[base + s0]);
  // A wrong cause: a part the fault never reaches, said to have changed. A part off to the side first: one upstream of
  // the fault might change in the real world (a clogged filter does slow the blower), even where the model keeps it
  // steady, and an answer that real sense says is right must never be marked wrong.
  function above(k) { var got = {}; (function up(x, d) { M.ins(x).forEach(function (y) { if (y >= 0 && y < n && !got[y] && d < 24) { got[y] = 1; up(y, d + 1); } }); })(k, 0); return got; }
  var ups = above(cul), feeds = {}, decoys = [];
  symK.forEach(function (k) { var a2 = above(k); Object.keys(a2).forEach(function (x) { feeds[x] = 1; }); });
  function quiet(k) { return k !== cul && k !== mid && !reach[k] && !out(k) && M.type(k) !== 'switch' && T[base + k] === Hh[base + k] && lv(T[base + k]) > 0; }
  for (j = 0; j < n && decoys.length < 2; j++) if (!ups[j] && quiet(j)) decoys.push(j);
  for (j = 0; j < n && !decoys.length; j++) if (quiet(j)) decoys.push(j);
  // With a middle there is a wrong direction too, so one decoy is enough.
  decoys.slice(0, mid >= 0 ? 1 : 2).forEach(function (k) {
    if (dir > 0 && lv(T[base + k]) >= 3) return;
    opts.push({ html: name(k) + ' ' + be(k) + ' giving ' + (dir > 0 ? 'more' : 'less') + ' than normal too, and that is what reached ' + symNames + '.', right: false,
      why: name(k) + ' ' + be(k) + ' working normally' + (ups[k] ? mode === 'short' && mid >= 0 ? '. This fault pulled down ' + name(mid) + ', but nothing further back.' : '. It comes before ' + name(cul) + ', and this fault only changes what comes after it.'
        : feeds[k] ? '. The trouble came from ' + name(cul) + '.' : ', and ' + (be(k) === 'were' ? 'they do' : 'it does') + ' not feed ' + symNames + '.') });
  });
  // A wrong direction: the middle the other way from what happened.
  // "Too much shut it off" is only wrong when the middle got less: when it got more, that is what happened.
  if (mid >= 0 && hl > 0 && tl !== hl) opts.push({ html: symDid === 'none' && tl > hl ? via(mid, 'less', 'none') : symDid === 'none' ? 'Too much got through to ' + name(mid) + ', and that shut off ' + symNames + '.' : via(mid, tl < hl ? 'more' : 'less', symDid === 'shaky' ? symDid : tl < hl ? 'more' : 'less'), right: false,
    why: name(mid) + ' got ' + (tl === 0 ? 'nothing at all.' : tl < hl ? 'less than normal, not more.' : 'more than normal, not less.') });
  var seen = {}, list = [];
  opts.forEach(function (o) { if (!seen[o.html]) { seen[o.html] = 1; list.push(o); } });
  if (list.length < 2) return null;
  list = frTurn(list, title + ':' + cul + ':' + M.mode);
  // The fault and what was seen, for the question and the answer.
  list.cause = cause; list.q = 'What you saw: ' + sawK.map(saw).join('; ') + '. How did the fault cause that?';
  return list;
}
// The options in an order fixed by the job, so the right one is not always first.
function frTurn(list, key) { var r = hashStr(key) % list.length; return list.slice(list.length - r).concat(list.slice(0, list.length - r)); }
/* A written job has its own question, answers and reasons (src/whys/, one file per group of sets), in the words that
   trade would use. They are tied to the part at fault by name, so a job whose fault was changed falls back to frChains
   until its words are rewritten. test/test-whys.js checks that every job with a fault has them. */
function frWritten(g) {
  var f = frFieldJob(g), c = g.cul;
  if (!f || f.sheet || !c || typeof KaputWhys === 'undefined') return null;
  var w = KaputWhys.get(f.job.id), p = g.T ? g.T.B[c.b].parts[c.p] : g.rig.parts[c.p];
  if (!w || !p || w.part !== p.n) return null;
  var list = [{ html: esc(w.yes), right: true, why: '' }].concat(w.no.map(function (x) { return { html: esc(x[0]), right: false, why: esc(x[1]) }; }));
  list = frTurn(list, f.job.id + ':' + w.part);
  list.cause = sigSubject(g.rig, p.n, { written: true, bold: true }) + ' ' + esc(sigCulpritPast(g, KS.MODES[c.mode], p));
  list.q = esc(w.q);
  return list;
}// The job on the screen: a deep system (app.tree) or a flat one (app.sig).
function frCur() { return app.screen === 'treeplay' ? app.tree : app.sig; }
// The customer's question is asked on a solved job with a culprit, unless the kind turns it off.
function frWantsExplain(g) {
  var K = sigKind(g.src);
  return K.explain !== false && g.G.solved && g.G.verdict !== 'comeback' && g.G.verdict !== 'repaired' && !!g.cul;
}
// The third star waits for the answer on a job, a daily and a random job (lessons and other kinds keep their stars).
function frGates(g) { return !!FR_GATED[g.src && g.src.kind] && !(g.src.kind === 'job' && g.src.set === 'academy'); }
function frAsking(g) { return !!(g && g.ex && g.ex.pick < 0 && !g.ex.skip); }
// The stars a play has now: the engine's, less the third while it waits for the explanation or after a wrong one.
function frStars(g) {
  var st = g.T ? KL.stars(g.G, g.par) : sigStarsOf(g);
  return g.ex && g.ex.gate && !g.ex.ok ? Math.min(st, 2) : st;
}
// Called from sigFinish, before the result is stored: sets up the question and holds the third star.
function frOnFinish(g, res) {
  var d = frData(), gain = frGains(g);
  if (frWantsExplain(g)) {
    var opts = frWritten(g) || frChains(g);
    if (opts) {
      g.ex = { opts: opts, cause: opts.cause, q: opts.q, pick: -1, ok: false, skip: false, gate: frGates(g) && res.stars === 3 };
      if (g.ex.gate) res.stars = 2;
    }
  }
  FR_SKILLS.forEach(function (s) { d.sk[s.id] += gain[s.id] || 0; });
  g.frGain = gain;
  var f = frFieldJob(g);
  if (f && !f.sheet && g.G.solved && g.G.verdict !== 'comeback') {
    // A new card says what the answer is, so while the question waits it is kept out of the save (another tab reads the save).
    if (!d.fm[f.job.id]) { g.frNewCard = true; if (frAsking(g)) FR_WAIT.push({ g: g, id: f.job.id }); else d.fm[f.job.id] = 1; }
  }
  frStore(d);
  if (typeof ptOnFinish === 'function') ptOnFinish(g, res);              // the playtest record (src/ext/playtest.js)
}
/* New cards held back while their question is open. A card is written once its question is answered, skipped or closed,
   once its job is no longer the one on the bench, and when the page goes away: a solved job never loses its card. */
var FR_WAIT = [];
function frCardFlush(all) {
  var keep = [], d = null;
  FR_WAIT.forEach(function (w) {
    if (!all && (w.g === app.sig || w.g === app.tree) && frAsking(w.g)) { keep.push(w); return; }
    d = d || frData();
    d.fm[w.id] = 1;
  });
  FR_WAIT = keep;
  if (d) frStore(d);
  frWaitNote(frWaitHidden());
  return !!d;
}
/* A phone may throw away a tab left in the background without telling the page (no pagehide), and the held cards with
   it. So while the page is hidden the ids of the held cards are noted in this tab's own session storage, which comes
   back when the tab is loaded again and which no other tab reads (the save would show the card to another tab while
   the question is open). The note is gone as soon as the page is seen again. Read once, on the first draw of a page:
   a finished bench is never picked up again, so no question is open then, and the card is written for a job the save
   still holds as solved (an erased save gets none). */
var FR_WAIT_KEY = 'kaput.frwait', frWaitRead = false;
function frWaitHidden() { try { return typeof document !== 'undefined' && !!document && document.visibilityState === 'hidden'; } catch (e) { return false; } }
function frWaitNote(on) {
  try {
    if (typeof sessionStorage === 'undefined' || !sessionStorage) return;
    var ids = on ? FR_WAIT.map(function (w) { return w.id; }) : [];
    if (ids.length) sessionStorage.setItem(FR_WAIT_KEY, JSON.stringify(ids)); else sessionStorage.removeItem(FR_WAIT_KEY);
  } catch (e) { /* session storage can be blocked: the card then waits for pagehide as before */ }
}
function frWaitBack() {
  var ids = null, d = null;
  try {
    if (typeof sessionStorage === 'undefined' || !sessionStorage) return false;
    ids = JSON.parse(sessionStorage.getItem(FR_WAIT_KEY) || 'null');
    sessionStorage.removeItem(FR_WAIT_KEY);
  } catch (e) { return false; }
  if (!Array.isArray(ids)) return false;
  var jobs = sigData().jobs;
  ids.slice(0, 4).forEach(function (id) {
    if (typeof id !== 'string' || !id || id.length > 80 || badKey(id)) return;
    var r = sigGet(jobs, id);
    if (!r || typeof r !== 'object' || typeof r.verdict !== 'string' || r.verdict === 'failed' || r.verdict === 'comeback') return;
    d = d || frData();
    d.fm[id] = 1;
  });
  if (d) frStore(d);
  return !!d;
}
AFTER_RENDER.push(function () { try { if (!frWaitRead) { frWaitRead = true; if (frWaitBack()) persist(); } } catch (e) { /* the card is opened by solving the job again */ } });
AFTER_RENDER.push(function () { try { if (FR_WAIT.length && frCardFlush(false)) persist(); } catch (e) { /* the next screen writes it */ } });
try {
  if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', function () { frWaitNote(frWaitHidden()); });
} catch (e) { /* no page here */ }
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('pagehide', function () {
  try { if (FR_WAIT.length && frCardFlush(true)) persist(); } catch (e) { /* nothing more can be done here */ }
});
ACT['fr-ex'] = function (el) {
  var g = frCur(), i = Number(el && el.getAttribute('data-i'));
  if (!g || !frAsking(g) || !(i >= 0 && i < g.ex.opts.length)) return;
  g.ex.pick = i; g.ex.ok = !!g.ex.opts[i].right;
  var d = frData();
  d.ex.n++;
  if (g.ex.ok) { d.ex.r++; d.sk.e += 2; g.frGain.e = (g.frGain.e || 0) + 2; }
  frStore(d);
  frCardFlush(false);
  if (g.ex.ok && g.ex.gate) frRestoreStar(g);
  if (typeof ptOnExplain === 'function') ptOnExplain(g);
  persist();
  (g.ex.ok ? sfx.proven : sfx.wrong)();
  g.stamped = false;
  render();
};
ACT['fr-ex-skip'] = function () { var g = frCur(); if (g && frAsking(g)) { g.ex.skip = true; var card = frCardFlush(false); if (typeof ptOnExplain === 'function') { ptOnExplain(g); persist(); } else if (card) persist(); render(); } };
// A right answer gives back the third star, in the saved result, the daily's share text and the log line.
function frRestoreStar(g) {
  var s = g.src, d = sigData(), r = g.recRes;
  if (!r) return;
  var full = {};
  Object.keys(r).forEach(function (k) { full[k] = r[k]; });
  full.stars = frStars(g);
  if (s.kind === 'job' && !badKey(String(s.id))) {
    var cur = sigGet(d.jobs, s.id);
    // Compared by the bill where the job was scored so (sigBetter), else by tests: a cheaper proof is kept.
    if ((typeof sigBetter === 'function' ? sigBetter : better)(cur, full)) { if (cur && cur.mark) full.mark = 1; d.jobs[s.id] = full; }
  }
  if (s.kind === 'daily' && !s.practice) {
    var dr = sigGet(d.daily, s.key);
    if (dr && dr.total === r.total && dr.verdict === r.verdict && dr.stars === r.stars) { full.share = sigShare(g); d.daily[s.key] = full; }
  }
  save.x.signal = d;
  // The line is found by its time when it is no longer at the place it was written: another tab's save may have moved it.
  var log = Array.isArray(save.log) ? save.log : [], L = log[g.recLog];
  if (!(L && L.k === 'service' && L.at === g.recAt) && g.recAt > 0) {
    L = null;
    for (var i = log.length - 1; i >= 0 && !L; i--) if (log[i] && log[i].k === 'service' && log[i].at === g.recAt && log[i].s === 1 && log[i].st === r.stars) L = log[i];
  }
  if (L && L.k === 'service' && L.at === g.recAt) L.st = full.stars;
}
/* One try holds across tabs. While the question waits here, the same job or day can be solved again in another tab
   (Run it again, a practice run), where the same question shows its right answer. When that tab's save arrives with a
   later solved line for this job in the log (later by its time, or by its place after this play's own line), the
   question here is closed as skipped: the result stays at two stars. */
if (typeof ON_STORAGE !== 'undefined') ON_STORAGE.push(function () {
  [app.sig, app.tree].forEach(function (g) {
    try {
      if (!frAsking(g) || !g.ex.gate || !g.src || (g.src.kind !== 'job' && g.src.kind !== 'daily') || !(g.recAt > 0)) return;
      var s = g.src, id = g.T ? String(sigKind(s).logId ? sigKind(s).logId(g) : s.kind === 'job' ? s.id : g.rig.title) : sigLogId(g);
      // The log only grows at its end, so a solved line written after this play's own line is a later solve whatever
      // its time says: a device clock set back between the two solves must not keep the question open.
      var log = Array.isArray(save.log) ? save.log : [], own = -1, i;
      for (i = log.length - 1; i >= 0 && own < 0; i--) if (log[i] && log[i].k === 'service' && log[i].id === id && log[i].s === 1 && log[i].at === g.recAt) own = i;
      var again = log.some(function (L, k) { return !!L && L.k === 'service' && L.id === id && L.s === 1 && (L.at > g.recAt || (own >= 0 && k > own)); });
      if (!again) return;
      g.ex.skip = true;
      toast('This job was solved again in another tab, so the question here is closed.');
    } catch (e) { /* a courtesy */ }
  });
});
function frAskHTML(g) {
  var h = '<div class="fr-head"><p class="fr-found"><span class="fr-said">“So what was it?”</span> You found it: ' + g.ex.cause + '.</p><button class="btn small quiet" data-act="fr-ex-skip">' + (g.ex.gate ? 'Skip and lose the third star' : 'Skip') + '</button></div>' +
    '<h2 class="fr-q">' + g.ex.q + '</h2>' +
    '<p class="muted fr-sub">' + (g.ex.gate ? 'Pick the best answer. You get one try, and the right one earns your third star.' : 'Pick the best answer. One try, and nothing to lose.') + '</p><div class="fr-opts" role="group" aria-label="What happened">';
  g.ex.opts.forEach(function (o, i) { h += '<button class="btn fr-opt" data-act="fr-ex" data-i="' + i + '"><kbd>' + (i + 1) + '</kbd><span>' + o.html + '</span></button>'; });
  return h + '</div>';
}
// After the answer: what was said, the right chain, the skills gained and the field manual card.
function frAfterHTML(g) {
  var h = '';
  if (g.ex && !g.ex.skip) {
    var right = '', picked = g.ex.opts[g.ex.pick];
    g.ex.opts.forEach(function (o) { if (o.right) right = o.html; });
    // A wrong pick first hears why it was wrong, then the right answer.
    h += g.ex.ok ? '<p class="fr-exline ok"><b>That’s right.</b> ' + right + '</p>'
      : '<p class="fr-exline miss"><b>Not quite.</b> ' + (picked && picked.why ? picked.why + ' ' : '') + '<br><b>What happened:</b> ' + right + '</p>';
  }
  var gain = g.frGain || {}, bits = [];
  FR_SKILLS.forEach(function (s) { if (gain[s.id]) bits.push(s.name + ' +' + gain[s.id]); });
  if (bits.length) h += '<p class="fr-gain">Skills: ' + bits.join(' · ') + '</p>';
  return h;
}
function frCardButton(g) {
  var f = frFieldJob(g);
  return f && (f.sheet ? g.G.solved : frData().fm[f.job.id]) ? '<button class="btn" data-act="fr-card">' + (g.frNewCard ? 'New field manual card' : 'Field manual card') + '</button>' : '';
}
ACT['fr-card'] = function () { var g = frCur(); if (g) { g.frCard = true; render(); } };
ACT['fr-card-close'] = function () { var g = frCur(); if (g && g.frCard) { g.frCard = false; app.frPg = null; render(); } };
function frCardSheet(g) {
  var f = frFieldJob(g);
  if (!f) return '';
  var c = frCard(f.job, f.set);
  return sigClosedSheet(fitSheet('fr-card-close', esc(c.h), c.b, 'fr-card-sheet'), !!g.frCard);
}

/* ---------- 3. skills ---------- */
function frGains(g) {
  var G = g.G, out = { o: 0, h: 0, i: 0, t: 0, e: 0 }, tests = 0, wasted = 0, sharp = 0;
  // A deep system grades its steps on the level screen (treeGrade); a flat one on the step itself.
  (g.T ? treeLogSteps(g) : G.steps).forEach(function (s) {
    if (s.k === 'meter' || s.k === 'scope' || s.k === 'flip' || s.k === 'open' || s.k === 'sense' || s.k === 'enter') {
      var q = g.T ? treeGrade(s) : s.q;
      tests++;
      if (q === 'none' || q === 'extra') wasted++;
      if (q === 'sharp') sharp++;
    }
  });
  // No test at all earns only when what was free to see was already proof: a blind guess, swap or sign-off noticed nothing.
  if (G.solved && G.verdict !== 'comeback') out.o = tests === 0 ? (G.verdict === 'proven' ? 2 : G.verdict === 'cleared' ? 1 : 0) : wasted === 0 ? 1 : 0;
  out.h = g.calls ? Math.min(4, sigCallStats(g).right) : 0;
  out.i = Math.min(3, sharp) + Math.min(3, g.frSus ? g.frSus.right : 0);
  if (G.verdict === 'proven' || G.verdict === 'cleared') out.t = (g.T ? KL.score(G) : KS.score(G)) <= g.par ? 2 : 1;
  return out;
}
function viewSkills() {
  var d = frData(), h = topBar() + '<header class="section"><h1>Skills</h1><p class="lede">Five ways of thinking that every shop uses. They grow with every job, whatever the shop.</p></header>';
  var topics = FR_SKILLS.map(function (s) {
    var pts = d.sk[s.id], L = frLevel(pts);
    var body = '<p><b>' + esc(s.means) + '</b></p><p>' + esc(s.earn) + '</p><p>' + plural(pts, 'point', 'points') + '. ' + esc(L.name) +
      (L.next !== null ? ', ' + (L.next - pts) + ' more for ' + esc(FR_LEVELS[L.i + 1][1]) + '.' : ', the top.') + '</p>';
    if (s.id === 'e' && d.ex.n) body += '<p class="muted">Explained ' + d.ex.r + ' of ' + d.ex.n + ' right.</p>';
    if (s.id === 'i' && d.xo.n) body += '<p class="muted">Crossed off ' + d.xo.r + ' of ' + d.xo.n + ' suspects with the right evidence.</p>';
    var pct = L.next === null ? 100 : Math.round(100 * (pts - L.from) / (L.next - L.from));
    return [s.id, esc(s.name) + ' <small class="fr-lv">' + esc(L.name) + '</small><span class="fr-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>', body];
  });
  h += '<section class="section">' + fitTopics('skills', topics, 'Skills') + '</section>';
  h += '<section class="section"><div class="actions"><button class="btn" data-act="go" data-to="fieldmanual">Field manual</button></div></section>';
  return h;
}
SCREENS.skills = viewSkills;
HOME_ROWS.push({ section: 'you', group: 'Record', order: 15, html: function () {
  var d = frData(), tot = 0;
  FR_SKILLS.forEach(function (s) { tot += d.sk[s.id]; });
  return rowButton('skills', 'Skills', 'Observe, Hypothesize, Isolate, Test, Explain.', tot ? plural(tot, 'point', 'points') : 'New');
} });

/* ---------- 4. field manual ---------- */
// The written job a play belongs to, or null.
function frFieldJob(g) {
  var s = g && g.src;
  // A scenario from Write a scenario brings its own how-it-works card, shown on its result and never saved.
  if (s && s.kind === 'sheet' && s.how && typeof s.how.h === 'string' && typeof s.how.b === 'string') return { job: { id: '', how: s.how, rig: g.rig }, set: null, sheet: true };
  if (!s || s.kind !== 'job') return null;
  var f = sigFindJob(s.set, s.id);
  return f && f.job ? f : null;
}
function frParas(t) { return String(t).split(/\n\s*\n/).map(function (p) { return '<p>' + esc(p.trim()) + '</p>'; }).join(''); }
/* A card's own text. Up to FR_CARD_PAGE characters it is drawn whole, as before. A longer one (a player's scenario may
   bring 1500) comes in pages of whole paragraphs, one shown, with a row of page buttons under it: the sheet on a phone
   holds about a thousand characters, and prose never scrolls in a box. A paragraph longer than a page is cut between
   sentences. app.frPg = { k: card key, n: page } keeps the page for the session; nothing is saved. */
var FR_CARD_PAGE = 900;
function frCardBody(key, text) {
  text = String(text);
  if (text.length <= FR_CARD_PAGE) return frParas(text);
  var chunks = [], pages = [], cur = '';
  text.split(/\n\s*\n/).forEach(function (p) {
    p = p.trim();
    if (!p) return;
    if (p.length <= FR_CARD_PAGE) { chunks.push(p); return; }
    var piece = '';
    (p.match(/[^.!?]+[.!?]*\s*|[.!?]+\s*/g) || [p]).forEach(function (s) {
      while (s.length > FR_CARD_PAGE) { if (piece.trim()) chunks.push(piece.trim()); piece = ''; chunks.push(s.slice(0, FR_CARD_PAGE)); s = s.slice(FR_CARD_PAGE); }
      if (piece && piece.length + s.length > FR_CARD_PAGE) { chunks.push(piece.trim()); piece = ''; }
      piece += s;
    });
    if (piece.trim()) chunks.push(piece.trim());
  });
  chunks.forEach(function (c) {
    if (cur && cur.length + c.length > FR_CARD_PAGE) { pages.push(cur); cur = ''; }
    cur += (cur ? '\n\n' : '') + c;
  });
  if (cur) pages.push(cur);
  if (pages.length < 2) return frParas(text);
  var st = typeof app !== 'undefined' && app && app.frPg && typeof app.frPg === 'object' ? app.frPg : null;
  var n = st && st.k === key ? Math.min(pages.length - 1, Math.max(0, st.n | 0)) : 0;
  return pages.map(function (p, i) { return '<div class="fr-card-pg"' + (i === n ? '' : ' hidden') + '>' + frParas(p) + '</div>'; }).join('') +
    '<div class="man-tabs" role="group" aria-label="Pages of this card">' + pages.map(function (p, i) {
      return '<button class="man-tab' + (i === n ? ' on' : '') + '" data-act="fr-card-pg" data-k="' + esc(key) + '" data-p="' + i + '" aria-pressed="' + (i === n ? 'true' : 'false') + '">Page ' + (i + 1) + '</button>';
    }).join('') + '</div>';
}
ACT['fr-card-pg'] = function (el) {
  var k = el && el.getAttribute('data-k'), n = Number(el && el.getAttribute('data-p'));
  if (typeof k === 'string' && k.length <= 200 && n >= 0 && n < 16 && n === Math.floor(n)) { app.frPg = { k: k, n: n }; render(); }
};
// A job's card: its own how-it-works text, or one made from its story and its fault.
function frCard(job, set) {
  var c = sigJobCard(job), title = c.title || job.id;
  if (job.how && typeof job.how.h === 'string' && typeof job.how.b === 'string') return { h: job.how.h.slice(0, 80), b: frCardBody(String(job.id || '').slice(0, 80) + ':' + job.how.h.slice(0, 80), job.how.b.slice(0, 1500)) };
  var b = c.story ? '<p class="complaint">' + esc(c.story) + '</p>' : '';
  var rig = job.rig, f = rig && rig.fault;
  if (rig && f && rig.parts && rig.parts[f[0]]) {
    var p = rig.parts[f[0]], sk = rig.skin, m = typeof f[1] === 'number' ? KS.MODES[f[1]] : f[1];
    b += '<p>What it was: ' + sigSubject(rig, p.n, { written: true, bold: true }) + ' ' + esc(sigModePastFor(sk, m, p)) + '.</p>' +
      '<p><b>' + esc(sigCap(sigTypeName(sk, p.t, p))) + '.</b> ' + esc(sigTypeLineFor(sk, p.t, p)) + '</p>' +
      '<p><b>' + esc(sigModeName(sk, m, p)) + '.</b> ' + esc(sigModeLineFor(sk, m, p)) + '</p>';
  }
  return { h: title, b: b || '<p>' + esc(set && set.title || '') + '</p>' };
}
function viewFieldManual() {
  var d = frData(), sets = sigSets().filter(function (s) { return (s.jobs || []).length; });
  var h = topBar() + '<header class="section"><h1>Field manual</h1><p class="lede">How things work, one card for each job you have solved. A card opens only after the job is fixed.</p></header>';
  if (!sets.length) return h + '<section class="section"><p>No jobs yet.</p></section>';
  // A job whose customer question is still open on the bench keeps its card closed: the card says what the answer is.
  [app.sig, app.tree].forEach(function (g) {
    try { var fj = frAsking(g) ? frFieldJob(g) : null; if (fj && !fj.sheet) delete d.fm[fj.job.id]; } catch (e) { /* the card stays as saved */ }
  });
  var cur = app.fmSet, ok = false;
  sets.forEach(function (s) { if (s.id === cur) ok = true; });
  if (!ok) {
    // Open on a set with a card in it: one of the player's own shop first, then any, then the shop's first set.
    var own = typeof shellShop === 'function' && typeof shellShopSets === 'function' && shellShop() ? shellShopSets(shellShop()).filter(function (s) { return sets.indexOf(s) >= 0; }) : [];
    cur = (own[0] || sets[0]).id;
    own.concat(sets).forEach(function (s) { if (!ok && (s.jobs || []).some(function (j) { return d.fm[j.id]; })) { cur = s.id; ok = true; } });
  }
  // The set is picked from a list grouped by shop: with thirty sets, a row of buttons ran far past a phone screen.
  function opt(s) {
    var got = (s.jobs || []).filter(function (j) { return d.fm[j.id]; }).length;
    return '<option value="' + esc(s.id) + '"' + (s.id === cur ? ' selected' : '') + '>' + esc(s.title) + ' (' + got + '/' + s.jobs.length + ')</option>';
  }
  var listed = {}, groups = '';
  // Your shop's group first, then the rest in their usual order.
  var shopIds = typeof shellShops === 'function' ? shellShops().slice() : [], mine = typeof shellShop === 'function' ? shellShop() : '';
  if (mine && shopIds.indexOf(mine) > 0) { shopIds.splice(shopIds.indexOf(mine), 1); shopIds.unshift(mine); }
  shopIds.forEach(function (id) {
    var inShop = shellShopSets(id).filter(function (s) { return !listed[s.id] && sets.indexOf(s) >= 0; });
    inShop.forEach(function (s) { listed[s.id] = 1; });
    if (inShop.length) groups += '<optgroup label="' + esc(shellShopOf(id).name) + '">' + inShop.map(opt).join('') + '</optgroup>';
  });
  var rest = sets.filter(function (s) { return !listed[s.id]; });
  if (rest.length) groups += (groups ? '<optgroup label="Other">' : '') + rest.map(opt).join('') + (groups ? '</optgroup>' : '');
  h += '<section class="section fm-sec"><label class="fm-pick" for="fm-set"><span>Set of jobs</span><select id="fm-set">' + groups + '</select></label>';
  var set = sets.filter(function (s) { return s.id === cur; })[0], topics = [], locked = 0;
  set.jobs.forEach(function (j) {
    if (!d.fm[j.id]) { locked++; return; }
    var c = frCard(j, set);
    topics.push([j.id, esc(c.h), c.b]);
  });
  h += '<div class="fit-fill">' + (topics.length ? fitTopics('fm-' + set.id, topics, set.title) : '<p class="muted">Solve a job in this set to open its first card.</p>') +
    (locked && topics.length ? '<p class="muted">' + plural(locked, 'card is', 'cards are') + ' still closed.</p>' : '') + '</div></section>';
  return h;
}
ACT['fm-set'] = function (el) { var s = el && el.getAttribute('data-set'); if (s && !badKey(s)) { app.fmSet = s; app.fitTopic = {}; render(); } };
ON_CHANGE['fm-set'] = function (t) { var s = t && String(t.value || ''); if (s && !badKey(s) && sigSets().some(function (x) { return x.id === s; })) { app.fmSet = s; app.fitTopic = {}; render(); } };
SCREENS.fieldmanual = viewFieldManual;
HOME_ROWS.push({ section: 'learn', group: 'Reference', order: 25, html: function () {
  var n = Object.keys(frData().fm).length;
  return rowButton('fieldmanual', 'Field manual', 'A card for each job you solve.', n ? plural(n, 'card', 'cards') : 'Empty');
} });

/* ---------- 2. suspects ---------- */
/* One model for both engines. An entry is something the player can cross off: a part on a flat job; on a deep system
   a part or a unit on the board on screen (a unit stands for every part inside it). Each entry holds the hypotheses
   that fit at the start and would put the fault there. Keys: the part index on a flat job, "board:part" on a deep one. */
function frSusOpen(G, h) { var al = G.alibi[h]; return !al || al.step > 0; }
function frSusModel(g) {
  var G = g.G, out = { entries: [], live: g.T ? treeLive() : sigLive() };
  if (!g.T) {
    var C = G.C, P = g.rig.parts, by = {};
    C.hyps.forEach(function (hy, h) { if (hy.p >= 0 && frSusOpen(G, h)) (by[hy.p] = by[hy.p] || []).push(h); });
    Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).forEach(function (p) { out.entries.push({ key: String(p), name: P[p].n, hs: by[p], q: p }); });
    out.where = '';
    out.steps = frEvidenceSteps(G);
    out.text = function (s) { return sigStepText(g, s); };
    out.code = function (x, s) { return s.cfg === undefined || s.p === undefined ? undefined : C.hyps[x].sig[s.cfg * C.n + s.p]; };
    out.crossed = function (e) { return g.frSus && g.frSus.x.hasOwnProperty(e.key) ? g.frSus.x[e.key] : 0; };
    return out;
  }
  var T = g.T, b = treeCur(g), Pb = T.B[b].parts;
  Pb.forEach(function (p, q) {
    var nodes = {}, hs = [];
    if (p.t === 'box') T.subtree[p.b].forEach(function (c) { for (var k = 0; k < T.nN; k++) if (T.nodes[k].b === c) nodes[k] = 1; });
    else { var n = T.nodeOf[b][q]; if (n >= 0 && T.nodes[n].b === b && !treeIsLevelPart(p.t)) nodes[n] = 1; }
    T.hyps.forEach(function (hy, h) { if (nodes[hy.n] && frSusOpen(G, h)) hs.push(h); });
    if (hs.length) out.entries.push({ key: b + ':' + q, name: p.n, hs: hs, q: q, unit: p.t === 'box' });
  });
  out.where = treeBName(g, b);
  out.steps = treeLogSteps(g).filter(function (s) { return ['meter', 'scope', 'flip', 'open', 'enter', 'fix', 'swap'].indexOf(s.k) >= 0; });
  out.text = function (s) { return treeStepText(g, s); };
  out.code = function (x, s) {
    if (s.cfg === undefined || s.p === undefined || s.b === undefined) return undefined;
    var n = T.nodeOf[s.b][s.p];
    return n >= 0 ? T.hyps[x].sig[s.cfg * T.nN + n] : undefined;
  };
  // Crossed off here, or inside a unit crossed off on a board above.
  out.crossed = function (e) {
    var x = g.frSus ? g.frSus.x : {};
    if (x.hasOwnProperty(e.key)) return x[e.key];
    for (var c = b; T.parent[c] >= 0; c = T.parent[c]) { var k = T.parent[c] + ':' + T.boxAt[c]; if (x.hasOwnProperty(k)) return x[k]; }
    return 0;
  };
  return out;
}
// Does step n clear these hypotheses? Every one must be ruled out by n or before it, and step n must rule out at
// least one of them itself (the reading that finished it, not any later one): by the engine's alibi, or because its
// reading plainly contradicts what that fault would show.
function frClearsSet(G, hs, n, code) {
  var s = G.steps[n - 1];
  if (!s || !hs.length) return false;
  function contra(x) {
    var c = code(x, s);
    if (c === undefined) return false;
    return s.k === 'meter' ? (c >> 3) !== s.val : s.k === 'scope' ? c !== s.val : false;
  }
  var all = true, any = false;
  hs.forEach(function (x) {
    var al = G.alibi[x];
    if (!al) { all = false; return; }
    var k = al.step === n || contra(x);
    if (k) any = true; else if (al.step > n) all = false;
  });
  return all && any;
}
function frEvidenceSteps(G) { return G.steps.filter(function (s) { return ['meter', 'scope', 'flip', 'open', 'sense', 'ask', 'compare', 'fix', 'swap', 'reopen'].indexOf(s.k) >= 0; }); }
function frSusState(g) { if (!g.frSus || typeof g.frSus.pick !== 'string') g.frSus = { x: {}, right: 0, wrong: 0, pick: '' }; return g.frSus; }
// Flat jobs: a bit mask of the parts crossed off, for the board. Deep systems: { part index: 1 } on the board on screen.
function frCrossedMask(g) { var m = 0, x = g.frSus ? g.frSus.x : {}; Object.keys(x).forEach(function (p) { m |= (1 << Number(p)); }); return m; }
function frCrossedOn(g) { var M = frSusModel(g), out = {}; M.entries.forEach(function (e) { if (M.crossed(e)) out[e.q] = 1; }); return out; }
function frSusButton(g, act) {
  var M = frSusModel(g), left = M.entries.filter(function (e) { return !M.crossed(e); }).length;
  frSusState(g);
  return '<button class="btn small" data-act="' + act + '" data-d="sus" aria-expanded="' + (g.drawer === 'sus' ? 'true' : 'false') + '" title="' + left + ' of ' + M.entries.length + ' suspects not yet crossed off" aria-label="Suspects: ' + left + ' of ' + M.entries.length + ' not yet crossed off">Suspects ' + left + '/' + M.entries.length + '</button>';
}
function frSusHTML(g, closeAct) {
  var M = frSusModel(g), S = frSusState(g), h = '', pick = null;
  M.entries.forEach(function (e) { if (e.key === S.pick) pick = e; });
  h += '<aside class="sig-drawer sig-sus" role="dialog" aria-label="Suspects" data-dismissible="' + closeAct + '"><div class="tray-head"><h3>Suspects' + (M.where ? ' on ' + esc(M.where) : '') + '</h3>' + closeX(closeAct) + '</div>';
  if (pick) {
    h += '<p>Which step rules out <b>' + esc(pick.name) + '</b>' + (pick.unit ? ' and everything inside it' : '') + '?</p>';
    if (!M.steps.length) h += '<p class="muted">Nothing yet. Take a reading first.</p>';
    else h += '<ol class="fr-ev">' + M.steps.map(function (s) { return '<li><button class="btn fr-evbtn" data-act="fr-sus-ev" data-n="' + s.n + '"><span class="n">' + s.n + '</span><span>' + M.text(s) + '</span></button></li>'; }).join('') + '</ol>';
    return h + '<div class="actions"><button class="btn" data-act="fr-sus-back">Back</button></div></aside>';
  }
  h += '<p class="muted">' + (g.T ? 'The parts and units on this board that could explain what you saw at the start. A unit stands for everything inside it.'
    : 'The parts that could explain what you saw at the start.') + ' To cross one off, pick the step that rules it out.</p>';
  if (!M.entries.length) h += '<p class="muted">Nothing on this board could explain it.</p>';
  else {
    h += '<ul class="fr-sus">';
    M.entries.forEach(function (e) {
      var x = M.crossed(e);
      h += '<li class="' + (x ? 'off' : '') + '"><span class="fr-sus-n">' + esc(e.name) + (e.unit ? ' <small class="muted">unit</small>' : '') + '</span>' +
        (x ? '<span class="chip">Crossed off · step ' + x + '</span>' : '<button class="btn small" data-act="fr-sus-pick" data-p="' + esc(e.key) + '">Cross off</button>') + '</li>';
    });
    h += '</ul>';
  }
  if (S.right || S.wrong) h += '<p class="muted">' + plural(S.right, 'cross-off', 'cross-offs') + ' with the right step' + (S.wrong ? ', ' + S.wrong + ' wrong' : '') + '.</p>';
  return h + '</aside>';
}
ACT['fr-sus-pick'] = function (el) {
  var g = frCur(), k = String(el && el.getAttribute('data-p'));
  if (!g) return;
  var M = frSusModel(g);
  if (!M.live || !M.entries.some(function (e) { return e.key === k && !M.crossed(e); })) return;
  frSusState(g).pick = k; render();
};
ACT['fr-sus-back'] = function () { var g = frCur(); if (g && g.frSus) { g.frSus.pick = ''; render(); } };
ACT['fr-sus-ev'] = function (el) {
  var g = frCur(), n = Number(el && el.getAttribute('data-n'));
  if (!g) return;
  var M = frSusModel(g), S = frSusState(g), e = null;
  M.entries.forEach(function (x) { if (x.key === S.pick) e = x; });
  if (!M.live || !e || !(n >= 1 && n <= g.G.steps.length) || !M.steps.some(function (s) { return s.n === n; })) return;
  var d = frData();
  d.xo.n++;
  if (frClearsSet(g.G, e.hs, n, M.code)) { S.x[e.key] = n; S.right++; d.xo.r++; toast('Crossed off ' + e.name + '.'); }
  else { S.wrong++; toast('That step does not clear ' + e.name + ' by itself.'); }
  frStore(d); persist();
  S.pick = ''; render();
};
