/* ui-audit: uses the UI the way a player does and reports what goes wrong. Run it on the built page served over
   http (dist/kaput.local.html?v=<n>, a new n after every build so the browser does not serve a cached page), once at
   each viewport: phone 360x640 and 390x844, desktop 1280x720 and 1440x900. Paste it into the console, or send the
   whole file as the text of the browser pane's javascript tool. It needs no other file.

   For every view (a screen, and each of its tabs) it records:
     over     page height minus window height (over 0 means the screen scrolls)
     hscroll  1 when the page scrolls sideways
     inner    the most any region inside the page scrolls by itself (a scrolling text box)
     expands  how far the page grows when a <details> opens (anything that expands in place and moves the page)
   Then it presses each button on the view that opens a panel (an element with data-dismissible appears) and checks
   the panel: it lies inside the window, how much it scrolls inside, and that it closes by its x, by a click outside
   and by Escape, each time leaving the view as it was (same hash, same page height, no panel left open).

   Saved progress (localStorage) is copied at the start and put back at the end. Buttons that navigate, commit or
   share are never pressed (see SKIP). Every press that opens nothing is undone by setting the view up again.
   Options, set before running:
     window.AUDIT_ROUTES = ['service', 'play']   only these views (default: ROUTES below)
     window.AUDIT_MAX = 25                       at most this many buttons pressed per view
     window.AUDIT_SKIP = /my-act/                more data-act names never to press
   Result: the value returned is a short text summary (size, counts, one line per problem), so the javascript tool
   shows it whole; rows also go to console.table. The page reloads at the end (to drop the audit's changes from
   memory), so keep the returned text. A long run can time out in the tool: run a few routes at a time with
   AUDIT_ROUTES. In the browser pane's javascript tool, send the file's text with `await ` in front of it. */
(async function () {
  var ROUTES = ['start', 'home', 'learn', 'work', 'make', 'you', 'trades', 'service', 'service-guide', 'academy',
    'rules', 'guide', 'primers', 'jobs-garage', 'jobs-field', 'jobs-car', 'garage-daily', 'svc-rated', 'sprint', 'week', 'myshop', 'training', 'players',
    'write', 'remix', 'achievements', 'record', 'settings', 'full-cooking', 'proj-motorcycles', 'project', 'play', 'tree', 'lesson'];
  var SKIP = /^(go|back|sig-leave|tree-leave|sig-job|acad-lesson|gd-play|shell-tab|fit-tab|shell-sub)$|yes|confirm|commit|publish|share|copy|delete|remove|reset|clear|import|export|signoff|hand-?back|unpublish|vote|thumb|rename|save|start-again|restart/;
  if (window.AUDIT_SKIP) SKIP = new RegExp(SKIP.source + '|' + window.AUDIT_SKIP.source);
  var MAX = window.AUDIT_MAX || 25, routes = window.AUDIT_ROUTES || ROUTES;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms || 140); }); };
  var app = function () { return document.getElementById('app'); };
  var press = function (el) { if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return !!el; };
  var q = function (sel) { return document.querySelector(sel); };
  var saved = {};
  try { for (var k = 0; k < localStorage.length; k++) { var key = localStorage.key(k); saved[key] = localStorage.getItem(key); } } catch (e) { saved = null; }

  function shown(el) {
    if (!el || el.closest('[hidden]')) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  }
  function panels() {
    return Array.prototype.filter.call(document.querySelectorAll('#app [data-dismissible]'), shown);
  }
  function innerScroll(root) {
    var worst = 0;
    Array.prototype.forEach.call([root].concat(Array.prototype.slice.call(root.querySelectorAll('*'))), function (el) {
      if (!shown(el) || el.tagName === 'TEXTAREA') return;   // a text box is an editor: its text scrolls by nature
      var oy = getComputedStyle(el).overflowY;
      if (/(auto|scroll)/.test(oy) && el.scrollHeight > el.clientHeight + 1) worst = Math.max(worst, el.scrollHeight - el.clientHeight);
    });
    return worst;
  }
  function pageH() { return document.documentElement.scrollHeight; }
  // Words that collide or are cut. Every visible piece of text (each line of an HTML text node, each SVG <text>) is a
  // box; two boxes from different texts in the same layer (the page, or one panel) that cross by more than 2px are an
  // overlap; a box that sticks out of an ancestor that hides its overflow, or out of the window, is cut.
  function tlabel(el, txt) {
    var c = (el.getAttribute && el.getAttribute('class') || '').split(/\s+/)[0];
    return el.tagName.toLowerCase() + (c ? '.' + c : '') + ' "' + txt.replace(/\s+/g, ' ').trim().slice(0, 22) + '"';
  }
  function textBoxes(root) {
    var out = [], walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = walker.nextNode())) {
      var el = n.parentElement;
      if (!el || !/\S/.test(n.data) || el.closest('script,style,title,desc,defs,mask,clipPath,symbol,option')) continue;
      if (el.closest('svg')) continue;
      if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (!shown(el)) continue;
      var er = el.getBoundingClientRect();
      if (er.width <= 2 || er.height <= 2) continue;   // words for screen readers only (sr-only), not drawn
      // A line's box runs from the font's ascent to its descent, taller than the ink: with a tight line height two
      // lines' boxes cross while their letters do not. Keep the middle 0.9em of each line.
      var rg = document.createRange(), fs = parseFloat(getComputedStyle(el).fontSize) || 16; rg.selectNodeContents(n);
      Array.prototype.forEach.call(rg.getClientRects(), function (q) {
        var mid = (q.top + q.bottom) / 2, r = { left: q.left, right: q.right, width: q.width, top: Math.max(q.top, mid - .45 * fs), bottom: Math.min(q.bottom, mid + .45 * fs) };
        r.height = r.bottom - r.top;
        if (r.width > 1 && r.height > 1) out.push({ el: el, node: n, r: r, txt: n.data });
      });
    }
    Array.prototype.forEach.call(root.querySelectorAll('svg text'), function (t) {
      if (t.parentElement && t.parentElement.closest('text')) return;
      if (!/\S/.test(t.textContent) || (t.checkVisibility && !t.checkVisibility({ opacityProperty: true, visibilityProperty: true }))) return;
      if (t.closest('defs,symbol,mask,clipPath,[hidden]')) return;
      var r = t.getBoundingClientRect();
      if (r.width > 1 && r.height > 1) out.push({ el: t, node: t, r: r, txt: t.textContent, svg: true });
    });
    return out;
  }
  function textIssues(root, layerOf) {
    var boxes = textBoxes(root), found = [], seen = {};
    function add(t) { if (!seen[t]) { seen[t] = 1; found.push(t); } }
    boxes.forEach(function (b) {
      var r = b.r;
      // What shows of the box: the part inside every ancestor that hides or scrolls its overflow.
      var v = { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, cut = null, fixed = false;
      for (var a = b.el; a && a !== document.documentElement; a = a.parentElement) {
        var as = getComputedStyle(a);
        if (fixed) break;                        // a fixed panel is not clipped by the boxes it was written in
        fixed = as.position === 'fixed';
        if (!/(hidden|clip|auto|scroll)/.test(as.overflowX + as.overflowY) || (a.clientWidth <= 2 && a.clientHeight <= 2)) continue;
        var ar = a.getBoundingClientRect();
        if (!cut && /(hidden|clip)/.test(as.overflowX + as.overflowY) && !/(auto|scroll)/.test(as.overflowX + as.overflowY) &&
          (r.right > ar.right + 2 || r.left < ar.left - 2 || r.bottom > ar.bottom + 3 || r.top < ar.top - 3)) cut = a;
        v.left = Math.max(v.left, ar.left); v.right = Math.min(v.right, ar.right); v.top = Math.max(v.top, ar.top); v.bottom = Math.min(v.bottom, ar.bottom);
      }
      b.v = v; b.gone = v.right - v.left <= 1 || v.bottom - v.top <= 1;
      // Out of the window, and not in a box that hides or scrolls it (a board that pans sideways is fine).
      if (!b.gone && (v.right > innerWidth + 2 || v.left < -2)) add('text outside the window: ' + tlabel(b.el, b.txt));
      // A sticky bar (the tray's tools, a sheet's head) floats over the text that scrolls under it.
      b.stk = null;
      for (var s = b.el; s && s !== document.documentElement; s = s.parentElement) if (/sticky|fixed/.test(getComputedStyle(s).position)) { b.stk = s; break; }
      if (b.svg || !cut) return;
      // Cut on purpose: an ellipsis or a line clamp (on the text or on the box that clips it).
      var cs = getComputedStyle(b.el), ks = getComputedStyle(cut);
      if (cs.textOverflow === 'ellipsis' || ks.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none' || ks.webkitLineClamp !== 'none') return;
      add('text cut: ' + tlabel(b.el, b.txt) + ' in ' + tlabel(cut, ''));
    });
    boxes = boxes.filter(function (b) { return !b.gone; });
    for (var i = 0; i < boxes.length; i++) for (var j = i + 1; j < boxes.length; j++) {
      var A = boxes[i], B = boxes[j];
      if (A.node === B.node) continue;
      if (A.stk !== B.stk && ((A.stk && !A.stk.contains(B.el)) || (B.stk && !B.stk.contains(A.el)))) continue;
      if (A.svg && B.svg && A.el.closest('svg') !== B.el.closest('svg')) continue;
      if (A.svg !== B.svg && (A.el.contains(B.el) || B.el.contains(A.el))) continue;
      var w = Math.min(A.v.right, B.v.right) - Math.max(A.v.left, B.v.left), h = Math.min(A.v.bottom, B.v.bottom) - Math.max(A.v.top, B.v.top);
      if (w <= 2 || h <= 3) continue;
      if (layerOf && layerOf(A.el) !== layerOf(B.el)) continue;
      add('text overlap: ' + tlabel(A.el, A.txt) + ' x ' + tlabel(B.el, B.txt) + ' (' + Math.round(w) + 'x' + Math.round(h) + ')');
    }
    return found;
  }
  function layer(el) { var d = el.closest('[data-dismissible]'); return d ? d.getAttribute('data-dismissible') : ''; }
  // window.AUDIT_TEXT_ONLY = true: only leave the words check behind, as window.auditText(root), for a script that
  // reaches its own states (every job's board, say) and checks each; nothing is pressed and the page stays.
  if (window.AUDIT_TEXT_ONLY) { window.auditText = function (root) { return textIssues(root || app(), layer); }; return 'auditText ready'; }
  // A selector that finds the same button again after a re-render: its data-act plus its other data-* attributes.
  function sig(el) {
    var s = (el.tagName || '').toLowerCase();
    Array.prototype.forEach.call(el.attributes, function (a) {
      if (/^data-/.test(a.name)) s += '[' + a.name + '="' + CSS.escape(a.value) + '"]';
    });
    return s;
  }
  function setups(name) {
    // Each view is set up from nothing, so a press that changed the screen can be undone by setting it up again.
    if (name === 'play') return async function () {
      location.hash = 'jobs-garage'; await wait(); press(q('[data-act="sig-job"]')); await wait(); press(q('[data-act="sig-drawer-close"]')); await wait();
    };
    // 'result': the first plumbing job played through on its par line, then the customer's question answered.
    if (name === 'result') return async function () {
      location.hash = 'jobs-plumbing'; await wait(); press(q('[data-act="sig-job"]')); await wait(); press(q('[data-act="sig-drawer-close"]')); await wait();
      var S = window.KaputSignal, set = window.KaputSignalContent.sets().filter(function (s) { return s.id === 'plumbing'; })[0];
      var v = S.validate(set.jobs[0].rig, 200000), c = S.culprit(v.C);
      async function hit(act, attr, val) { press(q('[data-act="' + act + '"]' + (attr ? '[data-' + attr + '="' + val + '"]' : ''))); await wait(); }
      for (var i = 0; i < v.line.length; i++) { var a = v.line[i]; await hit('sig-sel', 's', 'p' + a.p); await hit('sig-' + a.k); }
      await hit('sig-sel', 's', 'p' + c.p); await hit('sig-fix'); await hit('sig-mode', 'mode', c.mode); await hit('sig-fix-yes');
      if (q('[data-act="fr-ex"]')) await hit('fr-ex', 'i', 0);
    };
    if (name === 'tree') return async function () {
      location.hash = 'jobs-car'; await wait(); press(q('[data-act="sig-job"]')); await wait(); press(q('[data-act="tree-drawer-close"]')); await wait();
    };
    if (name === 'lesson') return async function () {
      location.hash = 'academy'; await wait(); press(q('[data-act="acad-lesson"][data-i="2"]')); await wait();
    };
    return async function () { location.hash = 'x-audit'; await wait(40); location.hash = name; await wait(); };
  }
  function tabsOf() {
    return Array.prototype.filter.call(document.querySelectorAll('#app [data-act="shell-sub"], #app [data-act="fit-tab"]'), shown).map(sig);
  }

  var rows = [], problems = [];
  async function probe(view, setup) {
    var row = { view: view, over: Math.max(0, pageH() - innerHeight), hscroll: document.documentElement.scrollWidth > innerWidth ? 1 : 0,
      inner: innerScroll(app()), expands: 0, panels: 0, issues: '' };
    var issues = [];
    var words = textIssues(app(), layer);
    row.text = words.length;
    words.forEach(function (t) { issues.push(t); });
    Array.prototype.forEach.call(document.querySelectorAll('#app details'), function (d) {
      if (!shown(d) || d.open) return;
      var h0 = pageH(); d.open = true; var grow = pageH() - h0; d.open = false;
      row.expands = Math.max(row.expands, grow);
    });
    var hash0 = location.hash, h0 = pageH(), open0 = panels().map(function (p) { return p.getAttribute('data-dismissible'); });
    var seen = {}, buttons = Array.prototype.filter.call(document.querySelectorAll('#app [data-act]'), function (b) {
      if (!shown(b) || b.closest('[data-dismissible]') || b.disabled) return false;
      var act = b.getAttribute('data-act'), s = sig(b);
      if (SKIP.test(act) || seen[s]) return false;
      return (seen[s] = true);
    }).slice(0, MAX).map(sig);
    for (var i = 0; i < buttons.length; i++) {
      var s = buttons[i];
      if (!press(q(s))) continue;
      await wait();
      // A button that leads to another screen (starting a job, say) is not a panel opener: undo and go on.
      if (location.hash !== hash0) { await setup(); continue; }
      var fresh = panels().filter(function (p) { return open0.indexOf(p.getAttribute('data-dismissible')) < 0; });
      if (!fresh.length) { if (location.hash !== hash0 || pageH() !== h0 || panels().length !== open0.length) await setup(); continue; }
      var p = fresh[fresh.length - 1], act = p.getAttribute('data-dismissible'), r = p.getBoundingClientRect(), what = s + ' -> ' + act;
      row.panels++;
      if (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) issues.push(what + ': outside the window ' + [r.top, r.left, r.bottom, r.right].map(Math.round).join(','));
      var sc = innerScroll(p);
      if (sc > 0) issues.push(what + ': scrolls inside by ' + sc + 'px');
      textIssues(p).forEach(function (t) { issues.push(what + ': ' + t); });
      if (pageH() - innerHeight > row.over) issues.push(what + ': the page scrolls while it is open');
      var ways = [
        ['x', function () { return press(p.querySelector('.x-close[data-act="' + act + '"]')); }],
        ['outside', function () { return press(app()); }],
        ['Escape', function () { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); return true; }]
      ];
      for (var w = 0; w < ways.length; w++) {
        if (w > 0) {
          // A button that is gone once its panel closed (Run it again starts a new job, a lesson guide steps on) cannot
          // open it again: that is not a fault of the panel.
          if (!q(s)) break;
          press(q(s)); await wait();
          p = panels().filter(function (x) { return x.getAttribute('data-dismissible') === act; }).pop();
          if (!p) { issues.push(what + ': did not open again'); break; }
        }
        if (!ways[w][1]()) { issues.push(what + ': has no x button'); continue; }
        await wait();
        var still = panels().some(function (x) { return x.getAttribute('data-dismissible') === act; });
        if (still) { issues.push(what + ': does not close by ' + ways[w][0]); await setup(); continue; }
        if (location.hash !== hash0) { issues.push(what + ': closing by ' + ways[w][0] + ' changed the screen to ' + location.hash); await setup(); }
        else if (pageH() !== h0) issues.push(what + ': closing by ' + ways[w][0] + ' left the page ' + (pageH() - h0) + 'px taller');
      }
    }
    row.issues = issues.length ? issues.length + ' (see problems)' : '';
    issues.forEach(function (t) { problems.push(view + ': ' + t); });
    if (row.over > 0) problems.push(view + ': the page scrolls by ' + row.over + 'px');
    if (row.hscroll) problems.push(view + ': the page scrolls sideways');
    if (row.expands > 0) problems.push(view + ': a section expands in place by ' + row.expands + 'px');
    rows.push(row);
  }

  for (var n = 0; n < routes.length; n++) {
    var name = routes[n], setup = setups(name);
    try {
      await setup();
      var tabs = tabsOf();
      if (!tabs.length) { await probe(name, setup); continue; }
      for (var t = 0; t < tabs.length; t++) {
        var tsel = tabs[t], label = ((q(tsel) || {}).textContent || String(t)).trim().slice(0, 24);
        var tabSetup = (function (base, ts) { return async function () { await base(); press(q(ts)); await wait(); }; })(setup, tsel);
        await tabSetup();
        await probe(name + '/' + label, tabSetup);
      }
    } catch (e) { problems.push(name + ': the audit failed here: ' + e.message); }
  }

  // Put saved progress back, then reload so the page's own copy of it (in memory) cannot write over it again.
  if (saved) {
    try { localStorage.clear(); Object.keys(saved).forEach(function (k) { localStorage.setItem(k, saved[k]); }); } catch (e) {}
    setTimeout(function () { location.hash = 'home'; location.reload(); }, 60);
  }
  var size = innerWidth + 'x' + innerHeight;
  window.AUDIT_LAST = { size: size, rows: rows, problems: problems };
  console.table(rows);
  return size + ': ' + rows.length + ' views, ' + rows.reduce(function (a, r) { return a + r.panels; }, 0) + ' panels, ' +
    problems.length + ' problems' + (problems.length ? '\n' + problems.join('\n') : '');
})();
