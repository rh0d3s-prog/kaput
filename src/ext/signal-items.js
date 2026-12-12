/* signal-items: a part looks like, and is called, the thing it is. The engine has sixteen-odd part types and each
   skin drew one picture per type (src/ext/signal-icons.js), so a breaker panel, a battery and a wall outlet were all
   the same supply symbol, and a spark plug, a bulb and a memory stick were all a "wire". The owner asked (2026-12-03)
   that each shop show the real item where it can: the functional piece underneath stays, its skin is the item.

   SIG_ITEM_PICS  the pictures, by key. Each fits about 30 x 30 around the origin, drawn with the board's classes.
   SIG_ITEM_RULES [pattern on the part's name, picture key, plain name or '', skins or null, types or null], first
                  match wins. The pattern is tried on the name in lower case with a trailing index removed
                  ("Breaker 12", "Probe A", "Headlight L"), and should end in $ so the HEAD noun decides: a
                  "Pump lead" is a lead, not a pump.
   sigItemFor(skin, part)      the rule's { ic, nm } or null
   sigItemIcon(part, on, skin) the picture for a part ('' when no rule fits: the type's picture is used)
   sigFormal()                 is the job on screen in a shop that uses formal gate names (the Logic shop)?
   sigPlainType(t, part)       a gate's plain name outside those shops ("Needs both"), never AND or NAND

   A switch may take any picture: it is drawn smaller with a pip and the word on or off under it. A part that needs
   both inputs or takes either keeps that word above its picture. Nothing here reads the job's state except a
   switch's position, so no picture can give an answer away. */
function iP(d) { return '<path class="gl" d="' + d + '"/>'; }
function iT(d) { return '<path class="gl thin" d="' + d + '"/>'; }
function iC(x, y, r, thin) { return '<circle class="gl' + (thin ? ' thin' : '') + '" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
function iD(x, y, r) { return '<circle class="gl-dot" cx="' + x + '" cy="' + y + '" r="' + r + '"/>'; }
function iR(x, y, w, h, rx, thin) { return '<rect class="gl' + (thin ? ' thin' : '') + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '"/>'; }

var SIG_ITEM_PICS = {
  /* power and wiring */
  battery: iR(-13, -7, 24, 15, 2) + iR(11, -3, 3, 7, 1, 1) + iT('M-8 0 H-4 M-6 -2 V2 M3 0 H7'),
  outlet: iR(-11, -12, 22, 24, 4) + iT('M-4 -6 V-1 M4 -6 V-1') + iP('M-3 7 A3 3 0 0 1 3 7'),
  gfci: iR(-11, -13, 22, 26, 4) + iT('M-4 -9 V-5 M4 -9 V-5') + iR(-5, -1, 10, 4, 1, 1) + iR(-5, 6, 10, 4, 1, 1),
  panel: iR(-11, -14, 22, 28, 2) + iT('M-7 -8 H-1 M1 -8 H7 M-7 -3 H-1 M1 -3 H7 M-7 2 H-1 M1 2 H7 M-7 7 H-1 M1 7 H7'),
  breaker: iR(-8, -13, 16, 26, 2) + iR(-4, -6, 8, 12, 1, 1) + iP('M-4 -2 H4'),
  fusebox: iR(-12, -10, 24, 20, 2) + iR(-8, -5, 5, 10, 1, 1) + iR(-2.5, -5, 5, 10, 1, 1) + iR(3, -5, 5, 10, 1, 1),
  bulb: iP('M-7 -3 A7 7 0 1 1 7 -3 C7 2 4 3 4 7 H-4 C-4 3 -7 2 -7 -3 Z') + iT('M-3 10 H3 M-2 13 H2'),
  motor: iC(0, 0, 11) + iT('M-5 5 V-5 L0 1 L5 -5 V5') + iP('M-16 0 H-11 M11 0 H16'),
  fan: iC(0, 0, 13, 1) + iD(0, 0, 2.5) + iP('M0 -3 C-4 -12 6 -13 6 -6 Z M2.6 1.5 C10 3 9 11 3 8.5 Z M-2.6 1.5 C-9 6 -12 -2 -5.5 -3 Z'),
  heater: iP('M-15 0 H-11 L-8 -8 L-3 8 L2 -8 L7 8 L10 0 H15'),
  pump: iC(0, 0, 10) + iT('M-4 -6 L7 0 L-4 6 Z') + iP('M-16 0 H-10 M10 0 H16'),
  relay: iR(-13, -8, 11, 16, 1) + iT('M-10 -4 H-5 M-10 0 H-5 M-10 4 H-5') + iP('M3 7 H8 L14 -6') + iD(3, 7, 2) + iD(14, 7, 2),
  transformer: iP('M-6 -12 A4 4 0 0 1 -6 -4 A4 4 0 0 1 -6 4 A4 4 0 0 1 -6 12 M6 -12 A4 4 0 0 0 6 -4 A4 4 0 0 0 6 4 A4 4 0 0 0 6 12') + iT('M-1 -12 V12 M1 -12 V12'),
  plug: iR(-6, -4, 12, 12, 2) + iP('M-3 -4 V-11 M3 -4 V-11') + iT('M0 8 V14'),
  connector: iR(-13, -6, 11, 12, 2) + iR(2, -6, 11, 12, 2) + iT('M-2 -3 H2 M-2 3 H2'),
  alternator: iC(0, 0, 12) + iT('M-7 0 C-4 -8 -1 -8 0 0 C1 8 4 8 7 0'),
  diode: iP('M-16 0 H-6 M6 0 H16 M-6 -8 V8 L6 0 Z M6 -8 V8'),
  chip: iR(-9, -9, 18, 18, 2) + iT('M-5 -9 V-14 M0 -9 V-14 M5 -9 V-14 M-5 9 V14 M0 9 V14 M5 9 V14 M-9 -5 H-14 M-9 0 H-14 M-9 5 H-14 M9 -5 H14 M9 0 H14 M9 5 H14'),
  board: iR(-13, -10, 26, 20, 2) + iR(-8, -5, 7, 7, 1, 1) + iD(5, -3, 1.6) + iD(5, 3, 1.6) + iT('M-8 6 H0'),
  memory: iR(-14, -6, 28, 12, 1) + iT('M-9 -2 H-5 M-2 -2 H2 M5 -2 H9 M-10 6 V9 M-5 6 V9 M0 6 V9 M5 6 V9 M10 6 V9'),
  drive: iR(-10, -12, 20, 24, 2) + iC(0, -2, 6, 1) + iD(0, -2, 1.5) + iT('M-5 8 H5'),
  capacitor: iR(-7, -8, 14, 19, 3) + iT('M-3 -8 V-13 M3 -8 V-13 M-7 -2 H7'),
  wifi: iP('M-12 -3 A16 16 0 0 1 12 -3 M-8 2 A11 11 0 0 1 8 2 M-4 7 A6 6 0 0 1 4 7') + iD(0, 11, 2),
  speaker: iP('M-12 -4 H-6 L2 -11 V11 L-6 4 H-12 Z') + iT('M6 -5 A7 7 0 0 1 6 5 M9 -9 A12 12 0 0 1 9 9'),
  screen: iR(-13, -10, 26, 17, 2) + iP('M-5 12 H5 M0 7 V12'),
  camera: iR(-13, -7, 26, 17, 3) + iC(0, 2, 5) + iT('M-6 -7 L-4 -11 H4 L6 -7'),
  phone: iR(-7, -13, 14, 26, 3) + iT('M-2 9 H2'),
  laptop: iR(-10, -9, 20, 13, 2) + iP('M-14 8 H14'),
  printer: iR(-12, -3, 24, 11, 2) + iT('M-7 -3 V-11 H7 V-3 M-6 8 V13 H6 V8'),
  router: iR(-14, -3, 28, 12, 2) + iT('M-8 -3 L-11 -13 M8 -3 L11 -13') + iD(-6, 3, 1.7) + iD(0, 3, 1.7) + iD(6, 3, 1.7),
  netswitch: iR(-15, -8, 30, 16, 2) + iT('M-10 2 V4 M-4 2 V4 M2 2 V4 M8 2 V4') + iD(10, -3, 1.6),
  server: iP('M-10 -8 A10 4 0 0 1 10 -8 V8 A10 4 0 0 1 -10 8 Z') + iT('M-10 -8 A10 4 0 0 0 10 -8 M-10 0 A10 4 0 0 0 10 0'),
  thermo: iP('M-3 5 V-11 A3 3 0 0 1 3 -11 V5') + iC(0, 9, 5) + iT('M4 -6 H8 M4 -1 H8'),
  thermostat: iR(-11, -11, 22, 22, 5) + iC(0, 0, 6, 1) + iT('M0 0 L3 -4'),
  clock: iC(0, 0, 11) + iT('M0 -7 V0 L5 3'),
  key: iC(-7, 0, 6) + iP('M-1 0 H14 M9 0 V5 M13 0 V4'),
  button: iC(0, 0, 11) + iC(0, 0, 5.5, 1),
  lock: iR(-9, -2, 18, 14, 2) + iP('M-5 -2 V-7 A5 5 0 0 1 5 -7 V-2'),
  /* engines and vehicles */
  engine: iP('M-12 -4 H-6 V-9 H6 V-4 H12 V8 H-12 Z') + iT('M-3 -13 H3 M0 -13 V-9 M-16 2 H-12 M12 2 H16'),
  piston: iR(-8, -13, 16, 26, 2) + iR(-8, -5, 16, 8, 0, 1) + iT('M0 3 V11'),
  sparkplug: iP('M-3 -13 H3 V-6 H5 V2 H-5 V-6 H-3 Z') + iT('M0 2 V9 M0 9 H5 V12'),
  coil: iR(-8, -8, 16, 20, 2) + iT('M-4 -8 V-13 M4 -8 V-13 M-4 -2 H4 M-4 3 H4 M-4 8 H4'),
  carb: iR(-9, -10, 18, 12, 2) + iP('M-9 2 L-6 11 H6 L9 2') + iT('M-15 -4 H-9 M9 -4 H15') + iD(0, -4, 2.5),
  fueltank: iP('M-13 -6 H13 V8 A3 3 0 0 1 10 11 H-10 A3 3 0 0 1 -13 8 Z') + iT('M-6 -6 V-11 H0 V-6 M4 -1 C7 3 7 5 4 6 C1 5 1 3 4 -1'),
  hose: iP('M-17 6 C-8 6 -8 -6 0 -6 C8 -6 8 6 17 6'),
  cartridge: iR(-12, -7, 24, 14, 6) + iT('M-5 -7 V7 M0 -7 V7 M5 -7 V7') + iP('M-17 0 H-12 M12 0 H17'),
  injector: iP('M-4 -13 H4 V-2 L1 6 H-1 L-4 -2 Z') + iT('M-5 12 L0 8 L5 12 M0 8 V13'),
  exhaust: iR(-15, -2, 17, 9, 2) + iT('M5 2 C8 -2 10 6 13 2 M7 -6 C10 -10 12 -2 15 -6'),
  wheel: iC(0, 0, 12) + iC(0, 0, 3, 1) + iT('M0 -12 V12 M-12 0 H12'),
  gear: iC(0, 0, 8) + iD(0, 0, 2.5) + iT('M0 -8 V-12 M0 8 V12 M-8 0 H-12 M8 0 H12 M-5.7 -5.7 L-8.5 -8.5 M5.7 5.7 L8.5 8.5 M-5.7 5.7 L-8.5 8.5 M5.7 -5.7 L8.5 -8.5'),
  brake: iC(-2, 0, 11) + iC(-2, 0, 3, 1) + iP('M4 -13 H13 V-3 H4 Z'),
  headlight: iP('M-2 -10 A10 10 0 0 0 -2 10 Z') + iT('M3 -7 H12 M3 0 H13 M3 7 H12'),
  wiper: iP('M-13 10 A16 16 0 0 1 13 10 M0 10 L8 -8'),
  window: iR(-11, -11, 22, 22, 2) + iT('M-11 0 H11 M-4 5 L4 -3'),
  belt: iC(-8, 0, 5) + iC(8, 0, 3) + iT('M-8 -5 L8 -3 M-8 5 L8 3'),
  frame: iP('M-13 8 L-4 -8 H9 L1 8 Z') + iT('M9 -8 L13 8'),
  cablerun: iP('M-12 0 H12') + iR(-17, -3, 5, 6, 1, 1) + iR(12, -3, 5, 6, 1, 1),
  /* water */
  valve: iP('M-18 2 H-11 M11 2 H18 M-11 -5 L11 9 V-5 L-11 9 Z M-8 -10 H8') + iT('M0 2 V-9'),
  tap: iP('M-16 -6 H4 V2 H10 V9') + iT('M-5 -6 V-12 M-10 -12 H0 M10 13 V15'),
  tee: iP('M-17 -3 H17 M-17 4 H-4 V13 M17 4 H4 V13'),
  tank: iR(-9, -13, 18, 26, 6) + iT('M-9 -5 H9 M-3 3 C0 -2 0 7 3 2'),
  toilet: iR(-12, -13, 7, 12, 1) + iP('M-5 -3 H11 A9 9 0 0 1 2 8 H-5 Z') + iT('M-2 8 V13 H5'),
  shower: iP('M-12 12 V-8 A6 6 0 0 1 0 -8 M-5 -6 H7') + iT('M-3 -2 V2 M1 -2 V5 M5 -2 V2'),
  sink: iP('M-13 -2 H13 A13 10 0 0 1 -13 -2 Z') + iT('M6 -2 V-9 H1'),
  sprinkler: iP('M-3 12 V2 H3 V12') + iT('M0 2 V-2 M-3 -3 C-8 -8 -12 -6 -14 -2 M3 -3 C8 -8 12 -6 14 -2 M0 -4 V-12'),
  drop: iP('M0 -11 C6 -3 8 1 8 4 A8 8 0 0 1 -8 4 C-8 1 -6 -3 0 -11 Z'),
  barrel: iP('M-8 -11 H8 C11 -4 11 4 8 11 H-8 C-11 4 -11 -4 -8 -11 Z') + iT('M-10 -4 H10 M-10 4 H10'),
  /* kitchen */
  flame: iP('M0 -14 C6 -7 9 -2 9 3 A9 9 0 0 1 -9 3 C-9 -2 -6 -5 -3 -10 C-2 -5 0 -4 0 -14 Z'),
  pan: iP('M-13 -2 H7 V6 A3 3 0 0 1 4 9 H-10 A3 3 0 0 1 -13 6 Z M7 0 H16'),
  pot: iR(-12, -5, 24, 16, 3) + iT('M-17 -1 H-12 M12 -1 H17 M-13 -9 H13'),
  oven: iR(-12, -12, 24, 24, 2) + iR(-7, -3, 14, 10, 1, 1) + iT('M-7 -8 H-4 M-1 -8 H2 M5 -8 H8'),
  kettle: iP('M-8 -6 H6 L9 10 H-11 Z') + iT('M6 -3 L13 -7 M-5 -6 A5 4 0 0 1 3 -6'),
  bowl: iP('M-14 -3 H14 A14 13 0 0 1 -14 -3 Z'),
  whisk: iP('M0 -13 V-3') + iT('M0 -3 C-8 2 -6 12 0 13 C6 12 8 2 0 -3 M0 -3 V13'),
  knife: iP('M-12 8 L6 -10 C11 -6 9 0 4 3 Z') + iT('M-12 8 L-15 11'),
  spoon: iC(6, 6, 6) + iP('M2 2 L-12 -12'),
  sieve: iP('M-12 -4 H12 A12 11 0 0 1 -12 -4 Z M12 -4 L18 -9') + iT('M-6 2 H6 M-3 6 H3'),
  hourglass: iP('M-8 -13 H8 L-8 13 H8 Z'),
  scale: iP('M-12 10 H12 M-9 10 L-6 -2 H6 L9 10') + iC(0, -8, 4, 1) + iT('M0 -8 L2 -10'),
  sack: iP('M-8 -9 C-10 0 -11 6 -9 12 H9 C11 6 10 0 8 -9 Z') + iT('M-6 -9 L-4 -13 H4 L6 -9 M-4 2 H4'),
  bottle: iP('M-3 -13 H3 V-7 L7 -2 V12 H-7 V-2 L-3 -7 Z') + iT('M-7 3 H7'),
  egg: iP('M0 -12 C7 -12 10 2 10 5 A10 8 0 0 1 -10 5 C-10 2 -7 -12 0 -12 Z'),
  butter: iR(-12, -4, 24, 12, 2) + iT('M-5 -4 V8 M-12 -4 L-8 -9 H12 V4'),
  shaker: iR(-6, -5, 12, 17, 2) + iP('M-6 -5 A6 6 0 0 1 6 -5') + iD(-2, -7, 1) + iD(2, -7, 1) + iD(0, -9, 1),
  meat: iP('M-12 -2 C-12 -10 2 -12 8 -6 C14 0 10 10 0 10 C-8 10 -12 6 -12 -2 Z') + iC(2, 0, 3, 1),
  veg: iC(0, 2, 10) + iT('M0 -8 C-2 -12 -5 -12 -6 -10 M0 -8 C2 -12 5 -12 6 -10'),
  snow: iT('M0 -12 V12 M-10 -6 L10 6 M-10 6 L10 -6 M-3 -10 L0 -7 L3 -10 M-3 10 L0 7 L3 10'),
  dough: iP('M-12 7 C-12 -7 12 -7 12 7 Z') + iT('M-5 0 L-3 3 M0 -2 L2 1 M5 0 L7 3'),
  rollpin: iR(-9, -4, 18, 8, 3) + iP('M-15 0 H-9 M9 0 H15'),
  bread: iP('M-12 8 V-2 A6 6 0 0 1 -6 -8 H6 A6 6 0 0 1 12 -2 V8 Z') + iT('M-5 -4 L-3 0 M0 -4 L2 0 M5 -4 L7 0'),
  cake: iP('M-11 10 V0 H11 V10 Z') + iT('M-11 5 H11 M0 0 V-6 M0 -6 C-2 -9 2 -9 0 -12'),
  soup: iP('M-12 1 H12 A12 10 0 0 1 -12 1 Z') + iT('M-4 -4 C-6 -7 -2 -9 -4 -12 M4 -4 C2 -7 6 -9 4 -12'),
  mixer: iP('M-10 12 H8 M-7 12 V-10 H7 V-5 H-7') + iT('M3 -5 V3 M-2 6 H9 A5.5 5 0 0 1 -2 6'),
  /* body */
  heart: iP('M0 12 C-14 2 -14 -10 -6 -10 C-2 -10 0 -7 0 -5 C0 -7 2 -10 6 -10 C14 -10 14 2 0 12 Z'),
  lungs: iP('M-2 -12 V-2 C-2 -6 -12 -4 -12 6 C-12 12 -4 12 -2 6 Z M2 -12 V-2 C2 -6 12 -4 12 6 C12 12 4 12 2 6 Z'),
  stomach: iP('M-4 -13 V-6 C-12 -4 -12 10 0 10 C10 10 12 2 8 -4 C6 -6 2 -5 2 0'),
  kidney: iP('M2 -11 C-10 -11 -10 11 2 11 C8 11 8 5 3 3 C0 2 0 -2 3 -3 C8 -5 8 -11 2 -11 Z'),
  brain: iP('M-10 2 C-14 -4 -8 -12 -2 -10 C2 -14 10 -12 10 -5 C14 -2 12 6 6 7 C2 11 -6 10 -10 2 Z') + iT('M-2 -10 C0 -4 -4 0 0 6'),
  ear: iP('M-4 10 C-10 4 -10 -12 2 -12 C10 -12 10 -2 4 0 C2 1 3 5 0 8') + iT('M-1 -6 C3 -7 4 -3 1 -2'),
  bone: iP('M-7 -7 L7 7') + iC(-11, -7, 3, 1) + iC(-7, -11, 3, 1) + iC(11, 7, 3, 1) + iC(7, 11, 3, 1),
  apple: iP('M0 -6 C-4 -10 -12 -7 -12 1 C-12 8 -6 13 0 10 C6 13 12 8 12 1 C12 -7 4 -10 0 -6 Z') + iT('M0 -6 C0 -10 2 -12 4 -13'),
  moon: iP('M4 -12 A12 12 0 1 0 12 4 A9 9 0 0 1 4 -12 Z'),
  person: iC(0, -7, 5.5) + iP('M-11 13 C-11 2 11 2 11 13'),
  /* money and offices */
  bank: iP('M-13 -4 L0 -13 L13 -4 Z M-13 10 H13') + iT('M-9 -4 V8 M-3 -4 V8 M3 -4 V8 M9 -4 V8'),
  card: iR(-13, -8, 26, 17, 2) + iT('M-13 -3 H13 M-9 4 H-2'),
  cash: iC(0, 0, 11) + iT('M0 -7 V7 M4 -4 C2 -6 -4 -6 -4 -2 C-4 1 4 0 4 3 C4 6 -2 7 -4 4'),
  doc: iP('M-7 -12 H4 L8 -8 V12 H-7 Z') + iT('M-4 -3 H5 M-4 2 H5 M-4 7 H2'),
  envelope: iR(-13, -8, 26, 17, 2) + iT('M-13 -8 L0 2 L13 -8'),
  calendar: iR(-11, -9, 22, 20, 2) + iT('M-11 -3 H11 M-6 -13 V-7 M6 -13 V-7') + iD(0, 4, 2),
  check: iC(0, 0, 11) + iP('M-5 0 L-1 4 L6 -5'),
  store: iP('M-12 -3 L-10 -11 H10 L12 -3 Z M-10 -3 V11 H10 V-3') + iT('M-3 11 V3 H3 V11'),
  percent: iC(-6, -6, 3.5) + iC(6, 6, 3.5) + iP('M8 -9 L-8 9'),
  jar: iP('M-7 -9 H7 V-5 C11 -3 11 10 6 12 H-6 C-11 10 -11 -3 -7 -5 Z') + iT('M-7 -5 H7 M-2 3 H2'),
  inbox: iP('M-13 2 H-5 L-3 6 H3 L5 2 H13 V11 H-13 Z') + iT('M0 -12 V-2 M-4 -6 L0 -2 L4 -6'),
  shield: iP('M0 -13 L11 -8 V0 C11 7 6 11 0 13 C-6 11 -11 7 -11 0 V-8 Z'),
  house: iP('M-12 0 L0 -11 L12 0 M-8 -2 V11 H8 V-2') + iT('M-2 11 V4 H2 V11'),
  /* garden */
  leaf: iP('M-8 9 C-9 -4 3 -11 10 -10 C11 2 3 10 -8 9 Z M-8 9 L5 -4'),
  flower: iD(0, -3, 2.2) + iC(0, -9, 3.5, 1) + iC(5.5, -5, 3.5, 1) + iC(-5.5, -5, 3.5, 1) + iC(3.5, 1.5, 3.5, 1) + iC(-3.5, 1.5, 3.5, 1) + iP('M0 5 V13'),
  grass: iP('M-12 11 H12') + iT('M-8 11 C-8 3 -10 0 -11 -3 M-3 11 C-3 0 -4 -6 -5 -10 M2 11 C2 2 4 -3 6 -7 M8 11 C8 5 10 2 12 0'),
  shrub: iC(0, -3, 9) + iP('M0 6 V13') + iT('M-3 -4 L0 -1 L3 -5'),
  soil: iP('M-13 -1 H13') + iT('M-10 4 H-6 M-2 4 H2 M6 4 H10 M-6 9 H-2 M2 9 H6 M0 -1 V-8 M0 -5 C3 -9 6 -8 7 -6'),
  sun: iC(0, 0, 6) + iT('M0 -13 V-9 M0 9 V13 M-13 0 H-9 M9 0 H13 M-9 -9 L-6.5 -6.5 M6.5 6.5 L9 9 M-9 9 L-6.5 6.5 M6.5 -6.5 L9 -9'),
  emitter: iP('M-14 -7 H14') + iT('M0 -7 V-2') + iP('M0 1 C4 6 4 8 0 10 C-4 8 -4 6 0 1 Z'),
  fence: iT('M-12 12 V-8 L-9 -11 L-6 -8 V12 M-3 12 V-8 L0 -11 L3 -8 V12 M6 12 V-8 L9 -11 L12 -8 V12 M-12 0 H12'),
  /* heating and cooling */
  furnace: iR(-11, -13, 22, 26, 2) + iT('M-6 -8 H6') + iP('M0 -2 C3 2 4 4 4 6 A4 4 0 0 1 -4 6 C-4 4 -2 3 0 -2 Z'),
  outdoor: iR(-13, -10, 26, 20, 2) + iC(0, 0, 6, 1) + iT('M0 -6 V6 M-6 0 H6'),
  serpent: iP('M-14 -9 H10 A4 4 0 0 1 10 -1 H-10 A4 4 0 0 0 -10 7 H14'),
  duct: iR(-15, -6, 30, 12, 0) + iT('M-9 -6 V6 M9 -6 V6'),
  vent: iR(-12, -9, 24, 18, 2) + iT('M-8 -4 H8 M-8 0 H8 M-8 4 H8'),
  airfilter: iR(-12, -10, 24, 20, 1) + iT('M-12 -2 L-4 -10 M-12 6 L4 -10 M-8 10 L12 -10 M0 10 L12 -2 M8 10 L12 6'),
  spark: iP('M3 -13 L-5 1 H1 L-3 13 L7 -3 H1 Z'),
  damper: iR(-13, -8, 26, 16, 0, 1) + iP('M-8 6 L8 -6') + iD(0, 0, 2),
  drops: iP('M-7 -9 C-4 -5 -4 -3 -7 -2 C-10 -3 -10 -5 -7 -9 Z M6 -6 C9 -2 9 0 6 1 C3 0 3 -2 6 -6 Z M-1 3 C3 8 3 10 -1 12 C-5 10 -5 8 -1 3 Z'),
  compressor: iP('M-8 -11 H8 A4 4 0 0 1 12 -7 V9 H-12 V-7 A4 4 0 0 1 -8 -11 Z') + iT('M-12 2 H12 M-4 -11 V-14 M4 -11 V-14'),
  /* added in the 200 passes (2026-12): real things that were drawn as a plain wire or a blank output */
  gauge: iC(0, 0, 12) + iT('M-8 3 A8.5 8.5 0 0 1 8 3') + iP('M0 4 L5 -4'),
  hydrant: iR(-6, -6, 12, 17, 2) + iP('M-9 11 H9 M-6 -6 A6 6 0 0 1 6 -6') + iT('M-6 1 H-11 M6 1 H11 M0 -12 V-14'),
  meterbox: iR(-12, -9, 24, 18, 3) + iR(-8, -5, 16, 5, 1, 1) + iT('M-5 4 H5'),
  needle: iP('M-3 -13 H3 V-2 L0 8 L-3 -2 Z') + iT('M-8 4 L-4 12 M8 4 L4 12'),
  intake: iP('M-14 -10 L-4 -5 H14 M-14 10 L-4 5 H14') + iT('M-14 0 H6 M2 -3 L6 0 L2 3'),
  crank: iC(-5, -3, 8) + iD(-5, -3, 2) + iP('M-5 -3 L8 9 M3 12 H14'),
  hub: iR(-5, -7, 10, 14, 2) + iP('M-14 0 H-5 M5 0 H14') + iT('M-9 -10 V10 M9 -10 V10'),
  gland: iP('M0 4 C-4 12 -13 8 -11 -2 C-10 -10 -4 -10 -2 -1 H2 C4 -10 10 -10 11 -2 C13 8 4 12 0 4 Z'),
  liver: iP('M-14 -4 C-10 -11 8 -11 14 -7 C14 0 4 2 0 8 C-8 12 -16 6 -14 -4 Z') + iT('M0 -9 C-1 -3 0 0 -2 4'),
  hand: iP('M-7 12 V2 L-11 -3 L-9 -5 L-5 -1 V-10 A1.7 1.7 0 0 1 -1.6 -10 V-12 A1.7 1.7 0 0 1 1.8 -12 V-10 A1.7 1.7 0 0 1 5.2 -10 V-7 A1.7 1.7 0 0 1 8.6 -7 V4 C8.6 8 6 9 6 12 Z'),
  foot: iP('M-8 -13 V4 C-8 10 -4 11 2 11 H11 C14 11 14 5 10 4 L1 1 V-13 Z'),
  skin: iP('M-13 -6 C-8 -10 -4 -2 0 -6 C4 -10 8 -2 13 -6') + iT('M-13 1 H13 M-13 7 H13 M-5 -7 V-13 M6 -6 V-12'),
  cup: iP('M-11 -5 H6 V4 A7 7 0 0 1 -1 11 H-4 A7 7 0 0 1 -11 4 Z M6 -3 H9 A3.5 3.5 0 0 1 9 4 H6') + iT('M-6 -8 V-12 M1 -8 V-12'),
  runner: iC(4, -10, 3) + iP('M2 -5 L-1 3 L5 7 L3 13 M-1 3 L-5 8 H-11 M2 -5 L-5 -3 L-8 1 M2 -5 L7 -1 H11'),
  scales: iP('M0 -12 V11 M-7 11 H7 M-11 -8 H11') + iT('M-11 -8 L-15 1 H-7 Z M11 -8 L7 1 H15 Z'),
  idcard: iR(-13, -9, 26, 18, 2) + iC(-6, -2, 3, 1) + iT('M-10 5 A4 4 0 0 1 -2 5 M3 -3 H9 M3 2 H9'),
  keypad: iR(-10, -13, 20, 26, 3) + iD(-5, -6, 1.6) + iD(0, -6, 1.6) + iD(5, -6, 1.6) + iD(-5, 0, 1.6) + iD(0, 0, 1.6) + iD(5, 0, 1.6) + iD(0, 6, 1.6),
  wallet: iR(-13, -7, 26, 17, 3) + iT('M-13 -4 L6 -12 L8 -7') + iR(5, -1, 8, 6, 2, 1),
  list: iR(-10, -13, 20, 26, 2) + iD(-5, -6, 1.4) + iD(-5, 0, 1.4) + iD(-5, 6, 1.4) + iT('M-1 -6 H6 M-1 0 H6 M-1 6 H6'),
  send: iP('M-13 -5 H12 M7 -10 L12 -5 L7 0') + iT('M13 6 H-12 M-7 1 L-12 6 L-7 11'),
  roofvent: iP('M-14 8 L0 -3 L14 8') + iR(-3, -13, 6, 14, 1) + iT('M-6 -13 H6'),
  trap: iP('M-10 -12 V2 A7 7 0 0 0 4 2 V-2 A4 4 0 0 1 12 -2 V12') + iT('M-14 -12 H-6'),
  pasta: iP('M-13 1 H13 A13 11 0 0 1 -13 1 Z') + iT('M-9 1 C-9 -9 -2 -9 -3 1 M-3 1 C-3 -11 5 -11 4 1 M4 1 C5 -8 10 -7 9 1'),
  pancakes: iP('M-12 2 A12 4 0 0 1 12 2 V6 A12 4 0 0 1 -12 6 Z') + iT('M-12 -3 A12 4 0 0 1 12 -3 V1 M-12 -3 V1') + iR(-3, -10, 6, 4, 1),
  float: iC(-6, 4, 7) + iP('M0 1 L13 -8') + iT('M-14 4 H-13 M1 4 H14'),
  probe: iP('M-3 -13 H3 V4 L0 12 L-3 4 Z') + iT('M-10 8 H-5 M5 8 H10'),
  dishwasher: iR(-11, -13, 22, 26, 2) + iT('M-11 -7 H11 M5 -10 H8') + iC(0, 3, 5.5, 1)
};

// Skins grouped for the rules.
var SIG_ELEC = ['electric', 'car', 'aircraft', 'phone', 'hvac'], SIG_WATER = ['plumbing', 'garden'];
/* [pattern, picture, plain name ('' keeps the words the part has), skins or null, types or null]. Order matters:
   the wire words first, so a lead named after what it feeds stays a lead. */
var SIG_ITEM_RULES = [
  /* ---- wiring keeps the wire picture, whatever it is named after ---- */
  [/\b(lead|feed|wire|cable|harness|loom|flex|rail|bus|leg|loop|strap|jumper|ground|tab|run|wiring|circuit|strip|splice|conduit|riser)$/, '', '', SIG_ELEC, ['wire']],
  [/\b(cord|power strip|cord reel)$/, 'plug', 'Cord', SIG_ELEC, ['wire']],
  /* ---- power ---- */
  [/\b(battery|battery bank|battery pack|battery backup|cell)$/, 'battery', 'Battery', null, null],
  [/\bgfci( outlet)?$/, 'gfci', 'GFCI outlet', null, null],
  [/\b(outlets?|socket)$/, 'outlet', 'Outlet', SIG_ELEC.concat(['network']), ['wire', 'supply']],
  [/\b(panel|subpanel|neutral bar|junction box)$/, 'panel', 'Panel', SIG_ELEC, ['supply', 'wire']],
  [/\b(service|utility|mains|disconnect|building supply|control power|power supply)$/, 'panel', '', SIG_ELEC, ['supply', 'wire']],
  [/\bfuse box$/, 'fusebox', 'Fuse box', SIG_ELEC, null],
  [/\b(breaker|main)$/, 'breaker', 'Breaker', SIG_ELEC, ['fuse', 'switch']],
  [/\b(overload|high limit|thermal fuse|heat cutoff)$/, '', 'Safety cutout', ['electric'], ['fuse', 'limit']],
  [/\binertia switch$/, '', 'Cutoff switch', ['car'], ['fuse']],
  [/\b(bulb|lamp socket)$/, 'bulb', 'Bulb', SIG_ELEC, ['wire', 'or']],
  [/\btransformer$/, 'transformer', 'Transformer', SIG_ELEC, null],
  [/\bballast$/, 'transformer', 'Ballast', SIG_ELEC, null],
  [/\binverter$/, 'transformer', 'Inverter', ['car'], ['regulator']],
  [/\balternator$/, 'alternator', 'Alternator', null, null],
  [/\brotor$/, 'alternator', 'Rotor', ['car'], ['and']],
  [/\b(alternator|stator|rotor|winding|flywheel)$/, 'alternator', '', SIG_ELEC, null],
  [/\b(rectifier|diodes?)$/, 'diode', 'Rectifier', SIG_ELEC, ['wire', 'regulator']],
  [/\b(capacitors?)$/, 'capacitor', '', SIG_ELEC, null],
  [/\b(relay|contactor|solenoid|contacts|relay coil)$/, 'relay', '', SIG_ELEC, null],
  [/\b(plug|connector|jack|terminals?|terminal block|port|header|slots|pad|contact)$/, 'connector', 'Connector', SIG_ELEC, ['wire', 'or']],
  [/\bresistor$/, 'heater', 'Resistor', SIG_ELEC, null],
  [/\bclock spring$/, 'connector', 'Clock spring', ['car'], null],
  [/\bswitch$/, '', 'Switch', SIG_ELEC, ['wire']],
  /* ---- controls ---- */
  [/\b(key|key switch)$/, 'key', 'Key switch', null, ['switch']],
  [/\b(button|power button|start button|horn button|lock button|defrost button|push button)$/, 'button', 'Button', null, ['switch']],
  [/\b(thermostat|humidistat|cold control|cycling stat|defrost stat|oven control|oven dial)$/, 'thermostat', 'Thermostat', null, ['switch', 'wire', 'regulator']],
  [/\b(timer|defrost timer)$/, 'clock', 'Timer', SIG_ELEC, ['switch', 'wire', 'clock']],
  [/\b(dimmer)$/, 'thermostat', 'Dimmer', SIG_ELEC, ['regulator']],
  [/\b(door lock|door locks|door latch|lock harness)$/, 'lock', '', SIG_ELEC, ['switch', 'load']],
  /* ---- computers and phones ---- */
  [/\b(cpu)$/, 'chip', 'Processor', null, null],
  [/\b(gpu)$/, 'chip', 'Graphics card', null, null],
  [/\becu$/, 'chip', 'Engine computer', ['car'], null],
  [/\b(fan logic|fan control)$/, 'chip', 'Control module', ['car'], null],
  [/\blamp driver$/, 'chip', 'Warning lamp driver', ['car'], null],
  [/\bfirmware$/, 'chip', 'Firmware', null, null],
  [/\bchipset$/, 'chip', 'Chipset', null, null],
  [/\b(vrm|avr|ignition box|fan control|control box|door logic|warning logic)$/, 'chip', '', SIG_ELEC, null],
  [/\bchip$/, 'chip', '', ['phone'], null],
  [/\b(board|motor board|motor control|delay board)$/, 'board', '', SIG_ELEC, null],
  [/\bmemory$/, 'memory', 'Memory', null, null],
  [/\bstorage$/, 'drive', 'Drive', null, null],
  [/\b(sensor|sender)$/, '', 'Sensor', SIG_ELEC, ['wire', 'buffer']],
  [/\b(signal bars|wi-fi bars)$/, 'wifi', 'Signal', ['phone'], null],
  [/\bnfc coil$/, 'wifi', 'NFC antenna', ['phone'], null],
  [/\b(antenna|wi-fi|rf amp|magnetron)$/, 'wifi', '', SIG_ELEC, null],
  [/\bradio$/, 'speaker', 'Radio', SIG_ELEC, ['load']],
  [/\b(speaker|earpiece|horn|buzzer|chime)$/, 'speaker', 'Speaker', SIG_ELEC, ['load']],
  [/\b(audio amp|power amp|preamp)$/, 'speaker', '', SIG_ELEC, null],
  [/\bdash$/, 'screen', 'Dashboard', ['car'], ['load']],
  [/\b(screen|display|chartplotter|clock radio)$/, 'screen', 'Screen', SIG_ELEC, ['load']],
  [/\bcamera$/, 'camera', 'Camera', null, null],
  [/\b(flash|torch)$/, 'bulb', 'Flash', ['phone'], null],
  [/\b(vibration)$/, 'motor', 'Vibration motor', ['phone'], null],
  [/\b(computer|laptop|pc|tablet|console|laptop up|laptop down)$/, 'laptop', '', null, null],
  [/\b(charger)$/, 'plug', 'Charger', ['phone', 'car'], null],
  /* ---- machines ---- */
  [/\b(fan|fans|blower|blower wheel|fan blade|inducer)$/, 'fan', 'Fan', SIG_ELEC, null],
  [/\b(compressor)$/, 'compressor', 'Compressor', ['hvac'], null],
  [/\b(motor|starter|drum|turntable|cranking|compressor)$/, 'motor', 'Motor', SIG_ELEC, null],
  [/\b(pump)$/, 'pump', 'Pump', SIG_ELEC.concat(SIG_WATER), null],
  [/\b(element|heater|heat strips|grid|defrost|pitot heat|heat|heating|toaster|kettle|hair dryer|defrost heat)$/, 'heater', 'Heater', SIG_ELEC, ['wire', 'load', 'and', 'supply', 'buffer']],
  [/\b(valve)$/, 'valve', 'Valve', SIG_ELEC.concat(['plumbing']), ['wire', 'load']],
  /* ---- engines and vehicles ---- */
  [/\bengine$/, 'engine', 'Engine', null, null],
  [/\b(cylinders?|head)$/, 'piston', '', ['car'], null],
  [/\b(spark plug|plug)$/, 'sparkplug', 'Spark plug', ['car'], ['wire', 'and']],
  [/\b(coil|ignition coil)$/, 'coil', '', ['car'], null],
  [/\b(carburetor|float bowl)$/, 'carb', '', ['car'], null],
  [/\b(fuel tank|tank)$/, 'fueltank', '', ['car', 'aircraft'], null],
  [/\b(fuel line|hose|line set|discharge|discharge line)$/, 'hose', '', SIG_ELEC, null],
  [/\bpiston$/, 'cartridge', 'Metering device', ['hvac'], null],
  [/\bfilter drier$/, 'cartridge', 'Filter drier', ['hvac'], null],
  [/\b(fuel filter|pickup filter)$/, 'cartridge', '', SIG_ELEC, null],
  [/\b(injectors?)$/, 'injector', 'Injector', ['car'], ['and', 'wire']],
  [/\bexhaust( smoke)?$/, 'exhaust', 'Exhaust', ['car'], null],
  [/\b(headlights?|headlamps|landing light|taxi light)$/, 'headlight', '', ['car', 'aircraft'], null],
  [/\b(wipers?)$/, 'wiper', '', ['car'], null],
  [/\bwindow$/, 'window', '', ['car'], null],
  [/\bdrive belt$/, 'belt', '', ['car'], null],
  [/\b(lights?|lamps?|chandelier|beacon|nav|brake|light kit)$/, 'bulb', 'Light', SIG_ELEC, ['load']],
  [/\bheat call$/, 'thermostat', 'Thermostat call', ['hvac'], null],
  /* ---- heating and cooling ---- */
  [/\bfurnace$/, 'furnace', 'Furnace', ['hvac'], null],
  [/\bheat exchanger$/, 'serpent', 'Heat exchanger', ['hvac'], null],
  [/\bgas shutoff$/, 'valve', 'Shutoff valve', ['hvac'], null],
  [/\bmanifold$/, 'hose', 'Manifold', ['hvac'], null],
  [/\bboard logic$/, 'chip', 'Board logic', ['hvac'], null],
  [/\b(flue draft|draft)$/, 'exhaust', '', ['hvac'], ['load']],
  [/\b(flame window|kitchen stove)$/, 'flame', '', ['hvac'], ['load']],
  [/\b(condenser)$/, 'outdoor', '', ['hvac'], null],
  [/\b(a-coil|cooling coil|evaporator|condenser coil|outdoor coil|coil box)$/, 'serpent', 'Coil', ['hvac'], null],
  [/\b(duct|run|trunk|plenum)$/, 'duct', '', ['hvac'], null],
  [/\b(vents?|supply air|cool air|upstairs|downstairs)$/, 'vent', '', ['hvac'], ['load']],
  [/\bfilter$/, 'airfilter', 'Air filter', ['hvac'], null],
  [/\b(igniter)$/, 'spark', 'Igniter', ['hvac'], null],
  [/\b(burners)$/, 'flame', '', ['hvac'], null],
  [/\b(damper)$/, 'damper', '', ['hvac'], null],
  [/\bhumidifier$/, 'drops', 'Humidifier', ['hvac'], null],
  /* ---- water ---- */
  [/\b(spigot)$/, 'tap', '', SIG_WATER, ['supply']],
  [/\b(tap|taps|faucet|hose bib|kitchen cold|kitchen hot|shower hot)$/, 'tap', 'Fixture', SIG_WATER, ['load']],
  [/\bshower$/, 'shower', 'Fixture', SIG_WATER, ['load']],
  [/\btoilet$/, 'toilet', 'Fixture', SIG_WATER, ['load']],
  [/\b(sink|tub|drain)$/, 'sink', 'Fixture', SIG_WATER, ['load']],
  [/\bbackflow$/, '', 'Backflow preventer', ['plumbing'], ['wire']],
  [/\b(sprinkler|heads?)$/, 'sprinkler', 'Sprinkler head', SIG_WATER, null],
  [/\bwater heater$/, 'tank', 'Water heater', ['plumbing'], null],
  [/\bsoftener$/, 'tank', 'Softener', ['plumbing'], null],
  [/\bfilter housing$/, 'tank', 'Filter', ['plumbing'], null],
  [/\b(tank|boiler)$/, 'tank', '', ['plumbing'], null],
  [/\b(rain barrel)$/, 'barrel', '', null, null],
  [/\btee$/, 'tee', '', ['plumbing'], ['wire']],
  [/\b(screen)$/, 'sieve', 'Screen', ['plumbing'], null],
  [/\b(lawn|grass|beds)$/, 'grass', '', SIG_WATER, null],
  /* ---- garden ---- */
  [/\b(roses|rose bush)$/, 'flower', '', ['garden'], null],
  [/\b(shrubs?|boxwoods|shrub bed|fern|hostas)$/, 'shrub', '', ['garden'], null],
  [/\b(calcium|soil food)$/, 'sack', 'Soil feed', ['garden'], null],
  [/\bmulch$/, 'soil', '', ['garden'], null],
  [/\b(soil|potting mix|root ball)$/, 'soil', 'Soil', ['garden'], null],
  [/\bsun$/, 'sun', '', ['garden'], null],
  [/\bopen sky$/, 'sun', 'Light', ['garden'], null],
  [/\b(canopy|fence|hedge row)$/, 'fence', 'Shade', ['garden'], null],
  [/\b(emitters?)$/, 'emitter', 'Emitter', ['garden'], null],
  [/\b(drip|drip tube|drip line|soaker hose)$/, 'emitter', '', ['garden'], null],
  [/\binjector$/, 'drops', 'Feed injector', ['garden'], null],
  /* ---- networks ---- */
  [/\bmodem$/, 'router', 'Modem', ['network'], null],
  [/\b(router|gateway|main unit)$/, 'router', 'Router', ['network'], null],
  [/\bsplitter$/, 'netswitch', 'Splitter', ['network'], null],
  [/\bpatch panel$/, 'netswitch', 'Patch panel', ['network'], null],
  [/\b(switch|hub|balancer)$/, 'netswitch', 'Network switch', ['network'], ['wire', 'buffer']],
  [/\bpower$/, 'button', 'Power button', ['network'], ['switch']],
  [/\b(ap|ap radio|access point)$/, 'wifi', 'Access point', ['network'], null],
  [/\b(wi-fi|radio|mesh|node|hotspot|backhaul den|backhaul up)$/, 'wifi', 'Wi-Fi', ['network'], ['wire', 'switch']],
  [/\b(tv|tv box|tv stick|smart tv|web pages|pages|browser)$/, 'screen', '', ['network'], null],
  [/\bprinter$/, 'printer', 'Printer', null, null],
  [/\bphone$/, 'phone', '', ['network'], null],
  [/\b(database|cache|pool|web tier|dns)$/, 'server', 'Server', ['network'], null],
  [/\b(backup|work files)$/, 'server', '', ['network'], null],
  [/\b(app|blocker|vpn pass)$/, 'phone', 'App', ['network'], null],
  [/\b(power brick)$/, 'plug', 'Power adapter', ['network'], null],
  [/\busers$/, 'person', '', ['network'], null],
  /* ---- money and offices ---- */
  [/\b(bank|account|checking|lockbox|ledger)$/, 'bank', '', ['process'], null],
  [/\b(savings|savings pot|pot)$/, 'jar', '', ['process'], null],
  [/\b(card|card reader|reader|card network|till)$/, 'card', '', ['process'], null],
  [/\b(pay|paycheck|paychecks|salary|wages|payout|refund|net pay|base pay|overtime pay|reimbursed|rent paid|bills paid|paid out|alex paid|sam paid)$/, 'cash', '', ['process'], null],
  [/\b(mail|mail room|post office|inbox|outbox|envelopes|forwarding|insurer inbox)$/, 'envelope', '', ['process'], null],
  [/\b(date|schedule|payday rule|month close|rent due|due date|paid by|card bill)$/, 'calendar', '', ['process'], null],
  [/\b(timeclock|hours|base hours|ot hours)$/, 'clock', '', ['process'], null],
  [/\b(sign-off|approval|check|decision|form check|photo check|receipt check|id check)$/, 'check', '', ['process'], null],
  [/\b(landlord|rent|rent order)$/, 'house', '', ['process'], null],
  [/\b(store|shop|gym|body shop|app store|charity)$/, 'store', '', ['process'], null],
  [/\b(tax|tax office|tax calc|tax withheld|tax account|tax form|tax payee|tax plan)$/, 'percent', '', ['process'], null],
  [/\boverdraft$/, 'shield', 'Overdraft cover', ['process'], null],
  [/\b(insurance|insurer|plan)$/, 'shield', '', ['process'], null],
  [/\b(app|site|portal|upload|import|pay app|autopay)$/, 'phone', '', ['process'], null],
  [/\b(queue|intake|sorting|collection|clearing|gym request)$/, 'inbox', '', ['process'], null],
  [/\b(employer|manager|friend|residents|inspectors|contractor|builder|desk|office|applicants)$/, 'person', '', ['process'], null],
  /* ---- kitchen ---- */
  [/\b(flame|gas|heat|coil|burner ring)$/, 'flame', '', ['kitchen'], ['supply', 'wire', 'regulator']],
  [/\b(pan|skillet|wok|sear|brown|caramelize|pan space|pan prep|pat dry)$/, 'pan', '', ['kitchen'], null],
  [/\b(pot|stockpot|saucepan)$/, 'pot', '', ['kitchen'], null],
  [/\b(oven|bake|rack|tray|stone|element|preheat|roasting)$/, 'oven', '', ['kitchen'], null],
  [/\bkettle$/, 'kettle', '', ['kitchen'], null],
  [/\b(bowl|mix|batter|blend|base|roux|slurry|lock in)$/, 'bowl', '', ['kitchen'], null],
  [/\b(whisk|whisking|whip|beat|cream|creaming|whites|emulsify)$/, 'whisk', '', ['kitchen'], null],
  [/\b(slice|cut|carve rest|divide|separate)$/, 'knife', '', ['kitchen'], null],
  [/\b(ladle|scoop|pour|skim|deglaze|add milk|add stock|add cream)$/, 'spoon', '', ['kitchen'], null],
  [/\b(strain|rinse|puree)$/, 'sieve', '', ['kitchen'], null],
  [/\b(rest|time|proof|rise|proving|hold|thaw|bloom step|simmer|reduce|braise|boil|reheat)$/, 'hourglass', '', ['kitchen'], null],
  [/\b(weigh|measure)$/, 'scale', '', ['kitchen'], null],
  [/\b(flour|sugar|cornstarch|pancake mix|rice jar|baking soda)$/, 'sack', '', ['kitchen'], null],
  [/\b(milk|broth|stock|water|syrup|vanilla)$/, 'bottle', '', ['kitchen'], ['supply', 'wire']],
  [/\b(eggs|yolks)$/, 'egg', '', ['kitchen'], null],
  [/\b(butter|cheese|butter block|butter slab)$/, 'butter', '', ['kitchen'], null],
  [/\b(salt|salting|season|spices)$/, 'shaker', '', ['kitchen'], null],
  [/\b(beef chuck|steaks?|bacon|fish|roast|pot roast)$/, 'meat', '', ['kitchen'], null],
  [/\b(onions|tomatoes)$/, 'veg', '', ['kitchen'], null],
  [/\b(freezer|chill|cool|cold water|ice water)$/, 'snow', '', ['kitchen'], null],
  [/\b(dough|knead|folds?|stretch|shape|leaven|yeast|yeast packet|by hand)$/, 'dough', '', ['kitchen'], null],
  [/\broll out$/, 'rollpin', '', ['kitchen'], null],
  [/\b(loaf|rolls|bagels|croissants|crust)$/, 'bread', '', ['kitchen'], null],
  [/\b(cake|pound cake|muffins|cookies|apple pie|quiche|souffle|layers)$/, 'cake', '', ['kitchen'], null],
  [/\b(soup|chili|gravy|sauce|custard|caramel|pastry cream|buttercream|cheese sauce)$/, 'soup', '', ['kitchen'], null],
  [/\b(proof box)$/, 'thermo', '', ['kitchen'], null],
  [/\b(mixer|dough hook|gearbox|blade mix)$/, 'mixer', '', ['kitchen'], null],
  [/\b(speed dial)$/, '', 'Speed dial', ['kitchen'], ['switch']],
  [/\b(door box|spare box)$/, '', 'Proofing spot', ['kitchen'], ['switch']],
  /* ---- body ---- */
  [/\bheart$/, 'heart', 'Heart', ['clinic'], null],
  [/\bcirculation$/, 'heart', '', ['clinic'], null],
  [/\b(lungs|airways?|air|airflow|breathing|breath drive|nose)$/, 'lungs', '', ['clinic'], null],
  [/\b(stomach|gut|digestion|absorption|appetite|swallowing)$/, 'stomach', '', ['clinic'], null],
  [/\b(kidney filters|kidney outflow|ureters|urethra|bladder wall|urine|urination)$/, 'kidney', '', ['clinic'], null],
  [/\b(nerves|spinal cord|neck root|brain fuel|alertness|focus)$/, 'brain', '', ['clinic'], null],
  [/\b(canal|inner|middle|hearing|sound)$/, 'ear', '', ['clinic'], null],
  [/\b(blood sugar|blood volume|bloodstream|red cells|marrow|iron stores|b12 level|oxygen delivery|night oxygen)$/, 'drop', '', ['clinic'], null],
  [/\b(elbow|wrist|shoulder|upper arm)$/, 'bone', '', ['clinic'], null],
  [/\b(diet|meals|food b12)$/, 'apple', '', ['clinic'], null],
  [/\b(deep sleep)$/, 'moon', '', ['clinic'], null],
  [/\b(fluids|fluid intake|thirst)$/, 'bottle', '', ['clinic'], null],
  /* ---- bikes ---- */
  [/\b(cogs|front shifts|chainrings)$/, 'gear', 'Gears', ['bike'], ['load']],
  [/\b(cassette|cogs|chainring|sprocket|hub gears|gearbox|freehub|primary( drive)?)$/, 'gear', '', ['bike'], null],
  [/\b(wheel)$/, 'wheel', '', ['bike'], null],
  [/\b(brake|caliper|brake pads|brake shoes|brake arm|caliper arm|pad clamp)$/, 'brake', '', ['bike'], null],
  [/\b(cable|housing|cable joint|frame run)$/, 'cablerun', '', ['bike'], null],
  [/\b(hose|piston|master cylinder)$/, 'hose', '', ['bike'], null],
  [/\bhanger$/, 'frame', 'Hanger', ['bike'], null],
  [/\b(frame|seatpost|saddle rails|down tube)$/, 'frame', '', ['bike'], null],
  [/\bderailleur$/, 'gear', 'Derailleur', ['bike'], null],
  [/\brider$/, 'person', '', ['bike'], null],
  /* ---- added in the 200 passes (2026-12). Last, so nothing above changes its picture ---- */
  [/\b(gauge)$/, 'gauge', '', ['car', 'aircraft'], null],
  [/\b(gas meter|water meter|meter)$/, 'meterbox', '', null, ['wire', 'supply']],
  [/\b(city main|street main|yard main|city water|street tap)$/, 'hydrant', '', ['plumbing', 'garden', 'kitchen'], ['supply']],
  [/\b(house supply|house power|line power|24v supply|power|pump power|sensor supply)$/, 'panel', '', ['hvac', 'electric', 'plumbing', 'kitchen'], ['supply']],
  [/\b(street sewer|sewer|floor trap)$/, 'trap', '', ['plumbing'], null],
  [/\b(roof vent|attic vent)$/, 'roofvent', '', ['plumbing'], null],
  [/\b(main stack|drain tee|fill tee|rejoin tee|bypass tee|manifold|drip header|header)$/, 'tee', '', SIG_WATER, ['wire']],
  [/\b(main shutoff)$/, 'valve', '', ['plumbing'], ['wire']],
  [/\b(supply hose|hot hose|cold hose|hose|back hose|side hose|feeder tube)$/, 'hose', '', SIG_WATER, ['wire', 'load']],
  [/\b(kitchen tap|bath tap|cold tap|spigot|back spigot|side spigot)$/, 'tap', '', SIG_WATER, ['switch']],
  [/\b(toilet stop)$/, 'toilet', '', ['plumbing'], ['switch']],
  [/\b(shower valve)$/, 'shower', '', ['plumbing'], ['switch']],
  [/\b(washer fill|filling|draining|cold water)$/, 'drop', '', ['plumbing', 'electric'], ['load']],
  [/\b(dishwasher|washing|drying)$/, 'dishwasher', '', ['electric'], ['load']],
  [/\b(cooling|cool air)$/, 'snow', '', ['electric'], ['load']],
  [/\b(hot air)$/, 'heater', '', ['electric'], ['load']],
  [/\b(grinding)$/, 'motor', '', ['electric'], ['load']],
  [/\b(kitchen|bedrooms|upstairs|downstairs)$/, 'house', '', ['electric', 'plumbing'], ['load']],
  [/\b(counter outlet)$/, 'outlet', '', ['electric'], ['load']],
  [/\bclock$/, 'clock', '', ['electric'], ['load']],
  [/\b(headlights)$/, 'headlight', '', ['electric'], ['load']],
  [/\b(dimmer|wall dimmer)$/, 'thermostat', '', ['electric'], ['wire']],
  [/\bfloat$/, 'float', '', ['electric'], ['switch']],
  [/\bprobe$/, 'probe', '', ['electric'], ['switch']],
  [/\boil pressure$/, 'gauge', '', ['electric'], ['switch']],
  /* furnace parts on a plumbing-style board */
  [/\bair filter$/, 'airfilter', '', ['plumbing'], null],
  [/\bblower$/, 'fan', '', ['plumbing'], null],
  [/\bburner$/, 'flame', '', ['plumbing'], ['wire']],
  [/\bcooling coil$/, 'serpent', '', ['plumbing'], null],
  [/\bheat exchanger$/, 'serpent', '', ['plumbing'], null],
  [/\b(vents)$/, 'vent', '', ['plumbing'], ['load']],
  [/\b(return duct|return air|house air)$/, 'duct', '', ['plumbing', 'hvac'], ['supply']],
  [/\bthermostat$/, 'thermostat', '', ['plumbing'], ['supply']],
  [/\bheat signal$/, 'thermostat', '', ['hvac'], ['supply']],
  [/\btransformer$/, 'transformer', '', ['plumbing'], ['supply']],
  [/\b(flame sensor|flame rod)$/, 'flame', '', ['hvac'], ['wire']],
  [/\bgas valve$/, 'valve', '', ['hvac', 'kitchen'], ['and', 'wire']],
  [/\bair handler$/, 'fan', '', ['hvac'], ['and']],
  /* vehicles and small engines */
  [/\b(main jet|inlet needle|metering needle|float needle)$/, 'needle', '', ['car'], ['wire']],
  [/\b(intake|left intake|right intake|cap vent)$/, 'intake', '', ['car'], ['wire']],
  [/\bgovernor$/, 'gear', '', ['car'], ['wire']],
  [/\b(main pickup|reserve pickup|fuel inlet)$/, 'hose', '', ['car'], ['wire']],
  [/\b(table saw)$/, 'gear', '', ['car'], ['load']],
  /* bikes */
  [/\b(cranks|pedals|bottom bracket)$/, 'crank', '', ['bike'], ['wire']],
  [/\b(front hub|rear hub|hub driver|hub pawls)$/, 'hub', '', ['bike'], ['wire']],
  [/\bpulley cage$/, 'belt', '', ['bike'], null],
  [/\bgear change$/, 'gear', '', ['bike'], ['load']],
  [/\bride feel$/, 'person', '', ['bike'], ['load']],
  /* body */
  [/\bthyroid$/, 'gland', '', ['clinic'], null],
  [/\bpituitary$/, 'brain', '', ['clinic'], null],
  [/\bliver$/, 'liver', '', ['clinic'], null],
  [/\b(hands?|fingers|left hand)$/, 'hand', '', ['clinic'], ['load']],
  [/\bfeet$/, 'foot', '', ['clinic'], ['load']],
  [/\b(skin|skin color|skin layer|skin contact)$/, 'skin', '', ['clinic'], null],
  [/\bcoffee$/, 'cup', '', ['clinic'], null],
  [/\b(exercise|stair climb)$/, 'runner', '', ['clinic'], ['switch']],
  [/\bmuscle fuel$/, 'runner', '', ['clinic'], ['wire']],
  [/\b(balance|steadiness)$/, 'ear', '', ['clinic'], null],
  [/\b(warmth)$/, 'thermo', '', ['clinic'], ['load']],
  [/\b(energy|day energy)$/, 'spark', '', ['clinic'], ['load']],
  [/\b(stomach valve|food pipe)$/, 'stomach', '', ['clinic'], null],
  [/\b(wakefulness)$/, 'moon', '', ['clinic'], null],
  /* money and offices */
  [/\bpin$/, 'keypad', '', ['process'], ['fuse']],
  [/\bwallet$/, 'wallet', '', ['process'], ['wire']],
  [/\b(passport|dog tags|shop licenses|parking permits|permits issued|id database)$/, 'idcard', '', ['process'], null],
  [/\b(payment list|payee list|benefits list|voter roll|records|categorize)$/, 'list', '', ['process'], null],
  [/\b(transfers?|pot transfer|alex transfer|sam transfer|direct deposit|deposit|remittance|payment run|pay run|payroll run|payroll)$/, 'send', '', ['process'], ['wire']],
  [/\b(court order)$/, 'scales', '', ['process'], null],
  [/\b(his purchases|my purchases)$/, 'store', '', ['process'], ['load']],
  [/\b(voter notice|cancel notice)$/, 'envelope', '', ['process'], null],
  [/\b(savings rule|savings split|retirement)$/, 'jar', '', ['process'], ['wire']],
  [/\b(power payee|rent payee|insurer payee|claims payer)$/, 'person', '', ['process'], ['wire']],
  /* kitchen */
  [/\b(pasta|spaghetti box)$/, 'pasta', '', ['kitchen'], null],
  [/\bpancakes$/, 'pancakes', '', ['kitchen'], null],
  [/\bstock$/, 'soup', '', ['kitchen'], ['load']],
  [/\btopping$/, 'cake', '', ['kitchen'], ['load']],
  [/\bwater bath$/, 'pot', '', ['kitchen'], ['wire']],
  [/\b(top batch|low batch)$/, 'oven', '', ['kitchen'], ['wire']],
  [/\bsauce burner$/, 'flame', '', ['kitchen'], ['wire']],
  [/\b(thicken|dissolve|cook)$/, 'pot', '', ['kitchen'], ['wire', 'and']],
  [/\b(temper)$/, 'thermo', '', ['kitchen'], ['wire']],
  [/\b(soften)$/, 'butter', '', ['kitchen'], ['wire']],
  [/\bmixer motor$/, 'mixer', '', ['kitchen'], ['supply']],
  [/\bfluff$/, 'spoon', '', ['kitchen'], ['wire']],
  /* garden */
  [/\b(tomato vine)$/, 'shrub', '', ['garden'], null],
  [/\b(tomatoes|peppers|squash)$/, 'veg', '', ['garden'], ['load']],
  [/\b(patio pots|herbs)$/, 'shrub', '', ['garden'], ['load']],
  /* networks and phones */
  [/\b(network card|server nic|tuner|laptop cord|data cord)$/, 'connector', '', ['network'], ['wire']],
  [/\b(wall jack|office jack|garage jack|printer port|server port|playroom port|garage port|recorder port)$/, 'connector', '', ['network'], ['wire', 'buffer']],
  [/\b(router adapter|hall adapter|injector)$/, 'plug', '', ['network'], null],
  [/\b(search index)$/, 'server', '', ['network'], null],
  [/\b(search results)$/, 'screen', '', ['network'], ['load']],
  [/\brecorder$/, 'server', '', ['network'], ['load']],
  [/\bpreview$/, 'screen', '', ['phone'], ['load']],
  [/\b(dot projector|flash driver)$/, 'bulb', '', ['phone'], null],
  [/\bwireless pad$/, 'wifi', '', ['phone'], ['supply']],
  [/\bcamera app$/, 'camera', '', ['phone'], ['switch']]
];

/* Instruments for parts no kind in src/ext/signal-tools.js covers and the skin's own word does not fit: nobody
   tastes a resting time or raw flour. [pattern, skins, types or null, [meter word, scope word]], first match wins,
   tried only when the part has no kind of its own. */
var SIG_ITEM_TOOLS = [
  [/\b(rest|boil time|hold)$/, ['kitchen'], null, ['timer check', 'time it through']],
  [/\b(thaw|reheat)$/, ['kitchen'], null, ['probe thermometer', 'temperature log']],
  [/\b(slice|cut|divide|separate|pat dry|rinse|strain|skim|ladle|sieve|pan prep|pan space|rack|batch|tray|fluff)$/, ['kitchen'], null, ['close look', 'watch it work']],
  [/\b(bake|roasting|sear|brown|caramelize)$/, ['kitchen'], null, ['doneness check', 'watch it cook']],
  [/\b(flour|eggs|yolks|sugar|butter)$/, ['kitchen'], ['wire'], ['scale check', 'reweigh']],
  [/./, ['kitchen'], ['supply'], ['freshness check', 'close look']],
  [/\b(exercise|stair climb)$/, ['clinic'], ['switch'], ['activity diary', 'week of notes']]
];
function sigItemTool(skin, part) {
  var n = sigItemName(part), t = part && typeof part === 'object' ? part.t : '';
  if (!n) return null;
  for (var i = 0; i < SIG_ITEM_TOOLS.length; i++) {
    var r = SIG_ITEM_TOOLS[i];
    if (r[1].indexOf(skin) >= 0 && (!r[2] || (t && r[2].indexOf(t) >= 0)) && r[0].test(n)) return r[3];
  }
  return null;
}
// A skin's catch-all name for its outputs, where it reads as a list ("Screen, speaker or radio") or as jargon.
var SIG_PLAIN_OUT = { network: { Endpoint: 'Device' }, phone: { 'Screen, speaker or radio': 'Part' }, car: { 'Motor or lamp': 'Accessory' }, aircraft: { 'Light or motor': 'Equipment' },
  hvac: { 'Vent or coil': 'Unit' }, bike: { 'Wheel or brake': 'Wheel' } };
function sigItemName(part) { return String(typeof part === 'string' ? part : (part && part.n) || '').toLowerCase().replace(/\s+([a-z]|\d{1,2})$/, ''); }
function sigItemFor(skin, part) {
  var n = sigItemName(part), t = part && typeof part === 'object' ? part.t : '';
  if (!n) return null;
  for (var i = 0; i < SIG_ITEM_RULES.length; i++) {
    var r = SIG_ITEM_RULES[i];
    if (r[3] && r[3].indexOf(skin) < 0) continue;
    if (r[4] && t && r[4].indexOf(t) < 0) continue;
    if (r[0].test(n)) return { ic: r[1], nm: r[2] };
  }
  return null;
}
// The same picture inside an output's lamp circle: thinner, and a little smaller.
function sigItemLamp(svg) { return '<g transform="scale(.74)">' + svg.replace(/class="gl[^"]*"/g, 'class="sig-lamp-x"') + '</g>'; }
// The word a part that combines inputs keeps above its picture (plain, never a gate name).
var SIG_ITEM_TAG = { and: 'both', or: 'either', not: 'backup', nand: 'not both', nor: 'neither', xor: 'one only', sel: 'pick', vote: '2 of 3', cmp: 'more' };
function sigItemIcon(part, on, skin) {
  var it = part && typeof part === 'object' ? sigItemFor(skin, part) : null, t = part ? part.t : '';
  if (!it || !it.ic || !Object.prototype.hasOwnProperty.call(SIG_ITEM_PICS, it.ic) || t === 'meter') return '';
  if (Object.prototype.hasOwnProperty.call(SIG_ITEM_TAG, t) && sigFormal()) return '';      // a gate keeps its symbol where gates are taught
  var pic = SIG_ITEM_PICS[it.ic];
  if (t === 'switch') return '<g transform="translate(0 -4) scale(.8)">' + pic + '</g><circle class="gl-dot sig-pip' + (on ? ' on' : '') + '" cx="16" cy="-16" r="3"/>' + sigIcOnOff(on);
  if (Object.prototype.hasOwnProperty.call(SIG_ITEM_TAG, t)) return '<g transform="translate(0 4) scale(.78)">' + pic + '</g><text class="gt sw" y="-14">' + (KS.mainIns(part) > 2 && t === 'and' ? 'all' : SIG_ITEM_TAG[t]) + '</text>';
  return pic;
}

/* Formal gate names (AND, NAND, XOR) belong to the shops that teach them. Everywhere else a part says in plain words
   what it needs (the owner, 2026-12-03). The job on screen decides: a job of a set in one of these shops. */
var SIG_FORMAL_SHOPS = { logic: 1 };
function sigFormal() {
  var g = app.screen === 'treeplay' ? app.tree : app.sig, src = g && g.src;
  if (!src || src.kind !== 'job' || typeof thShopOfSet !== 'function') return false;
  var shop = thShopOfSet(src.set);
  return !!shop && Object.prototype.hasOwnProperty.call(SIG_FORMAL_SHOPS, shop);
}
var SIG_PLAIN_TYPES = { and: 'Needs both', or: 'Takes either', not: 'Takes over', nand: 'Unless both', nor: 'Only if neither', xor: 'One or the other',
  sel: 'Changeover', vote: 'Two of three', cmp: 'Compares two' };
var SIG_GATE_NAME = /\b(AND|OR|NAND|NOR|XOR|logic) gate\b|^(Inverter|Selector|Voter|Compare|Logic gate)$/;
function sigPlainType(t, part) {
  if (!Object.prototype.hasOwnProperty.call(SIG_PLAIN_TYPES, t)) return '';
  return t === 'and' && part && typeof part === 'object' && KS.mainIns(part) > 2 ? 'Needs all' : SIG_PLAIN_TYPES[t];
}
