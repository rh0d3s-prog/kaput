/* ui2: the top bar, menu rows, and the one-screen pieces every screen is built from (tabs, panels, tiles). */
// How sharp a test was, in the job review (src/ext/signal.js, tree.js).
var QLABEL = { sharp: 'Sharp', solid: 'Solid', soft: 'Soft', none: 'No news', setup: 'Setup', extra: 'Unneeded' };

function countWord(n) {
  return ({ 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty' })[n] || String(n);
}

/* ---------- menu screens ---------- */
// The top bar holds the section tabs (src/ext/shell.js): on phones they are fixed to the bottom of the screen.
function topBar() {
  return '<div class="top"><button class="logo" data-act="go" data-to="home" aria-label="Kaput, today">KAPUT</button>' + shellTabs() +
    '<div class="top-tools"><button class="link" data-act="sound" aria-pressed="' + (save.sound ? 'true' : 'false') + '">Sound ' + (save.sound ? 'on' : 'off') + '</button></div></div>';
}
function rowButton(to, title, desc, meta) {
  return '<button class="row" data-act="go" data-to="' + to + '"><span class="row-title">' + title + '</span><span class="row-desc">' + desc + '</span><span class="row-meta">' + meta + '</span></button>';
}
// The home screen (Today, #home) and the section screens live in src/ext/shell.js; their cards come from HOME_ROWS.

/* ---------- one screen each: tabs and tiles ----------
   A long screen is split into views that each fit: a row of tabs (fitTabs) over panels, where every panel is in the
   markup and all but the chosen one carry `hidden`, and lists drawn as a grid of small tiles. The chosen tab of each
   screen is kept in app.fitTab[screen] for the session. */
function fitCur(view, names, dflt) {
  var cur = (app.fitTab || {})[view];
  return names.indexOf(cur) >= 0 ? cur : (names.indexOf(dflt) >= 0 ? dflt : names[0]);
}
// tabs: [[key, label]]. The buttons carry aria-controls, so a panel is fitPanel(view, key, html, cur).
function fitTabs(view, tabs, cur, label) {
  return '<div class="subtabs fit-tabs" role="group" aria-label="' + esc(label) + '">' + tabs.map(function (t) {
    return '<button class="subtab" data-act="fit-tab" data-view="' + esc(view) + '" data-tab="' + esc(t[0]) + '" aria-controls="fp-' + esc(view) + '-' + esc(t[0]) + '" aria-pressed="' + (t[0] === cur ? 'true' : 'false') + '">' + t[1] + '</button>';
  }).join('') + '</div>';
}
function fitPanel(view, key, html, cur, cls) {
  return '<div class="fit-panel' + (cls ? ' ' + cls : '') + '" id="fp-' + esc(view) + '-' + esc(key) + '" data-panel="' + esc(key) + '"' + (key === cur ? '' : ' hidden') + '>' + html + '</div>';
}
ACT['fit-tab'] = function (el) {
  var v = el.getAttribute('data-view'), t = el.getAttribute('data-tab');
  if (typeof v !== 'string' || typeof t !== 'string') return;
  app.fitTab = app.fitTab || {};
  app.fitTab[v] = t;
  render();
};
function fitTile(act, attrs, num, title, meta, tip) {
  return '<button class="fit-tile" data-act="' + act + '"' + attrs + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + (num ? '<span class="num">' + num + '</span>' : '') +
    '<span class="fit-tile-title">' + title + '</span><span class="fit-tile-meta">' + meta + '</span></button>';
}
/* Reading material as topics: a grid of cards, each a title and the start of its text. A card opens the whole text
   in a popup (fitSheet: x, a click outside or Escape closes it). Nothing on the screen expands, moves or scrolls in
   a box. topics: [[key, title, bodyHTML]]; the open one is app.fitTopic[view]. */
function fitTopics(view, topics, label) {
  var open = (app.fitTopic || {})[view], h = '<div class="fit-topic-grid" role="group" aria-label="' + esc(label) + '">', shown = null;
  topics.forEach(function (t) {
    if (t[0] === open) shown = t;
    // A card: the title and the start of the text. The whole text opens in a popup.
    var plain = String(t[2]).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), cut = plain.search(/[.:] /);
    var tease = cut > 0 && cut < 110 ? plain.slice(0, cut + 1) : plain.slice(0, 100).replace(/\s\S*$/, '') + '…';
    h += '<button class="fit-topic" data-act="fit-topic" data-view="' + esc(view) + '" data-tab="' + esc(t[0]) + '" aria-haspopup="dialog"><b>' + t[1] + '</b><span>' + tease + '</span></button>';
  });
  h += '</div>';
  if (shown) h += fitSheet('fit-topic-close', shown[1], shown[2], 'fit-topic-sheet');
  return h;
}
ACT['fit-topic'] = function (el) {
  var v = el.getAttribute('data-view'), t = el.getAttribute('data-tab');
  if (typeof v !== 'string' || typeof t !== 'string') return;
  app.fitTopic = {}; app.fitTopic[v] = t;
  render();
};
ACT['fit-topic-close'] = function () { if (app.fitTopic) { app.fitTopic = {}; render(); } };
