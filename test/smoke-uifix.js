/* Interface defects found in review, on the shared glue: a pasted progress code, a two-step button left armed by a
   form, and keyboard focus across redraws. Each block below failed before its fix. */
'use strict';
const { boot } = require('./harness.js');
const packProgress = p => 'KPS1.' + Buffer.from(JSON.stringify(p)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const today = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());

console.log('1. a pasted progress code cannot put markup on the page');
{
  const T = boot({ hash: '#home', ext: 'window.__screens = SCREENS;' });
  const evil = '<img src=x onerror=alert(1)>';
  const prog = { x: { signal: { daily: { [today]: { stars: 3, total: evil, par: '<b>2</b>', verdict: evil, share: evil } }, jobs: { [evil]: { stars: evil } } },
    srated: { r: evil, hist: [{ r: 1000, rr: 900, t: evil, o: evil }] }, gdaily: { days: { [today]: { stars: 2, total: evil, verdict: evil } } } }, log: [{ k: 'service', id: evil, s: 1, c: evil, par: evil }] };
  T.click('go', { to: 'settings' });
  T.els['restore-code'] = { value: packProgress(prog) };
  T.submit('restore-form'); T.click('set-restore-yes');
  T.expect(/Progress restored/.test(T.html()), 'the code is restored');
  Object.keys(T.sandbox.__screens).forEach(sc => {
    try { T.hash('#' + sc); T.sane(sc + ' after restore'); } catch (e) { T.expect(false, sc + ' throws ' + e.message); }
    T.expect(!/<img src=x/.test(T.html()) && !/<b>2<\/b>/.test(T.html()), sc + ': no injected markup');
  });
}

console.log('2. a form does not leave a two-step button armed');
{
  const T = boot({ hash: '#settings' });
  T.click('set-erase');
  T.expect(/Really erase everything\?/.test(T.html()), 'first tap arms');
  T.els['restore-code'] = { value: 'junk' }; T.submit('restore-form');
  T.expect(!/Really erase everything\?/.test(T.html()), 'submitting the restore form disarms Erase');
  T.click('set-erase'); T.click('set-erase-no');
  T.expect(!/Really erase everything\?/.test(T.html()) && /Settings/.test(T.html()), 'Keep it withdraws the question');
}

console.log('3. keyboard focus survives a redraw');
{
  const T = boot({ hash: '#settings' });
  const doc = T.sandbox.document, app = T.els.app, focused = [];
  // A minimal DOM for this check only: elements with data-act are parsed out of the markup when asked for.
  function fakeEl(attrs) {
    const list = Object.keys(attrs).map(name => ({ name, value: attrs[name] }));
    const el = { attributes: list, getAttribute: k => (k in attrs ? attrs[k] : null), focus: opt => { focused.push([attrs, opt]); doc.activeElement = el; } };
    return el;
  }
  app.contains = () => true;
  app.querySelectorAll = () => {
    const out = [], re = /<\w+\s([^>]*\bdata-act="[^"]*"[^>]*)>/g;
    let m;
    while ((m = re.exec(app.innerHTML))) {
      const attrs = {}, ar = /([\w-]+)="([^"]*)"/g;
      let a;
      while ((a = ar.exec(m[1]))) attrs[a[1]] = a[2];
      out.push(fakeEl(attrs));
    }
    return out;
  };
  doc.activeElement = fakeEl({ 'data-act': 'fit-tab', 'data-view': 'settings', 'data-tab': 'progress', class: 'subtab' });
  T.click('fit-tab', { view: 'settings', tab: 'progress' });
  T.expect(focused.length === 1 && focused[0][0]['data-tab'] === 'progress' && focused[0][1] && focused[0][1].preventScroll === true, 'the tab keeps focus, without scrolling');
  focused.length = 0;
  const input = doc.getElementById('restore-code');
  input.focus = opt => focused.push(['restore-code', opt]);
  input.setSelectionRange = (a, b) => focused.push(['caret', a, b]);
  doc.activeElement = { id: 'restore-code', selectionStart: 2, selectionEnd: 2, focus() {} };     // the field before the redraw
  T.click('sound');
  T.expect(focused.length === 2 && focused[0][0] === 'restore-code' && focused[1].join() === 'caret,2,2', 'a focused field keeps focus by its id, and its caret');
  focused.length = 0;
  doc.activeElement = fakeEl({ 'data-act': 'gone-away' });
  T.click('go', { to: 'home' });
  T.expect(focused.length === 0, 'nothing is focused when the element is gone');
  T.done('uifix');
}
