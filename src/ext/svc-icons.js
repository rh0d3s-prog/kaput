/* svc-icons: icons instead of wordy buttons on the play screen (#sigplay), with the words one hover or one long
   press away, and the Suspects board docked beside the bench on wide screens.

   The play screen is drawn in words (src/ext/signal.js), as it always was. While a job is live and the player is past
   the first jobs, icDecorate rewrites that markup after the draw: each button it knows keeps its data-act and its
   attributes, and gets a picture, its cost as pips (one per test) or a price, an aria-label with the old words, and
   data-tip, the text of its tip. Nothing else about the button changes, so every action, key and guide still works.

   Words or icons: save.x.ui = { labels: 'auto' | 'words' | 'icons' } (Settings, Play). Auto shows each
   picture with its name under it (v77: names stay for good, they fit and read better than pictures alone). IC_FORCE overrides it (the test harness sets 'words', so
   tests written against the words read the page as they always did).

   Tips: one floating element (#ic-tip). A mouse shows it on hover after a short wait, the keyboard on focus, a
   finger on a long press (which then does not count as a tap). It hides on leave, on the next tap, and on every draw.

   The dock: with icons on, from 1040px, with nothing picked and no drawer open, the Suspects board (src/ext/framing.js) sits in the
   side column under the tray instead of behind its button. It is the same markup and the same acts as the drawer. */
var IC_FORCE = null, IC_AFTER = 5, IC_HOLD_MS = 450, IC_HOVER_MS = 350, IC_SHOW_MS = 2600;
var IC_G = {
  brief: '<rect x="6" y="5" width="12" height="15" rx="2"/><path d="M9 5V3.8h6V5M9 10h6M9 14h6"/>',
  sus: '<circle cx="9.5" cy="8" r="3.2"/><path d="M3.5 19c.6-3.4 3-5 6-5s5.400 1.600 6 5M16.500 6.500l4 4M20.500 6.500l-4 4"/>',
  manual: '<path d="M5 5.500C7.500 4.500 10 4.800 12 6c2-1.200 4.500-1.500 7-.5V19c-2.500-1-5-.7-7 .5-2-1.200-4.500-1.500-7-.5zM12 6v13.500"/>',
  log: '<path d="M8.500 7H19M8.500 12H19M8.500 17H19"/><circle class="ic-dot" cx="5" cy="7" r="1"/><circle class="ic-dot" cx="5" cy="12" r="1"/><circle class="ic-dot" cx="5" cy="17" r="1"/>',
  layers: '<path d="M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4"/>',
  hint: '<path d="M9.500 17h5M10.500 20h3M8.200 13.500a5.500 5.500 0 1 1 7.600 0c-.7.7-.8 1.500-.8 2.500H9c0-1-.1-1.800-.8-2.500z"/>',
  meter: '<path d="M4 16.500a8 8 0 0 1 16 0"/><path d="M12 16.500l4.200-5.500"/><circle class="ic-dot" cx="12" cy="16.500" r="1.100"/>',
  scope: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M6 12h2l1.500-3.500 3 7 1.500-3.500h4"/>',
  flip: '<rect x="3.500" y="8" width="17" height="8" rx="4"/><circle cx="15.500" cy="12" r="2.300"/>',
  open: '<path d="M4.500 10h15v9h-15zM4.500 10 7 5.500h10l2.500 4.500M10 14h4"/>',
  swap: '<path d="M4 9h14l-3-3M20 15H6l3 3"/>',
  fix: '<path d="M14.500 6.200a4 4 0 0 0-5 5l-5 5a1.600 1.600 0 0 0 2.300 2.300l5-5a4 4 0 0 0 5-5l-2.400 2.400-2-.5-.5-2z"/>',
  listen: '<path d="M7.500 10a4.500 4.500 0 1 1 8.200 2.600c-1 1.300-1.700 1.800-1.900 3.300-.3 1.800-1.400 3.100-3.100 3.100-1.500 0-2.600-1-2.600-2.400"/><path d="M10.300 10.300a1.900 1.900 0 1 1 3.400 1.200"/>',
  call: '<circle cx="12" cy="12" r="7.500"/><circle cx="12" cy="12" r="3.600"/><circle class="ic-dot" cx="12" cy="12" r="1"/>',
  coach: '<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.600"/>',
  ask: '<path d="M4.500 6h15v10h-8l-4 3.500V16h-3z"/><path d="M10.300 9.600a1.800 1.800 0 1 1 2.600 1.600c-.6.3-.9.7-.9 1.300"/><circle class="ic-dot" cx="12" cy="14" r=".7"/>',
  compare: '<rect x="3.500" y="6" width="7" height="12" rx="1.500"/><rect x="13.500" y="6" width="7" height="12" rx="1.500"/><path d="M15.500 12l1.200 1.300 2.300-2.600"/>',
  done: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  map: '<path d="M3.500 6.500l5-2 7 2 5-2v13l-5 2-7-2-5 2zM8.500 4.500v13M15.500 6.500v13"/>'
};
// What each button is, by its act (and data-d for the drawers, which share one act): [picture, what the tip adds].
var IC_MAP = {
  'sig-drawer:brief': ['brief', 'The complaint, the scene and what you can see.'],
  'sig-drawer:sus': ['sus', 'Cross off a suspect by picking the step that rules it out.'],
  'sig-drawer:log': ['log', 'Every step you have taken, in order.'],
  'sig-manual': ['manual', 'How it works, and what each point reads when it is healthy.'],
  'sig-layer': ['layers', 'Shows every wire, only the signal path, or only what parts need to work.'],
  'sig-hint': ['hint', 'Shows you the best next step.'],
  'sig-meter': ['meter', 'Reads the level at this point.'],
  'sig-scope': ['scope', 'Reads the level and the pattern at this point.'],
  'sig-flip': ['flip', 'Then watch what changes.'],
  'sig-open': ['open', 'Takes the cover off, so the parts inside can be measured and fixed.'],
  'sig-swap': ['swap', 'Puts in a new module. It fixes a fault inside it, without telling you which part it was.'],
  'sig-fix': ['fix', 'Replace it and name what was wrong with it.'],
  'sig-sense': ['', 'A sense costs a test and a little time.'],
  'sig-listen': ['listen', 'Hear it as it is now.'],
  'sig-ask': ['ask', ''],
  'sig-compare': ['compare', 'Its readings then show beside yours.'],
  'sig-signoff': ['done', 'Say nothing is wrong.']
};
// Deep systems (src/ext/tree.js) speak the same buttons with tree- acts: each borrows its flat twin's picture and tip;
// the map is their own.
var IC_TREE = { 'tree-drawer:map': ['map', 'The whole system, board by board.'] };
function icTreeKey(act, attrs) {
  var d = / data-d="([a-z]+)"/.exec(attrs), key = act === 'tree-drawer' && d ? act + ':' + d[1] : act;
  if (IC_TREE.hasOwnProperty(key)) return { M: IC_TREE[key], key: key };
  var twin = key.replace(/^tree-/, 'sig-');
  return IC_MAP.hasOwnProperty(twin) ? { M: IC_MAP[twin], key: twin } : null;
}
function icSvg(k) { return '<svg class="ic-g" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (IC_G[k] || '') + '</svg>'; }
function icPref() {
  var x = save.x.ui;
  return x && typeof x === 'object' && !Array.isArray(x) && (x.labels === 'words' || x.labels === 'icons') ? x.labels : 'auto';
}
function icMode(g) {
  if (IC_FORCE === 'words' || IC_FORCE === 'icons') return IC_FORCE;
  var p = icPref();
  if (p !== 'auto') return p;
  return 'caps';
}
// Past the first jobs (and outside the Academy) the empty tray's instructions give way to the docked Suspects board.
function icKnown(g) { return !(g && g.src && g.src.set === 'academy') && sigData().solved >= IC_AFTER; }
function icText(html) { return String(html).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
// The cost in a button's words ("Meter · 1 test", "Fix this part · $5", "Swap the module · counts as 4 · $200"):
// tests as pips, money as it reads, and minutes as they read on a job scored by its bill (where they are the only
// cost quoted). "free" stays in the tip.
function icCost(parts) {
  var h = '', words = [];
  parts.forEach(function (c) {
    var m = /^(?:counts as )?(\d+)(?: tests?)?$/.exec(c);
    if (m) { var n = Number(m[1]); h += n >= 1 && n <= 4 ? '<span class="ic-pips">' + new Array(n + 1).join('<i></i>') + '</span>' : '<span class="ic-n">' + n + '</span>'; }
    else if (/^\$/.test(c) || /^\d+ min$/.test(c)) words.push(c);
  });
  // Money and minutes in one figure with a dot between: side by side, "$2" and "2 min" read as "$22 min".
  // ic-money: the starter bench hides it until the bill is taught (src/ext/starter.css).
  if (words.length) h += '<span class="ic-n ic-money">' + words.join(' · ') + '</span>';
  return h ? '<span class="ic-cost" aria-hidden="true">' + h + '</span>' : '';
}
// caps: every icon also carries its name (the button's own first words), for a player's first jobs.
function icDecorate(h, caps) {
  h = h.replace('class="play sig-play ', 'class="play sig-play ic-on ' + (caps ? 'ic-caps ' : ''));
  h = h.replace(/<button class="([^"]*)" data-act="((?:sig|tree)-[a-z-]+)"([^>]*)>([\s\S]*?)<\/button>/g, function (all, cls, act, attrs, inner) {
    var d = / data-d="([a-z]+)"/.exec(attrs), key = act === 'sig-drawer' && d ? act + ':' + d[1] : act, M;
    if (/^tree-/.test(act)) { var tk = icTreeKey(act, attrs); if (!tk) return all; key = tk.key; M = tk.M; }
    else if (!Object.prototype.hasOwnProperty.call(IC_MAP, key)) return all; else M = IC_MAP[key];
    if (/ class="[^"]*\bic\b/.test(all)) return all;
    var text = icText(inner), parts = text.split(' · '), pic = M[0] ? icSvg(M[0]) : (/<svg[\s\S]*?<\/svg>/.exec(inner) || [''])[0], extra = '';
    if (key === 'sig-drawer:sus') {
      var n = /(\d+)\/(\d+)$/.exec(text);
      if (n) extra = '<span class="ic-cost" aria-hidden="true"><span class="ic-n">' + n[1] + '/' + n[2] + '</span></span>';
    } else extra = icCost(parts.slice(1));
    // The words come out of the page's own markup, where a text node keeps a raw double quote: escape it for the attributes.
    text = text.replace(/"/g, '&quot;');
    var tip = text + (M[1] ? '. ' + M[1] : '');
    return'<button class="' + cls + ' ic" data-act="' + act + '"' + attrs.replace(/ title="[^"]*"/, '') + ' data-tip="' + tip + '"' + (/ aria-label="/.test(attrs) ? '' : ' aria-label="' + text + '"') + '>' +
      pic + (caps ? '<span class="ic-cap" aria-hidden="true">' + parts[0].replace(/\s*\d+\/\d+$/, '').replace('Bench log', 'Log') + '</span>' : '') + extra + '</button>';
  });
  // Wrong fixes as strikes: one mark for each spare, filled once it is used.
  h = h.replace(/<b>(\d)\/(\d)<\/b><span>wrong fixes<\/span>/, function (all, a, b) {
    var s = '';
    for (var i = 0; i < Number(b); i++) s += '<i' + (i < Number(a) ? ' class="on"' : '') + '></i>';
    return '<b class="ic-strikes" role="img" aria-label="' + a + ' of ' + b + ' wrong fixes">' + s + '</b><span>wrong fixes</span>';
  });
  // The counters: shorter names, and each cell's explanation as its tip.
  h = h.replace(/<div class="hud sig-hud[\s\S]*?<\/div><\/div>/, function (hud) {
    return hud.replace('<span>wrong fixes</span>', '<span>wrong</span>').replace('<span>bill · ', '<span>').replace('<span>test budget</span>', '<span>budget</span>').replace('<span>fair bill</span>', '<span>fair</span>').replace(/<span>(portions?|samples?) left<\/span>/, '<span>$1</span>').replace(/<div( class="[a-z -]+")? title="([^"]*)">/g, function (m, c, t) { return '<div' + (c || '') + ' data-tip="' + t + '.">'; });
  });
  // Call your shot and Coach: the same checkboxes, drawn as toggles.
  h = h.replace(/<label class="coach" for="(sig-call|sig-coach)" title="([^"]*)">(<input[^>]*>) ([^<]*)<\/label>/g, function (all, id, title, input, name) {
    return '<label class="coach ic ic-tog" for="' + id + '" data-tip="' + name + '. ' + title + '.">' + input + icSvg(id === 'sig-call' ? 'call' : 'coach') + '<span class="' + (caps ? 'ic-cap' : 'sr-only') + '">' + (caps ? name.replace('Call your shot', 'Call') : name) + '</span></label>';
  });
  return h;
}
// A deep system's ticket and tools, decorated the same way while the job is live (no dock: its side column has the map).
function icTree() {
  var g = app.tree;
  if (!g || g.G.solved || g.G.failed) return;
  var mode = icMode(g);
  if (mode === 'words') return;
  var h = $app.innerHTML, was = h;
  h = icDecorate(h, mode === 'caps');
  if (h !== was) $app.innerHTML = h;
}
// The Suspects board, as the side column holds it on a wide screen: the drawer's markup without the dialog.
function icDockHTML(g) {
  if (typeof frSusHTML !== 'function') return '';
  var h = frSusHTML(g, 'ic-dock-x');
  return h.replace('<aside class="sig-drawer sig-sus" role="dialog" aria-label="Suspects" data-dismissible="ic-dock-x">', '<aside class="sig-sus ic-dock" aria-label="Suspects">')
    .replace(closeX('ic-dock-x'), '');
}
function icWide() { try { return !!(window.matchMedia && window.matchMedia('(min-width: 1040px)').matches); } catch (e) { return false; } }
AFTER_RENDER.push(function () {
  icTipHide();
  if (app.screen === 'treeplay') { icTree(); return; }
  if (app.screen !== 'sigplay') return;
  var g = app.sig;
  if (!g || g.G.solved || g.G.failed) return;
  var h = $app.innerHTML, was = h, mode = icMode(g), icons = mode === 'icons' || (mode === 'caps' && icKnown(g));
  // The dock comes with the icons: in words the empty tray holds the instructions a new player needs, and both do not fit.
  // Not on the starter bench (src/ext/starter.js): Suspects waits there until the job is over, as its button does.
  if (icons && icWide() && !g.sel && !g.endArm && !g.drawer && !g.manual && !g.fixing && !(typeof stBench === 'function' && stBench(g))) {
    var dock = icDockHTML(g);
    if (dock) h = h.replace('<section class="log sig-log"', function (m) { return dock + m; }).replace('class="play sig-play ', 'class="play sig-play has-dock ');
  }
  if (mode !== 'words') h = icDecorate(h, mode === 'caps');
  if (mode === 'caps' && icons) h = h.replace('ic-on ic-caps ', 'ic-on ic-caps ic-known ');
  if (h !== was) $app.innerHTML = h;
});

/* ---------- Settings: words or icons ---------- */
function icSettingHTML() {
  var p = icPref(), opts = [['auto', 'Auto'], ['words', 'Words'], ['icons', 'Icons']];
  return '<div class="set-row"><div><b>Buttons on the bench</b><p class="muted">Auto shows a picture and a name. Hover or hold a button to read what it does.</p></div>' +
    '<span class="ic-set" role="group" aria-label="Buttons on the bench">' + opts.map(function (o) {
      return '<button class="btn small' + (p === o[0] ? ' on' : '') + '" data-act="ic-labels" data-v="' + o[0] + '" aria-pressed="' + (p === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</span></div>';
}
ACT['ic-labels'] = function (el) {
  var v = el && el.getAttribute('data-v');
  if (['auto', 'words', 'icons'].indexOf(v) < 0) return;
  var x = save.x.ui && typeof save.x.ui === 'object' && !Array.isArray(save.x.ui) ? save.x.ui : {};
  x.labels = v;
  save.x.ui = x;
  persist();
  render();
};

/* ---------- tips ---------- */
var icTipEl = null, icTipFor = null, icHoverT = 0, icHoldT = 0, icHideT = 0, icSwallow = false, icDown = null;
function icTipHide() {
  clearTimeout(icHoverT); clearTimeout(icHoldT); clearTimeout(icHideT);
  icTipFor = null;
  if (icTipEl) icTipEl.hidden = true;
}
function icTipShow(el, ms) {
  var text = el && el.getAttribute && el.getAttribute('data-tip');
  if (!text || !document.createElement || !document.body) return;
  if (!icTipEl) { icTipEl = document.createElement('div'); icTipEl.id = 'ic-tip'; icTipEl.className = 'ic-tip'; icTipEl.setAttribute('role', 'tooltip'); document.body.appendChild(icTipEl); }
  icTipEl.textContent = text;                     // plain text: the attribute comes back decoded, and may hold a player's words
  icTipEl.hidden = false;
  icTipFor = el;
  var r = el.getBoundingClientRect(), t = icTipEl.getBoundingClientRect(), vw = window.innerWidth || 0, vh = window.innerHeight || 0;
  var x = Math.max(6, Math.min(vw - t.width - 6, r.left + r.width / 2 - t.width / 2)), y = r.bottom + 6;
  if (y + t.height > vh - 6) y = Math.max(6, r.top - t.height - 6);
  icTipEl.style.left = Math.round(x) + 'px'; icTipEl.style.top = Math.round(y) + 'px';
  clearTimeout(icHideT);
  if (ms) icHideT = setTimeout(icTipHide, ms);
}
function icTipTarget(ev) { var t = ev && ev.target; return t && t.closest ? t.closest('[data-tip]') : null; }
document.addEventListener('mouseover', function (ev) {
  var el = icTipTarget(ev);
  if (!el || el === icTipFor || icDown) return;
  clearTimeout(icHoverT);
  icHoverT = setTimeout(function () { icTipShow(el, 0); }, IC_HOVER_MS);
});
document.addEventListener('mouseout', function (ev) {
  var el = icTipTarget(ev), to = ev && ev.relatedTarget;
  if (el && !(to && el.contains && el.contains(to)) && !icDown) icTipHide();
});
document.addEventListener('focusin', function (ev) {
  var el = icTipTarget(ev);
  try { if (el && el.matches && el.matches(':focus-visible')) icTipShow(el, IC_SHOW_MS); } catch (e) { /* an old browser: no tip on focus */ }
});
document.addEventListener('focusout', function () { if (!icDown) icTipHide(); });
// A long press shows the tip and is not a tap.
document.addEventListener('pointerdown', function (ev) {
  icSwallow = false;
  var el = icTipTarget(ev);
  if (icTipFor && el !== icTipFor) icTipHide();
  if (!el || !ev || ev.pointerType === 'mouse') return;
  icDown = { x: ev.clientX, y: ev.clientY };
  clearTimeout(icHoldT);
  icHoldT = setTimeout(function () { if (icDown) { icSwallow = true; icTipShow(el, IC_SHOW_MS); } }, IC_HOLD_MS);
});
document.addEventListener('pointermove', function (ev) {
  if (icDown && ev && (Math.abs(ev.clientX - icDown.x) > 10 || Math.abs(ev.clientY - icDown.y) > 10)) { icDown = null; clearTimeout(icHoldT); }
});
['pointerup', 'pointercancel'].forEach(function (t) { document.addEventListener(t, function () { icDown = null; clearTimeout(icHoldT); }); });
document.addEventListener('contextmenu', function (ev) { if (icTipTarget(ev) && icSwallow && ev.preventDefault) ev.preventDefault(); });
document.addEventListener('click', function (ev) {
  if (!icSwallow) return;
  icSwallow = false;
  if (ev && ev.stopImmediatePropagation) { ev.stopImmediatePropagation(); ev.preventDefault(); }
}, true);
