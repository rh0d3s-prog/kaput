/* sweep: whole-game checks in sized iframes. Browser only. Setup (a scratch copy of the checkout, so tests and edits can
   go on in the worktree):
     copy the checkout, copy tools/debug-handle.js to src/ext/zz-debug.js there, node build.js
     copy tools/ui-audit.js to dist/, and all of tools/*.js to dist/t/; serve dist/ and open it
     for (const f of ['bot', 'monkey', 'sweep']) (0, eval)(await (await fetch('/t/' + f + '.js')).text())
   Then, not awaited (a page call times out at 45 s; keep the result in a window variable and read it later):
     ALL(390, 844, 's')        screens; 'r' full jobs stepped through, 'p' projects, 'j' written jobs; letters combine
     GENPLAY(390, 844, 1)      made-up jobs of every shop and generated boards, played to the end; fills LN and ISS
     SIDE()                    which menu screens scroll on a phone held sideways
     ASKS(360, 640)            presses Swap and Sign off and says if the question is on view
   OPEN mutes the game and switches animations off. The "start" screen's overlap is its intro, not a bug. */
window.LN = {}; window.zz = ms => new Promise(r => setTimeout(r, ms));
window.add = (tag, L) => L.forEach(x => { const k = x.k + ' ' + x.sel; (LN[k] = LN[k] || { n: 0, ex: tag + ' ' + (x.txt || '') + ' ' + (x.v || '') }).n++; });
window.OPEN = async function (w, h, save) {
  localStorage.setItem('kaput.v1', JSON.stringify(save || { sound: false, x: { ui: { music: 0, labels: 'icons' }, walk: { done: 1 } } }));
  document.querySelectorAll('iframe.m').forEach(f => f.remove());
  const f = document.createElement('iframe'); f.className = 'm';
  f.style.cssText = 'position:fixed;left:0;top:0;border:0;background:#fff;width:' + w + 'px;height:' + h + 'px';
  f.src = (window.PAGE || '/site/index.html') + '?' + Date.now() + '#home'; document.body.appendChild(f);
  await new Promise(r => f.onload = () => setTimeout(r, 900));
  const W = f.contentWindow; W.AUDIT_TEXT_ONLY = true;
  try { await W.eval(await (await fetch('/ui-audit.js?' + Date.now())).text()); } catch (e) { }
  W.eval(await (await fetch('/t/lens.js?' + Date.now())).text());
  const st = W.document.createElement('style'); st.textContent = '*{animation:none!important;transition:none!important}'; W.document.head.appendChild(st);
  return W;
};
window.ALL = async function (w, h, what) {
  const W = await OPEN(w, h), D = W.__dbg, d = W.document, o = { n: 0, over: {}, txt: {}, err: {} };
  const chk = n => {
    o.n++; const a = d.scrollingElement.scrollHeight - h, b = d.scrollingElement.scrollWidth - w; if (a > 1 || b > 1) o.over[n] = [a, b];
    let t; try { t = W.auditText(d.body); } catch (e) { } (t || []).forEach(q => { o.txt[n.split('|')[0] + ': ' + String(q).slice(0, 130)] = 1; });
  };
  const tr = (n, fn) => { try { fn(); chk(n); } catch (e) { o.err[n] = e.message; } };
  if (what.includes('s')) for (const k in D.SCREENS) if (!/play$|^project$/.test(k)) tr(k, () => D.go(k));
  if (what.includes('r')) for (const s in D.P) for (const j of W.KaputRun.jobs(s)) {
    const id = j.id || j.C.id; tr('run ' + id, () => { D.runStart(id); D.render(); });
    for (let i = 0; i < 40; i++) {
      const btn = d.querySelector('[data-act="run-step"]:not([disabled]),[data-act="run-fresh"]:not([disabled])') || d.querySelector('[data-act="run-wait"]:not([disabled])') || d.querySelector('[data-act="run-skip"]');
      if (!btn || !D.runLive()) break;
      tr('run ' + id + '|' + i, () => btn.click());
    }
  }
  if (what.includes('p')) for (const K of W.KaputProject.kinds()) for (const sd of [3, 8]) {
    tr('pj ' + K.id, () => { D.pjStart(K.shop, K, sd); D.render(); });
    for (const s of ['buyer', 'how', 'sell']) tr('pj ' + K.id + '|' + s, () => { D.app.pjSheet = s; D.app.pjHow = 0; D.render(); });
    K.systems.forEach((x, i) => tr('pj ' + K.id + '|sys' + i, () => { D.app.pjSheet = 'sys-' + i; D.render(); }));
    D.app.pjSheet = '';
  }
  if (what.includes('j')) for (const st of D.SC.sets()) for (const j of st.jobs) tr(st.id + '/' + j.id, () => { D.ACT['sig-job'](el({ set: st.id, id: j.id })); if (D.app.sig) D.app.sig.drawer = ''; D.render(); });
  o.txt = Object.keys(o.txt); return o;
};
window.playRig = function (W, rig, name) {
  const D = W.__dbg, A = D.ACT, S = W.KaputSignal;
  D.sigStart(rig, { kind: 'random', level: 1, seed: 1 }); D.go('sigplay'); look(W, name + ' brief'); A['sig-drawer-close'](el({}));
  const g = D.app.sig, v = S.validate(rig, 200000), c = S.culprit(v.C), sel = s => { if (g.sel !== s) A['sig-sel'](el({ s: s })); };
  look(W, name + ' bench');
  for (const a of v.line) { sel(a.p !== undefined ? 'p' + a.p : 'm' + a.m); look(W, name + ' part'); A['sig-' + a.k](el({ sense: a.s })); }
  if (!c || c.p < 0) { A['sig-signoff'](el({})); look(W, name + ' signing'); A['sig-signoff-yes'](el({})); }
  else { sel('p' + c.p); look(W, name + ' found'); A['sig-fix'](el({})); A['sig-mode'](el({ mode: c.mode })); look(W, name + ' fixing'); A['sig-fix-yes'](el({})); }
  look(W, name + ' result'); if (!g.G.solved) iss('not solved ' + g.G.verdict, name);
};
window.GENPLAY = async function (w, h, n) {
  const W = await OPEN(w, h), D = W.__dbg; let c = 0;
  const go = (rig, name) => { try { playRig(W, rig, name); c++; } catch (e) { iss('ERR ' + e.message, name); } };
  for (const s in D.P) for (const z of [3, 4, 'c']) for (let i = 0; i < n; i++) { const x = z === 'c' ? D.shpCheck(s, 'g' + i) : D.shpBuild(s, 'g' + i, z); if (!x.none) go(x.rig, w + ' ' + s + z); await 0; }
  for (const lv of [0, 1, 2]) for (let i = 1; i < 5; i++) for (const insp of [0, 1]) go(D.genDress(D.KS.generate2(i * 77, lv, insp ? { inspect: true } : {})), w + ' gen' + lv);
  return c;
};
window.SIDE = async function () {
  const o = {};
  for (const [w, h] of [[844, 390], [740, 360]]) { const W = await OPEN(w, h), D = W.__dbg, d = W.document; o[w] = []; for (const s in D.SCREENS) { if (/play$|^start$|^project$/.test(s)) continue; try { D.go(s); } catch (e) { continue; } const v = d.scrollingElement.scrollHeight - h; if (v > 1) o[w].push([s, v]); } }
  return o;
};
window.ASKS = async function (w, h) {
  const W = await OPEN(w, h), D = W.__dbg, A = D.ACT, d = W.document, out = [];
  const on = (name, s) => { const p = d.querySelector('[data-dismissible="' + s + '"]'); if (!p) return out.push(name + ' no question'); const q = p.getBoundingClientRect(), t = p.closest('section').getBoundingClientRect(); out.push(name + (q.bottom <= h && q.bottom <= t.bottom + 1 ? ' on view' : ' OFF: ' + Math.round(q.bottom) + ' of ' + Math.round(t.bottom))); };
  const start = r => { D.sigStart(r, { kind: 'random', level: 1, seed: 1 }); D.go('sigplay'); A['sig-drawer-close'](el({})); };
  const r = D.genDress(D.KS.generate2(7, 2, {})); start(r);
  A['sig-sel'](el({ s: 'm' + r.modules.findIndex((q, i) => D.KS.canSwap(D.app.sig.G, i)) })); A['sig-swap'](el({})); on('swap', 'sig-swap-no');
  start(D.shpCheck('hvac', 'z1').rig); A['sig-signoff'](el({})); on('sign off', 'sig-end-no');
  return out;
};
