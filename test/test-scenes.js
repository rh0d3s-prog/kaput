/* Scenes (job.scene, src/sigpacks/*.js): every authored service job sets the scene in a few plain sentences, and no
   scene gives the answer away: it never names the faulty part, its fault mode, or "short". */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));

let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; console.log('  FAIL: ' + msg); } }
const BRITISH = /\b(colour|centre|metre|favour|behaviour|grey|tyre|programme|analyse|organise|realise|licence|defence|cheque|aluminium|catalogue|neighbour|neighbours|travelled|modelled|labelled|fibre|litre|recognise|apologise|whilst|amongst|demister|bonnet|windscreen)\b/i;
function has(text, name) { return new RegExp('\\b' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(text); }
function sentences(t) { return String(t).split(/(?<=[.?])\s+/).filter(Boolean); }

// The moves in src/ext/signal-moves.js (the UI file is not loaded in Node, so the list is kept here and checked against it).
const MOVES = ['free', 'walk', 'split', 'compare', 'shape', 'ports', 'hidden', 'neighbor', 'flip', 'upstream', 'twoneeds', 'every', 'guess', 'inputs'];
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'ext', 'signal-moves.js'), 'utf8');
  MOVES.forEach(m => ok(new RegExp('\\b' + m + ': \\{ name: ').test(src), 'move ' + m + ' is defined in signal-moves.js'));
}
const L = require('../src/levels.js');
const FAULT_WORDS = /\b(broken|dead|died|short|shorted|weak|noisy|gappy|stuck|fail|failed|failing|faulty|fault|bad|blown|worn|clogged|leak|leaking|cracked|burnt|loose|dirty|damaged|defective|culprit|guilty|corroded|chafed)\b/i;
const st = c => c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady'));
// A deep system with no flat rig (a whole car): the same rules on its tree. The culprit is a part on some board, the
// story's claims are about the top board's free readings, and every board's manual follows the manual rules.
function treeJob(tag, j) {
  const v = L.validate(j.tree, 200000);
  ok(v.ok, tag + ': the system tree validates (' + v.errors.join(' ') + ')');
  ok(typeof j.scene === 'string', tag + ': has a scene');
  if (!v.ok || typeof j.scene !== 'string') return;
  const T = v.T, cu = L.culprit(T), cp = T.B[cu.b].parts[cu.p], mode = S.MODES[cu.mode], story = j.tree.story;
  ok(j.scene.length >= 120 && j.scene.length <= 700, tag + ': scene length ' + j.scene.length);
  ok(sentences(j.scene).length >= 3, tag + ': at least three sentences');
  ok(!has(j.scene, cp.n), tag + ': the scene does not name ' + cp.n);
  ok(!has(j.scene, mode) && !/\bshort(ed|s|ing)?\b/i.test(j.scene), tag + ': the scene does not name the fault mode');
  ok(/^[ -~]*$/.test(j.scene) && j.scene.indexOf('!') < 0 && !/ {2}/.test(j.scene) && !BRITISH.test(j.scene), tag + ': plain ASCII, US spelling, no shouting');
  ok(MOVES.indexOf(j.move) >= 0, tag + ': names the thinking move it teaches (' + j.move + ')');
  ok(!has(story, cp.n) && !has(story, mode), tag + ': the story does not give the answer');
  ok(/^[ -~]*$/.test(story) && !BRITISH.test(story), tag + ': the story is plain ASCII, US spelling');
  const rd = L.readings(L.newGame(T), 0), at = {};
  rd.free.forEach(x => { at[T.B[0].parts[x.p].n] = x.coarse; });
  ok(Array.isArray(j.says) && j.says.length >= 1, tag + ': lists what the story claims');
  (j.says || []).forEach(c => ok(has(story, c[0]) && at[c[0]] !== undefined && st(at[c[0]]) === c[1], tag + ': the story\'s claim about ' + c[0] + ' (' + c[1] + ') is true on the top board'));
  j.tree.boards.forEach(bd => {
    const man = bd.manual || {};
    ok(typeof man.system === 'string' && sentences(man.system).length >= 2 && sentences(man.system).length <= 6, tag + ': board ' + bd.name + ' explains how it works');
    Object.keys(man.parts || {}).forEach(k => ok(bd.parts[k] && man.parts[k].indexOf(bd.parts[k].n) === 0 && /^[^:]{1,24}: /.test(man.parts[k]), tag + ': ' + bd.name + ' parts line ' + k + ' starts with its part name'));
    [man.system].concat(Object.values(man.parts || {})).forEach(t => sentences(t || '').forEach(s => {
      if (has(s, cp.n)) ok(!FAULT_WORDS.test(s), tag + ': the manual never pairs ' + cp.n + ' with a fault word: ' + s.slice(0, 60));
    }));
  });
  ok(!FAULT_WORDS.test(((j.tree.boards[cu.b].manual || {}).parts || {})[cu.p] || ''), tag + ': the faulty part has a plain datasheet line');
  ok(!!((j.tree.boards[cu.b].manual || {}).parts || {})[cu.p], tag + ': the faulty part has a datasheet line like any other part');
}
let n = 0;
for (const set of SC.sets()) for (const j of set.jobs) {
  n++;
  if (!j.rig && SC.isTreeJob(j)) { treeJob(set.id + '/' + j.id, j); continue; }
  const tag = set.id + '/' + j.id, v = S.validate(j.rig, 400000);
  ok(typeof j.scene === 'string', tag + ': has a scene');
  if (typeof j.scene !== 'string' || !v.ok) continue;
  const cu = S.culprit(v.C), cp = cu ? j.rig.parts[cu.p] : { n: '\u0000none' }, mode = cu ? S.MODES[cu.mode] : '\u0000none';
  ok(j.scene.length >= 120 && j.scene.length <= 700, tag + ': scene length ' + j.scene.length);
  ok(sentences(j.scene).length >= 3, tag + ': at least three sentences');
  ok(!has(j.scene, cp.n), tag + ': the scene does not name ' + cp.n);
  ok(!has(j.scene, mode) && !/\bshort(ed|s|ing)?\b/i.test(j.scene), tag + ': the scene does not name the fault mode');
  ok(/^[ -~]*$/.test(j.scene) && j.scene.indexOf('!') < 0 && !/ {2}/.test(j.scene) && !BRITISH.test(j.scene), tag + ': plain ASCII, US spelling, no shouting');
  ok(MOVES.indexOf(j.move) >= 0, tag + ': names the thinking move it teaches (' + j.move + ')');
  // The work order: questions and answers never name the faulty part or how it failed.
  (j.questions || []).forEach((x, n) => {
    ok(typeof x.q === 'string' && typeof x.a === 'string' && x.q.length > 5 && x.a.length > 1, tag + ': question ' + n + ' has words');
    ok(!has(x.q + ' ' + x.a, cp.n) && !has(x.q + ' ' + x.a, mode), tag + ': question ' + n + ' does not give the answer');
    ok(/^[ -~]*$/.test(x.q + x.a) && !BRITISH.test(x.q + ' ' + x.a), tag + ': question ' + n + ' is plain ASCII, US spelling');
  });
  if (j.questions) ok(S.questionsOf(j.rig) === j.questions.length, tag + ': the rig allows exactly its questions');
  // The same text rules for every set: the story and the manual never give the answer, the story's claims are true.
  const FAULT_WORDS = /\b(broken|dead|died|short|shorted|weak|noisy|gappy|stuck|fail|failed|failing|faulty|fault|bad|blown|worn|clogged|leak|leaking|cracked|burnt|loose|dirty|damaged|defective|culprit|guilty|corroded|chafed)\b/i;
  ok(!has(j.rig.story, cp.n) && !has(j.rig.story, mode), tag + ': the story does not give the answer');
  ok(/^[ -~]*$/.test(j.rig.story) && !BRITISH.test(j.rig.story), tag + ': the story is plain ASCII, US spelling');
  const st = c => c === 0 ? 'dark' : (c & 1 ? 'flickering' : (c >> 1 === 1 ? 'dim' : 'steady'));
  const rd = S.readings(S.newGame(v.C)), at = {};
  rd.free.forEach(x => { at[j.rig.parts[x.p].n] = x.coarse; });
  (j.says || []).forEach(c => ok(has(j.rig.story, c[0]) && at[c[0]] !== undefined && st(at[c[0]]) === c[1], tag + ': the story\'s claim about ' + c[0] + ' (' + c[1] + ') is true'));
  const man = j.rig.manual || {};
  if (man.system) {
    const ns = sentences(man.system).length;
    ok(ns >= 3 && ns <= 6, tag + ': the manual explains the system in three to six sentences (' + ns + ')');
    Object.keys(man.parts || {}).forEach(k => ok(j.rig.parts[k] && man.parts[k].indexOf(j.rig.parts[k].n) === 0 && /^[^:]{1,24}: /.test(man.parts[k]), tag + ': parts line ' + k + ' starts with its part name'));
    if (cu) {
      ok(!FAULT_WORDS.test((man.parts || {})[cu.p] || ''), tag + ': the faulty part has a plain datasheet line');
      [man.system].concat(Object.values(man.parts || {}), Object.values(man.modules || {}), man.notes || []).forEach(t => sentences(t).forEach(s => {
        if (has(s, cp.n)) ok(!FAULT_WORDS.test(s), tag + ': the manual never pairs ' + cp.n + ' with a fault word: ' + s.slice(0, 60));
      }));
    }
  }
}
ok(n >= 20, 'every authored job was checked (' + n + ')');
console.log((fails ? fails + ' of ' : 'all ') + checks + ' scene checks ' + (fails ? 'FAILED' : 'passed'));
process.exit(fails ? 1 : 0);
