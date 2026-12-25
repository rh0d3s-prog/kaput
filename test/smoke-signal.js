/* Service jobs (src/ext/signal*.js): the list, the play screen, the manual, the daily, saved data and keys.
   Every expectation is recomputed here from the signal engine in Node, independently of the UI code.
   Build first. node test/smoke-signal.js --write-fixture adds missing days to test/fixtures/service-daily.json
   (it never changes a day already in it). */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js'), { hashStr } = require('../src/blocks.js');
const H = require('./harness.js'), boot = o => H.boot(Object.assign({ manAll: true }, o || {}));
const TOOLBOOT = boot({ ext: 'window.__tf = sigToolFor; window.__mw = sigModeWords; window.__tw = sigTypeWords; window.__iw = sigInputFaultWords; window.__gd = genDress;' }), TOOLFOR = TOOLBOOT.sandbox.__tf, MODEWORDS = TOOLBOOT.sandbox.__mw, TYPEWORDS = TOOLBOOT.sandbox.__tw;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
// The page gives a generated board real part names (src/ext/gen-dress.js): same board, fault and par, other words.
const dressed = rig => TOOLBOOT.sandbox.__gd(rig);
const FIX = path.join(__dirname, 'fixtures', 'service-daily.json');
const DAY_LEVEL = [2, 0, 0, 1, 1, 2, 2];

// A random job's seed is Date.now() ^ (Math.random() * ...). Pin both (the harness shares them with the bundle).
let clock = 5000;
Date.now = () => clock;
Math.random = () => 0;

function keyOf(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function dailyRig(key) {
  const [y, m, d] = key.split('-').map(Number);
  const level = DAY_LEVEL[new Date(y, m - 1, d).getDay()];
  return { level, rig: S.generate2(hashStr('kaput-service-' + key), level) };
}

/* ---------- the fixture ---------- */
// Fixed dates keep their whole code, so a test can play exactly that rig; every other day keeps a hash of its code.
const FIXED = ['2026-11-29', '2026-11-30', '2026-12-02', '2026-12-04', '2026-12-06', '2027-03-14', '2027-07-01'];
if (process.argv[2] === '--write-fixture') {
  const fx = fs.existsSync(FIX) ? JSON.parse(fs.readFileSync(FIX, 'utf8')) : { note: '', days: {} };
  fx.note = 'Service daily rigs by date: level and hashStr of the encode2 code (the whole code on a few fixed dates). Days are only ever added, never changed.';
  let added = 0;
  for (let d = new Date(2026, 10, 29); d <= new Date(2027, 11, 31); d.setDate(d.getDate() + 1)) {
    const k = keyOf(d);
    if (fx.days[k]) continue;
    const r = dailyRig(k), code = S.encode2(r.rig);
    fx.days[k] = FIXED.includes(k) ? { level: r.level, hash: hashStr(code), code } : { level: r.level, hash: hashStr(code) };
    added++;
  }
  fs.writeFileSync(FIX, JSON.stringify(fx, null, 1) + '\n');
  console.log('added', added, 'days');
  process.exit(0);
}

/* ---------- helpers ---------- */
function sel(T) { const m = /class="bench sig-bench" data-sel="([^"]*)"/.exec(T.html()); return m ? m[1] : null; }
function pick(T, s) { if (sel(T) !== s) T.click('sig-sel', { s }); }
function doAct(T, a) {
  if (a.k === 'open') { pick(T, 'm' + a.m); T.click('sig-open'); return; }
  if (a.k === 'swap') { pick(T, 'm' + a.m); T.click('sig-swap'); T.click('sig-swap-yes'); return; }
  if (a.k === 'fix') { pick(T, 'p' + a.p); T.click('sig-fix'); T.click('sig-mode', { mode: a.mode }); T.click('sig-fix-yes'); return; }
  if (a.k === 'hint') { T.click('sig-hint'); return; }
  if (a.k === 'signoff') { T.click('sig-signoff'); T.click('sig-signoff-yes'); return; }
  if (a.k === 'sense') { pick(T, a.m !== undefined ? 'm' + a.m : 'p' + a.p); T.click('sig-sense', { sense: a.s }); return; }
  pick(T, 'p' + a.p);
  T.click('sig-' + a.k);
}
function stamp(T) { const m = /<div class="stamp [^"]*">([^<]*)<\/div>/.exec(T.html()); return m ? m[1] : ''; }
function job(rig) { const v = S.validate(rig, 200000); return { rig, v, C: v.C, cul: S.culprit(v.C), G: S.newGame(v.C) }; }
// The chips the board should carry for the game G, by aria-label.
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function chipLabels(rig, G) {
  const r = S.readings(G), out = [];
  r.meter.forEach(x => out.push(cap(TOOLFOR(rig.skin, 'meter', rig.parts[x.p])) + ' on ' + rig.parts[x.p].n + ': ' + S.sayLevel(rig.skin, x.level)));
  r.scope.forEach(x => out.push(cap(TOOLFOR(rig.skin, 'scope', rig.parts[x.p])) + ' on ' + rig.parts[x.p].n + ': ' + S.sayCode(rig.skin, x.code)));
  return out;
}
function count(h, re) { return (h.match(re) || []).length; }
// Generated rigs with a property, scanning seeds.
function findRig(level, test, from) {
  for (let seed = from || 1; seed < 4000; seed++) {
    const rig = dressed(S.generate2(seed, level)), j = job(rig);
    if (j.v.ok && test(j)) return Object.assign(j, { seed });
  }
  throw new Error('no rig found');
}
function startRandom(T, seed, level) { clock = seed; T.hash('#service'); T.click('sig-random', { level }); }

const T = boot();

/* ---------- home row and the list ---------- */
T.expect(!/data-to="service"/.test(T.index()), 'no card leads to All service jobs: Work and All shops cover it');
T.sane('home');
T.hash('#service');
T.expect(/<h1>Service jobs<\/h1>/.test(T.html()), '#service opens');
T.expect(count(T.html(), /data-act="sig-random" data-level="[012]"/g) === 3, 'three random levels');
T.expect(T.has('sig-daily'), 'a daily button');
T.expect(T.html().includes('data-to="service-guide"'), 'a link to the troubleshooting guide');
T.sane('service');
T.hash('#service-guide');
T.expect(/How to troubleshoot/.test(T.html()) && /half/.test(T.html()) && /drags its neighbors down/i.test(T.html()) && /Swap the module/.test(T.html()), 'the guide covers meter, scope, half-splitting, covers, swaps, shorts');
T.sane('service-guide');
T.hash('#manual');
T.expect(/Open a job first/.test(T.html()), '#manual with no job says so');
T.sane('manual, no job');
T.hash('#sigplay');
T.expect(!/<h1>Service jobs<\/h1>/.test(T.html()) && /aria-current="page"[^>]*>[\s\S]{0,400}?Play/.test(T.html()), '#sigplay with no job (a reload) opens Play, not the old list');
T.hash('#rules');
T.expect(/<h1>How it works<\/h1>/.test(T.html()) && /Levels and patterns/.test(T.html()) && /Naming the fault/.test(T.html()) && /Par and the bill/.test(T.html()), 'How it works is about service jobs');

/* ---------- a generated job played to PROVEN along the par line ---------- */
for (const [seed, level] of [[11, 0], [23, 1], [57, 2], [91, 2]]) {
  const j = job(dressed(S.generate2(seed, level)));
  startRandom(T, seed, level);
  T.expect(T.html().includes('<h1>' + esc(j.rig.title) + '</h1>'), 'seed ' + seed + ': the job on screen is the generated one');
  T.expect(!/should be|should read|should show|healthy|expected/i.test(T.html()), 'seed ' + seed + ': nothing says what a reading should be');
  T.sane('sigplay seed ' + seed);
  for (const a of j.v.line) {
    doAct(T, a);
    S.act(j.G, a);
    const labels = chipLabels(j.rig, j.G), h = T.html();
    T.expect(labels.every(l => h.includes('aria-label="' + esc(l) + '"')), 'seed ' + seed + ': every reading has its chip, after ' + a.k);
    T.expect(count(h, /class="sig-chip chip-read/g) === labels.length, 'seed ' + seed + ': no extra chips after ' + a.k);
  }
  T.expect(new RegExp('<b>' + j.G.tests + '</b><span>tests?</span>').test(T.html()), 'seed ' + seed + ': the hud counts the tests');
  doAct(T, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
  T.expect(stamp(T) === 'Proven', 'seed ' + seed + ': stamped PROVEN, got ' + stamp(T));
  T.expect(T.html().includes('The shortest sure way to solve this job'), 'seed ' + seed + ': the perfect line is shown');
  T.expect(T.html().includes('<b>' + esc(j.rig.parts[j.cul.p].n)), 'seed ' + seed + ': the review names the part');
  T.expect(/Possible causes \d+ → \d+/.test(T.html()) || !j.v.line.length, 'seed ' + seed + ': the review shows hypotheses');
  T.sane('result seed ' + seed);
}
{
  const sv = T.saved(), log = sv.log.filter(r => r.k === 'service');
  T.expect(log.length === 4 && log.every(r => r.s === 1 && r.p === 1 && r.st === 3), 'four service lines in save.log, all proven');
  T.expect(sv.x.signal.played === 4 && sv.x.signal.proven === 4, 'counts recorded');
  T.hash('#record');
  T.expect(/data-fig="n">4</.test(T.html()) && /data-fig="proven">100%</.test(T.html()), 'Record counts the four jobs, all proven');
  T.sane('record');
}

/* ---------- meter and scope chips on a part, and the tray ---------- */
{
  const j = findRig(1, j => S.expected(j.C).points.some(p => j.rig.parts[p].t !== 'load' && j.rig.parts[p].t !== 'meter' && S.canProbe(j.G, p)));
  const p = S.expected(j.C).points.find(q => j.rig.parts[q].t !== 'load' && j.rig.parts[q].t !== 'meter' && S.canProbe(j.G, q));
  startRandom(T, j.seed, 1);
  pick(T, 'p' + p);
  T.expect(T.html().includes(esc(S.typeLine(j.rig.skin, j.rig.parts[p].t))), 'the tray gives the type line');
  T.expect(/data-act="sig-meter">Meter · \d tests?</.test(T.html()) && /data-act="sig-scope">Scope · \d tests</.test(T.html()), 'meter and scope buttons with costs');
  T.expect(T.has('sig-fix'), 'Fix this part offered');
  T.click('sig-meter'); S.act(j.G, { k: 'meter', p });
  const lv = S.readings(j.G).meter[0].level;
  T.expect(T.html().includes('aria-label="Meter on ' + esc(j.rig.parts[p].n) + ': ' + S.sayLevel('electric', lv) + '"'), 'meter chip label');
  T.expect(T.html().includes('Meter: ' + S.sayLevel('electric', lv) + '.'), 'the tray reads the meter');
  T.expect(T.html().includes('Meter on <b>' + esc(j.rig.parts[p].n) + '</b>'), 'the log says Meter on');
  T.expect(!T.has('sig-meter') && T.has('sig-scope'), 'after metering, only the scope is left');
  T.click('sig-scope'); S.act(j.G, { k: 'scope', p });
  const code = S.readings(j.G).scope[0].code;
  T.expect(T.html().includes('aria-label="Scope on ' + esc(j.rig.parts[p].n) + ': ' + S.sayCode('electric', code) + '"'), 'scope chip label');
  T.expect(!T.html().includes('aria-label="Meter on ' + esc(j.rig.parts[p].n)), 'the scope replaces the meter chip');
  T.expect(!T.has('sig-scope') && !T.has('sig-meter'), 'nothing more to measure there');
  // Coach is off by default: no hypothesis count anywhere.
  T.expect(!/hypothes/i.test(T.html()), 'Coach off: no hypothesis count, no hypotheses in the log');
  T.expect(!T.html().includes('sig-cleared'), 'Coach off: nothing dimmed');
  T.change('sig-coach', { checked: true });
  T.expect(new RegExp('<b>' + j.G.H.length + '</b><span>causes? left</span>').test(T.html()), 'Coach on: the hud counts hypotheses');
  T.expect(/Possible causes \d+ → \d+/.test(T.html()), 'Coach on: the log grades');
  T.sane('coach on');
  T.change('sig-coach', { checked: false });
  T.expect(!/<span>hypotheses<\/span>/.test(T.html()), 'Coach off again: count hidden');
}
// The waveform: the guide draws one trace per shape, each different, each with its words.
{
  T.hash('#service-guide');
  T.click('fit-topic', { view: 'svc-guide', tab: 't1' });      // the Meter or scope card opens its popup
  const traces = (T.html().match(/<path class="sig-trace" transform="translate\(4 3\)" d="([^"]+)"/g) || []);
  T.expect(traces.length === 7 && new Set(traces).size === 7, 'seven distinct traces in the guide');
  T.expect([8, 16, 17, 18, 19, 20, 21].every(c => T.html().includes('aria-label="' + S.sayCode('electric', c) + '"')), 'each trace has a text alternative');
}

/* ---------- a closed module hides its insides; opening the cover reveals them ---------- */
{
  const j = findRig(1, j => j.rig.modules.some((m, k) => m.parts.some(i => S.ports(j.rig, k).indexOf(i) < 0 && j.rig.parts[i].t !== 'switch' && j.rig.parts[i].t !== 'load' && j.rig.parts[i].t !== 'meter')));
  const k = j.rig.modules.findIndex((m, k2) => m.parts.some(i => S.ports(j.rig, k2).indexOf(i) < 0 && !['switch', 'load', 'meter'].includes(j.rig.parts[i].t)));
  const inner = j.rig.modules[k].parts.filter(i => S.ports(j.rig, k).indexOf(i) < 0 && !['switch', 'load', 'meter'].includes(j.rig.parts[i].t));
  const ports = S.ports(j.rig, k).filter(i => !['load', 'meter'].includes(j.rig.parts[i].t));
  startRandom(T, j.seed, 1);
  let h = T.html();
  T.expect(inner.every(i => !h.includes('data-s="p' + i + '"')), 'closed: interior parts are not drawn');
  T.expect(h.includes('aria-label="' + esc(j.rig.modules[k].name) + ', closed module'), 'closed: one block with the module name');
  T.expect(ports.every(i => new RegExp('class="sig-port-g[^"]*" data-act="sig-sel" data-s="p' + i + '"').test(h)), 'closed: its ports are drawn as test points');
  T.click('sig-sel', { s: 'p' + inner[0] });
  T.expect(sel(T) === '', 'a hidden part cannot be selected');
  pick(T, 'm' + k);
  T.expect(/data-act="sig-open">Open the cover · 1 test</.test(T.html()) && /data-act="sig-swap">Swap the module · counts as 4</.test(T.html()), 'module tray: open and swap');
  T.expect(T.html().includes('you will not know which part it was'), 'module tray: the honest note on swaps');
  if (ports.length) {
    pick(T, 'p' + ports[0]);
    T.expect(!T.has('sig-fix') && T.has('sig-open'), 'a port of a closed module cannot be fixed, the cover can be opened');
  }
  pick(T, 'm' + k);
  T.click('sig-open');
  h = T.html();
  T.expect(inner.every(i => h.includes('data-s="p' + i + '"')), 'open: interior parts are drawn');
  T.expect(h.includes(', open module"'), 'open: a labelled outline');
  T.expect(h.includes('Opened <b>' + esc(j.rig.modules[k].name) + '</b>.'), 'the log says Opened');
  T.expect(/<b>1<\/b><span>tests?<\/span>/.test(h), 'opening cost one test');
  pick(T, 'p' + inner[0]);
  T.expect(T.has('sig-fix'), 'an interior part can be fixed once the cover is off');
  T.sane('opened module');
}

/* ---------- verdicts: swap, wrong swap, wrong diagnosis, out of spares ---------- */
{
  const j = findRig(2, j => j.C.modOf[j.cul.p] >= 0 && j.rig.modules.length >= 2);
  const m = j.C.modOf[j.cul.p], other = j.rig.modules.findIndex((x, k) => k !== m);
  startRandom(T, j.seed, 2);
  doAct(T, { k: 'swap', m: other });
  T.expect(/<b>1\/3<\/b><span>wrong fixes<\/span>/.test(T.html()), 'a swap of the wrong module is a wrong fix');
  T.expect(T.html().includes('The fault is not in it.'), 'the log says so');
  doAct(T, { k: 'swap', m });
  T.expect(stamp(T) === 'Module swapped', 'swap of the right module: MODULE SWAPPED, got ' + stamp(T));
  T.expect(T.html().includes('never found out which part failed'), 'swap result is honest');
  T.sane('swap result');
}
{
  const j = findRig(1, j => S.modesFor(j.rig.parts[j.cul.p].t).length > 1);
  const wrongMode = S.modesFor(j.rig.parts[j.cul.p].t).find(x => x !== j.cul.mode), mi = j.C.modOf[j.cul.p];
  startRandom(T, j.seed, 1);
  if (mi >= 0) doAct(T, { k: 'open', m: mi });
  pick(T, 'p' + j.cul.p);
  T.click('sig-fix');
  const modes = (T.html().match(/data-act="sig-mode" data-mode="(\d)"/g) || []).map(x => Number(/(\d)"$/.exec(x)[1]));
  T.expect(JSON.stringify(modes) === JSON.stringify(S.modesFor(j.rig.parts[j.cul.p].t)), 'the fault choice lists exactly the modes for the type');
  T.expect(S.modesFor(j.rig.parts[j.cul.p].t).every(x => T.html().includes('<b>' + esc(S.modeName(j.rig.skin, x)) + '</b><span>' + esc(S.modeLine(j.rig.skin, x)) + '</span>')), 'each fault mode with its name and plain line');
  T.expect(!T.has('sig-fix-yes'), 'no confirm before a mode is chosen');
  T.click('sig-mode', { mode: wrongMode });
  T.expect(T.has('sig-fix-yes'), 'confirm after choosing');
  T.click('sig-fix-yes');
  T.expect(stamp(T) === 'Wrong diagnosis', 'right part, wrong mode: WRONG DIAGNOSIS, got ' + stamp(T));
  T.sane('wrong diagnosis');
}
{
  const j = findRig(0, j => j.rig.parts.filter((p, i) => i !== j.cul.p && S.canFix(j.G, i) && S.modesFor(p.t).length).length >= 3);
  const wrong = j.rig.parts.map((p, i) => i).filter(i => i !== j.cul.p && S.canFix(j.G, i)).slice(0, 3);
  startRandom(T, j.seed, 0);
  wrong.forEach(i => doAct(T, { k: 'fix', p: i, mode: S.modesFor(j.rig.parts[i].t)[0] }));
  T.expect(stamp(T) === 'Out of spares', 'three wrong fixes: OUT OF SPARES, got ' + stamp(T));
  T.expect(T.html().includes('but it was not the fault'), 'the log names the wrong fixes');
  T.sane('out of spares');
}

/* ---------- the manual: expected readings, never the actual ones ---------- */
{
  const j = findRig(2, j => j.C.sw.length >= 1 && j.v.line.length >= 2);
  startRandom(T, j.seed, 2);
  const pts = S.expected(j.C).points, first = j.v.line.find(a => a.k === 'meter' || a.k === 'scope') || { k: 'meter', p: pts.find(p => S.canProbe(j.G, p)) };
  doAct(T, first); S.act(j.G, first);
  const sw = j.C.sw[0];
  doAct(T, { k: 'flip', p: sw }); S.act(j.G, { k: 'flip', p: sw });
  T.click('sig-manual');
  T.expect(T.html().includes('class="sig-manual-panel"') && T.html().includes('Test point table'), 'the Manual button opens a panel');
  T.hash('#manual');
  const h = T.html(), ex = S.expected(j.C), codes = ex.settings[j.G.cfg].codes;
  T.expect(count(h, /<tr data-tp="\d+">/g) === pts.length, 'one row per test point');
  T.expect(pts.every(p => h.includes('aria-label="Expected at ' + esc(j.rig.parts[p].n) + ': ' + S.sayCode(j.rig.skin, codes[p]) + '"')), 'every row gives the healthy reading at the current switch setting');
  T.expect(h.includes(esc(j.rig.parts[sw].n) + ' ' + ((j.G.cfg >> j.C.swBit[sw]) & 1 ? 'on' : 'off')), 'the table names the switch setting');
  T.expect(!h.includes('chip-read') && !/Meter on|Scope on|Your meter|Your scope/.test(h), 'no reading taken on the bench appears in the manual');
  T.expect(/How this system works/.test(h) && /Block diagram/.test(h) && /Part reference/.test(h), 'theory, block diagram and part reference');
  T.expect(j.rig.parts.every(p => h.includes(esc(p.n))), 'every part is in the manual');
  T.expect(j.rig.modules.every(m => h.includes('<h3>' + esc(m.name) + '</h3>')), 'every module is in the block diagram');
  T.sane('manual');
  T.key('Escape');
  T.expect(/class="bench sig-bench"/.test(T.html()), 'Escape on the manual goes back to the job');
}

/* ---------- authored jobs, with hostile text ---------- */
{
  const base = S.generate2(77, 1);
  const rig = Object.assign({}, base, { title: '<b>Pump & "Co"</b>', story: "O'Brien <i>says</i>",
    manual: { system: '<img src=x onerror=1>', modules: { M1: 'Mod <script>x</script>' }, parts: { 0: 'Part <u>zero</u>' }, notes: ['Note <b>bold</b>', 5, null] } });
  const ext = 'window.KaputSignalContent.addSet({ id: "t-set", title: "Test <set>", blurb: "A & B", jobs: [{ id: "t-job", rig: ' + JSON.stringify(rig) + ' }] });';
  const U = boot({ ext });
  U.hash('#service');
  U.expect(U.html().includes('Test &lt;set&gt;') && U.html().includes('data-to="jobs-t-set"'), 'an authored set has a tile, its title escaped');
  U.sane('service with a set');
  U.hash('#jobs-t-set');
  U.expect(U.html().includes('data-act="sig-job" data-set="t-set" data-id="t-job"'), 'its page lists its job');
  U.click('sig-job', { set: 't-set', id: 't-job' });
  U.expect(U.html().includes('&lt;b&gt;Pump &amp; &quot;Co&quot;&lt;/b&gt;'), 'the title is escaped');
  U.click('sig-manual');
  let h = U.html();
  U.expect(h.includes('&lt;img src=x onerror=1&gt;') && h.includes('Mod &lt;script&gt;') && h.includes('Part &lt;u&gt;zero') && h.includes('Note &lt;b&gt;bold'), 'authored manual text is shown, escaped');
  U.expect(!/<img src=x|<script>x|<u>zero|<b>bold/.test(h), 'nothing authored reaches the page unescaped');
  U.sane('authored manual');
  const j = job(S.sanitize2(rig));
  j.v.line.forEach(a => doAct(U, a));
  doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
  U.expect(stamp(U) === 'Proven', 'the authored job can be proven');
  U.expect(U.saved().x.signal.jobs['t-job'].stars === 3, 'its best result is saved');
  U.click('sig-leave');
  U.expect(/data-id="t-job"><span class="row-title">[^<]*<\/span><span class="row-desc">[^<]*<\/span><span class="row-meta"><span class="stars" role="img" aria-label="3 of 3 stars">★★★/.test(U.html()), 'the list shows its stars');
}

/* ---------- every installed authored job plays to PROVEN, and the perfect line shown has no wasted steps ---------- */
{
  const SC = require('../src/signal-content.js');
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'sigpacks')).filter(n => n.endsWith('.js')).sort()) require('../src/sigpacks/' + f);
  const sets = SC.sets();
  let n = 0;
  T.hash('#service');
  for (const s of sets) for (const jb of s.jobs) {
    T.hash('#jobs-' + s.id);
    // The Academy lists only the lessons reached so far (test/smoke-academy.js); its lessons are opened directly here.
    if (s.id !== 'academy') T.expect(T.html().includes('data-act="sig-job" data-set="' + esc(s.id) + '" data-id="' + esc(jb.id) + '"'), jb.id + ': listed');
    T.click('sig-job', { set: s.id, id: jb.id });
    // A deep system opens on the level screen (test/smoke-tree.js plays it there); here its par line proves it.
    if (SC.isTreeJob(jb)) {
      T.expect(/^wrap screen-treeplay( |$)/.test(T.els.app.className), jb.id + ': a deep system opens on the level screen');
      T.sane('deep system ' + jb.id);
      const L = require('../src/levels.js'), v = L.validate(jb.tree, 200000), cu = v.ok ? L.culprit(v.T) : null;
      const G = cu ? L.replay(v.T, v.line.concat([{ k: 'fix', b: cu.b, p: cu.p, mode: cu.mode }])) : null;
      T.expect(v.ok && G && G.verdict === 'proven' && G.tests <= v.par, jb.id + ': a deep system, proven along its par line (' + (G && G.verdict) + ')');
      T.click('tree-leave');
      n++;
      continue;
    }
    const j = job(jb.rig);
    T.expect(T.html().includes('<h1>' + esc(jb.rig.title) + '</h1>'), jb.id + ': opens');
    T.expect(T.html().includes('skin-' + (jb.rig.skin || 'electric')), jb.id + ': drawn in its skin');
    T.sane('job ' + jb.id);
    // A lesson can turn Call your shot on (Academy lesson 14); this walk takes plain readings.
    if (/id="sig-call" checked/.test(T.html())) T.change('sig-call', { checked: false });
    // A healthy inspection (no culprit) ends with a signoff, stamped with the skin's word for cleared.
    j.v.line.forEach(a => doAct(T, a));
    if (j.cul) doAct(T, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
    else if (!j.v.line.length || j.v.line[j.v.line.length - 1].k !== 'signoff') doAct(T, { k: 'signoff' });
    const want = j.cul ? 'Proven' : S.verdictWord(jb.rig.skin, 'cleared');
    T.expect(stamp(T).toLowerCase() === want.toLowerCase(), jb.id + ': ' + (j.cul ? 'proven' : 'cleared') + ' along the par line, got ' + stamp(T));
    const shown = (/The shortest sure way to solve this job: ([^<]*?)\. Par is/.exec(T.html()) || [])[1] || '';
    const steps = shown.split(', then ');
    T.expect(steps.every((x, i) => !(i && /^flip /.test(x) && x === steps[i - 1])), jb.id + ': no flip undone at once in the shown line');
    // Opens the shown line keeps: the culprit's module, or one with an interior point measured after it.
    const opens = j.v.line.filter(a => a.k === 'open');
    opens.forEach(a => {
      const needed = (j.cul && j.C.modOf[j.cul.p] === a.m) || j.v.line.slice(j.v.line.indexOf(a) + 1).some(b => (b.k === 'meter' || b.k === 'scope') && j.C.modOf[b.p] === a.m && S.ports(jb.rig, a.m).indexOf(b.p) < 0);
      T.expect(shown.includes('open the cover of ' + esc(jb.rig.modules[a.m].name)) === needed, jb.id + ': open of ' + jb.rig.modules[a.m].name + (needed ? ' kept' : ' dropped'));
    });
    if (jb.id === 'f-sensors') T.expect(!/flip /.test(shown), 'f-sensors: the flip and flip back are dropped');
    T.sane('job result ' + jb.id);
    T.click('sig-manual');
    if (jb.rig.manual && typeof jb.rig.manual.system === 'string') T.expect(T.html().includes(esc(jb.rig.manual.system)), jb.id + ': authored theory shown');
    T.click('sig-leave');
    n++;
  }
  T.expect(n === SC.jobs().length, 'every authored job was played (' + n + ')');
}

/* ---------- keyboard ---------- */
{
  const j = findRig(1, j => j.rig.modules.length >= 1);
  startRandom(T, j.seed, 1);
  T.key('ArrowRight');
  T.expect(/^[pm]\d+$/.test(sel(T)), 'an arrow selects something');
  const seen = new Set([sel(T)]);
  for (let n = 0; n < 12; n++) { T.key(['ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft'][n % 4]); seen.add(sel(T)); }
  T.expect(seen.size >= 3, 'arrows move between targets');
  // Find a probeable part and meter it from the keyboard.
  const p = S.expected(j.C).points.find(q => S.canProbe(j.G, q));
  pick(T, 'p' + p);
  T.key('m', { repeat: true }); T.key('s', { repeat: true });
  T.expect(/<b>0<\/b><span>tests<\/span>/.test(T.html()) && !T.html().includes('chip-read'), 'a held M or S takes no reading');
  T.key('m');
  T.expect(/<b>[12]<\/b><span>tests?<\/span>/.test(T.html()) && T.html().includes('aria-label="Meter on ' + esc(j.rig.parts[p].n)), 'M meters');
  T.key('s');
  T.expect(T.html().includes('aria-label="Scope on ' + esc(j.rig.parts[p].n)), 'S scopes');
  T.key('Escape');
  T.expect(sel(T) === '', 'Escape clears the selection');
  pick(T, 'm0');
  T.key('o');
  T.expect(T.html().includes('Opened <b>'), 'O opens the cover');
  const fixable = j.rig.parts.findIndex((q, i) => S.modesFor(q.t).length && j.C.modOf[i] < 0);
  pick(T, 'p' + fixable);
  T.key('x');
  T.expect(T.has('sig-mode'), 'X opens the fault choice');
  T.key('m'); T.key('h'); T.key('ArrowRight');
  T.expect(T.has('sig-mode') && sel(T) === 'p' + fixable, 'bench keys do nothing behind the open fault choice');
  T.key('Escape');
  T.expect(!T.has('sig-mode') && sel(T) === 'p' + fixable, 'Escape closes the fault choice first');
  const before = Number(/<b>(\d+)<\/b><span>tests?<\/span>/.exec(T.html())[1]);
  T.key('h');
  T.expect(Number(/<b>(\d+)<\/b><span>tests?<\/span>/.exec(T.html())[1]) === before + 1 && /Hint: /.test(T.html()), 'H buys a hint for one test and selects its target');
  T.expect(T.html().includes('Bought a hint'), 'the log records the hint');
  T.key('Escape'); T.key('Escape');
  T.expect(!/<h1>Service jobs<\/h1>/.test(T.html()) && T.html().includes('Back to the job'), 'Escape with nothing open goes back (to Today, not the old list), and the job waits');
  T.click('go', { to: 'sigplay' });
  T.expect(/class="bench sig-bench"/.test(T.html()), 'and the job resumes');
  const sw = j.C.sw[0];
  if (sw !== undefined) { pick(T, 'p' + sw); T.key('f'); T.expect(/Switched <b>[^<]*<\/b> (on|off)\./.test(T.html()), 'F flips'); }
}

/* ---------- keys behind a panel or a question, and held keys ---------- */
{
  // A letter or an arrow pressed while the manual, the Suspects drawer or the fault choice is open, or while a swap or
  // sign-off question waits, spends nothing and moves nothing; a held key spends nothing either.
  const K = boot({ ext: 'window.__peek = { sig: function () { return app.sig; }, toast: function () { return String(app.toast || ""); } };' });
  const g = () => K.sandbox.__peek.sig(), said = () => K.sandbox.__peek.toast();
  const tests = () => Number((/<b>(\d+)<\/b><span>tests?<\/span>/.exec(K.html()) || [])[1]);
  const chips = () => (K.html().match(/class="sig-chip chip-read/g) || []).length;
  const fresh = () => { clock += 1000; };                  // a new toast replaces the last one instead of joining it
  const j = findRig(1, j => j.rig.modules.some((m, k) => S.canSwap(j.G, k)) && j.rig.parts.some((q, i) => S.modesFor(q.t).length && j.C.modOf[i] < 0 && S.canProbe(j.G, i)));
  const p = j.rig.parts.findIndex((q, i) => S.modesFor(q.t).length && j.C.modOf[i] < 0 && S.canProbe(j.G, i)), mod = j.rig.modules.findIndex((m, k) => S.canSwap(j.G, k));
  startRandom(K, j.seed, 1);
  K.click('sig-drawer-close');
  pick(K, 'p' + p);
  K.expect(tests() === 0 && chips() === 0 && sel(K) === 'p' + p, 'a part with no reading is picked, nothing spent');
  // Held keys.
  K.key('m', { repeat: true }); K.key('s', { repeat: true }); K.key('h', { repeat: true }); K.key('x', { repeat: true });
  K.expect(tests() === 0 && chips() === 0 && !/Hint: /.test(K.html()) && !g().hint && !g().fixing && g().G.steps.length === 0, 'held M, S, H and X spend nothing and open nothing');
  K.change('sig-call', { checked: true });
  K.click('sig-meter');
  K.expect(K.has('sig-call-level') && tests() === 0, 'with Call your shot on, the call row waits');
  K.key('1', { repeat: true }); K.key('0', { repeat: true });
  K.expect(K.has('sig-call-level') && tests() === 0 && chips() === 0, 'a held digit makes no call and takes no reading');
  K.key('Escape');
  K.change('sig-call', { checked: false });
  K.expect(!K.has('sig-call-level') && tests() === 0 && sel(K) === 'p' + p, 'the call row is closed again, nothing spent');
  // Under the manual.
  fresh();
  K.click('sig-manual');
  K.key('m'); K.key('s'); K.key('h'); K.key('x'); K.key('ArrowRight');
  K.expect(tests() === 0 && chips() === 0 && sel(K) === 'p' + p && g().manual === true && !g().fixing && /aria-label="Service manual"/.test(K.html()), 'under the manual, M, S, H, X and an arrow spend nothing, move nothing and leave it open');
  K.expect(said().indexOf('Close the panel first.') >= 0, 'and the player is told why: ' + said());
  K.click('sig-drawer-close');
  // Under the Suspects drawer.
  fresh();
  K.click('sig-drawer', { d: 'sus' });
  K.expect(g().drawer === 'sus', 'the Suspects drawer is open');
  K.key('m'); K.key('s'); K.key('h'); K.key('ArrowRight');
  K.expect(tests() === 0 && chips() === 0 && sel(K) === 'p' + p && g().drawer === 'sus', 'the same under the Suspects drawer');
  K.expect(said().indexOf('Close the panel first.') >= 0, 'with the same words: ' + said());
  K.click('sig-drawer-close');
  // Under the fault choice.
  fresh();
  K.key('x');
  K.expect(K.has('sig-mode') && g().fixing === true, 'X opens the fault choice');
  K.key('m'); K.key('s'); K.key('h'); K.key('ArrowLeft');
  K.expect(tests() === 0 && chips() === 0 && sel(K) === 'p' + p && g().fixing === true && K.has('sig-mode'), 'under the fault choice, M, S, H and an arrow spend nothing and it stays on its part');
  K.expect(said().indexOf('Close the panel first.') >= 0, 'and says so: ' + said());
  K.click('sig-fix-no');
  // While the swap question waits.
  fresh();
  pick(K, 'm' + mod); K.click('sig-swap');
  K.expect(K.has('sig-swap-yes'), 'the swap question is open');
  K.key('h'); K.key('o'); K.key('m'); K.key('x');
  K.expect(tests() === 0 && g().G.opn === 0 && g().G.steps.length === 0 && K.has('sig-swap-yes') && sel(K) === 'm' + mod, 'while the swap question waits, H, O, M and X spend nothing and the question stays');
  K.expect(said().indexOf('Answer the question first.') >= 0 && said().indexOf('Close the panel') < 0, 'and the player is told to answer it: ' + said());
  K.click('sig-swap-no');
  K.key('h');
  K.expect(tests() === 1, 'with nothing open the keys work again');
  K.click('sig-leave');
  // While the sign-off question waits (an inspection).
  fresh();
  K.hash('#service'); K.click('sig-job', { set: 'buy', id: 'i-hatch' });
  K.click('sig-drawer-close');
  K.click('sig-signoff');
  K.expect(K.has('sig-signoff-yes') && tests() === 0, 'the sign-off question is open');
  K.key('h'); K.key('m'); K.key('s');
  K.expect(tests() === 0 && g().G.steps.length === 0 && K.has('sig-signoff-yes') && stamp(K) === '', 'while the sign-off question waits, H, M and S spend nothing and the question stays');
  K.expect(said().indexOf('Answer the question first.') >= 0, 'and the player is told to answer it: ' + said());
  K.click('sig-end-no');
  K.sane('keys behind panels');
  K.click('sig-leave');
}

/* ---------- the daily: pinned by the fixture, recorded once ---------- */
{
  const fx = JSON.parse(fs.readFileSync(FIX, 'utf8')), today = keyOf(new Date());
  const fixed = FIXED;
  for (const k of fixed.concat([today])) {
    const want = fx.days[k];
    T.expect(!!want, k + ': in the fixture' + (want ? '' : ' (run node test/smoke-signal.js --write-fixture)'));
    if (!want) continue;
    const r = dailyRig(k), code = S.encode2(r.rig);
    T.expect(r.level === want.level && hashStr(code) === want.hash && (!want.code || code === want.code), k + ': the daily rig matches the fixture');
  }
  T.expect(fixed.every(k => fx.days[k] && fx.days[k].code), 'fixed dates keep their whole code');
  T.expect(new Set(fixed.map(k => fx.days[k] && fx.days[k].hash)).size === fixed.length, 'different days give different rigs');
  // The page's daily for a pinned date is the fixture's rig.
  const KEY = '2026-12-04', AT = new Date(2026, 11, 4, 10, 0, 0).getTime();
  class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(AT); } static now() { return AT; } }
  const D = boot({ globals: { Date: FD } }), raw = S.decode2(fx.days[KEY].code), want = dressed(raw), j = job(want);
  D.hash('#service');
  // The card speaks in the customer's voice (blocks' draftStory), falling back to the rig's own story.
  const say = (() => { try { return require('../src/blocks.js').draftStory(S.validate(want, 200000).C, { fresh: true }) || want.story; } catch (e) { return want.story; } })();
  D.expect(D.html().includes('<h2>' + esc(want.title) + '</h2>') && D.html().includes(esc(say)), 'the page shows the pinned daily');
  D.expect(D.html().includes('<span class="chip">par ' + j.v.par + '</span>'), 'with its par');
  D.click('sig-daily');
  D.expect(D.html().includes('Service daily · ' + KEY) && D.html().includes('<h1>' + esc(want.title) + '</h1>'), 'the daily opens');
  D.hash('#manual');
  const names = (D.html().match(/<tr data-tp="\d+"><th scope="row">([^<]*)<\/th>/g) || []).map(x => />([^<]*)<\/th>$/.exec(x)[1]);
  D.expect(JSON.stringify(names) === JSON.stringify(S.expected(j.C).points.map(p => esc(want.parts[p].n))), 'the daily on the page is the fixture rig, point for point');
const bare = r => JSON.stringify(r.parts.map(p => Object.assign({}, p, { n: '' })).concat([r.fault, r.title]));
D.expect(bare(want) === bare(raw) && S.validate(want, 200000).par === S.validate(raw, 200000).par, 'the names change nothing else: same parts, fault and par');
  D.click('sig-back');
  j.v.line.forEach(a => doAct(D, a));
  doAct(D, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
  D.expect(stamp(D) === 'Proven', 'daily proven');
  const rec = D.saved().x.signal.daily[KEY];
  D.expect(rec && rec.verdict === 'proven' && rec.stars === 3 && rec.total === j.v.par && /^Kaput service daily 2026-12-04\nPROVEN ★★★/.test(rec.share), 'the first result of the day is recorded, with a share text');
  D.click('sig-leave');
  D.click('go', { to: 'home' }); D.click('pl-day');
  D.expect(D.has('sig-share-daily') && D.html().includes('Practice run'), 'the sheet for the day offers Share result and a practice run');
  D.click('sig-share-daily');
  D.sane('daily done');
  D.click('sig-daily');
  D.expect(D.html().includes('· practice'), 'a second run is practice');
  const wrong = want.parts.findIndex((q, i) => i !== j.cul.p && j.C.modOf[i] < 0 && S.modesFor(q.t).length);
  doAct(D, { k: 'fix', p: wrong, mode: S.modesFor(want.parts[wrong].t)[0] });
  j.v.line.forEach(a => doAct(D, a));
  doAct(D, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
  const rec2 = D.saved().x.signal.daily[KEY];
  D.expect(JSON.stringify(rec2) === JSON.stringify(rec), 'a practice run does not change the day\'s record');
  D.expect(D.saved().log.filter(r => r.k === 'service').length === 2, 'both runs are in the log');
}

/* ---------- the daily left open over midnight ---------- */
{
  const fx = JSON.parse(fs.readFileSync(FIX, 'utf8'));
  const KEY = '2026-12-04', NEXT = '2026-12-05', want = dressed(S.decode2(fx.days[KEY].code));
  const share = 'Kaput service daily ' + KEY + '\nPROVEN ★★★';
  const store = () => ({ 'kaput.v1': JSON.stringify({ x: { dstart: { daily: KEY }, signal: { daily: { [KEY]: { verdict: 'proven', stars: 3, total: 4, par: 4, share } } } } }) });
  const PEEK = 'window.__peek = { sig: function () { return app.sig; }, screen: function () { return app.screen; }, toast: function () { return String(app.toast || ""); } };';
  const clockAt = () => { const c = { AT: new Date(2026, 11, 4, 23, 58, 0).getTime() }; return { c, FD: class extends Date { constructor(...a) { if (a.length) super(...a); else super(c.AT); } static now() { return c.AT; } } }; };
  // Practice run pressed after midnight: nothing starts, the new day is drawn.
  {
    const { c, FD } = clockAt(), M = boot({ globals: { Date: FD }, store: store(), ext: PEEK });
    M.hash('#service');
    M.expect(M.html().includes('<h2>' + esc(want.title) + '</h2>') && M.has('sig-share-daily') && M.html().includes('Practice run'), 'before midnight the list shows the 4th, played');
    c.AT = new Date(2026, 11, 5, 0, 1, 0).getTime();
    M.click('sig-daily');
    M.expect(!M.sandbox.__peek.sig() && M.sandbox.__peek.screen() === 'service' && M.sandbox.__peek.toast().indexOf('A new day has started') >= 0, 'Practice run pressed after midnight starts nothing and says a new day has started: ' + M.sandbox.__peek.toast());
    M.expect(M.saved().x.dstart.daily === KEY && !M.saved().x.signal.daily[NEXT], 'the new day’s try is not spent, and nothing is recorded for it');
    M.expect(!M.has('sig-share-daily') && M.html().includes('Play today’s job') && !M.html().includes('Practice run'), 'the list is drawn again for the 5th, not yet played');
    M.sane('service over midnight');
    M.click('sig-daily');
    const g = M.sandbox.__peek.sig();
    M.expect(g && g.src.kind === 'daily' && g.src.key === NEXT && g.src.practice === false && M.saved().x.dstart.daily === NEXT, 'pressed again it is the new day’s real try');
  }
  // Share result pressed after midnight: the result on the screen, the 4th's.
  {
    const { c, FD } = clockAt(), M = boot({ globals: { Date: FD }, store: store(), ext: PEEK });
    M.hash('#service');
    c.AT = new Date(2026, 11, 5, 0, 1, 0).getTime();
    M.click('sig-share-daily');
    M.expect(M.els.copybox && M.els.copybox.hidden === false && M.els['copybox-text'].value === share, 'Share result pressed after midnight shares the day on the screen: ' + JSON.stringify(M.els['copybox-text'] && M.els['copybox-text'].value));
  }
}
/* ---------- hostile saved data ---------- */
{
  const today = keyOf(new Date());
  const shapes = [null, 5, 'text', [], [1, 2], { jobs: 5, daily: [], played: 'NaN', solved: -4, proven: 1e15 },
    { jobs: { a: { stars: 99, total: -5, verdict: '<b>x</b>' }, b: null, c: [1], constructor: { stars: 3 } }, daily: { [today]: { stars: '3', verdict: 'proven', share: 5, total: 'x', par: {} } } },
    { jobs: { toString: 'x' }, daily: { [today]: 'nope' } }, { daily: { [today]: { verdict: 'repaired', stars: 2, total: 7, par: 4, share: '<img src=x onerror=1>' } } }];
  shapes.forEach((x, n) => {
    const raw = '{"x":{"signal":' + JSON.stringify(x) + '}}';
    let U;
    try {
      U = boot({ store: { 'kaput.v1': raw.replace('"constructor"', '"__proto__"') } });
      U.sane('home, hostile save ' + n);
      U.hash('#service');
      U.sane('service, hostile save ' + n);
      if (U.has('sig-share-daily')) U.click('sig-share-daily');
      clock = 31 + n;
      U.click('sig-random', { level: 0 });
      const j = job(S.generate2(31 + n, 0));
      j.v.line.forEach(a => doAct(U, a));
      doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
      U.expect(stamp(U) === 'Proven', 'hostile save ' + n + ': a job still plays to the end');
      const d = U.saved().x.signal;
      U.expect(d && typeof d.played === 'number' && d.played >= 1 && d.played < 1e9 && typeof d.jobs === 'object' && !Array.isArray(d.daily), 'hostile save ' + n + ': saved data is clean afterward');
      U.hash('#service');
      U.expect(!/<img src=x|<b>x<\/b>/.test(U.html()), 'hostile save ' + n + ': nothing from the save reaches the page unescaped');
      U.sane('service after, hostile save ' + n);
    } catch (e) {
      T.expect(false, 'hostile save ' + n + ' crashed: ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e));
    }
  });
}

/* ---------- words that fit the system: each skin speaks its own vocabulary on every screen ---------- */
{
  const SC = require('../src/signal-content.js');
  // A leaf or a pie has edges; only a pulse has soft or rounded ones.
const ELECTRIC = /\b(voltage|ripple|clock|(soft|rounded|sharp) edges|scope)\b/i;
  // What a player reads: the text between tags, and every text alternative.
  const visible = h => h.replace(/<[^>]*>/g, ' ') + ' ' + (h.match(/aria-label="[^"]*"/g) || []).join(' ');
  const seenSkins = new Set();
  for (const jb of SC.jobs()) {
    if (SC.isTreeJob(jb)) {
      // A deep system plays on the level screen (test/smoke-tree.js); here its authored text must speak its skin.
      const tr = jb.tree, tsk = tr.skin || 'electric', TW = S.skinWords(tsk);
      seenSkins.add(tsk);
      const texts = [tr.title, tr.story, jb.scene].concat(...tr.boards.map(bd => [bd.name, bd.line, bd.manual && bd.manual.system].concat(Object.values((bd.manual && bd.manual.parts) || {}))));
      T.expect(TW && TW.meter && TW.scope && texts.every(t => typeof t === 'string' && t.length), jb.id + ': a deep system in a known skin (' + tsk + '), every board written');
      if (!S.ELECTRICAL_SKINS[tsk]) texts.forEach(t => T.expect(!ELECTRIC.test(t), jb.id + ' (' + tsk + '): no electric word in ' + t.slice(0, 40)));
      continue;
    }
    const rig = jb.rig, sk = rig.skin || 'electric', W = S.skinWords(sk), j = job(rig), set = SC.sets().find(s => s.jobs.includes(jb));
    seenSkins.add(sk);
    const screens = [];
    T.hash('#service');
    T.click('sig-job', { set: set.id, id: jb.id });
    screens.push(['bench', T.html()]);
    T.hash('#service-guide'); screens.push(['guide', T.html()]);
    T.click('sig-back');
    T.click('sig-manual'); screens.push(['manual panel', T.html()]); T.click('sig-manual');
    T.hash('#manual'); screens.push(['manual page', T.html()]); T.click('sig-back');
    // Every point measured twice, every fixable part's fault choice opened, then the fix.
    const G = S.newGame(j.C);
    // A timed job would run out of minutes before the fix if every point were measured twice, so skip the sweep there.
    for (const p of (S.limitOf && S.limitOf(rig) ? [] : S.expected(j.C).points)) {
      if (!S.canProbe(G, p)) continue;
      pick(T, 'p' + p); screens.push(['tray ' + p, T.html()]);
      T.click('sig-meter'); S.act(G, { k: 'meter', p }); screens.push(['meter ' + p, T.html()]);
      T.click('sig-scope'); S.act(G, { k: 'scope', p }); screens.push(['scope ' + p, T.html()]);
    }
    rig.parts.forEach((q, i) => {
      if (!S.canFix(G, i) || !S.modesFor(q.t).length) return;
      pick(T, 'p' + i); T.click('sig-fix'); screens.push(['fault choice ' + i, T.html()]);
      T.click('sig-mode', { mode: S.modesFor(q.t)[0] }); screens.push(['confirm ' + i, T.html()]); T.click('sig-fix-no');
    });
    if (j.cul) {
      // Open the modules around the culprit, outermost first (nested modules, as in a flattened level tree).
      const mc = j.C.modOf[j.cul.p];
      if (mc >= 0) [mc].concat(j.C.mods[mc].anc).reverse().forEach(m => { if (!((G.opn >> m) & 1)) doAct(T, { k: 'open', m }); });
      doAct(T, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
    } else doAct(T, { k: 'signoff' });                        // a healthy inspection: nothing to fix
    screens.push(['result', T.html()]);
    const okStamps = j.cul ? ['proven', 'hunch'] : [S.verdictWord(sk, 'cleared'), S.verdictWord(sk, 'cleared-hunch')].map(x => x.toLowerCase());
    T.expect(okStamps.indexOf(stamp(T).toLowerCase()) >= 0, jb.id + ': the ' + (j.cul ? 'fix' : 'signoff') + ' lands, got ' + stamp(T));
    const all = screens.map(x => visible(x[1])).join(' ');
    if (!S.ELECTRICAL_SKINS[sk]) {
      for (const [where, h] of screens) {
        const m = ELECTRIC.exec(visible(h));
        T.expect(!m, jb.id + ' (' + sk + '): no electric word on the ' + where + (m ? ' -> ' + visible(h).slice(Math.max(0, m.index - 50), m.index + 30).replace(/\s+/g, ' ') : ''));
      }
    // An electrical skin may use electric words; one whose own levels are volts must (hvac speaks heat, with gauges).
    // A car-skin job whose every part is mechanical (fuel, spark, the engine itself: mc-reserve) speaks its trade instead.
    } else if (/voltage/.test(W.levels.join(' ')) && W.scope === 'scope' && /\b(multi)?meter\b/i.test(all)) T.expect(/voltage/.test(all) && /\bscope\b/i.test(all), jb.id + ': an electrical (' + sk + ') job speaks volts and scopes');
    // Timed jobs skip the measuring sweep above, so their tool names may only show in the manual: check case-blind there.
    const timed = S.limitOf && S.limitOf(rig);
    // Tools are named for the part they are used on (src/ext/signal-tools.js): any part's names will do.
    const mw = rig.parts.filter(p => p.t !== 'load' && p.t !== 'meter').map(p => TOOLFOR(sk, 'meter', p)), sw = rig.parts.filter(p => p.t !== 'load' && p.t !== 'meter').map(p => TOOLFOR(sk, 'scope', p));
    T.expect(timed ? mw.concat(sw).some(w => all.toLowerCase().includes(w)) : mw.some(w => all.includes(cap(w))) && sw.some(w => all.includes(cap(w))), jb.id + ': the tools are named for its parts (' + mw[0] + ', ' + sw[0] + ')');
    T.expect(W.levels.some(l => all.includes(l)), jb.id + ': readings in ' + sk + ' levels');
    if (j.cul) {
      // Fault names are the part's own where the skin has them (src/ext/signal-tools.js: a burner runs cool, it is not under-done).
      // An input fault (LOGIC in src/signal.js) names the feed it concerns, from the board.
      const MW = j.cul.mode >= S.LOGIC_MODES ? TOOLBOOT.sandbox.__iw(S.MODES[j.cul.mode], rig.parts[j.cul.p], rig.parts) : MODEWORDS(sk, j.cul.mode, rig.parts[j.cul.p]);
      T.expect(all.includes(MW[0]), jb.id + ': the fault is named in ' + sk + ' words for its part (' + MW[0] + ')');
      T.expect(screens[screens.length - 1][1].includes(esc(MW[1])), jb.id + ': the result explains the fault in ' + sk + ' words for its part');
      // In a shop that teaches gates (Logic) a gate keeps its formal name; everywhere else it reads in plain words.
      const tw = TYPEWORDS(sk, rig.parts[j.cul.p].t, rig.parts[j.cul.p])[0], formal = /^h?lg-/.test(jb.id) ? S.typeName(sk, rig.parts[j.cul.p].t) : tw;
      T.expect(all.includes(tw) || all.includes(formal), jb.id + ': part types in ' + sk + ' words for the part');
    } else T.expect(screens[screens.length - 1][1].includes(esc(S.verdictLine(sk, 'cleared'))) || screens[screens.length - 1][1].includes(esc(S.verdictLine(sk, 'cleared-hunch'))), jb.id + ': the result explains the signoff in ' + sk + ' words');
    // The manual: the customer's story apart from theory, authored module text once, no nested parentheses.
    const man = screens.find(x => x[0] === 'manual page')[1];
    T.expect(/<h2>The customer says<\/h2><p class="lede sig-says">/.test(man) && man.includes(esc(rig.story)), jb.id + ': the story is labeled as the customer\'s');
    const theory = (/<h2>How this system works<\/h2>([\s\S]*?)<\/section>/.exec(man) || [])[1] || '';
    T.expect(theory && !theory.includes(esc(rig.story)), jb.id + ': theory of operation does not repeat the story');
    (rig.modules || []).forEach(md => {
      const extra = rig.manual && rig.manual.modules && rig.manual.modules[md.id];
      const block = (new RegExp('<h3>' + esc(md.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</h3>([\\s\\S]*?)<dl').exec(man) || [])[1] || '';
      T.expect(block === '<p>' + esc(extra || md.line) + '</p>', jb.id + ': module ' + md.id + ' shows ' + (extra ? 'the authored text' : 'its line') + ' once');
    });
    T.expect(!/\([^()<]*\(/.test(visible(man)), jb.id + ': no nested parentheses in the manual');
    T.sane('words ' + jb.id);
    T.click('sig-leave');
  }
  T.expect(['electric', 'plumbing', 'network', 'process'].every(s => seenSkins.has(s)), 'authored jobs cover all four skins');
  // The tables themselves: complete for every skin, and no electric word in the other three.
  for (const sk of Object.keys(S.SKIN_WORDS)) {
    const W = S.SKIN_WORDS[sk];
    T.expect(W.levels.length === 4 && W.shapes.length === 6 && W.chip.length === 4 && W.glow.length === 4 && W.meter && W.scope && W.unit, sk + ': levels, shapes, tools and unit');
    T.expect(S.MODES.every(m => W.modes[m] && W.modes[m].length === 3 && W.modes[m].every(x => typeof x === 'string' && x.length)), sk + ': every mode has a name, a line and a past');
    T.expect(S.TYPES2.every(t => S.typeName(sk, t) && S.typeLine(sk, t) && !/[{}]/.test(S.typeLine(sk, t))), sk + ': every part type has a name and a line');
    const vals = x => (typeof x === 'string' ? [x] : Object.keys(x).reduce((a, k) => a.concat(vals(x[k])), []));
    const words = vals(W).join(' | ') + ' | ' + S.TYPES2.map(t => S.typeLine(sk, t)).join(' | ');
    if (!S.ELECTRICAL_SKINS[sk]) T.expect(!ELECTRIC.test(words), sk + ': no electric word in its table');
    T.expect(!/!/.test(words), sk + ': no exclamation marks');
  }
  T.expect(S.skinWords('nonsense') === S.SKIN_WORDS.electric && S.skinWords('__proto__') === S.SKIN_WORDS.electric, 'an unknown skin reads as electric');
  T.expect(S.SKIN_WORDS.car && S.skinWords('car').meter === 'multimeter' && S.ELECTRICAL_SKINS.car, 'the car skin is registered and counts as electrical');
}

/* ---------- Call your shot ---------- */
{
  const SC = require('../src/signal-content.js');
  const truth = (j, G, a) => { const T0 = j.C.hyps[j.C.trueH].sig[G.cfg * j.C.n + a.p]; return a.k === 'meter' ? S.lvl(T0) : T0; };
  const tests = U => Number((/<b>(\d+)<\/b><span>tests?<\/span>/.exec(U.html()) || [])[1]);
  // Take reading a with a call: 'right', 'wrong' or 'none'. The engine game G follows along.
  function called(U, j, G, a, how) {
    const v = truth(j, G, a);
    pick(U, 'p' + a.p);
    U.click('sig-' + a.k);
    if (how === 'none') U.click('sig-call-none');
    else if (a.k === 'meter') U.click('sig-call-level', { v: how === 'right' ? v : (v + 1) % 4 });
    else {
      const lv = how === 'right' ? S.lvl(v) : (S.lvl(v) + 1) % 4;
      U.click('sig-call-level', { v: lv });
      if (lv > 0) U.click('sig-call-shape', { v: how === 'right' ? S.shp(v) : S.shp(v) });
    }
    return S.act(G, a);
  }
  // These checks play early Academy lessons, which hide Call your shot until its own lesson (sigCallTaught): here it is
  // taught from the start, and the hiding is checked at the end of this block.
  const U = boot({ ext: 'sigCallTaught = function () { return true; };' });
  {
    const V = boot({ store: { 'kaput.v1': JSON.stringify({ x: { signal: { call: 1 } } }) } });
    V.click('acad-lesson', { i: '0' });
    V.expect(!/id="sig-call"/.test(V.html()), 'lesson 1 neither shows Call your shot nor asks for calls');
    V.click('sig-sel', { s: 'p6' }); V.expect(!/What do you expect here/.test(V.html()), 'and picking a part asks nothing');
  }
  U.hash('#service');
  U.expect(/<input type="checkbox" id="sig-call-pref">/.test(U.html()) && U.html().includes('Call your shot'), 'the list has a Call your shot toggle, off at first');
  // Off: no call row.
  const bm = SC.jobs().find(x => x.id === 'L02'), jm = job(bm.rig);
  U.click('sig-job', { set: 'basics', id: 'b-meter' });
  U.expect(/<input type="checkbox" id="sig-call">/.test(U.html()), 'the ticket has the toggle, off');
  pick(U, 'p1'); U.click('sig-meter');
  U.expect(!U.has('sig-call-level') && tests(U) === 1 && !/What do you expect here/.test(U.html()), 'toggled off: the reading is taken at once, no call row');
  U.expect(!/You called|No call\./.test(U.html()), 'toggled off: the log says nothing about calls');
  U.click('sig-leave'); U.hash('#service');
  // On, from the list: saved.
  U.change('sig-call-pref', { checked: true });
  U.expect(U.saved().x.signal.call === 1 && /id="sig-call-pref" checked/.test(U.html()), 'turning it on is saved');
  U.click('sig-job', { set: 'basics', id: 'b-meter' });
  U.expect(/id="sig-call" checked/.test(U.html()), 'the job starts with it on');
  pick(U, 'p1'); U.click('sig-meter');
  let h = U.html();
  U.expect(h.includes('What do you expect here?') && (h.match(/data-act="sig-call-level"/g) || []).length === 4 && U.has('sig-call-none') && !U.has('sig-call-shape'), 'a meter call offers the four levels and No idea');
  U.expect(['no voltage', 'low voltage', 'normal voltage', 'high voltage'].every(w => h.includes(cap(w))), 'in the skin\'s words');
  U.expect(tests(U) === 0 && !U.html().includes('chip-read'), 'the call costs nothing and the reading waits');
  U.expect(!/should|healthy|expected/i.test(visible2(h)), 'the call row never says what to call');
  U.key('Escape');
  U.expect(!U.has('sig-call-level') && tests(U) === 0 && sel(U) === 'p1', 'Escape closes the call row, nothing spent');
  // Keyboard: 1 to 4 pick a level, 0 is no idea.
  const G1 = S.newGame(jm.C);
  U.click('sig-meter');
  U.key(String(truth(jm, G1, { k: 'meter', p: 1 }) + 1));
  S.act(G1, { k: 'meter', p: 1 });
  U.expect(tests(U) === 1 && /Meter on <b>Cord<\/b>: [a-z ]+\. You called [a-z ]+: <b class="sig-call-ok">right<\/b>\./.test(U.html()), 'a key picks the level, the reading is taken, the log says right');
  pick(U, 'p0'); U.click('sig-meter'); U.key('0'); S.act(G1, { k: 'meter', p: 0 });
  U.expect(tests(U) === 2 && /Meter on <b>Battery<\/b>: [a-z ]+\. No call\./.test(U.html()), '0 is no idea: the reading is taken, no call');
  pick(U, 'p0'); U.click('sig-scope');
  h = U.html();
  U.expect((h.match(/data-act="sig-call-shape"/g) || []).length === 6 && (h.match(/data-act="sig-call-level"/g) || []).length === 4, 'a scope call has a level row and a pattern row');
  U.click('sig-call-level', { v: 2 });
  U.expect(tests(U) === 2 && /data-act="sig-call-level" data-v="2" aria-pressed="true"/.test(U.html()), 'a level alone waits for the pattern');
  U.click('sig-call-shape', { v: 3 });
  S.act(G1, { k: 'scope', p: 0 });
  U.expect(tests(U) === 4 && /Scope on <b>Battery<\/b>: [^.]+\. You called normal voltage, ripple: <b class="sig-call-miss">wrong<\/b>\./.test(U.html()), 'level and pattern take the scope reading, the log says wrong');
  doAct(U, { k: 'fix', p: jm.cul.p, mode: jm.cul.mode });
  h = U.html();
  U.expect(h.includes('Called 1 of 2 readings right.') && h.includes('1 reading was taken with no call.'), 'the result counts calls made and right ones');
  U.expect(!h.includes('Every call right'), 'no fourth mark with a wrong call');
  U.expect(!(U.saved().x.signal.jobs['L02'] || {}).mark, 'and none saved');
  U.click('sig-leave');
  // Every call right, at par: the fourth mark.
  function playCalled(id, setId, how, extra) {
    const jb = SC.jobs().find(x => x.id === id), j = job(jb.rig), G = S.newGame(j.C);
    U.hash('#service');
    U.click('sig-job', { set: setId, id });
    const line = j.v.line.slice();
    if (extra) line.unshift(extra);
    line.forEach((a, n) => { if (a.k === 'meter' || a.k === 'scope') called(U, j, G, a, typeof how === 'function' ? how(n) : how); else { doAct(U, a); S.act(G, a); } });
    doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
    return j;
  }
  for (const [id, setId] of [['L02', 'academy'], ['f-water', 'field'], ['f-backup', 'field']]) {
    const j = playCalled(id, setId, 'right'), reads = j.v.line.filter(a => a.k === 'meter' || a.k === 'scope').length;
    h = U.html();
    U.expect(stamp(U) === 'Proven' && reads > 0, id + ': proven along par with calls');
    U.expect(h.includes('Called ' + reads + ' of ' + reads + (reads === 1 ? ' reading' : ' readings') + ' right.'), id + ': every call counted right');
    U.expect(/<\/p><span class="sig-mark"><svg[^>]*>[\s\S]*?<\/svg>Every call right<\/span><\/div>/.test(h), id + ': the fourth mark sits next to the stars');
    U.expect(/★★★/.test(h.replace(/<\/?b[^>]*>/g, '')) && U.saved().x.signal.jobs[id].mark === 1 && U.saved().x.signal.jobs[id].cm === reads && U.saved().x.signal.jobs[id].cr === reads, id + ': saved with the best result');
    U.sane('mark ' + id);
    U.click('sig-leave'); U.hash('#jobs-' + setId);
    if (setId !== 'academy') U.expect(new RegExp('data-id="' + id + '"><span class="row-title">[^<]*</span><span class="row-desc">[^<]*</span><span class="row-meta"><span class="stars" role="img" aria-label="3 of 3 stars">★★★<i></i></span><span class="sig-mark small">').test(U.html()), id + ': the list shows the mark');
  }
  // Not deserved: one no idea; over par with every call right; a later worse run keeps the mark.
  {
    const j = playCalled('f-water', 'field', n => (n === 0 ? 'none' : 'right'));
    U.expect(stamp(U) === 'Proven' && !U.html().includes('Every call right'), 'a reading with no call: no fourth mark');
    U.click('sig-leave');
    const pts = S.expected(j.C).points.filter(p => S.canProbe(S.newGame(j.C), p) && !j.v.line.some(a => a.p === p));
    playCalled('f-water', 'field', 'right', { k: 'meter', p: pts[0] });
    U.expect(stamp(U) === 'Proven' && !U.html().includes('Every call right') && /Called \d+ of \d+ readings right\./.test(U.html()), 'every call right but over par: no fourth mark');
    U.expect(U.saved().x.signal.jobs['f-water'].mark === 1, 'a worse run keeps the mark already earned');
    U.click('sig-leave');
  }
  {
    // A hunch with every call right earns nothing either: a job whose first reading on the par line leaves doubt.
    const jb = SC.jobs().find(x => {
      if (!x.rig) return false;                              // the call-your-shot board needs a flat rig
      const y = job(x.rig), f = y.v.line.find(a => a.k === 'meter' || a.k === 'scope');
      if (!f || !y.cul) return false;                        // needs a fault to fix on a hunch
      y.v.line.slice(0, y.v.line.indexOf(f) + 1).forEach(a => S.act(y.G, a));
      return y.G.H.length > 1;
    });
    const j = job(jb.rig), G = S.newGame(j.C), setId = SC.sets().find(s => s.jobs.includes(jb)).id;
    U.hash('#service'); U.click('sig-job', { set: setId, id: jb.id });
    const first = j.v.line.find(a => a.k === 'meter' || a.k === 'scope');
    j.v.line.slice(0, j.v.line.indexOf(first)).forEach(a => { doAct(U, a); S.act(G, a); });
    called(U, j, G, first, 'right');
    if (j.C.modOf[j.cul.p] >= 0 && !((G.opn >> j.C.modOf[j.cul.p]) & 1)) doAct(U, { k: 'open', m: j.C.modOf[j.cul.p] });
    doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
    U.expect(stamp(U) !== 'Proven' && !U.html().includes('Every call right'), 'not proven: no fourth mark, got ' + stamp(U));
    U.click('sig-leave');
  }
  // Toggled off on the ticket mid-job: the row closes and later readings are plain.
  U.click('sig-job', { set: 'basics', id: 'b-scope' });
  pick(U, 'p2'); U.click('sig-meter');
  U.expect(U.has('sig-call-level'), 'the row is open');
  U.change('sig-call', { checked: false });
  U.expect(!U.has('sig-call-level') && U.saved().x.signal.call === 0, 'toggled off on the ticket: the row closes, the choice is saved');
  U.click('sig-meter');
  U.expect(tests(U) === 1 && !U.has('sig-call-level'), 'and the reading is taken at once');
  U.click('sig-leave');
  U.change('sig-call-pref', { checked: true });
  // Saved data survives a reload.
  const R = boot({ store: { 'kaput.v1': U.store['kaput.v1'] }, ext: 'sigCallTaught = function () { return true; };' });
  R.hash('#service');
  R.expect(/id="sig-call-pref" checked/.test(R.html()), 'after a reload: the toggle is back');
  R.hash('#jobs-field');
  R.expect((R.html().match(/class="sig-mark small"/g) || []).length === 2 && R.saved().x.signal.jobs.L02.mark === 1, 'after a reload: the marks are back (two field jobs on their page, and the lesson), got ' + (R.html().match(/class="sig-mark small"/g) || []).length + ' ' + JSON.stringify(R.saved().x.signal.jobs));
  R.hash('#service');
  R.click('sig-job', { set: 'basics', id: 'b-meter' });
  R.expect(/id="sig-call" checked/.test(R.html()), 'after a reload: jobs start with calls on');
  R.sane('reload');
}
// Hostile saved shapes for calls and marks.
{
  const shapes = [{ call: 'yes', jobs: { 'f-water': { stars: 3, verdict: 'proven', mark: 'x', cm: -1, cr: 99 } } },
    { call: [1], jobs: { 'f-water': { stars: 3, verdict: 'proven', mark: 2, cm: 'many', cr: {} } } },
    { call: true, jobs: { 'f-water': { stars: 3, verdict: 'proven', mark: true, cm: 4, cr: 9 } } },
    { call: { valueOf: 1 }, jobs: { 'f-water': { mark: 1, cm: 1e12, cr: 1e12 } }, daily: { x: { mark: 1 } } }];
  shapes.forEach((x, n) => {
    const U = boot({ store: { 'kaput.v1': JSON.stringify({ x: { signal: x } }) } });
    U.hash('#jobs-field');
    U.sane('hostile calls ' + n);
    const marks = (U.html().match(/class="sig-mark small"/g) || []).length;
    U.hash('#service');
    const on = /id="sig-call-pref" checked/.test(U.html());
    U.expect(marks === (n >= 2 ? 1 : 0), 'hostile calls ' + n + ': a mark only from a true or 1, got ' + marks);
    U.expect(on === (n === 2), 'hostile calls ' + n + ': the toggle only from a true or 1');
    U.click('sig-job', { set: 'basics', id: 'b-meter' });
    const j = job(SC_jobs('L02').rig);
    j.v.line.forEach(a => { pick(U, 'p' + a.p); U.click('sig-' + a.k); if (U.has('sig-call-none')) U.click('sig-call-none'); });
    doAct(U, { k: 'fix', p: j.cul.p, mode: j.cul.mode });
    U.expect(stamp(U) === 'Proven', 'hostile calls ' + n + ': the job plays');
    const r = U.saved().x.signal.jobs['L02'];
    U.expect(r && r.cr <= r.cm && r.cm < 1e6 && (r.mark === 0 || r.mark === 1) && (U.saved().x.signal.call === 0 || U.saved().x.signal.call === 1), 'hostile calls ' + n + ': saved clean');
    U.sane('hostile calls result ' + n);
  });
}
function SC_jobs(id) { return require('../src/signal-content.js').jobs().find(x => x.id === id); }
function visible2(h) { return h.replace(/<[^>]*>/g, ' '); }

T.done('service jobs');
