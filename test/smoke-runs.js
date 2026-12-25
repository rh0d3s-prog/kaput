/* The ten improvement runs (2026-12-03): a long set comes in pages where the window is small, a screen lights the
   section its back arrow leads to, and the Field manual opens on the player's own shop. Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');
const count = (h, re) => (h.match(re) || []).length;
const lit = T => (/<button class="tab" data-act="go" data-to="(\w+)" aria-current="page"/.exec(T.html()) || [])[1];

/* ---------- a set's jobs, in pages by the window ---------- */
{
  const T = boot({ hash: '#jobs-plumbing' });
  T.expect(count(T.html(), /data-act="sig-job"/g) === 12 && !/set-pager/.test(T.html()), 'with no window to measure, a set of twelve is one page with no pager');
  const P = boot({ hash: '#jobs-plumbing', globals: { innerWidth: 360, innerHeight: 640 } });
  T.expect(count(P.html(), /data-act="sig-job"/g) === 6 && /1–6 of 12/.test(P.html()), '360x640: twelve jobs show six at a time');
  T.expect(/data-act="set-page" data-d="-1" disabled/.test(P.html()), 'the first page cannot go earlier');
  P.click('set-page', { d: '1' });
  T.expect(/7–12 of 12/.test(P.html()) && /data-act="set-page" data-d="1" disabled/.test(P.html()) && /data-id="pl-/.test(P.html()), 'Later shows the other six, and stops there');
  P.sane('set page 2');
  P.click('set-page', { d: '1' }); P.click('set-page', { d: 'x' });
  T.expect(/7–12 of 12/.test(P.html()), 'a press past the end, or a bad step, stays on the last page');
  P.click('set-page', { d: '-1' });
  T.expect(/1–6 of 12/.test(P.html()), 'Earlier goes back');
  P.hash('#jobs-electrical');
  T.expect(/1–8 of 13/.test(P.html()), 'another set starts on its own first page, and thirteen jobs split 8 and 5');
  P.hash('#jobs-pc');
  T.expect(!/set-pager/.test(P.html()), 'a short set has no pager');
  const D = boot({ hash: '#jobs-plumbing', globals: { innerWidth: 1440, innerHeight: 900 } });
  T.expect(count(D.html(), /data-act="sig-job"/g) === 12 && !/set-pager/.test(D.html()), '1440x900: twelve jobs on one page');
  const N = boot({ hash: '#home', globals: { innerWidth: 360, innerHeight: 640 }, ext: 'window.__sets = sigSets();' });
  const ids = N.sandbox.__sets.filter(s => s.id === 'plumbing')[0].jobs.map(j => j.id);
  N.hash('#jobs-plumbing');
  T.expect(ids.slice(0, 6).every(id => N.html().includes('data-id="' + id + '"')) && !N.html().includes('data-id="' + ids[6] + '"'), 'page one holds the first six jobs in order');
}

/* ---------- Achievements and the Playtest report come in pages, never a list that scrolls inside ---------- */
{
  const A = boot({ hash: '#achievements' });
  const whole = count(A.html(), /class="ach-item/g);
  A.expect(whole > 40 && !/ach-pager/.test(A.html()), 'with no window to measure, every medal is drawn (' + whole + ')');
  const P = boot({ hash: '#achievements', globals: { innerWidth: 360, innerHeight: 640 } });
  const shown = () => count((/<div class="fit-panel[^>]*data-panel="how"[^>]*>([\s\S]*?)<\/div><div class="fit-panel/.exec(P.html()) || ['', ''])[1], /class="ach-item/g);
  A.expect(shown() === 4 && /data-act="ach-page" data-tab="how" data-d="-1" disabled/.test(P.html()), '360x640: four medals a page, and the first page cannot go earlier');
  A.expect(/class="ach-famtag">/.test(P.html()), 'a family names itself over its first medal');
  const first = (/data-panel="how"[\s\S]*?data-ach="([^"]+)"/.exec(P.html()) || [])[1];
  P.click('ach-page', { tab: 'how', d: '1' });
  const second = (/data-panel="how"[\s\S]*?data-ach="([^"]+)"/.exec(P.html()) || [])[1];
  A.expect(first && second && first !== second && /5–\d+ of \d+/.test(P.html()), 'Later shows the next page');
  P.sane('achievements page 2');
  P.click('ach-page', { tab: '__proto__', d: '1' }); P.click('ach-page', { tab: 'how', d: '-1' }); P.click('ach-page', { tab: 'how', d: '-1' });
  A.expect((/data-panel="how"[\s\S]*?data-ach="([^"]+)"/.exec(P.html()) || [])[1] === first, 'Earlier goes back and stops at the first page; a bad tab name is ignored');
  for (let i = 0; i < 40; i++) P.click('ach-page', { tab: 'career', d: '1' });
  P.click('fit-tab', { view: 'ach', tab: 'career' });
  A.expect(/data-act="ach-page" data-tab="career" data-d="1" disabled/.test(P.html()), 'pressing past the end stays on the last page');
  P.sane('achievements last page');

  const plays = []; for (let i = 0; i < 14; i++) plays.push({ id: 'job-' + i, g: 2, s: 1, f: 1, t: 3, p: 3, d: 40, at: 1 });
  const store = { 'kaput.v1': JSON.stringify({ x: { pt: { plays, quits: [] }, shell: { seen: 1 } } }) };
  const R = boot({ hash: '#playtest', store });
  if (/pt-jobs/.test(R.html())) {
    A.expect(count(R.html(), /class="pt-id"/g) === 14 && !/pt-pager/.test(R.html()), 'playtest, no window: all fourteen jobs listed');
    const Q = boot({ hash: '#playtest', store, globals: { innerWidth: 360, innerHeight: 640 } });
    A.expect(/data-tab="sum"[^>]*aria-pressed="true"/.test(Q.html()) && /data-tab="jobs"/.test(Q.html()), 'the report opens on Summary, with By job as its second tab');
    A.expect(count(Q.html(), /class="pt-id"/g) === 4 && /1–4 of 14/.test(Q.html()), '360x640: four jobs a page');
    A.expect(/class="pt-id" style="min-width:0;overflow-wrap:anywhere"/.test(Q.html()), 'a job title with no space in it breaks inside the row');
    Q.click('pt-page', { d: '1' }); Q.click('pt-page', { d: '1' }); Q.click('pt-page', { d: '1' }); Q.click('pt-page', { d: '1' });
    A.expect(/13–14 of 14/.test(Q.html()) && count(Q.html(), /class="pt-id"/g) === 2, 'Later stops at the last page');
    Q.sane('playtest last page');
  } else A.expect(false, 'the seeded playtest save did not draw a job list');
  const E = boot({ hash: '#playtest' });
  A.expect(/data-to="home">Find a job</.test(E.html()) && !/data-to="service"/.test(E.html()), 'an empty report sends the player to Play, not to the retired All service jobs page');
}

/* ---------- the changelog: one version a page ---------- */
{
  const U = boot({ hash: '#alpha' });
  U.click('fit-topic', { view: 'alpha', tab: 'new' });
  const ver = () => (/class="al-ver"><b>(v\d+)<\/b>/.exec(U.html()) || [])[1];
  const newest = ver();
  U.expect(/^v\d+$/.test(newest || '') && count(U.html(), /class="al-ver"/g) === 1 && /data-act="al-ver" data-d="-1" disabled/.test(U.html()), 'What is new shows the newest version alone (' + newest + '), and cannot go newer');
  U.click('al-ver', { d: '1' });
  U.expect(ver() && ver() !== newest && /fit-topic-sheet/.test(U.html()), 'Older shows the version before it, in the same popup');
  for (let i = 0; i < 300; i++) U.click('al-ver', { d: '1' });
  U.expect(/data-act="al-ver" data-d="1" disabled/.test(U.html()), 'Older stops at the first version');
  U.sane('changelog last page');
  // A long entry goes over two or three pages, each short enough for the popup on a 360x640 phone.
  let longest = 0, pagesSeen = 1, cont = 0;
  for (let i = 0; i < 300; i++) {
    longest = Math.max(longest, ((/class="al-ver">([\s\S]*?)<\/p>/.exec(U.html()) || ['', ''])[1].replace(/<[^>]*>/g, '')).length);
    if (/class="al-ver"><b>v\d+<\/b> <span class="muted">\(continued\)<\/span> /.test(U.html())) cont++;
    if (/data-act="al-ver" data-d="-1" disabled/.test(U.html())) break;
    U.click('al-ver', { d: '-1' }); pagesSeen++;
  }
  U.expect(longest > 0 && longest <= 660 && cont >= 3 && pagesSeen > 70, 'no page of What is new is longer than a phone popup holds (longest ' + longest + ' characters, ' + cont + ' continued pages)');
  U.expect(ver() === newest, 'Newer goes back to the newest and stops');
  U.click('fit-topic-close');
  U.expect(!/fit-topic-sheet/.test(U.html()), 'the popup closes');
}

/* ---------- the lit tab ---------- */
{
  const T = boot({ hash: '#home' });
  [['fieldmanual', 'learn'], ['skills', 'you'], ['playtest', 'you'], ['alpha', 'you'], ['svc-rated', 'home'], ['sprint', 'home'], ['shop-plumbing', 'home'], ['garage-daily', 'home'], ['players', 'home']].forEach(([s, sec]) => {
    T.hash('#home'); T.hash('#' + s);
    T.expect(lit(T) === sec, '#' + s + ' lights ' + sec + ' (got ' + lit(T) + ')');
  });
  T.hash('#make'); T.hash('#players');
  T.expect(lit(T) === 'make', 'Made by players keeps Make lit when the player came from Make');
  T.done('runs');
}
