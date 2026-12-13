/* The gate family on the bench (see LOGIC in src/signal.js): a job with a wide AND and one with the new gates, opened
   from their codes. The fault choice names the feed an input fault concerns, a wide gate is described for any number
   of inputs, the new gates are drawn, and a job from before shows none of it. */
'use strict';
const H = require('./harness.js'), S = require('../src/signal.js');
function P(t, x, y, n, i, o) { return Object.assign({ t, x, y, n, i: i || [] }, o || {}); }
const interlock = S.sanitize2({ v: 2, title: 'Press guard', story: 'The yearly safety check on the press.', cols: 4, rows: 3, inspect: 1, fault: [4, 12], parts: [
  P('supply', 0, 1, 'Feed'), P('switch', 1, 0, 'Guard', [0], { on: 1 }), P('switch', 1, 1, 'Door', [0], { on: 1 }), P('switch', 1, 2, 'Key', [0], { on: 1 }),
  P('and', 2, 1, 'Interlock', [1, 2, 3]), P('load', 3, 1, 'Motor', [4])] });
const probes = S.sanitize2({ v: 2, title: 'Three probes', story: 'The OK lamp stays on with a probe unplugged.', cols: 5, rows: 3, fault: [7, 1], parts: [
  P('supply', 0, 1, 'Process'), P('switch', 1, 0, 'Probe A', [0], { on: 1 }), P('switch', 1, 1, 'Probe B', [0], { on: 1 }), P('switch', 1, 2, 'Probe C', [0], { on: 0 }),
  P('vote', 2, 1, 'Voter', [1, 2, 3]), P('meter', 3, 1, 'Display', [4]), P('xor', 2, 0, 'Mismatch', [1, 3]), P('nor', 3, 0, 'All clear', [6, 3]), P('load', 4, 0, 'OK lamp', [7])] });
const old = S.sanitize2({ v: 2, title: 'Old relay', story: 'The lamp is out.', cols: 4, rows: 2, fault: [3, 0], parts: [
  P('supply', 0, 0, 'A'), P('supply', 0, 1, 'B'), P('switch', 1, 1, 'Sw', [1], { on: 1 }), P('and', 2, 0, 'Relay', [0, 2]), P('load', 3, 0, 'Lamp', [3])] });

function open(rig) {
  const T = H.boot({ hash: 'players' });
  T.input('ply-code', S.encode2(rig));
  T.click('ply-code-play');
  return T;
}
(function () {
  const T0 = H.boot({ hash: 'players' });
  T0.expect(!!interlock && !!probes && !!old && S.validate(interlock).ok && S.validate(probes).ok && S.validate(old).ok, 'the three boards are valid');

  // A wide AND: its line, and a fault choice that names each feed.
  let T = open(interlock);
  T.expect(/screen-sigplay/.test(T.els.app.className), 'the interlock job opens on the bench');
  T.sane('interlock bench');
  T.click('sig-sel', { s: 'p4' });
  T.expect(/every one of its inputs/.test(T.html()) && !/Needs both inputs/.test(T.html()), 'a three-input AND is described for every input, not for both');
  T.click('sig-fix');
  const h = T.html();
  T.expect(/Ignores Guard/.test(h) && /Ignores Door/.test(h) && /Ignores Key/.test(h), 'the fault choice names each feed it could ignore');
  T.expect(!/Ignores input \d/.test(h) && !/deaf/.test(h), 'and never counts wires or shows a mode key');
  T.expect(/Bridged inputs/.test(h) && /from Guard and Door touch/.test(h), 'bridged inputs names the two feeds');
  T.sane('interlock fault choice');
  T.click('sig-mode', { mode: 12 });
  T.expect(/Ignores Door/.test(T.html()), 'picking it keeps the name');
  T.sane('interlock fault picked');

  // The new gates are drawn and described.
  T = open(probes);
  T.expect(/screen-sigplay/.test(T.els.app.className), 'the probes job opens on the bench');
  const b = T.html();
  // A job opened from a code belongs to no shop: its gates read in plain words, never as XOR or NOR.
  T.expect(/>one only</.test(b) && />neither</.test(b) && />2 of 3</.test(b) && !/>(XOR|NOR|AND|NAND)</.test(b), 'outside the Logic shop the gates are drawn with plain words');
  T.click('sig-sel', { s: 'p4' });
  T.expect(/middle level of the three/.test(T.html()), 'the voter says what it does');
  T.click('sig-fix');
  T.expect(/Ignores Probe A/.test(T.html()) && /Ignores Probe C/.test(T.html()), 'the voter can ignore each probe, by name');
  T.sane('probes fault choice');

  // A job from before the gate family: no input fault offered.
  T = open(old);
  T.click('sig-sel', { s: 'p3' });
  T.click('sig-fix');
  T.expect(!/Ignores|Bridged/.test(T.html()), 'an old two-input AND offers no input fault');
  T.sane('old fault choice');

  // The Logic and controls shop: its page, its set, a job from it, and the move it teaches.
  T = H.boot({ hash: 'shop-logic', ext: 'window.__shops = SHELL_SHOPS; window.__cats = SHELL_CATS; window.__catOf = SHELL_SHOP_CAT; window.__cat = shellShopCat; window.__moves = SIG_MOVES;' });
  T.expect(/Logic and controls/.test(T.html()) && /The logic bench/.test(T.html()), 'the Logic and controls shop page lists the logic bench');
  T.expect(/th-logic/.test(T.els.app.className), 'the shop page wears the logic look');
  T.sane('logic shop');
  T.click('go', { to: 'jobs-logic' });
  T.expect(/Conveyor will not start/.test(T.html()) && /Yearly safety check/.test(T.html()), 'the set lists its first and last job');
  T.sane('logic jobs');
  const X = T.sandbox;
  T.expect(X.__moves.inputs && /one input at a time/.test(X.__moves.inputs.line), 'the move for combined inputs is in the list');

  // In the Logic shop the same gates keep their formal symbols and names.
  T.click('sig-job', { set: 'logic', id: 'lg-probes' });
  T.click('sig-drawer-close');
  T.expect(/>XOR</.test(T.html()) && !/>one only</.test(T.html()), 'in the Logic shop XOR is drawn as XOR');
  T.click('sig-sel', { s: 'p4' });
  T.expect(/XOR gate/.test(T.html()), 'and named XOR gate');
  T.click('go', { to: 'jobs-logic' });
  // Supports (SUPPORTS in src/signal.js): the drive job draws them, says what the drive needs, and offers the wires button.
  T.click('sig-job', { set: 'logic', id: 'lg-drive' });
  T.expect(/screen-sigplay/.test(T.els.app.className), 'the drive job opens on the bench');
  T.click('sig-drawer-close');
  let d = T.html();
  T.expect(/class="wire sup sup-power"/.test(d) && /class="wire sup sup-enable"/.test(d), 'the drive has a power wire and an enable wire, drawn as supports');
  T.expect(/data-act="sig-layer"/.test(d) && /Wires: all/.test(d), 'a board with supports offers the wires button');
  T.click('sig-layer');
  T.expect(/Wires: signal/.test(T.html()) && /sig-board[^"]* ly-signal/.test(T.html()), 'one press shows the signal path');
  T.click('sig-layer');
  T.expect(/Wires: supports/.test(T.html()) && /sig-board[^"]* ly-support/.test(T.html()), 'a second shows the supports');
  T.click('sig-layer');
  T.expect(/Wires: all/.test(T.html()) && !/ ly-s/.test(T.html()), 'a third shows everything again');
  T.click('sig-sel', { s: 'p8' });
  T.expect(/It also needs power from Disconnect and an enable from Permit lead to work/.test(T.html()), 'the drive says what it needs, by name');
  T.sane('drive bench');
  T.click('go', { to: 'jobs-logic' });
  T.click('sig-job', { set: 'logic', id: 'lg-start' });
  T.expect(!/data-act="sig-layer"/.test(T.html()) && !/wire sup/.test(T.html()), 'a board without supports has no wires button and no support wire');

  // Categories: every shop has exactly one, and it is a known one. Nothing shows them yet.
  const ids = X.__shops.map(s => s.id), cats = X.__cats.map(c => c.id);
  T.expect(ids.indexOf('logic') >= 0 && X.__cat('logic').id === 'tech', 'the logic shop is in Technology');
  T.expect(ids.every(id => Object.prototype.hasOwnProperty.call(X.__catOf, id) && cats.indexOf(X.__catOf[id]) >= 0), 'every shop has a known category');
  T.expect(Object.keys(X.__catOf).every(id => ids.indexOf(id) >= 0), 'no category is given to a shop that does not exist');
  T.expect(cats.every(c => c === 'mixed' || ids.some(id => X.__catOf[id] === c)) && new Set(cats).size === cats.length, 'every category but Mixed holds a shop, and none is listed twice');
  T.expect(X.__cat('no-such-shop').id === 'mixed' && X.__cat('__proto__').id === 'mixed', 'an unknown shop falls in Mixed');
  T.expect(!/Technology|Science and health|Money and words/.test(T.html()), 'no category is shown on screen yet');
  T.done('logic');
})();
