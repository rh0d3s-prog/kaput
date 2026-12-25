/* Smoke test for src/ext/stats.js: the Record screen, read from the save.log lines finished service jobs write.
   Each scenario boots the real bundle with its own saved data. Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');

const store = save => ({ 'kaput.v1': JSON.stringify(Object.assign({ sound: false }, save)) });
const job = (id, o) => Object.assign({ k: 'service', id, at: new Date(2027, 0, 10, 9).getTime(), s: 1, p: 1, c: 4, par: 4, st: 3, co: 0, h: 0 }, o);
const key = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const yesterday = (() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const fig = (h, name) => (new RegExp('data-fig="' + name + '">([^<]*)<').exec(h) || [])[1];

/* ---------- a crafted log, with lines an older version wrote mixed in ---------- */
const LOG = [
  job('L01', { co: 1 }),
  job('g-lamp', { p: 0, c: 6, par: 4, st: 2, h: 1 }),
  job('g-radio', { s: 0, p: 0, c: 9, par: 3, st: 0 }),
  { k: 'academy', id: 'a01', at: 1, s: 1, p: 1, c: 2, par: 2, st: 3, co: 1, h: 0 },      // the lamp game's: not counted
  job('Rated service job', { c: 3, par: 4, co: 0, h: 2 })
];
const T = boot({ hash: '#home', store: store({ log: LOG, x: { signal: { daily: { [key]: { stars: 3, total: 4, par: 4, verdict: 'proven' }, [yesterday]: { stars: 2, total: 5, par: 4, verdict: 'hunch' } } } } }) });
T.expect(T.where('data-to="record"') === 'you/Record' && /data-to="record"[\s\S]*?<span class="row-meta">67% proven<\/span>/.test(T.index()), 'the You row shows the proven share of fixed jobs');
T.click('go', { to: 'record' }); T.sane('record');
let h = T.html();
T.expect(fig(h, 'n') === '4' && fig(h, 'solved') === '75%' && fig(h, 'proven') === '67%' && fig(h, 'hints') === '3', 'overall figures count service jobs only: 4 finished, 75% fixed, 67% proven, 3 hints');
T.expect(fig(h, 'par') === '+0.3', 'against par, on fixed jobs: (0 + 2 - 1) / 3');
T.expect(fig(h, 'streak') === '2', 'the daily streak counts the daily job, today and yesterday');
T.expect(/data-stars="3">2</.test(h) && /data-stars="2">1</.test(h) && /data-stars="0">1</.test(h), 'stars are counted per job');
T.click('fit-tab', { view: 'record', tab: 'cmp' }); T.sane('record compare');
h = T.html();
T.expect(/data-fig="on-n">1</.test(h) && /data-fig="off-n">3</.test(h) && /After twenty jobs/.test(h), 'with and without Coach, and the note about twenty jobs');
T.click('fit-tab', { view: 'record', tab: 'hist' }); T.sane('record history');
h = T.html();
T.expect((h.match(/class="rec-when"/g) || []).length === 4 && /<b>Rated service job<\/b>/.test(h) && !/<b>a01<\/b>/.test(h), 'the history lists the four jobs, newest first, and no lamp-game line');
T.expect((h.match(/class="rec-when">Jan 10</g) || []).length === 4, 'each line shows the day the job was finished, not a clamped time');
T.expect(/<span class="q miss">Not fixed<\/span>/.test(h) && /<span class="q soft">Hunch<\/span>/.test(h) && /1 hint/.test(h), 'each line says how it ended, and the hints');

/* ---------- twenty or more: the last ten against the ten before ---------- */
const many = Array.from({ length: 24 }, (_, i) => job('j' + i, { p: i >= 14 ? 1 : 0, at: 1764300000000 + i * 864e5 }));
const M = boot({ hash: '#home', store: store({ log: many }) });
M.click('go', { to: 'record' }); M.click('fit-tab', { view: 'record', tab: 'cmp' }); M.sane('record, many');
M.expect(/You had proof on 100% of the jobs you fixed in your last ten, up from 0% in the ten before\./.test(M.html()), 'the trend compares the last ten with the ten before');

/* ---------- empty, and a log of only old lines ---------- */
for (const [label, save] of [['empty', {}], ['old lines only', { log: [LOG[3], { k: 'daily', id: '2026-11-28', s: 1 }] }]]) {
  const X = boot({ hash: '#home', store: store(save) });
  X.click('go', { to: 'record' }); X.sane('record, ' + label);
  X.expect(/Nothing on record yet/.test(X.html()) && X.has('acad-lesson') && X.has('sig-daily') && !/<table/.test(X.html()), label + ': a designed empty state that points at lesson 1 and the daily job');
  X.expect(/data-to="record"[\s\S]*?No jobs yet/.test(X.index()), label + ': the row says no jobs yet');
  X.click('acad-lesson', { i: 0 });
  X.expect(/screen-sigplay/.test(X.els.app.className), label + ': Start lesson 1 opens the first Academy lesson');
}

/* ---------- hostile lines ---------- */
const Y = boot({ hash: '#home', store: store({ log: [null, 5, 'x', [1], job('<img src=x onerror=1>', { c: 'many', par: {}, st: 'three', h: -4, at: 'now' }), job('', { s: 'yes', p: 'yes', c: 1e9, at: -1 }), { k: 'service', id: { a: 1 } }] }) });
Y.click('go', { to: 'record' });
['sum', 'cmp', 'hist'].forEach(t => { Y.click('fit-tab', { view: 'record', tab: t }); Y.sane('record, hostile ' + t); });
Y.expect(!/<img src=x/.test(Y.html()) && /&lt;img src=x onerror=1&gt;/.test(Y.html()) && /<b>A job<\/b>/.test(Y.html()), 'ids are escaped, and a missing id reads A job');
Y.done('stats');
