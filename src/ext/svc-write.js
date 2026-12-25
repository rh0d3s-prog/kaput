/* svc-write: Write a scenario (#write, in Make). The owner (2026-12-03): Make was hard to use; let people write a
   scenario offline, by hand or with any AI, and have the game read the file. src/sheet.js is the reader; this is the
   screen around it. It replaced Build from blocks.

   Three steps, as tabs, each one screen:
     1 Start   what a scenario file is; copy the template, the whole-machine example or the AI prompt; read the format
               (topic cards that open as popups); your saved scenarios
     2 Build   the Board view (src/ext/svc-wsboard.js, the default: tap parts, break one, always a next step) or the
               Text view: a box to paste into, Open a file (read on this device, never sent anywhere), and on a computer a file
               dropped on the box
     3 Check   what the reader and the fairness check say, in plain words with the line; when it is fair: par, bill,
               Play it, Copy its code, Copy as JSON, Save it here, Share with players
   State: app.ws = { text, res, at } (res: KaputSheet.read of text, kept until the text changes).
   Saved: save.x.sheets = { v: 1, list: [{ at, title, text }] }, at most WS_MAX, read defensively.
   A scenario is text someone else may have written: it is never put on the page unescaped, it is capped in length,
   and only the engine's own sanitize and validate decide whether it can be played. */
var WSK = window.KaputSheet;
var WS_MAX = 8, WS_ERRS = 6;
function wsState() {
  if (!app.ws || typeof app.ws !== 'object') { var t0 = wsDraft(); app.ws = { text: t0, res: null, kept: t0 }; }
  var st = app.ws, d;
  if (typeof st.text !== 'string') st.text = '';
  /* st.kept is the save's draft as this screen last read or wrote it. When the save holds another one, the save was
     replaced under the screen (a progress code restored, Erase progress, another tab): the board follows the save, so
     the scenario of the save that has gone is not shown, and not written over the new save's draft on the next tap.
     A change made here and still waiting to be written stays, and is written as before. Only the view is kept. */
  if (typeof st.kept === 'string' && (d = wsDraft()) !== st.kept) {
    if (st.text === st.kept || !st.text.trim()) {
      Object.keys(st).forEach(function (k) { if (k !== 'view') delete st[k]; });
      st.text = d; st.res = null;
    }
    st.kept = d;
  }
  return st;
}
function wsSaved() {
  var x = save.x && save.x.sheets, list = x && typeof x === 'object' && Array.isArray(x.list) ? x.list : [];
  return list.filter(function (d) { return d && typeof d === 'object' && typeof d.text === 'string' && d.text.length <= WSK.MAX_TEXT; }).slice(0, WS_MAX);
}
function wsRes(st) {
  if (!st.res && st.text.trim()) { try { st.res = WSK.read(st.text); } catch (e) { st.res = { ok: false, errors: [{ line: 0, msg: 'The reader stopped on this text. Tell us what you wrote.' }] }; } }
  return st.res;
}
function wsSetText(t) { var st = wsState(); st.text = String(t || '').slice(0, WSK.MAX_TEXT + 10); st.res = null; wsDraftSoon(); }
/* The scenario being built is kept (save.x.wsdraft, v94), so a reload or a day away does not lose it. Written a moment
   after the last change, never on every key. */
function wsDraft() { var d = save.x && save.x.wsdraft, t = d && typeof d === 'object' && !Array.isArray(d) ? d.text : ''; return typeof t === 'string' && t.length <= WSK.MAX_TEXT + 10 ? t : ''; }
var wsDraftT = 0;
function wsDraftNow() {
  wsDraftT = 0;
  var st = wsState(), t = st.text;
  if (t === wsDraft()) { st.kept = t; return; }
  if (!save.x || typeof save.x !== 'object') return;
  if (t.trim()) save.x.wsdraft = { v: 1, text: t }; else delete save.x.wsdraft;
  st.kept = wsDraft();
  persist();
}
function wsDraftSoon() {
  if (typeof setTimeout !== 'function') { wsDraftNow(); return; }
  if (wsDraftT) clearTimeout(wsDraftT);
  wsDraftT = setTimeout(wsDraftNow, 700);
}
// A change still waiting on that moment is written when the page is hidden or closed (a reload, a closed tab, a phone
// that puts the page away), so the last step is kept too.
function wsDraftFlush() {
  if (!wsDraftT) return;
  try { if (typeof clearTimeout === 'function') clearTimeout(wsDraftT); wsDraftNow(); } catch (e) { /* nothing more can be done here */ }
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('pagehide', wsDraftFlush);
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') wsDraftFlush(); });
/* The format, as topic cards that open as popups (never a scrolling box of prose). SPEC is paragraphs, each opened by
   its heading in capitals. A paragraph of many lines becomes several cards of WS_TOPIC_LINES lines, and a line of the
   shape "  word    what it does" is drawn as a term and its meaning, so nothing depends on a fixed-width font. */
var WS_TOPIC_LINES = 5;
// A short window (a 360x640 phone) takes three lines a card: five of the longest ran 138px past the sheet.
function wsTopicLines() { var h = typeof window !== 'undefined' && Number(window.innerHeight); return h > 0 && h < 761 ? 3 : WS_TOPIC_LINES; }
function wsTopics() {
  var out = [], per = wsTopicLines();
  WSK.SPEC.split('\n\n').slice(1).forEach(function (para, i) {
    var m = /^([A-Z][A-Z ]+[A-Z])[.,:]?\s*/.exec(para), head = m ? m[1] : 'The format', rest = (m ? para.slice(m[0].length) : para).split('\n');
    var title = head.charAt(0) + head.slice(1).toLowerCase(), lead = rest[0].trim(), lines = rest.slice(1), pages = Math.max(1, Math.ceil(lines.length / per));
    for (var p = 0; p < pages; p++) {
      var body = '<p class="ws-lead">' + esc(lead.charAt(0).toUpperCase() + lead.slice(1)) + '</p><dl class="ws-dl">';
      lines.slice(p * per, (p + 1) * per).forEach(function (ln) {
        var d = /^\s*(\S.*?)\s{2,}(\S.*)$/.exec(ln);
        body += d && d[1].length <= 22 ? '<div><dt>' + esc(d[1]) + '</dt><dd>' + esc(d[2]) + '</dd></div>' : '<div class="ws-plain"><dd>' + esc(ln.replace(/^\s*-?\s*/, '')) + '</dd></div>';
      });
      out.push(['t' + i + '-' + p, esc(title + (pages > 1 ? ' ' + (p + 1) + ' of ' + pages : '')), body + '</dl>']);
    }
  });
  return out;
}
/* Step 1 is a choice of ways in (the owner: the template alone was not enough; let people start from scratch or
   bring a file in right here). Each way is one tile: a title and a line. */
var WS_BLANK = 'KAPUT SCENARIO\ntitle: \nshop: \nstory: \n\nparts:\n\nfault: \n';
function wsWay(attrs, title, line, tag, kick) {
  tag = tag || 'button';
  return '<' + tag + ' class="btn ws-way" ' + attrs + '>' + (kick ? '<i class="ws-kick">' + kick + '</i>' : '') + '<b>' + title + '</b><span>' + line + '</span></' + tag + '>';
}
/* Three ways in, the owner (2026-12-08): from scratch, from a template for each shop, or an imported design. The
   shop templates are src/starters.js: a working system in that shop's words, nothing broken yet. */
var WST = window.KaputStarters;
function wsMyShop() { var id = typeof shellShop === 'function' ? shellShop() : ''; return id && WST && WST.get(id) ? id : ''; }
function wsShopName(id) { var p = typeof shellShopOf === 'function' ? shellShopOf(id) : null; return p ? p.name : id; }
function wsStarterIds() {
  var ids = WST ? WST.ids() : [], order = typeof SHELL_SHOPS !== 'undefined' ? SHELL_SHOPS.map(function (p) { return p.id; }) : [];
  return order.filter(function (id) { return ids.indexOf(id) >= 0; }).concat(ids.filter(function (id) { return order.indexOf(id) < 0; }));
}
// " N parts so far." for the kept scenario. wsNames knows only the text form's part lines, so a scenario kept as JSON is
// counted from what the reader made of it, and when that gives no count nothing is said (never "0 parts" of a full board).
function wsSoFar(st) {
  var n = wsNames(st.text).length;
  if (!n && /^\s*[{\[]/.test(st.text)) {
    n = -1;
    try { var r = wsRes(st); if (r && r.rig && Array.isArray(r.rig.parts) && r.rig.parts.length) n = r.rig.parts.length; } catch (e) { n = -1; }
  }
  return n < 0 ? '' : ' ' + plural(n, 'part', 'parts') + ' so far.';
}
function wsStartHTML() {
  var saved = wsSaved(), mine = wsMyShop(), n = wsStarterIds().length, h = '<div class="ws-start">' +
    (wsState().text.trim() ? '<p class="ws-intro ws-draft"><span><b>Your board is as you left it.</b>' + wsSoFar(wsState()) + '</span><button class="btn small tool" data-act="fit-tab" data-view="write" data-tab="text">Carry on</button></p>'
      : '<p class="ws-intro">A scenario is a small system with one broken part. Start from nothing, from a working system in your shop, or bring one in. Then break a part, and the game checks it is a fair job.</p>') +
    '<div class="ws-ways">' +
    wsWay('data-act="ws-scratch"', 'Empty board', 'Add parts one at a time and watch the board grow.', '', 'From scratch') +
    (mine ? wsWay('data-act="ws-starter" data-shop="' + esc(mine) + '"', esc(wsShopName(mine)), esc(WST.get(mine).name) + ', working. Break a part to make the job.', '', 'Your shop')
      : wsWay('data-act="ws-try" data-k="template"', 'A finished job', 'A fridge on a bad cord, ready to play. Pull it apart.', '', 'Example')) +
    wsWay('data-act="ws-sheet" data-k="shops"', 'Every shop', 'A working system for each of the ' + n + ' shops, and two finished examples.', '', 'Templates') +
    wsWay('data-act="ws-file-pick"', 'Open a file', 'A text or JSON file on this device.', '', 'Bring one in') +
    wsWay('data-act="ws-sheet" data-k="import"', 'Paste it', 'A scenario as text or JSON, or a job code.', '', 'Bring one in') +
    wsWay('data-act="ws-copy" data-k="prompt"', 'Have an AI write it', 'Copy a prompt for any AI assistant.', '', 'Bring one in') +
    '</div>' +
    '<div class="actions ws-get"><span class="muted">To write somewhere else:</span><button class="btn small quiet" data-act="ws-copy" data-k="template">Copy the template</button>' +
    '<button class="btn small quiet" data-act="ws-copy" data-k="example">Copy the machine example</button>' +
    '<button class="btn small" data-act="ws-sheet" data-k="format">Read the format</button></div>';
  // A short phone has room for one row of saved cards under the ways in: more than two open in a sheet instead (eight
  // of them ran the page over 100px past the window).
  if (saved.length > 2 && wsShortPhone()) h += '<div class="actions ws-get"><button class="btn small" data-act="ws-sheet" data-k="saved" aria-haspopup="dialog">Your scenarios · ' + saved.length + '</button></div>';
  else if (saved.length) h += '<h2 class="ws-h">Your scenarios</h2>' + wsSavedCards(saved);
  return h + '</div>';
}
function wsSavedCards(saved) {
  var h = '<div class="bm-cards">';
  saved.forEach(function (d, i) { h += '<button class="btn bm-card" data-act="ws-open" data-i="' + i + '">' + esc(typeof d.title === 'string' && d.title ? d.title.slice(0, 40) : 'Untitled scenario') + '</button>'; });
  return h + '</div>';
}
// The window, as far as it is known (0 where it is not): the short phone of svc-write.css, and how many of the
// reader's messages step 3 has room for. A message runs to five or six lines in a phone's column.
function wsWin(k) { var n = typeof window !== 'undefined' ? Number(window[k]) : 0; return n > 0 ? n : 0; }
function wsShortPhone() { var w = wsWin('innerWidth'), h = wsWin('innerHeight'); return w > 0 && w < 521 && h > 0 && h < 761; }
function wsErrMax() {
  var w = wsWin('innerWidth'), h = wsWin('innerHeight');
  if (!w || !h) return WS_ERRS;
  if (h < 500) return 2;
  return w < 600 ? (h < 761 ? 2 : 3) : WS_ERRS;
}
/* ---------- helpers that write lines for you (step 2): the title and story, a part, the fault ----------
   They only add or replace whole lines of the text form; everything stays plain text the player can edit. */
var WS_KINDS = [['power source', 'Where it starts: a supply'], ['wire', 'Carries it on: a wire, pipe or cable'], ['switch (on)', 'A switch or valve, on'], ['switch (off)', 'A switch or valve, off'],
  ['fuse', 'A fuse or breaker'], ['relay', 'A relay, pump or driver'], ['regulator', 'Holds it steady: a regulator or thermostat'], ['filter', 'A filter'], ['sensor', 'A sensor'],
  ['needs both', 'Needs both of its feeds'], ['either', 'Works from either feed'], ['light', 'A light or lamp'], ['motor', 'A motor, fan or heater'], ['gauge', 'A gauge or readout']];
var WS_FAULTS = [['broken', 'Broken: gives nothing'], ['weak', 'Weak: falls short'], ['bad connection', 'Bad connection: cuts in and out'], ['stuck on', 'Stuck on'], ['noisy', 'Unsteady'],
  ['shorted', 'Shorted: drags its feed down'], ['running high', 'Running high'], ['trips early', 'Trips early'], ['reads low', 'Reads low'], ['slow', 'Slow']];
function wsClean(s, n) { return String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
// JSON as the reader takes it: bare, or inside the code fence an AI answer comes in (src/sheet.js unwrap). The helpers
// and the board write lines of the text form, so fenced JSON is JSON to them too.
function wsIsJSON(t) {
  if (typeof t !== 'string') return false;
  if (/^\s*\{/.test(t)) return true;
  if (t.indexOf('```') < 0 || typeof WSK.unwrap !== 'function') return false;
  try { return /^\s*\{/.test(WSK.unwrap(t)); } catch (e) { return false; }
}
// Where a line added at the end goes. A scenario in a code fence ends at the fence: the reader drops what follows it.
function wsEndAt(L) {
  var h = -1, i;
  for (i = 0; i < L.length && h < 0; i++) if (/^\s*kaput scenario\b/i.test(L[i])) h = i;
  for (i = h + 1; h >= 0 && i < L.length; i++) if (/^[ \t]*```/.test(L[i])) return i;
  return L.length;
}
// The name on a part line ("Name = kind"), or '' when the line is not one. As the reader (src/sheet.js parse) takes
// it: indented or not, never a note (#), never a "word: ..." line. A name may begin with in, out or box (Out valve).
function wsPartName(ln) {
  var m = /^\s*([^=:#\s][^=\n]*?)\s*=\s*\S/.exec(ln), n = m ? m[1].trim() : '';
  if (!n || /^(in|out|box\s[^:]*):/i.test(n) || (/^\s/.test(ln) ? /^[a-z ]+:\s/i : /^[a-z ]+:/i).test(n + ' ')) return '';
  return n;
}
// A part's name where a line names it as one whole item (first on its line, in a list, after "fed by", "from",
// "and"), never as the last word of a longer name (Switch in "Door switch") or the word that says what a part is.
function wsNameRe(name, flags) {
  return new RegExp('(^\\s*|[,=>:]\\s*|\\b(?:fed by|from|ignores)\\s+|\\s(?:and|or)\\s+)' + String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s*(?:,|$|\\(|=|;)|\\s+(?:and|or)\\b|\\s+--)', flags || 'i');
}
// A name may hold "and" or "or" (Salt and lemon), and the reader takes such a name whole before it splits a feed list.
// Where a longer name of the board that holds this one sits in s, as [from, to] pairs: Salt is not named there.
function wsLongSpans(s, name, names) {
  var out = [], low = String(name).toLowerCase();
  (names || []).forEach(function (n) {
    if (n.length <= name.length || !/\s(?:and|or)\s/i.test(n) || n.toLowerCase().indexOf(low) < 0) return;
    var re = wsNameRe(n, 'gi'), m;
    while ((m = re.exec(s))) { out.push([m.index + m[1].length, m.index + m[0].length]); if (re.lastIndex <= m.index) re.lastIndex = m.index + 1; }
  });
  return out;
}
// Whether s names the part as one whole item, outside any longer name that holds it.
function wsNamedIn(s, name, names) {
  var sp = wsLongSpans(s, name, names), re = wsNameRe(name, 'gi'), m, at;
  while ((m = re.exec(s))) {
    at = m.index + m[1].length;
    if (!sp.some(function (x) { return at >= x[0] && at < x[1]; })) return true;
    if (re.lastIndex <= m.index) re.lastIndex = m.index + 1;
  }
  return false;
}
// The part names the text has so far, in order (lines of the shape "  Name = kind").
function wsNames(text) {
  var out = [], seen = {};
  String(text).split('\n').forEach(function (ln) {
    var n = wsPartName(ln);
    if (n && !Object.prototype.hasOwnProperty.call(seen, n) && out.length < 200) { seen[n] = 1; out.push(n); }
  });
  return out;
}
// Sets "key: value" (replacing the line when it is there, else after the first line, or at the end for the fault).
function wsSetLine(text, key, value) {
  var L = String(text || 'KAPUT SCENARIO\n').split('\n'), at = -1, line = key + ': ' + value;
  // A line counts indented or not, as the reader takes it (src/sheet.js parse trims every line); its indent is kept.
  L.forEach(function (ln, i) { if (at < 0 && ln.replace(/^[ \t]+/, '').toLowerCase().indexOf(key + ':') === 0) at = i; });
  if (at >= 0) L[at] = /^[ \t]*/.exec(L[at])[0] + line;
  else if (key === 'fault' && wsEndAt(L) < L.length) L.splice(wsEndAt(L), 0, line);
  else if (key === 'fault') { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push('', line, ''); }
  else { var after = 0; L.forEach(function (ln, i) { if (/^[ \t]*(title|shop|story):/i.test(ln)) after = i; }); L.splice(after + 1, 0, line); }
  return L.join('\n');
}
// The first "parts:" line, indented or not (the reader trims every line, and a pasted AI answer is often indented): its
// index, or -1.
function wsPartsAt(L) {
  var at = -1;
  L.forEach(function (ln, i) { if (at < 0 && /^\s*parts:\s*$/i.test(ln)) at = i; });
  return at;
}
// The last line of the parts block that starts at line at. An indented line carries the block on, unless it is one of
// the format's own lines (fault, board, title and the like, indented as the whole text is).
function wsPartsEnd(L, at) {
  var end = at, stop = /^\s+(?:(?:fault|title|shop|story|scene|system|how it works|how the system works|how|ask|inspection|rules)\s*:|parts:\s*$|board\s+[^=]+:\s*$)/i;
  for (; end + 1 < L.length && ((/^\s+\S/.test(L[end + 1]) && !stop.test(L[end + 1])) || wsPartName(L[end + 1])); end++) { /* the last part line of the block */ }
  return end;
}
// Adds one part line at the end of the first "parts:" block (made when the text has none).
function wsAddPart(text, line) {
  var L = String(text || 'KAPUT SCENARIO\n').split('\n'), at = wsPartsAt(L), end = -1;
  if (at < 0) {
    var f = -1;
    L.forEach(function (ln, i) { if (f < 0 && /^(fault:|board\s)|^\s+(fault:|board\s+[^=]+:\s*$)/i.test(ln)) f = i; });
    if (f < 0 && wsEndAt(L) < L.length) L.splice(wsEndAt(L), 0, 'parts:', line);
    else if (f < 0) { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push('', 'parts:', line, ''); }
    else L.splice(f, 0, 'parts:', line, '');
    return L.join('\n');
  }
  end = wsPartsEnd(L, at);
  L.splice(end + 1, 0, line);
  return L.join('\n');
}
// The last part line of the first "parts:" block, the one Add a part writes to: { at, name }, or null.
function wsLastPart(text) {
  var L = String(text).split('\n'), at = wsPartsAt(L), end;
  if (at < 0) return null;
  end = wsPartsEnd(L, at);
  var n = end > at ? wsPartName(L[end]) : '';
  return n ? { at: end, name: n } : null;
}
// Takes that part out again (an undo for Add a part). Refused, with the reason, when another line still names it:
// a part it feeds, or a unit's board that takes it in.
function wsDropLast(text) {
  var last = wsLastPart(text);
  if (!last) return { ok: false, why: 'There is no part to take out.' };
  return wsDropPart(text, last.name, last.at);
}
// Takes out the part called name (its line at, when known). Refused the same way when another line still names it.
function wsDropPart(text, name, at) {
  var L = String(text).split('\n'), esc2 = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), last = { at: at, name: name };
  if (!(at >= 0)) { var re0 = new RegExp('^\\s*' + esc2 + '\\s*=', 'i'); last.at = -1; L.forEach(function (ln, i) { if (last.at < 0 && re0.test(ln)) last.at = i; }); }
  if (last.at < 0) return { ok: false, why: 'There is no part called ' + name + '.' };
  // Another line names it: among a part's feeds or what it needs (never the word that says what that part is), or
  // on a board's in or out line.
  var all = wsNames(text);
  var used = L.some(function (ln, i) {
    if (i === last.at) return false;
    var io = /^\s*(in|out)\s*:/i.test(ln), rest, dd, k;
    if (!io && !((/^\s+\S/.test(ln) && ln.indexOf('=') >= 0) || wsPartName(ln))) return false;
    rest = ln.slice((io ? ln.indexOf(':') : ln.indexOf('=')) + 1); dd = rest.indexOf(' -- ');
    if (dd >= 0) rest = rest.slice(0, dd);
    if (!io) { k = rest.search(/,\s*fed by\b|;/i); if (k < 0) return false; rest = rest.slice(k); }
    return wsNamedIn(rest, name, all);
  });
  if (used) return { ok: false, why: name + ' feeds another part. Change that line in the text first.' };
  L.splice(last.at, 1);
  L = L.map(function (ln) { var fm = /^([ \t]*)fault:/i.exec(ln); return fm && wsNamedIn(ln.slice(fm[0].length), name, all) ? fm[1] + 'fault: ' : ln; });
  return { ok: true, name: name, text: L.join('\n') };
}
function wsForm(st) { if (!st.f || typeof st.f !== 'object') st.f = { name: '', kind: 'wire', a: '', b: '', fp: '', fm: 'broken', title: '', shop: '', story: '' }; return st.f; }
function wsSelect(id, opts, cur, label) {
  var h = '<div class="field"><label for="' + id + '">' + label + '</label><select id="' + id + '">';
  opts.forEach(function (o) { h += '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; });
  return h + '</select></div>';
}
function wsSheetHTML(st) {
  var f = wsForm(st), names = wsNames(st.text), feeds = [['', 'Nothing']].concat(names.map(function (n) { return [n, n]; }));
  if (st.sheet === 'replace' && st.pending) {
    return fitSheet('ws-sheet-close', 'Replace your text?', '<p>The text box already holds a scenario. This puts another in its place.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ws-replace-yes">Replace it</button><button class="btn" data-act="ws-sheet-close">Keep mine</button></div>', 'ws-sheet');
  }
  if (st.sheet === 'shops') {
    var tiles = wsStarterIds().map(function (id) {
      return '<button class="shop-tile th-' + esc(id) + '" data-act="ws-starter" data-shop="' + esc(id) + '" aria-label="' + esc(wsShopName(id) + ': ' + WST.get(id).name) + '">' +
        (typeof shellIcon === 'function' ? shellIcon(id) : '') + '<span class="shop-tile-n">' + esc(wsShopName(id)) + '</span><span class="shop-tile-m">' + esc(WST.get(id).name) + '</span></button>';
    }).join('');
    return fitSheet('ws-sheet-close', 'Start from a template', '<p class="muted ws-note">Each one works. Change any part, then break one and say what the customer notices.</p>' +
      '<div class="shop-tiles ws-tiles">' + tiles + '</div>' +
      '<div class="actions ws-ex"><span class="muted">Finished examples:</span><button class="btn small" data-act="ws-try" data-k="template">A fridge on a bad cord</button>' +
      '<button class="btn small" data-act="ws-try" data-k="example">A pump with a unit inside</button></div>', 'ws-sheet ws-shops');
  }
  if (st.sheet === 'saved') return wsSaved().length ? fitSheet('ws-sheet-close', 'Your scenarios', wsSavedCards(wsSaved()), 'ws-sheet') : '';
  if (st.sheet === 'import') {
    return fitSheet('ws-sheet-close', 'Bring one in', '<p class="muted ws-note">A scenario as text or JSON, from you or an AI, or a job code from Made by players or Remix a job. It is read on this device.</p>' +
      '<div class="field"><label for="ws-imp">Paste it here</label><textarea id="ws-imp" rows="6" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="KAPUT SCENARIO ... or KSG1.…">' + esc(typeof st.imp === 'string' ? st.imp : '') + '</textarea></div>' +
      '<div class="actions"><button class="btn tool" data-act="ws-imp-go">Open it</button><button class="btn ws-filebtn" data-act="ws-file-pick">Open a file instead</button></div>', 'ws-sheet ws-imp-sheet');
  }
  if (st.sheet === 'format') {
    // The format, one topic a page (never a scrolling box of prose).
    var T = wsTopics(), n = T.length, i = Math.max(0, Math.min(n - 1, st.fpage | 0));
    st.fpage = i;
    return fitSheet('ws-sheet-close', 'The format: ' + T[i][1], T[i][2] + '<div class="actions ws-pager"><button class="btn small" data-act="ws-fpage" data-d="-1"' + (i ? '' : ' disabled') + '>Previous</button>' +
      '<span class="muted">' + (i + 1) + ' of ' + n + '</span><button class="btn small" data-act="ws-fpage" data-d="1"' + (i < n - 1 ? '' : ' disabled') + '>Next</button></div>', 'ws-sheet ws-format');
  }
  if (st.sheet === 'about') {
    var shops = [['', 'Not said']].concat(wsShopList().map(function (n) { return [n, n]; }));
    // A shop line the list does not hold (another word for a shop, or a slip) is shown as it stands, never as Not said:
    // putting the sheet in the text leaves it alone unless the player picks another.
    if (f.shop && !shops.some(function (o) { return o[0] === f.shop; })) shops.push([f.shop, f.shop]);
    return fitSheet('ws-sheet-close', st.askedStory && st.tried && !/^[ \t]*story:[ \t]*\S/im.test(st.text) ? 'It plays. What does the customer say?' : 'Title and story', (st.askedStory && st.tried && !/^[ \t]*story:[ \t]*\S/im.test(st.text) ? '<p class="muted ws-note">Say what they notice, never which part it is. A job needs this before it can be shared.</p>' : '') + '<div class="field"><label for="ws-f-title">Title</label><input id="ws-f-title" maxlength="40" value="' + esc(f.title) + '"></div>' +
      wsSelect('ws-f-shop', shops, f.shop, 'Shop') +
      '<div class="field"><label for="ws-f-story">What the customer says</label><textarea id="ws-f-story" maxlength="200" rows="3">' + esc(f.story) + '</textarea></div>' +
      '<div class="actions"><button class="btn tool" data-act="ws-about-set">Put it in the text</button></div>', 'ws-sheet');
  }
  if (st.sheet === 'part') {
    return fitSheet('ws-sheet-close', 'Add a part', '<div class="field"><label for="ws-f-name">Its name</label><input id="ws-f-name" maxlength="16" value="' + esc(f.name) + '" placeholder="Pump relay"></div>' +
      wsSelect('ws-f-kind', WS_KINDS, f.kind, 'What it is') +
      '<div class="ws-two">' + wsSelect('ws-f-a', feeds, f.a, 'Fed by') + wsSelect('ws-f-b', feeds, f.b, 'And also by') + '</div>' +
      '<p class="muted ws-note">' + (names.length ? plural(names.length, 'part', 'parts') + ' so far. ' : 'Begin with where it starts: a supply, fed by nothing. ') + 'It stays open so you can add the next one.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ws-part-add">Add it</button><button class="btn" data-act="ws-sheet-close">Done</button>' +
      (wsLastPart(st.text) ? '<button class="btn quiet ws-undo" data-act="ws-part-drop" title="Take the last part out again">Take out ' + esc(wsLastPart(st.text).name) + '</button>' : '') + '</div>', 'ws-sheet');
  }
  if (st.sheet === 'fault') {
    if (!names.length) return fitSheet('ws-sheet-close', 'Set the fault', '<p>Add some parts first. The fault is one of them, broken one way.</p><div class="actions"><button class="btn" data-act="ws-sheet-close">Close</button></div>', 'ws-sheet');
    return fitSheet('ws-sheet-close', 'Set the fault', wsSelect('ws-f-fp', names.map(function (n) { return [n, n]; }), f.fp, 'The part that is broken') + wsSelect('ws-f-fm', typeof f.fmOwn === 'string' && f.fmOwn ? WS_FAULTS.concat([[f.fmOwn, 'As the text has it: ' + f.fmOwn]]) : WS_FAULTS, f.fm, 'How it failed') +
      '<p class="muted ws-note">Not every part can fail every way. The check says which ways this one can.</p>' +
      '<div class="actions"><button class="btn tool" data-act="ws-fault-set">Put it in the text</button></div>', 'ws-sheet');
  }
  return '';
}
function wsTextHTML(st) {
  if (typeof wbBoardHTML === 'function' && wbView(st) === 'board') return wbBoardHTML(st);
  var side = typeof wbSideHTML === 'function';
  return (side ? '<div class="wb-split">' : '') + '<div class="ws-text"><div class="actions ws-help">' + (side ? wbToggle(st) : '') + '<span class="muted">Write a line for me:</span><button class="btn small" data-act="ws-sheet" data-k="about">Title and story</button>' +
    '<button class="btn small" data-act="ws-sheet" data-k="part">Add a part</button><button class="btn small" data-act="ws-sheet" data-k="fault">Set the fault</button><button class="btn small quiet" data-act="ws-sheet" data-k="format" data-from="text">Format</button></div>' +
    '<label for="ws-text">Your scenario, as text or JSON</label>' +
    '<textarea id="ws-text" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="KAPUT SCENARIO&#10;title: ...&#10;parts:&#10;  Panel = power source">' + esc(st.text) + '</textarea>' +
    '<p class="muted ws-note">A file is read on this device. It is not sent anywhere.</p>' +
    '<div class="actions"><button class="btn tool" data-act="ws-check"' + (st.text.trim() ? '' : ' disabled') + '>Check it</button>' +
    '<button class="btn ws-filebtn" data-act="ws-file-pick">Open a file</button>' +
    '<button class="btn quiet" data-act="ws-clear"' + (st.text ? '' : ' disabled') + '>Clear</button></div></div>' + (side ? wbSideHTML(st) + '</div>' : '');
}
function wsCheckHTML(st) {
  var r = wsRes(st);
  if (!r) return '<div class="ws-check"><p class="muted">Nothing to check yet. Paste a scenario or open a file first.</p><div class="actions"><button class="btn" data-act="fit-tab" data-view="write" data-tab="text">Go to the text</button></div></div>';
  if (!r.ok) {
    var E = r.errors || [], h = '<div class="ws-check"><p class="ws-bad"><b>' + (r.stage === 'check' ? 'It reads, but it is not a fair job yet.' : 'Not readable yet.') + '</b> ' + plural(E.length, 'thing', 'things') + ' to fix:</p><ol class="ws-errs">';
    // Only as many as the window holds (wsErrMax): six long ones ran the list out of a phone's panel and the page scrolled.
    var max = wsErrMax();
    E.slice(0, max).forEach(function (e) { h += '<li>' + (e.line ? '<span class="ws-line">Line ' + (e.line | 0) + '</span> ' : '') + esc(String(e.msg).slice(0, 400)) + '</li>'; });
    h += '</ol>' + (E.length > max ? '<p class="muted">And ' + (E.length - max) + ' more. Fix these first.</p>' : '');
    return h + '<div class="actions"><button class="btn tool" data-act="fit-tab" data-view="write" data-tab="text">Fix the text</button><button class="btn" data-act="ws-ai-fix">Copy the fixes for your AI</button></div></div>';
  }
  var v = r.v, tree = r.kind === 'tree', notes = [];
  if (v.par > 1 && v.suspects0 <= 1) notes.push('<li class="warn"><b>The part is given away.</b> What anyone can see already points at one part, so only its fault is left to find. Hide a lamp behind a switch, or add a branch that still works.</li>');
  if (v.par <= 1) notes.push('<li class="warn"><b>Very easy.</b> What anyone can see nearly gives it away (par ' + v.par + '). Move the fault further from the outputs, or add a branch that still works.</li>');
  if (v.par > 10) notes.push('<li class="warn"><b>Long.</b> Par is ' + v.par + ' tests. Put some parts under a box, or make a unit of them.</li>');
  (Array.isArray(r.doc.notes) ? r.doc.notes : []).slice(0, 3).forEach(function (n) { notes.push('<li class="warn"><b>Moved.</b> ' + esc(String(n).slice(0, 300)) + '</li>'); });
  if (!r.doc.story) notes.push('<li class="warn"><b>No story.</b> Add a "story:" line with what the customer says.</li>');
  var title = tree ? r.tree.title : r.rig.title, told = wsTellsCulprit(r);
  if (told) notes.push('<li class="warn"><b>It gives the answer away.</b> The title or story names ' + esc(told) + ', the broken part. Say what the customer notices instead. It cannot be shared until then.</li>');
  return '<div class="ws-check"><p class="bm-ok">' + esc(title) + ' is a fair job.</p>' +
    '<dl class="sig-kv bm-check"><div><dt>What it is</dt><dd>' + (tree ? 'A whole machine: ' + plural(r.tree.boards.length, 'board', 'boards') : 'One board, ' + plural(r.rig.parts.length, 'part', 'parts')) + '</dd></div>' +
    '<div><dt>Par</dt><dd>' + plural(v.par, 'test', 'tests') + '</dd></div>' + (v.parBill ? '<div><dt>' + (v.parBill.fair ? 'Fair bill' : 'Par bill') + '</dt><dd>' + sigMoney(v.parBill.fair ? v.parBill.fair.total : v.parBill.total) + '</dd></div>' : '') +
    '<div><dt>Suspects at the start</dt><dd>' + (tree ? v.suspects0 : v.suspects0) + '</dd></div></dl>' + (notes.length ? '<ul class="bm-notes">' + notes.join('') + '</ul>' : '') +
    '<div class="actions bm-actions ws-actions"><button class="btn tool" data-act="ws-play">Play it</button><button class="btn" data-act="ws-save">Save it here</button>' +
    '<button class="btn" data-act="ws-code">Copy its code</button><button class="btn" data-act="ws-json">Copy as JSON</button>' +
    (typeof plyShareButton === 'function' && !told ? (function () { var M = wsMakerJob(); return plyShareButton(M.st, M.A, M.v); })() : '') + '</div></div>';
}
// The broken part's name when the title or story says it (a whole word, any case), else ''. Lamps, motors and
// gauges are left out.
function wsTellsCulprit(r) {
  try {
    var tree = r.kind === 'tree', f = tree ? r.tree.fault : r.rig.fault, p = !f ? null : tree ? r.tree.boards[f[0]].parts[f[1]] : r.rig.parts[f[0]];
    var n = p && String(p.n || '').trim(), t = ' ' + String((tree ? r.tree.title : r.rig.title) || '') + ' ' + String((tree ? r.tree.story : r.rig.story) || '') + ' ';
    if (!n || p.t === 'load' || p.t === 'meter') return '';   // what the customer sees may be named: it is the symptom
    var low = t.toLowerCase(), k = n.toLowerCase(), at = low.indexOf(k);
    while (at >= 0) { if (!/[a-z0-9]/.test(low.charAt(at - 1)) && !/[a-z0-9]/.test(low.charAt(at + k.length))) return n; at = low.indexOf(k, at + 1); }
  } catch (e) { /* a shape this check does not know: say nothing */ }
  return '';
}
// What Made by players needs to share a job (src/ext/svc-players.js plyMakerJob): a board, or a whole machine.
function wsMakerJob() {
  var st = wsState(), r = wsRes(st);
  if (!r || !r.ok) return { st: { fault: null, title: '', story: '' }, A: null, v: null };
  if (r.kind === 'tree') return { st: { fault: [0, 0], title: r.tree.title, story: r.tree.story }, A: { ok: true, tree: r.tree }, v: r.v };
  return { st: { fault: r.rig.fault || [0, 0], title: r.rig.title, story: r.rig.story }, A: { ok: true, rig: r.rig }, v: r.v };
}
function viewWrite() {
  var st = wsState(), r = st.res, tabs = [['start', '1 Start'], ['text', '2 Build'], ['check', '3 Check and play' + (r ? ' <span class="bm-dot' + (r.ok ? ' ok' : '') + '" aria-hidden="true">' + (r.ok ? '✓' : '!') + '</span>' : '')]];
  var cur = fitCur('write', ['start', 'text', 'check'], 'start');
  var h = topBar() + '<div class="ws-shop"><header class="section fit-head"><h1>Build a scenario</h1>' +
    '<p class="lede fit-lede">Build any system on the board, or write it as text, by hand or with an AI. The game turns it into a job.</p></header>' +
    fitTabs('write', tabs, cur, 'Steps') +
    fitPanel('write', 'start', wsStartHTML(), cur) + fitPanel('write', 'text', wsTextHTML(st), cur) + fitPanel('write', 'check', cur === 'check' ? wsCheckHTML(st) : '', cur) +
    // One file input for the whole screen. Every Open a file is a real button that presses it (ws-file-pick), so the
    // keyboard reaches each one, in a sheet too; the input itself is out of the Tab order and unseen.
    '<input id="ws-file" class="sr-only" type="file" tabindex="-1" aria-hidden="true" accept=".txt,.json,.kaput,.md,text/plain,application/json"></div>';
  if (st.sheet === 'replace' ? !st.pending : st.sheet === 'format' ? cur === 'check' : st.sheet === 'saved' ? cur !== 'start' || !wsSaved().length : (st.sheet === 'shops' || st.sheet === 'import') ? cur !== 'start' :(['about', 'part', 'fault'].indexOf(st.sheet) < 0 || cur !== 'text')) st.sheet = '';
  // Back from the first Try it with no story yet (v97): the sheet that asks for it opens by itself, once. Closing it
  // writes nothing.
  if (cur === 'text' && st.tried && !st.askedStory && !st.sheet && !(st.wbSel >= 0) && st.view !== 'text' && st.text.trim() && !wsIsJSON(st.text) && !/^[ \t]*story:[ \t]*\S/im.test(st.text)) {
    st.askedStory = true; st.sheet = 'about'; wsAboutFill(st);
  }
  if (cur !== 'text' || st.sheet) st.wbSel = -1;
  if (st.sheet) h += wsSheetHTML(st);
  else if (st.wbSel >= 0 && typeof wbPicked === 'function' && wbPicked(st)) h += wbPartSheet(st);
  else if (cur === 'check' && typeof plyShareSheet === 'function') { var M = wsMakerJob(); if (M.A) h += plyShareSheet(M.st, M.A, M.v); }
  return h;
}
SCREENS.write = viewWrite;
// Leaving by the browser's or the phone's Back closes this screen's sheets as their x does (ui4.js dropPanels does not
// know them): nothing is committed, a text waiting on Replace it is dropped, and none is open again, unasked, on the
// next visit. The text, the step and the view stay as they were.
AFTER_RENDER.push(function () {
  var st = app.ws;
  if (!st || typeof st !== 'object' || app.screen === 'write') return;
  st.sheet = ''; st.pending = null; st.wbSel = -1; st.wbLab = null;
});
HOME_ROWS.push({ section: 'make', order: 41, html: function () {
  var n = wsSaved().length;
  return rowButton('write', 'Build a scenario', 'Put parts on a board, break one.', n ? plural(n, 'scenario', 'scenarios') + ' saved' : 'New');
} });
ACT['ws-go'] = function (el) {
  var k = el && el.getAttribute('data-k');
  if (k !== 'shops' && k !== 'import') return;
  var st = wsState();
  st.sheet = k; st.pending = null; wsTab('start');
  go('write');
  if (k === 'import') wsFocus('ws-imp');
};
SIG_KINDS.sheet = { label: function () { return 'Your scenario'; }, logId: function () { return 'Scenario playtest'; }, leave: 'write' };

/* ---------- actions ---------- */
function wsTab(t) { app.fitTab = app.fitTab || {}; app.fitTab.write = t; }
ON_INPUT['ws-text'] = function (t) {
  var st = wsState(), had = !!st.text.trim();
  if (st.text !== String(t.value || '')) st.hist = [];   // the board's Undo never reaches back over typing: it would throw the typing away
  wsSetText(t.value);
  if (typeof wbLiveSoon === 'function') wbLiveSoon();
  if (had !== !!st.text.trim()) { var b = document.querySelector('[data-act="ws-check"]'), c = document.querySelector('[data-act="ws-clear"]'); if (b) b.disabled = !st.text.trim(); if (c) c.disabled = !st.text; }
};
ACT['ws-check'] = function () { var st = wsState(); if (!st.text.trim()) return; st.res = null; wsRes(st); wsTab('check'); render(); };
// A change made off the board is a step the board's Undo takes back too, so Undo always undoes the last change and
// never skips over one (it used to jump back to the last board tap and drop everything since).
function wsUndoStep(st) { if (typeof wbPush === 'function') wbPush(st); }
ACT['ws-clear'] = function () { var st = wsState(); if (st.text) wsUndoStep(st); wsSetText(''); render(); };
// Puts a scenario in the text box. Text the player already has is never replaced without asking. The view it opens
// in (board or text) is set only once it is in: Keep mine leaves the player's text in the view they had.
function wsLoad(text, note, view) {
  var st = wsState();
  text = String(text || '');
  if (st.text.trim() && st.text !== text) { st.pending = { text: text, note: note || '', view: view || '' }; st.sheet = 'replace'; render(); return; }
  st.pending = null; st.sheet = '';
  if (view) st.view = view;
  if (st.text !== text && Array.isArray(st.hist) && st.hist.length) wsUndoStep(st);   // an empty box with steps behind it
  wsSetText(text); wsTab('text'); render();
  if (note) toast(note);
}
ACT['ws-replace-yes'] = function () {
  var st = wsState(), p = st.pending;
  st.pending = null; st.sheet = ''; st.imp = '';
  if (!p || typeof p.text !== 'string') { render(); return; }
  if (st.text !== p.text) wsUndoStep(st);
  if (p.view === 'board' || p.view === 'text') st.view = p.view;
  wsSetText(p.text); wsTab('text'); render();
  if (p.note) toast(p.note);
};
// An empty board starts in the player's own shop when the text form knows it (v96), so its parts look and are named
// as that shop's.
function wsBlank() {
  var p = typeof shellShop === 'function' && typeof shellShopOf === 'function' ? shellShopOf(shellShop()) : null, n = p && typeof p.name === 'string' ? p.name : '';
  var ok = wsShopKnown(n);   // every shop the reader knows by name, not only the one name each look has
  return ok ? WS_BLANK.replace('shop: ', 'shop: ' + n) : WS_BLANK;
}
ACT['ws-scratch'] = function () { wsLoad(wsBlank(), 'An empty board. Tap a part to place it.', 'board'); };
ACT['ws-paste'] = function () { wsState().view = 'text'; wsTab('text'); render(); var t = document.getElementById('ws-text'); if (t && t.focus) { try { t.focus(); } catch (e) { /* not focusable here */ } } };
function wsFocus(id) { var t = document.getElementById(id); if (t && t.focus) { try { t.focus(); } catch (e) { /* not focusable here */ } } }
// A shop's template: a working system, opened on the board so the next step (break a part) is in front of the player.
ACT['ws-starter'] = function (el) {
  var id = el && el.getAttribute('data-shop'), s = WST && WST.get(id);
  if (!s) return;
  wsLoad(s.text, wsShopName(id) + ': ' + s.name + '. It works. Tap a part to break it.', 'board');
};
// What a job code holds and the text form cannot, in words; '' when it all fits.
function wsLostWords(lost) {
  // A free list alone makes a job one with senses (src/signal.js sensesOn), so losing it is said in the same words.
  var w = [], say = { senses: 'what can be smelled, heard or felt', free: 'what can be smelled, heard or felt', kills: 'what a wrong step breaks', limit: 'its time limit', portions: 'its amounts', compare: 'its comparisons' };
  (lost || []).forEach(function (k) { var t = say.hasOwnProperty(k) ? say[k] : /^boxes inside/.test(k) ? 'units inside units' : ''; if (t && w.indexOf(t) < 0) w.push(t); });
  return w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] : w.join('');
}
// What a player brings in: a job code becomes the text of its scenario; anything else goes in as it is.
function wsFromCode(text) {
  var code = String(text || '').replace(/\s+/g, ''), m = /^KS([GL])1\.[A-Za-z0-9_-]+$/.exec(code);
  if (!m) return null;
  if (typeof PLY_CODE_MAX === 'number' && code.length > PLY_CODE_MAX) return { why: 'That code is too long to be a job.' };
  var job = null;
  try {
    if (m[1] === 'G') job = KS.sanitize2(KS.decode2(code));
    else {
      var t = window.KaputLevels.decode(code);
      job = t && window.KaputLevels.oneLevel(t) ? KS.sanitize2(window.KaputLevels.toRig(t)) : t;
    }
  } catch (e) { job = null; }
  if (!job) return { why: 'That code is damaged. Copy it again from where you found it.' };
  try { var wr = WSK.write(job, {}); return { text: wr.text, lost: wsLostWords(wr.lost) }; } catch (e) { return { why: 'That code could not be turned into a scenario.' }; }
}
// As long as the longest thing it takes: a scenario, or a job code with the room Play a code gives one (a code over
// PLY_CODE_MAX is then told so by wsFromCode, never cut short and called damaged).
ON_INPUT['ws-imp'] = function (t) { wsState().imp = String(t.value || '').slice(0, Math.max(WSK.MAX_TEXT + 10, typeof PLY_CODE_MAX === 'number' ? PLY_CODE_MAX + 2000 : 0)); };
ACT['ws-imp-go'] = function () {
  var st = wsState(), t = typeof st.imp === 'string' ? st.imp : '';
  if (!t.trim()) { toast('Paste a scenario or a job code first.'); return; }
  var c = wsFromCode(t);
  if (c && c.why) { toast(c.why); return; }
  var txt = c ? c.text : t;
  if (!st.text.trim() || st.text === txt) st.imp = '';   // else Replace it clears it, and Keep mine keeps it for another try
  st.sheet = '';
  // What the toast says is on the board: a whole machine is not drawn there, and an inspection may have nothing broken.
  var cSay = 'Its broken part is outlined. ';
  if (c) {
    try { var cd = WSK.parse(txt).doc; cSay = cd.boards.length > 1 ? 'It is a whole machine, edited in the text view. ' : cd.fault ? cSay : 'Nothing in it is broken. '; } catch (e) { /* the usual words */ }
  }
  wsLoad(txt, c ? 'Opened the job code. ' + cSay + (c.lost ? 'Left out, as this form cannot hold it: ' + c.lost + '.' : 'Change anything.') : 'Brought in. Check it when it is ready.', c || !wsIsJSON(t) ? 'board' : 'text');
};
ACT['ws-try'] = function (el) { wsLoad(el && el.getAttribute('data-k') === 'example' ? WSK.EXAMPLE : WSK.TEMPLATE, 'An example. Change it to your system, then check it.'); };
// The shops the format offers (src/sheet.js SHOP_NAMES, every shop of the game), not only the one name each look has.
function wsShopList() {
  var a = Array.isArray(WSK.SHOP_NAMES) ? WSK.SHOP_NAMES.filter(function (n) { return typeof n === 'string' && n; }) : [];
  return a.length ? a : Object.keys(WSK.SKIN_SHOP).map(function (k) { return WSK.SKIN_SHOP[k]; });
}
// Whether the reader knows a shop by this name (WSK.SHOPS holds every shop's name, in small letters).
function wsShopKnown(n) { return typeof n === 'string' && !!n && Object.prototype.hasOwnProperty.call(WSK.SHOPS || {}, n.toLowerCase().replace(/\s+/g, ' ').trim()); }
function wsAboutFill(st) {
  var f = wsForm(st);
  ['title', 'shop', 'story'].forEach(function (key) { var m = new RegExp('^[ \\t]*' + key + ':[ \\t]*(.*)$', 'im').exec(st.text); f[key] = m ? wsClean(m[1], key === 'story' ? 200 : 40) : ''; });
  // The shop as the select names it: "baking and pastry" is Baking and pastry. A name it does not know stays as it is.
  var want = f.shop.toLowerCase();
  wsShopList().forEach(function (n) { if (n.toLowerCase() === want) f.shop = n; });
}
ACT['ws-sheet'] = function (el) {
  var st = wsState(), k = el && el.getAttribute('data-k'), f = wsForm(st);
  if (['about', 'part', 'fault', 'format', 'shops', 'import', 'saved'].indexOf(k) < 0) return;
  if (k === 'saved' && !wsSaved().length) return;
  if (k === 'shops' || k === 'import' || k === 'saved') { st.sheet = k; wsTab('start'); render(); if (k === 'import') wsFocus('ws-imp'); return; }
  if (k === 'format') { st.sheet = k; render(); return; }
  if (wsIsJSON(st.text)) { toast('These write lines of the text form. Your scenario is JSON, so edit it by hand.'); return; }
  if (k === 'about') wsAboutFill(st);
  if (k === 'part' && !wsNames(st.text).length) { f.kind = 'power source'; f.a = ''; f.b = ''; }
  if (k === 'fault') {
    var m = /^[ \t]*fault:[ \t]*([^,\n]*),?[ \t]*(.*)$/im.exec(st.text), names = wsNames(st.text);
    f.fp = m && names.indexOf(m[1].trim()) >= 0 ? m[1].trim() : (names[names.length - 1] || '');
    // How it failed is read from the line too, so the sheet opens on the fault the text has and putting it back
    // changes nothing the player did not choose. A way the list does not hold is kept as its own entry (f.fmOwn).
    var how = m ? wsClean(m[2], 80) : '', known = WS_FAULTS.filter(function (x) { return x[0] === how.toLowerCase(); })[0];
    f.fmOwn = how && !known ? how : '';
    if (how) f.fm = known ? known[0] : how;
  }
  st.sheet = k;
  render();
};
ACT['ws-fpage'] = function (el) { var st = wsState(); st.fpage = Math.max(0, (st.fpage | 0) + (el && el.getAttribute('data-d') === '1' ? 1 : -1)); render(); };
ACT['ws-sheet-close'] = function () { var st = wsState(); st.sheet = ''; st.pending = null; render(); };
['name', 'title', 'story'].forEach(function (k) { ON_INPUT['ws-f-' + k] = function (t) { wsForm(wsState())[k] = String(t.value || '').slice(0, 220); }; });
['kind', 'a', 'b', 'fp', 'fm', 'shop'].forEach(function (k) { ON_CHANGE['ws-f-' + k] = function (t) { wsForm(wsState())[k] = String(t.value || '').slice(0, 80); }; });
ACT['ws-about-set'] = function () {
  var st = wsState(), f = wsForm(st), t = st.text || WS_BLANK;
  if (typeof wbPush === 'function') wbPush(st);
  t = wsSetLine(t, 'title', wsClean(f.title, 40));
  if (f.shop || /^[ \t]*shop:/im.test(t)) t = wsSetLine(t, 'shop', wsClean(f.shop, 40));
  // A story longer than the field holds (the reader carries the rest into the scene) was cut to fill the sheet. Left
  // as the sheet showed it, its line stays whole: only a story the player changed is written back.
  var sm = /^[ \t]*story:[ \t]*(.*)$/im.exec(t), whole = sm ? wsClean(sm[1], 1e6) : '';
  // (The cut may end on a space, which cleaning the field takes off again: both sides are compared without it.)
  if (!(whole.length > 200 && wsClean(f.story, 200) === whole.slice(0, 200).trim())) t = wsSetLine(t, 'story', wsClean(f.story, 200));
  wsSetText(t); st.sheet = ''; render();
};
ACT['ws-part-add'] = function () {
  var st = wsState(), f = wsForm(st), names = wsNames(st.text), name = wsClean(f.name, 16);
  if (!name) { toast('Give the part a name.'); return; }
  if (/[=,;|:]/.test(name)) { toast('A name may not hold = , ; : or |.'); return; }
  if (/^#/.test(name)) { toast('A name may not start with #. A line that starts with # is a note.'); return; }
  if (/(^|\s)--(\s|$)/.test(name)) { toast('A name may not hold two dashes on their own. What follows them on a line is read as a note.'); return; }
  if (names.some(function (n) { return n.toLowerCase() === name.toLowerCase(); })) { toast('There is already a part called ' + name + '.'); return; }
  var kind = WS_KINDS.some(function (k) { return k[0] === f.kind; }) ? f.kind : 'wire', feeds = [];
  [f.a, f.b].forEach(function (x) { if (x && names.indexOf(x) >= 0 && feeds.indexOf(x) < 0) feeds.push(x); });
  if (kind === 'power source') feeds = [];
  else if (!feeds.length) { toast(names.length ? 'Say what feeds it.' : 'Begin with where it starts: a supply.'); return; }
  if (typeof wbPush === 'function') wbPush(st);
  wsSetText(wsAddPart(st.text || WS_BLANK, '  ' + name + ' = ' + kind + (feeds.length ? ', fed by ' + feeds.join(', ') : '')));
  if (kind !== 'light' && kind !== 'motor' && kind !== 'gauge') st.wbCur = name;
  f.name = ''; f.a = name; f.b = '';
  if (kind === 'power source') f.kind = 'wire';
  render();
  toast('Added ' + name + '.');
};
ACT['ws-part-drop'] = function () {
  var st = wsState(), f = wsForm(st), r = wsDropLast(st.text || '');
  if (!r.ok) { toast(r.why); return; }
  wsUndoStep(st);
  wsSetText(r.text);
  var left = wsNames(r.text);
  if (left.indexOf(f.a) < 0) f.a = left[left.length - 1] || '';
  if (left.indexOf(f.b) < 0) f.b = '';
  if (left.indexOf(f.fp) < 0) f.fp = '';
  render();
  toast('Took out ' + r.name + '.');
};
ACT['ws-fault-set'] = function () {
  var st = wsState(), f = wsForm(st), names = wsNames(st.text);
  if (names.indexOf(f.fp) < 0) f.fp = names[names.length - 1] || '';
  if (!f.fp) return;
  var fm = WS_FAULTS.some(function (k) { return k[0] === f.fm; }) || (typeof f.fmOwn === 'string' && f.fmOwn && f.fm === f.fmOwn) ? f.fm : 'broken';
  wsUndoStep(st);
  wsSetText(wsSetLine(st.text, 'fault', f.fp + ', ' + fm)); st.sheet = ''; render();
};
ACT['ws-copy'] = function (el) {
  var k = el && el.getAttribute('data-k');
  if (k === 'prompt') shareText(WSK.PROMPT, 'The AI prompt');
  else if (k === 'example') shareText(WSK.EXAMPLE, 'A whole-machine example');
  else shareText(WSK.TEMPLATE, 'The template');
  var hint = document.getElementById('copybox-hint');
  if (hint) hint.textContent = k === 'prompt' ? 'Copy it and paste it into any AI assistant, then tell it about your system. It will answer with a scenario to bring back here.'
    : 'Copy it, change it to your system in any text editor, then bring it back here.';
};
ACT['ws-open'] = function (el) {
  var d = wsSaved()[parseInt(el && el.getAttribute('data-i'), 10)];
  if (!d) return;
  wsLoad(d.text, '');
};
ACT['ws-save'] = function () {
  var st = wsState(), r = wsRes(st);
  if (!r || !r.ok) return;
  var title = String((r.kind === 'tree' ? r.tree.title : r.rig.title) || 'Untitled scenario').slice(0, 60), all = wsSaved(), list = all.filter(function (d) { return d.title !== title; });
  var over = all.some(function (d) { return d.title === title && d.text !== st.text; });
  list.unshift({ at: Date.now(), title: title, text: st.text });
  var dropped = list.length > WS_MAX ? list[list.length - 1].title : '';
  save.x.sheets = { v: 1, list: list.slice(0, WS_MAX) };
  persist();
  // Say what the save replaced: an older scenario with the same title, or the oldest one when the list is full.
  toast('Saved here as "' + title + '".' + (over ? ' It replaces the earlier one with that title.' : '') + (dropped ? ' "' + dropped + '", the oldest, made room.' : ''));
  render();
};
ACT['ws-code'] = function () {
  var r = wsRes(wsState()), code = '';
  if (!r || !r.ok) return;
  try { code = r.kind === 'tree' ? window.KaputLevels.encode(r.tree) : KS.encode2(r.rig); } catch (e) { code = ''; }
  if (!code || (typeof PLY_CODE_MAX === 'number' && code.length > PLY_CODE_MAX)) { toast('That scenario is too big to make a code from. Pass the file on instead.'); return; }
  shareText(code, 'Job code');
  var hint = document.getElementById('copybox-hint');
  if (hint) hint.textContent = 'Anyone can play it: Made by players, Play a code. A code holds the system and the fault, not the shop, the scene or the notes.';
};
// When an AI wrote it: the reader's words as a message to send back, so the AI can fix its own scenario.
ACT['ws-ai-fix'] = function () {
  var r = wsRes(wsState());
  if (!r || r.ok) return;
  var lines = (r.errors || []).slice(0, 12).map(function (e) { return '- ' + (e.line ? 'Line ' + (e.line | 0) + ': ' : '') + String(e.msg).slice(0, 400); });
  shareText('Kaput could not use the scenario yet. Fix these, keep everything else the same, and send the whole scenario again in one code block:\n' + lines.join('\n'), 'The fixes, for your AI');
  var hint = document.getElementById('copybox-hint');
  if (hint) hint.textContent = 'Paste this into the same chat with your AI. Bring its new answer back with Bring one in.';
};
ACT['ws-json'] = function () {
  var r = wsRes(wsState());
  if (!r || !r.doc) return;
  shareText(WSK.toJSON(r.doc), 'The same scenario as JSON');
};
ACT['ws-play'] = function () {
  var r = wsRes(wsState()), okd = false;
  if (!r || !r.ok) return;
  wsState().tried = true;
  try {
    var src = { kind: 'sheet', scene: r.meta && r.meta.scene || '', ask: r.meta && Array.isArray(r.meta.ask) ? r.meta.ask.slice(0, 12) : [], how: r.meta && r.meta.how || null };
    // A whole machine takes its scene from the job (src/ext/tree.js treeStart) and its how-it-works card from the src.
    if (r.kind === 'tree') okd = typeof treeStart === 'function' && treeStart({ tree: JSON.parse(JSON.stringify(r.tree)), scene: typeof src.scene === 'string' ? src.scene : '' }, src);
    else okd = sigStart(JSON.parse(JSON.stringify(r.rig)), src);
  } catch (e) { okd = false; }
  if (!okd) toast('That scenario could not be opened.');
};
// A file chosen with Open a file, or dropped on the text box: read here, as text, and capped.
var wsFileN = 0;
function wsReadFile(file) {
  if (!file || typeof FileReader !== 'function') { toast('This browser cannot open a file here. Paste the text instead.'); return; }
  if (file.size > WSK.MAX_TEXT * 4) { toast('That file is too big to be a scenario.'); return; }
  // A read that lands after the player left this screen, or after a later file was picked, is dropped: leaving is
  // the x of this screen (nothing is committed, and no note shows up somewhere else), and the last file picked wins.
  var fr = new FileReader(), n = ++wsFileN, stale = function () { return n !== wsFileN || app.screen !== 'write'; };
  fr.onload = function () { if (stale()) return; wsLoad(typeof fr.result === 'string' ? fr.result.slice(0, WSK.MAX_TEXT + 10) : '', 'Opened ' + String(file.name || 'the file').slice(0, 40) + '. Now check it.'); };
  fr.onerror = function () { if (stale()) return; toast('That file could not be read.'); };
  try { fr.readAsText(file); } catch (e) { toast('That file could not be read.'); }
}
// Open a file: the button presses the one file input, which opens the device's own file picker. Nothing is read or
// changed until a file is chosen there.
ACT['ws-file-pick'] = function () {
  var f = typeof document !== 'undefined' && document.getElementById ? document.getElementById('ws-file') : null;
  if (f && typeof f.click === 'function') { try { f.click(); } catch (e) { /* no picker here */ } }
};
ON_CHANGE['ws-file'] = function (t) { var f = t && t.files && t.files[0]; if (f) wsReadFile(f); try { t.value = ''; } catch (e) { /* some browsers forbid it */ } };
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('dragover', function (ev) { if (app.screen === 'write' && ev.target && ev.target.id === 'ws-text') ev.preventDefault(); });
  document.addEventListener('drop', function (ev) {
    if (app.screen !== 'write' || !ev.target || ev.target.id !== 'ws-text') return;
    var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (f) { ev.preventDefault(); wsReadFile(f); }
  });
}
