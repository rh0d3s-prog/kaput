/* signal-content: the registry for authored signal cases ("service jobs"). Each file in src/sigpacks/ calls
   KaputSignalContent.addSet({ id, title, blurb, jobs: [{ id, rig }] }), where rig is a signal rig as
   src/signal.js describes it (parts, modules, fault: [part, modeIndex or mode name], title, story, skin).
   A deep system is a job with a tree: { id, tree, rig? }, where tree is a system tree as src/levels.js describes it
   (boards, each its own small board; the level screen plays it). Its rig is optional: the tree flattened to one board
   where it fits (KaputLevels.flatten), kept as a cross-check. A whole car does not fit one board, so it has none.
   card(job) is what a list shows for a job of either kind.
   Ids are stable: saved progress is keyed by them. Runs in the browser and in Node. */
(function (root) {
  'use strict';
  var node = typeof module !== 'undefined' && module.exports;
  var SIG = node ? require('./signal.js') : root.KaputSignal;
  var LV = node ? require('./levels.js') : root.KaputLevels;
  var SETS = [];
  function isTreeJob(j) { return !!(j && j.tree && typeof j.tree === 'object' && Array.isArray(j.tree.boards)); }
  function addSet(set) {
    if (!set || !set.id || !Array.isArray(set.jobs)) throw new Error('signal set needs an id and jobs');
    for (var i = 0; i < SETS.length; i++) if (SETS[i].id === set.id) throw new Error('signal set ' + set.id + ' added twice');
    set.jobs.forEach(function (j) {
      if (isTreeJob(j)) {
        // The tree is kept as authored (its boards carry manual text a share code does not); it must be sound.
        if (!LV || !LV.sanitize(j.tree) || LV.structure(j.tree).length) throw new Error('signal job ' + j.id + ' is not a valid system tree');
        if (!j.rig) return;
      }
      var clean = SIG.sanitize2(j.rig);
      if (!clean) throw new Error('signal job ' + j.id + ' is not a valid rig');
      if (j.rig.manual) clean.manual = j.rig.manual;       // optional extra manual text, kept as authored
      if (typeof j.rig.skin === 'string' && !clean.skin) clean.skin = j.rig.skin;   // sanitize2 does not keep the look
      j.rig = clean;
    });
    SETS.push(set);
    return set;
  }
  function sets() { return SETS.slice(); }
  function jobs() { var out = []; SETS.forEach(function (s) { s.jobs.forEach(function (j) { out.push(j); }); }); return out; }
  // How many levels deep a tree goes: 1 for the top board alone.
  function levelsOf(tree) {
    var B = tree.boards, parent = {}, deep = 1;
    B.forEach(function (bd, b) { ((bd && bd.parts) || []).forEach(function (p) { if (p && p.t === 'box' && typeof p.b === 'number' && parent[p.b] === undefined) parent[p.b] = b; }); });
    for (var b = 1; b < B.length; b++) {
      var d = 1, a = b, guard = 0;
      while (a > 0 && parent[a] !== undefined && guard++ < 32) { a = parent[a]; d++; }
      if (d > deep) deep = d;
    }
    return deep;
  }
  // What a list shows for a job: { title, story, skin, parts, modules, boards, levels, tree }. A job with a tree is a
  // deep system: parts counts the real parts of every board, and boards and levels say how big it is.
  function card(j) {
    var r = (j && j.rig) || {}, out = { title: '', story: '', skin: '', parts: 0, modules: 0, boards: 1, levels: 1, tree: false };
    if (isTreeJob(j)) {
      var t = j.tree, n = 0;
      t.boards.forEach(function (bd) { ((bd && bd.parts) || []).forEach(function (p) { if (p && p.t !== 'box' && p.t !== 'port' && p.t !== 'in') n++; }); });
      out.title = String(t.title || r.title || ''); out.story = String(t.story || r.story || ''); out.skin = String(t.skin || r.skin || '');
      out.parts = n; out.boards = t.boards.length; out.levels = levelsOf(t); out.tree = true;
      return out;
    }
    out.title = String(r.title || ''); out.story = String(r.story || ''); out.skin = String(r.skin || '');
    out.parts = (r.parts || []).length; out.modules = (r.modules || []).length;
    return out;
  }
  var api = { addSet: addSet, sets: sets, jobs: jobs, card: card, isTreeJob: isTreeJob };
  if (node) module.exports = api;
  else root.KaputSignalContent = api;
})(typeof window !== 'undefined' ? window : globalThis);
