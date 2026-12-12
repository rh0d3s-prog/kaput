/* home: places every HOME_ROWS entry in one of the app's sections and draws a section's cards.
   A row says where it goes: HOME_ROWS.push({ section: 'work', group: 'Challenges', order: 20, html })
     section  'learn', 'work', 'make' or 'you' (Play, src/ext/play.js, holds no rows; 'work' is More ways to play)
     group    a heading, or a sub-tab when the section holds more than SHELL_MAX cards. The known groups come first,
              in the order of SHELL_GROUPS; a new group name is added after them.
     order    the place within the group, smallest first
     when     optional function: the card shows only while it returns true (for a screen that may not be installed)
   Old registrations with only an order number still land somewhere sensible (shellPlace below):
     0-10 Learn, Path   11-15 You, Dailies   16-39 Work, Challenges   40-59 Make   60-79 You, Record   80+ You, Settings */
var SHELL_MAX = 6;                                     // cards in one view; past this, groups become sub-tabs
var SHELL_GROUPS = {
  learn: ['Path', 'Reference'],
  work: ['Challenges', 'Random', 'Jobs'],
  make: ['Play', 'Build'],          // Community (the id stays make): what players made, then building your own
  you: ['Record', 'Dailies', 'Settings'],
  // #trades (All shops): every set of jobs, by shop. Not a tab of its own: Play opens it with All shops.
  // src/ext/shell.js replaces this list with its shop names (SHELL_SHOPS).
  trades: ['Vehicles', 'Field calls', 'Around the house', 'Machines and tech', 'Office and money', 'Kitchen']
};
// A row that names no group goes to its section's first group, or the one named here.
var SHELL_GROUP_DEFAULT = { make: 'Build' };
function shellPlace(r) {
  var o = Number(r && r.order) || 0;
  if (r && SHELL_GROUPS.hasOwnProperty(r.section)) {
    var dg = SHELL_GROUP_DEFAULT.hasOwnProperty(r.section) ? SHELL_GROUP_DEFAULT[r.section] : SHELL_GROUPS[r.section][0];
    return { section: r.section, group: typeof r.group === 'string' && r.group ? r.group : dg, order: o };
  }
  if (o <= 10) return { section: 'learn', group: 'Path', order: o };
  if (o <= 15) return { section: 'you', group: 'Dailies', order: o };
  if (o <= 39) return { section: 'work', group: 'Challenges', order: o };
  if (o <= 59) return { section: 'make', group: 'Build', order: o };
  if (o <= 79) return { section: 'you', group: 'Record', order: o };
  return { section: 'you', group: 'Settings', order: o };
}
// The groups of one section, in order, each with its rows sorted: [{ name, rows: [row] }].
function shellGroups(sec) {
  var names = (SHELL_GROUPS[sec] || []).slice(), by = {};
  HOME_ROWS.forEach(function (r) {
    var p = shellPlace(r), show = true;
    if (p.section !== sec) return;
    if (typeof r.when === 'function') { try { show = !!r.when(); } catch (e) { show = false; } }
    if (!show) return;
    if (names.indexOf(p.group) < 0) names.push(p.group);
    (by[p.group] = by[p.group] || []).push({ r: r, o: p.order });
  });
  return names.filter(function (n) { return by[n] && by[n].length; }).map(function (n) {
    return { name: n, rows: by[n].sort(function (a, b) { return a.o - b.o; }).map(function (x) { return x.r; }) };
  });
}
function shellCard(r) {
  var h = '';
  try { h = String(r.html() || ''); } catch (e) { h = ''; }
  return h;
}
// The cards of a section: all groups under small headings, or sub-tabs when there are more than SHELL_MAX cards.
function shellCardsHTML(sec) {
  var groups = shellGroups(sec), total = 0, h = '';
  groups.forEach(function (g) { total += g.rows.length; });
  if (groups.length > 1 && total > SHELL_MAX) {
    var cur = (app.shellSub || {})[sec], names = groups.map(function (g) { return g.name; });
    if (names.indexOf(cur) < 0) cur = names[0];
    // All shops has many tabs: they wrap as chips instead of sharing one row.
    h += '<div class="subtabs' + (sec === 'trades' ? ' wrap' : '') + '" role="group" aria-label="' + esc(SHELL_LABEL[sec] || sec) + '">' + names.map(function (n) {
      return '<button class="subtab" data-act="shell-sub" data-sec="' + esc(sec) + '" data-sub="' + esc(n) + '" aria-pressed="' + (n === cur ? 'true' : 'false') + '">' + esc(n) + '</button>';
    }).join('') + '</div>';
    groups.forEach(function (g) {
      if (g.name === cur) h += '<div class="cards" data-group="' + esc(g.name) + '">' + g.rows.map(shellCard).join('') + '</div>';
    });
    return h;
  }
  groups.forEach(function (g) {
    var head = groups.length === 1 && g.name === (SHELL_LABEL[sec] || '') ? '' : '<h2>' + esc(g.name) + '</h2>';
    h += '<section class="shell-group">' + head + '<div class="cards" data-group="' + esc(g.name) + '">' + g.rows.map(shellCard).join('') + '</div></section>';
  });
  return h;
}
ACT['shell-sub'] = function (el) {
  var sec = el.getAttribute('data-sec'), sub = el.getAttribute('data-sub');
  if (!SHELL_GROUPS.hasOwnProperty(sec) || typeof sub !== 'string') return;
  app.shellSub = app.shellSub || {};
  app.shellSub[sec] = sub;
  render();
};
