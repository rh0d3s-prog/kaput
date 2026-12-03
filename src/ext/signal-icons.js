/* signal-icons: how a part looks on the bench, by the kind of system it belongs to. The engine's part types (supply,
   wire, switch, fuse, regulator, buffer, filter, limit, sensor, and, or, not, clock, divider, load, meter) are the
   same everywhere, but a plumbing job is not a circuit and a payroll office is not a schematic, so each skin draws
   them in its own picture language:
     schematic  electric, car, aircraft, phone, hvac and generated jobs: circuit symbols (sigGlyph, signal-board.js)
     water      plumbing, garden: taps, pipes, valves, pumps, tanks, relief valves
     net        network: modems, cables with plugs, switch boxes, routers, screens
     work       process (money, offices): paper stacks, hand-offs, a desk, a stamp, caps, documents
     kitchen    kitchen (cooking, baking): flame, burner knob, thermometer, pot, bowl, sieve, timer, plate
     body       clinic: heart, vessel, gland, cup, shield, a person
     bike       bike: crank, chain, shifter, caliper, clutch plates, a wheel
   A family that has no picture for a type falls back to a neutral box with an arrow, never to a circuit symbol.
   Outputs (loads) keep their lamp circle, coloured by the reading; only the picture inside it changes. Gauges stay
   gauges everywhere: their needle shows the level. Every picture fits about 36 x 36 around the origin, inside the
   50 x 50 tile, and uses the board's own classes (gl, gl thin, gl-dot, gt) so themes and the cleared look apply.
   Nothing here depends on the job's state except a switch's on or off, so no picture can give away an answer. */
var SIG_ICON_FAMILY = { plumbing: 'water', garden: 'water', network: 'net', process: 'work', kitchen: 'kitchen', clinic: 'body', bike: 'bike' };
function sigIconFamily(skin) { return Object.prototype.hasOwnProperty.call(SIG_ICON_FAMILY, skin) ? SIG_ICON_FAMILY[skin] : 'schematic'; }

// Shared pieces.
function sigIcOnOff(on) { return '<text class="gt sw' + (on ? ' on' : '') + '" y="21">' + (on ? 'on' : 'off') + '</text>'; }
function sigIcToggle(on) {
  return '<rect class="gl thin" x="-13" y="-8" width="26" height="14" rx="7"/><circle class="gl-dot" cx="' + (on ? 6 : -6) + '" cy="-1" r="4.6"/>' + sigIcOnOff(on);
}
// Two lines joining into one: AND needs both, OR either. The word says which, as AND and OR do on a schematic.
function sigIcMerge(word) {
  return '<path class="gl" d="M-18 -10 H-4 V10 H-18 M-4 0 H16"/><path class="gl thin" d="M11 -4 L16 0 L11 4"/><text class="gt sw" y="-14">' + word + '</text>';
}
function sigIcArrow() { return '<path class="gl" d="M-17 0 H13"/><path class="gl" d="M7 -6 L14 0 L7 6"/>'; }
function sigIcClock() { return '<circle class="gl" r="11"/><path class="gl thin" d="M0 -7 V0 L5 3"/>'; }
function sigIcLens() { return '<circle class="gl" cx="-3" cy="-3" r="8"/><path class="gl" d="M3 3 L12 12"/>'; }
function sigIcFallback() { return '<rect class="gl thin" x="-14" y="-10" width="28" height="20" rx="4"/><path class="gl" d="M-8 0 H8"/><path class="gl thin" d="M4 -4 L8 0 L4 4"/>'; }

var SIG_ICONS = {
  water: {
    // A tap on a wall pipe: where the water comes from.
    supply: function () { return '<path class="gl" d="M-16 -6 H4 V2 H10 V9"/><path class="gl thin" d="M-5 -6 V-12 M-10 -12 H0 M10 13 V15"/>'; },
    wire: function () { return '<path class="gl" d="M-18 -4 H18 M-18 4 H18"/><path class="gl thin" d="M-12 -7 V7 M12 -7 V7"/>'; },
    // A valve: the handle lies along the pipe when open, across it when shut.
    switch: function (on) {
      return '<path class="gl" d="M-18 2 H-11 M11 2 H18"/><path class="gl" d="M-11 -5 L11 9 V-5 L-11 9 Z"/><path class="gl thin" d="M0 2 V-9"/>' +
        '<path class="gl" d="' + (on ? 'M-8 -10 H8' : 'M0 -16 V-9') + '"/>' + sigIcOnOff(on);
    },
    // A check valve: water passes one way only.
    fuse: function () { return '<path class="gl" d="M-18 0 H-8 M8 0 H18"/><path class="gl" d="M-8 -8 V8 L8 0 Z"/><path class="gl thin" d="M8 -8 V8"/>'; },
    // A pressure regulator: a valve under a spring dome.
    regulator: function () { return '<path class="gl" d="M-18 6 H-11 M11 6 H18"/><path class="gl" d="M-11 -1 L11 13 V-1 L-11 13 Z"/><path class="gl thin" d="M-8 -5 A8 8 0 0 1 8 -5 Z M0 -13 V-5"/>'; },
    buffer: function () { return '<circle class="gl" r="12"/><path class="gl thin" d="M-5 -8 L10 0 L-5 8 Z"/>'; },
    filter: function () { return '<rect class="gl" x="-9" y="-14" width="18" height="27" rx="8"/><path class="gl thin" d="M-9 2 H9"/>'; },
    // A relief valve: a spring holds it shut until the pressure lifts it.
    limit: function () { return '<path class="gl" d="M-18 8 H-11 M11 8 H18"/><path class="gl" d="M-11 2 L11 14 V2 L-11 14 Z"/><path class="gl thin" d="M0 8 V0 L5 -2 L-5 -5 L5 -8 L-5 -11 L0 -13"/>'; },
    and: function () { return sigIcMerge('both'); },
    or: function () { return sigIcMerge('either'); },
    clock: sigIcClock,
    sensor: sigIcLens,
    divider: function () { return '<path class="gl" d="M-18 0 H0 M0 -9 V9 M0 -9 H16 M0 9 H16"/>'; },
    load: { plumbing: '<path class="sig-lamp-x" d="M0 -11 C6 -3 8 1 8 4 A8 8 0 0 1 -8 4 C-8 1 -6 -3 0 -11 Z"/>',
      garden: '<path class="sig-lamp-x" d="M-8 9 C-9 -4 3 -11 10 -10 C11 2 3 10 -8 9 Z M-8 9 L5 -4"/>' }
  },
  net: {
    supply: function () { return '<rect class="gl" x="-14" y="-3" width="28" height="12" rx="2"/><path class="gl thin" d="M-8 -3 L-11 -13 M8 -3 L11 -13"/><circle class="gl-dot" cx="-6" cy="3" r="1.7"/><circle class="gl-dot" cx="0" cy="3" r="1.7"/><circle class="gl-dot" cx="6" cy="3" r="1.7"/>'; },
    wire: function () { return '<path class="gl" d="M-11 0 H11"/><rect class="gl thin" x="-18" y="-5" width="7" height="10" rx="1"/><rect class="gl thin" x="11" y="-5" width="7" height="10" rx="1"/>'; },
    buffer: function () { return '<rect class="gl" x="-15" y="-8" width="30" height="16" rx="2"/><path class="gl thin" d="M-10 2 V4 M-4 2 V4 M2 2 V4 M8 2 V4"/><circle class="gl-dot" cx="10" cy="-3" r="1.6"/>'; },
    regulator: function () { return '<rect class="gl" x="-14" y="-10" width="28" height="20" rx="3"/><path class="gl thin" d="M-7 -4 H7 M3 -7 L7 -4 L3 -1 M7 4 H-7 M-3 1 L-7 4 L-3 7"/>'; },
    switch: sigIcToggle,
    filter: function () { return '<path class="gl" d="M-12 -9 H12 M-12 0 H12 M-12 9 H6"/>'; },
    limit: function () { return '<path class="gl" d="M-15 -9 H15"/><path class="gl thin" d="M-13 11 L-5 1 L2 6 L11 -5"/>'; },
    sensor: sigIcLens,
    clock: sigIcClock,
    and: function () { return sigIcMerge('both'); },
    or: function () { return sigIcMerge('either'); },
    load: { network: '<rect class="sig-lamp-x" x="-10" y="-8" width="20" height="13" rx="1.5"/><path class="sig-lamp-x" d="M-4 10 H4 M0 5 V10"/>' }
  },
  work: {
    // A stack of papers: where the work comes from.
    supply: function () { return '<rect class="gl" x="-10" y="-8" width="18" height="21" rx="1"/><path class="gl thin" d="M-6 -12 H12 V9 M-6 -2 H4 M-6 3 H4 M-6 8 H1"/>'; },
    wire: sigIcArrow,
    switch: sigIcToggle,
    // A desk that decides: a person.
    regulator: function () { return '<circle class="gl" cx="0" cy="-7" r="5.5"/><path class="gl" d="M-11 13 C-11 2 11 2 11 13"/>'; },
    buffer: function () { return '<path class="gl" d="M-4 -13 H4 V-4 H11 V4 H-11 V-4 H-4 Z"/><path class="gl thin" d="M-13 10 H13"/>'; },
    // A cap: work runs up against a ceiling.
    limit: function () { return '<path class="gl" d="M-15 -10 H15"/><path class="gl thin" d="M-9 12 V-2 M0 12 V-6 M9 12 V-2"/>'; },
    filter: function () { return '<path class="gl" d="M-13 -10 H13 L3 2 V12 L-3 9 V2 Z"/>'; },
    sensor: sigIcLens,
    clock: sigIcClock,
    and: function () { return sigIcMerge('both'); },
    or: function () { return sigIcMerge('either'); },
    load: { process: '<path class="sig-lamp-x" d="M-7 -11 H4 L8 -7 V11 H-7 Z M-4 -3 H5 M-4 2 H5 M-4 7 H2"/>' }
  },
  kitchen: {
    supply: function () { return '<path class="gl" d="M0 -14 C6 -7 9 -2 9 3 A9 9 0 0 1 -9 3 C-9 -2 -6 -5 -3 -10 C-2 -5 0 -4 0 -14 Z"/>'; },
    wire: sigIcArrow,
    // A burner knob: its mark points up when on.
    switch: function (on) { return '<circle class="gl" cy="-2" r="10"/><path class="gl" d="M0 -2 L' + (on ? '0 -12' : '-9 2') + '"/>' + sigIcOnOff(on); },
    regulator: function () { return '<path class="gl" d="M-3 5 V-11 A3 3 0 0 1 3 -11 V5"/><circle class="gl" cx="0" cy="9" r="5"/><path class="gl thin" d="M4 -6 H8 M4 -1 H8"/>'; },
    buffer: function () { return '<rect class="gl" x="-12" y="-5" width="24" height="16" rx="3"/><path class="gl thin" d="M-17 -1 H-12 M12 -1 H17 M-13 -9 H13"/>'; },
    filter: function () { return '<path class="gl" d="M-12 -4 H12 A12 11 0 0 1 -12 -4 Z M12 -4 L18 -9"/><path class="gl thin" d="M-6 2 H6 M-3 6 H3"/>'; },
    limit: function () { return '<path class="gl" d="M-8 -13 H8 L-8 13 H8 Z"/>'; },
    clock: sigIcClock,
    sensor: sigIcLens,
    and: function () { return '<path class="gl" d="M-14 -3 H14 A14 13 0 0 1 -14 -3 Z"/><text class="gt sw" y="-9">both</text>'; },
    or: function () { return sigIcMerge('either'); },
    load: { kitchen: '<circle class="sig-lamp-x" r="11"/><circle class="sig-lamp-x" r="6"/>' }
  },
  body: {
    supply: function () { return '<path class="gl" d="M0 12 C-14 2 -14 -10 -6 -10 C-2 -10 0 -7 0 -5 C0 -7 2 -10 6 -10 C14 -10 14 2 0 12 Z"/>'; },
    wire: function () { return '<path class="gl" d="M-18 0 C-12 -9 -6 9 0 0 C6 -9 12 9 18 0"/>'; },
    switch: sigIcToggle,
    regulator: function () { return '<circle class="gl" r="11"/><path class="gl thin" d="M-5 0 H5 M0 -5 V5"/>'; },
    buffer: function () { return '<path class="gl" d="M-10 -8 H8 V4 A6 6 0 0 1 2 10 H-4 A6 6 0 0 1 -10 4 Z M8 -4 H12 A3 3 0 0 1 12 3 H8"/>'; },
    limit: function () { return '<path class="gl" d="M0 -13 L11 -8 V0 C11 7 6 11 0 13 C-6 11 -11 7 -11 0 V-8 Z"/>'; },
    sensor: sigIcLens,
    clock: sigIcClock,
    and: function () { return sigIcMerge('both'); },
    or: function () { return sigIcMerge('either'); },
    load: { clinic: '<circle class="sig-lamp-x" cx="0" cy="-6" r="5"/><path class="sig-lamp-x" d="M-9 12 C-9 2 9 2 9 12"/>' }
  },
  bike: {
    // The rider's crank: where the effort comes from.
    supply: function () { return '<circle class="gl" r="8"/><circle class="gl-dot" r="2"/><path class="gl" d="M0 0 L9 9 M5 13 H14"/>'; },
    wire: function () { return '<rect class="gl thin" x="-18" y="-4" width="12" height="8" rx="4"/><rect class="gl thin" x="-6" y="-4" width="12" height="8" rx="4"/><rect class="gl thin" x="6" y="-4" width="12" height="8" rx="4"/>'; },
    switch: function (on) { return '<path class="gl" d="M-13 6 H5"/><circle class="gl-dot" cx="-6" cy="6" r="2.4"/><path class="gl" d="M-6 6 L' + (on ? '9 -9' : '-15 -8') + '"/>' + sigIcOnOff(on); },
    and: function () { return '<rect class="gl" x="-12" y="-10" width="6" height="20" rx="2"/><rect class="gl" x="6" y="-10" width="6" height="20" rx="2"/><path class="gl thin" d="M-6 0 H6"/><text class="gt sw" y="-14">both</text>'; },
    limit: function () { return '<path class="gl" d="M-8 -12 V12 M-3 -12 V12 M2 -12 V12 M7 -12 V12"/>'; },
    regulator: function () { return '<circle class="gl" r="10"/><path class="gl thin" d="M0 -10 V-14 M0 10 V14 M-10 0 H-14 M10 0 H14"/>'; },
    clock: sigIcClock,
    sensor: sigIcLens,
    or: function () { return sigIcMerge('either'); },
    load: { bike: '<circle class="sig-lamp-x" r="11"/><path class="sig-lamp-x" d="M0 -11 V11 M-11 0 H11 M-7.8 -7.8 L7.8 7.8 M7.8 -7.8 L-7.8 7.8"/>' }
  }
};
// The schematic family keeps signal-board.js's circuit symbols; these fill its gaps (it drew nothing for them).
var SIG_ICONS_SCHEMATIC = {
  limit: function () { return '<path class="gl" d="M-18 0 H-8 M8 0 H18"/><path class="gl" d="M-8 0 C-4 -10 4 -10 8 0"/><path class="gl thin" d="M-9 7 H9"/>'; },
  sensor: function () { return '<circle class="gl" r="10"/><path class="gl thin" d="M-7 7 L7 -7 M2 -7 H7 V-2"/>'; }
};
// The picture inside an output's lamp circle. A schematic output is a lamp (the X), except where the skin's outputs
// are not lights: an HVAC output is moving air.
var SIG_LOAD_SCHEMATIC = { hvac: '<circle class="sig-lamp-x" r="2.5"/><path class="sig-lamp-x" d="M0 -3 C-3 -11 6 -13 6 -6 Z M2.6 1.5 C10 3 9 12 3 8.5 Z M-2.6 1.5 C-9 6 -12 -2 -5.5 -3 Z"/>' };
function sigLoadIcon(skin, part) {
  var f = sigIconFamily(skin), set = SIG_ICONS[f], it = part ? sigItemFor(skin, part) : null;
  if (it && it.ic && Object.prototype.hasOwnProperty.call(SIG_ITEM_PICS, it.ic)) return sigItemLamp(SIG_ITEM_PICS[it.ic]);
  if (set && set.load && Object.prototype.hasOwnProperty.call(set.load, skin)) return set.load[skin];
  if (Object.prototype.hasOwnProperty.call(SIG_LOAD_SCHEMATIC, skin)) return SIG_LOAD_SCHEMATIC[skin];
  return '<path class="sig-lamp-x" d="M-8 -8 L8 8 M8 -8 L-8 8"/>';
}
// The gate family (LOGIC in src/signal.js) outside a schematic: lines joining into one, with a word that says the rule.
var SIG_LOGIC_ICON_WORDS = { nand: 'not both', nor: 'neither', xor: 'one only', sel: 'pick', vote: '2 of 3', cmp: 'more' };
// A part's picture for its skin: the family's own, or the schematic symbol, or for a family without one, the box.
// part (optional) lets the part's own item decide first (src/ext/signal-items.js): a battery is drawn as a battery.
function sigPartIcon(t, on, k, skin, part) {
  var f = sigIconFamily(skin);
  if (t === 'meter') return sigGlyph(t, on, k);                       // a gauge reads the same everywhere
  var item = part ? sigItemIcon(part, on, skin) : '';
  if (item) return item;
  // Outside the shops that teach gates, a part that combines inputs says so in a plain word, never AND or NOT.
  if (part && Object.prototype.hasOwnProperty.call(SIG_ITEM_TAG, t) && !sigFormal()) return t === 'not' ? sigIcArrow() + '<text class="gt sw" y="-14">backup</text>' : sigIcMerge(KS.mainIns(part) > 2 && t === 'and' ? 'all' : SIG_ITEM_TAG[t]);
  if (f === 'schematic') {
    if (Object.prototype.hasOwnProperty.call(SIG_ICONS_SCHEMATIC, t)) return SIG_ICONS_SCHEMATIC[t](on, k);
    return sigGlyph(t, on, k) || sigIcFallback();
  }
  var set = SIG_ICONS[f];
  if (set && Object.prototype.hasOwnProperty.call(set, t) && typeof set[t] === 'function') return set[t](on, k);
  if (Object.prototype.hasOwnProperty.call(SIG_LOGIC_ICON_WORDS, t)) return sigIcMerge(SIG_LOGIC_ICON_WORDS[t]);
  return t === 'switch' ? sigIcToggle(on) : sigIcFallback();
}
