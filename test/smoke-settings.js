/* Settings: preferences, and carrying progress to another browser with a code. */
'use strict';
const { boot } = require('./harness.js');
const key = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
const PROGRESS = {
  x: { signal: { jobs: { L01: { stars: 3, total: 1, par: 1, verdict: 'proven' }, 'g-lamp': { stars: 2, total: 3, par: 1, verdict: 'hunch' } }, daily: { [key]: { stars: 3, total: 4, par: 4, verdict: 'proven', share: 'y' } }, played: 3, solved: 3, proven: 2 },
    srated: { v: 1, r: 1040, peak: 1040, n: 1, hist: [], pending: null, notice: '' } },
  log: [{ k: 'service', id: 'L01', at: 1, s: 1, p: 1, c: 1, par: 1, st: 3, co: 1, h: 0 }, { k: 'service', id: 'g-lamp', at: 2, s: 1, p: 0, c: 3, par: 1, st: 2, co: 0, h: 1 }],
  camp: { a01: { stars: 3, total: 2 } }          // an older version's field: it travels with the code too
};

// Browser A: some progress, change preferences, copy the code.
let A = boot({ hash: '#home', store: { 'kaput.v1': JSON.stringify(PROGRESS) } }), code = '';
A.sandbox.navigator.clipboard = { writeText: t => { code = t; return Promise.resolve(); } };
A.expect(A.where('data-to="settings"') === 'you/Record', 'You links to settings');
A.click('go', { to: 'settings' }); A.sane('settings');
A.expect(/2 jobs and 1 daily result/.test(A.html()), 'settings says what is saved here');
A.expect(!/data-act="set-coach"/.test(A.html()), 'no lamp-game preferences');
A.click('sound'); A.expect(A.saved().sound === false && /title="Unmute"/.test(A.html()) && /Muted now/.test(A.html()), 'the speaker mutes everything, and Settings says so');
{ const M = boot({ hash: '#settings', store: { 'kaput.v1': JSON.stringify({ sound: true, x: { ui: { music: 0 } } }) } }); M.click('sfx'); M.click('sound'); M.click('sound');
  M.expect(M.saved().sound === true && M.saved().x.ui.sfx === false && /both off in Settings/.test((M.els.toast && M.els.toast.textContent) || ''), 'unmuting with effects and music both off says why nothing plays'); }
A.click('set-export');
A.expect(/^KPS1\.[A-Za-z0-9_-]+$/.test(code), 'a progress code is copied');

// Browser B: empty, restore from the code.
let B = boot({ hash: '#home' });
B.click('go', { to: 'settings' });
B.expect(/0 jobs and 0 daily results/.test(B.html()), 'a fresh browser has nothing');
B.els['restore-code'] = { value: 'hello' }; B.submit('restore-form');
B.expect(/not a progress code/.test(B.html()) && !B.has('set-restore-yes'), 'junk is refused with a reason');
B.els['restore-code'] = { value: 'KPS1.!!!' }; B.submit('restore-form');
B.expect(/not a progress code/.test(B.html()), 'a code with bad characters is refused');
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from('{not json').toString('base64url') }; B.submit('restore-form');
B.expect(/damaged/.test(B.html()), 'a damaged code is refused');
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from('[1,2]').toString('base64url') }; B.submit('restore-form');
B.expect(/does not hold any progress/.test(B.html()), 'a code that is not a save is refused');
B.els['restore-code'] = { value: '  here it is: ' + code + '  ' }; B.submit('restore-form'); B.sane('confirm restore');
B.expect(/That code holds 2 jobs and 1 daily result/.test(B.html()) && B.has('set-restore-yes'), 'a good code asks before replacing');
B.expect(!(B.saved().x || {}).signal, 'nothing changes before the confirmation');
B.click('set-restore-no'); B.expect(/Nothing was changed/.test(B.html()) && !B.has('set-restore-yes'), 'declining keeps the current progress');
B.els['restore-code'] = { value: code }; B.submit('restore-form'); B.click('set-restore-yes'); B.sane('restored');
const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, k2) => (o[k2] = x[k2], o), {}) : x);
B.expect(/Progress restored/.test(B.html()) && canon(B.saved()) === canon(A.saved()) && B.saved().sound === false, 'the code round-trips: the restored save is the saved one, preferences and old fields included');
B.click('go', { to: 'home' }); B.click('pl-day');
B.expect(/Proven<\/b> in 4 tests against par 4/.test(B.html()) && B.index().includes('data-to="record"') && /data-to="record"[\s\S]*?50% proven/.test(B.index()), 'restored progress shows on Today and in the sections');

// Hostile shapes are reduced to safe defaults; the rest is kept as data, never read.
const evil = { x: [], log: [null, 3, { k: 'service' }, [1]], sound: 'loud', camp: [1, 2] };
B.click('go', { to: 'settings' });
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from(JSON.stringify(evil)).toString('base64url') }; B.submit('restore-form'); B.click('set-restore-yes'); B.sane('restored odd shapes');
const s = B.saved();
B.expect(!Array.isArray(s.x) && typeof s.x === 'object' && s.log.length === 1 && s.sound === true && JSON.stringify(s.camp) === '[1,2]' && !(s.x.signal), 'odd shapes are reduced to safe defaults, and nothing of the old save is left');
B.els['restore-code'] = { value: 'KPS1.' + Buffer.from('{"__proto__": {"polluted": 1}, "x": {"__proto__": {"signal": 1}}}').toString('base64url') }; B.submit('restore-form'); B.click('set-restore-yes');
B.expect(({}).polluted === undefined && require('vm').runInContext('({}).polluted === undefined', B.sandbox), 'a code with __proto__ keys pollutes nothing');
['home', 'academy', 'service', 'record', 'svc-rated', 'sprint', 'achievements', 'settings'].forEach(sc => { B.click('go', { to: sc }); B.sane('after odd restore: ' + sc); });

// Erase is two-step, and leaves nothing behind.
B.els['restore-code'] = { value: code }; B.submit('restore-form'); B.click('set-restore-yes');
B.click('fit-tab', { view: 'settings', tab: 'over' });
B.expect(/Erases everything in this browser: jobs, daily results, rating, medals/.test(B.html()) && !/\brigs?\b/i.test(B.html().replace(/<[^>]*>/g, ' ')), 'Start over says what goes, and speaks of no rigs');
B.click('set-erase'); B.expect(/Really erase everything\?/.test(B.html()) && B.saved().x.signal, 'erase asks first');
B.click('sound'); B.expect(!/Really erase everything\?/.test(B.html()), 'pressing anything else disarms it');
B.click('set-erase'); B.click('set-erase');
const e = B.saved();
B.expect(/Progress erased/.test(B.html()) && Object.keys(e).sort().join() === 'log,sound,x' && Object.keys(e.x).length === 0 && e.log.length === 0, 'erase clears progress, old fields included');
B.done('settings');
