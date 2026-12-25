/* The front page and the upright boards (src/ext/play.js, signal-board.js, tree.js): Play leads with one next step in
   every state, its tiles open what they say, its sheets close three ways, and a board keeps every part, port and name
   when it stands upright. Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');
const st = x => ({ 'kaput.v1': JSON.stringify({ x }) });
const hero = T => (/<section class="pl-hero[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
const bright = h => (h.match(/class="btn tool"/g) || []).length;

/* ---------- one next step ---------- */
let T = boot({ hash: '#home', starter: true });
T.sane('play, new');
T.expect(/Fix your first machine/.test(hero(T)) && bright(T.html()) === 1, 'a new player has one bright button: lesson 1');
T.expect((T.html().match(/data-act="go" data-to="(home|learn|make|you)"/g) || []).length >= 4, 'four tabs');
T.click('acad-lesson', { i: 0 }); T.click('sig-drawer-close'); T.click('go', { to: 'home' });
T.expect(/Continue lesson 1/.test(hero(T)) && /data-to="sigplay"/.test(hero(T)), 'a lesson left half done leads, and goes back to it');
const art = (/<div class="pl-art"[\s\S]*?<div class="pl-hero-words"/.exec(T.html()) || [''])[0];
T.expect(/<svg/.test(art), 'the big card carries a picture of the machine');
T.expect(!!art && !/data-act=|tabindex|role="button"/.test(art), 'the picture of the machine is not a control: no act, no tab stop, no button role');
T = boot({ hash: '#home', store: st({ shop: { id: 'hvac' } }) });
['full-hvac', 'proj-hvac', 'trades', 'work'].forEach(s => T.expect(T.html().includes('data-to="' + s + '"'), 'Play reaches ' + s));
['sig-daily', 'tri-open', 'shp-walk', 'shp-day'].forEach(a => T.expect(T.has(a), 'Today has ' + a));

/* ---------- the day's sheet ---------- */
const before = JSON.stringify(T.saved());
T.click('pl-day'); T.sane('the day');
T.expect(/data-dismissible="pl-day-close"/.test(T.html()) && /class="x-close" data-act="pl-day-close"/.test(T.html()), 'the day is a sheet that closes from outside and by its x');
T.key('Escape'); T.expect(!/pl-day-sheet/.test(T.html()) && JSON.stringify(T.saved()) === before, 'Escape closes it, and nothing is saved');

/* ---------- damaged saves ---------- */
[{ signal: 7 }, { signal: { jobs: 'x', daily: [1] }, shop: 5, shift: 'a' }, { shop: { id: '<b>' }, proj: [], tri: 'x' }].forEach((x, i) => {
  const D = boot({ hash: '#home', store: st(x) });
  ['home', 'learn', 'you', 'work'].forEach(s => { D.hash('#' + s); D.sane('damaged save ' + i + ' ' + s); D.expect(!/<b>2<\/b>|<b>"/.test(D.html()), 'no markup from the save'); });
});

/* ---------- boards standing upright ---------- */
{
  const W = boot({ hash: '#home', ext: 'window.__b = { svg: sigBoardSVG, sets: sigSets, KS: KS };', globals: { innerWidth: 390, innerHeight: 844 } }).sandbox.__b;
  let n = 0, up = 0;
  W.sets().forEach(s => (s.jobs || []).forEach(j => {
    if (j.tree || !j.rig || !j.rig.parts) return;
    const v = W.KS.validate(j.rig, 200000); if (!v.ok) return;
    const g = { rig: j.rig, G: W.KS.newGame(v.C), sel: '' };
    const flat = W.svg(g, {}), tall = W.svg(g, { up: 300 });
    const ids = h => (h.match(/data-s="[^"]+"/g) || []).sort().join();
    n++;
    if (tall !== flat) up++;
    T.expect(ids(flat) === ids(tall), s.id + '/' + j.id + ': upright, the board has the same parts to tap');
    T.expect(!/NaN|undefined/.test(tall), s.id + '/' + j.id + ': no broken numbers');
  }));
  T.expect(n > 200 && up > n / 2, 'most boards stand up on a phone: ' + up + ' of ' + n);
}
T.done('play');
