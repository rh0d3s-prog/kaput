/* gen-dress: real names for the jobs the generator writes (today's job, random jobs, inspections and rated jobs).
   KS.generate2 calls its parts Wire 1, Motor 2 and Gauge 1; no shop talks like that. The board, the fault and par stay
   exactly as they were drawn: only the words change (the board takes the electric skin, whose words are plain), the same way every time for the same board. Names are at most 16
   letters and never repeat on a board. A load's name must read as what it is: no "clock" or "screen" in a motor's name
   (SIG_LOOKS would call it dark), and no whole wiring word such as "feed" (SIG_ELEC_WIRING would give it a cable's faults). */
var GEN_PLACES = {
  'Boiler room': { Motor: ['Burner motor', 'Feeder motor', 'Vent motor'], Heater: ['Oil heater', 'Tank heater', 'Pipe heater'], Lamp: ['Work lamp', 'Stair lamp', 'Alarm lamp'], Fan: ['Draft fan', 'Room fan', 'Exhaust fan'], Gauge: ['Boiler gauge', 'Water gauge', 'Stack gauge'] },
  'Print shop': { Motor: ['Press motor', 'Feeder motor', 'Cutter motor'], Heater: ['Glue heater', 'Dryer heater', 'Roller heater'], Lamp: ['Table lamp', 'Press lamp', 'Exit lamp'], Fan: ['Dryer fan', 'Ink fan', 'Exhaust fan'], Gauge: ['Ink gauge', 'Press gauge', 'Dryer gauge'] },
  'Pump house': { Motor: ['Intake motor', 'Strainer motor', 'Valve motor'], Heater: ['Frost heater', 'Pipe heater', 'Room heater'], Lamp: ['Yard lamp', 'Door lamp', 'Alarm lamp'], Fan: ['Cooling fan', 'Roof fan', 'Exhaust fan'], Gauge: ['Flow gauge', 'Tank gauge', 'Well gauge'] },
  'Signal box': { Motor: ['Gate motor', 'Switch motor', 'Bell motor'], Heater: ['Rail heater', 'Cabin heater', 'Point heater'], Lamp: ['Red lamp', 'Green lamp', 'Gate lamp'], Fan: ['Cabinet fan', 'Cabin fan', 'Roof fan'], Gauge: ['Track gauge', 'Line gauge', 'Panel gauge'] },
  'Studio': { Motor: ['Tape motor', 'Curtain motor', 'Stage motor'], Heater: ['Booth heater', 'Floor heater', 'Desk heater'], Lamp: ['On-air lamp', 'Key lamp', 'Desk lamp'], Fan: ['Rack fan', 'Booth fan', 'Ceiling fan'], Gauge: ['Level gauge', 'Line gauge', 'Rack gauge'] },
  'Workshop': { Motor: ['Saw motor', 'Drill motor', 'Lathe motor'], Heater: ['Glue heater', 'Shop heater', 'Floor heater'], Lamp: ['Bench lamp', 'Work lamp', 'Door lamp'], Fan: ['Dust fan', 'Shop fan', 'Ceiling fan'], Gauge: ['Lathe gauge', 'Air gauge', 'Bench gauge'] },
  'Clock tower': { Motor: ['Dial motor', 'Bell motor', 'Winder motor'], Heater: ['Dial heater', 'Stair heater', 'Room heater'], Lamp: ['Dial lamp', 'Stair lamp', 'Roof lamp'], Fan: ['Attic fan', 'Loft fan', 'Roof fan'], Gauge: ['Wind gauge', 'Bell gauge', 'Dial gauge'] },
  'Lab bench': { Motor: ['Stirrer motor', 'Mixer motor', 'Pump motor'], Heater: ['Plate heater', 'Bath heater', 'Oven heater'], Lamp: ['Bench lamp', 'Hood lamp', 'Sample lamp'], Fan: ['Hood fan', 'Cooling fan', 'Dryer fan'], Gauge: ['Bath gauge', 'Vacuum gauge', 'Gas gauge'] }
};
var GEN_PARTS = {
  supply: ['Main supply', 'Second supply', 'Third supply'],
  wire: ['Wall cable', 'Floor cable', 'Attic cable', 'Panel wire', 'Door wire', 'Long cable', 'Back wire', 'Side cable', 'Front wire', 'Ceiling cable', 'Short wire', 'Outer cable'],
  buffer: ['Power relay', 'Line relay', 'Motor relay', 'Panel relay'],
  regulator: ['Main regulator', 'Line regulator', 'Panel regulator', 'Side regulator'],
  filter: ['Line filter', 'Surge filter', 'Panel filter'],
  and: ['Door interlock', 'Safety interlock', 'Panel interlock', 'Side interlock'],
  or: ['Transfer switch', 'Twin feed', 'Either feed', 'Second feed'],
  not: ['Backup relay', 'Idle relay', 'Night relay'],
  fuse: ['Main fuse', 'Line fuse', 'Panel fuse', 'Cabinet fuse'],
  'switch': ['Wall switch', 'Key switch', 'Door switch', 'Panel switch', 'Foot switch', 'Side switch']
};
// What a closed module holds, in the same plain words (no gate names outside the Logic shop).
var GEN_HOLDS = { 'and gate': 'interlock', 'or gate': 'twin feed', inverter: 'backup relay', driver: 'relay', load: 'device', clock: 'timer' };
function genHolds(line) {
  return line.replace(/^Holds ([^.]+)\./, function (all, list) {
    var L = list.split(', ').map(function (x) {
      var m = /^(?:(\d+) x )?(.+)$/.exec(x), n = Number(m[1]) || 1, w = GEN_HOLDS[m[2]] || m[2];
      return n > 1 ? n + ' ' + (/ch$/.test(w) ? w + 'es' : w + 's') : (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
    });
    return 'Holds ' + (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]) + '.';
  });
}
function genDress(rig) {
  var place = '', k;
  for (k in GEN_PLACES) if (String(rig.title).indexOf(k + ' ') === 0) place = k;
  if (!place) return rig;
  var P = GEN_PLACES[place], s = hashStr(rig.title + '|' + rig.parts.map(function (p) { return p.n + p.x + p.y; }).join(',')), seen = {}, map = {}, used = {};
  var parts = rig.parts.map(function (p) {
    var base = p.n.replace(/ ([A-Z]|\d+)$/, ''), L = p.t === 'load' || p.t === 'meter' ? P[base] : GEN_PARTS[p.t], q = {}, f, n = p.n;
    if (L) {
      var i = seen[base] = (seen[base] || 0) + 1, at = (p.t === 'supply' ? 0 : s % L.length) + i - 1, round = i > L.length ? ' ' + (Math.floor((i - 1) / L.length) + 1) : '';
      n = L[at % L.length] + round;
      // A second time round the list, the number can push a long name past 16 letters: take the next name that fits.
      if (round && (n.length > 16 || used[n])) for (var j = 1; j < L.length; j++) { var alt = L[(at + j) % L.length] + round; if (alt.length <= 16 && !used[alt]) { n = alt; break; } }
      if (n.length > 16) n = p.n;
    }
    if (used[n]) n = p.n;
    used[n] = 1; map[p.n] = n;
    for (f in p) if (Object.prototype.hasOwnProperty.call(p, f)) q[f] = p[f];
    q.n = n;
    return q;
  });
  // A single regulator, filter or divider needs no number.
  parts.forEach(function (q, i) {
    var m = /^(.+) 1$/.exec(q.n), old = rig.parts[i].n;
    if (m && map[old] === old && !used[m[1]] && !used[m[1] + ' 2']) { q.n = map[old] = m[1]; used[m[1]] = 1; }
  });
  var re = new RegExp('(?:' + Object.keys(map).sort(function (a, b) { return b.length - a.length; }).map(function (n) { return n.replace(/[^A-Za-z0-9 ]/g, '\\$&'); }).join('|') + ')(?![A-Za-z0-9])', 'g');
  var say = function (t) { return String(t || '').replace(re, function (n) { return map[n]; }).slice(0, 200); };
  var out = {};
  for (k in rig) if (Object.prototype.hasOwnProperty.call(rig, k)) out[k] = rig[k];
  out.parts = parts;
  if (!out.skin) out.skin = 'electric';
  out.story = say(rig.story);
  if (rig.modules) out.modules = rig.modules.map(function (m) { var c = {}, f; for (f in m) if (Object.prototype.hasOwnProperty.call(m, f)) c[f] = m[f]; if (c.line) c.line = say(genHolds(c.line));
    c.name = String(c.name).replace(/^Logic card/, 'Control card'); return c; });
  return out;
}
