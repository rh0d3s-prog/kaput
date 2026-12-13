/* lessons: follow the Academy guide through every lesson in a real window and check that the part it points at can be
   seen and tapped. Run it in the browser on a scratch build that holds tools/debug-handle.js (see verify-ui):
     eval(await (await fetch('/lessons.js')).text()); LESSONS([[360, 640], [390, 844]]); 'started'
   then read window.LRES in a later call. One row per guide step that names a part:
     seen   percent of the part's own column of points that a tap would reach (its symbol and name)
     centre whether a tap on its middle reaches it
   With every other part of the board picked in turn first, as a curious player would (`strayed` counts those).
   `bad` lists the steps under 90 percent or with a covered middle; `close` the steps where a tap on the panel's
   heading or on the empty board shut the guide. Muted: it stubs audio in the frame. */
window.LESSONS = async function (sizes, page) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), R = window.LRES = { steps: 0, strayed: 0, bad: [], close: [], scroll: [], done: false };
  for (const [w, h] of sizes) {
    document.querySelectorAll('iframe.m').forEach(f => f.remove());
    const f = document.createElement('iframe'); f.className = 'm';
    f.style.cssText = 'position:fixed;left:0;top:0;border:0;z-index:99;width:' + w + 'px;height:' + h + 'px';
    localStorage.setItem('kaput.v1', JSON.stringify({ sound: false, x: { ui: { music: 0 }, walk: { done: 1 } } }));
    f.src = (page || '/site/index.html') + '?' + Date.now() + '#home'; document.body.appendChild(f);
    await new Promise(r => { f.onload = r; }); await wait(500);
    const W = f.contentWindow, D = W.document, X = W.__dbg;
    W.HTMLMediaElement.prototype.play = () => Promise.resolve(); if (W.AudioContext) W.AudioContext.prototype.resume = () => Promise.resolve();
    W.requestAnimationFrame = fn => { fn(0); return 0; };   // a hidden pane draws no frames, and a lifted bench waits for two
    const st = D.createElement('style'); st.textContent = '*{animation:none!important;transition:none!important}'; D.head.appendChild(st);
    const tap = e => e.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true }));
    const q = s => D.querySelector(s), guide = () => q('.acad-guide[data-dismissible]');
    for (let i = 0; i < 14; i++) {
      X.ACT['acad-lesson']({ getAttribute: () => String(i) });
      if (q('[data-act="sig-drawer-close"]')) X.ACT['sig-drawer-close'](null);
      for (let n = 0; n < 12 && guide(); n++) {
        const t = q('.acad-target'), b = q('[data-tour="1"]'), at = w + 'x' + h + ' L' + (i + 1) + ' step ' + (n + 1);
        if (D.scrollingElement.scrollHeight > h + 1) R.scroll.push(at);
        const look = (t, at, stray) => {
          const tile = t.querySelector('.tile') || t, r = t.getBoundingClientRect(), c = tile.getBoundingClientRect(), x = c.left + c.width / 2;
          let hit = 0, all = 0;
          const words = [...t.querySelectorAll('text')].map(e => e.getBoundingClientRect()).filter(e => e.height > 1);
          const top = Math.min(c.top, ...words.map(e => e.top)), bot = Math.max(c.bottom, ...words.map(e => e.bottom));
          const own = y => { const e = D.elementFromPoint(x, y); return !!e && !!e.closest && e.closest('[data-s]') === t; };
          for (let y = top + 2; y < bot - 1; y += 3) { all++; if (own(y)) hit++; }
          const seen = Math.round(100 * hit / Math.max(1, all)), centre = own(c.top + c.height / 2);
          if (stray) R.strayed++; else R.steps++;
          if (seen < 90 || !centre) R.bad.push(at + ' ' + (t.getAttribute('aria-label') || '').split(',')[0] + ' seen ' + seen + ' centre ' + centre + ' y ' + Math.round(r.top) + '-' + Math.round(r.bottom));
        };
        if (t) {
          const id = t.getAttribute('data-s'), g = X.app.sig, was = g.sel;
          look(t, at);
          for (const s of [...new Set([...D.querySelectorAll('.sig-board [data-act="sig-sel"][data-s]')].map(e => e.getAttribute('data-s')))]) {
            if (s === id || s === was) continue;
            g.sel = s; X.render();
            const t2 = q('.acad-target');
            if (t2 && t2.getAttribute('data-s') === id) look(t2, at + ' after ' + s, true);
          }
          g.sel = was; X.render();
          const head = q('.tray.live .tray-head h2');
          if (head) { tap(head); if (!guide()) { R.close.push(at + ' heading'); break; } }
          tap(q('.acad-target')); continue;
        }
        if (!b) break;
        tap(b);
        if (q('[data-act="sig-call-none"]')) tap(q('[data-act="sig-call-none"]'));
        if (q('.sig-manual-panel')) X.ACT['sig-drawer-close'](null);
      }
      const bench = q('.bench');
      if (guide() && bench) { tap(bench); if (!guide()) R.close.push(w + 'x' + h + ' L' + (i + 1) + ' board'); }
      await wait(0);
    }
  }
  R.done = true;
  return R;
};
