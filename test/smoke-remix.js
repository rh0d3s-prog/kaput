/* Remix a job (src/ext/svc-remix.js): the Make card, the start with nothing solved, picking a solved job in any shop,
   breaking a part another way (the original fault is refused, an unfair one too), names and switches, the complaint,
   the checker, a blind playtest played to a proof, drafts, panels that close three ways with nothing changed,
   damaged drafts and hostile text. Every written flat job opens for remixing. Build first: node build.js */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), SC = require('../src/signal-content.js');
fs.readdirSync(path.join(__dirname, '../src/sigpacks')).sort().forEach(f => require('../src/sigpacks/' + f));
const H = require('./harness.js');
const SAVE_KEY = 'kaput.v1';
const ext = 'window.__rx = function () { return app.rx; }; window.__app = function () { return app; };';
const flat = [];
SC.sets().forEach(s => s.jobs.forEach(j => { if (j.rig && !SC.isTreeJob(j)) flat.push({ set: s.id, id: j.id, job: j }); }));
const rec = { stars: 3, total: 3, par: 3, verdict: 'proven' };
function store(ids, extra) {
  const jobs = {};
  ids.forEach(id => { jobs[id] = rec; });
  return { [SAVE_KEY]: JSON.stringify({ x: Object.assign({ signal: { jobs, played: ids.length, solved: ids.length, proven: ids.length }, shell: { seen: 1 } }, extra || {}) }) };
}
const boot = o => H.boot(Object.assign({ ext, manAll: true }, o || {}));
const rx = U => U.sandbox.__rx();
const outside = U => U.handlers.click({ target: { closest: () => null } });
const escape = U => U.key('Escape', { preventDefault() { this.defaultPrevented = true; } });

/* ---------- nothing solved ---------- */
{
  const T = boot();
  T.expect(T.where('data-to="remix"').indexOf('make/') === 0, 'the Remix card sits in Make');
  T.expect(/data-to="remix"><span class="row-title">Remix a job<\/span>[\s\S]{0,200}Solve a job first/.test(T.index()), 'with nothing solved the card says so');
  T.hash('#remix');
  T.expect(/<h1>Remix a job<\/h1>/.test(T.html()) && /Solve a job first\./.test(T.html()) && !T.has('rx-job'), 'the screen asks for a solved job and offers none');
  T.sane('remix empty');
  T.click('rx-job', { set: 'garage', id: flat.find(f => f.set === 'garage').id });
  T.expect(!rx(T).rig, 'a job that is not solved cannot be opened by hand');
}

/* ---------- the whole way through, in several shops ---------- */
const SAMPLE = ['L01', 'hv-motor', 'gr-their', 'ck-soup', 'cl-thirst', 'bd-away', 'pl-sewer', 'hn-loop'].filter(id => flat.some(f => f.id === id));
const T = boot({ store: store(SAMPLE) });
T.expect(SAMPLE.length >= 6, 'the sample jobs exist (' + SAMPLE.length + ')');
T.hash('#remix');
T.expect((T.html().match(/<option value="/g) || []).length === new Set(SAMPLE.map(id => flat.find(f => f.id === id).set)).size, 'the select lists only sets with a solved job');
T.sane('remix start');
function open(U, id) {
  const f = flat.find(x => x.id === id);
  U.hash('#remix');
  if (U.has('rx-reset')) U.click('rx-reset');
  if (U.has('rx-leave-yes')) U.click('rx-leave-yes');   // a remix with unsaved changes asks first
  U.change('rx-set', { value: f.set });
  U.expect(new RegExp('data-act="rx-job" data-set="' + f.set + '" data-id="' + id + '"').test(U.html()), id + ': offered as a tile');
  U.click('rx-job', { set: f.set, id });
  return f;
}
// The first part with a fair fault that is not the original, and that fault.
function fairFault(U) {
  const st = rx(U);
  for (let i = 0; i < st.rig.parts.length; i++) {
    U.click('rx-sel', { s: 'p' + i });
    const m = /data-act="rx-fault" data-m="(\d+)" aria-pressed="false"><b>[^<]+<\/b><span>(?:too easy: )?par (\d+)<\/span>/.exec(U.html());
    if (m) return { i, m: Number(m[1]), par: Number(m[2]) };
    U.click('rx-unpick');
  }
  return null;
}
SAMPLE.forEach(id => {
  const f = open(T, id), st = rx(T);
  let h = T.html();
  T.expect(!!st.rig && /class="bm-board rx-board skin-[a-z]+"/.test(h) && /data-act="rx-sel"/.test(h) && !/data-act="sig-sel"/.test(h), id + ': its system is on the board, and parts answer to the remix');
  T.expect(/No fault yet\. Tap a part to break it\./.test(h) && /data-act="rx-play" disabled/.test(h) && /data-act="rx-code" disabled/.test(h), id + ': nothing to play before a fault is picked');
  T.expect(!st.rig.kills && !st.rig.inspect && !st.rig.questions && st.rig.fault === null, id + ': the comeback, inspection and questions of the original are left out');
  T.expect(st.rig.skin === (f.job.rig.skin || f.job.skin), id + ': it keeps its shop\'s skin');
  T.sane('remix ' + id);
  // The original fault is shown and refused.
  if (st.orig) {
    T.click('rx-sel', { s: 'p' + st.orig[0] });
    T.expect(new RegExp('data-act="rx-fault" data-m="' + st.orig[1] + '" aria-disabled="true"[^>]*><b>[^<]+</b><span>the job you solved</span>').test(T.html()), id + ': the fault of the job you solved is marked');
    T.click('rx-fault', { m: st.orig[1] });
    T.expect(rx(T).fault === null, id + ': and it cannot be picked');
    T.click('rx-fault', { m: 99 });
    T.expect(rx(T).fault === null, id + ': nor can a fault the part does not have');
    T.click('rx-unpick');
  }
  const ff = fairFault(T);
  T.expect(!!ff, id + ': some part has a fair new fault');
  if (!ff) return;
  T.click('rx-fault', { m: ff.m });
  h = T.html();
  T.expect(rx(T).fault[0] === ff.i && rx(T).fault[1] === ff.m && rx(T).sel === -1, id + ': choosing a fault sets it and closes the sheet');
  T.expect(new RegExp('<p class="bm-status" role="status"><b>Fault:</b> [^<]+ · par ' + ff.par + '</p>').test(h), id + ': the status line names it with its par');
  T.expect(/<dt>Fair<\/dt>/.test(h) && new RegExp('<dt>Par</dt><dd>' + ff.par + ' tests?</dd>').test(h), id + ': the checker agrees');
  // The engine in Node says the same of the same rig, from its share code.
  const sbx = T.sandbox, rig = JSON.parse(JSON.stringify(rx(T).rig));
  rig.fault = [ff.i, ff.m]; rig.title = 't';
  const round = S.sanitize2(S.decode2(S.encode2(rig)));
  round.skin = rig.skin;
  const v = S.validate(round, 200000);
  T.expect(v.ok && v.par === ff.par, id + ': the share code holds the same job, par ' + ff.par);
  T.click('rx-draft');
  T.expect(/<textarea id="rx-story"[^>]*>[^<]{10,}<\/textarea>/.test(T.html()), id + ': the complaint is drafted from what the customer would see');
  T.expect(rx(T).story.length <= 200, id + ': within the story limit');
  T.sane('remix broken ' + id);
  // Playtest it blind, to a proof at par.
  T.click('rx-play');
  h = T.html();
  T.expect(h.includes('class="bench sig-bench"') && /Your remix · playtest/.test(h), id + ': the playtest opens as a remix');
  const sel = () => (/class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()) || [])[1];
  const pick = s => { if (sel() !== s) T.click('sig-sel', { s }); };
  v.line.forEach(a => {
    if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); }
    else if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); }
    else if (a.k === 'ask') T.click('sig-ask', { q: a.q });
    else if (a.k === 'compare') T.click('sig-compare');
    else { pick('p' + a.p); T.click('sig-' + a.k); }
  });
  // Open the covers over the culprit, then fix it.
  const C = v.C, mc = C.modOf[ff.i];
  (mc >= 0 ? [mc].concat(C.mods[mc].anc).reverse() : []).forEach(m => { if (!((sbx.__app().sig.G.opn >> m) & 1)) { pick('m' + m); T.click('sig-open'); } });
  pick('p' + ff.i); T.click('sig-fix'); T.click('sig-mode', { mode: ff.m }); T.click('sig-fix-yes');
  T.expect(/Verdict: <b>[^<]+<\/b>/.test(T.html()) && sbx.__app().sig.G.solved, id + ': the par line and the fix solve it');
  T.sane('remix played ' + id);
  T.click('sig-leave');
  T.expect(sbx.__app().screen === 'remix' && rx(T).fault && rx(T).fault[0] === ff.i, id + ': Leave comes back to the remix as it was');
  T.expect(!Object.prototype.hasOwnProperty.call(T.saved().x.signal.jobs, 'undefined') && Object.keys(T.saved().x.signal.jobs).length === SAMPLE.length, id + ': a playtest adds no job result');
});

/* ---------- names, switches, panels ---------- */
{
  open(T, 'L01');
  const ff = fairFault(T);
  T.click('rx-fault', { m: ff.m });
  // Rename keeps a name; typing alone does not.
  T.click('rx-sel', { s: 'p3' });
  T.input('rx-label', 'Old flex');
  T.click('rx-unpick');
  T.expect(rx(T).rig.parts[3].n === 'Left cord', 'a name typed and not renamed is dropped');
  T.click('rx-sel', { s: 'p3' });
  T.expect(/id="rx-label" maxlength="16" value="Left cord"/.test(T.html()), 'the sheet opens on the part\'s real name');
  T.input('rx-label', '<img src=x onerror=1>');
  T.click('rx-rename');
  T.expect(rx(T).rig.parts[3].n === 'Left cord', 'a name holding = is refused (it would break the text form)');
  T.input('rx-label', '<img src x onerror 1>');
  T.click('rx-rename');
  T.expect(rx(T).rig.parts[3].n === '<img src x onerror 1>'.slice(0, 16) && !/<img src x/.test(T.html()), 'Rename keeps it, cut to 16 and escaped on the page');
  T.input('rx-label', 'right CORD');
  T.click('rx-rename');
  T.expect(rx(T).rig.parts[3].n !== 'right CORD', 'a name already on the board is refused, whatever its case');
  T.input('rx-label', '   ');
  T.click('rx-rename');
  T.expect(rx(T).rig.parts[3].n.length > 0, 'an empty name is refused');
  T.click('rx-unpick');
  T.sane('remix renamed');

  const still = () => ((/<div class="bm-benchcol">[\s\S]*?<\/svg><\/div>/.exec(T.html()) || [''])[0]).replace(/sighatch\d+/g, '').replace(/ sel"/g, '"').replace(/ aria-pressed="(true|false)"/g, '').replace(/<rect class="selbox"[^>]*>/g, '') +
    JSON.stringify([rx(T).rig, rx(T).fault, rx(T).title, rx(T).story]) + JSON.stringify(T.saved());
  const ways = [['x', name => T.click(name)], ['outside', () => outside(T)], ['Escape', () => escape(T)]];
  function closes(name, openIt, isOpen) {
    ways.forEach(([how, close]) => {
      openIt();
      T.expect(isOpen(), name + ': open before ' + how);
      T.expect(new RegExp('data-dismissible="' + name + '"').test(T.html()) && new RegExp('class="x-close" data-act="' + name + '" aria-label="Close"').test(T.html()), name + ': dismissible, with an x labelled Close');
      const keep = still();
      close(name); T.sane(name + ' closed by ' + how);
      T.expect(!isOpen() && !/data-dismissible/.test(T.html()), name + ': closed by ' + how);
      T.expect(still() === keep, name + ': closing by ' + how + ' commits nothing');
    });
  }
  ['job', 'check'].forEach(k => closes('rx-sheet-close', () => T.click('rx-sheet', { k }),
    () => new RegExp('class="bm-panel bm-p-' + k + ' open" id="rx-' + k + '" data-dismissible="rx-sheet-close" role="dialog"').test(T.html())));
  closes('rx-unpick', () => { T.click('rx-sel', { s: 'p1' }); T.input('rx-label', 'Typed'); }, () => /class="fit-sheet bm-block-sheet rx-part-sheet" data-dismissible="rx-unpick"/.test(T.html()));
  // Left open and walked away from by Back: closed, and not open again on the next visit. The remix stays.
  T.click('rx-sel', { s: 'p1' }); T.input('rx-label', 'Typed');
  T.hash('make'); T.hash('remix');
  T.expect(!/data-dismissible/.test(T.html()) && rx(T).sel === -1 && rx(T).lab === null && !!rx(T).rig, 'a part sheet left open by Back is closed on the next visit, the typed name with it');
  T.click('rx-sheet', { k: 'job' });
  T.hash('make'); T.hash('remix');
  T.expect(!/data-dismissible/.test(T.html()) && rx(T).sheet === '' && !!rx(T).rig, 'a drawer left open by Back is closed on the next visit');
  T.click('rx-sheet', { k: '<b>' });
  T.expect(!/data-dismissible/.test(T.html()), 'an unknown sheet opens nothing');
  T.click('rx-sel', { s: 'm0' }); T.click('rx-sel', { s: 'p999' }); T.click('rx-sel', { s: '__proto__' });
  T.expect(rx(T).sel === -1, 'a tap on anything that is not a part selects nothing');
  T.expect(/data-act="ply-share"[^>]*aria-disabled="true"/.test(T.html()), 'with no shared list, Share says why it cannot');

  // Hostile words in the title and the complaint.
  T.input('rx-title', '<script>alert(1)</script>' + 'x'.repeat(500));
  T.input('rx-story', '"><b onmouseover=1>' + 'y'.repeat(900));
  T.click('rx-sheet', { k: 'job' });
  T.expect(rx(T).title.length === 40 && rx(T).story.length === 200 && !/<script>alert/.test(T.html()) && !/<b onmouseover/.test(T.html()), 'title and complaint are cut to size and escaped');
  T.click('rx-sheet-close');
  T.sane('remix hostile');

  /* ---------- drafts ---------- */
  T.input('rx-title', 'Lamps, another way');
  T.click('rx-save');
  const d = T.saved().x.remix.drafts[0];
  T.expect(d.set === 'academy' && d.id === 'L01' && d.fault[0] === ff.i && d.names['3'] === rx(T).rig.parts[3].n && !d.rig, 'a draft keeps the job by reference, with the fault and the names changed');
  T.click('rx-reset');
  T.expect(!rx(T).rig && T.html().includes('>Lamps, another way</button>'), 'Another job goes back to the start, where the draft is offered');
  T.click('rx-open', { i: 0 });
  T.expect(rx(T).fault[0] === ff.i && rx(T).fault[1] === ff.m && rx(T).title === 'Lamps, another way' && rx(T).rig.parts[3].n === d.names['3'], 'opening the draft restores it');
  T.click('rx-save'); T.click('rx-save');
  T.expect(T.saved().x.remix.drafts.filter(x => x.title === 'Lamps, another way').length === 1, 'saving the same remix again replaces its draft');
  for (let i = 0; i < 9; i++) { T.input('rx-title', 'Take ' + i); T.click('rx-save'); }
  T.expect(T.saved().x.remix.drafts.length === 6, 'at most six drafts are kept');

  /* ---------- nothing typed is thrown away unasked ---------- */
  T.input('rx-story', 'My own words');
  T.click('rx-draft');
  T.expect(rx(T).story === 'My own words' && /Replace what you wrote\?/.test(T.html()) && /data-dismissible="rx-ask-close"/.test(T.html()), 'drafting over a typed complaint asks first');
  T.click('rx-ask-close');
  T.expect(rx(T).story === 'My own words' && !/data-dismissible/.test(T.html()), 'closing the question keeps the typed complaint');
  T.click('rx-draft'); T.click('rx-draft-yes');
  T.expect(rx(T).story !== 'My own words' && rx(T).story.length >= 10 && !/data-dismissible/.test(T.html()), 'Replace it drafts the complaint');
  T.click('rx-draft');
  T.expect(!/Replace what you wrote\?/.test(T.html()), 'a draft left untouched is drafted again without a question');
  const drafted = rx(T).story;
  T.click('rx-reset');
  T.expect(!!rx(T).rig && /Leave this remix\?/.test(T.html()), 'Another job asks before it drops unsaved changes');
  T.sane('remix leave asked');
  T.click('rx-ask-close');
  T.expect(!!rx(T).rig && rx(T).story === drafted && !/data-dismissible/.test(T.html()), 'closing the question leaves the remix as it was');
  T.click('rx-leave-yes');
  T.expect(!!rx(T).rig, 'the answer does nothing when the question is not open');
  T.click('rx-reset'); T.click('rx-leave-save');
  T.expect(!rx(T).rig && T.saved().x.remix.drafts[0].story === drafted, 'Save draft and go keeps it as a draft, then goes');
  T.click('rx-open', { i: 0 });
  T.click('rx-reset');
  T.expect(!rx(T).rig, 'a draft opened and not changed is left without a question');
}

/* ---------- a switch's starting position ---------- */
{
  const sw = flat.find(f => f.job.rig.parts.some(p => p.t === 'switch'));
  const U = boot({ store: store([sw.id]) });
  open(U, sw.id);
  const i = rx(U).rig.parts.findIndex(p => p.t === 'switch'), was = !!rx(U).rig.parts[i].on;
  U.click('rx-sel', { s: 'p' + i });
  U.expect(new RegExp('<b>Starts ' + (was ? 'on' : 'off') + '</b>').test(U.html()), 'a switch says where it starts');
  U.click('rx-switch');
  U.expect(!!rx(U).rig.parts[i].on === !was && new RegExp('<b>Starts ' + (was ? 'off' : 'on') + '</b>').test(U.html()), 'and it can be set the other way');
  U.sane('remix switch');
}

/* ---------- every written flat job opens ---------- */
{
  const U = boot({ store: store(flat.map(f => f.id)) });
  U.hash('#remix');
  let bad = [];
  flat.forEach(f => {
    U.click('rx-job', { set: f.set, id: f.id });
    const st = rx(U);
    if (!st.rig || st.id !== f.id || !/class="bm-board rx-board/.test(U.html()) || !/data-act="rx-sel"/.test(U.html())) bad.push(f.id);
    U.click('rx-reset');
  });
  U.expect(!bad.length, 'every flat written job opens for remixing (' + flat.length + '): ' + bad.join(', '));
  U.expect(/data-act="rx-page" data-d="1"/.test(U.html()) || !flat.some(f => flat.filter(g => g.set === f.set).length > 6), 'a set with more than six solved jobs pages');
  U.click('rx-page', { d: '1' });
  U.sane('remix all solved, page 2');
  // A deep system is not offered.
  const tree = [];
  SC.sets().forEach(s => s.jobs.forEach(j => { if (SC.isTreeJob(j)) tree.push({ set: s.id, id: j.id }); }));
  if (tree.length) { U.click('rx-job', tree[0]); U.expect(!rx(U).rig, 'a deep system cannot be remixed'); }
}

/* ---------- damaged drafts ---------- */
[{ drafts: 'x' }, { drafts: [null, 3, { set: 4 }, { set: 'academy', id: 'nope' }, { set: 'academy', id: 'L01', fault: 'x', names: 'y', on: [1] },
  { set: 'academy', id: 'L01', fault: [99, 99], names: { '3': '<script>x</script>', '__proto__': 'p', '999': 'z' }, on: { '0': 1 }, title: 7, story: {} }] }, 9, null].forEach((sh, i) => {
  const U = boot({ store: store(['L01'], { remix: sh }) });
  U.hash('#remix');
  U.expect(/<h1>Remix a job<\/h1>/.test(U.html()), 'damaged drafts ' + i + ': the screen opens');
  U.sane('damaged drafts ' + i);
  const n = (U.html().match(/data-act="rx-open"/g) || []).length;
  for (let k = 0; k < n; k++) {
    U.click('rx-open', { i: k });
    U.expect(!!rx(U).rig && rx(U).fault === null && !/<script>x/.test(U.html()), 'damaged drafts ' + i + ': draft ' + k + ' opens with no fault and its text escaped');
    U.sane('damaged draft ' + i + '/' + k);
    U.click('rx-reset');
  }
  U.click('rx-open', { i: 99 }); U.click('rx-open', { i: '__proto__' });
  U.expect(!rx(U).rig, 'damaged drafts ' + i + ': a draft that is not there opens nothing');
});

/* ---------- Edit as text: the remix opens in Write a scenario and is still a fair job there ---------- */
SAMPLE.concat(['lg-start']).filter(id => flat.some(f => f.id === id)).forEach(id => {
  const U = boot({ store: store([id]) });
  open(U, id);
  U.expect(/data-act="rx-text">Edit as text</.test(U.html()), id + ': Edit as text is offered');
  const ff = fairFault(U);
  if (!ff) return;
  U.click('rx-fault', { m: ff.m });
  const par = ff.par, name = rx(U).rig.parts[ff.i].n;
  U.click('rx-text');
  const app = U.sandbox.__app();
  if (id === 'gr-their') {
    U.expect(app.screen === 'remix' && /cannot be written as text yet/.test((U.els.toast && U.els.toast.textContent) || ''), id + ': the grammar bench has no text form yet, and says so');
    return;
  }
  U.expect(app.screen === 'write' && /^KAPUT SCENARIO\n/.test(app.ws.text) && app.ws.text.indexOf('fault: ' + name + ',') > 0, id + ': the remix is put in the text box of Write a scenario, with its fault');
  U.sane('remix as text ' + id);
  U.click('ws-check');
  U.expect(new RegExp('is a fair job\\.[\\s\\S]*<dt>Par</dt><dd>' + par + ' tests?</dd>').test(U.html()), id + ': and it checks as the same fair job (par ' + par + ')');
});
{
  const U = boot({ store: store(['lg-start']) });
  open(U, 'lg-start');
  U.click('rx-text');
  const app = U.sandbox.__app();
  U.expect(app.screen === 'write' && /\nshop: Logic and controls\n/.test(app.ws.text) && /\nfault: /.test(app.ws.text), 'with no fault picked the text carries the fault that was solved, and the job\'s own shop');
}

T.done('remix');
