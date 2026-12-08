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
    var v0 = KS.validate(rig, WB_BUDGET);
    if (!v0 || !v0.C) { out.kind = 'thin'; return out; }
    out.kind = 'rig'; out.rig = rig; out.C = v0.C;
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
  if (pv.kind === 'empty') return ['<b>Start with where it comes from:</b> power, water, gas, a signal.', b('ws-sheet', 'part', 'Add the first part')];
  if (pv.kind === 'thin') return ['<b>Now add what it feeds:</b> a wire, a switch, and something the customer can see, like a light.', b('ws-sheet', 'part', 'Add a part')];
  if (pv.kind === 'bad') return ['<b>One line needs fixing.</b> ' + esc(pv.err.slice(0, 220)), b('wb-view', '', 'Show the text').replace('data-act="wb-view"', 'data-act="wb-view" data-v="text"')];
  if (pv.kind === 'json' || pv.kind === 'tree') return ['', ''];
  if (!wbSees(pv.rig)) return ['<b>Add something the customer can see:</b> a light, a motor or a gauge. That is how a player notices the fault.', b('ws-sheet', 'part', 'Add a part')];
  if (pv.fault < 0) return ['<b>Now break something.</b> Tap the part you want to be the fault.', ''];
  var r = wsRes(st);
  if (r && r.ok) {
    var v = r.v, warn = v.par <= 1 ? ' It is very easy: try breaking a part further from what the customer sees.' : v.par > 10 ? ' It is long: try a part nearer the outputs.' : '';
    if (!r.doc.story) return ['<b>Fair, par ' + v.par + '.</b> Last thing: what does the customer say?' + warn, b('ws-sheet', 'about', 'Title and story')];
    return ['<b>A fair job, par ' + v.par + '.</b>' + warn, b('ws-check', '', 'Check and play')];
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
    : pv.kind === 'empty' ? 'Your board is empty. Add the first part and it appears here.'
    : pv.kind === 'thin' ? 'Keep going: the board appears once a part has something to feed.'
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
    '<div class="bm-board wb-board skin-' + esc(wbSkin(st)) + '">' + wbBoardInner(st) + '</div>' +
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
  h += '<div class="actions wb-part-acts"><button class="btn small" data-act="wb-after">Add a part after it</button><button class="btn small quiet" data-act="wb-drop">Take it out</button></div>';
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
  wsSetText(wsRenamePart(st.text, from, to));
  st.wbLab = null; st.wbSel = sel;
  render();
};
ACT['wb-switch'] = function () {
  var st = wsState(), p = wbPicked(st), sel = st.wbSel;
  if (!p || p.t !== 'switch') return;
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
  wsSetText(r.text); st.wbSel = -1; st.wbLab = null;
  var f = wsForm(st), left = wsNames(r.text);
  if (left.indexOf(f.a) < 0) f.a = left[left.length - 1] || '';
  if (left.indexOf(f.b) < 0) f.b = '';
  render();
  toast('Took out ' + r.name + '.');
};
