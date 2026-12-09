/* chip songs: the tunes the chip synth plays (format in chip.js). All original. The brief is cool, never lift
   music: a beat that pushes, a bass that moves, minor and modal colour, a hook, and something rough at the edges.
     main     the theme: chip synthwave in A minor, 124 bpm, octave bass, climbing arps through an echo, a hook
     garden   lo-fi boom bap in A dorian, 86 bpm, swung, crackle and tape wobble, a whistled hook, the Hendrix chord
     motorcycles  chip rock in E minor, 150 bpm, saw bass, chugging power chords, a driving lead
   The other shops and Sprint have their songs in chip-tunes-*.js, which add to CHIP_SONGS (they load after this
   file). The brief for each is docs/chip-music.md. A screen with no song of its own plays main. */
var CHIP_SONGS = {
  main: {
    bpm: 124, loop: 1,
    order: ['I', 'A', 'B', 'B2', 'C', 'A'],
    bassV: { wave: 'tri', a: 0.003, r: 0.03 },
    arpV: { wave: 'p12', a: 0.002, r: 0.02, lp: 5200 },
    leadV: { wave: 'p25', vib: 0.006, dec: 0.25, sus: 0.7, r: 0.06 },
    mix: { drums: 1.25, bass: 0.36, arp: 0.13, lead: 0.26 },
    echo: [3, 0.38, 0.32],
    sec: {
      I: { chords: ['Am', 'Am'], drums: ['K...K...K...K...', 'K...K...K.K.SsSS'], bass: 'R.OR.OR.R.ORO.5.' },
      A: {
        chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'G', 'E'],
        drums: ['K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh',
          'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkS.SsSsSS'],
        bass: 'R.OR.OR.R.ORO.5.',
        arp: 'xxxxxxxxxxxxxxxx'
      },
      B: {
        like: 'A',
        drums: ['C.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.ho',
          'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkK.h.S.hh', 'K.h.S.hkS.SsSsSS'],
        lead: 'E5:3 E5:3 D5:2 C5:2 D5:2 E5:4 | A4:3 C5:3 F5:4 E5:2 D5:2 C5:2 | G5:3 E5:3 C5:2 G4:2 C5:2 E5:4 | D5:6 B4:2 D5:2 G5:6 |' +
          'E5:3 E5:3 D5:2 C5:2 D5:2 E5:2 A5:2 | C6:3 A5:3 F5:2 A5:2 C6:2 ~D6:4 | B5:3 G5:3 D5:2 G5:2 B5:2 D6:4 | ~E6:8 D6:2 C6:2 B5:2 G#5:2'
      },
      B2: { like: 'B', arp: 'x.x.x.x.x.x.x.xx', bass: 'R.R.O.R.R.RO..5O' },
      C: {
        chords: ['Dm', 'Am/C', 'Bb', 'E', 'F', 'G', 'Esus4', 'E'],
        drums: ['C.h.h.h.S.h.h.hk', 'K.h.h.h.S.h.h.hk', 'K.h.h.h.S.h.h.hk', 'K.h.h.h.S.h.k.S.',
          'K.h.h.h.S.h.h.hk', 'K.h.h.h.S.h.h.hk', 'K.h.h.h.S.h.h.hk', 'K.h.S.h.SsSsSSSS'],
        bass: 'R.......O...5.R.',
        arp: 'x...............', arpMode: 'fast',
        lead: 'F5:8 E5:4 D5:4 | E5:12 C5:4 | D5:8 F5:4 Bb5:4 | G#5:12 B5:4 | A5:8 C6:4 A5:4 | B5:8 D6:4 B5:4 | A5:16 | G#5:8 B5:4 E6:4'
      }
    }
  },

  garden: {
    bpm: 86, swing: 0.22, loop: 0,
    order: ['V', 'H', 'H2', 'Br', 'H'],
    lofi: 3800, wobble: 7, crackle: 0.05,
    bassLo: 33,
    bassV: { wave: 'tri', a: 0.006, r: 0.08 },
    stabV: { wave: 'p50', lp: 1700, a: 0.006, dec: 0.35, sus: 0.25, r: 0.12, unison: 7 },
    arpV: { wave: 'p25', a: 0.003, r: 0.05, lp: 2600 },
    leadV: { wave: 'p50', lp: 2400, vib: 0.007, a: 0.01, dec: 0.3, sus: 0.65, r: 0.08 },
    mix: { drums: 1.45, bass: 0.36, stab: 0.17, arp: 0.13, lead: 0.24 },
    echo: [3, 0.42, 0.34],
    stabLo: 55,
    sec: {
      V: {
        chords: ['Am9', 'D9', 'Am9', 'D9', 'Fmaj7', 'E7#9', 'Am9', 'E7'],
        drums: ['K.h.S.hkh.K.S.h.', 'K.h.S.h.h.KKS.hg', 'K.h.S.hkh.K.S.h.', 'K.h.S.h.h.KKS.hg',
          'K.h.S.hkh.K.S.h.', 'K.h.S.h.h.KKS.hg', 'K.h.S.hkh.K.S.h.', 'K.h.S.h.h.KkS.So'],
        bass: 'R.....R.5..O..b.',
        stab: 'x.....x...x.....'
      },
      H: {
        like: 'V',
        lead: 'r:4 E5:2 G5:2 ~A5:6 G5:2 | E5:3 D5:3 C5:2 r:4 A4:2 C5:2 | D5:3 E5:3 ~G5:6 E5:2 D5:2 | C5:2 A4:2 r:2 F#5:4 E5:6 |' +
          'r:2 A5:2 G5:2 E5:2 ~C6:6 B5:2 | G5:4 G#5:2 B5:2 D6:6 r:2 | C6:3 B5:3 A5:4 E5:4 G5:2 | ~G#5:10 r:6'
      },
      H2: { like: 'H', arp: '..x...x...x.x...', stab: 'x.....x.........' },
      Br: {
        chords: ['Dm9', 'G13', 'Cmaj9', 'E7#9', 'Dm9', 'G13', 'Cmaj9', 'E7#9'],
        drums: ['K.h...h.h.K...h.', 'K.h...h.h.K...h.', 'K.h...h.h.K...h.', 'K.h...h.h.K.S.hg',
          'K.h.S.h.h.K.S.h.', 'K.h.S.h.h.K.S.h.', 'K.h.S.hkh.K.S.h.', 'K.h.S.h.S.SgS.So'],
        bass: 'R.......R.....5.',
        arp: 'x.x.x.x.x.x.x.x.'
      }
    }
  },

  motorcycles: {
    bpm: 150, loop: 1,
    order: ['I', 'A', 'A2', 'B', 'D', 'A2'],
    bassLo: 33,
    bassV: { wave: 'saw', lp: 520, env: 2600, envT: 0.05, q: 4, a: 0.002, r: 0.03 },
    stabV: { wave: 'p25', lp: 3200, a: 0.002, dec: 0.09, sus: 0.35, r: 0.03, unison: 9 },
    arpV: { wave: 'p12', a: 0.002, r: 0.02, lp: 5000 },
    leadV: { wave: 'p50', vib: 0.008, dec: 0.25, sus: 0.7, r: 0.05, lp: 4200 },
    mix: { drums: 1.1, bass: 0.36, stab: 0.2, arp: 0.11, lead: 0.22 },
    echo: [2, 0.3, 0.22],
    stabLo: 52,
    sec: {
      I: { chords: ['E5', 'E5'], drums: ['K...K...K...K...', 'K...K...K.K.SsSS'], bass: 'RRO.RRO.RRO.RO5O' },
      A: {
        chords: ['E5', 'E5', 'C5', 'D5', 'E5', 'E5', 'C5', 'B5'],
        drums: ['C.hkS.hkK.hkS.hS', 'K.hkS.hkK.hkS.hS', 'K.hkS.hkK.hkS.hS', 'K.hkS.hkK.hkS.hS',
          'K.hkS.hkK.hkS.hS', 'K.hkS.hkK.hkS.hS', 'K.hkS.hkK.hkS.hS', 'K.hkS.hkSsSsSSSS'],
        bass: 'RRO.RRO.RRO.RO5O',
        stab: 'x..x..x.x..x.x..',
        lead: 'E5:2 G5:2 A5:2 B5:4 A5:2 G5:2 A5:2 | B5:6 D6:2 B5:2 A5:2 G5:2 A5:2 | G5:2 E5:2 G5:2 C6:4 B5:2 G5:2 E5:2 | F#5:6 A5:2 D6:4 C6:2 A5:2 |' +
          'E5:2 G5:2 A5:2 B5:4 A5:2 B5:2 D6:2 | E6:6 D6:2 B5:2 G5:2 A5:2 B5:2 | C6:4 B5:2 A5:2 G5:4 E5:2 G5:2 | F#5:8 D#5:4 B4:4'
      },
      A2: { like: 'A', arp: 'xxxxxxxxxxxxxxxx' },
      B: {
        chords: ['Am', 'Am', 'C', 'D', 'Am', 'Am', 'B', 'B'],
        drums: ['C.h.S.h.K.h.S.hk', 'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.h.S.SS',
          'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.h.S.hk', 'K.h.S.h.K.hkS.hk', 'K.hkS.hkSsSsSSSS'],
        bass: 'R.R.O.R.R.R.O.5.',
        arp: 'xxxxxxxxxxxxxxxx',
        lead: 'A5:8 C6:4 E6:4 | D6:4 C6:4 B5:4 A5:4 | G5:8 E5:4 G5:4 | A5:12 F#5:4 | A5:8 C6:4 E6:4 | G6:4 E6:4 D6:4 C6:4 | D#6:8 B5:8 | B5:4 D#6:4 F#6:8'
      },
      D: {
        chords: ['E5', 'E5', 'E5', 'E5'],
        drums: ['K...K...K...K...', 'K...K...K...K...', 'K.K.K.K.K.K.K.K.', 'KKKKKKKKSsSsSSSS'],
        bass: ['R...............', 'R.......R.......', 'R...R...R...R...', 'R.R.R.R.O.O.O.O.'],
        stab: ['x...............', '........x.......', 'x.......x.......', 'x...x...x.x.x.x.']
      }
    }
  }
};
