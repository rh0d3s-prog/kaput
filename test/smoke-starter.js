/* The starter bench and Today for a new player (src/ext/starter.js): fewer buttons on the bench in the Academy and
   until three jobs are proven, a goal line that says what to do, the plain fix confirm, a lean result with the rest
   under Details, the lesson leading Today, the Settings switch, and the full bench once a player is past it.
   Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
require('../src/sigpacks/0-academy.js');
const LESSONS = SC.sets().find(s => s.id === 'academy').jobs;
const bar = T => (/<div class="actions sig-bar">([\s\S]*?)<\/div>/.exec(T.html()) || [])[1] || '';
const hud = T => (/<div class="hud sig-hud[^"]*">([\s\S]*?)<\/div><div class="bench/.exec(T.html()) || [])[1] || '';
const today = T => (/<div class="shell-sec pl[^"]*"[\s\S]*$/.exec(T.html()) || [''])[0];

/* ---------- lesson 1 on the starter bench ---------- */
let T = boot({ starter: true, hash: '#home' });
T.sane('today, new player');
let h = today(T);
T.expect(/class="shell-sec pl[^"]*\bpl-new\b/.test(h), 'Play knows the player is new');
T.expect(h.indexOf('pl-hero-lesson') >= 0 && h.indexOf('pl-hero-lesson') < h.indexOf('data-act="sig-daily"'), 'the lesson is the first card, before today\'s job');
T.expect(/Fix your first machine/.test(h) && /data-act="acad-lesson" data-i="0">Start lesson 1/.test(h), 'it starts lesson 1');
T.expect(/class="pl-main[^"]*" data-act="sig-daily"/.test(h), 'today\'s job is still one press away, as a tile');
T.expect(!/Triage/.test(h) && /class="pl-later"/.test(h), 'no Triage, and Sprint waits for a newcomer (v99)');
T.expect((h.match(/class="btn[^"]*\btool\b/g) || []).length === 1, 'one bright button on Today: the lesson\'s');

T.click('acad-lesson', { i: 0 }); T.click('sig-drawer-close');
T.sane('lesson 1, starter');
T.expect(/class="play sig-play[^"]*\bst-on\b[^"]*\bst-nobill\b/.test(T.html()), 'the play screen is marked starter, without the bill');
T.expect(/data-d="brief"/.test(bar(T)) && /data-act="sig-manual"/.test(bar(T)) && /data-act="sig-hint"/.test(bar(T)), 'Briefing, Manual and Hint stay');
T.expect(!/data-d="sus"/.test(bar(T)) && !/data-d="log"/.test(bar(T)), 'Suspects and Bench log wait');
T.expect(!/sig-billhud/.test(hud(T)) && /<span>to aim for<\/span>/.test(hud(T)), 'the HUD counts tests, with par as the number to aim for, and no bill');
T.expect(/<p class="sig-verdict st-goal">Tap a part\. Looking is free/.test(T.html()) && !/Not solved yet/.test(T.html()), 'the goal line says what to do');
T.expect(/<ol class="st-steps">/.test(T.html()) && !/Nothing here tells you what is wrong/.test(T.html()), 'the empty tray gives three steps');
T.expect(!/id="sig-call"/.test(T.html()), 'no Call your shot before its lesson');

// The fix confirm says what a wrong fix does, in plain words.
T.click('sig-sel', { s: 'p3' }); T.click('sig-meter'); T.click('sig-fix');
h = T.html();
T.expect(/If it is the wrong part, that adds 3 tests\. Three wrong fixes end the job\./.test(h) && !/spares/.test(h), 'the confirm explains a wrong fix without "spares"');
T.expect(/>Not yet, keep testing</.test(h), 'and "not yet" says what it does');
T.expect(!/<span class="sig-price">[^<]*\$/.test(h) || /st-nobill/.test(h), 'prices are hidden until the bill is taught (st-nobill)');
T.click('sig-mode', { mode: 0 }); T.click('sig-fix-yes');
h = T.html();
T.sane('lesson 1 result, starter');
const acts = (/<div class="actions">((?:(?!<\/div>)[\s\S])*?data-act="sig-leave"[\s\S]*?)<\/div>/.exec(h) || [])[1] || '';
T.expect(/data-act="acad-next">Next lesson/.test(acts) && /data-act="sig-again"/.test(acts) && /data-act="sig-leave"/.test(acts), 'the result keeps Next lesson, Run it again and Leave');
T.expect(!/data-act="sig-share"/.test(acts) && !/data-act="sig-manual"/.test(acts), 'Share and the manual move out of the row');
T.expect(/class="actions st-more"[\s\S]*data-act="sig-share"/.test(h), 'and into Details');
T.expect(h.indexOf('class="actions st-more"') > 0 && h.indexOf('class="actions st-more"') < h.indexOf('<dl class="score">'), 'on its first page, before the score and the shortest way');
T.expect(/The customer is <b>delighted<\/b>/.test(h) && !/fair bill/.test(h.split('fit-sheet-back')[0]), 'the customer\'s face without the sums');
T.expect(!/class="fr-gain"/.test(h.split('fit-sheet-back')[0]), 'skills wait under Details');
T.expect(!/cause left/.test(hud(T)), 'no "causes left" once solved');

// Back on Today, lesson 2 leads.
T.click('go', { to: 'home' });
T.expect(/Next lesson · 2 of 14/.test(today(T)) && /data-act="acad-lesson" data-i="1">Start lesson 2/.test(today(T)), 'Today leads with lesson 2');

/* ---------- the bill lesson shows the bill ---------- */
{
  const bi = LESSONS.findIndex(j => j.idea === 'The bill');
  const U = boot({ starter: true, hash: '#home' });
  U.click('acad-lesson', { i: bi }); U.click('sig-drawer-close');
  U.expect(bi > 0 && /sig-billhud/.test(hud(U)) && !/st-nobill/.test(U.html()), 'The bill lesson and later show the bill');
}

/* ---------- past the basics: the full bench ---------- */
{
  const jobs = {}; ['g-crank', 'g-bulbs', 'h-dead'].forEach(id => { jobs[id] = { stars: 2, total: 3, par: 2, verdict: 'proven' }; });
  const U = boot({ starter: true, hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { signal: { jobs } } }) } });
  U.expect(!/class="pl-later"/.test(today(U)) && /data-act="tri-open"/.test(today(U)), 'three proven jobs: past the basics, so nothing on Play waits');
  U.click('sig-daily'); U.click('sig-drawer-close');
  U.expect(/data-d="sus"/.test(bar(U)) && /data-d="log"/.test(bar(U)) && !/st-on/.test(U.html()), 'the daily has the full bench');
  U.click('sig-leave');
  U.click('acad-lesson', { i: 0 }); U.click('sig-drawer-close');
  U.expect(/st-on/.test(U.html()), 'an Academy lesson keeps the starter bench');
}

/* ---------- the Settings switch ---------- */
{
  const U = boot({ starter: true, hash: '#settings' });
  U.expect(/<b>Starter bench<\/b>[\s\S]*data-act="st-starter" aria-pressed="true">Auto</.test(U.html()), 'Settings shows the starter bench on');
  U.click('st-starter');
  U.expect(U.saved().x.ui.starter === 'off' && /data-act="st-starter" aria-pressed="false">Off</.test(U.html()), 'one press turns it off, and it is saved');
  U.click('go', { to: 'home' });
  U.expect(!/class="pl-later"/.test(today(U)) && /data-act="tri-open"/.test(today(U)), 'Play no longer holds anything back: Sprint is on it and the line about later is gone');
  U.click('acad-lesson', { i: 0 }); U.click('sig-drawer-close');
  U.expect(!/st-on/.test(U.html()) && /data-d="sus"/.test(bar(U)), 'and the bench is full, even in the Academy');
  U.click('sig-leave'); U.click('go', { to: 'settings' }); U.click('st-starter');
  U.expect(!('starter' in U.saved().x.ui), 'pressed again, it is back on auto');
  const bad = boot({ starter: true, hash: '#home', store: { 'kaput.v1': JSON.stringify({ x: { ui: 'junk', signal: { jobs: 'x', daily: [1] } } }) } });
  bad.sane('damaged save');
  bad.expect(/pl-new/.test(today(bad)), 'a damaged save reads as a new player');
}

/* ---------- the harness default leaves older tests on the full bench ---------- */
{
  const U = boot({ hash: '#home' });
  U.click('acad-lesson', { i: 0 }); U.click('sig-drawer-close');
  U.expect(!/st-on/.test(U.html()) && /data-d="sus"/.test(bar(U)), 'without starter: true the bench is full');
}
T.done('starter bench');
