/* chip tunes, desk: the screen and paper shops (format in chip.js, brief in docs/chip-music.md). All original.
     computers    darksynth in F minor, 110 bpm, detuned saw bass, claps, falling 16th arps, the pump, a low square hook
     electronics  chip acid electro in F# minor, 126 bpm, squelching resonant bass riff, 909 open hats, a stuttered pulse hook
     logic        minimal techno in D dorian, 116 bpm, off-beat bass, dry syncopated stabs, rimshots, a clipped plink motif
     clinical     tense minimal in B aeolian, 84 bpm, lub-dub heartbeat kick, monitor-beep arp, long echo, a phrygian bridge
     money        heist boom bap in C minor, 96 bpm, brassy saw stabs, half-step slides in the bass, a blues-note spy riff
     grammar      chip bossa in F dorian, 90 bpm, rimshot clave and brushed shaker, walking bass, muted keys, a typed riff */

CHIP_SONGS.computers = { level: 0.92,
  bpm: 110, loop: 1,
  order: ['I', 'A', 'B', 'Br', 'C', 'B2'],
  pump: 0.45,
  bassV: { wave: 'saw', unison: 10, lp: 380, env: 1600, envT: 0.08, q: 3, a: 0.002, r: 0.03 },
  stabV: { wave: 'saw', unison: 14, lp: 1300, env: 3200, envT: 0.1, q: 2, a: 0.003, dec: 0.16, sus: 0.3, r: 0.06 },
  arpV: { wave: 'p25', a: 0.002, r: 0.02, lp: 3800 },
  leadV: { wave: 'square', lp: 2800, vib: 0.005, a: 0.004, dec: 0.3, sus: 0.6, r: 0.06, unison: 6 },
  arpMode: 'down',
  mix: { drums: 1.2, bass: 0.36, stab: 0.17, arp: 0.12, lead: 0.24 },
  echo: [3, 0.45, 0.3],
  sec: {
    I: {
      chords: ['Fm', 'Fm', 'Fm', 'Fm'],
      drums: ['k...k...k...k...', 'k...k...k...k...', 'k...k...k...k...', 'k...k...k.k.cccc'],
      bass: ['................', '................', 'R.ROR.O.R.ROR.5b', 'R.ROR.O.R.ROR.5b'],
      arp: 'xxxxxxxxxxxxxxxx'
    },
    A: {
      chords: ['Fm', 'Fm', 'Db', 'Eb', 'Fm', 'Fm', 'Bbm', 'C'],
      drums: ['C.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.rr',
        'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.ccc.cc'],
      bass: 'R.ROR.O.R.ROR.5b',
      arp: 'xxxxxxxxxxxxxxxx',
      stab: 'x.....x.....x...'
    },
    B: {
      like: 'A',
      lead: 'F4:3 Ab4:3 C5:2 r:2 Eb4:2 F4:4 | r:2 C5:2 Bb4:2 Ab4:2 G4:4 Ab4:2 r:2 | F4:3 Ab4:3 Db5:2 r:2 C5:2 Ab4:4 | r:2 Bb4:2 G4:2 Eb4:2 ~G4:6 r:2 |' +
        'F4:3 Ab4:3 C5:2 r:2 Eb4:2 F4:4 | r:2 C5:2 Eb5:2 F5:2 Eb5:4 C5:2 r:2 | Db5:3 C5:3 Bb4:2 r:2 F4:2 Bb4:4 | C5:6 E4:2 G4:2 Bb4:2 ~C5:4'
    },
    Br: {
      chords: ['Db', 'Eb', 'Fm', 'C'],
      drums: ['....c.......c...', '....c.......c...', '....c.......c..z', 'k.k.k.k.kkkkcccc'],
      bass: 'R...............',
      stab: 'x.......x.......',
      lead: 'r:4 F5:2 r:2 Eb5:2 r:2 C5:4 | r:4 G5:2 r:2 Eb5:2 r:2 Bb4:4 | r:4 Ab5:2 r:2 F5:2 r:2 C5:4 | E5:4 G5:4 Bb5:4 C6:4'
    },
    C: {
      chords: ['Bbm', 'Bbm', 'Db', 'C', 'Bbm', 'Db', 'Eb', 'C'],
      drums: ['C.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.rr',
        'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.hzc.hk', 'k.hzc.hzk.ccc.cc'],
      bass: 'O.R.O.R.O.R.O.RO',
      arp: 'x.......x.......', arpMode: 'fast',
      lead: 'Bb4:2 r:2 Bb4:2 Db5:2 r:2 F5:4 r:2 | Eb5:2 Db5:2 C5:2 Bb4:2 r:2 Ab4:4 r:2 | Ab4:2 r:2 Ab4:2 Db5:2 r:2 F5:4 r:2 | E5:6 C5:2 G4:2 Bb4:2 C5:4 |' +
        'Bb4:2 r:2 Bb4:2 Db5:2 r:2 F5:4 r:2 | Ab5:4 F5:2 Db5:2 r:2 C5:4 r:2 | G5:3 Eb5:3 Bb4:2 r:2 G4:2 Bb4:4 | C5:4 E5:4 G5:4 r:4'
    },
    B2: { like: 'B', leadShift: 12, bass: 'RR.RR.RO.RR.R5.O', arp: 'x.xxx.xxx.xxx.xx' }
  }
};

CHIP_SONGS.electronics = { level: 1.23,
  bpm: 126, loop: 1,
  order: ['I', 'A', 'B', 'D', 'B2', 'C'],
  bassLo: 30,
  bassV: { wave: 'saw', lp: 260, env: 3400, envT: 0.045, q: 14, a: 0.002, dec: 0.15, sus: 0.6, r: 0.02 },
  stabV: { wave: 'p25', lp: 1800, env: 5200, envT: 0.05, q: 4, a: 0.001, dec: 0.08, sus: 0.1, r: 0.03 },
  arpV: { wave: 'p12', lp: 2000, env: 6400, envT: 0.05, q: 5, a: 0.001, r: 0.02 },
  leadV: { wave: 'p12', lp: 4200, vib: 0.007, a: 0.002, dec: 0.18, sus: 0.5, r: 0.04 },
  arpMode: 'updown',
  mix: { drums: 1.15, bass: 0.36, stab: 0.18, arp: 0.13, lead: 0.23 },
  echo: [3, 0.5, 0.34],
  sec: {
    I: {
      chords: ['F#m7', 'F#m7', 'F#m7', 'F#m7'],
      drums: ['..o...o...o...o.', '..o...o...o...o.', 'k.o.k.o.k.o.k.o.', 'k.o.k.o.k.ozSSSS'],
      bass: 'RRO.R5ORb.RO.R7O'
    },
    A: {
      chords: ['F#m7', 'F#m7', 'Dmaj7', 'E', 'F#m7', 'F#m7', 'Bm7', 'C#7'],
      drums: ['C.ozx.ozk.ozx.oz', 'k.ozx.ozk.ozx.oz', 'k.ozx.ozk.ozx.oz', 'k.ozx.ozk.ozx.SS',
        'k.ozx.ozk.ozx.oz', 'k.ozx.ozk.ozx.oz', 'k.ozx.ozk.ozx.oz', 'k.ozx.ozkSkSSSSS'],
      bass: 'RRO.R5ORb.RO.R7O',
      arp: 'x.xx.xx.x.xx.xx.'
    },
    B: {
      like: 'A',
      lead: 'F#5:2 F#5:2 r:2 A5:2 r:2 C#6:2 B5:2 A5:2 | r:2 E5:2 F#5:4 r:4 C#5:4 | F#5:2 F#5:2 r:2 A5:2 r:2 C#6:2 E6:2 C#6:2 | B5:4 G#5:4 E5:2 r:2 ~B5:4 |' +
        'F#5:2 F#5:2 r:2 A5:2 r:2 C#6:2 B5:2 A5:2 | r:2 E5:2 F#5:4 r:2 A5:2 C#6:4 | D6:3 C#6:3 B5:2 r:2 A5:2 F#5:4 | G#5:4 F5:2 C#5:2 B4:4 r:4'
    },
    D: {
      chords: ['F#m', 'F#m', 'F#m', 'F#m'],
      drums: ['..z...z...z...z.', '..z...z...z...z.', 'k...k...k...k...', 'k.k.k.k.kkkkSSSS'],
      bass: 'RRO.R5ORb.RO.R7O'
    },
    B2: { like: 'B', bass: 'R.ORR.O5R.ORR.Ob', arp: 'x...x...x...x...', arpMode: 'fast', stab: 'x..x..x...x..x..' },
    C: {
      chords: ['Bm7', 'Bm7', 'Dmaj7', 'C#7', 'Bm7', 'Bm7', 'Dmaj7', 'C#7#9'],
      drums: ['C.oz..ozx.oz..oz', 'k.oz..ozx.oz..oz', 'k.oz..ozx.oz..oz', 'k.oz..ozx.oz..oz',
        'k.oz..ozx.oz..oz', 'k.oz..ozx.oz..oz', 'k.oz..ozx.oz..oz', 'k.ozx.ozSSSSSSSS'],
      bass: 'R.......R..O..R.',
      stab: 'x..x..x...x..x..',
      lead: 'D5:3 F#5:3 A5:2 r:4 B5:4 | A5:2 F#5:2 r:2 D5:2 E5:4 r:4 | C#6:3 A5:3 F#5:2 r:4 E5:4 | F5:4 G#5:4 B5:4 r:4 |' +
        'D5:3 F#5:3 A5:2 r:4 B5:4 | D6:2 C#6:2 B5:2 A5:2 F#5:4 r:4 | E5:3 F#5:3 A5:2 r:4 C#6:4 | C#6:4 E6:2 r:2 C#6:4 G#5:4'
    }
  }
};

CHIP_SONGS.logic = { level: 1.06,
  bpm: 116, loop: 1,
  order: ['I', 'A', 'B', 'C', 'Br', 'B2'],
  pump: 0.2,
  bassV: { wave: 'square', lp: 520, a: 0.002, dec: 0.1, sus: 0.45, r: 0.02 },
  stabV: { wave: 'p25', lp: 2600, a: 0.001, dec: 0.05, sus: 0, r: 0.02 },
  arpV: { wave: 'p12', a: 0.001, dec: 0.04, sus: 0, r: 0.01, lp: 4500 },
  leadV: { wave: 'square', lp: 2200, env: 5000, envT: 0.04, q: 3, a: 0.002, dec: 0.1, sus: 0.3, r: 0.03 },
  mix: { drums: 1.3, bass: 0.36, stab: 0.17, arp: 0.11, lead: 0.24 },
  echo: [3, 0.22, 0.12],
  sec: {
    I: {
      chords: ['Dm7', 'Dm7', 'Dm7', 'Dm7'],
      drums: ['k...k...k...k...', 'k...k...k...k...', 'k...k...k...k...', 'k...k...k.r.r.rr'],
      bass: ['................', '................', '..R...R...R...R.', '..R...R...R...R.']
    },
    A: {
      chords: ['Dm7', 'Dm7', 'G9', 'G9', 'Dm7', 'Dm7', 'Fmaj7', 'G'],
      drums: ['C.zrk.zzk.rzk.zr', 'k.zrk.zzk.rzk.zr', 'k.zrk.zzk.rzk.zr', 'k.zrk.zzk.rzk.oo',
        'k.zrk.zzk.rzk.zr', 'k.zrk.zzk.rzk.zr', 'k.zrk.zzk.rzk.zr', 'k.zrk.zzkrrrrrrr'],
      bass: '..R...R...R...R.',
      stab: '...x.....x....x.'
    },
    B: {
      like: 'A',
      lead: 'A4:2 r:1 C5:1 r:2 D5:2 r:2 A4:1 r:1 G4:2 r:2 | A4:2 r:1 C5:1 r:2 D5:2 r:2 F5:1 r:1 E5:2 D5:2 |' +
        'B4:2 r:1 D5:1 r:2 F5:2 r:2 B4:1 r:1 A4:2 r:2 | B4:2 r:1 D5:1 r:2 F5:2 r:2 D5:1 r:1 B4:2 G4:2 |' +
        'A4:2 r:1 C5:1 r:2 D5:2 r:2 A4:1 r:1 G4:2 r:2 | A4:2 r:1 C5:1 r:2 D5:2 r:2 F5:1 r:1 E5:2 D5:2 |' +
        'A4:2 r:1 C5:1 r:2 E5:2 r:2 C5:1 r:1 A4:2 r:2 | B4:2 r:1 D5:1 r:2 G5:2 r:2 F5:1 r:1 D5:2 B4:2'
    },
    C: {
      chords: ['Fmaj7', 'G', 'Dm7', 'Dm7', 'Fmaj7', 'G', 'Am7', 'Am7'],
      drums: ['..h...h...h...h.', '..h...h...h...h.', 'k.zrk.zzk.rzk.zr', 'k.zrk.zzk.rzk.zr',
        '..h...h...h...h.', '..h...h...h...h.', 'k.zrk.zzk.rzk.zr', 'k.zrk.zzkrkrk.tt'],
      bass: '..R...R...R..5R.',
      stab: '...x.....x....x.',
      arp: 'xxxxxxxxxxxxxxxx', arpMode: 'up'
    },
    Br: {
      chords: ['Dm7', 'Dm7', 'G9', 'G9'],
      drums: ['r.......r.......', 'r.......r...r.r.', '................', 'k.k.k.k.krkrkrrr'],
      bass: ['R...............', 'R.......-.......', '................', '..R...R...R...R.'],
      stab: ['x...............', '................', 'x...............', '................'],
      lead: 'D5:1 r:15 | r:8 A4:1 r:7 | F5:1 r:3 E5:1 r:3 D5:1 r:3 C5:1 r:3 | r:16'
    },
    B2: { like: 'B', arp: '..x...x...x...x.', bass: '..R...R..OR...R5' }
  }
};

CHIP_SONGS.clinical = { level: 1.35,
  bpm: 84, loop: 1,
  order: ['I', 'A', 'B', 'Br', 'C', 'B2'],
  lofi: 9000,
  bassV: { wave: 'tri', a: 0.004, dec: 0.4, sus: 0.5, r: 0.08 },
  stabV: { wave: 'p50', lp: 1200, a: 0.002, dec: 0.1, sus: 0.1, r: 0.05 },
  arpV: { wave: 'sine', a: 0.001, dec: 0.08, sus: 0, r: 0.02 },
  leadV: { wave: 'p12', lp: 3400, a: 0.002, dec: 0.15, sus: 0.35, r: 0.1, vib: 0.005 },
  arpMode: 'updown',
  mix: { drums: 1.35, bass: 0.36, stab: 0.16, arp: 0.14, lead: 0.24 },
  echo: [6, 0.5, 0.38],
  sec: {
    I: {
      chords: ['Bm', 'Bm', 'Bm', 'Bm'],
      drums: ['k..k............', 'k..k............', 'k..k....z.z.z.z.', 'k..k....r.r.rrrr'],
      bass: ['................', '................', 'R..R.......R..5.', 'R..R.......R..5.'],
      arp: 'x...............'
    },
    A: {
      chords: ['Bm', 'Bm', 'Gmaj7', 'Gmaj7', 'Em7', 'Em7', 'F#m', 'Bsus2'],
      drums: ['C..k..z.S..z..zr', 'k..k..z.S..z..zr', 'k..k..z.S..z..zr', 'k..k..z.S..zrrrr',
        'k..k..z.S..z..zr', 'k..k..z.S..z..zr', 'k..k..z.S..z..zr', 'k..k..z.S.SSrrrr'],
      bass: 'R..R.......R..5.',
      arp: 'x.......x.......'
    },
    B: {
      like: 'A',
      lead: 'F#5:1 r:2 F#5:1 r:2 D5:2 r:2 E5:2 F#5:4 | r:4 B4:2 D5:2 C#5:4 r:4 | F#5:1 r:2 F#5:1 r:2 D5:2 r:2 E5:2 B4:4 | r:4 D5:2 B4:2 A4:4 r:4 |' +
        'G5:1 r:2 G5:1 r:2 E5:2 r:2 F#5:2 G5:4 | r:4 B5:2 A5:2 G5:4 r:4 | A5:1 r:2 A5:1 r:2 F#5:2 r:2 E5:2 C#5:4 | C#5:6 B4:2 r:8'
    },
    Br: {
      chords: ['Bm', 'C', 'Bm', 'C'],
      drums: ['k..k............', 'k..k............', 'k..k............', 'k..k....k.k.kkkk'],
      bass: 'R...............',
      arp: 'x...............',
      stab: 'x...............',
      lead: 'F#5:2 r:14 | G5:2 r:14 | F#5:2 r:6 D5:2 r:6 | E5:2 r:6 C5:4 r:4'
    },
    C: {
      chords: ['Em7', 'Em7', 'C', 'C', 'Gmaj7', 'Gmaj7', 'F#m', 'F#7'],
      drums: ['C..k..zzS.zk..zz', 'k..k..zzS.zk..zz', 'k..k..zzS.zk..zz', 'k..k..zzS.zk..zz',
        'k..k..zzS.zk..zz', 'k..k..zzS.zk..zz', 'k..k..zzS.zk..zz', 'k..k..zzS.SSrrrr'],
      bass: 'R..R..O.R..R5.O.',
      arp: 'xxxxxxxxxxxxxxxx', arpMode: 'down',
      lead: 'B4:2 E5:2 G5:2 r:2 F#5:2 E5:2 D5:4 | r:8 E5:2 r:2 B4:4 | C5:2 E5:2 G5:2 r:2 B5:2 G5:2 E5:4 | r:8 G5:2 r:2 E5:4 |' +
        'D5:2 G5:2 B5:2 r:2 A5:2 G5:2 F#5:4 | r:8 D5:2 r:2 B4:4 | C#5:2 F#5:2 A5:2 r:2 G5:2 F#5:2 E5:4 | A#4:4 C#5:4 E5:4 F#5:4'
    },
    B2: {
      like: 'B',
      drums: ['C..k..z.S..z..zr', 'k..k..z.S.rz..zr', 'k..k..z.S.rz..zr', 'k..k..z.S..zrrrr',
        'k..k..z.S.rz..zr', 'k..k..z.S.rz..zr', 'k..k..z.S.rz..zr', 'k..k..z.S.SSrrrr'],
      arp: '..x...x...x...x.'
    }
  }
};

CHIP_SONGS.money = { level: 0.85,
  bpm: 96, swing: 0.12, loop: 1,
  order: ['I', 'A', 'B', 'Br', 'B2', 'C'],
  lofi: 7000, wobble: 3,
  bassV: { wave: 'p50', lp: 600, env: 1400, envT: 0.1, q: 2, a: 0.003, r: 0.05 },
  stabV: { wave: 'saw', unison: 16, lp: 2200, env: 4200, envT: 0.08, q: 2, a: 0.003, dec: 0.12, sus: 0.3, r: 0.06 },
  arpV: { wave: 'p12', a: 0.002, r: 0.02, lp: 4000 },
  leadV: { wave: 'p25', vib: 0.01, a: 0.004, dec: 0.2, sus: 0.6, r: 0.05, lp: 3000 },
  mix: { drums: 1.4, bass: 0.36, stab: 0.2, arp: 0.1, lead: 0.24 },
  echo: [2, 0.3, 0.2],
  sec: {
    I: {
      chords: ['Cm', 'Cm'],
      drums: ['................', 'K.hrS.hKh.SgSgSS'],
      bass: 'R..R..vR..5.O.b.',
      stab: ['................', 'x......x..x.....']
    },
    A: {
      chords: ['Cm', 'Cm', 'Ab7', 'G7#9', 'Cm', 'Cm', 'Db', 'G7#9'],
      drums: ['C.hrS.hKh.rhS.Kh', 'K.hrS.hKh.rhS.Kh', 'K.hrS.hKh.rhS.Kh', 'K.hrS.hKh.rhS.SS',
        'K.hrS.hKh.rhS.Kh', 'K.hrS.hKh.rhS.Kh', 'K.hrS.hKh.rhS.Kh', 'K.hrS.hKh.SgSgSS'],
      bass: 'R..R..vR..5.O.b.',
      stab: 'x......x..x.....'
    },
    B: {
      like: 'A',
      lead: 'C5:2 r:1 C5:1 Eb5:2 r:2 F5:1 F#5:1 G5:4 r:2 | Bb4:2 C5:2 r:4 G4:2 Bb4:2 C5:4 | C5:2 r:1 C5:1 Eb5:2 r:2 Gb5:2 F5:2 Eb5:2 r:2 | F5:2 D5:2 B4:2 r:2 Bb4:4 G4:4 |' +
        'C5:2 r:1 C5:1 Eb5:2 r:2 F5:1 F#5:1 G5:4 r:2 | Bb4:2 C5:2 r:2 Eb5:2 G5:2 Bb5:2 C6:4 | Ab5:3 F5:3 Db5:2 r:2 C5:2 Ab4:4 | B4:4 D5:2 F5:2 Bb5:4 ~B5:4'
    },
    Br: {
      chords: ['Ab7', 'Ab7', 'G7#9', 'G7#9'],
      drums: ['................', '....c.......c...', '................', 'K.K.S.SKSSSSSSSS'],
      bass: 'R.....vR....5...',
      stab: ['x...............', 'x...............', 'x..x..x.........', 'x...............'],
      lead: 'r:4 Eb5:2 r:2 Gb5:2 r:2 Eb5:4 | r:16 | r:4 B4:2 r:2 D5:2 r:2 F5:4 | G5:8 r:8'
    },
    B2: { like: 'B', stab: 'x..x..x...x..x..', arp: 'x.......x.......', arpMode: 'fast' },
    C: {
      chords: ['Fm7', 'Fm7', 'Cm', 'Cm', 'Fm7', 'Fm7', 'Ab7', 'G7#9'],
      drums: ['C.h..rh.S.h.Kkh.', 'K.h..rh.S.h.Kkh.', 'K.h..rh.S.h.Kkh.', 'K.h..rh.S.h.Kkh.',
        'K.h..rh.S.h.Kkh.', 'K.h..rh.S.h.Kkh.', 'K.h..rh.S.h.Kkh.', 'K.h..rh.S.SgSSSS'],
      bass: 'R......R5..O....',
      stab: 'x.........x.....',
      lead: 'F4:4 Ab4:2 C5:2 r:2 Eb5:4 r:2 | D5:2 C5:2 Ab4:2 r:2 F4:6 r:2 | G4:4 Bb4:2 C5:2 r:2 Eb5:4 r:2 | F5:2 Eb5:2 C5:2 r:2 G4:6 r:2 |' +
        'F4:4 Ab4:2 C5:2 r:2 Eb5:4 r:2 | Ab5:2 G5:2 F5:2 r:2 C5:6 r:2 | Gb5:3 Eb5:3 C5:2 r:2 Ab4:4 r:2 | B4:2 D5:2 F5:2 Bb5:2 ~B5:8'
    }
  }
};

CHIP_SONGS.grammar = { level: 1.08,
  bpm: 90, swing: 0.08, loop: 1,
  order: ['I', 'A', 'B', 'C', 'Br', 'B2'],
  lofi: 5200, wobble: 4,
  stabLo: 53,
  bassV: { wave: 'tri', a: 0.005, dec: 0.3, sus: 0.55, r: 0.06 },
  stabV: { wave: 'tri', unison: 6, lp: 2000, env: 3000, envT: 0.12, a: 0.005, dec: 0.3, sus: 0.2, r: 0.15 },
  arpV: { wave: 'p25', a: 0.003, r: 0.04, lp: 2400 },
  leadV: { wave: 'p50', lp: 1800, env: 3200, envT: 0.08, a: 0.006, dec: 0.25, sus: 0.5, r: 0.08, vib: 0.006 },
  arpMode: 'up',
  mix: { drums: 1.2, bass: 0.36, stab: 0.19, arp: 0.12, lead: 0.25 },
  echo: [3, 0.35, 0.26],
  sec: {
    I: {
      chords: ['Fm9', 'Fm9'],
      drums: ['kzzrzzrzkzrzzrzz', 'kzzrzzrzkzrzSgSS'],
      bass: ['R...3...5...6...', 'R...5...O...b...'],
      stab: '..x..x...x..x...'
    },
    A: {
      chords: ['Fm9', 'Fm9', 'Bb13', 'Bb13', 'Fm9', 'Fm9', 'Ebmaj9', 'C7#9'],
      drums: ['Czzrzzrzkzrzzrzz', 'kzzrzzrzkzrzzrzz', 'kzzrzzrzkzrzzrzz', 'kzzrzzrzkzrzgrgg',
        'kzzrzzrzkzrzzrzz', 'kzzrzzrzkzrzzrzz', 'kzzrzzrzkzrzzrzz', 'kzzrzzrzkzrzSgSS'],
      bass: ['R...3...5...6...', 'R...5...O...b...'],
      stab: '..x..x...x..x...'
    },
    B: {
      like: 'A',
      lead: 'C5:3 Ab4:3 G4:2 r:2 Eb5:2 r:1 C5:3 | r:4 F4:2 Ab4:2 C5:3 Bb4:3 r:2 | D5:3 Bb4:3 G4:2 r:2 F5:2 r:1 D5:3 | r:4 Ab4:2 C5:2 D5:3 C5:3 r:2 |' +
        'C5:3 Ab4:3 G4:2 r:2 Eb5:2 r:1 C5:3 | r:2 F5:2 Eb5:2 C5:2 Ab4:3 G4:3 r:2 | G4:3 Bb4:3 D5:2 r:2 F5:2 r:1 D5:3 | E5:4 Eb5:4 r:2 C5:2 ~E5:4'
    },
    C: {
      chords: ['Abmaj7', 'Abmaj7', 'Gm7', 'Gm7', 'Ebmaj7', 'Ebmaj7', 'C7#9', 'C7#9'],
      drums: ['C...z.z.S...z..z', 'k...z.z.S...z..z', 'k...z.z.S...z..z', 'k...z.z.S...z..z',
        'k...z.z.S...z..z', 'k...z.z.S...z..z', 'k...z.z.S...z..z', 'k...z.z.S.gSSgSS'],
      bass: 'R.......5.......',
      arp: 'x.x.x.x.x.x.x.x.',
      lead: 'Eb5:2 r:2 C5:2 r:2 G5:4 r:4 | r:8 F5:2 Eb5:2 C5:4 | D5:2 r:2 Bb4:2 r:2 F5:4 r:4 | r:8 Eb5:2 D5:2 Bb4:4 |' +
        'G5:2 r:2 Eb5:2 r:2 Bb5:4 r:4 | r:8 Ab5:2 G5:2 Eb5:4 | E5:2 r:2 G5:2 r:2 Bb5:2 r:2 Eb5:4 | E5:6 C5:2 r:8'
    },
    Br: {
      chords: ['Fm9', 'Bb13', 'Fm9', 'C7#9'],
      drums: ['................', '................', 'r..r..r...r..r..', 'kzzrzzrzkgggSSgg'],
      bass: ['R...3...5...6...', 'R...5...O...b...'],
      stab: '..x..x...x..x...'
    },
    B2: { like: 'B', arp: 'x..x..x.x..x..x.', stab: 'x.....x...x.....' }
  }
};
