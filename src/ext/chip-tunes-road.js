/* chip tunes, road: the songs for Sprint and the shops that move (format in chip.js, brief in docs/chip-music.md).
     sprint      chip metal breakbeat in E phrygian, 168 bpm, acid 16th bass, saw power stabs, a half-time breakdown
     auto        blues-rock boogie in G minor pentatonic, 122 bpm, shuffled, walking bass, call-and-answer riff, stop-time
     engines     swamp stomp in A mixolydian, 100 bpm, chugging 12.5% pulse, root-fifth bass, slide lead, a near-silent bar
     bikes       pop-punk chip in D lydian, 152 bpm, bouncing bass, open hats, a shouted chorus hook, a half-time drop
     aviation    synthwave in D minor, 114 bpm, half-time drums, rolling saw bass, a wide echoing lead, a drop to nothing
     field       spaghetti-western chip in D phrygian dominant, 98 bpm, a gallop, twangy vibrato lead, a ticking standoff */

CHIP_SONGS.sprint = { level: 0.84,
  bpm: 168, loop: 1,
  order: ['I', 'A', 'B', 'A2', 'Br', 'C', 'B'],
  bassV: { wave: 'square', lp: 700, env: 3400, envT: 0.04, q: 6, a: 0.002, r: 0.02 },
  stabV: { wave: 'saw', lp: 2600, a: 0.002, dec: 0.06, sus: 0.3, r: 0.03, unison: 12 },
  arpV: { wave: 'p12', a: 0.002, r: 0.01, lp: 6000 },
  leadV: { wave: 'p12', vib: 0.01, a: 0.003, dec: 0.2, sus: 0.8, r: 0.04 },
  mix: { drums: 1.3, bass: 0.36, stab: 0.18, arp: 0.12, lead: 0.24 },
  echo: [3, 0.25, 0.2],
  sec: {
    I: {
      chords: ['E5', 'E5', 'E5', 'F5'],
      drums: ['K... K... K... K...', 'K... K... K.K. K.K.', 'K.K. K.K. SsSs SsSs', 'SsSS SsSS SSSS SSSS'],
      bass: ['R... .... R... ....', 'R... .... R... ....', 'RROR RROR RROR RROR', 'RROR RROR RROR RROR']
    },
    A: {
      chords: ['E5', 'E5', 'F5', 'E5', 'E5', 'E5', 'G5', 'F5'],
      drums: ['C.h. S.hk .kK. S.hh', 'K.h. S.hk .kK. S.hh', 'K.h. S.hk .kK. S.hh', 'K.h. S.hk .kK. SgSS',
        'K.h. S.hk .kK. S.hh', 'K.h. S.hk .kK. S.hh', 'K.h. S.hk .kK. S.hh', 'K.hk S.SS SsSS SSSS'],
      bass: 'RROR RROR RROR 5ObR',
      stab: 'x..x ..x. x..x .x..'
    },
    B: {
      chords: ['Em', 'F', 'Em', 'Dm', 'Em', 'F', 'G', 'F'],
      drums: ['C.hg S.hK .KhK S.hg', 'K.hg S.hK .KhK S.hg', 'K.hg S.hK .KhK S.hg', 'K.hg S.hK .KhK SSSS',
        'K.hg S.hK .KhK S.hg', 'K.hg S.hK .KhK S.hg', 'K.hg S.hK .KhK S.hg', 'K.hk S.SS tttt tt.S'],
      bass: 'RROR RROR RROR 5ObR',
      arp: 'xxxx xxxx xxxx xxxx', arpMode: 'down',
      lead: 'E5:2 E5:1 r:1 F5:2 E5:2 B4:2 E5:2 G5:2 F5:2 | A5:3 G5:3 F5:2 E5:2 F5:2 C5:4 |' +
        'E5:2 E5:1 r:1 F5:2 E5:2 B4:2 E5:2 G5:2 B5:2 | A5:3 F5:3 D5:2 r:2 D5:2 E5:2 F5:2 |' +
        'E5:2 E5:1 r:1 F5:2 E5:2 B4:2 E5:2 G5:2 F5:2 | A5:3 C6:3 A5:2 G5:2 F5:2 G5:4 |' +
        'B5:2 B5:1 r:1 D6:2 B5:2 G5:2 A5:2 B5:4 | C6:6 B5:2 A5:2 F5:2 ~E5:4'
    },
    A2: { like: 'A', arp: 'x.x. x.x. x.x. x.x.', arpMode: 'fast' },
    Br: {
      chords: ['C', 'C', 'Dm', 'Dm', 'Em', 'Em', 'F', 'F'],
      drums: ['K... .... S... ....', 'K... .... S... ..k.', 'K... .... S... ....', 'K... ..k. S... k...',
        'K.h. K.h. S.h. K.hk', 'K.h. K.h. S.h. K.hk', 'K.K. K.K. S.S. SsSs', 'SSSS SSSS SSSS SSSS'],
      bass: ['R... .... .... ....', 'R... .... .... ....', 'R... .... .... ....', 'R... .... .... ....',
        'R.R. R.R. R.R. R.R.', 'R.R. R.R. R.R. R.R.', 'RRRR RRRR RRRR RRRR', 'RRRR RRRR RRRR RRRR'],
      arp: 'xxxx xxxx xxxx xxxx', arpMode: 'updown',
      lead: 'r:64 | B4:4 E5:4 G5:4 B5:4 | A5:8 G5:8 | A5:4 C6:4 A5:4 F5:4 | ~G5:16'
    },
    C: {
      chords: ['Am', 'Em', 'F', 'G', 'Am', 'Em', 'F', 'B5'],
      drums: ['C.o. S.oK K.o. S.oo', 'K.o. S.oK K.o. S.oo', 'K.o. S.oK K.o. S.oo', 'K.o. S.oK K.o. SSSS',
        'K.o. S.oK K.o. S.oo', 'K.o. S.oK K.o. S.oo', 'K.o. S.oK K.o. S.oo', 'K.SS SSSS SsSs SSSS'],
      bass: 'R.O. R.OR .RO. R5Ob',
      arp: 'xxxx xxxx xxxx xxxx',
      lead: 'A5:2 r:2 A5:2 C6:2 B5:2 A5:2 E5:4 | G5:2 r:2 G5:2 B5:2 A5:2 G5:2 E5:4 | F5:2 r:2 F5:2 A5:2 C6:4 A5:4 | B5:6 A5:2 G5:4 D5:4 |' +
        'A5:2 r:2 A5:2 C6:2 B5:2 A5:2 E5:4 | G5:2 r:2 G5:2 B5:2 ~E6:8 | C6:4 A5:4 F5:4 C5:4 | F#5:4 ~B5:8 r:4'
    }
  }
};

CHIP_SONGS.auto = { level: 0.79,
  bpm: 122, swing: 0.16, loop: 1,
  order: ['I', 'A', 'B', 'S', 'A'],
  bassV: { wave: 'p50', lp: 900, a: 0.003, dec: 0.2, sus: 0.6, r: 0.04 },
  stabV: { wave: 'p50', lp: 2200, a: 0.002, dec: 0.08, sus: 0.25, r: 0.03 },
  arpV: { wave: 'p25', lp: 4000, a: 0.002, r: 0.02 },
  leadV: { wave: 'p50', vib: 0.009, a: 0.004, dec: 0.3, sus: 0.7, r: 0.05, lp: 3600 },
  mix: { drums: 1.35, bass: 0.36, stab: 0.17, arp: 0.1, lead: 0.25 },
  echo: [1, 0.15, 0.18],
  sec: {
    I: {
      chords: ['G7', 'G7'],
      drums: ['h.h. h.h. h.h. h.h.', 'h.h. h.h. K.K. SSSS'],
      bass: 'R.3. 5.6. 7.6. 5.3.'
    },
    A: {
      chords: ['G7', 'G7', 'G7', 'G7', 'C7', 'C7', 'G7', 'G7', 'D7', 'C7', 'G7', 'D7'],
      drums: ['C.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk SgSS',
        'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk SgSS',
        'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk S.h.', 'K.h. S.hk K.hk S.h.', 'K.hk S.hk SSgS tttt'],
      bass: 'R.3. 5.6. 7.6. 5.3.',
      stab: '.... .... x..x .x..',
      lead: 'G4:2 Bb4:2 C5:1 r:1 Bb4:2 G4:2 F4:2 G4:4 | r:8 D4:2 F4:2 G4:4 |' +
        'G4:2 Bb4:2 C5:1 r:1 Bb4:2 G4:2 F4:2 G4:4 | r:8 Bb4:2 C5:2 ~C#5:2 D5:2 |' +
        'C5:2 Eb5:2 F5:1 r:1 Eb5:2 C5:2 Bb4:2 C5:4 | r:8 G4:2 Bb4:2 C5:4 |' +
        'G4:2 Bb4:2 C5:1 r:1 Bb4:2 G4:2 F4:2 G4:4 | r:8 D4:2 F4:2 G4:4 |' +
        'A4:2 C5:2 D5:1 r:1 C5:2 A4:2 G4:2 F#4:4 | C5:2 Eb5:2 F5:1 r:1 Eb5:2 C5:2 Bb4:2 C5:4 |' +
        'G4:2 Bb4:2 C5:1 r:1 Bb4:2 G4:2 F4:2 G4:4 | D5:3 C5:3 A4:2 F#4:4 D4:4'
    },
    B: {
      like: 'A',
      drums: ['C.o. S.ok K.o. S.o.', 'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.ok SgSS',
        'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.ok SgSS',
        'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.o. S.o.', 'K.o. S.ok K.o. S.o.', 'K.ok S.ok SSgS SSSS'],
      bass: 'R.R. 3.5. 6.5. 7.5.',
      stab: 'x... .... x... ....',
      arp: 'x.x. x.x. x.x. x.x.',
      lead: 'D5:4 ~F5:4 D5:2 C5:2 Bb4:4 | G4:2 Bb4:2 G4:2 Bb4:2 C5:2 Bb4:2 G4:4 | F5:2 D5:2 F5:2 D5:2 ~G5:8 | F5:4 D5:4 C5:4 Bb4:4 |' +
        'Eb5:4 ~E5:4 C5:4 G4:4 | Bb4:2 C5:2 Eb5:2 C5:2 Bb4:4 G4:4 | Bb4:3 G4:3 F4:2 G4:8 | r:8 D4:2 F4:2 G4:2 Bb4:2 |' +
        'A4:4 C5:4 D5:8 | C5:4 Eb5:4 ~E5:8 | D5:2 C5:2 Bb4:2 G4:2 F4:2 G4:6 | F#4:4 A4:4 C5:4 D5:4'
    },
    S: {
      chords: ['G7', 'G7', 'G7#9', 'D7'],
      drums: ['C... .... .... ....', 'C... .... .... ....', 'C... .... .... ....', 'K.k. S.S. SsSS SSSS'],
      bass: ['R... .... .... ....', 'R... .... .... ....', 'R... .... .... ....', 'R.R. 5.5. O.O. 7.5.'],
      stab: ['x... .... .... ...-', 'x... .... .... ...-', 'x... .... .... ...-', 'x.x. x.x. x.x. x.x.'],
      lead: 'r:4 G4:2 Bb4:2 C5:2 D5:2 F5:2 D5:2 | r:4 F5:2 D5:2 C5:2 Bb4:2 G4:4 | r:4 ~C#5:4 D5:8 | r:16'
    }
  }
};

CHIP_SONGS.engines = {
  bpm: 100, swing: 0.14, loop: 1,
  order: ['I', 'A', 'B', 'Br', 'C', 'A'],
  wobble: 4,
  bassV: { wave: 'square', lp: 600, a: 0.004, dec: 0.25, sus: 0.5, r: 0.05 },
  stabV: { wave: 'p12', lp: 2400, a: 0.002, dec: 0.05, sus: 0.15, r: 0.02 },
  arpV: { wave: 'p25', a: 0.002, r: 0.03, lp: 3200 },
  leadV: { wave: 'p25', vib: 0.012, a: 0.006, dec: 0.35, sus: 0.6, r: 0.08, lp: 3000 },
  mix: { drums: 1.4, bass: 0.36, stab: 0.2, arp: 0.1, lead: 0.24 },
  echo: [6, 0.3, 0.2],
  sec: {
    I: {
      chords: ['A', 'A'],
      drums: ['k... c... k... c...', 'k... c... k..k cccc'],
      bass: 'R..R 5... R.R. 5..b'
    },
    A: {
      chords: ['A', 'A', 'G', 'D', 'A', 'A', 'D', 'G'],
      drums: ['Cz.k Sz.z kzk. Sz.z', 'kz.k Sz.z kzk. Sz.z', 'kz.k Sz.z kzk. Sz.z', 'kz.k Sz.z kzk. Sc.c',
        'kz.k Sz.z kzk. Sz.z', 'kz.k Sz.z kzk. Sz.z', 'kz.k Sz.z kzk. Sz.z', 'kz.k Sz.k tt.t SSSS'],
      bass: 'R..R 5... R.R. 5..b',
      stab: 'x.x. x.xx .x.x x.x.',
      lead: 'A4:2 A4:1 r:1 C5:1 ~C#5:3 E5:2 G5:4 r:2 | G5:2 E5:2 r:2 D5:2 C5:1 ~C#5:3 A4:4 |' +
        'G4:2 G4:1 r:1 B4:1 ~D5:3 D5:2 E5:4 r:2 | F#5:4 E5:2 D5:2 r:4 A4:4 |' +
        'A4:2 A4:1 r:1 C5:1 ~C#5:3 E5:2 G5:4 r:2 | G5:2 E5:2 r:2 A5:2 G5:1 ~A5:3 E5:4 |' +
        'F#5:3 A5:3 F#5:2 E5:2 D5:2 B4:4 | D5:4 B4:4 G4:4 ~A4:4'
    },
    B: {
      chords: ['D', 'D', 'A', 'A', 'G', 'G', 'D', 'E7'],
      drums: ['k... z.z. S... z.zk', 'k... z.z. S... z.zk', 'k... z.z. S... z.zk', 'k... z.z. S... c.ck',
        'k... z.z. S... z.zk', 'k... z.z. S... z.zk', 'k... z.z. S... z.zk', 'k... S..k S.S. SSSS'],
      bass: 'R... ..R. 5... ..bR',
      stab: 'x... .... x... ....',
      lead: 'r:4 ~A5:6 F#5:2 D5:4 | E5:2 F#5:2 ~A5:8 r:4 | r:4 ~E5:6 C#5:2 A4:4 | C5:2 ~C#5:2 E5:8 r:4 |' +
        'r:4 ~D5:6 B4:2 G4:4 | A4:2 B4:2 ~D5:8 r:4 | F#5:4 A5:4 G5:2 F#5:2 D5:4 | E5:4 ~G#5:4 B5:4 D6:4'
    },
    Br: {
      chords: ['A', 'A', 'A', 'A'],
      drums: ['k... .... k... ....', 'k... .... k... ....', 'k... c... k... c...', 'k.k. c.c. kkkk cccc'],
      bass: ['R... .... .... ....', 'R... .... .... ..b.', 'R..R 5... R.R. 5..b', 'R..R 5... R.R. 5..b'],
      stab: ['x... .... .... ...-', 'x... .... .... ...-', 'x.x. x.xx .x.x x.x.', 'x.x. x.xx .x.x x.x.']
    },
    C: {
      chords: ['D', 'D', 'A', 'A', 'D', 'D', 'E7', 'E7'],
      drums: ['Cz.k Sz.k kzk. Sz.z', 'kz.k Sz.k kzk. Sz.z', 'kz.k Sz.k kzk. Sz.z', 'kz.k Sz.k kzk. Sc.c',
        'kz.k Sz.k kzk. Sz.z', 'kz.k Sz.k kzk. Sz.z', 'kz.k Sz.k kzk. Sz.z', 'kz.k S.Sk tt.t SSSS'],
      bass: 'R.5. O.5. R.5. O.b.',
      arp: 'x.x. x.x. x.x. x.x.', arpMode: 'updown',
      lead: 'A5:2 A5:2 r:2 F#5:2 A5:2 r:2 B5:4 | A5:2 F#5:2 E5:2 D5:2 r:8 | E5:2 E5:2 r:2 C#5:2 E5:2 r:2 G5:4 | E5:2 C#5:2 C5:2 A4:2 r:8 |' +
        'A5:2 A5:2 r:2 F#5:2 A5:2 r:2 C6:4 | B5:2 A5:2 F#5:2 D5:2 r:8 | G#5:2 B5:2 r:2 D6:2 B5:2 r:2 G#5:4 | E5:8 ~G5:4 ~G#5:4'
    }
  }
};

CHIP_SONGS.bikes = { level: 0.84,
  bpm: 152, loop: 1,
  order: ['I', 'V', 'Ch', 'V2', 'Ch', 'Br', 'Ch'],
  bassLo: 38,
  bassV: { wave: 'p50', lp: 1100, a: 0.002, dec: 0.12, sus: 0.6, r: 0.03 },
  stabV: { wave: 'p25', lp: 4000, a: 0.002, dec: 0.1, sus: 0.4, r: 0.03, unison: 6 },
  arpV: { wave: 'p12', a: 0.002, r: 0.015, lp: 7000 },
  leadV: { wave: 'square', unison: 5, vib: 0.005, a: 0.003, dec: 0.15, sus: 0.8, r: 0.04 },
  mix: { drums: 1.2, bass: 0.36, stab: 0.17, arp: 0.12, lead: 0.23 },
  echo: [3, 0.2, 0.18],
  arpMode: 'updown',
  sec: {
    I: {
      chords: ['D', 'D', 'E/D', 'E/D'],
      drums: ['.... .... .... ....', '.... .... .... ..SS', 'K.hK S.h. .Kh. S.hk', 'K.hK S.h. SSSS SSSS'],
      bass: ['.... .... .... ....', '.... .... .... ....', 'R.RR .RR. R.RR .R5.', 'R.RR .RR. R.RR .R5.'],
      arp: 'xxxx xxxx xxxx xxxx'
    },
    V: {
      chords: ['D', 'E/D', 'Bm', 'G', 'D', 'E/D', 'G', 'A'],
      drums: ['C.hK S.h. .Kh. S.hk', 'K.hK S.h. .Kh. S.hk', 'K.hK S.h. .Kh. S.hk', 'K.hK S.h. .Kh. SSSS',
        'K.hK S.h. .Kh. S.hk', 'K.hK S.h. .Kh. S.hk', 'K.hK S.h. .Kh. S.hk', 'K.hK S.SS SSSS tttt'],
      bass: 'R.RR .RR. R.RR .R5.',
      stab: 'x... ..x. ..x. ....',
      lead: 'F#4:2 A4:2 F#4:2 A4:2 B4:4 A4:4 | G#4:2 B4:2 G#4:2 B4:2 C#5:4 B4:4 | D5:4 C#5:2 B4:2 F#4:4 D4:4 | E4:2 F#4:2 G4:2 B4:2 A4:8 |' +
        'F#4:2 A4:2 F#4:2 A4:2 B4:4 A4:4 | G#4:2 B4:2 G#4:2 B4:2 E5:4 D5:2 C#5:2 | B4:4 D5:4 B4:2 G4:2 E4:4 | C#5:6 B4:2 A4:4 E4:4'
    },
    V2: { like: 'V', arp: 'x.x. x.x. x.x. x.x.' },
    Ch: {
      chords: ['G', 'A', 'F#m', 'Bm', 'G', 'A', 'E', 'E'],
      drums: ['C.oK S.o. K.oK S.oK', 'K.oK S.o. K.oK S.oK', 'K.oK S.o. K.oK S.oK', 'K.oK S.o. K.oK SSoK',
        'K.oK S.o. K.oK S.oK', 'K.oK S.o. K.oK S.oK', 'K.oK S.o. K.oK S.oK', 'K.oK SSSS SsSs SSSS'],
      bass: 'R.R. R.R. R.R. 5.O.',
      stab: 'x... .... x... ....',
      arp: 'xxxx xxxx xxxx xxxx',
      lead: 'D5:3 D5:3 E5:2 D5:2 B4:2 G4:4 | C#5:3 C#5:3 D5:2 E5:4 A4:4 | F#5:3 E5:3 C#5:2 A4:4 C#5:4 | D5:6 C#5:2 B4:8 |' +
        'D5:3 D5:3 E5:2 D5:2 B4:2 G4:4 | C#5:3 C#5:3 D5:2 E5:4 A5:4 | G#5:6 F#5:2 E5:4 B4:4 | G#4:4 B4:4 E5:4 G#5:4'
    },
    Br: {
      chords: ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'E', 'E'],
      drums: ['K... .... S... ....', 'K... .... S... ....', 'K... ..K. S... ....', 'K... ..K. S... ....',
        'K.h. K.h. S.h. K.h.', 'K.h. K.h. S.h. K.h.', 'K.K. S.S. K.K. SSSS', 'SSSS SSSS SSSS SSSS'],
      bass: ['R... .... R... ....', 'R... .... R... ....', 'R... .... R... ....', 'R... .... R... ....',
        'R.R. R.R. R.R. R.R.', 'R.R. R.R. R.R. R.R.', 'R.R. R.R. R.R. R.R.', 'RRRR RRRR RRRR RRRR'],
      arp: 'x.x. x.x. x.x. x.x.', arpMode: 'up',
      lead: 'B4:8 D5:4 F#5:4 | E5:12 D5:4 | F#5:8 A5:4 F#5:4 | E5:16 |' +
        'B4:4 D5:4 F#5:4 B5:4 | A5:4 G5:4 E5:4 D5:4 | E5:4 G#5:4 B5:4 E5:4 | G#5:8 r:8'
    }
  }
};

CHIP_SONGS.aviation = {
  bpm: 114, loop: 1,
  order: ['I', 'A', 'B', 'D', 'C', 'B'],
  bassV: { wave: 'saw', lp: 380, env: 1400, envT: 0.08, q: 3, a: 0.003, r: 0.04 },
  stabV: { wave: 'saw', lp: 1800, a: 0.02, dec: 0.4, sus: 0.45, r: 0.2, unison: 14 },
  arpV: { wave: 'p25', a: 0.002, r: 0.03, lp: 3600 },
  leadV: { wave: 'saw', unison: 8, vib: 0.007, a: 0.01, dec: 0.4, sus: 0.75, r: 0.15, lp: 3200 },
  mix: { drums: 1.15, bass: 0.36, stab: 0.16, arp: 0.12, lead: 0.22 },
  echo: [6, 0.45, 0.38],
  sec: {
    I: {
      chords: ['Dm', 'Dm', 'Bbmaj7', 'C'],
      drums: ['.... .... .... ....', '.... .... .... ....', 'K... .... .... ....', 'K... .... S.S. SSSS'],
      bass: ['R... .... .... ....', 'R... .... .... ....', 'R... .... .... ....', 'R... .... R.R. R.R.'],
      arp: 'x.x. x.x. x.x. x.x.'
    },
    A: {
      chords: ['Dm', 'Bbmaj7', 'F', 'C', 'Dm', 'Bbmaj7', 'Gm', 'A'],
      drums: ['C.h. h.h. S.h. h.hk', 'K.h. h.h. S.h. h.hk', 'K.h. h.h. S.h. h.hk', 'K.h. h.h. S.h. hkSS',
        'K.h. h.h. S.h. h.hk', 'K.h. h.h. S.h. h.hk', 'K.h. h.h. S.h. h.hk', 'K.h. h.h. S.SS SSSS'],
      bass: 'R.R. R.O. R.R. 5.O.',
      stab: 'x... ..x. ..x. ....',
      arp: 'xxxx xxxx xxxx xxxx',
      lead: 'D5:2 F5:2 A5:4 r:8 | C6:2 A5:2 F5:4 r:8 | F5:2 A5:2 C6:4 r:8 | E5:2 G5:2 D5:4 r:8 |' +
        'D5:2 F5:2 A5:4 r:8 | C6:2 A5:2 F5:4 r:4 D5:4 | D5:2 F5:2 Bb5:4 r:4 A5:4 | C#5:2 E5:2 A5:8 r:4'
    },
    B: {
      chords: ['Dm', 'Bbmaj7', 'F', 'C', 'Dm', 'Bbmaj7', 'G/B', 'A'],
      drums: ['C.h. S.h. K.hk S.h.', 'K.h. S.h. K.hk S.h.', 'K.h. S.h. K.hk S.h.', 'K.h. S.h. K.hk SgSS',
        'K.h. S.h. K.hk S.h.', 'K.h. S.h. K.hk S.h.', 'K.h. S.h. K.hk S.h.', 'K.h. S.hk SSSS tttt'],
      bass: 'R.R. R.O. R.R. 5.O.',
      stab: 'x... .... x... ....',
      arp: 'x.x. x.x. x.x. x.x.',
      lead: 'A5:6 F5:2 D5:4 E5:4 | F5:6 D5:2 A4:4 C5:4 | C5:3 F5:3 A5:4 C6:6 | G5:8 E5:4 C5:4 |' +
        'A5:6 F5:2 D5:4 A5:4 | D6:6 C6:2 A5:4 F5:4 | B5:6 G5:2 D5:4 ~E5:4 | C#6:8 A5:4 E5:4'
    },
    D: {
      chords: ['Bbmaj7', 'C', 'Dm', 'Dm'],
      drums: ['.... .... .... ....', '.... .... .... ....', 'K... K... K... K...', 'K.K. K.K. S.S. SSSS'],
      bass: ['R... .... .... ....', 'R... .... .... ....', 'R.R. R.R. R.R. R.R.', 'RRRR RRRR RRRR RRRR'],
      stab: ['x... .... .... ...-', 'x... .... .... ...-', '.... .... .... ....', '.... .... .... ....'],
      arp: 'x.x. x.x. x.x. x.x.', arpMode: 'updown',
      lead: 'F5:4 r:12 | E5:4 r:12 | D5:16 | A5:8 ~C6:8'
    },
    C: {
      chords: ['Gm', 'Gm', 'Bbmaj7', 'C', 'Gm', 'Gm', 'Asus4', 'A'],
      drums: ['C.h. c.h. K.h. c.hk', 'K.h. c.h. K.h. c.hk', 'K.h. c.h. K.h. c.hk', 'K.h. c.h. K.h. c.cc',
        'K.h. c.h. K.h. c.hk', 'K.h. c.h. K.h. c.hk', 'K.h. c.h. K.h. c.hk', 'K.h. c.cc SSSS SSSS'],
      bass: 'R..R ..R. .R.. R.O.',
      arp: 'x... x... x... x...', arpMode: 'fast',
      lead: 'G5:3 Bb5:3 D6:4 C6:2 Bb5:4 | A5:8 G5:4 F5:4 | F5:3 A5:3 D6:4 C6:2 A5:4 | G5:12 E5:4 |' +
        'G5:3 Bb5:3 D6:4 F6:2 D6:4 | C6:8 Bb5:4 A5:4 | A5:8 D6:8 | C#6:8 E5:4 A5:4'
    }
  }
};

CHIP_SONGS.field = { level: 1.15,
  bpm: 98, loop: 1,
  order: ['I', 'A', 'B', 'S', 'C', 'B'],
  wobble: 5,
  bassV: { wave: 'p25', lp: 700, env: 1800, envT: 0.07, q: 2, a: 0.003, dec: 0.3, sus: 0.5, r: 0.05 },
  stabV: { wave: 'p50', lp: 1400, a: 0.002, dec: 0.06, sus: 0.1, r: 0.03 },
  arpV: { wave: 'p25', a: 0.002, r: 0.04, lp: 3000 },
  leadV: { wave: 'p12', vib: 0.014, a: 0.008, dec: 0.5, sus: 0.7, r: 0.12, lp: 3800 },
  mix: { drums: 1.1, bass: 0.36, stab: 0.18, arp: 0.13, lead: 0.25 },
  echo: [4, 0.5, 0.4],
  sec: {
    I: {
      chords: ['D', 'D', 'Eb', 'D'],
      drums: ['.... .... .... ....', '.... .... .... ....', 't... .... t... ....', 't... t... t.t. tttt'],
      bass: ['R... .... .... ....', 'R... .... .... ....', 'R... .... .... ....', 'R... .... R.RR R.RR'],
      lead: 'A4:4 D5:4 ~Eb5:6 D5:2 | D5:12 r:4 | Bb4:4 Eb5:4 G5:6 F#5:2 | A5:8 F#5:4 D5:4'
    },
    A: {
      chords: ['D', 'D', 'Eb', 'D', 'Cm', 'Cm', 'Eb', 'D'],
      drums: ['K.zz r.zz K.zz r.zz', 'K.zz r.zz K.zz r.zz', 'K.zz r.zz K.zz r.zz', 'K.zz r.zz K.zz r.rr',
        'K.zz r.zz K.zz r.zz', 'K.zz r.zz K.zz r.zz', 'K.zz r.zz K.zz r.zz', 'K.zz r.zz t.tt t.tt'],
      bass: 'R.RR 5.55 R.RR 5.5b',
      stab: 'x... ..x. x... ....',
      lead: 'D5:2 D5:1 D5:1 A5:4 G5:2 F#5:2 Eb5:4 | D5:6 r:2 A4:2 Bb4:2 C5:2 D5:2 |' +
        'Eb5:2 Eb5:1 Eb5:1 Bb5:4 A5:2 G5:2 F#5:4 | D5:12 r:4 |' +
        'C5:2 C5:1 C5:1 G5:4 Eb5:2 D5:2 C5:4 | Eb5:4 G5:4 C6:8 |' +
        'Bb5:4 A5:2 G5:2 F#5:4 Eb5:4 | ~D5:10 r:6'
    },
    B: {
      chords: ['Gm', 'Gm', 'D', 'D', 'Cm', 'Eb', 'D', 'D'],
      drums: ['C.hh S.hh K.hh S.hh', 'K.hh S.hh K.hh S.hh', 'K.hh S.hh K.hh S.hh', 'K.hh S.hh K.hh SSSS',
        'K.hh S.hh K.hh S.hh', 'K.hh S.hh K.hh S.hh', 'K.hh S.hh K.hh S.hh', 'K.hh S.SS tttt SSSS'],
      bass: 'R.RR 5.55 O.OO 5.5b',
      stab: 'x... ..x. x... ....',
      arp: 'xxxx xxxx xxxx xxxx', arpMode: 'updown',
      lead: 'G5:6 Bb5:2 A5:4 G5:4 | D5:4 G5:4 Bb5:6 C6:2 | A5:12 F#5:4 | Eb5:4 F#5:4 D5:8 |' +
        'G5:6 Eb5:2 C5:4 Eb5:4 | Bb5:6 G5:2 Eb5:4 G5:4 | F#5:4 A5:4 C6:4 Bb5:4 | ~A5:8 D5:8'
    },
    S: {
      chords: ['D', 'Eb', 'D', 'Eb'],
      drums: ['r... r... r... r...', 'r... r... r... r...', 'r... r... r... r...', 't... t... t.t. tttt'],
      bass: ['R... .... .... ....', 'R... .... .... ....', 'R... .... .... ....', 'R... .... R.RR R.RR'],
      arp: 'x... x... x... x...', arpMode: 'up',
      lead: 'A5:16 | Bb5:8 A5:8 | F#5:16 | Eb5:8 D5:8'
    },
    C: {
      chords: ['Gm', 'Cm', 'D', 'D', 'Gm', 'Cm', 'Eb', 'D'],
      drums: ['C... t..t S... t.tt', 'K... t..t S... t.tt', 'K... t..t S... t.tt', 'K... t..t S.S. tttt',
        'K... t..t S... t.tt', 'K... t..t S... t.tt', 'K... t..t S... t.tt', 'K..t S.tt SSSS SSSS'],
      bass: 'R... ..R. 5... R.b.',
      stab: 'x..x ..x. .... ....',
      lead: 'D5:3 G5:3 Bb5:4 A5:2 G5:4 | Eb5:3 G5:3 C6:6 Bb5:4 | A5:3 F#5:3 D5:10 | r:8 Eb5:2 D5:2 C5:2 D5:2 |' +
        'D5:3 G5:3 Bb5:4 C6:2 D6:4 | Eb6:6 D6:2 C6:4 G5:4 | Bb5:4 G5:4 Eb5:4 G5:4 | F#5:8 ~A5:8'
    }
  }
};
