/* Callbacks (src/ext/svc-back.js): a set job closed without proof comes back on Today from the next day; proving it
   closes it and pays once; the card never names the fault; saved data read defensively. Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__b = { data: bkData, watch: bkWatch, due: bkDue, next: bkNext, sh: shData, pick: function () { var o = null; sigSets().forEach(function (s) { if (!o && s.id !== ACAD_SET) (s.jobs || []).forEach(function (j) { if (!o && j.rig && !j.tree) o = { set: s.id, id: j.id, title: sigJobCard(j).title }; }); }); return o; } };';
const keyOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return keyOf(d); };
const KEY = ago(0);
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });
const next = T => (/<section class="pl-hero[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
const g = (J, verdict, kind) => ({ recorded: true, G: { verdict, solved: true }, src: { kind: kind || 'job', set: J.set, id: J.id } });

{
  const T = boot({ hash: '#home', store: store({}), ext: EXT });
  const B = T.sandbox.__b, J = B.pick();
  T.expect(J && J.id && J.title, 'a flat set job to work with: ' + (J && J.id));
  T.expect(!/Callback/.test(next(T)) && B.data().list.length === 0, 'no callbacks to begin with');
  B.watch(g(J, 'proven'));
  B.watch(g(J, 'repaired'));
  B.watch(g(J, 'hunch', 'random'));
  B.watch(g({ set: 'academy', id: J.id }, 'hunch'));
  T.expect(B.data().list.length === 0, 'a proven job, a swapped module, a random job and an Academy lesson leave none');
  const h = g(J, 'hunch');
  B.watch(h); B.watch(h); B.watch(g(J, 'misdiagnosed'));
  T.expect(B.data().list.length === 1 && B.data().list[0].day === KEY && B.data().list[0].v === 'hunch', 'a hunch is written down once, with the day');
  T.hash('#work'); T.hash('#home');
  T.expect(!/Callback/.test(next(T)) && B.due() === null, 'not the same day: the customer comes back later');
  B.watch(g(J, 'proven'));
  T.expect(B.data().list.length === 0 && B.data().closed === 0 && B.sh().pts === 0, 'proving it the same day clears it and pays nothing');
  B.watch(g(J, 'cleared-hunch'));
  T.expect(B.data().list.length === 1 && B.data().list[0].v === 'hunch', 'an inspection signed off on a hunch is written down as never proven');
  B.watch(g(J, 'cleared'));
  T.expect(B.data().list.length === 0, 'and proving it sound clears it');
}
{
  const P = boot({ hash: '#home', store: store({}), ext: EXT }), J = P.sandbox.__b.pick();
  const T = boot({ hash: '#home', store: store({ shift: { seeded: 1, pts: 0 }, back: { list: [{ set: J.set, id: J.id, day: ago(1), v: 'hunch' }, { set: 'gone', id: 'gone-1', day: ago(3), v: 'failed' }] } }), ext: EXT });
  const B = T.sandbox.__b, c = next(T);
  T.expect(/Callback · never proven/.test(c) && /the customer is back/i.test(c) && new RegExp('data-act="sig-job" data-set="' + J.set + '" data-id="' + J.id + '">Prove it this time').test(c), 'the next day Today leads with the callback; a job that no longer exists is passed over');
  T.sane('today, callback due');
  T.click('sig-job', { set: J.set, id: J.id });
  T.expect(T.els.app.className.indexOf('screen-sigplay') >= 0 || /sig-/.test(T.html()), 'its button opens the job');
  T.sane('callback job open');
  B.watch(g(J, 'hunch'));
  T.expect(B.data().list.length === 2 && B.data().closed === 0, 'a second hunch leaves it waiting');
  B.watch(g(J, 'proven'));
  T.expect(B.data().list.length === 1 && B.data().closed === 1 && B.sh().pts === 10, 'proven this time: closed, ten points');
  B.watch(g(J, 'proven'));
  T.expect(B.sh().pts === 10 && T.saved().x.back.closed === 1, 'paid once, and saved');
  T.hash('#home');
  T.expect(!/Callback/.test(next(T)), 'and Today goes back to the next job');
}
{
  const P = boot({ hash: '#home', store: store({}), ext: EXT }), J = P.sandbox.__b.pick();
  const many = []; for (let i = 0; i < 40; i++) many.push({ set: J.set, id: 'x' + i, day: ago(2), v: 'failed' });
  [{ back: 'b' }, { back: { list: 'l', closed: '<b>' } }, { back: { list: [1, null, { set: 1 }, { set: J.set, id: '__proto__', day: ago(1), v: 'hunch' }, { set: J.set, id: J.id, day: 'soon', v: 'hunch' }, { set: J.set, id: J.id, day: ago(1), v: '<script>' }, { set: '<img onerror=x>', id: '<script>alert(1)</script>', day: ago(1), v: 'hunch' }], closed: -4 } }, { back: { list: many, closed: 1e99 } }].forEach((x, i) => {
    const T = boot({ hash: '#home', store: store(x), ext: EXT });
    T.sane('damaged callback data ' + i);
    T.expect(T.sandbox.__b.data().list.length <= 5 && !/Callback/.test(next(T)) && !!next(T), 'damaged callback data ' + i + ': Today still draws its next job');
  });
}
/* ---------- a job proven before is no customer coming back: closing it loosely again writes no callback ---------- */
{
  const P = boot({ hash: '#home', store: store({}), ext: EXT }), J = P.sandbox.__b.pick();
  const T = boot({ hash: '#home', store: store({ signal: { jobs: { [J.id]: { verdict: 'proven', stars: 3, total: 2, par: 2 } } } }), ext: EXT });
  const B = T.sandbox.__b;
  B.watch(g(J, 'hunch')); B.watch(g(J, 'misdiagnosed')); B.watch(g(J, 'failed')); B.watch(g(J, 'comeback')); B.watch(g(J, 'cleared-hunch'));
  T.expect(B.data().list.length === 0, 'a job already proven, played again and closed without proof, is not written down: ' + JSON.stringify(B.data().list));
  const C = boot({ hash: '#home', store: store({ signal: { jobs: { [J.id]: { verdict: 'cleared', stars: 2, total: 3, par: 2 } } } }), ext: EXT });
  C.sandbox.__b.watch(g(J, 'hunch'));
  C.expect(C.sandbox.__b.data().list.length === 0, 'nor is an inspection already proven sound');
  const U = boot({ hash: '#home', store: store({ signal: { jobs: { [J.id]: { verdict: 'hunch', stars: 1, total: 4, par: 2 } } } }), ext: EXT });
  U.sandbox.__b.watch(g(J, 'hunch'));
  U.expect(U.sandbox.__b.data().list.length === 1 && U.sandbox.__b.data().list[0].id === J.id, 'a job whose best result is no proof is still written down');
}
/* ---------- at most five wait, in the save too: a sixth pushes the oldest out as it is written ---------- */
{
  const P = boot({ hash: '#home', store: store({}), ext: EXT }), J = P.sandbox.__b.pick();
  const T = boot({ hash: '#home', store: store({}), ext: EXT }), B = T.sandbox.__b;
  for (let i = 0; i < 7; i++) B.watch(g({ set: J.set, id: 'y' + i }, 'hunch'));
  const kept = T.saved().x.back.list.map(x => x.id).join(',');
  T.expect(kept === 'y2,y3,y4,y5,y6', 'seven jobs closed on a hunch: the save holds the last five: ' + kept);
  T.expect(B.data().list.map(x => x.id).join(',') === 'y2,y3,y4,y5,y6', 'and so does the list in use');
}
boot({}).done('back');
