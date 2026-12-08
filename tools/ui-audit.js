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
      if (!shown(el)) return;
      var oy = getComputedStyle(el).overflowY;
      if (/(auto|scroll)/.test(oy) && el.scrollHeight > el.clientHeight + 1) worst = Math.max(worst, el.scrollHeight - el.clientHeight);
    });
    return worst;
  }
  function pageH() { return document.documentElement.scrollHeight; }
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
