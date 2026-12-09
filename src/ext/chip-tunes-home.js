/* chip tunes, home: the house and kitchen shops (format in chip.js, brief in docs/chip-music.md). All original.
     plumbing    dub-chip in G minor, 80 bpm one-drop, off-beat skank, deep pulse bass, a melodica hook through heavy echo
     electrical  electro-funk in E dorian, 108 bpm, snapping filter-pluck slap bass, choppy stabs, claps, a clipped riff
     hvac        trip-hop in D minor, 94 bpm, a saw drone whose filter closes slowly, a 3-step arp against the beat
     appliance   disco-funk chip in C mixolydian, 118 bpm, octave-jump bass, open hats, the house pump, a wah lead
     cooking     chip jazz-funk in Bb mixolydian, 104 bpm, swung, walking bass, brassy comps, a bluesy hook, chord trills
     baking      lo-fi hip-hop in Eb with add9 and sus, 76 bpm, swung, sine bass, round tri keys, crackle and wobble */

CHIP_SONGS.plumbing = { level: 1.16,
  bpm: 80, swing: 0.08, loop: 1,
  order: ['I', 'A', 'B', 'D', 'B'],
  bassLo: 31, stabLo: 55,
  lofi: 5200, wobble: 5,
  bassV: { wave: 'p25', lp: 320, a: 0.008, r: 0.08 },
  stabV: { wave: 'p25', lp: 2400, a: 0.002, dec: 0.05, sus: 0, r: 0.03 },
  arpV: { wave: 'tri', a: 0.002, r: 0.06 },
  leadV: { wave: 'p50', lp: 1900, vib: 0.01, a: 0.012, dec: 0.4, sus: 0.6, r: 0.1 },
  mix: { drums: 1.2, bass: 0.38, stab: 0.18, arp: 0.12, lead: 0.24 },
  echo: [3, 0.58, 0.42],
  sec: {
    I: { chords: ['Gm', 'Gm'], drums: ['........x.......', 'h.z.h.z.x.r.rrtt'], bass: 'R.....R...5.O.b.' },
    A: {
      chords: ['Gm', 'Gm', 'Eb', 'F', 'Gm', 'Gm', 'Cm7', 'D7'],
      drums: ['h.z.h.z.x.z.h.z.', 'h.z.h.z.x.z.h.zr', 'h.z.h.z.x.z.h.z.', 'h.z.h.z.x.r.rrtt',
        'h.z.h.z.x.z.h.z.', 'h.z.h.z.x.z.h.zr', 'h.z.h.z.x.z.h.z.', 'h.r.h.r.x.r.rrtt'],
      bass: ['R...R.-.5..O-b..', 'R..R..-.5.4.-3..'],
      stab: '..x-..x-..x-..x-'
    },
    B: {
      like: 'A',
      lead: 'G4:3 Bb4:3 D5:2 r:2 C5:2 Bb4:4 | r:2 G4:2 Bb4:2 C5:4 D5:6 | Eb5:3 D5:3 Bb4:2 r:2 G4:2 Bb4:4 | A4:6 r:2 F4:2 G4:2 A4:4 |' +
        'G4:3 Bb4:3 D5:2 r:2 C5:2 Bb4:4 | r:2 G4:2 Bb4:2 D5:4 ~F5:6 | Eb5:3 D5:3 C5:2 r:2 Bb4:2 C5:4 | D5:8 r:4 F#4:4'
    },
    D: {
      chords: ['Gm', 'Gm', 'Gm', 'Gm', 'Eb', 'Eb', 'D7', 'D7'],
      drums: ['........x.......', '........x.......', 'h.z.h.z.x.z.h.z.', 'h.z.h.z.x.z.h.zr',
        '................', '........x.......', 'h.z.h.z.x.z.h.z.', 'h.r.h.r.x.r.rrtt'],
      bass: 'R.....R...5.O.b.',
      stab: '..x-..........x-',
      arp: 'x.......x.......', arpMode: 'down',
      lead: 'r:12 D5:2 r:2 | r:16 | r:12 Bb4:2 r:2 | r:16 | r:12 G5:2 r:2 | r:16 | r:8 F#5:2 r:2 A5:2 r:2 | r:16'
    }
  }
};

CHIP_SONGS.electrical = { level: 1.38,
  bpm: 108, loop: 1,
  order: ['I', 'A', 'B', 'Br', 'B2'],
  bassLo: 33, stabLo: 54,
  bassV: { wave: 'saw', lp: 700, env: 3200, envT: 0.03, q: 6, a: 0.002, dec: 0.12, sus: 0.5, r: 0.02 },
  stabV: { wave: 'p25', lp: 3000, a: 0.002, dec: 0.05, sus: 0.1, r: 0.02 },
  arpV: { wave: 'p12', a: 0.002, r: 0.02, lp: 4600 },
  leadV: { wave: 'p12', lp: 3600, vib: 0.005, dec: 0.15, sus: 0.5, r: 0.04 },
  mix: { drums: 1.15, bass: 0.36, stab: 0.19, arp: 0.11, lead: 0.23 },
  echo: [3, 0.28, 0.2],
  sec: {
    I: { chords: ['Em7', 'Em7'], drums: ['K..K..c..K.Kc...', 'K.hhc.hKh.tKtctc'], bass: 'R.O-.RO.-R.5O-bR' },
    A: {
      chords: ['Em7', 'Em7 A9', 'Em7', 'G A9', 'Em7', 'Em7 A9', 'Cmaj7', 'B7#9'],
      drums: ['K.hhc.hKh.hKc.hh', 'K.hhc.hKh.hKc.hz', 'K.hhc.hKh.hKc.hh', 'K.hhc.hKh.tKtctc',
        'K.hhc.hKh.hKc.hh', 'K.hhc.hKh.hKc.hz', 'K.hhc.hKh.hKc.hh', 'K.hhc.hKccttcccc'],
      bass: ['R.O-.RO.-R.5O-bR', 'R.O-.RO.-O.R5-7.'],
      stab: '..x-..xx-.x-.x-.'
    },
    B: {
      like: 'A',
      lead: 'E5:1 r:1 G5:2 A5:1 r:1 B5:2 r:2 A5:2 G5:2 E5:2 | D5:2 E5:2 r:4 C#5:2 D5:2 E5:4 |' +
        'E5:1 r:1 G5:2 A5:1 r:1 B5:2 r:2 A5:2 G5:2 E5:2 | D5:2 E5:2 r:2 G5:2 F#5:2 E5:2 D5:4 |' +
        'E5:1 r:1 G5:2 A5:1 r:1 B5:2 r:2 A5:2 G5:2 E5:2 | D5:2 E5:2 r:4 C#6:2 B5:2 A5:4 |' +
        'G5:3 E5:3 B4:2 r:2 E5:2 G5:4 | F#5:4 A5:2 ~D#5:6 r:4'
    },
    Br: {
      chords: ['Cmaj7', 'D', 'Bm7', 'Em7', 'Cmaj7', 'D', 'F#m7', 'B7#9'],
      drums: ['K.......c.......', 'K.......c.......', 'K.......c.......', 'K...c...K.c.c.cc',
        '................', 'K.......c.......', 'K...c...K...c...', 'K.c.c.ccttttcccc'],
      bass: ['R.......R..O..5.', 'R.......-.R.O.5.'],
      stab: '-...............',
      arp: 'xxxxxxxxxxxxxxxx'
    },
    B2: { like: 'B', arp: 'x.x.x.x.x.x.x.x.', arpMode: 'updown' }
  }
};

CHIP_SONGS.hvac = { level: 0.86,
  bpm: 94, swing: 0.12, loop: 1,
  order: ['I', 'A', 'B', 'Dr', 'B'],
  bassLo: 33, stabLo: 50,
  lofi: 4200, wobble: 10,
  bassV: { wave: 'p50', lp: 380, a: 0.006, r: 0.06 },
  stabV: { wave: 'saw', lp: 520, env: 2600, envT: 0.9, a: 0.3, dec: 1.5, sus: 0.6, r: 0.6, unison: 10 },
  arpV: { wave: 'p12', lp: 2600, a: 0.002, r: 0.04 },
  leadV: { wave: 'square', lp: 1300, vib: 0.012, a: 0.03, dec: 0.5, sus: 0.7, r: 0.2 },
  mix: { drums: 1.3, bass: 0.36, stab: 0.16, arp: 0.12, lead: 0.24 },
  echo: [4, 0.45, 0.35],
  sec: {
    I: {
      chords: ['Dm9', 'Dm9', 'Dm9', 'Dm9'],
      drums: ['................', '................', 'k.......k.......', 'k.......k...k.kg'],
      bass: ['R...............', 'R...............', 'R.......R.......', 'R.......R..5.O..'],
      stab: 'x...............'
    },
    A: {
      chords: ['Dm9', 'Dm9', 'Gm9', 'Gm9', 'Bbmaj9', 'Bbmaj9', 'A7#9', 'A7#9'],
      drums: ['K.h.S.hK.hK.S.hg', 'K.h.S.hK.hK.Sz.r', 'K.h.S.hK.hK.S.hg', 'K.h.S.hK.hKSSgSS',
        'K.h.S.hK.hK.S.hg', 'K.h.S.hK.hK.Sz.r', 'K.h.S.hK.hK.S.hg', 'K.h.S.tK.ttSSgSo'],
      bass: ['R..R...5..R.-O.b', 'R......5.-R..3..'],
      stab: 'x...............',
      arp: 'x..x..x..x..x.x.', arpMode: 'down'
    },
    B: {
      like: 'A',
      lead: 'A4:3 D5:3 F5:2 r:4 E5:2 D5:2 | C5:6 A4:2 r:8 | A4:3 D5:3 F5:2 r:4 G5:2 F5:2 | D5:6 Bb4:2 r:8 |' +
        'F5:3 A5:3 C6:2 r:4 A5:2 F5:2 | D5:6 C5:2 r:8 | C#5:3 E5:3 G5:2 r:2 ~C6:6 | A5:4 G5:2 E5:2 C#5:8'
    },
    Dr: {
      chords: ['Dm9', 'Dm9', 'Bbmaj9', 'Bbmaj9', 'Gm9', 'Gm9', 'A7#9', 'A7#9'],
      drums: ['................', '................', '................', 'k...............',
        'k...k...k...k...', 'k...k...k...k...', 'k...k...k.k.k.k.', 'kkkkk.k.SgSgSSSS'],
      bass: ['R...............', 'R.......R.......', 'R...............', 'R.......R.......',
        'R...R...R...R...', 'R...R...R...R...', 'R...R...R.R.R.R.', 'R.R.R.R.O.O.O.O.'],
      stab: 'x...............',
      arp: 'x..x..x..x..x.x.', arpMode: 'updown'
    }
  }
};

CHIP_SONGS.appliance = { level: 0.83,
  bpm: 118, loop: 1, pump: 0.35,
  order: ['I', 'A', 'B', 'Br', 'A', 'B2'],
  bassLo: 33, stabLo: 55,
  bassV: { wave: 'square', lp: 900, env: 2200, envT: 0.04, q: 3, a: 0.002, r: 0.03 },
  stabV: { wave: 'p50', lp: 3400, a: 0.002, dec: 0.08, sus: 0.2, r: 0.03, unison: 12 },
  arpV: { wave: 'p25', a: 0.002, r: 0.02, lp: 4000 },
  leadV: { wave: 'saw', lp: 800, env: 3600, envT: 0.12, q: 9, a: 0.004, dec: 0.3, sus: 0.7, r: 0.05, vib: 0.006 },
  mix: { drums: 1.05, bass: 0.36, stab: 0.17, arp: 0.12, lead: 0.24 },
  echo: [2, 0.25, 0.2],
  sec: {
    I: { chords: ['C7', 'C7'], drums: ['..h...h...h...h.', '..h...h...h.xxxx'], bass: 'R.O.R.O.5.O.R.Ob' },
    A: {
      chords: ['C7', 'C7', 'Bb', 'F', 'C7', 'C7', 'Bb F', 'Gm7'],
      drums: ['k.o.x.o.k.o.x.oh', 'k.o.x.o.k.o.x.oh', 'k.o.x.o.k.o.x.oh', 'k.o.x.o.k.ox.xxx',
        'k.o.x.o.k.o.x.oh', 'k.o.x.o.k.o.x.oh', 'k.o.x.o.k.o.x.oh', 'k.o.x.o.k.tttxxx'],
      bass: ['R.O.R.O.5.O.R.Ob', 'R.O.R.O-ROR.O.5O'],
      stab: '...x-.x-...x-..x'
    },
    B: {
      like: 'A',
      lead: 'C5:2 r:1 C5:1 Bb4:2 C5:2 r:2 Eb5:1 ~E5:3 C5:2 | G5:2 r:2 E5:2 G5:2 Bb5:4 A5:2 G5:2 |' +
        'F5:2 r:1 F5:1 D5:2 F5:2 r:2 Bb5:2 A5:2 F5:2 | A5:4 G5:2 F5:2 C5:8 |' +
        'C5:2 r:1 C5:1 Bb4:2 C5:2 r:2 Eb5:1 ~E5:3 C5:2 | G5:2 r:2 Bb5:2 C6:2 D6:4 C6:2 Bb5:2 |' +
        'D6:2 C6:2 Bb5:2 F5:2 A5:2 r:2 G5:2 F5:2 | G5:4 Bb5:2 D5:2 r:2 G4:2 Bb4:2 C5:2'
    },
    Br: {
      chords: ['F', 'F', 'Gm7', 'Bb C7'],
      drums: ['....c.......c...', '....c.......c..c', '....c.......c...', 'k.k.x.k.x.x.xxxx'],
      bass: 'R..R..O.-.R.O.5.',
      stab: '-...............',
      arp: 'x...x...x...x...', arpMode: 'fast'
    },
    B2: { like: 'B', arp: 'xxxxxxxxxxxxxxxx', arpMode: 'updown' }
  }
};

CHIP_SONGS.cooking = { level: 1.08,
  bpm: 104, swing: 0.16, loop: 1,
  order: ['I', 'A', 'B', 'C', 'B'],
  bassLo: 33, stabLo: 53,
  lofi: 9000,
  bassV: { wave: 'tri', a: 0.004, dec: 0.25, sus: 0.6, r: 0.04 },
  stabV: { wave: 'square', lp: 2600, a: 0.003, dec: 0.1, sus: 0.25, r: 0.04, unison: 6 },
  arpV: { wave: 'p50', a: 0.002, r: 0.02, lp: 3000 },
  leadV: { wave: 'p25', lp: 3200, a: 0.006, dec: 0.12, sus: 0.55, r: 0.05, vib: 0.007 },
  mix: { drums: 1.2, bass: 0.36, stab: 0.18, arp: 0.12, lead: 0.24 },
  echo: [3, 0.3, 0.22],
  sec: {
    I: { chords: ['Bb7', 'Bb7'], drums: ['..h...h...h...h.', '..h...h...hgtSSS'], bass: ['R...3...5...O...', 'R..3..5.6..O7.5.'] },
    A: {
      chords: ['Bb7', 'Bb7', 'Eb9', 'Eb9', 'Bb7', 'Ab7', 'Cm7 F7', 'Bb7'],
      drums: ['K.hgS.hgh.K.Sghk', 'K.hgS.hgh.K.Sghr', 'K.hgS.hgh.K.Sghk', 'K.hgS.hgtt.tSSSS',
        'K.hgS.hgh.K.Sghk', 'K.hgS.hgh.K.Sghr', 'K.hgS.hgh.K.Sghk', 'K.hgS.hgtt.tSSSS'],
      bass: ['R...3...5...O...', 'R..3..5.6..O7.5.'],
      stab: '..x-....x-..x-..'
    },
    B: {
      like: 'A',
      lead: 'F5:2 r:1 Db5:1 ~D5:2 F5:2 Ab5:2 F5:2 r:2 Bb4:2 | D5:2 F5:2 r:2 G5:2 r:2 F5:2 Db5:1 D5:1 Bb4:2 |' +
        'G5:2 r:1 Bb5:1 ~C6:2 Bb5:2 G5:2 Db5:2 r:2 Eb5:2 | F5:6 G5:2 r:4 Bb4:2 C5:2 |' +
        'F5:2 r:1 Db5:1 ~D5:2 F5:2 Ab5:2 F5:2 r:2 Bb4:2 | Eb5:2 Gb5:2 r:2 Ab5:2 r:2 C6:2 Bb5:2 Ab5:2 |' +
        'G5:2 Eb5:2 C5:2 Bb4:2 A4:2 C5:2 Eb5:2 F5:2 | D5:4 r:2 Bb4:2 Ab4:2 F4:2 Bb4:4'
    },
    C: {
      chords: ['Cm7', 'F7', 'Bbmaj7', 'Eb9', 'Dm7', 'G7#9', 'Cm7', 'F7'],
      drums: ['K.h.h.hgK.hgS.h.', 'K.h.h.hgK.hgS.h.', 'K.h.h.hgK.hgS.h.', 'x.....x.........',
        'K.h.h.hgK.hgS.h.', 'K.h.h.hgK.hgS.h.', 'K.h.h.hgK.hgS.h.', 'K.hgS.hgtt.tSSSS'],
      bass: ['R..O-.5.R..7.-5.', 'R..O-.5.R..7.-5.', 'R..O-.5.R..7.-5.', 'R.....R.........',
        'R..O-.5.R..7.-5.', 'R..O-.5.R..7.-5.', 'R..O-.5.R..7.-5.', 'R...5...O...7...'],
      stab: ['-...............', '................', '................', 'x-....x-........',
        '................', '................', '................', '................'],
      arp: 'x.x.x...x.x.x...', arpMode: 'fast'
    }
  }
};

CHIP_SONGS.baking = { level: 0.92,
  bpm: 76, swing: 0.18, loop: 1,
  order: ['I', 'A', 'B', 'F', 'B'],
  bassLo: 33, stabLo: 56,
  lofi: 3200, wobble: 9, crackle: 0.04,
  bassV: { wave: 'sine', a: 0.01, r: 0.1 },
  stabV: { wave: 'tri', a: 0.006, dec: 0.5, sus: 0.35, r: 0.15, unison: 5 },
  arpV: { wave: 'sine', a: 0.003, r: 0.06 },
  leadV: { wave: 'tri', vib: 0.009, a: 0.01, dec: 0.35, sus: 0.6, r: 0.1 },
  mix: { drums: 1.35, bass: 0.38, stab: 0.18, arp: 0.13, lead: 0.25 },
  echo: [6, 0.35, 0.3],
  sec: {
    I: {
      chords: ['Ebadd9', 'Cm9'],
      drums: ['................', '............S.zk'],
      bass: ['R...............', 'R.......-.......'],
      stab: '..x.....x-..x...'
    },
    A: {
      chords: ['Ebadd9', 'Cm9', 'Abmaj9', 'Bbsus4', 'Ebadd9', 'Dbadd9', 'Abmaj9', 'Bb7'],
      drums: ['K.z.S.z.z.K.S.zk', 'K.z.S.zKz.zKS.z.', 'K.z.S.z.z.K.S.zk', 'K.z.S.zKz.KgSgSo'],
      bass: ['R.....R..5..-.b.', 'R......R.-5.O...'],
      stab: '..x.....x-..x...'
    },
    B: {
      like: 'A',
      lead: 'r:2 G5:2 Bb5:2 F5:4 Eb5:2 r:2 Bb4:2 | C5:3 Eb5:3 D5:6 r:4 | r:2 G5:2 Bb5:2 C6:4 Bb5:2 r:2 Eb5:2 | F5:6 Eb5:2 F5:2 r:6 |' +
        'r:2 G5:2 Bb5:2 F5:4 Eb5:2 r:2 Bb4:2 | Db5:3 F5:3 Eb5:6 r:4 | r:2 C6:2 Bb5:2 G5:4 F5:2 r:2 Eb5:2 | D5:6 F5:2 Ab5:4 r:4'
    },
    F: {
      chords: ['Cm9', 'Cm9', 'Abmaj9', 'Abmaj9', 'Fm9', 'Fm9', 'Bbsus4', 'Bb7'],
      drums: ['K.......S.......', 'K.....K.S.....z.', 'K.......S.......', 'K.....K.r.r.r...',
        'K.......S.......', 'K.....K.S.....z.', '................', 'K.K.....SgSgSSSo'],
      bass: 'R.......-..5.O..',
      stab: 'x.......-.......',
      arp: 'x.x.x.x.x.x.x.x.', arpMode: 'updown'
    }
  }
};
