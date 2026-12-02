/* The block maker (src/ext/blockmaker.js): templates assemble, blocks can be added, wired and removed, a fault can be
   picked or rolled, a complaint drafted, the checker reports par, and the job plays. Build first. */
'use strict';
const S = require('../src/signal.js');
const K = require('../src/blocks.js');
const { boot } = require('./harness.js');
const T = boot();
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

T.hash('#service');
T.expect(T.index().includes('data-to="blockmaker"'), 'a section card links to the maker');
T.hash('#blockmaker');
let h = T.html();
T.expect(/<h1>Make a job<\/h1>/.test(h) && (h.match(/data-act="bm-template"/g) || []).length === 4, 'the maker opens on four templates');
T.sane('maker start');

for (const id of ['nostart', 'lights', 'cooling', 'charging']) {
  T.hash('#blockmaker');
  if (T.has('bm-reset')) T.click('bm-reset');
  T.click('bm-template', { id });
  h = T.html();
  T.expect(h.includes('>2. Shape it</h2>') && h.includes('class="board sig-board"'), id + ': the template assembles and shows its board');
  T.expect(!h.includes('needs a wire'), id + ': every input is wired');
  const faults = (((/<select id="bm-fault-sel">([\s\S]*?)<\/select>/.exec(h) || ['', ''])[1]).match(/<option value="[^"]+/g) || []).length;
  T.expect(faults >= 3, id + ': offers its realistic faults (' + faults + ')');
  T.click('bm-break');
  h = T.html();
  T.expect(/<option value="[^"]+" selected>/.test(h), id + ': Surprise me picks a fault');
  T.expect(/<dt>Par<\/dt><dd>\d+ tests?<\/dd>/.test(h) && /<dt>Par bill<\/dt>/.test(h), id + ': the checker reports par and the par bill');
  T.click('bm-draft');
  T.expect(/<textarea id="bm-story"[^>]*>[^<]{10,}<\/textarea>/.test(T.html()), id + ': the complaint is drafted from what the customer would see');
  T.sane('maker ' + id);
  T.click('bm-play');
  T.expect(/<h1>[^<]+<\/h1>/.test(T.html()) && T.html().includes('class="bench sig-bench"'), id + ': the job plays');
  T.click('sig-leave');
}

/* ---------- shaping: add a block, wire it, remove it ---------- */
T.hash('#blockmaker');
if (T.has('bm-reset')) T.click('bm-reset');
T.click('bm-template', { id: 'lights' });
T.change('bm-add-sel', { value: 'gauge' });
h = T.html();
T.expect(h.includes('needs a wire') && /data-act="bm-wire"/.test(h), 'a new block asks for a wire and offers what can feed it');
const m = /data-act="bm-wire" data-from="([^"]+)" data-to="([^"]+)"/.exec(h);
T.click('bm-wire', { from: m[1], to: m[2] });
T.expect(!T.html().includes('needs a wire') && T.html().includes('data-act="bm-unwire"'), 'wiring it clears the warning; it can be unplugged');
T.click('bm-unwire', { to: m[2] });
T.expect(T.html().includes('needs a wire'), 'unplugging it brings the warning back');
const id = /data-act="bm-remove" data-id="([^"]+)"/.exec(T.html())[1];
T.click('bm-remove', { id });
T.expect(!T.html().includes('needs a wire'), 'removing the block leaves the system whole');
// A block's name is kept by Rename, not by typing.
T.click('bm-pick', { id: 'left' });
T.input('bm-label', 'Fog');
T.click('bm-rename', { id: 'left' });
T.expect(/data-act="bm-pick" data-id="left"[^>]*>Fog /.test(T.html()), 'Rename keeps the name typed for a block');
T.click('bm-unpick');
// A switch's starting position can be set.
T.click('bm-pick', { id: 'sw' });
const before = /starts (on|off) <button class="btn small" data-act="bm-switch"/.exec(T.html());
T.expect(before, 'a block with a switch says where it starts');
T.click('bm-switch', { id: 'sw', key: /data-act="bm-switch" data-id="sw" data-key="([^"]+)"/.exec(T.html())[1] });
const after = /starts (on|off) <button class="btn small" data-act="bm-switch"/.exec(T.html());
T.expect(before && after && before[1] !== after[1], 'and it can be flipped: ' + (before && before[1]) + ' to ' + (after && after[1]));
T.sane('maker shaped');

/* ---------- one screen: the board with three panels, a block's settings in a sheet ---------- */
{
  T.click('bm-reset');
  T.click('bm-template', { id: 'lights' });
  T.click('bm-break');
  T.click('bm-draft');
  h = T.html();
  T.expect(/<div class="bm-main"><div class="bm-side bm-side-l"><section class="bm-panel bm-p-blocks" id="bm-blocks">/.test(h) && /<div class="bm-benchcol"><div class="bm-board skin-[a-z]+"><svg class="board sig-board"/.test(h) &&
    /<div class="bm-side bm-side-r"><section class="bm-panel bm-p-job" id="bm-job">[\s\S]*<section class="bm-panel bm-p-check" id="bm-check">/.test(h), 'blocks left, the board in the middle, fault and checker right');
  T.expect(['blocks', 'job', 'check'].every(k => new RegExp('data-act="bm-sheet" data-k="' + k + '" aria-haspopup="dialog" aria-expanded="false" aria-controls="bm-' + k + '"').test(h)), 'three open buttons for phones, all shut');
  T.expect(!/data-dismissible/.test(h) && !/class="bm-back"/.test(h) && !/sig-scroll/.test(h), 'nothing open over the board, and the board does not scroll sideways');
  T.expect(/<p class="bm-status" role="status"><b>Fault:<\/b> [^<]+ · par \d+<\/p>/.test(h) && /class="actions bm-actions"><button class="btn tool" data-act="bm-play">/.test(h), 'a status line with the fault and par, then the actions, under the board');
  T.expect(/data-act="bm-reset">Start again</.test(/<section class="bm-panel bm-p-blocks"[\s\S]*?<\/section>/.exec(h)[0]), 'Start again sits with the blocks');

  const outside = () => T.handlers.click({ target: { closest: () => null } });
  const escape = () => T.key('Escape', { preventDefault() { this.defaultPrevented = true; } });
  // Everything a close could change: the board (its pattern ids renumber on each draw), the fields, the fault, the save.
  const still = () => ((/<div class="bm-benchcol">[\s\S]*?<\/svg><\/div>/.exec(T.html()) || [''])[0]).replace(/sighatch\d+/g, '') +
    (/<select id="bm-fault-sel">[\s\S]*?<\/select>/.exec(T.html()) || [''])[0] + (/id="bm-title"[^>]*>/.exec(T.html()) || [''])[0] +
    (/<textarea id="bm-story"[^>]*>[^<]*/.exec(T.html()) || [''])[0] + ((/<ul class="bm-blocks">[\s\S]*?<\/ul>/.exec(T.html()) || [''])[0]).replace(/ sel"/g, '"') + JSON.stringify(T.saved());
  const ways = [['x', name => T.click(name)], ['outside', outside], ['Escape', escape]];
  function closes(name, open, isOpen) {
    ways.forEach(([how, close]) => {
      open();
      T.expect(isOpen(), name + ': open before ' + how);
      T.expect(new RegExp('data-dismissible="' + name + '"').test(T.html()) && new RegExp('<button type="button" class="x-close" data-act="' + name + '" aria-label="Close">').test(T.html()), name + ': marked dismissible, with an x labelled Close');
      const keep = still();
      close(name); T.sane(name + ' closed by ' + how);
      T.expect(!isOpen() && !new RegExp('data-dismissible="' + name + '"').test(T.html()), name + ': closed by ' + how);
      T.expect(still() === keep, name + ': closing by ' + how + ' commits nothing');
    });
  }
  ['blocks', 'job', 'check'].forEach(k => closes('bm-sheet-close', () => T.click('bm-sheet', { k }),
    () => new RegExp('class="bm-panel bm-p-' + k + ' open" id="bm-' + k + '" data-dismissible="bm-sheet-close" role="dialog"').test(T.html()) && /<div class="bm-back"><\/div>/.test(T.html()) &&
      new RegExp('data-k="' + k + '" aria-haspopup="dialog" aria-expanded="true"').test(T.html())));
  T.click('bm-sheet', { k: 'job' }); T.click('bm-sheet', { k: 'job' });
  T.expect(!/data-dismissible/.test(T.html()), 'a second press of an open button shuts its sheet');
  T.click('bm-sheet', { k: '<b>' }); T.expect(!/data-dismissible/.test(T.html()), 'an unknown sheet opens nothing');

  // A block's settings: a sheet with an x. A name typed but not kept by Rename is dropped on every close.
  const blockOpen = () => /<section class="fit-sheet bm-block-sheet" data-dismissible="bm-unpick" role="dialog"/.test(T.html());
  closes('bm-unpick', () => { T.click('bm-pick', { id: 'left' }); T.input('bm-label', 'Typed'); }, blockOpen);
  T.click('bm-pick', { id: 'left' });
  T.expect(/id="bm-label" maxlength="10" value="Left"/.test(T.html()) && !/Typed/.test(T.html()), 'a typed name that was never renamed is gone when the sheet opens again');
  T.click('bm-unpick');

  // Over the blocks sheet (the phone way in), the block's sheet closes first.
  T.click('bm-sheet', { k: 'blocks' }); T.click('bm-pick', { id: 'left' });
  T.expect(blockOpen() && /class="bm-panel bm-p-blocks open"/.test(T.html()), 'a block opens over the blocks sheet');
  escape(); T.expect(!blockOpen() && /class="bm-panel bm-p-blocks open"/.test(T.html()), 'Escape closes the block sheet first');
  escape(); T.expect(!/data-dismissible/.test(T.html()), 'then the blocks sheet');
  T.click('bm-sheet', { k: 'blocks' }); T.click('bm-pick', { id: 'left' });
  T.click('bm-unpick'); T.expect(!blockOpen() && /class="bm-panel bm-p-blocks open"/.test(T.html()), 'the x of the block sheet leaves the blocks sheet open');
  T.click('bm-pick', { id: 'left' }); outside();
  T.expect(!/data-dismissible/.test(T.html()), 'a click outside closes both');
  outside(); escape(); T.expect(!/data-dismissible/.test(T.html()) && T.html().includes('bm-benchcol'), 'with nothing open, a click outside and Escape do nothing');
  // Adding a block opens its sheet, still inside the blocks sheet.
  T.click('bm-sheet', { k: 'blocks' }); T.change('bm-add-sel', { value: 'lamp' });
  T.expect(blockOpen() && /class="bm-panel bm-p-blocks open"/.test(T.html()) && /needs a wire/.test(T.html()), 'a new block opens its own sheet over the list');
  T.click('bm-remove', { id: /data-act="bm-remove" data-id="([^"]+)"/.exec(T.html())[1] });
  T.click('bm-sheet-close');
  T.sane('maker one screen');
}

/* ---------- drafts ---------- */
T.input('bm-title', 'My headlight job');
T.click('bm-save');
T.click('bm-reset');
T.expect(T.html().includes('>My headlight job</button>'), 'a saved draft is offered on the start screen');
T.click('bm-open', { i: 0 });
T.expect(T.html().includes('value="My headlight job"'), 'opening a draft restores it');

/* ---------- damaged drafts ---------- */
const SAVE_KEY = 'kaput.v1';
[{ drafts: 'x' }, { drafts: [null, { spec: 3 }, { spec: { blocks: 'no' } }] }, 9].forEach((sh, i) => {
  const U = boot({ store: { [SAVE_KEY]: JSON.stringify({ x: { bmaker: sh } }) } });
  U.hash('#blockmaker');
  U.expect(/<h1>Make a job<\/h1>/.test(U.html()), 'damaged drafts ' + i + ': the maker opens');
  U.sane('damaged drafts ' + i);
});

T.done('blockmaker');
