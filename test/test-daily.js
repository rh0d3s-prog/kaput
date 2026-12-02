/* Levels 3 and 4 of generateSystem, the interest measures, the level 3 and 4 story, and the trade daily (src/blocks.js).
   - levels 3 and 4: every seed gives a fair rig (validate ok) that round-trips through its share code, deterministic;
     par in the level's range, exactness, red herrings and the careless-to-par bill ratio asserted as minimum shares,
     each measure recomputed here from the engine (the loudest free symptom, the careless line's bill);
   - the story: never names the culprit part or its mode, and every symptom (and every "looks fine") it states is true
     at the start, checked against the engine's free readings;
   - dailyJob: bad keys, the weekday levels, determinism, the choice (the candidate whose careless bill beats its par
     bill most, ties to the first), and the pin: test/fixtures/garage-daily.json holds the encode2 code's hash of every
     Garage daily from 2026-12-01 to 2027-12-31 (the whole code on a few fixed dates). Every day here is checked only
     with 'all'; the everyday run checks the fixed dates and a sample.
   Usage: node test/test-daily.js [seeds per level, default 10] [all]
          node test/test-daily.js --write-fixture   (adds missing days; never changes a day already in it) */
'use strict';
const fs = require('fs'), path = require('path');
const S = require('../src/signal.js');
const K = require('../src/blocks.js');
const FIX = path.join(__dirname, 'fixtures', 'garage-daily.json');
const FIXED = ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-06', '2027-03-17', '2027-07-02', '2027-12-31'];
function keyOf(d) { return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }
function allDays() { const out = []; for (let d = new Date(Date.UTC(2026, 11, 1)); d <= new Date(Date.UTC(2027, 11, 31)); d.setUTCDate(d.getUTCDate() + 1)) out.push(keyOf(d)); return out; }

if (process.argv[2] === '--write-fixture') {
  const fx = fs.existsSync(FIX) ? JSON.parse(fs.readFileSync(FIX, 'utf8')) : { note: '', days: {} };
  fx.note = 'Garage daily jobs (KaputBlocks.dailyJob(car, key), version ' + K.DAILY_VERSION + ') by date: level and hashStr of the encode2 code (the whole code on a few fixed dates). Days are only ever added, never changed.';
  let added = 0;
  for (const k of allDays()) {
    if (fx.days[k]) continue;
    const j = K.dailyJob('car', k), code = S.encode2(j.rig);
    fx.days[k] = FIXED.includes(k) ? { level: j.level, version: j.version, hash: K.hashStr(code), code } : { level: j.level, version: j.version, hash: K.hashStr(code) };
    added++;
  }
  fs.writeFileSync(FIX, JSON.stringify(fx, null, 1) + '\n');
  console.log('added', added, 'days');
  process.exit(0);
}

const PER = +process.argv[2] || 10, ALL = process.argv.includes('all');
let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; if (fails <= 40) console.log('  FAIL: ' + msg); } }
const T0 = Date.now(), rows = [];
const lc = s => s.length > 1 && /[A-Z]/.test(s.charAt(1)) && s.charAt(1) === s.charAt(1).toUpperCase() ? s : s.charAt(0).toLowerCase() + s.slice(1);
const plural = nm => /[^s]s$/.test(nm);

/* ---------- independent measures ---------- */
function loud(a, h) { return a === h ? 0 : a === 0 ? 10 : 2 * Math.abs((a >> 1) - (h >> 1)) + ((a & 1) !== (h & 1) ? 1 : 0); }
// The free readings at the start, from a game, against the healthy system's.
function start(C) {
  const G = S.newGame(C), r = S.readings(G), b = C.cfg0 * C.n;
  return r.free.map(f => ({ p: f.p, now: f.coarse, was: S.coarse(C.healthy[b + f.p]) }));
}
function holds(C, m, p) { return m >= 0 && !!((C.mods[m].mask >> p) & 1); }
function checkInterest(g, tag) {
  const C = g.v.C, I = g.interest, cul = S.culprit(C);
  if (C.inspect) { ok(I === null, tag + ': an inspection has no careless line'); return null; }
  const fr = start(C).filter(x => x.now !== x.was);
  const sy = K.symptoms(C);
  ok(sy.length > 0, tag + ': something shows at the start');
  // Readings-only rigs: the loudest symptom is the loudest free reading (senses can only add to it).
  if (!C.senses && fr.length) {
    const top = fr.slice().sort((u, v) => (loud(v.now, v.was) - loud(u.now, u.was)) || (u.p - v.p))[0];
    ok(sy[0].p === top.p, tag + ': the loudest symptom is the loudest free reading');
  }
  const p = sy[0].p, red = !!cul && cul.p !== p && !holds(C, C.modOf[p], cul.p);
  ok(I.loud === p && I.redHerring === red, tag + ': red herring measured (' + I.redHerring + ')');
  ok(I.naive.line[0].k === 'meter' && I.naive.line[0].p === p, tag + ': the careless line meters the loudest symptom first');
  const B = S.billOf(C, I.naive.line);
  ok(B.total === I.naive.total && B.solved, tag + ': the careless line is billed as played and ends the job');
  ok(I.parTotal === g.v.parBill.total, tag + ': the par bill is validate\'s');
  return I;
}
function checkStory(rig, C, tag) {
  const st = rig.story, low = st.toLowerCase(), cul = S.culprit(C);
  ok(typeof st === 'string' && st.length > 0 && st.length <= S.LIMITS2.story, tag + ': a story within the limit');
  if (C.inspect) { ok(/check/.test(st), tag + ': an inspection says it is a check'); return; }
  if (cul) {
    ok(low.indexOf(rig.parts[cul.p].n.toLowerCase()) < 0, tag + ': the story does not name the culprit (' + rig.parts[cul.p].n + '): ' + st);
    const words = [S.MODES[cul.mode], S.modeName(rig.skin, cul.mode), S.modePast(rig.skin, cul.mode)].filter(Boolean).map(w => w.toLowerCase());
    words.forEach(w => ok(!new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(low), tag + ': the story does not name the mode (' + w + '): ' + st));
  }
  // Every free part the story names: what it says is what the part shows at the start.
  const W = K.STORY_WORDS, fr = start(C), sense = {};
  if (C.senses) K.symptoms(C).filter(x => x.s).forEach(x => { sense[x.p] = sense[x.p] || []; sense[x.p].push(x); });
  let named = 0;
  for (const f of fr) {
    const nm = rig.parts[f.p].n, at = st.indexOf('the ' + lc(nm) + ' ') >= 0 ? st.indexOf('the ' + lc(nm) + ' ') : st.indexOf('The ' + lc(nm) + ' ');
    if (at < 0) continue;
    named++;
    const rest = st.slice(at + 4 + nm.length + 1), many = plural(nm);
    const kind = rig.skin !== 'car' ? 'other' : rig.parts[f.p].t === 'meter' ? 'gauge' : /lamp|light/i.test(nm) ? 'lamp' : 'motor';
    const fine = W.fine[kind][many ? 1 : 0], said = Object.keys(W[kind]).map(k => [+k, W[kind][k][many ? 1 : 0]]).filter(x => rest.startsWith(x[1]));
    const sounds = (sense[f.p] || []).map(x => (W.sense[x.s][x.now] || [])[many ? 1 : 0]).filter(Boolean);
    if (rest.startsWith(fine)) ok(f.now === f.was, tag + ': ' + nm + ' is said to be fine and is: ' + st);
    else if (said.length) ok(said.some(x => x[0] === f.now && f.now !== f.was), tag + ': what the story says of ' + nm + ' is true at the start: ' + st);
    else ok(sounds.some(w => rest.startsWith(w)), tag + ': ' + nm + ' is named with a true symptom: ' + st);
  }
  ok(named > 0 || /^One of the/.test(st), tag + ': the story names what shows: ' + st);
}

/* ---------- levels 3 and 4 ---------- */
const TRADES = [['car', PER], ['home', Math.max(3, PER >> 2)], ['network', Math.max(3, PER >> 2)]];
const stories = [];
for (const [trade, n] of TRADES) for (const level of [3, 4]) {
  const L = K.BIG[level], pars = {}, tw = {};
  let good = 0, exact = 0, inRange = 0, red = 0, nonInsp = 0, ratios = [], worst = 0, t0 = Date.now(), lvOk = 0;
  for (let s = 0; s < n; s++) {
    const seed = 31000 + level * 1000 + s, tag = trade + ' L' + level + ' seed ' + seed, t1 = Date.now();
    const g = K.generateSystem(trade, seed, level);
    worst = Math.max(worst, Date.now() - t1);
    ok(g.ok, tag + ': generated');
    if (!g.ok) continue;
    if (g.level === level) lvOk++;
    const v = S.validate(g.rig, 200000);
    ok(v.ok, tag + ': fair (' + (v.errors || [])[0] + ')');
    if (!v.ok) continue;
    good++;
    ok(v.par === g.v.par, tag + ': the same par with a bigger budget (' + v.par + ' vs ' + g.v.par + ')');
    if (v.exact) exact++;
    const lo = L.par[0] - (g.twist === 'senses' ? 1 : 0);
    if (v.par >= lo && v.par <= L.par[1]) inRange++;
    pars[v.par] = (pars[v.par] || 0) + 1;
    tw[g.twist || 'plain'] = (tw[g.twist || 'plain'] || 0) + 1;
    const code = S.encode2(g.rig);
    ok(JSON.stringify(S.decode2(code)) === JSON.stringify(S.sanitize2(g.rig)), tag + ': share code round trip');
    if (s < 2) ok(JSON.stringify(K.generateSystem(trade, seed, level)) === JSON.stringify(g), tag + ': deterministic');
    const I = checkInterest(g, tag);
    if (I) { nonInsp++; if (I.redHerring) red++; if (I.ratio) ratios.push(I.ratio); }
    if (g.twist === 'inspect') ok(g.rig.inspect === 1 && g.rig.limit && g.rig.limit.min >= v.needMin, tag + ': an inspection with a time limit that leaves room');
    if (g.twist === 'comeback' && g.rig.kills) ok(v.ok, tag + ': comeback links accepted');
    if (g.level >= 3) checkStory(g.rig, v.C, tag);     // a fallback to level 2 keeps the level 2 story
    if (s < 3 && trade === 'car') stories.push('L' + level + ' ' + (g.twist || 'plain') + ' par ' + v.par + ': ' + g.rig.story + ' [' + (g.fault ? g.fault.words : 'healthy') + ']');
  }
  ratios.sort((a, b) => a - b);
  const med = ratios.length ? ratios[ratios.length >> 1] : 0;
  ok(good === n, trade + ' L' + level + ': every seed fair (' + good + '/' + n + ')');
  ok(exact === good, trade + ' L' + level + ': every par exact (' + exact + '/' + good + ')');
  if (trade === 'car') {
    ok(lvOk === n, 'car L' + level + ': every seed made at its level (' + lvOk + '/' + n + ')');
    ok(inRange >= 0.8 * good, 'car L' + level + ': at least 80% in the par range (' + inRange + '/' + good + ')');
    ok(red >= 0.6 * nonInsp, 'car L' + level + ': at least 60% have a red herring (' + red + '/' + nonInsp + ')');
    ok(med >= L.ratio, 'car L' + level + ': median careless-to-par bill ratio at least ' + L.ratio + ' (' + med + ')');
    ok(ratios.filter(r => r >= 1.5).length >= 0.6 * ratios.length, 'car L' + level + ': at least 60% with the careless bill 1.5 times par or more');
  }
  rows.push(trade + ' L' + level + ': ' + good + '/' + n + ' fair, ' + exact + ' exact, ' + inRange + ' in range; par ' + Object.keys(pars).sort((a, b) => a - b).map(p => p + ':' + pars[p]).join(' ') +
    '; red herring ' + red + '/' + nonInsp + '; ratio min ' + (ratios[0] || '-') + ' median ' + med + '; ' + JSON.stringify(tw) + '; ' + ((Date.now() - t0) / n).toFixed(0) + ' ms each, worst ' + worst + ' ms');
}
// Levels 0 to 2 keep the old story.
{
  const g = K.generateSystem('car', 7, 2);
  ok(g.rig.story === K.draftStory(g.v.C), 'level 2 keeps the first-draft story');
}

/* ---------- the daily ---------- */
['', '2026-13-01', '2026-02-30', '26-12-01', null, 20261201].forEach(k => ok(K.dailyJob('car', k) === null, 'a bad key gives no daily: ' + k));
ok(K.DAILY_VERSION === 1, 'daily version 1');
// 2026-12-07 is a Monday.
const week = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'], wantL = [2, 2, 3, 3, 4, 4, 4];
const td = Date.now();
week.forEach((k, i) => {
  const j = K.dailyJob('car', k);
  ok(j && j.level === wantL[i] && j.version === 1 && j.key === k && j.trade === 'car', k + ': level ' + wantL[i] + ', version 1, the key');
  ok(S.validate(j.rig, 200000).ok, k + ': the daily is fair');
  if (i === 0 || i === 2 || i === 5) {
    ok(S.encode2(K.dailyJob('car', k).rig) === S.encode2(j.rig), k + ': deterministic');
    // The choice, recomputed: the candidate whose careless bill beats its par bill most, ties to the first.
    const seed = K.hashStr('kaput-car-daily-' + k);
    let best = null;
    for (let c = 0; c < K.DAILY_K; c++) {
      const g = K.generateSystem('car', K.hashStr('choose:' + seed + ':' + c), wantL[i]);
      const I = g.interest !== undefined ? g.interest : K.interest(g.rig, g.v), gain = I && I.naive ? I.naive.total - I.parTotal : 0;
      if (!best || gain > best.gain) best = { gain, c, code: S.encode2(g.rig) };
    }
    ok(best.c === j.index && best.code === S.encode2(j.rig) && best.gain === j.gain, k + ': the chosen candidate has the biggest careless gain (' + j.gain + ')');
  }
});
ok(K.dailyJob('home', '2026-12-09') && K.dailyJob('home', '2026-12-09').trade === 'home', 'other trades have a daily too');
const weekMs = Date.now() - td;

/* ---------- the pin ---------- */
const fx = JSON.parse(fs.readFileSync(FIX, 'utf8')), days = allDays();
ok(days.every(k => fx.days[k]), 'the fixture holds every day from 2026-12-01 to 2027-12-31');
const sample = ALL ? days : days.filter((k, i) => FIXED.includes(k) || i % 37 === 5);
let pinned = 0;
const tp = Date.now();
for (const k of sample) {
  const f = fx.days[k];
  if (!f) continue;
  const j = K.dailyJob('car', k), code = S.encode2(j.rig);
  ok(j.level === f.level && j.version === f.version && K.hashStr(code) === f.hash, k + ': the Garage daily is the pinned one');
  if (f.code) ok(code === f.code, k + ': the whole code is the pinned one');
  pinned++;
}
FIXED.forEach(k => ok(fx.days[k] && fx.days[k].code, k + ': a fixed date keeps its whole code'));
const levels = {};
days.forEach(k => { const l = fx.days[k] && fx.days[k].level; levels[l] = (levels[l] || 0) + 1; });

stories.forEach(s => console.log('  ' + s));
rows.forEach(r => console.log('  ' + r));
console.log('  daily: a week in ' + weekMs + ' ms; pinned days checked ' + pinned + '/' + days.length + ' in ' + ((Date.now() - tp) / 1000).toFixed(1) + ' s; fixture levels ' + JSON.stringify(levels));
console.log('test-daily: ' + checks + ' checks, ' + (fails ? fails + ' FAILED' : 'all passed') + ' (' + ((Date.now() - T0) / 1000).toFixed(1) + ' s)');
process.exit(fails ? 1 : 0);
