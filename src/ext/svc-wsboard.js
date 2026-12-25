/* svc-wsboard: the Board view of Build a scenario (#write, step 2). The owner (2026-12-08): Make looked intimidating;
   give people a friendly way in, and keep fine control for those who want it, in one UI if possible.

   One scenario, two views of it. The text (app.ws.text, src/sheet.js) stays the one thing that is saved, checked,
   shared and played. The Board view draws that text as a board and edits it by tapping:
     - the board, drawn healthy, with the broken part outlined (as in Remix a job)
     - one line that always says the next thing to do (start, add what the customer sees, break a part, check it)
     - tap a part: break it one of the ways it can fail, each with its par or why it is not fair; rename it; start a
       switch on or off; add the next part after it; take it out
   The Text view is the old step 2, unchanged, and on a wide screen it keeps the board beside the text, redrawn as
   you type. Every edit made on the board is a whole line of plain text, so a player can switch at any moment.
   A whole machine (units with their own boards) and JSON are edited as text; the board view says so.
   State: app.ws.view ('board' | 'text'), app.ws.wbSel (a part index of the drawn board), app.ws.wbLab (a name being
   typed), app.ws.wb (the drawing, kept until the text changes), app.ws.wbFc (fault choices per part). */
var WB_BUDGET = 200000;
function wbView(st) { return st.view === 'text' ? 'text' : 'board'; }
function wbOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
function wbReEsc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/* The text as a board, healthy, whatever state the fault line is in: { kind, rig, C, fault, err }.
   kind: 'empty' (no parts yet), 'thin' (parts, but nothing a board can be made of yet), 'bad' (a part line the
   builder refuses, with its words), 'json', 'tree', or 'rig'. */
function wbPreview(st) {
  if (st.wb && st.wb.text === st.text) return st.wb;
  var out = { text: st.text, kind: 'empty', rig: null, C: null, fault: -1, err: '', boards: 0 };
  st.wb = out; st.wbFc = {};
  var t = st.text;
  if (!t.trim()) return out;
  if (wsIsJSON(t)) { out.kind = 'json'; return out; }
  try {
    var P = WSK.parse(t), d = P.doc, f = d.fault;
    if (d.boards.length > 1) { out.kind = 'tree'; out.boards = d.boards.length; return out; }
    if (!d.boards.length || !d.boards[0].parts.length) return out;
    out.insp = !!d.inspection;                                 // the text's own "inspection: yes", before the healthy drawing sets it
    d.fault = null; d.inspection = true;
    var B = WSK.build(d);
    if (!B.ok || B.kind !== 'rig') { out.kind = 'bad'; out.err = B.errors && B.errors[0] ? String(B.errors[0].msg) : ''; return out; }
    var rig = KS.sanitize2(B.rig);
    if (!rig) { out.kind = 'thin'; return out; }
    rig.skin = B.skin; rig.inspect = 1; rig.fault = null; rig.title = d.title || 'Your scenario';
    var v0 = KS.validate(rig, WB_BUDGET), C0 = v0 && v0.C;
    // Nothing the customer can see yet: the checker has no job to prove, but the board is still drawn (v94), so the
    // first parts tapped show at once.
    if (!C0) { try { C0 = KS.compile(rig); } catch (e2) { C0 = null; } }
    if (!C0) { out.kind = 'thin'; return out; }
    out.kind = 'rig'; out.rig = rig; out.C = C0;
    if (f) rig.parts.forEach(function (p, i) { if (String(p.n).toLowerCase() === String(f.part).toLowerCase()) out.fault = i; });
  } catch (e) { out.kind = 'bad'; out.err = ''; }
  return out;
}
// What the customer can see for free on this board (lights, motors, gauges).
function wbSees(rig) { return rig.parts.some(function (p) { return p.t === 'load' || p.t === 'meter'; }); }
// The words the text uses for fault mode m of part p ("weak", "ignores Panel").
function wbModeWord(rig, p, m) {
  var name = KS.MODES[m], d = /^deaf(\d)$/.exec(name || '');
  if (d) { var q = rig.parts[(p.i || [])[Number(d[1]) - 1]]; return q ? 'ignores ' + q.n : ''; }
  return wbOwn(WSK.FAULTS, name) ? WSK.FAULTS[name][0] : String(name || '');
}
// Every way part i can fail here: [{ m, ok, par, now }], worked out once per part until the text changes.
function wbFaults(st, pv, i) {
  st.wbFc = st.wbFc || {};
  if (wbOwn(st.wbFc, i)) return st.wbFc[i];
  var p = pv.rig.parts[i], out = [], r0 = JSON.parse(JSON.stringify(pv.rig));
  if (!pv.insp) delete r0.inspect;                             // an inspection stays one, as in the job the text builds (src/sheet.js)
  KS.modesFor(p.t, pv.rig, KS.mainIns(p)).forEach(function (m) {   // the ordinary inputs only, as the engine's check counts them
    var e = { m: m, ok: false, par: 0, word: wbModeWord(pv.rig, p, m) };
    if (!e.word) return;
    try { r0.fault = [i, m]; var v = KS.validate(r0, WB_BUDGET); e.ok = !!(v && v.ok); e.par = e.ok ? v.par : 0; } catch (err) { e.ok = false; }
    out.push(e);
  });
  st.wbFc[i] = out;
  return out;
}
// The one next thing to do, as HTML: [words, button or ''].
function wbNext(st, pv) {
  var b = function (act, k, label) { return '<button class="btn small tool" data-act="' + act + '"' + (k ? ' data-k="' + k + '"' : '') + '>' + label + '</button>'; };
  // The parts are named as the row below names them (wbChipWord): a kitchen has no Supply button.
  var sk = wbSkin(st), el = sk === 'electric', cw = function (k) { return wbChipWord(sk, wbPalOf(k)); };
  if (pv.kind === 'empty') return ['<b>Start with where it comes from:</b> tap ' + esc(cw('power source')) + ' below. Each part you tap goes on the board.', ''];
  if (pv.kind === 'thin') return ['<b>Now add what it feeds:</b> tap ' + (el ? 'a wire, a switch' : esc(cw('wire')) + ', ' + esc(cw('switch (on)'))) + ', then something the customer can see, like ' + (el ? 'a light' : esc(cw('light'))) + '.', ''];
  if (pv.kind === 'bad') return ['<b>One line needs fixing.</b> ' + esc(pv.err.slice(0, 220)), b('wb-view', '', 'Show the text').replace('data-act="wb-view"', 'data-act="wb-view" data-v="text"')];
  if (pv.kind === 'json' || pv.kind === 'tree') return ['', ''];
  if (!wbSees(pv.rig)) return ['<b>Add something the customer can see:</b> tap ' + (el ? 'a light, a motor or a gauge' : esc(wbEndWords(sk))) + '. That is how a player notices the fault.', ''];
  // An inspection with nothing wrong ("inspection: yes", no fault line) is a job as it stands: the reader decides below.
  if (pv.fault < 0 && !pv.insp) return ['<b>Now break something.</b> Tap the part you want to be the fault. Drag one part onto another to connect them.', ''];
  var r = wsRes(st);
  if (r && r.ok) {
    var v = r.v, warn = pv.fault < 0 ? '' : v.par <= 1 ? ' It is very easy: try breaking a part further from what the customer sees.' : v.par > 10 ? ' It is long: try a part nearer the outputs.' : '';
    // Make, then play at once (v94): the job opens on the bench from here, and Leave comes back to this board.
    return ['<b>' + (v.par <= 1 ? 'It plays, par ' : 'A fair job, par ') + v.par + '.</b>' + (r.doc.story ? '' : ' Say what the customer says before you share it.') + warn,
      '<span class="wb-next-acts">' + b('ws-play', '', 'Try it') + (r.doc.story ? '<button class="btn small" data-act="ws-check">Save or share</button>' : '') + '</span>'];
  }
  var e = r && r.errors && r.errors[0];
  return ['<b>Not fair yet.</b> ' + (e ? esc(String(e.msg).slice(0, 220)) : 'Check it to see why.'), b('ws-check', '', 'See why')];
}
// The board itself, or what stands in for it.
function wbBoardInner(st) {
  var pv = wbPreview(st);
  if (pv.kind === 'rig') {
    try {
      return sigBoardSVG({ rig: pv.rig, G: KS.newGame(pv.C), src: { kind: 'maker' } }, { act: true, reveal: true, sel: st.wbSel >= 0 ? 'p' + st.wbSel : '', culprit: pv.fault, culpritCls: 'bust' })
        .replace(/data-act="sig-sel"/g, 'data-act="wb-sel"');
    } catch (e) { /* drawn as the note below */ }
  }
  var say = pv.kind === 'json' ? 'This scenario is JSON. Edit it in the text view.'
    : pv.kind === 'tree' ? 'A whole machine of ' + pv.boards + ' boards, with units inside. Machines are edited in the text view; Check and play shows how it plays.'
    : pv.kind === 'empty' ? 'Your board is empty. Tap a part below, or drag it up here.'
    : pv.kind === 'thin' ? (wbSkin(st) === 'electric' ? 'The supply is in. Tap what it feeds: a wire or a switch.'
      : 'The first part is in. Tap what it feeds: ' + esc(wbChipWord(wbSkin(st), wbPalOf('wire'))) + ' or ' + esc(wbChipWord(wbSkin(st), wbPalOf('switch (on)'))) + '.')
    : 'The board cannot be drawn until that line is fixed.';
  return '<p class="wb-empty">' + say + '</p>';
}
// A part of the row by its kind words, and the word its button shows in this shop (as wbPalette draws it).
function wbPalOf(k) { return WB_PAL.filter(function (p) { return p[0] === k; })[0] || WB_PAL[0]; }
function wbChipWord(sk, P) { var w = wbWord(sk, P); return w && w.length <= 9 ? w : P[1]; }
// The buttons that end a line in this shop, as words: "Dish or Thermometer".
function wbEndWords(sk) {
  var w = [];
  WB_PAL.forEach(function (p) { if ((p[2] === 'load' || p[2] === 'meter') && wbWord(sk, p) && w.indexOf(wbChipWord(sk, p)) < 0) w.push(wbChipWord(sk, p)); });
  return w.length > 1 ? w.slice(0, -1).join(', ') + ' or ' + w[w.length - 1] : w.join('');
}
function wbSkin(st) {
  var pv = wbPreview(st);
  if (pv.rig && wbOwn(SKIN_LABEL, pv.rig.skin)) return pv.rig.skin;
  // No board yet: the shop line already says whose parts these are.
  // Every shop the reader knows (WSK.SHOPS, as src/sheet.js build picks the look), not only the one name each look has.
  var m = /^[ \t]*shop:[ \t]*(.+)$/im.exec(st.text), want = m ? m[1].replace(/\s+/g, ' ').trim().toLowerCase() : '', sk = '';
  if (want && wbOwn(WSK.SHOPS || {}, want) && wbOwn(SKIN_LABEL, WSK.SHOPS[want])) sk = WSK.SHOPS[want];
  return sk || 'electric';
}
// What this shop calls a part of the row (a pipe, a valve), when it has a short plain word for it; else the row's own.
function wbWord(sk, P) {
  if (sk === 'electric') return P[1];
  var w = '';
  try { w = String(KS.typeName(sk, P[2]) || ''); } catch (e) { w = ''; }
  // What the customer sees has two parts in the row; a shop that names two things (Motor or lamp) names one each,
  // and a shop with one word for it (Outlet, Dish) has one part there (wbPalette leaves the second out).
  if (P[2] === 'load') {
    var two = w.split(/\s*,\s*|\s+or\s+/).filter(Boolean);
    w = two.length > 1 ? two[P[0] === 'motor' ? 0 : 1] : P[0] === 'motor' ? '' : w;
    if (two.length > 1 && /^(light|lamp)$/i.test(two[0])) w = two[P[0] === 'motor' ? 1 : 0];
    w = w ? w.charAt(0).toUpperCase() + w.slice(1) : '';
    if (!w) return P[0] === 'motor' && two.length === 1 ? '' : P[1];
  }
  return w && w.length <= 16 && !/[=,;|:<>&]/.test(w) && !/ or /.test(w) ? w : P[1];
}
function wbToggle(st) {
  var v = wbView(st);
  return '<div class="wb-seg" role="group" aria-label="How to edit">' +
    '<button class="btn small' + (v === 'board' ? ' on' : '') + '" data-act="wb-view" data-v="board" aria-pressed="' + (v === 'board') + '">Board</button>' +
    '<button class="btn small' + (v === 'text' ? ' on' : '') + '" data-act="wb-view" data-v="text" aria-pressed="' + (v === 'text') + '">Text</button></div>';
}
function wbBoardHTML(st) {
  var pv = wbPreview(st), nx = wbNext(st, pv), story = /^[ \t]*story:[ \t]*\S/im.test(st.text), plain = pv.kind !== 'json';
  // The broken part is shown by its outline alone; a screen reader is told which one it is. This is the maker's own
  // board, never a job being played.
  var fp = pv.kind === 'rig' && pv.fault >= 0 && pv.rig.parts[pv.fault] ? pv.rig.parts[pv.fault] : null;
  if (fp && nx[0]) nx[0] += '<span class="sr-only"> The broken part is ' + esc(fp.n) + '.</span>';
  return '<div class="wb"><div class="actions wb-tools">' + wbToggle(st) +
    (plain ? '<button class="btn small" data-act="ws-sheet" data-k="about">Title and story' + (pv.kind === 'rig' && !story ? ' <span class="bm-dot" aria-label="none yet">!</span>' : '') + '</button>' +
      '<button class="btn small" data-act="ws-sheet" data-k="part">Add a part</button>' : '') +
    '<button class="btn small quiet" data-act="ws-check"' + (st.text.trim() ? '' : ' disabled') + '>Check it</button></div>' +
    '<div class="bm-board wb-board skin-' + esc(wbSkin(st)) + '">' + wbMarkCur(st, pv, wbBoardInner(st)) + '</div>' + wbPalette(st, pv) +
    (nx[0] ? '<div class="wb-next" role="status"><p>' + nx[0] + '</p>' + nx[1] + '</div>' : '') + '</div>';
}
// In the text view on a wide screen, the board stands beside the text and follows it as you type.
function wbSideHTML(st) { return '<div class="bm-board wb-board wb-side skin-' + esc(wbSkin(st)) + '" id="wb-live" aria-label="The board, as the text stands">' + wbBoardInner(st) + '</div>'; }
var wbLiveT = 0;
function wbLiveSoon() {
  if (typeof document === 'undefined' || !document.getElementById || typeof setTimeout !== 'function') return;
  if (wbLiveT) clearTimeout(wbLiveT);
  wbLiveT = setTimeout(function () {
    wbLiveT = 0;
    var el = document.getElementById('wb-live'), st = wsState();
    if (!el || app.screen !== 'write') return;
    el.innerHTML = wbBoardInner(st);
    el.className = 'bm-board wb-board wb-side skin-' + wbSkin(st);
  }, 350);
}

/* ---------- the part sheet ---------- */
function wbPartSheet(st) {
  var pv = wbPreview(st), p = pv.rig.parts[st.wbSel], i = st.wbSel, sk = pv.rig.skin, h = '';
  h += '<div class="field bm-rename"><label for="wb-label">Its name</label><span class="bm-rename-row"><input id="wb-label" maxlength="16" value="' + esc(typeof st.wbLab === 'string' ? st.wbLab : p.n) + '">' +
    '<button class="btn small" data-act="wb-rename">Rename</button></span></div>';
  var list = wbFaults(st, pv, i);
  if (list.length) {
    h += '<p class="muted wb-sub">Break it one way. Par is the fewest tests that prove it.</p><div class="rx-faults" role="group" aria-label="Ways it can fail">';
    list.forEach(function (e) {
      var now = pv.fault === i && wbSameHow(st, e), why = e.ok ? (e.par <= 1 ? 'too easy: par ' + e.par : 'par ' + e.par) : 'not fair here';
      h += '<button class="btn rx-fault' + (now ? ' on' : '') + '" data-act="wb-fault" data-m="' + e.m + '"' + (e.ok ? '' : ' aria-disabled="true"') + ' aria-pressed="' + now + '"><b>' + esc(sigModeName(sk, e.m, p)) + '</b><span>' + why + '</span></button>';
    });
    h += '</div>';
  } else h += '<p class="muted">This part cannot be the fault.</p>';
  if (p.t === 'switch') h += '<div class="bm-port"><b>Starts ' + (p.on ? 'on' : 'off') + '</b> <button class="btn small" data-act="wb-switch">Start it ' + (p.on ? 'off' : 'on') + '</button></div>';
  h += '<div class="actions wb-part-acts">' + (wbEnd(p) ? '' : '<button class="btn small tool" data-act="wb-here">Build from here</button>') + '<button class="btn small" data-act="wb-after">Add a part after it</button><button class="btn small quiet" data-act="wb-drop">Take it out</button></div>';
  return fitSheet('wb-unpick', sigPN(pv.rig, p.n), h, 'bm-block-sheet rx-part-sheet wb-part-sheet');
}
// Whether the fault line already says this way of failing (the words the reader would map to the same mode).
function wbSameHow(st, e) {
  var m = /^[ \t]*fault:[ \t]*[^,\n]*,[ \t]*(.*)$/im.exec(st.text), how = m ? m[1].trim().toLowerCase() : '';
  if (!how) return false;
  if (how === e.word.toLowerCase() || how === String(KS.MODES[e.m])) return true;
  var name = KS.MODES[e.m];
  return wbOwn(WSK.FAULTS, name) && WSK.FAULTS[name].indexOf(how) >= 0;
}

/* ---------- edits to the text, each a whole line ---------- */
// Every mention of a part's name on the lines that name parts (part lines, boxes, in, out, fault), never the story
// or a note after "--".
function wsRenamePart(text, from, to) {
  // The name as one whole item (wsNameRe), so Switch never renames the end of Door switch. Part lines count
  // indented or not, as the reader takes them.
  var re = wsNameRe(from, 'gi'), names = wsNames(text);
  return String(text).split('\n').map(function (ln) {
    if (!/^\s+\S/.test(ln) && !/^(fault|box\s[^:]*|in|out):/i.test(ln) && !wsPartName(ln)) return ln;
    var dd = ln.indexOf(' -- '), head = dd >= 0 ? ln.slice(0, dd) : ln, tail = dd >= 0 ? ln.slice(dd) : '';
    // On a part's own line the words that say what it is are left alone (v95): a fuse called Fuse stays a fuse.
    // A longer name that holds this one ("Salt and lemon" for Salt) is another part: it is left as it is.
    var sub = function (s) {
      var sp = wsLongSpans(s, from, names);
      return s.replace(re, function (all, pre, off) { var at = off + pre.length; return sp.some(function (x) { return at >= x[0] && at < x[1]; }) ? all : pre + to; });
    }, eq = /^\s+\S/.test(head) || wsPartName(head) ? head.indexOf('=') : -1;
    if (eq < 0) return sub(head) + tail;
    var after = head.slice(eq + 1), k = after.search(/,\s*fed by\b|;/i), kind = k < 0 ? after : after.slice(0, k), rest = k < 0 ? '' : after.slice(k);
    return sub(head.slice(0, eq + 1)).replace(/=$/, '') + '=' + kind + sub(rest) + tail;
  }).join('\n');
}
// The line of the part called name: its index, or -1.
function wsPartLine(L, name) {
  var re = new RegExp('^\\s*' + wbReEsc(name) + '\\s*=', 'i'), at = -1;
  L.forEach(function (ln, i) { if (at < 0 && re.test(ln)) at = i; });
  return at;
}
// Sets a switch's (on) or (off) on its line.
function wsSetSwitch(text, name, on) {
  var L = String(text).split('\n'), at = wsPartLine(L, name);
  if (at < 0) return text;
  var ln = L[at], cut = ln.length;
  [/,\s*fed by\b/i, /;/, / -- /].forEach(function (re) { var k = ln.search(re); if (k >= 0 && k < cut) cut = k; });
  // Only the words after "=" hold the option: a switch may be called "Pump (on)", and its name stays as it is.
  var eq = ln.slice(0, cut).indexOf('='), name0 = ln.slice(0, eq + 1), head = ln.slice(eq + 1, cut), tail = ln.slice(cut), word = on ? 'on' : 'off';
  if (/\([^)]*\b(on|off)\b[^)]*\)/i.test(head)) head = head.replace(/(\([^)]*)\b(on|off)\b([^)]*\))/i, '$1' + word + '$3');
  else head = head.replace(/\s+$/, '') + ' (' + word + ')';
  L[at] = name0 + head + tail;
  return L.join('\n');
}

/* ---------- actions ---------- */
ACT['wb-view'] = function (el) {
  var st = wsState(), v = el && el.getAttribute('data-v') === 'text' ? 'text' : 'board';
  st.view = v; st.wbSel = -1; st.wbLab = null;
  if (st.sheet && st.sheet !== 'format') st.sheet = '';
  wsTab('text'); render();
};
ACT['wb-sel'] = function (el) {
  var st = wsState(), pv = wbPreview(st), m = /^p(\d+)$/.exec(String(el && el.getAttribute('data-s') || '')), i = m ? Number(m[1]) : -1;
  if (pv.kind !== 'rig' || !(i >= 0 && i < pv.rig.parts.length)) return;
  st.wbSel = i; st.wbLab = null; st.sheet = '';
  render();
};
ACT['wb-unpick'] = function () { var st = wsState(); st.wbSel = -1; st.wbLab = null; render(); };
function wbPicked(st) { var pv = wbPreview(st); return pv.kind === 'rig' && st.wbSel >= 0 && st.wbSel < pv.rig.parts.length ? pv.rig.parts[st.wbSel] : null; }
ACT['wb-fault'] = function (el) {
  var st = wsState(), pv = wbPreview(st), p = wbPicked(st), m = Number(el && el.getAttribute('data-m'));
  if (!p) return;
  var e = wbFaults(st, pv, st.wbSel).filter(function (x) { return x.m === m; })[0];
  if (!e) return;
  if (!e.ok) { toast('Nothing on this board would tell that fault apart, so it would not be a fair job. Try another way, or add a light or gauge near it.'); return; }
  var name = p.n;
  wbPush(st);
  wsSetText(wsSetLine(st.text, 'fault', name + ', ' + e.word));
  st.wbSel = -1; st.wbLab = null;
  render();
  toast(name + ' is the fault now: ' + sigModeName(pv.rig.skin, m, p).toLowerCase() + '. Par ' + e.par + '.');
};
ON_INPUT['wb-label'] = function (t) { wsState().wbLab = String(t.value || '').slice(0, 16); };
ACT['wb-rename'] = function () {
  var st = wsState(), p = wbPicked(st);
  if (!p || typeof st.wbLab !== 'string') return;
  var to = wsClean(st.wbLab, 16), from = p.n;
  if (!to) { toast('A part needs a name.'); return; }
  if (/[=,;|:]/.test(to)) { toast('A name may not hold = , ; : or |.'); return; }
  if (/^#/.test(to)) { toast('A name may not start with #. A line that starts with # is a note.'); return; }
  if (/(^|\s)--(\s|$)/.test(to)) { toast('A name may not hold two dashes on their own. What follows them on a line is read as a note.'); return; }
  if (to === from) return;
  if (to.toLowerCase() !== from.toLowerCase() && wsNames(st.text).some(function (n) { return n.toLowerCase() === to.toLowerCase(); })) { toast('There is already a part called ' + to + '.'); return; }
  var sel = st.wbSel;
  wbPush(st);
  if (st.wbCur === from) st.wbCur = to;
  wsSetText(wsRenamePart(st.text, from, to));
  st.wbLab = null; st.wbSel = sel;
  render();
};
ACT['wb-switch'] = function () {
  var st = wsState(), p = wbPicked(st), sel = st.wbSel;
  if (!p || p.t !== 'switch') return;
  wbPush(st);
  wsSetText(wsSetSwitch(st.text, p.n, !p.on));
  st.wbSel = sel;
  render();
};
ACT['wb-after'] = function () {
  var st = wsState(), p = wbPicked(st), f = wsForm(st);
  if (!p) return;
  f.a = p.n; f.b = ''; f.name = '';
  if (f.kind === 'power source') f.kind = 'wire';
  st.wbSel = -1; st.wbLab = null; st.sheet = 'part';
  render();
};
ACT['wb-drop'] = function () {
  var st = wsState(), p = wbPicked(st);
  if (!p) return;
  var r = wsDropPart(st.text, p.n);
  if (!r.ok) { toast(r.why); return; }
  wbPush(st);
  wsSetText(r.text); st.wbSel = -1; st.wbLab = null;
  var f = wsForm(st), left = wsNames(r.text);
  if (left.indexOf(f.a) < 0) f.a = left[left.length - 1] || '';
  if (left.indexOf(f.b) < 0) f.b = '';
  render();
  toast('Took out ' + r.name + '.');
};

/* ---------- the parts row (v94): tap a part and it is on the board ----------
   The owner (2026-12-24): work on the creator, with Mario Maker as the model. What that editor does and this one
   did not: parts sit in a row under the board and one tap places one, with no form and no typing; undo is always
   there; and making and playing are one tap apart. A tapped part gets a plain name (Switch, Switch 2) the player can
   change, and goes after the part the board marks (st.wbCur, a name): the last one placed, or the one picked with
   Build from here. Something the customer sees (a light, a motor, a gauge) ends a line, so the mark stays where it
   was and three taps give three lights on one wire. Every tap is still a whole line of the text. */
var WB_PAL = [['power source', 'Supply', 'supply'], ['wire', 'Wire', 'wire'], ['switch (on)', 'Switch', 'switch'], ['fuse', 'Fuse', 'fuse'], ['relay', 'Relay', 'buffer'], ['regulator', 'Regulator', 'regulator'],
  ['filter', 'Filter', 'filter'], ['sensor', 'Sensor', 'sensor'], ['needs both', 'Both', 'and'], ['either', 'Either', 'or'], ['light', 'Light', 'load'], ['motor', 'Motor', 'load'], ['gauge', 'Gauge', 'meter']];
var WB_HIST = 30;
function wbEnd(p) { return !!p && (p.t === 'load' || p.t === 'meter'); }
// The words after "=" on a part's line say it ends a line (what the reader takes as a load or a gauge).
function wbEndLine(text, name) {
  var L = String(text).split('\n'), at = wsPartLine(L, name);
  return at >= 0 && /=\s*(light|lamp|motor|fan|heater|output|load|fixture|result|what it runs|dish|sign|device|gauge|meter|display|indicator|readout|status light)\b/i.test(L[at]);
}
// The part the next one goes after: the marked one while it is still there, else the last part that can feed another.
function wbCurName(st, text) {
  var names = wsNames(text), ok = function (n) { return !wbEndLine(text, n); };
  if (typeof st.wbCur === 'string' && names.indexOf(st.wbCur) >= 0 && ok(st.wbCur)) return st.wbCur;
  for (var i = names.length - 1; i >= 0; i--) if (ok(names[i])) return names[i];
  return '';
}
// A step Undo can take back: the text as it was and, beside it (st.histCur, the same length), the mark for where the
// next part went, so Undo puts the mark back too. A list that has lost step with the texts (typing empties them) starts over.
function wbPushStep(st, text, cur) {
  var h = Array.isArray(st.hist) ? st.hist : [], c = Array.isArray(st.histCur) && st.histCur.length === h.length ? st.histCur : h.map(function () { return null; });
  st.hist = h.slice(-(WB_HIST - 1)).concat([text]);
  st.histCur = c.slice(-(WB_HIST - 1)).concat([typeof cur === 'string' ? cur : null]);
}
function wbPush(st) { wbPushStep(st, st.text, st.wbCur); }
// A step that was refused comes off again, with its mark.
function wbDropStep(st) { var had = Array.isArray(st.histCur) && st.histCur.length === st.hist.length; st.hist.pop(); if (had) st.histCur.pop(); }
function wbFreeName(names, base) {
  // A tile holds 16 characters (LIMITS2.label): a long word gives up its last letters to the number, so the second
  // Circuit breaker is "Circuit breake 2", a name the reader takes (and the player can rename on its sheet).
  var low = names.map(function (n) { return n.toLowerCase(); }), n = base, i = 2, max = Number(KS.LIMITS2 && KS.LIMITS2.label) || 16;
  while (low.indexOf(n.toLowerCase()) >= 0 && i < 400) { var tail = ' ' + (i++); n = (base.length + tail.length > max ? base.slice(0, max - tail.length).replace(/\s+$/, '') : base) + tail; }
  return n;
}
// The board's drawing with the marked part flagged, so the stylesheet can ring it.
function wbMarkCur(st, pv, svg) {
  if (pv.kind !== 'rig') return svg;
  var cur = wbCurName(st, st.text), at = -1;
  pv.rig.parts.forEach(function (p, i) { if (at < 0 && p.n === cur) at = i; });
  return at < 0 ? svg : svg.replace(new RegExp('data-s="p' + at + '"'), 'data-s="p' + at + '" data-cur="1"');
}
function wbPalette(st, pv) {
  if (pv.kind === 'json' || pv.kind === 'tree') return '';
  var sk = wbSkin(st), cur = wbCurName(st, st.text), n = Array.isArray(st.hist) ? st.hist.length : 0;
  var h = '<div class="wb-pal" role="group" aria-label="Parts. Tap one to put it on the board' + (cur ? ', after ' + esc(cur) : '') + '">';
  WB_PAL.forEach(function (p) {
    if (!wbWord(sk, p)) return;
    var ic = '';
    try { ic = sigPartIcon(p[2], true, 0, sk, { n: p[1], t: p[2], on: 1, i: [] }) || ''; } catch (e) { ic = ''; }
    h += '<button class="wb-chip' + (!cur && p[0] === 'power source' ? ' first' : '') + '" data-act="wb-put" data-k="' + p[0] + '" aria-label="' + esc(wbWord(sk, p)) + '"><svg class="wb-ic" viewBox="-24 -20 48 40" aria-hidden="true">' + ic + '</svg><span>' + esc(wbWord(sk, p).length <= 9 ? wbWord(sk, p) : p[1]) + '</span></button>';
  });
  return h + '<button class="wb-chip wb-undo" data-act="wb-undo"' + (n ? '' : ' disabled') + '><svg class="wb-ic" viewBox="-24 -20 48 40" aria-hidden="true"><path class="gl" d="M-8 -8 L-15 -1 L-8 6 M-15 -1 H6 A9 9 0 0 1 6 15 H-4"/></svg><span>Undo</span></button></div>';
}
ACT['wb-put'] = function (el) {
  var st = wsState(), k = el && el.getAttribute('data-k'), P = WB_PAL.filter(function (p) { return p[0] === k; })[0], pv0 = wbPreview(st);
  if (!P || pv0.kind === 'json' || pv0.kind === 'tree') return;
  var before = st.text, cur0 = st.wbCur, text = st.text.trim() ? st.text : WS_BLANK, names = wsNames(text), supply = P[0] === 'power source';
  // Dropped on a part (data-on, v95): it goes after that one.
  var on = /^p(\d+)$/.exec(String(el.getAttribute('data-on') || '')), tp = on && pv0.kind === 'rig' ? pv0.rig.parts[Number(on[1])] : null;
  if (tp && !wbEnd(tp)) st.wbCur = tp.n;
  if (names.length >= 24) { toast('That is a full board. Take a part out, or make a unit of some in the text view.'); return; }
  // Nothing on the board yet: whatever was tapped, the line starts at a supply.
  var sk = wbSkin(st), sup0 = wbWord(sk, WB_PAL[0]);
  if (!wbWord(sk, P)) return;
  if (!supply && !names.length) { text = wsAddPart(text, '  ' + sup0 + ' = power source'); names = wsNames(text); st.wbCur = sup0; }
  var feed = supply ? '' : wbCurName(st, text), name = wbFreeName(names, wbWord(sk, P));
  // Dropped on the near side of a part (data-side before, v96): it goes into the line just before that part.
  var into = '';
  if (!supply && tp && el.getAttribute('data-side') === 'before' && tp.t !== 'supply' && tp.t !== 'clock') {
    var L0 = text.split('\n'), a0 = wsPartLine(L0, tp.n), s0 = a0 >= 0 ? wsFeedSpan(L0[a0], names) : null;
    if (P[2] === 'load' || P[2] === 'meter') { toast(wbChipWord(sk, P) + ' ends a line, so it cannot go in front of ' + tp.n + '.'); return; }
    if (s0 && s0.list.length === 1 && names.indexOf(s0.list[0]) >= 0) { feed = s0.list[0]; into = tp.n; }
  }
  if (!supply && !feed) { toast('Tap ' + wbChipWord(sk, WB_PAL[0]) + ' first: every line starts at one.'); return; }
  text = wsAddPart(text, '  ' + name + ' = ' + P[0] + (feed ? ', fed by ' + feed : ''));
  if (into) text = wsSetFeeds(text, into, [name]);
  wbPushStep(st, before, cur0);
  wsSetText(text);
  if (wbPreview(st).kind === 'bad') {   // a line the reader refuses is taken back, with its reason
    var why = wbPreview(st).err;
    wbDropStep(st); wsSetText(before); render();
    toast(why ? String(why).slice(0, 200) : wbChipWord(sk, P) + ' cannot go there.');
    return;
  }
  if (!(P[2] === 'load' || P[2] === 'meter')) st.wbCur = name;
  else if (feed) st.wbCur = feed;
  st.wbSel = -1; st.sheet = '';
  try { sfx.flip(); } catch (e) { /* no sound here */ }
  render();
};
ACT['wb-undo'] = function () {
  var st = wsState();
  if (!Array.isArray(st.hist) || !st.hist.length) return;
  var marked = Array.isArray(st.histCur) && st.histCur.length === st.hist.length, t = st.hist.pop(), c = marked ? st.histCur.pop() : null;
  wsSetText(typeof t === 'string' ? t : '');
  if (marked && typeof c === 'string') st.wbCur = c;   // the mark as it was before that step (Build from here)
  st.wbSel = -1; st.wbLab = null; st.sheet = '';
  try { sfx.swap(); } catch (e) { /* no sound here */ }
  render();
};
// Build from here: the next parts tapped go after this one.
ACT['wb-here'] = function () {
  var st = wsState(), p = wbPicked(st);
  if (!p || wbEnd(p)) return;
  st.wbCur = p.n; st.wbSel = -1; st.wbLab = null;
  render();
  toast('The next part you tap goes after ' + p.n + '.');
};
/* ---------- drag, drop and connect (v95) ----------
   The owner (2026-12-24): a simple make-your-own where they drag and drop, connect things and label them.
     - drag a part from the row onto the board: dropped on a part it goes after that part, anywhere else after the
       marked one (a tap still does that)
     - drag one part of the board onto another: the first now feeds the second. A part that joins feeds (Both,
       Either) takes it as one more feed; any other part has one feed, so it is moved to the new one
     - tap a part: its name is the first thing on its sheet
   The drag is a layer over the same two actions a test can press: wb-put (data-on) and wb-link (data-a, data-b). */
// The feeds a part's line names: { s, e, list } (where the list sits in the line), or null when it has none.
// With the board's names it splits as the reader does (src/sheet.js resolveFeeds): a whole item that is a name is one
// feed ("Salt and lemon"), and "A and B" is two only when both are names.
function wsFeedSpan(ln, names) {
  var m = /,\s*fed by\s+/i.exec(ln);
  if (!m) return null;
  var s = m.index + m[0].length, e = ln.length;
  [/;/, / -- /, /\s{6,}\S/].forEach(function (re) { var k = ln.slice(s).search(re); if (k >= 0 && s + k < e) e = s + k; });
  if (!Array.isArray(names)) return { s: s, e: e, list: ln.slice(s, e).split(/\s*,\s*|\s+and\s+/i).map(function (x) { return x.trim(); }).filter(Boolean) };
  var low = names.map(function (n) { return String(n).toLowerCase(); }), list = [];
  ln.slice(s, e).split(',').forEach(function (chunk) {
    var c = chunk.trim(), bits;
    if (!c) return;
    if (low.indexOf(c.toLowerCase()) >= 0) { list.push(c); return; }
    bits = c.split(/\s+and\s+/i).map(function (x) { return x.trim(); }).filter(Boolean);
    if (bits.length > 1 && bits.every(function (x) { return low.indexOf(x.toLowerCase()) >= 0; })) list = list.concat(bits);
    else list.push(c);
  });
  return { s: s, e: e, list: list };
}
function wsSetFeeds(text, name, list) {
  var L = String(text).split('\n'), at = wsPartLine(L, name);
  if (at < 0) return text;
  var ln = L[at], sp = wsFeedSpan(ln);
  if (sp) L[at] = ln.slice(0, sp.s) + list.join(', ') + ln.slice(sp.e);
  else {
    var cut = ln.length;
    [/;/, / -- /].forEach(function (re) { var k = ln.search(re); if (k >= 0 && k < cut) cut = k; });
    L[at] = ln.slice(0, cut).replace(/\s+$/, '') + ', fed by ' + list.join(', ') + ln.slice(cut);
  }
  return L.join('\n');
}
var WB_JOINS = { and: 1, or: 1, nand: 1, nor: 1, xor: 1 };
ACT['wb-link'] = function (el) {
  var st = wsState(), pv = wbPreview(st);
  if (pv.kind !== 'rig' || !el) return;
  var ma = /^p(\d+)$/.exec(String(el.getAttribute('data-a') || '')), mb = /^p(\d+)$/.exec(String(el.getAttribute('data-b') || ''));
  var A = ma ? pv.rig.parts[Number(ma[1])] : null, B = mb ? pv.rig.parts[Number(mb[1])] : null;
  if (!A || !B || A === B) return;
  if (wbEnd(A)) { toast(A.n + ' ends its line: it cannot feed another part. Drag from the part before it.'); return; }
  if (B.t === 'supply' || B.t === 'clock') { toast(B.n + ' is where it starts. Nothing feeds it.'); return; }
  var L = String(st.text).split('\n'), at = wsPartLine(L, B.n), sp = at >= 0 ? wsFeedSpan(L[at], wsNames(st.text)) : null, have = sp ? sp.list : [];
  if (at < 0) return;
  if (have.some(function (n) { return n.toLowerCase() === A.n.toLowerCase(); })) {
    // Dragged again onto a join with another feed left: that connection comes off (v96).
    if (!(wbOwn(WB_JOINS, B.t) && have.length > 1)) { toast(A.n + ' already feeds ' + B.n + '.'); return; }
    wbPush(st);
    wsSetText(wsSetFeeds(st.text, B.n, have.filter(function (n) { return n.toLowerCase() !== A.n.toLowerCase(); })));
    st.wbSel = -1; render();
    toast(A.n + ' no longer feeds ' + B.n + '.');
    return;
  }
  // A join takes as many feeds as the engine allows its kind (four for Both and Either, two for a two-way). A full
  // one is left as it is: one more must never replace the feeds it has.
  var join = wbOwn(WB_JOINS, B.t), most = join ? Number(KS.INSMAX && KS.INSMAX[B.t]) || 2 : 1, before = st.text;
  if (join && have.length >= most) { toast(B.n + ' has ' + have.length + ' feeds, the most it takes. Drag one of them onto it again to take that one off first.'); return; }
  wbPush(st);
  wsSetText(wsSetFeeds(st.text, B.n, join ? have.concat([A.n]) : [A.n]));
  var now = wbPreview(st);
  if (now.kind !== 'rig') {   // a circle, or a line the reader refuses: taken back, with the reason
    var why = now.err;
    wbDropStep(st); wsSetText(before); render();
    toast(why ? String(why).slice(0, 200) : 'Those two cannot be connected that way.');
    return;
  }
  st.wbSel = -1; st.sheet = '';
  try { sfx.flip(); } catch (e) { /* no sound here */ }
  render();
  toast(join ? B.n + ' is fed by ' + A.n + ' too now.' : B.n + ' is fed by ' + A.n + ' now.');
};
var wbDrag = null, wbDragEnd = 0;
function wbFake(o) { return { getAttribute: function (k) { return wbOwn(o, k) ? o[k] : null; } }; }
function wbDragTarget(x, y) {
  var e = document.elementFromPoint ? document.elementFromPoint(x, y) : null, part = e && e.closest ? e.closest('.wb-board [data-act="wb-sel"]') : null, side = 'after';
  if (part && part.getBoundingClientRect) { var r = part.getBoundingClientRect(); if (x < r.left + r.width * 0.42) side = 'before'; }
  return { part: part, side: side, board: !!(e && e.closest && e.closest('.wb-board')), row: !!(e && e.closest && e.closest('.wb-pal')) };
}
function wbPartWord(el) { return String(el && el.getAttribute('aria-label') || '').split(',')[0]; }
// Whether a part of the row let go on the near side of board part s ("p3") goes in before it, by the rule wb-put
// itself uses: the part is no start of a line and has exactly one feed. Never by the words on its label, which are
// the shop's own (Battery, Pantry) and the player's.
function wbGoesBefore(s) {
  try {
    var st = wsState(), pv = wbPreview(st), m = /^p(\d+)$/.exec(String(s || '')), tp = m && pv.kind === 'rig' ? pv.rig.parts[Number(m[1])] : null;
    if (!tp || tp.t === 'supply' || tp.t === 'clock') return false;
    var names = wsNames(st.text), L = st.text.split('\n'), a = wsPartLine(L, tp.n), sp = a >= 0 ? wsFeedSpan(L[a], names) : null;
    return !!(sp && sp.list.length === 1 && names.indexOf(sp.list[0]) >= 0);
  } catch (e) { return false; }
}
function wbDragStop() {
  var d = wbDrag;
  wbDrag = null;
  if (!d) return null;
  if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
  if (d.over && d.over.removeAttribute) d.over.removeAttribute('data-drop');
  return d;
}
if (typeof document !== 'undefined' && document.addEventListener && document.createElement) {
  document.addEventListener('pointerdown', function (ev) {
    wbDragEnd = 0;   // a new press is a new tap: only the click the drag itself leaves behind is stopped
    if (app.screen !== 'write' || ev.button > 0 || !ev.target || !ev.target.closest) return;
    var t = ev.target.closest('.wb-chip[data-act="wb-put"], .wb-board [data-act="wb-sel"]');
    wbDragStop();
    if (t) wbDrag = { el: t, chip: t.getAttribute('data-act') === 'wb-put', x: ev.clientX, y: ev.clientY, id: ev.pointerId, on: false, ghost: null, over: null };
  });
  document.addEventListener('pointermove', function (ev) {
    var d = wbDrag;
    if (!d || ev.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.abs(ev.clientX - d.x) + Math.abs(ev.clientY - d.y) < 12) return;
      d.on = true;
      d.ghost = document.createElement('div');
      d.ghost.className = 'wb-ghost';
      d.word = wbPartWord(d.el) || (d.el.textContent || '').trim();
      document.body.appendChild(d.ghost);
    }
    d.ghost.style.transform = 'translate(' + Math.round(ev.clientX) + 'px,' + Math.round(ev.clientY) + 'px) translate(-50%, -130%)';
    var tg = wbDragTarget(ev.clientX, ev.clientY), o = tg.part;
    if (o === d.el) o = null;
    // The tag under the finger says what letting go will do.
    var say = d.word;
    if (d.chip && o) say = d.word + (tg.side === 'before' && wbGoesBefore(o.getAttribute('data-s')) ? ' before ' : ' after ') + wbPartWord(o);
    else if (!d.chip && o) say = d.word + ' feeds ' + wbPartWord(o);
    else if (!d.chip && tg.row) say = 'Take out ' + d.word;
    if (d.ghost.textContent !== say) d.ghost.textContent = say;
    if (o !== d.over) { if (d.over) d.over.removeAttribute('data-drop'); if (o) o.setAttribute('data-drop', '1'); d.over = o; }
  });
  document.addEventListener('pointerup', function (ev) {
    var d = wbDrag;
    if (!d || ev.pointerId !== d.id) return;
    wbDragStop();
    if (!d.on) return;
    wbDragEnd = Date.now();
    var t = wbDragTarget(ev.clientX, ev.clientY), s = t.part && t.part !== d.el ? t.part.getAttribute('data-s') : '';
    if (d.chip) { if (t.board) ACT['wb-put'](wbFake({ 'data-k': d.el.getAttribute('data-k'), 'data-on': s || '', 'data-side': s ? t.side : '' })); }
    else if (s) ACT['wb-link'](wbFake({ 'data-a': d.el.getAttribute('data-s'), 'data-b': s }));
    else if (t.row) ACT['wb-bin'](wbFake({ 'data-s': d.el.getAttribute('data-s') }));
  });
  document.addEventListener('pointercancel', function () { wbDragStop(); });
  // The click a finished drag leaves behind must not also tap what is under it.
  document.addEventListener('click', function (ev) { if (Date.now() - wbDragEnd < 400) { ev.stopPropagation(); ev.preventDefault(); } }, true);
}
// A part dragged off the board onto the parts row is taken out (v96), under the same rule as Take it out.
ACT['wb-bin'] = function (el) {
  var st = wsState(), pv = wbPreview(st), m = /^p(\d+)$/.exec(String(el && el.getAttribute('data-s') || '')), p = m && pv.kind === 'rig' ? pv.rig.parts[Number(m[1])] : null;
  if (!p) return;
  var r = wsDropPart(st.text, p.n);
  if (!r.ok) { toast(r.why.replace(' Change that line in the text first.', ' Take out what it feeds first, or connect that to another part.')); return; }
  wbPush(st);
  wsSetText(r.text); st.wbSel = -1; st.wbLab = null;
  try { sfx.swap(); } catch (e) { /* no sound here */ }
  render();
  toast('Took out ' + r.name + '.');
};