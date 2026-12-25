/* The car skin, sounds, the bill card and nested modules on the service play screen (src/ext/signal*.js).
   Expectations are recomputed from the signal engine in Node. Build first. */
'use strict';
const S = require('../src/signal.js');
const SC = require('../src/signal-content.js');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src', 'sigpacks');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) require(path.join(dir, f));
const H = require('./harness.js'), boot = o => H.boot(Object.assign({ manAll: true }, o || {}));
// A reading in the part's own words (src/ext/signal-tools.js: a fuel pump reads fuel pressure, not voltage).
const WB = require('./harness.js').boot({ ext: 'window.__w = sigWords; window.__tl = sigTypeLineFor; window.__dw = sigDevWord; window.__kf = sigKindFor; window.__si = SIG_INFO;' }).sandbox, WORDS = WB.__w, TYPELINE = WB.__tl, LOOK = WB.__dw;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const money = n => '$' + n.toLocaleString('en-US');

// A test hook inside the UI closure: start any rig from a share code.
const T = boot({ ext: "ACT['t-start'] = function (el) { sigStart(KS.decode2(el.getAttribute('data-code')), { kind: 'random', level: 2 }); };" });
function sel(t) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(t.html()); return m ? m[1] : null; }
function pick(s) { if (sel(T) !== s) T.click('sig-sel', { s }); }
function doAct(a) {
  if (a.k === 'open') { pick('m' + a.m); T.click('sig-open'); return; }
  if (a.k === 'swap') { pick('m' + a.m); T.click('sig-swap'); T.click('sig-swap-yes'); return; }
  if (a.k === 'fix') { pick('p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'sense') { pick(a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick('p' + a.p); T.click('sig-' + a.k);
}
function stamp() { const m = /<div class="stamp [^"]*">([^<]*)<\/div>/.exec(T.html()); return m ? m[1] : ''; }
const garage = SC.sets().find(s => s.id === 'garage');

/* ---------- the car skin and the bill, on every garage job ---------- */
for (const jb of garage.jobs) {
  const v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  T.hash('#service');
  T.click('sig-job', { set: 'garage', id: jb.id });
  let h = T.html();
  T.expect(h.includes('skin-car'), jb.id + ': drawn in the car skin');
  T.expect(/<b>\$0<\/b><span>bill · 0 min<\/span>/.test(h), jb.id + ': the bill starts at $0');
  T.expect(/multimeter|Multimeter/.test(h) || !h.includes('data-act="sig-meter"'), jb.id + ': the meter is a multimeter in car words');
  // Listen: offered on a voiced load, free.
  const voiced = Object.keys(jb.voices || {});
  voiced.forEach(n => {
    const i = jb.rig.parts.findIndex(p => p.n === n);
    pick('p' + i);
    T.expect(T.has('sig-listen'), jb.id + ': Listen is offered on ' + n);
    T.click('sig-listen');
    T.expect(/<b>0<\/b><span>tests?<\/span>/.test(T.html()), jb.id + ': listening is free');
  });
  // Play the engine line, then fix.
  const line = v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]);
  line.forEach(doAct);
  h = T.html();
  T.expect(stamp() === 'Proven', jb.id + ': the line proves it, got ' + stamp());
  const b = S.billOf(jb.rig, line);
  T.expect(h.includes('<tr class="sum"><td>Total</td><td>' + money(b.total) + '</td></tr>'), jb.id + ': the bill card total is ' + money(b.total));
  T.expect(h.includes('Fair bill: the test budget plus this repair</td><td>' + money(v.parBill.fair.total) + '<') && h.includes('Test budget: the most you need to spend to be sure</td><td>' + money(v.parBill.diag.total) + '<'), jb.id + ': the fair bill is ' + money(v.parBill.fair.total));
  if (v.swapBill) T.expect(h.includes('Swapping ' + esc(jb.rig.modules[v.swapBill.m].name) + ' instead</td><td>' + money(v.swapBill.total) + '<'), jb.id + ': the swap bill is shown');
  else T.expect(!h.includes(' instead</td>'), jb.id + ': no swap line when no module holds the fault');
  T.expect(/class="sig-face"/.test(h) && /Delighted|Happy|Grumbling|Furious/.test(h), jb.id + ': the customer has a face');
  T.sane('garage ' + jb.id);
  T.click('sig-leave');
}

/* ---------- the scene, what you can see now, what each reading means, and why it looked that way ---------- */
for (const jb of garage.jobs) {
  const v = S.validate(jb.rig, 400000), C = v.C, P = jb.rig.parts, cul = S.culprit(C), W = S.skinWords(jb.rig.skin);
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: jb.id });
  let h = T.html();
  T.expect(h.includes('<p class="sig-scene">' + esc(jb.scene) + '</p>'), jb.id + ': the scene is on the ticket');
  const now = (/<section class="sig-now">[\s\S]*?<\/section>/.exec(h) || [''])[0];
  const rd = S.readings(S.newGame(C));
  rd.free.forEach(x => T.expect(now.includes('<b>' + esc(P[x.p].n) + '</b> <span class="chip">' + esc((P[x.p].t === 'meter' ? 'reads ' : '') + LOOK(jb.rig.skin, P[x.p], x.coarse))), jb.id + ': On the bench now says what ' + P[x.p].n + ' shows'));
  T.expect(!/should|healthy|expected|suspect|cleared/i.test(now.replace(/<[^>]*>/g, ' ')), jb.id + ': On the bench now never compares with a healthy system');
  // A load picked on the bench says what its reading tells you.
  const load = rd.free.find(x => P[x.p].t === 'load');
  pick('p' + load.p);
  T.expect(/<p class="sig-means"><b>What this tells you\.<\/b> [^<]{20,}<\/p>/.test(T.html()), jb.id + ': the tray says what the reading at ' + P[load.p].n + ' tells you');
  // After the job: why it looked that way.
  v.line.concat([{ k: 'fix', p: cul.p, mode: cul.mode }]).forEach(doAct);
  h = T.html();
  T.expect(h.includes('<h3>What else it affected</h3>') && h.includes(esc(P[cul.p].n) + '</b>'), jb.id + ': the result says what else the fault affected');
  T.expect(!h.includes('class="sig-now"'), jb.id + ': On the bench now is gone once the job is over');
  T.expect(/<section class="sig-move" aria-label="The move"><p class="eyebrow">The move this job teaches<\/p><h3>[^<]+<\/h3>/.test(h) && /You have proven \d+ jobs? with this move/.test(h), jb.id + ': the result names the move and counts it');
  T.sane('explain ' + jb.id);
  T.click('sig-leave');
}

/* ---------- About this part: a manual page for every part and module, and it never gives the answer away ---------- */
for (const jb of garage.jobs) {
  const v = S.validate(jb.rig, 400000), C = v.C, P = jb.rig.parts, man = jb.rig.manual || {};
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: jb.id });
  const first = P.findIndex(p => C.modOf[P.indexOf(p)] < 0);
  pick('p' + first);
  T.expect(T.has('sig-info') && !T.html().includes('class="sig-info"'), jb.id + ': the tray offers About this part, closed');
  T.click('sig-info');
  T.expect(/<b>0<\/b><span>tests?<\/span>/.test(T.html()), jb.id + ': reading about a part is free');
  const shapes = [];
  P.forEach((p, i) => {
    if (!new RegExp('data-s="p' + i + '"').test(T.html())) return;       // hidden inside a closed module
    pick('p' + i);
    const h = T.html(), box = (/<section class="sig-info"[\s\S]*?<\/section>/.exec(h) || [''])[0];
    T.expect(box.includes('About ' + esc(p.n)), jb.id + ': About ' + p.n + ' stays open as parts are picked');
    T.expect(box.includes('What it is'), jb.id + ': ' + p.n + ' says what it is in a car');
    if (man.parts && man.parts[i]) T.expect(box.includes(esc(man.parts[i])), jb.id + ': ' + p.n + ' carries its line from the job manual');
    T.expect(box.includes(esc(TYPELINE(jb.rig.skin, p.t, p))), jb.id + ': ' + p.n + ' says how it behaves');
    const healthy = C.healthy[C.cfg0 * C.n + i];
    T.expect(!box.includes('it carries') && !box.includes('In a healthy system') && box.includes('data-act="sig-manual" data-tab="tp">Open the test point table'),
      jb.id + ': ' + p.n + ' with Coach off: no healthy reading on the bench, only the way to the manual');
    T.change('sig-coach', { checked: true });
    const boxC = (/<section class="sig-info"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
    T.expect(boxC.includes('it carries ' + WORDS('scope', healthy, jb.rig.skin, p) + '.'), jb.id + ': ' + p.n + ' with Coach on: says what it should be doing');
    T.change('sig-coach', { checked: false });
    T.expect((box.match(/<li><b>/g) || []).length === S.modesFor(p.t, jb.rig).length, jb.id + ': ' + p.n + ' lists every way it can fail');
    T.expect(!/suspect|cleared|culprit|the broken one|is fine/i.test(box), jb.id + ': ' + p.n + ' info never says whether it is the broken part');
    // The layout is the page's headings in order and its list of faults. "In this system" is there only for a part the job's manual writes about.
    shapes.push((box.match(/<p class="sig-info-k">[^<]*<\/p>/g) || []).map(x => x.replace(/<[^>]*>/g, '')).filter(x => x !== 'In this system').concat(box.includes('<ul class="sig-fails">') ? ['list'] : []).join(' | '));
  });
  T.expect(shapes.length > 0 && new Set(shapes).size === 1 && shapes[0] === 'What it is | How it behaves | What it should be doing | How it can fail | list', jb.id + ': every part gets the same page layout (' + [...new Set(shapes)].join(' / ') + ')');
  (jb.rig.modules || []).forEach((m, k) => {
    if (!T.html().includes('data-s="m' + k + '"')) return;
    pick('m' + k);
    const box = (/<section class="sig-info"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
    T.expect(box.includes('About ' + esc(m.name)) && box.includes('Inside it') && box.includes('What it costs') && box.includes(money(S.billTables(C).swap[k].usd)), jb.id + ': About ' + m.name + ' describes the module and its price');
  });
  T.click('sig-info');
  T.expect(!T.html().includes('class="sig-info"'), jb.id + ': Close shuts the page');
  T.sane('about ' + jb.id);
  T.click('sig-leave');
}

/* ---------- the shop's swap on a decoy: charged, a wrong fix, the customer is not happy ---------- */
{
  const jb = garage.jobs.find(j => j.id === 'g-nocrank'), v = S.validate(jb.rig, 400000), m = jb.rig.modules.findIndex(x => x.id === 'starter');
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-nocrank' });
  pick('m' + m);
  T.expect(/data-act="sig-swap">Swap the module · counts as 4<span class="sig-price"> · \$200<\/span>/.test(T.html()), 'swap button: penalty and price');
  T.click('sig-swap'); T.click('sig-swap-yes');
  const B = S.billTables(v.C);
  T.expect(new RegExp('<b>\\' + money(B.swap[m].usd + Math.round(B.swap[m].min * B.rate / 60)) + '</b><span>bill').test(T.html()), 'a wrong swap is still charged');
  T.click('sig-leave');
}

/* ---------- the comeback: a new bulb works, the customer drives off, and is back a week later ---------- */
{
  const jb = garage.jobs.find(j => j.id === 'g-bulbs'), v = S.validate(jb.rig, 400000), cul = S.culprit(v.C);
  const lamp = jb.rig.parts.findIndex(p => p.n === 'Left lamp');
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  const played0 = T.saved().x.signal.played;
  doAct({ k: 'fix', p: lamp, mode: 0 });
  let h = T.html();
  T.expect(stamp() === 'Fixed, for now', 'a new bulb closes the job as fixed, for now, got ' + stamp());
  T.expect(!h.includes('sig-culprit') && !h.includes('Regulator was running high') && !/Regulator (was|had)/.test(h), 'a pending comeback reveals nothing');
  T.expect(h.includes('class="sig-bill"') && !/<td>Fair bill: |<span>fair bill<\/span>|<td>Swapping /.test(h), 'nor does its bill: no fair bill (it prices the true repair) and no swap row (it names the module with the fault)');
  T.expect(T.has('sig-comeback') && h.includes('Happy, for now'), 'the customer drives off happy, and the week can pass');
  T.expect(h.split('fit-sheet-back')[0].includes('sig-billline') && !h.split('fit-sheet-back')[0].includes('class="sig-bill"') && /<div class="fit-sheet-back" hidden>/.test(h) && T.has('sig-details'), 'the card keeps one bill line; the bill card waits in a closed sheet');
  T.expect(T.saved().x.signal.played === played0, 'nothing is recorded while the comeback is pending');
  T.sane('comeback pending');
  T.click('sig-comeback');
  h = T.html();
  T.expect(!T.has('sig-comeback') && /The customer is back: the new <b>Left lamp<\/b> died/.test(h), 'the phone rings and the job is open again');
  T.expect(T.has('sig-hint') && /<h2>Pick a (part|word group)/.test(h), 'back on the bench');
  v.line.forEach(doAct);
  doAct({ k: 'fix', p: cul.p, mode: cul.mode });
  h = T.html();
  T.expect(stamp() === 'Proven' && !/★★★<\/p>/.test(h), 'the real fix is proven, but a comeback never earns three stars');
  T.expect(h.includes('<b>The comeback.</b>') && h.includes('Furious'), 'the result explains the comeback, and the customer is not pleased');
  const log = T.saved().log, last = log[log.length - 1];
  T.expect(T.saved().x.signal.played === played0 + 1 && last.k === 'service' && last.id === 'g-bulbs' && last.p === 1 && last.st < 3, 'the job is recorded once, after the return visit, under three stars');
  T.sane('comeback done');
  T.click('sig-leave');
  // Leaving while the comeback is pending records it as it stands.
  T.hash('#service'); T.click('sig-job', { set: 'garage', id: 'g-bulbs' });
  doAct({ k: 'fix', p: lamp, mode: 0 });
  const played = T.saved().x.signal.played;
  T.click('sig-leave');
  T.expect(T.saved().x.signal.played === played + 1, 'leaving with a comeback pending still counts the job as played');
}

/* ---------- nested modules: boxes inside boxes, opened from the outside in ---------- */
{
  let rig = null, inner = -1, outer = -1;
  for (let seed = 1; seed < 3000 && !rig; seed++) {
    const r = S.generate2(seed, 3, { nest: true }), v = S.validate(r, 200000);
    if (!v.ok) continue;
    const C = v.C;
    const k = C.mods.findIndex(md => md.depth === 2 && S.bits(md.mask).some(i => !['switch', 'load', 'meter'].includes(r.parts[i].t)));
    if (k >= 0) { rig = r; inner = k; outer = C.mods[k].parent; }
  }
  T.expect(!!rig, 'found a generated rig with a module inside a module');
  if (rig) {
    const C = S.validate(rig, 200000).C, M = rig.modules;
    T.click('t-start', { code: S.encode2(rig) });
    let h = T.html();
    T.expect(h.includes('aria-label="' + esc(M[outer].name) + ', closed module'), 'the outer module shows as a closed block');
    T.expect(!h.includes('data-s="m' + inner + '"'), 'the inner module is hidden while its parent is closed');
    // A part inside the inner module points to the outer cover first.
    const deep = S.bits(C.mods[inner].mask).find(i => !['switch', 'load', 'meter'].includes(rig.parts[i].t));
    pick('m' + outer);
    T.expect(T.has('sig-open') && T.has('sig-swap'), 'the outer module can be opened and swapped');
    T.click('sig-open');
    h = T.html();
    T.expect(h.includes('aria-label="' + esc(M[inner].name) + ', closed module'), 'opening the outer cover shows the inner module, closed');
    T.expect(h.includes('sig-mod open d1'), 'the outer outline is drawn, open');
    pick('m' + inner);
    T.expect(new RegExp('data-act="sig-swap">Swap the module · counts as ' + S.swapCost(C, inner) + '<').test(T.html()) && S.swapCost(C, inner) === 3, 'the inner module swaps for 3');
    T.expect(T.html().includes('In ' + esc(M[outer].name)), 'the tray says which module it sits in');
    T.click('sig-open');
    h = T.html();
    T.expect(h.includes('sig-mod open d2'), 'the inner outline is drawn inside, at depth 2');
    T.expect(h.includes('data-s="p' + deep + '"'), 'its parts are drawn once both covers are off');
    T.sane('nested');
    T.click('sig-leave');
  }
  // Before any cover is open, a part's Open button names the outermost closed module.
  if (rig) {
    const C = S.validate(rig, 200000).C, M = rig.modules;
    const port = S.bits(C.mods[inner].ports).find(i => !['switch', 'load', 'meter'].includes(rig.parts[i].t) && ((C.mods[outer].ports >> i) & 1));
    if (port !== undefined) {
      T.click('t-start', { code: S.encode2(rig) });
      pick('p' + port);
      T.expect(T.html().includes('data-act="sig-open">Open ' + esc(M[outer].name) + ' · 1 test<'), 'a port deep inside offers to open the outer module first');
      T.click('sig-leave');
    }
  }
}

/* ---------- extended faults: the fault choice offers the new modes when the rig is extended ---------- */
{
  const p = (t, x, y, n, i) => ({ t, x, y, n, i: i || [] });
  const rig = { title: 'Extended', story: 'The gauge reads high.', skin: 'electric', cols: 4, rows: 2,
    parts: [p('supply', 0, 0, 'Supply'), p('wire', 1, 0, 'Lead', [0]), p('sensor', 2, 0, 'Sender', [1]), p('meter', 3, 0, 'Gauge', [2]), p('load', 2, 1, 'Lamp', [1])],
    modules: [], fault: [1, S.MODES.indexOf('high')] };
  const v = S.validate(rig, 200000);
  T.expect(v.ok, 'the extended test rig validates (' + v.errors.join(' ') + ')');
  if (v.ok) {
    T.click('t-start', { code: S.encode2(rig) });
    pick('p1'); T.click('sig-fix');
    const modes = S.modesFor('wire', rig), shown = (T.html().match(/data-act="sig-mode" data-mode="(\d+)"/g) || []).map(s => Number(/(\d+)"$/.exec(s)[1]));
    T.expect(JSON.stringify(shown) === JSON.stringify(modes) && shown.indexOf(S.MODES.indexOf('high')) >= 0, 'the fault choice offers every mode the rig allows, high included: ' + shown.join(','));
    T.click('sig-leave');
  }
}

/* ---------- a part that carries something else than the skin speaks of (fuel on a car, air on a furnace) ----------
   Its About page leaves out the skin's "What it is" (a fuel tank is no battery, a filter no conductor), and an output
   that reads in its own words, or is fed by such a part, is explained with no volts or water in it
   (sigInfoOther and sigMeansOther in src/ext/signal-info.js). The parts are found by their kind's own level words. */
{
  const KIND = WB.__kf, INFO = WB.__si, ONE = ['car', 'aircraft', 'phone', 'plumbing', 'hvac'], MEANS_ONE = ['car', 'aircraft', 'phone', 'plumbing'];
  const isOut = p => p.t === 'load' || p.t === 'meter';
  const other = (sk, p) => !isOut(p) && !!KIND(sk, p, 'levels') && (sk === 'hvac' || !!KIND(sk, p, 'types', p.t));
  const plain = (sk, p, P) => MEANS_ONE.indexOf(sk) >= 0 && isOut(p) && (!!KIND(sk, p, 'levels') || (p.i || []).some(k => !!P[k] && !!KIND(sk, P[k], 'levels')));
  const MEDIUM = /voltage|electrical|water|flow|pressure/i;
  const seen = new Set();
  let abouts = 0, means = 0, benchRows = 0;
  for (const s of SC.sets()) {
    if (s.id === 'academy') continue;
    for (const jb of s.jobs) {
      if (SC.isTreeJob(jb) || !jb.rig || ONE.indexOf(jb.rig.skin) < 0) continue;
      const sk = jb.rig.skin, P = jb.rig.parts, key = (k, i) => k + '|' + sk + '|' + P[i].t + '|' + P[i].n;
      const A = P.map((p, i) => i).filter(i => other(sk, P[i]) && !seen.has(key('a', i)));
      const O = P.map((p, i) => i).filter(i => plain(sk, P[i], P) && !seen.has(key('o', i)));
      if (!A.length && !O.length) continue;
      T.hash('#jobs-' + s.id); T.click('sig-job', { set: s.id, id: jb.id });
      const now = (/<section class="sig-now">[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
      O.forEach(i => {
        const at = now.indexOf('<li><b>' + esc(P[i].n) + '</b> <span class="chip">');
        if (at >= 0) {
          const row = now.slice(at, now.indexOf('</li>', at)), said = (row.split('<span class="muted">')[1] || '').replace(/<[^>]*>/g, '');
          T.expect(said.length > 10 && !MEDIUM.test(said), jb.id + ': On the bench now explains ' + P[i].n + ' with no volts or water: ' + said);
          benchRows++;
        }
        if (!T.html().includes('data-s="p' + i + '"')) return;             // hidden inside a closed module
        pick('p' + i);
        const m = /<p class="sig-means"><b>What this tells you\.<\/b> ([^<]*)<\/p>/.exec(T.html());
        if (!m) return;
        T.expect(m[1].length > 10 && !MEDIUM.test(m[1]), jb.id + ': the tray explains ' + P[i].n + ' with no volts or water: ' + m[1]);
        seen.add(key('o', i)); means++;
      });
      A.forEach(i => {
        if (!T.html().includes('data-s="p' + i + '"')) return;
        pick('p' + i);
        if (!T.html().includes('class="sig-info"')) T.click('sig-info');
        const box = (/<section class="sig-info"[\s\S]*?<\/section>/.exec(T.html()) || [''])[0];
        T.expect(box.includes('About ' + esc(P[i].n)) && box.includes('How it behaves') && box.includes('How it can fail'), jb.id + ': About ' + P[i].n + ' is a whole page');
        T.expect(!box.includes('<p class="sig-info-k">What it is</p>'), jb.id + ': About ' + P[i].n + ' leaves out what the skin says this type is');
        [(INFO[sk] || {})[P[i].t], INFO.electric[P[i].t]].filter(Boolean).forEach(txt => T.expect(!box.includes(esc(txt)), jb.id + ': About ' + P[i].n + ' does not call it: ' + txt.slice(0, 40)));
        seen.add(key('a', i)); abouts++;
      });
      T.sane('other medium ' + jb.id);
      T.click('sig-leave');
    }
  }
  T.expect(abouts > 0 && means > 0, 'parts that carry something else were found and checked (' + abouts + ' About pages, ' + means + ' readings in the tray, ' + benchRows + ' rows on the bench)');
  console.log('  other medium: ' + abouts + ' About pages, ' + means + ' tray readings, ' + benchRows + ' bench rows');
}

T.done('carskin');
