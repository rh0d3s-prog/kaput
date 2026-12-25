/* z-anchor: panels open where you are working (docs/design-anchored-panels.md).
   The owner (2026-12-09): panels took the eye all over the screen; they should grow from, and sit near, what was
   touched. This layer reads what was drawn (AFTER_RENDER, last: the file sorts after every other hook) and only sets
   classes and inline positions, so no screen's markup changes and every panel still closes its three ways.

   - The origin: the last element with a data-act that was pressed (pointer, or Enter/Space on the focused one), kept
     for a moment. A panel that opens within that moment belongs to it; one that opens by itself has none and stays
     where its CSS puts it.
   - New panels grow from their origin (anGrow); a redraw while a panel stays open replays nothing.
   - Desktop (900px and wider): a fitSheet is placed beside its origin, in the window, over a light dim with no blur,
     and the origin keeps a ring (an-from) while its sheet is open. The part panel on the bench (tray, with a part or
     module picked) floats beside the picked part on the board, on the side that covers the fewest other parts; the
     side column then shows the bench log.
   - Phones keep their bottom sheets: they only grow from the side of the tap.
   With no layout (the harness, a hidden frame) every rect is empty and nothing is moved. */
var AN = { o: null, open: {}, wired: false };
var AN_WIN = 1600;   // ms: a panel that appears this long after a press belongs to it
function anWide() { try { return (window.innerWidth || 0) >= 900 && (window.innerHeight || 0) >= 480; } catch (e) { return false; } }
// Motion: Less (Settings, feel.js) stops the grow and the slide like the device's own reduced-motion setting does.
function anMotion() { try { return !fxLess() && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return true; } }
function anRect(el) {
  try { var r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null; return r && r.width > 1 && r.height > 1 ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; } catch (e) { return null; }
}
// What finds the pressed element again after a redraw: its data-act and its other data- attributes.
function anKeyOf(el) {
  var k = [];
  try { for (var i = 0; i < el.attributes.length; i++) { var a = el.attributes[i]; if (a.name.indexOf('data-') === 0 && a.name !== 'data-tip') k.push([a.name, a.value]); } } catch (e) { /* none */ }
  return k;
}
function anFind(key) {
  if (!key || !key.length || !$app.querySelectorAll) return null;
  var list = $app.querySelectorAll('[data-act]'), i, j;
  for (i = 0; i < list.length; i++) {
    var ok = true;
    for (j = 0; j < key.length && ok; j++) ok = list[i].getAttribute(key[j][0]) === key[j][1];
    if (ok && anRect(list[i])) return list[i];
  }
  return null;
}
function anPress(t) {
  try {
    var el = t && t.closest ? t.closest('[data-act]') : null;
    if (!el || !$app.contains(el)) return;
    AN.o = { key: anKeyOf(el), rect: anRect(el), at: Date.now() };
  } catch (e) { /* a courtesy */ }
}
function anWire() {
  if (AN.wired) return;
  AN.wired = true;
  try {
    document.addEventListener('pointerdown', function (e) { anPress(e.target); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') anPress(document.activeElement); }, true);
    window.addEventListener('resize', function () { anPlaceAll(false); });
  } catch (e) { /* no document: the harness */ }
}

/* The open panels, each with a key that stays the same while it stays open. */
function anPanels() {
  var out = [], i, list;
  if (!$app.querySelectorAll) return out;
  list = $app.querySelectorAll('.fit-sheet-back > .fit-sheet');
  for (i = 0; i < list.length; i++) {
    var s = list[i], h = s.querySelector('h2');
    if (!anRect(s)) continue;
    out.push({ el: s, kind: 'sheet', key: 'sheet|' + (s.getAttribute('data-dismissible') || '') + '|' + (h ? h.textContent : '') });
  }
  list = $app.querySelectorAll('.sig-drawer');
  // The intro is one panel under either of its names (How it works, The complaint): Replay swaps the name, not the panel.
  for (i = 0; i < list.length; i++) if (anRect(list[i])) out.push({ el: list[i], kind: 'drawer', key: 'drawer|' + (list[i].classList.contains('fx-intro') ? 'fx-intro' : list[i].getAttribute('aria-label') || '') });
  var play = $app.querySelector('.sig-play.has-sel'), bench = play && play.querySelector('.bench[data-sel]');
  var tray = play && play.querySelector('.play-side > .tray[data-dismissible]'), sel = bench ? bench.getAttribute('data-sel') : '';
  if (tray && sel) out.push({ el: tray, kind: 'tray', key: 'tray|' + sel, play: play, part: bench.querySelector('[data-s="' + sel.replace(/[^a-z0-9]/gi, '') + '"]') });
  // The Academy guide's step, said beside the part it names (tutor.js marks it acad-call).
  var call = $app.querySelector('.acad-guide.acad-call[data-at]'), cb = $app.querySelector('.sig-play .bench');
  if (call && cb) { var at = (call.getAttribute('data-at') || '').replace(/[^a-z0-9]/gi, ''), tx = call.querySelector('.acad-guide-text');
    out.push({ el: call, kind: 'call', key: 'call|' + at + '|' + (tx ? tx.textContent : ''), part: at ? cb.querySelector('[data-s="' + at + '"]') : null }); }
  return out;
}

/* Place a box of size w x h beside rect a, inside the window, on the side that covers least of `avoid` (rects) and
   never a itself; nearest wins a tie. Returns { l, t }. */
function anBox(el) {
  var de = document.documentElement, b = { l: 0, t: 0, r: (de && de.clientWidth) || window.innerWidth, b: (de && de.clientHeight) || window.innerHeight };
  var r = el ? anRect(el) : null;   // a sheet's backdrop: its box is where the sheet may go
  if (r) { b.l = Math.max(b.l, r.l); b.t = Math.max(b.t, r.t); b.r = Math.min(b.r, r.r); b.b = Math.min(b.b, r.b); }
  return b;
}
// Set a fixed box's corner to (l, t) in the window, whatever its containing block is: set, read back, correct.
function anSet(el, l, t) {
  el.__anPut = 1;   // placed by this layer: anUndo takes it back when the window crosses to the other layout
  el.style.left = Math.round(l) + 'px'; el.style.top = Math.round(t) + 'px';
  el.style.animation = 'none';   // a running grow would report a scaled box
  var r = anRect(el);
  el.style.animation = '';
  if (r && (Math.abs(r.l - l) > 1 || Math.abs(r.t - t) > 1)) { el.style.left = Math.round(2 * l - r.l) + 'px'; el.style.top = Math.round(2 * t - r.t) + 'px'; }
}
function anSpot(a, w, h, avoid, order, box) {
  var m = 8, gap = 10, best = null;
  function clampX(x) { return Math.max(box.l + m, Math.min(box.r - w - m, x)); }
  function clampY(y) { return Math.max(box.t + m, Math.min(box.b - h - m, y)); }
  function cover(l, t, r) { var x = Math.min(l + w, r.r) - Math.max(l, r.l), y = Math.min(t + h, r.b) - Math.max(t, r.t); return x > 0 && y > 0 ? x * y : 0; }
  var cx = (a.l + a.r) / 2, cy = (a.t + a.b) / 2, cands = [];
  order.forEach(function (side, n) {
    var al = side === 'right' || side === 'left' ? [a.t, cy - h / 2, a.b - h] : [a.l, cx - w / 2, a.r - w];
    // Beside the anchor, or just past a part on that side, so a panel can clear a neighbour instead of covering it.
    var edges = [side === 'right' ? a.r : side === 'left' ? a.l : side === 'below' ? a.b : a.t];
    avoid.forEach(function (r) {
      if (side === 'right' && r.r > a.r) edges.push(r.r); else if (side === 'left' && r.l < a.l) edges.push(r.l);
      else if (side === 'below' && r.b > a.b) edges.push(r.b); else if (side === 'above' && r.t < a.t) edges.push(r.t);
    });
    edges.forEach(function (e) {
      al.forEach(function (v, k) {
        var l, t;
        if (side === 'right') { l = e + gap; t = v; } else if (side === 'left') { l = e - gap - w; t = v; }
        else if (side === 'below') { t = e + gap; l = v; } else { t = e - gap - h; l = v; }
        cands.push({ l: clampX(l), t: clampY(t), rank: n * 3 + k });
      });
    });
  });
  cands.forEach(function (c) {
    var s = cover(c.l, c.t, a) * 50, i;
    for (i = 0; i < avoid.length; i++) s += cover(c.l, c.t, avoid[i]) * (avoid[i].k || 1);
    var dx = Math.max(0, c.l - a.r, a.l - (c.l + w)), dy = Math.max(0, c.t - a.b, a.t - (c.t + h));
    s += (dx + dy) * 6 + c.rank;
    if (dx + dy > 280) s += 1e9;   // too far to read as belonging to what was touched: only if nothing nearer fits
    if (!best || s < best.s) best = { l: c.l, t: c.t, s: s };
  });
  return best;
}

function anGrow(el, ox, oy, phone) {
  if (!anMotion()) return;
  try {
    if (phone) { el.style.transformOrigin = Math.round(ox) + 'px 100%'; return; }   // the bottom sheet's own rise, from the tap's side
    el.style.transformOrigin = Math.round(ox) + 'px ' + Math.round(oy) + 'px';
    el.classList.add('an-grow');
  } catch (e) { /* a courtesy */ }
}

/* Phone: the part panel is a bottom sheet. When it would cover the part just picked, the bench slides up (over the
   ticket) until the part shows above the sheet, and slides back when the panel closes (the next draw has no lift). */
function anLift(p, a, isNew) {
  var bench = p.play.querySelector('.bench'), tr = anRect(p.el);
  var goal = bench && bench.querySelector('.acad-target');
  // The part the Academy guide points at comes before the one picked. An upright board has already slid to it:
  // the bench lifts over the ticket only when too little of it shows to tap (a very short phone).
  if (goal) { a = anRect(goal) || a; if (tr && goal.closest('.sig-up') && tr.t - a.t >= 48) return; }
  if (!bench || !tr || tr.l >= a.r) return;   // a phone on its side: the panel stands beside the board, nothing to lift
  var need = a.b + 10 - tr.t;
  if (need <= 0) return;
  var room = Math.max(0, a.t - 8), up = Math.round(Math.min(need, room));
  if (!up) return;
  bench.classList.add('an-lift');
  bench.__anUp = 1;
  var set = function () { bench.style.transform = 'translateY(' + (-up) + 'px)'; };
  if (isNew && !bench.__anHold && anMotion() && window.requestAnimationFrame) window.requestAnimationFrame(function () { window.requestAnimationFrame(set); });
  else set();
}
// After a lift was taken back and written again in one go (anUndo): the bench may slide again from here on.
function anLiftFree(p) {
  try {
    var bench = p.play.querySelector('.bench');
    if (!bench || !bench.__anHold) return;
    bench.__anHold = 0;
    anRect(bench);   // the new place is laid out before the slide is allowed again
    bench.style.transition = '';
  } catch (e) { /* the next draw puts it right */ }
}

/* A window that crosses the 900px line while a panel is open (a tablet turned on its side): nothing redraws, so what
   the other layout wrote on the same elements is taken back before the panel is placed again. Only what this layer
   wrote (the marks anSet and anLift leave) is touched. */
function anUndo(p, wide) {
  try {
    // The lift is taken back in both layouts: on a phone that stays a phone (the address bar comes back, a turn on
    // its side) the part is measured again without it. There it is held still (no slide down and back up) until
    // anLiftFree, after the new lift is written.
    var bench = p.kind === 'tray' ? p.play.querySelector('.bench') : null;
    if (bench && bench.__anUp) {
      bench.__anUp = 0;
      if (!wide) { bench.__anHold = 1; bench.style.transition = 'none'; }
      bench.style.transform = ''; bench.classList.remove('an-lift');
    }
    if (wide) return;
    if (p.kind === 'tray') p.play.classList.remove('an-float');
    if (!p.el.__anPut) return;
    p.el.__anPut = 0;
    p.el.style.left = ''; p.el.style.top = ''; p.el.style.transformOrigin = '';
    p.el.classList.remove('an-grow');
    if (p.kind === 'tray') p.el.style.maxHeight = '';
    if (p.kind === 'sheet') {
      p.el.style.width = '';
      if (p.el.parentNode && p.el.parentNode.classList) p.el.parentNode.classList.remove('an-pop');
      var from = $app.querySelectorAll('.an-from');
      for (var i = 0; i < from.length; i++) from[i].classList.remove('an-from');
    }
  } catch (e) { /* the next draw puts it right */ }
}

function anPlace(p, isNew) {
  var rec = AN.open[p.key], wide = anWide();
  if (!rec) return;
  anUndo(p, wide);
  var o = rec.key ? anFind(rec.key) : null, a = (o && anRect(o)) || rec.rect;
  if (p.kind === 'tray') {
    a = anRect(p.part);
    if (!wide) { if (a) anLift(p, a, isNew); anLiftFree(p); return; }
    if (!a) return;
    p.play.classList.add('an-float');
    var avoid = [], parts = $app.querySelectorAll('.sig-bench [data-s]'), i;
    for (i = 0; i < parts.length; i++) if (parts[i] !== p.part) { var r = anRect(parts[i]); if (r && r.w < 400) avoid.push(r); }
    // The complaint and the bill stay in view: covering the ticket counts for more than covering a part.
    var tk = anRect(p.play.querySelector('.ticket')), bh = anRect(p.play.querySelector('.bench'));
    if (tk && bh) avoid.push({ l: tk.l, t: tk.t, r: tk.r, b: bh.t, w: tk.w, k: 4 });
    var tw = p.el.offsetWidth, th = Math.min(p.el.scrollHeight, window.innerHeight - 16);
    p.el.style.maxHeight = (window.innerHeight - 16) + 'px';
    var at = anSpot(a, tw, th, avoid, ['right', 'left', 'below', 'above'], anBox(null));
    anSet(p.el, at.l, at.t);
    if (isNew) anGrow(p.el, (a.l + a.r) / 2 - at.l, (a.t + a.b) / 2 - at.t, false);
    return;
  }
  if (p.kind === 'call') {
    var pa = anRect(p.part);
    // The card is parked off screen by the CSS at 900px and wider, whatever the height (a phone on its side, a
    // short window): wherever the CSS has made it fixed it is placed, or its x could not be reached.
    var cf = wide;
    if (!cf) { try { cf = window.getComputedStyle(p.el).position === 'fixed'; } catch (e) { cf = false; } }
    if (!pa || !cf) return;
    var av = [], ps = $app.querySelectorAll('.sig-bench [data-s]'), j;
    for (j = 0; j < ps.length; j++) if (ps[j] !== p.part) { var q = anRect(ps[j]); if (q && q.w < 400) av.push(q); }
    var cw = p.el.offsetWidth, ch = p.el.offsetHeight;
    var cs = anSpot(pa, cw, ch, av, ['right', 'left', 'below', 'above'], anBox(null));
    anSet(p.el, cs.l, cs.t);
    if (isNew) anGrow(p.el, (pa.l + pa.r) / 2 - cs.l, (pa.t + pa.b) / 2 - cs.t, false);
    return;
  }
  // A briefing is read before anything else: it opens over the middle of the board, not in a corner.
  if (p.kind === 'drawer' && wide && p.el.classList.contains('sig-brief')) {
    var bb = anRect($app.querySelector('.sig-play .bench'));
    if (bb) {
      var dw = p.el.offsetWidth, dh = p.el.offsetHeight, W = window.innerWidth, H = window.innerHeight;
      var dl = Math.max(8, Math.min(W - dw - 8, bb.l + (bb.w - dw) / 2)), dt = Math.max(8, Math.min(H - dh - 8, bb.t + (bb.h - dh) / 2));
      anSet(p.el, dl, dt);
      if (isNew) anGrow(p.el, a ? (a.l + a.r) / 2 - dl : dw / 2, a ? (a.t + a.b) / 2 - dt : dh / 2, false);
      return;
    }
  }
  if (!a) return;
  if (p.kind === 'sheet' && wide) {
    var back = p.el.parentNode, nat = anRect(p.el);
    if (!nat) return;
    nat.w = p.el.offsetWidth || nat.w;   // before an-pop: its width as the CSS lays it out (offsetWidth ignores a running grow)
    back.classList.add('an-pop');
    p.el.style.width = Math.round(nat.w) + 'px';
    var sh = Math.min(p.el.offsetHeight, window.innerHeight - 16);
    var box = anBox(back);
    if (nat.w > box.r - box.l - 16) { nat.w = box.r - box.l - 16; p.el.style.width = Math.round(nat.w) + 'px'; }
    var spot = anSpot(a, nat.w, sh, [], ['below', 'above', 'right', 'left'], box);
    anSet(p.el, spot.l, spot.t);
    if (o && !p.el.contains(o)) o.classList.add('an-from');
    if (isNew) anGrow(p.el, (a.l + a.r) / 2 - spot.l, (a.t + a.b) / 2 - spot.t, false);
    return;
  }
  if (!isNew) return;
  var pr = anRect(p.el);
  if (!pr) return;
  if (p.kind === 'drawer' && wide) anGrow(p.el, (a.l + a.r) / 2 - pr.l, (a.t + a.b) / 2 - pr.t, false);
  else if (!wide) anGrow(p.el, (a.l + a.r) / 2 - pr.l, 0, true);
}

function anPlaceAll(fresh) {
  try {
    if (typeof document === 'undefined' || !$app.querySelectorAll) return;
    var ps = anPanels(), now = Date.now(), seen = {}, i;
    for (i = 0; i < ps.length; i++) {
      var p = ps[i], isNew = fresh && !AN.open[p.key];
      seen[p.key] = 1;
      if (isNew) AN.open[p.key] = AN.o && now - AN.o.at >= 0 && now - AN.o.at < AN_WIN ? { key: AN.o.key, rect: AN.o.rect } : { key: null, rect: null };
      anPlace(p, isNew);
    }
    if (fresh) for (var k in AN.open) if (Object.prototype.hasOwnProperty.call(AN.open, k) && !seen[k]) delete AN.open[k];
  } catch (e) { /* the panel stays where its CSS puts it */ }
}

AFTER_RENDER.push(function () { if (app.screen === 'sigplay') sgReveal(); else sgShift = 0; });
AFTER_RENDER.push(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || !window.innerWidth) return;
  anWire();
  anPlaceAll(true);
});
