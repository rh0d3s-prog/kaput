/* The section cards (src/ext/home.js): every registered row appears exactly once, in its section and group, in order;
   old registrations with only an order number still land somewhere sensible; no view holds too many cards. */
'use strict';
const { boot } = require('./harness.js');
const T = boot({ hash: '#home' });
T.sane('home');
const IX = T.index();
const titles = (IX.match(/<span class="row-title">([^<]+)/g) || []).map(s => s.replace(/<[^>]+>/g, '').trim());
T.expect(titles.length >= 14 && new Set(titles).size === titles.length, 'every row appears once across the sections (' + titles.length + ' rows): ' + titles.join(', '));
const want = {
  academy: 'learn/Path', guide: 'learn/Reference', 'service-guide': 'learn/Reference', rules: 'learn/Reference',
  'jobs-field': 'work/Jobs', service: 'work/Jobs', trades: 'work/Jobs',
  'svc-rated': 'work/Challenges', 'svc-rush': 'work/Challenges', blockmaker: 'make/Make', remix: 'make/Make',
  record: 'you/Record', achievements: 'you/Record', settings: 'you/Settings', start: 'you/Settings'
};
Object.keys(want).forEach(to => T.expect(T.where('data-to="' + to + '"') === want[to], to + ' sits in ' + want[to] + ' (found ' + T.where('data-to="' + to + '"') + ')'));
T.expect(T.where('data-act="sig-random"') === 'work/Random', 'action cards sit in their groups');
const pos = s => IX.indexOf(s);
T.expect(pos('data-to="academy"') < pos('data-to="guide"') && pos('data-to="guide"') < pos('data-to="service-guide"') && pos('data-to="service-guide"') < pos('data-to="rules"'), 'the Learn path is in order: Academy, then Field notes, How to troubleshoot, How it works');
T.expect(!/data-to="jobs-basics"/.test(IX), 'Bench basics is no longer a card of its own (it is inside the Academy)');
T.expect(!/data-to="jobs-garage"|data-to="garage-daily"/.test(IX), 'with no shop picked, Work does not lead with cars');
T.expect(pos('data-to="jobs-field"') < pos('data-to="trades"') && pos('data-to="svc-rated"') < pos('data-to="svc-rush"'), 'Work keeps trades and challenges in order');
T.expect(!/tag-classic/.test(IX), 'no card carries a tag');// One view never holds more than six cards; Work, with more, uses sub-tabs.
for (const view of IX.split('<!--sec:').slice(1)) {
  const n = (view.match(/class="row[ "]/g) || []).length;
  T.expect(n <= 6, 'a section view holds at most 6 cards (' + view.slice(0, view.indexOf('-->')) + ': ' + n + ')');
}
T.click('go', { to: 'work' });
T.expect((T.html().match(/data-act="shell-sub"/g) || []).length === 3 && /aria-pressed="true">Jobs</.test(T.html()), 'Work has three sub-tabs, Jobs first');
T.click('shell-sub', { sec: 'work', sub: 'Challenges' }); T.sane('work, challenges');
T.expect(/aria-pressed="true">Challenges</.test(T.html()) && T.html().includes('data-to="svc-rush"') && !T.html().includes('data-to="jobs-field"'), 'a sub-tab shows only its own cards');
T.click('shell-sub', { sec: 'nope', sub: 'x' }); T.click('shell-sub', { sec: 'work', sub: '<b>' }); T.sane('odd sub-tab');
T.expect(/aria-pressed="true">Jobs</.test(T.html()), 'an unknown sub-tab falls back to the first');
T.click('go', { to: 'learn' });
T.expect(!/data-act="shell-sub"/.test(T.html()) && /<h2>Path<\/h2>[\s\S]*<h2>Reference<\/h2>/.test(T.html()), 'Learn fits in one view: Path, then Reference');
// Every card leads somewhere that is not Today.
for (const m of new Set([...IX.matchAll(/class="row" data-act="go" data-to="([a-z-]+)"/g)].map(m => m[1]))) {
  T.click('go', { to: m });
  T.sane('card leads somewhere: ' + m);
  T.expect(!/data-sec="today"/.test(T.html()), 'card ' + m + ' opens its own screen');
}

// Old registrations: an order number alone picks a section; an unknown group gets its own heading; when() hides.
const L = (o, t) => 'HOME_ROWS.push({ order: ' + o + ', html: function () { return rowButton("rules", "' + t + '", "x", ""); } });';
const X = boot({ hash: '#home', ext: [L(5, 'Old five'), L(12, 'Old twelve'), L(35, 'Old thirty-five'), L(45, 'Old forty-five'), L(70, 'Old seventy'), L(90, 'Old ninety'),
  'HOME_ROWS.push({ section: "make", group: "Odd shelf", order: 1, html: function () { return rowButton("rules", "New group", "x", ""); } });',
  'HOME_ROWS.push({ section: "make", order: 99, html: function () { return rowButton("rules", "No group", "x", ""); } });',
  'HOME_ROWS.push({ section: "you", when: function () { return false; }, html: function () { return rowButton("rules", "Hidden row", "x", ""); } });',
  'HOME_ROWS.push({ section: "you", when: function () { throw new Error("x"); }, html: function () { return rowButton("rules", "Throwing row", "x", ""); } });'].join('\n') });
const places = { 'Old five': 'learn/Path', 'Old twelve': 'you/Dailies', 'Old thirty-five': 'work/Challenges', 'Old forty-five': 'make/Make', 'Old seventy': 'you/Record', 'Old ninety': 'you/Settings', 'New group': 'make/Odd shelf', 'No group': 'make/Make' };
Object.keys(places).forEach(t => X.expect(X.where('>' + t + '<') === places[t], '"' + t + '" lands in ' + places[t] + ' (found ' + X.where('>' + t + '<') + ')'));
X.expect(!X.index().includes('Hidden row') && !X.index().includes('Throwing row'), 'a row whose when() is false or throws is not shown');
X.click('go', { to: 'make' }); X.sane('make with an extra group');
// The section shows groups as headings, or as sub-tabs once it holds more than SHELL_MAX cards: check either way.
{
  const mk = X.html(), tabMode = mk.includes('data-act="shell-sub"');
  const at = g => tabMode ? mk.indexOf('data-act="shell-sub" data-sec="make" data-sub="' + g + '"') : mk.indexOf('<h2>' + g + '</h2>');
  X.expect(at('Make') >= 0 && at('Odd shelf') > at('Make'), 'a new group comes after the known ones (' + (tabMode ? 'sub-tabs' : 'headings') + ')');
}
X.done('home');
