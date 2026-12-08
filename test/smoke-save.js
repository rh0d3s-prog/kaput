/* Saved progress can be old, hand-edited or damaged. The loader keeps the shape the game reads certain (x an object,
   sound a boolean, log a list of objects); each feature reads its own part of x defensively; fields an older version
   wrote are kept as they were and never read. Every screen must draw whole from any of these saves. */
'use strict';
const vm = require('vm');
const { boot } = require('./harness.js');

function sweep(label, save) {
  const T = boot({ store: { 'kaput.v1': typeof save === 'string' ? save : JSON.stringify(save) }, ext: 'window.__screens = SCREENS;' });
  Object.keys(T.sandbox.__screens).forEach(s => {
    try { T.hash('#' + s); T.sane(label + ', ' + s); } catch (e) { T.expect(false, label + ', ' + s + ' throws ' + (e && e.message)); }
  });
  T.hash('#home');
  return T;
}

{
  // The old lamp game's records, of every odd shape: kept, never read, and no screen trips over them.
  const old = {
    camp: { a01: 'x', a02: { stars: 'many', total: -4 }, a03: { stars: 99, total: '5' }, a04: null, a05: [3], a06: 7 },
    cases: { h01: 7, h02: { stars: 2.9, total: 3 }, h03: 'done' },
    daily: { '2026-11-28': 'bad', '2026-11-29': { stars: 2, solved: 1, proven: 1 }, '2026-11-27': { stars: -2, total: null, par: 'x', share: 12 } },
    quick: { played: 'lots', solved: -3, proven: 2.7 }, local: { a: 1 }, draft: 'sketch', name: 42, coach: 'yes'
  };
  const T = sweep('old lamp-game records', old);
  T.hash('#start');                                   // the start screen writes the save
  const s = T.saved();
  T.expect(['camp', 'cases', 'daily', 'quick', 'local', 'draft', 'name', 'coach'].every(k => JSON.stringify(s[k]) === JSON.stringify(old[k])), 'old fields are written back exactly as they were');
  T.expect(s.sound === true && Array.isArray(s.log) && s.x && typeof s.x === 'object', 'the fields the game reads have their defaults');
}

{
  // Whole fields of the wrong type fall back to empty ones.
  const T = sweep('fields of the wrong type', { x: 'none', log: 'long', sound: 0 });
  T.hash('#start');
  const s = T.saved();
  T.expect(s.x && typeof s.x === 'object' && !Array.isArray(s.x) && Array.isArray(s.log) && s.log.length === 0 && s.sound === true, 'x, log and sound of the wrong type become their defaults');
  sweep('x is a list', { x: [1, 2] });
  sweep('feature data of the wrong type', { x: { signal: 's', ach: [], gdaily: 5, academy: 'a', bmaker: { drafts: 'd' }, sheets: { list: 'd' }, remix: { drafts: 'd' }, ui: 'u', shell: [], srated: 'r', srush: [1, 2],
    rush: 'r', rated: 7, badges: [], drill: null, duel: 'd', maker: 'm', tourMaker: [], dailyRun: 3, train: 't', full: 'f', proj: 'p' } });
  sweep('project records of the wrong shape', { x: { proj: { cur: { motorcycles: { kind: 'mc-barn-find', seed: 'x', sys: 'all', spent: '<b>', used: -1, done: 'y' }, auto: { kind: 'au-classic', seed: 7, sys: [{ open: 1, way: 'orig', bench: 1 }] } }, best: { 'mc-barn-find': { stars: 'many' } }, mine: [{ id: 'my-1', shop: 'bikes' }, 'x'] } } });
  sweep('training data of the wrong shape', '{"x": {"train": {"__proto__": {"lv": 1}, "clean": {"__proto__": 5, "g-lamp": "x"}, "sg": [1], "lv": {"auto": "max", "__proto__": 4}, "lvAt": null}}}');
  sweep('full job records of the wrong shape', { x: { full: { jobs: { 'fj-ck-steak': { stars: 'many', q: '<b>', verdict: 'constructor', n: -1 }, nope: 3 } } } });
  sweep('service job records of the wrong shape', { x: { signal: { jobs: { L01: 'x', 'g-lamp': { stars: 'many', total: -4, verdict: '<b>x</b>' }, nope: [3] }, daily: { '2026-11-29': null, bad: { stars: 99 } }, played: 'lots', call: 'yes' } } });
  sweep('service Rated and Rush data of the wrong shape', { x: { srated: { r: 'NaN', peak: [], n: -2, hist: [null, 7, { r: 'x' }, { r: 900, rr: 1e9, o: '<b>x</b>', t: 5 }], pending: [1], notice: { a: 1 } },
    srush: { best: 'all', runs: -1, proven: 'many', last: { mode: 'constructor', score: '<b>', strikes: 1e9 } } } });
  sweep('service Rated and Rush data keyed __proto__', '{"x": {"srated": {"__proto__": {"r": 5}, "hist": [{"r": 1000, "rr": 900, "o": "__proto__"}]}, "srush": {"__proto__": {"runs": 3}, "best": {"__proto__": 9}}}}');
  // Made by players (#players): its remembered sort and filters, of every wrong shape.
  for (const players of ['x', 7, [1], null, { v: 'one', sort: '<b>x</b>', skin: '__proto__', diff: { a: 1 }, status: ['new'] }, { sort: 'constructor', skin: 'toString', diff: 'hard', status: 'solved' }]) {
    const P = sweep('players data ' + JSON.stringify(players), { x: { players } });
    P.expect(Object.keys(P.sandbox.__screens).includes('players'), 'the sweep reaches #players');
  }
  sweep('players data keyed __proto__', '{"x": {"players": {"__proto__": {"sort": "new"}, "skin": "car"}}}');
  sweep('a log of odd lines', { log: [null, 5, 'x', {}, [1], { k: 'service', at: 'now', s: 'yes', c: {}, par: null, st: 'three', id: '<img src=x>' }, { k: 'daily', id: '2026-11-28', at: 1e12, s: 1, p: 1, c: 2, par: 2, st: 3 }] });
  sweep('not JSON at all', '{"camp": ');
  sweep('JSON that is not an object', '[1, 2, 3]');
  const U = sweep('keys named __proto__', '{"__proto__": {"stars": 3, "polluted": 1}, "constructor": 5, "camp": {"__proto__": {"stars": 3}}, "x": {"signal": {"jobs": {"__proto__": {"stars": 3}}}}}');
  // The harness hands the page this process's JSON, so the objects it parses are this process's: check both.
  U.expect(vm.runInContext('({}).polluted === undefined && ({}).stars === undefined', U.sandbox) && ({}).polluted === undefined && ({}).stars === undefined, 'a key named __proto__ never reaches Object.prototype');
  U.done('save');
}
