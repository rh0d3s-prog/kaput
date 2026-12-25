/* ui2: the top bar, menu rows, and the one-screen pieces every screen is built from (tabs, panels, tiles). */
// How sharp a test was, in the job review (src/ext/signal.js, tree.js).
var QLABEL = { sharp: 'Sharp', solid: 'Solid', soft: 'Soft', none: 'No news', setup: 'Setup', extra: 'Unneeded' };

function countWord(n) {
  return ({ 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty' })[n] || String(n);
}

/* ---------- menu screens ---------- */
// The top bar holds the section tabs (src/ext/shell.js): on phones they are fixed to the bottom of the screen.
/* One way back, on every screen below a section: an arrow at the left of the top bar. BACK_TO says where a screen
   leads back to and what that place is called; a shop's page and a set's page work theirs out (src/ext/shell.js,
   shellBackOf). A new screen adds its own entry: BACK_TO.myscreen = ['you', 'You']. */
var BACK_TO = {
  academy: ['learn', 'Learn'], guide: ['learn', 'Learn'], rules: ['learn', 'Learn'], 'service-guide': ['learn', 'Learn'], fieldmanual: ['learn', 'Learn'],
  work: ['home', 'Play'], trades: ['home', 'Play'], service: ['home', 'Play'], 'svc-rated': ['work', 'More ways to play'], players: ['make', 'Community'], 'garage-daily': ['home', 'Play'],
  write: ['make', 'Community'], remix: ['make', 'Community'],
  record: ['you', 'You'], skills: ['you', 'You'], achievements: ['you', 'You'], playtest: ['you', 'You'], settings: ['you', 'You'], alpha: ['you', 'You']
};
function backOf(screen) {
  var b = null;
  try { b = typeof shellBackOf === 'function' ? shellBackOf(screen) : null; } catch (e) { b = null; }
  if (!b && Object.prototype.hasOwnProperty.call(BACK_TO, screen)) b = BACK_TO[screen];
  return b && SCREENS[b[0]] ? b : null;
}
function backBtn() {
  var b = backOf(String(app.screen || ''));
  return b ? '<button class="top-back" data-act="go" data-to="' + esc(b[0]) + '" aria-label="Back to ' + esc(b[1]) + '" title="Back to ' + esc(b[1]) + '"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.500 5.500L8 12l6.500 6.500"/></svg></button>' : '';
}
// The speaker: mute or unmute everything in one press; unmuted plays only what Settings > Sound allows. In the top bar, and on the play screens that have none
// (the bench's ticket row, a Sprint run's foot), so it is always within reach.
function sndBtn(cls) {
  var on = !!save.sound;
  return '<button class="top-snd' + (cls ? ' ' + cls : '') + '" data-act="sound" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="Sound ' + (on ? 'on' : 'off') + '" title="' + (on ? 'Mute' : 'Unmute') + '">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.500h3.500L12 6v12l-4.500-3.500H4z"/>' + (on ? '<path d="M15.500 9.500a3.500 3.500 0 0 1 0 5M17.800 7a7 7 0 0 1 0 10"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>') + '</svg></button>';
}
function topBar() {
  return '<div class="top">' + backBtn() + '<button class="logo" data-act="go" data-to="home" aria-label="Kaput, play">KAPUT</button>' + shellTabs() +
    '<div class="top-tools">' + sndBtn() + '</div></div>';
}
/* A picture for a card, by where it leads (24 x 24 line paths, drawn in the current color). A card with no entry
   simply has none. Shown on section cards only (src/ext/home.css). */
var ROW_ICON = {
  academy: 'M3 9l9-4 9 4-9 4zM7 11v4.500c1.500 1.300 3.200 2 5 2s3.500-.7 5-2V11M21 9v5',
  guide: 'M7 4h10v16l-5-3.500L7 20z',
  'service-guide': 'M10.500 10.500m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5',
  fieldmanual: 'M5 5.500C7.500 4.500 10 4.800 12 6c2-1.200 4.500-1.500 7-.5V19c-2.500-1-5-.7-7 .5-2-1.200-4.500-1.500-7-.5zM12 6v13.500',
  rules: 'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 11v5.500M12 7.500v.6',
  write: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  remix: 'M4 8h11l-3-3M20 16H9l3 3M4 16h1.500M18.500 8H20',
  players: 'M9 8.500m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3 19c.6-3.400 3-5 6-5s5.400 1.600 6 5M16 6a3 3 0 0 1 0 5.500M17.500 14.500c1.900.6 3.100 2.100 3.500 4.500',
  record: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
  skills: 'M12 3l2.600 5.600 6 .7-4.500 4.100 1.300 6-5.400-3.100-5.400 3.100 1.300-6L3.400 9.300l6-.7z',
  achievements: 'M12 14.500m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M9 10L6.500 3.500h11L15 10',
  playtest: 'M6 4h12v17H6zM9 9h6M9 13h6M9 17h3',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M9 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  trades: 'M4 10l1.500-5h13L20 10M4 10v10h16V10M4 10h16M9 20v-6h6v6',
  start: 'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 11v5.500M12 7.500v.6',
  alpha: 'M9 3h6M10 3v6l-5 9.500A1.500 1.500 0 0 0 6.300 21h11.400a1.500 1.500 0 0 0 1.300-2.500L14 9V3M7.500 15h9',
  'svc-rated': 'M4 17l5-5 4 3 7-8M15 7h5v5',
  'garage-daily': 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4'
};
function rowIcon(to) {
  var d = Object.prototype.hasOwnProperty.call(ROW_ICON, to) ? ROW_ICON[to] : '';
  // A set of jobs wears its shop's picture (src/ext/shell.js).
  try { if (!d && /^jobs-/.test(to) && typeof shellSetIcon === 'function') d = shellSetIcon(String(to).slice(5)); } catch (e) { d = ''; }
  return d ? '<svg class="row-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>' : '';
}
// A count such as "3/11 done" or "3 of 66" also shows as a bar: how far along, at a glance.
function rowBar(meta) {
  var m = /^(\d+)\s*(?:\/|of)\s*(\d+)(?:\s|$)/.exec(String(meta));
  if (!m || !(Number(m[2]) > 0)) return '';
  return '<span class="row-bar" aria-hidden="true"><i style="width:' + Math.round(100 * Math.min(1, Number(m[1]) / Number(m[2]))) + '%"></i></span>';
}
function rowButton(to, title, desc, meta) {
  return '<button class="row" data-act="go" data-to="' + to + '"><span class="row-title">' + title + '</span><span class="row-desc">' + desc + '</span><span class="row-meta">' + meta + '</span>' + rowBar(meta) + rowIcon(to) + '</button>';
}
// The home screen (Play, #home) lives in src/ext/play.js, the other sections in src/ext/shell.js; their cards come from HOME_ROWS.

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
   a box. topics: [[key, title, bodyHTML, teaseHTML?]]; the open one is app.fitTopic[view]. A topic may bring its own
   tease (Shop basics does, src/ext/shop-primers.js); without one it is the start of the text. */
function fitTopics(view, topics, label) {
  var open = (app.fitTopic || {})[view], h = '<div class="fit-topic-grid" role="group" aria-label="' + esc(label) + '">', shown = null;
  topics.forEach(function (t) {
    if (t[0] === open) shown = t;
    // A card: the title and the start of the text. The whole text opens in a popup.
    // The first sentence when it is short enough, else the first words; a colon that only opens a list is not an end
    // ("Proven :" read as a whole card). A text that is one short sentence is shown whole, with nothing cut.
    var plain = String(t[2]).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/\s+([.:,;])/g, '$1').trim(), cut = plain.search(/\. /);
    var tease = typeof t[3] === 'string' && t[3] ? t[3] : cut > 0 && cut < 170 ? plain.slice(0, cut + 1) : plain.length <= 150 ? plain : plain.slice(0, 150).replace(/\s\S*$/, '') + '…';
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
