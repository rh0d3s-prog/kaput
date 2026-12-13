/* hands: checks the game the way a hand meets it, not only as it is drawn. Browser only; set up as for sweep.js (a
   scratch copy with debug-handle.js, ui-audit.js in dist/, tools in dist/t/), then
     for (const f of ['bot', 'monkey', 'sweep', 'hands']) (0, eval)(await (await fetch('/t/' + f + '.js')).text())
   Each runs un-awaited and fills window.HR (read it later; HR.done says it finished):
     TAPS(w, h)          every screen: does a tap on the middle of each button reach that button
     PICKS(w, h)         every written board: each part picked in turn; is the picked part on view, do the tools take a tap
     MESSY(w, h, how)    every written board played badly: 'lose' three wrong fixes, 'all' every part measured,
                         'scope' every part scoped with all covers open, 'hint' the hint pressed until it runs out
     DEEP(w, h)          whole machines: every board, each part picked
     HEAR(w, h)          every screen and board as a screen reader and a keyboard meet it: names, roles, ids, headings,
                         and where the focus is after each press
   An issue is listed once with a count and one example. */
window.HR = { done: true };
(function () {
  const J = window.HJ = { n: 0, iss: {}, err: {} };
  const iss = (k, tag, v) => { const q = J.iss[k] = J.iss[k] || { n: 0, ex: [] }; q.n++; if (q.ex.length < 3) q.ex.push(tag + (v ? ' [' + v + ']' : '')); };
  const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });   // lets the page answer between jobs; timers are slow in a hidden pane
  const reset = () => { J.n = 0; J.iss = {}; J.err = {}; J.lift = 0; };
  const nm = e => (e.getAttribute('data-act') || e.tagName.toLowerCase()) + '.' + ((e.getAttribute('class') || '').split(' ')[0]);
  const quiet = async (w, h, save) => {
    const W = await OPEN(w, h, save); W.requestAnimationFrame = fn => { fn(0); return 0; };
    W.HTMLMediaElement.prototype.play = () => Promise.resolve(); if (W.AudioContext) W.AudioContext.prototype.resume = () => Promise.resolve();
    W.onerror = m => { J.err[m] = (J.err[m] || 0) + 1; };
    return W;
  };
  // What a tap at the middle of e reaches. Clipped by a scroll box or outside the window: null (not judged).
  const reach = (W, e) => {
    const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return null;
    const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x >= W.innerWidth || y >= W.innerHeight) return null;
    for (let n = e.parentElement; n; n = n.parentElement) { const c = W.getComputedStyle(n); if (c.visibility === 'hidden' || c.display === 'none' || c.pointerEvents === 'none') return null; if (/auto|scroll|hidden|clip/.test(c.overflowY)) { const b = n.getBoundingClientRect(); if (y > b.bottom - 1 || y < b.top + 1 || x > b.right || x < b.left) return null; } }
    const t = W.document.elementFromPoint(x, y); if (!t) return null;
    return { ok: e === t || e.contains(t) || t.contains(e) && !t.closest('[data-act]') && t.tagName === 'LABEL', t: t };
  };
  const topPanel = d => { const b = [...d.querySelectorAll('.fit-sheet-back:not([hidden]) > .fit-sheet, .sig-drawer, .sig-manual-panel, .log-open .sig-log')].filter(e => e.getBoundingClientRect().height > 4); return b[b.length - 1] || null; };
  const taps = window.HTAPS = (W, tag) => {
    const d = W.document, top = topPanel(d);
    (top || d).querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[data-act]').forEach(e => {
      if (e.disabled || e.closest('[inert]') || e.closest('svg')) return;
      const q = reach(W, e); if (!q || q.ok) return;
      if (!top && q.t.closest('.tray.live, .acad-guide')) return;       // the part panel may cover the bench: it closes
      if (!top && q.t.closest('.bench.an-lift')) { J.lift = (J.lift || 0) + 1; return; }   // the bench lifts over the ticket until the panel closes
      iss('blocked ' + nm(e) + ' by ' + nm(q.t), tag, (e.textContent || '').trim().slice(0, 20));
    });
  };
  const size = (W, tag) => { const s = W.document.scrollingElement; if (s.scrollHeight > W.innerHeight + 1) iss('page scroll', tag, s.scrollHeight - W.innerHeight); if (s.scrollWidth > W.innerWidth + 1) iss('side scroll', tag, s.scrollWidth - W.innerWidth); };
  const words = (W, tag) => { let t; try { t = W.auditText(W.document.getElementById('app')); } catch (e) { } (t || []).forEach(q => iss('text ' + String(q).replace(/\d+/g, '#').slice(0, 60), tag, String(q).slice(0, 110))); if (/undefined|NaN|\[object|null(?![a-z])/.test(W.document.getElementById('app').innerText)) iss('junk word', tag, (/.{0,25}(undefined|NaN|\[object|null).{0,15}/.exec(W.document.getElementById('app').innerText) || [''])[0]); };
  const state = window.HSTATE = (W, tag) => { J.n++; taps(W, tag); size(W, tag); words(W, tag); };
  const start = (W, st, j) => { const D = W.__dbg; D.ACT['sig-job'](el({ set: st.id, id: j.id })); const g = D.app.sig; if (g) { g.drawer = ''; g.fxIntro = 1; D.render(); } return g; };
  const run = async (name, fn) => { reset(); window.HR = { name: name, done: false }; try { await fn(); } catch (e) { J.err['STOP ' + e.message] = (e.stack || '').split('\n')[1]; } window.HR = { name: name, n: J.n, iss: J.iss, err: J.err, lift: J.lift, done: true }; return window.HR; };
  const each = async (W, fn) => { for (const st of W.__dbg.SC.sets()) for (const j of st.jobs) { if (j.tree) continue; try { fn(st, j, st.id + '/' + j.id); } catch (e) { J.err[st.id + '/' + j.id + ' ' + e.message] = 1; } await tick(); } };
  window.TAPS = (w, h, save) => run('taps ' + w + 'x' + h, async () => { const W = await quiet(w, h, save), D = W.__dbg; for (const k in D.SCREENS) { if (/play$|^project$/.test(k)) continue; try { D.go(k); state(W, k); } catch (e) { J.err[k + ' ' + e.message] = 1; } await tick(); } });
  const onView = (W, part, tag) => {
    const d = W.document, t = part.querySelector('.tile') || part, r = t.getBoundingClientRect(), x = r.left + r.width / 2;
    let hit = 0, n = 0; for (let y = r.top + 2; y < r.bottom - 1; y += Math.max(2, r.height / 8)) { n++; const q = d.elementFromPoint(x, y); if (q && q.closest && (q.closest('[data-s]') === part || (!part.querySelector('.tile') && q.closest('svg') && q.closest('svg') === part.closest('svg')))) hit++; }
    const s = Math.round(100 * hit / Math.max(1, n)); if (d.querySelector('.acad-target') && !part.matches('.acad-target')) return;   // in a lesson the part to tap next comes first
    if (s < 60) iss('picked part hidden', tag, s + '% y ' + Math.round(r.top) + '-' + Math.round(r.bottom));
  };
  window.PICKS = (w, h) => run('picks ' + w + 'x' + h, async () => { const W = await quiet(w, h), D = W.__dbg, d = W.document;
    await each(W, (st, j, tag) => { const g = start(W, st, j); if (!g) return; const ids = [...new Set([...d.querySelectorAll('[data-act="sig-sel"][data-s]')].map(e => e.getAttribute('data-s')))];
      ids.forEach(s => { g.sel = s; D.render(); J.n++; const p = d.querySelector('.sig-board .sel, .sig-text .sel'); if (p && p.closest('svg')) onView(W, p, tag + ' ' + s); taps(W, tag + ' ' + s); size(W, tag + ' ' + s); }); }); });
  window.MESSY = (w, h, how) => run('messy ' + how + ' ' + w + 'x' + h, async () => { const W = await quiet(w, h), D = W.__dbg, A = D.ACT, S = D.KS;
    await each(W, (st, j, tag) => { const g = start(W, st, j); if (!g) return; const P = g.rig.parts, pick = s => { if (g.sel !== s) A['sig-sel'](el({ s: s })); };
      if (how === 'lose') {
        const c = S.culprit(g.G.C), bad = P.map((p, i) => i).filter(i => i !== (c ? c.p : -1) && !P[i].s); let k = 0;
        for (const i of bad) { if (g.G.failed || g.G.solved || k > 2) break; const before = g.G.steps.length; pick('p' + i); A['sig-fix'](el({})); if (!g.fixing) { continue; } state(W, tag + ' ask ' + (k + 1)); A['sig-mode'](el({ mode: 0 })); A['sig-fix-yes'](el({})); if (g.G.steps.length > before) { k++; state(W, tag + ' wrong ' + k); } }
        if (!g.G.failed && !g.G.solved) iss('three wrong fixes did not end it', tag, k + ' wrong, ' + JSON.stringify(g.G.verdict || ''));
        return;
      }
      if (how === 'hint') { for (let i = 0; i < 6 && !g.G.solved && !g.G.failed; i++) { const n = g.G.steps.length; A['sig-hint'](el({})); state(W, tag + ' hint ' + (i + 1)); if (g.G.steps.length === n && i > 0) break; } return; }
      if (how === 'scope') (g.rig.modules || []).forEach((m, i) => { pick('m' + i); if (W.document.querySelector('[data-act="sig-open"]')) A['sig-open'](el({})); });
      P.forEach((p, i) => { if (g.G.solved || g.G.failed) return; pick('p' + i); const b = W.document.querySelector('.tray [data-act="' + (how === 'scope' ? 'sig-scope' : 'sig-meter') + '"]'); if (b && !b.disabled) A[how === 'scope' ? 'sig-scope' : 'sig-meter'](el({})); if (g.calling && A['sig-call-none']) A['sig-call-none'](el({})); });
      state(W, tag + ' all read'); g.sel = ''; D.render(); state(W, tag + ' board full');
      ['brief', 'log', 'sus', 'manual'].forEach(a => { if (a === 'manual') A['sig-manual'](el({})); else A['sig-drawer'](el({ d: a })); state(W, tag + ' ' + a); A['sig-drawer-close'](el({})); });
    }); });
  window.DEEP = (w, h) => run('deep ' + w + 'x' + h, async () => { const W = await quiet(w, h), D = W.__dbg, d = W.document, A = D.ACT;
    for (const st of D.SC.sets()) for (const j of st.jobs) { if (!j.tree) continue; try { D.treeStart(j, { kind: 'job', set: st.id, id: j.id }); const g = D.app.tree; if (!g) { iss('no tree', st.id + '/' + j.id); continue; } g.drawer = ''; D.render(); state(W, st.id + '/' + j.id);
      [...new Set([...d.querySelectorAll('.tree-board [data-s]')].map(e => e.getAttribute('data-s')))].forEach(s => { g.sel = s; D.render(); const p = d.querySelector('.tree-board .sel'); if (p) onView(W, p, j.id + ' ' + s); state(W, j.id + ' ' + s); }); } catch (e) { J.err[j.id + ' ' + e.message] = 1; } await tick(); } });
  const said = (W, e) => { const d = W.document, by = e.getAttribute('aria-labelledby'); return (by ? by.split(/\s+/).map(i => (d.getElementById(i) || {}).textContent || '').join(' ') : e.getAttribute('aria-label') || [...e.childNodes].map(n => n.nodeType === 3 ? n.data : n.nodeType === 1 && n.getAttribute('aria-hidden') !== 'true' ? said(W, n) : '').join(' ') || e.getAttribute('title') || (e.labels && e.labels[0] && e.labels[0].textContent) || e.getAttribute('placeholder') || '').trim(); };
  const seen = (W, e) => { const r = e.getBoundingClientRect(), c = W.getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden'; };
  const hear = window.HHEAR = (W, tag) => {
    const d = W.document; J.n++;
    d.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[tabindex="0"]').forEach(e => { if (!seen(W, e)) return; if (!said(W, e)) iss('no name: ' + nm(e), tag); if (e.getAttribute('role') === 'button' && e.tabIndex < 0) iss('button not reachable by Tab: ' + nm(e), tag); if (e.parentElement.closest('button,a[href]')) iss('button inside a button: ' + nm(e), tag); });
    d.querySelectorAll('[data-act]').forEach(e => { if (seen(W, e) && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL)$/i.test(e.tagName) && !e.getAttribute('role')) iss('pressable with no role: ' + nm(e), tag); });
    const ids = {}; d.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1; }); Object.keys(ids).forEach(i => { if (ids[i] > 1) iss('same id twice: ' + i.replace(/\d+/g, '#'), tag); });
    d.querySelectorAll('[aria-expanded],[aria-pressed],[aria-selected],[aria-checked]').forEach(e => ['aria-expanded', 'aria-pressed', 'aria-selected', 'aria-checked'].forEach(a => { const v = e.getAttribute(a); if (v !== null && !/^(true|false|mixed)$/.test(v)) iss('odd ' + a + ' "' + v + '"', tag); }));
    d.querySelectorAll('[role=tab]').forEach(e => { if (!e.closest('[role=tablist]')) iss('tab outside a tab list: ' + nm(e), tag); });
    d.querySelectorAll('img:not([alt])').forEach(() => iss('picture with no words', tag));
    if (!d.querySelector('h1, [role=heading][aria-level="1"]')) iss('no main heading', tag);
    const p = topPanel(d); if (p && !p.closest('[role=dialog],[role=region],section,aside') ) iss('panel with no role: ' + p.className.split(' ')[0], tag); if (p) { const q = p.closest('[role=dialog]'); if (q && !said(W, q).slice(0, 1)) iss('dialog with no name', tag); }
  };
  // Press a button from the keyboard (focus, then click, as Enter does): the focus must not fall back to the page.
  const press = (W, e, tag) => { const a = nm(e); e.focus(); if (W.document.activeElement !== e) { iss('cannot hold the focus: ' + a, tag); return; } e.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); e.dispatchEvent(new W.MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 })); const f = W.document.activeElement; if (!f || f === W.document.body) iss('focus lost after ' + a, tag); };
  window.HEAR = (w, h) => run('hear ' + w + 'x' + h, async () => { const W = await quiet(w, h), D = W.__dbg, d = W.document;
    for (const k in D.SCREENS) { if (/play$|^project$/.test(k)) continue; try { D.go(k); hear(W, k); const acts = [...new Set([...d.querySelectorAll('.wrap button[data-act]')].map(e => e.getAttribute('data-act')))].filter(a => !/^(go|sound|set-|walk|jump)/.test(a)); for (const a of acts) { D.go(k); const e = d.querySelector('.wrap button[data-act="' + a + '"]'); if (e && !e.disabled && seen(W, e)) { press(W, e, k); hear(W, k + ' ' + a); } } } catch (e) { J.err[k + ' ' + e.message] = 1; } await tick(); }
    let i = 0; for (const st of D.SC.sets()) for (const j of st.jobs) { if (j.tree || i++ % 12) continue; const tag = st.id + '/' + j.id; let g = start(W, st, j); hear(W, tag);
      for (const a of ['sig-sel', 'sig-meter', 'sig-scope', 'sig-fix', 'sig-fix-no', 'sig-unsel', 'sig-drawer', 'sig-drawer-close', 'sig-manual', 'sig-drawer-close', 'sig-hint', 'sig-drawer-close']) { const e = d.querySelector('.sig-play [data-act="' + a + '"]'); if (!e || !seen(W, e)) continue; press(W, e, tag); hear(W, tag + ' ' + a); if (g.calling) press(W, d.querySelector('[data-act="sig-call-none"]'), tag); } await tick(); }
  });
  window.HSHOW = () => JSON.stringify({ name: HR.name, done: HR.done, n: HR.done ? HR.n : J.n, lift: HR.lift, iss: Object.entries(HR.iss || J.iss).sort((a, b) => b[1].n - a[1].n).slice(0, 40).map(([k, v]) => k + ' x' + v.n + ' :: ' + v.ex.join(' ; ').slice(0, 230)), err: Object.entries(HR.err || J.err).slice(0, 10) }, null, 1);
})();
