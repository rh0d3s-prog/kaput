// lenses: run inside the game's page. window.LENS(tag) -> array of findings {k, sel, txt, v}
window.LENS = function () {
  var out = [], W = innerWidth, H = innerHeight, D = document;
  function rgb(s) { var m = /rgba?\(([^)]+)\)/.exec(s); if (m) { var a = m[1].split(/[ ,\/]+/).map(Number); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; } m = /color\(srgb ([^)]+)\)/.exec(s); if (m) { var b = m[1].split(/[ \/]+/).map(Number); return [b[0] * 255, b[1] * 255, b[2] * 255, b.length > 3 ? b[3] : 1]; } return null; }
  function over(f, b) { var a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; }
  function lum(c) { var v = [0, 1, 2].map(function (i) { var x = c[i] / 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function cr(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function grads(s) { var r = [], re = /rgba?\([^)]+\)|color\(srgb [^)]+\)/g, m; while (m = re.exec(s)) { var c = rgb(m[0]); if (c) r.push(c); } return r; }
  function bgs(e) { var st = [], n = e; while (n && n.nodeType === 1) { var cs = getComputedStyle(n), l = [], c = rgb(cs.backgroundColor); if (cs.backgroundImage.indexOf('gradient') >= 0 && /^(auto|cover|100% 100%)/.test(cs.backgroundSize) && !/repeating|\b[1-9]\d?px\b/.test(cs.backgroundImage)) l = grads(cs.backgroundImage).filter(function (x) { return x[3] > .6; }); if (l.length) { st.push(l); if (l.every(function (x) { return x[3] === 1; })) break; } if (c && c[3] > 0) { st.push([c]); if (c[3] === 1) break; } n = n.parentElement; }
    var base = [[255, 255, 255, 1]]; for (var i = st.length - 1; i >= 0; i--) { var nx = []; st[i].forEach(function (f) { base.forEach(function (b) { nx.push(over(f, b)); }); }); base = nx.slice(0, 12); } return base; }
  function sel(e) { var c = (e.getAttribute('class') || '').split(/\s+/).filter(Boolean).slice(0, 2).join('.'); var p = e.parentElement, pc = p ? (p.getAttribute('class') || '').split(/\s+/)[0] : ''; return (pc ? '.' + pc + '>' : '') + e.tagName.toLowerCase() + (c ? '.' + c : ''); }
  function vis(e) { var r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null; if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) return null; for (var n = e; n && n.nodeType === 1; n = n.parentElement) { var cs = getComputedStyle(n); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .35) return null; } return r; }
  function opac(e) { var o = 1; for (var n = e; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity; return o; }
  var all = D.body.querySelectorAll('*'), ids = {};
  for (var i = 0; i < all.length; i++) {
    var e = all[i]; if (/^(SCRIPT|STYLE|DEFS|TITLE)$/i.test(e.tagName)) continue;
    if (e.id) { if (ids[e.id]) out.push({ k: 'dup-id', sel: '#' + e.id }); ids[e.id] = 1; }
    var own = ''; for (var c = e.firstChild; c; c = c.nextSibling) if (c.nodeType === 3) own += c.data; own = own.trim();
    if (own) { var r = vis(e); if (r && !/sr-only/.test(e.getAttribute('class') || '') && !(e.closest && e.closest('[disabled],[aria-disabled="true"]'))) {
      var cs = getComputedStyle(e), svg = e.ownerSVGElement, col = rgb(svg ? cs.fill : cs.color), fs = parseFloat(cs.fontSize);
      if (svg) { var m = e.getScreenCTM(); if (m) fs *= Math.hypot(m.a, m.b); }
      if (col && !svg) { col = col.slice(); col[3] *= opac(e); var big = fs >= 24 || fs >= 18.6 && +cs.fontWeight >= 700, worst = 99; bgs(e).forEach(function (b) { worst = Math.min(worst, cr(over(col, b), b)); }); if (worst < (big ? 3 : 4.5) - .04) out.push({ k: 'contrast', sel: sel(e), txt: own.slice(0, 30), v: worst.toFixed(2) }); }
      if (fs < 11.4) out.push({ k: 'small', sel: sel(e), txt: own.slice(0, 24), v: fs.toFixed(1) });
    } }
    var tap = e.matches && e.matches('button,a[href],input,select,textarea,[role="button"],[role="tab"],[tabindex="0"]');
    if (tap && e.tagName !== 'INPUT' || tap && e.type !== 'hidden') { var q = vis(e); if (q) {
      if (!(e.closest('[aria-hidden="true"]'))) { var nm = e.getAttribute('aria-label') || e.getAttribute('title') || (e.textContent || '').trim() || e.getAttribute('placeholder') || (e.labels && e.labels.length ? 'l' : '') || e.getAttribute('aria-labelledby') || ''; if (!nm) out.push({ k: 'no-name', sel: sel(e), txt: e.outerHTML.slice(0, 80) }); }
      else out.push({ k: 'hidden-focus', sel: sel(e) });
      var ps = getComputedStyle(e, '::after'); if (ps.content !== 'none' && ps.position === 'absolute') { var pt = parseFloat(ps.top), pl = parseFloat(ps.left); if (pt < 0 || pl < 0) q = { width: q.width + 2 * Math.max(0, -pl), height: q.height + 2 * Math.max(0, -pt) }; } if (!e.ownerSVGElement && (q.height < 31.5 || q.width < 31.5) && !(e.tagName === 'INPUT' && /checkbox|radio|range/.test(e.type) && e.closest('label') && e.closest('label').getBoundingClientRect().height >= 32)) out.push({ k: 'tap', sel: sel(e), txt: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), v: Math.round(q.width) + 'x' + Math.round(q.height) });
    } }
    if (e.tagName === 'IMG' && !e.hasAttribute('alt')) out.push({ k: 'alt', sel: sel(e) });
  }
  var hs = [].filter.call(D.querySelectorAll('h1,h2,h3,h4'), vis); if (!hs.length) out.push({ k: 'no-heading', sel: '-' });
  var last = 0; hs.forEach(function (h) { var l = +h.tagName[1]; if (last && l > last + 1) out.push({ k: 'heading-skip', sel: sel(h), txt: h.textContent.slice(0, 24), v: last + '>' + l }); last = l; });
  if (D.scrollingElement.scrollHeight > H + 1) out.push({ k: 'page-scroll', sel: '-', v: D.scrollingElement.scrollHeight - H });
  if (D.scrollingElement.scrollWidth > W + 1) out.push({ k: 'side-scroll', sel: '-', v: D.scrollingElement.scrollWidth - W });
  return out;
};
