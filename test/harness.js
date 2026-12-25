/* Headless harness: runs the built bundle (dist/bundle.js) against a stub DOM, so a test can drive the real UI
   code by "clicking" data-act names and reading the HTML it renders. Build first: node build.js

   const T = require('./harness.js').boot();
   T.click('go', { to: 'academy' });      // like clicking <button data-act="go" data-to="academy">
   T.expect(/Academy/.test(T.html()), 'academy opens');
   T.sane('academy');                      // generic checks: no "undefined"/"NaN" in the markup, tags balanced
   T.done('my feature');                   // prints the tally and exits non-zero on failure

   boot({ store: {...} }) starts with existing saved data; boot({ hash: '#rules' }) starts on a screen;
   boot({ globals: { claude: fake } }) defines window globals before the bundle runs.
   boot({ walk: true }) lets the first-time look around (src/ext/walk.js) start; without it, it never starts on its own.
boot({ starter: true }) keeps the starter bench for a new player (src/ext/starter.js); without it the bench is full.
   boot({ ext: 'window.__app = app;' }) adds script inside the UI closure, like one more src/ext file, for testing hooks.
   Timers do not fire by themselves: T.runTimers() runs whatever setTimeout has queued.
   A fresh boot with no hash opens on the start screen (#start), as a first visit does.
   T.index() is the markup of every section's cards (all sub-tabs); T.where('data-to="svc-rated"') -> 'work/Challenges'. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let fails = 0, checks = 0;       // one tally per test file, shared by every boot() in it

function boot(opts) {
  opts = opts || {};
  let code = fs.readFileSync(path.join(__dirname, '..', 'dist', 'bundle.js'), 'utf8');
  // Script text placed inside the UI closure just before it boots, as if it were one more src/ext file. The harness
  // always adds a peek at the customer's question (src/ext/framing.js), so it can answer it (see explain below).
  const peek = 'window.__frPeek = function () { var g = typeof frCur === "function" ? frCur() : app.sig; return g && typeof frAsking === "function" && frAsking(g) ? g.ex.opts.map(function (o) { return !!o.right; }) : null; };';
  const mark = '/* ui-boot: runs last';
  if (code.indexOf(mark) < 0) throw new Error('harness: could not find where ui-boot starts');
  // opts.opening: true lets the first-visit opening (src/ext/svc-opening.js) play; otherwise #start is the start screen.
  if (!opts.opening) code = code.replace(mark, () => '\nOPEN_FORCE = \'off\';\n' + mark);
  // opts.manAll: the service manual draws every page at once, for tests that read it whole (SIG_MAN_PAGED).
  // opts.bill: true lets a shop's jobs be scored by their bill (sigBillScored in src/ext/signal.js); otherwise every job
  // keeps the count of tests, as the tests written before the bill was the score expect.
  // opts.icons: 'icons' or 'auto' lets the play screen draw icon buttons (src/ext/svc-icons.js); otherwise it stays in words.
  // opts.starter: true keeps the starter bench (src/ext/starter.js) for a new player; otherwise it is off, as the tests
  // written before it expect.
  code = code.replace(mark, () => (opts.bill ? '' : '\nSIG_BILL_FORCE = \'tests\';') + (opts.starter ? '' : '\nST_FORCE = \'off\';') + (opts.walk ? '' : '\nWALK_FORCE = \'off\';') + (opts.keep ? '' : '\nKP_FORCE = \'off\';') + '\nIC_FORCE = ' + (opts.icons === 'icons' ? "'icons'" : opts.icons === 'auto' ? 'null' : "'words'") + ';\n' + (opts.ext || '') + (opts.manAll || process.env.KAPUT_MAN_ALL ? '\nSIG_MAN_PAGED = false;' : '') + '\n' + peek + '\n' + mark);
  const handlers = {}, listeners = {}, capture = {}, els = {}, store = opts.store || {}, timers = [];
  // Several files may listen for the same event. handlers.click(ev) and friends call every listener, in order.
  // Which of them asked to hear the event on the way down (capture) is noted for keyDown below; handlers ignore it.
  function on(key, fn, how) {
    (listeners[key] = listeners[key] || []).push(fn);
    if (how === true || (how && typeof how === 'object' && how.capture)) (capture[key] = capture[key] || []).push(fn);
    handlers[key] = ev => listeners[key].forEach(f => f(ev));
  }
  function el(id) { return els[id] || (els[id] = { id, innerHTML: '', className: '', hidden: true, textContent: '', value: '', focus() {}, select() {}, scrollIntoView() {} }); }
  const sandbox = {
    console, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout: () => {},
    Promise, Math, Date, JSON, Map, Set, Int32Array, Uint8Array, TextEncoder, TextDecoder, btoa, atob,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    location: { hash: opts.hash || '', pathname: '/', search: '' }, navigator: {}, MouseEvent: function () {},
    document: { getElementById: el, querySelector: () => null, addEventListener: (t, f, how) => on(t, f, how) },
    addEventListener: (t, f, how) => on('w:' + t, f, how), scrollTo: () => {}
  };
  sandbox.window = sandbox;
  if (opts.globals) Object.assign(sandbox, opts.globals);      // for example a fake window.claude
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);

  const html = () => els.app.innerHTML;
  function expect(cond, msg) { checks++; if (!cond) { fails++; console.log('  FAIL: ' + msg); } }
  function balanced(h, open, close) { return (h.match(open) || []).length === (h.match(close) || []).length; }
  function sane(where) {
    const h = html(), bad = /(.{0,40}(undefined|NaN|\[object).{0,40})/.exec(h);
    expect(h.length > 200, where + ': rendered something');
    expect(!bad, where + ': no undefined/NaN/[object in markup' + (bad ? ' -> ' + bad[1] : ''));
    // Text saved through the wrong encoding shows up as garbled pairs (GARBLED, below).
    const garbled = GARBLED.exec(h);
    expect(!garbled, where + ': no garbled characters in markup' + (garbled ? ' -> ' + garbled[0] : ''));
    expect(balanced(h, /<svg/g, /<\/svg>/g), where + ': svg tags balanced');
    expect(balanced(h, /<g[ >]/g, /<\/g>/g), where + ': g tags balanced');
    expect(balanced(h, /<button/g, /<\/button>/g), where + ': button tags balanced');
    expect(balanced(h, /<section/g, /<\/section>/g), where + ': section tags balanced');
    expect(balanced(h, /<div/g, /<\/div>/g), where + ': div tags balanced');
  }
  // The customer's question after a solve. Tests written before it existed expect the result at once, so unless a
  // test boots with { explain: 'manual' }, every click and key that leads to the question answers it right.
  function explain(right) {
    const opts2 = sandbox.__frPeek && sandbox.__frPeek();
    if (!opts2) return false;
    const i = opts2.indexOf(right !== false);
    raw('fr-ex', { i: i >= 0 ? i : 0 });
    return true;
  }
  function auto() { if (opts.explain !== 'manual') explain(true); }
  function raw(act, attrs) {
    attrs = attrs || {};
    const target = { disabled: false, getAttribute: k => (k === 'data-act' ? act : (attrs[k.replace('data-', '')] !== undefined ? String(attrs[k.replace('data-', '')]) : null)) };
    handlers.click({ target: { closest: () => target } });
  }
  function click(act, attrs) { raw(act, attrs); auto(); }

  // The section screens (Play, Learn, More ways to play, Community, You), every sub-tab of each, as one string; ends on Play.
  // where(snippet) says which 'section/group' a piece of markup (say 'data-to="svc-rated"') sits in, or ''.
  const SECTIONS = ['home', 'learn', 'work', 'make', 'you'];
  function index() {
    const parts = [];
    for (const sec of SECTIONS) {
      click('go', { to: sec });
      const subs = [...html().matchAll(/data-act="shell-sub" data-sec="([a-z]+)" data-sub="([^"]+)"/g)];
      parts.push('<!--sec:' + sec + '-->' + html());
      for (const s of subs.slice(1)) { click('shell-sub', { sec: s[1], sub: s[2] }); parts.push('<!--sec:' + sec + '-->' + html()); }
      if (subs.length) click('shell-sub', { sec: subs[0][1], sub: subs[0][2] });
    }
    click('go', { to: 'home' });
    return parts.join('\n');
  }
  function where(snip) {
    const h = index(), at = h.indexOf(snip);
    if (at < 0) return '';
    const s = h.lastIndexOf('<!--sec:', at), g = h.lastIndexOf('data-group="', at);
    return h.slice(s + 8, h.indexOf('-->', s)) + '/' + (g > s ? h.slice(g + 12, h.indexOf('"', g + 12)) : '');
  }
  return {
    sandbox, handlers, els, store, html, expect, sane, click, index, where, explain,
    asking: () => !!(sandbox.__frPeek && sandbox.__frPeek()),
    has: act => html().includes('data-act="' + act + '"'),
    change: (id, props) => handlers.change({ target: Object.assign({ id }, props) }),
    input: (id, value) => handlers.input({ target: { id, value } }),
    submit: id => handlers.submit({ target: { id }, preventDefault() {} }),
    hash: h => { sandbox.location.hash = h; handlers['w:hashchange'](); },
    // key('p') sends a keydown as if typed on the page body; pass props to set ctrlKey and so on.
    key: (k, props) => { handlers.keydown(Object.assign({ key: k, target: { tagName: 'BODY', matches: () => false }, preventDefault() {} }, props || {})); auto(); },
    // keyDown('h') sends a keydown in a browser's order: the listeners added with capture hear it first (the window's,
    // then the document's), then the others, and preventDefault() marks the event (defaultPrevented), as a listener
    // that leaves a handled key alone expects. key() above keeps the plain order the older tests were written for.
    // Returns the event.
    keyDown: (k, props) => {
      const ev = Object.assign({ key: k, defaultPrevented: false, target: { tagName: 'BODY', matches: () => false }, preventDefault() { ev.defaultPrevented = true; } }, props || {});
      const first = (capture['w:keydown'] || []).concat(capture.keydown || []);
      first.forEach(f => f(ev));
      (listeners.keydown || []).filter(f => first.indexOf(f) < 0).forEach(f => f(ev));
      (listeners['w:keydown'] || []).filter(f => first.indexOf(f) < 0).forEach(f => f(ev));
      auto();
      return ev;
    },
    runTimers: () => { const due = timers.splice(0); due.forEach(t => t.fn()); },
    saved: () => JSON.parse(store['kaput.v1'] || '{}'),
    done: label => { console.log((label ? label + ': ' : '') + checks + ' checks, ' + (fails ? fails + ' FAILURES' : 'all passed')); process.exit(fails ? 1 : 0); }
  };
}

// What UTF-8 text looks like after a trip through another encoding: a capital A with a circumflex in front of a
// middle dot, three characters where a curly quote was. Built from character codes so this file stays clean.
const ch = n => String.fromCharCode(n);
const GARBLED = new RegExp('.{0,30}(' + ch(0xC2) + '[' + ch(0xA0) + '-' + ch(0xBF) + ']|' + ch(0xE2) + ch(0x20AC) + '|' + ch(0xC3) + '[' + ch(0x80) + '-' + ch(0xBF) + ']).{0,30}');
module.exports = { boot, GARBLED };
