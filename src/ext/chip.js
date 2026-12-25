/* chip: the game's own chiptune music, played by a small synth on the Web Audio context, never a file. A trial beside
   the recorded tracks: the Music style setting (save.x.ui.musicStyle, 'chip' or anything else for recorded) picks it,
   and music.js plays a chip player in place of an audio element. Songs are data in chip-songs.js.

   SONG FORMAT (CHIP_SONGS[id])
     bpm, swing         tempo; swing delays every odd 16th by that fraction of a step (0.2 is a lazy hip-hop feel)
     order, loop        the section names in play order; after the last, play goes back to order[loop]
     sec[name]          a section: chords, one string per bar ('Am', or 'Am F' for two chords in the bar), and the parts
                        below; like: 'B' copies section B and overrides what it sets
     drums              16 steps a bar: k kick, s snare, g ghost snare, h hat, o open hat, K kick+hat, S snare+hat,
                        x kick+snare, C crash+kick, t tom, c clap, z shaker, r rimshot, . nothing
     bass               16 steps a bar from the chord: R root, O octave, 5 fifth, 3 third, 7 seventh, L fifth below,
                        4 fourth, 6 sixth, 9 ninth (up an octave), b a step below the root, v a half step below,
                        - stop, . hold
     arp                16 steps a bar: x next note (arpMode 'up' climbs the chord over two octaves, 'down' falls,
                        'updown' climbs and falls; 'fast' trills the whole chord, the old chip trick for a chord on
                        one voice), - stop, . hold
     stab               16 steps a bar: x the whole chord, - stop, . hold
     lead               the tune: 'E5:3 ~G5:2 r:4', a note and its length in steps, ~ slides into it, r rests;
                        it must fill the section exactly
     voice settings     bassV, arpV, stabV, leadV: { wave: p12, p25, p50 (pulse widths), tri, saw, square, sine;
                        lp (a lowpass), env (the lowpass opens to this and closes), dec (decay), sus, unison (cents) }
     mix, echo, lofi    channel levels; echo [steps, feedback, wet] on lead and arp; lofi a lowpass on the whole mix
     wobble, crackle    a slow tape pitch drift in cents; vinyl crackle level
     level              a loudness trim found by measuring (1 by default): songs are levelled to the recordings
     pump               0 to 0.8: every kick ducks everything but the drums by that much (the house pump)

   A SONG IS CHECKED, not trusted: a bar that is not 16 steps, an unknown chord or a lead that does not fill its
   section throws in chipCompile, and test/smoke-chip.js compiles every song. */
var CHIP_LOOK = 0.2, CHIP_TICK = 25;
var CHIP_NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
var CHIP_QUAL = {
  '': [0, 4, 7], m: [0, 3, 7], '5': [0, 7, 12], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  '9': [0, 4, 7, 10, 14], m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], m11: [0, 3, 7, 10, 14, 17],
  '13': [0, 4, 10, 14, 21], '7#9': [0, 4, 7, 10, 15], sus2: [0, 2, 7], sus4: [0, 5, 7], add9: [0, 4, 7, 14], dim: [0, 3, 6]
};
function chipAcc(a) { return a === '#' ? 1 : a === 'b' ? -1 : 0; }
function chipMidi(s) {
  var m = /^([A-G])([#b]?)(\d)$/.exec(s);
  return m ? 12 * (+m[3] + 1) + CHIP_NOTE[m[1].toLowerCase()] + chipAcc(m[2]) : NaN;
}
function chipHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function chipChord(s) {
  var m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(String(s));
  if (!m || !Object.prototype.hasOwnProperty.call(CHIP_QUAL, m[3])) return null;
  var pc = (CHIP_NOTE[m[1].toLowerCase()] + chipAcc(m[2]) + 12) % 12;
  return { name: s, pc: pc, iv: CHIP_QUAL[m[3]], bass: m[4] ? (CHIP_NOTE[m[4].toLowerCase()] + chipAcc(m[5]) + 12) % 12 : pc };
}
// The note of pitch class pc at or just above lo.
function chipNear(pc, lo) { return lo + (((pc - lo) % 12) + 12) % 12; }
function chipBar(tpl, i) {
  var s = String(Array.isArray(tpl) ? tpl[i % tpl.length] : tpl).replace(/[\s|]/g, '');
  if (s.length !== 16) throw new Error('chip: a bar needs 16 steps, got "' + s + '"');
  return s;
}
function chipSection(song, name) {
  var s = song.sec[name];
  if (!s) throw new Error('chip: no section ' + name);
  if (s.like) { var b = chipSection(song, s.like), o = {}; Object.keys(b).forEach(function (k) { o[k] = b[k]; }); Object.keys(s).forEach(function (k) { if (k !== 'like') o[k] = s[k]; }); return o; }
  return s;
}

// A song as a list of timed events: { s: step, d: steps, ch, c (the step's letter), n (a note) or ns (notes) }.
function chipCompile(song) {
  var ev = [], step = 0, loopAt = -1, arpK = 0, arpLast = '';
  var lo = { bass: song.bassLo || 33, arp: song.arpLo || 57, stab: song.stabLo || 52 };
  song.order.forEach(function (name, oi) {
    if (oi === song.loop) loopAt = step;
    var sec = chipSection(song, name), bars = sec.chords.length;
    var chords = sec.chords.map(function (bar) {
      return String(bar).trim().split(/\s+/).map(function (c) { var ch = chipChord(c); if (!ch) throw new Error('chip: unknown chord ' + c); return ch; });
    });
    for (var b = 0; b < bars; b++) {
      ['drums', 'bass', 'arp', 'stab'].forEach(function (chn) {
        if (!sec[chn]) return;
        var t = chipBar(sec[chn], b);
        for (var j = 0; j < 16; j++) {
          var c = t[j];
          if (c === '.') continue;
          var e = { s: step + b * 16 + j, end: step + bars * 16, ch: chn, c: c }, cs = chords[b], ch = cs[Math.min(cs.length - 1, Math.floor(j * cs.length / 16))];
          if (chn === 'bass' && c !== '-') {
            var r = chipNear(ch.bass, lo.bass), third = ch.iv[1], sev = ch.iv[3] && ch.iv[3] < 12 ? ch.iv[3] : 10;
            var add = { R: 0, O: 12, 5: 7, 3: third, 7: sev, 4: 5, 6: 9, 9: 14, L: -5, b: -2, v: -1 }[c];
            if (add === undefined) throw new Error('chip: bass letter ' + c);
            e.n = r + add;
          } else if (chn === 'arp' && c !== '-') {
            var root = chipNear(ch.pc, lo.arp), tones = ch.iv.map(function (i) { return root + i; });
            if ((sec.arpMode || song.arpMode) === 'fast') e.ns = tones;
            else {
              if (ch.name !== arpLast) { arpK = 0; arpLast = ch.name; }
              var mode = sec.arpMode || song.arpMode || 'up', up = tones.concat(tones.map(function (n) { return n + 12; }));
              if (mode === 'down') up = up.slice().reverse();
              else if (mode === 'updown') up = up.concat(up.slice(1, -1).reverse());
              e.n = up[arpK++ % up.length];
            }
          } else if (chn === 'stab' && c !== '-') {
            var sr = chipNear(ch.pc, lo.stab);
            e.ns = ch.iv.map(function (i) { return sr + i; });
          } else if (chn === 'drums' && !/^[ksghoKSxCtczr]$/.test(c)) throw new Error('chip: drum letter ' + c);
          ev.push(e);
        }
      });
    }
    if (sec.lead) {
      var at = step, shift = sec.leadShift || 0;
      String(sec.lead).split(/[\s|]+/).forEach(function (tok) {
        if (!tok) return;
        var m = /^(~?)(r|[A-G][#b]?\d):(\d+)$/.exec(tok);
        if (!m) throw new Error('chip: lead token ' + tok);
        var d = +m[3];
        if (m[2] !== 'r') ev.push({ s: at, d: d, ch: 'lead', n: chipMidi(m[2]) + shift, slide: !!m[1] });
        at += d;
      });
      if (at - step !== bars * 16) throw new Error('chip: lead of ' + name + ' fills ' + (at - step) + ' steps, not ' + bars * 16);
    }
    step += bars * 16;
  });
  if (loopAt < 0 || loopAt >= step) throw new Error('chip: the loop must start at a section');
  // A held note lasts until the next step its part names (its next note or a stop), and never past its section.
  ['bass', 'arp', 'stab'].forEach(function (chn) {
    var list = ev.filter(function (e) { return e.ch === chn; });
    list.forEach(function (e, i) { e.d = Math.min(i + 1 < list.length ? list[i + 1].s : step, e.end) - e.s; });
  });
  ev = ev.filter(function (e) { return e.c !== '-'; });
  ev.forEach(function (e, i) { e.i = i; });
  ev.sort(function (a, b) { return a.s - b.s || a.i - b.i; });
  var loopIdx = 0;
  while (loopIdx < ev.length && ev[loopIdx].s < loopAt) loopIdx++;
  if (loopIdx >= ev.length) throw new Error('chip: nothing to loop');
  return { ev: ev, steps: step, loopAt: loopAt, loopIdx: loopIdx };
}

/* ---------- sound ---------- */
var chipKit = { ctx: null, waves: null, noise: null };
function chipKitFor(c) {
  if (chipKit.ctx === c) return chipKit;
  chipKit = { ctx: c, waves: {}, noise: null };
  [['p12', 0.125], ['p25', 0.25], ['p50', 0.5]].forEach(function (w) {
    var n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (var k = 1; k < n; k++) re[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * w[1]);
    try { chipKit.waves[w[0]] = c.createPeriodicWave(re, im); } catch (e) { /* falls back to square */ }
  });
  var len = c.sampleRate || 44100, b = c.createBuffer(1, len, len), d = b.getChannelData(0), s = 777;
  for (var i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }
  chipKit.noise = b;
  return chipKit;
}
function chipOsc(c, wave) {
  var o = c.createOscillator(), w = chipKitFor(c).waves[wave];
  if (w) o.setPeriodicWave(w);
  else o.type = /^(sine|square|sawtooth|triangle)$/.test(wave) ? wave : wave === 'tri' ? 'triangle' : wave === 'saw' ? 'sawtooth' : 'square';
  return o;
}
// One pitched note: wave, envelope, an optional lowpass that can open and close, vibrato, a slide and tape wobble.
function chipTone(c, g, out, f, t, dur, peak, v, opt) {
  v = v || {}; opt = opt || {};
  var a = v.a || 0.004, r = v.r || 0.05, end = t + dur;
  var vg = c.createGain();
  vg.gain.setValueAtTime(0, t);
  vg.gain.linearRampToValueAtTime(peak, t + a);
  if (v.dec) vg.gain.setTargetAtTime(peak * (v.sus === undefined ? 0 : v.sus), t + a, v.dec);
  vg.gain.setTargetAtTime(0, end, r / 3);
  var into = vg;
  if (v.lp) {
    var fl = c.createBiquadFilter();
    fl.type = 'lowpass'; fl.Q.value = v.q || 1;
    if (v.env) { fl.frequency.setValueAtTime(v.env, t); fl.frequency.setTargetAtTime(v.lp, t + 0.005, v.envT || 0.06); }
    else fl.frequency.value = v.lp;
    fl.connect(vg); into = fl;
  }
  vg.connect(out);
  var oscs = [chipOsc(c, v.wave || 'p50')];
  if (v.unison) { var o2 = chipOsc(c, v.wave || 'p50'); o2.detune.value = v.unison; oscs[0].detune.value = -v.unison; oscs.push(o2); }
  oscs.forEach(function (o) {
    if (opt.from) { o.frequency.setValueAtTime(opt.from, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07); }
    else o.frequency.setValueAtTime(f, t);
    if (v.vib && dur > 0.25) {
      var l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.6;
      lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.16); lg.gain.linearRampToValueAtTime(f * v.vib, t + 0.4);
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(end + r);
    }
    if (g.wob) { try { g.wob.connect(o.detune); o.onended = function () { try { g.wob.disconnect(o.detune); } catch (e) { /* gone */ } }; } catch (e) { /* no wobble */ } }
    o.connect(into); o.start(t); o.stop(end + r + 0.05);
  });
}
function chipHiss(c, out, t, dur, peak, type, f, q) {
  var src = c.createBufferSource(), fl = c.createBiquadFilter(), vg = c.createGain();
  src.buffer = chipKitFor(c).noise; src.loop = true;
  fl.type = type; fl.frequency.value = f; fl.Q.value = q || 0.7;
  vg.gain.setValueAtTime(peak, t); vg.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(fl); fl.connect(vg); vg.connect(out);
  src.start(t, (t * 7.3) % 0.8); src.stop(t + dur + 0.02);
}
function chipThump(c, out, t, f0, f1, dur, peak, wave) {
  var o = c.createOscillator(), vg = c.createGain();
  o.type = wave || 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.5);
  vg.gain.setValueAtTime(peak, t); vg.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(vg); vg.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function chipDrum(c, out, k, t) {
  if (/[kKxC]/.test(k)) { chipThump(c, out, t, 160, 44, 0.3, 1); chipHiss(c, out, t, 0.012, 0.25, 'highpass', 2500); }
  if (/[sSx]/.test(k)) { chipHiss(c, out, t, 0.17, 0.75, 'bandpass', 1900, 0.6); chipThump(c, out, t, 210, 150, 0.09, 0.4, 'triangle'); }
  if (k === 'g') chipHiss(c, out, t, 0.07, 0.16, 'bandpass', 2200, 0.6);
  if (/[hKS]/.test(k)) chipHiss(c, out, t, 0.035, 0.22, 'highpass', 7500);
  if (k === 'o') chipHiss(c, out, t, 0.22, 0.2, 'highpass', 7000);
  if (k === 'C') chipHiss(c, out, t, 1.4, 0.3, 'highpass', 4200);
  if (k === 't') chipThump(c, out, t, 190, 95, 0.26, 0.7, 'triangle');
  if (k === 'c') { for (var i = 0; i < 3; i++) chipHiss(c, out, t + i * 0.011, i < 2 ? 0.012 : 0.14, 0.5, 'bandpass', 1250, 1.2); }
  if (k === 'z') chipHiss(c, out, t, 0.05, 0.12, 'highpass', 9500);
  if (k === 'r') { chipThump(c, out, t, 820, 760, 0.035, 0.35, 'triangle'); chipHiss(c, out, t, 0.02, 0.3, 'bandpass', 3200, 2); }
}
function chipPlayEv(c, g, song, e, t, sd) {
  var dur = e.d * sd;
  if (e.ch === 'drums') {
    chipDrum(c, g.ch.drums, e.c, t);
    if (g.pump && /[kKxC]/.test(e.c)) { var pg = g.pump.gain; pg.cancelScheduledValues(t); pg.setValueAtTime(1 - song.pump, t); pg.setTargetAtTime(1, t + 0.02, 0.09); }
  }
  else if (e.ch === 'bass') chipTone(c, g, g.ch.bass, chipHz(e.n), t, dur * 0.9, 1, song.bassV || { wave: 'tri' });
  else if (e.ch === 'stab') {
    var sv = song.stabV || { wave: 'p25', dec: 0.12, sus: 0.2 };
    e.ns.forEach(function (n) { chipTone(c, g, g.ch.stab, chipHz(n), t, dur * 0.95, 1 / e.ns.length * 1.6, sv); });
  } else if (e.ch === 'arp') {
    var av = song.arpV || { wave: 'p12' };
    if (e.ns) {                                   // the whole chord trilled on one voice, a note every third of a step
      var q = sd / 3, n = Math.max(1, Math.floor(dur / q));
      for (var i = 0; i < n; i++) chipTone(c, g, g.ch.arp, chipHz(e.ns[i % e.ns.length]), t + i * q, q * 0.98, 1, { wave: av.wave, a: 0.002, r: 0.01, lp: av.lp });
    } else chipTone(c, g, g.ch.arp, chipHz(e.n), t, Math.min(dur, sd) * 0.85, 1, av);
  } else if (e.ch === 'lead') {
    var f = chipHz(e.n), lv = song.leadV || { wave: 'p25', vib: 0.006, sus: 0.75, dec: 0.2 };
    chipTone(c, g, g.ch.lead, f, t, dur * 0.94, 1, lv, { from: e.slide && g.lastLead ? g.lastLead : 0 });
    g.lastLead = f;
  }
}

// The graph for one playing: parts into a bus, an echo on lead and arp, the song's lofi filter, a gentle limiter,
// and `out`, whose gain music.js fades.
function chipGraph(c, song, sd, out) {
  var g = { ch: {}, stop: [] };
  var bus = c.createGain(), lp = c.createBiquadFilter(), comp = c.createDynamicsCompressor();
  bus.gain.value = 0.8;
  lp.type = 'lowpass'; lp.frequency.value = song.lofi || 16000; lp.Q.value = 0.4;
  comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  // trim: the recordings measure about 0.14 RMS; a chip song measured 0.25 to 0.32 before the trim.
  var trim = c.createGain();
  trim.gain.value = 0.52 * (song.level > 0 && song.level < 4 ? song.level : 1);
  bus.connect(lp); lp.connect(comp); comp.connect(trim); trim.connect(out);
  g.bus = bus; g.comp = comp;
  var send = null;
  if (song.echo) {
    var dl = c.createDelay(2), fb = c.createGain(), ef = c.createBiquadFilter(), wet = c.createGain();
    send = c.createGain();
    dl.delayTime.value = Math.min(1.9, song.echo[0] * sd); fb.gain.value = song.echo[1]; wet.gain.value = song.echo[2];
    ef.type = 'lowpass'; ef.frequency.value = 2600;
    send.connect(dl); dl.connect(ef); ef.connect(fb); fb.connect(dl); ef.connect(wet); wet.connect(bus);
  }
  var mix = song.mix || {}, into = bus;
  if (song.pump) { g.pump = c.createGain(); g.pump.gain.value = 1; g.pump.connect(bus); }
  ['drums', 'bass', 'arp', 'stab', 'lead'].forEach(function (chn) {
    var cg = c.createGain();
    cg.gain.value = mix[chn] !== undefined ? mix[chn] : { drums: 0.8, bass: 0.5, arp: 0.14, stab: 0.16, lead: 0.24 }[chn];
    cg.connect(chn === 'drums' || !g.pump ? into : g.pump);
    if (send && (chn === 'lead' || chn === 'arp')) cg.connect(send);
    g.ch[chn] = cg;
  });
  if (song.wobble) {
    var lfo = c.createOscillator(), wg = c.createGain();
    lfo.frequency.value = 0.45; wg.gain.value = song.wobble;
    lfo.connect(wg); lfo.start(); g.wob = wg; g.stop.push(lfo);
  }
  if (song.crackle) {
    var len = (c.sampleRate || 44100) * 3, b = c.createBuffer(1, len, c.sampleRate || 44100), d = b.getChannelData(0), s = 4242;
    for (var i = 0; i < len; i++) { s = (s * 16807) % 2147483647; var r = s / 2147483647; d[i] = r < 0.0004 ? (r * 5000 - 1) : r > 0.9985 ? (r - 0.9985) * 300 - 0.2 : 0; }
    var src = c.createBufferSource(), hp = c.createBiquadFilter(), cg2 = c.createGain();
    src.buffer = b; src.loop = true; hp.type = 'highpass'; hp.frequency.value = 1200; cg2.gain.value = song.crackle;
    src.connect(hp); hp.connect(cg2); cg2.connect(comp); src.start(); g.stop.push(src);
  }
  return g;
}
// Schedules every event from step s0 up to s1 straight onto a context: for an offline render (a listening check).
function chipRender(c, id, seconds) {
  var song = CHIP_SONGS[id], score = chipCompile(song), sd = 15 / song.bpm, sw = (song.swing || 0) * sd;
  var out = c.createGain(); out.gain.value = 1; out.connect(c.destination);
  var g = chipGraph(c, song, sd, out), base = 0.05, i = 0;
  for (var guard = 0; guard < 200000; guard++) {
    if (i >= score.ev.length) { base += (score.steps - score.loopAt) * sd; i = score.loopIdx; }
    var e = score.ev[i], t = base + e.s * sd + (e.s % 2 ? sw : 0);
    if (t > seconds) break;
    chipPlayEv(c, g, song, e, t, sd); i++;
  }
}

function chipCan(c) { return !!(c && typeof c.createPeriodicWave === 'function' && typeof c.createOscillator === 'function' && typeof CHIP_SONGS === 'object'); }
function chipSongFor(id) { return Object.prototype.hasOwnProperty.call(CHIP_SONGS, id) ? id : 'main'; }
var chipScores = {};
function chipScore(name) { return chipScores[name] || (chipScores[name] = chipCompile(CHIP_SONGS[name])); }

/* A player shaped like the audio element music.js drives: play(), pause(), paused, currentTime (seconds into the song,
   for resuming), and __musGain, the gain music.js fades. Notes are scheduled a fifth of a second ahead on a timer. */
function chipPlayer(c, id, pos) {
  var name = chipSongFor(id), song = CHIP_SONGS[name], score;
  try { score = chipScore(name); } catch (e) { return null; }
  var sd = 15 / song.bpm, sw = (song.swing || 0) * sd, loopLen = score.steps - score.loopAt;
  var out = c.createGain();
  out.gain.value = 0; out.connect(c.destination);
  var g = null, timer = 0, idx = 0, base = 0, looped = 0, held = Math.max(0, +pos || 0);
  function wrap(st) { return st < score.steps ? st : score.loopAt + (st - score.loopAt) % loopLen; }
  function at(s) { return base + s * sd + (s % 2 ? sw : 0); }
  function tick() {
    if (p.paused || !g) return;
    var now = c.currentTime, until = now + CHIP_LOOK;
    for (var guard = 0; guard < 600; guard++) {
      if (idx >= score.ev.length) { base += loopLen * sd; idx = score.loopIdx; looped = 1; }
      var e = score.ev[idx], t = at(e.s);
      if (t > until) break;
      if (t >= now - 0.03) { try { chipPlayEv(c, g, song, e, t, sd); } catch (err) { /* one note lost */ } }
      idx++;
    }
    timer = setTimeout(tick, CHIP_TICK);
  }
  var p = {
    paused: true, src: 'chip:' + name, song: name, volume: 1, __musGain: out, __musSrc: null,
    play: function () {
      if (!p.paused) return Promise.resolve();
      p.paused = false;
      try {
        g = chipGraph(c, song, sd, out);
        var st = wrap(held / sd);
        base = c.currentTime + 0.08 - st * sd;
        looped = 0;
        idx = 0; while (idx < score.ev.length && score.ev[idx].s < st) idx++;
        tick();
      } catch (e) { p.paused = true; }
      return Promise.resolve();
    },
    pause: function () {
      if (p.paused) return;
      held = p.currentTime;
      p.paused = true;
      clearTimeout(timer);
      if (g) { try { g.bus.disconnect(); g.comp.disconnect(); } catch (e) { /* gone */ } g.stop.forEach(function (n) { try { n.stop(); } catch (e) { /* gone */ } }); }
      g = null;
    },
    load: function () {},
    addEventListener: function () {},
    removeAttribute: function (n) { if (n === 'src') p.src = ''; }
  };
  Object.defineProperty(p, 'currentTime', {
    get: function () {
      if (p.paused) return held;
      var st = (c.currentTime - base) / sd;
      // tick moves base on by a loop as soon as the last note is scheduled, a moment before the loop point is reached:
      // until then the song is still in the end of the loop it is leaving.
      if (looped && st < score.loopAt) st += loopLen;
      return st < 0 ? held : wrap(st) * sd;
    },
    set: function (v) { if (isFinite(v) && v >= 0 && p.paused) held = +v; }
  });
  return p;
}
