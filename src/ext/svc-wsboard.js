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
  delete r0.inspect;
  KS.modesFor(p.t, pv.rig, (p.i || []).length).forEach(function (m) {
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
  if (pv.kind === 'empty') return ['<b>Start with where it comes from:</b> tap Supply below. Each part you tap goes on the board.', ''];
  if (pv.kind === 'thin') return ['<b>Now add what it feeds:</b> tap a wire, a switch, then something the customer can see, like a light.', ''];
  if (pv.kind === 'bad') return ['<b>One line needs fixing.</b> ' + esc(pv.err.slice(0, 220)), b('wb-view', '', 'Show the text').replace('data-act="wb-view"', 'data-act="wb-view" data-v="text"')];
  if (pv.kind === 'json' || pv.kind === 'tree') return ['', ''];
  if (!wbSees(pv.rig)) return ['<b>Add something the customer can see:</b> tap a light, a motor or a gauge. That is how a player notices the fault.', ''];
  if (pv.fault < 0) return ['<b>Now break something.</b> Tap the part you want to be the fault.', ''];
  var r = wsRes(st);
  if (r && r.ok) {
    var v = r.v, warn = v.par <= 1 ? ' It is very easy: try breaking a part further from what the customer sees.' : v.par > 10 ? ' It is long: try a part nearer the outputs.' : '';
    // Make, then play at once (v94): the job opens on the bench from here, and Leave comes back to this board.
    return ['<b>' + (v.par <= 1 ? 'It plays, par ' : 'A fair job, par ') + v.par + '.</b>' + (r.doc.story ? '' : ' Say what the customer says before you share it.') + warn, b('ws-play', '', 'Try it')];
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
    : pv.kind === 'empty' ? 'Your board is empty. Tap a part below and it appears here.'
    : pv.kind === 'thin' ? 'The supply is in. Tap what it feeds: a wire or a switch.'
    : 'The board cannot be drawn until that line is fixed.';
  return '<p class="wb-empty">' + say + '</p>';
}
function wbSkin(st) { var pv = wbPreview(st); return pv.rig && wbOwn(SKIN_LABEL, pv.rig.skin) ? pv.rig.skin : 'electric'; }
function wbToggle(st) {
  var v = wbView(st);
  return '<div class="wb-seg" role="group" aria-label="How to edit">' +
    '<button class="btn small' + (v === 'board' ? ' on' : '') + '" data-act="wb-view" data-v="board" aria-pressed="' + (v === 'board') + '">Board</button>' +
    '<button class="btn small' + (v === 'text' ? ' on' : '') + '" data-act="wb-view" data-v="text" aria-pressed="' + (v === 'text') + '">Text</button></div>';
}
function wbBoardHTML(st) {
  var pv = wbPreview(st), nx = wbNext(st, pv), story = /^story:[ \t]*\S/im.test(st.text), plain = pv.kind !== 'json';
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
  var list = wbFaults(st, pv, i);
  if (list.length) {
    h += '<p class="muted wb-sub">Break it one way. Par is the fewest tests that prove it.</p><div class="rx-faults" role="group" aria-label="Ways it can fail">';
    list.forEach(function (e) {
      var now = pv.fault === i && wbSameHow(st, e), why = e.ok ? (e.par <= 1 ? 'too easy: par ' + e.par : 'par ' + e.par) : 'not fair here';
      h += '<button class="btn rx-fault' + (now ? ' on' : '') + '" data-act="wb-fault" data-m="' + e.m + '"' + (e.ok ? '' : ' aria-disabled="true"') + ' aria-pressed="' + now + '"><b>' + esc(sigModeName(sk, e.m, p)) + '</b><span>' + why + '</span></button>';
    });
    h += '</div>';
  } else h += '<p class="muted">This part cannot be the fault.</p>';
  h += '<div class="field bm-rename"><label for="wb-label">Its name</label><span class="bm-rename-row"><input id="wb-label" maxlength="16" value="' + esc(typeof st.wbLab === 'string' ? st.wbLab : p.n) + '">' +
    '<button class="btn small" data-act="wb-rename">Rename</button></span></div>';
  if (p.t === 'switch') h += '<div class="bm-port"><b>Starts ' + (p.on ? 'on' : 'off') + '</b> <button class="btn small" data-act="wb-switch">Start it ' + (p.on ? 'off' : 'on') + '</button></div>';
  h += '<div class="actions wb-part-acts">' + (wbEnd(p) ? '' : '<button class="btn small tool" data-act="wb-here">Build from here</button>') + '<button class="btn small" data-act="wb-after">Add a part after it</button><button class="btn small quiet" data-act="wb-drop">Take it out</button></div>';
  return fitSheet('wb-unpick', sigPN(pv.rig, p.n), h, 'bm-block-sheet rx-part-sheet wb-part-sheet');
}
// Whether the fault line already says this way of failing (the words the reader would map to the same mode).
function wbSameHow(st, e) {
  var m = /^fault:[ \t]*[^,\n]*,[ \t]*(.*)$/im.exec(st.text), how = m ? m[1].trim().toLowerCase() : '';
  if (!how) return false;
  if (how === e.word.toLowerCase() || how === String(KS.MODES[e.m])) return true;
  var name = KS.MODES[e.m];
  return wbOwn(WSK.FAULTS, name) && WSK.FAULTS[name].indexOf(how) >= 0;
}

/* ---------- edits to the text, each a whole line ---------- */
// Every mention of a part's name on the lines that name parts (part lines, boxes, in, out, fault), never the story
// or a note after "--".
function wsRenamePart(text, from, to) {
  var re = new RegExp('(^|[\\s,=>:])' + wbReEsc(from) + '(?=\\s*(,|$|\\(|=|;)|\\s+(and|or)\\b|\\s+--)', 'gi');
  return String(text).split('\n').map(function (ln) {
    if (!/^\s+\S/.test(ln) && !/^(fault|box\s[^:]*|in|out):/i.test(ln)) return ln;
    var dd = ln.indexOf(' -- '), head = dd >= 0 ? ln.slice(0, dd) : ln, tail = dd >= 0 ? ln.slice(dd) : '';
    return head.replace(re, function (all, pre) { return pre + to; }) + tail;
  }).join('\n');
}
// The line of the part called name: its index, or -1.
function wsPartLine(L, name) {
  var re = new RegExp('^\\s+' + wbReEsc(name) + '\\s*=', 'i'), at = -1;
  L.forEach(function (ln, i) { if (at < 0 && re.test(ln)) at = i; });
  return at;
}
// Sets a switch's (on) or (off) on its line.
function wsSetSwitch(text, name, on) {
  var L = String(text).split('\n'), at = wsPartLine(L, name);
  if (at < 0) return text;
  var ln = L[at], cut = ln.length;
  [/,\s*fed by\b/i, /;/, / -- /].forEach(function (re) { var k = ln.search(re); if (k >= 0 && k < cut) cut = k; });
  var head = ln.slice(0, cut), tail = ln.slice(cut), word = on ? 'on' : 'off';
  if (/\([^)]*\b(on|off)\b[^)]*\)/i.test(head)) head = head.replace(/(\([^)]*)\b(on|off)\b([^)]*\))/i, '$1' + word + '$3');
  else head = head.replace(/\s+$/, '') + ' (' + word + ')';
  L[at] = head + tail;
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
  ['filter', 'Filter', 'filter'], ['sensor', 'Sensor', 'sensor'], ['light', 'Light', 'load'], ['motor', 'Motor', 'load'], ['gauge', 'Gauge', 'meter']];
var WB_HIST = 30;
function wbEnd(p) { return !!p && (p.t === 'load' || p.t === 'meter'); }
// The words after "=" on a part's line say it ends a line (what the reader takes as a load or a gauge).
function wbEndLine(text, name) {
  var L = String(text).split('\n'), at = wsPartLine(L, name);
  return at >= 0 && /=\s*(light|lamp|motor|fan|heater|output|load|fixture|result|dish|sign|device|gauge|meter|display|indicator|readout|status light)\b/i.test(L[at]);
}
// The part the next one goes after: the marked one while it is still there, else the last part that can feed another.
function wbCurName(st, text) {
  var names = wsNames(text), ok = function (n) { return !wbEndLine(text, n); };
  if (typeof st.wbCur === 'string' && names.indexOf(st.wbCur) >= 0 && ok(st.wbCur)) return st.wbCur;
  for (var i = names.length - 1; i >= 0; i--) if (ok(names[i])) return names[i];
  return '';
}
function wbPush(st) { st.hist = (Array.isArray(st.hist) ? st.hist : []).slice(-(WB_HIST - 1)).concat([st.text]); }
function wbFreeName(names, base) {
  var low = names.map(function (n) { return n.toLowerCase(); }), n = base, i = 2;
  while (low.indexOf(n.toLowerCase()) >= 0 && i < 400) n = base + ' ' + (i++);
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
    var ic = '';
    try { ic = sigPartIcon(p[2], true, 0, sk, { n: p[1], t: p[2], on: 1, i: [] }) || ''; } catch (e) { ic = ''; }
    h += '<button class="wb-chip' + (!cur && p[0] === 'power source' ? ' first' : '') + '" data-act="wb-put" data-k="' + p[0] + '"><svg class="wb-ic" viewBox="-24 -20 48 40" aria-hidden="true">' + ic + '</svg><span>' + p[1] + '</span></button>';
  });
  return h + '<button class="wb-chip wb-undo" data-act="wb-undo"' + (n ? '' : ' disabled') + '><svg class="wb-ic" viewBox="-24 -20 48 40" aria-hidden="true"><path class="gl" d="M-8 -8 L-15 -1 L-8 6 M-15 -1 H6 A9 9 0 0 1 6 15 H-4"/></svg><span>Undo</span></button></div>';
}
ACT['wb-put'] = function (el) {
  var st = wsState(), k = el && el.getAttribute('data-k'), P = WB_PAL.filter(function (p) { return p[0] === k; })[0], pv0 = wbPreview(st);
  if (!P || pv0.kind === 'json' || pv0.kind === 'tree') return;
  var before = st.text, text = st.text.trim() ? st.text : WS_BLANK, names = wsNames(text), supply = P[0] === 'power source';
  if (names.length >= 24) { toast('That is a full board. Take a part out, or make a unit of some in the text view.'); return; }
  // Nothing on the board yet: whatever was tapped, the line starts at a supply.
  if (!supply && !names.length) { text = wsAddPart(text, '  Supply = power source'); names = wsNames(text); st.wbCur = 'Supply'; }
  var feed = supply ? '' : wbCurName(st, text), name = wbFreeName(names, P[1]);
  if (!supply && !feed) { toast('Tap Supply first: every line starts at one.'); return; }
  text = wsAddPart(text, '  ' + name + ' = ' + P[0] + (feed ? ', fed by ' + feed : ''));
  st.hist = (Array.isArray(st.hist) ? st.hist : []).slice(-(WB_HIST - 1)).concat([before]);
  wsSetText(text);
  if (wbPreview(st).kind === 'bad') {   // a line the reader refuses is taken back, with its reason
    var why = wbPreview(st).err;
    st.hist.pop(); wsSetText(before); render();
    toast(why ? String(why).slice(0, 200) : P[1] + ' cannot go there.');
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
  var t = st.hist.pop();
  wsSetText(typeof t === 'string' ? t : '');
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