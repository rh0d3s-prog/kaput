/* Things to do in every shop (src/ext/workshop.js): each shop's page has a strip with the day's job, a walk-in and
   Sprint on its own boards. Shop jobs are fair, the same for everyone on a day, in the shop's own names; the first
   finish of the day is recorded, later runs are practice; Leave goes back to the shop; Sprint opened from a shop is
   dressed in it. Build first. */
'use strict';
const S = require('../src/signal.js');
const { boot } = require('./harness.js');

const EXT = 'window.__w = { app: function () { return app; }, build: shpBuild, day: shpDay, check: shpCheck, scenes: SHP_SCENES, parts: SHP_PARTS, data: shpData, shops: shellShops, dress: sbDress, mine: triMine, leave: sigLeaveTo, theme: thShopFor };';
const app = U => U.sandbox.__w.app();
const sel = U => app(U).sig ? app(U).sig.sel : '';
function pick(U, s) { if (sel(U) !== s) U.click('sig-sel', { s }); }
function doAct(U, a) {
  if (a.k === 'open') { pick(U, 'm' + a.m); U.click('sig-open'); return; }
  if (a.k === 'fix') { pick(U, 'p' + a.p); U.click('sig-fix'); U.click('sig-mode', { mode: a.mode }); U.click('sig-fix-yes'); return; }
  pick(U, 'p' + a.p);
  U.click('sig-' + a.k);
}
function solve(U) {
  const g = app(U).sig, v = S.validate(g.rig, 200000), cul = S.culprit(v.C);
  U.click('sig-drawer-close');
  v.line.forEach(a => doAct(U, a));
  if (cul) doAct(U, { k: 'fix', p: cul.p, mode: cul.mode }); else { U.click('sig-signoff'); U.click('sig-signoff-yes'); }
  return app(U).sig.G.verdict;
}
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const strip = U => (/<div class="shp-strip"[\s\S]*?<\/div>/.exec(U.html()) || [''])[0];

/* ---------- every shop's page has the strip ---------- */
{
  const T = boot({ hash: '#shop-plumbing', ext: EXT });
  const W = T.sandbox.__w, shops = W.shops();
  T.expect(shops.length >= 18, 'every shop is listed: ' + shops.length);
  for (const id of shops) {
    T.hash('#shop-' + id);
    const s = strip(T), n = (s.match(/class="shp-tile"/g) || []).length;
    T.expect(n === 4, id + ': four things to do in the shop');
    T.expect(id === 'auto' ? /data-to="garage-daily"/.test(s) : new RegExp('data-act="shp-day" data-shop="' + id + '"').test(s), id + ': the day’s job');
    T.expect(new RegExp('data-act="shp-walk" data-shop="' + id + '"').test(s) && new RegExp('data-act="shp-sprint" data-shop="' + id + '"').test(s), id + ': walk-in and Sprint');
    T.sane('shop page ' + id);
  }
  T.expect(!/data-to="garage-daily"[\s\S]*data-to="garage-daily"/.test((T.hash('#shop-auto'), T.html())), 'Automotive lists the Garage daily once');
}

/* ---------- shop jobs: fair, fixed by the day, in the shop's names ---------- */
{
  const T = boot({ hash: '#shop-cooking', ext: EXT });
  const W = T.sandbox.__w;
  for (const id of W.shops().filter(x => x !== 'auto')) {
    const d = W.day(id, '2026-12-09'), D = W.dress(id);
    T.expect(!d.none && d.par >= 2, id + ': the day’s job is built, par ' + d.par);
    const v = S.validate(d.rig, 200000);
    T.expect(v.ok && v.par === d.par, id + ': the engine agrees it is fair at par ' + d.par);
    const sc = W.scenes[id].find(s => d.rig.title === s[0]);
    T.expect(!!sc, id + ': the job is set in one of the shop’s real places: ' + d.rig.title);
    T.expect(!!sc && sc[1].some(n => d.rig.story.toLowerCase().includes(n.toLowerCase())), id + ': the complaint names one of that place’s devices: ' + d.rig.story);
    T.expect(!!sc && d.rig.parts.filter(p => p.t === 'load').every(p => sc[1].indexOf(p.n) >= 0), id + ': every device on the board belongs to the place');
    T.expect(!/\b\w+s is /.test(d.rig.story.replace(/\b\w*ss is /g, '')), id + ': plural devices take are: ' + d.rig.story);
    T.expect(d.rig.parts.filter(p => p.t !== 'load').every(p => Object.keys(W.parts[id]).some(r => W.parts[id][r].indexOf(p.n.replace(/ \d+$/, '')) >= 0)), id + ': every part is called what the trade calls it: ' + d.rig.parts.map(p => p.n).join(', '));
    T.expect(new Set(d.rig.parts.map(p => p.n)).size === d.rig.parts.length, id + ': no two parts share a name');
    T.expect(!/should/.test(d.rig.story), id + ': the customer says what happens, not what ought to: ' + d.rig.story);
    const again = W.build(id, 'day-2026-12-09', d.step);
    T.expect(JSON.stringify(again.rig) === JSON.stringify(d.rig), id + ': the same day is the same job');
  }
  const a = W.day('garden', '2026-12-08'), b = W.day('garden', '2026-12-09');
  T.expect(JSON.stringify(a.rig) !== JSON.stringify(b.rig), 'another day is another job');
  let bp = 0, sp = 0, bpar = 9;
  for (let i = 0; i < 8; i++) { const b = W.build('hvac', 'walk-' + i, 4), s = W.build('hvac', 'walk-' + i, 2); bp += b.rig.parts.length; sp += s.rig.parts.length; bpar = Math.min(bpar, b.par); }
  T.expect(bp > sp && bpar >= 3, 'big walk-ins have more parts than small ones and par 3 or more: ' + bp + ' against ' + sp);
}

/* ---------- play the day's job: recorded once, then practice; Leave goes back to the shop ---------- */
{
  const T = boot({ hash: '#shop-plumbing', ext: EXT });
  const W = T.sandbox.__w;
  T.click('shp-day', { shop: 'plumbing' });
  let g = app(T).sig;
  T.expect(g && g.src.kind === 'shpday' && g.src.shop === 'plumbing' && !g.src.practice, 'the day’s job opens on the bench as a real try');
  T.expect(/Home plumbing daily/.test(T.html()), 'the ticket names the shop’s daily');
  T.expect(W.theme() === 'plumbing', 'the bench wears the shop’s look');
  T.expect(solve(T) === 'proven', 'it can be proven at par');
  if (T.sandbox.__frPeek && T.sandbox.__frPeek()) T.explain(true);
  const rec = W.data().plumbing && W.data().plumbing[today()];
  T.expect(rec && rec.stars >= 1 && rec.verdict === 'proven', 'the first finish is saved for the day');
  T.expect(W.leave(app(T).sig) === 'shop-plumbing', 'Leave goes back to the shop');
  T.click('sig-leave');
  T.expect(/<span class="stars" role="img" aria-label="[1-3] of 3 stars">/.test(strip(T)), 'the tile shows today’s stars, with the count in words');
  T.click('shp-day', { shop: 'plumbing' });
  T.expect(app(T).sig.src.practice === true && /practice/.test(T.html()), 'a second go the same day is practice');
  T.sane('shop daily, practice');
  const saved = T.saved().x.shpday;
  T.expect(saved && saved.plumbing && saved.plumbing[today()], 'it is written to save.x.shpday');
  const B = boot({ hash: '#shop-plumbing', ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { shpday: { plumbing: { bad: 1, '2026-12-01': { stars: 9, verdict: 'zzz' } }, nope: { '2026-12-01': {} }, garden: 'x' } } }) } });
  const bd = B.sandbox.__w.data();
  B.expect(bd.plumbing['2026-12-01'].stars === 3 && bd.plumbing['2026-12-01'].verdict === 'failed' && !bd.nope && !bd.garden && !bd.plumbing.bad, 'saved days are read defensively');
  B.sane('shop page, odd save');
  // a streak longer than a month is counted in full
  const run = {}, dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  for (let i = 0; i < 35; i++) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - i); run[dk(d)] = { stars: 2, total: 4, par: 3, verdict: 'proven' }; }
  const L = boot({ hash: '#shop-plumbing', ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { shpday: { plumbing: run } } }) } });
  L.expect(Object.keys(L.sandbox.__w.data().plumbing).length === 35 && /· 35 days/.test(strip(L)), 'a 35 day streak reads 35 days on the tile');
  // today's one try spent without a fix ends the run: the tile shows today's result and no days in a row
  const lost = {}, at = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return dk(d); };
  for (let i = 1; i <= 5; i++) lost[at(-i)] = { stars: 2, total: 4, par: 3, verdict: 'proven' };
  lost[today()] = { stars: 0, total: 9, par: 3, verdict: 'failed' };
  const F = boot({ hash: '#shop-plumbing', ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { shpday: { plumbing: lost } } }) } });
  F.expect(F.sandbox.__w.data().plumbing[today()].verdict === 'failed' && /aria-label="0 of 3 stars"/.test(strip(F)), 'a daily failed today shows on the tile as today’s result');
  F.expect(!/· \d+ days/.test(strip(F)), 'and the five days before it are no longer a run');
  F.sane('shop page, daily failed today');
  // days dated after today (a damaged or imported save, a clock set back) never push today's result out
  const later = {};
  for (let i = 1; i <= 400; i++) later[at(i)] = { stars: 1, total: 6, par: 3, verdict: 'proven' };
  later[today()] = { stars: 2, total: 4, par: 3, verdict: 'proven' };
  const A = boot({ hash: '#shop-plumbing', ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { shpday: { plumbing: later } } }) } });
  const ad = A.sandbox.__w.data().plumbing;
  A.expect(!!ad[today()] && ad[today()].stars === 2 && Object.keys(ad).length === 400, 'with 400 days dated after today, today’s result is still read');
  A.expect(/aria-label="2 of 3 stars"/.test(strip(A)), 'and the tile still shows today’s stars, not an unplayed daily');
}

/* ---------- walk-ins: a sheet that closes three ways, then a job ---------- */
{
  const T = boot({ hash: '#shop-bikes', ext: EXT });
  T.click('shp-walk', { shop: 'bikes' });
  T.expect(/data-dismissible="shp-walk-close"/.test(T.html()) && /Small/.test(T.html()) && /Big/.test(T.html()), 'Walk-in opens a sheet of sizes');
  T.sane('walk-in sheet');
  T.click('shp-walk-close');
  T.expect(!/shp-walk-close/.test(T.html()), 'its x closes it');
  T.click('shp-walk', { shop: 'bikes' }); T.key('Escape');
  T.expect(!/data-dismissible="shp-walk-close"/.test(T.html()), 'Escape closes it');
  T.click('shp-walk', { shop: 'bikes' }); T.hash('#work');
  T.expect(!/shp-walk-close/.test(T.html()), 'it does not follow to another screen');
  T.hash('#shop-bikes');
  T.click('shp-walk-go', { shop: 'bikes', size: 'm' });
  const g = app(T).sig;
  T.expect(g && g.src.kind === 'shpwalk' && g.src.size === 'm' && /Bicycles walk-in · Medium/.test(T.html()), 'a walk-in opens on the bench');
  T.expect(solve(T) === 'proven', 'a walk-in can be proven');
  if (T.sandbox.__frPeek && T.sandbox.__frPeek()) T.explain(true);
  T.expect(/data-act="shp-walk-go" data-shop="bikes" data-size="m">Next walk-in/.test(T.html()), 'the result offers the next walk-in');
  T.click('sig-leave');
  T.expect(app(T).screen === 'shop-bikes', 'Leave goes back to the shop');
  T.click('shp-walk-go', { shop: 'auto', size: 's' });
  T.expect(app(T).sig && app(T).sig.rig.skin === 'car' && app(T).sig.src.shop === 'auto', 'Automotive’s walk-ins are garage cars');
  T.click('shp-walk-go', { shop: 'nope', size: 's' });
  T.expect(app(T).sig.src.shop === 'auto', 'an unknown shop does nothing');
}

/* ---------- checkups: fix what is failing or sign it off, against the clock ---------- */
{
  const T = boot({ hash: '#shop-hvac', ext: EXT });
  const W = T.sandbox.__w;
  let healthy = 0, faulty = 0;
  for (const id of W.shops()) for (let i = 0; i < 4; i++) {
    const c = W.check(id, 'c' + i);
    T.expect(!c.none && c.par >= 2 && c.rig.inspect === 1 && c.rig.limit && c.rig.limit.min > 0, id + ': a checkup is built with a time limit');
    const v = S.validate(c.rig, 200000);
    T.expect(v.ok && (S.culprit(v.C) === null) === c.healthy, id + ': a checkup is healthy exactly when it says so');
    if (c.healthy) healthy++; else faulty++;
  }
  T.expect(healthy > 10 && faulty > healthy, 'some checkups are healthy, most are not: ' + healthy + ' and ' + faulty);
  const seen = {};
  for (let k = 0; k < 40 && !(seen.cleared && seen.proven); k++) {
    T.hash('#shop-hvac');
    T.click('shp-check', { shop: 'hvac' });
    const g = app(T).sig;
    T.expect(g && g.src.kind === 'shpcheck' && /Heating and cooling checkup/.test(T.html()) && /sign it off/.test(g.rig.story), 'a checkup opens on the bench');
    const vd = solve(T);
    seen[vd] = 1;
    if (T.sandbox.__frPeek && T.sandbox.__frPeek()) T.explain(true);
    T.expect(vd === 'proven' || vd === 'cleared', 'played well, a checkup ends proven or cleared: ' + vd);
    T.expect(/data-act="shp-check" data-shop="hvac">Next checkup/.test(T.html()), 'the result offers the next checkup');
    T.click('sig-leave');
    T.expect(app(T).screen === 'shop-hvac', 'Leave goes back to the shop');
  }
  T.expect(seen.cleared && seen.proven, 'both kinds came up in play');
}

/* ---------- Sprint from a shop's page is dressed in that shop ---------- */
{
  const T = boot({ hash: '#shop-garden', ext: EXT, store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'plumbing' }, tri: { demo: { tri: 1, half: 1, call: 1 } } } }) } });
  const W = T.sandbox.__w;
  T.click('shp-sprint', { shop: 'garden' });
  T.expect(app(T).screen === 'sprint' && W.mine() === 'garden' && /data-d="mine"[^>]*>Gardening and plants</.test(T.html()), 'Sprint opens on the garden’s boards');
  T.click('tri-start');
  const r = app(T).tri;
  T.expect(r && r.active && r.shop === 'garden', 'the run is dressed in the garden');
  T.click('tri-end');
  T.hash('#home');
  T.expect(W.mine() === 'plumbing', 'leaving Sprint ends the visit: back to your own shop');
  T.sane('after a shop sprint');
}
boot({}).done('workshop');
