/* The polish pass: the back arrow and the sound icon in the top bar (src/ui2.js), a long introduction behind its "i"
   (src/ext/info.js), pictures and progress bars on section cards, the week on Today's streak card, grade pips, and
   that no card leads to All service jobs. Build first: node build.js */
'use strict';
const { boot } = require('./harness.js');

const T = boot();
const top = () => (/<div class="top">[\s\S]*?<\/nav>[\s\S]*?<\/div><\/div>/.exec(T.html()) || [''])[0];

/* ---------- one way back ---------- */
['home', 'learn', 'work', 'make', 'you'].forEach(s => {
  T.hash('#' + s);
  T.expect(!/class="top-back"/.test(T.html()), s + ': a section has no back arrow');
  T.sane('section ' + s);
});
const back = { academy: 'learn', guide: 'learn', rules: 'learn', 'service-guide': 'learn', fieldmanual: 'learn', trades: 'work', 'svc-rated': 'work', 'svc-rush': 'work',
  write: 'make', remix: 'make', record: 'you', skills: 'you', achievements: 'you', playtest: 'you', settings: 'you', alpha: 'you',
  'shop-auto': 'trades', 'jobs-garage': 'shop-auto', 'jobs-field': 'shop-field' };
Object.keys(back).forEach(s => {
  T.hash('#' + s);
  const m = /<button class="top-back" data-act="go" data-to="([a-z-]+)" aria-label="Back to ([^"]+)"/.exec(top());
  T.expect(!!m && m[1] === back[s], s + ': the arrow leads back to ' + back[s] + (m ? '' : ' (no arrow)'));
  T.expect(!/>Back<\/button>/.test(T.html()), s + ': no second Back button on the screen');
  T.sane('back on ' + s);
  if (m) { T.click('go', { to: m[1] }); T.expect(T.els.app.className.indexOf('screen-' + back[s]) >= 0, s + ': pressing it opens ' + back[s]); }
});

/* ---------- sound is an icon that says what it is ---------- */
T.hash('#learn');
T.expect(/<button class="top-snd" data-act="sound" aria-pressed="(true|false)" aria-label="Sound (on|off)"/.test(top()) && !/>Sound o(n|ff)</.test(top()), 'sound is an icon with its state as its name');
const was = /aria-label="Sound (on|off)"/.exec(top())[1];
T.click('sound');
T.expect(/aria-label="Sound (on|off)"/.exec(top())[1] !== was, 'pressing it switches the sound');
T.click('sound');

/* ---------- a long introduction waits behind its i ---------- */
T.hash('#svc-rush');
let h = T.html();
T.expect(/<h1>Rush<\/h1><button class="info-btn" data-act="lede-open"/.test(h) && /<p hidden class="lede[^"]*">Quick jobs, one after another\./.test(h), 'Rush: the long introduction is hidden, with an i beside the title');
T.expect(!/lede-sheet/.test(h), 'and nothing is open');
const page = h;
T.click('lede-open');
T.expect(/class="fit-sheet lede-sheet" data-dismissible="lede-close"/.test(T.html()) && /<div class="fit-sheet-body"><p>Quick jobs, one after another\./.test(T.html()), 'the i opens it in a popup');
T.sane('lede open');
T.click('lede-close'); T.expect(T.html() === page, 'its x closes it, and the screen is as it was');
T.click('lede-open'); T.key('Escape'); T.expect(T.html() === page, 'Escape closes it');
T.click('lede-open'); T.hash('#svc-rated'); T.expect(!/lede-sheet/.test(T.html()), 'another screen does not open with it');
T.hash('#playtest');
T.expect(/<p class="lede">How each job went\./.test(T.html()) && !/info-btn/.test(T.html()), 'a short introduction stays where it is');

/* ---------- cards: a picture, and a bar for a count ---------- */
T.hash('#learn');
h = T.html();
T.expect(/data-to="academy"><span class="row-title">Academy<\/span>[\s\S]*?<span class="row-bar" aria-hidden="true"><i style="width:0%"><\/i><\/span><svg class="row-ic"/.test(h), 'the Academy card: its count as a bar, and a picture');
T.expect((h.match(/<svg class="row-ic"/g) || []).length >= 5, 'every Learn card has a picture');
T.expect(!/data-to="service"/.test(T.index()), 'no card leads to All service jobs');
T.hash('#service');
T.expect(/<h1>Service jobs<\/h1>/.test(T.html()), 'its address still opens');
T.sane('service');

/* ---------- Today: the week ---------- */
T.hash('#home');
if (/tcard-streak"/.test(T.html()) && />Streak</.test(T.html())) {
  T.expect(/<p class="week" role="img" aria-label="0 of the last 7 days played">(<i class="( now)?">[SMTWF]<\/i>){7}<\/p>/.test(T.html()), 'the streak card shows the last seven days');
}
{
  const d = new Date(), key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const U = boot({ store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'logic' }, signal: { jobs: {}, daily: { [key]: { verdict: 'proven', stars: 3, tests: 2, par: 2 } }, played: 1, solved: 1, proven: 1 }, shell: { seen: 1 } } }) } });
  U.hash('#home');
  U.expect(/aria-label="1 of the last 7 days played"/.test(U.html()) && /<i class="on now">/.test(U.html()), 'a played day is filled');
  U.sane('today with a streak');
  [{ daily: 7 }, { daily: { [key]: '<b>' } }, { daily: null }].forEach((sig, i) => {
    const V = boot({ store: { 'kaput.v1': JSON.stringify({ x: { shop: { id: 'logic' }, signal: sig, shell: { seen: 1 } } }) } });
    V.hash('#home'); V.sane('today with damaged dailies ' + i);
  });
}
T.done('polish');
