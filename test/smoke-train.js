/* The training record (src/ext/train.js, src/ext/train-sys.js): every written job sits in a system; clean proofs are
   copied out of the log; two different clean jobs sign a system off; levels are granted and kept; the screen's sheets
   close three ways; damaged saves read safely. Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__t = { sys: TR_SYS, sets: function () { return sigSets().map(function (s) { return { id: s.id, jobs: (s.jobs || []).map(function (j) { return { id: j.id, g: j.grade, m: j.move }; }) }; }); }, data: trData, systems: trSystems, methods: trMethods, checks: trChecks, sync: trSync, shops: trShops };';
const store = x => ({ 'kaput.v1': JSON.stringify(Object.assign({ x: { shop: { id: 'auto' }, shell: { seen: 1 } } }, x)) });
const outside = T => T.handlers.click({ target: { closest: () => null } });
const escape = T => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
const DAY = 864e5, now = Date.now();
const line = (id, o) => Object.assign({ k: 'service', id, at: now - DAY, s: 1, p: 1, c: 2, par: 2, st: 3, co: 0, h: 0 }, o || {});

/* ---------- every job has a system ---------- */
{
  const T = boot({ hash: '#training', store: store({}), ext: EXT });
  const S = T.sandbox.__t, sets = S.sets(), where = {};
  Object.keys(S.sys).forEach(sh => S.sys[sh].forEach(s => s[3].forEach(id => { where[id] = (where[id] || 0) + 1; })));
  const all = {};
  sets.forEach(s => s.jobs.forEach(j => { all[j.id] = s.id; }));
  const missing = Object.keys(all).filter(id => all[id] !== 'academy' && !where[id]);
  const unknown = Object.keys(where).filter(id => !all[id]);
  T.expect(missing.length === 0, 'every written job outside the Academy is in a system: missing ' + missing.join(', '));
  T.expect(unknown.length === 0, 'every job a system lists exists: unknown ' + unknown.join(', '));
  T.expect(Object.keys(S.sys).every(sh => S.sys[sh].every(s => s[3].length >= 2)), 'every system has two jobs or more, so it can be signed off');
  T.expect(S.shops().length >= 15 && S.shops().indexOf('field') < 0, 'the record covers the shops, not the field calls: ' + S.shops().length);
  T.expect(/<h1>Training record<\/h1>/.test(T.html()) && /No level yet/.test(T.html()) && (T.html().match(/class="fit-tile tr-st-none"/g) || []).length === S.sys.auto.length, 'a new player sees every Automotive system, not started');
  T.expect((T.html().match(/class="tr-mark"/g) || []).length === 14, 'fourteen methods, none signed');
  T.sane('training, new');
  T.hash('#you');
  T.expect(/data-to="training"/.test(T.html()), 'You has a Training record card');
}

/* ---------- clean proofs, sign-offs, a method ---------- */
{
  // Lighting's easy and hard jobs are read from the data, not assumed.
  const T0 = boot({ hash: '#training', store: store({}), ext: EXT });
  const S0 = T0.sandbox.__t, grade = {}, move = {};
  S0.sets().forEach(s => s.jobs.forEach(j => { grade[j.id] = j.g; move[j.id] = j.m; }));
  const light = S0.sys.auto.filter(s => s[0] === 'lighting')[0][3], hard = light.filter(id => grade[id] >= 3), easy = light.filter(id => grade[id] < 3);
  T0.expect(easy.length >= 2, 'Lighting has easy jobs to test with');
  const log = [line(easy[0]), line(easy[1]), line(easy[0], { at: now - 2 * DAY }),
    line(light[2] || easy[0], { co: 1 }), line('g-crank', { st: 2 }), line('g-nocrank', { p: 0 }), line('not-a-job'), { k: 'other', id: 'g-fan' }];
  const T = boot({ hash: '#training', store: store({ log }), ext: EXT });
  const d = T.sandbox.__t.data();
  T.expect(d.clean[easy[0]] === now - 2 * DAY && d.last[easy[0]] === now - DAY, 'a clean proof keeps its first and its latest time');
  T.expect(!d.clean['g-crank'] && !d.clean['g-nocrank'] && !d.clean['not-a-job'], 'two stars, not proven or an unknown job is not clean');
  T.expect(hard.length ? !d.sg['auto:lighting'] : !!d.sg['auto:lighting'], 'two easy clean jobs sign Lighting off only if it has no grade 3 job');
  if (hard.length) {
    const T2 = boot({ hash: '#training', store: store({ log: log.concat([line(hard[0])]) }), ext: EXT });
    T2.expect(!!T2.sandbox.__t.data().sg['auto:lighting'] && /class="fit-tile tr-st-signed"/.test(T2.html()) && /Signed off<\/span>/.test(T2.html()), 'a clean grade 3 job completes the sign-off, with its date');
  }
  // A coached run never counts, even with three stars.
  const C = boot({ hash: '#training', store: store({ log: [line(easy[0], { co: 1 }), line(easy[1], { co: 1 })] }), ext: EXT });
  C.expect(Object.keys(C.sandbox.__t.data().clean).length === 0, 'a run with the Coach on is not clean');
  // A method: three clean jobs with one move, in two shops or more.
  const byMove = {};
  Object.keys(S0.sys).forEach(sh => S0.sys[sh].forEach(s => s[3].forEach(id => { const m = move[id]; if (!m) return; (byMove[m] = byMove[m] || {})[sh] = (byMove[m][sh] || []).concat(id); })));
  const mv = Object.keys(byMove).filter(m => Object.keys(byMove[m]).length >= 2)[0], shops = Object.keys(byMove[mv]);
  const three = [byMove[mv][shops[0]][0], byMove[mv][shops[1]][0], (byMove[mv][shops[2]] || byMove[mv][shops[0]])[byMove[mv][shops[2]] ? 0 : 1] || byMove[mv][shops[1]][1]].filter(Boolean);
  const M1 = boot({ hash: '#training', store: store({ log: three.slice(0, 2).map(id => line(id)) }), ext: EXT });
  M1.expect(!M1.sandbox.__t.methods().filter(m => m.id === mv)[0].signed, 'two clean jobs do not sign a method off');
  const M2 = boot({ hash: '#training', store: store({ log: three.map(id => line(id)) }), ext: EXT });
  M2.expect(three.length === 3 && M2.sandbox.__t.methods().filter(m => m.id === mv)[0].signed && /class="tr-mark on"/.test(M2.html()), 'three clean jobs in two shops sign the method "' + mv + '" off');
}

/* ---------- refresher, kept sign-offs and levels ---------- */
{
  const old = now - 90 * DAY;
  const T = boot({ hash: '#training', store: store({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, train: { clean: { 'g-lamp': old, 'g2-tails': old, 'g-bulbs': old }, last: { 'g-lamp': old }, sg: { 'auto:lighting': old } } } }), ext: EXT });
  T.expect(/class="fit-tile tr-st-due"/.test(T.html()) && /Refresher due/.test(T.html()), 'a system with nothing clean in sixty days shows Refresher due');
  T.expect(!!T.sandbox.__t.data().sg['auto:lighting'], 'and stays signed off');
  // Apprentice: every Academy lesson and two systems. Technician also needs Sprint silver.
  const T3 = boot({ hash: '#training', store: store({}), ext: EXT });
  const S = T3.sandbox.__t, acad = S.sets().filter(s => s.id === 'academy')[0].jobs.map(j => j.id), jobs = {};
  acad.forEach(id => { jobs[id] = { stars: 3, total: 2, par: 2, verdict: 'proven' }; });
  const sg = {}; S.sys.auto.forEach(s => { sg['auto:' + s[0]] = now; });
  const A = boot({ hash: '#training', store: store({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, signal: { jobs }, train: { sg: { 'auto:lighting': now, 'auto:starting': now } } } }), ext: EXT });
  A.expect(A.sandbox.__t.data().lv.auto === 1 && /<b>Apprentice<\/b>/.test(A.html()), 'the Academy and two systems make an Apprentice: ' + JSON.stringify(A.sandbox.__t.data().lv));
  const B = boot({ hash: '#training', store: store({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, signal: { jobs }, train: { sg } } }), ext: EXT });
  B.expect(B.sandbox.__t.data().lv.auto === 1 && /Silver in this shop/.test(B.html()) === false, 'every system without Sprint silver stays Apprentice');
  B.expect(/Next, Technician: silver in this shop&#39;s Sprint\./.test(B.html()), 'and the line says what is left');
  const Cc = boot({ hash: '#training', store: store({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, signal: { jobs }, train: { sg }, tri: { shops: { auto: 60 } } } }), ext: EXT });
  Cc.expect(Cc.sandbox.__t.data().lv.auto === 2 && /<b>Technician<\/b>/.test(Cc.html()), 'with silver in Sprint: Technician');
  // A level once earned is kept, even if the record behind it is gone.
  const K = boot({ hash: '#training', store: store({ x: { shop: { id: 'auto' }, shell: { seen: 1 }, train: { lv: { auto: 3 } } } }), ext: EXT });
  K.expect(/<b>Senior<\/b>/.test(K.html()) && K.sandbox.__t.data().lv.auto === 3, 'a level is kept');
  K.expect(/Next, Master: a grade 5 job of this shop\./.test(K.html()), 'Master names the grade 5 job that is still to be written');
  K.sane('training, senior');
}

/* ---------- sheets: open, page, close three ways ---------- */
{
  const T = boot({ hash: '#training', store: store({ log: [line('g-lamp')] }), ext: EXT });
  for (const how of ['x', 'outside', 'escape']) {
    T.click('tr-sys', { sys: 'body' });
    T.expect(/data-dismissible="tr-close"/.test(T.html()) && /Body and comfort/.test(T.html()) && /data-act="sig-job"/.test(T.html()), how + ': the system sheet lists its jobs to play');
    if (how === 'x') T.click('tr-close'); else if (how === 'outside') outside(T); else escape(T);
    T.expect(!/data-dismissible="tr-close"/.test(T.html()) && /<h1>Training record<\/h1>/.test(T.html()), how + ': it closes and nothing else changes');
  }
  T.click('tr-sys', { sys: 'body' });
  T.expect(/1 of 2/.test(T.html()) && /data-act="tr-pg" data-pg="1"/.test(T.html()), 'seven jobs page five at a time');
  T.click('tr-pg', { pg: '1' });
  T.expect(/2 of 2/.test(T.html()), 'Next opens the second page');
  T.sane('training, system sheet');
  T.click('tr-close');
  T.click('tr-move', { move: 'walk' }); T.expect(/Walk the meter along the path/.test(T.html()) && /Signed off after three clean jobs/.test(T.html()), 'a method opens its card'); T.sane('training, method'); T.click('tr-close');
  T.click('tr-move', { move: '__proto__' }); T.expect(!/data-dismissible="tr-close"/.test(T.html()), 'a bad method name opens nothing');
  T.click('tr-sys', { sys: 'constructor' }); T.expect(!/data-dismissible="tr-close"/.test(T.html()), 'a bad system name opens nothing');
  T.click('tr-levels'); T.expect(/Apprentice[\s\S]*Technician[\s\S]*Senior[\s\S]*Master/.test(T.html()) && /for Kaput only/.test(T.html()), 'the levels sheet lists the four levels and says they are for Kaput only'); T.sane('training, levels'); T.click('tr-close');
  T.click('tr-log'); T.expect(/Logbook/.test(T.html()) && /One dim headlight|clean/.test(T.html()), 'the logbook shows the job played'); T.sane('training, log'); escape(T);
  T.change('tr-shop', { value: 'plumbing' });
  T.expect(/Supply and pressure/.test(T.html()) && !/Lighting/.test(T.html()), 'the shop picker switches shops');
  T.change('tr-shop', { value: '__proto__' });
  T.expect(/Supply and pressure/.test(T.html()), 'a bad shop is ignored');
}

/* ---------- damaged saves ---------- */
{
  const bad = [{ train: 'x' }, { train: [] }, { train: { clean: 'x', last: [1], sg: { 'auto:lighting': 'yes', __proto__: 5 }, lv: { auto: 99, nowhere: 2 } } }, { train: { clean: { 'g-lamp': -5, 'g-radio': 1e300 } } }];
  bad.forEach((t, i) => {
    const T = boot({ hash: '#training', store: store({ x: Object.assign({ shop: { id: 'auto' }, shell: { seen: 1 } }, t), log: 'nope' }), ext: EXT });
    const d = T.sandbox.__t.data();
    T.expect(/<h1>Training record<\/h1>/.test(T.html()) && !d.lv.auto && !d.lv.nowhere && !d.sg['auto:lighting'] && !d.clean['g-lamp'] && !d.clean['g-radio'], 'damaged save ' + i + ' reads as empty');
    T.sane('training, damaged ' + i);
  });
  const H = boot({ hash: '#training', store: store({ log: [line('<script>alert(1)</script>'), line('g-lamp', { id: 'x'.repeat(5000), p: 1 })] }), ext: EXT });
  H.click('tr-log');
  H.expect(!/<script>alert/.test(H.html()), 'hostile log text is escaped');
  H.sane('training, hostile log');
  H.done('training');
}
