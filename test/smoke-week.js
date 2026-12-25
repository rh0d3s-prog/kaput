/* The job of the week (src/ext/svc-week.js): one deep system a week, the same for everyone, written down when first
   seen; solving it in its week pays once; the card on Today, the row on Work and the screen; saved data read
   defensively. Build first. */
'use strict';
const { boot } = require('./harness.js');

const EXT = 'window.__w = { now: wkNow, data: wkData, watch: wkWatch, monday: wkMonday, left: wkDaysLeft, pool: wkPool, sh: shData, shopOf: thShopOfSet };';
const store = x => ({ 'kaput.v1': JSON.stringify({ x: Object.assign({ shop: { id: 'logic' }, shell: { seen: 1 } }, x) }) });
const card = T => (/<section class="tcard[^"]*tcard-week"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];

{
  const L = boot({ hash: '#home', store: store({}), ext: EXT });
  const SHOP = L.sandbox.__w.shopOf(L.sandbox.__w.now().set);
  L.expect(!!SHOP && SHOP !== 'logic' && !card(L), 'in a shop that does not own the system, Today keeps to its own shop: ' + SHOP);
  const T = boot({ hash: '#home', store: store({ shop: { id: SHOP }, shift: { seeded: 1, pts: 0 } }), ext: EXT });
  const W = T.sandbox.__w, w = W.now();
  T.expect(W.monday('2026-12-04') === '2026-11-30' && W.monday('2026-11-30') === '2026-11-30' && W.monday('2026-12-06') === '2026-11-30' && W.monday('2026-12-07') === '2026-12-07', 'a week runs Monday to Sunday');
  T.expect(W.left('2026-11-30') === 7 && W.left('2026-12-06') === 1, 'seven days on Monday, one on Sunday');
  T.expect(W.pool().length > 5 && w && w.f && !w.done, 'a deep system is picked: ' + (w && w.id));
  const U = boot({ hash: '#home', store: store({}), ext: EXT });
  U.expect(U.sandbox.__w.now().id === w.id, 'the same one for another player');
  T.sane('today, job of the week');
  const noted = W.data().weeks[w.monday];
  T.expect(!!noted && noted.set === w.set && noted.id === w.id && noted.done === 0 && Object.keys(W.data().weeks).length === 1, 'the pick is written down the first time its week is looked at');
  T.hash('#work'); T.click('shell-sub', { sec: 'work', sub: 'Challenges' });
  T.expect(/data-to="week"/.test(T.html()) && /Job of the week/.test(T.html()), 'Challenges lists it');
  T.sane('work, challenges');
  T.hash('#week');
  T.expect(/<h1>Job of the week<\/h1>/.test(T.html()) && /30 points/.test(T.html()) && /Solve it before Monday/.test(T.html()), 'its screen says what it pays and until when');
  T.sane('week');
  T.click('sig-job', { set: w.set, id: w.id });
  T.expect(T.els.app.className.indexOf('screen-treeplay') >= 0, 'Take the job opens the deep system: ' + T.els.app.className);
  T.sane('week job open');
  W.watch({ recorded: true, G: { solved: false }, src: { kind: 'job', set: w.set, id: w.id } });
  W.watch({ recorded: true, G: { solved: true }, src: { kind: 'job', set: w.set, id: 'another' } });
  W.watch({ recorded: true, G: { solved: true }, src: { kind: 'random', set: w.set, id: w.id } });
  T.expect(!W.now().done && W.sh().pts === 0, 'an unsolved try, another job and a random job do not count');
  W.watch({ recorded: true, G: { solved: true }, src: { kind: 'job', set: w.set, id: w.id } });
  W.watch({ recorded: true, G: { solved: true }, src: { kind: 'job', set: w.set, id: w.id } });
  T.expect(W.now().done && W.sh().pts === 30 && T.saved().x.week.weeks[w.monday].done === 1, 'solved: thirty points, once, and saved');
  T.hash('#home');
  T.expect(!card(T), 'once done it leaves Today');
  T.hash('#week');
  T.expect(/done this week/.test(T.html()) && /Play it again/.test(T.html()) && /1 week done so far/.test(T.html()), 'and its screen says so');
  T.sane('week, done');
}
{
  const P = boot({ hash: '#home', store: store({}), ext: EXT }), W0 = P.sandbox.__w, pool = W0.pool(), mon = W0.now().monday;
  const other = pool.find(p => p.id !== W0.now().id);
  const T = boot({ hash: '#home', store: store({ week: { weeks: { [mon]: { set: other.set, id: other.id, done: 0 } } } }), ext: EXT });
  T.expect(T.sandbox.__w.now().id === other.id, 'a pick already written down holds for its week');
  const G = boot({ hash: '#home', store: store({ week: { weeks: { [mon]: { set: 'gone', id: 'gone', done: 1 } } } }), ext: EXT });
  G.expect(G.sandbox.__w.now().id === W0.now().id && !G.sandbox.__w.now().done, 'a job that no longer exists is replaced by the week’s pick');
  [{ week: 'w' }, { week: { weeks: [1] } }, { week: { weeks: { junk: { set: 'a', id: 'b' }, [mon]: 7, '2026-01-05': { set: '<script>', id: '__proto__' }, '2026-01-12': { set: 1, id: 2 } } } }].forEach((x, i) => {
    const D = boot({ hash: '#home', store: store(x), ext: EXT });
    D.sane('damaged week data ' + i);
    D.expect(!!D.sandbox.__w.now(), 'damaged week data ' + i + ': the week still has its job');
    D.hash('#week'); D.sane('damaged week data ' + i + ', screen');
  });
}
/* ---------- which weeks are kept: this week's job is never pushed out by keys dated after this Monday ---------- */
{
  const P = boot({ hash: '#home', store: store({}), ext: EXT }), W0 = P.sandbox.__w, mon = W0.now().monday;
  const other = W0.pool().find(p => p.id !== W0.now().id);
  const pad = n => String(n).padStart(2, '0');
  const later = n => { const p = mon.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2] + 7 * n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const weeks = { [mon]: { set: other.set, id: other.id, done: 0 }, [later(-1)]: { set: other.set, id: other.id, done: 1 } };
  for (let n = 1; n <= 26; n++) weeks[later(n)] = { set: other.set, id: other.id, done: 0 };   // an imported save, or a clock that was ahead
  const T = boot({ hash: '#home', store: store({ shift: { seeded: 1, pts: 0 }, week: { weeks } }), ext: EXT });
  const W = T.sandbox.__w;
  T.expect(W.now().id === other.id && W.now().monday === mon && !W.now().done, 'with twenty-six weeks dated after this one in the save, this week keeps the job written down for it');
  const kept = W.data().weeks;
  T.expect(Object.keys(kept).length === 26 && !!kept[mon] && !!kept[later(-1)] && !!kept[later(1)] && !!kept[later(24)] && !kept[later(25)] && !kept[later(26)], 'twenty-six weeks are kept: the latest up to this one, then the nearest after it');
  W.watch({ recorded: true, G: { solved: true }, src: { kind: 'job', set: other.set, id: other.id } });
  W.watch({ recorded: true, G: { solved: true }, src: { kind: 'job', set: other.set, id: other.id } });
  T.expect(W.now().done && W.sh().pts === 30 && T.saved().x.week.weeks[mon].done === 1, 'and solving it pays thirty points, once');
  T.hash('#week');
  T.expect(/done this week/.test(T.html()), 'its screen says it is done');
  T.sane('week, weeks after this one in the save');
}
boot({}).done('week');
