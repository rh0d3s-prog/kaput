/* The synth: readings map to sound parameters as documented, gappy beats are fixed, and every voice runs
   against a stand-in audio context for every reading without throwing, within the length limit, scheduling
   nothing in the past and nothing with a bad number. */
'use strict';
const S = require('../src/synth.js');
const SIG = require('../src/signal.js');
let fails = 0, checks = 0;
function ok(c, msg) { checks++; if (!c) { fails++; console.log('FAIL ' + msg); } }

/* ---------- params ---------- */
const none = S.params(0), weak = S.params(SIG.SIG(1, 0)), normal = S.params(SIG.SIG(2, 0)), high = S.params(SIG.SIG(3, 0));
ok(!none.on && none.gain === 0, 'none is silent');
ok(weak.on && weak.speed < normal.speed && weak.pitch < normal.pitch && weak.gain < normal.gain, 'weak is slower, lower and quieter than normal');
ok(high.speed > normal.speed && high.pitch > normal.pitch, 'high is faster and higher than normal');
ok(normal.speed === 1 && normal.pitch === 1 && normal.gain === 1 && !normal.gaps && normal.noise === 0, 'normal steady is the baseline');
ok(S.params(SIG.SIG(2, 3)).noise > 0, 'noisy adds noise');
ok(S.params(SIG.SIG(2, 4)).gaps === true, 'gappy drops beats');
ok(S.params(SIG.SIG(2, 5)).speed < 1, 'slow is slower');
ok(S.params(SIG.SIG(2, 2)).soft < 1, 'rounded is softened');
ok(S.params(-5).level === 0 && S.params(999).level === 3 && S.params(7).shape === 0, 'out-of-range codes are clamped');

/* ---------- beats ---------- */
const all = S.beats(10, 1, false), gappy = S.beats(10, 1, true);
ok(all.length === 10 && all[0] === 0 && Math.abs(all[9] - 0.9) < 1e-9, 'ten beats a second for a second');
ok(gappy.length > 0 && gappy.length < all.length, 'gappy drops some beats but not all');
ok(JSON.stringify(gappy) === JSON.stringify(S.beats(10, 1, true)), 'gappy is the same every time');
ok(S.beats(1e6, 10, false).length === 200, 'beats are capped');

/* ---------- no audio here: play is a no-op ---------- */
ok(S.play('probe') === 0, 'no audio context: play returns 0');

/* ---------- a stand-in audio context that checks every scheduled time and value ---------- */
let now = 5, bad = [], maxAt = 0;
function num(v, what) { if (typeof v !== 'number' || !isFinite(v)) bad.push(what + '=' + v); }
function at(t, what) { num(t, what); if (t < now - 1e-9) bad.push(what + ' in the past: ' + t); if (t > maxAt) maxAt = t; }
function param(v) {
  return {
    value: v,
    setValueAtTime(x, t) { num(x, 'set'); at(t, 'set'); },
    linearRampToValueAtTime(x, t) { num(x, 'lin'); at(t, 'lin'); },
    exponentialRampToValueAtTime(x, t) { num(x, 'exp'); if (!(x > 0)) bad.push('exp ramp to ' + x); at(t, 'exp'); }
  };
}
function node(extra) { return Object.assign({ connect() {}, disconnect() {} }, extra); }
const fake = {
  get currentTime() { return now; }, sampleRate: 8000, state: 'running', destination: node(),
  createGain: () => node({ gain: param(1) }),
  createOscillator: () => node({ type: 'sine', frequency: param(440), start(t) { at(t, 'osc start'); }, stop(t) { at(t, 'osc stop'); } }),
  createBufferSource: () => node({ buffer: null, loop: false, start(t, off) { at(t, 'src start'); num(off, 'offset'); }, stop(t) { at(t, 'src stop'); } }),
  createBiquadFilter: () => node({ type: 'lowpass', frequency: param(350), Q: param(1) }),
  createDynamicsCompressor: () => node({ threshold: param(0), knee: param(0), ratio: param(1), attack: param(0), release: param(0) }),
  createBuffer: (ch, len) => { const d = new Float32Array(len); return { getChannelData: () => d }; }
};
S._use(fake);
let on = true;
S.gate(() => on);
ok(S.voices().length >= 16, 'every voice is registered: ' + S.voices().join(', '));
for (const v of S.voices()) for (const code of SIG.CODES) {
  bad = []; maxAt = 0; now += 10;
  let d;
  try { d = S.play(v, code); } catch (e) { bad.push('threw ' + e.message); }
  ok(bad.length === 0, v + ' at code ' + code + ': ' + bad.slice(0, 3).join('; '));
  ok(typeof d === 'number' && d >= 0 && d <= S.MAX_DUR, v + ' at code ' + code + ' lasts ' + d);
  ok(maxAt - now <= S.MAX_DUR + 0.5, v + ' at code ' + code + ' schedules past the limit: ' + (maxAt - now));
}
ok(S.play('probe') > 0, 'a game sound plays');
ok(S.play('no-such-voice') === 0, 'an unknown voice plays nothing');
on = false;
ok(S.play('probe') === 0, 'sound off: nothing plays');
on = true;
S.addVoice('test-beep', (k, out, t) => { k.tone('sine', 440, t, 0.1, 0.1, out); return 99; });
ok(S.play('test-beep') === S.MAX_DUR, 'a voice is cut off at the length limit');
let threw = false; try { S.addVoice('', null); } catch (e) { threw = true; }
ok(threw, 'a voice needs a name and a function');

/* ---------- a hidden page plays nothing, and does not wake a suspended context ---------- */
{
  let resumed = 0;
  fake.state = 'suspended'; fake.resume = () => { resumed++; };
  global.document = { hidden: true };
  now += 10;
  const quiet = S.play('probe');
  ok(quiet === 0 && resumed === 0, 'a hidden page plays nothing and leaves the context asleep: ' + quiet + ', resumed ' + resumed);
  global.document.hidden = false;
  const heard = S.play('probe');
  ok(heard > 0 && resumed === 1, 'the page back in front plays, and wakes the context once: ' + heard + ', resumed ' + resumed);
  delete global.document; delete fake.resume; fake.state = 'running';
}

console.log((fails ? fails + ' of ' : 'all ') + checks + ' synth checks ' + (fails ? 'failed' : 'passed'));
process.exit(fails ? 1 : 0);
