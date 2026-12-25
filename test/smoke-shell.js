/* The app shell (src/ext/shell.js): the start screen on a first visit, five sections with a tab bar, Today, and
   every screen reachable from some section within two steps. */
'use strict';
const { boot } = require('./harness.js');
const SHOW = 'window.__screens = function () { return Object.keys(SCREENS); };';
const screenOf = T => (/screen-([a-z0-9-]+)/.exec(T.els.app.className) || [])[1];
const lit = T => (/data-to="([a-z]+)" aria-current="page"/.exec(T.html()) || [])[1];

/* ---------- first visit ---------- */
console.log('start');
let T = boot({ ext: SHOW });
T.sane('start');
T.expect(screenOf(T) === 'start' && /class="start"/.test(T.html()), 'a first visit opens on the start screen');
T.expect(/Something is broken\. Find it and fix it\./.test(T.html()) && /KAPUT/.test(T.html()), 'the mark and the promise');
T.expect(['start-learn', 'start-job', 'start-trade'].every(a => new RegExp('<button class="start-choice" data-act="' + a + '">').test(T.html())), 'three choices, each a button');
T.expect(/data-act="go" data-to="home">I have played before</.test(T.html()) && !/class="tabs/.test(T.html()), 'a small Skip, and no tab bar on the start screen');
T.expect(T.saved().x.shell.seen === 1, 'the visit is remembered');
let again = boot({ store: T.store });
again.expect(screenOf(again) === 'home' && /data-sec="today"/.test(again.html()), 'a second boot opens on Today');
const old = boot({ store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' } } } } }) } });
old.expect(screenOf(old) === 'home', 'a returning player with progress is not shown the start screen');
const link = boot({ hash: '#academy' });
link.expect(screenOf(link) === 'academy', 'a direct link opens where it points, not on the start screen');

T.click('go', { to: 'home' });
T.expect(screenOf(T) === 'home' && lit(T) === 'home', 'Skip goes to Today');
T.click('go', { to: 'start' }); T.click('start-learn'); T.sane('learn the basics');
T.expect(screenOf(T) === 'sigplay' && /Lesson 1 of 14/.test(T.html()) && T.html().includes('<h1>One lamp out</h1>'), 'Learn the basics opens the first Academy lesson');
T.click('sig-drawer-close');
T.expect(/class="acad-guide"/.test(T.html()) && !/class="tour"/.test(T.html()), 'with its guide once the briefing is read');
T.click('sig-leave');
T.expect(screenOf(T) === 'academy' && lit(T) === 'learn', 'leaving a lesson returns to the Academy');
T.click('go', { to: 'start' }); T.click('start-job'); T.sane('today\'s job');
T.expect(screenOf(T) === 'sigplay' && /Service daily/.test(T.html()), 'Today\'s job opens today\'s service job');
T.click('sig-leave');
T.click('go', { to: 'start' }); T.click('start-trade'); T.sane('pick a trade');
T.expect(screenOf(T) === 'home' && T.html().includes('data-act="shop-set"') && !T.html().includes('data-to="jobs-garage"'), 'Pick a shop opens Play with the shop picker, and no trade in front');
T.click('shop-close'); T.expect(!T.html().includes('data-act="shop-set"') && T.html().includes('Pick your shop'), 'the picker closes without picking');
T.click('go', { to: 'you' });
T.expect(/data-to="start"><span class="row-title">About</.test(T.index()), 'the start screen is reachable again from You, About');

/* ---------- sections and the tab bar ---------- */
console.log('sections');
T = boot({ hash: '#home', ext: SHOW });
const TABS = { home: 'Play', learn: 'Learn', make: 'Community', you: 'You' };
Object.keys(TABS).forEach(s => {
  T.click('go', { to: s }); T.sane('section ' + s);
  T.expect(lit(T) === s && (T.html().match(/aria-current="page"/g) || []).length === 1, s + ': its tab is marked, and only it');
  T.expect(/<nav class="tabs" aria-label="Sections">/.test(T.html()) && Object.keys(TABS).every(t => new RegExp('<button class="tab" data-act="go" data-to="' + t + '"[^>]*><svg[^>]*aria-hidden="true"[\\s\\S]*?<span>' + TABS[t] + '</span></button>').test(T.html())), s + ': a labelled nav of four buttons, each an icon and a label');
  T.expect(/wrap screen-[a-z]+ has-tabs/.test(T.els.app.className), s + ': room is left for the tab bar');
});
const OWNER = { academy: 'learn', guide: 'learn', rules: 'learn', 'service-guide': 'learn', 'jobs-basics': 'learn',
  service: 'home', trades: 'home', work: 'home', 'jobs-garage': 'home', 'jobs-field': 'home', record: 'you', achievements: 'you', settings: 'you' };
Object.keys(OWNER).forEach(s => { T.click('go', { to: s }); T.sane(s); T.expect(screenOf(T) === s && lit(T) === OWNER[s], s + ' lights ' + OWNER[s] + ' (lit: ' + lit(T) + ')'); });
// Play screens keep the tab they were opened from; during a live case the bar steps aside on phones.
T.click('go', { to: 'academy' }); T.click('acad-lesson', { i: 2 }); T.sane('lesson from Learn');
T.expect(screenOf(T) === 'sigplay' && lit(T) === 'learn', 'an Academy lesson opened from Learn keeps Learn lit');
T.click('sig-leave');
T.click('go', { to: 'jobs-garage' }); T.click('sig-job', { set: 'garage', id: (/data-act="sig-job" data-set="garage" data-id="([^"]+)"/.exec(T.html()) || [])[1] });
T.sane('garage job'); T.expect(screenOf(T) === 'sigplay' && lit(T) === 'home', 'a garage job keeps Play lit');
T.expect(/<nav class="tabs live"/.test(T.html()) && !/has-tabs/.test(T.els.app.className), 'during a live job the tab bar is collapsed');
T.click('go', { to: 'home' });
T.expect(/In progress[\s\S]*data-act="go" data-to="sigplay">Back to the job/.test(T.html()), 'Today offers to continue the job in progress');
T.click('go', { to: 'sigplay' }); T.expect(screenOf(T) === 'sigplay' && lit(T) === 'home', 'Continue from Today lights Today');
T.click('go', { to: 'home' }); T.click('sig-daily'); T.expect(screenOf(T) === 'sigplay' && lit(T) === 'home', 'the daily job opened from Today lights Today'); T.click('sig-leave');
T.click('go', { to: 'jobs-garage' }); T.click('sig-job', { set: 'garage', id: (/data-act="sig-job" data-set="garage" data-id="([^"]+)"/.exec(T.html()) || [])[1] });
T.click('go', { to: 'home' });
T.click('go', { to: 'sigplay' }); T.click('sig-manual'); T.click('go', { to: 'manual' }); T.sane('manual');
T.expect(screenOf(T) === 'manual' && lit(T) === 'home', 'the manual keeps the tab it was opened from');
T.click('sig-leave');

/* ---------- Today ---------- */
console.log('today');
T.click('sig-leave'); T.click('go', { to: 'home' }); T.click('shop-pick'); T.click('shop-set', { shop: 'auto' });
T.click('go', { to: 'home' });
let h = T.html();
T.expect(h.indexOf('pl-hero') >= 0 && h.indexOf('pl-hero') < h.indexOf('class="pl-shop') && h.indexOf('class="pl-shop') < h.indexOf('class="pl-today'), 'Play: the next step, your shop, Today, in that order');
T.expect(/data-act="sig-daily"/.test(h) && /data-act="tri-open"/.test(h) && /data-act="shp-walk"/.test(h) && /data-to="garage-daily"/.test(h), 'the daily job, Sprint, a walk-in and the garage daily are one tap away');
T.expect(!/blueprint/i.test(h), 'no blueprint wording on Today');
T.expect((h.match(/class="row[ "]/g) || []).length === 0, 'Today holds no index rows');
T.expect(/pl-hero[\s\S]*data-act="acad-lesson" data-i="0">Start lesson 1/.test(h), 'a new player is pointed at the first Academy lesson');
// After lesson 1, the next step is lesson 2.
const solved = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' } } } } }) } });
solved.expect(/Next lesson[\s\S]*data-act="acad-lesson" data-i="1">Start lesson 2/.test(solved.html()) && !/Start lesson 1/.test(solved.html()), 'after lesson 1, the next step is lesson 2');
const graduate = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: Object.fromEntries(Array.from({ length: 14 }, (_, i) => ['L' + String(i + 1).padStart(2, '0'), { stars: 2, total: 3, par: 3, verdict: 'proven' }])) } } }) } });
graduate.expect(/Next in Field jobs[\s\S]*data-act="sig-job" data-set="field"/.test(graduate.html()) && !/tcard-deep/.test(graduate.html()), 'after the Academy, with no shop, the next step is a field call and no deep system shows');
const carGrad = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'auto' }, signal: { jobs: Object.fromEntries(Array.from({ length: 14 }, (_, i) => ['L' + String(i + 1).padStart(2, '0'), { stars: 2, total: 3, par: 3, verdict: 'proven' }])) } } }) } });
carGrad.expect(/data-act="sig-job" data-set="garage2"/.test(carGrad.html()), 'with Vehicles as the shop, the next step is its first trade');
const kitGrad = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'cooking' }, signal: { jobs: Object.fromEntries(Array.from({ length: 14 }, (_, i) => ['L' + String(i + 1).padStart(2, '0'), { stars: 2, total: 3, par: 3, verdict: 'proven' }])) } } }) } });
kitGrad.expect(/data-act="sig-job" data-set="cooking"/.test(kitGrad.html()) && !/gd-card|tcard-deep/.test(kitGrad.html()), 'with Kitchen as the shop, the next step is cooking, and no car cards');
// Results: a played service daily shows the result and Copy result.
const key = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const played = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { signal: { daily: { [key]: { stars: 3, total: 4, par: 4, verdict: 'proven', share: 'y' } } } } }) } });
played.sane('today, played');
played.click('pl-day');
const ph = played.html();
played.expect(/pl-res[\s\S]*Proven<\/b> in 4 tests against par 4[\s\S]*data-act="sig-share-daily">Share result/.test(ph), 'the service daily shows its result and Share result');
played.expect(/tcard-streak[\s\S]*1 day/.test(ph), 'the streak counts today');

/* ---------- every screen within two steps of a section ---------- */
console.log('reachability');
const R = boot({ hash: '#home', ext: SHOW });
const all = R.sandbox.__screens();
const unesc = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function controls(html) {
  const out = [];
  for (const m of html.matchAll(/<(?:button|g)\b([^>]*\bdata-act="([^"]+)"[^>]*)>/g)) {
    if (/\sdisabled[\s>]/.test(m[1] + ' ') || m[1].includes('class="tab"') || /class="logo"/.test(m[1])) continue;
    const attrs = {};
    for (const a of m[1].matchAll(/\bdata-([a-z0-9-]+)="([^"]*)"/g)) if (a[1] !== 'act') attrs[a[1]] = unesc(a[2]);
    out.push({ act: m[2], attrs });
  }
  return out;
}
const SAFE = /^(go|acad-lesson|sig-random|sig-job|sig-daily|run-start|pj-new|shell-sub|start-learn|start-job|start-trade|sig-manual|sig-back)$/;
const reached = new Set(), views = [];
// #trades is a section too (src/ext/home.js SHELL_GROUPS.trades), one step from Play's All shops button: its area
// sub-tabs count like any section's sub-tabs. Checked here that it really is one step from Work, and that every trade
// set has its card under its own area there.
R.click('go', { to: 'home' });
R.expect(controls(R.html()).some(c => c.act === 'go' && c.attrs.to === 'trades'), 'Play opens #trades in one step (All shops)');
{
  // All shops is a directory of shop tiles; each opens the shop's page (#shop-<id>) with its sets.
  R.click('go', { to: 'trades' });
  const shops = [...R.html().matchAll(/data-act="go" data-to="(shop-[a-z]+)"/g)].map(m => m[1]);
  R.expect(shops.length >= 10, 'All shops lists the shops as tiles (' + shops.length + ')');
  const where = {};
  shops.forEach(sh => {
    R.click('go', { to: sh });
    R.expect(screenOf(R) === sh, sh + ' opens');
    for (const t of R.html().matchAll(/data-to="(jobs-[a-z0-9-]+)"/g)) where[t[1]] = sh;
    R.click('go', { to: 'trades' });
  });
  const SC = R.sandbox.KaputSignalContent;
  // The Academy is a lesson path in Learn, so it is in no shop.
  SC.sets().filter(s => s.id !== 'basics' && s.id !== 'academy').forEach(s => R.expect(!!where['jobs-' + s.id], 'set ' + s.id + ' is in a shop (' + where['jobs-' + s.id] + ')'));
  SC.sets().filter(s => s.id !== 'basics' && s.id !== 'academy').forEach(s => R.expect(typeof s.area === 'string' && s.area.length > 0, 'set ' + s.id + ' names its area'));
}
for (const sec of ['home', 'learn', 'work', 'make', 'you', 'trades']) {
  R.click('go', { to: sec });
  const subs = [...R.html().matchAll(/data-act="shell-sub" data-sec="([a-z]+)" data-sub="([^"]+)"/g)];
  views.push({ sec, sub: null });
  subs.forEach(s => views.push({ sec, sub: s }));
}
// Each shop's page (#shop-<id>) is a starting view too: All shops is a directory one step from Work.
R.click('go', { to: 'trades' }); [...R.html().matchAll(/data-act="go" data-to="(shop-[a-z]+)"/g)].forEach(m => views.push({ sec: m[1], sub: null }));
function openView(v) { R.click('go', { to: v.sec }); if (v.sub) R.click('shell-sub', { sec: v.sub[1], sub: v.sub[2] }); }
for (const v of views) {
  openView(v);
  reached.add(screenOf(R));
  for (const c1 of controls(R.html()).filter(c => SAFE.test(c.act))) {
    openView(v);
    R.click(c1.act, c1.attrs);
    const s1 = screenOf(R);
    reached.add(s1);
    const second = controls(R.html()).filter(c => SAFE.test(c.act) && c.act !== 'shell-sub');
    for (const c2 of second) {
      openView(v); R.click(c1.act, c1.attrs);
      if (screenOf(R) !== s1) break;
      R.click(c2.act, c2.attrs);
      reached.add(screenOf(R));
      if (R.sandbox.__screens && screenOf(R) === 'sigplay') R.click('sig-leave');
    }
    if (screenOf(R) === 'sigplay') R.click('sig-leave');
  }
}
// The full-page manual belongs to the job on the bench: it opens from a job (Manual, then Full page; checked above).
// #jobs-academy and #jobs-basics are other addresses of #academy (a lesson's Leave, old links). #service is the retired
// every-set list (342px over on a phone): its last links, in the manual and How to troubleshoot, now go to Work.
const missing = all.filter(s => !reached.has(s) && s !== 'manual' && s !== 'service' && s !== 'jobs-academy' && s !== 'jobs-basics');
R.expect(all.length >= 30 && missing.length === 0, 'every screen (' + all.length + ') is reachable from a section within two steps; missing: ' + missing.join(', '));

/* ---------- old routes ---------- */
console.log('old routes');
const O = boot({ hash: '#home' });
['academy', 'service', 'svc-rated', 'sprint', 'garage-daily', 'jobs-car', 'trades', 'write', 'achievements', 'guide', 'rules', 'record', 'settings', 'service-guide', 'manual', 'home', 'start', 'learn', 'work', 'make', 'you'].forEach(s => {
  O.hash('#' + s); O.sane('route #' + s);
  O.expect(screenOf(O) === s, '#' + s + ' still opens its screen');
});
['play', 'classic', 'casebook', 'workshop', 'shelf', 'rated', 'rush', 'svc-rush', 'archive'].forEach(s => { O.hash('#' + s); O.expect(screenOf(O) === 'home', '#' + s + ', a screen of the old lamp game, falls back to Today'); O.hash('#work'); });

/* ---------- a screen from another file shows up only when installed ---------- */
const A = boot({ hash: '#home', ext: 'SCREENS.achievements = function () { return topBar() + "<header class=\\"section\\"><h1>Achievements</h1></header>" + "<p>Medals for service jobs, in a list long enough to count as a screen of its own here.</p>".repeat(3); };' });
A.expect(A.where('data-to="achievements"') === 'you/Record', 'Achievements sits in You beside Record when installed');
A.click('go', { to: 'achievements' }); A.sane('achievements'); A.expect(lit(A) === 'you', 'and lights You');
A.expect(!boot({ hash: '#home', ext: 'delete SCREENS.achievements;' }).index().includes('data-to="achievements"'), 'without it, no card');

/* ---------- a full job's screen with nothing on the bench (a reload) is Play, as Play ---------- */
const RP = boot({ hash: '#runplay', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' } } } } }) } });
RP.expect(screenOf(RP) === 'home' && lit(RP) === 'home', '#runplay with no job (a reload) opens Play under its own screen class: ' + screenOf(RP));
RP.sane('#runplay, nothing on the bench');
RP.hash('#you'); RP.hash('#runplay');
RP.expect(screenOf(RP) === 'home', 'and so does Back to it later');
A.done('shell');
