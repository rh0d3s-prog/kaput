/* Kaput synth: every sound in the game is a formula, never a recorded file. Built on the browser's Web Audio API,
   with no library. Runs in the browser (window.KaputSynth) and loads in Node (module.exports), where there is no
   audio and play() does nothing, so the pure parts (params, beats) can be tested.

   VOICES. A voice is a function (k, out, t, p) that schedules sound from time t into node `out` and returns how
   long it lasts in seconds. k is the kit of building blocks below. p is the voice's parameters: for a reading it is
   params(code), for a game sound it is {}. Register more with addVoice(name, fn); a trade adds its own voices.

   READINGS DRIVE SOUND. params(code) turns a signal code (level * 8 + shape, as src/signal.js defines it) into
   speed, pitch, loudness and texture, so one voice covers every fault: a weak starter cranks slower and lower,
   a gappy one drops beats, a noisy one hisses. play(voice, code) plays a voice for a reading.

   SAFETY. Nothing plays until gate() says yes (the player's sound setting), and audio only starts after a tap, as
   browsers require. Every voice goes through a limiter, and a voice may last at most MAX_DUR seconds.

   This is the first, plain version. Voices can be made richer at any time without touching the rest of the game. */
(function (root) {
  'use strict';

  var MAX_DUR = 2.5;
  var ctx = null, master = null, noiseBuf = null, gateFn = function () { return true; }, volume = 0.8;

  /* ---------- pure: from a reading to sound parameters ---------- */
  // Mirrors the code layout in src/signal.js: level = code >> 3 (0 none .. 3 high), shape = code & 7
  // (0 steady, 1 clock, 2 rounded, 3 noisy, 4 gappy, 5 slow).
  var SPEED = [0, 0.6, 1, 1.25], PITCH = [0, 0.82, 1, 1.15], GAIN = [0, 0.6, 1, 1.15];
  function params(code) {
    code = code | 0;
    var level = Math.max(0, Math.min(3, code >> 3)), shape = level ? (code & 7) : 0;
    if (shape > 5) shape = 0;
    return {
      level: level,
      shape: shape,
      on: level > 0,
      speed: SPEED[level] * (shape === 5 ? 0.55 : 1),
      pitch: PITCH[level],
      gain: GAIN[level],
      noise: shape === 3 ? 0.6 : 0,              // hiss or buzz riding on the sound
      gaps: shape === 4,                         // beats go missing
      soft: shape === 2 ? 0.45 : 1               // rounded: edges softened (a lower filter)
    };
  }
  // Beat times for a rhythmic voice: `rate` beats a second for `dur` seconds. When gappy, a fixed pattern drops
  // beats (no randomness, so a sound is the same every time and tests can pin it).
  var DROP = [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0];
  function beats(rate, dur, gappy) {
    var out = [], n = Math.max(0, Math.floor(rate * dur));
    for (var i = 0; i < n && i < 200; i++) if (!(gappy && DROP[i % DROP.length])) out.push(i / rate);
    return out;
  }

  /* ---------- audio, only in a browser ---------- */
  function audio() {
    if (ctx) return ctx;
    var AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    try {
      ctx = new AC();
      var lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.15;
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(lim);
      lim.connect(ctx.destination);
    } catch (e) { ctx = null; master = null; }
    return ctx;
  }
  function noise() {
    if (noiseBuf) return noiseBuf;
    var len = ctx.sampleRate, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), s = 22222;
    for (var i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; }   // seeded white noise
    noiseBuf = b;
    return b;
  }

  /* ---------- the kit: building blocks a voice is made of ---------- */
  // env: a gain node that rises to `peak` in `a` seconds and dies away over `d`.
  function env(t, a, d, peak, out) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(out);
    return g;
  }
  // tone: an oscillator of `type` at `f` Hz (gliding to opt.to), shaped by env. Returns the oscillator.
  function tone(type, f, t, dur, peak, out, opt) {
    opt = opt || {};
    var o = ctx.createOscillator(), g = env(t, opt.a || 0.008, dur, peak, out);
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + dur);
    if (opt.vib) {                                         // vibrato: [rate Hz, depth Hz]
      var l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = opt.vib[0]; lg.gain.value = opt.vib[1];
      l.connect(lg); lg.connect(o.frequency);
      l.start(t); l.stop(t + dur + 0.1);
    }
    o.connect(g);
    o.start(t); o.stop(t + (opt.a || 0.008) + dur + 0.05);
    return o;
  }
  // hiss: filtered noise ('lowpass', 'highpass' or 'bandpass' at `f` Hz), shaped by env.
  function hiss(kind, f, t, dur, peak, out, opt) {
    opt = opt || {};
    var src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = env(t, opt.a || 0.004, dur, peak, out);
    src.buffer = noise();
    src.loop = true;
    flt.type = kind; flt.frequency.value = f; flt.Q.value = opt.q || 1;
    src.connect(flt); flt.connect(g);
    src.start(t, (t * 7.3) % 0.9); src.stop(t + (opt.a || 0.004) + dur + 0.05);
    return src;
  }
  function chord(type, fs, step, dur, peak, t, out) {
    for (var i = 0; i < fs.length; i++) tone(type, fs[i], t + i * step, dur, peak, out);
    return step * fs.length + dur;
  }
  var kit = { env: env, tone: tone, hiss: hiss, chord: chord, beats: beats };

  /* ---------- voices ---------- */
  var VOICES = {
    // Game sounds. probe, flip, wrong, proven and hunch replace the five beeps the game had before.
    probe: function (k, out, t) { k.tone('square', 920, t, 0.05, 0.05, out); return 0.1; },
    flip: function (k, out, t) { k.hiss('bandpass', 2400, t, 0.03, 0.25, out, { q: 3 }); k.tone('square', 210, t, 0.03, 0.05, out); k.tone('square', 320, t + 0.035, 0.03, 0.05, out); return 0.12; },
    wrong: function (k, out, t) { k.tone('sawtooth', 150, t, 0.16, 0.08, out, { to: 90 }); k.hiss('lowpass', 300, t, 0.12, 0.3, out); return 0.3; },
    proven: function (k, out, t) { var d = k.chord('triangle', [523, 659, 784, 1047], 0.085, 0.15, 0.1, t, out); k.hiss('lowpass', 180, t + 0.36, 0.08, 0.7, out); return d + 0.1; },
    hunch: function (k, out, t) { return k.chord('triangle', [523, 622], 0.11, 0.18, 0.09, t, out); },
    open: function (k, out, t) {                                     // screws turning, then the panel lifting off
      for (var i = 0; i < 3; i++) k.hiss('bandpass', 3200, t + i * 0.07, 0.03, 0.3, out, { q: 6 });
      k.hiss('lowpass', 900, t + 0.24, 0.16, 0.35, out);
      return 0.45;
    },
    swap: function (k, out, t) {                                     // a box set down, then the till
      k.hiss('lowpass', 220, t, 0.12, 0.8, out); k.tone('sine', 70, t, 0.12, 0.12, out, { to: 45 });
      VOICES.till(k, out, t + 0.18);
      return 0.6;
    },
    till: function (k, out, t) { k.tone('triangle', 2093, t, 0.25, 0.06, out); k.tone('triangle', 2637, t + 0.06, 0.3, 0.05, out); return 0.4; },
    stamp: function (k, out, t) { k.hiss('lowpass', 160, t, 0.09, 0.9, out); k.tone('sine', 90, t, 0.1, 0.15, out, { to: 50 }); return 0.2; },
    phone: function (k, out, t) {                                    // a comeback: two short rings
      for (var r = 0; r < 2; r++) for (var i = 0; i < 8; i++) {
        var at = t + r * 0.55 + i * 0.05;
        k.tone('sine', 1300, at, 0.04, 0.05, out); k.tone('sine', 1700, at, 0.04, 0.04, out);
      }
      return 1.0;
    },
    chime: function (k, out, t) { return k.chord('sine', [784, 1175, 1568], 0.07, 0.4, 0.07, t, out); },

    // Car voices, driven by a reading (p = params(code)).
    crank: function (k, out, t, p) {                                 // a starter motor turning the engine over
      if (!p.on) return 0;                                           // nothing reaches it: silence
      var dur = 1.2, rate = 7 * p.speed, bs = k.beats(rate, dur, p.gaps), cut = 500 * p.pitch * p.soft;
      for (var i = 0; i < bs.length; i++) {
        k.hiss('lowpass', cut, t + bs[i], 0.09 / p.speed, 0.55 * p.gain, out);
        k.tone('sawtooth', 55 * p.pitch, t + bs[i], 0.07 / p.speed, 0.08 * p.gain, out, { to: 40 * p.pitch });
      }
      k.tone('sawtooth', 160 * p.pitch, t, dur, 0.03 * p.gain, out, { to: 130 * p.pitch });   // the motor's whine
      if (p.noise) k.hiss('highpass', 4000, t, dur, 0.1 * p.noise, out);
      return dur + 0.1;
    },
    click: function (k, out, t, p) {                                 // a solenoid clicking: no power to turn the motor
      var n = p && p.level === 1 ? 6 : 1;                            // weak: click-click-click; none: one click
      for (var i = 0; i < n; i++) k.hiss('highpass', 2500, t + i * 0.12, 0.02, 0.25, out);
      return 0.12 * n + 0.05;
    },
    idle: function (k, out, t, p) {                                  // an engine running; gappy is a misfire
      if (!p.on) return 0;
      var dur = 1.5, rate = 14 * p.speed, bs = k.beats(rate, dur, p.gaps);
      for (var i = 0; i < bs.length; i++) k.hiss('lowpass', 260 * p.pitch * p.soft, t + bs[i], 0.06, 0.4 * p.gain, out);
      k.tone('sawtooth', 28 * p.speed * p.pitch, t, dur, 0.05 * p.gain, out);
      if (p.noise) k.hiss('bandpass', 1800, t, dur, 0.08 * p.noise, out, { q: 2 });
      return dur + 0.1;
    },
    squeal: function (k, out, t, p) {                                // a slipping belt
      if (!p.on) return 0;
      k.tone('sine', 2600 * p.pitch, t, 0.9, 0.08 * p.gain, out, { a: 0.05, vib: [7, 60] });
      if (p.gaps) k.tone('sine', 2900 * p.pitch, t + 0.4, 0.3, 0.06, out);
      return 1.0;
    },
    wiper: function (k, out, t, p) {                                 // a wiper motor: a whirr, and a thunk at each end of the sweep
      if (!p.on) return 0;
      var dur = 1.6, bs = k.beats(2.5 * p.speed, dur, p.gaps);
      for (var i = 0; i < bs.length; i++) {
        k.tone('sawtooth', 90 * p.pitch, t + bs[i], 0.3 / p.speed, 0.025 * p.gain, out, { a: 0.05, to: 70 * p.pitch });
        k.hiss('lowpass', 500, t + bs[i] + 0.3 / p.speed, 0.05, 0.4 * p.gain, out);
      }
      return dur + 0.1;
    },
    fan: function (k, out, t, p) {                                   // a radiator fan: rushing air with a blade hum
      if (!p.on) return 0;
      var dur = 1.4;
      k.hiss('bandpass', 700 * p.pitch * p.soft, t, dur, 0.35 * p.gain, out, { a: 0.25, q: 0.7 });
      k.tone('triangle', 120 * p.speed * p.pitch, t, dur, 0.03 * p.gain, out, { a: 0.25 });
      if (p.gaps) for (var i = 0; i < 4; i++) k.hiss('lowpass', 300, t + 0.3 * i + 0.15, 0.04, 0.4, out);
      return dur + 0.1;
    },
    radio: function (k, out, t, p) {                                 // a car radio playing a short tune; quieter when the feed is low
      if (!p.on) return 0;
      var notes = [392, 440, 494, 587, 494, 440], bs = k.beats(5, 1.2, p.gaps);
      for (var i = 0; i < bs.length; i++) k.tone('triangle', notes[i % notes.length] * (p.level === 1 ? 0.99 : 1), t + bs[i], 0.16, 0.09 * p.gain * p.gain, out);
      if (p.noise || p.level === 1) k.hiss('bandpass', 3000, t, 1.2, 0.05, out, { q: 0.8 });   // static
      return 1.3;
    },
    hum: function (k, out, t, p) {                                   // an electrical hum: louder when the supply is bad
      if (!p.on) return 0;
      k.tone('sine', 100, t, 1.0, 0.05 * p.gain, out, { a: 0.1 });
      k.tone('sine', 200, t, 1.0, 0.02 * p.gain, out, { a: 0.1 });
      if (p.noise) k.tone('sawtooth', 100, t, 1.0, 0.02 * p.noise, out, { a: 0.1 });   // a buzz
      return 1.1;
    }
  };

  /* ---------- shop sounds ---------- */
  // Every shop belongs to a sound family. A family has a sting (played once as a job's board opens) and a win (the
  // same sting, quieter, under a rising fanfare in the family's own tone, ending on the stamp). The game picks the
  // family (src/ext/feel.js); voices are named 'sting-<family>' and 'win-<family>'.
  var FAMILY = {
    engine: { wave: 'sawtooth', root: 196, sting: function (k, out, t) {            // a starter turning, then the engine catching
      for (var i = 0; i < 4; i++) { k.hiss('lowpass', 460, t + i * 0.11, 0.07, 0.5, out); k.tone('sawtooth', 55, t + i * 0.11, 0.06, 0.07, out, { to: 42 }); }
      k.tone('sawtooth', 62, t + 0.46, 0.6, 0.07, out, { to: 96, a: 0.05 }); k.hiss('lowpass', 320, t + 0.46, 0.55, 0.35, out, { a: 0.05 });
      return 1.15; } },
    water: { wave: 'sine', root: 330, sting: function (k, out, t) {                 // a tap squeaks open, three drips
      k.tone('sine', 1700, t, 0.09, 0.03, out, { to: 1250 });
      [0.24, 0.5, 0.84].forEach(function (d, i) { k.tone('sine', 820 + i * 60, t + d, 0.07, 0.09, out, { to: 1500 + i * 90 }); });
      return 1.05; } },
    flame: { wave: 'triangle', root: 294, sting: function (k, out, t) {             // an igniter clicks, the burner lights
      for (var i = 0; i < 3; i++) k.hiss('highpass', 3000, t + i * 0.09, 0.015, 0.45, out);
      k.hiss('bandpass', 520, t + 0.3, 0.6, 0.4, out, { a: 0.08, q: 0.8 }); k.tone('sine', 70, t + 0.3, 0.3, 0.06, out, { to: 110, a: 0.05 });
      return 1.05; } },
    relay: { wave: 'square', root: 262, sting: function (k, out, t) {               // a relay pulls in, the supply hums
      k.hiss('bandpass', 2400, t, 0.03, 0.4, out, { q: 3 }); k.tone('square', 210, t, 0.03, 0.06, out);
      k.tone('sine', 100, t + 0.06, 0.75, 0.06, out, { a: 0.08 }); k.tone('sine', 200, t + 0.06, 0.75, 0.025, out, { a: 0.08 });
      return 0.95; } },
    air: { wave: 'triangle', root: 247, sting: function (k, out, t) {               // a fan spinning up
      k.tone('triangle', 55, t, 0.9, 0.05, out, { to: 150, a: 0.3 }); k.hiss('bandpass', 700, t, 0.9, 0.3, out, { a: 0.45, q: 0.7 });
      return 1.3; } },
    chips: { wave: 'sine', root: 349, sting: function (k, out, t) {                 // a soft power-on chord
      return k.chord('sine', [440, 554, 659], 0.07, 0.45, 0.06, t, out); } },
    logic: { wave: 'square', root: 330, sting: function (k, out, t) {               // four bits clocking through
      [660, 880, 660, 1320].forEach(function (f, i) { k.tone('square', f, t + i * 0.09, 0.05, 0.035, out); });
      return 0.5; } },
    pulse: { wave: 'sine', root: 392, sting: function (k, out, t) {                 // a monitor: two steady beats
      k.tone('sine', 880, t, 0.1, 0.06, out); k.tone('sine', 880, t + 0.5, 0.1, 0.06, out);
      return 0.75; } },
    till: { wave: 'triangle', root: 392, sting: function (k, out, t) {              // a coin and the till
      k.tone('triangle', 3136, t, 0.09, 0.04, out); k.tone('triangle', 2093, t + 0.16, 0.25, 0.06, out); k.tone('triangle', 2637, t + 0.22, 0.3, 0.05, out);
      return 0.65; } },
    keys: { wave: 'triangle', root: 311, sting: function (k, out, t) {              // typewriter keys and the bell
      [0, 0.09, 0.2, 0.27, 0.4].forEach(function (d) { k.hiss('highpass', 2200, t + d, 0.02, 0.4, out); k.tone('square', 300, t + d, 0.015, 0.03, out); });
      k.tone('sine', 2093, t + 0.55, 0.4, 0.05, out);
      return 1.0; } },
    spokes: { wave: 'triangle', root: 370, sting: function (k, out, t) {            // a freewheel ticking faster
      var at = 0;
      for (var i = 0; i < 11; i++) { k.hiss('highpass', 4200, t + at, 0.012, 0.35, out); at += 0.11 - i * 0.007; }
      return 0.95; } },
    turbine: { wave: 'sine', root: 277, sting: function (k, out, t) {               // a turbine winding up, the cabin chime
      k.tone('sine', 300, t, 0.9, 0.03, out, { to: 1100, a: 0.3 }); k.hiss('highpass', 3200, t, 0.9, 0.12, out, { a: 0.5 });
      k.tone('sine', 587, t + 0.95, 0.3, 0.05, out); k.tone('sine', 440, t + 1.2, 0.4, 0.05, out);
      return 1.65; } },
    van: { wave: 'sawtooth', root: 220, sting: function (k, out, t) {               // the van door, then the radio
      k.hiss('lowpass', 200, t, 0.1, 0.8, out); k.tone('sine', 80, t, 0.1, 0.12, out, { to: 50 });
      k.tone('square', 1200, t + 0.3, 0.04, 0.03, out); k.tone('square', 900, t + 0.4, 0.05, 0.03, out);
      return 0.6; } }
  };
  // Levels. The stings are built from different stuff (clicks, hums, chords), so as written they came out up to
  // eighteen times apart in peak. TRIM brings each to about the level of the game's other sounds (peak 0.1 to 0.3,
  // about 0.02 RMS while sounding), measured by rendering every voice offline: tools/sound-check.js.
  var TRIM = { engine: 1.1, water: 1.8, flame: 0.55, relay: 1, air: 0.9, chips: 1.3, logic: 3, pulse: 2.5, till: 2.2, keys: 0.55, spokes: 0.65, turbine: 0.75, van: 1.3 };
  function trimmed(name, out) {
    var g = ctx.createGain();
    g.gain.value = TRIM[name] || 1;
    g.connect(out);
    return g;
  }
  Object.keys(FAMILY).forEach(function (name) {
    var F = FAMILY[name];
    VOICES['sting-' + name] = function (k, out, t) { return F.sting(k, trimmed(name, out), t); };
    VOICES['win-' + name] = function (k, out, t) {
      var under = k.env(t, 0.01, 1.6, 0.45, out), r = F.root, peak = F.wave === 'sine' || F.wave === 'triangle' ? 0.1 : 0.065;
      F.sting(k, trimmed(name, under), t);                                           // the system coming alive, under the fanfare
      [r, r * 1.26, r * 1.5].forEach(function (f, i) { k.tone(F.wave, f, t + 0.3 + i * 0.13, 0.16, peak, out); });
      k.tone(F.wave, r * 2, t + 0.7, 0.5, peak, out); k.tone('sine', r * 3, t + 0.7, 0.4, 0.03, out);
      VOICES.stamp(k, out, t + 0.72);
      return 1.4;
    };
  });
  function families() { return Object.keys(FAMILY); }

  /* ---------- playing ---------- */
  function addVoice(name, fn) {
    if (typeof name !== 'string' || !name || typeof fn !== 'function') throw new Error('a voice needs a name and a function');
    VOICES[name] = fn;
  }
  // play(name) for a game sound, play(name, code) for a voice driven by a reading. Returns the length in seconds,
  // or 0 when nothing played (sound off, no audio here, unknown voice, a hidden page).
  function play(name, code) {
    var v = VOICES[name];
    if (!v || !gateFn()) return 0;
    // A hidden page plays nothing: a timer that fires behind another tab must not wake the suspended context.
    try { if (typeof document !== 'undefined' && document.hidden) return 0; } catch (e) { /* no document here */ }
    var c = audio();
    if (!c) return 0;
    try {
      if (c.state !== 'running' && c.resume) { var rp = c.resume(); if (rp && rp.catch) rp.catch(function () {}); }
      var out = c.createGain();
      out.connect(master);
      var t = c.currentTime + 0.01, d = +v(kit, out, t, code === undefined ? params(16) : params(code)) || 0;
      d = Math.min(MAX_DUR, Math.max(0, d));
      out.gain.setValueAtTime(1, t + d);                             // a hard stop, so no voice can run on
      out.gain.linearRampToValueAtTime(0, t + d + 0.05);
      return d;
    } catch (e) { return 0; }                                        // sound is a courtesy, never an error
  }
  function gate(fn) { if (typeof fn === 'function') gateFn = fn; }
  function setVolume(v) { volume = Math.max(0, Math.min(1, +v || 0)); if (master) master.gain.value = volume; }
  function voices() { return Object.keys(VOICES); }
  // For tests: run every voice against a stand-in audio context.
  function _use(fakeCtx) { ctx = fakeCtx; noiseBuf = null; master = fakeCtx ? fakeCtx.createGain() : null; unlocked = false; }

  /* ---------- phones ----------
     A browser lets a page start audio only inside a tap or a key. On a touch screen pointerdown and touchstart do not
     count; touchend, pointerup and click do. iOS also leaves a context 'suspended' when its first sound came outside a
     tap, and 'interrupted' after a call, an alarm or the app going to the background; it starts again only from a
     tap. So every tap (while sound is wanted) resumes the context, and the first one plays a silent sample, which
     older iOS needs before it will play anything. A hidden page suspends the context so nothing plays behind it. */
  var unlocked = false;
  function unlock() {
    var c = audio();
    if (!c) return false;
    try {
      if (c.state !== 'running' && c.resume) { var p = c.resume(); if (p && p.catch) p.catch(function () {}); }
      if (!unlocked) {
        var s = c.createBufferSource();
        s.buffer = c.createBuffer(1, 1, c.sampleRate || 22050);
        s.connect(c.destination);
        s.start(0);
        unlocked = true;
      }
    } catch (e) { /* sound is a courtesy */ }
    return c.state === 'running';
  }
  function onTap() { if (gateFn()) unlock(); }
  function onVisible() {
    if (!ctx || typeof document === 'undefined') return;
    try {
      if (document.hidden) { if (ctx.state === 'running' && ctx.suspend) ctx.suspend(); }
      else if (gateFn() && ctx.state !== 'running' && ctx.resume) { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
    } catch (e) { /* next tap */ }
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    try {
      ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (t) { document.addEventListener(t, onTap, true); });
      document.addEventListener('visibilitychange', onVisible);
    } catch (e) { /* no document events here */ }
  }
  // iOS 16.4 and later: 'ambient' mixes with the player's own music or podcast instead of stopping it, and follows the
  // ring/silent switch, as games do.
  try { if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { /* older browsers */ }
  // The one context, for music.js to route a track through when the browser will not set an element's volume (iOS).
  function context() { return audio(); }

  var api = { play: play, params: params, beats: beats, addVoice: addVoice, voices: voices, gate: gate,
    setVolume: setVolume, families: families, unlock: unlock, context: context, MAX_DUR: MAX_DUR, _use: _use };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KaputSynth = api;
})(typeof window !== 'undefined' ? window : globalThis);
