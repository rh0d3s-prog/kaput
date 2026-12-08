/* The game as players get it: every screen the bundle registers draws whole, from a fresh save and from a save
   left by an older version, and no screen text speaks of the old lamp game. */
'use strict';
const fs = require('fs'), path = require('path');
const { boot } = require('./harness.js');

// The harness runs dist/bundle.js. Check it is exactly the script in the page players open (dist/kaput.local.html),
// so the sweep below is a sweep of that page.
{
  const dist = p => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
  const page = dist('kaput.local.html'), a = page.lastIndexOf('<script>\n'), b = page.lastIndexOf('\n</script>');
  const T = boot();
  T.expect(a > 0 && b > a && page.slice(a + 9, b).replace(/<\\\/script/gi, '</script') === dist('bundle.js'), 'the harness runs the script of dist/kaput.local.html');
}

// A save an older version wrote: the lamp game's records and feature data, which this version keeps and never reads.
const OLD = { camp: { a01: { stars: 3, total: 2 } }, cases: { h01: { stars: 2, total: 5 } }, daily: { '2026-11-28': { solved: 1, proven: 1, stars: 3, total: 4, par: 4, share: 'x' } },
  quick: { played: 3, solved: 2, proven: 1 }, coach: false, name: 'Old maker', draft: { parts: [] }, local: ['KPT1.abc'],
  log: [{ k: 'academy', id: 'a01', at: 1, s: 1, p: 1, c: 2, par: 2, st: 3, co: 1, h: 0 }], x: { rated: { r: 1200 }, rush: { runs: 2 }, badges: { got: {} }, dailyRun: { key: 'x' }, players: { v: 9, sort: '<i>', skin: 5, diff: [], status: { a: 1 } } } };

for (const [label, store] of [['fresh', {}], ['old save', { 'kaput.v1': JSON.stringify(OLD) }]]) {
  const T = boot({ hash: '#home', store, ext: 'window.__screens = SCREENS;' });
  const names = Object.keys(T.sandbox.__screens).sort();
  T.expect(names.length >= 20, label + ': the bundle registers its screens (' + names.length + ')');
  T.expect(names.includes('players'), label + ': the sweep includes #players');
  for (const s of names) {
    try { T.hash('#' + s); } catch (e) { T.expect(false, label + ': #' + s + ' throws ' + (e && e.message)); continue; }
    T.sane(label + ' #' + s);
    const text = T.html().replace(/<[^>]*>/g, ' ');
    T.expect(!/\bclassic\b|lamp game|Casebook/i.test(text), label + ' #' + s + ': no screen text speaks of the lamp game');
  }
  T.hash('#home');
  T.expect(/days in a row|data-act="start-trade"/.test(T.html()) && /Play today|Practice run/.test(T.html()), label + ': Today has the daily job and the streak, or Pick a shop for a new player (the deep system follows your shop)');
  const ix = T.index();
  T.expect(['svc-rated', 'sprint', 'players', 'trades', 'write', 'remix', 'academy', 'primers', 'achievements', 'record', 'settings'].every(to => ix.includes('data-to="' + to + '"')),
    label + ': the sections reach Rated, Sprint, All shops, Write a scenario, the Academy, Shop basics, medals, the record and settings');
  if (label === 'old save') {
    T.click('go', { to: 'record' });
    T.expect(/Nothing on record yet/.test(T.html()), 'old save: lines from the lamp game do not count on the record');
    T.click('go', { to: 'home' });
    const s = T.saved();
    T.expect(JSON.stringify(s.camp) === JSON.stringify(OLD.camp) && s.name === 'Old maker' && JSON.stringify(s.x.rated) === JSON.stringify(OLD.x.rated) && s.log.length === 1,
      'old save: the old fields stay in storage untouched, after the save was written again');
  }
  if (label === 'old save') T.done('release');
}
