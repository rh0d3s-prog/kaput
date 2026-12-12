/* One screen each: the Academy, Field notes and How it works are tiles and tabs, Settings, Record and Rated are tabs,
   and every panel closes three ways (its x, a click outside, Escape) without committing anything. */
'use strict';
const { boot } = require('./harness.js');
const T = boot({ hash: '#home' });
const { html, click, expect, sane } = T;
// The tab panels on the screen.
const visible = () => [...html().matchAll(/<div class="fit-panel[^"]*" id="fp-[^"]+" data-panel="([^"]+)"( hidden)?>/g)];
const shown = () => visible().filter(m => !m[2]).map(m => m[1]);
const count = (re) => (html().match(re) || []).length;
// The markup of the one panel on view, up to the next panel (or the end).
function panel() {
  const h = html(), m = /<div class="fit-panel[^"]*" id="fp-[^"]+" data-panel="[^"]+">/.exec(h);
  if (!m) return '';
  const rest = h.slice(m.index + m[0].length), next = rest.search(/<div class="fit-panel/);
  return next < 0 ? rest : rest.slice(0, next);
}
const outside = () => T.handlers.click({ target: { closest: () => null } });
// Like a browser, a handled Escape is marked, so later listeners (the job's own keys) leave it alone.
const escape = () => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });

console.log('the Academy, Field notes and How it works: one screen each');
click('go', { to: 'academy' }); sane('academy');
expect(count(/<button class="fit-tile" data-act="acad-lesson" data-i="\d+"/g) === 14 && !/<button class="row"/.test(html()) && /\d+\/14 done/.test(html()), 'the Academy: fourteen tiles, no long rows, progress in the header');
click('go', { to: 'guide' }); sane('field notes');
expect(count(/class="guide-num[^"]*" data-act="fit-tab" data-view="notes"/g) === 14 && shown().length === 1 && /Play lesson 1/.test(panel()), 'Field notes: a strip of fourteen, one note on view, a locked one offers its lesson');
click('fit-tab', { view: 'notes', tab: 'n4' }); expect(shown()[0] === 'n4' && /Note 05/.test(panel()), 'a number opens its note');
click('go', { to: 'rules' }); sane('how it works');
expect(count(/data-act="fit-tab" data-view="how"/g) === 2 && shown().length === 1 && shown()[0] === 'rules', 'How it works: two tabs, the rules first');
expect(count(/data-act="fit-topic" data-view="how-rules"/g) === 7 && !/fit-sheet/.test(html()) && !/<details/.test(html()), 'the rules: seven cards, nothing open, nothing that expands');
click('fit-topic', { view: 'how-rules', tab: 'fix-v' }); sane('how verdicts');
expect(/role="dialog" aria-modal="true" aria-labelledby="sh-fit-topic-close"/.test(html()) && /<h2 id="sh-fit-topic-close">Verdicts<\/h2>/.test(html()) && /Proven/.test(html()), 'a card opens its text in a popup');
for (const [how, close] of [['x', () => click('fit-topic-close')], ['outside', outside], ['Escape', escape]]) {
  if (!/fit-topic-sheet/.test(html())) click('fit-topic', { view: 'how-rules', tab: 'covers' });
  close();
  expect(!/fit-topic-sheet/.test(html()) && shown()[0] === 'rules', 'the popup closes by ' + how + ', and the screen is as it was');
}
click('fit-tab', { view: 'how', tab: 'play' }); sane('how play');
expect(shown()[0] === 'play' && count(/data-act="fit-topic" data-view="how-play"/g) === 8, 'Ways to play: eight cards');
click('fit-tab', { view: 'how', tab: 'nope' }); sane('how odd tab'); expect(shown()[0] === 'rules', 'an unknown tab falls back to the first');

// A panel: open it, then close it each way; nothing else on the screen may change.
function sheetCase(name, open, isOpen, still) {
  [['x', () => click(name)], ['outside', outside], ['Escape', escape]].forEach(([how, close]) => {
    open();
    expect(isOpen(), name + ': open before ' + how);
    expect(new RegExp('data-dismissible="' + name + '"').test(html()) && new RegExp('<button type="button" class="x-close" data-act="' + name + '" aria-label="Close">').test(html()), name + ': marked dismissible, with an x labelled Close');
    const keep = still();
    close(); sane(name + ' closed by ' + how);
    expect(!isOpen() && !new RegExp('data-dismissible="' + name + '"').test(html()), name + ': closed by ' + how);
    expect(still() === keep, name + ': closing by ' + how + ' commits nothing');
  });
}
const saved = () => JSON.stringify(T.saved());

console.log('a service job: the briefing drawer closes three ways');
click('go', { to: 'jobs-garage' });
click('sig-job', { set: 'garage', id: (/data-act="sig-job" data-set="garage" data-id="([^"]+)"/.exec(html()) || [])[1] }); sane('garage job');
const hud = () => (/<div class="hud[^"]*">([\s\S]*?)<\/div><\/div>/.exec(html()) || ['', ''])[1];
click('sig-drawer-close');
sheetCase('sig-drawer-close', () => click('sig-drawer', { d: 'brief' }), () => /aria-label="Briefing" data-dismissible="sig-drawer-close"/.test(html()), () => hud() + saved());
outside(); expect(!/data-dismissible/.test(html()), 'a click outside with nothing open does nothing');
click('sig-leave');

console.log('settings: four tabs, confirms in sheets');
click('go', { to: 'settings' }); sane('settings');
expect(count(/data-act="fit-tab" data-view="settings"/g) === 5 && shown().length === 1 && shown()[0] === 'play', 'five tabs, Play first');
click('fit-tab', { view: 'settings', tab: 'sound' }); expect(shown()[0] === 'sound' && /data-act="sfx"/.test(panel()) && /id="music-vol"/.test(panel()) && !/data-act="sound"/.test(panel()), 'Sound effects and Music share their own tab; muting is the speaker');
click('fit-tab', { view: 'settings', tab: 'over' }); expect(shown()[0] === 'over' && /data-act="set-erase">Erase progress</.test(panel()), 'Start over has its own tab');
sheetCase('set-erase-no', () => click('set-erase'), () => /Really erase everything\?/.test(html()), saved);

console.log('record: three tabs, the history five to a page');
{
  const R = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify({ log: Array.from({ length: 23 }, (_, i) => ({ k: 'service', id: 'g-lamp', co: i % 2, s: 1, p: i % 3 ? 1 : 0, st: 2, c: 6, par: 5, h: 0, at: 1764300000000 + i * 864e5 })) }) } });
  R.click('go', { to: 'record' }); R.sane('record');
  const rh = R.html(), recShown = () => [...R.html().matchAll(/<div class="fit-panel[^"]*" id="fp-record-([a-z]+)"[^>]*?( hidden)?>/g)].filter(m => !m[2]).map(m => m[1]);
  R.expect((rh.match(/data-act="fit-tab" data-view="record"/g) || []).length === 3 && recShown().join() === 'sum', 'three tabs, Summary first');
  R.click('fit-tab', { view: 'record', tab: 'hist' });
  const pages = [...R.html().matchAll(/id="fp-rec-hist-h\d+"[^>]*>(<ul class="rec-last">[\s\S]*?<\/ul>)/g)].map(m => (m[1].match(/class="rec-when"/g) || []).length);
  R.expect(pages.length === 4 && pages.every(n => n <= 5) && pages.reduce((a, b) => a + b, 0) === 20, 'the last 20 results, at most five to a page (' + pages.join(',') + ')');
  R.click('fit-tab', { view: 'rec-hist', tab: 'h1' }); R.expect(/id="fp-rec-hist-h1" data-panel="h1">/.test(R.html()) && /<span class="chip">2 of 4<\/span>/.test(R.html()), 'Older turns the page');
}

console.log('rated: two tabs');
click('go', { to: 'svc-rated' }); sane('svc-rated');
expect(count(/data-act="fit-tab" data-view="svc-rated"/g) === 2 && shown()[0] === 'now', 'Rating and Last results are tabs');
// Closed sheets and panels stay in the markup with hidden: one global rule keeps a class's display from showing them
// (a closed Details sheet once sat open over every result).
const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'style.css'), 'utf8');
expect(/\[hidden\] \{ display: none !important; \}/.test(css), 'style.css hides anything marked hidden, whatever its display');
T.done('fit');
