/* sound-check: measures every voice of the synth (src/synth.js) without a speaker. Paste into the browser console on
   the built page (dist/kaput.local.html), or send the file's text to the browser pane's javascript tool with
   `await ` in front. It renders each voice into an offline audio context, before the limiter, and reports:
     d      the length the voice claims, in seconds
     peak   the loudest sample (1 is full scale)
     rms    the level while it sounds
     end    when the last audible sample falls
     hz     a rough pitch (zero crossings), to tell voices apart
   and flags a voice that is silent, clips, holds a bad sample, runs past what it claims, or sits outside the house
   level (peak 0.04 to 0.4; the probe tick, heard most often, is the quietest on purpose). Reading-driven voices are played at a normal reading (code 16). It cannot say whether
   a sound is pleasant: only that it is there, level with the others, and ends.
   Result: a text summary, one line per voice, problems first. The page's own audio is left pointing at the offline
   context, so reload the page afterwards. */
(async function () {
  var KY = window.KaputSynth, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!KY || !OAC) return 'sound-check: no synth or no offline audio here';
  var LO = 0.04, HI = 0.4, rows = [], bad = [];
  async function one(name) {
    var sr = 44100, off = new OAC(1, sr * 3, sr), first = true, make = off.createGain.bind(off);
    off.createGain = function () { var g = make(); if (first) { first = false; g.connect(off.destination); } return g; };   // the synth's master
    KY._use(off); KY.gate(function () { return true; });
    var d = KY.play(name, 16), x = (await off.startRendering()).getChannelData(0);
    var peak = 0, on = -1, last = 0, zc = 0, nan = 0, i;
    for (i = 0; i < x.length; i++) {
      var v = x[i], a = Math.abs(v);
      if (v !== v) nan++;
      if (a > peak) peak = a;
      if (a > 0.003) { last = i; if (on < 0) on = i; }
      if (i && (x[i - 1] < 0) !== (v < 0)) zc++;
    }
    var n = Math.max(1, last - Math.max(0, on)), s = 0;
    for (i = Math.max(0, on); i <= last; i++) s += x[i] * x[i];
    var r = { name: name, d: d, peak: peak, rms: Math.sqrt(s / n), end: last / sr, hz: Math.round(zc / 2 / (n / sr)) }, why = [];
    if (nan) why.push('bad samples');
    if (!d) why.push('did not play');
    else if (peak < 0.003) why.push('silent');
    else {
      if (peak >= 0.98) why.push('clips');
      if (peak < LO) why.push('too quiet');
      if (peak > HI) why.push('too loud');
      if (r.end > d + 0.08) why.push('runs past its length');
    }
    if (d > KY.MAX_DUR) why.push('longer than the limit');
    r.why = why.join(', ');
    return r;
  }
  var names = KY.voices();
  for (var k = 0; k < names.length; k++) { var r = await one(names[k]); rows.push(r); if (r.why) bad.push(r); }
  function line(r) { return r.name + '  d ' + r.d.toFixed(2) + '  peak ' + r.peak.toFixed(2) + '  rms ' + r.rms.toFixed(3) + '  end ' + r.end.toFixed(2) + '  ~' + r.hz + ' Hz' + (r.why ? '  <- ' + r.why : ''); }
  var peaks = rows.filter(function (r) { return r.peak > 0.003; }).map(function (r) { return r.peak; });
  var out = ['sound-check: ' + rows.length + ' voices, ' + bad.length + ' problems. Peak ' + Math.min.apply(null, peaks).toFixed(2) + ' to ' + Math.max.apply(null, peaks).toFixed(2) + '.'];
  bad.forEach(function (r) { out.push('PROBLEM ' + line(r)); });
  rows.forEach(function (r) { if (!r.why) out.push(line(r)); });
  try { console.table(rows); } catch (e) { /* no console */ }
  return out.join('\n');
})();
